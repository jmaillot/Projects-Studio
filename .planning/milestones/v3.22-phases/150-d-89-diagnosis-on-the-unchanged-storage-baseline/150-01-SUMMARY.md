---
phase: 150-d-89-diagnosis-on-the-unchanged-storage-baseline
plan: 01
subsystem: test-diagnostics
tags: [pollDb, D-89, WAL-fork-probe, evidence-bundle, error-ring, restore]
requires: ["Phase 147 deferred D-89 entry", "helpers/server.mjs withDb pattern", "150-CONTEXT.md D-01..D-07"]
provides: ["self-diagnosing pollDb in both restore families", "D-02 evidence bundle shape (predicate/errors/writer/reader/dbPath/deadlineMs/ticks)", "D-03 dual-connection WAL fork probe (timeout-branch only)"]
affects: ["150-02 (occurrence hunt consumes the instrumentation)", "Phase 152 remedy selection"]
tech-stack:
  added: []
  patterns: ["failure-path-only diagnostics (D-06)", "evidence-in-rejection (pollRestoreCurrent shape)", "busy_timeout=5000-first probe legs with finally-close"]
key-files:
  created: []
  modified: ["test/restore-instance.test.mjs", "test/restore-routes.test.mjs"]
decisions:
  - "probeRow optional config field added at the three 60s call sites (restore-instance) so the fork legs capture the RAW run row (status/stage visible even when the predicate is unsatisfied) — the plan's criterion-1 trace mapping (terminal state → row status/stage) is unachievable through the predicate-filtered read alone; 2-arg call sites and all 11 restore-routes sites untouched"
  - "openReader wrapper now exposes `raw` (persistent DatabaseSync) + `dbPath` so the D-03 reader leg rides the caller's persistent handle without changing any existing ro.get/ro.all/ro.close usage"
metrics:
  duration: "~25 min"
  completed: 2026-12-05
status: complete
estimate:
  tokens: 62000
actuals:
  tokens: 41000
  tasks: 3
  commits: 2
plan_head_before: e21c6387
plan_head_after: 4a58ff6b
commits: 2
---

# Phase 150 Plan 01: Instrument Both pollDb Copies + Induced-Timeout Smoke Summary

Instrumented both pollDb copies in place so any D-89-class timeout self-diagnoses: a sanitized bounded read-error ring (D-01), a JSON evidence bundle riding the timeout rejection (D-02), and an awaited dual-connection WAL fork probe that runs only in the terminal timeout branch (D-03) — permanently, at zero green-run cost (D-06). Poll contract byte-identical; product tree byte-identical.

## Pre-instrumentation contract baselines (recorded per plan Task 1)

| Metric | restore-instance | restore-routes |
|--------|------------------|----------------|
| `timeoutMs: 60000` | 3 | 0 |
| `setTimeout(tick, 40)` | 1 | 2 |

Post-instrumentation counts verified identical in Task 1, Task 2, and Task 3 verifies — the 60s ceiling at the D-89 site is untouched.

## Task results

### Task 1 — connection-based pollDb (restore-instance) — commit `14561c3a`
- D-01 ring: deduped on `code|message`, capped at 10 distinct entries, message+code only.
- D-03 fork probe: writer leg opens its own `DatabaseSync` with `busy_timeout=5000` FIRST, closes in `finally`; reader leg rides the caller's persistent `ro` handle via newly-exposed `ro.raw` (never closed by the probe — WAL-removal-on-close hazard). Probe awaited inside the single terminal deadline branch; no other async work joined the tick path.
- D-02 bundle: `reject(new Error('pollDb timeout — ' + JSON.stringify({predicate, errors, writer, reader, dbPath, deadlineMs, ticks})))`.
- `predicate`/`probeRow` optional config fields (defaults keep 2-arg call sites unchanged); the three 60s sites gained labels + raw-row probes.

### Task 2 — dbPath-based pollDb (restore-routes) — commit `4a58ff6b`
- Identical bundle field names; fork probe opens BOTH legs as fresh connections (open-per-tick family), both closed in `finally`.
- All 11 call sites (:458…:1088) covered through the shared helper — zero call-site edits.
- Contract counts re-verified: 3/0 and 1/2 unchanged.

