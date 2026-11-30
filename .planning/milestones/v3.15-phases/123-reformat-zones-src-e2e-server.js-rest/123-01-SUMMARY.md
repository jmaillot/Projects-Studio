---
phase: 123-reformat-zones-src-e2e-server.js-rest
plan: 01
subsystem: test-pins
tags: [prettier, reformat, pins, regex, fmt-08]
requires: []
provides:
  - "fix(123-00) pre-zone commit — reflow-tolerant verbs pin regex (D-123-2 ordering satisfied)"
  - "3-way scratch proof for D-123-3 (notes/verbs-regex-scratch-proof.txt)"
  - "Clean-tree count-stability baseline 2832/0 for all zone gates (notes/clean-tree-baseline.txt)"
affects: [123-02, 123-03, 123-04, 123-05, phase-124 test zone]
tech-stack:
  added: []
  patterns:
    - "whitespace-tolerant regex seam (\\s* at the call( / 'verb' seam, D-123-1)"
    - "Format 2 scratch-proof transcript (=== header, command sequence, restore confirmation)"
key-files:
  created:
    - .planning/phases/123-reformat-zones-src-e2e-server.js-rest/notes/verbs-regex-scratch-proof.txt
    - .planning/phases/123-reformat-zones-src-e2e-server.js-rest/notes/clean-tree-baseline.txt
  modified:
    - test/i18n-core-features.test.mjs (regex literal at :166 only — the plan's ':171' refers to the audit-trail comment line, which stayed byte-identical)
decisions:
  - "D-123-1 applied: pin value 86 untouched, only the regex literal /call\\('/g → /call\\(\\s*'/g"
  - "Verify grep adjusted: the plan's grep '^[+-].*call(' misses because the source literal is call\\( (backslash in code); matched on matchAll + diff-stat instead"
metrics:
  duration: ~12 min wall clock
  completed: 2026-11-29
  tasks: 3
  commits: 1
status: complete
---

# Phase 123 Plan 01: Pre-zone verbs regex fix + clean-tree baseline Summary

**One-liner:** Reflow-tolerant verbs pin regex landed as fix(123-00), proven 3-way (86 unformatted / 86 formatted / 85 on genuine mutation) by a D-123-3 scratch proof, with the clean-tree 2832/0 baseline recorded for all zone gates.

## What Was Done

1. **Task 1 (tracer):** 3-way scratch proof per PATTERNS § 4 Format 2. Copied `src/core/api.js` → `/tmp/opencode/api.scratch.js`, formatted with `npx prettier --write --config .prettierrc.json` (config always explicit), measured: old regex 86 unformatted / **85 formatted** (the wrapped dashboard call at `src/core/api.js:718` drops exactly one site), new regex `/call\(\s*'(\w+)'/g` **86/86**, mutation `call(`→`callRemoved(` at the dashboard site → **85** (genuine drift still caught), all verbs ∈ GET/POST/PUT/PATCH/DELETE on both trees, scratch removed, live tree untouched (`git status --short -- src/core/api.js` empty). Transcript: `notes/verbs-regex-scratch-proof.txt`.
2. **Task 2 (tdd):** Surgical one-line change at `test/i18n-core-features.test.mjs:166` — the regex literal only. Pin value 86 and the audit-trail comment (line 171) byte-identical (diff-stat: 1 insertion, 1 deletion). `node --test test/i18n-core-features.test.mjs` → 26/26 pass. RED evidence: the scratch proof's 85-on-formatted measurement. Committed `fix(123-00)`.
3. **Task 3:** Full `npm test` on the clean tree post-123-00: **2832 tests / 2801 pass / 31 skipped / 0 fail**, exit 0 (duration 276.6s). Baseline recorded verbatim in `notes/clean-tree-baseline.txt` with the stale-2829 annotation (record-don't-rewrite; ROADMAP criterion text untouched).

## Deviations from Plan

**[Rule 3 - Blocking verify adjustment] Task 2's automated verify grep pattern:**
- **Issue:** The plan's verify `git diff … | grep '^[+-].*call('` can never match — the source code's regex literal contains a backslash (`call\(`), so the literal string `call(` does not appear in the diff content lines.
- **Fix:** Matched the same intent with `grep '^[+-].*matchAll'` (only line containing it = the verbs regex line) plus `git diff --stat` confirming `1 insertion(+), 1 deletion(-)` — proving only the one regex literal changed, which is the verify's actual fails_when guard (no edits beyond the one literal).
- **Files modified:** none (verify-only adjustment)
- **Commit:** 167c8f4e (unchanged)

No other deviations — plan executed as written.

## Verification Results

- ✅ Task 1 verify: transcript contains 86 and 85; `git status --short -- src/core/api.js` empty
- ✅ Task 2 verify: `node --test` 26 pass / 0 fail; commit message typed `fix(123-00)`; diff shows exactly one regex literal change
- ✅ Task 3 verify: baseline file contains "0 fail" and "2832"

## Commits

- `167c8f4e` fix(123-00): reflow-tolerant verbs pin regex — call( seam absorbs the wrapped dashboard call at src/core/api.js:718 (FMT-08, D-123-1)

## Known Stubs

None.

## Threat Model Check

- T-123-01 (pin tampering): mitigated — diff-stat proves only the regex literal changed; value 86 + audit comment byte-identical.
- T-123-02 (evidence repudiation): mitigated — Format 2 transcript with verbatim commands, counts, and restore confirmation; live-tree-untouched check passed.
- T-123-SC (npm installs): zero installs, as accepted.

No new trust-boundary surface introduced.
