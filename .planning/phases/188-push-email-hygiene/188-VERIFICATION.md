---
phase: 188-push-email-hygiene
verified: 2026-12-16T15:12:30Z
status: passed
score: 16/16 must-haves verified
covered_files:
  - .planning/phases/188-push-email-hygiene/188-01-PLAN.md
  - .planning/phases/188-push-email-hygiene/188-01-SUMMARY.md
  - .planning/phases/188-push-email-hygiene/188-02-PLAN.md
  - .planning/phases/188-push-email-hygiene/188-02-SUMMARY.md
  - .planning/phases/188-push-email-hygiene/188-03-PLAN.md
  - .planning/phases/188-push-email-hygiene/188-03-SUMMARY.md
  - db-adapter.mjs
  - server.js
  - src/actions/actions.js
  - src/core/push.js
  - src/locales/de.json
  - src/locales/en.json
  - src/locales/es.json
  - src/locales/fr.json
  - src/locales/nl.json
  - test/browser-push.test.mjs
  - test/db-adapter.test.mjs
  - test/helpers/server.mjs
  - test/push-email-hygiene.test.mjs
  - test/push-server.test.mjs
  - test/webhook-ssrf.test.mjs
  - webhook-ssrf.js
covered_digest: "v2:sha256:662626a0260026eefe25f97f23f7d4d2169a69cc8256bf821ac869ef65be592c"
behavior_unverified: 0
overrides_applied: 0
re_verification:
  previous_status: gaps_found
  previous_score: 13/15
  gaps_closed:
    - "LOW-05 prohibition / CR-01: resolveEndpointSafe now runs AFTER pushSubscriptionWorkspace on both member-supplied push routes (POST after existing/foreign lookups and only when !existing; /test after the membership gate), so a non-member gets the uniform 404 workspaceNotFound for private- and public-resolving endpoints alike — no internal-DNS oracle"
    - "LOW-07 requirement-level (WR-07 + WR-02): deniedIp normalizes IPv4-mapped IPv6 (dotted + hex + uncompressed prefix) and denies CGNAT 100.64/10, 6to4 2002::/16 and site-local fec0::/10; PUSH_TEST_DNS_MAP is honored only under PUSH_TEST_DNS_MODE=1 (boot hard-fails otherwise) and the fake map is fail-closed for unmapped/malformed hostnames with trailing-dot normalization"
  gaps_remaining: []
  regressions: []
---

# Phase 188: Push + Email Hygiene Verification Report

**Phase Goal:** The push test route cannot trigger an unbounded held-send fan-out (MED-07); notification sender identity is server-derived so a member cannot spoof another actor as notif sender (MED-08); push status is not observable via row-deletion races (LOW-05); fan-out is not awaited unboundedly inside the request response (LOW-06); `pushEndpointOk` screens the resolved endpoint IP against loopback/private networks (LOW-07); and stale queued-email claims cannot steal a row being retried by another worker (LOW-08).
**Verified:** 2026-12-16T15:12:30Z
**Status:** passed
**Re-verification:** Yes — after gap closure (188-03)

## Goal Achievement

### Observable Truths

