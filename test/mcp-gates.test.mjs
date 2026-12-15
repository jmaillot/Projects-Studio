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
import { DatabaseSync } from 'node:sqlite';
import { createVisibilityFixtureDb, VIS_PASSWORD, VIS_WS } from './helpers/visibility-fixture.mjs';

let server;
let tempDir;
const keys = {}; // mid → { key, session }

const RPC_ID = { n: 0 };
const INIT_PARAMS = { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'mcp-gates-test', version: '0.0.0' } };

const emailOf = mid =>
  ({
    m_owner: 'owner@visfix.local',
    m_admin: 'admin@visfix.local',
    m_plain: 'plain@visfix.local',
    m_team: 'team@visfix.local',
    m_scoped: 'scoped@visfix.local',
    m_teamviewonly: 'teamviewonly@visfix.local',
    m_teamrevoked: 'teamrevoked@visfix.local',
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

const auditRows = action => withDb(server.dbPath, db => db.prepare('select * from audit_log where workspace_id = ? and action = ?').all(VIS_WS.id, action));

const storedTasks = () =>
  withDb(server.dbPath, db => {
    const row = db.prepare('select doc from workspaces where id = ?').get(VIS_WS.id);
    return JSON.parse(row.doc).data.tasks || [];
  });
const storedComments = () =>
  withDb(server.dbPath, db => {
    const row = db.prepare('select doc from workspaces where id = ?').get(VIS_WS.id);
    return JSON.parse(row.doc).data.comments || [];
  });

/* Red-C tier-state patch: explicit perms entries on PUBLIC projects, applied
   to the fixture DB BEFORE the server boots (so the doc loads with the tiers
   in place — no mid-session doc surgery). Cells:
   - p_open.perms: m_plain 'Can view' (Red-C1/C3), m_teamviewonly 'Can comment'
     (boundary + comment positive), m_team 'Can edit' (Red-C5 pairing),
     m_scoped 'Can edit' (member positive).
   - p_publicgain.perms['team:engA'] 'Can view' (Red-C2/C4/C5; Pitfall 3 —
     the team TERM resolves through team_members ∩ p.teams). */
const patchTierPerms = dbPath => {
  const db = new DatabaseSync(dbPath);
  try {
    const row = db.prepare('select doc from workspaces where id = ?').get(VIS_WS.id);
    const doc = JSON.parse(row.doc);
    const proj = id => doc.data.projects.find(p => p.id === id);
    proj('p_open').perms = { m_plain: 'Can view', m_teamviewonly: 'Can comment', m_team: 'Can edit', m_scoped: 'Can edit' };
    proj('p_publicgain').perms = { 'team:engA': 'Can view' };
    /* [CR-01] A task template for the create_task_from_template gate cells —
       the template path writes task+subtask trees into an EXISTING project,
       so it must ride the same tier ladder as create_task. */
    doc.data.templates = [
      {
        id: 'tpl_gate',
        kind: 'task',
        name: 'Gate Template',
        body: { title: 'From template', subtasks: [] },
        position: 0,
        createdBy: 'm_admin',
        createdAt: 1,
        updatedAt: 1,
      },
    ];
    /* [WR-01/WR-03] Pre-boot comment seeds (same add_comment stored shape):
       - c_hiddenown: m_team OWNS a comment on t_hidden (p_hidden — m_team
         cannot read it): the delete-path existence-oracle cell.
       - c_open_others: m_scoped's comment on t_open (p_open): the tier-vs-
         ownership ordering cells.
       - c_orphan_team / c_orphan_admin: comments whose stored parent task
         't_ghost' does not exist (the orphaned-comment lifecycle): the
         unresolvable-parent cells. */
    doc.data.comments = [
      { id: 'c_hiddenown', task: 't_hidden', by: 'm_team', at: 1, text: 'own hidden comment', re: {} },
      { id: 'c_open_others', task: 't_open', by: 'm_scoped', at: 1, text: 'someone else spoke', re: {} },
      { id: 'c_orphan_team', task: 't_ghost', by: 'm_team', at: 1, text: 'orphaned team comment', re: {} },
      { id: 'c_orphan_admin', task: 't_ghost', by: 'm_admin', at: 1, text: 'orphaned admin comment', re: {} },
    ];
    db.prepare('update workspaces set doc = ? where id = ?').run(JSON.stringify(doc), VIS_WS.id);
  } finally {
    db.close();
  }
};

before(async () => {
  tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'projects-mcp-gates-'));
  createVisibilityFixtureDb(tempDir);
  patchTierPerms(path.join(tempDir, 'projects.db'));
  server = await startServer({ dataDir: tempDir });
  /* Write-scoped key per actor; per-key budget stays far under the 60/min
     limit (Pitfall 7). */
  for (const mid of ['m_owner', 'm_admin', 'm_plain', 'm_team', 'm_scoped', 'm_teamviewonly', 'm_teamrevoked']) {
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
  assert.ok(!storedProject('p_hidden').archived, 'the archive must not have landed');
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

test('Red-B1 [T-181-03] [WR-02]: a non-manager MIXED call pins lead and applies the rest — REST pin semantics (server.js:2350–2361)', async () => {
  /* m_team READS p_teamshare (live engA team link, D-50-5) but its lead is
     m_admin — m_team does not manage it. REST pins the manager-owned fields
     and still applies the caller's other edits in the same request; MCP
     mirrors that exactly: the call SUCCEEDS, the rename lands, and the lead
     (plus the implicit member-add at the old mcp.js:1045) stays pinned to
     the stored values. Pre-181 the call succeeded AND re-pointed the lead. */
  const before = storedProject('p_teamshare');
  assert.deepEqual(before.members, ['m_admin']);
  assert.equal(before.lead, 'm_admin');
  assert.equal(before.name, 'Team Share');

  const { isError, data } = await callTool('m_team', 'update_project', { project: 'p_teamshare', name: 'Team Share Mixed Pin', lead: 'm_plain' });
  assert.equal(isError, false, 'REST pin semantics: the mixed call succeeds — no wholesale rollback');
  assert.equal(data.updated, true);
  const after = storedProject('p_teamshare');
  assert.equal(after.name, 'Team Share Mixed Pin', 'the non-manager-owned field applied');
  assert.equal(after.lead, 'm_admin', 'stored lead pinned (REST pin semantics, server.js:2350–2361)');
  assert.deepEqual(after.members, ['m_admin'], 'stored members byte-identical — the implicit member-add must NOT fire for a pinned lead');
});

test('Red-B2 [T-181-03] [WR-02]: a non-manager teams call succeeds with teams pinned to the stored values', async () => {
  const { isError, data } = await callTool('m_team', 'update_project', { project: 'p_teamshare', teams: ['scopedTeam'] });
  assert.equal(isError, false, 'REST pin semantics: the call succeeds — manager-owned teams pinned');
  assert.equal(data.updated, true);
  const after = storedProject('p_teamshare');
  assert.deepEqual(after.teams, ['engA'], 'stored teams pinned — a stale non-manager PUT can never silently revoke a team link');
});

/* ------------------------ Red-C cells (SC3/SC4, F-3) ------------------------ */

/* The owner seeds one task in p_publicgain (public, engA-linked) before the
   Red-C cells run — the target for the comment/batch cells. */
let tPubgain; // the seeded task's stored id
test('setup: the owner seeds a task in p_publicgain for the Red-C tier cells', async () => {
  const { isError, data } = await callTool('m_owner', 'create_task', { project: 'p_publicgain', title: 'Tier target' });
  assert.equal(isError, false, 'owner bypasses the tier ladder (Full access via role)');
  assert.equal(data.created, true);
  tPubgain = storedTasks().find(t => t.title === 'Tier target');
  assert.equal(tPubgain.project, 'p_publicgain');
});

test('Red-C1 [T-181-07]: a Can-view-tier key cannot create_task — refusal carries projectPermDenied', async () => {
  /* m_plain on p_open holds the explicit 'Can view' perms entry. Pre-fix the
     call SUCCEEDS — the failing assertion is ok === false. */
  const { isError, text } = await callTool('m_plain', 'create_task', { project: 'p_open', title: 'sneaky' });
  assert.equal(isError, true, 'below Can edit — create_task must refuse');
  assert.ok(text.includes('projectPermDenied'), `refusal carries the REST funnel code: ${text}`);
  assert.ok(!storedTasks().some(t => t.title === 'sneaky'), 'the task must not have landed');
  assert.ok(auditRows('mcp.create_task.error').length >= 1, 'refusal lands mcp.create_task.error');
});

test('Red-C2 [T-181-08]: a caller with no perms entry (off both lists — see ≠ write) cannot add_comment', async () => {
  /* m_teamrevoked: no team rows, no individual entry on p_publicgain — the
     "see ≠ write" viewer (projectPermFor's off-both-lists term). */
  const before = storedComments().length;
  const { isError, text } = await callTool('m_teamrevoked', 'add_comment', { task: tPubgain.id, text: 'viewer comment' });
  assert.equal(isError, true, 'below Can comment — add_comment must refuse');
  assert.ok(text.includes('projectPermDenied'), `refusal carries the REST funnel code: ${text}`);
  assert.equal(storedComments().length, before, 'no comment landed');
  assert.ok(auditRows('mcp.add_comment.error').length >= 1, 'refusal lands mcp.add_comment.error');
});

test('Red-C3 [T-181-07]: a Can-view-tier key cannot update_task or move_task', async () => {
  const tBefore = storedTasks().find(t => t.id === 't_open');
  const up = await callTool('m_plain', 'update_task', { id: 't_open', title: 'hijacked' });
  assert.equal(up.isError, true, 'update_task must refuse below Can edit');
  assert.ok(up.text.includes('projectPermDenied'), `refusal carries the REST funnel code: ${up.text}`);
  const mv = await callTool('m_plain', 'move_task', { id: 't_open', status: 'done' });
  assert.equal(mv.isError, true, 'move_task must refuse below Can edit');
  assert.ok(mv.text.includes('projectPermDenied'), `refusal carries the REST funnel code: ${mv.text}`);
  const tAfter = storedTasks().find(t => t.id === 't_open');
  assert.equal(tAfter.title, tBefore.title, 'stored title pinned');
  assert.equal(tAfter.status, tBefore.status, 'stored status pinned');
  assert.ok(auditRows('mcp.update_task.error').length >= 1, 'refusal lands mcp.update_task.error');
  assert.ok(auditRows('mcp.move_task.error').length >= 1, 'refusal lands mcp.move_task.error');
});

test('Red-C4 [T-181-09]: a Can-view-tier batch create_tasks refuses with projectPermDenied (per-item posture)', async () => {
  /* m_team on p_publicgain: the team:engA 'Can view' perm resolves through
     team_members ∩ p.teams (Pitfall 3 guard). */
  const count = storedTasks().filter(t => t.project === 'p_publicgain').length;
  const { isError, text } = await callTool('m_team', 'create_tasks', { project: 'p_publicgain', tasks: [{ title: 'batch a' }, { title: 'batch b' }] });
  assert.equal(isError, true, 'the batch must refuse below Can edit');
  assert.ok(text.includes('projectPermDenied'), `refusal carries the REST funnel code: ${text}`);
  assert.equal(storedTasks().filter(t => t.project === 'p_publicgain').length, count, 'no batch item landed');
  assert.ok(auditRows('mcp.create_tasks.error').length >= 1, 'refusal lands mcp.create_tasks.error');
});

test("Red-C5 [T-181-10]: the tier reads the task's STORED parent project, not the caller's other grants (CR-01)", async () => {
  /* m_team holds 'Can edit' on p_open (individual perms entry) but 'Can view'
     on p_publicgain (team:engA entry). The comment's tier comes from the
     task's STORED parent project (p_publicgain) — never laundered by the
     caller's grant elsewhere. */
  const { isError, text } = await callTool('m_team', 'add_comment', { task: tPubgain.id, text: 'laundered' });
  assert.equal(isError, true, 'stored parent wins — the comment must refuse');
  assert.ok(text.includes('projectPermDenied'), `refusal carries the REST funnel code: ${text}`);
  assert.ok(!storedComments().some(c => c.text === 'laundered'), 'no comment landed');
  assert.ok(auditRows('mcp.add_comment.error').length >= 1, 'refusal lands mcp.add_comment.error');
});

test('Red-C-boundary [T-181-07]: a Can-comment-tier key cannot create_task (the comment/edit boundary)', async () => {
  /* m_teamviewonly on p_open holds 'Can comment' — parity must not over-refuse
     comments, but must refuse task writes. */
  const { isError, text } = await callTool('m_teamviewonly', 'create_task', { project: 'p_open', title: 'commenter task' });
  assert.equal(isError, true, 'Can comment is below Can edit — create_task must refuse');
  assert.ok(text.includes('projectPermDenied'), `refusal carries the REST funnel code: ${text}`);
  assert.ok(!storedTasks().some(t => t.title === 'commenter task'), 'the task must not have landed');
  assert.ok(auditRows('mcp.create_task.error').length >= 1, 'refusal lands mcp.create_task.error');
});

test('CR-01 [T-181-09]: a Can-view-tier key cannot create_task_from_template into an existing project — refusal carries projectPermDenied', async () => {
  /* The Red-C1 actor (m_plain, 'Can view' on p_open) is refused by
     create_task — it must be refused by the template path too, with the SAME
     keyed refusal shape. Pre-fix the template call SUCCEEDS (the tool only
     checked visibility) — the failing assertion is ok === false. */
  const before = storedTasks().length;
  const { isError, text } = await callTool('m_plain', 'create_task_from_template', { template: 'tpl_gate', project: 'p_open' });
  assert.equal(isError, true, 'below Can edit — create_task_from_template must refuse (create_task parity, T-181-09)');
  assert.ok(text.includes('projectPermDenied'), `same keyed refusal shape as create_task: ${text}`);
  assert.equal(storedTasks().length, before, 'no template task landed');
  assert.ok(auditRows('mcp.create_task_from_template.error').length >= 1, 'refusal lands mcp.create_task_from_template.error');
});

test('CR-01 positive: a Can-edit member CAN instantiate the task template (the legitimate flow still works)', async () => {
  const { isError, data } = await callTool('m_scoped', 'create_task_from_template', { template: 'tpl_gate', project: 'p_open' });
  assert.equal(isError, false, `a 'Can edit' member may instantiate: ${JSON.stringify(data)}`);
  const t = storedTasks().find(x => x.title === 'From template');
  assert.ok(t, 'the template task landed');
  assert.equal(t.project, 'p_open');
});

test('WR-01: delete_comment on a comment in a project the caller cannot read answers the not-found shape — no existence oracle', async () => {
  /* m_team OWNS c_hiddenown (t_hidden in p_hidden — m_team cannot read the
     project). Pre-fix ordering (ownership before tier, no visibility check)
     answered `projectPermDenied` for a comment the caller owns — revealing
     that it exists inside a project invisible to the caller. Post-fix:
     hidden ≡ nonexistent holds for comments on the delete path too. */
  const { isError, text } = await callTool('m_team', 'delete_comment', { comment: 'c_hiddenown' });
  assert.equal(isError, true);
  assert.equal(text, 'Comment not found: c_hiddenown', 'no oracle — the unreadable-parent probe answers the not-found shape');
  assert.ok(
    storedComments().some(c => c.id === 'c_hiddenown'),
    'the comment must not be deleted',
  );
  assert.ok(auditRows('mcp.delete_comment.error').length >= 1, 'refusal lands mcp.delete_comment.error');
});

test('WR-01: a below-tier non-owner on a readable project gets the tier refusal (tier precedes ownership)', async () => {
  /* m_teamrevoked on p_open: public, no perms entry, no team rows → 'Can
     view' — below the 'Can comment' tier. The comment belongs to m_scoped
     (not them), proving the tier gate runs before the ownership check. */
  const { isError, text } = await callTool('m_teamrevoked', 'delete_comment', { comment: 'c_open_others' });
  assert.equal(isError, true);
  assert.ok(text.includes('projectPermDenied'), `tier precedes ownership: ${text}`);
  assert.ok(
    storedComments().some(c => c.id === 'c_open_others'),
    'the comment must not be deleted',
  );
});

test('WR-01: a sufficient-tier non-owner still cannot delete — ownership is checked last', async () => {
  /* m_teamviewonly holds 'Can comment' on p_open — passes the tier gate,
     then the ownership check refuses. */
  const { isError, text } = await callTool('m_teamviewonly', 'delete_comment', { comment: 'c_open_others' });
  assert.equal(isError, true);
  assert.match(text, /Only your own comments can be deleted/);
  assert.ok(
    storedComments().some(c => c.id === 'c_open_others'),
    'the comment must not be deleted',
  );
});

test('WR-03: delete_comment on an orphaned comment fails closed with the keyed projectParentUnresolvable refusal (not a lying tier refusal)', async () => {
  /* c_orphan_team's stored parent task 't_ghost' does not exist — the stored
     parent project cannot resolve. The dep's !p guard (server.js:1857)
     answers 'Can view' before its admin bypass, which produced a lying
     `projectPermDenied ... (caller tier: Can view)`; post-fix the keyed
     refusal names the real failure and stays fail-closed. */
  const { isError, text } = await callTool('m_team', 'delete_comment', { comment: 'c_orphan_team' });
  assert.equal(isError, true);
  assert.ok(text.includes('projectParentUnresolvable'), `keyed fail-closed refusal: ${text}`);
  assert.ok(!text.includes('caller tier'), 'the refusal must not misdescribe the caller tier');
  assert.ok(
    storedComments().some(c => c.id === 'c_orphan_team'),
    'fail-closed — the comment is not deleted',
  );
  assert.ok(auditRows('mcp.delete_comment.error').length >= 1, 'refusal lands mcp.delete_comment.error');
});

test('WR-03 positive: an admin CAN delete an orphaned comment (role bypass precedes the unresolvable-parent guard)', async () => {
  /* The injected dep grants admin 'Full access' for any resolvable row
     (server.js:1858) — requireProjectPerm mirrors that ordering before the
     !p check, so the admin is not blocked by an unresolvable parent. The
     comment is c_orphan_admin's owner (m_admin) so the ownership check
     passes too. */
  const { isError, data } = await callTool('m_admin', 'delete_comment', { comment: 'c_orphan_admin' });
  assert.equal(isError, false, `admin bypass mirrors the dep's resolvable-row ordering: ${JSON.stringify(data)}`);
  assert.equal(data.deleted, true);
  assert.ok(!storedComments().some(c => c.id === 'c_orphan_admin'), 'the orphaned comment is gone');
});

/* -------------------- tier positive cells (parity) -------------------- */

test('positive: the project lead (Full access via the projectPermFor lead term) CAN create tasks', async () => {
  const { isError, data } = await callTool('m_plain', 'create_task', { project: 'p_membershare', title: 'lead task' });
  assert.equal(isError, false, 'm_plain leads p_membershare — Full access');
  assert.equal(data.created, true);
  assert.equal(storedTasks().find(t => t.title === 'lead task').project, 'p_membershare');
});

test('positive: a team-linked member with no perms entry defaults to Can edit and CAN create tasks (Pitfall 3 guard)', async () => {
  const { isError, data } = await callTool('m_team', 'create_task', { project: 'p_teamshare', title: 'team task' });
  assert.equal(isError, false, 'm_team rides the live engA link on p_teamshare — onLinkedTeam member defaults to Can edit, never over-refused');
  assert.equal(data.created, true);
  assert.equal(storedTasks().find(t => t.title === 'team task').project, 'p_teamshare');
});

test('positive: a Can-comment member CAN add_comment (REST parity, server.js:2264–2265)', async () => {
  const before = storedComments().length;
  const { isError } = await callTool('m_teamviewonly', 'add_comment', { task: 't_open', text: 'commenter speaking' });
  assert.equal(isError, false, "a 'Can comment' member may comment");
  assert.equal(storedComments().length, before + 1, 'the comment landed');
});

test('positive: a Can-edit member CAN create a task and comment on it (m_scoped on p_open)', async () => {
  const { isError, data } = await callTool('m_scoped', 'create_task', { project: 'p_open', title: 'scoped task' });
  assert.equal(isError, false, "an explicit 'Can edit' perms entry grants writes");
  assert.equal(data.created, true);
  const id = storedTasks().find(t => t.title === 'scoped task').id;
  const c = await callTool('m_scoped', 'add_comment', { task: id, text: 'from the editor' });
  assert.equal(c.isError, false, 'Can edit ⊇ Can comment');
});

test('positive: owner and admin bypass the tier check (Full access via role)', async () => {
  const o = await callTool('m_owner', 'create_task', { project: 'p_open', title: 'owner task' });
  assert.equal(o.isError, false);
  const a = await callTool('m_admin', 'create_task', { project: 'p_open', title: 'admin task' });
  assert.equal(a.isError, false);
  assert.ok(storedTasks().some(t => t.title === 'owner task') && storedTasks().some(t => t.title === 'admin task'));
});

test('positive: an explicit Can-edit perms entry grants writes (m_team on p_open — the Red-C5 pairing)', async () => {
  /* Paired with Red-C5: the SAME key that is refused on p_publicgain's stored
     parent writes fine on p_open — the tier is per stored project. */
  const { isError } = await callTool('m_team', 'create_task', { project: 'p_open', title: 'paired task' });
  assert.equal(isError, false);
  assert.ok(storedTasks().some(t => t.title === 'paired task'));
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

/* =================== Phase 184 (T-184-02 / T-184-04) ===================
   The honest concurrent-write race (loadDoc → gate on the snapshot →
   writeDoc's tx-fresh re-read) is not fixtureable against the REAL server
   without a race hook; per the plan (the DR-slice precedent of 180) the
   invariant is pinned structurally over mcp.js, while the behavioral
   refusal cells above (Red-C1..C5, WR-01/WR-03, positives) stay green —
   the re-check must never double-gate a legitimate write and the
   refusal shapes must not change. */

const mcpSource = () => fs.readFileSync(path.join(import.meta.dirname, '..', 'mcp.js'), 'utf8');

test('IN-02 [T-184-02] structural pin: every pre-tx content-write gate re-checks the tier INSIDE the committing tx against the tx-fresh doc (requireProjectPermInDoc)', () => {
  const src = mcpSource();
  assert.ok(src.includes('function requireProjectPermInDoc('), 'the in-tx re-check helper exists beside requireProjectPerm');
  const invocations = (src.match(/requireProjectPermInDoc\(/g) || []).length;
  /* LW-02 (184 review): EXACT-count pin. helper definition (1) + 10 gate sites
     (create_task + create_task_from_template + add_comment + add_subtask +
     toggle_subtask + set_dependencies + handoff_task + remove_subtask +
     rename_subtask + create_tasks batch). Adding a new pre-tx-gated write
     tool REQUIRES extending this pin with its in-tx re-check — an ungated
     future tool would otherwise keep this guard green (the exact failure
     mode 181 IN-02 documented). */
  assert.equal(
    invocations,
    11,
    `every pre-tx content-write site re-gates in-tx (found ${invocations}, expected exactly 11) — a missed site leaves the 181 IN-02 fail-open window open; a new write tool must add its re-check AND extend this pin`,
  );
  assert.equal(
    (src.match(/const PROJECT_PERMS = /g) || []).length,
    1,
    'the single tier ladder literal (T-181-13 discipline) — the re-check reuses requireProjectPerm, no second ladder',
  );
});

test('IN-01 [T-184-04] structural pin: create_tasks evaluates the tier once per distinct project — the per-item re-evaluation loop is gone (refusal semantics unchanged: Red-C4 stays green)', () => {
  const src = mcpSource();
  const batchStart = src.indexOf('create_tasks: {');
  assert.ok(batchStart > 0, 'create_tasks tool definition found');
  const batchRegion = src.slice(batchStart, batchStart + 4000);
  assert.ok(
    !/for \(const item of items\)[\s\S]{0,160}requireProjectPerm\(/.test(batchRegion),
    'the per-item loop re-evaluated ONE project ≤20× (181 IN-01) — the batch must evaluate per distinct project',
  );
});
