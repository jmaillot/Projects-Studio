---
phase: 188-push-email-hygiene
reviewed: 2026-12-16T14:30:00Z
depth: standard
files_reviewed: 9
files_reviewed_list:
  - server.js
  - webhook-ssrf.js
  - src/actions/actions.js
  - src/core/push.js
  - src/locales/de.json
  - test/browser-push.test.mjs
  - test/helpers/server.mjs
  - test/push-email-hygiene.test.mjs
  - test/webhook-ssrf.test.mjs
findings:
  critical: 0
  warning: 3
  info: 2
  total: 5
status: issues_found
---

# Phase 188: Code Review Report

**Reviewed:** 2026-12-16T14:30:00Z
**Depth:** standard
**Files Reviewed:** 9 (incremental re-review of the 188-03 delta since 12eb8114)
**Status:** issues_found

## Summary

Incremental re-review of the `188-03` gap-closure delta (CR-01 route ordering, WR-01..WR-07 and IN-01..IN-03 fixes). The prior findings are substantively addressed: `resolveEndpointSafe` now runs behind `pushSubscriptionWorkspace` on both push routes (non-member responses are uniform 404s for private- and public-resolving hosts), the `PUSH_TEST_DNS_MAP` seam is boot-gated by `PUSH_TEST_DNS_MODE=1` and fails closed on unmapped/malformed hostnames with trailing-dot normalization, the lookup is bounded by a 3 s race whose timer is cleared, the email lease uses a per-row claim clock, the malformed-ctx dead write carries the attempt guard, the device cap is transaction-scoped with a pg `for update` lock, the client unsubscribes on refusal, the `/test` toast surfaces the keyed error, and the German copy is in the formal register. `webhook-ssrf.test.mjs` passes locally (13/13).

Three defects remain in the fixes themselves: the new client-side refusal cleanup is over-broad (unsubscribes an existing/shared browser subscription on transient failures or cross-workspace ownership refusals); the new transaction still uses a pre-transaction `existing` snapshot, which both opens a cap race and introduces a false `pushDeviceLimit` refusal for a concurrent re-POST of the same endpoint; and the hardened SSRF deny-list still matches textual prefixes, so expanded/alternate IPv6 forms (expanded loopback/unspecified, IPv4-compatible, NAT64, multicast) bypass it. Two small info items follow.

## Warnings

### WR-01: `enablePush` unsubscribes the browser subscription on every failed POST — destroys working/shared subscriptions on transient errors

