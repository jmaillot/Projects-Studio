# Phase 151 — WAL-Visibility Trace Finding (STO-01)

## Verdict: **refuted**

**Refutation bar met (D-02, in full):** 40 faithful-replay attempts (20 sequential + 20 under the exact 147 concurrent-load shape) on one machine, same Node/SQLite versions captured at runtime, fresh-reader control showing immediate committed-row visibility on **every** run, environmental suspects logged per run, all outcomes recorded in the JSONL artifacts. The honest label is **refuted** — this is a non-reproduction record, and nothing was repaired because there was nothing at the application level to repair. Phase 147's observation stays named (see deferred-items.md); it does not reproduce as an application-level WAL visibility defect.

| Field | Value |
|-------|-------|
| Tested SHA | 9529189f (harness at d7f2dc1b, unchanged through the protocol) |
| Date | 2026-12-05 |
| Target | Phase 147 WAL-visibility observation (committed `skipped_overlap` row allegedly invisible to a cross-process reader until a writer checkpoint) |
| Harness | `test/wal-visibility-trace.test.mjs` (permanent, gated `GSD_WAL_TRACE=1`, skipped by default — D-04) |
| Requirement | STO-01 — settled as "reproduction failed at app level" (D-06) |

## 1. Preflight / Environment (D-02 runtime capture)

| Item | Value | Source |
|------|-------|--------|
| Node | v24.21.0 | `node --version`, and per-record `node` field |
| SQLite | 3.53.4 | `select sqlite_version()` in every fresh-reader child record |
| tmp FS | tmpfs, bsize 4096, `statfs` type 16914836 (Linux TMPFS_MAGIC) | `fs.statfsSync` per run (`freshReader.fs`) |
| Free space on tmp FS | ≥ 4211 MB at all times (min across 44 records); preflight 4.3 GB avail / 4.4 GB inodes free | `df -h` / `df -i` preflight + per-record `fs.freeBytes` (T-151-02) |
| Free memory | ≥ 5186 MB min across records (`os.freemem`) | per-record `freemem` |
| Stale `projects-test-*` dirs in /tmp | 0 at preflight (noted, not cleaned — Pitfall 7) | preflight `ls` count |
| Machine | one machine, all invocations | D-02 same-machine bar |

The FS-type value `16914836` is tmpfs's numeric `f_type` — consistent with 147's preflight (tmpfs 7.5G). The environment is held constant per D-02; no FS switch was attempted.

## 2. Replay Description — 8 elements, file:line provenance (D-01)

The harness composes the faithful 147 replay from `test/backup-scheduler.test.mjs` verbatim in shape:

| # | Element | Copied from | In harness |
|---|---------|-------------|------------|
| 1 | Held loopback S3 sink (PUT drains body, holds response until `releaseUpload()`; GET serves stored blobs) | `test/backup-scheduler.test.mjs:179-218` | `test/wal-visibility-trace.test.mjs:135-165` |
| 2 | 48 MiB incompressible blob (`randomBytes(48*1024*1024)`) written to the server data dir | `test/backup-scheduler.test.mjs:242` | `test/wal-visibility-trace.test.mjs:200` |
| 3 | Task created BEFORE the manual run (no create-vs-due-selection race) | `test/backup-scheduler.test.mjs:236-238` | `test/wal-visibility-trace.test.mjs:194-196` |
| 4 | Future-window clock: `next_run_at = Date.now()+30_000`, injected `nowMs = Date.now()+5*60_000`, `fired === 1` asserted | `test/backup-scheduler.test.mjs:263-271` | `test/wal-visibility-trace.test.mjs:213-218` |
| 5 | Wall-clock-deadline hold wait (poll `/api/backup/runs/current` until `stage === 'uploading'`, 60 s deadline, 25 ms sleeps — never a bare sleep) | `test/backup-scheduler.test.mjs:250-261` | `test/wal-visibility-trace.test.mjs:204-212` |
| 6 | Boot topology: `startServer` with `S3_ENDPOINT=http://127.0.0.1:{sinkPort}`, `S3_PATH_STYLE='true'`, `BACKUP_TEST_TOKEN` | `test/backup-scheduler.test.mjs:221-230` | `test/wal-visibility-trace.test.mjs:172-182` |
| 7 | Teardown `finally` chain: `releaseUpload?.()` → `server.stop()` → `sink.closeAllConnections?.()` → `sink.close(resolve)` | `test/backup-scheduler.test.mjs:313-318` | `test/wal-visibility-trace.test.mjs:393-396` |
| 8 | **The single deliberate deviation:** where the shipped test reads history through the server API only (`test/backup-scheduler.test.mjs:284-296`), the trace ALSO returns to the raw cross-process read — the measurand 147 documented (`test/backup-scheduler.test.mjs:274-283` comment) | Step C below | reason: the API-vs-fresh-reader divergence IS the claimed defect; measuring it requires the raw read |

