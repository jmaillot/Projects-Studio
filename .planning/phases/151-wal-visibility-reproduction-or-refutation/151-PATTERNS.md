# Phase 151: WAL-Visibility Reproduction or Refutation - Pattern Map

**Mapped:** 2026-12-05
**Files analyzed:** 2 (gated trace test + finding doc)
**Analogs found:** 2 / 2

## File Classification

| New/Modified File | Role | Data Flow | Closest Analog | Match Quality |
|-------------------|------|-----------|----------------|---------------|
| `test/wal-visibility-trace.test.mjs` (name at planner's discretion, D-04) | test (gated, two-process) | event-driven / process-orchestration | `test/db-adapter.test.mjs` (env-gate + spawnSync) + `test/backup-scheduler.test.mjs` (held-upload replay) | exact (composite) |
| `151-WAL-TRACE-FINDING.md` (finding doc, file:line evidence, D-02/D-05/D-07) | doc (planning artifact) | n/a | `.planning/milestones/v3.21-phases/147-ci-stabilization-green-baseline-close-out/147-BACKUP-EVIDENCE.md` | role-match |

Zero product change — `db-adapter.mjs`, `server.js`, `test/helpers/server.mjs` are READ-ONLY surfaces the trace observes, never modifies.

## Pattern Assignments

### `test/wal-visibility-trace.test.mjs` (test, two-process gated trace)

**Primary analog: `test/db-adapter.test.mjs`** — this file already exercises the two-process diagnostic pattern Phase 150's D-03 fork probe reused.

**Env-gate skip idiom** (the D-04 gate `GSD_WAL_TRACE=1` — copy verbatim shape, lines 632-636):

```javascript
const PG_URL = process.env.POSTGRES_TEST_URL;
const pgMaybe = PG_URL ? test : test.skip;
pgMaybe('FTS parity on pg: same scenario, same results as SQLite (SEARCH-03/04, D-12 folded projection)', async () => { ... });
```

Additional gate precedents (same idiom, choose the closest): `test/pg-matrix.test.mjs:37` (`const maybe = url ? test : test.skip;`), `test/backup-smb-e2e.test.mjs:77-78`, `test/backup-ftp-e2e.test.mjs:38` — all skip → exit 0 with the env unset. For `GSD_WAL_TRACE=1` (value-checked, not just present): `process.env.GSD_WAL_TRACE === '1' ? test : test.skip`.

**Imports pattern** (`test/db-adapter.test.mjs` lines 8-19):

```javascript
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { spawnSync } from 'node:child_process';
import url from 'node:url';

import * as adapter from '../db-adapter.mjs';
import { startServer, withDb } from './helpers/server.mjs';
```

**Two-process probe pattern** — write a child script to a temp dir, run it with `spawnSync(process.execPath, ...)`, pass env through `{ ...process.env, ... }`, bounded `timeout`, parse output (`test/db-adapter.test.mjs` lines 509-529). This is the exact two-process discipline the trace needs (writer/server process vs fresh-reader child process):

```javascript
const script = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'db-adapter-boot-')), 'probe.mjs');
fs.writeFileSync(script, `import { connectDb } from ${JSON.stringify(path.join(ROOT, 'db-adapter.mjs'))}; ...`);
const res = spawnSync(process.execPath, [script], {
  cwd: ROOT,
  env: { ...process.env, DB_URL: dsn },
  encoding: 'utf8',
  timeout: 20000,
});
assert.notEqual(res.status, 0, ...);
const output = `${res.stdout}${res.stderr}`;
```

Note the `ROOT` anchor idiom (line 21): `const ROOT = path.resolve(path.dirname(url.fileURLToPath(import.meta.url)), '..');` — required so the child script can import `db-adapter.mjs` by absolute path.

**Temp-DB lifecycle** (lines 24-26, and cleanup discipline at 60, 72, 97):

```javascript
function tmpDbPath() {
  return path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'db-adapter-test-')), 'projects.db');
}
// every path: fs.rmSync(path.dirname(dbPath), { recursive: true, force: true }) in finally
```

**Replay-half analog: `test/backup-scheduler.test.mjs`** — D-01 replays THIS file's 147-02 interleaving verbatim.

**Held loopback S3 sink** (lines 174-219 — copy this whole sink: PUT drains + holds response until `releaseUpload()`, GET serves stored blobs for the D-88-8 stream-back verify):

```javascript
let releaseUpload;
const uploadHeld = new Promise(resolve => { releaseUpload = () => resolve(); });
const blobs = new Map();
const sink = http.createServer((req, res) => {
  if (req.method === 'PUT') {
    const chunks = [];
    req.on('data', c => chunks.push(c));
    req.on('end', () => {
      blobs.set(req.url, Buffer.concat(chunks));
      uploadHeld.then(() => { res.setHeader('etag', '"held-upload"'); res.statusCode = 200; res.end(); });
    });
    return;
  }
  if (req.method === 'GET') { /* serve blobs.get(req.url) */ }
  req.resume(); res.statusCode = 200; res.end();
});
await new Promise(resolve => sink.listen(0, '127.0.0.1', resolve));
```

**Server boot with the sink wired as S3 endpoint** (lines 221-230):

```javascript
const server = await startServer({
  env: {
    BACKUP_TEST_TOKEN: BACKUP_TOKEN,
    S3_BUCKET: 'overlap-hold-bucket', S3_ACCESS_KEY_ID: 'overlap-key',
    S3_SECRET_KEY: 'overlap-secret', S3_ENDPOINT: `http://127.0.0.1:${sinkPort}`,
    S3_PATH_STYLE: 'true',
  },
});
```

**Future-window clock discipline** (lines 263-271 — next_run_at in the future relative to the real wall clock; only the injected pass looks further ahead, so exactly one pass selects the task):

```javascript
const nowMs = Date.now() + 5 * 60_000;
withDb(server.dbPath, db => db.prepare('update backup_tasks set next_run_at = ? where id = ?').run(Date.now() + 30_000, id));
const pass = await schedulerPass(server, nowMs);
assert.equal(pass.fired, 1, ...);
```

**Incompressible blob to hold the window** (line 242): `fs.writeFileSync(path.join(server.dataDir, 'blob.bin'), (await import('node:crypto')).randomBytes(48 * 1024 * 1024));`

**Held-stage wait loop — wall-clock deadline, never bare sleep** (lines 250-261):

```javascript
const deadline = Date.now() + 60_000;
while (!held && Date.now() <= deadline) {
  const cur = await op.get('/api/backup/runs/current');
  if (cur.data.stage === 'uploading') held = true;
  else if (['done', 'failed'].includes(cur.data.stage)) break;
  else await sleep(25);
}
```

**Teardown discipline** (lines 313-318 — critical for a trace test that holds sockets):

```javascript
} finally {
  releaseUpload?.(); // never leak a held socket into teardown
  await server.stop();
  sink.closeAllConnections?.();
  await new Promise(resolve => sink.close(resolve));
}
```

**The 147 observation documented in-suite** (lines 274-283) — the trace test must read this comment: it states the divergence (committed row invisible to cross-process withDb read inside the held window until the server's next checkpoint; deterministic 5/5) and why the shipped test reads history through the server's own API instead. Phase 151's harness deliberately goes back to the raw cross-process read to trace it.

**Fresh-reader control analog: `test/helpers/server.mjs` `withDb`** (lines 207-219 — the exact fresh-connection primitive D-02's "fresh-reader control" uses; note the 5s busy_timeout mirrors db-adapter.mjs):

```javascript
export function withDb(dbPath, fn) {
  const db = new DatabaseSync(dbPath);
  try {
    db.exec('pragma busy_timeout = 5000');
    return fn(db);
  } finally {
    db.close();
  }
}
```

For the trace, the fresh reader is best a SEPARATE PROCESS (D-02 two-process contract) — fork/spawn a child that opens `new DatabaseSync(dbPath)` with the same pragma discipline and prints its row counts + `pragma journal_mode` / WAL log counts as JSON on stdout, then parse in the parent (spawnSync output-parsing pattern above).

### `151-WAL-TRACE-FINDING.md` (doc)

**Analog:** `.planning/milestones/v3.21-phases/147-ci-stabilization-green-baseline-close-out/147-BACKUP-EVIDENCE.md` — copy its structure: step-by-step trace timeline (the 5-step trace: committed INSERT → reader sees 1 row → reader PASSIVE log:0 vs writer FULL log:4 → post-checkpoint visibility), file:line evidence per claim, environment capture (node/sqlite versions), explicit honest label (reproduced-defect or refuted — never "probably fixed", ROADMAP criterion 3). D-05's pg-vs-SQLite-WAL-MVCC visibility-contract paragraph and D-02's per-run environmental forensics table (DB/WAL/SHM paths + inode via `fs.statSync`, FS type, journal_mode per probe) are new sections this phase adds on top.

## Shared Patterns

### Environment capture at runtime (D-02)
**Source:** `process.version`, `process.versions.sqlite` (node:sqlite exposes the linked SQLite version); inode via `fs.statSync(dbPath)` / same on `-wal` / `-shm` siblings; FS type via `statfsSync` (Node ≥19).
**Apply to:** every trace run — log per-run into the finding doc's forensics table.

### Adapter topology being observed (read-only)
**Source:** `db-adapter.mjs` lines 1016-1024 (singleton `new DatabaseSync(sqlitePath(opts))` + the four pragmas: `journal_mode = wal`, `foreign_keys = on`, `busy_timeout = 5000`, `synchronous = normal`); commit boundary at `sqliteTx` lines 645-663 (`begin immediate` → `commit` → WAL append — the commit event the fresh reader probes after); `server.js:4521` `runBackupSchedulerPass({ now })` — the writer path whose run-row INSERT is the committed row under test.
**Apply to:** the child probe script should read the SAME pragmas through its own connection (read-only `pragma journal_mode` / `pragma wal_checkpoint(PASSIVE)` counts must not be executed as diagnostics — PASSIVE checkpoint is exactly the shortcut ROADMAP criterion 2 forbids as a test-triggered diagnosis step; observe log counts only, e.g. `pragma wal_autocheckpoint` state and WAL file size/mtime via fs.statSync, never call wal_checkpoint from the harness).

### Never-cross-the-line pins (from `test/db-adapter.test.mjs`)
**Source:** the D-10 contract pins (facade get/all/run/tx, `{ changes }` shape, tx no-overlap).
**Apply to:** the trace harness must not violate any pinned contract — it may use `withDb` (helpers) and raw `DatabaseSync` reads, but must not add adapter seams or change pragmas.

## No Analog Found

| File | Role | Data Flow | Reason |
|------|------|-----------|--------|
| N-run refutation-budget driver loop (D-02, ≥20 bounded runs) | test-driver | batch | No existing N-run repeat driver in test/ — build with a plain `for (let run = 1; run <= N; run++)` inside one gated test, recording outcomes per run; the bounded-deadline discipline (never bare sleep) comes from `test/backup-scheduler.test.mjs:250-261` |

## Metadata

**Analog search scope:** `test/`, `test/helpers/`, `db-adapter.mjs`, `server.js`, `.planning/milestones/v3.21-phases/147-*/`
**Files scanned:** ~12 (2 analogs read in full, 8 gate-pattern files grepped)
**Pattern extraction date:** 2026-12-05
