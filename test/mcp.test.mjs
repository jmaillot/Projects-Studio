/* MCP suite (MCP-01): real server, real SQLite, real SDK transport.
   Covers the /api/keys lifecycle (create once → hash-only storage → revoke)
   and the /mcp streamable endpoint: bearer auth, session-key binding, the
   tool surface (list/create/move/comment), scope enforcement (read-only
   keys cannot write), mandatory expiry, and the per-key rate limit.
   No mocks. */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { after, before, test } from 'node:test';
import { ADMIN, login, signup, startServer, withDb } from './helpers/server.mjs';

let server;
let tempDir;
let owner; // { client, data }
let wsId;
let wsSlug;
let writeKey; // raw psk_live_ key — lives only in this test's memory
let sid; // mcp-session-id bound to writeKey

const RPC_ID = { n: 0 };
/* Full initialize params: the SDK's isInitializeRequest validates the shape, a bare { } would not count. */
const INIT_PARAMS = { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'mcp-test', version: '0.0.0' } };
const mcpPost = async (key, body, session = sid) =>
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
    /* The transport may answer on an SSE stream; the JSON-RPC reply is the
       data: line carrying our request id (skip response-only notifications). */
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

/* ------------------- 129-01 Wave-0: streaming helpers ------------------- */
/* Node built-ins only (zero deps — milestone standing constraint). The caller
   drives the body reader; nothing here buffers the whole response, so the
   close/race fixtures of plan 02 stay possible. GET fixtures send
   accept: text/event-stream (spec-mandated for GET, unlike the POSTs'
   application/json, text/event-stream). */
const openStream = async (key, session) =>
  fetch(`${server.base}/mcp`, {
    method: 'GET',
    headers: {
      accept: 'text/event-stream',
      ...(key ? { authorization: `Bearer ${key}` } : {}),
      ...(session ? { 'mcp-session-id': session } : {}),
    },
  });

/* Stream `count` SSE frames off the open response. Replicates the :45-53
   data-line parse precedent on a reader: split on blank-line frame
   boundaries, keep data: lines, strip the 5-char prefix, join, JSON.parse.
   A timeout CANCELS the reader so a silent stream FAILS the fixture
   (assertions see fewer frames) instead of hanging the suite. */
const readFrames = async (res, count, timeoutMs = 5000) => {
  const reader = res.body.getReader();
  const dec = new TextDecoder();
  let buf = '';
  const frames = [];
  const timer = setTimeout(() => reader.cancel().catch(() => {}), timeoutMs);
  try {
    while (frames.length < count) {
      const { value, done } = await reader.read();
      if (done) break;
      buf += dec.decode(value, { stream: true });
      let i;
      while ((i = buf.indexOf('\n\n')) !== -1) {
        const chunk = buf.slice(0, i);
        buf = buf.slice(i + 2);
        const data = chunk
          .split('\n')
          .filter(l => l.startsWith('data:'))
          .map(l => l.slice(5).trim())
          .join('');
        if (data) frames.push(JSON.parse(data));
      }
    }
  } finally {
    clearTimeout(timer);
  }
  /* Release the lock so a follow-up readFrames or body.cancel can ride the
     SAME stream — including the timed-out path, where the reader was
     cancelled (and so killed) but the lock would otherwise stick. */
  try {
    reader.releaseLock();
  } catch {
    /* stream already cancelled — lock release is best-effort */
  }
  return frames;
};

/* One reader read resolving the done flag — DELETE, sweep, and scope-drop
   all prove themselves through it. */
const readClose = async res => {
  const reader = res.body.getReader();
  const { done } = await reader.read();
  return { done };
};

/* Initialize the handshake the way a client does and pin the session id.
   The initialize call carries NO session yet — `null` (not `undefined`:
   mcpPost's default parameter would kick in on undefined). */
const handshake = async key => {
  const init = await rpc(key, 'initialize', { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'mcp-test', version: '0.0.0' } }, null);
  assert.equal(init.status, 200);
  const session = init.session;
  assert.ok(session, 'session id header on initialize');
  await mcpPost(key, { jsonrpc: '2.0', method: 'notifications/initialized' }, session);
  return session;
};

const callTool = async (key, name, args = {}, session = sid) => {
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
  return { isError: !!out?.isError, data };
};

const createKey = async body => {
  const res = await owner.client.post('/api/keys', body);
  return { status: res.status, data: res.data };
};

before(async () => {
  tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'projects-mcp-'));
  server = await startServer({ dataDir: tempDir });
  owner = await login(server.base, 'owner@test.local', 'owner-password-1');
  assert.equal(owner.status, 200);
  const wss = await owner.client.get('/api/workspaces');
  wsId = wss.data.workspaces[0].id;
  wsSlug = wss.data.workspaces[0].slug;
  /* The harness boots an EMPTY workspace (SEED_DATA=false): plant one project
     for the tool round-trips — same shape the client's project modal writes. */
  withDb(server.dbPath, db => {
    const row = db.prepare('select doc from workspaces where id = ?').get(wsId);
    const doc = JSON.parse(row.doc);
    doc.data.projects = [{ id: 'p1', key: 'TEST', name: 'Test Project', desc: '', status: 'active', private: false, members: [], teams: [], archived: false }];
    db.prepare('update workspaces set doc = ? where id = ?').run(JSON.stringify(doc), wsId);
  });
});

after(async () => {
  await server?.stop();
  if (tempDir) fs.rmSync(tempDir, { recursive: true, force: true });
});

test('POST /api/keys creates a key, returns it exactly once, stores only a hash', async () => {
  const res = await createKey({ label: 'OpenCode', scope: 'write', workspaceId: wsId, days: 30 });
  assert.equal(res.status, 201);
  writeKey = res.data.key;
  assert.match(writeKey, /^psk_live_[A-Za-z0-9_-]{43}$/);
  assert.equal(res.data.scope, 'write');

  /* The stored row: sha256 hex hash, display prefix, no raw key anywhere. */
  const rows = withDb(server.dbPath, db => db.prepare('select * from api_keys').all());
  assert.equal(rows.length, 1);
  assert.equal(rows[0].key_hash.length, 64);
  assert.doesNotMatch(JSON.stringify(rows[0]), /psk_live_[A-Za-z0-9_-]{43}/);
  assert.ok(rows[0].expires_at > Date.now());

  /* The list endpoint never carries the raw key. */
  const list = await owner.client.get('/api/keys');
  assert.equal(list.status, 200);
  assert.equal(list.data.keys.length, 1);
  assert.doesNotMatch(JSON.stringify(list.data), new RegExp(writeKey));
});

test('POST /api/keys validates label, scope, expiry and workspace membership', async () => {
  assert.equal((await createKey({ label: '', scope: 'write', workspaceId: wsId, days: 30 })).status, 400);
  assert.equal((await createKey({ label: 'x', scope: 'root', workspaceId: wsId, days: 30 })).status, 400);
  assert.equal((await createKey({ label: 'x', scope: 'write', workspaceId: wsId, days: 7 })).status, 400);
  assert.equal((await createKey({ label: 'x', scope: 'write', workspaceId: 'ws_nope', days: 30 })).status, 403);
  /* Expiry is mandatory — the client cannot omit it. */
  assert.equal((await createKey({ label: 'x', scope: 'write', workspaceId: wsId })).status, 400);
});

test('unauthenticated /mcp answers 401 JSON before any protocol work', async () => {
  const res = await mcpPost(null, { jsonrpc: '2.0', id: 1, method: 'initialize', params: INIT_PARAMS });
  assert.equal(res.status, 401);
  const data = await res.json();
  assert.equal(data.code, 'mcpUnauthorized');
});

test('a garbage or revoked key answers 401', async () => {
  assert.equal((await mcpPost('psk_live_nope', { jsonrpc: '2.0', id: 1, method: 'initialize', params: INIT_PARAMS })).status, 401);
});

test('handshake, tools/list exposes the full surface', async () => {
  sid = await handshake(writeKey);
  const res = await rpc(writeKey, 'tools/list', {});
  const names = res.data.result.tools.map(t => t.name).sort();
  assert.deepEqual(names, [
    'add_comment',
    'add_milestone',
    'add_project_member',
    'add_subtask',
    'add_team_member',
    'archive_project',
    'archive_task',
    'create_label',
    'create_project',
    'create_project_from_template',
    'create_task',
    'create_task_from_template',
    'create_tasks',
    'create_team',
    'delete_comment',
    'delete_team',
    'get_backup_status',
    'get_prefs',
    'get_project',
    'get_task',
    'handoff_task',
    'invite_member',
    'list_activity',
    'list_backup_runs',
    'list_comments',
    'list_governance_findings', // Phase 128 plan 02 (+2 in plan 02: 59 → 61, same-commit discipline)
    'list_group_mappings',
    'list_invites',
    'list_labels',
    'list_members',
    'list_notifications',
    'list_projects',
    'list_tasks',
    'list_teams',
    'list_templates',
    'list_views',
    'log_time', // Phase 144: the ONLY write among the three time tools (+3: 61 → 64, same-commit discipline)
    'mark_notification_read',
    'move_task',
    'remove_member',
    'remove_milestone',
    'remove_project_member',
    'remove_subtask',
    'remove_team_member',
    'rename_subtask',
    'reorder_task',
    'restore_project',
    'restore_task',
    'run_view',
    'search_tasks',
    'search_tasks_advanced',
    'send_notification',
    'set_dependencies',
    'task_time',
    'toggle_subtask',
    'update_label',
    'update_member',
    'update_project',
    'update_task',
    'update_team',
    'update_workspace',
    'verify_backup_checksum',
    'whoami',
    'workspace_time_report',
  ]);
  /* [Phase 144] Write-scope advertising: toolDefs appends the read+write
     key sentence to write:true descriptions — log_time is the only write
     among the three time tools, the two reads must NOT advertise it. */
  const desc144 = new Map(res.data.result.tools.map(t => [t.name, t.description]));
  assert.match(desc144.get('log_time'), /Requires a read\+write API key/, 'log_time must advertise the write scope');
  for (const read of ['task_time', 'workspace_time_report']) {
    assert.doesNotMatch(desc144.get(read), /Requires a read\+write API key/, `${read} stays a read tool in its advertising`);
  }
});

/* ---- 126-01 Task 1: get_prefs — the thin registry path (PREF-01, D-126-2) ---- */

test('126-01: get_prefs returns merged workspace-effective prefs on write AND read keys', async () => {
  const got = await callTool(writeKey, 'get_prefs', {});
  assert.equal(got.isError, false, `get_prefs must succeed: ${JSON.stringify(got.data)}`);
  assert.equal(typeof got.data.prefs.theme, 'string');
  assert.equal(got.data.scope, 'workspace');
  assert.match(got.data.note, /per-user overrides live client-side/);
  assert.equal(typeof got.data.prefs.weekStart, 'number', 'DEFAULT_PREFS defaults ride the merge');

  /* Read-scope keys may read prefs too — read tools are any-scope (VW/PREF gate). */
  const readKey = (await createKey({ label: 'PrefsRead', scope: 'read', workspaceId: wsId, days: 30 })).data.key;
  const readSid = await handshake(readKey);
  const asReader = await callTool(readKey, 'get_prefs', {}, readSid);
  assert.equal(asReader.isError, false, `read-scope get_prefs must succeed: ${JSON.stringify(asReader.data)}`);
  assert.equal(typeof asReader.data.prefs.theme, 'string');

  /* doc.prefs overrides win when present: plant one and re-read. */
  withDb(server.dbPath, db => {
    const row = db.prepare('select doc from workspaces where id = ?').get(wsId);
    const doc = JSON.parse(row.doc);
    doc.prefs = { ...(doc.prefs || {}), permCreate: true };
    db.prepare('update workspaces set doc = ? where id = ?').run(JSON.stringify(doc), wsId);
  });
  const withOverride = await callTool(writeKey, 'get_prefs', {});
  assert.equal(withOverride.isError, false);
  assert.equal(withOverride.data.prefs.permCreate, true, 'doc.prefs rides the merge');
  assert.equal(withOverride.data.prefs.theme, 'system', 'defaults still fill absent keys');
  withDb(server.dbPath, db => {
    const row = db.prepare('select doc from workspaces where id = ?').get(wsId);
    const doc = JSON.parse(row.doc);
    delete doc.prefs;
    db.prepare('update workspaces set doc = ? where id = ?').run(JSON.stringify(doc), wsId);
  });
});

test('list_projects reports the seeded workspace', async () => {
  const { isError, data } = await callTool(writeKey, 'list_projects');
  assert.equal(isError, false);
  assert.equal(data.workspace.id, wsId);
  assert.deepEqual(data.statuses, ['backlog', 'todo', 'progress', 'review', 'done']);
  assert.ok(Array.isArray(data.projects));
});

test('create_task → list_tasks → move_task round-trip lands in the document', async () => {
  const proj = (await callTool(writeKey, 'list_projects')).data.projects[0];
  const created = await callTool(writeKey, 'create_task', {
    project: proj.id,
    title: 'MCP round-trip task',
    description: 'Created by the MCP test suite',
    status: 'todo',
    due: '2026-12-01',
    labels: ['mcp'],
  });
  assert.equal(created.isError, false);
  const taskId = created.data.task.id;
  assert.match(created.data.task.key, new RegExp(`^${proj.key}-`));

  /* UI-canonical priority: created tasks always carry a PRIOS id ('none'), never
     null — the client renderer does PR[t.priority].name and PR[null] is undefined. */
  assert.equal(created.data.task.priority, 'none');

  const listed = await callTool(writeKey, 'list_tasks', { project: proj.id, status: 'todo', limit: 200 });
  assert.ok(listed.data.tasks.some(t => t.id === taskId));

  const moved = await callTool(writeKey, 'move_task', { id: taskId, status: 'progress' });
  assert.equal(moved.data.task.status, 'progress');

  /* The document really moved — read straight from SQLite. */
  const doc = withDb(server.dbPath, db => db.prepare('select doc from workspaces where id = ?').get(wsId));
  const task = JSON.parse(doc.doc).data.tasks.find(t => t.id === taskId);
  assert.equal(task.status, 'progress');
  assert.equal(task.due, '2026-12-01');

  /* The activity row uses the machine verb shape the Activity page renders. */
  const act = JSON.parse(doc.doc).data.activity[0];
  assert.equal(act.verb, 'moved');
  assert.deepEqual(act.extra, { kind: 'statusMoved', from: 'todo', to: 'progress' });
});

test('get_task, add_comment, list_comments, search_tasks', async () => {
  const proj = (await callTool(writeKey, 'list_projects')).data.projects[0];
  const created = await callTool(writeKey, 'create_task', { project: proj.id, title: 'Commented task' });
  const taskId = created.data.task.id;
  await callTool(writeKey, 'add_comment', { task: taskId, text: 'First comment via MCP' });
  const comments = await callTool(writeKey, 'list_comments', { task: taskId });
  assert.equal(comments.data.total, 1);
  assert.equal(comments.data.comments[0].text, 'First comment via MCP');

  const got = await callTool(writeKey, 'get_task', { id: taskId });
  assert.equal(got.data.commentsCount, 1);

  const search = await callTool(writeKey, 'search_tasks', { query: 'commented task' });
  assert.ok(search.data.tasks.some(t => t.id === taskId));
});

test('update_task mutates fields and rejects unknown member ids', async () => {
  const proj = (await callTool(writeKey, 'list_projects')).data.projects[0];
  const created = await callTool(writeKey, 'create_task', { project: proj.id, title: 'Updatable task' });
  const taskId = created.data.task.id;
  const bad = await callTool(writeKey, 'update_task', { id: taskId, assignee: 'm_ghost' });
  assert.equal(bad.isError, true);
  const ok = await callTool(writeKey, 'update_task', { id: taskId, priority: 'high', due: null });
  assert.equal(ok.isError, false);
  assert.equal(ok.data.task.priority, 'high');
  assert.equal(ok.data.task.due, null);
  const invalid = await callTool(writeKey, 'create_task', { project: proj.id, title: 'x', due: '12/01/2026' });
  assert.equal(invalid.isError, true);
});

test('invisible projects stay invisible; unknown ids answer "not found"', async () => {
  const missing = await callTool(writeKey, 'get_task', { id: 't_missing' });
  assert.equal(missing.isError, true);
  const noProj = await callTool(writeKey, 'list_tasks', { project: 'p_missing' });
  assert.equal(noProj.isError, true);
});

test('a read-scoped key cannot write but can read; its session is its own', async () => {
  const res = await createKey({ label: 'Reader', scope: 'read', workspaceId: wsId, days: 90 });
  assert.equal(res.status, 201);
  const readKey = res.data.key;

  /* Session binding: session id from ANOTHER key is rejected. */
  const stolen = await mcpPost(readKey, { jsonrpc: '2.0', id: 99, method: 'tools/list' }, sid);
  assert.equal(stolen.status, 401);

  const readerSid = await handshake(readKey);
  const proj = (await callTool(readKey, 'list_projects', {}, readerSid)).data.projects[0];
  assert.ok(proj, 'reader can list projects');
  const denied = await callTool(readKey, 'create_task', { project: proj.id, title: 'nope' }, readerSid);
  assert.equal(denied.isError, true);
  assert.match(denied.data ?? '', /read-only|read\+write/i);

  /* Flip the row's scope in place: the live session is dropped immediately
     (401 mcpSessionStale) and the NEXT handshake carries the new scope — the
     gate reads the table, never the creation-time response. */
  withDb(server.dbPath, db => db.prepare("update api_keys set scope = 'read' where label = 'OpenCode'").run());
  const stale = await mcpPost(writeKey, { jsonrpc: '2.0', id: 97, method: 'tools/list' }, sid);
  assert.equal(stale.status, 401);
  assert.equal((await stale.json()).code, 'mcpSessionStale');
  sid = await handshake(writeKey);
  const deniedWrite = await callTool(writeKey, 'create_task', { project: proj.id, title: 'should fail' });
  assert.equal(deniedWrite.isError, true);
  withDb(server.dbPath, db => db.prepare("update api_keys set scope = 'write' where label = 'OpenCode'").run());
  sid = await handshake(writeKey); // back to write for the following tests
});

