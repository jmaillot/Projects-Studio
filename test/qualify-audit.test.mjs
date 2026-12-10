/* Offline contract tests for scripts/qualify/audit-sc1.mjs (Phase 167, Plan 09).
   Deterministic by design: every lane path is derived from the imported LANES
   registry and mirrored under a mkdtempSync temp root, so the real phase
   evidence tree is never read or written, and the suite never asserts on any
   lane's real evidence. The auditor under test cannot launch a process; the
   test MAY spawn (it drives the CLI end-to-end once through spawnSync with a
   whitelisted env) — the module itself must stay launch-free.

   Covered refusals (167-09 Task 2, one reason each):
     (a) a TAP where the named selector has zero matches → selectorVerified:false;
     (b) a # SKIP line for the named case → selectorVerified:false;
     (c) an attempt:2 / replaced:true slot (two launches) → firstExitIntegrity:false;
     (d) a raw artifact whose sha256 does not match the recorded digest →
         rawPresent:false and the untrusted TAP never verifies the selector;
     (e) audit-only rows offered as slots → the d89-01 total stays slots:0.
   Plus one clean 20-slot batch that passes (slots:20 auditOnly:0), the
   read-only assertions (no process-launching import; auditLane writes
   nothing), and one end-to-end CLI run over a fully synthesized evidence
   tree producing sc1-audit.jsonl (sc1-audit + sc1-audit-lane rows) and
   sc1-audit.md (literal audit-only section) — the contract 167-13 depends on. */
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import process from 'node:process';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

import { LANES, auditLane, parseTap } from '../scripts/qualify/audit-sc1.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const TOOL = path.join(ROOT, 'scripts', 'qualify', 'audit-sc1.mjs');
const MODULE_SOURCE = fs.readFileSync(TOOL, 'utf8');
const CANDIDATE = 'a1'.repeat(32); // 64-hex fake sealed SHA; never a real commit
const EMPTY_SHA = 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855';
const WALL = '2026-12-09T00:00:00.000Z';

const WAL_SELECTOR = LANES['wal-02'].selector;
const FLK04_SELECTOR = LANES['flk-04'].selector;
const FLK06_SELECTOR = LANES['flk-06'].selector;
const FLK04_RAW_ROOT = LANES['flk-04'].rawRoot;
const FLK06_RAW_ROOT = LANES['flk-06'].rawRoot;
const WAL_PHASE_EVIDENCE = path.posix.dirname(LANES['wal-02'].sources[0].path);
const FLK06_SEAM_STAGES = [
  'proc-boot',
  'writer-open',
  'overflow-detect',
  'writer-destroy-issued',
  'writer-error',
  'writer-close',
  'unlink-issued',
  'unlink-complete',
  'reject-emitted',
  'response-written',
  'proc-exit',
];

function sha256(text) {
  return createHash('sha256').update(text).digest('hex');
}

const TEST_ROOT = fs.mkdtempSync(path.join(os.tmpdir(), 'sc1-audit-test-'));

/* ------------------------------------------------------------------ *
 * Fixture builders — everything under `root` (a temp dir).
 * ------------------------------------------------------------------ */
function singleCaseTap(name, { skip = false, otherName = null, tests = 1 } = {}) {
  const shown = otherName ?? name;
  const lines = [
    'TAP version 13',
    `# Subtest: ${shown}`,
    skip ? `ok 1 - ${shown} # SKIP cell not exercised in this run` : `ok 1 - ${shown}`,
    '  ---',
    '  duration_ms: 1.5',
    "  type: 'test'",
    '  ...',
    '1..1',
    `# tests ${tests}`,
    `# pass ${skip ? 0 : 1}`,
    '# fail 0',
    '# cancelled 0',
    `# skipped ${skip ? 1 : 0}`,
    '# todo 0',
    '# duration_ms 2',
  ];
  return lines.join('\n') + '\n';
}

function writeJsonl(absPath, rows) {
  fs.mkdirSync(path.dirname(absPath), { recursive: true });
  fs.writeFileSync(absPath, rows.map(row => JSON.stringify(row)).join('\n') + '\n');
}

