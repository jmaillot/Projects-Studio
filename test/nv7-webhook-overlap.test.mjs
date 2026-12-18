/* NV7 webhook delivery claim-overlap regression suite (Phase 194).
   Same harness shape as test/webhook-delivery.test.mjs — real server, real
   SQLite, fetch + DNS injected through the token-gated test-only
   /api/internal/webhook-pass route. The `delayMs` knob (test-only, bounded
   to 10 000 ms) keeps one pass's fetch mid-flight so the overlap cells can
   prove a second concurrent pass cannot re-claim or double-send an
   in-flight delivery and cannot drop the first claimant's outcome write. */
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { startServer, withDb, signup, client } from './helpers/server.mjs';

const TOKEN = 'webhook-test-token';
const SECRET = 'whsec-tracer-secret';
const NOW = Date.parse('2026-11-15T12:00:00Z');
const LOOKUP = { 'hook.test': ['93.184.216.34'] };
const DELAYED = 1000;

let server;
let ws;
let owner;

before(async () => {
  server = await startServer({ env: { WEBHOOK_TEST_TOKEN: TOKEN } });
  const email = 'wh-overlap-owner@test.local';
  const password = 'correct-horse-9';
  await signup(server.base, { name: 'WH Overlap Owner', email, password });
  owner = client(server.base, email);
  const login = await owner.post('/api/auth/login', { email, password });
  assert.equal(login.status, 200, 'owner login');
  const created = await owner.post('/api/workspaces', { name: 'WH Overlap Ws', slug: 'wh-ws' });
  assert.equal(created.status, 201, 'workspace create');
  ws = withDb(server.dbPath, db => db.prepare('select * from workspaces where slug = ?').get('wh-ws'));
  /* Baseline doc: project p1 + task t1 — the envelope rebuilds the body
     from the CURRENT doc at delivery time. */
  const read = await owner.get(`/api/workspaces/${ws.slug}`);
  assert.equal(read.status, 200);
  const doc = read.data.doc;
  doc.data.projects = [{ id: 'p1', name: 'P1' }];
  doc.data.tasks = [{ id: 't1', key: 'P1-1', title: 'Overlap tracer task', status: 'todo', project: 'p1', assignees: [] }];
  const saved = await owner.put(`/api/workspaces/${ws.slug}`, { revision: read.data.revision, doc });
  assert.equal(saved.status, 200, `baseline PUT ${saved.status} ${JSON.stringify(saved.data)}`);
});

after(async () => {
  await server?.stop();
});

/* ---------------------------- harness helpers ---------------------------- */

const sleep = ms => new Promise(r => setTimeout(r, ms));

const trigger = (payload = {}) =>
  fetch(`${server.base}/api/internal/webhook-pass`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-webhook-token': TOKEN },
    body: JSON.stringify(payload),
  }).then(async r => ({ status: r.status, data: await r.json().catch(() => null) }));

function insertHook(h = {}) {
  const hook = { id: 'wh1', url: 'https://hook.test/flows/abc', events: '["task.created"]', status: 'active', format: 'teams-adaptive', ...h };
  withDb(server.dbPath, db =>
    db
      .prepare(
        'insert into webhook_hooks (id, workspace_id, project_id, url, secret, format, events, status, created_by, created_at) values (?,?,?,?,?,?,?,?,?,?)',
      )
      .run(hook.id, ws.id, 'p1', hook.url, SECRET, hook.format, hook.events, hook.status, 'u-wh', NOW),
  );
  return hook;
}

function insertDelivery(d = {}) {
  const hook = d.hook || 'wh1';
  const event = d.event || 'task.created';
  const row = { id: 'd1', hook, event, dedup: `${hook}:${event}:${d.subject || 't1'}`, status: 'pending', attempt: 0, nextAt: null, createdAt: NOW, ...d };
  withDb(server.dbPath, db =>
    db
      .prepare(
        'insert into webhook_deliveries (id, workspace_id, hook_id, event, dedup_key, attempt, status, next_attempt_at, created_at) values (?,?,?,?,?,?,?,?,?)',
      )
      .run(row.id, ws.id, row.hook, row.event, row.dedup, row.attempt, row.status, row.nextAt, row.createdAt),
  );
  return row;
}

const deliveryRow = id => withDb(server.dbPath, db => db.prepare('select * from webhook_deliveries where id = ?').get(id));
const callsOf = r => (Array.isArray(r.data?.calls) ? r.data.calls : []);

/* -------------------------------- tests --------------------------------- */

test('NV7 delayed fetch: a second concurrent pass cannot re-claim or double-send an in-flight delivery', async () => {
  insertHook({ id: 'wh-overlap' });
  insertDelivery({ id: 'd-overlap', hook: 'wh-overlap', subject: 't1', createdAt: NOW });
  const startA = Date.now();
  const a = trigger({ now: NOW, fetch: { statusCode: 200, delayMs: DELAYED }, lookup: LOOKUP });
  await sleep(200);
  const startB = Date.now();
  const b = trigger({ now: NOW, fetch: { statusCode: 200, delayMs: 0 }, lookup: LOOKUP });
  const [ra, rb] = await Promise.all([a, b]);
  const elapsedA = Date.now() - startA;
  const bElapsed = Date.now() - startB;
  assert.equal(ra.status, 200, `pass A ${ra.status} ${JSON.stringify(ra.data)}`);
  assert.equal(rb.status, 200, `pass B ${rb.status} ${JSON.stringify(rb.data)}`);
  assert.equal(callsOf(ra).length, 1, 'pass A sent exactly one POST');
  assert.equal(callsOf(rb).length, 0, 'pass B sent zero POSTs (no re-claim, no double-send)');
  assert.equal(callsOf(ra).length + callsOf(rb).length, 1, 'the endpoint was contacted exactly once');
  assert.ok(elapsedA >= 800, `pass A held its delayed fetch (${elapsedA} ms >= 800)`);
  assert.ok(bElapsed >= 500, `pass B stayed queued until pass A's fetch finished (${bElapsed} ms >= 500)`);
  const row = deliveryRow('d-overlap');
  assert.equal(row.status, 'delivered');
  assert.equal(row.attempt, 1, 'the first claimant\'s attempt write is the only one');
  assert.equal(row.delivered_at, NOW);
  assert.equal(row.last_status_code, 200);
  assert.equal(row.last_error, '');
});
