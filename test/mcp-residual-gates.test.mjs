/* MCP residual-gate suite (Phase 185, SEC-06): real server, real SQLite,
   real visibility fixture. Pins the two HIGH residual findings of
   185-RESEARCH.md:

   - MED-01 / Red-MED-01 (SC1): an archived workspace freezes EVERY MCP path
     — POST initialize, POST tools/call on a pre-archive session, GET SSE,
     DELETE — with HTTP 403 `{ error: 'This workspace is archived', code:
     'mcpWorkspaceArchived' }`, refused inside authenticate() so every current
     and future verb is frozen at once. REST parity ordering (401
     existence/membership refusal FIRST, 403 archived SECOND) and unarchive
     restoring the SAME bearer key are both pinned. Plus the MED-03 slim-half
     static pin: authenticate selects only `id, slug, name, color, archived`
     from workspaces so no request loads the workspace document into ctx.ws.

   - MED-02 / Red-MED-02 (SC2): `list_activity` / `list_notifications` /
     `list_labels` stop disclosing hidden-private-project rows for a member
     actor — rows whose `project` is hidden AND rows whose `task` belongs to
     a hidden project (task-only rows with project null included), filtered
     BEFORE the limit slice, with `list_labels` counting only visibleTasks.
     Admin mirror drift is pinned as documented residue, never "fixed".

   Fixture: test/helpers/visibility-fixture.mjs (D-50-5 actor matrix, reused
   not re-derived). Helpers are deliberately duplicated in-file (D-128-4 —
   never imported from another test file). No mocks. */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { after, before, test } from 'node:test';
import { login, startServer, withDb } from './helpers/server.mjs';
import { DatabaseSync } from 'node:sqlite';
import { createVisibilityFixtureDb, VIS_PASSWORD, VIS_WS } from './helpers/visibility-fixture.mjs';

const RPC_ID = { n: 0 };
const INIT_PARAMS = { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'mcp-residual-gates-test', version: '0.0.0' } };

/* D-128-4: helpers are per-base (Task 1's tracer cell owns a dedicated fixture
   server; the MED-02 cells share a module-level one). Never imported. */
const mcpPost = (base, key, body, session) =>
  fetch(`${base}/mcp`, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      accept: 'application/json, text/event-stream',
      ...(key ? { authorization: `Bearer ${key}` } : {}),
      ...(session ? { 'mcp-session-id': session } : {}),
    },
    body: JSON.stringify(body),
  });

const rpc = async (base, key, method, params, session) => {
  const res = await mcpPost(base, key, { jsonrpc: '2.0', id: ++RPC_ID.n, method, params }, session);
  if (res.status !== 200) {
    const body = await res.text();
    throw new Error(`${method} → ${res.status} ${body.slice(0, 200)}`);
  }
  const type = res.headers.get('content-type') || '';
  const id = RPC_ID.n;
  let data;
  if (type.includes('text/event-stream')) {
    const raw = await res.text();
    const line = raw
      .split('\n')
      .filter(l => l.startsWith('data:'))
      .map(l => JSON.parse(l.slice(5).trim()))
      .find(m => m.id === id);
    data = line;
  } else {
    data = await res.json();
  }
  return { status: res.status, session: res.headers.get('mcp-session-id'), data };
};

const callTool = async (base, entry, name, args = {}) => {
  const res = await rpc(base, entry.key, 'tools/call', { name, arguments: args }, entry.session);
  assert.equal(res.status, 200);
  const out = res.data?.result;
  const text = out?.content?.[0]?.text;
  let data;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    /* Tool errors carry the plain-text message, not JSON. */
    data = text;
  }
  return { isError: !!out?.isError, data, text };
};

/* ------------------- MED-01: dedicated tracer fixture ------------------- */
/* Pre-boot patch: u_owner becomes an instance admin so the operator archive
   route (`isInstanceAdmin` gate) accepts the operator session. The workspaces
   table has NO `archived` column until boot's ensureColumn — archive through
   the operator route, never a pre-boot write. */