function wal02Fixture(root, batch, attempt) {
  const dirRel = `${WAL_PHASE_EVIDENCE}/sqlite/proof-${batch.replace('/', '-')}-${String(attempt).padStart(2, '0')}`;
  const runText = JSON.stringify({ run: attempt, batch, verdict: 'normal' }) + '\n';
  const tapText = singleCaseTap(WAL_SELECTOR, { tests: 6 });
  fs.mkdirSync(path.join(root, dirRel), { recursive: true });
  fs.writeFileSync(path.join(root, dirRel, 'run.jsonl'), runText);
  fs.writeFileSync(path.join(root, dirRel, 'stdout.tap'), tapText);
  return {
    kind: 'proof',
    batch,
    attempt,
    engine: batch.startsWith('PG') ? 'pg' : 'sqlite',
    version: 'node v24.21.0 / sqlite 3.53.4',
    machine: 'local',
    cohort: `proof ${batch} seq tx hold0`,
    sha256: sha256(runText),
    stdoutSha256: sha256(tapText),
    stderrSha256: EMPTY_SHA,
    artifact: `${dirRel}/run.jsonl`,
    recipe: 'GSD_WAL_TRACE=1 GSD_WAL_TRACE_OUT=<fresh-abs-path> node --test test/wal-visibility-trace.test.mjs',
    exitCode: 0,
    durationSec: 9,
    classification: 'normal',
    operands: { identityComplete: true, fresh: 1, writer: true, held: { baseline: 0, heldReRead: 0, afterTxEnd: 1 } },
    timestamp: WALL,
  };
}

function flk04PhaseFixture(root, slot) {
  const rawRel = `${FLK04_RAW_ROOT}/slot${slot}-stdout.tap`;
  const tapText = singleCaseTap(FLK04_SELECTOR);
  fs.mkdirSync(path.join(root, FLK04_RAW_ROOT), { recursive: true });
  fs.writeFileSync(path.join(root, rawRel), tapText);
  return {
    kind: 'outcome',
    attemptId: `163-flk04-proof-slot${slot}-179672251494${slot % 10}`,
    sessionId: '163-flk04-proof-s1-2026-12-08T09-35-08-344Z',
    boundary: 'FLK-04',
    stage: 'proof-corrected-candidate',
    slotKind: 'proof-isolated-traced',
    slotConsumed: true,
    wall: WALL,
    exit: { code: 0, signal: null, durationMs: 6002 },
    tap: { matched: true, summary: { tests: 1, pass: 1, fail: 0, cancelled: 0, skipped: 0, todo: 0 } },
    countsToward: `proof budget (D-10) slot ${slot}/20`,
    protocol: 'PROTOCOL.md',
    slot,
    slotResult: 'pass',
    stdoutSha256: sha256(tapText),
    stderrSha256: EMPTY_SHA,
    classification: { class: 'clean-release', rationale: ['the :882 read saw claimed_by null after the holder release'] },
    identityMissing: [],
    tokenBinding: true,
    problems: [],
    droppedMarkers: 0,
  };
}

function flk04BatchFixture(root, slot, { candidate = CANDIDATE, tapText = null } = {}) {
  const rawDirRel = `${FLK04_RAW_ROOT}/requal-slot${slot}`;
  const tap = tapText ?? singleCaseTap(FLK04_SELECTOR);
  fs.mkdirSync(path.join(root, rawDirRel), { recursive: true });
  fs.writeFileSync(path.join(root, rawDirRel, 'stdout.tap'), tap);
  return {
    kind: 'outcome',
    attemptId: `167-flk04-requal-slot${slot}-1796812000000`,
    sessionId: '167-flk04-requal-s1',
    boundary: 'FLK-04',
    stage: 'requalify',
    slotKind: 'proof-isolated-traced',
    slotConsumed: true,
    wall: WALL,
    exit: { code: 0, signal: null, durationMs: 5000 },
    tap: { matched: true, summary: { tests: 1, pass: 1, fail: 0, cancelled: 0, skipped: 0, todo: 0 } },
    countsToward: `167 requalification (D-13) slot ${slot}/20`,
    slot,
    cohort: '167-requal-flk04',
    candidateSha: candidate,
    rawPath: `${rawDirRel}/stdout.tap`,
    rawSha256: sha256(tap),
    stdoutSha256: sha256(tap),
    stderrSha256: EMPTY_SHA,
  };
}

