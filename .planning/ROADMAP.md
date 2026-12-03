# Roadmap: Projects Studio

## Milestone v3.18 — SSO Generic-IdP Extension

**Goal:** Support any standard OIDC provider (Google, Okta, Keycloak, Authentik, Auth0…) in addition to Microsoft Entra, with zero behavior change for existing Entra deployments — implementing the owner-locked design in `.planning/research/draft-sso-generic-idp.md` (§9, moved from `docs/` by Phase 142 W1/D-01) as amended by the three owner rulings (issuer shape, loopback carve-out, generic cert mode Entra-validated-only, real-IdP smoke test as ship gate).

**Suite baseline:** 3159 tests / 1 accepted red (`WIKI-01` untriaged-draft fence — do NOT plan work that "fixes" it). Zero new runtime dependencies, zero DDL, zero pin moves. [Phase 142 W1/D-15: W1 resolved the fence by moving the draft to `.planning/research/` — the accepted red is closed; baseline re-based to 3174 pass / 0 fail / 32 skipped, see STATE.md.]

## Phases

- [x] **Phase 138: Cert-mode `aud` Injection** - Inject `aud` as an explicit dep of `buildClientAssertion`; entra goldens byte-frozen, generic `aud` = discovery `token_endpoint`
- [x] **Phase 139: Dual-Selector Config (`readConfig`)** - `OIDC_ISSUER_URL` vs `OIDC_TENANT_ID` selector branch with fail-closed validation, boot log `idp=` suffix, full rule-table test coverage
- [x] **Phase 140: Generic Flow Integration + Override Deletion (ATOMIC)** - Discovery-driven generic mode end-to-end, entra-only callback policy, `OIDC_ISSUER_OVERRIDE` deleted atomically with mock migration
- [x] **Phase 141: Operator Surface, Recipes & Real-IdP Ship Gate** - Docs/recipes for generic providers + real-IdP live smoke test executed as the ship requirement
- [x] **Phase 142: Tech-Debt Cleanup (W1–W3)** - Draft placement (WIKI-01 closed), structural idp-enum groups gate + both-branch pins, oidcIdp config echo + generic-IdP-aware SSO button, Nyquist backfill 138–141

## Phase Details

### Phase 138: Cert-mode `aud` Injection

**Goal**: The cert-mode client assertion builder is provider-agnostic by construction — entra behavior byte-identical, generic mode audiences the correct token endpoint
**Depends on**: Nothing (first phase)
**Requirements**: FLOW-02
**Success Criteria** (what must be TRUE):
  1. An Entra cert-mode exchange produces a client assertion byte-identical to today's output — golden byte-pins (GOLDEN_ASSERTION, CERT_GOLDEN wire pin) pass unchanged after the refactor
  2. A generic-mode cert exchange produces an assertion whose `aud` is the discovery `token_endpoint`, proven by new test vectors (part of the VERIFY-01 cert-vector family)
  3. `buildClientAssertion` takes `aud` as an injected dependency like `now`/`jti` — grep-verified no hardcoded entra audience remains in the builder
  4. No config, server.js or test-harness code changed in this phase (smallest blast radius held — the refactor never splits from its goldens)

**Plans:** 1 plan

Plans:
- [x] 138-01-PLAN.md — Inject `aud` as builder dep; computed `assertionAud` in readConfig; generic-aud vector; goldens byte-frozen

### Phase 139: Dual-Selector Config (`readConfig`)

