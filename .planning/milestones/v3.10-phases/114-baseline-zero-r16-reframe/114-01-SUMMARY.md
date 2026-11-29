---
phase: 114-baseline-zero-r16-reframe
plan: 01
subsystem: tests/locales/docs
tags: [baseline-zero, d06-timebomb, french-typography, r16-reframe]
requires: [R-18 ruling, R-21 ruling, HOUSEKEEPING-DEBTS.md census]
provides: [0-documented-failure baseline, R-16 family record (backup-routes + locale-registry-fixture + governance:242)]
affects: [115-lint-exit-0]
tech-stack:
  added: []
  patterns: [window-relative fixture stamps (Date.now() − 86400000), annotate-not-rewrite bracketed v3.10 annotations]
key-files:
  created: []
  modified:
    - test/webhook-routes.test.mjs
    - src/locales/fr.json
    - test/governance.test.mjs
    - test/backup-routes.test.mjs
    - test/locale-registry-fixture.test.mjs
    - .planning/PROJECT.md
decisions:
  - "D-06 fix: single relative const NOW = Date.now() - 86400000 feeding all NOW call sites; server.js window logic untouched"
  - "fr.json edited via programmatic per-key mechanical rules (U+2019 / NBSP / NNBS / guillemet NBSP padding); placeholder tokens grep-guarded"
  - "R-16 family record names governance.test.mjs:242 (not webhook-routes) per R-21; webhook-routes 404 transient noted as D-06 time-bomb"
metrics:
  duration: ~9 min
  completed: 2026-11-28T20:55Z
  tasks: 3
  commits: 3
plan_head_before: e8882d0e43e8fc959ed68fa8ba71732cb5ad4288
plan_head_after: 2fec8bba
status: complete
actuals:
  tokens: 9000
  tasks: 3
  commits: 3
---

# Phase 114 Plan 01: Baseline → Zero + R-16 Reframe Summary

**One-liner:** D-06 time-bomb killed (relative NOW fixture), 21 fr.json keys typography-clean (0 D-05 breaches), R-16 family record corrected to governance.test.mjs:242 — full suite green at 2836 tests / 0 failures.

## What Was Done

### Task 1 — D-06 time-bomb fix (BASE-01) — commit 88c1ea31
- `const NOW = Date.now() - 86400000` replaces the fixed `2026-11-15T12:00:00Z` instant; two-line window-relative intent comment above it.
- All NOW call sites (:24, :121 window-critical dead delivery, :154, :209/:222/:233/:241/:242) derive from the single const. server.js untouched.
- Isolated verify: **12 pass / 0 fail** (previously 1 fail: D-06 `active` vs `failing`).

### Task 2 — french-typography zero-breach (BASE-02) — commit e5af66ed
- Re-ran the D-05 checker first: live output listed 23 breach lines across the 21 expected keys (checker output treated as authoritative worklist).
- Pre-edit grep for literal-byte dependencies in test/src: **0 matches** — no test or code asserts the old strings; no test expectations needed fixing.
- Applied mechanical rules only: `'`→`’`, plain space→NBSP before `:`, →NNBS before `?`, NBSP-padded `« »`. Placeholders `{name}`/`{ws}`/`{n}` untouched (programmatic placeholder-count guard ran before write).
- Verify: french-typography **9 pass / 0 fail**; `npm run i18n:scan` → 0 literals/0 pending/0 placeholder-mismatch; locale + catalogue suites (build-locales, catalogue, i18n-locale, locale-registry-fixture, locale-negotiate, locale-account) **79 pass / 0 fail** — ×5 parity intact.

### Task 3 — R-16 reframe + PROJECT.md annotations (HK-05, R-21) — commit 2fec8bba
- governance.test.mjs: R-16 header block naming the :242 members-test sighting, cross-referencing backup-routes + locale-registry-fixture, citing 111-VERIFICATION Note 1 with the R-21 misattribution correction.
- backup-routes header: sibling corroboration extended to governance:242 (+ webhook-routes 404 transient noted as the D-06 time-bomb, NOT contention); "exactly 2 documented failures" baseline identity retired via bracketed v3.10 annotation (annotate-not-rewrite).
- locale-registry-fixture: one added line cross-referencing governance:242 — all three blocks name the complete family.
- PROJECT.md: four bracketed v3.10 annotations (baseline→0, webhook-routes misattribution, known-gaps retirement) riding beside the untouched historical sentences.
- Deviation note: first header draft contained `.planning/phases/111-*/111-VERIFICATION.md` — the `*/` inside the path closed the block comment (SyntaxError caught by isolated run before commit); corrected to `111-VERIFICATION.md` in the same task.

## End-State Gate (R-18) — full suite

- `npm test` → **2836 tests / 2805 pass / 0 fail / 31 skipped** (4m35).
- **0 documented failures. 0 flakes** — the R-16 contention family did not fire; no isolated-green rerun needed.
- Pins unchanged: data-a 635 / data-v 94 / data-r 64 / verbs 86 (i18n-shell + i18n-toast pin assertions passed within the suite) — no same-commit pin annotation required.
- `git diff --stat` across the plan: only the 6 declared files; zero server.js / src logic diff (fr.json is the allowed locale file). package.json untouched — zero new deps.

## Deviations from Plan

**1. [Rule 1 - Bug] `*/` inside a comment-block file path broke governance.test.mjs syntax**
- **Found during:** Task 3 isolated verify
- **Issue:** `.planning/phases/111-*/111-VERIFICATION.md` in the R-16 header comment — the `*/` terminated the block comment early (SyntaxError: Unexpected number).
- **Fix:** dropped the glob, cited `111-VERIFICATION.md` directly.
- **Files modified:** test/governance.test.mjs
- **Commit:** 2fec8bba (same task commit)

Census note: the research census said "47 breaches / 47 lines"; the live checker output listed 23 lines across the same 21 keys (some keys carry multiple rules; the checker reports the key-level aggregate differently). The checker output was treated as authoritative per the plan; all listed breaches were fixed and the suite is at 0.

## Self-Check: PASSED

- test/webhook-routes.test.mjs: FOUND — commit 88c1ea31
- src/locales/fr.json: FOUND — commit e5af66ed
- test/governance.test.mjs, test/backup-routes.test.mjs, test/locale-registry-fixture.test.mjs, .planning/PROJECT.md: FOUND — commit 2fec8bba
- Full suite evidence: 2836/2805/0/31 — above.
- Commits measured: `git rev-list --count e8882d0e..HEAD` = 3.
