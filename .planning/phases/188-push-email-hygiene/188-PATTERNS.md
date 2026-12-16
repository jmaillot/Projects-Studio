# Phase 188: Push + Email Hygiene - Pattern Map

**Mapped:** 2026-12-16
**Files analyzed:** 12 change units across 8 tracked source/test files
**Analogs found:** 11 / 12 (1 conditional client/locale change)

> All analog paths below are git-tracked source (`git ls-files -- <path>` verified for
> `server.js`, `webhook-ssrf.js`, `db-adapter.mjs`, `test/*.mjs`, `src/locales/en.json`, `src/core/push.js`).
> `server.js` is split into change-units below because each change site has a different role/data flow
> and a different in-file precedent.

## File Classification

| New/Modified File (change unit) | Role | Data Flow | Closest Analog | Match Quality |
|---------------------------------|------|-----------|----------------|---------------|
| `server.js` — push routes GET/POST/DELETE/`/test` (`8902-9015`) | route | request-response | same file sibling routes `8902-9015` + budget precedent `13529-13533` | exact (in-file) |
| `server.js` — `pushEndpointOk` / new `resolveEndpointSafe` DNS guard (`3088-3092`) | utility | request-response (DNS lookup) | `webhook-ssrf.js:31-59` `ssrfOk` + `server.js:4365-4367` `webhookTestLookup` | exact |
| `server.js` — `sendPushFor` send call (`3203-3272`) | service | event-driven (fan-out) | same function `3252-3266` + `webhook-ssrf.js` pinned-fetch option idiom | exact (in-file) |
| `server.js` — doc-PUT post-commit fan-out (`14040-14056`) | route/service boundary | event-driven post-commit | email twin `14047` and webhook twin `14056` | exact (in-file) |
| `server.js` — `deliverEmail` / `emailFailDelivery` claim (`4208-4276`) | service | CRUD (conditional UPDATE claim) | same function `4231-4239` + existing attempt-CAS | exact (in-file) |
| `server.js` — `email_outbox` SCHEMA + boot `adapterEnsureColumn` (`832-846`, `1274-1309`) | migration/config | DDL | `sessions.last_seen_at` ensure at `1279`; `webhook_deliveries.ctx` at `1308` | exact (in-file) |
| `db-adapter.mjs` — `SQLITE_SCHEMA` mirror (`399-413`) + `PG_EPOCH_COLUMNS` (`592-605`) | migration/config | DDL | same file mirror of `email_outbox` + epoch set | exact (in-file) |
| `src/locales/{en,fr,es,de,nl}.json` — optional `err.pushDeviceLimit` (D-03 discretion) | config | i18n catalogue | `err.pushEndpointOwned` at line 1760 in all 5 catalogues | exact |
| `test/push-email-hygiene.test.mjs` (new) | test | integration (real server) | `test/push-server.test.mjs` + `test/email-outbox.test.mjs` + `test/doc-put-merge-integrity.test.mjs` | exact |
| `test/push-server.test.mjs` — sink module + `f6` assertions (`215-241`, `438-467`) | test | integration (sink seam) | same file sink + `f6` | exact (in-file) |
| `test/db-adapter.test.mjs` — schema mirror/epoch assertions (`244-306`) | test | unit | same file existing mirror + epoch tests | exact (in-file) |
| `src/core/push.js` — optional specific device-cap error mapping (`236-241`) | component/utility | CRUD client | same file POST handling | role-match (conditional, D-03 discretion) |

## Pattern Assignments

### `server.js` — push routes (route, request-response; MED-07 D-01/D-03, LOW-05 D-07, LOW-07 D-08)

**Analog:** in-file push routes `server.js:8902-9015`; budget precedent `server.js:13529-13533`.

**Route guard ladder / fail shape** (`server.js:8989-8996`):
```js
if (pathname === '/api/me/push-subscriptions/test' && method === 'POST') {
  const user = await requireUser(req, res);
  if (!user) return;
  if (!sameOrigin(req)) return fail(res, 403, 'crossOriginRejected', 'Cross-origin request rejected');
  if (!PUSH.enabled) return fail(res, 404, 'pushUnavailable', 'Browser push is not configured');
  const body = await readJson(req).catch(() => null);
  const endpoint = body?.endpoint;
  if (!pushEndpointOk(endpoint)) return fail(res, 400, 'invalidSubscription', 'Invalid push subscription');
```

**Budget precedent to copy** (`server.js:13529-13533`):
```js
/* D-89-22/OQ5: the streaming cost is the resource being guarded — a
   refused attempt still consumed a try. */
if (tooMany(`backupdownload|${user.id}`, 10, 15 * 60 * 1000)) {
  return fail(res, 429, 'tooManyAttempts', 'Too many attempts. Try again later.');
}
```
→ D-01 inserts `if (tooMany(\`pushtest|${user.id}\`, 10, 15 * 60 * 1000)) return fail(res, 429, 'tooManyAttempts', 'Too many attempts. Try again later.');` right after the `PUSH.enabled` gate and before `readJson` (`server.js:8993-8994`).

