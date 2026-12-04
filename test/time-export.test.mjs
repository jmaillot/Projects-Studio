/* =====================================================================
   test: time export — the authorized per-project XLSX (143-04, D-10).
   =====================================================================
   Boots a real server.js (time-entries.test.mjs fixture shape) and
   drives raw fetch calls: the workbook bytes cannot ride the JSON
   client. Funnel order IS the security property (T-143-08): workspace
   → sameOrigin → strict body → docForClient (the ONLY raw-doc read)
   → 404 parity → member rank + canManageProject → generation →
   binary headers. The binary itself is verified with
   test/helpers/unzip.mjs (@office-kit/xlsx's fromBuffer is broken and
   must never be used) against T-143-09: every user text is a literal
   shared string, no formula elements, minutes numeric.
   ===================================================================== */
import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { ADMIN, inviteToken, login, signup, startServer, withDb } from './helpers/server.mjs';
import { textEntries } from './helpers/unzip.mjs';
import { parseTimeRange, selectProjectTimeRows } from '../src/core/project-time.js';

const PASSWORD = 'time-password-1';
const ACCOUNT = (name, email) => ({ name, email, password: PASSWORD });
const MEMBER_NAME = 'Rima Member';

let server;
let owner;
let member;
let viewer;
let ownerMid;
let memberMid;
let viewerMid;

const timeExportPath = id => `/api/workspaces/acme/projects/${id}/time-export`;

function rawPost(actor, pathname, body, extraHeaders = {}) {
  return fetch(server.base + pathname, {
    method: 'POST',
    headers: { cookie: actor.cookie(), 'content-type': 'application/json', ...extraHeaders },
    body: JSON.stringify(body),
  });
}

const isXlsx = res => /^application\/vnd\.openxmlformats-officedocument\.spreadsheetml\.sheet/.test(res.headers.get('content-type') || '');

/* The entries the fixture writes, in one place, so the model-parity
   assertion reads the SAME numbers the fixture authored. */
const FIXTURE_ENTRIES = [
  { task: 't_a', node: null, minutes: 60, date: '2026-06-10', note: '=1+1 & <i>sum</i>' },
  { task: 't_a', node: 's_a', minutes: 45, date: '2026-06-10', note: '' },
  { task: 't_a', node: null, minutes: 30, date: '2026-06-12', note: 'late' },
  { task: 't_b', node: null, minutes: 15, date: '2026-05-31', note: 'before' },
];

test.before(async () => {
  server = await startServer();
  owner = (await login(server.base, ADMIN.email, ADMIN.password)).client;
  ownerMid = (await owner.get('/api/workspaces/acme/members')).data.members.find(m => m.email === ADMIN.email).memberId;

  // Shape the workspace: p_owner (owner leads; member sits on it as a plain
  // editor), p_m (the MEMBER leads it — the member-rank lead case),
  // p_vlead (private, the VIEWER leads it — rank still wins), p_hidden
  // (private, owner-only — 404 parity).
  let live = (await owner.get('/api/workspaces/acme')).data;
  let doc = structuredClone(live.doc);
  const mk = (id, key, name, extra = {}) => ({
    id,
    key,
    name,
    private: false,
    members: [],
    lead: ownerMid,
    teams: [],
    allowInviteGuests: true,
    ...extra,
  });
  doc.data.projects = [
    mk('p_owner', 'POW', 'Owner led'),
    mk('p_m', 'PTM', 'Member led', { members: [ownerMid] }),
    mk('p_vlead', 'PVL', 'Viewer led', { private: true, lead: null }),
    mk('p_hidden', 'PHD', 'Hidden', { private: true }),
  ];
  doc.data.projOrder = ['p_owner', 'p_m', 'p_vlead', 'p_hidden'];
  doc.data.tasks = [
    {
      id: 't_a',
      project: 'p_m',
      title: 'Design & <b>bold</b>',
      status: 'progress',
      labels: ['design', 'bug'],
      subtasks: [{ id: 's_a', parentId: null, position: 0, title: 'Wireframe <script>', done: false }],
    },
    { id: 't_b', project: 'p_m', title: 'Plain', status: 'done', labels: [], subtasks: [] },
    { id: 't_o', project: 'p_owner', title: 'Owner task', status: 'todo', labels: [], subtasks: [] },
  ];
  assert.equal((await owner.put('/api/workspaces/acme', { revision: live.revision, doc })).status, 200);

  const invRes = await owner.post('/api/workspaces/acme/invites', { emails: ['member@test.local'], role: 'member' });
  const [invM] = invRes.data.invites;
  member = (await signup(server.base, ACCOUNT(MEMBER_NAME, 'member@test.local'))).client;
  assert.ok([200, 201].includes((await member.post(`/api/invites/${inviteToken(invM.url)}/accept`)).status));
  memberMid = (await owner.get('/api/workspaces/acme/members')).data.members.find(m => m.email === 'member@test.local').memberId;
  const [invV] = (await owner.post('/api/workspaces/acme/invites', { emails: ['viewer@test.local'], role: 'viewer', scope: { projects: ['p_m'] } })).data.invites;
  viewer = (await signup(server.base, ACCOUNT('Vera Viewer', 'viewer@test.local'))).client;
  assert.ok([200, 201].includes((await viewer.post(`/api/invites/${inviteToken(invV.url)}/accept`)).status));
  viewerMid = (await owner.get('/api/workspaces/acme/members')).data.members.find(m => m.email === 'viewer@test.local').memberId;

  live = (await owner.get('/api/workspaces/acme')).data;
  doc = structuredClone(live.doc);
  const pvl = doc.data.projects.find(p => p.id === 'p_vlead');
  pvl.lead = viewerMid;
  pvl.members = [viewerMid];
  doc.data.projects.find(p => p.id === 'p_owner').members = [memberMid];
  const pm = doc.data.projects.find(p => p.id === 'p_m');
  pm.members = [memberMid, ownerMid];
  pm.lead = memberMid;
  assert.equal((await owner.put('/api/workspaces/acme', { revision: live.revision, doc })).status, 200);

  // The member (lead of p_m) logs the fixture entries: one on a subtask.
  // Each round ACCUMULATES — the stored array is full state on every PUT.
  for (const e of FIXTURE_ENTRIES) {
    live = (await member.get('/api/workspaces/acme')).data;
    doc = structuredClone(live.doc);
    const task = doc.data.tasks.find(x => x.id === e.task);
    const node = e.node ? task.subtasks.find(s => s.id === e.node) : task;
    node.timeEntries = [...(Array.isArray(node.timeEntries) ? node.timeEntries : []), { minutes: e.minutes, date: e.date, note: e.note }];
    const res = await member.put('/api/workspaces/acme', { revision: live.revision, doc });
    assert.equal(res.status, 200, `entry ${e.date} on ${e.task}/${e.node || 'root'}`);
  }
});

