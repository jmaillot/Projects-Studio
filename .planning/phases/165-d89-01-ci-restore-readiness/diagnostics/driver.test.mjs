/* driver.test.mjs — Phase 165 D89 classifier fixture pins (offline).
 *
 * Diagnostics-side test: invisible to `npm test` (which globs test/*.test.mjs
 * only — see 165-PATTERNS §4 / test/backup-ftp-parser.test.mjs idiom); run
 * explicitly via `node --test <this file>`. Zero spawns, zero network, zero
 * ledger writes — imports ONLY the pure classifier surface of driver.mjs
 * (driver.mjs guards main() behind direct invocation, so importing it is
 * side-effect-free).
 *
 * Fixtures mirror `selftest classify` in driver.mjs; this file pins the
 * SAME seven classes independently so a regression in either surface is
 * caught by the other. Fixture 2 is the verbatim archived run 47635835842
 * bundle (165-RESEARCH §Evidence already in hand). The run_done/run_failed
 * pins are the documented Task 2 predicate widening (165-RESEARCH §Code
 * Examples :716/:757; 160-CONTRACTS §D89-01 D-12).
 */
import test from 'node:test';
import assert from 'node:assert/strict';

import { classifyD89Capture, legIsFull, sanitizeBundleForPersistence, verifyRetainedCapture,
  recaptureSlotSpec, recaptureGuardProblems, isCreditableRow } from './driver.mjs';
import crypto from 'node:crypto';

const sha256 = v => crypto.createHash('sha256').update(v).digest('hex');

const POLL_DEADLINE_MS = 60000;
const SIBLING_DEADLINE_MS = 20000;
const PREDICATES = {
  pre_restore: "restore_runs row (trigger 'instance') with snapshot_tag === 'pre_restore'",
  run_done: "restore_runs row with status 'done'",
  run_failed: "restore_runs row with status 'failed'",
};

const fullLeg = () => ({
  row: { id: 'r1', snapshot_tag: 'pre_restore' },
  checkpoint: { busy: 0, log: 19, checkpointed: 19 },
  journal_mode: 'wal',
  t: 1700000000000,
});

const syntheticBundle = (overrides = {}) => ({
  predicate: PREDICATES.pre_restore,
  errors: [],
  writer: fullLeg(),
  reader: { row: { id: 'r1', snapshot_tag: null }, checkpoint: { busy: 0, log: 0, checkpointed: 0 }, journal_mode: 'wal', t: 1700000000500 },
  dbPath: '/tmp/projects-studio-dr-route-SYNTH/projects.db',
  deadlineMs: POLL_DEADLINE_MS,
  ticks: 1492,
  ...overrides,
});

/* Verbatim archived run 47635835842 bundle (both legs dead with the
 * pre-shim defect 40d7655a repaired; 1492 ticks across the full deadline). */
const archivedDegradedBundle = () => ({
  predicate: PREDICATES.pre_restore,
  errors: [],
  writer: { row: null, error: { message: 'db.get is not a function', code: null } },
  reader: { row: null, error: { message: 'db.get is not a function', code: null } },
  dbPath: '/tmp/projects-studio-dr-route-88v1Sy/projects.db',
  deadlineMs: POLL_DEADLINE_MS,
  ticks: 1492,
});

const classify = bundle => classifyD89Capture({ bundle, provenance: 'natural' });

test('fixture 1 full: complete post-shim bundle grades full / repairedSeamPass / instance-seam / seamSite pre_restore', () => {
  const c = classify(syntheticBundle());
  assert.equal(c.grade, 'full');
  assert.equal(c.repairedSeamPass, true);
  assert.equal(c.topology, 'instance-seam');
  assert.equal(c.seamSite, 'pre_restore');
  assert.equal(c.route, 'owner-adjudication');
  assert.equal(c.legs.writer.rowNull, false);
  assert.equal(c.legs.reader.full, true);
});

