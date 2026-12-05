# Phase 149: T2 Deterministic Replay Stabilization - Pattern Map

**Mapped:** 2026-12-05
**Files analyzed:** 2 (rewrite `T2`, add `T2b` — both inside `test/tfa-multi-factor.test.mjs`)
**Analogs found:** 2 / 2 (test-only change; no production files touched)

## File Classification

| New/Modified File | Role | Data Flow | Closest Analog | Match Quality |
|-------------------|------|-----------|----------------|---------------|
| `test/tfa-multi-factor.test.mjs` — `T2` (rewrite, line ~101) | test | request-response (HTTP login + DB guard state) | `T1` in the same file (line 92) — self-contained guard-zeroed login | exact (same file, same helpers, same route) |
| `test/tfa-multi-factor.test.mjs` — `T2b` (new, inserted after T2) | test | request-response (HTTP login + timestamp arithmetic) | `totp.fixture.test.mjs` step+1/step-1 contrast cases (lines 73–85, 87–100) | role-match (unit-level; T2b is the same step-arithmetic idea through HTTP) |

## Pattern Assignments

### `T2` rewrite — `test/tfa-multi-factor.test.mjs` (test, request-response)

**Analog:** `T1` in the same file (lines 92–99) — the exact shape T2's self-contained baseline must copy (D-03: "performs its own T1-style login").

**Self-contained login pattern** (lines 92–98):
```javascript
test('T1: a fresh code from the migrated factor authenticates at the login second step (TOTP2-01)', async () => {
  /* Deterministic baseline: zero the per-factor replay guard so the fresh
     code cannot collide with the enable-time matchedStep (30s window). */
  withDb(server.dbPath, db => db.prepare('update totp_factors set last_step = 0 where user_id = (select id from users where email = ?)').run(EMAIL));
  const res = await loginTfa(server.base, EMAIL, PASSWORD, totpAt(plainSecret, Date.now() / 1000));
  assert.equal(res.status, 200, `login step 2: ${JSON.stringify(res.data)}`);
  assert.ok(res.data?.user, 'the session is minted');
});
```
Key conventions to copy:
- Inline guard-zero via `withDb(server.dbPath, ...)` (or the `zeroFactorSteps()` helper, lines 42–44 — same SQL, already in-file):
  ```javascript
  /* Zero a user's per-factor replay guards so a current-window code verifies (D-04). */
  const zeroFactorSteps = (email = EMAIL) =>
    withDb(server.dbPath, db => db.prepare('update totp_factors set last_step = 0 where user_id = (select id from users where email = ?)').run(email));
  ```
- `loginTfa(base, email, password, code)` from `./helpers/server.mjs` (lines 191–199) drives both login steps and returns `{ client, status, data, pending }`:
  ```javascript
  export async function loginTfa(base, email, password, code) {
    const account = client(base, email);
    const res = await account.post('/api/auth/login', { email, password });
    if (res.status === 200 && res.data?.pending2fa) {
      const verify = await account.post('/api/auth/tfa/login', { code });
      return { client: account, status: verify.status, data: verify.data, pending: res };
    }
    return { client: account, status: res.status, data: res.data };
  }
  ```
- Timestamp **capture** pattern (D-01): `const t = Date.now() / 1000; const code = totpAt(plainSecret, t);` — the captured `t` is the determinism anchor. The current T2 (lines 101–105) recomputes at a *new* `Date.now()/1000`; the rewrite must reuse the captured `t` for both the accepted code and the step-identity assert.

**Step-identity assertion pattern** (D-02): `Math.floor(t / 30)` is the step convention already used in the fixture file:
- `test/totp.fixture.test.mjs:55` — `hotp(base32Decode(SECRET_B32), Math.floor(t / 30), 8)`
- `test/totp.fixture.test.mjs:68` — `const step = 12345; const code = totpAt(SECRET_B32, step * 30, 30);` (step → timestamp arithmetic: `step * 30`)
- After T2's successful login, the factor's `last_step` in DB equals the captured step; T2 can read it back via the existing `factors()` helper (line 28) to assert identity:
  ```javascript
  const rows = factors().filter(f => f.user_id === userIdOf(EMAIL)); // helper, line 28
  ```
  Assert `rows[0].last_step === Math.floor(t / 30)` (or `>=` if the ±1 window matched step+1 — see shared window pattern below) **before/alongside** the replay, so the guard hit is provably the consumed step.

**Rejection shape pattern** (current T2, lines 101–105 — keep these two asserts verbatim):
```javascript
const res = await loginTfa(server.base, EMAIL, PASSWORD, /* replayed captured code */);
assert.equal(res.status, 400, 'a replayed code is rejected');
assert.equal(res.data?.code, 'invalidTfaCode', 'the no-oracle error shape (D-65)');
```

**Server-side guard being proven** (read-only reference — `server.js:1423–1436`):
```javascript
async function verifyTotpAgainstFactors(userId, code, nowSec, excludeFactorId = null) {
  const rows = (await db.all('select id, secret, last_step from totp_factors where user_id = ? order by created_at', [userId])).filter(
    row => row.id !== excludeFactorId,
  );
  let decrypted = 0;
  for (const row of rows) {
    const wrapped = requireTotpSecret(row.secret);
    if (!wrapped.ok) continue; // D-12: undecryptable factor skipped alone
    decrypted++;
    const verified = verifyTotpCode(wrapped.secret, code, row.last_step || null, nowSec);
    if (verified.ok) return { ok: true, factorId: row.id, matchedStep: verified.matchedStep, decrypted };
  }
  return { ok: false, decrypted };
}
```
The guard is `verifyTotpCode(secret, code, last_step, nowSec)` with the per-factor `last_step` — the fixture proves its exact contract (see below).

