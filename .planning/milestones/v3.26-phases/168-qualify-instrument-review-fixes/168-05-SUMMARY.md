---
phase: 168-qualify-instrument-review-fixes
plan: 05
subsystem: qualify-instruments
tags: [qualify, gate, pg-contrast, lane-runner, timeout-honesty, gap-closure]
gap_closure: true
requires:
  - 168-02 (executeSlot fd-closure error handler — completed; its closeHandles branch is extended here)
  - 168-03 (bounded timeout helpers — completed; their verdict path is completed here)
  - 168-04 (REVIEW-05/06 cases — completed; new cases appended after REVIEW-06)
provides:
  - gateExitCode/gateAllGreen verdict helpers (timeout authoritative over status)
  - SIGKILL-hard bounds on runBoundedCommand and runBoundedNode (test-seam killSignal option)
  - runHarness→contrastRunFields timedOut threading (timed-out harness never a clean row)
  - executeSlot single-settle latch with spawnError payload on spawn failure
  - 3 new named test cases (REVIEW-04 ×2, REVIEW-03 ×1)
affects:
  - scripts/qualify/gate.mjs (verdict path + hard bound)
  - scripts/qualify/pg-contrast.mjs (harness row honesty + hard bound)
  - scripts/qualify/lane-runner.mjs (executeSlot error-path settle)
  - test/qualify-gate-tools.test.mjs (71-case suite)
tech-stack:
  added: []
  patterns: [verdict-helper, single-settle-latch, structural-regex-pin, test-only-injection-seam]
key-files:
  created: []
  modified:
    - scripts/qualify/gate.mjs
    - scripts/qualify/pg-contrast.mjs
    - scripts/qualify/lane-runner.mjs
    - test/qualify-gate-tools.test.mjs
decisions:
  - "Timeout authoritative over exit status: gateExitCode forces -1 when timedOut; gateAllGreen requires timedOut !== true && exitCode === 0 (CR-01/T-168-15)"
  - "killSignal option is a documented test seam with a 'SIGKILL' production default — never a flag/env surface (D-04, T-168-19)"
  - "contrastRunFields derives one boolean (caller timedOut OR SIGTERM OR SIGKILL backstop) and forces exitCode -1 with a reason naming the actual signal, the ms bound and HARNESS_TIMEOUT_MS (MAJ-03/T-168-16)"
  - "executeSlot settles via a single-settle latch; the spawn-failure branch (pid undefined) closes handles AND resolves with spawnError; pid-bearing post-spawn errors still close only on exit (MAJ-01/T-168-18, T-168-07 preserved)"
  - "Structural wiring pins are anchored: gate.mjs exitCode/allGreen hops, pg-contrast runHarness return-block regex + both-spread-site count of 2"
metrics:
  duration: ~21 min
  completed: 2026-12-10T10:08:29Z
  tasks: 3
  commits: 3
  plan_head_before: 4899015d
  plan_head_after: 7e429cd2
status: complete
actuals:
  tokens: 8845
  tasks: 3
  commits: 3
---

# Phase 168 Plan 05: Qualify-Instrument Review Fixes Gap-Closure Summary

**One-liner:** Closed both verification gaps — a timed-out gate command or harness run can never be recorded green (SIGKILL-hard bounds + timeout-authoritative verdict helpers), and `executeSlot` settles an error-shaped result with `spawnError` on a spawn failure instead of hanging the caller.

## What Was Built

### Task 1 — gate.mjs verdict path + hard bound (tracer, commit 15582688)

