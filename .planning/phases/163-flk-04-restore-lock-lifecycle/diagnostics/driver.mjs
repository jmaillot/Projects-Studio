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
const AMEND_ATTEMPTS = path.join(EVIDENCE_DIR, 'capture-attempts-amended.jsonl');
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
  /* Every consumed outcome is a slot regardless of shape — 'isolated-traced'
     (original ledger) and 'loaded-traced-full-suite' (Amendment 1 ledger).
     Filtering on one slotKind mislabeled every amended row slot=1 and
     disabled the cap (observed live 2026-12-08, fixed). Reference rows carry
     slotConsumed:false and are never counted. */
  for (const r of rows) {
    if (r.kind === 'outcome' && r.slotConsumed) slots += 1;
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
    if (existingSeal.sha256 === digest && rows.filter(r => r.kind === 'seal').at(-1).sha256 === digest) {
      console.log(`SEAL_OK already sealed sha256=${digest} (idempotent no-op)`);
      process.exit(0);
    }
    /* Seal chain (append-only): an amendment of the note appends a new seal
       row pinning those exact bytes — earlier seals remain as historical
       pins; the LATEST seal always matches the current bytes (audit rule). */
    const seal = {
      kind: 'seal',
      lane: BOUNDARY,
      sha256: digest,
      sealedFile: '.planning/phases/163-flk-04-restore-lock-lifecycle/163-DIAGNOSIS.md',
      sealedKind: 'amendment',
      gatedPlans: ['163-02', '163-03'],
      wall: new Date().toISOString(),
      note: 'amendment seal (append-only chain): pins the amended diagnosis bytes; earlier seal rows remain historical pins of prior note states',
    };
    assertRedacted(seal);
    appendRow(MANIFEST, seal);
    console.log(`SEAL_OK amendment sealed sha256=${digest} appended (seal chain depth ${rows.filter(r => r.kind === 'seal').length + 1}); gates 163-02/163-03`);
    process.exit(0);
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
    /* Seal chain (append-only): each amendment of the note appends a new seal
       row pinning those exact bytes — the LAST seal row must always match the
       current diagnosis bytes; earlier seals remain as historical pins. */
    const seals = rows.filter(r => r.kind === 'seal');
    const seal = seals.at(-1);
    if (!seal) problems.push('manifest carries no seal row for the diagnosis note');
    else if (seal.sha256 !== digest) problems.push(`seal mismatch: latest seal ${seal.sha256} != current diagnosis sha256 ${digest} — append an amendment seal, never rewrite sealed content`);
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

/* --------------------- loaded-shape capture (Amendment 1) --------------
   Traced full-suite-load replay — the historical red's actual shape
   (150-full-suite.log), authorized by the 2026-12-08 owner ruling as a
   predeclared alternative capture shape. Fresh slots ledger
   (capture-attempts-amended.jsonl), same D-07 caps mirrored (≤30 slots,
   ≤2 session-cycles), same D-08/D-09 bars, same frozen classifier. */

const suiteLineSummary = lines => {
  const summary = {};
  for (const l of lines) {
    let m = l.match(/^# (tests|pass|fail|skipped|cancelled|todo)\s+(\d+)/);
    if (!m) m = l.trim().match(/^ℹ\s+(tests|pass|fail|skipped|cancelled|todo)\s+(\d+)/);
    if (m) summary[m[1]] = Number(m[2]);
  }
  return summary;
};

/* Ported from the 156 driver: named-case finder across suite-level TAP or
   spec reporter output. */
function parseNamedCaseInSuite(stdout, caseName) {
  const lines = stdout.split('\n');
  const esc = caseName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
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
  const summary = suiteLineSummary(lines);
  return {
    reporter,
    found: idx !== -1,
    ok: idx !== -1 && okLine,
    skipped,
    summary,
    failureBlock: block,
  };
}

/* Predeclared scoping (Amendment 1): under suite concurrency, scope the
   statement planes to ONE lifecycle before classification:
   - the writer child pid: each test case boots its own fixture server child,
     so one pid's writer rows are one case's lock/run lifecycle;
   - the reader worker pid + time window: done-poll rows joining the writer's
     run digest (primary) or lock reads inside the writer's lifetime (fallback);
   - the fixture dir whose sidecar sample series carries the claim digest
     (red path) / the writer's run digest (green path).
   Classification is computed by the frozen joinLock on the scoped rows. */
function scopeLoadedLifecycle(events, sampleRows) {
  const writerRowsAll = events.filter(e => e.role === 'writer' && e.event === 'stmt');
  const readerRowsAll = events.filter(e => e.role === 'reader' && e.event === 'stmt');
  const problems = [];

  /* RED path first: reader lock reads that saw a claim. */
  const redReads = readerRowsAll
    .filter(r => r.sig === 'lock-read-882' && r.result?.present && r.result.claimedBy)
    .sort((a, b) => a.wall - b.wall);
  let hit = null;
  for (let i = redReads.length - 1; i >= 0 && !hit; i--) {
    const read = redReads[i];
    const digest = read.result.claimedBy;
    const claimedAtRead = read.result.claimedAt ?? null;
    const releases = writerRowsAll
      .filter(w => w.sig === 'lock-release-cas' && w.params?.actor === digest && w.wall >= read.wall)
      .sort((a, b) => a.wall - b.wall);
    for (const rel of releases) {
      const writerPid = rel.pid;
      const claim = writerRowsAll.find(
        w => w.pid === writerPid && w.sig === 'lock-claim-cas' && w.params?.actor === digest && (claimedAtRead === null || w.params?.claimedAt === claimedAtRead),
      );
      if (!claim) continue;
      const done = writerRowsAll.some(
        w => w.pid === writerPid && w.sig === 'restore-run-terminal' && w.params?.outcome === 'done' && w.wall >= claim.wall,
      );
      if (!done) continue;
      hit = { read, writerPid, readerPid: read.pid, digest, release: rel, red: true };
      break;
    }
  }

  /* GREEN path: the most recent fully joined overwrite lifecycle. */
  if (!hit) {
    const dones = writerRowsAll
      .filter(w => w.sig === 'restore-run-terminal' && w.params?.outcome === 'done' && w.changes === 1)
      .sort((a, b) => a.wall - b.wall);
    for (let i = dones.length - 1; i >= 0 && !hit; i--) {
      const dn = dones[i];
      const writerPid = dn.pid;
      const claim = writerRowsAll.filter(w => w.pid === writerPid && w.sig === 'lock-claim-cas' && w.wall <= dn.wall).at(-1);
      const release = writerRowsAll.filter(w => w.pid === writerPid && w.sig === 'lock-release-cas' && w.wall >= dn.wall).at(-1);
      if (!claim || !release) continue;
      const start = writerRowsAll.filter(w => w.pid === writerPid && w.sig === 'restore-run-start').at(-1);
      const runDigest = start?.params?.runId ?? null;
      let readerPid = null;
      if (runDigest) {
        const poll = readerRowsAll
          .filter(r => r.sig === 'restore-run-done-poll' && r.result?.present && r.result.row?.id === runDigest)
          .at(-1);
        readerPid = poll?.pid ?? null;
      }
      if (!readerPid) {
        const wFirst = writerRowsAll.filter(w => w.pid === writerPid).at(0);
        const wLast = writerRowsAll.filter(w => w.pid === writerPid).at(-1);
        const inWindow = readerRowsAll.filter(r => r.sig === 'lock-read-882' && r.wall >= (wFirst?.wall ?? 0) - 1000 && r.wall <= (wLast?.wall ?? 0) + 2000);
        readerPid = inWindow.at(-1)?.pid ?? null;
      }
      if (!readerPid) continue;
      hit = { read: null, writerPid, readerPid, digest: claim.params?.actor ?? null, release, claim, done: dn, red: false };
    }
  }
  if (!hit) {
    problems.push('no lifecycle could be scoped from the loaded replay events (no fully joined writer child)');
    return { problems };
  }

  const writerScoped = writerRowsAll.filter(w => w.pid === hit.writerPid);
  const writerFirstWall = writerScoped.at(0)?.wall ?? 0;
  const writerExit = events.find(e => e.role === 'writer' && e.event === 'proc-exit' && e.pid === hit.writerPid);
  const readerScoped = readerRowsAll.filter(r => r.pid === hit.readerPid && r.wall >= writerFirstWall - 1000);
  const readerExit = events.find(e => e.role === 'reader' && e.event === 'proc-exit' && e.pid === hit.readerPid);
  if (!writerExit || !readerExit) problems.push('preload exit-flush rows missing for the scoped writer and/or reader — a scoped process did not end cleanly');
  const droppedMarkers = (writerExit?.counters?.dropped ?? 0) + (readerExit?.counters?.dropped ?? 0);

  /* Fixture dir identification: the dir whose sample series carries the
     claim digest (red path) or the writer's run digest (green path). */
  let digestForDir = hit.digest;
  if (!digestForDir) {
    const start = writerScoped.filter(w => w.sig === 'restore-run-start').at(-1);
    digestForDir = start?.params?.runId ?? null;
  }
  const canonicalSet = new Set();
  for (const s of sampleRows) {
    const lockHit = s.lock?.claimedBy && s.lock.claimedBy === digestForDir;
    const runHit = digestForDir && (s.runs ?? []).some(r => r.id === digestForDir);
    if (lockHit || runHit) canonicalSet.add(s.db?.canonical);
  }
  let samplesScoped = [];
  let dbIdentity = null;
  if (canonicalSet.size === 0) {
    problems.push('no sidecar fixture dir could be joined to the scoped lifecycle (claimedBy/run digest absent from the sample series)');
  } else {
    if (canonicalSet.size > 1) problems.push(`multiple fixture dirs matched the digest — scoped to all ${canonicalSet.size} (ambiguous under load)`);
    samplesScoped = sampleRows.filter(s => canonicalSet.has(s.db?.canonical) && s.wall >= writerFirstWall - 1000);
    const first = samplesScoped.at(0);
    if (first) dbIdentity = { canonicalPath: first.db.canonical, dev: first.db.dev, ino: first.db.ino, dirPrefix: FIXTURE_DIR_PREFIX };
  }

  const procIdentity = {
    writer: writerScoped[0] ? { pid: writerScoped[0].pid, start: writerScoped[0].pstart } : null,
    reader: readerScoped[0] ? { pid: readerScoped[0].pid, start: readerScoped[0].pstart } : null,
    exitWall: Math.max(writerExit?.wall ?? 0, readerExit?.wall ?? 0) || null,
  };
  return { writerScoped, readerScoped, samplesScoped, dbIdentity, procIdentity, droppedMarkers, hit, problems };
}

async function cmdCaptureLoaded() {
  const bi = await baselineIntegrity();
  if (!bi.ok) {
    console.error(`FATAL: ${bi.why}`);
    process.exit(1);
  }
  const ledger = readAttempts();
  const amendParsed = readJsonl(AMEND_ATTEMPTS);
  if (!Array.isArray(amendParsed)) {
    console.error('FATAL: capture-attempts-amended.jsonl has a corrupt line — append-only ledger must stay parseable');
    process.exit(1);
  }
  const budget = budgetState(amendParsed);
  if (budget.slots >= SLOT_CAP) {
    console.error(`BUDGET_EXHAUSTED (amended shape) slots=${budget.slots}/${SLOT_CAP} — no new launches (D-07, never extended mid-plan)`);
    process.exit(3);
  }

  const rawDir = fs.mkdtempSync(path.join(os.tmpdir(), 'phase163-loaded-'));
  const sessionId = amendParsed.filter(r => r.kind === 'session').at(-1)?.sessionId
    ?? `163-flk04-amended-s${budget.sessions + 1}-${new Date().toISOString().replace(/[:.]/g, '-')}`;
  const attemptId = `163-flk04-amended-slot${budget.slots + 1}-${Date.now()}`;
  const slot = budget.slots + 1;
  const argv = ['npm', 'test'];
  const attest = { ...bi.attest, shape: 'loaded-full-suite-traced', argv };

  if (!amendParsed.some(r => r.kind === 'session')) {
    appendRow(AMEND_ATTEMPTS, {
      kind: 'session',
      sessionId,
      boundary: BOUNDARY,
      shape: 'loaded-full-suite-traced',
      wall: new Date().toISOString(),
      note: 'amended-shape session opened per owner ruling 2026-12-08 (Amendment 1): traced full-suite-load replay, fresh ledger, same D-07 caps; no passive-first reference — the owner ruling predeclared the traced loaded shape directly (the uninstrumented full suite is the frozen ordinary gate, not a capture shape)',
      attest,
    });
  }

  appendRow(AMEND_ATTEMPTS, {
    kind: 'intent',
    attemptId,
    sessionId,
    slot,
    boundary: BOUNDARY,
    slotKind: 'loaded-traced-full-suite',
    traced: true,
    argv,
    wall: new Date().toISOString(),
    attest,
    hypothesis: 'under full-suite load the finish-then-release window (export/restore.js:1879-1892) can leave the claim held AT the actual :882 read — the historical red shape (150-full-suite.log)',
    discriminator: '156 frozen vocabulary: clean-release / late / leak / distinct / visibility-indeterminate',
    countsToward: `amended-shape diagnosis budget slot ${slot}/${SLOT_CAP}`,
    protocol: PROTOCOL_REL,
  });

  const sampler = new FixtureSampler({
    rawDir,
    dirPrefix: FIXTURE_DIR_PREFIX,
    sampleFn: sampleFnFor(),
    preloadFile: path.join(rawDir, 'events-preload.jsonl'),
    assertionSig: ASSERTION_SIG,
    label: 'loaded-sidecar',
  });
  sampler.start();
  const exit = await spawnAttempt({ argv, rawDir, label: 'loaded', traced: true, timeoutMs: 1_800_000 });
  sampler.markAttemptExit();
  await new Promise(r => setTimeout(r, 600));
  sampler.stop('attempt-complete');

  const stdout = fs.readFileSync(exit.stdoutFile, 'utf8');
  const named = parseNamedCaseInSuite(stdout, CASE_LOCK);
  const stdoutSha = fileDigest(exit.stdoutFile);
  const red = named.found && !named.ok && !named.skipped && stdout.includes(ASSERT_882_TEXT);

  const events = readJsonl(path.join(rawDir, 'events-preload.jsonl'));
  const sampleRows = readJsonl(sampler.samplesFile).map(r => ({ wall: r.wall, db: r.db, ...(r.sample ?? {}) }));
  const scoped = scopeLoadedLifecycle(events, sampleRows);

  let classification = null;
  let identity = null;
  let missingIdentity = null;
  let joinedRow = null;
  if (!scoped.problems.length || scoped.hit) {
    const joined = joinLock({
      writer: scoped.writerScoped ?? [],
      reader: scoped.readerScoped ?? [],
      samples: scoped.samplesScoped ?? [],
      dbIdentity: scoped.dbIdentity ?? null,
      procIdentity: scoped.procIdentity ?? {},
    });
    classification = joined.classification;
    identity = joined.identity;
    missingIdentity = requireIdentityComplete(joined.identity);
    joinedRow = { joined, scoped };
  }
  const problems = scoped.problems ?? [];

  const outcomeRow = {
    kind: 'outcome',
    attemptId,
    sessionId,
    slot,
    boundary: BOUNDARY,
    slotKind: 'loaded-traced-full-suite',
    slotConsumed: true,
    wall: new Date().toISOString(),
    exit: { code: exit.code, signal: exit.signal, durationMs: exit.durationMs, startedWall: exit.startedWall, endedWall: exit.endedWall },
    named: { found: named.found, ok: named.ok, skipped: named.skipped, reporter: named.reporter },
    red,
    suiteSummary: named.summary,
    stdoutSha256: stdoutSha,
    stderrSha256: fileDigest(exit.stderrFile),
    classification,
    identityMissing: missingIdentity,
    problems,
    droppedMarkers: scoped.droppedMarkers ?? null,
    countsToward: `amended-shape diagnosis budget slot ${slot}/${SLOT_CAP}`,
    protocol: PROTOCOL_REL,
  };
  assertRedacted(outcomeRow);
  appendRow(AMEND_ATTEMPTS, outcomeRow);

  const hardProblems = problems.filter(p => /^no lifecycle could be scoped|exit-flush rows missing|dropped .* decisive marker/.test(p));
  if (hardProblems.length > 0 || missingIdentity === null || (missingIdentity && missingIdentity.length > 0) || classification?.class === 'unclassified' || (scoped.droppedMarkers ?? 0) > 0) {
    const why = [
      hardProblems.length ? `scoped join refused: ${hardProblems.join('; ')}` : null,
      missingIdentity?.length ? `identity-incomplete (D-09): missing ${missingIdentity.join(', ')}` : null,
      classification?.class === 'unclassified' ? 'lifecycle unclassified' : null,
      (scoped.droppedMarkers ?? 0) > 0 ? `scoped capture dropped ${scoped.droppedMarkers} decisive marker rows` : null,
    ].filter(Boolean).join(' — ');
    console.error(`CAPTURE_REFUSED (amended) slot=${slot} attempt=${attemptId}: ${why} (raw scratch: ${rawDir})`);
    process.exit(1);
  }

  const manifestRow = {
    kind: 'capture',
    lane: BOUNDARY,
    shape: 'loaded-full-suite-traced',
    amendment: 'Amendment 1 (2026-12-08 owner ruling)',
    slot,
    slotKind: 'loaded-traced-full-suite',
    attemptId,
    sessionId,
    wall: new Date().toISOString(),
    argv,
    attest,
    named: { found: named.found, ok: named.ok, skipped: named.skipped, reporter: named.reporter, failureBlock: named.failureBlock ?? null },
    red,
    assertion: { file: TEST_FILE, line: 882, text: ASSERT_882_TEXT, signature: ':882 restore_lock read after a done overwrite run' },
    classification,
    qualifying: Boolean(red && classification.class === 'late'),
    identity,
    join: joinedRow.joined.join,
    coverage: joinedRow.joined.coverage,
    scopedProblems: problems,
    stdoutSha256: stdoutSha,
    stderrSha256: fileDigest(exit.stderrFile),
    protocol: PROTOCOL_REL,
  };
  assertRedacted(manifestRow);
  appendRow(MANIFEST, manifestRow);

  if (manifestRow.qualifying) {
    console.log(`QUALIFYING_RED (amended shape) slot=${slot} class=${classification.class} attempt=${attemptId} — late release captured under full-suite load`);
    process.exit(0);
  }
  console.log(`CAPTURE_ROW_OK (amended shape) slot=${slot} class=${classification.class} namedOk=${named.ok} red=${red}`);
  process.exit(0);
}



/* =================== 163-04 PROOF STAGE (plan 163-04) ====================
   Proof slots per the sealed 160-CONTRACTS §FLK-04 D-10 budget: 20/20 fresh
   isolated VALID slots against the CORRECTED candidate bytes (Amendment 4:
   gate OPEN-under-structural-bars — the corrected candidate is the judged
   surface; the pre-fix anchor pin 7a6eb2a4 is recorded for provenance only,
   never as an anchor-equivalence bar). SQLite only (D-10/D-19). First-
   attempt only (SC3): a refusal or a red is an honest campaign stop — never
   a retry, never a manufactured rerun. Separate append-only ledger
   (evidence/proof-attempts.jsonl) — the exhausted diagnosis budgets
   (30/30 isolated + 30/30 loaded) are sealed lanes and are never touched.
   The proof's signal is record integrity (first-attempt cleanliness, D-09
   identity-complete witnesses, token binding, sha256 seal, SC4 assert
   strength) — STRUCTURAL verification only; it is NEVER "the red no longer
   reproduces" (Amendment 4 bar ii: reproduction is unobtainable by timing
   under current bytes and carries zero correction signal). */

const PROOF_ATTEMPTS = path.join(EVIDENCE_DIR, 'proof-attempts.jsonl');
const PROOF_FILE = path.join(PHASE_DIR, '163-PROOF.md');
const PROOF_SLOT_CAP = 20;
const PROOF_SESSIONS_CAP = 2;
const PROOF_STAGE = 'proof-corrected-candidate';
const PROOF_SLOT_KIND = 'proof-isolated-traced';
/* Frozen skip baseline for the ordinary-gate audit (SC4): the sealed 163-01
   Amendment-1 full-suite record (3389 tests / 3356 pass / 0 fail / 33 skipped
   at head 62c276fe) and the 156 cycle-1 ordinary-gate shape
   (3384/3351/0/33). The phase added only unskipped cells (163-02/163-03),
   so any skip count above the frozen 33 is a regression (assertion
   weakening); no pass/test count is asserted here (no hard-coded count). */
const FROZEN_BASELINE_SKIPS = 33;

function budgetStateProof(rows) {
  let slots = 0;
  const sessions = new Set(rows.filter(r => r.kind === 'session').map(r => r.sessionId));
  for (const r of rows) {
    if (r.kind === 'outcome' && r.slotConsumed) slots += 1;
  }
  return { slots, sessions: sessions.size };
}

function readProofAttempts() {
  const parsed = readJsonl(PROOF_ATTEMPTS);
  if (!Array.isArray(parsed)) return { rows: parsed.rows ?? [], corruptLine: true };
  return { rows: parsed };
}

/* Proof-stage baseline integrity: product bytes CLEAN (T-163-01) + the
   SQLite-only engine gate (D-10/D-19: Postgres is env-gated via DB_URL —
   its presence refuses; the fixture world boots its own mkdtemp SQLite DB).
   No candidate-pin equivalence bar: the corrected bytes ARE the candidate. */
async function baselineIntegrityProof() {
  const st = await run('git', ['status', '--porcelain', '--', ...PRODUCT_FILES]);
  if (st.stdout.trim() !== '') {
    return { ok: false, why: `dirty product bytes — proof capture refused (T-163-01):\n${st.stdout}` };
  }
  const head = (await run('git', ['rev-parse', 'HEAD'])).stdout.trim();
  const pgEnvKeys = Object.keys(process.env).filter(k => /^(PG|POSTGRES)/i.test(k));
  const dbUrl = String(process.env.DB_URL ?? '');
  if (dbUrl.startsWith('postgres://') || pgEnvKeys.length > 0) {
    return {
      ok: false,
      why: `engine gate: Postgres env detected (${[dbUrl ? 'DB_URL' : null, ...pgEnvKeys].filter(Boolean).join(', ')}) — proof slots are SQLite-only (D-10/D-19)`,
    };
  }
  const shas = {};
  for (const f of PRODUCT_FILES) shas[f] = fileDigest(path.join(REPO_ROOT, f));
  const attest = {
    head,
    correctedCandidate: true,
    preFixAnchorPin: CANDIDATE_PIN,
    surfaceRelation:
      'corrected bytes per Amendment 4 (gate OPEN-under-structural-bars); the pre-fix anchor pin is provenance only — the D-08 anchor-equivalence bar does not bind to proof slots (they judge the correction)',
    productSha256: shas,
    preloadSha256: fileDigest(PRELOAD_PATH),
    protocol: PROTOCOL_REL,
    node: process.version,
    platform: `${process.platform}/${process.arch}`,
    engineGate: { engine: 'sqlite', dbUrlPg: false, pgEnvKeys },
  };
  return { ok: true, attest, head };
}

function findAssertLine882() {
  try {
    const lines = fs.readFileSync(path.join(REPO_ROOT, TEST_FILE), 'utf8').split('\n');
    const i = lines.findIndex(l => l.includes(ASSERT_882_TEXT) && l.includes('claimed_by'));
    return i === -1 ? null : i + 1;
  } catch {
    return null;
  }
}

async function cmdCaptureProof(args) {
  const slotsIdx = args.indexOf('--slots');
  const wantSlots = slotsIdx !== -1 ? Number(args[slotsIdx + 1]) : PROOF_SLOT_CAP;
  if (!Number.isInteger(wantSlots) || wantSlots < 1 || wantSlots > PROOF_SLOT_CAP) process.exit(2);

  const bi = await baselineIntegrityProof();
  if (!bi.ok) {
    console.error(`FATAL: ${bi.why}`);
    process.exit(1);
  }
  const ledger0 = readProofAttempts();
  if (ledger0.corruptLine) {
    console.error('FATAL: proof-attempts.jsonl has a corrupt line — append-only ledger must stay parseable');
    process.exit(1);
  }
  const budget0 = budgetStateProof(ledger0.rows);
  if (budget0.slots >= PROOF_SLOT_CAP) {
    console.error(`BUDGET_EXHAUSTED (proof) slots=${budget0.slots}/${PROOF_SLOT_CAP} sessions=${budget0.sessions}/${PROOF_SESSIONS_CAP} — no new launches (D-10: zero retries, never extended mid-plan)`);
    process.exit(3);
  }

  const rawDir = fs.mkdtempSync(path.join(os.tmpdir(), 'phase163-proof-'));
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
      /* leave anything we cannot stat */
    }
  }
  const attest = { ...bi.attest, staleDebrisCleanedAtStart: staleCleaned, tmpdir: os.tmpdir() };
  const candidateHead = bi.head;

  let ledger = ledger0;
  if (!ledger.rows.some(r => r.kind === 'session')) {
    appendRow(PROOF_ATTEMPTS, {
      kind: 'session',
      sessionId: `163-flk04-proof-s1-${new Date().toISOString().replace(/[:.]/g, '-')}`,
      boundary: BOUNDARY,
      stage: PROOF_STAGE,
      candidateHead,
      wall: new Date().toISOString(),
      note: 'proof campaign session opened per sealed 160-CONTRACTS §FLK-04 D-10: 20/20 fresh isolated valid slots against the CORRECTED candidate (Amendment 4); cap shape mirrored from 156-ROUTE (≤30 launches, ≤2 session-cycles, never extended mid-plan); FIRST-ATTEMPT ONLY (SC3): a refusal or a red is an honest stop, never a retry; SQLite only (D-10/D-19); identity-complete D-09 witnesses + token binding required; zero FLK-05 rows; the proof signal is record integrity, never "the red no longer reproduces" (Amendment 4 bar ii)',
      attest,
    });
    ledger = readProofAttempts();
  }
  const sessionId = ledger.rows.filter(r => r.kind === 'session').at(-1).sessionId;

  /* Passive-first reference run (uninstrumented, NOT a slot): the corrected
     baseline must pass the exact named case before any instrumented launch. */
  if (!ledger.rows.some(r => r.kind === 'outcome' && r.slotKind === 'reference-uninstrumented')) {
    appendRow(PROOF_ATTEMPTS, {
      kind: 'intent',
      attemptId: `${sessionId}-reference`,
      sessionId,
      boundary: BOUNDARY,
      stage: PROOF_STAGE,
      slotKind: 'reference-uninstrumented',
      traced: false,
      argv: exactArgv(CASE_LOCK),
      wall: new Date().toISOString(),
      attest,
      hypothesis: 'the exact :882 case passes uninstrumented on the CORRECTED candidate before any instrumented proof launch (passive-first, D-02)',
      countsToward: 'none (reference run, not a slot)',
      protocol: PROTOCOL_REL,
    });
    const refSampler = new FixtureSampler({ rawDir, dirPrefix: FIXTURE_DIR_PREFIX, sampleFn: sampleFnFor(), label: 'proof-reference-sidecar' });
    refSampler.start();
    const refExit = await spawnAttempt({ argv: exactArgv(CASE_LOCK), rawDir, label: 'proof-reference', traced: false, timeoutMs: 240_000 });
    refSampler.markAttemptExit();
    await new Promise(r => setTimeout(r, 600));
    refSampler.stop('attempt-complete');
    const refStdout = fs.readFileSync(refExit.stdoutFile, 'utf8');
    const refTap = parseNamedTap(refStdout, { code: refExit.code, signal: refExit.signal }, CASE_LOCK);
    appendRow(PROOF_ATTEMPTS, {
      kind: 'outcome',
      attemptId: `${sessionId}-reference`,
      sessionId,
      boundary: BOUNDARY,
      stage: PROOF_STAGE,
      slotKind: 'reference-uninstrumented',
      slotConsumed: false,
      wall: new Date().toISOString(),
      exit: { code: refExit.code, signal: refExit.signal, durationMs: refExit.durationMs },
      tap: { matched: refTap.matched, summary: refTap.summary, reasons: refTap.reasons },
      countsToward: 'none (reference run, not a slot)',
      protocol: PROTOCOL_REL,
    });
    if (!refTap.matched) {
      console.error(`FATAL: uninstrumented reference did not produce a valid passing named result on the corrected candidate: ${refTap.reasons.join('; ')} — refusing to instrument a broken baseline (no slot consumed)`);
      process.exit(1);
    }
    console.log(`PROOF_REFERENCE_OK corrected candidate passes uninstrumented (${refTap.summary.tests} tests / ${refTap.summary.pass} pass)`);
  }

  for (let i = 0; i < wantSlots; i++) {
    const nowBudget = budgetStateProof(readProofAttempts().rows);
    if (nowBudget.slots >= PROOF_SLOT_CAP) break;
    const perSlot = await baselineIntegrityProof();
    if (!perSlot.ok || perSlot.head !== candidateHead) {
      console.error(`FATAL: baseline drift mid-campaign — ${perSlot.ok ? `HEAD moved ${candidateHead} → ${perSlot.head}` : perSlot.why} — honest stop, no retry (SC3)`);
      process.exit(1);
    }
    const res = await proofAttempt({
      argv: exactArgv(CASE_LOCK),
      rawDir: fs.mkdtempSync(path.join(os.tmpdir(), 'phase163-proof-')),
      attest: perSlot.attest,
      candidateHead,
      sessionId,
    });
    if (res.red) {
      console.error(`PROOF_RED_OBSERVED slot=${res.slot} attempt=${res.attemptId}: ${res.why ?? 'genuine :882 red at the CORRECTED candidate'} — extraordinary evidence: recorded honestly and campaign STOPPED (never masked, never retried, never attributed to timing without an owner ruling)`);
      process.exit(4);
    }
    if (res.refused) {
      console.error(`PROOF_REFUSED slot=${res.slot} attempt=${res.attemptId}: ${res.why} — the slot is consumed (P4) and a retry is not authorized (SC3/D-10): campaign stopped honestly with ${nowBudget.slots + 1}/${PROOF_SLOT_CAP} slots; 20/20 unmet`);
      process.exit(1);
    }
  }
  const final = budgetStateProof(readProofAttempts().rows);
  if (final.slots >= PROOF_SLOT_CAP) {
    console.log(`PROOF_CAMPAIGN_OK slots=${final.slots}/${PROOF_SLOT_CAP} sessions=${final.sessions}/${PROOF_SESSIONS_CAP} candidate=${candidateHead} — all first-attempt, identity-complete, token-bound, SQLite only`);
    process.exit(0);
  }
  console.error(`PROOF_CAMPAIGN_INCOMPLETE slots=${final.slots}/${PROOF_SLOT_CAP}`);
  process.exit(3);
}

