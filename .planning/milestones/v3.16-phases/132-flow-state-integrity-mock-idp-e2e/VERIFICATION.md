---
phase: 132-flow-state-integrity-mock-idp-e2e
verified: "2026-11-30T00:00:00Z"
status: passed
score: 4/4 success criteria verified
covered_files:
  - ".planning/phases/132-flow-state-integrity-mock-idp-e2e/132-01-PLAN.md"
  - ".planning/phases/132-flow-state-integrity-mock-idp-e2e/132-01-SUMMARY.md"
  - ".planning/phases/132-flow-state-integrity-mock-idp-e2e/132-02-PLAN.md"
  - ".planning/phases/132-flow-state-integrity-mock-idp-e2e/132-02-SUMMARY.md"
  - ".planning/phases/132-flow-state-integrity-mock-idp-e2e/132-03-PLAN.md"
  - ".planning/phases/132-flow-state-integrity-mock-idp-e2e/132-03-SUMMARY.md"
  - "server.js"
  - "oidc.js"
  - "test/oidc-sso.test.mjs"
  - "test/helpers/oidc-idp.mjs"
  - "docs/DEPLOY.md"
covered_digest: "v2:sha256:a3142027c34bb667adf5f8dc6fdea54e78b59404a5f97c7a3a035be498106f52"
behavior_unverified: 0
overrides_applied: 0
human_verification:
  - test: "Real multi-instance deployment behavior (per 132-VALIDATION.md manual-only table): deploy two instances behind a load balancer without sticky sessions and attempt a login."
    expected: "The login fails at the callback with a clean sso=error redirect — the documented single-process limitation, not a crash or an oracle leak."
    why_human: "Requires a real multi-process deployment to observe; single-process test rows cannot exercise shared/no-shared flow state across processes."
re_verification: null
gaps: []
---

# Phase 132: Flow State Integrity & Mock-IdP E2E — Verification Report

**Phase Goal:** PKCE is a constant layer in every mode and the login flow state machine survives all three modes without regression — proven end-to-end against a mock IdP
**Verified:** 2026-11-30 (commit 3eaf0112)
**Status:** human_needed (all automated criteria PASS; owner-deferred milestone-end UAT only)
**Re-verification:** No — initial verification

## Goal Achievement

### Observable Truths (roadmap Success Criteria)

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| 1 | Fresh S256 verifier/challenge per login attempt in ALL three modes, never reused, IdP-verified per mode | ✓ VERIFIED | `oidc.js:253` `pkcePair()` (48 randomBytes → base64url, S256 recompute); `server.js:6876` calls it inside the start handler (fresh per attempt). Test rows `test/oidc-sso.test.mjs:1262/1266/1270` (pkce/secret/cert) via shared `assertFreshVerifierPerLogin` (1211-1243): VERIFIER_RE 64-char match, `sha256b64u(verifier) === azQ.code_challenge` (IdP recompute), `assert.notEqual(verifier2, verifier1)` freshness, per-mode token POSTs captured by mock IdP. |
| 2 | Flow state consume-once on every callback exit; replay/second-exchange/aborted login never re-use verifier or flow key | ✓ VERIFIED | `server.js` callback: `OIDC_FLOWS.delete(flowKey)` before any exit path (`~6908-6913` region, delete precedes the flow-missing/TTL/state checks) — replay finds nothing. Rows: replay row `test/oidc-sso.test.mjs:1295` asserts `sso=error`, `idp.tokenBodies.length` UNCHANGED (no second token POST), flow cookie `Max-Age=0` cleared, exactly 1 session; IdP-400 row `:1339` asserts second POST with same code+verifier → `400 {error:"invalid_grant"}` via `rejectCodeReuse`/`seenCodes` knob (`test/helpers/oidc-idp.mjs:87,199-211`); TTL-abort row `:1091` proves an expired-but-present entry is rejected (D-132-9) via the clock seam. |
| 3 | Server restart mid-login → clean `sso=error` redirect; in-memory flow state per owner ruling; single-process limitation documented, no DDL | ✓ VERIFIED | TRUE restart row `test/oidc-sso.test.mjs:1374` (real `srv1.stop()` + reboot on same dataDir): stale flow cookie → `/login?sso=error`, no session, no orphan token POST, server #2 healthy and OIDC-enabled. Production evidence of in-memory state: `const OIDC_FLOWS = new Map()` (`server.js:~370`, no persistence writes). Boot log line `server.js:394` `oidc: flow state in-memory (single-process)`. `docs/DEPLOY.md:320-321` documents the multi-instance limitation. No new DDL/migration in phase commits (d7959d4d, 5383105a, da36cc6d, 49a529d0, 3eaf0112 — all test/doc/probe-scoped; production edits limited to server.js clock seam + boot log per 132-01). |
| 4 | All three modes pass the mock-IdP e2e mode matrix — one test per mode, incl. S256-literal and aud byte assertions | ✓ VERIFIED | One row per mode at `test/oidc-sso.test.mjs:1262` (pkce), `:1266` (secret), `:1270` (cert), each driving `freshVerifierLogin` against the mock IdP (`test/helpers/oidc-idp.mjs` `authorizeQueries` capture `:141-143`). S256 literal pinned on the authorize query and asserted ABSENT from the token POST (ruling A2). Cert row byte-asserts `aud` decoded from client_assertion segment 2 (`:1280-1281` vs `ASSERTION_AUD`); pkce/secret rows byte-assert `redirect_uri`/`client_id` equality across authorize+token legs (ruling A3). |

