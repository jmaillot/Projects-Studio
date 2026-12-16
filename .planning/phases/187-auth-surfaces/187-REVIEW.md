---
phase: 187-auth-surfaces
reviewed: 2026-12-16T09:00:00Z
depth: deep
verdict: changes_requested
files_reviewed: 12
files_reviewed_list:
  - server.js
  - totp.js
  - test/login-throttle.test.mjs
  - test/bootstrap-stamp.test.mjs
  - test/recovery-hash.test.mjs
  - test/helpers/server.mjs
  - test/creation-gate.test.mjs
  - test/domain-admission-sso.test.mjs
  - test/error-codes.test.mjs
  - test/tfa-enrollment.test.mjs
  - test/tfa-login.test.mjs
  - test/tfa-recovery-regen.test.mjs
severity_counts:
  critical: 0
  major: 4
  minor: 5
  total: 9
findings:
  critical: 0
  major: 4
  minor: 5
  total: 9
status: issues_found
---

# Phase 187: Code Review — Auth Surfaces (MED-05, MED-06, LOW-04)

**Reviewed:** 2026-12-16
**Depth:** deep (cross-file, call-chain, throttle-interaction analysis)
**Files Reviewed:** 12 (server.js, totp.js + 10 test files)
**Verdict:** changes_requested

## Summary

All three fixes mechanically do what the locked decisions describe: MED-06's boot gate checks an `oidc_identities` row before promoting and every insert path into that table is behind a verified-email gate (A1 holds at server.js:8080-8128); LOW-04 writes per-code salted scrypt rows at all three rotation sites and burns race-safely by row id with `used_at is null` retained (server.js:9708-9711); MED-05 caps per-IP work before lookup and account-keyed work before `verifyPassword`. No new schema, no boot sweep, no plaintext/MASTER_KEY regression.

However the MED-05 throttle redesign introduces **four major issues** that cut against its own stated goals and D-02's no-enumeration discipline:

1. The stage-2 account budget creates an **email-existence oracle** (429 vs 401 from a fresh IP after 10 probes) that the in-code comment explicitly (and incorrectly) claims does not exist.
2. The account budget is a **global lockout DoS**: any unauthenticated attacker can lock any known address (including the operator) from any IP with 10 requests, repeatable every window; pre-187 the key was `ip|email`, so the owner could still log in from another IP.
3. The shared stage-1 IP budget (10/15 min) is an **availability regression behind NAT/shared egress**: 10 failures by anyone on that IP block every account from that IP, even with correct credentials. Budget sizing was explicit agent discretion, so this is fixable without reopening D-01.
4. Clearing `login-ip|<ip>` on success lets any account holder **reset the shared IP failure budget** (9 failed probes + 1 valid login = unlimited scrypt work from one IP), reopening the unauthenticated-amplification class MED-05 was meant to close (it follows D-01's wording literally, so the decision itself needs a small amendment).

MED-06 and LOW-04 have only minor issues (message wording, implicit hex validation, synchronous multi-row scrypt cost).

## Findings

| ID | Severity | File:Line | Description | Suggested fix |
|----|----------|-----------|-------------|---------------|
| MAJ-01 | major | server.js:8712-8719 | **Email-existence oracle introduced by stage-2.** Ten failed attempts on an email from IP A return 401 for both known and unknown addresses. An 11th attempt from a *fresh* IP B passes stage 1; for a known account `tooMany('login-acct\|'+row.id)` increments past 10 and returns **429**, while for an unknown email the check is skipped (`row &&`), `DUMMY_HASH` verifies and returns **401**. Status code therefore reveals whether the address exists, contradicting the comment at :8712 ("behavior is identical whether the email exists") and D-02's no-enumeration discipline. The pre-187 `ip\|email` key did not have this oracle. | Give unknown emails an equivalent stage-2 key so both shapes flip to 429 at the same threshold, e.g. `const acctKey = row ? \`login-acct\|${row.id}\` : \`login-acct\|h:${crypto.createHash('sha256').update(email).digest('hex')}\`; if (tooMany(acctKey, 10, 15*60*1000)) return fail(res, 429, ...)`. The per-email-hash key stays bounded by the stage-1 IP cap, so DoS exposure is unchanged. Add a regression test: 10 fails on an unknown email, 11th from a fresh IP must be 429 (same as known). |
| MAJ-02 | major | server.js:8718 | **Unauthenticated global account-lockout DoS.** The stage-2 counter is keyed solely on `row.id` and checked *before* password verification, so 10 wrong passwords from any single IP lock that account for 15 minutes from **every** IP, including the legitimate owner presenting the correct password (429 at :8718, never reaching `verifyPassword`). Repeatable every window = indefinite lockout of any known address, including ADMIN_EMAIL. Pre-187 the key was `clientIp\|email`, so failures from one IP never blocked the owner on another IP. This is the classic account-lockout trade-off, but the phase's stated goal was reducing attacker-controlled DoS, and this introduces a cheaper one (10 requests, no account needed). | Reduce blast radius while keeping pre-scrypt rejection: e.g. exponential backoff / short non-extendable cooldown for the account key instead of a flat 15-min hard 429, or only enforce the account lockout on the failure path while keeping stage 1 as the scrypt cap. At minimum this trade-off should be recorded in D-01 rather than silently introduced, with a test pinning the intended lockout semantics. |
| MAJ-03 | major | server.js:8703 | **Shared-IP stage-1 budget locks out NAT/office egress.** `login-ip\|<ip>` (10/15 min) is shared by every account from that IP and checked before email validation/password check. Ten failed logins by anyone behind a corporate NAT, shared proxy, or public wifi (or a deliberate attacker on the same address) block **all** users at that IP with 429 for 15 minutes, including valid credentials. Previously the key was `ip\|email`, so other accounts on the same IP were unaffected. Budget sizing is explicitly agent discretion per 187-CONTEXT (not a D-01 violation). | Raise the stage-1 cap (e.g. 50-100 per 15 min) or use a token bucket sized for shared egress while keeping the account cap at 10; add a multi-account shared-IP regression test asserting a second account can still log in after another account exhausts its failures. |
| MAJ-04 | major | server.js:8738-8739, server.js:9747 | **Success clears the shared IP budget -> MED-05 scrypt cap bypassable.** Both success paths `attempts.delete('login-ip\|'+ip)`. Any holder of a valid credential can reset the shared per-IP failure budget with one successful login: loop 9 unknown-email failures + 1 valid login gives unlimited login POSTs (each a `scryptSync` against `DUMMY_HASH` or a real hash) from a single IP. That is exactly the per-IP scrypt amplification MED-05 set out to cap (it may require a registered account since ALLOW_SIGNUP defaults false, but any member qualifies). A legitimate login on a shared IP also silently wipes prior anonymous failures. Implementation follows D-01's wording ("successful login clears both"), so the decision needs a small amendment. | Do not delete `login-ip\|<ip>` on success; only delete `login-acct\|<user.id>` and let the IP entry expire with its window. (Alternative if D-01 must stay literal: count only failures in the stage-1 budget, e.g. decrement on success is not enough — a separate failed-only counter is required.) Add a regression test interleaving failures with a successful login and asserting the 11th failed attempt still 429s. |
| MIN-01 | minor | server.js:9708-9710, server.js:9306-9311, server.js:9424-9429, server.js:9558-9563, totp.js:109-112, totp.js:124-136 | **Synchronous per-row scrypt amplifies latency/blocking.** The recovery burn loops over up to 10 unused rows calling `verifyRecoveryCode` (`scryptSync` N=16384, r=8 ~40-60 ms each) synchronously inside `db.tx` — one wrong recovery-code attempt blocks the Node event loop ~0.4-0.6 s and holds the serialized SQLite transaction. The three rotation sites likewise perform 10 `scryptSync` hashes inside their transactions (~0.5 s stall per enable/regen). Previous cost was 1 fast sha256. Reachable by any 2FA user (3 attempts per challenge, up to the password budget of challenges). | Use async `crypto.scrypt` (promisified `crypto.scrypt`) in `hashRecoveryCode`/`verifyRecoveryCode` (or a small worker pool) so the event loop is not blocked; keep the conditional UPDATE race guard. Consider lighter recovery-code params (explicitly allowed by 187-CONTEXT: "scrypt parameters for recovery codes may differ from password params") since the per-attempt cost is multiplied by row count. |
| MIN-02 | minor | totp.js:141-144 | **Legacy digest validation is implicit.** `Buffer.from(s, 'hex')` silently ignores non-hex characters and truncates at the first invalid pair; the length-only guard accepts a string with a valid 64-hex prefix followed by trailing garbage, and only rejects foreign formats by buffer-length coincidence. The documented "malformed or foreign-format digests return false" contract (Pitfall 4) is therefore incidental rather than explicit. | Validate the shape before decoding: `if (!/^[0-9a-f]{64}$/i.test(s)) return false;` then decode and `timingSafeEqual`. |
| MIN-03 | minor | server.js:6195 | **Malformed policy/refusal log line.** `ADMIN_EMAIL matches an unverified (password-only account)` has an unbalanced parenthesis/broken grammar and drops the email address, while the sibling no-match warning at :6190 includes it. Operators acting on the D-114 fallback get inconsistent diagnostics. | `logWarn(\`  [bootstrap] no operator flagged: ADMIN_EMAIL (${email}) matches an unverified (password-only) account; set is_instance_admin=1 manually (D-114)\`)`; update the regex in test/creation-gate.test.mjs (:481) if the wording changes. |
| MIN-04 | minor | server.js:9747 | **Wrong IP key cleared on completed 2FA login when the IP changes between steps.** The clear loop computes `login-ip\|${clientIp(req)}` from the `/api/auth/tfa/login` request. If the password step ran from a different IP (mobile network switch) the password-step IP key is left counting until expiry; the code-step IP key (which may hold unrelated failures) is wiped instead. | Persist the password-step client IP (or the throttle key) on the `login_challenges` row and clear that key; or drop the IP clear from this path entirely if MAJ-04 is fixed by no longer clearing the shared IP key on success. |
| MIN-05 | minor | server.js:7429, server.js:8703, test/error-codes.test.mjs:484-511 | **XFF trust is leftmost-based; re-pinned test over-claims.** With `TRUST_PROXY=true`, `clientIp` takes the first `X-Forwarded-For` value. The bundled compose file defaults `TRUST_PROXY=true`; with any proxy that appends rather than overwrites XFF (e.g. nginx `$proxy_add_x_forwarded_for`), a client rotating the leftmost value fully evades the stage-1 IP budget for unknown emails. The updated test title/message says "rotated X-Forwarded-For cannot evade the throttle (MED-05/D-01)", but it only exercises the known-account stage-2 budget (11th attempt on ADMIN). DEPLOY.md:276-279 documents the overwrite-proxy precondition, but nothing enforces it. | Either derive the client IP from the rightmost/trusted-hop position of XFF (or a configured hop count), or reword the test to state it pins the account-budget behavior only and add an explicit test/doc pin for the overwrite-proxy precondition (an unknown-email XFF-rotation case is currently unprotected and untested). |

---

_Reviewed: 2026-12-16_
_Reviewer: gsd-code-reviewer (adversarial deep review)_
_Depth: deep_