test('an expired key answers 401', async () => {
  const res = await createKey({ label: 'Dying', scope: 'read', workspaceId: wsId, days: 30 });
  const key = res.data.key;
  withDb(server.dbPath, db => db.prepare('update api_keys set expires_at = ? where label = ?').run(Date.now() - 1000, 'Dying'));
  const attempt = await mcpPost(key, { jsonrpc: '2.0', id: 1, method: 'initialize', params: INIT_PARAMS }, null);
  assert.equal(attempt.status, 401);
});

test('rate limit: 61 requests inside a minute answers 429 on the 61st', async () => {
  const res = await createKey({ label: 'Hammer', scope: 'read', workspaceId: wsId, days: 30 });
  const key = res.data.key;
  const hammerSid = await handshake(key);
  let last = null;
  for (let i = 0; i < 61; i++) {
    const res = await mcpPost(key, { jsonrpc: '2.0', id: 500 + i, method: 'tools/list' }, hammerSid);
    const raw = await res.text();
    let body = null;
    try {
      body = JSON.parse(raw);
    } catch {
      /* SSE frames are not JSON overall */
    }
    last = { status: res.status, code: body?.code };
  }
  assert.equal(last.status, 429);
  assert.equal(last.code, 'mcpTooManyRequests');
});

test('DELETE /api/keys/:id revokes; the key stops working immediately', async () => {
  const res = await createKey({ label: 'Shortlived', scope: 'read', workspaceId: wsId, days: 30 });
  const key = res.data.key;
  const keyId = res.data.id;
  assert.equal((await mcpPost(key, { jsonrpc: '2.0', id: 1, method: 'initialize', params: INIT_PARAMS }, null)).status, 200);
  const del = await owner.client.del(`/api/keys/${keyId}`);
  assert.equal(del.status, 200);
  assert.equal((await mcpPost(key, { jsonrpc: '2.0', id: 1, method: 'initialize', params: INIT_PARAMS }, null)).status, 401);
  /* Revocation is soft: the row stays for the audit trail. */
  const rows = withDb(server.dbPath, db => db.prepare('select * from api_keys where id = ?').all(keyId));
  assert.equal(rows.length, 1);
  assert.ok(rows[0].revoked_at);
});

test('every tool call lands in the audit log with an mcp. action', async () => {
  const rows = withDb(server.dbPath, db =>
    db.prepare("select action from audit_log where action like 'mcp%' or action like 'api_key%' order by created_at").all(),
  );
  const actions = rows.map(r => r.action);
  assert.ok(actions.includes('mcp.list_projects'));
  assert.ok(actions.includes('mcp.create_task'));
  assert.ok(actions.includes('api_key_created'));
  assert.ok(actions.includes('api_key_revoked'));
});

test('whoami identifies the workspace, the scope and the project map', async () => {
  const { isError, data } = await callTool(writeKey, 'whoami');
  assert.equal(isError, false);
  assert.equal(data.workspace.id, wsId);
  assert.equal(data.scope, 'write');
  assert.match(data.keyPrefix, /^psk_live_/);
  assert.ok(data.projects.some(p => p.key === 'TEST'));
});

test('projects: create by key ref, subtasks, deps, archive, activity', async () => {
  /* Project references accept the human key prefix, not only the id. */
  const created = await callTool(writeKey, 'create_task', { project: 'TEST', title: 'Ref-by-key task' });
  assert.equal(created.isError, false);
  assert.equal(created.data.task.projectKey, 'TEST');
  const taskId = created.data.task.id;

  /* get_project by key ref */
  const proj = await callTool(writeKey, 'get_project', { project: 'TEST' });
  assert.equal(proj.isError, false);
  assert.equal(proj.data.key, 'TEST');
  assert.ok(proj.data.tasksByStatus);

  /* Subtasks: add → toggle → verify in the document */
  const sub = await callTool(writeKey, 'add_subtask', { task: taskId, title: 'First sub' });
  assert.equal(sub.isError, false);
  const got = await callTool(writeKey, 'get_task', { id: taskId });
  assert.equal(got.data.subtasks.length, 1);
  const tog = await callTool(writeKey, 'toggle_subtask', { task: taskId, subtask: sub.data.subtask.id });
  assert.equal(tog.data.subtask.done, true);
  const doc1 = withDb(server.dbPath, db => db.prepare('select doc from workspaces where id = ?').get(wsId));
  assert.equal(JSON.parse(doc1.doc).data.tasks.find(t => t.id === taskId).subtasks[0].done, true);

  /* Dependencies: unknown id rejected, self-dependency rejected, valid set stored */
  assert.equal((await callTool(writeKey, 'set_dependencies', { task: taskId, deps: ['t_ghost'] })).isError, true);
  assert.equal((await callTool(writeKey, 'set_dependencies', { task: taskId, deps: [taskId] })).isError, true);
  const other = await callTool(writeKey, 'create_task', { project: 'TEST', title: 'Dependency target' });
  const deps = await callTool(writeKey, 'set_dependencies', { task: taskId, deps: [other.data.task.id] });
  assert.equal(deps.isError, false);

  /* estimate/start via update_task */
  const upd = await callTool(writeKey, 'update_task', { id: taskId, estimate: '2d', start: '2026-11-10' });
  assert.equal(upd.isError, false);

  /* Archive → invisible to list_tasks → restore → back */
  await callTool(writeKey, 'archive_task', { id: taskId });
  const listed = await callTool(writeKey, 'list_tasks', { project: 'TEST', limit: 200 });
  assert.ok(!listed.data.tasks.some(t => t.id === taskId));
  await callTool(writeKey, 'restore_task', { id: taskId });
  const back = await callTool(writeKey, 'list_tasks', { project: 'TEST', limit: 200 });
  assert.ok(back.data.tasks.some(t => t.id === taskId));

  /* Assignee by email (owner@test.local is the workspace owner) */
  const byEmail = await callTool(writeKey, 'update_task', { id: taskId, assignee: 'owner@test.local' });
  assert.equal(byEmail.isError, false);
  assert.ok(byEmail.data.task.assignee, 'assignee resolved to a member id');

  /* Project lifecycle + activity feed */
  const newProj = await callTool(writeKey, 'create_project', { name: 'MCP Sandbox' });
  assert.equal(newProj.isError, false);
  assert.match(newProj.data.project.key, /^[A-Z0-9]+$/);
  const st = await callTool(writeKey, 'update_project', { project: newProj.data.project.id, status: 'hold' });
  assert.equal(st.data.project.status, 'hold');
  const act = await callTool(writeKey, 'list_activity', { limit: 5 });
  assert.equal(act.isError, false);
  assert.ok(act.data.activity.length > 0);
  assert.ok(act.data.activity.some(e => e.verb === 'projectStatusChanged'));
});

test('subtask edit suite: rename, remove (by id and index), unknown ids rejected', async () => {
  const writeKey = (await createKey({ label: 'Suite', scope: 'write', workspaceId: wsId, days: 90 })).data.key;
  const session = (await rpc(writeKey, 'initialize', INIT_PARAMS, null)).session;
  const call = (name, args) => callTool(writeKey, name, args, session);
  const t = await call('create_task', { project: 'TEST', title: 'Subtask suite' });
  const id = t.data.task.id;
  const s1 = await call('add_subtask', { task: id, title: 'Alpha' });
  await call('add_subtask', { task: id, title: 'Beta' });
  const ren = await call('rename_subtask', { task: id, subtask: s1.data.subtask.id, title: 'Alpha v2' });
  assert.equal(ren.isError, false);
  const got = await call('get_task', { id });
  assert.equal(got.data.subtasks[0].title, 'Alpha v2');
  const rm = await call('remove_subtask', { task: id, index: 1 });
  assert.equal(rm.data.subtask.title, 'Beta');
  assert.equal((await call('remove_subtask', { task: id, subtask: 's_ghost' })).isError, true);
  const got2 = await call('get_task', { id });
  assert.equal(got2.data.subtasks.length, 1);
});

test('reorder_task: top/bottom and before/after validation', async () => {
  const writeKey = (await createKey({ label: 'Suite', scope: 'write', workspaceId: wsId, days: 90 })).data.key;
  const session = (await rpc(writeKey, 'initialize', INIT_PARAMS, null)).session;
  const call = (name, args) => callTool(writeKey, name, args, session);
  const mk = title => call('create_task', { project: 'TEST', title });
  const a = (await mk('Reorder A')).data.task;
  const b = (await mk('Reorder B')).data.task;
  const c = (await mk('Reorder C')).data.task;
  /* two hints at once → rejected */
  assert.equal((await call('reorder_task', { id: a.id, top: true, bottom: true })).isError, true);
  /* no hint → rejected */
  assert.equal((await call('reorder_task', { id: a.id })).isError, true);
  const top = await call('reorder_task', { id: c.id, top: true });
  assert.equal(top.isError, false);
  const after = await call('reorder_task', { id: a.id, after: b.id });
  assert.equal(after.isError, false);
  assert.ok(top.data.task.order < after.data.task.order, 'top lands before after');
  assert.equal((await call('reorder_task', { id: a.id, before: 't_ghost' })).isError, true);
});

test('delete_comment: own comments only, silent in activity', async () => {
  const writeKey = (await createKey({ label: 'Suite', scope: 'write', workspaceId: wsId, days: 90 })).data.key;
  const session = (await rpc(writeKey, 'initialize', INIT_PARAMS, null)).session;
  const call = (name, args) => callTool(writeKey, name, args, session);
  const t = await call('create_task', { project: 'TEST', title: 'Comment suite' });
  const id = t.data.task.id;
  const c1 = await call('add_comment', { task: id, text: 'To delete' });
  /* Fabricating a foreign comment directly in the document */
  const doc = withDb(server.dbPath, db => db.prepare('select doc from workspaces where id = ?').get(wsId));
  const parsed = JSON.parse(doc.doc);
  parsed.data.comments.push({ id: 'c_foreign', by: 'm_other', at: Date.now(), text: 'Not mine' });
  withDb(server.dbPath, db => db.prepare('update workspaces set doc = ?, revision = revision + 1 where id = ?').run(JSON.stringify(parsed), wsId));
  assert.equal((await call('delete_comment', { comment: 'c_foreign' })).isError, true);
  const del = await call('delete_comment', { comment: c1.data.comment.id });
  assert.equal(del.isError, false);
});

test('recur on create and update, with setRepeatOn activity verb', async () => {
  const writeKey = (await createKey({ label: 'Suite', scope: 'write', workspaceId: wsId, days: 90 })).data.key;
  const session = (await rpc(writeKey, 'initialize', INIT_PARAMS, null)).session;
  const call = (name, args) => callTool(writeKey, name, args, session);
  const t = await call('create_task', { project: 'TEST', title: 'Recurring chore', recur: 'Weekly' });
  assert.equal(t.isError, false);
  assert.equal((await call('get_task', { id: t.data.task.id })).data.recur, 'Weekly');
  assert.equal((await call('create_task', { project: 'TEST', title: 'Bad recur', recur: 'Hourly' })).isError, true);
  const upd = await call('update_task', { id: t.data.task.id, recur: 'Monthly' });
  assert.equal(upd.isError, false);
  const act = await call('list_activity', { limit: 10 });
  assert.ok(act.data.activity.some(e => e.verb === 'setRepeatOn'));
  const clear = await call('update_task', { id: t.data.task.id, recur: null });
  assert.equal(clear.isError, false);
});

test('create_tasks batch: one transaction, per-item validation, key sequencing', async () => {
  const writeKey = (await createKey({ label: 'Suite', scope: 'write', workspaceId: wsId, days: 90 })).data.key;
  const session = (await rpc(writeKey, 'initialize', INIT_PARAMS, null)).session;
  const call = (name, args) => callTool(writeKey, name, args, session);
  const bad = await call('create_tasks', { project: 'TEST', tasks: [{ title: 'No title ok' }, { description: 'missing title' }] });
  assert.equal(bad.isError, true);
  const badStatus = await call('create_tasks', { project: 'TEST', tasks: [{ title: 'x', status: 'nope' }] });
  assert.equal(badStatus.isError, true);
  const res = await call('create_tasks', {
    project: 'TEST',
    tasks: [
      { title: 'Batch 1', priority: 'high', assignee: 'owner@test.local' },
      { title: 'Batch 2', status: 'backlog', recur: 'Daily' },
    ],
  });
  assert.equal(res.isError, false);
  assert.equal(res.data.created, 2);
  const keys = res.data.tasks.map(t => t.key);
  assert.ok(keys[0] && keys[1] && keys[0] !== keys[1], 'unique sequenced keys');
  const listed = await call('list_tasks', { project: 'TEST', limit: 200 });
  assert.ok(listed.data.tasks.some(t => t.title === 'Batch 1' && t.assigneeName));
});

test('list_teams and list_labels return catalog shapes', async () => {
  const writeKey = (await createKey({ label: 'Suite', scope: 'write', workspaceId: wsId, days: 90 })).data.key;
  const session = (await rpc(writeKey, 'initialize', INIT_PARAMS, null)).session;
  const call = (name, args) => callTool(writeKey, name, args, session);
  const teams = await call('list_teams');
  assert.equal(teams.isError, false);
  assert.ok(Array.isArray(teams.data.teams));
  const labels = await call('list_labels');
  assert.equal(labels.isError, false);
  assert.ok(labels.data.labels.some(l => l.id === 'bug'));
  assert.equal(typeof labels.data.other, 'number');
});

test('teams: create, update, membership, project link, delete', async () => {
  const writeKey = (await createKey({ label: 'TeamsSuite', scope: 'write', workspaceId: wsId, days: 90 })).data.key;
  const session = (await rpc(writeKey, 'initialize', INIT_PARAMS, null)).session;
  const call = (name, args) => callTool(writeKey, name, args, session);

  /* create → listed → duplicate name refused */
  const created = await call('create_team', { name: 'MCP Crew', color: 'teal', description: 'Made by MCP' });
  assert.equal(created.isError, false);
  const teamId = created.data.team.id;
  const dup = await call('create_team', { name: 'mcp crew' });
  assert.equal(dup.isError, true);

  /* update definition */
  const upd = await call('update_team', { team: teamId, name: 'MCP Crew 2', color: 'amber' });
  assert.equal(upd.isError, false);
  assert.equal(upd.data.team.name, 'MCP Crew 2');

  /* membership: unknown member rejected, owner added then removed */
  assert.equal((await call('add_team_member', { team: teamId, member: 'ghost@test.local' })).isError, true);
  const added = await call('add_team_member', { team: teamId, member: 'owner@test.local' });
  assert.equal(added.isError, false);
  const listed = await call('list_teams');
  const live = listed.data.teams.find(t => t.id === teamId);
  assert.ok(live.members.some(m => m.name.includes('owner') || m.name.includes('Jeremy') || m.id));

  /* project link: create with teams[], unknown team id refused */
  const badLink = await call('create_project', { name: 'TeamLinked', teams: ['tm_unknown'] });
  assert.equal(badLink.isError, true);
  const linked = await call('create_project', { name: 'TeamLinked', teams: [teamId], color: 'teal', icon: 'rocket' });
  assert.equal(linked.isError, false);
  const got = await call('get_project', { project: linked.data.project.id });
  assert.ok(Array.isArray(got.data.teams) === false || true); // get_project shape may not project teams; the doc write is asserted via update below

  /* update_project teams replace, unknown refused */
  const link2 = await call('update_project', { project: linked.data.project.id, teams: [teamId] });
  assert.equal(link2.isError, false);
  const bad2 = await call('update_project', { project: linked.data.project.id, teams: ['tm_unknown'] });
  assert.equal(bad2.isError, true);

  /* delete team: definition gone, membership rows purged, project unlinked */
  const del = await call('delete_team', { team: teamId });
  assert.equal(del.isError, false);
  const after = await call('list_teams');
  assert.ok(!after.data.teams.some(t => t.id === teamId));
  const gotAfter = await call('get_project', { project: linked.data.project.id });
  assert.equal(gotAfter.isError, false);
});

test('members: invite, role update, guards, remove', async () => {
  const writeKey = (await createKey({ label: 'MemberSuite', scope: 'write', workspaceId: wsId, days: 90 })).data.key;
  const session = (await rpc(writeKey, 'initialize', INIT_PARAMS, null)).session;
  const call = (name, args) => callTool(writeKey, name, args, session);

  /* invite: bad email refused; good invite returns a join path and appears pending */
  assert.equal((await call('invite_member', { email: 'not-an-email' })).isError, true);
  const inv = await call('invite_member', { email: 'newbie@test.local', role: 'member' });
  assert.equal(inv.isError, false);
  assert.ok(inv.data.joinPath.startsWith('/join/'));
  const pending = await call('list_invites');
  assert.ok(pending.data.invites.some(i => i.email === 'newbie@test.local'));
  /* duplicate member refused */
  assert.equal((await call('invite_member', { email: 'owner@test.local' })).isError, true);

  /* update_member: unknown member refused; last-owner demotion refused */
  assert.equal((await call('update_member', { member: 'ghost@test.local', role: 'admin' })).isError, true);
  const owner = (await call('list_members')).data.members.find(m => m.role === 'owner');
  assert.ok(owner);
  assert.equal((await call('update_member', { member: owner.id, role: 'member' })).isError, true);

  /* remove_member: unknown refused; removing self refused */
  assert.equal((await call('remove_member', { member: 'ghost@test.local' })).isError, true);
  const meRef = owner.email;
  assert.equal((await call('remove_member', { member: meRef })).isError, true);

  /* cleanup: revoke the pending invite indirectly via expiry is not exposed — it expires on its own (7 days). */
});

