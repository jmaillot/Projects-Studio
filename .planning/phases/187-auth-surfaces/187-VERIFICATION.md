---
phase: 187-auth-surfaces
verified: 2026-12-16T07:15:03Z
status: gaps_found
score: 11/13 must-haves verified
covered_files:
  - .planning/phases/187-auth-surfaces/187-01-PLAN.md
  - .planning/phases/187-auth-surfaces/187-01-SUMMARY.md
  - .planning/phases/187-auth-surfaces/187-02-PLAN.md
  - .planning/phases/187-auth-surfaces/187-02-SUMMARY.md
  - .planning/phases/187-auth-surfaces/187-03-PLAN.md
  - .planning/phases/187-auth-surfaces/187-03-SUMMARY.md
  - server.js
  - test/bootstrap-stamp.test.mjs
  - test/creation-gate.test.mjs
  - test/domain-admission-sso.test.mjs
  - test/error-codes.test.mjs
  - test/helpers/server.mjs
  - test/login-throttle.test.mjs
  - test/recovery-hash.test.mjs
  - test/tfa-enrollment.test.mjs
  - test/tfa-login.test.mjs
  - test/tfa-recovery-regen.test.mjs
  - totp.js
covered_digest: "v2:sha256:a2112cd84d29b62fdfac64aa5498966591ecfd7cd1a6d99c65a7f51345f95389"
behavior_unverified: 0
overrides_applied: 0
gaps:
  - truth: "Unknown-email attempts still consume the IP budget and run constant-work DUMMY_HASH with no enumeration timing difference (plan 01 truth 2)"
    status: failed
    reason: "MAJ-01: stage 2 is row-guarded (`if (row && tooMany('login-acct|'+row.id, ...))`). After 10 failures lock a known account, an 11th probe from a fresh IP returns 429 fast (never runs scrypt) for a known email, while an unknown email skips stage 2, runs DUMMY_HASH and returns 401 — a status + timing email-existence oracle contradicting the must-have's 'no enumeration timing difference' clause, D-02's no-enumeration intent, and the in-code comment claiming 'behavior is identical whether the email exists' (server.js:8710-8712)."
    artifacts:
      - path: "server.js"
        issue: "Stage-2 check at :8718 is skipped for unknown emails; unknown vs locked-known differ in status (401 vs 429) and scrypt timing"
    missing:
      - "Give unknown emails an equivalent stage-2 key (e.g. login-acct|h:<sha256(email)>) so both shapes flip to 429 at the same threshold"
      - "Regression test: 10 fails on an unknown email, 11th from a fresh IP must be 429 (same as known)"
  - truth: "Unauthenticated login attempts no longer amplify DoS through scrypt work beyond the intended cost (phase SC2 / MED-05)"
    status: partial
    reason: "MAJ-04: both success paths delete `login-ip|<ip>` (server.js:8741, :9755). Any holder of a valid credential can reset the shared per-IP failure budget with one successful login (9 unknown-email failures + 1 valid login = unlimited login POSTs, each a scrypt evaluation) — the per-IP scrypt cap MED-05 set out to impose is bypassable beyond the intended cost. Implementation follows D-01's literal wording ('successful login clears both'), so resolving this needs a small D-01 amendment."
    artifacts:
      - path: "server.js"
        issue: "`:8741` (non-2FA success) and `:9755` (completed 2FA) clear `login-ip|` allowing the shared IP budget to be reset by a valid login"
    missing:
      - "Do not delete `login-ip|<ip>` on success (only clear the account key), or keep a separate failed-only counter — amend D-01 accordingly"
      - "Regression test interleaving failures with a successful login asserting the 11th failed attempt still 429s"
  - truth: "Throttle redesign does not amplify the unauthenticated DoS surface (phase goal MED-05)"
    status: partial
    reason: "MAJ-02: stage-2 account budget is keyed solely on row.id and checked before verifyPassword, so 10 wrong passwords from any IP lock any known account (including the ADMIN_EMAIL operator) from every IP for 15 minutes, repeatable each window — a cheaper unauthenticated DoS than pre-187 (`ip|email` key left the owner reachable from another IP). This is the classic account-lockout trade-off but was introduced silently relative to D-01's record."
    artifacts:
      - path: "server.js"
        issue: "`:8718` — global pre-verification account lockout reachable unauthenticated with 10 requests"
    missing:
      - "Reduce blast radius while keeping pre-scrypt rejection (short non-extendable cooldown / exponential backoff, or failure-path-only account lockout)"
      - "Record the lockout trade-off in D-01 and add a test pinning intended lockout semantics"
  - truth: "Shared-IP stage-1 budget does not regress availability for NAT/shared egress (phase SC2 side-effect)"
    status: partial
    reason: "MAJ-03: `login-ip|<ip>` (10/15 min) is shared by every account from that IP and checked before lookup; 10 failures by anyone behind a shared/NAT/proxy egress block all users at that IP with 429 for 15 min, including valid credentials. Budget sizing was explicit agent discretion (CONTEXT), so fixable without reopening D-01."
    artifacts:
      - path: "server.js"
        issue: "`:8703` — shared-IP cap of 10/15 min locks out co-tenants on the same egress address"
    missing:
      - "Raise the stage-1 cap (e.g. 50-100/15min) or use a token bucket sized for shared egress while keeping the account cap at 10"
      - "Add a multi-account shared-IP regression test asserting a second account can still log in after another exhausts its failures"
