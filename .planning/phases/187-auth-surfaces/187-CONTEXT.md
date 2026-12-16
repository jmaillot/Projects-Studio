# Phase 187: Auth Surfaces - Context

**Gathered:** 2026-12-15
**Status:** Ready for planning

<domain>
## Phase Boundary

Three independent auth hardening fixes (requirement SEC-08): (1) login throttling keys on the resolved account rather than the attacker-chosen email string, and unauthenticated login attempts do not amplify DoS through scrypt work beyond the intended cost (MED-05, `server.js:handleApi.login-throttle-key-email+scryptSync`); (2) the armed-boot operator stamp refuses an unverified ADMIN_EMAIL address — verification precedes promotion (MED-06, `server.js:stampInstanceAdmin/unverified-email-operator`); (3) recovery codes are stored salted (per-code salt) instead of bare 32-bit-entropy unsalted sha256 (LOW-04, `totp.js:recoveryCodes.32bit-unsalted-sha256`). Each fix ships with a named regression test that fails pre-fix (milestone constraint).

</domain>

<decisions>
## Implementation Decisions

### MED-05 — login throttle + scrypt cost

- **D-01:** Two-stage throttle. Stage 1 (pre-lookup): IP-keyed budget, covering unknown-email floods. Stage 2 (post-resolution): a second counter keyed on the resolved `user.id`. Both must pass; a successful login clears only the account counter — the IP counter is failure-consumed only, so a valid credential cannot reset the shared per-IP scrypt budget (MAJ-04, 187-04). Stage-2 lockout is a 5-minute non-extendable cooldown: 10 wrong passwords from any IP deny password login for that account for 5 min — accepted availability trade-off for pre-scrypt rejection. Stage 2 also keys unknown emails on a hashed address (`login-acct|h:<sha256(email)>`) so both shapes lock identically (MAJ-01, no enumeration oracle); stage 1 is sized 50/15min for shared/NAT egress (MAJ-03). Replaces the current single `clientIp|email` key (`server.js:8671`). — **Reversibility:** reversible — same in-memory `attempts` Map, key-shape change.
- **D-02:** Keep `DUMMY_HASH` constant-work for unknown emails (no email-enumeration timing leak); the DoS fix is throttle ordering + account keying, NOT cost removal. `verifyPassword` cost shape unchanged. Rejected alternatives: skip-scrypt-on-unknown (leaks enumeration), reduced-cost dummy (partial enumeration signal).

### MED-06 — armed-boot operator verification gate

- **D-03:** "Verified ADMIN_EMAIL" = the matching account's email was verified via OIDC (the `email_verified === true` id_token claim, SSO-03 strict-linking discipline). Password-only accounts are NEVER auto-stamped — the documented manual DB update (D-114) remains the path for them. No new `users.email_verified` column, no mailer verification flow (a password-account verification subsystem was explicitly rejected as its own future phase). — **Reversibility:** reversible — gate reads existing OIDC-verified signal at stamp time.
- **D-04:** Unverifiable at boot (no match, or match is a password-only account) → refuse: no stamp, existing `logWarn` upgraded to name the reason (unverified / missing). Boot continues; manual `is_instance_admin=1` flagging stays the documented fallback. Rejected: stamp-with-pending-state (would touch every operator gate consumer).

### LOW-04 — salted recovery-code storage

- **D-05:** Per-code 16-byte salt + scrypt for recovery-code hashing — same scrypt family and `scrypt$N$r$p$salt$key` format parsing as passwords (`server.js:1325-1342`), each code its own salt. Hash-only (never encrypted), so the D-09 contract "survive MASTER_KEY loss" holds. Rejected: sha256+salt (fast hash still permits billions of guesses/sec against 32-bit-entropy codes on stolen rows), HMAC-with-server-key (breaks D-09 or needs a new persisted secret, and fast verify keeps offline brute-force cheap). — **Reversibility:** costly — undo means re-hashing stored rows; but the format-tagged storage keeps legacy rows verifiable (see D-06).
- **D-06:** Legacy unsalted sha256 rows stay verifiable (format-tagged storage) and each code is re-salted to scrypt on next successful burn or at rotation. No boot invalidation sweep, no user disruption; unsalted rows exist only until naturally consumed. The verify-time re-salt path is the only new mechanism. Rejected: invalidate-all-on-upgrade (silently breaks saved codes), hybrid keep+expiry-sweep (sweep + cutoff bookkeeping not worth it).

