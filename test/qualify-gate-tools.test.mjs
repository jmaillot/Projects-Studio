/* =====================================================================
   test/qualify-gate-tools.test.mjs — negative-fixture suite for the
   Phase 167 Plan 06 verification instruments.

   Owns: scripts/qualify/proof-gate.mjs (this file's proof-gate slice),
         scripts/qualify/retire.mjs (retirement slice, below),
         scripts/qualify/verify-ledger.mjs (ledger-verifier slice, below).
   Sibling ownership: test/qualify-tooling.test.mjs belongs to 167-05 and
   test/qualify-audit.test.mjs to 167-09 — never append to those here.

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
import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';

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
  return fs.readFileSync(path.join(FIXTURES, `${name}.jsonl`), 'utf8')
    .split('\n').filter(l => l.trim()).map(JSON.parse);
}
/* Run the proof-gate CLI as a child process — the CLI surface IS the
   contract the sealed module pins (test/copy-sqlite-to-pg.test.mjs idiom). */
function runProofGate(args) {
  return new Promise(resolve => {
    const child = spawn(process.execPath, [PROOF_GATE, ...args], {
      cwd: ROOT, stdio: ['ignore', 'pipe', 'pipe'],
    });
    let out = '';
    let err = '';
    child.stdout.on('data', d => { out += d; });
    child.stderr.on('data', d => { err += d; });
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
/* The bar set each lane wave pins for flk-04 (167-11): no load-liveness bar
   on this lane — that bar belongs to flk-06's wave. */
const FLK04_BARS = {
  twentyFirstAttempt: true, noRetries: true, selectorVerified: true,
  tapSingleCase: true, ledgerSeparation: true, rawLogs: true,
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
    lane: 'flk-04', bars: { twentyFirstAttempt: true },
  });
  assert.equal(result.ok, false);
  assert.ok(
    result.problems.some(p => p.includes('expected exactly 20 proof slots, found 19')),
    `problems: ${JSON.stringify(result.problems)}`,
  );
});

test('retry-marker.jsonl is refused: attempt:2 and replaced:true rewrite history', () => {
  const result = gateLane(readFixture('retry-marker'), {
    lane: 'flk-04', bars: { noRetries: true, twentyFirstAttempt: true },
  });
  assert.equal(result.ok, false);
  assert.ok(
    result.problems.some(p => p.includes('replaced marker present') || p.includes('attempt 2')),
    `problems: ${JSON.stringify(result.problems)}`,
  );
});

test('two-case-tap.jsonl is refused: a TAP reporting tests:2 is never a pass', () => {
  const result = gateLane(readFixture('two-case-tap'), {
    lane: 'flk-04', bars: { tapSingleCase: true },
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
  const rows = Array.from({ length: 20 }, (_, i) =>
    cleanOutcome(i + 1, { rawPath, rawSha256: sha256Hex(fs.readFileSync(rawPath)) }));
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
    kind: 'proof-outcome', attemptId: 'test-slot1', slot: 1, attempt: 1,
    slotConsumed: true, exitCode: 0,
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
    merged.problems.some(p => p.includes('recorded more than once')) ||
    merged.problems.some(p => p.includes('slot numbers are not exactly 1..20')),
    `problems: ${JSON.stringify(merged.problems)}`,
  );
});

test('a row keyed to a different candidate than --candidate is refused', () => {
  const rows = [cleanOutcome(1, { candidateSha: 'c'.repeat(64) })];
  const result = gateLane(rows, { lane: 'flk-04', candidateSha: 'd'.repeat(64), bars: {} });
  assert.equal(result.ok, false);
  assert.ok(result.problems.some(p => p.includes('not the gated candidate')));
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
    kind: 'proof-load', green: true,
    watchedOverflow: { status: 413, code: 'uploadTooLarge', absenceAfterResponseRead: true },
    health: { ok: true }, survivorCount: 0,
  };
  const green = gateLane([...slots, greenLoad], { lane: 'flk-04', bars: { loadLiveness: true } });
  assert.deepEqual(green.problems, [], `problems: ${JSON.stringify(green.problems)}`);
});

test('CLI: each negative fixture is refused for its own reason (exit 1)', async () => {
  const cases = [
    { file: 'nineteen-of-twenty', args: ['--lane', 'flk-04', '--require-20-first-attempt'], want: 'expected exactly 20 proof slots, found 19' },
    { file: 'retry-marker', args: ['--lane', 'flk-04', '--require-no-retries'], want: 'replaced marker present' },
    { file: 'two-case-tap', args: ['--lane', 'flk-04', '--require-tap-single-case'], want: 'ambiguity, never a pass' },
    { file: 'foreign-kind', args: ['--lane', 'flk-04'], want: "outside the flk-04 lane's allowlist" },
  ];
  for (const c of cases) {
    const r = await runProofGate([...c.args, '--file', path.join(FIXTURES, `${c.file}.jsonl`)]);
    assert.equal(r.code, 1, `${c.file}: expected exit 1, got ${r.code}\n${r.err}`);
    assert.ok(r.err.includes('PROOF_GATE_REFUSED'), `${c.file}: ${r.err}`);
    assert.ok(r.err.includes(c.want), `${c.file}: expected "${c.want}" in:\n${r.err}`);
  }
});

test('CLI: --help prints the pinned surface (bar flags + --audit) and exits 0', async () => {
  const r = await runProofGate(['--help']);
  assert.equal(r.code, 0);
  for (const flag of ['--require-20-first-attempt', '--require-no-retries', '--require-selector-verified',
    '--require-tap-single-case', '--require-load-liveness', '--require-ledger-separation',
    '--require-raw-logs', '--audit', '--lane', '--file', '--candidate', '--cohort']) {
    assert.ok(r.out.includes(flag), `usage is missing ${flag}`);
  }
});

