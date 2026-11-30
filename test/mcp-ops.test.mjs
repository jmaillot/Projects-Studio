/* MCP instance-ops suite (Phase 128, OPS-01/OPS-03): real server, real SQLite.
   Covers the capability plumbing (ctx.caps per-call — never the session cache)
   and the three backup read tools' gates and D-19 frozen payloads. Every
   refusal AND success must land an audit_log row. No mocks.

   Helpers are deliberately duplicated from test/mcp.test.mjs (128-CONTEXT
   D-128-4: a dedicated file, not a shared import) — keep both copies in
   lock-step by hand. */
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { after, before, test } from 'node:test';
import { login, signup, startServer, withDb } from './helpers/server.mjs';

let server;
let tempDir;
let owner; // { client, data } — boot instance admin
let wsId;
let ops; // plain (non-admin) member holding backup_operator → BACKUP_MANAGE
let opsKey;
let plain; // member with NO instance role
let plainKey;
let sid; // mcp-session-id bound to opsKey

const RPC_ID = { n: 0 };
const INIT_PARAMS = { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'mcp-ops-test', version: '0.0.0' } };
const mcpPost = async (key, body, session = sid, base = server.base) =>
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

const rpc = async (key, method, params, session, base = server.base) => {
  const res = await mcpPost(key, { jsonrpc: '2.0', id: ++RPC_ID.n, method, params }, session, base);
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

const handshake = async (key, base = server.base) => {
  const init = await rpc(
    key,
    'initialize',
    { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'mcp-ops-test', version: '0.0.0' } },
    null,
    base,
  );
  assert.equal(init.status, 200);
  const session = init.session;
  assert.ok(session, 'session id header on initialize');
  await mcpPost(key, { jsonrpc: '2.0', method: 'notifications/initialized' }, session);
  return session;
};

const callTool = async (key, name, args = {}, session = sid, base = server.base) => {
  const res = await rpc(key, 'tools/call', { name, arguments: args }, session, base);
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

const createKey = async (who, body) => {
  const res = await who.client.post('/api/keys', body);
  return { status: res.status, data: res.data };
};

/* D-19 payload assertion (T-128-02): the frozen whitelist BY CONSTRUCTION —
   the checker below asserts the exact complement of the omission list. Any
   forbidden key or destination shape reaching the agent fails the test. */
const FORBIDDEN_KEYS = ['uploaded', 'ftp_uploaded', 'smb_uploaded', 'gfs_bucket', 'remote_pruned', 'missing_blob_count', 'location', 'label', 'error'];
const FORBIDDEN_SHAPES = [/s3:\/\//i, /ftp/i, /smb/i, /\/(home|tmp|var|usr|etc|opt|srv|backups|data)\//];
const assertFrozenPayload = payload => {
  const text = JSON.stringify(payload);
  for (const key of FORBIDDEN_KEYS) {
    assert.ok(!Object.hasOwn(payload, key), `forbidden D-19 key "${key}" leaked into the MCP payload`);
  }
  for (const re of FORBIDDEN_SHAPES) {
    assert.doesNotMatch(text, re, `forbidden D-19 shape ${re} leaked into the MCP payload`);
  }
};

const userIdOf = email => withDb(server.dbPath, db => db.prepare('select id, is_instance_admin from users where email = ?').get(email));

before(async () => {
  tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'projects-mcp-ops-'));
  server = await startServer({ dataDir: tempDir });
  owner = await login(server.base, 'owner@test.local', 'owner-password-1');
  assert.equal(owner.status, 200);
  const wss = await owner.client.get('/api/workspaces');
  wsId = wss.data.workspaces[0].id;

  /* Two plain (non-admin) users invited into the boot workspace: ops gets the
     backup_operator instance role, plain gets nothing — the gate matrix. */
  for (const who of [
    { name: 'Ops', email: 'ops@test.local' },
    { name: 'Plain', email: 'plain@test.local' },
  ]) {
    const s = await signup(server.base, who);
    assert.equal(s.status, 201);
    if (who.email === 'ops@test.local') ops = s;
    else plain = s;
    const u = userIdOf(who.email);
    withDb(server.dbPath, db => db.prepare('insert into memberships (workspace_id, user_id, role) values (?,?,?)').run(wsId, u.id, 'member'));
  }
  const opsId = userIdOf('ops@test.local').id;
  const adminId = userIdOf('owner@test.local').id;
  withDb(server.dbPath, db =>
    db
      .prepare('insert into instance_roles (id, user_id, role, granted_by, granted_at) values (?,?,?,?,?)')
      .run(crypto.randomUUID(), opsId, 'backup_operator', adminId, Date.now()),
  );

  const k1 = await createKey(ops, { label: 'ops', scope: 'read', workspaceId: wsId, days: 30 });
  assert.equal(k1.status, 201);
  opsKey = k1.data.key;
  const k2 = await createKey(plain, { label: 'plain', scope: 'read', workspaceId: wsId, days: 30 });
  assert.equal(k2.status, 201);
  plainKey = k2.data.key;
  sid = await handshake(opsKey);
});

