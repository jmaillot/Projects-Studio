# Phase 187: Auth Surfaces - Research

**Researched:** 2026-12-15
**Domain:** Node.js hand-rolled server auth hardening — login throttling, boot-time operator stamping, recovery-code hashing
**Confidence:** HIGH (all claims verified by reading source this session)

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions
- **D-01:** Two-stage throttle. Stage 1 (pre-lookup): IP-keyed budget, covering unknown-email floods. Stage 2 (post-resolution): a second counter keyed on the resolved `user.id`. Both must pass; successful login clears both. Replaces the current single `clientIp|email` key (`server.js:8671`). Reversible — same in-memory `attempts` Map, key-shape change.
- **D-02:** Keep `DUMMY_HASH` constant-work for unknown emails (no email-enumeration timing leak); the DoS fix is throttle ordering + account keying, NOT cost removal. `verifyPassword` cost shape unchanged.
- **D-03:** "Verified ADMIN_EMAIL" = the matching account's email was verified via OIDC (`email_verified === true` id_token claim, SSO-03 strict-linking discipline). Password-only accounts are NEVER auto-stamped — the documented manual DB update (D-114) remains the path. No new `users.email_verified` column, no mailer verification flow.
- **D-04:** Unverifiable at boot (no match, or match is a password-only account) → refuse: no stamp, existing `logWarn` upgraded to name the reason (unverified / missing). Boot continues; manual `is_instance_admin=1` flagging stays the documented fallback.
- **D-05:** Per-code 16-byte salt + scrypt for recovery-code hashing — same scrypt family and `scrypt$N$r$p$salt$key` format parsing as passwords (`server.js:1325-1342`), each code its own salt. Hash-only (never encrypted), so D-09 "survive MASTER_KEY loss" holds.
- **D-06:** Legacy unsalted sha256 rows stay verifiable (format-tagged storage) and each code is re-salted to scrypt on next successful burn or at rotation. No boot invalidation sweep, no user disruption.

### the agent's Discretion
- Exact throttle key strings, budget sizes, and window values for the two-stage scheme (following existing `tooMany` style).
- Exact storage format tags for legacy vs salted recovery-code rows.
- Rejection/log message wording (follow existing `logWarn`/`fail` key style).
- scrypt parameters for recovery codes (may differ from password params; codes are burn-once).

### Deferred Ideas (OUT OF SCOPE)
- Password-account email-verification flow (token email + verify route + `users.email_verified` column) — future phase.
</user_constraints>

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|------------------|
| MED-05 | Login throttle keys on resolved account; scrypt work does not amplify unauthenticated DoS | Two-stage `tooMany` (§Pattern 1); IP budget checked before `db.get`/`verifyPassword` caps attacker-controlled email cardinality |
| MED-06 | Armed-boot operator stamp refuses unverified ADMIN_EMAIL | Verification gate inside `stampInstanceAdmin` using `oidc_identities` presence (§Pattern 2) |
| LOW-04 | Recovery codes stored salted (per-code salt / modern KDF) | Format-tagged scrypt in `totp.js` wrapping `normalizeRecoveryCode`; id-based conditional burn (§Pattern 3, §Pitfall 1) |
</phase_requirements>

## Summary

All three fixes are small, surgical changes to two files (`server.js`, `totp.js`) plus named regression tests. The existing infrastructure is unusually good: a self-describing `scrypt$N$r$p$salt$key` hash format with format-tagged legacy rejection (`verifyPassword`, server.js:1325-1342) is directly reusable for recovery codes per D-05; the in-memory `tooMany` throttle (server.js:7679) supports arbitrary key strings, so the two-stage scheme needs no new machinery; and `stampInstanceAdmin` (server.js:~6170) is a count-guarded no-op after first stamp, so the verification gate is a condition change inside one function.

The one non-obvious mechanical consequence of LOW-04: the current race-safe burn is a conditional `UPDATE ... WHERE code_hash = ? AND used_at IS NULL` (server.js:~9651-9657). With per-code salt you cannot compute the salted hash for the WHERE clause without first knowing which row's salt to use — the burn must become "fetch unused rows → verify in JS → conditional UPDATE by row `id`", which preserves race safety via `changes === 0` detection.

