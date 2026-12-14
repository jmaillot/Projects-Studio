/* =====================================================================
   WAL-visibility trace harness (Phase 151, STO-01).

   PERMANENT, env-gated, skipped-by-default diagnostic (D-04):
   `node --test test/wal-visibility-trace.test.mjs` with GSD_WAL_TRACE
   unset reports one skipped test and exits 0 — zero suite-time cost.
   With GSD_WAL_TRACE=1 it replays the Phase 147 held-upload interleaving
   (D-01) and measures WAL cross-process visibility with a strict
   measurement ordering (ROADMAP criterion 2):

     Step A  writer-side commit evidence FIRST — the server's own history
             API confirms the committed `skipped_overlap` row before any
             reader probe counts (H-A bound);
     Step B  rollback negative control — a writer-class connection inserts
             a marker row inside `begin immediate` and rolls back; the
             fresh reader must NOT see it (proves no dirty reads);
     Step C  fresh-reader child process (SEPARATE process) — opens a new
             DatabaseSync and reports the committed-row count immediately;
     Step D  held-reader child process (SEPARATE process, separate
             lifecycle) — pins a read snapshot BEFORE the sweep fires and
             re-reads while holding; reported in its own record fields,
             never in the fresh-visibility verdict (Pitfall 3 — held
             staleness is NORMAL WAL behavior, not the 147 defect);
     Step E  POST-HOC ONLY — after C and D complete, a diagnostic child
             runs `pragma main.wal_checkpoint(FULL)` and records the
             {busy, log, checkpointed} rows as terminal evidence. NO
             harness connection ever calls wal_checkpoint earlier
             (reader-side PASSIVE probes mutate checkpoint state —
             STACK.md pitfall / 147-BACKUP-EVIDENCE.md observation).

   Replay composition (D-01): the 8 elements of
   test/backup-scheduler.test.mjs:174-318 are copied verbatim in shape
   (held loopback S3 sink, 48 MiB incompressible blob, task-before-run,
   future-window clock, wall-clock-deadline hold wait, boot topology,
   teardown chain) with ONE deliberate deviation: where the shipped test
   reads history through the server's own API, this trace ALSO goes back
   to the raw cross-process read — the measurand 147 documented
   (test/backup-scheduler.test.mjs:274-283 comment).

   Refutation driver (D-02): N sequential runs (default 20, env-tunable
   via GSD_WAL_TRACE_RUNS) appending one JSONL record per run to the
   artifact path — crash-safe per-run persistence, never in-memory
   accumulation. Environment per run: node/sqlite versions, FS type,
   DB/-wal/-shm inode identity, journal modes, WAL size/mtime,
   resource snapshots (D-07 list; no syscall tracing).

   Variant knobs (D-03 shrink, rerunnable per D-04):
   - GSD_WAL_TRACE_RUNS       N-run budget (default 20)
   - GSD_WAL_TRACE_OUT        artifact path (default under the phase dir)
   - GSD_WAL_TRACE_HOLD_MS    extra wall-clock delay before the fresh
                              reader probe (held-window duration factor)
   - GSD_WAL_TRACE_HELD_MODE  'tx' (default: begin+read snapshot pin) or
                              'conn' (connection-hold, no open tx) for
                              the held reader
   - GSD_WAL_TRACE_BACKEND    'sqlite' (default) or 'pg' — engine
                              parameterization (D-12/D-13, Plan 04): the pg
                              branch carries the identical Step A-E discipline
                              against a disposable real PostgreSQL database.
                              The pg DSN reaches the server child and the
                              probe children ONLY as env secrets
                              (GSD_WAL_TRACE_PG_URL parent-side, forwarded as
                              WAL_TRACE_PG_DSN child-side) — never argv,
                              never script text, never committed artifacts
                              (D-25). Step E on pg records notApplicable with
                              no command — never SQL CHECKPOINT, never a fake
                              SQLite row.

   H-D concurrency invocation (the exact 147 full-suite concurrent-load
   shape, 147-BACKUP-EVIDENCE.md:34) — run as a SEPARATE invocation, the
   driver stays sequential inside one process (research OQ-2):
     GSD_WAL_TRACE=1 node --test --test-concurrency=2 \
       test/wal-visibility-trace.test.mjs test/group-mappings-api.test.mjs

   The 147 observation this harness traces (test/backup-scheduler.test.mjs:
   274-283): a committed `skipped_overlap` row was invisible to a
   cross-process withDb read inside the held-upload window until the
   server's next checkpoint — deterministic 5/5 with the hold during
   Phase 147. STACK.md's minimal two-process control did NOT reproduce
   (normal WAL semantics: fresh readers see committed frames without any
   checkpoint; held snapshots stay stale only while their own tx is open).
   Zero product change: db-adapter.mjs / server.js / test/helpers/server.mjs
   are read-only observation surfaces.
   ===================================================================== */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import url from 'node:url';
import { spawn, spawnSync } from 'node:child_process';
import { describe, it, test } from 'node:test';

import { ADMIN, login, signup, startServer, withDb } from './helpers/server.mjs';

/* D-04 gate — value-checked, not presence-checked (Pitfall 5). */
const walMaybe = process.env.GSD_WAL_TRACE === '1' ? test : test.skip;

const ROOT = path.resolve(path.dirname(url.fileURLToPath(import.meta.url)), '..');
const BACKUP_TOKEN = 'wal-trace-token';
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

const ARTIFACT = process.env.GSD_WAL_TRACE_OUT || path.join(ROOT, '.planning/phases/151-wal-visibility-reproduction-or-refutation/wal-trace-runs.jsonl');
const N = Number(process.env.GSD_WAL_TRACE_RUNS || 20); // D-02 discretion: default 20 = the ≥20 bar
const EXTRA_HOLD_MS = Number(process.env.GSD_WAL_TRACE_HOLD_MS || 0);
const HELD_MODE = process.env.GSD_WAL_TRACE_HELD_MODE === 'conn' ? 'conn' : 'tx';

