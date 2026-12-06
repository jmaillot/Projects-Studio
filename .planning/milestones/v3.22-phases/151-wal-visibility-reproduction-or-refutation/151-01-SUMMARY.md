---
phase: 151-wal-visibility-reproduction-or-refutation
plan: 01
subsystem: test-harness
tags: [sqlite, wal, diagnostics, two-process, backup-scheduler]
requires:
  - test/backup-scheduler.test.mjs (replay source, lines 174-318)
  - test/db-adapter.test.mjs (spawnSync probe pattern)
  - test/helpers/server.mjs (startServer/withDb)
provides:
  - test/wal-visibility-trace.test.mjs (gated GSD_WAL_TRACE=1 trace harness + N-run driver)
  - ".planning/phases/151-.../wal-trace-runs.jsonl (per-run evidence artifact)"
affects:
  - "151-02 (runs the protocol, writes the finding)"
  - "Phase 152 (fresh-reader assertion half reusable for the regression test)"
tech-stack:
  added: []
  patterns:
    - value-checked env gate (GSD_WAL_TRACE === '1')
    - spawnSync child probe (two-process contract)
    - async spawn + READY/FINAL stdout protocol for the held-reader child
    - crash-safe JSONL per-run append
key-files:
  created:
    - test/wal-visibility-trace.test.mjs
  modified: []
decisions:
  - "Single-file harness: tracer slice and driver written as one coherent file; Task 1's commit carries both (no separate Task 2 diff)"
  - "Held-reader child coordinated via stdin 'go' + stdout READY/FINAL lines so its snapshot pins BEFORE the sweep fires within one run"
  - "Rollback marker uses a backup_runs row (id='wal-trace-marker', rolled back) — no DDL, respects the zero-DDL constraint"
  - "Variant knobs added now (GSD_WAL_TRACE_HOLD_MS, GSD_WAL_TRACE_HELD_MODE) so 151-02's D-03 shrink is rerunnable (D-04)"
  - "Driver stays sequential in one process; H-D concurrency-2 shape documented as a separate invocation comment"
metrics:
  duration: ~25 min
  completed: 2026-12-05
status: complete
actuals:
  tokens: 6291
  tasks: 2
  commits: 1
plan_head_before: 8ccebb3429d8c16853f90960767b21690f7271a1
plan_head_after: d7f2dc1b
commits: 1
---

# Phase 151 Plan 01: Gated WAL-Visibility Trace Harness Summary

Permanent env-gated two-process WAL-visibility trace harness (`test/wal-visibility-trace.test.mjs`) replaying the Phase 147 held-upload interleaving with strict measurement ordering — writer-API commit evidence first, fresh-reader and held-reader in separate child processes, rollback negative control, checkpoint rows post-hoc only — wrapped in an N-run (default 20) refutation driver with crash-safe JSONL persistence.

## Tasks Completed

| Task | Name | Commit | Files |
| ---- | ---- | ------ | ----- |
| 1 | End-to-end gated replay (tracer) | d7f2dc1b | test/wal-visibility-trace.test.mjs |
| 2 | N-run refutation driver | d7f2dc1b (same file, see Deviations) | test/wal-visibility-trace.test.mjs |

## Verification Results

- `node --test test/wal-visibility-trace.test.mjs` (gate unset) → 1 skipped, exit 0 — zero suite cost (D-04)
- `GSD_WAL_TRACE=1 GSD_WAL_TRACE_RUNS=1` → pass; one complete JSONL record with writerApiConfirmedRow=true, freshReader (count=1, journal_mode=wal, data_version, inodes, FS info, resourceUsage), heldReader (baseline=0, heldReRead=0, afterTxEnd=1), rollbackControl (writerInserted, freshReaderCount=0 — clean), postHocCheckpoint ({busy:0, log:0, checkpointed:0} captured only after both comparisons)
- `GSD_WAL_TRACE=1 GSD_WAL_TRACE_RUNS=3` → pass; 3 per-run records appended, artifact lines parse one-per-line
- `node --test test/db-adapter.test.mjs` → 33 pass / 0 fail — D-10 pins unviolated
- `node --test test/backup-scheduler.test.mjs` → 13 pass / 0 fail — the replay analog stays green

## First Evidence Signal (informative, not the verdict)

3 faithful-replay runs: fresh cross-process reader saw the writer-API-confirmed `skipped_overlap` row immediately on every run (`outcome=normal` ×3); held reader showed NORMAL WAL snapshot staleness (heldReRead=0 → afterTxEnd=1) — the STACK.md prior behavior, kept strictly in separate fields (Pitfall 3). The ≥20-run verdict belongs to Plan 02.

## Deviations from Plan

**1. [Process] Task 2 shares Task 1's commit (d7f2dc1b)**
- **Found during:** Task 2 commit step
- **Issue:** the harness was written as one coherent file (tracer slice with the full driver loop, per Plan 01 Task 2's "wrap Task 1's single run" being the loop already in place), so Task 2 produced no separate diff — `gsd-tools commit` returned `nothing_to_commit`.
- **Resolution:** both task verifications ran independently (1-run and 3-run invocations + unset-gate skip); commit history notes the combined scope. No behavior gap: every Task 2 requirement (default N=20, per-run fresh tmp DB, per-run append, temp-dir cleanup, artifact-integrity assert, summary line, H-D invocation comment) is present in d7f2dc1b.
- **Files modified:** test/wal-visibility-trace.test.mjs

**2. [Rule 1 - Bug] Marker INSERT missing created_at**
- **Found during:** Task 1 first gated run
- **Issue:** `NOT NULL constraint failed: backup_runs.created_at` on the rollback-control marker insert
- **Fix:** added `created_at` to the rolled-back marker row
- **Commit:** d7f2dc1b

## Measurement-Ordering Contract (verified in the record)

1. Step A writer-API confirmation (`GET /api/backup/runs?taskId=` returns the skipped_overlap row) — BEFORE any reader probe (H-A bound)
2. Step B rollback negative control (writer-class `begin immediate` + insert + rollback; fresh reader sees 0 markers)
3. Step C fresh-reader child (separate spawnSync process)
4. Step D held-reader child (separate async process, snapshot pinned before the sweep; fields never enter the fresh-visibility verdict)
5. Step E post-hoc `wal_checkpoint(FULL)` child — only after C and D complete; no harness connection checkpoints earlier

## Zero Product Change

`db-adapter.mjs`, `server.js`, `test/helpers/server.mjs` untouched. No new dependencies (node builtins + in-repo modules only). No DDL (rollback marker is a rolled-back INSERT, leaves no schema trace).

## Known Stubs

None. The gated test is intentionally skipped-by-default (D-04) — that is the deliverable's contract, not a stub.

## Self-Check: PASSED

- FOUND: test/wal-visibility-trace.test.mjs
- FOUND: commit d7f2dc1b (git log)
- FOUND: wal-trace-runs.jsonl records parse and carry all required fields