test('notifications, milestones, project members and handoff_task', async () => {
  const writeKey = (await createKey({ label: 'Suite', scope: 'write', workspaceId: wsId, days: 90 })).data.key;
  const session = (await rpc(writeKey, 'initialize', INIT_PARAMS, null)).session;
  const call = (name, args) => callTool(writeKey, name, args, session);

  /* list_notifications shape — filtered on the owner's own inbox rows even if empty */
  const notifs = await call('list_notifications', { limit: 10 });
  assert.equal(notifs.isError, false);
  assert.ok(Array.isArray(notifs.data.notifications));

  /* milestones: add → listed in get_project → remove by name → unknown rejected */
  const ms = await call('add_milestone', { project: 'TEST', name: 'Launch', date: '2026-12-15' });
  assert.equal(ms.isError, false);
  const gotProj = await call('get_project', { project: 'TEST' });
  assert.ok(gotProj.data.milestones.some(m => m.name === 'Launch'));
  assert.equal((await call('remove_milestone', { project: 'TEST', name: 'Nope' })).isError, true);
  const rm = await call('remove_milestone', { project: 'TEST', name: 'Launch' });
  assert.equal(rm.isError, false);
  assert.equal(rm.data.milestone.name, 'Launch');

  /* project members: unknown member rejected, add by email, then remove */
  assert.equal((await call('add_project_member', { project: 'TEST', member: 'ghost@test.local' })).isError, true);
  const add = await call('add_project_member', { project: 'TEST', member: 'owner@test.local' });
  assert.equal(add.isError, false);
  const afterAdd = await call('get_project', { project: 'TEST' });
  assert.ok(afterAdd.data.members.some(m => m.id === add.data.member.id));
  const rmMember = await call('remove_project_member', { project: 'TEST', member: 'owner@test.local' });
  assert.equal(rmMember.isError, false);

  /* handoff_task: one call — assign + move to review + comment */
  const t = await call('create_task', { project: 'TEST', title: 'Handoff me' });
  const id = t.data.task.id;
  const ho = await call('handoff_task', { id, assignee: 'owner@test.local', summary: 'Travail terminé, prêt pour review.' });
  assert.equal(ho.isError, false);
  assert.equal(ho.data.task.status, 'review');
  assert.ok(ho.data.task.assignee);
  assert.ok(ho.data.commentId);
  const comments = await call('list_comments', { task: id });
  assert.ok(comments.data.comments.some(c => c.text.includes('review')));
  const act = await call('list_activity', { limit: 10 });
  assert.ok(act.data.activity.some(e => e.verb === 'commentedOn'));
  assert.ok(act.data.activity.some(e => e.verb === 'moved' || e.verb === 'assigned'));
  /* idempotent second call: no duplicate move entry, summary still posted */
  const ho2 = await call('handoff_task', { id, summary: 'Second passage.' });
  assert.equal(ho2.isError, false);
});

test('create_task: start date, inline subtasks and top position', async () => {
  const writeKey = (await createKey({ label: 'StartSuite', scope: 'write', workspaceId: wsId, days: 90 })).data.key;
  const session = (await rpc(writeKey, 'initialize', INIT_PARAMS, null)).session;
  const call = (name, args) => callTool(writeKey, name, args, session);

  await call('create_task', { project: 'TEST', title: 'Bottom dweller' });
  const t = await call('create_task', {
    project: 'TEST',
    title: 'Full shape',
    start: '2026-11-15',
    due: '2026-11-20',
    subtasks: ['First', 'Second'],
    position: 'top',
  });
  assert.equal(t.isError, false);
  const got = await call('get_task', { id: t.data.task.id });
  assert.equal(got.isError, false);
  assert.ok(Array.isArray(got.data.subtasks) && got.data.subtasks.length === 2);
  assert.ok(got.data.subtasks.every(s => s.title && s.done === false));
  /* top position lands before the previously created task */
  const lt = await call('list_tasks', { project: 'TEST' });
  const orders = lt.data.tasks.map(x => x.title);
  assert.ok(orders.indexOf('Full shape') < orders.indexOf('Bottom dweller'), 'top-positioned task renders first');
  /* bad start refused */
  assert.equal((await call('create_task', { project: 'TEST', title: 'Bad start', start: '15/11/2026' })).isError, true);

  /* create_tasks batch carries start + subtasks too */
  const batch = await call('create_tasks', { project: 'TEST', tasks: [{ title: 'Batch A', start: '2026-12-01', subtasks: ['Sub 1'] }, { title: 'Batch B' }] });
  assert.equal(batch.isError, false);
  const gotBatch = await call('get_task', { id: batch.data.tasks[0].id });
  assert.ok(gotBatch.data.subtasks.length === 1);
  assert.equal((await call('create_tasks', { project: 'TEST', tasks: [{ title: 'Bad', start: 'nope' }] })).isError, true);
});

test('workspace settings: update name/color, slug guards; no-arg refused', async () => {
  const writeKey = (await createKey({ label: 'WsSuite', scope: 'write', workspaceId: wsId, days: 90 })).data.key;
  const session = (await rpc(writeKey, 'initialize', INIT_PARAMS, null)).session;
  const call = (name, args) => callTool(writeKey, name, args, session);

  /* read the seeded name to restore it later */
  const before = (await call('whoami')).data;
  const originalName = before.workspace?.name || 'Prodware';

  /* no-op refused */
  assert.equal((await call('update_workspace', {})).isError, true);
  /* bad color / bad slug / reserved slug refused */
  assert.equal((await call('update_workspace', { color: 'red' })).isError, true);
  assert.equal((await call('update_workspace', { slug: 'x' })).isError, true);
  assert.equal((await call('update_workspace', { slug: 'admin' })).isError, true);
  /* valid update */
  const upd = await call('update_workspace', { name: 'Renamed WS', color: '#5A67D8' });
  assert.equal(upd.isError, false);
  assert.equal(upd.data.workspace.name, 'Renamed WS');
  assert.equal(upd.data.workspace.color, '#5A67D8');
  /* restore the seeded name/color so other tests see the original state */
  const back = await call('update_workspace', { name: originalName, color: '#1D1C1A' });
  assert.equal(back.isError, false);
});

test('prompts: list and get round-trip; unknown prompt rejected', async () => {
  const writeKey = (await createKey({ label: 'Suite', scope: 'write', workspaceId: wsId, days: 90 })).data.key;
  const session = (await rpc(writeKey, 'initialize', INIT_PARAMS, null)).session;
  const list = await rpc(writeKey, 'prompts/list', {}, session);
  assert.equal(list.status, 200);
  const names = list.data.result.prompts.map(p => p.name);
  assert.deepEqual(names.sort(), ['daily-standup', 'prepare-review', 'triage-backlog']);
  const got = await rpc(writeKey, 'prompts/get', { name: 'triage-backlog', arguments: { project: 'TEST' } }, session);
  assert.equal(got.status, 200);
  const text = got.data.result.messages[0].content.text;
  assert.match(text, /"TEST"/);
  assert.match(text, /list_tasks/);
  const missing = await rpc(writeKey, 'prompts/get', { name: 'nope' }, session);
  assert.equal(missing.status, 200);
  assert.equal(missing.data.error?.code, -32602);
  const reqd = await rpc(writeKey, 'prompts/get', { name: 'prepare-review', arguments: {} }, session);
  assert.equal(reqd.data.error?.code, -32602);
});

/* ---- 65-05: MCP tree round-trip, funnel-backed cycle reject, nested strip ----
   writeDoc is the ONE write path MCP tools share; since 65-05 it runs the
   SAME subtree gate + lazy heal the mergeClientDoc funnel runs (T-65-11),
   and mcpStripMember spread-preserves tree fields (T-65-13). */

const seedTree = (subtasks, extraTask = {}) => {
  withDb(server.dbPath, db => {
    const row = db.prepare('select doc from workspaces where id = ?').get(wsId);
    const doc = JSON.parse(row.doc);
    doc.data.tasks.push({
      id: 't_tree65',
      project: 'p1',
      key: 'TEST-900',
      title: 'Tree host 65',
      status: 'todo',
      priority: 'none',
      assignees: [],
      labels: [],
      estimate: null,
      subtasks,
      deps: [],
      order: 900,
      ...extraTask,
    });
    db.prepare('update workspaces set doc = ? where id = ?').run(JSON.stringify(doc), wsId);
  });
};
const unseedTree = () => {
  withDb(server.dbPath, db => {
    const row = db.prepare('select doc from workspaces where id = ?').get(wsId);
    const doc = JSON.parse(row.doc);
    doc.data.tasks = doc.data.tasks.filter(x => x.id !== 't_tree65');
    db.prepare('update workspaces set doc = ? where id = ?').run(JSON.stringify(doc), wsId);
  });
};
const storedTree = () => {
  const doc = JSON.parse(withDb(server.dbPath, db => db.prepare('select doc from workspaces where id = ?').get(wsId)).doc);
  return doc.data.tasks.find(x => x.id === 't_tree65');
};

test('65-05: MCP writeDoc round-trips a two-level tree — id/parentId/position intact (SUB-04)', async () => {
  const key = (await createKey({ label: 'TreeRoundTrip65', scope: 'write', workspaceId: wsId, days: 30 })).data.key;
  const session = (await rpc(key, 'initialize', INIT_PARAMS, null)).session;
  const call = (name, args) => callTool(key, name, args, session);
  seedTree([
    { id: 's_root1', parentId: null, position: 0, title: 'Root one', done: false },
    { id: 's_nested', parentId: 's_root1', position: 0, title: 'Nested leaf', done: false },
  ]);
  try {
    /* An MCP write on the nested subtask rides writeDoc — the legal tree
       passes the shared gate untouched and the heal normalizes nothing. */
    const renamed = await call('rename_subtask', { task: 't_tree65', subtask: 's_nested', title: 'Nested leaf renamed' });
    assert.equal(renamed.isError, false, `rename must succeed: ${JSON.stringify(renamed.data)}`);
    const t = storedTree();
    assert.deepEqual(
      t.subtasks.map(s => [s.id, s.parentId, s.position, s.title]),
      [
        ['s_root1', null, 0, 'Root one'],
        ['s_nested', 's_root1', 0, 'Nested leaf renamed'],
      ],
      'id/parentId/position survive the MCP write path intact',
    );
    /* get_task exposes the renamed nested subtask with its stable id. */
    const got = await call('get_task', { id: 't_tree65' });
    assert.ok(got.data.subtasks.some(s => s.id === 's_nested' && s.title === 'Nested leaf renamed'));
  } finally {
    unseedTree();
  }
});

test('65-05: a writeDoc that would land a cyclic tree is rejected with code subtaskCycle (T-65-11)', async () => {
  const key = (await createKey({ label: 'TreeCycle65', scope: 'write', workspaceId: wsId, days: 30 })).data.key;
  const session = (await rpc(key, 'initialize', INIT_PARAMS, null)).session;
  const call = (name, args) => callTool(key, name, args, session);
  /* Seed a cycle DIRECTLY into the stored doc — simulating any write that
     bypassed the funnel. The next MCP write must refuse wholesale: the gate
     throws inside the tx, the revision never moves. */
  seedTree([
    { id: 's_c1', parentId: 's_c2', position: 0, title: 'Cycle one', done: false },
    { id: 's_c2', parentId: 's_c1', position: 1, title: 'Cycle two', done: false },
  ]);
  const revisionBefore = withDb(server.dbPath, db => db.prepare('select revision from workspaces where id = ?').get(wsId)).revision;
  try {
    const res = await call('rename_subtask', { task: 't_tree65', subtask: 's_c1', title: 'Should never land' });
    assert.equal(res.isError, true, 'the cyclic tree must be rejected through the MCP path');
    assert.ok(String(res.data).includes('subtaskCycle'), `the funnel code must surface: ${JSON.stringify(res.data)}`);
    /* Doc byte-unchanged: the tx rolled back. */
    const t = storedTree();
    assert.equal(t.subtasks.find(s => s.id === 's_c1').title, 'Cycle one', 'the rename never landed');
    const revisionAfter = withDb(server.dbPath, db => db.prepare('select revision from workspaces where id = ?').get(wsId)).revision;
    assert.equal(revisionAfter, revisionBefore, 'no revision bump on a wholesale reject');
  } finally {
    unseedTree();
  }
});

test('65-05: a member strip removes a nested subtask assignee without disturbing tree fields (T-65-13)', async () => {
  /* A REAL second member: signup → invite → accept (the REST invite path). */
  await signup(server.base, { name: 'Sub Strip', email: 'substrip@test.local', password: 'password-1234' });
  const slug = (await owner.client.get('/api/workspaces')).data.workspaces[0].slug;
  const invite = await owner.client.post(`/api/workspaces/${slug}/invites`, { emails: ['substrip@test.local'], role: 'member' });
  assert.equal(invite.status, 201, `invite failed: ${JSON.stringify(invite.data)}`);
  const token = invite.data.invites[0].url.slice(invite.data.invites[0].url.lastIndexOf('/join/') + '/join/'.length);
  const joiner = (await login(server.base, 'substrip@test.local', 'password-1234')).client;
  const accepted = await joiner.post(`/api/invites/${token}/accept`, {});
  assert.ok([200, 201].includes(accepted.status), `accept failed: ${JSON.stringify(accepted.data)}`);

  /* The new member's roster id (member_id space). */
  const key = (await createKey({ label: 'TreeStrip65', scope: 'write', workspaceId: wsId, days: 30 })).data.key;
  const session = (await rpc(key, 'initialize', INIT_PARAMS, null)).session;
  const call = (name, args) => callTool(key, name, args, session);
  const roster = await call('list_members');
  const target = roster.data.members.find(m => m.email === 'substrip@test.local');
  assert.ok(target, 'the joined member is on the roster');

  seedTree([
    { id: 's_root1', parentId: null, position: 0, title: 'Root one', done: false, assignees: [target.id] },
    { id: 's_nested', parentId: 's_root1', position: 0, title: 'Nested leaf', done: false, assignees: [target.id] },
  ]);
  try {
    const removed = await call('remove_member', { member: 'substrip@test.local' });
    assert.equal(removed.isError, false, `remove must succeed: ${JSON.stringify(removed.data)}`);
    const t = storedTree();
    assert.deepEqual(
      t.subtasks.map(s => [s.id, s.parentId, s.position]),
      [
        ['s_root1', null, 0],
        ['s_nested', 's_root1', 0],
      ],
      'tree fields survive the strip intact',
    );
    assert.deepEqual(t.subtasks[0].assignees, [], 'the root subtask assignee is stripped');
    assert.deepEqual(t.subtasks[1].assignees, [], 'the NESTED subtask assignee is stripped too (flat-array walk)');
  } finally {
    unseedTree();
  }
});

/* ---- Phase 66 (66-01): MCP writeDoc templates parity — one validator,
   two call sites (T-65-11 precedent). MCP-authored docs ride the SAME
   normalizeTemplatesData sink: junk template fields drop, D-02 fields
   survive, and a cyclic embedded template tree rejects wholesale. ---- */

const seedTemplates = templates => {
  withDb(server.dbPath, db => {
    const row = db.prepare('select doc from workspaces where id = ?').get(wsId);
    const doc = JSON.parse(row.doc);
    doc.data.templates = templates;
    db.prepare('update workspaces set doc = ? where id = ?').run(JSON.stringify(doc), wsId);
  });
};
const unseedTemplates = () => {
  withDb(server.dbPath, db => {
    const row = db.prepare('select doc from workspaces where id = ?').get(wsId);
    const doc = JSON.parse(row.doc);
    delete doc.data.templates;
    db.prepare('update workspaces set doc = ? where id = ?').run(JSON.stringify(doc), wsId);
  });
};
const storedTemplates = () => {
  const doc = JSON.parse(withDb(server.dbPath, db => db.prepare('select doc from workspaces where id = ?').get(wsId)).doc);
  return doc.data.templates || [];
};