/* D-12/D-13 (Plan 04): engine parameterization — one harness, two backends.
   The branch is selected INSIDE runOnce (the JSONL driver stays
   engine-agnostic); the unset default keeps SQLite Step A-E behavior
   byte-identical to the pin. DSN hygiene (D-25): the DSN is read from env
   here and forwarded ONLY as a child env secret — never argv, never script
   text, never committed artifacts. */
const BACKEND = process.env.GSD_WAL_TRACE_BACKEND === 'pg' ? 'pg' : 'sqlite';
const PG_DSN = process.env.GSD_WAL_TRACE_PG_URL || '';
const PG_DSN_ENV_NAME = 'WAL_TRACE_PG_DSN';

/* ---------- replay-half helpers (copied in shape from test/backup-scheduler.test.mjs) ---------- */

async function makeBackupOp(server, email, { resolveUserId = null, grantBackupOperator = null } = {}) {
  const joined = await signup(server.base, { name: 'WAL Trace Op', email });
  assert.equal(joined.status, 201, `signup ${email}: ${JSON.stringify(joined.data)}`);
  const operator = (await login(server.base, ADMIN.email, ADMIN.password)).client;
  /* Backend-parameterized identity lookup: SQLite keeps the raw withDb
     fixture; pg resolves through the parent admin client (Plan 04 — the
     SQLite path is unchanged). */
  const userId = resolveUserId ? await resolveUserId(email) : withDb(server.dbPath, db => db.prepare('select id from users where email = ?').get(email).id);
  const grant = grantBackupOperator
    ? { status: 200, fixture: await grantBackupOperator(userId) }
    : await operator.post('/api/auth/operator/instance-roles', { userId, role: 'backup_operator' });
  assert.equal(grant.status, 200, `grant: ${JSON.stringify(grant.data)}`);
  return (await login(server.base, email, 'password-1234')).client;
}

/* Drive the sweep through the test-only internal route with an injectable clock. */
const schedulerPass = (srv, nowMs) =>
  fetch(`${srv.base}/api/internal/backup-scheduler-pass`, {
    method: 'POST',
    headers: { 'x-backup-token': BACKUP_TOKEN, 'content-type': 'application/json' },
    body: JSON.stringify({ now: new Date(nowMs).toISOString() }),
  }).then(async r => {
    assert.equal(r.status, 200, `scheduler pass: ${r.status}`);
    return r.json();
  });

async function waitRunFinished(srv, op, timeoutMs = 60_000) {
  const deadline = Date.now() + timeoutMs;
  for (;;) {
    const cur = await op.get('/api/backup/runs/current');
    assert.equal(cur.status, 200, `current: ${JSON.stringify(cur.data)}`);
    const stage = cur.data.stage;
    if (stage === 'done' || stage === 'failed' || stage === 'idle') return cur.data;
    if (Date.now() > deadline) throw new Error(`run never finished (stage=${stage})`);
    await sleep(100);
  }
}

/* ---------- child-probe scripts (two-process contract, db-adapter.test.mjs:509-529 pattern) ---------- */

function freshReaderScript(dbPath) {
  return `import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import os from 'node:os';
const db = new DatabaseSync(${JSON.stringify(dbPath)});
db.exec('pragma busy_timeout = 5000');
const mode = db.prepare('pragma journal_mode').get();
const dv = db.prepare('pragma data_version').get(); /* A1: drop-if-unreliable — WAL size/mtime remain */
const count = db.prepare("select count(*) as n from backup_runs where status = 'skipped_overlap'").get();
const marker = db.prepare("select count(*) as n from backup_runs where id = 'wal-trace-marker'").get();
const sv = db.prepare('select sqlite_version() as v').get();
const st = p => { try { const s = fs.statSync(p); return { ino: s.ino, dev: s.dev, size: s.size, mtimeMs: s.mtimeMs }; } catch { return null; } };
let fsInfo = null;
try { const sfs = fs.statfsSync(${JSON.stringify(dbPath)}); fsInfo = { type: sfs.type, bsize: sfs.bsize, freeBytes: sfs.bavail * sfs.bsize }; } catch {}
process.stdout.write(JSON.stringify({
  count: count.n, markerCount: marker.n,
  journal_mode: mode.journal_mode ?? mode, data_version: dv.data_version, sqlite: sv.v,
  files: { db: st(${JSON.stringify(dbPath)}), wal: st(${JSON.stringify(dbPath + '-wal')}), shm: st(${JSON.stringify(dbPath + '-shm')}) },
  fs: fsInfo, ru: process.resourceUsage(), freemem: os.freemem(),
}));
db.close();`;
}

function heldReaderScript(dbPath, mode) {
  /* Lifecycle: open → baseline read → (tx mode: begin + one read pins the
     snapshot) → print READY → wait for "go" on stdin → re-read while
     holding → (tx mode: commit) → final read → print FINAL json.
     Separate process, separate lifecycle from the fresh reader (Pitfall 3). */
  const pinPart =
    mode === 'tx'
      ? `db.exec('begin');
const pinned = db.prepare("select count(*) as n from backup_runs where status = 'skipped_overlap'").get().n;
process.stdout.write('READY ' + JSON.stringify({ baseline, pinned }) + '\\n');`
      : `process.stdout.write('READY ' + JSON.stringify({ baseline }) + '\\n');`;
  const endTxPart = mode === 'tx' ? `db.exec('commit');` : `/* connection-hold: no open tx to end */`;
  return `import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import os from 'node:os';
const db = new DatabaseSync(${JSON.stringify(dbPath)});
db.exec('pragma busy_timeout = 5000');
const mode2 = db.prepare('pragma journal_mode').get();
const dv = db.prepare('pragma data_version').get();
const baseline = db.prepare("select count(*) as n from backup_runs where status = 'skipped_overlap'").get().n;
${pinPart}
await new Promise(resolve => {
  let buf = '';
  process.stdin.on('data', c => {
    buf += c;
    if (buf.includes('go')) resolve();
  });
});
const heldReRead = db.prepare("select count(*) as n from backup_runs where status = 'skipped_overlap'").get().n;
const dv2 = db.prepare('pragma data_version').get();
${endTxPart}
const afterTxEnd = db.prepare("select count(*) as n from backup_runs where status = 'skipped_overlap'").get().n;
const st = p => { try { const s = fs.statSync(p); return { ino: s.ino, dev: s.dev, size: s.size, mtimeMs: s.mtimeMs }; } catch { return null; } };
process.stdout.write('FINAL ' + JSON.stringify({
  baseline, heldReRead, afterTxEnd, heldMode: ${JSON.stringify(mode)},
  journal_mode: mode2.journal_mode ?? mode2, data_version: dv.data_version, data_version_after: dv2.data_version,
  files: { db: st(${JSON.stringify(dbPath)}), wal: st(${JSON.stringify(dbPath + '-wal')}), shm: st(${JSON.stringify(dbPath + '-shm')}) },
  ru: process.resourceUsage(), freemem: os.freemem(),
}) + '\\n');
db.close();`;
}

