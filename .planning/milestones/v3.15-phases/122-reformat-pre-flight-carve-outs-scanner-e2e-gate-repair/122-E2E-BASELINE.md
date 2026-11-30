# 122 E2E Baseline — the recorded pre-reformat failure list (D-122-6/8/9)

**Recorded:** 2026-11-29 · **Tree:** `954e98c6` (await-access spec repaired, en.json restored)
**Command:** `npm run e2e` (= `playwright test --config e2e/playwright.config.mjs`), `E2E_REUSE_SERVER` unset, `retries: 0` locally, explicit `timeout 1200` budget.
**Wall clock:** 399 s (6.6 min) — one run, no retry needed (D-122-14).

## Executed totals (ACTUALS, verbatim)

| Metric | Expected (ROADMAP criterion 6) | Actual this run |
|---|---|---|
| Executed | 155 / 0 aborted | **159** (all specs imported — `--list` also reports 159 tests in 27 files) |
| Passed | 149 | **154** |
| Failed | 6 | **5** |

**Deviation from the expected set (flagged per plan Task 3):** the expected list contained
`flows (2FA-fr)` as a 6th failure; that test **passed** in this run (not flaky-flagged, no retry).
The 155 figure was an estimate (STATE.md A1) — the true count was only observable post-repair and
is 159 (the WSG-11 wrap turned the loop into 1 test; spec-load errors had hidden 4 of them).
Per D-122-6 the ACTUAL list below is what Phase 123 compares against — exactly these 5 failures
with exactly these signatures. Note: the `operator-revoke-cycle` pair fails on a genuinely missing
catalogue key (`settings.operator.title` absent from en/fr since before this phase) — carried debt,
NOT touched by 122-03 (D-122-4).

## The recorded failures (spec name + first failure signature line)

| # | Spec | Test | First failure line |
|---|------|------|--------------------|
| 1 | `e2e/backup-console-restore-op.spec.mjs` | `phase 94 restore-operator unified history › the restore operator sees only fail-closed permitted rows in the unified history` (spec.mjs:95) | `Error: expect(locator).toBeVisible() failed` |
| 2 | `e2e/dashboard.spec.mjs` | `admin sees the four-panel dashboard, a task row opens the drawer; member is blocked and sees My access` (spec.mjs:104) | `Error: expect(locator).toBeVisible() failed` |
| 3 | `e2e/french-overflow.spec.mjs` | `the 21-route French sweep: every route proves a French marker, then zero English-catalogue leaks` (spec.mjs:620) | `Error: route members: untranslated English served` |
| 4 | `e2e/operator-revoke-cycle.spec.mjs` | `phase 22 operator revoke cycle › the operator revokes the victim through the settings card; the victim gets the honest teardown and the operator survives (en)` (spec.mjs:170) | `Error: catalogue key missing in en: settings.operator.title` |
| 5 | `e2e/operator-revoke-cycle.spec.mjs` | same test, `(fr)` variant (spec.mjs:170) | `Error: catalogue key missing in fr: settings.operator.title` |

Raw transcript: `/tmp/opencode/e2e-baseline-full.log` (executor session scratch — signatures above are verbatim from it).

## Contract

Phase 123's e2e zone commit must produce **exactly this list** — same 5 spec/test entries with the
same first-failure signatures — and no new failures. Anything else is a reformat regression.