**File:** `src/core/push.js:240-254`
**Issue:** The WR-06 cleanup calls `await sub.unsubscribe()` for *every* `!r.ok` outcome, not only the `409 pushDeviceLimit` refusal it was meant to fix. `call()` returns `ok: false` for transient failures too (`status: 0` network error, `429 tooManyAttempts`, `5xx` DB/transport failures), and for `409 pushEndpointOwned` (the same user's row for this endpoint lives under another workspace — `push_subscriptions.endpoint` is globally UNIQUE). Also, `pushManager.subscribe()` resolves with an *already existing* subscription when the browser already holds one, so this path can destroy a live, working subscription: for `pushEndpointOwned` that leaves the other workspace's server row pointing at a now-unsubscribed endpoint (and breaks pushes for that workspace); for a transient 429/5xx it forces the user to re-enable (and for 429 wait out the 15-minute `pushsub` budget) even though retrying the same registration would have succeeded. Combined with WR-02 below, a concurrent double-enable at the cap can even have the losing request 409 and unsubscribe the subscription the winning request just registered.

**Fix:** Only unsubscribe when this call created the subscription and the refusal is permanent (the device-limit case the finding targeted). At minimum:

```js
if (!r.ok) {
  const code = r.data?.code === 'pushDeviceLimit' ? 'deviceLimit' : 'subscribe';
  /* Only clean up the local subscription for the definitive device-limit
     refusal: transient status 0/429/5xx must keep the subscription so a retry
     succeeds, and pushEndpointOwned (another workspace's row) must not destroy
     a working shared subscription. */
  if (r.status === 409 && r.data?.code === 'pushDeviceLimit') {
    try {
      await sub.unsubscribe();
    } catch {
      /* best-effort — the refusal result is returned either way */
    }
  }
  return { ok: false, code };
}
```

If the goal is also to avoid cleaning up a pre-existing subscription on a device-limit refusal, snapshot `const hadSub = await reg.pushManager.getSubscription()` before `subscribe()` and skip the unsubscribe when `hadSub` was already truthy.

### WR-02: Device-cap transaction uses the pre-transaction `existing` snapshot — cap race and false `pushDeviceLimit` refusal

**File:** `server.js:9073-9077`, `server.js:9106-9119`
**Issue:** `existing` is read outside `db.tx` (line 9073) and the transaction body skips both the user-row lock and the count check whenever that stale snapshot is truthy (`if (!existing)` at line 9109). Two correctness problems follow:
1. **False refusal of a concurrent re-POST of the same endpoint.** Two concurrent POSTs of a brand-new endpoint E both see `existing = null`. The tx mutex / `for update` serializes them: the first inserts E (count becomes N+1), the second then counts N+1 and — because it thinks E is still new — throws `409 pushDeviceLimit` (line 9112) even though E now exists and this is a legitimate replacement of its own row. With WR-01, the losing client also unsubscribes the browser subscription that the winning request just registered.
2. **Cap can still be exceeded across a concurrent DELETE.** A re-POST of an existing endpoint E reads `existing` truthy; meanwhile another request deletes E and another inserts a new device up to the cap; the re-POST then enters the tx with `!existing` false and inserts E unconditionally, producing `cap + 1` rows.
The in-tx lock does not help because the branch decision it guards was made before the lock was taken.

**Fix:** Re-check the row inside the transaction (using `scope.get` only) after taking the pg lock, and derive both the cap decision and `createdAt` from that in-tx row:

```js
try {
  await db.tx(async scope => {
    if (backendKind === 'pg') await scope.get('select 1 from users where id = ? for update', [user.id]);
    const own = await scope.get(
      'select created_at from push_subscriptions where endpoint = ? and workspace_id = ? and user_id = ?',
      [endpoint, ws.id, user.id],
    );
    if (!own) {
      const n = await scope.get('select count(*) as n from push_subscriptions where workspace_id = ? and user_id = ?', [ws.id, user.id]);
      if ((n?.n || 0) >= PUSH_MAX_DEVICES) {
        throw Object.assign(new Error('pushDeviceLimit'), { code: 'pushDeviceLimit' });
      }
    }
    await scope.run(
      'insert or replace into push_subscriptions (workspace_id, user_id, endpoint, p256dh, auth, label, created_at, last_seen_at) values (?,?,?,?,?,?,?,?)',
      [ws.id, user.id, endpoint, keys.p256dh, keys.auth, label, own?.created_at ?? t, t],
    );
  });
} catch (err) { /* ... unchanged 409 mapping ... */ }
```

(Also review the interaction with the pre-tx `foreign` lookup: the `foreign`/`existing` checks at 9078-9084 remain outside the tx, but since the insert is conflict-targeted on `endpoint` and the ownership checks precede it, the remaining exposure is limited to the two cases above once the in-tx existence check is added.)

### WR-03: IPv6 deny-list still matches textual prefixes — expanded loopback/unspecified and IPv4-embedded IPv6 forms bypass `deniedIp`

**File:** `webhook-ssrf.js:30-59`
**Issue:** The WR-07 hardening added IPv4-mapped normalization and the `fec0::/10`/`2002::/16` prefixes, but the IPv6 branch is still a string-prefix regex (`/^(::1|f[cd]|fe[89ab]|fe[c-f][0-9a-f]|2002)/i ... || ip === '::'`). Non-canonical but valid IPv6 spellings of denied addresses pass through `ssrfOk` (verified directly against the current module):

- `0:0:0:0:0:0:0:1` (expanded loopback) → `{ ok: true }`
- `0:0:0:0:0:0:0:0` (expanded unspecified) → `{ ok: true }`
- `::7f00:1` (IPv4-compatible loopback; only the dotted `::127.0.0.1` is denied, and that only accidentally via the `::1` prefix match) → `{ ok: true }`
- `64:ff9b::7f00:1` (NAT64-embedded IPv4) → `{ ok: true }`
- `ff02::1` (IPv6 multicast) → `{ ok: true }`
- IPv4 multicast/broadcast (`224.0.0.1`, `255.255.255.255`) → `{ ok: true }`

Canonical `getaddrinfo`/`inet_ntop` output usually compresses zeros, which lowers practical exploitability through real DNS, but the guard is explicitly fail-closed and its verdict depends on resolver textual formatting — the fake-DNS seam also feeds arbitrary strings straight into `deniedIp`. A malleable string-matcher in a security deny-list is the defect; the WR-07 fix should not leave alternate spellings of loopback/unspecified open.

**Fix:** Parse IPv6 numerically (expand hextets / detect embedded IPv4) and range-check prefixes instead of regex prefix matching, and add the remaining non-routable/multicast ranges. Minimal hardening if a full parser is undesirable: reject any address that does not parse as a canonical IP, expand IPv6 before checking, cover `::/96` IPv4-compatible and `64:ff9b::/96` NAT64 by extracting the embedded IPv4 and running it through the existing IPv4 check, plus `ff00::/8` and IPv4 `224.0.0.0/4`, `240.0.0.0/4`, `255.255.255.255`. Add unit cases for the expanded forms above.

## Info

### IN-01: Attempt-guarded malformed-ctx dead write still tallies `dead: 1` when it updated zero rows

**File:** `server.js:4352-4357`
**Issue:** After adding `and attempt = ?` (WR-04), the `UPDATE` can legitimately match 0 rows when another worker has already claimed a newer attempt. `deliverEmail` still returns `{ dead: 1 }`, so `runEmailDeliveryPassNow` counts the row as dead even though this attempt was fenced out and the row was not touched by this worker.
**Fix:** Inspect the update result: `const res = await db.run(...); return res.changes ? { dead: 1 } : { skipped: 1 };` (mirroring the claim's `if (!claimed.changes) return { skipped: 1 };`).

### IN-02: Fake-DNS map accepts non-IP address strings and lets them pass screening

**File:** `server.js:3157-3164`
**Issue:** The map entry validation only checks `typeof a === 'string' && a`. A malformed entry such as `"localhost"`, `" 127.0.0.1"` or `"127.0.0.1 "` passes validation, misses both `net.isIPv4` and the IPv6 regex in `deniedIp`, and is accepted as a "public" verdict — the seam is supposed to be fail-closed on malformed entries.
**Fix:** Require each address to be a canonical IP literal before accepting it: `addresses.every(a => typeof a === 'string' && net.isIP(a))` (import `net` in `server.js` or validate inside the resolver), so malformed entries throw and surface as `lookup-failed` denials.

---

_Reviewed: 2026-12-16T14:30:00Z_
_Reviewer: the agent (gsd-code-reviewer)_
_Depth: standard_
