#!/usr/bin/env node
/* driver.mjs — Phase 156 FLK-04/FLK-05 diagnostics driver (restore lock +
 * outbox chase, two independent proofs).
 *
 * Evidence-first tooling under PROTOCOL.md
 * (.planning/milestones/v3.23-phases/154-evidence-intake-proof-protocol/evidence/PROTOCOL.md).
 * Investigation only: this driver NEVER edits the shipped server, the red test
 * file or any test/helper (D-15/D-21), never installs packages (T-156-SC:
 * Node built-ins only), never forces fixture state, and never touches the
 * default test gate. Calibration rows are P5 experiment rows — they earn ZERO
 * diagnosis or proof credit.
 *
 * Frozen cross-wave interface (156-01 PLAN <interfaces>; verbs below the
 * calibration wave exit 2 until their vertical slice lands):
 *   calibrate --boundary FLK-04|FLK-05      BOUNDARY_CAPTURE_OK
 *   audit-calibration [--boundary ...]      BOUNDARY_CAPTURE_OK / CAPTURE_OK
 *   controls                                CONTROLS_OK (no product launches)
 *   diagnose --cycle 1|2                    DIAGNOSIS_STEP_OK
 *   audit-diagnosis [--decisions|--boundary X --require-route]
 *                                           DIAGNOSIS_AUDIT_OK / DECISIONS_AUDIT_OK / FIX_ROUTE_OK / ROUTE_BLOCKED
 *   contrast --boundary ID --side red|green RED_SEALED / GREEN_SEALED
 *   audit-contrast --boundary ID            CONTRAST_OK
 *   proof --boundary ID --batch ID          PROOF_OK (20/20)
 *   audit-proof --boundary ID --batch ID    PROOF_AUDIT_OK
 *   audit-fix-step --step 1|2               FIX_STEP_OK / NO_AUTHORIZED_FIX
 *   qualify / audit-closure                 QUALIFICATION_OK / CLOSURE_AUDIT_OK
 *
 * Evidence discipline (mirrors Phase 155's driver contract, fresh directory):
 *   - raw stdout/stderr/trace JSONL live in PRIVATE non-durable scratch;
 *     only reviewed, redacted, allowlisted rows are appended to
 *     evidence/calibration.jsonl (append-only, never rewritten);
 *   - every run: intent recorded before invocation, raw outcome before
 *     interpretation; first-attempt outcomes retained (P4/P5);
 *   - the passive-first rule (D-02): one uninstrumented reference run, gap
 *     recorded, then at most ONE fallback run per boundary with the hashed,
 *     opt-in reader-preload (no shipped byte is ever patched);
 *   - audits never launch anything.
 */
import { execFile, spawn } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { DatabaseSync } from 'node:sqlite';

const DRIVER_PATH = fileURLToPath(import.meta.url);
const DIAG_DIR = path.dirname(DRIVER_PATH);
const PHASE_DIR = path.resolve(DIAG_DIR, '..');
const EVIDENCE_DIR = path.join(PHASE_DIR, 'evidence');
const CALIBRATION = path.join(EVIDENCE_DIR, 'calibration.jsonl');
const REPO_ROOT = path.resolve(PHASE_DIR, '..', '..', '..');
const CAPTURE_LOCK_PATH = path.join(DIAG_DIR, 'capture-lock.mjs');
const CAPTURE_OUTBOX_PATH = path.join(DIAG_DIR, 'capture-outbox.mjs');
const PRELOAD_PATH = path.join(DIAG_DIR, 'reader-preload.mjs');

const ANCHOR = '91f0fc8f17d33a61ff33d4a0232fbc09da882537';
const TEST_FILE = 'test/restore-overwrite.test.mjs';
const HELPER_FILE = 'test/helpers/server.mjs';
/* Frozen at research + re-attested here (anchor-equivalent bytes). */
const FROZEN_TEST_SHA256 = '13e30bac3221f90128934c35039a6ce615c5660ccab35d152ad0223bae5ee361';
const FROZEN_HELPER_SHA256 = 'f9f8bf7d9218cbb6faa40a9f2bd7161d360361c37bd78103e3056625d5a5daf9';

const { CASE_LOCK, FIXTURE_DIR_PREFIX, hashId, assertRedacted, joinLock } = await import(
  pathToFileURL(CAPTURE_LOCK_PATH)
);
const { CASE_OUTBOX, joinOutbox } = await import(pathToFileURL(CAPTURE_OUTBOX_PATH));

const BOUNDARIES = {
  'FLK-04': {
    caseName: CASE_LOCK,
    dirPrefix: FIXTURE_DIR_PREFIX,
    assertionSig: 'lock-read-882',
    adapterPath: CAPTURE_LOCK_PATH,
  },
  'FLK-05': {
    caseName: CASE_OUTBOX,
    dirPrefix: 'projects-studio-ow-outbox-',
    assertionSig: 'outbox-claims-read',
    adapterPath: CAPTURE_OUTBOX_PATH,
  },
};

const PROTOCOL_REL =
  '.planning/milestones/v3.23-phases/154-evidence-intake-proof-protocol/evidence/PROTOCOL.md';

/* D-02 passive-first gap record — the documented reason the ONE fallback run
   per boundary is authorized (research §Wave 1 known observability gap). */
const GAPS_PASSIVE = [
  'pollRoute decision reads are local callbacks emitting no timestamp: the ACTUAL done-read and the ACTUAL assertion read (instants + results) are invisible to DB snapshots',
  'writer function results (CAS changes counts, outbox insert results, delivery-pass start/finish, MAILER branch choice) are not visible to a separate reader connection',
  'row timestamps (created_at/finished_at) are logical values, not commit instants — passive snapshots alone cannot order commit visibility against the actual reads',
];

/* Frozen diagnostic template for the OPTIONAL server-only marker overlay.
   Per the frozen interface this lives HERE as a template, never as a tracked
   patch; any "capture.patch" is a generated scratch copy with attested digest
   and offsets. NOT applied in this wave: the reader-preload instruments both
   the reader (test worker) and the writer (fixture server child) SQLite
   statement planes, so no shipped byte was patched (D-15/D21 — strictly
   stronger than a scratch overlay). If a later wave needs function-level
   markers, generate the scratch copy, attest digest+offsets, apply to a
   PRIVATE checkout only, and record overhead against the uninstrumented
   reference. */
const SERVER_PATCH_TEMPLATE = [
  '--- a/server.js',
  '+++ b/server.js (SCRATCH COPY ONLY — never the shipped tree)',
  '@@ marker overlay: diagnostic-only, no waits, no writes, no knobs @@',
  ' const claimWrap = async (...a) => { const __t0 = Date.now(); try { const __r = await claimRestoreLock(...a);',
  '   if (process.env.GSD_156_SERVER_MARKERS) fs.appendFileSync(process.env.GSD_156_SERVER_MARKERS,',
  '     JSON.stringify({ kind: "server-marker", site: "claimRestoreLock.return", wall: Date.now(), t0: __t0, changes: __r }) + "\\n");',
  '   return __r; } catch (e) { /* same emission with site "claimRestoreLock.throw", then rethrow */ throw e; } };',
  ' (identical one-line wraps at: releaseRestoreLock.return/throw, handleRestoreRunOutcome.entry/return,',
  '  runEmailDeliveryPassNow.entry/return — allowlisted sites only)',
].join('\n');

