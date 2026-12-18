---
phase: 192-proxy-client-identity
plan: 02
subsystem: security
tags: [tfa, rate-limit, throttle, x-forwarded-for, trust-proxy, security]

# Dependency graph
requires:
  - phase: 192-01
    provides: hop-aware clientIp(req) — the address-keyed 2FA budgets this plan companions
provides:
  - per-account 2FA companion budgets: 2fa-verify-acct|user.id (shared by both enable routes) and 2fa-login-acct|challenge.user_id, each 5/15min, checked right after the existing per-IP-plus-email key
  - login success-clear contract: 2fa-login-acct cleared on successful second-step login; enable budgets stay failure-consumed
affects: [192-03 (docs), 196-campaign-close]

# Actuals (#2632)
actuals:
  tokens: 4300        # chars/4 over the realized diff (~17200 chars, 3 files, +166/-5)
  tasks: 2
  commits: 3          # measured: git rev-list --count 972d7b6c44b404efe7d9258861daad7dbf71f4e4..HEAD

# Tech tracking
tech-stack:
  added: []           # zero new dependencies
  patterns:
    - account-keyed companion throttle (phase-187 login-acct pattern extended to the 2FA enable/login routes)
    - raw-fetch regression harness with per-request x-forwarded-for/cookie headers across a challenge kill + re-issue sequence

key-files:
  created: []
  modified:
    - server.js
    - test/proxy-client-identity.test.mjs
    - test/tfa-enrollment.test.mjs

key-decisions:
  - "Both enable routes share one key (2fa-verify-acct|user.id) so exhausting the budget on either route bounds the other"
  - "2fa-verify-acct is never cleared on enable success (failure-consumed, matching the existing 2fa-verify key); only 2fa-login-acct clears on login success alongside login-acct"
  - "Keys are exact string templates on user.id / challenge.user_id — no email string or per-IP component in the companion keys"

requirements-completed: [NV5]

# Metrics
duration: 25 min
completed: 2026-12-18
status: complete
plan_head_before: 972d7b6c44b404efe7d9258861daad7dbf71f4e4
plan_head_after: 55af6a6c9c753a8aeeb2f280bed370707cf2599d
commits: 3
---

# Phase 192 Plan 02: 2FA Per-Account Companion Budgets Summary

**Per-account 2FA companion budgets (`2fa-verify-acct|user.id` on both enable routes, `2fa-login-acct|challenge.user_id` on second-step login, 5/15min) close the XFF-rotation code-guessing evasion that hop-aware `clientIp` alone cannot cover — red-first proven.**

## Performance

- **Duration:** 25 min
- **Completed:** 2026-12-18
- **Tasks:** 2
- **Files modified:** 3

## Red-First Evidence (NV5)

Recorded on the unfixed tree BEFORE the server fix commit (RED gate: `gsd_run check tdd-red-evidence` → **RED_EVIDENCE_OK**, record `/tmp/opencode/nv5-red-record.json`):

```
$ node --test --test-reporter=tap test/proxy-client-identity.test.mjs   # exit 1, 13 pass / 2 fail
not ok 14 - NV5: rotating X-Forwarded-For cannot evade the 2FA enable account budget
  AssertionError: the 6th enable attempt must hit the per-account companion budget
  expected: 429
  actual:   400
not ok 15 - NV5: rotating X-Forwarded-For cannot evade the 2FA login account budget
  error: the 6th submission must hit the shared per-account login budget
  400 !== 429
```

Attempt 6 was 400 (`codeRejected` for enable, `invalidTfaCode` for login) on the unfixed tree — the rotating single-value `X-Forwarded-For` minted a fresh `2fa-verify|10.10.0.n|email` / `2fa-login|10.11.0.n|email` key per request. Post-fix both 6th attempts are 429 `tooManyAttempts` and the suite is 15/15 green.

## Accomplishments

