---
phase: 188-push-email-hygiene
verified: 2026-12-16T12:40:40Z
status: gaps_found
score: 13/15 must-haves verified
covered_files:
  - .planning/phases/188-push-email-hygiene/188-01-PLAN.md
  - .planning/phases/188-push-email-hygiene/188-01-SUMMARY.md
  - .planning/phases/188-push-email-hygiene/188-02-PLAN.md
  - .planning/phases/188-push-email-hygiene/188-02-SUMMARY.md
  - db-adapter.mjs
  - server.js
  - src/actions/actions.js
  - src/core/push.js
  - src/locales/de.json
  - src/locales/en.json
  - src/locales/es.json
  - src/locales/fr.json
  - src/locales/nl.json
  - test/db-adapter.test.mjs
  - test/helpers/server.mjs
  - test/push-email-hygiene.test.mjs
  - test/push-server.test.mjs
covered_digest: "v2:sha256:cd9a4b64d72841755f446d506eb7d0e368a3cb50ff9428dc12ee6934c7a36a33"
behavior_unverified: 0
overrides_applied: 0
gaps:
  - truth: "LOW-05 closure must not weaken the non-member 404 or the workspace/membership gates — only the row-existence 404 becomes uniform 200 (D-07); the route ladder is requireUser → sameOrigin → workspace/member 404 no-oracle"
    status: failed
    reason: "CR-01 (BLOCKER, confirmed in code): resolveEndpointSafe runs BEFORE pushSubscriptionWorkspace on both member-supplied push routes — POST at server.js:8996 (workspace gate at 9007) and /test at server.js:9083 (workspace gate at 9084). Any signed-in non-member now distinguishes endpoints whose hostname resolves privately (400 invalidSubscription) from public/unknown hostnames (404 workspaceNotFound), creating an internal-DNS resolution oracle outside the documented no-oracle guard ladder. The /test comment claiming 'every earlier gate ... not per-endpoint oracles' is false for screening. The existing regression test only probes a stranger with a public hostname, so it does not catch this."
    artifacts:
      - path: "server.js"
        issue: "POST /api/me/push-subscriptions calls resolveEndpointSafe at line 8996 before pushSubscriptionWorkspace at line 9007"
      - path: "server.js"
        issue: "/api/me/push-subscriptions/test calls resolveEndpointSafe at line 9083 before pushSubscriptionWorkspace at line 9084"
    missing:
      - "Move the network-dependent resolveEndpointSafe check AFTER pushSubscriptionWorkspace returns a workspace on both routes; keep only syntactic pushEndpointOk/key validation before the gate (and the user-keyed /test tooMany budget may remain before readJson)"
      - "Add a regression assertion that a non-member posting/testing a private-resolving endpoint still receives the uniform 404 workspaceNotFound (no 400-vs-404 oracle)"
  - truth: "LOW-07: pushEndpointOk-adjacent resolved-IP screening rejects loopback and private-network resolved endpoints at registration POST and /test"
    status: partial
    reason: "The canonical cases tested by the phase (127.0.0.1, 10.0.0.5, 169.254.169.254, fc00::1, 0.0.0.0) are refused 400 invalidSubscription and a public address is allowed, but the screening has two confirmed bypass/fail-open holes: (1) WR-07 — the reused ssrfOk deny-list in webhook-ssrf.js:23-29 does not normalize IPv4-mapped IPv6 or CGNAT, so an AAAA record ::ffff:127.0.0.1 (or ::ffff:10.0.0.5) passes deniedIp and reaches loopback on dual-stack hosts; (2) WR-02 — resolveEndpointSafe reads PUSH_TEST_DNS_MAP at call time with no NODE_ENV/test gate and a public 93.184.216.34 fallback, so if that env var is ever set in a deployment the SSRF screening is silently fail-open for every unmapped hostname (and keyed lookups are bypassable with a trailing dot)."
    artifacts:
      - path: "webhook-ssrf.js"
        issue: "deniedIp (lines 23-29) matches only dotted IPv4 and canonical IPv6 prefixes; ::ffff:127.0.0.1 / ::ffff:10.x and 100.64.0.0/10 pass the guard"
      - path: "server.js"
        issue: "resolveEndpointSafe (lines 3126-3137) consults PUSH_TEST_DNS_MAP whenever the env var is set, with an unmapped-hostname public fallback and no production gate"
    missing:
      - "Normalize IPv4-mapped IPv6 (::ffff:a.b.c.d → a.b.c.d) before the IPv4 deny-list check and cover CGNAT 100.64.0.0/10, 6to4/fec0 etc. for the push screening path"
      - "Gate the fake-DNS seam on an explicit test mode (or hard-fail when configured in production) and make the fake map fail-closed for unmapped hostnames"
      - "Extend the LOW-07 regression cell with an IPv4-mapped loopback hostname and a CGNAT hostname asserting 400 invalidSubscription"
