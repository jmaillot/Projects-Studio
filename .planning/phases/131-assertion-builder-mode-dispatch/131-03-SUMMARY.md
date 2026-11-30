---
phase: "131"
plan: "03"
subsystem: oidc
tags: [oidc, private-key-jwt, cert-mode-dispatch, mock-idp, jti-replay, golden-vectors, e2e-matrix]
requires:
  - 131-01 (buildClientAssertion + committed fixtures + golden discipline)
  - 131-02 (readConfig cert pipeline: config.clientCert/clientKey/x5tS256)
  - GOLDEN/PKCE_GOLDEN byte pins (frozen tripwires, kept green)
provides:
  - cert-mode conditional dispatch in exchangeCode (assertion params appended after code_verifier)
  - createOidc nowFn/jtiFn determinism seam (cert branch only)
  - CERT_GOLDEN segment pin in test/oidc-byte-pin.test.mjs
  - mock-IdP private_key_jwt verification (strict PSS) + idp.seenJtis replay Set
  - three Phase-131 cert rows in the oidc-sso gating matrix
affects:
  - Phase 132/133 (docs wording; goldens remain the regression tripwire)
tech-stack:
  added: []          # zero-dep invariant held — node:crypto / node:test only
  patterns:
    - conditional param append on the frozen sequential block (no per-mode builder refactor)
    - segment-pin golden for randomized-PSS signatures (byte-exact prefix + header/payload + strict-PSS verify + PKCS1v1.5 negative control)
    - expectations-only knobs on the mock IdP (secret: null knob pattern)
key-files:
  created: []
  modified:
    - oidc.js
    - test/oidc-byte-pin.test.mjs
    - test/helpers/oidc-idp.mjs
    - test/oidc-sso.test.mjs
decisions:
  - CERT_GOLDEN is a segment pin (131-01 discipline): PSS salts are random per signing, so a full-body literal is impossible; prefix + header/payload are byte-exact, the signature verifies under strict PSS
  - CERT_GOLDEN fixed clock is a future-dated 2033 epoch so the pinned exp stays inside the mock IdP's real-clock exp window
  - planner decision on research OQ-A2 — nowFn/jtiFn ride the createOidc options bag, consumed ONLY by the cert branch of exchangeCode
  - the assertion IS the client auth — mock IdP skips the secret check when client_assertion is present (cert flows set the `secret: null` knob)
metrics:
  duration: ~35 min
  completed: 2026-11-30
status: complete
actuals:
  tokens: 5800      # chars/4 over the 23150-char realized diff (estimate: 84000)
  tasks: 3
  commits: 3
plan_head_before: 8da90b376f3015599367957c0aac003abd709f94
plan_head_after: 96d38be3a9b55f83f39d49cb1bfc76fccb405225
commits: 3
---

# Phase 131 Plan 03: Cert Dispatch, CERT_GOLDEN & Cert E2E Matrix Summary

**Cert mode wired into the token path with zero drift to the frozen bodies:** exchangeCode appends the per-exchange PS256 assertion conditionally, a CERT_GOLDEN segment pin guards the wire shape, the mock IdP verifies assertions with jti replay detection, and three cert rows prove the flow end-to-end — all three wire goldens green simultaneously, full suite green.

## What Was Built

1. **Cert dispatch in `exchangeCode` (D-131-14/16)** — the existing sequential `params.set` block is untouched (secret mode unchanged, pkce omits client_secret per CR-01); when `config.mode === 'cert'`, `client_assertion_type=urn:ietf:params:oauth:client-assertion-type:jwt-bearer` and `client_assertion=<JWT>` are appended AFTER `code_verifier` via `buildClientAssertion` with fresh `now` + fresh `jti` per exchange — no caching. `client_secret` is never set in cert mode (Pitfall 1). Sign failures propagate to the callback's existing catch (D-131-12/17). Transport unchanged (form-urlencoded, AbortSignal timeout).

2. **Determinism seam (planner decision on research OQ-A2)** — `createOidc(env, { log, nowFn, jtiFn })`: defaults are `() => Date.now()` / `() => crypto.randomUUID()`; consumed ONLY by the cert branch. The frozen pkce/secret paths never call the seam. No new log formats (D-131-30).

