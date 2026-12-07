#!/usr/bin/env node
/* launch.mjs — Phase 162 FLK-03 sealed single-invocation hunt launcher (Wave 2).
 *
 * Wave-2 writer module. The SEALED launch/capture modules (driver.mjs, capture.mjs)
 * are immutable after calibration: every recipe argv comes THROUGH driver.mjs's
 * frozen `SEALED_RECIPES` export — this launcher never invents or edits a recipe.
 * Read-only audit lives in audit.mjs (dispatched by driver.mjs); the launcher
 * records intent/outcome facts only and never classifies.
 *
 * Hard rules (addendum §3/§9, PROTOCOL P1–P9, T-162-01/T-162-03/T-162-04):
 *   - BEFORE every launch: re-validate frozen digests (driver+capture hard match),
 *     pinned source (ancestor + seam-clean + non-planning-tree-clean), budget caps,
 *     and that this exact cell was never launched before (never repeat a cell).
 *   - Append intent row BEFORE spawn; append outcome row AFTER drain BEFORE any
 *     interpretation (no verdict/classification fields here — audit.mjs classifies).
 *   - Raw artifacts: exclusive per-run dir under /tmp/opencode (preflight §5),
 *     sha256 + byte counts in the outcome row; never rewritten.
 *   - Arg vectors + explicit env (no shell), owned process group (detached spawn,
 *     kill(-pid) cleanup of OUR children only), no fallback retries, no forced
 *     :35055, no budget extension.
 *
 * Subcommands:
 *   <cell>                          — launch exactly one sealed cell (C1-L, C1-I01..C1-I10,
 *                                     C2-L, C2-I11..C2-I15)
 *   record-cell <runId> <verdict>   — append the manifest hunt-cell row after the
 *                                     read-only audit passed for that runId
 *   attest-hunt <note>              — append the hunt-complete attestation row
 *                                     (ledger/diagnosis digests computed here)
 */
import { execFile, spawn } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';
import { setTimeout as delay } from 'node:timers/promises';

/* NOTE: driver.mjs is NEVER imported here — it runs its CLI dispatch at top level
 * and would kill this process on import. Its sealed recipes are obtained by
 * parsing the digest-verified immutable bytes (see parseSealedRecipes below) and
 * hard-checked against the addendum-frozen expectations before any launch. */

const LAUNCH_PATH = fileURLToPath(import.meta.url);
const DIAG_DIR = path.dirname(LAUNCH_PATH);
const PHASE_DIR = path.resolve(DIAG_DIR, '..');
const EVIDENCE_DIR = path.join(PHASE_DIR, 'evidence');
const HUNT_LEDGER = path.join(EVIDENCE_DIR, 'hunt.jsonl');
const FROZEN = path.join(EVIDENCE_DIR, 'frozen-digests.json');
const MANIFEST = path.join(EVIDENCE_DIR, '162-EVIDENCE-MANIFEST.jsonl');
const DIAGNOSIS = path.join(PHASE_DIR, '162-DIAGNOSIS.md');
const DRIVER_PATH = path.join(DIAG_DIR, 'driver.mjs');
const CAPTURE_PATH = path.join(DIAG_DIR, 'capture.mjs');
const REPO_ROOT = path.resolve(DIAG_DIR, '..', '..', '..', '..');
const RAW_ROOT = '/tmp/opencode';

const SOURCE_PIN = '878c85cdcb0b7e81ea4e4638b55ba46afbae9f88';
const SEALED_CANDIDATE = '7a6eb2a458c49b6a02018fb645d1b6a8ab9dd046';
const SEAL_TIME_HEAD = '5dc6e7e2a947fb67e366d47814dac0fac999de5e';
const SEAM_FILES = ['server.js', 'test/helpers/server.mjs', 'test/groups-config-api.test.mjs', 'test/group-mappings-api.test.mjs'];

/* Frozen hunt matrix — serial order and budget per sealed addendum §3.
 * Cycle 1: C1-L then C1-I01..I10. Cycle 2 (only if C1 unresolved): C2-L then C2-I11..I15.
 * Caps: ≤2 loaded slots total, ≤15 isolates total. No reserves, no retries. */