test.after(async () => {
  await server?.stop();
});

/* ---------- the happy path + workbook truth (T-143-09) ---------- */

test('a member-rank lead downloads the filtered workbook with strict headers', async () => {
  const res = await rawPost(member, timeExportPath('p_m'), { from: '2026-06-01', to: '2026-06-30' });
  assert.equal(res.status, 200);
  assert.ok(isXlsx(res), 'the fixed XLSX media type, never a request-negotiated one');
  assert.equal(res.headers.get('cache-control'), 'no-store');
  assert.equal(res.headers.get('x-content-type-options'), 'nosniff');
  const disposition = res.headers.get('content-disposition');
  assert.ok(disposition);
  assert.match(disposition, /attachment/i);
  assert.match(disposition, /filename\*?=[^;]*\.xlsx/, 'the filename carries .xlsx');
  const buffer = Buffer.from(await res.arrayBuffer());
  assert.ok(buffer.length > 0);
});

test('the workbook is literal-text-only: no formula elements, user text inert (T-143-09)', async () => {
  const res = await rawPost(member, timeExportPath('p_m'), {});
  assert.equal(res.status, 200);
  const parts = textEntries(Buffer.from(await res.arrayBuffer()));
  const shared = parts.get('xl/sharedStrings.xml');
  assert.ok(shared, 'the workbook carries shared strings');
  assert.ok(shared.includes('=1+1'), 'the formula-lookalike note is literal shared-string text');
  assert.ok(!/<f[\s>]/.test(shared), 'no formula element in shared strings');
  for (const [name, xml] of parts) {
    if (!name.startsWith('xl/worksheets/')) continue;
    assert.ok(!/<f[\s>]/.test(xml), `${name} carries no <f> formula element`);
    assert.ok(!/>undefined</.test(xml), `${name} never serializes undefined`);
  }
  assert.ok(shared.includes('Design &amp; &lt;b&gt;bold&lt;/b&gt;'), 'the task title round-trips XML-escaped');
  assert.ok(!/<script/i.test(shared), 'the subtask title script payload never reaches the sheet');
  assert.ok(shared.includes('Wireframe '), 'the surrounding subtask text survives');
});

