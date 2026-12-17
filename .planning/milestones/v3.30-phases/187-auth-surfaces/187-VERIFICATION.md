---
phase: 187-auth-surfaces
verified: 2026-12-16T09:30:00Z
status: passed
score: 13/13 must-haves verified
covered_files:
  - .planning/phases/187-auth-surfaces/187-01-PLAN.md
  - .planning/phases/187-auth-surfaces/187-01-SUMMARY.md
  - .planning/phases/187-auth-surfaces/187-02-PLAN.md
  - .planning/phases/187-auth-surfaces/187-02-SUMMARY.md
  - .planning/phases/187-auth-surfaces/187-03-PLAN.md
  - .planning/phases/187-auth-surfaces/187-03-SUMMARY.md
  - .planning/phases/187-auth-surfaces/187-04-PLAN.md
  - .planning/phases/187-auth-surfaces/187-04-SUMMARY.md
  - .planning/phases/187-auth-surfaces/187-CONTEXT.md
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
covered_digest: "v2:sha256:5c2c84bb7ad52ffcaef7d08c5d971f2036c87519608b204f9dd8c7b512754227"
behavior_unverified: 0
overrides_applied: 0
re_verification:
  previous_status: gaps_found
  previous_score: 11/13
  gaps_closed:
    - "MAJ-01 — unknown-email vs locked-known enumeration oracle (hashed stage-2 key `login-acct|h:<sha256(email)>`, unconditional)"
    - "MAJ-04 — success paths reset the shared per-IP budget (no `attempts.delete('login-ip|…')` remains; IP budget failure-consumed; MIN-04 resolved as side effect)"
    - "MAJ-02 — global account-lockout DoS (5-min non-extendable cooldown; trade-off recorded in D-01)"
    - "MAJ-03 — shared/NAT egress lockout (stage-1 cap 10 → 50/15min)"
  gaps_remaining: []
  regressions: []
---

# Phase 187: Auth Surfaces Verification Report

**Phase Goal:** Login throttling keys on the resolved account rather than the attacker-chosen email string, and scrypt work does not amplify the unauthenticated DoS surface (MED-05); the armed-boot operator stamp refuses an unverified ADMIN_EMAIL address — verification precedes promotion (MED-06); recovery codes are stored salted (per-code salt or modern KDF) instead of bare unsalted sha256 (LOW-04).
**Verified:** 2026-12-16T09:30:00Z
**Status:** passed
**Re-verification:** Yes — after gap closure (plan 187-04)

## Goal Achievement

### Observable Truths