const CELL_REGISTRY = {
  'C1-L': { recipe: 'loadedFull', cycle: 1, slotClass: 'loaded' },
  'C2-L': { recipe: 'loadedSubset', cycle: 2, slotClass: 'loaded' },
};
for (let i = 1; i <= 10; i++) {
  CELL_REGISTRY[`C1-I${String(i).padStart(2, '0')}`] = { recipe: 'isolateNamed', cycle: 1, slotClass: 'isolate' };
}
for (let i = 11; i <= 15; i++) {
  CELL_REGISTRY[`C2-I${String(i).padStart(2, '0')}`] = { recipe: 'isolateNamed', cycle: 2, slotClass: 'isolate' };
}
const LOADED_CAP = 2;
const ISOLATE_CAP = 15;

/* Sealed recipe extraction + validation: the ONLY source is the immutable
 * driver.mjs (digest hard-checked vs frozen-digests.json before use); the parsed
 * export must equal the addendum-frozen expectations or the launch is refused. */
const CASE_NAME_P =
  'dead-mapping survival: the mapping row SURVIVES workspace deletion and the reboot WARNS naming the pair (D-82-6)';
const NAME_PATTERN_P = `^${CASE_NAME_P.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`;
const ADDENDUM_FROZEN_RECIPES = {
  loadedFull: {
    argv: ['node', '--test', '--test-concurrency=2', '--test-timeout=120000', 'test/*.test.mjs'],
    watchdogMs: 900_000,
  },
  loadedSubset: {
    argv: ['node', '--test', '--test-concurrency=2', '--test-timeout=120000',
      'test/groups-config-api.test.mjs', 'test/group-mappings-api.test.mjs'],
    watchdogMs: 180_000,
  },
  isolateNamed: {
    argv: ['node', '--test', '--test-concurrency=2', '--test-timeout=120000', '--test-reporter=tap',
      `--test-name-pattern=${NAME_PATTERN_P}`, 'test/groups-config-api.test.mjs'],
    watchdogMs: 120_000,
  },
};

function parseSealedRecipes() {
  const src = fs.readFileSync(DRIVER_PATH, 'utf8');
  const marker = 'export const SEALED_RECIPES = {';
  const start = src.indexOf(marker);
  const end = src.indexOf('\n};', start);
  if (start < 0 || end < 0) return null;
  const body = src.slice(start + marker.length - 1, end + 2); /* '{ … }' — closing '};' excluded */
  try {
    return new Function('CASE_NAME', 'NAME_PATTERN', `return (${body});`)(CASE_NAME_P, NAME_PATTERN_P);
  } catch {
    return null;
  }
}

function sealedRecipes() {
  const parsed = parseSealedRecipes();
  if (!parsed) throw new Error('could not parse SEALED_RECIPES from immutable driver.mjs — refusing');
  for (const [k, want] of Object.entries(ADDENDUM_FROZEN_RECIPES)) {
    const got = parsed[k];
    if (!got || JSON.stringify(got.argv) !== JSON.stringify(want.argv) || got.watchdogMs !== want.watchdogMs) {
      throw new Error(`sealed recipe ${k} in driver.mjs does not match the addendum-frozen expectation — refusing`);
    }
  }
  return parsed;
}


const sha256 = (v) => crypto.createHash('sha256').update(v).digest('hex');
const fileDigest = (p) => { try { return sha256(fs.readFileSync(p)); } catch { return null; } };

function appendRow(file, row) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.appendFileSync(file, `${JSON.stringify(row)}\n`);
}

function run(cmd, args, opts = {}) {
  return new Promise((resolve) => {
    execFile(cmd, args, { cwd: REPO_ROOT, timeout: 30_000, ...opts }, (err, stdout, stderr) => {
      resolve({ code: err && typeof err.code === 'number' ? err.code : (err ? 1 : 0), stdout, stderr });
    });
  });
}

function readLedger() {
  if (!fs.existsSync(HUNT_LEDGER)) return [];
  return fs.readFileSync(HUNT_LEDGER, 'utf8').split('\n')
    .filter((l) => l.trim())
    .map((l) => { try { return JSON.parse(l); } catch { return null; } })
    .filter(Boolean);
}

/* ------------------- pre-launch validation (T-162-01) ------------------- */

