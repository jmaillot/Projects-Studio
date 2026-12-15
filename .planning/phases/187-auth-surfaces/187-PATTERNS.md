# Phase 187: Auth Surfaces - Pattern Map

**Mapped:** 2026-12-15
**Files analyzed:** 6 (2 modified, 3-4 new tests)
**Analogs found:** 6 / 6

## File Classification

| New/Modified File | Role | Data Flow | Closest Analog | Match Quality |
|-------------------|------|-----------|----------------|---------------|
| `server.js` (login handler, ~8654-8712) | controller / auth handler | request-response | itself — `tooMany` throttle at `server.js:7679`, login handler at `server.js:8654` | exact (in-place modification) |
| `server.js` (`stampInstanceAdmin`, ~6166-6173) | boot-time service | batch (boot) | itself + OIDC linking gates at `server.js:~8052-8086` | exact (in-place modification) |
| `totp.js` (recovery hashing, ~93-99) | utility (crypto) | transform | `server.js:1325-1346` `hashPassword`/`verifyPassword` | exact (copy scrypt family) |
| `server.js` (rotation inserts ~9263/9380/9514; burn ~9651-9659) | service | CRUD (sqlite) | itself — conditional-UPDATE race pattern | exact (in-place modification) |
| `test/login-throttle.test.mjs` (new) | test | request-response | `test/tfa-login.test.mjs` + `test/helpers/server.mjs` | exact |
| `test/bootstrap-operator-stamp.test.mjs` (new) | test | batch (boot) | `test/tfa-login.test.mjs` server-harness pattern | role-match |
| `test/recovery-code-hash.test.mjs` (new) | test (unit) | transform | `totp.js` exports + `test/tfa-login.test.mjs` | role-match |

All analog paths verified git-tracked (`git ls-files`).

## Pattern Assignments

### MED-05 — Two-stage login throttle (`server.js` in-place)

**Analog:** `server.js:7679-7689` (`tooMany`) + `server.js:8654-8712` (login handler)

**Throttle machinery** (lines 7677-7689) — no new machinery, key-shape change only:
```js
/* In-memory throttle: a handful of attempts per IP+email per window. */
const attempts = new Map();
function tooMany(key, max = 10, windowMs = 15 * 60 * 1000) {
  const t = now();
  const row = attempts.get(key);
  if (!row || t > row.reset) {
    attempts.set(key, { n: 1, reset: t + windowMs });
    if (attempts.size > 5000) for (const [k, v] of attempts) if (t > v.reset) attempts.delete(k);
    return false;
  }
  row.n += 1;
  return row.n > max;
}
```

**Current login ordering to modify** (lines 8664-8694):
- `:8661` SSO-only 404 → `:8664` sameOrigin → `:8665` readJson → `:8670` validation → `:8671` `tooMany(\`${clientIp(req)}|${email}\`)` → `:8674` `db.get('select * from users where email = ?')` → `:8675` `verifyPassword(password, row?.password_hash || DUMMY_HASH)`.
- Insert **stage 1** (IP key, e.g. `login-ip|${clientIp(req)}`) at/replace `:8671`; insert **stage 2** (`login-acct|${row.id}`) immediately AFTER `:8674` `db.get` and BEFORE `:8675` `verifyPassword` (Pitfall 2: locked account must spend no scrypt).
- `DUMMY_HASH` (`server.js:1349`) stays verbatim — D-02.
- Success clear at `:8694` becomes `attempts.delete` of BOTH keys; the 2FA-challenge branch (`:8682-8692`) keeps touching neither (comment at `:8678-8681` pins D-68 — do not edit that discipline).

**Guard pattern to copy for failure responses:** `fail(res, 429, 'tooManyAttempts', 'Too many attempts. Try again later.')` (`:8671`).

### MED-06 — Operator stamp verification gate (`server.js` in-place)

**Analog:** `server.js:6166-6173` (`stampInstanceAdmin`), called from `bootstrap()` at `:6234`

```js
async function stampInstanceAdmin() {
  if ((await db.get('select count(*) as n from users where is_instance_admin = 1')).n > 0) return;
  const email = (process.env.ADMIN_EMAIL || 'admin@example.com').trim();
  const res = await db.run('update users set is_instance_admin = 1 where email = ? collate nocase', [email]);
  if (res.changes === 0) {
    logWarn(`  [bootstrap] no operator flagged: no users row matches ADMIN_EMAIL (${email}); set is_instance_admin=1 manually (D-114)`);
  }
}
```

**Gate placement:** between the count-guard (`:6167`) and the UPDATE (`:6169`). Replace the blind UPDATE with: `db.get` the user row by email (`collate nocase`, keep) → if no row, `logWarn` "no users row matches ADMIN_EMAIL" and return; if row exists but has no `oidc_identities` match (`select ... from oidc_identities where user_id = ?`), `logWarn` "unverified (password-only account); set is_instance_admin=1 manually (D-114)" and return; else stamp by `row.id`.

**Verified-signal discipline to cite** (`server.js:~8052-8086`, OIDC link/JIT): inserts into `oidc_identities` only happen on `canLink && verifiedEmail` / JIT `verifiedEmail` paths — so "row exists" ⟹ claim-verified at link time (A1 caveat: add a code comment noting this).