### the agent's Discretion

- Exact throttle key strings, budget sizes, and window values for the two-stage scheme (research/planning picks, following existing `tooMany` style).
- Exact storage format tags for legacy vs salted recovery-code rows.
- Rejection/log message wording (follow existing `logWarn`/`fail` key style).
- scrypt parameters for recovery codes (may differ from password params; codes are burn-once).

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Requirements & roadmap

- `.planning/REQUIREMENTS.md` §SEC-08 — MED-05, MED-06, LOW-04 fingerprints and scope
- `.planning/ROADMAP.md` §Phase 187 — goal and SC1–SC5 success criteria

### Contracts honored by the code under change

- `totp.js` header contracts D-51 (code shape `xxxx-xxxx`, hashed whole, never encrypted) and D-09 (hash-only, survives MASTER_KEY loss) — D-05/D-06 must preserve both.
- `server.js` D-114 — manual `is_instance_admin` assignment is the documented fallback; MED-06 keeps it.
- SSO-03 strict verified-email linking (`resolveEmailTrust`, D-140-4/5) — the verified-email signal D-03 builds on.

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets

- `hashPassword` / `verifyPassword` (`server.js:1325-1342`) — self-describing `scrypt$N$r$p$salt$key` format with `maxmem` guard; recovery-code hashing reuses this family (D-05).
- `DUMMY_HASH` (`server.js:1349`) — constant-work hash for unknown emails; kept per D-02.
- `tooMany` in-memory throttle (`server.js:7679`) with stale-key sweep — both throttle stages run through it.
- `recoveryHash` / `normalizeRecoveryCode` (`totp.js:99-104`) — the ONE normalization used at every verify site (Pitfall 6); salted scheme wraps hashing, not normalization.

### Established Patterns

- In-memory throttle keyed per surface (`login`, `2fa-verify`, `unsub`, …) — D-01 adds an account-id surface, no new machinery.
- Boot-time cheap-guard discipline (`stampInstanceAdmin` counts flagged operator, no-ops when one exists) — D-04 only changes the match/verify condition inside that guard.
- Format-tagged hashing (`algo !== 'scrypt' return false`) — D-06's legacy/salted row discrimination follows the same tag style.

### Integration Points

- Login handler (`server.js:~8660-8700`): throttle stage 1 before body-lookup, account resolution `db.get('select * from users where email = ?')`, stage-2 key + success-clear on `row.id`.
- `stampInstanceAdmin` (`server.js:6166`) called from `bootstrap()` (`server.js:6234`) — verification gate lands inside the existing count-guard.
- Recovery-code verify/burn sites: Phase 17 login second step, 16-02 disable — `totp.js` imports these functions verbatim, so the salted scheme lives in `totp.js` and every site inherits.
- `recovery_codes` table (`server.js:645`) — storage format change; column layout likely unchanged (hash cell holds tagged format), no DDL expected.

</code_context>

<specifics>
## Specific Ideas

- Success-criteria discipline: each SC maps to a named regression test that fails pre-fix (throttle-key binding test, scrypt-cost/ordering test, boot-refusal test, salted-verify + legacy-migration test).

</specifics>

<deferred>
## Deferred Ideas

- Password-account email-verification flow (token email + verify route + `users.email_verified` column) — rejected for this phase as a new subsystem; belongs to a future phase if operator stamping should cover password-only admins.

</deferred>

---

*Phase: 187-auth-surfaces*
*Context gathered: 2026-12-15*