function checkpointProbeScript(dbPath) {
  /* Step E — TERMINAL evidence only. A diagnostic child opens with the
     adapter's pragma discipline and records the FULL checkpoint result
     rows {busy, log, checkpointed}. Never executed before the
     comparisons complete (ROADMAP criterion 2). */
  return `import { DatabaseSync } from 'node:sqlite';
const db = new DatabaseSync(${JSON.stringify(dbPath)});
db.exec('pragma busy_timeout = 5000');
const mode = db.prepare('pragma journal_mode').get();
const rows = db.prepare('pragma main.wal_checkpoint(FULL)').get();
process.stdout.write(JSON.stringify({ busy: rows.busy, log: rows.log, checkpointed: rows.checkpointed, journal_mode: mode.journal_mode ?? mode }));
db.close();`;
}

function writeChild(dir, name, content) {
  const p = path.join(dir, name);
  fs.writeFileSync(p, content);
  return p;
}

/* ---------- pg-backend branch (D-12/D-13, Plan 04) ----------
   Same Step A-E discipline, engine-parameterized: SQLite-specific raw
   fixture helpers (withDb / DatabaseSync child scripts / SQLite marker SQL
   / checkpoint pragma) are replaced ONLY here. Children resolve the bare
   `pg` module anchored in the repository (createRequire(ROOT + '/')) —
   their script files live in temp dirs, so upward node_modules resolution
   would otherwise miss the repo dependency. Distinct backend PIDs
   (select pg_backend_pid()) are recorded per reader role; engine
   identifiers in evidence are redacted (version strings only — never the
   DSN, D-25). */

/* Shared child preamble: repo-anchored `pg` resolution + int8 epoch-ms
   coercion mirror (db-adapter.mjs Pitfall 1 / helpers/server.mjs withPg). */
function pgChildPreamble() {
  return `import { createRequire } from 'node:module';
import os from 'node:os';
const require = createRequire(${JSON.stringify(ROOT + '/')});
const { Client, types } = require('pg');
types.setTypeParser(20, v => (v === null || v === undefined ? v : Number(v)));
const client = new Client({ connectionString: process.env.${PG_DSN_ENV_NAME} });
await client.connect();`;
}

function pgFreshReaderScript() {
  /* Step C on pg — fresh reader in a SEPARATE process: a new independent
     pg Client (default Read Committed, autocommit) reads the committed-row
     count immediately, plus the rollback-control marker count and its own
     distinct backend PID (identity bar, D-25). */
  return `${pgChildPreamble()}
const count = (await client.query("select count(*)::int as n from backup_runs where status = 'skipped_overlap'")).rows[0].n;
const marker = (await client.query("select count(*)::int as n from backup_runs where id = 'wal-trace-marker'")).rows[0].n;
const backendPid = (await client.query('select pg_backend_pid() as p')).rows[0].p;
const serverVersion = (await client.query("select current_setting('server_version') as v")).rows[0].v;
process.stdout.write(JSON.stringify({ count, markerCount: marker, backendPid, serverVersion, ru: process.resourceUsage(), freemem: os.freemem() }));
await client.end();`;
}

function pgHeldReaderScript(mode) {
  /* Step D on pg — held reader in a SEPARATE process, separate lifecycle.
     Lifecycle: connect → baseline read → (tx mode: BEGIN ISOLATION LEVEL
     REPEATABLE READ READ ONLY + one SELECT pins the snapshot BEFORE READY;
     default Read Committed would refresh between statements) → READY →
     wait "go" on stdin → re-read while holding → (tx mode: COMMIT) → final
     read → FINAL json. The held backend PID stays constant through the
     end/read (research held-PID rule). Results land in their own record
     fields, never in the fresh-visibility verdict (Pitfall 3). */
  const pinPart =
    mode === 'tx'
      ? `await client.query('begin isolation level repeatable read read only');
const pinned = (await client.query("select count(*)::int as n from backup_runs where status = 'skipped_overlap'")).rows[0].n;
process.stdout.write('READY ' + JSON.stringify({ baseline, pinned, backendPid }) + '\\n');`
      : `process.stdout.write('READY ' + JSON.stringify({ baseline, backendPid }) + '\\n');`;
  const endTxPart = mode === 'tx' ? `await client.query('commit');` : `/* connection-hold: no open tx to end */`;
  return `${pgChildPreamble()}
const backendPid = (await client.query('select pg_backend_pid() as p')).rows[0].p;
const serverVersion = (await client.query("select current_setting('server_version') as v")).rows[0].v;
const baseline = (await client.query("select count(*)::int as n from backup_runs where status = 'skipped_overlap'")).rows[0].n;
${pinPart}
await new Promise(resolve => {
  let buf = '';
  process.stdin.on('data', c => {
    buf += c;
    if (buf.includes('go')) resolve();
  });
});
const heldReRead = (await client.query("select count(*)::int as n from backup_runs where status = 'skipped_overlap'")).rows[0].n;
${endTxPart}
const afterTxEnd = (await client.query("select count(*)::int as n from backup_runs where status = 'skipped_overlap'")).rows[0].n;
process.stdout.write('FINAL ' + JSON.stringify({
  baseline, heldReRead, afterTxEnd, heldMode: ${JSON.stringify(mode)}, backendPid, serverVersion,
  ru: process.resourceUsage(), freemem: os.freemem(),
}) + '\\n');
await client.end();`;
}

