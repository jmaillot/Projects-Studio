---
phase: 173-token-gate-per-route-pins
plan: 02
subsystem: testing
tags: [node-test, token-gate, source-pins, route-window, reflow-tolerance, security-regression]

requires:
  - phase: 173-token-gate-per-route-pins
    provides: routeWindow() brace-bounded slicer + reminder-pass named pin + gate-weakened falsification (plan 01)
provides:
  - PASS_ROUTES-driven named source cases for email-pass, backup-scheduler-pass, backup-rotation-pass (routeWindow + PRECHECK/CALL regexes built with new RegExp)
  - Fifth case pinning restore-probe as the deliberate plain !== outlier in both directions (plain compare present AND passTokenOk absent) with the 4+1 coverage arithmetic in its doc comment
  - test/fixtures/pass-token-gate-wrapped.mjs — intact reflowed guard proving window-regex reflow tolerance (prettier-ignore protected)
affects: [173-03, token-gate-pins, pass-token]

actuals:
  tokens: 2128
  tasks: 3
  commits: 3
  plan_head_before: de5679ba17587756c82946abfc99444fde50a738
  plan_head_after: c125b8de4a57816fbe824ed7ffbe5d0c7a533694

tech-stack:
  added: [] # zero new deps — new RegExp built from PASS_ROUTES array fields, prettier-ignore to preserve the fixture shape
  patterns:
    - PASS_ROUTES data-driven per-route source pins (adding a future route is a one-line array edit)
    - prettier-ignore on a fixture whose shape IS the artifact under test
    - positive witness + negative falsification kept on separate fixtures (wrapped vs weakened)

key-files:
  created:
    - test/fixtures/pass-token-gate-wrapped.mjs
  modified:
    - test/pass-token.test.mjs

key-decisions:
  - "PASS_ROUTES holds only the three remaining routes (reminder keeps its plan-01 standalone case) so the verify gate reads pass 16/17/18 exactly as planned — one case per new named route"
  - "The wrapped fixture is guarded with /* prettier-ignore */ — prettier (printWidth 160) collapsed the reflowed call back to one line on the first pass, which would have destroyed the witness; the multi-line shape IS the artifact under test"
  - "The witness case asserts BOTH directions: the \\s*-tolerant window regexes MATCH the wrapped guard, and a strict single-line regex doesNotMatch it — discrimination is asserted, not just commented"

requirements-completed: [PIN-01]

coverage:
  - id: D1
    description: "Named source cases for email-pass, backup-scheduler-pass, backup-rotation-pass — each over its own brace-bounded window with route-named PRECHECK MISSING / CALL WRAPPED OR REWRITTEN messages (SC-1, SC-4, T-173-04)"
    requirement: PIN-01
    verification:
      - kind: unit
        ref: "test/pass-token.test.mjs#email-pass: its own window carries the unset-env precheck THEN passTokenOk(header, env)"
        status: pass
      - kind: unit
        ref: "test/pass-token.test.mjs#backup-scheduler-pass: its own window carries the unset-env precheck THEN passTokenOk(header, env)"
        status: pass
      - kind: unit
        ref: "test/pass-token.test.mjs#backup-rotation-pass: its own window carries the unset-env precheck THEN passTokenOk(header, env)"
        status: pass
    human_judgment: false
  - id: D2
    description: "Fifth case — restore-probe pinned as the deliberate plain !== outlier: plain compare PRESENT, passTokenOk( ABSENT, 4+1 coverage arithmetic stated (SC-2, T-173-05)"
    requirement: PIN-01
    verification:
      - kind: unit
        ref: "test/pass-token.test.mjs#restore-probe (fifth case, 4+1): the deliberate plain !== outlier stays plain — passTokenOk absent"
        status: pass
    human_judgment: false
  - id: D3
    description: "Reflow-tolerance witness — the window regexes match the intact wrapped guard a strict single-line regex would miss (SC-4/SC-5, T-173-06)"
    requirement: PIN-01
    verification:
      - kind: unit
        ref: "test/pass-token.test.mjs#the reflow-tolerance witness: the window regexes match the intact wrapped guard a single-line regex would miss (gate-wrapped)"
        status: pass
    human_judgment: false

duration: 3 min
completed: 2026-12-11
status: complete
---

# Phase 173 Plan 02: Source Tier — Named Route Pins + 4+1 Outlier + Reflow Witness Summary

**email/scheduler/rotation gates each pinned with named window-based source cases, restore-probe pinned as the documented plain-compare outlier in both directions, and a reflow-wrapped fixture proving the window technique survives prettier — 13 → 18 cases, zero server.js bytes moved.**

## Performance

- **Duration:** 3 min
- **Started:** 2026-12-11T22:04:37Z
- **Completed:** 2026-12-11T22:07:56Z
- **Tasks:** 3
- **Files modified:** 2 (117 insertions, 2 deletions — 1 new fixture)

## Accomplishments

- `PASS_ROUTES` array drives three named source cases (email-pass / backup-scheduler-pass / backup-rotation-pass): each slices its own `routeWindow` and asserts the unset-env precheck THEN the `passTokenOk(header, env)` call, regexes built with `new RegExp` from array fields, failure messages name the route (SC-1) — scheduler/rotation share `BACKUP_TEST_TOKEN` but each pins its OWN header+env pair inside its OWN window (T-173-04)
- The fifth case pins restore-probe as the deliberate plain `!==` outlier in BOTH directions: plain compare PRESENT, `passTokenOk(` ABSENT — uniformising or dropping the guard goes red — with the 4+1 coverage arithmetic stated verbatim in its doc comment (SC-2, T-173-05)
- New fixture `test/fixtures/pass-token-gate-wrapped.mjs`: the intact reminder-pass guard reflowed across lines (if-opener split, wrapped call, split `)) {`), FIXTURE-ONLY docblock, `/* prettier-ignore */` protected; the witness case positively matches the `\s*`-tolerant window regexes on it AND asserts a strict single-line regex does NOT match (SC-4/SC-5, T-173-06)

