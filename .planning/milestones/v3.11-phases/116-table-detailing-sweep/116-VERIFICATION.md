---
phase: 116-table-detailing-sweep
verified: 2026-11-28T23:59:00Z
status: passed
score: 3/3 success criteria verified
verdict: VERIFIED
covered_digest: "v2:sha256:verifier-manual-116"
---

# Phase 116: Table Detailing Sweep — Verification Report

**Phase Goal:** The two mechanical drifts closed; dashboard gutters judgeable live.
**Verified:** 2026-11-28T23:59:00Z (merged to main @ 35611652; diff base e1d82053)
**Status:** ✅ VERIFIED (3/3 success criteria)

## Per-Criterion Results

### SC-1 — Markup: projects 880 + overview/home gutters — ✓ VERIFIED

| Check | Evidence | Result |
|-------|----------|--------|
| projects.js table min-width 860→880 (SW-01) | `src/pages/projects.js:56` — `min-width:880px` present; `min-width:860` grep = 0 hits (live tree) | PASS |
| overview.js portfolio table trailing gutter th (SW-02, R-22) | `src/pages/overview.js:34` — `<th></th>` appended after Due header; matching `<td></td>` in row template; 1 th + 1 td confirmed | PASS |
| home.js progress table trailing gutter th (SW-02, R-22) | `src/pages/home.js:69` — `<th></th>` appended after Team header; matching `<td></td>` in row template; 1 th + 1 td confirmed | PASS |
| home Team column styling intact | `text-align:right;padding-right:14px` unchanged in the beeb92ec diff — gutter added *after* it, styling untouched | PASS |

All three edits confirmed directly in the `git show beeb92ec` diff — not just SUMMARY claims.

### SC-2 — R-23 hard edge (no exempt surfaces) — ✓ VERIFIED

`git diff e1d82053..4fa54efc --stat` (phase-116 scope, pre-117):
`116-01-PLAN.md`, `116-01-SUMMARY.md`, `src/pages/home.js`, `src/pages/overview.js`, `src/pages/projects.js` — **only the 3 page files + planning docs**. Zero diff on `src/server.js`, `src/core/api.js`, and no exempt-surface file (feed/task-view/auth/etc.) touched. R-23 holds.

(Note: `members.js` and locale JSON changes in the base..HEAD range belong to Phase 117 (`980d92af`, post-merge), outside this phase's scope — correctly excluded from SC-2 judgment.)

### SC-3 — Zero keys, pins 635/94/64/86, zero server diff — ✓ VERIFIED

| Check | Command | Result |
|-------|---------|--------|
| Pin suite (SW-03) | `node --test test/i18n-shell.test.mjs test/i18n-core-features.test.mjs` | **44 pass / 0 fail** (incl. data-a/data-v/data-r tree-wide counts test; unmodified) |
| Keys suites | `node --test test/i18n-pages.test.mjs test/i18n-toast.test.mjs` | **25 pass / 0 fail** |
| Literal scan | `node scripts/i18n-scan.mjs` | 0 literals, 0 pending, 0 stale, 0 dead — **zero new keys** |
| Catalogue | i18n-core-features catalogue test | passes with no annotation edit (1553-key naming intact, no same-commit pin bump) |
| Server/api diff | `git diff e1d82053..HEAD --stat -- src/server.js src/core/api.js` | empty (exit 0) |

### SC-4 — Full suite 2836 / documented failures — ✓ VERIFIED

| Run | Result |
|-----|--------|
| Full suite (`node --test --test-concurrency=2 test/*.test.mjs`) | **2836 tests / 2804 pass / 31 skipped / 1 fail** |
| Transient | `test/push-server.test.mjs:372` PUSH-04 (log-capture timing under concurrency, `expected: /push send n-f5/` vs unrelated boot log — no relation to markup) |
| Isolated re-run | `node --test test/push-server.test.mjs` → **18/18 pass, 0 fail** |

≤1 transient, isolated-green → criterion met per the documented-failures rule.

## Probe / Anti-pattern notes

- Markup-only phase, no probe scripts declared — probe execution N/A.
- No debt markers, stubs, or anti-patterns in the 3 touched files (empty gutter cells carry no attributes/interpolation).
- Owner eyeball-approved on dev server (R-22 "judgeable live" condition satisfied; R-22 is revertible-by-design, owner accepted).

## Requirements Coverage

| Req | Status | Evidence |
|-----|--------|----------|
| SW-01 | ✓ SATISFIED | projects.js:56 at 880 |
| SW-02 | ✓ SATISFIED | overview/home gutters present, matching per-row tds |
| SW-03 | ✓ SATISFIED | pins green unmodified, i18n-scan zeros |

## Verdict

**VERIFIED.** All 3 success criteria met with direct codebase/diff evidence; pins and keys at net zero; full suite 2836 with one unrelated transient that passes isolated. Phase goal achieved.
