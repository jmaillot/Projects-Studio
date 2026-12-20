/* =====================================================================
   Phase 188 plan 01 — push/email hygiene regression suite
   (MED-07 budget/cap/deadline, MED-08 spoof pins, LOW-05 oracle,
   LOW-06 detached fan-out, LOW-07 resolved-IP screening).

   Red-first cells (phase 185/186 precedent): the budget, cap, latency,
   deadline, oracle and screening cells FAIL against the pre-fix server;
   the MED-08 pins pass pre-fix BY DESIGN (D-05: pin + verify only — the
   Phase 186 MED-04 attribution block already forces `by`).

   Fixture: module-level shared harness — real spawned server, real
   SQLite, a generated PUSH_SINK_MODULE sink (the extended Phase 188
   emulation: third `options` arg capture, `#delay<ms>`, `#hang`) and a
   PUSH_TEST_DNS_MAP fake-DNS map so screening tests never touch real
   DNS. Helpers are deliberately duplicated in-file (D-128-4). No mocks. */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { after, before, test } from 'node:test';
import { ADMIN, login, signup, startServer, withDb } from './helpers/server.mjs';

const PASSWORD = 'hygiene-password-1';
/* EMAIL_TEST_TOKEN / REMINDER_TEST_TOKEN of the harness server — the
   internal email-pass route (LOW-08 lease cells) authenticates with it. */
const TEST_TOKEN = 'hygiene-token';

/* Fake-DNS map (D-08 test seam, gap closure WR-02): denied hostnames resolve
   to loopback, RFC1918, link-local, ULA, unspecified, IPv4-mapped loopback/
   private, CGNAT and 6to4 addresses; public.test and the legacy fixture
   hostname map to public addresses. Values are arrays — the webhookTestLookup
   contract. The map is fail-closed post-fix: unmapped hostnames are denied
   (no public fallback), trailing-dot hostnames normalize to the map key. */
const DNS_MAP = JSON.stringify({
  'loop.test': ['127.0.0.1'],
  'private.test': ['10.0.0.5'],
  'linklocal.test': ['169.254.169.254'],
  'ula.test': ['fc00::1'],
  'unspec.test': ['0.0.0.0'],
  'public.test': ['93.184.216.34'],
  'push.example.com': ['93.184.216.34'],
  'mapped-loop.test': ['::ffff:127.0.0.1'],
  'mapped-private.test': ['::ffff:10.0.0.5'],
  'cgnat.test': ['100.64.0.1'],
  'six-to-four.test': ['2002:7f00:1::1'],
});

const HANG_ENDPOINT = 'https://push.example.com/send/hang#hang';
const VICTIM_ENDPOINT = 'https://push.example.com/send/victim#delay4000';

/* The extended sink emulation — same shape as the Phase 188 extension of
   test/push-server.test.mjs: records `timeout` from the third argument,
   sleeps for `#delay<ms>`, and `#hang` rejects fast only when a numeric
   options.timeout is present (the real web-push socket-timeout contract). */
const SINK_SOURCE = [
  "import fs from 'node:fs';",
  'export async function sendNotification(sub, payload, options) {',
  '  fs.appendFileSync(process.env.PUSH_SINK_LOG, JSON.stringify({ endpoint: sub.endpoint, payload: JSON.parse(payload), octets: Buffer.byteLength(payload, "utf8"), timeout: options?.timeout ?? null }) + "\\n");',
  '  const delay = /#delay(\\d+)$/.exec(sub.endpoint);',
  '  if (delay) { await new Promise(r => setTimeout(r, Number(delay[1]))); }',
  '  if (/#hang$/.test(sub.endpoint)) {',
  '    if (typeof options?.timeout === "number") { const e = new Error("Socket timeout"); e.name = "WebPushError"; e.statusCode = 408; throw e; }',
  '    await new Promise(() => {});',
  '  }',
  '  const code = /#fail(\\d+)$/.exec(sub.endpoint);',
  "  if (code) { const e = new Error('mock push failure'); e.statusCode = Number(code[1]); e.name = 'WebPushError'; throw e; }",
  "  if (/#failnet$/.test(sub.endpoint)) throw new Error('network unreachable');",
  '}',
].join('\n');

let tempDir;
let server;
let owner; // workspace owner (the seeded ADMIN fixture account)
let peer;
let victim;
let stranger;
let budgetUser;
let ws;
let ownerMemberId;

const sinkSends = () =>
  fs
    .readFileSync(path.join(tempDir, 'sends.jsonl'), 'utf8')
    .split('\n')
    .filter(Boolean)
    .map(l => JSON.parse(l));

