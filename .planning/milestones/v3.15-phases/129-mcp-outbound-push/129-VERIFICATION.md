---
phase: 129-mcp-outbound-push
verified: 2026-11-30T00:00:00Z
status: passed
score: 4/4 must-haves verified
covered_files:
  - ".planning/phases/129-mcp-outbound-push/129-01-PLAN.md"
  - ".planning/phases/129-mcp-outbound-push/129-01-SUMMARY.md"
  - ".planning/phases/129-mcp-outbound-push/129-02-PLAN.md"
  - ".planning/phases/129-mcp-outbound-push/129-02-SUMMARY.md"
  - mcp.js
  - server.js
  - test/mcp-ops.test.mjs
  - test/mcp.test.mjs
covered_digest: "v2:sha256:09073443a237a85a5257b051268818ecfbd709e24bfe5dc6e3a115a6a410a736"
behavior_unverified: 0
overrides_applied: 0
gaps: []
---

# Phase 129: MCP Outbound Push — Verification Report (FINAL phase of v3.15)

**Phase Goal:** Agents stop polling — they subscribe to workspace change events over the same authenticated session; the refused GET transport opens as a per-session SSE channel without weakening the session↔key binding or the per-key rate limit; events emit from existing write paths as a hook (never a refactor); no event carries data the subscriber's key could not have fetched.
**Verified:** 2026-11-30
**Status:** passed
**Re-verification:** No — initial verification

## Goal Achievement

### Observable Truths (PUSH-01..04 = roadmap SC-1..SC-4)

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| 1 | PUSH-01: subscribe over the same authenticated session; per-session SSE writer replaces GET 405; capabilities advertise the surface; round-trip proven | ✓ VERIFIED | GET branch sits STRUCTURALLY after the `authenticate` → `tooMany` → cross-key → scope-drop funnel in `handle()` (mcp.js :3139-3160) — no parallel auth path; 401/429 arrive as plain JSON from `fail()` BEFORE any SSE header; capabilities `resources: { subscribe: true, listChanged: false }` (mcp.js :2944, spec-corrected field name); `resources/subscribe` binds the SESSION flag, unknown uri → -32002 (:2985-2994); SSE framing `text/event-stream` + manual `data:` frames via `sseWrite` (Node built-ins only); the stream carries notifications only — no JSON-RPC `id` field ever written to a stream frame. Behavioral: `129-01: subscribe round-trip` (test/mcp.test.mjs :2330) PASSES in the full run |
| 2 | PUSH-02: session↔key binding preserved on the SSE channel; per-key rate limit applies to subscriptions | ✓ VERIFIED | Cross-key check runs before the GET branch (`entry.ctx.key.id !== ctx.key.id` → 401, mcp.js :3114); rate limit `tooMany(mcp|key.id)` fires before method dispatch — GET rides the same bucket by construction. Behavioral fixtures PASS: cross-key 401-JSON-never-stream (:2362), bad-bearer 401 (:2371), 429 same-bucket plain JSON (:2379), shared bucket also refuses POSTs (:2600). 61-tool registry unchanged: `129-01: tools/list stays at 61` (:2426) PASSES |
| 3 | PUSH-03: events emit from existing write paths via a hook, tx discipline unchanged; lifecycle as designed at discuss | ✓ VERIFIED | `writeDoc` un-wrapped: tx body byte-unchanged, `emit(ws.id, 'workspace-changed')` sits AFTER `db.tx` resolves, physically outside the callback (mcp.js :441-442); server.js `updateDoc` gained ONE `MCP.emit` after `db.run` (:5092) — single funnel covering all REST callers; backup transitions hook via `{handle, emit}` export + `runScopeWorkspaceId` seam (server.js :3781); diff proof: the phase diff touched NO existing test assertion (only deletion in test files is an import line) and NO existing write-path mcp.js code (deletions are the 129-01 GET-405 removal + `return { handle }` → `{ handle, emit }`). Lifecycle verified in code: 30-min sweep over in-memory `lastActivity` (60s tick), stamp-check + `res.end()` + `sessions.delete` in one synchronous tick, `unref()` (mcp.js :274-287); corpse cleanup on throwing `res.write` (`e.res = null`, :205); DELETE/scope-drop `res.end()` BEFORE `sessions.delete`; ring cap 32 with oldest dropped (:262). Behavioral: 400-after-sweep (D-129-7, :2623), DELETE-close, scope-drop, dropped-stream resilience fixtures all PASS |
| 4 | PUSH-04: no event carries data the subscriber's key could not have fetched | ✓ VERIFIED | Hollow payload by construction: `deliver` builds params FIELD-BY-FIELD — allowed keys exactly `{uri, kind, ts}` (mcp.js :238-243), events never spread; per-delivery filter NEVER cached: api_keys row re-checked in db per delivery (revoked/expired → silence), scope read-floor re-coerced (WR-01 collapsed guard), per-frame ws re-binding, ops frames gate on FRESH `computeCaps` (:220-236). Behavioral fixtures PASS: hollow ALLOWED-keys assertion + leakage-shape regexes (:2459), revocation-cuts-stream (:2512), private-ws-never-delivered (:2534), caps-cut-ops-stream (:838 in mcp-ops.test.mjs), ws-scoped backup transition (:812), instance-scoped uri:null (:826). WR-02 fail-closed verified in code: `runScopeWorkspaceId` returns the `{refused:true}` sentinel on unknown scope kinds and parse failures, and emit sites skip the frame entirely (`if (_ws && typeof _ws === 'object')` → comment-only branch, server.js :3825-3832); `kind:'instance'` and legacy null stay instance-scoped |