async function preflightValidate(cellReg) {
  const problems = [];
  /* 1. frozen digests — driver/capture are immutable modules: HARD match.
   * audit.mjs digest: recorded, not equality-asserted (it is the declared
   * expansion module — see frozen-digests.json note + audit header). */
  let frozen = null;
  try { frozen = JSON.parse(fs.readFileSync(FROZEN, 'utf8')); } catch (e) { problems.push(`frozen-digests.json unparseable: ${e.message}`); }
  if (frozen) {
    const d = fileDigest(DRIVER_PATH);
    const c = fileDigest(CAPTURE_PATH);
    if (frozen.driverSha256 !== d) problems.push('FROZEN DIGEST MISMATCH: driver.mjs changed after calibration — refusing (sealed module)');
    if (frozen.captureSha256 !== c) problems.push('FROZEN DIGEST MISMATCH: capture.mjs changed after calibration — refusing (sealed module)');
    if (frozen.sourcePin !== SOURCE_PIN) problems.push('frozen source pin does not match the sealed pin');
  }
  const liveAuditDigest = fileDigest(path.join(DIAG_DIR, 'audit.mjs'));

  /* 2. pinned source: ancestor + seam-clean + non-planning-tree-clean */
  const anc = await run('git', ['merge-base', '--is-ancestor', SOURCE_PIN, 'HEAD']);
  if (anc.code !== 0) problems.push(`source pin ${SOURCE_PIN} is NOT an ancestor of HEAD — refusing`);
  const seam = await run('git', ['diff', '--exit-code', SOURCE_PIN, '--', ...SEAM_FILES]);
  const seamClean = seam.code === 0;
  if (!seamClean) problems.push('seam files differ from the pinned source — refusing');
  const status = await run('git', ['status', '--porcelain']);
  const dirtyNonPlanning = status.stdout.split('\n')
    .filter((l) => l.trim() && !l.includes('.planning/'))
    .map((l) => l.trim());
  if (dirtyNonPlanning.length > 0) problems.push(`non-planning tree dirty: ${JSON.stringify(dirtyNonPlanning)} — refusing`);
  const head = await run('git', ['rev-parse', 'HEAD']);
  const treeHead = head.stdout.trim() || null;

  /* 3. budget caps + never-repeat-a-cell */
  const ledger = readLedger();
  const intents = ledger.filter((r) => r.kind === 'hunt-intent');
  if (intents.some((r) => r.cell === cellReg.cellKey)) problems.push(`cell ${cellReg.cellKey} already has an intent row — never repeat a cell`);
  const loadedUsed = intents.filter((r) => r.slotClass === 'loaded').length;
  const isolatesUsed = intents.filter((r) => r.slotClass === 'isolate').length;
  if (cellReg.slotClass === 'loaded' && loadedUsed >= LOADED_CAP) problems.push(`loaded-slot budget exhausted (${loadedUsed}/${LOADED_CAP}) — never extend`);
  if (cellReg.slotClass === 'isolate' && isolatesUsed >= ISOLATE_CAP) problems.push(`isolate budget exhausted (${isolatesUsed}/${ISOLATE_CAP}) — never extend`);

  return {
    problems,
    frozen,
    liveAuditDigest,
    liveLaunchDigest: fileDigest(LAUNCH_PATH),
    treeHead, seamClean, dirtyNonPlanning,
    loadedUsedBefore: loadedUsed, isolatesUsedBefore: isolatesUsed,
    priorIntents: intents.length,
  };
}

/* ------------------------------ launch ------------------------------ */

function readTracePreloadConditions() {
  const names = Object.keys(process.env).filter((k) => /^GSD_|RUNS$|^DB_URL$/.test(k));
  return { node: process.version, serviceOptInEnvNamesPresent: names, valuesOmitted: true };
}