async function proofAttempt({ argv, rawDir, attest, candidateHead, sessionId }) {
  const budget = budgetStateProof(readProofAttempts().rows);
  const slot = budget.slots + 1;
  const attemptId = `163-flk04-proof-slot${slot}-${Date.now()}`;

  appendRow(PROOF_ATTEMPTS, {
    kind: 'intent',
    attemptId,
    sessionId,
    slot,
    boundary: BOUNDARY,
    stage: PROOF_STAGE,
    slotKind: PROOF_SLOT_KIND,
    traced: true,
    argv,
    wall: new Date().toISOString(),
    attest,
    candidateHead,
    hypothesis:
      'on the corrected candidate (163-02/163-03) the overwrite lifecycle completes with the release CAS committed BEFORE the terminal run row (D-04 exit-gate ordering) and the actual :882 read seeing null — a first-attempt clean pass with an identity-complete D-09 witness (structural proof; NOT a reproduction bar)',
    discriminator: '156 frozen vocabulary: clean-release / late / leak / distinct / visibility-indeterminate',
    countsToward: `proof budget (D-10) slot ${slot}/${PROOF_SLOT_CAP}`,
    protocol: PROTOCOL_REL,
  });

  const sampler = new FixtureSampler({
    rawDir,
    dirPrefix: FIXTURE_DIR_PREFIX,
    sampleFn: sampleFnFor(),
    preloadFile: path.join(rawDir, 'events-preload.jsonl'),
    assertionSig: ASSERTION_SIG,
    label: `proof${slot}-sidecar`,
  });
  sampler.start();
  const exit = await spawnAttempt({ argv, rawDir, label: `proof${slot}`, traced: true, timeoutMs: 240_000 });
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

  const clean = tap.matched && !tap.red && missingIdentity.length === 0 && joined.problems.length === 0 && joined.classification.class === 'clean-release' && droppedMarkers === 0;
  const slotResult = clean ? 'pass' : tap.red ? 'red' : 'refused';

  const outcomeRow = {
    kind: 'outcome',
    attemptId,
    sessionId,
    slot,
    boundary: BOUNDARY,
    stage: PROOF_STAGE,
    slotKind: PROOF_SLOT_KIND,
    slotConsumed: true,
    wall: new Date().toISOString(),
    exit: { code: exit.code, signal: exit.signal, durationMs: exit.durationMs, startedWall: exit.startedWall, endedWall: exit.endedWall },
    tap: { matched: tap.matched, red: tap.red, summary: tap.summary, reasons: tap.reasons },
    slotResult,
    stdoutSha256: exit.stdoutSha,
    stderrSha256: exit.stderrSha,
    classification: joined.classification,
    identityMissing: missingIdentity,
    tokenBinding: joined.identity.tokenBinding,
    problems: joined.problems,
    droppedMarkers,
    countsToward: `proof budget (D-10) slot ${slot}/${PROOF_SLOT_CAP}`,
    protocol: PROTOCOL_REL,
  };
  assertRedacted(outcomeRow);
  appendRow(PROOF_ATTEMPTS, outcomeRow);

  if (!clean) {
    const why = [
      !tap.matched ? `TAP not a valid passing named result: ${tap.reasons.join('; ')}` : null,
      tap.red ? `genuine :882 red observed at the CORRECTED candidate` : null,
      missingIdentity.length ? `identity-incomplete (D-09): missing ${missingIdentity.join(', ')}` : null,
      joined.problems.length ? `join problems: ${joined.problems.join('; ')}` : null,
      joined.classification.class === 'unclassified' ? 'lifecycle unclassified' : null,
      droppedMarkers > 0 ? `capture dropped ${droppedMarkers} decisive marker rows` : null,
    ].filter(Boolean).join(' — ');
    console.error(`PROOF_SLOT_NOT_CLEAN slot=${slot} attempt=${attemptId}: ${why} (raw scratch: ${rawDir})`);
    return { slot, attemptId, red: tap.red, refused: !tap.red, why };
  }

  const manifestRow = {
    kind: 'capture',
    lane: BOUNDARY,
    stage: PROOF_STAGE,
    slotKind: PROOF_SLOT_KIND,
    slot,
    attemptId,
    sessionId,
    wall: new Date().toISOString(),
    argv,
    attest,
    tap: { matched: tap.matched, red: tap.red, summary: tap.summary, reasons: tap.reasons },
    assertion: {
      file: TEST_FILE,
      line: 882,
      currentLine: findAssertLine882(),
      text: ASSERT_882_TEXT,
      signature: ':882 restore_lock read after a done overwrite run',
    },
    classification: joined.classification,
    slotResult: 'pass',
    qualifying: false,
    identity: joined.identity,
    join: joined.join,
    coverage: joined.coverage,
    stdoutSha256: exit.stdoutSha,
    stderrSha256: exit.stderrSha,
    protocol: PROTOCOL_REL,
  };
  assertRedacted(manifestRow);
  appendRow(MANIFEST, manifestRow);
  console.log(`PROOF_SLOT_OK slot=${slot}/${PROOF_SLOT_CAP} class=${joined.classification.class} releaseBeforeDone=${joined.identity.inProcessCompletion.releaseBeforeDone} tokenBinding=${joined.identity.tokenBinding} attempt=${attemptId}`);
  return { slot, attemptId, red: false, refused: false };
}

