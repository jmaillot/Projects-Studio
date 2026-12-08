#!/usr/bin/env node
/* driver.mjs — Phase 165 D89-01 CI Restore Readiness diagnostics driver.
 *
 * Copy-and-reseal of the frozen Phase 158 D89 machinery (research A5: copy,
 * never import — importing the 158 module would drag its 158-scoped ledger
 * paths, anchor history and sealed v3.23 evidence paths Phase 165 must not
 * touch). Ledger primitives and header/path resolution follow the 164
 * driver. Zero product bytes are touched by this driver; every launch is a
 * fixed-argv sealed recipe; ad-hoc argv is refused (V5).
 *
 * SC3 / D89 ≠ WAL: this driver references no WAL ledger, no WAL evidence
 * path and no WAL proof slot. laneLedgers points at 165 paths ONLY.
 *
 * Fixed verb vocabulary (later tasks/plans add verbs):
 *   reseal-manifest | conditions | watch | audit capture | audit anchor
 *   (Task 2 adds: selftest classify|preload, controls, audit controls,
 *    audit contract; Task 3 adds: audit preflight, audit budget)
 */
import { execFile, spawn } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import console from 'node:console';

const DRIVER_PATH = fileURLToPath(import.meta.url);
const DIAG_DIR = path.dirname(DRIVER_PATH);
const PHASE_DIR = path.resolve(DIAG_DIR, '..');
const EVIDENCE_DIR = path.join(PHASE_DIR, 'evidence');
const RAW_DIR = path.join(EVIDENCE_DIR, 'raw');
const ATTEMPTS = path.join(EVIDENCE_DIR, 'd89-attempts.jsonl');
const QUALIFICATION = path.join(EVIDENCE_DIR, 'qualification.jsonl');
const EVIDENCE_MANIFEST = path.join(EVIDENCE_DIR, '165-EVIDENCE-MANIFEST.jsonl');
const CAPACITY = path.join(EVIDENCE_DIR, 'capacity.jsonl');
const MANIFEST_PATH = path.join(DIAG_DIR, 'manifest.json');
const PRELOAD_PATH = path.join(DIAG_DIR, 'd89-preload.mjs');
const REPO_ROOT = path.resolve(PHASE_DIR, '..', '..', '..');
const INSTANCE_TEST = 'test/restore-instance.test.mjs';
const ROUTES_TEST = 'test/restore-routes.test.mjs';
const BOUNDARY = 'D89-01';

/* ------------------------------------------------------------------ */
/* frozen identity, budgets and contracts (carried UNCHANGED from 158) */
/* ------------------------------------------------------------------ */

const ANCESTOR = '40d7655a'; // asReaderApi seam repair; must be an ancestor of the 165 anchor
const NODE_MIN_MAJOR = 24;
const POLL_DEADLINE_MS = 60000;
const SIBLING_DEADLINE_MS = 20000;
const D89_CASE_SUBSTR = '89-05 DR route phrase matrix';
const D89_PREDICATE = "restore_runs row (trigger 'instance') with snapshot_tag === 'pre_restore'";
const BUNDLE_MARKER = 'pollDb timeout \u2014 '; // em dash, exactly as the committed call site emits
const REOPEN_TRIGGER_D89 = 'the next discriminating bundle from either restore family reopens the record';
const MIN_TMP_FREE_BYTES = 2 * 1024 * 1024 * 1024;
const MIN_TMP_FREE_INODES = 100_000;

/* Predicate allowlist — carried at the sealed 158 single-predicate set in
 * this task; Task 2 documents and pins the three-element widening. */
const D89_PREDICATES = {
  pre_restore: D89_PREDICATE,
};

/* The ONLY launch recipes this driver will ever execute (fixed argv).
 * diagnostics/manifest.json must seal exactly these values and every audit
 * refuses drift in either direction. */
const FROZEN_RECIPES = {
  isolatedInstance: {
    id: 'D89-165-ISOLATED-INSTANCE',
    argv: ['node', '--test', `--test-name-pattern=${D89_CASE_SUBSTR}`, INSTANCE_TEST],
    watchdogMs: 600_000,
    env: {},
    requireNamedCase: true,
  },
  wholeRoutes: {
    id: 'D89-165-WHOLE-ROUTES',
    argv: ['node', '--test', ROUTES_TEST],
    watchdogMs: 600_000,
    env: {},
    requireNamedCase: false,
  },
  paired: {
    id: 'D89-165-PAIRED',
    argv: ['node', '--test', '--test-concurrency=2', '--test-timeout=120000',
      INSTANCE_TEST, ROUTES_TEST],
    watchdogMs: 600_000,
    env: {},
    requireNamedCase: false,
  },
  fullSuite: {
    id: 'D89-165-FULL-SUITE',
    argv: ['npm', 'test'],
    watchdogMs: 900_000, // historical red shape + later proof shape: full suite, concurrency 2
    env: {},
    requireNamedCase: false,
  },
};

/* Predeclared budget (P5/P6): sealed in the manifest BEFORE the first
 * campaign launch, never extended mid-plan. 18 capture rows = 6 CI watch
 * dispatches + 6 free build-job observations + 6 local hunt runs. The 20
 * proof slots are a SEPARATE budget untouched by diagnosis slots. */
const FROZEN_BUDGETS = {
  watchDispatches: 6,
  localHuntRuns: 6,
  captureRows: 18,
  proofSlots: 20,
  pgContrastRuns: 6,
};