- **`gateExitCode({status, hadError, timedOut})`** (exported): returns `-1` when `timedOut` is true, otherwise the existing rule `status ?? (hadError ? -1 : null)`. Documented: a timeout is authoritative over the child's own exit status.
- **`gateAllGreen(results)`** (exported): true only when every result has `timedOut !== true && exitCode === 0`.
- **`runGateCommands`** computes `exitCode` through `gateExitCode(r)`; **`main`** computes `const allGreen = gateAllGreen(results)` (the `return allGreen ? 0 : 1` line untouched).
- **`runBoundedCommand`** gained a `killSignal = 'SIGKILL'` option passed into the `spawnSync` options object beside `timeout: timeoutMs` (MAJ-02). The comment states production call sites never pass it — it exists so a case can inject `'SIGTERM'` and reproduce the catch-and-exit-0 shape; not a flag/env surface (D-04).
- `timedOut` normalization extended to `ETIMEDOUT || SIGTERM || SIGKILL`; `commandHygiene`'s timed-out fallback updated `'SIGTERM'` → `'SIGKILL'`.
- Test: `gateExitCode`/`gateAllGreen` added to the existing line-32 import; the existing gate `REVIEW-04` case's signal expectations updated to `SIGKILL` (probe, hygiene `/SIGKILL/` + `/timeout/` + `/150ms/`, stale comment corrected; case name and assertion (d) unchanged); new case **`REVIEW-04: a timed-out gate command is never green`** appended after `REVIEW-06`.

### Task 2 — pg-contrast.mjs timedOut threading + hard bound (commit b9d2d3ec)

- **`runBoundedNode`**: `killSignal = 'SIGKILL'` option in the `spawnSync` options (test seam only); `timedOut` normalization extended with `r.signal === 'SIGKILL'`.
- **`runHarness`** now returns `timedOut: child.timedOut` and `timeoutMs: child.timeoutMs`, and its `exitCode` is honest: `child.timedOut ? -1 : (child.status ?? -1)`. The stdio artifact's field set (`kind`/`run`/`pair`/`direction`/`command`/`exitCode`/`signal`/`timedOut`/`stdout`/`stderr`) unchanged.
- **`contrastRunFields({status, signal, durationSec, timedOut}, timeoutMs = HARNESS_TIMEOUT_MS)`**: one derived boolean — passed `timedOut` truthy OR signal `'SIGTERM'` OR `'SIGKILL'` (backstop) — drives `exitCode` (`-1` whenever true, even when status is 0), the returned `timedOut`, and a `reason` worded with the actual signal (`signal ?? 'SIGKILL'`), the ms bound and the `HARNESS_TIMEOUT_MS` name. Clean runs keep `{exitCode: 0, signal: null, timedOut: false, durationSec}` with no `reason` key. Doc comment: the caller's `timedOut` is authoritative over `status`. `notExercisableRow` untouched.
- Both `kind:'contrast'` spread sites in `runBatch` pass `timedOut: result.timedOut`.
- Test: the existing harness `REVIEW-04` case updated at exactly the three enumerated assertions (probe signal → `SIGKILL`, reason regex → `/SIGKILL/`, row signal → `SIGKILL`), now threads `timedOut: r.timedOut`, keeps `/timeout/` + `/240000/` reason matches and its (a)–(c)/(f) assertions, with an advisory-bound note in the comment; new case **`REVIEW-04: the pg-contrast harness threads the helper's timedOut and a timed-out row is never clean`** appended.

### Task 3 — lane-runner.mjs executeSlot settle-on-spawn-failure (commit 7e429cd2)

