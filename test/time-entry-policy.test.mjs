/* =====================================================================
   Phase 143 (143-01 T2) — the pure time-entry policy, unit-tested.
   The policy owns the ONE diff definition (D-01/D-02), the calendar
   predicate, field validation and the subtree entry inventory. The
   server (time-entries.test.mjs) owns the coordinates and the wire.
   Every clock/tz input here is INJECTED (nowMs / today / stamp) so the
   tests stand deterministically on both sides of a midnight boundary.
   ===================================================================== */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  TIME_ERR,
  TIME_MAX_MINUTES,
  TIME_NOTE_MAX,
  diffTimeEntries,
  healTimeEntriesForRead,
  isTimeDate,
  nodeHasTime,
  safeTimeId,
  subtreeTimeEntries,
  timeToday,
  validateTimeFields,
} from '../src/core/time-entry-policy.js';

const row = (over = {}) => ({ minutes: 30, date: '2026-03-05', ...over });
const stored = (over = {}) => ({
  id: 'e_1',
  memberId: 'm_me',
  minutes: 30,
  date: '2026-03-05',
  note: '',
  created: 1000,
  updated: 1000,
  ...over,
});
const diff = over =>
  diffTimeEntries({
    prev: [],
    actorId: 'm_me',
    isAdmin: false,
    today: '2026-03-05',
    stamp: 5000,
    mint: () => 'minted_1',
    requireActor: false,
    ...over,
  });

/* ---------- isTimeDate: the calendar predicate ---------- */

test('isTimeDate accepts real Gregorian days only', () => {
  assert.equal(isTimeDate('2026-01-31'), true);
  assert.equal(isTimeDate('2026-04-31'), false, 'April has 30 days');
  assert.equal(isTimeDate('2026-13-01'), false);
  assert.equal(isTimeDate('2026-00-10'), false);
  assert.equal(isTimeDate('2026-01-00'), false);
  assert.equal(isTimeDate('2026-1-5'), false, 'strict zero-padded shape');
  assert.equal(isTimeDate('20260105'), false);
  assert.equal(isTimeDate('not-a-date'), false);
  assert.equal(isTimeDate(20260105), false);
  assert.equal(isTimeDate(null), false);
  assert.equal(isTimeDate(undefined), false);
});

test('isTimeDate knows the leap-day rule', () => {
  assert.equal(isTimeDate('2028-02-29'), true, 'divisible by 4');
  assert.equal(isTimeDate('2027-02-29'), false);
  assert.equal(isTimeDate('2000-02-29'), true, 'divisible by 400');
  assert.equal(isTimeDate('1900-02-29'), false, 'divisible by 100 but not 400');
});

/* ---------- timeToday: the per-actor tz funnel ---------- */

test('timeToday resolves the actor tz at a fixed instant', () => {
  // 23:30 UTC on 2026-03-05 is already 2026-03-06 in Paris (UTC+1).
  assert.equal(timeToday('Europe/Paris', Date.UTC(2026, 2, 5, 23, 30)), '2026-03-06');
  // 22:30 UTC on 2026-06-10 is already 2026-06-11 in Paris (UTC+2, DST).
  assert.equal(timeToday('Europe/Paris', Date.UTC(2026, 5, 10, 22, 30)), '2026-06-11');
  // ...but still 2026-06-10 in Honolulu (UTC-10 all year).
  assert.equal(timeToday('Pacific/Honolulu', Date.UTC(2026, 5, 10, 22, 30)), '2026-06-10');
  assert.equal(timeToday('', Date.UTC(2026, 2, 5, 12)), '2026-03-05', 'empty tz falls back to Paris');
});

/* ---------- validateTimeFields ---------- */

test('validateTimeFields bounds minutes to whole 1..1440', () => {
  assert.equal(validateTimeFields({ minutes: 1, date: '2026-03-05' }, '2026-03-05'), null);
  assert.equal(validateTimeFields({ minutes: TIME_MAX_MINUTES, date: '2026-03-05' }, '2026-03-05'), null);
  assert.equal(validateTimeFields({ minutes: 0, date: '2026-03-05' }, '2026-03-05'), TIME_ERR.minutes);
  assert.equal(validateTimeFields({ minutes: 1441, date: '2026-03-05' }, '2026-03-05'), TIME_ERR.minutes);
  assert.equal(validateTimeFields({ minutes: 1.5, date: '2026-03-05' }, '2026-03-05'), TIME_ERR.minutes);
  assert.equal(validateTimeFields({ minutes: '90', date: '2026-03-05' }, '2026-03-05'), TIME_ERR.minutes);
  assert.equal(validateTimeFields({ minutes: NaN, date: '2026-03-05' }, '2026-03-05'), TIME_ERR.minutes);
});