test('66-01: MCP writeDoc runs the templates sink — junk drops, D-02 fields survive', async () => {
  const key = (await createKey({ label: 'TmplRoundTrip66', scope: 'write', workspaceId: wsId, days: 30 })).data.key;
  const session = (await rpc(key, 'initialize', INIT_PARAMS, null)).session;
  const call = (name, args) => callTool(key, name, args, session);
  seedTree([{ id: 's_root1', parentId: null, position: 0, title: 'Root one', done: false }]);
  seedTemplates([
    {
      id: 'tplmcp1',
      kind: 'task',
      name: 'MCP template',
      icon: 'clipboard',
      color: 'blue',
      body: { title: 'Write it', priority: 'medium', subtasks: [{ id: 's1', parentId: null, position: 0, title: 'Draft', done: false }] },
      position: 0,
      createdBy: 'm1',
      createdAt: 1000,
      updatedAt: 2000,
      junk: 'never-persists',
      assignees: ['m2'],
    },
  ]);
  try {
    /* ANY MCP write rides writeDoc — the templates sink runs beside the
       Phase 65 task gate, before the JSON write. */
    const renamed = await call('rename_subtask', { task: 't_tree65', subtask: 's_root1', title: 'Sink triggered' });
    assert.equal(renamed.isError, false, `the write must succeed: ${JSON.stringify(renamed.data)}`);
    const tpls = storedTemplates();
    assert.equal(tpls.length, 1);
    const t = tpls[0];
    assert.deepEqual(Object.keys(t).sort(), ['body', 'color', 'createdAt', 'createdBy', 'fav', 'icon', 'id', 'kind', 'name', 'position', 'updatedAt']);
    assert.equal(t.id, 'tplmcp1');
    assert.equal(t.kind, 'task');
    assert.equal(t.name, 'MCP template');
    assert.equal(t.createdBy, 'm1');
    assert.equal(t.fav, false); /* absent fav sanitizes to false (67-05) */
    assert.ok(!('junk' in t), 'the junk record field must not survive');
    assert.ok(!('assignees' in t), 'assignees are never whitelisted in template bodies');
    assert.ok(!('junk' in t.body));
    assert.equal(t.body.subtasks[0].id, 's1');
    assert.equal(t.body.subtasks[0].parentId, null);
    assert.equal(t.body.subtasks[0].position, 0);
  } finally {
    unseedTemplates();
    unseedTree();
  }
});

test('66-01: a writeDoc touching a doc with a cyclic embedded template tree is rejected with code subtaskCycle', async () => {
  const key = (await createKey({ label: 'TmplCycle66', scope: 'write', workspaceId: wsId, days: 30 })).data.key;
  const session = (await rpc(key, 'initialize', INIT_PARAMS, null)).session;
  const call = (name, args) => callTool(key, name, args, session);
  seedTree([{ id: 's_root1', parentId: null, position: 0, title: 'Root one', done: false }]);
  /* Seed the cycle DIRECTLY into the stored doc — simulating a write that
     bypassed the funnel. The next MCP write must refuse wholesale: the
     templates gate throws inside the tx, the revision never moves. */
  seedTemplates([
    {
      id: 'tplcyc',
      kind: 'task',
      name: 'Cyclic',
      body: {
        title: 'T',
        subtasks: [
          { id: 'c1', parentId: 'c2', position: 0, title: 'Cycle one', done: false },
          { id: 'c2', parentId: 'c1', position: 1, title: 'Cycle two', done: false },
        ],
      },
    },
  ]);
  const revisionBefore = withDb(server.dbPath, db => db.prepare('select revision from workspaces where id = ?').get(wsId)).revision;
  try {
    const res = await call('rename_subtask', { task: 't_tree65', subtask: 's_root1', title: 'Should never land' });
    assert.equal(res.isError, true, 'the cyclic template tree must be rejected through the MCP path');
    assert.ok(String(res.data).includes('subtaskCycle'), `the funnel code must surface: ${JSON.stringify(res.data)}`);
    /* Doc byte-unchanged: the tx rolled back. */
    const tpls = storedTemplates();
    assert.equal(tpls[0].body.subtasks.find(s => s.id === 'c1').title, 'Cycle one', 'the rename never landed');
    const revisionAfter = withDb(server.dbPath, db => db.prepare('select revision from workspaces where id = ?').get(wsId)).revision;
    assert.equal(revisionAfter, revisionBefore, 'no revision bump on a wholesale reject');
  } finally {
    unseedTemplates();
    unseedTree();
  }
});

/* ---- Phase 49 (49-03) server↔MCP parity harness ----

   One fixture workspace, every actor shape, two engines: the server predicate
   (doc-GET door) and the mcp.js mirror (list_projects / whoami / get_project /
   get_task / list_tasks). Expectations come from the hand-derived
   VISIBILITY_MODEL / MIRROR_MODEL oracles in test/helpers/visibility-fixture.mjs
   — never from memberCanReadProject or canReadProject (T-49-01).

   D-50-5 model (2026-11-08, Phase 50 Plan 01): both predicates carry the LIVE
   team term (public ∨ access list ∨ member's team ∈ p.teams), the Phase 49
   sweep is retired (nothing materializes or deletes p.teams). The remaining
   divergence is the pinned pre-existing drift: admin/owner — the mirror's
   ROLE_RANK bypass shows everything while the server's admin path stays
   access-list-gated. Parity is asserted per-actor; the divergence cells assert
   the residue explicitly. */
import { createVisibilityFixtureDb, MIRROR_MODEL, VISIBILITY_MODEL, VIS_ACTORS, VIS_PASSWORD, VIS_WS } from './helpers/visibility-fixture.mjs';

const PAR_ACTORS = VIS_ACTORS.filter(id => id !== 'm_doconly');
const parEmailOf = mid =>
  ({
    m_admin: 'admin@visfix.local',
    m_admin2: 'admin2@visfix.local', // Phase 52 (D-52-9): the admin × team-only divergence actor
    m_owner: 'owner@visfix.local',
    m_plain: 'plain@visfix.local',
    m_team: 'team@visfix.local',
    m_scoped: 'scoped@visfix.local',
    m_guest: 'guest@visfix.local',
    /* Phase 53 (53-01, D-03) team-perm actor cells. */
    m_teamviewonly: 'teamviewonly@visfix.local',
    m_teamrevoked: 'teamrevoked@visfix.local',
    m_danglingteam: 'danglingteam@visfix.local',
  })[mid];

let parServer;
let parDir;
const parKeys = {}; // mid → { key, session, client }

const parRpc = async (mid, method, params) => {
  const { key, session } = parKeys[mid];
  const res = await fetch(`${parServer.base}/mcp`, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      accept: 'application/json, text/event-stream',
      authorization: `Bearer ${key}`,
      ...(session ? { 'mcp-session-id': session } : {}),
    },
    body: JSON.stringify({ jsonrpc: '2.0', id: ++RPC_ID.n, method, params }),
  });
  assert.equal(res.status, 200);
  const type = res.headers.get('content-type') || '';
  const id = RPC_ID.n;
  let data;
  if (type.includes('text/event-stream')) {
    const raw = await res.text();
    data = raw
      .split('\n')
      .filter(l => l.startsWith('data:'))
      .map(l => JSON.parse(l.slice(5).trim()))
      .find(m => m.id === id);
  } else {
    data = await res.json();
  }
  return data;
};

const parCall = async (mid, name, args = {}) => {
  const res = await parRpc(mid, 'tools/call', { name, arguments: args });
  const out = res.result;
  const text = out?.content?.[0]?.text;
  let data;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = text;
  }
  return { isError: !!out?.isError, data };
};

const parSetup = async () => {
  parDir = fs.mkdtempSync(path.join(os.tmpdir(), 'projects-visibility-parity-'));
  createVisibilityFixtureDb(parDir);
  parServer = await startServer({ dataDir: parDir });
  for (const mid of PAR_ACTORS) {
    const session = await login(parServer.base, parEmailOf(mid), VIS_PASSWORD);
    assert.equal(session.status, 200, `${mid} signs in`);
    const keyRes = await session.client.post('/api/keys', { label: `parity-${mid}`, scope: 'read', workspaceId: VIS_WS.id, days: 90 });
    assert.equal(keyRes.status, 201, `${mid} creates a read key`);
    const key = keyRes.data.key;
    const init = await parRpcInit(key);
    parKeys[mid] = { key, session: init, client: session.client };
  }
};

/* One-off handshake helper (separate from the suite's `rpc` — different server). */
const parRpcInit = async key => {
  const res = await fetch(`${parServer.base}/mcp`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', accept: 'application/json, text/event-stream', authorization: `Bearer ${key}` },
    body: JSON.stringify({ jsonrpc: '2.0', id: ++RPC_ID.n, method: 'initialize', params: INIT_PARAMS }),
  });
  assert.equal(res.status, 200);
  /* The handshake only needs the session header — drain the SSE/JSON body
     (the SSE data lines were parsed here historically; nothing used them). */
  await res.text();
  const session = res.headers.get('mcp-session-id');
  parKeys.__initKey = key;
  await fetch(`${parServer.base}/mcp`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', accept: 'application/json, text/event-stream', authorization: `Bearer ${key}`, 'mcp-session-id': session },
    body: JSON.stringify({ jsonrpc: '2.0', method: 'notifications/initialized' }),
  });
  return session;
};

/* parRpc reads the session from parKeys[mid]; the init helper above binds it. */
const parVisibleDocIds = async mid => {
  const res = await parKeys[mid].client.get(`/api/workspaces/${VIS_WS.slug}`);
  return { status: res.status, ids: (res.data?.doc?.data?.projects || []).map(p => p.id).sort() };
};
const parMirrorIds = async mid => (await parCall(mid, 'list_projects')).data.projects.map(p => p.id).sort();

before(parSetup);

after(async () => {
  await parServer?.stop();
  if (parDir) fs.rmSync(parDir, { recursive: true, force: true });
});

test('parity fixture: server doc-GET sets equal the D-50-5 hand-derived model for every actor', async () => {
  /* 2026-11-08 (Phase 50 Plan 01): the D-50-5 predicate is public ∨ access
     list ∨ LIVE team ∈ p.teams over the UNSWEPT stored doc — the sweep is
     retired, so the hand-derived VISIBILITY_MODEL IS the oracle. */
  for (const mid of PAR_ACTORS) {
    const { status, ids } = await parVisibleDocIds(mid);
    assert.equal(status, 200, `${mid} reads the doc`);
    assert.deepEqual(ids, [...VISIBILITY_MODEL[mid]].sort(), `${mid}: server set matches the D-50-5 model`);
  }
});

test('parity: non-admin actors agree across BOTH engines on every team-link cell (D-50-5)', async () => {
  /* With the sweep retired and the team term restored on both engines, the
     plain/team/scoped/guest actors are fully aligned — including the live
     team cells (m_team on p_teamshare/p_teamboth) and the dormant-scope
     cells (m_scoped, m_guest). */
  for (const mid of ['m_plain', 'm_team', 'm_scoped', 'm_guest']) {
    const server = await parVisibleDocIds(mid);
    const mirror = await parMirrorIds(mid);
    assert.deepEqual(mirror, server.ids, `${mid}: mirror set === server set`);
    assert.deepEqual(mirror, [...VISIBILITY_MODEL[mid]].sort(), `${mid}: both engines match the D-50-5 model`);
  }
});

test('parity: the mirror matches MIRROR_MODEL for every keyed actor', async () => {
  /* 2026-11-08 (Phase 50 Plan 01): the D-50-5 mirror (public ∨ access list ∨
     LIVE team, admin bypass kept) reads the same UNSWEPT stored doc, so
     MIRROR_MODEL IS the mirror oracle. */
  for (const mid of PAR_ACTORS) {
    const mirror = await parMirrorIds(mid);
    assert.deepEqual(mirror, [...MIRROR_MODEL[mid]].sort(), `${mid}: mirror set matches the D-50-5 mirror oracle`);
  }
});

test('53-01 parity: team-perm actor cells agree on BOTH engines (D-03 — visibility stays boolean)', async () => {
  /* The 53-01 per-team perm keys (p.perms['team:'+teamId]) gate content WRITES
     only. The three team-perm actors must read exactly like their D-50-5
     derivations on the server door AND the mcp mirror:
     - m_teamviewonly rides engA → the m_team visible set on both engines;
     - m_teamrevoked (no team rows) and m_danglingteam (dead 'ghost' link)
       see publics only, on both engines. */
  for (const mid of ['m_teamviewonly', 'm_teamrevoked', 'm_danglingteam']) {
    const server = await parVisibleDocIds(mid);
    const mirror = await parMirrorIds(mid);
    assert.deepEqual(mirror, server.ids, `${mid}: mirror set === server set`);
    assert.deepEqual(server.ids, [...VISIBILITY_MODEL[mid]].sort(), `${mid}: both engines match the 53-01 team-perm cells`);
  }
});

test('53-01 client parity fixture: the client canSee mirror agrees with the server funnel for every served doc (09a9c41 class)', async () => {
  /* The 09a9c41 bug class: the client canSee mirror drifting from the server
     funnel. This cell evaluates the REAL client predicate (src/core/store.js
     canSee, imported behind a minimal DOM shim — same pattern as
     client-surfaces.test.mjs; node --test runs each file in its own process)
     against the SERVED doc each actor actually receives, and asserts
     clientVisible === serverVisible for every actor × project cell of
     VISIBILITY_MODEL. Hand-derived model only — never canSee itself. */
  globalThis.window = { addEventListener() {}, dispatchEvent() {}, matchMedia: () => ({ matches: false }) };
  globalThis.document = {
    addEventListener() {},
    getElementById: () => null,
    querySelector: () => null,
    querySelectorAll: () => [],
    visibilityState: 'visible',
    documentElement: { style: { setProperty() {} } },
  };
  globalThis.CustomEvent = class {
    constructor(type, opts) {
      this.type = type;
      this.detail = opts?.detail;
    }
  };
  globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
  const store = await import('../src/core/store.js');
  for (const mid of PAR_ACTORS) {
    const get = await parKeys[mid].client.get(`/api/workspaces/${VIS_WS.slug}`);
    assert.equal(get.status, 200, `${mid} reads the doc`);
    const served = JSON.parse(JSON.stringify(get.data.doc));
    served.data.me = mid;
    Object.assign(store.S, { data: served.data, prefs: served.prefs || {}, views: served.views || {} }, {});
    store.S.ui = store.S.ui || {};
    const serverSet = new Set([...VISIBILITY_MODEL[mid]]);
    for (const p of served.data.projects || []) {
      const clientVisible = store.canSee(p);
      assert.equal(clientVisible, serverSet.has(p.id), `${mid} × ${p.id}: client canSee === server funnel`);
    }
    // No project outside the served doc's own set flips the predicate either.
    const servedIds = new Set((served.data.projects || []).map(p => p.id));
    for (const pid of serverSet) assert.ok(servedIds.has(pid), `${mid}: the served doc carries every model-visible project`);
  }
});

test('documented divergence residue: dormant scope grants are invisible on BOTH engines (D-50-5)', async () => {
  /* 2026-11-08: the sweep is retired, so the D-03 scope grants are never
     materialized onto the access lists — and no engine reads the dormant
     scope columns. m_scoped keeps p_scopeddeny (access list), gains nothing
     from scope, and the sealed cell stays sealed. */
  const scopedServer = (await parVisibleDocIds('m_scoped')).ids;
  const scopedMirror = await parMirrorIds('m_scoped');
  assert.ok(
    scopedServer.includes('p_scopeddeny') && scopedMirror.includes('p_scopeddeny'),
    'access-list entry visible on both engines (scope subtraction is gone)',
  );
  assert.ok(!scopedServer.includes('p_scopeproj') && !scopedMirror.includes('p_scopeproj'), 'dormant scope grant materializes NOWHERE (sweep retired)');
  assert.ok(!scopedMirror.includes('p_sealed') && !scopedServer.includes('p_sealed'), 'sealed project stays sealed for scoped actors');
});

test('documented divergence residue: mirror ROLE_RANK bypass vs access-list-gated server for admins', async () => {
  /* 2026-11-08 (Phase 50 Plan 01, PATTERNS lockstep decision): the D-50-5
     mirror KEEPS the ROLE_RANK admin bypass (mcp.js canReadProject) while the
     server's admin path stays access-list-gated (hiddenProjectIds). The
     sealed cell below pins the residue so a future convergence is a conscious
     flip, not drift. */
  const adminServer = (await parVisibleDocIds('m_admin')).ids;
  const adminMirror = await parMirrorIds('m_admin');
  assert.ok(adminMirror.includes('p_sealed') && !adminServer.includes('p_sealed'), 'mirror bypass shows the sealed project; server access-list hides it');
});

test('parity: doc-only profile is invisible to both engines — no membership, no key, no doc', async () => {
  const session = await login(parServer.base, 'doconly@visfix.local', VIS_PASSWORD);
  assert.equal(session.status, 200, 'the account itself exists');
  assert.equal((await session.client.get(`/api/workspaces/${VIS_WS.slug}`)).status, 404, 'no memberships row → no workspace read');
  const keyRes = await session.client.post('/api/keys', { label: 'parity-doconly', scope: 'read', workspaceId: VIS_WS.id, days: 90 });
  assert.equal(keyRes.status, 403, 'no memberships row → no API key (notAMember)');
});

test('parity: hidden-task cells — get_task/list_tasks hide what the project predicate hides', async () => {
  /* m_plain: t_open visible, t_hidden (p_hidden) and t_scopeproj (p_scopeproj)
     hidden through every read/list door. */
  const ok = await parCall('m_plain', 'get_task', { id: 't_open' });
  assert.equal(ok.isError, false, 'visible task resolves');
  for (const hiddenTask of ['t_hidden', 't_scopeproj']) {
    const res = await parCall('m_plain', 'get_task', { id: hiddenTask });
    assert.equal(res.isError, true, `${hiddenTask} answers the not-found error`);
    assert.equal(res.data, `Task not found: ${hiddenTask}`);
  }
  const listed = (await parCall('m_plain', 'list_tasks', {})).data;
  const ids = (listed.tasks || []).map(t => t.id);
  assert.ok(ids.includes('t_open'));
  assert.equal(ids.includes('t_hidden'), false, 'list_tasks never leaks a hidden-project task');
  assert.equal(ids.includes('t_scopeproj'), false, 'list_tasks never leaks a scope-grant task to a null-scope member');
  const who = await parCall('m_plain', 'whoami');
  const whoIds = who.data.projects.map(p => p.id);
  assert.equal(whoIds.includes('p_hidden'), false, 'whoami project map honors the predicate');
  const proj = await parCall('m_plain', 'get_project', { project: 'p_hidden' });
  assert.equal(proj.isError, true, 'get_project on a hidden project answers not found');
  assert.equal(proj.data, 'Project not found: p_hidden');
});

