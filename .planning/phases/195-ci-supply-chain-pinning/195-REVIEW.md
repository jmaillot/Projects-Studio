---
phase: 195-ci-supply-chain-pinning
reviewed: 2026-12-19T09:33:15Z
depth: standard
files_reviewed: 4
files_reviewed_list:
  - .github/workflows/ci.yml
  - .github/workflows/d89-proof.yml
  - .github/workflows/pages.yml
  - test/ci-action-pinning.test.mjs
findings:
  critical: 0
  warning: 4
  info: 2
  total: 6
status: issues_found
---

# Phase 195: Code Review Report

**Reviewed:** 2026-12-19T09:33:15Z
**Depth:** standard
**Files Reviewed:** 4
**Status:** issues_found

## Summary

The pinning change itself is correct and well-scoped: all 26 `uses:` references across the three workflows are pinned in place to the exact 40-hex SHAs and `# vX.Y.Z` comments declared in `EXPECTED_SHAS`, line counts and line numbers are preserved, triggers/permissions are untouched, and the guard suite passes (`node --test test/ci-action-pinning.test.mjs`: 4/4), is ESLint-clean, and Prettier-clean. No Critical/blocker defects were found in the shipped pin set.

However, the guard suite has several robustness defects that can produce both false negatives (missed mutable references) and false positives (rejecting valid workflow syntax or failing on a legitimate new workflow), and `d89-proof.yml` retains a direct `${{ }}` interpolation into a `run:` shell script that contradicts the shell-injection hardening already applied to the analogous `slot` input in `ci.yml`.

## Warnings

### WR-01: Block-scalar scanner mishandles inline sequence-item `- run: |` headers and lets comment lines skip block termination

**File:** `test/ci-action-pinning.test.mjs:54-61`
**Issue:** `scanUsesLines()` records `blockIndent` as the leading whitespace of the whole line (e.g. 6 for `      - run: |`), but for an inline sequence-item mapping the YAML key (`run`) actually sits two columns further right (column 8). Block-scalar content and sibling keys of the same step are indented relative to the *key* column, so after `- run: |` any line at indent 7–8 is treated as "inside the block scalar" and skipped. A `uses:` line written at that sibling key column is silently missed:

```yaml
      - run: |
          echo hi
        uses: actions/checkout@v7   # <- skipped by the scanner
```

Verified against the submitted implementation: `scanUsesLines()` returns zero hits for the snippet above even though `        uses: actions/checkout@v7` is a mapping line. (A workflow with both `run` and `uses` on one step is rejected by GitHub Actions, so this is a guard-correctness defect rather than a live workflow bypass; the scanner still claims an invariant it does not enforce.)

Compounding this, the full-line-comment check at line 54 runs *before* the block-scalar termination check at lines 55-58. A dedented comment line (indent `<= blockIndent`) therefore never resets `blockIndent`; it returns early with the block still "open", so the next non-comment line at `indent > blockIndent` is also swallowed. Verified repro: a block scalar followed by `# comment` at column 0 and then `        uses: actions/checkout@v7` yields zero hits.

**Fix:** Compute the effective key column (account for a leading `- `), and run block-scalar termination bookkeeping before the comment early-return:

```js
const seqMatch = line.match(/^(\s*)(-\s+)?/);
const keyIndent = seqMatch[1].length + (seqMatch[2] ? seqMatch[2].length : 0);
// inside a block scalar: terminate on any non-blank line with indent <= keyIndent,
// including comment lines, then continue normal processing for that line
if (blockIndent >= 0) {
  if (line.trim() !== '' && indent <= blockIndent) blockIndent = -1;
  else {
    if (/^\s*#/.test(line)) return;
    return; // inside a block scalar — not a YAML mapping
  }
}
if (/^\s*#/.test(line)) return; // full-line comment
if (/\b(run|script):\s*[|>][-+]?\s*$/.test(line)) {
  blockIndent = keyIndent;
  return;
}
```

Add fixture coverage for an inline `- run: |` header followed by a sibling-key `uses:` line so the guard's own tests prove the discrimination.

### WR-02: Quote stripping happens before comment splitting, rejecting valid quoted `uses:` references with a trailing comment

**File:** `test/ci-action-pinning.test.mjs:76-85`
**Issue:** `pinViolations()` strips surrounding quotes from the whole `raw` value before locating `#`. For the valid YAML form where only the ref is quoted and the version comment is outside the quotes:

```yaml
  - uses: 'actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1' # v7.0.1
```

the quote-strip regex does not match because the captured value ends with `v7.0.1`, not a quote. `ref` keeps the quotes and `sha` becomes `3d3c...90b1'` (trailing quote), so the guard reports `'actions/checkout must use a 40-hex commit SHA`. Verified against the implementation. This is a false positive that will block legitimate workflow syntax on a future edit. The same code path also splits at the *first* `#` (`indexOf`, line 77) rather than the last, so a comment containing another `#` is mis-parsed; the plan specified splitting at the last `#`.

**Fix:** Split the comment marker before stripping quotes, then strip matching quotes from the ref only (and use the last comment marker if you want to honor the plan wording):

