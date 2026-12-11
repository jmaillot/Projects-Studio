---
phase: 173-token-gate-per-route-pins
plan: 03
subsystem: testing
tags: [node-test, token-gate, live-http, isolation-matrix, no-oracle, security-regression]

requires:
  - phase: 173-token-gate-per-route-pins
    provides: plan 01 tracer live tier (call() byte-comparing helper, UNKNOWN constant) + plan 02 complete source tier (18 named window cases)
provides:
  - test/token-gate-pins.test.mjs at 5 live cases: per-route unset→byte-identical 404, bad-header sweep, non-vacuous pass-runs proofs (email/scheduler/rotation/webhook entry), cross-route isolation matrix, backup-pair coupling + rotation independence, restore-probe lockRow pass-runs + distinct post-gate 404
  - QUAL-01 gate-row inputs: per-file case-delta table + predicted full-suite quadruple (3645/3611/0/34) — CONFIRMED by the observed run
affects: [175-quality-seal, token-gate-pins, pass-token]

actuals:
  tokens: 4400 # chars/4 over the realized diff (15286 chars across test/)
  tasks: 3
  commits: 3 # MEASURED: git rev-list --count d8f7b5be..HEAD
  plan_head_before: d8f7b5bef10c9a14cb815ea2db4d6c35ce589702
  plan_head_after: cf1cecea15b6b0dc2b62b3e78264c3296d9c8a4b

tech-stack:
  added: [] # zero new deps — node:test + in-repo startServer/withDb helpers only
  patterns:
    - one-server-per-env-shape-group (unset group, set-token group, seeded-rotation group) inside the ~60 s budget
    - non-vacuous pass-runs proofs (seeded backup_runs exceed keep.daily → deleted >= 1, not the gate-only empty report)
    - off-diagonal isolation loop over the full RESEARCH matrix with byte-identity per cell

key-files:
  created: []
  modified:
    - test/token-gate-pins.test.mjs

key-decisions:
  - "Pass-runs proofs are non-vacuous by seeding: 9 same-'daily'-bucket succeeded runs make keep.daily=7 expire 2 runs — rotation must report deleted >= 1 and name the task, never the gate-only {scanned:0,...} shape"
  - "Scheduler's empty run is asserted as fired === 0 explicitly — the honest non-vacuous outcome for a sweep with nothing due — not a loose typeof check"
  - "The isolation matrix seeds a future next_run_at so the scheduler fires nothing while rotation scans real rows — independence is proven, not assumed"
  - "restore-probe's post-gate 404 ('Unknown probe action') is asserted byte-DIFFERENT from the no-oracle 404, closing the false-green trap (T-173-09)"

requirements-completed: [PIN-01]

coverage:
  - id: D1
    description: "Live behaviour tier: unset env → byte-identical 404 and bad-header sweep → same 404 for email-pass, backup-scheduler-pass, backup-rotation-pass and the webhook-pass entry guard (SC-3, T-173-07)"
    requirement: PIN-01
    verification:
      - kind: integration
        ref: "test/token-gate-pins.test.mjs#email-pass, backup-scheduler-pass, backup-rotation-pass, webhook-pass entry: bad headers → byte-identical 404; correct token runs each pass"
        status: pass
    human_judgment: false
  - id: D2
    description: "Non-vacuous pass-runs proofs: email purged number + calls, scheduler fired === 0, webhook entry claimed/calls, rotation seeded task → scanned >= 1 / deleted >= 1 / tasks non-empty (SC-3)"
    requirement: PIN-01
    verification:
      - kind: integration
        ref: "test/token-gate-pins.test.mjs#backup-rotation-pass: correct token runs the pass on a seeded task (scanned >= 1, tasks non-empty) — not the vacuous empty report"
        status: pass
    human_judgment: false
  - id: D3
    description: "Cross-route isolation matrix on one all-tokens server: 25 off-diagonal cells 404 byte-identically; backup pair shares BACKUP_TEST_TOKEN deliberately; rotation passes independently (SC-5, T-173-08)"
    requirement: PIN-01
    verification:
      - kind: integration
        ref: "test/token-gate-pins.test.mjs#cross-route isolation matrix: foreign headers 404 byte-identically everywhere; the backup pair shares its token deliberately; rotation passes independently of the scheduler"
        status: pass
    human_judgment: false
  - id: D4
    description: "restore-probe pass-runs trap: {action:'lockRow'} → 200 { lock }; bare {} → the DISTINCT 'Unknown probe action' 404, byte-different from the no-oracle 404 (T-173-09)"
    requirement: PIN-01
    verification:
      - kind: integration
        ref: "test/token-gate-pins.test.mjs#cross-route isolation matrix (restore-probe segment: lockRow 200 + Unknown probe action notEqual)"
        status: pass
    human_judgment: false
  - id: D5
    description: "QUAL-01 gate-row inputs recorded: per-file case deltas (pass-token 10→18 Δ+8; token-gate-pins 0→5 Δ+5) and predicted full-suite quadruple 3645/3611/0/34 — observed run matches exactly, suite_exit=0 (SC-5)"
    requirement: PIN-01
    verification:
      - kind: command
        ref: "node --test --test-concurrency=2 --test-timeout=120000 test/*.test.mjs → ℹ tests 3645 / pass 3611 / fail 0 / skipped 34, suite_exit=0"
        status: pass
    human_judgment: false

