---
phase: 132-flow-state-integrity-mock-idp-e2e
plan: 03
status: complete
subsystem: auth-oidc-testing
tags: [oidc, replay, consume-once, code-reuse, process-restart, e2e]
requires: [132-01 (flow-cookie/cookie-clear semantics), 132-02 (rejectCodeReuse knob + seenCodes + capture discipline)]
provides:
  - replayed-callback e2e row — generic sso=error + ZERO token-POST growth + flow cookie cleared (D-132-2/8, T-132-07)
  - IdP-side code-reuse row — rejectCodeReuse active → re-posted captured token body 400s invalid_grant (D-132-3, T-132-07 second layer)
  - true process-restart mid-login row — startServer({dataDir}) reboot → stale flow lands clean on sso=error, no crash, no orphan token POST (D-132-5, T-132-08)
affects: [phase-verification (phase matrix now complete)]
tech-stack:
  added: []
  patterns:
    - captured-wire-body replay (tokenBodies raw string re-posted, never re-serialized)
    - dataDir-shared reboot (server.mjs:48 precedent) for TRUE process death without new spawn machinery
key-files:
  created: []
  modified:
    - test/oidc-sso.test.mjs
key-decisions:
  - "IdP row's first 200 is the server-driven exchange (freshVerifierLogin), the second POST is the EXACT captured body bytes — same code+verifier pair, faithful replay"
  - "dropped a planned 'fresh code still exchanges' third assertion — the IdP compares code against tokenConfig.code, so a modified body 400s on code mismatch, which would have asserted the wrong cause"
  - "restart row adds a follow-up-health arm (config + fresh /start on process #2) beyond the plan's minimum, proving the rebooted process serves new flows"
requirements-completed: [OIDC-11]
metrics:
  duration: 24 min
  completed: 2026-11-30
actuals:
  tokens: 6700
  tasks: 2
  commits: 3
commits: 3
plan_head_before: da36cc6d177b47aa6f51354ad9907bd3be30b473
plan_head_after: d7959d4d24378687230c69e7081d33ea514de575
coverage:
  - deliverable: replayed-callback row — sso=error, zero token-POST growth, flow cookie cleared (D-132-2/8)
    verification:
      - kind: tests
        ref: test/oidc-sso.test.mjs#Phase 132 replay row
        status: pass
    human_judgment: false
  - deliverable: IdP-side code-reuse 400 on second use of same code+verifier pair (D-132-3)
    verification:
      - kind: tests
        ref: test/oidc-sso.test.mjs#Phase 132 IdP row (rejectCodeReuse)
        status: pass
    human_judgment: false
  - deliverable: true process-restart mid-login row — clean sso=error, no crash, no orphan token POST, server #2 healthy (D-132-5)
    verification:
      - kind: tests
        ref: test/oidc-sso.test.mjs#Phase 132 restart row
        status: pass
    human_judgment: false
  - deliverable: no-oracle funnel — both rows assert the single generic /login?sso=error surface (T-132-09)
    verification:
      - kind: tests
        ref: test/oidc-sso.test.mjs (location assertions in replay + restart rows)
        status: pass
    human_judgment: false
  - deliverable: full suite green at plan close (npm test)
    verification:
      - kind: command
        ref: "npm test → 2927 pass / 0 fail / 32 pre-existing skips (two consecutive clean runs)"
        status: pass
    human_judgment: false
---

# Phase 132 Plan 03: Consume-Once Replay + IdP Code-Reuse + True-Restart Rows Summary

Consume-once proven at BOTH enforcement layers — app-level (replayed callback lands on generic `sso=error` with zero token-POST growth and the flow cookie cleared) and IdP-level (rejectCodeReuse knob 400s a re-posted captured token body) — plus a TRUE process-restart mid-login row via the dataDir-reboot precedent. Phase 132 matrix complete.