test('validateTimeFields refuses junk or future dates', () => {
  assert.equal(validateTimeFields({ minutes: 30, date: '2026-03-05' }, '2026-03-05'), null, 'today itself is fine');
  assert.equal(validateTimeFields({ minutes: 30, date: '2026-03-06' }, '2026-03-05'), TIME_ERR.date, 'tomorrow is future');
  assert.equal(validateTimeFields({ minutes: 30, date: '1900-02-29' }, '2026-03-05'), TIME_ERR.date, 'calendar validity is ageless');
  assert.equal(validateTimeFields({ minutes: 30, date: '2026-02-30' }, '2026-03-05'), TIME_ERR.date);
  assert.equal(validateTimeFields({ minutes: 30, date: 42 }, '2026-03-05'), TIME_ERR.date);
});

test('validateTimeFields bounds the note and defaults it', () => {
  assert.equal(validateTimeFields({ minutes: 30, date: '2026-03-05' }, '2026-03-05'), null, 'missing note is fine');
  assert.equal(validateTimeFields({ minutes: 30, date: '2026-03-05', note: 'x'.repeat(TIME_NOTE_MAX) }, '2026-03-05'), null);
  assert.equal(validateTimeFields({ minutes: 30, date: '2026-03-05', note: 'x'.repeat(TIME_NOTE_MAX + 1) }, '2026-03-05'), TIME_ERR.note);
  assert.equal(validateTimeFields({ minutes: 30, date: '2026-03-05', note: 42 }, '2026-03-05'), TIME_ERR.note);
});

/* ---------- safeTimeId ---------- */

test('safeTimeId keeps bounded opaque tokens and refuses everything else', () => {
  assert.equal(safeTimeId('entry_alpha_1'), 'entry_alpha_1');
  assert.equal(safeTimeId('A'.repeat(64)).length, 64);
  assert.equal(safeTimeId('A'.repeat(65)), null);
  assert.equal(safeTimeId('bad id!!'), null);
  assert.equal(safeTimeId(''), null);
  assert.equal(safeTimeId(42), null);
  assert.equal(safeTimeId(null), null);
});

/* ---------- diffTimeEntries: the ONE diff definition ---------- */

test('absent and wrong-shape incoming fields mean preserve', () => {
  assert.deepEqual(diff({ incoming: undefined }), { kind: 'absent' });
  assert.deepEqual(diff({ incoming: 'junk' }), { kind: 'invalid-shape' });
  assert.deepEqual(diff({ incoming: 42 }), { kind: 'invalid-shape' });
});

test('an addition mints canonical metadata from server inputs', () => {
  const v = diff({ incoming: [row({ id: 'new_1', note: 'deep work' })] });
  assert.equal(v.ok, true);
  assert.equal(v.rows.length, 1);
  assert.deepEqual(v.rows[0], { id: 'new_1', memberId: 'm_me', minutes: 30, date: '2026-03-05', note: 'deep work', created: 5000, updated: 5000 });
  assert.equal(v.changes.length, 1);
  assert.equal(v.changes[0].kind, 'logged');
  assert.deepEqual(v.refusals, []);
});

test('a metadata-only echo of a stored row is a no-op, not churn', () => {
  const v = diff({ prev: [stored()], incoming: [row({ id: 'e_1', note: '', created: 999999, memberId: 'm_attacker' })] });
  assert.equal(v.ok, true);
  assert.equal(v.changes.length, 0, 'authored triple equal — no audit row');
  assert.deepEqual(v.rows[0], stored(), 'stored metadata wins verbatim');
});

test('an own edit keeps the stored author and the created instant', () => {
  const v = diff({ prev: [stored({ minutes: 30 })], incoming: [row({ id: 'e_1', minutes: 45 })] });
  assert.equal(v.ok, true);
  assert.deepEqual(v.rows[0], { ...stored({ minutes: 45 }), updated: 5000 });
  assert.deepEqual(
    v.changes.map(c => [c.kind, c.id, c.minutes]),
    [['edited', 'e_1', 45]],
  );
});

