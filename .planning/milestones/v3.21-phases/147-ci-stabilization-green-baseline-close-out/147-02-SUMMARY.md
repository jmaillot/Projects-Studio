---
phase: 147-ci-stabilization-green-baseline-close-out
plan: "02"
subsystem: backup-scheduler-test
tags: [test-stability, backup-scheduler, sqlite-wal, flake-root-cause]
requires:
  - "Phase 146 red signature (0 !== 1 at :208) + 146-VERIFICATION.md observations"
  - "87-02 scheduler sweep (server.js runBackupSchedulerPass) — byte-untouched"
  - "147-01 owned-readiness server harness (test/helpers/server.mjs)"
provides:
  - "Deterministic manual-overlap test: task-before-run ordering, future-window injected clock, hold/release S3 sink, server-view assertions"
  - "147-BACKUP-EVIDENCE.md: tracer evidence + Task 2 addendum pinning the true flake mechanism (cross-connection WAL-visibility lag)"
affects:
  - "147-03: ×20 integrated proof now runs a deterministic overlap case"
  - "deferred-items.md: adapter-level WAL visibility finding awaiting owner decision"
tech-stack:
  added: []
  patterns:
    - "Loopback S3-shaped sink with hold/release barrier + stream-back verify (test/backup-s3-upload.test.mjs idiom, extended)"
    - "Server-view assertions via frozen API surfaces when cross-process sqlite reads can lag"
key-files:
  created:
    - ".planning/phases/147-ci-stabilization-green-baseline-close-out/147-BACKUP-EVIDENCE.md"
    - ".planning/phases/147-ci-stabilization-green-baseline-close-out/deferred-items.md"
  modified:
    - "test/backup-scheduler.test.mjs"
decisions:
  - "Root cause supersedes tracer hypothesis: the 0 !== 1 flake is a cross-connection WAL-visibility lag (row committed but invisible until the writer checkpoints), NOT a disk-full write failure and NOT a missing recorder — proven deterministically 5/5 by the hold barrier"
  - "Test-only fix per D-02/D-08: server.js, db-adapter.mjs, export/backup.js byte-identical to HEAD; restore-lock case (:459) untouched"
  - "Refusal-row + next_run_at assertions read through the server's own API surfaces (operator-visible truth), immune to the cross-connection lag; D-06 skipped_overlap|failed tolerance retained"
  - "Adapter WAL-visibility quirk DEFERRED to deferred-items.md (architectural fix needs owner decision; potential production cross-process read-lag)"
metrics:
  duration: "36m (2026-12-05T11:44:45Z → 12:20:35Z)"
  completed: 2026-12-05T12:20:35Z
  tasks: 2
  files: 4
status: complete
commits: 3
plan_head_before: 87b782bb92e1c5bf3b1670298ef31412a1bdfe40
plan_head_after: 6bddb4d8
actuals:
  tokens: 6310
  tasks: 2
  commits: 3
---

# Phase 147 Plan 02: Backup Scheduler Manual-Overlap Stabilization Summary

**One-liner:** The backup manual-overlap flake (0 !== 1 at test/backup-scheduler.test.mjs) was root-caused to a cross-connection SQLite WAL-visibility lag — not a scheduler defect — and the test now pins the overlap deterministically (hold/release S3 sink, task-first ordering, future-window clock, server-view assertions) with all three fixed files byte-identical to HEAD.

## What Was Built

**Task 1 (tracer) — root-cause evidence** (commit `878f5ee6`):
- v3.13 Phase 119 recorder verified INTACT in the sweep (refusal INSERT, UPDATE-then-INSERT throw path, guarded email) — checked before theorizing per plan.
- Throwaway `147TRACE` instrumentation (removed before commit): 13/13 natural rounds green (10 isolated + 3 concurrent two-file) — every round showed the healthy sequence (selection → claim refused → exactly one row).
- Labeled induced fault-injection control reproduced the exact Phase 146 signature (646 ms fast fail) — recorded as an INDUCED control, not the natural red.
- Evidence captured in `147-BACKUP-EVIDENCE.md`; all instrumentation removed; `git diff --exit-code HEAD` clean.

