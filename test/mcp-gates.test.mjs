/* MCP project-write gate suite (Phase 181, SEC-03): real server, real SQLite,
   real visibility fixture. Pins the two HIGH findings of 181-RESEARCH.md:

   - F-1 / Red-A (SC1): update_project / archive_project / restore_project
     must route through the MCP read-visibility funnel — a write-scoped caller
     who CANNOT READ a private-hidden project must get the exact existing
     `Project not found: <ref>` refusal (hidden ≡ nonexistent, including in
     the error text and including restore's archived-row path).
   - F-2 / Red-B (SC2): `lead` and `teams` on a project the caller reads but
     does not manage are manager-owned (REST pin semantics, server.js:2350) —
     refusal pins stored lead/members/teams, and the implicit member-add at
     the old mcp.js:1045 must NOT fire for a refused caller-chosen lead.

   Fixture: test/helpers/visibility-fixture.mjs (D-50-5 actor matrix, reused
   not re-derived). Helpers are deliberately duplicated in-file (D-128-4 —
   never imported from another test file). No mocks. */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { after, before, test } from 'node:test';
import { login, startServer, withDb } from './helpers/server.mjs';
import { createVisibilityFixtureDb, VIS_PASSWORD, VIS_WS } from './helpers/visibility-fixture.mjs';

let server;
let tempDir;
let sid; // session id per actor, in sessions[mid]
const keys = {}; // mid → { key, session }

const RPC_ID = { n: 0 };
const INIT_PARAMS = { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'mcp-gates-test', version: '0.0.0' } };

const emailOf = mid =>
  ({
    m_owner: 'owner@visfix.local',
    m_admin: 'admin@visfix.local',
    m_plain: 'plain@visfix.local',
    m_team: 'team@visfix.local',
  })[mid];

const mcpPost = async (key, body, session) =>
  fetch(`${server.base}/mcp`, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      accept: 'application/json, text/event-stream',
      ...(key ? { authorization: `Bearer ${key}` } : {}),
      ...(session ? { 'mcp-session-id': session } : {}),
    },
    body: JSON.stringify(body),
  });

const rpc = async (key, method, params, session) => {
  const res = await mcpPost(key, { jsonrpc: '2.0', id: ++RPC_ID.n, method, params }, session);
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

const callTool = async (mid, name, args = {}) => {
  const { key, session } = keys[mid];
  const res = await rpc(key, 'tools/call', { name, arguments: args }, session);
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

/* The stored workspace doc — the ONLY oracle for "byte-identical stored row"
   assertions (never the tool's own echo). */
const storedProjects = () =>
  withDb(server.dbPath, db => {
    const row = db.prepare('select doc from workspaces where id = ?').get(VIS_WS.id);
    return (JSON.parse(row.doc).data.projects || []).filter(p => p?.id);
  });
const storedProject = id => storedProjects().find(p => p.id === id);

const auditRows = action =>
  withDb(server.dbPath, db => db.prepare('select * from audit_log where workspace_id = ? and action = ?').all(VIS_WS.id, action));

before(async () => {
  tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'projects-mcp-gates-'));
  createVisibilityFixtureDb(tempDir);
  server = await startServer({ dataDir: tempDir });
  /* Write-scoped key per actor; per-key budget stays far under the 60/min
     limit (Pitfall 7). */
  for (const mid of ['m_owner', 'm_admin', 'm_plain', 'm_team']) {
    const session = await login(server.base, emailOf(mid), VIS_PASSWORD);
    assert.equal(session.status, 200, `${mid} signs in`);
    const keyRes = await session.client.post('/api/keys', { label: `gates-${mid}`, scope: 'write', workspaceId: VIS_WS.id, days: 90 });
    assert.equal(keyRes.status, 201, `${mid} mints a write key`);
    const key = keyRes.data.key;
    const init = await rpc(key, 'initialize', INIT_PARAMS, null);
    assert.equal(init.status, 200);
    const sidMid = init.session;
    assert.ok(sidMid, 'session id header on initialize');
    await mcpPost(key, { jsonrpc: '2.0', method: 'notifications/initialized' }, sidMid);
    keys[mid] = { key, session: sidMid };
  }
});

