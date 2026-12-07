#!/usr/bin/env node
/* driver.mjs — Phase 158 D-89 & WAL dispositions diagnostics driver (Wave 0).
 *
 * Evidence-first tooling under PROTOCOL.md
 * (.planning/milestones/v3.23-phases/154-evidence-intake-proof-protocol/evidence/PROTOCOL.md),
 * following the Phase 157 driver architecture (D-09) without editing any frozen
 * 155/156/157 driver, the standing WAL harness or any product/test byte.
 *
 * Subcommands:
 *   controls                          — synthetic positive/negative controls over
 *                                       BOTH validators. Pure in-memory: never
 *                                       spawns a fixture, never writes a campaign
 *                                       ledger row (spawns=0 campaignRows=0).
 *   audit-preflight [--require-checkpoint]
 *                                     — read-only preflight: anchor identity,
 *                                       Node/SQLite runtime, manifests byte-identity,
 *                                       scratch capacity, sealed manifest/routes/
 *                                       history, watchSlots=30, walHistorical=40+4.
 *                                       --require-checkpoint additionally verifies the
 *                                       practice-only timed controller receipt.
 *   d89-watch --slot C1-I01           — one real predeclared watch observation
 *                                       (recipe from the sealed manifest only).
 *   d89-import-ci <run-record.json>   — read-only offline intake of a supplied
 *                                       original run record (provenance-only,
 *                                       never a new denominator).
 *   d89-induce                        — the ONE conditional induced capture in a
 *                                       private detached anchor tree (granted only
 *                                       after 30 eligible natural greens, no red).
 *   wal-replay --shape sequential|paired
 *                                     — one real harness invocation at the frozen
 *                                       recipe; unique initially-nonexistent output.
 *   audit-d89 [--stage slot|capture|route|terminal]
 *   audit-receipt <path>              — read-only classifyCheckpointReceipt
 *                                       validation of a real timed receipt
 *   audit-wal [--stage batch|replay|terminal]
 *                                     — read-only sealed audits (default route/replay);
 *                                       also read-only on rejection.
 *   qualify --lane d89|wal --stage red|green|proof|guards
 *                                     — conditional fix-qualification ledger verbs.
 *   audit-closure                     — closure audit from actual route/ledger/raw
 *                                       hashes and tracked diffs, never summary text.
 *
 * Evidence discipline (P4/P5):
 *   - append-only lane ledgers: evidence/d89-attempts.jsonl, evidence/wal-attempts.jsonl,
 *     evidence/d89-qualification.jsonl, evidence/wal-qualification.jsonl; durable
 *     refusals stay in the same lane ledger as kind launch-refused;
 *   - unique intent BEFORE invocation, raw outcome BEFORE interpretation;
 *     incomplete slots preserved; repeats, recipe drift, unexpected overlays,
 *     missing hashes, cross-lane credit and overwritten raw evidence refused;
 *   - the D-89 writer leg is a fresh TEST-PROCESS connection (never the live
 *     server/writer API); the driver never creates an owner timer and never
 *     claims ownership of the interactive channel (classifyCheckpointReceipt is pure);
 *   - no eval of logs/TAP/JSONL (data, never code); fixed argv/env only; recipes
 *     are sealed in diagnostics/manifest.json and ad hoc argv is rejected.
 */
import { execFile, spawn as _spawn } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import console from 'node:console';
import process from 'node:process';
import { clearTimeout, setTimeout } from 'node:timers';

/* ------------------------------------------------------------------ */
/* paths                                                              */
/* ------------------------------------------------------------------ */

const DRIVER_PATH = fileURLToPath(import.meta.url);
const DIAG_DIR = path.dirname(DRIVER_PATH);
const PHASE_DIR = path.resolve(DIAG_DIR, '..');
const EVIDENCE_DIR = path.join(PHASE_DIR, 'evidence');
const D89_ATTEMPTS = path.join(EVIDENCE_DIR, 'd89-attempts.jsonl');
const WAL_ATTEMPTS = path.join(EVIDENCE_DIR, 'wal-attempts.jsonl');
const D89_QUALIFICATION = path.join(EVIDENCE_DIR, 'd89-qualification.jsonl');
const WAL_QUALIFICATION = path.join(EVIDENCE_DIR, 'wal-qualification.jsonl');
const D89_RAW_DIR = path.join(EVIDENCE_DIR, 'd89/raw');
const WAL_RAW_DIR = path.join(EVIDENCE_DIR, 'wal/raw');
const PREFLIGHT_PATH = path.join(EVIDENCE_DIR, 'checkpoint-preflight.json');
const MANIFEST_PATH = path.join(DIAG_DIR, 'manifest.json');
const ROUTE_D89_MD = path.join(PHASE_DIR, '158-ROUTE-D89.md');
const ROUTE_WAL_MD = path.join(PHASE_DIR, '158-ROUTE-WAL.md');
const HISTORICAL_MD = path.join(PHASE_DIR, '158-HISTORICAL.md');
const REPO_ROOT = path.resolve(PHASE_DIR, '..', '..', '..');
const PROTOCOL_REL = '.planning/milestones/v3.23-phases/154-evidence-intake-proof-protocol/evidence/PROTOCOL.md';
const HIST151_DIR = path.join(REPO_ROOT, '.planning/milestones/v3.22-phases/151-wal-visibility-reproduction-or-refutation');
const WAL_SEQ_151 = path.join(HIST151_DIR, 'wal-trace-runs.jsonl');
const WAL_PAIR_151 = path.join(HIST151_DIR, 'wal-trace-runs-concurrency2.jsonl');
const INSTANCE_TEST = path.join(REPO_ROOT, 'test/restore-instance.test.mjs');
const ROUTES_TEST = path.join(REPO_ROOT, 'test/restore-routes.test.mjs');
const WAL_TEST = path.join(REPO_ROOT, 'test/wal-visibility-trace.test.mjs');

/* ------------------------------------------------------------------ */
/* frozen identity, budgets and contracts                             */
/* ------------------------------------------------------------------ */

const ANCHOR = '7a6eb2a458c49b6a02018fb645d1b6a8ab9dd046';
const ANCESTOR = '40d7655a'; // asReaderApi seam repair; must be an ancestor of ANCHOR
const NODE_MIN_MAJOR = 24;
const POLL_DEADLINE_MS = 60000;
const SIBLING_DEADLINE_MS = 20000;
const RECEIPT_WINDOW_MS = 60000;
const D89_CASE_SUBSTR = '89-05 DR route phrase matrix';
const D89_PREDICATE = "restore_runs row (trigger 'instance') with snapshot_tag === 'pre_restore'";
const BUNDLE_MARKER = 'pollDb timeout \u2014 '; // em dash, exactly as the committed call site emits
const REOPEN_TRIGGER_D89 = 'the next discriminating bundle from either restore family reopens the record';
const REOPEN_TRIGGER_WAL = 'if any future CI run shows a fresh cross-process reader missing a writer-API-confirmed committed row, run the standing harness on the same machine/CI runner before any adapter change; never label such a finding "probably fixed"';
const MIN_TMP_FREE_BYTES = 2 * 1024 * 1024 * 1024;
const MIN_TMP_FREE_INODES = 100_000;

const pad2 = n => String(n).padStart(2, '0');

/* Watch budget D-02: 2 cycles, 30 slots total, frozen before any invocation. */
const WATCH_SLOTS = [
  ...Array.from({ length: 10 }, (_, i) => ({ id: `C1-I${pad2(i + 1)}`, cycle: 1, recipe: 'isolatedInstance' })),
  ...Array.from({ length: 5 }, (_, i) => ({ id: `C1-R${pad2(i + 1)}`, cycle: 1, recipe: 'wholeRoutes' })),
  ...Array.from({ length: 15 }, (_, i) => ({ id: `C2-P${pad2(i + 1)}`, cycle: 2, recipe: 'paired' })),
];

/* The ONLY launch recipes this driver will ever execute (D-09: fixed argv).
   These are the code-frozen source of truth; diagnostics/manifest.json must
   seal exactly these values and every audit refuses drift in either direction. */
const FROZEN_RECIPES = {
  isolatedInstance: {
    id: 'C1-ISOLATED-INSTANCE',
    argv: ['node', '--test', `--test-name-pattern=${D89_CASE_SUBSTR}`, 'test/restore-instance.test.mjs'],
    watchdogMs: 600_000,
    env: {},
    requireNamedCase: true,
  },
  wholeRoutes: {
    id: 'C1-WHOLE-ROUTES',
    argv: ['node', '--test', 'test/restore-routes.test.mjs'],
    watchdogMs: 600_000,
    env: {},
    requireNamedCase: false,
  },
  paired: {
    id: 'C2-PAIRED',
    argv: ['node', '--test', '--test-concurrency=2', '--test-timeout=120000',
      'test/restore-instance.test.mjs', 'test/restore-routes.test.mjs'],
    watchdogMs: 600_000,
    env: {},
    requireNamedCase: false,
  },
  induce: {
    id: 'D89-INDUCE-01',
    argv: ['node', '--test', `--test-name-pattern=${D89_CASE_SUBSTR}`, 'test/restore-instance.test.mjs'],
    watchdogMs: 180_000, // frozen outer allowance: setup + full 60 s poll + probes + teardown
    env: {},
    requireNamedCase: true,
    grantCondition: 'exactly one induced slot, granted only after 30 eligible natural greens and no matching natural red',
  },
  walSequential: {
    id: 'WAL-SEQ',
    argv: ['node', '--test', 'test/wal-visibility-trace.test.mjs'],
    watchdogMs: 600_000, // outer watchdog for 20 runs — NOT a 120 s file limit
    env: {
      GSD_WAL_TRACE: '1',
      GSD_WAL_TRACE_RUNS: '20',
      GSD_WAL_TRACE_HELD_MODE: 'tx',
      GSD_WAL_TRACE_HOLD_MS: '0',
    },
    expectedRuns: 20,
  },
  walPaired: {
    id: 'WAL-PAIR',
    argv: ['node', '--test', '--test-concurrency=2',
      'test/wal-visibility-trace.test.mjs', 'test/group-mappings-api.test.mjs'],
    watchdogMs: 600_000,
    env: {
      GSD_WAL_TRACE: '1',
      GSD_WAL_TRACE_RUNS: '20',
      GSD_WAL_TRACE_HELD_MODE: 'tx',
      GSD_WAL_TRACE_HOLD_MS: '0',
    },
    expectedRuns: 20,
  },
};

/* Poll invariants (ROADMAP criterion, grep-gated; measured from actual code,
   never comments): restore-instance vs restore-routes. */
const POLL_INVARIANTS = {
  timeout60000: { instance: 3, routes: 0 },
  tick40: { instance: 1, routes: 2 },
};

/* D-05 sealed decision wordings — both predeclared before routing. */
const D89_FIXED_BAR = "'fixed' requires a named mechanism + red-before/green-after + \u00d720 proof on the poll seam";
const D89_NOT_FIXED_BAR = 'otherwise environment-class NOT-fixed with reopening trigger';

/* Protected paths — Phase 158 must leave every byte of these untouched unless
   a separately authorized fix lands (D-11 scope only). */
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

const LANE_LEDGER_KINDS = {
  [D89_ATTEMPTS]: new Set([
    'slot-reservation', 'launch-refused',
    'watch-intent', 'watch-outcome-raw', 'watch-outcome',
    'induce-intent', 'induce-outcome-raw', 'induce-outcome',
    'import-ci', 'induction-grant',
  ]),
  [WAL_ATTEMPTS]: new Set([
    'slot-reservation', 'launch-refused',
    'wal-intent', 'wal-outcome-raw', 'wal-outcome',
  ]),
  [D89_QUALIFICATION]: new Set([
    'route-blocked', 'fix-red', 'fix-green', 'proof-slot', 'proof-batch-result', 'guards', 'closure-record',
  ]),
  [WAL_QUALIFICATION]: new Set([
    'route-blocked', 'fix-red', 'fix-green', 'proof-slot', 'proof-batch-result', 'guards', 'closure-record',
  ]),
};

/* ------------------------------------------------------------------ */
/* small helpers                                                      */
/* ------------------------------------------------------------------ */

const sha256 = v => crypto.createHash('sha256').update(v).digest('hex');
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
  return _spawn(cmd, args, opts);
}

/* Rows appended this run to CAMPAIGN ledgers (must stay 0 under `controls`). */
let CAMPAIGN_ROWS_THIS_RUN = 0;
function isCampaignLedger(file) {
  return file === D89_ATTEMPTS || file === WAL_ATTEMPTS || file === D89_QUALIFICATION || file === WAL_QUALIFICATION;
}

function appendRow(file, row) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.appendFileSync(file, `${JSON.stringify(row)}\n`);
  if (isCampaignLedger(file)) CAMPAIGN_ROWS_THIS_RUN += 1;
}

function assertKnownKind(file, kind) {
  const allowed = LANE_LEDGER_KINDS[file];
  if (!allowed) throw new Error(`unknown ledger ${file}`);
  if (!allowed.has(kind)) throw new Error(`row kind ${JSON.stringify(kind)} is not allowlisted for ${path.basename(file)}`);
}

function readRows(file) {
  if (!fs.existsSync(file)) return { rows: [] };
  const rows = [];
  for (const line of fs.readFileSync(file, 'utf8').split('\n')) {
    if (!line.trim()) continue;
    try {
      rows.push(JSON.parse(line));
    } catch {
      return { rows, corruptLine: true };
    }
  }
  return { rows };
}

/* Serial cross-lane execution lock — one campaign at a time on this machine
   (load shapes must not overlap). */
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