---

# Phase 188: Push + Email Hygiene Verification Report

**Phase Goal:** The push test route cannot trigger an unbounded held-send fan-out (MED-07); notification sender identity is server-derived so a member cannot spoof another actor as notif sender (MED-08); push status is not observable via row-deletion races (LOW-05); fan-out is not awaited unboundedly inside the request response (LOW-06); `pushEndpointOk` screens the resolved endpoint IP against loopback/private networks (LOW-07); and stale queued-email claims cannot steal a row being retried by another worker (LOW-08).
**Verified:** 2026-12-16T12:40:40Z
**Status:** gaps_found
**Re-verification:** No — initial verification

## Goal Achievement

### Observable Truths

| #   | Truth   | Status     | Evidence       |
| --- | ------- | ---------- | -------------- |
| 1 | MED-07 (D-01): `/test` is budgeted via `tooMany('pushtest|'+user.id, 10, 15*60*1000)`; first 10 calls return 200, 11th returns 429 `tooManyAttempts` | ✓ VERIFIED | `server.js:9077-9079` places the budget after the `PUSH.enabled` gate and before `readJson`; passing cell in `test/push-email-hygiene.test.mjs:173-183` |
| 2 | MED-07 (D-03): registration POST refuses a 9th distinct endpoint for the same (workspace,user) at the 8-device cap with 409 `pushDeviceLimit` and writes no row; re-POSTing an existing endpoint at the cap still returns 200 | ✓ VERIFIED | `server.js:9032-9036` (count check on `!existing`, no delete in POST path); cell passes at `test/push-email-hygiene.test.mjs:187-202`. Caveat: count-then-insert across awaits is not atomic — concurrent POSTs can exceed 8 (WR-05, warning below) |
| 3 | MED-07/LOW-06 (D-02, D-13): every `sendPushFor` send passes `{ timeout: 10000 }`; a `#hang` sink endpoint does not hold the `/test` response beyond the deadline | ✓ VERIFIED | Single send call `server.js:3302` passes `{ timeout: PUSH_SEND_TIMEOUT_MS }` (`PUSH_SEND_TIMEOUT_MS = 10_000` at 3110); sink captured `timeout === 10000`; cell at `test/push-email-hygiene.test.mjs:232-251` passes |
| 4 | LOW-06 (D-04): doc-PUT push fan-out is post-commit fire-and-forget with `.catch(logWarn)` — a `#delay4000` sink does not delay the PUT and the send is still recorded afterwards | ✓ VERIFIED | `server.js:14147` is `if (PUSH.enabled && newNotifs.length) sendPushFor(row, next, newNotifs).catch(err => logWarn(...))` (not awaited, same shape as email/webhook twins); cell at `test/push-email-hygiene.test.mjs:206-228` measures < 1.5s and polls the delayed send |
| 5 | MED-08 (D-05, D-06): a doc-PUT notif row whose client-supplied `by` is forged renders the authenticated actor in both the push payload title and the email outbox `ctx.by` | ✓ VERIFIED | MED-04 attribution block at `server.js:2872-2904` forces `by: memberId` for new rows and pins stored rows; consumers at `server.js:3282` (title) and `server.js:3406` (`ctx.by`) read only post-attribution `n.by`; pin cell passes at `test/push-email-hygiene.test.mjs:255-286`. Pin tests are green pre-fix by design (D-05; no production change) |
| 6 | LOW-05 (D-07): `/api/me/push-subscriptions/test` answers uniform `200 {ok:true}` for unknown or other-member endpoints with zero sends; GET subscription projection omits `last_seen_at`; non-member still gets 404 (public endpoint) | ✓ VERIFIED | `/test` row-lookup 404 removed (`server.js:9088-9106`); GET SELECT projects only `endpoint, label, created_at` (`server.js:8970`); cells at `test/push-email-hygiene.test.mjs:290-309` and `test/push-server.test.mjs:479-506` pass |
| 7 | LOW-05 prohibition: closure must not weaken the non-member 404 or the workspace/membership gates — only the row-existence 404 becomes uniform 200 (D-07) | ✗ FAILED | CR-01 confirmed: `resolveEndpointSafe` runs before `pushSubscriptionWorkspace` on POST (`server.js:8996` before `9007`) and `/test` (`server.js:9083` before `9084`). A signed-in non-member gets `400 invalidSubscription` for private-resolving endpoints vs `404 workspaceNotFound` for public/unknown ones — a new internal-DNS oracle outside the documented guard ladder (`8936-8939`) |
| 8 | LOW-07 (D-08, D-09): registration POST and `/test` resolve the endpoint hostname via `ssrfOk` and deny loopback, RFC1918, link-local, ULA and unspecified addresses with 400 `invalidSubscription`; a public address is allowed; DELETE stays on the synchronous `pushEndpointOk` check | ✓ VERIFIED | `resolveEndpointSafe` at `server.js:3126-3137` reuses `ssrfOk`; POST check at 8996, `/test` check at 9083, DELETE at 9046-9057 uses only `pushEndpointOk`; cell at `test/push-email-hygiene.test.mjs:313-341` passes for the five canonical ranges tested. See truth 9 for the remaining bypass/fail-open holes |
| 9 | LOW-07 requirement-level: resolved-IP screening rejects loopback/private-network endpoints without bypass or production fail-open | ✗ FAILED | WR-07 confirmed at `webhook-ssrf.js:23-29`: `deniedIp` does not normalize IPv4-mapped IPv6 (`::ffff:127.0.0.1`, `::ffff:10.0.0.5`) and omits CGNAT `100.64/10`; WR-02 confirmed at `server.js:3126-3137`: `PUSH_TEST_DNS_MAP` is consulted whenever set (no test-mode gate, public `93.184.216.34` fallback for unmapped hostnames), silently disabling screening if ever present in production |
| 10 | LOW-08 (D-10): a due row whose `claimed_until` is in the future is skipped (zero send, remains pending); once `claimed_until <= now` the next pass claims and delivers | ✓ VERIFIED | Claim predicate `server.js:4293-4296`; cell at `test/push-email-hygiene.test.mjs:387-402` passes |
| 11 | LOW-08 (D-10): the claim UPDATE sets `attempt = attempt + 1, claimed_until = ?` and requires `id = ? and attempt = ? and status in ('pending','failed') and (claimed_until is null or claimed_until <= ?)`; a stale snapshot carrying an old attempt cannot re-claim | ✓ VERIFIED | Exact SQL at `server.js:4294-4295`; params `[atMs + EMAIL_CLAIM_LEASE_MS, d.id, d.attempt, 'pending', 'failed', atMs]` with `EMAIL_CLAIM_LEASE_MS = 2 * 60 * 1000` at 4263. Caveat: lease clock is pass-entry `atMs`, not claim time (WR-03, warning below) |
| 12 | LOW-08 (D-11/D-12): `email_outbox` carries `claimed_until integer` in both `server.js` SCHEMA and `db-adapter.mjs` SQLITE_SCHEMA; `pgSchemaVariant()` renders it `bigint` via `PG_EPOCH_COLUMNS`; boot `adapterEnsureColumn` adds it additively with backend-conditional def | ✓ VERIFIED | `server.js:852`, `db-adapter.mjs:415`, `PG_EPOCH_COLUMNS` entry at `db-adapter.mjs:608`, `adapterEnsureColumn('email_outbox', 'claimed_until', backendKind === 'pg' ? 'bigint' : 'integer')` at `server.js:1323`; `test/db-adapter.test.mjs:304-305` passes and mirror test green |
| 13 | LOW-08 lease release: every outcome update (delivered, malformed-ctx dead, `emailFailDelivery` dead and failed) clears `claimed_until = null` | ✓ VERIFIED | Four occurrences at `server.js:4270, 4278, 4308, 4327`; release cells at `test/push-email-hygiene.test.mjs:404-429` pass; malformed-ctx release is grep-verified only (no dedicated cell) |
| 14 | SEC-09 phase gate: `npm test` green (`ℹ fail 0`) and `npm run format:check` exits 0; no new npm packages | ✓ VERIFIED | Re-run in this verification: `npm test` → 3787 tests / 3753 pass / 0 fail / 34 skipped, exit 0; `npm run format:check` → exit 0; `git diff 9dace55e..HEAD -- package.json package-lock.json` empty |
| 15 | SC7: named regression tests fail pre-fix, pass post-fix, for each finding | ✓ VERIFIED | Commit order verified in `git log --reverse`: test-only commit `20ccf19c` precedes feat `18ed67ce` (9 test cells present pre-fix; commit records 6 `not ok`), test-only `68da47ac` precedes feat `c7a424f5` (commit records 4 `not ok`); all cells pass post-fix in the 62-test targeted run. MED-08 pin tests are green pre-fix by design (D-05 — existing MED-04 mechanism) |