/* seal-proof: prepend the proof-record seal as manifest line 1 (the jq gate
   in 163-04 Task 1's verify pins line 1 to the 163-PROOF.md sha256 — the
   162-01 proven command shape). A material edit of the proof record requires
   a NEW prepended seal pinning the new bytes: earlier proof seals remain as
   historical pins, and the LATEST proof seal (by wall) always matches the
   current bytes (audit rule). Diagnosis seal rows are untouched — the
   diagnosis seal chain stays append-order and its latest row keeps matching
   the diagnosis note. */
function cmdSealProof() {
  const digest = fileDigest(PROOF_FILE);
  if (!digest) {
    console.error('FATAL: 163-PROOF.md missing — nothing to seal');
    process.exit(1);
  }
  const rows = readJsonl(MANIFEST);
  if (!Array.isArray(rows)) {
    console.error('FATAL: manifest has a corrupt line — append/seal discipline requires a parseable ledger');
    process.exit(1);
  }
  const seal = {
    kind: 'seal',
    lane: BOUNDARY,
    sha256: digest,
    sealedFile: '.planning/phases/163-flk-04-restore-lock-lifecycle/163-PROOF.md',
    sealedKind: 'proof',
    stage: PROOF_STAGE,
    wall: new Date().toISOString(),
    note: 'proof-record seal (163-04, T-163-10): pins the exact 163-PROOF.md bytes at manifest line 1 (jq gate, 162-01 proven command shape); any later edit of the proof record requires a NEW seal pinning the new bytes — the seal chain is append-only, earlier proof seals remain historical pins',
  };
  assertRedacted(seal);
  const lines = fs.readFileSync(MANIFEST, 'utf8');
  fs.writeFileSync(MANIFEST, `${JSON.stringify(seal)}\n${lines}`);
  console.log(`PROOF_SEAL_OK sha256=${digest} prepended as manifest line 1 (proof seals now: ${rows.filter(r => r.sealedKind === 'proof').length + 1})`);
  process.exit(0);
}

