---
phase: 187-auth-surfaces
plan: 04
subsystem: auth
tags: [login-throttle, rate-limiting, enumeration-oracle, dos-hardening, gap-closure, regression-suite]

# Dependency graph
requires:
  - phase: 187-auth-surfaces plan 01
    provides: two-stage login throttle (`login-ip|<ip>` + `login-acct|<user.id>`), red-first suite test/login-throttle.test.mjs, D-01 in 187-CONTEXT.md
provides:
  - Oracle-free stage 2: unconditional account-keyed lockout with a hashed-email key `login-acct|h:<sha256(email)>` for unknown addresses (MAJ-01)
  - Failure-consumed IP budget — no `attempts.delete('login-ip|…')` exists on any success path (MAJ-04, resolves MIN-04)
  - 5-min non-extendable stage-2 account cooldown (MAJ-02), trade-off recorded in D-01
  - Stage-1 IP budget 50/15min sized for NAT/shared egress (MAJ-03)
  - Test-gated throttle clock injection (`throttleSkewMs` on /api/internal/oidc-clock) for time-dependent throttle tests without sleeping
affects: [future throttle consumers, VERIFICATION re-run for MAJ-01..04]

# Actuals (#2632)
actuals:
  tokens: 19000     # chars/4 over the realized diff (230+/55- across 3 files)
  tasks: 4
  commits: 8        # MEASURED: git rev-list --count d3a01a2e..HEAD (4 red-first pairs)

# Tech tracking
tech-stack:
  added: []
  patterns: [hashed-email throttle key (h: prefix vs numeric ids), absolute-skew test clock via token-gated internal route, non-extendable in-memory cooldown (reset pinned at first attempt)]

key-files:
  created: []
  modified:
    - server.js
    - test/login-throttle.test.mjs
    - .planning/phases/187-auth-surfaces/187-CONTEXT.md

key-decisions:
  - "Stage-2 window moved to 5 min in Task 1 (constants-first) so Task 3 stayed test+comment-only — explicitly ordered by the plan"
  - "Non-extendability implemented via the existing attempts machinery: `reset` is pinned at the row's FIRST attempt and never dragged forward — strictly tighter than trip-time pinning, no new storage or wrapper"
  - "Throttle clock injection rides the existing D-132-10 token-gated internal route (optional clamped `throttleSkewMs` field); echo is conditional so the D-132-9 `{skewMs}` deep-equal pin in test/oidc-sso.test.mjs stays verbatim"
  - "MAJ-04 interleave/clear tests burn to the MAJ-03 cap (50/51st slot) after Task 4; account-side trip points (10) unchanged — both budgets count the success request itself as a slot"
  - "D-01 amendment includes the plan-mandated MAJ-04 clear-semantics sentence and MAJ-02 trade-off line, plus one-sentence records of the MAJ-01 hashed key and MAJ-03 sizing so D-01 describes the shipped design"

requirements-completed: [MED-05]

coverage:
  - id: MAJ-01
    description: "Unknown email and locked known account behave identically at stage 2 — 10 failures on either shape make the 11th attempt from a fresh IP return 429 with no scrypt past trip (no email-existence oracle)"
    requirement: MED-05
    verification:
      - kind: integration
        ref: "test/login-throttle.test.mjs#MAJ-01: an unknown email locks like a known one — 10 failures trip a stage-2 429 from a fresh IP (no enumeration oracle)"
        status: pass
      - kind: other
        ref: "grep: `if (row && tooMany` gone from server.js; `login-acct|h:` at :8723/:8739; DUMMY_HASH still at the verify path :8741 (D-02 intact)"
        status: pass
    human_judgment: false
  - id: MAJ-04
    description: "A successful login (non-2FA and completed-2FA) clears ONLY the account key (and the per-challenge 2fa-login key); the IP budget is failure-consumed only — failures interleaved with a valid login still reach the IP 429; MIN-04 (wrong-IP clear on completed 2FA) resolved as a side effect"
    requirement: MED-05
    verification:
      - kind: integration
        ref: "test/login-throttle.test.mjs#MAJ-04: a successful login does NOT reset the shared per-IP budget"
        status: pass
      - kind: integration
        ref: "test/login-throttle.test.mjs#successful non-2FA login clears ONLY the account key — the IP key stays failure-consumed"
        status: pass
      - kind: other
        ref: "grep: zero `attempts.delete(`login-ip` sites in server.js"
        status: pass
    human_judgment: false
  - id: MAJ-02
    description: "Stage-2 account lockout is a 5-minute non-extendable cooldown: after the lock trips, further failures cannot extend it, and correct credentials succeed at trip+5min while the 15-min IP window is still live; trade-off recorded in D-01"
    requirement: MED-05
    verification:
      - kind: integration
        ref: "test/login-throttle.test.mjs#MAJ-02: the account lock is a 5-minute non-extendable cooldown, distinct from the 15-min IP window"
        status: pass
      - kind: other
        ref: "187-CONTEXT.md D-01 carries the non-extendable-cooldown trade-off sentence"
        status: pass
    human_judgment: false
  - id: MAJ-03
    description: "Stage-1 IP budget raised to 50/15min — a second account logs in with correct credentials from the same IP after another account burns its 10-attempt budget; email cardinality still cannot mint fresh budgets (flood/mixed tests re-pinned at 50/51st)"
    requirement: MED-05
    verification:
      - kind: integration
        ref: "test/login-throttle.test.mjs#MAJ-03: a co-tenant logs in with correct credentials on the same IP after another account burns 10 failures"
        status: pass
      - kind: integration
        ref: "test/login-throttle.test.mjs#varied-email flood … (51st → 429) + cross-email mixed test re-pinned"
        status: pass
    human_judgment: false