const sha256 = v => crypto.createHash('sha256').update(v).digest('hex');
const fileDigest = p => {
  try {
    return sha256(fs.readFileSync(p));
  } catch {
    return null;
  }
};

function run(cmd, args, opts = {}) {
  return new Promise((resolve, reject) => {
    execFile(cmd, args, { cwd: REPO_ROOT, timeout: 60_000, ...opts }, (err, stdout, stderr) => {
      if (err && err.code === undefined) return reject(err);
      resolve({ code: err ? (typeof err.code === 'number' ? err.code : 1) : 0, stdout, stderr });
    });
  });
}

async function gitAnchorDiff() {
  try {
    const d = await run('git', ['diff', '--exit-code', ANCHOR, '--', '.', ':(exclude).planning']);
    return { clean: d.code === 0, err: d.code === 0 ? null : 'working tree differs from the anchor outside .planning' };
  } catch (e) {
    return { clean: false, err: `anchor diff check failed: ${e.message}` };
  }
}

function appendRow(file, row) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.appendFileSync(file, `${JSON.stringify(row)}\n`);
}

const CALIBRATION_KINDS = new Set(['calibration', 'control']);

function appendLedgerRow(row) {
  if (!CALIBRATION_KINDS.has(row.kind)) {
    throw new Error(`row kind ${JSON.stringify(row.kind)} is not allowlisted for calibration.jsonl`);
  }
  appendRow(CALIBRATION, row);
}

function readLedger() {
  if (!fs.existsSync(CALIBRATION)) return null;
  const rows = [];
  for (const line of fs.readFileSync(CALIBRATION, 'utf8').split('\n')) {
    if (!line.trim()) continue;
    try {
      rows.push(JSON.parse(line));
    } catch {
      return { rows, corruptLine: true };
    }
  }
  return { rows };
}

/* --------------------------- TAP validation ---------------------------- */