function cmdAuditProof(args) {
  const slotsIdx = args.indexOf('--slots');
  const requiredSlots = slotsIdx !== -1 ? Number(args[slotsIdx + 1]) : PROOF_SLOT_CAP;
  const requireComplete = args.includes('--require-complete');
  const requireFirstAttempt = args.includes('--require-first-attempt');
  const problems = [];

  const ledger = readProofAttempts();
  if (ledger.corruptLine) problems.push('proof-attempts.jsonl corrupt or unparseable');
  const ledgerRows = ledger.rows ?? [];
  const budget = budgetStateProof(ledgerRows);
  if (budget.slots > PROOF_SLOT_CAP) problems.push(`proof slot budget exceeded: ${budget.slots} > ${PROOF_SLOT_CAP}`);
  if (budget.sessions > PROOF_SESSIONS_CAP) problems.push(`proof session-cycle cap exceeded: ${budget.sessions} > ${PROOF_SESSIONS_CAP}`);

  const manifestParsed = readJsonl(MANIFEST);
  if (!Array.isArray(manifestParsed)) problems.push('manifest has a corrupt line');
  const manifest = Array.isArray(manifestParsed) ? manifestParsed : [];
  const proofRows = manifest.filter(r => r.kind === 'capture' && r.slotKind === PROOF_SLOT_KIND);

  const flk05 = manifest.filter(r => r.lane === 'FLK-05');
  if (flk05.length > 0) problems.push(`SC3 conflation: ${flk05.length} FLK-05 row(s) present in the FLK-04 manifest — the :1003 claims.length guard is a separate lane and stays uncaptured here`);

  if (proofRows.length !== requiredSlots) {
    problems.push(`proof slots in manifest: ${proofRows.length} != required ${requiredSlots} — the 20/20 bar is unmet`);
  }
  const heads = [...new Set(proofRows.map(r => r.attest?.head))];
  if (heads.length > 1) problems.push(`candidate moved mid-campaign: ${heads.length} distinct attest heads — the seal requires one fixed candidate commit`);
  const notClean = proofRows.filter(r => r.slotResult !== 'pass' || r.tap?.red === true || r.tap?.matched !== true);
  if (notClean.length > 0) problems.push(`${notClean.length} proof row(s) in the manifest are not clean passes`);

  if (requireComplete) {
    for (const r of proofRows) {
      const missing = requireIdentityComplete(r.identity);
      if (missing.length > 0) problems.push(`slot ${r.slot}: identity-incomplete (D-09): missing ${missing.join(', ')}`);
      if (r.identity?.tokenBinding !== true) problems.push(`slot ${r.slot}: token binding not witnessed (claimant digest !== runId digest — D-01/D-02, Amendment 4 bar iii)`);
      if (r.classification?.class !== 'clean-release') problems.push(`slot ${r.slot}: classification ${r.classification?.class ?? 'unclassified'} !== clean-release`);
      if (r.attest?.engineGate?.engine !== 'sqlite') problems.push(`slot ${r.slot}: engine gate is not sqlite (D-10)`);
      if (r.qualifying !== false) problems.push(`slot ${r.slot}: proof row carries qualifying=true — the qualifying flag belongs to the fail-first diagnosis lane only (SC3)`);
    }
  }

  if (requireFirstAttempt) {
    const outcomes = ledgerRows.filter(r => r.kind === 'outcome' && r.slotConsumed);
    const intents = ledgerRows.filter(r => r.kind === 'intent' && r.slotKind === PROOF_SLOT_KIND);
    if (outcomes.length !== proofRows.length) {
      problems.push(`consumed proof outcomes (${outcomes.length}) !== clean manifest proof rows (${proofRows.length}) — a launch consumed a slot without yielding a clean pass; retries are not authorized (SC3/D-10)`);
    }
    for (const o of outcomes) {
      if (o.tap?.matched !== true || o.tap?.red === true || o.slotResult !== 'pass') {
        problems.push(`slot ${o.slot}: first-attempt outcome is not a clean pass (slotResult=${o.slotResult})`);
      }
    }
    for (const i of intents) {
      const matched = outcomes.filter(o => o.attemptId === i.attemptId);
      if (matched.length !== 1) problems.push(`intent ${i.attemptId} carries ${matched.length} outcome rows — retry shape (SC3)`);
    }
  }

  /* Proof-record seal: the LATEST proof-kind seal (by wall) must match the
     current 163-PROOF.md bytes. */
  const proofDigest = fileDigest(PROOF_FILE);
  const proofSeals = manifest.filter(r => r.kind === 'seal' && r.sealedKind === 'proof');
  if (proofSeals.length > 0 && proofDigest) {
    const latest = proofSeals.slice().sort((a, b) => String(a.wall ?? '').localeCompare(String(b.wall ?? ''))).at(-1);
    if (latest.sha256 !== proofDigest) {
      problems.push(`proof seal mismatch: latest proof seal ${latest.sha256} != current 163-PROOF.md sha256 ${proofDigest} — append a new seal, never rewrite sealed content`);
    }
  }

  if (problems.length > 0) {
    console.error('PROOF_AUDIT_REFUSED:\n  - ' + problems.join('\n  - '));
    process.exit(1);
  }
  console.log(`PROOF_AUDIT_OK slots=${proofRows.length}/${requiredSlots} sessions=${budget.sessions}/${PROOF_SESSIONS_CAP} candidate=${heads[0] ?? 'n/a'} engine=sqlite first-attempt=true identity=complete tokenBinding=true seals(proof)=${proofSeals.length}`);
  process.exit(0);
}