**Score:** 13/15 truths verified (0 present, behavior-unverified)

### Required Artifacts

| Artifact | Expected    | Status | Details |
| -------- | ----------- | ------ | ------- |
| `test/push-email-hygiene.test.mjs` | New regression suite: push cells + LOW-08 lease cells (10 cells) | ✓ VERIFIED | 429 lines, all cells substantive against real server/SQLite/sink, passing in targeted run |
| `test/push-server.test.mjs` | Extended sink module (`#delay<ms>`, `#hang`, options capture); f6 expectations 404→200 | ✓ VERIFIED | Sink signature `(sub, payload, options)` records `timeout`, emulates delay/hang; f6 asserts uniform 200 for peer/unknown and 404 for stranger |
| `test/helpers/server.mjs` | `BASE_ENV` fake-DNS default `PUSH_TEST_DNS_MAP: '{}'` | ✓ VERIFIED | Line 35 present |
| `server.js` | `PUSH_SEND_TIMEOUT_MS`, `PUSH_MAX_DEVICES`, `resolveEndpointSafe`, budget/cap/screening/uniform-200/detach, lease claim + schema/migration + release | ✓ VERIFIED (with gaps) | All symbols/statements present; CR-01 ordering and WR-02/WR-07 screening holes recorded in gaps |
| `db-adapter.mjs` | SQLITE_SCHEMA mirror + `PG_EPOCH_COLUMNS` `claimed_until` | ✓ VERIFIED | Column at line 415, entry at 608; mirror/epoch tests pass |
| `test/db-adapter.test.mjs` | `claimed_until bigint` pg-variant + `claimed_until integer` SQLite assertions | ✓ VERIFIED | Lines 304-305 present; suite green |
| `src/core/push.js`, `src/actions/actions.js`, 5 locale catalogues | 409 `pushDeviceLimit` surfaced as `deviceLimit` code + `err.pushDeviceLimit` toast/copy in all 5 catalogues | ✓ VERIFIED | Code at `push.js:240`, `actions.js:2761`; key present in en/fr/es/de/nl line 1761; error-codes/catalogue/i18n suites 77/77 pass |