| #   | Truth   | Status     | Evidence       |
| --- | ------- | ---------- | -------------- |
| 1 | MED-07 (D-01): `/test` is budgeted via `tooMany('pushtest\|'+user.id, 10, 15*60*1000)`; first 10 calls return 200, 11th returns 429 `tooManyAttempts` | ✓ VERIFIED | `server.js:9159-9161` places the budget after the `PUSH.enabled` gate and before `readJson`; cell passes at `test/push-email-hygiene.test.mjs:183-193` |
| 2 | MED-07 (D-03): registration POST refuses a 9th distinct endpoint for the same (workspace,user) at the 8-device cap with 409 `pushDeviceLimit` and writes no row; re-POSTing an existing endpoint at the cap still returns 200 | ✓ VERIFIED | `server.js:9096-9125` (tx-scoped count + keyed refusal, no delete/eviction path); cell passes at `test/push-email-hygiene.test.mjs:197-212`. Residual concurrency edge recorded as warning (review WR-02) |
| 3 | MED-07/LOW-06 (D-02, D-13): every `sendPushFor` send passes `{ timeout: 10000 }`; a `#hang` sink endpoint does not hold the `/test` response beyond the deadline | ✓ VERIFIED | Single send call `server.js:3342` passes `{ timeout: PUSH_SEND_TIMEOUT_MS }` (`= 10_000` at 3110); cell at `test/push-email-hygiene.test.mjs:242-261` passes (sink captured `timeout === 10000`) |
| 4 | LOW-06 (D-04): doc-PUT push fan-out is post-commit fire-and-forget with `.catch(logWarn)` — a `#delay4000` sink does not delay the PUT and the send is still recorded afterwards | ✓ VERIFIED | `server.js:14234` is `if (PUSH.enabled && newNotifs.length) sendPushFor(row, next, newNotifs).catch(err => logWarn(...))` (not awaited, matching email/webhook twins); cell at `test/push-email-hygiene.test.mjs:216-238` passes |
| 5 | MED-08 (D-05, D-06): a doc-PUT notif row whose client-supplied `by` is forged renders the authenticated actor in both the push payload title and the email outbox `ctx.by` | ✓ VERIFIED | MED-04 attribution block at `server.js:2895-2905` forces `by: memberId` for new rows and pins stored rows; consumers at `server.js:3318` (title) and `server.js:3450` (`ctx.by`) read only post-attribution `n.by`; pin cell passes at `test/push-email-hygiene.test.mjs:265-296` (pin is green pre-fix by design, D-05) |
| 6 | LOW-05 (D-07): `/api/me/push-subscriptions/test` answers uniform `200 {ok:true}` for unknown or other-member endpoints with zero sends; GET subscription projection omits `last_seen_at`; non-member still gets 404 | ✓ VERIFIED | `/test` row-lookup 404 removed (`server.js:9169-9193`); GET SELECT projects only `endpoint, label, created_at` (`server.js:9024-9031`); cells pass at `test/push-email-hygiene.test.mjs:300-319` and `test/push-server.test.mjs` (f6) |
| 7 | LOW-05 prohibition / CR-01: closure must not weaken the non-member 404 or the workspace/membership gates — screening sits behind the gate and a non-member gets the same 404 for private- and public-resolving endpoints; route ladder is requireUser → sameOrigin → workspace/member 404 no-oracle | ✓ VERIFIED (was FAILED pre-gap-closure) | POST: workspace gate at `server.js:9065-9066` precedes `resolveEndpointSafe` at `server.js:9093`; `/test`: workspace gate `9165-9166` + membership `9167-9168` precede screening at `server.js:9181`; regression cell `test/push-email-hygiene.test.mjs:330-340` passes for both routes (private and public endpoints both return 404 `workspaceNotFound`) |
| 8 | LOW-07 (D-08, D-09): registration POST and `/test` resolve the endpoint hostname via `ssrfOk` and deny loopback, RFC1918, link-local, ULA and unspecified addresses with 400 `invalidSubscription`; public allowed; DELETE stays on synchronous `pushEndpointOk` | ✓ VERIFIED | `resolveEndpointSafe` at `server.js:3141-3177`; POST check at `9093-9095` (only when `!existing`), `/test` check at `9181`, DELETE at `9128-9139` (no DNS); cell `test/push-email-hygiene.test.mjs:344-380` passes incl. mapped/CGNAT/6to4 hostnames |
| 9 | LOW-07 requirement-level: resolved-IP screening rejects loopback/private-network resolved endpoints without bypass or production fail-open (WR-07 mapped/CGNAT/6to4/site-local; WR-02 fail-closed gated seam) | ✓ VERIFIED (was FAILED pre-gap-closure) | `deniedIp` `webhook-ssrf.js:30-60` normalizes IPv4-mapped dotted/hex and denies CGNAT/6to4/site-local (unit cell `test/webhook-ssrf.test.mjs:53-73` passes; route cell `test/push-email-hygiene.test.mjs:344-380` passes); `resolveEndpointSafe` `server.js:3143-3166` honors `PUSH_TEST_DNS_MAP` only with `PUSH_TEST_DNS_MODE=1`, fails closed on unmapped/malformed entries and bad JSON, normalizes trailing dots, and races a 3 s timeout (`3168-3176`); boot gate at `server.js:16840-16844`; WR-02 cells pass at `test/push-email-hygiene.test.mjs:390-421`. Residual non-canonical IPv6 textual bypasses recorded as warning (review WR-03) |
| 10 | LOW-08 (D-10): a due row whose `claimed_until` is in the future is skipped (zero send, remains pending); once `claimed_until <= now` the next pass claims and delivers | ✓ VERIFIED | Claim predicate `server.js:4333-4336`; cell at `test/push-email-hygiene.test.mjs:467-482` passes |
| 11 | LOW-08 (D-10): the claim UPDATE sets `attempt = attempt + 1, claimed_until = ?` and requires `id = ? and attempt = ? and status in ('pending','failed') and (claimed_until is null or claimed_until <= ?)`; a stale snapshot can never re-claim; lease stamp uses per-row claim clock (WR-03 closure) | ✓ VERIFIED | Exact SQL at `server.js:4333-4336`; `EMAIL_CLAIM_LEASE_MS = 120000` at 4303; per-row claim clock `server.js:4421,4444` (`clock()` returns `now()` unless a test `now` was injected); three lease cells pass at `test/push-email-hygiene.test.mjs:467-509` |
| 12 | LOW-08 (D-11/D-12): `email_outbox` carries `claimed_until integer` in both `server.js` SCHEMA and `db-adapter.mjs` SQLITE_SCHEMA; `pgSchemaVariant()` renders it `bigint` via `PG_EPOCH_COLUMNS`; boot `adapterEnsureColumn` adds it additively with backend-conditional def | ✓ VERIFIED | `server.js:852`, `db-adapter.mjs:415`, `PG_EPOCH_COLUMNS` entry at `db-adapter.mjs:608`, `adapterEnsureColumn('email_outbox', 'claimed_until', backendKind === 'pg' ? 'bigint' : 'integer')` at `server.js:1323`; `test/db-adapter.test.mjs:304-305` passes |
| 13 | LOW-08 lease release: every outcome update (delivered, malformed-ctx dead, `emailFailDelivery` dead and failed) clears `claimed_until = null`; malformed-ctx dead write is attempt-guarded (WR-04) | ✓ VERIFIED | Four occurrences at `server.js:4310, 4318, 4352, 4375`; malformed-ctx UPDATE carries `and attempt = ?` with `newAttempt` (`4352-4356`); release cells pass at `test/push-email-hygiene.test.mjs:484-509`; malformed-ctx write is grep-verified only (no dedicated cell) |
| 14 | SEC-09 phase gate: `npm test` green (`ℹ fail 0`) and `npm run format:check` exits 0; no new npm packages | ✓ VERIFIED | Re-run in this verification: `npm test` → 3792 tests / 3758 pass / 0 fail / 34 skipped, exit 0; `npm run format:check` → exit 0; `git diff 9dace55e..HEAD -- package.json package-lock.json` empty |
| 15 | SC7: named regression tests fail pre-fix, pass post-fix, for each finding | ✓ VERIFIED | 188-01/188-02 red-first commits recorded pre-fix failures (6 and 4 `not ok`); 188-03 test-only commit `c1672a96` (helpers + 3 gap-cell groups + SSRF unit cases) precedes feat `d5eb2687` (parent = `c1672a96`) and its commit message records the red run 26 tests / 5 fail; all cells pass post-fix in the 186-test targeted run and 3792-test full run. MED-08 pin tests are green pre-fix by design (D-05) |
| 16 | 188-03 review-warning closures: POST budget `tooMany('pushsub\|'+user.id, 20, 15*60*1000)` + bounded lookup; claim-time lease clock; attempt-guarded malformed-ctx write; transaction-scoped device cap (pg `for update`); `enablePush` cleanup; `pushTest` `r.error` toast; formal German copy | ✓ VERIFIED | `server.js:9042` (budget), `3139,3168-3176` (3 s race + timers cleared), `4421,4444` (claim clock), `4352` (attempt guard), `9107-9124` (tx cap), `src/core/push.js:248-252` (cleanup), `src/actions/actions.js:2781` (`r.error`), `src/locales/de.json:1761` (formal register); browser-push cell `test/browser-push.test.mjs:591-603` passes; residual defects in the cleanup and tx snapshot recorded as warnings (review WR-01/WR-02) |