const patchOperator = dbPath => {
  const db = new DatabaseSync(dbPath);
  try {
    db.prepare("update users set is_instance_admin = 1 where id = 'u_owner'").run();
  } finally {
    db.close();
  }
};

test('Red-MED-01 [T-185-01] archived workspace freezes every MCP path (initialize, tools/call, GET SSE, DELETE) and unarchive restores the same key', async () => {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'projects-mcp-resid-arch-'));
  let archServer;
  try {
    createVisibilityFixtureDb(tempDir);
    patchOperator(path.join(tempDir, 'projects.db'));
    archServer = await startServer({ dataDir: tempDir });

    const op = await login(archServer.base, 'owner@visfix.local', VIS_PASSWORD);
    assert.equal(op.status, 200, 'operator signs in');
    const member = await login(archServer.base, 'plain@visfix.local', VIS_PASSWORD);
    assert.equal(member.status, 200, 'member signs in');
    const keyRes = await member.client.post('/api/keys', { label: 'resid-arch', scope: 'write', workspaceId: VIS_WS.id, days: 90 });
    assert.equal(keyRes.status, 201, 'member mints a write key');
    const key = keyRes.data.key;

    /* Control (pre-archive): the key works end-to-end. */
    const init1 = await rpc(archServer.base, key, 'initialize', INIT_PARAMS, null);
    assert.equal(init1.status, 200, 'pre-archive initialize succeeds');
    const sid = init1.session;
    assert.ok(sid, 'session id header on initialize');
    const list1 = await rpc(archServer.base, key, 'tools/call', { name: 'list_projects', arguments: {} }, sid);
    assert.equal(list1.status, 200, 'pre-archive tools/call succeeds');

    /* Archive once (operator throttle 5/15min — exactly one archive +
       one unarchive cycle, never more). */
    const archRes = await op.client.post(`/api/auth/operator/workspaces/${VIS_WS.id}/archive`);
    assert.equal(archRes.status, 200, 'operator archives the workspace');

    const refusal = { error: 'This workspace is archived', code: 'mcpWorkspaceArchived' };

    /* (a) POST initialize (no session). */
    const init2 = await mcpPost(archServer.base, key, { jsonrpc: '2.0', id: ++RPC_ID.n, method: 'initialize', params: INIT_PARAMS }, null);
    assert.equal(init2.status, 403, 'initialize is frozen on an archived workspace');
    assert.deepEqual(await init2.json(), refusal);

    /* (b) POST tools/call on the PRE-ARCHIVE session. */
    const call2 = await mcpPost(
      archServer.base,
      key,
      { jsonrpc: '2.0', id: ++RPC_ID.n, method: 'tools/call', params: { name: 'list_projects', arguments: {} } },
      sid,
    );
    assert.equal(call2.status, 403, 'tools/call on a pre-archive session is frozen');
    assert.deepEqual(await call2.json(), refusal);

    /* (c) GET /mcp (SSE) with the pre-archive session. */
    const get2 = await fetch(`${archServer.base}/mcp`, {
      method: 'GET',
      headers: { accept: 'text/event-stream', authorization: `Bearer ${key}`, 'mcp-session-id': sid },
    });
    assert.equal(get2.status, 403, 'GET SSE is frozen on an archived workspace');
    assert.deepEqual(await get2.json(), refusal);

    /* (d) DELETE /mcp with the pre-archive session. */
    const del2 = await fetch(`${archServer.base}/mcp`, {
      method: 'DELETE',
      headers: { authorization: `Bearer ${key}`, 'mcp-session-id': sid },
    });
    assert.equal(del2.status, 403, 'DELETE is frozen on an archived workspace');
    assert.deepEqual(await del2.json(), refusal);

    /* Unarchive restores the SAME bearer key — no re-creation (authenticate
       re-reads the workspace row per request; no caching). */
    const unRes = await op.client.post(`/api/auth/operator/workspaces/${VIS_WS.id}/unarchive`);
    assert.equal(unRes.status, 200, 'operator unarchives the workspace');
    const init3 = await rpc(archServer.base, key, 'initialize', INIT_PARAMS, null);
    assert.equal(init3.status, 200, 'the SAME key works again after unarchive');
  } finally {
    await archServer?.stop();
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
});