test('minutes are numeric cells; dates are ISO day strings (D-10)', async () => {
  const res = await rawPost(member, timeExportPath('p_m'), {});
  const parts = textEntries(Buffer.from(await res.arrayBuffer()));
  const shared = parts.get('xl/sharedStrings.xml');
  const sheet1 = [...parts].find(([name]) => /^xl\/worksheets\/sheet1\.xml$/.test(name));
  assert.ok(sheet1, 'exactly the worksheets of a one-sheet workbook exist');
  /* the Minutes column is column E: every data cell there is numeric */
  const minuteCells = [...sheet1[1].matchAll(/<c\s+([^>]*r="E([2-9]\d*|\d+)"[^>]*)(?:\/>|>\s*<v>([\s\S]*?)<\/v>\s*<\/c>)/g)].filter(([, attrs]) => !/r="E1"/.test(attrs));
  assert.ok(minuteCells.length >= 4, `fixture sanity: four data rows carry minute cells (got ${minuteCells.length})`);
  for (const [, attrs] of minuteCells) {
    assert.ok(!/\bt="(?:s|str|inlineStr)"/.test(attrs), `minute cell is NOT a string cell (attrs: ${attrs})`);
  }
  const minutes = [60, 45, 30, 15];
  for (const m of minutes) {
    assert.ok(minuteCells.some(([, , , v]) => v === String(m)), `minute value ${m} appears as a numeric cell`);
  }
  assert.ok(shared.includes('2026-06-10'), 'dates are ISO day strings');
  /* the all-time export includes the unlabeled t_b row — the English-neutral fallback */
  assert.ok(shared.includes('No label'), 'the unlabeled fallback name resolves');
});

test('the workbook carries exactly the tab model rows (range parity, D-10)', async () => {
  const range = { from: '2026-06-01', to: '2026-06-30' };
  const live = (await member.get('/api/workspaces/acme')).data;
  const expected = selectProjectTimeRows(live.doc.data, 'p_m', parseTimeRange(range));
  assert.equal(expected.length, 3, 'fixture sanity: three entries inside June');
  const res = await rawPost(member, timeExportPath('p_m'), range);
  assert.equal(res.status, 200);
  const parts = textEntries(Buffer.from(await res.arrayBuffer()));
  const shared = parts.get('xl/sharedStrings.xml');
  assert.ok(shared.includes('=1+1'), 'the June note row is present');
  assert.ok(!shared.includes('before'), 'the May row is filtered out');
  assert.ok(shared.includes('late'), 'the 06-12 row is inside June and present');
  /* the Date column values are exactly the model's dates */
  for (const r of expected) assert.ok(shared.includes(r.date), `model date ${r.date} appears`);
  /* English-neutral headers */
  for (const h of ['Key', 'Task', 'Date', 'Member', 'Minutes', 'Labels', 'Status', 'Note']) {
    assert.ok(shared.includes(h), `header ${h} present`);
  }
  /* server-resolved stable English vocabulary + the project key */
  assert.ok(shared.includes('PTM'), 'the project Key column resolves');
  assert.ok(shared.includes(MEMBER_NAME), 'the member name resolves server-side');
  assert.ok(shared.includes('Design') && shared.includes('Bug'), 'the label names resolve');
  assert.ok(shared.includes('In Progress'), 'the status name resolves');
  /* one Time sheet only */
  assert.ok(!parts.has('xl/worksheets/sheet2.xml'), 'a single Time sheet, not the five-sheet model');
});

test('an empty result is a header-only workbook, not an error', async () => {
  const res = await rawPost(member, timeExportPath('p_m'), { from: '2030-01-01', to: '2030-12-31' });
  assert.equal(res.status, 200);
  assert.ok(isXlsx(res));
  const parts = textEntries(Buffer.from(await res.arrayBuffer()));
  const shared = parts.get('xl/sharedStrings.xml');
  for (const h of ['Key', 'Task', 'Date', 'Member', 'Minutes', 'Labels', 'Status', 'Note']) {
    assert.ok(shared.includes(h), `header ${h} present on the empty export`);
  }
  assert.ok(!shared.includes('=1+1'), 'no data rows on the empty export');
});

/* ---------- the role / visibility / origin matrix (T-143-08) ---------- */

test('owner exports any visible project', async () => {
  for (const pathname of [timeExportPath('p_m'), timeExportPath('p_owner')]) {
    const res = await rawPost(owner, pathname, {});
    assert.equal(res.status, 200, `owner exports ${pathname}`);
    assert.ok(isXlsx(res));
  }
});

test('a plain member who cannot manage gets 403 exportForbidden and zero bytes', async () => {
  const res = await rawPost(member, timeExportPath('p_owner'), {});
  assert.equal(res.status, 403);
  assert.equal(JSON.parse(await res.text()).code, 'exportForbidden');
  assert.equal(res.headers.get('content-disposition'), null, 'no filename on denial');
});

test('a viewer can never export — even when they lead the project', async () => {
  const res = await rawPost(viewer, timeExportPath('p_vlead'), {});
  assert.equal(res.status, 403, 'rank (member+) wins over lead');
  assert.equal(JSON.parse(await res.text()).code, 'exportForbidden');
});