**Membership gate + oracle 404 to alter** (`server.js:8997-9014`):
```js
const ws = await pushSubscriptionWorkspace(req, res, user, body?.workspace);
if (!ws) return;
const membership = await db.get('select member_id from memberships where workspace_id = ? and user_id = ?', [ws.id, user.id]);
if (!membership) return fail(res, 404, 'workspaceNotFound', 'Workspace not found');
const row = await db.get('select endpoint from push_subscriptions where workspace_id = ? and user_id = ? and endpoint = ?', [ws.id, user.id, endpoint]);
if (!row) return fail(res, 404, 'notFound', 'Not found');
...
await sendPushFor(ws, nextDoc, [testNotif], true, endpoint);
return json(res, 200, { ok: true });
```
→ D-07 drops the `row` lookup + 404 (`9001-9002`); keep membership 404, probe, `sendPushFor`, and uniform `200 {ok:true}`.

**GET projection to trim** (`server.js:8908-8912`):
```js
const rows = await db.all(
  'select endpoint, label, created_at, last_seen_at from push_subscriptions where workspace_id = ? and user_id = ? order by created_at',
  [ws.id, user.id],
);
return json(res, 200, { subscriptions: rows });
```
→ drop `last_seen_at` from the select list (column stays in DB).

**POST existing/foreign lookups + insert (D-03 cap goes here)** (`server.js:8947-8963`):
```js
const existing = await db.get('select workspace_id, user_id, created_at from push_subscriptions where endpoint = ? and workspace_id = ? and user_id = ?', [
  endpoint,
  ws.id,
  user.id,
]);
const foreign = await db.get('select user_id from push_subscriptions where endpoint = ?', [endpoint]);
if (!existing && foreign) {
  return fail(res, 409, 'pushEndpointOwned', 'Push endpoint belongs to another member');
}
const createdAt = existing?.created_at ?? t;
await db.run(
  'insert or replace into push_subscriptions (workspace_id, user_id, endpoint, p256dh, auth, label, created_at, last_seen_at) values (?,?,?,?,?,?,?,?)',
  [ws.id, user.id, endpoint, keys.p256dh, keys.auth, label, createdAt, t],
);
return json(res, 200, { ok: true });
```
→ cap check only when `!existing`, after the foreign 409, before the insert (`count(*)` scoped on `(workspace_id, user_id)`).

**Pitfall anchors:** DELETE (`8967-8979`) keeps the sync `pushEndpointOk` only — no DNS screen there. `pushEndpointOk` stays synchronous (`server.js:3091`).

---

### `server.js` — resolved-IP screening helper (utility, request-response; LOW-07 D-08)

**Analog:** `webhook-ssrf.js:20-59` (already imported at `server.js:90`: `import { ssrfOk, pinnedFetch } from './webhook-ssrf.js';`) and `server.js:4365-4367` test lookup seam.

**ssrfOk contract to reuse** (`webhook-ssrf.js:23-58`):
```js
function deniedIp(ip) {
  if (net.isIPv4(ip)) {
    const [a, b] = ip.split('.').map(Number);
    return a === 127 || a === 10 || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) || (a === 169 && b === 254) || a === 0;
  }
  return /^(::1|f[cd]|fe[89ab])/i.test(ip) || ip === '::';
}

export async function ssrfOk(urlStr, { lookup } = {}) {
  const resolve = lookup || dns.lookup;
  let url;
  try {
    url = new URL(urlStr);
  } catch {
    return { ok: false, reason: 'unparseable-url' };
  }
  if (url.protocol !== 'https:') return { ok: false, reason: 'https-only' };
  let resolved;
  try {
    resolved = await resolve(url.hostname, { all: true, verbatim: true });
  } catch (err) {
    return { ok: false, reason: `lookup-failed: ${err?.code || err?.message || 'error'}` };
  }
  const addresses = (Array.isArray(resolved) ? resolved : []).map(entry => (typeof entry === 'string' ? entry : entry?.address)).filter(Boolean);
  if (!addresses.length) return { ok: false, reason: 'no-addresses' };
  const bad = addresses.find(ip => deniedIp(ip));
  if (bad) return { ok: false, reason: `denied-ip: ${bad}` };
  return { ok: true, addresses };
}
```

