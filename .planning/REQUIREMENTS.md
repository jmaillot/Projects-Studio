# Milestone v3.18 Requirements — SSO Generic-IdP Extension

**Goal:** Support any standard OIDC provider (Google, Okta, Keycloak, Authentik, Auth0…) in addition to Microsoft Entra, with zero behavior change for existing Entra deployments — implementing the owner-locked design in `docs/draft-sso-generic-idp.md` (§9), as amended by three owner rulings below.

## Owner rulings amending the locked draft (2026-12-02, from research)

1. **Issuer shape (amends §9 decision 3):** generic issuer = `https://` URL, **path allowed**, query/fragment refused, **exactly one trailing slash accepted** (Auth0's published issuer works verbatim — see ruling 5 for the discovery-join fix that requires); loopback `http://127.0.0.1[:port]` / `[::1]` explicitly allowed — the loopback carve-out relaxes the **scheme only**, so a path is allowed there as for any issuer, while query/fragment stay refused (mock-IdP carve-out; wording corrected 2026-12-02, see ruling 4, because the shipped `validateIssuerUrl` has always allowed paths). All other violations boot-throw with a named reason. Beyond the one trailing slash, nothing is normalized.
2. **Generic cert mode is Entra-validated-only for v3.18** — the `aud` fix ships, but kid-selection, assertion-lifetime (Auth0 300s cap), PS256-alg and Google-private_key_jwt gaps are documented, not fixed.
3. **Real-IdP smoke test is a ship requirement**, not nice-to-have (v3.16 live-tenant precedent).
4. **VERIFY-02 provider list + loopback wording (2026-12-02, Phase 141 discuss):** the live smoke runs against **Authentik + Google** instead of Google + Keycloak — Authentik is the only IdP the owner operates, and Google is the only second provider that needs no new infrastructure. Both are required; neither may be downgraded to a unit test. The same ruling corrects ruling 1's parenthetical: loopback issuers may carry a path (the shipped validator relaxes the scheme only), which is what a local Authentik deployment needs. Keycloak remains a documented recipe, not a smoke target.
5. **Discovery join fix (2026-12-02, Phase 141 research):** the shipped discovery fetch appended `/.well-known/openid-configuration` to the raw issuer while the validator preserves one trailing slash, producing `//` — a 404 on Auth0 (observed) and almost certainly on Authentik. RFC 8414 §3.1 / OIDC Discovery §4.1 require the terminating `/` to be stripped for the discovery URL. Owner approved fixing it inside Phase 141: strip the slash **for the discovery URL only**, keep the exact `doc.issuer === config.issuer` and `claims.iss === issuer` comparisons, add one regression vector, and leave Entra byte-identical (its derived issuer has no trailing slash). This is what makes ruling 1's "Auth0's published issuer works verbatim" actually true.

## Requirements

### Configuration (CONFIG)
- [ ] **CONFIG-01**: An operator enables generic-IdP SSO by setting `OIDC_ISSUER_URL` + `OIDC_CLIENT_ID` (+ `OIDC_ENABLED=true`) — no Entra variables — and SSO activates against any standard OIDC provider
- [ ] **CONFIG-02**: Issuer validation is fail-closed at boot: `https://` required (loopback carve-out aside), path allowed, query/fragment refused, at most one trailing slash accepted; violations boot-throw with a named reason
- [ ] **CONFIG-03**: Setting both `OIDC_ISSUER_URL` and `OIDC_TENANT_ID` refuses boot with an ambiguity throw (D-130-6 style); neither set keeps SSO off (no-oracle)
- [ ] **CONFIG-04**: The boot log reports the IdP mode via the enum-only template `oidc: mode=<mode> idp=entra|generic` — never credential or URL content

### Generic-mode flow (FLOW)
- [ ] **FLOW-01**: Generic mode derives all endpoints from discovery — authorize URL from `authorization_endpoint` (completeness-enforced), token + JWKS already discovery-driven — with no provider-specific code branches
- [ ] **FLOW-02**: In cert mode, the client assertion `aud` is the discovery `token_endpoint` in generic mode, injected as an explicit dep of `buildClientAssertion`; entra mode injects its current hardcode and the golden byte-pins stay identical
- [ ] **FLOW-03**: Generic mode is claim-literal on `email_verified === true` for linking/JIT (no substitution); the omitted-claim case is covered by a mock test vector

### Compatibility & migration (COMPAT)
- [ ] **COMPAT-01**: Entra deployments are byte-identical in behavior and env — absence of `OIDC_ISSUER_URL` selects entra mode; all existing Entra tests pass unchanged
- [ ] **COMPAT-02**: `OIDC_TRUST_TENANT_EMAIL` is entra-only — ignored with a boot note in generic mode; the entra canLink/tid policy is extracted to a pure function so entra coverage survives the mock migration
- [ ] **COMPAT-03**: `OIDC_ISSUER_OVERRIDE` is deleted (production + tests); the mock IdP and all test suites configure via `OIDC_ISSUER_URL`; the generic flow suite runs green against the loopback mock
- [ ] **COMPAT-04**: Generic cert mode is documented as Entra-validated-only for v3.18 (kid selection / 300s-cap / PS256 / Google-private_key_jwt gaps recorded); docs state it, doc-contract test pins it

### Operator surface (DOCS)
- [ ] **DOCS-01**: `.env.example` carries the dual-selector SSO block with the mutual-exclusion rule and ready-to-copy issuer examples (Google, Okta, Keycloak, Authentik, Auth0)
- [ ] **DOCS-02**: DEPLOY.md renames the SSO section to "Optional: single sign-on (OIDC)" — Entra content preserved as a subsection, AADSTS table scoped Entra-only, plus a generic section with the `email_verified` "fix it at the IdP" rule and the groups-claim limitation (mappings resolve UNMAPPED in generic mode — documented, not coded)
- [ ] **DOCS-03**: Setup recipes for Google, Keycloak, Okta and Authentik land in DEPLOY.md + wiki (EN/FR paired 1:1), each covering redirect URI registration, issuer location, client type and auth-mode pick; Auth0 gets a table row + trailing-slash note
- [ ] **DOCS-04**: `test/oidc-docs.test.mjs` doc-contract asserts the new sections while every existing Entra assertion keeps passing

### Verification (VERIFY)
- [ ] **VERIFY-01**: New config tests cover the full rule table (ambiguity throw, issuer shapes incl. trailing-slash acceptance + loopback carve-out, no-oracle off, generic-mode config echo) and cert-assertion vectors gain a generic-`aud` case
- [ ] **VERIFY-02**: A real-IdP live smoke test (**Authentik + Google** — owner ruling 4: happy path, discovery-issuer byte-compare, `email_verified` behavior) is executed before ship, findings recorded in a VERIFICATION artifact (v3.16 precedent) — this is a ship gate, not optional

## Future Requirements (deferred)

- **v3.19 candidates:** generic `groups`-claim → `group_mappings` mapping (substrate already IdP-agnostic); wiki screenshot guides for the 4 recipes (v3.17 pipeline); Auth0 full recipe on demand; inert `api.oidcMode` getter; v3.17 wiki debt (dead `switcherTarget`, search empty state, 404 breadcrumb anchor, Playwright wiki fence)

## Out of Scope (explicit)

- **SAML** — different protocol, different attack surface, zero overlap with this milestone; OIDC already covers every provider named in scope
- **Multiple simultaneous IdPs** — env schema rework; single-instance self-hosted reality makes it low-value
- **Generic `OIDC_TRUST_EMAIL` flag** — trust without a pinned tenant boundary is an account-takeover vector; claim-literal + IdP-side claim mapping instead
- **Issuer normalization beyond the one accepted trailing slash** — the issuer is a pinned `===` security constant; normalization diverges from discovery and produces hard-to-diagnose runtime mismatches
- **`http://` issuers** — except the explicit loopback carve-out for the test mock
- **OIDC dynamic client registration** — almost no operator wants it; Google/Entra SaaS don't support it
- **Per-IdP code special cases** — discovery + issuer-verbatim makes providers config, not code

## Traceability

| Requirement | Phase | Status |
|-------------|-------|--------|
| FLOW-02 | Phase 138 | Done [x] |
| CONFIG-01 | Phase 139 | Done [x] |
| CONFIG-02 | Phase 139 | Done [x] |
| CONFIG-03 | Phase 139 | Done [x] |
| CONFIG-04 | Phase 139 | Done [x] |
| VERIFY-01 | Phase 139 | Done [x] |
| FLOW-01 | Phase 140 | Done [x] |
| FLOW-03 | Phase 140 | Done [x] |
| COMPAT-01 | Phase 140 | Done [x] |
| COMPAT-02 | Phase 140 | Done [x] |
| COMPAT-03 | Phase 140 | Done [x] |
| DOCS-01 | Phase 141 | Done [x] |
| DOCS-02 | Phase 141 | Done [x] |
| DOCS-03 | Phase 141 | Done [x] |
| DOCS-04 | Phase 141 | Done [x] |
| COMPAT-04 | Phase 141 | Done [x] |
| VERIFY-02 | Phase 141 | Done [x] |

Coverage: 17/17 requirement rows mapped — 16 v1 requirements, each to exactly one phase (VERIFY-01 is owned by Phase 139 where the rule-table test file lives; Phase 138 delivers its generic-`aud` cert vectors as a contributing plan).
