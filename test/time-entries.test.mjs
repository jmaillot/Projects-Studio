/* =====================================================================
   Phase 143 (143-01 T1) — the authorized round trip, over real HTTP.

   A signed-in member adds a 90-minute entry on an editable DONE task
   through the revisioned document PUT (no new endpoint), and a fresh
   document GET serves the saved entry attributed to the actor. The
   display value is then computed from the GET result with the shipped
   shared helpers (effectiveMinutes / fmtMinutes). Malformed authorized
   input returns a keyed 400 and rolls back; the T1 slice persists ROOT
   ADDITIONS only — every other incoming time mutation is stripped and
   the stored time data survives byte-identical.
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
    { id: 't_done', project: 'p_t', title: 'Shipped work', status: 'done', labels: [], subtasks: [{ id: 's_a', parentId: null, position: 0, title: 'Part A', done: true }] },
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

  const [invV] = (await owner.post('/api/workspaces/acme/invites', { emails: ['viewer@test.local'], role: 'viewer', scope: { projects: ['p_t'] } })).data.invites;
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
    { rows: [{ minutes: 30, id: 'dup_new_1', date: todayParis() }, { minutes: 45, id: 'dup_new_1', date: todayParis() }], code: 'timeEntryInvalid', why: 'duplicate incoming identity' },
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

test('(e) the T1 slice strips unhandled incoming time mutations', async () => {
  // An EDIT of the stored row is held — the stored minutes survive.
  let live = (await member.get('/api/workspaces/acme')).data;
  let doc = structuredClone(live.doc);
  let t = doc.data.tasks.find(x => x.id === 't_done');
  t.timeEntries = [{ ...t.timeEntries[0], minutes: 120 }];
  assert.equal((await member.put('/api/workspaces/acme', { revision: live.revision, doc })).status, 200);
  assert.equal(storedTask('t_done').timeEntries[0].minutes, 90, 'an incoming edit never replaces stored time in T1');

  // A DELETION request (present empty array) is held too.
  live = (await member.get('/api/workspaces/acme')).data;
  doc = structuredClone(live.doc);
  doc.data.tasks.find(x => x.id === 't_done').timeEntries = [];
  assert.equal((await member.put('/api/workspaces/acme', { revision: live.revision, doc })).status, 200);
  assert.equal(storedTask('t_done').timeEntries.length, 1, 'an empty array does not delete stored time in T1');

  // A SUBTASK-level addition is held: the flat subtask row carries no entries.
  live = (await member.get('/api/workspaces/acme')).data;
  doc = structuredClone(live.doc);
  doc.data.tasks.find(x => x.id === 't_done').subtasks[0].timeEntries = [{ minutes: 15 }];
  assert.equal((await member.put('/api/workspaces/acme', { revision: live.revision, doc })).status, 200);
  assert.ok(!Array.isArray(storedTask('t_done').subtasks[0].timeEntries), 'subtask-level writes are stripped in T1');

  // An unsafe supplied id is never stored — the server mints its own.
  live = (await member.get('/api/workspaces/acme')).data;
  doc = structuredClone(live.doc);
  doc.data.tasks.find(x => x.id === 't_open').timeEntries = [{ id: 'bad id!!', minutes: 45, date: todayParis() }];
  assert.equal((await member.put('/api/workspaces/acme', { revision: live.revision, doc })).status, 200);
  const row = storedTask('t_open').timeEntries[0];
  assert.notEqual(row.id, 'bad id!!');
  assert.match(row.id, /^[A-Za-z0-9_-]{1,64}$/, 'a minted id is a bounded opaque safe token');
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
  assert.equal(JSON.stringify(fresh.timeEntries[1]), JSON.stringify({ id: 'extra', memberId: memberMid, minutes: 30, date: '2026-02-14', note: '', created: 1, updated: 1 }), 'unknown fields stripped, canonical shape');
  assert.ok(isTimeDate('2028-02-29') && !isTimeDate('2027-02-29'), 'the calendar predicate knows leap days');
});
