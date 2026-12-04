# Phase 138 — Verification Report

**Verified:** 2026-12-02
**Method:** Goal-backward verification against the working tree (executor report not trusted blindly).
**Verdict:** VERIFIED — 4/4 success criteria met.

## Criterion checks

### 1. Entra cert-mode exchange byte-identical — PASS
- Golden literals untouched vs pre-phase commit `ca0a6a37`: zero diff on `test/oidc-byte-pin.test.mjs`.
- 6/6 byte-pin tests and 10/10 assertion tests pass; GOLDEN_ASSERTION and CERT_GOLDEN wire pin pass with zero edits.
- Claims insertion order `iss, sub, aud, iat, exp, jti` preserved (`aud` shorthand stays 3rd).

### 2. Generic-aud vector proves aud = injected token_endpoint — PASS
- New vector in `test/oidc-assertion.test.mjs`: injected `https://idp.example.com/token` reaches `claims.aud`, strict PSS verify passes, header byte-identical to the entra golden header (proves aud is payload-only).
- Models Phase 140 wiring without implementing it (no `?? token_endpoint` fallback in the builder).

### 3. `aud` as injected dep, no hardcoded builder audience — PASS
- Builder signature is `{ key, cert, clientId, aud, now, jti }` — no default value, pure function (no module/env reads).
- Grep gate: `login.microsoftonline.com` and `oauth2/v2.0/token` appear in oidc.js only in readConfig (:232 issuer derivation, :244 `assertionAud`) — zero matches inside `buildClientAssertion` (~:278–300).
- Dead `tenantId` builder param dropped (R-19 precedent); call-site passes `aud: config.assertionAud`.

### 4. Blast radius held — PASS
- `git diff ca0a6a37..HEAD --name-only` = `oidc.js` (+11/−5) and `test/oidc-assertion.test.mjs` (+16/−1) only.
- No server.js, no config-resolution behavior change, no harness changes. The readConfig `assertionAud` field addition rides as one unit per D-138-6's locked interpretation; entra suites unchanged and green.

## Requirement delivery

- **FLOW-02** delivered: provider-agnostic assertion builder with injected audience; the cert-vector half of VERIFY-01 (generic-aud vector) in place.

## Deviation review

- Builder doc-comment updated to describe the injected-dep contract — verified benign, no behavioral change, included in Task 1 commit `442394ce`.

## Do-not-touch confirmation

- WIKI-01 accepted red (test/wiki-validation-134.test.mjs) untouched; full suite: 3161 tests / 3128 pass / 1 fail (WIKI-01 only) / 32 skipped — matches the milestone baseline.

## Commits

- `442394ce` — tracer: aud injection (builder, readConfig field, call site, helper line)
- `dae3b240` — generic-aud vector

## Must-haves (138-01-PLAN.md) — 4/4 verified
