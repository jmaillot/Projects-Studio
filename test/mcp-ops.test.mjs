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
/* D-144-5/D-144-8: the shared selection/rollup helpers are the ONLY oracle —
   tests re-run them over the SAME stored fixture, never a second arithmetic. */
import { parseTimeRange, rollupTimeRows, selectProjectTimeRows } from '../src/core/project-time.js';
import { effectiveMinutes, subtaskEffectiveMinutes } from '../src/core/subtree.js';
import { timeToday } from '../src/core/time-entry-policy.js';

let server;
let tempDir;
let owner; // { client, data } — boot instance admin
let wsId;
let ops; // plain (non-admin) member holding backup_operator → BACKUP_MANAGE
let opsKey;
let plain; // member with NO instance role
let plainKey;
let sid; // mcp-session-id bound to opsKey
/* Phase 144 (144-01) runs against its OWN server child: the signup door is
   limited to 5/hour/IP PER PROCESS, and the 128 fixture already spends two
   signups on this file's first server — a second child resets the bucket
   without touching any 128 fixture. */
let server144; // { base, dbPath, stop } — dedicated time-tools server
let tempDir144;
const tm144 = { client: {}, key: {}, def: [] }; // time fixtures (clients keyed by member id; key(mid, scope))

const RPC_ID = { n: 0 };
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

  /* ------------------- Phase 144 (144-01) time fixtures -------------------
      On the DEDICATED server child (fresh signup bucket): four members
      with EXPLICIT member_id (time rows attribute in member_id space), a
      doc with two visible projects + one private + one archived, a task
      with root + nested subtask entries from several authors, an archived
      task, and in/out-of-range entries. Real memberships, distinct keys,
      canonical stored entries. */
  tempDir144 = fs.mkdtempSync(path.join(os.tmpdir(), 'projects-mcp-time-'));
  server144 = await startServer({ dataDir: tempDir144 });
  const owner144 = await login(server144.base, 'owner@test.local', 'owner-password-1');
  assert.equal(owner144.status, 200, 'instance owner on the time server');
  const ws144 = (await owner144.client.get('/api/workspaces')).data.workspaces[0];
  const wsId144 = ws144.id;
  const userId144 = email => withDb(server144.dbPath, db => db.prepare('select id, is_instance_admin from users where email = ?').get(email));

  const tmDef = [
    { name: 'Time Admin', email: 'tm_admin@test.local', role: 'admin', mid: 'tm_admin' },
    { name: 'Time Member', email: 'tm_member@test.local', role: 'member', mid: 'tm_member' },
    { name: 'Time Peer', email: 'tm_peer@test.local', role: 'member', mid: 'tm_peer' },
    { name: 'Time Viewer', email: 'tm_viewer@test.local', role: 'viewer', mid: 'tm_viewer' },
  ];
  const tmClient = {};
  for (const who of tmDef) {
    const s = await signup(server144.base, { name: who.name, email: who.email });
    assert.equal(s.status, 201, `signup ${who.email}`);
    tmClient[who.mid] = s;
    const u = userId144(who.email);
    withDb(server144.dbPath, db =>
      db.prepare('insert into memberships (workspace_id, user_id, role, member_id) values (?,?,?,?)').run(wsId144, u.id, who.role, who.mid),
    );
  }
  const key144 = async (mid, scope) => {
    const res = await tmClient[mid].client.post('/api/keys', { label: `144-${mid}-${scope}`, scope, workspaceId: wsId144, days: 30 });
    assert.equal(res.status, 201, `key ${mid} ${scope}`);
    return res.data.key;
  };

  /* The no-actor member: a membership row with a NULL member_id. Time
     rows attribute in member_id space, so log_time must refuse this
     identity rather than fabricate one (D-144-2). Uses this file's LAST
     signup slot (5/hour/process — the dedicated second server makes the
     count exactly five). */
  const sNoActor = await signup(server144.base, { name: 'Time NoActor', email: 'tm_noactor@test.local' });
  assert.equal(sNoActor.status, 201, 'signup tm_noactor');
  withDb(server144.dbPath, db =>
    db
      .prepare('insert into memberships (workspace_id, user_id, role, member_id) values (?,?,?,NULL)')
      .run(wsId144, userId144('tm_noactor@test.local').id, 'member'),
  );
  tmClient.tm_noactor = sNoActor;

  /* The stored document: two visible projects (+1 archived, +1 private), a
     task with root + nested subtask entries from several authors, an
     archived task, and in/out-of-range entries. */
  withDb(server144.dbPath, db => {
    const row = db.prepare('select doc from workspaces where id = ?').get(wsId144);
    const doc = JSON.parse(row.doc);
    const baseTask = {
      desc: '',
      status: 'todo',
      priority: 'none',
      due: null,
      start: null,
      labels: [],
      assignee: null,
      attachments: [],
      deps: [],
      estimate: null,
      created: 1700000000000,
      updated: 1700000000000,
      order: 1,
      fav: false,
      recur: null,
    };
    doc.data.projects = [
      ...(doc.data.projects || []),
      {
        id: 'p_vis',
        key: 'TIME',
        name: 'Time Visible',
        desc: '',
        status: 'active',
        private: false,
        members: ['tm_admin', 'tm_member', 'tm_peer', 'tm_viewer'],
        teams: [],
        archived: false,
        lead: 'tm_admin',
      },
      {
        id: 'p_vis2',
        key: 'TIME2',
        name: 'Time Second',
        desc: '',
        status: 'active',
        private: false,
        members: ['tm_admin', 'tm_member', 'tm_peer'],
        teams: [],
        archived: false,
        lead: 'tm_admin',
      },
      {
        id: 'p_priv',
        key: 'TPRIV',
        name: 'Time Private',
        desc: '',
        status: 'active',
        private: true,
        members: ['tm_admin', 'tm_member'],
        teams: [],
        archived: false,
        lead: 'tm_admin',
      },
      {
        id: 'p_arch',
        key: 'TARCH',
        name: 'Time Archived',
        desc: '',
        status: 'active',
        private: false,
        members: ['tm_admin'],
        teams: [],
        archived: true,
        lead: 'tm_admin',
      },
      /* The content-write gate target: PUBLIC (visible to everyone) but the
         access list holds ONLY the admin and there is no team link — a
         member who can SEE it holds the 'Can view' tier (see ≠ write). */
      {
        id: 'p_open',
        key: 'TOPEN',
        name: 'Time Open',
        desc: '',
        status: 'active',
        private: false,
        members: ['tm_admin'],
        teams: [],
        archived: false,
        lead: 'tm_admin',
      },
    ];
    doc.data.members = [
      ...(doc.data.members || []),
      ...tmDef.map(w => ({ id: w.mid, userId: userId144(w.email).id, name: w.name, ...(w.mid === 'tm_admin' ? { tz: 'Pacific/Auckland' } : {}) })),
    ];
    doc.data.tasks = [
      ...(doc.data.tasks || []),
      {
        ...baseTask,
        id: 't_time',
        key: 'TIME-101',
        project: 'p_vis',
        title: 'Time root task',
        timeEntries: [
          { id: 'te_a1', memberId: 'tm_admin', minutes: 120, date: '2026-12-01', note: 'admin root', created: 1700000001000, updated: 1700000001000 },
          { id: 'te_m1', memberId: 'tm_member', minutes: 90, date: '2026-12-02', note: '', created: 1700000002000, updated: 1700000002000 },
          { id: 'te_p1', memberId: 'tm_peer', minutes: 60, date: '2026-12-03', note: 'peer', created: 1700000003000, updated: 1700000003000 },
          { id: 'te_old', memberId: 'tm_admin', minutes: 500, date: '2020-01-15', note: '', created: 1570000000000, updated: 1570000000000 },
        ],
        subtasks: [
          {
            id: 's_mid',
            parentId: null,
            position: 0,
            title: 'Mid subtask',
            done: false,
            timeEntries: [{ id: 'te_a2', memberId: 'tm_admin', minutes: 45, date: '2026-12-02', note: '', created: 1700000004000, updated: 1700000004000 }],
          },
          {
            id: 's_leaf',
            parentId: 's_mid',
            position: 0,
            title: 'Deep leaf',
            done: false,
            timeEntries: [
              { id: 'te_m2', memberId: 'tm_member', minutes: 30, date: '2026-12-04', note: 'leaf', created: 1700000005000, updated: 1700000005000 },
              { id: 'te_v1', memberId: 'tm_viewer', minutes: 15, date: '2026-11-20', note: '', created: 1700000006000, updated: 1700000006000 },
            ],
          },
        ],
      },
      {
        ...baseTask,
        id: 't_two',
        key: 'TIME2-100',
        project: 'p_vis2',
        title: 'Second project task',
        timeEntries: [
          { id: 'te_p2', memberId: 'tm_peer', minutes: 40, date: '2026-12-02', note: '', created: 1700000009000, updated: 1700000009000 },
          { id: 'te_m3', memberId: 'tm_member', minutes: 25, date: '2026-11-25', note: '', created: 1700001000000, updated: 1700001000000 },
        ],
      },
      {
        ...baseTask,
        id: 't_hidden',
        key: 'TPRIV-100',
        project: 'p_priv',
        title: 'Hidden project task',
        timeEntries: [{ id: 'te_h1', memberId: 'tm_member', minutes: 20, date: '2026-12-01', note: '', created: 1700000007000, updated: 1700000007000 }],
      },
      /* The content-write gate's task: visible to everyone (public project),
         but only the admin sits on the access list — a member's log_time
         here must hit the ≥ Can edit refusal. */
      { ...baseTask, id: 't_open', key: 'TOPEN-100', project: 'p_open', title: 'Open gate task', timeEntries: [] },
      {
        ...baseTask,
        id: 't_arch_task',
        key: 'TIME-102',
        project: 'p_vis',
        title: 'Archived task',
        archived: true,
        timeEntries: [{ id: 'te_x1', memberId: 'tm_admin', minutes: 999, date: '2026-12-01', note: '', created: 1700000008000, updated: 1700000008000 }],
      },
    ];
    db.prepare('update workspaces set doc = ? where id = ?').run(JSON.stringify(doc), wsId144);
  });

  key144.read = async mid => key144(mid, 'read');
  key144.write = async mid => key144(mid, 'write');
  tm144.client = tmClient;
  tm144.key = key144;
  tm144.def = tmDef;
  tm144.wsId = wsId144;
  tm144.base = server144.base;
  tm144.dbPath = server144.dbPath;
});