/* Parent-side pg admin client (pg branch only): withDb-equivalent raw
   queries and the Step B writer-class control connection. open → fn →
   always-end discipline (withPg pattern, helpers/server.mjs:225-239). */
async function pgParentClient() {
  const { Client, types } = await import('pg');
  types.setTypeParser(20, v => (v === null || v === undefined ? v : Number(v)));
  const client = new Client({ connectionString: PG_DSN });
  await client.connect();
  return client;
}

/* ---------- verdict/identity classification (Plan 04 Task 2, D-13/D-25) ----------
   Factored OUT of the runOnce verdict site for unit testing. The sealed-bar
   operands and the ternary shape are byte-identical to the runOnce verdict —
   parameterized by backend, NEVER by behavior: classifyTraceOutcome does not
   branch on backend at all (parity by construction, proven by Task 2 tests). */

/* The sealed bar verbatim — outcome operands only. backend is accepted and
   deliberately unused: the same operands MUST classify identically on both
   engines (D-13). */
function classifyTraceOutcome({ writerApiConfirmedRow, rollbackControlClean, freshReaderSawCommittedRow }, _backend) {
  return writerApiConfirmedRow && rollbackControlClean && !freshReaderSawCommittedRow ? 'reproduced' : 'normal';
}

/* D-25 identity-complete strict bar per backend: pg rows need the engine
   version AND distinct backend PIDs for every reader role; sqlite rows need
   the database path identity with file stat identity. */
function isTraceIdentityComplete(record, backend) {
  if (backend === 'pg') {
    const id = record.pgIdentity ?? {};
    return [id.serverVersion, id.stepBBackendPid, id.freshReaderBackendPid, id.heldReaderBackendPid].every(v => v !== undefined && v !== null && v !== '');
  }
  return Boolean(record.dbPath && record.freshReader?.files?.db);
}

/* Full record classification: identity-incomplete => 'invalid', never
   accepted (D-25); otherwise the sealed-bar outcome. */
function classifyTraceRecord(record, backend) {
  if (!isTraceIdentityComplete(record, backend)) return 'invalid';
  return classifyTraceOutcome(record, backend);
}

/* The pg facet contracts the harness encodes (Plan 04 Task 2, D-13): held
   snapshot pinned pre-READY with count sequence 0 -> 0 -> 1; rollback facet
   clean only with fresh reader marker count 0 after the SPECIFIC
   writer-own-read sentinel (never "any error"). */
function pgFacetExpectations() {
  return {
    held: { mode: 'tx', pinBeforeReady: true, sequence: [0, 0, 1] },
    rollback: { freshReaderMarkerCount: 0, rollbackSentinel: 'writer-own-read-count-1-before-explicit-rollback' },
  };
}

/* Validate a pg record's held/rollback facets against the encoded
   expectations. Returns { heldSnapshot, rollback } booleans — per-facet
   separate verdicts (SC2), never folded into the fresh-visibility bar. */
function validatePgFacets(record, expectations = pgFacetExpectations()) {
  const held = record.heldReader ?? {};
  const ctrl = record.rollbackControl ?? {};
  const fresh = record.freshReader ?? {};
  const heldSnapshot =
    held.heldMode === expectations.held.mode &&
    held.baseline === expectations.held.sequence[0] &&
    held.heldReRead === expectations.held.sequence[1] &&
    held.afterTxEnd === expectations.held.sequence[2];
  const rollback =
    ctrl.writerInserted === true &&
    ctrl.ownReadBeforeRollback === 1 &&
    ctrl.rollbackSentinel === expectations.rollback.rollbackSentinel &&
    fresh.markerCount === expectations.rollback.freshReaderMarkerCount;
  return { heldSnapshot, rollback };
}

/* ---------- one full trace run (the tracer slice, replayed N times) ---------- */