test('a foreign edit is held byte-identical below admin, with a scoped refusal', () => {
  const v = diff({ prev: [stored({ memberId: 'm_other', minutes: 30 })], incoming: [row({ id: 'e_1', minutes: 999 })] });
  assert.equal(v.ok, true, 'never a whole-PUT error');
  assert.deepEqual(v.rows[0], stored({ memberId: 'm_other' }), 'held byte-identical');
  assert.deepEqual(v.changes, []);
  assert.deepEqual(v.refusals, [{ code: TIME_ERR.forbidden, id: 'e_1' }]);
});

test('an admin edit of a foreign row lands without re-attributing it', () => {
  const v = diff({ prev: [stored({ memberId: 'm_other' })], incoming: [row({ id: 'e_1', minutes: 60 })], isAdmin: true });
  assert.equal(v.ok, true);
  assert.equal(v.rows[0].memberId, 'm_other', 'admin correction never re-authors');
  assert.equal(v.changes[0].kind, 'edited');
});

test('ownership is checked BEFORE foreign contents are validated', () => {
  const v = diff({ prev: [stored({ memberId: 'm_other' })], incoming: [{ id: 'e_1', minutes: 99999, date: 'not-a-date' }] });
  assert.equal(v.ok, true, 'held junk is held — no 400 for a row the actor may not touch');
  assert.deepEqual(v.refusals, [{ code: TIME_ERR.forbidden, id: 'e_1' }]);
});

test('own junk contents are a keyed 400, not a hold', () => {
  assert.equal(diff({ incoming: [row({ minutes: 0 })] }).code, TIME_ERR.minutes);
  assert.equal(diff({ incoming: [row({ date: '2027-02-29' })] }).code, TIME_ERR.date);
  assert.equal(diff({ incoming: [row({ note: 'x'.repeat(501) })] }).code, TIME_ERR.note);
  assert.equal(diff({ incoming: ['junk'] }).code, TIME_ERR.invalid);
  assert.equal(diff({ incoming: [null] }).code, TIME_ERR.invalid);
});

test('a repeated stored id is ambiguous, and so is a repeated new id', () => {
  assert.equal(diff({ prev: [stored()], incoming: [row({ id: 'e_1' }), row({ id: 'e_1', minutes: 45 })] }).code, TIME_ERR.invalid);
  assert.equal(diff({ incoming: [row({ id: 'n_1' }), row({ id: 'n_1' })] }).code, TIME_ERR.invalid);
});

test('omitted stored rows are deletion requests with ownership rules', () => {
  const own = diff({ prev: [stored()], incoming: [] });
  assert.equal(own.ok, true);
  assert.deepEqual(own.rows, []);
  assert.deepEqual(
    own.changes.map(c => c.kind),
    ['removed'],
  );
  assert.equal(own.changes[0].minutes, 30, 'a removal audits the STORED minutes');

  const foreign = diff({ prev: [stored({ memberId: 'm_other' })], incoming: [] });
  assert.equal(foreign.ok, true);
  assert.deepEqual(foreign.rows, [stored({ memberId: 'm_other' })], 'held byte-identical');
  assert.deepEqual(foreign.refusals, [{ code: TIME_ERR.forbidden, id: 'e_1' }]);

  const admin = diff({ prev: [stored({ memberId: 'm_other' })], incoming: [], isAdmin: true });
  assert.deepEqual(admin.rows, []);
  assert.deepEqual(
    admin.changes.map(c => c.kind),
    ['removed'],
  );
});

test('mixed own and foreign rows on one node land independently', () => {
  const prev = [stored({ id: 'e_own', memberId: 'm_me' }), stored({ id: 'e_foreign', memberId: 'm_other' })];
  const v = diff({
    prev,
    incoming: [row({ id: 'e_own', minutes: 90 }), row({ id: 'e_foreign', minutes: 5 }), row({ minutes: 15 })],
  });
  assert.equal(v.ok, true);
  const own = v.rows.find(r => r.id === 'e_own');
  const held = v.rows.find(r => r.id === 'e_foreign');
  assert.equal(own.minutes, 90, 'own edit landed');
  assert.equal(held.minutes, 30, 'foreign edit held');
  assert.equal(v.rows.filter(r => r.id === 'minted_1').length, 1, 'own addition landed');
  assert.deepEqual(v.refusals, [{ code: TIME_ERR.forbidden, id: 'e_foreign' }]);
  assert.deepEqual(v.changes.map(c => c.kind).sort(), ['edited', 'logged']);
});