3. **CERT_GOLDEN (D-131-15)** — segment-pin discipline inherited from 131-01 (RSA-PSS salts are random per signing; a full-body literal is physically impossible): byte-exact body PREFIX (PKCE_GOLDEN + the two assertion params appended last, percent-encoded type pinned), byte-exact committed header/payload literals (fixed fixtures + injected 2033-epoch clock + fixed jti), strict-PSS signature verify against the fixture public key with a PKCS1v1.5 negative control, plus no-`client_secret` and param-order pins.

4. **Mock IdP assertion verification (D-131-28/29)** — `verifyClientAssertion` in `test/helpers/oidc-idp.mjs`: 3 JWT parts → alg PS256 → strict-PSS signature against `tokenConfig.assertionPublicKey` (the SAME fixture public key the server boots with — one source of truth) → aud/iss/exp → fresh jti against the run-persistent `idp.seenJtis` Set; any failure → 400 → server throw → existing generic error marker. Assertion presence skips the secret check (the assertion IS the client auth); pkce/secret rows untouched; JWKS/discovery/kid-refetch untouched (D-131-34); no assertion/thumbprint content logged (D-131-30).

5. **Cert e2e rows (D-131-18)** — three rows adjacent to the pkce/secret matrix rows in `test/oidc-sso.test.mjs`, marked as Phase 131's addition:
   - **Happy path:** start → authorize (buildAuthUrl untouched) → callback → cert token POST (assertion params last, no client_secret, PS256/x5t#S256 header, exp=iat+600) → mock IdP verifies → id_token verified via the UNCHANGED JWKS path → session + identity row (ROADMAP criterion 1).
   - **Replay row:** the captured first-exchange body re-posted → 400 (seen jti); a second normal cert login in the same run succeeds with a provably DIFFERENT assertion — per-exchange freshness, no caching (D-131-16/29).
   - **Rejection row:** wrong aud expectation → 400 → the EXISTING `/login?sso=error` marker, no new error surface (D-131-17).

## Verification

- `node --test test/oidc-byte-pin.test.mjs` → 6 pass / 0 fail (GOLDEN, PKCE_GOLDEN, CERT_GOLDEN green simultaneously)
- `node --test test/oidc-sso.test.mjs test/oidc-byte-pin.test.mjs test/oidc-assertion.test.mjs test/oidc-config.test.mjs` → 112 pass / 0 fail
- `npm test` (full suite) → 2920 pass / 0 fail / 32 pre-existing skips

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] CERT_GOLDEN fixed clock made the pinned exp stale for the IdP's real-clock exp check**
- **Found during:** Task 2
- **Issue:** The initial capture epoch (Nov 2023) put the pinned `exp` in the past, so the mock IdP's `exp in the future` check rejected the golden capture.
- **Fix:** Moved the deterministic capture clock to a future-dated 2033 epoch (iat=2000000000/exp=2000000600); literals regenerated; comment documents the reasoning.
- **Files modified:** test/oidc-byte-pin.test.mjs
- **Commit:** c7d57215

**2. [Rule 3 - Blocking] Cert e2e rows 400ed because the mock IdP still demanded `client_secret === 'sec'`**
- **Found during:** Task 3 (TDD RED)
- **Issue:** `runFlow`-driven cert flows set no `secret` knob, so the IdP's secret check rejected every cert token POST before assertion verification.
- **Fix:** `ASSERTION_KNOBS` carries `secret: null` (the established knob meaning "no client_secret expected") — consistent with the CR-01 pkce pin.
- **Files modified:** test/oidc-sso.test.mjs
- **Commit:** 96d38be3

**TDD note (Task 3):** the behavior rows were executed against the Task 1/2 implementation and were green on first run after the Rule-3 fix — no RED→GREEN implementation commit was needed (131-01 Task-2 precedent).

## Known Stubs

None — no stubs, TODOs, or placeholder values introduced.

## Threat Flags

None — the mitigations land exactly where the plan's threat register placed them (T-131-08 fresh jti + replay Set proven e2e; T-131-09 no assertion/thumbprint logging; T-131-10 conditional append with all three goldens green as the tripwire; T-131-SC zero packages installed, stdlib only).