The writer path observed (read-only): `runBackupSchedulerPass` refusal INSERT at `server.js:4547`/`server.js:4572`, committing per-call through the adapter's autocommit facade (`db-adapter.mjs:714-716`); the claim is in-memory (`export/backup.js:166-182`), so no DB transaction spans the held upload. Boot pragmas observed at `db-adapter.mjs:1016-1023`.

## 3. Measurement Ordering (the core contract — held throughout)

Per run, in this order, enforced by the harness code (`test/wal-visibility-trace.test.mjs:220-391`):

1. **Step A — writer-side commit evidence FIRST.** Poll the server's own history API `GET /api/backup/runs?taskId=` until the `skipped_overlap` row is returned (20 s wall-clock deadline). `writerApiConfirmedRow: true` on all 44 records. A run without this confirmation would abort as a non-visibility failure — none did. This bounds **H-A** (no reader probe can count before the commit boundary is independently proven).
2. **Step B — rollback negative control.** A writer-class connection does `begin immediate` → INSERT a `backup_runs` marker row (`id='wal-trace-marker'`, rolled back — no DDL, zero schema trace) → `rollback`. The fresh reader then counts markers: `freshReaderCount: 0` on every record (`rollbackControlClean: true` ×44) — the reader is provably not seeing dirty/pre-commit data.
3. **Step C — fresh-reader child process** (spawnSync, `test/db-adapter.test.mjs:509-529` pattern): a separate process opens `new DatabaseSync(dbPath)`, `pragma busy_timeout = 5000`, reads via `prepare(...).get()` (never `exec()` for pragma results), and reports `{count, journal_mode, data_version, sqlite, files{db,wal,shm}, fs, ru, freemem}` on stdout.
4. **Step D — held-reader child process**, separate lifecycle, separate fields: the child is spawned BEFORE the sweep fires, reads its baseline, pins a snapshot (`begin` + one read; the `GSD_WAL_TRACE_HELD_MODE=conn` variant holds the connection without a tx), signals READY, waits for the sweep + commit + Step B + Step C, re-reads while holding, ends its transaction, re-reads once more. Reported as `heldReader: {baseline, heldReRead, afterTxEnd}` — **never** in the fresh-visibility verdict (Pitfall 3).
5. **Step E — POST-HOC checkpoint probe only.** After C and D complete, a diagnostic child runs `prepare('pragma main.wal_checkpoint(FULL)').get()` and records `{busy, log, checkpointed}`. **No harness connection ever calls `wal_checkpoint` before both comparisons** (ROADMAP criterion 2; STACK.md pitfall — reader-side PASSIVE probes mutate checkpoint state). No test-triggered checkpoint was ever used as a diagnosis shortcut.

Uncommitted and rolled-back writes stayed invisible throughout (Step B); there is no writer-shutdown-ordering proof (criterion 2, out of scope).

## 4. Per-run Forensics (D-07 list)

44 records total: 24 from Plan 01's verification invocations (1-run + 3-run) and 20 from the declared primary budget — all `outcome: 'normal'`; plus 20 records in the concurrency-2 artifact — all `outcome: 'normal'`.

| Forensic | Observed across all 44+20 records | Signal |
|----------|-----------------------------------|--------|
| DB/WAL/SHM paths | `<tmpdir>/wal-trace-run-*/data/projects.db{,-wal,-shm}` — a fresh DB path per run (runs independent) | per-run isolation, by design |
| DB/WAL/SHM inode identity | WAL and SHM inodes are distinct per run (44 distinct WAL inodes across 44 records) — **no intra-run inode churn**: within a run, the fresh reader and held reader observed the SAME db/wal/shm inodes (`H-B` check) | H-B ruled out: no reader ever attached to a recreated/replaced sidecar |
| `pragma journal_mode` per probe | `wal` on every probe (fresh reader, held reader, checkpoint probe) | all readers attached in WAL mode; no mode divergence |
| WAL file size / mtime | size 20632 bytes on every fresh-reader probe (min = max — no WAL-size variance); mtimes monotonically recent per run | no anomalous WAL growth/stall |
| `pragma data_version` deltas | 2 on fresh readers; held readers recorded `data_version` and `data_version_after` — the counter moved exactly when the writer committed (A1 caveat: `data_version` semantics are per-connection counters, taken as reliable here; if wrong, the WAL size/mtime fields carry the same conclusion independently) | readers observed the writer's commit |
| Checkpoint rows `{busy, log, checkpointed}` (post-hoc only) | `{"busy":0,"log":0,"checkpointed":0}` on every record | by post-hoc time the server's own commits had already checkpointed the WAL (normal autocheckpoint behavior) — pure environmental evidence, never used mid-measurement |
| Handle-close ordering timeline | held-reader child killed only after its FINAL line (or at teardown); teardown chain element 7; per-run temp dirs removed in `finally` | no socket/handle leaked into teardown (Pitfall 4) |
| FS type | tmpfs (type 16914836) on every record | constant per D-02 (H-E controlled) |
| Resource snapshots | `process.resourceUsage()` + `os.freemem()` per probe; free space ≥ 4.2 GB | no resource-exhaustion confound |