function flk06PhaseFixture(slot) {
  const rawTail =
    `ok 1 - ${FLK06_SELECTOR}: oversize upload rejected mid-stream with its stable code, partial file unlinked, server alive\n` +
    '# tests 1\n# pass 1\n# fail 0\n# cancelled 0\n# skipped 0';
  return {
    kind: 'proof-outcome',
    attemptId: `164-flk06-proof-slot${slot}-1796743293910`,
    slot,
    attempt: 1,
    boundary: 'FLK-06',
    wall: '2026-12-08T15:21:39.599Z',
    selector: FLK06_SELECTOR,
    stage: 'corrected-candidate-proof',
    slotConsumed: true,
    countsToward: `proof-budget 20/20 slot ${slot}`,
    exitCode: 0,
    durationMs: 5687,
    tap: { tests: 1, pass: 1, fail: 0, skipped: 0, cancelled: 0 },
    rawTail,
    stderrTail: '',
    instrumented: true,
    seamStages: FLK06_SEAM_STAGES,
    missingStages: [],
    droppedObserverRows: 0,
    fixContractOrderHolds: true,
    attest: {
      candidateHead: '07b7797b3717890b2d4400b0b5a583df70e9b7e3',
      candidateAnchor: '7a6eb2a458c49b6a02018fb645d1b6a8ab9dd046',
      serverJsSha256: 'b'.repeat(64),
      uploadBinaryRegionSha256: '1'.repeat(64),
      uploadTestSha256: 'e'.repeat(64),
      preloadSha256: '4'.repeat(64),
      node: 'v24.21.0',
      platform: 'linux/x64',
    },
    node: 'v24.21.0',
    platform: 'linux/x64',
  };
}

function flk06BatchFixture(root, slot, { candidate = CANDIDATE } = {}) {
  const rawDirRel = `${FLK06_RAW_ROOT}/requal-slot${slot}`;
  const tap = singleCaseTap(FLK06_SELECTOR);
  fs.mkdirSync(path.join(root, rawDirRel), { recursive: true });
  fs.writeFileSync(path.join(root, rawDirRel, 'stdout.tap'), tap);
  return {
    kind: 'proof-outcome',
    attemptId: `167-flk06-requal-slot${slot}-1796812000000`,
    slot,
    attempt: 1,
    boundary: 'FLK-06',
    wall: WALL,
    selector: FLK06_SELECTOR,
    stage: 'requalify',
    slotConsumed: true,
    countsToward: `167 requalification (D-13) slot ${slot}/20`,
    exitCode: 0,
    durationMs: 5000,
    tap: { tests: 1, pass: 1, fail: 0, skipped: 0, cancelled: 0 },
    rawPath: `${rawDirRel}/stdout.tap`,
    rawSha256: sha256(tap),
    stderrTail: '',
    instrumented: true,
    seamStages: FLK06_SEAM_STAGES,
    missingStages: [],
    droppedObserverRows: 0,
    fixContractOrderHolds: true,
    attest: {
      candidateHead: candidate,
      serverJsSha256: 'b'.repeat(64),
      uploadTestSha256: 'e'.repeat(64),
      preloadSha256: '4'.repeat(64),
      node: 'v24.21.0',
      platform: 'linux/x64',
    },
    cohort: '167-requal-flk06',
    candidateSha: candidate,
  };
}

function d89Rows() {
  return [
    { kind: 'reseal', lane: 'd89', anchorSha: '0'.repeat(40), wall: WALL, note: 'retained audit-only bundle' },
    { kind: 'watch-run', lane: 'd89', run: 48244914334, wall: WALL, outcome: 'honest-negative' },
    { kind: 'recapture', lane: 'd89', slotKind: 'recapture', wall: WALL },
  ];
}

/* Recursive (relPath, digest) snapshot for the read-only assertions. */
function snapshotTree(root) {
  const out = [];
  const walk = dir => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else out.push(`${path.relative(root, full)}:${sha256(fs.readFileSync(full))}`);
    }
  };
  walk(root);
  return out;
}

/* A clean 20-slot historical batch (163 vocabulary: raw digest recorded
   without a path, resolved through the retained raw root). */
function cleanHistoricalBatch(root) {
  return Array.from({ length: 20 }, (_, i) => flk04PhaseFixture(root, i + 1));
}

/* ------------------------------------------------------------------ *
 * Refusal (a): zero selector matches.
 * ------------------------------------------------------------------ */
test('refusal (a): a TAP where the named selector has zero matches', () => {
  const root = fs.mkdtempSync(path.join(TEST_ROOT, 'refusal-a-'));
  const row = flk04BatchFixture(root, 1, { tapText: singleCaseTap('a completely different test name') });
  const { slotRows } = auditLane([row], {
    lane: 'flk-04',
    cohort: '167-requal-flk04',
    candidateSha: CANDIDATE,
    evidenceRoot: root,
  });
  assert.equal(slotRows.length, 1);
  assert.equal(slotRows[0].selectorVerified, false);
  assert.equal(slotRows[0].rawPresent, true, 'the raw log is present — only the selector failed');
  assert.equal(slotRows[0].firstExitIntegrity, true);
  assert.equal(slotRows[0].verdict, 'refused');
  assert.match(slotRows[0].reasons[0], /selector matches 0 ok\/not ok lines/);
});

