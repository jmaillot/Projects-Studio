---
phase: "131"
plan: "01"
subsystem: oidc
tags: [oidc, jwt, ps256, private-key-jwt, golden-vectors, node-crypto]
requires:
  - oidc.js (existing module, exchangeCode untouched)
provides:
  - buildClientAssertion pure export (PS256 JWT builder)
  - committed RSA test fixtures (test/fixtures/oidc-client-*)
  - test/oidc-assertion.test.mjs golden suite
affects:
  - 131-02 (boot cert pipeline consumes fixtures)
  - 131-03 (cert dispatch + CERT_GOLDEN lean on the builder & goldens)
tech-stack:
  added: []          # zero-dep invariant held — node:crypto / node:test only
  patterns:
    - options-object crypto.sign with RSA_PKCS1_PSS_PADDING + saltLength digest (PS256)
    - committed-fixture golden vectors (130-01 precedent)
key-files:
  created:
    - test/fixtures/oidc-client-test.key
    - test/fixtures/oidc-client-test.crt
    - test/fixtures/oidc-client-wrong.key
    - test/oidc-assertion.test.mjs
  modified:
    - oidc.js
decisions:
  - x5t#S256 derived INSIDE buildClientAssertion from cert DER (keeps D-131-8 caller surface exact)
  - aud derived statically from tenantId as the exact Entra token endpoint (planner decision A1)
metrics:
  duration: ~10 min
  completed: 2026-11-30
status: complete
actuals:
  tokens: 27000      # chars/4 over the 269-line realized diff (estimate: 66000)
  tasks: 2
  commits: 2
plan_head_before: 1dbbf180a1cc5db3955cfb1a393e6693a84bcef8
plan_head_after: 3d1e5e37777acf371094a431e1678748e32e1194
commits: 2
---

# Phase 131 Plan 01: Assertion Builder Golden Foundation Summary

**PS256 private_key_jwt builder proven standalone:** pure `buildClientAssertion` export, committed openssl-generated RSA fixtures, and a golden suite green against unchanged `exchangeCode` (green-before-wiring, D-131-13).

## What Was Built

1. **`buildClientAssertion({ key, cert, clientId, tenantId, now, jti })`** (oidc.js) — pure, side-effect-free per D-131-8. Derives x5t#S256 inside from `crypto.X509Certificate(cert).raw` → SHA-256 → base64url; claims iss=sub=clientId, aud=`https://login.microsoftonline.com/<tenantId>/oauth2/v2.0/token`, iat=now, exp=now+600, jti; header alg=PS256/typ=JWT/x5t#S256. Signs with the OPTIONS-object `crypto.sign` overload (`RSA_PKCS1_PSS_PADDING`, `saltLength: RSA_PSS_SALTLEN_DIGEST`) — Pitfall 2 avoided. `exchangeCode`, `readConfig`, `loadCredential` untouched.

2. **Committed fixtures (D-131-27)** — openssl-generated ONCE at development time: `oidc-client-test.key` + matching self-signed `.crt` (2048-bit RSA, CN=gr8r-test, valid to 2036) and mismatched `oidc-client-wrong.key`. No runtime key generation.

3. **`test/oidc-assertion.test.mjs`** — standalone, direct-call, no server: golden pin, PSS verification of committed + fresh signatures, jti-only freshness diff, exp/iat pin, independent x5t#S256 recomputation, minimal-claims assertions (no nbf / aud array / legacy x5t), wrong-key validity, invalid-PEM throw.

## OpenSSL Corroboration (D-131-9, one-time dev-time)

```
openssl dgst -sha256 -verify <fixture-pub> -signature sig.bin \
  -sigopt rsa_padding_mode:pss -sigopt rsa_pss_saltlen:digest data
→ Verified OK
```

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Full-JWT byte-exact golden was physically impossible — randomized PSS salt**
- **Found during:** Task 1 (tracer)
- **Issue:** RSA-PSS salts are random per signing (RFC 8017); two builds with identical inputs produce different signature segments, so a committed literal of the full JWT can never match a fresh build. The plan assumed byte-exact whole-JWT equality.
- **Fix:** Golden contract adjusted to pin everything deterministic byte-exactly — header.b64 and payload.b64 segments equal the committed literal — plus three signature pins: (a) the COMMITTED golden signature verifies under strict PSS (salt=digest) against the golden signed-input (this is the openssl-corroborated external vector, D-131-9), (b) every fresh builder signature verifies the same way (catches RS256/PKCS1v1.5 drift — with an in-test PKCS1v1.5 negative control), (c) segment-level determinism across rebuilds. Header/claims/key-order/serialization drift is still caught byte-exactly; the comment block in the test file documents the contract for downstream phases.
- **Files modified:** test/oidc-assertion.test.mjs
- **Commit:** 9a064b7b

**2. [Note] Task 2 had no RED state — no GREEN implementation commit**
- **Found during:** Task 2 (TDD)
- **Issue:** All expansion expectations passed against the Task-1 builder unchanged (test-first run: 9/9 green on first execution).
- **Fix:** Test-only commit (`test(131-01)`); the TDD contract's GREEN commit is unnecessary when no implementation change is required.

## Verification

- `node --test test/oidc-assertion.test.mjs test/oidc-byte-pin.test.mjs` → 7 pass / 0 fail (Task 1)
- `node --test test/oidc-assertion.test.mjs test/oidc-byte-pin.test.mjs test/oidc-config.test.mjs` → 45 pass / 0 fail (Task 2)
- `npm test` (full suite) → 2932 tests, 0 fail, 32 pre-existing skips
- GOLDEN and PKCE_GOLDEN byte-pin suites untouched and green

## Known Stubs

None — no stubs, TODOs, or placeholder values introduced.

## Threat Flags

None — the builder is the exact surface the plan's threat model anticipated (T-131-01/02/03 mitigations implemented: strict-PSS signing with negative control, injected jti + pinned exp, throw-on-invalid-key).