/* MED-03 slim half (static source pin): authenticate must select ONLY the
   five columns — the workspace document is never loaded into ctx.ws, so a
   session registry entry built from ctx retains no document copy. Positive
   assertions only (no bare count-grep on the unfiltered file). */
test('MED-03 [T-185-01] static pin: authenticate selects id, slug, name, color, archived and refuses archived with mcpWorkspaceArchived', () => {
  const src = fs.readFileSync(path.join(import.meta.dirname, '..', 'mcp.js'), 'utf8');
  const start = src.indexOf('async function authenticate(');
  const end = src.indexOf('function fail(', start);
  assert.ok(start !== -1 && end !== -1, 'authenticate region found in mcp.js');
  const region = src.slice(start, end);
  assert.ok(
    region.includes('select id, slug, name, color, archived from workspaces where id = ?'),
    'authenticate uses the five-column workspace select — `archived` MUST be in it (undefined === 1 would silently disable the gate)',
  );
  assert.ok(region.includes("code: 'mcpWorkspaceArchived'"), 'authenticate refuses archived workspaces with the mcpWorkspaceArchived code');
  /* The session registry still stores ctx directly — the slim ctx.ws IS what
     is retained (no document copy reaches the registry entry). */
  assert.ok(src.includes('sessions.set(session, { ctx, scope: ctx.scope'), 'registry entry stores ctx directly (slim ctx.ws retained)');
});

/* ------------------ MED-02: shared projection fixture ------------------- */
/* A lazily-shared, NEVER-archived fixture server for the projection-redaction
   cells. Pre-boot patch seeds the raw stored rows in stored order (newest
   first) — the order matters for the limit-before-filter pin:
   activity: a_hidden(at 4, p_hidden) → a_taskonly(at 3, project null,
   task t_hidden) → a_visible(at 2, p_open) → a_ghost(at 1, unknown task id,
   p_open) → a_arch(at 0.9, p_arch) → a_deletedproj(at 0.8, unknown project
   id p_gone). notifs: n_hidden(at 4) → n_taskonly(at 3, project null) →
   n_visible(at 1) → n_arch(at 0.7, p_arch). Labels: t_mshare
   (p_membershare, visible to m_plain) and t_hidden (p_hidden) both carry
   ['security']; t_open carries []; t_arch (p_arch) carries ['archivedlbl'].

   [185-REVIEW WR-01] p_arch is a PUBLIC project seeded with `archived: true`
   (the stored-doc project-archive shape, server.js TIME_ERR.archived cell)
   and p_gone is an id with NO stored project row — both must stay visible
   through the row filters (redactDoc keeps whatever is not hidden-private). */
let server;
let tempDir;
const keys = {}; // mid → { key, session }