| # | Truth | Status | Evidence |
| - | ----- | ------ | -------- |
| 1 | Two login attempts with DIFFERENT emails from the same IP consume one shared IP budget | ✓ VERIFIED | `server.js:8714` stage 1 `tooMany('login-ip|'+clientIp(req), 50, 15min)` before DB lookup; `test/login-throttle.test.mjs` flood + cross-email cases pass (9/9) |
| 2 | Unknown-email attempts consume the IP budget and run constant-work DUMMY_HASH with no enumeration timing difference | ✓ VERIFIED | MAJ-01 closed: stage 2 is now **unconditional** — `const acctKey = row ? 'login-acct|'+row.id : 'login-acct|h:'+sha256(email)` (`server.js:8739`) checked pre-`verifyPassword`; both shapes 429 at the same threshold with zero scrypt past trip. `grep "if (row && tooMany"` → 0 matches. Behavioral test `MAJ-01: an unknown email locks like a known one` passes. DUMMY_HASH retained at `:8741` (D-02) |
| 3 | A resolved account's budget is keyed on user.id and checked BEFORE verifyPassword — a locked account spends no scrypt | ✓ VERIFIED | `server.js:8739-8741` acctKey → `tooMany(acctKey, 10, 5*60*1000)` → `verifyPassword(... || DUMMY_HASH)`; test asserts 429 from fresh IP with correct password |
| 4 | Successful (non-2FA) login clears ONLY the account key — the IP budget is failure-consumed, never reset | ✓ VERIFIED | MAJ-04 closed (D-01 amended): `server.js:8763` deletes only `acctKey` (the same key that was checked); `grep -n "attempts.delete" server.js` shows no `login-ip|` delete anywhere; completed-2FA path `:9774` deletes `login-acct|` + `2fa-login|` only. Tests: `MAJ-04: a successful login does NOT reset the shared per-IP budget` + `successful non-2FA login clears ONLY the account key` pass. MIN-04 (wrong-IP clear) resolved as a side effect |
| 5 | ADMIN_EMAIL matching a password-only account (no oidc_identities row) is refused at boot — no stamp, logWarn names the reason | ✓ VERIFIED | `server.js:6192-6196` unchanged; `test/bootstrap-stamp.test.mjs` case 1 passes |
| 6 | ADMIN_EMAIL matching an account with an oidc_identities row is stamped | ✓ VERIFIED | `server.js:6197` unchanged; test case 2 passes |
| 7 | In both refusal branches boot continues to completion | ✓ VERIFIED | Unchanged; test case 3 passes |
| 8 | A previously stamped operator (count>0) still short-circuits the whole gate | ✓ VERIFIED | `server.js:6177` unchanged; test case 4 passes |
| 9 | Newly stored recovery codes carry `scrypt$N$r$p$salt$key` with a per-code 16-byte random salt | ✓ VERIFIED | `totp.js:109-113` + 3 rotation sites + unit test 1 pass (unchanged by 187-04) |
| 10 | A legacy unsalted sha256 row still verifies and is consumed at its next successful burn — no boot invalidation sweep | ✓ VERIFIED | `totp.js:141-144` unchanged; unit test 4 + tfa-login D-06 e2e pass |
| 11 | Burning the same code twice fails the second time — conditional UPDATE by row id with `used_at IS NULL` still detects the lost race via changes !== 1 | ✓ VERIFIED | `server.js:9708-9711` unchanged; D-72 reuse test passes |
| 12 | Two hashes of the same code use different salts and keys | ✓ VERIFIED | `totp.js:110` unchanged; unit test 2 passes |
| 13 | Unauthenticated login attempts no longer amplify DoS through scrypt work beyond the intended cost (phase SC2) | ✓ VERIFIED | All three residual amplification vectors closed by 187-04: (MAJ-04) no valid credential can reset the failure-consumed IP budget — interleave test passes; (MAJ-02) account lockout is a 5-min **non-extendable** cooldown — `tooMany()` pins `reset` at the row's first attempt and never extends it (`server.js:7711-7719`), so repeated failures cannot keep a victim locked indefinitely; behavioral test `MAJ-02: the account lock is a 5-minute non-extendable cooldown, distinct from the 15-min IP window` passes; (MAJ-03) stage-1 sized 50/15min for NAT/shared egress — co-tenant test passes |

**Score:** 13/13 truths verified (0 present, behavior-unverified)

### Required Artifacts

| Artifact | Expected | Status | Details |
| -------- | -------- | ------ | ------- |
| `server.js` | Two-stage throttle (oracle-free, failure-consumed IP budget, 5-min account cooldown), boot verification gate, salted rotation + id-based burn | ✓ VERIFIED | All sites present and wired (see truth table); truthful comments; no stubs/debt markers |
| `totp.js` | `hashRecoveryCode` / `verifyRecoveryCode`, legacy exports intact | ✓ VERIFIED | Unchanged by 187-04 |
| `test/login-throttle.test.mjs` | Regression suite incl. 4 gap tests (oracle, interleave, non-extension, co-tenant) | ✓ VERIFIED | 9/9 pass incl. D-68 challenge-branch discipline test |
| `test/bootstrap-stamp.test.mjs` | 4-case boot-refusal suite | ✓ VERIFIED | 4 tests pass |
| `test/recovery-hash.test.mjs` | 6-case unit suite | ✓ VERIFIED | 6 tests pass |

### Key Link Verification

