# Phase 188: Push + Email Hygiene - Research

**Researched:** 2026-12-16
**Domain:** Node.js server security hardening — browser-push fan-out + notification-email outbox (`server.js`, single ~14k-line process)
**Confidence:** HIGH (codebase-verified; no new external packages)

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions

### Send budget & deadline (MED-07 + LOW-06)

- **D-01:** The `/api/me/push-subscriptions/test` route is budgeted via `tooMany` keyed on `user.id`, **10 calls / 15 min** — mirrors the sibling streaming-route budget (`server.js:13058`, "the streaming cost is the guarded resource"); the outbound push exchange held in-response is the same kind of guarded resource.
- **D-02:** The awaited push exchange is bounded via the web-push `options.timeout` at **~10s** (web-push 4.0.0 applies a timeout only when a number is passed — `server.js:3020` currently passes none). The same bound applies to the test route and the background fan-out; no raced-deadline timer (rejected as belt-and-suspenders redundancy).
- **D-03:** Subscription-row growth is bounded: per-(workspace, user) cap of **~8 devices**. Exact cap value and bookkeeping are the agent's discretion.
- **D-04:** The doc-PUT push fan-out (`server.js:14051` `await sendPushFor(row, next, newNotifs)`) becomes **post-commit fire-and-forget** with `.catch(logWarn)` — matching the email/webhook twin pattern already at `server.js:14041` (POL-02, T-67-04 discipline). No await into the response; the 10s timeout (D-02) bounds each send inside the detached promise.

### Sender-spoof scope (MED-08)

- **D-05:** MED-08 is treated as **pin + verify only**: the MED-04 server-derived `by` attribution block (`server.js:2857`, tagged Phase 186) already forces `by` to the authenticated actor on all doc-PUT paths (REST + MCP) before `newNotifs` is diffed — `sendPushFor` and `queueNotifEmails` consume only post-attribution rows. No new mechanism; regression tests pin the existing behavior.
- **D-06:** The spoof-pinning regression suite covers **both fan-out consumers**: the push payload title rendering (sender name in the push payload, `server.js:3233`) AND the email payload `by` field (`server.js:3382`) — same guarantee, two named pre-fix-failing tests.

### Status oracle & endpoint screening (LOW-05 + LOW-07)

- **D-07:** LOW-05 closes with **uniform external responses**: the `/test` route always answers `200 {ok:true}` regardless of the subscription row's fate (deleted on 404/410 or alive), and no caller-observable per-endpoint timing/`last_seen_at` signal leaks. No transactional select-delete redesign — the row lifecycle stays as-is internally.
- **D-08:** `pushEndpointOk` gains SSRF-style screening: **DNS-resolve the endpoint hostname and deny** loopback, RFC1918 private ranges, link-local (169.254.0.0/16, fe80::/10), ULA (fc00::/7), and 0.0.0.0/unspecified — at the **member-supplied routes only** (registration POST `/api/me/push-subscriptions` and `/test`). The fan-out sends to already-screened rows; no per-send re-resolution.
- **D-09:** Accepted risk: the registration-time/send-time TOCTOU window (DNS could re-resolve to a private IP between screening and send) is accepted — send-time re-resolution was explicitly rejected (a DNS lookup per fan-out send for a low-severity residual).

### Email claim semantics (LOW-08)

- **D-10:** The attempt-CAS claim in `deliverEmail` (`server.js:4230`, `update ... set attempt = attempt + 1 where id = ? and attempt = ?`) gains a **lease stamp**: a new `claimed_until` column set at claim time; the claim predicate also requires the lease to be unexpired, so a stale worker's late claim (matching the old attempt number) cannot re-claim a row another worker holds.
- **D-11:** The lease column is added via the existing `adapterEnsureColumn` pattern (as done for `sessions.last_seen_at`, `server.js:1279`) — no migration ceremony.
- **D-12:** Lease length **~2 minutes** — the SMTP send is the long pole; a crashed worker's claim self-heals fast. A slow send that outlives the lease may be re-claimed; acceptable (send itself is idempotent-tolerated at the MAILER layer).

### Regression discipline (cross-cutting)

- **D-13:** The 10s send deadline is regression-tested **behaviorally** through the existing `PUSH_SINK_MODULE` seam: a sink module whose hang exceeds the timeout must not hold the response beyond the deadline — pins behavior, not the `options.timeout` implementation detail.

### the agent's Discretion

- Exact `tooMany` key strings and budget window shape (follow existing style, D-01 values locked).
- Exact cap value for D-03 (≈8) and the refusal error key/HTTP status when the cap is hit (explicit error to the client — user unregisters manually; no silent eviction of the oldest device).
- Screening helper placement/shape for D-08 (e.g. a `resolveEndpointSafe`-style helper next to `pushEndpointOk`).
- Lease predicate SQL shape for D-10/D-12 (column default for existing rows must make them claimable).

### Deferred Ideas (OUT OF SCOPE)

