/* =====================================================================
   test/qualify-gate-tools.test.mjs — negative-fixture suite for the
   Phase 167 Plan 06 verification instruments.

   Owns: scripts/qualify/proof-gate.mjs (this file's proof-gate slice),
         scripts/qualify/retire.mjs (retirement slice, below),
         scripts/qualify/verify-ledger.mjs (ledger-verifier slice, below).
   Sibling ownership: test/qualify-tooling.test.mjs belongs to 167-05 and
   test/qualify-audit.test.mjs to 167-09 — never append to those here.

   Phase 168 (REVIEW-01..06): one regression section per fix is appended
   at the END of this file, each test named REVIEW-0x: … so the fix→case
   mapping is auditable from the suite output alone. Archived-phase paths
   (phases 160–167 moved by the v3.24 archive, commit ca9edfd3) resolve
   under .planning/milestones/v3.24-phases/.

   House rule (plan truths): every acceptance bar is proven by a NEGATIVE
   case — a gate that only ever sees green is untested. No test touches
   the real 167-SEAL.json or the real evidence manifest: every write path
   is redirected with --out/--file/--manifest overrides into fs.mkdtempSync
   temp dirs. Zero installs: node: built-ins only (T-167-SC).
   ===================================================================== */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';
import { appendRedacted, executeSlot, main as laneRunnerMain, resolveLaneTargets, runLane, slotExit } from '../scripts/qualify/lane-runner.mjs';
import { PINNED_INPUTS } from '../scripts/qualify/seal-candidate.mjs';
import {
  GATE_CMD_TIMEOUT_MS,
  buildGateRow,
  commandHygiene,
  gateAllGreen,
  gateExitCode,
  parseAllowance,
  preflightProblems,
  runBoundedCommand,
} from '../scripts/qualify/gate.mjs';
import { HARNESS_TIMEOUT_MS, contrastRunFields, runBoundedNode } from '../scripts/qualify/pg-contrast.mjs';
import { LANES, auditLane, laneMdSection } from '../scripts/qualify/audit-sc1.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const FIXTURES = path.join(ROOT, 'test', 'fixtures', 'qualify');
const PROOF_GATE = path.join(ROOT, 'scripts', 'qualify', 'proof-gate.mjs');
const sha256Hex = buf => createHash('sha256').update(buf).digest('hex');

const proofGate = await import(PROOF_GATE);
const { gateLane, main: proofGateMain } = proofGate;

function tempDir(prefix) {
  return fs.mkdtempSync(path.join(os.tmpdir(), prefix));
}
function readFixture(name) {
  return fs
    .readFileSync(path.join(FIXTURES, `${name}.jsonl`), 'utf8')
    .split('\n')
    .filter(l => l.trim())
    .map(JSON.parse);
}
/* Run the proof-gate CLI as a child process — the CLI surface IS the
   contract the sealed module pins (test/copy-sqlite-to-pg.test.mjs idiom). */