async function cmdLaunch(cellKey) {
  const reg = CELL_REGISTRY[cellKey];
  if (!reg) {
    console.error(`unknown cell ${cellKey}; sealed registry: ${Object.keys(CELL_REGISTRY).join(' ')}`);
    process.exit(2);
  }
  const cellReg = { ...reg, cellKey };

  /* digest-verify the immutable driver bytes FIRST, then parse its sealed recipes */
  const pre = await preflightValidate(cellReg);
  if (pre.problems.length > 0) {
    console.error('PRELAUNCH_REFUSED — no intent row written, nothing launched (T-162-01)');
    for (const p of pre.problems) console.error(`  REFUSE ${p}`);
    process.exit(1);
  }
  let recipe;
  try {
    recipe = sealedRecipes()[reg.recipe];
  } catch (e) {
    console.error(`PRELAUNCH_REFUSED: ${e.message}`);
    process.exit(1);
  }
  if (!recipe) { console.error(`sealed recipe ${reg.recipe} missing from driver.mjs`); process.exit(2); }

  const runId = `${cellKey}-${new Date().toISOString().replace(/[:.]/g, '-')}-${process.pid}`;
  const rawDir = path.join(RAW_ROOT, `phase162-raw-${runId}`);
  fs.mkdirSync(rawDir, { recursive: true });

  /* exact expansion of the tracked ordinary glob — logged, never guessed */
  let globExpansion = null;
  if (reg.recipe === 'loadedFull') {
    const g = await run('git', ['ls-files', 'test/*.test.mjs']);
    globExpansion = { pattern: 'test/*.test.mjs', trackedFiles: g.stdout.split('\n').filter(Boolean).length };
  }

  /* intent row BEFORE spawn (P5 ordering) */
  appendRow(HUNT_LEDGER, {
    kind: 'hunt-intent', runId, cell: cellKey,
    recipe: reg.recipe, cycle: reg.cycle, slotClass: reg.slotClass,
    argv: recipe.argv.slice(), /* verbatim sealed argv, logged per run */
    watchdogMs: recipe.watchdogMs, attempt: 1,
    sourcePin: SOURCE_PIN, sealedCandidate: SEALED_CANDIDATE, sealTimeHead: SEAL_TIME_HEAD,
    treeHead: pre.treeHead, seamCleanVsPin: pre.seamClean,
    frozenDriverSha256: pre.frozen?.driverSha256 ?? null, frozenCaptureSha256: pre.frozen?.captureSha256 ?? null,
    launchModuleSha256: pre.liveLaunchDigest, auditModuleSha256AtLaunch: pre.liveAuditDigest,
    globExpansion,
    conditions: readTracePreloadConditions(),
    budget: {
      loadedUsedBefore: pre.loadedUsedBefore, isolatesUsedBefore: pre.isolatesUsedBefore,
      loadedCap: LOADED_CAP, isolatesCap: ISOLATE_CAP,
      countsToward: 'P6 sealed hunt budget (no reserves, no retries)',
    },
    rawDir, wall: new Date().toISOString(),
  });

  /* spawn: arg vector + explicit env, owned process group, full retention */
  const stdoutPath = path.join(rawDir, 'stdout.log');
  const stderrPath = path.join(rawDir, 'stderr.log');
  const out = fs.openSync(stdoutPath, 'w');
  const err = fs.openSync(stderrPath, 'w');
  const childEnv = {
    ...process.env,
    GSD162_TRACE: '1',
    GSD162_TRACE_JSONL: rawDir,
    NODE_OPTIONS: [process.env.NODE_OPTIONS, `--import ${CAPTURE_PATH}`].filter(Boolean).join(' '),
  };
  const startedMs = Date.now();
  const child = spawn('node', recipe.argv.slice(1), {
    cwd: REPO_ROOT, env: childEnv, stdio: ['ignore', out, err], detached: true,
  });
  let watchdogFired = false;
  const wd = setTimeout(async () => {
    watchdogFired = true;
    try { process.kill(-child.pid, 'SIGTERM'); } catch { try { child.kill('SIGTERM'); } catch { /* gone */ } }
    await delay(5000);
    if (child.exitCode === null && child.signalCode === null) {
      try { process.kill(-child.pid, 'SIGKILL'); } catch { try { child.kill('SIGKILL'); } catch { /* gone */ } }
    }
  }, recipe.watchdogMs);

  const exitInfo = await new Promise((resolve) => {
    child.once('exit', (code, signal) => resolve({ code, signal }));
  });
  clearTimeout(wd);
  const elapsedMs = Date.now() - startedMs;
  fs.closeSync(out); fs.closeSync(err);

  /* outcome row AFTER drain, BEFORE interpretation: raw facts only */
  const rawRefs = [];
  for (const f of fs.readdirSync(rawDir).sort()) {
    const full = path.join(rawDir, f);
    if (!fs.statSync(full).isFile()) continue;
    rawRefs.push({ path: full, sha256: fileDigest(full), bytes: fs.statSync(full).size });
  }
  appendRow(HUNT_LEDGER, {
    kind: 'hunt-outcome', runId, cell: cellKey,
    exitCode: exitInfo.code, signal: exitInfo.signal,
    watchdogFired, watchdogMs: recipe.watchdogMs, elapsedMs,
    stdoutBytes: rawRefs.find((r) => r.path === stdoutPath)?.bytes ?? null,
    stderrBytes: rawRefs.find((r) => r.path === stderrPath)?.bytes ?? null,
    rawRefs, drainedWall: new Date().toISOString(),
  });
  console.log(`RUN_DRAINED runId=${runId} exit=${exitInfo.code} signal=${exitInfo.signal ?? 'none'} watchdogFired=${watchdogFired} elapsedMs=${elapsedMs} rawRefs=${rawRefs.length} rawDir=${rawDir}`);
  console.log(`next: node ${path.basename(LAUNCH_PATH)} record after 'driver.mjs audit hunt --cell ${cellKey}' passes`);
  process.exit(0);
}

