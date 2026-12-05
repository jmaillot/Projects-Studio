# Phase 151: WAL-Visibility Reproduction or Refutation - Research

**Researched:** 2026-12-05
**Domain:** SQLite WAL cross-process visibility diagnostics (node:sqlite, two-process test harness)
**Confidence:** HIGH (all code surfaces read this session; WAL semantics reconciled against the STACK.md prior)

## Summary

This phase settles the Phase 147 observation (committed `skipped_overlap` row invisible to a cross-process reader until a writer-side checkpoint; reader `PASSIVE log:0` vs writer `FULL log:4` — [VERIFIED: 147-BACKUP-EVIDENCE.md:99-103, read this session]) with a gated, permanent, two-process trace harness. Zero product change: `db-adapter.mjs`, `server.js`, `test/helpers/server.mjs` are read-only observation surfaces. The harness composes three existing in-repo patterns: the held-upload replay from `test/backup-scheduler.test.mjs:174-318`, the spawnSync child-probe discipline from `test/db-adapter.test.mjs:509-529`, and the fresh-connection primitive `withDb` (`test/helpers/server.mjs:211-219`).

The decisive analytical finding: **the STACK.md prior's minimal two-process control did not reproduce because it tested normal WAL semantics without the app's actual commit topology — and the replay must first prove the writer's commit boundary before any reader measurement can count as evidence.** Key facts read this session: the adapter singleton opens at boot with the four pragmas (`db-adapter.mjs:1016-1023`); the facade `run()` is plain autocommit — the `skipped_overlap` INSERT (`server.js:4547`, `server.js:4572`) commits per-call, NOT inside a transaction (`db-adapter.mjs:714-716`); the export claim is **in-memory** (`claimRun()` mutates module state synchronously — `export/backup.js:166-182`), so no DB transaction spans the held upload. This yields a sharp hypothesis list (H-A..H-E below) the replay must discriminate — in particular **H-A: the 147 trace's "same-connection count = 2" diagnostic may have read the writer's own uncommitted/pending write state, and the fresh reader's 1-row view may have been a commit-boundary race, not a visibility defect**. The replay must capture writer-side commit evidence (autocommit + post-commit writer-visible row via the server's own history API) *before* any reader probe, then measure fresh-visibility and held-staleness as two separate comparisons.

**Primary recommendation:** Build `test/wal-visibility-trace.test.mjs` (env-gated `GSD_WAL_TRACE === '1'`): one gated test replaying the 147 interleaving verbatim, plus an N-run (default 20, env-tunable) refutation driver capturing per-run JSON evidence to a JSONL artifact; write the verdict as `151-WAL-TRACE-FINDING.md` in the phase dir.

<user_constraints>
## User Constraints (from CONTEXT.md)

### Implementation Decisions
- **D-01:** Replay → shrink — start with a faithful replay of 147's exact triggering interleaving (held loopback S3 sink, backup scheduler sweep, full-suite concurrency at 2, same boot/handle topology); only after reproduction succeeds, shrink with one-factor-at-a-time variants to isolate the causal factor. Not a factor-matrix-first sweep.
- **D-02:** Refutation bar — a non-reproduction counts as refuted only with: the faithful replay failing to reproduce across a declared bounded N-run budget (≥20 attempts, same machine, same Node 24.21.0 / SQLite versions, captured at runtime), the fresh-reader control showing immediate committed-row visibility on every control run, and environmental suspects (DB/WAL/SHM file identities, FS type, resource limits) checked and logged per run. All run outcomes recorded.
- **D-03:** On successful reproduction, factor isolation is an explicit sub-goal — shrink to the minimal triggering shape (connection open order, SHM identity/attach timing, handle-close ordering, held-window duration, concurrency level).
- **D-04:** Permanent skipped-by-default gated test file in `test/` (env gate, e.g. `GSD_WAL_TRACE=1`) — zero suite-time cost, rerunnable forever; its fresh-reader assertion half is reusable by Phase 152's regression test.
- **D-05:** pg parity is documentation-only — record the SQLite-WAL-vs-pg-MVCC visibility contract in the finding doc; no pg runtime observation this phase.
- **D-06:** Refuted closes STO-01 as "reproduction failed at app level" AND plants an environmental watch item in deferred-items — the 147 observation stays named, the gated harness stands ready.
- **D-07:** FS forensics depth = Roadmap criterion-1 list only — DB/WAL/SHM file paths + inode identity, handle-close ordering timeline, both connections' `pragma journal_mode` + WAL log counts per probe. No syscall tracing unless a successful reproduction points there.

### the agent's Discretion
- N-run budget exact value (≥20 per D-02), trace output artifact format, gated test file naming, whether variants run sequentially or in a driver loop.

### Constraints inherited
- No test-triggered checkpoint as diagnosis shortcut, no writer-shutdown-ordering proof (ROADMAP criterion 2)
- Findings label: reproduced-defect or refuted — never "probably fixed" (criterion 3)

### Deferred Ideas (OUT OF SCOPE)
- pg runtime observation — only if Phase 152 ships an adapter change.
- Syscall-level (strace) forensics — only if reproduction points there.
- Adapter remedy selection — Phase 152's scope.
</user_constraints>

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|------------------|
| STO-01 | Reproduce (or refute with bounded non-reproduction record) the Phase 147 WAL-visibility divergence with a two-process controlled trace capturing effective journal modes, checkpoint result rows, reader-snapshot state; finding documented with file:line evidence either way | Replay composition (Q1), fresh-vs-held measurement mechanics (Q3), N-run driver (Q4), finding-doc structure (Q5) below |
| STO-02 | Conditional linkage — collapses to "no adapter change required" if refuted; remedy selection is 152's scope | D-03 shrink plan + D-06 routing give 152 its evidence input; D-05 records the pg visibility contract doc-only |
</phase_requirements>

## Architectural Responsibility Map

| Capability | Primary Tier | Secondary Tier | Rationale |
|------------|-------------|----------------|-----------|
| Writer (skipped_overlap INSERT, sweep, export) | API/Backend (spawned `server.js` child) | — | The server process is the long-lived writer whose adapter singleton commits; observed read-only |
| Fresh-reader visibility probe | Test harness (separate child process) | Test parent | Two-process contract (D-02) — visibility must be observed from a process that owns no writer state |
| Held-snapshot staleness probe | Test harness (separate long-lived child process) | — | A held read snapshot is a different mechanism (STACK.md prior) — separate process, separate comparison |
| File/SHM forensics (inodes, FS type, journal modes) | Test harness | — | Cheap fs-level observation per run (D-07); `fs.statSync`/`statfsSync` from the probe processes |
| Evidence artifact + finding doc | Planning artifact | — | JSONL per-run records; verdict doc analog to 147-BACKUP-EVIDENCE.md |

## Standard Stack

### Core
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| `node:test` | Node 24.21.0 [VERIFIED: .nvmrc + CONTEXT code_context notes] | Gated test + N-run driver loop | In-repo standard; no new deps allowed (REQUIREMENTS out-of-scope list) |
| `node:sqlite` `DatabaseSync` | Node-bundled SQLite 3.53.4 [VERIFIED: STACK.md:15, captured at runtime per D-02] | Reader connections; pragma reads via `prepare(...).get()` | `exec()` discards pragma results; `prepare().get()` exposes them [CITED: STACK.md:60,62] |
| `node:child_process` `spawnSync` | Node 24.x | Fresh-reader child probes (db-adapter.test.mjs:509-529 pattern) | The exact two-process discipline already used in-repo [VERIFIED: test/db-adapter.test.mjs:509-529, read this session] |
| `node:fs` `statSync`/`statfsSync` | Node 24.x | DB/-wal/-shm inode identity, FS type per run (D-07) | Cheap per-run forensics; statfsSync requires Node ≥19 [ASSUMED] |
| In-repo harness | `test/helpers/server.mjs` | `startServer`, `withDb`, cookie client | The 147 replay boot topology verbatim |

### Supporting
| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| `test/backup-scheduler.test.mjs` seam (`schedulerPass`, `makeBackupOp`, `waitRunFinished`) | in-repo | Driving the sweep with injected clock through `POST /api/internal/backup-scheduler-pass` (exists only while `BACKUP_TEST_TOKEN` is set — `server.js:7123` route, `BACKUP_TEST_TOKEN` env) | Replay half — copy the helpers into the new file (test files are self-contained in this repo) |

**Installation:** none. No new runtime or dev dependencies, DDL, or pin changes (milestone out-of-scope list, REQUIREMENTS.md).

## Package Legitimacy Audit

> Not applicable — this phase installs zero external packages (node builtins + in-repo modules only). No legitimacy gate required.

## Architecture Patterns

### System Architecture Diagram

```
 Test parent process (test/wal-visibility-trace.test.mjs, gated on GSD_WAL_TRACE==='1')
   │  boot per run (N runs in one test, for-loop)
   ├─► loopback S3 sink (http server, 127.0.0.1:0)   ── holds PUT response ──►
   ├─► spawn server.js child (writer) ─ env: S3_ENDPOINT=sink, BACKUP_TEST_TOKEN
   │     └─ adapter singleton DatabaseSync(projects.db)  ← THE writer connection
   │         pragmas: journal_mode=wal, busy_timeout=5000, synchronous=normal
   ├─► injected schedulerPass (nowMs = wall+5min) → sweep fires → skipped_overlap
   │     INSERT (AUTOCOMMIT — db-adapter.mjs:714-716) → server API confirms row
   │     [writer-side commit evidence FIRST — before any reader probe]
   ├─► spawn fresh-reader child ──► new DatabaseSync(dbPath) → count + pragmas
   │     + inodes → JSON on stdout → parsed by parent   [Comparison 1: fresh]
   ├─► spawn held-reader child ──► open, read baseline, BEGIN + read, HOLD
   │     while writer commits, re-read → JSON   [Comparison 2: held staleness]
   ├─► per-run JSONL record: versions, modes, inodes, both comparisons, outcome
   └─► TERMINAL (after all measurements): post-hoc checkpoint probe on a
         diagnostic writer-class connection → {busy, log, checkpointed} rows
         recorded as evidence only — never executed before the measurements
```

### Component Responsibilities

| Component | File | Role (read-only this phase) |
|-----------|------|------------------------------|
| Writer singleton | `db-adapter.mjs:1016-1023` | `new DatabaseSync(sqlitePath)` + `pragma journal_mode = wal` / `foreign_keys` / `busy_timeout = 5000` / `synchronous = normal` |
| Commit boundary | `db-adapter.mjs:646-663` | `sqliteTx` — `begin immediate` → `commit`; facade `run()` (714-716) is autocommit — the skipped_overlap INSERT commits per-call |
| Writer path | `server.js:4521-4581` | `runBackupSchedulerPass`: due selection (4523), next_run_at advance (4538), refusal INSERT (4547/4572) |
| Claim | `export/backup.js:166-182` | `claimRun()` — in-memory, synchronous; NO DB transaction spans the upload |
| Fresh-reader primitive | `test/helpers/server.mjs:211-219` | `withDb` — open → `pragma busy_timeout = 5000` → fn → always close |
| Boot topology | `test/helpers/server.mjs:48-138` | `startServer` — spawned child, `DB_PATH` env, owned listen gate, bounded SIGTERM/SIGKILL stop |

### Pattern 1: Faithful replay composition (D-01) — the elements that MUST be reproduced

Every element below is copied verbatim in shape from `test/backup-scheduler.test.mjs` [VERIFIED: lines 174-318, read this session]:

| Element | Source lines | Why it is causal-suspect |
|---------|--------------|--------------------------|
| Held loopback S3 sink (PUT drains body, holds response until `releaseUpload()`; GET serves stored blobs for D-88-8 verify) | 179-218 | Holds the interleaving window open deterministically — the 147 addendum's 5/5 red required the hold |
| 48 MiB incompressible blob (`randomBytes(48*1024*1024)`) written to `server.dataDir` | 242 | Keeps the export busy through verify so it reliably reaches held `uploading` |
| Task created BEFORE the manual run | 236-238 | Prevents the create racing due-selection |
| Future-window clock: `next_run_at = Date.now()+30_000`, injected `nowMs = Date.now()+5*60_000` (only the injected pass looks further ahead) | 263-271 | Guarantees exactly one selecting pass; `fired === 1` asserted (272) |
| Wall-clock-deadline hold wait loop (poll `/api/backup/runs/current` until `stage === 'uploading'`, 60 s deadline, 25 ms sleeps; never bare sleep) | 250-261 | Pins the sweep fire to a provably in-progress run |
| Server boot with sink wired via `S3_ENDPOINT=http://127.0.0.1:{port}`, `S3_PATH_STYLE='true'`, `BACKUP_TEST_TOKEN` | 221-230 | Same boot/handle topology as 147 |
| Teardown: `releaseUpload?.()` → `server.stop()` → `sink.closeAllConnections?.()` → `sink.close(resolve)` in `finally` | 313-318 | Never leak a held socket into teardown |

The replay then deviates from the shipped test at exactly one point — deliberately: where the shipped test reads history through the server's own API (284-296), **the trace goes back to the raw cross-process read** that 147-BACKUP-EVIDENCE.md:100 documented lagging (`withDb` / spawned fresh reader sees 1 row for the rest of the held window). The divergence between "server API sees the row" and "fresh reader does not" IS the measurand.

Concurrency element (D-01: "full-suite concurrency at 2"): the faithful replay must ALSO be invocable under the 147 full-suite pressure shape. Provide the documented command `node --test --test-concurrency=2 test/wal-visibility-trace.test.mjs test/group-mappings-api.test.mjs` (the exact 147 concurrent-load invocation, 147-BACKUP-EVIDENCE.md:34) alongside the isolated run. The N-run driver runs sequentially inside one test process; the concurrency-2 variant is a separate invocation, recorded in the artifact.

### Pattern 2: Two-process fresh-reader probe (from db-adapter.test.mjs:509-529)

```javascript
// Source: [VERIFIED: test/db-adapter.test.mjs:509-529, read this session]
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'wal-trace-probe-'));
const script = path.join(dir, 'reader.mjs');
fs.writeFileSync(script, `import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
const db = new DatabaseSync(${JSON.stringify(dbPath)});
db.exec('pragma busy_timeout = 5000');
const mode = db.prepare('pragma journal_mode').get();
const dv = db.prepare('pragma data_version').get();
const count = db.prepare('select count(*) as n from backup_runs where status = ?').get('skipped_overlap');
const st = p => { try { const s = fs.statSync(p); return { ino: s.ino, dev: s.dev, size: s.size, mtimeMs: s.mtimeMs }; } catch { return null; } };
process.stdout.write(JSON.stringify({ count: count.n, mode, data_version: dv,
  files: { db: st(${JSON.stringify(dbPath)}), wal: st(${JSON.stringify(dbPath + '-wal')}), shm: st(${JSON.stringify(dbPath + '-shm')}) } }));
db.close();`);
const res = spawnSync(process.execPath, [script], { cwd: ROOT, env: { ...process.env }, encoding: 'utf8', timeout: 20000 });
const probe = JSON.parse(res.stdout);
```

ROOT anchor (db-adapter.test.mjs:21 idiom): `const ROOT = path.resolve(path.dirname(url.fileURLToPath(import.meta.url)), '..');`

### Pattern 3: Fresh-visibility vs held-staleness as SEPARATE comparisons (ROADMAP criterion 2)

**Comparison 1 — fresh-transaction visibility:** a spawned child opens `DatabaseSync` AFTER the writer-side commit is independently confirmed (writer confirmed via the server's own history API `GET /api/backup/runs?taskId=` returning the `skipped_overlap` row — the same operator-visible truth 147's shipped fix relied on). The child reads immediately and reports `{count, journal_mode, data_version, files}`. Control requirement (D-02): this must show the committed row on every run — if it doesn't, that IS the reproduction.

**Comparison 2 — held-snapshot staleness (separate child, separate lifecycle):** a spawned long-lived child opens its connection, reads the baseline count, opens a read transaction (`db.exec('begin')` + one read to pin the snapshot) BEFORE the sweep fires, holds it across the refusal INSERT, then re-reads while still holding, then ends the transaction (`commit`/`rollback`) and re-reads once more. Normal WAL semantics predict: held re-read stays stale until its own transaction ends; post-end read sees the row. This measures staleness-as-a-different-mechanism, so it can never contaminate Comparison 1.

**Measurement-window guardrails (no test-triggered checkpoint):**
- The harness NEVER executes `wal_checkpoint` from any reader connection during measurement. `PASSIVE` from a reader can mutate checkpoint state and sequential probes report different frames — unreliable as sole causal proof [CITED: STACK.md:56,62].
- Reader-side WAL-log evidence without checkpointing: `pragma journal_mode`, `pragma data_version` (per-connection counter that changes when another connection commits — freshness probe that does not mutate checkpoint state) [ASSUMED: data_version semantics from training knowledge of sqlite.org/pragma.html — verify against docs at execution time], WAL file size + mtime growth via `fs.statSync` [VERIFIED: D-07 permits fs-level forensics; CONTEXT code_context notes inode checkability].
- Checkpoint result rows `{busy, log, checkpointed}` are captured ONLY post-hoc: after BOTH comparisons are complete for the run, a diagnostic writer-class connection (a separate child that opens with the adapter's pragma set and runs `prepare('pragma main.wal_checkpoint(FULL)').get()`) records the rows as terminal evidence. This mirrors 147's writer-side FULL observation (log:4, checkpointed:4) without ever being used to make a stale read visible mid-measurement. If the row was already visible to Comparison 1 (refutation path), this post-hoc checkpoint is pure environmental evidence.
- Uncommitted/rolled-back invisibility control (criterion 2): the harness performs one negative control per run — writer begins a `begin immediate` tx, inserts a marker row, `rollback`s; the fresh reader must NOT see the marker (proves the reader isn't seeing dirty/pre-commit data, bounding H-A).

### Pattern 4: N-run refutation driver (D-02, discretion area)

```javascript
const N = Number(process.env.GSD_WAL_TRACE_RUNS || 20); // discretion: exact value, ≥20 per D-02
const artifactPath = process.env.GSD_WAL_TRACE_OUT
  || path.join(ROOT, '.planning/phases/151-wal-visibility-reproduction-or-refutation/wal-trace-runs.jsonl');
for (let run = 1; run <= N; run++) {
  const record = await runOnce(run);           // full replay + both comparisons + forensics
  fs.appendFileSync(artifactPath, JSON.stringify(record) + '\n'); // crash-safe per-run persistence
  if (!record.freshReaderSawCommittedRow) reproductions.push(run);
}
```
Per-run record shape (artifact format is discretion; JSONL recommended — append-safe under crashes):
`{ run, ts, node: process.version, sqlite: <from 'select sqlite_version()'>, fsType: <statfsSync> , dbPath, writerApiConfirmedRow: bool, freshReader: {count, journal_mode, data_version, files:{db,wal,shm}}, heldReader: {baseline, heldReRead, afterTxEnd}, rollbackControl: {writerInserted, freshReaderCount}, postHocCheckpoint: {busy, log, checkpointed}, outcome: 'reproduced' | 'normal' , timings }`. Resource limits (D-02 "resource limits"): record `process.resourceUsage()` snapshots and `os.freemem()` in the child probes.

### Pattern 5: Finding doc (D-05/D-07; Q5)

Location: `.planning/phases/151-wal-visibility-reproduction-or-refutation/151-WAL-TRACE-FINDING.md` (PATTERNS.md assignment). Structure copied from 147-BACKUP-EVIDENCE.md: header (tested SHA, date, target, honest label banner reproduced-defect or refuted — never "probably fixed"); preflight/environment (df on the tmpdir FS, node/sqlite versions captured at runtime per D-02); the replay description with file:line provenance for every copied element; per-run forensics table (paths + inodes, journal modes, WAL sizes, data_version deltas, checkpoint rows — D-07 list exactly); the two-comparison results; the commit-boundary evidence section (writer-API confirmation + rollback control); hypothesis disposition table (H-A..H-E, each ruled in/out with evidence); D-05 pg-parity paragraph (SQLite WAL readers see committed frames without checkpoints via the shared WAL-index; pg MVCC gives every new snapshot all committed data — contract comparison, docs only) [CITED: STACK.md:56 sources: sqlite.org/isolation.html, sqlite.org/wal.html]; verdict + Phase 152 routing.

### Anti-Patterns to Avoid
- **Test-triggered checkpoint as diagnosis shortcut:** never call `wal_checkpoint` from any harness connection before both comparisons complete (ROADMAP criterion 2; STACK.md pitfall — PASSIVE probes mutate state).
- **Writer-shutdown-ordering proof:** out of scope per criterion 2 — do not structure the replay around stop()-ordering.
- **Bare sleeps:** all waits use wall-clock deadlines + early exit (backup-scheduler.test.mjs:250-261 discipline).
- **`pragma journal_mode = wal` via `exec()` when the result matters:** `exec()` discards the effective mode; readers use `prepare('pragma journal_mode').get()` [CITED: STACK.md:60].
- **Modifying D-10 pinned contracts:** no adapter seams, no pragma changes, no `busy_timeout` edits in the harness.

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Server boot + owned readiness gate | Custom child boot | `startServer` (helpers/server.mjs) | The T-147-01 owned-listen gate prevents adopting a foreign responder under concurrency 2 |
| Fresh DB reads | Long-lived test-parent handle | `withDb` for in-parent checks; spawned `DatabaseSync` child for the two-process contract | Match 147's actual reader topology; D-02 requires separate process |
| Held-window pinning | Timing/sleep races | The held loopback sink + future-window clock | Deterministic 5/5 in 147; any timing substitute reintroduces the flake |
| Per-run evidence persistence | In-memory accumulation only | JSONL append per run | A crash mid-driver must not lose earlier runs' evidence (D-02 "all run outcomes recorded") |

**Key insight:** everything the trace needs exists in-repo; the only genuinely new logic is the probe script content and the driver loop (PATTERNS.md "No Analog Found" confirms: no existing N-run driver — build with a plain `for` loop).

## Common Pitfalls

### Pitfall 1: Reading the writer's own uncommitted state and calling it a visibility defect (H-A)
**What goes wrong:** the 147 trace's "same-connection count returns 2" diagnostic may have executed inside pending write state; comparing that against a cross-process reader conflates commit timing with visibility.
**Why it happens:** node:sqlite's synchronous same-connection reads always see the connection's own writes; the facade `run()` is autocommit but a diagnostic issued between statement and commit observation is not proof of commit.
**How to avoid:** capture writer-side commit evidence FIRST (server history API returns the row; adapter `run()` autocommit verified at db-adapter.mjs:714-716), plus the rollback negative control, before any reader probe counts.
**Warning signs:** fresh-reader miss only on the very first probe; miss disappears on a second probe after a delay.

### Pitfall 2: Reader-side PASSIVE checkpoint contaminating subsequent evidence
**What goes wrong:** one `wal_checkpoint(PASSIVE)` from the reader mutates checkpoint state; later frame counts are meaningless.
**How to avoid:** reader-side evidence = journal_mode + data_version + WAL file size/mtime only; checkpoint rows only post-hoc (Pattern 3).
**Warning signs:** differing `log` counts between sequential probes in the same run.

### Pitfall 3: Held-snapshot results contaminating fresh-visibility conclusions
**What goes wrong:** a held read snapshot staying stale is NORMAL WAL behavior (STACK.md prior) — presenting it as the 147 defect is a false positive.
**How to avoid:** separate processes, separate lifecycle stages, separate artifact fields (Pattern 3).
**Warning signs:** any held-reader field appearing in the fresh-visibility verdict logic.

### Pitfall 4: Held socket leaking into teardown
**What goes wrong:** the sink's held PUT hangs `server.stop()` or the sink close.
**How to avoid:** the exact 147 finally chain (releaseUpload → stop → closeAllConnections → close).

### Pitfall 5: Skip-gate shape wrong (suite cost or accidental run)
**What goes wrong:** `test.skip` when set vs unset inverted, or gate checks presence not value.
**How to avoid:** `const walMaybe = process.env.GSD_WAL_TRACE === '1' ? test : test.skip;` (value-checked, per PATTERNS.md gate precedents) — skipped file exits 0 with zero suite cost.

### Pitfall 6: Evidence丢失 under crash mid-driver (D-02 violation)
**How to avoid:** append JSONL per run (Pattern 4); never accumulate all N runs in memory before writing.

### Pitfall 7: /tmp pressure confounding runs
**What goes wrong:** the STATE.md watch item (stale `projects-test-*` fixture dirs filling /tmp) creates its own environmental variance — the exact confound 147's disk-full hypothesis chased.
**How to avoid:** preflight df/df -i capture per 147's protocol; record free space in every run record; do not clean unrelated dirs mid-run (note count only).

## Code Examples

### Commit-boundary evidence (writer side, before any reader probe)
```javascript
// Writer-API confirmation — the operator-visible truth through the server's own connection:
const history = await op.get(`/api/backup/runs?taskId=${id}`);
const confirmed = history.data.runs.length === 1 && history.data.runs[0].status === 'skipped_overlap';
if (!confirmed) throw new Error('writer did not confirm the committed row — run is not a visibility observation');
// ONLY then: fresh-reader child probe (Pattern 2) and held-reader child (Comparison 2).
```

### Gate + driver skeleton
```javascript
import { test } from 'node:test';
const walMaybe = process.env.GSD_WAL_TRACE === '1' ? test : test.skip;
walMaybe('WAL visibility trace: 147 replay, fresh vs held, N-run driver (D-01/D-02)', async () => { /* Pattern 4 loop; runOnce = full replay + comparisons + forensics */ });
```

## Reconciling the STACK.md prior — the hypothesis list the replay must vary (Q2)

The prior control (STACK.md:56) was a minimal two-connection harness on Node 24.21.0/SQLite 3.53.4 with `wal_autocheckpoint=0`: held reader stayed at 1, fresh reader saw 2, original handle saw 2 after ending its read transaction — all before any checkpoint. It established NORMAL semantics and failed to reproduce. Differences from 147's shape, and the hypotheses the replay must discriminate:

| # | Hypothesis | Why the prior didn't cover it | How the replay varies/controls it |
|---|-----------|-------------------------------|-----------------------------------|
| H-A | 147's "divergence" was a commit-boundary race: the writer-side count read pending/uncommitted state; the fresh reader's 1-row view was correct-at-that-instant | The prior had a clean explicit commit boundary; 147's diagnostic ran inside the app's async sweep flow | Writer-API commit confirmation BEFORE reader probes; rollback negative control; second delayed fresh probe per run |
| H-B | SHM/WAL sidecar identity divergence — the fresh reader attached to a recreated/replaced -wal/-shm (inode change, e.g. after another writer's checkpoint-restart), missing the writer's frames | The prior used one long-lived process pair on a fresh DB with no churn; 147 ran under suite-level connection churn | Per-probe inode capture of db/-wal/-shm (D-07); inode deltas across probes recorded; handle-close ordering timeline |
| H-C | Held-snapshot misattribution — 147's fresh `withDb` reader was actually pinned by an active snapshot from its own open | The prior tested held snapshots explicitly; 147 used fresh open/close connections | `withDb` shape is open→read→close (helpers:211-219) — the replay re-verifies the reader holds no open tx before its first read; Comparison 2 measures the held case separately so the two can't blur |
| H-D | Full-suite concurrency factor — the divergence only manifested under load (146: isolated-pass, full-suite red) | The prior ran a quiet single pair | N sequential runs + the documented `--test-concurrency=2` invocation (147-BACKUP-EVIDENCE.md:34 shape); per-run load indicators recorded |
| H-E | Version/VFS/FS-specific binding behavior (tmpfs, SQLite 3.53.4, Node 24.21.0) | The prior ran the same versions but on the plain FS path 147's server also used — actually controlled; keep it controlled | Per-run FS type (statfsSync) + sqlite_version capture; the refutation bar explicitly holds environment constant per D-02 |

Refutation semantics: if Comparison 1 shows immediate committed-row visibility on all ≥20 control runs AND the faithful replay (all Pattern-1 elements, both invocation modes) never reproduces the 1-row miss, STO-01 is REFUTED with the honest record (D-06: named watch item + standing harness). If any faithful replay run shows `freshReader.count < writerApiConfirmed` with the rollback control clean and commit boundary proven — REPRODUCED; D-03 shrink begins (one-factor-at-a-time over: concurrency 1 vs 2, hold duration, attach-before-vs-after-first-commit, handle-close ordering, journal pragma order).

## Runtime State Inventory

Not a rename/migration phase — SKIPPED (pure diagnostic; zero product change).

## Environment Availability

| Dependency | Required By | Available | Version | Fallback |
|------------|------------|-----------|---------|----------|
| Node 24.x | everything | ✓ (CI + local; `.nvmrc`) | 24.21.0 verified locally [VERIFIED: STACK.md/CONTEXT] | — |
| node:sqlite DatabaseSync | probes | ✓ bundled | SQLite 3.53.4 [VERIFIED: STACK.md:15] | — |
| tmpfs-backed /tmp | replay FS (matches 147) | ✓ (147 preflight: tmpfs 7.5G) | — | Record FS type per run; do not switch FS |
| statfsSync | FS-type forensics (D-02) | ✓ Node ≥19 [ASSUMED] | — | Fallback: `df -T` captured in preflight text |

No missing dependencies. No external packages installed.

## Validation Architecture

### Test Framework
| Property | Value |
|----------|-------|
| Framework | `node --test` (Node built-in) |
| Config file | none — repo runs `node --test` directly |
| Quick run command | `node --test test/wal-visibility-trace.test.mjs` (skip-gated, exits 0, ~0 cost) |
| Full suite command | `node --test` (3371+ tests baseline) |

### Phase Requirements → Test Map
| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| STO-01 (replay) | 147 interleaving replay + fresh/held comparisons + forensics, N runs | gated integration | `GSD_WAL_TRACE=1 GSD_WAL_TRACE_RUNS=20 node --test test/wal-visibility-trace.test.mjs` | ❌ Wave 0 (the deliverable) |
| STO-01 (concurrency variant) | same under concurrency 2 | gated integration | `GSD_WAL_TRACE=1 node --test --test-concurrency=2 test/wal-visibility-trace.test.mjs test/group-mappings-api.test.mjs` | same file |
| STO-01 (skip gate) | zero suite-time cost when unset | smoke | `node --test test/wal-visibility-trace.test.mjs` → skipped, exit 0 | same file |
| STO-01 (D-10 pins unviolated) | adapter contract pins still pass | regression | `node --test test/db-adapter.test.mjs` | ✅ |

### Sampling Rate
- Per task commit: skip-gated quick run + `node --test test/db-adapter.test.mjs`
- Per wave merge: one gated driver run (`GSD_WAL_TRACE_RUNS=20`)
- Phase gate: the finding doc committed with the JSONL artifact and verdict

### Wave 0 Gaps
- [ ] `test/wal-visibility-trace.test.mjs` — the gated harness itself (the phase's main deliverable)
- None else — harness primitives (`startServer`, `withDb`, spawnSync pattern) all exist.

## Security Domain

> This phase is diagnostic-only: no auth, session, or crypto surface changes.

| ASVS Category | Applies | Standard Control |
|---------------|---------|------------------|
| V2/V3/V4/V6 | no | untouched — zero product change |
| V5 Input Validation | n/a | test-only inputs |
| Secrets hygiene | yes | probe env uses the same synthetic `BACKUP_TOKEN` shape as the analog tests; no DSN/passwords in child-probe stdout (T-45-02 precedent: DSN never in failure output — db-adapter.test.mjs:527-528) |

Threat patterns: none new; the trace must not weaken the suite's existing fences (D-10 pins read, never modified).

## Assumptions Log

| # | Claim | Section | Risk if Wrong |
|---|-------|---------|---------------|
| A1 | `pragma data_version` changes on other-connection commits and does not mutate checkpoint state | Pattern 3 / probe script | Evidence probe unreliable; fallback = WAL file size/mtime only (already captured) |
| A2 | `statfsSync` available on Node 24 and reports FS type usable for D-02 logging | Environment / Pattern 4 | Forensics field empty; fallback `df -T` preflight capture |
| A3 | 147's "same-connection count = 2" diagnostic was not provably inside a committed window (basis of H-A) | Hypothesis table | If the removed 147 trace provably read post-commit state, H-A weakens — the replay measures it regardless, so the verdict is unaffected; only the narrative shifts |
| A4 | JSONL artifact location under `.planning/phases/151-.../` is committable (no secrets in records) | Pattern 4 | Move artifact to /tmp if oversized; records contain paths/inodes only |

## Open Questions

1. **Exact held-reader mechanism (Connection hold vs read-transaction hold).** What we know: Comparison 2 wants a pinned snapshot; a bare open connection does not pin. Recommendation: hold via explicit `begin` + one read; if `pragma data_version` deltas are ambiguous (A1), both connection-hold and tx-hold variants run in the shrink phase — D-03 covers this as a factor.
2. **Whether the concurrency-2 variant belongs inside the driver or as a separate invocation.** What we know: `node --test` concurrency is per-file, not per-test. Recommendation: driver = sequential N runs in one process (deterministic); concurrency-2 = separate documented invocation recorded in the artifact index. Planner should keep them as two tasks.

## Sources

### Primary (HIGH confidence)
- Read this session: `test/backup-scheduler.test.mjs:30-70,165-324`; `test/db-adapter.test.mjs:495-544`; `db-adapter.mjs:640-724,1005-1044`; `server.js:4515-4589`; `test/helpers/server.mjs:40-234`; `export/backup.js:160-189`
- `.planning/milestones/v3.21-phases/147-.../147-BACKUP-EVIDENCE.md` (the observation + 5/5 deterministic hold)
- `.planning/research/STACK.md` (the failing prior + WAL pragma semantics, sqlite.org-cited)
- `.planning/phases/151-.../151-CONTEXT.md`, `151-PATTERNS.md`; `.planning/ROADMAP.md` Phase 151; `.planning/REQUIREMENTS.md` STO-01/02

### Secondary (MEDIUM confidence)
- sqlite.org WAL/pragma/isolation pages via STACK.md citations (D-05 paragraph source) [CITED]

### Tertiary (LOW confidence)
- `pragma data_version` semantics, `statfsSync` availability — [ASSUMED], flagged A1/A2

## Metadata

**Confidence breakdown:**
- Replay shape: HIGH — every element read at its source lines this session
- Hypothesis reconciliation: MEDIUM — H-A is inference from read code (autocommit facade + in-memory claim), verdict does not depend on it
- WAL measurement mechanics: HIGH for guardrails (from STACK.md/ROADMAP constraints), MEDIUM for data_version probe (A1)

**Research date:** 2026-12-05
**Valid until:** 2027-01-04 (stable — no dependency surface)
