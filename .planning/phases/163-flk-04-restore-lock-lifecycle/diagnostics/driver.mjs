#!/usr/bin/env node
/* driver.mjs — Phase 163 FLK-04 diagnostics driver (restore lock lifecycle).
 *
 * Fail-first evidence rig for the reopened FLK-04 branch (D-07/D-08/D-09).
 * Reuses the Phase 156 harness plumbing as-is (D-07): capture-lock.mjs
 * adapter (with the 163 token-identity extension), reader-preload.mjs
 * (verbatim copy), sidecar committed-visibility sampler, exact-name isolated
 * launches. This driver NEVER edits the shipped server, the red test file or
 * any helper (D-15/D-21 discipline carried over), never installs packages
 * (Node built-ins only), never forces fixture state.
 *
 * Baseline integrity (T-163-01): every capture run FIRST asserts
 * `git status --porcelain` EMPTY for server.js / export/restore.js /
 * test/restore-overwrite.test.mjs (refuse to capture on dirty product bytes,
 * mirroring 156's calibration refusal conditions) and that the FLK-04
 * surface is byte-identical to the sealed 160 candidate pin (D-08
 * anchor-equivalent bytes). Refusal aborts the run before any launch.
 *
 * Budget (D-07 / 156-ROUTE reopened ruling): ≤30 isolated traced exact-name
 * launches, 2 session-cycles, never extended mid-plan. Ledger:
 * evidence/capture-attempts.jsonl (append-only: intent BEFORE launch, first
 * raw outcome BEFORE interpretation, P4/P5). Qualifying rows are appended to
 * evidence/163-EVIDENCE-MANIFEST.jsonl (identity-complete rows only — D-09
 * witness bar: an honest-gap capture is refused, never persisted).
 *
 * Subcommands:
 *   capture --single [--require-identity-fields]
 *        One passive-first reference run (uninstrumented, not a slot) then
 *        ONE traced isolated exact-name launch → one manifest row.
 *   capture --chase [--cap N]
 *        Traced isolated launches until a qualifying red (classification
 *        "late" at the actual :882 read — RESEARCH fact 2 finish-then-release
 *        ordering) or the budget cap is reached (honest exhaustion, exit 3 —
 *        never relax capture conditions, never retry-mask, D-07).
 *   seal-diagnosis
 *        Prepend the seal row (sha256 of 163-DIAGNOSIS.md) as manifest line 1.
 *        Idempotent: refuses to reseal over a different hash.
 *   audit diagnosis --require-gated --budget-check
 *        Diagnosis gate audit: note exists, declares the gate over 163-02 /
 *        163-03, records the SC1 discrimination with 156-aligned terms,
 *        budget within caps, manifest seal matches the note's sha256.
 *        Audits never launch anything.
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
const MANIFEST = path.join(EVIDENCE_DIR, '163-EVIDENCE-MANIFEST.jsonl');
const ATTEMPTS = path.join(EVIDENCE_DIR, 'capture-attempts.jsonl');
const DIAGNOSIS = path.join(PHASE_DIR, '163-DIAGNOSIS.md');
const REPO_ROOT = path.resolve(PHASE_DIR, '..', '..', '..');
const PRELOAD_PATH = path.join(DIAG_DIR, 'reader-preload.mjs');

const { CASE_LOCK, FIXTURE_DIR_PREFIX, hashId, assertRedacted, joinLock, requireIdentityComplete } = await import(
  pathToFileURL(path.join(DIAG_DIR, 'capture-lock.mjs'))
);

/* Sealed 160 CONTRACTS §FLK-04 coordinates. Anchor-equivalence for the FLK-04
 * surface = byte-identical to the frozen candidate pin; the current HEAD and
 * per-file sha256s are recorded as the run coordinates (candidate + HEAD pin
 * + stage + run identity). */
const CANDIDATE_PIN = '7a6eb2a458c49b6a02018fb645d1b6a8ab9dd046';
const SEAL_TIME_HEAD_PIN = '5dc6e7e2a947fb67e366d47814dac0fac999de5e';
const TEST_FILE = 'test/restore-overwrite.test.mjs';
const PRODUCT_FILES = ['server.js', 'export/restore.js', TEST_FILE];
const ASSERTION_SIG = 'lock-read-882';
const ASSERT_882_TEXT = 'the lock released';