/* ------------------- manifest record rows (post-audit) ------------------- */

function cmdRecordCell(runId, auditVerdict) {
  const ledger = readLedger();
  const intent = ledger.find((r) => r.kind === 'hunt-intent' && r.runId === runId);
  const outcome = ledger.find((r) => r.kind === 'hunt-outcome' && r.runId === runId);
  if (!intent || !outcome) { console.error(`record-cell: no intent/outcome pair for runId=${runId}`); process.exit(1); }
  if (!auditVerdict || !/^[A-Z_]+$/.test(auditVerdict)) { console.error('record-cell: auditVerdict required (AUDIT_HUNT_OK|AUDIT_HUNT_FAILED)'); process.exit(1); }
  appendRow(MANIFEST, {
    kind: 'hunt-cell', runId, cell: intent.cell, cycle: intent.cycle, slotClass: intent.slotClass,
    argv: intent.argv, watchdogMs: intent.watchdogMs, attempt: 1,
    sourcePin: intent.sourcePin, treeHead: intent.treeHead,
    exitCode: outcome.exitCode, signal: outcome.signal, watchdogFired: outcome.watchdogFired, elapsedMs: outcome.elapsedMs,
    rawRefs: outcome.rawRefs, rawDir: intent.rawDir,
    auditVerdict, recordedWall: new Date().toISOString(),
    note: 'intent/outcome facts from hunt.jsonl; classification authority is audit.mjs (this row records the audit verdict verbatim)',
  });
  console.log(`MANIFEST_ROW_APPENDED kind=hunt-cell runId=${runId} auditVerdict=${auditVerdict}`);
  process.exit(0);
}

function cmdAttestHunt(note) {
  const ledgerText = fs.existsSync(HUNT_LEDGER) ? fs.readFileSync(HUNT_LEDGER, 'utf8') : '';
  const ledger = readLedger();
  const intents = ledger.filter((r) => r.kind === 'hunt-intent');
  const outcomes = ledger.filter((r) => r.kind === 'hunt-outcome');
  appendRow(MANIFEST, {
    kind: 'attestation', subject: 'hunt-complete', plan: '162-02',
    attestedAt: new Date().toISOString(),
    sourcePin: SOURCE_PIN,
    counts: {
      intents: intents.length, outcomes: outcomes.length,
      loaded: intents.filter((r) => r.slotClass === 'loaded').length,
      isolates: intents.filter((r) => r.slotClass === 'isolate').length,
    },
    huntLedgerSha256: ledgerText ? sha256(ledgerText) : null,
    diagnosisSha256: fs.existsSync(DIAGNOSIS) ? fileDigest(DIAGNOSIS) : null,
    note: note ?? null,
  });
  console.log('MANIFEST_ROW_APPENDED kind=attestation subject=hunt-complete');
  process.exit(0);
}

/* ------------------------------- dispatch ------------------------------- */

const [, , cmd, ...rest] = process.argv;
if (CELL_REGISTRY[cmd]) {
  cmdLaunch(cmd).catch((e) => { console.error(`launch failed: ${e.message}`); process.exit(1); });
} else if (cmd === 'record-cell') {
  cmdRecordCell(rest[0], rest[1]);
} else if (cmd === 'attest-hunt') {
  cmdAttestHunt(rest.join(' ') || null);
} else {
  console.error(`usage: launch.mjs <${Object.keys(CELL_REGISTRY).join('|')}> | record-cell <runId> <auditVerdict> | attest-hunt [note]`);
  process.exit(2);
}