**Test-DNS seam precedent to mirror** (`server.js:4365-4367`):
```js
function webhookTestLookup(map) {
  return async hostname => (map?.[hostname] || ['93.184.216.34']).map(a => ({ address: a, family: a.includes(':') ? 6 : 4 }));
}
```
→ add a boot-read, env-gated lookup map (e.g. `PUSH_TEST_DNS_MAP`) with the same `93.184.216.34` default for unmapped hostnames so existing `https://push.example.com/...` tests stay green offline; production unset → `ssrfOk(endpoint)` uses real `dns.lookup`.

**Existing sync endpoint check** (`server.js:3088-3092`):
```js
const PUSH_ENDPOINT_MAX = 2048;
const PUSH_KEY_MAX = 512;
const PUSH_LABEL_MAX_BYTES = 200;
const pushEndpointOk = s => typeof s === 'string' && s.length > 0 && s.length <= PUSH_ENDPOINT_MAX && /^https:\/\//.test(s);
const pushKeyOk = s => typeof s === 'string' && s.length > 0 && s.length <= PUSH_KEY_MAX && /^[A-Za-z0-9_-]+$/.test(s);
```
→ new async `resolveEndpointSafe(endpoint)` next to `pushEndpointOk`, called from POST (`after 8928`) and `/test` (`after 8996`), returning `400 invalidSubscription` on `!ok`.

---

### `server.js` — `sendPushFor` timeout (service, event-driven fan-out; MED-07 D-02, D-13)

**Analog:** in-file send loop `server.js:3203-3272`.

**Send call to bound** (`server.js:3243-3266`):
```js
const send = pushSender || webpush.sendNotification.bind(webpush);
/* D-14: one push per notif row per subscribed device — no aggregation. */
const rows = onlyEndpoint
  ? await db.all('select * from push_subscriptions where workspace_id = ? and user_id = ? and endpoint = ?', [
      wsRow.id,
      authority.get(n.to)?.user_id || n.to,
      onlyEndpoint,
    ])
  : await db.all('select * from push_subscriptions where workspace_id = ? and user_id = ?', [wsRow.id, authority.get(n.to)?.user_id || n.to]);
for (const row of rows) {
  try {
    await send({ endpoint: row.endpoint, keys: { p256dh: row.p256dh, auth: row.auth } }, payload);
    await db.run('update push_subscriptions set last_seen_at = ? where endpoint = ?', [now(), row.endpoint]);
  } catch (err) {
    if (err?.statusCode === 404 || err?.statusCode === 410) {
      await db.run('delete from push_subscriptions where endpoint = ?', [row.endpoint]);
    } else {
      logWarn(`push send ${n.id} → ${String(row.endpoint).slice(0, 48)}: ${err.message}`);
    }
  }
}
```
→ add `const PUSH_SEND_TIMEOUT_MS = 10_000;` near `PUSH_*` constants (`3192-3194`) and pass `{ timeout: PUSH_SEND_TIMEOUT_MS }` as third argument at `3254`. Do not alter the 404/410 sweep or per-notif try/catch (`3214-3270`).

**PUSH_SINK_MODULE init seam** (`server.js:3104-3113`) — the seam the deadline delivery test stubs:
```js
if (process.env.PUSH_SINK_MODULE) {
  try {
    pushSender = (await import(process.env.PUSH_SINK_MODULE)).sendNotification || null;
  } catch (err) {
    logWarn(`push: PUSH_SINK_MODULE unavailable (${err.message}) — using the real push sender`);
  }
}
```

---

### `server.js` — doc-PUT push fan-out detach (route/service boundary, post-commit; LOW-06 D-04)

**Analog:** `server.js:14040-14056` — email and webhook twins.

```js
{
  const { row, storedDoc, next, storedFileIds, keptFileIds, newNotifs, t, webhookClaims, emailClaims } = outcome;
  logDocChanges(row, storedDoc, next, ctx.user?.name || ctx.user?.email || 'unknown');
  /* POL-02 (Phase 68, D-04): email claims committed with the doc — the
     delivery pass fires POST-COMMIT and is never awaited into the
     response (webhook twin below, T-67-04). ... */
  if (emailClaims) runEmailDeliveryPass().catch(err => logWarn(`email post-commit pass: ${err.message}`));
  if (PUSH.enabled && newNotifs.length) await sendPushFor(row, next, newNotifs);
  if (webhookClaims) runWebhookDeliveryPass().catch(err => logWarn(`webhook post-commit pass: ${err.message}`));
```
→ line `14051` becomes `sendPushFor(row, next, newNotifs).catch(err => logWarn(\`push post-commit fan-out: ${err.message}\`))` (drop `await`).

**Reminder-loop site** (`server.js:3587-3590`) is already post-commit detached but still awaits:
```js
if (PUSH.enabled) {
  const nextDoc = JSON.parse((await db.get('select doc from workspaces where id = ?', [ws.id])).doc);
  await sendPushFor(ws, nextDoc, [notif]);
}
```
→ leave unchanged unless planner chooses otherwise; D-02 timeout bounds it.

