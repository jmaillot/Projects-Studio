# 149-T2-EVIDENCE.md — D-08 Proof Protocol (FLK-01)

**Date:** 2026-12-05
**Plan:** 149-01 (T2 deterministic replay stabilization)
**Protocol:** v3.21 D-09 proof shape (147-GATES precedent) — no retry flags anywhere; retries=0 is the default (no `--test-retry` used in any run).

## 1. Isolated ×20 named-selector runs

Command (per round):
```
node --test --test-name-pattern='^T2:|^T2b:' test/tfa-multi-factor.test.mjs
```
Selector note: `^T2:` alone does not match the `T2b:` name in regex terms; the harness pattern `^T2:|^T2b:` exercises both stabilized cases, per 149-RESEARCH.md §5 (D-08 proof covers T2 + T2b).

Per-round results (exit codes + node:test counts; the per-round file-level `before()` boot is expected/budgeted — research Pitfall 5):

| Round | exit | tests | pass | fail |
|-------|------|-------|------|------|
| 1 | 0 | 2 | 2 | 0 |
| 2 | 0 | 2 | 2 | 0 |
| 3 | 0 | 2 | 2 | 0 |
| 4 | 0 | 2 | 2 | 0 |
| 5 | 0 | 2 | 2 | 0 |
| 6 | 0 | 2 | 2 | 0 |
| 7 | 0 | 2 | 2 | 0 |
| 8 | 0 | 2 | 2 | 0 |
| 9 | 0 | 2 | 2 | 0 |
| 10 | 0 | 2 | 2 | 0 |
| 11 | 0 | 2 | 2 | 0 |
| 12 | 0 | 2 | 2 | 0 |
| 13 | 0 | 2 | 2 | 0 |
| 14 | 0 | 2 | 2 | 0 |
| 15 | 0 | 2 | 2 | 0 |
| 16 | 0 | 2 | 2 | 0 |
| 17 | 0 | 2 | 2 | 0 |
| 18 | 0 | 2 | 2 | 0 |
| 19 | 0 | 2 | 2 | 0 |
| 20 | 0 | 2 | 2 | 0 |

**Result: 20/20 exit 0, retries=0.**

## 2. Joint tfa-family run at concurrency 2

File list verified at execution time via `ls test/tfa-*.test.mjs test/totp*.test.mjs` (10 files — matches research A1):
tfa-disable, tfa-enrollment, tfa-login, tfa-multi-factor, tfa-recovery-regen, tfa-security-email, tfa-state-fix, totp-encryption, totp-rewrap, totp.fixture.

```
node --test --test-concurrency=2 --test-timeout=120000 test/tfa-login.test.mjs test/tfa-disable.test.mjs \
  test/tfa-enrollment.test.mjs test/tfa-recovery-regen.test.mjs test/tfa-security-email.test.mjs \
  test/tfa-state-fix.test.mjs test/tfa-multi-factor.test.mjs test/totp-encryption.test.mjs \
  test/totp-rewrap.test.mjs test/totp.fixture.test.mjs
```

**Result: exit 0 — 114 tests / 114 pass / 0 fail / 0 skipped.**

## 3. Full-suite check

```
node --test --test-concurrency=2 --test-timeout=120000 test/*.test.mjs
```
Result: 3383 tests / 3350 pass / 1 fail / 32 skipped, exit 1. The single failure is
`test/groups-config-api.test.mjs:195` ("dead-mapping survival… D-82-6") with
`EADDRINUSE 127.0.0.1:35055` — a port collision under suite concurrency, in a file
this plan never touched. The same file passes in isolation (8/8, exit 0), proving
contention rather than regression. Baseline test count is preserved (3350 pass /
32 skipped; 3383 total = baseline 3382 + the new T2b case). Logged as out-of-scope
in deferred-items.md per the scope fence.

## 4. Production-diff audit

`git diff --exit-code -- server.js totp.js` → **clean (exit 0)**. Zero production diff.

## 5. Final test names

- `T2: the same code is refused on replay — the per-factor last_step guard (D-10)`
- `T2b: a code from the NEXT step after a step-N login is genuinely fresh — the guard rejects consumed steps, not codes (D-04)`

## 6. Determinism argument

One HOTP code = one counter: `totpAt(plainSecret, t)` is uniquely the code for counter
N = floor(t/30), and the ±1 window in `verifyTotpCode` (totp.js:66) only widens which
candidate counters are *tried*, never which counter a fixed code corresponds to. T2
performs its own guard-zeroed baseline login with that captured code (200), asserts
exact step identity (`last_step === N` — the server persists `result.matchedStep`,
server.js:8888), then replays the *same* code object through a fresh challenge. It can
only match counter N again, and `N <= last_step(N)` trips the replay guard
(400 / invalidTfaCode) deterministically — regardless of elapsed time, because the
verifier has no expiry concept, only the step guard. T2b (t+30, counter N+1) is
accepted in both server-step cases via the ±1 window (delta +1 at server step N, delta 0
at N+1) since N+1 > N — proving the guard rejects consumed *steps*, not codes. No retry
masking, no assertion weakening, no clock control.
