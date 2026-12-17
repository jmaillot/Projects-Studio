---
phase: 190-campaign-close
plan: 190-04
subsystem: push-security
tags: [push, ssrf, race, red-first, wr01, wr02, wr03, d08, aria-busy, ui-review]
requires: []
provides:
  - "188 WR-01 closed: enablePush unsubscribes only on the definitive 409 pushDeviceLimit refusal"
  - "188 WR-02 closed: push device cap + created_at decided inside db.tx behind the pg for-update lock (SQLite tx mutex)"
  - "188 WR-03 closed: deniedIp numeric fail-closed deny-list (net.isIP, numeric IPv6 parser, embedded IPv4 extraction, multicast/reserved/broadcast ranges)"
  - "D-08 closed: pushEnableConfirm/pushTest pending disabled+aria-busy state restored in finally; pushTest awaits refreshPushState() after its toast"
affects: [server.js, webhook-ssrf.js, src/core/push.js, src/actions/actions.js]
tech-stack:
  added: []
  patterns: ["red-first TDD with named finding-ID cells", "static in-tx contract cell when a concurrency race is unobservable over HTTP (F15 membership precedent)", "numeric IP range checks with embedded-IPv4 extraction", "pending disabled+aria-busy with finally restore (existing loadingBtn idiom)"]
key-files:
  created: []
  modified:
    - src/core/push.js
    - server.js
    - webhook-ssrf.js
    - src/actions/actions.js
    - test/browser-push.test.mjs
    - test/push-email-hygiene.test.mjs
    - test/webhook-ssrf.test.mjs
    - test/settings-client.test.mjs
decisions:
  - "WR-02 differential pinned by a red-first STATIC in-tx contract cell: the same-new-endpoint race is unobservable over HTTP on SQLite (bodied pipelined dispatch waits for the previous body stream; measured 200/200 pre-fix with both Promise.all and the pipelined shape) — the membership.test.mjs F15 precedent"
  - "WR-02 fix keeps the pre-tx ownership check and the !existing-gated DNS screen exactly where they were; the tx always takes the pg user-row lock and gates the cap on in-tx !own truth"
  - "WR-03 embedded-IPv4 space (::/96, ::ffff:0:0/96, 64:ff9b::/96) follows the IPv4 verdict of its tail — a public tail passes, private/loopback denies; unparsable shapes fail closed"
  - "D-08 pending state reuses the existing aria-busy attribute + finally-restore idiom; no locale keys, markup or toast copy changed"
metrics:
  duration: ~24 min
  completed: 2026-12-17
status: complete
plan_head_before: 70a4f3435a92ce4be6f31e15d3cfcdf661478c3a
plan_head_after: b8d1657ad926df9aef57f7bb9fc76114c0b21a3e
commits: 6
actuals:
  tokens: 7474
  tasks: 3
  commits: 6
---

# Phase 190 Plan 04: 188 WR-01/WR-02/WR-03 + D-08 Campaign Close Fixes Summary

**One-liner:** All four open 188 findings closed in-phase with red-first regression cells — client unsubscribe narrowed to the device-limit refusal, the push device-cap decision moved inside the transaction, the IPv6 SSRF deny-list replaced with numeric fail-closed range checks, and both push Settings buttons given pending disabled/`aria-busy` state plus a post-test state refresh.

## What Was Built