duration: 14 min
completed: 2026-12-11
status: complete
---

# Phase 173 Plan 03: Live Behaviour Tier — Pass-Runs, Isolation Matrix, Gate-Row Deltas Summary

**Every gate's live behaviour pinned on the real spawned server — unset → byte-identical 404, bad header → same, correct token → a non-vacuous pass (seeded rotation deletes real runs); the full cross-route isolation matrix holds with the backup pair's deliberate coupling; QUAL-01's predicted quadruple 3645/3611/0/34 was written BEFORE the seal and the observed run matches exactly (suite_exit=0).**

## Performance

- **Duration:** 14 min
- **Started:** 2026-12-11T22:10:28Z
- **Completed:** 2026-12-11T22:24:16Z
- **Tasks:** 3
- **Files modified:** 1 (245 insertions, 0 deletions)

## Accomplishments

- Per-route live 404 byte-identity: with the route's env UNSET, email-pass / backup-scheduler-pass / backup-rotation-pass / webhook-pass entry guard all 404 byte-identical to an unknown path (`gated.text === unknown.text`) — no existence oracle (T-173-07); with the env SET, missing / `'wrong'` / correct-prefix-wrong-suffix headers 404 with the SAME body
- Non-vacuous pass-runs proofs on the REAL routes: email → 200 with `calls` array + `typeof purged === 'number'`; scheduler → 200 with `fired === 0` asserted explicitly (the honest empty-scheduler outcome); webhook entry guard → 200 pass object with `claimed`/`calls`; rotation → 200 over a seeded task (9 same-'daily'-bucket succeeded runs, keep.daily=7) reporting `scanned >= 1`, `deleted >= 1`, `tasks[]` naming the seeded task — never the gate-only empty report
- Cross-route isolation matrix in ONE all-five-tokens server: 25 off-diagonal header→route cells each 404 byte-identically (with all tokens set, a wrong header is the only possible 404 cause); the backup pair's shared `BACKUP_TEST_TOKEN` pinned as deliberate (both scheduler and rotation open on `x-backup-token`); rotation's non-empty report produced BEFORE any scheduler call with `fired === 0` — independence proven, not assumed (T-173-08)
- restore-probe pass-runs trap closed: `{action:'lockRow'}` → 200 `{ lock }` (never plain `'Not found'`), and a bare `{}` past the gate → the DISTINCT `'Unknown probe action'` 404 asserted byte-DIFFERENT from the no-oracle 404 (T-173-09)
- QUAL-01 gate-row inputs recorded below: per-file case-delta table + predicted full-suite quadruple, confirmed by the observed full-suite run

## QUAL-01 Gate-Row Inputs (per-file case deltas)

| File | Before (cases) | After (cases) | Δ | What landed |
|---|---|---|---|---|
| `test/pass-token.test.mjs` | 10 | 18 | +8 | plan 01: routeWindow helper + reminder source pin + gate-weakened falsification + window guard (+3); plan 02: 3 named route cases + restore-probe 4+1 outlier + reflow-tolerance witness (+5) |
| `test/token-gate-pins.test.mjs` (new, phase 173) | 0 | 5 | +5 | plan 01: live no-oracle 404 + reminder pass-runs (+2); plan 03: bad-header sweep + non-vacuous pass-runs for email/scheduler/webhook-entry (+1), seeded-rotation pass-runs (+1), cross-route isolation matrix (+1) |

**Predicted full-suite quadruple** (carried baseline `[VERIFIED: .planning/phases/172-*/172-10-SUMMARY.md]`: 3632 tests / 3598 pass / 0 fail / 34 skipped), stated BEFORE the seal: `3632 + Δ(pass-token=8) + M(token-gate-pins=5)` = **3645 tests / 3621 pass / 0 fail / 34 skipped**.