const seedProjections = dbPath => {
  const db = new DatabaseSync(dbPath);
  try {
    const row = db.prepare('select doc from workspaces where id = ?').get(VIS_WS.id);
    const doc = JSON.parse(row.doc);
    doc.data.activity = [
      { verb: 'updated', by: 'm_admin', task: 't_hidden', project: 'p_hidden', at: 4 },
      { verb: 'commented', by: 'm_admin', task: 't_hidden', project: null, at: 3 },
      { verb: 'updated', by: 'm_plain', task: 't_open', project: 'p_open', at: 2 },
      { verb: 'updated', by: 'm_admin', task: 't_ghost', project: 'p_open', at: 1 },
      /* [185-REVIEW WR-01] Archived-project row + unknown-project row — both
         KEPT (redactDoc keeps whatever is not hidden-private). Stored
         newest-first order preserved (0.9/0.8 after 1). */
      { verb: 'updated', by: 'm_plain', task: 't_arch', project: 'p_arch', at: 0.9 },
      { verb: 'updated', by: 'm_plain', task: null, project: 'p_gone', at: 0.8 },
    ];
    doc.data.notifs = [
      { to: 'u_plain', type: 'mention', task: 't_hidden', project: 'p_hidden', snippet: 'secret hidden', at: 4 },
      { to: 'u_plain', type: 'mention', task: 't_hidden', project: null, snippet: 'secret task only', at: 3 },
      { to: 'u_plain', type: 'mention', task: 't_open', project: 'p_open', snippet: 'open hello', at: 1 },
      /* [185-REVIEW WR-01] Archived-project notif — KEPT (redactDoc parity). */
      { to: 'u_plain', type: 'mention', task: 't_arch', project: 'p_arch', snippet: 'archived hello', at: 0.7 },
    ];
    const task = id => doc.data.tasks.find(t => t.id === id);
    task('t_mshare').labels = ['security'];
    task('t_hidden').labels = ['security'];
    task('t_open').labels = [];
    /* [185-REVIEW WR-01] The archived project + its task: the task's label
       must still count for members once the archived term leaves the filter. */
    doc.data.projects.push({
      id: 'p_arch',
      key: 'arch',
      name: 'Archived',
      private: false,
      members: [],
      lead: null,
      teams: [],
      status: 'archived',
      archived: true,
      perms: {},
    });
    doc.data.tasks.push({ id: 't_arch', project: 'p_arch', title: 'Archived task', status: 'todo', subtasks: [], labels: ['archivedlbl'] });
    db.prepare('update workspaces set doc = ? where id = ?').run(JSON.stringify(doc), VIS_WS.id);
  } finally {
    db.close();
  }
};

before(async () => {
  tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'projects-mcp-resid-proj-'));
  createVisibilityFixtureDb(tempDir);
  seedProjections(path.join(tempDir, 'projects.db'));
  server = await startServer({ dataDir: tempDir });
  for (const [mid, email] of [
    ['m_plain', 'plain@visfix.local'],
    ['m_admin', 'admin@visfix.local'],
  ]) {
    const session = await login(server.base, email, VIS_PASSWORD);
    assert.equal(session.status, 200, `${mid} signs in`);
    const keyRes = await session.client.post('/api/keys', { label: `resid-${mid}`, scope: 'write', workspaceId: VIS_WS.id, days: 90 });
    assert.equal(keyRes.status, 201, `${mid} mints a write key`);
    const key = keyRes.data.key;
    const init = await rpc(server.base, key, 'initialize', INIT_PARAMS, null);
    assert.equal(init.status, 200, `${mid} handshake succeeds`);
    await mcpPost(server.base, key, { jsonrpc: '2.0', method: 'notifications/initialized' }, init.session);
    keys[mid] = { key, session: init.session };
  }
});

after(async () => {
  await server?.stop();
  if (tempDir) fs.rmSync(tempDir, { recursive: true, force: true });
});

const proj = (mid, name, args = {}) => callTool(server.base, keys[mid], name, args);

/* list_activity rows expose no `id` — identify rows by seeded distinguishing
   fields (task/project/at). list_notifications seeds carry no ids either —
   identify by snippet/task/at. */

test('Red-MED-02a [T-185-01]: list_activity drops hidden-project rows AND task-only hidden rows for a member', async () => {
  const { isError, data } = await proj('m_plain', 'list_activity', { limit: 100 });
  assert.equal(isError, false);
  const rows = data?.activity || [];
  assert.ok(
    rows.some(r => r.task === 't_open' && r.project === 'p_open' && r.at === 2),
    'visible row present',
  );
  assert.ok(!rows.some(r => r.at === 4), 'hidden-project row (at 4) dropped');
  assert.ok(!rows.some(r => r.at === 3), 'task-only hidden row (at 3, project null) dropped');
  assert.ok(!rows.some(r => r.project === 'p_hidden'), 'no p_hidden project field anywhere');
  assert.ok(!rows.some(r => r.task === 't_hidden'), 'no t_hidden task field anywhere');
  const s = JSON.stringify({ isError, data });
  assert.ok(!s.includes('p_hidden'), 'serialized response free of p_hidden');
  assert.ok(!s.includes('t_hidden'), 'serialized response free of t_hidden');
});