**Score:** 4/4 truths verified (0 present, behavior-unverified)

### Standing Constraints (milestone-level)

| Constraint | Status | Evidence |
|-----------|--------|----------|
| Zero new npm dependencies | ✓ VERIFIED | `git diff 1f1786ee..HEAD -- package.json` EMPTY; `sseWrite` is plain `res.write` |
| Repo-wide prettier green | ✓ VERIFIED | `npx prettier --check .` — exit 0, "All matched files use Prettier code style!" |
| No .skip/.only in phase diff | ✓ VERIFIED | grep over both MCP test files — zero hits; full suite reports skipped: 32 (all pre-existing baseline skips) |
| src/locales/ untouched | ✓ VERIFIED | `git diff 1f1786ee..HEAD -- src/locales/` EMPTY |
| Zero DDL | ✓ VERIFIED | phase diff touches only mcp.js/server.js/tests/planning docs; only new SELECT reads in `deliver` and `runScopeWorkspaceId` |
| logActivity count 26, no additions | ✓ VERIFIED | `grep -c logActivity mcp.js` = 26; phase diff contains zero `+logActivity` lines |
| Full suite 0 fail | ✓ VERIFIED | **Re-run by this verifier:** `npm test` → 2887 tests, 2855 pass, 0 fail, 32 skip, exit 0 (281 s; no flake, clean first run) |
| No scratch test files | ✓ VERIFIED | `ls test/` — no scratch/unused files added; only mcp.test.mjs and mcp-ops.test.mjs modified |
| tools/list stays 61 | ✓ VERIFIED | fixture-pinned (:2426), passing in the full run |

### Deviations Audit (from 129-02-SUMMARY — none weakens a D-129 decision)

| Deviation | Verdict | Evidence |
|-----------|---------|----------|
| Terminal backup seam scope-JSON resolution (runScopeWorkspaceId) | ✓ Safe — hardened by WR-02 | Reads stored scope written by the `start` event; unknown/malformed kinds return refused sentinel → no frame (fail closed, in code server.js :3781-3796); known kinds resolve; legacy null stays instance-scoped |
| Env-only sweep knobs (MCP_SWEEP_TICK_MS / TTL via deps seam) | ✓ Safe | Production defaults 60 s / 30-min live in mcp.js (:272-273); knobs ride `createMcp` deps, read only by tests; same seam as the rest of the module — no new global |
| Ring fixture via the no-open-stream path | ✓ Valid alternative | A live stream drains the queue immediately (socket buffering — D-129-2 rejects back-pressure by design); queue-as-only-bound is the observable equivalent; fixture :2548 proves 40 writes → exactly 32 delivered |
| 3 secondary backup transitions unhooked (stale→failed, boot interrupted, deleted) | ✓ Plan-sanctioned | The plan's own instruction hooked the three primary transitions; secondary transitions change run rows whose subscribers have no listening surface contract — recorded, not a D-129 violation |

### Required Artifacts

