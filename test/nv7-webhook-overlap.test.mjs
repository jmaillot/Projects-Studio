/* NV7 webhook delivery claim-overlap regression suite (Phase 194).
   Same harness shape as test/webhook-delivery.test.mjs — real server, real
   SQLite, fetch + DNS injected through the token-gated test-only
   /api/internal/webhook-pass route. The `delayMs` knob (test-only, bounded
   to 10 000 ms) keeps one pass's fetch mid-flight so the overlap cells can
   prove a second concurrent pass cannot re-claim or double-send an
   in-flight delivery and cannot drop the first claimant's outcome write. */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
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
const deliveryRowByHook = hookId => withDb(server.dbPath, db => db.prepare('select * from webhook_deliveries where hook_id = ?').get(hookId));
const callsOf = r => (Array.isArray(r.data?.calls) ? r.data.calls : []);

/* /test calls with the owner cookie + test-token header so the fetch/lookup
   injectables are honored — ZERO network in the suite (same shape as
   test/webhook-routes.test.mjs). */
const postTest = (cl, path, body) =>
  fetch(server.base + path, {
    method: 'POST',
    headers: { 'content-type': 'application/json', cookie: cl.cookie(), 'x-webhook-token': TOKEN },
    body: JSON.stringify(body),
  }).then(async r => ({ status: r.status, data: await r.json().catch(() => null) }));

/* Bounded poll (WR-06): establish "in flight" from the claimed attempt
   state, never a fixed sleep. */
const waitFor = async (pred, ms = 5000) => {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    if (pred()) return;
    await sleep(25);
  }
  assert.fail('timed out waiting for the expected delivery state');
};

/* -------------------------------- tests --------------------------------- */

test('NV7 absent-body empty pass: runs before any seeded row — zero network, zero due, no purge', async () => {
  /* WR-05: the uninjected empty passes run FIRST, while zero hook/delivery
     rows exist — the pass selects nothing, performs no real DNS lookup or
     outbound fetch, and purges no seeded row. */
  const noBody = await trigger({});
  assert.equal(noBody.status, 200, 'absent body fields resolve as an empty payload');
  assert.equal(noBody.data.due, 0);
  assert.equal(noBody.data.delivered, 0);
  assert.equal(noBody.data.failed, 0);
  assert.equal(callsOf(noBody).length, 0);
  const nowOnly = await trigger({ now: NOW });
  assert.equal(nowOnly.status, 200);
  assert.equal(nowOnly.data.due, 0);
  assert.equal(nowOnly.data.delivered, 0);
  assert.equal(nowOnly.data.failed, 0);
  assert.equal(callsOf(nowOnly).length, 0);
});

test('NV7 delayed fetch: a second concurrent pass cannot re-claim or double-send an in-flight delivery', async () => {
  insertHook({ id: 'wh-overlap' });
  insertDelivery({ id: 'd-overlap', hook: 'wh-overlap', subject: 't1', createdAt: NOW });
  const startA = Date.now();
  const a = trigger({ now: NOW, fetch: { statusCode: 200, delayMs: DELAYED }, lookup: LOOKUP });
  await waitFor(() => deliveryRow('d-overlap')?.attempt === 1);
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
  assert.equal(row.attempt, 1, "the first claimant's attempt write is the only one");
  assert.equal(row.delivered_at, NOW);
  assert.equal(row.last_status_code, 200);
  assert.equal(row.last_error, '');
});