**Primary recommendation:** Three independent tasks, each with its own failing-first regression test; reuse `verifyPassword`'s format parser for recovery codes rather than writing a second parser.

## Architectural Responsibility Map

| Capability | Primary Tier | Secondary Tier | Rationale |
|------------|-------------|----------------|-----------|
| Login throttling (two-stage) | API/Backend (`server.js` handleApi) | — | In-memory per-process budget at request entry |
| Armed-boot operator gate | Backend boot (`server.js` bootstrap) | — | Boot-time DB read + env var, no HTTP surface |
| Recovery-code hashing/verify | Shared module (`totp.js`) | API (burn sites in `server.js`) | All rotation/burn sites import from `totp.js` — one change propagates |

## Standard Stack

No new packages. Zero-dependency project — everything is Node stdlib `crypto`.

| Facility | Where | Purpose |
|----------|-------|---------|
| `crypto.scryptSync` + format parser | `server.js:1325-1342` [VERIFIED: server.js:1325-1342 — quoted: `scrypt$16384$8$1$${salt.toString('base64')}$${key.toString('base64')}`; verify parses `[algo, n, r, p, salt, key]`, `algo !== 'scrypt' return false`, `maxmem: 128 * 1024 * 1024`] | D-05 recovery-code hashing reuses this exact family |
| `tooMany(key, max, windowMs)` | `server.js:7679-7686` [VERIFIED: server.js:7679 — quoted: `function tooMany(key, max = 10, windowMs = 15 * 60 * 1000)` with 5000-entry stale sweep] | Both throttle stages run through it |
| `DUMMY_HASH` | `server.js:1349` [VERIFIED: server.js:1349] | Kept per D-02 |
| `resolveEmailTrust` | `oidc.js:269-275` [VERIFIED: oidc.js:269 — quoted: `verifiedEmail: claims.email_verified === true,` / line 275: `const verifiedEmail = claims.email_verified === true \|\| (trustTenantEmail && isPinnedTenant && !guestShape);`] | The claim discipline D-03 builds on (not called at boot; see Pattern 2) |
| `recoveryHash` / `normalizeRecoveryCode` | `totp.js:96-99` [VERIFIED: totp.js:96-99 — quoted: `export const normalizeRecoveryCode = s => String(s).trim().toLowerCase().replace(/[\s-]/g, '');` and `export const recoveryHash = normalized => sha256hex(normalized);`] | The ONE normalization; salted scheme wraps hashing, not normalization |

## Architecture Patterns

### Pattern 1: Two-stage login throttle (MED-05)

Current shape [VERIFIED: server.js:8660-8696]:
- Throttle check `tooMany(\`${clientIp(req)}\|${email}\`)` at 8671 sits BEFORE `db.get` — good ordering already; the DoS hole is that an attacker varying `email` gets a fresh key per attempt, so per-IP scrypt work (`DUMMY_HASH` for unknowns, real `verifyPassword` for knowns) is unbounded.
- Success-clear `attempts.delete(...)` at 8694.
- 2FA challenge branch (8698+) deliberately does NOT touch `attempts` (D-68: one budget across password→code steps) — preserve this.

Proposed shape (keys/budgets are discretion):
```
Stage 1 (before readJson or right after validation): tooMany(`login|${clientIp(req)}`, IP_MAX, WINDOW)   // caps email-cardinality floods
Stage 2 (after db.get resolves row):                  tooMany(`login-acct|${row.id}`, ACCT_MAX, WINDOW)  // checked BEFORE verifyPassword so a locked account spends no scrypt
Success (non-2FA path): delete BOTH keys
2FA challenge path: clear neither (D-68)
```
Note: stage 2 keyed on `row.id` never exists for unknown emails — stage 1 + `DUMMY_HASH` covers them (D-02, no enumeration leak since behavior is identical whether the email exists when stage 2 passes).

### Pattern 2: Boot-time operator verification gate (MED-06)