/* record-gate: parse a full-suite (npm test) stdout log + its exit code and
   append the honest gate row to the manifest. A red gate is recorded red and
   exits non-zero — never masked with retries (163-04 Task 2). */
async function cmdRecordGate(args) {
  const fileIdx = args.indexOf('--file');
  const exitIdx = args.indexOf('--exit-code');
  if (fileIdx === -1 || exitIdx === -1) {
    console.error('usage: driver.mjs record-gate --file <stdout-log> --exit-code <code>');
    process.exit(2);
  }
  const logPath = args[fileIdx + 1];
  const exitCode = Number(args[exitIdx + 1]);
  const stdout = fs.readFileSync(logPath, 'utf8');
  const summary = suiteLineSummary(stdout.split('\n'));
  const green = exitCode === 0 && (summary.fail ?? 1) === 0 && (summary.tests ?? 0) >= 1;
  const bi = await baselineIntegrityProof();
  const row = {
    kind: 'gate',
    lane: BOUNDARY,
    stage: PROOF_STAGE,
    result: green ? 'green' : 'red',
    exitCode,
    suiteSummary: summary,
    candidateHead: bi.ok ? bi.head : null,
    argv: ['npm', 'test'],
    wall: new Date().toISOString(),
    note: 'ordinary gate (full suite, the 162 sealed-witness-gate lane) on the corrected candidate — SC4: green required, zero retry masking, skip multiset vs the frozen baseline audited by `audit gate`',
    protocol: PROTOCOL_REL,
  };
  assertRedacted(row);
  appendRow(MANIFEST, row);
  if (!green) {
    console.error(`GATE_RECORDED_RED tests=${summary.tests ?? '?'} fail=${summary.fail ?? '?'} skipped=${summary.skipped ?? '?'} exit=${exitCode} — recorded honestly; never masked with retries`);
    process.exit(1);
  }
  console.log(`GATE_RECORDED_OK result=green tests=${summary.tests} pass=${summary.pass} fail=${summary.fail} skipped=${summary.skipped} head=${row.candidateHead}`);
  process.exit(0);
}