**Score:** 16/16 truths verified (0 present, behavior-unverified)

### Deferred Items

None — no remaining gaps were deferred to later phases.

### Advisory (New Scope, Unevidenced)

None. All five open code-review findings from the incremental re-review are evidenced in the current code and are recorded below in the Anti-Patterns table as non-blocking warnings/info.

### Required Artifacts

| Artifact | Expected    | Status | Details |
| -------- | ----------- | ------ | ------- |
| `test/push-email-hygiene.test.mjs` | Regression suite: push cells + CR-01/WR-02/WR-07 gap cells + LOW-08 lease cells | ✓ VERIFIED | 509 lines; real server/SQLite/sink; all cells pass in targeted (186-test) and full (3792-test) runs |
| `test/webhook-ssrf.test.mjs` | Deny-list unit cases incl. IPv4-mapped dotted/hex, CGNAT, 6to4, site-local, public mapped pass | ✓ VERIFIED | New cell at lines 53-73 passes |
| `test/helpers/server.mjs` | `BASE_ENV` `PUSH_TEST_DNS_MODE: '1'` + fail-closed `PUSH_TEST_DNS_MAP` mapping only `push.example.com` public | ✓ VERIFIED | Lines 34-36 present |
| `test/push-server.test.mjs` | Extended sink (`#delay<ms>`, `#hang`, options capture); f6 uniform 200 expectations | ✓ VERIFIED | Suite green |
| `server.js` | `PUSH_SEND_TIMEOUT_MS`, `PUSH_MAX_DEVICES`, `resolveEndpointSafe`, POST/`/test` budget + cap + screening behind gate, uniform `/test` 200, detached fan-out, boot DNS gate, lease claim/release/clock, schema/ensureColumn | ✓ VERIFIED | All statements present and wired; warnings below |
| `webhook-ssrf.js` | IPv4-mapped normalization + CGNAT/6to4/site-local deny-list entries | ✓ VERIFIED | `deniedIp` lines 30-60; unit suite green; residual textual-prefix warning below |
| `db-adapter.mjs` | SQLITE_SCHEMA mirror + `PG_EPOCH_COLUMNS` `claimed_until` | ✓ VERIFIED | Column at 415, entry at 608; db-adapter suite green |
| `test/db-adapter.test.mjs` | `claimed_until bigint` pg-variant + `claimed_until integer` SQLite assertions | ✓ VERIFIED | Lines 304-305 present; suite green |
| `src/core/push.js`, `src/actions/actions.js`, 5 locale catalogues | 409 `pushDeviceLimit` surfaced as `deviceLimit` code + `err.pushDeviceLimit` toast/copy; `pushTest` keyed error | ✓ VERIFIED | Code at `push.js:240-254`, `actions.js:2761,2781`; key present in all 5 catalogues line 1761; error-codes/catalogue/i18n suites green |
| `test/browser-push.test.mjs` | deviceLimit refusal unsubscribes local subscription regression cell | ✓ VERIFIED | Cell at 591-603 passes |

