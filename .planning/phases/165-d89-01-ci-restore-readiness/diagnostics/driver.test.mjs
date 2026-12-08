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

import { classifyD89Capture, legIsFull } from './driver.mjs';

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
