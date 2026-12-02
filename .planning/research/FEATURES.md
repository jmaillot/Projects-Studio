# Feature Research — SSO Generic-IdP Extension (v3.18)

**Domain:** Generic OIDC IdP support for a self-hosted, zero-runtime-dependency Node.js product (Projects Studio), extending an existing hand-rolled Microsoft Entra OIDC client.
**Researched:** 2026-12-02
**Confidence:** HIGH (design owner-locked in `docs/draft-sso-generic-idp.md` §9 — this research does not re-litigate it; it maps the operator-facing feature landscape and provider recipe set)

**Scope note:** The milestone context fixes the locked scope (dual selector env config, discovery-driven generic mode, byte-frozen Entra goldens, entra-only tenant-email trust, docs + .env.example + wiki recipes, doc-contract test updates). "Table stakes" below therefore means *what the locked design must deliver to be credible against the self-hosted ecosystem*, not an open feature menu. Anything outside the locked scope is recorded as a differentiator or anti-feature for future milestones.

---

## How generic-IdP OIDC works in self-hosted products (ecosystem baseline)

The dominant pattern across Gitea, Grafana, Nextcloud (OIDC plugins), Outline, Authelia, MinIO, Vikunja, etc. is the same:

1. **One client config block per provider** in app config: issuer URL, client ID, client secret (or PKCE public client), scopes, redirect URI. The issuer is a full URL the operator copies from the provider's docs or its `.well-known/openid-configuration`.
2. **Discovery does the rest.** `authorization_endpoint`, `token_endpoint`, `jwks_uri` are read from `{issuer}/.well-known/openid-configuration`. Apps that hardcode per-provider authorize-URL shapes (Gitea historically did for some providers) accumulate special cases; discovery-driven apps (Grafana, Outline) add a provider with a few lines of docs.
3. **`email_verified` discipline varies by app.** Grafana refuses unverified emails; Outline requires a verified email claim; many apps document "your IdP must set `email_verified`" rather than shipping a trust override. Authelia is claim-literal. This validates the locked design's choice: generic mode = claim-literal, `email_verified === true`, no generic trust flag.
4. **Docs are per-provider recipes.** Every mature self-hosted product ships step-by-step setup per IdP (redirect URI to register, where to find the issuer, which client type to pick). That is the operator-facing deliverable of this milestone.

## Provider-by-provider: what the operator needs