---

# Phase 187: Auth Surfaces Verification Report

**Phase Goal:** Login throttling keys on the resolved account rather than the attacker-chosen email string, and scrypt work does not amplify the unauthenticated DoS surface (MED-05); the armed-boot operator stamp refuses an unverified ADMIN_EMAIL address — verification precedes promotion (MED-06); recovery codes are stored salted (per-code salt or modern KDF) instead of bare unsalted sha256 (LOW-04).
**Verified:** 2026-12-16T07:15:03Z
**Status:** gaps_found
**Re-verification:** No — initial verification

## Goal Achievement

### Observable Truths

| # | Truth | Status | Evidence |
| - | ----- | ------ | -------- |
| 1 | Two login attempts with DIFFERENT emails from the same IP consume one shared IP budget | ✓ VERIFIED | `server.js:8703` `tooMany('login-ip|'+clientIp(req), 10, 15min)` before DB lookup; `test/login-throttle.test.mjs` flood + cross-email cases pass (15/15 across the three named suites) |
| 2 | Unknown-email attempts consume the IP budget and run constant-work DUMMY_HASH with no enumeration timing difference | ✗ FAILED | DUMMY_HASH path retained (`server.js:8719`) and unknown attempts consume IP budget, but the row-guarded stage-2 (`:8718`) creates a 429-vs-401 + timing oracle against a locked known account from a fresh IP (MAJ-01); contradicts the "no enumeration timing difference" clause and the in-code claim at `:8710-8712` |
| 3 | A resolved account's budget is keyed on user.id and checked BEFORE verifyPassword — a locked account spends no scrypt | ✓ VERIFIED | `server.js:8718` stage 2 (`login-acct|row.id`) precedes `verifyPassword` at `:8719`; test asserts 429 from fresh IP and case-variant email with correct password |
| 4 | Successful (non-2FA) login clears both the IP key and the account key | ✓ VERIFIED | `server.js:8741-8742` (`attempts.delete` both keys); test asserts post-success attempts are 401. (Design concern MAJ-04 recorded as a gap — see SC2 / gap on IP-key clear) |
| 5 | ADMIN_EMAIL matching a password-only account (no oidc_identities row) is refused at boot — no stamp, logWarn names the reason | ✓ VERIFIED | `server.js:6192-6196` resolves row then checks `oidc_identities`, refuses without UPDATE; `test/bootstrap-stamp.test.mjs` case 1 passes |
| 6 | ADMIN_EMAIL matching an account with an oidc_identities row is stamped | ✓ VERIFIED | `server.js:6197` `update users set is_instance_admin = 1 where id = ?` by row id; test case 2 passes |
| 7 | In both refusal branches boot continues to completion | ✓ VERIFIED | Both refusals `return` from `stampInstanceAdmin` without throwing (`server.js:6190, :6195`); test case 3 asserts server still responds |
| 8 | A previously stamped operator (count>0) still short-circuits the whole gate | ✓ VERIFIED | `server.js:6177` count-guard unchanged; test case 4 passes |
| 9 | Newly stored recovery codes carry `scrypt$N$r$p$salt$key` with a per-code 16-byte random salt | ✓ VERIFIED | `totp.js:109-113` `randomBytes(16)` + `scryptSync`; all 3 rotation sites use `hashRecoveryCode` (`server.js:9309, 9427, 9561`); `recoveryHash` import gone from server.js; unit test 1 passes |
| 10 | A legacy unsalted sha256 row still verifies and is consumed at its next successful burn — no boot invalidation sweep | ✓ VERIFIED | `totp.js:141-144` legacy branch with length guard + `timingSafeEqual`; no boot sweep (grep shows `recovery_codes` only at rotation deletes + burn); unit test 4 + `tfa-login` D-06 e2e pass |
| 11 | Burning the same code twice fails the second time — conditional UPDATE by row id with `used_at IS NULL` still detects the lost race via changes !== 1 | ✓ VERIFIED | `server.js:9708-9711` select unused → JS verify → `update ... where id = ? and used_at is null`, `changes !== 1` → `'code'`; D-72 reuse test in `tfa-login` passes |
| 12 | Two hashes of the same code use different salts and keys | ✓ VERIFIED | `totp.js:110` fresh `randomBytes(16)` per call; unit test 2 passes |
| 13 | Unauthenticated login attempts no longer amplify DoS through scrypt work beyond the intended cost (phase SC2) | ✗ FAILED | Core per-IP pre-scrypt cap verified (#1/#3), but MAJ-04 lets any valid credential reset `login-ip|` on success, bypassing the cap (unlimited scrypt POSTs); MAJ-02 adds a global account-lockout unauth DoS and MAJ-03 locks out shared/NAT egress |

**Score:** 11/13 truths verified (2 failed/partial: plan-01 truth 2 = MAJ-01 oracle, roadmap SC2 = MAJ-02/03/04 open findings)

### Required Artifacts

| Artifact | Expected | Status | Details |
| -------- | -------- | ------ | ------- |
| `server.js` | Two-stage throttle, boot verification gate, salted rotation + id-based burn | ✓ VERIFIED | All three sites present and wired (see truth table); no stubs/debt markers |
| `totp.js` | `hashRecoveryCode` / `verifyRecoveryCode`, legacy exports intact | ✓ VERIFIED | 166 lines, imports node:crypto only, no MASTER_KEY/decrypt path |
| `test/login-throttle.test.mjs` | 5-scenario regression suite | ✓ VERIFIED | 5 tests pass |
| `test/bootstrap-stamp.test.mjs` | 4-case boot-refusal suite | ✓ VERIFIED | 4 tests pass |
| `test/recovery-hash.test.mjs` | 6-case unit suite | ✓ VERIFIED | 6 tests pass |

### Key Link Verification

| From | To | Via | Status | Details |
| ---- | -- | --- | ------ | ------- |
| `/api/auth/login` handler | `attempts` Map `login-ip|` key | `tooMany` pre-lookup | WIRED | `server.js:8703` |
| `/api/auth/login` handler | `attempts` Map `login-acct|<user.id>` | `tooMany` before `verifyPassword` | WIRED | `server.js:8718-8719` |
| `stampInstanceAdmin` | `oidc_identities` table | `select id from oidc_identities where user_id = ?` | WIRED | `server.js:6192` |
| 3 rotation sites | `recovery_codes.code_hash` | `hashRecoveryCode(normalizeRecoveryCode(code))` | WIRED | `server.js:9309, 9427, 9561` |
| `/api/auth/tfa/login` burn | `recovery_codes.used_at` | `verifyRecoveryCode` + conditional UPDATE by id | WIRED | `server.js:9708-9711` |
| completed-2FA completion | `login-ip|` / `login-acct|` keys | `attempts.delete` loop | WIRED | `server.js:9755` (see MAJ-04; wrong-IP key MIN-04) |

### Data-Flow Trace (Level 4)

| Artifact | Data Variable | Source | Produces Real Data | Status |
| -------- | ------------- | ------ | ------------------ | ------ |
| login throttle | `attempts` Map entries | real HTTP login requests | Yes | ✓ FLOWING |
| stamp gate | `row`, `verified` | `users` / `oidc_identities` queries | Yes | ✓ FLOWING |
| recovery rotation | `code_hash` | `hashRecoveryCode` (per-code salt) | Yes | ✓ FLOWING |
| recovery burn | `match`, `burn` | `recovery_codes` query + conditional UPDATE | Yes | ✓ FLOWING |

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
| -------- | ------- | ------ | ------ |
| Named regression suites | `node --test test/login-throttle.test.mjs test/bootstrap-stamp.test.mjs test/recovery-hash.test.mjs` | 15 tests, 15 pass, 0 fail | ✓ PASS |
| Red-first commit ordering | `git log --oneline` / `git show --stat` | red test commits (`9724a4f2`, `d7cb5dd2`, `6c7ed62a`) precede fix commits (`0f54a584`, `30135c86`, `3803a050`) | ✓ PASS |
| No code commits since gate | `git log --oneline d8e99b98..HEAD --stat` | Only `docs(187-03)` and `docs(187) review` commits (`.planning/` only) | ✓ PASS |
| Old composite `ip|email` key removed | grep | 0 matches; `login-ip|` / `login-acct|` present | ✓ PASS |
| DUMMY_HASH retained | grep `DUMMY_HASH` server.js | definition `:1357` + unknown-email verify `:8719` | ✓ PASS |
| No `users.email_verified` column | grep users DDL + `email_verified` | absent | ✓ PASS |
| No boot recovery sweep | grep `recovery_codes` deletions | only pre-existing rotation deletes | ✓ PASS |

### Requirements Coverage

| Requirement | Source Plan | Description | Status | Evidence |
| ----------- | ----------- | ----------- | ------ | -------- |
| MED-05 | 187-01 | Login throttle keys on resolved account + scrypt DoS not amplified | ⚠️ PARTIAL | Core mechanisms in place and tested, but MAJ-01/02/04 (and MAJ-03) are open against this surface — see gaps |
| MED-06 | 187-02 | Armed-boot stamp refuses unverified ADMIN_EMAIL | ✓ SATISFIED | `server.js:6177-6198` + 4/4 bootstrap-stamp tests |
| LOW-04 | 187-03 | Recovery codes stored salted, not bare sha256 | ✓ SATISFIED | `totp.js:109-145`, 3 rotation sites, burn test/legacy e2e |
| SEC-08 | 187-03 | Phase gate — full suite green | ✓ SATISFIED | SUMMARY reports `npm test` exit 0 (3773/3739/0/34) and `format:check` exit 0; no code commits since (confirmed) |

No orphaned requirement IDs: REQUIREMENTS.md maps MED-05, MED-06, LOW-04, SEC-08 to phase 187 and all are claimed by plans 01/02/03.

### Anti-Patterns Found

| File | Line | Pattern | Severity | Impact |
| ---- | ---- | ------- | -------- | ------ |
| server.js | 8703, 8718, 8741/9755 | Throttle design gaps MAJ-01..04 (see gaps) | 🛑 Blocker (for goal) | Open code-review majors on MED-05 |
| server.js | 6195 | MIN-03 malformed refusal log message (unbalanced parenthesis, email dropped) | ℹ️ Info | Cosmetic diagnostics |
| totp.js | 109-136, server.js rotation/burn | MIN-01 synchronous per-row scrypt (up to 10× scryptSync in tx ~0.4-0.6s event-loop stall) | ⚠️ Warning | Latency/DoS-adjacent |
| totp.js | 141-144 | MIN-02 implicit hex validation for legacy digest | ℹ️ Info | Contract is incidental |
| server.js | 9755 | MIN-04 wrong `login-ip|` cleared on completed 2FA when IP changes | ℹ️ Info | Related to MAJ-04 fix |
| server.js | 7429/8703 | MIN-05 leftmost XFF trust; rotated-XFF test only pins account-budget behavior | ⚠️ Warning | Documented overwrite-proxy precondition not enforced |
| — | — | No `TBD`/`FIXME`/`XXX`/`TODO`/`HACK` markers in changed files | — | Clean |

### Human Verification Required

None — all checks are programmatic. Open review findings are code/design gaps (structured above), not human-only checks.

### Gaps Summary

The three fixes implement every locked decision mechanically: two-stage throttle (stage 1 IP pre-lookup, stage 2 resolved `user.id` pre-`verifyPassword`), the `oidc_identities` boot gate with refusal + boot-continues, and format-tagged salted scrypt recovery codes with id-based race-safe burn and legacy tolerance. Requirement coverage is complete (MED-05, MED-06, LOW-04, SEC-08), red-first ordering is present in git history, and the three named suites pass 15/15 at HEAD (no code commits since the full-suite gate).

However, four major code-review findings on the MED-05 throttle remain open and cut against the phase goal and must-have "no enumeration timing difference" constraint:

1. **MAJ-01** — row-guarded stage 2 creates a 429-vs-401 + timing email-existence oracle (fails plan-01 truth 2 / D-02 no-enumeration intent; the code comment asserting identical behavior is false).
2. **MAJ-04** — success paths clear the shared `login-ip|` budget, so any valid credential can reset the per-IP scrypt cap and reopen amplification beyond the intended cost (needs D-01 amendment).
3. **MAJ-02** — global pre-verification account lockout: 10 unauthenticated requests lock any known address (including ADMIN_EMAIL) from every IP, repeatable each window — a cheaper unauthenticated DoS than pre-187.
4. **MAJ-03** — shared-IP stage-1 cap of 10/15min locks out NAT/shared egress for all accounts (budget sizing was discretion; fixable without reopening D-01).

These are actionable with focused follow-up plans; MED-06 and LOW-04 surfaces are clean (only minor items MIN-01..03/05).

---

_Verified: 2026-12-16T07:15:03Z_
_Verifier: the agent (gsd-verifier)_