---

### `server.js` — `deliverEmail` lease claim (service, CRUD claim; LOW-08 D-10..D-12)

**Analog:** in-file `deliverEmail` + `emailFailDelivery` (`server.js:4208-4276`).

**Current claim + outcome writes** (`server.js:4230-4275`):
```js
async function deliverEmail(d, atMs, sendFn) {
  const claimed = await db.run('update email_outbox set attempt = attempt + 1 where id = ? and attempt = ? and status in (?, ?)', [
    d.id,
    d.attempt,
    'pending',
    'failed',
  ]);
  if (!claimed.changes) return { skipped: 1 };
  const newAttempt = d.attempt + 1;
  ...
  if (!ctx || typeof ctx !== 'object' || !ctx.type) {
    await db.run("update email_outbox set status = 'dead', last_error = ? where id = ?", ['malformed ctx', d.id]);
    return { dead: 1 };
  }
  ...
  try {
    await send(type, args);
    await db.run("update email_outbox set status = 'delivered', delivered_at = ?, last_status_code = null, last_error = '' where id = ? and attempt = ?", [
      atMs,
      d.id,
      newAttempt,
    ]);
    return { delivered: 1 };
  } catch (err) {
    logWarn(`email delivery ${d.id} → ${d.recipient}: ${err?.message || err}`);
    return await emailFailDelivery(d, newAttempt, atMs, `${err?.name || 'Error'}: ${err?.message}`);
  }
}
```
**Failure write-back** (`server.js:4208-4225`):
```js
async function emailFailDelivery(d, newAttempt, atMs, errorText) {
  const lastError = String(errorText || '').slice(0, 500);
  if (isDead(newAttempt)) {
    await db.run("update email_outbox set status = 'dead', last_status_code = null, last_error = ?, next_attempt_at = null where id = ? and attempt = ?", [
      lastError,
      d.id,
      newAttempt,
    ]);
    return { dead: 1 };
  }
  await db.run("update email_outbox set status = 'failed', next_attempt_at = ?, last_status_code = null, last_error = ? where id = ? and attempt = ?", [
    nextAttemptMs({ attempt: d.attempt, now: atMs }),
    lastError,
    d.id,
    newAttempt,
  ]);
  return { failed: 1 };
}
```

→ Target shape (RESEARCH §Pattern 6): `EMAIL_CLAIM_LEASE_MS = 2 * 60 * 1000`; claim UPDATE adds `claimed_until = ?` and `and (claimed_until is null or claimed_until <= ?)` (`atMs + LEASE_MS`, `atMs`); clear `claimed_until = null` in delivered update (`4266`), malformed dead update (`4249`), and both `emailFailDelivery` updates (`4211`, `4218`). `atMs` is injected (`server.js:4305`) and `emailDeliveryChain` serializes passes (`4294-4302`).

---

### `server.js` + `db-adapter.mjs` — schema & epoch widening (migration/config, DDL; LOW-08 D-11)

**Analog:** `email_outbox` DDL mirrors and `PG_EPOCH_COLUMNS` in `db-adapter.mjs`.

**Mirror pair to update in one commit** — `server.js:832-846`:
```sql
  create table if not exists email_outbox (
    id               text primary key,
    workspace_id     text not null,
    dedup_key        text not null unique,
    kind             text not null,
    recipient        text not null,
    ctx              text not null default '',
    attempt          integer not null default 0,
    status           text not null default 'pending',
    next_attempt_at  integer,
    last_status_code integer,
    last_error       text not null default '',
    created_at       integer not null,
    delivered_at     integer
  );
```
and `db-adapter.mjs:399-413` (identical columns; append `claimed_until integer` to both, before closing paren).

**PG epoch widening** (`db-adapter.mjs:588-605`):
```js
const PG_EPOCH_COLUMNS = new Set([
  'created_at',
  'updated_at',
  'expires_at',
  'last_seen_at',
  'last_login_at',
  'used_at',
  'next_attempt_at',
  'delivered_at',
  'next_run_at',
  'started_at',
  'finished_at',
  'claimed_at', // Phase 89 (89-02, D-89-31): restore_lock claim stamp
]);
```
→ add `'claimed_until'`. `pgSchemaVariant()` rewrites matching `integer` lines to `bigint` (`db-adapter.mjs:607-617`).

**Boot ensure precedent** (`server.js:1274-1308`):
```js
await adapterEnsureColumn('users', 'locale', 'text');
await adapterEnsureColumn('sessions', 'label', 'text');
await adapterEnsureColumn('sessions', 'ip', 'text');
await adapterEnsureColumn('sessions', 'last_seen_at', 'integer');
...
await adapterEnsureColumn('webhook_deliveries', 'ctx', "text not null default ''");
```
→ `await adapterEnsureColumn('email_outbox', 'claimed_until', 'integer');` near the end of the boot wave. Note `ensureColumn` pg branch (`db-adapter.mjs:1091-1099`) runs `alter table ... add column ... ${def}` verbatim — see Pitfall 3/OQ-4 re: pg `integer` overflow if `def` is `'integer'`.