---

### `T2b` contrast case — `test/tfa-multi-factor.test.mjs` (test, request-response)

**Analog:** `test/totp.fixture.test.mjs` adjacent-step cases (lines 73–100) — the "different step ⇒ different verdict" idiom, lifted to HTTP level.

**Adjacent-step arithmetic pattern** (lines 73–78 and 95–100):
```javascript
// step+1 code (future-step, recorded) — accepted:
const code = totpAt(SECRET_B32, (step + 1) * 30, 30);
// step-1 code — REJECTED by the guard (<=, not ===):
const r = verifyTotpCode(SECRET_B32, code, step, step * 30);
assert.deepEqual(r, { ok: false, reason: 'replay' });
```
T2b copies the `±(30)` timestamp-offset idiom already used in this very file:
```javascript
// tfa-multi-factor.test.mjs:161 — "the ±1 window admits the next-step code"
code: totpAt(plainSecret, Date.now() / 1000 + 30),
```
So T2b is: successful step-N login (captured `t`) → fresh challenge with `totpAt(plainSecret, t ± 30)` → `assert.equal(res.status, 200)`.

**⚠ Step direction constraint (from the fixture):** the ±1 window admits **step+1** only when the guard is at N (verified recorded, fixture line 73–78). A step−1 code is rejected as replay once `last_step = N` (fixture lines 95–100). After a successful step-N login the factor's `last_step` is ≥ N, so **`t + 30` (N+1) is the direction that can deterministically authenticate; `t − 30` cannot** unless the guard is re-zeroed. Per D-04's discretion note, choose N+1 unless the read-back of `last_step` shows exactly N and the agent verifies the window tolerance — the fixture is the source of truth.

**Fresh-code baseline pattern** — reuse the T2 rewrite's own scaffolding: `zeroFactorSteps()` before the baseline login (lines 42–44), `loginTfa` helper, captured `t`/code, then the offset code for T2b's login.

---

## Shared Patterns

### Guard-zeroing test seam (D-05 — stays, named as test-only)
**Source:** `test/tfa-multi-factor.test.mjs:42–44` (helper) and inline at line 95
**Apply to:** Both T2 and T2b baseline logins
```javascript
const zeroFactorSteps = (email = EMAIL) =>
  withDb(server.dbPath, db => db.prepare('update totp_factors set last_step = 0 where user_id = (select id from users where email = ?)').run(email));
```
Keep the existing comment style: a `/* ... test-only ... */` style block comment naming the seam (file precedent: lines 42, 93–94, 57–58).

### Timestamp capture → code → replay (D-01 core mechanism)
**Source:** pattern derived from fixture step↔timestamp arithmetic (`totp.fixture.test.mjs:55, 68, 75, 82, 91, 97`)
**Apply to:** T2 and T2b
```javascript
const t = Date.now() / 1000;               // captured — the determinism anchor
const code = totpAt(plainSecret, t);       // exact code the server accepts
// ... login succeeds with `code` ...
// replay: same `code`, guard at floor(t/30) ⇒ step-identity assert before/with the rejection assert
assert.equal(Math.floor(t / 30) /* vs last_step read-back */, ...);
```
`totpAt` signature: `totpAt(secret, unixSec, period = 30)` (fixture lines 59–64 prove period-30 boundaries: t=29 → step N, t=30 → step N+1).

### Error/no-oracle assertion shape
**Source:** `test/tfa-multi-factor.test.mjs:104` + `test/totp.fixture.test.mjs:92`
**Apply to:** T2 replay rejection
```javascript
assert.equal(res.data?.code, 'invalidTfaCode', 'the no-oracle error shape (D-65)');
// fixture equivalent: { ok: false, reason: 'replay' }
```
Never assert a more specific reason than the HTTP shape exposes — the guard's internal `replay` reason is not surfaced (no-oracle).

### Test naming / comment idiom
**Source:** the whole file — `test('T2: the same code is refused on replay — the per-factor last_step guard (D-10)', ...)`, with `/* D-xx explanation */` block comments inline.
**Apply to:** T2 rewrite and T2b — name carries the D-references being proven (D-10 for T2; the adjacent-step contrast criterion for T2b), comments explain determinism reasoning, not narration.

### No-Analog-Found: none
All work lives in one existing file with in-file analogs for every mechanism (guard-zero, login helper, offset arithmetic, rejection shape). No RESEARCH.md fallback needed.

## Explicit Out-of-Scope (from CONTEXT D-06/D-07 — planner must fence)

- All other `totpAt(Date.now()/1000)` call sites in `test/tfa-multi-factor.test.mjs` (T1, T4–T13, M-cases) stay byte-for-byte as-is.
- `test/tfa-security-email.test.mjs:85` "same pattern" replay-reset comment — deliberate reset mechanism, not a flake; do not touch.
- `server.js` `verifyTotpAgainstFactors` — read-only reference; zero production diff.

## Metadata

**Analog search scope:** `test/`, `server.js` (guard, read-only), `test/helpers/server.mjs`
**Files read:** `test/tfa-multi-factor.test.mjs` (full), `test/totp.fixture.test.mjs` (full), `test/helpers/server.mjs:180–204`, `server.js:1423–1436`
**Pattern extraction date:** 2026-12-05