- **`src/core/push.js`** (WR-01): the `enablePush` refusal branch keeps its `code` mapping but now calls `sub.unsubscribe()` ONLY when `r.status === 409 && r.data?.code === 'pushDeviceLimit'`. Transient failures (status 0 offline, 429 budget, 5xx) keep the local subscription for retry; `409 pushEndpointOwned` no longer destroys the working shared subscription of another workspace's session. WR-06 device-limit cleanup intent unchanged.
- **`server.js`** (WR-02): the push registration POST keeps its pre-tx `existing`/`foreign` ownership reads and the `!existing`-gated `resolveEndpointSafe` DNS screen in their original order, but the tx body now (1) always takes the pg `for update` user-row lock, (2) reads `own` via `scope.get` inside `db.tx`, (3) gates the cap count on the in-tx truth (`!own`, throwing the keyed `pushDeviceLimit` error caught outside), and (4) inserts/replaces with `own?.created_at ?? t`. The pre-tx `const createdAt = existing?.created_at ?? t` snapshot is gone; only `scope.get`/`scope.run` touch the db inside the tx.
- **`webhook-ssrf.js`** (WR-03): `deniedIp` is now fail-closed numeric — `net.isIP` validation (family 0 → deny), IPv4 octet range checks extended with multicast/reserved/broadcast (`a >= 224`), and a numeric IPv6 parser (`v6Hextets` — `::` expansion + dotted-quad tail rewrite) feeding range checks for unspecified/IPv4-compatible `::/96`, mapped `::ffff:0:0/96`, NAT64 `64:ff9b::/96` (each extracting the embedded IPv4 and applying the IPv4 verdict), ULA `fc00::/7`, link-local `fe80::/10`, site-local `fec0::/10`, 6to4 `2002::/16` and multicast `ff00::/8`. The textual prefix regex (`/^(::1|f[cd]|fe[89ab]|fe[c-f][0-9a-f]|2002)/i`) is removed. `ssrfOk`/`pinnedFetch` contracts unchanged.
- **`src/actions/actions.js`** (D-08): `A.pushEnableConfirm` now accepts `el`; both it and `A.pushTest` set `btn.disabled = true` + `setAttribute('aria-busy', 'true')` before their first await, wrap the body in `try { ... } finally { if (btn) { btn.disabled = false; btn.removeAttribute('aria-busy'); } }`, and `A.pushTest` awaits `refreshPushState()` after its toast (success or error). No toast copy, locale key or markup change.
- **Test cells** (all named by finding ID): WR-01 four-route refusal cell (browser-push), WR-02 two behavioral invariant cells + one static in-tx contract cell (push-email-hygiene), WR-03 deny/allow matrix cell (webhook-ssrf), D-08 ordering/restore static pins (settings-client).

## Red-First Observations (measured, per finding)

| Finding | Cell | Pre-fix (RED) | Post-fix (GREEN) | Red commit | Fix commit |
| --- | --- | --- | --- | --- | --- |
| 188 WR-01 | `188 WR-01: enablePush keeps the local subscription on transient and endpoint-owned refusals` | FAILED — `subUnsubCalls === 1` on all four refusal routes (status 0 / 429 / 500 / `409 pushEndpointOwned`) | `subUnsubCalls === 0` on all four; WR-06 device-limit cell still observes `subUnsubCalls === 1` + `{ ok:false, code:'deviceLimit' }` | `6f5ec912` | `50878361` |
| 188 WR-02 | `...decides own-row and cap INSIDE db.tx (static in-tx contract, red-first)` | FAILED — `const createdAt = existing?.created_at ?? t` present, cap keyed on pre-tx `!existing`, no in-tx `own` lookup | tx reads `own` via `scope.get`, gates on `!own`, locks `for update`, inserts with `own?.created_at ?? t`; ordering pin (ws gate → existing → foreign → ownership → DNS → tx) green | `9111bd56` | `606053ac` |
| 188 WR-02 | 2 behavioral invariant cells (both-200/one-row/`created_at` preserved; cap never exceeded) | PASSED pre-fix (documented invariant pins — see Deviations) | Both stay green post-fix: 200/200, 8 rows total, one `race-same` row, `created_at` preserved, `Race C` label applied; distinct-device race: exactly one 200 + one `pushDeviceLimit`, cap 8 | `9111bd56` | `606053ac` |
| 188 WR-03 | `188 WR-03: numeric IP deny-list blocks alternate IPv6 spellings, embedded IPv4, multicast, reserved and malformed addresses` | FAILED — 11 denied forms returned `ok:true` (expanded loopback/unspecified, `::7f00:1`, `64:ff9b::7f00:1`, `ff02::1`, `224.0.0.1`, `240.0.0.1`, `255.255.255.255`, `not-an-ip`, `::gggg`, `1.2.3`) | All 11 denied; `20.42.0.1`, `::ffff:8.8.8.8`, `2606:4700:4700::1111`, `64:ff9b::808:808` still allowed; all 13 prior cells green | `9111bd56` | `606053ac` |
| D-08 | `D-08: pushEnableConfirm and pushTest disable plus aria-busy restore, and pushTest refreshes push state` | FAILED — no `el` param, no pending setup, no `finally`, no post-toast refresh | Setup-before-await, `finally` restore and refresh-after-toast all pinned; both suites green | `ccb87d3c` | `b8d1657a` |