/* Watch campaign slots (declared shapes only — the D-03 local hunt launches
 * nothing outside this list). */
const WATCH_SLOTS = [
  { id: 'D89W-01', recipe: 'fullSuite', shape: 'full-suite', venue: 'ci-dispatch' },
  { id: 'D89W-02', recipe: 'fullSuite', shape: 'full-suite', venue: 'ci-dispatch' },
  { id: 'D89W-03', recipe: 'fullSuite', shape: 'full-suite', venue: 'ci-dispatch' },
  { id: 'D89W-04', recipe: 'fullSuite', shape: 'full-suite', venue: 'ci-dispatch' },
  { id: 'D89W-05', recipe: 'fullSuite', shape: 'full-suite', venue: 'ci-dispatch' },
  { id: 'D89W-06', recipe: 'fullSuite', shape: 'full-suite', venue: 'ci-dispatch' },
];

const HUNT_SLOTS = [
  { id: 'D89H-01', recipe: 'fullSuite', shape: 'full-suite', venue: 'local', loadProfile: { name: 'ci-class-baseline', diskHeadroomBytes: 4294967296, concurrency: 'suite-default-2', pgAttached: false } },
  { id: 'D89H-02', recipe: 'fullSuite', shape: 'full-suite', venue: 'local', loadProfile: { name: 'ci-class-pg-attached', diskHeadroomBytes: 4294967296, concurrency: 'suite-default-2', pgAttached: true } },
  { id: 'D89H-03', recipe: 'fullSuite', shape: 'full-suite', venue: 'local', loadProfile: { name: 'disk-pressure-moderate', diskHeadroomBytes: 234881024, concurrency: 'suite-default-2', pgAttached: false } },
  { id: 'D89H-04', recipe: 'fullSuite', shape: 'full-suite', venue: 'local', loadProfile: { name: 'disk-pressure-pg-attached', diskHeadroomBytes: 234881024, concurrency: 'suite-default-2', pgAttached: true } },
  { id: 'D89H-05', recipe: 'fullSuite', shape: 'full-suite', venue: 'local', loadProfile: { name: 'raised-concurrency-4', diskHeadroomBytes: 4294967296, concurrency: '4-parallel-workers', pgAttached: false } },
  { id: 'D89H-06', recipe: 'fullSuite', shape: 'full-suite', venue: 'local', loadProfile: { name: 'ext4-scratch-fstype-control', diskHeadroomBytes: 4294967296, concurrency: 'suite-default-2', pgAttached: false, tmpdirOverride: 'ext4-backed scratch (fsType control vs local tmpfs — research Pitfall 5)' } },
];

const TRACERS = [
  { id: 'D89-TRACER-01', recipe: 'isolatedInstance', shape: 'isolated', venue: 'local', slotConsumed: false, basis: 'tracer-wiring-proof' },
];

/* Poll invariants (grep-gated; measured from actual code, never comments):
 * restore-instance vs restore-routes. Sealed pair "3/0" and "1/2". */
const POLL_INVARIANTS = {
  timeout60000: { instance: 3, routes: 0 },
  tick40: { instance: 1, routes: 2 },
};

/* Protected paths — Phase 165 must leave every byte of these untouched
 * unless a separately authorized fix lands. 158 list, carried unchanged
 * (the claim this phase makes is "zero product bytes changed"). */
const PROTECTED_PATHS = [
  'db-adapter.mjs',
  'server.js',
  'test/restore-instance.test.mjs',
  'test/restore-routes.test.mjs',
  'test/wal-visibility-trace.test.mjs',
  'test/group-mappings-api.test.mjs',
  'test/helpers/server.mjs',
  'test/backup-scheduler.test.mjs',
  'test/backup-routes.test.mjs',
  'package.json',
  'package-lock.json',
];

/* Ledger split (one rule, no ambiguity): qualification.jsonl holds
 * qualification-side rows only (fix-green, proof-slot, qualify verdicts);
 * d89-attempts.jsonl holds every other row kind. A row kind written to the
 * wrong file is a repudiation fault and fails audit capture. */
const LEDGER_KINDS = {
  [ATTEMPTS]: new Set([
    'intent', 'watch-intent', 'outcome-raw', 'watch-outcome-raw', 'watch-outcome',
    'hunt-outcome', 'reseal', 'import-ci', 'ci-build', 'budget-declaration',
    'allowlist-deviation', 'provisioning-change', 'ab-arm', 'ab-not-authorized',
    'contrast', 'contrast-deferred', 'contrast-skipped', 'retirement-evidence',
    'engine-scope-decision', 'budget-exhausted', 'allowlist-breach-required',
    'no-correction-authorized', 'gate-prerequisite', 'release-sequencing',
    'launch-refused',
  ]),
  [QUALIFICATION]: new Set(['fix-green', 'proof-slot', 'qualify-verdict']),
  [EVIDENCE_MANIFEST]: new Set(['seal']),
};

/* ------------------------------------------------------------------ */
/* small helpers                                                      */
/* ------------------------------------------------------------------ */

const sha256 = v => crypto.createHash('sha256').update(v).digest('hex');
const sha16 = v => sha256(String(v)).slice(0, 16);
const stableJson = v => {
  if (Array.isArray(v)) return `[${v.map(stableJson).join(',')}]`;
  if (v && typeof v === 'object') {
    return `{${Object.keys(v).sort().map(k => `${JSON.stringify(k)}:${stableJson(v[k])}`).join(',')}}`;
  }
  return JSON.stringify(v);
};

