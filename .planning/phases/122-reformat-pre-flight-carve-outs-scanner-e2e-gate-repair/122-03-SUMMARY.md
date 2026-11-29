---
phase: 122
plan: 03
subsystem: e2e-gate
tags: [playwright, i18n, baseline, carried-debt]
requires: [122-02]
provides: [e2e-import-abort-fix, 122-E2E-BASELINE, criterion-7-proof]
affects: [123]
tech-stack:
  added: []
  patterns: [test()-wrap-kills-import-abort, record-verbatim-baseline]
key-files:
  created:
    - .planning/phases/122-reformat-pre-flight-carve-outs-scanner-e2e-gate-repair/122-E2E-BASELINE.md
    - .planning/phases/122-reformat-pre-flight-carve-outs-scanner-e2e-gate-repair/notes/e2e-one-test-failure-proof.txt
  modified:
    - e2e/await-access.spec.mjs
decisions:
  - "Actual baseline is 159 executed / 154 passed / 5 failures — flows 2FA-fr passed this run; recorded verbatim per D-122-6 and flagged for Phase 123"
  - "operator-revoke-cycle (en+fr) fails on a genuinely pre-existing missing key settings.operator.title — untouched carried debt"
metrics:
  duration: 34m
  completed: 2026-11-29T16:20Z
status: complete
actuals:
  tokens: 52000
  tasks: 3
  commits: 3
commits: 3
plan_head_before: ed7f7eb29f583cbc2e58abadcb199467c03ab9ac
plan_head_after: 9ee9b116d3c933cf759be3cc6ce82033e2afe9ee
---

# Phase 122 Plan 03: E2E Gate Repair & Baseline Summary

**One-liner:** Killed the module-top-level import abort in `e2e/await-access.spec.mjs` (one `test('WSG-11: …')` wrap, 9 real keys), proved one-missing-key→one-failed-test, and recorded the one-run e2e baseline (159 executed / 154 passed / 5 failures with signatures, wall clock 6.6 min) for Phase 123 to compare against.

## What was done

- **Task 1 (E2E-01):** Wrapped the WSG-11 key×catalogue loop in a single `test('WSG-11: the await-page + operator-console keys exist in all 5 catalogues', () => …)`, keeping the comment block, message-assert style and 5-locale imports untouched. Key list updated to real truth: dropped `demoteShort`/`demoteConfirm`, added `demoteNote`/`confirm` (D-122-4/5/7). `playwright.config.mjs` untouched. `--list` went from "Total: 0 tests in 0 files" to **159 tests in 27 files**.
- **Task 2 (E2E-03):** Criterion-7 proof in `notes/e2e-one-test-failure-proof.txt`: baseline spec run green (4 passed); deleting `settings.operator.toastDemoted` from en.json → exactly WSG-11 failed, 3 other tests still executed (per-test failure, no abort); key restored byte-identically via `git checkout -- src/locales/en.json` (git status clean, `git diff --exit-code` green, re-run green).
- **Task 3 (E2E-02, D-122-6/8/9/14):** One full `npm run e2e`, wall clock **399 s (6.6 min)**, `E2E_REUSE_SERVER` unset, retries 0, no timeout retry needed. Baseline recorded in `122-E2E-BASELINE.md`.

## Deviations from Plan

### [E2E-02 actuals deviation — flagged, recorded verbatim per D-122-6]

- **Expected:** 155 executed / 149 passed / 6 failures (incl. `flows` 2FA-fr).
- **Actual:** 159 executed / 154 passed / 5 failures — `flows` 2FA-fr **passed** this run (no flaky flag, retries 0). The 155 figure was an estimate (STATE.md A1); the true post-repair count is 159.
- **Mitigation:** 122-E2E-BASELINE.md states both columns and instructs Phase 123 to compare against the recorded ACTUAL list of 5 (spec + first-failure signature each). No fixes applied (D-122-4).
- Discovered along the way: `operator-revoke-cycle` (en+fr) fails on a genuinely missing catalogue key `settings.operator.title` (absent from en/fr since before this phase) — carried debt, untouched.

None otherwise — plan executed as written.

## Known Stubs

None.

## Threat Flags

None — no new network/auth/file surface; playwright config env untouched (T-122-07 honoured), en.json restored byte-identically (T-122-08), actuals recorded verbatim (T-122-09), zero installs (T-122-SC).

## Commits

- `954e98c6` test(122-03): repair await-access spec — wrap WSG-11 key loop in one test() with real keys (E2E-01)
- `d16a53d0` test(122-03): criterion-7 proof — one missing catalogue key fails exactly one test (E2E-03)
- `9ee9b116` test(122-03): record e2e baseline — 159 executed / 154 passed / 5 failures with signatures (E2E-02)

## Self-Check: PASSED

All 3 task files found, all 3 commit hashes verified, measured commit count 3 from ledger.