**Score:** 4/4 truths verified (0 present-but-behavior-unverified — every behavior-dependent truth is exercised by a passing e2e row)

### Required Artifacts

| Artifact | Expected | Status | Details |
|----------|----------|--------|---------|
| `server.js` — oidcNow seam | Exactly 3 flow-site call sites + token-gated clock route | ✓ VERIFIED | `grep oidcNow server.js` → exactly 4 hits: definition `:371` + 3 use sites `:6887, :6889, :6913` (start entry, start prune, callback). `POST /api/internal/oidc-clock` at `:7530-7531` gated by `OIDC_TEST_CLOCK_TOKEN` env + `x-oidc-clock-token` header; default skew 0. Boot log `:394`. |
| `oidc.js` — pkcePair / exchangeCode | S256 pair generator; exchangeCode untouched (D-132-1) | ✓ VERIFIED | `pkcePair()` `oidc.js:253-258`; `code_challenge_method: 'S256'` `:440`. exchangeCode shows no phase-132 edits (last phase commits touch server.js/tests/docs only). |
| `test/helpers/oidc-idp.mjs` — authorize capture + rejectCodeReuse knob | Capture endpoint + knob-gated seenCodes Set | ✓ VERIFIED | `authorizeQueries: []` `:80`, populated on real GETs `:141-143`; `seenCodes: new Set()` `:87` + `rejectCodeReuse` gate `:199-211` (reuse → invalid_grant). Wired: imported by `test/oidc-sso.test.mjs`. |
| `test/oidc-sso.test.mjs` — matrix rows | TTL row, 3 fresh-verifier rows, replay row, IdP-400 row, restart row | ✓ VERIFIED | `:1091` TTL, `:1262/:1266/:1270` per-mode, `:1295` replay, `:1339` IdP-400, `:1374` restart. All green in the runs below. |
| `docs/DEPLOY.md` — single-process note | Multi-instance limitation documented | ✓ VERIFIED | `:320-321` "Single-process flow state (multi-instance limitation): the OIDC flow state is in-memory…" |

### Key Link Verification

| From | To | Via | Status | Details |
|------|----|----|--------|---------|
| start handler | pkcePair() | `server.js:6876` inside per-request start flow | ✓ WIRED | verifier/challenge generated fresh per attempt, stored in OIDC_FLOWS entry |
| OIDC_TEST_CLOCK_TOKEN env | /api/internal/oidc-clock route | env + `x-oidc-clock-token` header → `oidcClockSkew` | ✓ WIRED | `server.js:7530-7531`; TTL row exercises it end-to-end |
| authorize Location GET | idp.authorizeQueries | mock IdP capture of real authorize request | ✓ WIRED | `oidc-idp.mjs:141-143`; asserted `sha256(verifier) === code_challenge` |
| per-row tokenBodies snapshot | freshness inequality | snapshot discipline across two logins | ✓ WIRED | `assertFreshVerifierPerLogin` + replay row length pins |
| restart row | startServer({dataDir}) reboot | server.mjs dataDir reuse + callback on NEW srv.base | ✓ WIRED | true process stop/stop → reboot proven at `:1374` |

### Data-Flow Trace (Level 4)

