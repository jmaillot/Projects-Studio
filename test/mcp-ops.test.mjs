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

/* Phase 87 DDL column set (server.js backup_runs): the fixture seeder. */
const seedRun = r =>
  withDb(server.dbPath, db =>
    db
      .prepare(
        'insert into backup_runs (id, task_id, scope, trigger, status, started_at, finished_at, duration_ms, size_bytes, sha256, filename, error, uploaded, ftp_uploaded, smb_uploaded, remote_pruned, checksum_ok, checksum_checked_at, missing_blob_count, created_at) values (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)',
      )
      .run(
        r.id,
        r.task_id ?? null,
        r.scope,
        r.trigger ?? 'manual',
        r.status ?? 'succeeded',
        r.started_at ?? 1700000000000,
        r.finished_at ?? 1700000001000,
        r.duration_ms ?? 1000,
        r.size_bytes ?? 2048,
        r.sha256 ?? null,
        r.filename ?? null,
        r.error ?? null,
        r.uploaded ?? 0,
        r.ftp_uploaded ?? 0,
        r.smb_uploaded ?? 0,
        r.remote_pruned ?? 0,
        r.checksum_ok ?? null,
        r.checksum_checked_at ?? null,
        r.missing_blob_count ?? 0,
        r.created_at ?? 1700000000000,
      ),
  );

const grantRole = (userId, role) =>
  withDb(server.dbPath, db =>
    db
      .prepare('insert into instance_roles (id, user_id, role, granted_by, granted_at) values (?,?,?,?,?)')
      .run(crypto.randomUUID(), userId, role, userIdOf('owner@test.local').id, Date.now()),
  );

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

/* --------------------- 128-01 Task 2: backup trio completion --------------------- */

test('128-01 T2: history gate matrix — BACKUP_MANAGE alone OK, RESTORE_USE alone OK, caps-less refused', async () => {
  seedRun({ id: 'run_gate', scope: '{"kind":"instance"}' });
  const opsCall = await callTool(opsKey, 'list_backup_runs', {});
  assert.equal(opsCall.isError, false, opsCall.text);

  /* A restore_operator-only holder: same workspace, RESTORE_USE role. */
  const s = await signup(server.base, { name: 'Restorer', email: 'restorer@test.local' });
  assert.equal(s.status, 201);
  const rid = userIdOf('restorer@test.local').id;
  withDb(server.dbPath, db => db.prepare('insert into memberships (workspace_id, user_id, role) values (?,?,?)').run(wsId, rid, 'member'));
  grantRole(rid, 'restore_operator');
  const rk = (await s.client.post('/api/keys', { label: 'r', scope: 'read', workspaceId: wsId, days: 30 })).data.key;
  const rSid = await handshake(rk);
  const rCall = await callTool(rk, 'list_backup_runs', {}, rSid);
  assert.equal(rCall.isError, false, `RESTORE_USE-only holder must read history: ${rCall.text}`);

  const refused = await callTool(plainKey, 'list_backup_runs', {}, await handshake(plainKey));
  assert.equal(refused.isError, true, 'caps-less member refused on history too');
});

test('128-01 T2: D-19 row whitelist by construction + visible() parity (D-128-5)', async () => {
  seedRun({
    id: 'run_leaky',
    scope: '{"kind":"instance"}',
    filename: 'archive-2026.tar.zst',
    sha256: 'a'.repeat(64),
    error: 's3://bucket/secret ftp://user:pass@host internal path /var/backups/x',
    uploaded: 1,
    ftp_uploaded: 1,
    smb_uploaded: 1,
    gfs_bucket: 'gs://secret-bucket',
    remote_pruned: 1,
    missing_blob_count: 3,
  });
  seedRun({ id: 'run_ws_ok', scope: `{"kind":"workspace","id":"${wsId}"}`, filename: 'ws-archive.tar.zst' });
  seedRun({ id: 'run_ws_foreign', scope: '{"kind":"workspace","id":"ws_not_mine"}' });
  seedRun({ id: 'run_broken_scope', scope: 'not-json' });

  const res = await callTool(opsKey, 'list_backup_runs', {});
  assert.equal(res.isError, false, res.text);
  const runs = res.data.runs;
  const ids = runs.map(r => r.id);
  assert.ok(ids.includes('run_leaky'), 'instance-scope run visible');
  assert.ok(ids.includes('run_ws_ok'), 'own-workspace run visible (membershipOf parity)');
  assert.ok(!ids.includes('run_ws_foreign'), 'foreign workspace run DROPPED, never error’d (D-128-5)');
  assert.ok(!ids.includes('run_broken_scope'), 'unparseable scope dropped fail-closed');

  const leaky = runs.find(r => r.id === 'run_leaky');
  for (const key of FORBIDDEN_KEYS) assert.ok(!Object.hasOwn(leaky, key), `forbidden key "${key}" leaked into a run row`);
  assertFrozenPayload(leaky);
  const text = JSON.stringify(res.data);
  assert.ok(
    !text.includes('s3://bucket/secret') && !text.includes('ftp://') && !text.includes('/var/backups'),
    'persisted error string never crosses the boundary',
  );
  assert.deepEqual(leaky.scope, { kind: 'instance', id: null }, 'scope parsed server-side, {kind,id} only');
  assert.ok(Object.hasOwn(leaky, 'checksumOk') && Object.hasOwn(leaky, 'filename'), 'whitelisted fields present');
});