test('holdCode holds every mutation under the caller’s scoped code', () => {
  const v = diff({ prev: [stored()], incoming: [row({ id: 'e_1', minutes: 999 }), row({ minutes: 5 })], holdCode: TIME_ERR.archived });
  assert.equal(v.ok, true);
  assert.deepEqual(v.rows, [stored()], 'stored time rides byte-identical');
  assert.deepEqual(v.changes, [], 'no audit rows from a held node');
  assert.deepEqual(v.refusals, [
    { code: TIME_ERR.archived, id: 'e_1' } /* the held edit */,
    { code: TIME_ERR.archived, id: null } /* the held addition */,
  ]);
});

/* ---------- nodeHasTime / subtreeTimeEntries ---------- */

test('nodeHasTime tolerates junk and reads the whole subtree', () => {
  assert.equal(nodeHasTime({}), false);
  assert.equal(nodeHasTime({ timeEntries: 'junk' }), false);
  assert.equal(nodeHasTime({ timeEntries: [{ junk: true }] }), false, 'id-less junk is not auditable time');
  assert.equal(nodeHasTime({ timeEntries: [{ id: 'e1', minutes: 5 }] }), true);
  assert.equal(nodeHasTime({ subtasks: [{ id: 's1' }] }), false);
  assert.equal(nodeHasTime({ subtasks: [{ id: 's1', timeEntries: [{ id: 'a1', minutes: 5 }] }] }), true);
  assert.equal(nodeHasTime(null), false);
});

test('subtreeTimeEntries carries the subtask coordinate', () => {
  const node = {
    timeEntries: [{ id: 'r1' }],
    subtasks: [{ id: 's1', timeEntries: [{ id: 'a1' }, { junk: true }] }, { id: 's2' }],
  };
  assert.deepEqual(subtreeTimeEntries(node), [
    { subtaskId: null, entry: { id: 'r1' } },
    { subtaskId: 's1', entry: { id: 'a1' } },
  ]);
  assert.deepEqual(subtreeTimeEntries(null), []);
});

/* ---------- healTimeEntriesForRead ---------- */

test('the read heal never fails a read and keeps departed attribution', () => {
  const node = {
    timeEntries: [
      stored({ id: 'ok', memberId: 'm_gone', created: 1, updated: 1 }),
      { junk: true },
      stored({ id: 'bad minutes', minutes: 9999 }),
      stored({ id: 'bad date', date: 'nope' }),
      { ...stored({ id: 'x' }), smuggled: true },
    ],
  };
  healTimeEntriesForRead(node);
  assert.deepEqual(
    node.timeEntries.map(e => e.id),
    ['ok', 'x'],
  );
  assert.equal(node.timeEntries[0].memberId, 'm_gone');
  assert.equal('smuggled' in node.timeEntries[1], false);
});

test('the read heal drops a wrong-shape field entirely', () => {
  const node = { timeEntries: 42 };
  healTimeEntriesForRead(node);
  assert.equal('timeEntries' in node, false);
  const absent = {};
  healTimeEntriesForRead(absent);
  assert.equal('timeEntries' in absent, false, 'missing is left absent, never materialized');
});

/* =====================================================================
   Phase 144 (144-01 T2) — the opt-in APPEND-ONLY mode (D-144-3): the
   MCP log_time singleton. Exactly one authored row with NO id, the same
   add/hold/actor checks and canonicalization, and the stored rows
   preserved verbatim in original order — Pass 2's delete-on-omission
   never applies. Default (replace-mode) callers are unchanged above.
   ===================================================================== */