## Verification (plan commands, run and passing)

- `node --test test/browser-push.test.mjs` → 32 tests / 32 pass / 0 fail.
- `node --test test/push-email-hygiene.test.mjs test/webhook-ssrf.test.mjs` → 30 tests / 30 pass / 0 fail.
- `node --test test/settings-client.test.mjs test/browser-push.test.mjs` → 42 tests / 42 pass / 0 fail.
- `grep -q "pushDeviceLimit" src/core/push.js` ✓; `for update` pg lock inside the push tx (server.js:9200) ✓; `net.isIP` fail-closed validation present, textual IPv6 prefix regex gone ✓.
- Commit ordering: each `test(190-04)` red commit precedes its `fix(190-04)` commit (`6f5ec912`→`50878361`, `9111bd56`→`606053ac`, `ccb87d3c`→`b8d1657a`).
- Prettier clean + ESLint clean on every touched file at each commit.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Plan assumption measured false] WR-02 behavioral race is unobservable over HTTP on the SQLite backend**
- **Found during:** Task 2 RED phase
- **Issue:** The plan's flagged owner assumption held that `Promise.all` on two POSTs of the same new endpoint at the cap reproduces the false `pushDeviceLimit` refusal deterministically pre-fix. Measured: 200/200 pre-fix (the suite passed). Two separate sockets are parsed in separate event-loop macrotasks, and Node dispatches a bodied pipelined request only after the previous request's body stream is consumed — so the second handler's pre-tx reads always land after the first tx commits. Identical conclusion to the membership.test.mjs F15 PATCH×PATCH precedent.
- **Fix:** Adopted the F15 pattern — the differential is pinned by a red-first STATIC in-tx contract cell (fails pre-fix, observed) while the two behavioral cells stay as documented invariant pins (both-200/one-row/`created_at`-preserved, cap-never-exceeded) that must survive the fix. The static cell also pins the pre-tx ordering contract (workspace gate → existing → foreign → ownership → DNS screen → tx) so CR-01/IN-03 cannot regress.
- **Files modified:** test/push-email-hygiene.test.mjs
- **Commit:** 9111bd56

No other deviations — plan executed as written otherwise. No packages, locale keys or DOM markup added.

## Threat Model Notes (T-190-08/09/10/11)

- T-190-08: client cleanup gated on the definitive refusal only; proven by the four-route cell + unchanged WR-06 cell.
- T-190-09: cap decision is transaction-scoped behind the pg user-row lock; proven by the static in-tx contract cell + invariant pins.
- T-190-10: alternate spellings and malformed strings can no longer bypass the deny-list; fail-closed on unparsable shapes.
- T-190-11: rapid clicks can no longer stack `/test` budget spend or re-enter the permission flow; state always restored in `finally`.
- T-190-SC: no package install or dependency change occurred.

## Known Stubs

None.

## Self-Check: PASSED

All 8 modified files exist in tree; all 6 commit hashes (3 red `test(190-04)` + 3 `fix(190-04)`) verified present in `git log`.

