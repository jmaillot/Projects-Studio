---
phase: 188-push-email-hygiene
reviewed: 2026-12-16T12:00:00Z
depth: standard
files_reviewed: 13
files_reviewed_list:
  - server.js
  - db-adapter.mjs
  - src/core/push.js
  - src/actions/actions.js
  - src/locales/en.json
  - src/locales/fr.json
  - src/locales/es.json
  - src/locales/de.json
  - src/locales/nl.json
  - test/push-email-hygiene.test.mjs
  - test/push-server.test.mjs
  - test/helpers/server.mjs
  - test/db-adapter.test.mjs
findings:
  critical: 1
  warning: 7
  info: 3
  total: 11
status: issues_found
---

# Phase 188: Code Review Report

**Reviewed:** 2026-12-16T12:00:00Z
**Depth:** standard
**Files Reviewed:** 13
**Status:** issues_found

## Summary

Phase 188 hardens the push and email fan-out surfaces: a `/test` budget, an 8-device cap, a 10 s web-push transport timeout, detached doc-PUT push fan-out, uniform `/test` 200 with `last_seen_at` removed from GET, resolved-IP screening on the member-supplied routes, and a `claimed_until` lease on `email_outbox` claims (DDL mirror + pg bigint widening + boot `ensureColumn` + lease release on every outcome), plus locale parity and regression tests.

The core mechanics are sound (web-push 4.0.0 really honours `options.timeout`; the lease CAS predicate and parameter order are correct; both DDL strings mirror; pg epoch widening is wired; tests are meaningful and shared-state ordering is documented). However, the new DNS screening is placed **before** the workspace membership gate on both routes (breaking the documented no-oracle ladder and handing any signed-in account an internal-vs-public resolution oracle), the screening runs without any throttle or timeout on registration POST, and the test-only DNS override is fail-open if it ever appears in production. Several smaller lease/cap/client issues follow.

## Critical Issues

### CR-01: Resolved-IP screening runs before the workspace/membership gate — internal-address oracle and broken no-oracle ladder (BLOCKER)

**File:** `server.js:8996` (POST) and `server.js:9083` (`/test`)
**Severity:** BLOCKER
**Issue:** Both member-supplied push routes call `resolveEndpointSafe(endpoint)` (a DNS lookup + private/public classification) **before** `pushSubscriptionWorkspace(...)` (POST: ws check is at `server.js:9007`; `/test`: at `server.js:9084`). The route's documented guard ladder (`server.js:8939-8941`) is `requireUser → sameOrigin → workspace/member 404 no-oracle`, and the new comment in `/test` explicitly claims "the membership 404 and every earlier gate ... are not per-endpoint oracles". That claim is false for screening: an authenticated account that is **not** a member of the target workspace gets:
- `400 invalidSubscription` when the supplied endpoint hostname resolves to a private/loopback/link-local/ULA/unspecified address, or
- `404 workspaceNotFound` when it resolves to a public address.

That turns both routes into an internal-network resolution oracle usable by any signed-in user (distinguishing "resolves privately/exists" from "public / no resolution"), and on POST it is reachable with **no throttle at all** (see WR-01). The same mis-ordering also means the non-member path performs real outbound DNS work before authorization is established.

**Fix:** Keep syntactic validation before the gate, but move the network-dependent screening **after** `pushSubscriptionWorkspace` has proven membership on both routes:

```js
// POST /api/me/push-subscriptions
if (!pushEndpointOk(endpoint) || !keys || !pushKeyOk(keys.p256dh) || !pushKeyOk(keys.auth)) {
  return fail(res, 400, 'invalidSubscription', 'Invalid push subscription');
}
// ... label cap ...
const ws = await pushSubscriptionWorkspace(req, res, user, body?.workspace);
if (!ws) return;
if (!(await resolveEndpointSafe(endpoint)).ok) {
  return fail(res, 400, 'invalidSubscription', 'Invalid push subscription');
}

// POST /api/me/push-subscriptions/test
if (!pushEndpointOk(endpoint)) return fail(res, 400, 'invalidSubscription', 'Invalid push subscription');
const ws = await pushSubscriptionWorkspace(req, res, user, body?.workspace);
if (!ws) return;
if (!(await resolveEndpointSafe(endpoint)).ok) return fail(res, 400, 'invalidSubscription', 'Invalid push subscription');
```

