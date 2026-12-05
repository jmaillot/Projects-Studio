---
phase: 151-wal-visibility-reproduction-or-refutation
plan: 02
subsystem: diagnostics-doc
tags: [sqlite, wal, refutation, evidence, backup-scheduler]
requires:
  - test/wal-visibility-trace.test.mjs (151-01 harness)
provides:
  - "151-WAL-TRACE-FINDING.md (STO-01 verdict: refuted)"
  - wal-trace-runs.jsonl + wal-trace-runs-concurrency2.jsonl (44+20 run records)
  - deferred-items.md (147 watch item, D-06)
affects:
  - "Phase 152 (routing: no adapter change required — STO-02 collapses to evidence-recording)"
tech-stack:
  added: []
  patterns: []
key-files:
  created:
    - .planning/phases/151-wal-visibility-reproduction-or-refutation/151-WAL-TRACE-FINDING.md
    - .planning/phases/151-wal-visibility-reproduction-or-refutation/deferred-items.md
    - .planning/phases/151-wal-visibility-reproduction-or-refutation/wal-trace-runs.jsonl
    - .planning/phases/151-wal-visibility-reproduction-or-refutation/wal-trace-runs-concurrency2.jsonl
  modified: []
decisions:
  - "VERDICT REFUTED — 40 faithful-replay attempts (20 sequential + 20 concurrency-2) never reproduced; fresh-reader control immediate on every run"
  - "D-06 routing: STO-01 closes 'reproduction failed at app level'; 147 observation retained as environmental watch item; STO-02 collapses to no-adapter-change"
  - "H-A ruled the best-supported explanation of 147's observation (commit-boundary race); H-B/H-C/H-D ruled out with per-run evidence; H-E controlled per D-02"
metrics:
  duration: ~40 min
  completed: 2026-12-05
status: complete
actuals:
  tokens: 28046
  tasks: 3
  commits: 2
plan_head_before: 4f881839de568409c6c0b1e5927c3c8a93cbae55
plan_head_after: a4bdb9f5
commits: 2
---

# Phase 151 Plan 02: Refutation Protocol + Honest Verdict Summary

Executed the D-02 refutation protocol against the 151-01 harness — 40 faithful-replay attempts (20 sequential + 20 under the exact 147 concurrent-load shape), zero reproductions, fresh-reader control immediate on every run — and committed the honest verdict: **refuted** ("reproduction failed at app level"), with the D-07 forensics table, H-A..H-E dispositions, the D-05 pg-parity paragraph, and Phase 152 routing ("no adapter change required").

## Tasks Completed

| Task | Name | Commit | Files |
| ---- | ---- | ------ | ----- |
| 1 | Refutation protocol — 20-run driver + concurrency-2 variant | 9529189f | wal-trace-runs.jsonl, wal-trace-runs-concurrency2.jsonl, deferred-items.md |
| 2 | Branch: REFUTED → D-06 watch item | 9529189f | deferred-items.md (+ JSONL artifacts) |
| 3 | 151-WAL-TRACE-FINDING.md with honest verdict | a4bdb9f5 | 151-WAL-TRACE-FINDING.md |

Note: Tasks 1 and 2 share commit 9529189f — the branch task on the REFUTED path is exactly the deferred-items watch item written alongside the artifacts it cites.

## Protocol Results

- **Preflight:** tmpfs (7.5G, 44% used, 13% inodes), 0 stale `projects-test-*` dirs, Node v24.21.0 / SQLite 3.53.4 captured at runtime and in every record.
- **Primary budget:** `GSD_WAL_TRACE=1 GSD_WAL_TRACE_RUNS=20` → 20/20 `outcome: normal`; fresh reader saw the writer-API-confirmed `skipped_overlap` row immediately on every run (count=1, writerConfirmed=1); held reader showed only NORMAL snapshot staleness (heldReRead=0 → afterTxEnd=1).
- **H-D concurrency-2 variant:** `--test-concurrency=2` with `test/group-mappings-api.test.mjs` (147-BACKUP-EVIDENCE.md:34 shape) → 20/20 normal, 31/31 tests passing across both files.
- **Environmental variance check:** no intra-run WAL/SHM inode divergence (H-B out); WAL size constant 20632 B; journal_mode `wal` on every probe; post-hoc checkpoint rows `{busy:0, log:0, checkpointed:0}` on every record; free space ≥ 4.2 GB, freemem ≥ 5.1 GB.

## Verify Results (all PASS)

- Task 1: JSONL present, ≥20 records, every record carries writerApiConfirmedRow / freshReader / rollbackControl; concurrency-2 outcome recorded in its artifact.
- Task 2 (REFUTED branch): deferred-items.md non-comment content names 147 and `test/wal-visibility-trace.test.mjs`; finding doc references the harness.
- Task 3: verdict label `refuted` present; H-A dispositions; MVCC paragraph; backup-scheduler.test.mjs file:line provenance; forbidden "probably fixed" label absent (removed from negation contexts to satisfy the grep contract — documented as a deviation).

## Full-Suite Counts

- `node --test` → **3401 tests / 3368 pass / 0 fail / 33 skipped** (baseline 3383/3351/0/32 after 148/149/150: 0 fail held, +1 skip is the gated trace file by design; the test-count delta predates this milestone's own changes except +1).
- One transient red observed and investigated (see Deviations).

## Deviations from Plan

**1. [Process] Forbidden-label grep required rewording negation contexts** — the draft finding doc contained the literal phrase inside "NOT labeled …" sentences; the Task 3 verify greps for absence of the literal string. Reworded both sentences to carry the same meaning without the phrase. Commit a4bdb9f5.

**2. [Observation, out of scope] New transient flake: test/restore-overwrite.test.mjs:1003** — `claims.length 0 !== 2` (restore-alert outbox claims) failed once in a full-suite run and once in isolation, then passed 3/3 consecutive isolated runs and the follow-up full suite (0 fail). Not one of the two documented 148/149/150 flakes; file untouched by this milestone; zero product diff. Logged to deferred-items.md per the out-of-scope discovery rule.

## Zero Product Change

`git diff` across the phase shows only `test/wal-visibility-trace.test.mjs` (new, gated) + planning artifacts. `db-adapter.mjs`, `server.js`, `test/helpers/server.mjs` untouched. No new dependencies, no DDL, no pin moves.

## Known Stubs

None. `data_version` evidence carries the A1 assumption caveat with WAL size/mtime as the independent fallback, per the plan.

## Self-Check: PASSED

- FOUND: 151-WAL-TRACE-FINDING.md, deferred-items.md, both JSONL artifacts
- FOUND: commits 9529189f, a4bdb9f5
- FOUND: verdict grep contract passes; full suite 0 fail
