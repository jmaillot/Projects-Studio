---
phase: 132-flow-state-integrity-mock-idp-e2e
plan: 01
status: complete
subsystem: auth-oidc
tags: [oidc, pkce, flow-state, ttl, clock-seam, docs]
requires: []
provides:
  - test-injectable clock seam (oidcNow) for the OIDC_FLOWS TTL (D-132-10)
  - POST /api/internal/oidc-clock test-token-gated route (option A guard)
  - TTL-expiry e2e matrix row (D-132-9)
  - oidc: boot log line for single-process flow state (D-132-4b)
  - DEPLOY.md single-process limitation note — doc source for Phase 133 (D-132-4a)
affects: [phase-133-docs]
tech-stack:
  added: []
  patterns:
    - test-token internal route guard (mirrors reminder-pass/webhook-pass/email-pass/backup-* precedents)
    - let-offset clock seam with default-identical production behavior
key-files:
  created: []
  modified:
    - server.js
    - test/oidc-sso.test.mjs
    - docs/DEPLOY.md
key-decisions:
  - "Task 1 checkpoint pre-resolved: option A — OIDC_TEST_CLOCK_TOKEN env + x-oidc-clock-token header guard for /api/internal/oidc-clock (chosen 2026-11-30 via orchestrator checkpoint)"
  - "oidcNow() replaces now() at exactly the 3 OIDC flow sites; oidc.js untouched (D-132-1)"
requirements-completed: [OIDC-11]
metrics:
  duration: 9 min
  completed: 2026-11-30
actuals:
  tokens: 2200
  tasks: 3
  commits: 2
commits: 2
plan_head_before: 5002d96c87c50162ee7fb7e82215053c1eaca244
plan_head_after: 34aa02a163211d999482ec39077487234a214bb3
coverage:
  - deliverable: TTL-expiry e2e row (aged-but-present entry rejected at callback)
    verification:
      - kind: tests
        ref: test/oidc-sso.test.mjs#a flow entry older than the TTL is rejected at the callback even though still present (D-132-9)
        status: pass
    human_judgment: false
  - deliverable: clock route 404s without token header (T-132-01 mitigation)
    verification:
      - kind: tests
        ref: test/oidc-sso.test.mjs#(guard check inside D-132-9 row)
        status: pass
    human_judgment: false
  - deliverable: oidcNow() confined to exactly 3 flow sites, default-identical behavior
    verification:
      - kind: command
        ref: "grep for createdAt: now / now() - entry.createdAt / now() - flow.createdAt in server.js → 0 matches"
        status: pass
    human_judgment: false
  - deliverable: boot log line credential-free and mode-line pins intact (D-132-4b, T-132-02)
    verification:
      - kind: tests
        ref: test/oidc-config.test.mjs (mode-line pins — full suite 98/98 pass)
        status: pass
    human_judgment: false
  - deliverable: DEPLOY.md carries the "flow state is in-memory" limitation note (D-132-4a)
    verification:
      - kind: command
        ref: 'grep -c "flow state is in-memory" docs/DEPLOY.md → 2'
        status: pass
    human_judgment: false
---

# Phase 132 Plan 01: Clock Seam + TTL-Expiry Proof + Single-Process Docs Summary

OIDC flow-state TTL made test-injectable via an offset clock seam (oidcNow at exactly 3 sites), the D-132-9 TTL-expiry e2e row proving the expiry arm, and the single-process limitation documented at boot (`oidc:` family) and in docs/DEPLOY.md.

## Accomplishments
- **Clock seam (D-132-10):** `let oidcClockSkew = 0; const oidcNow = () => now() + oidcClockSkew;` added beside the OIDC_FLOWS constants; `now()` → `oidcNow()` at EXACTLY three sites — flow-entry `createdAt` (~:6882), the prune loop (~:6884), and the callback TTL arm (~:6909). No other call site changed; oidc.js untouched (D-132-1 consume-once stays Map-deletion-only). Production behavior default-identical (skew 0 at boot).
- **Clock route (option A guard):** `POST /api/internal/oidc-clock` mirrors the four test-token internal routes — 404 unless `OIDC_TEST_CLOCK_TOKEN` env is set AND `x-oidc-clock-token` header matches; body `{ skewMs }` sets the offset (400 on non-numeric). Never set in production boots.
- **TTL-expiry e2e row (D-132-9):** new row boots a server with the clock token, captures the flow cookie from `/api/auth/oidc/start`, ages the clock by TTL+60s via the route, then hits the callback with the old cookie — asserts 302 `/login?sso=error`, no session minted, route 404s without the token header, skew reset to 0 in row cleanup. No test-side OIDC_FLOWS access (map surgery banned).
- **Boot log (D-132-4b):** `if (OIDC.enabled) logInfo('oidc: flow state in-memory (single-process)')` — separate static emission from server.js; oidc.js's one-line mode emission untouched (oidc-config pins intact).
- **Doc note (D-132-4a):** DEPLOY.md OIDC section gained the single-process limitation prose (sticky sessions / shared-state strategy for multi-instance; generic `/login?sso=error` failure surface) — prose-only, Phase 133 formats it.

## Task 1 Checkpoint (pre-resolved)
`checkpoint:decision` — guard mechanism for `/api/internal/oidc-clock`: **Option A selected** (OIDC_TEST_CLOCK_TOKEN env + x-oidc-clock-token header, mirroring the four existing test-token internal routes; route 404s when the env is unset) — chosen 2026-11-30 via orchestrator checkpoint. No re-ask performed per orchestrator instruction.

## Deviations from Plan

**1. [Rule 1 - Bug] DEPLOY.md wording lacked the plan-required unique phrase**
- **Found during:** Task 3 verify
- **Issue:** first note draft said "login flow state is held in-memory" — the plan's `<verify>` greps for the exact phrase "flow state is in-memory" and returned 0.
- **Fix:** reworded the note to contain "the OIDC flow state is in-memory" and "the login flow state is in-memory" verbatim; both greps now pass.
- **Files modified:** docs/DEPLOY.md
- **Commit:** 34aa02a1

**Total deviations:** 1 auto-fixed (Rule 1 wording). **Impact:** none — doc content unchanged in substance.

## Verification Results
- `node --test test/oidc-sso.test.mjs` → 51/51 pass (incl. new D-132-9 row) — Task 2 gate
- `node --test test/oidc-sso.test.mjs test/oidc-config.test.mjs` → 98/98 pass — Task 3 gate
- `grep -c "flow state is in-memory" docs/DEPLOY.md` → 2 (non-zero)
- `grep -v '^#' server.js | grep -c "flow state in-memory"` → 1 (non-zero)
- Diff review: zero remaining `createdAt: now(`, `now() - entry.createdAt`, `now() - flow.createdAt` in server.js — oidcNow confined to the 3 flow sites

## Known Stubs

None.

## Threat Flags

None — all three register threats (T-132-01/02/03) mitigated and covered by the verification above; no new surface beyond the plan's threat model.

## Self-Check: PASSED
- server.js, test/oidc-sso.test.mjs, docs/DEPLOY.md modified — FOUND
- Commits c10836d8, 34aa02a1 — FOUND on HEAD