(Keeping the `/test` budget before `readJson` is fine — it is user-keyed, not workspace- or endpoint-keyed.)

## Warnings

### WR-01: Registration POST has no throttle around the new DNS lookup, and the lookup has no timeout

**File:** `server.js:8996`, `server.js:3126-3137`
**Severity:** WARNING
**Issue:** `resolveEndpointSafe` awaits `dns.lookup` (via `ssrfOk`) with no upper bound — Node's `getaddrinfo` runs on the libuv threadpool and a slow/unreachable resolver can hold a request open for many seconds. Unlike `/test` (budgeted `tooMany('pushtest|'+user.id, 10, 15m)` at `server.js:9077`), `POST /api/me/push-subscriptions` has **no** `tooMany` budget: a signed-in user can loop arbitrary hostnames (denied lookups write no row, so the 8-device cap does not stop the loop) to queue unbounded hanging DNS lookups and starve the threadpool used by `fs`/SQLite. The `/test` budget also bounds attempts only, not wall time of a single hung lookup.

**Fix:** Add a per-user budget on the POST route (e.g. `tooMany('pushsub|'+user.id, 20, 15*60*1000)` placed after `sameOrigin`, before the body read, mirroring `/test`) and bound the awaited lookup (e.g. race `ssrfOk` against a ~3 s timer that resolves to `{ ok: false }`; the underlying getaddrinfo cannot be cancelled, but the budget caps queued work and the route stops waiting):

```js
const guard = await Promise.race([
  resolveEndpointSafe(endpoint),
  new Promise(r => setTimeout(() => r({ ok: false, reason: 'lookup-timeout' }), 3000)),
]);
if (!guard.ok) return fail(res, 400, 'invalidSubscription', 'Invalid push subscription');
```

### WR-02: `PUSH_TEST_DNS_MAP` is a fail-open DNS override active in production whenever the env var is set

**File:** `server.js:3126-3137`
**Severity:** WARNING
**Issue:** `resolveEndpointSafe` reads `process.env.PUSH_TEST_DNS_MAP` on **every** call and, when present, substitutes a fake resolver whose fallback for any unmapped hostname is `['93.184.216.34']` (public). There is no `NODE_ENV`/explicit test-mode gate. If this variable is ever set in a deployment (copy-pasted env file, compose template, misconfiguration), the entire D-08/LOW-07 SSRF screening is silently disabled for every hostname (unmapped names always resolve public; only names explicitly listed as private are denied). The trailing-dot form (`https://loop.test./`) additionally bypasses a keyed map lookup and falls through to the public fallback. Round-tripping through `ssrfOk` fails closed on malformed maps, but the seam itself is fail-open by default.

**Fix:** Gate the seam on an explicit test flag or hard-fail in production:

```js
const pushTestDnsMap = process.env.NODE_ENV === 'test' ? process.env.PUSH_TEST_DNS_MAP : undefined;
// or: if (process.env.PUSH_TEST_DNS_MAP && process.env.NODE_ENV === 'production') throw new Error('PUSH_TEST_DNS_MAP is test-only');
```
and make the fake lookup fail-closed for unmapped hostnames (or use null-prototype lookup with `Object.hasOwn`) so an accidental enablement cannot whitelist everything.

### WR-03: Lease stamp is derived from pass-entry `atMs`, not claim time

**File:** `server.js:4364`, `server.js:4292-4296`
**Severity:** WARNING
**Issue:** `runEmailDeliveryPassNow` computes `atMs` once at pass start (`server.js:4364`) and passes it to every `deliverEmail(d, atMs)` call; the claim stamps `claimed_until = atMs + 120_000`. A pass drains sequentially with an awaited SMTP send per row (each up to `SMTP_TIMEOUT_MS` = 15 s default). A backlog of ~8+ failing/slow rows makes the pass exceed the 120 s lease, so rows claimed late in the pass are stamped with an already-past `claimed_until`. Any concurrent worker (or a later pass after a slow first row) then sees `claimed_until <= now` and can re-claim a row the first worker is still sending — the exact double-send window the lease is meant to close (distinct from the accepted D-12 "one slow send outlives the lease" case, because here the lease is stale before the claim even happens).