## Accomplishments
- **Replay row (D-132-2/8):** full login → snapshot `idp.tokenBodies.length` → replay the EXACT callback URL with the same flow cookie → 302 `/login?sso=error`, token-POST count UNCHANGED (delete-on-use Map + stateless oidc.js, D-132-1), flow cookie cleared on the error exit (`Max-Age=0` Set-Cookie asserted), no session, exactly one sessions row.
- **IdP row (D-132-3):** Plan 02's knob exercised for real — fresh server login with `rejectCodeReuse: true` (the 200 first use), then re-POST of the exact captured `tokenBodies` wire string → 400 `{error: 'invalid_grant'}`. `seenCodes` reset per test per the Plan 02 discipline; knob + tokenConfig reset in finally.
- **Restart row (D-132-5):** NO simulated map-clear — `startServer({ dataDir })` on process #1, `/start` captures flow cookie + state, `srv.stop()` (TRUE process death), process #2 reboots on the same dataDir at a fresh port; old cookie + old code/state → clean `/login?sso=error` (state-hash compare fires before exchangeCode — Pitfall 5 — so the dead port never matters), no crash, no session rows, zero token-POST growth, stale cookie cleared, and a follow-up health arm (config 200 + fresh `/start` 302) proves process #2 serves new flows against the surviving mock IdP.
- **No-oracle (T-132-09):** both rows pin the single generic `sso=error` funnel — no cause leakage anywhere.

## Deviations from Plan

**1. [Rule 1 - Bug] Dropped the "fresh code still exchanges" assertion in the IdP row**
- **Found during:** Task 1 first run
- **Issue:** a planned third assertion re-posted the captured body with the code string replaced — but the mock IdP compares the code against `tokenConfig.code`, so the modified body 400s on CODE MISMATCH, not reuse; asserting 200 there would have been wrong-by-construction (and it failed 400 !== 200).
- **Fix:** removed the assertion — first-200 (server-driven) → second-400 (same bytes) already proves the reuse check specifically.
- **Files modified:** test/oidc-sso.test.mjs
- **Commit:** 5383105a
- **Verification:** node --test test/oidc-sso.test.mjs → 56/56 pass.

**2. [Process note] One transient full-suite assertion failure on the first npm test run**
- **Found during:** Task 2 verification (first `npm test`)
- **Issue:** the run's tail captured one `AssertionError (actual: 0, expected: 1)` whose test name was not in the captured output; the failure did NOT reproduce across two subsequent full `npm test` runs (2927 pass / 0 fail / 32 skipped, both clean).
- **Fix:** none required — consistent with the documented `--test-concurrency` timing-flake family (server.mjs withDb busy_timeout note, T-45 harness). Not caused by this plan's rows (all three new rows green in every run, including the failing one — the suite totals 2927 = 2924 baseline + 3 new rows).
- **Files modified:** none

**Total deviations:** 1 auto-fixed (Rule 1 wrong-cause assertion) + 1 process note (transient flake). **Impact:** none on plan scope — all must_haves delivered and verified.

## Verification Results
- `node --test test/oidc-sso.test.mjs` (tracer gate, post-fix) → 56/56 pass
- `node --test test/oidc-sso.test.mjs test/oidc-config.test.mjs` (Task 2 gate) → 104/104 pass
- `npm test` (plan verification, twice) → 2927 pass / 0 fail / 32 skipped (pre-existing pg-matrix skips) — 2924 baseline + 3 new rows

## Known Stubs

None.

## Threat Flags

None — T-132-07 (replay) mitigated at both layers and test-proven; T-132-08 (restart DoS/crash) mitigated by the true-restart row; T-132-09 (oracle leakage) mitigated by the generic-funnel assertions. No new surface beyond the plan's threat model — all three rows are test-only additions to the existing mock-IdP suite.

## Self-Check: PASSED
- test/oidc-sso.test.mjs modified — FOUND on disk (+133 lines)
- Commits 5383105a, d7959d4d — FOUND on HEAD (d7959d4d)
- Plan verification commands re-run at close — all green (npm test × 2 clean)