test('NV7 test-send route: a concurrent pass cannot re-claim or double-send an in-flight test delivery', async () => {
  insertHook({ id: 'wh-test-overlap', url: 'https://hook.test/flows/abc' });
  /* Start the route request WITHOUT awaiting: its delivery must be in
     flight inside the delayed fetch before the concurrent pass fires. */
  const routeReq = postTest(owner, '/api/workspaces/' + ws.slug + '/projects/p1/webhooks/wh-test-overlap/test', {
    event: 'task.created',
    fetch: { statusCode: 200, delayMs: DELAYED },
    lookup: LOOKUP,
    now: NOW,
  });
  await waitFor(() => deliveryRowByHook('wh-test-overlap')?.attempt === 1);
  const passB = trigger({ now: NOW, fetch: { statusCode: 200 }, lookup: LOOKUP });
  const [routeRes, passRes] = await Promise.all([routeReq, passB]);
  assert.equal(routeRes.status, 200, `test-send route ${routeRes.status} ${JSON.stringify(routeRes.data)}`);
  assert.equal(routeRes.data.ok, true, 'the route reports its own delivered outcome');
  assert.equal(routeRes.data.statusCode, 200);
  assert.equal(callsOf(passRes).length, 0, 'pass B sent zero POSTs (no re-claim, no double-send)');
  assert.equal(passRes.data.due, 0, 'pass B found nothing due (route delivery already claimed)');
  assert.equal(passRes.data.delivered, 0);
  const row = deliveryRowByHook('wh-test-overlap');
  assert.equal(row.status, 'delivered');
  assert.equal(row.attempt, 1, "the route's claim is the only attempt write");
  assert.equal(row.last_status_code, 200);
});

/* Red-first queued-pass-ahead cell (gap #2): pass A holds the chain, pass B
   is queued AHEAD of the test-send route. Before the fix the route enqueued
   its row BEFORE acquiring the chain slot, so pass B selected and delivered
   the fresh route row with pass B's transport. After the fix the route's
   enqueue/read/atMs/delivery live in ONE serialized unit — pass B sees no
   due rows and the route reports its own injected outcome. */
test('NV7 test-send route: a pass queued ahead cannot steal the just-enqueued test row', async () => {
  insertHook({ id: 'wh-ahead' });
  insertDelivery({ id: 'd-ahead-a', hook: 'wh-ahead', subject: 'ahead-a', createdAt: NOW });
  insertHook({ id: 'wh-test-ahead', url: 'https://hook.test/flows/abc' });
  /* Pass A holds the chain mid-fetch. Wait for its claimed state. */
  const passA = trigger({ now: NOW, fetch: { statusCode: 200, delayMs: DELAYED }, lookup: LOOKUP });
  await waitFor(() => deliveryRow('d-ahead-a')?.attempt === 1);
  /* Pass B queues on the chain behind A. The 75 ms settle only sequences
     the two localhost requests so B is queued ahead of the route request;
     all delivery-state waits use waitFor. */
  const passB = trigger({ now: NOW, fetch: { statusCode: 200, delayMs: 0 }, lookup: LOOKUP });
  await sleep(75);
  const routeReq = postTest(owner, '/api/workspaces/' + ws.slug + '/projects/p1/webhooks/wh-test-ahead/test', {
    event: 'task.created',
    fetch: { statusCode: 418, delayMs: 0 },
    lookup: LOOKUP,
    now: NOW,
  });
  const [ra, rb, routeRes] = await Promise.all([passA, passB, routeReq]);
  assert.equal(ra.status, 200, `pass A ${ra.status} ${JSON.stringify(ra.data)}`);
  assert.equal(callsOf(ra).length, 1, 'pass A delivered its own row');
  assert.equal(rb.status, 200, `pass B ${rb.status} ${JSON.stringify(rb.data)}`);
  assert.equal(callsOf(rb).length, 0, 'pass B made zero calls on the route row');
  assert.equal(rb.data.due, 0, 'pass B saw zero due rows');
  assert.equal(rb.data.delivered, 0);
  assert.equal(routeRes.status, 200, `test-send route ${routeRes.status} ${JSON.stringify(routeRes.data)}`);
  assert.equal(routeRes.data.statusCode, 418, 'the route reports its own injected statusCode');
  assert.equal(routeRes.data.ok, false);
  assert.equal(routeRes.data.error, 'http 418');
  const row = deliveryRowByHook('wh-test-ahead');
  assert.equal(row.status, 'failed', 'the route outcome write is preserved');
  assert.equal(row.attempt, 1, 'exactly one attempt write by the route');
  assert.equal(row.last_status_code, 418);
  assert.equal(row.next_attempt_at, NOW + 60_000, 'rescheduled per D-05 backoff step 0');
});