**Fix:** Compute the lease from the clock **at claim time** rather than the pass-entry timestamp, while keeping the injectable clock deterministic for tests by passing a clock function (or an explicit `claimAt` only in the test route):

```js
// runEmailDeliveryPassNow
const clock = Number.isFinite(at) || at instanceof Date ? () => atMs : now;
// ...
const r = await deliverEmail(d, clock(), sendFn);

// deliverEmail(d, atMs, sendFn)
const claimed = await db.run(
  'update email_outbox set attempt = attempt + 1, claimed_until = ? where id = ? and attempt = ? and status in (?, ?) and (claimed_until is null or claimed_until <= ?)',
  [atMs + EMAIL_CLAIM_LEASE_MS, d.id, d.attempt, 'pending', 'failed', atMs],
);
```
(For the test-only fixed-clock route, advance the injected clock per delivery by 0 ms — i.e. keep a fixed timestamp — so existing lease tests stay deterministic.)

### WR-04: Malformed-ctx dead write omits the `attempt` guard

**File:** `server.js:4308`
**Severity:** WARNING
**Issue:** The malformed-ctx branch was touched by this phase (added `claimed_until = null`) but still writes without the `and attempt = ?` guard that every other outcome write uses (`4270`, `4278`, `4327`) and that the section header comment ("Failure write-back, guarded by the attempt number") promises. Between the claim at `4292` and this update, a lease expiry plus another worker's claim/success could occur (e.g. event-loop stall or clock step past the lease); this unconditional update would then overwrite a `delivered` row with `dead` and clear fields from a newer attempt.

**Fix:**
```js
await db.run(
  "update email_outbox set status = 'dead', claimed_until = null, last_error = ? where id = ? and attempt = ?",
  ['malformed ctx', d.id, newAttempt],
);
```

### WR-05: Device cap is a read-then-write check across awaits — concurrent POSTs can exceed 8 rows

**File:** `server.js:9029-9043`
**Severity:** WARNING
**Issue:** The cap is enforced by `select count(*)` followed later (after `await`) by `insert or replace`, with no transaction or serialization. Two concurrent POSTs for two new endpoints can both observe `count = 7` and both insert, producing 9 rows and defeating the MED-07 bound. (On the same SQLite server the awaits yield to other requests between the count and the insert.)