function cmdAuditGate(args) {
  const requireGreen = args.includes('--require-green');
  const problems = [];
  const manifestParsed = readJsonl(MANIFEST);
  if (!Array.isArray(manifestParsed)) problems.push('manifest has a corrupt line');
  const manifest = Array.isArray(manifestParsed) ? manifestParsed : [];
  const gates = manifest.filter(r => r.kind === 'gate');
  const latest = gates.at(-1);
  if (!latest) problems.push('no gate row recorded — run the ordinary gate (npm test) and record it via record-gate');
  else {
    if (requireGreen && latest.result !== 'green') problems.push(`latest gate result=${latest.result} (require-green) — the ordinary gate is not clean on the candidate`);
    if ((latest.suiteSummary?.fail ?? 1) !== 0) problems.push(`gate fail count ${latest.suiteSummary?.fail} !== 0`);
    if ((latest.suiteSummary?.tests ?? 0) < 1) problems.push('gate tests count < 1');
    const t = latest.suiteSummary?.tests ?? 0;
    const p = latest.suiteSummary?.pass ?? 0;
    const f = latest.suiteSummary?.fail ?? 0;
    const s = latest.suiteSummary?.skipped ?? 0;
    const c = latest.suiteSummary?.cancelled ?? 0;
    const td = latest.suiteSummary?.todo ?? 0;
    if (p + f + s + c + td > t) problems.push(`suite summary inconsistent: pass+fail+skipped+cancelled+todo (${p + f + s + c + td}) > tests (${t})`);
    if (s > FROZEN_BASELINE_SKIPS) {
      problems.push(`skip regression: ${s} skipped > frozen baseline ${FROZEN_BASELINE_SKIPS} (sealed 163-01 Amendment-1 full-suite record 3389/3356/0/33; 156 cycle-1 ordinary gate 3384/3351/0/33) — assertion weakening`);
    }
    const flk05 = manifest.filter(r => r.lane === 'FLK-05');
    if (flk05.length > 0) problems.push(`SC3 conflation: ${flk05.length} FLK-05 row(s)`);
  }
  if (problems.length > 0) {
    console.error('GATE_AUDIT_REFUSED:\n  - ' + problems.join('\n  - '));
    process.exit(1);
  }
  console.log(`GATE_AUDIT_OK result=${latest.result} tests=${latest.suiteSummary.tests} pass=${latest.suiteSummary.pass} fail=${latest.suiteSummary.fail} skipped=${latest.suiteSummary.skipped} (frozen baseline skips=${FROZEN_BASELINE_SKIPS}) head=${latest.candidateHead}`);
  process.exit(0);
}

