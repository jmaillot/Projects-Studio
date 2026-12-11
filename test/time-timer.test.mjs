/* =====================================================================
   Phase 172 (172-01, TIMER-01/TIMER-02/TIMER-04) — the start/stop timer
   server contract, over real HTTP.

   Timer state is SQL-only (the time_timers table — SC3, T-172-04): the
   suite introspects rows directly through withDb, the same direct-table
   discipline the doc suites use for workspaces.doc. A stop writes exactly
   ONE ordinary canonical time entry through the Phase 143 time-entry
   machinery (never updateDoc) and answers with the ack contract
   ({ revision, updatedAt, timeChanges }) verbatim. The start path is
   arbitrated by the partial unique index time_timers_one_open — the
   unique-violation catch returns the running timer, never read-then-insert
   (SC1, T-172-02). The dual-engine DDL contract is pinned source-shaped
   here (live pg is unavailable — test/db-adapter.test.mjs precedent) on
   top of the mirror-sync test that file already runs.
   ===================================================================== */
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { ADMIN, login, startServer, withDb } from './helpers/server.mjs';
import { localParts } from '../tz.js';

let server;
let owner;
let ownerMid;
let ownerId;
let wsId;

const timerPost = body => owner.post('/api/workspaces/acme/timer', body);
const openRows = () => withDb(server.dbPath, db => db.prepare('select * from time_timers where status = ?').all('open'));
const allRows = () => withDb(server.dbPath, db => db.prepare('select * from time_timers').all());
const resetTimers = () => withDb(server.dbPath, db => db.prepare('delete from time_timers').run());
const storedDoc = () => JSON.parse(withDb(server.dbPath, db => db.prepare('select doc from workspaces where id = ?').get(wsId)).doc);
const taskEntries = id => (storedDoc().data.tasks || []).find(t => t?.id === id)?.timeEntries;
/* The actor tz the server resolves for the owner member row — the tests
   compute day expectations through the SAME localParts funnel the policy
   owns (the member row's tz; absent → Europe/Paris on both sides). */
const memberTzOf = () => (storedDoc().data.members || []).find(m => m?.id === ownerMid)?.tz;

before(async () => {
  server = await startServer();
  owner = (await login(server.base, ADMIN.email, ADMIN.password)).client;
  ownerMid = (await owner.get('/api/workspaces/acme/members')).data.members.find(m => m.email === ADMIN.email).memberId;
  ownerId = withDb(server.dbPath, db => db.prepare('select id from users where email = ?').get(ADMIN.email)).id;
  wsId = withDb(server.dbPath, db => db.prepare('select id from workspaces where slug = ?').get('acme')).id;
  // Shape the workspace: one public project, three timer target tasks.
  const live = (await owner.get('/api/workspaces/acme')).data;
  const doc = structuredClone(live.doc);
  doc.data.projects = [{ id: 'p_timer', key: 'T', name: 'Timer', private: false, members: [ownerMid], lead: ownerMid, teams: [], allowInviteGuests: false }];
  doc.data.projOrder = ['p_timer'];
  doc.data.tasks = [
    { id: 't_timer_a', project: 'p_timer', title: 'Timer task A', status: 'todo', labels: [], subtasks: [] },
    { id: 't_timer_b', project: 'p_timer', title: 'Timer task B', status: 'todo', labels: [], subtasks: [] },
    { id: 't_timer_c', project: 'p_timer', title: 'Timer task C', status: 'todo', labels: [], subtasks: [] },
  ];
  assert.equal((await owner.put('/api/workspaces/acme', { revision: live.revision, doc })).status, 200);
});

after(async () => {
  await server?.stop();
});

test('(a) a member starts a timer — 200 with the timer payload and exactly one open row', async () => {
  resetTimers();
  const res = await timerPost({ action: 'start', taskId: 't_timer_a' });
  assert.equal(res.status, 200, `start should succeed: ${JSON.stringify(res.data)}`);
  assert.equal(res.data.timer.status, 'open');
  assert.equal(res.data.timer.taskId, 't_timer_a');
  assert.ok(Number.isFinite(res.data.timer.startedAt), 'started_at is the server-stamped epoch ms (D-01: elapsed derives from it)');
  assert.ok(/^[A-Za-z0-9_-]{1,64}$/.test(res.data.timer.id), 'the timer id is a safe token');
  const rows = openRows();
  assert.equal(rows.length, 1, 'exactly one open row for (workspace, user)');
  assert.equal(rows[0].task_id, 't_timer_a');
  assert.equal(rows[0].user_id, ownerId);
  assert.equal(rows[0].workspace_id, wsId);
  assert.equal(rows[0].status, 'open');
});

test('(b) stop writes exactly ONE ordinary empty-note entry dated at the start day — zero open rows after', async () => {
  resetTimers();
  const startedAt = (await timerPost({ action: 'start', taskId: 't_timer_a' })).data.timer.startedAt;
  const beforeDoc = storedDoc().data.tasks.find(t => t.id === 't_timer_a').timeEntries;
  const res = await timerPost({ action: 'stop' });
  assert.equal(res.status, 200, `stop should succeed: ${JSON.stringify(res.data)}`);

  /* Phase 143 ack contract verbatim (SC3 server half): the SPA's
     adoptRevision consumes revision/updatedAt so the next PUT cannot 409. */
  assert.ok(Number.isInteger(res.data.revision), 'the ack carries the bumped revision');
  assert.ok(Number.isFinite(res.data.updatedAt), 'the ack carries the write stamp');
  assert.ok(Array.isArray(res.data.timeChanges) && res.data.timeChanges.length === 1, 'one scoped-ack change');
  assert.equal(res.data.timeChanges[0].task, 't_timer_a');
  assert.equal(res.data.timeChanges[0].subtask, null);
  assert.ok(res.data.timeChanges[0].entry, 'the ack carries the entry');
  assert.ok(res.data.timeChanges[0].activity, 'the ack carries the server-generated audit row');
  assert.equal(res.data.timer.status, 'stopped');
  assert.equal(res.data.timer.taskId, 't_timer_a');
  assert.ok(res.data.timer.minutes >= 1, 'minutes floor at 1 (SC2)');

  assert.equal(openRows().length, 0, 'zero open rows after the stop');
  const entries = taskEntries('t_timer_a');
  assert.equal(entries?.length, 1, 'exactly ONE new entry');
  const entry = entries[0];
  assert.equal(entry.note, '', 'D-03: the stop-written note is empty');
  assert.equal(entry.memberId, ownerMid, 'the entry is attributed to the actor');
  assert.ok(entry.minutes >= 1, 'minutes ≥ 1');
  assert.equal(entry.date, localParts(memberTzOf(), new Date(startedAt)).date, 'the entry date is the calendar day of started_at in the actor tz');
  assert.ok(Number.isFinite(entry.created) && Number.isFinite(entry.updated), 'created/updated are server-stamped');
  assert.deepEqual(Object.keys(entry).sort(), ['created', 'date', 'id', 'memberId', 'minutes', 'note', 'updated'], 'the canonical row shape');
  assert.equal(beforeDoc?.length ?? 0, 0, 'the doc carried no entries before the stop');
  /* The D-12/D-13 audit row: one server-generated activity, newest-first. */
  const act = storedDoc().data.activity[0];
  assert.equal(act.verb, 'loggedTimeOn');
  assert.equal(act.task, 't_timer_a');
  assert.equal(act.project, 'p_timer');
  assert.equal(act.by, ownerMid);
  assert.equal(act.extra.kind, 'timeSet');
  assert.equal(act.extra.minutes, entry.minutes);
});
