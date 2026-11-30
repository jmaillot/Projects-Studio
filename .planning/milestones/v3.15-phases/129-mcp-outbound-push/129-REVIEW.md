---
phase: 129-mcp-outbound-push
reviewed: 2026-11-30T00:00:00Z
depth: deep
files_reviewed: 4
files_reviewed_list:
  - mcp.js
  - server.js
  - test/mcp.test.mjs
  - test/mcp-ops.test.mjs
findings:
  critical: 0
  warning: 2
  info: 4
  total: 6
status: issues_found
---

# Phase 129: Code Review Report

**Reviewed:** 2026-11-30
**Depth:** deep
**Files Reviewed:** 4 (mcp.js, server.js, test/mcp.test.mjs, test/mcp-ops.test.mjs)
**Status:** issues_found (0 blockers, 2 warnings)

## Summary

Phase 129 adds the per-session GET SSE stream, `resources/*` methods, the post-commit `emit` hook on both write paths, hollow-payload notifications, the per-delivery visibility filter, the bounded ring, and the idle sweep. Adversarial review confirms the security posture the plan claimed:

- **T-129-01 (stream bypasses auth) — REFUTED.** The GET branch (mcp.js ~:3107) sits structurally after `authenticate` → `tooMany` → cross-key (401) → scope-drop (401). 401/429 exits are `fail()` plain-JSON responses that return before `res.writeHead` of any SSE header; there is no parallel auth path anywhere in the diff, and the stream carries only `notifications/*` (no `id` field ever written by `sseWrite`/`deliver`) — no data channel exists that skips the funnel. The 401-bad-bearer and 429 same-bucket fixtures pin both exits as `application/json`.
- **T-129-02 (cross-key) — REFUTED.** The session↔key binding on GET is the same `entry.ctx.key.id !== ctx.key.id` check POST uses; the key-B GET with key-A session fixture pins the 401 JSON body (`mcpUnauthorized`), pre-SSE-header.
- **T-129-03 (PUSH-04 hollow payload) — HELD.** `deliver()` builds `params` field-by-field (`{uri, kind, ts}`) and never spreads an event object; the fixture's ALLOWED-keys assertion fails on any extra key, plus path/backend-substring leakage shapes. The per-delivery filter re-checks key liveness in the db (`revoked_at`/`expires_at`), scope, ws-binding, and fresh `computeCaps` for ops frames — nothing cached in the registry entry. The caps-cut fixture proves revocation stops ops frames mid-stream.
- **D-129-2 (fire-and-forget) — HELD.** `writeDoc` unwraps the tx return; `emit` runs only after `db.tx` resolves, so it is physically unreachable from the tx callback (no emit on rollback paths). `deliver` is invoked fire-and-forget with `.catch(() => {})` — a db outage in the filter cannot reject into the write path. The write-path suites are unmodified (diff is purely additive; the only pre-existing-line change is the test import line). Full suite run: **99 tests, 99 pass, 0 fail**.
- **Lifecycle — HELD.** Sweep closes stream + deletes the entry synchronously in one tick; timer is `unref()`'d; DELETE and scope-drop `res.end()` the stream before `sessions.delete`; ring cap 32 (push-then-shift) proven by the no-open-stream fixture (41 events → exactly 32 delivered).
- **Protocol conformance — HELD.** Capabilities field is `subscribe` (fixture asserts the exact object `{subscribe: true, listChanged: false}`); unknown-uri subscribe returns -32002; `notifications/resources/updated` never carries an `id`; framing is `text/event-stream` with `data:` frames; GET stream is notifications-only.
- **Constraints — HELD.** `logActivity` count in mcp.js is exactly 26; `tools/list` stays at 61 (fixture-pinned); no `.skip`/`.only`; `prettier --check` clean; zero new npm deps; no schema change; no locale strings. Deviations (run-row scope-JSON resolution at the terminal backup seam, env-only sweep knobs, 3 secondary transitions unhooked) are documented in the plan/summary and none silently weakens a D-129 decision — except the fail-open nuance flagged as WR-02 below.

**Verification commands run:** `node --test test/mcp.test.mjs test/mcp-ops.test.mjs` → 99/99 pass; `npx prettier --check` on all four files → clean; `grep -c logActivity mcp.js` → 26.

## Critical Issues

None.

## Warnings

### WR-01: Dead read-floor guard in `deliver()` — `|| 'read'` coercion makes `if (!scope) return` unreachable

**File:** `mcp.js:220-221`
**Issue:** `const scope = validKeyScope(keyRow.scope) || 'read'; if (!scope) return;` — `validKeyScope` returns the scope string or `null`, so the `|| 'read'` fallback guarantees `scope` is always truthy and the guard on the next line is dead code. An `api_keys` row with a malformed/empty scope string is silently treated as read-capable rather than dropped. This is *consistent* with the pre-existing auth-funnel coercion (`mcp.js:325`, same pattern), so it is not a privilege escalation introduced by this phase — the funnel would have admitted the session as read-capable anyway — but the comment "read is the floor" plus the dead guard implies a filter that does not exist. If a future change tightens the funnel coercion, this dead guard will mask the discrepancy.
**Fix:** Make the intent explicit and remove the dead branch:
```js
const scope = validKeyScope(keyRow.scope);
if (!scope) return; // invalid scope string → no further frames
if (scope !== 'read' && scope !== 'write') return; // read is the floor
```
…or, if funnel-consistent coercion is deliberate, delete the `if (!scope) return;` line and fix the comment so the code no longer advertises a check it does not perform.