function fileDigest(p) {
  try {
    return sha256(fs.readFileSync(p));
  } catch {
    return null;
  }
}

function run(cmd, args, opts = {}) {
  return new Promise((resolve, reject) => {
    execFile(cmd, args, { cwd: REPO_ROOT, timeout: 30_000, ...opts }, (err, stdout, stderr) => {
      if (err && err.code === undefined) return reject(err);
      resolve({ code: err ? (typeof err.code === 'number' ? err.code : 1) : 0, stdout, stderr });
    });
  });
}

/* Spawn counter — `controls` must end with spawns=0. */
let SPAWNS_THIS_RUN = 0;
function spawnTracked(cmd, args, opts) {
  SPAWNS_THIS_RUN += 1;
  return spawn(cmd, args, opts);
}

/* Rows appended this run to CAMPAIGN ledgers (must stay 0 under `controls`). */
let CAMPAIGN_ROWS_THIS_RUN = 0;
function isCampaignLedger(file) {
  return file === ATTEMPTS || file === QUALIFICATION;
}

function appendRow(file, row) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.appendFileSync(file, `${JSON.stringify(row)}\n`);
  if (isCampaignLedger(file)) CAMPAIGN_ROWS_THIS_RUN += 1;
}

function assertKnownKind(file, kind) {
  const allowed = LEDGER_KINDS[file];
  if (!allowed) throw new Error(`unknown ledger ${file}`);
  if (!allowed.has(kind)) {
    throw new Error(`row kind ${JSON.stringify(kind)} is not allowlisted for ${path.basename(file)} (wrong-file writes are a repudiation fault)`);
  }
}

/* Redaction guard (T-165-02): no DATA_DIR tree listing, no DSN, no raw
 * 36-char id in any durable row. Applied before campaign-ledger writes. */
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
function assertRedacted(row) {
  const s = JSON.stringify(row);
  const raw = s.match(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/gi);
  if (raw) throw new Error('redaction violation: raw 36-char id present in a durable row');
  if (/postgres(?:ql)?:\/\/\S+:\S+@/.test(s)) throw new Error('redaction violation: DSN present in a durable row');
  return true;
}

function appendLedger(file, row) {
  assertKnownKind(file, row.kind);
  assertRedacted(row);
  appendRow(file, row);
}

function readJsonl(file) {
  if (!fs.existsSync(file)) return { rows: [], corruptLine: false };
  const rows = [];
  for (const line of fs.readFileSync(file, 'utf8').split('\n')) {
    if (!line.trim()) continue;
    try {
      rows.push(JSON.parse(line));
    } catch {
      return { rows, corruptLine: true }; // a corrupt line is fatal, never repaired
    }
  }
  return { rows, corruptLine: false };
}

/* Serial execution lock — one campaign at a time on this machine. */
const LANE_LOCK = path.join(EVIDENCE_DIR, '.lane-lock');
function acquireLaneLock() {
  fs.mkdirSync(EVIDENCE_DIR, { recursive: true });
  try {
    const fd = fs.openSync(LANE_LOCK, 'wx');
    fs.writeFileSync(fd, JSON.stringify({ pid: process.pid, at: new Date().toISOString() }));
    fs.closeSync(fd);
    return true;
  } catch {
    return false;
  }
}
function releaseLaneLock() {
  try { fs.unlinkSync(LANE_LOCK); } catch { /* not ours / already gone */ }
}

function utcNow() {
  return new Date().toISOString();
}

function fail(msg) {
  console.error(`FATAL: ${msg}`);
  process.exit(1);
}

/* fs-based HEAD read (spawn-free; used by ledger rows and by `controls`). */
function fsGitHead() {
  const gitDir = path.join(REPO_ROOT, '.git');
  try {
    const head = fs.readFileSync(path.join(gitDir, 'HEAD'), 'utf8').trim();
    if (head.startsWith('ref: ')) {
      const ref = head.slice(5);
      const p = path.join(gitDir, ref);
      if (fs.existsSync(p)) return fs.readFileSync(p, 'utf8').trim();
      const packed = fs.readFileSync(path.join(gitDir, 'packed-refs'), 'utf8')
        .split('\n').find(l => l.endsWith(` ${ref}`));
      return packed ? packed.split(' ')[0].trim() : null;
    }
    return head || null;
  } catch {
    return null;
  }
}

function sourceIdentity() {
  return {
    head: fsGitHead(),
    ancestor: ANCESTOR,
    /* never assumed here: anchor equivalence is attested only by audits
       (diff/identity seals), never by this field. */
    anchorEquivalence: 'unattested-here',
  };
}

/* ------------------------------------------------------------------ */
/* manifest: load + drift validation                                  */
/* ------------------------------------------------------------------ */

function loadManifest() {
  if (!fs.existsSync(MANIFEST_PATH)) return null;
  try {
    return JSON.parse(fs.readFileSync(MANIFEST_PATH, 'utf8'));
  } catch {
    return null;
  }
}

function requireManifest() {
  const m = loadManifest();
  if (!m) fail(`manifest missing or unparseable at ${MANIFEST_PATH}`);
  return m;
}

function recipesDeepEqual(a, b) {
  return stableJson(a) === stableJson(b);
}