export function parseNamedTap(stdout, exitInfo = {}, caseName) {
  const lines = stdout.split('\n');
  const reasons = [];
  const okExact = lines.some(l => l.trim() === `ok 1 - ${caseName}`);
  const okExactSkip = lines.some(l => l.trim().startsWith(`ok 1 - ${caseName} # SKIP`));
  const notOkNamed = lines.some(l => l.trim().startsWith('not ok') && l.includes(caseName));
  const notOkAny = lines.some(l => l.trim().startsWith('not ok'));
  const summary = {};
  for (const l of lines) {
    const m = l.match(/^# (tests|pass|fail|skipped|cancelled|todo)\s+(\d+)/);
    if (m) summary[m[1]] = Number(m[2]);
  }
  if (okExactSkip) reasons.push('named case line carries a SKIP directive');
  if (!okExact) {
    if (notOkNamed) reasons.push('named case failed (not ok)');
    else reasons.push('exact named case line not found in TAP output (no-match or wrong selector)');
  }
  if (notOkAny) reasons.push('TAP output contains at least one failing test');
  if ((summary.tests ?? 0) < 1) reasons.push('zero-test wrapper is not a pass (# tests < 1)');
  if ((summary.fail ?? 0) !== 0) reasons.push('TAP fail count is not zero');
  if ((summary.skipped ?? 0) !== 0) reasons.push('TAP skipped count is not zero');
  if (exitInfo.signal) reasons.push(`process died on signal ${exitInfo.signal}`);
  else if (exitInfo.code !== 0) reasons.push(`process exit code is ${exitInfo.code}, not 0`);
  return { matched: reasons.length === 0, okExactLine: okExact && !okExactSkip, summary, reasons };
}

function exactArgv(caseName) {
  const pattern = namePatternForLocal(caseName);
  return [
    'node', '--test', '--test-concurrency=2', '--test-timeout=120000', '--test-reporter=tap',
    `--test-name-pattern=${pattern}`, TEST_FILE,
  ];
}
function namePatternForLocal(caseName) {
  return `^${caseName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`;
}

/* --------------------------- attempt spawn ----------------------------- */

function spawnAttempt({ argv, rawDir, label = 'attempt', traced = false, boundary = null, timeoutMs = 240_000 }) {
  const startedWall = new Date().toISOString();
  const startedMs = Date.now();
  const env = { ...process.env };
  delete env.GSD_156_TRACE;
  delete env.GSD_156_TRACE_JSONL;
  delete env.GSD_156_BOUNDARY;
  delete env.GSD_156_SERVER_MARKERS;
  if (traced) {
    env.GSD_156_TRACE = '1';
    env.GSD_156_TRACE_JSONL = path.join(rawDir, 'events-preload.jsonl');
    env.GSD_156_BOUNDARY = boundary;
    env.NODE_OPTIONS = [process.env.NODE_OPTIONS, `--import ${PRELOAD_PATH}`].filter(Boolean).join(' ');
  }
  const stdoutFile = path.join(rawDir, `${label}-stdout.tap`);
  const stderrFile = path.join(rawDir, `${label}-stderr.log`);
  const child = spawn(process.execPath, argv.slice(1), {
    cwd: REPO_ROOT,
    env,
    stdio: ['ignore', fs.openSync(stdoutFile, 'w'), fs.openSync(stderrFile, 'w')],
  });
  return new Promise(resolve => {
    const timer = setTimeout(() => child.kill('SIGKILL'), timeoutMs).unref();
    child.once('exit', (code, signal) => {
      clearTimeout(timer);
      resolve({
        code: code ?? null,
        signal: signal ?? null,
        startedWall,
        endedWall: new Date().toISOString(),
        durationMs: Date.now() - startedMs,
        stdoutFile,
        stderrFile,
        stdoutSha: fileDigest(stdoutFile),
        stderrSha: fileDigest(stderrFile),
      });
    });
  });
}

/* --------------------- read-only sidecar sampler -----------------------
   Independent committed-visibility plane: short indexed autocommit readOnly
   connections, no held transactions, no writes, no WAL pinning/checkpoints.
   Stops on the earlier of: fixture deletion, process exit (+grace), 1s after
   the actual assertion read (preload horizon), or a hard deadline. It NEVER
   extends fixture lifetime for observation. */
class FixtureSampler {
  constructor({ rawDir, dirPrefix, sampleFn, preloadFile = null, assertionSig = null, intervalMs = 40, hardMs = 300_000, label = 'sidecar' }) {
    this.samplesFile = path.join(rawDir, `samples-${label}.jsonl`);
    this.dirPrefix = dirPrefix;
    this.sampleFn = sampleFn;
    this.preloadFile = preloadFile;
    this.assertionSig = assertionSig;
    this.intervalMs = intervalMs;
    this.hardDeadline = Date.now() + hardMs;
    this.seen = new Map();
    this.lastJsonByDir = new Map();
    this.samples = 0;
    this.samplingErrors = 0;
    this.firstWall = null;
    this.lastWall = null;
    this.attemptExitAt = null;
    this.assertionReadAt = null;
    this.stopReason = null;
    this.cursor = 0;
    this.identity = null;
    this.done = false;
    this.timer = null;
  }
  start() {
    const tick = () => {
      if (this.done) return;
      try {
        this.tickOnce();
      } catch {
        /* the sampler must never disturb the attempt */
      }
      if (!this.done) this.timer = setTimeout(tick, this.intervalMs).unref();
    };
    tick();
  }
  stop(reason) {
    if (this.done) return;
    this.done = true;
    this.stopReason = reason ?? this.stopReason;
    if (this.timer) clearTimeout(this.timer);
  }
  markAttemptExit() {
    this.attemptExitAt = Date.now();
  }
  dbIdentity() {
    return this.identity;
  }
  tickOnce() {
    const nowMs = Date.now();
    if (this.assertionReadAt && nowMs > this.assertionReadAt + 1000) return this.stop('assertion-read+1s-horizon');
    if (this.attemptExitAt && nowMs > this.attemptExitAt + 400) return this.stop('process-exit-grace');
    if (nowMs > this.hardDeadline) return this.stop('hard-deadline');
    let names = [];
    try {
      names = fs.readdirSync(os.tmpdir());
    } catch {
      names = [];
    }
    for (const name of names) {
      if (!name.startsWith(this.dirPrefix) || this.seen.has(name)) continue;
      const dbPath = path.join(os.tmpdir(), name, 'projects.db');
      if (!fs.existsSync(dbPath)) continue;
      const st = fs.statSync(dbPath);
      this.identity = { canonicalPath: fs.realpathSync(dbPath), dev: st.dev, ino: st.ino, dirPrefix: this.dirPrefix };
      this.seen.set(name, {
        dbPath,
        dev: st.dev,
        ino: st.ino,
        canonical: fs.realpathSync(dbPath),
      });
    }
    for (const [name, info] of this.seen) {
      if (!fs.existsSync(info.dbPath)) {
        this.seen.delete(name);
        return this.stop('fixture-deletion');
      }
    }
    if (this.preloadFile && this.assertionReadAt === null) this.tailPreload();
    for (const info of this.seen.values()) {
      const t0 = Date.now();
      let sample = null;
      try {
        sample = this.sampleFn(info.dbPath);
      } catch {
        this.samplingErrors += 1;
        continue;
      }
      const json = JSON.stringify(sample);
      if (json !== this.lastJsonByDir.get(info.dbPath)) {
        this.lastJsonByDir.set(info.dbPath, json);
        this.samples += 1;
        this.firstWall ??= nowMs;
        this.lastWall = nowMs;
        appendRow(this.samplesFile, {
          kind: 'sample',
          wall: nowMs,
          latencyMs: Date.now() - t0,
          db: { dev: info.dev, ino: info.ino, canonical: info.canonical },
          sample,
        });
      }
    }
  }
  tailPreload() {
    let stat;
    try {
      stat = fs.statSync(this.preloadFile);
    } catch {
      return;
    }
    if (stat.size <= this.cursor) return;
    const buf = Buffer.alloc(stat.size - this.cursor);
    const fd = fs.openSync(this.preloadFile, 'r');
    try {
      fs.readSync(fd, buf, 0, buf.length, this.cursor);
    } finally {
      fs.closeSync(fd);
    }
    this.cursor = stat.size;
    for (const line of buf.toString('utf8').split('\n')) {
      if (!line.trim()) continue;
      let row;
      try {
        row = JSON.parse(line);
      } catch {
        continue; // partial in-flight line — the post-run full read recovers it
      }
      if (row.role === 'reader' && row.sig === this.assertionSig) {
        this.assertionReadAt = row.wall;
        return;
      }
    }
  }
}

function sampleFnFor(boundary) {
  return dbPath => {
    const db = new DatabaseSync(dbPath, { readOnly: true });
    try {
      db.exec('pragma busy_timeout = 3000');
      const lockRow = db.prepare('select claimed_by, claimed_at from restore_lock where id = 1').get();
      const runs = db
        .prepare("select id, status, stage, trigger, created_by from restore_runs where trigger = 'overwrite'")
        .all();
      const sample = {
        lock: lockRow ? { claimedBy: hashId(lockRow.claimed_by), claimedAt: lockRow.claimed_at ?? null } : null,
        runs: runs.map(r => ({ id: hashId(r.id), status: r.status, stage: r.stage, createdBy: hashId(r.created_by) })),
      };
      if (boundary === 'FLK-05') {
        const ob = db
          .prepare("select id, dedup_key, kind, status, attempt, recipient from email_outbox where kind = 'restore_alert'")
          .all();
        const byStatus = {};
        for (const r of ob) byStatus[r.status] = (byStatus[r.status] ?? 0) + 1;
        sample.outbox = {
          count: ob.length,
          byStatus,
          rows: ob.map(r => {
            const m = /^restore-alert:(.+):(.+)$/.exec(String(r.dedup_key ?? ''));
            return {
              id: hashId(r.id),
              dedup: m ? { runId: hashId(m[1]), rcpt: hashId(m[2]) } : null,
              status: r.status,
              attempt: r.attempt,
              rcpt: hashId(r.recipient),
            };
          }),
        };
      }
      return sample;
    } finally {
      db.close();
    }
  };
}

/* ------------------------------ calibrate ------------------------------ */

async function cmdCalibrate(args = []) {
  const idx = args.indexOf('--boundary');
  if (idx === -1 || !args[idx + 1]) {
    console.error('usage: driver.mjs calibrate --boundary FLK-04|FLK-05');
    process.exit(2);
  }
  const boundary = args[idx + 1];
  const spec = BOUNDARIES[boundary];
  if (!spec) {
    console.error(`unknown boundary ${boundary} — FLK-04|FLK-05 only`);
    process.exit(2);
  }
  const ledger = readLedger();
  if (ledger?.corruptLine) {
    console.error('FATAL: calibration.jsonl has a corrupt line — append-only ledger must stay parseable');
    process.exit(1);
  }
  if ((ledger?.rows ?? []).some(r => r.kind === 'calibration' && r.boundary === boundary)) {
    console.error(`a calibration series for ${boundary} already exists — exactly one bounded series per boundary, no rerun`);
    process.exit(1);
  }
  const adapterMod = await import(pathToFileURL(spec.adapterPath)).catch(() => null);
  if (!adapterMod) {
    console.error(`capture adapter for ${boundary} is not implemented yet (${path.basename(spec.adapterPath)} missing)`);
    process.exit(1);
  }
  const joinFn = boundary === 'FLK-04' ? joinLock : joinOutbox;
  if (typeof joinFn !== 'function') {
    console.error(`capture adapter for ${boundary} does not export a join function`);
    process.exit(1);
  }

  /* Attestations BEFORE any launch. */
  const anchor = await gitAnchorDiff();
  if (!anchor.clean) {
    console.error(`FATAL: ${anchor.err} (anchor ${ANCHOR}) — refusing to calibrate non-anchor-equivalent bytes`);
    process.exit(1);
  }
  const testSha = fileDigest(path.join(REPO_ROOT, TEST_FILE));
  const helperSha = fileDigest(path.join(REPO_ROOT, HELPER_FILE));
  const problemsAttest = [];
  if (testSha !== FROZEN_TEST_SHA256) problemsAttest.push(`test file SHA256 drifted (${testSha})`);
  if (helperSha !== FROZEN_HELPER_SHA256) problemsAttest.push(`helper SHA256 drifted (${helperSha})`);
  if (problemsAttest.length) {
    console.error('FATAL: fixture byte attestations failed:\n  - ' + problemsAttest.join('\n  - '));
    process.exit(1);
  }
  const preloadSha = fileDigest(PRELOAD_PATH);
  const argv = exactArgv(spec.caseName);
  const calibrationId = `cal-${boundary}-${new Date().toISOString().replace(/[:.]/g, '-')}-${process.pid}`;
  const rawDir = fs.mkdtempSync(path.join(os.tmpdir(), 'phase156-raw-'));
  /* Owned stale-debris cleanup: fixture dirs leaked by earlier FAILED runs of
     these same diagnostics (unique prefix, strictly older than this process)
     would otherwise block every attempt at the debris check. Only our own
     prefix, only pre-existing dirs — never a live sibling's fixture. */
  const procStartMs = Date.now();
  let staleCleaned = 0;
  for (const name of fs.readdirSync(os.tmpdir())) {
    if (!name.startsWith(spec.dirPrefix)) continue;
    try {
      const st = fs.statSync(path.join(os.tmpdir(), name));
      if (st.mtimeMs < procStartMs - 1000) {
        fs.rmSync(path.join(os.tmpdir(), name), { recursive: true, force: true });
        staleCleaned += 1;
      }
    } catch {
      /* leave anything we cannot stat — the debris check will refuse */
    }
  }
  const attest = {
    anchor: ANCHOR,
    anchorDiffClean: true,
    testSha256: testSha,
    helperSha256: helperSha,
    preloadSha256: preloadSha,
    protocol: PROTOCOL_REL,
    node: process.version,
    platform: `${process.platform}/${process.arch}`,
    envFingerprint: {
      TMPDIR: os.tmpdir(),
      ci: process.env.CI ?? null,
      nodeEnv: process.env.NODE_ENV ?? null,
    },
    staleDebrisCleanedAtStart: staleCleaned,
  };

  const attempt = `calibrate-${boundary}`;
  console.log(`[${attempt}] Phase A: uninstrumented reference run (passive sidecar only)`);
  const samplerA = new FixtureSampler({ rawDir, dirPrefix: spec.dirPrefix, sampleFn: sampleFnFor(boundary), label: 'reference-sidecar' });
  samplerA.start();
  const exitA = await spawnAttempt({ argv, rawDir, label: 'reference', traced: false, timeoutMs: 240_000 });
  samplerA.markAttemptExit();
  await new Promise(r => setTimeout(r, 600));
  samplerA.stop('attempt-complete');
  const tapA = parseNamedTap(fs.readFileSync(exitA.stdoutFile, 'utf8'), { code: exitA.code, signal: exitA.signal }, spec.caseName);
  if (!tapA.matched) {
    /* P4: first-attempt failures are durable evidence of the transient this
       phase chases — persisted to a dedicated refusal file (the audited
       ledger only ever carries fully-joined passing series). */
    const refusal = {
      kind: 'calibration-refused',
      boundary,
      phase: 'A-uninstrumented-reference',
      wall: new Date().toISOString(),
      calibrationId,
      tap: { matched: tapA.matched, summary: tapA.summary, reasons: tapA.reasons },
      exit: { code: exitA.code, signal: exitA.signal, durationMs: exitA.durationMs },
      stdoutSha256: exitA.stdoutSha,
      note: 'fixture test failed BEFORE instrumentation — the boundary transient is live, not an observer artifact (raw scratch retained: ' + rawDir + ')',
    };
    assertRedacted(refusal);
    appendRow(path.join(EVIDENCE_DIR, 'calibration-refused.jsonl'), refusal);
    console.error(`FATAL: uninstrumented reference did not produce a valid passing named result: ${tapA.reasons.join('; ')}`);
    console.error(`  refusal row appended to evidence/calibration-refused.jsonl (attempt ${calibrationId})`);
    process.exit(1);
  }
  const reference = {
    mode: 'uninstrumented-passive',
    exit: { code: exitA.code, signal: exitA.signal, durationMs: exitA.durationMs, startedWall: exitA.startedWall, endedWall: exitA.endedWall },
    tap: { matched: tapA.matched, summary: tapA.summary },
    stdoutSha256: exitA.stdoutSha,
    stderrSha256: exitA.stderrSha,
    sidecar: { samples: samplerA.samples, samplingErrors: samplerA.samplingErrors, stopReason: samplerA.stopReason, firstWall: samplerA.firstWall, lastWall: samplerA.lastWall },
    gaps: GAPS_PASSIVE,
  };
  console.log(`[${attempt}]   reference ok (${exitA.durationMs}ms, ${samplerA.samples} delta samples) — passive gaps documented, one fallback run authorized (D-02)`);

  console.log(`[${attempt}] Phase B: fallback run with the hashed opt-in reader-preload (reader + writer statement planes)`);
  const samplerB = new FixtureSampler({
    rawDir,
    dirPrefix: spec.dirPrefix,
    sampleFn: sampleFnFor(boundary),
    preloadFile: path.join(rawDir, 'events-preload.jsonl'),
    assertionSig: spec.assertionSig,
    label: 'fallback-sidecar',
  });
  samplerB.start();
  const exitB = await spawnAttempt({ argv, rawDir, label: 'fallback', traced: true, boundary, timeoutMs: 240_000 });
  samplerB.markAttemptExit();
  await new Promise(r => setTimeout(r, 600));
  samplerB.stop('attempt-complete');
  const tapB = parseNamedTap(fs.readFileSync(exitB.stdoutFile, 'utf8'), { code: exitB.code, signal: exitB.signal }, spec.caseName);
  if (!tapB.matched) {
    const refusal = {
      kind: 'calibration-refused',
      boundary,
      phase: 'B-preload-fallback',
      wall: new Date().toISOString(),
      calibrationId,
      tap: { matched: tapB.matched, summary: tapB.summary, reasons: tapB.reasons },
      exit: { code: exitB.code, signal: exitB.signal, durationMs: exitB.durationMs },
      stdoutSha256: exitB.stdoutSha,
      note: 'fixture test failed UNDER instrumentation — either the live transient raced the capture run or the observer perturbed it; overhead vs reference recorded in raw scratch (' + rawDir + ')',
    };
    assertRedacted(refusal);
    appendRow(path.join(EVIDENCE_DIR, 'calibration-refused.jsonl'), refusal);
    console.error(`FATAL: fallback run did not produce a valid passing named result: ${tapB.reasons.join('; ')}`);
    console.error(`  refusal row appended to evidence/calibration-refused.jsonl (attempt ${calibrationId})`);
    process.exit(1);
  }

  /* Post-capture sweep: owned cleanup only — no live children, no fixture
     debris, preload exit-flush rows present for both roles. */
  const leftover = fs.readdirSync(os.tmpdir()).filter(n => n.startsWith(spec.dirPrefix));
  const events = readJsonl(path.join(rawDir, 'events-preload.jsonl'));
  const writerRows = events.filter(e => e.role === 'writer' && e.event === 'stmt');
  const readerRows = events.filter(e => e.role === 'reader' && e.event === 'stmt');
  const writerExit = events.find(e => e.role === 'writer' && e.event === 'proc-exit');
  const readerExit = events.find(e => e.role === 'reader' && e.event === 'proc-exit');
  const writerBoot = events.find(e => e.role === 'writer' && e.event === 'proc-boot');
  const droppedMarkers = [writerExit, readerExit].filter(Boolean).reduce((a, e) => a + (e.counters?.dropped ?? 0), 0);
  const procIdentity = {
    writer: writerRows[0] ? { pid: writerRows[0].pid, start: writerRows[0].pstart } : null,
    reader: readerRows[0] ? { pid: readerRows[0].pid, start: readerRows[0].pstart } : null,
    exitWall: Math.max(writerExit?.wall ?? 0, readerExit?.wall ?? 0) || null,
  };

  const samples = readJsonl(samplerB.samplesFile).map(r => ({ wall: r.wall, ...(r.sample ?? {}) }));
  const dbIdentity = samplerB.dbIdentity();

  const joined = joinFn({
    writer: writerRows,
    reader: readerRows,
    samples,
    dbIdentity,
    procIdentity,
    writerBoot,
  });

  const problems = [...problemsAttest, ...joined.problems];
  if (leftover.length > 0) problems.push(`live fixture debris after capture: ${leftover.join(', ')} (owned cleanup failed)`);
  if (!writerExit || !readerExit) problems.push('preload exit-flush rows missing for writer and/or reader — a capture process did not end cleanly');
  if (droppedMarkers > 0) problems.push(`capture dropped ${droppedMarkers} decisive marker rows — refusing calibration`);
  if (joined.classification.class === 'unclassified') problems.push('lifecycle could not be classified from the joined events');
  for (const plane of Object.values(joined.coverage.plane)) {
    if (plane === 'absent') problems.push('a required capture plane is absent (writer / reader / committed-visibility)');
  }

  const fallback = {
    mode: 'preload-fallback',
    preloadSha256: preloadSha,
    preloadCounters: { writer: writerExit?.counters ?? null, reader: readerExit?.counters ?? null },
    exit: { code: exitB.code, signal: exitB.signal, durationMs: exitB.durationMs, startedWall: exitB.startedWall, endedWall: exitB.endedWall },
    tap: { matched: tapB.matched, summary: tapB.summary },
    stdoutSha256: exitB.stdoutSha,
    stderrSha256: exitB.stderrSha,
    sidecar: { samples: samplerB.samples, samplingErrors: samplerB.samplingErrors, stopReason: samplerB.stopReason, firstWall: samplerB.firstWall, lastWall: samplerB.lastWall },
    eventCounts: {
      writerStmts: writerRows.length,
      readerStmts: readerRows.length,
      writerSigs: [...new Set(writerRows.map(r => r.sig))],
      readerSigs: [...new Set(readerRows.map(r => r.sig))],
    },
  };

  const row = {
    kind: 'calibration',
    boundary,
    slotKind: 'calibration-series',
    calibrationId,
    attemptId: attempt,
    wall: new Date().toISOString(),
    argv,
    caseName: spec.caseName,
    attest,
    protocol: 'P5 experiment row — calibration only, never diagnosis or proof credit',
    rawStorage: `${rawDir} (private, non-durable scratch; not persisted)`,
    evidence: { stdoutSha256: exitB.stdoutSha, stderrSha256: exitB.stderrSha, calibrationJsonlAppend: true },
    reference,
    fallback,
    baselineEquivalence: {
      reference: { exit: reference.exit.code, tapSummary: reference.tap.summary, durationMs: reference.exit.durationMs },
      fallback: { exit: fallback.exit.code, tapSummary: fallback.tap.summary, durationMs: fallback.exit.durationMs },
      overheadMs: fallback.exit.durationMs - reference.exit.durationMs,
      note: 'identical argv, identical fixture bytes; overhead = instrumented minus uninstrumented wall time',
    },
    join: joined.join,
    coverage: joined.coverage,
    classification: joined.classification,
    observer: {
      modeHash: { reference: 'uninstrumented-passive', fallback: `reader-preload sha256:${preloadSha}` },
      samplerIntervalMs: 40,
      samplingErrors: samplerB.samplingErrors,
      droppedMarkers,
      horizon: samplerB.stopReason,
      childrenClean: leftover.length === 0 && !!writerExit && !!readerExit,
      serverBytePatchApplied: false,
      serverPatchNote: 'reader-preload covered both statement planes; SERVER_PATCH_TEMPLATE retained unapplied in driver.mjs',
    },
    problems,
  };
  assertRedacted(row);

  if (problems.length > 0) {
    row.note = 'join/coverage refusal — see problems; raw scratch retained at ' + rawDir;
    assertRedacted(row);
    appendRow(path.join(EVIDENCE_DIR, 'calibration-refused.jsonl'), row);
    console.error(`CALIBRATION_REFUSED boundary=${boundary} attempt=${attempt} (refusal row appended to evidence/calibration-refused.jsonl)`);
    for (const p of problems) console.error(`  - ${p}`);
    process.exit(1);
  }
  appendLedgerRow(row);
  console.log(`BOUNDARY_CAPTURE_OK boundary=${boundary} calibrationId=${calibrationId}`);
  console.log(`  classification=${joined.classification.class} (${joined.classification.rationale[0] ?? ''})`);
  console.log(`  join: run=${joined.join.routeRunIdDigest} claim=${JSON.stringify(joined.join.claimGeneration)} doneRead=${joined.join.actualDoneRead?.wall} read882=${joined.join.actualLockRead882?.wall} releaseCommit=${joined.join.releaseCommitVisibility?.wall}`);
  console.log(`  overhead=${row.baselineEquivalence.overheadMs}ms samplingErrors=${samplerB.samplingErrors} dropped=0 appended: evidence/calibration.jsonl`);
}

function readJsonl(file) {
  if (!fs.existsSync(file)) return [];
  const rows = [];
  for (const line of fs.readFileSync(file, 'utf8').split('\n')) {
    if (!line.trim()) continue;
    try {
      rows.push(JSON.parse(line));
    } catch {
      /* truncated tail — skip */
    }
  }
  return rows;
}

/* ------------------------------- controls -------------------------------
   Synthetic classifier controls: crafted event sets fed through the real
   join functions, asserting the frozen classification vocabulary both ways.
   NEVER launches a fixture, NEVER touches a live DB, NEVER writes the
   ledger — control rows earn zero proof credit by construction (they never
   leave this process). Any unexpected classification exits nonzero. */
function ev(sig, { role = 'writer', op = 'run', wall, seq, params = {}, changes = 1, result = undefined, error = undefined } = {}) {
  return { kind: 'trace', role, event: 'stmt', sig, op, wall, seq, params, changes, ...(result !== undefined ? { result } : {}), ...(error !== undefined ? { error } : {}) };
}

const CTRL_IDENTITY = {
  dbIdentity: { dev: 1, ino: 2, canonicalPath: '/synthetic/projects.db' },
  procIdentity: { writer: { pid: 101, start: 1 }, reader: { pid: 202, start: 2 }, exitWall: 900 },
};

function lockScenario({ readClaim = null, readWall, releaseWall, releaseChanges = 1, sidecarNulls = [], actorA = 'actor-a', actorB = 'actor-b', claimedAt = 1000, withRelease = true }) {
  /* readClaim: what the actual :882 read saw — null | 'same' (own
     generation still held) | 'other' (a different holder). */
  const writer = [
    ev('lock-claim-cas', { wall: 100, seq: 1, params: { actor: actorA, claimedAt }, changes: 1 }),
    ev('restore-run-start', { wall: 110, seq: 2, params: { runId: 'run-1', trigger: 'overwrite', createdBy: actorA }, changes: 1, lastInsertRowid: 7 }),
    ev('restore-run-terminal', { wall: 200, seq: 3, params: { outcome: 'done' }, changes: 1 }),
  ];
  if (withRelease) writer.push(ev('lock-release-cas', { wall: releaseWall, seq: 4, params: { actor: actorA }, changes: releaseChanges }));
  const readResult =
    readClaim === null
      ? { present: true, claimedBy: null, claimedAt: null }
      : readClaim === 'same'
        ? { present: true, claimedBy: actorA, claimedAt }
        : { present: true, claimedBy: actorB, claimedAt };
  const reader = [
    ev('restore-run-done-poll', { role: 'reader', op: 'get', wall: 210, seq: 1, params: { runId: 'run-1' }, result: { present: true, row: { id: 'run-1', status: 'done', createdBy: 'actor-a' } } }),
    ev('lock-read-882', { role: 'reader', op: 'get', wall: readWall, seq: 2, params: null, result: readResult }),
  ];
  const samples = sidecarNulls.map(w => ({ wall: w, lock: null }));
  return { writer, reader, samples, ...CTRL_IDENTITY };
}

function outboxScenario({ inserts = 'ok', claimsCount = 2, recipients = 2, committedWalls = [], matchingAfterWall = null, gateClosed = false, wrongRunKey = false, disappearance = null, errorInsert = false, passComplete = true }) {  const writerBoot = { event: 'proc-boot', gate: { smtpHostPresent: !gateClosed, mailFromPresent: true } };
  const writer = [
    ev('restore-run-start', { wall: 100, seq: 1, params: { runId: 'run-1', trigger: 'overwrite', createdBy: 'actor-a' }, changes: 1, lastInsertRowid: 7 }),
    ev('restore-run-terminal', { wall: 200, seq: 2, params: { outcome: 'done' }, changes: 1 }),
    ev('restore-run-trigger-read', { op: 'get', wall: 210, seq: 3, params: { runId: 'run-1' }, result: { present: true, trigger: 'workspace' } }),
    ev('restore-outcome-recipients', { op: 'all', wall: 215, seq: 4, result: { rowCount: recipients } }),
  ];
  const insertShape = i =>
    inserts === 'ok'
      ? { changes: 1, lastInsertRowid: 100 + i }
      : inserts === 'conflict'
        ? { changes: 0 }
        : { changes: 1 };
  const dedup = i => (wrongRunKey ? { runId: 'FOREIGN', rcpt: 'rcpt-' + i } : { runId: 'run-1', rcpt: 'rcpt-' + i });
  if (inserts !== 'none') {
    for (let i = 0; i < recipients; i++) {
      writer.push(
        ev('outbox-insert', {
          wall: 220 + i,
          seq: 5 + i,
          params: { id: 'ob-' + i, dedup: dedup(i), kind: 'restore_alert', rcpt: 'rcpt-' + i, outcome: 'done', runId: wrongRunKey ? 'FOREIGN' : 'run-1' },
          ...(errorInsert ? { error: true, changes: undefined } : insertShape(i)),
        }),
      );
    }
  }
  const reader = [
    ev('restore-run-done-poll', { role: 'reader', op: 'get', wall: 230, seq: 1, params: { runId: 'run-1' }, result: { present: true, row: { id: 'run-1', status: 'done' } } }),
    ev('outbox-claims-read', {
      role: 'reader',
      op: 'all',
      wall: 400,
      seq: 2,
      params: { likeRunId: 'run-1' },
      result: {
        rows: Array.from({ length: claimsCount }, (_, i) => ({
          id: 'ob-' + i,
          dedup: wrongRunKey ? { runId: 'FOREIGN', rcpt: 'rcpt-' + i } : { runId: 'run-1', rcpt: 'rcpt-' + i },
          kind: 'restore_alert',
          status: 'pending',
          attempt: 0,
          rcpt: 'rcpt-' + i,
          outcome: 'done',
        })),
      },
    }),
  ];
  const samples = [
    ...committedWalls.map(w => ({ wall: w, lock: null, outbox: { count: recipients, byStatus: { pending: recipients }, rows: Array.from({ length: recipients }, (_, i) => ({ id: 'ob-' + i, dedup: dedup(i), status: 'pending', attempt: 0, rcpt: 'rcpt-' + i })) } })),
    ...(disappearance
      ? [
          { wall: disappearance.from, lock: null, outbox: { count: recipients, byStatus: { pending: recipients }, rows: Array.from({ length: recipients }, (_, i) => ({ id: 'ob-' + i, dedup: dedup(i), status: 'pending', attempt: 0, rcpt: 'rcpt-' + i })) } },
          { wall: disappearance.to, lock: null, outbox: { count: 0, byStatus: {}, rows: [] } },
        ]
      : []),
    ...(matchingAfterWall
      ? [{ wall: matchingAfterWall, lock: null, outbox: { count: recipients, byStatus: { pending: recipients }, rows: Array.from({ length: recipients }, (_, i) => ({ id: 'ob-' + i, dedup: dedup(i), status: 'pending', attempt: 0, rcpt: 'rcpt-' + i })) } }]
      : []),
  ];
  if (passComplete) {
    for (let i = 0; i < recipients; i++) {
      writer.push(ev('outbox-due-select', { op: 'all', wall: 250, seq: 20 + i, result: { rows: [{ id: 'ob-' + i, status: 'pending', attempt: 0 }] } }));
      writer.push(ev('outbox-attempt-cas', { wall: 255 + i * 2, seq: 30 + i * 2, params: { id: 'ob-' + i, prevAttempt: 0 }, changes: 1 }));
      writer.push(ev('outbox-failed', { wall: 256 + i * 2, seq: 31 + i * 2, params: { id: 'ob-' + i }, changes: 1 }));
    }
  } else {
    writer.push(ev('outbox-due-select', { op: 'all', wall: 250, seq: 20, result: { rows: [{ id: 'ob-0', status: 'pending', attempt: 0 }] } }));
    writer.push(ev('outbox-attempt-cas', { wall: 255, seq: 21, params: { id: 'ob-0', prevAttempt: 0 }, changes: 1 }));
    /* no terminal update for ob-0 → unconfirmed finish → must be right-censored */
  }
  return { writer, reader, samples, ...CTRL_IDENTITY, writerBoot };
}

async function cmdControls() {
  const cases = [];
  /* ---- FLK-04 classifier controls (joinLock) ---- */
  cases.push({
    name: 'lock/clean-release (sidecar witness)',
    expect: 'clean-release',
    run: () => joinLock(lockScenario({ read882Claimed: false, readWall: 300, releaseWall: 250, sidecarNulls: [260] })),
  });
  cases.push({
    name: 'lock/late (own generation cleared after the actual read)',
    expect: 'late',
    run: () => joinLock(lockScenario({ readClaim: 'same', readWall: 300, releaseWall: 250, sidecarNulls: [500] })),
  });
  cases.push({
    name: 'lock/leak (done observed, no release CAS)',
    expect: 'leak',
    run: () => joinLock(lockScenario({ readClaim: 'same', readWall: 300, releaseWall: 0, withRelease: false })),
  });
  cases.push({
    name: 'lock/distinct (different holder at the actual read)',
    expect: 'distinct',
    run: () => joinLock(lockScenario({ readClaim: 'other', readWall: 300, releaseWall: 0, withRelease: false })),
  });
  cases.push({
    name: 'lock/visibility-indeterminate (committed before the read, read still saw a claim)',
    expect: 'visibility-indeterminate',
    run: () => joinLock(lockScenario({ readClaim: 'same', readWall: 300, releaseWall: 200, sidecarNulls: [250] })),
  });
  cases.push({
    name: 'lock/negative — empty event set must be refused (unclassified + problems)',
    expect: 'REFUSED',
    run: () => joinLock({ writer: [], reader: [], samples: [], ...CTRL_IDENTITY }),
  });

  /* ---- FLK-05 classifier controls (joinOutbox) ---- */
  cases.push({
    name: 'outbox/clean (2 claims committed before the actual read, identities exact, pass finished)',
    expect: 'clean',
    run: () => joinOutbox(outboxScenario({ committedWalls: [350] })),
  });
  cases.push({
    name: 'outbox/clean — witness = the actual read itself (sidecar sampling lag, real-world shape)',
    expect: 'clean',
    run: () => joinOutbox(outboxScenario({})),
  });
  cases.push({
    name: 'outbox/lag (read saw ZERO, matching committed rows only afterwards)',
    expect: 'lag',
    run: () => joinOutbox(outboxScenario({ claimsCount: 0, matchingAfterWall: 450 })),
  });
  cases.push({
    name: 'outbox/disabled-gate (SMTP env absent, zero enqueues, zero claims)',
    expect: 'disabled-gate',
    run: () => joinOutbox(outboxScenario({ gateClosed: true, inserts: 'none', claimsCount: 0 })),
  });
  cases.push({
    name: 'outbox/failed-enqueue (dedup conflict, changes=0, nothing committed)',
    expect: 'failed-enqueue',
    run: () => joinOutbox(outboxScenario({ inserts: 'conflict' })),
  });
  cases.push({
    name: 'outbox/failed-enqueue (producer statement error, nothing committed)',
    expect: 'failed-enqueue',
    run: () => joinOutbox(outboxScenario({ errorInsert: true })),
  });
  cases.push({
    name: 'outbox/wrong-identity (foreign run id on inserts and claim rows)',
    expect: 'wrong-identity',
    run: () => joinOutbox(outboxScenario({ wrongRunKey: true })),
  });
  cases.push({
    name: 'outbox/competing-consumer (matching rows positively removed before the read)',
    expect: 'competing-consumer',
    run: () => joinOutbox(outboxScenario({ disappearance: { from: 360, to: 380 }, claimsCount: 0 })),
  });
  cases.push({
    name: 'outbox/visibility-indeterminate (committed before the read, read saw fewer — stale view)',
    expect: 'visibility-indeterminate',
    run: () => joinOutbox(outboxScenario({ claimsCount: 0, committedWalls: [350] })),
  });
  cases.push({
    name: 'outbox/pass-right-censoring (due select without terminal updates → not confirmed)',
    expect: 'clean',
    mustAlso: j => !j.pass.confirmedFinish && j.pass.rightCensored.length > 0,
    run: () => joinOutbox(outboxScenario({ committedWalls: [350], passComplete: false })),
  });
  cases.push({
    name: 'outbox/negative — no events must be refused (missing decisive events)',
    expect: 'REFUSED',
    run: () => joinOutbox({ writer: [], reader: [], samples: [], ...CTRL_IDENTITY }),
  });

  /* ---- redaction guard control (T-156-01): raw email in a row must throw ---- */
  cases.push({
    name: 'redaction/negative — raw recipient email in a persisted row must be rejected',
    expect: 'THROWS',
    run: () => {
      assertRedacted({ note: 'claim for ow-outbox-op@test.local' });
      return 'did-not-throw';
    },
  });

  let failures = 0;
  for (const c of cases) {
    let out;
    try {
      out = c.run();
    } catch (e) {
      out = { threw: true, message: e.message };
    }
    let ok;
    let detail = '';
    if (c.expect === 'THROWS') ok = out?.threw === true;
    else if (c.expect === 'REFUSED') ok = out?.threw !== true && Array.isArray(out?.problems) && out.problems.length > 0 && out?.classification?.class === 'unclassified';
    else {
      ok = out?.threw !== true && out?.classification?.class === c.expect;
      if (ok && c.mustAlso) ok = c.mustAlso(out.join);
    }
    if (!ok) failures += 1;
    detail = out?.threw ? `threw: ${out.message}` : `class=${out?.classification?.class ?? 'n/a'}`;
    console.error(`  ${ok ? 'PASS' : 'FAIL'} ${c.name}${c.expect !== 'REFUSED' && c.expect !== 'THROWS' ? ` → expected ${c.expect}` : ''} [${detail}]`);
  }
  if (failures > 0) {
    console.error(`CONTROLS_FAILED ${failures}/${cases.length} control(s) misbehaved — classifiers or redaction guards are untrustworthy`);
    process.exit(1);
  }
  console.log(`CONTROLS_OK (${cases.length}/${cases.length} synthetic classifier + redaction controls passed; no fixtures launched, no ledger rows written — zero proof credit by construction)`);
}

/* --------------------------- audit-calibration -------------------------
   No-launch audit: everything is checked from the append-only ledger plus
   live byte attestations. Synthetic/control rows earn zero credit. */
async function cmdAuditCalibration(args = []) {
  let flag = null;
  const idx = args.indexOf('--boundary');
  if (idx !== -1) {
    flag = args[idx + 1];
    if (!flag || !BOUNDARIES[flag]) {
      console.error('usage: driver.mjs audit-calibration [--boundary FLK-04|FLK-05]');
      process.exit(2);
    }
  }
  const ledger = readLedger();
  if (!ledger || ledger.corruptLine) {
    console.error('calibration.jsonl missing or corrupt — nothing to audit');
    process.exit(1);
  }
  const rows = ledger.rows;
  if (rows.some(r => !CALIBRATION_KINDS.has(r.kind))) {
    console.error('AUDIT_FAILED: calibration ledger carries non-allowlisted row kinds');
    process.exit(1);
  }
  const live = {
    anchor: await gitAnchorDiff(),
    testSha: fileDigest(path.join(REPO_ROOT, TEST_FILE)),
    helperSha: fileDigest(path.join(REPO_ROOT, HELPER_FILE)),
  };
  const ids = new Set();
  for (const r of rows) {
    if (r.calibrationId) {
      if (ids.has(r.calibrationId)) {
        console.error(`AUDIT_FAILED: duplicate calibrationId ${r.calibrationId}`);
        process.exit(1);
      }
      ids.add(r.calibrationId);
    }
    try {
      assertRedacted(r);
    } catch (e) {
      console.error(`AUDIT_FAILED: redaction violation in ledger row (${e.message})`);
      process.exit(1);
    }
  }
  if (!live.anchor.clean) {
    console.error(`AUDIT_FAILED: ${live.anchor.err} — audit requires anchor-equivalent bytes`);
    process.exit(1);
  }
  if (live.testSha !== FROZEN_TEST_SHA256 || live.helperSha !== FROZEN_HELPER_SHA256) {
    console.error('AUDIT_FAILED: test/helper bytes differ from the frozen anchor attestations — calibration is void');
    process.exit(1);
  }

  const auditBoundary = boundaryFlag => {
    const spec = BOUNDARIES[boundaryFlag];
    const cal = rows.filter(r => r.kind === 'calibration' && r.boundary === boundaryFlag);
    const controls = rows.filter(r => r.kind === 'control');
    const problems = [];
    if (cal.length !== 1) problems.push(`expected exactly one calibration series for ${boundaryFlag}, found ${cal.length}`);
    const row = cal[0];
    if (row) {
      if (JSON.stringify(row.argv) !== JSON.stringify(exactArgv(spec.caseName))) problems.push('argv does not match the exact anchored launch for this boundary');
      if (!row.attest?.anchorDiffClean) problems.push('row attests a non-anchor-equivalent tree');
      if (row.attest?.testSha256 !== live.testSha || row.attest?.helperSha256 !== live.helperSha) problems.push('row fixture digests disagree with live bytes');
      if (!row.reference?.tap?.matched || row.reference?.exit?.code !== 0) problems.push('uninstrumented reference is not a valid passing named result');
      if (!row.fallback?.tap?.matched || row.fallback?.exit?.code !== 0) problems.push('fallback run is not a valid passing named result');
      if (!row.reference?.gaps?.length) problems.push('passive gap record missing — fallback not justified (D-02)');
      if (!row.baselineEquivalence || typeof row.baselineEquivalence.overheadMs !== 'number') problems.push('baseline equivalence / overhead attestation missing');
      const j = row.join ?? {};
      const obs = row.observer ?? {};
      if (boundaryFlag === 'FLK-04') {
        if (!j.actualLockRead882 || j.actualLockRead882.result?.present !== true) problems.push('unjoined actual :882 read (no real reader read with its result)');
        if (!j.releaseCommitVisibility) problems.push('missing release visibility (no independent committed-release observation)');
        if (!j.actualDoneRead) problems.push('unjoined actual done read');
        if (!j.claimGeneration || j.claimGeneration.claimedByDigest === null) problems.push('missing claim generation identity');
        if (!j.releaseCas) problems.push('missing release CAS result');
        if (!j.doneCas) problems.push('missing terminal done CAS');
        if (!j.dbIdentity || j.dbIdentity.dev === null) problems.push('missing DB device/inode/canonical-path identity');
        if (!j.writerProc || j.writerProc.start === null) problems.push('missing writer process identity');
        if (!j.readerProc || j.readerProc.start === null) problems.push('missing reader process identity');
        if (!j.inProcessCompletion?.observed) problems.push('in-process completion not demonstrated');
        if (!j.routeRunIdDigest) problems.push('route-returned run id not joined');
      }
      if (boundaryFlag === 'FLK-05') {
        if (!j.gate || j.gate.effective == null || !j.gate.evidence) problems.push('unknown effective MAILER gate — cannot count as clean');
        if (!j.actualDoneRead) problems.push('unjoined actual done read (:1001)');
        if (!j.claimsRead || typeof j.claimsRead.count !== 'number') problems.push('unjoined actual claims read (:1002)');
        if (!j.pass || (!j.pass.confirmedFinish && (j.pass.rightCensored ?? []).length === 0)) problems.push('pass coverage missing (neither confirmed finish nor right-censoring recorded)');
        if (typeof j.expectedRecipients !== 'number') problems.push('expected recipient claim set not recorded');
        if (!j.inserts || !Array.isArray(j.inserts) || j.inserts.length === 0) problems.push('outbox insert attempts/results not recorded');
        if (!j.routeRunIdDigest) problems.push('route-returned run id not joined');
        if (!j.dbIdentity || j.dbIdentity.dev === null) problems.push('missing DB device/inode/canonical-path identity');
      }
      const c = row.classification ?? {};
      if (!c.class || c.class === 'unclassified') problems.push('lifecycle not classified');
      if (!row.coverage || !Array.isArray(row.coverage.unknown) || !Array.isArray(row.coverage.rightCensored)) problems.push('coverage/unknown/right-censored fields missing (attribution must be explicit)');
      const cov = row.coverage?.plane ?? {};
      for (const k of ['writerInProcess', 'readerActual', 'committedVisibility']) {
        if (!cov[k] || cov[k] === 'absent') problems.push(`capture plane ${k} absent`);
      }
      if (typeof obs.samplingErrors !== 'number' || typeof obs.droppedMarkers !== 'number') problems.push('observer-effect assessment incomplete (sampling errors / dropped markers)');
      if (obs.droppedMarkers !== 0) problems.push('capture dropped decisive markers');
      if (obs.childrenClean !== true) problems.push('owned cleanup not attested (live children or missing preload exit rows)');
      if (!Array.isArray(row.problems) || row.problems.length !== 0) problems.push('row itself carries unresolved problems');
      if (!row.attest?.protocol || row.protocol?.includes('P5') !== true) problems.push('P5 experiment-row declaration missing');
    }
    /* Controls can never satisfy a boundary audit — they are counted but
       carry zero proof credit. */
    return { problems, controlCount: controls.length };
  };

  const wanted = flag ? [flag] : ['FLK-04', 'FLK-05'];
  let allOk = true;
  const controlCount = rows.filter(r => r.kind === 'control').length;
  for (const b of wanted) {
    const { problems } = auditBoundary(b);
    if (problems.length > 0) {
      allOk = false;
      console.error(`AUDIT ${b}: FAILED`);
      for (const p of problems) console.error(`  - ${p}`);
    } else {
      const row = rows.find(r => r.kind === 'calibration' && r.boundary === b);
      console.error(`AUDIT ${b}: OK (calibrationId=${row.calibrationId}, classification=${row.classification.class}, overhead=${row.baselineEquivalence.overheadMs}ms)`);
    }
  }
  if (!allOk) process.exit(1);
  if (flag) {
    console.log('BOUNDARY_CAPTURE_OK');
  } else {
    console.log(`CAPTURE_OK (both boundaries calibrated from real joined original cases; ${controlCount} control rows carry zero proof credit)`);
  }
  process.exit(0);
}

/* ------------------------- frozen interface stubs ---------------------- */

const STUB_VERBS = new Set([
  'diagnose', 'audit-diagnosis', 'contrast', 'audit-contrast', 'proof', 'audit-proof',
  'audit-fix-step', 'qualify', 'audit-closure',
]);

const USAGE = `Phase 156 diagnostics driver — frozen cross-wave interface

Implemented this wave:
  calibrate --boundary FLK-04|FLK-05   one bounded calibration series (reference + one preload fallback)
  audit-calibration [--boundary X]     no-launch audit; BOUNDARY_CAPTURE_OK / CAPTURE_OK
  controls                             synthetic classifier controls (no product launches)

Frozen for later waves (exit 2 until their vertical slice lands):
  diagnose --cycle 1|2 · audit-diagnosis [--decisions|--boundary ID --require-route]
  contrast --boundary ID --side red|green · audit-contrast --boundary ID
  proof --boundary ID --batch ID · audit-proof --boundary ID --batch ID
  audit-fix-step --step 1|2 · qualify · audit-closure

Usage exits 2; unmet checks exit nonzero.`;

async function main() {
  const [, , verb, ...args] = process.argv;
  if (!verb || verb === '--help' || verb === '-h') {
    console.error(USAGE);
    process.exit(2);
  }
  if (verb === 'calibrate') return cmdCalibrate(args);
  if (verb === 'audit-calibration') return cmdAuditCalibration(args);
  if (verb === 'controls') return cmdControls();
  if (STUB_VERBS.has(verb)) {
    console.error(`${verb}: frozen interface only — implemented when its vertical slice lands (PLAN <interfaces>)`);
    process.exit(2);
  }
  console.error(USAGE);
  process.exit(2);
}

main().catch(err => {
  console.error(`driver error: ${err?.stack ?? err}`);
  process.exit(1);
});