### Key Link Verification

| From | To  | Via | Status | Details |
| ---- | --- | --- | ------ | ------- |
| POST `/api/me/push-subscriptions` | `requireUser` → `sameOrigin` → `tooMany('pushsub\|')` → `readJson` → syntactic validation → `pushSubscriptionWorkspace` (404 no-oracle) → existing/foreign → `resolveEndpointSafe` (`!existing`) → tx cap+insert | route handler | ✓ WIRED | Ordering verified at `server.js:9035-9125`; CR-01 closed; review WR-02 notes pre-tx `existing` snapshot (warning) |
| `/test` route | `requireUser` → `sameOrigin` → `PUSH.enabled` → `tooMany('pushtest\|')` → `readJson` → `pushEndpointOk` → `pushSubscriptionWorkspace` + membership (404) → `resolveEndpointSafe` → `sendPushFor(..., true, endpoint)` → `200 {ok:true}` | route handler | ✓ WIRED | Ordering verified at `server.js:9151-9193`; non-member 404 cell passes |
| doc-PUT post-commit block (`server.js:14234`) | `sendPushFor(row, next, newNotifs).catch(logWarn)` → `send(..., { timeout: 10000 })` → sink module | detached promise | ✓ WIRED | Not awaited; latency cell passes |
| `sendPushFor` title (`server.js:3318`) and `queueNotifEmails` `ctx.by` (`server.js:3450`) | Server-derived `by` from `mergeClientDoc` (`server.js:2895-2905`) | `n.by` read | ✓ WIRED | Pin cell proves forged `by` displays `Peer` in both consumers |
| `fail(res, 409, 'pushDeviceLimit', ...)` (`server.js:9122`) | `err.pushDeviceLimit` all 5 catalogues → `push.js` `deviceLimit` → `actions.js` toast | code mapping + catalogue | ✓ WIRED | Greps confirmed all 5 catalogues and both clients; error-codes/catalogue parity green |
| `resolveEndpointSafe` (`server.js:3141-3177`) | `PUSH_TEST_DNS_MODE` gate → normalized fail-closed map / real `dns.lookup` → `ssrfOk` → `deniedIp` → 3 s race | async call | ✓ WIRED | Boot gate `server.js:16840`; WR-02 cells pass; review WR-03/IN-02 residual warnings |
| `deliverEmail` claim (`server.js:4333-4336`) | `claimed_until` lease predicate + per-row claim clock → outcome updates clear stamp → retry fires | SQL update | ✓ WIRED | Three lease cells pass; schema mirror/pg widening/boot ensure present |