function validateManifestAgainstFrozen(manifest) {
  const problems = [];
  if (!manifest) return ['manifest-missing-or-unparseable'];
  if (typeof manifest.anchorSha !== 'string' || !/^[0-9a-f]{40}$/.test(manifest.anchorSha)) problems.push('anchorSha-invalid');
  if (manifest.ancestorSha !== ANCESTOR) problems.push('ancestorSha-drift');
  if (manifest.nodeMinMajor !== NODE_MIN_MAJOR) problems.push('nodeMinMajor-drift');
  if (manifest.sealedByPlan !== '165-01') problems.push('sealedByPlan-drift');
  if (!recipesDeepEqual(manifest.recipes, FROZEN_RECIPES)) problems.push('recipes-drift-from-frozen');
  const slotIds = (manifest.watchSlots || []).map(s => s.id);
  if (stableJson(slotIds) !== stableJson(WATCH_SLOTS.map(s => s.id))) problems.push('watch-slots-drift');
  const huntIds = (manifest.huntSlots || []).map(s => s.id);
  if (stableJson(huntIds) !== stableJson(HUNT_SLOTS.map(s => s.id))) problems.push('hunt-slots-drift');
  const tracerIds = (manifest.tracers || []).map(s => s.id);
  if (stableJson(tracerIds) !== stableJson(TRACERS.map(s => s.id))) problems.push('tracer-slots-drift');
  const campaign = new Set([...slotIds, ...huntIds]);
  for (const t of tracerIds) if (campaign.has(t)) problems.push(`tracer-id-collides-with-campaign:${t}`);
  if (stableJson(manifest.budgets || {}) !== stableJson(FROZEN_BUDGETS)) problems.push('budgets-drift');
  if (manifest.reopenTriggerD89 !== REOPEN_TRIGGER_D89) problems.push('d89-reopen-trigger-drift');
  const driverSha = fileDigest(DRIVER_PATH);
  if (manifest.driverSha256 !== driverSha) problems.push(`driverSha256-mismatch:${manifest.driverSha256}!=${driverSha}`);
  return problems;
}

/* ------------------------------------------------------------------ */
/* slot reservation guards                                            */
/* ------------------------------------------------------------------ */

function guardSlotReservation({ rows, slotId, recipeHash, recipeArgv }) {
  const consumed = new Set();
  const intents = new Map();
  for (const row of rows) {
    if (row && row.slotId && (row.kind === 'watch-intent' || row.kind === 'hunt-intent' || row.kind === 'intent')) {
      consumed.add(row.slotId);
      intents.set(row.slotId, row);
    }
  }
  const prior = intents.get(slotId);
  if (prior && prior.recipeHash !== recipeHash) {
    return { ok: false, reason: `recipe drift for slot ${slotId} (reserved under ${prior.recipeHash}, now ${recipeHash}) — replaced evidence refused` };
  }
  if (consumed.has(slotId)) {
    return { ok: false, reason: `slot ${slotId} already consumed (campaign slots are one-shot; no repeats, no reruns)` };
  }
  if (typeof recipeArgv === 'string' && recipeArgv.includes('eval')) {
    return { ok: false, reason: 'ad-hoc argv rejected' };
  }
  return { ok: true, consumedCount: consumed.size };
}

function recordRefusal(slotId, reason, extra = {}) {
  appendLedger(ATTEMPTS, {
    kind: 'launch-refused', lane: 'd89', slotId, reason,
    at: utcNow(), sourceBefore: sourceIdentity(), ...extra,
  });
  console.error(`REFUSED ${slotId}: ${reason} (durable refusal recorded in ${path.basename(ATTEMPTS)})`);
}

/* Budget guard (P5/P6, Task 3): a campaign launch without a preceding
 * single budget-declaration row exits non-zero BEFORE spawning. Tracer
 * slots are exempt — they never eat the campaign budget. */
function requireBudgetDeclaration(rows, slotId) {
  const decls = rows.filter(r => r.kind === 'budget-declaration');
  if (decls.length !== 1) {
    fail(`slot ${slotId} refused: campaign launches require exactly one budget-declaration row (have ${decls.length}) — seal the budget first (P5/P6)`);
  }
}

/* ------------------------------------------------------------------ */
/* process launch (fixed argv/env, outer watchdog, raw retention)      */
/* ------------------------------------------------------------------ */

function baseEnv(extra = {}) {
  const env = {
    PATH: process.env.PATH,
    HOME: process.env.HOME,
    TMPDIR: process.env.TMPDIR || os.tmpdir(),
    LANG: process.env.LANG,
    TERM: process.env.TERM,
    CI: process.env.CI,
  };
  return Object.assign(env, extra);
}

function launchRecipe({ recipe, slotId, rawDir, extraEnv = {}, provenance }) {
  const stdoutPath = path.join(rawDir, 'stdout.tap');
  const stderrPath = path.join(rawDir, 'stderr.txt');
  fs.mkdirSync(rawDir, { recursive: true });
  const startedAtUtc = utcNow();
  const t0 = Date.now();
  return new Promise(resolve => {
    const [cmd, ...args] = recipe.argv;
    const child = spawnTracked(cmd, args, {
      cwd: REPO_ROOT,
      env: baseEnv({ ...recipe.env, ...extraEnv }),
      stdio: ['ignore', fs.openSync(stdoutPath, 'w'), fs.openSync(stderrPath, 'w')],
    });
    let watchdogFired = false;
    const watchdog = setTimeout(() => {
      watchdogFired = true;
      try { child.kill('SIGKILL'); } catch { /* already gone */ }
    }, recipe.watchdogMs);
    child.on('exit', (code, signal) => {
      clearTimeout(watchdog);
      resolve({
        slotId, provenance,
        startedAtUtc, endedAtUtc: utcNow(),
        durationMs: Date.now() - t0,
        exitCode: code, signal,
        watchdogFired,
        ownedPid: child.pid,
        stdoutPath, stderrPath,
      });
    });
    child.on('error', err => {
      clearTimeout(watchdog);
      resolve({
        slotId, provenance,
        startedAtUtc, endedAtUtc: utcNow(),
        durationMs: Date.now() - t0,
        exitCode: null, signal: null, spawnError: String(err && err.message),
        watchdogFired,
        ownedPid: null,
        stdoutPath, stderrPath,
      });
    });
  });
}