Current shape [VERIFIED: server.js:6170-6179]:
```js
async function stampInstanceAdmin() {
  if ((await db.get('select count(*) as n from users where is_instance_admin = 1')).n > 0) return;
  const email = (process.env.ADMIN_EMAIL || 'admin@example.com').trim();
  const res = await db.run('update users set is_instance_admin = 1 where email = ? collate nocase', [email]);
  if (res.changes === 0) { logWarn(`  [bootstrap] no operator flagged: ...`); }
}
```
Called from `bootstrap()` after `ensureAdmin(opts)` [VERIFIED: server.js:6234]. The gate lands between the count-guard and the UPDATE: resolve the matching user row, check the OIDC-verified signal, stamp only if verified.

**The verified signal (discretion area, key design point):** D-03 says "verified via OIDC (email_verified === true claim)". No column stores the claim [VERIFIED: server.js users DDL ~610-635 — columns are `id, email, name, password_hash, member_id, created_at, last_login_at, locale, aad_oid, two_fa_enabled, two_fa_secret, two_fa_last_step, is_instance_admin`; no email_verified]. Two persisted signals exist, both WITHOUT schema change:

1. **`oidc_identities` row for the user** [VERIFIED: server.js DDL — `id, user_id, issuer, subject, created_at, last_login_at`]. Recommended. Every insert into `oidc_identities` happens only on verified paths: the link branch requires `canLink && verifiedEmail` and the JIT branch requires `verifiedEmail` [VERIFIED: server.js:~8052-8086 — quoted: `if (existing && !(canLink && verifiedEmail)) return errorRedirect();` and `else if (!verifiedEmail) { /* G-30-1: no verified email → no JIT account */ return errorRedirect(); }`]. So "has an oidc_identities row" ⟹ "email was claim-verified (or tenant-trusted) at link time". Caveat to document in a comment: already-linked accounts log in via identity-lookup immunity without rechecking the claim, so the signal is "verified at link time", which is the best persisted approximation and matches D-03's intent.
2. **`users.aad_oid`** — Entra-only (Phase 67 webhook concern); too narrow, not recommended as the gate.

Gate logic: row missing → refuse, `logWarn` names "no users row matches ADMIN_EMAIL"; row present but no `oidc_identities` match (password-only) → refuse, `logWarn` names "unverified (password-only account); set is_instance_admin=1 manually (D-114)". Boot continues either way (D-04). Keep `collate nocase`.

**Consequence worth flagging in the plan:** on a fresh install, `ensureAdmin` creates a password-only ADMIN_EMAIL account → `stampInstanceAdmin` will now refuse. That is the intended behavior (D-03/D-04); SC/regression test should assert both refusal branches and one stamp-success branch (user with oidc_identities row).

### Pattern 3: Salted recovery codes (LOW-04)

Write sites — all in `server.js`, all `recoveryHash(normalizeRecoveryCode(code))` [VERIFIED: server.js:9263, 9380, 9514 (rotations: enroll, regen, first-enable)]:
```js
await db.run('insert into recovery_codes (id, user_id, code_hash, used_at, created_at) values (?,?,?,null,?)', [uid(), user.id, recoveryHash(normalizeRecoveryCode(code0)), now()]);
```
Burn site — login second step [VERIFIED: server.js:~9651-9659 — quoted: `const burn = await db.run('update recovery_codes set used_at = ? where user_id = ? and code_hash = ? and used_at is null', [..., recoveryHash(normalizeRecoveryCode(code)), ...]);` followed by `recoveryRemaining = (await db.get('select count(*) ... where user_id = ? and used_at is null', [user.id])).c;`]