### Key Link Verification

| From | To  | Via | Status | Details |
| ---- | --- | --- | ------ | ------- |
| POST `/api/me/push-subscriptions` | `pushEndpointOk` → `resolveEndpointSafe` → foreign 409 → cap → insert/replace | route handler | ⚠️ WIRED WITH ORDERING GAP | Chain wired; `resolveEndpointSafe` runs before `pushSubscriptionWorkspace` (CR-01) |
| `/test` route | `tooMany('pushtest|'+user.id)` → `resolveEndpointSafe` → membership 404 → `sendPushFor(..., true, endpoint)` → `200 {ok:true}` | route handler | ⚠️ WIRED WITH ORDERING GAP | Budget and uniform 200 verified; screening runs before membership (CR-01) |
| doc-PUT post-commit block (`server.js:14147`) | `sendPushFor(row, next, newNotifs).catch(logWarn)` → `send(..., { timeout: 10000 })` → sink module | detached promise | ✓ WIRED | Not awaited; test proves PUT latency and delayed send |
| `sendPushFor` title (`server.js:3282`) and `queueNotifEmails` `ctx.by` (`server.js:3406`) | Server-derived `by` from `mergeClientDoc` (`server.js:2872-2904`) | `n.by` read | ✓ WIRED | Pin test proves forged `by` displays `Peer` in both consumers |
| `fail(res, 409, 'pushDeviceLimit', ...)` | `err.pushDeviceLimit` en/fr/es/de/nl → `push.js` `deviceLimit` → `actions.js` toast | code mapping + catalogue | ✓ WIRED | Greps confirmed all 5 catalogues and both clients; error-codes parity green |