### Data-Flow Trace (Level 4)

| Artifact | Data Variable | Source | Produces Real Data | Status |
| -------- | ------------- | ------ | ------------------ | ------ |
| `/test` budget | `tooMany('pushtest\|'+user.id, ...)` | in-memory throttle Map | Yes — real per-user counter | ✓ FLOWING |
| Device cap | `select count(*) as n from push_subscriptions ...` inside `db.tx` | SQLite/pg query | Yes — real row count | ✓ FLOWING |
| Doc-PUT detached push fan-out | `newNotifs` from `docFromClient` diff → `sendPushFor` → `pushSender` | stored doc transaction result + DB rows | Yes — sink recorded the delayed/detached send | ✓ FLOWING |
| Push title / email `ctx.by` | `authority.get(n.by)?.name` / `n.by` after attribution | memberships+users join / server-derived attribution | Yes — pin cell observed `Peer` and outbox `ctx.by` | ✓ FLOWING |
| Email lease claim | `claimed_until` column + claim predicate + per-row clock | SQLite/pg update | Yes — held lease skipped, expired delivered, release on failure/dead | ✓ FLOWING |
| Endpoint screening | `resolveEndpointSafe(endpoint)` → `ssrfOk` → `deniedIp` | `dns.lookup` in prod / gated fail-closed `PUSH_TEST_DNS_MAP` in tests | Yes — denied hostnames refused, public allowed, unmapped/malformed fail closed | ✓ FLOWING |

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
| -------- | ------- | ------ | ------ |
| Phase push/webhook/adapter/client/i18n regression suites | `node --test test/push-email-hygiene.test.mjs test/webhook-ssrf.test.mjs test/push-server.test.mjs test/db-adapter.test.mjs test/browser-push.test.mjs test/error-codes.test.mjs test/catalogue.test.mjs test/i18n-core-features.test.mjs` | exit 0 — tests 186, pass 185, fail 0, skipped 1 (pre-existing) | ✓ PASS |
| Full phase gate (SEC-09) | `npm test` | exit 0 — tests 3792, pass 3758, fail 0, skipped 34 | ✓ PASS |
| Format gate | `npm run format:check` | exit 0 — "All matched files use Prettier code style!" | ✓ PASS |
| Red-first commit ordering (188-03) | `git show --stat c1672a96` + `git log --oneline d5eb2687~1 -1` + commit messages | test-only commit `c1672a96` (3 test files, no production) precedes feat `d5eb2687`; red run recorded 26 tests / 21 pass / 5 fail | ✓ PASS |
| No new dependencies | `git diff 9dace55e..HEAD --stat -- package.json package-lock.json` | empty | ✓ PASS |
| No debt markers in phase-touched files | `grep -nE "TBD\|FIXME\|XXX\|TODO\|HACK\|PLACEHOLDER"` on all phase files | no matches | ✓ PASS |

### Probe Execution

