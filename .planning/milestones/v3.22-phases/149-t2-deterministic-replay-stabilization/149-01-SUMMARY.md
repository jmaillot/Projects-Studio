---
phase: 149-t2-deterministic-replay-stabilization
plan: 01
subsystem: tests/tfa
tags: [totp, replay-guard, flake-fix, determinism, node-test]
requires: [test/tfa-multi-factor.test.mjs, totp.js guard (read-only), loginTfa/zeroFactorSteps helpers]
provides: [deterministic T2 replay proof, T2b adjacent-step contrast, D-08 evidence artifact]
affects: []
tech-stack:
  added: []
  patterns: [capture-then-replay, step-identity assert, named-selector ×20 proof harness]
key-files:
  created:
    - .planning/phases/149-t2-deterministic-replay-stabilization/149-T2-EVIDENCE.md
    - .planning/phases/149-t2-deterministic-replay-stabilization/deferred-items.md
  modified:
    - test/tfa-multi-factor.test.mjs
decisions:
  - Selector pattern '^T2:|^T2b:' for the ×20 harness (regex '^T2:' alone does not match the T2b name)
  - Full-suite EADDRINUSE flake in groups-config-api.test.mjs logged out-of-scope, not fixed
metrics:
  duration: 13 min
  completed: 2026-12-05
status: complete
actuals:
  tokens: 13000
  tasks: 3
  commits: 3
commits: 3
plan_head_before: f866020e91eedee1082428ac05789a87c6fa74cd
plan_head_after: 1dcf7261ff034f038dca0a4620e92fa5e9c39d79
estimate:
  tokens: 45000
---

# Phase 149 Plan 01: T2 Deterministic Replay Stabilization Summary

T2 rewritten as deterministic capture-then-replay (captured timestamp + same-code replay + exact step-identity assert) plus a new T2b N+1 contrast case — proven 20/20 isolated at retries=0 and 114/114 in the joint tfa-family run, with zero production diff.

## What Was Done

- **Task 1 (tracer, 04e5d1be):** T2 no longer recomputes `totpAt(plainSecret, Date.now()/1000)` at replay time (the flake source). It captures `t` once, performs its own guard-zeroed baseline login (200), asserts `last_step === Math.floor(t/30)` exactly via the `factors()` read-back, then replays the SAME code object through a fresh challenge → 400 / invalidTfaCode deterministically (one code = one counter; no expiry concept in the verifier). `zeroFactorSteps()` test-only seam retained per D-05. T1 and all other cases byte-identical.
- **Task 2 (auto, 23cbd79e):** T2b added immediately after T2 (N+1 direction, locked): own guard-zero + captured t + baseline login + step-identity assert, then `totpAt(plainSecret, t + 30)` authenticates 200 — the guard rejects consumed steps, not codes. One-line comment notes the two-back-to-back-calls invariant (research Pitfall 4; no retry/sleep logic).
- **Task 3 (auto, 1dcf7261):** D-08 proof protocol executed and recorded in 149-T2-EVIDENCE.md.

## Proof Results (D-08)

- **Isolated ×20:** `node --test --test-name-pattern='^T2:|^T2b:' test/tfa-multi-factor.test.mjs` — 20/20 exit 0, 2 tests/2 pass per round, retries=0 (no retry flags anywhere). Per-round `before()` boot expected/budgeted.
- **Joint tfa-family:** 10 files (verified via `ls` at execution time), `--test-concurrency=2 --test-timeout=120000` — exit 0, 114 tests / 114 pass / 0 fail.
- **Full suite:** 3383 tests / 3350 pass / 1 fail / 32 skipped. The 1 fail is a pre-existing `EADDRINUSE :35055` port-collision in `test/groups-config-api.test.mjs:195` (untouched by this diff; passes 8/8 in isolation). Pass/skip counts hold the phase-148 baseline (3350 pass / 32 skipped); +1 test total (T2b).
- **Production diff:** `git diff --exit-code -- server.js totp.js` → clean.

## Deviations from Plan

**1. [Rule 3 - Blocking/naming] Selector pattern adjusted to `^T2:|^T2b:`**
- **Found during:** Task 2 verify — `^T2:` as a regex does not match the `T2b:` name.
- **Fix:** ×20 harness and reruns use the two-alternative pattern per 149-RESEARCH.md §5; both stabilized cases are exercised.
- **Files modified:** none (harness command only).
- **Commit:** n/a (evidence records the pattern).

**2. [Scope boundary] Full-suite EADDRINUSE flake logged, not fixed**
- Pre-existing contention failure in an unrelated file; out of scope per the phase fence. Recorded in `.planning/phases/149-t2-deterministic-replay-stabilization/deferred-items.md`.

## Verification

- `node --test test/tfa-multi-factor.test.mjs` → exit 0 (17/17, includes T2b)
- ×20 selector loop → 20/20 exit 0
- Joint family run → exit 0 (114/114)
- `git diff --exit-code -- server.js totp.js` → clean
- 149-T2-EVIDENCE.md written with per-round table, joint-run counts, determinism argument

## Threat Model Compliance

- T-149-01: no assertion weakening — 400/invalidTfaCode asserts and the exact-equality step-identity assert are intact; Task 3's rerun confirms.
- T-149-SC: zero package installs, zero new dependencies.

## Known Stubs

None.

## Self-Check: PASSED

## Self-Check: PASSED