**Push table schema** (`server.js:719-728` / `db-adapter.mjs:322-331`) — no change needed for D-03 (cap enforced at route insert, not DDL).

---

### `src/locales/{en,fr,es,de,nl}.json` — optional error key (config, i18n; D-03 discretion)

**Analog:** `err.pushEndpointOwned` at line `1760` in all five catalogues:
- `src/locales/en.json:1760`: `"err.pushEndpointOwned": "This device is already subscribed under another member or workspace.",`
- `fr.json:1760`, `es.json:1760`, `de.json:1760`, `nl.json:1760` — same key position in every file.

Nearby existing push keys in `src/locales/en.json:1760-1766`:
```json
  "err.pushEndpointOwned": "This device is already subscribed under another member or workspace.",
  "err.pushSubscribeFailed": "Could not subscribe this device to push — try again or check the server configuration.",
  "err.pushUnavailable": "Browser push is not configured",
  "err.invalidSubscription": "Invalid push subscription",
  ...
  "err.tooManyAttempts": "Too many attempts. Try again later.",
```
→ If D-03 picks a new key (`err.pushDeviceLimit`), add all 5 catalogues in the same commit (parity tests enforce). Alternative: reuse `tooManyAttempts` (no locale change).

**Client (conditional)** `src/core/push.js:236-241`:
```js
const r = await call('POST', '/api/me/push-subscriptions', body);
if (!r.ok) return { ok: false, code: 'subscribe' };
return { ok: true, endpoint: sub.endpoint };
} catch {
  /* subscribe can reject (no SW, bad key, browser refusal): honest refusal */
  return { ok: false, code: 'error' };
```
→ any non-ok POST already collapses to generic `subscribe` toast; surfacing `pushDeviceLimit` requires a client change (discretion, not locked).

---

### `test/push-email-hygiene.test.mjs` (new) — integration suite

**Analogs:** `test/push-server.test.mjs` (sink seam, `f6` harness), `test/email-outbox.test.mjs` (clock/send-injected pass + `insertEmail`), `test/doc-put-merge-integrity.test.mjs` (MED-08 pin pattern), `test/backup-download.test.mjs:224-240` (budget test shape).

**Harness startup** (`test/push-server.test.mjs:37-47`):
```js
before(async () => {
  tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'projects-push-'));
  server = await startServer({ dataDir: tempDir, env: { MASTER_KEY: 'projects-push-key' } });
  const me = await signup(server.base, { name: 'Owner', email: 'push-owner@test.local', password: PASSWORD });
  ...
});
```
`startServer` merges `env` into the spawned process (`test/helpers/server.mjs:48-73`, line 60: `const finalEnv = { ...process.env, ...BASE_ENV, PORT: ..., DATA_DIR: dir, ...env, DB_PATH: ... }`) → set `PUSH_TEST_DNS_MAP` here.

**Sink module generator** (`test/push-server.test.mjs:215-241`):
```js
async function sinkServer() {
  if (sink) return sink;
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'projects-push-fanout-'));
  const sinkPath = path.join(dir, 'push-sink.mjs');
  fs.writeFileSync(
    sinkPath,
    [
      "import fs from 'node:fs';",
      'export async function sendNotification(sub, payload) {',
      '  fs.appendFileSync(process.env.PUSH_SINK_LOG, JSON.stringify({ endpoint: sub.endpoint, payload: JSON.parse(payload), octets: Buffer.byteLength(payload, "utf8") }) + "\\n");',
      '  const code = /#fail(\\d+)$/.exec(sub.endpoint);',
      "  if (code) { const e = new Error('mock push failure'); e.statusCode = Number(code[1]); e.name = 'WebPushError'; throw e; }",
      "  if (/#failnet$/.test(sub.endpoint)) throw new Error('network unreachable');",
      '}',
    ].join('\n'),
  );
  sink = await startServer({
    dataDir: dir,
    env: {
      MASTER_KEY: 'push-fanout-key',
      PUSH_SINK_MODULE: sinkPath,
      PUSH_SINK_LOG: path.join(dir, 'sends.jsonl'),
      REMINDER_TEST_TOKEN: SINK_TOKEN,
    },
  });
  return sink;
}
```
→ extend signature to `(sub, payload, options)`, record `timeout: options?.timeout ?? null`, add `#delay<ms>` and `#hang` (reject when numeric `options.timeout` present; never resolve when absent) per RESEARCH Code Example §8. Reuse same file's helpers: `subscribe` (`324-329`), `putNotifAs` / `addSinkMember` (`306-322`), `sinkSends` (`206-211`), `sinkRows` (`212-213`).