test('fixture 2 degraded: archived run 47635835842 bundle grades degraded and NEVER full', () => {
  const c = classify(archivedDegradedBundle());
  assert.equal(c.grade, 'degraded');
  assert.equal(c.repairedSeamPass, false);
  assert.notEqual(c.grade, 'full');
  assert.equal(c.route, 'immediate-owner-routing-gap-explicit');
});

test('fixture 3 sibling: deadlineMs 20000 topology sibling, repairedSeamPass false, never instance-seam', () => {
  const c = classify(syntheticBundle({ deadlineMs: SIBLING_DEADLINE_MS }));
  assert.equal(c.topology, 'sibling');
  assert.equal(c.repairedSeamPass, false);
  assert.equal(String(c.grade).startsWith('sibling-'), true);
  assert.notEqual(c.topology, 'instance-seam');
});

test('fixture 4 present-null-row: row field PRESENT with null grades full (null is a valid observation)', () => {
  const c = classify(syntheticBundle({
    writer: { row: null, checkpoint: { busy: 0, log: 0, checkpointed: 0 }, journal_mode: 'wal', t: 1 },
    reader: { row: null, checkpoint: { busy: 0, log: 0, checkpointed: 0 }, journal_mode: 'wal', t: 2 },
  }));
  assert.equal(c.grade, 'full');
  assert.equal(c.repairedSeamPass, true);
  assert.equal(c.legs.writer.rowNull, true);
  assert.equal(c.legs.writer.rowPresent, true);
});

test('fixture 5 predicate-mismatch: predicate outside the allowlist grades invalid / predicate-mismatch', () => {
  const c = classify(syntheticBundle({ predicate: 'restore_runs row with some other predicate' }));
  assert.equal(c.grade, 'invalid');
  assert.equal(c.reason, 'predicate-mismatch');
  assert.equal(c.repairedSeamPass, false);
});

test('fixture 6 widened :716 run_done predicate grades full with seamSite run_done at deadlineMs 60000', () => {
  const c = classify(syntheticBundle({ predicate: PREDICATES.run_done }));
  assert.equal(c.grade, 'full');
  assert.equal(c.repairedSeamPass, true);
  assert.equal(c.seamSite, 'run_done');
  assert.equal(c.topology, 'instance-seam');
});

test('fixture 7 widened :757 run_failed predicate grades full with seamSite run_failed at deadlineMs 60000', () => {
  const c = classify(syntheticBundle({ predicate: PREDICATES.run_failed }));
  assert.equal(c.grade, 'full');
  assert.equal(c.repairedSeamPass, true);
  assert.equal(c.seamSite, 'run_failed');
  assert.equal(c.topology, 'instance-seam');
});

test('fixture 8 LIVE-shape journal_mode: the object shape the seam actually emits ({journal_mode:"wal"}) grades full — the 2026-12-08 falsification pin', () => {
  // Reproduces the exact leg shape every live D89H bundle carried (pragma .get() returns
  // an object on node:sqlite). Before the legIsFull widening these graded 'degraded'.
  const c = classify(syntheticBundle({
    writer: { row: null, checkpoint: { busy: 0, log: 12, checkpointed: 12 }, journal_mode: { journal_mode: 'wal' }, t: 1 },
    reader: { row: null, checkpoint: { busy: 0, log: 12, checkpointed: 12 }, journal_mode: { journal_mode: 'wal' }, t: 2 },
  }));
  assert.equal(c.grade, 'full');
  assert.equal(c.repairedSeamPass, true);
  assert.equal(c.legs.writer.full, true);
  assert.equal(c.legs.reader.full, true);
  // malformed journal_mode values stay incomplete
  assert.equal(legIsFull({ row: null, checkpoint: { busy: 0 }, journal_mode: { wrong: 1 }, t: 1 }), false);
  assert.equal(legIsFull({ row: null, checkpoint: { busy: 0 }, journal_mode: { journal_mode: '' }, t: 1 }), false);
  assert.equal(legIsFull({ row: null, checkpoint: { busy: 0 }, journal_mode: null, t: 1 }), false);
  assert.equal(legIsFull({ row: null, checkpoint: { busy: 0 }, journal_mode: 3, t: 1 }), false);
});

