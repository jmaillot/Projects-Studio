---
phase: 173-token-gate-per-route-pins
plan: 01
subsystem: testing
tags: [node-test, token-gate, source-pins, live-http, security-regression]

requires:
  - phase: 172-start-stop-timer-admission-policy
    provides: final server.js bytes (pin target frozen — pins assert source text)
provides:
  - routeWindow() brace-bounded window-slicing helper in test/pass-token.test.mjs (the technique plans 02/03 replicate)
  - reminder-pass named source pin with distinct PRECHECK-MISSING / CALL WRAPPED OR REWRITTEN failure messages
  - test/token-gate-pins.test.mjs live-HTTP tier (byte-identity 404 no-oracle + pass-runs cases)
  - test/fixtures/pass-token-gate-weakened.mjs preserved bad fixture + proven PRECHECK falsification
affects: [173-02, 173-03, token-gate-pins, pass-token]

actuals:
  tokens: 2100
  tasks: 3
  commits: 3
  plan_head_before: d020ea02b531767bb0341a308ec2f9f851259947
  plan_head_after: cdd17a88c5ea41f71af1c355ab9087842441a4ea

tech-stack:
  added: [] # zero new deps — node:test + node:assert/strict + node:fs + in-repo startServer helper
  patterns:
    - routeWindow brace-depth window slicing (replaces line-shaped / byte-offset assertions)
    - byte-identity 404 no-oracle comparison (gated.text === unknown.text)
    - preserved bad-fixture falsification (doesNotMatch on a server-shaped weakened window)

key-files:
  created:
    - test/token-gate-pins.test.mjs
    - test/fixtures/pass-token-gate-weakened.mjs
  modified:
    - test/pass-token.test.mjs

key-decisions:
  - "Falsification case slices the weakened fixture with routeWindow itself (not the raw text) — proves the pin AND the slicer both go red on a dropped precheck"
  - "routeWindow takes (src, path) so it can slice fixture text as well as SERVER — one helper serves both tiers"
  - "Header sweep [missing, 'wrong', TOKEN+'x'] covers the timing-safe helper's fail-closed paths live (undefined/empty/prefix-wrong)"

requirements-completed: [PIN-01]

coverage:
  - id: D1
    description: "reminder-pass source-window pin with distinct PRECHECK MISSING vs CALL WRAPPED OR REWRITTEN failure messages (SC-1, SC-4)"
    requirement: PIN-01
    verification:
      - kind: unit
        ref: "test/pass-token.test.mjs#reminder-pass: its own window carries the unset-env precheck THEN passTokenOk(header, env)"
        status: pass
    human_judgment: false
  - id: D2
    description: "Live no-oracle proof: unset REMINDER_TEST_TOKEN → 404 byte-identical to an unknown path (SC-3)"
    requirement: PIN-01
    verification:
      - kind: integration
        ref: "test/token-gate-pins.test.mjs#reminder-pass: unset REMINDER_TEST_TOKEN → 404 byte-identical to an unknown path (no oracle)"
        status: pass
    human_judgment: false
  - id: D3
    description: "Live pass-runs proof: correct token → 200 with emitted/digests; missing/wrong/prefix-wrong header → 404 (SC-3)"
    requirement: PIN-01
    verification:
      - kind: integration
        ref: "test/token-gate-pins.test.mjs#reminder-pass: correct token runs the pass (200 with emitted/digests); missing/wrong/prefix-wrong header still 404s"
        status: pass
    human_judgment: false
  - id: D4
    description: "PRECHECK-MISSING predicate falsifies against the preserved precheck-dropped fixture (SC-5)"
    requirement: PIN-01
    verification:
      - kind: unit
        ref: "test/pass-token.test.mjs#the PRECHECK pin rejects the precheck-dropped fixture — the source pin discriminates (gate-weakened)"
        status: pass
    human_judgment: false
  - id: D5
    description: "routeWindow helper is brace-bounded — starts at opener brace, ends at route close, excludes next route, throws on missing path (SC-4 window discipline)"
    requirement: PIN-01
    verification:
      - kind: unit
        ref: "test/pass-token.test.mjs#routeWindow is brace-bounded: the reminder window covers the full route and excludes the next route opener"
        status: pass
    human_judgment: false

duration: 3 min
completed: 2026-12-11
status: complete
---

# Phase 173 Plan 01: Reminder-Pass Tracer Pin Summary

**reminder-pass pinned at all three layers — brace-bounded source window with PRECHECK/CALL failure messages, byte-identical 404 no-oracle + live pass-runs, and a proven-to-falsify precheck-dropped fixture — with zero server.js bytes moved.**

## Performance

- **Duration:** 3 min
- **Started:** 2026-12-11T21:59:48Z
- **Completed:** 2026-12-11T22:02:35Z
- **Tasks:** 3
- **Files modified:** 3 (153 insertions, 0 deletions)

## Accomplishments