**Email-pass trigger + row helpers** (`test/email-outbox.test.mjs:88-120`):
```js
const trigger = (payload = {}, srv = server) =>
  fetch(`${srv.base}/api/internal/email-pass`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-email-token': TOKEN },
    body: JSON.stringify(payload),
  }).then(async r => ({ status: r.status, data: await r.json().catch(() => null) }));

function insertEmail(id, over = {}) {
  const row = { wsId: ws.id, dedup: `${id}-dedup`, kind: 'notif', recipient: 'to@test.local',
    ctx: JSON.stringify({ type: 'notif', to: 'to@test.local' }), attempt: 0, status: 'pending',
    nextAt: null, createdAt: NOW, ...over };
  withDb(server.dbPath, db =>
    db.prepare(
      'insert into email_outbox (id, workspace_id, dedup_key, kind, recipient, ctx, attempt, status, next_attempt_at, created_at) values (?,?,?,?,?,?,?,?,?,?)',
    ).run(id, row.wsId, row.dedup, row.kind, row.recipient, row.ctx, row.attempt, row.status, row.nextAt, row.createdAt),
  );
  return row;
}
```
Server env for MAILER-enabled pass (`test/email-outbox.test.mjs:32-43`): `EMAIL_TEST_TOKEN`, `SMTP_HOST: '127.0.0.1'`, `SMTP_PORT: '1'`, `SMTP_REQUIRE_TLS: 'false'`, `MAIL_FROM`, `APP_URL`. `now`/`send` injection route: `server.js:7874-7888` (`calls`, `send: { fail }`).

**Budget test shape** (`test/backup-download.test.mjs:224-240`):
```js
test('the throttle: ten refused attempts consume the budget — the 11th call is 429 tooManyAttempts', async () => {
  const server = await startServer({});
  try {
    ...
    for (let i = 0; i < 10; i++) {
      const r = await plain.get('/api/backup/download?runId=x');
      assert.equal(r.status, 403, `call ${i + 1} refused with the capability gate`);
    }
    const eleventh = await plain.get('/api/backup/download?runId=x');
    assert.equal(eleventh.status, 429);
    assert.equal(eleventh.data.code, 'tooManyAttempts');
  } finally {
    await server.stop();
  }
});
```
→ for `/test`, use fresh server/user per budget test (budget Map is per-process); consume the 10 allowed tries with unknown endpoints (now 200 no-send per D-07), assert 11th is 429.

**MED-08 pin test shape** (`test/doc-put-merge-integrity.test.mjs:71-102`):
```js
async function putDoc(cl, slug, mutate) {
  const read = await cl.get(`/api/workspaces/${slug}`);
  assert.equal(read.status, 200, `doc read ${read.status}`);
  const doc = read.data.doc;
  mutate(doc);
  return cl.put(`/api/workspaces/${slug}`, { revision: read.data.revision, doc });
}
function addMembership(wsId, email, role, memberId) {
  withDb(server.dbPath, db => {
    const uid = db.prepare('select id from users where email = ?').get(email).id;
    db.prepare('insert into memberships (workspace_id, user_id, role, member_id) values (?,?,?,?)').run(wsId, uid, role, memberId);
  });
}
```
Plus second real account signup+login (`test/doc-put-merge-integrity.test.mjs:43-56`, 62-69) → PUT a forged `by`; assert push payload title (`server.js:3233`) contains actor name, email outbox `ctx.by` (`server.js:3362`, stored at `3376-3384`) equals actor name, and forged name absent. Pin tests are green pre-fix by design (D-05/D-06).

**Attribution block under pin** (`server.js:2880-2890`):
```js
if (Array.isArray(nextData.notifs)) {
  nextData.notifs = nextData.notifs
    .filter(n => n && typeof n.id === 'string' && n.id)
    .map(n => {
      const prev = storedNotifById.get(n.id);
      if (prev) return { ...prev, read: typeof n.read === 'boolean' ? n.read : prev.read === true };
      if (!memberIds.has(n.to)) return null;
      return { ...n, by: memberId };
    })
    .filter(Boolean);
}
```

---

### `test/push-server.test.mjs` — update sink module + `f6` contract (test)

**Analog:** in-file lines `215-241` (shown above) and `438-467`.