### Data-Flow Trace (Level 4)

| Artifact | Data Variable | Source | Produces Real Data | Status |
| -------- | ------------- | ------ | ------------------ | ------ |
| `/test` budget | `tooMany('pushtest|'+user.id, ...)` | in-memory throttle Map | Yes — real per-user counter | ✓ FLOWING |
| Device cap | `select count(*) as n from push_subscriptions ...` | SQLite/pg query | Yes — real row count | ✓ FLOWING |
| Doc-PUT detached push fan-out | `newNotifs` from `docFromClient` diff → `sendPushFor` → `pushSender` | stored doc transaction result + DB rows | Yes — sink recorded the delayed/detached send | ✓ FLOWING |
| Push title / email `ctx.by` | `authority.get(n.by)?.name` / `n.by` after attribution | memberships+users join / server-derived attribution | Yes — pin test observed `Peer` and outbox `ctx.by` | ✓ FLOWING |
| Email lease claim | `claimed_until` column + claim predicate | SQLite/pg update | Yes — held lease skipped, expired delivered, release on failure/dead | ✓ FLOWING |
| Endpoint screening | `resolveEndpointSafe(endpoint)` → `ssrfOk` → `deniedIp` | `dns.lookup` in prod / `PUSH_TEST_DNS_MAP` in tests | Yes in tests — five denied hostnames refused; production seam is fail-open if env set (WR-02) | ⚠️ FLOWING WITH SEAM CAVEAT |

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
| -------- | ------- | ------ | ------ |
| Phase push/lease/adapter regression suites | `node --test test/push-email-hygiene.test.mjs test/push-server.test.mjs test/db-adapter.test.mjs` | exit 0 — tests 62, pass 61, fail 0, skipped 1 (pre-existing) | ✓ PASS |
| Full phase gate (SEC-09) | `npm test` | exit 0 — tests 3787, pass 3753, fail 0, skipped 34 | ✓ PASS |
| Format gate | `npm run format:check` | exit 0 — "All matched files use Prettier code style!" | ✓ PASS |
| Locale/error-code parity | `node --test test/error-codes.test.mjs test/catalogue.test.mjs test/i18n-core-features.test.mjs` | exit 0 — tests 77, pass 77, fail 0 | ✓ PASS |
| Red-first commit ordering | `git log --oneline --reverse 9dace55e..HEAD` + `git show --stat 20ccf19c` / `68da47ac` | test-only commits precede feat commits; 9 test cells present pre-fix; summaries/commit messages record 6 and 4 `not ok` pre-fix | ✓ PASS (static evidence; MED-08 pins pre-fix green by design) |
| No debt markers in phase-touched files | `grep -nE "TBD\|FIXME\|XXX\|TODO\|HACK\|PLACEHOLDER"` on all 13 modified files | no matches | ✓ PASS |