test('Red-MED-02b [T-185-01]: list_activity filters BEFORE the limit slice — a hidden row never consumes the limit slot', async () => {
  const { isError, data } = await proj('m_plain', 'list_activity', { limit: 1 });
  assert.equal(isError, false);
  const rows = data?.activity || [];
  assert.equal(rows.length, 1, 'exactly one row');
  assert.equal(rows[0].task, 't_open');
  assert.equal(rows[0].project, 'p_open');
  assert.equal(rows[0].at, 2, 'the FIRST VISIBLE row — the stored newest row is hidden and must not take the slot');
});

test('Red-MED-02c [T-185-01]: list_notifications drops hidden-project and task-only hidden rows; limit 1 returns the visible row', async () => {
  const { isError, data } = await proj('m_plain', 'list_notifications', { limit: 100 });
  assert.equal(isError, false);
  const rows = data?.notifications || [];
  assert.ok(
    rows.some(r => r.snippet === 'open hello' && r.task === 't_open' && r.project === 'p_open'),
    'visible notification present',
  );
  assert.ok(!rows.some(r => r.snippet === 'secret hidden'), 'hidden-project snippet dropped');
  assert.ok(!rows.some(r => r.snippet === 'secret task only'), 'task-only hidden snippet dropped');
  assert.ok(!rows.some(r => r.at === 4), 'no at-4 row');
  assert.ok(!rows.some(r => r.at === 3), 'no at-3 row');
  const s = JSON.stringify({ isError, data });
  assert.ok(!s.includes('secret hidden'), 'serialized response free of secret hidden');
  assert.ok(!s.includes('secret task only'), 'serialized response free of secret task only');
  const one = await proj('m_plain', 'list_notifications', { limit: 1 });
  const oneRows = one.data?.notifications || [];
  assert.equal(oneRows.length, 1, 'exactly one row at limit 1');
  assert.equal(oneRows[0].snippet, 'open hello', 'the visible row — a hidden row must not consume the limit slot');
});

test('Red-MED-02d [T-185-01]: list_labels counts only over visibleTasks for a member', async () => {
  const { isError, data } = await proj('m_plain', 'list_labels', {});
  assert.equal(isError, false);
  const security = (data?.labels || []).find(l => l.id === 'security');
  assert.ok(security, 'security label in catalog');
  assert.equal(security.count, 1, 'only t_mshare counts — the hidden task must not be tallied');
});

/* Positive/residue cells — pass pre- AND post-fix. */

test('Residue [T-185-01]: m_admin list_labels security count is 2 — admin mirror drift pinned, NOT browser parity', async () => {
  /* canReadProject grants admins/owners everything (pinned drift,
     test/mcp.test.mjs:1367-1376) — do NOT assert browser parity for admins. */
  const { isError, data } = await proj('m_admin', 'list_labels', {});
  assert.equal(isError, false);
  const security = (data?.labels || []).find(l => l.id === 'security');
  assert.equal(security?.count, 2, 'admin sees both labelled tasks (documented mirror residue)');
});

test('Control [T-185-01]: m_plain get_task on a hidden task answers the not-found shape (pre-fix parity control)', async () => {
  const { isError, text } = await proj('m_plain', 'get_task', { id: 't_hidden' });
  assert.equal(isError, true, 'hidden task refuses');
  assert.equal(text, 'Task not found: t_hidden', 'hidden ≡ nonexistent — existing refusal text');
});