after(async () => {
  await server?.stop();
  if (tempDir) fs.rmSync(tempDir, { recursive: true, force: true });
});

/* ------------------------- Red-A cells (SC1) ------------------------- */

test('Red-A1 [T-181-01]: update_project on a hidden project the caller cannot read refuses — implicit member-add attacker cell (ok === false, not-found shape)', async () => {
  /* m_team is NOT on p_hidden's members and shares no team with it
     (D-50-5: p_hidden members=[m_admin], teams=[]). Pre-fix the raw lookup
     lets this call succeed — the failing assertion is ok === false. */
  const { isError, text } = await callTool('m_team', 'update_project', { project: 'p_hidden', name: 'pwned' });
  assert.equal(isError, true, 'update_project must refuse an invisible project');
  assert.equal(text, 'Project not found: p_hidden', 'hidden ≡ nonexistent — the refusal text is the existing not-found shape, never a distinct access message');
  /* The rename must not have landed either. */
  assert.equal(storedProject('p_hidden').name, 'Hidden From Plain');
  /* The refusal lands the mcp.update_project.error audit row. */
  assert.ok(auditRows('mcp.update_project.error').length >= 1, 'refusal lands mcp.update_project.error');
});

test('Red-A2 [T-181-02]: archive_project on a hidden project the caller cannot read refuses with the not-found shape', async () => {
  const { isError, text } = await callTool('m_team', 'archive_project', { project: 'p_hidden' });
  assert.equal(isError, true, 'archive_project must refuse an invisible project');
  assert.equal(text, 'Project not found: p_hidden');
  assert.equal(storedProject('p_hidden').archived, false, 'the archive must not have landed');
  assert.ok(auditRows('mcp.archive_project.error').length >= 1, 'refusal lands mcp.archive_project.error');
});

test('Red-A3 [T-181-02]: restore_project on a hidden ARCHIVED project refuses — hidden ≡ nonexistent on the archived-row path', async () => {
  /* The owner (admin bypass) legitimately archives the hidden project first. */
  const arch = await callTool('m_owner', 'archive_project', { project: 'p_hidden' });
  assert.equal(arch.isError, false, 'the owner can archive (requireProjectManager bypass)');
  assert.equal(storedProject('p_hidden').archived, true);

  const { isError, text } = await callTool('m_team', 'restore_project', { project: 'p_hidden' });
  assert.equal(isError, true, 'restore_project must refuse an invisible archived project');
  assert.equal(text, 'Project not found: p_hidden');
  assert.equal(storedProject('p_hidden').archived, true, 'the restore must not have landed');
  assert.ok(auditRows('mcp.restore_project.error').length >= 1, 'refusal lands mcp.restore_project.error');
});

/* ------------------------- Red-B cells (SC2) ------------------------- */

test('Red-B1 [T-181-03]: a non-manager cannot set lead — refusal + stored lead/members byte-identical (no implicit member-add)', async () => {
  /* m_team READS p_teamshare (live engA team link, D-50-5) but its lead is
     m_admin — m_team does not manage it. Pre-fix the call succeeds and the
     victim lands in p.members. */
  const before = storedProject('p_teamshare');
  assert.deepEqual(before.members, ['m_admin']);
  assert.equal(before.lead, 'm_admin');

  const { isError, text } = await callTool('m_team', 'update_project', { project: 'p_teamshare', lead: 'm_plain' });
  assert.equal(isError, true, 'lead/teams are manager-owned — the manager gate must refuse');
  assert.match(text, /project lead or a workspace admin/i, 'the refusal names the manager requirement');

  const after = storedProject('p_teamshare');
  assert.equal(after.lead, 'm_admin', 'stored lead pinned (REST pin semantics, server.js:2350)');
  assert.deepEqual(after.members, ['m_admin'], 'stored members byte-identical — the implicit member-add must NOT fire for a refused lead');
  assert.ok(auditRows('mcp.update_project.error').length >= 1, 'refusal lands mcp.update_project.error');
});