const SLOT_CAP = 30;
const SESSIONS_CAP = 2;
const PROTOCOL_REL =
  '.planning/milestones/v3.23-phases/154-evidence-intake-proof-protocol/evidence/PROTOCOL.md';
const BOUNDARY = 'FLK-04';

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

function appendRow(file, row) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.appendFileSync(file, `${JSON.stringify(row)}\n`);
}

function readJsonl(file) {
  if (!fs.existsSync(file)) return [];
  const rows = [];
  for (const line of fs.readFileSync(file, 'utf8').split('\n')) {
    if (!line.trim()) continue;
    try {
      rows.push(JSON.parse(line));
    } catch {
      return { rows, corruptLine: true };
    }
  }
  return rows;
}

/* ----------------------- baseline integrity (T-163-01) ------------------ */

async function baselineIntegrity() {
  const st = await run('git', ['status', '--porcelain', '--', ...PRODUCT_FILES]);
  if (st.stdout.trim() !== '') {
    return { ok: false, why: `dirty product bytes — capture refused (T-163-01):\n${st.stdout}` };
  }
  const head = (await run('git', ['rev-parse', 'HEAD'])).stdout.trim();
  const pin = await run('git', ['diff', '--exit-code', CANDIDATE_PIN, 'HEAD', '--', ...PRODUCT_FILES]);
  const pinClean = pin.code === 0;
  const shas = {};
  for (const f of PRODUCT_FILES) shas[f] = fileDigest(path.join(REPO_ROOT, f));
  const attest = {
    head,
    candidatePin: CANDIDATE_PIN,
    sealTimeHeadPin: SEAL_TIME_HEAD_PIN,
    flk04SurfacePinClean: pinClean,
    productSha256: shas,
    preloadSha256: fileDigest(PRELOAD_PATH),
    protocol: PROTOCOL_REL,
    node: process.version,
    platform: `${process.platform}/${process.arch}`,
  };
  if (!pinClean) {
    return { ok: false, why: `FLK-04 surface drifted from the sealed candidate pin ${CANDIDATE_PIN} — anchor-equivalence refused (D-08)`, attest };
  }
  return { ok: true, attest };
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
  return {
    matched: reasons.length === 0,
    okExactLine: okExact && !okExactSkip,
    notOkNamed,
    red: notOkNamed && stdout.includes(ASSERT_882_TEXT),
    summary,
    reasons,
  };
}

function exactArgv(caseName) {
  const pattern = `^${caseName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`;
  return [
    'node', '--test', '--test-concurrency=2', '--test-timeout=120000', '--test-reporter=tap',
    `--test-name-pattern=${pattern}`, TEST_FILE,
  ];
}

/* --------------------------- attempt spawn ----------------------------- */