### Probe Execution

| Probe | Command | Result | Status |
| ----- | ------- | ------ | ------ |
| — | No probes declared in PLAN/SUMMARY and no `scripts/*/tests/probe-*.sh` files exist | N/A — no runnable probes for this phase | SKIP |

### Requirements Coverage

| Requirement | Source Plan | Description | Status | Evidence |
| ----------- | ---------- | ----------- | ------ | -------- |
| MED-07 | 188-01 | Push test route cannot trigger unbounded held-send fan-out | ✓ SATISFIED | Budget 10/15min + 8-device cap + 10s send timeout verified in code and tests (see warnings WR-01/WR-05 for residual hardening) |
| MED-08 | 188-01 | Notification sender identity server-derived; no spoofing | ✓ SATISFIED | `mergeClientDoc` attribution forces `by: memberId`; push title and email `ctx.by` pin tests pass |
| LOW-05 | 188-01 | Push status not observable via row-deletion races (no existence oracle) | ✗ BLOCKED | Row-existence oracle closed (uniform `/test` 200, GET drops `last_seen_at`), but CR-01 introduces a new per-endpoint internal-DNS oracle on the non-member path, violating the phase's own no-oracle prohibition |
| LOW-06 | 188-01 | Push fan-out not awaited unboundedly in request response | ✓ SATISFIED | Doc-PUT post-commit `sendPushFor(...).catch(logWarn)`, not awaited; latency cell passes |
| LOW-07 | 188-01 | `pushEndpointOk` screens resolved endpoint IP against loopback/private networks | ✗ BLOCKED (partial) | Screening exists via `resolveEndpointSafe`/`ssrfOk` and canonical ranges are refused, but pre-membership ordering (CR-01), IPv4-mapped IPv6/CGNAT bypass (WR-07), and fail-open `PUSH_TEST_DNS_MAP` seam (WR-02) leave the goal unmet |
| LOW-08 | 188-02 | Stale queued-email claims cannot steal a row being retried by another worker | ✓ SATISFIED | Lease-stamped CAS predicate, schema mirror/pg bigint, boot migration, lease release on every outcome; three lease cells + db-adapter assertions pass (WR-03 clock caveat noted) |
| SEC-09 | 188-02 | Phase gate (group ID for push+email hygiene): full suite green, format clean, no new deps | ✓ SATISFIED | `npm test` 3787/3753/0 fail exit 0; `format:check` exit 0; package.json/lock untouched |

**Orphaned requirements:** None — every ID mapped to Phase 188 in `.planning/REQUIREMENTS.md` (MED-07, MED-08, LOW-05, LOW-06, LOW-07, LOW-08 under SEC-09) is claimed by a PLAN (`188-01`: MED-07, MED-08, LOW-05, LOW-06, LOW-07; `188-02`: LOW-08, SEC-09). Informational: the REQUIREMENTS.md Traceability row still reads `SEC-09 | 188 | Not started` despite the checked-off requirement boxes.

### Anti-Patterns Found