after(async () => {
  await server?.stop();
  await server144?.stop();
  if (tempDir) fs.rmSync(tempDir, { recursive: true, force: true });
  if (tempDir144) fs.rmSync(tempDir144, { recursive: true, force: true });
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

  /* WR-01 regression (review fix): a run whose local archive is MISSING is
     UNVERIFIABLE, not mismatched — ok:false with unverifiable:true, and the
     unverifiable outcome is PERSISTED (REST persists both outcomes too). */
  seedRun({ id: 'run_nofile', scope: '{"kind":"instance"}', filename: 'gone-from-disk.tar.zst', sha256: 'c'.repeat(64) });
  const missing = await callTool(opsKey, 'verify_backup_checksum', { runId: 'run_nofile' });
  assert.equal(missing.isError, false, JSON.stringify(missing.data));
  assert.equal(missing.data.ok, false);
  assert.equal(missing.data.unverifiable, true, 'missing-local is flagged unverifiable, not a digest mismatch');
  assert.ok(missing.data.checksumCheckedAt, 'missing-local still stamps the server timestamp');
  const st3 = withDb(server.dbPath, db => db.prepare('select checksum_ok, checksum_checked_at from backup_runs where id = ?').get('run_nofile'));
  assert.equal(st3.checksum_ok, 0, 'unverifiable outcome persisted like REST');
  assert.ok(st3.checksum_checked_at, 'timestamp persisted on the unverifiable branch too');
  assertFrozenPayload(missing.data);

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

test('F17: MCP verify_backup_checksum refuses foreign-workspace and unparseable-scope runs with no checksum write', async () => {
  fs.mkdirSync(path.join(server.dataDir, 'backups'), { recursive: true });
  /* No archive files on disk: pre-fix the foreign run rides the
     unverifiable branch and WRITES checksum_ok=0 — the F17 leak. */
  seedRun({ id: 'run_f17_foreign', scope: '{"kind":"workspace","id":"ws_foreign"}', filename: 'f17-foreign.tar.zst', sha256: 'd'.repeat(64) });
  seedRun({ id: 'run_f17_broken', scope: 'not-json', filename: 'f17-broken.tar.zst', sha256: 'e'.repeat(64) });

  for (const runId of ['run_f17_foreign', 'run_f17_broken']) {
    const refused = await callTool(opsKey, 'verify_backup_checksum', { runId });
    assert.equal(refused.isError, true, `${runId}: refused keyed, never a RESULT`);
    assert.match(refused.text, /gone from both destinations/, `${runId}: the keyed refusal message`);
    const st = withDb(server.dbPath, db => db.prepare('select checksum_ok, checksum_checked_at from backup_runs where id = ?').get(runId));
    assert.equal(st.checksum_ok, null, `${runId}: a refusal persists NO verify result`);
    assert.equal(st.checksum_checked_at, null, `${runId}: no timestamp write either`);
  }

  /* the happy tier is untouched: an instance-scope run still verifies
     through the same shared predicate (instanceTier 'operator'). */
  const digest = crypto.createHash('sha256').update('f17-own-payload').digest('hex');
  fs.writeFileSync(path.join(server.dataDir, 'backups', 'f17-own.tar.zst'), 'f17-own-payload');
  seedRun({ id: 'run_f17_own', scope: '{"kind":"instance"}', filename: 'f17-own.tar.zst', sha256: digest });
  const okRes = await callTool(opsKey, 'verify_backup_checksum', { runId: 'run_f17_own' });
  assert.equal(okRes.isError, false, `instance-scope verify stays open to the operator gate: ${okRes.text}`);
  assert.equal(okRes.data.ok, true);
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

/* --------------------- 128-02 Task 3: governance pair (hardened gate, D-128-1) ---------------------
   THE gate: isInstanceAdmin AND SUPER_ACCESS truthy at boot — deliberately
   STRICTER than REST's isInstanceAdmin-alone guard (server.js:9556-9558).
   This divergence is a DOCUMENTED FEATURE (128-CONTEXT D-128-1, OPS-02,
   SC-2): under SUPER_ACCESS=false an admin keeps workspace powers (keys are
   workspace-scoped by construction) while governance reads REFUSE even though
   REST would allow them. NEVER "fix" this to match REST. */

let adminKey;
let adminSid;
let archivedWsId; // second workspace, archived via SQL — shared by the shape + findings fixtures
const adminHandshake = async () => {
  if (!adminKey) {
    const owner = await login(server.base, 'owner@test.local', 'owner-password-1');
    const k = await owner.client.post('/api/keys', { label: 'admin', scope: 'read', workspaceId: wsId, days: 30 });
    assert.equal(k.status, 201);
    adminKey = k.data.key;
    adminSid = await handshake(adminKey);
  }
  return adminSid;
};

const seedMapping = m =>
  withDb(server.dbPath, db =>
    db
      .prepare(
        'insert into group_mappings (id, group_guid, workspace_id, role, kind, team_id, label, created_by, created_at, updated_at) values (?,?,?,?,?,?,?,?,?,?)',
      )
      .run(
        m.id,
        m.guid,
        m.ws,
        m.role ?? 'member',
        m.kind ?? 'workspace',
        m.team_id ?? null,
        m.label ?? null,
        userIdOf('owner@test.local').id,
        m.at ?? 1800000000000, // newer than the cap-truncation rows: Task-3 fixtures always land inside the first 200
        m.at ?? 1800000000000,
      ),
  );

const seedGroupMembership = (ws, guid, userId, role = 'member') =>
  withDb(server.dbPath, db =>
    db.prepare('insert into memberships (workspace_id, user_id, role, provenance) values (?,?,?,?)').run(ws, userId, role, `group:${guid}`),
  );

test('128-02 D-128-1: hardened gate — admin+flag OK, member/non-admin refused even with roles', async () => {
  await adminHandshake();
  /* Boot flag defaults true (SUPER_ACCESS sentinel unset → true). */
  const ok = await callTool(adminKey, 'list_group_mappings', {}, adminSid);
  assert.equal(ok.isError, false, `instance admin with SUPER_ACCESS must pass: ${ok.text}`);
  const findings = await callTool(adminKey, 'list_governance_findings', {}, adminSid);
  assert.equal(findings.isError, false, findings.text);

  /* Divergence pin (SC-2): REST's group-mappings GET allows isInstanceAdmin
     ALONE — here a caps-holder member is refused anyway, and so is the flag-less
     admin cell (proven in the kill-switch fixture below). NEVER weakened. */
  const opsGov = await callTool(opsKey, 'list_group_mappings', {}, sid);
  assert.equal(opsGov.isError, true, 'a backup_operator member must be refused on governance');
  assert.match(String(opsGov.text), /SUPER_ACCESS|instance admin/i);
  const plainGov = await callTool(plainKey, 'list_group_mappings', {}, await handshake(plainKey));
  assert.equal(plainGov.isError, true, 'non-admin refused on governance');
  const plainFind = await callTool(plainKey, 'list_governance_findings', {}, await handshake(plainKey));
  assert.equal(plainFind.isError, true, 'non-admin refused on findings');
});

test('128-02 D-128-3: row shape byte-mirrors the REST GET projection (dead/deadReason/null-if-dead, teamName, liveMembers)', async () => {
  await adminHandshake();
  /* A second workspace, then archived via SQL (REST archive semantics: w.archived = 1). */
  const created = await login(server.base, 'owner@test.local', 'owner-password-1').then(o =>
    o.client.post('/api/workspaces', { name: 'Archived WS', slug: 'archived-ws' }),
  );
  assert.equal(created.status, 201);
  archivedWsId = created.data.workspace?.id ?? created.data.id;
  assert.ok(archivedWsId, 'second workspace created');
  withDb(server.dbPath, db => db.prepare('update workspaces set archived = 1 where id = ?').run(archivedWsId));

  /* Doc patch: one live team on the boot workspace (docTeamNames resolves from data.teams). */
  withDb(server.dbPath, db => {
    const row = db.prepare('select doc from workspaces where id = ?').get(wsId);
    const doc = JSON.parse(row.doc);
    doc.data.teams = [...(doc.data.teams || []), { id: 'team_live', name: 'Live Team' }];
    db.prepare('update workspaces set doc = ? where id = ?').run(JSON.stringify(doc), wsId);
  });

  /* A dedicated member whose membership carries the group provenance —
     exact-equality live_members control (the boot fixture users' memberships
     already exist with invite provenance). */
  const gmUser = await signup(server.base, { name: 'Group Member', email: 'groupmember@test.local' });
  assert.equal(gmUser.status, 201);
  const gmUserId = userIdOf('groupmember@test.local').id;
  seedGroupMembership(wsId, 'guid_clean', gmUserId);
  seedMapping({ id: 'gm_clean', guid: 'guid_clean', ws: wsId, team_id: 'team_live' });
  seedMapping({ id: 'gm_dead', guid: 'guid_dead', ws: 'ws_nonexistent' });
  seedMapping({ id: 'gm_archived', guid: 'guid_archived', ws: archivedWsId });
  seedMapping({ id: 'gm_team_gone', guid: 'guid_gone', ws: wsId, team_id: 'team_gone' });

  const res = await callTool(adminKey, 'list_group_mappings', {}, adminSid);
  assert.equal(res.isError, false, res.text);
  const byId = Object.fromEntries(res.data.mappings.map(m => [m.id, m]));
  const clean = byId.gm_clean;
  assert.deepEqual(
    Object.keys(clean).sort(),
    [
      'createdAt',
      'dead',
      'deadReason',
      'groupGuid',
      'id',
      'kind',
      'label',
      'liveMembers',
      'role',
      'teamId',
      'teamMissing',
      'teamName',
      'updatedAt',
      'workspaceId',
      'workspaceName',
      'workspaceSlug',
    ].sort(),
    'camelCase field list mirrors REST exactly (server.js:9573-9607)',
  );
  assert.equal(clean.dead, false);
  assert.equal(clean.deadReason, null);
  assert.equal(clean.workspaceName, 'Acme');
  assert.equal(clean.teamName, 'Live Team', 'teamName resolved via the docTeamNames hand mirror');
  assert.equal(clean.teamMissing, false);
  assert.equal(clean.liveMembers, 1, 'exact-equality provenance count (team rows never enter it)');
  const dead = byId.gm_dead;
  assert.equal(dead.dead, true);
  assert.equal(dead.deadReason, 'workspace-deleted');
  assert.equal(dead.workspaceName, null, 'dead row: never a fake name');
  assert.equal(dead.workspaceSlug, null);
  assert.equal(dead.liveMembers, 0);
  const archived = byId.gm_archived;
  assert.equal(archived.dead, true);
  assert.equal(archived.deadReason, 'workspace-archived');
  assert.equal(archived.workspaceName, 'Archived WS', 'archived ws still exists (ws_exists=1) — REST keeps the name; only a DELETED ws nulls it');
  assert.equal(byId.gm_dead.workspaceName, null, 'deleted ws: never a fake name');
  const gone = byId.gm_team_gone;
  assert.equal(gone.teamMissing, true);
  assert.equal(gone.teamName, null);
});

test('128-02 D-128-3: cap 200 — truncation behavior pinned', async () => {
  await adminHandshake();
  for (let i = 0; i < 205; i++) seedMapping({ id: `gm_cap_${i}`, guid: `guid_cap_${i}`, ws: 'ws_nonexistent', at: 1700000000000 + i });
  const res = await callTool(adminKey, 'list_group_mappings', {}, adminSid);
  assert.equal(res.isError, false, res.text);
  assert.equal(res.data.count, 200, 'cap 200 (D-128-3)');
  assert.equal(res.data.mappings.length, 200);
});

test('128-02 D-128-2/T-128-05: findings = derived projection — evidence only, never the dump', async () => {
  await adminHandshake();
  seedMapping({ id: 'gm_operator', guid: 'guid_operator', ws: wsId, kind: 'operator', team_id: 'team_live' });
  seedMapping({ id: 'gm_arch_team', guid: 'guid_arch_team', ws: archivedWsId, team_id: 'team_live' });
  const res = await callTool(adminKey, 'list_governance_findings', {}, adminSid);
  assert.equal(res.isError, false, res.text);
  const f = res.data.findings;
  const has = (id, reason) => f.some(x => x.id === id && x.reason === reason);
  assert.ok(has('gm_dead', 'dangling'), 'dangling: workspace-deleted');
  assert.ok(has('gm_archived', 'dangling'), 'dangling: workspace-archived');
  assert.ok(has('gm_dead', 'orphaned') && has('gm_clean', 'orphaned') === false, 'orphaned = liveMembers 0; clean row orphan-free');
  assert.ok(has('gm_team_gone', 'team-missing'), 'team not in the live doc');
  assert.ok(has('gm_operator', 'operator-kind-with-team'), 'defensive operator-kind rule');
  assert.ok(
    has('gm_arch_team', 'archived-workspace-with-team') && has('gm_arch_team', 'dangling'),
    'archived+team row: both the inconsistency and the dangling finding',
  );

  /* The clean row produces NO finding at all. */
  assert.ok(!f.some(x => x.id === 'gm_clean'), 'clean row: zero findings');

  /* Evidence-only shape: no full-dump fields (workspaceName, role, label...). */
  const ALLOWED = new Set(['id', 'groupGuid', 'workspaceId', 'kind', 'teamId', 'reason', 'deadReason', 'liveMembers', 'teamMissing']);
  for (const finding of f) {
    for (const key of Object.keys(finding)) assert.ok(ALLOWED.has(key), `unexpected finding key "${key}" — findings must NOT duplicate the dump`);
  }
  const dangling = f.find(x => x.id === 'gm_dead' && x.reason === 'dangling');
  assert.equal(dangling.deadReason, 'workspace-deleted', 'specific evidence field present');
  const orphaned = f.find(x => x.id === 'gm_dead' && x.reason === 'orphaned');
  assert.equal(orphaned.liveMembers, 0);
});

test('128-02 SC-5: audit rows for BOTH governance tools — success and refusal, target = queried resource', async () => {
  await adminHandshake();
  const adminId = userIdOf('owner@test.local').id;
  const plainId = userIdOf('plain@test.local').id;
  await callTool(adminKey, 'list_group_mappings', {}, adminSid);
  await callTool(plainKey, 'list_governance_findings', {}, await handshake(plainKey));
  const rows = withDb(server.dbPath, db =>
    db
      .prepare(
        "select action, actor_id, target_name from audit_log where action in ('mcp.list_group_mappings','mcp.list_group_mappings.error','mcp.list_governance_findings','mcp.list_governance_findings.error')",
      )
      .all(),
  );
  const gmOk = rows.filter(r => r.action === 'mcp.list_group_mappings');
  const gmErr = rows.filter(r => r.action === 'mcp.list_group_mappings.error');
  const gfOk = rows.filter(r => r.action === 'mcp.list_governance_findings');
  const gfErr = rows.filter(r => r.action === 'mcp.list_governance_findings.error');
  assert.ok(gmOk.length >= 1 && gmOk.some(r => r.actor_id === adminId), 'mappings success audited, actor = key owner');
  assert.ok(gmErr.length >= 1, 'mappings refusal audited');
  assert.ok(gfOk.length >= 1 && gfOk.some(r => r.actor_id === adminId), 'findings success audited');
  assert.ok(gfErr.length >= 1 && gfErr.some(r => r.actor_id === plainId), 'findings refusal audited');
  for (const r of [...gmOk, ...gmErr]) assert.equal(r.target_name, 'mcp:list_group_mappings:all', 'list tool target = the queried resource (all)');
  for (const r of [...gfOk, ...gfErr]) assert.equal(r.target_name, 'mcp:list_governance_findings:all');
});

/* --------------------- 128-02 Task 4: full fixture matrix (SC-2/SC-4, D-128-4) --------------------- */

test('128-02 matrix, SUPER_ACCESS=true: admin passes all 5, backup-role member passes backup trio only, plain refused everywhere', async () => {
  await adminHandshake();
  const tools5 = [
    ['get_backup_status', {}],
    ['list_backup_runs', {}],
    ['verify_backup_checksum', { runId: 'run_verify' }],
    ['list_group_mappings', {}],
    ['list_governance_findings', {}],
  ];
  for (const [name, args] of tools5) {
    const r = await callTool(adminKey, name, args, adminSid);
    assert.equal(r.isError, false, `admin × flag=true × ${name} must pass: ${r.text}`);
  }
  for (const [name, args] of tools5) {
    const r = await callTool(opsKey, name, args, sid);
    if (name.startsWith('list_group') || name.startsWith('list_governance')) {
      assert.equal(r.isError, true, `backup_operator member × ${name} must be REFUSED (governance gate needs admin AND flag)`);
    } else {
      assert.equal(r.isError, false, `backup_operator member × ${name} must pass: ${r.text}`);
    }
  }
  const plainSid = await handshake(plainKey);
  for (const [name, args] of tools5) {
    const r = await callTool(plainKey, name, args, plainSid);
    assert.equal(r.isError, true, `caps-less member × ${name} must be refused`);
  }
});

test('128-02 kill-switch, SUPER_ACCESS=false boot: governance refused for EVERYONE, backup tools unaffected (flag gates governance ONLY)', async () => {
  const tempDir3 = fs.mkdtempSync(path.join(os.tmpdir(), 'projects-mcp-ops-kill-'));
  const s2 = await startServer({ dataDir: tempDir3, env: { SUPER_ACCESS: 'false' } });
  try {
    /* Boot admin under flag=false — REST would allow this admin's governance reads (server.js:9554 isInstanceAdmin alone); MCP must REFUSE (D-128-1 divergence pinned, SC-2 core). */
    const admin2 = await login(s2.base, 'owner@test.local', 'owner-password-1');
    const wss2 = (await admin2.client.get('/api/workspaces')).data.workspaces;
    const ws2 = wss2[0].id;
    const ak = (await admin2.client.post('/api/keys', { label: 'a', scope: 'read', workspaceId: ws2, days: 30 })).data.key;
    const asid = await handshake(ak, s2.base);
    const govAdmin = await callTool(ak, 'list_group_mappings', {}, asid, s2.base);
    assert.equal(govAdmin.isError, true, 'admin × flag=false × governance MUST be refused — the SC-2 core cell');
    const gfAdmin = await callTool(ak, 'list_governance_findings', {}, asid, s2.base);
    assert.equal(gfAdmin.isError, true, 'findings refused under flag=false too');
    const bkAdmin = await callTool(ak, 'get_backup_status', {}, asid, s2.base);
    assert.equal(bkAdmin.isError, false, 'kill-switch gates governance ONLY — backup tools unaffected for admin');

    /* Member with backup_operator under flag=false: backup OK, governance refused. */
    const s = await signup(s2.base, { name: 'Ops2', email: 'ops2@test.local' });
    assert.equal(s.status, 201);
    const u2 = withDb(s2.dbPath, db => db.prepare('select id from users where email = ?').get('ops2@test.local'));
    withDb(s2.dbPath, db => db.prepare('insert into memberships (workspace_id, user_id, role) values (?,?,?)').run(ws2, u2.id, 'member'));
    withDb(s2.dbPath, db =>
      db
        .prepare('insert into instance_roles (id, user_id, role, granted_by, granted_at) values (?,?,?,?,?)')
        .run(crypto.randomUUID(), u2.id, 'backup_operator', admin2.data?.id ?? u2.id, Date.now()),
    );
    const mk = (await s.client.post('/api/keys', { label: 'm', scope: 'read', workspaceId: ws2, days: 30 })).data.key;
    const msid = await handshake(mk, s2.base);
    const bkMember = await callTool(mk, 'list_backup_runs', {}, msid, s2.base);
    assert.equal(bkMember.isError, false, 'backup history unaffected by the kill-switch');
    const govMember = await callTool(mk, 'list_group_mappings', {}, msid, s2.base);
    assert.equal(govMember.isError, true, 'member governance refused under flag=false');
  } finally {
    await s2.stop();
    fs.rmSync(tempDir3, { recursive: true, force: true });
  }
});

test('128-02 boot-refuse: an invalid SUPER_ACCESS token kills the server before ready (server.js:293-297 parity)', async () => {
  await assert.rejects(
    () => startServer({ env: { SUPER_ACCESS: 'yes' } }), // any token outside {true,false} → null sentinel → boot refuse
    /server did not start/,
    'invalid SUPER_ACCESS token must boot-refuse before listen',
  );
});

test('128-02 caps orthogonal to key scope (D-128-4): a WRITE-scope key reaches ops reads via the USER instance roles', async () => {
  const wk = (await ops.client.post('/api/keys', { label: 'ops-write', scope: 'write', workspaceId: wsId, days: 30 })).data.key;
  const wsid = await handshake(wk);
  const backup = await callTool(wk, 'list_backup_runs', {}, wsid);
  assert.equal(backup.isError, false, `write-scope key reaches the backup read via the user's instance_roles: ${backup.text}`);
  const status = await callTool(wk, 'get_backup_status', {}, wsid);
  assert.equal(status.isError, false, 'write-scope status read OK');
  /* And the mirrored refusal: a WRITE-scope key without roles is still refused. */
  const pwk = (await plain.client.post('/api/keys', { label: 'plain-write', scope: 'write', workspaceId: wsId, days: 30 })).data.key;
  const refused = await callTool(pwk, 'get_backup_status', {}, await handshake(pwk));
  assert.equal(refused.isError, true, 'scope never grants caps — the credential is a bearer for the USER roles');
});

test('128-02 SC-5 per-tool: all 5 ops tools have BOTH a success and a refusal audit row, actor = key owner', async () => {
  const adminId = userIdOf('owner@test.local').id;
  const plainId = userIdOf('plain@test.local').id;
  const rows = withDb(server.dbPath, db =>
    db
      .prepare(
        "select action, actor_id from audit_log where action like 'mcp.%' and (action like 'mcp.get_backup_status%' or action like 'mcp.list_backup_runs%' or action like 'mcp.verify_backup_checksum%' or action like 'mcp.list_group_mappings%' or action like 'mcp.list_governance_findings%')",
      )
      .all(),
  );
  for (const name of ['get_backup_status', 'list_backup_runs', 'verify_backup_checksum', 'list_group_mappings', 'list_governance_findings']) {
    const ok = rows.filter(r => r.action === `mcp.${name}`);
    const err = rows.filter(r => r.action === `mcp.${name}.error`);
    assert.ok(ok.length >= 1, `success audit row for ${name}`);
    assert.ok(err.length >= 1, `refusal audit row for ${name} (SC-5 — reads AND refusals)`);
    assert.ok(ok.some(r => r.actor_id === adminId) || ok.some(r => r.actor_id === userIdOf('ops@test.local').id), `${name} success actor = key owner`);
    assert.ok(
      err.some(r => r.actor_id === plainId),
      `${name} refusal actor = key owner`,
    );
  }
});

/* --------------------- 129-02: ops events over the stream --------------------- */
/* D-129-6/D-129-4: backup run state transitions emit backup-state-changed
   through the createMcp emit export (server.js writeBackupRunRow → MCP.emit).
   ws-scoped events carry the workspace uri; instance-scoped events (all-scope
   tasks, manual archives — workspaceId null) reach a caps holder REGARDLESS
   of ws binding and gate on ctx.caps at delivery only. Streaming helpers are
   deliberately duplicated from test/mcp.test.mjs (D-128-4, keep in lock-step). */
const openStream = async (key, session, base = server.base) =>
  fetch(`${base}/mcp`, {
    method: 'GET',
    headers: {
      accept: 'text/event-stream',
      ...(key ? { authorization: `Bearer ${key}` } : {}),
      ...(session ? { 'mcp-session-id': session } : {}),
    },
  });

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
     SAME stream — including the timed-out path (D-128-4 lock-step copy). */
  try {
    reader.releaseLock();
  } catch {
    /* stream already cancelled — lock release is best-effort */
  }
  return frames;
};

const readClose = async res => {
  const reader = res.body.getReader();
  const { done } = await reader.read();
  return { done };
};
void readClose;

/* The boot admin — used for the caps-cut trigger AFTER the revocation (the
   REST gate would rightly refuse the now-caps-less ops user; the EMIT fires
   on any transition, whoever triggered it). */
const adminClient = async () => (await login(server.base, 'owner@test.local', 'owner-password-1')).client;

/* A REAL backup run through the boot-installed writeBackupRunRow seam: POST
   /api/backup/runs (ops holds BACKUP_MANAGE), poll /api/backup/runs/current
   until terminal. The run's terminal transition is the emit. */
const runBackup = async (scope, client = ops.client) => {
  const post = await client.post('/api/backup/runs', { scope });
  assert.equal(post.status, 200, `run trigger: ${JSON.stringify(post.data)}`);
  const deadline = Date.now() + 60000;
  for (;;) {
    const poll = await client.get('/api/backup/runs/current');
    assert.equal(poll.status, 200, `poll failed: ${JSON.stringify(poll.data)}`);
    if (poll.data.stage === 'done') return post.data.runId;
    if (poll.data.stage === 'failed') throw new Error(`run failed: ${JSON.stringify(poll.data)}`);
    if (Date.now() > deadline) throw new Error(`run poll timeout: ${JSON.stringify(poll.data)}`);
    await new Promise(r => setTimeout(r, 100));
  }
};

const assertHollowFrame = frame => {
  assert.equal(frame.method, 'notifications/resources/updated');
  assert.equal(frame.id, undefined, 'a notification NEVER carries an id');
  const extra = Object.keys(frame.params).filter(k => !['uri', 'kind', 'ts'].includes(k));
  assert.deepEqual(extra, [], `forbidden param keys: ${extra.join(', ')}`);
  assert.equal(frame.params.kind, 'backup-state-changed');
  const text = JSON.stringify(frame);
  for (const re of FORBIDDEN_SHAPES) {
    assert.doesNotMatch(text, re, `forbidden shape ${re} leaked into the stream payload`);
  }
};

test('129-02: a workspace-scoped backup transition emits backup-state-changed on a BACKUP_MANAGE session stream (D-129-6 ws-scoped, SC-3)', async () => {
  const session = await handshake(opsKey);
  await rpc(opsKey, 'resources/subscribe', { uri: `projects-studio://workspace/${wsId}` }, session);
  const stream = await openStream(opsKey, session);
  assert.equal(stream.status, 200);
  await runBackup({ kind: 'workspace', id: wsId });
  const frames = await readFrames(stream, 1);
  assert.equal(frames.length, 1);
  assertHollowFrame(frames[0]);
  assert.equal(frames[0].params.uri, `projects-studio://workspace/${wsId}`);
  assert.ok(typeof frames[0].params.ts === 'number');
  await stream.body.cancel();
});

test('129-02: an instance-scoped backup transition reaches a caps holder regardless of ws binding — uri null, caps gate only (D-129-6 recorded rule)', async () => {
  const session = await handshake(opsKey);
  await rpc(opsKey, 'resources/subscribe', { uri: `projects-studio://workspace/${wsId}` }, session);
  const stream = await openStream(opsKey, session);
  await runBackup({ kind: 'instance' });
  const frames = await readFrames(stream, 1);
  assert.equal(frames.length, 1);
  assertHollowFrame(frames[0]);
  assert.equal(frames[0].params.uri, null, 'instance-scoped events carry a null workspace uri');
  await stream.body.cancel();
});

test('129-02: caps-cut — revoking backup_operator stops the ops frames at delivery, the 128 revocation semantics extended to the stream (D-129-5)', async () => {
  const session = await handshake(opsKey);
  await rpc(opsKey, 'resources/subscribe', { uri: `projects-studio://workspace/${wsId}` }, session);
  const stream = await openStream(opsKey, session);
  /* Pipe-proof: one ws-scoped run delivers BEFORE the revocation. */
  await runBackup({ kind: 'workspace', id: wsId });
  const pre = await readFrames(stream, 1);
  assert.equal(pre.length, 1);
  /* Revoke the instance role mid-stream (same mechanism the 128 fixture uses). */
  withDb(server.dbPath, db => db.prepare("delete from instance_roles where role = 'backup_operator'").run());
  /* The trigger needs REST BACKUP_MANAGE — the admin fires the transition;
     the DELIVERY gate is the ops session's fresh caps. */
  await runBackup({ kind: 'workspace', id: wsId }, await adminClient());
  const after = await readFrames(stream, 1, 1500);
  assert.deepEqual(after, [], 'no ops frame after the caps revocation — ctx.caps gated at delivery');
  await stream.body.cancel();
  /* Re-grant so the rest of the suite's assumptions about ops hold. */
  withDb(server.dbPath, db =>
    db
      .prepare('insert into instance_roles (id, user_id, role, granted_by, granted_at) values (?,?,?,?,?)')
      .run(crypto.randomUUID(), userIdOf('ops@test.local').id, 'backup_operator', userIdOf('owner@test.local').id, Date.now()),
  );
});

/* =====================================================================
   Phase 144 (144-01) — the time-tracking MCP tools, RPC contracts over
   the SAME real-server harness. Fixtures above: four members with
   EXPLICIT member ids (admin/member/peer/viewer), two visible + one
   private + one archived project, a task with root and NESTED subtask
   entries from several authors, an archived task, and in/out-of-range
   entries. Arithmetic oracles are the SHARED modules themselves
   (D-144-5/D-144-8): tests never re-derive rollups — they run
   selectProjectTimeRows/rollupTimeRows/subtaskEffectiveMinutes over the
   very same stored fixture and compare wire output to that result.
   ===================================================================== */

/* The stored doc as the tools see it (fresh read — loadDoc has no cache). */
const storedDoc144 = () => withDb(server144.dbPath, db => JSON.parse(db.prepare('select doc from workspaces where id = ?').get(tm144.wsId).doc));

/* 144 helpers: same shapes as the 128 ones, pinned to the dedicated server. */
const call144 = async (key, name, args = {}, session) => callTool(key, name, args, session, server144.base);
const hand144 = key => handshake(key, server144.base);
const auditRows144 = (predicate, wsId) =>
  withDb(server144.dbPath, db => db.prepare(`select action, target_name from audit_log where ${predicate} and workspace_id = ?`).all(wsId));
const revision144 = () => withDb(server144.dbPath, db => db.prepare('select revision from workspaces where id = ?').get(tm144.wsId).revision);

/* Direct shared oracle: roll up EVERY visible project of `mid` (the same
   visibleProjects term — non-archived + canRead mirror), combine member
   buckets and totals ONLY (no entry arithmetic in this file). */
const oracleReport144 = (mid, range = { from: null, to: null }) => {
  const doc = storedDoc144();
  const who = tm144.def.find(w => w.mid === mid);
  const adminish = who.role === 'admin';
  const visible = doc.data.projects.filter(p => !p.archived && (adminish || p.private !== true || p.members.includes(mid)));
  const parsed = parseTimeRange(range);
  const names = new Map(tm144.def.map(w => [w.mid, w.name]));
  let total = 0;
  const byProject = [];
  const memberBucket = new Map();
  for (const p of visible) {
    const rows = selectProjectTimeRows(doc.data, p.id, parsed);
    const roll = rollupTimeRows(rows);
    total += roll.total;
    byProject.push({ projectId: p.id, key: p.key, name: p.name, minutes: roll.total });
    for (const b of roll.byMember) memberBucket.set(b.key, (memberBucket.get(b.key) || 0) + b.minutes);
  }
  const byMember = [...memberBucket.entries()]
    .map(([memberId, minutes]) => ({ memberId, name: names.get(memberId) || null, minutes }))
    .sort((a, b) => b.minutes - a.minutes || (a.memberId < b.memberId ? -1 : a.memberId > b.memberId ? 1 : 0));
  byProject.sort((x, y) => (x.projectId < y.projectId ? -1 : x.projectId > y.projectId ? 1 : 0));
  return { range: { from: parsed.from, to: parsed.to }, totalMinutes: total, byProject, byMember };
};

test('144-01: task_time — member sees own rows with attribution, full subtree total, nested subtask map', async () => {
  const key = await tm144.key('tm_member', 'read');
  const session = await hand144(key);
  const ok = await call144(key, 'task_time', { task: 't_time' }, session);
  assert.equal(ok.isError, false, `member task_time must pass: ${ok.text}`);
  const doc = storedDoc144();
  const task = doc.data.tasks.find(t => t.id === 't_time');
  /* Shared-oracle parity: the wire total IS the subtree arithmetic. */
  assert.equal(ok.data.total, effectiveMinutes(task), 'total must equal the shared effectiveMinutes');
  /* Own rows only (member_id space): te_m1 + te_m2 — canonical fields,
     subtaskId coordinate, resolved self name, null for unresolvable. */
  const rowIds = ok.data.entries.map(e => e.id).sort();
  assert.deepEqual(rowIds, ['te_m1', 'te_m2'], 'a member sees ONLY their own entries');
  const m1 = ok.data.entries.find(e => e.id === 'te_m1');
  assert.deepEqual(m1, { id: 'te_m1', memberId: 'tm_member', minutes: 90, date: '2026-12-02', note: '', subtaskId: null, memberName: 'Time Member' });
  const m2 = ok.data.entries.find(e => e.id === 'te_m2');
  assert.equal(m2.subtaskId, 's_leaf');
  assert.equal(m2.memberName, 'Time Member');
  /* The nested subtask total matches the SHARED helper (moved this plan). */
  const leaf = task.subtasks.find(s => s.id === 's_leaf');
  const wireLeaf = ok.data.subtasks.find(s => s.id === 's_leaf');
  assert.equal(wireLeaf.total, subtaskEffectiveMinutes(task, leaf), 'nested subtask total must equal the shared subtaskEffectiveMinutes');
  assert.deepEqual(
    ok.data.subtasks.map(s => ({ id: s.id, title: s.title })),
    task.subtasks.map(s => ({ id: s.id, title: s.title })),
    'flat subtask map {id,title,total}',
  );
  /* Task totals do NOT depend on entry visibility — 860 with only 2 rows shown. */
  assert.equal(ok.data.total, 860);
  /* Audit: success action landed. */
  const rows = auditRows144("action = 'mcp.task_time'", tm144.wsId);
  assert.ok(rows.length >= 1, 'successful task_time audited');
  assert.equal(rows[0].target_name, 'mcp:task_time', 'default audit target mcp:<name>');
});

test('144-01: task_time — workspace admin sees ALL permitted rows with resolved names', async () => {
  const key = await tm144.key('tm_admin', 'read');
  const session = await hand144(key);
  const ok = await call144(key, 'task_time', { task: 'TIME-101' }, session); // case as stored
  assert.equal(ok.isError, false, `admin task_time by stored key must pass: ${ok.text}`);
  const ids = ok.data.entries.map(e => e.id).sort();
  assert.deepEqual(ids, ['te_a1', 'te_a2', 'te_m1', 'te_m2', 'te_old', 'te_p1', 'te_v1'], 'admin sees every row of the visible task');
  const v1 = ok.data.entries.find(e => e.id === 'te_v1');
  assert.equal(v1.memberName, 'Time Viewer', 'names resolved via the roster');
  const old = ok.data.entries.find(e => e.id === 'te_old');
  assert.equal(old.minutes, 500, 'out-of-range history still listed (task_time is all-time)');
});

test('144-01: task_time — viewer gets totals with ZERO rows even when attributed a historical entry', async () => {
  const key = await tm144.key('tm_viewer', 'read');
  const session = await hand144(key);
  const ok = await call144(key, 'task_time', { task: 't_time' }, session);
  assert.equal(ok.isError, false, `viewer task_time must pass: ${ok.text}`);
  assert.equal(ok.data.total, 860, 'totals not gated by entry visibility');
  assert.deepEqual(ok.data.entries, [], 'viewer gets NO entry details, even their own historical row');
  assert.equal(Array.isArray(ok.data.subtasks), true);
});

test('144-01: task_time — missing/unknown/hidden/archived task refs fail cleanly and audit with the error suffix', async () => {
  const key = await tm144.key('tm_peer', 'read');
  const session = await hand144(key);

  const missing = await call144(key, 'task_time', {}, session);
  assert.equal(missing.isError, true);
  assert.match(String(missing.text), /Missing required argument "task"/);
  /* Schema refusals stay the clean -32602 envelope and NEVER audit (existing
     dispatch convention) — count the log before/after to pin that. */
  const beforeMissing = auditRows144("action = 'mcp.task_time.error'", tm144.wsId).length;

  const unknown = await call144(key, 'task_time', { task: 't_nope' }, session);
  assert.equal(unknown.isError, true);
  assert.match(String(unknown.text), /Task not found/);

  const hidden = await call144(key, 'task_time', { task: 't_hidden' }, session); // private project, peer NOT on it
  assert.equal(hidden.isError, true);
  assert.match(String(hidden.text), /Task not found/);

  const archived = await call144(key, 'task_time', { task: 't_arch_task' }, session);
  assert.equal(archived.isError, true);
  assert.match(String(archived.text), /Task not found/);

  const rows = auditRows144("action = 'mcp.task_time.error'", tm144.wsId);
  assert.equal(rows.length, beforeMissing + 3, 'the THREE runtime refusals audit with the error suffix — schema refusals never audit');
  assert.equal(rows[0].target_name, 'mcp:task_time', 'refusals keep the same default target');
});

test('144-01: workspace_time_report — all-time default set matches the shared selector/rollup oracle', async () => {
  const key = await tm144.key('tm_member', 'read');
  const session = await hand144(key);
  const ok = await call144(key, 'workspace_time_report', {}, session);
  assert.equal(ok.isError, false, `member report must pass: ${ok.text}`);
  const expect = oracleReport144('tm_member');
  assert.deepEqual(ok.data, expect, 'wire output must equal the shared-module oracle over the same stored doc');
  assert.equal(ok.data.totalMinutes, 945, 'member-visible total: 860 (p_vis) + 65 (p_vis2) + 20 (p_priv)');
  const names = new Map(tm144.def.map(w => [w.mid, w.name]));
  for (const b of ok.data.byMember) assert.equal(b.name, names.get(b.memberId) ?? null, 'roster names attached, null unresolved');
  /* No notes, no emails, no task rows in the report. */
  const flat = JSON.stringify(ok.data);
  assert.doesNotMatch(flat, /admin root|leaf note|@test\.local/, 'report must not leak notes or emails');
});

test('144-01: workspace_time_report — inclusive bounds match the oracle; key filter; empty range', async () => {
  const key = await tm144.key('tm_admin', 'read');
  const session = await hand144(key);

  const ranged = await call144(key, 'workspace_time_report', { from: '2026-12-01', to: '2026-12-02' }, session);
  assert.equal(ranged.isError, false);
  assert.deepEqual(ranged.data, oracleReport144('tm_admin', { from: '2026-12-01', to: '2026-12-02' }), 'open/inclusive bounds via the shared parser');
  assert.deepEqual(ranged.data.range, { from: '2026-12-01', to: '2026-12-02' });

  const open = await call144(key, 'workspace_time_report', { from: '2026-11-01' }, session);
  assert.equal(open.isError, false);
  assert.equal(open.data.range.from, '2026-11-01');
  assert.equal(open.data.range.to, null, 'open bound stays null');

  const keyed = await call144(key, 'workspace_time_report', { project: 'TIME2' }, session);
  assert.equal(keyed.isError, false, 'explicit project accepts the case-insensitive human key');
  assert.equal(keyed.data.byProject.length, 1);
  assert.equal(keyed.data.byProject[0].projectId, 'p_vis2');
  assert.equal(keyed.data.totalMinutes, 65);

  const empty = await call144(key, 'workspace_time_report', { from: '2030-01-01' }, session);
  assert.equal(empty.isError, false);
  assert.equal(empty.data.totalMinutes, 0, 'empty selection reports a raw zero');
});

test('144-01: workspace_time_report — bad/inverted bounds refuse keyed; hidden/archived/unknown projects not found', async () => {
  const key = await tm144.key('tm_member', 'read');
  const session = await hand144(key);

  const bad = await call144(key, 'workspace_time_report', { from: 'not-a-date' }, session);
  assert.equal(bad.isError, true);
  assert.match(String(bad.text), /real date/i, 'malformed bound opts into the shared keyed text');

  const inverted = await call144(key, 'workspace_time_report', { from: '2026-12-05', to: '2026-12-01' }, session);
  assert.equal(inverted.isError, true);
  assert.match(String(inverted.text), /timeRangeInvalid/i, 'inverted bounds surface the frozen code');

  const hiddenProj = await call144(key, 'workspace_time_report', { project: 'p_arch' }, session);
  assert.equal(hiddenProj.isError, true);
  assert.match(String(hiddenProj.text), /Project not found/, 'archived project cannot be selected');

  const peerKey = await tm144.key('tm_peer', 'read');
  const peerSid = await hand144(peerKey);
  const privProj = await call144(peerKey, 'workspace_time_report', { project: 'TPRIV' }, peerSid);
  assert.equal(privProj.isError, true);
  assert.match(String(privProj.text), /Project not found/, 'a private project the caller is not on cannot be selected');

  const unknownProj = await call144(key, 'workspace_time_report', { project: 'p_nope' }, session);
  assert.equal(unknownProj.isError, true);
  assert.match(String(unknownProj.text), /Project not found/);

  /* ...but the admin CAN select the archived... no — visibility mirror: archived stays refused for everyone. */
  const adminKey = await tm144.key('tm_admin', 'read');
  const adminArchived = await call144(adminKey, 'workspace_time_report', { project: 'TARCH' }, await hand144(adminKey));
  assert.equal(adminArchived.isError, true);

  const rows = auditRows144("action = 'mcp.workspace_time_report.error'", tm144.wsId);
  assert.ok(rows.length >= 4);
  assert.equal(rows[0].target_name, 'mcp:workspace_time_report');
});

test('144-01: report totals are composition of shared rollups — the grand oracle across all selected rows', async () => {
  const key = await tm144.key('tm_admin', 'read');
  const session = await hand144(key);
  const ok = await call144(key, 'workspace_time_report', {}, session);
  assert.equal(ok.isError, false);
  /* Direct shared grand-rollup: one selector pass per visible project,
     summed by composition of returned totals only. */
  const doc = storedDoc144();
  let grand = 0;
  for (const p of doc.data.projects.filter(p => !p.archived)) {
    grand += rollupTimeRows(selectProjectTimeRows(doc.data, p.id, parseTimeRange({}))).total;
  }
  assert.equal(ok.data.totalMinutes, grand, 'admin report equals the shared grand rollup across all visible projects');
});

/* =====================================================================
   Phase 144 — log_time (D-144-2/D-144-3): the ONE mutation. Successes
   append exactly one canonical row through writeDoc's edit callback and
   the policy's append-only diff; every refusal leaves the document and
   its revision untouched. Actor identity is ctx.membership.member_id
   (whoami exposes the user, never a member id).
   ===================================================================== */

test('144-01: log_time — member write key appends one canonical row on a nested subtask addressed by task key', async () => {
  const key = await tm144.key('tm_member', 'write');
  const session = await hand144(key);
  const docBefore = storedDoc144();
  const taskBefore = docBefore.data.tasks.find(t => t.id === 't_time');
  const leafBefore = taskBefore.subtasks.find(s => s.id === 's_leaf');
  const revBefore = revision144();
  const ftsBefore = withDb(server144.dbPath, db => db.prepare("select * from task_fts where ws_id = ? and task_id = 't_time'").all(tm144.wsId));
  const searchBefore = await call144(key, 'search_tasks', { query: 'Time root task' }, session);

  const ok = await call144(key, 'log_time', { task: 'TIME-101', subtask: 's_leaf', minutes: 25, note: 'from the agent' }, session);
  assert.equal(ok.isError, false, `log_time must succeed: ${ok.text}`);
  const entry = ok.data.entry;
  assert.equal(ok.data.projectId, 'p_vis');
  /* Canonical metadata/actor: membership identity (member_id space), one stamp. */
  assert.equal(entry.memberId, 'tm_member');
  assert.equal(entry.created, entry.updated, 'exactly one server stamp');
  assert.equal(entry.note, 'from the agent');
  assert.equal(entry.minutes, 25);
  assert.equal(typeof entry.id, 'string');
  /* Default date: the STORED member tz (unset here) — verified against the
     server-stamped instant through the shared helper (no controlled clock). */
  assert.equal(entry.date, timeToday(null, entry.created), 'default actor-today reads the stored member tz');

  /* Exactly one new row; every stored row byte-identical, original order. */
  const docAfter = storedDoc144();
  const leafAfter = docAfter.data.tasks.find(t => t.id === 't_time').subtasks.find(s => s.id === 's_leaf');
  assert.equal(leafAfter.timeEntries.length, leafBefore.timeEntries.length + 1);
  assert.deepEqual(leafAfter.timeEntries.slice(0, leafBefore.timeEntries.length), leafBefore.timeEntries);
  assert.deepEqual(leafAfter.timeEntries.at(-1), entry);

  /* Shared subtree total. */
  assert.equal(ok.data.taskTotal, effectiveMinutes(docAfter.data.tasks.find(t => t.id === 't_time')));
  assert.equal(ok.data.taskTotal, 885); // 860 + 25

  /* One revision bump; the root node untouched. */
  assert.equal(revision144(), revBefore + 1);
  assert.deepEqual(docAfter.data.tasks.find(t => t.id === 't_time').timeEntries, taskBefore.timeEntries);

  /* FTS projection/searchability unchanged by a time-only edit. */
  const ftsAfter = withDb(server144.dbPath, db => db.prepare("select * from task_fts where ws_id = ? and task_id = 't_time'").all(tm144.wsId));
  assert.deepEqual(ftsAfter, ftsBefore);
  const searchAfter = await call144(key, 'search_tasks', { query: 'Time root task' }, session);
  assert.deepEqual(searchAfter.data, searchBefore.data);
  assert.doesNotMatch(JSON.stringify(searchAfter.data), /from the agent/, 'time notes are never searchable');

  /* Activity shape (D-13): one row, server identity, timeSet extra. */
  const act = docAfter.data.activity[0];
  assert.equal(act.verb, 'loggedTimeOn');
  assert.equal(act.by, 'tm_member');
  assert.equal(act.task, 't_time');
  assert.deepEqual(act.extra, { kind: 'timeSet', minutes: 25 });

  /* Audit success action + default target. */
  const rows = auditRows144("action = 'mcp.log_time'", tm144.wsId);
  assert.ok(rows.length >= 1, 'successful log_time audited');
  assert.equal(rows[0].target_name, 'mcp:log_time');
});

test('144-01: log_time — admin on the root node: stored non-default tz drives actor-today; explicit date and empty note kept', async () => {
  const key = await tm144.key('tm_admin', 'write'); // stored member row carries tz 'Pacific/Auckland'
  const session = await hand144(key);
  const defaulted = await call144(key, 'log_time', { task: 't_time', minutes: 15 }, session);
  assert.equal(defaulted.isError, false, `admin default-date append must succeed: ${defaulted.text}`);
  assert.equal(defaulted.data.entry.date, timeToday('Pacific/Auckland', defaulted.data.entry.created), 'a non-default stored tz is honored');

  const explicit = await call144(key, 'log_time', { task: 't_time', minutes: 60, date: '2026-11-30', note: '' }, session);
  assert.equal(explicit.isError, false, `explicit date + empty note must succeed: ${explicit.text}`);
  assert.equal(explicit.data.entry.date, '2026-11-30', 'an explicit past date is kept verbatim');
  assert.equal(explicit.data.entry.note, '', 'explicit empty note accepted like the policy does');
  assert.equal(explicit.data.entry.memberId, 'tm_admin');
});

test('144-01: log_time — refusal matrix: doc and revision untouched, frozen codes, no-actor identity refused', async () => {
  const docBefore = storedDoc144();
  const revBefore = revision144();

  /* read-only scope → the canWrite scope refusal */
  const readKey = await tm144.key('tm_member', 'read');
  const readOnly = await call144(readKey, 'log_time', { task: 't_time', minutes: 30 }, await hand144(readKey));
  assert.equal(readOnly.isError, true);
  assert.match(String(readOnly.text), /read-only/);

  /* viewer with a write key → the frozen forbidden refusal BEFORE writeDoc */
  const viewerKey = await tm144.key('tm_viewer', 'write');
  const viewerOut = await call144(viewerKey, 'log_time', { task: 't_time', minutes: 30 }, await hand144(viewerKey));
  assert.equal(viewerOut.isError, true);
  assert.match(String(viewerOut.text), /timeEntryForbidden/);

  /* membership without member_id → identity is never fabricated */
  const noActorKey = await tm144.key('tm_noactor', 'write');
  const noActor = await call144(noActorKey, 'log_time', { task: 't_time', minutes: 30 }, await hand144(noActorKey));
  assert.equal(noActor.isError, true);
  assert.match(String(noActor.text), /timeEntryForbidden/);

  /* task refs: unknown / hidden / archived */
  const peerKey = await tm144.key('tm_peer', 'write');
  const peerSid = await hand144(peerKey);
  for (const ref of ['t_nope', 't_hidden', 't_arch_task']) {
    const out = await call144(peerKey, 'log_time', { task: ref, minutes: 30 }, peerSid);
    assert.equal(out.isError, true, `${ref} refused`);
    assert.match(String(out.text), /Task not found/);
  }

  /* subtask refs: unmatched id, cross-task id — no fuzzy match, no global lookup */
  const memberKey = await tm144.key('tm_member', 'write');
  const memberSid = await hand144(memberKey);
  const noSub = await call144(memberKey, 'log_time', { task: 't_time', subtask: 's_nope', minutes: 30 }, memberSid);
  assert.equal(noSub.isError, true);
  assert.match(String(noSub.text), /Subtask not found/);
  const crossTask = await call144(memberKey, 'log_time', { task: 't_two', subtask: 's_mid', minutes: 30 }, memberSid);
  assert.equal(crossTask.isError, true, 'a subtask id from ANOTHER task never resolves');
  assert.match(String(crossTask.text), /Subtask not found/);

  /* insufficient project content permission: visible public project the
     member cannot write (access list = admin only, no team link) */
  const permDenied = await call144(memberKey, 'log_time', { task: 't_open', minutes: 30 }, memberSid);
  assert.equal(permDenied.isError, true);
  assert.match(String(permDenied.text), /timeEntryForbidden/);

  /* bounds and types: no coercion — booleans, strings, fractions, out-of-range */
  for (const minutes of [0, 1441, true, '30', 30.5, null, [30]]) {
    const out = await call144(memberKey, 'log_time', { task: 't_time', minutes }, memberSid);
    assert.equal(out.isError, true, `minutes ${JSON.stringify(minutes)} refused`);
    assert.match(String(out.text), /timeEntryMinutes/);
  }

  /* malformed/future date → the keyed date refusal */
  const badDate = await call144(memberKey, 'log_time', { task: 't_time', minutes: 30, date: '2026-13-40' }, memberSid);
  assert.equal(badDate.isError, true);
  assert.match(String(badDate.text), /timeEntryDate/);
  const futureDate = await call144(memberKey, 'log_time', { task: 't_time', minutes: 30, date: '2030-01-01' }, memberSid);
  assert.equal(futureDate.isError, true);
  assert.match(String(futureDate.text), /timeEntryDate/);

  /* oversized note → the keyed note refusal; wrong-type note keeps the generic envelope */
  const bigNote = await call144(memberKey, 'log_time', { task: 't_time', minutes: 30, note: 'x'.repeat(501) }, memberSid);
  assert.equal(bigNote.isError, true);
  assert.match(String(bigNote.text), /timeEntryNote/);
  const junkNote = await call144(memberKey, 'log_time', { task: 't_time', minutes: 30, note: 42 }, memberSid);
  assert.equal(junkNote.isError, true);
  assert.match(String(junkNote.text), /must be a non-empty string/);

  /* extra mutation args are rejected wholesale (T-144-01) */
  for (const extra of [{ memberId: 'tm_peer' }, { id: 'te_m1' }, { entries: [{ minutes: 30 }] }]) {
    const out = await call144(memberKey, 'log_time', { task: 't_time', minutes: 30, ...extra }, memberSid);
    assert.equal(out.isError, true, `extra arg ${JSON.stringify(Object.keys(extra))} refused`);
    assert.match(String(out.text), /Unknown argument/);
  }

  /* NONE of the refusals changed the document or its revision. */
  assert.deepEqual(storedDoc144(), docBefore);
  assert.equal(revision144(), revBefore);
});

test('144-01: log_time — the per-key limiter answers 429 and persists nothing', async () => {
  const limKey = await tm144.key('tm_peer', 'write');
  const limSid = await hand144(limKey); // consumes 1 of 60
  for (let i = 0; i < 59; i++) {
    const r = await mcpPost(limKey, { jsonrpc: '2.0', id: 9000 + i, method: 'tools/list' }, limSid, server144.base);
    assert.equal(r.status, 200);
  }
  const docBefore = storedDoc144();
  const res = await mcpPost(
    limKey,
    { jsonrpc: '2.0', id: 9999, method: 'tools/call', params: { name: 'log_time', arguments: { task: 't_two', minutes: 10 } } },
    limSid,
    server144.base,
  );
  assert.equal(res.status, 429, 'the 61st request inside the minute is limited');
  const body = await res.json();
  assert.equal(body?.code, 'mcpTooManyRequests');
  assert.match(String(body?.error), /Rate limit/);
  assert.deepEqual(storedDoc144(), docBefore, 'a 429 persists no entry');
});

/* ---------- CR-01 (phase 190 gap closure): get_backup_status visibility ----------
   Red-first: pre-fix the tool mirrors REST /current's CAPABILITY gate but not
   its F17 per-run visibility check, so a BACKUP_MANAGE holder without
   membership in the run's workspace reads the foreign run's scope id, stage,
   filename and sha256 over MCP. The shared fail-closed predicate
   (src/core/backup-visibility.js) answers the same keyed idle payload as
   REST /current (the D-128-1 byte-mirror posture). Dedicated child server:
   the in-memory run state (claimed synchronously on POST /api/backup/runs,
   never reset) must never leak into the shared suite's idle assertions. */
test('CR-01: get_backup_status answers idle to a non-member operator while a foreign-workspace run is the run state', async () => {
  const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'projects-mcp-ops-gap-'));
  const srv = await startServer({ dataDir });
  try {
    /* The boot admin grants the instance role; the operator is a member of
       the BOOT workspace only (API-key creation) — never of the foreign one. */
    const admin = (await login(srv.base, 'owner@test.local', 'owner-password-1')).client;
    const joined = await signup(srv.base, { name: 'Gap Op', email: 'ops-gap190@test.local' });
    assert.equal(joined.status, 201, `signup: ${JSON.stringify(joined.data)}`);
    const userId = withDb(srv.dbPath, db => db.prepare('select id from users where email = ?').get('ops-gap190@test.local').id);
    const grant = await admin.post('/api/auth/operator/instance-roles', { userId, role: 'backup_operator' });
    assert.equal(grant.status, 200, `grant: ${JSON.stringify(grant.data)}`);
    const bootWsId = withDb(srv.dbPath, db => {
      const wsId = db.prepare('select id from workspaces limit 1').get()?.id;
      db.prepare('insert into memberships (workspace_id, user_id, role) values (?,?,?)').run(wsId, userId, 'member');
      return wsId;
    });
    assert.ok(bootWsId, 'the boot workspace exists (fixture sanity)');
    /* The foreign run target: a workspace row the operator holds NO
       membership for (the trigger's scope-existence check reads this table). */
    withDb(srv.dbPath, db =>
      db
        .prepare('insert into workspaces (id, slug, name, color, doc, revision, created_at, updated_at, archived) values (?,?,?,?,?,?,?,?,?)')
        .run('ws-190-foreign', 'ws-190-foreign', 'Foreign', '#000000', '{"data":{}}', 1, 1700000000000, 1700000000000, 0),
    );
    const gapUser = (await login(srv.base, 'ops-gap190@test.local', 'password-1234')).client;
    const key = (await gapUser.post('/api/keys', { label: 'ops-gap', scope: 'read', workspaceId: bootWsId, days: 30 })).data.key;
    assert.ok(key, 'API key created on the boot workspace');
    /* The foreign-workspace run becomes the CURRENT run state (claim is
       synchronous; the state survives completion) — a real run-state leak
       window, not a fixture shortcut. */
    const post = await gapUser.post('/api/backup/runs', { scope: { kind: 'workspace', id: 'ws-190-foreign' } });
    assert.equal(post.status, 200, `foreign trigger: ${JSON.stringify(post.data)}`);

    const gapSid = await handshake(key, srv.base);
    const st = await callTool(key, 'get_backup_status', {}, gapSid, srv.base);
    assert.deepEqual(
      st.data,
      { stage: 'idle' },
      `the foreign run state is NOT disclosed — the same keyed idle payload as REST /current: ${JSON.stringify(st.data)}`,
    );

    /* Static pin: the get_backup_status block must call the SHARED predicate
       with the list-tool visDeps shape (instanceTier 'operator' — instance
       rows stay covered by the BACKUP_MANAGE gate above). */
    const src = fs.readFileSync(new URL('../mcp.js', import.meta.url), 'utf8');
    const start = src.indexOf('get_backup_status: {');
    const end = src.indexOf('list_backup_runs: {');
    assert.ok(start !== -1 && end !== -1 && start < end, 'the get_backup_status block is sliceable from source');
    const slice = src.slice(start, end);
    assert.ok(slice.includes('backupRunVisible('), 'get_backup_status calls the shared backupRunVisible predicate');
    assert.ok(slice.includes("instanceTier: 'operator'"), 'get_backup_status passes the operator instance tier');
  } finally {
    await srv.stop();
    fs.rmSync(dataDir, { recursive: true, force: true });
  }
});