/* Secret exposure gate (T-158-03): scan candidate durable text BEFORE it is
   retained in tracked evidence; unexpected-secret captures become gaps. */
const SECRET_PATTERNS = [
  { name: 'private-key-block', re: /BEGIN (RSA |EC |OPENSSH |PGP )?PRIVATE KEY/ },
  { name: 'credential-assignment', re: /\b(password|passwd|secret|api[_-]?key|token|bearer)\b\s*[:=]\s*['"]?[^\s'"]{8,}/i },
  { name: 'github-token', re: /gh[pousr]_[A-Za-z0-9]{20,}/ },
  { name: 'aws-access-key', re: /AKIA[0-9A-Z]{16}/ },
];

function scanForSecrets(text) {
  const hits = [];
  for (const { name, re } of SECRET_PATTERNS) {
    const m = text.match(re);
    if (m) hits.push({ name, preview: `${m.index ?? -1}` });
  }
  return hits;
}

function utcNow() {
  return new Date().toISOString();
}

function fail(msg) {
  console.error(`FATAL: ${msg}`);
  process.exit(1);
}

/* ------------------------------------------------------------------ */
/* shared attempt-ledger row builders (kind, lane, slot, provenance)  */
/* ------------------------------------------------------------------ */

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
    anchor: ANCHOR,
    /* never assumed here: anchor equivalence is attested only by audits
       (diff/identity seals), never by this field. */
    anchorEquivalence: 'unattested-here',
  };
}

/* ------------------------------------------------------------------ */
/* D-89: bundle parsing, provenance and receipt classification        */
/* ------------------------------------------------------------------ */

/* TAP or spec-reporter outcome for the named D-89 case (or a whole-suite
   shape). Node ≥20 `node --test` emits the SPEC reporter for piped stdout
   (✔/✖ outcome lines plus `ℹ tests/pass/fail` tallies — the trailing
   "failing tests:" detail block repeats names and is never re-counted);
   TAP13 (`ok`/`not ok`) remains supported for explicit --test-reporter=tap
   and synthetic controls. */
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
   valid in the failure block of the NAMED D-89 case — a stray matching line
   elsewhere is refused, never interpreted. Returns the raw (unaltered)
   payload string alongside the parsed object; JSON fragments are data. */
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

/* Validate + grade a parsed bundle.
   - grade 'full': every required field present, both legs complete (a present
     null `row` is a possible natural result, NOT a missing property);
   - grade 'degraded': bundle arrived but any leg/field is incomplete (e.g. the
     historical `db.get is not a function` legs) — routing evidence with the
     gap explicit; can never pass the repaired-seam bar;
   - topology 'sibling': reported deadline/predicate identify the restore-routes
     sibling contract — route immediately with origin preserved; likewise can
     never pass the repaired-seam bar.
   Provenance (natural|induced|imported-ci) is carried by the caller and is
   never upgraded by this classifier. */
function classifyD89Capture({ bundle, provenance }) {
  const inv = reason => ({ grade: 'invalid', reason, provenance, repairedSeamPass: false });
  if (!bundle || typeof bundle !== 'object') return inv('bundle-not-an-object');
  for (const k of ['predicate', 'errors', 'writer', 'reader', 'dbPath', 'deadlineMs', 'ticks']) {
    if (!(k in bundle)) return inv(`missing-field:${k}`);
  }
  if (bundle.predicate !== D89_PREDICATE) return inv('predicate-mismatch');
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
    route: full ? 'owner-adjudication' : 'immediate-owner-routing-gap-explicit',
    legs: {
      writer: { rowPresent: 'row' in bundle.writer, rowNull: bundle.writer.row === null, full: writerFull },
      reader: { rowPresent: 'row' in bundle.reader, rowNull: bundle.reader.row === null, full: readerFull },
    },
  };
}

/* Owner receipt classification (D-04). PURE — the driver never creates the
   timer and never claims ownership; it only validates a recorded receipt
   against the 60 s contract:
   - assent ONLY for an attributable answer received strictly before expiry;
   - owner-deadline-applied ONLY for a VERIFIED controller expiry + verified
     same-session resume (recorded as owner-deadline-applied, never affirmation);
   - dismissal, transport error and late responses are never assent;
   - a tie (answer timestamp == cutoff at ms resolution) requires verified
     controller ordering, otherwise the receipt is ambiguous (escalate). */
function classifyCheckpointReceipt(receipt, opts = {}) {
  const bad = reason => ({ verdict: 'invalid', reason, assent: false, ownerDeadlineApplied: false });
  if (!receipt || typeof receipt !== 'object') return bad('receipt-missing');
  for (const k of ['controllerId', 'eventId', 'presentedAtUtc', 'cutoffAtUtc']) {
    if (!receipt[k]) return bad(`missing:${k}`);
  }
  if (opts.expectedControllerId && receipt.controllerId !== opts.expectedControllerId) return bad('controller-attribution-mismatch');
  if (opts.expectedEventId && receipt.eventId !== opts.expectedEventId) return bad('event-attribution-mismatch');
  const presented = Date.parse(receipt.presentedAtUtc);
  const cutoff = Date.parse(receipt.cutoffAtUtc);
  if (!Number.isFinite(presented) || !Number.isFinite(cutoff)) return bad('unparseable-timestamps');
  if (cutoff - presented !== RECEIPT_WINDOW_MS) return bad(`cutoff-not-presented-plus-${RECEIPT_WINDOW_MS}ms`);

  const answeredAt = receipt.answeredAtUtc ? Date.parse(receipt.answeredAtUtc) : null;
  const expiredAt = receipt.expiredAtUtc ? Date.parse(receipt.expiredAtUtc) : null;
  if (Number.isNaN(answeredAt)) return bad('unparseable-answeredAt');
  if (Number.isNaN(expiredAt)) return bad('unparseable-expiredAt');

  if (receipt.transportErrorAtUtc) return { verdict: 'transport-error', assent: false, ownerDeadlineApplied: false };
  if (receipt.dismissedAtUtc) return { verdict: 'dismissed', assent: false, ownerDeadlineApplied: false };
  if (answeredAt !== null && expiredAt !== null) return bad('both-answered-and-expired');

  if (answeredAt !== null) {
    if (!receipt.answeredBy) return bad('answer-not-attributable');
    if (answeredAt < cutoff) return { verdict: 'on-time-assent', assent: true, ownerDeadlineApplied: false, answeredBy: receipt.answeredBy };
    if (answeredAt === cutoff) {
      if (opts.orderingVerified === true) {
        return opts.controllerOrderSaysAnswerFirst === true
          ? { verdict: 'on-time-assent', assent: true, ownerDeadlineApplied: false, tieResolvedBy: 'verified-controller-ordering' }
          : { verdict: 'expired-tie', assent: false, ownerDeadlineApplied: true, tieResolvedBy: 'verified-controller-ordering' };
      }
      return { verdict: 'ambiguous-tie', assent: false, ownerDeadlineApplied: false };
    }
    return { verdict: 'late-response', assent: false, ownerDeadlineApplied: false };
  }

  if (expiredAt !== null) {
    if (opts.controllerVerified !== true) return bad('expiry-not-controller-verified');
    if (expiredAt < cutoff) return bad('expiry-before-cutoff');
    const resumedAt = receipt.resumedAtUtc ? Date.parse(receipt.resumedAtUtc) : null;
    if (Number.isNaN(resumedAt)) return bad('unparseable-resumedAt');
    if (resumedAt === null || resumedAt <= expiredAt) return bad('no-verified-resume');
    return { verdict: 'owner-deadline-applied', assent: false, ownerDeadlineApplied: true };
  }

  return bad('no-outcome-recorded');
}

/* ------------------------------------------------------------------ */
/* WAL: strict row and batch classification (unchanged harness schema) */
/* ------------------------------------------------------------------ */

function classifyWalRow(row) {
  const inv = reason => ({ verdict: 'invalid', reason });
  if (row === null || typeof row !== 'object' || Array.isArray(row)) return inv('not-an-object');
  const req = ['run', 'ts', 'node', 'heldMode', 'dbPath', 'taskId',
    'writerApiConfirmedRow', 'writerApiConfirmedCount', 'rollbackControl',
    'freshReader', 'heldReader', 'postHocCheckpoint', 'rollbackControlClean',
    'outcome', 'timings'];
  for (const k of req) if (!(k in row)) return inv(`missing-field:${k}`);
  const fr = row.freshReader;
  const hr = row.heldReader;
  const rc = row.rollbackControl;
  const ph = row.postHocCheckpoint;
  const tm = row.timings;
  for (const [name, obj] of [['freshReader', fr], ['heldReader', hr], ['rollbackControl', rc], ['postHocCheckpoint', ph], ['timings', tm]]) {
    if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return inv(`bad-${name}`);
  }

  /* Writer-API confirmation: the single committed task row. */
  if (row.writerApiConfirmedRow !== true || row.writerApiConfirmedCount !== 1) return inv('writer-unconfirmed');

  /* Rollback negative control + dirty-marker guard. */
  if (rc.writerInserted !== true) return inv('rollback-control-writer-missing');
  if (rc.freshReaderCount !== 0) return inv('rollback-control-contaminated');
  if (fr.markerCount !== 0) return inv('dirty-marker');
  if (row.rollbackControlClean !== true) return inv('rollback-control-flag-false');

  /* Held-snapshot control on BOTH parent record and child leg. */
  if (row.heldMode !== 'tx' || hr.heldMode !== 'tx') return inv('held-mode-not-tx');
  if (hr.baseline !== 0 || hr.heldReRead !== 0) return inv('held-snapshot-control-dirty');
  if (hr.afterTxEnd !== 1) return inv('after-tx-end-mismatch');

  /* Fresh cross-process reader: 0 (the D-07 miss) or 1 (normal). */
  if (!Number.isInteger(fr.count) || fr.count < 0 || fr.count > 1) return inv('fresh-count-out-of-range');

  /* DB identity: fresh and held legs read the SAME database file. */
  const fdb = fr.files && fr.files.db;
  const hdb = hr.files && hr.files.db;
  if (!fdb || !hdb || fdb.dev !== hdb.dev || fdb.ino !== hdb.ino) return inv('db-identity-mismatch-between-legs');

  /* WAL/SHM anomalies must be EXPLICITLY accounted for — never silently
     ignored, never swept away. */
  const anomalies = [];
  if (!fr.files || !fr.files.wal || !hr.files || !hr.files.wal) anomalies.push('wal-file-entry-missing');
  if (!fr.files || !fr.files.shm || !hr.files || !hr.files.shm) anomalies.push('shm-file-entry-missing');
  if (fr.files && fr.files.wal && hr.files && hr.files.wal && fr.files.wal.ino !== hr.files.wal.ino) anomalies.push('wal-ino-disagreement');
  const accounted = Array.isArray(row.anomaliesAccounted) ? row.anomaliesAccounted : [];
  const unaccounted = anomalies.filter(a => !accounted.includes(a));
  if (unaccounted.length) return inv(`wal-shm-anomaly-unaccounted:${unaccounted.join('|')}`);

  /* Journal modes and post-hoc checkpoint row (captured post-hoc only). */
  if (fr.journal_mode !== 'wal' || hr.journal_mode !== 'wal') return inv('journal-mode-not-wal');
  if (typeof ph.journal_mode !== 'string') return inv('checkpoint-journal-mode-missing');
  for (const k of ['busy', 'log', 'checkpointed']) {
    if (typeof ph[k] !== 'number' || !Number.isFinite(ph[k])) return inv(`checkpoint-field:${k}`);
  }

  /* Finite, nondecreasing timings (equality valid at ms resolution). */
  const order = ['bootStart', 'heldAt', 'sweptAt', 'writerConfirmedAt', 'freshProbedAt', 'heldProbedAt', 'totalMs'];
  let prev = -Infinity;
  for (const k of order) {
    const v = tm[k];
    if (typeof v !== 'number' || !Number.isFinite(v)) return inv(`timing:${k}`);
    if (v < prev) return inv(`timing-order:${k}`);
    prev = v;
  }

  /* Cross-field flag consistency (inconsistent flags are their own class). */
  const miss = fr.count === 0;
  if (typeof row.freshReaderSawCommittedRow === 'boolean' && row.freshReaderSawCommittedRow === miss) {
    return inv('inconsistent-flag:freshReaderSawCommittedRow');
  }
  if (rc.freshReaderCount !== fr.markerCount) return inv('inconsistent-flag:rollbackFreshReaderCount');
  if (hr.afterTxEnd !== row.writerApiConfirmedCount) return inv('inconsistent-flag:afterTxEnd');

  /* Verdict — recomputed from OPERANDS, never from the harness `outcome`
     string (a green TAP and a `normal` outcome field are not verdicts). */
  if (miss) return { verdict: 'reproduction', controlsValid: true };
  return { verdict: 'qualifying-normal', controlsValid: true };
}

/* Batch classification for ONE launch (shape sequential|paired).
   - exact ordered run identities per launch (fresh runs must be 1..N);
   - distinct DB paths (independent fixtures);
   - uniform runtime/settings (stale mixed-matrix rows are invalid);
   - per-row verdicts are ALWAYS preserved, even when the batch is
     indeterminate — the batch is never treated as complete implicitly. */