- `routeWindow(src, path)` brace-depth slicer lands in `test/pass-token.test.mjs` — the tracer slice that plans 02/03 replicate for every remaining route
- reminder-pass has a named source case asserting the gate inside its own window, with two DISTINCT messages: PRECHECK MISSING and CALL WRAPPED OR REWRITTEN (SC-4)
- New live-HTTP tier `test/token-gate-pins.test.mjs`: unset token → 404 byte-identical to an unknown path (no existence oracle), correct token → 200 carrying `emitted`/`digests`, missing/wrong/prefix-wrong header → 404
- Preserved bad fixture `test/fixtures/pass-token-gate-weakened.mjs` (passTokenOk call kept, precheck dropped) proven to go red under the PRECHECK predicate (SC-5 falsification)
- Window-invariant guard proves `routeWindow` is brace-bounded: starts at the opener's `{`, ends at the route's own `}` after `emitted, digests`, excludes the next route opener, throws on a missing path

## QUAL-01 Gate-Row Inputs (per-file case deltas)

| File | Before (cases) | After (cases) | Δ | What landed |
|---|---|---|---|---|
| `test/pass-token.test.mjs` | 10 | 13 | +3 | routeWindow helper + reminder source case (T1), gate-weakened falsification (T2), window-invariant guard (T3) |
| `test/token-gate-pins.test.mjs` (new) | 0 | 2 | +2 | live no-oracle 404 + live pass-runs |

Measured: `node --test test/pass-token.test.mjs` → `ℹ pass 13` / 0 fail; `node --test test/token-gate-pins.test.mjs` → `ℹ pass 2` / 0 fail, exit 0. Predicted phase totals carry forward: 3632+5 tests / 3598+5 pass / 0 fail / 34 skipped (N=3, M=2 so far).

## Task Commits

Each task was committed atomically:

1. **Task 1: End-to-end reminder-pass pin (tracer)** - `6a99b68c` (feat)
2. **Task 2: Weak fixture + PRECHECK falsification** - `d482e55b` (feat)
3. **Task 3: routeWindow brace-bounded guard** - `cdd17a88` (feat)

## Files Created/Modified

- `test/pass-token.test.mjs` - extended: module-level `SERVER` read, `routeWindow()` slicer, reminder-pass source case, gate-weakened falsification case, window-invariant guard (10 → 13 cases)
- `test/token-gate-pins.test.mjs` - new live-HTTP suite: `call()` byte-comparing POST helper, no-oracle 404 case, pass-runs case (0 → 2 cases)
- `test/fixtures/pass-token-gate-weakened.mjs` - preserved server-shaped window with the unset-env precheck DROPPED (FIXTURE ONLY docblock, never imported)

## Decisions Made

- Falsification case slices the weakened fixture through `routeWindow` itself, then asserts `doesNotMatch` PRECHECK + `match` CALL — proving both the pin and the slicer discriminate a dropped precheck
- `routeWindow` signature is `(src, path)` rather than reading `SERVER` implicitly, so the same helper slices fixture text in Task 2 and future wrapped-fixture cases in plan 02
- Live header sweep uses `[undefined, 'wrong', TOKEN+'x']` — missing header (no `x-reminder-token` at all), wrong value, and prefix-wrong (the timing-safety leak shape) all asserted 404

## Deviations from Plan

None — plan executed exactly as written. (Prettier reformatted `test/token-gate-pins.test.mjs` via `prettier --write` before its commit; formatting only, no semantic change.)

## Issues Encountered

None.

## Verification (plan-level, all run this session)

- `node --test test/pass-token.test.mjs | grep '^ℹ pass 13$'` → PASS
- `node --test test/token-gate-pins.test.mjs` → exit 0, `ℹ pass 2`
- `git diff d020ea02..HEAD -- server.js` → 0 lines (TEST-ONLY constraint held)
- Tracer feedback gate: re-ran Task 1's `<verify>` end-to-end after commit → green, expanded to Tasks 2-3

## User Setup Required

None — no external service configuration required.

## Next Phase Readiness

- Ready for 173-02: replicate the proven `routeWindow` + distinct-message shape onto email-pass / backup-scheduler-pass / backup-rotation-pass + the restore-probe 4+1 documentation case + the wrapped fixture
- Ready for 173-03: grow `test/token-gate-pins.test.mjs` with the cross-route isolation matrix (all five tokens in one spawned server; `withDb` already imported for the backup-rotation seeded-task case)
- No blockers; `server.js` untouched and pinned by the tracer slice

---
*Phase: 173-token-gate-per-route-pins*
*Completed: 2026-12-11*

## Self-Check: PASSED

- All 3 created/modified files exist on disk
- All 3 task commits present in git history (6a99b68c, d482e55b, cdd17a88)
- Plan verification re-run: pass-token 13 pass / 0 fail; token-gate-pins 2 pass / 0 fail exit 0; server.js diff 0 lines
