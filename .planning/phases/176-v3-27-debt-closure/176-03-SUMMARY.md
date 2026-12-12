---
phase: 176-v3-27-debt-closure
plan: 03
subsystem: test-suite / planning-records
tags: [DEBT-02, W-3, W-4, PIN-01, routeWindow, timing-safe-gates]
requires:
  - PIN-01 per-route pin suite (test/pass-token.test.mjs, 19 executed cases)
  - .planning/v3.27-INTEGRATION-CHECK.md warnings table (W-3/W-4 rows)
  - server.js ADM-02 match-shaped route (:14291) and oidc-clock gate (:8376-8392)
provides:
  - Named case "routeWindow rejects a pathname.match-shaped gate with a clear throw (W-3)"
  - Named case "the oidc-clock route window covers the full inline sha256+timingSafeEqual gate (W-4)"
  - .planning/v3.27-INTEGRATION-CHECK.md "## Phase 176 Resolution (DEBT-02)" section + resolved markers on W-3/W-4 rows
  - Suite arithmetic 19 → 21 in pass-token.test.mjs (3650 total; 3654 phase total with 176-01)
affects:
  - 176-05 (phase total arithmetic record)
  - 178 (gate re-freeze at new measured quadruple)
requirements-completed: [DEBT-02]
actuals:
  tokens: 2368
  tasks: 3
  commits: 3
tech-stack:
  added: []
  patterns:
    - append-only named-case pinning (window-shaped \s*-tolerant regexes; clear-throw contract pin)
key-files:
  created: []
  modified:
    - test/pass-token.test.mjs
    - .planning/v3.27-INTEGRATION-CHECK.md
key-decisions:
  - "W-3 pinned as CONTRACT (the documented clear throw against the live ADM-02 match-shaped route), not by extending the slicer — routeWindow is byte-identical"
  - "W-4 pinned window-shaped with six \s*-tolerant matchers (env read, sha256 both sides, timingSafeEqual, guard ordering, bare 404, no plain compare); no window-length assertion (reflow-proof)"
  - "PASS_ROUTES unchanged: oidc-clock calls neither helper, so adding it would false-red the precondition/call pins"
  - "D-13 resolution note written where the warnings live (v3.27-INTEGRATION-CHECK.md), not in a ledger that never carried them; frontmatter kept as historical record"
duration: 2m20s
completed: 2026-12-12T18:25:36Z
status: complete
plan_head_before: bd07eb66
plan_head_after: 4e6abcd0
commits: 3
---

# Phase 176 Plan 03: W-3/W-4 routeWindow Coverage Gap Closure Summary

**One-liner:** Closed the DEBT-02 routeWindow coverage gap with exactly two appended named cases — the slicer's match-shape limitation pinned as a documented clear throw (W-3) and the seventh timing-safe gate (oidc-clock inline sha256+timingSafeEqual) pinned window-shaped (W-4) — taking the file 19 → 21 executed cases with `routeWindow`/`PASS_ROUTES` byte-identical.

## What Was Built

- **W-3 (Task 1, tracer):** appended `routeWindow rejects a pathname.match-shaped gate with a clear throw (W-3)` after the brace-bound case. It asserts the route-naming throw (`/route \/api\/admin\/admission-policy not found in server\.js/`) against the REAL ADM-02 route (`server.js:14291`, `pathname.match(/^\/api\/admin\/admission-policy$/)`), pinning the limitation as contract: a match-shaped gate fails loudly with the named route, never a silent wrong-window slice. Preceded by a block comment marking it W-3/DEBT-02.
- **W-4 (Task 2):** appended `the oidc-clock route window covers the full inline sha256+timingSafeEqual gate (W-4)` after the W-3 case. Six `\s*`-tolerant matchers over the real 1,267-char brace window (server.js:8376-8392), each with a consequence message: env read (`OIDC_TEST_CLOCK_TOKEN`), `createHash('sha256')` on both sides, `crypto.timingSafeEqual(a, b)`, `if (clockToken)` guard first, bare 404 `fail(res, 404, 'notFound', 'Not found')`, and `doesNotMatch` for a plain `===`/`==` header compare. No window-length assertion (reflow-proof).
- **Task 3 (D-13):** appended `## Phase 176 Resolution (DEBT-02)` to `.planning/v3.27-INTEGRATION-CHECK.md` with one bullet per finding (case names verbatim, 19 → 21 / 3650 / 3654 arithmetic, slicer/array untouched), and marked the W-3 and W-4 warning rows `— resolved at Phase 176 (see Resolution section)`. No other row, cell, or frontmatter field touched.