test('Control [T-185-01]: unknown/deleted task id in activity is kept for a member (redactDoc parity)', async () => {
  /* t_ghost has no stored task row — hiddenTaskIds only covers tasks whose
     stored project is hidden, so an unknown id is NOT dropped. */
  const { isError, data } = await proj('m_plain', 'list_activity', { limit: 100 });
  assert.equal(isError, false);
  const rows = data?.activity || [];
  assert.ok(
    rows.some(r => r.task === 't_ghost' && r.project === 'p_open' && r.at === 1),
    'ghost-task row kept',
  );
});

/* ------------------- WR-01 cells (redactDoc parity fixes) ---------------- */

test('WR-01 [T-185-01]: archived-project activity rows stay visible for a member (redactDoc parity)', async () => {
  /* redactDoc hides only hidden-private projects — archived projects stay
     served, so their history must stay visible (the pre-fix visibleRow
     reused readableProjectIds' `!p.archived` term and dropped it). */
  const { isError, data } = await proj('m_plain', 'list_activity', { limit: 100 });
  assert.equal(isError, false);
  const rows = data?.activity || [];
  assert.ok(
    rows.some(r => r.task === 't_arch' && r.project === 'p_arch' && r.at === 0.9),
    'archived-project activity row kept for m_plain',
  );
  assert.ok(
    rows.some(r => r.project === 'p_arch' && r.projectName === 'Archived'),
    'archived project name resolves',
  );
});

test('WR-01 [T-185-01]: unknown/deleted project id in activity is kept for a member (redactDoc parity)', async () => {
  /* p_gone has no stored project row — hiddenProjects never contains it,
     so the row is kept (the pre-fix `ok.has` term dropped it asymmetrically
     against the kept unknown-task cell above). */
  const { isError, data } = await proj('m_plain', 'list_activity', { limit: 100 });
  assert.equal(isError, false);
  const rows = data?.activity || [];
  assert.ok(
    rows.some(r => r.project === 'p_gone' && r.at === 0.8),
    'deleted-project activity row kept',
  );
  assert.equal(rows.find(r => r.project === 'p_gone')?.projectName, null, 'no stored project — name resolves null');
});

test('WR-01 [T-185-01]: archived-project notification rows stay visible for a member', async () => {
  const { isError, data } = await proj('m_plain', 'list_notifications', { limit: 100 });
  assert.equal(isError, false);
  const rows = data?.notifications || [];
  assert.ok(
    rows.some(r => r.snippet === 'archived hello' && r.task === 't_arch' && r.project === 'p_arch'),
    'archived-project notif row kept for m_plain',
  );
});

test('WR-01 [T-185-01]: a row whose task points at a hidden project still drops (corrected predicate)', async () => {
  /* The corrected hiddenRowFilter keeps the hidden-task term: t_hidden's
     stored project p_hidden is hidden-private for m_plain, so both the
     p_hidden row and the project-null/t_hidden row stay dropped. */
  const act = await proj('m_plain', 'list_activity', { limit: 100 });
  assert.equal(act.isError, false);
  assert.ok(!act.data.activity.some(r => r.at === 4 || r.at === 3), 'hidden-project and hidden-task rows still dropped');
  const notif = await proj('m_plain', 'list_notifications', { limit: 100 });
  assert.equal(notif.isError, false);
  const s = JSON.stringify(notif.data);
  assert.ok(!s.includes('secret hidden') && !s.includes('secret task only'), 'hidden notif snippets still dropped');
});

test('WR-01 [T-185-01]: list_labels counts an archived-project task for a member (redactDoc parity)', async () => {
  /* t_arch (p_arch, archived) carries ['archivedlbl'] — not in the catalog,
     so it lands in `other`. The pre-fix visibleTasks funnel dropped it
     (archived-project term); the corrected count includes it. */
  const { isError, data } = await proj('m_plain', 'list_labels', {});
  assert.equal(isError, false);
  const security = (data?.labels || []).find(l => l.id === 'security');
  assert.equal(security?.count, 1, 'security count unchanged — hidden task still not tallied');
  assert.equal(data.other, 1, 'archived-project task label tallied in `other`');
});

