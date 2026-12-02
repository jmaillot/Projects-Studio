# Technology Stack

**Project:** gr8r v3.18 — SSO Generic-IdP Extension
**Researched:** 2026-12-02
**Mode:** Ecosystem / feasibility (stack addition question)
**Overall confidence:** HIGH for the zero-dependency verdict and Google/Okta/Auth0 issuer forms (live metadata + official docs); MEDIUM for Authentik/Keycloak `email_verified` nuances (docs not fully fetchable this session — flag for the pre-ship live smoke test).

## Verdict: ZERO new dependencies — verified

The existing `oidc.js` machinery is already IdP-agnostic for everything generic mode needs. Confirmed against the actual code (`oidc.js`, read 2026-12-02):

| Generic-mode need | Existing capability | New dependency? |
|---|---|---|
| Discovery document fetch + issuer `===` validation | `ensureDisco()` (oidc.js:421-428) — already validates `doc.issuer !== config.issuer` fail-closed | None |
| JWKS cache + rollover | `getJwks()` with exactly-one refetch on unknown `kid` (oidc.js:430-440) | None |
| RS256 `id_token` verify (iss/aud/exp/nonce chain) | `verifyIdToken()` over `node:crypto` (oidc.js:315-351) | None |
| Token exchange (PKCE / secret) | `exchangeCode()` — discovery `token_endpoint`, form-urlencoded, 10s AbortSignal | None |
| Cert mode (private_key_jwt, PS256) | `buildClientAssertion()` — needs only the planned `aud` injected-dep change | None |
| Endpoint completeness check extension | `ensureDisco()` — one added field check (`authorization_endpoint` in generic mode) | None |
| Issuer URL validation (rule 4) | `new URL()` + string checks | None |

All 8 locked design decisions (draft §9) are implementable with `node:crypto` + `node:fs` + global `fetch` alone. **What NOT to add:** `openid-client`, `jose`, `jsonwebtoken`, `oauth4webapi`, `node-jwks-*` — all would violate the pinned invariant (`test/dependencies.test.mjs`) and re-implement behavior that is already byte-pinned by golden tests (`test/oidc-assertion.test.mjs`). The mock IdP in the test suite is already discovery-driven, so no test-harness dependency either.

## (b) Issuer forms per provider — VERIFIED, one critical conflict

Live-fetched and doc-verified issuer shapes:

| Provider | Issuer form | Path? | Trailing slash? | Source / confidence |
|---|---|---|---|---|
| Google | `https://accounts.google.com` | No | No | **LIVE fetch** of `/.well-known/openid-configuration` — issuer verbatim, `id_token_signing_alg_values_supported: ["RS256"]`. HIGH |
| Okta (org auth server) | `https://{org}.okta.com` | No | No | developer.okta.com auth-server docs + Okta dev forum. HIGH |
| Okta (custom auth server) | `https://{org}.okta.com/oauth2/{id}` (incl. `default`) | **Yes** (`/oauth2/…`) | No | developer.okta.com — "issuer … is `https://{yourOktaDomain}/oauth2/{authorizationServerId}`". HIGH |
| Keycloak (realm) | `https://host/realms/{realm}` (legacy `/auth/realms/{realm}`) | **Always** | No | keycloak.org hostname/reverseproxy docs; discovery at `realms/{realm}/.well-known/openid-configuration`. HIGH |
| Authentik (application) | `https://host/application/o/{slug}` | **Yes** | Historically yes in some versions | Draft §10.1 examples + Authentik provider docs. MEDIUM (not live-verified this session) |
| Auth0 | `https://{tenant-domain}/` | No | **YES — canonical form carries the trailing slash** | **LIVE fetch** of `https://samples.auth0.com/.well-known/openid-configuration` → `issuer: "https://samples.auth0.com/"`. HIGH |
| Entra (existing) | `https://login.microsoftonline.com/{tid}/v2.0` | Yes | No | Existing code. HIGH |

### ⚠ CRITICAL FINDING — the locked draft is internally inconsistent on issuer shape, and the landscape contradicts "origin-only"

Draft §3 rule 4 as literally written refuses an issuer **with a path** ("not an origin-only `https://` URL (missing scheme, `http://`, path/query, or trailing slash)" → THROW). But:

1. The draft itself (§2 example, §10.1 `.env.example` block) gives `https://idp.example.com/realms/main` (Keycloak) and `https://auth.example.com/application/o/<app-slug>` (Authentik) as the canonical examples — both carry paths.
2. Verified live/docs: **Keycloak issuers always carry a path** (`/realms/{realm}`), **Okta custom-server issuers carry `/oauth2/{id}`**, **Authentik issuers carry `/application/o/{slug}`**. Refusing paths would make 3 of the 5 named target providers unconfigurable.
3. **Auth0 publishes its issuer WITH a trailing slash** (live-verified). Refusing trailing slashes makes Auth0 unconfigurable as-is.

**Interpretation for the roadmap (not re-litigating, resolving an inconsistency):** the owner's intent per §2/§10.1 is clearly "`https://` scheme mandatory; query/fragment refused; **trailing slash refused**; **path allowed**". The REQUIREMENTS definition must restate rule 4 that way ("path allowed" made explicit, the word "origin-only" dropped from §3's parenthetical). The **Auth0 trailing-slash conflict is a genuine owner decision** — options are (a) accept exactly one trailing slash, (b) document "configure Auth0 without the trailing slash" (some Auth0 deployments match either, but the `iss` in the token then disagrees with the discovery doc — the fail-closed `verifyIdToken` iss check and `ensureDisco`'s `doc.issuer !== config.issuer` check would both refuse), or (c) declare Auth0 out of scope for v3.18. This must go to the owner before REQUIREMENTS freeze — it changes §9 locked decision 3.

### Secondary issuer findings

- **Google trailing-slash vs OIDC Discovery spec:** Google's live metadata publishes `https://accounts.google.com` with no trailing slash (verified live). The trailing-slash requirement in OpenID Discovery (commonly cited as §8.3) is a well-known spec ambiguity; since gr8r compares issuer three ways with `===` (config, discovery `doc.issuer`, token `iss`), the only correct posture is pinned-verbatim — which is exactly what the locked design does. No change needed. MEDIUM for the spec-section attribution; HIGH for the live Google value.
- **Keycloak reverse-proxy issuer mismatch:** Keycloak resolves `issuer`/`authorization_endpoint` from the *frontend* URL and `token_endpoint`/`jwks_uri` possibly from the *backchannel* URL. Misconfigured `--hostname` / proxy headers → tokens whose `iss` disagrees with discovery. gr8r correctly fails closed (`iss` !== pinned). This is a **docs/smoke-test item, not code**: the generic recipes must include "copy the issuer exactly from your realm's `.well-known`". HIGH (keycloak.org hostname docs + forum threads + keycloak#27660).

## (c) `email_verified` claim quirks per provider

Generic mode is claim-literal (`email_verified === true` required for linking/JIT). Per-provider reality:

| Provider | `email_verified` behavior | Source / confidence |
|---|---|---|
| Google | Always present; `true` when Google verified the address (gmail always true; arbitrary domains usually true once domain-verified) | Google OIDC docs, `email` claim table. HIGH |
| Entra work/school | Omits the claim (existing `OIDC_TRUST_TENANT_EMAIL` path handles this — entra-only) | Already live-validated in v3.16. HIGH |
| Okta | Present when the `email` scope is requested; normally `true` for org-native users | Okta OIDC docs. MEDIUM |
| Auth0 | Standard claim, present for database/social connections | Auth0 docs. MEDIUM |
| Keycloak | Present but frequently `false`/absent — it mirrors the per-user "Email verified" flag, only set by SMTP verification or admin toggle | Keycloak docs/community. MEDIUM — **this is the #1 operator support case; the draft's docs row ("map/set the claim at the IdP") is essential** |
| Authentik | Present in the default `email` scope mapping; deployments that customized mappings may omit it | Authentik provider docs. MEDIUM |
| Generic self-hosted IdPs (Zitadel, Ory, etc.) | Not guaranteed — docs row covers all | By design. HIGH (spec: claim optional) |

No code change needed: `verifyIdToken` already returns claims; the linking/JIT gate in `server.js` reads `email_verified === true` literal. The mitigation is the documented one (draft §5). The live smoke test (already planned) should exercise a Keycloak user with an unverified email to prove the fail-closed path.

## (d) Node global `fetch` vs all providers' endpoints — verified, no special-casing

- **Live evidence:** this session fetched Google's and Auth0's discovery documents with plain `fetch`/`res.json()` — the exact transport `oidc.js` already uses. Both returned HTTP 200 JSON. Okta/Keycloak/Authentik endpoints are the same class of endpoint (HTTPS, HTTP/1.1 or h2, JSON metadata; form-urlencoded token POST) — Okta forum responses explicitly describe discovery as "append `/.well-known/openid-configuration` to the issuer and parse the JSON". HIGH.
- **Redirects:** undici (Node's fetch) follows 3xx by default; no provider in scope requires redirect interception for discovery/token. HIGH.
- **HTTP/2 vs 1.1:** transparent to `fetch`; Google endpoints serve h2/1.1 both. No special-casing. HIGH.
- **Error-body shapes:** providers return RFC 6749 §5.2 `{ error, error_description }`; Entra returns `{ error, error_codes[] }`. The existing `oidcHttpError()` (oidc.js:368-379) already handles both — it extracts the numeric `error_codes[0]` when present and sanitizes `body.error` for all providers, and degrades to status-only on non-JSON. The AADSTS prefix only materializes for Entra-shaped errors, which matches the docs plan (AADSTS table scoped to Entra). No change. HIGH.
- **One quirk to note in planning:** `prompt=select_account` is currently hardcoded in `buildAuthUrl` (oidc.js:463). Google and Okta support it; **Keycloak supports `prompt=login|consent|none` — `select_account` is not a documented value** (Keycloak ignores unknown prompt values in practice, but this is exactly what the planned live smoke test should confirm). If it misbehaves, generic mode can drop the param — a 1-line branch. MEDIUM.

## Auth0 signing-algorithm note

Auth0's discovery advertises `["HS256","RS256","PS256"]`. gr8r pins RS256 and rejects others fail-closed (`verifyIdToken` alg check) — correct. Auth0 applications are RS256 by default when OIDC-conformant; the docs recipe should add "leave the signing algorithm at RS256" so an HS256-configured Auth0 app doesn't produce a confusing `oidc: alg` failure. HIGH (live metadata) / MEDIUM (default-alg claim).

## Supporting libraries

None required. Dev/test tooling unchanged (`node:test`, the existing mock IdP migrates `OIDC_ISSUER_OVERRIDE` → `OIDC_ISSUER_URL` per locked decision 7 — pure env rename, no harness code).

## Installation

```bash
# No new packages. package.json unchanged; test/dependencies.test.mjs pin holds.
```

## Alternatives Considered

| Category | Recommended | Alternative | Why Not |
|----------|-------------|-------------|---------|
| OIDC client lib | Hand-rolled (existing) | `openid-client` v6 | Violates zero-dep invariant; duplicates discovery/JWKS/exchange already golden-pinned; would force rewriting byte-frozen tests |
| JWT/JWKS lib | `node:crypto` (existing) | `jose` | Same invariant violation; `verifyIdToken` already handles RS256 + kid + rollover |
| Token exchange | `URLSearchParams` POST (existing) | OAuth lib | Form-urlencoded + discovery endpoint works against every provider verified |
| Issuer storage | Verbatim string, `===` compared (locked) | Normalized issuer object | Locked decision 3; verbatim is what makes the triple `===` check sound |

## Sources

- **Live (HIGH):** `https://accounts.google.com/.well-known/openid-configuration` — fetched 2026-12-02 (issuer, RS256-only, endpoints).
- **Live (HIGH):** `https://samples.auth0.com/.well-known/openid-configuration` — fetched 2026-12-02 (issuer WITH trailing slash, HS256/RS256/PS256 list).
- Okta authorization-server issuer forms — developer.okta.com/docs/concepts/auth-servers + Okta dev forum (org vs custom issuer, discovery paths). HIGH.
- Keycloak issuer/hostname/reverse-proxy — keycloak.org/server/hostname, keycloak.org/server/reverseproxy, keycloak#27660. HIGH.
- Google `email` claim semantics — developers.google.com/identity/openid-connect/openid-connect. HIGH.
- Keycloak/Authentik/Okta `email_verified` nuances — provider docs, not all fetchable this session. MEDIUM — fold into the pre-ship live smoke test.
- Local: `oidc.js` (code-level verification of all claims about existing machinery), `docs/draft-sso-generic-idp.md` (locked design).
