# Feature Research — OIDC Multi-Mode Token Auth (PKCE / secret / certificate)

**Domain:** Self-hosted SaaS-IdP-integrated app (OIDC RP) — token-endpoint client authentication modes
**Researched:** 2026-11-30
**Confidence:** HIGH for Entra-side setup + industry norms (official Microsoft docs, RFC 9700, GitLab/Outline official docs read live); MEDIUM for per-product behavior details where only secondary sources were available
**Mode:** Comparison/ecosystem — validates the owner-fixed design (PKCE always sent; exactly one credential mode; fail-closed on ambiguity; inline PEM AND file-path for cert+key)

## How mature self-hosted products actually do it

Verified against live docs (2026-11-30):

| Product | Auth modes exposed at token endpoint | Mode selection | PKCE stance |
|---|---|---|---|
| **GitLab** (OIDC omniauth) | client secret only in docs (`client_options.secret`); PKCE is an explicit opt-in flag `pkce: true` in config; `client_auth_method` configurable (`query`/`basic`/`jwt` — jwt-bearer is plumbed by the omniauth_openid_connect gem but not documented as a supported setup) | Config file / gitlab.rb env-adjacent — **no admin UI** for provider credentials | PKCE optional flag, default off in docs; GitLab's own dev guidelines say "Use PKCE when GitLab acts as an OAuth client" (docs.gitlab.com/development/authentication) |
| **Outline** | client secret only (`OIDC_CLIENT_SECRET`) | Env vars only, no mode concept at all — one mode, period | No PKCE knob; relies on confidential client |
| **Gitea / Forgejo** | client secret only (OAuth2 app = client ID + secret, UI or env) | Admin UI or env for the app record, but no auth-method choice | No public-client/PKCE option documented |
| **Authentik** (as RP consumer guidance) | confidential (secret) is the documented norm; public clients exist IdP-side (client_type: public → no secret accepted) and require PKCE | IdP-side dropdown; the RP side just configures a secret | Public = PKCE mandatory, Confidential = optional; "make sure the provider's client type is Confidential (a public client won't accept a client secret at all)" is the #1 reported integration failure (homepage#7161) |
| **Keycloak** (as RP / general spec support) | full menu: client_secret_basic/post, private_key_jwt ("Signed JWT" authenticator with PEM or JWKS-URL key registration) | Admin console per client | RFC 9700 posture; PKCE pushed for all clients |
| **Spring Security OAuth2 client** (reference implementation of the spec matrix) | none (→ PKCE auto-enabled), client_secret_basic, client_secret_post, private_key_jwt | Properties | **PKCE automatically used when auth method is `none`** — the industry reference pairs secret-less ⇒ PKCE |

