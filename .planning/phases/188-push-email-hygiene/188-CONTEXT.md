# Phase 188: Push + Email Hygiene - Context

**Gathered:** 2026-12-16
**Status:** Ready for planning

<domain>
## Phase Boundary

Six independent hardening fixes on the push/email fan-out surfaces (requirement SEC-09): the push test route cannot trigger an unbounded held-send fan-out (MED-07, `server.js:sendPushFor.push-test-route-unbounded-held-send`); notification sender identity is server-derived so a member cannot spoof another actor as notif sender (MED-08, `server.js:sendPushFor.forged-notif-sender-spoof`); push status is not observable via row-deletion races (LOW-05, `server.js/sendPushFor/status-oracle-via-row-deletion`); push fan-out is not awaited unboundedly inside the request response (LOW-06, `server.js:sendPushFor.unbounded-await-in-response`); `pushEndpointOk` screens the resolved endpoint IP against loopback/private networks (LOW-07, `server.js/pushEndpointOk/no-resolved-ip-screening`); and stale queued-email claims cannot steal a row being retried by another worker (LOW-08, `server.js:deliverEmail.stale-queued-email-claim`). Each fix ships with a named regression test that fails pre-fix (milestone constraint).

</domain>

<decisions>
## Implementation Decisions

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

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Requirements & roadmap

- `.planning/REQUIREMENTS.md` §SEC-09 — MED-07, MED-08, LOW-05..08 fingerprints and scope
- `.planning/ROADMAP.md` §Phase 188 — goal and SC1–SC7 success criteria

### Findings detail (remediation strategies — research input, not mandate)

- `~/security-audit-skill/Projects-Studio/run-1/FINDINGS-DETAIL.md` §F14 — full trace, probes, and source-level remediation sketch for MED-07/LOW-06 (budget + timeout + row cap); sibling sections for LOW-05/07/08

### Contracts honored by the code under change

- POL-02 D-04/D-07 post-commit fan-out discipline (`server.js:14041` email/webhook twins) — D-04's fire-and-forget follows the same shape; never inside the transaction.
- D-11 (push self-skip, `n.by === n.to`) and D-05/D-06 (test-push semantics) in `sendPushFor` — untouched by these fixes.
- D-14 (one push per notif row per device) — the row-cap (D-03) must not change per-device delivery semantics.
- T-67-02 claim pattern (attempt bump BEFORE send) — D-10 extends, does not replace, this ordering.

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets

- `tooMany` in-memory throttle with stale-key sweep (`server.js:7679`) — D-01 adds a `pushtest|<user.id>` surface, no new machinery.
- `PUSH_SINK_MODULE` test seam (`server.js` initPushCustody) — fan-out/deadline tests stub the sender without networking (D-13).
- `adapterEnsureColumn` (`server.js:1279`) — lease column migration (D-11).
- MED-04 attribution block (`server.js:2857`) — already produces the server-derived `by` rows D-05/D-06 pin.
- `emailDeliveryChain` serialized pass (`server.js` runEmailDeliveryPass) — D-10's lease composes with the existing single-process serialization.

### Established Patterns

- Budget-per-guarded-resource with sibling precedents: streaming 10/15min (`server.js:13058`), backup run 5/15min (`server.js:11779`).
- Fire-and-forget post-commit passes with `.catch(logWarn)` (email + webhook twins) — the exact shape D-04 adopts for push.
- 404/410 authoritative dead-endpoint deletion inside the send pass (PUSH-04 Pitfall 1) — unchanged; LOW-05 only changes what callers can observe.

### Integration Points

- `/api/me/push-subscriptions` POST/DELETE and `/test` routes (`server.js:8915-9015`) — budget, cap, and screening land here; `pushEndpointOk` at `server.js:3091`.
- `sendPushFor` (`server.js:3203`) — timeout option at the `send` call; D-04 detaches the doc-PUT call site (`server.js:14051`); the reminder-loop call site (`server.js:3589`) is already post-commit detached.
- `deliverEmail` / `runEmailDeliveryPass` (`server.js:4230+`) — lease predicate in the claim UPDATE; `email_outbox` table gains the column.
- `push_subscriptions` DDL (`server.js:591`) — cap enforcement at the insert site.

</code_context>

<specifics>
## Specific Ideas

- Success-criteria discipline: each SC (SC1–SC7) maps to a named regression test that fails pre-fix — budget-refusal pin, spoof-rendering pins (push + email twins), uniform-response pin, fire-and-forget pin (response latency independent of sink hang), screening-refusal pin, lease-reclaim pin, sink-hang deadline test.
- The finding's own probes (F14: sink-hang harness with `PUSH_SINK_MODULE`, concurrency probes B/C/D) are the template for the deadline/budget regression tests.

</specifics>

<deferred>
## Deferred Ideas

- Webhook claim overlap (the backlog's needs-validation lead) — related claim-semantics territory but parked pending deployment observations; do not fold into LOW-08.
- Send-time IP re-resolution (TOCTOU closure) — explicitly rejected for this phase (D-09); revisit only if a future audit raises the residual.

</deferred>

---

*Phase: 188-push-email-hygiene*
*Context gathered: 2026-12-16*
