/* =====================================================================
   Phase 143 (143-01 T1+T2) — the authorized round trip, over real HTTP.

   A signed-in member adds a 90-minute entry on an editable DONE task
   through the revisioned document PUT (no new endpoint), and a fresh
   document GET serves the saved entry attributed to the actor. The
   display value is then computed from the GET result with the shipped
   shared helpers (effectiveMinutes / fmtMinutes). Malformed authorized
   input returns a keyed 400 and rolls back. T2 completes the lifecycle:
   full create/edit/delete on root AND flat subtasks, per-entry foreign
   holds below admin (scoped timeEntryForbidden refusals — never a
   whole-PUT 403), archived-project and compound-move holds, structural
   deletion guards, server-generated audit activity (D-12/D-13) and the
   timeChanges response contract.
   ===================================================================== */
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { ADMIN, inviteToken, login, signup, startServer, withDb } from './helpers/server.mjs';
import { effectiveMinutes } from '../src/core/subtree.js';
import { fmtMinutes } from '../src/core/i18n.js';
import { isTimeDate } from '../src/core/time-entry-policy.js';
import { localParts } from '../tz.js';

const PASSWORD = 'time-password-1';
const ACCOUNT = (name, email) => ({ name, email, password: PASSWORD });

let server;
let owner;
let member;
let viewer;
let ownerMid;
let memberMid;