/* ------------------------------------------------------------------ *
 * Refusal (b): a # SKIP line for the named case.
 * ------------------------------------------------------------------ */
test('refusal (b): a SKIP marker line for the named case', () => {
  const root = fs.mkdtempSync(path.join(TEST_ROOT, 'refusal-b-'));
  const row = flk04BatchFixture(root, 1, { tapText: singleCaseTap(FLK04_SELECTOR, { skip: true }) });
  const { slotRows } = auditLane([row], {
    lane: 'flk-04',
    cohort: '167-requal-flk04',
    candidateSha: CANDIDATE,
    evidenceRoot: root,
  });
  assert.equal(slotRows[0].selectorVerified, false);
  assert.equal(slotRows[0].rawPresent, true);
  assert.equal(slotRows[0].verdict, 'refused');
  assert.match(slotRows[0].reasons[0], /SKIP directive/);
});

/* ------------------------------------------------------------------ *
 * Refusal (c): an attempt:2 / replaced:true slot — two launches.
 * ------------------------------------------------------------------ */
test('refusal (c): an attempt:2 replaced slot is not first-exit', () => {
  const root = fs.mkdtempSync(path.join(TEST_ROOT, 'refusal-c-'));
  const row = { ...flk06BatchFixture(root, 1), attempt: 2, replaced: true };
  const { slotRows } = auditLane([row], {
    lane: 'flk-06',
    cohort: '167-requal-flk06',
    candidateSha: CANDIDATE,
    evidenceRoot: root,
  });
  assert.equal(slotRows[0].firstExitIntegrity, false);
  assert.equal(slotRows[0].selectorVerified, true, 'only the exit integrity failed');
  assert.equal(slotRows[0].rawPresent, true);
  assert.equal(slotRows[0].verdict, 'refused');
  assert.match(slotRows[0].reasons[0], /attempt is 2/);
  assert.match(slotRows[0].reasons[0], /replaced/);
});

/* ------------------------------------------------------------------ *
 * Refusal (d): raw artifact sha256 mismatch — and the untrusted TAP
   never verifies the selector.
 * ------------------------------------------------------------------ */
test('refusal (d): a raw artifact whose sha256 does not match the recorded digest', () => {
  const root = fs.mkdtempSync(path.join(TEST_ROOT, 'refusal-d-'));
  const row = flk04BatchFixture(root, 1);
  row.rawSha256 = sha256('different bytes entirely');
  const { slotRows } = auditLane([row], {
    lane: 'flk-04',
    cohort: '167-requal-flk04',
    candidateSha: CANDIDATE,
    evidenceRoot: root,
  });
  assert.equal(slotRows[0].rawPresent, false);
  assert.equal(slotRows[0].selectorVerified, false, 'a digest-mismatched TAP is untrusted and never verifies');
  assert.equal(slotRows[0].verdict, 'refused');
  assert.match(slotRows[0].reasons.join(' '), /does not re-match/);
});

/* ------------------------------------------------------------------ *
 * Refusal (e): audit-only rows offered as slots — the total cannot move
   (T-167-24: the aggregate cannot reach 120 by counting them).
 * ------------------------------------------------------------------ */
test('refusal (e): audit-only rows offered as slots never move the total', () => {
  const root = fs.mkdtempSync(path.join(TEST_ROOT, 'refusal-e-'));
  const slotShaped = {
    kind: 'outcome',
    attemptId: 'd89-impostor-slot1',
    slot: 1,
    slotConsumed: true,
    exit: { code: 0, signal: null, durationMs: 1 },
    tap: { matched: true, summary: { tests: 1, pass: 1, fail: 0, cancelled: 0, skipped: 0, todo: 0 } },
    stdoutSha256: EMPTY_SHA,
    classification: { class: 'clean-release' },
    tokenBinding: true,
    identityMissing: [],
  };
  const { slotRows, laneRow } = auditLane([...d89Rows(), slotShaped], {
    lane: 'd89-01',
    candidateSha: CANDIDATE,
    evidenceRoot: root,
  });
  assert.equal(slotRows.length, 0, 'no slot row may be produced from audit-only rows');
  assert.equal(laneRow.slots, 0, 'the d89-01 total is pinned to slots:0 by the registry');
  assert.equal(laneRow.auditOnly, 4, 'the rows are counted, never converted');
  assert.equal(laneRow.ok, true);
  assert.equal(laneRow.causality.claimed, false);
  assert.equal(laneRow.causality.holds, false, 'no causality is claimed for an audit-only lane');
});

/* ------------------------------------------------------------------ *
 * The clean batch: the auditor must be able to PASS, not only refuse.
 * ------------------------------------------------------------------ */
