---
phase: 187-auth-surfaces
plan: 01
subsystem: auth
tags: [login-throttle, rate-limiting, scrypt, dos-hardening, node-stdlib, regression-suite]

# Dependency graph
requires:
  - phase: (none — plan 01 is wave 1)
    provides: (nothing upstream)
provides:
  - Two-stage login throttle: `login-ip|<ip>` (10/15min) pre-lookup + `login-acct|<user.id>` (10/15min) pre-verifyPassword
  - Success-path key clearing for both stages (non-2FA login + completed 2FA login)
  - Red-first regression suite `test/login-throttle.test.mjs` (5 scenarios, real server, no mocks)
  - Re-pinned rotated-XFF throttle test in error-codes.test.mjs (MED-05 behavior)
affects: [187-02 (bootstrap stamp plan), 187-03 (recovery codes), future auth-throttle consumers]

# Actuals (#2632)
actuals:
  tokens: 3600      # chars/4 over the realized diff (242+/13- across 4 files)
  tasks: 2
  commits: 2        # MEASURED: git rev-list --count e0cdaa82..0f54a584

# Tech tracking
tech-stack:
  added: []         # zero-dep project — Node stdlib only
  patterns: [two-stage in-memory throttle via existing tooMany/attempts Map, TRUST_PROXY XFF IP pinning in tests]

key-files:
  created:
    - test/login-throttle.test.mjs
  modified:
    - server.js
    - test/tfa-login.test.mjs
    - test/error-codes.test.mjs

key-decisions:
  - "Stage-2 account budget set to 10 (plan sketched 5) to preserve the D-68/D-03 pinned one-budget-of-10 password-step contract exercised by test/tfa-login.test.mjs — budgets are explicit agent discretion per 187-CONTEXT.md; effective per-IP limit is unchanged (min(10,10)=10)"
  - "Stage-2 check guarded on row presence — unknown emails resolve no account key; stage 1 + DUMMY_HASH covers them (D-02, no enumeration signal)"
  - "Completed-2FA-login clear site (server.js ~9712) updated to wipe both new key stages — the plan's file list missed this third key consumer"

patterns-established:
  - "Login throttle key vocabulary: `login-ip|<ip>` pre-lookup, `login-acct|<user.id>` post-resolution — both cleared on completed login, neither touched by the 2FA-challenge branch (D-68)"
  - "Suites needing a full login-IP budget boot a dedicated server process (extends the existing signup-IP-budget split convention)"

requirements-completed: [MED-05]

coverage:
  - id: D1
    description: "Varied-email flood from one IP exhausts one shared IP budget (11th attempt → 429 tooManyAttempts) — email cardinality cannot mint fresh budgets"
    requirement: MED-05
    verification:
      - kind: integration
        ref: "test/login-throttle.test.mjs#varied-email flood from one IP exhausts the shared IP budget (MED-05a)"
        status: pass
    human_judgment: false
  - id: D2
    description: "Known and unknown emails drain the SAME IP budget (cross-email mixing → 11th attempt 429)"
    requirement: MED-05
    verification:
      - kind: integration
        ref: "test/login-throttle.test.mjs#known and unknown emails drain the SAME IP budget (MED-05a cross-email)"
        status: pass
    human_judgment: false
  - id: D3
    description: "Account budget keys on resolved user.id, checked before verifyPassword — exhausted account stays locked from a fresh IP and a case-variant email (no scrypt spent on a locked account)"
    requirement: MED-05
    verification:
      - kind: integration
        ref: "test/login-throttle.test.mjs#account budget keys on user.id, checked before verifyPassword (MED-05 invalid-email-key edge)"
        status: pass
    human_judgment: false
  - id: D4
    description: "Successful non-2FA login clears both the IP key and the account key; 2FA-challenge branch clears neither (D-68)"
    requirement: MED-05
    verification:
      - kind: integration
        ref: "test/login-throttle.test.mjs#successful non-2FA login clears BOTH the IP key and the account key"
        status: pass
      - kind: integration
        ref: "test/login-throttle.test.mjs#2FA-challenge branch clears NEITHER counter (D-68 one-budget discipline)"
        status: pass
    human_judgment: false
  - id: D5
    description: "DUMMY_HASH constant-work retained at the unknown-email verify path (D-02) — grep-verified verbatim at server.js:1349/8685"
    requirement: MED-05
    verification:
      - kind: other
        ref: "grep -n 'DUMMY_HASH' server.js (constant-work hash def + verifyPassword fallback at the login path)"
        status: pass
    human_judgment: false

# Metrics
duration: 29min
completed: 2026-12-15
status: complete
plan_head_before: e0cdaa8249afdfcf6faa6939e1568652df6d8507
plan_head_after: 0f54a5840da15e211876b15c1116e728b3db6ef4
---

# Phase 187 Plan 01: Two-Stage Login Throttle (MED-05) Summary