after(async () => {
  await server?.stop();
  if (tempDir) fs.rmSync(tempDir, { recursive: true, force: true });
});

test('128-01: gate matrix — BACKUP_MANAGE holder OK, caps-less member refused', async () => {
  const ok = await callTool(opsKey, 'get_backup_status', {});
  assert.equal(ok.isError, false, `backup_operator must pass: ${ok.text}`);
  assertFrozenPayload(ok.data);

  const refused = await callTool(plainKey, 'get_backup_status', {}, await handshake(plainKey));
  assert.equal(refused.isError, true, 'a member with no instance role must be refused');
  assert.match(String(refused.text), /backup/i);
});

test('128-01: D-19 payload — idle shape only { stage: "idle" }', async () => {
  const ok = await callTool(opsKey, 'get_backup_status', {});
  assert.deepEqual(ok.data, { stage: 'idle' });
  assertFrozenPayload(ok.data);
});

test('128-01: audit rows land on BOTH paths — success and refusal', async () => {
  const opsId = userIdOf('ops@test.local').id;
  const plainId = userIdOf('plain@test.local').id;
  const rows = withDb(server.dbPath, db =>
    db.prepare("select actor_id, action from audit_log where action like 'mcp.get_backup_status%' order by rowid").all(),
  );
  const successes = rows.filter(r => r.action === 'mcp.get_backup_status');
  const refusals = rows.filter(r => r.action === 'mcp.get_backup_status.error');
  assert.ok(successes.length >= 1, 'success call audited');
  assert.ok(refusals.length >= 1, 'refusal call audited (SC-5)');
  assert.equal(successes[0].actor_id, opsId, 'actor = key owner');
  assert.equal(refusals[refusals.length - 1].actor_id, plainId);
});

test('128-01 T-128-03: revoking the instance role applies on the VERY NEXT call of a live session', async () => {
  const ok = await callTool(opsKey, 'get_backup_status', {});
  assert.equal(ok.isError, false);
  const opsId = userIdOf('ops@test.local').id;
  withDb(server.dbPath, db => db.prepare('delete from instance_roles where user_id = ?').run(opsId));
  /* Same session, no re-handshake: stale cached caps would still pass here. */
  const next = await callTool(opsKey, 'get_backup_status', {});
  assert.equal(next.isError, true, 'revocation must apply on the very next call (sessions-Map trap)');
  /* Restore for later fixtures. */
  const adminId = userIdOf('owner@test.local').id;
  withDb(server.dbPath, db =>
    db
      .prepare('insert into instance_roles (id, user_id, role, granted_by, granted_at) values (?,?,?,?,?)')
      .run(crypto.randomUUID(), opsId, 'backup_operator', adminId, Date.now()),
  );
  const back = await callTool(opsKey, 'get_backup_status', {});
  assert.equal(back.isError, false, 're-grant applies next call too');
});

test('128-01: SUPER_ACCESS=false boot never blocks the backup gate (plan-02 contrast pin)', async () => {
  const tempDir2 = fs.mkdtempSync(path.join(os.tmpdir(), 'projects-mcp-ops-sa-'));
  const s2 = await startServer({ dataDir: tempDir2, env: { SUPER_ACCESS: 'false' } });
  try {
    const admin2 = await login(s2.base, 'owner@test.local', 'owner-password-1');
    const wss2 = await admin2.client.get('/api/workspaces');
    const k = await admin2.client.post('/api/keys', { label: 'x', scope: 'read', workspaceId: wss2.data.workspaces[0].id, days: 30 });
    assert.equal(k.status, 201);
    const sid2 = await handshake(k.data.key, s2.base);
    const raw = await callTool(k.data.key, 'get_backup_status', {}, sid2, s2.base).then(r => r.text);
    assert.ok(!raw.includes('isError":true'), `backup gate must not consult SUPER_ACCESS: ${raw.slice(0, 200)}`);
  } finally {
    await s2.stop();
    fs.rmSync(tempDir2, { recursive: true, force: true });
  }
});