test('missing-field: a bundle without dbPath grades invalid / missing-field:dbPath', () => {
  const { dbPath: _removed, ...withoutDbPath } = syntheticBundle();
  const c = classify(withoutDbPath);
  assert.equal(c.grade, 'invalid');
  assert.equal(c.reason, 'missing-field:dbPath');
});

test('legIsFull: missing row FIELD is not full; present null is; error leg is not', () => {
  assert.equal(legIsFull({ checkpoint: { busy: 0, log: 0, checkpointed: 0 }, journal_mode: 'wal', t: 1 }), false); // no row field
  assert.equal(legIsFull({ row: null, checkpoint: { busy: 0, log: 0, checkpointed: 0 }, journal_mode: 'wal', t: 1 }), true);
  assert.equal(legIsFull({ row: null, error: { message: 'x' } }), false);
  assert.equal(legIsFull(null), false);
  assert.equal(legIsFull({ row: {}, journal_mode: 'wal', checkpoint: {}, t: 'not-a-number' }), false);
});

/* ------------------------------------------------------------------ */
/* 165-06 Task 1 fixtures: retention, re-derivation, recapture guard  */
/* ------------------------------------------------------------------ */

const BUNDLE_MARKER = 'pollDb timeout \u2014 '; // em dash, exactly as the committed call site emits

const emittedPayload = () => JSON.stringify(syntheticBundle());
const emittedTap = () => [
  '# TAP output',
  'not ok 1 89-05 DR route phrase matrix',
  `${BUNDLE_MARKER}${emittedPayload()}`,
  '1..1',
].join('\n');
const retainedReport = () => ({
  tapSha256: sha256(emittedTap()),
  bundleEmittedPayloadSha256: sha256(emittedPayload()),
  classification: classifyD89Capture({ bundle: syntheticBundle(), provenance: 'natural' }),
});

test('165-06 A: sanitizeBundleForPersistence returns a copy that classifies identically and replaces dbPath with a sha256 digest', () => {
  const b = syntheticBundle();
  const s = sanitizeBundleForPersistence(b);
  assert.deepEqual(classify(s), classify(b)); // identical classification
  assert.equal(s.dbPath, `sha256:${sha256(b.dbPath)}`);
  assert.equal(s.dbPath.startsWith('/'), false); // no absolute path survives
  assert.deepEqual({ ...s, dbPath: b.dbPath }, b); // every other field verbatim
});

test('165-06 B: verifyRetainedCapture returns ok:true when tap digest, payload digest and re-derived classification all match', () => {
  const v = verifyRetainedCapture({ report: retainedReport(), tapText: emittedTap() });
  assert.equal(v.ok, true);
  assert.deepEqual(v.problems, []);
});

test('165-06 C: verifyRetainedCapture reports tap-sha256-mismatch, payload-sha256-mismatch, classification-drift, payload-not-found and tap-empty as distinct problems and never ok', () => {
  const base = retainedReport();
  const m1 = verifyRetainedCapture({ report: { ...base, tapSha256: '0'.repeat(64) }, tapText: emittedTap() });
  assert.equal(m1.ok, false);
  assert.equal(m1.problems.includes('tap-sha256-mismatch'), true);
  const m2 = verifyRetainedCapture({ report: { ...base, bundleEmittedPayloadSha256: '1'.repeat(64) }, tapText: emittedTap() });
  assert.equal(m2.ok, false);
  assert.equal(m2.problems.includes('payload-sha256-mismatch'), true);
  const m3 = verifyRetainedCapture({ report: { ...base, classification: { grade: 'degraded' } }, tapText: emittedTap() });
  assert.equal(m3.ok, false);
  assert.equal(m3.problems.includes('classification-drift'), true);
  const m4 = verifyRetainedCapture({ report: base, tapText: 'no marker anywhere in this output\n' });
  assert.equal(m4.ok, false);
  assert.equal(m4.problems.includes('payload-not-found'), true);
  const m5 = verifyRetainedCapture({ report: base, tapText: '' });
  assert.equal(m5.ok, false);
  assert.equal(m5.problems.includes('tap-empty'), true);
});