## QUAL-01 Gate-Row Inputs (per-file case deltas)

| File | Before (cases) | After (cases) | Δ | What landed |
|---|---|---|---|---|
| `test/pass-token.test.mjs` | 13 | 18 | +5 | 3 named route cases (T1), restore-probe fifth case (T2), reflow-tolerance witness (T3) |
| `test/fixtures/pass-token-gate-wrapped.mjs` (new) | — | — | — | preserved intact reflowed guard, prettier-ignore protected, never imported |

Measured: `node --test test/pass-token.test.mjs` → `ℹ pass 18` / 0 fail, exit 0; `node --test test/token-gate-pins.test.mjs` → exit 0 (plan 01's live tier untouched). Phase total prediction carries forward: 3632+6 tests / 3598+7 pass / 0 fail / 34 skipped (N=3, M=2).

## Task Commits

Each task was committed atomically:

1. **Task 1: Named source cases for email-pass, backup-scheduler-pass, backup-rotation-pass (PASS_ROUTES loop)** - `2f788058` (feat)
2. **Task 2: Fifth case — restore-probe stays a deliberate plain !== outlier (4+1 coverage)** - `d467f312` (feat)
3. **Task 3: Wrapped fixture + reflow-tolerance witness** - `c125b8de` (feat)

## Files Created/Modified

- `test/pass-token.test.mjs` - extended: `PASS_ROUTES` array + loop-driven named route cases, restore-probe fifth case with 4+1 arithmetic, reflow-tolerance witness case (13 → 18 cases)
- `test/fixtures/pass-token-gate-wrapped.mjs` - new: server-shaped reminder-pass window with the guard intact but reflowed across lines (FIXTURE ONLY, prettier-ignore)

## Decisions Made

- `PASS_ROUTES` holds only the three remaining routes — the plan's verify gates (`pass 16`/`17`/`18`) fix the case arithmetic at one new case per task, so reminder keeps its plan-01 standalone case rather than being absorbed into the loop
- The wrapped fixture carries `/* prettier-ignore */`: prettier (printWidth 160) collapsed the reflowed call back onto one line on the first `--write` pass, which would have destroyed the witness — the multi-line shape IS the artifact under test, so it is preserved verbatim
- The witness asserts discrimination instead of only commenting it: `assert.doesNotMatch` with the strict single-line regex proves the fixture is genuinely wrapped and the window shape is what survives

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Prettier collapsed the wrapped fixture back to a single line**
- **Found during:** Task 3 (wrapped fixture + reflow-tolerance witness)
- **Issue:** Running `prettier --write` on the new fixture reflowed the wrapped `passTokenOk` call back onto one line (it fits printWidth 160), making the strict single-line doesNotMatch assertion fail — the fixture would have proven nothing
- **Fix:** Restored the reflowed shape and guarded it with `/* prettier-ignore */` plus a docblock note explaining why; verified `prettier --check` now passes with the wrapped shape intact
- **Files modified:** test/fixtures/pass-token-gate-wrapped.mjs
- **Verification:** `node --test test/pass-token.test.mjs` → `ℹ pass 18` / 0 fail; `prettier --check` → clean
- **Committed in:** c125b8de (Task 3 commit)

---

**Total deviations:** 1 auto-fixed (1 bug).
**Impact on plan:** The fix is what makes Task 3's witness real; no scope creep.

## Issues Encountered

None beyond the deviation above.

## User Setup Required

None — no external service configuration required.

## Verification (plan-level, all run this session)

- `node --test test/pass-token.test.mjs` → exit 0, `ℹ pass 18` / 0 fail (matches plan's final gate)
- `node --test test/token-gate-pins.test.mjs` → exit 0 (plan 01's live tier untouched)
- Named cases confirmed for email-pass, backup-scheduler-pass, backup-rotation-pass, restore-probe (fifth case)
- Wrapped fixture exists and the window regexes match it while the strict single-line regex does not (asserted, not commented)
- `git diff de5679ba..HEAD -- server.js` → 0 lines (TEST-ONLY constraint held)
- `grep -c 'passTokenOk(' server.js` → 6 call sites, consistent with the 4+1 arithmetic (4 single-route + 2 webhook) + the 1 non-helper gate

## Next Phase Readiness

- Ready for 173-03: grow `test/token-gate-pins.test.mjs` with the cross-route isolation matrix (all five tokens in one spawned server; `withDb` already imported for the backup-rotation seeded-task case) — the source tier is now complete: every `passTokenOk` call site plus the restore-probe outlier has a named window-based case
- No blockers; `server.js` untouched across both plans of this phase

---
*Phase: 173-token-gate-per-route-pins*
*Completed: 2026-12-11*

## Self-Check: PASSED

- Both files exist on disk: `test/fixtures/pass-token-gate-wrapped.mjs`, `test/pass-token.test.mjs` (18 cases)
- All 3 task commits present in git history (2f788058, d467f312, c125b8de)
- Plan verification re-run: pass-token 18 pass / 0 fail exit 0; token-gate-pins exit 0; server.js diff 0 lines