/* ------------------------- MED-03: session cap -------------------------- */
/* Dedicated fresh plain server (own temp dir, stop + rm in finally) — the
   cap cell spends 35 requests on keyA in one window, far below the 60/min
   per-key rate limit but well past every other suite's usage; it must never
   share a server (rate-limit budget + registry state are per server).
   Rate budget on keyA: 32 initialize + 1 refusal + 1 DELETE + 1 re-init
   = 35 of the 60/min per-key window. */
test('Red-MED-03a [T-185-05] per-key session cap: 33rd initialize answers 429 JSON-RPC -32000 with no session header; another key still initializes; DELETE frees a slot', async () => {
  const capDir = fs.mkdtempSync(path.join(os.tmpdir(), 'projects-mcp-resid-cap-'));
  let capServer;
  try {
    capServer = await startServer({ dataDir: capDir });
    const owner = await login(capServer.base, 'owner@test.local', 'owner-password-1');
    assert.equal(owner.status, 200, 'owner signs in');
    const wss = await owner.client.get('/api/workspaces');
    const wsId = wss.data.workspaces[0].id;

    const keyA = (await owner.client.post('/api/keys', { label: 'cap-a', scope: 'write', workspaceId: wsId, days: 90 })).data.key;
    const keyB = (await owner.client.post('/api/keys', { label: 'cap-b', scope: 'write', workspaceId: wsId, days: 90 })).data.key;
    assert.ok(keyA && keyB, 'two write keys minted');

    /* 32 x initialize on keyA — each 200 with a minted session id. */
    const sessionIds = [];
    for (let i = 0; i < 32; i++) {
      const res = await mcpPost(capServer.base, keyA, { jsonrpc: '2.0', id: ++RPC_ID.n, method: 'initialize', params: INIT_PARAMS }, null);
      assert.equal(res.status, 200, `initialize #${i + 1} succeeds`);
      const sid = res.headers.get('mcp-session-id');
      assert.ok(sid, `initialize #${i + 1} mints a session id`);
      sessionIds.push(sid);
    }

    /* The 33rd on keyA — the cap bite. Distinct from the rate-limit 429:
       JSON-RPC error body (code -32000), NO mcp-session-id header. */
    const over = await mcpPost(capServer.base, keyA, { jsonrpc: '2.0', id: ++RPC_ID.n, method: 'initialize', params: INIT_PARAMS }, null);
    assert.equal(over.status, 429, '33rd initialize is refused with 429');
    const body = await over.json();
    assert.equal(body.error?.code, -32000, 'JSON-RPC error code -32000 (not the mcpTooManyRequests shape)');
    assert.equal(body.error?.message, 'Too many MCP sessions for this API key');
    assert.equal(over.headers.get('mcp-session-id'), null, 'no session minted on refusal');

    /* Per-key, never global: a second key still initializes. */
    const other = await mcpPost(capServer.base, keyB, { jsonrpc: '2.0', id: ++RPC_ID.n, method: 'initialize', params: INIT_PARAMS }, null);
    assert.equal(other.status, 200, 'another key still initializes (per-key cap, not global)');
    assert.ok(other.headers.get('mcp-session-id'), 'the other key mints a session');

    /* DELETE one of keyA's sessions → 200, then a fresh initialize on keyA
       succeeds again — the freed slot is reusable. */
    const del = await fetch(`${capServer.base}/mcp`, {
      method: 'DELETE',
      headers: { authorization: `Bearer ${keyA}`, 'mcp-session-id': sessionIds[0] },
    });
    assert.equal(del.status, 200, 'DELETE closes one of keyA sessions');
    const reinit = await mcpPost(capServer.base, keyA, { jsonrpc: '2.0', id: ++RPC_ID.n, method: 'initialize', params: INIT_PARAMS }, null);
    assert.equal(reinit.status, 200, 'fresh initialize succeeds after DELETE freed a slot');
    assert.ok(reinit.headers.get('mcp-session-id'), 'the freed slot mints a session again');
  } finally {
    await capServer?.stop();
    fs.rmSync(capDir, { recursive: true, force: true });
  }
});

