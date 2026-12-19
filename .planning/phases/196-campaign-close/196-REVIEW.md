---
phase: 196-campaign-close
reviewed: 2026-12-19T16:32:52Z
depth: standard
files_reviewed: 5
files_reviewed_list:
  - .github/workflows/d89-proof.yml
  - CHANGELOG.md
  - package.json
  - test/ci-action-pinning.test.mjs
  - test/release-identity.test.mjs
findings:
  critical: 0
  warning: 3
  info: 2
  total: 5
status: issues_found
---

# Phase 196: Code Review Report

**Reviewed:** 2026-12-19T16:32:52Z
**Depth:** standard
**Files Reviewed:** 5
**Status:** issues_found

## Summary

Reviewed the Phase 196 delta (`770bd506`, `df5b535d`, `977df8ef`, `07c4569c`) across the
workflow, changelog, manifest, and the two guard suites. Verification run locally:
`node --test test/ci-action-pinning.test.mjs test/release-identity.test.mjs` → 6/6 pass;
`npx prettier --check` on all five files → clean; `npx eslint` on both test files → exit 0.
Version surfaces agree (package.json 3.31.0, lockfile root 3.31.0, packages[""] 3.31.0,
CHANGELOG first heading 3.31.0).

The `PROOF_SLOT` env indirection in `d89-proof.yml` is correct (no shell interpolation of
`matrix.slot` remains in the run body; the upload-artifact `with:` expressions receive the
trusted matrix value only). The CHANGELOG archive-link repairs resolve and the v3.31 audit
path exists.

Remaining defects are in the hardened guard suite and the release-identity assertion message:
the scanner still has a concrete blind spot (multi-line `uses:` value) and a verified
false-positive shape for block-scalar headers, `parseUsesRef` mis-parses a quote-bracketed
comment, and the REL-01 assertion message advertises a stale expected version.

## Warnings

### WR-01: REL-01 assertion message advertises a stale expected version

**File:** `test/release-identity.test.mjs:37`
**Issue:** The message begins `package.json version must be 3.29.12 (REL-01, D-121-5)` while
the assertion immediately above expects `'3.31.0'`. The line was edited this phase (literal
bump + appended v3.31.0 clause) but the leading "must be 3.29.12" claim was left intact. When
the gate fails, the operator-facing message points at the wrong version — exactly the
misrelease scenario the gate exists to stop (REL-01). The ever-growing append-only history
string also makes the failure output hard to read.
**Fix:** Make the expected version dynamic and move the history into a comment (or a
separate constant), e.g.:
```js
const EXPECTED_VERSION = '3.31.0';
assert.equal(pkg.version, EXPECTED_VERSION,
  `package.json version must be ${EXPECTED_VERSION} (REL-01, D-121-5)`);
// release history: ... v3.31.0 closes the Needs-Validation Verdicts milestone ...
```

### WR-02: Pin guard silently misses a multi-line `uses:` scalar (guard bypass)

**File:** `test/ci-action-pinning.test.mjs:75` (with `scanUsesLines`, lines 52-79)
**Issue:** The scanner only recognizes `uses:` values that appear on the same line
(`/^\s*(?:-\s+)?uses:\s*(.+?)\s*$/`). YAML allows the value on the following indented line:
```yaml
- uses:
    actions/checkout@v7
```
GitHub Actions parses this as `uses: actions/checkout@v7`. Verified against the extracted
scanner: `scanUsesLines` returns 0 hits and `pinViolations` returns 0 violations, so a
mutable tag can land in a workflow without tripping the guard whose stated invariant
(header line 8) is "every `uses:` reference across .github/workflows/*.yml must be pinned".
**Fix:** Fail closed on the split shape — after the existing match attempt, add:
```js
if (/^\s*(?:-\s+)?uses:\s*$/.test(line)) {
  hits.push({ file, lineNo, raw: '' }); // empty ref → pinViolations flags @(none)
  return;
}
```
(or parse the workflow with a real YAML parser, which also closes any other layout variant).

### WR-03: Block-scalar header regex produces false-positive violations on valid YAML

**File:** `test/ci-action-pinning.test.mjs:71`
**Issue:** `/\b(run|script):\s*[|>][-+]?\s*$/` rejects valid headers with a trailing comment
(`run: | # shell`) or two indicator characters (`run: |2-`, `run: |+2`). When the header is
not recognized, `blockIndent` stays `-1` and every script line that starts with `uses:` is
classified as a workflow mapping. Verified:
```yaml
steps:
  - run: | # shell
      uses: actions/checkout@v7
```
yields the violation `<fixture>:3: actions/checkout must use a 40-hex commit SHA (found @v7)`
on a line that is shell text. Fails closed, but will break the CI gate on a legitimate
workflow edit unrelated to action pinning.
**Fix:** Allow an optional comment and the full indicator set:
```js
if (/\b(run|script):\s*[|>][-+]?[-+]?\s*(?:#.*)?$/.test(line)) {
```
(note `[-+]?[-+]?` also catches the `|2-` / `|-2` ordering; add `[1-9]` before indicators if
you want explicit indentation indicators covered).

## Info

### IN-01: Quote-unwrapping regex mis-parses when the comment is itself quoted

**File:** `test/ci-action-pinning.test.mjs:90` (`parseUsesRef`)
**Issue:** `value.match(/^(['"])(.*)\1$/s)` is greedy and runs before the `#` split. A value
whose first and last characters are quote characters — e.g.
`'actions/checkout@<sha>' # 'v7.0.1'` — is unwrapped across the entire string, producing
`ref = "actions/checkout@<sha>'"` and a bogus "must use a 40-hex commit SHA (found @<sha>')"
violation (verified). Fails closed and is unlikely in current workflows, but the parser is
now shared by both checks and this shape is cheap to exclude.
**Fix:** Only unwrap the whole value when it is a single quoted scalar containing no
unquoted `#` comment, then split on `#` and strip quotes from `rawRef` only.

### IN-02: New v3.31.0 CHANGELOG link points at the .planning root, not the archive

**File:** `CHANGELOG.md:17`
**Issue:** The new entry links `[Milestone audit](.planning/v3.31-MILESTONE-AUDIT.md)`, while
this same phase healed the v3.30 links to `.planning/milestones/v3.30-MILESTONE-AUDIT.md`
because archived evidence moves. The v3.31 link resolves today, but the identical break will
recur the moment v3.31 is archived to `.planning/milestones/` (the release-identity link
sweep will then go red again).
**Fix:** Either note in the milestone close record / residual ledger that the v3.31 link must
be repointed at archive time, or write the link with the archive destination once the audit
is moved. (No change needed if the v3.31 audit intentionally remains at the .planning root.)

---

_Reviewed: 2026-12-19T16:32:52Z_
_Reviewer: the agent (gsd-code-reviewer)_
_Depth: standard_
