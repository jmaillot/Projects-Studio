---
phase: 129-mcp-outbound-push
plan: 02
subsystem: mcp-push
tags: [mcp, sse, push, emit-hook, delivery-filter, lifecycle, ops-events]
requires: [129-01 streaming transport + registry + resources/*, writeDoc post-commit emit, server.js backup seam writeBackupRunRow]
provides: [createMcp emit export, REST updateDoc funnel hook, backup-state-changed ops events (D-129-6 ws/instance scoping), per-delivery visibility filter, bounded ring cap 32, 30-min idle sweep + corpse cleanup, full lifecycle fixture battery]
affects: [verifier (SC-3/SC-4), milestone ship — FINAL plan of v3.15]
tech-stack:
  added: []
  patterns: [async fire-and-forget deliver with .catch, db row scope resolution for seam events, env-only sweep knobs through the createMcp deps seam]
key-files:
  created: []
  modified: [mcp.js, server.js, test/mcp.test.mjs, test/mcp-ops.test.mjs]
decisions:
  - "Ops event workspace resolved by READING the run row's stored scope JSON (terminal seam events carry no scope — only 'start' does); null → instance-scoped per D-129-6"
  - "Sweep knobs (MCP_SWEEP_TICK_MS / MCP_SWEEP_TTL_MS) ride the createMcp deps seam via env, read only in tests — production defaults 60 s / 30-min live in mcp.js; faking lastActivity backwards was impossible from an HTTP-only harness"
  - "Ring fixture proves the cap through the no-open-stream path (deliver early-returns, queue is the only bound): 40 writes → exactly 32 delivered on flush"
  - "Plan said 'export a test-only trigger through deps OR tick the real timer' — neither was reachable from the HTTP harness, so the deps-seam env knob is the recorded equivalent-intent deviation"
metrics:
  duration: ~70 min
  completed: 2026-11-30
status: complete
actuals:
  tokens: 8400
  tasks: 2
  commits: 1
plan_head_before: e4f403caf605c382fe115d1cf5b346bd5cddaf84
plan_head_after: 2ee0e909
---

# Phase 129 Plan 02: Push Pipeline — Emit Hook, Filter, Ring, Lifecycle Summary

The push pipeline completed end-to-end: `{ handle, emit }` export, the REST updateDoc funnel hook, backup transitions as ws/instance-scoped ops events, the per-delivery visibility filter (key live + read-capable + ws-bound + fresh ctx.caps for ops), the bounded ring cap 32, and the full SSE lifecycle (30-min sweep, corpse cleanup, scope-drop/DELETE close, shared rate bucket) — tools/list untouched at 61, tx discipline unchanged.

## What Was Done

- **Emit + export (mcp.js):** `emit(workspaceId, kind)` — ws events keep the enqueue-side ws binding (the queue never holds another workspace's event, D-129-4); instance-scoped events (`workspaceId` null, D-129-6) enqueue for ALL subscribed sessions and gate at delivery. `createMcp` returns `{ handle, emit }` — server.js reaches the registry via `MCP.emit` (server→mcp only; no-import wall preserved).
- **Per-delivery filter (D-129-5):** `deliver(e)` is now async and runs the filter on EVERY delivery, never cached: api_keys row re-checked (revoked/expired → no frames), scope read-capable (read is the floor), per-frame ws re-binding, and ops frames gate on FRESH `computeCaps` (T-128-03 discipline extended to the stream). Params built field-by-field — allowed keys exactly `{uri, kind, ts}`, instance events carry `uri: null`. Fire-and-forget: `.catch(() => {})` so a db outage in the filter can never reject into the write path (D-129-2).
- **Hooks:** writeDoc's post-commit emit (plan 01) unchanged; server.js `updateDoc` gained ONE `MCP.emit` after its `db.run` — the single funnel covering every REST write caller; the three backup transitions (`complete`/`upload_failed`/`fail` in `writeBackupRunRow`) emit `backup-state-changed`.
- **Lifecycle (mcp.js):** one `setInterval` sweep (60 s tick / 30-min TTL, module-owned constants overridable via the deps seam), stamp-check + `res.end()` + delete in the same synchronous tick (pitfall 5), `unref()`'d. Corpses (res nulled by a throwing write or the `close` handler) die at the sweep and never resurrect.
- **Fixture battery (13 new tests):** hollow ALLOWED-keys assertion (no key outside uri/kind/ts; no s3/ftp/smb/system-path shapes), REST-funnel frame (PATCH allowInviteGuests drives a workspace-changed frame), revocation-cuts-stream (filter at delivery, silence proven by timeout), private-ws-never-delivered, ring overflow (40 writes with no open stream → exactly 32 delivered on flush), dropped-stream resilience + writes still succeed, scope-drop close (401 mcpSessionStale + reader done), shared rate bucket (GET-exhausted key also refuses POSTs with mcpTooManyRequests), 400-after-sweep observability on a dedicated short-TTL server (D-129-7 verbatim shape), and the ops trio in mcp-ops.test.mjs (ws-scoped frame with workspace uri, instance-scoped frame with null uri reaching a caps holder regardless of ws binding, caps-cut silence after role revocation with re-grant cleanup).

## Verification Results

- `node --test test/mcp.test.mjs` — 77 pass / 0 fail (67 baseline + 10 new)
- `node --test test/mcp-ops.test.mjs` — 22 pass / 0 fail (19 + 3 new)
- Full suite `npm test` — **2887 tests, 2855 pass / 0 fail / 32 skip** (pre-existing skips only), exit 0
- `prettier --check mcp.js server.js test/mcp.test.mjs test/mcp-ops.test.mjs` — clean
- Task-2 verify chain: `setInterval` ×1, `unref` ×2, `logActivity` exactly 26 with ZERO `+logActivity` lines in the diff, `psk_live_` untouched
- tx-unchanged proof (PUSH-03, T-129-05): the full suite is green and NO existing write-path assertion was edited — the only pre-existing-line change is the 129-01 `readFrames` helper's lock release (infrastructure, 4 lines, both copies kept in D-128-4 lock-step)
- Zero new npm dependencies (package.json untouched); no .skip/.only; no UI/locale strings; zero schema change (only new SELECT reads); tools/list stays 61 (fixture-pinned same commit)

## Deviations from Plan

1. **[Deviation — task granularity] Tasks 1 and 2 landed in ONE commit (2ee0e909).** The sweep is structurally part of the same deliver/emit rewrite (the ring's early-return path is what the sweep's corpse cleanup relies on), and the lifecycle fixtures were developed against the same working tree; splitting would have required surgical hunk staging with no behavioral difference. Both tasks' verify chains ran separately and both passed.
2. **[Rule 3 - blocking fix] Ops emit workspace resolution.** The plan assumed `event.scope` is "already in hand" at the terminal transition sites — it is NOT: export/backup.js's seam carries `scope` only on the `start` event; the terminal events spread `runMeta` without scope. Fixed (Rule 3, blocking the ws-scoped fixture) by resolving the workspace from the run row's stored scope JSON via a `runScopeWorkspaceId` helper in server.js (the row is written by the start event). Recorded per the plan's A2 assumption risk.
3. **[Deviation — verify command] Task 1's `git log --oneline -1 --name-only | grep -q "mcp.js"` and the diff-stat clause cannot hold BEFORE the commit exists.** Equivalent-intent checks run post-commit (last commit touches mcp.js: TRUE; `git diff --numstat` on both test files nonzero: TRUE).
4. **[Deviation — fixture design] The plan's ring fixture ("pause the reader, fire 40 writes, assert queue ≤ 32") is not observable over HTTP: a live stream drains the queue immediately (res.write buffers in the socket — D-129-2 explicitly rejects back-pressure). The fixture proves the cap through the designed alternative path: a subscribed session with NO open stream holds the queue as the only bound — 40 writes then one flush deliver exactly 32 frames.** Also, "stamping lastActivity backwards" is impossible from an HTTP-only harness, hence the env-only sweep knobs (decision above).

## Auth Gates

None.

## Known Stubs

None — every emit/deliver/sweep path is wired and fixture-proven. The three secondary backup transitions (stale→failed :4218, boot interrupted sweep :4257, deleted :4610) were NOT hooked per the plan's own "hook the three primary ones; these three optional, record in SUMMARY if skipped" instruction.

## Threat Flags

None — no new trust boundary: the filter strengthens the event→agent boundary (T-129-03 by construction, fixture-pinned), the hook is post-commit fire-and-forget (T-129-04), zero installs (T-129-SC).

## Commits

- 2ee0e909 — feat(129-02): emit hook + hollow payload + per-delivery filter + bounded ring (Tasks 1+2, see deviation 1)

## Self-Check: PASSED

- mcp.js, server.js, test/mcp.test.mjs, test/mcp-ops.test.mjs modified: FOUND
- Commit 2ee0e909: FOUND in git log; measured `git rev-list --count e4f403ca..HEAD` = 1
- Both MCP suites green (77+22, 0 fail); full suite 2855 pass / 0 fail / 32 skip: FOUND
