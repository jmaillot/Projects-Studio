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
 *    audit contract; Task 3 adds: audit preflight, audit budget;
 *    165-02 Task 1 adds: capture ci, audit ci, record;
 *    165-02 Task 2 adds: capture --proof;
 *    165-02 Task 3 adds: hunt, import-ci, qualify --stage red;
 *    165-03 adds: seal-diagnosis, audit diagnosis (+ --require-full-bundle),
 *    qualify --stage green)
 */
import { execFile, spawn } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import process from 'node:process';
import { DatabaseSync } from 'node:sqlite';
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
const DIAGNOSIS_PATH = path.join(PHASE_DIR, '165-DIAGNOSIS.md');
const GATED_PLANS = ['165-04'];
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

/* Predicate allowlist — WIDENED in Task 2 from the sealed 158 single
 * predicate to the three instance-seam poll sites measured at HEAD
 * (165-RESEARCH §Code Examples: test/restore-instance.test.mjs :671
 * pre_restore, :716 run_done, :757 run_failed — each with deadlineMs
 * 60000). 160-CONTRACTS §D89-01 D-12: a bundle from either restore family
 * at the instance seam is qualifying evidence, so all three 60000
 * predicates are accepted and the matched site is recorded on the
 * classification as `seamSite`. The 20000 sibling contract stays routed
 * immediately and can never pass the repaired-seam bar. */