| From | To | Via | Status | Details |
| ---- | -- | --- | ------ | ------- |
| `/api/auth/login` handler | `attempts` Map `login-ip|` key | `tooMany` pre-lookup, cap 50 | WIRED | `server.js:8714` |
| `/api/auth/login` handler | `attempts` Map `login-acct\|<user.id>` / `login-acct\|h:<sha256(email)>` | unconditional `tooMany` before `verifyPassword` | WIRED | `server.js:8739-8741` |
| `/api/auth/login` success | account key delete only | `attempts.delete(acctKey)` — same key checked | WIRED | `server.js:8763` |
| completed-2FA completion | `login-acct|` / `2fa-login|` keys | `attempts.delete` loop — **no** `login-ip|` entry | WIRED | `server.js:9774` |
| `tooMany()` clock | test seam | `throttleClockSkew` via token-gated internal route | WIRED | non-extendability confirmed: `reset` pinned at first attempt, never dragged forward (`server.js:7711-7719`) |
| `stampInstanceAdmin` | `oidc_identities` table | `select id from oidc_identities where user_id = ?` | WIRED | `server.js:6192` |
| 3 rotation sites | `recovery_codes.code_hash` | `hashRecoveryCode(normalizeRecoveryCode(code))` | WIRED | `server.js:9309, 9427, 9561` |
| `/api/auth/tfa/login` burn | `recovery_codes.used_at` | conditional UPDATE by id | WIRED | `server.js:9708-9711` |

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
| -------- | ------- | ------ | ------ |
| Throttle regression suite | `node --test test/login-throttle.test.mjs` | 9 tests, 9 pass, 0 fail (incl. 4 new gap tests + re-pinned flood/mixed/D-68) | ✓ PASS |
| Red-first commit ordering | `git log --oneline d3a01a2e..HEAD --stat` | 4 red test commits (`3be327b9`, `c265b65e`, `7f881188`, `4134550d`) each precede their fix commit (`b89dd1e1`, `fdae9072`, `9301393a`, `dbdd44e4`) | ✓ PASS |
| No row-guarded stage 2 | `grep "if (row && tooMany" server.js` | 0 matches | ✓ PASS |
| Hashed-email key present | `grep "login-acct|h:" server.js` | 2 matches (`:8723` comment, `:8739` key construction) | ✓ PASS |
| No login-ip deletes on success paths | `grep -n "attempts.delete" server.js` | only `:7716` (map-size GC), `:8763` (acctKey on success), `:9774` (`login-acct|` + `2fa-login|`) — zero `login-ip|` deletes | ✓ PASS |
| DUMMY_HASH intact (D-02) | `grep -n "DUMMY_HASH" server.js` | definition `:1361` + unknown-email verify `:8741` — constant-work path kept for under-budget unknown shape | ✓ PASS |
| D-68 challenge-branch discipline | suite test `2FA-challenge branch clears NEITHER counter` | passes | ✓ PASS |
| D-01 amended | grep D-01 in 187-CONTEXT.md | carries MAJ-04 clear-semantics sentence ("IP counter is failure-consumed only"), MAJ-02 trade-off line ("5-minute non-extendable cooldown… accepted availability trade-off"), plus MAJ-01 hashed-key and MAJ-03 sizing records | ✓ PASS |

### Probe Execution

No probe scripts declared for this phase — Step 7c SKIPPED (test-suite + grep gates above serve as the deterministic evidence).

### Requirements Coverage

| Requirement | Source Plan | Description | Status | Evidence |
| ----------- | ----------- | ----------- | ------ | -------- |
| MED-05 | 187-01, 187-04 | Login throttle keys on resolved account + scrypt DoS not amplified + no enumeration signal | ✓ SATISFIED | Truths 1-4 + 13 all verified; 9/9 throttle suite; all 4 review majors closed |
| MED-06 | 187-02 | Armed-boot stamp refuses unverified ADMIN_EMAIL | ✓ SATISFIED | `server.js:6177-6198` + 4/4 bootstrap-stamp tests (unchanged) |
| LOW-04 | 187-03 | Recovery codes stored salted, not bare sha256 | ✓ SATISFIED | `totp.js:109-145`, 3 rotation sites, burn test/legacy e2e (unchanged) |
| SEC-08 | 187-03 | Phase gate — full suite green | ✓ SATISFIED | SUMMARY reports `npm test` exit 0 (3777/3743/0/34) and `format:check` exit 0 at HEAD `dbdd44e4`; only the `docs(187-04)` commit (`a1f333f2`, planning files only) follows |