/* --------------------- MED-03: per-user key cap ------------------------- */
/* Dedicated fresh plain server. The cap value is HARDCODED (64) rather than
   imported from mcp.js — a pre-fix import of the not-yet-exported constant
   would crash the whole file at load time and hide the red bite. */
test('Red-MED-03b [T-185-06] per-user active API-key cap: 65th creation answers 409 tooManyKeys; expired rows do not count; revocation frees a slot', async () => {
  const keyDir = fs.mkdtempSync(path.join(os.tmpdir(), 'projects-mcp-resid-keycap-'));
  let keyServer;
  try {
    keyServer = await startServer({ dataDir: keyDir });
    const owner = await login(keyServer.base, 'owner@test.local', 'owner-password-1');
    assert.equal(owner.status, 200, 'owner signs in');
    const wss = await owner.client.get('/api/workspaces');
    const wsId = wss.data.workspaces[0].id;

    const body = { label: 'cap-key', scope: 'read', workspaceId: wsId, days: 30 };
    /* 64 x 201 — the cap is NOT reached yet (labels must be unique? no —
       labels repeat freely; uniqueness lives on key_hash). */
    for (let i = 0; i < 64; i++) {
      const res = await owner.client.post('/api/keys', { ...body, label: `cap-${i}` });
      assert.equal(res.status, 201, `key creation #${i + 1} succeeds`);
    }

    /* The 65th — the cap bite. 400/403 validation refusals stay first: this
       request is fully valid, so only the cap can refuse it. */
    const over = await owner.client.post('/api/keys', { ...body, label: 'cap-over' });
    assert.equal(over.status, 409, '65th active key refused with 409');
    assert.equal(over.data.code, 'tooManyKeys', 'new wire code tooManyKeys');
    assert.ok(over.data.error && typeof over.data.error === 'string' && over.data.error.length > 0, 'readable refusal message');

    /* An EXPIRED key row does not count toward the cap — still 409. Every
       NOT NULL column of api_keys (server.js schema) is filled; expires_at
       is one day in the past; revoked_at stays null. */
    withDb(keyServer.dbPath, db => {
      const row = db.prepare('select user_id from api_keys limit 1').get();
      const now = Date.now();
      db.prepare('insert into api_keys (id, user_id, workspace_id, label, key_hash, prefix, scope, created_at, expires_at) values (?,?,?,?,?,?,?,?,?)').run(
        'k_cap_expired',
        row.user_id,
        wsId,
        'cap-expired',
        'cap_expired_unique_hash',
        'psk_cap_exp',
        'read',
        now,
        now - 86400000,
      );
    });
    const over2 = await owner.client.post('/api/keys', { ...body, label: 'cap-over-2' });
    assert.equal(over2.status, 409, 'still 409 — the expired row does not free a slot');

    /* Revoking one LIVE key frees a slot → creation succeeds again. */
    const revokeId = dbQueryKeyId(keyServer.dbPath, 'cap-0');
    const rev = await owner.client.del(`/api/keys/${revokeId}`);
    assert.equal(rev.status, 200, 'one live key revoked');
    const ok = await owner.client.post('/api/keys', { ...body, label: 'cap-freed' });
    assert.equal(ok.status, 201, 'creation succeeds again after a revocation freed a slot');
  } finally {
    await keyServer?.stop();
    fs.rmSync(keyDir, { recursive: true, force: true });
  }
});

/* withDb is sync (fn receives the DatabaseSync) — a tiny sync wrapper keeps
   the cell above flat without importing driver internals elsewhere. */
function dbQueryKeyId(dbPath, label) {
  let id;
  withDb(dbPath, db => {
    id = db.prepare('select id from api_keys where label = ? and revoked_at is null').get(label)?.id;
  });
  assert.ok(id, `live key with label "${label}" found for revocation`);
  return id;
}