test('clean 20-slot batch passes with slots:20 auditOnly:0', () => {
  const root = fs.mkdtempSync(path.join(TEST_ROOT, 'clean-batch-'));
  const rows = cleanHistoricalBatch(root);
  const { slotRows, laneRow } = auditLane(rows, {
    lane: 'flk-04',
    cohort: '163-proof-corrected-candidate',
    candidateSha: CANDIDATE,
    evidenceRoot: root,
  });
  assert.equal(laneRow.slots, 20);
  assert.equal(laneRow.auditOnly, 0);
  assert.equal(slotRows.length, 20);
  for (const slot of slotRows) {
    assert.equal(slot.verdict, 'pass', `slot ${slot.slot} refused: ${slot.reasons.join('; ')}`);
    assert.equal(slot.selectorVerified, true);
    assert.equal(slot.firstExitIntegrity, true);
    assert.equal(slot.rawPresent, true);
    assert.match(slot.rawSha256, /^[0-9a-f]{64}$/);
  }
  assert.equal(laneRow.ok, true);
  assert.equal(laneRow.causality.holds, true);
  assert.equal(laneRow.causality.fixSha, LANES['flk-04'].causality.fixSha);
});

/* ------------------------------------------------------------------ *
 * Read-only assertions: no process-launching import; auditLane writes
   nothing anywhere (pure over its inputs).
 * ------------------------------------------------------------------ */
test('read-only: the module cannot launch a process and auditLane writes nothing', () => {
  assert.equal(MODULE_SOURCE.includes('child_process'), false, 'the auditor source must stay launch-free');
  const root = fs.mkdtempSync(path.join(TEST_ROOT, 'readonly-'));
  const rows = cleanHistoricalBatch(root);
  const before = snapshotTree(root);
  auditLane(rows, { lane: 'flk-04', cohort: '163-proof-corrected-candidate', candidateSha: CANDIDATE, evidenceRoot: root });
  const after = snapshotTree(root);
  assert.deepEqual(after, before, 'auditLane must not create, modify or delete any file');
});

/* ------------------------------------------------------------------ *
 * End-to-end CLI over a fully synthesized evidence tree.
 * ------------------------------------------------------------------ */
function buildEvidenceTree(root) {
  const manifestRows = [];
  for (const batch of ['SQLite/WAL-SEQ', 'SQLite/WAL-PAIR', 'PG/WAL-SEQ', 'PG/WAL-PAIR']) {
    for (let attempt = 1; attempt <= 20; attempt++) manifestRows.push(wal02Fixture(root, batch, attempt));
  }
  manifestRows.push({ kind: 'gate', engine: 'sqlite', cohort: 'ordinary-gate', tests: 33, exitCode: 0 });
  writeJsonl(path.join(root, LANES['wal-02'].sources[0].path), manifestRows);

  const flk04Phase = cleanHistoricalBatch(root);
  flk04Phase.push({
    kind: 'outcome',
    attemptId: '163-flk04-reference',
    slotKind: 'reference-uninstrumented',
    slotConsumed: false,
    wall: WALL,
    exit: { code: 0, signal: null, durationMs: 1 },
  });
  flk04Phase.push({ kind: 'session', sessionId: '163-flk04-proof-s1', boundary: 'FLK-04', wall: WALL });
  writeJsonl(path.join(root, LANES['flk-04'].sources[0].path), flk04Phase);
  const flk04BatchRows = Array.from({ length: 20 }, (_, i) => flk04BatchFixture(root, i + 1));
  flk04BatchRows.push({ kind: 'intent', attemptId: '167-flk04-requal-intent-1', slot: 1, wall: WALL });
  writeJsonl(path.join(root, LANES['flk-04'].sources[1].path), flk04BatchRows);

  const flk06Phase = Array.from({ length: 20 }, (_, i) => flk06PhaseFixture(i + 1));
  flk06Phase.push({ kind: 'proof-reference', boundary: 'FLK-06', wall: WALL });
  flk06Phase.push({ kind: 'proof-declaration', boundary: 'FLK-06', wall: WALL });
  writeJsonl(path.join(root, LANES['flk-06'].sources[0].path), flk06Phase);
  const flk06BatchRows = Array.from({ length: 20 }, (_, i) => flk06BatchFixture(root, i + 1));
  flk06BatchRows.push({ kind: 'proof-intent', slot: 1, wall: WALL });
  writeJsonl(path.join(root, LANES['flk-06'].sources[1].path), flk06BatchRows);

  writeJsonl(path.join(root, LANES['d89-01'].sources[0].path), d89Rows());
}