No orphaned requirement IDs: REQUIREMENTS.md maps MED-05, MED-06, LOW-04, SEC-08 to phase 187 and all are claimed by plans 01/02/03/04.

### Anti-Patterns Found

| File | Line | Pattern | Severity | Impact |
| ---- | ---- | ------- | -------- | ------ |
| server.js | 7711-7719 | `tooMany()` GC sweep only when map exceeds 5000 entries — stale rows persist below threshold | ℹ️ Info | Bounded memory; pre-existing design |
| totp.js | 109-136, server.js rotation/burn | MIN-01 synchronous per-row scrypt (up to 10× scryptSync in tx ~0.4-0.6s event-loop stall) | ⚠️ Warning (remaining minor) | Latency/DoS-adjacent; not an amplification of the unauthenticated surface |
| totp.js | 141-144 | MIN-02 implicit hex validation for legacy digest | ℹ️ Info (remaining minor) | Contract is incidental |
| server.js | 6195 | MIN-03 malformed refusal log message (unbalanced parenthesis) | ℹ️ Info (remaining minor) | Cosmetic diagnostics |
| server.js | 7429/8714 | MIN-05 leftmost XFF trust; rotated-XFF test only pins account-budget behavior | ⚠️ Warning (remaining minor) | Documented overwrite-proxy precondition not enforced |
| — | — | No `TBD`/`FIXME`/`XXX`/`TODO`/`HACK` markers in changed files | — | Clean |

Remaining minors MIN-01..MIN-05 were classified Info/Warning at initial verification, do not block the phase goal, and are not gaps.

### Human Verification Required

None — all checks are programmatic. The four behavior-dependent gap truths (oracle symmetry, budget non-reset, non-extension invariant, co-tenant availability) each have a passing named behavioral test in `test/login-throttle.test.mjs`, so no PRESENT_BEHAVIOR_UNVERIFIED items remain.

### Gaps Summary

Plan 187-04 closed all four open majors with red-first evidence (4 test/fix commit pairs, `3be327b9..dbdd44e4`), verified directly against the code, not the SUMMARY:

1. **MAJ-01** — stage 2 is now unconditional with a hashed-email key `login-acct|h:<sha256(email)>` for unknown addresses; both shapes 429 at the same threshold with no scrypt past trip. The row-guarded check and its false comment are gone; DUMMY_HASH constant work is retained for under-budget unknown attempts (D-02 intact).
2. **MAJ-04** — no `attempts.delete('login-ip|…')` exists anywhere; non-2FA success deletes only the checked account key and completed 2FA deletes `login-acct|` + `2fa-login|`. A valid credential can no longer reset the shared per-IP scrypt budget; MIN-04 resolved as a side effect. D-01 amended accordingly.
3. **MAJ-02** — stage-2 window is 5 min and non-extendable (`tooMany` pins `reset` at the row's first attempt, strictly tighter than trip-time pinning); trade-off recorded in D-01.
4. **MAJ-03** — stage-1 cap raised to 50/15min; a co-tenant logs in with correct credentials on the same IP after another account burns its 10-attempt budget.

All 9 throttle tests pass, the original 5 invariants held (shared IP budget across emails, pre-scrypt account rejection, D-68 one-budget discipline), and MED-06/LOW-04 surfaces are unchanged and clean. Phase goal achieved — **13/13, status passed.**

---

_Verified: 2026-12-16T09:30:00Z_
_Verifier: the agent (gsd-verifier)_