### Task 3 — induced-timeout smoke (local, never committed)
`/tmp/opencode/150-bundle-smoke.mjs` (scratch, throwaway WAL db in /tmp/opencode, deleted on exit) polled an impossible predicate at `timeoutMs: 1500`. Captured bundle (shape evidence):

```json
{
  "predicate": "runs row (id no-such-run) with status done",
  "errors": [],
  "writer": { "row": null, "checkpoint": { "busy": 0, "log": 5, "checkpointed": 5 }, "journal_mode": { "journal_mode": "wal" }, "t": 1796502365319 },
  "reader": { "row": null, "checkpoint": { "busy": 0, "log": 5, "checkpointed": 5 }, "journal_mode": { "journal_mode": "wal" }, "t": 1796502365320 },
  "dbPath": "/tmp/opencode/150-bundle-smoke-2382238.db",
  "deadlineMs": 1500,
  "ticks": 39
}
```

All smoke assertions passed: clean `JSON.parse`, all seven keys present, numeric `busy/log/checkpointed`, `journal_mode: wal` on both legs, ring entries carry `t/message/code` only. A second run with a deliberately-erroring read proved the ring captures `no such table: runs_missing_table` / `ERR_SQLITE_ERROR` with no SQL text — the sanitization check (D-01). Committed helpers untouched by the exercise; both suites re-run green (32/32) afterwards.

## Verification

- `node --test test/restore-instance.test.mjs` → 10/10 pass; `node --test test/restore-routes.test.mjs` → 22/22 pass; combined 32/32.
- `git diff --stat -- server.js db-adapter.mjs` → empty (zero product change).
- Bare `'pollDb timeout'` rejection replaced by the bundle form in both files.

## ROADMAP criterion-1 trace mapping (per plan)

- Terminal state → `writer.row` / `reader.row` raw run rows (`status`/`stage`/`snapshot_tag`) captured via `probeRow`.
- Lock release → SQLITE_BUSY-class entries in `bundle.errors[]` (`code` field).
- Link commit → `snapshot_run_id` / `snapshot_tag` / `summary` columns on the captured raw run row.

## Deviations from Plan

**1. [Rule 1 - Bug, plan-gap] Predicate-filtered reads alone cannot satisfy the plan's own evidence mapping**
- **Found during:** Task 1
- **Issue:** The plan says the fork legs read "the run row via the same query shape the poll's read callable uses" — but the read callable is predicate-filtered (returns null exactly when the predicate is unsatisfied), so capturing only `read(w)` would hide `status`/`stage` in precisely the interesting case (row exists, predicate unsatisfied). The plan's own criterion-1 mapping requires terminal-state columns in the bundle.
- **Fix:** Added an optional `probeRow` config field (raw-row extraction, default null → falls back to `read`) and supplied it at the three existing 3-arg 60s call sites in restore-instance. Poll contract untouched (no deadline/tick/predicate change; grep-gated counts identical). 2-arg sites and all restore-routes sites untouched.
- **Files modified:** test/restore-instance.test.mjs
- **Commit:** 14561c3a

**2. [Rule 3 - blocking, minimal] openReader had to expose the raw handle**
- **Found during:** Task 1
- **Issue:** The D-03 reader leg needs the persistent connection for the run-row read + its own `wal_checkpoint(PASSIVE)` result, but the `ro` wrapper hid the raw `DatabaseSync`.
- **Fix:** `openReader` now returns `{ raw, dbPath, get, all, close }` — additive; all existing usage unchanged. Documented in-code.
- **Files modified:** test/restore-instance.test.mjs
- **Commit:** 14561c3a

No auth gates. No stubs. No threat-surface changes beyond the plan's threat model (bundle sanitization asserted by the Task 3 smoke).

## Self-Check: PASSED
- test/restore-instance.test.mjs modified on commit 14561c3a: FOUND
- test/restore-routes.test.mjs modified on commit 4a58ff6b: FOUND
- Both suites green post-instrumentation (32/32): VERIFIED
- Product diff gate empty at every verify: VERIFIED