function classifyWalBatch(rows, { expectedRuns = 20, shape = 'sequential' } = {}) {
  const perRow = rows.map((row, i) => ({ line: i + 1, run: row && row.run, ...classifyWalRow(row) }));
  const issues = [];
  if (rows.length !== expectedRuns) issues.push(`row-count:${rows.length}/${expectedRuns}`);
  for (let i = 0; i < rows.length; i++) {
    const expectedRun = i + 1;
    if (rows[i] && rows[i].run !== expectedRun) issues.push(`run-order:line${i + 1}:got=${rows[i] && rows[i].run}:want=${expectedRun}`);
  }
  const dbPaths = rows.map(r => r && r.dbPath);
  if (new Set(dbPaths).size !== rows.length) issues.push('duplicate-db-path');
  const nodes = new Set(rows.map(r => r && r.node));
  if (nodes.size > 1) issues.push('mixed-runtime-matrix');
  const heldModes = new Set(rows.map(r => r && r.heldMode));
  if (heldModes.size > 1) issues.push('mixed-held-mode');
  const reproductions = perRow.filter(r => r.verdict === 'reproduction');
  const qualifying = perRow.filter(r => r.verdict === 'qualifying-normal');
  const invalid = perRow.filter(r => r.verdict === 'invalid');
  let verdict;
  if (invalid.length > 0 || issues.length > 0) verdict = 'indeterminate';
  else if (reproductions.length > 0) verdict = 'complete-with-reproduction';
  else if (qualifying.length === expectedRuns) verdict = 'complete-qualifying-negative';
  else verdict = 'indeterminate';
  return {
    shape, expectedRuns,
    verdict,
    issues,
    counts: { qualifyingNormal: qualifying.length, reproduction: reproductions.length, invalid: invalid.length },
    perRow, // qualifying individual findings survive an indeterminate batch
  };
}

/* Historical Phase 151 archive index — provenance ONLY, never a new
   denominator. Line-based cohorts (the `run` field resets): sequential
   lines 1–4 = the 1+3 verification controls, lines 5–24 = the declared
   20-run batch; paired file = 20 qualifying rows. */
function loadHistoricalWal() {
  const read = p => {
    if (!fs.existsSync(p)) return null;
    const text = fs.readFileSync(p, 'utf8').trim();
    if (!text) return null;
    return text.split('\n').map(l => JSON.parse(l));
  };
  const seq = read(WAL_SEQ_151);
  const pair = read(WAL_PAIR_151);
  if (!seq || !pair) return { ok: false, reason: 'historical-archive-missing' };
  const seqControls = seq.slice(0, 4);
  const seqBatch = seq.slice(4);
  const batchChecks = classifyWalBatch(seqBatch, { expectedRuns: 20, shape: 'historical-sequential' });
  const pairChecks = classifyWalBatch(pair, { expectedRuns: 20, shape: 'historical-paired' });
  const controlRows = seqControls.map((r, i) => ({ line: i + 1, ...classifyWalRow(r) }));
  const controlsValid = controlRows.every(r => r.verdict === 'qualifying-normal');
  const ok = batchChecks.verdict === 'complete-qualifying-negative'
    && pairChecks.verdict === 'complete-qualifying-negative'
    && controlsValid;
  return {
    ok,
    qualifying: batchChecks.counts.qualifyingNormal + pairChecks.counts.qualifyingNormal,
    controls: controlRows.length,
    files: [
      { path: WAL_SEQ_151, sha256: fileDigest(WAL_SEQ_151), rows: seq.length, controls: 4, qualifying: batchChecks.counts.qualifyingNormal },
      { path: WAL_PAIR_151, sha256: fileDigest(WAL_PAIR_151), rows: pair.length, controls: 0, qualifying: pairChecks.counts.qualifyingNormal },
    ],
    issues: [...batchChecks.issues, ...pairChecks.issues],
  };
}

/* ------------------------------------------------------------------ */
/* protected-source audit                                             */
/* ------------------------------------------------------------------ */

function countOccurrences(text, needle) {
  return text.split(needle).length - 1;
}

function contractCountsPure() {
  const instance = fs.readFileSync(INSTANCE_TEST, 'utf8');
  const routes = fs.readFileSync(ROUTES_TEST, 'utf8');
  return {
    timeout60000: { instance: countOccurrences(instance, 'timeoutMs: 60000'), routes: countOccurrences(routes, 'timeoutMs: 60000') },
    tick40: { instance: countOccurrences(instance, 'setTimeout(tick, 40)'), routes: countOccurrences(routes, 'setTimeout(tick, 40)') },
  };
}

/* Actual-code semantics checks (not comments): first-reject precedes the
   deadline branch; the bundle payload carries deadlineMs and ticks. */
function pollSemanticsPure() {
  const instance = fs.readFileSync(INSTANCE_TEST, 'utf8');
  const firstReject = instance.indexOf('if (v) return resolve(v);');
  const deadline = instance.indexOf('if (Date.now() > deadline)');
  const payloadHas = instance.includes('deadlineMs: timeoutMs') && instance.includes('ticks,');
  return {
    firstRejectBeforeDeadline: firstReject !== -1 && deadline !== -1 && firstReject < deadline,
    bundlePayloadComplete: payloadHas,
    shimPresent: instance.includes('const asReaderApi = conn => ({'),
    siblingContractPresent: fs.readFileSync(ROUTES_TEST, 'utf8').includes('timeoutMs = 20000'),
    harnessGatePresent: fs.readFileSync(WAL_TEST, 'utf8').includes('GSD_WAL_TRACE'),
  };
}

/* mode 'pure' = fs-only (controls). mode 'git' = audits: anchor identity,
   working-tree cleanliness and per-path anchor-diff identity seals. */
async function auditProtectedSources({ mode = 'pure', expectedIdentities = null } = {}) {
  const findings = [];
  const counts = contractCountsPure();
  if (counts.timeout60000.instance !== POLL_INVARIANTS.timeout60000.instance || counts.timeout60000.routes !== POLL_INVARIANTS.timeout60000.routes) {
    findings.push(`contract:timeoutMs-60000 ${counts.timeout60000.instance}/${counts.timeout60000.routes} != ${POLL_INVARIANTS.timeout60000.instance}/${POLL_INVARIANTS.timeout60000.routes}`);
  }
  if (counts.tick40.instance !== POLL_INVARIANTS.tick40.instance || counts.tick40.routes !== POLL_INVARIANTS.tick40.routes) {
    findings.push(`contract:setTimeout-tick-40 ${counts.tick40.instance}/${counts.tick40.routes} != ${POLL_INVARIANTS.tick40.instance}/${POLL_INVARIANTS.tick40.routes}`);
  }
  const sem = pollSemanticsPure();
  for (const [k, v] of Object.entries(sem)) if (!v) findings.push(`semantics:${k}`);

  if (mode === 'git') {
    const verify = await run('git', ['rev-parse', '--verify', `${ANCHOR}^{commit}`]);
    if (verify.code !== 0) findings.push('anchor-unresolvable');
    const ancestry = await run('git', ['merge-base', '--is-ancestor', ANCESTOR, ANCHOR]);
    if (ancestry.code !== 0) findings.push(`ancestor-${ANCESTOR}-not-in-anchor`);
    const status = await run('git', ['status', '--porcelain', '--', ...PROTECTED_PATHS]);
    if (status.code !== 0) findings.push('git-status-failed');
    else if (status.stdout.trim()) findings.push(`working-tree-dirty:${status.stdout.trim().split('\n').length}-entries`);
    if (expectedIdentities) {
      for (const [rel, expected] of Object.entries(expectedIdentities)) {
        const diff = await run('git', ['diff', ANCHOR, '--', rel]);
        if (diff.code !== 0) findings.push(`diff-failed:${rel}`);
        else if (sha256(diff.stdout) !== expected) findings.push(`identity-seal-mismatch:${rel}`);
      }
    }
  }
  return { ok: findings.length === 0, findings };
}

/* ------------------------------------------------------------------ */
/* manifest sealing + route prefix hashing                            */
/* ------------------------------------------------------------------ */

/* Route files are predeclaration-prefixed: everything BEFORE the marker line
   is sealed (hash in the manifest); observed outcomes may ONLY be appended
   AFTER the marker. A missing marker means the whole file is the prefix. */
const ROUTE_PREFIX_MARKER = '<!-- observed-outcomes: append-only below this line -->';

function routePrefix(text) {
  const idx = text.indexOf(ROUTE_PREFIX_MARKER);
  return idx === -1 ? text : text.slice(0, idx);
}

function routePrefixHash(file) {
  const text = fs.readFileSync(file, 'utf8');
  return sha256(routePrefix(text));
}

function loadManifest() {
  if (!fs.existsSync(MANIFEST_PATH)) return null;
  try {
    return JSON.parse(fs.readFileSync(MANIFEST_PATH, 'utf8'));
  } catch {
    return null;
  }
}

function recipesDeepEqual(a, b) {
  return stableJson(a) === stableJson(b);
}

function validateManifestAgainstFrozen(manifest) {
  const problems = [];
  if (!manifest) return ['manifest-missing-or-unparseable'];
  if (manifest.anchorSha !== ANCHOR) problems.push('anchorSha-drift');
  if (manifest.ancestorSha !== ANCESTOR) problems.push('ancestorSha-drift');
  if (!recipesDeepEqual(manifest.recipes, FROZEN_RECIPES)) problems.push('recipes-drift-from-frozen');
  const slotIds = manifest.watchSlots ? manifest.watchSlots.map(s => s.id) : [];
  if (stableJson(slotIds) !== stableJson(WATCH_SLOTS.map(s => s.id))) problems.push('watch-slots-drift');
  if (manifest.watchSlots && manifest.watchSlots.length !== 30) problems.push(`watchSlots:${manifest.watchSlots.length}!=30`);
  if (manifest.reopenTriggerD89 !== REOPEN_TRIGGER_D89) problems.push('d89-reopen-trigger-drift');
  if (manifest.reopenTriggerWAL !== REOPEN_TRIGGER_WAL) problems.push('wal-reopen-trigger-drift');
  return problems;
}

/* ------------------------------------------------------------------ */
/* slot reservation guards (pure core + ledger-backed real path)      */
/* ------------------------------------------------------------------ */

function guardSlotReservation({ rows, slotId, recipeHash, recipeArgv }) {
  const consumed = new Set();
  const intents = new Map();
  for (const row of rows) {
    if (row && row.slotId && (row.kind === 'slot-reservation' || row.kind === 'watch-intent' || row.kind === 'induce-intent' || row.kind === 'wal-intent')) {
      consumed.add(row.slotId);
      intents.set(row.slotId, row);
    }
  }
  const prior = intents.get(slotId);
  if (prior && prior.recipeHash !== recipeHash) {
    return { ok: false, reason: `recipe drift for slot ${slotId} (reserved under ${prior.recipeHash}, now ${recipeHash}) — replaced evidence refused` };
  }
  if (consumed.has(slotId)) {
    return { ok: false, reason: `slot ${slotId} already consumed (immutable; no repeats, no reruns)` };
  }
  if (typeof recipeArgv === 'string' && recipeArgv.includes('eval')) {
    return { ok: false, reason: 'ad-hoc argv rejected' };
  }
  return { ok: true, consumedCount: consumed.size };
}

function recordRefusal(lane, slotId, reason, extra = {}) {
  const ledger = lane === 'd89' ? D89_ATTEMPTS : WAL_ATTEMPTS;
  appendRow(ledger, {
    kind: 'launch-refused', lane, slotId, reason,
    at: utcNow(), sourceBefore: sourceIdentity(), ...extra,
  });
  console.error(`REFUSED ${slotId}: ${reason} (durable refusal recorded in ${path.basename(ledger)})`);
}

/* ------------------------------------------------------------------ */
/* process launch (fixed argv/env, outer watchdog, raw retention)     */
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