| Provider | Issuer URL (→ `OIDC_ISSUER_URL`) | App/client creation | Client type / token auth | Redirect URI | `email_verified` behavior | Confidence |
|---|---|---|---|---|---|---|
| **Google** | `https://accounts.google.com` (origin-only) | Cloud Console → OAuth client ID | "Web application" client; client secret issued; PKCE supported for public-style flows | Register exact callback in "Authorized redirect URIs" (any mismatch → `redirect_uri_mismatch`) | **Always present and true** (Google accounts are verified by construction); omitted only for some Workspace edge cases. Simplest recipe. | HIGH (developers.google.com/identity/openid-connect/openid-connect — fetched 2026-12-02) |
| **Okta** | Org AS: `https://<org>.okta.com` (or `...okta-emea.com` etc.). Custom AS: `https://<org>.okta.com/oauth2/<asId>` | Admin → Applications → Create App Integration → **OIDC - Web** (confidential, secret) or **OIDC - Native** (public, PKCE) | Both supported; secret for confidential, PKCE for native | Register exact callback in the app's "Sign-in redirect URIs" | Present when the `email` scope is granted and the user profile has a verified email; Okta profiles are email-verified at signup in practice, but a doc note "check the claim" is warranted | HIGH (developer.okta.com/docs/concepts/oauth-openid/ — fetched 2026-12-02; org-vs-custom-AS issuer split is standard Okta) |
| **Keycloak** | `https://idp.example.com/realms/<realm>` (per-realm; admin console shows it) | Clients → Create client → OpenID Connect | Client authentication ON → confidential (secret; cert mode possible since Keycloak supports private_key_jwt); OFF → public client (PKCE) | Set "Valid redirect URIs" to exact callback | Present and true for users with a confirmed email (default signup flow forces email verification or admin sets it); recipes must tell operators to check realm email settings | HIGH (core Keycloak OIDC model; keycloak.org verified live 2026-12-02; realm-issuer form matches draft §10.1) |
| **Authentik** | `https://auth.example.com/application/o/<app-slug>` (per-application issuer — unusual but valid) | Applications → Create (auto-creates provider) → choose provider type "OAuth2/OIDC" | Client type: confidential (client secret shown) or public (PKCE); property mappings for claims | Set "Redirect URIs" to exact callback | Controlled by **property mappings**: default `authentik default OAuth2 Mapping: User's email` sets email; `email_verified` is set by the default mapping as true — but operators who customize mappings can omit it. Recipe must name the default mapping. | MEDIUM (docs.goauthentik.io verified live 2026-12-02 for doc structure; exact default-mapping claim behavior from ecosystem knowledge — verify during docs phase) |
| **Auth0** | `https://<tenant>.<region>.auth0.com/` (draft requires origin-only, no trailing slash — recipe must say "copy without trailing slash") | Dashboard → Applications → Create → **Regular Web Application** | Client secret for confidential; PKCE for native | Register exact callback in "Allowed Callback URLs" | Set true for database/social connections; can be **false/absent** for unverified signup flows — Auth0 is the likeliest source of `email_verified` complaints; doc note required | MEDIUM (auth0.com/docs applications pages fetched 2026-12-02; email_verified per-connection behavior from ecosystem knowledge) |

**Note on the locked config:** the draft's rule 4 (origin-only https, no path) conflicts with Keycloak (`/realms/<realm>`) and Authentik (`/application/o/<slug>`) issuer shapes. Reading the draft carefully, §3 rule 4 says "origin-only https:// URL (… path/query…)" but §2/§10.1 explicitly give Keycloak and Authentik issuer examples *with* paths. The examples in §10.1 are the locked intent (issuer = "value the provider publishes… without a trailing slash", §10.2 step 3). **Flag for the roadmap/planning:** rule 4's wording must be interpreted as "https URL, no query, no trailing slash" — path allowed, trailing slash refused. Verify with the owner during discuss; do not silently re-interpret.

### Which 3–4 providers get first-class doc recipes?

**Recommendation: Google, Keycloak, Okta, Authentik** (Auth0 gets a table row + issuer example, not a full recipe).