test('CLI: missing --file is a usage problem (exit 2), unknown lane refused (exit 2)', async () => {
  const noFile = await runProofGate(['--lane', 'flk-04']);
  assert.equal(noFile.code, 2);
  const badLane = await runProofGate(['--lane', 'nope', '--file', 'x.jsonl']);
  assert.equal(badLane.code, 2);
});

/* Aggregate mode (`proof` verb) — end-to-end over a synthesized evidence
   tree in a temp dir: three lane files + sc1-audit.jsonl + temp manifest. */
const CAND = 'e'.repeat(64);
function walRow(batch, attempt) {
  return {
    kind: 'proof', batch, attempt, engine: 'sqlite', exitCode: 0,
    classification: 'normal', candidateSha: CAND,
    operands: { outcome: 'normal', identityComplete: true, fresh: 1, writer: true, held: { afterTxEnd: 1 } },
    rawPath: `proof/wal/${batch}-${attempt}.jsonl`,
    rawSha256: sha256Hex(Buffer.from(`raw ${batch} ${attempt}`)),
  };
}
function walBatchRows() {
  return ['167-requal-wal02-a', '167-requal-wal02-b', '167-requal-wal02-c', '167-requal-wal02-d']
    .flatMap(b => Array.from({ length: 20 }, (_, i) => walRow(b, i + 1)));
}
function flk06Row(slot) {
  return {
    kind: 'proof-outcome', attemptId: `test-slot${slot}`, slot, attempt: 1,
    slotConsumed: true, exitCode: 0, candidateSha: CAND,
    selector: 'uploadTooLarge 413', instrumented: true, fixContractOrderHolds: true,
    tap: { tests: 1, pass: 1, fail: 0, skipped: 0, cancelled: 0 },
    rawTail: 'ok 1 - uploadTooLarge 413\n# tests 1\n# pass 1\n',
    attest: { candidateHead: CAND },
  };
}
function flk06SlotRows() {
  return [
    ...Array.from({ length: 20 }, (_, i) => flk06Row(i + 1)),
    {
      kind: 'proof-load', green: true,
      watchedOverflow: { status: 413, code: 'uploadTooLarge', absenceAfterResponseRead: true },
      health: { ok: true }, survivorCount: 0,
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
  writeJsonl(path.join(manifestDir, 'proof-flk04.jsonl'), Array.from({ length: 20 }, (_, i) =>
    cleanOutcome(i + 1, { cohort: flk04Cohort, candidateSha: CAND, rawTail: 'ok 1 - named case\n' })));
  writeJsonl(path.join(manifestDir, 'proof-flk06.jsonl'), flk06SlotRows());
  const auditPath = path.join(dir, 'sc1-audit.jsonl');
  writeJsonl(auditPath, ['wal-02', 'flk-04', 'flk-06', 'd89-01'].map(l => auditLaneRow(l, auditOk)));
  const manifestPath = path.join(manifestDir, '167-EVIDENCE-MANIFEST.jsonl');
  fs.writeFileSync(manifestPath, ''); // the verdict appends; refusals must leave it empty
  return { manifestDir, auditPath, manifestPath };
}

test('aggregate mode appends ONE proof-verdict row when every lane holds (temp tree only)', async () => {
  const dir = tempDir('pg-agg-');
  const { manifestDir, auditPath, manifestPath } = writeAggregateTree(dir);

  const code = await proofGateMain(['proof', '--audit', auditPath, '--manifest', manifestPath, '--manifest-dir', manifestDir, '--candidate', CAND]);
  assert.equal(code, 0);

  const lines = fs.readFileSync(manifestPath, 'utf8').split('\n').filter(l => l.trim());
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
  const code = await proofGateMain(['--lane', 'flk-04', '--file', fixture, '--require-20-first-attempt']);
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
const D89_MANIFEST = path.join(ROOT, '.planning', 'phases', '165-d89-01-ci-restore-readiness', 'diagnostics', 'manifest.json');
const D89_TEXT = JSON.parse(fs.readFileSync(D89_MANIFEST, 'utf8')).reopenTriggerD89;
const D89_SHA = sha256Hex(fs.readFileSync(D89_MANIFEST));

function retireArgs(over = {}) {
  return [
    '--trigger', over.trigger ?? 'D89-01',
    '--source', over.source ?? '.planning/phases/165-d89-01-ci-restore-readiness/diagnostics/manifest.json',
    '--text', over.text ?? D89_TEXT,
    '--receipt', over.receipt ?? 'owner acceptance of the sealed honest negative (run 48244914334, SC1 not credited), 2026-12-09',
    '--candidate', over.candidate ?? 'f'.repeat(64),
    ...(over.expectedDigest ? ['--expected-digest', over.expectedDigest] : []),
    ...(over.artifact ? ['--artifact', over.artifact] : []),
    '--out', over.out,
    ...(over.dryRun ? ['--dry-run'] : []),
  ];
}

test('retire exports the 167-local KINDS allowlist (12 kinds, frozen)', () => {
  assert.equal(typeof retireMain, 'function');
  assert.ok(Object.isFrozen(KINDS));
  assert.deepEqual([...KINDS].sort(), [
    'contrast', 'contrast-declaration', 'contrast-summary', 'gate', 'hygiene',
    'proof-slot', 'proof-verdict', 'receipt', 'retirement', 'sc1-audit',
    'sc1-audit-lane', 'seal',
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
  assert.equal(r.source, '.planning/phases/165-d89-01-ci-restore-readiness/diagnostics/manifest.json');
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

test('the recomputed source sha256 matches the file\'s actual bytes', async () => {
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