**Assertions that flip 404 → 200 under D-07** (`test/push-server.test.mjs:456-467`):
```js
const sneak = await stranger.post(`/api/me/push-subscriptions/test?workspace=${fx.ws.id}`, { endpoint: 'https://push.example.com/send/f6-owner' });
assert.equal(sneak.status, 404, 'non-member no-oracle');
const peer = await fx.client.post(`/api/me/push-subscriptions/test?workspace=${fx.ws.id}`, { endpoint: 'https://push.example.com/send/f6-peer' });
// f6-peer is the PEER's row — the caller (owner) does not own it → 404, no send.
assert.equal(peer.status, 404, 'another user row is not addressable');
assert.equal(sinkSends().length, before + 1, 'no extra sends from the rejected attempts');
// Unknown endpoint → 404, no send.
const missing = await fx.client.post(`/api/me/push-subscriptions/test?workspace=${fx.ws.id}`, { endpoint: 'https://push.example.com/send/f6-none' });
assert.equal(missing.status, 404);
```
→ stranger stays 404; peer and missing become `200 {ok:true}` with no extra send; add `assert.deepEqual(peer.data, { ok: true })` if planner wants contract pin.

**GET test unaffected** (`test/push-server.test.mjs:88-97`): asserts endpoint presence and absence of `p256dh`, no `last_seen_at` assertion → dropping the field is safe. The `last_seen_at` assertions at `111` / `406-414` read via `subs()` / `sinkRows()` direct DB, not the API.

**Existing `re-POST replaces` test** (`99-112`) and `DELETE` test (`136-151`) constrain D-03: cap must not count replacements; DELETE stays sync.

---

### `test/db-adapter.test.mjs` — mirror + epoch assertions (test, unit)

**Analog:** `test/db-adapter.test.mjs:244-306`.

```js
test('SQLITE_SCHEMA mirror stays identical to server.js SCHEMA modulo comments/whitespace', () => {
  assert.ok(SERVER_SCHEMA, 'server.js must declare a `const SCHEMA = \\`...\\`` template');
  const normalize = sql => sql.replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/\s+/g, ' ').trim();
  const expected = `${normalize(SERVER_SCHEMA)} create unique index if not exists workspaces_slug_idx on workspaces(slug);`;
  assert.equal(normalize(adapter.SQLITE_SCHEMA), expected, 'the adapter mirror drifted from server.js SCHEMA');
});
```
```js
test('pgSchemaVariant: epoch-ms columns become bigint; booleans/counters stay integer; doc stays text (D-11)', () => {
  const variant = adapter.pgSchemaVariant();
  assert.match(variant, /created_at\s+bigint not null/);
  assert.match(variant, /expires_at\s+bigint not null/);
  assert.match(variant, /last_seen_at bigint/);
  ...
});
```
→ existing tests pass once both schemas match and `claimed_until` is in `PG_EPOCH_COLUMNS`; planner may add `assert.match(variant, /claimed_until\s+bigint/)` as the schema regression.

## Shared Patterns

### Route error envelope
**Source:** `server.js:7335-7351`
**Apply to:** all new/changed push route refusals (429 budget, 400 screening, 409 device cap).
```js
function json(res, status, body) {
  const payload = body === undefined ? '' : JSON.stringify(body);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'Content-Length': Buffer.byteLength(payload),
  });
  res.end(payload);
}

function fail(res, status, code, message, extra) {
  return json(res, status, { error: message, code, ...extra });
}
```

### In-memory throttle
**Source:** `server.js:7710-7721`
**Apply to:** `/test` route D-01.
```js
const attempts = new Map();
function tooMany(key, max = 10, windowMs = 15 * 60 * 1000) {
  const t = now() + throttleClockSkew;
  const row = attempts.get(key);
  if (!row || t > row.reset) {
    attempts.set(key, { n: 1, reset: t + windowMs });
    if (attempts.size > 5000) for (const [k, v] of attempts) if (t > v.reset) attempts.delete(k);
    return false;
  }
  row.n += 1;
  return row.n > max;
}
```

### Post-commit fire-and-forget
**Source:** `server.js:14047` and `server.js:14056`
**Apply to:** doc-PUT push fan-out D-04.
```js
if (emailClaims) runEmailDeliveryPass().catch(err => logWarn(`email post-commit pass: ${err.message}`));
if (webhookClaims) runWebhookDeliveryPass().catch(err => logWarn(`webhook post-commit pass: ${err.message}`));
```

### Additive column migration (dual backend)
**Source:** `db-adapter.mjs:1091-1103`; boot call style `server.js:1274-1308`
**Apply to:** `email_outbox.claimed_until` D-11.
```js
export async function ensureColumn(table, name, def) {
  if (backendKind === 'pg') {
    const { rows } = await pool.query(
      `select column_name from information_schema.columns
       where table_schema = current_schema() and table_name = $1 and column_name = $2`,
      [table, name],
    );
    if (!rows.length) await pool.query(`alter table ${table} add column ${name} ${def}`);
    return;
  }
  const cols = sqlite.prepare(`pragma table_info(${table})`).all();
  if (!cols.some(c => c.name === name)) sqlite.exec(`alter table ${table} add column ${name} ${def}`);
}
```
**Caveat:** the pg branch takes `def` verbatim — see Pitfall 3/OQ-4 (`'integer'` on pg overflows epoch-ms; fresh pg schema gets `bigint` via `PG_EPOCH_COLUMNS`).