- **Single-settle latch** inside the existing Promise executor: `settled` boolean + `settle(payload)` that returns early when already settled, otherwise clears the SIGKILL timer and resolves. The `exit` handler routes through `settle` with its payload fields/values exactly preserved.
- The `error` handler now receives the error object and, when `child.pid === undefined` (Node emits `error`/`close`, never `exit`, on a spawn failure), calls `closeHandles()` AND `settle({code: null, signal: null, startedWall, endedWall, durationMs, stdoutFile, stderrFile, spawnError: err?.code ?? err?.message ?? 'ERR_CHILD_PROCESS_SPAWN'})`. A pid-bearing post-spawn error still closes/settles nothing before `exit` (T-168-07 truncation rule preserved). Comment extended accordingly.
- `runLane`'s rows, `appendRedacted` calls and the timer value untouched — a null code remains an honest red via the existing `r.code !== 0`.
- Test: new case **`REVIEW-03: executeSlot settles an error-shaped result when the spawn fails`** appended (ENOENT argv raced against an unref'd 2500 ms timer, temp dir cleaned in `finally`).

## Measured Probe Timings (live, this machine, Node 24.21.0)

| Probe | Result |
| ----- | ------ |
| Gate hard-bound (SIGTERM-ignoring child, 200 ms bound, production default) | `durationMs: 204`, `signal: SIGKILL`, `timedOut: true`, `status: null` — vs the reproduced 4038 ms advisory overrun of a 300 ms bound |
| CR-01 shape (SIGTERM-catching child exits 0, 200 ms bound, `killSignal: 'SIGTERM'` seam) | `{status: 0, timedOut: true}` → `gateExitCode` = `-1` |
| Gate hygiene string (timed-out row) | `exit -1 (SIGKILL after 200ms timeout)` |
| Harness hard-bound (same ignoring child, 200 ms bound) | `durationMs: 202`, `signal: SIGKILL` |
| Harness reason string (timed-out row, default bound) | `harness killed by SIGKILL after 240000ms timeout (HARNESS_TIMEOUT_MS)` — `exitCode: -1`, `timedOut: true` |
| Spawn-failure settle (ENOENT, `timeoutMs: 500`) | settled in **2–3 ms** (`durationMs: 2`), `{code: null, signal: null, spawnError: 'ENOENT'}` — the reproduced defect never settled within 2500 ms |

## Verification

- `node --test test/qualify-gate-tools.test.mjs` → **71 tests / 71 pass / 0 fail / 0 skipped** (68 baseline + 3 new named cases).
- All three named cases green in the TAP stream (each task's `<verify>` ran green before its commit; the tracer gate re-ran Task 1's verify end-to-end).
- `grep -n killSignal scripts/qualify/gate.mjs scripts/qualify/pg-contrast.mjs` → option present in both `spawnSync` option objects with `'SIGKILL'` defaults.
- `grep -n spawnError scripts/qualify/lane-runner.mjs` → present only in the spawn-failure branch.
- `git status --porcelain .planning/milestones/` → empty (sealed evidence untouched).

## Deviations from Plan

None — plan executed exactly as written. No auth gates, no package installs, no architectural decisions required.

## Known Stubs

None — no placeholder, hardcoded-empty or unwired surface was introduced.

## Threat Flags

None — all shipped surface matches the plan's `<threat_model>`; the mitigations for T-168-15..19 are in place and pinned by the three new cases.

## Notes for the Verifier

- Do not touch (verified truths preserved, read as context only): runLane redaction rows/`appendRedacted`, the SC-3 fd-closure behaviour of `executeSlot` (the latch keeps descriptor closure and the post-spawn pid-bearing error branch), `proof-gate.mjs`, `audit-sc1.mjs`.
- The `killSignal` option on both bounded helpers is a documented test seam (T-168-19): production call sites never pass it, and the cases assert the default is the hard `'SIGKILL'` bound, so the seam cannot silently become the production path.
- Existing case-name note: the two pre-existing `REVIEW-04:` case names still say "SIGTERM" (kept unchanged per plan — their honest-row claim still holds); the recorded signals inside them are now `SIGKILL`.

## Self-Check: PASSED

- All 5 touched/created files exist on disk (4 source/test files + SUMMARY.md).
- All 4 commits exist in history: 15582688 (Task 1), b9d2d3ec (Task 2), 7e429cd2 (Task 3), bd90a1e4 (SUMMARY).
- Working tree contains only the pre-existing `.planning/STATE.md` orchestrator tracking modification — no executor artifact left uncommitted.