**Style:** `logWarn` with `[bootstrap]` prefix naming the reason (D-04); boot continues either way. `logWarn`/`logInfo` call style visible at `:8672`, `:8690`, `:8710`.

### LOW-04 — Salted recovery codes (`totp.js` + `server.js` rotation/burn)

**Analog (scrypt family to copy):** `server.js:1325-1346`
```js
function hashPassword(password) {
  const salt = crypto.randomBytes(16);
  const key = crypto.scryptSync(password, salt, 64, { N: 16384, r: 8, p: 1 });
  return `scrypt$16384$8$1$${salt.toString('base64')}$${key.toString('base64')}`;
}

function verifyPassword(password, stored) {
  try {
    const [algo, n, r, p, salt, key] = String(stored).split('$');
    if (algo !== 'scrypt') return false;
    const want = Buffer.from(key, 'base64');
    const got = crypto.scryptSync(password, Buffer.from(salt, 'base64'), want.length, {
      N: Number(n), r: Number(r), p: Number(p),
      maxmem: 128 * 1024 * 1024,
    });
    return got.length === want.length && crypto.timingSafeEqual(got, want);
  } catch {
    return false;
  }
}
```
Write `hashRecoveryCode`/`verifyRecoveryCode` in `totp.js` as thin wrappers over this exact parse/format (RESEARCH Code Examples §"Format-tagged salted hash" is the literal shape). dkLen 32 (not 64) and possibly lighter N are discretion (burn-once codes).

**Normalization to preserve:** `totp.js:96-99`:
```js
export const normalizeRecoveryCode = s => String(s).trim().toLowerCase().replace(/[\s-]/g, '');
export const recoveryHash = normalized => sha256hex(normalized);
```
Keep `normalizeRecoveryCode` applied at BOTH hash and verify time (Pitfall 6); `sha256hex` exists at `totp.js:20` for the legacy path. Legacy comparison must use `crypto.timingSafeEqual` on hex Buffers with a length guard (Pitfall 4; the length-throw discipline is documented at `totp.js:56-58` for TOTP — same style).

**Rotation write sites to swap** (`server.js:9263, 9380, 9514`):
```js
await db.run('insert into recovery_codes (id, user_id, code_hash, used_at, created_at) values (?,?,?,null,?)', [uid(), user.id, recoveryHash(normalizeRecoveryCode(code0)), now()]);
```
→ replace `recoveryHash(...)` with `hashRecoveryCode(normalizeRecoveryCode(code0))` (import from `totp.js`; keep `normalizeRecoveryCode` call).

**Burn site to rework** (`server.js:9651-9659`) — current deterministic-hash conditional UPDATE:
```js
const burn = await db.run('update recovery_codes set used_at = ? where user_id = ? and code_hash = ? and used_at is null', [
  now(), user.id, recoveryHash(normalizeRecoveryCode(code)),
]);
if (burn.changes !== 1) return 'code';
recoveryRemaining = (await db.get('select count(*) as c from recovery_codes where user_id = ? and used_at is null', [user.id])).c;
```
→ fetch unused rows, verify in JS, conditional UPDATE by row `id` with `used_at is null` still in WHERE; `changes !== 1` stays the lost-race/`'code'` signal (RESEARCH Code Examples §"Race-safe salted burn"). No DDL — `code_hash text not null` holds the tagged format (`server.js:645-651`).

## Shared Patterns

### fail-closed error responses
**Source:** `server.js:8661-8676` — `fail(res, status, 'errorCode', 'message')` shape used at every auth rejection. Apply to all new/refactored rejection paths.

### timing-safe comparison
**Source:** `server.js:1342`, `totp.js:69` — always `crypto.timingSafeEqual` with length guard (`got.length === want.length && ...`). Never `===` on digests.

### Format-tagged storage
**Source:** `server.js:1333-1334` (`if (algo !== 'scrypt') return false`) — D-06 legacy/salted discrimination follows this tag style: `startsWith('scrypt$')` → scrypt path; else legacy sha256 path.

### In-memory keyed budgets with `attempts.delete` on success
**Source:** `server.js:7679`, `:8694` — both throttle stages run through `tooMany`; success clears both keys; 2FA-challenge path clears neither (D-68).

### Test harness
**Source:** `test/tfa-login.test.mjs:7-38` + `test/helpers/server.mjs` — `node:test` (`before`/`after`/`test`), `startServer({ dataDir: mkdtempSync, env: { MASTER_KEY } })`, cleanup with `rmSync` + assert dir removed, `raw()` fetch helper. Real server + real SQLite, no mocks. Note the signup IP-throttle caveat (`:5-6`) when writing the throttle test. Each SC's named test must FAIL pre-fix (milestone constraint).

## No Analog Found

(none — all surfaces have exact or role-match analogs; boot-test harness is the weakest match, reuse the tfa-login server pattern with fresh per-test in-memory DBs per Pitfall 7)

## Metadata

**Analog search scope:** `server.js`, `totp.js`, `test/`, `oidc.js` (via RESEARCH pin lines)
**Files scanned:** 5 directly read (server.js ×6 sections, totp.js, tfa-login.test.mjs, test dir listing, git ls-files)
**Pattern extraction date:** 2026-12-15