**Fix:** Serialize the count + insert. On SQLite, wrap both statements in `db.tx(...)` (the adapter's mutex serializes transactions); on pg, lock the user row (`select 1 from users where id = ? for update`) inside the same transaction before counting so concurrent requests for the same user are ordered:
```js
await db.tx(async () => {
  if (!existing) {
    const n = await db.get('select count(*) as n from push_subscriptions where workspace_id = ? and user_id = ?', [ws.id, user.id]);
    if ((n?.n || 0) >= PUSH_MAX_DEVICES) throw Object.assign(new Error('pushDeviceLimit'), { code: 'pushDeviceLimit' });
  }
  await db.run('insert or replace into push_subscriptions ...', [...]);
});
```
(catch the error and return the 409, preserving the existing response shape).

### WR-06: Device-limit refusal leaves an orphaned browser PushManager subscription and shows the wrong toggle state

**File:** `src/core/push.js:234-240` (UI consequence at `src/pages/settings.js:570`)
**Severity:** WARNING
**Issue:** `enablePush` calls `reg.pushManager.subscribe(...)` (creating a real local push subscription) **before** POSTing to the server. On any `!r.ok` outcome — the new `pushDeviceLimit` path in particular — it returns `{ ok: false, code: 'deviceLimit' }` without calling `sub.unsubscribe()`. The browser subscription stays live while the server holds no row for it. `readPushState()` then reads `localEndpoint = sub.endpoint`, so `settings.js:570` computes `localOn = true` and renders the master toggle as "Turn off" even though the server never registered this device (the device list does not include it). The user is told to remove a device and retry, but must first work around a toggle that claims push is already enabled.

**Fix:** Unsubscribe the local subscription before returning on refusal (at least for `pushDeviceLimit`, ideally for every `!r.ok`), so UI state matches server truth:

```js
if (!r.ok) {
  const code = r.data?.code === 'pushDeviceLimit' ? 'deviceLimit' : 'subscribe';
  try { await sub.unsubscribe(); } catch { /* best-effort cleanup */ }
  return { ok: false, code };
}
```

### WR-07: Reused `ssrfOk` deny-list misses IPv4-mapped IPv6 and CGNAT ranges — inherited by the new push screening

**File:** `webhook-ssrf.js:23-29` (called via `server.js:3136`)
**Severity:** WARNING
**Issue:** `resolveEndpointSafe` deliberately reuses `ssrfOk`'s deny-list, but that list only matches IPv4 dotted-quad ranges and IPv6 prefixes `::1`, `f[cd]`, `fe[89ab]`, `::`. A member-supplied endpoint whose AAAA record is IPv4-mapped (`::ffff:127.0.0.1`, `::ffff:10.0.0.5`) or 6to4/CGNAT (`100.64.0.0/10`, `fec0::/10`) passes `deniedIp` and is accepted at registration and `/test`. Node's `https` connect to `::ffff:127.0.0.1` reaches loopback on dual-stack hosts, so this is a real bypass of the D-08/LOW-07 goal (the defect pre-dates this phase in the webhook guard, but phase 188 newly applies it to push endpoints and claims the loopback/RFC1918 denial).

**Fix:** Normalize IPv4-mapped IPv6 before checking and extend the deny-list:
```js
function deniedIp(ip) {
  const mapped = /^::ffff:(\d+\.\d+\.\d+\.\d+)$/i.exec(ip);
  if (mapped) ip = mapped[1];
  if (net.isIPv4(ip)) {
    const [a, b] = ip.split('.').map(Number);
    return a === 127 || a === 10 || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168)
      || (a === 169 && b === 254) || (a === 100 && b >= 64 && b <= 127) || a === 0;
  }
  return /^(::1|f[cd]|fe[89ab]|fec)/i.test(ip) || ip === '::';
}
```

## Info

### IN-01: 429 from the new `/test` budget surfaces as a generic "test failed" toast

**File:** `src/actions/actions.js:2774-2778`
**Severity:** INFO
**Issue:** `pushTest` ignores the server error for every failure, so the new `429 tooManyAttempts` budget refusal shows `toast.pushTestFailed` instead of the keyed `err.tooManyAttempts` copy (`call()` already resolves `r.error` via `tErr`).
**Fix:** `else toast(r.error || t('toast.pushTestFailed'), { kind: 'err', ms: 6000 });` (or branch on `r.status === 429`).

### IN-02: German translation register inconsistent with its neighbours

**File:** `src/locales/de.json:1761`
**Severity:** INFO
**Issue:** The new string uses informal imperative ("entferne ein Gerät, bevor du …") while the adjacent push error strings use the formal register ("versuchen Sie es erneut") — visible tone mismatch in the same Settings panel.
**Fix:** Use the formal register consistently, e.g. `"Push-Gerätelimit erreicht — entfernen Sie ein Gerät, bevor Sie ein weiteres hinzufügen."`

### IN-03: Re-POST of an existing endpoint now depends on live DNS

**File:** `server.js:8996`
**Severity:** INFO
**Issue:** `resolveEndpointSafe` runs before the `existing` row lookup, so refreshing an already-stored subscription (key rotation / label update) now fails with `400 invalidSubscription` if the resolver is transiently unavailable or the hostname temporarily stops resolving. The row itself was already screened at first registration.
**Fix:** If a transient-DNS block is undesirable for existing rows, run the screening only when `!existing` (after the existing/foreign lookups), keeping the synchronous check for updates.

---

_Reviewed: 2026-12-16T12:00:00Z_
_Reviewer: the agent (gsd-code-reviewer)_
_Depth: standard_