const D89_PREDICATES = {
  pre_restore: D89_PREDICATE,
  run_done: "restore_runs row with status 'done'",
  run_failed: "restore_runs row with status 'failed'",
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

/* 165-06: the ONE owner-authorized out-of-budget re-capture slot. This is
 * a DISTINCT slot family, never a campaign slot: it must never be added to
 * WATCH_SLOTS (that would move the sealed budget), the sealed budgets stay
 * 6/6/18/20/6, and the re-capture lands as a `recapture-import` ledger row,
 * never a seventh `import-ci` / ci-dispatch `watch-outcome` row.
 *
 * Consumption contract (Task 3 writes the row): exactly ONE
 * `recapture-dispatch` marker per dispatch attempt —
 *   { slotId, dispatchRef, headSha, runId, event, resolution: 'resolved'|'unresolved', dispatchedAtUtc }
 * registered with `record --kind recapture-dispatch` immediately after
 * `gh workflow run` returns and BEFORE any download, import or
 * classification — so success, retention failure, import refusal and an
 * unresolvable run all leave the slot burned exactly once, and
 * `recaptureGuardProblems` refuses a second attempt on any of the three
 * consumption kinds (`recapture-dispatch`, `recapture-import`,
 * `recapture-retention-failure`). */
const RECAPTURE_SLOTS = [
  { id: 'D89R-01', recipe: 'fullSuite', shape: 'full-suite', venue: 'ci-dispatch' },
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
    'recapture-authorization', 'recapture-dispatch', 'recapture-import',
    'recapture-retention-failure',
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
  const recaptureIds = (manifest.recaptureSlots || []).map(s => s.id);
  if (stableJson(recaptureIds) !== stableJson(RECAPTURE_SLOTS.map(s => s.id))) problems.push('recapture-slots-drift');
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

export function legIsFull(leg) {
  if (!leg || typeof leg !== 'object') return false;
  if ('error' in leg) return false;
  if (!('row' in leg)) return false; // missing field — a PRESENT null row is fine
  // journal_mode: the live seam emits `pragma journal_mode').get()` which node:sqlite
  // returns as an OBJECT ({journal_mode:'wal'}) — proven by the 150-01 induced smoke
  // bundle and by all six committed D89H raw bundles (2026-12-08 falsification). The
  // frozen 158 check (typeof === 'string') never matched a live leg, grading every
  // complete live bundle 'degraded' — an instrument false negative, never a clean
  // negative. Accept BOTH shapes: the raw object, or a pre-unwrapped string. Any
  // other type (null, number, missing value object) stays incomplete.
  const jm = leg.journal_mode;
  const jmOk = typeof jm === 'string'
    || (jm !== null && typeof jm === 'object'
        && typeof jm.journal_mode === 'string' && jm.journal_mode.length > 0);
  return jmOk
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
export function classifyD89Capture({ bundle, provenance }) {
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
/* Task 2: classify fixtures, controls, selftests, contract audit      */
/* ------------------------------------------------------------------ */

/* Synthetic bundle builders — 158 shapes carried unchanged. */
function fullLeg() {
  return { row: { id: 'r1', snapshot_tag: 'pre_restore' }, checkpoint: { busy: 0, log: 19, checkpointed: 19 }, journal_mode: 'wal', t: 1700000000000 };
}
function syntheticD89Bundle(overrides = {}) {
  const base = {
    predicate: D89_PREDICATES.pre_restore,
    errors: [],
    writer: fullLeg(),
    reader: { row: { id: 'r1', snapshot_tag: null }, checkpoint: { busy: 0, log: 0, checkpointed: 0 }, journal_mode: 'wal', t: 1700000000500 },
    dbPath: '/tmp/projects-studio-dr-route-SYNTH/projects.db',
    deadlineMs: POLL_DEADLINE_MS,
    ticks: 1492,
  };
  return { ...base, ...overrides };
}
/* The archived run 47635835842 bundle, verbatim as pinned by
 * 165-RESEARCH §Evidence already in hand (ticks 1492, errors [], both
 * legs dead with `db.get is not a function` — the pre-shim defect
 * 40d7655a repaired). Grading this `full` is the fails-when. */
function archivedDegradedBundle() {
  const deadLeg = { row: null, error: { message: 'db.get is not a function', code: null } };
  return {
    predicate: D89_PREDICATES.pre_restore,
    errors: [],
    writer: deadLeg,
    reader: { row: null, error: { message: 'db.get is not a function', code: null } },
    dbPath: '/tmp/projects-studio-dr-route-88v1Sy/projects.db',
    deadlineMs: POLL_DEADLINE_MS,
    ticks: 1492,
  };
}

/* The seven pinned fixtures (Task 2 action). Each expectation is the ONE
 * class the plan pins; `pin` is asserted as stableJson equality on the
 * listed keys. */
/* ------------------------------------------------------------------ */
/* 165-06 Task 1: retention, re-derivation and re-capture guards.     */
/* Pure helpers — unit-testable without touching the repository.      */
/* ------------------------------------------------------------------ */

/* Extract the exact post-marker payload string from captured output — the
 * same slice parseD89Bundle grades, so digests pin the emitted bytes. */
export function extractBundlePayload(stdout) {
  const lines = String(stdout).split('\n');
  const idx = lines.findIndex(l => l.includes(BUNDLE_MARKER));
  if (idx === -1) return null;
  const rawLine = lines[idx];
  return rawLine.slice(rawLine.indexOf(BUNDLE_MARKER) + BUNDLE_MARKER.length).trim();
}

/* Persistence sanitization (T-165-32): dbPath is the ONLY field replaced.
 * Rationale: classifyD89Capture only requires dbPath to be a non-empty
 * string, assertRedacted already hard-fails on a 36-char id or a DSN anywhere
 * in the report, and a runner-local absolute path must not become durable
 * repository bytes — while byte faithfulness is carried by stdout.tap + the
 * emitted-payload digest, which the import re-derives from. Never drop or
 * reshape any leg, tick, deadline or error field. */
export function sanitizeBundleForPersistence(bundle) {
  return { ...bundle, dbPath: `sha256:${sha256(String(bundle.dbPath))}` };
}

/* Verify a retained capture: sha256(tapText) equals report.tapSha256,
 * sha256(extracted payload) equals report.bundleEmittedPayloadSha256, and the
 * re-derived classification deep-equals report.classification (stableJson
 * compare). Each failure mode is a DISTINCT problem; ok only when none fire. */
export function verifyRetainedCapture({ report, tapText }) {
  const problems = [];
  const text = typeof tapText === 'string' ? tapText : '';
  if (!text.trim()) problems.push('tap-empty');
  if (!report || report.tapSha256 == null || sha256(text) !== report.tapSha256) problems.push('tap-sha256-mismatch');
  const payload = text ? extractBundlePayload(text) : null;
  let classification = null;
  if (!payload) {
    problems.push('payload-not-found');
  } else {
    if (report.bundleEmittedPayloadSha256 == null || sha256(payload) !== report.bundleEmittedPayloadSha256) {
      problems.push('payload-sha256-mismatch');
    }
    try {
      classification = classifyD89Capture({ bundle: JSON.parse(payload), provenance: 'natural' });
    } catch {
      problems.push('payload-not-found');
    }
    if (classification && (!report.classification || stableJson(classification) !== stableJson(report.classification))) {
      problems.push('classification-drift');
    }
  }
  return problems.length ? { ok: false, problems, classification } : { ok: true, problems, classification };
}

/* Resolve a declared re-capture slot by id; null when not declared. */
export function recaptureSlotSpec(manifest, id) {
  return (manifest?.recaptureSlots || []).find(s => s.id === id) ?? null;
}

/* Re-capture consumption guard: the slot is CONSUMED on ANY of three
 * evidence kinds — a `recapture-dispatch` marker row, a `recapture-import`
 * row, or a `recapture-retention-failure` row. Only the `recapture-dispatch`
 * marker carrying the run in flight is excused by allowRunId (the import can
 * act on the run it was told to import); an import or retention-failure row
 * ALWAYS consumes — it is never excused, even for the same runId — and a
 * marker carrying a different runId consumes too. When allowRunId is null
 * (the strict runner-side direction) every evidence kind consumes. runId
 * values are compared as String(...) — one may arrive from --run argv, the
 * other from a JSON number. A later dispatch carries a different
 * GITHUB_RUN_ID, so allowRunId never authorises a second attempt. */
export function recaptureGuardProblems({ rows, slotId, allowRunId }) {
  const problems = [];
  const CONSUMPTION_KINDS = new Set(['recapture-dispatch', 'recapture-import', 'recapture-retention-failure']);
  const auths = rows.filter(r => r && r.kind === 'recapture-authorization' && r.slotId === slotId);
  if (auths.length === 0) problems.push('no-authorization');
  const allow = allowRunId == null ? null : String(allowRunId);
  for (const r of rows) {
    if (!r || !CONSUMPTION_KINDS.has(r.kind) || r.slotId !== slotId) continue;
    const rid = r.runId == null ? null : String(r.runId);
    const excused = r.kind === 'recapture-dispatch' && allow !== null && rid !== null && rid === allow;
    if (!excused) problems.push(`already-consumed:${r.kind}:${rid ?? 'null'}`);
  }
  return problems;
}

/* Credit predicate: the same grade + repairedSeamPass + ci-dispatch venue
 * conditions as every campaign row, extended to accept `recapture-import`. */
export function isCreditableRow(row) {
  if (!row) return false;
  if (row.kind !== 'watch-outcome' && row.kind !== 'import-ci' && row.kind !== 'hunt-outcome' && row.kind !== 'recapture-import') return false;
  if (row.venue !== 'ci-dispatch') return false;
  const c = row.classification;
  return Boolean(c && typeof c === 'object' && c.grade === 'full' && c.repairedSeamPass === true);
}

export function classifyFixtures() {
  return [
    {
      name: 'full post-shim bundle grades full / repairedSeamPass / instance-seam',
      bundle: syntheticD89Bundle(),
      expect: c => c.grade === 'full' && c.repairedSeamPass === true && c.topology === 'instance-seam' && c.seamSite === 'pre_restore',
    },
    {
      name: 'archived run 47635835842 bundle grades degraded, NEVER full',
      bundle: archivedDegradedBundle(),
      expect: c => c.grade === 'degraded' && c.repairedSeamPass === false,
    },
    {
      name: 'sibling deadline 20000 routes as sibling, repairedSeamPass false',
      bundle: syntheticD89Bundle({ deadlineMs: SIBLING_DEADLINE_MS }),
      expect: c => c.topology === 'sibling' && c.repairedSeamPass === false && String(c.grade).startsWith('sibling-'),
    },
    {
      name: 'present null row (field present) is a natural result -> still full',
      bundle: syntheticD89Bundle({
        writer: { row: null, checkpoint: { busy: 0, log: 0, checkpointed: 0 }, journal_mode: 'wal', t: 1 },
        reader: { row: null, checkpoint: { busy: 0, log: 0, checkpointed: 0 }, journal_mode: 'wal', t: 2 },
      }),
      expect: c => c.grade === 'full' && c.repairedSeamPass === true,
    },
    {
      name: 'predicate outside the allowlist grades invalid / predicate-mismatch',
      bundle: syntheticD89Bundle({ predicate: 'restore_runs row with some other predicate' }),
      expect: c => c.grade === 'invalid' && c.reason === 'predicate-mismatch',
    },
    {
      name: 'widened :716 run_done predicate grades full with seamSite run_done',
      bundle: syntheticD89Bundle({ predicate: D89_PREDICATES.run_done }),
      expect: c => c.grade === 'full' && c.repairedSeamPass === true && c.seamSite === 'run_done' && c.topology === 'instance-seam',
    },
    {
      name: 'widened :757 run_failed predicate grades full with seamSite run_failed',
      bundle: syntheticD89Bundle({ predicate: D89_PREDICATES.run_failed }),
      expect: c => c.grade === 'full' && c.repairedSeamPass === true && c.seamSite === 'run_failed' && c.topology === 'instance-seam',
    },
  ];
}

function runClassifySelftest() {
  const problems = [];
  const fixtures = classifyFixtures();
  for (const f of fixtures) {
    let c;
    try { c = classifyD89Capture({ bundle: f.bundle, provenance: 'natural' }); }
    catch (err) { problems.push(`${f.name}: threw ${err?.message}`); continue; }
    if (!f.expect(c)) problems.push(`${f.name}: graded ${JSON.stringify(c)}`);
  }
  return { problems, count: fixtures.length };
}

function cmdSelftestClassify() {
  const { problems, count } = runClassifySelftest();
  if (problems.length) {
    for (const p of problems) console.error(`SELFTEST_PROBLEM: ${p}`);
    process.exit(1);
  }
  console.log(`SELFTEST_OK classify fixtures=${count}`);
}

/* Negative controls — every fixture must FAIL the gate named for it.
 * Spawn-free and ledger-free by construction: no spawnTracked, no
 * appendLedger, no campaign row of any kind. */
function controlFixtures() {
  return [
    {
      name: 'empty-object', gate: 'must-grade-invalid',
      bundle: {},
      expect: c => c.grade === 'invalid',
    },
    {
      name: 'missing-field', gate: 'must-grade-invalid',
      bundle: { predicate: D89_PREDICATES.pre_restore, errors: [], writer: fullLeg(), deadlineMs: POLL_DEADLINE_MS, ticks: 3, dbPath: '/tmp/x.db' },
      expect: c => c.grade === 'invalid',
    },
    {
      name: 'sibling-deadline', gate: 'must-fail-repaired-seam-bar',
      bundle: syntheticD89Bundle({ deadlineMs: SIBLING_DEADLINE_MS }),
      expect: c => c.repairedSeamPass === false && c.topology === 'sibling',
    },
    {
      name: 'predicate-mismatch', gate: 'must-grade-invalid',
      bundle: syntheticD89Bundle({ predicate: 'not a sealed predicate' }),
      expect: c => c.grade === 'invalid' && c.reason === 'predicate-mismatch',
    },
    {
      name: 'present-null-row-with-incomplete-leg', gate: 'missing-row-field-must-never-grade-full',
      bundle: syntheticD89Bundle({
        writer: { row: null, checkpoint: { busy: 0, log: 0, checkpointed: 0 }, journal_mode: 'wal', t: 1 },
        reader: { checkpoint: { busy: 0, log: 0, checkpointed: 0 }, journal_mode: 'wal', t: 2 }, // `row` FIELD missing
      }),
      expect: c => c.grade === 'degraded' && c.repairedSeamPass === false,
    },
    {
      name: 'degraded-leg', gate: 'must-fail-repaired-seam-bar',
      bundle: syntheticD89Bundle({ writer: { row: null, error: { message: 'db.get is not a function', code: null }, t: 1 } }),
      expect: c => c.grade === 'degraded' && c.repairedSeamPass === false,
    },
  ];
}

function runControls() {
  const results = [];
  for (const f of controlFixtures()) {
    let c;
    try { c = classifyD89Capture({ bundle: f.bundle, provenance: 'natural' }); }
    catch (err) { results.push({ name: f.name, gate: f.gate, failed: false, detail: `threw: ${err?.message}` }); continue; }
    results.push({ name: f.name, gate: f.gate, failed: f.expect(c), detail: JSON.stringify(c) });
  }
  return results;
}

function cmdControls() {
  const results = runControls();
  const bad = results.filter(r => !r.failed);
  if (bad.length) {
    for (const b of bad) console.error(`CONTROL_PROBLEM: ${b.name} PASSED its gate ${b.gate} (must fail): ${b.detail}`);
    process.exit(1);
  }
  console.log(`CONTROLS_OK spawns=${SPAWNS_THIS_RUN} campaignRows=${CAMPAIGN_ROWS_THIS_RUN} negatives=${results.length}`);
}

function cmdAuditControls(args) {
  const requireAllNegativesFail = args.includes('--require-all-negatives-fail');
  const requireSpawnFree = args.includes('--require-spawn-free');
  const results = runControls();
  const problems = [];
  if (requireAllNegativesFail) {
    for (const r of results) if (!r.failed) problems.push(`control-passed-its-gate:${r.name}`);
  }
  if (requireSpawnFree && (SPAWNS_THIS_RUN !== 0 || CAMPAIGN_ROWS_THIS_RUN !== 0)) {
    problems.push(`not-spawn-free:spawns=${SPAWNS_THIS_RUN},campaignRows=${CAMPAIGN_ROWS_THIS_RUN}`);
  }
  if (problems.length) {
    for (const p of problems) console.error(`AUDIT_CONTROLS_PROBLEM: ${p}`);
    process.exit(1);
  }
  console.log(`AUDIT_CONTROLS_OK negatives=${results.length} spawns=${SPAWNS_THIS_RUN} campaignRows=${CAMPAIGN_ROWS_THIS_RUN}`);
}

/* child probe source for selftest preload — a .test.mjs-named file so the
 * preload roleOf() classifies it as `reader` and the statement tap arms.
 * The probe forces an execution-time throw (NOT NULL constraint at
 * stmt.run) on a restore_runs statement so the tap's record-then-rethrow
 * path is exercised, not just passthrough. */
function gateProbeSource() {
  return `import { DatabaseSync } from 'node:sqlite';
const db = new DatabaseSync(':memory:');
db.exec('create table restore_runs (id text not null)');
const stmt = db.prepare('insert into restore_runs (id) values (?)');
try {
  stmt.run(null);
  console.log('PROBE_NO_THROW');
  process.exit(1);
} catch (err) {
  console.log('PROBE_THROW_OK ' + String(err.message).slice(0, 60));
  process.exit(0);
}
`;
}

function cmdSelftestPreload() {
  const scratch = fs.mkdtempSync(path.join(os.tmpdir(), 'd89-selftest-preload-'));
  const probePath = path.join(scratch, 'gate-probe.test.mjs');
  fs.writeFileSync(probePath, gateProbeSource());
  const problems = [];
  const envBase = { PATH: process.env.PATH, HOME: process.env.HOME };

  const runProbe = extraEnv => new Promise(resolve => {
    execFile(process.execPath, ['--import', PRELOAD_PATH, probePath], {
      cwd: scratch, timeout: 30_000, env: { ...envBase, ...extraEnv },
    }, (err, stdout) => resolve({ code: err ? (typeof err.code === 'number' ? err.code : 1) : 0, stdout: String(stdout) }));
  });

  (async () => {
    try {
      /* Gate closed: each single missing var must leave the observer fully
         inert — probe passes (throw happens in the UNPATCHED stmt.run), and
         NO events file is created. */
      const out = path.join(scratch, 'events.jsonl');
      const combos = [
        { GSD_165_TRACE_JSONL: out, GSD_165_SHAPE: 'probe' },           // TRACE unset
        { GSD_165_TRACE: '1', GSD_165_SHAPE: 'probe' },                 // JSONL unset
        { GSD_165_TRACE: '1', GSD_165_TRACE_JSONL: out },               // SHAPE unset
      ];
      for (let i = 0; i < combos.length; i++) {
        const r = await runProbe(combos[i]);
        if (r.code !== 0 || !r.stdout.includes('PROBE_THROW_OK')) problems.push(`combo-${i}: probe did not complete cleanly (code=${r.code} out=${r.stdout.trim().slice(0, 80)})`);
        if (fs.existsSync(out)) problems.push(`combo-${i}: observer wrote events with gate closed (inertness violated)`);
      }

      /* Gate open: same throw, but now recorded then RETHROWN by the tap —
         the probe still sees the original error, and a db-error row lands
         in the events file with role=reader. */
      const r = await runProbe({
        GSD_165_TRACE: '1', GSD_165_TRACE_JSONL: out, GSD_165_SHAPE: 'probe', GSD_165_SLOT: 'SELFTEST',
      });
      if (r.code !== 0 || !r.stdout.includes('PROBE_THROW_OK')) {
        problems.push(`gate-open: probe failed or throw was swallowed (code=${r.code} out=${r.stdout.trim().slice(0, 80)})`);
      }
      const events = readJsonl(path.join(scratch, 'events.jsonl'));
      if (events.corruptLine) problems.push('events file corrupt');
      if (!events.rows.some(e => e.event === 'db-error' && e.role === 'reader')) {
        problems.push(`gate-open: no reader db-error row recorded (rows=${events.rows.length})`);
      }
      if (!events.rows.some(e => e.event === 'proc-boot')) problems.push('gate-open: no proc-boot row');
    } catch (err) {
      problems.push(`selftest crashed: ${err?.message}`);
    } finally {
      fs.rmSync(scratch, { recursive: true, force: true });
    }
    if (problems.length) {
      for (const p of problems) console.error(`SELFTEST_PRELOAD_PROBLEM: ${p}`);
      process.exit(1);
    }
    console.log('SELFTEST_OK preload gateClosed=3 observerThrow=rethrown');
  })();
}

/* Pure poll-contract counts (fs-only, actual code not comments). */
function countOccurrences(text, needle) {
  return text.split(needle).length - 1;
}
function contractCountsPure() {
  const instance = fs.readFileSync(path.join(REPO_ROOT, INSTANCE_TEST), 'utf8');
  const routes = fs.readFileSync(path.join(REPO_ROOT, ROUTES_TEST), 'utf8');
  return {
    timeout60000: { instance: countOccurrences(instance, 'timeoutMs: 60000'), routes: countOccurrences(routes, 'timeoutMs: 60000') },
    tick40: { instance: countOccurrences(instance, 'setTimeout(tick, 40)'), routes: countOccurrences(routes, 'setTimeout(tick, 40)') },
  };
}

/* Shared protected-identity check (git mode): working tree clean per path
 * and sha256(git diff <anchorSha> -- <path>) equals the sealed identity. */
async function protectedIdentityProblems() {
  const manifest = requireManifest();
  const anchor = manifest.anchorSha;
  const problems = [];
  for (const rel of PROTECTED_PATHS) {
    const st = await run('git', ['status', '--porcelain', '--', rel]);
    if (st.code !== 0) problems.push(`git-status-failed:${rel}`);
    else if (st.stdout.trim()) problems.push(`working-tree-dirty:${rel}`);
    const diff = await run('git', ['diff', anchor, '--', rel]);
    if (diff.code !== 0) problems.push(`diff-failed:${rel}`);
    const sealed = manifest.protectedSourceIdentities?.[rel];
    if (sealed === undefined) problems.push(`identity-missing:${rel}`);
    else if (diff.stdout.trim() && sha256(diff.stdout) !== sealed) problems.push(`identity-seal-mismatch:${rel}`);
    else if (!diff.stdout.trim() && sealed !== sha256('')) problems.push(`identity-empty-diff-mismatch:${rel}`);
  }
  return problems;
}

/* VERB: audit contract — POLL_INVARIANTS counts + git-mode identity seal. */
async function cmdAuditContract() {
  const problems = [];
  const counts = contractCountsPure();
  const c = counts.timeout60000, t = counts.tick40;
  if (c.instance !== POLL_INVARIANTS.timeout60000.instance || c.routes !== POLL_INVARIANTS.timeout60000.routes) {
    problems.push(`timeout60000 ${c.instance}/${c.routes} != sealed ${POLL_INVARIANTS.timeout60000.instance}/${POLL_INVARIANTS.timeout60000.routes}`);
  }
  if (t.instance !== POLL_INVARIANTS.tick40.instance || t.routes !== POLL_INVARIANTS.tick40.routes) {
    problems.push(`tick40 ${t.instance}/${t.routes} != sealed ${POLL_INVARIANTS.tick40.instance}/${POLL_INVARIANTS.tick40.routes}`);
  }
  problems.push(...await protectedIdentityProblems());
  console.log(`CONTRACT_OK timeout60000: instance=${c.instance} routes=${c.routes}`);
  console.log(`CONTRACT_OK tick40: instance=${t.instance} routes=${t.routes}`);
  if (problems.length) {
    for (const p of problems) console.error(`AUDIT_CONTRACT_PROBLEM: ${p}`);
    process.exit(1);
  }
  console.log(`AUDIT_CONTRACT_OK identityPaths=${PROTECTED_PATHS.length} drift=0`);
}

/* ------------------------------------------------------------------ */
/* VERB: audit preflight                                              */
/* ------------------------------------------------------------------ */

/* pragma wal_checkpoint round-trip: a real WAL db must checkpoint without
 * being blocked (busy=0). That is the mechanical "verified" signal. */
function walCheckpointRoundTrip() {
  const probe = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'd89-preflight-')), 'probe.db');
  try {
    const db = new DatabaseSync(probe);
    db.exec('pragma journal_mode = wal');
    db.exec('create table t (x)');
    db.exec('insert into t values (1)');
    const row = db.prepare('pragma wal_checkpoint(TRUNCATE)').get();
    const mode = db.prepare('pragma journal_mode').get();
    db.close();
    return row && row.busy === 0 && mode && String(mode.journal_mode).toLowerCase() === 'wal';
  } catch {
    return false;
  } finally {
    try { fs.rmSync(path.dirname(probe), { recursive: true, force: true }); } catch { /* best effort */ }
  }
}

async function cmdAuditPreflight() {
  const manifest = requireManifest();
  const problems = [];

  /* runtime */
  const nodeMajor = Number(process.versions.node.split('.')[0]);
  const nodeMin = manifest.nodeMinMajor ?? NODE_MIN_MAJOR;
  if (!(nodeMajor >= nodeMin)) problems.push(`node-major:${nodeMajor}<${nodeMin}`);
  try {
    const db = new DatabaseSync(':memory:');
    const v = db.prepare('select sqlite_version() v').get().v;
    db.close();
    if (!/\d+\.\d+\.\d+/.test(String(v))) problems.push(`sqlite-version-unavailable:${v}`);
  } catch (err) {
    problems.push(`sqlite-runtime-unavailable:${err?.message}`);
  }

  /* scratch capacity floors (measurement, never assertion) */
  try {
    const st = fs.statfsSync(os.tmpdir());
    const freeBytes = st.bavail * st.bsize;
    if (freeBytes <= MIN_TMP_FREE_BYTES) problems.push(`tmp-free:${freeBytes}<=${MIN_TMP_FREE_BYTES}`);
    if (st.ffree <= MIN_TMP_FREE_INODES) problems.push(`tmp-inodes:${st.ffree}<=${MIN_TMP_FREE_INODES}`);
  } catch {
    problems.push('tmp-statfs-failed');
  }

  /* WAL checkpoint round-trip */
  if (!walCheckpointRoundTrip()) problems.push('wal-checkpoint-roundtrip-not-verified');

  /* manifest drift vs frozen source-of-truth (both directions = one
   * stableJson deep-equality; drift in either file breaks it) */
  const drift = validateManifestAgainstFrozen(manifest);
  if (drift.length) problems.push(`manifest-drift:${drift.join(', ')}`);

  /* slot topology: ids+recipes match the frozen lists, id sets disjoint */
  const watchIds = (manifest.watchSlots || []).map(s => s.id);
  const huntIds = (manifest.huntSlots || []).map(s => s.id);
  const tracerIds = (manifest.tracers || []).map(s => s.id);
  const watchFrozen = WATCH_SLOTS.every(s => watchIds.includes(s.id) && (manifest.watchSlots.find(m => m.id === s.id)?.recipe) === s.recipe);
  const huntFrozen = HUNT_SLOTS.every(s => huntIds.includes(s.id) && (manifest.huntSlots.find(m => m.id === s.id)?.recipe) === s.recipe);
  if (!watchFrozen) problems.push('watch-slots-not-matching-frozen-id+recipe');
  if (!huntFrozen) problems.push('hunt-slots-not-matching-frozen-id+recipe');
  const allIds = [...watchIds, ...huntIds, ...tracerIds];
  if (new Set(allIds).size !== allIds.length) problems.push('slot-id-sets-not-disjoint');

  /* ledgers: no corrupt line, no duplicated slot id */
  const ledgerPaths = new Set([
    ATTEMPTS, QUALIFICATION, EVIDENCE_MANIFEST, CAPACITY,
    ...Object.values(manifest.laneLedgers || {}).map(p => path.resolve(REPO_ROOT, p)),
  ]);
  for (const file of ledgerPaths) {
    const { rows, corruptLine } = readJsonl(file);
    if (corruptLine) problems.push(`ledger-corrupt:${path.basename(file)}`);
    /* Duplicate LAUNCH reservations are fatal; a slot legitimately carries
     * intent + outcome rows for the same id (one-shot launch, rich chain). */
    const ids = rows.filter(r => r && r.slotId && (r.kind === 'watch-intent' || r.kind === 'hunt-intent' || r.kind === 'intent')).map(r => r.slotId);
    const dups = ids.filter((id, i) => ids.indexOf(id) !== i);
    if (dups.length) problems.push(`ledger-duplicate-slots:${path.basename(file)}:${[...new Set(dups)].join(',')}`);
  }

  if (problems.length) {
    for (const p of problems) console.error(`PREFLIGHT_PROBLEM: ${p}`);
    process.exit(1);
  }
  console.log(`PREFLIGHT_OK checkpoint=verified watchSlots=${watchIds.length} huntSlots=${huntIds.length}`);
}

/* ------------------------------------------------------------------ */
/* VERB: audit budget                                                 */
/* ------------------------------------------------------------------ */

async function cmdAuditBudget(args) {
  const requireDeclaration = args.includes('--require-declaration');
  const expect = {};
  for (const key of ['expect-capture-rows', 'expect-proof-slots', 'expect-watch-dispatches', 'expect-local-hunt', 'expect-pg-contrast']) {
    const i = args.indexOf(`--${key}`);
    if (i !== -1) expect[key] = Number(args[i + 1]);
  }
  const manifest = requireManifest();
  const { rows, corruptLine } = readJsonl(ATTEMPTS);
  if (corruptLine) fail('attempts ledger corrupt');
  const decls = rows.filter(r => r.kind === 'budget-declaration');
  if (requireDeclaration && decls.length !== 1) {
    fail(`budget: expected exactly one budget-declaration row, found ${decls.length} (budgets are declared once and never extended)`);
  }
  const decl = decls[0];
  const b = manifest.budgets || {};
  const pairs = [
    ['watchDispatches', 'expect-watch-dispatches'],
    ['localHuntRuns', 'expect-local-hunt'],
    ['captureRows', 'expect-capture-rows'],
    ['proofSlots', 'expect-proof-slots'],
    ['pgContrastRuns', 'expect-pg-contrast'],
  ];
  const problems = [];
  for (const [mk, ek] of pairs) {
    const sealed = b[mk];
    const declared = decl?.[mk];
    const argv = expect[ek];
    if (argv !== undefined && sealed !== argv) problems.push(`${mk}: sealed ${sealed} != argv expectation ${argv}`);
    if (decl && declared !== sealed) problems.push(`${mk}: declared ${declared} != sealed ${sealed}`);
    if (decl && typeof declared !== 'number') problems.push(`${mk}: declared value is not a number`);
  }
  /* never extended: any later row claiming a different budget is a breach —
     with exactly one declaration, only intents launching beyond the sealed
     numbers could extend; those are refused by requireBudgetDeclaration. */
  if (problems.length) {
    for (const p of problems) console.error(`AUDIT_BUDGET_PROBLEM: ${p}`);
    process.exit(1);
  }
  console.log(`AUDIT_BUDGET_OK watchDispatches=${b.watchDispatches} localHuntRuns=${b.localHuntRuns} captureRows=${b.captureRows} proofSlots=${b.proofSlots} pgContrastRuns=${b.pgContrastRuns}`);
}

/* ------------------------------------------------------------------ */
/* Task 1 (165-02): CI watch capture + audit ci + record              */
/* ------------------------------------------------------------------ */

const CI_DIR = path.join(EVIDENCE_DIR, 'ci');
const CI_YML = path.join(REPO_ROOT, '.github', 'workflows', 'ci.yml');
const PROOF_YML = path.join(REPO_ROOT, '.github', 'workflows', 'd89-proof.yml');

/* Full attest block — the D-07 / 160-CONTRACTS §D89-01 D-12 identity set:
 * bundle identity + restore-run coordinates + HEAD pin + runner identity.
 * head/candidateAnchor give the SHA pin; the GITHUB_* fields give run,
 * attempt, job, event, ref — so a CI observation always carries identity
 * and is never an anonymous red. */
function buildAttest() {
  return {
    head: fsGitHead(),
    candidateAnchor: (loadManifest() || {}).anchorSha ?? null,
    node: process.version,
    platform: `${process.platform}/${process.arch}`,
    runner: process.env.RUNNER_NAME ?? 'unknown-runner',
    runnerImage: process.env.ImageOS ? `${process.env.ImageOS}-${process.env.ImageVersion ?? '?'}` : 'unknown-image',
    githubRunId: process.env.GITHUB_RUN_ID ? Number(process.env.GITHUB_RUN_ID) : null,
    githubRunAttempt: process.env.GITHUB_RUN_ATTEMPT ? Number(process.env.GITHUB_RUN_ATTEMPT) : null,
    githubJob: process.env.GITHUB_JOB ?? null,
    githubEventName: process.env.GITHUB_EVENT_NAME ?? null,
    githubSha: process.env.GITHUB_SHA ?? null,
    githubRef: process.env.GITHUB_REF ?? null,
  };
}

function jsonlLineCount(file) {
  if (!fs.existsSync(file)) return 0;
  return fs.readFileSync(file, 'utf8').split('\n').filter(l => l.trim()).length;
}

/* Preflight for the CI capture: anchor (manifest drift both directions),
 * poll-contract counts, budget declaration — all BEFORE launching. */
async function ciCapturePreflightProblems() {
  const problems = [];
  const manifest = requireManifest();
  problems.push(...validateManifestAgainstFrozen(manifest).map(p => `manifest-drift:${p}`));
  const counts = contractCountsPure();
  if (counts.timeout60000.instance !== POLL_INVARIANTS.timeout60000.instance
    || counts.timeout60000.routes !== POLL_INVARIANTS.timeout60000.routes) problems.push('contract:timeout60000-drift');
  if (counts.tick40.instance !== POLL_INVARIANTS.tick40.instance
    || counts.tick40.routes !== POLL_INVARIANTS.tick40.routes) problems.push('contract:tick40-drift');
  const { rows, corruptLine } = readJsonl(ATTEMPTS);
  if (corruptLine) problems.push('attempts-ledger-corrupt');
  else {
    const decls = rows.filter(r => r.kind === 'budget-declaration');
    if (decls.length !== 1) problems.push(`budget-declaration:${decls.length}!=1`);
  }
  return problems;
}

/* VERB: capture ci — the CI half of the watch instrument. Runs INSIDE the
 * dispatch-only d89-diagnosis job on the real runner: preflight first,
 * then the slot's sealed fullSuite recipe with the preload observer
 * attached, raw-outcome-before-interpretation, classification, and a
 * redaction-asserted report + preload copy written into the run directory
 * for artifact upload (T-165-06: explicit path list upstream, never `.`). */
async function cmdCaptureCI(args) {
  const slotIdx = args.indexOf('--slot');
  const shapeIdx = args.indexOf('--shape');
  const outIdx = args.indexOf('--out');
  const slotId = slotIdx !== -1 ? args[slotIdx + 1] : null;
  const shape = shapeIdx !== -1 ? args[shapeIdx + 1] : null;
  const outPath = outIdx !== -1 ? path.resolve(REPO_ROOT, args[outIdx + 1]) : null;
  if (!slotId || !shape || !outPath) {
    console.error('usage: capture ci --slot <ID> --shape full-suite --out <report.json>');
    process.exit(2);
  }
  if (!process.env.CI) {
    console.error('FATAL: capture ci refuses outside a CI runner — the observation must happen where the divergence occurs, never simulated locally and presented as CI (D-03/D-04)');
    process.exit(2);
  }
  const manifest = requireManifest();
  /* 165-06: watchSlots first, then recaptureSlots — a re-capture slot must
   * NEVER be added to watchSlots (that would move the sealed budget). */
  let spec = (manifest.watchSlots || []).find(s => s.id === slotId);
  const isRecapture = !spec;
  if (!spec) spec = (manifest.recaptureSlots || []).find(s => s.id === slotId);
  if (!spec) fail(`slot ${slotId} is not declared in the sealed manifest (watchSlots / recaptureSlots) — ad-hoc slots are refused`);
  if (spec.shape !== shape) fail(`shape ${shape} does not match the sealed slot shape ${spec.shape}`);
  const problems = await ciCapturePreflightProblems();
  if (problems.length) {
    for (const p of problems) console.error(`CI_CAPTURE_PREFLIGHT_PROBLEM: ${p}`);
    process.exit(1);
  }
  const recipe = FROZEN_RECIPES[spec.recipe];
  if (!recipe) fail(`recipe ${spec.recipe} is not frozen`);
  const { rows, corruptLine } = readJsonl(ATTEMPTS);
  if (corruptLine) fail('attempts ledger corrupt');
  if (isRecapture) {
    /* 165-06: a re-capture slot must refuse a second dispatch on the runner
     * itself, not only at local import. allowRunId is the run currently
     * executing (GITHUB_RUN_ID) — a null allowRunId is the strict direction:
     * ANY dispatch evidence counts as consumption. The guard runs here, not
     * against a later-declared local runId const. */
    const rg = recaptureGuardProblems({ rows, slotId, allowRunId: process.env.GITHUB_RUN_ID ?? null });
    if (rg.length) {
      for (const p of rg) console.error(`RECAPTURE_GUARD_PROBLEM: ${p}`);
      console.error(`FATAL: re-capture slot ${slotId} refuses a second dispatch — the slot is already consumed`);
      process.exit(1);
    }
  }
  const guard = guardSlotReservation({
    rows, slotId,
    recipeHash: sha256(stableJson(recipe)),
    recipeArgv: recipe.argv.join(' '),
  });
  if (!guard.ok) {
    recordRefusal(slotId, guard.reason);
    process.exit(1);
  }

  const runId = process.env.GITHUB_RUN_ID ?? 'unknown-run';
  const runDir = path.join(CI_DIR, String(runId));
  fs.mkdirSync(runDir, { recursive: true });
  const capacityStartLine = jsonlLineCount(CAPACITY);
  const attest = buildAttest();

  if (!acquireLaneLock()) fail('another campaign holds the execution lock');
  let exit;
  let tap;
  let classification;
  let retainedBundle;
  let tapSha256Retained;
  let bundleEmittedPayloadSha256;
  try {
    const rawDir = path.join(RAW_DIR, slotId);
    if (fs.existsSync(rawDir)) fail(`raw dir ${rawDir} already exists (raw evidence is never overwritten)`);
    const startedAtUtc = utcNow();
    appendLedger(ATTEMPTS, {
      kind: 'watch-intent', lane: 'd89', slotId,
      shape: spec.shape, venue: spec.venue,
      recipeId: recipe.id, recipeHash: sha256(stableJson(recipe)),
      argv: recipe.argv,
      isTracer: false, basis: null,
      attest, sourceBefore: sourceIdentity(),
      provenance: 'natural-watch', startedAtUtc,
    });
    exit = await launchRecipe({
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
      shape: spec.shape, venue: spec.venue, attest,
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
    tap = parseTapForCase(stdout, { caseSubstr: D89_CASE_SUBSTR });
    const bundle = parseD89Bundle(stdout);
    classification = bundle.ok
      ? classifyD89Capture({ bundle: bundle.bundle, provenance: 'natural' })
      : { grade: 'no-bundle', reason: bundle.reason };
    appendLedger(ATTEMPTS, {
      kind: 'watch-outcome', lane: 'd89', slotId,
      shape: spec.shape, venue: spec.venue,
      provenance: 'natural', stage: 'watch', attest,
      tap: { executed: tap.executed, pass: tap.pass, fail: tap.fail, namedSeen: tap.namedSeen, namedFailed: tap.namedFailed },
      classification, credit: 'none',
      startedAtUtc: exit.startedAtUtc, endedAtUtc: exit.endedAtUtc,
    });
    /* 165-06 Gap-3 retention: digests pin the EMITTED bytes (payload + raw
     * TAP), computed BEFORE sanitization; the persisted bundle is the
     * sanitized copy (dbPath digested). A missing TAP is reported
     * (tapSha256: null + warn) rather than failing the capture — the
     * observation already happened and a missing file must be visible in the
     * artifact rather than lost. */
    const rawTapPath = path.join(rawDir, 'stdout.tap');
    const tapRetained = fs.existsSync(rawTapPath);
    tapSha256Retained = tapRetained ? fileDigest(rawTapPath) : null;
    if (!tapRetained) console.log('CI_CAPTURE_WARN tap-not-retained');
    const emittedPayload = extractBundlePayload(stdout);
    bundleEmittedPayloadSha256 = emittedPayload !== null ? sha256(emittedPayload) : null;
    retainedBundle = bundle.ok ? sanitizeBundleForPersistence(bundle.bundle) : null;
  } finally {
    releaseLaneLock();
  }

  const report = {
    lane: 'd89', verb: 'capture ci', slotId,
    shape: spec.shape, venue: spec.venue, recipeId: recipe.id,
    attest,
    exitCode: exit.exitCode, signal: exit.signal,
    watchdogFired: exit.watchdogFired, durationMs: exit.durationMs,
    tap: { executed: tap.executed, pass: tap.pass, fail: tap.fail, namedSeen: tap.namedSeen, namedFailed: tap.namedFailed, skipCount: tap.skipCount },
    classification,
    /* 165-06 Gap-3 retention: the grade is re-derivable from committed bytes */
    bundle: retainedBundle,
    bundleSynthetic: true,
    bundleEmittedPayloadSha256,
    tapSha256: tapSha256Retained,
    tapPath: tapSha256Retained !== null ? path.relative(REPO_ROOT, path.join(RAW_DIR, slotId, 'stdout.tap')) : null,
    capacityStartLine,
    capacityFile: '.planning/phases/165-d89-01-ci-restore-readiness/evidence/capacity.jsonl',
    provenance: 'imported-ci',
    startedAtUtc: exit.startedAtUtc, endedAtUtc: exit.endedAtUtc,
  };
  try { assertRedacted(report); } catch (err) {
    console.error(`FATAL: ci capture redaction violation: ${err.message}`);
    process.exit(1);
  }
  fs.writeFileSync(outPath, `${JSON.stringify(report, null, 2)}\n`);
  const preloadSrc = path.join(RAW_DIR, slotId, 'events-preload.jsonl');
  try { fs.copyFileSync(preloadSrc, path.join(path.dirname(outPath), 'events-preload.jsonl')); } catch { /* no events file — report carries the join */ }
  /* 165-06: copy the raw TAP beside report.json — the artifact must carry the
   * bytes the grade is derived from (same try/catch discipline as above). */
  try { fs.copyFileSync(path.join(RAW_DIR, slotId, 'stdout.tap'), path.join(path.dirname(outPath), 'stdout.tap')); } catch { /* missing TAP is reported via tapSha256: null + CI_CAPTURE_WARN */ }
  console.log(`CI_CAPTURE_OK slot=${slotId} exit=${exit.exitCode} named=${tap.namedSeen}/${tap.namedFailed} classification=${classification.grade}${classification.reason ? ` (${classification.reason})` : ''}`);
}

/* Isolate one top-level job block from a workflow YAML (2-space indent):
 * lines from `  <job>:` to the next 2-space-indented sibling key. */
function extractJobBlock(text, jobKey) {
  const lines = text.split('\n');
  const start = lines.findIndex(l => new RegExp(`^  ${jobKey}:`).test(l));
  if (start === -1) return null;
  let end = lines.length;
  for (let i = start + 1; i < lines.length; i++) {
    if (/^  [A-Za-z][A-Za-z0-9_-]*:/.test(lines[i])) { end = i; break; } // eslint-disable-line no-regex-spaces -- two-space YAML indent is the pattern being matched
  }
  return lines.slice(start, end).join('\n');
}

/* VERB: audit ci — mechanical repudiation guard (T-165-07): the ordinary
 * `build` job block must carry ZERO instrumentation, and the d89-diagnosis
 * job must stay event-gated on workflow_dispatch. Task 2 adds the proof
 * workflow inertness + observer-freedom flags (T-165-08). */
function cmdAuditCI(args) {
  const requireBuild = args.includes('--require-build-uninstrumented');
  const requireProofInert = args.includes('--require-proof-workflow-inert');
  const requireProofObserverFree = args.includes('--require-proof-observer-free');
  const problems = [];
  if (requireBuild) {
    const s = fs.readFileSync(CI_YML, 'utf8');
    const build = extractJobBlock(s, 'build');
    if (build === null) problems.push('build-job-block-not-found');
    else {
      for (const tok of ['NODE_OPTIONS', 'GSD_165_', 'd89-preload', 'diagnostics/driver.mjs']) {
        if (build.includes(tok)) problems.push(`build-block-instrumented:${tok}`);
      }
    }
    const d89 = extractJobBlock(s, 'd89-diagnosis');
    if (d89 === null) problems.push('d89-diagnosis-job-missing');
    else if (!/if:\s*github\.event_name == 'workflow_dispatch'/.test(d89)) problems.push('d89-diagnosis-not-dispatch-gated');
  }
  if (requireProofInert || requireProofObserverFree) {
    const s = fs.readFileSync(PROOF_YML, 'utf8');
    const lines = s.split('\n');
    const onIdx = lines.findIndex(l => /^on:\s*$/.test(l));
    if (onIdx === -1) problems.push('proof-on-block-missing');
    else {
      let end = lines.length;
      for (let i = onIdx + 1; i < lines.length; i++) {
        if (/^[A-Za-z]/.test(lines[i])) { end = i; break; }
      }
      const onBlock = lines.slice(onIdx, end).join('\n');
      if (!/^\s*workflow_dispatch:/m.test(onBlock)) problems.push('proof-workflow-dispatch-trigger-missing');
      for (const trig of ['pull_request', 'push:', 'schedule:', 'release:', 'watch_']) {
        if (onBlock.includes(trig)) problems.push(`proof-extra-trigger:${trig}`);
      }
    }
    if (requireProofObserverFree) {
      for (const tok of ['NODE_OPTIONS', 'GSD_165_', 'd89-preload']) {
        if (s.includes(tok)) problems.push(`proof-observer-token:${tok}`);
      }
    }
  }
  if (problems.length) {
    for (const p of problems) console.error(`AUDIT_CI_PROBLEM: ${p}`);
    process.exit(1);
  }
  console.log(`AUDIT_CI_OK buildUninstrumented=${requireBuild} proofInert=${requireProofInert} proofObserverFree=${requireProofObserverFree}`);
}

/* VERB: record — durable, redaction-asserted append of an externally
 * observed row (allowlist-deviation, ci-build, intent, budget-exhausted,
 * release-sequencing, …). The row kind must be allowlisted for the
 * attempts ledger; the payload is validated for redaction exactly like
 * driver-internal rows. */
function cmdRecord(args) {
  const kindIdx = args.indexOf('--kind');
  const fileIdx = args.indexOf('--file');
  const kind = kindIdx !== -1 ? args[kindIdx + 1] : null;
  const file = fileIdx !== -1 ? args[fileIdx + 1] : null;
  if (!kind || !file) {
    console.error('usage: record --kind <row-kind> --file <json>');
    process.exit(2);
  }
  let row;
  try { row = JSON.parse(fs.readFileSync(file, 'utf8')); } catch (err) {
    fail(`record: unreadable json (${err.message})`);
  }
  if (row.kind && row.kind !== kind) fail(`record: file kind ${row.kind} != --kind ${kind}`);
  row.kind = kind;
  row.lane = row.lane ?? 'd89';
  appendLedger(ATTEMPTS, row);
  console.log(`RECORD_OK kind=${kind}`);
}

/* VERB: capture --proof — one observer-free proof slot (D-08 analogue,
 * Task 2). Proof slots run on shipped bytes: no NODE_OPTIONS, no GSD_165_*
 * env, no preload — the driver enforces this rather than trusting YAML.
 * Requires preflight + contract + a sealed candidate record (fix-green with
 * candidateSha) BEFORE the first slot. A skip, a no-match or a partial
 * suite is recorded as its own class (named-case-absent) and never as a
 * clean negative (T-165-09). */
async function cmdCaptureProof(args) {
  if (process.env.GSD_165_TRACE) {
    console.error('FATAL: capture --proof refuses a preload/trace env — proof slots run on shipped bytes with NO observer attached (D-08)');
    process.exit(2);
  }
  const slotIdx = args.indexOf('--slot');
  const shapeIdx = args.indexOf('--shape');
  const outIdx = args.indexOf('--out');
  const slot = slotIdx !== -1 ? Number(args[slotIdx + 1]) : null;
  const shape = shapeIdx !== -1 ? args[shapeIdx + 1] : null;
  const outPath = outIdx !== -1 ? path.resolve(REPO_ROOT, args[outIdx + 1]) : null;
  if (!Number.isInteger(slot) || slot < 1 || slot > FROZEN_BUDGETS.proofSlots || !shape || !outPath) {
    console.error(`usage: capture --proof --slot <1..${FROZEN_BUDGETS.proofSlots}> --shape full-suite --out <report.json>`);
    process.exit(2);
  }
  const problems = await ciCapturePreflightProblems();
  const q = readJsonl(QUALIFICATION);
  if (q.corruptLine) problems.push('qualification-ledger-corrupt');
  const candidate = q.rows.find(r => r.kind === 'fix-green' && typeof r.candidateSha === 'string' && r.candidateSha);
  if (!candidate) problems.push('no-sealed-candidate-record (proof requires a fix-green candidateSha before the first slot)');
  if (problems.length) {
    for (const p of problems) console.error(`PROOF_PREFLIGHT_PROBLEM: ${p}`);
    process.exit(1);
  }
  if (q.rows.some(r => r.kind === 'proof-slot' && r.slot === slot)) {
    fail(`proof slot ${slot} already consumed (20/20 first-attempt; no retries, no red-slot replacement, P2)`);
  }
  const spec = { recipe: 'fullSuite', shape: 'full-suite' };
  if (spec.shape !== shape) fail(`shape ${shape} does not match the sealed proof shape ${spec.shape}`);
  const recipe = FROZEN_RECIPES[spec.recipe];
  const runDir = path.dirname(outPath);
  fs.mkdirSync(runDir, { recursive: true });

  if (!acquireLaneLock()) fail('another campaign holds the execution lock');
  let exit;
  let tap;
  try {
    const rawDir = path.join(RAW_DIR, `proof-${slot}`);
    if (fs.existsSync(rawDir)) fail(`raw dir ${rawDir} already exists (raw evidence is never overwritten)`);
    /* observer-free launch: baseEnv only — no NODE_OPTIONS, no GSD_165_* */
    exit = await launchRecipe({ recipe, slotId: `proof-${slot}`, rawDir, provenance: 'proof', extraEnv: {} });
    const stdout = fs.readFileSync(exit.stdoutPath, 'utf8');
    tap = parseTapForCase(stdout, { caseSubstr: D89_CASE_SUBSTR });
    const row = {
      kind: 'proof-slot', lane: 'd89', slot,
      shape: spec.shape, venue: 'ci-dispatch',
      candidateSha: candidate.candidateSha,
      exitCode: exit.exitCode, signal: exit.signal,
      executed: tap.executed, pass: tap.pass, fail: tap.fail,
      named: tap.namedSeen,
      runId: process.env.GITHUB_RUN_ID ? Number(process.env.GITHUB_RUN_ID) : null,
      attempt: process.env.GITHUB_RUN_ATTEMPT ? Number(process.env.GITHUB_RUN_ATTEMPT) : null,
      headSha: process.env.GITHUB_SHA ?? fsGitHead(),
      capacityStartLine: jsonlLineCount(CAPACITY),
      rawRefs: {
        stdout: path.relative(REPO_ROOT, exit.stdoutPath),
        stdoutSha256: fileDigest(exit.stdoutPath),
        stderr: path.relative(REPO_ROOT, exit.stderrPath),
        stderrSha256: fileDigest(exit.stderrPath),
      },
      startedAtUtc: exit.startedAtUtc, endedAtUtc: exit.endedAtUtc,
    };
    if (!tap.namedSeen) row.class = 'named-case-absent'; // a skip / no-match is its own class, never a clean negative
    appendLedger(QUALIFICATION, row);
    try { fs.copyFileSync(exit.stdoutPath, path.join(runDir, 'stdout.tap')); } catch { /* report carries the join */ }
  } finally {
    releaseLaneLock();
  }
  const report = {
    lane: 'd89', verb: 'capture --proof', slot,
    shape: spec.shape, venue: 'ci-dispatch',
    candidateSha: candidate.candidateSha,
    exitCode: exit.exitCode, executed: tap.executed, pass: tap.pass, fail: tap.fail,
    named: tap.namedSeen,
    class: tap.namedSeen ? 'proof-slot' : 'named-case-absent',
    runId: process.env.GITHUB_RUN_ID ? Number(process.env.GITHUB_RUN_ID) : null,
    attempt: process.env.GITHUB_RUN_ATTEMPT ? Number(process.env.GITHUB_RUN_ATTEMPT) : null,
    headSha: process.env.GITHUB_SHA ?? fsGitHead(),
    provenance: 'proof',
    startedAtUtc: exit.startedAtUtc, endedAtUtc: exit.endedAtUtc,
  };
  try { assertRedacted(report); } catch (err) {
    console.error(`FATAL: proof capture redaction violation: ${err.message}`);
    process.exit(1);
  }
  fs.writeFileSync(outPath, `${JSON.stringify(report, null, 2)}\n`);
  if (!tap.namedSeen) {
    console.error(`PROOF_SLOT_INVALID slot=${slot} class=named-case-absent — the named D-89 case did not execute; this slot is its own class and is never a clean negative`);
    process.exit(1);
  }
  console.log(`PROOF_SLOT_OK slot=${slot} exit=${exit.exitCode} executed=${tap.executed} fail=${tap.fail} named=true`);
}

/* ------------------------------------------------------------------ */
/* Task 3 (165-02): campaign verbs — hunt, import-ci, qualify          */
/* ------------------------------------------------------------------ */

async function capacitySample(phase, tmpdirOverride = null) {
  const { sample } = await import(pathToFileURL(path.join(DIAG_DIR, 'capacity.mjs')));
  const prev = process.env.TMPDIR;
  if (tmpdirOverride) process.env.TMPDIR = tmpdirOverride;
  try {
    const row = { lane: 'd89', phase, ...sample() };
    if (typeof row.fsType !== 'string' || typeof row.f_ffree !== 'number' || typeof row.bavail !== 'number') {
      fail('capacity sample incomplete (fsType/f_ffree/bavail required) — measurement refused, never asserted');
    }
    return row;
  } finally {
    if (tmpdirOverride) {
      if (prev === undefined) delete process.env.TMPDIR;
      else process.env.TMPDIR = prev;
    }
  }
}

const availableBytes = cap => (cap.bavail ?? 0) * (cap.bsize ?? 4096);

/* Docker PG attach (D-01): container from an ALREADY-PRESENT
 * postgres:16-alpine image (zero installs), random host port, trust auth
 * bound to localhost. The DSN exists ONLY in the child env (never echoed,
 * never written to a file); teardown is the caller's finally. */
async function attachPg(slotId) {
  const name = `d89-hunt-${slotId.toLowerCase()}-${process.pid}`;
  const up = await run('docker', ['run', '-d', '--rm', '--name', name,
    '-e', 'POSTGRES_HOST_AUTH_METHOD=trust',
    '-p', '127.0.0.1::5432', 'postgres:16-alpine'], { timeout: 60_000 });
  if (up.code !== 0) fail(`pg attach failed (DSN never emitted): ${up.stderr.split('\n')[0] ?? 'unknown'}`);
  let dsn = null;
  for (let i = 0; i < 30 && !dsn; i++) {
    const ready = await run('docker', ['exec', name, 'pg_isready', '-U', 'postgres']);
    if (ready.code === 0) {
      const port = await run('docker', ['port', name, '5432/tcp']);
      const m = port.stdout.trim().match(/127\.0\.0\.1:(\d+)/);
      if (m) dsn = `postgres://postgres@127.0.0.1:${m[1]}/postgres`;
    }
    if (!dsn) await new Promise(r => setTimeout(r, 1000));
  }
  if (!dsn) {
    await run('docker', ['rm', '-f', name]);
    fail('pg container never became ready — hunt slot refused (no DSN emitted)');
  }
  return { name, dsn };
}

/* VERB: hunt — one local hunt slot (D-03/D-06), one-shot. Explores the
 * declared CI-class load profile LOCALLY with the preload observer
 * attached (diagnosis-side capture, not proof). Every row is stamped
 * venue 'local' — a local red can shape the diagnosis but can never
 * satisfy SC1 or the red gate. */
async function cmdHunt(args) {
  const slotIdx = args.indexOf('--slot');
  const slotId = slotIdx !== -1 ? args[slotIdx + 1] : null;
  if (!slotId) fail('usage: hunt --slot <D89H-0N>');
  const manifest = requireManifest();
  const spec = (manifest.huntSlots || []).find(s => s.id === slotId);
  if (!spec) fail(`slot ${slotId} is not declared in the sealed manifest (huntSlots) — ad-hoc slots are refused`);
  const { rows, corruptLine } = readJsonl(ATTEMPTS);
  if (corruptLine) fail('attempts ledger corrupt — refusing (a corrupt line is never repaired)');
  requireBudgetDeclaration(rows, slotId);
  if (rows.some(r => (r.kind === 'hunt-outcome' || r.kind === 'watch-intent') && r.slotId === slotId && r.role === 'hunt')) {
    fail(`hunt slot ${slotId} already has an intent/outcome row — one-shot, no retries`);
  }
  const drift = validateManifestAgainstFrozen(manifest);
  if (drift.length) fail(`manifest drift: ${drift.join(', ')}`);
  const recipe = FROZEN_RECIPES[spec.recipe];
  if (!recipe) fail(`recipe ${spec.recipe} is not frozen`);
  const lp = spec.loadProfile;
  if (!lp || typeof lp !== 'object') fail(`hunt slot ${slotId} has no declared loadProfile`);

  /* Concurrency materialization is honest, never faked: the frozen recipe
   * pins the suite default (`--test-concurrency=2` is baked into the test
   * script, whose identity is sealed). A raised-concurrency profile is
   * DECLARED and recorded as not materializable without breaking the
   * sealed argv — the slot still runs and samples the other dimensions. */
  const concurrencyMaterialized = lp.concurrency === 'suite-default-2';

  const scratch = fs.mkdtempSync(path.join(path.dirname(RAW_DIR), `hunt-scratch-${slotId}-`));
  let pg = null;
  if (!acquireLaneLock()) fail('another campaign holds the execution lock');
  try {
    const pre = await capacitySample('pre', scratch);
    appendRow(CAPACITY, pre);
    if (availableBytes(pre) < lp.diskHeadroomBytes) {
      recordRefusal(slotId, `disk headroom below declared (${availableBytes(pre)} < ${lp.diskHeadroomBytes})`);
      process.exit(1);
    }
    if (lp.pgAttached) pg = await attachPg(slotId);
    const rawDir = path.join(RAW_DIR, slotId);
    if (fs.existsSync(rawDir)) fail(`raw dir ${rawDir} already exists (raw evidence is never overwritten)`);
    const startedAtUtc = utcNow();
    appendLedger(ATTEMPTS, {
      kind: 'watch-intent', lane: 'd89', slotId, role: 'hunt',
      shape: spec.shape, venue: 'local',
      recipeId: recipe.id, recipeHash: sha256(stableJson(recipe)),
      argv: recipe.argv, loadProfile: lp,
      concurrencyMaterialized, pgAttached: Boolean(pg), dsnRedacted: true,
      sourceBefore: sourceIdentity(),
      provenance: 'local-hunt', startedAtUtc,
    });
    const extraEnv = { TMPDIR: scratch };
    if (pg) extraEnv.D89_PG_URL = pg.dsn; // child env ONLY
    const exit = await launchRecipe({ recipe, slotId, rawDir, provenance: 'local-hunt', extraEnv });
    const stdout = fs.readFileSync(exit.stdoutPath, 'utf8');
    /* raw outcome recorded BEFORE any interpretation */
    appendLedger(ATTEMPTS, {
      kind: 'watch-outcome-raw', lane: 'd89', slotId, role: 'hunt',
      shape: spec.shape, venue: 'local',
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
    const post = await capacitySample('post', scratch);
    appendRow(CAPACITY, post);
    const row = {
      kind: 'hunt-outcome', lane: 'd89', slotId, role: 'hunt',
      shape: spec.shape, venue: 'local',
      loadProfile: lp, concurrencyMaterialized,
      pgAttached: Boolean(pg), dsnRedacted: true,
      exitCode: exit.exitCode,
      tap: { executed: tap.executed, pass: tap.pass, fail: tap.fail, namedSeen: tap.namedSeen, namedFailed: tap.namedFailed },
      named: tap.namedSeen,
      classification, credit: 'none',
      capacityRefs: {
        preWall: pre.wall, postWall: post.wall,
        preFsType: pre.fsType, postFsType: post.fsType,
        preAvailableBytes: availableBytes(pre), postAvailableBytes: availableBytes(post),
        scratchSha16: sha16(scratch),
      },
      startedAtUtc: exit.startedAtUtc, endedAtUtc: exit.endedAtUtc,
    };
    try { assertRedacted(row); } catch (err) { fail(`hunt row redaction violation: ${err.message}`); }
    appendLedger(ATTEMPTS, row);
    console.log(`hunt ${slotId}: exit=${exit.exitCode} named=${tap.namedSeen}/${tap.namedFailed} classification=${classification.grade}${classification.reason ? ` (${classification.reason})` : ''}`);
    if (tap.namedFailed > 0) console.log(`HUNT_RED_LOCAL slot=${slotId} — informative only: qualify --require-venue ci-dispatch refuses local credit (T-165-22)`);
  } finally {
    releaseLaneLock();
    if (pg) await run('docker', ['rm', '-f', pg.name]);
    try { fs.rmSync(scratch, { recursive: true, force: true }); } catch { /* teardown best-effort */ }
  }
}

/* VERB: import-ci — import one CI dispatch's artifacts into the durable
 * evidence ledgers. Not optional, not a no-op: refuses a run directory
 * with no capacity artifact (an unwindowed CI observation is not a
 * capture). Appends: the run's capacity rows (venue-stamped, runId and
 * artifact sha256 attached, runner wall clock preserved so the join
 * brackets the bundle), one import-ci row, and the local raw +
 * classified watch-outcome rows reconstructed from the report. */
function cmdImportCI(args) {
  const recapture = args.includes('--recapture');
  const runIdx = args.indexOf('--run');
  const dirIdx = args.indexOf('--dir');
  const runIdRaw = runIdx !== -1 ? args[runIdx + 1] : null;
  const dirRaw = dirIdx !== -1 ? args[dirIdx + 1] : null;
  if (!runIdRaw || !dirRaw) fail('usage: import-ci --run <RUN-ID> --dir <evidence/ci/RUN-ID>');
  const runId = Number(runIdRaw);
  if (!Number.isInteger(runId) || runId <= 0) fail(`run id must be numeric: ${runIdRaw}`);
  const dir = path.resolve(REPO_ROOT, dirRaw);
  const reportPath = path.join(dir, 'report.json');
  const capArtifact = path.join(dir, 'capacity.jsonl');
  const preloadArtifact = path.join(dir, 'events-preload.jsonl');
  const logArtifact = path.join(dir, 'driver-stdout.log');
  if (!fs.existsSync(reportPath)) fail(`no report.json in ${dir} — nothing to import`);
  if (!fs.existsSync(capArtifact)) fail(`run dir ${dir} has NO capacity artifact — import refused (an unwindowed CI observation is not a capture)`);
  const report = JSON.parse(fs.readFileSync(reportPath, 'utf8'));
  if (!report.slotId) fail('report has no slotId — refusing');
  if (report.venue !== 'ci-dispatch') fail(`report venue ${report.venue} is not ci-dispatch — refusing`);
  if (recapture && !RECAPTURE_SLOTS.some(s => s.id === report.slotId)) {
    fail(`slot ${report.slotId} is not a declared re-capture slot (RECAPTURE_SLOTS) — refusing`);
  }
  const { rows, corruptLine } = readJsonl(ATTEMPTS);
  if (corruptLine) fail('attempts ledger corrupt');
  if (recapture) {
    /* 165-06: consumption guard — the dispatch marker for the run being
     * imported is excused by allowRunId; an import / retention-failure row
     * for the slot, or a marker carrying a different runId, still refuses. */
    const rg = recaptureGuardProblems({ rows, slotId: report.slotId, allowRunId: runId });
    if (rg.length) {
      for (const p of rg) console.error(`RECAPTURE_GUARD_PROBLEM: ${p}`);
      fail(`re-capture slot ${report.slotId} refuses import (consumed or unauthorized)`);
    }
  }
  if (rows.some(r => r.kind === 'import-ci' && r.runId === runId)) fail(`run ${runId} already imported — exactly one import-ci row per dispatch`);
  if (rows.some(r => r.kind === 'watch-outcome' && r.venue === 'ci-dispatch' && r.slotId === report.slotId)) fail(`slot ${report.slotId} already has a ci-dispatch watch-outcome row`);
  if (rows.some(r => r.kind === 'recapture-import' && r.slotId === report.slotId)) fail(`slot ${report.slotId} already has a recapture-import row — one import per slot`);

  let recaptureClassification = null;
  let recaptureTapPath = null;
  if (recapture) {
    /* 165-06 T-165-29: the classification is RE-DERIVED from the retained
     * TAP, never trusted from the report. Refuses on tap-sha256-mismatch,
     * payload-sha256-mismatch, classification-drift, payload-not-found,
     * tap-empty. */
    if (!report.bundle || !report.bundleEmittedPayloadSha256 || !report.tapSha256) {
      fail('recapture import requires report.bundle, report.bundleEmittedPayloadSha256 and report.tapSha256 — the graded bytes were not retained');
    }
    const tapPath = path.join(dir, 'stdout.tap');
    if (!fs.existsSync(tapPath)) fail(`no stdout.tap in ${dir} — the retention fix did not take`);
    const v = verifyRetainedCapture({ report, tapText: fs.readFileSync(tapPath, 'utf8') });
    if (!v.ok) fail(`retained capture failed verification: ${v.problems.join(', ')}`);
    recaptureClassification = v.classification;
    recaptureTapPath = path.relative(REPO_ROOT, tapPath);
  }

  const artifactShas = {
    report: fileDigest(reportPath),
    capacity: fileDigest(capArtifact),
    preload: fs.existsSync(preloadArtifact) ? fileDigest(preloadArtifact) : null,
    driverStdout: fs.existsSync(logArtifact) ? fileDigest(logArtifact) : null,
  };

  /* 1. capacity rows first — the join must exist before the outcome row.
   * The artifact capacity file contains the committed local prefix plus
   * this run's pre/post rows; dedup by content identity so the prefix is
   * never re-imported (append-only, never duplicated). */
  const capRows = fs.readFileSync(capArtifact, 'utf8').split('\n').filter(l => l.trim()).map(l => ({
    ...JSON.parse(l),
    venue: 'ci-dispatch', runId, artifactSha256: artifactShas.capacity,
  }));
  const localKey = r => stableJson((({ venue: _v, runId: _rid, artifactSha256: _sha, ...rest }) => rest)(r));
  const known = new Set(readJsonl(CAPACITY).rows.map(localKey));
  const importedRows = [];
  for (const r of capRows) {
    if (known.has(localKey(r))) continue; // committed prefix row — not a CI row
    known.add(localKey(r));
    appendRow(CAPACITY, r);
    importedRows.push(r);
  }
  if (importedRows.length === 0) fail(`no new capacity rows in artifact — import refused (run ${runId}: an empty CI bracket is not a capture)`);
  const preRow = importedRows.find(c => c.phase === 'pre');
  const postRow = importedRows.find(c => c.phase === 'post');
  if (!preRow || !postRow) fail(`artifact capacity has no pre/post bracket — import refused (run ${runId})`);

  if (recapture) {
    /* 165-06: ONE recapture-import row — NO import-ci, raw or watch-outcome
     * row (those three are what the sealed budget and the 165-02 invariants
     * count; the re-capture must never be laundered as a campaign slot). */
    appendLedger(ATTEMPTS, {
      kind: 'recapture-import', lane: 'd89', slotId: report.slotId,
      runId, attempt: report.attest?.githubRunAttempt ?? null,
      headSha: report.attest?.githubSha ?? null,
      venue: 'ci-dispatch', provenance: 'owner-authorized-recapture',
      classification: recaptureClassification,
      tap: {
        executed: report.tap?.executed ?? null,
        pass: report.tap?.pass ?? null,
        fail: report.tap?.fail ?? null,
        namedSeen: report.tap?.namedSeen ?? null,
        namedFailed: report.tap?.namedFailed ?? null,
        skipCount: report.tap?.skipCount ?? null,
      },
      retention: {
        tapPath: recaptureTapPath,
        tapSha256: report.tapSha256,
        bundleEmittedPayloadSha256: report.bundleEmittedPayloadSha256,
        bundleSynthetic: true,
      },
      artifactSha256s: { ...artifactShas, tap: fileDigest(path.join(dir, 'stdout.tap')) },
      capacityWindow: { pre: preRow.wall, post: postRow.wall },
      budget: { sealedWatchDispatches: 6, countedAgainstBudget: false },
      startedAtUtc: report.startedAtUtc, endedAtUtc: report.endedAtUtc,
    });
    console.log(`IMPORT_CI_RECAPTURE_OK run=${runId} slot=${report.slotId} grade=${recaptureClassification?.grade ?? 'unknown'} repairedSeamPass=${recaptureClassification?.repairedSeamPass === true}`);
    return;
  }

  /* 2. import-ci row */
  appendLedger(ATTEMPTS, {
    kind: 'import-ci', lane: 'd89', slotId: report.slotId,
    runId, attempt: report.attest?.githubRunAttempt ?? null,
    headSha: report.attest?.githubSha ?? null,
    venue: 'ci-dispatch',
    classification: report.classification,
    exitCode: report.exitCode,
    artifactSha256s: artifactShas,
    capacityWindow: {
      pre: preRow.wall,
      post: postRow.wall,
    },
    startedAtUtc: report.startedAtUtc, endedAtUtc: report.endedAtUtc,
  });

  /* 3. local raw + classified watch-outcome rows (reconstructed from the
   * imported report; the CI-side ledger appends live only in the run) */
  appendLedger(ATTEMPTS, {
    kind: 'watch-outcome-raw', lane: 'd89', slotId: report.slotId,
    shape: report.shape, venue: 'ci-dispatch',
    exitCode: report.exitCode, signal: report.signal ?? null,
    watchdogFired: report.watchdogFired ?? false,
    durationMs: report.durationMs ?? null, ownedPid: null, lingering: null,
    rawRefs: {
      report: path.relative(REPO_ROOT, reportPath),
      reportSha256: artifactShas.report,
      preloadJsonl: artifactShas.preload ? path.relative(REPO_ROOT, preloadArtifact) : null,
      preloadSha256: artifactShas.preload,
      driverStdout: artifactShas.driverStdout ? path.relative(REPO_ROOT, logArtifact) : null,
      driverStdoutSha256: artifactShas.driverStdout,
    },
    provenance: 'imported-ci',
    startedAtUtc: report.startedAtUtc, endedAtUtc: report.endedAtUtc,
  });
  appendLedger(ATTEMPTS, {
    kind: 'watch-outcome', lane: 'd89', slotId: report.slotId,
    shape: report.shape, venue: 'ci-dispatch',
    provenance: 'imported-ci', stage: 'watch',
    runId, attempt: report.attest?.githubRunAttempt ?? null,
    tap: report.tap ?? null,
    classification: report.classification, credit: 'none',
    startedAtUtc: report.startedAtUtc, endedAtUtc: report.endedAtUtc,
  });
  console.log(`IMPORT_CI_OK run=${runId} slot=${report.slotId} capacityRows=${importedRows.length} classification=${report.classification?.grade ?? 'unknown'}`);
}

/* ------------------------------------------------------------------ */
/* VERB: seal-diagnosis (165-03 Task 1) — manifest line-1 seal over    */
/* the note's exact sha256. First seal = sealedKind 'diagnosis'; any   */
/* later seal over changed bytes = 'amendment' (append-only chain).    */
/* Idempotent when the digest is unchanged.                            */
/* ------------------------------------------------------------------ */

const REQUIRED_SECTIONS = {
  signature: /SECTION:\s*signature/,
  chronology: /SECTION:\s*chronology/,
  hypothesis: /SECTION:\s*hypothesis/,
  mechanism: /SECTION:\s*mechanism/,
  'non-borrowing': /SECTION:\s*non-borrowing/,
  budget: /SECTION:\s*budget/,
};
const MECHANISM_VERDICTS = new Set([
  'provisioning-causal',
  'provisioning-not-causal',
  'indistinguishable-with-this-bundle',
]);

function cmdSealDiagnosis() {
  const digest = fileDigest(DIAGNOSIS_PATH);
  if (!digest) {
    console.error('FATAL: 165-DIAGNOSIS.md missing — nothing to seal');
    process.exit(1);
  }
  const lines = fs.existsSync(EVIDENCE_MANIFEST) ? fs.readFileSync(EVIDENCE_MANIFEST, 'utf8') : '';
  const { rows, corruptLine } = readJsonl(EVIDENCE_MANIFEST);
  if (corruptLine) {
    console.error('FATAL: 165-EVIDENCE-MANIFEST.jsonl has a corrupt line — seal discipline requires a parseable manifest');
    process.exit(1);
  }
  const seals = rows.filter(r => r.kind === 'seal' && (r.sealedKind === 'diagnosis' || r.sealedKind === 'amendment'));
  if (seals.length > 0 && seals.at(-1).sha256 === digest) {
    console.log(`SEAL_OK already sealed sha256=${digest} (idempotent no-op)`);
    process.exit(0);
  }
  const seal = {
    kind: 'seal',
    lane: BOUNDARY,
    sha256: digest,
    sealedFile: '.planning/phases/165-d89-01-ci-restore-readiness/165-DIAGNOSIS.md',
    sealedKind: seals.length === 0 ? 'diagnosis' : 'amendment',
    gatedPlans: GATED_PLANS,
    wall: new Date().toISOString(),
    note: seals.length === 0
      ? 'diagnosis seal (D-07): no product/test/workflow byte for D89-01 may land before this sealed diagnosis exists; any later edit of the note invalidates this seal and must be an append-only amendment (163/164 precedent); the note gates plan 165-04 and every 165-03 correction'
      : 'amendment seal (append-only chain): pins the amended diagnosis bytes; earlier seal rows remain historical pins of prior note states',
  };
  assertRedacted(seal);
  fs.writeFileSync(EVIDENCE_MANIFEST, `${JSON.stringify(seal)}\n${lines}`);
  console.log(`SEAL_OK sha256=${digest} written as manifest line 1 (sealedKind=${seal.sealedKind}); gates ${GATED_PLANS.join('/')}`);
}

/* --------------------------- audit diagnosis -------------------------------
 * Read-only audit of the sealed diagnosis note — never launches anything.
 *   --require-gated                the note declares itself the GATE over plan 165-04.
 *   --require-sections a,b,...     every named section marker present (HTML-comment anchors).
 *   --require-mechanism-verdict    the note states `Mechanism verdict: <v>` with v in the
 *                                  three-value vocabulary (D-05 falsifiability — a note
 *                                  without a falsifiable verdict is refused).
 *   --budget-check                 exactly one budget-declaration row, declaration == sealed
 *                                  manifest budgets, watch/hunt consumption inside caps, and
 *                                  zero proof rows in the diagnosis ledger (SC3/D-08 bar).
 *   --require-full-bundle          SC1's basis is mechanical: the note's `Bundle ref:` line
 *                                  resolves to EXACTLY ONE row in d89-attempts.jsonl. A
 *                                  causal verdict (provisioning-causal /
 *                                  provisioning-not-causal) requires that row to be
 *                                  grade 'full' + repairedSeamPass true + topology
 *                                  'instance-seam' at venue 'ci-dispatch' — otherwise the
 *                                  audit refuses with SC1_OPEN (a degraded / sibling /
 *                                  no-bundle / local row can never authorise a causal
 *                                  verdict, and the budget-exhausted row has no bundle at
 *                                  all). The `indistinguishable-with-this-bundle` verdict
 *                                  requires the budget-exhausted row and is REFUSED when
 *                                  the ref resolves to a full + repairedSeamPass row — a
 *                                  distinguishing bundle in hand contradicts the verdict.
 */

function describeBundleRow(row) {
  if (row.kind === 'budget-exhausted') return `budget-exhausted row (no bundle; sc1Status ${row.sc1Status ?? 'n/a'})`;
  const c = row.classification ?? {};
  return `${row.kind}/${row.slotId ?? '?'} grade=${c.grade ?? '?'} repairedSeamPass=${c.repairedSeamPass ?? '?'} topology=${c.topology ?? '?'} venue=${row.venue ?? '?'}`;
}

function cmdAuditDiagnosis(args) {
  const problems = [];
  const note = fs.existsSync(DIAGNOSIS_PATH) ? fs.readFileSync(DIAGNOSIS_PATH, 'utf8') : '';
  if (!note) problems.push('165-DIAGNOSIS.md missing');

  if (args.includes('--require-gated') && note) {
    if (!/GATE/i.test(note)) problems.push('diagnosis note does not declare itself a GATE');
    for (const plan of GATED_PLANS) {
      if (!note.includes(plan)) problems.push(`diagnosis note does not declare the gate over ${plan}`);
    }
  }
  if (args.includes('--require-sections') && note) {
    const secIdx = args.indexOf('--require-sections');
    const required = (args[secIdx + 1] ?? '').split(',').map(v => v.trim()).filter(Boolean);
    for (const s of required) {
      const re = REQUIRED_SECTIONS[s];
      if (!re) problems.push(`unknown required section '${s}' (known: ${Object.keys(REQUIRED_SECTIONS).join(', ')})`);
      else if (!re.test(note)) problems.push(`required section marker missing from the note: SECTION: ${s}`);
    }
  }
  let verdict = null;
  if (note) {
    const m = note.match(/Mechanism verdict:\s*(\S+?)(?:\*+|\s|$)/);
    if (!m) problems.push('diagnosis note does not state an explicit `Mechanism verdict:` line (D-05 falsifiability)');
    else if (!MECHANISM_VERDICTS.has(m[1])) {
      problems.push(`mechanism verdict '${m[1]}' is outside the three-value vocabulary (provisioning-causal | provisioning-not-causal | indistinguishable-with-this-bundle)`);
    } else verdict = m[1];
  }
  if (args.includes('--require-mechanism-verdict') && note && !verdict) {
    problems.push('--require-mechanism-verdict: note carries no in-vocabulary Mechanism verdict');
  }

  const digest = fileDigest(DIAGNOSIS_PATH);
  const manifest = readJsonl(EVIDENCE_MANIFEST);
  if (manifest.corruptLine) problems.push('165-EVIDENCE-MANIFEST.jsonl has a corrupt line');
  else {
    const seals = manifest.rows.filter(r => r.kind === 'seal' && (r.sealedKind === 'diagnosis' || r.sealedKind === 'amendment'));
    const seal = seals[0]; // seal-diagnosis PREPENDS — line 1 is the latest seal
    if (!seal) problems.push('manifest carries no diagnosis seal row');
    else if (seal.sha256 !== digest) problems.push(`seal mismatch: latest seal ${seal.sha256} != current diagnosis sha256 ${digest} — append an amendment seal, never rewrite sealed content`);
    if (seals.length > 0 && JSON.stringify(seals[0].gatedPlans) !== JSON.stringify(GATED_PLANS)) {
      problems.push('seal row does not name the gated downstream plan(s)');
    }
    if (manifest.rows[0]?.kind !== 'seal') problems.push('seal is not manifest line 1');
  }

  if (args.includes('--require-full-bundle') && note && verdict) {
    const refMatch = note.match(/^\s*Bundle ref:\s*(.+?)\s*(?:\*+)?$/m);
    if (!refMatch) {
      problems.push('note carries no `Bundle ref:` line — the gate must resolve its own evidence row, never trust prose');
    } else {
      const ref = refMatch[1].trim();
      const { rows, corruptLine } = readJsonl(ATTEMPTS);
      if (corruptLine) problems.push('attempts ledger corrupt');
      else {
        let matched;
        if (ref === 'budget-exhausted') matched = rows.filter(r => r.kind === 'budget-exhausted');
        else if (/^\d+$/.test(ref)) matched = rows.filter(r => r.kind === 'import-ci' && r.runId === Number(ref));
        else matched = rows.filter(r => (r.kind === 'import-ci' || r.kind === 'watch-outcome') && r.slotId === ref);
        if (matched.length === 0) problems.push(`Bundle ref '${ref}' resolves to NO ledger row in d89-attempts.jsonl`);
        else if (matched.length > 1) problems.push(`Bundle ref '${ref}' resolves to ${matched.length} rows — an ambiguous evidence base is refused`);
        else {
          const row = matched[0];
          const isFull = row.kind !== 'budget-exhausted'
            && row.classification?.grade === 'full'
            && row.classification?.repairedSeamPass === true
            && row.classification?.topology === 'instance-seam'
            && row.venue === 'ci-dispatch';
          if (verdict === 'indistinguishable-with-this-bundle') {
            if (isFull) problems.push(`Bundle ref '${ref}' resolves to a full+repairedSeamPass ci-dispatch bundle — a distinguishing bundle in hand contradicts the indistinguishable verdict; write the causal verdict instead`);
            else if (row.kind !== 'budget-exhausted') problems.push(`indistinguishable verdict requires the Bundle ref to resolve to the budget-exhausted row; '${ref}' resolves to ${describeBundleRow(row)}`);
          } else if (!isFull) {
            problems.push(`SC1_OPEN: causal verdict '${verdict}' requires a full + repairedSeamPass + instance-seam bundle at venue ci-dispatch; the Bundle ref resolves to a ${describeBundleRow(row)}`);
          }
        }
      }
    }
  }

  if (args.includes('--budget-check')) {
    const { rows, corruptLine } = readJsonl(ATTEMPTS);
    if (corruptLine) problems.push('attempts ledger corrupt');
    else {
      const decls = rows.filter(r => r.kind === 'budget-declaration');
      if (decls.length !== 1) problems.push(`budget-declaration rows: ${decls.length} != 1 (budgets are declared once, never extended)`);
      else {
        const decl = decls[0];
        const manifest2 = loadManifest();
        const sealed = manifest2?.budgets ?? {};
        const declShape = {
          watchDispatches: decl.watchDispatches, localHuntRuns: decl.localHuntRuns,
          captureRows: decl.captureRows, proofSlots: decl.proofSlots, pgContrastRuns: decl.pgContrastRuns,
        };
        if (stableJson(declShape) !== stableJson(sealed)) problems.push('budget-declaration drift vs sealed manifest budgets');
        const watchUsed = rows.filter(r => r.kind === 'import-ci').length;
        const huntUsed = rows.filter(r => r.kind === 'hunt-outcome').length;
        if (watchUsed > (decl.watchDispatches ?? 0)) problems.push(`watch dispatches consumed ${watchUsed} > sealed ${decl.watchDispatches}`);
        if (huntUsed > (decl.localHuntRuns ?? 0)) problems.push(`local hunt runs consumed ${huntUsed} > sealed ${decl.localHuntRuns}`);
      }
      const proofInLedger = rows.filter(r => r.kind === 'proof' || r.kind === 'proof-slot' || r.kind === 'proof-outcome');
      if (proofInLedger.length) problems.push(`SC3/D-08 conflation: ${proofInLedger.length} proof row(s) present in the diagnosis ledger`);
    }
  }

  if (problems.length) {
    console.error('DIAGNOSIS_AUDIT_REFUSED:\n  - ' + problems.join('\n  - '));
    process.exit(1);
  }
  console.log(`DIAGNOSIS_AUDIT_OK seal=${digest} verdict=${verdict} gates=${GATED_PLANS.join(',')}`);
}

/* VERB: qualify — the sealed SC1 red gate. Credit exists ONLY for a
 * `classification.grade === 'full'` + `repairedSeamPass === true` bundle
 * from venue ci-dispatch. A local row is refused loudly (T-165-22); a
 * degraded/sibling/no-bundle row is its own class and never satisfies
 * the gate. Exit 0 = a qualifying red exists; exit 1 = none does. */
function cmdQualify(args) {
  const laneIdx = args.indexOf('--lane');
  const stageIdx = args.indexOf('--stage');
  const venueIdx = args.indexOf('--require-venue');
  const lane = laneIdx !== -1 ? args[laneIdx + 1] : null;
  const stage = stageIdx !== -1 ? args[stageIdx + 1] : null;
  const requireVenue = venueIdx !== -1 ? args[venueIdx + 1] : null;
  if (lane !== 'd89') fail('usage: qualify --lane d89 --stage red|green [--require-venue ci-dispatch]');

  /* --stage green (165-03): the fix gate. Refuses unless a fix-green row
   * exists whose candidateSha equals GSD_FIX_CANDIDATE_SHA — the env var
   * sourced from the corrected-SHA dispatch's own githubSha, never a local
   * rev-parse. No fix-green row (e.g. after a no-correction-authorized
   * branch) means this gate refuses — by construction. */
  if (stage === 'green') {
    const candidateSha = process.env.GSD_FIX_CANDIDATE_SHA ?? null;
    if (!candidateSha) {
      fail('qualify --stage green requires GSD_FIX_CANDIDATE_SHA (the corrected-SHA dispatch githubSha) — never unset, never a local rev-parse');
    }
    const q = readJsonl(QUALIFICATION);
    if (q.corruptLine) fail('qualification ledger corrupt');
    const greens = q.rows.filter(r => r.kind === 'fix-green' && r.candidateSha === candidateSha);
    if (greens.length === 0) {
      console.error(`QUALIFY_FAIL stage=green: no fix-green row with candidateSha ${candidateSha} — the green gate is NOT satisfied`);
      process.exit(1);
    }
    appendLedger(QUALIFICATION, {
      kind: 'qualify-verdict', lane, stage: 'green', candidateSha,
      credited: { kind: 'fix-green', candidateSha },
      at: utcNow(),
    });
    console.log(`QUALIFY_OK stage=green candidateSha=${candidateSha}`);
    return;
  }
  if (stage !== 'red' || requireVenue !== 'ci-dispatch') {
    fail('usage: qualify --lane d89 --stage red --require-venue ci-dispatch');
  }
  const { rows, corruptLine } = readJsonl(ATTEMPTS);
  if (corruptLine) fail('attempts ledger corrupt');
  const candidates = rows.filter(r => (r.kind === 'watch-outcome' || r.kind === 'import-ci' || r.kind === 'hunt-outcome' || r.kind === 'recapture-import')
    && r.classification && typeof r.classification === 'object'
    && r.classification.grade === 'full' && r.classification.repairedSeamPass === true);
  const mislabeled = candidates.filter(r => r.venue !== 'ci-dispatch');
  if (mislabeled.length) {
    for (const r of mislabeled) console.error(`QUALIFY_REFUSED: ${r.kind}/${r.slotId} carries venue ${r.venue} — a ${r.venue} red is never credited (T-165-22)`);
    process.exit(1);
  }
  const credited = candidates.find(isCreditableRow);
  if (!credited) {
    console.error('QUALIFY_FAIL: no full+repairedSeamPass bundle from venue ci-dispatch — SC1 red gate NOT satisfied');
    process.exit(1);
  }
  appendLedger(QUALIFICATION, {
    kind: 'qualify-verdict', lane, stage: 'red', requireVenue,
    credited: { kind: credited.kind, slotId: credited.slotId, runId: credited.runId ?? null, venue: credited.venue },
    classification: credited.classification,
    at: utcNow(),
  });
  console.log(`QUALIFY_OK stage=red slot=${credited.slotId} venue=${credited.venue} grade=${credited.classification.grade} repairedSeamPass=true`);
}



async function main() {
  const args = process.argv.slice(2);
  const cmd = args[0];
  if (cmd === 'reseal-manifest') return cmdResealManifest();
  if (cmd === 'conditions') return cmdConditions(args.slice(1));
  if (cmd === 'watch') return cmdWatch(args.slice(1));
  if (cmd === 'capture' && args[1] === 'ci') return cmdCaptureCI(args.slice(2));
  if (cmd === 'capture' && args.includes('--proof')) return cmdCaptureProof(args.slice(1));
  if (cmd === 'hunt') return cmdHunt(args.slice(1));
  if (cmd === 'import-ci') return cmdImportCI(args.slice(1));
  if (cmd === 'qualify') return cmdQualify(args.slice(1));
  if (cmd === 'seal-diagnosis') return cmdSealDiagnosis();
/* ------------------------------------------------------------------ */
/* fixed argv dispatch (V5: ad-hoc argv refused)                      */
/* ------------------------------------------------------------------ */

  if (cmd === 'audit' && args[1] === 'capture') return cmdAuditCapture(args.slice(2));
  if (cmd === 'audit' && args[1] === 'ci') return cmdAuditCI(args.slice(2));
  if (cmd === 'audit' && args[1] === 'diagnosis') return cmdAuditDiagnosis(args.slice(2));
  if (cmd === 'audit' && args[1] === 'anchor') return cmdAuditAnchor();
  if (cmd === 'audit' && args[1] === 'controls') return cmdAuditControls(args.slice(2));
  if (cmd === 'audit' && args[1] === 'contract') return cmdAuditContract();
  if (cmd === 'audit' && args[1] === 'preflight') return cmdAuditPreflight();
  if (cmd === 'audit' && args[1] === 'budget') return cmdAuditBudget(args.slice(2));
  if (cmd === 'selftest' && args[1] === 'classify') return cmdSelftestClassify();
  if (cmd === 'selftest' && args[1] === 'preload') return cmdSelftestPreload();
  if (cmd === 'controls') return cmdControls();
  if (cmd === 'record') return cmdRecord(args.slice(1));
  console.error('usage: driver.mjs {reseal-manifest|conditions|watch|capture ci|capture --proof|hunt|import-ci|qualify|seal-diagnosis|audit capture|audit ci|audit diagnosis|audit anchor|audit controls|audit contract|audit preflight|audit budget|selftest classify|selftest preload|controls|record}');
  process.exit(2);
}

/* Import-safe: driver.test.mjs imports this module for classifyD89Capture
 * and legIsFull — main() only runs on direct invocation. */
const invokedDirectly = Boolean(process.argv[1]) && pathToFileURL(process.argv[1]).href === import.meta.url;
if (invokedDirectly) {
  main().catch(err => { console.error(`FATAL: ${err?.stack ?? err}`); process.exit(1); });
}