**Task 2 (auto) — deterministic test-only fix** (commit `85428fa9`, docs `6bddb4d8`):
- The hold/release barrier (loopback S3 sink holding the manual run's upload PUT, sweep fired at stage `uploading`) turned the flake **deterministic 5/5** with the exact Phase 146 signature — no fault injection needed.
- Traced to the real mechanism: the sweep's `skipped_overlap` INSERT **is committed** on the server connection, but stays **invisible to other processes' connections** until the writer checkpoints (reader-side PASSIVE `log:0` vs writer-side FULL `log:4` for the same instant). See evidence addendum.
- Fix (test file only): task created BEFORE the manual run; `next_run_at` window in the future vs wall clock (no real-clock pass can steal the fire); explicit `fired === 1`; sink supports the D-88-8 stream-back verify (PUT bodies stored and served on GET); refusal-row and `next_run_at` assertions read through `GET /api/backup/runs?taskId=` / `GET /api/backup/tasks` (server view); sink released in `finally`; bounded waits unchanged; D-06 `skipped_overlap|failed` tolerance retained.

## Verification

| Gate | Verdict |
|---|---|
| Task 1 targeted selector + no-diff guard (`git diff --exit-code HEAD` on the 3 fixed files) | PASS — trace-free, byte-identical |
| Task 2 targeted selector | **5/5 pass** (tests 1 / pass 1 / fail 0 / skipped 0 / cancelled 0 / todo 0) |
| Full `node --test test/backup-scheduler.test.mjs` | **13/13 pass, 0 skipped** |
| Concurrent two-file load (`--test-concurrency=2`) | **43/43 pass ×2** |
| Residue grep (`147TRACE|147DBG`) over server.js, db-adapter.mjs, export/backup.js, test file | 0 matches |
| D-08 scope guard | restore-lock case (:459) untouched; D-10 tfa-multi-factor T2 never fired |

⚡ Tracer verified end-to-end before expansion (commit `878f5ee6`); Task 2 verify re-run green after the fix.

## Deviations from Plan

**[Rule 1 - Bug] Natural flake mechanism differs from the tracer's hypothesis** — documented, not a plan deviation in behavior:
- **Found during:** Task 2 (the hold barrier made the natural red reproducible in isolation — the plan's own control provision anticipated deeper tracing).
- **Issue:** The Task 1 induced SQLITE_FULL control matched the flake *signature* but not its *mechanism*; the true cause is the adapter-level WAL-visibility lag.
- **Resolution:** Evidence doc superseded via a Task 2 addendum (supersession stated explicitly); test reads switched to server-view API surfaces; server.js/db-adapter untouched.
- **Commit:** `6bddb4d8`

**Out-of-scope discovery (deferred, not fixed):** db-adapter.mjs / node:sqlite WAL visibility — a committed INSERT can stay invisible to other processes until the writer checkpoints. Potential production cross-process read-lag. Architectural fix → owner decision. Logged in `deferred-items.md` (phase dir). **CI-01 intentionally stays open** — its ×20 integrated proof is 147-03's scope.

## Known Stubs

None — no stubs, skips, TODOs, or mocked data paths introduced.

## Threat Flags

None — test-only change; no new network endpoints (the loopback sink binds 127.0.0.1 ephemeral inside the test process only), auth paths, or schema changes.

## Requirements Impact

- `requirements: [CI-01]` — **NOT marked complete**: CI-01 ("root-caused and stabilized … ×20 isolated proof") closes in 147-03 with the integrated proof. This plan delivers the root cause + deterministic stabilization prerequisite.

## Self-Check: PASSED

- Files exist: 147-BACKUP-EVIDENCE.md, deferred-items.md, modified test file — verified on disk.
- Commits exist: `878f5ee6`, `85428fa9`, `6bddb4d8` — verified via git log; count `git rev-list --count 87b782bb..HEAD` = 3.