function baseEnv() {
  return { PATH: process.env.PATH ?? '' };
}

test('end-to-end CLI: --all --candidate --out over a synthesized evidence tree', () => {
  const root = fs.mkdtempSync(path.join(TEST_ROOT, 'e2e-'));
  buildEvidenceTree(root);
  const before = snapshotTree(root);
  const outDir = path.join(root, 'out');
  const run = spawnSync(process.execPath, [TOOL, '--all', '--candidate', CANDIDATE, '--out', outDir, '--evidence', root], {
    cwd: ROOT,
    env: baseEnv(),
    encoding: 'utf8',
  });
  assert.equal(run.status, 0, `exit ${run.status}\nstdout: ${run.stdout}\nstderr: ${run.stderr}`);

  const after = snapshotTree(root);
  const newEntries = after.filter(entry => !before.includes(entry));
  assert.deepEqual(
    newEntries.map(entry => entry.split(':')[0]).sort(),
    ['out/sc1-audit.jsonl', 'out/sc1-audit.md'],
    'the CLI writes exactly the two output files and nothing else',
  );

  const rows = fs.readFileSync(path.join(outDir, 'sc1-audit.jsonl'), 'utf8').trim().split('\n').map(JSON.parse);
  const slotRows = rows.filter(row => row.kind === 'sc1-audit');
  const laneRows = rows.filter(row => row.kind === 'sc1-audit-lane');
  assert.equal(laneRows.length, 4, 'one lane row per registered lane');
  const byLane = Object.fromEntries(laneRows.map(row => [row.lane, row]));
  assert.equal(byLane['wal-02'].slots, 80);
  assert.equal(byLane['wal-02'].auditOnly, 0);
  assert.equal(byLane['flk-04'].slots, 40, '20 historical + 20 requalified');
  assert.equal(byLane['flk-06'].slots, 40, '20 sealed + 20 requalified');
  assert.equal(byLane['d89-01'].slots, 0, 'audit-only rows never become slots');
  assert.equal(byLane['d89-01'].auditOnly, 3);
  for (const laneRow of laneRows) {
    assert.equal(typeof laneRow.causality.holds, 'boolean', 'causality assessed per lane');
    assert.equal(laneRow.ok, true, `lane ${laneRow.lane} must hold`);
  }
  assert.equal(slotRows.length, 160);
  const bad = slotRows.filter(row => !(row.selectorVerified && row.firstExitIntegrity && row.rawPresent));
  assert.deepEqual(bad, [], 'every audited slot passes all three bars');

  const md = fs.readFileSync(path.join(outDir, 'sc1-audit.md'), 'utf8');
  assert.match(md, /# SC1 audit/);
  assert.match(md, /audit-only/);
  assert.match(md, /holds/);
});

test('CLI usage: missing --candidate exits 2 with the usage line', () => {
  const root = fs.mkdtempSync(path.join(TEST_ROOT, 'usage-'));
  const run = spawnSync(process.execPath, [TOOL, '--all', '--out', path.join(root, 'out')], {
    cwd: ROOT,
    env: baseEnv(),
    encoding: 'utf8',
  });
  assert.equal(run.status, 2);
  assert.match(run.stderr, /--candidate/);
  assert.match(run.stderr, /usage:/);
});

/* 167-11 regression (Q7 Route A): audit-sc1's --candidate slot must accept
 * BOTH the seal's 40-hex git SHA and a 64-hex SHA; non-hex stays exit 2. */
test('audit-sc1 candidate validation (Q7 Route A): 40-hex accepted, 64-hex still accepted, non-hex refused', () => {
  const root = fs.mkdtempSync(path.join(TEST_ROOT, 'cand-'));
  const run = cand =>
    spawnSync(process.execPath, [TOOL, '--all', '--candidate', cand, '--out', path.join(root, 'out'), '--evidence', root], {
      cwd: ROOT,
      env: baseEnv(),
      encoding: 'utf8',
    });
  const r40 = run('c41da9907b2050ca326ab3185ecbe36376e22472');
  assert.notEqual(r40.status, 2, 'a 40-hex git SHA passes candidate validation');
  const r64 = run('a'.repeat(64));
  assert.notEqual(r64.status, 2, 'a 64-hex SHA is still accepted');
  const bad = run('zzz');
  assert.equal(bad.status, 2, 'a non-hex candidate still exits 2');
  assert.match(bad.stderr, /must be a 40-hex git SHA or a 64-hex SHA/);
});

/* ------------------------------------------------------------------ *
 * Q13 auditor amendment regressions (owner Combo ruling, 2026-12-09,
 * supersession #8). Three fixes, one test each:
 *   (a) rawPath base resolution — an evidence-dir-relative rawPath
 *       resolves against the rows file's directory when it does not
 *       exist under the evidence root;
 *   (b) spec-reporter vocabulary — ✔/✖ lines + `ℹ tests N` footers are
 *       evidence points equivalent to TAP lines;
 *   (c) owner waiver — the single ratified waiver (163 raw logs) marks
 *       affected slots waived with the bar value kept honest.
 * ------------------------------------------------------------------ */
test('Q13 fix (a): an evidence-dir-relative rawPath resolves against the rows-file directory', () => {
  const root = fs.mkdtempSync(path.join(TEST_ROOT, 'q13-rawpath-'));
  const rowsDirRel = LANES['flk-04'].sources[1].path; // …/167-*/evidence/proof-flk04.jsonl
  const rowsDir = path.join(root, path.posix.dirname(rowsDirRel));
  const tap = singleCaseTap(FLK04_SELECTOR);
  const rawRel = 'proof/flk-04/167-requal-flk04/1/attempt-stdout.tap'; // relative to the ROWS dir
  fs.mkdirSync(path.join(rowsDir, path.posix.dirname(rawRel)), { recursive: true });
  fs.writeFileSync(path.join(rowsDir, rawRel), tap);
  const row = {
    kind: 'outcome',
    attemptId: '167-flk04-requal-slot1-q13a',
    boundary: 'FLK-04',
    stage: 'requalify',
    slotKind: 'proof-isolated-traced',
    slotConsumed: true,
    wall: WALL,
    slot: 1,
    cohort: '167-requal-flk04',
    candidateSha: CANDIDATE,
    exit: { code: 0, signal: null, durationMs: 1 },
    tap: { matched: true, summary: { tests: 1, pass: 1, fail: 0, skipped: 0, cancelled: 0, todo: 0 } },
    classification: { class: 'clean-release', rationale: ['clean release observed'] },
    tokenBinding: true,
    identityMissing: [],
    rawPath: rawRel,
    rawSha256: sha256(tap),
    stdoutSha256: sha256(tap),
    stderrSha256: EMPTY_SHA,
  };
  const { slotRows, laneRow } = auditLane(
    (() => {
      /* Mirror runAudit's source annotation exactly: rows are read from
       * the rows file and tagged with its directory (non-enumerable). */
      writeJsonl(path.join(root, rowsDirRel), [row]);
      const loaded = JSON.parse(fs.readFileSync(path.join(root, rowsDirRel), 'utf8').trim());
      for (const r of [].concat(loaded)) {
        Object.defineProperty(r, '__srcDir', { value: rowsDir, enumerable: false, configurable: true });
      }
      return [].concat(loaded);
    })(),
    { lane: 'flk-04', cohort: '167-requal-flk04', candidateSha: CANDIDATE, evidenceRoot: root },
  );
  assert.equal(slotRows.length, 1);
  assert.equal(slotRows[0].rawPresent, true, `rawPresent refused: ${slotRows[0].reasons.join('; ')}`);
  assert.equal(slotRows[0].selectorVerified, true, `selector refused: ${slotRows[0].reasons.join('; ')}`);
  assert.equal(slotRows[0].verdict, 'pass', slotRows[0].reasons.join('; '));
  assert.equal(laneRow.ok, true);
});

test('Q13 fix (b): spec-reporter ✔/✖ lines and ℹ footers parse as TAP-equivalent evidence points', () => {
  const root = fs.mkdtempSync(path.join(TEST_ROOT, 'q13-spec-'));
  const specTap = [
    `✔ some other case (1.234ms)`,
    `▶ WAL suite`,
    `✔ ${WAL_SELECTOR} (4.369917ms)`,
    `✖ a failing case (2.0ms)`,
    `ℹ tests 36`,
    `ℹ pass 35`,
    `ℹ fail 1`,
    `ℹ skipped 0`,
  ].join('\n');
  const fixture = wal02Fixture(root, 'SQLite/WAL-SEQ', 21);
  fs.writeFileSync(path.join(root, fixture.artifact.replace(/run\.jsonl$/, 'stdout.tap')), specTap + '\n');
  fixture.stdoutSha256 = sha256(specTap + '\n');
  const { slotRows, laneRow } = auditLane([fixture], { lane: 'wal-02', cohort: null, candidateSha: null, evidenceRoot: root });
  assert.equal(slotRows.length, 1);
  assert.equal(slotRows[0].selectorVerified, true, `selector refused: ${slotRows[0].reasons.join('; ')}`);
  assert.equal(slotRows[0].verdict, 'pass', slotRows[0].reasons.join('; '));
  assert.equal(laneRow.ok, true);
  /* Direct parser contract: points, statuses, skip shape, footer. */
  const parsed = parseTap(specTap);
  assert.equal(parsed.tests, 36);
  const sel = parsed.points.filter(p => p.name === WAL_SELECTOR);
  assert.equal(sel.length, 1);
  assert.equal(sel[0].status, 'ok');
  const fail = parsed.points.find(p => p.name === 'a failing case');
  assert.equal(fail.status, 'not ok');
});

test('Q13 fix (c): the ratified 163 raw-log waiver marks slots waived with rawPresent kept honest', () => {
  const root = fs.mkdtempSync(path.join(TEST_ROOT, 'q13-waiver-'));
  /* Digest-only 163 rows whose recorded digest matches NOTHING under the
     lane raw root — the unrecoverable-raw-logs gap (ledger entry 19). */
  const rows = cleanHistoricalBatch(root).map(r => ({ ...r, stdoutSha256: 'ab'.repeat(32) }));
  const { slotRows, laneRow } = auditLane(rows, {
    lane: 'flk-04',
    cohort: '163-proof-corrected-candidate',
    candidateSha: CANDIDATE,
    evidenceRoot: root,
  });
  assert.equal(slotRows.length, 20);
  for (const slot of slotRows) {
    assert.equal(slot.rawPresent, false, 'the bar value stays honest — rawPresent is false');
    assert.deepEqual(slot.waived, ['rawPresent']);
    assert.equal(slot.verdict, 'pass', `slot ${slot.slot} refused without the waiver: ${slot.reasons.join('; ')}`);
    assert.match(slot.reasons.join('; '), /OWNER WAIVER applied — rawPresent/);
  }
  assert.equal(laneRow.ok, true, 'the lane holds with the named waiver');
  assert.equal(laneRow.waivers.length, 1);
  assert.equal(laneRow.waivers[0].bar, 'rawPresent');
  assert.equal(laneRow.waivers[0].slots, 20);
  assert.equal(laneRow.waivers[0].cohort, '163-proof-corrected-candidate');
  assert.match(laneRow.waivers[0].ratifiedBy, /Q13/);
  /* A different cohort gets NO waiver — the waiver is bounded. */
  const other = rows.map(r => ({ ...r, cohort: 'some-other-cohort' }));
  const { slotRows: otherSlots } = auditLane(other, { lane: 'flk-04', cohort: 'some-other-cohort', candidateSha: CANDIDATE, evidenceRoot: root });
  for (const slot of otherSlots) {
    assert.equal(slot.verdict, 'refused');
    assert.equal(slot.waived, undefined);
  }
});

test('WR-03 hardening: a corrupt JSONL source line is an honest inspectable refusal, not an unhandled rejection', () => {
  const root = fs.mkdtempSync(path.join(TEST_ROOT, 'corrupt-'));
  buildEvidenceTree(root);
  const target = path.join(root, LANES['wal-02'].sources[0].path);
  fs.appendFileSync(target, '{"kind":"gate", truncated\n');
  const outDir = path.join(root, 'out');
  const run = spawnSync(process.execPath, [TOOL, '--all', '--candidate', CANDIDATE, '--out', outDir, '--evidence', root], {
    cwd: ROOT,
    env: baseEnv(),
    encoding: 'utf8',
  });
  assert.equal(run.status, 1, `exit 1, never an unhandled rejection (stderr: ${run.stderr.slice(0, 400)})`);
  assert.doesNotMatch(run.stderr, /UnhandledPromiseRejection|at .*node:internal/, 'no raw stack trace — an honest refusal');
  // Both output files are still written: the refusal must be inspectable.
  assert.equal(fs.existsSync(path.join(outDir, 'sc1-audit.jsonl')), true);
  assert.equal(fs.existsSync(path.join(outDir, 'sc1-audit.md')), true);
  const rows = fs.readFileSync(path.join(outDir, 'sc1-audit.jsonl'), 'utf8').trim().split('\n').map(JSON.parse);
  const walLane = rows.find(row => row.kind === 'sc1-audit-lane' && row.lane === 'wal-02');
  assert.equal(walLane.ok, false, 'the lane with the corrupt source does not hold');
  const refusal = (walLane.refusals ?? []).join('; ');
  assert.match(refusal, /corrupt JSONL line/, 'the refusal names the corruption');
  assert.match(refusal, /161-EVIDENCE-MANIFEST\.jsonl line \d+/, 'the refusal names the file and the line');
});