test('Red-B2 [T-181-03]: a non-manager cannot set teams — refusal + stored teams unchanged', async () => {
  const before = storedProject('p_teamshare');
  assert.deepEqual(before.teams, ['engA']);

  const { isError, text } = await callTool('m_team', 'update_project', { project: 'p_teamshare', teams: ['scopedTeam'] });
  assert.equal(isError, true, 'teams are manager-owned — the manager gate must refuse');
  assert.match(text, /project lead or a workspace admin/i);

  assert.deepEqual(storedProject('p_teamshare').teams, ['engA'], 'stored teams pinned');
});

/* ------------------------ positive cells (parity) ------------------------ */

test('positive: the owner updates a visible project (requireProjectManager bypass)', async () => {
  const { isError, data } = await callTool('m_owner', 'update_project', { project: 'p_open', name: 'Open Renamed' });
  assert.equal(isError, false);
  assert.equal(data.updated, true);
  assert.equal(data.project.name, 'Open Renamed');
  assert.equal(storedProject('p_open').name, 'Open Renamed');
});

test('positive: the admin updates a visible project (admin bypass)', async () => {
  const { isError, data } = await callTool('m_admin', 'update_project', { project: 'p_open', description: 'admin edit' });
  assert.equal(isError, false);
  assert.equal(data.updated, true);
  assert.equal(storedProject('p_open').desc, 'admin edit');
});

test('positive: a non-manager member CAN update a non-manager-owned field (name) of a visible project it reads (pin semantics)', async () => {
  const { isError, data } = await callTool('m_team', 'update_project', { project: 'p_teamshare', name: 'Team Share Renamed' });
  assert.equal(isError, false, 'name is not manager-owned — a reader may update it');
  assert.equal(data.updated, true);
  assert.equal(storedProject('p_teamshare').name, 'Team Share Renamed');
  /* And the pinned fields stayed pinned through the allowed edit. */
  const after = storedProject('p_teamshare');
  assert.equal(after.lead, 'm_admin');
  assert.deepEqual(after.members, ['m_admin']);
  assert.deepEqual(after.teams, ['engA']);
});

test('positive: the project lead (manager via lead, not admin) CAN set lead/teams on a project it manages', async () => {
  /* m_plain leads p_membershare. Setting lead to m_team must resolve the
     assignee, apply the member-add convention (lead ∈ members) and store. */
  const teams = await callTool('m_plain', 'update_project', { project: 'p_membershare', teams: ['engA'] });
  assert.equal(teams.isError, false, 'a manager can set teams');
  assert.deepEqual(storedProject('p_membershare').teams, ['engA']);
  /* Lead LAST: setting lead transfers management, so the teams edit must run
     while m_plain is still the manager. */
  const { isError, data } = await callTool('m_plain', 'update_project', { project: 'p_membershare', lead: 'm_team' });
  assert.equal(isError, false, 'a manager can set lead');
  assert.equal(data.updated, true);
  const after = storedProject('p_membershare');
  assert.equal(after.lead, 'm_team');
  assert.ok(after.members.includes('m_team'), 'the implicit member-add fires for a MANAGER-chosen lead (normalizeProjects convention: lead ∈ members)');
});

test('positive: a legitimate archive → restore round-trip on a visible project still works (restore stays reachable post-fix)', async () => {
  const arch = await callTool('m_owner', 'archive_project', { project: 'p_open' });
  assert.equal(arch.isError, false);
  assert.equal(arch.data.archived, true);
  assert.equal(storedProject('p_open').archived, true);

  const restore = await callTool('m_owner', 'restore_project', { project: 'p_open' });
  assert.equal(restore.isError, false);
  assert.equal(restore.data.restored, true);
  assert.equal(storedProject('p_open').archived, false, 'the round-trip returns the project to live');
});
