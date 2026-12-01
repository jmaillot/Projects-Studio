---
phase: 130-config-resolver-backward-compat-pin
plan: 01
subsystem: oidc-tests
tags: [oidc, byte-pin, golden-fixture, backward-compat]
requires: []
provides: ["wire-captured golden token-POST body fixture", "idp.tokenBodies raw-body accumulator"]
affects: ["130-02", "Phase 131 resolver", "Phase 132"]
key-files:
  created: [test/oidc-byte-pin.test.mjs]
  modified: [test/helpers/oidc-idp.mjs]
decisions:
  - "GOLDEN literal inline in the test file (planner OQ-2), captured from the wire via idp.tokenBodies[0]"
  - "Fixed verifier 'fixed-verifier-...' (64 chars, valid PKCE ≥43) and fixed redirect_uri for determinism"
metrics:
  duration: ~10 min (dominated by full npm test run: 282 s)
  completed: 2026-11-30
status: complete
plan_head_before: eaef70dd
plan_head_after: 7bdfbfbb
actuals:
  tokens: 12000
  tasks: 2
  commits: 2
---

# Phase 130 Plan 01: Byte-Pin Golden Fixture Summary

**One-liner:** Wire-captured golden literal pins the full secret-mode token POST body byte-for-byte in `test/oidc-byte-pin.test.mjs`, committed green against unchanged `exchangeCode` — the backward-compat tripwire for the resolver refactor (D-130-11) is armed.

## What Was Done

- **Task 1 (tracer):** Added `idp.tokenBodies = []` to `test/helpers/oidc-idp.mjs` and pushed the pre-parse raw string (`Buffer.concat(chunks).toString('utf8')`) in the `/token` handler **before** `URLSearchParams` consumes it — never a re-serialization (D-130-10). Strictly behavior-neutral; `test/oidc-sso.test.mjs` passes unchanged.
- **Task 2 (TDD):** Created `test/oidc-byte-pin.test.mjs` with:
  - Test 1: secret-mode `createOidc` + `exchangeCode` with fully fixed inputs → raw-string equality against the inline GOLDEN literal.
  - Test 2: URLSearchParams key order of GOLDEN matches assembly order (`client_id, client_secret, grant_type, code, redirect_uri, code_verifier`).
  - Test 3: `client_secret=sec` percent-encoded exactly once; assertion messages carry no credential substring.

## The Golden Literal

Captured from the wire (`idp.tokenBodies[0]`) with fixed deterministic inputs, pasted verbatim:

```
client_id=cid&client_secret=sec&grant_type=authorization_code&code=fixed-code&redirect_uri=https%3A%2F%2Fapp.example.com%2Fapi%2Fauth%2Foidc%2Fcallback&code_verifier=fixed-verifier-0123456789abcdef0123456789abcdef0123456789
```

## Verification Results

- `node --test test/oidc-sso.test.mjs` → 0 fail (Task 1 behavior-neutrality)
- `node --test test/oidc-byte-pin.test.mjs` → 3 pass, 0 fail
- `node --test test/dependencies.test.mjs` → pass (zero-dep invariant intact)
- `npm test` full suite → 2858 pass, 0 fail, 32 skipped (pre-existing skips)
- D-130-11 sequencing: byte-pin commit `7bdfbfbb` precedes any resolver change; no production file modified (diff of Task 2 commit touches only the new test file)

## Deviations from Plan

None — plan executed exactly as written.

## Known Stubs

None.

## Threat Notes

- T-130-01 accepted: the pinned secret is the mock IdP's public test value `sec` (already hard-coded at oidc-idp.mjs:91's check), not a real credential.
- T-130-02 mitigated: `tokenBodies` lives only in test memory; suites reset via `idp.tokenBodies.length = 0`.