const userByMail = email => withDb(server.dbPath, db => db.prepare('select id from users where email = ?').get(email)).id;
const subs = userId =>
  withDb(server.dbPath, db =>
    db
      .prepare('select workspace_id, user_id, endpoint, label, created_at from push_subscriptions where workspace_id = ? and user_id = ? order by rowid')
      .all(ws.id, userId),
  );

const sleep = ms => new Promise(r => setTimeout(r, ms));

const mention = (id, to, by, task = null) => ({ id, type: 'mention', to, by, task, at: Date.now(), read: false });

const subscribe = (cl, endpoint, label = 'Dev') =>
  cl.post(`/api/me/push-subscriptions?workspace=${ws.id}`, {
    endpoint,
    keys: { p256dh: 'BPK2h9f8x7q1w2e3r4t5y6u7i8o9p0', auth: 'aGVsbG8gd29ybGQ' },
    label,
  });

const testSend = (cl, endpoint) => cl.post(`/api/me/push-subscriptions/test?workspace=${ws.id}`, { endpoint });

/* GET → mutate(doc) → PUT { revision, doc } — the ordinary sync shape. */
async function putDoc(cl, mutate) {
  const read = await cl.get(`/api/workspaces/${ws.slug}`);
  assert.equal(read.status, 200, `doc read ${read.status}`);
  const doc = read.data.doc;
  mutate(doc);
  return cl.put(`/api/workspaces/${ws.slug}`, { revision: read.data.revision, doc });
}

before(async () => {
  tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'projects-push-hygiene-'));
  const sinkPath = path.join(tempDir, 'push-sink.mjs');
  fs.writeFileSync(sinkPath, SINK_SOURCE);
  server = await startServer({
    dataDir: tempDir,
    env: {
      MASTER_KEY: 'push-hygiene-key',
      PUSH_SINK_MODULE: sinkPath,
      PUSH_SINK_LOG: path.join(tempDir, 'sends.jsonl'),
      REMINDER_TEST_TOKEN: TEST_TOKEN,
      EMAIL_TEST_TOKEN: TEST_TOKEN,
      PUSH_TEST_DNS_MAP: DNS_MAP,
      /* Gap closure (WR-02): explicit test mode — the seam is dead without it. */
      PUSH_TEST_DNS_MODE: '1',
      /* MAILER on so doc-PUT notifs queue email_outbox rows (MED-08 ctx.by pin). */
      SMTP_HOST: '127.0.0.1',
      SMTP_PORT: '1', // dead port — never contacted; only the queued row is read
      SMTP_REQUIRE_TLS: 'false',
      MAIL_FROM: 'noreply@test.local',
      APP_URL: 'http://app.test',
    },
  });
  const ownerLogin = await login(server.base, ADMIN.email, ADMIN.password);
  assert.equal(ownerLogin.status, 200, `owner login ${ownerLogin.status}`);
  owner = ownerLogin.client;
  const created = await owner.post('/api/workspaces', { name: 'Hygiene', slug: 'hygiene-ws' });
  assert.equal(created.status, 201, `workspace create ${created.status}`);
  ws = withDb(server.dbPath, db => db.prepare('select id, slug from workspaces where slug = ?').get('hygiene-ws'));
  ownerMemberId = withDb(server.dbPath, db =>
    db.prepare('select member_id from memberships where workspace_id = ? order by rowid limit 1').get(ws.id),
  ).member_id;

  /* Signup is throttled (~5/hour/IP) — mint exactly the four accounts the
     cells need, then always login. peer/victim/budget-user join by direct
     memberships rows (Phase 186 pattern); stranger stays a non-member. */
  const mint = async (name, email) => {
    const created = await signup(server.base, { name, email, password: PASSWORD });
    assert.equal(created.status, 201, `signup ${email} → ${created.status}`);
    const logged = await login(server.base, email, PASSWORD);
    assert.equal(logged.status, 200, `login ${email} → ${logged.status}`);
    return logged.client;
  };
  peer = await mint('Peer', 'hygiene-peer@test.local');
  victim = await mint('Victim', 'hygiene-victim@test.local');
  stranger = await mint('Stranger', 'hygiene-stranger@test.local');
  budgetUser = await mint('Budget', 'hygiene-budget@test.local');
  for (const [email, memberId] of [
    ['hygiene-peer@test.local', 'm-peer'],
    ['hygiene-victim@test.local', 'm-victim'],
    ['hygiene-budget@test.local', 'm-budget'],
  ]) {
    withDb(server.dbPath, db =>
      db.prepare('insert into memberships (workspace_id, user_id, role, member_id) values (?,?,?,?)').run(ws.id, userByMail(email), 'member', memberId),
    );
  }
});

after(async () => {
  await server?.stop();
  if (tempDir) fs.rmSync(tempDir, { recursive: true, force: true });
});