**Goal**: An operator configures generic-IdP SSO via `OIDC_ISSUER_URL` with fail-closed validation at boot, and every invalid/ambiguous combination refuses with a named reason
**Depends on**: Phase 138 (same file, sequential is house-safe; no shared logic)
**Requirements**: CONFIG-01, CONFIG-02, CONFIG-03, CONFIG-04, VERIFY-01
**Success Criteria** (what must be TRUE):
  1. An operator setting only `OIDC_ISSUER_URL` + `OIDC_CLIENT_ID` (+ `OIDC_ENABLED=true`) boots into generic mode with SSO active — no Entra variables present
  2. Invalid issuer shapes boot-throw with a named reason: non-`https` (outside the loopback carve-out), query/fragment present, more than one trailing slash; exactly one trailing slash is accepted (Auth0's published issuer works verbatim); a path-bearing issuer (Keycloak/Okta/Authentik form) is accepted
  3. Setting both `OIDC_ISSUER_URL` and `OIDC_TENANT_ID` refuses boot with an ambiguity throw; neither set keeps SSO off (no-oracle)
  4. The boot log emits the enum-only `oidc: mode=<mode> idp=entra|generic` line — never credential or URL content
  5. New config tests cover the full rule table (ambiguity, issuer shapes incl. trailing-slash acceptance + loopback carve-out, no-oracle off, generic-mode config echo) — existing Entra tests pass unchanged

**Plans**: 1 plan

Plans:
- [x] 139-01-PLAN.md — validateIssuerUrl rule table + readConfig dual selector + generic config assembly + cert guard + `idp=` boot log + phase gate regression

### Phase 140: Generic Flow Integration + Override Deletion (ATOMIC)

**Goal**: Generic mode runs the full OIDC flow from discovery with no provider-specific branches, entra deployments are byte-identical, and the test-only `OIDC_ISSUER_OVERRIDE` is gone
**Depends on**: Phases 138 + 139 (the only phase where the suite can go red mid-flight — override deletion, mock reshape and env migration land as one atomic unit)
**Requirements**: FLOW-01, FLOW-03, COMPAT-01, COMPAT-02, COMPAT-03
**Success Criteria** (what must be TRUE):
  1. A generic-mode sign-in derives every endpoint from discovery — authorize URL from `authorization_endpoint` (completeness-enforced), token + JWKS already discovery-driven — with no entra hardcode consulted
  2. A user whose IdP omits `email_verified` is treated as unverified (claim-literal `=== true`, no substitution) — mock test vector covers the omitted-claim case
  3. An existing Entra deployment (no `OIDC_ISSUER_URL`) behaves byte-identically: all existing Entra tests pass unchanged, entra cert/secret/PKCE goldens intact
  4. `OIDC_TRUST_TENANT_EMAIL` is entra-only — ignored with a boot note in generic mode; the entra canLink/tid policy is extracted to an exported pure function so entra coverage survives the mock migration
  5. `OIDC_ISSUER_OVERRIDE` no longer exists anywhere (production + tests); the mock IdP and all suites configure via `OIDC_ISSUER_URL`; the generic flow suite runs green against the loopback mock

**Plans:** 1 plan
Plans:
- [x] 140-01-PLAN.md — generic discovery flow + policy extraction, delete issuer override (one atomic commit)

### Phase 141: Operator Surface, Recipes & Real-IdP Ship Gate

**Goal**: A self-hoster can enable SSO against Google, Okta, Keycloak, Authentik or Auth0 by following shipped recipes, and generic SSO is proven against a real IdP before ship
**Depends on**: Phases 138 + 139 + 140 (docs describe shipped behavior; smoke test needs everything landed)
**Requirements**: DOCS-01, DOCS-02, DOCS-03, DOCS-04, COMPAT-04, VERIFY-02
**Success Criteria** (what must be TRUE):
  1. `.env.example` carries the dual-selector SSO block with the mutual-exclusion rule and ready-to-copy issuer examples (Google, Okta, Keycloak, Authentik, Auth0)
  2. DEPLOY.md's SSO section is titled "Optional: single sign-on (OIDC)" — Entra content preserved as a subsection, AADSTS table scoped Entra-only, generic section stating the `email_verified` "fix it at the IdP" rule and the groups-claim UNMAPPED limitation; setup recipes for Google, Keycloak, Okta and Authentik exist in DEPLOY.md + wiki EN/FR paired 1:1 (Auth0 = table row + trailing-slash note)
  3. `test/oidc-docs.test.mjs` asserts the new sections while every existing Entra assertion keeps passing; the generic cert mode "Entra-validated-only for v3.18" scoping (kid selection / 300s-cap / PS256 / Google-private_key_jwt gaps) is stated in docs and pinned by the doc-contract test
  4. A real-IdP live smoke test (**Authentik + Google** — owner ruling 4; happy path, discovery-issuer byte-compare, `email_verified` behavior) has been executed with findings recorded in a VERIFICATION artifact — ship gate, not optional

**Plans:** 1/2 plans executed
Plans:
**Wave 1**
- [x] 141-01-PLAN.md — discovery-join fix (D-141-14) + `.env.example` dual selector + DEPLOY §5 restructure, recipes and doc-contract pins + wiki EN/FR

**Wave 2** *(blocked on Wave 1 completion)*
- [x] 141-02-PLAN.md — `141-SMOKE.md` checklist, owner-run Authentik + Google live smoke, VERIFY-02 verdict

## Progress

| Phase | Plans Complete | Status | Completed |
|-------|----------------|--------|-----------|
| 138. Cert-mode `aud` Injection | 1/1 | Complete ✓ | 2026-12-02 |
| 139. Dual-Selector Config (`readConfig`) | 1/1 | Complete ✓ | 2026-12-02 |
| 140. Generic Flow Integration + Override Deletion (ATOMIC) | 1/1 | Complete ✓ | 2026-12-02 |
| 141. Operator Surface, Recipes & Real-IdP Ship Gate | 2/2 | Complete ✓ | 2026-12-03 |
| 142. Tech-Debt Cleanup (W1–W3) | 1/1 | Executed (awaiting verify-work) | 2026-12-03 |

### Phase 142: Tech-Debt Cleanup (W1–W3)

**Goal:** Close the three non-blocking warnings from the v3.18 milestone audit: (W1) resolve the untracked SSO design draft's placement (`draft-sso-generic-idp.md` — resolved by Phase 142 W1/D-01: moved to `.planning/research/`, WIKI-01 green by absence); (W2) add a structural `idp === 'entra'` gate to the groups-claim pass plus a pin test proving generic-mode groups never match (removes the implicit GUID-shape-only scoping); (W3) make the login SSO button label/branding generic-IdP aware instead of hardcoded "Continue with Microsoft" (src/pages/auth.js:74, locale key `page.auth.continueMicrosoft`, 5 locales).
**Requirements**: TBD
**Depends on:** Phase 141
**Plans:** 1/1 plans executed

Plans:
- [x] 142-01-PLAN.md — W1 draft move + baseline re-base → W2 structural idp-enum groups gate + both-branch pins → W3 oidcIdp echo + generic SSO button → Nyquist backfill 138–141