function spawnAttempt({ argv, rawDir, label = 'attempt', traced = false, timeoutMs = 240_000 }) {
  const startedWall = new Date().toISOString();
  const startedMs = Date.now();
  const env = { ...process.env };
  delete env.GSD_156_TRACE;
  delete env.GSD_156_TRACE_JSONL;
  delete env.GSD_156_BOUNDARY;
  if (traced) {
    env.GSD_156_TRACE = '1';
    env.GSD_156_TRACE_JSONL = path.join(rawDir, 'events-preload.jsonl');
    env.GSD_156_BOUNDARY = BOUNDARY;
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
   Ported from the 156 driver verbatim in behavior: independent
   committed-visibility plane, readOnly connections, stops on the earlier of
   fixture deletion, process exit (+grace), 1s after the actual assertion
   read (preload horizon), or a hard deadline. Never extends fixture
   lifetime for observation. */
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
      this.seen.set(name, { dbPath, dev: st.dev, ino: st.ino, canonical: fs.realpathSync(dbPath) });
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

function sampleFnFor() {
  return dbPath => {
    const db = new DatabaseSync(dbPath, { readOnly: true });
    try {
      db.exec('pragma busy_timeout = 3000');
      const lockRow = db.prepare('select claimed_by, claimed_at from restore_lock where id = 1').get();
      const runs = db
        .prepare("select id, status, stage, trigger, created_by from restore_runs where trigger = 'overwrite'")
        .all();
      return {
        lock: lockRow ? { claimedBy: hashId(lockRow.claimed_by), claimedAt: lockRow.claimed_at ?? null } : null,
        runs: runs.map(r => ({ id: hashId(r.id), status: r.status, stage: r.stage, createdBy: hashId(r.created_by) })),
      };
    } finally {
      db.close();
    }
  };
}

/* --------------------------- budget ledger ----------------------------- */

function readAttempts() {
  const parsed = readJsonl(ATTEMPTS);
  if (!Array.isArray(parsed)) return { rows: parsed.rows, corruptLine: true };
  return { rows: parsed };
}

function budgetState(rows) {
  let slots = 0;
  const sessions = new Set(rows.filter(r => r.kind === 'session').map(r => r.sessionId));
  for (const r of rows) {
    if (r.kind === 'outcome' && r.slotKind === 'isolated-traced' && r.slotConsumed) slots += 1;
  }
  return { slots, sessions: sessions.size };
}

/* --------------------- passive-first reference run --------------------- */

async function passiveReferenceIfNeeded(rows, attest, rawDir) {
  if (rows.some(r => r.kind === 'session')) return { ran: false };
  const sessionId = `163-flk04-s${sessionsUsed(rows) + 1}-${new Date().toISOString().replace(/[:.]/g, '-')}`;
  appendRow(ATTEMPTS, {
    kind: 'session',
    sessionId,
    boundary: BOUNDARY,
    wall: new Date().toISOString(),
    note: 'session-cycle opened (D-07 budget: ≤30 traced isolated slots, ≤2 session-cycles); passive-first uninstrumented reference run before any traced launch (D-02)',
    attest,
  });
  const argv = exactArgv(CASE_LOCK);
  appendRow(ATTEMPTS, {
    kind: 'intent',
    attemptId: `${sessionId}-reference`,
    sessionId,
    boundary: BOUNDARY,
    slotKind: 'reference-uninstrumented',
    traced: false,
    argv,
    wall: new Date().toISOString(),
    attest,
    hypothesis: 'the exact :882 case passes uninstrumented on the unchanged baseline before any instrumented capture (passive-first, D-02)',
    countsToward: 'none (reference run, not a slot)',
    protocol: PROTOCOL_REL,
  });
  const sampler = new FixtureSampler({ rawDir, dirPrefix: FIXTURE_DIR_PREFIX, sampleFn: sampleFnFor(), label: 'reference-sidecar' });
  sampler.start();
  const exit = await spawnAttempt({ argv, rawDir, label: 'reference', traced: false, timeoutMs: 240_000 });
  sampler.markAttemptExit();
  await new Promise(r => setTimeout(r, 600));
  sampler.stop('attempt-complete');
  const stdout = fs.readFileSync(exit.stdoutFile, 'utf8');
  const tap = parseNamedTap(stdout, { code: exit.code, signal: exit.signal }, CASE_LOCK);
  appendRow(ATTEMPTS, {
    kind: 'outcome',
    attemptId: `${sessionId}-reference`,
    sessionId,
    boundary: BOUNDARY,
    slotKind: 'reference-uninstrumented',
    slotConsumed: false,
    wall: new Date().toISOString(),
    exit: { code: exit.code, signal: exit.signal, durationMs: exit.durationMs, startedWall: exit.startedWall, endedWall: exit.endedWall },
    tap: { matched: tap.matched, summary: tap.summary, reasons: tap.reasons },
    stdoutSha256: exit.stdoutSha,
    sidecar: { samples: sampler.samples, samplingErrors: sampler.samplingErrors, stopReason: sampler.stopReason },
    countsToward: 'none (reference run, not a slot)',
    protocol: PROTOCOL_REL,
  });
  if (!tap.matched) {
    return {
      ran: true,
      ok: false,
      why: `uninstrumented reference did not produce a valid passing named result: ${tap.reasons.join('; ')} — refusing to instrument a broken baseline`,
      exit,
    };
  }
  return { ran: true, ok: true, sessionId, exit };
}

function sessionsUsed(rows) {
  return new Set(rows.filter(r => r.kind === 'session').map(r => r.sessionId)).size;
}

/* --------------------------- traced capture ---------------------------- */

async function cmdCapture(args) {
  const single = args.includes('--single');
  const chase = args.includes('--chase');
  if (single === chase) {
    console.error('usage: driver.mjs capture --single|--chase [--cap N] [--require-identity-fields]');
    process.exit(2);
  }
  const requireIdentity = args.includes('--require-identity-fields');
  const capIdx = args.indexOf('--cap');
  let chaseCap = capIdx !== -1 ? Number(args[capIdx + 1]) : Infinity;
  if (Number.isNaN(chaseCap) || chaseCap < 1) process.exit(2);

  const bi = await baselineIntegrity();
  if (!bi.ok) {
    console.error(`FATAL: ${bi.why}`);
    process.exit(1);
  }
  let ledger = readAttempts();
  if (ledger.corruptLine) {
    console.error('FATAL: capture-attempts.jsonl has a corrupt line — append-only ledger must stay parseable');
    process.exit(1);
  }
  let budget = budgetState(ledger.rows);
  if (budget.slots >= SLOT_CAP) {
    console.error(`BUDGET_EXHAUSTED slots=${budget.slots}/${SLOT_CAP} sessions=${budget.sessions}/${SESSIONS_CAP} — no new launches (D-07, never extended mid-plan)`);
    process.exit(3);
  }

  const rawDir = fs.mkdtempSync(path.join(os.tmpdir(), 'phase163-raw-'));
  /* Owned stale-debris cleanup: fixture dirs leaked by earlier FAILED runs of
     these diagnostics (unique prefix, strictly older than this process). */
  const procStartMs = Date.now();
  let staleCleaned = 0;
  for (const name of fs.readdirSync(os.tmpdir())) {
    if (!name.startsWith(FIXTURE_DIR_PREFIX)) continue;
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
  const attest = { ...bi.attest, staleDebrisCleanedAtStart: staleCleaned, tmpdir: os.tmpdir() };

  const ref = await passiveReferenceIfNeeded(ledger.rows, attest, rawDir);
  if (ref.ran && !ref.ok) {
    console.error(`FATAL: ${ref.why}`);
    process.exit(1);
  }
  if (ref.ran) {
    ledger = readAttempts();
    budget = budgetState(ledger.rows);
  }

  const argv = exactArgv(CASE_LOCK);
  const maxRuns = single ? 1 : Math.min(chaseCap, SLOT_CAP - budget.slots);
  let qualifyingFound = null;
  let consecutiveRefusals = 0;
  for (let i = 0; i < maxRuns; i++) {
    /* Fresh ledger + fresh private scratch per attempt: the budget counter is
       re-read from the append-only ledger every iteration (a refusal consumes
       its slot — first-attempt outcomes retained, P4), and each traced run
       gets its own rawDir so no events/samples file is ever shared across
       attempts (shared scratch contaminated joins with mixed-generation
       events — observed live 2026-12-08, fixed; per-attempt scratch since). */
    const attemptRawDir = fs.mkdtempSync(path.join(os.tmpdir(), 'phase163-raw-'));
    const res = await tracedAttempt({ argv, rawDir: attemptRawDir, attest, requireIdentity });
    if (res.qualifying) {
      qualifyingFound = res;
      break;
    }
    if (res.hardFail) {
      console.error(`FATAL: ${res.why}`);
      process.exit(1);
    }
    /* Observer-fault circuit breaker: three consecutive capture refusals are
       a broken observer, not a product signal — stop instead of burning the
       remaining budget under a faulty observer. */
    consecutiveRefusals = res.why ? consecutiveRefusals + 1 : 0;
    if (consecutiveRefusals >= 3) {
      console.error(`FATAL: 3 consecutive capture refusals — observer fault, chase stopped: ${res.why}`);
      process.exit(1);
    }
    const nowBudget = budgetState(readAttempts().rows);
    if (nowBudget.slots >= SLOT_CAP) {
      console.error(`budget cap reached mid-chase (${nowBudget.slots}/${SLOT_CAP}) — stopping the loop`);
      break;
    }
  }
  if (qualifyingFound) {
    console.log(`QUALIFYING_RED slot=${qualifyingFound.slot} class=${qualifyingFound.classification.class} attempt=${qualifyingFound.attemptId}`);
    console.log('  late release: same generation still held AT the actual :882 read, then cleared by its own committed CAS');
    process.exit(0);
  }
  if (single) {
    console.log('CAPTURE_ROW_OK single traced capture row appended (identity-complete) — no qualifying red in this run (expected on a clean run)');
    process.exit(0);
  }
  const final = budgetState(readAttempts().rows);
  console.error(`BUDGET_EXHAUSTED_NO_QUALIFYING_RED slots=${final.slots}/${SLOT_CAP} sessions=${final.sessions}/${SESSIONS_CAP} — honest negative recorded; capture conditions never relaxed (D-07)`);
  process.exit(3);
}

async function tracedAttempt({ argv, rawDir, attest, requireIdentity }) {
  const budget = budgetState(readAttempts().rows);
  const sessionId = readAttempts().rows.filter(r => r.kind === 'session').at(-1)?.sessionId ?? '163-flk04-s1-legacy';
  const attemptId = `163-flk04-slot${budget.slots + 1}-${Date.now()}`;
  const slot = budget.slots + 1;

  appendRow(ATTEMPTS, {
    kind: 'intent',
    attemptId,
    sessionId,
    slot,
    boundary: BOUNDARY,
    slotKind: 'isolated-traced',
    traced: true,
    argv,
    wall: new Date().toISOString(),
    attest,
    hypothesis: 'finish-then-release ordering (export/restore.js:1879-1892) can leave the claim held AT the actual :882 read (classification late) under reader-preload observation',
    discriminator: '156 frozen vocabulary: clean-release / late / leak / distinct / visibility-indeterminate',
    countsToward: `diagnosis-budget(P6) slot ${slot}/${SLOT_CAP}`,
    protocol: PROTOCOL_REL,
  });

  const sampler = new FixtureSampler({
    rawDir,
    dirPrefix: FIXTURE_DIR_PREFIX,
    sampleFn: sampleFnFor(),
    preloadFile: path.join(rawDir, 'events-preload.jsonl'),
    assertionSig: ASSERTION_SIG,
    label: `slot${slot}-sidecar`,
  });
  sampler.start();
  const exit = await spawnAttempt({ argv, rawDir, label: `slot${slot}`, traced: true, timeoutMs: 240_000 });
  sampler.markAttemptExit();
  await new Promise(r => setTimeout(r, 600));
  sampler.stop('attempt-complete');

  const stdout = fs.readFileSync(exit.stdoutFile, 'utf8');
  const tap = parseNamedTap(stdout, { code: exit.code, signal: exit.signal }, CASE_LOCK);

  const events = readJsonl(path.join(rawDir, 'events-preload.jsonl'));
  const writerRows = events.filter(e => e.role === 'writer' && e.event === 'stmt');
  const readerRows = events.filter(e => e.role === 'reader' && e.event === 'stmt');
  const writerExit = events.find(e => e.role === 'writer' && e.event === 'proc-exit');
  const readerExit = events.find(e => e.role === 'reader' && e.event === 'proc-exit');
  const droppedMarkers = [writerExit, readerExit].filter(Boolean).reduce((a, e) => a + (e.counters?.dropped ?? 0), 0);
  const procIdentity = {
    writer: writerRows[0] ? { pid: writerRows[0].pid, start: writerRows[0].pstart } : null,
    reader: readerRows[0] ? { pid: readerRows[0].pid, start: readerRows[0].pstart } : null,
    exitWall: Math.max(writerExit?.wall ?? 0, readerExit?.wall ?? 0) || null,
  };
  const samples = readJsonl(sampler.samplesFile).map(r => ({ wall: r.wall, ...(r.sample ?? {}) }));
  const dbIdentity = sampler.dbIdentity();

  const joined = joinLock({ writer: writerRows, reader: readerRows, samples, dbIdentity, procIdentity });
  const missingIdentity = requireIdentityComplete(joined.identity);

  const outcomeRow = {
    kind: 'outcome',
    attemptId,
    sessionId,
    slot,
    boundary: BOUNDARY,
    slotKind: 'isolated-traced',
    slotConsumed: true,
    wall: new Date().toISOString(),
    exit: { code: exit.code, signal: exit.signal, durationMs: exit.durationMs, startedWall: exit.startedWall, endedWall: exit.endedWall },
    tap: { matched: tap.matched, red: tap.red, notOkNamed: tap.notOkNamed, summary: tap.summary, reasons: tap.reasons },
    stdoutSha256: exit.stdoutSha,
    stderrSha256: exit.stderrSha,
    classification: joined.classification,
    identityMissing: missingIdentity,
    problems: joined.problems,
    droppedMarkers,
    countsToward: `diagnosis-budget(P6) slot ${slot}/${SLOT_CAP}`,
    protocol: PROTOCOL_REL,
  };
  assertRedacted(outcomeRow);
  appendRow(ATTEMPTS, outcomeRow);

  /* D-09 witness bar: identity-complete or invalid — an honest-gap capture is
     refused, never persisted to the manifest. */
  if (missingIdentity.length > 0 || joined.problems.length > 0 || joined.classification.class === 'unclassified' || droppedMarkers > 0) {
    const why = [
      missingIdentity.length ? `identity-incomplete (D-09): missing ${missingIdentity.join(', ')}` : null,
      joined.problems.length ? `join problems: ${joined.problems.join('; ')}` : null,
      joined.classification.class === 'unclassified' ? 'lifecycle unclassified' : null,
      droppedMarkers > 0 ? `capture dropped ${droppedMarkers} decisive marker rows` : null,
    ].filter(Boolean).join(' — ');
    console.error(`CAPTURE_REFUSED slot=${slot} attempt=${attemptId}: ${why} (raw scratch: ${rawDir})`);
    return { hardFail: false, qualifying: false, classification: joined.classification.class, why };
  }

  const manifestRow = {
    kind: 'capture',
    lane: BOUNDARY,
    slot,
    slotKind: 'isolated-traced',
    attemptId,
    sessionId,
    wall: new Date().toISOString(),
    argv,
    attest,
    tap: { matched: tap.matched, red: tap.red, summary: tap.summary, reasons: tap.reasons },
    assertion: { file: TEST_FILE, line: 882, text: ASSERT_882_TEXT, signature: ':882 restore_lock read after a done overwrite run' },
    classification: joined.classification,
    qualifying: Boolean(tap.red && joined.classification.class === 'late'),
    identity: joined.identity,
    join: joined.join,
    coverage: joined.coverage,
    stdoutSha256: exit.stdoutSha,
    stderrSha256: exit.stderrSha,
    protocol: PROTOCOL_REL,
  };
  assertRedacted(manifestRow);
  appendRow(MANIFEST, manifestRow);
  console.log(`CAPTURE_ROW_OK slot=${slot} class=${joined.classification.class} red=${tap.red} qualifying=${manifestRow.qualifying}`);

  return {
    qualifying: manifestRow.qualifying,
    classification: joined.classification,
    attemptId,
    slot,
  };
}

/* ---------------------------- seal-diagnosis --------------------------- */

function cmdSealDiagnosis() {
  const digest = fileDigest(DIAGNOSIS);
  if (!digest) {
    console.error('FATAL: 163-DIAGNOSIS.md missing — nothing to seal');
    process.exit(1);
  }
  const rows = readJsonl(MANIFEST);
  if (!Array.isArray(rows)) {
    console.error('FATAL: manifest has a corrupt line — append/seal discipline requires a parseable ledger');
    process.exit(1);
  }
  const existingSeal = rows.find(r => r.kind === 'seal');
  if (existingSeal) {
    if (existingSeal.sha256 === digest) {
      console.log(`SEAL_OK already sealed sha256=${digest} (idempotent no-op)`);
      process.exit(0);
    }
    console.error(`FATAL: manifest already sealed with sha256=${existingSeal.sha256} — diagnosis bytes changed after sealing; append an amendment row, never reseal in place`);
    process.exit(1);
  }
  const seal = {
    kind: 'seal',
    lane: BOUNDARY,
    sha256: digest,
    sealedFile: '.planning/phases/163-flk-04-restore-lock-lifecycle/163-DIAGNOSIS.md',
    gatedPlans: ['163-02', '163-03'],
    wall: new Date().toISOString(),
    note: 'diagnosis seal (D-08): no product-byte edit for FLK-04 may land before this sealed diagnosis exists; any later edit of the note invalidates this seal',
  };
  assertRedacted(seal);
  const lines = fs.existsSync(MANIFEST) ? fs.readFileSync(MANIFEST, 'utf8') : '';
  fs.writeFileSync(MANIFEST, `${JSON.stringify(seal)}\n${lines}`);
  console.log(`SEAL_OK sha256=${digest} prepended as manifest line 1; gates 163-02/163-03`);
  process.exit(0);
}

/* -------------------------- audit diagnosis ---------------------------- */

function cmdAudit(args) {
  const target = args[0];
  if (target !== 'diagnosis') {
    console.error('usage: driver.mjs audit diagnosis --require-gated --budget-check');
    process.exit(2);
  }
  const requireGated = args.includes('--require-gated');
  const budgetCheck = args.includes('--budget-check');
  const problems = [];

  if (!fs.existsSync(DIAGNOSIS)) problems.push('163-DIAGNOSIS.md missing');
  const note = fs.existsSync(DIAGNOSIS) ? fs.readFileSync(DIAGNOSIS, 'utf8') : '';

  if (requireGated && note) {
    if (!/GATE/i.test(note)) problems.push('diagnosis note does not declare itself a GATE');
    for (const plan of ['163-02', '163-03']) {
      if (!note.includes(plan)) problems.push(`diagnosis note does not declare the gate over ${plan}`);
    }
    for (const term of ['late', 'ineffective', 'foreign', 'invisible']) {
      if (!note.toLowerCase().includes(term)) problems.push(`SC1 discrimination term missing from the note: ${term}`);
    }
    for (const term of ['clean-release', 'visibility-indeterminate']) {
      if (!note.includes(term)) problems.push(`156 vocabulary alignment term missing from the note: ${term}`);
    }
    if (!/budget/i.test(note) || !/slots/i.test(note)) problems.push('diagnosis note does not record the consumed slot budget');
  }

  if (budgetCheck) {
    const ledger = readAttempts();
    if (ledger.corruptLine) problems.push('capture-attempts.jsonl has a corrupt line');
    const budget = budgetState(Array.isArray(ledger) ? ledger : ledger.rows);
    if (budget.slots > SLOT_CAP) problems.push(`slot budget exceeded: ${budget.slots} > ${SLOT_CAP}`);
    if (budget.sessions > SESSIONS_CAP) problems.push(`session-cycle cap exceeded: ${budget.sessions} > ${SESSIONS_CAP}`);
  }

  const digest = fileDigest(DIAGNOSIS);
  const rows = readJsonl(MANIFEST);
  if (!Array.isArray(rows)) problems.push('manifest has a corrupt line');
  else {
    const seal = rows.find(r => r.kind === 'seal');
    if (!seal) problems.push('manifest carries no seal row for the diagnosis note');
    else if (seal.sha256 !== digest) problems.push(`seal mismatch: manifest seal ${seal.sha256} != current diagnosis sha256 ${digest} — the note was edited after sealing`);
    const flk05 = rows.filter(r => r.lane === 'FLK-05');
    if (flk05.length > 0) problems.push(`SC3 conflation: ${flk05.length} FLK-05 row(s) present in the FLK-04 manifest`);
  }

  if (problems.length > 0) {
    console.error('DIAGNOSIS_AUDIT_REFUSED:\n  - ' + problems.join('\n  - '));
    process.exit(1);
  }
  const attempts = readAttempts();
  console.log(`DIAGNOSIS_AUDIT_OK seal=${digest} gates=163-02,163-03 budget=${budgetState(Array.isArray(attempts) ? attempts : attempts.rows).slots}/${SLOT_CAP} slots`);
  process.exit(0);
}

/* ------------------------------- main ---------------------------------- */

const [cmd, ...rest] = process.argv.slice(2);
if (cmd === 'capture') await cmdCapture(rest);
else if (cmd === 'seal-diagnosis') cmdSealDiagnosis();
else if (cmd === 'audit') cmdAudit(rest);
else {
  console.error('usage: driver.mjs capture --single|--chase | seal-diagnosis | audit diagnosis');
  process.exit(2);
}