/* ------------------- (a) D-01: /test budget ------------------- */

test('MED-07 D-01: the 11th /test call within 15 minutes is 429 tooManyAttempts — the first 10 are allowed', async () => {
  const subscribed = await subscribe(budgetUser, 'https://push.example.com/send/budget', 'Budget dev');
  assert.equal(subscribed.status, 200, `budget device registered ${subscribed.status}`);
  for (let i = 0; i < 10; i++) {
    const r = await testSend(budgetUser, 'https://push.example.com/send/budget');
    assert.equal(r.status, 200, `call ${i + 1} allowed`);
  }
  const eleventh = await testSend(budgetUser, 'https://push.example.com/send/budget');
  assert.equal(eleventh.status, 429, 'the 11th call is budget-refused');
  assert.equal(eleventh.data.code, 'tooManyAttempts');
});

/* ------------------- (b) D-03: device cap ------------------- */

test('MED-07 D-03: the 9th distinct device is refused 409 pushDeviceLimit with no eviction; re-POST at the cap stays 200', async () => {
  const ownerUserId = userByMail(ADMIN.email);
  for (let i = 1; i <= 7; i++) {
    const r = await subscribe(owner, `https://push.example.com/send/cap-${i}`, `Cap dev ${i}`);
    assert.equal(r.status, 200, `cap device ${i} registered`);
  }
  const hangPost = await subscribe(owner, HANG_ENDPOINT, 'Hang dev');
  assert.equal(hangPost.status, 200, 'the #hang device (8th) registered — cell (d) sends to it');
  assert.equal(subs(ownerUserId).length, 8, 'owner sits at the 8-device cap');
  const ninth = await subscribe(owner, 'https://push.example.com/send/cap-9', 'Cap dev 9');
  assert.equal(ninth.status, 409, 'the 9th distinct device is explicitly refused');
  assert.equal(ninth.data.code, 'pushDeviceLimit');
  assert.equal(subs(ownerUserId).length, 8, 'no row written, no eviction');
  const repost = await subscribe(owner, HANG_ENDPOINT, 'Hang dev (rotated)');
  assert.equal(repost.status, 200, 're-POSTing an existing endpoint at the cap still replaces its own row');
});

/* ------------------- (c) D-04: detached doc-PUT fan-out ------------------- */

test('LOW-06 D-04: a doc-PUT whose push sink delays 4 s answers in under ~1 s and the send still lands afterwards', async () => {
  const victimUserId = userByMail('hygiene-victim@test.local');
  const delayed = await subscribe(victim, VICTIM_ENDPOINT, 'Slow dev');
  assert.equal(delayed.status, 200, `victim #delay4000 device registered ${delayed.status}`);
  const before = sinkSends().length;
  const t0 = Date.now();
  const put = await putDoc(owner, doc => {
    doc.data.notifs.push(mention('n-hygiene-detach', 'm-victim', ownerMemberId));
  });
  const elapsed = Date.now() - t0;
  assert.equal(put.status, 200, `doc PUT ${put.status}`);
  assert.ok(elapsed < 1500, `doc-PUT must not await the push fan-out — took ${elapsed}ms (pre-fix the #delay4000 sink holds it ~4s)`);
  const deadline = Date.now() + 6000;
  let found = false;
  while (Date.now() < deadline && !found) {
    found = sinkSends()
      .slice(before)
      .some(s => s.endpoint === VICTIM_ENDPOINT);
    if (!found) await sleep(100);
  }
  assert.ok(found, 'the detached send is still recorded after the response');
  void victimUserId;
});

/* ------------------- (d) D-02/D-13: send deadline ------------------- */