# Metrics
duration: 42min
completed: 2026-12-16
status: complete
plan_head_before: d3a01a2e694f0e08e5ecb30f81eb4be83e5dd19f
plan_head_after: dbdd44e4
---

# Phase 187 Plan 04: Auth-Surface Gap Closure (MAJ-01..04) Summary

**Oracle-free two-stage login throttle: unknown emails lock via a hashed stage-2 key like known accounts (MAJ-01), no valid credential can reset the failure-consumed per-IP budget (MAJ-04/MIN-04), the account lockout is a 5-min non-extendable cooldown with the trade-off in D-01 (MAJ-02), and stage 1 is sized 50/15min so NAT co-tenants keep availability (MAJ-03) — four red-first pairs, all four verification majors closed without touching D-02/D-68.**

## Performance

- **Duration:** 42 min
- **Completed:** 2026-12-16T07:57:00Z
- **Tasks:** 4
- **Commits:** 8 (4 red-first `test`/`fix` pairs)
- **Files modified:** 3 (server.js, test/login-throttle.test.mjs, 187-CONTEXT.md)

## Accomplishments
- **MAJ-01:** stage 2 is now unconditional — `login-acct|<user.id>` for known rows, `login-acct|h:<sha256(email)>` for unknown ones; both shapes 429 at the same threshold with zero scrypt past trip. The false "behavior is identical" row-guard comment replaced with a truthful one. DUMMY_HASH kept on the under-budget unknown path (D-02 grep-verified).
- **MAJ-04/MIN-04:** zero `attempts.delete('login-ip|…')` sites remain; non-2FA success and the completed-2FA clear loop wipe only the account key (plus the per-challenge `2fa-login` key). A valid credential cannot reset the shared per-IP scrypt budget; the wrong-IP clear on completed 2FA is impossible because no IP-key delete exists.
- **MAJ-02:** account lockout is 5-min and non-extendable (attempts machinery pins `reset` at the row's first attempt — never dragged forward); D-01 in 187-CONTEXT.md amended with the clear-semantics sentence, the trade-off line, and brief MAJ-01/MAJ-03 records.
- **MAJ-03:** stage-1 cap 10 → 50/15min with a NAT co-tenant rationale comment; flood/mixed/D-68/MAJ-04 tests re-pinned to the new cap, account-side trip points unchanged.
- **New harness capability:** token-gated `throttleSkewMs` clock injection on the existing `/api/internal/oidc-clock` route — time-dependent throttle tests without sleeping or fake timers.

## Task Commits

1. **Task 1 (MAJ-01):** `3be327b9` (test, red) + `b89dd1e1` (fix) — hashed-email stage-2 key, 5-min window constants-first
2. **Task 2 (MAJ-04):** `c265b65e` (test, red) + `fdae9072` (fix) — success clears account key only; interleave + clear-semantics re-pins
3. **Task 3 (MAJ-02):** `7f881188` (test, red) + `9301393a` (fix) — throttle-clock seam, non-extension test, D-01 amendment
4. **Task 4 (MAJ-03):** `4134550d` (test, red) + `dbdd44e4` (fix) — stage-1 cap 50, cap-pinned test re-pins

## Files Created/Modified
- `server.js` — unconditional stage-2 with hashed unknown-email key; success paths clear account key only; stage-1 cap 50; `throttleClockSkew` read in `tooMany()`; extended internal clock route (same token gate, ±24h clamp, conditional echo)
- `test/login-throttle.test.mjs` — 5 → 9 scenarios: +MAJ-01 oracle, +MAJ-04 interleave, +MAJ-02 non-extension (clock-driven), +MAJ-03 co-tenant; clear-semantics/flood/mixed/D-68 re-pinned; `boot()` gains extraEnv, `advanceThrottleClock()` helper
- `.planning/phases/187-auth-surfaces/187-CONTEXT.md` — D-01 amended (MAJ-04 sentence + MAJ-02 trade-off + MAJ-01/03 records)

## Decisions Made
- **5-min window landed in Task 1** (per the plan's own instruction) so Task 3's GREEN was the clock seam + comment, not constants.
- **Non-extendability via first-attempt pinning** rather than a `trippedAt` capture: the existing `tooMany()` never extends `reset`, which pins expiry at the row's first attempt — strictly earlier (tighter) than trip-time pinning; documented in the stage-2 comment and D-01 line kept verbatim as the plan dictated.
- **Conditional response echo** on the clock route: the D-132-9 test deep-equals `{ skewMs }`, so `throttleSkewMs` is echoed only when the caller sent it — no re-pinning of the 132 pin.
- **Budget counting includes success requests**: the interleave/clear tests treat the valid login itself as consuming an IP slot (n increments on every request; clearing is what was removed).

## Deviations from Plan

### Auto-fixed Issues

**1. [Test-authoring] Off-by-one and absolute-skew fixes during red bring-up**
- **Found during:** Tasks 2/3 (first runs)
- **Issue:** (a) MAJ-04 test initially counted 9 burns + success as n=9, missing that the success request itself consumes a slot (a duplicated assert line also slipped into the edit); (b) `advanceThrottleClock` skews are ABSOLUTE — the second advance (1.5min) moved the clock backward to t0+1.5min, keeping the lock
- **Fix:** (a) counts recomputed (8 burns / success / after-1 = slot 10, after-2 = 11 → 429; clear-test ipB segment re-slotted); (b) second advance sends the cumulative 6min
- **Files modified:** test/login-throttle.test.mjs
- **Verification:** suite green; server behavior confirmed correct in isolation before each test fix
- **Committed in:** fdae9072, 9301393a

**2. [Rule 3 - Blocking] Clock-route response shape pinned by an existing test**
- **Found during:** Task 3 GREEN (oidc-sso D-132-9 failed: deep-equal `{ skewMs: 0 }` vs `{ skewMs, throttleSkewMs }`)
- **Fix:** echo `throttleSkewMs` only when the caller provided it — the 132 pin stays byte-identical
- **Files modified:** server.js
- **Verification:** oidc-sso 56/56, pass-token full file green
- **Committed in:** 9301393a

**3. [Known transient, resolved] tfa-multi-factor T11/T13 red between Tasks 2 and 4**
- **Found during:** Task 2 (intermediate suite run)
- **Issue:** the migration-boot process performs ~17 password logins; with the IP key no longer success-cleared and stage-1 still at 10, later logins 429'd
- **Fix:** none needed — Task 4's cap raise to 50 resolves it by design; full suite green at HEAD
- **Committed in:** dbdd44e4 (cap raise)

**4. [Task 3 RED caveat] Red evidence includes a missing seam**
- The Task 3 red run failed at the clock-advance step (route 400 on `throttleSkewMs`) before reaching the behavioral assert — the behavioral half (15-min window) was also red at HEAD but not reached in the same run. Red SHA: 7f881188.

---

**Total deviations:** 4 (2 test-authoring, 1 blocking re-pin avoided via conditional echo, 1 transient + 1 caveat documented)
**Impact on plan:** All within task scope; no architectural changes; no plan-mandated wording altered.

## Issues Encountered
- None beyond the deviations above. **Final gates:** `node --test test/login-throttle.test.mjs` 9/9 pass (5 original invariants + 4 gap tests); full `npm test` 3777 tests / 3743 pass / 0 fail / 34 skipped, exit 0; `npm run format:check` exit 0.

## Verification Checklist (plan §verification)
- [x] Throttle suite green incl. 4 new gap tests (oracle, interleave, non-extension, co-tenant)
- [x] `npm test` exit 0, `npm run format:check` exit 0
- [x] grep: no `if (row && tooMany(` in the login handler; `login-acct|h:` present (:8723/:8739); zero `attempts.delete(`login-ip` sites
- [x] 187-CONTEXT.md D-01 carries the MAJ-04 clear-semantics amendment and MAJ-02 trade-off line
- [x] DUMMY_HASH still at the unknown-email verify path (:8741, D-02 intact); 2FA-challenge branch still touches no throttle counter (D-68 test green)

## User Setup Required
None - no external service configuration required.

## Next Phase Readiness
- All four MAJ gaps closed at HEAD — 187-VERIFICATION.md can be re-run to confirm 13/13
- Throttle key vocabulary unchanged (`login-ip|`, `login-acct|h:`/`login-acct|`, `2fa-login|`, `2fa-verify|`) — no downstream consumer updates needed
- Test harness now supports throttle-clock injection; future time-dependent throttle tests should use `advanceThrottleClock` rather than sleeping

---
*Phase: 187-auth-surfaces*
*Completed: 2026-12-16*
