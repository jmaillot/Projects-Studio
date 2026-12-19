---
phase: 196-campaign-close
reviewed: 2026-12-19T20:59:54Z
depth: standard
files_reviewed: 5
files_reviewed_list:
  - package.json
  - package-lock.json
  - test/release-identity.test.mjs
  - test/ci-action-pinning.test.mjs
  - CHANGELOG.md
findings:
  critical: 0
  warning: 1
  info: 0
  total: 1
status: issues_found
---

# Phase 196: Code Review Report

**Reviewed:** 2026-12-19T20:59:54Z
**Depth:** standard
**Files Reviewed:** 5
**Status:** issues_found

## Summary

Incremental re-review of the phase 196 gap-closure delta since `703958af2c852255afe660386aa7a8cd7dcf7ad3` (plans 196-05, 196-06, 196-07), covering the release-identity bump to 3.31.1 (`package.json`, `package-lock.json` root + `packages[""]`, `EXPECTED_VERSION`, CHANGELOG first heading — all agree, verified directly), the CHANGELOG `[3.31.1]` entry and its relative links (both audit/ROADMAP/REQUIREMENTS targets exist and the in-file link sweep passes), and the hardened pin-guard scanner/parser in `test/ci-action-pinning.test.mjs`.

All five prior findings (WR-01..WR-03, IN-01, IN-02 at `703958af`) are verified fixed in the current code: the REL-01 message is derived from `EXPECTED_VERSION` via `rel01Message()`, the split `uses:` scalar fails closed, block-scalar headers accept the full indicator set and trailing comments, `parseUsesRef()` only unwraps a whole single-quoted scalar and splits the comment before unwrapping, and the IN-02 archive-repoint obligation is recorded in the audit residual ledger. The two suites run 7/7 green; `prettier --check` and `eslint` are clean on the changed JS files; the `v3.31.1` tag points at the 196-06 candidate `c2f78eeb` and every later commit is `.planning`-only.

One residual scanner gap (pre-existing, not one of the five closed findings) remains in `test/ci-action-pinning.test.mjs`: the guard's `uses:` and block-scalar header patterns assume the key separator is literally `key:` with no whitespace before the colon and no quoting, so valid YAML spellings of a `uses` mapping are not recognized — a `uses : <mutable ref>` line bypasses the guard entirely instead of being reported.

## Warnings

### WR-04: Pin-guard scanner misses valid YAML spellings of the `uses` key (guard bypass)

**File:** `test/ci-action-pinning.test.mjs:79` and `test/ci-action-pinning.test.mjs:83-94`
**Issue:** The line classifier requires the literal token `uses:` and the block-scalar header requires the literal token `(run|script):`. YAML accepts whitespace before the mapping-value indicator (`uses : actions/checkout@v7` parses with key `uses`), quoted keys (`"uses": actions/checkout@v7`), and flow mappings (`{ uses: actions/checkout@v7 }`). None of these match either `/^\s*(?:-\s+)?uses:\s*(.+?)\s*$/` or the fail-closed split regex `/^\s*(?:-\s+)?uses:\s*$/` (verified: both return `false` for `  - uses : actions/checkout@v7`), so `scanUsesLines()` returns zero hits and the CI-01/CI-02 guard passes with a mutable `@v7` action reference in the workflow tree. The same key-spacing assumption in the block-scalar header regex (`/\b(run|script):\s*[|>].../`) also fails to recognize `run : |`, so shell content in such a valid block scalar is classified as a mapping and produces false-positive violations (the WR-03 class). The guard's documented contract is "every `uses:` reference across `.github/workflows/*.yml` must be pinned"; this is a silent fail-open path in the supply-chain guard, analogous to the closed WR-02 multi-line bypass.
**Fix:**
```js
/* Allow optional whitespace before the value indicator and an optional quoted key. */
const USES_LINE = /^\s*(?:-\s+)?(?:"uses"|'uses'|uses)\s*:\s*(.+?)\s*$/;
const USES_SPLIT = /^\s*(?:-\s+)?(?:"uses"|'uses'|uses)\s*:\s*$/;
const BLOCK_HEADER =
  /\b(?:"run"|'run'|run|"script"|'script'|script)\s*:\s*[|>](?:[1-9][-+]?|[-+][1-9]?)?\s*(?:#.*)?$/;

if (BLOCK_HEADER.test(line)) {
  blockIndent = keyIndent;
  return;
}
const m = line.match(USES_LINE);
if (m) {
  hits.push({ file, lineNo, raw: m[1] });
  return;
}
if (USES_SPLIT.test(line)) {
  hits.push({ file, lineNo, raw: '' });
  return;
}
```
Add fixture cells asserting `pinViolations('steps:\n  - uses : actions/checkout@v7', '<fixture>')` and the quoted-key form are reported, and that `run : |` shell `uses:` text is skipped. (Flow-style `{ uses: ... }` mappings are a further edge — if kept out of scope, document that limitation next to the existing cross-major SHA-comment caveat in the suite header.)

---

_Reviewed: 2026-12-19T20:59:54Z_
_Reviewer: the agent (gsd-code-reviewer)_
_Depth: standard_
