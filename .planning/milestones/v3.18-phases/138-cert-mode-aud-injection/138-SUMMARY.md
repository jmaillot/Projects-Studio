# Phase 138 Summary: Cert-mode `aud` Injection

**Completed:** 2026-12-02
**Requirement:** FLOW-02
**Plans executed:** 1/1 (138-01)
**Verification:** VERIFIED — 4/4 success criteria (see 138-VERIFICATION.md)

## What was built

`buildClientAssertion` (oidc.js ~:278–300) is now provider-agnostic: `aud` is an explicit injected dependency like `now`/`jti` — signature `{ key, cert, clientId, aud, now, jti }`, no default, pure function. The entra hardcode moved to a computed `assertionAud` field in `readConfig` (oidc.js:244, mirrors the issuer derivation at :232); the sole production caller (`exchangeCode` cert branch) passes `aud: config.assertionAud`. The dead `tenantId` builder param was dropped. A generic-aud test vector proves the injected audience flows to `claims.aud` under strict PSS verify with a header byte-identical to the entra golden — the seam Phase 140 wires.

## Decisions honored

- D-138-1: aud hardcode → readConfig field (computed from `tenantId`)
- D-138-2: generic aud = cached discovery token_endpoint (seam only this phase)
- D-138-3: vectors extend test/oidc-assertion.test.mjs
- D-138-4/5/6: goldens byte-frozen, no-default injection, blast radius held

## Verify results

- Golden suites: 73/73 (GOLDEN_ASSERTION + CERT_GOLDEN pass unchanged, zero golden edits)
- Four targeted suites: 121/121
- Full `npm test`: 3161 / 3128 pass / 1 fail = accepted WIKI-01 red / 32 skipped (baseline match)
- Grep gate: entra endpoint strings in oidc.js only in readConfig (:232, :244)
- Blast radius: `oidc.js` (+11/−5), `test/oidc-assertion.test.mjs` (+16/−1) only

## Commits

- `442394ce` — tracer: inject aud as explicit builder dep
- `dae3b240` — generic-aud vector

## Deviations

- Builder doc-comment updated to describe the injected-dep contract (benign, no behavior change).