```js
const hash = raw.lastIndexOf('#');
const rawRef = (hash >= 0 ? raw.slice(0, hash) : raw).trim();
const comment = hash >= 0 ? raw.slice(hash + 1).trim() : '';
const ref = rawRef.replace(/^(['"])(.*)\1$/s, '$2').trim();
```

Add a fixture cell asserting that `uses: 'actions/checkout@<sha>' # v7.0.1` is accepted.

### WR-03: Per-file "at least one uses reference" assertion is applied to every workflow YAML, so a legitimate uses-less workflow breaks the guard

**File:** `test/ci-action-pinning.test.mjs:102-108`
**Issue:** The loop iterates over `present` (every `*.yml`/`*.yaml` in `.github/workflows`) and asserts `hits.length > 0` for each file. The intent was to ensure the three known workflow files are not misread/empty, but as implemented any new workflow that legitimately has no `uses:` references (for example a scheduled notification or maintenance workflow that only runs shell steps) will fail the suite with "the scan found at least one uses reference". That is a false failure unrelated to the pinning invariant.

**Fix:** Apply the non-empty assertion only to the expected files, and rely on the aggregate count for drift detection:

```js
for (const name of present) {
  const text = readFileSync(join(WORKFLOW_DIR, name), 'utf8');
  const hits = scanUsesLines(text, name);
  if (WORKFLOW_FILES.includes(name)) {
    assert.ok(hits.length > 0, `${name}: the scan found at least one uses reference (an empty scan cannot pass)`);
  }
  totalHits += hits.length;
  violations.push(...pinViolations(text, name));
}
```

### WR-04: `d89-proof.yml` still interpolates `${{ matrix.slot }}` directly into a `run:` shell script, contradicting the repo's shell-injection hardening

**File:** `.github/workflows/d89-proof.yml:58-60`
**Issue:** Lines 58 and 60 embed `${{ matrix.slot }}` directly in the shell script (`RUN_DIR=...-proof-${{ matrix.slot }}` and `--slot ${{ matrix.slot }}`). This is the same pattern `ci.yml` explicitly removed for the `slot` input at `ci.yml:232-234` ("D-slot via env (not direct `${{ }}` interpolation) — shell-injection hardening (semgrep run-shell-injection)"). Today `matrix.slot` is a hardcoded integer list (1–20), so it is not attacker-controlled and not immediately exploitable; but any future change that derives the matrix or slot from `workflow_dispatch` inputs would turn this into a shell-injection sink, and it re-introduces the finding class the repo deliberately closed.

**Fix:** Route the matrix value through `env` and quote it, matching the `ci.yml` pattern:

```yaml
      - name: Observer-free proof slot (shipped bytes, D-08)
        env:
          PROOF_SLOT: ${{ matrix.slot }}
        run: |
          set -o pipefail
          RUN_DIR=.planning/phases/165-d89-01-ci-restore-readiness/evidence/ci/${GITHUB_RUN_ID}-proof-${PROOF_SLOT}
          mkdir -p "$RUN_DIR"
          node .planning/phases/165-d89-01-ci-restore-readiness/diagnostics/driver.mjs capture --proof --slot "$PROOF_SLOT" --shape full-suite --out "$RUN_DIR/report.json" 2>&1 | tee "$RUN_DIR/driver-stdout.log"
```

## Info

### IN-01: The allow-list test re-implements `uses:` parsing instead of reusing a shared helper

**File:** `test/ci-action-pinning.test.mjs:119-127`
**Issue:** Test 2 duplicates quote stripping, `#` splitting, and `@` parsing from `pinViolations()` rather than calling a shared parser. The copies already diverge slightly: test 2 does not validate the comment, uses `ref.slice(0, at)` with `at = -1` when `@` is missing (truncating the action name), and would need the WR-02 fix applied in two places. Future edits can silently make the two tests disagree about what a valid pin looks like.

**Fix:** Extract a shared `parseUsesRef(raw)` helper returning `{ ref, action, sha, comment, exempt }` and use it in both `pinViolations()` and the allow-list test.

### IN-02: Version comment is not tied to the pinned SHA; cross-major SHA swaps within one action pass silently

**File:** `test/ci-action-pinning.test.mjs:86-90`
**Issue:** `EXPECTED_SHAS` maps action → set of SHAs, and the comment check only validates the shape `/^v\d+(?:\.\d+){0,2}$/` (which also accepts bare `# v7`, despite the documented `# vX.Y.Z` form). Nothing binds the comment to the SHA or the SHA to the workflow file's expected major. Consequently, swapping `pages.yml`'s v4 checkout SHA (`11d5960a...`) for the v7 SHA (`3d3c42e5...`) — a silent major upgrade the plan expressly prohibited — would still pass the guard (with or without changing the `# v4.4.0` comment), because both SHAs live in the same `actions/checkout` set and the per-file count stays at 4.

**Fix (optional hardening):** Key the allow-list or an auxiliary map by file+action (or SHA → expected version) so a cross-file/cross-major swap is rejected, and consider tightening the comment regex to `/^v\d+\.\d+\.\d+$/`. At minimum, document in the test header that the comment is not cross-checked against the SHA.

---

_Reviewed: 2026-12-19T09:33:15Z_
_Reviewer: the agent (gsd-code-reviewer)_
_Depth: standard_