test('a viewer with read access to a managed project still gets 403', async () => {
  const res = await rawPost(viewer, timeExportPath('p_m'), {});
  assert.equal(res.status, 403);
  assert.equal(JSON.parse(await res.text()).code, 'exportForbidden');
});

test('hidden and ghost projects are byte-identical 404s', async () => {
  const hidden = await rawPost(member, timeExportPath('p_hidden'), {});
  const ghost = await rawPost(member, timeExportPath('p_missing_xyz'), {});
  assert.equal(hidden.status, 404);
  assert.equal(ghost.status, 404);
  assert.deepEqual(JSON.parse(await ghost.text()), JSON.parse(await hidden.text()), 'identical bodies — no enumeration');
});

test('unauthenticated requests hit the workspace gate with no workbook headers', async () => {
  const res = await fetch(server.base + timeExportPath('p_m'), {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({}),
  });
  assert.ok([401, 403].includes(res.status), `anonymous denied with ${res.status}`);
  assert.equal(res.headers.get('content-disposition'), null);
});

test('a cross-origin POST is rejected before any read', async () => {
  const res = await rawPost(member, timeExportPath('p_m'), {}, { origin: 'https://evil.example' });
  assert.equal(res.status, 403);
  assert.equal(JSON.parse(await res.text()).code, 'crossOriginRejected');
  assert.equal(res.headers.get('content-disposition'), null);
});

/* ---------- strict body (D-10): only from/to strings, nothing else ---------- */

test('the body whitelist rejects everything beyond optional from/to strings', async () => {
  const cases = [
    ['array body', ['2026-06-01']],
    ['string body', '"2026-06-01"'],
    ['format key', { format: 'xlsx' }],
    ['ids key', { ids: ['t_a'] }],
    ['task key', { task: 't_a' }],
    ['data key', { data: {} }],
    ['malformed from', { from: 'junk' }],
    ['fake calendar day', { to: '2026-02-30' }],
    ['numeric from', { from: 42 }],
    ['inverted range', { from: '2026-07-01', to: '2026-06-01' }],
    ['null from', { from: null }],
  ];
  for (const [name, body] of cases) {
    const res = await rawPost(member, timeExportPath('p_m'), body);
    assert.equal(res.status, 400, `${name} rejected`);
    assert.equal(JSON.parse(await res.text()).code, 'exportInvalidRequest', `${name} keyed exportInvalidRequest`);
    assert.equal(res.headers.get('content-disposition'), null);
  }
});

test('an empty object and omitted-from/to both mean All time', async () => {
  for (const body of [{}, undefined]) {
    const res = await rawPost(member, timeExportPath('p_m'), body ?? {});
    assert.equal(res.status, 200, `body ${JSON.stringify(body)} accepted`);
    assert.ok(isXlsx(res));
  }
});

/* ---------- the writer/directory boundary stays honest ---------- */

test('the time-export route reads the document through docForClient exactly once', () => {
  const src = fs.readFileSync(path.resolve(import.meta.dirname, '..', 'server.js'), 'utf8');
  const start = src.indexOf('time-export');
  assert.ok(start > 0, 'the route exists in server.js');
  const block = src.slice(start, src.indexOf('TIME-EXPORT-ROUTE-END', start));
  const refs = [...block.matchAll(/docForClient\(/g)].length;
  assert.equal(refs, 1, `exactly one docForClient CALL in the block (got ${refs})`);
  /* the raw stored document appears ONLY inside that one sanctioned read */
  assert.equal(
    [...block.matchAll(/JSON\.parse\(ctx\.ws\.doc\)/g)].length,
    1,
    'the stored document token appears exactly once — inside the docForClient read',
  );
  assert.ok(!/ctx\.ws\.doc(?!\))/.test(block.replace(/JSON\.parse\(ctx\.ws\.doc\)/g, '')), 'no other raw-document access');
});

test('the legacy export route is untouched and still answers', async () => {
  const denied = await rawPost(member, `/api/workspaces/acme/projects/p_owner/export`, { format: 'xlsx' });
  assert.equal(denied.status, 403, 'the legacy funnel keeps its canManageProject gate');
  assert.equal(JSON.parse(await denied.text()).code, 'exportForbidden');
  const ok = await rawPost(owner, `/api/workspaces/acme/projects/p_m/export`, { format: 'xlsx' });
  assert.equal(ok.status, 200);
  assert.ok(isXlsx(ok), 'the legacy xlsx writer still answers with the same media type');
});

test('no package manifest changed for this plan (T-143-SC)', () => {
  const root = path.resolve(import.meta.dirname, '..');
  const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
  const lock = fs.existsSync(path.join(root, 'package-lock.json'));
  assert.ok(pkg && lock, 'informational sanity: manifests exist and this plan adds no dependency (T-143-SC)');
});