/* Teardown attestation: no owned processes linger. */
function attestNoLingering(ownedPid) {
  if (!ownedPid) return true;
  try {
    process.kill(ownedPid, 0);
    return false; // still alive
  } catch {
    return true; // ESRCH — gone
  }
}

/* ------------------------------------------------------------------ */
/* D-89: bundle parsing + carried classifier (verbatim 158 semantics)  */
/* ------------------------------------------------------------------ */

/* TAP or spec-reporter outcome for the named D-89 case (or a whole-suite
 * shape). Node ≥20 `node --test` emits the SPEC reporter for piped stdout;
 * TAP13 remains supported for explicit --test-reporter=tap. */
function parseTapForCase(stdout, { caseSubstr = null } = {}) {
  const lines = stdout.split('\n');
  let executed = 0;
  let pass = 0;
  let fail = 0;
  const failures = [];
  let namedSeen = false;
  let namedFailed = false;
  let specSummary = { tests: null, pass: null, fail: null };
  for (const line of lines) {
    const sm = line.match(/^\u2139 (tests|pass|fail) (\d+)$/);
    if (sm) {
      specSummary[sm[1]] = Number(sm[2]);
      continue;
    }
    const spec = line.match(/^[\u2714\u2716] (.+)$/);
    if (spec && spec[1].replace(/\s+/g, ' ').trim().replace(/:$/, '') !== 'failing tests') {
      executed += 1;
      const isFail = line.startsWith('\u2716');
      if (isFail) fail += 1;
      const name = spec[1].replace(/\s*\([\d.]+(?:ms|s)\)\s*$/, '').replace(/\s*#\s*(SKIP|TODO).*$/, '').trim();
      if (isFail) failures.push(name);
      if (caseSubstr && name.includes(caseSubstr)) {
        namedSeen = true;
        if (isFail) namedFailed = true;
      }
      continue;
    }
    const m = line.match(/^(not ok|ok) (\d+)(?:\/\d+)? (.+)$/);
    if (!m) continue;
    executed += 1;
    const isFail = m[1] === 'not ok';
    if (isFail) fail += 1; else pass += 1;
    const name = m[3].replace(/\s*#\s*(SKIP|TODO).*$/, '').trim();
    if (isFail) failures.push(name);
    if (caseSubstr && name.includes(caseSubstr)) {
      namedSeen = true;
      if (isFail) namedFailed = true;
    }
  }
  /* Spec-reporter tallies are authoritative when present (outcome lines in
     the failing detail block would otherwise double-count). */
  if (specSummary.tests !== null) {
    executed = specSummary.tests;
    pass = specSummary.pass ?? 0;
    fail = specSummary.fail ?? 0;
  }
  const skipCount = (stdout.match(/# SKIP/g) || []).length;
  return { executed, pass, fail, failures, namedSeen, namedFailed, skipCount };
}

/* Parse the pollDb timeout bundle from captured output. The payload is only
 * valid in the failure block of the NAMED D-89 case — a stray matching line
 * elsewhere is refused, never interpreted. */
function parseD89Bundle(stdout, { caseSubstr = D89_CASE_SUBSTR } = {}) {
  const tap = parseTapForCase(stdout, { caseSubstr });
  if (!tap.namedFailed) {
    return { ok: false, reason: 'named-case-not-failing', tap, strayMarker: stdout.includes(BUNDLE_MARKER) };
  }
  const lines = stdout.split('\n');
  const idx = lines.findIndex(l => l.includes(BUNDLE_MARKER));
  if (idx === -1) return { ok: false, reason: 'no-bundle-marker', tap };
  const rawLine = lines[idx];
  const payload = rawLine.slice(rawLine.indexOf(BUNDLE_MARKER) + BUNDLE_MARKER.length).trim();
  let bundle;
  try {
    bundle = JSON.parse(payload);
  } catch {
    return { ok: false, reason: 'payload-not-json', tap, rawLine };
  }
  return { ok: true, tap, rawLine, payload, bundle };
}

function legIsFull(leg) {
  if (!leg || typeof leg !== 'object') return false;
  if ('error' in leg) return false;
  if (!('row' in leg)) return false; // missing field — a PRESENT null row is fine
  return typeof leg.journal_mode === 'string'
    && leg.checkpoint !== null && typeof leg.checkpoint === 'object'
    && typeof leg.t === 'number' && Number.isFinite(leg.t);
}

/* Validate + grade a parsed bundle — classifyD89Capture semantics carried
 * VERBATIM from the frozen 158 driver (grading is never a new heuristic):
 * - grade 'full': every required field present, both legs complete (a
 *   present null `row` is a possible natural result, NOT a missing property);
 * - grade 'degraded': bundle arrived but any leg/field is incomplete (e.g.
 *   the historical `db.get is not a function` legs) — routing evidence with
 *   the gap explicit; can never pass the repaired-seam bar;
 * - topology 'sibling': reported deadline identifies the restore-routes
 *   sibling contract — route immediately with origin preserved; likewise
 *   can never pass the repaired-seam bar.
 * Provenance (natural|induced|imported-ci) is carried by the caller and is
 * never upgraded by this classifier. */
function classifyD89Capture({ bundle, provenance }) {
  const inv = reason => ({ grade: 'invalid', reason, provenance, repairedSeamPass: false });
  if (!bundle || typeof bundle !== 'object') return inv('bundle-not-an-object');
  for (const k of ['predicate', 'errors', 'writer', 'reader', 'dbPath', 'deadlineMs', 'ticks']) {
    if (!(k in bundle)) return inv(`missing-field:${k}`);
  }
  const seamEntry = Object.entries(D89_PREDICATES).find(([, p]) => bundle.predicate === p);
  if (!seamEntry) return inv('predicate-mismatch');
  const seamSite = seamEntry[0];
  if (!Array.isArray(bundle.errors)) return inv('errors-not-array');
  if (!Number.isInteger(bundle.deadlineMs)) return inv('deadline-not-integer');
  if (!Number.isInteger(bundle.ticks) || bundle.ticks <= 0) return inv('ticks-not-positive');
  if (typeof bundle.dbPath !== 'string' || !bundle.dbPath) return inv('dbPath-missing');
  if (!bundle.writer || !bundle.reader) return inv('missing-leg');

  const topology = bundle.deadlineMs === POLL_DEADLINE_MS ? 'instance-seam'
    : bundle.deadlineMs === SIBLING_DEADLINE_MS ? 'sibling' : 'unknown-deadline';

  const writerFull = legIsFull(bundle.writer);
  const readerFull = legIsFull(bundle.reader);
  if (topology === 'sibling') {
    return {
      grade: writerFull && readerFull ? 'sibling-full' : 'sibling-degraded',
      topology, provenance, repairedSeamPass: false, route: 'immediate-owner-routing',
    };
  }
  if (topology !== 'instance-seam') return inv(`unexpected-deadline:${bundle.deadlineMs}`);
  const full = writerFull && readerFull;
  return {
    grade: full ? 'full' : 'degraded',
    topology,
    provenance, // natural|induced|imported-ci — never rewritten here
    repairedSeamPass: full, // only a FULL instance-seam bundle can pass the repaired-seam bar
    seamSite,
    route: full ? 'owner-adjudication' : 'immediate-owner-routing-gap-explicit',
    legs: {
      writer: { rowPresent: 'row' in bundle.writer, rowNull: bundle.writer.row === null, full: writerFull },
      reader: { rowPresent: 'row' in bundle.reader, rowNull: bundle.reader.row === null, full: readerFull },
    },
  };
}

/* ------------------------------------------------------------------ */
/* VERB: reseal-manifest                                              */
/* ------------------------------------------------------------------ */

async function cmdResealManifest() {
  const manifest = requireManifest();
  const anchor = manifest.anchorSha;
  if (!/^[0-9a-f]{40}$/.test(anchor)) fail('manifest.anchorSha is not a 40-hex SHA — reseal refused');
  const verify = await run('git', ['rev-parse', '--verify', `${anchor}^{commit}`]);
  if (verify.code !== 0) fail(`anchor ${anchor} is not resolvable in this repository`);
  const ancestry = await run('git', ['merge-base', '--is-ancestor', ANCESTOR, anchor]);
  if (ancestry.code !== 0) fail(`ancestor ${ANCESTOR} is not an ancestor of the sealed anchor`);

  manifest.driverSha256 = fileDigest(DRIVER_PATH);
  manifest.protectedSourceIdentities = {};
  for (const rel of PROTECTED_PATHS) {
    const diff = await run('git', ['diff', anchor, '--', rel]);
    if (diff.code !== 0) fail(`git diff failed for protected path ${rel}`);
    /* Identity = sha256(git diff <anchorSha> -- <path>), NOT a file digest:
     * a byte-identical file yields e3b0c442… (the empty-diff hash). */
    manifest.protectedSourceIdentities[rel] = sha256(diff.stdout);
  }
  fs.writeFileSync(MANIFEST_PATH, `${JSON.stringify(manifest, null, 2)}\n`);
  appendLedger(ATTEMPTS, {
    kind: 'reseal', lane: 'd89', anchorSha: anchor,
    driverSha256: manifest.driverSha256,
    protectedPaths: PROTECTED_PATHS.length,
    wall: utcNow(),
    note: 'driverSha256 and protectedSourceIdentities recomputed from the on-disk driver and the sealed anchor (identities are sha256 of git diff, not file digests)',
  });
  console.log(`RESEAL_OK anchor=${anchor.slice(0, 12)} driverSha256=${manifest.driverSha256} protectedPaths=${PROTECTED_PATHS.length}`);
}

/* ------------------------------------------------------------------ */
/* VERB: conditions (capacity sample via capacity.mjs)                */
/* ------------------------------------------------------------------ */

async function cmdConditions(args) {
  const outIdx = args.indexOf('--out');
  const phaseIdx = args.indexOf('--phase');
  const out = outIdx !== -1 ? path.resolve(REPO_ROOT, args[outIdx + 1]) : CAPACITY;
  const phase = phaseIdx !== -1 ? args[phaseIdx + 1] : null;
  if (phase !== 'pre' && phase !== 'post') fail('usage: conditions --out <file> --phase pre|post');
  const { sample } = await import(pathToFileURL(path.join(DIAG_DIR, 'capacity.mjs')));
  const row = { lane: 'd89', phase, ...sample() };
  if (typeof row.fsType !== 'string' || typeof row.f_ffree !== 'number' || typeof row.bavail !== 'number') {
    fail('capacity sample incomplete (fsType/f_ffree/bavail required) — measurement refused, never asserted');
  }
  appendRow(out, row);
  console.log(`CONDITIONS_OK phase=${phase} fsType=${row.fsType} bavail=${row.bavail} f_ffree=${row.f_ffree} nproc=${row.nproc}`);
}

/* ------------------------------------------------------------------ */
/* VERB: watch (campaign slots one-shot; tracer idempotent)           */
/* ------------------------------------------------------------------ */

async function cmdWatch(args) {
  const slotIdx = args.indexOf('--slot');
  const slotId = slotIdx !== -1 ? args[slotIdx + 1] : null;
  if (!slotId) fail('usage: watch --slot <ID>');
  const manifest = requireManifest();
  const watchSpec = (manifest.watchSlots || []).find(s => s.id === slotId);
  const tracerSpec = (manifest.tracers || []).find(s => s.id === slotId);
  const spec = watchSpec || tracerSpec;
  if (!spec) {
    fail(`slot ${slotId} is not declared in the sealed manifest (watchSlots/tracers) — ad-hoc slots are refused`);
  }
  const isTracer = Boolean(tracerSpec);
  const { rows, corruptLine } = readJsonl(ATTEMPTS);
  if (corruptLine) fail('attempts ledger corrupt — refusing (a corrupt line is never repaired)');

  /* Idempotent tracer: an existing outcome row short-circuits without
   * appending anything, so task verifies can be re-run without duplicating
   * rows. Campaign slots stay one-shot and refuse a relaunch. */
  const priorOutcome = rows.find(r => r.kind === 'watch-outcome' && r.slotId === slotId);
  if (isTracer && priorOutcome) {
    console.log('SKIP_ALREADY_RAN');
    return;
  }
  const guard = guardSlotReservation({
    rows, slotId,
    recipeHash: sha256(stableJson(FROZEN_RECIPES[spec.recipe])),
    recipeArgv: (FROZEN_RECIPES[spec.recipe]?.argv || []).join(' '),
  });
  if (!guard.ok) {
    recordRefusal(slotId, guard.reason);
    process.exit(1);
  }
  if (!isTracer) requireBudgetDeclaration(rows, slotId);
  const drift = validateManifestAgainstFrozen(manifest);
  if (drift.length) {
    recordRefusal(slotId, `manifest drift: ${drift.join(', ')}`);
    process.exit(1);
  }
  const recipe = FROZEN_RECIPES[spec.recipe];
  if (!recipe) fail(`recipe ${spec.recipe} is not frozen`);

  if (!acquireLaneLock()) fail('another campaign holds the execution lock');
  try {
    const rawDir = path.join(RAW_DIR, slotId);
    if (fs.existsSync(rawDir)) fail(`raw dir ${rawDir} already exists (raw evidence is never overwritten)`);
    const startedAtUtc = utcNow();
    appendLedger(ATTEMPTS, {
      kind: 'watch-intent', lane: 'd89', slotId,
      shape: spec.shape, venue: spec.venue,
      recipeId: recipe.id, recipeHash: sha256(stableJson(recipe)),
      argv: recipe.argv,
      isTracer, basis: tracerSpec?.basis ?? null,
      sourceBefore: sourceIdentity(),
      provenance: 'natural-watch', startedAtUtc,
    });
    const exit = await launchRecipe({
      recipe, slotId, rawDir, provenance: 'natural-watch',
      extraEnv: {
        NODE_OPTIONS: `--import ${PRELOAD_PATH}`,
        GSD_165_TRACE: '1',
        GSD_165_TRACE_JSONL: path.join(rawDir, 'events-preload.jsonl'),
        GSD_165_SHAPE: spec.shape,
        GSD_165_SLOT: slotId,
      },
    });
    const stdout = fs.readFileSync(exit.stdoutPath, 'utf8');
    /* raw outcome recorded BEFORE any interpretation */
    appendLedger(ATTEMPTS, {
      kind: 'watch-outcome-raw', lane: 'd89', slotId,
      shape: spec.shape, venue: spec.venue,
      exitCode: exit.exitCode, signal: exit.signal, watchdogFired: exit.watchdogFired,
      durationMs: exit.durationMs, ownedPid: exit.ownedPid, lingering: !attestNoLingering(exit.ownedPid),
      rawRefs: {
        stdout: path.relative(REPO_ROOT, exit.stdoutPath),
        stderr: path.relative(REPO_ROOT, exit.stderrPath),
        stdoutSha256: fileDigest(exit.stdoutPath),
        stderrSha256: fileDigest(exit.stderrPath),
        preloadJsonl: path.relative(REPO_ROOT, path.join(rawDir, 'events-preload.jsonl')),
      },
      sourceAfter: sourceIdentity(),
      startedAtUtc: exit.startedAtUtc, endedAtUtc: exit.endedAtUtc,
    });
    const tap = parseTapForCase(stdout, { caseSubstr: D89_CASE_SUBSTR });
    const bundle = parseD89Bundle(stdout);
    const classification = bundle.ok
      ? classifyD89Capture({ bundle: bundle.bundle, provenance: 'natural' })
      : { grade: 'no-bundle', reason: bundle.reason };
    appendLedger(ATTEMPTS, {
      kind: 'watch-outcome', lane: 'd89', slotId,
      shape: spec.shape, venue: spec.venue,
      provenance: 'natural', stage: 'watch',
      tap: { executed: tap.executed, pass: tap.pass, fail: tap.fail, namedSeen: tap.namedSeen, namedFailed: tap.namedFailed },
      classification, credit: 'none',
      startedAtUtc: exit.startedAtUtc, endedAtUtc: exit.endedAtUtc,
    });
    console.log(`watch ${slotId}: exit=${exit.exitCode} named=${tap.namedSeen}/${tap.namedFailed} classification=${classification.grade}${classification.reason ? ` (${classification.reason})` : ''}`);
  } finally {
    releaseLaneLock();
  }
}

/* ------------------------------------------------------------------ */
/* VERB: audit capture (--require-join --require-classified)          */
/* ------------------------------------------------------------------ */

function cmdAuditCapture(args) {
  const requireJoin = args.includes('--require-join');
  const requireClassified = args.includes('--require-classified');
  const { rows, corruptLine } = readJsonl(ATTEMPTS);
  if (corruptLine) fail('attempts ledger corrupt');
  const cap = readJsonl(CAPACITY);
  if (cap.corruptLine) fail('capacity ledger corrupt');
  const outcomes = rows.filter(r => r.kind === 'watch-outcome' || r.kind === 'hunt-outcome');
  if (outcomes.length === 0) fail('audit capture: no watch-outcome/hunt-outcome rows exist');
  const problems = [];
  for (const row of outcomes) {
    if (requireClassified && (!row.classification || typeof row.classification !== 'object')) {
      problems.push(`unclassified:${row.slotId}`);
    }
    if (requireJoin) {
      const start = Date.parse(row.startedAtUtc ?? row.endedAtUtc);
      const end = Date.parse(row.endedAtUtc);
      if (!Number.isFinite(start) || !Number.isFinite(end)) problems.push(`unparseable-window:${row.slotId}`);
      else {
        const pre = cap.rows.find(c => c.phase === 'pre' && Date.parse(c.wall) <= start);
        const post = cap.rows.find(c => c.phase === 'post' && Date.parse(c.wall) >= end);
        if (!pre) problems.push(`no-pre-capacity-window:${row.slotId}`);
        if (!post) problems.push(`no-post-capacity-window:${row.slotId}`);
      }
    }
  }
  if (problems.length) {
    for (const p of problems) console.error(`AUDIT_CAPTURE_PROBLEM: ${p}`);
    process.exit(1);
  }
  console.log(`AUDIT_CAPTURE_OK outcomes=${outcomes.length} capacityRows=${cap.rows.length} requireJoin=${requireJoin} requireClassified=${requireClassified}`);
}

/* ------------------------------------------------------------------ */
/* VERB: audit anchor (protected paths vs the sealed anchor)          */
/* ------------------------------------------------------------------ */

async function cmdAuditAnchor() {
  const manifest = requireManifest();
  const anchor = manifest.anchorSha;
  const problems = [];
  for (const rel of PROTECTED_PATHS) {
    const st = await run('git', ['status', '--porcelain', '--', rel]);
    if (st.code !== 0) problems.push(`git-status-failed:${rel}`);
    else if (st.stdout.trim()) problems.push(`working-tree-dirty:${rel}`);
    const diff = await run('git', ['diff', anchor, '--', rel]);
    if (diff.code !== 0) problems.push(`diff-failed:${rel}`);
    else if (diff.stdout.trim()) problems.push(`anchor-diff-nonempty:${rel}`);
    const sealed = manifest.protectedSourceIdentities?.[rel];
    if (sealed === undefined) problems.push(`identity-missing:${rel}`);
    else if (sha256(diff.stdout) !== sealed) problems.push(`identity-seal-mismatch:${rel}`);
  }
  if (problems.length) {
    for (const p of problems) console.error(`AUDIT_ANCHOR_PROBLEM: ${p}`);
    process.exit(1);
  }
  console.log(`AUDIT_ANCHOR_OK anchor=${anchor.slice(0, 12)} paths=${PROTECTED_PATHS.length} drift=0`);
}

/* ------------------------------------------------------------------ */
/* fixed argv dispatch (V5: ad-hoc argv refused)                      */
/* ------------------------------------------------------------------ */

async function main() {
  const args = process.argv.slice(2);
  const cmd = args[0];
  if (cmd === 'reseal-manifest') return cmdResealManifest();
  if (cmd === 'conditions') return cmdConditions(args.slice(1));
  if (cmd === 'watch') return cmdWatch(args.slice(1));
  if (cmd === 'audit' && args[1] === 'capture') return cmdAuditCapture(args.slice(2));
  if (cmd === 'audit' && args[1] === 'anchor') return cmdAuditAnchor();
  console.error('usage: driver.mjs {reseal-manifest|conditions|watch|audit capture|audit anchor}');
  process.exit(2);
}

main().catch(err => { console.error(`FATAL: ${err?.stack ?? err}`); process.exit(1); });
