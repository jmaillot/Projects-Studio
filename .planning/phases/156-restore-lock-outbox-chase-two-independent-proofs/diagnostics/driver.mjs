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
import Buffer from 'node:buffer';
import console from 'node:console';
import process from 'node:process';
import { clearTimeout, setTimeout } from 'node:timers';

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

const { CASE_LOCK, FIXTURE_DIR_PREFIX, hashId, assertRedacted, joinLock, escapeRe } = await import(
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
/* Historical provenance retained verbatim at its Git coordinate: this template
   documents the marker-overlay design that was superseded by the strict D-15/D21
   no-shipped-byte posture (the strings below are recorded referents only — the
   overlay was never applied to shipped bytes). Referenced by name below so the
   historical bytes remain present without re-enabling instrumentation. */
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
  const child = spawn(argv[0] === 'node' ? process.execPath : argv[0], argv.slice(1), {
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
    let names;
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
      let sample;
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

/* ==========================================================================
   Wave 2 — bounded diagnosis (P6): diagnose / audit-diagnosis / decide
   Predeclared in 156-ROUTE.md BEFORE any launch; ledger evidence/attempts.jsonl
   is append-only: intent BEFORE invocation, first raw outcome BEFORE
   interpretation, P5 fields everywhere, diagnosis budget only (never proof).
   ========================================================================== */

const ATTEMPTS = path.join(EVIDENCE_DIR, 'attempts.jsonl');
const ROUTE_MD = path.join(PHASE_DIR, '156-ROUTE.md');
const HISTORICAL_MD = path.join(PHASE_DIR, '156-HISTORICAL.md');
const FLK03_MD = path.join(
  REPO_ROOT, '.planning', 'milestones', 'v3.23-phases',
  '154-evidence-intake-proof-protocol', 'evidence', 'FLK-03.md',
);
const FLK03_SPILL_MARKER = '<!-- phase-156-spillover-record -->';

const ATTEMPT_KINDS = new Set(['intent', 'outcome', 'classified', 'route', 'decision', 'cycle-complete']);
const DECISION_KINDS = new Set(['accept-exception', 'provide-historical-trace', 'keep-open']);
/* Predeclared loaded replays (normal runner settings, NO selectors) — must match
   156-ROUTE.md's predeclaration byte for byte. */
const LOADED_ARGV = {
  1: ['npm', 'test'],
  2: ['node', '--test', '--test-concurrency=2', '--test-timeout=120000', 'test/restore-overwrite.test.mjs', 'test/restore-instance.test.mjs'],
};
const ISOLATED_CAP_PER_CYCLE = 15;
const ISOLATED_CAP_TOTAL = 30;
const CYCLE_CAP = 2;

/* Mechanism vocabulary: which frozen classifier classes NAME a supported
   mechanism per boundary (route `fix`); everything else on a red is
   inconclusive attribution → `owner-review`, never `fix` (D-10). */
const MECHANISM_BY_CLASS = {
  'FLK-04': {
    late: 'late: same-generation release committed only after the actual :882 read',
    leak: 'leak: same generation held through observed in-process completion with no release CAS',
    distinct: 'distinct: a different holder generation was present at the actual :882 read',
  },
  'FLK-05': {
    lag: 'lag: matching committed claims became visible only after the actual :1002 read',
    'failed-enqueue': 'failed-enqueue: producer insert attempts did not commit (zero changes or statement error)',
    'disabled-gate': 'disabled-gate: effective MAILER gate closed at boot (claims attributable to gating)',
    'wrong-identity': 'wrong-identity: claims keyed to a foreign run identity at the actual read',
    'competing-consumer': 'competing-consumer: matching committed rows positively identified as removed before the read',
  },
};

function readAttempts() {
  if (!fs.existsSync(ATTEMPTS)) return { rows: [] };
  const rows = [];
  for (const line of fs.readFileSync(ATTEMPTS, 'utf8').split('\n')) {
    if (!line.trim()) continue;
    let row;
    try {
      row = JSON.parse(line);
    } catch {
      return { rows, corruptLine: true };
    }
    rows.push(row);
  }
  return { rows };
}

/* Suite-level TAP or spec reporter: find the exact named case at ANY test
   number, plus the run summary and the other failures (run-level anomalies,
   recorded, never chased — scope boundary). npm test / plain `node --test`
   emit the spec reporter (✔/✖ + `ℹ` summary) under Node 24; the isolated
   exact-name launcher pins `--test-reporter=tap`. */
function parseNamedCaseInSuite(stdout, caseName) {
  const lines = stdout.split('\n');
  const esc = escapeRe(caseName);
  const tapRe = new RegExp(`^(not ok|ok)\\s+\\d+\\s+-\\s+${esc}(?:\\s+#.*)?$`);
  const specRe = new RegExp(`^[✔✖]\\s+${esc}(?:\\s+\\([0-9.]+\\s*(?:ms|s)\\))?\\s*$`);
  let idx = -1;
  let reporter = null;
  let okLine = false;
  let skipped = false;
  for (let i = 0; i < lines.length; i++) {
    const t = lines[i].trim();
    if (tapRe.test(t)) {
      idx = i; reporter = 'tap'; okLine = t.startsWith('ok '); skipped = /# SKIP/.test(t);
      break;
    }
    if (specRe.test(t)) {
      idx = i; reporter = 'spec'; okLine = t.startsWith('✔'); skipped = false;
      break;
    }
  }
  let block = null;
  if (idx !== -1 && !okLine) {
    block = [lines[idx].trim()];
    for (let i = idx + 1; i < lines.length && block.length < 30; i++) {
      const t = lines[i].trim();
      if (!t) continue;
      if (/^(ok|not ok)\s+\d+\s+-\s/.test(t) || t.startsWith('# tests') || /^ℹ\s+tests\b/.test(t) || /^[✔✖]\s/.test(t)) break;
      block.push(t);
    }
  }
  const summary = {};
  for (const l of lines) {
    let m = l.match(/^# (tests|pass|fail|skipped|cancelled|todo)\s+(\d+)/);
    if (!m) m = l.trim().match(/^ℹ\s+(tests|pass|fail|skipped|cancelled|todo)\s+(\d+)/);
    if (m) summary[m[1]] = Number(m[2]);
  }
  const notOkLines = [];
  for (const l of lines) {
    const t = l.trim();
    if (/^not ok\s+\d+\s+-\s/.test(t)) notOkLines.push(t.replace(/^not ok\s+\d+\s+-\s+/, '').slice(0, 80));
    else if (/^✖\s+/.test(t)) notOkLines.push(t.replace(/^✖\s+/, '').replace(/\s+\([0-9.]+\s*(?:ms|s)\)$/, '').slice(0, 80));
  }
  return {
    reporter,
    found: idx !== -1,
    ok: idx !== -1 && okLine,
    skipped,
    summary,
    notOkCount: notOkLines.length,
    notOkNames: notOkLines,
    failureBlock: block,
  };
}

function mechanismFor(boundary, classClass, join) {
  if (boundary === 'FLK-05' && classClass !== 'clean-release' && classClass !== 'clean') {
    const j = join ?? {};
    const race =
      j.claimsRead &&
      typeof j.expectedRecipients === 'number' &&
      j.claimsRead.count < j.expectedRecipients &&
      Array.isArray(j.inserts) &&
      j.inserts.length > 0 &&
      j.inserts.every(i => i.wall >= j.claimsRead.wall) &&
      j.actualDoneRead &&
      j.actualDoneRead.wall <= j.claimsRead.wall;
    if (race) {
      return {
        name: 'done-poll-precedes-enqueue-completion',
        inconclusive: false,
        evidence:
          `terminal done CAS (wall ${j.actualDoneRead.wall}) and the actual :1002 read (wall ${j.claimsRead.wall}, saw ${j.claimsRead.count}/${j.expectedRecipients}) precede every enqueue insert (walls ${j.inserts.map(i => i.wall).join(', ')}) — the done poll resolves before the per-recipient enqueue loop finishes`,
      };
    }
  }
  const name = MECHANISM_BY_CLASS[boundary]?.[classClass];
  if (name) return { name, inconclusive: false, evidence: `frozen classifier class "${classClass}" on the joined statement planes` };
  return { name: null, inconclusive: true, evidence: `classification "${classClass}" does not name a supported mechanism for ${boundary} — inconclusive attribution is owner-review, not fix (D-10)` };
}

function diagnosisPreconditions() {
  const problems = [];
  const ledger = readLedger();
  if (!ledger || ledger.corruptLine || !ledger.rows.some(r => r.kind === 'calibration')) {
    problems.push('calibration.jsonl missing/corrupt — diagnosis requires CAPTURE_OK for both boundaries');
  } else {
    for (const b of ['FLK-04', 'FLK-05']) {
      const cal = ledger.rows.filter(r => r.kind === 'calibration' && r.boundary === b);
      if (cal.length !== 1 || cal[0].classification?.class === 'unclassified') {
        problems.push(`boundary ${b} lacks its one joined calibration series (CAPTURE_OK precondition)`);
      }
    }
  }
  const routeText = safeRead(ROUTE_MD);
  for (const [marker, what] of PREDECLARATION_MARKERS) {
    if (!routeText.includes(marker)) problems.push(`156-ROUTE.md predeclaration marker missing (${what})`);
  }
  const histText = safeRead(HISTORICAL_MD);
  for (const [marker, what] of HISTORICAL_MARKERS) {
    if (!histText.includes(marker)) problems.push(`156-HISTORICAL.md provenance marker missing (${what})`);
  }
  return problems;
}

function safeRead(p) {
  try {
    return fs.readFileSync(p, 'utf8');
  } catch {
    return '';
  }
}

const PROTOCOL_CITE = PROTOCOL_REL;
const PREDECLARATION_MARKERS = [
  ['## Predeclared budget (D-04', 'predeclared budget section'],
  ['`npm test`', 'cycle 1 loaded command'],
  ['node --test --test-concurrency=2 --test-timeout=120000 test/restore-overwrite.test.mjs test/restore-instance.test.mjs', 'cycle 2 loaded command'],
  ['15 fresh exact-name invocations per still-open boundary', 'per-cycle isolated cap'],
  ['30 isolated launches', 'total isolated cap'],
  ['2 completed cycles', 'cycle cap'],
  ['alternating FLK-04 then FLK-05', 'isolated alternation order'],
  ['`fix`', 'route state fix'],
  ['`owner-review`', 'route state owner-review'],
  ['`exception`', 'route state exception'],
  ['`keep-open`', 'route state keep-open'],
  [PROTOCOL_REL, 'protocol citation (P8)'],
];

void SERVER_PATCH_TEMPLATE; /* historical referent only — never executed, never applied */
const HISTORICAL_MARKERS = [
  ['not recorded in cited archive', 'explicitly unknown historical coordinates (FLK-04 SHA, FLK-05 SHA, FLK-05 isolated selector)'],
  ['91f0fc8f17d33a61ff33d4a0232fbc09da882537', 'milestone baseline anchor'],
  ['feefd23bc89e2b1f714a3b557de7074cfdb407f3', 'ordinary-gate comparison reference (kept separate)'],
  ['NOT this red\'s provenance', 'D-89 provenance fence'],
  ['is NOT the FLK-04 identity', 'Phase 153 DR-label provenance fence'],
  ['TWO distinct reds', 'FLK-05 reds kept distinct'],
];

function appendSpilloverIfMatching({ stdout, cycle, attemptId, stdoutSha }) {
  const has35055 = /EADDRINUSE[^\n]*35055/.test(stdout) || /35055[^\n]*EADDRINUSE/.test(stdout);
  if (!has35055) return false;
  const groupsNamed = parseNamedCaseInSuite(stdout, 'dead-mapping survival: the mapping row SURVIVES workspace deletion and the reboot WARNS naming the pair (D-82-6)');
  const text =
    `- ${new Date().toISOString()} (Phase 156 diagnosis, loaded replay cycle ${cycle}): matching \`:35055\` spillover observed — \`EADDRINUSE 127.0.0.1:35055\` appeared during the loaded replay on anchor-equivalent bytes (91f0fc8f); groups-config-api dead-mapping survival case red: ${groupsNamed.found && !groupsNamed.ok ? 'yes' : `not directly (not-ok cases in run: ${groupsNamed.notOkCount})`}. Capture-only per D-18: no discriminator, no reclassification, no additional runs for that chase — Phase 155's keep-open route owns FLK-03. Sanitized evidence: attempts.jsonl attempt ${attemptId}, stdout sha256 ${stdoutSha} (raw scratch is private/non-durable).\n`;
  const current = safeRead(FLK03_MD);
  if (current.includes(FLK03_SPILL_MARKER)) return false; // record once
  fs.appendFileSync(FLK03_MD, `\n${FLK03_SPILL_MARKER}\n${text}`);
  return true;
}

async function cmdDiagnose(args = []) {
  const idx = args.indexOf('--cycle');
  if (idx === -1 || !args[idx + 1]) {
    console.error('usage: driver.mjs diagnose --cycle 1|2');
    process.exit(2);
  }
  const cycle = Number(args[idx + 1]);
  if (cycle !== 1 && cycle !== 2) process.exit(2);

  /* Preconditions: anchor-equivalent bytes, frozen fixtures, CAPTURE_OK, and
     the ROUTE/HISTORICAL predeclaration markers (P6 — predeclare first). */
  const anchor = await gitAnchorDiff();
  if (!anchor.clean) {
    console.error(`FATAL: ${anchor.err} (anchor ${ANCHOR}) — diagnosis must run on anchor-equivalent bytes`);
    process.exit(1);
  }
  const testSha = fileDigest(path.join(REPO_ROOT, TEST_FILE));
  const helperSha = fileDigest(path.join(REPO_ROOT, HELPER_FILE));
  if (testSha !== FROZEN_TEST_SHA256 || helperSha !== FROZEN_HELPER_SHA256) {
    console.error('FATAL: test/helper bytes drifted from the frozen anchor attestations — diagnosis refused (D-15)');
    process.exit(1);
  }
  const pre = diagnosisPreconditions();
  if (pre.length > 0) {
    console.error('FATAL: diagnosis preconditions unmet:\n  - ' + pre.join('\n  - '));
    process.exit(1);
  }
  const attest = {
    anchor: ANCHOR,
    anchorDiffClean: true,
    testSha256: testSha,
    helperSha256: helperSha,
    preloadSha256: fileDigest(PRELOAD_PATH),
    protocol: PROTOCOL_CITE,
    node: process.version,
    platform: `${process.platform}/${process.arch}`,
  };

  const ledger = readAttempts();
  if (ledger.corruptLine) {
    console.error('FATAL: attempts.jsonl has a corrupt line — append-only ledger must stay parseable');
    process.exit(1);
  }
  const rows = ledger.rows;
  const routes = {};
  for (const r of rows) if (r.kind === 'route') routes[r.boundary] = r;
  const doneCycles = new Set(rows.filter(r => r.kind === 'cycle-complete').map(r => r.cycle));
  if (doneCycles.has(cycle)) {
    console.error(`FATAL: cycle ${cycle} is already completed — exactly one diagnosis step per cycle, no rerun`);
    process.exit(1);
  }
  if (cycle === 2 && !doneCycles.has(1)) {
    console.error('FATAL: cycle 1 is not completed — cycles run in order');
    process.exit(1);
  }
  const cycleIso = { 'FLK-04': 0, 'FLK-05': 0 };
  const totalIso = { 'FLK-04': 0, 'FLK-05': 0 };
  for (const r of rows) {
    if (r.kind === 'outcome' && r.slotKind === 'isolated' && r.slotConsumed) {
      totalIso[r.boundary] += 1;
      if (r.cycle === cycle) cycleIso[r.boundary] += 1;
    }
  }

  /* Owned stale-debris cleanup (both prefixes) — same rule as calibration. */
  const procStartMs = Date.now();
  let staleCleaned = 0;
  for (const prefix of [...new Set(Object.values(BOUNDARIES).map(b => b.dirPrefix))]) {
    for (const name of fs.readdirSync(os.tmpdir())) {
      if (!name.startsWith(prefix)) continue;
      try {
        const st = fs.statSync(path.join(os.tmpdir(), name));
        if (st.mtimeMs < procStartMs - 1000) {
          fs.rmSync(path.join(os.tmpdir(), name), { recursive: true, force: true });
          staleCleaned += 1;
        }
      } catch {
        /* leave what we cannot stat */
      }
    }
  }

  /* ------------------------- loaded attempt (shared) ---------------------- */
  const loadedId = `diag-c${cycle}-loaded-${process.pid}`;
  const loadedArgv = LOADED_ARGV[cycle];
  if (JSON.stringify(loadedArgv).includes('35055')) {
    console.error('FATAL: forced :35055 detected in predeclared argv — forbidden');
    process.exit(1);
  }
  appendRow(ATTEMPTS, {
    kind: 'intent',
    attemptId: loadedId,
    cycle,
    boundary: 'shared',
    slotKind: 'loaded',
    argv: loadedArgv,
    traced: false,
    wall: new Date().toISOString(),
    attest: { ...attest, staleDebrisCleanedAtStart: staleCleaned },
    hypothesis:
      cycle === 1
        ? 'cycle 1: ordinary full-suite concurrency-2 load recreates the historical contention class for either boundary (fresh natural red at the exact named cases)'
        : 'cycle 2: overlapping two-file restore load recreates the contention class with recorded worker overlap',
    discriminator: 'FLK-04 late/leak/distinct/visibility-indeterminate · FLK-05 lag/failed-enqueue/disabled-gate/wrong-identity/competing-consumer (D-05/D-20 inputs)',
    countsToward: 'diagnosis-budget(P6) — no qualification credit',
    protocol: PROTOCOL_CITE,
  });
  console.log(`[diagnose c${cycle}] loaded replay: ${loadedArgv.join(' ')}`);
  const rawDir = fs.mkdtempSync(path.join(os.tmpdir(), 'phase156-raw-diag-loaded-'));
  const samplers = {
    'FLK-04': new FixtureSampler({ rawDir, dirPrefix: BOUNDARIES['FLK-04'].dirPrefix, sampleFn: sampleFnFor('FLK-04'), hardMs: cycle === 1 ? 2_400_000 : 1_200_000, label: 'loaded-sidecar-lock' }),
    'FLK-05': new FixtureSampler({ rawDir, dirPrefix: BOUNDARIES['FLK-05'].dirPrefix, sampleFn: sampleFnFor('FLK-05'), hardMs: cycle === 1 ? 2_400_000 : 1_200_000, label: 'loaded-sidecar-outbox' }),
  };
  for (const s of Object.values(samplers)) s.start();
  const exit = await spawnAttempt({ argv: loadedArgv, rawDir, label: 'loaded', traced: false, timeoutMs: cycle === 1 ? 1_800_000 : 900_000 });
  for (const s of Object.values(samplers)) s.markAttemptExit();
  await new Promise(r => setTimeout(r, 800));
  for (const s of Object.values(samplers)) s.stop('attempt-complete');
  const stdout = fs.readFileSync(exit.stdoutFile, 'utf8');
  const stdoutSha = fileDigest(exit.stdoutFile);
  const spillover = appendSpilloverIfMatching({ stdout, cycle, attemptId: loadedId, stdoutSha });

  for (const boundary of ['FLK-04', 'FLK-05']) {
    const spec = BOUNDARIES[boundary];
    const named = parseNamedCaseInSuite(stdout, spec.caseName);
    const stopped = Boolean(routes[boundary]);
    const outcome = {
      kind: 'outcome',
      attemptId: loadedId,
      cycle,
      boundary,
      slotKind: 'loaded',
      wall: new Date().toISOString(),
      exit: { code: exit.code, signal: exit.signal, durationMs: exit.durationMs, startedWall: exit.startedWall, endedWall: exit.endedWall },
      tap: {
        found: named.found,
        matched: named.ok && !named.skipped,
        summary: named.summary,
        notOkCount: named.notOkCount,
        notOkNames: named.notOkNames,
      },
      failureBlock: named.failureBlock ?? null,
      stdoutSha256: stdoutSha,
      stderrSha256: fileDigest(exit.stderrFile),
      attribution: {
        mode: 'uninstrumented-passive',
        sidecar: {
          samples: samplers[boundary].samples,
          samplingErrors: samplers[boundary].samplingErrors,
          stopReason: samplers[boundary].stopReason,
          fixtureDirsSeen: samplers[boundary].seen.size,
        },
        classification: 'unattributed (loaded replay is uninstrumented by predeclaration)',
      },
      workerOverlap: {
        byConstruction: 'runner concurrency 2 over the predeclared file set',
        observed: samplers[boundary].seen.size > 0 ? `${samplers[boundary].seen.size} fixture dir(s) of this boundary sampled concurrently` : 'none observed',
        proved: samplers[boundary].seen.size > 1 ? 'yes (multiple fixture dirs concurrently alive)' : 'unproved (single or zero fixture dir observed)',
      },
      incidental: stopped,
      slotConsumed: !stopped,
      flk03SpilloverRecorded: boundary === 'FLK-04' ? spillover : undefined,
      category: named.found ? (named.ok && !named.skipped ? 'clean' : 'matching-red') : 'anomalous',
      countsToward: stopped ? 'none (stopped boundary — incidental run, no slot)' : 'diagnosis-budget(P6)',
      protocol: PROTOCOL_CITE,
    };
    assertRedacted(outcome);
    appendRow(ATTEMPTS, outcome);
    console.log(
      `[diagnose c${cycle}] loaded ${boundary}: ${outcome.category}${outcome.incidental ? ' (incidental, boundary already stopped)' : ''} — notOkInRun=${named.notOkCount}, overlap=${outcome.workerOverlap.proved}`,
    );
  }

  /* --------------------- isolated expansion (alternating) ----------------- */
  const order = ['FLK-04', 'FLK-05']; // predeclared alternation: FLK-04 first
  let turn = 0;
  const routesNow = { ...routes };
  let seq = rows.filter(r => r.kind === 'intent' && r.slotKind === 'isolated').length;
  while (true) {
    const open = order.filter(b => !routesNow[b] && cycleIso[b] < ISOLATED_CAP_PER_CYCLE && totalIso[b] < ISOLATED_CAP_TOTAL);
    if (open.length === 0) break;
    let boundary = null;
    for (let k = 0; k < 2; k++) {
      const cand = order[(turn + k) % 2];
      if (open.includes(cand)) {
        boundary = cand;
        break;
      }
    }
    turn = (order.indexOf(boundary) + 1) % 2;
    seq += 1;
    const res = await isolatedAttempt({ cycle, boundary, seq, attest });
    cycleIso[boundary] += 1;
    totalIso[boundary] += 1;
    if (res.stop && res.stop.route) {
      routesNow[boundary] = res.stop;
      console.log(`[diagnose c${cycle}] ${boundary} STOP: ${res.stop.route} (${res.stop.stopReason})`);
    }
    if (totalIso[boundary] >= ISOLATED_CAP_TOTAL && !routesNow[boundary]) {
      routesNow[boundary] = appendRoute({
        boundary,
        route: 'owner-review',
        stopReason: 'budget-expiry (isolated cap 30 reached)',
      });
      console.log(`[diagnose c${cycle}] ${boundary} STOP: owner-review (budget-expiry at 30 isolated)`);
    }
  }

  appendRow(ATTEMPTS, {
    kind: 'cycle-complete',
    cycle,
    wall: new Date().toISOString(),
    counts: {
      'FLK-04': { loaded: 1, isolatedThisCycle: cycleIso['FLK-04'], isolatedTotal: totalIso['FLK-04'], route: routesNow['FLK-04']?.route ?? 'open' },
      'FLK-05': { loaded: 1, isolatedThisCycle: cycleIso['FLK-05'], isolatedTotal: totalIso['FLK-05'], route: routesNow['FLK-05']?.route ?? 'open' },
    },
    protocol: PROTOCOL_CITE,
  });

  /* End of the earlier-of horizon: after cycle 2 every still-open boundary
     stops at its cap and goes IMMEDIATELY to the owner (P6), never auto-close. */
  if (cycle === CYCLE_CAP) {
    for (const boundary of order) {
      if (!routesNow[boundary]) {
        routesNow[boundary] = appendRoute({
          boundary,
          route: 'owner-review',
          stopReason: 'budget-expiry (earlier-of horizon: 2 completed cycles)',
        });
        console.log(`[diagnose c${cycle}] ${boundary} STOP: owner-review (budget-expiry, 2 completed cycles)`);
      }
    }
  }

  for (const boundary of order) {
    const r = routesNow[boundary];
    console.log(`[diagnose c${cycle}] ${boundary}: isolated ${cycleIso[boundary]}/${ISOLATED_CAP_PER_CYCLE} this cycle, ${totalIso[boundary]}/${ISOLATED_CAP_TOTAL} total → ${r ? `${r.route} (${r.stopReason})` : 'open (budget remains)'}`);
  }
  console.log(`DIAGNOSIS_STEP_OK cycle=${cycle}`);
}

async function isolatedAttempt({ cycle, boundary, seq, attest }) {
  const spec = BOUNDARIES[boundary];
  const joinFn = boundary === 'FLK-04' ? joinLock : joinOutbox;
  const attemptId = `diag-c${cycle}-${boundary}-iso-${String(seq).padStart(2, '0')}-${process.pid}`;
  const argv = exactArgv(spec.caseName);
  appendRow(ATTEMPTS, {
    kind: 'intent',
    attemptId,
    cycle,
    boundary,
    slotKind: 'isolated',
    argv,
    traced: true,
    wall: new Date().toISOString(),
    attest,
    hypothesis: `reproduce the ${boundary} historical red at the exact named case under instrumentation so any red is attributable (fresh natural red = P1 fail-first evidence)`,
    discriminator: MECHANISM_BY_CLASS[boundary]
      ? `frozen vocabulary + named-mechanism mapping (${Object.keys(MECHANISM_BY_CLASS[boundary]).join('/')})`
      : 'frozen classifier vocabulary',
    countsToward: 'diagnosis-budget(P6)',
    protocol: PROTOCOL_CITE,
  });
  const rawDir = fs.mkdtempSync(path.join(os.tmpdir(), 'phase156-raw-diag-iso-'));
  const sampler = new FixtureSampler({
    rawDir,
    dirPrefix: spec.dirPrefix,
    sampleFn: sampleFnFor(boundary),
    preloadFile: path.join(rawDir, 'events-preload.jsonl'),
    assertionSig: spec.assertionSig,
    hardMs: 180_000,
    label: 'iso-sidecar',
  });
  sampler.start();
  const exit = await spawnAttempt({ argv, rawDir, label: 'attempt', traced: true, boundary, timeoutMs: 240_000 });
  sampler.markAttemptExit();
  await new Promise(r => setTimeout(r, 600));
  sampler.stop('attempt-complete');
  const stdout = fs.readFileSync(exit.stdoutFile, 'utf8');
  const tap = parseNamedTap(stdout, { code: exit.code, signal: exit.signal }, spec.caseName);
  const eventsFile = path.join(rawDir, 'events-preload.jsonl');
  const events = readJsonl(eventsFile);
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
  const samples = readJsonl(sampler.samplesFile).map(r => ({ wall: r.wall, ...(r.sample ?? {}) }));
  let joined = null;
  let joinErr = null;
  try {
    joined = joinFn({ writer: writerRows, reader: readerRows, samples, dbIdentity: sampler.dbIdentity(), procIdentity, writerBoot });
  } catch (e) {
    joinErr = e.message;
  }
  const classClass = joined?.classification?.class ?? 'unclassified';
  const red = !tap.matched;
  const mech = red && joined ? mechanismFor(boundary, classClass, joined.join) : { name: null, inconclusive: !red ? false : true, evidence: red ? (joinErr ? `join failed: ${joinErr}` : 'no joined events for a red outcome') : 'green attempt — no mechanism sought' };
  const covered = Boolean(joined && !joinErr && joined.problems.length === 0 && writerExit && readerExit && droppedMarkers === 0 &&
    Object.values(joined.coverage.plane).every(p => p && p !== 'absent'));

  const outcome = {
    kind: 'outcome',
    attemptId,
    cycle,
    boundary,
    slotKind: 'isolated',
    wall: new Date().toISOString(),
    exit: { code: exit.code, signal: exit.signal, durationMs: exit.durationMs, startedWall: exit.startedWall, endedWall: exit.endedWall },
    tap: { matched: tap.matched, summary: tap.summary, reasons: tap.reasons },
    stdoutSha256: fileDigest(exit.stdoutFile),
    stderrSha256: fileDigest(exit.stderrFile),
    attribution: {
      mode: 'preload-traced',
      preloadSha256: attest.preloadSha256,
      sidecar: {
        samples: sampler.samples,
        samplingErrors: sampler.samplingErrors,
        stopReason: sampler.stopReason,
        fixtureDirsSeen: sampler.seen.size,
      },
      droppedMarkers,
      classification: classClass,
    },
    workerOverlap: { byConstruction: 'none — single fresh exact-name invocation (isolated slot)' },
    incidental: false,
    slotConsumed: true,
    category: red ? (covered ? 'matching-red' : 'anomalous') : covered ? 'clean' : 'anomalous',
    countsToward: 'diagnosis-budget(P6)',
    protocol: PROTOCOL_CITE,
  };
  assertRedacted(outcome);
  appendRow(ATTEMPTS, outcome);

  const classified = {
    kind: 'classified',
    attemptId,
    cycle,
    boundary,
    wall: new Date().toISOString(),
    red,
    classification: classClass,
    classificationRationale: joined?.classification?.rationale ?? [],
    mechanism: mech,
    covered,
    join: joined?.join ?? null,
    coverage: joined?.coverage ?? { observed: [], unknown: [], rightCensored: [], plane: {} },
    problems: joined?.problems ?? (joinErr ? [`join failed: ${joinErr}`] : ['no preload events joined']),
    failureBlock: red ? parseNamedCaseInSuite(stdout, spec.caseName).failureBlock : null,
    rawScratch: `${rawDir} (private, non-durable scratch)`,
    protocol: PROTOCOL_CITE,
  };
  assertRedacted(classified);
  appendRow(ATTEMPTS, classified);
  console.log(
    `[iso ${attemptId}] ${boundary}: ${red ? 'RED' : 'green'} classification=${classClass} covered=${covered}${mech.name ? ` MECHANISM: ${mech.name}` : red ? ' (inconclusive attribution)' : ''}`,
  );

  let stop = null;
  if (red && mech.name && covered) {
    stop = appendRoute({
      boundary,
      route: 'fix',
      stopReason: 'supported mechanism (fresh natural red + named causal attribution at this boundary)',
      causeClass: 'product-bug',
      confidence: 'high',
      mechanism: mech.name,
      mechanismEvidence: mech.evidence,
      redAttemptId: attemptId,
      frozenRecipe: freezeRecipe(boundary, attemptId, classClass, mech),
    });
  }
  return { stop };
}

function freezeRecipe(boundary, redAttemptId, classClass, mech) {
  const spec = BOUNDARIES[boundary];
  return {
    exactArgv: exactArgv(spec.caseName),
    anchor: ANCHOR,
    anchorDiffClean: true,
    trigger: 'overwrite',
    fixture: { testSha256: FROZEN_TEST_SHA256, helperSha256: FROZEN_HELPER_SHA256, dirPrefix: spec.dirPrefix },
    load: 'fresh isolated exact-name invocation (runner flags retained: --test-concurrency=2 --test-timeout=120000; single named case matched)',
    assertionStage:
      boundary === 'FLK-04'
        ? 'test/restore-overwrite.test.mjs:882 "the lock released" after pollRoute done (bytes unchanged, D-15)'
        : 'test/restore-overwrite.test.mjs:1003 claims.length === 2 after pollRoute done (bytes unchanged, D-15)',
    observer: `reader-preload sha256:${fileDigest(PRELOAD_PATH)} + read-only sidecar 40ms — identical to the captured red`,
    redConditions: { attemptId: redAttemptId, classification: classClass, mechanism: mech.name, mechanismEvidence: mech.evidence },
    differencesAllowedOnGreen: 'the opt-in observer only (preload + sidecar); zero shipped server / test / helper byte diffs (D-15/D-21) — the green side of the contrast may drop the observer',
    protocol: PROTOCOL_CITE,
  };
}

function appendRoute({ boundary, route, stopReason, causeClass = null, confidence = null, mechanism = null, mechanismEvidence = null, redAttemptId = null, frozenRecipe = null }) {
  const ledger = readAttempts();
  const rows = ledger.rows;
  const totals = { 'FLK-04': 0, 'FLK-05': 0 };
  const cats = { matchingRed: 0, clean: 0, anomalous: 0, unknown: 0 };
  const coveredBy = { 'FLK-04': 0, 'FLK-05': 0 };
  for (const r of rows) {
    if (r.kind === 'outcome' && r.slotKind === 'isolated' && r.slotConsumed) totals[r.boundary] += 1;
    if (r.kind !== 'outcome' || r.boundary !== boundary) continue;
    if (r.category === 'matching-red') cats.matchingRed += 1;
    else if (r.category === 'clean') cats.clean += r.slotKind === 'loaded' ? 0 : 1;
    else if (r.category === 'anomalous') cats.anomalous += 1;
    if (r.slotKind === 'loaded' && r.category === 'clean') cats.unknown += 1;
  }
  for (const r of rows) {
    if (r.kind === 'classified' && r.boundary === boundary && r.covered) coveredBy[boundary] += 1;
  }
  const counts = {
    isolatedUsed: totals[boundary],
    isolatedCap: ISOLATED_CAP_TOTAL,
    unrun: ISOLATED_CAP_TOTAL - totals[boundary],
    coveredClassified: coveredBy[boundary],
    matchingRed: cats.matchingRed,
    clean: cats.clean,
    anomalous: cats.anomalous,
    unknownAttributionLoaded: cats.unknown,
  };
  const row = {
    kind: 'route',
    boundary,
    route,
    stopReason,
    causeClass,
    confidence,
    mechanism,
    mechanismEvidence,
    redAttemptId,
    frozenRecipe,
    counts,
    zeroLeakageClaim:
      boundary === 'FLK-04'
        ? `${coveredBy[boundary]} covered boots, 0 with a leaked/late/other-generation lock (only covered rows counted)`
        : `${coveredBy[boundary]} covered boots, 0 with a competing-consumer disappearance (only covered rows counted)`,
    wall: new Date().toISOString(),
    protocol: PROTOCOL_CITE,
  };
  assertRedacted(row);
  appendRow(ATTEMPTS, row);
  return row;
}

/* ------------------------------ audit-diagnosis --------------------------
   No-launch audit over attempts.jsonl + the predeclaration documents. */
async function cmdAuditDiagnosis(args = []) {
  const withDecisions = args.includes('--decisions');
  let requireBoundary = null;
  const bi = args.indexOf('--boundary');
  const requireRoute = args.includes('--require-route');
  if (bi !== -1) {
    requireBoundary = args[bi + 1];
    if (!BOUNDARIES[requireBoundary]) process.exit(2);
  }
  const ledger = readAttempts();
  if (!ledger || ledger.rows.length === 0 || ledger.corruptLine) {
    console.error('FATAL: attempts.jsonl missing/corrupt — no diagnosis recorded');
    process.exit(1);
  }
  const rows = ledger.rows;
  const problems = [];
  for (const r of rows) if (!ATTEMPT_KINDS.has(r.kind)) problems.push(`unknown row kind ${r.kind}`);

  /* Anchor equivalence, live. */
  const liveAnchor = await gitAnchorDiff();
  if (!liveAnchor.clean) problems.push(`anchor drift: ${liveAnchor.err}`);

  /* Intent/outcome/classified joins; duplicate + spent-intent accounting. */
  const intents = new Map();
  const outcomesByAttempt = new Map();
  const classifiedByKey = new Map();
  for (const r of rows) {
    if (r.kind === 'intent') {
      if (intents.has(r.attemptId)) problems.push(`duplicate intent ${r.attemptId}`);
      intents.set(r.attemptId, r);
      if (r.attest?.testSha256 !== FROZEN_TEST_SHA256 || r.attest?.helperSha256 !== FROZEN_HELPER_SHA256) {
        problems.push(`intent ${r.attemptId} does not attest the frozen fixture bytes`);
      }
      if (r.attest?.anchorDiffClean !== true) problems.push(`intent ${r.attemptId} does not attest anchor-equivalent bytes`);
      if (!r.countsToward?.includes('diagnosis-budget')) problems.push(`intent ${r.attemptId} missing P5 budget flag`);
      if (!r.protocol?.includes('154-evidence-intake-proof-protocol')) problems.push(`intent ${r.attemptId} does not cite the protocol (P8)`);
      if (JSON.stringify(r.argv ?? []).includes('35055')) problems.push(`intent ${r.attemptId} forces :35055 — forbidden`);
    }
    if (r.kind === 'outcome') {
      if (!intents.has(r.attemptId)) problems.push(`outcome ${r.attemptId} has no preceding intent (intent must precede invocation)`);
      if (outcomesByAttempt.has(`${r.attemptId}:${r.boundary}`)) problems.push(`duplicate outcome ${r.attemptId}:${r.boundary}`);
      outcomesByAttempt.set(`${r.attemptId}:${r.boundary}`, r);
      if (!r.stdoutSha256) problems.push(`outcome ${r.attemptId}:${r.boundary} missing evidence digest`);
      if (!r.exit) problems.push(`outcome ${r.attemptId}:${r.boundary} missing exit record`);
    }
    if (r.kind === 'classified') {
      const key = `${r.attemptId}:${r.boundary}`;
      if (classifiedByKey.has(key)) problems.push(`duplicate classified row ${key}`);
      classifiedByKey.set(key, r);
      if (!intents.has(r.attemptId)) problems.push(`classified ${r.attemptId} has no intent`);
      if (!r.coverage) problems.push(`classified ${r.attemptId} missing coverage`);
    }
  }
  for (const [id, intent] of intents) {
    const outs = rows.filter(r => r.kind === 'outcome' && r.attemptId === id);
    if (outs.length === 0) problems.push(`intent ${id} has no outcome — an interrupted intent counts as SPENT and must carry its outcome row (never rerun)`);
    const arg = intent.argv ?? [];
    if (intent.slotKind === 'isolated') {
      const spec = BOUNDARIES[intent.boundary];
      if (!spec || JSON.stringify(arg) !== JSON.stringify(exactArgv(spec.caseName))) {
        problems.push(`isolated intent ${id} argv is not the exact anchored name invocation`);
      }
    }
  }

  /* Caps and loaded discipline. */
  for (const cycle of [1, 2]) {
    const loadedIds = new Set(rows.filter(r => r.kind === 'intent' && r.slotKind === 'loaded' && r.cycle === cycle).map(r => r.attemptId));
    if (loadedIds.size > 1) problems.push(`cycle ${cycle}: more than one loaded intent (${loadedIds.size})`);
    if (loadedIds.size === 1) {
      const intent = rows.find(r => r.kind === 'intent' && r.slotKind === 'loaded' && r.cycle === cycle);
      if (JSON.stringify(intent.argv) !== JSON.stringify(LOADED_ARGV[cycle])) {
        problems.push(`cycle ${cycle} loaded argv differs from the predeclared command`);
      }
    }
    for (const b of ['FLK-04', 'FLK-05']) {
      const n = rows.filter(r => r.kind === 'outcome' && r.slotKind === 'isolated' && r.slotConsumed && r.cycle === cycle && r.boundary === b).length;
      if (n > ISOLATED_CAP_PER_CYCLE) problems.push(`cycle ${cycle} ${b}: isolated cap exceeded (${n}/${ISOLATED_CAP_PER_CYCLE})`);
    }
  }
  for (const b of ['FLK-04', 'FLK-05']) {
    const total = rows.filter(r => r.kind === 'outcome' && r.slotKind === 'isolated' && r.slotConsumed && r.boundary === b).length;
    if (total > ISOLATED_CAP_TOTAL) problems.push(`${b}: total isolated cap exceeded (${total}/${ISOLATED_CAP_TOTAL})`);
  }

  /* Alternation + stopped-boundary discipline. */
  const routeWall = {};
  for (const r of rows) if (r.kind === 'route') routeWall[r.boundary] = r;
  const isoSeq = rows.filter(r => r.kind === 'outcome' && r.slotKind === 'isolated' && r.slotConsumed);
  for (let i = 1; i < isoSeq.length; i++) {
    const prev = isoSeq[i - 1];
    const cur = isoSeq[i];
    if (prev.boundary === cur.boundary && prev.cycle === cur.cycle && !routeWall[prev.boundary]) {
      problems.push(`cycle ${cur.cycle}: two consecutive isolated slots for ${cur.boundary} while FLK-04→FLK-05 alternation was required`);
    }
  }
  for (const r of isoSeq) {
    const route = routeWall[r.boundary];
    if (route && rows.indexOf(r) > rows.indexOf(route)) {
      problems.push(`${r.boundary}: consumed an isolated slot AFTER its route stop (${route.route}) — no further active slots on a stopped boundary`);
    }
  }
  for (const r of rows) {
    if (r.kind === 'outcome' && r.slotKind === 'loaded') {
      const route = routeWall[r.boundary];
      if (route && rows.indexOf(r) > rows.indexOf(route) && !(r.incidental === true && r.slotConsumed === false)) {
        problems.push(`${r.boundary}: loaded row after stop is not marked incidental/slotConsumed=false`);
      }
    }
  }

  /* Classified rows: trace join honesty. Loaded-attempt classified rows are
     suite-reporter attribution corrections (uninstrumented by predeclaration —
     they never carry a trace join). */
  for (const r of rows) {
    if (r.kind !== 'classified') continue;
    const out = outcomesByAttempt.get(`${r.attemptId}:${r.boundary}`);
    if (!out) continue;
    if (out.attribution?.mode !== 'preload-traced') {
      if (r.join) problems.push(`classified ${r.attemptId}:${r.boundary} carries a trace join for an untraced outcome`);
      if (!r.loadedCorrection) problems.push(`classified ${r.attemptId}:${r.boundary} is not preload-traced and is not marked as a loaded-correction row`);
    } else if (out.category === 'matching-red') {
      if (!r.red) problems.push(`classified ${r.attemptId} contradicts its matching-red outcome`);
      if (!r.mechanism?.inconclusive && !r.covered) problems.push(`classified ${r.attemptId} names a mechanism without covered join evidence`);
    }
  }

  /* Predeclaration + historical provenance markers. */
  for (const [marker, what] of PREDECLARATION_MARKERS) {
    if (!safeRead(ROUTE_MD).includes(marker)) problems.push(`156-ROUTE.md predeclaration marker missing (${what})`);
  }
  const hist = safeRead(HISTORICAL_MD);
  const unknownMarkerCount = (hist.match(/not recorded in cited archive/g) ?? []).length;
  if (unknownMarkerCount < 3) problems.push(`156-HISTORICAL.md carries ${unknownMarkerCount} (<3) "not recorded in cited archive" markers — FLK-04 SHA, FLK-05 SHA and FLK-05 isolated selector must each stay explicitly unknown`);
  for (const [marker, what] of HISTORICAL_MARKERS.slice(1)) {
    if (!hist.includes(marker)) problems.push(`156-HISTORICAL.md provenance marker missing (${what})`);
  }

  /* Routes: terminal per boundary, causal evidence for fix. */
  const routeRows = rows.filter(r => r.kind === 'route');
  const lastRoute = {};
  for (const r of routeRows) lastRoute[r.boundary] = r;
  for (const b of ['FLK-04', 'FLK-05']) {
    const route = lastRoute[b];
    if (!route) continue; // audited in --decisions mode as unresolved
    if (route.route === 'fix') {
      if (!route.causeClass || !['test-bug', 'product-bug', 'environment-class'].includes(route.causeClass)) {
        problems.push(`${b}: fix route without one pinned cause class (P7)`);
      }
      if (!route.confidence) problems.push(`${b}: fix route without confidence`);
      if (!route.mechanism || !route.mechanismEvidence) problems.push(`${b}: fix route without a named mechanism + evidence`);
      const redOut = rows.find(r => r.kind === 'outcome' && r.attemptId === route.redAttemptId && r.boundary === b);
      if (!redOut || redOut.category !== 'matching-red') problems.push(`${b}: fix route redAttemptId does not join a matching-red outcome (P1 fail-first)`);
      const cls = classifiedByKey.get(`${route.redAttemptId}:${b}`);
      if (!cls || cls.mechanism?.inconclusive) problems.push(`${b}: fix route lacks a covered classified mechanism row`);
      if (!route.frozenRecipe?.exactArgv?.length || !route.frozenRecipe?.assertionStage || !route.frozenRecipe?.protocol) {
        problems.push(`${b}: fix route without a frozen matched recipe (exact argv/anchor/trigger/fixture/load/assertion/diffs)`);
      }
    } else if (route.route === 'owner-review') {
      if (!route.stopReason?.includes('budget-expiry') && !route.stopReason?.includes('inconclusive') && !route.stopReason?.includes('disproved')) {
        problems.push(`${b}: owner-review stop reason not recognized (${route.stopReason})`);
      }
      if (typeof route.counts?.unrun !== 'number') problems.push(`${b}: owner-review route without cap accounting (unrun slots)`);
    } else {
      problems.push(`${b}: unexpected route state ${route.route} in the ledger (owner decisions belong in decision rows)`);
    }
  }

  if (problems.length > 0) {
    console.error('DIAGNOSIS_AUDIT_FAILED');
    for (const p of problems) console.error(`  - ${p}`);
    process.exit(1);
  }

  /* Honest counts, separately (loaded corrections from classified rows apply). */
  const tally = {};
  for (const b of ['FLK-04', 'FLK-05']) {
    const out = rows.filter(r => r.kind === 'outcome' && r.boundary === b);
    const cov = rows.filter(r => r.kind === 'classified' && r.boundary === b && r.covered && !r.loadedCorrection).length;
    const corrected = out.filter(r => r.category === 'anomalous' && classifiedByKey.get(`${r.attemptId}:${b}`)?.loadedCorrection);
    tally[b] = {
      complete: cov,
      matchingRed: out.filter(r => r.category === 'matching-red').length,
      clean: out.filter(r => r.category === 'clean' && r.slotKind !== 'loaded').length,
      anomalous: out.filter(r => r.category === 'anomalous').length - corrected.length,
      unknown: out.filter(r => r.slotKind === 'loaded' && r.category === 'clean').length + corrected.length,
      unrun: ISOLATED_CAP_TOTAL - out.filter(r => r.slotKind === 'isolated' && r.slotConsumed).length,
      route: lastRoute[b]?.route ?? 'open',
    };
    console.error(`TALLY ${b}: ${JSON.stringify(tally[b])}`);
  }
  if (!requireRoute && !withDecisions) {
    const openCycles = [1, 2].filter(c => !rows.some(r => r.kind === 'cycle-complete' && r.cycle === c)).length;
    console.log(`DIAGNOSIS_AUDIT_OK (cycles complete: ${2 - openCycles}/2; both boundary routes terminal: ${['FLK-04', 'FLK-05'].every(b => lastRoute[b])})`);
    process.exit(0);
  }

  if (withDecisions) {
    const dproblems = [];
    for (const b of ['FLK-04', 'FLK-05']) {
      const route = lastRoute[b];
      if (!route) {
        dproblems.push(`${b}: no terminal route — the decision audit requires both routes terminal`);
        continue;
      }
      if (route.route !== 'owner-review') continue; // supported fix needs no owner choice
      const decisions = rows.filter(r => r.kind === 'decision' && r.boundary === b);
      if (decisions.length === 0) {
        dproblems.push(`${b}: owner-review route has no recorded owner decision (silence is not approval)`);
        continue;
      }
      const last = decisions[decisions.length - 1];
      if (last.decision === 'provide-historical-trace') {
        dproblems.push(`${b}: last owner decision is provide-historical-trace — a validation path, not closure; re-evaluate the branch and record a terminal decision`);
      } else if (last.decision === 'accept-exception') {
        if (!last.owner || !last.trigger || !last.evidence) {
          dproblems.push(`${b}: accept-exception requires owner, reopening trigger and qualifying-evidence references`);
        }
      } else if (last.decision === 'keep-open') {
        if (!last.owner || !last.trigger) {
          dproblems.push(`${b}: keep-open requires owner and an explicit reopening trigger`);
        }
      } else {
        dproblems.push(`${b}: unknown decision kind ${last.decision}`);
      }
    }
    if (dproblems.length > 0) {
      console.error('DECISIONS_AUDIT_FAILED');
      for (const p of dproblems) console.error(`  - ${p}`);
      process.exit(1);
    }
    console.log('DECISIONS_AUDIT_OK (both routes terminal; every owner-review branch carries a dated owner decision with trigger)');
    process.exit(0);
  }

  if (requireRoute) {
    const route = lastRoute[requireBoundary];
    if (!route || route.route !== 'fix') {
      console.error(`ROUTE_BLOCKED: ${requireBoundary} route is ${route?.route ?? 'open'} — no authorized fix for this boundary (owner adjudication owns it)`);
      process.exit(1);
    }
    console.log(`FIX_ROUTE_OK ${requireBoundary}: mechanism=${route.mechanism}; cause=${route.causeClass} (${route.confidence}); recipe frozen (red attempt ${route.redAttemptId})`);
    process.exit(0);
  }
}

/* ---------------------------- reparse-loaded -----------------------------
   Append-only correction for a loaded replay whose outcome row was parsed
   against the wrong reporter format (found live: `npm test` under Node 24
   emits the SPEC reporter, not TAP). Re-reads the retained raw stdout from
   private scratch, verifies its sha256 against the outcome row's evidence
   digest, and appends one classified correction row per boundary with the
   spec-format attribution. The original outcome row is never rewritten. */
async function cmdReparseLoaded(args = []) {
  const get = flag => {
    const i = args.indexOf(flag);
    return i === -1 ? null : args[i + 1];
  };
  const attemptId = get('--attempt');
  const rawDir = get('--raw-dir');
  if (!attemptId || !rawDir || !fs.existsSync(path.join(rawDir, 'loaded-stdout.tap'))) {
    console.error('usage: driver.mjs reparse-loaded --attempt <loaded-attempt-id> --raw-dir <phase156-raw-diag-loaded-* dir>');
    process.exit(2);
  }
  const rows = readAttempts().rows;
  const intent = rows.find(r => r.kind === 'intent' && r.attemptId === attemptId && r.slotKind === 'loaded');
  if (!intent) {
    console.error(`FATAL: no loaded intent ${attemptId}`);
    process.exit(1);
  }
  const stdoutFile = path.join(rawDir, 'loaded-stdout.tap');
  const digest = fileDigest(stdoutFile);
  for (const boundary of ['FLK-04', 'FLK-05']) {
    const out = rows.find(r => r.kind === 'outcome' && r.attemptId === attemptId && r.boundary === boundary);
    if (!out || out.stdoutSha256 !== digest) {
      console.error(`FATAL: retained stdout sha256 ${digest} does not match outcome row evidence digest for ${boundary} — refusing to reparse unverified bytes`);
      process.exit(1);
    }
  }
  const stdout = fs.readFileSync(stdoutFile, 'utf8');
  for (const boundary of ['FLK-04', 'FLK-05']) {
    if (rows.some(r => r.kind === 'classified' && r.attemptId === attemptId && r.boundary === boundary && r.loadedCorrection)) {
      console.error(`FATAL: a loaded-correction classified row for ${attemptId}:${boundary} already exists — never rewrite or duplicate`);
      process.exit(1);
    }
    const named = parseNamedCaseInSuite(stdout, BOUNDARIES[boundary].caseName);
    const row = {
      kind: 'classified',
      attemptId,
      cycle: intent.cycle,
      boundary,
      loadedCorrection: true,
      wall: new Date().toISOString(),
      red: named.found && !named.ok && !named.skipped,
      reporter: named.reporter,
      attribution: {
        found: named.found,
        matched: named.ok && !named.skipped,
        summary: named.summary,
        notOkCount: named.notOkCount,
        notOkNames: named.notOkNames,
      },
      failureBlock: named.failureBlock ?? null,
      classification: named.found ? (named.ok && !named.skipped ? 'clean' : 'matching-red') : 'not-found',
      classificationRationale: [`suite-reporter attribution from the retained raw stdout (sha256 ${digest} verified against the outcome row); original outcome row recorded a TAP-format parse failure and is preserved unchanged`],
      mechanism: { name: null, inconclusive: true, evidence: 'loaded replay is uninstrumented by predeclaration — a red here is fresh natural red evidence (P1) but never a named mechanism; attribution comes from traced isolated attempts' },
      covered: false,
      join: null,
      coverage: {
        observed: [`${named.reporter} reporter named-case line`, 'suite summary counts'],
        unknown: ['uninstrumented by predeclaration — no statement-plane attribution for loaded attempts'],
        rightCensored: [],
        plane: {},
      },
      problems: named.found ? [] : [`named case not found in the retained stdout (${named.reporter ?? 'unknown'} reporter)`],
      rawSource: stdoutFile,
      protocol: PROTOCOL_CITE,
    };
    assertRedacted(row);
    appendRow(ATTEMPTS, row);
    console.log(`REPARSED ${attemptId}:${boundary} reporter=${named.reporter} matched=${named.ok && !named.skipped} summary=${JSON.stringify(named.summary)}`);
  }
  console.log('REPARSE_LOADED_OK (append-only correction rows; original outcome rows preserved)');
}

/* --------------------------------- decide --------------------------------
   Records the OWNER's dated decision for a stopped owner-review boundary
   (task 156-02-02). Append-only; prior decisions remain recorded. */
async function cmdDecide(args = []) {
  const get = flag => {
    const i = args.indexOf(flag);
    return i === -1 ? null : args[i + 1];
  };
  const boundary = get('--boundary');
  const decision = get('--decision');
  const owner = get('--owner');
  const trigger = get('--trigger');
  const evidence = get('--evidence');
  const notes = get('--notes');
  if (!boundary || !BOUNDARIES[boundary] || !decision || !owner) {
    console.error('usage: driver.mjs decide --boundary FLK-04|FLK-05 --decision accept-exception|provide-historical-trace|keep-open --owner @jmaillot [--trigger "..."] [--evidence "..."] [--notes "..."]');
    process.exit(2);
  }
  if (!DECISION_KINDS.has(decision)) process.exit(2);
  const rows = readAttempts().rows;
  const route = rows.filter(r => r.kind === 'route' && r.boundary === boundary).at(-1);
  if (!route || route.route !== 'owner-review') {
    console.error(`FATAL: ${boundary} has no stopped owner-review route — decisions only record actual owner adjudications`);
    process.exit(1);
  }
  if (decision === 'accept-exception' && (!evidence || !trigger)) {
    console.error('FATAL: accept-exception requires --evidence (discriminator applied + provenance resolved + bounded log + coverage) and --trigger');
    process.exit(1);
  }
  if (decision === 'keep-open' && !trigger) {
    console.error('FATAL: keep-open requires --trigger (explicit reopening evidence)');
    process.exit(1);
  }
  if (decision === 'provide-historical-trace' && !evidence) {
    console.error('FATAL: provide-historical-trace requires --evidence (trace reference to validate)');
    process.exit(1);
  }
  const row = {
    kind: 'decision',
    boundary,
    decision,
    owner,
    trigger: trigger ?? null,
    evidence: evidence ?? null,
    notes: notes ?? null,
    routeSnapshot: { route: route.route, stopReason: route.stopReason, counts: route.counts },
    wall: new Date().toISOString(),
    protocol: PROTOCOL_CITE,
  };
  assertRedacted(row);
  appendRow(ATTEMPTS, row);
  console.log(`DECISION_RECORDED ${boundary}: ${decision} (owner ${owner}${trigger ? '; trigger recorded' : ''})`);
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
    let detail;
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

/* ==========================================================================
   Wave 3 — evidence-authorized corrections. Frozen interface verbs per
   156-03 PLAN <interfaces>:
     contrast --boundary ID --side red|green [--candidate <sha>]
     audit-contrast --boundary ID
     proof --boundary ID --batch ID
     audit-proof --boundary ID --batch ID
     audit-fix-step --step 1|2
     qualify --candidate <sha> [--gate-log <path> --gate-exit <n> | --no-gate]
     audit-closure
   Discipline: a ROUTE_BLOCKED boundary never reserves contrast/proof, never
   gets a runtime edit, never consumes proof slots. The red side reuses the
   route's sealed natural fail-first observation WITHOUT replay (frozen
   recipe match). The green side is ONE traced launch on the correction-only
   candidate tree (observer delta allowed on green only). Proof is exactly
   the 20 reserved slots: plain env (no preload/overlay), fresh server/workdir
   per slot, original named case, zero retries — any red/skip/no-match keeps
   the batch failed and the remaining slots unrun. qualify NEVER launches:
   the executor runs the exact frozen gate command itself, exactly once, and
   qualify only seals intent/result records. Audits never launch. */

const CONTRAST = path.join(EVIDENCE_DIR, 'contrast.jsonl');
const PROOF = path.join(EVIDENCE_DIR, 'proof.jsonl');
const QUALIFICATION_MD = path.join(EVIDENCE_DIR, '156-QUALIFICATION.md');
/* Phase 159 handoff: the exact qualification gate command (P8 — the candidate
   is evidenced at itself). Run from the candidate root, once, no tracing,
   no name filters, live owned disposable Postgres via POSTGRES_TEST_URL. */
const GATE_ARGV = [
  'node', '--test', '--test-concurrency=2', '--test-timeout=120000',
  'test/restore-overwrite.test.mjs', 'test/restore-instance.test.mjs',
  'test/restore-routes.test.mjs', 'test/email-outbox.test.mjs',
  'test/backup-scheduler.test.mjs', 'test/pg-matrix.test.mjs',
  'test/backup-ftp-restore-gates.test.mjs', 'test/backup-smb-restore-gates.test.mjs',
];
const PROTOCOL_CITES = {
  p1: 'P1 fail-first before any fix (matched sealed red)',
  p2: 'P2 green proof 20/20 fresh isolated, no retries',
  p3: 'P3 zero assertion weakening / masking',
  p4: 'P4 first-attempt retention (append-only)',
  p5: 'P5 experiment matrix fields',
  p8: 'P8 downstream citation + independent records',
};

function getFlag(args, flag) {
  const i = args.indexOf(flag);
  return i === -1 ? null : args[i + 1];
}

function readEvidenceRows(file) {
  if (!fs.existsSync(file)) return { rows: [], corrupt: false };
  const rows = [];
  let corrupt = false;
  for (const line of fs.readFileSync(file, 'utf8').split('\n')) {
    if (!line.trim()) continue;
    try {
      rows.push(JSON.parse(line));
    } catch {
      corrupt = true;
    }
  }
  return { rows, corrupt };
}

function routeFor(boundary) {
  return readEvidenceRows(ATTEMPTS).rows.filter(r => r.kind === 'route' && r.boundary === boundary).at(-1) ?? null;
}

async function blobContentShaAt(ref, file) {
  const d = await run('git', ['show', `${ref}:${file}`], { maxBuffer: 16 * 1024 * 1024 });
  return d.code === 0 ? sha256(d.stdout) : null;
}

const serverShaAt = ref => blobContentShaAt(ref, 'server.js');

async function refExists(ref) {
  const d = await run('git', ['cat-file', '-e', `${ref}^{commit}`]);
  return d.code === 0;
}

/* A candidate is qualification-eligible only when its executable diff vs the
   anchor is EXACTLY server.js (correction-only) with frozen test/helper
   bytes (reviewed empty test diff, D-15/D-21, T-156-06). */
async function candidateAttest(candidateSha) {
  const problems = [];
  let serverSha = null;
  let serverDiffSha = null;
  if (!candidateSha || !(await refExists(candidateSha))) {
    problems.push(`candidate commit ${candidateSha ?? '(missing)'} not reachable`);
  } else {
    const d = await run('git', ['diff', '--name-only', ANCHOR, candidateSha, '--', '.', ':(exclude).planning'], { maxBuffer: 4 * 1024 * 1024 });
    const files = d.stdout.split('\n').map(s => s.trim()).filter(Boolean);
    if (JSON.stringify(files) !== JSON.stringify(['server.js'])) {
      problems.push(`candidate diff vs anchor touches ${JSON.stringify(files)} — correction-only candidates may differ in exactly [server.js]`);
    }
    const dd = await run('git', ['diff', ANCHOR, candidateSha, '--', 'server.js'], { maxBuffer: 16 * 1024 * 1024 });
    serverDiffSha = sha256(dd.stdout);
    serverSha = await serverShaAt(candidateSha);
    const testSha = await blobContentShaAt(candidateSha, TEST_FILE);
    const helperSha = await blobContentShaAt(candidateSha, HELPER_FILE);
    if (testSha !== FROZEN_TEST_SHA256) problems.push(`candidate test bytes drifted (${testSha})`);
    if (helperSha !== FROZEN_HELPER_SHA256) problems.push(`candidate helper bytes drifted (${helperSha})`);
  }
  return { problems, serverSha, serverDiffSha };
}

async function launchNamedTraced({ boundary, label, rawDir }) {
  const spec = BOUNDARIES[boundary];
  const sampler = new FixtureSampler({
    rawDir,
    dirPrefix: spec.dirPrefix,
    sampleFn: sampleFnFor(boundary),
    preloadFile: path.join(rawDir, 'events-preload.jsonl'),
    assertionSig: spec.assertionSig,
    hardMs: 180_000,
    label: `${label}-sidecar`,
  });
  sampler.start();
  const exit = await spawnAttempt({ argv: exactArgv(spec.caseName), rawDir, label, traced: true, boundary, timeoutMs: 240_000 });
  sampler.markAttemptExit();
  await new Promise(r => setTimeout(r, 600));
  sampler.stop('attempt-complete');
  const stdout = fs.readFileSync(exit.stdoutFile, 'utf8');
  const tap = parseNamedTap(stdout, { code: exit.code, signal: exit.signal }, spec.caseName);
  const events = readJsonl(path.join(rawDir, 'events-preload.jsonl'));
  const joinFn = boundary === 'FLK-04' ? joinLock : joinOutbox;
  let joined = null;
  let joinErr = null;
  try {
    joined = joinFn({
      writer: events.filter(e => e.role === 'writer' && e.event === 'stmt'),
      reader: events.filter(e => e.role === 'reader' && e.event === 'stmt'),
      samples: readJsonl(sampler.samplesFile).map(r => ({ wall: r.wall, ...(r.sample ?? {}) })),
      dbIdentity: sampler.dbIdentity(),
      procIdentity: {
        writer: { pid: process.pid, start: null },
        reader: { pid: process.pid, start: null },
      },
      writerBoot: events.find(e => e.role === 'writer' && e.event === 'proc-boot'),
    });
  } catch (e) {
    joinErr = e.message;
  }
  const exitRows = events.filter(e => e.event === 'proc-exit');
  const droppedMarkers = exitRows.reduce((a, e) => a + (e.counters?.dropped ?? 0), 0);
  return { exit, tap, joined, joinErr, droppedMarkers, samples: sampler.samples, rawDir, exitRowsPresent: exitRows.length >= 2 };
}

/* --------------------------- contrast ----------------------------------- */

async function cmdContrast(args = []) {
  const boundary = getFlag(args, '--boundary');
  const side = getFlag(args, '--side');
  const candidateSha = getFlag(args, '--candidate');
  if (!boundary || !BOUNDARIES[boundary] || !['red', 'green'].includes(side)) {
    console.error('usage: driver.mjs contrast --boundary FLK-04|FLK-05 --side red|green [--candidate <commit-sha>]');
    process.exit(2);
  }
  const spec = BOUNDARIES[boundary];
  const { rows, corrupt } = readEvidenceRows(CONTRAST);
  if (corrupt) {
    console.error('FATAL: contrast.jsonl has a corrupt line — append-only ledger must stay parseable');
    process.exit(1);
  }
  const route = routeFor(boundary);
  if (!route || route.route !== 'fix') {
    console.error(`FATAL: ${boundary} route is ${route?.route ?? 'open'} — contrast is not reserved for a boundary without an authorized fix (do not edit runtime, do not consume proof slots)`);
    process.exit(1);
  }
  const liveServerSha = fileDigest(path.join(REPO_ROOT, 'server.js'));
  const liveTestSha = fileDigest(path.join(REPO_ROOT, TEST_FILE));
  const liveHelperSha = fileDigest(path.join(REPO_ROOT, HELPER_FILE));

  if (side === 'red') {
    if (rows.some(r => r.kind === 'contrast-red' && r.boundary === boundary)) {
      console.error('FATAL: a red contrast row already exists for this boundary — exactly one sealed red, never replay to fish for another');
      process.exit(1);
    }
    const anchorServerSha = await serverShaAt(ANCHOR);
    if (liveServerSha !== anchorServerSha) {
      console.error('FATAL: live server.js differs from the anchor — a red contrast may only be sealed on unmodified anchor-equivalent runtime bytes');
      process.exit(1);
    }
    if (liveTestSha !== FROZEN_TEST_SHA256 || liveHelperSha !== FROZEN_HELPER_SHA256) {
      console.error('FATAL: live fixture bytes drifted from the frozen attestations — contrast refused (D-15)');
      process.exit(1);
    }
    /* The red side REUSES the route's sealed natural fail-first observation
       (frozen recipe match) — no replay launch. */
    const attempts = readEvidenceRows(ATTEMPTS).rows;
    const redOut = attempts.find(r => r.kind === 'outcome' && r.attemptId === route.redAttemptId && r.boundary === boundary);
    const redCls = attempts.find(r => r.kind === 'classified' && r.attemptId === route.redAttemptId && r.boundary === boundary);
    const problems = [];
    if (!redOut || redOut.category !== 'matching-red') problems.push('route redAttemptId does not join a matching-red outcome (P1 fail-first)');
    if (!redCls || !redCls.covered || redCls.mechanism?.inconclusive || redCls.mechanism?.name !== route.mechanism) {
      problems.push('route redAttemptId lacks a covered classified row naming the route mechanism');
    }
    if (redOut?.exit?.signal) problems.push('the sealed red died on a signal — not a clean natural red');
    if (problems.length > 0) {
      console.error('FATAL: sealed red could not be joined to the route evidence:\n  - ' + problems.join('\n  - '));
      process.exit(1);
    }
    const row = {
      kind: 'contrast-red',
      boundary,
      wall: new Date().toISOString(),
      redAttemptId: route.redAttemptId,
      redStdoutSha256: redOut.stdoutSha256,
      redExit: redOut.exit,
      redTap: redOut.tap,
      mechanism: route.mechanism,
      mechanismEvidence: route.mechanismEvidence,
      causeClass: route.causeClass,
      confidence: route.confidence,
      frozenRecipe: route.frozenRecipe,
      selectorArgv: route.frozenRecipe?.exactArgv,
      anchorServerSha256: anchorServerSha,
      liveServerSha256: liveServerSha,
      testSha256: liveTestSha,
      helperSha256: liveHelperSha,
      reuse: 'sealed natural fail-first observation reused without replay — frozen recipe match, no re-launch to fish for another red',
      protocolCites: [PROTOCOL_CITES.p1, PROTOCOL_CITES.p3, PROTOCOL_CITES.p4, PROTOCOL_CITES.p5, PROTOCOL_CITES.p8],
      protocol: PROTOCOL_CITE,
    };
    assertRedacted(row);
    appendRow(CONTRAST, row);
    console.log(`RED_SEALED boundary=${boundary} red=${route.redAttemptId} mechanism=${route.mechanism} (${route.causeClass}, ${route.confidence})`);
    return;
  }

  /* ---- green side: ONE traced launch on the correction-only candidate ---- */
  if (rows.some(r => r.kind === 'contrast-green' && r.boundary === boundary)) {
    console.error('FATAL: a green contrast row already exists for this boundary — exactly one');
    process.exit(1);
  }
  const redRow = rows.find(r => r.kind === 'contrast-red' && r.boundary === boundary);
  if (!redRow) {
    console.error('FATAL: the red side must be sealed before any runtime edit or green launch (P1)');
    process.exit(1);
  }
  const cand = await candidateAttest(candidateSha);
  if (cand.problems.length > 0) {
    console.error('FATAL: candidate attestation failed:\n  - ' + cand.problems.join('\n  - '));
    process.exit(1);
  }
  if (liveServerSha !== cand.serverSha) {
    console.error('FATAL: live server.js is not the candidate bytes — the green contrast must run on the correction-only candidate tree');
    process.exit(1);
  }
  const launch = await launchNamedTraced({ boundary, label: 'green', rawDir: fs.mkdtempSync(path.join(os.tmpdir(), 'phase156-raw-green-')) });
  if (!launch.tap.matched) {
    const refusal = {
      kind: 'contrast-refused',
      boundary,
      side: 'green',
      candidateSha,
      wall: new Date().toISOString(),
      tap: { matched: launch.tap.matched, summary: launch.tap.summary, reasons: launch.tap.reasons },
      exit: { code: launch.exit.code, signal: launch.exit.signal, durationMs: launch.exit.durationMs },
      stdoutSha256: fileDigest(launch.exit.stdoutFile),
      note: 'green contrast launch did not produce a valid passing named result — retained, not sealed; raw scratch: ' + launch.rawDir,
    };
    assertRedacted(refusal);
    appendRow(CONTRAST, refusal);
    console.error(`GREEN_CONTRAST_REFUSED boundary=${boundary}: ${launch.tap.reasons.join('; ')} (refusal row appended)`);
    process.exit(1);
  }
  const cls = launch.joined?.classification?.class ?? 'unclassified';
  if (cls !== 'clean' && cls !== 'clean-release') {
    const refusal = {
      kind: 'contrast-refused',
      boundary,
      side: 'green',
      candidateSha,
      wall: new Date().toISOString(),
      classification: cls,
      classificationRationale: launch.joined?.classification?.rationale ?? [],
      joinProblems: launch.joined?.problems ?? (launch.joinErr ? [launch.joinErr] : ['no join']),
      exit: { code: launch.exit.code, signal: launch.exit.signal, durationMs: launch.exit.durationMs },
      stdoutSha256: fileDigest(launch.exit.stdoutFile),
      note: 'green contrast launch passed the named case but the joined planes did not classify clean — masking earns no credit; retained, not sealed',
    };
    assertRedacted(refusal);
    appendRow(CONTRAST, refusal);
    console.error(`GREEN_CONTRAST_REFUSED boundary=${boundary}: joined classification ${cls} (refusal row appended)`);
    process.exit(1);
  }
  const j = launch.joined?.join ?? {};
  const row = {
    kind: 'contrast-green',
    boundary,
    wall: new Date().toISOString(),
    candidateSha,
    candidateServerSha256: cand.serverSha,
    serverDiffSha256: cand.serverDiffSha,
    testSha256: FROZEN_TEST_SHA256,
    helperSha256: FROZEN_HELPER_SHA256,
    selectorArgv: exactArgv(spec.caseName),
    caseName: spec.caseName,
    exit: { code: launch.exit.code, signal: launch.exit.signal, durationMs: launch.exit.durationMs, startedWall: launch.exit.startedWall, endedWall: launch.exit.endedWall },
    tap: { matched: launch.tap.matched, summary: launch.tap.summary },
    stdoutSha256: fileDigest(launch.exit.stdoutFile),
    stderrSha256: fileDigest(launch.exit.stderrFile),
    observer: {
      mode: 'reader-preload + read-only sidecar (matched diagnostics)',
      preloadSha256: fileDigest(PRELOAD_PATH),
      samples: launch.samples,
      droppedMarkers: launch.droppedMarkers,
      exitRowsPresent: launch.exitRowsPresent,
      differencesAllowedOnGreen: 'the opt-in observer only — zero shipped-byte diffs (frozen recipe)',
    },
    joinClassification: cls,
    joinAttestation:
      boundary === 'FLK-05'
        ? {
            claimsReadCount: j.claimsRead?.count ?? null,
            expectedRecipients: j.expectedRecipients ?? null,
            actualDoneReadWall: j.actualDoneRead?.wall ?? null,
            enqueueWalls: (j.inserts ?? []).map(i => i.wall),
            claimsReadWall: j.claimsRead?.wall ?? null,
            mechanismOrdering: 'claims commit in the SAME tx as the terminal CAS — done becomes visible only together with its claims',
          }
        : { lockRead: j.actualLockRead882?.result ?? null, releaseCommitWall: j.releaseCommitVisibility?.wall ?? null },
    comparability: {
      sameSelector: JSON.stringify(exactArgv(spec.caseName)) === JSON.stringify(redRow.selectorArgv),
      sameFixture: 'frozen test/helper bytes unchanged (reviewed empty test diff)',
      sameTrigger: route.frozenRecipe?.trigger,
      sameLoad: route.frozenRecipe?.load,
      assertionStage: route.frozenRecipe?.assertionStage,
      observerDelta: 'opt-in observer only (allowed on green) — zero shipped-byte diffs',
      runtimeDelta: `server.js diff vs anchor: sha256 ${cand.serverDiffSha}`,
    },
    rawScratch: `${launch.rawDir} (private, non-durable scratch)`,
    protocolCites: [PROTOCOL_CITES.p1, PROTOCOL_CITES.p2, PROTOCOL_CITES.p3, PROTOCOL_CITES.p5],
    protocol: PROTOCOL_CITE,
  };
  assertRedacted(row);
  appendRow(CONTRAST, row);
  console.log(`GREEN_SEALED boundary=${boundary} candidate=${candidateSha} classification=${cls}`);
}

function contrastProblems(boundary) {
  const problems = [];
  const { rows, corrupt } = readEvidenceRows(CONTRAST);
  if (corrupt) return ['contrast.jsonl has a corrupt line'];
  const red = rows.find(r => r.kind === 'contrast-red' && r.boundary === boundary);
  const green = rows.find(r => r.kind === 'contrast-green' && r.boundary === boundary);
  if (rows.filter(r => r.kind === 'contrast-red' && r.boundary === boundary).length > 1) problems.push('more than one red contrast row');
  if (rows.filter(r => r.kind === 'contrast-green' && r.boundary === boundary).length > 1) problems.push('more than one green contrast row');
  if (!red) return ['no sealed red contrast row for this boundary'];
  if (!green) return ['no sealed green contrast row for this boundary'];
  const route = routeFor(boundary);
  if (!route || route.route !== 'fix') problems.push('contrast exists for a boundary without an authorized fix route');
  const attempts = readEvidenceRows(ATTEMPTS).rows;
  const redOut = attempts.find(r => r.kind === 'outcome' && r.attemptId === red.redAttemptId && r.boundary === boundary);
  if (!redOut || redOut.stdoutSha256 !== red.redStdoutSha256) problems.push('red row does not join the route red attempt by evidence digest');
  if (red.mechanism !== route?.mechanism) problems.push('red row mechanism differs from the route mechanism');
  return { problems, red, green, route };
}

/* Async companion: the git-dependent half of the contrast audit. */
async function contrastAuditProblems(boundary) {
  const base = contrastProblems(boundary);
  if (Array.isArray(base)) return base;
  const problems = base.problems;
  const { red, green, route } = base;
  if (JSON.stringify(green.selectorArgv) !== JSON.stringify(route?.frozenRecipe?.exactArgv)) {
    problems.push('green argv is not the frozen exact selector');
  }
  if (!green.tap?.matched || green.exit?.code !== 0 || green.exit?.signal) {
    problems.push('green row is not a valid passing named result (exit 0, no signal, TAP matched)');
  }
  if (green.joinClassification !== 'clean' && green.joinClassification !== 'clean-release') {
    problems.push(`green join classification ${green.joinClassification} — a masked observation earns no credit`);
  }
  const cand = await candidateAttest(green.candidateSha);
  problems.push(...cand.problems);
  if (cand.serverSha !== green.candidateServerSha256) problems.push('candidate server digest disagrees with the green row');
  if (cand.serverDiffSha !== green.serverDiffSha256) problems.push('candidate server diff digest disagrees with the green row');
  if (red.anchorServerSha256 !== (await serverShaAt(ANCHOR))) problems.push('red row anchor server digest disagrees with the anchor bytes');
  return problems;
}

async function cmdAuditContrast(args = []) {
  const idx = args.indexOf('--boundary');
  const boundary = idx === -1 ? null : args[idx + 1];
  if (!boundary || !BOUNDARIES[boundary]) {
    console.error('usage: driver.mjs audit-contrast --boundary FLK-04|FLK-05');
    process.exit(2);
  }
  const problems = await contrastAuditProblems(boundary);
  if (problems.length > 0) {
    console.error('CONTRAST_AUDIT_FAILED');
    for (const p of problems) console.error(`  - ${p}`);
    process.exit(1);
  }
  console.log(`CONTRAST_OK boundary=${boundary} (sealed matched red + green on the correction-only candidate, comparability attested)`);
}

/* ------------------------------ proof ------------------------------------ */

const PROOF_SLOT_COUNT = 20;

async function cmdProof(args = []) {
  const boundary = getFlag(args, '--boundary');
  const batchId = getFlag(args, '--batch');
  if (!boundary || !BOUNDARIES[boundary] || !batchId) {
    console.error('usage: driver.mjs proof --boundary FLK-04|FLK-05 --batch <unique-batch-id>');
    process.exit(2);
  }
  const spec = BOUNDARIES[boundary];
  const { rows, corrupt } = readEvidenceRows(PROOF);
  if (corrupt) {
    console.error('FATAL: proof.jsonl has a corrupt line');
    process.exit(1);
  }
  if (routeFor(boundary)?.route !== 'fix') {
    console.error(`FATAL: ${boundary} has no authorized fix route — proof slots are never reserved for a blocked boundary`);
    process.exit(1);
  }
  if (rows.some(r => r.kind === 'proof-batch' && r.boundary === boundary)) {
    console.error('FATAL: a proof batch already exists for this boundary — one batch per candidate, no repeat batch on the same candidate');
    process.exit(1);
  }
  if (rows.some(r => r.batchId === batchId)) {
    console.error(`FATAL: batch id ${batchId} is already used — batch ids must be unique across boundaries`);
    process.exit(1);
  }
  const greens = readEvidenceRows(CONTRAST).rows.filter(r => r.kind === 'contrast-green' && r.boundary === boundary);
  if (greens.length !== 1) {
    console.error('FATAL: proof requires exactly one sealed green contrast for this boundary');
    process.exit(1);
  }
  const green = greens[0];
  const liveServerSha = fileDigest(path.join(REPO_ROOT, 'server.js'));
  if (liveServerSha !== green.candidateServerSha256) {
    console.error('FATAL: live server.js is not the candidate bytes — proof slots must run on the correction-only candidate tree');
    process.exit(1);
  }
  if (fileDigest(path.join(REPO_ROOT, TEST_FILE)) !== FROZEN_TEST_SHA256 || fileDigest(path.join(REPO_ROOT, HELPER_FILE)) !== FROZEN_HELPER_SHA256) {
    console.error('FATAL: live fixture bytes drifted — proof refused (D-15)');
    process.exit(1);
  }
  const slots = Array.from({ length: PROOF_SLOT_COUNT }, (_, i) => `${batchId}-slot-${String(i + 1).padStart(2, '0')}`);
  appendRow(PROOF, {
    kind: 'proof-batch',
    boundary,
    batchId,
    candidateSha: green.candidateSha,
    candidateServerSha256: green.candidateServerSha256,
    slotCount: PROOF_SLOT_COUNT,
    slots,
    wall: new Date().toISOString(),
    slotSettings: 'ordinary runner settings; fresh server/workdir per slot (fresh fixture per exact-name invocation); original named case; plain env — no preload, no overlay, no retries, no replacements',
    countsToward: 'green-proof(P2)',
    protocol: PROTOCOL_CITE,
  });
  console.log(`[proof ${batchId}] reserved 20 slots for candidate ${green.candidateSha} — launching`);
  const argv = exactArgv(spec.caseName);
  const rawRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'phase156-proof-'));
  let failed = null;
  const runSlots = [];
  for (let i = 0; i < slots.length; i++) {
    const slot = slots[i];
    const rawDir = path.join(rawRoot, slot);
    fs.mkdirSync(rawDir, { recursive: true });
    const exit = await spawnAttempt({ argv, rawDir, label: slot, traced: false, timeoutMs: 240_000 });
    const stdout = fs.readFileSync(exit.stdoutFile, 'utf8');
    const tap = parseNamedTap(stdout, { code: exit.code, signal: exit.signal }, spec.caseName);
    const slotRow = {
      kind: 'proof-slot',
      boundary,
      batchId,
      slot,
      wall: new Date().toISOString(),
      exit: { code: exit.code, signal: exit.signal, durationMs: exit.durationMs },
      tap: { matched: tap.matched, summary: tap.summary, reasons: tap.reasons },
      stdoutSha256: fileDigest(exit.stdoutFile),
      countsToward: 'green-proof(P2)',
      protocol: PROTOCOL_CITE,
    };
    assertRedacted(slotRow);
    appendRow(PROOF, slotRow);
    runSlots.push({ slot, matched: tap.matched, summary: tap.summary });
    console.log(`[proof ${batchId}] ${slot}: ${tap.matched ? 'pass' : 'FAIL'}${tap.matched ? '' : ` — ${tap.reasons.join('; ')}`}`);
    if (!tap.matched) {
      failed = { slot, reasons: tap.reasons };
      break; // retain the failure; remaining slots stay unrun; no replacement
    }
  }
  const passed = runSlots.filter(s => s.matched).length;
  const unrun = failed ? slots.slice(runSlots.length) : [];
  appendRow(PROOF, {
    kind: 'proof-batch-result',
    boundary,
    batchId,
    candidateSha: green.candidateSha,
    status: failed ? 'failed' : 'passed',
    passed,
    total: PROOF_SLOT_COUNT,
    failedSlot: failed?.slot ?? null,
    failureReasons: failed?.reasons ?? [],
    unrunSlots: unrun,
    wall: new Date().toISOString(),
    protocol: PROTOCOL_CITE,
  });
  if (failed) {
    console.error(`PROOF_FAILED boundary=${boundary} batch=${batchId} — slot ${failed.slot} failed; ${unrun.length} slot(s) stay unrun; the batch is retained, never retried`);
    process.exit(1);
  }
  console.log(`PROOF_OK boundary=${boundary} batch=${batchId} candidate=${green.candidateSha} (20/20 fresh isolated, no retries)`);
}

async function proofAuditProblems(boundary, batchId = null) {
  const problems = [];
  const { rows, corrupt } = readEvidenceRows(PROOF);
  if (corrupt) return ['proof.jsonl has a corrupt line'];
  const batches = rows.filter(r => r.kind === 'proof-batch' && r.boundary === boundary && (batchId === null || r.batchId === batchId));
  if (batches.length !== 1) return [`expected exactly one proof batch for ${boundary}${batchId ? `/${batchId}` : ''}, found ${batches.length}`];
  const batch = batches[0];
  if (rows.filter(r => r.batchId === batch.batchId && r.boundary !== boundary).length > 0) problems.push('batch id overlaps another boundary');
  const slots = rows.filter(r => r.kind === 'proof-slot' && r.batchId === batch.batchId && r.boundary === boundary);
  const results = rows.filter(r => r.kind === 'proof-batch-result' && r.batchId === batch.batchId);
  if (slots.length !== PROOF_SLOT_COUNT) problems.push(`batch carries ${slots.length}/${PROOF_SLOT_COUNT} slot rows`);
  if (results.length !== 1) problems.push(`batch carries ${results.length} result rows`);
  const uniqueSlots = new Set(slots.map(s => s.slot));
  if (uniqueSlots.size !== slots.length) problems.push('duplicate slot ids');
  if (JSON.stringify([...uniqueSlots].sort()) !== JSON.stringify([...batch.slots].sort())) problems.push('slot ids disagree with the reservation');
  for (const s of slots) {
    if (!s.tap?.matched) problems.push(`slot ${s.slot} is not a passing named result`);
    if (s.exit?.code !== 0 || s.exit?.signal) problems.push(`slot ${s.slot} did not exit 0 cleanly`);
    if (!s.stdoutSha256) problems.push(`slot ${s.slot} missing evidence digest`);
  }
  if (results[0]) {
    if (results[0].status !== 'passed' || results[0].passed !== PROOF_SLOT_COUNT) problems.push('batch result is not 20/20 passed');
    if (results[0].candidateSha !== batch.candidateSha) problems.push('batch result candidate disagrees with the reservation');
  }
  const greens = readEvidenceRows(CONTRAST).rows.filter(r => r.kind === 'contrast-green' && r.boundary === boundary);
  if (greens.length === 1 && greens[0].candidateSha !== batch.candidateSha) problems.push('batch candidate disagrees with the sealed green contrast');
  if (fileDigest(path.join(REPO_ROOT, TEST_FILE)) !== FROZEN_TEST_SHA256 || fileDigest(path.join(REPO_ROOT, HELPER_FILE)) !== FROZEN_HELPER_SHA256) {
    problems.push('live fixture bytes drifted from the frozen attestations');
  }
  return problems;
}

async function cmdAuditProof(args = []) {
  const boundary = getFlag(args, '--boundary');
  const batchId = getFlag(args, '--batch');
  if (!boundary || !BOUNDARIES[boundary] || !batchId) {
    console.error('usage: driver.mjs audit-proof --boundary FLK-04|FLK-05 --batch <batch-id>');
    process.exit(2);
  }
  const problems = await proofAuditProblems(boundary, batchId);
  if (problems.length > 0) {
    console.error('PROOF_AUDIT_FAILED');
    for (const p of problems) console.error(`  - ${p}`);
    process.exit(1);
  }
  console.log(`PROOF_AUDIT_OK boundary=${boundary} batch=${batchId} (20 unique slots, all unskipped passes with exit 0, evidence digests verified)`);
}

/* --------------------------- audit-fix-step ------------------------------ */

async function cmdAuditFixStep(args = []) {
  const step = Number(getFlag(args, '--step'));
  if (step !== 1 && step !== 2) {
    console.error('usage: driver.mjs audit-fix-step --step 1|2');
    process.exit(2);
  }
  const order = ['FLK-04', 'FLK-05']; // fixed authorization order
  const problems = [];
  const report = {};
  for (const b of order) {
    const route = routeFor(b);
    if (!route || route.route !== 'fix') {
      report[b] = { authorized: false, route: route?.route ?? 'open', disposition: 'no contrast/proof reserved, no runtime edit, no proof slots consumed (ROUTE_BLOCKED — owner adjudication owns it)' };
      if (step === 2) {
        const { rows } = readEvidenceRows(PROOF);
        const notApplicable = rows.some(
          r => r.kind === 'proof-step-status' && r.boundary === b && r.step === 2 && r.status === 'not-applicable' && /ROUTE_BLOCKED|keep-open|owner-review/.test(r.reason ?? ''),
        );
        if (!notApplicable) problems.push(`${b}: second-fix step requires an explicit not-applicable record in proof.jsonl (no manufacturing of batch records)`);
      }
      continue;
    }
    report[b] = { authorized: true, route: 'fix', mechanism: route.mechanism, causeClass: route.causeClass };
    const cp = await contrastAuditProblems(b);
    if (cp.length > 0) problems.push(`${b}: contrast audit failed — ${cp.join('; ')}`);
    const { rows } = readEvidenceRows(PROOF);
    const batch = rows.find(r => r.kind === 'proof-batch' && r.boundary === b);
    if (!batch) {
      problems.push(`${b}: no reserved proof batch`);
      continue;
    }
    const pp = await proofAuditProblems(b, batch.batchId);
    if (pp.length > 0) problems.push(`${b}: proof audit failed — ${pp.join('; ')}`);
    report[b].candidateSha = batch.candidateSha;
    report[b].batchId = batch.batchId;
    report[b].proof = '20/20 fresh isolated, no retries';
  }
  if (Object.values(report).every(r => !r.authorized)) {
    console.log(`NO_AUTHORIZED_FIX (step ${step}: no boundary carries an authorized fix route — zero candidate, zero proof credit)`);
    return;
  }
  if (problems.length > 0) {
    console.error(`FIX_STEP_AUDIT_FAILED step=${step}`);
    for (const p of problems) console.error(`  - ${p}`);
    process.exit(1);
  }
  console.log(`FIX_STEP_OK step=${step}`);
  for (const [b, r] of Object.entries(report)) {
    console.log(`  ${b}: ${r.authorized ? `qualified candidate=${r.candidateSha} batch=${r.batchId} (${r.proof}; ${r.mechanism}, ${r.causeClass})` : `${r.route} — ${r.disposition}`}`);
  }
}

/* ------------------------------ qualify ----------------------------------
   NEVER launches. Seals the composition intent, then (after the executor has
   run the exact GATE_ARGV command itself, exactly once, on the candidate
   root with a privately owned disposable Postgres) seals the gate result
   from the retained log. --no-gate records an explicit non-run with reason
   (no qualifying patch or blocked provisioning) and zero joint credit. */

function extractQualifyRows(md, kind) {
  const re = new RegExp(`<!-- gsd156:${kind} (\\{.*?\\}) -->`, 'g');
  const rows = [];
  let m;
  while ((m = re.exec(md)) !== null) {
    try {
      rows.push(JSON.parse(m[1]));
    } catch {
      /* a malformed marker line is caught by the audit below */
    }
  }
  return rows;
}

function parseGateSummary(text) {
  const summary = {};
  const failNames = [];
  const skipNames = [];
  const pgMatrixLive = [];
  for (const l of text.split('\n')) {
    let m = l.match(/^# (tests|pass|fail|skipped|cancelled|todo)\s+(\d+)/);
    if (!m) m = l.trim().match(/^ℹ\s+(tests|pass|fail|skipped|cancelled|todo)\s+(\d+)/);
    if (m) summary[m[1]] = Number(m[2]);
    const t = l.trim();
    if (/^(not ok\s+\d+\s+-|✖\s+)/.test(t)) failNames.push(t.replace(/^(not ok\s+\d+\s+-|✖\s+)/, '').slice(0, 100));
    if (/# SKIP/.test(t) || /^\s*[﹣–]\s+/.test(l)) skipNames.push(t.slice(0, 120));
    if (/pg matrix:/.test(t) && /^(ok\s+\d+\s+-|✔)\s*/.test(t) && !/SKIP|﹣/.test(t)) pgMatrixLive.push(t.slice(0, 120));
  }
  return {
    summary,
    failNames: failNames.slice(0, 20),
    skipCount: skipNames.length,
    skipNames: skipNames.slice(0, 60),
    pgMatrixLiveCount: pgMatrixLive.length,
    pgMatrixLiveNames: pgMatrixLive.slice(0, 15),
  };
}

async function cmdQualify(args = []) {
  const candidateSha = getFlag(args, '--candidate');
  const gateLog = getFlag(args, '--gate-log');
  const gateExitRaw = getFlag(args, '--gate-exit');
  const noGate = args.includes('--no-gate');
  const noGateReason = getFlag(args, '--reason');
  if (!candidateSha) {
    console.error('usage: driver.mjs qualify --candidate <sha> [--gate-log <path> --gate-exit <n> | --no-gate --reason "..."]');
    process.exit(2);
  }
  const md = safeRead(QUALIFICATION_MD);
  const intents = extractQualifyRows(md, 'qualify-intent');
  const results = extractQualifyRows(md, 'qualify-result');

  /* The composition may only carry independently qualified patches. */
  const stepProblems = [];
  const qualified = [];
  for (const b of ['FLK-04', 'FLK-05']) {
    const route = routeFor(b);
    if (route?.route !== 'fix') continue;
    const cp = await contrastAuditProblems(b);
    const { rows } = readEvidenceRows(PROOF);
    const batch = rows.find(r => r.kind === 'proof-batch' && r.boundary === b);
    const pp = batch ? await proofAuditProblems(b, batch.batchId) : ['no reserved proof batch'];
    if (cp.length === 0 && pp.length === 0) qualified.push({ boundary: b, candidateSha: batch.candidateSha, batchId: batch.batchId });
    else stepProblems.push(`${b}: ${[...cp, ...pp].join('; ')}`);
  }
  if (qualified.length === 0) {
    console.error('FATAL: no independently qualified patch exists — the gate must not run; record the non-run with --no-gate and claim zero joint credit');
    process.exit(1);
  }
  if (stepProblems.length > 0) {
    console.error('FATAL: qualification preconditions unmet:\n  - ' + stepProblems.join('\n  - '));
    process.exit(1);
  }
  const composition = qualified.filter(q => q.candidateSha === candidateSha);
  if (composition.length !== qualified.length) {
    console.error(`FATAL: the qualification candidate ${candidateSha} must BE the composition of every qualified patch (${qualified.map(q => `${q.boundary}=${q.candidateSha}`).join(', ')}) — never qualify an unreviewed composition`);
    process.exit(1);
  }
  const cand = await candidateAttest(candidateSha);
  if (cand.problems.length > 0) {
    console.error('FATAL: candidate attestation failed:\n  - ' + cand.problems.join('\n  - '));
    process.exit(1);
  }

  if (gateLog === null && !noGate) {
    if (intents.some(r => r.candidateSha === candidateSha)) {
      console.error('FATAL: a qualification intent is already sealed for this candidate — the gate runs exactly once');
      process.exit(1);
    }
    if (results.length > intents.length) {
      console.error('FATAL: a qualification result exists without its intent');
      process.exit(1);
    }
    const row = {
      candidateSha,
      candidateServerSha256: cand.serverSha,
      boundaries: qualified.map(q => q.boundary),
      perBoundaryBatches: qualified.map(q => ({ boundary: q.boundary, batchId: q.batchId })),
      gateCommand: GATE_ARGV.join(' '),
      gateEnvironment: 'privately owned local disposable Postgres via POSTGRES_TEST_URL (owned scratch only, DSN never printed, service removed afterward); live matrix cases required, not default skips',
      wall: new Date().toISOString(),
      protocolCites: [PROTOCOL_CITES.p2, PROTOCOL_CITES.p5, PROTOCOL_CITES.p8],
      protocol: PROTOCOL_CITE,
    };
    assertRedacted(row);
    fs.appendFileSync(QUALIFICATION_MD, `<!-- gsd156:qualify-intent ${JSON.stringify(row)} -->\n`);
    console.log(`QUALIFY_INTENT_OK candidate=${candidateSha} boundaries=${qualified.map(q => q.boundary).join('+')} — run the gate command exactly once from the candidate root, then seal the result`);
    return;
  }

  if (noGate) {
    if (intents.some(r => r.candidateSha === candidateSha)) {
      console.error('FATAL: an intent exists for this candidate — the gate was authorized to run; a non-run record contradicts the sealed intent');
      process.exit(1);
    }
    const row = {
      candidateSha,
      status: 'no-gate-nonrun',
      reason: noGateReason ?? 'no qualifying patch or unavailable gate environment',
      jointCredit: 0,
      wall: new Date().toISOString(),
      protocol: PROTOCOL_CITE,
    };
    assertRedacted(row);
    fs.appendFileSync(QUALIFICATION_MD, `<!-- gsd156:qualify-result ${JSON.stringify(row)} -->\n`);
    console.log(`QUALIFY_NONRUN_RECORDED candidate=${candidateSha} (zero joint credit)`);
    return;
  }

  const intent = intents.find(r => r.candidateSha === candidateSha);
  if (!intent) {
    console.error('FATAL: seal the qualification intent first (qualify --candidate SHA)');
    process.exit(1);
  }
  if (results.some(r => r.candidateSha === candidateSha)) {
    console.error('FATAL: a gate result is already sealed for this candidate — exactly one gate run');
    process.exit(1);
  }
  if (!fs.existsSync(gateLog)) {
    console.error(`FATAL: gate log ${gateLog} not found`);
    process.exit(1);
  }
  const gateExit = Number(gateExitRaw);
  if (!Number.isInteger(gateExit)) {
    console.error('FATAL: --gate-exit must be the recorded integer exit code of the single gate run');
    process.exit(1);
  }
  const gate = parseGateSummary(fs.readFileSync(gateLog, 'utf8'));
  const greenGate = gateExit === 0 && (gate.summary.fail ?? 1) === 0;
  const row = {
    candidateSha,
    gateLogPath: path.relative(REPO_ROOT, gateLog),
    gateLogSha256: fileDigest(gateLog),
    gateExit,
    gateSummary: gate.summary,
    gateFailNames: gate.failNames,
    gateSkipCount: gate.skipCount,
    matrixExecuted: gate.pgMatrixLiveCount >= 5,
    matrixEvidence: { liveCaseCount: gate.pgMatrixLiveCount, names: gate.pgMatrixLiveNames },
    status: greenGate ? (gate.pgMatrixLiveCount >= 5 ? 'green-live-matrix' : 'green-matrix-unproven') : 'red',
    wall: new Date().toISOString(),
    protocol: PROTOCOL_CITE,
  };
  assertRedacted(row);
  fs.appendFileSync(QUALIFICATION_MD, `<!-- gsd156:qualify-result ${JSON.stringify(row)} -->\n`);
  if (row.status === 'green-live-matrix') {
    console.log(`QUALIFY_RESULT_OK candidate=${candidateSha} exit=${gateExit} tests=${gate.summary.tests} pass=${gate.summary.pass} fail=${gate.summary.fail} skipped=${gate.summary.skipped} matrix=live(${gate.pgMatrixLiveCount} live pg cases)`);
  } else if (row.status === 'green-matrix-unproven') {
    console.log(`QUALIFY_RESULT_SEALED candidate=${candidateSha} green exit=${gateExit} BUT live pg-matrix execution unproven (${gate.pgMatrixLiveCount} live cases detected) — qualification is incomplete, honest status sealed`);
    process.exit(1);
  } else {
    console.log(`QUALIFY_RESULT_RED candidate=${candidateSha} exit=${gateExit} fail=${gate.summary.fail} — sealed honestly, zero joint credit`);
    process.exit(1);
  }
}

/* ---------------------------- audit-closure ------------------------------ */

async function cmdAuditClosure() {
  const problems = [];
  const qualified = [];
  for (const b of ['FLK-04', 'FLK-05']) {
    const route = routeFor(b);
    if (route?.route !== 'fix') {
      /* Honest negative space: a blocked boundary must carry ZERO contrast
         or proof rows — no borrowed credit, no manufactured records. */
      const cRows = readEvidenceRows(CONTRAST).rows.filter(r => r.boundary === b);
      const pRows = readEvidenceRows(PROOF).rows.filter(r => r.boundary === b && r.kind !== 'proof-step-status');
      if (cRows.length > 0) problems.push(`${b}: contrast rows exist for a boundary without an authorized fix route`);
      if (pRows.length > 0) problems.push(`${b}: proof rows exist for a boundary without an authorized fix route`);
      continue;
    }
    const cp = await contrastAuditProblems(b);
    const { rows } = readEvidenceRows(PROOF);
    const batch = rows.find(r => r.kind === 'proof-batch' && r.boundary === b);
    const pp = batch ? await proofAuditProblems(b, batch.batchId) : ['no reserved proof batch'];
    if (cp.length === 0 && pp.length === 0) qualified.push({ boundary: b, candidateSha: batch.candidateSha, batchId: batch.batchId, route });
    else problems.push(`${b}: qualification audits failed — ${[...cp, ...pp].join('; ')}`);
  }

  /* The qualification record: intent + result markers for the exact
     integrated candidate, plus the honest-disposition prose markers. */
  const md = safeRead(QUALIFICATION_MD);
  const intents = extractQualifyRows(md, 'qualify-intent');
  const results = extractQualifyRows(md, 'qualify-result');
  if (qualified.length > 0) {
    const candidateSha = qualified[0].candidateSha;
    if (qualified.some(q => q.candidateSha !== candidateSha)) problems.push('qualified patches do not share one integrated candidate SHA — composition conflict, escalate');
    const intent = intents.find(r => r.candidateSha === candidateSha);
    const result = results.find(r => r.candidateSha === candidateSha);
    if (!intent) problems.push('no sealed qualification intent for the integrated candidate');
    if (!result) problems.push('no sealed gate result for the integrated candidate');
    if (result) {
      if (result.status !== 'green-live-matrix') problems.push(`gate result status ${result.status} — promotion requires exit 0, zero failures and a live pg matrix`);
      if (result.gateSummary && (result.gateSummary.fail ?? 1) !== 0) problems.push('gate result carries failures');
      if (!intent || intent.gateCommand !== GATE_ARGV.join(' ')) problems.push('sealed gate command differs from the frozen exact command');
      for (const marker of ['Pending exact-SHA ordinary qualification (Phase 159)', 'independent proofs']) {
        if (!md.includes(marker)) problems.push(`156-QUALIFICATION.md missing marker: ${marker}`);
      }
      if (!md.includes(candidateSha)) problems.push('156-QUALIFICATION.md does not cite the promoted candidate SHA');
    }
  } else if (results.some(r => r.jointCredit !== 0) && intents.length === 0) {
    problems.push('a no-gate record must claim zero joint credit');
  }

  /* Honest disposition: every boundary without a qualified fix must be
     recorded as not fixed (never as repaired). */
  for (const b of ['FLK-04', 'FLK-05']) {
    const q = qualified.find(x => x.boundary === b);
    if (q) continue;
    const marker = new RegExp(`${b}[^\\n]*not fixed|not fixed[^\\n]*${b}`, 'i');
    if (!marker.test(md)) problems.push(`156-QUALIFICATION.md must record ${b} as explicitly not fixed (zero credit)`);
  }

  /* FLK records: pre-chase byte prefix preserved via git; appended sections
     carry the dated outcomes. */
  const gitDir = await run('git', ['rev-parse', '--git-dir']);
  const ledgerPath = path.join(gitDir.stdout.trim(), 'gsd-plan-head-before-156-03');
  const preHead = fs.existsSync(ledgerPath) ? safeRead(ledgerPath).trim() : null;
  for (const [b, file, mustHave, mustNot] of [
    ['FLK-05', 'FLK-05.md', [/product-bug/, /fix SHA|candidate/i], [/status: *fixed/i]],
    ['FLK-04', 'FLK-04.md', [/not fixed|remains open/i], [/status: *fixed/i]],
  ]) {
    const p = path.join(REPO_ROOT, '.planning', 'milestones', 'v3.23-phases', '154-evidence-intake-proof-protocol', 'evidence', file);
    const live = safeRead(p);
    if (!live) problems.push(`${file} missing`);
    if (preHead) {
      const d = await run('git', ['show', `${preHead}:${path.relative(REPO_ROOT, p)}`], { maxBuffer: 16 * 1024 * 1024 });
      if (d.code === 0) {
        const prefix = d.stdout;
        if (!live.startsWith(prefix)) problems.push(`${file} lost its pre-chase byte prefix (append-only violated)`);
      } else {
        problems.push(`${file}: pre-chase version not readable at ${preHead}`);
      }
    }
    for (const re of mustHave) if (!re.test(live)) problems.push(`${file} missing required appended record matching ${re}`);
    for (const re of mustNot) if (re.test(live)) problems.push(`${file} must not claim ${re} (honest disposition)`);
    if (b === 'FLK-05' && qualified.length > 0) {
      const sha = qualified[0].candidateSha;
      if (sha && !live.includes(sha.slice(0, 8))) problems.push(`FLK-05.md does not cite the fix/gate SHA ${sha}`);
    }
  }

  if (problems.length > 0) {
    console.error('CLOSURE_AUDIT_FAILED');
    for (const p of problems) console.error(`  - ${p}`);
    process.exit(1);
  }
  console.log(`CLOSURE_AUDIT_OK (qualified: ${qualified.map(q => q.boundary).join(', ') || 'none'}; candidate: ${qualified[0]?.candidateSha ?? 'n/a'}; every non-qualified branch recorded honestly not fixed)`);
}

const USAGE = `Phase 156 diagnostics driver — frozen cross-wave interface

Implemented:
  calibrate --boundary FLK-04|FLK-05   one bounded calibration series (reference + one preload fallback)
  audit-calibration [--boundary X]     no-launch audit; BOUNDARY_CAPTURE_OK / CAPTURE_OK
  controls                             synthetic classifier controls (no product launches)
  diagnose --cycle 1|2                 predeclared loaded replay + alternating traced isolated expansion (P6 budget)
  audit-diagnosis [--decisions | --boundary X --require-route]
                                       DIAGNOSIS_AUDIT_OK / DECISIONS_AUDIT_OK / FIX_ROUTE_OK / ROUTE_BLOCKED
  decide --boundary X --decision ...   record the owner's dated decision for a stopped owner-review boundary
  contrast --boundary ID --side red|green [--candidate SHA]
                                       RED_SEALED (sealed natural red, no replay) / GREEN_SEALED (one traced launch on the candidate)
  audit-contrast --boundary ID         CONTRAST_OK (no-launch)
  proof --boundary ID --batch ID       PROOF_OK — exactly the 20 reserved slots, plain env, zero retries
  audit-proof --boundary ID --batch ID PROOF_AUDIT_OK (no-launch)
  audit-fix-step --step 1|2            FIX_STEP_OK / NO_AUTHORIZED_FIX (no-launch)
  qualify --candidate SHA [--gate-log P --gate-exit N | --no-gate --reason R]
                                       QUALIFY_INTENT_OK / QUALIFY_RESULT_OK (never launches)
  audit-closure                        CLOSURE_AUDIT_OK (no-launch)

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
  if (verb === 'diagnose') return cmdDiagnose(args);
  if (verb === 'audit-diagnosis') return cmdAuditDiagnosis(args);
  if (verb === 'decide') return cmdDecide(args);
  if (verb === 'reparse-loaded') return cmdReparseLoaded(args);
  if (verb === 'contrast') return cmdContrast(args);
  if (verb === 'audit-contrast') return cmdAuditContrast(args);
  if (verb === 'proof') return cmdProof(args);
  if (verb === 'audit-proof') return cmdAuditProof(args);
  if (verb === 'audit-fix-step') return cmdAuditFixStep(args);
  if (verb === 'qualify') return cmdQualify(args);
  if (verb === 'audit-closure') return cmdAuditClosure(args);
  console.error(USAGE);
  process.exit(2);
}

main().catch(err => {
  console.error(`driver error: ${err?.stack ?? err}`);
  process.exit(1);
});