test("NV7 500-delayed outcome: first claimant's failed write is applied once and pass B never re-claims", async () => {
  insertHook({ id: 'wh-overlap-500' });
  insertDelivery({ id: 'd-overlap-500', hook: 'wh-overlap-500', subject: 't1' });
  const a = trigger({ now: NOW, fetch: { statusCode: 500, delayMs: DELAYED }, lookup: LOOKUP });
  await waitFor(() => deliveryRow('d-overlap-500')?.attempt === 1);
  const b = trigger({ now: NOW, fetch: { statusCode: 500, delayMs: 0 }, lookup: LOOKUP });
  const [ra, rb] = await Promise.all([a, b]);
  assert.equal(ra.status, 200);
  assert.equal(rb.status, 200);
  assert.equal(callsOf(ra).length, 1, 'pass A sent exactly one POST');
  assert.equal(callsOf(rb).length, 0, 'pass B sent zero POSTs');
  assert.equal(rb.data.failed, 0, 'pass B did not fail-claim the row');
  assert.equal(ra.data.failed, 1, 'pass A reported the single failure');
  const row = deliveryRow('d-overlap-500');
  assert.equal(row.status, 'failed');
  assert.equal(row.attempt, 1, "the first claimant's attempt write is the only one");
  assert.equal(row.next_attempt_at, NOW + 60_000, 'rescheduled per D-05 backoff step 0');
  assert.equal(row.last_status_code, 500);
});

test('NV7 adjacency: next_attempt_at equal to now is due, now+1 is not; distinct due rows stay separate', async () => {
  insertHook({ id: 'wh-adj' });
  insertDelivery({ id: 'd-adj-now', hook: 'wh-adj', subject: 'adj-now', nextAt: NOW });
  insertDelivery({ id: 'd-adj-b', hook: 'wh-adj', subject: 'adj-b', nextAt: NOW });
  insertDelivery({ id: 'd-adj-next', hook: 'wh-adj', subject: 'adj-next', nextAt: NOW + 1 });
  const r = await trigger({ now: NOW, fetch: { statusCode: 200 }, lookup: LOOKUP });
  assert.equal(r.status, 200);
  assert.equal(callsOf(r).length, 2, 'the two due rows were each delivered once');
  for (const id of ['d-adj-now', 'd-adj-b']) {
    const row = deliveryRow(id);
    assert.equal(row.status, 'delivered', `${id} delivered`);
    assert.equal(row.attempt, 1);
  }
  const pending = deliveryRow('d-adj-next');
  assert.equal(pending.status, 'pending', 'now+1 is not due yet');
  assert.equal(pending.attempt, 0);
  const next = await trigger({ now: NOW + 1, fetch: { statusCode: 200 }, lookup: LOOKUP });
  assert.equal(next.status, 200);
  const row = deliveryRow('d-adj-next');
  assert.equal(row.status, 'delivered', 'now+1 becomes due at the next clock tick');
  assert.equal(row.attempt, 1);
  const after = await trigger({ now: NOW, fetch: { statusCode: 200 }, lookup: LOOKUP });
  assert.equal(after.data.due, 0, 'a pass after all deliveries sees zero due rows');
});