async function runOnce(run) {
  const t0 = Date.now();
  const timings = {};
  const runDir = fs.mkdtempSync(path.join(os.tmpdir(), 'wal-trace-run-'));
  const childDir = fs.mkdtempSync(path.join(os.tmpdir(), 'wal-trace-child-'));
  const record = {
    run,
    ts: new Date().toISOString(),
    node: process.version,
    GSD_WAL_TRACE_HOLD_MS: EXTRA_HOLD_MS,
    heldMode: HELD_MODE,
  };
  let releaseUpload;
  const uploadHeld = new Promise(resolve => {
    releaseUpload = () => resolve();
  });
  const blobs = new Map();

  /* Element 1 — held loopback S3 sink (backup-scheduler.test.mjs:179-218). */
  const sink = http.createServer((req, res) => {
    if (req.method === 'PUT') {
      const chunks = [];
      req.on('data', c => chunks.push(c));
      req.on('end', () => {
        blobs.set(req.url, Buffer.concat(chunks));
        uploadHeld.then(() => {
          res.setHeader('etag', '"held-upload"');
          res.statusCode = 200;
          res.end();
        });
      });
      return;
    }
    if (req.method === 'GET') {
      const body = blobs.get(req.url);
      if (body === undefined) {
        res.statusCode = 404;
        res.end();
        return;
      }
      res.setHeader('content-length', String(body.length));
      res.end(body);
      return;
    }
    req.resume();
    res.statusCode = 200;
    res.end();
  });
  await new Promise(resolve => sink.listen(0, '127.0.0.1', resolve));
  const sinkPort = sink.address().port;

  let server = null;
  let heldChild = null;
  let pgClient = null; // parent admin client (pg branch only)
  const pgClients = []; // every parent-side pg client — all ended in finally (T-161-13)
  try {
    /* D-25 pg precondition: the DSN arrives as env secret only. */
    if (BACKEND === 'pg') {
      if (!PG_DSN) throw new Error('GSD_WAL_TRACE_BACKEND=pg requires GSD_WAL_TRACE_PG_URL (DSN via child env secret only — D-25)');
      pgClient = await pgParentClient();
      pgClients.push(pgClient);
    }

    /* Element 6 — boot topology (backup-scheduler.test.mjs:221-230). On pg
       the server routes through the adapter's postgres branch (DB_URL as
       child env secret — never argv, D-25). */
    timings.bootStart = Date.now() - t0;
    server = await startServer({
      dataDir: path.join(runDir, 'data'),
      env: {
        BACKUP_TEST_TOKEN: BACKUP_TOKEN,
        S3_BUCKET: 'wal-trace-bucket',
        S3_ACCESS_KEY_ID: 'wal-trace-key',
        S3_SECRET_KEY: 'wal-trace-secret',
        S3_ENDPOINT: `http://127.0.0.1:${sinkPort}`,
        S3_PATH_STYLE: 'true',
        ...(BACKEND === 'pg' ? { DB_URL: PG_DSN } : {}),
      },
    });
    const dbPath = server.dbPath;
    record.backend = BACKEND;
    if (BACKEND === 'sqlite') record.dbPath = dbPath;
    else record.dbTarget = 'redacted: disposable pg database (DSN via child env secret only, D-25)';

    const op = await makeBackupOp(server, `op-wal-trace-${run}@test.local`, {
      resolveUserId:
        BACKEND === 'pg'
          ? async mail => {
              const r = await pgClient.query('select id from users where email = $1', [mail]);
              return r.rows[0].id;
            }
          : null,
      grantBackupOperator:
        BACKEND === 'pg'
          ? async targetUserId => {
              /* pg fixture-only grant: the instance-roles grant API writes
                 epoch-ms into the int4 granted_at column (server.js:865
                 schema) and fails 22003 on pg — a PRE-EXISTING pg product
                 bug outside the D-27 allowlist (server.js untouchable), so
                 the pg branch inserts the role row directly (fixture setup
                 in the disposable database only). Disclosed per-run in
                 record.pgFixtureDeviations; never scored as proof credit. */
              const opId = (await pgClient.query('select id from users where email = $1', [ADMIN.email])).rows[0].id;
              const roleId = `wal-trace-role-${run}`;
              await pgClient.query('insert into instance_roles (id, user_id, role, granted_by, granted_at) values ($1, $2, $3, $4, $5)', [
                roleId,
                targetUserId,
                'backup_operator',
                opId,
                0,
              ]);
              record.pgFixtureDeviations = [
                'backup_operator granted via direct fixture insert — instance-roles grant API fails 22003 on pg (epoch-ms into int4 granted_at, server.js:865); server.js outside D-27 allowlist, pre-existing pg product bug',
              ];
              return { roleId };
            }
          : null,
    });

    /* Element 3 — task created BEFORE the manual run (236-238). */
    const created = await op.post('/api/backup/tasks', { name: 'WAL Trace Overlapped', scope: { kind: 'instance' }, cron: '0 3 * * *' });
    assert.equal(created.status, 200, `create: ${JSON.stringify(created.data)}`);
    const id = created.data.task.id;
    record.taskId = id;

    /* Element 2 — 48 MiB incompressible blob (242). */
    fs.writeFileSync(path.join(server.dataDir, 'blob.bin'), (await import('node:crypto')).randomBytes(48 * 1024 * 1024));

    const started = await op.post('/api/backup/runs', { scope: { kind: 'instance' } });
    assert.equal(started.status, 200, `run now: ${JSON.stringify(started.data)}`);

    /* Element 5 — wall-clock-deadline hold wait (250-261). Never a bare sleep. */
    let held = false;
    let lastStage = null;
    const heldDeadline = Date.now() + 60_000;
    while (!held && Date.now() <= heldDeadline) {
      const cur = await op.get('/api/backup/runs/current');
      lastStage = cur.data.stage;
      if (lastStage === 'uploading') held = true;
      else if (lastStage === 'done' || lastStage === 'failed') break;
      else await sleep(25);
    }
    if (!held) throw new Error(`manual run never reached the held upload stage within 60s (stage=${lastStage})`);
    timings.heldAt = Date.now() - t0;

    /* Held-reader child FIRST — pins its snapshot BEFORE the sweep fires
       (Plan 01 Step D lifecycle note). Spawned async; signals readiness
       with a READY line; completes only after the parent sends "go". */
    heldChild = spawn(
      process.execPath,
      [
        writeChild(
          childDir,
          BACKEND === 'pg' ? 'pg-held-reader.mjs' : 'held-reader.mjs',
          BACKEND === 'pg' ? pgHeldReaderScript(HELD_MODE) : heldReaderScript(dbPath, HELD_MODE),
        ),
      ],
      {
        cwd: ROOT,
        env: BACKEND === 'pg' ? { ...process.env, [PG_DSN_ENV_NAME]: PG_DSN } : { ...process.env },
        stdio: ['pipe', 'pipe', 'pipe'],
      },
    );
    let heldOut = '';
    let heldErr = '';
    heldChild.stdout.on('data', c => (heldOut += c));
    heldChild.stderr.on('data', c => (heldErr += c));
    const readyDeadline = Date.now() + 20_000;
    while (!heldOut.includes('READY') && Date.now() < readyDeadline && heldChild.exitCode === null) await sleep(25);
    if (!heldOut.includes('READY')) throw new Error(`held reader never became READY (exit=${heldChild.exitCode}): ${heldErr || heldOut}`);

    /* Element 4 — future-window clock (263-271). */
    const nowMs = Date.now() + 5 * 60_000;
    if (BACKEND === 'pg') await pgClient.query('update backup_tasks set next_run_at = $1 where id = $2', [Date.now() + 30_000, id]);
    else withDb(server.dbPath, db => db.prepare('update backup_tasks set next_run_at = ? where id = ?').run(Date.now() + 30_000, id));

    const pass = await schedulerPass(server, nowMs);
    assert.equal(pass.fired, 1, `the injected pass fired exactly the one due task (got ${pass.fired})`);
    timings.sweptAt = Date.now() - t0;

    /* Step A — writer-side commit evidence FIRST (H-A bound). Poll the
       server's OWN history API until the committed skipped_overlap row is
       returned. Failure here aborts the run as a non-visibility failure. */
    let writerConfirmed = 0;
    /* WR-02 (phase 179): the task is instance-scope, so the legacy history
       read now rides an INSTANCE-ADMIN client — a plain backup_operator no
       longer sees instance-tier run rows (the route's download-gate parity;
       parity itself is pinned in test/backup-routes.test.mjs). The
       self-visibility property under test (read-your-writes through the
       server's own API surface) is preserved: same server, same connection
       pool that wrote the row. */
    const writerReader = (await login(server.base, ADMIN.email, ADMIN.password)).client;
    const apiDeadline = Date.now() + 20_000;
    while (Date.now() <= apiDeadline) {
      const history = await writerReader.get(`/api/backup/runs?taskId=${id}`);
      assert.equal(history.status, 200, `history: ${JSON.stringify(history.data)}`);
      const rows = history.data.runs || [];
      writerConfirmed = rows.filter(r => r.status === 'skipped_overlap').length;
      if (writerConfirmed > 0) break;
      await sleep(25);
    }
    record.writerApiConfirmedRow = writerConfirmed > 0;
    record.writerApiConfirmedCount = writerConfirmed;
    if (!record.writerApiConfirmedRow) {
      record.outcome = 'writer-unconfirmed';
      timings.abortedAt = Date.now() - t0;
      record.timings = timings;
      fs.appendFileSync(ARTIFACT, JSON.stringify(record) + '\n');
      throw new Error('writer did not confirm the committed row via its own history API within 20s — non-visibility failure, run aborted');
    }
    timings.writerConfirmedAt = Date.now() - t0;

    /* Step B — rollback negative control via a writer-class connection.
       pg (Plan 04): a dedicated writer-role Client opens a tx, inserts the
       marker, verifies the transaction-local read-your-writes sentinel
       (writer own-read count 1 inside the tx), then rolls back EXPLICITLY —
       the sentinel is that specific own-read count, never "any error".
       The legacy raw SQLite control is preserved unchanged. */
    if (BACKEND === 'pg') {
      const ctrl = await pgParentClient();
      pgClients.push(ctrl);
      record.stepBBackendPid = (await ctrl.query('select pg_backend_pid() as p')).rows[0].p;
      try {
        await ctrl.query('begin');
        await ctrl.query(
          "insert into backup_runs (id, task_id, trigger, status, started_at, created_at) values ('wal-trace-marker', null, 'manual', 'running', $1, $1)",
          [Date.now()],
        );
        const ownRead = (await ctrl.query("select count(*)::int as n from backup_runs where id = 'wal-trace-marker'")).rows[0].n;
        if (ownRead !== 1) throw new Error(`pg rollback control sentinel unmet: writer own-read inside tx expected 1, got ${ownRead}`);
        await ctrl.query('rollback');
        record.rollbackControl = { writerInserted: true, ownReadBeforeRollback: ownRead, rollbackSentinel: 'writer-own-read-count-1-before-explicit-rollback' };
      } catch (err) {
        await ctrl.query('rollback').catch(() => {}); // never leak an open tx (T-161-13)
        throw err;
      } finally {
        await ctrl.end();
        pgClients.splice(pgClients.indexOf(ctrl), 1);
      }
    } else {
      const ctrl = new (await import('node:sqlite')).DatabaseSync(dbPath);
      try {
        ctrl.exec('pragma busy_timeout = 5000');
        ctrl.exec('begin immediate');
        ctrl
          .prepare(
            "insert into backup_runs (id, task_id, trigger, status, started_at, created_at) values ('wal-trace-marker', null, 'manual', 'running', ?, ?)",
          )
          .run(Date.now(), Date.now());
        ctrl.exec('rollback');
        record.rollbackControl = { writerInserted: true };
      } finally {
        ctrl.close();
      }
    }

    /* D-03 held-window-duration knob: optional extra delay before the
       fresh probe (0 by default — the faithful-replay shape). */
    if (EXTRA_HOLD_MS > 0) await sleep(EXTRA_HOLD_MS);

    /* Step C — fresh-reader child process (spawnSync, Pattern 2). pg:
       separate spawned process, repo-anchored pg resolution, DSN via child
       env secret only (D-25). */
    const freshRes = spawnSync(
      process.execPath,
      [
        writeChild(
          childDir,
          BACKEND === 'pg' ? 'pg-fresh-reader.mjs' : 'fresh-reader.mjs',
          BACKEND === 'pg' ? pgFreshReaderScript() : freshReaderScript(dbPath),
        ),
      ],
      {
        cwd: ROOT,
        env: BACKEND === 'pg' ? { ...process.env, [PG_DSN_ENV_NAME]: PG_DSN } : { ...process.env },
        encoding: 'utf8',
        timeout: 20000,
      },
    );
    if (freshRes.status !== 0 || !freshRes.stdout) throw new Error(`fresh reader failed (status=${freshRes.status}): ${freshRes.stderr}`);
    record.freshReader = JSON.parse(freshRes.stdout);
    timings.freshProbedAt = Date.now() - t0;
    record.freshReaderSawCommittedRow = record.freshReader.count >= writerConfirmed;

    /* Step D — held-reader completion (separate process, separate fields). */
    heldChild.stdin.write('go\n');
    heldChild.stdin.end();
    const heldDoneDeadline = Date.now() + 30_000;
    while (!heldOut.includes('FINAL') && Date.now() < heldDoneDeadline && heldChild.exitCode === null) await sleep(25);
    const finalLine = heldOut.split('\n').find(l => l.startsWith('FINAL'));
    if (!finalLine) throw new Error(`held reader never produced its FINAL line (exit=${heldChild.exitCode}): ${heldErr || heldOut}`);
    record.heldReader = JSON.parse(finalLine.slice('FINAL '.length));
    timings.heldProbedAt = Date.now() - t0;

    /* Release the held upload — the manual run completes (300-302). */
    releaseUpload();
    await waitRunFinished(server, op);

    /* Step E — POST-HOC checkpoint probe (TERMINAL evidence only). pg:
       records notApplicable with NO command — never SQL CHECKPOINT, never
       a fake SQLite row (D-12 Step E rule; sqliteOnly pattern, db-adapter
       capability gate). */
    if (BACKEND === 'pg') {
      record.postHocCheckpoint = { notApplicable: true, engine: 'pg' };
    } else {
      const cpRes = spawnSync(process.execPath, [writeChild(childDir, 'checkpoint-probe.mjs', checkpointProbeScript(dbPath))], {
        cwd: ROOT,
        env: { ...process.env },
        encoding: 'utf8',
        timeout: 20000,
      });
      if (cpRes.status !== 0 || !cpRes.stdout) throw new Error(`checkpoint probe failed (status=${cpRes.status}): ${cpRes.stderr}`);
      record.postHocCheckpoint = JSON.parse(cpRes.stdout);
    }

    /* Outcome: REPRODUCED iff the fresh cross-process reader misses the
       writer-API-confirmed committed row, with the rollback control clean.
       Held-reader fields NEVER enter this verdict (Pitfall 3). */
    record.rollbackControl.freshReaderCount = record.freshReader.markerCount;
    record.rollbackControlClean = record.freshReader.markerCount === 0;
    record.outcome = classifyTraceOutcome(record, BACKEND);

    /* pg identity + per-facet verdicts (D-13: four SEPARATE facet verdicts
       per engine; D-25 identity-complete strict bar). Held-snapshot fields
       never enter the fresh-visibility verdict above (Pitfall 3). */
    if (BACKEND === 'pg') {
      record.pgIdentity = {
        serverVersion: record.freshReader.serverVersion,
        stepBBackendPid: record.stepBBackendPid,
        freshReaderBackendPid: record.freshReader.backendPid,
        heldReaderBackendPid: record.heldReader.backendPid,
      };
      const facets = validatePgFacets(record);
      record.pgFacetVerdicts = {
        transactionLocalReadYourWrites:
          record.rollbackControl.writerInserted === true && record.rollbackControl.ownReadBeforeRollback === 1 ? 'confirmed' : 'unconfirmed',
        freshVisibility: record.freshReaderSawCommittedRow ? 'visible' : 'stale',
        heldSnapshot: facets.heldSnapshot ? 'pinned' : 'drifted',
        rollback: facets.rollback ? 'clean' : 'dirty',
      };
    }
    record.timings = { ...timings, totalMs: Date.now() - t0 };
    return record;
  } finally {
    releaseUpload?.(); // never leak a held socket into teardown (313-318)
    /* pg teardown discipline (T-161-13): end every parent-side client —
       never leak a held tx. */
    while (pgClients.length) {
      const c = pgClients.pop();
      try {
        await c.end();
      } catch {
        /* already ended */
      }
    }
    await server?.stop();
    sink.closeAllConnections?.();
    await new Promise(resolve => sink.close(resolve));
    if (heldChild && heldChild.exitCode === null) {
      heldChild.kill('SIGKILL');
    }
    /* Per-run temp cleanup: the run dir (fresh DB per run — runs are
       independent) and the child-script temp dirs. */
    fs.rmSync(runDir, { recursive: true, force: true });
    fs.rmSync(childDir, { recursive: true, force: true });
  }
}