test('165-06 D: recaptureSlotSpec resolves the declared slot and nulls an undeclared id; recaptureGuardProblems covers no-authorization and all three consumption kinds', () => {
  const spec = { id: 'D89R-01', recipe: 'fullSuite', shape: 'full-suite', venue: 'ci-dispatch' };
  const manifest = { recaptureSlots: [spec] };
  assert.deepEqual(recaptureSlotSpec(manifest, 'D89R-01'), spec);
  assert.equal(recaptureSlotSpec(manifest, 'D89R-99'), null);
  assert.equal(recaptureSlotSpec({}, 'D89R-01'), null);

  const auth = { kind: 'recapture-authorization', slotId: 'D89R-01', maxDispatches: 1 };
  const marker = runId => ({ kind: 'recapture-dispatch', slotId: 'D89R-01', runId });
  const impRow = runId => ({ kind: 'recapture-import', slotId: 'D89R-01', runId });
  const retFail = runId => ({ kind: 'recapture-retention-failure', slotId: 'D89R-01', runId });

  // no authorization row names the slot
  assert.equal(recaptureGuardProblems({ rows: [], slotId: 'D89R-01', allowRunId: null }).includes('no-authorization'), true);
  // marker alone with no auth: both problems fire
  assert.equal(recaptureGuardProblems({ rows: [marker('1')], slotId: 'D89R-01', allowRunId: '1' }).includes('no-authorization'), true);

  // allowRunId null: EVERY evidence kind counts as consumption
  for (const row of [marker('1'), impRow(2), retFail('3')]) {
    const p = recaptureGuardProblems({ rows: [auth, row], slotId: 'D89R-01', allowRunId: null });
    assert.equal(p.some(x => x.startsWith('already-consumed')), true, `${row.kind} must consume when allowRunId is null`);
    assert.equal(p.includes('no-authorization'), false);
  }
  // allowRunId set: the in-flight run's marker is excused
  assert.deepEqual(recaptureGuardProblems({ rows: [auth, marker(1)], slotId: 'D89R-01', allowRunId: '1' }), []);
  // allowRunId set: import row and retention-failure row with a DIFFERENT runId still consume
  for (const row of [impRow('2'), retFail(2), marker('2')]) {
    const p = recaptureGuardProblems({ rows: [auth, row], slotId: 'D89R-01', allowRunId: '1' });
    assert.equal(p.some(x => x.startsWith('already-consumed')), true, `${row.kind} runId=2 must consume when run 1 is in flight`);
  }
  // an import row or retention-failure row for the SAME run id also consumes (import is pre-row)
  for (const row of [impRow('1'), retFail('1')]) {
    const p = recaptureGuardProblems({ rows: [auth, row], slotId: 'D89R-01', allowRunId: '1' });
    assert.equal(p.some(x => x.startsWith('already-consumed')), true, `${row.kind} runId=1 must consume`);
  }
  // exactly one authorization + only the in-flight marker: clean
  assert.deepEqual(recaptureGuardProblems({ rows: [auth, marker('42')], slotId: 'D89R-01', allowRunId: '42' }), []);
});

test('165-06 E: isCreditableRow accepts recapture-import at ci-dispatch full+repairedSeamPass, refuses local venue and degraded', () => {
  const cls = classifyD89Capture({ bundle: syntheticBundle(), provenance: 'natural' });
  const row = { kind: 'recapture-import', venue: 'ci-dispatch', classification: cls };
  assert.equal(isCreditableRow(row), true);
  assert.equal(isCreditableRow({ ...row, venue: 'local' }), false);
  assert.equal(isCreditableRow({ ...row, classification: { grade: 'degraded', repairedSeamPass: false } }), false);
  assert.equal(isCreditableRow({ kind: 'watch-outcome', venue: 'ci-dispatch', classification: cls }), true);
  assert.equal(isCreditableRow(null), false);
});