test('NV7 empty input: an empty pass resolves with a zero-count tally and does not poison the chain', async () => {
  const empty = await trigger({ now: NOW, fetch: { statusCode: 200 }, lookup: LOOKUP });
  assert.equal(empty.status, 200);
  assert.equal(empty.data.due, 0);
  assert.equal(empty.data.delivered, 0);
  assert.equal(empty.data.failed, 0);
  assert.equal(callsOf(empty).length, 0);
  /* The chain still works after the empty passes. */
  insertHook({ id: 'wh-empty' });
  insertDelivery({ id: 'd-empty', hook: 'wh-empty', subject: 't1', nextAt: null });
  const r = await trigger({ now: NOW, fetch: { statusCode: 200 }, lookup: LOOKUP });
  assert.equal(r.status, 200);
  assert.equal(r.data.delivered, 1, 'a later pass still delivers (chain not poisoned)');
  assert.equal(deliveryRow('d-empty').status, 'delivered');
});

test('NV7 ordering: FIFO serialization waits for the earlier pass and equal created_at rows both deliver', async () => {
  insertHook({ id: 'wh-order' });
  insertDelivery({ id: 'd-order', hook: 'wh-order', subject: 't1' });
  const a = trigger({ now: NOW, fetch: { statusCode: 200, delayMs: DELAYED }, lookup: LOOKUP });
  await waitFor(() => deliveryRow('d-order')?.attempt === 1);
  const startB = Date.now();
  const b = trigger({ now: NOW, fetch: { statusCode: 200, delayMs: 0 }, lookup: LOOKUP });
  const [ra, rb] = await Promise.all([a, b]);
  const bElapsed = Date.now() - startB;
  assert.equal(ra.status, 200);
  assert.equal(rb.status, 200);
  assert.ok(bElapsed >= 500, `pass B resolved only after pass A's hold (${bElapsed} ms >= 500)`);
  assert.equal(callsOf(rb).length, 0, 'pass B sent zero POSTs');
  /* Two rows with identical created_at both deliver exactly once (order
     among equal timestamps is not asserted — documented assumption). */
  insertDelivery({ id: 'd-eq-1', hook: 'wh-order', subject: 'eq-1', createdAt: NOW });
  insertDelivery({ id: 'd-eq-2', hook: 'wh-order', subject: 'eq-2', createdAt: NOW });
  const r = await trigger({ now: NOW, fetch: { statusCode: 200 }, lookup: LOOKUP });
  assert.equal(r.status, 200);
  assert.equal(callsOf(r).length, 2, 'both equal-created_at rows delivered');
  for (const id of ['d-eq-1', 'd-eq-2']) {
    const row = deliveryRow(id);
    assert.equal(row.status, 'delivered', `${id} delivered`);
    assert.equal(row.attempt, 1);
  }
});