## Task Commits

| Task | Commit | Description |
| ---- | ------ | ----------- |
| 1 | 237bcddf | test(176-03): pin routeWindow's match-shape limitation as a documented clear throw (W-3) |
| 2 | 72bb7b5f | test(176-03): window-shaped pin for the oidc-clock inline sha256+timingSafeEqual gate (W-4) |
| 3 | 4e6abcd0 | docs(176-03): record W-3/W-4 disposition in the v3.27 integration check (D-13) |

## Coverage

- **W-3 clear-throw contract pin** (`test/pass-token.test.mjs`)
  - verification:
    - kind: test
      ref: `node --test test/pass-token.test.mjs` → `ℹ tests 21 / pass 21 / fail 0`
      status: pass
    - kind: test
      ref: `node --test --test-name-pattern='W-3' …` → `ℹ tests 1 / pass 1 / fail 0`
      status: pass
  - human_judgment: false
- **W-4 oidc-clock window pin** (`test/pass-token.test.mjs`)
  - verification:
    - kind: test
      ref: `node --test --test-name-pattern='W-4' …` → `ℹ tests 1 / pass 1 / fail 0`
      status: pass
    - kind: lint
      ref: `npx eslint test/pass-token.test.mjs` → exit 0; `npx prettier --check` → clean
      status: pass
  - human_judgment: false
- **D-13 resolution record** (`.planning/v3.27-INTEGRATION-CHECK.md`)
  - verification:
    - kind: grep
      ref: `## Phase 176 Resolution (DEBT-02)` present; both case names verbatim; both W-rows carry `resolved at Phase 176`; frontmatter `status: passed_with_warnings` + `warnings: 8` intact
      status: pass
  - human_judgment: false

## Files Created/Modified

- `test/pass-token.test.mjs` — +63 lines, 0 removed (pure append; `routeWindow`, `PASS_ROUTES`, all pre-existing cases byte-identical)
- `.planning/v3.27-INTEGRATION-CHECK.md` — +9/-2 (two row-cell markers + appended resolution section)

## Deviations from Plan

None - plan executed exactly as written. (One non-deviation note: the per-commit slicer/PASS_ROUTES guard was verified against the pre-plan base `bd07eb66` rather than a working-tree diff, because Task 1 was committed before Task 2 ran — the `^-[^-]` count was 0 at both stages, satisfying T-176-05's zero-removed-lines mitigation.)

## Issues Encountered

None. All six W-4 matchers were probe-verified against the live window before writing the case; every verification command passed on first run.

## Next Phase Readiness

- DEBT-02 closed: the suite now sits at 3650 for this plan alone (3648 + 2); 176-05 should record the phase total 3654 (including 176-01's four-case pin suite).
- The slicer contract is unchanged — a future match-shaped token gate still throws the documented route-naming error, now contract-pinned rather than merely warned.
- 178's gate re-freeze must measure the new quadruple on this tree (pass-token file contributes 21 executed cases).

## Self-Check: PASSED

Re-ran every task acceptance criterion and the plan-level verification:

- Full suite: `node --test test/pass-token.test.mjs` → `ℹ tests 21 / pass 21 / fail 0` ✔
- Named runs: W-3 → 1/1, W-4 → 1/1 ✔
- `npx eslint test/pass-token.test.mjs` exit 0 ✔; `npx prettier --check` clean ✔
- Pure append: `git diff -U0 bd07eb66..HEAD -- test/pass-token.test.mjs | grep -c '^-[^-]'` → 0 ✔
- Both files tracked (`git ls-files`) ✔
- `server.js`, `.planning/phases/**`, evidence files: untouched (empty diff) ✔
- Slicer/array diff lines: none ✔
- Integration check: resolution section + both case names + both row markers + intact frontmatter ✔
- Commits exist: 237bcddf, 72bb7b5f, 4e6abcd0 ✔