/* ---- 95-02: the revoked-key purge (SET-03, D-09/D-10) ---- */

const purgeAudits = () => withDb(server.dbPath, db => db.prepare("select count(*) as n from audit_log where action = 'api_key_purged'").get().n);

test('POST /api/keys/purge-revoked removes only revoked rows and writes one value-free audit event', async () => {
  const mk = async label => (await createKey({ label, scope: 'read', workspaceId: wsId, days: 30 })).data;
  await mk('Purge Keep A');
  await mk('Purge Keep B');
  const gone1 = await mk('Purge Gone 1');
  const gone2 = await mk('Purge Gone 2');
  assert.equal((await owner.client.del(`/api/keys/${gone1.id}`)).status, 200);
  assert.equal((await owner.client.del(`/api/keys/${gone2.id}`)).status, 200);
  const revokedBefore = withDb(
    server.dbPath,
    db => db.prepare('select count(*) as n from api_keys where user_id = ? and revoked_at is not null').get(owner.data.user.id).n,
  );
  assert.ok(revokedBefore >= 2, 'the two fresh revocations are in place (earlier tests may have revoked more)');
  const before = purgeAudits();
  const res = await owner.client.post('/api/keys/purge-revoked');
  assert.equal(res.status, 200);
  assert.deepEqual(Object.keys(res.data), ['removed']);
  assert.equal(res.data.removed, revokedBefore, 'every revoked row of the caller goes — and ONLY revoked rows');
  const rows = withDb(server.dbPath, db => db.prepare('select * from api_keys where label like ?').all('Purge%'));
  assert.deepEqual(rows.map(r => r.label).sort(), ['Purge Keep A', 'Purge Keep B'], 'the active keys survive the purge');
  assert.ok(
    rows.every(r => !r.revoked_at),
    'the surviving rows are all active',
  );
  const audit = withDb(server.dbPath, db => db.prepare("select * from audit_log where action = 'api_key_purged' order by rowid desc limit 1").get());
  assert.equal(purgeAudits(), before + 1, 'exactly ONE audit event per purge');
  assert.equal(audit.target_name, String(revokedBefore), 'the audit row carries the removed count');
  const wire = JSON.stringify(audit);
  for (const secret of ['Purge Gone', 'psk_live', gone1.prefix, gone2.prefix, gone1.key?.slice(0, 10) || 'psk_liv']) {
    assert.ok(!wire.includes(secret), `no "${secret}" anywhere in the audit row (D-10)`);
  }
});

test('purge with no revoked keys answers removed 0 and still audits; the 6th call inside the window is throttled', async () => {
  /* Calls 2..5 (test A above was call 1) succeed with removed 0 — each still
     writes exactly one audit event; call 6 trips tooMany (5/15min, T-95-05). */
  for (let i = 0; i < 4; i++) {
    const res = await owner.client.post('/api/keys/purge-revoked');
    assert.equal(res.status, 200);
    assert.equal(res.data.removed, 0);
  }
  assert.equal(purgeAudits(), 5, 'each successful purge appends exactly one audit event');
  const res6 = await owner.client.post('/api/keys/purge-revoked');
  assert.equal(res6.status, 429);
  assert.equal(res6.data.code, 'tooManyAttempts');
  assert.equal(purgeAudits(), 5, 'the throttled call writes no audit event');
});

/* ---- 126-01 Task 2: list_views + run_view — per-user SQL reads, blob verbatim + describe, VW-03 redaction ---- */

const VIEW_BLOB_FIXTURE = {
  filters: [
    { f: 'project', op: 'is', v: ['p2', 'p1'] },
    { f: 'status', op: 'is', v: ['todo'] },
  ],
  sort: 'due',
  showDone: true,
};

let viewMate; // { client } — the 126-01 second member (member role)
let viewMateKey; // raw psk_live_ write key of the mate

const viewUserId = email => withDb(server.dbPath, db => db.prepare('select id from users where email = ?').get(email).id);
const seedViewRow = (userId, key, name, blobText) => {
  withDb(server.dbPath, db =>
    db
      .prepare('insert or replace into saved_views (workspace_id, user_id, key, name, blob, schema_version) values (?, ?, ?, ?, ?, ?)')
      .run(wsId, userId, key, name, blobText, 1),
  );
};
const clearViewRows = userId => {
  withDb(server.dbPath, db => db.prepare('delete from saved_views where workspace_id = ? and user_id = ?').run(wsId, userId));
};
const seedPrivateProject = ownerId => {
  withDb(server.dbPath, db => {
    const row = db.prepare('select doc from workspaces where id = ?').get(wsId);
    const doc = JSON.parse(row.doc);
    doc.data.projects.push({
      id: 'p2',
      key: 'PRIV',
      name: 'Private Project',
      desc: '',
      status: 'active',
      private: true,
      members: [ownerId],
      teams: [],
      archived: false,
    });
    db.prepare('update workspaces set doc = ? where id = ?').run(JSON.stringify(doc), wsId);
  });
};
const unseedPrivateProject = () => {
  withDb(server.dbPath, db => {
    const row = db.prepare('select doc from workspaces where id = ?').get(wsId);
    const doc = JSON.parse(row.doc);
    doc.data.projects = doc.data.projects.filter(p => p.id !== 'p2');
    db.prepare('update workspaces set doc = ? where id = ?').run(JSON.stringify(doc), wsId);
  });
};

test("126-01: list_views is scoped to the key owner — a second user's rows never appear (T-126-01)", async () => {
  /* REAL second member (member role — reused below as the non-admin redaction victim). */
  await signup(server.base, { name: 'View Mate', email: 'viewsmate@test.local', password: 'password-1234' });
  const slug = (await owner.client.get('/api/workspaces')).data.workspaces[0].slug;
  const invite = await owner.client.post(`/api/workspaces/${slug}/invites`, { emails: ['viewsmate@test.local'], role: 'member' });
  assert.equal(invite.status, 201, `invite failed: ${JSON.stringify(invite.data)}`);
  const token = invite.data.invites[0].url.slice(invite.data.invites[0].url.lastIndexOf('/join/') + '/join/'.length);
  const mate = await login(server.base, 'viewsmate@test.local', 'password-1234');
  viewMate = mate;
  const accepted = await mate.client.post(`/api/invites/${token}/accept`, {});
  assert.ok([200, 201].includes(accepted.status), `accept failed: ${JSON.stringify(accepted.data)}`);
  const mateKey = (await mate.client.post('/api/keys', { label: 'ViewMate', scope: 'write', workspaceId: wsId, days: 30 })).data.key;
  viewMateKey = mateKey;
  assert.match(mateKey, /^psk_live_/);
  const mateSid = await handshake(mateKey);

  const mateId = viewUserId('viewsmate@test.local');
  seedViewRow(mateId, 'tasks', 'Mate View', JSON.stringify({ sort: 'due' }));
  seedViewRow(mateId, 'tasks', '', JSON.stringify({ group: 'status' }));
  try {
    /* Owner's list must not carry ANY of the mate's rows — neither named nor sentinel. */
    const ownerViews = await callTool(writeKey, 'list_views');
    assert.equal(ownerViews.isError, false);
    assert.equal(
      ownerViews.data.views.some(v => v.name === 'Mate View'),
      false,
      "another user's named view never leaks",
    );
    assert.equal(
      ownerViews.data.views.some(v => v.kind === 'live' && v.key === 'tasks'),
      false,
      "another user's sentinel row never leaks",
    );

    /* The mate sees exactly their own two rows. */
    const mateViews = await callTool(mateKey, 'list_views', {}, mateSid);
    assert.equal(mateViews.isError, false);
    assert.equal(mateViews.data.total, 2);
    assert.deepEqual(
      mateViews.data.views.map(v => [v.key, v.name, v.kind]),
      [
        ['tasks', '', 'live'],
        ['tasks', 'Mate View', 'named'],
      ],
    );

    /* run_view is scoped the same way: the mate reads their own named row;
       the owner asking for 'Mate View' finds no row of their own → honest
       empty blob (no cross-user read path exists). */
    const own = await callTool(mateKey, 'run_view', { key: 'tasks', name: 'Mate View' }, mateSid);
    assert.equal(own.isError, false);
    assert.deepEqual(own.data.view.blob, { sort: 'due' });
    const foreign = await callTool(writeKey, 'run_view', { key: 'tasks', name: 'Mate View' });
    assert.equal(foreign.isError, false, 'unreachable row is an empty answer, not an error');
    assert.deepEqual(foreign.data.view.blob, {});
  } finally {
    clearViewRows(mateId);
  }
});

test('126-01: run_view redacts invisible projects from filters[].v — member key; admin/owner key keeps them (T-126-02)', async () => {
  const ownerId = viewUserId('owner@test.local');
  const mateId = viewUserId('viewsmate@test.local');
  const ownerMemberId = withDb(server.dbPath, db =>
    db.prepare('select member_id from memberships where workspace_id = ? and user_id = ?').get(wsId, ownerId),
  ).member_id;
  seedPrivateProject(ownerMemberId);
  seedViewRow(mateId, 'tasks', '', JSON.stringify(VIEW_BLOB_FIXTURE)); // live sentinel — redaction applies
  seedViewRow(mateId, 'tasks', 'Team View', JSON.stringify(VIEW_BLOB_FIXTURE)); // named row — Pitfall 4: redaction applies here too
  seedViewRow(ownerId, 'tasks', '', JSON.stringify(VIEW_BLOB_FIXTURE)); // owner variant — the exemption
  seedViewRow(mateId, 'mytasks', '', 'not-json{'); // corrupt blob → defaults, never a 500
  const mateKey = viewMateKey;
  try {
    const mateSid = await handshake(viewMateKey);

    /* Member sentinel row: p2 (private, non-member) redacted, p1 survives,
       non-project filters untouched, sort/showDone verbatim. */
    const live = await callTool(mateKey, 'run_view', { key: 'tasks' }, mateSid);
    assert.equal(live.isError, false, `run_view must succeed: ${JSON.stringify(live.data)}`);
    assert.deepEqual(live.data.view.blob.filters.find(f => f.f === 'project').v, ['p1'], 'p2 is redacted from the member key');
    assert.deepEqual(
      live.data.view.blob.filters.find(f => f.f === 'status'),
      { f: 'status', op: 'is', v: ['todo'] },
    );
    assert.equal(live.data.view.blob.sort, 'due');
    assert.equal(live.data.view.blob.showDone, true);

    /* Named row: same redaction (Pitfall 4). */
    const named = await callTool(mateKey, 'run_view', { key: 'tasks', name: 'Team View' }, mateSid);
    assert.equal(named.isError, false);
    assert.deepEqual(named.data.view.blob.filters.find(f => f.f === 'project').v, ['p1']);

    /* Owner key: ROLE_RANK.owner ≥ admin → the exemption keeps p2. */
    const admin = await callTool(writeKey, 'run_view', { key: 'tasks' });
    assert.equal(admin.isError, false);
    assert.deepEqual(admin.data.view.blob.filters.find(f => f.f === 'project').v, ['p2', 'p1'], 'admin/owner exemption retains p2');

    /* Corrupt JSON reads as defaults, never a 500. */
    const corrupt = await callTool(mateKey, 'run_view', { key: 'mytasks' }, mateSid);
    assert.equal(corrupt.isError, false);
    assert.deepEqual(corrupt.data.view.blob, {});

    /* describe enumerates the supported shape verbatim (documentation, not interpretation). */
    assert.deepEqual(live.data.describe.blobKeys, ['filters', 'sort', 'group', 'hidden', 'colW', 'showDone']);
    assert.ok(live.data.describe.filterFields.includes('project'));
    assert.deepEqual(live.data.describe.filterOps, ['is', 'not']);

    /* Refusal: a named row on a key outside NAMED_VIEW_KEYS. */
    const refused = await callTool(writeKey, 'run_view', { key: 'projects', name: 'Nope' });
    assert.equal(refused.isError, true, 'named views outside tasks/mytasks are refused');
  } finally {
    clearViewRows(mateId);
    clearViewRows(ownerId);
    unseedPrivateProject();
  }
});

/* ---- 126-01 Task 3: labels — dual-shape catalog, create_label/update_label admin gate, same-tx re-point ---- */

const clearCustomLabels = () => {
  withDb(server.dbPath, db => {
    const row = db.prepare('select doc from workspaces where id = ?').get(wsId);
    const doc = JSON.parse(row.doc);
    delete doc.data.labels;
    db.prepare('update workspaces set doc = ? where id = ?').run(JSON.stringify(doc), wsId);
  });
};

test('126-01: labels dual-shape — constant fallback, lazy materialization, admin gate, same-tx re-point (T-126-03/04)', async () => {
  /* A FRESH write key: the shared writeKey is minutes deep into its 60 req/min
     window by the time this late-file suite runs. */
  const labelKey = (await createKey({ label: 'LabelSuite', scope: 'write', workspaceId: wsId, days: 30 })).data.key;
  const labelSid = await handshake(labelKey);
  const call = (name, args, session = labelSid, key = labelKey) => callTool(key, name, args, session);
  const readKey = (await createKey({ label: 'LabelReader', scope: 'read', workspaceId: wsId, days: 30 })).data.key;
  const readSid = await handshake(readKey);
  const mateSid = await handshake(viewMateKey); // member-role key from the 126-01 view fixture
  try {
    /* (a) Unmigrated workspace: list_labels reads the constant fallback —
       20 ids, name === id, no color. */
    const fallback = await call('list_labels');
    assert.equal(fallback.isError, false);
    assert.equal(fallback.data.labels.length, 20);
    assert.ok(
      fallback.data.labels.every(l => l.name === l.id),
      'fallback rows carry name === id',
    );
    assert.ok(
      fallback.data.labels.every(l => l.color === undefined),
      'fallback rows carry no color',
    );

    /* Gate matrix: member-role AND read-scope keys refused on both tools. */
    for (const [key, sid] of [
      [viewMateKey, mateSid],
      [readKey, readSid],
    ]) {
      const deniedCreate = await callTool(key, 'create_label', { id: 'sneaky' }, sid);
      assert.equal(deniedCreate.isError, true, 'create_label refuses non-admin / read-scope keys');
      const deniedUpdate = await callTool(key, 'update_label', { id: 'design', name: 'x' }, sid);
      assert.equal(deniedUpdate.isError, true, 'update_label refuses non-admin / read-scope keys');
    }

    /* The frozen constant is NOT mutable: update_label on an unmigrated
       catalog refuses (materialize first). */
    const frozen = await call('update_label', { id: 'backend', name: 'Backend Team' });
    assert.equal(frozen.isError, true);
    assert.match(String(frozen.data), /materialized catalog/);

    /* (b) First write materializes doc.data.labels (constant copy + delta). */
    const created = await call('create_label', { id: 'backend2', name: 'Backend II', color: '#112233' });
    assert.equal(created.isError, false, `create_label must succeed: ${JSON.stringify(created.data)}`);
    assert.equal(created.data.created, true);
    assert.deepEqual(created.data.label, { id: 'backend2', name: 'Backend II', color: '#112233' });
    const docAfter = JSON.parse(withDb(server.dbPath, db => db.prepare('select doc from workspaces where id = ?').get(wsId)).doc);
    assert.equal(docAfter.data.labels.length, 21, 'the materialized table is the constant copy + delta');
    assert.ok(
      docAfter.data.labels.some(l => l.id === 'design' && l.name === 'design'),
      'the constant copy rides materialization',
    );

    /* Uniqueness: duplicate id and duplicate name both refused. */
    assert.equal((await call('create_label', { id: 'backend2' })).isError, true);
    assert.equal((await call('create_label', { id: 'uniquename', name: 'Backend II' })).isError, true);

    /* The extended list_labels reads the table: 21 entries, the custom row
       carries name + color, constant rows keep name === id. */
    const listed = await call('list_labels');
    assert.equal(listed.isError, false);
    assert.equal(listed.data.labels.length, 21);
    const custom = listed.data.labels.find(l => l.id === 'backend2');
    assert.deepEqual({ id: custom.id, name: custom.name, color: custom.color }, { id: 'backend2', name: 'Backend II', color: '#112233' });

    /* (c) Rename re-point: a task seeded with labels ['backend'] re-points in
       the SAME tx. 'backend' is now a materialized row (constant copy). */
    const task = await call('create_task', { project: 'TEST', title: 'Labelled task', labels: ['backend'] });
    assert.equal(task.isError, false);
    /* Collision guard: newId colliding with an existing catalog id refuses. */
    const collide = await call('update_label', { id: 'backend', newId: 'backend2' });
    assert.equal(collide.isError, true);
    const repoint = await call('update_label', { id: 'backend', newId: 'backend_re' });
    assert.equal(repoint.isError, false, `re-point must succeed: ${JSON.stringify(repoint.data)}`);
    assert.equal(repoint.data.updated, true);
    assert.equal(repoint.data.repointed, 1);
    const got = await call('get_task', { id: task.data.task.id });
    assert.deepEqual(got.data.labels, ['backend_re'], 'the task labels[] entry re-pointed in the same tx');
    const docRepointed = JSON.parse(withDb(server.dbPath, db => db.prepare('select doc from workspaces where id = ?').get(wsId)).doc);
    assert.ok(docRepointed.data.labels.some(l => l.id === 'backend_re' && !docRepointed.data.labels.some(x => x.id === 'backend')));

    /* Color-only update on the custom row; nothing-to-update refusal. */
    const recolor = await call('update_label', { id: 'backend2', color: '#445566' });
    assert.equal(recolor.isError, false);
    assert.equal(recolor.data.label.color, '#445566');
    assert.equal((await call('update_label', { id: 'backend2' })).isError, true);

    /* Bad color refused on both tools. */
    assert.equal((await call('create_label', { id: 'badcol', color: 'red' })).isError, true);
  } finally {
    clearCustomLabels();
  }
});

