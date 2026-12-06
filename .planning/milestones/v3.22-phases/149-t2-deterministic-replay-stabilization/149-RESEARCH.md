# Phase 149: T2 Deterministic Replay Stabilization - Research

**Researched:** 2026-12-05
**Domain:** TOTP replay-guard test determinism (node:test, server.js TFA login path)
**Confidence:** HIGH

## Summary

The T2 flake mechanism is fully confirmed by reading the production verifier. Current T2 (`test/tfa-multi-factor.test.mjs:101-105`) computes a **fresh** code `totpAt(plainSecret, Date.now()/1000)` at replay time. The verifier (`totp.js:61-77`, called from `server.js:8876-8888` via `verifyTotpAgainstFactors` at `server.js:1423-1436`) tries counters `{step, step-1, step+1}` around the server's *own* `nowSec` and accepts any match whose step is strictly greater than the stored `last_step` (the guard is `s <= lastStep → 'replay'`, i.e. `>` accepts). When a 30s boundary is crossed between T1's login and T2's code computation, the fresh code's counter N+1 exceeds `last_step = N`, the server **accepts it (200)** and the `assert.equal(res.status, 400)` fails — the exact flake. No clock seam is needed to kill it.

The deterministic rewrite (D-01/D-02/D-03) is provably sound from the code itself: **a given HOTP code matches exactly one counter value** (`hotp(key, s)` is a function of the counter; `verifyTotpCode` only accepts when `timingSafeEqual` matches a candidate in the ±1 window). Therefore, if T2 performs its own guard-zeroed baseline login with a code computed at captured timestamp `t` (counter `N = Math.floor(t/30)`), the server persists `last_step = N` exactly (server.js:8888 writes `result.matchedStep`, which is the matched counter = N regardless of whether the server's step was N or N+1 at handling time). Replaying **that same code** through a fresh challenge can only ever match counter N again, and `N <= N` trips the guard deterministically — **even if minutes pass**. The replay rejection cannot decay into expiry-green: there is no code-expiry concept in `verifyTotpCode` at all, only the step guard.

T2b (D-04) is deterministic in the **N+1 direction only**: after the step-N baseline login, `totpAt(plainSecret, t + 30)` (counter N+1) matches at server step N (delta +1) or N+1 (delta 0), and `N+1 > N` passes the guard in both cases. The N−1 direction is rejected (`N-1 <= N` → replay), matching the fixture (`test/totp.fixture.test.mjs:95-100`). Choose N+1.

**Primary recommendation:** Rewrite T2 as self-contained capture-then-replay (zero guard → capture `t` + code at `t` → login 200 → assert `last_step === Math.floor(t/30)` → replay same code through fresh challenge → 400/invalidTfaCode), add T2b as the N+1 contrast (200), prove via named-selector ×20 + tfa-family concurrency-2 joint run.

<user_constraints>
## User Constraints (from CONTEXT.md 149)

### Locked Decisions
- **D-01:** Timestamp capture, no clock seam — T2 captures the exact unix timestamp used to compute the accepted code and asserts the replay is still within that step at rejection time. No server-code touch.
- **D-02:** Step-identity assertion — floor(t/30) asserted to match the guard hit; replay refused BY the last_step guard, not expiry or recomputation.
- **D-03:** T2 self-contained — own T1-style guard-zeroed login, captures accepted code + timestamp, replays that exact code through a fresh challenge. T1 untouched.
- **D-04:** Companion contrast T2b in the same file — a code at a DIFFERENT step (N±1) after a successful step-N login must authenticate.
- **D-05:** Guard-zeroing test seam stays (raw `last_step = 0` DB update, named test-only in a comment).
- **D-06:** Surgical scope — only T2 rewritten + T2b added; all other `totpAt(Date.now()/1000)` call sites stay as-is.
- **D-07:** Cross-file scope strictly T2/T2b in `test/tfa-multi-factor.test.mjs`; `tfa-security-email.test.mjs:85` replay-reset is out of scope.
- **D-08:** Proof: named-selector runs (T2 + T2b) 20/20 isolated at retries=0 PLUS joint tfa-family run at concurrency 2. No retry masking, no assertion weakening.

### the agent's Discretion
- Exact assertion wording; T2b direction N+1 vs N−1; helper extraction shape (inline vs shared helper within the file); test names.

### Deferred Ideas (OUT OF SCOPE)
- File-wide `totpAt` timestamp normalization across the tfa suite.
- `tfa-security-email` replay-reset hardening.
</user_constraints>

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|------------------|
| FLK-01 | T2 stabilized test-only: deterministically replay the exact TOTP code accepted while still within the verifier window; existing replay rejection fires; no variance, no retry masking | Capture-then-replay determinism proof below (one-code-one-counter); D-08 harness commands below |
</phase_requirements>

## Architectural Responsibility Map

| Capability | Primary Tier | Secondary Tier | Rationale |
|------------|-------------|----------------|-----------|
| TOTP code verification + replay guard | Server (server.js + totp.js) | — | Read-only reference; zero production diff (D-06) |
| Deterministic replay proof (T2) | Test (test/tfa-multi-factor.test.mjs) | DB via withDb seam | Test-only rewrite; guard state read/zeroed through the test harness |
| Adjacent-step contrast (T2b) | Test (same file) | — | Timestamp arithmetic through HTTP |
| Proof protocol ×20 + joint run | Shell / node:test CLI | — | Named-selector harness, retries=0 |

## Standard Stack

No new packages. Everything is already in-repo — zero installation.

### Core (in-repo, verified this session)
| Item | Location | Purpose | Status |
|------|----------|---------|--------|
| `totpAt(secretB32, timeSec, period = 30)` | `totp.js:53` | Code computation from captured timestamp | [VERIFIED: totp.js:53] — `export const totpAt = (secretB32, timeSec, period = 30) => hotp(base32Decode(secretB32), Math.floor(timeSec / period), 6);` |
| `verifyTotpCode(secretB32, code, lastStep, nowSec, period = 30)` | `totp.js:61` | The verifier + guard being proven | [VERIFIED: totp.js:61-77] — window loop `for (const delta of [0, -1, 1])`; guard `if (lastStep !== null && lastStep !== undefined && s <= lastStep) { return { ok: false, reason: 'replay' }; }` |
| `verifyTotpAgainstFactors(userId, code, nowSec, excludeFactorId)` | `server.js:1423-1436` | Per-factor loop, passes `row.last_step || null` | [VERIFIED: server.js:1432] — `const verified = verifyTotpCode(wrapped.secret, code, row.last_step || null, nowSec);` |
| tfa/login handler | `server.js:8834+` | Persists `matchedStep` to the matched factor | [VERIFIED: server.js:8883-8888] — `const result = await verifyTotpAgainstFactors(user.id, code, Math.floor(now() / 1000)); … await db.run('update totp_factors set last_step = ? where id = ?', [result.matchedStep, result.factorId]);` |
| `loginTfa(base, email, password, code)` | `test/helpers/server.mjs:191-199` | Drives both login steps | [VERIFIED via 149-PATTERNS.md quoting the helper verbatim] |
| `zeroFactorSteps()` / `withDb` guard-zero seam | `test/tfa-multi-factor.test.mjs:42-44` | Test-only `last_step = 0` update | [VERIFIED: test/tfa-multi-factor.test.mjs:42-44] — `const zeroFactorSteps = (email = EMAIL) => withDb(server.dbPath, db => db.prepare('update totp_factors set last_step = 0 where user_id = (select id from users where email = ?)').run(email));` |
| `factors()` read-back helper | `test/tfa-multi-factor.test.mjs:28` | Reads `totp_factors` rows (for the step-identity assert) | [VERIFIED: test/tfa-multi-factor.test.mjs:28] — `const factors = () => withDb(server.dbPath, db => db.prepare('select * from totp_factors order by created_at').all());` |
| `userIdOf(email)` | `test/tfa-multi-factor.test.mjs:37` | Resolves user id for filtering `factors()` | [VERIFIED: test/tfa-multi-factor.test.mjs:37] |
| node:test CLI | `package.json:20` | `node --test --test-concurrency=2 --test-timeout=120000 test/*.test.mjs` | [VERIFIED: package.json:20] |

## Answers to the Five Critical Questions

### 1. Flake mechanism — CONFIRMED (and one refinement)

Current T2 (`test/tfa-multi-factor.test.mjs:101-105`, read this session):
```javascript
test('T2: the same code is refused on replay — the per-factor last_step guard (D-10)', async () => {
  const res = await loginTfa(server.base, EMAIL, PASSWORD, totpAt(plainSecret, Date.now() / 1000));
  assert.equal(res.status, 400, 'a replayed code is rejected');
  assert.equal(res.data?.code, 'invalidTfaCode', 'the no-oracle error shape (D-65)');
});
```
- T2 does NOT replay T1's code — it recomputes at a fresh `Date.now()/1000`. [VERIFIED: test/tfa-multi-factor.test.mjs:101-105]
- The verifier accepts a fresh different-step code when the guard holds the old step: the ±1 window (delta ∈ {0,−1,+1} around the server's `nowSec`) finds a candidate match and the guard only rejects `s <= lastStep`. A boundary crossing between T1's login and T2's code computation puts the fresh code at counter N+1 > last_step = N → `{ ok: true }` → 200 → the 400 assertion fails intermittently. [VERIFIED: totp.js:61-77]
- Refinement of the "wrong-green" framing: on this path the *server accepts the replay* (the guard fails to do its job in the test scenario) and the *test goes red* on the 400 assert — the suite flake is a spurious failure, not a silently-green suite. The replay-proof is still unsound either way, which is what the rewrite fixes.
- Additional subtlety the rewrite must absorb: even replaying T1's literal code verbatim would not be safe today, because T1 does not capture its timestamp — and because T1's `last_step` after login is whatever step the server matched (could be T1capture−1 via the −1 window when guard was zeroed... no: guard zeroed means any match accepted, matchedStep = the code's counter = T1capture's step, but the *time gap* between T1 and T2 is unbounded under suite contention). Capturing t inside T2 (D-03) removes the dependency entirely.

### 2. Step-identity assertion mechanics

- Read-back: `factors().filter(f => f.user_id === userIdOf(EMAIL))[0].last_step` (helper at `test/tfa-multi-factor.test.mjs:28`, `userIdOf` at :37). [VERIFIED]
- Exact-equality assertion is safe, not `>=`: the server persists `result.matchedStep` (`server.js:8888`), and `matchedStep` is the counter of the accepted code, which is uniquely `Math.floor(t / 30)` for the captured code — `hotp(key, s)` for distinct s yields distinct codes, and the ±1 window only widens *which candidate steps are tried*, never which counter the fixed code corresponds to. Whether the server's own step at handling time was N or N+1, it matches via delta 0 or delta −1 and stores N. So: `assert.equal(factor.last_step, Math.floor(t / 30))`. [VERIFIED: totp.js:53,66-73 + server.js:8888]
- Ordering note (D-02): assert the step identity **after** the baseline login succeeds, **before/alongside** the replay rejection — it is what proves the guard was armed at the consumed step when the replay hit.
- Verifier window tolerance: yes, step±1 both tried (`[0, -1, 1]`, `totp.js:66`). This does not weaken T2's determinism (one code = one counter) but is decisive for T2b direction choice (below).

### 3. T2b direction — N+1 (t+30) is the deterministic choice (D-04 resolved)

PATTERNS.md's claim is confirmed and strengthened against the server code:
- After the guard-zeroed step-N login, `last_step = N` exactly (Q2).
- `totpAt(plainSecret, t + 30)` = counter N+1. Server step at handling time is N or N+1 (real elapsed time is ms, never a full extra step): at step N it matches via delta +1 (`totp.fixture.test.mjs:73-78` proves the same contract unit-level); at step N+1 via delta 0. Guard: N+1 > N → accepted in **both** cases → 200 deterministic. [VERIFIED: totp.js:66-74]
- N−1 is rejected once last_step = N (`totp.fixture.test.mjs:95-100`; guard `s <= lastStep`). N−1 would only authenticate after re-zeroing — wrong contrast direction.
- Residual risk for N+1: only if ≥60s elapse between capture and the T2b request (server step N+2, delta window misses → no-match → 400). Not reachable in practice (two HTTP calls); worth one comment in the test, not a mitigation.
- T2b placement: insert immediately after T2; it performs its own `zeroFactorSteps()` + baseline login (self-contained, same as T2's rewrite). Top-level tests in a file run in declaration order at suite concurrency 1 (the `--test-concurrency=2` is across files), so no intra-file interleaving risk.

### 4. Guard-zero seam — reuse shape

`zeroFactorSteps()` already exists in-file at `test/tfa-multi-factor.test.mjs:42-44` (verbatim quote above). Both T2's rewrite and T2b call it with the default `EMAIL` before their baseline login. Keep/echo the test-only comment naming the seam (D-05): the file precedent comment is `/* Zero a user's per-factor replay guards so a current-window code verifies (D-04). */` — extend with an explicit "test-only seam; production always runs with a real last_step" clause per D-05.

### 5. Proof harness (D-08) — exact commands

Repo precedent (v3.21/147 protocol, e.g. `.planning/milestones/v3.21-phases/147-ci-stabilization-green-baseline-close-out/147-03-PLAN.md:76`):

```bash
# Isolated ×20, T2 + T2b together (named selectors; retries=0 is the default — no --test-retry flag anywhere)
for i in $(seq 1 20); do printf '\nReplay round %s\n' "$i"; \
  node --test --test-name-pattern='^T2:|^T2b:' test/tfa-multi-factor.test.mjs; \
  printf 'process_exit=%s\n' "$?"; done
```
- Named-selector runs still execute the file's top-level `before()` (migration boot + enrollment), so T2/T2b are fully exercised in isolation. Caveat precedent: file-level shared `before()` runs even when only named cases match (recorded in prior phases, e.g. 128-VERIFICATION).
- The `^T2:` anchor excludes T2b collisions; adjust the pattern to the final test names chosen (discretion area). If final names start `T2b:`, `^T2:` also matches `T2b:` — harmless (both are wanted).
- Joint tfa-family run at concurrency 2 (family list from CONTEXT: tfa-login, tfa-disable, tfa-enrollment, tfa-recovery-regen, tfa-security-email, tfa-state-fix, tfa-multi-factor, totp-encryption, totp-rewrap, totp.fixture):
```bash
node --test --test-concurrency=2 --test-timeout=120000 \
  test/tfa-login.test.mjs test/tfa-disable.test.mjs test/tfa-enrollment.test.mjs \
  test/tfa-recovery-regen.test.mjs test/tfa-security-email.test.mjs test/tfa-state-fix.test.mjs \
  test/tfa-multi-factor.test.mjs test/totp-encryption.test.mjs test/totp-rewrap.test.mjs \
  test/totp.fixture.test.mjs
```
  Verify exact filenames with `ls test/tfa-*.test.mjs test/totp*.test.mjs` before running (names taken from CONTEXT, not globbed this session — [ASSUMED] on the exact 10 filenames, low risk).

## Architecture Patterns

### System Architecture Diagram

```
T2 rewrite flow (all inside node:test, one server process from before()):

  zeroFactorSteps()  ──►  totp_factors.last_step = 0        (test-only DB seam)
        │
        ▼
  capture t = Date.now()/1000 ;  code = totpAt(plainSecret, t)   [counter N = floor(t/30)]
        │
        ▼
  loginTfa(base, EMAIL, PASSWORD, code)  ──►  POST /api/auth/tfa/login
        │                                        server: verifyTotpAgainstFactors(userId, code, floor(now()/1000))
        │                                        → match (±1 window) → matchedStep = N
        │                                        → update totp_factors set last_step = N   (server.js:8888)
        ▼
  assert status 200 + step identity: factors()[0].last_step === N     [D-02 guard-armed proof]
        │
        ▼
  fresh challenge: loginTfa(base, EMAIL, PASSWORD, code /* same code */)
        │                                        server: candidate counter N again
        │                                        → guard N <= last_step(N) → { ok:false, reason:'replay' }
        ▼
  assert 400 + invalidTfaCode                                   [D-10 replay rejection, deterministic]
```

T2b: identical scaffolding, then `code2 = totpAt(plainSecret, t + 30)` → fresh challenge → assert 200 (guard N+1 > N passes — proves the guard rejects *consumed steps*, not codes generally).

### Recommended Shape (in-file, no new files)

```
test/tfa-multi-factor.test.mjs
├── (unchanged helpers :28-45 — factors, userIdOf, zeroFactorSteps, totpAt import)
├── T1 (:92-99)                       — byte-for-byte unchanged (D-06)
├── T2 (:101-105)                     — REWRITTEN: capture → guard-zeroed login → step-identity assert → replay → 400
├── T2b (new, after T2)               — capture → guard-zeroed login → t+30 code → 200
└── T3.. onward                       — byte-for-byte unchanged (D-06)
```

### Anti-Patterns to Avoid
- **Recomputing the code at replay time** — the current bug; any second `Date.now()/1000` reintroduces the boundary race.
- **Freezing/mock clocks** — forbidden by D-01 ("no production clock override"); unnecessary per the determinism proof.
- **Asserting `>=` on last_step or asserting the internal `replay` reason over HTTP** — no-oracle shape only exposes `invalidTfaCode` (`server.js:8921`); exact equality is provable and stronger.
- **Waiting/sleeping to aim mid-window** — explicitly rejected by D-02; adds timing assumptions back.
- **Reusing T2's login client for the replay** — the replay must go through a *fresh* challenge (`loginTfa` does a fresh `/api/auth/login` each call), matching D-03's "fresh normal challenge".

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Step arithmetic | Custom step math | `Math.floor(t / 30)` and `t + 30` (fixture idiom, `totp.fixture.test.mjs:55,68`) | `totpAt` floors internally; period is 30 by default |
| Guard reset | New helper | `zeroFactorSteps()` (in-file :42-44) | Already exists, already commented |
| Two-step login | Raw route calls | `loginTfa` helper | Returns `{ client, status, data, pending }`, handles pending2fa |
| Factor read-back | New query | `factors()` + `userIdOf()` | Existing in-file helpers |
| ×20 harness script | Anything fancy | `for i in $(seq 1 20); … node --test --test-name-pattern=…` | Repo precedent (147) |

## Common Pitfalls

### Pitfall 1: Floating-point timestamp in the identity assert
**What goes wrong:** `Date.now()/1000` is fractional; `Math.floor(t / 30)` on a float is correct, but comparing `last_step` (integer from SQLite) against an unfloored expression would fail.
**Avoid:** capture `const t = Date.now() / 1000;` once and compute `Math.floor(t / 30)` exactly where `totpAt` does (`totp.js:53`).
**Warning signs:** off-by-one only near step boundaries.

### Pitfall 2: Believing the replay could decay to "expiry"
**What goes wrong:** planner might add a "still within window" time assert that is actually redundant/fragile.
**Why:** `verifyTotpCode` has no expiry concept — only the step guard. A consumed code replayed at ANY later time still matches its unique counter and is still `<= last_step` → replay. The "still within its 30s step" language from CONTEXT is satisfied trivially (the step identity assert proves it); no wall-clock window assert is needed or helpful.
**Avoid:** assert step identity (`last_step === N`), not elapsed time.

### Pitfall 3: Attempt-budget interaction
**What goes wrong:** assuming the replay rejection depends on the 3-attempt challenge kill.
**Why:** the replay is attempt 1 of a *fresh* challenge (`loginTfa` starts a new `/api/auth/login`); the guard rejects before any attempt accounting matters. [VERIFIED: server.js:8861-8885 — attempts consumed pre-verify, but `result.ok === false` returns 'code' immediately]
**Avoid:** nothing to do; just don't confuse the two rejection paths.

### Pitfall 4: T2b elapsed-time edge
**What goes wrong:** if ≥60s elapse between T2b's capture and its request (extreme contention), server step = N+2 and the N+1 code falls outside the ±1 window → 400 → flake.
**Avoid:** T2b is two back-to-back HTTP calls; note the invariant in a comment. Do not add retry/sleep logic (D-08).

### Pitfall 5: Named-selector run still boots the whole fixture
**What goes wrong:** surprise that `--test-name-pattern` still runs `before()` (migration boot, ~seconds).
**Why:** node:test runs top-level `before` hooks regardless of name filtering.
**Avoid:** expect multi-second isolated runs; ×20 loop takes minutes, budget for it.

## Code Examples

### T2 rewrite skeleton (all helpers verified in-file)
```javascript
/* Source: patterns verified against test/tfa-multi-factor.test.mjs:28-45,92-105,
   server.js:8876-8888, totp.js:53-77 */
test('T2: the same code is refused on replay — the per-factor last_step guard (D-10)', async () => {
  /* D-05 test-only seam: production always runs with a real last_step; zeroing
     here isolates the replay variable under test. */
  zeroFactorSteps();
  /* D-01: capture the exact timestamp that computed the accepted code. */
  const t = Date.now() / 1000;
  const code = totpAt(plainSecret, t);
  const ok = await loginTfa(server.base, EMAIL, PASSWORD, code);
  assert.equal(ok.status, 200, `baseline login: ${JSON.stringify(ok.data)}`);
  /* D-02: the guard is armed at the captured step — the server stored the
     matched counter, which is uniquely floor(t/30) for this code. */
  const factor = factors().filter(f => f.user_id === userIdOf(EMAIL))[0];
  assert.equal(factor.last_step, Math.floor(t / 30), 'the guard holds the consumed step');
  /* Replay the SAME code through a fresh challenge: it can only match the same
     counter again (one code = one counter) → N <= last_step(N) → replay. */
  const res = await loginTfa(server.base, EMAIL, PASSWORD, code);
  assert.equal(res.status, 400, 'a replayed code is rejected');
  assert.equal(res.data?.code, 'invalidTfaCode', 'the no-oracle error shape (D-65)');
});
```

### T2b contrast skeleton (N+1 direction — D-04 resolved)
```javascript
test('T2b: a code from the NEXT step after a step-N login is genuinely fresh — the guard rejects consumed steps, not codes', async () => {
  zeroFactorSteps();
  const t = Date.now() / 1000;
  const ok = await loginTfa(server.base, EMAIL, PASSWORD, totpAt(plainSecret, t));
  assert.equal(ok.status, 200, `baseline login: ${JSON.stringify(ok.data)}`);
  assert.equal(factors().filter(f => f.user_id === userIdOf(EMAIL))[0].last_step, Math.floor(t / 30));
  /* N+1 direction: the ±1 window admits step+1 (fixture :73-78); the guard
     passes it because N+1 > last_step N. Two back-to-back calls — well inside
     the one-step tolerance. */
  const res = await loginTfa(server.base, EMAIL, PASSWORD, totpAt(plainSecret, t + 30));
  assert.equal(res.status, 200, `next-step code authenticates: ${JSON.stringify(res.data)}`);
});
```

## State of the Art

Not applicable (no library choices — zero new dependencies, test-only change to one file).

## Assumptions Log

| # | Claim | Section | Risk if Wrong |
|---|-------|---------|---------------|
| A1 | The 10 tfa-family test filenames listed for the joint run are exact (taken from CONTEXT prose, not globbed) | Proof harness | Joint-run command fails on a bad filename — trivial to fix with `ls test/tfa-*.test.mjs test/totp*.test.mjs` at execution |
| A2 | `loginTfa` helper body quoted in PATTERNS.md matches `test/helpers/server.mjs:191-199` (PATTERNS read it this session; I did not re-read the helper file) | Standard Stack | None — T1/T4/etc. exercise it constantly; behavior confirmed by 20+ passing call sites |
| A3 | Top-level tests in one file run sequentially (declaration order) under `--test-concurrency=2` (flag is across files) | T2b placement | If wrong, T2/T2b could interleave — but both are self-contained with their own guard-zero + baseline login, so even then they are order-independent |

## Open Questions

None blocking. One naming note for the planner: the final test names are a discretion area — the `--test-name-pattern` selectors in the proof harness must be derived from the final names (anchor with `^T2:` / `^T2b:`).

## Environment Availability

| Dependency | Required By | Available | Version | Fallback |
|------------|------------|-----------|---------|----------|
| node ≥24 | test runs | ✓ (engines field, package.json:28) | — | — |
| node:test CLI `--test-name-pattern` | ×20 harness | ✓ (core, used repo-wide since v1.2) | — | — |

No missing dependencies. No new packages → no Package Legitimacy Audit required.

## Validation Architecture

### Test Framework
| Property | Value |
|----------|-------|
| Framework | node:test (built-in), suite concurrency 2 |
| Config file | none (flags on `npm test` script, package.json:20) |
| Quick run command | `node --test --test-name-pattern='^T2:' test/tfa-multi-factor.test.mjs` |
| Full suite command | `npm test` |

### Phase Requirements → Test Map
| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| FLK-01 | Deterministic replay rejection (T2) + adjacent-step contrast (T2b) | integration (HTTP + DB) | `node --test --test-name-pattern='^T2:' test/tfa-multi-factor.test.mjs` | ✅ (T2 rewritten in-phase, T2b added) |
| FLK-01 | ×20 isolated, retries=0 | harness | 20-iteration loop of the selector (D-08) | ❌ evidence artifact |
| FLK-01 | Joint tfa-family @ concurrency 2 | harness | full-family `node --test --test-concurrency=2 …` command above | ❌ evidence artifact |
| FLK-01 | No production diff | audit | `git diff --exit-code <phase-start> -- server.js totp.js` | — |

### Sampling Rate
- **Per task commit:** the T2/T2b named-selector run
- **Per wave merge:** joint tfa-family run
- **Phase gate:** ×20 loop (20/20 exit 0) + joint run green + full-file `node --test test/tfa-multi-factor.test.mjs` green + zero production diff

### Wave 0 Gaps
None — the file, helpers, and harness all exist; the phase is a rewrite of two cases in one file.

## Security Domain

No security-relevant changes: test-only diff, zero production code touched (`server.js`/`totp.js` read-only). The test asserts the no-oracle error shape (`invalidTfaCode`) rather than the internal `replay` reason — this property must be preserved (do not assert a more specific reason than HTTP exposes). ASVS categories not applicable (no new auth surface, no new inputs, no crypto).

## Sources

### Primary (HIGH confidence — read this session)
- `test/tfa-multi-factor.test.mjs:1-396` — T1 (:92-99), T2 (:101-105), `zeroFactorSteps` (:42-44), `factors` (:28), `userIdOf` (:37)
- `totp.js:53,61-77` — `totpAt`, `verifyTotpCode` (±1 window, `s <= lastStep` replay guard)
- `server.js:1423-1436` — `verifyTotpAgainstFactors`; `server.js:8876-8888,8921` — tfa/login matchedStep persistence + `invalidTfaCode` shape
- `test/totp.fixture.test.mjs:55-104` — step arithmetic, ±1 window contracts, replay-guard unit proofs
- `package.json:20,28` — test script, engines
- `.planning/phases/149-.../149-CONTEXT.md`, `149-PATTERNS.md`, `.planning/ROADMAP.md:105-113`, `.planning/REQUIREMENTS.md` (FLK-01)
- v3.21/147 proof-protocol precedent (×20 named-selector loops)

### Secondary (MEDIUM)
- `.planning/milestones/v3.21-phases/147-…/147-03-PLAN.md` — exact ×20 harness command shape

## Metadata

**Confidence breakdown:**
- Flake mechanism + determinism proof: HIGH — every claim read from source this session
- T2b direction resolution: HIGH — derived from verified window/guard code + fixture contracts
- Harness commands: HIGH for shape (repo precedent), A1 on exact family filenames
- Pitfalls: HIGH

**Research date:** 2026-12-05
**Valid until:** 2027-01-04 (stable — test-only domain, no external deps)
