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
import { test } from 'node:test';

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

/* ---------- replay-half helpers (copied in shape from test/backup-scheduler.test.mjs) ---------- */

async function makeBackupOp(server, email) {
  const joined = await signup(server.base, { name: 'WAL Trace Op', email });
  assert.equal(joined.status, 201, `signup ${email}: ${JSON.stringify(joined.data)}`);
  const operator = (await login(server.base, ADMIN.email, ADMIN.password)).client;
  const userId = withDb(server.dbPath, db => db.prepare('select id from users where email = ?').get(email).id);
  const grant = await operator.post('/api/auth/operator/instance-roles', { userId, role: 'backup_operator' });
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
  try {
    /* Element 6 — boot topology (backup-scheduler.test.mjs:221-230). */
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
      },
    });
    const dbPath = server.dbPath;
    record.dbPath = dbPath;

    const op = await makeBackupOp(server, `op-wal-trace-${run}@test.local`);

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
    heldChild = spawn(process.execPath, [writeChild(childDir, 'held-reader.mjs', heldReaderScript(dbPath, HELD_MODE))], {
      cwd: ROOT,
      env: { ...process.env },
      stdio: ['pipe', 'pipe', 'pipe'],
    });
    let heldOut = '';
    let heldErr = '';
    heldChild.stdout.on('data', c => (heldOut += c));
    heldChild.stderr.on('data', c => (heldErr += c));
    const readyDeadline = Date.now() + 20_000;
    while (!heldOut.includes('READY') && Date.now() < readyDeadline && heldChild.exitCode === null) await sleep(25);
    if (!heldOut.includes('READY')) throw new Error(`held reader never became READY (exit=${heldChild.exitCode}): ${heldErr || heldOut}`);

    /* Element 4 — future-window clock (263-271). */
    const nowMs = Date.now() + 5 * 60_000;
    withDb(server.dbPath, db => db.prepare('update backup_tasks set next_run_at = ? where id = ?').run(Date.now() + 30_000, id));

    const pass = await schedulerPass(server, nowMs);
    assert.equal(pass.fired, 1, `the injected pass fired exactly the one due task (got ${pass.fired})`);
    timings.sweptAt = Date.now() - t0;

    /* Step A — writer-side commit evidence FIRST (H-A bound). Poll the
       server's OWN history API until the committed skipped_overlap row is
       returned. Failure here aborts the run as a non-visibility failure. */
    let writerConfirmed = 0;
    const apiDeadline = Date.now() + 20_000;
    while (Date.now() <= apiDeadline) {
      const history = await op.get(`/api/backup/runs?taskId=${id}`);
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

    /* Step B — rollback negative control via a writer-class connection. */
    const ctrl = new (await import('node:sqlite')).DatabaseSync(dbPath);
    try {
      ctrl.exec('pragma busy_timeout = 5000');
      ctrl.exec('begin immediate');
      ctrl
        .prepare("insert into backup_runs (id, task_id, trigger, status, started_at, created_at) values ('wal-trace-marker', null, 'manual', 'running', ?, ?)")
        .run(Date.now(), Date.now());
      ctrl.exec('rollback');
      record.rollbackControl = { writerInserted: true };
    } finally {
      ctrl.close();
    }

    /* D-03 held-window-duration knob: optional extra delay before the
       fresh probe (0 by default — the faithful-replay shape). */
    if (EXTRA_HOLD_MS > 0) await sleep(EXTRA_HOLD_MS);

    /* Step C — fresh-reader child process (spawnSync, Pattern 2). */
    const freshRes = spawnSync(process.execPath, [writeChild(childDir, 'fresh-reader.mjs', freshReaderScript(dbPath))], {
      cwd: ROOT,
      env: { ...process.env },
      encoding: 'utf8',
      timeout: 20000,
    });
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

    /* Step E — POST-HOC checkpoint probe (TERMINAL evidence only). */
    const cpRes = spawnSync(process.execPath, [writeChild(childDir, 'checkpoint-probe.mjs', checkpointProbeScript(dbPath))], {
      cwd: ROOT,
      env: { ...process.env },
      encoding: 'utf8',
      timeout: 20000,
    });
    if (cpRes.status !== 0 || !cpRes.stdout) throw new Error(`checkpoint probe failed (status=${cpRes.status}): ${cpRes.stderr}`);
    record.postHocCheckpoint = JSON.parse(cpRes.stdout);

    /* Outcome: REPRODUCED iff the fresh cross-process reader misses the
       writer-API-confirmed committed row, with the rollback control clean.
       Held-reader fields NEVER enter this verdict (Pitfall 3). */
    record.rollbackControl.freshReaderCount = record.freshReader.markerCount;
    record.rollbackControlClean = record.freshReader.markerCount === 0;
    record.outcome = record.writerApiConfirmedRow && record.rollbackControlClean && !record.freshReaderSawCommittedRow ? 'reproduced' : 'normal';
    record.timings = { ...timings, totalMs: Date.now() - t0 };
    return record;
  } finally {
    releaseUpload?.(); // never leak a held socket into teardown (313-318)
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