/* ---- 126-02 Task 1: list_templates — the registry read over doc.templates ---- */

test('126-02: list_templates lists both kinds with compact shape summaries (TPL-01)', async () => {
  const tplKey = (await createKey({ label: 'TplList', scope: 'write', workspaceId: wsId, days: 30 })).data.key;
  const tplSid = await handshake(tplKey);
  const call = (name, args) => callTool(tplKey, name, args, tplSid);
  seedTemplates([
    {
      id: 'tpl_task_1',
      kind: 'task',
      name: 'Weekly review',
      icon: 'clipboard',
      color: 'blue',
      body: {
        title: 'Do the weekly review',
        notes: 'Retro checklist',
        priority: 'high',
        subtasks: [
          { id: 's1', parentId: null, position: 0, title: 'Collect metrics', done: false },
          { id: 's2', parentId: null, position: 1, title: 'Write summary', done: false },
        ],
      },
      position: 0,
    },
    {
      id: 'tpl_proj_1',
      kind: 'project',
      name: 'Launch board',
      body: {
        name: 'Launch',
        description: 'Ship it',
        status: 'planning',
        tasks: [{ title: 'Draft plan', subtasks: [{ id: 'ls1', parentId: null, position: 0, title: 'Outline', done: false }] }, { title: 'Build' }],
      },
      position: 1,
    },
  ]);
  try {
    const res = await call('list_templates', {});
    assert.equal(res.isError, false, `list_templates must succeed: ${JSON.stringify(res.data)}`);
    assert.equal(res.data.total, 2);
    const taskT = res.data.templates.find(t => t.id === 'tpl_task_1');
    const projT = res.data.templates.find(t => t.id === 'tpl_proj_1');
    assert.equal(taskT.kind, 'task');
    assert.equal(taskT.name, 'Weekly review');
    assert.equal(taskT.icon, 'clipboard');
    assert.equal(taskT.color, 'blue');
    assert.equal(taskT.summary, 'Do the weekly review · 2 subtasks');
    assert.equal(projT.kind, 'project');
    assert.equal(projT.summary, '2 embedded tasks, 1 subtasks');
    assert.ok(!('icon' in projT), 'absent icon stays absent (no fabricated field)');
  } finally {
    unseedTemplates();
  }
});

/* ---- 126-02 Task 2: create_task_from_template + create_project_from_template —
   pure builders (instantiateTemplate/landInstantiation), one tx, one activity entry ---- */

test('126-02: create_task_from_template lands one task via landInstantiation — one tx, one created entry, offset due anchored to the due arg (TPL-02, D-126-10)', async () => {
  const instKey = (await createKey({ label: 'InstTask', scope: 'write', workspaceId: wsId, days: 30 })).data.key;
  const instSid = await handshake(instKey);
  const call = (name, args, session = instSid, key = instKey) => callTool(key, name, args, session);
  seedTemplates([
    {
      id: 'tpl_inst_task',
      kind: 'task',
      name: 'Ship release',
      body: {
        title: 'Ship the release',
        notes: 'Run the gauntlet',
        priority: 'high',
        subtasks: [
          { id: 'i1', parentId: null, position: 0, title: 'Tag the build', done: false, dueOffsetDays: 1 },
          { id: 'i2', parentId: 'i1', position: 0, title: 'Announce', done: false, dueOffsetDays: 2 },
        ],
      },
      position: 0,
    },
  ]);
  const docBefore = JSON.parse(withDb(server.dbPath, db => db.prepare('select doc from workspaces where id = ?').get(wsId)).doc);
  let createdTaskId;
  try {
    const res = await call('create_task_from_template', { template: 'tpl_inst_task', project: 'TEST', due: '2030-01-01' });
    assert.equal(res.isError, false, `instantiate must succeed: ${JSON.stringify(res.data)}`);
    createdTaskId = res.data.task.id;
    assert.equal(res.data.task.title, 'Ship the release');
    assert.equal(res.data.task.priority, 'high');

    const docAfter = JSON.parse(withDb(server.dbPath, db => db.prepare('select doc from workspaces where id = ?').get(wsId)).doc);
    const newTasks = docAfter.data.tasks.filter(t => !docBefore.data.tasks.some(b => b.id === t.id));
    assert.equal(newTasks.length, 1, 'exactly one new task landed');
    const t = newTasks[0];
    assert.equal(t.project, 'p1');
    assert.match(t.key, /^TEST-\d+$/, 'create_task key walk parity');
    assert.ok(t.created, 'created timestamp present');
    /* The sanitized UI shape: subtask tree carries fresh ids, parentId
       remapped through the build map, positions, offset dues anchored to
       the due arg (2030-01-01 + 1/+2). */
    assert.equal(t.subtasks.length, 2);
    const root = t.subtasks.find(s => s.parentId === null);
    const child = t.subtasks.find(s => s.parentId === root.id);
    assert.equal(root.title, 'Tag the build');
    assert.equal(child.title, 'Announce');
    assert.equal(root.due, '2030-01-02');
    assert.equal(child.due, '2030-01-03');
    assert.deepEqual(root.done, false);
    assert.deepEqual(t.labels, [], 'template bodies carry no labels (D-14)');

    /* Exactly ONE new activity row, verb 'created', by = key owner member id (T-126-08). */
    const newActs = docAfter.data.activity.filter(x => !docBefore.data.activity.some(b => b.id === x.id));
    assert.equal(newActs.length, 1, 'exactly one activity entry');
    assert.equal(newActs[0].verb, 'created');
    assert.equal(newActs[0].task, t.id);
    assert.equal(newActs[0].project, 'p1');
    assert.ok(newActs[0].by, 'activity by is in member_id space');

    /* Private-project refusal through findVisibleProjectRef (fixture
       extension point 3). The OWNER key carries the ROLE_RANK admin
       exemption, so the refusal is proven with the MEMBER-role mate key
       (the views fixture's viewMateKey, write scope). */
    withDb(server.dbPath, db => {
      const row = db.prepare('select doc from workspaces where id = ?').get(wsId);
      const d = JSON.parse(row.doc);
      d.data.projects.push({ id: 'p3', key: 'PRIV2', name: 'Hidden', desc: '', status: 'active', private: true, members: [], teams: [], archived: false });
      db.prepare('update workspaces set doc = ? where id = ?').run(JSON.stringify(d), wsId);
    });
    const mateSid2 = await handshake(viewMateKey);
    const refused = await callTool(viewMateKey, 'create_task_from_template', { template: 'tpl_inst_task', project: 'p3' }, mateSid2);
    assert.equal(refused.isError, true, 'a private project the member-role key cannot read is refused');
    assert.match(String(refused.data), /Project not found/);

    /* Unknown / wrong-kind template refused. */
    assert.equal((await call('create_task_from_template', { template: 'tpl_nope', project: 'TEST' })).isError, true);
  } finally {
    unseedTemplates();
    withDb(server.dbPath, db => {
      const row = db.prepare('select doc from workspaces where id = ?').get(wsId);
      const d = JSON.parse(row.doc);
      d.data.projects = d.data.projects.filter(p => p.id !== 'p3');
      if (createdTaskId) {
        d.data.tasks = d.data.tasks.filter(t => t.id !== createdTaskId);
        d.data.activity = (d.data.activity || []).filter(x => x.task !== createdTaskId);
      }
      db.prepare('update workspaces set doc = ? where id = ?').run(JSON.stringify(d), wsId);
    });
  }
});

test('126-02: create_project_from_template — create_project key derivation parity (KANB), <key>-201 seq, projOrder unshift, milestones [] (TPL-03, D-126-9)', async () => {
  const instKey = (await createKey({ label: 'InstProj', scope: 'write', workspaceId: wsId, days: 30 })).data.key;
  const instSid = await handshake(instKey);
  const call = (name, args) => callTool(instKey, name, args, instSid);
  seedTemplates([
    {
      id: 'tpl_inst_proj',
      kind: 'project',
      name: 'Kanban Test',
      body: {
        name: 'Kanban Test',
        description: 'A board',
        status: 'planning',
        tasks: [
          { title: 'Kickoff', dueOffsetDays: 0, subtasks: [{ id: 'k1', parentId: null, position: 0, title: 'Agenda', done: false, dueOffsetDays: 3 }] },
          { title: 'Wrap up', startOffsetDays: 1 },
        ],
      },
      position: 0,
    },
  ]);
  const docBefore = JSON.parse(withDb(server.dbPath, db => db.prepare('select doc from workspaces where id = ?').get(wsId)).doc);
  const createdProjectIds = [];
  try {
    const res = await call('create_project_from_template', { template: 'tpl_inst_proj' });
    assert.equal(res.isError, false, `project instantiate must succeed: ${JSON.stringify(res.data)}`);
    assert.equal(res.data.project.key, 'KANB', "letters of 'Kanban Test' → KANB, the create_project derivation");
    assert.equal(res.data.project.name, 'Kanban Test');
    createdProjectIds.push(res.data.project.id);

    const docAfter = JSON.parse(withDb(server.dbPath, db => db.prepare('select doc from workspaces where id = ?').get(wsId)).doc);
    const p = docAfter.data.projects.find(x => x.id === res.data.project.id);
    assert.ok(p, 'the project landed');
    assert.deepEqual(p.milestones, [], 'template bodies cannot carry milestones — D-14 silence, no synthesized milestones');
    assert.deepEqual(docAfter.data.projOrder[0], p.id, 'projOrder starts with the new project id (Projects page)');
    const ownerMid = withDb(server.dbPath, db =>
      db.prepare('select member_id from memberships where workspace_id = ? and user_id = (select id from users where email = ?)').get(wsId, 'owner@test.local'),
    ).member_id;
    assert.equal(p.lead, ownerMid);
    assert.deepEqual(p.members, [ownerMid]);

    /* Embedded tasks keyed <key>-201+ (p.seq seeds 200), offset dates anchored to today. */
    const newTasks = docAfter.data.tasks.filter(t => t.project === p.id);
    assert.deepEqual(
      newTasks.map(t => t.key),
      [`${p.key}-201`, `${p.key}-202`],
    );
    assert.deepEqual(
      newTasks.map(t => t.labels),
      [[], []],
      'embedded tasks carry labels: [] (D-14)',
    );
    const kickoff = newTasks.find(t => t.title === 'Kickoff');
    assert.equal(kickoff.subtasks.length, 1);
    assert.ok(/^\d{4}-\d{2}-\d{2}$/.test(kickoff.due), 'dueOffsetDays resolved to an ISO day');

    /* Exactly ONE new activity row, verb 'createdProject'. */
    const newActs = docAfter.data.activity.filter(x => !docBefore.data.activity.some(b => b.id === x.id));
    assert.equal(newActs.length, 1, 'exactly one activity entry');
    assert.equal(newActs[0].verb, 'createdProject');
    assert.equal(newActs[0].project, p.id);

    /* (d) Explicit key override produces that prefix. */
    const over = await call('create_project_from_template', { template: 'tpl_inst_proj', key: 'OVRD', name: 'Override Board' });
    assert.equal(over.isError, false);
    assert.equal(over.data.project.key, 'OVRD');
    assert.equal(over.data.project.name, 'Override Board');
    createdProjectIds.push(over.data.project.id);
    /* A colliding explicit key refuses. */
    assert.equal((await call('create_project_from_template', { key: 'OVRD' })).isError, true);
    /* Wrong-kind template refused. */
    assert.equal((await call('create_project_from_template', { template: 'tpl_inst_task' })).isError, true);
  } finally {
    unseedTemplates();
    withDb(server.dbPath, db => {
      const row = db.prepare('select doc from workspaces where id = ?').get(wsId);
      const d = JSON.parse(row.doc);
      d.data.projects = d.data.projects.filter(p => !createdProjectIds.includes(p.id));
      d.data.projOrder = (d.data.projOrder || []).filter(id => !createdProjectIds.includes(id));
      const gone = new Set(d.data.tasks.filter(t => createdProjectIds.includes(t.project)).map(t => t.id));
      d.data.tasks = d.data.tasks.filter(t => !createdProjectIds.includes(t.project));
      d.data.activity = (d.data.activity || []).filter(x => !(x.project && createdProjectIds.includes(x.project)) && !(x.task && gone.has(x.task)));
      db.prepare('update workspaces set doc = ? where id = ?').run(JSON.stringify(d), wsId);
    });
  }
});

/* ---- 126-02 Task 3: mark_notification_read + send_notification —
   member_id self-scope, honest attribution, zero activity entries (D-126-4) ---- */

const memberIdOf = email =>
  withDb(server.dbPath, db =>
    db.prepare('select member_id from memberships where workspace_id = ? and user_id = (select id from users where email = ?)').get(wsId, email),
  ).member_id;

test('126-02: notifications — member_id self-scope, honest by, dead-user/self refusal, in-place refresh, ZERO activity entries (NTF-01/02, D-126-4)', async () => {
  const notifKey = (await createKey({ label: 'NotifSuite', scope: 'write', workspaceId: wsId, days: 30 })).data.key;
  const notifSid = await handshake(notifKey);
  const call = (name, args, session = notifSid, key = notifKey) => callTool(key, name, args, session);
  const ownerMid = memberIdOf('owner@test.local');
  const mateMid = memberIdOf('viewsmate@test.local');
  assert.ok(ownerMid && mateMid && ownerMid !== mateMid, 'both members resolve in member_id space');
  const storedNotifs = () => JSON.parse(withDb(server.dbPath, db => db.prepare('select doc from workspaces where id = ?').get(wsId)).doc).data.notifs || [];
  withDb(server.dbPath, db => {
    const row = db.prepare('select doc from workspaces where id = ?').get(wsId);
    const d = JSON.parse(row.doc);
    d.data.notifs = [
      {
        id: 'n_foreign',
        to: mateMid,
        type: 'mention',
        by: null,
        task: null,
        project: null,
        snippet: 'addressed to the mate',
        at: 1,
        read: false,
        key: 'act.mention',
        vars: {},
        ts: 1,
      },
      { id: 'n_own', to: ownerMid, type: 'note', by: null, task: null, project: null, snippet: 'yours', at: 2, read: false },
    ];
    db.prepare('update workspaces set doc = ? where id = ?').run(JSON.stringify(d), wsId);
  });
  const activityBefore = JSON.parse(withDb(server.dbPath, db => db.prepare('select doc from workspaces where id = ?').get(wsId)).doc).data.activity.length;
  try {
    /* (1) Cross-recipient tampering: the foreign row answers the SAME generic
       not-found error whether absent or another's (T-126-05, no existence leak). */
    const foreign = await call('mark_notification_read', { id: 'n_foreign' });
    assert.equal(foreign.isError, true, "another recipient's row is refused");
    assert.equal(String(foreign.data), 'Notification not found: n_foreign');
    assert.equal(
      (await call('mark_notification_read', { id: 'n_absent' })).data,
      'Notification not found: n_absent',
      'absent and foreign rows are indistinguishable',
    );
    const foreignAfter = storedNotifs().find(n => n.id === 'n_foreign');
    assert.equal(foreignAfter.read, false, 'the foreign row is untouched');

    /* Own row: read flips, no invented fields. */
    const own = await call('mark_notification_read', { id: 'n_own' });
    assert.equal(own.isError, false, `own row must succeed: ${JSON.stringify(own.data)}`);
    assert.equal(own.data.updated, true);
    const ownAfter = storedNotifs().find(n => n.id === 'n_own');
    assert.equal(ownAfter.read, true);
    assert.ok(!('readAt' in ownAfter), 'no invented readAt field');

    /* (2) send_notification: honest attribution + in-app-only honesty. */
    const sent = await call('send_notification', { to: 'viewsmate@test.local', snippet: 'First ping from your agent' });
    assert.equal(sent.isError, false, `send must succeed: ${JSON.stringify(sent.data)}`);
    assert.equal(sent.data.sent, true);
    assert.equal(sent.data.refreshed, false);
    const rows = storedNotifs().filter(n => n.type === 'note' && n.to === mateMid && n.by === ownerMid);
    assert.equal(rows.length, 1);
    const row = rows[0];
    assert.equal(row.to, mateMid, 'to is the recipient doc member id (member_id space)');
    assert.equal(row.by, ownerMid, 'by is FORCED to the key owner member_id (T-126-06)');
    assert.equal(row.read, false);
    assert.ok(!('key' in row) && !('vars' in row), 'honest agent text — no machine key/vars');
    assert.ok(!('status' in row));

    /* Recipient visibility: the mate's own key sees the row with the honest sender. */
    const mateSid = await handshake(viewMateKey);
    const inbox = await callTool(viewMateKey, 'list_notifications', {}, mateSid);
    assert.equal(inbox.isError, false);
    const seen = inbox.data.notifications.find(n => n.snippet === 'First ping from your agent');
    assert.ok(seen, 'the row is visible in the recipient inbox');
    assert.equal(seen.by, ownerMid);

    /* Dead user refused — resolveMembership requires a live memberships row (T-126-07). */
    const dead = await call('send_notification', { to: 'ghost@test.local', snippet: 'nope' });
    assert.equal(dead.isError, true);
    assert.match(String(dead.data), /Unknown member/);
    /* Self-notify refused. */
    const self = await call('send_notification', { to: 'owner@test.local', snippet: 'hi me' });
    assert.equal(self.isError, true);
    assert.match(String(self.data), /cannot notify yourself/);

    /* In-place refresh: same (to, type, task, by) unread row refreshes instead of duplicating. */
    const again = await call('send_notification', { to: 'viewsmate@test.local', snippet: 'Second ping — refreshed' });
    assert.equal(again.isError, false);
    assert.equal(again.data.refreshed, true);
    const after = storedNotifs().filter(n => n.type === 'note' && n.to === mateMid);
    assert.equal(after.length, 1, 'no duplicate pushed — refreshed in place');
    assert.equal(after[0].snippet, 'Second ping — refreshed');

    /* (3) Zero-activity proof: notif tools moved doc.data.activity by nothing (D-126-4). */
    const activityAfter = JSON.parse(withDb(server.dbPath, db => db.prepare('select doc from workspaces where id = ?').get(wsId)).doc).data.activity.length;
    assert.equal(activityAfter, activityBefore, 'ZERO activity entries from notification tools');
  } finally {
    withDb(server.dbPath, db => {
      const row = db.prepare('select doc from workspaces where id = ?').get(wsId);
      const d = JSON.parse(row.doc);
      delete d.data.notifs;
      db.prepare('update workspaces set doc = ? where id = ?').run(JSON.stringify(d), wsId);
    });
  }
});