**Two-stage login throttle — IP-keyed budget (10/15min) checked before any DB lookup/scrypt work, account-keyed budget (10/15min) on the resolved user.id checked before verifyPassword — with a red-first regression suite proving 4 failures against the pre-fix single `ip|email` key**

## Performance

- **Duration:** 29 min
- **Started:** 2026-12-15T20:52:35Z
- **Completed:** 2026-12-15T21:21:50Z
- **Tasks:** 2
- **Files modified:** 4 (1 created, 3 modified)

## Accomplishments
- Stage 1 (`login-ip|<ip>`, 10/15min) fires before any DB lookup or scrypt work: varying the attacker-chosen email string no longer mints fresh budgets — one shared per-IP budget caps unauthenticated scrypt work (T-187-01 mitigation)
- Stage 2 (`login-acct|<user.id>`, 10/15min) fires immediately after the users-row resolution and BEFORE verifyPassword: a locked account spends no scrypt, and the lock follows the account regardless of IP or email-string variation
- Both keys cleared on completed logins (non-2FA path and the completed-2FA path); the 2FA-challenge branch still touches neither (D-68 preserved verbatim)
- `DUMMY_HASH` constant-work kept verbatim at the unknown-email path (D-02); stage-2 is row-guarded so unknown emails have no account key — no enumeration signal
- Red-first evidence: 4 of 5 suite scenarios fail against the pre-fix single-key throttle (flood, cross-email sharing, account-lock-from-fresh-IP, D-68 challenge-clear); success-clears scenario green pre-fix as the plan anticipated

## Task Commits

Each task was committed atomically:

1. **Task 1: Red-first throttle regression suite (tracer)** - `9724a4f2` (test) — 5-scenario suite against the unmodified server, 4 red / 1 green-as-expected
2. **Task 2: Implement two-stage throttle in the login handler** - `0f54a584` (fix) — server.js key-shape change + suite green (5/5) + full suite green

**Plan metadata:** (docs commit follows this summary)

## Files Created/Modified
- `test/login-throttle.test.mjs` (new) — 5 scenarios through the real server harness: varied-email flood, known+unknown shared IP budget, account-budget lockout from fresh IP/case-variant email, success-clears-both, D-68 challenge-clears-neither. TRUST_PROXY + X-Forwarded-For pins client IPs deterministically; fresh server process per scenario (in-memory throttle map isolation)
- `server.js` — login handler: stage-1 IP check replaces the `ip|email` key at the old :8671 site; stage-2 account check inserted between `db.get` and `verifyPassword`; both deletes on the non-2FA success path; completed-2FA-login clear (~:9712) now wipes both new stages plus the 2fa-login key; machinery comment updated
- `test/tfa-login.test.mjs` — D-03 budget-carry test moved to a third server process (C): under D-01 the login-IP budget is shared across ALL emails per process, and B's earlier tests had already consumed 3 attempts from the suite IP; the D-68/D-03 carry-over contract (5 wrong + 5 pending + 11th → 429) is unchanged and still exercised
- `test/error-codes.test.mjs` — rotated X-Forwarded-For test re-pinned: XFF rotation previously EVaded the throttle (fresh `ip|email` key per rotated IP); MED-05/D-01 closes exactly that hole, so the test now asserts the 11th attempt from a rotated IP → 429 tooManyAttempts (D-13 generic code/copy checks kept)

## Decisions Made
- **Account budget 10, not the plan-sketched 5.** The D-68/D-03 contract (pinned by test/tfa-login.test.mjs: "one logical login = one budget"; 5 wrong + 5 pending + 11th → 429) requires the per-account password-step allowance to stay 10. Budgets are explicit agent discretion per 187-CONTEXT.md. Security effect unchanged: from a single IP the effective limit is still 10; from distributed IPs an attacker now drains ONE account budget (10/window) instead of 10 × number-of-IPs — strictly tighter than pre-fix.
- **Stage-2 row guard (`row &&`).** Unknown emails resolve no row; keying on `row.id` would 500. RESEARCH Pattern 1 anticipates this: stage 1 + DUMMY_HASH covers unknowns; behavior is identical whether the email exists (no enumeration leak).
- **Completed-2FA clear updated.** The plan's read of the handler missed that /api/auth/tfa/login's completion path (~:9712) deletes the password-budget key — leaving the old key name there would have made the new keys immortal for 2FA logins (caught by tfa-multi-factor T11/T13 against pre-fix green).

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Stage-2 `row.id` threw on unknown emails → 500**
- **Found during:** Task 2 (first green run)
- **Issue:** `tooMany(\`login-acct|${row.id}\`)` unguarded — for unknown emails `row` is undefined, TypeError → 500 on every unknown-email login
- **Fix:** `if (row && tooMany(...))` with a comment citing RESEARCH Pattern 1 (no account key exists for unknown emails)
- **Files modified:** server.js
- **Verification:** throttle suite green; unknown-email paths return 401 not 500
- **Committed in:** 0f54a584