test('MED-07 D-02/D-13: /test to a hanging sink answers 200 within the deadline and the sink captured timeout=10000', async () => {
  const t0 = Date.now();
  /* Raw fetch with a hard client abort: pre-fix the hang holds the response
     forever, the abort trips and the assertion fails red — the harness
     client has no signal option. */
  const res = await fetch(`${server.base}/api/me/push-subscriptions/test?workspace=${ws.id}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', cookie: owner.cookie(), connection: 'close' },
    body: JSON.stringify({ endpoint: HANG_ENDPOINT }),
    signal: AbortSignal.timeout(4000),
  }).catch(() => null);
  const elapsed = Date.now() - t0;
  assert.ok(res, 'the /test response arrived before the 4 s client abort (pre-fix the sink hang holds it)');
  assert.equal(res.status, 200, `hang /test ${res?.status}`);
  assert.ok(elapsed < 3000, `/test answered in ${elapsed}ms — bounded by the send deadline`);
  assert.ok(
    sinkSends().some(s => s.endpoint === HANG_ENDPOINT && s.timeout === 10000),
    'the sink captured options.timeout === 10000 on the send',
  );
});

/* ------------------- (e) MED-08 pins (green pre-fix by design) ------------------- */

test('MED-08 D-05/D-06 pin: a forged client `by` renders the authenticated actor in the push title AND the email ctx.by', async () => {
  const before = sinkSends().length;
  const notifId = 'n-hygiene-spoof';
  /* The client body forges `by` = owner's member_id while the real
     authenticated actor is peer — the server must coerce the sender. */
  const put = await putDoc(peer, doc => {
    doc.data.notifs.push(mention(notifId, 'm-victim', ownerMemberId));
  });
  assert.equal(put.status, 200, `doc PUT ${put.status}`);
  /* Poll the sink long enough to cover the detached post-commit fan-out and
     the victim's #delay4000 sink before reading the record. */
  let send = null;
  const sendDeadline = Date.now() + 8000;
  while (Date.now() < sendDeadline && !send) {
    send = sinkSends()
      .slice(before)
      .find(s => s.endpoint === VICTIM_ENDPOINT && s.payload?.title?.includes('mentioned you'));
    if (!send) await sleep(100);
  }
  assert.ok(send, 'push fan-out to the victim recorded');
  assert.ok(send.payload.title.includes('Peer'), `push title names the authenticated actor: "${send.payload.title}"`);
  assert.equal(send.payload.title.includes('Owner'), false, 'the forged sender name never renders');
  let ctx = null;
  const emailDeadline = Date.now() + 2000;
  while (Date.now() < emailDeadline && !ctx) {
    const row = withDb(server.dbPath, db => db.prepare('select ctx from email_outbox where dedup_key = ?').get(`notif:${notifId}`));
    if (row) ctx = JSON.parse(row.ctx);
    else await sleep(50);
  }
  assert.ok(ctx, 'the email_outbox row for the forged-by notif exists');
  assert.equal(ctx.by, 'Peer', 'the email ctx.by is the authenticated actor, not the forged member');
});

/* ------------------- (f) D-07: no status oracle ------------------- */

test('LOW-05 D-07: /test answers uniform 200 for unknown/other-member endpoints with zero sends; GET drops last_seen_at; non-member 404', async () => {
  const peerSub = await subscribe(peer, 'https://push.example.com/send/peer', 'Peer dev');
  assert.equal(peerSub.status, 200, `peer device registered ${peerSub.status}`);
  const before = sinkSends().length;
  const unknown = await testSend(owner, 'https://push.example.com/send/never-registered');
  assert.equal(unknown.status, 200, 'unknown endpoint — uniform response');
  assert.deepEqual(unknown.data, { ok: true });
  const otherMember = await testSend(owner, 'https://push.example.com/send/peer');
  assert.equal(otherMember.status, 200, "another member's endpoint — uniform response");
  assert.deepEqual(otherMember.data, { ok: true });
  assert.equal(sinkSends().length, before, 'zero sends from the unowned attempts');
  const got = await owner.get(`/api/me/push-subscriptions?workspace=${ws.id}`);
  assert.equal(got.status, 200);
  assert.ok(got.data.subscriptions.length > 0, 'owner rows listed');
  for (const row of got.data.subscriptions) {
    assert.equal('last_seen_at' in row, false, 'the GET projection no longer leaks last_seen_at');
  }
  const sneak = await testSend(stranger, 'https://push.example.com/send/never-registered');
  assert.equal(sneak.status, 404, 'non-member keeps the workspace/membership 404');
});

/* ------------------- (f2) CR-01 gap closure: no internal-DNS oracle -------------------
   Red-first (Phase 188 plan 03): pre-fix resolveEndpointSafe runs BEFORE
   pushSubscriptionWorkspace on both routes, so a signed-in non-member gets
   400 invalidSubscription for a private-resolving endpoint vs 404
   workspaceNotFound for a public one — a per-endpoint internal-network
   resolution oracle. Post-fix screening sits behind the workspace gate on
   both routes: every non-member answer is the uniform 404, private- and
   public-resolving alike. */

test('LOW-05 CR-01: a non-member POSTing or /test-ing a private-resolving endpoint gets the same 404 as a public one — no DNS oracle', async () => {
  /* stranger is the minted non-member (no memberships row). */
  for (const endpoint of ['https://private.test/send/oracle', 'https://public.test/send/oracle']) {
    const posted = await subscribe(stranger, endpoint, 'Stranger oracle');
    assert.equal(posted.status, 404, `non-member POST ${endpoint} — uniform workspace 404 (pre-fix private resolves 400: DNS oracle)`);
    assert.equal(posted.data.code, 'workspaceNotFound', `non-member POST ${endpoint} code`);
    const tested = await testSend(stranger, endpoint);
    assert.equal(tested.status, 404, `non-member /test ${endpoint} — uniform workspace 404 (pre-fix private resolves 400: DNS oracle)`);
    assert.equal(tested.data.code, 'workspaceNotFound', `non-member /test ${endpoint} code`);
  }
});

/* ------------------- (g) D-08/D-09: resolved-IP screening ------------------- */

test('LOW-07 D-08/D-09: registration POST and /test deny private resolved IPs; public allowed; DELETE stays unscreened', async () => {
  /* Runs as victim: the owner is at the 8-device cap from cell (b) and the
     budget-user exhausted its /test budget in cell (a); victim holds one row
     (cell c), has spare device slots and a /test budget with one call to
     spare after this cell (5 original + 4 gap-closure hostnames = 9 of 10). */
  const victimUserId = userByMail('hygiene-victim@test.local');
  const denied = [
    ['loop.test', 'https://loop.test/send/x'],
    ['private.test', 'https://private.test/send/x'],
    ['linklocal.test', 'https://linklocal.test/send/x'],
    ['ula.test', 'https://ula.test/send/x'],
    ['unspec.test', 'https://unspec.test/send/x'],
    /* Gap closure (WR-07): IPv4-mapped IPv6, CGNAT and 6to4 must deny like
       their plain IPv4/IPv6 twins — pre-fix ::ffff:127.0.0.1, ::ffff:10.x,
       100.64/10 and 2002::/16 pass deniedIp and reach loopback/private. */
    ['mapped-loop.test', 'https://mapped-loop.test/send/x'],
    ['mapped-private.test', 'https://mapped-private.test/send/x'],
    ['cgnat.test', 'https://cgnat.test/send/x'],
    ['six-to-four.test', 'https://six-to-four.test/send/x'],
  ];
  const rowsBefore = subs(victimUserId).length;
  for (const [host, endpoint] of denied) {
    const r = await subscribe(victim, endpoint, `Denied ${host}`);
    assert.equal(r.status, 400, `${host} registration refused`);
    assert.equal(r.data.code, 'invalidSubscription', `${host} registration code`);
  }
  assert.equal(subs(victimUserId).length, rowsBefore, 'denied registrations write no row');
  const pub = await subscribe(victim, 'https://public.test/send/victim-public', 'Public dev');
  assert.equal(pub.status, 200, 'a public resolved address is allowed');
  for (const [host, endpoint] of denied) {
    const r = await testSend(victim, endpoint);
    assert.equal(r.status, 400, `${host} /test refused`);
    assert.equal(r.data.code, 'invalidSubscription', `${host} /test code`);
  }
  const del = await victim.del(`/api/me/push-subscriptions?workspace=${ws.id}&endpoint=${encodeURIComponent('https://loop.test/send/x')}`);
  assert.equal(del.status, 200, 'DELETE keeps the synchronous pushEndpointOk check only — no DNS screening');
});

/* ------------------- (g2) WR-02 gap closure: fail-closed fake-DNS seam -------------------
   Red-first (Phase 188 plan 03): pre-fix an unmapped hostname falls back to
   the public 93.184.216.34 (screening silently disabled) and a trailing-dot
   hostname bypasses the keyed lookup into the same public fallback. Post-fix
   the map is fail-closed (unmapped = lookup-failed denial) and trailing-dot
   hostnames normalize to the map key. POST-only cells — victim's /test
   budget is 9/10 spent in cell (g). */

test('LOW-07 WR-02: an unmapped hostname is refused, trailing-dot private denied, trailing-dot public normalized — no public fallback', async () => {
  const unmapped = await subscribe(victim, 'https://unmapped.test/send/x', 'Unmapped');
  assert.equal(unmapped.status, 400, 'unmapped hostname refused — the map is fail-closed (pre-fix: public fallback answers 200)');
  assert.equal(unmapped.data.code, 'invalidSubscription', 'unmapped hostname code');
  const trailingPrivate = await subscribe(victim, 'https://loop.test./send/x', 'Trailing private');
  assert.equal(trailingPrivate.status, 400, 'trailing-dot private hostname denied (pre-fix: trailing dot bypasses the keyed map)');
  assert.equal(trailingPrivate.data.code, 'invalidSubscription', 'trailing-dot private code');
  const trailingPublic = await subscribe(victim, 'https://public.test./send/victim-public-dot', 'Public dot');
  assert.equal(trailingPublic.status, 200, 'trailing-dot public hostname normalizes to the mapped public key — not blanket-denied');
});

/* ------------------- (g3) WR-02: boot gate -------------------
   The fake-DNS seam is test-only: booting with PUSH_TEST_DNS_MAP set and
   PUSH_TEST_DNS_MODE !== '1' must exit non-zero with a PUSH_TEST_DNS_MAP
   error. Pre-fix the server boots normally — the red signal is the
   assert.fail on the resolved promise. startServer strips `undefined`
   override keys, so the spawned child has NO test-mode flag. */

test('LOW-07 WR-02: booting with PUSH_TEST_DNS_MAP but without PUSH_TEST_DNS_MODE=1 hard-fails', async () => {
  let rogue;
  try {
    rogue = await startServer({
      env: { PUSH_TEST_DNS_MODE: undefined, PUSH_TEST_DNS_MAP: '{"public.test":["93.184.216.34"]}' },
    });
  } catch (err) {
    assert.match(String(err?.message), /PUSH_TEST_DNS_MAP/, 'the boot failure names PUSH_TEST_DNS_MAP');
    assert.match(String(err?.message), /PUSH_TEST_DNS_MODE/, 'the boot failure states the PUSH_TEST_DNS_MODE=1 requirement');
    return;
  }
  if (rogue) await rogue.stop();
  assert.fail('the server booted with PUSH_TEST_DNS_MAP set but no explicit test mode (pre-fix behavior — the seam is fail-open)');
});

/* ------------------- (h) LOW-08 D-10/D-12: claim lease -------------------
   Red-first cells (Phase 188 plan 02): the three lease cells FAIL against
   the pre-fix server — the claimed_until column is absent (the withDb
   stamp update throws "no such column") and the claim UPDATE carries no
   lease predicate. Helpers mirror test/email-outbox.test.mjs:88-121:
   SQL-seeded email_outbox rows + the test-only serialized email-pass
   route (EMAIL_TEST_TOKEN, injected clock + send). In-process lease
   semantics only — emailDeliveryChain serializes passes; the cross-worker
   guarantee is the claim predicate itself (188-RESEARCH, OQ-1 note:
   the audit fingerprint's membership-revocation re-check is NOT here). */

const triggerEmailPass = (payload = {}) =>
  fetch(`${server.base}/api/internal/email-pass`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-email-token': TEST_TOKEN },
    body: JSON.stringify(payload),
  }).then(async r => ({ status: r.status, data: await r.json().catch(() => null) }));

function insertOutboxEmail(id, over = {}) {
  const row = {
    wsId: ws.id,
    dedup: `${id}-dedup`,
    kind: 'notif',
    recipient: `${id}@test.local`,
    ctx: JSON.stringify({ type: 'notif', to: `${id}@test.local` }),
    attempt: 0,
    status: 'pending',
    nextAt: null,
    createdAt: Date.now(),
    ...over,
  };
  /* F6 (run-2 audit): delivery revalidates workspace membership — register
     the synthetic recipient as a real member of its workspace. */
  withDb(server.dbPath, db => {
    const u = db.prepare('select id from users where email = ? collate nocase').get(row.recipient);
    let uidv = u?.id;
    if (!uidv) {
      uidv = `u-${id}`;
      db.prepare('insert into users (id, email, name, password_hash, created_at) values (?,?,?,?,?)').run(
        uidv,
        row.recipient,
        row.recipient,
        'x',
        row.createdAt,
      );
    }
    const m = db.prepare('select 1 from memberships where workspace_id = ? and user_id = ?').get(row.wsId, uidv);
    if (!m) db.prepare('insert into memberships (workspace_id, user_id, role, member_id) values (?,?,?,?)').run(row.wsId, uidv, 'member', `m-${id}`);
  });
  withDb(server.dbPath, db =>
    db
      .prepare(
        'insert into email_outbox (id, workspace_id, dedup_key, kind, recipient, ctx, attempt, status, next_attempt_at, created_at) values (?,?,?,?,?,?,?,?,?,?)',
      )
      .run(id, row.wsId, row.dedup, row.kind, row.recipient, row.ctx, row.attempt, row.status, row.nextAt, row.createdAt),
  );
  return row;
}

const outboxRow = id => withDb(server.dbPath, db => db.prepare('select * from email_outbox where id = ?').get(id));
const callsTo = (pass, to) => (Array.isArray(pass.data?.calls) ? pass.data.calls : []).filter(c => c.to === to);

test('LOW-08 lease (D-10): a held lease blocks the claim until it expires', async () => {
  const NOW = Date.now(); // fresh inside the cell — the 7-day purge never touches the fixture
  insertOutboxEmail('lease-held', { createdAt: NOW, nextAt: null });
  /* Pre-fix this stamp update throws "no such column: claimed_until" —
     the deterministic red signal for the missing lease column. */
  withDb(server.dbPath, db => db.prepare('update email_outbox set claimed_until = ? where id = ?').run(NOW + 120_000, 'lease-held'));
  const pass1 = await triggerEmailPass({ now: NOW, send: { ok: true } });
  assert.equal(pass1.status, 200, `pass1 ${pass1.status}`);
  assert.equal(callsTo(pass1, 'lease-held@test.local').length, 0, 'the held lease skips the row — zero sends');
  const held = outboxRow('lease-held');
  assert.equal(held.status, 'pending', 'the row stays pending under the held lease');
  assert.equal(held.attempt, 0, 'no attempt consumed under the held lease');
  const pass2 = await triggerEmailPass({ now: NOW + 120_001, send: { ok: true } });
  assert.equal(outboxRow('lease-held').status, 'delivered', 'the expired lease is claimed and delivered');
  assert.equal(callsTo(pass2, 'lease-held@test.local').length, 1, 'exactly one send after lease expiry');
});

test('LOW-08 lease (D-10/D-12): a failed attempt clears the lease so the backoff retry fires without waiting out the lease', async () => {
  const NOW = Date.now();
  insertOutboxEmail('lease-release', { createdAt: NOW + 1_000_000, nextAt: null });
  const failPass = await triggerEmailPass({ now: NOW + 1_000_000, send: { fail: 'smtp down' } });
  assert.equal(failPass.status, 200, `fail pass ${failPass.status}`);
  const row = outboxRow('lease-release');
  assert.equal(row.status, 'failed', 'the first attempt failed');
  assert.equal(row.attempt, 1, 'attempt bumped exactly once');
  assert.equal(row.claimed_until, null, 'the failure cleared the lease stamp');
  assert.ok(Number.isFinite(row.next_attempt_at), 'next_attempt_at is a finite backoff stamp');
  const retryPass = await triggerEmailPass({ now: row.next_attempt_at, send: { ok: true } });
  assert.equal(outboxRow('lease-release').status, 'delivered', 'the retry at next_attempt_at delivers — never gated by the 120 s lease');
  assert.equal(callsTo(retryPass, 'lease-release@test.local').length, 1, 'exactly one retry send');
});

test('LOW-08 lease (D-10): a terminal (dead) outcome clears the lease', async () => {
  const NOW = Date.now();
  /* attempt: 4 — the claim bumps to 5, the last attempt under the shared
     isDead policy, so the smtp failure lands the row dead. */
  insertOutboxEmail('lease-dead', { createdAt: NOW + 2_000_000, nextAt: null, attempt: 4 });
  const pass = await triggerEmailPass({ now: NOW + 2_000_000, send: { fail: 'smtp down' } });
  assert.equal(pass.status, 200, `dead pass ${pass.status}`);
  const row = outboxRow('lease-dead');
  assert.equal(row.status, 'dead', 'the fifth failed attempt lands dead');
  assert.equal(row.claimed_until, null, 'the dead outcome cleared the lease stamp');
});

/* ------------------- (i) 188 WR-02: in-transaction device cap -------------------
   Phase 190, red-first with the membership.test.mjs F15 precedent: the
   same-new-endpoint race is UNOBSERVABLE over HTTP on the SQLite backend —
   requests on separate sockets are parsed in separate macrotasks and Node
   dispatches a bodied pipelined request only after the previous body
   stream is consumed, so the second handler's pre-tx reads always land
   after the first tx commits (measured 200/200 pre-fix with both
   Promise.all and a single-write pipelined pair). The differential is
   therefore pinned at the source by the red-first static in-tx contract
   cell below (pre-fix: the tx keys on the pre-tx `existing` snapshot and
   created_at is derived outside the tx), while the two behavioral cells
   pin the observable invariant that must survive the fix: both race
   POSTs answer 200, exactly one row results, created_at is preserved on
   re-POST, and the cap is never exceeded. Fill helper uses a per-cell
   unique prefix so runs stay independent; no /test budget is spent here. */

const fillToSeven = async (cl, userId, prefix) => {
  const start = subs(userId).length;
  assert.ok(start <= 7, `${prefix}: the cell starts at or below seven rows (got ${start})`);
  let n = start;
  while (subs(userId).length < 7) {
    const r = await subscribe(cl, `https://push.example.com/send/${prefix}-${n}`, `Fill ${n}`);
    assert.equal(r.status, 200, `${prefix}: fill device ${n} registered`);
    n++;
    assert.ok(subs(userId).length <= 7, `${prefix}: the fill never exceeds seven rows`);
  }
  return subs(userId).length;
};

test('188 WR-02: concurrent same-new-endpoint POSTs at the cap both succeed with one row and preserved created_at', async () => {
  const budgetUserId = userByMail('hygiene-budget@test.local');
  await fillToSeven(budgetUser, budgetUserId, 'fill-budget');
  const raceEndpoint = 'https://push.example.com/send/race-same';
  const [a, b] = await Promise.all([subscribe(budgetUser, raceEndpoint, 'Race A'), subscribe(budgetUser, raceEndpoint, 'Race B')]);
  assert.equal(a.status, 200, `race POST A ${a.status}`);
  assert.equal(b.status, 200, `race POST B ${b.status}`);
  const rows = subs(budgetUserId);
  assert.equal(rows.length, 8, 'the user holds exactly the capped eight rows');
  const raced = rows.filter(r => r.endpoint === raceEndpoint);
  assert.equal(raced.length, 1, 'exactly one row exists for the raced endpoint');
  const createdAt = raced[0].created_at;
  await sleep(10);
  const repost = await subscribe(budgetUser, raceEndpoint, 'Race C');
  assert.equal(repost.status, 200, `sequential re-POST ${repost.status}`);
  const after = subs(budgetUserId).filter(r => r.endpoint === raceEndpoint);
  assert.equal(after.length, 1, 'the re-POST still leaves exactly one row');
  assert.equal(after[0].created_at, createdAt, 'the re-POST preserves the row created_at');
  assert.equal(after[0].label, 'Race C', 'the re-POST updates the label');
});

test('188 WR-02: concurrent distinct devices with one free slot never exceed the cap', async () => {
  const peerUserId = userByMail('hygiene-peer@test.local');
  await fillToSeven(peer, peerUserId, 'fill-peer');
  const [a, b] = await Promise.all([
    subscribe(peer, 'https://push.example.com/send/race-a', 'A'),
    subscribe(peer, 'https://push.example.com/send/race-b', 'B'),
  ]);
  const okCount = [a, b].filter(r => r.status === 200).length;
  const refused = [a, b].find(r => r.status === 409);
  assert.equal(okCount, 1, 'exactly one of the two concurrent POSTs succeeds');
  assert.equal(refused?.data.code, 'pushDeviceLimit', 'the other is the keyed device-cap refusal');
  assert.equal(subs(peerUserId).length, 8, 'the cap (8) is never exceeded');
});

test('188 WR-02: the push registration decides own-row and cap INSIDE db.tx (static in-tx contract, red-first)', () => {
  const source = fs.readFileSync(fileURLToPath(new URL('../server.js', import.meta.url)), 'utf8');
  /* The ordering contract stays pinned: workspace gate → own-scope existing
     read → foreign read → ownership refusal → DNS screen (only NEW) → tx. */
  const routeStart = source.indexOf("pathname === '/api/me/push-subscriptions' && method === 'POST'");
  assert.ok(routeStart !== -1, 'the push POST route moved — re-pin this slice');
  const route = source.slice(routeStart, source.indexOf("pathname === '/api/me/push-subscriptions' && method === 'DELETE'"));
  const at = needle => {
    const i = route.indexOf(needle);
    assert.ok(i !== -1, `the route lost "${needle}" — re-pin this slice`);
    return i;
  };
  const wsGate = at('pushSubscriptionWorkspace(req, res, user');
  const existingRead = at('from push_subscriptions where endpoint = ? and workspace_id = ? and user_id = ?');
  const foreignRead = at("from push_subscriptions where endpoint = ?'");
  const ownership = at('if (!existing && foreign)');
  const dnsScreen = at('resolveEndpointSafe');
  const txStart = at('await db.tx(async scope =>');
  assert.ok(
    wsGate < existingRead && existingRead < foreignRead && foreignRead < ownership && ownership < dnsScreen && dnsScreen < txStart,
    'the pre-tx ownership check and DNS screen keep their order before the tx (CR-01/IN-03)',
  );
  /* Red-first differential: pre-fix the route derives
     `const createdAt = existing?.created_at ?? t` from the PRE-TX snapshot
     and the tx body keys the cap count on `!existing`. Post-fix the tx
     reads `own` via scope.get inside the transaction, gates the count on
     `!own`, and derives created_at from `own?.created_at ?? t`. */
  assert.ok(!/const createdAt = existing\?\./.test(source), 'created_at is never derived from the pre-tx snapshot');
  const txEnd = route.indexOf("if (err?.code === 'pushDeviceLimit')", txStart);
  assert.ok(txEnd > txStart, 'the tx slice end moved — re-pin this slice');
  const tx = route.slice(txStart, txEnd);
  assert.match(
    tx,
    /scope\.get\('select created_at from push_subscriptions where endpoint = \? and workspace_id = \? and user_id = \?'/,
    'the tx reads the own row via scope.get INSIDE the transaction',
  );
  assert.match(tx, /if \(!own\) \{/, 'the cap count gates on the in-tx own-row truth, not the pre-tx snapshot');
  assert.match(tx, /for update/, 'the pg user-row lock runs inside the tx');
  assert.match(tx, /own\?\.created_at \?\? t/, 'the insert derives created_at from the in-tx own row');
});