- **Enable routes (defense in depth):** `POST /api/auth/tfa/enable` and `POST /api/auth/tfa/factors/enable` each check `2fa-verify-acct|${user.id}` (5 per 15 min) immediately after the existing `2fa-verify|ip|email` check — one shared account budget across both routes. No success-clear on either enable route.
- **Second-step login:** `POST /api/auth/tfa/login` checks `2fa-login-acct|${challenge.user_id}` (5 per 15 min) after the existing `2fa-login|ip|email` check; the counter carries across killed challenges (D-66) so a fresh challenge does not reset it.
- **Success-clear contract:** the login success path now deletes `2fa-login-acct|${outcome.user.id}` alongside `login-acct|${outcome.user.id}` and `2fa-login|ip|email`; `login-ip` and the IP-keyed 2FA budgets stay failure-consumed.
- **Pins:** source-pin test asserting both enable-route keys, the login key, the success-clear entry, and that the enable-route slice contains no `attempts.delete`; `test/tfa-enrollment.test.mjs` comments updated (comment-only) to note the companion budget.
- **Red-first regressions:** two named tests in `test/proxy-client-identity.test.mjs` drive six attempts with rotating single-value XFF (`10.10.0.n` enable, `10.11.0.n` login across two challenges) and assert the exact 400/401/429 sequence; a raw-fetch helper sets per-request `x-forwarded-for` and `cookie` headers.

## Task Commits

1. **Task 1 (RED): red-first NV5 2FA XFF rotation regressions** - `2e461d7c` (test)
2. **Task 1 (GREEN): per-account companion budgets** - `36e6f88a` (fix)
3. **Task 2: source pin + enrollment comment refresh** - `55af6a6c` (test)

**Plan metadata:** committed separately after this SUMMARY.

## Files Created/Modified

- `server.js` — `2fa-verify-acct|${user.id}` check in both enable routes; `2fa-login-acct|${challenge.user_id}` check in login; `2fa-login-acct|${outcome.user.id}` added to the success-clear key array (comments name Phase 192 NV5)
- `test/proxy-client-identity.test.mjs` — +3 tests (enable XFF rotation, login XFF rotation, source pin) + `post`/`challengeCookieOf` helpers + `signup`/`totpAt` imports (15 tests total)
- `test/tfa-enrollment.test.mjs` — header and `makeUser` comment notes about the per-account `2fa-verify-acct` companion (comment only)

## Verification Results (final runs)

| Command | Result |
|---|---|
| `node --test test/proxy-client-identity.test.mjs test/tfa-login.test.mjs test/tfa-enrollment.test.mjs test/tfa-multi-factor.test.mjs test/tfa-state-fix.test.mjs test/login-throttle.test.mjs` | 68/68 pass, exit 0 |
| `npm run lint` | exit 0 |
| `npm run format:check` | exit 0 |

**Known pre-existing failure (out of scope, NOT introduced by this plan):** `test/release-identity.test.mjs` (three broken `CHANGELOG.md` links) — per plan instruction, full `npm test` is not this plan's gate.

## Decisions Made

- One shared `2fa-verify-acct` key across both enable routes (matching the plan's must_haves and RESEARCH Pattern 2).
- `2fa-verify-acct` deliberately NOT cleared on enable success — the enable budget stays failure-consumed, mirroring the existing `2fa-verify` contract and the plan prohibition.
- Companion keys key strictly on numeric `user.id` / `challenge.user_id` — no email string, no per-IP component (spoofing resistance).

## Deviations from Plan

None - plan executed exactly as written. (One prettier `--write` pass over the touched files before their commits to satisfy `npm run format:check` — formatting only, within the task verify gate.)

## Known Stubs

None.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

- NV5 second-factor half closed; both halves of NV5 (192-01 hop-aware identity + 192-02 companion budgets) are in place and pinned.
- Docs work (`.env.example`, `docs/DEPLOY.md`, wiki pages, `test/proxy-docs-pin.test.mjs`) is 192-03 per the phase scope.

---
*Phase: 192-proxy-client-identity*
*Completed: 2026-12-18*

## Self-Check: PASSED

- Modified files verified on disk: `server.js` (3 `2fa-verify-acct` occurrences: two enable checks + login... login key separate), `test/proxy-client-identity.test.mjs` (15 tests), `test/tfa-enrollment.test.mjs`.
- All 3 task commits verified in git log: `2e461d7c`, `36e6f88a`, `55af6a6c`.
- All task-level acceptance criteria re-run: 68/68 targeted tests, lint exit 0, format:check exit 0.
- Plan-level `<verification>` block executed and recorded above; known pre-existing `test/release-identity.test.mjs` failure documented (out of scope).