**Reading:** most self-hosted RPs expose *one* mode (secret) and never a mode concept. Products that grew a mode concept did it via a boolean flag (GitLab's `pkce: true`) or IdP-side client type. A deliberate three-mode selector with a documented default is ahead of typical self-hosted practice but matches the spec matrix (RFC 8252, RFC 9700, OIDC Core §9) and Entra's own credential taxonomy. private_key_jwt as an RP mode is rare in self-hosted apps and is genuinely a differentiator — it is usually the territory of MSAL SDKs.

## Is PKCE-always-on the norm?

**Yes — the design is validated and arguably conservative.** RFC 9700 (OAuth 2.0 Security BCP, published Jan 2025) mandates PKCE for the authorization code flow for **all clients**, confidential included, not just public ones. The OAuth 2.1 draft (draft-ietf-oauth-v2-1-15, Mar 2026) makes it unconditional. GitLab's own auth dev guidelines instruct PKCE-when-client. Spring pairs it automatically with `none`. The one deviation in the wild: GitLab's documented default is `pkce: true` in the example but still presented as a flag, and Outline/Gitea never send it. Entra ID accepts `code_challenge`/`code_verifier` alongside a client secret or client assertion without complaint, so "PKCE always, in all modes" is fully compatible with the IdP. No gap found.

## Entra-side admin setup per mode (verified against learn.microsoft.com)

| Mode | Entra app registration setup | Admin gotchas |
|---|---|---|
| **PKCE-only (public client)** | Redirect URI **must** exist exactly as configured; enable **"Allow public client flows" = Yes** on Authentication blade. No secret or cert needed. | Microsoft is migrating guidance toward the **SPA platform** redirect type for browser apps; gr8r's callback is a server route, so "Web" platform + PKCE still works today, but docs must call out the toggle or logins fail with the infamous generic `AADSTS9002327`-family error ("Tokens issued via the 'authorization code' flow may only be redeemed for public clients…" — surfaced to the user as a bare `error=…` on the callback). Docs must own this symptom row. |
| **Client secret** | "Certificates & secrets" → New client secret. Standard max expiry **24 months** (portal-enforced); tenant admin policy can lower it (6/12 months); MS Learn states a max 777-day policy ceiling. | Expiry is the #1 silent-SSO-death cause for self-hosters: token endpoint starts returning `AADSTS7000215` ("invalid client secret provided… expired") with zero warning in the app. Rotation is **manual — no notification push to the RP**. Docs need a rotation runbook, not just setup steps. |
| **Client certificate (private_key_jwt)** | Upload the **public certificate** (.cer/.pem/.crt — no private key ever leaves the server) under "Certificates & secrets" → Certificates. Cert expiry up to ~3 years self-signed. | Assertion requirements per MS Learn *certificate-credentials* (verified live): `aud` = the tenant token endpoint URL, `iss` = `sub` = client ID, `jti` unique per request, `exp` ≈ nbf + 5–10 min, signed **PS256 (recommended)** or RS256. Header: **`x5t#S256` (Base64url SHA-256 thumbprint of DER) is the documented recommendation; classic `x5t` (SHA-1) is still accepted** — ⚠️ the milestone design says "`x5t` thumbprint"; implementation should send `x5t#S256` (falling back to `x5t` on failure is defensible; both must be documented). Misconfigured cert → `AADSTS7000274` / "client assertion is not registered". Rotation has the same silent-expiry problem as secrets. |

## Feature Landscape

### Table Stakes (self-hosters expect these)

| Feature | Why Expected | Complexity | Notes |
|---------|--------------|------------|-------|
| PKCE-only mode as documented default | RFC 9700 + OAuth 2.1 direction; zero-secret onboarding removes the #1 self-hosted friction (secret creation + expiry babysitting) | LOW | `pkcePair` exists; mode resolution just stops sending credentials. Entra toggle doc is the real cost. |
| Client secret mode preserved | Every existing gr8r + industry deployment uses it; breaking it breaks all current Entra configs | LOW | Current behavior; only the mode-resolution layer changes. |
| Fail-closed on ambiguous/missing-but-conflicting config | Authentik's "public client won't accept a secret at all" class of failures is the top reported OIDC integration error; mature products fail at token time with generic IdP errors — failing at boot with a named mode is strictly better | LOW | Matches gr8r precedent (SUPER_ACCESS / WORKSPACE_CREATION strict-token boot-refuse). Decision table: none → PKCE; secret only → secret; cert only → cert; secret+cert / cert-key / key-cert partial → boot refuse with keyed message. |
| Boot-time config validation & explicit mode log | GitLab/Outline validate nothing and die opaquely; D-11 boot-matrix precedent exists in gr8r | LOW | One log line naming the resolved mode per D-11 pattern; also serves the docs. |
| Entra admin setup docs per mode | Public-client toggle, redirect-URI strictness, cert upload are all Entra-blade actions the RP cannot check from its side; every mature product's docs carry them | LOW (docs) | DEPLOY.md three sections + PKCE-always explanation + AADSTS symptom rows. |
| Inline PEM **and** file-path for cert+key | Keycloak registers keys via PEM; MSAL supports both memory and path; container deployments differ (secret-mounted file vs compose env) | MEDIUM | File-path wins for secret-mount hygiene; inline wins for compose simplicity. Both validated at boot (parse DER, compute thumbprint, refuse at boot on unparseable PEM). |

### Differentiators (ahead of the self-hosted field)

| Feature | Value Proposition | Complexity | Notes |
|---------|-------------------|------------|-------|
| Certificate / private_key_jwt mode at all | Essentially no self-hosted project-management app offers it; kills the secret-expiry operational treadmill; satisfies orgs whose policy forbids long-lived client secrets | MEDIUM-HIGH | Needs JWT assertion builder (`jti`, `nbf`/`exp`, PS256 sign via node:crypto — zero deps fine), x5t#S256 thumbprint, aud = tenant token endpoint. Extensions onto existing oidc.js token call: swap the `client_secret` body/header for `client_assertion_type` + `client_assertion`. |
| Mode concept with exactly-one rule + named default | Peer products have no mode concept at all (Outline/Gitea) or a scattered flag (GitLab) | LOW | Pure resolution-layer work on top of existing config. |
| PKCE as a constant layer across all modes | RFC 9700 compliant out of the box; peers leave it optional or absent | ZERO extra | Already the owner design; costs nothing beyond keeping the verifier exchange in every path. |
| Instance-admin settings surface reflecting resolved mode | GitLab/Outline force file/env edits; gr8r already has the OIDC settings surface — showing "resolved auth mode" read-only is cheap and honest | LOW | Read-only display only; credentials stay env-custody (matches gr8r env-custody precedent from S3/backup config). |

### Anti-Features (requested elsewhere, should NOT be built)

| Why Requested | Why Problematic | Alternative |
|---------------|-----------------|-------------|
| Configuring credentials from the admin UI (secret/cert paste into DB) | Contradicts gr8r's env-custody security contract (S3/backup precedent); secrets in DB widen the breach radius and break the zero-migration boot-frozen config posture; Keycloak's UI-stored keys require backups and rotation story | Env/file only; UI shows resolved mode read-only |
| Auto-fallback / silently guessing the auth mode (e.g. try secret, then PKCE) | Turns misconfiguration into intermittent logins; Authentik-class failures become undiagnosable; contradicts D-02 no-oracle | Fail-closed boot refuse naming the conflict |
| mTLS-bound tokens (`tls_client_auth`, MTLS POP) | RFC 8705 needs certificate provisioning infrastructure and Entra trusted-network setup; no self-hosted peer does it; huge complexity for a mode nobody asked for | Certificate private_key_jwt covers the "no shared secret" need |
| Client secret as env *and* UI-editable with precedence rules | Precedence chains are exactly the ambiguity the milestone bans | One source (env), refuse when both appear |
| Per-provider multiple IdP entries with independent modes | Out of scope: gr8r is single-IdP (Entra); multi-IdP is a different milestone with schema impact | Keep single OIDC config shape; mode is a field of it |

## Feature Dependencies

```
Boot config resolution (mode determination + validation)
    └──requires──> Credential parsing (PEM/file-path cert+key loaders) [cert mode only]
                       └──requires──> Thumbprint computation (x5t#S256 of DER)
PKCE-only mode ──requires──> mode resolution (to know "send nothing")
Secret mode ──enhances──> nothing new; preserved as-is under mode resolution
Cert mode ──requires──> assertion builder (JWT claims + PS256 sign) ──requires──> credential parsing
Docs (DEPLOY.md three-mode + Entra blade steps) ──enhances──> all modes
Settings read-only mode display ──requires──> boot resolution result surfaced
```

### Dependency Notes

- **Mode resolution precedes everything:** it is the single fan-out point in `oidc.js`'s token call; every other feature (assertion builder, docs, UI display) reads its output.
- **Assertion builder is isolated:** it produces two body params (`client_assertion_type`, `client_assertion`) — it never touches the redirect/callback code, so it can't regress the PKCE layer.
- **Docs conflict with nothing:** can be written and merged independently; Entra blade steps are external.

## MVP Definition

### Launch With (v1)

- [ ] Boot-time mode resolution with the fail-closed decision table and a D-11-style boot log — every mode hangs off it
- [ ] PKCE-only default mode — the milestone's stated goal
- [ ] Secret mode preserved byte-identically under the resolver
- [ ] Certificate mode: PEM/file-path loading, x5t#S256 thumbprint, PS256-signed assertion (node:crypto, zero deps)
- [ ] DEPLOY.md: three Entra setup sections (public-flows toggle, secret expiry + rotation runbook, cert upload), PKCE-always explanation, AADSTS symptom rows
- [ ] Localized refusal keys ×5 for the ambiguity/validation failures (same-commit rule)

### Add After Validation (v1.x)

- [ ] Settings surface read-only "resolved auth mode" display — nice-to-honest, not blocking
- [ ] Cert-expiry awareness (warn at boot when the loaded cert expires < N days) — rotation is the operational weak point; cheap to add later since the cert is parsed at boot anyway

### Future Consideration (v2+)

- [ ] Certificate rotation with dual-key overlap window — only if real deployments hit expiry pain
- [ ] mTLS / other RFC 8705 modes — explicitly deferred (anti-feature rationale above)

## Feature Prioritization Matrix

| Feature | User Value | Implementation Cost | Priority |
|---------|------------|---------------------|----------|
| Mode resolution + fail-closed validation + boot log | HIGH | LOW | P1 |
| PKCE-only default | HIGH | LOW | P1 |
| Secret mode preserved | HIGH | LOW | P1 |
| Cert mode (PEM + path, assertion builder) | HIGH (unique in class) | MEDIUM-HIGH | P1 |
| Three-mode docs + Entra setup + rotation runbook | HIGH | LOW | P1 |
| Settings read-only mode display | MEDIUM | LOW | P2 |
| Boot cert-expiry warning | MEDIUM | LOW | P2 |

## Design validation summary (owner-fixed design vs industry practice)

| Design decision | Industry verdict | Notes |
|---|---|---|
| PKCE always sent, all modes | ✅ Stronger than norm, exactly where RFC 9700 is heading; Entra accepts it with secret+assertion | Keep as constant layer, not a mode flag |
| Exactly one credential mode, ambiguity refused | ✅ No peer does this (they fail opaquely at token time); gr8r's boot-refuse is better | The decision table is the implementation artifact to get right |
| Inline PEM **and** file-path | ✅ Matches Keycloak (PEM) + MSAL (path) duality | Validate/parse at boot, refuse early |
| Cert mode with `x5t` thumbprint | ⚠️ **Gap found:** MS Learn now recommends `x5t#S256` (SHA-256, Base64url of DER); classic `x5t` (SHA-1) still accepted. Send `x5t#S256`; document both | Only material challenge to the design |
| PS256? | Design should pin it: MS docs recommend PS256 (RS256 accepted) | node:crypto supports PS256 directly |
| Assertion `aud` | Must be the tenant token endpoint URL exactly (e.g. `https://login.microsoftonline.com/{tenant}/oauth2/v2.0/token`) | Common failure cause — docs row |
| Secret-expiry rotation guidance | Peers' docs skip it; it's the top real-world failure | Rotation runbook belongs in DEPLOY.md |

## Sources

- GitLab OIDC docs (docs.gitlab.com/administration/auth/oidc) — read live: pkce flag, client_auth_method, secret-only default — **HIGH**
- GitLab authentication dev guidelines (PKCE-when-client) — **HIGH**
- Outline OIDC + Microsoft Entra docs (docs.getoutline.com) — read live: env-only, secret-only, no mode concept — **HIGH**
- Authentik OAuth2 provider docs + homepage#7161 (confidential/public client-type failure mode) — **HIGH/MEDIUM**
- Microsoft Learn *certificate-credentials* — read live: assertion format, PS256, x5t#S256 header, exp/jti rules, cert upload — **HIGH**
- Microsoft Learn *application secrets* policy (24-month default, policy-capped expiry) — **HIGH**
- RFC 9700 (Jan 2025, PKCE for all clients) + OAuth 2.1 draft-15 (Mar 2026) — **HIGH**
- Spring Security client-authentication reference (PKCE auto with `none` — the spec-matrix reference pairing) — **HIGH**
- Keycloak "Signed JWT (private_key_jwt)" client authenticator (PEM or JWKS-URL key registration) — **MEDIUM** (secondary source, skycloak.io; consistent with Keycloak docs)

---
*Feature research for: OIDC multi-mode token endpoint auth — gr8r v3.16*
*Researched: 2026-11-30*
