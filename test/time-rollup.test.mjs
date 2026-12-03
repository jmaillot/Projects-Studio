/* =====================================================================
   Phase 143 (143-01 T1) — the shared time rollup and duration units.
   Pure, no server: subtree.js owns THE effective-minutes definition
   (D-06/D-07), i18n.js owns THE duration formatter (D-11). Every
   display surface (table column, drawer total, card chip, Time tab,
   export) must read these two exports — never re-derive.
   ===================================================================== */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { effectiveMinutes, ownMinutes, rollupProgress } from '../src/core/subtree.js';
import { fmtMinutes } from '../src/core/i18n.js';

/* ---------- ownMinutes (D-06: one node's OWN entries) ---------- */

test('ownMinutes reads only positive bounded integer entry minutes', () => {
  assert.equal(
    ownMinutes({
      timeEntries: [
        { id: 'e1', minutes: 30 },
        { id: 'e2', minutes: '90' }, // string junk — never counted
        { id: 'e3', minutes: 0 }, // zero is not logged time
        { id: 'e4', minutes: -5 }, // negative junk
        { id: 'e5', minutes: 1441 }, // past the 24h cap
        { id: 'e6', minutes: null },
        { id: 'e7' }, // missing
      ],
    }),
    30,
  );
});

test('ownMinutes treats a missing or non-array timeEntries field as empty', () => {
  assert.equal(ownMinutes({}), 0);
  assert.equal(ownMinutes({ timeEntries: 'junk' }), 0);
  assert.equal(ownMinutes(null), 0);
  assert.equal(ownMinutes({ subtasks: [{ timeEntries: [{ minutes: 10 }] }] }), 0, 'ownMinutes never descends');
});

/* ---------- effectiveMinutes (D-07: THE subtree-inclusive rollup) ---------- */

test('effectiveMinutes counts the root and every flat subtask entry exactly once', () => {
  // subtasks[] is a FLAT per-task array: depth-2 nodes are entries of the
  // same array, so summing own + all array entries cannot double-count.
  const task = {
    timeEntries: [{ id: 'r1', minutes: 30 }],
    subtasks: [
      { id: 's1', parentId: null, timeEntries: [{ id: 'a1', minutes: 20 }] },
      { id: 's2', parentId: 's1', timeEntries: [{ id: 'b1', minutes: 25 }] },
      { id: 's3', parentId: 's1' }, // no time — contributes nothing
    ],
  };
  assert.equal(effectiveMinutes(task), 75);
});

test('effectiveMinutes on a node with no time anywhere returns 0 and never throws', () => {
  assert.equal(effectiveMinutes({}), 0);
  assert.equal(effectiveMinutes({ subtasks: [{}, { parentId: 'x' }] }), 0);
  assert.equal(effectiveMinutes(null), 0);
});

test('effectiveMinutes deliberately differs from the leaf-only progress rollup', () => {
  // Minutes have no implication structure: a parent's entries count even
  // when it has children (progress sums LEAVES only — a parent's done
  // state implies its leaves'; logged minutes do not imply anything).
  const task = {
    timeEntries: [{ id: 'r1', minutes: 60 }],
    subtasks: [
      { id: 's1', parentId: null, done: true, timeEntries: [{ id: 'a1', minutes: 15 }] },
      { id: 's2', parentId: null, done: false },
    ],
  };
  assert.equal(effectiveMinutes(task), 75, 'every actual entry counts once');
  assert.equal(rollupProgress(task, { todo: 0 }), 50, 'progress stays leaf-only — the rules are NOT the same');
});

/* ---------- fmtMinutes (D-11: the ONE duration formatter) ---------- */

test('fmtMinutes renders the D-11 presets', () => {
  assert.equal(fmtMinutes(0), '0m');
  assert.equal(fmtMinutes(45), '45m');
  assert.equal(fmtMinutes(60), '1h');
  assert.equal(fmtMinutes(90), '1h 30m');
  assert.equal(fmtMinutes(120), '2h');
  assert.equal(fmtMinutes(1440), '24h');
  assert.equal(fmtMinutes(585), '9h 45m');
});

test('fmtMinutes is total — junk and negative input render 0m', () => {
  assert.equal(fmtMinutes(undefined), '0m');
  assert.equal(fmtMinutes(null), '0m');
  assert.equal(fmtMinutes(-30), '0m');
  assert.equal(fmtMinutes('90'), '0m', 'string input is junk, not minutes');
});