| File | Line | Pattern | Severity | Impact |
| ---- | ---- | ------- | -------- | ------ |
| `server.js` | 8996, 9007; 9083, 9084 | Screening (`resolveEndpointSafe`) before membership gate (`pushSubscriptionWorkspace`) — CR-01 | 🛑 Blocker | Non-member gets 400 vs 404 depending on endpoint DNS resolution: internal-network resolution oracle and broken no-oracle ladder; also performs outbound DNS before authorization |
| `server.js` | 3126-3137 | `PUSH_TEST_DNS_MAP` read whenever env set, public fallback, no test-mode gate — WR-02 | ⚠️ Warning | Fail-open SSRF screening seam if env var ever appears in production; trailing-dot hostname bypasses keyed map |
| `webhook-ssrf.js` | 23-29 | `deniedIp` misses IPv4-mapped IPv6 and CGNAT — WR-07 | ⚠️ Warning | `::ffff:127.0.0.1` / `::ffff:10.0.0.5` pass screening and reach loopback/private on dual-stack hosts |
| `server.js` | 8977-9043 | Registration POST has no `tooMany` budget and `resolveEndpointSafe` has no lookup timeout — WR-01 | ⚠️ Warning | Signed-in user can queue unbounded hanging DNS lookups; `/test` budget bounds attempts not wall time |
| `server.js` | 4364, 4295 | Lease stamp derived from pass-entry `atMs`, not claim time — WR-03 | ⚠️ Warning | A pass exceeding 120 s (slow/failing SMTP backlog) stamps late rows with an already-past `claimed_until`, allowing another worker to re-claim a row still being sent |
| `server.js` | 4308 | Malformed-ctx dead update omits `and attempt = ?` guard — WR-04 | ⚠️ Warning | Unconditional update could overwrite a newer attempt's outcome after lease expiry |
| `server.js` | 9032-9042 | Device-cap count then insert across awaits, no transaction — WR-05 | ⚠️ Warning | Concurrent POSTs can both observe 7 and insert, exceeding the 8-device bound |
| `src/core/push.js` | 234-240 | `enablePush` does not unsubscribe local PushManager subscription on `!r.ok` — WR-06 | ⚠️ Warning | Device-limit refusal leaves orphaned browser subscription; toggle state (`settings.js:570`) can show enabled while server has no row |
| `src/actions/actions.js` | 2774-2778 | `pushTest` ignores server error for 429 — IN-01 | ℹ️ Info | New `/test` budget refusal shows generic `toast.pushTestFailed` instead of keyed `tooManyAttempts` copy |
| `src/locales/de.json` | 1761 | Informal register differs from adjacent formal push error strings — IN-02 | ℹ️ Info | Minor copy tone inconsistency |
| `server.js` | 8996 | Screening before `existing` lookup — IN-03 | ℹ️ Info | Re-POST/replace of an already-stored endpoint now depends on live DNS |
| `.planning/REQUIREMENTS.md` | 66 | Traceability table row still `Not started` while requirement boxes are checked | ℹ️ Info | Documentation staleness only |

No `TBD`/`FIXME`/`XXX` markers found in phase-modified files.

### Human Verification Required

None beyond gap closure. All behavior-dependent truths (budget/cap/deadline/detached fan-out/lease transitions) are exercised by passing automated tests; the device-limit toast copy is covered by the catalogue/error-code suites. A visual Settings-panel check of the `err.pushDeviceLimit` toast after gap closure is optional.

### Gaps Summary

The push and email hygiene mechanics themselves are implemented and test-pinned: the `/test` budget, 8-device cap, 10 s send deadline, detached doc-PUT fan-out, uniform `/test` response with `last_seen_at` dropped, MED-08 sender pinning, and the LOW-08 lease-stamped claim with schema mirror/pg widening/boot migration/lease release all exist in code and pass the 62-test targeted run, the 3787-test full suite, and the format gate.

However, the phase goal is not fully achieved. The open code-review BLOCKER **CR-01** is real in the code: `resolveEndpointSafe` runs before `pushSubscriptionWorkspace` on both push routes, so any signed-in non-member can distinguish private-resolving endpoints (`400 invalidSubscription`) from public/unknown endpoints (`404 workspaceNotFound`) — an internal-network resolution oracle that breaks the documented no-oracle guard ladder and directly violates the LOW-05 prohibition that closure must not weaken the non-member 404 or the workspace/membership gates. In addition, the LOW-07 screening is incomplete: `ssrfOk`'s deny-list misses IPv4-mapped IPv6 loopback/private addresses and CGNAT (`::ffff:127.0.0.1` passes), and `PUSH_TEST_DNS_MAP` is an ungated fail-open override whenever set in the environment. The remaining review warnings (WR-01 DNS lookup throttle/timeout, WR-03 claim-time lease clock, WR-04 malformed-ctx attempt guard, WR-05 non-atomic cap, WR-06 orphaned browser subscription) are real hardening gaps to address alongside the blocker, but the two failed truths above are what block phase completion.

---

_Verified: 2026-12-16T12:40:40Z_
_Verifier: the agent (gsd-verifier)_