No syscall tracing (D-07 boundary respected).

## 5. Two-Comparison Results (reported separately)

### Comparison 1 — Fresh-visibility (THE 147 defect test)

- **Result: 40/40 faithful-replay attempts show immediate committed-row visibility.** Every fresh-reader child, spawned as a brand-new cross-process connection AFTER the writer API independently confirmed the commit, returned `count = 1` (`freshReader.count === writerApiConfirmedCount === 1`) — on the first probe, inside the held-upload window, before any checkpoint. `outcome: 'normal'` on every record; zero `reproduced` records.
- This is the exact measurement that allegedly lagged in 147 (fresh `withDb` reader seeing 1 row for the rest of the held window). Under the faithful replay it never lags.

### Comparison 2 — Held-snapshot staleness (separate mechanism, never the 147 defect)

- **Result: exactly NORMAL WAL semantics on every run.** Held readers pinned a snapshot before the sweep: `heldReRead = 0` while holding (the refusal INSERT committed after their snapshot was pinned — a held read snapshot is expected to stay stale; that is the shared-WAL-index contract, not a defect), `afterTxEnd = 1` after ending the transaction (the row becomes visible immediately once the reader takes a fresh snapshot — no checkpoint involved).
- This reproduces the STACK.md prior's normal-semantics control precisely, and is reported here in its own fields so it can never be presented as the 147 defect (Pitfall 3).

## 6. Commit-Boundary Evidence (the H-A bound)

- Writer-API confirmation (`GET /api/backup/runs?taskId=` returning the `skipped_overlap` row — the same operator-visible truth 147's shipped fix relies on) preceded every reader probe: `writerApiConfirmedRow: true` ×64 records total (44 + 20).
- Rollback negative control clean on every run: the rolled-back marker row was invisible to the fresh cross-process reader (`rollbackControl.freshReaderCount === 0` ×64) — the reader sees committed data only, never dirty/pre-commit state.
- Conclusion: the fresh reader's immediate 1-row visibility is evidence about **post-commit** state. H-A (147's diagnostic may have compared pending writer state against a correct fresh read) is the reading most consistent with the code: the facade `run()` is autocommit (`db-adapter.mjs:714-716`), so the 147-era "same-connection count = 2" trace line has no provable commit-boundary anchor (A3).

## 7. Hypothesis Disposition Table (H-A..H-E)

