---
phase: 129-mcp-outbound-push
plan: 01
subsystem: mcp-transport
tags: [mcp, sse, streaming, push, resources, transport]
requires: [phases 126-128 tool surface (61 tools), sessions Map registry, authenticate+tooMany funnel]
provides: [per-session GET SSE stream, resources/list+subscribe+unsubscribe, capabilities.resources, workspace-changed emit hook, streaming test helpers]
affects: [plan 02 (emit hook generalization, TTL sweep, delivery filter, lifecycle fixtures)]
tech-stack:
  added: []
  patterns: [SSE via res.writeHead + manual data: frames (zero deps), post-commit fire-and-forget emit, registry entry extension]
key-files:
  created: []
  modified: [mcp.js, test/mcp.test.mjs]
decisions:
  - "GET branch placed structurally AFTER authenticate+tooMany+cross-key+scope funnel — zero new guard code, PUSH-02 by construction"
  - "capabilities field is `subscribe` (129-RESEARCH §4 spec-verified), CONTEXT's `subscribed` paraphrase declined"
  - "emit hook = closure functions (emit/deliver/sseWrite) inside createMcp; createMcp return stays { handle } — no server.js changes this plan"
  - "writeDoc un-wrapped: emit after db.tx resolves, outside the tx (D-129-2); tx body unchanged"
metrics:
  duration: ~25 min
  completed: 2026-11-30
status: complete
actuals:
  tokens: 5200
  tasks: 2
  commits: 2
plan_head_before: 1f1786ee
plan_head_after: d86fd37a
---

# Phase 129 Plan 01: MCP Outbound Push — Wave-0 Streaming + Tracer Summary

Per-session GET SSE channel replacing the 405: streaming Node-built-in test harness, the tracer subscribe round-trip through the unchanged auth+rate-limit funnel, standard resources/* methods with the `subscribe`-field capabilities advertisement, and a post-commit fire-and-forget workspace-changed emit — tools/list untouched at 61.

## What Was Done

- **Task 0 (Wave-0 helpers, commit c19b8ddc):** `openStream` / `readFrames` / `readClose` in test/mcp.test.mjs — fetch GET with `accept: text/event-stream`, reader-based SSE data-frame parsing (replicating the :45-53 precedent), timeout cancels the reader (silence fails the fixture, never hangs the suite), single-read done flag for close assertions. Zero deps. Smoke assertion (GET still 405) added, then removed by the tracer as planned.
- **Task 1 (tracer, commit d86fd37a):**
  - Registry entry `{ ctx, scope, res, subscribed, queue, lastActivity }` (caps stay out — T-128-03); `lastActivity` stamped after auth on every request (plan-02 sweep source, no db).
  - GET branch inside the existing try, AFTER the authenticate + tooMany + cross-key + scope-drop funnel: 400 uninitialized (D-129-7 :2828 shape kept verbatim), 409 stream-exists, then SSE headers + `flushHeaders?.()` + `res.on('close')` zombie-handle cleanup; returns without ending — stream lives until DELETE/scope-drop/sweep.
  - DELETE and scope-drop paths `res.end()` the stream BEFORE `sessions.delete` (D-129-1, research pitfall 6).
  - SSE writer `sseWrite` (try/catch, throw marks the corpse `res = null`), ring-queue `deliver` (cap 32, oldest dropped), closure `emit(workspaceId, kind)` — hollow payload `{workspaceId, kind, ts}` only.
  - `writeDoc` un-wrapped: `emit(ws.id, 'workspace-changed')` AFTER `db.tx` resolves, outside the tx; tx body byte-unchanged.
  - `resources/list` (stable `gr8r://workspace/<id>` URI, workspace name, no nextCursor), `resources/subscribe` (unknown uri → `-32002 Resource not found`; sets the SESSION flag), `resources/unsubscribe` — dispatch branches before tools/call.
  - Capabilities gains `resources: { subscribe: true, listChanged: false }` — field name `subscribe` per the spec-verified protocol correction.
  - Fixture battery (11 new tests, dedicated keys isolate rate buckets): round-trip (no-id notification frame, uri/kind/ts), cross-key 401-JSON-never-stream, bad-bearer 401 JSON, 429 same-bucket plain JSON, capabilities name pin, DELETE-close done:true, silence between events (no heartbeats), -32002, resources/list shape, unsubscribe, tools/list stays 61.

## Verification Results

- `node --test test/mcp.test.mjs` — 67 pass, 0 fail (57 baseline + 10; smoke replaced by the battery)
- `node --test test/mcp-ops.test.mjs` — 19 pass, 0 fail (untouched)
- Full suite `node --test --test-concurrency=2 test/*.test.mjs` — 2842 pass / 0 fail / 32 skip (baseline 2831 + 11 new), exit 0 — the 2863/2831/0/32 reference holds with only additive counts
- `prettier --check mcp.js test/mcp.test.mjs` — clean
- Grep canaries: text/event-stream ×1, resources/subscribe ×2, notifications/resources/updated ×1, subscribed ×7 in mcp.js (all 0 pre-task)
- Zero pin moves: logActivity count 26 pre == 26 post; package.json untouched (zero deps); no .skip/.only; tools/list deepEqual unchanged at 61, asserted same-commit

## Deviations from Plan

None at the plan-action level. Two execution notes:
1. **[Note — test style]** The plan says "new describe"; test/mcp.test.mjs has no `describe(` anywhere (57 flat `test(` blocks) — fixtures follow the file's flat convention with a `129-01:` prefix and a section banner. Equivalent intent, house style.
2. **[Rule 1 - Bug, caught pre-commit]** Two session-less `rpc(pushKey, ...)` calls (resources/list, tools/list) rode `mcpPost`'s default global session (bound to writeKey) and hit the cross-key 401. Fixed by passing an explicit handshake session. Files: test/mcp.test.mjs (included in d86fd37a).

## Auth Gates

None.

## Known Stubs

None — every emit/deliver path is wired and fixture-proven. Plan 02 explicitly owns: the generalization of emit to REST/ops sites (MCP.emit export + server.js hooks), the TTL sweep timer, the per-delivery key-live/caps filter, and the lifecycle fixture battery — none of which are stubbed here, just scoped to the next plan per the plan's own action item 7 ("Plan 02 generalizes this").

## Threat Flags

None — no new trust boundary: the GET stream inherits the existing funnel structurally, payloads are hollow by construction (T-129-03), writes are fire-and-forget (T-129-04), zero installs (T-129-SC).

## Commits

- c19b8ddc — test(129-01): Wave-0 streaming helpers (openStream/readFrames/readClose, zero deps)
- d86fd37a — feat(129-01): tracer — GET SSE channel end-to-end through the unchanged funnel

## Self-Check: PASSED

- test/mcp.test.mjs, mcp.js modified: FOUND
- Commits c19b8ddc, d86fd37a: FOUND in git log
- Full suite green (0 fail, 32 skip — all pre-existing): FOUND
