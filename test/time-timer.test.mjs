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
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { after, before, test } from 'node:test';
import { ADMIN, inviteToken, login, signup, startServer, withDb } from './helpers/server.mjs';
import { localParts } from '../tz.js';

let server;
let owner;
let ownerMid;
let ownerId;
let wsId;
let member; // the second workspace member (the cross-user isolation case)
let memberMid; // Phase 189 D-04: the member's member id — named by the LOW-09 tier fixtures

const timerPost = body => owner.post('/api/workspaces/acme/timer', body);
const timerGet = (cl = owner) => cl.get('/api/workspaces/acme/timer');
const openRows = () => withDb(server.dbPath, db => db.prepare('select * from time_timers where status = ?').all('open'));
const allRows = () => withDb(server.dbPath, db => db.prepare('select * from time_timers').all());
const resetTimers = () =>
  withDb(server.dbPath, db => {
    db.prepare('delete from time_timers').run();
    /* Tests start/stop repeatedly on the same seeded tasks — clear the
       doc-side artifacts the previous test's stop wrote (entries + the
       audit activity), without touching the revision chain. */
    const row = db.prepare('select id, doc from workspaces where id = ?').get(wsId);
    const doc = JSON.parse(row.doc);
    for (const t of doc.data.tasks || []) delete t.timeEntries;
    doc.data.activity = [];
    db.prepare('update workspaces set doc = ? where id = ?').run(JSON.stringify(doc), row.id);
  });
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

  /* 172-04: a second member-role membership — the timer-state read's
     cross-user isolation case (s) needs two independent (workspace, user)
     timer scopes in the SAME workspace. Phase 189 D-04: the member must
     exist BEFORE the doc-shaping PUT, so the LOW-09 tier fixtures below can
     name memberMid in project members/perms. */
  const [invM] = (await owner.post('/api/workspaces/acme/invites', { emails: ['member@test.local'], role: 'member' })).data.invites;
  member = (await signup(server.base, { name: 'Member', email: 'member@test.local', password: 'password-1234' })).client;
  assert.ok([200, 201].includes((await member.post(`/api/invites/${inviteToken(invM.url)}/accept`)).status));
  memberMid = (await owner.get('/api/workspaces/acme/members')).data.members.find(m => m.email === 'member@test.local').memberId;

  // Shape the workspace: two public timer projects, the LOW-09 gate
  // fixtures, and the timer target tasks.
  const live = (await owner.get('/api/workspaces/acme')).data;
  const doc = structuredClone(live.doc);
  doc.data.projects = [
    /* Phase 189 D-04: memberMid rides p_timer/p_live's members so the
       pre-existing suite keeps the default access-list 'Can edit' tier it
       assumed pre-gate (a member on the access list defaults to 'Can edit'). */
    { id: 'p_timer', key: 'T', name: 'Timer', private: false, members: [ownerMid, memberMid], lead: ownerMid, teams: [], allowInviteGuests: false },
    /* 172-09: a second LIVE project — the switch-close target when p_timer is archived mid-run. */
    { id: 'p_live', key: 'L', name: 'Live', private: false, members: [ownerMid, memberMid], lead: ownerMid, teams: [], allowInviteGuests: false },
    /* LOW-09 D-04: a private project hidden from the member (owner-only access list). */
    { id: 'p_hidden', key: 'H', name: 'Hidden', private: true, members: [ownerMid], lead: ownerMid, teams: [], allowInviteGuests: false },
    /* LOW-09 D-04: a visible public project where the member holds only the explicit 'Can view' tier — see ≠ write. */
    {
      id: 'p_view',
      key: 'V',
      name: 'View',
      private: false,
      members: [],
      lead: ownerMid,
      perms: { [memberMid]: 'Can view' },
      teams: [],
      allowInviteGuests: false,
    },
    /* LOW-09 D-04: a visible public project where the member sits on the access list — the 'Can edit' control. */
    { id: 'p_edit', key: 'E', name: 'Edit', private: false, members: [memberMid], lead: ownerMid, teams: [], allowInviteGuests: false },
  ];
  doc.data.projOrder = ['p_timer', 'p_live', 'p_hidden', 'p_view', 'p_edit'];
  doc.data.tasks = [
    { id: 't_timer_a', project: 'p_timer', title: 'Timer task A', status: 'todo', labels: [], subtasks: [] },
    { id: 't_timer_b', project: 'p_timer', title: 'Timer task B', status: 'todo', labels: [], subtasks: [] },
    { id: 't_timer_c', project: 'p_timer', title: 'Timer task C', status: 'todo', labels: [], subtasks: [] },
    { id: 't_timer_live', project: 'p_live', title: 'Live task', status: 'todo', labels: [], subtasks: [] },
    { id: 't_hidden', project: 'p_hidden', title: 'Hidden task', status: 'todo', labels: [], subtasks: [] },
    { id: 't_view', project: 'p_view', title: 'View-tier task', status: 'todo', labels: [], subtasks: [] },
    { id: 't_edit', project: 'p_edit', title: 'Edit-tier task', status: 'todo', labels: [], subtasks: [] },
    /* LOW-09 D-04 fail-closed case: the stored project id resolves to nothing. */
    { id: 't_orphan', project: 'p_missing', title: 'Orphan-project task', status: 'todo', labels: [], subtasks: [] },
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

/* ---- 172-01 Task 2 — rounding, cap refusal, switch, concurrency ---- */

const entriesOf = id => taskEntries(id) || [];
const backdateOpenTimer = ms => withDb(server.dbPath, db => db.prepare('update time_timers set started_at = ? where status = ?').run(Date.now() - ms, 'open'));
/* 172-09: direct-doc archive toggle — the doc-PUT funnel's own archived rules
   would refuse a PUT that archives below admin through the API for edits, and
   the timer tests need the archived state WITHOUT an entry-shaped write, so
   the ws doc is rewritten in place. flag=false DELETES the key so a restored
   project is byte-identical to today's never-archived shape. */
const setProjectArchived = (pid, flag) =>
  withDb(server.dbPath, db => {
    const row = db.prepare('select id, doc from workspaces where id = ?').get(wsId);
    const doc = JSON.parse(row.doc);
    const p = (doc.data.projects || []).find(pp => pp?.id === pid);
    if (!p) throw new Error(`project ${pid} not found`);
    if (flag) p.archived = true;
    else delete p.archived;
    db.prepare('update workspaces set doc = ? where id = ?').run(JSON.stringify(doc), row.id);
  });
/* Phase 189 D-05: direct-doc project patch — the same in-place rewrite
   discipline as setProjectArchived, for the mid-run visibility/tier
   downgrades the gate cells need (a doc-PUT through the API would either
   refuse the shape or ride its own permission funnel). A patch entry whose
   value is undefined DELETES the key, so a restored project is
   byte-identical to its pre-downgrade shape (the setProjectArchived
   flag=false rule). Used by the `low09 stop gate:` / `low09 switch-away
   gate:` cells. */
const setProjectFields = (pid, patch) =>
  withDb(server.dbPath, db => {
    const row = db.prepare('select id, doc from workspaces where id = ?').get(wsId);
    const doc = JSON.parse(row.doc);
    const p = (doc.data.projects || []).find(pp => pp?.id === pid);
    if (!p) throw new Error(`project ${pid} not found`);
    for (const [k, v] of Object.entries(patch)) {
      if (v === undefined) delete p[k];
      else p[k] = v;
    }
    db.prepare('update workspaces set doc = ? where id = ?').run(JSON.stringify(doc), row.id);
  });
const memberTimerPost = body => member.post('/api/workspaces/acme/timer', body);

test('(c) minutes = max(1, round(span/60000)) — 90s rounds to 2, a sub-minute stop floors at 1', async () => {
  resetTimers();
  await timerPost({ action: 'start', taskId: 't_timer_a' });
  backdateOpenTimer(90_000); /* 1.5 min — rounds to 2 */
  let res = await timerPost({ action: 'stop' });
  assert.equal(res.status, 200);
  assert.equal(res.data.timer.minutes, 2, '90s → round(1.5) → 2min');
  assert.equal(entriesOf('t_timer_a').length, 1);
  assert.equal(entriesOf('t_timer_a')[0].minutes, 2);

  await timerPost({ action: 'start', taskId: 't_timer_b' });
  res = await timerPost({ action: 'stop' }); /* ~instant span */
  assert.equal(res.status, 200);
  assert.equal(res.data.timer.minutes, 1, 'sub-minute spans floor at 1 (SC2)');
  assert.equal(entriesOf('t_timer_b')[0].minutes, 1);
});

test('(d) a stop past the 24h cap refuses with timerOverCap — the row is preserved open, no entry', async () => {
  resetTimers();
  await timerPost({ action: 'start', taskId: 't_timer_a' });
  backdateOpenTimer(1500 * 60_000); /* 25h */
  const res = await timerPost({ action: 'stop' });
  assert.equal(res.status, 400, 'never a silent truncation (SC2)');
  assert.equal(res.data.code, 'timerOverCap');
  assert.ok(res.data.minutes > 1440, 'the refusal carries the actual span');
  assert.deepEqual(res.data.decision, ['keep', 'discard'], 'the explicit decision surface');
  assert.equal(res.data.timer.status, 'open', 'the row stands exactly as it was');
  assert.equal(res.data.timer.taskId, 't_timer_a');
  assert.equal(openRows().length, 1, 'the row is preserved for the decision');
  assert.equal(entriesOf('t_timer_a').length, 0, 'no entry written on refusal');
  assert.equal(res.data.revision, undefined, 'no doc mutation rode the refusal');
});

test('(e) over-cap decision keep — logs the capped 1440min entry the refusal offered', async () => {
  resetTimers();
  await timerPost({ action: 'start', taskId: 't_timer_a' });
  backdateOpenTimer(1500 * 60_000);
  const startedAt = openRows()[0].started_at;
  assert.equal((await timerPost({ action: 'stop' })).status, 400);
  const res = await timerPost({ action: 'stop', decision: 'keep' });
  assert.equal(res.status, 200, `keep should succeed: ${JSON.stringify(res.data)}`);
  assert.equal(res.data.timer.status, 'stopped');
  assert.equal(res.data.timer.minutes, 1440, 'explicit cap — the full span would be silently dropped by healTimeEntriesForRead');
  assert.equal(entriesOf('t_timer_a').length, 1);
  const entry = entriesOf('t_timer_a')[0];
  assert.equal(entry.minutes, 1440);
  assert.equal(entry.date, localParts(memberTzOf(), new Date(startedAt)).date, 'still attributed to the started_at calendar day');
  assert.equal(entry.note, '');
  assert.equal(openRows().length, 0);
  assert.ok(Number.isInteger(res.data.revision) && res.data.timeChanges?.length === 1, 'the ack contract rides the keep');
});

test('(f) over-cap decision discard — the row is abandoned with NO entry and NO doc write', async () => {
  resetTimers();
  await timerPost({ action: 'start', taskId: 't_timer_a' });
  backdateOpenTimer(1500 * 60_000);
  assert.equal((await timerPost({ action: 'stop' })).status, 400);
  const res = await timerPost({ action: 'stop', decision: 'discard' });
  assert.equal(res.status, 200);
  assert.equal(res.data.timer.status, 'abandoned', 'D-04 semantics: discard abandons');
  assert.equal(allRows().find(r => r.id === res.data.timer.id).status, 'abandoned');
  assert.equal(entriesOf('t_timer_a').length, 0, 'no entry — lost time over a silently wrong 24h');
  assert.equal(res.data.revision, undefined, 'discard never touches the doc');
  assert.equal(openRows().length, 0);
});

test('(g) starting another task while one runs is the D-02 switch — A stopped with its entry, B running, one tx', async () => {
  resetTimers();
  await timerPost({ action: 'start', taskId: 't_timer_a' });
  const startedAtA = openRows()[0].started_at;
  backdateOpenTimer(5 * 60_000);
  const res = await timerPost({ action: 'start', taskId: 't_timer_b' });
  assert.equal(res.status, 200, `switch should succeed: ${JSON.stringify(res.data)}`);
  assert.equal(res.data.timer.taskId, 't_timer_b', 'B is running');
  assert.equal(res.data.timer.status, 'open');
  assert.equal(res.data.timeChanges?.length, 1, "the ack carries A's entry (the same contract a stop answers with)");
  assert.equal(res.data.timeChanges[0].task, 't_timer_a');
  assert.equal(res.data.timeChanges[0].entry.minutes, 5);
  assert.equal(res.data.timeChanges[0].entry.date, localParts(memberTzOf(), new Date(startedAtA)).date, "A's entry dates A's start day, not the switch day");
  const rows = allRows();
  assert.equal(rows.length, 2);
  assert.equal(openRows().length, 1);
  assert.equal(rows.find(r => r.status === 'stopped').task_id, 't_timer_a');
  assert.equal(rows.find(r => r.status === 'open').task_id, 't_timer_b');
  assert.equal(entriesOf('t_timer_a').length, 1, 'A kept its time');
  assert.equal(entriesOf('t_timer_b').length, 0, 'B just started');
  assert.equal(storedDoc().data.activity[0].task, 't_timer_a', "the audit row rides A's entry");
});

test('(h) switching away from an over-cap timer refuses — no silent truncation, A stays open', async () => {
  resetTimers();
  await timerPost({ action: 'start', taskId: 't_timer_a' });
  backdateOpenTimer(1500 * 60_000);
  const res = await timerPost({ action: 'start', taskId: 't_timer_b' });
  assert.equal(res.status, 400);
  assert.equal(res.data.code, 'timerOverCap', 'the client resolves keep/discard before the switch');
  assert.equal(openRows().length, 1);
  assert.equal(openRows()[0].task_id, 't_timer_a', 'A stands exactly as it was');
  assert.equal(entriesOf('t_timer_a').length, 0);
  assert.equal(
    allRows().find(r => r.task_id === 't_timer_b'),
    undefined,
    'B never started',
  );
});

test('(i) a start on the already-running task is idempotent — same timer, no second row, no doc write', async () => {
  resetTimers();
  const first = await timerPost({ action: 'start', taskId: 't_timer_a' });
  const revBefore = (await owner.get('/api/workspaces/acme')).data.revision;
  const second = await timerPost({ action: 'start', taskId: 't_timer_a' });
  assert.equal(second.status, 200);
  assert.equal(second.data.timer.id, first.data.timer.id, 'the running timer wins (SC1)');
  assert.equal(second.data.timer.taskId, 't_timer_a');
  assert.equal(second.data.revision, undefined, 'idempotent start never mutates the doc');
  assert.equal(openRows().length, 1);
  assert.equal((await owner.get('/api/workspaces/acme')).data.revision, revBefore);
  assert.equal(entriesOf('t_timer_a').length, 0);
});

test('(j) concurrent starts on different tasks serialize — one winner, one stopped-with-entry, never two open rows', async () => {
  resetTimers();
  const [ra, rb] = await Promise.all([timerPost({ action: 'start', taskId: 't_timer_a' }), timerPost({ action: 'start', taskId: 't_timer_b' })]);
  assert.equal(ra.status, 200);
  assert.equal(rb.status, 200);
  assert.equal(ra.data.timer.status, 'open');
  assert.equal(rb.data.timer.status, 'open');
  const rows = allRows();
  assert.equal(rows.length, 2, 'one row per start — no duplicates');
  assert.equal(openRows().length, 1, 'the partial index holds: exactly one open (SC1)');
  const stopped = rows.find(r => r.status === 'stopped');
  const running = rows.find(r => r.status === 'open');
  assert.ok(stopped && running, 'the loser was stopped by the switch');
  assert.equal(entriesOf(stopped.task_id).length, 1, 'the loser kept its time through the switch');
  assert.ok(entriesOf(stopped.task_id)[0].minutes >= 1);
  assert.equal(entriesOf(running.task_id).length, 0, 'the winner just started');
  /* The switch-shaped response is the one carrying the ack; both answers
     report their own running timer at their moment. */
  const ackRes = [ra, rb].find(r => r.data.timeChanges);
  assert.ok(ackRes, 'the losing start answers with the switch ack');
  assert.equal(ackRes.data.timeChanges[0].task, stopped.task_id);
  assert.equal(ackRes.data.timer.taskId, running.task_id);
});

test('(k) a doc PUT while a timer runs never touches timer state — the row survives verbatim and the stop still lands', async () => {
  resetTimers();
  await timerPost({ action: 'start', taskId: 't_timer_a' });
  const row = openRows()[0];
  const live = (await owner.get('/api/workspaces/acme')).data;
  const doc = structuredClone(live.doc);
  doc.data.tasks.find(t => t.id === 't_timer_a').title = 'Renamed while running';
  doc.data.tasks.push({ id: 't_timer_d', project: 'p_timer', title: 'Added while running', status: 'todo', labels: [], subtasks: [] });
  const put = await owner.put('/api/workspaces/acme', { revision: live.revision, doc });
  assert.equal(put.status, 200);
  assert.equal(put.data.timer, undefined, 'the PUT funnel is timer-blind (SC3/T-172-04)');
  const afterPut = openRows()[0];
  assert.deepEqual(
    { id: afterPut.id, task_id: afterPut.task_id, started_at: afterPut.started_at, status: afterPut.status },
    { id: row.id, task_id: row.task_id, started_at: row.started_at, status: 'open' },
    'the PUT left the open row byte-identical',
  );
  const revAfterPut = (await owner.get('/api/workspaces/acme')).data.revision;
  const stop = await timerPost({ action: 'stop' });
  assert.equal(stop.status, 200);
  assert.equal(stop.data.timer.minutes >= 1, true);
  assert.equal(stop.data.revision, revAfterPut + 1, 'the stop ack resumes the revision chain the PUT bumped');
  assert.equal(entriesOf('t_timer_a').length, 1, 'the entry lands on the renamed task');
});

test('(l) dual-engine parity pins — the partial index and the pg race net exist in source', async () => {
  const serverSrc = fs.readFileSync(new URL('../server.js', import.meta.url), 'utf8');
  const adapterSrc = fs.readFileSync(new URL('../db-adapter.mjs', import.meta.url), 'utf8');
  const clause = "create unique index if not exists time_timers_one_open on time_timers(workspace_id, user_id) where status = 'open'";
  const norm = s => s.replace(/\s+/g, ' ');
  assert.ok(norm(serverSrc).includes(clause), 'server.js SCHEMA carries the partial index (SC1 arbiter)');
  assert.ok(norm(adapterSrc).includes(clause), 'the pg mirror carries it verbatim — pgSchemaVariant passes the no-collate clause through');
  assert.ok(serverSrc.includes('isUniqueViolation(err)'), 'start catches the unique violation — the pg race net (never read-then-insert)');
  const variantSrc = adapterSrc.slice(adapterSrc.indexOf('function pgSchemaVariant'));
  assert.ok(!variantSrc.includes('time_timers'), 'pgSchemaVariant needs no time_timers special-case — started_at is a registered PG_EPOCH_COLUMN');
});

/* ---- 172-01 Task 3 — the boot abandonment sweep (D-04) ---- */

/* Boot an isolated server on its own dataDir, shape the timer workspace,
   start one timer, and stop — the caller then tampers with the SQLite file
   (backdate or not) and reboots to observe the sweep. */
async function bootWithRunningTimer(dir) {
  const boot = await startServer({ dataDir: dir });
  const client = (await login(boot.base, ADMIN.email, ADMIN.password)).client;
  const mid = (await client.get('/api/workspaces/acme/members')).data.members.find(m => m.email === ADMIN.email).memberId;
  const live = (await client.get('/api/workspaces/acme')).data;
  const doc = structuredClone(live.doc);
  doc.data.projects = [{ id: 'p_timer', key: 'T', name: 'Timer', private: false, members: [mid], lead: mid, teams: [], allowInviteGuests: false }];
  doc.data.tasks = [{ id: 't_timer_a', project: 'p_timer', title: 'A', status: 'todo', labels: [], subtasks: [] }];
  assert.equal((await client.put('/api/workspaces/acme', { revision: live.revision, doc })).status, 200);
  const start = await client.post('/api/workspaces/acme/timer', { action: 'start', taskId: 't_timer_a' });
  assert.equal(start.status, 200);
  const row = withDb(boot.dbPath, db => db.prepare('select * from time_timers where status = ?').get('open'));
  await boot.stop();
  return { row };
}

test('(m) boot sweep: an open timer past the 24h cap is abandoned with NO entry written (D-04)', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'timer-sweep-stale-'));
  try {
    const { row } = await bootWithRunningTimer(dir);
    withDb(dir + '/projects.db', db => db.prepare('update time_timers set started_at = ? where id = ?').run(Date.now() - 1500 * 60_000, row.id));
    const reboot = await startServer({ dataDir: dir });
    try {
      const after = withDb(reboot.dbPath, db => db.prepare('select * from time_timers where id = ?').get(row.id));
      assert.equal(after.status, 'abandoned', 'the boot sweep discards the stale open timer');
      assert.equal(after.task_id, row.task_id);
      const doc = JSON.parse(withDb(reboot.dbPath, db => db.prepare('select doc from workspaces where slug = ?').get('acme')).doc);
      assert.equal(
        (doc.data.tasks.find(t => t.id === row.task_id)?.timeEntries || []).length,
        0,
        'lost time is preferred over a silently wrong 24h entry — the sweep never writes',
      );
      assert.equal((doc.data.activity || []).length, 0, 'no audit row either — nothing was logged');
    } finally {
      await reboot.stop();
    }
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('(n) boot sweep: a fresh open timer survives the reboot untouched and still stops cleanly', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'timer-sweep-fresh-'));
  try {
    const { row } = await bootWithRunningTimer(dir);
    const reboot = await startServer({ dataDir: dir });
    try {
      const after = withDb(reboot.dbPath, db => db.prepare('select * from time_timers where id = ?').get(row.id));
      assert.equal(after.status, 'open', 'the fresh timer is untouched by the sweep');
      assert.equal(after.started_at, row.started_at, 'started_at verbatim — elapsed keeps deriving from it');
      /* And the rebooted timer is fully functional: the stop lands with the
         normal entry + ack contract. */
      const client = (await login(reboot.base, ADMIN.email, ADMIN.password)).client;
      const stop = await client.post('/api/workspaces/acme/timer', { action: 'stop' });
      assert.equal(stop.status, 200);
      assert.equal(stop.data.timer.status, 'stopped');
      assert.equal(stop.data.timeChanges?.length, 1);
      assert.equal(withDb(reboot.dbPath, db => db.prepare('select count(*) n from time_timers where status = ?').get('open')).n, 0);
    } finally {
      await reboot.stop();
    }
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

/* ---- 172-04 Task 1 — the timer-state read (GET /api/workspaces/:slug/timer) ---- */

test('(p) an authenticated GET with no timer rows answers { running: null, abandoned: [] }', async () => {
  resetTimers();
  const res = await timerGet();
  assert.equal(res.status, 200, `the GET should succeed: ${JSON.stringify(res.data)}`);
  assert.deepEqual(res.data, { running: null, abandoned: [] }, 'the empty-state payload');
});

test('(q) the read carries the open row while running and null after a stop — startedAt verbatim, no rounding', async () => {
  resetTimers();
  const start = await timerPost({ action: 'start', taskId: 't_timer_a' });
  const res = await timerGet();
  assert.equal(res.status, 200);
  assert.equal(res.data.running.taskId, 't_timer_a');
  assert.equal(res.data.running.status, 'open');
  assert.equal(res.data.running.startedAt, start.data.timer.startedAt, 'startedAt verbatim — the same D-01 epoch ms');
  assert.ok(/^[A-Za-z0-9_-]{1,64}$/.test(res.data.running.id), 'the timer id rides through timerPayload');
  assert.deepEqual(
    Object.keys(res.data.running).sort(),
    ['id', 'startedAt', 'status', 'taskId'],
    'ids + taskId + startedAt + status only — no email, no member PII',
  );
  assert.deepEqual(res.data.abandoned, [], 'nothing discarded yet');

  const stop = await timerPost({ action: 'stop' });
  assert.equal(stop.status, 200);
  const afterStop = await timerGet();
  assert.equal(afterStop.data.running, null, 'the stopped timer is no longer running');
  assert.deepEqual(afterStop.data.abandoned, [], 'a normal stop is not an abandonment');
  assert.equal(entriesOf('t_timer_a').length, 1, 'the entry exists server-side (the read is a pure read — it deleted nothing)');
});

test('(r) a boot-swept abandonment is client-visible: the rebooted GET reports the swept taskId in abandoned', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'timer-state-swept-'));
  try {
    const { row } = await bootWithRunningTimer(dir);
    withDb(dir + '/projects.db', db => db.prepare('update time_timers set started_at = ? where id = ?').run(Date.now() - 1500 * 60_000, row.id));
    const reboot = await startServer({ dataDir: dir });
    try {
      const client = (await login(reboot.base, ADMIN.email, ADMIN.password)).client;
      const res = await client.get('/api/workspaces/acme/timer');
      assert.equal(res.status, 200);
      assert.equal(res.data.running, null, 'the swept timer is no longer running');
      assert.deepEqual(res.data.abandoned, [row.task_id], 'the sweep flip surfaces through the read — the WR-03 gap closure proof');
      /* TIMER-03 boundary one step inside: a 1439-min open timer still reports open at the GET. */
      withDb(dir + '/projects.db', db => db.prepare('delete from time_timers').run()); // clear the swept row — the sub-case starts from empty
      const fresh = await bootWithRunningTimer(dir);
      withDb(dir + '/projects.db', db => db.prepare('update time_timers set started_at = ? where id = ?').run(Date.now() - 1439 * 60_000, fresh.row.id));
      const reboot2 = await startServer({ dataDir: dir });
      try {
        const client2 = (await login(reboot2.base, ADMIN.email, ADMIN.password)).client;
        const res2 = await client2.get('/api/workspaces/acme/timer');
        assert.equal(res2.data.running.taskId, row.task_id, '1439 min < the 1440 cap — still running');
        assert.deepEqual(res2.data.abandoned, [], 'the sweep cap is >-than, not >= — 1439 is untouched');
      } finally {
        await reboot2.stop();
      }
    } finally {
      await reboot.stop();
    }
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('(s) the read is scoped to (workspace, user) — a second member never sees the first member\u2019s rows', async () => {
  resetTimers();
  /* The member runs a timer; the owner has none. */
  const start = await member.post('/api/workspaces/acme/timer', { action: 'start', taskId: 't_timer_a' });
  assert.equal(start.status, 200, `the member start should succeed: ${JSON.stringify(start.data)}`);
  let ownerView = await timerGet();
  assert.equal(ownerView.data.running, null, 'the owner does not see the member\u2019s running timer');
  assert.deepEqual(ownerView.data.abandoned, []);
  let memberView = await timerGet(member);
  assert.equal(memberView.data.running.taskId, 't_timer_a', 'the member sees their own running timer');

  /* The member over-cap-discards their timer; the flag stays in THEIR scope only. */
  backdateOpenTimer(1500 * 60_000);
  assert.equal((await member.post('/api/workspaces/acme/timer', { action: 'stop' })).status, 400);
  const discard = await member.post('/api/workspaces/acme/timer', { action: 'stop', decision: 'discard' });
  assert.equal(discard.status, 200);
  ownerView = await timerGet();
  memberView = await timerGet(member);
  assert.deepEqual(ownerView.data.abandoned, [], 'the owner\u2019s abandoned list never names the member\u2019s discarded task');
  assert.deepEqual(memberView.data.abandoned, ['t_timer_a'], 'the member\u2019s own abandoned list carries it');
  assert.equal(memberView.data.running, null);
});

/* ---- 172-04 Task 2 — over-cap switch decision, sub-cap discard guard, retirement ---- */

test('(t) an over-cap SWITCH carries the keep/discard refusal like a stop — keep caps A\u2019s entry, discard abandons A', async () => {
  /* The refusal: bare over-cap switch answers timerOverCap + decision + the A payload. */
  resetTimers();
  await timerPost({ action: 'start', taskId: 't_timer_a' });
  const rowA = openRows()[0];
  backdateOpenTimer(1500 * 60_000);
  const refused = await timerPost({ action: 'start', taskId: 't_timer_b' });
  assert.equal(refused.status, 400, 'the over-cap switch refuses like the over-cap stop (CR-01)');
  assert.equal(refused.data.code, 'timerOverCap');
  assert.deepEqual(refused.data.decision, ['keep', 'discard']);
  assert.equal(refused.data.timer.id, rowA.id, 'the refusal carries the running A timer payload');
  assert.equal(openRows().length, 1, 'A stands exactly as it was');
  assert.equal(
    allRows().find(r => r.task_id === 't_timer_b'),
    undefined,
    'B never started on refusal',
  );

  /* keep: A closes through the capped stop path, B starts — one tx. */
  const keep = await timerPost({ action: 'start', taskId: 't_timer_b', decision: 'keep' });
  assert.equal(keep.status, 200, `over-cap switch keep should succeed: ${JSON.stringify(keep.data)}`);
  assert.equal(keep.data.timer.taskId, 't_timer_b');
  assert.equal(keep.data.timer.status, 'open');
  const entryA = entriesOf('t_timer_a');
  assert.equal(entryA?.length, 1, 'keep logged the entry the refusal offered');
  assert.equal(entryA[0].minutes, 1440, 'capped exactly like timerStop\u2019s keep');
  assert.ok(Number.isInteger(keep.data.revision) && keep.data.timeChanges?.length === 1, 'the ack contract rides the switch');
  assert.equal(openRows().length, 1);
  assert.equal(openRows()[0].task_id, 't_timer_b');

  /* discard: A is abandoned with NO entry, B still starts. */
  resetTimers();
  await timerPost({ action: 'start', taskId: 't_timer_a' });
  backdateOpenTimer(1500 * 60_000);
  const discard = await timerPost({ action: 'start', taskId: 't_timer_b', decision: 'discard' });
  assert.equal(discard.status, 200, `over-cap switch discard should succeed: ${JSON.stringify(discard.data)}`);
  assert.equal(discard.data.timer.taskId, 't_timer_b');
  const rows = allRows();
  assert.equal(rows.find(r => r.task_id === 't_timer_a').status, 'abandoned', 'A abandoned — the D-04 semantics');
  assert.equal(entriesOf('t_timer_a').length, 0, 'no A entry — lost time, never a silently wrong 24h');
  assert.equal(discard.data.revision, undefined, 'discard never touches the doc');
  assert.deepEqual(
    rows.filter(r => r.status === 'open').map(r => r.task_id),
    ['t_timer_b'],
    'B is the only open row',
  );
});

test('(u) a sub-cap discard is refused — real accrued time cannot be destroyed without the cap having offered it (WR-04)', async () => {
  resetTimers();
  await timerPost({ action: 'start', taskId: 't_timer_a' });
  backdateOpenTimer(5 * 60_000);
  const res = await timerPost({ action: 'stop', decision: 'discard' });
  assert.equal(res.status, 400, 'sub-cap discard refused');
  assert.equal(res.data.code, 'timerInvalidRequest', 'keyed refusal');
  assert.equal(openRows().length, 1, 'the row stays open');
  assert.equal(openRows()[0].status, 'open');
  assert.equal(entriesOf('t_timer_a').length, 0, 'no entry — nothing happened');
  /* The same row then stops normally — the refusal consumed nothing. */
  const stop = await timerPost({ action: 'stop' });
  assert.equal(stop.status, 200);
  assert.equal(stop.data.timer.status, 'stopped');
  assert.equal(entriesOf('t_timer_a')[0].minutes, 5);
});

test('(v) a successful start retires that task\u2019s abandoned rows — the read stops reporting a re-timed task; a switched-away discard keeps its flag', async () => {
  /* Half 1: discard A past the cap, the GET reports it; a re-start on A retires the flag. */
  resetTimers();
  await timerPost({ action: 'start', taskId: 't_timer_a' });
  backdateOpenTimer(1500 * 60_000);
  assert.equal((await timerPost({ action: 'stop' })).status, 400);
  assert.equal((await timerPost({ action: 'stop', decision: 'discard' })).status, 200);
  let view = await timerGet();
  assert.deepEqual(view.data.abandoned, ['t_timer_a'], 'the discarded task is flagged');
  assert.equal(view.data.running, null);
  const restart = await timerPost({ action: 'start', taskId: 't_timer_a' });
  assert.equal(restart.status, 200);
  view = await timerGet();
  assert.equal(view.data.running.taskId, 't_timer_a', 'A runs again');
  assert.deepEqual(view.data.abandoned, [], 'the retirement proof: A has no abandoned row left — the flag never resurrects');
  const rows = allRows();
  assert.equal(rows.filter(r => r.task_id === 't_timer_a' && r.status === 'retired').length, 1, 'exactly one retired row — no DDL, a plain status value');
  assert.equal(rows.filter(r => r.task_id === 't_timer_a').length, 2, 'one retired + one open — never a re-open of the old row');

  /* Half 2: retirement is scoped to the STARTING task — a discarded task that
     was switched away from KEEPS its flag. */
  resetTimers();
  await timerPost({ action: 'start', taskId: 't_timer_a' });
  backdateOpenTimer(1500 * 60_000);
  assert.equal((await timerPost({ action: 'stop' })).status, 400);
  assert.equal((await timerPost({ action: 'stop', decision: 'discard' })).status, 200); // A abandoned
  await timerPost({ action: 'start', taskId: 't_timer_b' }); // B runs
  backdateOpenTimer(1500 * 60_000);
  await timerPost({ action: 'start', taskId: 't_timer_c', decision: 'discard' }); // B abandoned, C starts
  view = await timerGet();
  assert.deepEqual(view.data.abandoned, ['t_timer_a', 't_timer_b'], 'both discards flagged');
  await timerPost({ action: 'stop' }); // C stops normally
  view = await timerGet();
  assert.deepEqual(view.data.abandoned, ['t_timer_a', 't_timer_b'], 'the flags stand — C\u2019s stop retires nothing (C was never abandoned)');
  /* And restarting on A consumes ONLY A's flag. */
  await timerPost({ action: 'start', taskId: 't_timer_a' });
  view = await timerGet();
  assert.deepEqual(view.data.abandoned, ['t_timer_b'], 're-timing A retired A\u2019s flag; the switched-away B keeps its abandoned row');
});

/* ---- 172-04 Task 3 ---- */

/* (w) is a SOURCE assertion, not a live race: the plain-start lost race is
   not deterministically reproducible over HTTP (the winner must stop in the
   window between the loser's unique violation and its re-read), so the
   branch is pinned the way the dual-engine DDL contract is — against
   server.js bytes. */
test('(w) lost-insert-race null guard — the re-read is followed by a timerConflict throw and no timerPayload call can see undefined (WR-07)', async () => {
  const serverSrc = fs.readFileSync(new URL('../server.js', import.meta.url), 'utf8');
  const timerStartSrc = serverSrc.slice(serverSrc.indexOf('async function timerStart('), serverSrc.indexOf('async function timerStop('));
  assert.ok(timerStartSrc.includes('Plain start lost the race'), 'the lost-race branch region resolved');
  const raceRegion = timerStartSrc.slice(timerStartSrc.indexOf('Plain start lost the race'));
  const reReadIdx = raceRegion.indexOf("const running = await scope.get('select * from time_timers where workspace_id = ? and user_id = ? and status = ?'");
  assert.ok(reReadIdx !== -1, 'the winner re-read is present');
  const afterReRead = raceRegion.slice(reReadIdx, raceRegion.indexOf('return { started: running };'));
  assert.ok(
    /if \(!running\) throw timerKeyedError\('timerConflict',/.test(afterReRead),
    'a null re-read throws the keyed 409 — never a timerPayload(undefined) 500',
  );
  /* No call site in the timer route machinery can receive an undefined row:
     the route block's two call sites are the overCap-guarded payload and the
     started/stopped/abandoned outcome chain, and timerStart's own call sites
     only fire on rows read above. */
  const routeBlock = serverSrc.slice(serverSrc.indexOf('TIMER-ROUTE-BEGIN'), serverSrc.indexOf('TIMER-ROUTE-END'));
  const callArgs = [...routeBlock.matchAll(/timerPayload\(([^)]*)\)/g)].map(m => m[1]);
  assert.deepEqual(
    callArgs,
    ['timerOutcome.row', 'timerOutcome.started ?? timerOutcome.stopped ?? timerOutcome.abandoned', 'openRow'],
    'the route\u2019s timerPayload call sites are exactly the three guarded shapes — none can receive undefined',
  );
  assert.ok(routeBlock.includes('timerPayload(openRow) : null'), 'the GET\u2019s open row is ternary-guarded');
});

/* ---- 172-09 Task 1 — CR-02/truth 30: an archived project refuses the ENTRY, never the CLOSE ---- */

test('(x) an archived-project timer closes on stop, switch-close and over-cap keep — no entry, no open row; admins still log', async () => {
  try {
    /* 1. STOP-CLOSE: a member's stop on an archived project commits the
       already-issued 'stopped' flip with NO entry (and no activity row) —
       never the 400-forever dead end truth 30 named. */
    resetTimers();
    assert.equal((await memberTimerPost({ action: 'start', taskId: 't_timer_a' })).status, 200, 'start succeeds while the project is live');
    setProjectArchived('p_timer', true); /* the admin archives mid-run */
    const stopRes = await memberTimerPost({ action: 'stop' });
    assert.equal(stopRes.status, 200, `an archived stop must CLOSE (200), not refuse: ${JSON.stringify(stopRes.data)}`);
    assert.equal(stopRes.data.timer.status, 'stopped');
    assert.equal(stopRes.data.timeChanges, undefined, 'no ack — no entry was written');
    assert.equal(openRows().length, 0, 'zero open rows after an archived stop');
    const aRows = allRows().filter(r => r.task_id === 't_timer_a');
    assert.equal(aRows.filter(r => r.status === 'stopped').length, 1);
    assert.equal(entriesOf('t_timer_a').length, 0, 'no entry fabricated onto the archived project');
    assert.equal((storedDoc().data.activity || []).filter(a => a.verb === 'loggedTimeOn').length, 0, 'no loggedTimeOn activity row either');

    /* 2. SWITCH-CLOSE: starting a live-project task while A runs on an
       archived project stops A with no entry and starts B in ONE
       transaction — the switch never refuses, never leaves A open. The
       START refusal on the archived project itself is kept (400 archived). */
    setProjectArchived('p_timer', false); /* part boundary — restore */
    resetTimers();
    assert.equal((await memberTimerPost({ action: 'start', taskId: 't_timer_a' })).status, 200);
    setProjectArchived('p_timer', true);
    assert.equal((await memberTimerPost({ action: 'start', taskId: 't_timer_b' })).status, 400, 'a START on an archived project still refuses');
    const switchRes = await memberTimerPost({ action: 'start', taskId: 't_timer_live' });
    assert.equal(switchRes.status, 200, `the switch away from an archived timer must succeed: ${JSON.stringify(switchRes.data)}`);
    assert.equal(switchRes.data.timer.taskId, 't_timer_live');
    assert.equal(switchRes.data.timer.status, 'open');
    assert.equal(switchRes.data.timeChanges, undefined, 'no entry written for the closed A');
    const open = openRows();
    assert.equal(open.length, 1);
    assert.equal(open[0].task_id, 't_timer_live');
    const aSwitchRows = allRows().filter(r => r.task_id === 't_timer_a');
    assert.equal(aSwitchRows.filter(r => r.status === 'stopped').length, 1, 'A was closed by the switch');
    assert.equal(entriesOf('t_timer_a').length, 0, 'A closed with NO entry');

    /* 3. OVER-CAP KEEP ON AN ARCHIVED PROJECT: the refusal surface is
       unchanged (400 timerOverCap first), and 'keep' closes with no entry
       instead of rolling the tx back. */
    setProjectArchived('p_timer', false); /* part boundary — restore */
    resetTimers();
    assert.equal((await memberTimerPost({ action: 'start', taskId: 't_timer_a' })).status, 200);
    backdateOpenTimer(1500 * 60_000);
    setProjectArchived('p_timer', true);
    const capRes = await memberTimerPost({ action: 'stop' });
    assert.equal(capRes.status, 400);
    assert.equal(capRes.data.code, 'timerOverCap', 'the over-cap refusal still surfaces first');
    assert.equal(openRows().length, 1, 'the row is preserved for the decision');
    const keepRes = await memberTimerPost({ action: 'stop', decision: 'keep' });
    assert.equal(keepRes.status, 200, `the archived keep must close: ${JSON.stringify(keepRes.data)}`);
    assert.equal(keepRes.data.timer.status, 'stopped');
    assert.equal(openRows().length, 0);
    assert.equal(entriesOf('t_timer_a').length, 0, 'the capped entry is refused too — no entry on the archived close');

    /* 4. ADMIN BOUNDARY (no behaviour change): admins still log the ordinary
       entry on an archived project — the 143-01 held-project rule untouched. */
    setProjectArchived('p_timer', false); /* part boundary — restore */
    resetTimers();
    assert.equal((await timerPost({ action: 'start', taskId: 't_timer_a' })).status, 200);
    setProjectArchived('p_timer', true);
    const adminRes = await timerPost({ action: 'stop' });
    assert.equal(adminRes.status, 200, `an admin's archived stop still logs: ${JSON.stringify(adminRes.data)}`);
    assert.ok(Array.isArray(adminRes.data.timeChanges) && adminRes.data.timeChanges.length === 1, 'the ack contract rides');
    const adminEntries = entriesOf('t_timer_a');
    assert.equal(adminEntries.length, 1, 'exactly one entry');
    assert.equal(adminEntries[0].minutes, 1, 'a sub-minute stop floors at 1');
  } finally {
    setProjectArchived('p_timer', false); /* never leak an archived project into later cases */
  }
});

/* ---- 189-02 Task 1 — LOW-09 (SEC-10) D-04: the timer start gate ----
   Below workspace-admin, starting a timer is a project write: the start
   route must enforce the same canSeeProject + projectPermFor >= 'Can edit'
   ladder the REST doc-PUT funnel enforces, refuse with a keyed 403
   projectPermDenied, and fail closed on a missing stored project. The
   403-refusal cells fail pre-fix (every member start answered 200). */

test('low09 gate: hidden private and Can-view member starts are refused 403 projectPermDenied; Can-edit control starts', async () => {
  try {
    resetTimers();
    /* Hidden private project: the member is not on its access list. */
    const hidden = await memberTimerPost({ action: 'start', taskId: 't_hidden' });
    assert.equal(hidden.status, 403, `a hidden-private start must refuse, not start: ${JSON.stringify(hidden.data)}`);
    assert.equal(hidden.data.code, 'projectPermDenied', 'the keyed PUT-funnel refusal code');
    assert.ok(typeof hidden.data.error === 'string' && hidden.data.error.length > 0, 'a non-empty error message rides the 403');
    assert.equal(openRows().length, 0, 'refusal writes nothing');
    /* Visible public project at the explicit 'Can view' tier — see ≠ write. */
    const view = await memberTimerPost({ action: 'start', taskId: 't_view' });
    assert.equal(view.status, 403, `a Can-view-tier start must refuse: ${JSON.stringify(view.data)}`);
    assert.equal(view.data.code, 'projectPermDenied');
    assert.equal(openRows().length, 0, 'still nothing started');
    /* 'Can edit' control: the tier the timer needs. */
    const edit = await memberTimerPost({ action: 'start', taskId: 't_edit' });
    assert.equal(edit.status, 200, `the Can-edit control must start: ${JSON.stringify(edit.data)}`);
    assert.equal(openRows().length, 1);
    assert.equal(openRows()[0].task_id, 't_edit');
    resetTimers();
    /* Fixture control: p_timer's members still grants the member 'Can edit' (the Phase 189 D-04 fixture note). */
    const ctrl = await memberTimerPost({ action: 'start', taskId: 't_timer_a' });
    assert.equal(ctrl.status, 200, `the p_timer member must still start: ${JSON.stringify(ctrl.data)}`);
    assert.equal(openRows().length, 1);
    assert.equal(openRows()[0].task_id, 't_timer_a');
  } finally {
    resetTimers();
  }
});

test('low09 gate: missing project fails closed below admin; admin unchanged', async () => {
  try {
    resetTimers();
    /* A task whose stored project id resolves to nothing fails CLOSED below
       admin — canSeeProject(undefined) returns true, so the gate must test
       !project explicitly. */
    const orphan = await memberTimerPost({ action: 'start', taskId: 't_orphan' });
    assert.equal(orphan.status, 403, `a missing-project start must fail closed below admin: ${JSON.stringify(orphan.data)}`);
    assert.equal(orphan.data.code, 'projectPermDenied');
    assert.equal(openRows().length, 0, 'the refusal writes nothing');
    /* Admin/owner behavior unchanged (D-04): owner starts the orphan task... */
    const ownerOrphan = await timerPost({ action: 'start', taskId: 't_orphan' });
    assert.equal(ownerOrphan.status, 200, `the owner's orphan-project start is unchanged: ${JSON.stringify(ownerOrphan.data)}`);
    assert.equal(openRows().length, 1);
    resetTimers();
    /* ...and the hidden private project. */
    const ownerHidden = await timerPost({ action: 'start', taskId: 't_hidden' });
    assert.equal(ownerHidden.status, 200, `the owner's hidden-private start is unchanged: ${JSON.stringify(ownerHidden.data)}`);
    assert.equal(openRows().length, 1);
    assert.equal(openRows()[0].task_id, 't_hidden');
  } finally {
    resetTimers();
  }
});

test('low09 gate: a denied switch target leaves the running timer open and writes nothing', async () => {
  try {
    resetTimers();
    assert.equal((await memberTimerPost({ action: 'start', taskId: 't_edit' })).status, 200);
    /* The gate sits BEFORE the switch branch — a denied target returns
       before any row flip or entry write, so the running timer survives. */
    const denied = await memberTimerPost({ action: 'start', taskId: 't_hidden' });
    assert.equal(denied.status, 403, `a denied switch target must refuse: ${JSON.stringify(denied.data)}`);
    assert.equal(denied.data.code, 'projectPermDenied');
    assert.equal(denied.data.timeChanges, undefined, 'no ack rode the refusal');
    const open = openRows();
    assert.equal(open.length, 1, 'the running timer is untouched');
    assert.equal(open[0].task_id, 't_edit');
    assert.equal(allRows().filter(r => r.task_id === 't_hidden').length, 0, 'the denied target never started');
    assert.equal(entriesOf('t_edit').length, 0, 'no entry fabricated');
    assert.equal((storedDoc().data.activity || []).filter(a => a.verb === 'loggedTimeOn').length, 0, 'no loggedTimeOn activity row');
  } finally {
    resetTimers();
  }
});

test('low09 gate: a genuinely missing task still answers 404 timerTaskNotFound', async () => {
  resetTimers();
  const res = await memberTimerPost({ action: 'start', taskId: 't_no_such_task' });
  assert.equal(res.status, 404, `a missing task is still the 404 path, not the 403: ${JSON.stringify(res.data)}`);
  assert.equal(res.data.code, 'timerTaskNotFound');
  assert.equal(openRows().length, 0);
});

test('low09 gate: archived refusal unchanged below admin', async () => {
  try {
    resetTimers();
    assert.equal((await memberTimerPost({ action: 'start', taskId: 't_timer_a' })).status, 200);
    setProjectArchived('p_timer', true);
    /* A same-task start is idempotent (200) — a DIFFERENT task on the
       archived project hits the archived refusal, which stays AHEAD of the
       D-04 gate. */
    const res = await memberTimerPost({ action: 'start', taskId: 't_timer_b' });
    assert.equal(res.status, 400, `the archived START refusal stays first: ${JSON.stringify(res.data)}`);
    assert.equal(res.data.code, 'timeEntryProjectArchived');
    assert.equal(openRows().length, 1, 'the running timer is untouched by the refusal');
  } finally {
    setProjectArchived('p_timer', false);
    resetTimers();
  }
});

/* ---- 189-02 Task 2 — LOW-09 (SEC-10) D-05: every time-entry write below
   admin funnels through timerWriteStopEntry — a running timer whose project
   became hidden, missing, or dropped below 'Can edit' CLOSES with NO entry
   (stop, over-cap keep, switch-close), never a refused close. These cells
   fail pre-fix (the pre-gate stop/keep/switch writes the entry). */

test('low09 stop gate: a stop after the running project is hidden closes with NO entry', async () => {
  try {
    resetTimers();
    assert.equal((await memberTimerPost({ action: 'start', taskId: 't_edit' })).status, 200);
    /* The admin hides p_edit from the member mid-run (owner-only private). */
    setProjectFields('p_edit', { private: true, members: [ownerMid], perms: undefined });
    const stopRes = await memberTimerPost({ action: 'stop' });
    assert.equal(stopRes.status, 200, `a hidden-project stop must CLOSE (200), not refuse: ${JSON.stringify(stopRes.data)}`);
    assert.equal(stopRes.data.timer.status, 'stopped');
    assert.equal(stopRes.data.timeChanges, undefined, 'no ack — no entry was written');
    assert.equal(stopRes.data.revision, undefined, 'no doc mutation rode the close');
    assert.equal(openRows().length, 0, 'zero open rows after the close');
    assert.equal(entriesOf('t_edit').length, 0, 'no entry fabricated onto the hidden project');
    assert.equal((storedDoc().data.activity || []).filter(a => a.verb === 'loggedTimeOn').length, 0, 'no loggedTimeOn activity row');
  } finally {
    setProjectFields('p_edit', { private: false, members: [memberMid], perms: undefined });
    resetTimers();
  }
});

test('low09 stop gate: a stop after the tier falls below Can edit closes with NO entry', async () => {
  try {
    resetTimers();
    assert.equal((await memberTimerPost({ action: 'start', taskId: 't_edit' })).status, 200);
    /* The admin drops the member's explicit tier to 'Can view' mid-run —
       the project stays VISIBLE (public, member still on the access list):
       explicit perms[memberId] wins over the default access-list tier. */
    setProjectFields('p_edit', { perms: { [memberMid]: 'Can view' } });
    const stopRes = await memberTimerPost({ action: 'stop' });
    assert.equal(stopRes.status, 200, `a below-tier stop must CLOSE (200): ${JSON.stringify(stopRes.data)}`);
    assert.equal(stopRes.data.timer.status, 'stopped');
    assert.equal(stopRes.data.timeChanges, undefined, 'no ack — no entry was written');
    assert.equal(openRows().length, 0, 'zero open rows after the close');
    assert.equal(entriesOf('t_edit').length, 0, 'no entry fabricated onto the below-tier project');
    assert.equal((storedDoc().data.activity || []).filter(a => a.verb === 'loggedTimeOn').length, 0, 'no loggedTimeOn activity row');
  } finally {
    setProjectFields('p_edit', { perms: undefined });
    resetTimers();
  }
});

test('low09 stop gate: over-cap keep after a permission downgrade closes with NO entry', async () => {
  try {
    resetTimers();
    assert.equal((await memberTimerPost({ action: 'start', taskId: 't_edit' })).status, 200);
    backdateOpenTimer(1500 * 60_000); /* 25h */
    setProjectFields('p_edit', { private: true, members: [ownerMid], perms: undefined });
    /* The over-cap refusal surface is unchanged — the row is preserved for
       the keep/discard decision (existing contract, pre-gate). */
    const capRes = await memberTimerPost({ action: 'stop' });
    assert.equal(capRes.status, 400);
    assert.equal(capRes.data.code, 'timerOverCap');
    assert.equal(openRows().length, 1, 'the row is preserved for the decision');
    assert.equal(entriesOf('t_edit').length, 0, 'no entry on the refusal');
    /* keep: the capped entry is refused too — the close commits, no entry. */
    const keepRes = await memberTimerPost({ action: 'stop', decision: 'keep' });
    assert.equal(keepRes.status, 200, `the downgraded keep must close: ${JSON.stringify(keepRes.data)}`);
    assert.equal(keepRes.data.timer.status, 'stopped');
    assert.equal(keepRes.data.timeChanges, undefined, 'no ack — the capped entry was refused');
    assert.equal(openRows().length, 0);
    assert.equal(entriesOf('t_edit').length, 0, 'no entry fabricated onto the hidden project');
    assert.equal((storedDoc().data.activity || []).filter(a => a.verb === 'loggedTimeOn').length, 0, 'no loggedTimeOn activity row');
  } finally {
    setProjectFields('p_edit', { private: false, members: [memberMid], perms: undefined });
    resetTimers();
  }
});

test('low09 switch-away gate: switching from a now-denied timer to an allowed task closes it with NO entry then starts the target', async () => {
  try {
    resetTimers();
    assert.equal((await memberTimerPost({ action: 'start', taskId: 't_edit' })).status, 200);
    setProjectFields('p_edit', { private: true, members: [ownerMid], perms: undefined });
    /* The switch target passes the start gate (p_live grants the member
       'Can edit'); the denied A closes with no entry inside the SAME tx. */
    const switchRes = await memberTimerPost({ action: 'start', taskId: 't_timer_live' });
    assert.equal(switchRes.status, 200, `the switch away from a now-denied timer must succeed: ${JSON.stringify(switchRes.data)}`);
    assert.equal(switchRes.data.timer.taskId, 't_timer_live');
    assert.equal(switchRes.data.timer.status, 'open');
    assert.equal(switchRes.data.timeChanges, undefined, 'no ack — A closed with NO entry');
    const open = openRows();
    assert.equal(open.length, 1);
    assert.equal(open[0].task_id, 't_timer_live');
    const aRows = allRows().filter(r => r.task_id === 't_edit');
    assert.equal(aRows.filter(r => r.status === 'stopped').length, 1, 'A was closed by the switch');
    assert.equal(entriesOf('t_edit').length, 0, 'A closed with NO entry');
    assert.equal(
      (storedDoc().data.activity || []).filter(a => a.verb === 'loggedTimeOn' && a.task === 't_edit').length,
      0,
      'no loggedTimeOn activity row for t_edit',
    );
    assert.equal((storedDoc().data.activity || []).filter(a => a.verb === 'loggedTimeOn').length, 0, 'no activity row at all — B just started');
  } finally {
    setProjectFields('p_edit', { private: false, members: [memberMid], perms: undefined });
    resetTimers();
  }
});

/* ---- 172-04 Task 3: full-suite gate ---- */

/* NV6 (run-2 audit server.js:timerCommitDoc.unconditional-doc-overwrite):
   the timer doc commit must carry the revision predicate (same authority as
   updateDoc / the doc-PUT funnel) and throw 409 workspaceChanged when the
   UPDATE matches zero rows — otherwise a PostgreSQL READ COMMITTED timer
   stop/switch silently overwrites a concurrent document edit. */
test('NV6: timerCommitDoc is revision-guarded and throws workspaceChanged on zero rows', () => {
  const src = fs.readFileSync(new URL('../server.js', import.meta.url), 'utf8');
  const start = src.indexOf('async function timerCommitDoc(');
  assert.ok(start !== -1, 'timerCommitDoc must exist');
  const body = src.slice(start, src.indexOf('\n}\n', start) + 3);
  assert.match(
    body,
    /update workspaces set doc = \?, revision = revision \+ 1, updated_at = \? where id = \? and revision = \?/,
    'timerCommitDoc must predicate on revision',
  );
  assert.match(body, /if \(!res\.changes\) throw timerKeyedError\('workspaceChanged'/, 'zero-row UPDATE must throw workspaceChanged (409)');
});