/* ---------- verdict-parity unit tests (Plan 04 Task 2, D-13/D-15/D-25) ----------
   Plain describe block: runs WITHOUT opt-ins, performs NO I/O, always active.
   These tests pin the verdict/operand-classification logic BEFORE any proof
   slot runs: the sealed-bar operands (writerApiConfirmedRow /
   rollbackControlClean / freshReaderSawCommittedRow — byte-identical to the
   runOnce verdict site) classify identically for BOTH backends
   (parameterized by backend, never by behavior), the pg held/rollback facet
   contracts are fixed (snapshot pinned pre-READY: 0 -> 0 -> 1; rollback:
   fresh reader count 0 after a specific sentinel), and identity-incomplete
   records classify invalid, not accepted (D-25). */

describe('WAL trace verdict parity (Plan 04 Task 2, D-13)', () => {
  const BACKENDS = ['sqlite', 'pg'];

  it('Test 1: writer-confirmed row + clean controls + fresh reader MISSING the row classifies reproduced on BOTH backends (sealed bar: !saw => reproduced)', () => {
    for (const backend of BACKENDS) {
      assert.equal(
        classifyTraceOutcome({ writerApiConfirmedRow: true, rollbackControlClean: true, freshReaderSawCommittedRow: false }, backend),
        'reproduced',
        `backend=${backend}`,
      );
    }
  });

  it('Test 2: fresh reader SEEING the committed row with the same controls classifies normal on BOTH backends (sealed bar)', () => {
    for (const backend of BACKENDS) {
      assert.equal(
        classifyTraceOutcome({ writerApiConfirmedRow: true, rollbackControlClean: true, freshReaderSawCommittedRow: true }, backend),
        'normal',
        `backend=${backend}`,
      );
    }
  });

  it('Test 3: writerApiConfirmedRow=false or rollbackControlClean=false never yields reproduced on EITHER backend', () => {
    for (const backend of BACKENDS) {
      assert.equal(classifyTraceOutcome({ writerApiConfirmedRow: false, rollbackControlClean: true, freshReaderSawCommittedRow: false }, backend), 'normal');
      assert.equal(classifyTraceOutcome({ writerApiConfirmedRow: false, rollbackControlClean: false, freshReaderSawCommittedRow: false }, backend), 'normal');
      assert.equal(classifyTraceOutcome({ writerApiConfirmedRow: true, rollbackControlClean: false, freshReaderSawCommittedRow: false }, backend), 'normal');
      assert.equal(classifyTraceOutcome({ writerApiConfirmedRow: true, rollbackControlClean: false, freshReaderSawCommittedRow: true }, backend), 'normal');
    }
  });

  it('Test 4: pg held facet expects 0 -> 0 -> 1 with the snapshot pinned pre-READY; pg rollback facet expects fresh reader count 0 after the specific sentinel', () => {
    const exp = pgFacetExpectations();
    assert.deepEqual(exp.held, { mode: 'tx', pinBeforeReady: true, sequence: [0, 0, 1] });
    assert.equal(exp.rollback.freshReaderMarkerCount, 0);
    assert.equal(exp.rollback.rollbackSentinel, 'writer-own-read-count-1-before-explicit-rollback');
    /* Compliant pg record validates true on both facets. */
    const good = {
      heldReader: { heldMode: 'tx', baseline: 0, heldReRead: 0, afterTxEnd: 1 },
      rollbackControl: { writerInserted: true, ownReadBeforeRollback: 1, rollbackSentinel: 'writer-own-read-count-1-before-explicit-rollback' },
      freshReader: { markerCount: 0 },
    };
    assert.deepEqual(validatePgFacets(good, exp), { heldSnapshot: true, rollback: true });
    /* A drifted held sequence (snapshot NOT pinned pre-READY) fails the facet. */
    assert.deepEqual(validatePgFacets({ ...good, heldReader: { heldMode: 'tx', baseline: 0, heldReRead: 1, afterTxEnd: 1 } }, exp).heldSnapshot, false);
    /* Any-error rollback (no specific sentinel) fails the rollback facet. */
    assert.deepEqual(validatePgFacets({ ...good, rollbackControl: { writerInserted: true } }, exp).rollback, false);
    /* Dirty fresh reader fails the rollback facet. */
    assert.deepEqual(validatePgFacets({ ...good, freshReader: { markerCount: 1 } }, exp).rollback, false);
  });

  it('Test 5: identity-incomplete records (missing backendPid or engine version) classify invalid, not accepted (D-25)', () => {
    const complete = {
      pgIdentity: { serverVersion: '17.11', stepBBackendPid: 91, freshReaderBackendPid: 92, heldReaderBackendPid: 90 },
      freshReader: { files: { db: { ino: 1, dev: 2 } } },
      dbPath: '/tmp/x/projects.db',
    };
    assert.equal(classifyTraceRecord(complete, 'pg'), 'normal');
    assert.equal(classifyTraceRecord(complete, 'sqlite'), 'normal');
    for (const missing of ['serverVersion', 'stepBBackendPid', 'freshReaderBackendPid', 'heldReaderBackendPid']) {
      const broken = { pgIdentity: { ...complete.pgIdentity, [missing]: undefined } };
      assert.equal(classifyTraceRecord(broken, 'pg'), 'invalid', `pg record missing ${missing} must be invalid`);
    }
    assert.equal(classifyTraceRecord({ pgIdentity: complete.pgIdentity }, 'sqlite'), 'invalid', 'sqlite record without dbPath/files must be invalid');
    assert.equal(classifyTraceRecord(complete, 'pg'), 'normal'); // identity complete survives re-check
  });
});

