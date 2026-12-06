#!/usr/bin/env node
/* driver.mjs — Phase 157 FLK-06 / UPL-01 diagnostics driver (upload 413 chase).
 *
 * Evidence-first tooling under PROTOCOL.md
 * (.planning/milestones/v3.23-phases/154-evidence-intake-proof-protocol/evidence/PROTOCOL.md),
 * following the Phase 155 driver architecture (D-05) without editing it.
 * This driver NEVER edits the live product tree, never edits Phase 155/156
 * helper bytes, never installs packages (T-157-SC: Node built-ins + git only),
 * never touches the default test gate, and never executes raw logs (T-157-01).
 *
 * Subcommands:
 *   diagnose --slot C1-I01      — one real, predeclared exact-case observation
 *                                 in a PRIVATE detached anchor checkout with the
 *                                 hashed capture.patch overlay applied and
 *                                 attested (removed + re-attested afterwards).
 *   audit-calibration           — read-only sealed audit of the real attempt
 *                                 [--boundary FLK-06 scopes to Plan 157-01].
 *   controls                    — synthetic positive/negative controls. NEVER
 *                                 spawns a fixture and NEVER writes an attempt
 *                                 row (control rows go to evidence/calibration.jsonl).
 *   history                     — read-only unqualified historical stage output.
 *
 * Evidence discipline (P4/P5):
 *   - append-only ledgers: evidence/attempts.jsonl (slots + diagnosis +
 *     refusals only), evidence/calibration.jsonl (control rows only);
 *   - unique intent BEFORE invocation, raw outcome metadata BEFORE
 *     interpretation; refusals retained; no automatic retry;
 *   - raw stdout/TAP/lifecycle events live in PRIVATE owner-only scratch
 *     (/tmp/opencode/phase157-raw-*); only reviewed, bounded, sanitized
 *     excerpts enter the durable ledger;
 *   - executable identity = private tree HEAD (anchor SHA) + overlay hashes;
 *   - stage classification is client-observed; lifecycle discriminator claims
 *     require a validated cross-process timestamp basis and joined
 *     attempt/child/file witnesses — ties and missing witnesses are
 *     indeterminate, never proof.
 */
import { execFile, spawn as _spawn } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const DRIVER_PATH = fileURLToPath(import.meta.url);
const DIAG_DIR = path.dirname(DRIVER_PATH);
const PHASE_DIR = path.resolve(DIAG_DIR, '..');
const EVIDENCE_DIR = path.join(PHASE_DIR, 'evidence');
const ATTEMPTS = path.join(EVIDENCE_DIR, 'attempts.jsonl');
const CALIBRATION = path.join(EVIDENCE_DIR, 'calibration.jsonl');
const PATCH_PATH = path.join(DIAG_DIR, 'capture.patch');
const ROUTE_MD = path.join(PHASE_DIR, '157-ROUTE.md');
const HISTORICAL_MD = path.join(PHASE_DIR, '157-HISTORICAL.md');
const REPO_ROOT = path.resolve(PHASE_DIR, '..', '..', '..');
const PROTOCOL_MD = path.join(REPO_ROOT, '.planning/milestones/v3.23-phases/154-evidence-intake-proof-protocol/evidence/PROTOCOL.md');

const ANCHOR = '91f0fc8f17d33a61ff33d4a0232fbc09da882537';
const CASE_NAME =
  'uploadTooLarge 413: oversize upload rejected mid-stream with its stable code, partial file unlinked, server alive';
const NAME_PATTERN = `^${CASE_NAME.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`;
const EXACT_ARGV = [
  'node', '--test', '--test-concurrency=2', '--test-timeout=120000', '--test-reporter=tap',
  `--test-name-pattern=${NAME_PATTERN}`, 'test/upload.test.mjs',
];
/* Loaded replay (C2-L01, Plan 157-02 only): historical full test set, same
   options, NO name filter — the file list is the frozen tracked expansion of
   test/*.test.mjs at the anchor, re-derived from the private anchor checkout
   and verified against 157-ROUTE.md at launch time. */
const LOADED_OPTS = ['node', '--test', '--test-concurrency=2', '--test-timeout=120000', '--test-reporter=tap'];

/* Budget (D-02/D-05, frozen in 157-ROUTE.md before the first invocation). */
const ISOLATED_CAP_PER_CYCLE = 15;
const ISOLATED_CAP_TOTAL = 30;
const SLOT_MANIFEST = [
  ...Array.from({ length: ISOLATED_CAP_PER_CYCLE }, (_, i) => ({ id: `C1-I${String(i + 1).padStart(2, '0')}`, kind: 'isolated', cycle: 1 })),
  { id: 'C2-L01', kind: 'loaded', cycle: 2 },
  ...Array.from({ length: ISOLATED_CAP_PER_CYCLE }, (_, i) => ({ id: `C2-I${String(i + 1).padStart(2, '0')}`, kind: 'isolated', cycle: 2 })),
];
const FIRST_SLOT = 'C1-I01';

/* Timestamp discipline: cross-process ordering claims need a VALIDATED shared
   wall-clock basis AND a gap of at least ORDER_MIN_GAP_MS; anything smaller
   is a tie (indeterminate). */
const ORDER_MIN_GAP_MS = 5;
const BASIS_SLACK_MS = 120;

/* Worker-side stage markers (written by diagnostics/capture.patch), in the
   exact order the original test reaches them. */
const STAGE_ORDER = ['boot-ok', 'login-ok', 'fetch-resolved', 'status-ok', 'json-ok', 'code-ok', 'error-ok', 'dir-read', 'cleanup-ok', 'health-resolved', 'health-ok'];
/* Which stage markers must be ABSENT when a given stage failed: everything
   from that stage's own completion marker onward. (A cleanup-assert failure
   legitimately carries the dir-read witness — the assertion failed, not the
   read; a health failure may legitimately carry health-resolved.) */
const absentFrom = i => STAGE_ORDER.slice(i);
const STAGE_ABSENT_ON_FAIL = {
  boot: absentFrom(0),
  login: absentFrom(1),
  fetch: absentFrom(2),
  'status-assert': absentFrom(3),
  'json-parse': absentFrom(4),
  'code-assert': absentFrom(5),
  'error-assert': absentFrom(6),
  'cleanup-assert': absentFrom(8),
  health: absentFrom(10),
};

/* Frozen digests (recorded at freeze time; audits refuse tampering). */
const PATCH_SHA256 = '450ffd572863ba0ee9f10b57881e85f653c455b9b3e795669dd6ece54ea47c4a';

/* ------------------------------------------------------------------ */
/* small helpers                                                       */
/* ------------------------------------------------------------------ */

const sha256 = v => crypto.createHash('sha256').update(v).digest('hex');
const token = v => sha256(String(v)).slice(0, 16);

function fileDigest(p) {
  try {
    return sha256(fs.readFileSync(p));
  } catch {
    return null;
  }
}

function run(cmd, args, opts = {}) {
  return new Promise((resolve, reject) => {
    execFile(cmd, args, { cwd: REPO_ROOT, timeout: 20_000, ...opts }, (err, stdout, stderr) => {
      if (err && err.code === undefined) return reject(err);
      resolve({ code: err ? (typeof err.code === 'number' ? err.code : 1) : 0, stdout, stderr });
    });
  });
}

function appendRow(file, row) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.appendFileSync(file, `${JSON.stringify(row)}\n`);
}

/* Spawn counter — the controls command must never spawn anything. */
let SPAWNS_THIS_RUN = 0;
function spawnTracked(...args) {
  SPAWNS_THIS_RUN += 1;
  return _spawn(...args);
}

/* ------------------------------------------------------------------ */
/* ledger machinery (append-only, kind-allowlisted, slot-guarded)      */
/* ------------------------------------------------------------------ */

const ATTEMPT_KINDS = new Set([
  'slot-reservation', 'launch-refused',
  'diagnosis-isolated-intent', 'diagnosis-isolated-outcome-raw', 'diagnosis-isolated-outcome',
  'diagnosis-loaded-intent', 'diagnosis-loaded-outcome-raw', 'diagnosis-loaded-outcome',
]);
const CALIBRATION_KINDS = new Set(['control']);

function assertKnownKind(manifestPath, kind) {
  const allowed = manifestPath === ATTEMPTS ? ATTEMPT_KINDS : CALIBRATION_KINDS;
  if (!allowed.has(kind)) {
    throw new Error(`row kind ${JSON.stringify(kind)} is not allowlisted for ${path.basename(manifestPath)}`);
  }
}

function appendLedgerRow(manifestPath, row) {
  assertKnownKind(manifestPath, row.kind);
  appendRow(manifestPath, row);
}

function readManifest(manifestPath) {
  if (!fs.existsSync(manifestPath)) return { rows: [] };
  const rows = [];
  for (const line of fs.readFileSync(manifestPath, 'utf8').split('\n')) {
    if (!line.trim()) continue;
    let parsed;
    try {
      parsed = JSON.parse(line);
    } catch {
      return { rows, corruptLine: true };
    }
    rows.push(parsed);
  }
  return { rows };
}

function ensureInsideEvidenceRoot(candidate, root = EVIDENCE_DIR) {
  const resolved = path.resolve(candidate);
  const rootResolved = path.resolve(root);
  if (resolved !== rootResolved && !resolved.startsWith(rootResolved + path.sep)) {
    throw new Error(`slot path escapes the evidence root: ${candidate}`);
  }
  return resolved;
}

const MANIFEST_DIGEST = sha256(JSON.stringify(SLOT_MANIFEST));

/* Slot accounting: reservations vs consumed vs refused, per D-05. Only an
   ELIGIBLE observation consumes a slot: an infrastructure-failed launch
   (boot/login/driver error) never observed the upload mechanism, so it is
   preserved as a row but leaves the slot the first launchable slot again
   (plan audit gate requires C1-I01 itself to end as the eligible
   observation). Refusals likewise never consume. */
function slotAccounting(rows) {
  const reserved = new Set(
    (rows.filter(r => r.kind === 'slot-reservation').at(-1)?.slots ?? []).map(s => s.id),
  );
  const consumed = new Set(
    rows
      .filter(r => (r.kind === 'diagnosis-isolated-outcome' || r.kind === 'diagnosis-loaded-outcome') && r.eligibility?.eligibleObservation === true)
      .map(r => r.slot),
  );
  const refused = rows.filter(r => r.kind === 'launch-refused').map(r => r.slot);
  return { reserved, consumed, refused };
}

/* Pure: the slot a serial launch may consume next (first unconsumed in
   frozen order; no replacement, no skipping). */
function nextLaunchableSlot(manifest, rows) {
  const { consumed } = slotAccounting(rows);
  for (const s of manifest) {
    if (!consumed.has(s.id)) return { slot: s, ok: true };
  }
  return { ok: false, reason: 'all reserved slots consumed — budget exhausted (P6 stop rule)' };
}

/* ------------------------------------------------------------------ */
/* TAP validation — one actual unskipped exact TAP case, never a       */
/* wrapper or a successful exit alone                                  */
/* ------------------------------------------------------------------ */