| Artifact | Expected | Status | Details |
|----------|----------|--------|---------|
| mcp.js | GET SSE channel, resources/*, emit, filter, sweep, ring | ✓ VERIFIED | ~206 added lines, all paths wired into `handle`/`dispatch`/`createMcp` return |
| server.js | `{handle, emit}` consumption, updateDoc hook, backup seam | ✓ VERIFIED | `MCP.emit` at updateDoc funnel + 3 terminal backup transitions (:3825/:3879/:3897) |
| test/mcp.test.mjs | streaming helpers + 21 new fixtures | ✓ VERIFIED | 25 `129-` fixtures found; all pass in the full run |
| test/mcp-ops.test.mjs | ops trio (ws-scoped / instance / caps-cut) | ✓ VERIFIED | 3 new fixtures :812/:826/:838, passing |

### Key Link Verification

| From | To | Via | Status | Details |
|------|----|----|--------|---------|
| server.js updateDoc | mcp.js emit | `MCP.emit(workspaceId, 'workspace-changed')` | ✓ WIRED | post-commit, fire-and-forget, after `db.run` resolves |
| server.js writeBackupRunRow | mcp.js emit | `MCP.emit(_ws, 'backup-state-changed')` ×3 | ✓ WIRED | after status update resolves; refused-scope frames skipped |
| mcp.js emit | deliver/sseWrite | `.catch(() => {})` fire-and-forget | ✓ WIRED | db outage in filter can never reject into the write path |
| GET branch | session registry | `entry.res` / `sessions.get(sid)` | ✓ WIRED | stream bound to the authenticated session entry |
| test fixtures | HTTP harness | openStream/readFrames/readClose (Node built-ins) | ✓ WIRED | 25 fixtures exercise the real server over HTTP |

### Data-Flow Trace (Level 4)

| Artifact | Data Variable | Source | Produces Real Data | Status |
|----------|--------------|--------|--------------------|--------|
| deliver() frames | keyRow | `db.get(... from api_keys)` per delivery | ✓ | ✓ FLOWING |
| deliver() ops gate | caps | `computeCaps` fresh `db.all(instance_roles)` | ✓ | ✓ FLOWING |
| runScopeWorkspaceId | scope JSON | `db.get(... from backup_runs)` | ✓ | ✓ FLOWING |
| frame params | uri/kind/ts | live session registry + emit ts | ✓ | ✓ FLOWING — no static/mock source anywhere in the pipeline |

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
|----------|---------|--------|--------|
| Full suite (incl. all 25 phase fixtures) | `npm test` (re-run by verifier, timeout 900) | 2887/2855/0/32, exit 0 | ✓ PASS |
| Repo-wide formatting | `npx prettier --check .` | exit 0 | ✓ PASS |
| Capability advertisement + round-trip + cross-key + rate-limit + hollow payload + revocation-cut + ring + sweep | covered by the fixtures enumerated above inside the full run | all pass | ✓ PASS |

### Probe Execution

None declared — no `scripts/*/tests/probe-*.sh` convention in this repo; fixture battery over the live HTTP harness is the phase's probe equivalent. SKIPPED (no probes exist).

### Requirements Coverage

| Requirement | Source Plan | Description | Status | Evidence |
|-------------|------------|-------------|--------|----------|
| PUSH-01 | 129-01 | Subscribe over same session; SSE writer replaces GET 405; capabilities advertised | ✓ SATISFIED | Truth 1 |
| PUSH-02 | 129-01 | Session↔key binding preserved on SSE; rate limit covers subscriptions | ✓ SATISFIED | Truth 2 |
| PUSH-03 | 129-02 | Emit hook from write paths, tx discipline unchanged; lifecycle as designed | ✓ SATISFIED | Truth 3 |
| PUSH-04 | 129-02 | No event leaks data beyond the key's fetch rights | ✓ SATISFIED | Truth 4 |

No orphaned requirements — REQUIREMENTS.md maps exactly PUSH-01..04 to phase 129, all claimed and satisfied.

### Anti-Patterns Found

| File | Line | Pattern | Severity | Impact |
|------|------|---------|----------|--------|
| — | — | none | — | No TBD/FIXME/XXX/debt markers, no stub returns, no placeholder implementations in the phase diff |

### Human Verification Required

None. Every truth is behavior-dependent only on state transitions (delivery filter, sweep, corpse, scope-drop, rate bucket) — all are exercised by named fixtures that PASS inside the full suite run executed by this verifier. No PRESENT_BEHAVIOR_UNVERIFIED truths.

### Coincidental Reliance

None flagged: the GET-funnel safety is structural (branch ordering in the same function), the ws-binding filter is re-checked per delivery in code, and the fail-closed sentinel is explicit branching — no hidden preconditions, incidental orderings, or fixture-only assumptions.

## Gaps Summary

No gaps. The phase goal is fully achieved in the codebase: the transport change is quarantined to the designed seam, the session↔key and rate-limit guarantees hold by construction and by passing fixtures, the emit hook is post-commit and tx-neutral (diff-proven additive), the payload is hollow and per-delivery filtered, and every standing constraint (zero deps, prettier, locales, DDL, logActivity, no skips, tools/list=61, no scratch files) verifies clean on re-run. Milestone v3.15's final phase is ready to ship.

---

_Verified: 2026-11-30_
_Verifier: the agent (gsd-verifier)_