Implementation shape:
- In `totp.js`: new `hashRecoveryCode(normalized)` → `scrypt$N$r$p$<b64 salt>$<b64 key>` (per-code 16-byte random salt, D-05; scrypt params are discretion — burn-once codes may use lighter N than passwords) and `verifyRecoveryCode(normalized, stored)` → if `stored.startsWith('scrypt$')` reuse the `verifyPassword` parse path (timing-safe compare, `maxmem` guard); else legacy path — `sha256hex(normalized) === stored` via `crypto.timingSafeEqual` on the hex buffers (Pitfall 6).
- No DDL: `code_hash text not null` holds the tagged format [VERIFIED: server.js:645-650].
- All rotation inserts swap `recoveryHash(...)` → `hashRecoveryCode(...)` (3 sites). Exported names from `totp.js` mean every site inherits — keep `normalizeRecoveryCode` applied before both hash and verify (Pitfall in CONTEXT: one normalization).
- Burn becomes: `select id, code_hash from recovery_codes where user_id = ? and used_at is null` → loop `verifyRecoveryCode` → on match, `update recovery_codes set used_at = ? where id = ? and used_at is null`; `changes === 0` = lost race (Pitfall 1). D-06's re-salt-at-burn path is mechanically moot for burn-once codes (a verified row is consumed in the same UPDATE) — legacy verification happens at burn and the row is consumed; new rows are always salted. Document this in a comment so D-06 reads as satisfied by construction; if a non-consuming verify site existed it would matter, but none does (2fa-verify routes have no recovery lookup [VERIFIED: server.js:9285-9286, 9425, 9449 comments]).

### Anti-Patterns to Avoid
- **Re-hashing by UPDATE sweep at boot:** D-06 explicitly rejects boot invalidation/migration sweeps; the only new mechanism is verify-time legacy discrimination.
- **Fast hash + salt (sha256+salt) for recovery codes:** rejected in D-05 — 32-bit-entropy codes fall to billions of guesses/sec against fast hashes on stolen rows.
- **Clearing throttle counters in the 2FA-challenge branch:** breaks D-68 one-budget discipline.

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Salted-hash storage/verify | New format parser | `verifyPassword`'s `scrypt$N$r$p$salt$key` parse (server.js:1332-1345) | Self-describing, already format-tagged, has `maxmem` guard — write a thin wrapper, not a second parser |
| Throttle machinery | New counter store | Existing `tooMany` + `attempts` Map with stale sweep | Already sized/evicted; D-01 is a key-shape change only |
| Timing-safe comparison | `===` on digests | `crypto.timingSafeEqual` | Plain compare leaks byte-position match info |

## Common Pitfalls