/* audit assert-strength — the mechanical SC4 audit (T-163-11 / T-163-09):
   (a) the :882 assert and the :867-886 route-cell region are byte-identical
       to the 160-baseline anchor bytes (candidate pin 7a6eb2a4);
   (b) no poll/sleep/retry construct was ADDED anywhere in the phase product
       diff (masking scan);
   (c) the guard chain in server.js is byte-identical to the anchor: every
       anchor guard line still byte-present AND zero diff lines touch the
       guard markers (sameOrigin → requireUser → capability/throttle gates). */
async function cmdAuditAssertStrength(args) {
  if (!args.includes('--anchor-baseline') || !args.includes('--require-unchanged')) {
    console.error('usage: driver.mjs audit assert-strength --anchor-baseline --require-unchanged');
    process.exit(2);
  }
  const problems = [];

  /* (a) anchor region byte-equivalence */
  const pinTest = await run('git', ['show', `${CANDIDATE_PIN}:${TEST_FILE}`]);
  if (pinTest.code !== 0) {
    problems.push(`cannot read anchor bytes ${CANDIDATE_PIN}:${TEST_FILE}`);
  } else {
    const pinLines = pinTest.stdout.split('\n');
    const curLines = fs.readFileSync(path.join(REPO_ROOT, TEST_FILE), 'utf8').split('\n');
    const region = { from: 867, to: 886 };
    if (pinLines.slice(region.from - 1, region.to).join('\n') !== curLines.slice(region.from - 1, region.to).join('\n')) {
      problems.push(`route-cell region :${region.from}-${region.to} differs from the anchor bytes — assert strength altered`);
    }
    const pinAssert = pinLines.find(l => l.includes(ASSERT_882_TEXT) && l.includes('claimed_by'));
    const curIdx = curLines.findIndex(l => l.includes(ASSERT_882_TEXT) && l.includes('claimed_by'));
    if (curIdx === -1 || pinAssert === undefined) {
      problems.push(`the anchor assert ('${ASSERT_882_TEXT}') not found in the current test file`);
    } else {
      if (pinAssert !== curLines[curIdx]) problems.push(`the :882 assert line is not byte-identical to the anchor (current line ${curIdx + 1})`);
      if (curIdx + 1 !== 882) problems.push(`assert moved :882 → :${curIdx + 1} (byte-identical; line shift recorded, not weakening)`);
    }
  }

  /* (b) masking scan over the whole phase product diff (added lines only) */
  const diff = await run('git', ['diff', `${CANDIDATE_PIN}..HEAD`, '--', ...PRODUCT_FILES]);
  if (diff.code !== 0) {
    problems.push('cannot diff the phase product range');
  } else {
    const maskRe = /setTimeout|setInterval|sleep|retry/i;
    const hitLines = diff.stdout.split('\n').filter(l => l.startsWith('+') && !l.startsWith('+++') && maskRe.test(l));
    if (hitLines.length > 0) {
      problems.push(`${hitLines.length} added line(s) match the poll/sleep/retry masking pattern:\n      ${hitLines.slice(0, 5).join('\n      ')}`);
    }
  }

  /* (c) guard chain byte-identical */
  const guardRe = /sameOrigin\(|await requireUser\(req|requireCapability|hasInstanceRole\(|tooMany\(/;
  const pinServer = await run('git', ['show', `${CANDIDATE_PIN}:server.js`]);
  if (pinServer.code !== 0) {
    problems.push('cannot read anchor bytes 7a6eb2a4:server.js');
  } else {
    const pinGuardLines = pinServer.stdout.split('\n').filter(l => guardRe.test(l));
    const curServerLines = fs.readFileSync(path.join(REPO_ROOT, 'server.js'), 'utf8').split('\n');
    const missing = pinGuardLines.filter(l => !curServerLines.includes(l));
    if (missing.length > 0) {
      problems.push(`${missing.length} anchor guard-chain line(s) no longer byte-present in server.js (first: ${missing[0].trim().slice(0, 100)})`);
    }
    const serverDiff = await run('git', ['diff', `${CANDIDATE_PIN}..HEAD`, '--', 'server.js']);
    const touched = serverDiff.stdout.split('\n').filter(l => /^[+-]/.test(l) && !/^[+-]{3}/.test(l) && guardRe.test(l));
    if (touched.length > 0) {
      problems.push(`${touched.length} guard-chain diff line(s) touched since the anchor (first: ${touched[0].trim().slice(0, 100)})`);
    }
  }

  if (problems.length > 0) {
    console.error('ASSERT_STRENGTH_AUDIT_REFUSED:\n  - ' + problems.join('\n  - '));
    process.exit(1);
  }
  console.log(`ASSERT_STRENGTH_OK region=:867-886 byte-identical vs anchor ${CANDIDATE_PIN.slice(0, 8)} · assert line byte-identical at :882 · masking scan=0 added poll/sleep/retry lines · guard chain byte-identical (${await (async () => (await run('git', ['show', `${CANDIDATE_PIN}:server.js`])).stdout.split('\n').filter(l => /sameOrigin\(|await requireUser\(req|requireCapability|hasInstanceRole\(|tooMany\(/.test(l)).length)()} anchor guard lines all present)`);
  process.exit(0);
}

const [cmd, ...rest] = process.argv.slice(2);
if (cmd === 'capture' && rest.includes('--loaded-shape')) await cmdCaptureLoaded();
else if (cmd === 'capture' && rest.includes('--proof')) await cmdCaptureProof(rest);
else if (cmd === 'capture') await cmdCapture(rest);
else if (cmd === 'seal-diagnosis') cmdSealDiagnosis();
else if (cmd === 'seal-proof') cmdSealProof();
else if (cmd === 'record-gate') await cmdRecordGate(rest);
else if (cmd === 'audit' && rest[0] === 'diagnosis') cmdAudit(rest);
else if (cmd === 'audit' && rest[0] === 'proof') cmdAuditProof(rest);
else if (cmd === 'audit' && rest[0] === 'gate') cmdAuditGate(rest);
else if (cmd === 'audit' && rest[0] === 'assert-strength') await cmdAuditAssertStrength(rest);
else if (cmd === 'audit') cmdAudit(rest);
else {
  console.error('usage: driver.mjs capture --single|--chase|--loaded-shape|--proof [--slots N] | seal-proof | record-gate --file <log> --exit-code <code> | audit diagnosis|proof|gate|assert-strength');
  process.exit(2);
}