### WR-02: `runScopeWorkspaceId` fails open toward instance-scoped distribution

**File:** `server.js:3784-3790` (used at :3816, :3865, :3878)
**Issue:** On any error reading/parsing the run row's scope JSON (row missing, malformed JSON), the function returns `null`, which classifies the event as instance-scoped. A workspace-scoped run whose scope row is unreadable therefore emits a null-uri event that is enqueued for **every** subscribed session (not just the ws-bound ones), gated only on `BACKUP_MANAGE` caps at delivery. Exposure is bounded to caps-holding sessions and the payload stays hollow, so this is not a leak of workspace content — but the error path widens distribution exactly when the scope data is suspect, the opposite of the D-129-4 coarse rule's fail-closed spirit. Note the same pattern is *correct* for genuinely instance-scoped runs (all-scope tasks, manual archives) — the flaw is only that malformed ws-scope data cannot be distinguished from genuine instance scope.
**Fix:** Fail closed on ambiguity: `catch` → `throw` (the surrounding seam already swallows writer errors per its documented contract), or log-and-skip the emit for that transition rather than emitting with `workspaceId: null`.

## Info

### IN-01: SSE backpressure ignored (`res.write` return value unchecked)

**File:** `mcp.js:196-205` (`sseWrite`)
**Issue:** `e.res.write(...)` returns `false` when the socket buffer is full; the return value is discarded. A connected-but-stalled reader accumulates unbounded kernel/userland buffer growth between events. This is the documented D-129-2 fire-and-forget trade-off (a slow subscriber must never delay a write path) and is out of v1 scope as a pure performance item — recorded here so the trade-off is a decision, not an accident.
**Fix (if ever revisited):** on `false`, stop writing and mark the corpse (`e.res = null`), letting the sweep reclaim it — preserving the fire-and-forget contract while bounding the buffer.

### IN-02: A healthy live stream is swept after 30 minutes of event silence

**File:** `mcp.js:263-276` (sweep) + `:196-205` (`sseWrite` refreshes `lastActivity` only on successful writes)
**Issue:** `lastActivity` is refreshed by authenticated requests, successful frame writes, and stream open — but an open, subscribed stream that receives no events for 30 minutes is treated as idle and killed even though the client may be actively listening. This matches D-129-1's "idle sweep, no heartbeats" design and D-129-7's observable (client re-initializes on the 400 session-gone shape), so it is intended behavior — noted because the word "idle" means "no traffic of any kind," not "no client activity."
**Fix:** None required; document the semantics client-side, or refresh `lastActivity` on socket-level activity if a longer TTL is ever chosen.

### IN-03: Frames in a queue are discarded wholesale when the per-delivery filter pass throws

**File:** `mcp.js:222-224` vs `:226` (`splice` before `computeCaps`)
**Issue:** `deliver()` splices the queue (line 226) *before* awaiting `computeCaps` (line 225 area — the caps await is after the splice in execution order). If `computeCaps` throws (db outage), the emit-site `.catch` swallows it and the entire already-spliced batch — including plain workspace frames that needed no caps — is lost. Acceptable under D-129-2 fire-and-forget (notifications are best-effort), but the loss is broader than the failing check.
**Fix (if revisited):** compute caps before the splice, or on catch re-push the spliced frames to the queue front (respecting the ring cap).

### IN-04: Duplicate streaming helpers across the two test files

**File:** `test/mcp.test.mjs:62-122` and `test/mcp-ops.test.mjs:725-785`
**Issue:** `openStream`/`readFrames`/`readClose` are duplicated verbatim across the two suites. This is the documented D-128-4 "keep in lock-step" deviation for the ops suite, so it is sanctioned — but it is a 60-line copy that must be edited twice on any helper change.
**Fix:** None for this phase; when the lock-step deviation is retired, extract the helpers into `test/helpers/`.

---

_Reviewed: 2026-11-30_
_Reviewer: the agent (gsd-code-reviewer)_
_Depth: deep_

## Disposition

| ID | Severity | File | Finding | Verdict |
|----|----------|------|---------|---------|
| WR-01 | warning | mcp.js:220-221 | Dead read-floor guard; `|| 'read'` coercion makes it unreachable (funnel-consistent, not an escalation) | Should fix |
| WR-02 | warning | server.js:3784-3790 | Scope-resolution failure opens toward instance-scoped distribution (caps-gated, hollow payload — bounded) | Should fix |
| IN-01 | info | mcp.js:196-205 | SSE backpressure ignored (D-129-2 trade-off, out of v1 scope) | Record |
| IN-02 | info | mcp.js:263-276 | 30-min event silence sweeps a live stream (per D-129-1 design) | Record |
| IN-03 | info | mcp.js:222-226 | Caps-check failure discards the whole spliced batch incl. non-ops frames | Record |
| IN-04 | info | test/* | Sanctioned D-128-4 helper duplication | Record |

**Security targets:** T-129-01, T-129-02, T-129-03 all hold under adversarial review — the auth funnel is structurally ahead of the stream, cross-key is pinned, and the payload is hollow by construction with the filter re-evaluated per delivery.
**Correctness targets:** D-129-2 fire-and-forget and lifecycle (sweep/ring/corpse/scope-drop) hold; the tx-unchanged proof holds (purely additive test diff, 99/99 pass).
**Constraints:** all hold (26 logActivity, 61 tools, no skips, prettier clean, zero deps, documented deviations).

**Verdict: FINDINGS (0 blockers, 2 warnings)** — both warnings are error-path robustness items, not ship blockers; the phase's security and correctness decisions are sound and fixture-pinned.