/* ---------- the gated trace: faithful replay + N-run refutation driver ---------- */

walMaybe(`WAL visibility trace: 147 held-upload replay, fresh-vs-held two-process comparison, N-run driver (D-01/D-02, N=${N})`, async () => {
  fs.mkdirSync(path.dirname(ARTIFACT), { recursive: true });

  /* Preflight per-run free-space sanity (T-151-02; Pitfall 7 — stale
     projects-test-* dirs are noted elsewhere, never cleaned mid-run). */
  const startFree = fs.statfsSync(os.tmpdir()).bavail * fs.statfsSync(os.tmpdir()).bsize;
  assert.ok(startFree > 2 * 1024 * 1024 * 1024, `not enough free space on the tmp FS (${Math.round(startFree / 1024 / 1024)} MB) for a 48 MiB-blob replay`);

  const reproductions = [];
  for (let run = 1; run <= N; run++) {
    const record = await runOnce(run);
    /* Crash-safe per-run persistence (Pitfall 6) — append before anything
       else can fail; never accumulate all N runs in memory. */
    fs.appendFileSync(ARTIFACT, JSON.stringify(record) + '\n');
    if (!record.freshReaderSawCommittedRow) reproductions.push(run);
    console.log(
      `[wal-trace] run ${run}/${N}: outcome=${record.outcome} freshCount=${record.freshReader?.count} writerConfirmed=${record.writerApiConfirmedCount} heldReRead=${record.heldReader?.heldReRead} afterTxEnd=${record.heldReader?.afterTxEnd} totalMs=${record.timings?.totalMs}`,
    );
  }

  /* Artifact integrity: exactly N new JSON lines, each valid JSON. */
  const lines = fs.readFileSync(ARTIFACT, 'utf8').trim().split('\n');
  const parsed = lines.map(l => {
    const r = JSON.parse(l);
    assert.ok(
      r.writerApiConfirmedRow !== undefined && r.freshReader && r.heldReader && r.rollbackControl && r.postHocCheckpoint,
      `record missing required fields: ${l.slice(0, 120)}`,
    );
    /* D-25 identity-complete strict bar enforced at artifact level: an
       identity-incomplete record is invalid, never accepted. */
    assert.notEqual(classifyTraceRecord(r, r.backend ?? BACKEND), 'invalid', `identity-incomplete record rejected (D-25): ${l.slice(0, 120)}`);
    return r;
  });
  assert.ok(parsed.length >= N, `artifact has ${parsed.length} records, expected >= ${N}`);

  /* One-line summary (D-02 environment pinning at runtime). */
  const last = parsed[parsed.length - 1];
  console.log(
    `[wal-trace] summary: runs=${N} reproduced=${reproductions.length} normal=${N - reproductions.length} node=${process.version} sqlite=${last.freshReader?.sqlite ?? 'n/a'} fsType=${JSON.stringify(last.freshReader?.fs ?? null)} artifact=${ARTIFACT}`,
  );

  /* Refutation contract (D-02): the faithful replay's fresh-reader control
     must show immediate committed-row visibility on EVERY run. Any miss
     with a clean rollback control is the reproduction (recorded per run;
     asserted here so a gated run surfaces it loudly). */
  if (reproductions.length > 0) {
    console.log(`[wal-trace] REPRODUCED on runs: ${reproductions.join(', ')} — see JSONL records (outcome=reproduced)`);
  }
  /* The test itself stays GREEN either way — this is a measurement
     instrument, not a pass/fail regression; the verdict lives in
     151-WAL-TRACE-FINDING.md (ROADMAP criterion 3: honest reproduced /
     refuted labeling, never "probably fixed"). */
  assert.ok(true);
});