test('NV7 source pins: serialized wrapper, untouched call sites, test-only delay knob, no DDL change', async () => {
  const src = readFileSync(new URL('../server.js', import.meta.url), 'utf8');
  assert.match(src, /let webhookDeliveryChain = Promise\.resolve\(\);/, 'module-level chain declared');
  const wrapper = src.slice(src.indexOf('async function runWebhookDeliveryPass('), src.indexOf('async function runWebhookDeliveryPassNow'));
  assert.ok(wrapper.includes('serializeWebhookWork(() => runWebhookDeliveryPassNow(opts))'), 'wrapper delegates through the shared chain helper');
  const serialize = src.slice(src.indexOf('function serializeWebhookWork('), src.indexOf('async function runWebhookDeliveryPass('));
  assert.match(serialize, /\.then\(\s*\(\) => \{\},\s*\(\) => \{\},\s*\)/, 'rejection-suppressing tail present on the shared helper');
  assert.ok(!wrapper.includes('.then('), 'the wrapper no longer carries the chain tail itself');
  assert.ok(src.includes('function serializeWebhookWork('), 'shared chain helper exists');
  assert.ok(!src.includes('serializeWebhookWork(() => deliverWebhook('), 'the old direct-route shape is gone');
  /* Route slice pins (gap closure 194-06): the test-send route's enqueue,
     delivery-row read, atMs computation (IN-01), deliverWebhook call and
     outcome read all sit inside ONE serializeWebhookWork unit. */
  const routeSlice = src.slice(src.indexOf('const whTestMatch ='), src.indexOf('const sessionMatch ='));
  assert.ok(routeSlice.includes('serializeWebhookWork(async () => {'), 'route delivers through one serialized async unit');
  assert.ok(!routeSlice.includes('serializeWebhookWork(() => deliverWebhook('), 'the old pre-chain route shape is absent from the route slice');
  assert.ok(routeSlice.includes('const result = await serializeWebhookWork(async () => {'), 'the unit result is awaited by the route');
  assert.ok(
    routeSlice.includes('result.enqueueFailed') && routeSlice.includes('enqueueFailed: true'),
    'in-unit enqueue failure maps to the existing 500 response',
  );
  const unitIdx = routeSlice.indexOf('serializeWebhookWork(');
  for (const needle of [
    'enqueueWebhookDelivery(',
    'db.tx(',
    'select * from webhook_deliveries where dedup_key = ?',
    'const atMs = tokenOk && Number.isFinite(body?.now) ? body.now : now();',
    'deliverWebhook(delivery, atMs, fetchFn, lookup)',
    'select status, last_status_code, last_error from webhook_deliveries where id = ?',
  ]) {
    assert.ok(routeSlice.indexOf(needle) > unitIdx, `in-unit ordering: ${needle.slice(0, 40)}… sits after the serialized-unit marker`);
  }
  assert.equal((routeSlice.match(/deliverWebhook\(/g) || []).length, 1, 'exactly one deliverWebhook call in the route');
  assert.ok(
    routeSlice.includes("return fail(res, 500, 'webhookError', 'Could not enqueue the test delivery')"),
    'existing 500 enqueue-failure response preserved',
  );
  assert.ok(
    routeSlice.includes('sameOrigin(req)') && routeSlice.includes('canManageProject(project') && routeSlice.includes("hook.status !== 'active'"),
    'route guards unchanged',
  );
  assert.ok(routeSlice.includes('tokenOk && body?.fetch') && routeSlice.includes('tokenOk && body?.lookup'), 'token-gated injectables unchanged');
  assert.ok(
    routeSlice.includes("ok: after?.status === 'delivered'") &&
      routeSlice.includes('statusCode: after?.last_status_code ?? null') &&
      routeSlice.includes('error: after?.last_error || null'),
    'response shape unchanged',
  );
  const commentCount = (src.match(/One delivery pass over webhook_deliveries\. Injectable clock/g) || []).length;
  assert.equal(commentCount, 1, 'the pass doc comment appears exactly once (above runWebhookDeliveryPassNow)');
  const catchSites = src.match(/runWebhookDeliveryPass\(\)\.catch/g) || [];
  assert.equal(catchSites.length, 2, 'post-commit kick + 30 s tick keep fire-and-forget catch handlers');
  assert.ok(src.includes('runWebhookDeliveryPass({ now: body?.now, fetch: fetchFn, lookup })'), 'route call unchanged');
  const stubSlice = src.slice(src.indexOf('function webhookTestFetch'), src.indexOf('function webhookTestLookup'));
  assert.ok(stubSlice.includes('delayMs'), 'delayMs lives in the test-only fetch stub');
  const deliverSlice = src.slice(src.indexOf('async function deliverWebhook'), src.indexOf('async function runWebhookDeliveryPassNow'));
  assert.ok(deliverSlice.includes('AbortSignal.timeout(10_000)'), 'production timeout untouched');
  assert.ok(!deliverSlice.includes('delayMs'), 'no delay knob in the production delivery path');
  const ddl = src.slice(src.indexOf('create table if not exists webhook_deliveries'), src.indexOf('create index if not exists webhook_deliveries_due'));
  assert.ok(!ddl.includes('claimed_until'), 'no lease/claim column added (Q3 serialization-only)');
  const route = src.slice(src.indexOf("pathname === '/api/internal/webhook-pass'"));
  assert.ok(route.includes('WEBHOOK_TEST_TOKEN') && route.includes('passTokenOk'), 'route token guard unchanged');
});