| # | Hypothesis | Verdict | Evidence |
|---|-----------|---------|----------|
| H-A | 147's divergence was a commit-boundary race (writer-side diagnostic read pending state; the fresh reader's 1-row view was correct-at-that-instant) | **Consistent with the evidence (ruled most-likely IN as the explanation of 147's observation; nothing reproduced to confirm a defect)** | Writer-API confirmation precedes every probe and the commit is always visible to a fresh reader 0 ms later ×64 runs; rollback control proves clean reads. The app's commit boundary is per-call autocommit (`db-adapter.mjs:714-716`) with an in-memory claim (`export/backup.js:166-182`) — no tx spans the held upload, so there is no window in which a committed-but-invisible row can exist (A3 caveat: 147's original trace line is gone, so H-A is the best-supported narrative, not a proven reconstruction) |
| H-B | SHM/WAL sidecar identity divergence (fresh reader attaches to a replaced sidecar, missing writer frames) | **Ruled OUT** | Within every run, fresh and held readers observed identical db/wal/shm inodes (`freshReader.files` vs `heldReader.files` — no inode divergence intra-run); sidecar inode changes only across runs (fresh DB per run) |
| H-C | Held-snapshot misattribution (147's "fresh" reader was actually pinned by an open snapshot) | **Ruled OUT for the app topology** | The app reader is `withDb` — open → `pragma busy_timeout` → read → close (`test/helpers/server.mjs:211-219`), no `begin`, no pinned snapshot; Comparison 1 uses the same shape in a separate process and never lags ×64 runs. Held-staleness exists only in Comparison 2's explicitly pinned reader, where it is normal |
| H-D | Full-suite concurrency factor (divergence only under load) | **Ruled OUT at this isolation depth** | 20 runs under the exact 147 concurrent-load invocation (`--test-concurrency=2` with `test/group-mappings-api.test.mjs` — 147-BACKUP-EVIDENCE.md:34 shape, all 31 tests passing) reproduced nothing; per-run load indicators (resourceUsage, freemem) recorded and unexceptional |
| H-E | Version/VFS/FS-specific binding behavior | **Controlled, ruled OUT as app-level trigger** | Environment held constant per D-02 (Node 24.21.0, SQLite 3.53.4, tmpfs, one machine — §1); normal WAL semantics observed throughout. H-E remains the residual environmental suspect *if* 147's original red ran on a different FS/resource regime — that is what the deferred-items watch item covers |

## 8. SQLite-WAL-vs-PostgreSQL Visibility Contract (D-05 — documentation only)

In SQLite WAL mode, a committed transaction's frames are appended to the `-wal` file and become visible to **any** reader that starts a new read transaction, immediately and without any checkpoint: readers locate committed frames through the shared WAL-index (`-shm`), and ending a reader's transaction releases its snapshot so the next read sees everything committed (sqlite.org/wal.html, sqlite.org/isolation.html, via STACK.md). A checkpoint merely moves WAL content back into the main database file — it is a storage-management step, never a visibility prerequisite. PostgreSQL's MVCC gives every new snapshot visibility of all committed data at snapshot time as well (committed tuples pass the snapshot's xmin/xmax visibility check), so the two engines share the same operator-facing contract: **a committed row is visible to any new reader, on both engines** — a held snapshot on either engine stays stale only until that snapshot ends. Parity note for Phase 152: if an adapter change were ever shipped, pg verification would be its own obligation (STO-02); this phase records the contract only — no pg runtime observation was made, and none is needed since the refutation stands.

## 9. Verdict + Phase 152 Routing (D-06)

**Verdict: refuted — "reproduction failed at app level."** STO-01 closes with the bounded non-reproduction record above; **STO-02 collapses to "no adapter change required."**

- Zero product change shipped: `db-adapter.mjs`, `server.js`, `test/helpers/server.mjs` are untouched (read-only observation surfaces throughout).
- Phase 152 routing: no adapter remedy (post-commit checkpoint hook OR connection-policy change) is warranted by this evidence — any such change would add checkpoint pressure to fix a defect that does not reproduce at the application level.
- The 147 observation stays named, never deleted, as an environmental watch item in `deferred-items.md` (this directory): if any CI recurrence is observed, the standing gated harness catches it live — commands in §10.
- This finding carries no fixed-claim label: nothing was changed, so nothing was repaired; the honest disposition is a non-reproduction with a standing instrument (ROADMAP criterion 3).

## 10. Artifact Index + Re-run Commands

| Artifact | Contents |
|----------|----------|
| `wal-trace-runs.jsonl` | 24 records (Plan 01 verification: 1 + 3 runs; primary declared budget: 20 runs) — all `outcome: 'normal'` |
| `wal-trace-runs-concurrency2.jsonl` | 20 records from the H-D concurrency-2 invocation — all `outcome: 'normal'` |
| `deferred-items.md` | the named 147 WAL-visibility watch item (D-06) |
| `test/wal-visibility-trace.test.mjs` | the permanent gated harness (D-04; skipped by default, zero suite cost) |

Record shape per line: `{run, ts, node, dbPath, taskId, writerApiConfirmedRow, writerApiConfirmedCount, rollbackControl, freshReader{count, markerCount, journal_mode, data_version, sqlite, files{db,wal,shm}, fs, ru, freemem}, freshReaderSawCommittedRow, heldReader{baseline, heldReRead, afterTxEnd, heldMode, journal_mode, data_version, data_version_after, files, ru, freemem}, postHocCheckpoint{busy, log, checkpointed, journal_mode}, rollbackControlClean, outcome, timings}`.

Re-run commands (skipped by default; runs only with the gate):

```bash
# faithful replay, default N=20 (D-02 declared budget)
GSD_WAL_TRACE=1 node --test test/wal-visibility-trace.test.mjs

# H-D concurrency variant (the exact 147 concurrent-load shape, 147-BACKUP-EVIDENCE.md:34)
GSD_WAL_TRACE=1 node --test --test-concurrency=2 test/wal-visibility-trace.test.mjs test/group-mappings-api.test.mjs

# bounded quick run / alternate artifact path
GSD_WAL_TRACE=1 GSD_WAL_TRACE_RUNS=3 GSD_WAL_TRACE_OUT=/tmp/wal-trace.jsonl node --test test/wal-visibility-trace.test.mjs
```

`data_version` appears in evidence with the A1 assumption caveat (per-connection counter semantics taken from training knowledge of sqlite.org/pragma.html and not independently verified this phase); the WAL file size/mtime fields carry the same conclusion independently if A1 is ever dropped.