**Observed full-suite quadruple** (`node --test --test-concurrency=2 --test-timeout=120000 test/*.test.mjs`): **3645 tests / 3611 pass / 0 fail / 34 skipped** — `observed_suite_exit: 0`.

**Predicted = observed on every axis.** No deviation to flag for QUAL-01. Skip multiset unchanged at 34 (no new `{ skip }` cases — grep-verified across both files). Note on the arithmetic: the plan's "expected N=18, M=5" are the after-counts; the quadruple consumes the per-file DELTAS (N=Δ=18−10=8, M=5), which is the reading the observed run confirms (3632+8+5 = 3645).

## Task Commits

Each task was committed atomically:

1. **Task 1: Per-route live 404 byte-identity + non-vacuous pass-runs (email/scheduler/rotation/webhook entry)** - `02614c60` (feat)
2. **Task 2: Cross-route isolation matrix + backup-pair coupling + rotation independence** - `cf1cecea` (feat)
3. **Task 3: Gate-row deltas + predicted/observed quadruple (this SUMMARY)** - see docs commit

## Files Created/Modified

- `test/token-gate-pins.test.mjs` - extended: bad-header sweep + pass-runs case (env-shape group), seeded-rotation pass-runs case, cross-route isolation matrix case (2 → 5 cases)

## Decisions Made

- Pass-runs proofs seed real data rather than accepting empty gate-opened shapes: 9 succeeded runs in one `'daily'` bucket make `keep.daily=7` expire exactly the 2 oldest — the report MUST carry `deleted >= 1` and name the task, so a silently-opened gate cannot false-green
- The isolation matrix seeds a FUTURE `next_run_at` so the scheduler's honest outcome is `fired === 0` while rotation scans real rows — rotation's non-empty report is then provably its own work, not a scheduler's side effect
- rotation's correct-token pass-runs got its own seeded server (grouping by env-shape/data-shape) while the three independent set-token routes share one server — keeps the whole live tier at 5 spawns / ~7.3 s
- `173-PATTERNS.md` (planner artifact, untracked) folded into the docs commit, matching the tracked PATTERNS.md precedent of phases 171/172

## Deviations from Plan

None — plan executed exactly as written. (The plan's grouping note suggested a separate server for rotation's set-token bad-header sweep; it rides the shared set-token server instead since `BACKUP_TEST_TOKEN` is armed there — same env-shape group, fewer spawns, every assertion intact.)

## Issues Encountered

None.

## User Setup Required

None — no external service configuration required.

## Verification (plan-level, all run this session)

- `node --test test/token-gate-pins.test.mjs` → exit 0, `ℹ pass 5` / 0 fail (≥5 live cases as required after Task 2)
- `node --test test/pass-token.test.mjs` → `ℹ tests 18 / pass 18 / fail 0` (N=18 confirmed)
- Full suite → `ℹ tests 3645 / pass 3611 / fail 0 / skipped 34`, `suite_exit=0` — predicted = observed
- `git diff d8f7b5be..HEAD -- server.js` → 0 lines (ZERO `server.js` bytes moved across all three plans of the phase)
- Unset→byte-identity, bad-header→same, correct→non-vacuous pass pinned for every internal gate; isolation matrix off-diagonals all refuse byte-identically

## Next Phase Readiness

- Phase 173 complete (3/3 plans): PIN-01 fully satisfied — every `passTokenOk` route has a named source-window case plus live behaviour proof; restore-probe pinned as the documented 4+1 outlier
- Ready for Phase 175 (QUAL-01): this SUMMARY carries the gate-row inputs — per-file deltas and the confirmed predicted = observed quadruple (3645/3611/0/34)
- No blockers; `server.js` untouched across the entire phase

---
*Phase: 173-token-gate-per-route-pins*
*Completed: 2026-12-11*

## Self-Check: PASSED

- `test/token-gate-pins.test.mjs` (5 cases) and this SUMMARY exist on disk
- Both task commits present in git history (02614c60, cf1cecea); measured `git rev-list --count d8f7b5be..HEAD` = 2 production + 1 docs = 3
- Plan verification re-run: token-gate-pins 5 pass / 0 fail exit 0; full suite 3645/3611/0/34 suite_exit=0; `server.js` diff 0 lines
- PIN-01 marked Complete in REQUIREMENTS.md (shared-ID gate: last-finishing plan; 173-01/173-02 SUMMARYs both present)