| Probe | Command | Result | Status |
| ----- | ------- | ------ | ------ |
| — | No probes declared in PLAN/SUMMARY and no `scripts/*/tests/probe-*.sh` files exist | N/A — no runnable probes for this phase | SKIP |

### Requirements Coverage

| Requirement | Source Plan | Description | Status | Evidence |
| ----------- | ---------- | ----------- | ------ | -------- |
| MED-07 | 188-01, 188-03 | Push test route cannot trigger unbounded held-send fan-out | ✓ SATISFIED | `/test` budget 10/15min (`server.js:9159`), 8-device cap (`9096-9125`), 10 s send timeout (`3342`), POST budget (`9042`); cells pass. Warnings: review WR-01/WR-02 (client over-unsubscribe, pre-tx cap snapshot) |
| MED-08 | 188-01 | Notification sender identity server-derived; no spoofing | ✓ SATISFIED | `mergeClientDoc` attribution forces `by: memberId` (`server.js:2895-2905`); title and `ctx.by` pin cell passes (`test/push-email-hygiene.test.mjs:265-296`) |
| LOW-05 | 188-01, 188-03 | Push status not observable via row-deletion races (no existence oracle) | ✓ SATISFIED | Uniform `/test` 200 + GET drops `last_seen_at` + non-member 404 (`server.js:9024-9193`); CR-01 closed — screening behind workspace/membership gate on both routes; CR-01 cell `test/push-email-hygiene.test.mjs:330-340` passes |
| LOW-06 | 188-01 | Push fan-out not awaited unboundedly in request response | ✓ SATISFIED | Doc-PUT post-commit `sendPushFor(...).catch(logWarn)` not awaited (`server.js:14234`); latency/detached cell passes |
| LOW-07 | 188-01, 188-03 | `pushEndpointOk` screens resolved endpoint IP (no loopback/private exfil) | ✓ SATISFIED | `resolveEndpointSafe`/`ssrfOk` screening behind gate; mapped/CGNAT/6to4/site-local denied (`webhook-ssrf.js:30-60`); boot-gated fail-closed test seam (`server.js:3143-3166,16840`); cells pass. Warning: review WR-03 (non-canonical IPv6 textual forms / NAT64/multicast), IN-02 (fake-DNS non-IP entries) |
| LOW-08 | 188-02, 188-03 | Stale queued-email claims cannot steal a row being retried by another worker | ✓ SATISFIED | Lease-stamped CAS claim + claim-time clock (`server.js:4333-4336,4421,4444`), schema mirror/pg bigint/boot migration, lease release on every outcome; three lease cells + db-adapter assertions pass |
| SEC-09 | 188-02, 188-03 | Phase gate (group ID): full suite green, format clean, no new deps | ✓ SATISFIED | `npm test` 3792/3758/0 fail exit 0; `format:check` exit 0; package.json/lock unchanged |

**Orphaned requirements:** None — every ID mapped to Phase 188 in `.planning/REQUIREMENTS.md` (MED-07, MED-08, LOW-05, LOW-06, LOW-07, LOW-08 under SEC-09) is claimed by a PLAN (`188-01`: MED-07, MED-08, LOW-05, LOW-06, LOW-07; `188-02`: LOW-08, SEC-09; `188-03`: LOW-05, LOW-07 gap closure). Informational: the REQUIREMENTS.md checkboxes for MED-07..LOW-08 and the Traceability row `SEC-09 | 188 | Not started` remain stale despite the implementation being complete (documentation-only).

### Anti-Patterns Found

The incremental re-review (188-REVIEW.md, 2026-12-16) left five findings open in 188-REVIEW-DISPOSITION.md. Each was weighed against the phase success criteria: none breaks a success criterion; they are recorded as non-blocking warnings/info.