- Webhook claim overlap (the backlog's needs-validation lead) — related claim-semantics territory but parked pending deployment observations; do not fold into LOW-08.
- Send-time IP re-resolution (TOCTOU closure) — explicitly rejected for this phase (D-09); revisit only if a future audit raises the residual.
</user_constraints>

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|------------------|
| MED-07 | Push test route cannot trigger an unbounded held-send fan-out (`server.js:sendPushFor.push-test-route-unbounded-held-send`). | D-01 budget at `/test` via `tooMany('pushtest\|'+user.id, 10, 15*60*1000)`; D-03 per-(workspace,user) device cap (~8) at registration POST; D-02 `{ timeout: 10_000 }` at `sendPushFor` send call. See Standard Stack, Code Examples §1–§3, Pitfalls 1–3. |
| MED-08 | Notification sender identity is server-derived so a member cannot spoof another actor as notif sender (`server.js:sendPushFor.forged-notif-sender-spoof`). | Pin + verify only (D-05/D-06). MED-04 attribution block at `server.js:2856-2889` already forces `by`; pin tests assert push payload title (`server.js:3233`) and email outbox `ctx.by` (`server.js:3362`). Two named regression tests, no production code change. See Architecture Pattern 5, Validation Architecture REQ-MED-08. |
| LOW-05 | Push status is not observable via row-deletion races (`server.js/sendPushFor/status-oracle-via-row-deletion`). | D-07: `/test` always `200 {ok:true}` after auth/sameOrigin/PUSH/validation/workspace/membership; remove the row-lookup 404 at `server.js:9002`; hide `last_seen_at` from the GET subscription response (`server.js:8908-8910`) — no client consumer. Existing `f6-peer`/`f6-none` test assertions change 404→200 (Pitfall 6). See Code Examples §4. |
| LOW-06 | Push fan-out is not awaited unboundedly inside the request response (`server.js:sendPushFor.unbounded-await-in-response`). | D-04: doc-PUT call site `server.js:14051` becomes fire-and-forget `.catch(logWarn)` mirroring email/webhook twins at `server.js:14047`/`14056`; D-02 timeout bounds each send in the detached promise. See Architecture Pattern 3, Code Examples §5. |
| LOW-07 | `pushEndpointOk` screens the resolved endpoint IP against loopback/private networks (`server.js/pushEndpointOk/no-resolved-ip-screening`). | D-08/D-09: reuse `ssrfOk` from `webhook-ssrf.js` (already imported at `server.js:90`; deny-list covers loopback/RFC1918/link-local/ULA/unspecified) at registration POST (`server.js:8928`) and `/test` (`server.js:8996`) only — NOT DELETE. Needs an injectable DNS seam for tests (Pitfall 4). See Standard Stack, Code Examples §6. |
| LOW-08 | Stale queued-email claims cannot steal a row being retried by another worker (bounded claim semantics) (`server.js:deliverEmail.stale-queued-email-claim`). | D-10/D-11/D-12: `claimed_until` column via `adapterEnsureColumn`; claim UPDATE at `server.js:4233` gains lease set + `(claimed_until is null or claimed_until <= ?)` predicate; ~2 min lease. **NB: the audit fingerprint's own description is membership-revocation survival, not claim-steal — see Open Question OQ-1.** |
</phase_requirements>

## Summary

Phase 188 is six surgical hardening fixes on two fan-out surfaces inside the monolithic `server.js`: browser-push subscription routes / `sendPushFor` (MED-07, MED-08, LOW-05, LOW-06, LOW-07) and the notification-email outbox claim in `deliverEmail` (LOW-08). No new npm packages, no new module files required, no schema migration ceremony — the two existing seams carry the tests: `PUSH_SINK_MODULE` (injected sender, `server.js:3107-3109`) for push, and the internal `POST /api/internal/email-pass` test route + `EMAIL_TEST_TOKEN` (`server.js:7874-7888`) for email.

The biggest planning traps are not the fixes themselves but the **test-fixture collisions** they create: (1) every existing push test registers `https://push.example.com/...` endpoints, which does not resolve offline — adding D-08 DNS screening without an injectable lookup seam breaks ~18 existing tests; (2) the injected sink module ignores the third `options` argument — a D-13 sink-hang regression needs the stub to emulate web-push's own `options.timeout` contract; (3) LOW-05's uniform-200 change flips two existing assertions (`f6-peer`, `f6-none`) from 404 to 200; (4) adding `claimed_until` to `server.js` `SCHEMA` must be mirrored byte-identically in `db-adapter.mjs` `SQLITE_SCHEMA` and registered in `PG_EPOCH_COLUMNS`.

**Primary recommendation:** Implement in one plan per surface (push routes + `sendPushFor`; email claim lease) or a single sequential plan on `server.js`. Reuse `ssrfOk` (`webhook-ssrf.js:31`) for D-08 rather than writing new IP-range logic, add a test-token-gated fake DNS resolver modeled on `webhookTestLookup` (`server.js:4365-4367`), and extend the generated sink module in `test/push-server.test.mjs` with `#delay<ms>` plus `options.timeout` emulation.

## Architectural Responsibility Map

| Capability | Primary Tier | Secondary Tier | Rationale |
|------------|-------------|----------------|-----------|
| Push test-route budget + device cap (MED-07, D-01/D-03) | API / Backend (`server.js` route handler) | — | `tooMany` is an in-process Map keyed on session `user.id`; cap is a DB row count at the POST insert site. |
| Push send deadline (D-02) | API / Backend (`sendPushFor` → transport adapter) | — | `web-push` `options.timeout` is applied inside the sender library at the outbound socket; server passes it at the single `send()` call (`server.js:3254`). |
| Doc-PUT fan-out detach (LOW-06, D-04) | API / Backend (post-commit block in the doc-PUT handler) | — | Response latency is owned by the HTTP handler; the fix is moving the promise off the response path after the transaction commits. |
| Sender attribution (MED-08) | API / Backend (doc-PUT attribution block) | — | Already server-derived at `server.js:2856-2889`; this phase only pins it via tests. |
| Push endpoint IP screening (LOW-07, D-08) | API / Backend (`pushEndpointOk` helper + registration/`/test` routes) | — | Destination validation against resolved IPs (`ssrfOk`) happens at member-supplied routes before any row is written or send fires. |
| Push status-oracle closure (LOW-05, D-07) | API / Backend (`/test` + GET subscription response) | — | External response uniformity is an HTTP response contract; internal row lifecycle stays unchanged. |
| Email claim lease (LOW-08, D-10..D-12) | Database / Storage (`email_outbox` schema + claim UPDATE) | API / Backend (`deliverEmail`) | Lease is a DB column and an atomic conditional UPDATE — the CAS predicate lives in SQL. |

## Standard Stack

### Core

| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| `web-push` (already a dependency, pinned) | `4.0.0` | VAPID browser-push transport | Existing dependency. `package.json` pins `"web-push": "4.0.0"` exactly. `options.timeout` is a numeric millisecond socket timeout applied to the HTTP request (`node_modules/web-push/src/web-push-lib.js`). No version change. |
| `node:test` + `node:assert` (builtin) | Node >= 24 (`package.json` `engines`) | Test harness | Project standard: `npm test` = `node --test --test-concurrency=2 --test-timeout=120000 test/*.test.mjs`. Real `server.js` spawned per test via `test/helpers/server.mjs`. |
| `webhook-ssrf.js` (in-repo) | current | SSRF screening (`ssrfOk`) | Already imported in `server.js:90`. `ssrfOk(urlStr, { lookup })` resolves the hostname and denies loopback, RFC1918, link-local (IPv4 + IPv6), ULA, unspecified — exactly D-08's list. Zero new code. |

### Supporting

| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| `db-adapter.mjs` `ensureColumn` (in-repo) | current | Additive column migration for `email_outbox.claimed_until` | D-11 — mirrors `sessions.last_seen_at` at `server.js:1279`. |
| `PUSH_SINK_MODULE` seam (in-repo) | current | Injected push sender for tests | D-13 and all push fan-out regression tests; `server.js:3107-3109` dynamic-imports the module and reads its `sendNotification`. |
| `tooMany` (in-repo) | current | In-memory rate budget | D-01 — mirrors `backupdownload|${user.id}` at `server.js:13531`. |

### Alternatives Considered

| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| `ssrfOk` from `webhook-ssrf.js` | Hand-written `deniedIp` helper next to `pushEndpointOk` | Rejected: duplicates the exact deny-list (`webhook-ssrf.js:23-29`) and drifts from the webhook standard. `ssrfOk` already takes an injectable `lookup` option (`webhook-ssrf.js:31-32`). |
| Real `dns.lookup` in D-08 | Stubbed resolver module via env seam | Production must resolve real DNS. Tests need a seam — see Pitfall 4 (recommend an env-token-gated fake lookup map, default unmapped hosts to public `93.184.216.34` like `webhookTestLookup`). |
| `Promise.race` deadline timer around send | `web-push` `options.timeout` | Rejected by D-02 (socket not cancelled; belt-and-suspenders redundancy). |

**Installation:**
```bash
# No new packages. All changes are in-repo (server.js, db-adapter.mjs, tests).
```

**Version verification:** No package installed or upgraded this phase. `web-push@4.0.0` is already pinned in `package.json`; its `options.timeout` handling was verified in `node_modules/web-push/src/web-push-lib.js` (`if (typeof options.timeout === 'number') timeout = options.timeout;` ~217-218, applied to request details ~312-313, socket timeout error `Socket timeout` ~389-391) `[VERIFIED: node_modules/web-push/src/web-push-lib.js:217-218,312-313,389-391]`.

## Package Legitimacy Audit

**N/A — this phase installs no external packages.** All behavior changes use existing pinned dependencies (`web-push@4.0.0`), in-repo modules (`webhook-ssrf.js`, `db-adapter.mjs`), and existing test seams (`PUSH_SINK_MODULE`, `EMAIL_TEST_TOKEN`).

| Package | Registry | Age | Downloads | Source Repo | Verdict | Disposition |
|---------|----------|-----|-----------|-------------|---------|-------------|
| — (none added) | — | — | — | — | — | — |

**Packages removed due to [SLOP] verdict:** none
**Packages flagged as suspicious [SUS]:** none

## Project Constraints (from AGENTS.md)

- **Release tagging (mandatory for code-bearing pushes):** any push to `main` touching files outside `.planning/` requires a new `v*` tag by explicit SHA and a matching `package.json` version bump; `docker-publish` in `.github/workflows/ci.yml` only runs on `v*` tag pushes. This phase touches `server.js` + tests → code-bearing.
- **Never code before a phase plan exists and is validated** (global AGENTS.md GSD section).
- **Do not hand-roll what an existing tool/module already does** (`ssrfOk`, `tooMany`, `adapterEnsureColumn`, `PUSH_SINK_MODULE`).
- **Verify before inventing APIs/signatures/paths** (context7 / grep / read).
- **No opportunistic refactors outside the request scope** — note observations at the end instead.
- **Definition of done:** build/tests/lint pass or failure documented; cite verification commands in the final report.
- **Docs updated at end of phase** (bilingual wiki EN/FR per project convention if user-visible behavior changes; locale catalogues ×5 if any new error key is surfaced).
- **i18n parity:** new user-facing error keys need entries in all five `src/locales/{en,fr,es,de,nl}.json` (existing tests enforce catalogue parity).
- **Commit discipline:** atomic commits, GSD state kept up to date.

## Architecture Patterns

### System Architecture Diagram

```
                    ┌─────────────────────────────────────────────────────────┐
                    │  server.js (single Node process, ~14k lines)           │
                    └─────────────────────────────────────────────────────────┘

  Browser SPA (src/core/push.js)
      │ POST /api/me/push-subscriptions        POST /api/me/push-subscriptions/test
      ▼                                              ▼
  requireUser → sameOrigin → PUSH.enabled       requireUser → sameOrigin → PUSH.enabled
      │                                              │
      │ ── [D-01] tooMany('pushtest|<uid>',10,15m) ──┤  429 tooManyAttempts
      ▼                                              ▼
  readJson → pushEndpointOk (sync https+len)    readJson → pushEndpointOk (sync)
      │                                              │
      ▼                                              ▼
  [D-08] resolveEndpointSafe(endpoint)          [D-08] resolveEndpointSafe(endpoint)
    ssrfOk(endpoint,{lookup}) → deny private      400 invalidSubscription on deny
      │                                              │
      ▼                                              ▼
  workspace + membership                         workspace + membership  (404 unchanged)
      │                                              │
      ▼                                              ▼
  [D-03] count rows (ws,user) ≥ cap?            [D-07] no row 404 — row lookup optional
    → explicit refusal (no eviction)                   (send only if caller owns row)
      │                                              │
      ▼                                              ▼
  insert or replace push_subscriptions          sendPushFor(...,isTest=true,onlyEndpoint)
                                                     │  [D-02] send(sub,payload,{timeout:10s})
                                                     │  [D-13] sink hang bounded by timeout
                                                     ▼
                                               200 {ok:true}  [D-07] uniform

  Doc PUT handler (server.js ~13975)
      │  newNotifs diffed; transaction commits; attribution already server-derived (MED-04)
      ├─ emailClaims  → runEmailDeliveryPass().catch(logWarn)       (existing, 14047)
      ├─ push         → [D-04] sendPushFor(row,next,newNotifs).catch(logWarn)  (was await, 14051)
      └─ webhookClaims→ runWebhookDeliveryPass().catch(logWarn)     (existing, 14056)

  Email outbox pass (runEmailDeliveryPassNow → deliverEmail)
      │  due select: status in (pending,failed) AND next_attempt_at <= atMs
      ▼
  [D-10] claim UPDATE: attempt=attempt+1, claimed_until = atMs + LEASE_MS
         WHERE id=? AND attempt=? AND status in (?,?) AND (claimed_until IS NULL OR claimed_until <= ?)
      ├─ changes=0 → {skipped:1}
      └─ changes=1 → MAILER.send... → delivered / failed (backoff)
```

### Pattern 1: Budget-per-guarded-resource (`tooMany`)

**What:** In-memory `Map` counter keyed on a resource string; first call starts a window, each call increments, `> max` refuses.

**Verified current code (`server.js:7711-7721`)** `[VERIFIED: server.js:7711-7721]`:
```js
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

**Sibling precedent** `[VERIFIED: server.js:13531]`:
```js
if (tooMany(`backupdownload|${user.id}`, 10, 15 * 60 * 1000)) {
```
refused as `[VERIFIED: server.js:9210 pattern]`: `return fail(res, 429, 'tooManyAttempts', 'Too many attempts. Try again later.');`

**When to use:** D-01 — place on `/test` route after `requireUser` + `sameOrigin` + `PUSH.enabled`, before `readJson` / DNS / send. Key on `user.id` only (cross-workspace budget per D-01). Note `tooMany` consumes a slot on the very call that starts the window and on refusals (sibling tests: "ten attempted/refused attempts consume the budget — the 11th is 429").

### Pattern 2: Outbound transport deadline (`options.timeout`)

**What:** `web-push` `sendNotification(subscription, payload, options)` accepts `options.timeout` (ms); when numeric it becomes the socket timeout on the outbound request and causes a `Socket timeout` error.

**Current call site has no options** `[VERIFIED: server.js:3254]`:
```js
await send({ endpoint: row.endpoint, keys: { p256dh: row.p256dh, auth: row.auth } }, payload);
```
Becomes `await send({ endpoint: ... }, payload, { timeout: PUSH_SEND_TIMEOUT_MS });` with `PUSH_SEND_TIMEOUT_MS = 10_000` (D-02 ~10s). This single line governs both the test route and background fan-out (same `sendPushFor`).

### Pattern 3: Post-commit fire-and-forget (POL-02 / T-67-04)

**What:** Neither email, webhook, nor (after D-04) push delivery is awaited inside the HTTP response. Claims commit in the transaction; the pass fires post-commit with `.catch(logWarn)`.

**Verified twins** `[VERIFIED: server.js:14047,14051,14056]`:
```js
if (emailClaims) runEmailDeliveryPass().catch(err => logWarn(`email post-commit pass: ${err.message}`));
if (PUSH.enabled && newNotifs.length) await sendPushFor(row, next, newNotifs);
if (webhookClaims) runWebhookDeliveryPass().catch(err => logWarn(`webhook post-commit pass: ${err.message}`));
```
D-04 turns line 14051 into:
```js
if (PUSH.enabled && newNotifs.length) sendPushFor(row, next, newNotifs).catch(err => logWarn(`push post-commit fan-out: ${err.message}`));
```
`sendPushFor` already catches per-notif (`server.js:3267-3270`) and per-send (`server.js:3257-3265`); the outer catch is the standard defense.

**Reminder-loop site** (`server.js:3586-3590`) `[VERIFIED: server.js:3582-3590]` is already post-commit detached (comment "Post-commit fan-out — NEVER inside the transaction ... Uses the post-write doc") though it still `await`s `sendPushFor`; the D-02 timeout now bounds those sends too. Do not change it unless the planner chooses to mirror D-04 there (not required by the locked decisions; D-04 names `server.js:14051` only).

### Pattern 4: Uniform external response for oracle closure (D-07)

**Current `/test` tail** `[VERIFIED: server.js:8996-9014]`:
```js
if (!pushEndpointOk(endpoint)) return fail(res, 400, 'invalidSubscription', 'Invalid push subscription');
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
D-07 removes the row-lookup 404 (`server.js:9002`): after the membership gate, the route proceeds to `sendPushFor` (which finds zero rows for an unowned/unknown endpoint and returns without sending) and answers `200 {ok:true}`. Workspace/membership 404s, 400 `invalidSubscription`, and 429 `tooManyAttempts` remain (they are not per-endpoint oracles). GET list response at `server.js:8908-8910` currently selects `endpoint, label, created_at, last_seen_at` — `last_seen_at` has **no client consumer** (grep of `src/` finds none for subscription rows) and is the remaining 2xx oracle; drop it from the GET projection to satisfy D-07's "no caller-observable ... `last_seen_at` signal leaks" (DB column and internal update stay as-is).

### Pattern 5: Server-derived attribution + pin tests (MED-08)

**Attribution block already forces `by`** `[VERIFIED: server.js:2856-2889 — returns `{ ...n, by: memberId }`]`. Consumers:
- Push title `[VERIFIED: server.js:3233]`: `let title = pushTitle(recipientLocale, n, authority.get(n.by)?.name || profiles.get(n.by)?.name || 'Un membre');`
- Email `ctx.by` `[VERIFIED: server.js:3360-3362]`: `: authority.get(n.by)?.name || profiles.get(n.by)?.name || 'Un membre';` stored in the outbox `ctx` at `server.js:3376-3383`.

No production code change (D-05). Two pin tests as in `test/doc-put-merge-integrity.test.mjs` (Phase 186 pattern: second-member real session PUTs a forged `by` row → `by` coerced to actor). Push test reads the sink payload title; email test reads the `email_outbox` row `ctx` JSON. Both pass today → they are pin tests (documented in Assumptions/Open Questions).

### Pattern 6: Lease-stamped CAS claim (LOW-08)

**Current claim** `[VERIFIED: server.js:4230-4239]`:
```js
async function deliverEmail(d, atMs, sendFn) {
  const claimed = await db.run('update email_outbox set attempt = attempt + 1 where id = ? and attempt = ? and status in (?, ?)', [
    d.id,
    d.attempt,
    'pending',
    'failed',
  ]);
  if (!claimed.changes) return { skipped: 1 };
```
Target shape (D-10/D-12):
```js
const LEASE_MS = 2 * 60 * 1000;
const claimed = await db.run(
  "update email_outbox set attempt = attempt + 1, claimed_until = ? where id = ? and attempt = ? and status in (?, ?) and (claimed_until is null or claimed_until <= ?)",
  [atMs + LEASE_MS, d.id, d.attempt, 'pending', 'failed', atMs],
);
```
- `atMs` is the pass clock (`runEmailDeliveryPassNow` computes `const atMs = at instanceof Date ? ... : Number.isFinite(at) ? at : now();` `[VERIFIED: server.js:4311]`), so the lease uses the injected test clock and is deterministic.
- `claimed_until` default NULL → existing rows claimable (`claimed_until is null`).
- Schema: add `claimed_until integer` to BOTH `server.js:832-846` and `db-adapter.mjs:399-411` (`SQLITE_SCHEMA` mirror test) and to `PG_EPOCH_COLUMNS` (`db-adapter.mjs:592-605`) so pg widens to `bigint`; plus `await adapterEnsureColumn('email_outbox', 'claimed_until', 'integer');` near the other ensure calls (`server.js:1277-1308`). See Pitfall 3 for the pg `integer` overflow risk.
- `emailDeliveryChain` (`server.js:4294-4302`) serializes passes in one process; the lease is the cross-worker / crashed-worker / hostile-concurrency guard (D-10).

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Private/loopback/link-local/ULA/unspecified IP deny-list | New `deniedIp` in `server.js` | `ssrfOk` from `webhook-ssrf.js:31` (imported at `server.js:90`) | Exact list already implemented and tested (`webhook-ssrf.js:23-29`: 127/8, 10/8, 172.16/12, 192.168/16, 169.254/16, 0/8, `::1`, `fc/fd`, `fe80::/10`, `::`); returns `{ok:true,addresses}` / `{ok:false,reason}`; accepts `{ lookup }` for tests. |
| Rate budget | Per-route Map/counter | `tooMany(key, 10, 15*60*1000)` (`server.js:7711`) | Existing sweep, existing 429 shape, existing tests idiom. |
| Additive column migration | Raw ALTER / manual SQL | `adapterEnsureColumn` (`db-adapter.mjs:1091-1104`, used at `server.js:1279`) | Handles SQLite `pragma table_info` vs pg `information_schema`. |
| Injected push sender for tests | Mocking `web-push` module | `PUSH_SINK_MODULE` (`server.js:3107-3109`) | Already the sanctioned seam; sink module generated in `test/push-server.test.mjs:215-235`. |
| Email-pass test driver | Fake timers / waiting 30s tick | `POST /api/internal/email-pass` with `EMAIL_TEST_TOKEN` + injected `{ now, send }` (`server.js:7874-7888`) | Deterministic clock and send stub already wired; `test/email-outbox.test.mjs` uses it. |
| Fake DNS injection in tests | Monkey-patching `dns` | Test-token/env-gated lookup map modeled on `webhookTestLookup` (`server.js:4365-4367`) | Existing project pattern; unmapped hosts fall back to public `93.184.216.34`. |

**Key insight:** every mechanism this phase needs already exists as a project pattern; the work is composing them at new call sites plus writing the regression tests.

## Common Pitfalls

### Pitfall 1: D-08 DNS screening breaks every existing push test (and CI is offline)

**What goes wrong:** Existing push tests register/send to `https://push.example.com/send/...` (`test/push-server.test.mjs:34` CANONICAL and lines 403-465). `dns.lookup('push.example.com', { all: true })` fails with `ENOTFOUND` in this environment (verified with node this session). If the registration POST and `/test` call `ssrfOk(endpoint)` with the default real `dns.lookup`, every existing POST/test call returns 400 `invalidSubscription` and ~18 tests go red before any new test runs.

**Why it happens:** `pushEndpointOk` is synchronous today (`server.js:3091`); D-08 introduces async resolution at two member routes (`server.js:8928` POST, `server.js:8996` `/test`) while leaving DELETE (`server.js:8973`) synchronous.

**How to avoid:**
- Keep `pushEndpointOk` sync (https prefix + length) for syntax; add an async helper `resolveEndpointSafe(endpoint)` that calls `ssrfOk(endpoint, { lookup })`.
- Add a **test-only DNS seam** in the server process, mirroring prior projects: e.g. when `PUSH_TEST_LOOKUP` (or `PUSH_TEST_TOKEN`-gated JSON env) is set, use a map lookup with the `webhookTestLookup` default `['93.184.216.34']` for unmapped hostnames; otherwise use real `dns.lookup`. Precedent `[VERIFIED: server.js:4365-4367]`:
  ```js
  function webhookTestLookup(map) {
    return async hostname => (map?.[hostname] || ['93.184.216.34']).map(a => ({ address: a, family: a.includes(':') ? 6 : 4 }));
  }
  ```
  with the test server started with the env set (`test/helpers/server.mjs` `startServer({ env })`); default public fallback means existing `push.example.com` tests pass unchanged. Denial tests use an explicit map entry (`{'10.0.0.1': ['10.0.0.1']}` or a hostname mapped to `127.0.0.1` / `169.254.169.254` / `[::1]` / `fc00::1` / `fe80::1`).
- Only wire lookup injection when the test token/env is present — never accept a lookup map from a production request body (unlike the internal `webhookTestLookup` route which is token-gated and internal).

**Warning signs:** POST `/api/me/push-subscriptions` in tests starts returning 400 `invalidSubscription`; `f4`/`f5`/`f6` tests fail at subscribe.

### Pitfall 2: IPv6 hostname brackets + IP literals through `ssrfOk`

**What goes wrong:** `new URL('https://[::1]/x').hostname` is `[::1]` (bracketed). `dns.lookup('[::1]', {all:true})` fails (`ENOTFOUND`), while `dns.lookup('::1')` resolves. If the helper passes the bracketed hostname straight through, IPv6 literals may report `lookup-failed` (still denied, but with the wrong reason and potentially confusing tests). Also `ssrfOk` uses `dns.lookup` which resolves bare IP literals (`10.0.0.1`, `127.0.0.1`) without DNS — good for zero-network denial tests.

**How to avoid:** Inspect `webhook-ssrf.js:31-58` — `ssrfOk` already handles URL parsing (`new URL`) and strips brackets? Verified: `ssrfOk` parses `urlStr` itself and passes hostname to lookup; check the actual hostname handling when implementing; if needed strip `[ ]` before the injected lookup or let the injected fake map key both forms. Test both a hostname→127.0.0.1 mapping and an IP-literal `https://10.0.0.1/x`.

**Warning signs:** `ssrfOk` returns `reason: 'lookup-failed'` for IPv6 literal tests, or tests need real DNS.

### Pitfall 3: `claimed_until` schema mirror + pg bigint widening + ensureColumn def mismatch

**What goes wrong:**
1. Adding `claimed_until` only to `server.js` `SCHEMA` breaks `test/db-adapter.test.mjs:244` — `SQLITE_SCHEMA` in `db-adapter.mjs:399-411` must stay identical modulo comments/whitespace, and `test/db-adapter.test.mjs` enumerates tables and pg variants.
2. `PG_EPOCH_COLUMNS` (`db-adapter.mjs:592-605`) widens only listed epoch-ms columns (`created_at, updated_at, expires_at, last_seen_at, last_login_at, used_at, next_attempt_at, delivered_at, next_run_at, started_at, finished_at, claimed_at`) from `integer` to `bigint` in the pg variant. `claimed_until` is epoch-ms (`atMs + 120000`) and overflows pg 32-bit `integer` (2.1e9 ms ≈ 24.8 days after epoch) → it must be registered in `PG_EPOCH_COLUMNS`.
3. `adapterEnsureColumn('email_outbox', 'claimed_until', 'integer')` on pg runs `alter table email_outbox add column claimed_until integer` verbatim (no `pgSchemaVariant` rewrite — `db-adapter.mjs:1091-1104`), so on an existing pg database the column stays `integer` and will overflow. The ensure def should be `bigint` on pg or the helper/pg branch must widen — check how existing epoch ensure calls handle this (`server.js:1279` passes `'integer'` for `sessions.last_seen_at` — same latent issue in the repo; decide whether to mirror the existing convention or pass backend-appropriate def; at minimum the fresh-schema pg path gets `bigint` via `PG_EPOCH_COLUMNS`). Document the choice.
4. `email_outbox` schema in `server.js` is at `832-846` (`delivered_at integer` last column); append `claimed_until integer` before the closing paren and mirror in `db-adapter.mjs:399-411`.

**How to avoid:** change both schema definitions in the same commit; add `'claimed_until'` to `PG_EPOCH_COLUMNS`; verify with `node --test test/db-adapter.test.mjs`.

**Warning signs:** db-adapter mirror test fails; pg variant test shows `claimed_until integer` where bigint expected.

### Pitfall 4: D-13 behavioral sink-hang test — the stub ignores the third `options` argument

**What goes wrong:** The existing generated sink module is `export async function sendNotification(sub, payload) { ... }` (`test/push-server.test.mjs:223`) — it never reads `options.timeout`. Passing `{ timeout: 10_000 }` as the third argument to `send()` cannot bound a stub that never resolves, because the timeout is implemented inside the real `web-push` library's HTTP request, not in `server.js`. A naive `#delay` sink that hangs forever would ALSO hang post-fix, failing the test.

**How to avoid:** make the test sink emulate the documented transport contract: signature `sendNotification(sub, payload, options)`; when `options && typeof options.timeout === 'number'` (or `#hang` marker), simulate the real transport by rejecting with a timeout error (`e.name='WebPushError'; e.statusCode=408` or plain `new Error('Socket timeout')`) after honoring the deadline — and when no numeric `options.timeout` is passed, hang (never resolve). Then:
- Pre-fix (no options passed): `/test` await holds the response → test wraps the HTTP call in a short client-side abort (e.g. `AbortSignal.timeout(1500)` or manual `Promise.race`) and asserts 200 arrived → **fails pre-fix** (timeout), **passes post-fix** in < 1.5 s if the stub rejects immediately when it sees a numeric timeout (no 10 s wait).
- Or, if the planner wants wall-clock measurement, the sink waits `Math.min(options.timeout, 150)` and the test asserts response < 2 s and passes `options.timeout <= 10_000` captured by the sink. Both are behavioral; the first avoids a 10 s test while still failing pre-fix.
- For LOW-06 (fire-and-forget), extend the sink with a `#delay<ms>` marker (e.g. `#delay4000`): the doc-PUT response must return in < ~1 s while the sink still receives the send later (poll `sends.jsonl`). Pre-fix the PUT awaits the 4 s delay → fails the latency assertion.

**Warning signs:** the hanging test times out the whole suite (120 s per test) pre-fix; or the test passes even without passing `options.timeout`.

### Pitfall 5: `pushEndpointOk` call sites and DELETE symmetry

**What goes wrong:** `pushEndpointOk` is called in three routes today: POST `server.js:8928`, DELETE `server.js:8973`, `/test` `server.js:8996`. Making `pushEndpointOk` async (or adding DNS there) would also apply screening to DELETE — which D-08 does NOT want (screening is for member-supplied routes that cause an outbound connection: registration POST and `/test`; DELETE performs no network call and must keep working for a row whose hostname later stops resolving).

**How to avoid:** keep `pushEndpointOk` synchronous; add `await resolveEndpointSafe(endpoint)` only in POST (before insert) and `/test` (before send), returning `400 invalidSubscription` on deny.

**Warning signs:** DELETE of a subscription starts returning 400 when DNS fails; async `pushEndpointOk` used in a boolean expression without `await`.

### Pitfall 6: LOW-05 contract flip breaks existing `/test` assertions (`f6-peer`, `f6-none`)

**What goes wrong:** `test/push-server.test.mjs:458-466` asserts 404 for: non-member (stranger) → stays 404 (workspace/membership gate); owner addressing peer's row → currently 404, now must be 200 `{ok:true}` with no send; unknown endpoint → currently 404, now 200 `{ok:true}` with no send. Also `test/browser-push.test.mjs` mocks `sendTestPush` client shape — no server assertion, unaffected.

**How to avoid:** update the existing test's peer/missing assertions to 200 + `sinkSends().length` unchanged (the "no extra sends" assertion still holds); keep stranger 404. Add the named LOW-05 regression test that fails pre-fix (e.g. asserts `/test` with unknown endpoint returns 200 `{ok:true}` and does not leak row fate; pre-fix returns 404). If dropping `last_seen_at` from GET response, check existing tests that read `last_seen_at` via API — verified: tests read it via direct DB (`withDb` / `sinkRows()`), not the GET response; the GET test at line 89-97 only asserts endpoint presence and no p256dh. Client `src/core/push.js` reads `created_at` only.

**Warning signs:** existing `f6` test fails only at the status assertions; GET client test breaks if it expected `last_seen_at`.

### Pitfall 7: Device-cap check must distinguish replace from insert

**What goes wrong:** POST is `insert or replace` keyed on globally unique endpoint. A re-registration of an already-owned endpoint (same workspace, same user) must not count against the cap; a new endpoint beyond cap must be refused before the insert. Also a foreign-owned endpoint returns `409 pushEndpointOwned` (`server.js:8944-8946`) — preserve that ordering (foreign check before cap? or cap before foreign — choose deterministic order and preserve existing `pushEndpointOwned` tests).

**How to avoid:** after `existing`/`foreign` lookups (`server.js:8938-8946`), if `!existing`: `select count(*) n from push_subscriptions where workspace_id = ? and user_id = ?`; if `n >= 8` → explicit refusal (e.g. 409 `pushDeviceLimit` with locale keys in 5 catalogues, or reuse 429/`tooManyAttempts` if planner prefers no new key — discretion in CONTEXT). Do not evict. Client `enablePush` maps any non-ok POST to `{ ok:false, code:'subscribe' }` (`src/core/push.js:241`) and actions.js shows a toast — the user sees a generic subscribe failure unless the client is updated to render the specific code; note this in the plan.

**Warning signs:** re-POST of CANONICAL test returns cap error; 9th device silently accepted; eviction logic appears.

### Pitfall 8: `tooMany` budget counts refused calls — test arithmetic

**What goes wrong:** The streaming sibling test ("ten attempts consume the budget — the 11th is 429") relies on `tooMany` incrementing on each call including refused ones. The new `/test` budget (10/15 min) counts per `user.id`; the existing push-server suite makes 3 `/test` calls in `f6` (owner, peer, missing) plus possibly others — well under 10. A new budget test must issue 10 allowed calls (each sends; use sink success endpoint or missing endpoint to avoid 10 sends? D-07 makes missing endpoint 200 without send — cheap way to consume budget with no sink traffic) and assert 11th is 429 `{code:'tooManyAttempts'}`.

**How to avoid:** place budget before DNS/DB/send but after auth so refusals count too; use `fail(res, 429, 'tooManyAttempts', 'Too many attempts. Try again later.')` exact shape. Be aware budget state is per server process (Map) across tests sharing a server instance — use distinct users or a fresh server per budget test.

### Pitfall 9: LOW-08 lease tests and the audit-fingerprint scope mismatch

**What goes wrong:** The audit finding behind fingerprint `server.js:deliverEmail.stale-queued-email-claim` (findings.json / verifier `v-w3-6`) is **membership-revocation survival**: a queued email still delivers after the recipient is removed from the workspace or the workspace is deleted, because `deliverEmail` never re-checks membership at send time. The milestone text (REQUIREMENTS LOW-08, ROADMAP SC6) and locked decision D-10 instead describe a **lease-stamped CAS claim** so a stale worker cannot re-claim a row another worker holds. These are different behaviors. D-10 is locked → implement the lease; the audit's original send-time membership re-check is NOT delivered by D-10 and remains unaddressed (see Open Question OQ-1).

**How to avoid (for the test):** construct the pre-fix-failing lease regression deterministically:
- Insert/queue a due outbox row (via `insertEmail` helper in `test/email-outbox.test.mjs` or a real notif queue) with `attempt = 0`.
- Simulate worker A holding a claim: run the pass once with a `send` that hangs, or directly claim via SQL `update email_outbox set attempt = attempt + 1, claimed_until = <far future>` (this is the post-fix column; pre-fix the column doesn't exist — the test needs to be written so it fails pre-fix without depending on the new column existing: e.g. select the due row snapshot, run one pass with a pending slow send, then run a second `deliverEmail`/pass with the same snapshot before the first completes; pre-fix the second claim matches `attempt = 0`? No — after first claim attempt=1, second snapshot from initial select has attempt=0 so mismatch. The re-claim race needs both passes to have selected the row before either claims: two passes called back-to-back without `emailDeliveryChain`? They are chained/serialized. Better: call `deliverEmail(d, atMs, slowSend)` directly (not exported — internal function, tests can't call it). Hmm — tests drive via the internal route + real server; serialization means overlap is prevented in-process. The observable lease behavior for a test: pre-seed a row with `attempt = 1` and a *stale* worker snapshot? Let me reason below.)

**Warning signs:** the lease test only asserts the new column exists (implementation detail, passes trivially); or it tests membership revocation and fails post-fix because D-10 doesn't fix that.

(Detailed lease-test design appears in Validation Architecture — see "LOW-08 test mechanics".)

### Pitfall 10: MED-08 pin tests are green pre-fix by design

**What goes wrong:** D-05 explicitly says pin + verify only — the MED-04 attribution block already exists, so push/email spoof pin tests **pass before any Phase 188 change**. The milestone rule says "named regression tests fail pre-fix, pass post-fix". For MED-08 the locked decision re-scopes this: the tests pin existing behavior and the phase makes no production change. Document this explicitly in the plan so the plan-checker/verifier does not flag a green-first test as a missing red test (precedent: Phase 186 MED-04 contract-update comment in `test/push-server.test.mjs:408-410`).

**How to avoid:** name the tests clearly (`MED-08 pin: …`), assert both consumers (push payload title contains actor's name not victim's; email ctx.by equals actor's name), and include a negative control (the forged name does NOT appear in either payload).

## Code Examples

Verified patterns from the current source (`server.js` unless noted).

### 1. D-01 — `tooMany` budget on `/test`

`/test` route opens at `server.js:8989` (`if (pathname === '/api/me/push-subscriptions/test' && method === 'POST')`). Insert after `if (!PUSH.enabled) return fail(res, 404, 'pushUnavailable', ...);` and before `const body = await readJson(req)`:
```js
if (tooMany(`pushtest|${user.id}`, 10, 15 * 60 * 1000)) {
  return fail(res, 429, 'tooManyAttempts', 'Too many attempts. Try again later.');
}
```
(Sibling precedent `server.js:13531`: `if (tooMany(\`backupdownload|${user.id}\`, 10, 15 * 60 * 1000)) {`.)

### 2. D-02 — web-push timeout at the single send call

Near other `PUSH_*` constants (`server.js:3088-3092`):
```js
const PUSH_SEND_TIMEOUT_MS = 10_000;
```
At `server.js:3254`:
```js
await send({ endpoint: row.endpoint, keys: { p256dh: row.p256dh, auth: row.auth } }, payload, { timeout: PUSH_SEND_TIMEOUT_MS });
```
Verified web-push 4.0.0 consumes it: `if (typeof options.timeout === 'number') timeout = options.timeout;` (`node_modules/web-push/src/web-push-lib.js:217-218`), applied to the request (`~312-313`), socket timeout error (`~389-391`).

### 3. D-03 — per-(workspace,user) device cap at registration POST

After the `existing`/`foreign` lookups at `server.js:8938-8946` (`if (!existing && foreign) return fail(res, 409, 'pushEndpointOwned', ...)`), before `insert or replace`:
```js
const PUSH_DEVICE_CAP = 8;
if (!existing) {
  const n = await db.get('select count(*) as n from push_subscriptions where workspace_id = ? and user_id = ?', [ws.id, user.id]);
  if ((n?.n || 0) >= PUSH_DEVICE_CAP) {
    return fail(res, 409, 'pushDeviceLimit', 'Too many subscribed devices');
  }
}
```
(Error key/status is discretion; if a new key, add `err.pushDeviceLimit` to all 5 `src/locales/*.json` and decide whether the client shows it — `src/core/push.js:241` currently collapses any non-ok POST into `{ok:false, code:'subscribe'}`.)

### 4. D-07 — uniform `/test` response + hide `last_seen_at`

Remove the row-lookup 404 at `server.js:9001-9002`; keep membership gate and `sendPushFor(ws, nextDoc, [testNotif], true, endpoint)` + `return json(res, 200, { ok: true });` unchanged. `sendPushFor` with `onlyEndpoint` selects the caller's own row (`server.js:3245-3251`) — absent → empty loop, no send, returns; route answers 200.

GET subscription projection (`server.js:8907-8910`):
```js
const rows = await db.all(
  'select endpoint, label, created_at from push_subscriptions where workspace_id = ? and user_id = ? order by created_at',
  [ws.id, user.id],
);
```
(No client consumer of `last_seen_at`; DB column and send-pass update remain.)

### 5. D-04 — doc-PUT push fan-out fire-and-forget

At `server.js:14051`:
```js
if (PUSH.enabled && newNotifs.length) sendPushFor(row, next, newNotifs).catch(err => logWarn(`push post-commit fan-out: ${err.message}`));
```
Mirrors `server.js:14047` (`runEmailDeliveryPass().catch(...)`) and `14056` (`runWebhookDeliveryPass().catch(...)`).

### 6. D-08 — resolved-IP screening at member-supplied routes

`webhook-ssrf.js:31` already exposes `ssrfOk(urlStr, { lookup })` returning `{ ok: true, addresses }` or `{ ok: false, reason }`; `deniedIp` at `webhook-ssrf.js:23` covers loopback/RFC1918/link-local/ULA/unspecified. Already imported at `server.js:90`: `import { ssrfOk, pinnedFetch } from './webhook-ssrf.js';`.

```js
async function resolveEndpointSafe(endpoint) {
  return ssrfOk(endpoint); // real DNS in production
}
```
Test seam (example shape; env set only by `startServer({ env })` in tests):
```js
const pushTestLookupMap = process.env.PUSH_TEST_DNS_MAP ? JSON.parse(process.env.PUSH_TEST_DNS_MAP) : null;
// in helper:
const lookup = pushTestLookupMap
  ? async hostname => (pushTestLookupMap[hostname] || ['93.184.216.34']).map(a => ({ address: a, family: a.includes(':') ? 6 : 4 }))
  : undefined;
return ssrfOk(endpoint, lookup ? { lookup } : undefined);
```
Usage in POST (`server.js:8928`) and `/test` (`server.js:8996`):
```js
if (!pushEndpointOk(endpoint)) return fail(res, 400, 'invalidSubscription', 'Invalid push subscription');
const guard = await resolveEndpointSafe(endpoint);
if (!guard.ok) return fail(res, 400, 'invalidSubscription', 'Invalid push subscription');
```
Leave DELETE (`server.js:8973`) on the sync `pushEndpointOk` only (no network call). Default-unmapped host fallback `93.184.216.34` keeps all existing `push.example.com` tests green (precedent `webhookTestLookup`, `server.js:4365-4367`).

### 7. D-10/D-11/D-12 — lease-stamped email claim

Schema addition — both files, same commit:
```sql
-- server.js:832-846 and db-adapter.mjs:399-411 (identical)
    delivered_at     integer,
    claimed_until    integer
```
PG widening (`db-adapter.mjs:592-605`): add `'claimed_until',` to `PG_EPOCH_COLUMNS` (epoch-ms values overflow pg 32-bit `integer`).
Boot ensure (near `server.js:1279-1308`): `await adapterEnsureColumn('email_outbox', 'claimed_until', 'integer');` (check pg `ensureColumn` def handling — see Pitfall 3).

Claim (`server.js:4233`):
```js
const EMAIL_CLAIM_LEASE_MS = 2 * 60 * 1000;
const claimed = await db.run(
  'update email_outbox set attempt = attempt + 1, claimed_until = ? where id = ? and attempt = ? and status in (?, ?) and (claimed_until is null or claimed_until <= ?)',
  [atMs + EMAIL_CLAIM_LEASE_MS, d.id, d.attempt, 'pending', 'failed', atMs],
);
if (!claimed.changes) return { skipped: 1 };
```
**Release the lease on every outcome** so normal retries are not delayed past `next_attempt_at` (backoff[0] = 60s < 120s lease):
- delivered update (`server.js:4258-4262`): add `claimed_until = null`
- malformed-ctx dead update (`server.js:4249`): add `claimed_until = null`
- `emailFailDelivery` (`server.js:4211` dead, `4218` failed): add `claimed_until = null`

### 8. Test seam extension — sink module (`test/push-server.test.mjs`)

Current sink module (`test/push-server.test.mjs:223`):
```js
'export async function sendNotification(sub, payload) {',
```
Extended shape for 188 (add delay + options.timeout emulation):
```js
'export async function sendNotification(sub, payload, options) {',
'  fs.appendFileSync(process.env.PUSH_SINK_LOG, JSON.stringify({ endpoint: sub.endpoint, payload: JSON.parse(payload), octets: Buffer.byteLength(payload, "utf8"), timeout: options?.timeout ?? null }) + "\\n");',
'  const delay = /#delay(\\d+)$/.exec(sub.endpoint);',
'  if (delay) { await new Promise(r => setTimeout(r, Number(delay[1]))); }',
'  if (/#hang$/.test(sub.endpoint)) {',
'    if (typeof options?.timeout === "number") { const e = new Error("Socket timeout"); e.name = "WebPushError"; throw e; }',
'    await new Promise(() => {});',
'  }',
'  const code = /#fail(\\d+)$/.exec(sub.endpoint);',
'  if (code) { const e = new Error("mock push failure"); e.statusCode = Number(code[1]); e.name = "WebPushError"; throw e; }',
'  if (/#failnet$/.test(sub.endpoint)) throw new Error("network unreachable");',
'}',
```
- `#hang`: post-fix the server passes `{ timeout: 10000 }` → sink rejects immediately (fast test); pre-fix no options → never resolves → the test's client-side abort/timeout fires → red.
- `#delay4000`: for LOW-06 doc-PUT fire-and-forget latency assertion.

### 9. MED-08 pin test shape (both consumers)

Clone the Phase 186 MED-04 pattern (`test/doc-put-merge-integrity.test.mjs`): second member real session PUTs a notif with a forged `by` equal to another member's id; then:
- **Push:** with `PUSH_SINK_MODULE` server, the victim subscribed, read `sends.jsonl` payload → `title` contains the actor's name, not the forged member's name (`server.js:3233`).
- **Email:** read the `email_outbox` row (`withDb`) → `JSON.parse(row.ctx).by === actorName`, not the forged name (`server.js:3362`, stored at `3376-3383`).

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| Doc-PUT `await sendPushFor(...)` in handler | Post-commit fire-and-forget `.catch(logWarn)` (D-04) | Phase 188 | PUT latency independent of endpoint responsiveness; matches email/webhook twins (POL-02). |
| web-push send with no timeout option | `{ timeout: 10_000 }` third argument | Phase 188 | Socket-level bound; no `Promise.race` timer. |
| `/test` reveals row existence (404) + sets `last_seen_at` visible on GET | Uniform 200 `{ok:true}`; `last_seen_at` not in GET projection | Phase 188 | Closes coarse response-class oracle; residual timing class bounded by 10s timeout. |
| `pushEndpointOk` https-prefix regex only | Plus `ssrfOk` resolved-IP screening at POST + `/test` | Phase 188 | Internal/loopback destinations rejected at member routes; TOCTOU accepted (D-09). |
| Email claim CAS on `attempt` only | Plus `claimed_until` lease set/checked in claim UPDATE, cleared on outcome | Phase 188 | A row claimed by another worker cannot be re-claimed until lease expiry (~2 min). |
| Email `deliverEmail` no send-time membership re-check | **Still true** (unchanged — D-10 does not address the audit's revocation-survival behavior; see OQ-1) | — | Residual tracked in Open Questions. |

## Assumptions Log

| # | Claim | Section | Risk if Wrong |
|---|-------|---------|---------------|
| A1 | LOW-08 is implemented per locked D-10 as a **lease-stamped claim** (`claimed_until`), not as the audit finding's original description (send-time membership re-check after revocation). | Summary, Pitfall 9, OQ-1 | The original F22 audit finding (revoked member still receives queued email) remains open; Phase 190 campaign close could find a confirmed finding unaddressed. Needs user confirmation (see OQ-1). |
| A2 | A test-only fake DNS lookup defaulting unmapped hostnames to `93.184.216.34` (modeled on `webhookTestLookup`) is an acceptable seam so existing `push.example.com` tests stay green offline. | Pitfall 1, Code Example §6 | If the planner instead requires real DNS in tests, CI offline will fail all push tests; needs a seam regardless. |
| A3 | `last_seen_at` has no client consumer and can be dropped from the GET subscription projection to close the 2xx oracle. | Pattern 4, Code Example §4 | Breaking an undocumented API consumer (SPA does not read it; verified by grep in `src/`). |
| A4 | The test sink can faithfully emulate `web-push`'s `options.timeout` (hang when absent, reject when numeric) so a behavioral deadline test runs in < 2 s instead of ~10 s. | Pitfall 4, Code Example §8 | If a wall-clock 10 s assertion is required, one test adds ~10 s to the suite (still under the 120 s per-test default). |
| A5 | `claimed_until` must be cleared on delivered/failed/dead outcomes, otherwise the ~2 min lease exceeds the 60 s first retry backoff and delays legitimate retries. | Pitfall 3/Code Example §7 | Existing retry tests would break or production retries slip by up to ~2 min. |
| A6 | Cap ≈8 devices with an explicit refusal (no eviction); chosen error status/key is discretion. | Code Example §3 | If a new error key is added without locale entries ×5, catalogue parity tests fail. |
| A7 | Single-plan or two-plan split is acceptable; both surfaces live in `server.js` so plans must be sequential (no parallel waves touching the same file). | Summary | Parallel execution on `server.js` would conflict. |

## Open Questions (RESOLVED)

1. **LOW-08 / audit fingerprint scope mismatch (needs user confirmation).**
   - What we know: the fingerprint `server.js:deliverEmail.stale-queued-email-claim` in the audit (`findings.json`, verifier `v-w3-6`, also F22 in FINDINGS-DETAIL.md) describes *queued notification emails surviving membership revocation or workspace deletion* because `deliverEmail` never re-checks membership/workspace at send time (the push channel does at `server.js:3099`). The roadmap goal/SC6, REQUIREMENTS LOW-08 text, and locked decisions D-10..D-12 instead describe a lease-stamped attempt-CAS so a stale worker cannot re-claim a row another worker holds. D-10 is locked and must be implemented as written; this research also verified `deliverEmail` (`server.js:4230-4276`) and `runEmailDeliveryPassNow` still have **no** send-time membership/workspace check and no revocation-driven outbox suppression.
   - What's unclear: whether the milestone deliberately re-scoped LOW-08 to the claim-steal lease (believing the fingerprint name meant that), or whether the membership-revocation behavior is expected to be closed by this phase too.
   - Recommendation: implement D-10 lease as locked; the plan should include the lease regression test(s). Surface OQ-1 to the user during plan review; if the revocation survival must close the fingerprint, that requires a decision amendment (send-time re-check in `deliverEmail`, mirroring push's `memberCanReadProject`/workspace-exists gate, plus optional purge on member DELETE / workspace DELETE) — not something to silently add against locked `## Decisions`.
   - RESOLVED: implement locked D-10/D-11/D-12 lease-stamped claim only (plan 188-02 Tasks 1-2); the membership-revocation survival behavior is explicitly NOT fixed in this phase and is recorded as an accepted residual in threat T-188-12 for Phase 190 reconciliation (re-scoped per locked D-10, not a silent omission).

2. **D-07 "no per-endpoint timing leak" vs awaited bounded `/test`.**
   - What we know: D-02/D-13 keep the test route awaiting the send bounded by ~10 s, so response latency still differs between a fast endpoint and a hanging one (up to 10 s). Uniform 200 + removing `last_seen_at` from GET closes the explicit row-fate/refresh signals; D-08 blocks internal targets so the oracle's value is reduced to public hosts.
   - What's unclear: whether "no timing leak" requires `/test` itself to become fire-and-forget (conflicting with D-02/D-13 wording "awaited push exchange"/"must not hold the response beyond the deadline"), or is satisfied by the timeout bound + D-08 screening.
   - Recommendation: keep awaited bounded send (D-02/D-13), make `/test` uniformly 200, and drop `last_seen_at` from the GET response. Note in plan that residual timing classes are bounded and public-target-only after D-08.
   - RESOLVED: keep the awaited bounded send (D-02/D-13), uniform `200 {ok:true}`, and drop `last_seen_at` from the GET projection (plan 188-01 Task 2); the remaining public-target timing residual is accepted and bounded by the 10 s timeout in threat T-188-07 (OQ-2/D-07).

3. **D-13 behavioral deadline test mechanics.** The existing sink stub ignores the third `options` argument. Recommend the faithful-stub approach in Pitfall 4 / Code Example §8 (fast red pre-fix, fast green post-fix). If the user/planner wants a true wall-clock ~10 s assertion, the test must accept ~10 s runtime.
   - RESOLVED: use the faithful sink-module emulation (Pitfall 4 / Code Example §8 — `options.timeout` capture, `#hang` rejects when numeric, hangs when absent, `#delay<ms>` for the fire-and-forget latency cell), extended in plan 188-01 Task 1 and implemented against in Task 2; no wall-clock 10 s assertion.

4. **pg `ensureColumn` def for `claimed_until`.** Existing `adapterEnsureColumn('sessions','last_seen_at','integer')` passes `'integer'` even though pg epoch columns are `bigint` in the fresh schema. Decide: mirror that existing convention (pass `'integer'`) or introduce backend-aware handling for the new column (e.g. `'bigint'` when adapter is pg). Without a choice, a pre-existing pg database gets a 32-bit column that overflows in ~24.8 days.
   - RESOLVED: backend-conditional def — `adapterEnsureColumn('email_outbox', 'claimed_until', backendKind === 'pg' ? 'bigint' : 'integer')` so a pre-existing pg database gets `bigint` while SQLite mirrors the SCHEMA `integer` (plan 188-02 Task 2; `PG_EPOCH_COLUMNS` already widens the fresh pg variant).

5. **D-03 refusal key/status.** Suggested 409 `pushDeviceLimit` + `err.pushDeviceLimit` in all 5 locale catalogues; alternatively 429 `tooManyAttempts` (existing handled code, no locale change, but conflates device cap with rate limit). Agent discretion per CONTEXT.
   - RESOLVED: 409 `pushDeviceLimit` with `err.pushDeviceLimit` in all five catalogues and client surfacing via `src/core/push.js` + `src/actions/actions.js` (plan 188-01 Tasks 2-3); no eviction, re-POST of an existing endpoint at the cap stays 200 (D-03, threat T-188-02).

6. **D-08 test-only DNS seam naming/scope.** Suggested env `PUSH_TEST_DNS_MAP` (JSON map) read only at boot/handler in the server process; default unmapped → `93.184.216.34`. Must never be consulted when unset (production). Confirm no other test suite relies on real DNS resolution of `push.example.com`.
   - RESOLVED: adopt `PUSH_TEST_DNS_MAP` JSON map read at call time in `resolveEndpointSafe` and never consulted when unset (production uses real DNS); `test/helpers/server.mjs` BASE_ENV defaults to `'{}'` with unmapped → `93.184.216.34` (plan 188-01 Task 1; implemented in Task 2, threat T-188-06).

## Environment Availability

| Dependency | Required By | Available | Version | Fallback |
|------------|------------|-----------|---------|----------|
| Node.js | server + tests | ✓ | >= 24 (`package.json` engines) | — |
| npm | test runner | ✓ | — | — |
| `web-push` dependency | push transport | ✓ | 4.0.0 (pinned in `package.json`, in `node_modules`) | — |
| SQLite (builtin `node:sqlite`) | DB + tests | ✓ | bundled with Node | — |
| Local network (loopback ports) | `startServer` ephemeral server | ✓ | — | — |
| Real DNS for `push.example.com` | D-08 screening in tests | ✗ (offline: `ENOTFOUND`) | — | Test fake-DNS lookup seam (default public `93.184.216.34`) — **required** |
| PostgreSQL server | pg adapter runtime | ✗ | — | Not needed: pg paths verified via `pgSchemaVariant()` string tests (`test/db-adapter.test.mjs`) |

**Missing dependencies with no fallback:** none blocking execution.
**Missing dependencies with fallback:** real DNS in tests → fake lookup seam; PostgreSQL runtime → schema-string tests.

## Validation Architecture

`workflow.nyquist_validation` is enabled (`.planning/config.json` has no `nyquist_validation: false` key).

### Test Framework

| Property | Value |
|----------|-------|
| Framework | `node:test` + `node:assert/strict` (Node >= 24) |
| Config file | none — per-suite `test/*.test.mjs`; shared harness `test/helpers/server.mjs` (`startServer({ dataDir, env, ... })`, real spawned `server.js`, loopback ephemeral port) |
| Quick run command | `node --test test/push-email-hygiene.test.mjs test/push-server.test.mjs test/email-outbox.test.mjs test/db-adapter.test.mjs` |
| Full suite command | `npm test` (`node --test --test-concurrency=2 --test-timeout=120000 test/*.test.mjs`; baseline 3654 tests, 3620 pass, 34 skipped) |

### Phase Requirements → Test Map

| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| MED-07 (D-01) | 11th `/test` call within 15 min for one user → 429 `tooManyAttempts`; first 10 allowed | integration (real server) | `node --test test/push-email-hygiene.test.mjs` | ❌ Wave 0 (new file; or append to `test/push-server.test.mjs`) |
| MED-07 (D-03) | 9th distinct endpoint POST for same (ws,user) → explicit refusal, no row added; re-POST existing endpoint at cap → 200 | integration | same | ❌ Wave 0 |
| MED-08 (D-05/D-06) | Second-member session PUTs forged `by` notif → push payload `title` names the authenticated actor (not forged member) AND `email_outbox.ctx.by` equals actor's name | integration (sink + outbox DB) — **pin tests, green pre-fix by design** | same | ❌ Wave 0 (template: `test/doc-put-merge-integrity.test.mjs`) |
| LOW-05 (D-07) | `/test` with unknown / other-member endpoint → `200 {ok:true}`, zero sends (`f6-peer`/`f6-none` updated); GET list does not include `last_seen_at`; non-member still 404 | integration | `node --test test/push-email-hygiene.test.mjs test/push-server.test.mjs` | partial — update `test/push-server.test.mjs:458-466`; ❌ Wave 0 new test |
| LOW-06 (D-04 + D-02) | Doc PUT creating a notif with sink `#delay4000` returns in < ~1 s; send still recorded in `sends.jsonl` afterwards | integration | same | ❌ Wave 0 (extend sink module in `test/push-server.test.mjs`) |
| LOW-06/MED-07 (D-02/D-13) | `/test` to `#hang` sink returns 200 within deadline; pre-fix (no `options.timeout`) never resolves → client-side abort fails the test | integration (behavioral deadline) | same | ❌ Wave 0 |
| LOW-07 (D-08) | Registration POST and `/test` with endpoint resolving to loopback/RFC1918/link-local/ULA/unspecified (`127.0.0.1`, `10.0.0.1`, `169.254.169.254`, `[::1]`, `fc00::1`, `fe80::1`) → 400 `invalidSubscription`, no row, no send; mapped public IP allowed; DELETE still accept current endpoint | integration (fake DNS seam) | same | ❌ Wave 0 |
| LOW-08 (D-10..D-12) | Row with a live lease (`claimed_until` in future) is skipped by the pass (`skipped:1`, no calls); after lease expiry it delivers; failure/terminal outcome clears `claimed_until` so retry at `next_attempt_at` still fires | integration (DB seed + `POST /api/internal/email-pass`) | `node --test test/push-email-hygiene.test.mjs test/email-outbox.test.mjs` | ❌ Wave 0 |
| LOW-08 schema | `email_outbox` mirror parity + pg `claimed_until` bigint widening | unit | `node --test test/db-adapter.test.mjs` | ✅ exists (must update expectations if schema/epoch lists asserted) |

### LOW-08 test mechanics (deterministic, pre-fix-failing)

`emailDeliveryChain` serializes passes in-process (`server.js:4294-4302`), so an in-process overlap is impossible; the lease's observable contract is "a row whose lease is still held is not claimable by another pass". Test sequence:
1. `insertEmail('lease-held', …)` (test helper already exists, `test/email-outbox.test.mjs:89`).
2. Simulate a held lease: with `withDb(server.dbPath, …)` run `update email_outbox set claimed_until = ? where id = 'lease-held'` with `NOW + 120_000`. (Pre-fix this throws `no such column` → test fails pre-fix.)
3. `trigger({ now: NOW, send: { ok: true } })` → assert `calls.length === 0` and `pass.data.skipped >= 1`; row still pending. (Without lease the claim matches `attempt = 0` and delivers → would fail this assertion.)
4. `trigger({ now: NOW + 120_001, send: { ok: true } })` → delivered, one call.
5. Release-on-outcome: `insertEmail('lease-release')`; `trigger({ now: NOW, send: { fail: 'smtp down' } })` → row `status='failed'`, `attempt=1`, `next_attempt_at = NOW + 60_000`, and `claimed_until IS NULL`; then `trigger({ now: NOW + 60_000, send: { ok: true } })` → delivered (proves retry at backoff[0] is not blocked by the 2-min lease).

If the planner requires a true cross-worker test, an alternative is two `startServer` processes sharing one `dataDir` (SQLite file) so the in-process chain is bypassed; riskier (concurrent writers, boot side effects) and not recommended as the primary gate.

### Sampling Rate

- **Per task commit:** run the phase test files touched by the task (`node --test test/push-email-hygiene.test.mjs test/push-server.test.mjs test/email-outbox.test.mjs test/db-adapter.test.mjs`).
- **Per wave merge:** `npm test` — full suite must remain green (no regressions in the 3654-test baseline).
- **Phase gate:** full suite green before `/gsd-verify-work`.

### Wave 0 Gaps

- [ ] `test/push-email-hygiene.test.mjs` — new suite covering D-01, D-03, D-07, D-08, D-10 lease, D-13 deadline, MED-08 pins (or split: push-hygiene + extend `email-outbox.test.mjs`).
- [ ] Fake DNS lookup seam in `server.js` (research recommendation: env-gated map, default `93.184.216.34`) — needed before D-08 tests can run offline.
- [ ] Sink-module extension in `test/push-server.test.mjs` (`#delay<ms>`, `#hang`, third `options` arg capture/emulation).
- [ ] Update existing `test/push-server.test.mjs:458-466` (`f6-peer`, `f6-none` 404 → 200) and GET projection test if `last_seen_at` is removed.
- [ ] Locale entries ×5 if a new error key (`pushDeviceLimit` or similar) is introduced.

*(Framework already present; no install needed.)*

## Security Domain

`security_enforcement` is enabled (absent from config = enabled).

### Applicable ASVS Categories

| ASVS Category | Applies | Standard Control |
|---------------|---------|-----------------|
| V1 Architecture / Design | yes | Outbound member-supplied destinations screened (`ssrfOk`, `webhook-ssrf.js:31`); post-commit detach discipline (POL-02); uniform external responses (D-07). |
| V2 Authentication | no | `requireUser` session auth unchanged. |
| V3 Session Management | no | No session changes. |
| V4 Access Control | yes | Caller-owned row scoping (`workspace_id` + `user_id`), membership gate unchanged; device cap; tests confirm non-member 404 and cross-member endpoints not addressable. |
| V5 Input Validation | yes | `pushEndpointOk` (https prefix, length 2048) + `ssrfOk` resolved-IP deny-list at POST/`/test`; existing `p256dh`/`auth` base64url whitelist and label byte-cap untouched; test DNS seam must be unreachable in production. |
| V6 Cryptography | no | VAPID key handling / payload encryption untouched; no new crypto. |

### Known Threat Patterns for {Node server + browser push + SMTP outbox}

| Pattern | STRIDE | Standard Mitigation |
|---------|--------|---------------------|
| SSRF via member-chosen push endpoint (loopback, RFC1918, link-local 169.254.169.254, metadata, IPv6 ULA/link-local) | Information Disclosure / Tampering | D-08 `ssrfOk` at registration POST + `/test`; TOCTOU accepted per D-09 (documented residual). |
| Timing / status oracle via row deletion + `last_seen_at` | Information Disclosure | D-07 uniform `200 {ok:true}`, drop `last_seen_at` from GET projection; D-08 removes internal-target value. |
| Held-send denial of service on `/test` and doc PUT | Denial of Service | D-01 budget 10/15 min per user; D-02 `{ timeout: 10_000 }`; D-03 cap ~8 devices; D-04 fire-and-forget post-commit. |
| Notification sender spoofing (forged `by` in shared doc) | Spoofing | MED-04 server-derived attribution (`server.js:2856-2889`), pinned by MED-08 push + email tests. |
| Concurrent/stale email claim double-send | Tampering / Replay | D-10 lease + attempt CAS; passes serialized (`emailDeliveryChain`). |
| Revoked member receives queued notification email | Information Disclosure | **Residual — not addressed by D-10; see OQ-1.** |

## Sources

### Primary (HIGH confidence)
- `server.js` (read this session, verbatim quotes):
  - backpressure/routes: `8902-8913` GET subscriptions, `8915-8965` POST, `8967-8979` DELETE, `8989-9015` `/test`, `9002` row-404, `9013-9014` send + 200
  - push internals: `3085-3092` `pushEndpointOk`/constants, `3094-3116` `initPushCustody` + `PUSH_SINK_MODULE` seam, `3196-3201` `pushTitle`, `3203-3272` `sendPushFor`, `3233` title, `3243` sender choice, `3254-3255` send + `last_seen_at`, `3262` delete on 404/410
  - email internals: `3287-3388` `queueNotifEmails`, `3360-3362` `by`, `3376-3383` outbox insert, `4208-4225` `emailFailDelivery`, `4230-4276` `deliverEmail` / claim `4233-4239`, `4294-4302` `emailDeliveryChain`, `4304-4337` `runEmailDeliveryPassNow`
  - doc PUT: `14041` outcome destructure, `14047` email post-commit, `14051` push await, `14056` webhook post-commit
  - infra: `90` `ssrfOk` import, `1277-1308` `ensureColumn` usages, `2856-2889` MED-04 attribution, `4365-4367` `webhookTestLookup`, `7711-7721` `tooMany`, `7874-7888` internal email-pass route, `13531` streaming budget precedent
- `webhook-ssrf.js:23-58` (`deniedIp`, `ssrfOk`) and `:79-114` (`pinnedFetch`, `pinnedLookup`)
- `db-adapter.mjs:322-338` (`push_subscriptions` mirror), `399-411` (`email_outbox` mirror), `592-605` (`PG_EPOCH_COLUMNS`), `1091-1104` (`ensureColumn`)
- `node_modules/web-push/src/web-push-lib.js` (`options.timeout` handling ~217-218, 312-313, 389-391)
- `test/push-server.test.mjs` (CANONICAL endpoint line 34, GET test 89-97, sink module 215-235, `f4`/`f5`/`f6` tests 400-470), `test/email-outbox.test.mjs` (helpers 28-120, retry tests 240-277), `test/db-adapter.test.mjs:244-330`, `test/helpers/server.mjs`, `test/helpers/fake-smtp.mjs`, `test/doc-put-merge-integrity.test.mjs`, `test/webhook-routes.test.mjs`
- `.planning/phases/188-push-email-hygiene/188-CONTEXT.md`, `188-DISCUSSION-LOG.md`, `.planning/ROADMAP.md:63-68`, `.planning/REQUIREMENTS.md:30-37`
- Audit artifacts: `~/security-audit-skill/Projects-Studio/run-1/findings.json` (fingerprints incl. `server.js:deliverEmail.stale-queued-email-claim`), `FINDINGS-DETAIL.md` §F14, `decisions/v-w3-6.json`

### Secondary (MEDIUM confidence)
- Node runtime behavior probed this session: `dns.lookup('push.example.com', {all:true})` → `ENOTFOUND`; `dns.lookup('localhost')` → 127.0.0.1; bracketed IPv6 hostname from `new URL`.
- `package.json` test script and `web-push` pin `4.0.0`.

### Tertiary (LOW confidence)
- None material. (Wall-clock timing of the ~10 s deadline tests is estimated; behavior verified by source reading.)

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH — no new packages; `web-push` timeout verified in installed source; all seams verified in `server.js`.
- Architecture: HIGH — every fix point and golden pattern quoted from current `server.js` / `db-adapter.mjs` / `webhook-ssrf.js`.
- Pitfalls: HIGH — test-fixture collisions verified against actual test files and offline DNS probe; two open interpretation points flagged (OQ-1 LOW-08 scope, OQ-2 D-07 timing).

**Research date:** 2026-12-16
**Valid until:** 2027-01-15 (30 days; stable in-repo surfaces, no fast-moving external dependency).