### Test harness + account helpers
**Source:** `test/helpers/server.mjs:48-73` (`startServer`), `test/push-server.test.mjs:37-47`, `test/doc-put-merge-integrity.test.mjs:62-69`
**Apply to:** new `test/push-email-hygiene.test.mjs`.
```js
export async function startServer({ dataDir = null, env = {}, port = null, seedOperator = true } = {}) {
  ...
  const finalEnv = { ...process.env, ...BASE_ENV, PORT: String(boundPort), DATA_DIR: dir, ...env, DB_PATH: path.join(dir, 'projects.db') };
  ...
  const child = spawn(process.execPath, ['server.js'], { cwd: ROOT, env: finalEnv, stdio: ['ignore', 'pipe', 'pipe'] });
```
- `signup` is throttled (~5/hour/IP) — mint accounts once per suite, reuse login (`test/doc-put-merge-integrity.test.mjs:62`).
- `withDb(server.dbPath, db => ...)` for direct SQLite seeds/assertions (`test/push-server.test.mjs:32-35`, `test/email-outbox.test.mjs:118`).
- Real second member: `signup` + `login` + insert into `memberships` (`test/email-outbox.test.mjs:60-69`).

### Existing email-pass test driver
**Source:** `server.js:7874-7888`
**Apply to:** LOW-08 lease tests (clock + send injection, deterministic, zero SMTP).
```js
if (pathname === '/api/internal/email-pass' && method === 'POST') {
  if (!process.env.EMAIL_TEST_TOKEN || !passTokenOk(req.headers['x-email-token'], process.env.EMAIL_TEST_TOKEN)) {
    return fail(res, 404, 'notFound', 'Not found');
  }
  const body = await readJson(req).catch(() => ({}));
  const calls = [];
  const sendFn = body?.send
    ? async (type, args) => {
        calls.push({ type, ...args });
        if (body.send.fail) throw new Error(body.send.fail);
      }
    : undefined;
  const pass = await runEmailDeliveryPass({ now: body?.now, send: sendFn });
  return json(res, 200, { ...pass, calls });
}
```

## No Analog Found

| File / change unit | Role | Data Flow | Reason |
|--------------------|------|-----------|--------|
| (none blocking) | — | — | Every new mechanism maps onto an existing in-repo seam. |

**Conditional / discretion items** (not blocking, planner decides):
- `err.pushDeviceLimit` locale key ×5 — no analog for this exact key, but exact insertion/format precedent at `src/locales/en.json:1760` (`err.pushEndpointOwned`), mirrored in `fr/es/de/nl.json:1760`.
- Client surfacing of the cap refusal in `src/core/push.js:236-241` — currently collapses all non-ok POSTs to `code: 'subscribe'`; only needed if the planner chooses a dedicated error key rather than reusing an existing one.

**Cross-cutting pitfalls the plan must encode** (from 188-RESEARCH.md, verified against the excerpts above):
1. `pushEndpointOk` call sites: POST `8928`, DELETE `8973`, `/test` `8996` — DNS screening only POST + `/test`; DELETE stays sync.
2. `ssrfOk` passes `url.hostname` to `lookup` raw (`webhook-ssrf.js:42`); IPv6 URL hostnames arrive bracketed — fake lookup must handle both `[::1]` and `::1` (or helper normalizes).
3. `test/push-server.test.mjs` uses `https://push.example.com/...` everywhere (`CANONICAL` line 19, tests `339-465`) and CI is offline → fake lookup must default unmapped hosts to `93.184.216.34` like `webhookTestLookup` (`server.js:4366`).
4. Existing sink stub ignores 3rd `options` arg (`test/push-server.test.mjs:223`) — D-13 test requires emulating `{ timeout }` (reject when numeric, hang when absent).
5. `claimed_until` schema mirror: `server.js:832-846` ↔ `db-adapter.mjs:399-413` byte-identical modulo comments/whitespace (`test/db-adapter.test.mjs:244-253`), plus `PG_EPOCH_COLUMNS` (`db-adapter.mjs:592-605`).
6. Clear `claimed_until` on all outcomes (`4249`, `4266`, `4211`, `4218`) or the 2-min lease blocks the 60-s first retry backoff.
7. `tooMany` increments on refused calls; budget Map is per server process — use fresh server/user in budget tests.

## Metadata

**Analog search scope:** repo root (`server.js`, `webhook-ssrf.js`, `db-adapter.mjs`), `test/`, `src/locales/`, `src/core/`
**Files scanned:** 11 tracked source/test files + 5 locale catalogues
**Pattern extraction date:** 2026-12-16