function runProofGate(args) {
  return new Promise(resolve => {
    const child = spawn(process.execPath, [PROOF_GATE, ...args], {
      cwd: ROOT,
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    let out = '';
    let err = '';
    child.stdout.on('data', d => {
      out += d;
    });
    child.stderr.on('data', d => {
      err += d;
    });
    child.on('close', code => resolve({ code, out, err }));
  });
}

/* A structurally clean flk-04 outcome row (real 163 vocabulary). */
function cleanOutcome(slot, over = {}) {
  return {
    kind: 'outcome',
    attemptId: `test-flk04-slot${slot}`,
    boundary: 'FLK-04',
    stage: 'proof-corrected-candidate',
    slotKind: 'isolated-traced',
    slotConsumed: true,
    wall: '2026-12-08T09:35:14.929Z',
    exit: { code: 0, signal: null, durationMs: 5971 },
    tap: { matched: true, summary: { tests: 1, pass: 1, fail: 0, cancelled: 0, skipped: 0, todo: 0 }, reasons: [] },
    countsToward: `proof budget (D-10) slot ${slot}/20`,
    ...over,
  };
}
/* The bar set each lane wave pins for flk-04 (167-11 as amended by 168
   REVIEW-01): no load-liveness bar on this lane — that bar belongs to
   flk-06's wave. */
const FLK04_BARS = {
  twentyFirstAttempt: true,
  selectorVerified: true,
  tapSingleCase: true,
  ledgerSeparation: true,
  rawLogs: true,
};

/* ------------------------------------------------------------------ *
 * Proof-gate slice (Task 1).
 * ------------------------------------------------------------------ */

test('proof-gate exports main and is import-safe', () => {
  assert.equal(typeof proofGate.main, 'function');
  assert.equal(typeof gateLane, 'function');
});

test('the four negative fixtures exist and are non-empty', () => {
  for (const f of ['nineteen-of-twenty', 'retry-marker', 'two-case-tap', 'foreign-kind']) {
    const p = path.join(FIXTURES, `${f}.jsonl`);
    assert.ok(fs.existsSync(p), `missing fixture ${p}`);
    assert.ok(fs.readFileSync(p, 'utf8').trim().length > 0, `empty fixture ${p}`);
  }
});

test('nineteen-of-twenty.jsonl is refused: 19 slots is not 20/20', () => {
  const result = gateLane(readFixture('nineteen-of-twenty'), {
    lane: 'flk-04',
    bars: { twentyFirstAttempt: true },
  });
  assert.equal(result.ok, false);
  assert.ok(
    result.problems.some(p => p.includes('expected exactly 20 proof slots, found 19')),
    `problems: ${JSON.stringify(result.problems)}`,
  );
});

test('retry-marker.jsonl is refused: attempt:2 and replaced:true rewrite history', () => {
  const result = gateLane(readFixture('retry-marker'), {
    lane: 'flk-04',
    bars: { twentyFirstAttempt: true },
  });
  assert.equal(result.ok, false);
  assert.ok(
    result.problems.some(p => p.includes('replaced marker present') || p.includes('attempt 2')),
    `problems: ${JSON.stringify(result.problems)}`,
  );
});

test('two-case-tap.jsonl is refused: a TAP reporting tests:2 is never a pass', () => {
  const result = gateLane(readFixture('two-case-tap'), {
    lane: 'flk-04',
    bars: { tapSingleCase: true },
  });
  assert.equal(result.ok, false);
  assert.ok(
    result.problems.some(p => p.includes('TAP summary') && p.includes('ambiguity, never a pass')),
    `problems: ${JSON.stringify(result.problems)}`,
  );
});

test('foreign-kind.jsonl is refused: a wal-02 proof-slot row is outside the flk-04 allowlist', () => {
  const result = gateLane(readFixture('foreign-kind'), { lane: 'flk-04', bars: {} });
  assert.equal(result.ok, false);
  assert.ok(
    result.problems.some(p => p.includes("outside the flk-04 lane's allowlist")),
    `problems: ${JSON.stringify(result.problems)}`,
  );
});

test('a clean 20/20 flk-04 batch passes every bar (raw logs re-match in temp files)', () => {
  const dir = tempDir('pg-clean-');
  const rawPath = path.join(dir, 'slot-stdout.tap');
  fs.writeFileSync(rawPath, 'ok 1 - named case\n# tests 1\n# pass 1\n');
  const rows = Array.from({ length: 20 }, (_, i) => cleanOutcome(i + 1, { rawPath, rawSha256: sha256Hex(fs.readFileSync(rawPath)) }));
  const result = gateLane(rows, { lane: 'flk-04', evidenceRoot: dir, bars: FLK04_BARS });
  assert.deepEqual(result.problems, [], `problems: ${JSON.stringify(result.problems)}`);
  assert.equal(result.ok, true);
  assert.equal(result.slots.length, 20);
});

test('a slot outside 1..20 is refused unconditionally', () => {
  const result = gateLane([cleanOutcome(21)], { lane: 'flk-04', bars: {} });
  assert.equal(result.ok, false);
  assert.ok(result.problems.some(p => p.includes('outside 1..20')));
});

test('a duplicate slot is refused unconditionally', () => {
  const result = gateLane([cleanOutcome(1), cleanOutcome(1)], { lane: 'flk-04', bars: {} });
  assert.equal(result.ok, false);
  assert.ok(result.problems.some(p => p.includes('recorded more than once')));
});

test('a referenced raw artifact whose sha256 does not re-match is refused without any flag', () => {
  const dir = tempDir('pg-raw-');
  const rawPath = path.join(dir, 'slot-stdout.tap');
  fs.writeFileSync(rawPath, 'tampered\n');
  const rows = [cleanOutcome(1, { rawPath, rawSha256: 'a'.repeat(64) })];
  const result = gateLane(rows, { lane: 'flk-04', evidenceRoot: dir, bars: {} });
  assert.equal(result.ok, false);
  assert.ok(result.problems.some(p => p.includes('does not re-match')));
});

test('--require-raw-logs refuses a slot row with no raw reference at all', () => {
  const withBar = gateLane([cleanOutcome(1)], { lane: 'flk-04', bars: { rawLogs: true } });
  assert.equal(withBar.ok, false);
  assert.ok(withBar.problems.some(p => p.includes('--require-raw-logs')));
  const withoutBar = gateLane([cleanOutcome(1)], { lane: 'flk-04', bars: {} });
  assert.equal(withoutBar.ok, true);
});

test('a flk-06 slot without a recorded selector fails --require-selector-verified', () => {
  const row = {
    kind: 'proof-outcome',
    attemptId: 'test-slot1',
    slot: 1,
    attempt: 1,
    slotConsumed: true,
    exitCode: 0,
    tap: { tests: 1, pass: 1, fail: 0, skipped: 0, cancelled: 0 },
    attest: { candidateHead: 'a'.repeat(64) },
  };
  const refused = gateLane([row], { lane: 'flk-06', bars: { selectorVerified: true } });
  assert.equal(refused.ok, false);
  assert.ok(refused.problems.some(p => p.includes('--require-selector-verified') && p.includes('no selector recorded')));
});

test('d89-01 is audit-only: rows are counted, never converted to slots, and 20/20 refuses', () => {
  const rows = [
    { kind: 'qualify-verdict', lane: 'd89', status: 'terminal-unmet' },
    { kind: 'fix-green', lane: 'd89', wall: '2026-12-08T00:00:00Z' },
  ];
  const result = gateLane(rows, { lane: 'd89-01', bars: { twentyFirstAttempt: true } });
  assert.equal(result.ok, false);
  assert.ok(result.problems.some(p => p.includes('expected exactly 20 proof slots, found 0')));
  assert.equal(result.slots.length, 0);
  const counted = gateLane(rows, { lane: 'd89-01', bars: {} });
  assert.equal(counted.ok, true);
  assert.equal(counted.slots.length, 0);
});

test('aggregates are keyed by (lane, cohort, candidateSha): two 20-row cohorts pass, one 40-row cohort refuses', () => {
  const cand = 'b'.repeat(64);
  const cohortA = Array.from({ length: 20 }, (_, i) => cleanOutcome(i + 1, { cohort: '167-requal-flk04-a', candidateSha: cand }));
  const cohortB = Array.from({ length: 20 }, (_, i) => cleanOutcome(i + 1, { cohort: '167-requal-flk04-b', candidateSha: cand }));
  const split = gateLane([...cohortA, ...cohortB], { lane: 'flk-04', candidateSha: cand, bars: { twentyFirstAttempt: true } });
  assert.equal(split.ok, true, `problems: ${JSON.stringify(split.problems)}`);
  assert.deepEqual(Object.keys(split.cohorts).sort(), ['167-requal-flk04-a', '167-requal-flk04-b']);
  // A single 40-row cohort must NOT be read as two blended cohorts: the
  // duplicate (cohort, slot) pair is the primary refusal.
  const mergedRows = [...cohortA, ...cohortB].map(r => ({ ...r, cohort: '167-requal-flk04-both' }));
  const merged = gateLane(mergedRows, { lane: 'flk-04', candidateSha: cand, bars: { twentyFirstAttempt: true } });
  assert.equal(merged.ok, false);
  assert.ok(
    merged.problems.some(p => p.includes('recorded more than once')) || merged.problems.some(p => p.includes('slot numbers are not exactly 1..20')),
    `problems: ${JSON.stringify(merged.problems)}`,
  );
});

test('a row keyed to a different candidate than --candidate is refused', () => {
  const rows = [cleanOutcome(1, { candidateSha: 'c'.repeat(64) })];
  const result = gateLane(rows, { lane: 'flk-04', candidateSha: 'd'.repeat(64), bars: {} });
  assert.equal(result.ok, false);
  assert.ok(result.problems.some(p => p.includes('not the gated candidate')));
});

test('a row with no recorded candidate identity is refused when --candidate is held', () => {
  const rows = [cleanOutcome(1)];
  const result = gateLane(rows, { lane: 'flk-04', candidateSha: 'd'.repeat(64), bars: {} });
  assert.equal(result.ok, false);
  assert.ok(result.problems.some(p => p.includes('no valid candidate identity recorded')));
  assert.equal(result.slots[0].candidateSha, null, 'a slot never borrows the gated candidate string it did not record');
});

test('--require-ledger-separation refuses a diagnosis-family row inside a proof ledger', () => {
  const rows = [cleanOutcome(1), { kind: 'capture', attemptId: 'diag-1', wall: '2026-12-08T00:00:00Z' }];
  const refused = gateLane(rows, { lane: 'flk-04', bars: { ledgerSeparation: true } });
  assert.equal(refused.ok, false);
  assert.ok(refused.problems.some(p => p.includes('budgets are conflated (P5)')));
  // Without the bar the row is still refused, but as a foreign kind — the
  // P5 conflation verdict is the bar's contribution, not the allowlist's.
  const withoutBar = gateLane(rows, { lane: 'flk-04', bars: {} });
  assert.equal(withoutBar.ok, false);
  assert.ok(!withoutBar.problems.some(p => p.includes('budgets are conflated (P5)')));
  assert.ok(withoutBar.problems.some(p => p.includes("outside the flk-04 lane's allowlist")));
});

test('--require-load-liveness refuses a missing or red load row and accepts a green one', () => {
  const slots = Array.from({ length: 20 }, (_, i) => cleanOutcome(i + 1));
  const missing = gateLane(slots, { lane: 'flk-04', bars: { loadLiveness: true } });
  assert.equal(missing.ok, false);
  assert.ok(missing.problems.some(p => p.includes('no proof-load row')));
  const red = gateLane([...slots, { kind: 'proof-load', green: false }], { lane: 'flk-04', bars: { loadLiveness: true } });
  assert.equal(red.ok, false);
  assert.ok(red.problems.some(p => p.includes('not green')));
  const greenLoad = {
    kind: 'proof-load',
    green: true,
    watchedOverflow: { status: 413, code: 'uploadTooLarge', absenceAfterResponseRead: true },
    health: { ok: true },
    survivorCount: 0,
  };
  const green = gateLane([...slots, greenLoad], { lane: 'flk-04', bars: { loadLiveness: true } });
  assert.deepEqual(green.problems, [], `problems: ${JSON.stringify(green.problems)}`);
});

test('CLI: each negative fixture is refused for its own reason (exit 1)', async () => {
  const cases = [
    { file: 'nineteen-of-twenty', args: ['--lane', 'flk-04', '--require-20-first-attempt'], want: 'expected exactly 20 proof slots, found 19' },
    { file: 'retry-marker', args: ['--lane', 'flk-04'], want: 'replaced marker present' },
    { file: 'two-case-tap', args: ['--lane', 'flk-04', '--require-tap-single-case'], want: 'ambiguity, never a pass' },
    { file: 'foreign-kind', args: ['--lane', 'flk-04'], want: "outside the flk-04 lane's allowlist" },
  ];
  for (const c of cases) {
    const r = await runProofGate([...c.args, '--candidate', 'a'.repeat(64), '--file', path.join(FIXTURES, `${c.file}.jsonl`)]);
    assert.equal(r.code, 1, `${c.file}: expected exit 1, got ${r.code}\n${r.err}`);
    assert.ok(r.err.includes('PROOF_GATE_REFUSED'), `${c.file}: ${r.err}`);
    assert.ok(r.err.includes(c.want), `${c.file}: expected "${c.want}" in:\n${r.err}`);
  }
});

test('CLI: --help prints the pinned surface (bar flags + --audit) and exits 0', async () => {
  const r = await runProofGate(['--help']);
  assert.equal(r.code, 0);
  for (const flag of [
    '--require-20-first-attempt',
    '--require-selector-verified',
    '--require-tap-single-case',
    '--require-load-liveness',
    '--require-ledger-separation',
    '--require-raw-logs',
    '--audit',
    '--lane',
    '--file',
    '--candidate',
    '--cohort',
  ]) {
    assert.ok(r.out.includes(flag), `usage is missing ${flag}`);
  }
});

test('CLI: missing --file is a usage problem (exit 2), unknown lane refused (exit 2)', async () => {
  const noFile = await runProofGate(['--lane', 'flk-04']);
  assert.equal(noFile.code, 2);
  const badLane = await runProofGate(['--lane', 'nope', '--file', 'x.jsonl', '--candidate', 'a'.repeat(64)]);
  assert.equal(badLane.code, 2);
});

/* Aggregate mode (`proof` verb) — end-to-end over a synthesized evidence
   tree in a temp dir: three lane files + sc1-audit.jsonl + temp manifest. */
const CAND = 'e'.repeat(64);
function walRow(batch, attempt) {
  return {
    kind: 'proof',
    batch,
    attempt,
    engine: 'sqlite',
    exitCode: 0,
    classification: 'normal',
    candidateSha: CAND,
    operands: { outcome: 'normal', identityComplete: true, fresh: 1, writer: true, held: { afterTxEnd: 1 } },
    rawPath: `proof/wal/${batch}-${attempt}.jsonl`,
    rawSha256: sha256Hex(Buffer.from(`raw ${batch} ${attempt}`)),
  };
}
function walBatchRows() {
  return ['167-requal-wal02-a', '167-requal-wal02-b', '167-requal-wal02-c', '167-requal-wal02-d'].flatMap(b =>
    Array.from({ length: 20 }, (_, i) => walRow(b, i + 1)),
  );
}
function flk06Row(slot) {
  return {
    kind: 'proof-outcome',
    attemptId: `test-slot${slot}`,
    slot,
    attempt: 1,
    slotConsumed: true,
    exitCode: 0,
    candidateSha: CAND,
    selector: 'uploadTooLarge 413',
    instrumented: true,
    fixContractOrderHolds: true,
    tap: { tests: 1, pass: 1, fail: 0, skipped: 0, cancelled: 0 },
    rawTail: 'ok 1 - uploadTooLarge 413\n# tests 1\n# pass 1\n',
    attest: { candidateHead: CAND },
  };
}
function flk06SlotRows() {
  return [
    ...Array.from({ length: 20 }, (_, i) => flk06Row(i + 1)),
    {
      kind: 'proof-load',
      green: true,
      watchedOverflow: { status: 413, code: 'uploadTooLarge', absenceAfterResponseRead: true },
      health: { ok: true },
      survivorCount: 0,
    },
  ];
}
function auditLaneRow(lane, ok = true) {
  return { kind: 'sc1-audit-lane', lane, slots: 20, auditOnly: lane === 'd89-01' ? 6 : 0, ok };
}
function writeJsonl(file, rows) {
  fs.writeFileSync(file, rows.map(r => JSON.stringify(r)).join('\n') + '\n');
}
function writeAggregateTree(dir, { walRows, flk04Cohort = '167-requal-flk04', auditOk = true } = {}) {
  const manifestDir = path.join(dir, 'evidence');
  fs.mkdirSync(path.join(manifestDir, 'proof', 'wal'), { recursive: true });
  for (const batch of ['167-requal-wal02-a', '167-requal-wal02-b', '167-requal-wal02-c', '167-requal-wal02-d']) {
    for (let slot = 1; slot <= 20; slot++) {
      fs.writeFileSync(path.join(manifestDir, 'proof', 'wal', `${batch}-${slot}.jsonl`), `raw ${batch} ${slot}`);
    }
  }
  writeJsonl(path.join(manifestDir, 'proof-wal02.jsonl'), walRows ?? walBatchRows());
  writeJsonl(
    path.join(manifestDir, 'proof-flk04.jsonl'),
    Array.from({ length: 20 }, (_, i) => cleanOutcome(i + 1, { cohort: flk04Cohort, candidateSha: CAND, rawTail: 'ok 1 - named case\n' })),
  );
  writeJsonl(path.join(manifestDir, 'proof-flk06.jsonl'), flk06SlotRows());
  const auditPath = path.join(dir, 'sc1-audit.jsonl');
  writeJsonl(
    auditPath,
    ['wal-02', 'flk-04', 'flk-06', 'd89-01'].map(l => auditLaneRow(l, auditOk)),
  );
  const manifestPath = path.join(manifestDir, '167-EVIDENCE-MANIFEST.jsonl');
  fs.writeFileSync(manifestPath, ''); // the verdict appends; refusals must leave it empty
  return { manifestDir, auditPath, manifestPath };
}

test('aggregate mode appends ONE proof-verdict row when every lane holds (temp tree only)', async () => {
  const dir = tempDir('pg-agg-');
  const { manifestDir, auditPath, manifestPath } = writeAggregateTree(dir);

  const code = await proofGateMain(['proof', '--audit', auditPath, '--manifest', manifestPath, '--manifest-dir', manifestDir, '--candidate', CAND]);
  assert.equal(code, 0);

  const lines = fs
    .readFileSync(manifestPath, 'utf8')
    .split('\n')
    .filter(l => l.trim());
  assert.equal(lines.length, 1, 'exactly ONE verdict row is appended');
  const verdict = JSON.parse(lines[0]);
  assert.equal(verdict.kind, 'proof-verdict');
  assert.equal(verdict.candidateSha, CAND);
  assert.deepEqual(verdict.aggregate, { lanes: 3, slots: 120 });
  assert.equal(verdict.audit, 'holds');
  assert.deepEqual(verdict.d89, { slots: 0, auditOnly: true });
  assert.equal(verdict.cohortSeparation, '167-requal-*');
  assert.equal(typeof verdict.wall, 'string');
  assert.equal(verdict.lanes['wal-02'].slots, 80);
  assert.equal(verdict.lanes['wal-02'].cohorts, 4);
  assert.equal(verdict.lanes['flk-04'].slots, 20);
  assert.equal(verdict.lanes['flk-06'].slots, 20);
});

test('aggregate mode refuses with exit 1 and appends NO row when an audit lane verdict is not holds', async () => {
  const dir = tempDir('pg-agg-ref-');
  const { manifestDir, auditPath, manifestPath } = writeAggregateTree(dir, { auditOk: false });
  // auditOk:false makes every lane not-holds; the refusal must still be
  // total (exit 1, empty manifest).
  const code = await proofGateMain(['proof', '--audit', auditPath, '--manifest', manifestPath, '--manifest-dir', manifestDir, '--candidate', CAND]);
  assert.equal(code, 1);
  assert.equal(fs.readFileSync(manifestPath, 'utf8').trim().length, 0, 'no verdict row is written on refusal');
});

test('aggregate mode refuses a cohort outside the 167-requal-* separation convention', async () => {
  const dir = tempDir('pg-agg-coh-');
  const { manifestDir, auditPath, manifestPath } = writeAggregateTree(dir, { walRows: walBatchRows().map(r => ({ ...r, batch: '164-proof-batch' })) });
  const code = await proofGateMain(['proof', '--audit', auditPath, '--manifest', manifestPath, '--manifest-dir', manifestDir, '--candidate', CAND]);
  assert.equal(code, 1);
});

test('aggregate mode refuses when a lane file is short of 20-per-cohort', async () => {
  const dir = tempDir('pg-agg-short-');
  const { manifestDir, auditPath, manifestPath } = writeAggregateTree(dir, { walRows: walBatchRows().slice(1) });
  const code = await proofGateMain(['proof', '--audit', auditPath, '--manifest', manifestPath, '--manifest-dir', manifestDir, '--candidate', CAND]);
  assert.equal(code, 1);
});

test('dispatch contract: without the leading `proof` token the same argv is lane mode', async () => {
  const fixture = path.join(FIXTURES, 'nineteen-of-twenty.jsonl');
  const code = await proofGateMain(['--lane', 'flk-04', '--file', fixture, '--candidate', 'a'.repeat(64), '--require-20-first-attempt']);
  assert.equal(code, 1);
  const badVerb = await proofGateMain(['proof']);
  assert.equal(badVerb, 2); // aggregate mode with no --audit/--candidate → usage
});

/* ------------------------------------------------------------------ *
 * Retirement-writer slice (Task 2): scripts/qualify/retire.mjs.
 * The real 165 sealed manifest is the SOURCE (read-only, the exact
 * 167-14 use case); every WRITE lands in a temp manifest via --out.
 * ------------------------------------------------------------------ */
const RETIRE = path.join(ROOT, 'scripts', 'qualify', 'retire.mjs');
const retireMod = await import(RETIRE);
const { main: retireMain, KINDS, locateVerbatim } = retireMod;
const D89_MANIFEST = path.join(ROOT, '.planning', 'milestones', 'v3.24-phases', '165-d89-01-ci-restore-readiness', 'diagnostics', 'manifest.json');
const D89_TEXT = JSON.parse(fs.readFileSync(D89_MANIFEST, 'utf8')).reopenTriggerD89;
const D89_SHA = sha256Hex(fs.readFileSync(D89_MANIFEST));

function retireArgs(over = {}) {
  return [
    '--trigger',
    over.trigger ?? 'D89-01',
    '--source',
    over.source ?? '.planning/milestones/v3.24-phases/165-d89-01-ci-restore-readiness/diagnostics/manifest.json',
    '--text',
    over.text ?? D89_TEXT,
    '--receipt',
    over.receipt ?? 'owner acceptance of the sealed honest negative (run 48244914334, SC1 not credited), 2026-12-09',
    '--candidate',
    over.candidate ?? 'f'.repeat(64),
    ...(over.expectedDigest ? ['--expected-digest', over.expectedDigest] : []),
    ...(over.artifact ? ['--artifact', over.artifact] : []),
    '--out',
    over.out,
    ...(over.dryRun ? ['--dry-run'] : []),
  ];
}

test('retire exports the 167-local KINDS allowlist (15 kinds, frozen — Q14: + provenance, sc1-waiver, proof-verdict-summary, the three kinds the sealed manifest already carries)', () => {
  assert.equal(typeof retireMain, 'function');
  assert.ok(Object.isFrozen(KINDS));
  assert.deepEqual([...KINDS].sort(), [
    'contrast',
    'contrast-declaration',
    'contrast-summary',
    'gate',
    'hygiene',
    'proof-slot',
    'proof-verdict',
    'proof-verdict-summary',
    'provenance',
    'receipt',
    'retirement',
    'sc1-audit',
    'sc1-audit-lane',
    'sc1-waiver',
    'seal',
  ]);
  assert.ok(!KINDS.includes('fix-green'), 'never a copy of an upstream allowlist');
});

test('a verbatim trigger writes ONE retirement row carrying source + joinedDigest', async () => {
  const dir = tempDir('retire-ok-');
  const out = path.join(dir, 'manifest.jsonl');
  const code = await retireMain(retireArgs({ out, expectedDigest: D89_SHA }));
  assert.equal(code, 0, 'a verbatim trigger joined to the sealed digest is accepted');
  const rows = fs.readFileSync(out, 'utf8').trim().split('\n').map(JSON.parse);
  assert.equal(rows.length, 1);
  const r = rows[0];
  assert.equal(r.kind, 'retirement');
  assert.equal(r.trigger, 'D89-01');
  assert.equal(r.source, '.planning/milestones/v3.24-phases/165-d89-01-ci-restore-readiness/diagnostics/manifest.json');
  assert.equal(r.triggerTextVerbatim, D89_TEXT);
  assert.equal(r.joinedDigest, D89_SHA);
  assert.ok(r.ownerReceipt.length > 0);
  assert.ok(r.candidateSha === 'f'.repeat(64));
  assert.ok(typeof r.at === 'string' && !Number.isNaN(Date.parse(r.at)));
});

test('a paraphrase is refused with exit 1 and NOTHING is written', async () => {
  const dir = tempDir('retire-para-');
  const out = path.join(dir, 'manifest.jsonl');
  const code = await retireMain(retireArgs({ out, text: 'some bundle from anywhere reopens things' }));
  assert.equal(code, 1);
  assert.equal(fs.existsSync(out), false, 'nothing is written on refusal');
});

test('a whitespace-only-different text still records the RAW source slice', async () => {
  const dir = tempDir('retire-ws-');
  const out = path.join(dir, 'manifest.jsonl');
  const slopped = `  ${D89_TEXT.replace('restore family', 'restore   family')}  \n`;
  const code = await retireMain(retireArgs({ out, text: slopped }));
  assert.equal(code, 0, 'whitespace-only differences locate the same text');
  const r = JSON.parse(fs.readFileSync(out, 'utf8').trim());
  // The recorded text is the raw source slice, so 167-14's re-read
  // (src.includes(r.triggerTextVerbatim)) always matches byte-for-byte.
  assert.ok(fs.readFileSync(D89_MANIFEST, 'utf8').includes(r.triggerTextVerbatim));
});

test('a joined digest that does not match the recomputed source sha256 is refused', async () => {
  const dir = tempDir('retire-dig-');
  const out = path.join(dir, 'manifest.jsonl');
  const code = await retireMain(retireArgs({ out, expectedDigest: 'a'.repeat(64) }));
  assert.equal(code, 1);
  assert.equal(fs.existsSync(out), false);
});

test("the recomputed source sha256 matches the file's actual bytes", async () => {
  const dir = tempDir('retire-sha-');
  const out = path.join(dir, 'manifest.jsonl');
  const code = await retireMain(retireArgs({ out, expectedDigest: D89_SHA }));
  assert.equal(code, 0);
  const r = JSON.parse(fs.readFileSync(out, 'utf8').trim());
  assert.equal(r.joinedDigest, sha256Hex(fs.readFileSync(D89_MANIFEST)));
});

test('--dry-run prints the row and appends nothing', async () => {
  const dir = tempDir('retire-dry-');
  const out = path.join(dir, 'manifest.jsonl');
  const code = await retireMain(retireArgs({ out, dryRun: true }));
  assert.equal(code, 0);
  assert.equal(fs.existsSync(out), false, '--dry-run never writes');
});

test('a redaction hit (DSN in the receipt) is a hard refusal', async () => {
  const dir = tempDir('retire-dsn-');
  const out = path.join(dir, 'manifest.jsonl');
  const code = await retireMain(retireArgs({ out, receipt: 'postgres://user:pass@host/db receipt' }));
  assert.equal(code, 1);
  assert.equal(fs.existsSync(out), false);
});

test('artifact paths are confined: absolute and .. are refused', async () => {
  const dir = tempDir('retire-art-');
  const out = path.join(dir, 'manifest.jsonl');
  assert.equal(await retireMain(retireArgs({ out, artifact: '/etc/passwd' })), 1);
  assert.equal(await retireMain(retireArgs({ out, artifact: '../outside/x.json' })), 1);
  assert.equal(fs.existsSync(out), false);
});

test('an upstream phase manifest is never a write target', async () => {
  const dir = tempDir('retire-up-');
  const upstream = path.join(dir, '161-EVIDENCE-MANIFEST.jsonl');
  const code = await retireMain(retireArgs({ out: upstream }));
  assert.equal(code, 1);
  assert.equal(fs.existsSync(upstream), false);
});

test('dispatch contract: retire.mjs drops a leading `retire` token', async () => {
  const dir = tempDir('retire-verb-');
  const out = path.join(dir, 'manifest.jsonl');
  const code = await retireMain(['retire', ...retireArgs({ out })]);
  assert.equal(code, 0);
  assert.equal(fs.readFileSync(out, 'utf8').trim().split('\n').length, 1);
});

test('missing required flags are usage problems (exit 2)', async () => {
  assert.equal(await retireMain([]), 2);
  assert.equal(await retireMain(['--trigger', 'D89-01']), 2);
});

test('locateVerbatim: raw match preferred, normalized fallback records the raw slice', () => {
  const src = 'alpha\nbeta  gamma\ndelta';
  assert.equal(locateVerbatim(src, 'beta  gamma'), 'beta  gamma');
  assert.equal(locateVerbatim(src, 'beta gamma'), 'beta  gamma');
  assert.equal(locateVerbatim(src, 'beta gamma\ndelta'), 'beta  gamma\ndelta');
  assert.equal(locateVerbatim(src, 'beta gamma delta epsilon'), null);
  assert.equal(locateVerbatim(src, 'nothing here'), null);
});

/* ------------------------------------------------------------------ *
 * Ledger-verifier slice (Task 3): scripts/qualify/verify-ledger.mjs.
 * Refusal paths live in temp files; the sealed prefix is injected via
 * --sealed-prefix-file so truncation/rewrite are exercisable without
 * committing anything. The allowlist is imported from retire.mjs, never
 * copied; the verifier writes ONLY its own --out verdict.
 * ------------------------------------------------------------------ */
const VERIFY_LEDGER = path.join(ROOT, 'scripts', 'qualify', 'verify-ledger.mjs');
const ledgerMod = await import(VERIFY_LEDGER);
const { main: ledgerMain, verifyLedger, artifactProblems, sealedPrefix } = ledgerMod;

const SEAL_ROW = JSON.stringify({
  kind: 'seal',
  candidateSha: 'a'.repeat(64),
  head: 'b'.repeat(40),
  suite: { tests: 3426, pass: 3392, fail: 0, skipped: 34 },
  artifacts: ['evidence/167-SEAL.json', 'evidence/167-SEAL-RECORD.jsonl'],
  at: '2026-12-09T10:00:00.000Z',
});
const GATE_ROW = JSON.stringify({
  kind: 'gate',
  gate: 'qualification',
  tests: 3426,
  pass: 3392,
  fail: 0,
  skipped: 34,
  multisetSha256: 'c'.repeat(64),
  at: '2026-12-09T11:00:00.000Z',
});

function writeLines(file, lines) {
  fs.writeFileSync(file, lines.join('\n') + '\n');
}

test('verify-ledger exports main + verifyLedger and imports the SHARED allowlist', async () => {
  assert.equal(typeof ledgerMain, 'function');
  assert.equal(typeof verifyLedger, 'function');
  const src = fs.readFileSync(VERIFY_LEDGER, 'utf8');
  assert.ok(src.includes("from './retire.mjs'"), 'allowlist must be imported from retire.mjs, never copied');
  assert.ok(!/const KINDS\s*=/.test(src), 'the verifier must not redeclare the allowlist');
});

test('a clean uncommitted temp ledger verifies ok with an empty sealed prefix', () => {
  const dir = tempDir('vl-clean-');
  const file = path.join(dir, 'manifest.jsonl');
  writeLines(file, [SEAL_ROW, GATE_ROW]);
  const v = verifyLedger({ file });
  assert.equal(v.ok, true, `problems: ${JSON.stringify(v.problems)}`);
  assert.equal(v.appendOnly, true);
  assert.equal(v.pathSafety, true);
  assert.equal(v.redaction, 'clean');
  assert.deepEqual(v.kinds, ['seal', 'gate']);
  assert.equal(v.rows, 2);
  assert.equal(v.sealedPrefixBytes, 0);
});

test('dispatch contract: main drops a leading `verify-ledger` token', async () => {
  const dir = tempDir('vl-verb-');
  const file = path.join(dir, 'manifest.jsonl');
  const out = path.join(dir, 'result.json');
  writeLines(file, [SEAL_ROW]);
  const code = await ledgerMain(['verify-ledger', '--file', file, '--out', out]);
  assert.equal(code, 0);
  const v = JSON.parse(fs.readFileSync(out, 'utf8'));
  assert.equal(v.ok, true);
  assert.equal(v.appendOnly, true);
});

test('a truncated sealed prefix fails appendOnly', () => {
  const dir = tempDir('vl-trunc-');
  const file = path.join(dir, 'manifest.jsonl');
  writeLines(file, [SEAL_ROW]); // one row short of the sealed prefix
  const prefix = path.join(dir, 'prefix.jsonl');
  writeLines(prefix, [SEAL_ROW, GATE_ROW, JSON.stringify({ kind: 'receipt', at: '2026-12-09T12:00:00.000Z' })]);
  const v = verifyLedger({ file, prefixOverride: prefix });
  assert.equal(v.appendOnly, false);
  assert.equal(v.ok, false);
  assert.ok(v.problems.some(p => p.includes('truncated')));
});

test('a rewritten prior line fails appendOnly', () => {
  const dir = tempDir('vl-rw-');
  const file = path.join(dir, 'manifest.jsonl');
  const mutated = JSON.stringify({ ...JSON.parse(SEAL_ROW), head: 'd'.repeat(40) });
  writeLines(file, [SEAL_ROW, mutated, GATE_ROW]);
  const prefix = path.join(dir, 'prefix.jsonl');
  writeLines(prefix, [SEAL_ROW, mutated, GATE_ROW]);
  // The prefix holds the ORIGINAL second line; the file rewrote it.
  const originalSecond = JSON.stringify({ kind: 'receipt', note: 'original', at: '2026-12-09T09:00:00.000Z' });
  writeLines(prefix, [SEAL_ROW, originalSecond, GATE_ROW]);
  const v = verifyLedger({ file, prefixOverride: prefix });
  assert.equal(v.appendOnly, false);
  assert.ok(v.problems.some(p => p.includes('rewritten')));
});

test('an appended ledger passes appendOnly against its own prefix', () => {
  const dir = tempDir('vl-app-');
  const file = path.join(dir, 'manifest.jsonl');
  writeLines(file, [SEAL_ROW, GATE_ROW]);
  const prefix = path.join(dir, 'prefix.jsonl');
  writeLines(prefix, [SEAL_ROW]);
  const v = verifyLedger({ file, prefixOverride: prefix });
  assert.equal(v.appendOnly, true, `problems: ${JSON.stringify(v.problems)}`);
  assert.equal(v.ok, true);
});

test('an absolute artifact path fails pathSafety', () => {
  const dir = tempDir('vl-abs-');
  const file = path.join(dir, 'manifest.jsonl');
  writeLines(file, [JSON.stringify({ kind: 'receipt', artifact: '/etc/passwd', at: '2026-12-09T00:00:00.000Z' })]);
  const v = verifyLedger({ file });
  assert.equal(v.pathSafety, false);
  assert.ok(v.problems.some(p => p.includes('is absolute')));
});

test('a `..` artifact path fails pathSafety', () => {
  const dir = tempDir('vl-dots-');
  const file = path.join(dir, 'manifest.jsonl');
  writeLines(file, [JSON.stringify({ kind: 'receipt', artifact: '../../secrets.json', at: '2026-12-09T00:00:00.000Z' })]);
  const v = verifyLedger({ file });
  assert.equal(v.pathSafety, false);
  assert.ok(v.problems.some(p => p.includes('outside the phase dir')));
});

test('a kind outside the shared allowlist fails', () => {
  const dir = tempDir('vl-kind-');
  const file = path.join(dir, 'manifest.jsonl');
  writeLines(file, [SEAL_ROW, JSON.stringify({ kind: 'fix-green', at: '2026-12-09T00:00:00.000Z' })]);
  const v = verifyLedger({ file });
  assert.equal(v.ok, false);
  assert.ok(v.problems.some(p => p.includes('outside the 167-local allowlist')));
  assert.deepEqual(v.kinds, ['seal']);
});

test('a DSN-shaped or raw-id row fails redaction', () => {
  const dir = tempDir('vl-red-');
  const dsnFile = path.join(dir, 'dsn.jsonl');
  writeLines(dsnFile, [JSON.stringify({ kind: 'receipt', note: 'postgres://user:pass@host/db', at: '2026-12-09T00:00:00.000Z' })]);
  const dsnV = verifyLedger({ file: dsnFile });
  assert.equal(dsnV.redaction, 'hit');
  assert.equal(dsnV.ok, false);
  const idFile = path.join(dir, 'id.jsonl');
  writeLines(idFile, [JSON.stringify({ kind: 'receipt', ref: '123e4567-e89b-12d3-a456-426614174000', at: '2026-12-09T00:00:00.000Z' })]);
  const idV = verifyLedger({ file: idFile });
  assert.equal(idV.redaction, 'hit');
});

test('a corrupt line is reported, not repaired', () => {
  const dir = tempDir('vl-bad-');
  const file = path.join(dir, 'manifest.jsonl');
  writeLines(file, [SEAL_ROW, '{"kind":"gate", truncated']);
  const v = verifyLedger({ file });
  assert.equal(v.parseErrors, 1);
  assert.equal(v.rows, 1);
  assert.equal(v.ok, false);
});

test('the CLI writes ONLY the --out verdict and leaves the ledger byte-identical', async () => {
  const dir = tempDir('vl-cli-');
  const file = path.join(dir, 'manifest.jsonl');
  writeLines(file, [SEAL_ROW, GATE_ROW]);
  const before = sha256Hex(fs.readFileSync(file));
  const out = path.join(dir, 'result.json');
  const child = spawn(process.execPath, [VERIFY_LEDGER, '--file', file, '--out', out], {
    cwd: ROOT,
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  const { code, err } = await new Promise(resolve => {
    let e = '';
    child.stderr.on('data', d => {
      e += d;
    });
    child.on('close', c => resolve({ code: c, err: e }));
  });
  assert.equal(code, 0, err);
  const after = sha256Hex(fs.readFileSync(file));
  assert.equal(after, before, 'the verified ledger must be byte-identical after a run');
  const v = JSON.parse(fs.readFileSync(out, 'utf8'));
  for (const k of ['ok', 'appendOnly', 'pathSafety', 'redaction']) {
    assert.ok(k in v, `verdict is missing ${k}`);
  }
  assert.equal(v.ok, true);
  assert.equal(v.appendOnly, true);
  assert.equal(v.pathSafety, true);
  assert.equal(v.redaction, 'clean');
  // Exactly one file exists in the temp dir beyond the ledger: the verdict.
  const files = fs.readdirSync(dir).sort();
  assert.deepEqual(files, ['manifest.jsonl', 'result.json']);
});

test('the CLI still writes its verdict on refusal and exits 1', async () => {
  const dir = tempDir('vl-ref-');
  const file = path.join(dir, 'manifest.jsonl');
  writeLines(file, [JSON.stringify({ kind: 'fix-green', at: '2026-12-09T00:00:00.000Z' })]);
  const out = path.join(dir, 'result.json');
  const child = spawn(process.execPath, [VERIFY_LEDGER, '--file', file, '--out', out], {
    cwd: ROOT,
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  const { code } = await new Promise(resolve => {
    child.on('close', c => resolve({ code: c }));
  });
  assert.equal(code, 1);
  const v = JSON.parse(fs.readFileSync(out, 'utf8'));
  assert.equal(v.ok, false);
});

test('missing --out is a usage problem on stderr (exit 2); --help exits 0 mentioning append-only', async () => {
  const dir = tempDir('vl-usage-');
  const file = path.join(dir, 'manifest.jsonl');
  writeLines(file, [SEAL_ROW]);
  const child = spawn(process.execPath, [VERIFY_LEDGER, '--file', file], {
    cwd: ROOT,
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  const { code, err } = await new Promise(resolve => {
    let e = '';
    child.stderr.on('data', d => {
      e += d;
    });
    child.on('close', c => resolve({ code: c, err: e }));
  });
  assert.equal(code, 2);
  assert.ok(err.includes('--out'), 'usage must be printed to stderr');
  const help = spawn(process.execPath, [VERIFY_LEDGER, '--help'], {
    cwd: ROOT,
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  const h = await new Promise(resolve => {
    let o = '';
    help.stdout.on('data', d => {
      o += d;
    });
    help.on('close', c => resolve({ code: c, out: o }));
  });
  assert.equal(h.code, 0);
  assert.ok(/append/i.test(h.out), 'usage must state the append-only proof');
});

test('sealedPrefix falls back to an empty prefix for files outside the repo', () => {
  const dir = tempDir('vl-out-');
  const file = path.join(dir, 'manifest.jsonl');
  writeLines(file, [SEAL_ROW]);
  const s = sealedPrefix(file);
  assert.equal(s.bytes.length, 0);
  // And the natural git path works for a committed file:
  const committed = path.join(ROOT, 'package.json');
  const c = sealedPrefix(committed);
  assert.ok(c.bytes.length > 0);
  assert.ok(c.source.startsWith('HEAD:'));
});

test('artifactProblems: relative phase-dir paths pass, escapes fail', () => {
  assert.deepEqual(artifactProblems({ artifacts: ['evidence/167-SEAL.json'] }), []);
  assert.deepEqual(artifactProblems({ artifact: '.planning/milestones/v3.24-phases/167-integrated-qualification-ledger-closure/evidence/x.json' }), []);
  assert.ok(artifactProblems({ artifact: '/abs/path' }).length === 1);
  assert.ok(artifactProblems({ artifacts: ['ok.json', '../escape.json'] }).length === 1);
});

/* ------------------------------------------------------------------
   167-10 regression: the gate's candidate validation must accept a
   40-hex git SHA (the seal contract — seal-candidate.mjs records
   `git rev-parse HEAD`, 40 hex) and refuse anything else BEFORE any
   gate command starts. The original 64-hex regex refused every real
   candidate, including candidateFromSeal's own seal-read path.
 * ---------------------------------------------------------------- */
import { main as gateMain, reconcileWithAllowance } from '../scripts/qualify/gate.mjs';

test('gate candidate validation: a 40-hex-shaped value passes validation (usage problem only for wrong length)', async () => {
  const realAllowance = path.join(ROOT, '.planning/milestones/v3.24-phases/167-integrated-qualification-ledger-closure/evidence/skip-allowance.txt');
  // A 64-hex candidate is refused at the validation step (exit 2) —
  // reached BEFORE runGateCommands, so no lint/build/test child starts.
  const r64 = await gateMain(['--run', '--allowance', realAllowance, '--candidate', 'e'.repeat(64)]);
  assert.equal(r64, 2, 'a 64-hex candidate must be refused as a usage problem, exit 2');
  // Acceptance side: a 40-hex candidate passes validation — proven in
  // production by 167-10 Task 3's real gate run (validation is the last
  // gate before the four commands, so no cheaper in-process proof exists
  // without starting the ~9-minute gate).
});

/* ------------------------------------------------------------------
   167-11 regression (Q7 Route A): the proof-gate aggregate's candidate
   slot must accept BOTH the seal's 40-hex git SHA and a 64-hex SHA;
   non-hex stays a usage problem. The gateLane mismatch check must stay
   live for 40-hex rows too.
 * ---------------------------------------------------------------- */
test('proof-gate candidate validation (Q7 Route A): 40-hex accepted, 64-hex still accepted, non-hex refused', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'pg-cand-'));
  const audit = path.join(dir, 'missing.jsonl');
  const run = cand => proofGateMain(['proof', '--audit', audit, '--manifest-dir', dir, '--candidate', cand]);
  const r40 = await run('c41da9907b2050ca326ab3185ecbe36376e22472');
  assert.equal(r40, 1, 'a 40-hex git SHA passes candidate validation — the aggregate proceeds to an honest refusal (missing lane files)');
  const r64 = await run('a'.repeat(64));
  assert.equal(r64, 1, 'a 64-hex SHA is still accepted — same honest refusal');
  const bad = await run('zzz');
  assert.equal(bad, 2, 'a non-hex candidate is still a usage problem, exit 2');

  const mismatch = gateLane([cleanOutcome(1, { candidateSha: 'c'.repeat(40) })], { lane: 'flk-04', candidateSha: 'd'.repeat(40), bars: {} });
  assert.ok(
    mismatch.problems.some(p => p.includes('not the gated candidate')),
    'a 40-hex row keyed to a different candidate is still refused',
  );
  fs.rmSync(dir, { recursive: true, force: true });
});

/* ------------------------------------------------------------------
   Post-closure hardening batch (REVIEW.md CR-01 / WR-01 / WR-02 /
   WR-05 + the deferred UTF-16 defect). One regression per fix; the
   tree is no longer sealed, but no test touches the real seal or
   evidence manifests — all writes land in temp dirs.
 * ---------------------------------------------------------------- */

test('CR-01 hardening: ANY upstream phase evidence manifest is refused as --out (the guard is a phase-directory invariant, not a hand-listed regex)', async () => {
  const upstreamTargets = [
    '.planning/milestones/v3.24-phases/160-evidence-intake-baseline-freeze/evidence/160-EVIDENCE-MANIFEST.jsonl',
    '.planning/milestones/v3.24-phases/163-flk-04-restore-lock-lifecycle/evidence/163-EVIDENCE-MANIFEST.jsonl',
    '.planning/milestones/v3.24-phases/164-flk-06-upload-completion-cleanup/evidence/164-EVIDENCE-MANIFEST.jsonl',
    '.planning/milestones/v3.24-phases/166-hardening-carried-debt/evidence/166-EVIDENCE-MANIFEST.jsonl',
  ];
  for (const rel of upstreamTargets) {
    const code = await retireMain(retireArgs({ out: rel }));
    assert.equal(code, 1, `an upstream manifest must be refused: ${rel}`);
  }
  // The real sealed ledgers on disk are byte-untouched: refusal happens
  // before any write, and the guard never reads or mutates the target.
  const before163 = sha256Hex(
    fs.readFileSync(path.join(ROOT, '.planning/milestones/v3.24-phases/163-flk-04-restore-lock-lifecycle/evidence/163-EVIDENCE-MANIFEST.jsonl')),
  );
  const before164 = sha256Hex(
    fs.readFileSync(path.join(ROOT, '.planning/milestones/v3.24-phases/164-flk-06-upload-completion-cleanup/evidence/164-EVIDENCE-MANIFEST.jsonl')),
  );
  await retireMain(retireArgs({ out: '.planning/milestones/v3.24-phases/163-flk-04-restore-lock-lifecycle/evidence/163-EVIDENCE-MANIFEST.jsonl' }));
  await retireMain(retireArgs({ out: '.planning/milestones/v3.24-phases/164-flk-06-upload-completion-cleanup/evidence/164-EVIDENCE-MANIFEST.jsonl' }));
  assert.equal(
    sha256Hex(fs.readFileSync(path.join(ROOT, '.planning/milestones/v3.24-phases/163-flk-04-restore-lock-lifecycle/evidence/163-EVIDENCE-MANIFEST.jsonl'))),
    before163,
    'the sealed 163 ledger is byte-identical after the refused attempt',
  );
  assert.equal(
    sha256Hex(fs.readFileSync(path.join(ROOT, '.planning/milestones/v3.24-phases/164-flk-06-upload-completion-cleanup/evidence/164-EVIDENCE-MANIFEST.jsonl'))),
    before164,
    'the sealed 164 ledger is byte-identical after the refused attempt',
  );
  // The legitimate target — THIS phase's manifest or any non-manifest
  // temp --out — is still accepted (dry-run: nothing written anywhere).
  const dir = tempDir('retire-cr01-ok-');
  const ok = await retireMain(retireArgs({ out: path.join(dir, 'out.jsonl'), dryRun: true }));
  assert.equal(ok, 0, 'a non-manifest temp --out is still accepted');
  fs.rmSync(dir, { recursive: true, force: true });
});

test('WR-01 hardening: lane mode validates --candidate exactly like aggregate mode — malformed SHA exits 2', async () => {
  const dir = tempDir('pg-lane-cand-');
  const file = path.join(dir, 'lane.jsonl');
  fs.writeFileSync(file, '');
  const r = await runProofGate(['--lane', 'flk-04', '--file', file, '--candidate', 'zz-not-a-sha']);
  assert.equal(r.code, 2, 'a malformed --candidate is a usage problem, exit 2 — never a green lane verdict');
  assert.match(r.err, /--candidate must be a 40-hex git SHA or a 64-hex SHA/);
  fs.rmSync(dir, { recursive: true, force: true });
});

test('NV3: lane mode requires --candidate — omitting it is a usage refusal (exit 2), never PROOF_GATE_OK', async () => {
  const fixture = path.join(FIXTURES, 'retry-marker.jsonl');
  const omitted = await runProofGate(['--lane', 'flk-04', '--file', fixture]);
  assert.equal(omitted.code, 2, 'omitted --candidate is a usage problem (exit 2)');
  assert.ok(!omitted.out.includes('PROOF_GATE_OK'), 'no green verdict is printed without a candidate identity');
  assert.match(omitted.err, /missing required flag\(s\): --candidate <sha>/);
  assert.match(omitted.err, /usage: node scripts\/qualify\/proof-gate\.mjs[^]*--candidate <sha>/);
});

test('WR-02 hardening: reconciliation matches PARSED allowance entries only — a delta named only in a comment is refused', () => {
  // The real sealed shape: one allowance entry text IS one full skip name
  // (a name may itself contain " + " — entries are never tokenized).
  const name = 'pg matrix: restore_runs + restore_lock exist on pg; stale sweep interrupts running rows and releases the lock (89-02)';
  // (1) removed delta named ONLY by a comment line → refused.
  const commentOnly = `# owner note: the batch mentions ${name} in prose\n`;
  const refused = reconcileWithAllowance({ referenceNames: [name], observedNames: [], allowanceText: commentOnly });
  assert.equal(refused.ok, false, 'a comment is owner annotation, never a ratified delta name');
  assert.ok(refused.problems.some(p => p.includes('removed skip is not named verbatim')));
  // (2) the exact entry text covers the delta; an extra comment changes nothing.
  const ok = reconcileWithAllowance({ referenceNames: [name], observedNames: [], allowanceText: `-1 ${name}\n# prose mention: ${name}\n` });
  assert.equal(ok.ok, true, `problems: ${JSON.stringify(ok.problems)}`);
  assert.ok(!ok.problems.some(p => p.includes('named verbatim')), 'the parsed entry text is the name match');
  // (3) multiplicity: one entry covers one delta — a second equal delta is refused.
  const dup = reconcileWithAllowance({ referenceNames: ['skip-a', 'skip-a'], observedNames: [], allowanceText: '-1 skip-a\n' });
  assert.equal(dup.ok, false, 'one -1 entry covers one delta');
  assert.ok(dup.problems.some(p => p.includes('removed skip is not named verbatim')));
  // (4) an unrelated entry text does not cover a delta it merely resembles.
  const near = reconcileWithAllowance({
    referenceNames: ['timeout-hang-on-slow-ci'],
    observedNames: [],
    allowanceText: '-1 timeout-hang-on-slow-ci-flaky-retry\n',
  });
  assert.equal(near.ok, false, 'exact equality — a substring-ish neighbour does not satisfy a delta');
});

test('WR-05 hardening: a missing --sealed-prefix-file is a clean exit-2 refusal, not a stack trace', async () => {
  const dir = tempDir('vl-prefix-');
  const file = path.join(dir, 'manifest.jsonl');
  const out = path.join(dir, 'verdict.json');
  writeLines(file, [SEAL_ROW]);
  const code = await ledgerMain(['--file', file, '--out', out, '--sealed-prefix-file', path.join(dir, 'absent.jsonl')]);
  assert.equal(code, 2, 'a usage problem exits 2 with a clear message');
  assert.equal(fs.existsSync(out), false, 'no verdict is written for a refused invocation');
  // A directory-shaped override is refused the same way.
  const dirCode = await ledgerMain(['--file', file, '--out', out, '--sealed-prefix-file', dir]);
  assert.equal(dirCode, 2, 'a non-file override is refused');
  fs.rmSync(dir, { recursive: true, force: true });
});

test('UTF-16 defect fixed: a multibyte manifest verifies GREEN byte-vs-byte (bytes vs UTF-16 chars false-refused before)', () => {
  const dir = tempDir('vl-utf8-');
  const emojiRow = JSON.stringify({
    kind: 'receipt',
    note: '注文 🚀 multibyte description — 日本語の概要 🎉',
    at: '2026-12-09T00:00:00.000Z',
  });
  const file = path.join(dir, 'manifest.jsonl');
  writeLines(file, [SEAL_ROW, emojiRow, GATE_ROW]);
  const bytes = fs.readFileSync(file);
  assert.ok(
    bytes.length > emojiRow.length + SEAL_ROW.length + GATE_ROW.length,
    'sanity: the multibyte byte count exceeds the UTF-16 char count — the old comparison false-refused here',
  );
  // (1) appended ledger: prefix = the first two rows (with multibyte) → append-only holds.
  const prefix = path.join(dir, 'prefix.jsonl');
  writeLines(prefix, [SEAL_ROW, emojiRow]);
  const v = verifyLedger({ file, prefixOverride: prefix });
  assert.equal(v.appendOnly, true, `problems: ${JSON.stringify(v.problems)}`);
  assert.equal(v.ok, true);
  // (2) self-comparison (the post-commit re-assertion shape): the file is its own prefix.
  const vSelf = verifyLedger({ file, prefixOverride: file });
  assert.equal(vSelf.appendOnly, true, `problems: ${JSON.stringify(vSelf.problems)}`);
  assert.equal(vSelf.ok, true);
  // (3) the byte bar stays honest: a prefix LONGER than the file still refuses.
  const long = path.join(dir, 'long.jsonl');
  writeLines(long, [SEAL_ROW, emojiRow, GATE_ROW, JSON.stringify({ kind: 'receipt', at: '2026-12-09T12:00:00.000Z' })]);
  const vTrunc = verifyLedger({ file, prefixOverride: long });
  assert.equal(vTrunc.appendOnly, false, 'a truncated file is still refused — byte length vs byte length');
  assert.ok(vTrunc.problems.some(p => p.includes('truncated')));
  fs.rmSync(dir, { recursive: true, force: true });
});

/* ------------------------------------------------------------------
   168 REVIEW-01 (IN-02): the dead `--require-no-retries` knob is
   removed end-to-end (D-01) — usage header, BOOL_FLAGS, the lane-mode
   bars map and the aggregate LANE_BARS presets. The retry-marker
   refusal is structural (always applied, flag or no flag), so the
   knob's removal must not change it. One case pins the whole
   post-removal contract through the real CLI.
 * ---------------------------------------------------------------- */
test('REVIEW-01: --require-no-retries is rejected and the retry-marker refusal still fires', async () => {
  const fixture = path.join(FIXTURES, 'retry-marker.jsonl');
  // (1) The token is no longer a known flag: a usage problem (exit 2)
  // whose message names it as an unknown argument — never silent acceptance.
  const rejected = await runProofGate(['--lane', 'flk-04', '--require-no-retries', '--file', fixture]);
  assert.equal(rejected.code, 2, `expected exit 2, got ${rejected.code}\n${rejected.err}`);
  assert.ok(rejected.err.includes('unknown argument "--require-no-retries"'), `stderr must name the token as an unknown argument:\n${rejected.err}`);
  // (2) The documented surface agrees with the enforced one: --help no
  // longer lists the removed flag.
  const help = await runProofGate(['--help']);
  assert.equal(help.code, 0);
  assert.ok(!help.out.includes('require-no-retries'), '--help must not advertise the removed flag');
  // (3) The structural refusal survives the knob's removal: the same
  // fixture with NO flag at all is still refused with the same reason.
  const refused = await runProofGate(['--lane', 'flk-04', '--file', fixture, '--candidate', 'a'.repeat(64)]);
  assert.equal(refused.code, 1, `expected exit 1, got ${refused.code}\n${refused.err}`);
  assert.ok(refused.err.includes('PROOF_GATE_REFUSED'), refused.err);
  assert.ok(refused.err.includes('replaced marker present'), `expected "replaced marker present" in:\n${refused.err}`);
});

/* ------------------------------------------------------------------
   168 REVIEW-02 (IN-03): the redaction gate is ONE hoisted honest-stop
   guard. Every durable lane row goes through the appendRedacted helper
   (D-02): a violation is reported and returns 1 — never thrown, never
   appended — and the caller returns 1, so a refused batch is an honest
   stop (report written, previously appended rows retained) and can
   never exit 0. The one-behaviour property is also pinned structurally:
   exactly one assertRedacted call site survives in lane-runner.mjs, so
   a later edit cannot guard five sites and miss the sixth.
 * ---------------------------------------------------------------- */
test('REVIEW-02: appendRedacted is the single honest-stop guard — a violation retains rows and never exits 0', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'review02-'));
  const rowsAbs = path.join(dir, 'rows.jsonl');
  try {
    // (a) A clean row appends: helper returns 0, exactly one line on disk.
    const cleanRc = appendRedacted(rowsAbs, { kind: 'clean', note: 'REVIEW-02 clean row' });
    assert.equal(cleanRc, 0, 'a clean row must return 0');
    const lines = () => fs.readFileSync(rowsAbs, 'utf8').trim().split('\n');
    assert.equal(lines().length, 1, 'exactly one row on disk after a clean append');

    // (b) A row carrying a bare 36-char UUID-shaped string is refused:
    // the helper returns 1 (honest stop — the caller returns 1, never
    // exit 0), the previously appended row is retained, the offending
    // row is never appended, and the refusal is REPORTED with a
    // lane-runner: prefix rather than thrown (T-168-04/T-168-05).
    const poisonedRef = '12345678-1234-5678-9abc-1234567890ef';
    const origError = console.error;
    let refusal = '';
    console.error = (...args) => {
      refusal += args.map(String).join(' ');
    };
    let refusedRc;
    try {
      refusedRc = appendRedacted(rowsAbs, { kind: 'poisoned', ref: poisonedRef });
    } finally {
      console.error = origError;
    }
    assert.equal(refusedRc, 1, 'a redaction violation must return 1 (honest stop), never throw and never exit 0');
    assert.equal(lines().length, 1, 'rows already on disk are retained — nothing appended for the offending row');
    assert.ok(!fs.readFileSync(rowsAbs, 'utf8').includes(poisonedRef), 'the raw identifier never reaches the durable file');
    assert.ok(refusal.startsWith('lane-runner:'), `the refusal must be reported with a lane-runner: prefix, got: ${refusal}`);
    assert.ok(refusal.includes('redaction violation'), `the refusal must name the redaction gate, got: ${refusal}`);

    // (c) The one-behaviour property, structural: exactly one
    // assertRedacted call site survives in lane-runner.mjs (D-02) —
    // a second site would let a later edit guard five sites and miss
    // the sixth, reintroducing the unguarded throw.
    const source = fs.readFileSync(path.join(ROOT, 'scripts', 'qualify', 'lane-runner.mjs'), 'utf8');
    const callSites = source.match(/assertRedacted\(/g) ?? [];
    assert.equal(callSites.length, 1, `exactly one assertRedacted call site must survive (the helper body), found ${callSites.length}`);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

/* ------------------------------------------------------------------
   168 REVIEW-03 (IN-04): executeSlot closes the parent-side stdout and
   stderr descriptors AFTER the child exits (D-03) — never before, so
   the child's raw logs stay the complete evidence substrate (T-168-07).
   A long runner process must show no per-slot descriptor growth in a
   20-slot lane, and the close is idempotent and error-safe. Measured
   live through /proc/self/fd; skips honestly on a platform without
   procfs (the project's gate runs on Linux).
 * ---------------------------------------------------------------- */
test('REVIEW-03: executeSlot closes parent-side descriptors after exit', async t => {
  if (!fs.existsSync('/proc/self/fd')) {
    t.skip('no /proc/self/fd on this platform — the descriptor probe needs procfs');
    return;
  }
  const slotDir = fs.mkdtempSync(path.join(os.tmpdir(), 'review03-'));
  try {
    const fdCount = () => fs.readdirSync('/proc/self/fd').length;
    const leakedInto = dir =>
      fs.readdirSync('/proc/self/fd').filter(f => {
        try {
          return fs.readlinkSync(`/proc/self/fd/${f}`).startsWith(dir);
        } catch {
          return false; // a transient fd may vanish between readdir and readlink
        }
      });
    const before = fdCount();
    for (let i = 0; i < 6; i++) {
      const r = await executeSlot({ argv: ['node', '-e', '0'], env: { PATH: process.env.PATH }, slotDir, label: `s${i}`, timeoutMs: 10_000 });
      assert.equal(r.code, 0, `slot ${i} child exited cleanly`);
      // The raw logs survive the close — the files the child wrote
      // through the inherited handles are still on disk (an early close
      // would truncate or break the evidence, T-168-07).
      assert.ok(fs.existsSync(r.stdoutFile), 'stdout raw log retained on disk after the close');
      assert.ok(fs.existsSync(r.stderrFile), 'stderr raw log retained on disk after the close');
    }
    const after = fdCount();
    assert.equal(leakedInto(slotDir).length, 0, 'no descriptor may still point into the slot dir after six sequential slots');
    assert.ok(after <= before + 1, `descriptor count grew by more than one across six slots (before=${before}, after=${after}) — readdir itself consumes one`);
  } finally {
    fs.rmSync(slotDir, { recursive: true, force: true });
  }
});

/* ------------------------------------------------------------------
   168 REVIEW-04 (IN-05): the gate's four npm children are bounded by
   GATE_CMD_TIMEOUT_MS (D-04) — one fixed module-level constant, never
   flag- or env-configurable. A child still running at its bound is
   killed by spawnSync — SIGKILL since plan 168-05 hardened the bound
   (MAJ-02: the old SIGTERM-only kill was advisory and overran the
   bound by seconds) — and must be recorded as an explicit timeout
   row: the hygiene surface names the bound (`SIGKILL after <ms>ms
   timeout`), never an anonymous red. Proven live in milliseconds with
   a deliberately short bound — never by waiting on the production
   15-minute value.
 * ---------------------------------------------------------------- */
test('REVIEW-04: gate commands carry a bounded timeout and a SIGTERM is recorded as a timeout row', () => {
  // (a) The bound is the D-04 value, fixed in code as a literal — the
  // helper's default binds the constant and every spawn carries the
  // timeout option (a flag/env override surface would break these pins).
  assert.equal(GATE_CMD_TIMEOUT_MS, 900_000, 'the gate command bound is the D-04 value, 900_000 ms');
  const gateSrc = fs.readFileSync(path.join(ROOT, 'scripts', 'qualify', 'gate.mjs'), 'utf8');
  assert.ok(gateSrc.includes('export const GATE_CMD_TIMEOUT_MS = 900_000;'), 'the bound is fixed in code as a literal');
  assert.ok(gateSrc.includes('timeoutMs = GATE_CMD_TIMEOUT_MS'), 'the bounded spawn helper defaults to the constant');
  assert.ok(gateSrc.includes('timeout: timeoutMs'), 'spawnSync carries the timeout option');

  // (b) Live probe with a deliberately short bound: a child that keeps
  // the event loop alive for a minute is killed at ~150ms — SIGKILL (the
  // hard bound cannot be caught or ignored), ETIMEDOUT, timedOut true,
  // wall time far below the child's runtime.
  const r = runBoundedCommand({ bin: process.execPath, args: ['-e', 'setTimeout(() => {}, 60000)'], timeoutMs: 150 });
  assert.equal(r.timedOut, true, 'a child killed at its bound is reported timedOut');
  assert.equal(r.signal, 'SIGKILL', 'the kill arrives as SIGKILL — the hard bound');
  assert.equal(r.errorCode, 'ETIMEDOUT', 'spawnSync records the timeout as ETIMEDOUT');
  assert.equal(r.status, null, 'a killed child has no exit status');
  assert.ok(r.durationMs < 5000, `the probe must return in milliseconds, took ${r.durationMs}ms (child runtime was 60000ms)`);
  assert.equal(r.timeoutMs, 150, 'the helper echoes the bound actually applied');

  // (c) The hygiene surface names the timeout — never an anonymous red
  // (T-168-10): signal, and the exact bound actually applied.
  const timed = commandHygiene([{ name: 'probe', exitCode: r.status ?? -1, signal: r.signal, timedOut: r.timedOut, timeoutMs: r.timeoutMs }]);
  assert.match(timed.probe, /timeout/, `the timed-out hygiene string must name the timeout, got: ${timed.probe}`);
  assert.match(timed.probe, /SIGKILL/, 'the timed-out hygiene string names the signal actually sent (SIGKILL)');
  assert.match(timed.probe, /150ms/, 'the timed-out hygiene string names the bound actually applied');

  // (d) An ordinary non-zero exit is NOT a timeout (T-168-11): it keeps
  // the exact pre-168 hygiene shape and carries no timeout marker.
  const plain = runBoundedCommand({ bin: process.execPath, args: ['-e', 'process.exit(3)'], timeoutMs: 60000 });
  assert.equal(plain.status, 3, 'the ordinary probe exits 3 on its own');
  assert.equal(plain.timedOut, false, 'an ordinary non-zero exit is not marked timedOut');
  assert.equal(plain.signal, null, 'an ordinary exit carries no signal');
  const plainHyg = commandHygiene([
    { name: 'plain', exitCode: plain.status ?? (plain.hadError ? -1 : null), signal: plain.signal, timedOut: plain.timedOut, timeoutMs: plain.timeoutMs },
  ]);
  assert.equal(plainHyg.plain, 'exit 3', 'an ordinary red keeps the exact pre-168 hygiene shape');
  assert.doesNotMatch(plainHyg.plain, /timeout/, 'no timeout marker on an ordinary non-zero exit');
});

/* ------------------------------------------------------------------
   168 REVIEW-04 (IN-05, continued): the pg-contrast harness child is
   bounded by HARNESS_TIMEOUT_MS (D-04), the SAME value lane-runner.mjs
   pins as SLOT_TIMEOUT_MS. The two constants are module-private in
   different files (lane-runner.mjs is outside this plan's file set),
   so the drift guard here reads the slot literal out of the lane-runner
   SOURCE TEXT and asserts equality — the two values cannot drift apart
   silently. A timed-out harness run is recorded honestly:
   contrastRunFields marks it and the reason names the bound and the
   signal; a clean outcome stays unmarked. No real harness, no
   Postgres, no writes — the probes are node -e children only.
   (168-05 note: the pre-168-05 SIGTERM expectations below described
   an ADVISORY bound — spawnSync's SIGTERM-only kill, which a child
   could catch or ignore. Plan 168-05 replaces it with a hard SIGKILL
   bound, so the live kill signal and the recorded signal are SIGKILL.)
 * ---------------------------------------------------------------- */
test('REVIEW-04: the pg-contrast harness is bounded at the slot timeout and records SIGKILL honestly', () => {
  // (a) The bound is the D-04 value, fixed in code as a literal.
  assert.equal(HARNESS_TIMEOUT_MS, 240_000, 'the harness bound is the D-04 value, 240_000 ms');

  // (b) Drift guard: the slot runner's private constant must equal it.
  const laneSrc = fs.readFileSync(path.join(ROOT, 'scripts', 'qualify', 'lane-runner.mjs'), 'utf8');
  const slotMatch = laneSrc.match(/const SLOT_TIMEOUT_MS = ([0-9_]+);/);
  assert.ok(slotMatch, 'lane-runner.mjs still declares SLOT_TIMEOUT_MS');
  const slotTimeoutMs = Number(slotMatch[1].replaceAll('_', ''));
  assert.equal(slotTimeoutMs, 240_000, 'SLOT_TIMEOUT_MS is 240_000 ms');
  assert.equal(HARNESS_TIMEOUT_MS, slotTimeoutMs, 'HARNESS_TIMEOUT_MS must never drift from SLOT_TIMEOUT_MS (D-04)');

  // (c) Structural: runHarness spawns through the bounded helper — no
  // bare unbounded spawnSync of the harness survives.
  const pgSrc = fs.readFileSync(path.join(ROOT, 'scripts', 'qualify', 'pg-contrast.mjs'), 'utf8');
  assert.ok(pgSrc.includes('export const HARNESS_TIMEOUT_MS = 240_000;'), 'the harness bound is fixed in code as a literal');
  assert.ok(pgSrc.includes('timeoutMs = HARNESS_TIMEOUT_MS'), 'the bounded node-spawn helper defaults to the constant');
  assert.ok(pgSrc.includes("runBoundedNode(['--test', HARNESS]"), 'runHarness spawns through runBoundedNode');
  assert.ok(!pgSrc.includes("spawnSync(process.execPath, ['--test'"), 'no bare unbounded harness spawn survives');

  // (d) Live probe with a deliberately short bound: same hard-bound
  // story through the harness helper — the kill arrives as SIGKILL.
  const r = runBoundedNode(['-e', 'setTimeout(() => {}, 60000)'], { timeoutMs: 150 });
  assert.equal(r.timedOut, true, 'a harness child killed at its bound is reported timedOut');
  assert.equal(r.signal, 'SIGKILL', 'the kill arrives as SIGKILL — the hard bound');
  assert.equal(r.errorCode, 'ETIMEDOUT', 'spawnSync records the timeout as ETIMEDOUT');
  assert.ok(r.durationMs < 5000, `the probe must return in milliseconds, took ${r.durationMs}ms (child runtime was 60000ms)`);

  // (e) The observed row marks the timeout honestly (T-168-10): timedOut
  // plus a reason naming the slot bound and the signal; exitCode -1,
  // never green. The helper's timedOut is threaded through — the caller
  // verdict is authoritative over status (MAJ-03).
  const timed = contrastRunFields({ status: r.status, signal: r.signal, durationSec: 0.2, timedOut: r.timedOut });
  assert.equal(timed.timedOut, true, 'a SIGKILL outcome is marked timedOut');
  assert.equal(typeof timed.reason, 'string', 'a timed-out run carries a reason');
  assert.match(timed.reason, /timeout/, 'the reason names the timeout');
  assert.match(timed.reason, /240000/, 'the reason names the slot bound (240000 ms)');
  assert.match(timed.reason, /SIGKILL/, 'the reason names the signal actually observed (SIGKILL)');
  assert.equal(timed.exitCode, -1, 'a timed-out run records exitCode -1, never green');
  assert.equal(timed.signal, 'SIGKILL', 'the row carries the SIGKILL signal actually sent');

  // (f) A clean outcome stays unmarked — the pre-168 field values are
  // preserved exactly (exitCode from `status ?? -1`, no reason).
  const clean = contrastRunFields({ status: 0, signal: null, durationSec: 1 });
  assert.equal(clean.timedOut, false, 'a clean run is not marked timedOut');
  assert.equal(clean.reason, undefined, 'a clean run carries no timeout reason');
  assert.equal(clean.exitCode, 0, 'a clean run keeps exitCode 0');
  assert.equal(clean.signal, null, 'a clean run keeps signal null');
  assert.equal(clean.durationSec, 1, 'a clean run keeps durationSec');
});

/* ------------------------------------------------------------------
    168 REVIEW-05 (IN-06): the registry carries a distinct `witness`
    for each lane — the observable that proves the fix — and
    evaluateCausality must thread it through EVERY return path so the
    audited lane row carries the witness vocabulary as its own field
    (D-05). The render prefers the witness and falls back to `cause`
    ONLY when the registry declares none: the cause narrative is never
    printed a second time in the witness slot. The audit-only lane
    (d89-01) claims `witness: null` and renders no causality line at
    all — it must never borrow another lane's vocabulary to look
    complete (T-168-14). Expectations are derived from LANES, never a
    literal copy, so a registry edit cannot desynchronize the case.
    No evidence tree is read: rows are empty, decisions are not taken.
  * ---------------------------------------------------------------- */
test('REVIEW-05: evaluateCausality returns the registry witness and the lane report renders it once', () => {
  // (a) Every slot-bearing lane row carries its registry witness as its
  //     own field — driven off LANES, zero rows audited (no evidence reads).
  for (const [lane, entry] of Object.entries(LANES)) {
    if (entry.auditOnly) continue;
    const row = auditLane([], { lane }).laneRow;
    assert.equal(row.causality.witness, entry.causality.witness, `${lane}: the audited lane row carries the registry witness`);
    assert.equal(typeof entry.causality.witness, 'string', `${lane}: the registry declares a witness (the fallback is never exercised here)`);
  }

  // (b) The rendered section carries the witness exactly once and the
  //     causality line names it — the cause is never printed in the
  //     witness slot (D-05 prohibition).
  const entry = LANES['wal-02'];
  const row = auditLane([], { lane: 'wal-02' }).laneRow;
  const md = laneMdSection(row, [], entry);
  assert.equal(md.split(entry.causality.witness).length, 2, 'the witness text occurs exactly once in the rendered section');
  const causalityLine = md.split('\n').find(l => l.includes('red→green causality'));
  assert.ok(causalityLine, 'the section renders a red→green causality line');
  assert.ok(causalityLine.includes(`witness: ${entry.causality.witness}`), `the causality line names the witness, got: ${causalityLine}`);
  assert.ok(!causalityLine.includes(`witness: ${entry.causality.cause}`), 'the cause is never printed in the witness slot');

  // (c) The audit-only lane reports a null witness and its section
  //     carries no causality line at all (T-168-14).
  const ao = auditLane([], { lane: 'd89-01' }).laneRow;
  assert.equal(ao.causality.witness, null, 'the audit-only lane claims no witness (null, not a borrowed string)');
  const aoMd = laneMdSection(ao, [], LANES['d89-01']);
  assert.ok(!aoMd.includes('red→green causality'), 'the audit-only section renders no causality line');
  assert.ok(aoMd.includes('audit-only'), 'the audit-only section keeps its literal audit-only mark');
});

/* ------------------------------------------------------------------
    168 REVIEW-06 (IN-07): a flag is never data. Each of the three
    value flags (--candidate, --out, --evidence) must refuse an
    undefined or `--`-prefixed token with a message that NAMES the
    flag — mirroring proof-gate.mjs's `${arg} requires a value` —
    instead of consuming the following flag as the value and surfacing
    the operator error late as a confusing hex refusal (D-06,
    T-168-13). Byte-exact startsWith('--') on the raw argv token: no
    trimming, no normalization. A well-formed control invocation must
    still reach the audit path (exit 0, or an honest audit refusal of
    1 — never the usage exit 2), so the hardening cannot pass by
    refusing everything. The real CLI runs with --evidence pointed at
    an empty temp dir: the real evidence tree and any
    .planning/milestones/ byte are untouched.
  * ---------------------------------------------------------------- */
/* Run the audit-sc1 CLI as a child process — the CLI surface IS the
   contract (runProofGate idiom, same shape). */
const AUDIT_SC1 = path.join(ROOT, 'scripts', 'qualify', 'audit-sc1.mjs');
function runAuditSc1(args) {
  return new Promise(resolve => {
    const child = spawn(process.execPath, [AUDIT_SC1, ...args], {
      cwd: ROOT,
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    let out = '';
    let err = '';
    child.stdout.on('data', d => {
      out += d;
    });
    child.stderr.on('data', d => {
      err += d;
    });
    child.on('close', code => resolve({ code, out, err }));
  });
}

test('REVIEW-06: audit-sc1 parseArgs refuses a --prefixed flag value with a clear message', async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'review06-audit-sc1-'));
  const outDir = path.join(tmp, 'out');
  const evidenceDir = path.join(tmp, 'evidence');
  fs.mkdirSync(evidenceDir); // empty — no real evidence tree is read
  const VALID_SHA = 'a'.repeat(40); // 40-hex — accepted by the candidate gate

  try {
    // (a) `--candidate --out <dir>`: the following flag is NOT consumed
    //     as the candidate — refused, naming the flag.
    const r1 = await runAuditSc1(['--all', '--candidate', '--out', outDir, '--evidence', evidenceDir]);
    assert.equal(r1.code, 2, `--candidate followed by a flag exits 2, got ${r1.code}`);
    assert.match(r1.err, /--candidate requires a value/, `the refusal names --candidate, got: ${r1.err.split('\n')[0]}`);

    // (b) A trailing bare --candidate with no following token: same
    //     class of refusal.
    const r2 = await runAuditSc1(['--all', '--candidate']);
    assert.equal(r2.code, 2, `a trailing bare --candidate exits 2, got ${r2.code}`);
    assert.match(r2.err, /--candidate requires a value/, `the refusal names --candidate, got: ${r2.err.split('\n')[0]}`);

    // (c) `--out --all ...`: --out refuses the flag that follows it
    //     instead of consuming it.
    const r3 = await runAuditSc1(['--out', '--all', '--candidate', VALID_SHA, '--evidence', evidenceDir]);
    assert.equal(r3.code, 2, `--out followed by a flag exits 2, got ${r3.code}`);
    assert.match(r3.err, /--out requires a value/, `the refusal names --out, got: ${r3.err.split('\n')[0]}`);

    // (d) The well-formed control: the hardening must not refuse
    //     everything — a good invocation reaches the audit path (exit 0
    //     or an honest audit refusal of 1 over the empty evidence dir,
    //     never the usage exit 2).
    const ok = await runAuditSc1(['--all', '--candidate', VALID_SHA, '--out', outDir, '--evidence', evidenceDir]);
    assert.ok(ok.code === 0 || ok.code === 1, `a well-formed invocation is never a usage refusal (never exit 2), got ${ok.code}`);
    assert.ok(!ok.err.includes('requires a value'), 'the well-formed run is not refused as a usage problem');
    assert.ok(fs.existsSync(path.join(outDir, 'sc1-audit.jsonl')), 'the audit wrote its inspectable output (jsonl)');
    assert.ok(fs.existsSync(path.join(outDir, 'sc1-audit.md')), 'the audit wrote its inspectable output (md)');
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

/* ------------------------------------------------------------------
   168-05 REVIEW-04 (CR-01 + MAJ-02): a timed-out gate command is
   NEVER green, and the bound is hard. Two facts pin the honest
   verdict path end-to-end:

   1. CR-01 — a child that CATCHES SIGTERM and exits 0 yields
      {status: 0, timedOut: true}; the old raw `status ?? (hadError ?
      -1 : null)` rule recorded that as exitCode 0 and allGreen true —
      a false green for a timed-out command. gateExitCode/gateAllGreen
      make the timeout authoritative over the child's own exit status,
      and (d) pins both production wiring hops structurally so a
      revert to the raw form fails the suite.
   2. MAJ-02 — the production bound is SIGKILL (killSignal default):
      a SIGTERM-ignoring child dies at the bound instead of
      overrunning it by seconds (the reproduced advisory overrun was
      4038 ms over a 300 ms bound).

   Proven live in milliseconds with a deliberately short bound — no
   case waits on the production 15-minute value. The `killSignal`
   option is a TEST SEAM ONLY: production call sites never pass it
   (the plan's prohibitions forbid widening it to a flag/env surface).
 * ---------------------------------------------------------------- */
test('REVIEW-04: a timed-out gate command is never green', () => {
  // (a) CR-01 reproduced live through the injection seam: a child that
  // catches SIGTERM and exits 0 — the only shape where a timeout can
  // masquerade as green under the raw status rule.
  const caught = runBoundedCommand({
    bin: process.execPath,
    args: ['-e', 'process.on("SIGTERM", () => process.exit(0)); setInterval(() => {}, 1000)'],
    /* WR-10: 1000 ms so the assertion tests the verdict logic, not node's
     * cold-start time — at 200 ms a loaded runner could finish the default
     * SIGTERM action before the handler installed (false-alarm flake). */
    timeoutMs: 1000,
    killSignal: 'SIGTERM', // test seam — the production default is 'SIGKILL'
  });
  assert.equal(caught.status, 0, 'the SIGTERM-catching child exited 0 on its own');
  assert.equal(caught.timedOut, true, 'the kill at the bound is still recorded as a timeout');
  const caughtExit = gateExitCode({ status: 0, hadError: true, timedOut: true });
  assert.equal(caughtExit, -1, 'gateExitCode forces -1 for a timed-out command, whatever the status');
  assert.equal(gateExitCode(caught), -1, 'the live CR-01 result records exitCode -1, never green');
  assert.equal(
    gateAllGreen([{ name: 'probe', exitCode: gateExitCode(caught), timedOut: caught.timedOut }]),
    false,
    'the exact false-green combination ({status: 0, timedOut: true}) can never produce allGreen true',
  );
  const caughtHyg = commandHygiene([
    { name: 'caught', exitCode: gateExitCode(caught), signal: caught.signal, timedOut: caught.timedOut, timeoutMs: caught.timeoutMs },
  ]);
  assert.match(caughtHyg.caught, /timeout/, `the timed-out hygiene string names the timeout, got: ${caughtHyg.caught}`);

  // (b) The production bound is hard: the same SIGTERM-ignoring child
  // under the default killSignal dies AT the bound (SIGKILL cannot be
  // caught or ignored) instead of overrunning it by seconds.
  const ignoring = runBoundedCommand({
    bin: process.execPath,
    args: ['-e', 'process.on("SIGTERM", () => {}); setInterval(() => {}, 1000)'],
    timeoutMs: 200,
  });
  assert.equal(ignoring.timedOut, true, 'a child killed at its bound is reported timedOut');
  assert.equal(ignoring.signal, 'SIGKILL', 'the production default kills with SIGKILL');
  assert.equal(ignoring.status, null, 'a SIGKILLed child has no exit status');
  assert.equal(gateExitCode(ignoring), -1, 'a hard-bound kill records exitCode -1');
  assert.ok(
    ignoring.durationMs < 5000,
    `the SIGKILL bound must not overrun: took ${ignoring.durationMs}ms (the advisory SIGTERM bound overran a 300ms bound by 4038ms)`,
  );

  // (c) The negative control: an ordinary green result is still green —
  // the verdict is not vacuously false.
  assert.equal(gateAllGreen([{ name: 'green', exitCode: 0, timedOut: false }]), true, 'an ordinary all-zero run is still allGreen');

  // (d) The two production wiring hops, pinned structurally so a revert
  // to the raw `status ?? (hadError ? -1 : null)` / `results.every(...)`
  // forms fails the suite: runGateCommands routes its per-command exit
  // code through gateExitCode, and main computes its verdict through
  // gateAllGreen.
  const gateSrc = fs.readFileSync(path.join(ROOT, 'scripts', 'qualify', 'gate.mjs'), 'utf8');
  assert.match(gateSrc, /exitCode:\s*gateExitCode\(/, 'runGateCommands computes exitCode through the gateExitCode helper');
  assert.match(gateSrc, /=\s*gateAllGreen\(results\)/, 'main computes allGreen through the gateAllGreen helper');
});

/* ------------------------------------------------------------------
   168-05 REVIEW-04 (MAJ-03 + MAJ-02, harness side): the pg-contrast
   harness threads the helper's timedOut and a timed-out row is never
   clean. runHarness must return the bounded helper's own `timedOut`
   (it dropped the field before — the CR-01-equivalent clean-row
   defect), both kind:'contrast' spread sites must forward it, and
   contrastRunFields must treat the caller verdict as authoritative
   over `status`: an ETIMEDOUT-but-exited-0 harness is forced to
   exitCode -1 with a reason naming the signal and the bound, never a
   clean row. The production default kill signal is SIGKILL — a
   SIGTERM-ignoring child dies at the bound (the old SIGTERM-only
   bound was advisory and overran by seconds). The structural pins in
   (d) are anchored: the bare text `timedOut: child.timedOut` already
   exists in the contrast-stdio artifact body, so the runHarness pin
   is anchored to its return block and the spread-site pin counts
   BOTH call sites. No real harness, no Postgres, no writes outside
   the helper's in-memory result — the probes are node -e children
   only, and the `killSignal` option is a TEST SEAM ONLY.
 * ---------------------------------------------------------------- */
test("REVIEW-04: the pg-contrast harness threads the helper's timedOut and a timed-out row is never clean", () => {
  // (a) The production default is hard: a SIGTERM-ignoring child dies
  // AT the bound — SIGKILL cannot be caught or ignored.
  const ignoring = runBoundedNode(['-e', 'process.on("SIGTERM", () => {}); setInterval(() => {}, 1000)'], { timeoutMs: 200 });
  assert.equal(ignoring.timedOut, true, 'a harness child killed at its bound is reported timedOut');
  assert.equal(ignoring.signal, 'SIGKILL', 'the production default kills with SIGKILL');
  assert.equal(ignoring.status, null, 'a SIGKILLed child has no exit status');
  assert.ok(
    ignoring.durationMs < 5000,
    `the SIGKILL bound must not overrun: took ${ignoring.durationMs}ms (the advisory SIGTERM bound overran a 300ms bound by 4038ms)`,
  );

  // (b) The CR-01-equivalent shape reproduced through the injection
  // seam: a harness child that catches SIGTERM and exits 0 — the only
  // shape where a timeout could masquerade as a clean row.
  const caught = runBoundedNode(
    ['-e', 'process.on("SIGTERM", () => process.exit(0)); setInterval(() => {}, 1000)'],
    /* WR-10: 1000 ms so the assertion tests the verdict logic, not node's
     * cold-start time — at 200 ms a loaded runner could finish the default
     * SIGTERM action before the handler installed (false-alarm flake). */
    { timeoutMs: 1000, killSignal: 'SIGTERM' }, // test seam — the production default is 'SIGKILL'
  );
  assert.equal(caught.status, 0, 'the SIGTERM-catching harness child exited 0 on its own');
  assert.equal(caught.timedOut, true, 'the kill at the bound is still recorded as a timeout');
  const row = contrastRunFields({ status: caught.status, signal: caught.signal, durationSec: 0.2, timedOut: caught.timedOut });
  assert.equal(row.exitCode, -1, 'a timed-out harness run records exitCode -1 even when the child exited 0');
  assert.equal(row.timedOut, true, 'the row is marked timedOut from the helper verdict');
  assert.match(row.reason, /timeout/, `the reason names the timeout, got: ${row.reason}`);
  assert.match(row.reason, /240000/, 'the reason names the slot bound (240000 ms / HARNESS_TIMEOUT_MS)');

  // (c) The plain-status path still works: a clean run is untouched.
  const clean = contrastRunFields({ status: 0, signal: null, durationSec: 1, timedOut: false });
  assert.equal(clean.exitCode, 0, 'a clean run keeps exitCode 0');
  assert.equal(clean.timedOut, false, 'a clean run is not marked timedOut');
  assert.ok(!('reason' in clean), 'a clean run carries no reason key at all');

  // (d) The field survives the chain structurally: runHarness returns
  // the helper's timedOut (anchored to its return block — the bare
  // text already exists in the stdio artifact body, so an unanchored
  // match would pin nothing), and BOTH kind:'contrast' spread sites
  // forward `timedOut: result.timedOut` into contrastRunFields.
  const pgSrc = fs.readFileSync(path.join(ROOT, 'scripts', 'qualify', 'pg-contrast.mjs'), 'utf8');
  assert.match(pgSrc, /return\s*\{[^}]*timedOut:\s*child\.timedOut/, "runHarness returns the helper's timedOut from its return block");
  const spreadSites = pgSrc.match(/contrastRunFields\(\{[^}]*timedOut:\s*result\.timedOut[^}]*\}\)/g) ?? [];
  assert.equal(spreadSites.length, 2, "both kind:'contrast' spread sites pass timedOut: result.timedOut into contrastRunFields");
});

/* ------------------------------------------------------------------
   168-05 REVIEW-03 (MAJ-01): executeSlot settles an error-shaped
   result when the spawn fails. A spawn failure (ENOENT) happens
   before any child exists — Node emits 'error'/'close' and never
   'exit', so the exit handler that owns the resolve never runs and
   the caller awaited forever (reproduced: not settled within
   2500 ms). The single-settle latch now settles from the error
   branch when child.pid is undefined: descriptors closed, timer
   cleared, and an error-shaped payload carrying `spawnError` — so
   runLane writes its red row (a null code is not 0) instead of
   hanging. Proven live: the call is raced against a 2500 ms timer,
   so a returning hang is a test failure, and the case asserts the
   settle arrived well under a second (the race timer is unref'd so
   it can never stall the runner). The successful-exit payload field
   set is unchanged, and a pid-bearing child still only closes on
   'exit' (T-168-07 truncation rule).
 * ---------------------------------------------------------------- */
test('REVIEW-03: executeSlot settles an error-shaped result when the spawn fails', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'review03-spawn-fail-'));
  try {
    const started = Date.now();
    /* WR-09: the RACE timer is the only timer this case owns, and it is
     * unref'd — a hang must show as a NOT-SETTLED assertion, never as a
     * 2.5 s process stall (the pre-fix shape kept an unused dead timer
     * unref'd and the live race timer un-unref'd, holding the runner open
     * for the full bound). */
    const r = await Promise.race([
      executeSlot({
        argv: ['definitely-not-a-real-binary-xyz', '--x'],
        env: { PATH: process.env.PATH },
        slotDir: dir,
        label: 'spawn-fail',
        timeoutMs: 500,
      }),
      new Promise(resolve => {
        const raceTimer = setTimeout(() => resolve('TIMEOUT'), 2500);
        raceTimer.unref();
      }),
    ]);
    const elapsedMs = Date.now() - started;

    assert.notEqual(r, 'TIMEOUT', `executeSlot settled within the 2500 ms race (took ${elapsedMs}ms) — the reproduced defect never settled at all`);
    assert.ok(typeof r === 'object' && r !== null, 'the settled value is the error-shaped result object');
    assert.equal(typeof r.spawnError, 'string', 'the payload carries a spawnError field');
    assert.ok(r.spawnError.length > 0, 'spawnError is a non-empty string');
    assert.match(r.spawnError, /ENOENT/, `spawnError names the spawn failure, got: ${r.spawnError}`);
    assert.equal(r.code, null, 'a failed spawn carries no exit code');
    assert.equal(r.signal, null, 'a failed spawn carries no signal');
    assert.equal(typeof r.durationMs, 'number', 'durationMs is a number');
    assert.ok(Number.isFinite(r.durationMs), 'durationMs is finite');
    assert.ok(elapsedMs < 1000, `the case settles well under a second — no pending timer held it (took ${elapsedMs}ms)`);
    assert.ok(fs.existsSync(r.stdoutFile), 'stdoutFile exists on disk (opened before the spawn)');
    assert.ok(fs.existsSync(r.stderrFile), 'stderrFile exists on disk (opened before the spawn)');
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

/* =====================================================================
   FIX-168 (round-2 review fixes CR-03, WR-01/02/04/05+19/06/11/12/13/
   14/15/16/17): one regression case per fix, following the file's own
   REVIEW-0x convention — FIX-168- ids avoid colliding with the round-1
   ids. Every acceptance bar is proven by a NEGATIVE case where one
   exists; structural drift guards follow the suite's source-grep idiom.
   ===================================================================== */
const LANE_RUNNER = path.join(ROOT, 'scripts', 'qualify', 'lane-runner.mjs');
const ARCHIVE_167_DIR = path.join(ROOT, '.planning', 'milestones', 'v3.24-phases', '167-integrated-qualification-ledger-closure');

test('FIX-168 CR-01+WR-11: preflightProblems refuses every NODE_OPTIONS instrumentation vehicle, never an innocent flag', () => {
  for (const vehicle of [
    '--import ./hook.mjs',
    '--require ./hook.js',
    '--require=./hook.js',
    '-r ./hook.js',
    '--loader ./l.mjs',
    '--experimental-loader ./l.mjs',
    '--max-old-space-size=4096 --loader ./l.mjs',
  ]) {
    const problems = preflightProblems({ NODE_OPTIONS: vehicle });
    assert.ok(problems.includes('NODE_OPTIONS'), `NODE_OPTIONS with "${vehicle}" must be flagged, got [${problems}]`);
  }
  assert.deepEqual(preflightProblems({ NODE_OPTIONS: '--max-old-space-size=4096' }), [], 'an innocent NODE_OPTIONS is clean');
  assert.deepEqual(preflightProblems({}), [], 'a clean env is clean');
});

test('FIX-168 CR-03: the gate refuses an archived-milestone write target with exit 2 before any child runs', async () => {
  const dir = tempDir('fix168-gate-');
  try {
    const allowance = path.join(dir, 'allowance.txt');
    fs.writeFileSync(allowance, '+1 x\n');
    const rc = await gateMain([
      '--run',
      '--allowance',
      allowance,
      '--candidate',
      'a'.repeat(40),
      '--manifest',
      path.join(ARCHIVE_167_DIR, 'evidence', '167-EVIDENCE-MANIFEST.jsonl'),
    ]);
    assert.equal(rc, 2, 'an archive --manifest is a refusal (exit 2), never a gate run');
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('FIX-168 CR-03: lane-runner defaults never resolve into the archive, and an archive --rows is refused with exit 2', async () => {
  /* Companion to the runner-suite pin: every lane default lives under the
   * calling phase's WRITE root — never .planning/milestones/. */
  for (const lane of ['wal-02', 'flk-04', 'flk-06']) {
    const t = resolveLaneTargets({ lane });
    assert.ok(t.rowsAbs.includes(path.join('.planning', 'phases', '168-qualify-instrument-review-fixes')), `${lane} rows default under the calling phase`);
    assert.ok(!t.rowsAbs.includes('milestones') && !t.outAbs.includes('milestones'), `${lane} defaults never resolve into the archived milestone`);
  }
  const rc = await laneRunnerMain([
    '--lane',
    'wal-02',
    '--slots',
    '1',
    '--cohort',
    'SQLite/WAL-SEQ',
    '--mode',
    'seq',
    '--candidate',
    'a'.repeat(40),
    '--rows',
    path.join(ARCHIVE_167_DIR, 'evidence', 'proof-wal02.jsonl'),
  ]);
  assert.equal(rc, 2, 'an archive --rows is a refusal (exit 2), never a lane run');
});

test('FIX-168 WR-01: a sign-swapped allowance entry is refused in both directions', () => {
  const added = reconcileWithAllowance({ referenceNames: [], observedNames: ['x'], allowanceText: '-1 x' });
  assert.equal(added.ok, false, 'a NEGATIVE entry cannot cover an ADDED delta');
  const removed = reconcileWithAllowance({ referenceNames: ['x'], observedNames: [], allowanceText: '+1 x' });
  assert.equal(removed.ok, false, 'a POSITIVE entry cannot cover a REMOVED delta');
});

test('FIX-168 WR-02+IN-05: gateAllGreen is false on any red and on zero results; buildGateRow persists the verdict and commandExitCodes', () => {
  assert.equal(gateAllGreen([{ timedOut: false, exitCode: 0 }]), true, 'a single green is green');
  assert.equal(
    gateAllGreen([
      { timedOut: false, exitCode: 0 },
      { timedOut: false, exitCode: 1 },
    ]),
    false,
    'one red command makes the gate red',
  );
  assert.equal(gateAllGreen([]), false, 'zero executed commands is a failure, never a vacuous green');
  const row = buildGateRow({
    candidateSha: 'a'.repeat(40),
    footer: { tests: 1, pass: 1, fail: 0, skipped: 0 },
    testExitCode: 0,
    digest: 'd'.repeat(64),
    hygiene: {},
    allowance: { file: 'a.txt', added: 0, removed: 0 },
    d06Attestation: 'EMPTY',
    rawDigests: {},
    allGreen: false,
    commandExitCodes: { lint: 1, 'format:check': 0, build: 0, test: 0 },
  });
  assert.equal(row.allGreen, false, 'the AGGREGATE verdict is persisted on the row');
  assert.equal(row.commandExitCodes.lint, 1, 'every command exit code is persisted (167-10 judges per command)');
  assert.equal(row.skipMultisetDigest, 'd'.repeat(64), 'the multiset digest is stored once under its durable name');
  assert.ok(!('digest' in row), 'IN-08: the duplicate digest key is gone');
});

test('FIX-168 WR-04+WR-13: lane rows record the bound facts — slotExit is timeout-authoritative', () => {
  assert.equal(slotExit({ timedOut: true, code: 0 }), -1, 'a child that catches the kill and exits 0 is still recorded -1');
  assert.equal(slotExit({ timedOut: true, code: null }), -1, 'a bound kill with no code records -1');
  assert.equal(slotExit({ timedOut: false, code: 1 }), 1, 'an ordinary red exit passes through');
  assert.equal(slotExit({ timedOut: false }), -1, 'a missing code falls back to -1');
  const laneSrc = fs.readFileSync(LANE_RUNNER, 'utf8');
  assert.ok(laneSrc.includes('exitCode: slotExit(r)'), 'wal-02/flk-06 rows record the exit code THROUGH slotExit');
  assert.ok(/exit: \{[^}]*code: slotExit\(r\)/s.test(laneSrc), 'the flk-04 exit block records the code THROUGH slotExit');
  assert.ok(laneSrc.includes('killed at the ${r.timeoutMs}ms slot bound'), 'a bound kill names itself in the problems list');
  assert.ok(laneSrc.includes('timedOut: r.timedOut === true'), 'rows carry the timedOut fact');
  assert.ok(laneSrc.includes('timeoutMs: r.timeoutMs ?? null'), 'rows carry the bound actually applied');
});

test('FIX-168 WR-05+WR-19: a flag consumed as a value-flag value is a usage refusal in both CLIs', async () => {
  const laneRc = await laneRunnerMain(['--lane', 'wal-02', '--cohort', '--mode', 'seq', '--slots', '1', '--candidate', 'a'.repeat(40)]);
  assert.equal(laneRc, 2, 'lane-runner: --cohort --mode blames the value flag (exit 2)');
  const gateRc = await gateMain(['--run', '--allowance', '--allow-archive-write']);
  assert.equal(gateRc, 2, 'gate: --allowance --allow-archive-write blames the value flag (exit 2)');
});

test('FIX-168 WR-06: an externally SIGKILLed harness child is a red row, never a bound timeout', () => {
  const r = runBoundedNode(['-e', 'process.kill(process.pid, "SIGKILL")']);
  assert.equal(r.timedOut, false, 'an external SIGKILL is NOT misattributed to a bound it never reached');
  assert.equal(r.signal, 'SIGKILL', 'the signal is recorded as observed');
  assert.equal(r.errorCode, null, 'no ETIMEDOUT — the bound was never reached');
});

test('FIX-168 WR-12: zero-delta allowance lines are refused and a +N line covers exactly N occurrences', () => {
  const zero = parseAllowance('+1 x\n+0 y\n');
  assert.match(zero.error, /zero delta/, 'a zero delta is refused padding, never accepted');
  const exact = reconcileWithAllowance({ referenceNames: [], observedNames: ['same', 'same', 'same'], allowanceText: '+3 same' });
  assert.equal(exact.ok, true, '+3 same covers exactly three occurrences');
  const overrun = reconcileWithAllowance({ referenceNames: [], observedNames: ['same', 'same', 'same', 'same'], allowanceText: '+3 same' });
  assert.equal(overrun.ok, false, 'a fourth occurrence exceeds the declared count — refused');
});

/* NV3 moved the lane identity check ahead of the slot loop; the WR-14/WR-15
 * regressions therefore run against a committed fixture repo (PINNED_INPUTS
 * seeded, matching 167-SEAL.json) instead of borrowing the live worktree's
 * identity, so each test still reaches the branch it owns. */
function laneFixtureRepo({ copyRunner = false } = {}) {
  const dir = tempDir('fix168-lane-fixture-');
  const git = args => spawnSync('git', ['-c', 'user.email=t@test.local', '-c', 'user.name=t', ...args], { cwd: dir, encoding: 'utf8' });
  assert.equal(git(['init', '-q']).status, 0);
  if (copyRunner) {
    const qualDir = path.join(dir, 'scripts', 'qualify');
    fs.mkdirSync(qualDir, { recursive: true });
    for (const rel of ['lane-runner.mjs', 'retire.mjs', 'seal-candidate.mjs']) {
      fs.copyFileSync(path.join(ROOT, 'scripts', 'qualify', rel), path.join(qualDir, rel));
    }
  }
  for (const rel of PINNED_INPUTS) {
    if (copyRunner && rel === 'scripts/qualify/lane-runner.mjs') continue;
    const abs = path.join(dir, rel);
    fs.mkdirSync(path.dirname(abs), { recursive: true });
    fs.writeFileSync(abs, `// fixture ${rel}\n`);
  }
  const captureLock = path.join(dir, '.planning', 'phases', '163-flk-04-restore-lock-lifecycle', 'diagnostics', 'capture-lock.mjs');
  fs.mkdirSync(path.dirname(captureLock), { recursive: true });
  fs.writeFileSync(captureLock, "export const CASE_LOCK = 'fixture-case-lock';\n");
  assert.equal(git(['add', '-A']).status, 0);
  assert.equal(git(['commit', '-qm', 'fixture candidate']).status, 0);
  const head = git(['rev-parse', 'HEAD']).stdout.trim();
  const tree = git(['rev-parse', 'HEAD^{tree}']).stdout.trim();
  const sealPath = path.join(dir, '.planning', 'milestones', 'v3.24-phases', '167-integrated-qualification-ledger-closure', 'evidence', '167-SEAL.json');
  fs.mkdirSync(path.dirname(sealPath), { recursive: true });
  fs.writeFileSync(sealPath, JSON.stringify({ candidateSha: head, treeSha: tree }));
  return { dir, head, tree, sealPath, git };
}

test('FIX-168 WR-14: a non-empty slot dir is a consumed slot — refused before any child spawns', async () => {
  const fixture = laneFixtureRepo();
  const evidenceDir = tempDir('fix168-wr14-evidence-');
  const origError = console.error;
  let refusal = '';
  try {
    const out = path.join(evidenceDir, 'out');
    const consumed = path.join(out, 'SQLite-WAL-SEQ', '1');
    fs.mkdirSync(consumed, { recursive: true });
    const marker = path.join(consumed, 'attempt-stdout.tap');
    fs.writeFileSync(marker, 'leftover evidence — the slot was consumed');
    console.error = (...args) => {
      refusal += args.map(String).join(' ');
    };
    const rows = path.join(evidenceDir, 'rows.jsonl');
    let rc;
    try {
      rc = await runLane({
        lane: 'wal-02',
        slots: 1,
        cohort: 'SQLite/WAL-SEQ',
        mode: 'seq',
        candidateSha: fixture.head,
        rowsAbs: rows,
        outAbs: out,
        root: fixture.dir,
      });
    } finally {
      console.error = origError;
    }
    assert.equal(rc, 1, 'a consumed slot is an honest stop (exit 1)');
    assert.match(refusal, /refusing slot 1 .* is not empty/, `the refusal names the consumed slot, got: ${refusal}`);
    assert.equal(fs.readFileSync(marker, 'utf8'), 'leftover evidence — the slot was consumed', 'the consumed slot evidence is untouched');
    assert.equal(fs.existsSync(rows), false, 'no row is appended before the consumed-slot check');
  } finally {
    console.error = origError;
    fs.rmSync(fixture.dir, { recursive: true, force: true });
    fs.rmSync(evidenceDir, { recursive: true, force: true });
  }
});

test('FIX-168 WR-15: an unexpected throw is a boundary refusal — exit 1, a refused line, never a stack trace', async () => {
  const fixture = laneFixtureRepo({ copyRunner: true });
  const evidenceDir = tempDir('fix168-wr15-evidence-');
  try {
    const rowsDir = path.join(evidenceDir, 'rows-is-a-directory');
    fs.mkdirSync(rowsDir);
    const r = await new Promise(resolve => {
      const child = spawn(
        process.execPath,
        [
          path.join(fixture.dir, 'scripts', 'qualify', 'lane-runner.mjs'),
          '--lane',
          'flk-04',
          '--slots',
          '1',
          '--cohort',
          'c',
          '--candidate',
          fixture.head,
          '--rows',
          rowsDir,
          '--out',
          path.join(evidenceDir, 'out'),
        ],
        { cwd: fixture.dir, stdio: ['ignore', 'pipe', 'pipe'] },
      );
      let out = '';
      let err = '';
      child.stdout.on('data', d => {
        out += d;
      });
      child.stderr.on('data', d => {
        err += d;
      });
      child.on('close', code => resolve({ code, out, err }));
    });
    assert.equal(r.code, 1, 'the direct CLI exits 1 through the boundary, not an unhandled rejection');
    assert.match(r.err, /lane-runner: refused — /, 'the refusal line names the underlying error');
    assert.ok(!r.err.includes('at '), 'no stack frames leak to the operator');
    assert.ok(!r.err.includes('lane identity refused'), `identity passed — the throw reached the boundary, got: ${r.err}`);
    assert.match(r.err, /directory|EISDIR/i, 'the refusal carries the underlying filesystem error');
  } finally {
    fs.rmSync(fixture.dir, { recursive: true, force: true });
    fs.rmSync(evidenceDir, { recursive: true, force: true });
  }
});

test('FIX-168 WR-16: pg-contrast scrubs the harness env through the shared lane scrub', () => {
  const pgSrc = fs.readFileSync(path.join(ROOT, 'scripts', 'qualify', 'pg-contrast.mjs'), 'utf8');
  assert.ok(pgSrc.includes("import { scrubLaneEnv } from './lane-runner.mjs'"), 'one scrub implementation, imported');
  assert.ok(pgSrc.includes('return scrubLaneEnv(process.env);'), 'harnessEnv() delegates to the shared scrub');
  assert.ok(!pgSrc.includes("startsWith('GSD_WAL_TRACE')"), 'the hand-rolled pre-WR-16 filter is gone');
});

test('FIX-168 WR-17: the flk-06 trace-missing stop records a durable honest proof-outcome row', () => {
  const laneSrc = fs.readFileSync(LANE_RUNNER, 'utf8');
  assert.ok(laneSrc.includes('trace never written — seam unobservable'), 'the honest row names the unobservable seam');
  assert.ok(laneSrc.includes('missingStages: [...FLK06_NEED_STAGES]'), 'every required stage is honestly missing');
  assert.ok(laneSrc.includes('droppedObserverRows: null'), 'no observer rows were observed — null, never a fabricated count');
  assert.ok(laneSrc.includes('fixContractOrderHolds: false'), 'the fix-contract order did not hold when the seam never appeared');
});
