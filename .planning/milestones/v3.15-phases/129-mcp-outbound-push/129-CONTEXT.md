# Phase 129 CONTEXT — MCP Outbound Push

**Phase:** 129 — MCP Outbound Push (v3.15 MCP v2, LAST phase)
**Discussed:** 2026-11-30
**Response language:** en

## Decisions (binding)

**D-129-1 — SSE lifecycle: DELETE-driven close + 30-min idle TTL sweep.** The per-session SSE channel (GET, replacing the 405) closes when (a) the client DELETEs the session (the MCP protocol's session-end — the writer's `res.end()` rides the existing session-delete path, mcp.js:2915/2945), or (b) a periodic sweep finds the session idle past a 30-minute TTL (no authenticated request on the session since the last sweep — reuse the existing last-used stamping; the sweep closes the stream, removes the registry entry, frees the `res` handle). NO heartbeat/ping frames — client keep-alive discipline suffices; the sweep is a single `setInterval`-style timer owned by the MCP module, clearing on process exit. A closed stream is an observable event (`notifications/cancelled`-shaped or plain SSE close) — the agent re-subscribes; no server-side re-connect guarantee.

**D-129-2 — Write-lock vs pipelined POST: fire-and-forget emission, the tx NEVER blocks on a subscriber.** The session registry entry gains a `res` handle and a bare-event queue. The emit hook inside `writeDoc`/`updateDoc`/ops mutations runs AFTER commit, outside the tx, and is fire-and-forget: `res.write()` is non-blocking, never awaited, and a throwing write destroys the queue entry (the sweep cleans the corpse at its next pass). A slow or dead subscriber can never roll back a transaction, delay a POST response, or block the pipelined sequential POST handling (which stays exactly as it is today). Back-pressure is deliberately NOT implemented (in-memory, single-process, self-hosted reality — same posture as the sessions Map itself).

**D-129-3 — Subscribe shape: standard MCP resources mechanism.** `capabilities.resources` advertised (`{ subscribed: true, listChanged: false }` semantics per protocol 2025-06-18); `resources/list` returns the workspace resource (one per key-scoped workspace, stable URI form); `resources/subscribe` subscribes the SESSION (not the key — the binding is already session↔key, D-129-5's test proves it); the server emits `notifications/resources/updated` + the coarse change notifications over the GET stream. NO custom subscribe tool. Unsubscribe = `resources/unsubscribe` or session end.

**D-129-4 — Granularity + payload: coarse generic events, hollow payloads, re-fetch discipline.** Event kinds: ONE generic per-workspace kind (`workspace-changed`, emitted at the end of every committed `writeDoc`/`updateDoc` on that workspace) + the ops pair (`backup-state-changed` on backup run state transitions). Payload is HOLLOW: `{ workspaceId, kind, ts }` — no entity ids, no diffs, no titles. The agent re-fetches with the existing tools (whose visibility gates are fixture-proven in 126–128). PUSH-04 is satisfied BY CONSTRUCTION: nothing in the payload can leak because nothing but ws/kind/ts is in it. The visibility rule that remains is COARSE: a session only ever receives events for the workspace its key is scoped to (the queue never holds another ws's events).

**D-129-5 — Emission hook + visibility filter at DELIVERY time.** The hook (post-commit, outside tx per D-129-2) appends a bare event to every subscribed session queue of that workspace. The VISIBILITY FILTER runs at DELIVERY (on the GET stream write): is the session's key still live, still read-capable (scope read|write both fine — read is the floor), still bound to this ws? A mid-session key revocation or scope change therefore cuts the stream at the next delivery — the filter is per-delivery, never cached in the queue. Ops events additionally gate on `ctx.caps` at delivery (a caps-less session subscribed to backup-state events stops receiving them after a revocation — the 128 revocation semantics extended to the stream). Queue shape: bounded ring (e.g. cap 32 per session, oldest dropped) so a paused reader can't grow memory.

## Non-goals (anti-goals stated up front)

- NO per-entity event types, NO diffs, NO ids in payloads (D-129-4 — re-fetch is the discipline).
- NO back-pressure / flow control beyond the bounded ring (D-129-2).
- NO heartbeat frames (D-129-1).
- NO durable event replay or persistence — events are in-memory, fire-and-forget; a restart drops them (the sessions Map already has this posture).
- NO changes to the transactional discipline of writeDoc/updateDoc/ops paths (hook is post-commit, outside tx — the pre-existing write-path suites pass unmodified, PUSH-03).
- NO new npm dependencies — the SSE writer is Node built-ins (`res.writeHead` text/event-stream + manual frame writes).
- NO weakening of the session↔key binding or the per-key rate limit — PUSH-02: the GET subscribe request passes the SAME authenticate + rate-limit funnel as POST (the rate limit applies to subscriptions too; the limit-exceeded fixture proves it), and a session opened under key A is never readable through key B (cross-key fixture).

## Inputs for downstream

- **Researcher:** the exact GET 405 block to replace (mcp.js:2949-2952), the sessions Map entry shape `{ctx, scope}` (:2816) and its delete paths (:2915, :2945), the authenticate+rate-limit funnel POSTs run (:2905, :2921 — the GET path must ride the SAME funnel), the writeDoc/updateDoc commit boundaries for the hook placement (:292+, and where the ops mutations land), capabilities advertisement (:2822), and the protocol 2025-06-18 requirements for GET/SSE (Accept header negotiation, `text/event-stream` framing, initial events allowed on the stream).
- **Planner:** the GET handler (SSE writer), registry entry extension (`res` + queue + lastDelivery), resources/list + resources/subscribe + resources/unsubscribe methods, capabilities change, the emit hook (post-commit), the delivery filter, the sweep timer, and the fixture battery: subscribe round-trip (streaming client, Node built-ins), cross-key refusal, subscribe rate-limit, revocation-cuts-stream, private-ws-event-never-delivered (key scoped elsewhere), caps-cut-ops-stream, tx-unchanged proof (write-path suites green unmodified), bounded-ring overflow.
- **Open for plan-phase verification loop:** none — all gray areas decided (both research gaps closed by D-129-1/D-129-2).

## Deferred Ideas

- Per-entity typed events with ids: revisit only if an agent consumer actually needs targeted re-fetch (would re-open the PUSH-04 proof surface per type).
- Durable/replayable event log: a future milestone concern (would need a storage decision — out of the in-memory posture).