export function parseNamedTap(stdout, exitInfo = {}) {
  const lines = stdout.split('\n');
  const reasons = [];
  const escapeRe = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const okRe = new RegExp(`^ok \\d+ - ${escapeRe(CASE_NAME)}$`);
  const okSkipRe = new RegExp(`^ok \\d+ - ${escapeRe(CASE_NAME)} # SKIP`);
  const notOkRe = new RegExp(`^not ok \\d+ - ${escapeRe(CASE_NAME)}`);
  const okExact = lines.some(l => okRe.test(l.trim()));
  const okExactSkip = lines.some(l => okSkipRe.test(l.trim()));
  const notOkNamed = lines.some(l => notOkRe.test(l.trim()));
  const notOkAny = lines.some(l => l.trim().startsWith('not ok'));
  const summary = {};
  for (const l of lines) {
    const m = l.match(/^# (tests|suites|pass|fail|skipped|cancelled|todo)\s+(\d+)/);
    if (m) summary[m[1]] = Number(m[2]);
  }
  if (okExactSkip) reasons.push('named case line carries a SKIP directive');
  if (!okExact && !notOkNamed) reasons.push('exact named case line not found in TAP output (no-match or wrong selector)');
  if ((summary.tests ?? 0) < 1) reasons.push('zero-test wrapper is not an observation (# tests < 1)');
  if (exitInfo.signal) reasons.push(`process died on signal ${exitInfo.signal}`);
  return {
    namedPresent: okExact || notOkNamed,
    skipped: okExactSkip,
    failing: notOkNamed,
    anyFail: notOkAny,
    passedClean: okExact && !okExactSkip && !notOkAny && (summary.fail ?? 0) === 0 && (summary.skipped ?? 0) === 0,
    summary,
    reasons,
  };
}

/* ------------------------------------------------------------------ */
/* stage classification (client-observed; capture.patch worker marks)  */
/* ------------------------------------------------------------------ */

export function classifyStage(marks) {
  const present = new Set(marks.map(m => m.event));
  const failed = marks.find(m => m.event === 'test-failed');
  if (failed) {
    const absent = STAGE_ABSENT_ON_FAIL[failed.failedStage] ?? STAGE_ORDER;
    const inconsistent = absent.filter(s => present.has(s));
    const reached = [...STAGE_ORDER].filter(s => present.has(s)).pop() ?? null;
    const health = present.has('health-resolved')
      ? { reached: true, status: marks.find(m => m.event === 'health-resolved')?.status ?? null }
      : { reached: false, status: 'not reached' };
    return {
      outcome: 'red',
      failedStage: failed.failedStage,
      errName: failed.errName ?? null,
      errMessage: failed.errMessage ?? null,
      actualBounded: failed.actual ?? null,
      expectedBounded: failed.expected ?? null,
      reachedStage: reached,
      health,
      consistent: inconsistent.length === 0,
      inconsistentMarkers: inconsistent,
      infrastructureFailure: failed.failedStage === 'boot' || failed.failedStage === 'login',
    };
  }
  if (present.has('health-ok')) {
    const missing = STAGE_ORDER.filter(s => !present.has(s));
    return {
      outcome: 'pass',
      reachedStage: 'health-ok',
      missingStageWitnesses: missing,
      complete: missing.length === 0,
      health: { reached: true, status: marks.find(m => m.event === 'health-resolved')?.status ?? null },
    };
  }
  return { outcome: 'incomplete', reachedStage: [...STAGE_ORDER].filter(s => present.has(s)).pop() ?? null };
}

/* ------------------------------------------------------------------ */
/* cross-process timestamp basis + joined chronology                   */
/* ------------------------------------------------------------------ */

/* Validate the shared-host wall-clock basis from causal pairs that MUST be
   ordered (child boots before the harness accepts readiness; the 413 response
   bytes are queued before the client's fetch resolves). */
export function validateBasis(marks, childEvents) {
  const pairs = [];
  const bootOk = marks.find(m => m.event === 'boot-ok');
  const fetchResolved = marks.find(m => m.event === 'fetch-resolved');
  const boots = childEvents.filter(e => e.event === 'child-boot');
  const resEnds = childEvents.filter(e => e.event === 'res-end');
  if (bootOk) {
    for (const b of boots) pairs.push({ kind: 'child-boot<=boot-ok', a: b.wallMs, b: bootOk.wallMs });
  }
  if (fetchResolved && resEnds.length) {
    const lastEnd = Math.max(...resEnds.map(e => e.wallMs));
    pairs.push({ kind: 'res-end<=fetch-resolved', a: lastEnd, b: fetchResolved.wallMs });
  }
  if (pairs.length === 0) return { status: 'unavailable', pairs, inversions: 0, ties: 0 };
  const inversions = pairs.filter(p => p.a - p.b > BASIS_SLACK_MS).length;
  const ties = pairs.filter(p => Math.abs(p.a - p.b) <= ORDER_MIN_GAP_MS).length;
  if (inversions > 0) return { status: 'invalid', pairs, inversions, ties };
  return { status: ties > 0 ? 'ties-present' : 'validated', pairs, inversions, ties };
}

/* Lifecycle discriminator at the actual directory read (D-01). Compares the
   joined overflow/writer/unlink/send/read chronology and the ACTUAL leftover
   operand to distinguish pending unlink vs unlink failure vs writer ordering.
   Freeze: a determinate claim requires (a) child joined by port, (b) a
   validated-or-ties timestamp basis, (c) the ordering gap >= ORDER_MIN_GAP_MS,
   (d) the file's writer-open witness. Missing witnesses and ties are
   indeterminate — never proof of cleanup, never proof of leakage. */
export function classifyDiscriminator(marks, childEvents, basis) {
  const dirRead = marks.find(m => m.event === 'dir-read');
  if (!dirRead) return { classification: 'not-applicable-no-read', leftover: null };
  const leftover = Array.isArray(dirRead.listing) ? dirRead.listing : [];
  const readWall = dirRead.wallMs;
  const bootOk = marks.find(m => m.event === 'boot-ok');
  const port = bootOk?.base ? Number(new URL(bootOk.base).port) : null;
  const child = childEvents.find(e => e.event === 'child-boot' && e.port !== null && e.port !== undefined && Number(e.port) === port);
  const childJoined = !!child;
  const entries = leftover.map(name => {
    const inv = childEvents.find(e => e.event === 'unlink-invoked' && e.pathBasename === name);
    const cb = childEvents.find(e => e.event === 'unlink-callback' && e.pathBasename === name);
    const wOpen = childEvents.find(e => e.event === 'writer-open-requested' && e.pathBasename === name);
    const wDest = childEvents.filter(e => (e.event === 'writer-destroy' || e.event === 'writer-close' || e.event === 'writer-error') && e.pathBasename === name);
    const ev = { fileToken: token(name), writerOpenWitnessed: !!wOpen, writerEvents: wDest.map(e => e.event) };
    if (!inv) return { ...ev, class: 'indeterminate-missing-witness', why: 'no unlink-invoked witness for a leftover file' };
    if (!cb) {
      const gap = readWall - inv.wallMs;
      if (gap >= ORDER_MIN_GAP_MS && basis.status !== 'invalid') return { ...ev, class: 'unlink-pending-at-read', unlinkGapMs: gap };
      return { ...ev, class: 'indeterminate-tie', unlinkGapMs: gap, why: 'no unlink callback and ordering gap is a tie (or basis invalid)' };
    }
    const gap = readWall - cb.wallMs;
    if (Math.abs(gap) < ORDER_MIN_GAP_MS || basis.status === 'invalid') {
      return { ...ev, class: 'indeterminate-tie', unlinkGapMs: gap, errCode: cb.errCode ?? null, why: 'callback ordering is a timestamp tie (or basis invalid)' };
    }
    if (cb.errCode) return { ...ev, class: 'unlink-failed', unlinkGapMs: gap, errCode: cb.errCode };
    if (!wOpen) return { ...ev, class: 'indeterminate-missing-witness', unlinkGapMs: gap, errCode: null, why: 'callback-before-read claimed without the writer-open witness (guessed order rejected)' };
    return { ...ev, class: 'unlink-callback-before-read-leftover', unlinkGapMs: gap, errCode: null };
  });
  if (leftover.length === 0) {
    const unlinks = childEvents.filter(e => e.event === 'unlink-invoked');
    const cbs = childEvents.filter(e => e.event === 'unlink-callback');
    return {
      classification: 'no-leftover', leftover, childJoined,
      witnesses: { unlinkInvoked: unlinks.length, unlinkCallbacks: cbs.length, writerOpens: childEvents.filter(e => e.event === 'writer-open-requested').length },
    };
  }
  const classes = entries.map(e => e.class);
  const determinate = classes.every(c => !c.startsWith('indeterminate'));
  return {
    classification: !childJoined ? 'indeterminate-child-not-joined'
      : basis.status === 'invalid' ? 'indeterminate-basis-invalid'
        : determinate ? classes[0] : 'indeterminate',
    perFile: entries, leftover, childJoined,
    basisStatus: basis.status,
  };
}

/* Credit guard: historical observations (including the same-SHA tag green)
   are provenance only — they can never make an attempt eligible. */
export function creditClass(row) {
  if (row.source === 'historical' || row.source === 'ci' || row.source === 'tag-green') return 'none';
  if (row.countsToward === 'green-proof(P2)' && row.kind !== 'proof-slot-outcome') return 'none';
  return row.countsToward ?? 'none';
}

/* ------------------------------------------------------------------ */
/* offline historical comparison (D-07) — pure, no fixture, no ledger  */
/*                                                                     */
/* Separates STAGE classification (what the excerpt proves: which      */
/* client-observed stage failed and which passed before it) from the   */
/* LIFECYCLE discriminator (which the excerpt CANNOT run: pending      */
/* unlink vs unlink failure vs callback-before-read require different  */
/* joined server-side observations the excerpt does not contain).      */
/* ------------------------------------------------------------------ */

export function compareHistoricalToCaptured(histCoords, captured) {
  const conflations = [];
  /* Coordinate separation: the CI red SHA and the anchor treeHead are
     different execution coordinates and must never be equated, even though
     the upload seam bytes are identical at both. */
  if (captured.treeHead === histCoords.redSha) {
    conflations.push('anchor treeHead equals the CI red SHA — the CI coordinate was conflated with the anchor coordinate');
  }
  if (histCoords.redSha === histCoords.greenSha && captured.treeHead === histCoords.redSha) {
    conflations.push('the captured treeHead equals the shared CI SHA — the CI coordinate was conflated with the anchor coordinate');
  }
  if (captured.source !== 'captured-attempt') {
    conflations.push(`captured outcome source ${JSON.stringify(captured.source)} is not a captured attempt (historical/CI credit)`);
  }
  const stageCompare = {
    historical: {
      failingStage: histCoords.failingStage,
      assertionShape: histCoords.assertionShape,
      operandShape: histCoords.operandShape,
      health: histCoords.healthReached ? 'reached' : 'not reached (no health request exists on the failing path)',
      stagesProvenPassedBefore: histCoords.stagesProvenPassedBefore,
    },
    captured: {
      stage: captured.stageOutcome === 'pass' ? `pass@${captured.reachedStage}` : `red@${captured.failedStage}`,
      operandShape: captured.leftoverCount === 0 ? 'no leftover file (files/ empty at the read)' : `${captured.leftoverCount} leftover file(s)`,
      health: captured.healthReached ? 'reached' : 'not reached',
      treeHead: captured.treeHead,
    },
  };
  /* The three lifecycle alternatives need DIFFERENT joined observations;
     the client-side excerpt distinguishes none of them (freeze). */
  const lifecycleAlternatives = [
    'unlink-pending-at-read (fire-and-forget unlink still in flight at the read)',
    'unlink-failed (callback delivered an error)',
    'unlink-callback-before-read-leftover (writer/stream ordering)',
  ];
  return {
    conflations,
    stageCompare,
    lifecycleFromExcerptAllowed: false,
    lifecycleAlternativesRequiredEvidence: lifecycleAlternatives,
    limits: [
      'the historical excerpt classifies the failing STAGE only; no lifecycle mechanism is claimable from it',
      'the CI red coordinate (55e62896, GH runners, node v24.22.3, CI load) and the anchor coordinate (91f0fc8f, local, node v24.21.0) differ in environment even where seam bytes are identical',
      'a captured PASS at the anchor does NOT disprove the historical mechanism (frozen criteria: greens never disprove); it establishes only that the mechanism did not manifest under the frozen local conditions of that invocation',
      'the same-SHA tag green is provenance only (P4/D-04): it never relabels the red and never qualifies an attempt',
      'ambiguous joins (timestamp ties, absent callbacks, unjoined child) stay indeterminate even when captured',
    ],
  };
}

/* ------------------------------------------------------------------ */
/* capture preload (embedded; written to PRIVATE scratch per run,      */
/* loaded via NODE_OPTIONS --import by the test process AND the        */
/* server child it spawns — the helper inherits process.env).          */
/* Passive observation only: original functions always run with the    */
/* original arguments; no listener is added to any request stream      */
/* (IncomingMessage.emit is observed, not subscribed).                 */
/* ------------------------------------------------------------------ */

const PRELOAD_SOURCE = `/* phase157 capture preload — written to private scratch by diagnostics/driver.mjs */
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';

const dir = process.env.GSD_157_TRACE_DIR;
const isServer = process.argv[1] && path.basename(process.argv[1]) === 'server.js';
const role = isServer ? 'child' : 'worker';
const file = dir ? path.join(dir, \`events-\${role}-\${process.pid}.jsonl\`) : null;
let dataEvents = 0;
const DATA_CAP = 4000;

function rec(event, data = {}) {
  if (!file) return;
  try {
    fs.appendFileSync(file, JSON.stringify({ role, event, pid: process.pid, wallMs: Date.now(), monoNs: process.hrtime.bigint().toString(), ...data }) + '\\n');
  } catch { /* observation must never alter semantics */ }
}

rec(role === 'child' ? 'child-boot' : 'worker-boot', {
  ppid: process.ppid,
  port: role === 'child' && process.env.PORT ? String(process.env.PORT) : null,
  dataDirBasename: role === 'child' && process.env.DATA_DIR ? path.basename(process.env.DATA_DIR) : null,
  startedBy: role === 'child' ? 'test-helper' : 'node-test',
});

if (role === 'child') {
  const origWrite = fs.createWriteStream;
  fs.createWriteStream = function (...args) {
    const stream = origWrite.apply(this, args);
    try {
      const p = args[0];
      const bn = typeof p === 'string' ? path.basename(String(p)) : null;
      rec('writer-open-requested', { pathBasename: bn, flags: String(args[1] ?? 'w') });
      stream.once('open', () => rec('writer-open', { pathBasename: bn }));
      stream.once('finish', () => rec('writer-finish', { pathBasename: bn }));
      stream.once('close', () => rec('writer-close', { pathBasename: bn }));
      stream.once('error', (e) => rec('writer-error', { pathBasename: bn, code: e && e.code }));
      stream.once('destroy', () => rec('writer-destroy', { pathBasename: bn }));
    } catch { /* observation must never alter semantics */ }
    return stream;
  };
  const origUnlink = fs.unlink;
  fs.unlink = function (...args) {
    try {
      const p = args[0];
      const bn = typeof p === 'string' ? path.basename(String(p)) : null;
      rec('unlink-invoked', { pathBasename: bn });
      if (args.length && typeof args[args.length - 1] === 'function') {
        const cb = args[args.length - 1];
        args[args.length - 1] = function (err) {
          rec('unlink-callback', { pathBasename: bn, errCode: err ? (err.code || 'ERR') : null });
          return cb.apply(this, arguments);
        };
      }
    } catch { /* observation must never alter semantics */ }
    return origUnlink.apply(this, args);
  };
  const origEnd = http.ServerResponse.prototype.end;
  http.ServerResponse.prototype.end = function (...args) {
    try {
      const chunk = args[0];
      const bytes = typeof chunk === 'string' ? Buffer.byteLength(chunk) : Buffer.isBuffer(chunk) ? chunk.length : null;
      const head = typeof chunk === 'string' ? chunk.slice(0, 120) : Buffer.isBuffer(chunk) ? chunk.subarray(0, 120).toString('utf8') : null;
      rec('res-end', { status: this.statusCode, bytes, head });
    } catch { /* observation must never alter semantics */ }
    return origEnd.apply(this, args);
  };
  const origEmit = http.IncomingMessage.prototype.emit;
  http.IncomingMessage.prototype.emit = function (event, ...rest) {
    try {
      if (event === 'end') rec('req-end', {});
      else if (event === 'error') rec('req-error', { code: rest[0] && rest[0].code });
      else if (event === 'close') rec('req-close', {});
      else if (event === 'data') {
        if (dataEvents < DATA_CAP) { dataEvents++; const c = rest[0]; rec('req-data', { len: c ? c.length : null }); }
        else if (dataEvents === DATA_CAP) { dataEvents++; rec('req-data-truncated', { cap: DATA_CAP }); }
      }
    } catch { /* observation must never alter semantics */ }
    return origEmit.call(this, event, ...rest);
  };
}
`;

/* ------------------------------------------------------------------ */
/* private detached anchor tree lifecycle (D-07)                       */
/* ------------------------------------------------------------------ */

function envFingerprint() {
  return {
    node: process.version,
    platform: `${os.platform()}-${os.release()}`,
    cpus: os.cpus().length,
    loadavg1m: Number(os.loadavg()[0].toFixed(2)),
    npm: null, // recorded by preflight in the ledger row notes when available
  };
}

async function createAnchorTree(rawDir) {
  const treeDir = path.join(rawDir, 'anchor-tree');
  const made = await run('git', ['worktree', 'add', '--detach', treeDir, ANCHOR]);
  if (made.code !== 0) return { ok: false, why: `git worktree add failed: ${made.stderr.trim().slice(0, 300)}` };
  return { ok: true, treeDir };
}

async function removeAnchorTree(treeDir) {
  if (!treeDir) return;
  await run('git', ['worktree', 'remove', '--force', treeDir]);
  await run('git', ['worktree', 'prune']);
}

async function attestTree(treeDir) {
  const head = await run('git', ['-C', treeDir, 'rev-parse', 'HEAD']);
  const headOk = head.stdout.trim() === ANCHOR;
  const diff = await run('git', ['-C', treeDir, 'diff', '--exit-code', ANCHOR, '--', '.', ':(exclude).planning']);
  const status = await run('git', ['-C', treeDir, 'status', '--porcelain']);
  return {
    headOk,
    diffClean: diff.code === 0,
    untrackedClean: status.stdout.trim() === '',
    untrackedList: status.stdout.trim().slice(0, 400) || null,
    why: !headOk ? `HEAD ${head.stdout.trim()} != anchor` : null,
  };
}

async function expandLoadedFiles(treeDir) {
  const ls = await run('git', ['-C', treeDir, 'ls-files', 'test/*.test.mjs']);
  return ls.stdout.split('\n').filter(Boolean).sort();
}

/* Runtime-artifact preflight (T-157-SC): a detached anchor worktree carries
   no node_modules (ignored files do not follow worktrees), so a bare launch
   dies with ERR_MODULE_NOT_FOUND at boot — infrastructure, not evidence.
   Derivation rule (frozen): symlink the main checkout's node_modules into the
   private tree ONLY when package.json + package-lock.json are byte-identical
   between the anchor and HEAD. NEVER install; NEVER move a pin; refuse
   otherwise. */
async function preflightNodeModules(treeDir, overlay) {
  const manifestClean = await run('git', ['diff', '--exit-code', ANCHOR, 'HEAD', '--', 'package.json', 'package-lock.json']);
  if (manifestClean.code !== 0) {
    return { ok: false, why: 'dependency manifests differ between anchor and HEAD — no safe node_modules derivation without an install (forbidden)' };
  }
  const mainNm = path.join(REPO_ROOT, 'node_modules');
  if (!fs.existsSync(path.join(mainNm, '@office-kit', 'xlsx'))) {
    return { ok: false, why: 'main checkout lacks node_modules/@office-kit/xlsx — runtime artifacts cannot be derived; owner decision required (no installs allowed)' };
  }
  fs.symlinkSync(mainNm, path.join(treeDir, 'node_modules'), 'dir');
  overlay.nodeModules = {
    derived: 'symlink -> main checkout node_modules',
    basis: 'package.json + package-lock.json byte-identical anchor..HEAD',
    install: 'none', pinsMoved: 'none',
  };
  return { ok: true };
}

/* ------------------------------------------------------------------ */
/* diagnose --slot <ID> — one real predeclared observation             */
/* ------------------------------------------------------------------ */

async function cmdDiagnose(args = []) {
  const slotIdx = args.indexOf('--slot');
  if (slotIdx === -1 || !args[slotIdx + 1]) {
    console.error('usage: driver.mjs diagnose --slot C1-I01');
    process.exit(2);
  }
  const slotId = args[slotIdx + 1];
  const spec = SLOT_MANIFEST.find(s => s.id === slotId);
  if (!spec) {
    console.error(`FATAL: slot ${slotId} is not in the frozen manifest — refusing (no automatic retry, no replacement slot)`);
    process.exit(1);
  }

  const rows0 = readManifest(ATTEMPTS).rows;
  /* Frozen reservations must exist before any real invocation (D-05) and must
     match the frozen manifest bytes — no post-hoc budget adjustment. */
  const reservations = rows0.filter(r => r.kind === 'slot-reservation');
  if (reservations.length === 0) {
    appendLedgerRow(ATTEMPTS, {
      kind: 'slot-reservation', wall: new Date().toISOString(),
      manifest: SLOT_MANIFEST, manifestDigest: MANIFEST_DIGEST,
      frozenBy: '157-ROUTE.md (D-02/D-05): 15 isolated C1 + loaded C2-L01 + 15 isolated C2; serial, no replacement; stop at mechanism proved | discriminator disproved | exhaustion',
      countsToward: 'reserved-only (no credit until an outcome row exists)',
    });
  } else if (reservations.length > 1 || reservations[0].manifestDigest !== MANIFEST_DIGEST) {
    console.error('FATAL: slot reservation manifest changed or duplicated — predeclaration is immutable');
    process.exit(1);
  }
  const rows = readManifest(ATTEMPTS).rows;
  const { consumed } = slotAccounting(rows);
  if (consumed.has(slotId)) {
    console.error(`FATAL: slot ${slotId} already consumed (immutable, no rerun)`);
    process.exit(1);
  }
  const next = nextLaunchableSlot(SLOT_MANIFEST, rows);
  if (!next.ok || next.slot.id !== slotId) {
    console.error(`FATAL: serial order violated — next launchable slot is ${next.ok ? next.slot.id : 'none'}; refused ${slotId}`);
    appendLedgerRow(ATTEMPTS, { kind: 'launch-refused', slot: slotId, reason: `serial order: expected ${next.ok ? next.slot.id : 'none'}`, wall: new Date().toISOString(), countsToward: 'none (refusal)' });
    process.exit(1);
  }

  const rawDir = fs.mkdtempSync('/tmp/opencode/phase157-raw-');
  fs.chmodSync(rawDir, 0o700); // owner-only (T-157-02)
  const marksFile = path.join(rawDir, 'worker-marks.jsonl');
  const stdoutFile = path.join(rawDir, 'attempt-stdout.tap');
  const stderrFile = path.join(rawDir, 'attempt-stderr.log');
  const patchCopy = path.join(rawDir, 'applied-capture.patch');
  fs.copyFileSync(PATCH_PATH, patchCopy);
  const preloadPath = path.join(rawDir, 'capture-preload.mjs');
  fs.writeFileSync(preloadPath, PRELOAD_SOURCE);
  fs.chmodSync(preloadPath, 0o600);

  const overlay = { patchSha256: fileDigest(PATCH_PATH), preloadSha256: sha256(PRELOAD_SOURCE), env: envFingerprint() };
  let treeDir = null;
  let refused = null;

  try {
    /* Anchor invariant (D-07): private detached checkout at the anchor. */
    const made = await createAnchorTree(rawDir);
    if (!made.ok) refused = made.why;
    if (!refused) {
      treeDir = made.treeDir;
      const pre = await attestTree(treeDir);
      if (!pre.headOk || !pre.diffClean || !pre.untrackedClean) {
        refused = `anchor tree pre-attestation failed: ${JSON.stringify({ ...pre, why: undefined })}`;
      }
    }
    /* Preflight the exact runner inputs on the anchor bytes. */
    if (!refused) {
      const loadedFiles = await expandLoadedFiles(treeDir);
      if (!loadedFiles.includes('test/upload.test.mjs')) refused = 'anchor tree does not contain test/upload.test.mjs';
      overlay.loadedFileCount = loadedFiles.length;
      overlay.loadedFileListSha256 = sha256(loadedFiles.join('\n'));
      overlay.loadedFileList = loadedFiles; // frozen tracked expansion (C2-L01 uses it verbatim)
    }
    if (!refused) {
      const nm = await preflightNodeModules(treeDir, overlay);
      if (!nm.ok) refused = nm.why;
    }
    if (!refused && fileDigest(PATCH_PATH) !== PATCH_SHA256) refused = `capture.patch sha ${fileDigest(PATCH_PATH)} != frozen ${PATCH_SHA256}`;

    /* Refusals are durable outcomes too (P5) — persist and stop. */
    if (refused) {
      appendLedgerRow(ATTEMPTS, {
        kind: 'launch-refused', slot: slotId, reason: refused, wall: new Date().toISOString(),
        rawStorage: `${rawDir} (private, non-durable scratch)`, countsToward: 'none (refusal; reservation stays unconsumed)',
        slotRemainsEligible: true,
      });
      console.error(`LAUNCH_REFUSED slot=${slotId}: ${refused}`);
      process.exit(1);
    }

    /* Apply the overlay and attest the EXACT changed hunk set. */
    const apply = await run('git', ['-C', treeDir, 'apply', '--whitespace=nowarn', patchCopy]);
    if (apply.code !== 0) {
      appendLedgerRow(ATTEMPTS, { kind: 'launch-refused', slot: slotId, reason: `patch apply failed: ${apply.stderr.trim().slice(0, 200)}`, wall: new Date().toISOString(), countsToward: 'none (refusal)', slotRemainsEligible: true });
      console.error(`LAUNCH_REFUSED slot=${slotId}: patch apply failed`);
      process.exit(1);
    }
    const observedDiff = await run('git', ['-C', treeDir, 'diff', '--', 'test/upload.test.mjs']);
    const observedDeltaExact = observedDiff.stdout === fs.readFileSync(PATCH_PATH, 'utf8');
    if (!observedDeltaExact) {
      await run('git', ['-C', treeDir, 'checkout', '--', 'test/upload.test.mjs']);
      appendLedgerRow(ATTEMPTS, { kind: 'launch-refused', slot: slotId, reason: 'applied diff does not byte-match capture.patch (exact changed-hunk attestation failed)', wall: new Date().toISOString(), countsToward: 'none (refusal)', slotRemainsEligible: true });
      console.error(`LAUNCH_REFUSED slot=${slotId}: applied diff != capture.patch`);
      process.exit(1);
    }

    /* Unique intent BEFORE invocation. */
    appendLedgerRow(ATTEMPTS, {
      kind: `${spec.kind === 'loaded' ? 'diagnosis-loaded' : 'diagnosis-isolated'}-intent`,
      slot: slotId, cycle: spec.cycle, argv: spec.kind === 'loaded' ? [...LOADED_OPTS, ...overlay.loadedFileList] : EXACT_ARGV,
      treeHead: ANCHOR, anchorDiffClean: true,
      overlayHashes: { patch: overlay.patchSha256, preload: overlay.preloadSha256 },
      changedHunkAttestation: observedDiff.stdout ? sha256(observedDiff.stdout) : null,
      env: overlay.env, rawDir, wall: new Date().toISOString(),
      selector: spec.kind === 'loaded' ? 'none (historical full set, no name filter)' : NAME_PATTERN,
      discriminator: 'joined overflow/writer/unlink/send/read chronology vs the actual leftover operand; freeze per 157-ROUTE.md',
      countsToward: 'diagnosis-budget(P6)', proofCredit: 'none',
    });

    const argv = spec.kind === 'loaded' ? [...LOADED_OPTS, ...overlay.loadedFileList] : EXACT_ARGV;
    const env = {
      ...process.env,
      NODE_OPTIONS: [process.env.NODE_OPTIONS, `--import ${preloadPath}`].filter(Boolean).join(' '),
      GSD_157_TRACE_DIR: rawDir,
      GSD_157_TRACE_JSONL: marksFile,
    };
    const startedWall = new Date().toISOString();
    const startedMs = Date.now();
    const exit = await new Promise(resolve => {
      const child = spawnTracked(process.execPath, argv.slice(1), {
        cwd: treeDir, env,
        stdio: ['ignore', fs.openSync(stdoutFile, 'w'), fs.openSync(stderrFile, 'w')],
      });
      const timer = setTimeout(() => child.kill('SIGKILL'), spec.kind === 'loaded' ? 1_200_000 : 240_000).unref();
      child.once('exit', (code, signal) => { clearTimeout(timer); resolve({ code: code ?? null, signal: signal ?? null }); });
    });
    const durationMs = Date.now() - startedMs;

    /* Remove the overlay FIRST, then attest teardown (D-07). The derived
       node_modules symlink is driver scratch (not anchor content): unlink it
       BEFORE attestation so the tree is compared to the anchor exactly.
       fs.rmSync never follows symlinks — the main checkout's node_modules is
       untouched. */
    await run('git', ['-C', treeDir, 'checkout', '--', 'test/upload.test.mjs']);
    fs.rmSync(path.join(treeDir, 'node_modules'), { force: true, recursive: true });
    const post = await attestTree(treeDir);
    const teardownClean = post.headOk && post.diffClean && post.untrackedClean;
    await removeAnchorTree(treeDir);
    treeDir = null;

    /* Raw outcome metadata BEFORE interpretation. */
    const rawRows = {};
    for (const f of fs.readdirSync(rawDir)) {
      if (f.startsWith('events-') || f === 'worker-marks.jsonl') rawRows[f] = fileDigest(path.join(rawDir, f));
    }
    appendLedgerRow(ATTEMPTS, {
      kind: `${spec.kind === 'loaded' ? 'diagnosis-loaded' : 'diagnosis-isolated'}-outcome-raw`,
      slot: slotId, cycle: spec.cycle,
      exitCode: exit.code, signal: exit.signal, durationMs,
      stdoutSha256: fileDigest(stdoutFile), stderrSha256: fileDigest(stderrFile),
      stdoutBytes: fs.statSync(stdoutFile).size,
      eventFileSha256: rawRows,
      rawStorage: `${rawDir} (private, non-durable scratch, mode 0700)`,
      teardownAttestation: teardownClean ? 'clean — overlay removed, tree diff clean vs anchor, no untracked files' : `NOT CLEAN: ${JSON.stringify({ ...post, why: undefined })}`,
      wall: new Date().toISOString(),
    });

    /* ---------------- interpretation ---------------- */
    const stdout = fs.readFileSync(stdoutFile, 'utf8');
    const tap = parseNamedTap(stdout, { code: exit.code, signal: exit.signal });
    const marks = [];
    for (const line of fs.existsSync(marksFile) ? fs.readFileSync(marksFile, 'utf8').split('\n') : []) {
      if (!line.trim()) continue;
      try { marks.push(JSON.parse(line)); } catch { /* truncated tail */ }
    }
    const childEvents = [];
    for (const f of fs.readdirSync(rawDir)) {
      if (!f.startsWith('events-child-') || !f.endsWith('.jsonl')) continue;
      for (const line of fs.readFileSync(path.join(rawDir, f), 'utf8').split('\n')) {
        if (!line.trim()) continue;
        try { childEvents.push(JSON.parse(line)); } catch { /* truncated tail */ }
      }
    }
    const basis = validateBasis(marks, childEvents);
    const stage = classifyStage(marks);
    const disc = classifyDiscriminator(marks, childEvents, basis);

    /* Eligibility: ONE actual unskipped exact TAP case; boot/login/driver
       failures are infrastructure, not upload reds; a failed teardown
       attestation or inconsistent stage marks make the launch
       capture-invalid (preserved, non-consuming — never masked). */
    const infrastructureFailure = stage.outcome === 'red' && stage.infrastructureFailure === true;
    const captureInvalid = !infrastructureFailure && (!teardownClean || stage.consistent === false);
    const eligibility = {
      oneUnskippedExactCase: tap.namedPresent && !tap.skipped,
      isolatedShape: spec.kind === 'isolated' ? (tap.summary.tests ?? 0) === 1 : (tap.summary.tests ?? 0) > 1,
      infrastructureFailure,
      captureInvalid,
      eligibleObservation: tap.namedPresent && !tap.skipped && !infrastructureFailure && !captureInvalid && teardownClean && stage.consistent !== false,
    };

    /* Sanitized durable excerpts: uuid filenames and ports become tokens. */
    const sanitize = s => String(s)
      .replace(/:\d{4,5}\//g, ':<port>/')
      .replace(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/gi, b => `<file:${token(b)}>`);
    const fileTokens = {};
    for (const name of disc.leftover ?? []) fileTokens[token(name)] = '<leftover-filename>';
    const outcomeRow = {
      kind: `${spec.kind === 'loaded' ? 'diagnosis-loaded' : 'diagnosis-isolated'}-outcome`,
      slot: slotId, cycle: spec.cycle, wall: new Date().toISOString(),
      exitCode: exit.code, signal: exit.signal, durationMs,
      treeHead: ANCHOR, anchorDiffClean: true,
      overlayHashes: { patch: overlay.patchSha256, preload: overlay.preloadSha256 },
      tap: { namedPresent: tap.namedPresent, skipped: tap.skipped, failing: tap.failing, summary: tap.summary, reasons: tap.reasons },
      eligibility,
      stage,
      timestampBasis: basis,
      lifecycleDiscriminator: {
        ...disc,
        evidenceBasis: 'captured-attempt-joined-chronology',
        determinateClaim: ['unlink-pending-at-read', 'unlink-failed', 'unlink-callback-before-read-leftover'].includes(disc.classification),
        honesty: 'missing lifecycle witnesses and timestamp ties are indeterminate, NOT proof of cleanup or leakage',
      },
      witnessCounts: {
        childBoots: childEvents.filter(e => e.event === 'child-boot').length,
        resEnd: childEvents.filter(e => e.event === 'res-end').length,
        reqEnd: childEvents.filter(e => e.event === 'req-end').length,
        reqData: childEvents.filter(e => e.event === 'req-data').length,
        reqDataTruncated: childEvents.filter(e => e.event === 'req-data-truncated').length,
        unlinkInvoked: childEvents.filter(e => e.event === 'unlink-invoked').length,
        unlinkCallbacks: childEvents.filter(e => e.event === 'unlink-callback').length,
        writerOpens: childEvents.filter(e => e.event === 'writer-open-requested').length,
      },
      durableExcerpts: { workerMarks: JSON.parse(sanitize(JSON.stringify(marks))), note: 'uuid filenames tokenized; ports masked; raw copies remain private scratch' },
      fileTokens,
      traceLinks: [`${rawDir}/worker-marks.jsonl`, `${rawDir}/events-child-*.jsonl`, `${rawDir}/attempt-stdout.tap`],
      coverage: 'overlay passive capture (worker marks + child fs/http witnesses), no sidecar',
      countsToward: 'diagnosis-budget(P6)', proofCredit: 'none', source: 'captured-attempt',
      slotRemainsEligible: eligibility.eligibleObservation !== true,
    };
    appendLedgerRow(ATTEMPTS, outcomeRow);

    /* Slot file: immutable consumption marker — ELIGIBLE observations only
       (infrastructure launches never observed the mechanism and leave the
       slot first-in-line). */
    if (eligibility.eligibleObservation) {
      const slotFile = ensureInsideEvidenceRoot(path.join(EVIDENCE_DIR, `diagnosis-${slotId}.json`));
      fs.writeFileSync(slotFile, `${JSON.stringify({ slot: slotId, kind: spec.kind, outcome: stage.outcome, stage: stage.failedStage ?? stage.reachedStage, eligible: true, wall: outcomeRow.wall })}\n`);
    }

    console.log(`DIAGNOSE_RECORDED slot=${slotId} outcome=${stage.outcome === 'pass' ? 'pass' : stage.outcome === 'red' ? `red@${stage.failedStage}` : 'incomplete'} eligible=${eligibility.eligibleObservation}`);
    console.log(`  TAP: named=${tap.namedPresent} skipped=${tap.skipped} failing=${tap.failing} summary=${JSON.stringify(tap.summary)} exit=${exit.code} signal=${exit.signal} duration=${durationMs}ms`);
    console.log(`  basis=${basis.status} childJoined=${disc.childJoined ?? false} discriminator=${disc.classification} (determinate=${outcomeRow.lifecycleDiscriminator.determinateClaim})`);
    console.log('  diagnosis budget only — zero proof credit (P2 slots are a separate, unspent artifact)');
    process.exit(eligibility.eligibleObservation ? 0 : 1);
  } finally {
    if (treeDir) await removeAnchorTree(treeDir);
  }
}

/* ------------------------------------------------------------------ */
/* audit-calibration — read-only sealed audit (never launches)         */
/* ------------------------------------------------------------------ */

async function cmdAuditCalibration(args = []) {
  const boundary = args.includes('--boundary') ? args[args.indexOf('--boundary') + 1] : null;
  const problems = [];
  const rows = readManifest(ATTEMPTS).rows;
  if (rows.length === 0) { console.error('CALIBRATION_AUDIT_FAILED: attempts.jsonl is empty — no frozen reservations'); process.exit(1); }

  const reservations = rows.filter(r => r.kind === 'slot-reservation');
  if (reservations.length !== 1 || reservations[0].manifestDigest !== MANIFEST_DIGEST) {
    problems.push(`expected exactly one frozen slot-reservation row matching the frozen manifest (found ${reservations.length})`);
  }
  const { consumed, refused } = slotAccounting(rows);
  const consumedIds = [...consumed];
  const intents = rows.filter(r => r.kind.endsWith('-intent'));
  const raws = rows.filter(r => r.kind.endsWith('-outcome-raw'));
  const launches = rows.filter(r => r.kind.endsWith('-outcome') && r.kind !== 'launch-refused');
  /* Classify each preserved launch row. Rows written before the
     captureInvalid field existed are classified FROM their preserved raw
     evidence (never rewritten): a non-clean teardown attestation in the
     paired raw row is objectively capture-invalid. */
  const launchClass = (o) => {
    const raw = raws.filter(r => r.slot === o.slot && r.wall <= o.wall).at(-1);
    if (o.eligibility?.eligibleObservation === true) return 'eligible';
    if (o.eligibility?.infrastructureFailure === true || o.stage?.infrastructureFailure === true) return 'infrastructure';
    if (o.eligibility?.captureInvalid === true) return 'capture-invalid';
    if (raw && raw.teardownAttestation && !String(raw.teardownAttestation).startsWith('clean')) return 'capture-invalid';
    return 'unclassified';
  };
  const byClass = c => launches.filter(o => launchClass(o) === c);
  const eligible = byClass('eligible');
  const infraLaunches = byClass('infrastructure');
  const captureInvalidLaunches = byClass('capture-invalid');
  const invalidLaunches = byClass('unclassified');
  if (invalidLaunches.length > 0) {
    problems.push(`launch rows that are neither eligible observations, infrastructure failures, nor declared capture-invalid: ${invalidLaunches.map(r => r.slot).join(',')}`);
  }
  /* Non-observing launches (infrastructure / capture-invalid) never observed
     the mechanism: each must sit on the FIRST slot (no slot skipping through
     environment failures), keep the full intent→raw chain, and stay preserved
     in the ledger (never deleted, never masked). */
  for (const i of [...infraLaunches, ...captureInvalidLaunches]) {
    if (i.slot !== FIRST_SLOT) problems.push(`non-observing launch (${launchClass(i)}) recorded on slot ${i.slot} — environment failures must not advance the serial slot order`);
  }

  /* Plan 157-01 consumed exactly the first slot, once — C1-I01, by exactly
     one ELIGIBLE observation. */
  if (consumedIds.length !== 1 || consumedIds[0] !== FIRST_SLOT) {
    problems.push(`expected exactly one consumed slot, ${FIRST_SLOT} (found ${JSON.stringify(consumedIds)})`);
  }
  if (eligible.length !== 1 || eligible[0]?.slot !== FIRST_SLOT) {
    problems.push(`expected exactly one eligible invocation observation, ${FIRST_SLOT} (found ${eligible.length})`);
  }

  const patchSha = fileDigest(PATCH_PATH);
  if (patchSha !== PATCH_SHA256) problems.push(`capture.patch sha ${patchSha} != frozen ${PATCH_SHA256} (overlay changed after capture)`);

  for (const o of launches) {
    const id = o.slot;
    const intent = intents.filter(r => r.slot === id && r.wall <= o.wall).at(-1);
    const raw = raws.filter(r => r.slot === id && r.wall <= o.wall).at(-1);
    if (!intent) problems.push(`${id}: launch has no preceding intent (append intent before invocation)`);
    if (!raw) problems.push(`${id}: launch has no preceding raw-outcome row (raw before interpretation)`);
    if (intent && raw && rows.indexOf(intent) > rows.indexOf(raw)) problems.push(`${id}: intent must precede raw outcome`);
    if (intent?.argv && JSON.stringify(intent.argv) !== JSON.stringify(EXACT_ARGV)) problems.push(`${id}: intent argv != frozen exact argv`);
    if (intent?.treeHead !== ANCHOR) problems.push(`${id}: intent treeHead != anchor`);
    if (intent?.overlayHashes?.patch !== PATCH_SHA256) problems.push(`${id}: intent overlay patch hash != frozen patch hash`);
    if (!raw?.eventFileSha256 || Object.keys(raw.eventFileSha256).length === 0) problems.push(`${id}: no raw event hashes (missing raw evidence)`);

    /* One actual unskipped exact TAP case — not a wrapper, not exit alone. */
    if (!o.tap?.namedPresent) problems.push(`${id}: no unskipped exact named-case TAP line`);
    if (o.tap?.skipped) problems.push(`${id}: named case carries a SKIP directive`);

    /* Stage evidence when reached + capture completeness — for ELIGIBLE
       observations only (non-observing launches legitimately stop early; the
       eligible observation alone must carry a clean teardown). */
    const st = o.stage ?? {};
    if (launchClass(o) !== 'eligible') {
      if (launchClass(o) === 'unclassified') {
        problems.push(`${id}: non-eligible launch lacks the infrastructure/capture-invalid attribution (stage=${st.failedStage})`);
      }
      continue;
    }
    if (!raw?.teardownAttestation?.startsWith('clean')) problems.push(`${id}: ELIGIBLE observation requires a clean teardown attestation`);
    if (o.eligibility?.infrastructureFailure) problems.push(`${id}: boot/login/driver failure recorded as upload red — it is infrastructure`);

    if (st.outcome === 'red') {
      if (!st.failedStage) problems.push(`${id}: red without a failed-stage attribution`);
      if (st.consistent === false) problems.push(`${id}: stage marks inconsistent with the recorded failure (${JSON.stringify(st.inconsistentMarkers)})`);
      if (st.health?.reached && st.failedStage === 'cleanup-assert') problems.push(`${id}: cleanup red must record health as NOT reached, not executed`);
      const missing = st.reachedStage ? STAGE_ORDER.slice(0, STAGE_ORDER.indexOf(st.reachedStage) + 1).filter(s => !marksPresent(o, s)) : STAGE_ORDER;
      if (missing.length > 0) problems.push(`${id}: incomplete witnesses to the reached stage (${missing.join(',')}) — indeterminate, not evidence`);
    } else if (st.outcome === 'pass') {
      if ((st.missingStageWitnesses ?? []).length > 0) problems.push(`${id}: pass with missing stage witnesses (${st.missingStageWitnesses.join(',')})`);
    } else {
      problems.push(`${id}: incomplete outcome (neither attributed red nor complete pass)`);
    }

    /* No proof credit anywhere; historical/tag-green rows can never qualify. */
    if (o.countsToward !== 'diagnosis-budget(P6)' || o.proofCredit !== 'none') problems.push(`${id}: attempt must count toward diagnosis-budget(P6) with zero proof credit`);
    if (creditClass(o) === 'none' && o.source === 'historical') problems.push(`${id}: historical-sourced row present in the diagnosis ledger`);
  }

  /* Ledger hygiene: kinds, forced inputs, slots. */
  for (const r of rows) {
    if (!ATTEMPT_KINDS.has(r.kind)) problems.push(`unknown row kind ${r.kind}`);
    if (JSON.stringify(r.argv ?? []).includes('--test-name-pattern=') && r.kind.startsWith('diagnosis-loaded')) problems.push('loaded replay must not carry a name filter');
  }
  for (const s of refused) {
    if (!SLOT_MANIFEST.some(m => m.id === s)) problems.push(`refusal row for unknown slot ${s}`);
  }

  if (boundary === 'FLK-06') {
    if (eligible.length !== 1) problems.push('boundary FLK-06 audit requires exactly one eligible first-slot observation');
    if (!problems.some(p => p.includes('not eligible')) && eligible[0] && !eligible[0].eligibility?.eligibleObservation) {
      problems.push('the single first-slot observation is not eligible (invalid capture)');
    }
    if (eligible[0]) {
      const o = eligible[0];
      const d = o.lifecycleDiscriminator ?? {};
      if (o.stage?.outcome === 'red' && !d.classification) problems.push('red outcome missing causal-stage/joined lifecycle evidence');
    }
    if (problems.length === 0 && eligible[0]) {
      const o = eligible[0];
      const label = o.stage?.outcome === 'pass' ? 'one attributed pass' : `stage-identified red @ ${o.stage?.failedStage}`;
      console.log(`CALIBRATION_AUDIT_OK boundary=FLK-06 slot=${o.slot} outcome=${label} discriminator=${o.lifecycleDiscriminator?.classification} preservedNonObservingLaunches=${infraLaunches.length + captureInvalidLaunches.length} (infra=${infraLaunches.length} capture-invalid=${captureInvalidLaunches.length}) zero-proof-credit=true`);
      process.exit(0);
    }
  }

  /* Generic audit (no boundary): additionally require the linked historical
     record and forbid historical credits / lifecycle claims from the excerpt. */
  if (!fs.existsSync(HISTORICAL_MD)) problems.push('157-HISTORICAL.md missing — historical provenance not linked');
  else {
    const hist = fs.readFileSync(HISTORICAL_MD, 'utf8');
    for (const h of ['dc1df0eccdfdd59cc32ec41bafa13874fab99c6b5df911086461bd2386f06079', '37220741d339a1630b613fb2a07d269a61d05d0244964c3f38793652283bab63', '1dc9672069f3879cd2b3e8dcdaa8a2aa8a0c484f6c619dbc9d646828d150127a', 'cd0014b34e6c934fbde30bded625e9fdc6e307f4d955a29eacc840732ca26e06', 'f33f971f2639dc2df70768cfbaca6734351a3824add969948089651f887c33fc']) {
      if (!hist.includes(h)) problems.push(`157-HISTORICAL.md does not retain raw-source hash ${h.slice(0, 8)}…`);
    }
    if (!/cannot distinguish|Stage bounds|cannot say/i.test(hist)) problems.push('157-HISTORICAL.md lacks explicit stage bounds (what the excerpt cannot distinguish)');
  }
  for (const o of launches) {
    const d = o.lifecycleDiscriminator ?? {};
    if (d.determinateClaim === true && d.evidenceBasis !== 'captured-attempt-joined-chronology') {
      problems.push(`${o.slot}: determinate lifecycle claim without captured-attempt evidence (historical excerpt alone is invalid)`);
    }
    if (o.source && o.source !== 'captured-attempt') problems.push(`${o.slot}: outcome row source ${o.source} is not a captured attempt (historical ledger credit forbidden)`);
    if (o.eligibility?.eligibleObservation === true && o.stage?.outcome === 'red' && !o.lifecycleDiscriminator?.classification) problems.push(`${o.slot}: stage bounds missing on a red outcome`);
  }

  if (problems.length > 0) {
    console.error('CALIBRATION_AUDIT_FAILED');
    for (const p of problems) console.error(`  - ${p}`);
    process.exit(1);
  }
  if (eligible[0]) {
    const o = eligible[0];
    console.log(`CALIBRATION_AUDIT_OK slot=${o.slot} outcome=${o.stage?.outcome}@${o.stage?.failedStage ?? o.stage?.reachedStage} discriminator=${o.lifecycleDiscriminator?.classification} historical-linked=true preservedNonObservingLaunches=${infraLaunches.length + captureInvalidLaunches.length} zero-proof-credit=true`);
  } else {
    console.log(`CALIBRATION_AUDIT_OK (reservations frozen; no eligible invocation yet; preservedNonObservingLaunches=${infraLaunches.length + captureInvalidLaunches.length})`);
  }
  process.exit(0);
}

function marksPresent(outcomeRow, stageEvent) {
  return (outcomeRow.durableExcerpts?.workerMarks ?? []).some(m => m.event === stageEvent);
}

/* ------------------------------------------------------------------ */
/* controls — synthetic positive/negative, zero spawns, zero attempt   */
/* rows (control rows go to evidence/calibration.jsonl only)           */
/* ------------------------------------------------------------------ */

function mkMark(event, extra = {}, wallMs = null) {
  return { role: 'worker', event, wallMs: wallMs ?? Date.now(), monoNs: '0', ...extra };
}

/* Synthetic joined chronology builder: sequential wall times, one child. */
function synthChronology({ failure = null, leftover = [], unlinkAt = null, callback = null, errCode = null, writerOpen = true, basisMode = 'ok', port = 40001 } = {}) {
  const t0 = 1_700_000_000_000;
  const marks = [
    mkMark('test-start', {}, t0),
    mkMark('boot-ok', { base: `http://127.0.0.1:${port}` }, t0 + 300),
    mkMark('login-resolved', { status: 200 }, t0 + 320),
    mkMark('login-ok', {}, t0 + 325),
    mkMark('fetch-resolved', { status: 413, bodyBytes: 2 * 1024 * 1024 }, t0 + 400),
    mkMark('status-ok', {}, t0 + 405),
    mkMark('json-ok', { consumed: 'client-consumed', code: 'uploadTooLarge', error: 'Upload too large' }, t0 + 410),
    mkMark('code-ok', {}, t0 + 412),
    mkMark('error-ok', {}, t0 + 414),
  ];
  const fname = leftover[0] ?? 'fb52e1c0-1111-4222-8333-444455556666';
  const child = [
    { role: 'child', event: 'child-boot', pid: 4242, wallMs: t0 + 100, port: String(port), dataDirBasename: 'projects-test-x' },
    { role: 'child', event: 'req-data', pid: 4242, wallMs: t0 + 350, len: 65536 },
    { role: 'child', event: 'writer-open-requested', pid: 4242, wallMs: t0 + 352, pathBasename: fname },
    { role: 'child', event: 'writer-open', pid: 4242, wallMs: t0 + 353, pathBasename: fname },
    { role: 'child', event: 'req-end', pid: 4242, wallMs: t0 + 380 },
    { role: 'child', event: 'writer-destroy', pid: 4242, wallMs: t0 + 382, pathBasename: fname },
    { role: 'child', event: 'res-end', pid: 4242, wallMs: t0 + 385, status: 413, bytes: 63, head: '{"error":"Upload too large"' },
  ];
  if (writerOpen) child[2].present = true; else child.splice(2, 2);
  if (unlinkAt !== false) child.push({ role: 'child', event: 'unlink-invoked', pid: 4242, wallMs: t0 + (unlinkAt ?? 383), pathBasename: fname });
  if (callback !== null) child.push({ role: 'child', event: 'unlink-callback', pid: 4242, wallMs: t0 + callback, pathBasename: fname, errCode });
  let marks2 = marks;
  if (failure === null) {
    marks2.push(
      mkMark('dir-read', { listing: leftover }, t0 + 500),
      mkMark('cleanup-ok', {}, t0 + 502),
      mkMark('health-resolved', { status: 200 }, t0 + 520),
      mkMark('health-ok', {}, t0 + 522),
    );
  } else if (failure === 'cleanup-assert') {
    marks2.push(mkMark('dir-read', { listing: leftover }, t0 + 500), mkMark('test-failed', { failedStage: 'cleanup-assert', errName: 'AssertionError', errMessage: 'Expected values to be strictly deep-equal', actual: JSON.stringify(leftover), expected: '[]' }, t0 + 501));
  } else if (failure === 'status-assert') {
    marks2.push(mkMark('test-failed', { failedStage: 'status-assert', errName: 'AssertionError', errMessage: '413 == 200' }, t0 + 402));
  } else if (failure === 'json-parse') {
    marks2.push(mkMark('test-failed', { failedStage: 'json-parse', errName: 'SyntaxError', errMessage: 'Unexpected token' }, t0 + 408));
  } else if (failure === 'health') {
    marks2.push(mkMark('dir-read', { listing: [] }, t0 + 500), mkMark('cleanup-ok', {}, t0 + 502), mkMark('health-resolved', { status: 503 }, t0 + 520), mkMark('test-failed', { failedStage: 'health', errName: 'AssertionError', errMessage: 'alive.ok' }, t0 + 521));
  } else if (failure === 'boot') {
    marks2 = [mkMark('test-start', {}, t0), mkMark('test-failed', { failedStage: 'boot', errName: 'Error', errMessage: 'server did not start' }, t0 + 200)];
  }
  const basis = basisMode === 'ok'
    ? validateBasis(marks2, child)
    : basisMode === 'inverted'
      ? { status: 'invalid', pairs: [], inversions: 1, ties: 0 }
      : { status: 'ties-present', pairs: [], inversions: 0, ties: 1 };
  return { marks: marks2, child, basis };
}

async function cmdControls() {
  const attemptsBefore = fs.existsSync(ATTEMPTS) ? fs.readFileSync(ATTEMPTS, 'utf8') : '';
  const rawDir = fs.mkdtempSync('/tmp/opencode/phase157-raw-controls-');
  fs.chmodSync(rawDir, 0o700);
  const results = [];
  const check = (cond, name) => { results.push({ name, pass: !!cond }); return !!cond; };

  /* C10 — TAP parser controls. */
  {
    const genuine = `TAP version 14\nok 1 - ${CASE_NAME}\n# tests 1\n# pass 1\n# fail 0\n# skipped 0\n`;
    const red = `TAP version 14\nnot ok 1 - ${CASE_NAME}\n  ---\n    operator: deepStrictEqual\n  ...\n# tests 1\n# pass 0\n# fail 1\n# skipped 0\n`;
    const skipped = `ok 1 - ${CASE_NAME} # SKIP\n# tests 1\n# pass 0\n# fail 0\n# skipped 1\n`;
    const noMatch = `TAP version 14\n# tests 0\n# pass 0\n# fail 0\n# skipped 0\n`;
    const loaded = `TAP version 14\nok 1 - other case\nok 2 - ${CASE_NAME}\n# tests 2\n# pass 2\n# fail 0\n# skipped 0\n`;
    const pG = parseNamedTap(genuine, { code: 0 });
    const pR = parseNamedTap(red, { code: 1 });
    const pS = parseNamedTap(skipped, { code: 0 });
    const pN = parseNamedTap(noMatch, { code: 0 });
    const pL = parseNamedTap(loaded, { code: 0 });
    check(pG.namedPresent && !pG.skipped && !pG.passedClean === false && pG.passedClean, 'C10: genuine exact-case pass accepted');
    check(pG.passedClean, 'C10: genuine pass qualifies as passedClean');
    check(pR.namedPresent && pR.failing && !pR.passedClean, 'C10: failing named case recorded as named+red, never a pass');
    check(!pS.namedPresent || pS.skipped, 'C10: SKIP directive never counts as an observation');
    check(!pN.namedPresent, 'C10: no-match/zero-test wrapper rejected');
    check(pL.namedPresent && (pL.summary.tests ?? 0) > 1, 'C10: loaded-shape TAP finds the named case among many');
    check(parseNamedTap(genuine, { code: 0, signal: 'SIGTERM' }).reasons.some(r => r.includes('signal')), 'C10: signal death rejected');
  }

  /* C11 — slot guards: traversal, reuse, serial order, manifest drift. */
  {
    let traversed = false;
    try { ensureInsideEvidenceRoot(path.join(EVIDENCE_DIR, '..', '..', 'etc', 'passwd')); } catch { traversed = true; }
    check(traversed, 'C11: slot path traversal rejected');
    const rows = [{ kind: 'diagnosis-isolated-outcome', slot: 'C1-I01', eligibility: { eligibleObservation: true } }];
    check(nextLaunchableSlot(SLOT_MANIFEST, rows).slot?.id === 'C1-I02', 'C11: next launchable slot after a consumed C1-I01 is C1-I02 (serial, no replacement)');
    const fakeRow = { kind: 'diagnosis-isolated-outcome', slot: 'C1-I07' };
    const next = nextLaunchableSlot(SLOT_MANIFEST, [fakeRow]);
    check(next.slot?.id === 'C1-I01', 'C11: an out-of-order consumed slot cannot authorize a later slot (serial enforcement)');
    const infraRow = { kind: 'diagnosis-isolated-outcome', slot: 'C1-I01', eligibility: { eligibleObservation: false, infrastructureFailure: true } };
    check(nextLaunchableSlot(SLOT_MANIFEST, [infraRow]).slot?.id === 'C1-I01', 'C11: an infrastructure-failed launch does not consume the slot (C1-I01 stays first launchable)');
    check(!SLOT_MANIFEST.some(s => s.id === 'C1-I16'), 'C11: manifest holds exactly 15+1+15 slots (no phantom slots)');
  }

  /* C20 — stage classification positives. */
  {
    const cleanup = synthChronology({ failure: 'cleanup-assert', leftover: ['841c0f94-b580-4af1-86d3-3f5b440527be'] });
    const sCleanup = classifyStage(cleanup.marks);
    check(sCleanup.outcome === 'red' && sCleanup.failedStage === 'cleanup-assert', 'C20: cleanup red classified at cleanup-assert');
    check(sCleanup.health.reached === false && sCleanup.health.status === 'not reached', 'C20: cleanup red records health as NOT reached (never failed/green)');
    check(sCleanup.consistent && sCleanup.infrastructureFailure === false, 'C20: cleanup red is a genuine upload red, not infrastructure');
    const sStatus = classifyStage(synthChronology({ failure: 'status-assert' }).marks);
    check(sStatus.failedStage === 'status-assert', 'C20: status red classified at status-assert');
    const sJson = classifyStage(synthChronology({ failure: 'json-parse' }).marks);
    check(sJson.failedStage === 'json-parse', 'C20: JSON-parse red classified at json-parse');
    const sHealth = classifyStage(synthChronology({ failure: 'health' }).marks);
    check(sHealth.failedStage === 'health' && sHealth.outcome === 'red', 'C20: health red classified at health');
    const sBoot = classifyStage(synthChronology({ failure: 'boot' }).marks);
    check(sBoot.outcome === 'red' && sBoot.infrastructureFailure === true, 'C20: boot failure is infrastructure, NOT an upload red');
    const sPass = classifyStage(synthChronology({}).marks);
    check(sPass.outcome === 'pass' && sPass.complete, 'C20: green classified complete with all stage witnesses');
  }

  /* C21 — stage classification negatives (inconsistent/guessed marks). */
  {
    const inconsistent = synthChronology({ failure: 'cleanup-assert' });
    inconsistent.marks.push(mkMark('health-resolved', { status: 200 }, 1_700_000_000_503));
    const s = classifyStage(inconsistent.marks);
    check(s.consistent === false, 'C21: cleanup red with a health witness is flagged inconsistent (wrong-stage fixture rejected)');
  }

  /* C22 — discriminator positives (freeze: distinguish, not explain). */
  {
    const base = { failure: 'cleanup-assert', leftover: ['aaaa1111-2222-4333-8444-555566667777'] };
    const pending = classifyDiscriminator(synthChronology({ ...base, unlinkAt: 383 }).marks, synthChronology({ ...base, unlinkAt: 383 }).child, { status: 'validated' });
    check(pending.classification === 'unlink-pending-at-read', 'C22: unlink invoked, callback absent, gap >= 5ms -> pending-at-read');
    const failed = classifyDiscriminator(synthChronology({ ...base, callback: 390, errCode: 'ENOENT' }).marks, synthChronology({ ...base, callback: 390, errCode: 'ENOENT' }).child, { status: 'validated' });
    check(failed.classification === 'unlink-failed', 'C22: callback error before read -> unlink-failed');
    const before = classifyDiscriminator(synthChronology({ ...base, callback: 390, errCode: null }).marks, synthChronology({ ...base, callback: 390, errCode: null }).child, { status: 'validated' });
    check(before.classification === 'unlink-callback-before-read-leftover', 'C22: clean callback before read + leftover -> callback-before-read-leftover (writer ordering)');
    const green = synthChronology({ callback: 390 });
    const gDisc = classifyDiscriminator(green.marks, green.child, green.basis);
    check(gDisc.classification === 'no-leftover' && (gDisc.witnesses?.unlinkCallbacks ?? 0) >= 1, 'C22: empty listing -> no-leftover with witnesses retained');
  }

  /* C23 — discriminator negatives (ties, missing witnesses, malformed joins, bad basis). */
  {
    const base = { failure: 'cleanup-assert', leftover: ['bbbb2222-3333-4444-8555-666677778888'] };
    const tie = classifyDiscriminator(synthChronology({ ...base, callback: 498 }).marks, synthChronology({ ...base, callback: 498 }).child, { status: 'validated' });
    check(tie.classification === 'indeterminate', JSON.stringify(tie.perFile?.[0]?.class) + ' — a 2ms gap is a tie, never a determinate claim');
    const tiePerFile = tie.perFile?.[0]?.class;
    check(tiePerFile === 'indeterminate-tie', 'C23: timestamp tie recorded as indeterminate-tie (guessed callback order rejected)');
    const noWriter = classifyDiscriminator(
      synthChronology({ ...base, callback: 390 }).marks,
      synthChronology({ ...base, callback: 390 }).child.map(e => e.event === 'writer-open-requested' ? { ...e, pathBasename: 'other-file' } : e),
      { status: 'validated' },
    );
    check(noWriter.perFile?.[0]?.class === 'indeterminate-missing-witness', 'C23: callback-before-read without the writer-open join is malformed -> indeterminate, not determinate');
    const badBasis = classifyDiscriminator(synthChronology({ ...base, unlinkAt: 383, basisMode: 'inverted' }).marks, synthChronology({ ...base, unlinkAt: 383 }).child, { status: 'invalid' });
    check(String(badBasis.classification).startsWith('indeterminate'), `C23: invalid timestamp basis suppresses all server-to-client ordering claims (got ${badBasis.classification})`);
    const noUnlink = classifyDiscriminator(
      synthChronology({ ...base }).marks,
      synthChronology({ ...base }).child.filter(e => !e.event.startsWith('unlink') && !e.event.startsWith('writer')),
      { status: 'validated' },
    );
    check(noUnlink.perFile?.[0]?.class === 'indeterminate-missing-witness', 'C23: leftover with no unlink/writer witnesses is indeterminate (never proof of cleanup or leakage)');
    const notJoined = classifyDiscriminator(synthChronology({ ...base, unlinkAt: 383 }).marks, [], { status: 'validated' });
    check(notJoined.classification === 'indeterminate-child-not-joined', 'C23: unjoined child chronology -> indeterminate-child-not-joined');
  }

  /* C24 — timestamp basis validation. */
  {
    const good = synthChronology({});
    check(good.basis.status === 'validated', 'C24: consistent causal pairs validate the shared wall-clock basis');
    const inverted = synthChronology({});
    inverted.child[0].wallMs += 10_000; // child "boots" after the harness accepted readiness
    check(validateBasis(inverted.marks, inverted.child).status === 'invalid', 'C24: inverted causal pair beyond slack invalidates the basis');
  }

  /* C25 — credit guard: historical observations (incl. same-SHA tag green) never count. */
  {
    check(creditClass({ kind: 'diagnosis-isolated-outcome', source: 'tag-green', countsToward: 'diagnosis-budget(P6)' }) === 'none', 'C25: a same-SHA tag-green row is credit none (provenance only)');
    check(creditClass({ kind: 'diagnosis-isolated-outcome', source: 'historical', countsToward: 'diagnosis-budget(P6)' }) === 'none', 'C25: a historical row is credit none');
    check(creditClass({ kind: 'diagnosis-isolated-outcome', countsToward: 'diagnosis-budget(P6)', source: 'captured-attempt' }) === 'diagnosis-budget(P6)', 'C25: a captured attempt counts toward the diagnosis budget only');
  }

  /* C27 — offline coordinate comparison: CI vs anchor separation. */
  {
    const histCoords = { redSha: '55e6289637e8cf9129666294767f69ce5e0696c5', greenSha: '55e6289637e8cf9129666294767f69ce5e0696c5', failingStage: 'cleanup-assert', assertionShape: 'deepStrictEqual', operandShape: 'one leftover', healthReached: false, stagesProvenPassedBefore: ['boot'] };
    const good = compareHistoricalToCaptured(histCoords, { treeHead: '91f0fc8f17d33a61ff33d4a0232fbc09da882537', source: 'captured-attempt', stageOutcome: 'pass', reachedStage: 'health-ok', leftoverCount: 0, healthReached: true });
    check(good.conflations.length === 0, 'C27: a properly separated CI-vs-anchor comparison reports zero conflations');
    check(good.stageCompare.historical.failingStage === 'cleanup-assert' && good.stageCompare.captured.stage === 'pass@health-ok', 'C27: stage mapping records both coordinates faithfully');
    const conflated = compareHistoricalToCaptured(histCoords, { treeHead: '55e6289637e8cf9129666294767f69ce5e0696c5', source: 'captured-attempt', stageOutcome: 'pass', reachedStage: 'health-ok', leftoverCount: 0, healthReached: true });
    check(conflated.conflations.some(c => c.includes('conflated')), 'C27: equating the anchor treeHead with the CI red SHA is flagged as coordinate conflation (rejected)');
    const historicalCredit = compareHistoricalToCaptured(histCoords, { treeHead: '91f0fc8f17d33a61ff33d4a0232fbc09da882537', source: 'tag-green', stageOutcome: 'pass', reachedStage: 'health-ok', leftoverCount: 0, healthReached: true });
    check(historicalCredit.conflations.some(c => c.includes('not a captured attempt')), 'C27: a same-SHA tag-green row admitted as the captured coordinate is rejected (provenance only)');
    check(good.lifecycleFromExcerptAllowed === false, 'C27: the comparison never allows a lifecycle claim from the excerpt');
  }

  /* C28 — stage-vs-lifecycle separation on the historical shape. */
  {
    /* The exact historical excerpt shape, as client-side marks. */
    const historicalShape = [
      mkMark('boot-ok', { base: 'http://127.0.0.1:40001' }, 1_700_000_000_000),
      mkMark('login-ok', {}, 1_700_000_000_050),
      mkMark('fetch-resolved', { status: 413 }, 1_700_000_000_400),
      mkMark('status-ok', {}, 1_700_000_000_405),
      mkMark('json-ok', { code: 'uploadTooLarge' }, 1_700_000_000_410),
      mkMark('code-ok', {}, 1_700_000_000_412),
      mkMark('error-ok', {}, 1_700_000_000_414),
      mkMark('dir-read', { listing: ['841c0f94-b580-4af1-86d3-3f5b440527be'] }, 1_700_000_000_500),
      mkMark('test-failed', { failedStage: 'cleanup-assert', errName: 'AssertionError', errMessage: 'Expected values to be strictly deep-equal', actual: JSON.stringify(['841c0f94-b580-4af1-86d3-3f5b440527be']), expected: '[]' }, 1_700_000_000_501),
    ];
    const s = classifyStage(historicalShape);
    check(s.outcome === 'red' && s.failedStage === 'cleanup-assert' && s.health.reached === false, 'C28: the historical excerpt shape classifies to red@cleanup-assert with health NOT reached (stage-level only)');
    const discFromExcerpt = classifyDiscriminator(historicalShape, [], { status: 'unavailable' });
    check(discFromExcerpt.classification === 'indeterminate-child-not-joined', 'C28: running the lifecycle discriminator on the excerpt alone (no child chronology) is indeterminate — never a mechanism claim');
    const alternatives = ['unlink-pending-at-read', 'unlink-failed', 'unlink-callback-before-read-leftover'];
    check(!alternatives.includes(discFromExcerpt.classification), 'C28: none of the three lifecycle alternatives is claimable from the excerpt alone');
  }

  /* C29 — ambiguous joins recorded honestly (absent callback, provenance-only green). */
  {
    const base = { failure: 'cleanup-assert', leftover: ['cccc3333-4444-4555-9666-777788889999'] };
    const absentCb = classifyDiscriminator(synthChronology({ ...base, unlinkAt: 383 }).marks, synthChronology({ ...base, unlinkAt: 383 }).child, { status: 'validated' });
    check(absentCb.perFile?.[0]?.class === 'unlink-pending-at-read' && absentCb.perFile?.[0]?.unlinkGapMs >= 5, 'C29: absent callback with a >= 5ms gap records pending-at-read (honest, bounded claim)');
    const nearTie = classifyDiscriminator(synthChronology({ ...base, unlinkAt: 497 }).marks, synthChronology({ ...base, unlinkAt: 497 }).child, { status: 'validated' });
    check(nearTie.perFile?.[0]?.class === 'indeterminate-tie', 'C29: absent callback with a sub-5ms gap records a tie, NOT pending-at-read');
    check(creditClass({ kind: 'diagnosis-isolated-outcome', source: 'ci', countsToward: 'diagnosis-budget(P6)' }) === 'none', 'C29: a CI-sourced row is credit none (provenance-only green/red never consume budget)');
  }

  /* C26 — controls purity: no fixture spawn, zero attempt rows written. */
  check(SPAWNS_THIS_RUN === 0, 'C26: controls spawned zero processes (synthetic only, no fixture boot)');
  const attemptsAfter = fs.existsSync(ATTEMPTS) ? fs.readFileSync(ATTEMPTS, 'utf8') : '';
  check(attemptsBefore === attemptsAfter, 'C26: controls wrote zero rows to attempts.jsonl');

  const failed = results.filter(r => !r.pass);
  const row = {
    kind: 'control', wall: new Date().toISOString(),
    overlay: { patchSha256: fileDigest(PATCH_PATH) },
    rawStorage: `${rawDir} (private, non-durable scratch)`,
    controls: results, allPassed: failed.length === 0,
    spawnCount: SPAWNS_THIS_RUN,
  };
  if (failed.length === 0) {
    appendRow(CALIBRATION, row);
    console.log(`CONTROLS_OK (${results.length} controls passed; spawns=${SPAWNS_THIS_RUN}; attempt rows written=0)`);
    for (const r of results) console.log(`  ok ${r.name}`);
    process.exit(0);
  }
  appendRow(path.join(rawDir, 'controls-failure.jsonl'), row);
  console.error('CONTROLS_FAILED');
  for (const r of failed) console.error(`  FAIL ${r.name}`);
  process.exit(1);
}

/* ------------------------------------------------------------------ */
/* history — read-only unqualified historical stage output             */
/* ------------------------------------------------------------------ */

async function cmdHistory() {
  if (!fs.existsSync(HISTORICAL_MD)) {
    console.error('HISTORY_UNAVAILABLE: 157-HISTORICAL.md missing');
    process.exit(1);
  }
  const hist = fs.readFileSync(HISTORICAL_MD, 'utf8');
  const hashes = ['dc1df0eccdfdd59cc32ec41bafa13874fab99c6b5df911086461bd2386f06079', '37220741d339a1630b613fb2a07d269a61d05d0244964c3f38793652283bab63', '1dc9672069f3879cd2b3e8dcdaa8a2aa8a0c484f6c619dbc9d646828d150127a'].filter(h => hist.includes(h));
  if (hashes.length < 3) {
    console.error('HISTORY_UNQUALIFIED: retained raw-source hashes incomplete — historical stage output is not attributable');
    process.exit(1);
  }
  /* Both immutable attempt coordinates must be retained verbatim (D-07). */
  const coords = [
    ['red run', '47573795758'], ['red job', '145842410868'], ['red SHA', '55e6289637e8cf9129666294767f69ce5e0696c5'],
    ['green run', '47573795731'], ['green job', '145842410680'],
  ];
  const missingCoords = coords.filter(([k, v]) => !hist.includes(v)).map(([k]) => k);
  if (missingCoords.length > 0) {
    console.error(`HISTORY_UNQUALIFIED: attempt coordinates not retained (${missingCoords.join(', ')})`);
    process.exit(1);
  }
  console.log('HISTORY_STAGE_ONLY (unqualified — offline classification of a client-side excerpt; zero attempt credit)');
  console.log('  coordinate RED:   run 47573795758 / job 145842410868 / attempt 1 @ SHA 55e6289637e8cf9129666294767f69ce5e0696c5 (push -> main) — verified retained.');
  console.log('  coordinate GREEN: run 47573795731 / job 145842410680 / attempt 1 @ SAME SHA (push -> v3.21.9) — verified retained; PROVENANCE ONLY (same bytes, different run: divergence provenance, never identity evidence, never attempt credit).');
  console.log('  raw-source hashes retained: 3/3 (red failed-log, red full-log, tag full-log).');
  console.log('  red failure stage = cleanup assertion (test/upload.test.mjs:53:12), actual operand = one leftover file, health NOT reached.');
  console.log('  stages proven PASSED on that invocation: boot, login, upload fetch resolved, status 413, JSON parse, code/error assertions.');
  console.log('  the excerpt CANNOT distinguish: pending-unlink-at-read vs unlink-failed vs callback-before-read-with-leftover — those need different joined server-side observations; any lifecycle mechanism claimed from this excerpt alone is invalid.');
  process.exit(0);
}

/* ------------------------------------------------------------------ */
/* compare-historical — read-only offline comparison of the linked     */
/* historical record against the first eligible captured outcome       */
/* (D-07). NEVER spawns a fixture, NEVER writes a ledger row, NEVER    */
/* reclassifies the real red.                                          */
/* ------------------------------------------------------------------ */

async function cmdCompareHistorical() {
  if (!fs.existsSync(HISTORICAL_MD)) {
    console.error('COMPARE_UNAVAILABLE: 157-HISTORICAL.md missing');
    process.exit(1);
  }
  const rows = readManifest(ATTEMPTS).rows;
  const eligibleOutcome = rows.find(r => (r.kind === 'diagnosis-isolated-outcome' || r.kind === 'diagnosis-loaded-outcome') && r.eligibility?.eligibleObservation === true);
  if (!eligibleOutcome) {
    console.error('COMPARE_UNAVAILABLE: no eligible captured outcome in attempts.jsonl yet');
    process.exit(1);
  }
  /* Historical coordinates as frozen in 157-HISTORICAL.md (verified there by
     `history`; this verb hard-codes the frozen values and cross-checks the
     file retains them). */
  const histCoords = {
    redSha: '55e6289637e8cf9129666294767f69ce5e0696c5',
    greenSha: '55e6289637e8cf9129666294767f69ce5e0696c5',
    failingStage: 'cleanup-assert',
    assertionShape: 'AssertionError [ERR_ASSERTION] deepStrictEqual at test/upload.test.mjs:53:12',
    operandShape: 'one leftover file (uuid name) — actual [file], expected []',
    healthReached: false,
    stagesProvenPassedBefore: ['boot', 'login', 'upload fetch resolved', 'status 413 assertion', 'response JSON parse', "code === 'uploadTooLarge'", "error === 'Upload too large'"],
  };
  const hist = fs.readFileSync(HISTORICAL_MD, 'utf8');
  for (const v of [histCoords.redSha, '47573795758', '145842410868', '47573795731', '145842410680']) {
    if (!hist.includes(v)) {
      console.error(`COMPARE_UNQUALIFIED: 157-HISTORICAL.md does not retain coordinate/value ${v.slice(0, 12)}…`);
      process.exit(1);
    }
  }
  const captured = {
    treeHead: eligibleOutcome.treeHead,
    slot: eligibleOutcome.slot,
    source: eligibleOutcome.source,
    stageOutcome: eligibleOutcome.stage?.outcome,
    failedStage: eligibleOutcome.stage?.failedStage,
    reachedStage: eligibleOutcome.stage?.reachedStage,
    leftoverCount: Array.isArray(eligibleOutcome.lifecycleDiscriminator?.leftover) ? eligibleOutcome.lifecycleDiscriminator.leftover.length : null,
    healthReached: eligibleOutcome.stage?.health?.reached === true,
  };
  const cmp = compareHistoricalToCaptured(histCoords, captured);
  if (cmp.conflations.length > 0) {
    console.error('COMPARE_FAILED — coordinate conflation detected:');
    for (const c of cmp.conflations) console.error(`  - ${c}`);
    process.exit(1);
  }
  console.log('HISTORICAL_COMPARISON_OK (offline, read-only, no second fixture invocation, zero attempt credit)');
  console.log(`  coordinates: CI red/green @ 55e62896… (GH runners, node v24.22.3) vs captured attempt @ ${captured.treeHead.slice(0, 8)}… slot ${captured.slot} (local, node ${process.version}) — separated, not conflated.`);
  console.log(`  stage mapping: historical red@cleanup-assert (one leftover, health not reached) vs captured ${cmp.stageCompare.captured.stage} (${cmp.stageCompare.captured.operandShape}, health ${cmp.stageCompare.captured.health}).`);
  console.log('  stage-vs-lifecycle separation: the excerpt yields STAGE classification only; the lifecycle discriminator (pending-unlink | unlink-failure | callback-before-read) is NOT testable on it — different joined observations are required for each.');
  console.log('  evidence limits (frozen): a captured pass does NOT disprove the historical mechanism; ambiguous joins (ties, absent callbacks) stay indeterminate; the same-SHA tag green is provenance only.');
  process.exit(0);
}

/* ------------------------------------------------------------------ */
/* audit-diagnosis — read-only sealed audit of the bounded diagnosis   */
/* budget (Plan 157-02, D-02/D-03/D-04/D-05, T-157-04/T-157-05).       */
/*                                                                     */
/* Derives BOTH route states independently from the joined ledger      */
/* evidence, then cross-checks the declared states in 157-ROUTE.md.    */
/* Adversarial controls: rejects an early negative (a `not             */
/* reproduced` claim without the full accounted budget), loaded/       */
/* foreign/other-stage reds misattributed as isolation reds, overlap   */
/* gaps (a loaded replay without a recorded companion-overlap          */
/* witness), post-stop ledger rows, partial proof and unapproved       */
/* exceptions. Conclusions are based ONLY on ledger records (including */
/* explicit open states) — never on a cached green token.              */
/* NEVER launches a fixture, NEVER writes any ledger row.              */
/*                                                                     */
/* With --decisions: additionally audits owner decision lines recorded */
/* in 157-ROUTE.md (attribution, date, reopening trigger, D-04         */
/* exception bars, UPL-01 independence). DECISIONS_AUDIT_OK is printed */
/* only for consistent independently derived route states WITH their   */
/* required decisions; a pending review without its decision prints    */
/* DECISIONS_AUDIT_PENDING and exits non-zero.                         */
/* ------------------------------------------------------------------ */

function rawTeardownClean(rows, outcomeRow) {
  const raw = rows.filter(r => r.kind.endsWith('-outcome-raw') && r.slot === outcomeRow.slot && r.wall <= outcomeRow.wall).at(-1);
  return !!raw && String(raw.teardownAttestation ?? '').startsWith('clean');
}

function deriveDiagnosisState(rows) {
  const { consumed, refused } = slotAccounting(rows);
  const outcomes = rows.filter(r => r.kind === 'diagnosis-isolated-outcome' || r.kind === 'diagnosis-loaded-outcome');
  const eligible = outcomes.filter(r => r.eligibility?.eligibleObservation === true);
  const isolated = eligible.filter(r => r.kind === 'diagnosis-isolated-outcome');
  const loaded = eligible.filter(r => r.kind === 'diagnosis-loaded-outcome');
  const manifestIsolated = SLOT_MANIFEST.filter(s => s.kind === 'isolated').map(s => s.id);
  const consumedIsolatedIds = isolated.map(r => r.slot);
  const allIsolatedConsumed = manifestIsolated.every(id => consumedIsolatedIds.includes(id));
  const loadedValid = loaded.some(r => r.slot === 'C2-L01');
  const budgetExhausted = manifestIsolated.every(id => consumed.has(id)) && consumed.has('C2-L01');

  /* Comparable captured cleanup red (P1 comparability + D-07 anchor
     identity): isolated, red at the historical stage, coherent stage
     marks, untouched anchor source, active frozen passive overlay,
     clean teardown. Loaded and other-stage reds NEVER qualify. */
  const matchedRed = isolated.find(r =>
    r.stage?.outcome === 'red'
    && r.stage?.failedStage === 'cleanup-assert'
    && r.stage?.consistent !== false
    && r.treeHead === ANCHOR
    && r.overlayHashes?.patch === PATCH_SHA256
    && rawTeardownClean(rows, r),
  ) ?? null;

  const disc = matchedRed?.lifecycleDiscriminator ?? null;
  const mechanismClaimed = !!matchedRed
    && disc?.determinateClaim === true
    && ['unlink-pending-at-read', 'unlink-failed', 'unlink-callback-before-read-leftover'].includes(disc.classification)
    && disc.childJoined === true;

  /* Contradictory evidence: a cleanup-stage red whose directory read
     actually saw an EMPTY listing (contradicts the leftover operand). */
  const dirRead = (matchedRed?.durableExcerpts?.workerMarks ?? []).find(m => m.event === 'dir-read');
  const contradictoryListing = !!matchedRed && Array.isArray(dirRead?.listing) && dirRead.listing.length === 0;

  /* Stop predicate (157-ROUTE.md freeze): mechanism proved (a coherent
     matched cleanup red proves the failed-stage mechanism), discriminator
     disproved, or budget exhaustion. Everything else is open. */
  const stopState = contradictoryListing ? 'discriminator-disproved'
    : matchedRed ? 'mechanism-proved'
      : budgetExhausted ? 'budget-exhausted'
        : 'open';

  /* FLK-06 route (D-04). The historical lifecycle discriminator NEVER
     ran: the CI excerpt carries no server-side chronology (frozen in
     157-HISTORICAL §6; controls C28/C29) — so the D-04 exception bar is
     unmet this wave regardless of the isolated outcome. */
  const HISTORICAL_DISCRIMINATOR_RAN = false;
  const fixAuthorized = !!matchedRed && mechanismClaimed && !contradictoryListing;
  const exceptionEligible = HISTORICAL_DISCRIMINATOR_RAN === true && budgetExhausted && !matchedRed;
  const flk06Route = fixAuthorized ? 'fix-authorized' : exceptionEligible ? 'exception-eligible-pending-owner' : 'owner-review';

  /* UPL-01 verdict (D-03): isolated reds only — a loaded red never
     counts as an isolated red; a partial budget never closes. */
  const reproducedInIsolation = !!matchedRed;
  const fullNegative = !reproducedInIsolation
    && allIsolatedConsumed
    && isolated.length === manifestIsolated.length
    && loadedValid
    && stopState === 'budget-exhausted';
  const upl01Verdict = reproducedInIsolation ? 'reproduced-in-isolation'
    : fullNegative ? 'not-reproduced-in-30-isolated-attempts'
      : 'open-evidence-owner-review';

  return {
    consumedCount: consumed.size,
    refusedCount: refused.length,
    isolatedEligibleCount: isolated.length,
    loadedEligibleCount: loaded.length,
    allIsolatedConsumed, loadedValid, budgetExhausted,
    matchedRedSlot: matchedRed?.slot ?? null,
    mechanismClaimed, contradictoryListing,
    stopState, fixAuthorized, exceptionEligible, flk06Route, upl01Verdict,
    isolatedPassCount: isolated.filter(r => r.stage?.outcome === 'pass').length,
    isolatedOtherStageRedCount: isolated.filter(r => r.stage?.outcome === 'red' && r.stage?.failedStage !== 'cleanup-assert').length,
    loadedRedCount: loaded.filter(r => r.stage?.outcome === 'red').length,
  };
}

function cmdAuditDiagnosis(args = []) {
  const decisionsMode = args.includes('--decisions');
  const problems = [];
  const rows = readManifest(ATTEMPTS).rows;
  if (rows.length === 0) { console.error('DIAGNOSIS_AUDIT_FAILED: attempts.jsonl is empty'); process.exit(1); }

  /* Reservation immutability (T-157-04). */
  const reservations = rows.filter(r => r.kind === 'slot-reservation');
  if (reservations.length !== 1 || reservations[0].manifestDigest !== MANIFEST_DIGEST) {
    problems.push(`slot reservation manifest changed or duplicated (found ${reservations.length})`);
  }

  const st = deriveDiagnosisState(rows);

  /* Per-outcome identity + honesty checks (T-157-04/T-157-05). */
  const outcomes = rows.filter(r => r.kind === 'diagnosis-isolated-outcome' || r.kind === 'diagnosis-loaded-outcome');
  for (const o of outcomes) {
    if (o.treeHead !== ANCHOR) problems.push(`${o.slot}: outcome treeHead != anchor`);
    if (o.overlayHashes?.patch !== PATCH_SHA256) problems.push(`${o.slot}: overlay patch hash != frozen hash`);
    if (o.countsToward !== 'diagnosis-budget(P6)' || o.proofCredit !== 'none') problems.push(`${o.slot}: not a zero-proof-credit diagnosis row`);
    if (o.kind === 'diagnosis-loaded-outcome' && o.slot === 'C2-L01' && o.stage?.outcome === 'red' && st.upl01Verdict === 'reproduced-in-isolation') {
      problems.push(`${o.slot}: a LOADED red was misattributed as the isolation reproduction`);
    }
    if (o.stage?.outcome === 'red' && o.stage?.failedStage !== 'cleanup-assert' && o.slot === st.matchedRedSlot) {
      problems.push(`${o.slot}: a wrong-stage red was misattributed as the matched isolation red`);
    }
  }

  /* An unjoined-child red must never carry a determinate mechanism claim. */
  if (st.mechanismClaimed) {
    const mr = outcomes.find(r => r.slot === st.matchedRedSlot);
    if (mr && mr.lifecycleDiscriminator?.childJoined !== true) {
      problems.push(`${st.matchedRedSlot}: determinate mechanism claimed with an unjoined child chronology`);
    }
  }

  /* Post-stop rows (T-157-04): after the stop-triggering outcome row no
     new launch may have been prepared. */
  const lastOutcomeIdx = rows.map((r, i) => ((r.kind === 'diagnosis-isolated-outcome' || r.kind === 'diagnosis-loaded-outcome') ? i : -1)).filter(i => i >= 0).at(-1) ?? -1;
  const postStop = rows.map((r, i) => [r, i]).filter(([r, i]) => i > lastOutcomeIdx && r.kind.endsWith('-intent'));
  if (postStop.length > 0) problems.push(`post-stop intent row(s) present after the final outcome (slots: ${postStop.map(([r]) => r.slot).join(',')})`);

  /* Refusals must be in-manifest and preserved (never deleted). */
  for (const r of rows.filter(r => r.kind === 'launch-refused')) {
    if (!SLOT_MANIFEST.some(m => m.id === r.slot)) problems.push(`refusal row for unknown slot ${r.slot}`);
  }

  /* Route declarations in 157-ROUTE.md must match the independently
     derived states (machine block is append-only below its frozen header). */
  const routeMd = fs.existsSync(ROUTE_MD) ? fs.readFileSync(ROUTE_MD, 'utf8') : null;
  if (!routeMd) problems.push('157-ROUTE.md missing — route states cannot be cross-checked');
  const declaredLine = re => { const m = routeMd ? routeMd.match(re) : null; return m ? m[1].trim() : null; };
  const declFlk = declaredLine(/^route-state flk-06:\s*(.+)$/m);
  const declUpl = declaredLine(/^route-state upl-01:\s*(.+)$/m);
  if (routeMd && !/\[PLAN-157-02-ROUTE-STATES:BEGIN\]/.test(routeMd)) {
    problems.push('157-ROUTE.md lacks the [PLAN-157-02-ROUTE-STATES:BEGIN] machine block — routes not yet derived from evidence');
  }
  if (declFlk !== null && declFlk !== st.flk06Route) problems.push(`declared flk-06 route "${declFlk}" != independently derived "${st.flk06Route}"`);
  if (declUpl !== null && declUpl !== st.upl01Verdict) problems.push(`declared upl-01 verdict "${declUpl}" != independently derived "${st.upl01Verdict}"`);

  /* Early negative (D-03): a terminal negative on a partial budget. */
  if (declUpl === 'not-reproduced-in-30-isolated-attempts' && !st.allIsolatedConsumed) {
    problems.push(`early negative: negative verdict declared with only ${st.isolatedEligibleCount}/30 isolated reservations completed`);
  }
  if (declUpl === 'not-reproduced-in-30-isolated-attempts' && !st.loadedValid) {
    problems.push('early negative: negative verdict declared without the predeclared loaded slot validly completed');
  }

  /* The loaded replay must carry a companion-overlap witness (computed
     from the raw scratch of the actual C2-L01 run; the audit verifies it
     against the ledger's raw stdout digest). */
  if (st.loadedValid) {
    const owLine = declaredLine(/^loaded-overlap-witness:\s*(.+)$/m);
    if (!owLine) problems.push('overlap gap: the loaded replay has no recorded companion-overlap witness');
    else {
      const rawL = rows.filter(r => r.kind === 'diagnosis-loaded-outcome-raw' && r.slot === 'C2-L01').at(-1);
      const m = owLine.match(/stdoutSha256=([0-9a-f]{64})/);
      if (!m) problems.push('overlap gap: overlap witness does not cite stdoutSha256=<digest>');
      else if (rawL && m[1] !== rawL.stdoutSha256) problems.push('overlap gap: overlap witness digest does not match the C2-L01 raw stdout digest in the ledger');
      if (!/overlap=witnessed/.test(owLine)) problems.push('overlap gap: overlap witness does not record overlap=witnessed');
    }
    /* Unrelated loaded-suite failures must be recorded independently. */
    const loadedOutcome = outcomes.find(r => r.slot === 'C2-L01');
    const unrelated = loadedOutcome?.tap?.summary?.fail ?? 0;
    const ufLine = declaredLine(/^loaded-unrelated-failures:\s*(.+)$/m);
    if (unrelated > 0 && (!ufLine || !ufLine.startsWith(String(unrelated)))) {
      problems.push(`loaded replay had ${unrelated} failing TAP line(s) outside the named case without an independent recorded accounting`);
    }
    /* CI/local difference must be recorded (runtime fidelity limit). */
    if (!/loaded-ci-local-difference:/.test(routeMd ?? '')) {
      problems.push('loaded replay lacks a recorded CI/local difference statement');
    }
  }

  /* Unapproved exception / unsupported correction route (D-04, T-157-05). */
  if (declFlk === 'exception-eligible-pending-owner' && !st.exceptionEligible) {
    problems.push('unapproved exception: exception-eligible declared while the D-04 bar (historical lifecycle discriminator ran) is unmet');
  }
  if (declFlk === 'fix-authorized' && !st.fixAuthorized) {
    problems.push('correction route declared without a frozen comparable cleanup red + determinate joined mechanism');
  }
  if (declUpl === 'reproduced-in-isolation' && !st.matchedRedSlot) {
    problems.push('reproduced-in-isolation declared without an attributed matching isolated cleanup-stage red');
  }
  if ((declUpl === 'reproduced-in-isolation' || declUpl === 'not-reproduced-in-30-isolated-attempts') && st.stopState === 'open') {
    problems.push('terminal UPL-01 verdict declared while the budget stop state is "open"');
  }

  if (problems.length > 0) {
    console.error('DIAGNOSIS_AUDIT_FAILED');
    for (const p of problems) console.error(`  - ${p}`);
    process.exit(1);
  }

  const counters = `consumed=${st.consumedCount}/31 refusals=${st.refusedCount} isolatedEligible=${st.isolatedEligibleCount}/30 loadedEligible=${st.loadedValid ? 'yes' : 'no'} isolatedPasses=${st.isolatedPassCount} isolatedOtherStageReds=${st.isolatedOtherStageRedCount} loadedReds=${st.loadedRedCount} stop=${st.stopState} matchedRed=${st.matchedRedSlot ?? 'none'} mechanismClaimed=${st.mechanismClaimed}`;

  if (decisionsMode) {
    /* Decision lines: `decision: <id> | <ISO date> | owner: @jmaillot |
       record: FLK-06|UPL-01 | choice: keep-open|provide-original-evidence|
       accept-eligible-exception|noted | reopening-trigger: <text|none>` */
    const decisions = [];
    for (const m of (routeMd ?? '').matchAll(/^decision:\s*(.+)$/gm)) decisions.push(m[1].trim());
    const dProblems = [];
    const needsFlkDecision = st.flk06Route !== 'fix-authorized';
    const needsUplDecision = st.upl01Verdict === 'open-evidence-owner-review';
    const forRecord = rec => decisions.filter(d => new RegExp(`record:\\s*${rec}`, 'i').test(d));
    if (needsFlkDecision && forRecord('FLK-06').length === 0) dProblems.push('pending review: FLK-06 route is not fix-authorized and has no recorded owner decision');
    if (needsUplDecision && forRecord('UPL-01').length === 0) dProblems.push('pending review: UPL-01 verdict is open-evidence-owner-review and has no recorded owner decision');
    for (const d of decisions) {
      const parts = d.split('|').map(s => s.trim());
      const id = parts[0] ?? d;
      if (!/@jmaillot/.test(d)) dProblems.push(`decision "${id}" is not attributed to the actual owner handle (@jmaillot)`);
      if (!parts[1] || Number.isNaN(Date.parse(parts[1]))) dProblems.push(`decision "${id}" lacks a parseable ISO date`);
      if (/choice:\s*keep-open/i.test(d) && !/reopening-trigger:\s*(?!\bnone\b)\S+/i.test(d)) dProblems.push(`decision "${id}" is keep-open without a recorded reopening trigger`);
      if (/choice:\s*accept-eligible-exception/i.test(d)) {
        if (!/record:\s*FLK-06/i.test(d)) dProblems.push(`decision "${id}": an exception acceptance exists only for FLK-06, never for UPL-01`);
        if (!st.exceptionEligible) dProblems.push(`decision "${id}": exception accepted while the D-04 bar is unmet (unsupported exception)`);
        if (!/not-fixed/i.test(d)) dProblems.push(`decision "${id}": exception acceptance must record explicit not-fixed with zero proof credit`);
      }
      if (/record:\s*UPL-01/i.test(d) && st.upl01Verdict !== 'reproduced-in-isolation' && st.upl01Verdict !== 'not-reproduced-in-30-isolated-attempts' && /(clos\w+)|verdict:\s*(reproduced|not-reproduced)/i.test(d)) {
        dProblems.push(`decision "${id}": an owner signature cannot turn a partial UPL-01 result into an isolation verdict`);
      }
    }
    if (dProblems.length > 0) {
      console.error('DECISIONS_AUDIT_FAILED');
      for (const p of dProblems) console.error(`  - ${p}`);
      console.error(`DIAGNOSIS_AUDIT_CONTEXT ${counters}`);
      process.exit(1);
    }
    if ((needsFlkDecision || needsUplDecision) && decisions.length === 0) {
      console.error(`DECISIONS_AUDIT_PENDING ${counters} flk-06-route=${st.flk06Route} upl-01-verdict=${st.upl01Verdict} — owner review pending, no decision recorded yet`);
      process.exit(1);
    }
    console.log(`DECISIONS_AUDIT_OK ${counters} flk-06-route=${st.flk06Route} upl-01-verdict=${st.upl01Verdict} decisions=${decisions.length} zero-proof-credit=true`);
    process.exit(0);
  }

  console.log(`DIAGNOSIS_AUDIT_OK ${counters} flk-06-route=${st.flk06Route} upl-01-verdict=${st.upl01Verdict} declarations-joined=true zero-proof-credit=true`);
  process.exit(0);
}

/* ------------------------------------------------------------------ */
/* dispatch                                                            */
/* ------------------------------------------------------------------ */

const COMMANDS = {
  diagnose: cmdDiagnose,
  'audit-calibration': cmdAuditCalibration,
  'audit-diagnosis': cmdAuditDiagnosis,
  controls: cmdControls,
  history: cmdHistory,
  'compare-historical': cmdCompareHistorical,
};

const requested = process.argv[2];
const handler = COMMANDS[requested];
if (!handler) {
  console.error(`usage: node driver.mjs <subcommand>
  diagnose --slot C1-I01     one real predeclared exact-case observation (private anchor tree + hashed overlay)
  audit-calibration [--boundary FLK-06]   sealed read-only audit of the real attempt
  audit-diagnosis [--decisions]           sealed read-only audit of the bounded diagnosis budget — derives both route states from the joined ledger evidence and joins the declared states in 157-ROUTE.md (--decisions additionally audits owner decision lines; DECISIONS_AUDIT_PENDING while a required owner decision has not been recorded)
  controls                   CONTROLS_OK — synthetic acceptance/rejection controls (never spawns, never writes attempt rows)
  history                    HISTORY_STAGE_ONLY — read-only unqualified historical stage output
  compare-historical         HISTORICAL_COMPARISON_OK — read-only offline comparison of the linked historical record vs the first eligible captured outcome (no fixture, no ledger writes)
  (Wave 3 verbs — audit-fix-step, audit-closure — are sealed for Plan 157-03, mirroring the Phase 155 pattern.)`);
  process.exit(2);
}
handler(process.argv.slice(3)).catch(err => {
  console.error(`driver error: ${err.stack || err.message}`);
  process.exit(1);
});