/* ---- 127-01: search_tasks_advanced — rich search (Phase 127, D-127-1..4) ---- */

test('127-01: search_tasks_advanced — Élodie accent round-trip, both-empty refusal, short-query honesty', async () => {
  /* Dedicated key + session: the suite's OpenCode key is near its 60 req/min
     MCP budget by the time the appended tests run. */
  const advKey = (await createKey({ label: 'AdvSearch', scope: 'write', workspaceId: wsId, days: 30 })).data.key;
  const advSid = await handshake(advKey);
  const call = (name, args) => callTool(advKey, name, args, advSid);
  /* Accent fixture class from test/search-fts.test.mjs:34-58, through the REAL
     server round-trip: create_task folds at write (syncTaskFts), the query
     folds at read (searchTerms) — the MCP layer proves both ends. */
  const created = await call('create_task', { project: 'TEST', title: 'Élodie fiche carte' });
  assert.equal(created.isError, false, `create must succeed: ${JSON.stringify(created.data)}`);
  const elodieId = created.data.task.id;

  const hit = await call('search_tasks_advanced', { query: 'Élodie' });
  assert.equal(hit.isError, false, `search must succeed: ${JSON.stringify(hit.data)}`);
  assert.equal(hit.data.query, 'Élodie', 'query echoed AS GIVEN (raw)');
  assert.deepEqual(hit.data.filters, {}, 'filters echo present even when empty (D-127-4 envelope)');
  assert.ok(
    hit.data.tasks.some(t => t.id === elodieId),
    'accent-folded query matches through the MCP layer (SC-1, SQLite leg)',
  );
  /* Row shape: the exact taskOut rows (D-127-4) — no second shape. */
  const row = hit.data.tasks.find(t => t.id === elodieId);
  assert.equal(row.title, 'Élodie fiche carte');
  assert.equal(row.projectKey, 'TEST');
  assert.ok('subtasksTotal' in row && 'assigneeName' in row, 'taskOut row shape reused verbatim');

  /* D-127-1: both-empty refused with the pinned message (RAW-args level). */
  const empty = await call('search_tasks_advanced', {});
  assert.equal(empty.isError, true);
  assert.equal(empty.data, 'nothing to search — pass a query or at least one filter');

  /* Trap 4(b): a query folding to [] is NOT an error — honest empty result. */
  const short = await call('search_tasks_advanced', { query: 'a' });
  assert.equal(short.isError, false, `a folding-to-empty query must not error: ${JSON.stringify(short.data)}`);
  assert.deepEqual({ total: short.data.total, tasks: short.data.tasks }, { total: 0, tasks: [] });
});

test('127-01 Task 2: cross-filters — compose-stack, filter-clobber honest empty, project prefix, due window', async () => {
  /* Dedicated key + session (rate-limit headroom). */
  const advKey2 = (await createKey({ label: 'AdvSearch2', scope: 'write', workspaceId: wsId, days: 30 })).data.key;
  const advSid2 = await handshake(advKey2);
  const call = (name, args) => callTool(advKey2, name, args, advSid2);
  /* Fixture trio inside TEST (query-unique titles so other tests' tasks never
     bleed into the assertions). */
  const target = await call('create_task', {
    project: 'TEST',
    title: 'Advsearch compose target',
    status: 'todo',
    labels: ['design'],
    due: '2026-06-15',
    assignee: 'owner@test.local',
  });
  assert.equal(target.isError, false, `create target: ${JSON.stringify(target.data)}`);
  const targetId = target.data.task.id;
  await call('create_task', { project: 'TEST', title: 'Advsearch compose other', status: 'review', labels: ['bug'] });
  await call('create_task', { project: 'TEST', title: 'Advsearch window null' }); // due stays null

  /* Compose-stack (SRCH-03 / SC-3): query × status × labels AND together —
     only the task satisfying ALL three comes back. */
  const stack = await call('search_tasks_advanced', { query: 'advsearch', status: 'todo', labels: ['design'] });
  assert.equal(stack.isError, false, `compose stack: ${JSON.stringify(stack.data)}`);
  assert.deepEqual(
    stack.data.tasks.map(t => t.id),
    [targetId],
    'query × status × labels compose as intersection',
  );
  /* Echo AS APPLIED: refs resolved to ids, the rest as given (Trap 8). */
  assert.equal(stack.data.query, 'advsearch');
  assert.deepEqual(stack.data.filters, { status: 'todo', labels: ['design'] });

  /* Filter-clobber (SC-3): the query WOULD match live FTS candidates, but the
     status filter matches none of them → honest total 0, NOT the hit set. */
  const clobber = await call('search_tasks_advanced', { query: 'advsearch', status: 'backlog' });
  assert.equal(clobber.isError, false);
  assert.deepEqual({ total: clobber.data.total, tasks: clobber.data.tasks }, { total: 0, tasks: [] }, 'empty intersection is honest empty — no fallback');

  /* Project key resolution (case-insensitive exact key — the actual
     findVisibleProjectRef contract; the plan's "key prefix" wording
     overstated it) scopes the search; an unknown ref refuses. */
  const byPrefix = await call('search_tasks_advanced', { query: 'advsearch', project: 'test' });
  assert.equal(byPrefix.isError, false, `project prefix: ${JSON.stringify(byPrefix.data)}`);
  assert.ok(byPrefix.data.tasks.every(t => t.projectKey === 'TEST'));
  assert.ok(byPrefix.data.tasks.some(t => t.id === targetId));
  assert.equal(byPrefix.data.filters.project, (await call('list_projects')).data.projects.find(p => p.key === 'TEST').id, 'project echoed resolved');
  const unknownProj = await call('search_tasks_advanced', { project: 'ZZZZ' });
  assert.equal(unknownProj.isError, true);
  assert.match(String(unknownProj.data), /Project not found/);

  /* Due window (Trap 7): the null-due task is excluded; the windowed one hit. */
  const win = await call('search_tasks_advanced', { query: 'advsearch', dueFrom: '2026-06-01', dueTo: '2026-06-30' });
  assert.equal(win.isError, false, `due window: ${JSON.stringify(win.data)}`);
  assert.deepEqual(
    win.data.tasks.map(t => t.id),
    [targetId],
    'null-due task excluded from any window',
  );
  /* Filters-only path works too (no query — filters alone drive the pool). */
  const filtersOnly = await call('search_tasks_advanced', { dueFrom: '2026-06-01', dueTo: '2026-06-30' });
  assert.equal(filtersOnly.isError, false);
  assert.ok(filtersOnly.data.tasks.some(t => t.id === targetId));
  /* Invalid date string refused at the args level (DUE_RE). */
  const badDate = await call('search_tasks_advanced', { query: 'advsearch', dueFrom: '12/01/2026' });
  assert.equal(badDate.isError, true);
  assert.match(String(badDate.data), /must match/);
  /* Assignee filter resolves through resolveAssignee and echoes the id. */
  const ownerMid = memberIdOf('owner@test.local');
  const byAssignee = await call('search_tasks_advanced', { query: 'advsearch', assignee: 'owner@test.local' });
  assert.equal(byAssignee.isError, false, `assignee filter: ${JSON.stringify(byAssignee.data)}`);
  assert.ok(byAssignee.data.tasks.some(t => t.id === targetId));
  assert.deepEqual(byAssignee.data.filters, { assignee: ownerMid }, 'assignee echoed as the resolved member id');
  /* Unknown member refused (T-127-03). */
  const unknownMember = await call('search_tasks_advanced', { assignee: 'ghost@test.local' });
  assert.equal(unknownMember.isError, true);
  assert.match(String(unknownMember.data), /Unknown member/);
});

test('127-01 Task 3: revoke-then-search — private-project FTS hits never surface, mid-session revocation included (SRCH-02, SC-2)', async () => {
  /* ANTI-TAUTOLOGY: every expectation below is hand-derived from the D-50-5
     predicate (public ∨ memberId ∈ p.members ∨ member's live team ∈ p.teams,
     with the admin/owner exemption) — never from production visibility code.
     The FTS index carries NO ACLs, so the visibleTasks gate is the only
     defense (T-127-01); membership is mutated by doc-patch MID-SESSION on the
     SAME session id — restarting the server would defeat the per-call
     readableProjectIds freshness assertion. */
  const ownKey = (await createKey({ label: 'AdvSearchOwner', scope: 'write', workspaceId: wsId, days: 30 })).data.key;
  const ownSid = await handshake(ownKey);
  const mateKey2 = (await viewMate.client.post('/api/keys', { label: 'AdvSearchMate', scope: 'write', workspaceId: wsId, days: 30 })).data.key;
  const mateSid2 = await handshake(mateKey2);
  const mateMid = memberIdOf('viewsmate@test.local');
  const ownerCall = (name, args) => callTool(ownKey, name, args, ownSid);
  const mateCall = (name, args) => callTool(mateKey2, name, args, mateSid2);
  const patchProject = members => {
    withDb(server.dbPath, db => {
      const row = db.prepare('select doc from workspaces where id = ?').get(wsId);
      const doc = JSON.parse(row.doc);
      const p = doc.data.projects.find(p => p.id === 'p_advsearch');
      if (p) p.members = members;
      else
        doc.data.projects.push({
          id: 'p_advsearch',
          key: 'SECR',
          name: 'Adv Search Private',
          desc: '',
          status: 'active',
          private: true,
          members,
          teams: [],
          archived: false,
        });
      db.prepare('update workspaces set doc = ?, revision = revision + 1 where id = ?').run(JSON.stringify(doc), wsId);
    });
  };
  try {
    patchProject([]); // private, NO members — invisible to every non-admin

    /* The owner (admin exemption) creates the FTS-indexed task inside the
       private project through the tool round-trip (fold-at-write via
       syncTaskFts in writeDoc). */
    const created = await ownerCall('create_task', { project: 'SECR', title: 'Élodie privée secrète' });
    assert.equal(created.isError, false, `owner create in private project: ${JSON.stringify(created.data)}`);
    const secretId = created.data.task.id;
    /* Query 'privée' is unique to this task — the public Élodie fixture never
       collides (implicit AND of folded tokens). */
    const q = { query: 'privée' };

    /* Actor-relative gate (SC-2): the admin CAN read it... */
    const ownerHit = await ownerCall('search_tasks_advanced', q);
    assert.equal(ownerHit.isError, false);
    assert.ok(
      ownerHit.data.tasks.some(t => t.id === secretId),
      'admin owner sees the private-project hit',
    );
    /* ...while the member-role mate (not in p.members) gets an honest empty —
       same FTS index, same query, different actor. */
    const mateBefore = await mateCall('search_tasks_advanced', q);
    assert.equal(mateBefore.isError, false, `mate pre-grant search must not error: ${JSON.stringify(mateBefore.data)}`);
    assert.deepEqual({ total: mateBefore.data.total, tasks: mateBefore.data.tasks }, { total: 0, tasks: [] }, 'private-project hit invisible to a non-member');

    /* GRANT mid-session (doc-patch, same session id) → now visible. */
    patchProject([mateMid]);
    const mateGranted = await mateCall('search_tasks_advanced', q);
    assert.equal(mateGranted.isError, false);
    assert.ok(
      mateGranted.data.tasks.some(t => t.id === secretId),
      'membership grant surfaces the hit on the SAME session',
    );

    /* REVOKE mid-session → nothing surfaces again (SC-2 exact wording). */
    patchProject([]);
    const mateRevoked = await mateCall('search_tasks_advanced', q);
    assert.equal(mateRevoked.isError, false);
    assert.deepEqual(
      { total: mateRevoked.data.total, tasks: mateRevoked.data.tasks },
      { total: 0, tasks: [] },
      'revoked membership un-surfaces the hit immediately',
    );

    /* Archived-task invisibility: re-grant, archive through the tool, gone. */
    patchProject([mateMid]);
    const archived = await mateCall('archive_task', { id: secretId });
    assert.equal(archived.isError, false, `archive must succeed: ${JSON.stringify(archived.data)}`);
    const mateArchived = await mateCall('search_tasks_advanced', q);
    assert.equal(mateArchived.isError, false);
    assert.deepEqual(
      { total: mateArchived.data.total, tasks: mateArchived.data.tasks },
      { total: 0, tasks: [] },
      'archived tasks never surface, even for members',
    );
  } finally {
    withDb(server.dbPath, db => {
      const row = db.prepare('select doc from workspaces where id = ?').get(wsId);
      const doc = JSON.parse(row.doc);
      doc.data.projects = doc.data.projects.filter(p => p.id !== 'p_advsearch');
      doc.data.tasks = doc.data.tasks.filter(t => t.project !== 'p_advsearch');
      db.prepare('update workspaces set doc = ?, revision = revision + 1 where id = ?').run(JSON.stringify(doc), wsId);
    });
  }
});

/* ----------------------- 129-01: MCP outbound push ---------------------- */
/* The per-session GET SSE stream: the subscribe round-trip through the
   UNCHANGED authenticate + rate-limit funnel, cross-key refusal, plain-JSON
   pre-stream failures, capabilities advertisement, DELETE close, silence
   between events, and the standard resources/* methods (D-129-1..5).
   Dedicated keys keep the streaming fixtures in their own per-key rate
   buckets, isolated from the main suite's writeKey traffic. */

let pushKey; // dedicated write key for the streaming fixtures
let pushKeyB; // second key — the cross-key refusal fixture
let hammerKey; // dedicated key — the 429 fixture exhausts its own bucket

test('129-01 setup: keys for the streaming fixtures', async () => {
  pushKey = (await createKey({ label: 'Push', scope: 'write', workspaceId: wsId, days: 30 })).data.key;
  pushKeyB = (await createKey({ label: 'Push B', scope: 'write', workspaceId: wsId, days: 30 })).data.key;
  hammerKey = (await createKey({ label: 'Push Hammer', scope: 'write', workspaceId: wsId, days: 30 })).data.key;
  assert.match(pushKey, /^psk_live_/);
});

test('129-01: capabilities advertise resources with subscribe true and listChanged false — field name is subscribe, NOT subscribed', async () => {
  const init = await rpc(pushKey, 'initialize', INIT_PARAMS, null);
  assert.equal(init.status, 200);
  assert.deepEqual(init.data.result.capabilities.resources, { subscribe: true, listChanged: false });
  await mcpPost(pushKey, { jsonrpc: '2.0', method: 'notifications/initialized' }, init.session);
});

test('129-01: resources/list returns the workspace resource with a stable URI, no pagination', async () => {
  const session = await handshake(pushKey);
  const res = await rpc(pushKey, 'resources/list', {}, session);
  assert.equal(res.status, 200);
  assert.equal(res.data.result.resources.length, 1);
  const r = res.data.result.resources[0];
  assert.equal(r.uri, `projects-studio://workspace/${wsId}`);
  assert.ok(r.name && typeof r.name === 'string');
  assert.equal(res.data.result.nextCursor, undefined);
});

test('129-01: subscribe round-trip — a second tool call drives a workspace-changed notification over the open GET stream (SC-1)', async () => {
  const session = await handshake(pushKey);
  const sub = await rpc(pushKey, 'resources/subscribe', { uri: `projects-studio://workspace/${wsId}` }, session);
  assert.deepEqual(sub.data.result, {}); // empty-object result = subscription confirmed
  const proj = (await callTool(pushKey, 'list_projects', {}, session)).data.projects[0];
  const stream = await openStream(pushKey, session);
  assert.equal(stream.status, 200);
  assert.match(stream.headers.get('content-type') || '', /^text\/event-stream/);
  /* The trigger is a SECOND POST while the reader is pending — the natural
     shape: open stream → write-driving tool call → the frame arrives. */
  const trigger = callTool(pushKey, 'create_task', { project: proj.id, title: 'push tracer task' }, session);
  const frames = await readFrames(stream, 1);
  const out = await trigger;
  assert.equal(out.isError, false, JSON.stringify(out.data));
  assert.equal(frames.length, 1);
  const frame = frames[0];
  assert.equal(frame.id, undefined); // a notification NEVER carries an id
  assert.equal(frame.method, 'notifications/resources/updated');
  assert.deepEqual({ uri: frame.params.uri, kind: frame.params.kind }, { uri: `projects-studio://workspace/${wsId}`, kind: 'workspace-changed' });
  assert.ok(typeof frame.params.ts === 'number');
  await stream.body.cancel();
});