test('128-01 T2: verify_checksum — ok:true persists checksum_ok=1; tamper → ok:false RESULT with checksum_ok=0', async () => {
  const backupsDir = path.join(server.dataDir, 'backups');
  fs.mkdirSync(backupsDir, { recursive: true });
  const good = path.join(backupsDir, 'verify-good.tar.zst');
  const digest = crypto.createHash('sha256').update('payload').digest('hex');
  fs.writeFileSync(good, 'payload');
  seedRun({ id: 'run_verify', scope: '{"kind":"instance"}', filename: 'verify-good.tar.zst', sha256: digest });

  const okRes = await callTool(opsKey, 'verify_backup_checksum', { runId: 'run_verify' });
  assert.equal(okRes.isError, false, okRes.text);
  assert.equal(okRes.data.ok, true);
  assert.equal(okRes.data.runId, 'run_verify');
  assert.equal(okRes.data.sha256, digest);
  assertFrozenPayload(okRes.data);
  const st1 = withDb(server.dbPath, db => db.prepare('select checksum_ok, checksum_checked_at from backup_runs where id = ?').get('run_verify'));
  assert.equal(st1.checksum_ok, 1, 'match persisted');
  assert.ok(st1.checksum_checked_at, 'server ISO timestamp persisted');

  fs.writeFileSync(good, 'tampered');
  const badRes = await callTool(opsKey, 'verify_backup_checksum', { runId: 'run_verify' });
  assert.equal(badRes.isError, false, 'a mismatch is a RESULT (ok:false), never a refusal');
  assert.equal(badRes.data.ok, false);
  const st2 = withDb(server.dbPath, db => db.prepare('select checksum_ok from backup_runs where id = ?').get('run_verify'));
  assert.equal(st2.checksum_ok, 0, 'mismatch persisted identically to REST');
});

test('128-01 T2: checksum refusals — caps-less audit row with no persisted result; bad runId refused', async () => {
  fs.mkdirSync(path.join(server.dataDir, 'backups'), { recursive: true });
  fs.writeFileSync(path.join(server.dataDir, 'backups', 'verify-other.tar.zst'), 'other');
  seedRun({ id: 'run_other', scope: '{"kind":"instance"}', filename: 'verify-other.tar.zst', sha256: 'b'.repeat(64) });

  const before = withDb(server.dbPath, db => db.prepare('select checksum_ok, checksum_checked_at from backup_runs where id = ?').get('run_other'));
  const refused = await callTool(plainKey, 'verify_backup_checksum', { runId: 'run_other' }, await handshake(plainKey));
  assert.equal(refused.isError, true);
  const after = withDb(server.dbPath, db => db.prepare('select checksum_ok, checksum_checked_at from backup_runs where id = ?').get('run_other'));
  assert.deepEqual(after, before, 'a refusal persists NO verify result');

  const badId = await callTool(opsKey, 'verify_backup_checksum', { runId: '../x' }, sid);
  assert.equal(badId.isError, true, 'path traversal runId refused by the schema regex');

  /* SC-5 target threading: the queried runId rides the audit target on both paths. */
  const rows = withDb(server.dbPath, db =>
    db.prepare("select target_name, action, actor_id from audit_log where action like 'mcp.verify_backup_checksum%' order by rowid").all(),
  );
  assert.ok(
    rows.some(r => r.action === 'mcp.verify_backup_checksum.error' && r.target_name === 'mcp:verify_backup_checksum:run_other'),
    'refusal target carries the queried runId',
  );
  assert.ok(
    rows.some(r => r.action === 'mcp.verify_backup_checksum' && r.target_name === 'mcp:verify_backup_checksum:run_verify'),
    'success target carries the queried runId',
  );
  assert.ok(
    rows.some(r => r.action === 'mcp.verify_backup_checksum.error' && r.actor_id === userIdOf('plain@test.local').id),
    'caps-less refusal audited (SC-5)',
  );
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