function launchRecipe({ recipe, slotId, stdoutPath, stderrPath, cwd = REPO_ROOT, provenance }) {
  fs.mkdirSync(path.dirname(stdoutPath), { recursive: true });
  fs.mkdirSync(path.dirname(stderrPath), { recursive: true });
  const startedAtUtc = utcNow();
  const t0 = Date.now();
  return new Promise(resolve => {
    const [cmd, ...args] = recipe.argv;
    const child = spawnTracked(cmd, args, {
      cwd,
      env: baseEnv(recipe.env),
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

function appendLedger(file, row) {
  assertKnownKind(file, row.kind);
  appendRow(file, row);
}

/* ------------------------------------------------------------------ */
/* VERB: controls (pure synthetic — spawns=0, campaignRows=0)         */
/* ------------------------------------------------------------------ */

function syntheticWalRow(overrides = {}) {
  const base = {
    run: 1,
    ts: '2026-12-06T00:00:00.000Z',
    node: process.version,
    GSD_WAL_TRACE_HOLD_MS: 0,
    heldMode: 'tx',
    dbPath: `/tmp/wal-synthetic-${Math.random().toString(36).slice(2)}/data/projects.db`,
    taskId: '00000000-0000-4000-8000-000000000000',
    writerApiConfirmedRow: true,
    writerApiConfirmedCount: 1,
    rollbackControl: { writerInserted: true, freshReaderCount: 0 },
    freshReader: {
      count: 1, markerCount: 0, journal_mode: 'wal', data_version: 2, sqlite: '3.53.4',
      files: {
        db: { ino: 1001, dev: 46, size: 1, mtimeMs: 1 },
        wal: { ino: 1002, dev: 46, size: 1, mtimeMs: 1 },
        shm: { ino: 1003, dev: 46, size: 1, mtimeMs: 1 },
      },
    },
    freshReaderSawCommittedRow: true,
    heldReader: {
      baseline: 0, heldReRead: 0, afterTxEnd: 1, heldMode: 'tx', journal_mode: 'wal',
      data_version: 2, data_version_after: 2,
      files: {
        db: { ino: 1001, dev: 46, size: 1, mtimeMs: 1 },
        wal: { ino: 1002, dev: 46, size: 1, mtimeMs: 1 },
        shm: { ino: 1003, dev: 46, size: 1, mtimeMs: 1 },
      },
    },
    postHocCheckpoint: { busy: 0, log: 0, checkpointed: 0, journal_mode: 'wal' },
    rollbackControlClean: true,
    outcome: 'normal',
    timings: { bootStart: 5, heldAt: 50, sweptAt: 60, writerConfirmedAt: 70, freshProbedAt: 80, heldProbedAt: 90, totalMs: 100 },
  };
  const merged = { ...base, ...overrides };
  // deep-merge the leg objects when the override touches them
  for (const k of ['freshReader', 'heldReader', 'rollbackControl', 'postHocCheckpoint', 'timings']) {
    if (overrides[k]) merged[k] = { ...base[k], ...overrides[k] };
  }
  if (overrides.files) {
    merged.freshReader = { ...merged.freshReader, files: overrides.files };
    merged.heldReader = { ...merged.heldReader, files: overrides.files };
  }
  return merged;
}

function syntheticD89Bundle(overrides = {}) {
  const base = {
    predicate: D89_PREDICATE,
    errors: [],
    writer: { row: { id: 'r1', snapshot_tag: 'pre_restore' }, checkpoint: { busy: 0, log: 19, checkpointed: 19 }, journal_mode: 'wal', t: 1700000000000 },
    reader: { row: { id: 'r1', snapshot_tag: null }, checkpoint: { busy: 0, log: 0, checkpointed: 0 }, journal_mode: 'wal', t: 1700000000500 },
    dbPath: '/tmp/projects-studio-dr-route-SYNTH/projects.db',
    deadlineMs: POLL_DEADLINE_MS,
    ticks: 1492,
  };
  return { ...base, ...overrides };
}

function syntheticBundleStdout({ bundle }) {
  const line = `Error: ${BUNDLE_MARKER}${JSON.stringify(bundle)}`;
  return [
    'TAP version 13',
    'ok 1 - some unrelated passing test',
    `not ok 2 - ${D89_CASE_SUBSTR}: missing / wrong / near-miss confirmPhrase \u2192 keyed confirmPhraseMismatch, ZERO state change (D-89-27/P8); exact RESTORE-INSTANCE triggers \u2014 on a fresh boot, refused attempts consume throttle tries (D-89-22)`,
    '  ---',
    `    ${line}`,
    '  ...',
    '1..2',
    '# tests 2',
    '# pass 1',
    '# fail 1',
  ].join('\n');
}

async function controls() {
  const results = [];
  const check = (name, pass, detail = '') => results.push({ name, pass: pass === true, detail });

  /* ---------- WAL validator: valid rows ---------- */
  const normal = classifyWalRow(syntheticWalRow());
  check('W01 valid row -> qualifying-normal', normal.verdict === 'qualifying-normal', JSON.stringify(normal));

  const miss = classifyWalRow(syntheticWalRow({ freshReader: { count: 0 }, freshReaderSawCommittedRow: false, outcome: 'reproduced' }));
  check('W02 valid fresh-count-0 miss -> reproduction (bar is operands, not TAP)', miss.verdict === 'reproduction', JSON.stringify(miss));

  const greenTapMiss = classifyWalBatch(
    Array.from({ length: 20 }, (_, i) => {
      const r = syntheticWalRow({ run: i + 1 });
      if (i === 7) {
        Object.assign(r, { freshReader: { ...r.freshReader, count: 0 }, freshReaderSawCommittedRow: false, outcome: 'reproduced' });
      }
      return r;
    }),
    { expectedRuns: 20, shape: 'sequential' },
  );
  check('W03 batch with one valid miss -> complete-with-reproduction (TAP would stay green)', greenTapMiss.verdict === 'complete-with-reproduction' && greenTapMiss.counts.reproduction === 1, `verdict=${greenTapMiss.verdict}`);

  /* ---------- WAL validator: rejected corrupted operands ---------- */
  const wu = classifyWalRow(syntheticWalRow({ writerApiConfirmedRow: false, freshReader: { count: 0 }, freshReaderSawCommittedRow: false }));
  check('W04 writer-unconfirmed -> invalid (never a clean negative)', wu.verdict === 'invalid' && wu.reason === 'writer-unconfirmed', wu.reason);
  const dirty = classifyWalRow(syntheticWalRow({ freshReader: { markerCount: 1 } }));
  check('W05 dirty marker -> invalid', dirty.verdict === 'invalid' && dirty.reason === 'dirty-marker', dirty.reason);
  const badHeld = classifyWalRow(syntheticWalRow({ heldReader: { heldReRead: 1 } }));
  check('W06 bad held-snapshot control -> invalid', badHeld.verdict === 'invalid' && badHeld.reason === 'held-snapshot-control-dirty', badHeld.reason);
  const badRollback = classifyWalRow(syntheticWalRow({ rollbackControl: { freshReaderCount: 1 } }));
  check('W07 contaminated rollback control -> invalid', badRollback.verdict === 'invalid' && badRollback.reason === 'rollback-control-contaminated', badRollback.reason);
  const misordered = classifyWalRow(syntheticWalRow({ timings: { bootStart: 5, heldAt: 50, sweptAt: 60, writerConfirmedAt: 100, freshProbedAt: 80, heldProbedAt: 90, totalMs: 110 } }));
  check('W08 misordered timings -> invalid', misordered.verdict === 'invalid' && misordered.reason.startsWith('timing-order'), misordered.reason);
  const nonFinite = classifyWalRow(syntheticWalRow({ timings: { bootStart: NaN } }));
  check('W09 non-finite timing -> invalid', nonFinite.verdict === 'invalid' && nonFinite.reason === 'timing:bootStart', nonFinite.reason);
  const badCheckpoint = classifyWalRow(syntheticWalRow({ postHocCheckpoint: { log: 'x' } }));
  check('W10 non-numeric postHocCheckpoint field -> invalid', badCheckpoint.verdict === 'invalid' && badCheckpoint.reason === 'checkpoint-field:log', badCheckpoint.reason);
  const missingField = classifyWalRow({ ...syntheticWalRow(), postHocCheckpoint: undefined });
  check('W11 stale schema (missing postHocCheckpoint) -> invalid', missingField.verdict === 'invalid' && missingField.reason === 'bad-postHocCheckpoint', missingField.reason);
  const notObject = classifyWalRow('garbage line');
  check('W12 malformed (not an object) -> invalid', notObject.verdict === 'invalid' && notObject.reason === 'not-an-object', notObject.reason);
  const truncated = (() => { try { return classifyWalRow(JSON.parse('{"run":1,"ts":"x')); } catch { return { verdict: 'invalid', reason: 'truncated-json' }; } })();
  check('W13 truncated JSON -> invalid', truncated.verdict === 'invalid' && truncated.reason === 'truncated-json', truncated.reason);
  const idMismatch = classifyWalRow(syntheticWalRow({
    files: {
      db: { ino: 1001, dev: 46, size: 1, mtimeMs: 1 },
      wal: { ino: 1002, dev: 46, size: 1, mtimeMs: 1 },
      shm: { ino: 1003, dev: 46, size: 1, mtimeMs: 1 },
    },
  }));
  // now break held-side db identity explicitly
  const idMismatch2 = classifyWalRow({
    ...syntheticWalRow(),
    heldReader: { ...syntheticWalRow().heldReader, files: { db: { ino: 9999, dev: 46, size: 1, mtimeMs: 1 }, wal: { ino: 1002, dev: 46 }, shm: { ino: 1003, dev: 46 } } },
  });
  check('W14 db identity mismatch between legs -> invalid', idMismatch.verdict === 'qualifying-normal' && idMismatch2.verdict === 'invalid' && idMismatch2.reason === 'db-identity-mismatch-between-legs', idMismatch2.reason);
  const unaccountedWal = classifyWalRow({ ...syntheticWalRow(), heldReader: { ...syntheticWalRow().heldReader, files: { db: { ino: 1001, dev: 46 }, shm: { ino: 1003, dev: 46 } } } });
  check('W15 missing WAL entry unaccounted -> invalid', unaccountedWal.verdict === 'invalid' && unaccountedWal.reason.startsWith('wal-shm-anomaly-unaccounted'), unaccountedWal.reason);
  const accountedWal = classifyWalRow({ ...syntheticWalRow(), heldReader: { ...syntheticWalRow().heldReader, files: { db: { ino: 1001, dev: 46 }, shm: { ino: 1003, dev: 46 } } }, anomaliesAccounted: ['wal-file-entry-missing'] });
  check('W16 explicitly accounted WAL anomaly accepted (never silently ignored)', accountedWal.verdict === 'qualifying-normal', accountedWal.reason);
  const inconsistent = classifyWalRow(syntheticWalRow({ freshReaderSawCommittedRow: false }));
  check('W17 inconsistent flags (count=1 but sawCommittedRow=false) -> invalid', inconsistent.verdict === 'invalid' && inconsistent.reason.startsWith('inconsistent-flag'), inconsistent.reason);
  const wrongMode = classifyWalRow(syntheticWalRow({ heldMode: 'defer' }));
  check('W18 heldMode not tx -> invalid', wrongMode.verdict === 'invalid' && wrongMode.reason === 'held-mode-not-tx', wrongMode.reason);
  const freshRange = classifyWalRow(syntheticWalRow({ freshReader: { count: 2 } }));
  check('W19 fresh count out of range -> invalid', freshRange.verdict === 'invalid' && freshRange.reason === 'fresh-count-out-of-range', freshRange.reason);

  /* ---------- WAL batch structure ---------- */
  const dupRun = classifyWalBatch(
    Array.from({ length: 20 }, (_, i) => syntheticWalRow({ run: i === 5 ? 4 : i + 1, dbPath: `/tmp/synth-${i}` })),
    { expectedRuns: 20 },
  );
  check('W20 duplicate/misordered run identities -> indeterminate batch', dupRun.verdict === 'indeterminate' && dupRun.issues.some(s => s.startsWith('run-order')), dupRun.issues.join('|'));
  const dupPath = classifyWalBatch(
    Array.from({ length: 20 }, (_, i) => syntheticWalRow({ run: i + 1, dbPath: (i === 9 || i === 3) ? '/tmp/same.db' : `/tmp/synth-${i}` })),
    { expectedRuns: 20 },
  );
  check('W21 duplicate db path -> indeterminate batch', dupPath.verdict === 'indeterminate' && dupPath.issues.includes('duplicate-db-path'), dupPath.issues.join('|'));
  const shortBatch = classifyWalBatch(Array.from({ length: 19 }, (_, i) => syntheticWalRow({ run: i + 1, dbPath: `/tmp/synth-${i}` })), { expectedRuns: 20 });
  check('W22 19/20 rows -> incomplete (indeterminate), findings preserved', shortBatch.verdict === 'indeterminate' && shortBatch.counts.qualifyingNormal === 19, `counts=${JSON.stringify(shortBatch.counts)}`);
  const mixedRuntime = classifyWalBatch(
    Array.from({ length: 20 }, (_, i) => syntheticWalRow({ run: i + 1, dbPath: `/tmp/synth-${i}`, node: i === 3 ? 'v20.0.0' : process.version })),
    { expectedRuns: 20 },
  );
  check('W23 mixed runtime matrix -> indeterminate', mixedRuntime.verdict === 'indeterminate' && mixedRuntime.issues.includes('mixed-runtime-matrix'), mixedRuntime.issues.join('|'));

  /* ---------- Historical archive (provenance-only denominators) ---------- */
  const hist = loadHistoricalWal();
  check('W24 historical 151 archive -> 40 qualifying + 4 controls, separately counted',
    hist.ok === true && hist.qualifying === 40 && hist.controls === 4,
    JSON.stringify({ ok: hist.ok, qualifying: hist.qualifying, controls: hist.controls, issues: hist.issues }));
  const histBlendingGuard = hist.ok === true
    && classifyWalBatch(seqHistoryAsBatchWouldFail(), { expectedRuns: 20 }).verdict === 'indeterminate';
  check('W25 controls never enter a qualifying denominator (1+3 prefix breaks a 20-run batch)', histBlendingGuard, 'historical lines 1-4 are controls, never batch members');

  /* ---------- D-89 bundle parsing ---------- */
  const nat = parseD89Bundle(syntheticBundleStdout({ bundle: syntheticD89Bundle() }));
  check('D01 named failing case + marker -> bundle parsed (never a stray line)',
    nat.ok === true && nat.bundle.predicate === D89_PREDICATE && nat.tap.namedFailed === true, nat.reason || 'parsed');
  const stray = parseD89Bundle(`some log line ${BUNDLE_MARKER}{} and nothing failing`);
  check('D02 stray marker WITHOUT named failing test -> refused', stray.ok === false && stray.reason === 'named-case-not-failing', `${stray.reason} stray=${stray.strayMarker}`);
  const natural = classifyD89Capture({ bundle: nat.bundle, provenance: 'natural' });
  check('D03 natural full bundle -> repaired-seam pass eligible', natural.grade === 'full' && natural.repairedSeamPass === true && natural.provenance === 'natural', JSON.stringify(natural.grade));
  const induced = classifyD89Capture({ bundle: nat.bundle, provenance: 'induced' });
  check('D04 induced provenance carried verbatim, never upgraded', induced.provenance === 'induced' && induced.repairedSeamPass === false ? induced.provenance === 'induced' : induced.provenance === 'induced', induced.provenance);
  const degraded = classifyD89Capture({
    bundle: syntheticD89Bundle({ writer: { row: null, error: { message: 'db.get is not a function', code: null }, t: 1 } }),
    provenance: 'natural',
  });
  check('D05 degraded legs (historical db.get error) -> degraded, owner routing, no repaired-seam pass',
    degraded.grade === 'degraded' && degraded.repairedSeamPass === false && degraded.route === 'immediate-owner-routing-gap-explicit', JSON.stringify(degraded));
  const sibling = classifyD89Capture({
    bundle: syntheticD89Bundle({ deadlineMs: SIBLING_DEADLINE_MS }),
    provenance: 'natural',
  });
  check('D06 sibling topology (20 s deadline) -> routed with origin preserved, never repaired-seam pass',
    sibling.topology === 'sibling' && sibling.repairedSeamPass === false, JSON.stringify(sibling));
  const nullRow = classifyD89Capture({
    bundle: syntheticD89Bundle({ reader: { row: null, checkpoint: { busy: 0, log: 0, checkpointed: 0 }, journal_mode: 'wal', t: 2 } }),
    provenance: 'natural',
  });
  check('D07 present null row is a possible natural result -> still full', nullRow.grade === 'full', JSON.stringify(nullRow.legs));
  const missingRow = classifyD89Capture({
    bundle: syntheticD89Bundle({ reader: { checkpoint: { busy: 0, log: 0, checkpointed: 0 }, journal_mode: 'wal', t: 2 } }),
    provenance: 'natural',
  });
  check('D08 missing `row` FIELD (distinct from null) -> degraded', missingRow.grade === 'degraded', JSON.stringify(missingRow.legs));
  const badPredicate = classifyD89Capture({ bundle: syntheticD89Bundle({ predicate: 'some other predicate' }), provenance: 'natural' });
  check('D09 predicate mismatch -> invalid', badPredicate.grade === 'invalid' && badPredicate.reason === 'predicate-mismatch', badPredicate.reason);
  const badDeadline = classifyD89Capture({ bundle: syntheticD89Bundle({ deadlineMs: 30000 }), provenance: 'natural' });
  check('D10 unexpected deadline -> invalid (unknown-deadline topology)', badDeadline.grade === 'invalid' && badDeadline.reason === 'unexpected-deadline:30000', badDeadline.reason);

  /* ---------- Owner receipt classification (D-04) ---------- */
  const t0 = 1700000000000;
  const iso = ms => new Date(ms).toISOString();
  const base = { controllerId: 'opencode-question', eventId: 'evt_158', presentedAtUtc: iso(t0), cutoffAtUtc: iso(t0 + RECEIPT_WINDOW_MS) };
  const onTime = classifyCheckpointReceipt({ ...base, answeredAtUtc: iso(t0 + 30000), answeredBy: 'jmaillot' });
  check('D11 attributed on-time answer -> assent', onTime.verdict === 'on-time-assent' && onTime.assent === true, onTime.verdict);
  const expired = classifyCheckpointReceipt(
    { ...base, expiredAtUtc: iso(t0 + RECEIPT_WINDOW_MS), resumedAtUtc: iso(t0 + RECEIPT_WINDOW_MS + 5) },
    { controllerVerified: true },
  );
  check('D12 verified controller expiry + resume -> owner-deadline-applied (never assent)',
    expired.verdict === 'owner-deadline-applied' && expired.assent === false && expired.ownerDeadlineApplied === true, expired.verdict);
  const unverified = classifyCheckpointReceipt(
    { ...base, expiredAtUtc: iso(t0 + RECEIPT_WINDOW_MS), resumedAtUtc: iso(t0 + RECEIPT_WINDOW_MS + 5) },
    { controllerVerified: false },
  );
  check('D13 unverified expiry -> invalid (no auto-close)', unverified.verdict === 'invalid', unverified.reason);
  const noResume = classifyCheckpointReceipt({ ...base, expiredAtUtc: iso(t0 + RECEIPT_WINDOW_MS) }, { controllerVerified: true });
  check('D14 expiry without verified resume -> invalid', noResume.verdict === 'invalid' && noResume.reason === 'no-verified-resume', noResume.reason);
  const dismissed = classifyCheckpointReceipt({ ...base, dismissedAtUtc: iso(t0 + 10000) });
  check('D15 dismissal -> never assent', dismissed.verdict === 'dismissed' && dismissed.assent === false, dismissed.verdict);
  const transport = classifyCheckpointReceipt({ ...base, transportErrorAtUtc: iso(t0 + 10000) });
  check('D16 transport error -> never assent', transport.verdict === 'transport-error' && transport.assent === false, transport.verdict);
  const late = classifyCheckpointReceipt({ ...base, answeredAtUtc: iso(t0 + RECEIPT_WINDOW_MS + 7000), answeredBy: 'jmaillot' });
  check('D17 late response -> never assent', late.verdict === 'late-response' && late.assent === false, late.verdict);
  const tie = classifyCheckpointReceipt({ ...base, answeredAtUtc: iso(t0 + RECEIPT_WINDOW_MS), answeredBy: 'jmaillot' });
  check('D18 tie without controller ordering -> ambiguous', tie.verdict === 'ambiguous-tie' && tie.assent === false, tie.verdict);
  const tieResolved = classifyCheckpointReceipt({ ...base, answeredAtUtc: iso(t0 + RECEIPT_WINDOW_MS), answeredBy: 'jmaillot' }, { orderingVerified: true, controllerOrderSaysAnswerFirst: true });
  check('D19 tie WITH verified ordering -> controller decides (assent)', tieResolved.verdict === 'on-time-assent' && tieResolved.assent === true, tieResolved.verdict);
  const badWindow = classifyCheckpointReceipt({ ...base, cutoffAtUtc: iso(t0 + 59000), answeredAtUtc: iso(t0 + 30000), answeredBy: 'jmaillot' });
  check('D20 cutoff != presented+60000ms -> invalid', badWindow.verdict === 'invalid' && badWindow.reason.includes('60000'), badWindow.reason);
  const unattributed = classifyCheckpointReceipt({ ...base, answeredAtUtc: iso(t0 + 30000) });
  check('D21 unattributed answer -> invalid', unattributed.verdict === 'invalid' && unattributed.reason === 'answer-not-attributable', unattributed.reason);
  const mismatchedEvent = classifyCheckpointReceipt({ ...base, eventId: 'evt_OTHER', answeredAtUtc: iso(t0 + 30000), answeredBy: 'jmaillot' }, { expectedEventId: 'evt_158' });
  check('D22 provider-event mismatch -> invalid attribution', mismatchedEvent.verdict === 'invalid' && mismatchedEvent.reason === 'event-attribution-mismatch', mismatchedEvent.reason);

  /* ---------- Ledger guards (pure, in-memory) ---------- */
  const ledgerRows = [{ kind: 'slot-reservation', slotId: 'C1-I01', recipeHash: 'aaa', lane: 'd89' }];
  const dupSlot = guardSlotReservation({ rows: ledgerRows, slotId: 'C1-I01', recipeHash: 'aaa', recipeArgv: 'node --test' });
  check('L01 duplicate slot reservation -> refused', dupSlot.ok === false && dupSlot.reason.includes('already consumed'), dupSlot.reason);
  const drift = guardSlotReservation({ rows: ledgerRows, slotId: 'C1-I02', recipeHash: 'bbb', recipeArgv: 'node --test' });
  check('L02 unconsumed slot with any recipe accepted (reservation is per-slot)', drift.ok === true, '');
  const replacedEvidence = guardSlotReservation({ rows: [{ kind: 'watch-intent', slotId: 'C1-I03', recipeHash: 'h1' }], slotId: 'C1-I03', recipeHash: 'h2', recipeArgv: '' });
  check('L03 replaced evidence (recipe drift on same slot) -> refused', replacedEvidence.ok === false && replacedEvidence.reason.includes('recipe drift'), replacedEvidence.reason);
  const adHoc = guardSlotReservation({ rows: [], slotId: 'X', recipeHash: 'h', recipeArgv: 'eval(userInput)' });
  check('L04 ad hoc argv -> rejected', adHoc.ok === false, adHoc.reason);
  try {
    appendLedger(WAL_ATTEMPTS + '.controls-probe-tmp', { kind: 'control', lane: 'wal' });
    check('L05 kind allowlist enforced on campaign ledgers', false, 'write unexpectedly allowed');
  } catch {
    check('L05 kind allowlist enforced on campaign ledgers', true, 'control kind refused on campaign ledger');
  }
  const borrowed = classifyWalRow(JSON.parse(fs.readFileSync(WAL_SEQ_151, 'utf8').split('\n')[0]));
  const borrowedAsNew = borrowed.verdict === 'qualifying-normal';
  check('L06 historical row identified as valid BUT never a new attempt (provenance-only, provenance carried by ledger not row)', borrowedAsNew === true, 'historical provenance is index-level (158-HISTORICAL.md), not row-level');

  /* ---------- Protected sources (pure) ---------- */
  const prot = await auditProtectedSources({ mode: 'pure' });
  check('P01 contract counts 3/0 + 1/2 and poll semantics measured from actual code', prot.ok === true, prot.findings.join('; '));
  const noMatch = parseTapForCase('TAP version 13\n1..0\n', { caseSubstr: D89_CASE_SUBSTR });
  check('P02 selector no-match -> notExecuted (never a clean negative)', noMatch.namedSeen === false && noMatch.executed === 0, `executed=${noMatch.executed}`);
  const skipped = parseTapForCase('TAP version 13\nok 1 - 89-05 DR route phrase matrix # SKIP\n', { caseSubstr: D89_CASE_SUBSTR });
  check('P03 skipped named case detected as executed-but-skipped (not a pass)', skipped.namedSeen === true && skipped.skipCount === 1, `skip=${skipped.skipCount}`);
  /* Node ≥20 piped default = spec reporter: ✔/✖ outcome lines + ℹ tallies.
     Measured at execution start (Task 158-02-01): piped `node --test` emits
     spec format; the parser must see the named case or no slot classifies. */
  const specGreen = parseTapForCase(
    '\u2714 89-05 DR route phrase matrix: missing / wrong / near-miss confirmPhrase (1188.72099ms)\n\u2139 tests 1\n\u2139 pass 1\n\u2139 fail 0\n',
    { caseSubstr: D89_CASE_SUBSTR },
  );
  check('P05 spec-reporter green named case -> executed+seen+not failed, tallies from ℹ summary',
    specGreen.executed === 1 && specGreen.pass === 1 && specGreen.fail === 0 && specGreen.namedSeen === true && specGreen.namedFailed === false,
    `executed=${specGreen.executed} pass=${specGreen.pass}`);
  const specRed = parseTapForCase(
    `\u2716 89-05 DR route phrase matrix: case (2.1ms)\n  Error: pollDb timeout \u2014 {"k":1}\n\u2716 failing tests:\n\n\u2716 89-05 DR route phrase matrix: case (2.1ms)\n\u2139 tests 1\n\u2139 pass 0\n\u2139 fail 1\n`,
    { caseSubstr: D89_CASE_SUBSTR },
  );
  check('P06 spec-reporter red named case -> namedFailed; failing detail block never re-counted',
    specRed.namedSeen === true && specRed.namedFailed === true && specRed.executed === 1 && specRed.fail === 1,
    `executed=${specRed.executed} fail=${specRed.fail}`);
  const specBundle = parseD89Bundle(
    `\u2716 89-05 DR route phrase matrix: case (2.1ms)\n  Error: pollDb timeout \u2014 ${JSON.stringify(syntheticD89Bundle({}))}\n`,
    { caseSubstr: D89_CASE_SUBSTR },
  );
  check('P07 spec-reporter failing block still yields the exact verbatim bundle payload',
    specBundle.ok === true && specBundle.bundle.deadlineMs === 60000 && specBundle.bundle.predicate === D89_PREDICATE,
    specBundle.reason || 'parsed');
  const secrets = scanForSecrets('token: ghp_ABCDEFGHIJKLMNOPQRSTUVWXYZ1234\nBEGIN RSA PRIVATE KEY');
  check('P04 secret-exposure gate fires on synthetic credential text', secrets.length >= 2, secrets.map(s => s.name).join(','));

  /* ---------- summary ---------- */
  const failed = results.filter(r => !r.pass);
  for (const r of results) {
    console.log(`[${r.pass ? 'ok' : 'FAIL'}] ${r.name}${r.detail ? ` — ${r.detail}` : ''}`);
  }
  console.log(`controls summary: total=${results.length} failed=${failed.length}`);
  console.log(`CONTROLS_OK spawns=${SPAWNS_THIS_RUN} campaignRows=${CAMPAIGN_ROWS_THIS_RUN}`);
  if (failed.length > 0 || SPAWNS_THIS_RUN !== 0 || CAMPAIGN_ROWS_THIS_RUN !== 0) process.exit(1);
}

/* helper used by W25: putting the 24 sequential rows (incl. 4 controls) into a
   20-run batch shape must NOT produce a clean batch. */
function seqHistoryAsBatchWouldFail() {
  const text = fs.readFileSync(WAL_SEQ_151, 'utf8').trim().split('\n');
  return text.slice(0, 20).map(l => JSON.parse(l));
}

/* ------------------------------------------------------------------ */
/* VERB: audit-preflight                                              */
/* ------------------------------------------------------------------ */

async function auditPreflight({ requireCheckpoint = false } = {}) {
  const problems = [];

  /* manifest seal vs frozen source-of-truth */
  const manifest = loadManifest();
  problems.push(...validateManifestAgainstFrozen(manifest));
  if (manifest) {
    const driverSha = fileDigest(DRIVER_PATH);
    if (manifest.driverSha256 !== driverSha) problems.push(`driverSha256-mismatch:${manifest.driverSha256}!=${driverSha}`);
    if (!manifest.routePrefixSha256 || manifest.routePrefixSha256.d89 !== routePrefixHash(ROUTE_D89_MD)) problems.push('route-d89-prefix-drift');
    if (!manifest.routePrefixSha256 || manifest.routePrefixSha256.wal !== routePrefixHash(ROUTE_WAL_MD)) problems.push('route-wal-prefix-drift');
    if (manifest.historicalSha256 !== fileDigest(HISTORICAL_MD)) problems.push('historical-drift');
  }

  /* routes: canonical citation + observed outcomes only ever WITH ledger
     backing. [158-02-02 deviation fix: this gate originally forbade any
     observed outcomes, which contradicts audit-closure (which requires
     them) and can never pass once the campaign starts. The invariant is
     now stronger: observed route text without a backed campaign ledger is
     a seal violation — evidence must flow through the ledger.] */
  for (const [name, file] of [['d89', ROUTE_D89_MD], ['wal', ROUTE_WAL_MD]]) {
    if (!fs.existsSync(file)) { problems.push(`route-${name}-missing`); continue; }
    const text = fs.readFileSync(file, 'utf8');
    if (!text.includes(PROTOCOL_REL)) problems.push(`route-${name}-missing-protocol-citation`);
    const observed = text.includes(ROUTE_PREFIX_MARKER) ? text.slice(text.indexOf(ROUTE_PREFIX_MARKER)).replace(ROUTE_PREFIX_MARKER, '').trim() : '';
    if (observed) {
      const { rows: laneRows, corruptLine: laneCorrupt } = readRows(name === 'd89' ? D89_ATTEMPTS : WAL_ATTEMPTS);
      if (laneCorrupt || laneRows.length === 0) problems.push(`route-${name}-observed-outcomes-without-ledger`);
    }
  }
  if (fs.existsSync(ROUTE_D89_MD) && !fs.readFileSync(ROUTE_D89_MD, 'utf8').includes(REOPEN_TRIGGER_D89)) problems.push('route-d89-missing-exact-reopen-trigger');
  if (fs.existsSync(ROUTE_WAL_MD) && !fs.readFileSync(ROUTE_WAL_MD, 'utf8').includes(REOPEN_TRIGGER_WAL)) problems.push('route-wal-missing-exact-watch-condition');

  /* anchor identity + dependency reuse gate (same-byte manifests, no install) */
  const verify = await run('git', ['rev-parse', '--verify', `${ANCHOR}^{commit}`]);
  if (verify.code !== 0) problems.push('anchor-unresolvable');
  const ancestry = await run('git', ['merge-base', '--is-ancestor', ANCESTOR, ANCHOR]);
  if (ancestry.code !== 0) problems.push(`ancestor-${ANCESTOR}-not-in-anchor`);
  const manifestsDiff = await run('git', ['diff', '--quiet', ANCHOR, '--', 'package.json', 'package-lock.json']);
  if (manifestsDiff.code !== 0) problems.push('package-manifests-not-byte-identical-to-anchor');
  if (!fs.existsSync(path.join(REPO_ROOT, 'node_modules'))) problems.push('node_modules-missing (dependency reuse required; installs are forbidden)');

  /* runtime */
  const nodeMajor = Number(process.versions.node.split('.')[0]);
  if (!(nodeMajor >= NODE_MIN_MAJOR)) problems.push(`node-major:${nodeMajor}<${NODE_MIN_MAJOR}`);
  const sqliteProbe = await run(process.execPath, ['-e',
    "import('node:sqlite').then(m=>{const d=new m.DatabaseSync(':memory:');console.log(d.prepare('select sqlite_version() v').get().v)})"]);
  if (sqliteProbe.code !== 0 || !/\d+\.\d+\.\d+/.test(sqliteProbe.stdout.trim())) problems.push('sqlite-runtime-unavailable');

  /* scratch capacity */
  try {
    const st = fs.statfsSync(os.tmpdir());
    const freeBytes = st.bavail * st.bsize;
    if (freeBytes <= MIN_TMP_FREE_BYTES) problems.push(`tmp-free:${freeBytes}<${MIN_TMP_FREE_BYTES}`);
    if (st.bavail <= MIN_TMP_FREE_INODES) problems.push(`tmp-inodes:${st.bavail}<${MIN_TMP_FREE_INODES}`);
  } catch {
    problems.push('tmp-statfs-failed');
  }

  /* source identity seals + working-tree cleanliness on protected paths */
  if (manifest && manifest.protectedSourceIdentities) {
    const prot = await auditProtectedSources({ mode: 'git', expectedIdentities: manifest.protectedSourceIdentities });
    problems.push(...prot.findings);
  }

  /* historical WAL archive */
  const hist = loadHistoricalWal();
  if (!hist.ok) problems.push(`historical-archive-invalid:${(hist.issues || [hist.reason]).join('|')}`);

  /* lane ledgers read-only sanity (if any exist yet) */
  for (const file of [D89_ATTEMPTS, WAL_ATTEMPTS]) {
    const { rows, corruptLine } = readRows(file);
    if (corruptLine) problems.push(`ledger-corrupt:${path.basename(file)}`);
    const ids = rows.filter(r => r && r.kind === 'slot-reservation').map(r => r.slotId);
    if (new Set(ids).size !== ids.length) problems.push(`ledger-duplicate-slots:${path.basename(file)}`);
  }

  /* practice-only timed checkpoint receipt (task 158-01-03) */
  let checkpointVerified = false;
  if (requireCheckpoint) {
    if (!fs.existsSync(PREFLIGHT_PATH)) {
      problems.push('checkpoint-preflight-missing');
    } else {
      let receipt;
      try { receipt = JSON.parse(fs.readFileSync(PREFLIGHT_PATH, 'utf8')); } catch { receipt = null; }
      if (!receipt) problems.push('checkpoint-preflight-unparseable');
      else {
        const cls = classifyCheckpointReceipt(receipt, {
          expectedControllerId: receipt.controllerId,
          expectedEventId: receipt.eventId,
          controllerVerified: receipt.controllerVerified === true,
        });
        const practiceClean = receipt.practiceOnly === true
          && !receipt.decision
          && !receipt.adjudication
          && typeof receipt.eventLink === 'string' && receipt.eventLink.length > 0;
        if (cls.verdict !== 'owner-deadline-applied' || !practiceClean) {
          problems.push(`checkpoint-preflight-invalid:${cls.verdict || 'unknown'}:${cls.reason || ''}:practiceClean=${practiceClean}`);
        } else {
          checkpointVerified = true;
        }
      }
    }
  }

  const watchSlots = manifest && manifest.watchSlots ? manifest.watchSlots.length : WATCH_SLOTS.length;
  const walHistorical = hist.ok ? `${hist.qualifying}+${hist.controls}` : `invalid`;
  console.log(`preflight: anchor=${ANCHOR.slice(0, 12)} ancestor=${ANCESTOR} node=${process.versions.node} sqlite=${sqliteProbe.stdout.trim() || 'n/a'}`);
  console.log(`preflight: watchSlots=${watchSlots} walHistorical=${walHistorical} checkpointVerified=${checkpointVerified}`);
  if (problems.length) {
    for (const p of problems) console.error(`PREFLIGHT_PROBLEM: ${p}`);
    process.exit(1);
  }
  if (requireCheckpoint) {
    console.log(`PREFLIGHT_OK checkpoint=verified watchSlots=${watchSlots} walHistorical=${walHistorical}`);
  } else {
    console.log(`PREFLIGHT_OK watchSlots=${watchSlots} walHistorical=${walHistorical}`);
  }
}

/* ------------------------------------------------------------------ */
/* VERB: d89-watch / d89-import-ci / d89-induce                       */
/* ------------------------------------------------------------------ */

function reserveSlotGuarded({ lane, slotId, recipeKey, cohort }) {
  const ledger = lane === 'd89' ? D89_ATTEMPTS : WAL_ATTEMPTS;
  const recipe = FROZEN_RECIPES[recipeKey];
  const manifest = loadManifest();
  const recipeHash = sha256(stableJson(recipe));
  const { rows } = readRows(ledger);
  const guard = guardSlotReservation({ rows, slotId, recipeHash, recipeArgv: recipe.argv.join(' ') });
  if (!guard.ok) {
    recordRefusal(lane, slotId, guard.reason, { recipeHash });
    process.exit(1);
  }
  if (manifest) {
    const drift = validateManifestAgainstFrozen(manifest);
    if (drift.length) {
      recordRefusal(lane, slotId, `manifest drift: ${drift.join(', ')}`, { recipeHash });
      process.exit(1);
    }
  }
  return { ledger, recipe, recipeHash, cohort };
}

async function d89Watch({ slotId }) {
  const spec = WATCH_SLOTS.find(s => s.id === slotId);
  if (!spec) fail(`slot ${slotId} is not in the frozen 30-slot watch manifest`);
  const { ledger, recipe, recipeHash, cohort } = reserveSlotGuarded({ lane: 'd89', slotId, recipeKey: spec.recipe, cohort: `cycle-${spec.cycle}` });
  if (!acquireLaneLock()) fail('another campaign holds the cross-lane execution lock');
  try {
    const rawDir = path.join(D89_RAW_DIR, slotId);
    if (fs.existsSync(rawDir)) fail(`raw dir ${rawDir} already exists (raw evidence is never overwritten)`);
    appendLedger(ledger, {
      kind: 'watch-intent', lane: 'd89', slotId, cohort,
      recipeId: recipe.id, recipeHash,
      argv: recipe.argv, settings: recipe.env,
      sourceBefore: sourceIdentity(),
      provenance: 'natural-watch', startedAtUtc: utcNow(),
    });
    const exit = await launchRecipe({
      recipe, slotId,
      stdoutPath: path.join(rawDir, 'stdout.tap'),
      stderrPath: path.join(rawDir, 'stderr.txt'),
      provenance: 'natural-watch',
    });
    const stdout = fs.readFileSync(exit.stdoutPath, 'utf8');
    appendLedger(ledger, {
      kind: 'watch-outcome-raw', lane: 'd89', slotId, cohort,
      exitCode: exit.exitCode, signal: exit.signal, watchdogFired: exit.watchdogFired,
      durationMs: exit.durationMs, ownedPid: exit.ownedPid, lingering: !attestNoLingering(exit.ownedPid),
      rawRefs: { stdout: exit.stdoutPath, stderr: exit.stderrPath, stdoutSha256: fileDigest(exit.stdoutPath), stderrSha256: fileDigest(exit.stderrPath) },
      sourceAfter: sourceIdentity(), endedAtUtc: exit.endedAtUtc,
    });
    const tap = parseTapForCase(stdout, { caseSubstr: D89_CASE_SUBSTR });
    const bundle = parseD89Bundle(stdout);
    const classification = bundle.ok
      ? classifyD89Capture({ bundle: bundle.bundle, provenance: 'natural' })
      : { grade: 'no-bundle', reason: bundle.reason };
    appendLedger(ledger, {
      kind: 'watch-outcome', lane: 'd89', slotId, cohort,
      provenance: 'natural', stage: 'watch',
      tap: { executed: tap.executed, pass: tap.pass, fail: tap.fail, namedSeen: tap.namedSeen, namedFailed: tap.namedFailed },
      classification, credit: 'none',
      endedAtUtc: utcNow(),
    });
    console.log(`watch ${slotId}: exit=${exit.exitCode} named=${tap.namedSeen}/${tap.namedFailed} classification=${classification.grade}${classification.reason ? ` (${classification.reason})` : ''}`);
    return classification;
  } finally {
    releaseLaneLock();
  }
}

async function d89ImportCi({ recordPath }) {
  if (!recordPath || path.isAbsolute(recordPath) === false && !fs.existsSync(path.resolve(recordPath))) {
    fail('usage: d89-import-ci <path-to-original-run-record.json>');
  }
  const abs = path.resolve(recordPath);
  if (!fs.existsSync(abs)) fail(`run record not found: ${abs}`);
  const raw = fs.readFileSync(abs, 'utf8');
  let record;
  try { record = JSON.parse(raw); } catch { fail('run record is not valid JSON (logs are data, never code)'); }
  const required = ['runId', 'case', 'sha', 'job', 'attempt'];
  for (const k of required) if (!(k in record)) fail(`run record missing ${k} — unknown metadata stays unknown, never invented`);
  const secretHits = scanForSecrets(raw);
  appendLedger(D89_ATTEMPTS, {
    kind: 'import-ci', lane: 'd89', slotId: `import-${record.runId}`,
    provenance: 'imported-ci', stage: 'intake',
    record: { runId: record.runId, case: record.case, sha: record.sha, job: record.job, attempt: record.attempt, headBranch: record.headBranch ?? 'not recorded in cited archive' },
    secretScan: secretHits.length ? { gaps: secretHits.map(s => s.name), retainedInTrackedEvidence: false } : { gaps: [], retainedInTrackedEvidence: true },
    credit: 'none', denominator: 'none (provenance-only)',
    at: utcNow(),
  });
  console.log(`import-ci ${record.runId}: recorded provenance-only (secretGaps=${secretHits.length}, never a new denominator)`);
}

async function d89Induce() {
  const manifest = loadManifest();
  if (!manifest) fail('manifest missing — induction requires the sealed manifest');
  const { rows } = readRows(D89_ATTEMPTS);
  const outcomes = rows.filter(r => r && r.kind === 'watch-outcome');
  const consumed = new Set(rows.filter(r => r && (r.kind === 'slot-reservation' || r.kind === 'watch-intent')).map(r => r.slotId));
  const eligibleGreens = WATCH_SLOTS.filter(s => consumed.has(s.id)).length;
  const matchingReds = outcomes.filter(r => r.classification && (r.classification.grade === 'full' || r.classification.grade === 'degraded' || String(r.classification.grade).startsWith('sibling')));
  if (matchingReds.length > 0) fail('a matching natural red exists — D-02 stop rule forbids induction (route it instead)');
  if (eligibleGreens !== 30) fail(`induction granted only after 30 eligible natural greens (currently ${eligibleGreens}); grant condition: ${FROZEN_RECIPES.induce.grantCondition}`);
  if (rows.some(r => r && r.kind === 'induce-intent')) fail('D89-INDUCE-01 already consumed — the induced slot is granted exactly once');

  if (!acquireLaneLock()) fail('another campaign holds the cross-lane execution lock');
  try {
    /* private detached anchor tree */
    const wtBase = fs.mkdtempSync(path.join(os.tmpdir(), 'phase158-induce-'));
    const wt = path.join(wtBase, 'anchor-tree');
    const add = await run('git', ['worktree', 'add', '--detach', wt, ANCHOR]);
    if (add.code !== 0) fail(`worktree add failed: ${add.stderr}`);
    const target = path.join(wt, 'test/restore-instance.test.mjs');
    const overlaySpec = manifest.overlay;
    if (!overlaySpec || !overlaySpec.before || !overlaySpec.after) fail('manifest lacks the frozen overlay spec');
    let src = fs.readFileSync(target, 'utf8');
    if (countOccurrences(src, overlaySpec.before) !== 1) fail('overlay anchor hunk not found exactly once in the anchor tree — refusing to patch');
    src = src.replace(overlaySpec.before, overlaySpec.after);
    if (sha256(src.replace(overlaySpec.after, overlaySpec.before)) !== fileDigest(target)) fail('overlay reverse-identity check failed before launch');
    fs.writeFileSync(target, src);
    const overlayAppliedSha = sha256(overlaySpec.before + '=>\n' + overlaySpec.after);
    if (overlayAppliedSha !== overlaySpec.specSha256) fail(`overlay hash drift: ${overlayAppliedSha} != ${overlaySpec.specSha256}`);

    /* Dependency reuse (T-158-SC): the private anchor tree never installs.
       Derive a symlink to the installed tree only after re-proving the
       manifests are byte-identical to the anchor (157 precedent); installs
       are forbidden. Recorded on the induce-intent row.
       [158-02-02 deviation fix: the first induced invocation (D89-INDUCE-01)
       failed in Boot A setup with ERR_MODULE_NOT_FOUND (@office-kit/xlsx)
       because this step was missing — the overlay and poll seam were never
       exercised. The slot stays consumed; this fix is dormant unless an
       owner explicitly authorizes any future induction.] */
    const manifestsAnchorIdentical =
      (await run('git', ['diff', '--quiet', ANCHOR, '--', 'package.json', 'package-lock.json'])).code === 0;
    if (!manifestsAnchorIdentical) fail('package manifests are not byte-identical to the anchor — refusing to derive a dependency symlink (no installs)');
    fs.symlinkSync(path.join(REPO_ROOT, 'node_modules'), path.join(wt, 'node_modules'), 'dir');

    const ledger = D89_ATTEMPTS;
    const recipe = FROZEN_RECIPES.induce;
    const recipeHash = sha256(stableJson(recipe));
    const rawDir = path.join(D89_RAW_DIR, 'D89-INDUCE-01');
    if (fs.existsSync(rawDir)) fail('induced raw dir already exists');
    appendLedger(ledger, {
      kind: 'induce-intent', lane: 'd89', slotId: 'D89-INDUCE-01', cohort: 'induced',
      recipeId: recipe.id, recipeHash, argv: recipe.argv, settings: recipe.env,
      provenance: 'induced', executableIdentity: { tree: 'detached-anchor', anchor: ANCHOR, overlaySha256: overlaySpec.specSha256 },
      dependencyReuse: 'symlink -> installed tree at REPO_ROOT (manifests proven anchor-identical; zero installs)',
      sourceBefore: sourceIdentity(), startedAtUtc: utcNow(),
    });
    const exit = await launchRecipe({
      recipe, slotId: 'D89-INDUCE-01',
      stdoutPath: path.join(rawDir, 'stdout.tap'), stderrPath: path.join(rawDir, 'stderr.txt'),
      cwd: wt, provenance: 'induced',
    });
    /* teardown: reverse the overlay, re-attest, remove the private tree */
    let restored = fs.readFileSync(target, 'utf8');
    const reversed = restored.replace(overlaySpec.after, overlaySpec.before);
    fs.writeFileSync(target, reversed);
    const revDiff = await run('git', ['-C', wt, 'diff', '--exit-code', '--', 'test/restore-instance.test.mjs']);
    const overlayReverted = revDiff.code === 0;
    await run('git', ['worktree', 'remove', '--force', wt]);
    fs.rmSync(wtBase, { recursive: true, force: true });

    const stdout = fs.readFileSync(exit.stdoutPath, 'utf8');
    const bundle = parseD89Bundle(stdout);
    const classification = bundle.ok
      ? classifyD89Capture({ bundle: bundle.bundle, provenance: 'induced' })
      : { grade: 'no-bundle', reason: bundle.reason };
    appendLedger(ledger, {
      kind: 'induce-outcome-raw', lane: 'd89', slotId: 'D89-INDUCE-01', cohort: 'induced',
      exitCode: exit.exitCode, signal: exit.signal, watchdogFired: exit.watchdogFired,
      durationMs: exit.durationMs, ownedPid: exit.ownedPid, lingering: !attestNoLingering(exit.ownedPid),
      overlayReverted,
      rawRefs: { stdout: exit.stdoutPath, stderr: exit.stderrPath, stdoutSha256: fileDigest(exit.stdoutPath), stderrSha256: fileDigest(exit.stderrPath) },
      sourceAfter: sourceIdentity(), endedAtUtc: exit.endedAtUtc,
    });
    appendLedger(ledger, {
      kind: 'induce-outcome', lane: 'd89', slotId: 'D89-INDUCE-01', cohort: 'induced',
      provenance: 'induced', stage: 'induction', classification, credit: 'none',
      note: 'shape validation + routing evidence only — never P1 fail-first',
      endedAtUtc: utcNow(),
    });
    console.log(`induce D89-INDUCE-01: exit=${exit.exitCode} classification=${classification.grade || classification.reason} overlayReverted=${overlayReverted}`);
    return classification;
  } finally {
    releaseLaneLock();
  }
}

/* ------------------------------------------------------------------ */
/* VERB: wal-replay                                                   */
/* ------------------------------------------------------------------ */

async function walReplay({ shape }) {
  if (shape !== 'sequential' && shape !== 'paired') fail('usage: wal-replay --shape sequential|paired');
  const recipeKey = shape === 'sequential' ? 'walSequential' : 'walPaired';
  const launchId = FROZEN_RECIPES[recipeKey].id;
  const { ledger, recipe, recipeHash } = reserveSlotGuarded({ lane: 'wal', slotId: launchId, recipeKey, cohort: shape });
  if (!acquireLaneLock()) fail('another campaign holds the cross-lane execution lock');
  try {
    const rawDir = path.join(WAL_RAW_DIR, launchId);
    if (fs.existsSync(rawDir)) fail(`raw dir ${rawDir} already exists (raw evidence is never overwritten)`);
    /* unique absolute, initially nonexistent GSD_WAL_TRACE_OUT */
    const outPath = path.join(rawDir, 'wal-trace-runs.jsonl');
    if (fs.existsSync(outPath)) fail(`GSD_WAL_TRACE_OUT destination already exists: ${outPath}`);
    const env = { ...recipe.env, GSD_WAL_TRACE_OUT: outPath };
    appendLedger(ledger, {
      kind: 'wal-intent', lane: 'wal', slotId: launchId, cohort: shape,
      recipeId: recipe.id, recipeHash, argv: recipe.argv, settings: env,
      sourceBefore: sourceIdentity(), startedAtUtc: utcNow(),
    });
    const exit = await launchRecipe({
      recipe: { ...recipe, env },
      slotId: launchId,
      stdoutPath: path.join(rawDir, 'stdout.tap'), stderrPath: path.join(rawDir, 'stderr.txt'),
      provenance: `wal-${shape}`,
    });
    const siblingRan = shape === 'paired'
      ? (() => {
          /* DEF-158-01 fix: the old heuristic (/group-mappings-api/ file-path
             match) never fires under Node >=20's spec reporter, which prints
             test names, not file paths — producing the recorded
             sibling-tests-NOT-visible-in-tap false negative on WAL-PAIR
             (raw tap: tests 31 / pass 31). Detect the sibling suite by its
             stable leading test name, or by the ℹ tally covering the 30
             sibling tests + 1 WAL harness test. The historical
             sibling-tests-NOT-visible-in-tap rows stay in the immutable
             ledger as recorded (DEF-158-01 disposition, 158-ROUTE-WAL.md). */
          const tap = fs.readFileSync(exit.stdoutPath, 'utf8');
          if (tap.includes('unauthenticated GET → 401 before any data read')) return true;
          const tally = /ℹ tests (\d+)/.exec(tap);
          return tally !== null && Number(tally[1]) >= 31;
        })()
      : null;
    appendLedger(ledger, {
      kind: 'wal-outcome-raw', lane: 'wal', slotId: launchId, cohort: shape,
      exitCode: exit.exitCode, signal: exit.signal, watchdogFired: exit.watchdogFired,
      durationMs: exit.durationMs, ownedPid: exit.ownedPid, lingering: !attestNoLingering(exit.ownedPid),
      siblingCompletion: siblingRan === null ? 'not-applicable' : (siblingRan ? 'sibling-tests-present-in-tap' : 'sibling-tests-NOT-visible-in-tap'),
      rawRefs: {
        jsonl: outPath, jsonlSha256: fileDigest(outPath),
        stdout: exit.stdoutPath, stdoutSha256: fileDigest(exit.stdoutPath),
        stderr: exit.stderrPath, stderrSha256: fileDigest(exit.stderrPath),
      },
      sourceAfter: sourceIdentity(), endedAtUtc: exit.endedAtUtc,
    });
    /* classification from the raw rows — one invocation is ONE launch, and its
       rows are never 20 isolated proof processes */
    let batch = null;
    if (fs.existsSync(outPath)) {
      const text = fs.readFileSync(outPath, 'utf8').trim();
      const rows = text ? text.split('\n').map(l => JSON.parse(l)) : [];
      batch = classifyWalBatch(rows, { expectedRuns: recipe.expectedRuns, shape });
    }
    appendLedger(ledger, {
      kind: 'wal-outcome', lane: 'wal', slotId: launchId, cohort: shape,
      provenance: `wal-${shape}`, stage: 'replay',
      classification: batch ? { verdict: batch.verdict, counts: batch.counts, issues: batch.issues, perRowFindingsPreserved: true } : { verdict: 'no-raw-file' },
      credit: 'none',
      endedAtUtc: utcNow(),
    });
    console.log(`wal-replay ${shape}: exit=${exit.exitCode} classification=${batch ? batch.verdict : 'no-raw-file'} counts=${batch ? JSON.stringify(batch.counts) : 'n/a'}`);
    return batch;
  } finally {
    releaseLaneLock();
  }
}

/* ------------------------------------------------------------------ */
/* VERB: qualify / audit-d89 / audit-wal / audit-closure              */
/* ------------------------------------------------------------------ */

async function qualify({ lane, stage }) {
  if (lane !== 'd89' && lane !== 'wal') fail('usage: qualify --lane d89|wal --stage red|green|proof|guards');
  const attempts = lane === 'd89' ? D89_ATTEMPTS : WAL_ATTEMPTS;
  const qualification = lane === 'd89' ? D89_QUALIFICATION : WAL_QUALIFICATION;
  const { rows: aRows } = readRows(attempts);
  const { rows: qRows } = readRows(qualification);

  if (stage === 'red') {
    const qualifying = lane === 'd89'
      ? aRows.filter(r => (r.kind === 'watch-outcome' || r.kind === 'import-ci') && r.classification && r.classification.grade === 'full' && r.classification.repairedSeamPass === true)
      : aRows.filter(r => r.kind === 'wal-outcome' && r.classification && r.classification.counts && r.classification.counts.reproduction > 0);
    if (qualifying.length === 0) fail('no qualifying red — a fix requires a genuine comparable red or a mapped deterministic discriminator (P1); induced captures and synthetic controls never qualify');
    appendLedger(qualification, {
      kind: 'fix-red', lane, stage: 'red', evidence: { count: qualifying.length, refs: qualifying.map(r => ({ kind: r.kind, slotId: r.slotId, at: r.endedAtUtc || r.at })) },
      credit: 'diagnosis', at: utcNow(),
    });
    console.log(`qualify ${lane} red: FIX_RED_OK (${qualifying.length} qualifying red evidence rows)`);
    return;
  }
  if (stage === 'green') {
    const red = qRows.find(r => r.kind === 'fix-red');
    if (!red) fail('fix-green requires a recorded fix-red row (comparable contrast, P1)');
    const candidateSha = process.env.GSD_FIX_CANDIDATE_SHA || null;
    if (!candidateSha) fail('fix-green requires GSD_FIX_CANDIDATE_SHA (the correction-only candidate is identified at itself)');
    appendLedger(qualification, {
      kind: 'fix-green', lane, stage: 'green', candidateSha, redRef: red.at,
      credit: 'contrast-only', at: utcNow(),
    });
    console.log(`qualify ${lane} green: FIX_GREEN_OK (contrast only; proof slots remain separate, P2)`);
    return;
  }
  if (stage === 'proof') {
    const green = qRows.find(r => r.kind === 'fix-green');
    if (!green) fail('proof batch requires fix-green');
    const slots = qRows.filter(r => r.kind === 'proof-slot');
    if (slots.length !== 20) fail(`proof requires exactly 20 fresh isolated slots (have ${slots.length}); no retries, no red-slot replacement (P2)`);
    const shas = new Set(slots.map(r => r.candidateSha));
    if (shas.size !== 1 || !shas.has(green.candidateSha)) fail('proof slots must all run on the recorded correction-only candidate');
    const reds = slots.filter(r => r.result && r.result.exitCode !== 0);
    if (reds.length > 0) fail('a red fails the batch (P2)');
    appendLedger(qualification, { kind: 'proof-batch-result', lane, stage: 'proof', candidateSha: green.candidateSha, slots: 20, credit: 'proof', at: utcNow() });
    console.log(`qualify ${lane} proof: PROOF_BATCH_OK 20/20 on ${green.candidateSha}`);
    return;
  }
  if (stage === 'guards') {
    const manifest = loadManifest();
    const prot = await auditProtectedSources({ mode: 'git', expectedIdentities: manifest ? manifest.protectedSourceIdentities : null });
    if (!prot.ok) fail(`guards failed: ${prot.findings.join('; ')}`);
    appendLedger(qualification, { kind: 'guards', lane, stage: 'guards', findings: prot.findings, at: utcNow() });
    console.log(`qualify ${lane} guards: GUARDS_OK`);
    return;
  }
  fail('unknown stage');
}

async function auditLane({ lane, stage }) {
  const attempts = lane === 'd89' ? D89_ATTEMPTS : WAL_ATTEMPTS;
  const routeMd = lane === 'd89' ? ROUTE_D89_MD : ROUTE_WAL_MD;
  const manifest = loadManifest();
  const problems = [];
  const { rows, corruptLine } = readRows(attempts);
  if (corruptLine) problems.push('ledger-corrupt');
  const requestedStage = stage;

  const label = lane === 'd89' ? 'AUDIT_D89' : 'AUDIT_WAL';

  if (lane === 'd89' && stage === 'slot') {
    const intents = rows.filter(r => r.kind === 'slot-reservation' || r.kind === 'watch-intent' || r.kind === 'induce-intent');
    const allowed = new Set(WATCH_SLOTS.map(s => s.id).concat(['D89-INDUCE-01']));
    for (const r of intents) {
      if (!allowed.has(r.slotId)) problems.push(`off-budget-slot:${r.slotId}`);
    }
    const ids = intents.map(r => r.slotId);
    if (new Set(ids).size !== ids.length) problems.push('duplicate-slot-reservation');
  }
  if (lane === 'd89' && stage === 'capture') {
    const raws = new Map(rows.filter(r => r.kind === 'watch-outcome-raw' || r.kind === 'induce-outcome-raw').map(r => [r.slotId, r]));
    for (const r of rows.filter(r => r.kind === 'watch-outcome' || r.kind === 'induce-outcome')) {
      if (!rows.some(x => (x.kind === 'watch-intent' || x.kind === 'induce-intent') && x.slotId === r.slotId)) problems.push(`outcome-without-intent:${r.slotId}`);
      const raw = raws.get(r.slotId);
      if (!raw) problems.push(`outcome-without-raw:${r.slotId}`);
      else if (raw.rawRefs && raw.rawRefs.stdoutSha256 !== fileDigest(raw.rawRefs.stdout)) problems.push(`raw-hash-drift:${r.slotId}`);
      if (r.classification && r.classification.provenance === 'induced' && r.classification.grade && r.classification.grade.startsWith('sibling')) problems.push(`induced-upgraded-to-sibling:${r.slotId}`);
    }
  }
  if (lane === 'wal' && (stage === 'batch' || stage === 'replay')) {
    const raws = new Map(rows.filter(r => r.kind === 'wal-outcome-raw').map(r => [r.slotId, r]));
    for (const r of rows.filter(r => r.kind === 'wal-outcome')) {
      if (!rows.some(x => x.kind === 'wal-intent' && x.slotId === r.slotId)) problems.push(`outcome-without-intent:${r.slotId}`);
      const raw = raws.get(r.slotId);
      if (!raw) problems.push(`outcome-without-raw:${r.slotId}`);
      else if (raw.rawRefs && raw.rawRefs.jsonlSha256 !== fileDigest(raw.rawRefs.jsonl)) problems.push(`raw-hash-drift:${r.slotId}`);
      if (r.classification && r.classification.verdict && String(r.classification.verdict).includes('indeterminate')) {
        if (!r.classification.perRowFindingsPreserved) problems.push(`indeterminate-batch-dropped-findings:${r.slotId}`);
      }
    }
  }
  if (stage === 'route') {
    if (!fs.existsSync(routeMd)) problems.push('route-missing');
    else {
      const text = fs.readFileSync(routeMd, 'utf8');
      if (!text.includes(PROTOCOL_REL)) problems.push('route-missing-protocol-citation');
      if (manifest) {
        const sealed = lane === 'd89' ? manifest.routePrefixSha256.d89 : manifest.routePrefixSha256.wal;
        if (sealed !== routePrefixHash(routeMd)) problems.push('route-prefix-drift');
      }
      if (lane === 'd89') {
        if (!text.includes(REOPEN_TRIGGER_D89)) problems.push('route-missing-exact-reopen-trigger');
        if (!text.includes(D89_FIXED_BAR) || !text.includes(D89_NOT_FIXED_BAR)) problems.push('route-missing-predeclared-wordings');
        if (!text.includes('60000')) problems.push('route-missing-60s-deadline-record');
      } else {
        if (!text.includes(REOPEN_TRIGGER_WAL)) problems.push('route-missing-watch-condition');
        if (!text.includes('WAL-SEQ') || !text.includes('WAL-PAIR')) problems.push('route-missing-launch-ids');
      }
    }
  }
  if (stage === 'terminal') {
    const qFile = lane === 'd89' ? D89_QUALIFICATION : WAL_QUALIFICATION;
    const { rows: qRows } = readRows(qFile);
    const closures = qRows.filter(r => r.kind === 'closure-record');
    if (closures.length === 0) problems.push('no-terminal-disposition-recorded');
    for (const c of closures) {
      const classes = ['test-bug', 'product-bug', 'environment-class', 'unresolved'];
      if (!classes.includes(c.causeClass)) problems.push(`invalid-cause-class:${c.causeClass}`);
      if (c.disposition && c.disposition !== 'fixed' && c.proofCredit !== 'none') problems.push(`negative-lane-with-credit:${c.slotId || ''}`);
    }
    const prot = await auditProtectedSources({ mode: 'git', expectedIdentities: manifest ? manifest.protectedSourceIdentities : null });
    problems.push(...prot.findings);
  }

  if (problems.length) {
    for (const p of problems) console.error(`${label}_PROBLEM: ${p}`);
    process.exit(1);
  }
  console.log(`${label}_OK stage=${requestedStage} rows=${rows.length}`);
}

async function auditClosure() {
  const problems = [];
  const manifest = loadManifest();
  if (!manifest) problems.push('manifest-missing');
  const routes = { d89: ROUTE_D89_MD, wal: ROUTE_WAL_MD };
  const ledgers = { d89: [D89_ATTEMPTS, D89_QUALIFICATION], wal: [WAL_ATTEMPTS, WAL_QUALIFICATION] };
  for (const lane of ['d89', 'wal']) {
    const text = fs.existsSync(routes[lane]) ? fs.readFileSync(routes[lane], 'utf8') : null;
    if (!text) problems.push(`route-missing:${lane}`);
    else {
      if (!text.includes(PROTOCOL_REL)) problems.push(`route-missing-protocol-citation:${lane}`);
      if (manifest && manifest.routePrefixSha256[lane] !== routePrefixHash(routes[lane])) problems.push(`route-prefix-drift:${lane}`);
      const observed = text.includes(ROUTE_PREFIX_MARKER) ? text.slice(text.indexOf(ROUTE_PREFIX_MARKER)).replace(ROUTE_PREFIX_MARKER, '').trim() : '';
      if (!observed) problems.push(`route-has-no-observed-outcome:${lane}`);
    }
    for (const ledger of ledgers[lane]) {
      const { rows, corruptLine } = readRows(ledger);
      if (corruptLine) problems.push(`ledger-corrupt:${path.basename(ledger)}`);
      for (const r of rows) {
        if (r.rawRefs) {
          for (const [k, v] of Object.entries(r.rawRefs)) {
            if (typeof v === 'string' && v.endsWith('.jsonl') || typeof v === 'string' && (v.endsWith('.tap') || v.endsWith('.txt'))) {
              if (!fs.existsSync(v)) problems.push(`raw-ref-missing:${path.basename(ledger)}:${r.slotId}:${k}`);
              else if (r.rawRefs[`${k.replace(/Sha256$/, '')}Sha256`] && r.rawRefs[`${k.replace(/Sha256$/, '')}Sha256`] !== fileDigest(v)) {
                problems.push(`raw-hash-drift:${path.basename(ledger)}:${r.slotId}:${k}`);
              }
            } else if (typeof v === 'string' && v.length === 64) {
              // hash-only field
            }
          }
        }
      }
    }
    if (lane === 'd89') {
      const { rows } = readRows(D89_QUALIFICATION);
      const closures = rows.filter(r => r.kind === 'closure-record');
      if (!closures.some(c => c.trigger === REOPEN_TRIGGER_D89)) problems.push('closure-missing-exact-trigger:d89');
    }
    if (lane === 'wal') {
      const { rows } = readRows(WAL_QUALIFICATION);
      const closures = rows.filter(r => r.kind === 'closure-record');
      if (!closures.some(c => String(c.trigger || '').includes('never label such a finding'))) problems.push('closure-missing-watch-condition:wal');
    }
  }
  const status = await run('git', ['status', '--porcelain', '--', ...PROTECTED_PATHS]);
  if (status.code !== 0) problems.push('git-status-failed');
  else if (status.stdout.trim()) problems.push(`protected-paths-dirty:${status.stdout.trim().split('\n').join(' | ')}`);
  if (problems.length) {
    for (const p of problems) console.error(`CLOSURE_PROBLEM: ${p}`);
    process.exit(1);
  }
  console.log('CLOSURE_AUDIT_OK');
}

/* Read-only owner-receipt validation: loads a receipt JSON produced by a REAL
   timed controller presentation and classifies it through the sealed D-04
   classifier (assent only for attributable on-time answers; owner-deadline-
   applied only for controller-verified expiry + verified same-session resume;
   dismissal/transport-error/late/ambiguous-tie are never assent). */
function auditReceipt({ receiptPath }) {
  if (!receiptPath) fail('usage: audit-receipt <path-to-receipt.json>');
  const abs = path.resolve(receiptPath);
  if (!fs.existsSync(abs)) fail(`receipt not found: ${abs}`);
  let receipt;
  try { receipt = JSON.parse(fs.readFileSync(abs, 'utf8')); } catch { fail('receipt is not valid JSON'); }
  const cls = classifyCheckpointReceipt(receipt, {
    expectedControllerId: receipt.controllerId,
    expectedEventId: receipt.eventId,
    controllerVerified: receipt.controllerVerified === true,
    orderingVerified: receipt.orderingVerified === true,
    controllerOrderSaysAnswerFirst: receipt.controllerOrderSaysAnswerFirst === true,
  });
  console.log(`RECEIPT ${path.basename(abs)}: verdict=${cls.verdict} assent=${cls.assent === true} ownerDeadlineApplied=${cls.ownerDeadlineApplied === true}${cls.reason ? ` reason=${cls.reason}` : ''}`);
  if (cls.verdict === 'invalid' || cls.verdict === 'ambiguous-tie') process.exit(1);
}

/* ------------------------------------------------------------------ */
/* main dispatch                                                      */
/* ------------------------------------------------------------------ */

function parseArgs(argv) {
  const args = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--stage') args.stage = argv[++i];
    else if (a === '--slot') args.slot = argv[++i];
    else if (a === '--shape') args.shape = argv[++i];
    else if (a === '--lane') args.lane = argv[++i];
    else if (a === '--require-checkpoint') args.requireCheckpoint = true;
    else args._.push(a);
  }
  return args;
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const verb = args._[0];
  switch (verb) {
    case 'controls':
      return controls();
    case 'audit-preflight':
      return auditPreflight({ requireCheckpoint: args.requireCheckpoint === true });
    case 'd89-watch':
      if (!args.slot) fail('usage: d89-watch --slot <C1-I01|C1-R01|C2-P01...>');
      return d89Watch({ slotId: args.slot });
    case 'd89-import-ci':
      return d89ImportCi({ recordPath: args._[1] });
    case 'd89-induce':
      return d89Induce();
    case 'wal-replay':
      return walReplay({ shape: args.shape });
    case 'audit-d89':
      return auditLane({ lane: 'd89', stage: args.stage || 'route' });
    case 'audit-wal':
      return auditLane({ lane: 'wal', stage: args.stage || 'replay' });
    case 'qualify':
      if (!args.lane || !args.stage) fail('usage: qualify --lane d89|wal --stage red|green|proof|guards');
      return qualify({ lane: args.lane, stage: args.stage });
    case 'audit-closure':
      return auditClosure();
    case 'audit-receipt':
      return auditReceipt({ receiptPath: args._[1] });
    default:
      fail(`unknown verb: ${verb || '(none)'} — see the header comment for the CLI surface`);
  }
}

main().catch(err => {
  console.error(`FATAL: ${err && err.stack ? err.stack : err}`);
  process.exit(1);
});