**2. [Rule 1 - Bug] Completed-2FA-login clear still deleted the legacy key — new keys never cleared for 2FA logins**
- **Found during:** Task 2 (full-suite gate: tfa-multi-factor T11/T13 failed; verified pre-fix green by replaying the file against `git show 9724a4f2:server.js`)
- **Issue:** server.js:9712 deleted `${ip}|${email}` — a key name the login handler no longer increments — so `login-ip|`/`login-acct|` accumulated across every completed 2FA login until 429 killed the next password step
- **Fix:** clear loop now deletes `login-ip|<ip>`, `login-acct|<outcome.user.id>`, and `2fa-login|<ip>|<email>`; comment updated to name both MED-05 stages
- **Files modified:** server.js
- **Verification:** tfa-multi-factor 17/17 green; full suite green
- **Committed in:** 0f54a584

**3. [Rule 3 - Blocking] Account budget 5 broke the pinned D-68/D-03 one-budget contract**
- **Found during:** Task 2 (tfa-login D-03 test failed with acct budget 5: the 6th submission — first pending success — 429'd)
- **Issue:** plan's stage-2 budget (5) is below the legacy per-account allowance (10) that test/tfa-login.test.mjs pins; milestone constraint requires the full suite green
- **Fix:** stage-2 budget set to 10 with an in-code comment documenting the D-68/D-03 rationale (discretion per CONTEXT.md)
- **Files modified:** server.js
- **Verification:** tfa-login 9/9 green untouched; D-03 test unchanged
- **Committed in:** 0f54a584

**4. [Rule 3 - Blocking] Two login-surface tests pinned pre-fix behavior**
- **Found during:** Task 2 (full-suite gate)
- **Issue:** (a) tfa-login D-03 assumed the per-email budget isolation that D-01 intentionally removes (suite-shared server had 3 attempts already spent on the same IP); (b) error-codes rotated-XFF test asserted XFF rotation EVADES the throttle — the exact vulnerability MED-05 closes
- **Fix:** (a) D-03 test now boots a dedicated third server process (extends the file's existing signup-budget process-split convention, commented at the test); (b) rotated-XFF test re-pinned to the MED-05 behavior (10 rotated-IP attempts → 401s, 11th from yet another IP → 429 tooManyAttempts), keeping the D-13 code/copy assertions
- **Files modified:** test/tfa-login.test.mjs, test/error-codes.test.mjs
- **Verification:** both files green standalone and in the full suite
- **Committed in:** 0f54a584

**5. [Test-only] Suite scenario accounting fixes during red→green bring-up**
- **Found during:** Task 2
- **Issue:** (a) unknown-email flood returned 500 pre-guard (deviation 1); (b) success-clears scenario's second segment exhausted the ADMIN account budget in an earlier segment, tripping stage-2 legitimately on a later success; (c) D-68 test counts rebalanced for budget 10 (9 wrong + 1 IP top-up + challenge lands exactly at the account budget's last slot)
- **Fix:** segment reorder + counts recomputed; server behavior was correct in (b) — the test scenario was wrong
- **Files modified:** test/login-throttle.test.mjs
- **Verification:** suite 5/5 green post-fix
- **Committed in:** 0f54a584 (final shape; red shape committed in 9724a4f2)

---

**Total deviations:** 5 (3 Rule 1 bugs, 2 Rule 3 blocking, incl. test-only scenario fixes)
**Impact on plan:** All fixes required for correctness or to honor locked existing contracts (D-68/D-03). MED-05 security goal fully achieved; no scope creep.

## Issues Encountered
- None beyond the deviations above. Full-suite gate: 3762 tests / 3728 pass / 0 fail / 34 skipped, exit 0 (baseline-comparable; +2 pass count from the re-pinned rotated-XFF assertions).

## User Setup Required
None - no external service configuration required.

## Next Phase Readiness
- Login throttle surface stable for plans 02/03 (disjoint surfaces: stampInstanceAdmin, totp.js recovery codes) — no shared keys or files beyond server.js, which now carries the D-01 key vocabulary
- Note for 187-02/187-03 executors: the throttle `attempts` Map key vocabulary is now `login-ip|`, `login-acct|`, `2fa-login|`, `2fa-verify|` — do not reintroduce composite `ip|email` login keys
- Milestone red-first discipline satisfied for MED-05: red evidence committed (9724a4f2) before the fix (0f54a584)

---
*Phase: 187-auth-surfaces*
*Completed: 2026-12-15*

## Self-Check: PASSED

All created files exist on disk; both task commits (9724a4f2, 0f54a584) present in git history; no unexpected deletions; no untracked leftovers. Full suite exit 0 at HEAD.