test('append mode: one no-id singleton is minted and every stored row rides verbatim, in original order', () => {
  const prev = [stored({ id: 'e_own', memberId: 'm_me' }), stored({ id: 'e_foreign', memberId: 'm_other', minutes: 10 })];
  const v = diff({ prev, incoming: [row({ note: 'fresh' })], appendOnly: true, mint: () => 'minted_1' });
  assert.equal(v.ok, true);
  assert.deepEqual(v.refusals, []);
  assert.equal(v.changes.length, 1);
  assert.equal(v.changes[0].kind, 'logged');
  assert.equal(v.changes[0].entry.id, 'minted_1');
  /* Canonical metadata/actor on the minted row only. */
  assert.deepEqual(v.changes[0].entry, { id: 'minted_1', memberId: 'm_me', minutes: 30, date: '2026-03-05', note: 'fresh', created: 5000, updated: 5000 });
  /* Preservation: byte-identical own AND foreign rows, original order, addition last. */
  assert.equal(v.rows.length, 3);
  assert.deepEqual(v.rows[0], prev[0]);
  assert.deepEqual(v.rows[1], prev[1]);
  assert.equal(v.rows[2].id, 'minted_1');
  assert.deepEqual(v.rows[0], { id: 'e_own', memberId: 'm_me', minutes: 30, date: '2026-03-05', note: '', created: 1000, updated: 1000 });
});

test('append mode: an incoming id is refused even when it matches a stored row — no edit path', () => {
  const prev = [stored()];
  const v = diff({ prev, incoming: [row({ id: 'e_1' })], appendOnly: true });
  assert.deepEqual(v, { ok: false, code: TIME_ERR.invalid });
});

test('append mode: more than one row is refused', () => {
  const v = diff({ prev: [], incoming: [row(), row({ minutes: 15 })], appendOnly: true });
  assert.deepEqual(v, { ok: false, code: TIME_ERR.invalid });
});

test('append mode: no actor id holds the append — originals preserved, nothing minted', () => {
  const prev = [stored({ id: 'e_own', memberId: 'm_me' })];
  const v = diff({ prev, incoming: [row()], actorId: null, requireActor: true, appendOnly: true });
  assert.equal(v.ok, true);
  assert.deepEqual(v.changes, []);
  assert.deepEqual(v.refusals, [{ code: TIME_ERR.forbidden, id: null }]);
  assert.deepEqual(v.rows, prev);
});

test('append mode: a held node (holdCode) reports the refusal and never mints', () => {
  const prev = [stored({ id: 'e_own', memberId: 'm_me' })];
  const v = diff({ prev, incoming: [row()], appendOnly: true, holdCode: TIME_ERR.archived, requireActor: false });
  assert.equal(v.ok, true);
  assert.deepEqual(v.changes, []);
  assert.deepEqual(v.refusals, [{ code: TIME_ERR.archived, id: null }]);
  assert.deepEqual(v.rows, prev);
});

test('append mode: field validation still runs — bad minutes refuse keyed', () => {
  const v = diff({ prev: [], incoming: [row({ minutes: 2000 })], appendOnly: true, requireActor: false });
  assert.deepEqual(v, { ok: false, code: TIME_ERR.minutes });
});

test('append mode: an empty prev array is a legitimate fresh append (caller passes the REAL prev)', () => {
  const v = diff({ prev: [], incoming: [row({ note: '' })], appendOnly: true });
  assert.equal(v.ok, true);
  assert.equal(v.changes.length, 1);
  assert.equal(v.rows.length, 1);
  assert.equal(v.rows[0].note, '', 'explicit empty note accepted, like the policy does');
});

test('replace mode is UNCHANGED: omission still means deletion/hold for REST', () => {
  const prev = [stored({ id: 'e_own', memberId: 'm_me' }), stored({ id: 'e_foreign', memberId: 'm_other' })];
  /* admin removes both offered rows' omission → foreign held, own removed */
  const v = diff({ prev, incoming: [row({ id: 'e_own', minutes: 45 })] });
  assert.equal(v.ok, true);
  assert.equal(
    v.changes.some(c => c.kind === 'edited'),
    true,
    'own id edit still works in replace mode',
  );
  assert.equal(
    v.changes.some(c => c.kind === 'removed' && c.id === 'e_own'),
    false,
    'e_own was offered, not omitted',
  );
  assert.equal(
    v.changes.some(c => c.kind === 'removed' && c.id === 'e_foreign'),
    false,
    'foreign omission is HELD below admin, not removed',
  );
  assert.deepEqual(v.refusals, [{ code: TIME_ERR.forbidden, id: 'e_foreign' }]);
});