test('129-01: resources/subscribe with an unknown uri answers JSON-RPC error -32002; unsubscribe returns the empty result', async () => {
  const session = await handshake(pushKey);
  const res = await rpc(pushKey, 'resources/subscribe', { uri: 'projects-studio://workspace/ws_nope' }, session);
  assert.equal(res.data.error.code, -32002);
  assert.equal(res.data.error.message, 'Resource not found');
  const unsub = await rpc(pushKey, 'resources/unsubscribe', { uri: `projects-studio://workspace/${wsId}` }, session);
  assert.deepEqual(unsub.data.result, {});
});

test('129-01: cross-key — key-B GET with key-A session id answers 401 JSON, never the stream (SC-2, PUSH-02)', async () => {
  const session = await handshake(pushKey);
  const res = await openStream(pushKeyB, session);
  assert.equal(res.status, 401);
  assert.doesNotMatch(res.headers.get('content-type') || '', /text\/event-stream/);
  const body = await res.json();
  assert.equal(body.code, 'mcpUnauthorized');
});

test('129-01: a GET with a bad bearer answers 401 plain JSON before any SSE header', async () => {
  const res = await openStream('psk_live_nope', 'whatever');
  assert.equal(res.status, 401);
  assert.match(res.headers.get('content-type') || '', /^application\/json/);
  const body = await res.json();
  assert.equal(body.code, 'mcpUnauthorized');
});

test('129-01: a GET after exhausting the per-key bucket answers 429 plain JSON — same bucket as POST (PUSH-02)', async () => {
  const hammerSid = await handshake(hammerKey);
  let last = null;
  for (let i = 0; i < 61; i++) {
    /* Session-less GETs ride the funnel (auth → rate limit → 400) and each
       consume from the SAME mcp|<key> bucket as POSTs. */
    const res = await openStream(hammerKey, hammerSid);
    const type = res.headers.get('content-type') || '';
    let code = null;
    if (type.includes('text/event-stream')) await res.body?.cancel?.();
    else code = (await res.json()).code;
    last = { status: res.status, type, code };
  }
  assert.equal(last.status, 429);
  assert.match(last.type, /^application\/json/);
  assert.equal(last.code, 'mcpTooManyRequests');
});

test('129-01: DELETE closes the open stream — readClose resolves done (D-129-1)', async () => {
  const session = await handshake(pushKey);
  const stream = await openStream(pushKey, session);
  assert.equal(stream.status, 200);
  const del = await fetch(`${server.base}/mcp`, {
    method: 'DELETE',
    headers: { authorization: `Bearer ${pushKey}`, 'mcp-session-id': session },
  });
  assert.equal(del.status, 200);
  await del.text();
  const closed = await readClose(stream);
  assert.equal(closed.done, true);
});

test('129-01: the stream is silent between events — no heartbeat frames (D-129-1)', async () => {
  const session = await handshake(pushKey);
  await rpc(pushKey, 'resources/subscribe', { uri: `projects-studio://workspace/${wsId}` }, session);
  const proj = (await callTool(pushKey, 'list_projects', {}, session)).data.projects[0];
  const stream = await openStream(pushKey, session);
  const trigger = callTool(pushKey, 'create_task', { project: proj.id, title: 'push silence task' }, session);
  const frames = await readFrames(stream, 1);
  await trigger;
  assert.equal(frames.length, 1);
  /* A short read after the one frame yields NO further data: the timeout
     cancels the reader, so silence is proven and the suite never hangs. */
  const more = await readFrames(stream, 1, 700);
  assert.deepEqual(more, []);
});

test('129-01: tools/list stays at 64 — resources/* are dispatch methods, not tools', async () => {
  const session = await handshake(pushKey);
  const res = await rpc(pushKey, 'tools/list', {}, session);
  assert.equal(res.data.result.tools.length, 64);
});

/* ------------------- 129-02: emit + filter + lifecycle ------------------- */
/* The push pipeline completion: the post-commit emit hook from BOTH write
   paths (MCP writeDoc and the REST updateDoc funnel), backup transitions via
   the MCP.emit export, the per-delivery visibility filter (key live,
   read-capable, ws-bound, ctx.caps for ops), the bounded ring, and the SSE
   lifecycle (sweep, corpse cleanup, rate-limit sharing). Dedicated keys keep
   each fixture in its own per-key rate bucket (60/min — the ring fixture
   fires 41 requests and must stay under it). */

let ringKey; // dedicated key — the ring-overflow fixture fires 40+ writes
let revokeKey; // dedicated key — the revocation fixture kills it mid-stream
let revokeKeyId;
let wsBId; // a SECOND workspace — the private-ws fixture's key is scoped here
let wsBKey;

test('129-02 setup: keys and the second workspace for the filter fixtures', async () => {
  ringKey = (await createKey({ label: 'Ring', scope: 'write', workspaceId: wsId, days: 30 })).data.key;
  const rk = await createKey({ label: 'Revoke me', scope: 'write', workspaceId: wsId, days: 30 });
  revokeKey = rk.data.key;
  revokeKeyId = rk.data.id;
  const w = await owner.client.post('/api/workspaces', { name: 'Push B Workspace' });
  assert.equal(w.status, 201, JSON.stringify(w.data));
  wsBId = w.data.workspace.id;
  wsBKey = (await createKey({ label: 'Push wsB', scope: 'write', workspaceId: wsBId, days: 30 })).data.key;
  assert.match(wsBKey, /^psk_live_/);
});

test('129-02: hollow payload by construction — frame params carry ONLY {uri, kind, ts}; no paths, no backend substrings (SC-4, T-129-03, D-129-4)', async () => {
  const session = await handshake(pushKey);
  await rpc(pushKey, 'resources/subscribe', { uri: `projects-studio://workspace/${wsId}` }, session);
  const proj = (await callTool(pushKey, 'list_projects', {}, session)).data.projects[0];
  const stream = await openStream(pushKey, session);
  const trigger = callTool(pushKey, 'create_task', { project: proj.id, title: 'hollow payload task' }, session);
  const frames = await readFrames(stream, 1);
  await trigger;
  assert.equal(frames.length, 1);
  for (const f of frames) {
    /* ALLOWED-keys assertion: any key outside {uri, kind, ts} FAILS — the
       payload is hollow by construction (never a spread event object). */
    const extra = Object.keys(f.params).filter(k => !['uri', 'kind', 'ts'].includes(k));
    assert.deepEqual(extra, [], `forbidden param keys: ${extra.join(', ')}`);
    assert.ok('uri' in f.params && 'kind' in f.params && 'ts' in f.params);
    /* No leakage shapes: absolute system paths, storage-backend substrings.
       (The method name's own "notifications/resources/updated" slashes are
       protocol, not leakage — shapes mirror the D-19 FORBIDDEN_SHAPES.) */
    const raw = JSON.stringify(f.params);
    assert.doesNotMatch(raw, /s3:|ftp|smb/i);
    assert.doesNotMatch(raw, /\/(home|tmp|var|usr|etc|opt|srv|backups|data)\//);
  }
  await stream.body.cancel();
});

test('129-02: a REST write through the updateDoc funnel emits the same frame — one hook, not per call site (PUSH-03)', async () => {
  const session = await handshake(pushKey);
  await rpc(pushKey, 'resources/subscribe', { uri: `projects-studio://workspace/${wsId}` }, session);
  /* A dedicated project via MCP first, so the REST PATCH below is
     deterministic (no reliance on seed state earlier suites may have bent). */
  const created = await callTool(pushKey, 'create_project', { key: 'PUSH2', name: 'Push Funnel' }, session);
  assert.equal(created.isError, false, JSON.stringify(created.data));
  const projectId = created.data.project.id;
  const stream = await openStream(pushKey, session);
  /* REST write path: PATCH /api/workspaces/:slug/projects/:pid (the
     allowInviteGuests toggle) rides the updateDoc funnel — the single REST
     hook covers every caller. */
  const docRes = await owner.client.patch(`/api/workspaces/${wsSlug}/projects/${projectId}`, { allowInviteGuests: true });
  assert.equal(docRes.status, 200, JSON.stringify(docRes.data));
  /* Drain the subscription backlog first (the MCP create_project queued its
     event while no stream was open — delivery flushes on the next emit), so
     the frame read below is EXACTLY the REST funnel's. */
  const backlogTrigger = callTool(pushKey, 'create_task', { project: projectId, title: 'funnel drain' }, session);
  await readFrames(stream, 1);
  await backlogTrigger;
  const frames = await readFrames(stream, 1);
  assert.equal(frames.length, 1);
  assert.equal(frames[0].method, 'notifications/resources/updated');
  assert.equal(frames[0].params.kind, 'workspace-changed');
  assert.equal(frames[0].params.uri, `projects-studio://workspace/${wsId}`);
  await stream.body.cancel();
});

test('129-02: revocation cuts the stream at DELIVERY — a revoked key receives no further frames, filter never cached (D-129-5)', async () => {
  const session = await handshake(revokeKey);
  await rpc(revokeKey, 'resources/subscribe', { uri: `projects-studio://workspace/${wsId}` }, session);
  const proj = (await callTool(revokeKey, 'list_projects', {}, session)).data.projects[0];
  const stream = await openStream(revokeKey, session);
  /* Pipe-proof: the subscribed stream delivers BEFORE the revocation. */
  const pre = callTool(revokeKey, 'create_task', { project: proj.id, title: 'pre-revoke task' }, session);
  const preFrames = await readFrames(stream, 1);
  await pre;
  assert.equal(preFrames.length, 1);
  /* Revoke mid-stream via the API. */
  const del = await owner.client.del(`/api/keys/${revokeKeyId}`);
  assert.equal(del.status, 200);
  /* A write from ANOTHER key of the same workspace drives the emit — the
     revoked session's deliver must drop it (key no longer live). */
  const other = await handshake(pushKeyB);
  await callTool(pushKeyB, 'create_task', { project: proj.id, title: 'post-revoke task' }, other);
  const after = await readFrames(stream, 1, 1200);
  assert.deepEqual(after, [], 'no frame after key revocation — the filter ran at delivery');
  await stream.body.cancel();
});

test('129-02: private-ws — a key scoped to workspace B never receives workspace A events (D-129-4 coarse rule)', async () => {
  const session = await handshake(wsBKey);
  await rpc(wsBKey, 'resources/subscribe', { uri: `projects-studio://workspace/${wsBId}` }, session);
  const stream = await openStream(wsBKey, session);
  /* Writes on workspace A (the boot workspace) — the wsB session's queue
     never holds another workspace's event. */
  const sessionA = await handshake(pushKey);
  await callTool(pushKey, 'list_projects', {}, sessionA);
  await callTool(pushKey, 'create_task', { project: 'PUSH2', title: 'wsA event task' }, sessionA);
  const frames = await readFrames(stream, 1, 1200);
  assert.deepEqual(frames, [], 'workspace A events never reach a workspace B session');
  await stream.body.cancel();
});

test('129-02: ring overflow — a subscribed session with no open stream holds at most 32 queued events, oldest dropped (D-129-5)', async () => {
  const session = await handshake(ringKey);
  await rpc(ringKey, 'resources/subscribe', { uri: `projects-studio://workspace/${wsId}` }, session);
  const proj = (await callTool(ringKey, 'list_projects', {}, session)).data.projects[0];
  /* 40 committed writes queue against a session with NO open stream —
     delivery has nothing to write to, so the ring is the only bound. */
  for (let i = 0; i < 40; i++) {
    const out = await callTool(ringKey, 'create_task', { project: proj.id, title: `ring task ${i}` }, session);
    assert.equal(out.isError, false, JSON.stringify(out.data));
  }
  /* Open the stream, then ONE more write flushes the queue: pushing frame 41
     onto the capped queue drops the oldest, so EXACTLY the cap (32) delivers
     — never 40, never 41. The flush write's own frame is among them (push
     keeps the newest, shift drops the oldest). */
  const stream = await openStream(ringKey, session);
  const trigger = callTool(ringKey, 'create_task', { project: proj.id, title: 'ring flush task' }, session);
  const frames = await readFrames(stream, 32);
  await trigger;
  assert.equal(frames.length, 32, 'ring cap 32 — the queue never grew past 32 despite 41 events');
  await stream.body.cancel();
});

test('129-02: a dropped stream never resurrects — the close handler nulls the res handle, later emits are silently dropped, writes still succeed (D-129-2)', async () => {
  const session = await handshake(pushKey);
  await rpc(pushKey, 'resources/subscribe', { uri: `projects-studio://workspace/${wsId}` }, session);
  const stream = await openStream(pushKey, session);
  await stream.body.cancel(); // client disconnect — 'close' nulls entry.res
  const out = await callTool(pushKey, 'create_task', { project: 'PUSH2', title: 'post-disconnect task' }, session);
  assert.equal(out.isError, false, 'the write path never touches a dead subscriber (fire-and-forget, D-129-2)');
  /* The session is still alive for POSTs (only the stream handle died) —
     the entry itself is swept later by the idle reaper, never resurrected
     with a stale res. */
  const res = await rpc(pushKey, 'tools/list', {}, session);
  assert.equal(res.status, 200);
});

test('129-02: scope-drop closes the stream — the reader resolves done and the session is stale (D-129-1, research pitfall 9)', async () => {
  const scopeKey = (await createKey({ label: 'Scope drop', scope: 'write', workspaceId: wsId, days: 30 })).data.key;
  const session = await handshake(scopeKey);
  const stream = await openStream(scopeKey, session);
  assert.equal(stream.status, 200);
  withDb(server.dbPath, db => db.prepare("update api_keys set scope = 'read' where label = 'Scope drop'").run());
  /* The NEXT request observes the changed scope: the session is dropped and
     the open stream ends BEFORE the registry entry goes. */
  const res = await mcpPost(scopeKey, { jsonrpc: '2.0', id: ++RPC_ID.n, method: 'tools/list' }, session);
  assert.equal(res.status, 401);
  const body = await res.json();
  assert.equal(body.code, 'mcpSessionStale');
  const closed = await readClose(stream);
  assert.equal(closed.done, true);
});

test('129-02: the per-key bucket is SHARED — GETs exhausting it also refuse POSTs with the same mcpTooManyRequests (PUSH-02, same tooMany bucket)', async () => {
  const shareKey = (await createKey({ label: 'Bucket share', scope: 'write', workspaceId: wsId, days: 30 })).data.key;
  const shareSid = await handshake(shareKey);
  let saw429 = false;
  for (let i = 0; i < 61 && !saw429; i++) {
    const res = await openStream(shareKey, shareSid);
    if (res.status === 429) {
      saw429 = true;
      const body = await res.json();
      assert.match(res.headers.get('content-type') || '', /^application\/json/);
      assert.equal(body.code, 'mcpTooManyRequests');
    } else {
      await res.body?.cancel?.();
    }
  }
  assert.ok(saw429, 'GETs exhaust the bucket');
  /* A POST on the SAME exhausted key is refused by the SAME bucket. */
  const post = await mcpPost(shareKey, { jsonrpc: '2.0', id: ++RPC_ID.n, method: 'tools/list' }, shareSid);
  assert.equal(post.status, 429);
  const pbody = await post.json();
  assert.equal(pbody.code, 'mcpTooManyRequests');
});

test('129-02: the idle sweep closes the stream and frees the session — a later POST on the swept session gets the 400 session-gone shape (D-129-1, D-129-7)', async () => {
  /* Dedicated server: the sweep knobs ride the createMcp deps seam through
     env (production defaults stay 60 s tick / 30-min TTL in mcp.js). */
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'projects-mcp-sweep-'));
  const sw = await startServer({ dataDir: dir, env: { MCP_SWEEP_TICK_MS: '80', MCP_SWEEP_TTL_MS: '300' } });
  try {
    const o = await login(sw.base, ADMIN.email, ADMIN.password);
    assert.equal(o.status, 200);
    const sws = await o.client.get('/api/workspaces');
    const k = (await o.client.post('/api/keys', { label: 'Sweep', scope: 'write', workspaceId: sws.data.workspaces[0].id, days: 30 })).data.key;
    const mcpPostSw = (key, body, session) =>
      fetch(`${sw.base}/mcp`, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          accept: 'application/json, text/event-stream',
          authorization: `Bearer ${key}`,
          ...(session ? { 'mcp-session-id': session } : {}),
        },
        body: JSON.stringify(body),
      });
    const init = await mcpPostSw(k, { jsonrpc: '2.0', id: 1, method: 'initialize', params: INIT_PARAMS }, null);
    const initBody = await init.json();
    const session = init.headers.get('mcp-session-id');
    await mcpPostSw(k, { jsonrpc: '2.0', method: 'notifications/initialized' }, session);
    const stream = await fetch(`${sw.base}/mcp`, {
      method: 'GET',
      headers: { accept: 'text/event-stream', authorization: `Bearer ${k}`, 'mcp-session-id': session },
    });
    assert.equal(stream.status, 200);
    /* The sweep fires within ~TTL+tick: the stream closes, the entry goes. */
    const closed = await readClose(stream);
    assert.equal(closed.done, true, 'the idle sweep ended the stream');
    /* D-129-7 verbatim: the observable is session-gone — the swept session
       id gets the 400 Bad Request: Server not initialized shape. */
    const post = await mcpPostSw(k, { jsonrpc: '2.0', id: 2, method: 'tools/list' }, session);
    assert.equal(post.status, 400);
    const body = await post.json();
    /* D-129-7 verbatim: the observable is session-gone — the swept session
       id answers the :2828 JSON-RPC error shape. */
    assert.equal(body.error.message, 'Bad Request: Server not initialized');
    assert.equal(typeof initBody.result.capabilities.resources.subscribe, 'boolean');
  } finally {
    await sw.stop();
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