| Artifact | Data Variable | Source | Produces Real Data | Status |
|----------|--------------|--------|--------------------|--------|
| flow entry | verifier/nonce/stateHash | generated at start (`crypto.randomBytes`, pkcePair) → OIDC_FLOWS Map → consumed at callback | Yes | ✓ FLOWING |
| TTL clock | oidcNow() | now() + test-gated skew, default 0 | Yes | ✓ FLOWING |

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
|----------|---------|--------|--------|
| Phase suite green | `node --test test/oidc-sso.test.mjs` | 57/57 pass, 0 fail | ✓ PASS |
| Phase + config suite | `node --test test/oidc-sso.test.mjs test/oidc-config.test.mjs` | 104/104 pass, 0 fail | ✓ PASS |
| Full suite | `npm test` | 2927 pass / 0 fail / 32 skipped (baseline 2926/0/32 — +1 test, no regressions) | ✓ PASS |

### Probe Execution

No phase-declared probes (`scripts/*/tests/probe-*.sh` absent; PLAN/SUMMARY mention none). SKIPPED — not applicable.

### Requirements Coverage

| Requirement | Source Plan(s) | Description | Status | Evidence |
|-------------|---------------|-------------|--------|----------|
| OIDC-08 | 132-02 | PKCE S256 in ALL three modes, fresh per attempt, stored with flow state, exchanged once | ✓ SATISFIED | Truths 1 + 4; delete-on-use at callback; RFC 9700 single-exchange proven by replay/IdP-400 rows |
| OIDC-11 | 132-01, 132-03 | All three modes pass mock-IdP e2e; consume-once; fresh verifier; restart mid-login graceful (in-memory, documented, no DDL) | ✓ SATISFIED | Truths 2 + 3; full matrix green; DEPLOY.md note; boot log |

No orphaned requirements — REQUIREMENTS.md maps only OIDC-08/OIDC-11 to Phase 132, both claimed.

### Anti-Patterns Found

| File | Line | Pattern | Severity | Impact |
|------|------|---------|----------|--------|
| (none) | — | — | — | No TBD/FIXME/XXX/PLACEHOLDER markers and no stub patterns in server.js, oidc.js, test/oidc-sso.test.mjs, test/helpers/oidc-idp.mjs, docs/DEPLOY.md |

### Known Deviations Accepted (documented in SUMMARYs, reviewed)

- 132-01: DEPLOY.md wording auto-fix to match the plan's unique phrase — cosmetically visible at `:320-321`; intent (documented limitation) intact. ACCEPTED.
- 132-02: Rule 3 locale catalogue fix (`err.badRequest`, 5 locales); Rule 1 module-load freeze of `idp.issuer`; TDD RED not separately committed. ACCEPTED — final state is what matters; all rows green.
- 132-03: dropped a wrong-cause assertion (Rule 1); one transient `--test-concurrency` flake that did not reproduce (clean re-run confirmed here). ACCEPTED.

### Human Verification Required

### 1. Real multi-instance deployment behavior (milestone-end UAT, owner-deferred)

**Test:** Deploy two instances behind a load balancer without sticky sessions; attempt a login that starts on instance A and calls back on instance B.
**Expected:** Clean `sso=error` redirect at the callback — the documented single-process limitation, not a crash, no oracle leak.
**Why human:** Requires a real multi-process deployment to observe; no in-process test can exercise it. Recorded in 132-VALIDATION.md's manual-only table.
**Disposition (2026-12-01, owner ruling): SATISFIED-BY-DOCUMENTATION + automated boundary coverage.** The owner elected not to run live replicas on the NAS deployment. Rationale: (1) the limitation is operator-documented (DEPLOY.md note preserved at :379-386; boot log announces `oidc: flow state in-memory (single-process)` — observed live during this UAT's boots); (2) the exact boundary behavior a second instance would hit — a callback whose flow key is unknown to the receiving process — is exercised by green automated rows (delete-on-use / replay / unknown-flow-key branches in test/oidc-sso.test.mjs): clean errorRedirect, no crash, no oracle. The multi-instance observation adds no information beyond these two facts. Owner disposition: closed.

### Gaps Summary

No gaps. All four roadmap Success Criteria are verified in the codebase with passing behavioral tests (every behavior-dependent invariant — consume-once, freshness, restart-clean — has a dedicated green e2e row exercising the real transition, not just symbol presence). The only outstanding item is the owner-deferred milestone-end UAT (multi-instance behavior), which is the documented limitation itself, not missing work.

---

_Verified: 2026-11-30 (commit 3eaf0112)_
_Verifier: the agent (gsd-verifier)_