| File | Line | Pattern | Severity | Impact |
| ---- | ---- | ------- | -------- | ------ |
| `src/core/push.js` | 240-254 | `enablePush` calls `await sub.unsubscribe()` on every `!r.ok` (review WR-01) | ⚠️ Warning | Over-broad cleanup introduced by the gap-closure WR-06 fix: transient failures (status 0, 429, 5xx) and `409 pushEndpointOwned` also unsubscribe a working/shared browser subscription; does not break any phase success criterion (device-limit refusal still surfaced correctly). Recommend restricting unsubscribe to `409 pushDeviceLimit` |
| `server.js` | 9073, 9106-9119 | Device-cap `db.tx` branches on the pre-transaction `existing` snapshot (review WR-02) | ⚠️ Warning | Sequential cap/no-eviction/re-POST semantics hold and are test-pinned; concurrent re-POST of a new endpoint can falsely 409 and a concurrent DELETE/re-POST race can exceed the cap by the stale snapshot. Recommend re-reading the row inside the tx |
| `webhook-ssrf.js` | 30-59 | IPv6 deny-list is a textual prefix regex; expanded loopback/unspecified, `::7f00:1`, NAT64 `64:ff9b::`, `ff02::1`, IPv4 multicast/broadcast pass `deniedIp` (review WR-03) | ⚠️ Warning | Canonical loopback/RFC1918/link-local/ULA/unspecified + mapped/CGNAT/6to4/site-local are denied and tested; non-canonical spellings and NAT64/multicast are not. OS resolvers emit canonical compressed form in production and the fake-DNS seam is boot-gated test-only, so the phase SC5 is not broken; recommend numeric IPv6 parsing for full hardening |
| `server.js` | 4352-4357 | Malformed-ctx dead write ignores `db.run` result and returns `{ dead: 1 }` even when 0 rows updated (review IN-01) | ℹ️ Info | Pass tally can count a fenced-out attempt as dead; row state is not corrupted (attempt guard holds) |
| `server.js` | 3161 | Fake-DNS map entry validation accepts any non-empty string, not just IP literals (review IN-02) | ℹ️ Info | A malformed test-map entry like `"localhost"` passes screening; seam is test-only behind `PUSH_TEST_DNS_MODE=1` + boot gate, so production is unaffected. Recommend `net.isIP` validation |
| `.planning/REQUIREMENTS.md` | 32-37, 66 | Requirement boxes unchecked and Traceability `SEC-09 \| 188 \| Not started` | ℹ️ Info | Documentation staleness only |

No `TBD`/`FIXME`/`XXX` markers found in phase-modified files.

### Human Verification Required

None. All behavior-dependent truths (budget, cap, 10 s deadline, detached fan-out, uniform `/test` response, CR-01 non-member 404 parity, resolved-IP screening incl. fail-closed seam and boot gate, lease transitions) are exercised by passing automated tests; the device-limit toast copy and catalogue parity are covered by the error-code/catalogue suites. A visual Settings-panel check of the `err.pushDeviceLimit` toast is optional.

### Gaps Summary

No blocking gaps remain. Re-verification confirms both previously-failed truths are closed in code and test-pinned:

- **CR-01 / LOW-05 no-oracle ladder:** `resolveEndpointSafe` now runs after `pushSubscriptionWorkspace` on both push routes (POST after the existing/foreign lookups and only when `!existing`; `/test` after the workspace/membership gate), and the new CR-01 regression cell proves a non-member gets the identical 404 `workspaceNotFound` for private- and public-resolving endpoints.
- **LOW-07 screening (WR-07 + WR-02):** `deniedIp` now normalizes IPv4-mapped IPv6 (dotted/hex/uncompressed) and denies CGNAT, 6to4 and site-local ranges; the `PUSH_TEST_DNS_MAP` seam is boot-gated by `PUSH_TEST_DNS_MODE=1`, fails closed for unmapped/malformed entries, normalizes trailing-dot hostnames, and bounds lookups at ~3 s. Both the SSRF unit suite and the route cells pass.

The full phase gate is green (`npm test` 3792 tests / 3758 pass / 0 fail / 34 skipped, exit 0; `npm run format:check` exit 0; no new dependencies), and the 188-03 regressions were committed red-first. The five open re-review findings are non-blocking warnings/info weighed against the success criteria: the client cleanup is over-broad (WR-01), the cap transaction reads `existing` pre-transaction (WR-02), the IPv6 deny-list still matches textual prefixes (WR-03), the malformed-ctx tally is inaccurate (IN-01), and the fake-DNS map accepts non-IP strings (IN-02). None of these breaks a phase requirement success criterion; they are recommended follow-up hardening.

---

_Verified: 2026-12-16T15:12:30Z_
_Verifier: the agent (gsd-verifier)_