const storedRow = () => withDb(server.dbPath, db => db.prepare('select doc, revision from workspaces where slug = ?').get('acme'));
const storedDoc = () => JSON.parse(storedRow().doc);
const storedTask = id => storedDoc().data.tasks.find(t => t.id === id);
const todayParis = () => localParts('').date;
const tomorrowParis = () => {
  const d = new Date(`${todayParis()}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + 1);
  return d.toISOString().slice(0, 10);
};

before(async () => {
  server = await startServer();
  owner = (await login(server.base, ADMIN.email, ADMIN.password)).client;
  ownerMid = (await owner.get('/api/workspaces/acme/members')).data.members.find(m => m.email === ADMIN.email).memberId;

  // Shape the workspace first: one public project (guest invites on), a done
  // task with a flat subtask. Viewer invites are project-scoped guests.
  let live = (await owner.get('/api/workspaces/acme')).data;
  let doc = structuredClone(live.doc);
  doc.data.projects = [{ id: 'p_t', key: 'T', name: 'Time', private: false, members: [], lead: ownerMid, teams: [], allowInviteGuests: true }];
  doc.data.projOrder = ['p_t'];
  doc.data.tasks = [
    {
      id: 't_done',
      project: 'p_t',
      title: 'Shipped work',
      status: 'done',
      labels: [],
      subtasks: [{ id: 's_a', parentId: null, position: 0, title: 'Part A', done: true }],
    },
    { id: 't_open', project: 'p_t', title: 'Open work', status: 'todo', labels: [], subtasks: [] },
  ];
  assert.equal((await owner.put('/api/workspaces/acme', { revision: live.revision, doc })).status, 200);

  // One member-role membership + one project-scoped viewer membership.
  const [invM] = (await owner.post('/api/workspaces/acme/invites', { emails: ['member@test.local'], role: 'member' })).data.invites;
  member = (await signup(server.base, ACCOUNT('Member', 'member@test.local'))).client;
  assert.ok([200, 201].includes((await member.post(`/api/invites/${inviteToken(invM.url)}/accept`)).status));
  memberMid = (await owner.get('/api/workspaces/acme/members')).data.members.find(m => m.email === 'member@test.local').memberId;
  // The member joins the project access list — 'Can edit' on a public
  // project requires sitting on it (see ≠ write, projectPermFor).
  live = (await owner.get('/api/workspaces/acme')).data;
  doc = structuredClone(live.doc);
  doc.data.projects[0].members = [memberMid];
  assert.equal((await owner.put('/api/workspaces/acme', { revision: live.revision, doc })).status, 200);

  const [invV] = (await owner.post('/api/workspaces/acme/invites', { emails: ['viewer@test.local'], role: 'viewer', scope: { projects: ['p_t'] } })).data
    .invites;
  viewer = (await signup(server.base, ACCOUNT('Viewer', 'viewer@test.local'))).client;
  assert.ok([200, 201].includes((await viewer.post(`/api/invites/${inviteToken(invV.url)}/accept`)).status));
});

after(async () => {
  await server?.stop();
});

test('(a) a member logs 90 minutes on a done task through the revisioned PUT', async () => {
  const live = (await member.get('/api/workspaces/acme')).data;
  const doc = structuredClone(live.doc);
  const t = doc.data.tasks.find(x => x.id === 't_done');
  t.timeEntries = [{ id: 'entry_alpha_1', minutes: 90, date: todayParis(), note: 'pairing' }];
  const res = await member.put('/api/workspaces/acme', { revision: live.revision, doc });
  assert.equal(res.status, 200, `the PUT should merge: ${JSON.stringify(res.data)}`);

  // Fresh GET reproduces the saved entry, attributed to the actor.
  const fresh = (await member.get('/api/workspaces/acme')).data.doc.data.tasks.find(x => x.id === 't_done');
  assert.equal(fresh.timeEntries?.length, 1);
  const row = fresh.timeEntries[0];
  assert.equal(row.id, 'entry_alpha_1', 'a supplied safe id is retained for acknowledgement');
  assert.equal(row.memberId, memberMid, 'the creator is the authenticated member — never an incoming id');
  assert.equal(row.minutes, 90);
  assert.equal(row.date, todayParis());
  assert.equal(row.note, 'pairing');
  assert.ok(Number.isFinite(row.created) && row.created > 0, 'created is server-stamped');
  assert.ok(Number.isFinite(row.updated) && row.updated > 0, 'updated is server-stamped');
  assert.deepEqual(Object.keys(row).sort(), ['created', 'date', 'id', 'memberId', 'minutes', 'note', 'updated'], 'the canonical row shape');
});

test('(b) the GET result drives the shared rollup and formatter', async () => {
  const fresh = (await member.get('/api/workspaces/acme')).data.doc.data.tasks.find(x => x.id === 't_done');
  assert.equal(effectiveMinutes(fresh), 90);
  assert.equal(fmtMinutes(effectiveMinutes(fresh)), '1h 30m');
});

test('(c) a viewer cannot PUT the document at all', async () => {
  const live = (await viewer.get('/api/workspaces/acme')).data;
  const doc = structuredClone(live.doc);
  doc.data.tasks.find(x => x.id === 't_done').timeEntries = [{ minutes: 5 }];
  const res = await viewer.put('/api/workspaces/acme', { revision: live.revision, doc });
  assert.equal(res.status, 403, 'viewer-rank writes are refused at requireWorkspace');
  assert.equal(storedTask('t_done').timeEntries?.length, 1, 'stored time untouched');
});

test('(d) malformed authorized input is a keyed 400 that rolls back', async () => {
  const before = storedDoc();
  const cases = [
    { rows: [{ minutes: 0, date: todayParis() }], code: 'timeEntryMinutes' },
    { rows: [{ minutes: 1441, date: todayParis() }], code: 'timeEntryMinutes' },
    { rows: [{ minutes: '90', date: todayParis() }], code: 'timeEntryMinutes' },
    { rows: [{ minutes: 30, date: '2026-13-40' }], code: 'timeEntryDate' },
    { rows: [{ minutes: 30, date: '2027-02-29' }], code: 'timeEntryDate', why: 'Feb 29 only exists in leap years' },
    { rows: [{ minutes: 30, date: tomorrowParis() }], code: 'timeEntryDate', why: 'no future dates' },
    { rows: [{ minutes: 30, date: todayParis(), note: 'x'.repeat(501) }], code: 'timeEntryNote' },
    { rows: [{ minutes: 30, date: todayParis(), note: 42 }], code: 'timeEntryNote' },
    { rows: ['junk'], code: 'timeEntryInvalid' },
    {
      rows: [
        { minutes: 30, id: 'dup_new_1', date: todayParis() },
        { minutes: 45, id: 'dup_new_1', date: todayParis() },
      ],
      code: 'timeEntryInvalid',
      why: 'duplicate incoming identity',
    },
  ];
  for (const { rows, code, why } of cases) {
    const live = (await member.get('/api/workspaces/acme')).data;
    const doc = structuredClone(live.doc);
    doc.data.tasks.find(x => x.id === 't_done').timeEntries = rows;
    const res = await member.put('/api/workspaces/acme', { revision: live.revision, doc });
    assert.equal(res.status, 400, `${code}${why ? ` (${why})` : ''}: expected 400`);
    assert.equal(res.data?.code, code);
  }
  const afterRows = storedDoc();
  assert.equal(afterRows.revision, before.revision, 'a rolled-back PUT never advances the revision');
  const task = storedTask('t_done');
  assert.deepEqual(task.timeEntries, before.data.tasks.find(t => t.id === 't_done').timeEntries, 'stored time byte-identical after every 400');
});

test('(e) T2 lifecycle: the member edits, deletes and logs on subtasks — with server acks', async () => {
  // An EDIT of the member's OWN stored row lands, keeps the author, and
  // returns the server ack (change + generated activity).
  let live = (await member.get('/api/workspaces/acme')).data;
  let doc = structuredClone(live.doc);
  let t = doc.data.tasks.find(x => x.id === 't_done');
  t.timeEntries = [{ ...t.timeEntries[0], minutes: 120, note: 'revised' }];
  const createdBefore = t.timeEntries[0].created;
  const res = await member.put('/api/workspaces/acme', { revision: live.revision, doc });
  assert.equal(res.status, 200);
  assert.equal(Array.isArray(res.data.timeChanges) && res.data.timeChanges.length, 1, 'the timeChanges ack');
  const ack = res.data.timeChanges[0];
  assert.equal(ack.task, 't_done');
  assert.equal(ack.subtask, null);
  assert.equal(ack.id, 'entry_alpha_1');
  assert.equal(ack.entry.minutes, 120);
  assert.equal(ack.activity.verb, 'editedTimeOn');
  assert.equal(ack.activity.extra.kind, 'timeSet');
  assert.equal(ack.activity.extra.minutes, 120);
  assert.equal(ack.activity.by, memberMid);
  const stored1 = storedTask('t_done').timeEntries[0];
  assert.equal(stored1.minutes, 120);
  assert.equal(stored1.created, createdBefore, 'created keeps the original instant');
  assert.ok(stored1.updated >= createdBefore, 'updated is re-stamped');

  // A DELETION request (present empty array) removes the member's OWN row.
  live = (await member.get('/api/workspaces/acme')).data;
  doc = structuredClone(live.doc);
  doc.data.tasks.find(x => x.id === 't_done').timeEntries = [];
  const del = await member.put('/api/workspaces/acme', { revision: live.revision, doc });
  assert.equal(del.status, 200);
  assert.equal(del.data.timeChanges?.[0]?.activity?.verb, 'removedTimeOn');
  assert.equal(del.data.timeChanges?.[0]?.activity?.extra?.minutes, 120, 'a removal audits the STORED minutes');
  assert.ok(!Array.isArray(storedTask('t_done').timeEntries) || storedTask('t_done').timeEntries.length === 0, 'own time deleted');

  // A SUBTASK-level addition lands in T2 (held in T1) with scoped coordinates.
  live = (await member.get('/api/workspaces/acme')).data;
  doc = structuredClone(live.doc);
  doc.data.tasks.find(x => x.id === 't_done').subtasks[0].timeEntries = [{ id: 'sub_entry_1', minutes: 15, date: todayParis() }];
  const sub = await member.put('/api/workspaces/acme', { revision: live.revision, doc });
  assert.equal(sub.status, 200);
  assert.equal(sub.data.timeChanges?.[0]?.subtask, 's_a', 'the ack points at the subtask');
  assert.equal(sub.data.timeChanges?.[0]?.activity.verb, 'loggedTimeOn');
  assert.equal(storedTask('t_done').subtasks[0].timeEntries?.[0]?.minutes, 15);
  assert.equal(storedTask('t_done').subtasks[0].timeEntries?.[0]?.memberId, memberMid);

  // An unsafe supplied id is never stored — the server mints its own.
  live = (await member.get('/api/workspaces/acme')).data;
  doc = structuredClone(live.doc);
  doc.data.tasks.find(x => x.id === 't_open').timeEntries = [{ id: 'bad id!!', minutes: 45, date: todayParis() }];
  assert.equal((await member.put('/api/workspaces/acme', { revision: live.revision, doc })).status, 200);
  const row = storedTask('t_open').timeEntries[0];
  assert.notEqual(row.id, 'bad id!!');
  assert.match(row.id, /^[A-Za-z0-9_-]{1,64}$/, 'a minted id is a bounded opaque safe token');
});

test('(g) a foreign row is held per-entry below admin; own changes on the same node still land', async () => {
  // Seed a foreign (owner-authored) row via the db — the owner is the
  // "other" member from the actor's perspective.
  withDb(server.dbPath, db => {
    const row = db.prepare('select doc from workspaces where slug = ?').get('acme');
    const doc = JSON.parse(row.doc);
    doc.data.tasks
      .find(x => x.id === 't_open')
      .timeEntries.push({
        id: 'owner_row_1',
        memberId: ownerMid,
        minutes: 60,
        date: '2026-02-01',
        note: 'owner logged',
        created: 1,
        updated: 1,
      });
    db.prepare('update workspaces set doc = ? where slug = ?').run(JSON.stringify(doc), 'acme');
  });

  // One PUT: the member edits the foreign row (held), logs a fresh own
  // row (lands) — a scoped refusal, NOT a whole-PUT 403.
  const live = (await member.get('/api/workspaces/acme')).data;
  const doc = structuredClone(live.doc);
  const t = doc.data.tasks.find(x => x.id === 't_open');
  const foreign = t.timeEntries.find(e => e.id === 'owner_row_1');
  foreign.minutes = 1; // attempted foreign edit
  t.timeEntries.push({ id: 'member_row_1', minutes: 20, date: todayParis() });
  const res = await member.put('/api/workspaces/acme', { revision: live.revision, doc });
  assert.equal(res.status, 200, `a foreign hold is never a whole-PUT 403: ${JSON.stringify(res.data)}`);
  const held = storedTask('t_open').timeEntries.find(e => e.id === 'owner_row_1');
  assert.equal(held.minutes, 60, 'foreign row byte-identical');
  assert.deepEqual(
    (res.data.refused || []).filter(r => r.code === 'timeEntryForbidden'),
    [{ code: 'timeEntryForbidden', project: 'p_t', task: 't_open', id: 'owner_row_1' }],
    'the scoped refusal carries coordinates',
  );
  assert.ok(
    storedTask('t_open').timeEntries.some(e => e.id === 'member_row_1' && e.minutes === 20),
    'own addition landed on the same node',
  );
  assert.ok(
    (res.data.timeChanges || []).every(c => c.id !== 'owner_row_1'),
    'no ack for a held row',
  );

  // A foreign DELETION attempt is held too.
  const live2 = (await member.get('/api/workspaces/acme')).data;
  const doc2 = structuredClone(live2.doc);
  doc2.data.tasks.find(x => x.id === 't_open').timeEntries = doc2.data.tasks.find(x => x.id === 't_open').timeEntries.filter(e => e.id !== 'owner_row_1');
  const res2 = await member.put('/api/workspaces/acme', { revision: live2.revision, doc: doc2 });
  assert.equal(res2.status, 200, `foreign-deletion hold: ${JSON.stringify(res2.data)}`);
  assert.ok(
    storedTask('t_open').timeEntries.some(e => e.id === 'owner_row_1'),
    'foreign deletion held',
  );

  // An ADMIN edits the foreign row: lands, keeps the stored author.
  const live3 = (await owner.get('/api/workspaces/acme')).data;
  const doc3 = structuredClone(live3.doc);
  const t3 = doc3.data.tasks.find(x => x.id === 't_open');
  const f3 = t3.timeEntries.find(e => e.id === 'owner_row_1');
  const created3 = f3.created;
  f3.minutes = 45;
  const res3 = await owner.put('/api/workspaces/acme', { revision: live3.revision, doc: doc3 });
  assert.equal(res3.status, 200);
  const stored3 = storedTask('t_open').timeEntries.find(e => e.id === 'owner_row_1');
  assert.equal(stored3.minutes, 45);
  assert.equal(stored3.memberId, ownerMid, 'admin correction never re-authors');
  assert.equal(stored3.created, created3, 'created survives an admin edit');
});

test('(h) structural deletions: a member cannot delete a time-bearing container; an admin can, with erase audit', async () => {
  // A member creates a FRESH task (new nodes never carry time), logs time
  // on it in a second PUT, then omits it: the stored task rides back
  // verbatim with a scoped refusal.
  let live = (await member.get('/api/workspaces/acme')).data;
  let doc = structuredClone(live.doc);
  doc.data.tasks.push({ id: 't_hold', project: 'p_t', title: 'Hold me', status: 'todo', labels: [], subtasks: [] });
  const seedRes = await member.put('/api/workspaces/acme', { revision: live.revision, doc });
  assert.equal(seedRes.status, 200, `seed t_hold: ${JSON.stringify(seedRes.data)}`);
  live = (await member.get('/api/workspaces/acme')).data;
  doc = structuredClone(live.doc);
  doc.data.tasks.find(x => x.id === 't_hold').timeEntries = [{ id: 'held_1', minutes: 33, date: todayParis(), note: '' }];
  const logRes = await member.put('/api/workspaces/acme', { revision: live.revision, doc });
  assert.equal(logRes.status, 200, `log on t_hold: ${JSON.stringify(logRes.data)}`);

  live = (await member.get('/api/workspaces/acme')).data;
  doc = structuredClone(live.doc);
  doc.data.tasks = doc.data.tasks.filter(t => t.id !== 't_hold');
  const res = await member.put('/api/workspaces/acme', { revision: live.revision, doc });
  assert.equal(res.status, 200);
  assert.ok(
    storedDoc().data.tasks.some(t => t.id === 't_hold'),
    'a time-bearing task survives a member deletion attempt',
  );
  assert.ok(
    (res.data.refused || []).some(r => r.code === 'timeEntryProjectArchived' && r.task === 't_hold'),
    'the deletion hold is scoped',
  );

  // Same attempt on a task WITHOUT time deletes normally.
  live = (await member.get('/api/workspaces/acme')).data;
  doc = structuredClone(live.doc);
  doc.data.tasks = doc.data.tasks.filter(t => t.id !== 't_hold');
  doc.data.tasks.push({ id: 't_free', project: 'p_t', title: 'No time', status: 'todo', labels: [], subtasks: [] });
  assert.equal((await member.put('/api/workspaces/acme', { revision: live.revision, doc })).status, 200);
  const live3 = (await member.get('/api/workspaces/acme')).data;
  const doc3 = structuredClone(live3.doc);
  doc3.data.tasks = doc3.data.tasks.filter(t => t.id !== 't_free');
  const res3 = await member.put('/api/workspaces/acme', { revision: live3.revision, doc: doc3 });
  assert.equal(res3.status, 200);
  assert.ok(!storedDoc().data.tasks.some(t => t.id === 't_free'), 'an emptied task deletes normally');

  // Re-seed a time-bearing task, then delete it as ADMIN: erased entries
  // get removed audit rows.
  const live4 = (await owner.get('/api/workspaces/acme')).data;
  const doc4 = structuredClone(live4.doc);
  doc4.data.tasks.push({ id: 't_doomed', project: 'p_t', title: 'Doomed', status: 'todo', labels: [], subtasks: [] });
  const doomedSeed = await owner.put('/api/workspaces/acme', { revision: live4.revision, doc: doc4 });
  assert.equal(doomedSeed.status, 200, `seed t_doomed: ${JSON.stringify(doomedSeed.data)}`);
  const live4b = (await owner.get('/api/workspaces/acme')).data;
  const doc4b = structuredClone(live4b.doc);
  doc4b.data.tasks.find(x => x.id === 't_doomed').timeEntries = [{ id: 'doomed_1', minutes: 75, date: todayParis(), note: '' }];
  const doomedLog = await owner.put('/api/workspaces/acme', { revision: live4b.revision, doc: doc4b });
  assert.equal(doomedLog.status, 200, `log on t_doomed: ${JSON.stringify(doomedLog.data)}`);
  const live5 = (await owner.get('/api/workspaces/acme')).data;
  const doc5 = structuredClone(live5.doc);
  doc5.data.tasks = doc5.data.tasks.filter(t => t.id !== 't_doomed');
  const res5 = await owner.put('/api/workspaces/acme', { revision: live5.revision, doc: doc5 });
  assert.equal(res5.status, 200);
  const eraseAcks = (res5.data.timeChanges || []).filter(c => c.id === 'doomed_1');
  assert.equal(eraseAcks.length, 1, 'the erased entry is audited');
  assert.equal(eraseAcks[0].activity.verb, 'removedTimeOn');
  assert.equal(eraseAcks[0].activity.extra.minutes, 75);
  assert.ok(!storedDoc().data.tasks.some(t => t.id === 't_doomed'), 'admin deletion proceeds');
});

test('(i) archived projects hold member time mutations; admins still manage them', async () => {
  // Owner archives p_t.
  let live = (await owner.get('/api/workspaces/acme')).data;
  let doc = structuredClone(live.doc);
  doc.data.projects.find(p => p.id === 'p_t').archived = true;
  assert.equal((await owner.put('/api/workspaces/acme', { revision: live.revision, doc })).status, 200);

  // Member attempts a time mutation: held, scoped refusal, no audit row.
  live = (await member.get('/api/workspaces/acme')).data;
  doc = structuredClone(live.doc);
  doc.data.tasks.find(x => x.id === 't_done').timeEntries = [{ id: 'arch_1', minutes: 30, date: todayParis() }];
  const res = await member.put('/api/workspaces/acme', { revision: live.revision, doc });
  assert.equal(res.status, 200);
  assert.ok(
    (res.data.refused || []).some(r => r.code === 'timeEntryProjectArchived' && r.project === 'p_t'),
    'scoped archived refusal',
  );
  assert.ok(!(storedTask('t_done').timeEntries || []).some(e => e.id === 'arch_1'), 'the archived-project mutation was held');
  assert.ok((res.data.timeChanges || []).length === 0, 'no ack for held rows');

  // Admin logs on the archived project: lands (admins manage archives).
  live = (await owner.get('/api/workspaces/acme')).data;
  doc = structuredClone(live.doc);
  doc.data.tasks.find(x => x.id === 't_done').timeEntries = [{ id: 'admin_arch_1', minutes: 10, date: todayParis() }];
  const resA = await owner.put('/api/workspaces/acme', { revision: live.revision, doc });
  assert.equal(resA.status, 200);
  assert.ok(
    (storedTask('t_done').timeEntries || []).some(e => e.id === 'admin_arch_1'),
    'admin time lands on archived projects',
  );

  // Un-archive for the remaining tests.
  live = (await owner.get('/api/workspaces/acme')).data;
  doc = structuredClone(live.doc);
  doc.data.projects.find(p => p.id === 'p_t').archived = false;
  assert.equal((await owner.put('/api/workspaces/acme', { revision: live.revision, doc })).status, 200);
});

test('(j) a compound project move holds every time mutation on the subtree', async () => {
  // Second project to move into.
  let live = (await owner.get('/api/workspaces/acme')).data;
  let doc = structuredClone(live.doc);
  doc.data.projects.push({ id: 'p_u', key: 'U', name: 'Other', private: false, members: [memberMid, ownerMid], lead: ownerMid, teams: [] });
  doc.data.projOrder.push('p_u');
  doc.data.tasks.find(x => x.id === 't_done').timeEntries = [
    { id: 'keep_1', memberId: memberMid, minutes: 30, date: '2026-02-03', note: '', created: 1, updated: 1 },
  ];
  assert.equal((await owner.put('/api/workspaces/acme', { revision: live.revision, doc })).status, 200);

  // Member moves t_done to p_u AND edits time in the same PUT: the edit
  // is held; the move itself lands.
  live = (await member.get('/api/workspaces/acme')).data;
  doc = structuredClone(live.doc);
  const moved = doc.data.tasks.find(x => x.id === 't_done');
  moved.project = 'p_u';
  moved.timeEntries[0].minutes = 999;
  const res = await member.put('/api/workspaces/acme', { revision: live.revision, doc });
  assert.equal(res.status, 200);
  const storedMoved = storedDoc().data.tasks.find(x => x.id === 't_done');
  assert.equal(storedMoved.project, 'p_u', 'the move itself landed');
  assert.equal(storedMoved.timeEntries[0].minutes, 30, 'the time edit rode nothing — held');

  // Move it back for the remaining tests.
  live = (await owner.get('/api/workspaces/acme')).data;
  doc = structuredClone(live.doc);
  doc.data.tasks.find(x => x.id === 't_done').project = 'p_t';
  assert.equal((await owner.put('/api/workspaces/acme', { revision: live.revision, doc })).status, 200);
});

test('(k) a member-tz edit in the same PUT does not move the validation boundary', async () => {
  // The member ships a tz change AND a time log in one PUT. Validation
  // reads the STORED tz — the entry dated per the stored tz today lands
  // even if the incoming tz would call it future.
  const live = (await member.get('/api/workspaces/acme')).data;
  const doc = structuredClone(live.doc);
  doc.data.members = doc.data.members.map(m => (m.id === memberMid ? { ...m, tz: 'Pacific/Kiritimati' } : m));
  doc.data.tasks.find(x => x.id === 't_done').timeEntries = [{ id: 'tz_entry_1', minutes: 25, date: todayParis() }];
  const res = await member.put('/api/workspaces/acme', { revision: live.revision, doc });
  assert.equal(res.status, 200);
  assert.ok(
    storedTask('t_done').timeEntries.some(e => e.id === 'tz_entry_1'),
    'validated against the stored tz',
  );
});

test('(l) the server owns the time audit: claims and id collisions are ignored', async () => {
  // Baseline: log time, capture the generated activity.
  const live = (await member.get('/api/workspaces/acme')).data;
  const doc = structuredClone(live.doc);
  doc.data.tasks.find(x => x.id === 't_done').timeEntries = [{ id: 'audit_1', minutes: 40, date: todayParis() }];
  const res = await member.put('/api/workspaces/acme', { revision: live.revision, doc });
  assert.equal(res.status, 200);
  const actId = res.data.timeChanges[0].activity.id;
  const act = storedDoc().data.activity.find(a => a.id === actId);
  assert.ok(act, 'the generated activity row is stored');
  assert.equal(act.verb, 'loggedTimeOn');
  assert.equal(act.by, memberMid);
  assert.equal(act.task, 't_done');
  assert.equal(act.project, 'p_t');
  assert.deepEqual(act.extra, { kind: 'timeSet', minutes: 40 });

  // A later PUT whose activity list claims the SAME id (or any time verb)
  // is ignored — the audit trail cannot be forged or duplicated.
  const live2 = (await member.get('/api/workspaces/acme')).data;
  const doc2 = structuredClone(live2.doc);
  const before2 = storedDoc().data.activity.length;
  doc2.data.activity.unshift({
    id: actId,
    by: memberMid,
    verb: 'loggedTimeOn',
    task: 't_done',
    project: 'p_t',
    at: Date.now(),
    extra: { kind: 'timeSet', minutes: 9999 },
  });
  doc2.data.activity.unshift({
    id: 'forge_1',
    by: memberMid,
    verb: 'removedTimeOn',
    task: 't_done',
    project: 'p_t',
    at: Date.now(),
    extra: { kind: 'timeSet', minutes: 1 },
  });
  const put2 = await member.put('/api/workspaces/acme', { revision: live2.revision, doc: doc2 });
  assert.equal(put2.status, 200, `forge PUT: ${JSON.stringify(put2.data)}`);
  const after2 = storedDoc().data.activity;
  assert.equal(after2.length, before2, 'neither the id collision nor the verb claim merged');
  assert.ok(!after2.some(a => a.id === 'forge_1'), 'a claimed time verb is dropped');
  assert.equal(after2.find(a => a.id === actId).extra.minutes, 40, 'the real audit row is untouched');
});

test('(m) reads are symmetric: a scoped viewer sees project time; fold boundaries hold', async () => {
  // The guest viewer (scoped to p_t) reads the stored entries.
  const v = (await viewer.get('/api/workspaces/acme')).data.doc.data.tasks.find(x => x.id === 't_done');
  assert.ok(Array.isArray(v.timeEntries) && v.timeEntries.some(e => e.id === 'keep_1' || e.id === 'audit_1'), 'the scoped viewer reads project time');

  // A PRIVATE project without the member: its tasks never leave the fold,
  // so neither can their time (hidden-project read parity).
  const live = (await owner.get('/api/workspaces/acme')).data;
  const doc = structuredClone(live.doc);
  doc.data.projects.push({ id: 'p_priv', key: 'P', name: 'Secret', private: true, members: [ownerMid], lead: ownerMid, teams: [] });
  doc.data.tasks.push({
    id: 't_priv',
    project: 'p_priv',
    title: 'Hidden work',
    status: 'todo',
    labels: [],
    timeEntries: [{ id: 'priv_1', memberId: ownerMid, minutes: 500, date: '2026-02-04', note: '', created: 1, updated: 1 }],
    subtasks: [],
  });
  assert.equal((await owner.put('/api/workspaces/acme', { revision: live.revision, doc })).status, 200);
  const asMember = (await member.get('/api/workspaces/acme')).data.doc.data;
  assert.ok(!asMember.tasks.some(t => t.id === 't_priv'), 'hidden time never leaves the fold');
  const asViewer = (await viewer.get('/api/workspaces/acme')).data.doc.data;
  assert.ok(!asViewer.tasks.some(t => t.id === 't_priv'), 'a scoped guest cannot see other projects either');
});

test('(f) the read projection heals a slipped-through stored doc without failing the read', async () => {
  withDb(server.dbPath, db => {
    const row = db.prepare('select doc from workspaces where slug = ?').get('acme');
    const doc = JSON.parse(row.doc);
    const t = doc.data.tasks.find(x => x.id === 't_open');
    t.timeEntries = [
      { id: 'ok1', memberId: memberMid, minutes: 60, date: '2026-01-15', note: 'historic', created: 1, updated: 1 },
      { junk: true }, // malformed row — dropped, read never fails
      { id: 'bad minutes', memberId: memberMid, minutes: 9999, date: '2026-01-15', created: 1, updated: 1 }, // dropped
      { id: 'bad date', memberId: memberMid, minutes: 30, date: 'not-a-date', created: 1, updated: 1 }, // dropped
      { id: 'extra', memberId: memberMid, minutes: 30, date: '2026-02-14', note: '', smuggled: 'field', created: 1, updated: 1 }, // unknown field stripped
    ];
    db.prepare('update workspaces set doc = ? where slug = ?').run(JSON.stringify(doc), 'acme');
  });
  const fresh = (await viewer.get('/api/workspaces/acme')).data.doc.data.tasks.find(x => x.id === 't_open');
  assert.equal(fresh.timeEntries.length, 2, 'malformed rows dropped');
  assert.deepEqual(
    fresh.timeEntries.map(e => e.id),
    ['ok1', 'extra'],
  );
  assert.equal(fresh.timeEntries[0].date, '2026-01-15', 'a historical date is never compared against the reader’s today');
  assert.equal(fresh.timeEntries[0].memberId, memberMid, 'attribution survives');
  assert.equal(
    JSON.stringify(fresh.timeEntries[1]),
    JSON.stringify({ id: 'extra', memberId: memberMid, minutes: 30, date: '2026-02-14', note: '', created: 1, updated: 1 }),
    'unknown fields stripped, canonical shape',
  );
  assert.ok(isTimeDate('2028-02-29') && !isTimeDate('2027-02-29'), 'the calendar predicate knows leap days');
});