### Pitfall 1: Race-safe burn breaks under per-code salt (the big one)
**What goes wrong:** The current `UPDATE ... WHERE code_hash = ?` works because the hash is deterministic. With per-code salt you cannot compute the stored hash from the input alone — the conditional-update-by-hash pattern silently never matches (or you're tempted to drop the race guard).
**How to avoid:** Fetch unused rows first, verify in JS, then conditional-update by row `id` with `used_at IS NULL` still in the WHERE; treat `changes === 0` as the lost race exactly as the old `changes === 0` was treated.
**Warning signs:** a test that burns the same code twice must still fail the second time.

### Pitfall 2: Stage-2 check placement
**What goes wrong:** Checking the account throttle after `verifyPassword` still spends scrypt on a locked account.
**How to avoid:** `tooMany('login-acct|' + row.id)` immediately after `db.get`, before `verifyPassword`.

### Pitfall 3: Forgetting both clears on success
**How to avoid:** On the non-2FA success path delete both the IP key and the account key; on the 2FA-challenge path delete neither (D-68). Add asserts for both in the regression test.

### Pitfall 4: Legacy digest comparison
**How to avoid:** Legacy rows are bare sha256 hex (64 chars); compare with `timingSafeEqual` on Buffers, not `===`. Guard length before comparing (`timingSafeEqual` throws on mismatched lengths).

### Pitfall 5: scrypt params on verify
**How to avoid:** Salted recovery rows carry their own N/r/p in the format tag — verify must honor the stored params (as `verifyPassword` does) and include the `maxmem` guard, so future param changes don't orphan rows.

### Pitfall 6: Normalization drift
**How to avoid:** `normalizeRecoveryCode` (lowercase, strip spaces/dashes) must wrap input at BOTH hash and verify time — verify the tagged format stores the hash of the normalized code.

### Pitfall 7: MED-06 operator stamp test isolation
**What goes wrong:** Tests of `bootstrap`/`stampInstanceAdmin` share env (`ADMIN_EMAIL`) and DB state; a stamped row from a prior test disables the count-guard for later tests.
**How to avoid:** Fresh in-memory DB per test (existing test pattern), explicit `is_instance_admin = 0` reset, set/unset `ADMIN_EMAIL` per case.

## Code Examples

### Format-tagged salted hash + legacy-tolerant verify
```js
// totp.js — same scrypt family as server.js hashPassword (D-05).
// 16384/8/1 discretionary for burn-once codes; tag format identical to passwords.
import crypto from 'node:crypto';
const sha256hex = s => crypto.createHash('sha256').update(s).digest('hex');

export const hashRecoveryCode = normalized => {
  const salt = crypto.randomBytes(16);
  const key = crypto.scryptSync(normalized, salt, 32, { N: 16384, r: 8, p: 1 });
  return `scrypt$16384$8$1$${salt.toString('base64')}$${key.toString('base64')}`;
};

export const verifyRecoveryCode = (normalized, stored) => {
  const s = String(stored);
  if (s.startsWith('scrypt$')) {
    try {
      const [, n, r, p, salt, key] = s.split('$');
      const want = Buffer.from(key, 'base64');
      const got = crypto.scryptSync(normalized, Buffer.from(salt, 'base64'), want.length,
        { N: Number(n), r: Number(r), p: Number(p), maxmem: 128 * 1024 * 1024 });
      return got.length === want.length && crypto.timingSafeEqual(got, want);
    } catch { return false; }
  }
  // legacy unsalted sha256 (D-06): verifiable until naturally consumed
  const want = Buffer.from(s, 'hex');
  const got = Buffer.from(sha256hex(normalized), 'hex');
  return want.length === got.length && crypto.timingSafeEqual(want, got);
};
```

### Race-safe salted burn (replaces update-by-hash)
```js
// server.js login second step — id-based conditional burn preserves race safety.
const rows = await dbAll('select id, code_hash from recovery_codes where user_id = ? and used_at is null', [user.id]);
let burn;
const match = rows.find(rw => verifyRecoveryCode(normalizeRecoveryCode(code), rw.code_hash));
if (match) {
  burn = await db.run('update recovery_codes set used_at = ? where id = ? and used_at is null', [now(), match.id]);
} else {
  burn = { changes: 0 };
}
```

## Validation Architecture

### Test Framework
| Property | Value |
|----------|-------|
| Framework | Node built-in test runner (`node --test`) [VERIFIED: package.json:21 — `"test": "node --test --test-concurrency=2 --test-timeout=120000 test/*.test.mjs"`] |
| Config file | none (flags inline in package.json) |
| Quick run command | `node --test test/login-throttle.test.mjs` |
| Full suite command | `npm test` (baseline: 3654 tests / 3620 pass / 34 skipped, exit 0) |

### Phase Requirements → Test Map
| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| MED-05a | Two different emails, same IP → IP budget exhausts | unit/integration | `node --test test/login-throttle.test.mjs` | ❌ Wave 0 (new) |
| MED-05b | Same email attempts bound to account key; success clears both; 2FA challenge clears neither | unit/integration | same | ❌ Wave 0 (new) |
| MED-06 | Boot refuses stamp: no match + password-only match; stamps OIDC-linked match | unit/integration | `node --test test/bootstrap-operator-stamp.test.mjs` | ❌ Wave 0 (new — check whether an existing bootstrap test file hosts it) |
| LOW-04 | Salted row verifies+burns; legacy sha256 row still verifies (D-06); double-burn fails | unit | `node --test test/tfa-login.test.mjs` + new recovery-hash unit test | ⚠️ `tfa-login.test.mjs`, `tfa-recovery-regen.test.mjs`, `tfa-enrollment.test.mjs` exist and must stay green |

**Constraint (milestone):** each SC's named test must FAIL pre-fix. Concretely: throttle test asserts exhaustion via varied emails (fails against single `ip|email` key); boot test asserts refusal on password-only admin (fails against unconditional stamp); recovery test asserts `scrypt$` prefix on stored rows (fails against bare sha256).

### Wave 0 Gaps
- [ ] `test/login-throttle.test.mjs` (MED-05)
- [ ] `test/bootstrap-operator-stamp.test.mjs` or section in existing bootstrap test (MED-06)
- [ ] `test/recovery-code-hash.test.mjs` unit file (LOW-04) + updates to `tfa-login.test.mjs` burn assertions

## Security Domain

### Applicable ASVS Categories
| ASVS Category | Applies | Standard Control |
|---------------|---------|-----------------|
| V2 Authentication | yes | scrypt KDF (existing), constant-work DUMMY_HASH, timingSafeEqual |
| V3 Session Management | no | untouched this phase |
| V4 Access Control | yes | operator stamp gate (MED-06) — fail-closed refusal |
| V5 Input Validation | yes | existing `emailOk`, `normalizeRecoveryCode` |
| V6 Cryptography | yes | stdlib crypto only, no hand-rolled primitives |

### Known Threat Patterns
| Pattern | STRIDE | Mitigation |
|---------|--------|------------|
| Unauthenticated CPU exhaustion via scrypt | DoS | Stage-1 IP budget checked before any scrypt work |
| Email enumeration via timing | Info disclosure | DUMMY_HASH kept (D-02) |
| Offline brute-force of 32-bit recovery codes on stolen rows | Info disclosure | Per-code salt + scrypt (D-05) |
| Log PII / code leakage | Info disclosure | Never log codes or full emails (V7/D-100 style) |

## Assumptions Log

| # | Claim | Section | Risk if Wrong |
|---|-------|---------|---------------|
| A1 | "oidc_identities row exists" is an acceptable persisted proxy for "email verified via OIDC" under D-03 (links only created on verified paths; claim not persisted anywhere) | Pattern 2 | MED-06 gate semantics differ from user intent → confirm in plan checkpoint |
| A2 | D-06's "re-salt on next successful burn" is satisfied by construction because the only legacy-row touchpoint is the consuming burn | Pattern 3 | Minor — if user wants literal re-salt of the row, it's a no-op write on a consumed row |
| A3 | Recovery-code scrypt params (N=16384, r=8, p=1, dkLen=32) in examples are discretion-plausible, not mandated | Code Examples | Perf only, no correctness risk |

## Environment Availability

Step 2.6: SKIPPED — no external dependencies; Node stdlib only, tests via `node --test` (already the project runner).

## Open Questions (RESOLVED)

1. **Stage-1 IP budget size** — RESOLVED: Plan 01 Task 2 fixes the account key budget at the existing per-attempt style and the IP key at 10 attempts / 15 min (budget size is planner discretion under D-01's key-shape decision; no locked value).
2. **Where the MED-06 test lives** — RESOLVED: Plan 02 Task 1 creates a new file `test/bootstrap-stamp.test.mjs`, matching the project's one-suite-per-surface test convention.

## Sources

### Primary (HIGH confidence)
- Direct reads this session: `server.js:1325-1349` (hashPassword/verifyPassword/DUMMY_HASH), `server.js:7679-7686` (tooMany), `server.js:8660-8696` (login handler), `server.js:6166-6234` (stampInstanceAdmin/bootstrap), `server.js:645-652` (recovery_codes DDL), `server.js:9242-9393` (rotation sites), `server.js:9620-9700` (burn), `server.js:610-635` + users DDL (no email_verified column), `server.js:8030-8090` (OIDC linking/JIT verification gates), `oidc.js:253-275` (resolveEmailTrust), `totp.js:13,96-99` (recoveryHash/normalizeRecoveryCode), `package.json:21` (test script)

## Metadata

**Confidence breakdown:**
- Standard stack / reuse: HIGH — every integration point read verbatim this session
- Architecture patterns: HIGH — code-shape proposals derive from existing in-file patterns
- Pitfalls: HIGH — Pitfall 1 verified against the actual burn SQL

**Research date:** 2026-12-15
**Valid until:** stable — code refs pinned to current HEAD