- **Google** — the "just works" recipe; covers the largest casual self-hoster population; always-true `email_verified` makes it the ideal first live smoke test (matches the draft's pre-ship requirement).
- **Keycloak** — the canonical self-hosted IdP; exactly the audience running a zero-dependency Node app on their own hardware; exercises both client-authentication modes and the *path-bearing* issuer shape, which stresses rule 4's edge most.
- **Okta** — the canonical enterprise SaaS IdP; exercises the org-vs-custom authorization-server issuer distinction (a real operator trap).
- **Authentik** — the fastest-growing homelab IdP; exercises the per-application issuer shape and the property-mapping/email_verified education point.

Auth0 is deferred because (a) its audience overlaps Okta's, (b) its trailing-slash issuer is a footgun the doc table handles in one row, and (c) its email_verified variability is better served by the generic "IdP doesn't set email_verified? fix it at the IdP" doc row than by a bespoke recipe.

---

## Feature Landscape

### Table Stakes (the locked design must deliver these — GSD expectations)

| Feature | Why Expected | Complexity | Notes |
|---------|--------------|------------|-------|
| Discovery-driven endpoints in generic mode (authorize + token + JWKS) | Every serious IdP publishes `.well-known/openid-configuration`; hardcoding per-provider URL shapes is what Gitea-style codebases get mocked for | LOW-MED | Draft §4 locked. `ensureDisco()` completeness check gains `authorization_endpoint` in generic mode. Token/JWKS already discovery-driven (v3.16). |
| Dual-selector env config with fail-closed mutual exclusion | Operators copy `.env.example`; "which variable did you fill?" is unambiguous; silently picking a winner when both are set hides misconfig | LOW | Draft §3 locked. Matches Gitea/Grafana operator ergonomics. `.env.example` examples block is part of this. |
| Entra mode byte-unchanged (zero behavior change) | Existing deployments are a hard compatibility surface; v3.16's byte-pinned goldens make regression visible | LOW | Draft §7 locked. Goldens byte-frozen, `OIDC_TENANT_ID`-by-absence selector. |
| Generic-mode `aud` correctness for cert mode (`aud` = discovery `token_endpoint`) | RFC 7523 §3: the assertion audience is the token endpoint; per-IdP hardcodes break private_key_jwt against Google/Keycloak/Auth0 | LOW-MED | Draft §4 locked. This is what makes cert mode genuinely generic — v3.16 shipped the private_key_jwt pipeline. |
| `email_verified` claim-literal in generic mode + "fix it at the IdP" doc row | Ecosystem norm (Grafana/Outline/Authelia all refuse unverified email); a generic trust flag would repeat the Entra special case for every IdP | LOW | Draft §5 locked. The doc row is the operator education surface. |
| Per-provider setup recipes (redirect URI, issuer location, client type, auth-mode pick) | Table stakes in every mature self-hosted product's docs; without them each operator rediscovers the same five facts | MED (docs, not code) | 4 recipes per the recommendation above, in DEPLOY.md + wiki EN/FR (v3.17 wiki plumbing already exists). |
| No-Entra assumptions in shared docs/error paths | AADSTS error table, tenant-pin docs, `tid` guard must be scoped as Entra-only or generic-mode operators hit dead documentation | LOW | Draft §6 locked (AADSTS section scoped; boot log template `idp=entra|generic`). |
| Real-IdP smoke test before ship | Mock IdP cannot prove Google/Keycloak token shapes; every self-hosted SSO launch in this ecosystem does one live check | LOW-MED (one session, needs a live tenant) | Draft §8 names this explicitly — roadmap must schedule it as its own verification step. |

### Differentiators (valuable, NOT in locked scope — record for v3.19+ backlog)

| Feature | Value Proposition | Complexity | Notes |
|---------|-------------------|------------|-------|
| Multi-IdP screenshot guides (wiki) | v3.17 already owns the annotated-screenshot pipeline; IdP admin-console screenshots would make recipes best-in-class | MED | Natural follow-up once recipes land; screenshots of Google/Keycloak consoles rot fast — keep them as a wiki-layer addition, not DEPLOY.md. |
| Auto-discovery of issuer from operator input (`https://host/.well-known/openid-configuration` accepted and trimmed) | Some apps (Outline) accept the well-known URL directly and derive the issuer — forgiving UX | LOW | Conflicts with locked rule 4/5 (issuer verbatim, strict shape). Do not add without owner ruling. |
| Multiple simultaneous IdPs | Grafana supports several at once | HIGH | Locked design is one selector, one IdP per deployment. Self-hosted single-instance reality makes one-IdP fine; would need env schema rework. Out of scope. |
| Generic group-claim mapping | Keycloak/Authentik groups → workspace mappings would extend the v3.2 Entra group mapping beyond Entra | MED-HIGH | Draft explicitly leaves group claims out (v3.16 scope ruling). Strong v3.19 candidate — the mapping UI/`group_mappings` table is already IdP-agnostic. |
| `hd` (Google domain) / `organization` (Okta) restriction param | Tenant-limiting for SaaS IdPs | LOW | Needs a new env var; Entra's `tid` pin covers the Entra case. Park unless requested. |

### Anti-Features (build these ONLY on explicit owner request)

| Feature | Why Requested | Why Problematic | Alternative |
|---------|---------------|-----------------|-------------|
| SAML support | "Some orgs only do SAML" | Different protocol, different token shape, new attack surface, breaks the zero-dep hand-rolled discipline for zero overlap with OIDC work | OIDC covers Google/Okta/Keycloak/Authentik/Auth0/Entra — every provider named in scope |
| Per-IdP code special cases (`if provider == 'google'` branches) | "Google's authorize URL is known, skip discovery" | The exact rot the locked design avoids; discovery + issuer-verbatim makes providers config, not code | Discovery-driven endpoints (locked §4) |
| Generic `OIDC_TRUST_EMAIL` flag | "My IdP doesn't set email_verified" | Re-introduces the Entra tenant-trust concept for arbitrary issuers — trust without a pinned tenant boundary is a real-account-takeover vector (any sub+email pair from any issuer becomes a login) | Claim-literal + doc row: map the claim at the IdP (locked §5) |
| Normalizing/fixing issuer input (trailing slash, missing scheme) | "Be forgiving to operators" | Issuer is a pinned security constant compared with `===`; normalization diverges from the discovery document's own `issuer` value → runtime `issuer mismatch` that is hard to diagnose | Fail-closed boot throw with named reason (locked rule 4) |
| Supporting `http://` issuers | Local Keycloak dev setups | Tokens over HTTP = token theft surface; every mainstream IdP and all ecosystem apps require https in production | `https://` only (locked rule 4); dev environments can use a local https reverse proxy |
| OIDC dynamic client registration | "No manual app creation" | Almost no operator wants it; huge spec surface; not supported by Google/Entra SaaS anyway | Static client ID/secret per deployment |

---

## Feature Dependencies

```
[Generic-mode code (selector branch, discovery authorize, aud injection)]
    └──requires──> [v3.16 multi-mode token auth (already shipped: pkce/secret/cert)]
                       └──cert mode requires──> [discovery token_endpoint as aud (this milestone's aud dep)]

[.env.example block + DEPLOY.md recipes + wiki EN/FR section]
    └──requires──> [generic-mode code merged (docs describe shipped behavior)]
    └──requires──> [v3.17 wiki pipeline (shipped — recipes land as wiki pages too)]

[Doc-contract test updates (test/oidc-docs.test.mjs)]
    └──requires──> [the docs they contract on]

[Real-IdP smoke test]
    └──requires──> [all of the above]
    └──conflicts with──> [mock-IdP-only suites (they stay, but cannot satisfy this gate)]

[Generic group-claim mapping (future)] ──requires──> [generic mode + oidc_identities keyed issuer+subject (already IdP-agnostic)]
```

### Dependency Notes

- **Everything rides v3.16's shipped substrate:** `oidc.js` is already ~90% IdP-agnostic (discovery token/JWKS, RS256 verification, credential-mode fail-closed resolution). No dependency on external libraries — the hand-rolled client continues.
- **Docs and tests move together:** the doc-contract test file is the guard for the recipes; the roadmap should not split DEPLOY.md/.env.example/wiki content from `oidc-docs.test.mjs` updates.
- **The rule-4 issuer-shape wording** (origin-only vs path-allowed) is a *blocking ambiguity* between draft §3 and draft §10.1 — resolve with the owner before planning Keycloak/Authentik recipes.

## MVP Definition (given the locked design)

### Launch With (v1) — the locked scope, ordered

- [ ] Selector branch + mutual-exclusion throw + issuer validation in `readConfig` — the mode switch everything else hangs off
- [ ] Generic-mode discovery authorize URL + `aud` dependency injection (goldens byte-frozen) — the only genuinely risky code item (draft §8)
- [ ] `OIDC_TRUST_TENANT_EMAIL` entra-only guard + boot log template
- [ ] `OIDC_ISSUER_OVERRIDE` deletion + mock-IdP env migration — must land with the code, not after (tests read the env)
- [ ] Docs: `.env.example` block, DEPLOY.md generic section, wiki EN/FR, doc-contract tests
- [ ] 4 provider recipes (Google, Keycloak, Okta, Authentik) + Auth0 table row
- [ ] One real-IdP live smoke test (Google recommended — simplest, always-true email_verified; Keycloak as the self-hosted-pathology check)

### Add After Validation (v1.x / v3.19 backlog)

- [ ] Wiki screenshot guides for the 4 recipes — rides the existing v3.17 screenshot pipeline
- [ ] Generic `groups`-claim → `group_mappings` mapping — substrate already IdP-agnostic
- [ ] Auth0 full recipe — on demand; trailing-slash issuer note is the main content

### Future Consideration (v2+)

- [ ] Multiple simultaneous IdPs — env schema rework, single-instance self-hosted reality makes it low-value
- [ ] SAML — anti-feature per above

## Feature Prioritization Matrix

| Feature | User Value | Implementation Cost | Priority |
|---------|------------|---------------------|----------|
| Selector branch + fail-closed config | HIGH | LOW | P1 |
| Discovery authorize + aud injection (goldens frozen) | HIGH | MEDIUM | P1 |
| Entra-mode zero-change guarantee | HIGH (retention) | LOW | P1 |
| Claim-literal email_verified + doc row | HIGH (security) | LOW | P1 |
| 4 provider recipes + .env.example | HIGH (operator surface) | MEDIUM | P1 |
| Real-IdP smoke test | HIGH (ship gate) | LOW-MED | P1 |
| Wiki screenshot guides | MEDIUM | MEDIUM | P2 |
| Generic groups mapping | HIGH | MEDIUM-HIGH | P2 (v3.19) |
| Auth0 recipe | LOW-MED | LOW | P3 |
| Multi-IdP / SAML / dynamic registration | LOW | HIGH | anti-feature |

## Competitor Feature Analysis

| Capability | Gitea | Grafana | Outline | Authelia | Projects Studio (this milestone) |
|---|---|---|---|---|---|
| Provider config | `[[oauth2]]` blocks | `[auth.generic_oauth]` ini | env vars | `oidc_provider` yaml | env selectors (`OIDC_TENANT_ID` / `OIDC_ISSUER_URL`) |
| Endpoints | mostly hardcoded per named provider | discovery-driven | discovery-driven | discovery-driven | discovery-driven (generic), issuer-shape (Entra) |
| Token auth modes | secret | secret + PKCE (JWT private key opt.) | secret / PKCE | PKCE / secret | pkce (default) / secret / cert (private_key_jwt) — superset |
| Email trust | verified-email requirement, per-provider options | `allow_sign_up` + verified email | requires verified email | claim-literal | Entra: pinned-tenant trust flag; generic: claim-literal (locked) |
| Provider docs | wiki per provider | docs per provider | docs per provider | docs | 4 recipes + table row (this milestone) |

**Takeaway:** the locked design lands Projects Studio at or above ecosystem parity on the config/auth axis; the recipes are the only gap being closed, and 4 first-class ones close it.

## Sources

- docs/draft-sso-generic-idp.md §2–§10 (owner-locked design; primary source — HIGH)
- Google: developers.google.com/identity/openid-connect/openid-connect — discovery/authorize, redirect_uri exact-match, scopes (fetched 2026-12-02 — HIGH)
- Okta: developer.okta.com/docs/concepts/oauth-openid/ — auth-server issuer model, OIDC app types (fetched 2026-12-02 — HIGH)
- Keycloak: keycloak.org/docs (site verified live; realm-issuer model standard — HIGH)
- Authentik: goauthentik.io/docs (site verified live; per-application issuer + property-mapping claim behavior — MEDIUM, verify default email mapping during docs phase)
- Auth0: auth0.com/docs/get-started/applications (fetched 2026-12-02 — MEDIUM; per-connection email_verified behavior from ecosystem knowledge)
- Ecosystem comparisons (Gitea/Grafana/Outline/Authelia config models): product docs and community knowledge — MEDIUM, sufficient for table-stakes judgment, not for per-product recipe content

---
*Feature research for: SSO Generic-IdP Extension (v3.18)*
*Researched: 2026-12-02*
