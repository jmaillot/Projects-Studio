# DRAFT — SSO Generic-IdP Extension (pre-phase, not yet implemented)

> Phase 142 (D-01/D-02): this file now lives in `.planning/research/` — it is a planning document, and its presence under `docs/` tripped the WIKI-01 triage gate. Original path: `docs/draft-sso-generic-idp.md`.

Status: design draft, decisions locked (see §9). Not yet planned into a phase.
When implemented, this file's content moves into DEPLOY.md / wiki pages and this
draft is deleted or reduced to a pointer.

## 1. Goal

Support any standard OIDC provider (Google, Okta, Keycloak, Authentik, Auth0…)
in addition to Microsoft Entra, with **zero behavior change** for existing
Entra deployments.

The codebase is already ~90% IdP-agnostic (oidc.js): discovery, JWKS caching,
RS256 id_token verification, and the token exchange all run off standard OIDC
endpoints. Only the issuer derivation, authorize-URL shape, cert-assertion
`aud`, and the `tid` tenant pin are Entra-specific.

## 2. Environment surface

| Variable | Status | Role |
|---|---|---|
| `OIDC_TENANT_ID` | existing | **Entra-mode selector.** Required for Entra mode; must be absent when `OIDC_ISSUER_URL` is set |
| `OIDC_ISSUER_URL` | **new** | **Generic-mode selector.** Full `https://` issuer, e.g. `https://idp.example.com/realms/main` |
| `OIDC_ISSUER_OVERRIDE` | existing, TEST-ONLY | **deleted** — subsumed by `OIDC_ISSUER_URL`. The mock IdP in the test suite now sets `OIDC_ISSUER_URL` exactly as production would (removes a TEST-ONLY escape hatch) |
| `OIDC_CLIENT_ID` | existing | required, both modes |
| `OIDC_TRUST_TENANT_EMAIL` | existing | **Entra-mode only.** Forced `false` in generic mode, with a boot-log note |
| `OIDC_ENABLED`, `OIDC_SCOPES`, `OIDC_SSO_ONLY`, credentials (`SECRET`/`CERT`/`KEY` + `_FILE`) | existing | mode-agnostic, unchanged |

Mode selection is "which selector you fill in" — no sentinel values, no magic
strings. `OIDC_ISSUER_URL` reads unambiguously in `.env` and docs.

## 3. `readConfig` decision table

Evaluation order stays pinned (gate → base vars → selector → credentials →
mode). The selector branch inserts after the base-set check:

| # | Condition | Result |
|---|---|---|
| 1 | `OIDC_ENABLED` falsy | `null` — SSO off |
| 2 | `OIDC_CLIENT_ID` missing/empty | `null` — SSO off (no-oracle, D-130-2 style) |
| 3 | `OIDC_ISSUER_URL` **and** `OIDC_TENANT_ID` both set | **THROW** — `oidc: ambiguous config — OIDC_ISSUER_URL and OIDC_TENANT_ID both set; exactly one IdP selector allowed` |
| 4 | `OIDC_ISSUER_URL` set but not an origin-only `https://` URL (missing scheme, `http://`, path/query, or trailing slash) | **THROW** — named reason, e.g. `oidc: issuer config — OIDC_ISSUER_URL='login.example.com' — missing https:// scheme` |
| 5 | `OIDC_ISSUER_URL` set (valid) | **generic mode** — issuer = trimmed value verbatim, never normalized |
| 6 | only `OIDC_TENANT_ID` set | **entra mode** — issuer derived `https://login.microsoftonline.com/${tenantId}/v2.0`, byte-identical to today |
| 7 | neither selector set | `null` — SSO off (unchanged D-130-2) |

After the branch, credential judging (secret/cert/pkce derivation, ambiguity
throws) runs **identically in both modes** — untouched.

Decisions (locked):

- **Rule 3 mutual exclusion** mirrors D-130-6 ambiguity-throw philosophy: an
  operator who set both selectors misconfigured something; silently picking
  one hides it.
- **Rule 4 trailing slash refused, not normalized** (Q1): the issuer is a
  pinned security constant compared with `===` in `verifyIdToken`; Entra's
  derived issuer never carries one, so refusing only affects generic mode.
  Fail-closed with a named reason beats a runtime `issuer mismatch` that is
  hard to diagnose.
- **Backward compatibility is free**: existing deployments have no
  `OIDC_ISSUER_URL` → rule 6 always fires → identical behavior.
- **Boot log** stays enum-only, extended template: `oidc: mode=secret
  idp=entra|generic` — no URL content in the log (D-130-9 invariant).

## 4. Endpoint acquisition per mode

| Concern | entra mode (today, unchanged) | generic mode |
|---|---|---|
| Authorize URL | built from issuer shape (`/oauth2/v2.0/authorize`) | discovery `authorization_endpoint`; the `issuer.replace(/\/v2\.0$/, '')` rewrite is skipped |
| Token endpoint | discovery (already) | discovery (already) |
| JWKS | discovery (already) | discovery (already) |
| Cert-assertion `aud` | hardcoded `https://login.microsoftonline.com/${tenantId}/oauth2/v2.0/token` | discovery `token_endpoint` (spec-correct per RFC 7523) |
| `tid` tenant pinning (`OIDC_TRUST_TENANT_EMAIL`, server.js) | active | **inactive** — `trustTenantEmail` forced `false` on the config object |

Implementation shape:

- `ensureDisco()` completeness check extends: `authorization_endpoint` is
  required in generic mode (entra mode may keep its current check set).
- **Authorize URL (Q2, locked)**: `buildAuthUrl` fetches discovery first in
  generic mode. The authorize route is never hot; this avoids pre-warm
  ordering hazards. Entra mode keeps building from the issuer shape, so the
  entra wire contract is untouched.
- `buildClientAssertion({ …, aud })` takes `aud` as an explicit injected dep
  (like `now`/`jti` — pure-function contract preserved). Entra mode injects
  its current hardcoded value so the byte-pinned golden bodies in
  `test/oidc-assertion.test.mjs` stay identical; generic mode injects the
  discovery `token_endpoint`.

## 5. Email trust in generic mode

Generic mode = claim-literal: linking/JIT requires `email_verified === true`,
full stop. `OIDC_TRUST_TENANT_EMAIL` is refused (throw) or ignored-with-note
if set alongside a generic selector — implementation picks the simpler of the
two during planning, leaning refuse for symmetry with rule 3.

Docs gain one row: "IdP doesn't set `email_verified`? Fix it at the IdP (map
the claim) — gr8r won't substitute."

## 6. Docs & tests touched

- `docs/DEPLOY.md` + `docs/wiki/en|fr/deploy-sso-oidc.md`: mode table gains a
  generic column; AADSTS error-lookup section scoped to "Entra only"; new
  setup recipes (Google, Okta, Keycloak); note that `OIDC_ISSUER_URL`
  replaces the never-documented TEST-ONLY `OIDC_ISSUER_OVERRIDE`.
- `test/oidc-docs.test.mjs`: doc-contract regexes updated for the new
  sections; existing Entra assertions must keep passing.
- `test/oidc-config.test.mjs`: cases for rules 3–7 (ambiguity throw, shape
  throw, no-oracle rule 7, generic-mode config echo).
- `test/oidc-sso.test.mjs` + `groups-sso` / `domain-admission-sso` tests:
  mock IdP env migrates from `OIDC_ISSUER_OVERRIDE` to `OIDC_ISSUER_URL`;
  generic-mode happy path against the existing mock IdP (already
  discovery-driven).
- `test/oidc-assertion.test.mjs`: golden bodies unchanged for entra mode;
  new generic-`aud` vectors.
- `.env.example`: `OIDC_ISSUER_URL` with the mutual-exclusion warning.

## 7. What explicitly does NOT change

- `oidc_identities` table and linking/JIT logic (issuer+subject keyed —
  already IdP-agnostic).
- All three credential modes; the cert pipeline (parse→validate→x5t) is
  IdP-neutral.
- `verifyIdToken` (iss/aud/exp/nonce chain is standard).
- Any existing deployment's behavior or env — Entra mode is selected by
  absence of the new variable.

## 8. Effort estimate

Code: `oidc.js` ~60–80 lines (selector branch, URL validation, `aud`
threading, disco completeness) + `server.js` a few lines (tid guard).
Tests: 4–6 files touched, ~10–15 new cases + env migration in existing
suites. Docs: 3 files + doc-contract tests.

**~2–3 working sessions total.** The only genuinely risky item is the golden
test discipline around the cert-assertion `aud`; everything else is additive
branching. Real-IdP smoke testing (Google or Keycloak) cannot be fully covered
by the mock IdP and needs one live check before ship.

## 9. Locked decisions (summary)

1. Selector = which variable is filled in: `OIDC_ISSUER_URL` (generic) vs
   `OIDC_TENANT_ID` (entra). No sentinel values.
2. Both set → boot throw (mutual exclusion, D-130-6 style).
3. Generic issuer must be an origin-only `https://` URL; trailing slash
   **refused**, never normalized.
4. Generic endpoints all from discovery; authorize URL fetched inside
   `buildAuthUrl` (no pre-warm).
5. Cert-assertion `aud` injected as a dep; entra mode injects the current
   hardcode (goldens byte-frozen), generic mode injects discovery
   `token_endpoint`.
6. `OIDC_TRUST_TENANT_EMAIL` is entra-only; generic mode is claim-literal.
7. `OIDC_ISSUER_OVERRIDE` deleted; mock IdP uses `OIDC_ISSUER_URL`.
8. Boot log: `oidc: mode=<mode> idp=entra|generic` (enum template only).

## 10. Appendix — concrete examples (what lands in each file when implemented)

### 10.1 `.env.example` — replacement for the Entra SSO block (lines 159–201)

```bash
# ---- Single sign-on (optional) ----
# SSO turns on only when OIDC_ENABLED=true AND OIDC_CLIENT_ID is present
# AND exactly ONE IdP selector is filled in:
#   OIDC_TENANT_ID   -> Microsoft Entra mode (issuer derived from the tenant)
#   OIDC_ISSUER_URL  -> generic OIDC mode (any standard provider)
# Both selectors set -> boot refusal (fail-closed). Neither -> SSO off.
#
# Credential modes (both IdP modes): the credential variable only SELECTS
# the token-endpoint auth mode — it is not required for activation:
#   no credential                             -> pkce (default; IdP must
#     allow public client / PKCE flows)
#   OIDC_CLIENT_SECRET(+_FILE)                -> secret
#   OIDC_CLIENT_CERT(+_FILE) + OIDC_CLIENT_KEY(+_FILE) -> cert
# SECRET and CERT together, CERT without KEY, or an inline var + its _FILE
# both set -> boot refusal. A _FILE key must be owner-only 0600.
# Full walkthrough in DEPLOY.md, section "Optional: single sign-on (OIDC)".
#
# Redirect URI to register at your IdP (all modes):
#   https://<PRJSTUDIO_HOST>/api/auth/oidc/callback
OIDC_ENABLED=false
# --- Microsoft Entra: fill OIDC_TENANT_ID, leave OIDC_ISSUER_URL empty ---
# Entra portal: App registration -> Accounts in this org only -> copy the
# Directory (tenant) ID and Application (client) ID.
OIDC_TENANT_ID=
# --- Generic OIDC (Google / Okta / Keycloak / Authentik / Auth0 ...):
# fill OIDC_ISSUER_URL, leave OIDC_TENANT_ID empty. Must be an origin-only
# https:// URL with no path, query or trailing slash. Examples:
#   Google:   https://accounts.google.com
#   Okta:     https://<your-org>.okta.com
#   Keycloak: https://idp.example.com/realms/<realm>
#   Authentik: https://auth.example.com/application/o/<app-slug>
OIDC_ISSUER_URL=
OIDC_CLIENT_ID=
# pkce mode (default): leave all credential vars unset.
# secret mode: set OIDC_CLIENT_SECRET (or OIDC_CLIENT_SECRET_FILE) to the
# secret VALUE (not the Secret ID).
# cert mode: set OIDC_CLIENT_CERT + OIDC_CLIENT_KEY (or their _FILE variants;
# the key file must be owner-only 0600). cert mode in generic mode uses the
# discovery token endpoint as the client-assertion audience.
OIDC_CLIENT_SECRET=
# OIDC_CLIENT_SECRET_FILE=
# OIDC_CLIENT_CERT=
# OIDC_CLIENT_CERT_FILE=
# OIDC_CLIENT_KEY=
# OIDC_CLIENT_KEY_FILE=
# true = password sign-in is closed; the SSO button becomes the only door.
# Fully reversible: clear it and restart, password sign-in resumes.
OIDC_SSO_ONLY=false
# ENTRA MODE ONLY. true = a pinned-tenant member's email is trusted without
# the Azure AD `email_verified` claim (work/school tokens omit it). Guests
# (acct=1 or an external idp claim) always need the literal claim. Ignored
# in generic mode: there the `email_verified` claim must be true — if your
# IdP omits it, map/set the claim at the IdP. Set true only when Entra SSO
# logins fail with the generic "Sign-in with Microsoft failed" error.
# See docs/DEPLOY.md -> Linking policy for the full decision table.
OIDC_TRUST_TENANT_EMAIL=false
# Default "openid profile email"; rarely needs changing.
OIDC_SCOPES=
```

### 10.2 DEPLOY.md / wiki — section header and recipe skeletons

Section renamed "Optional: single sign-on (OIDC)" with two subsections:
"Microsoft Entra" (the current content, unchanged) and "Generic OIDC
providers" (new). New content sketch:

```markdown
### Generic OIDC providers (Google, Okta, Keycloak, Authentik, Auth0…)

1. Create an OIDC application at your provider. Google: OAuth client ID,
   type "Web application". Keycloak: Clients -> create, enable "Client
   authentication" for secret/cert mode. Okta: Applications -> Create new
   integration, "OIDC - Web" or "OIDC - Native" (pkce).
2. Register the redirect URI exactly:
   https://<PRJSTUDIO_HOST>/api/auth/oidc/callback
3. Copy the issuer URL (the value your provider publishes in its
   .well-known/openid-configuration, without a trailing slash) into
   OIDC_ISSUER_URL, and the client ID into OIDC_CLIENT_ID.
4. Set OIDC_ENABLED=true and restart. The boot log line reads
   `oidc: mode=<mode> idp=generic`.

Behavior differences vs Entra mode:

- The `email_verified` claim must be true in tokens for linking and JIT
  provisioning — gr8r does not substitute trust in generic mode. Google
  always sets it; Keycloak/Authentik usually do; if yours does not, map
  the claim at the provider.
- OIDC_TRUST_TENANT_EMAIL has no effect (Entra-only).
- The AADSTS error-code lookup table below applies to Entra only; for
  generic providers, read the generic `oidc fetch failed: <status>` line
  and the provider's own token-endpoint error documentation.
```

### 10.3 Doc-contract test expectations (test/oidc-docs.test.mjs)

New assertions to add when implemented:

- DEPLOY.md contains `OIDC_ISSUER_URL` with the mutual-exclusion sentence
  ("Both selectors set" / "boot refusal").
- DEPLOY.md generic section mentions "email_verified" and the no-substitute
  rule.
- `.env.example` contains both selector variables and the Google/Keycloak
  issuer examples.
- Existing Entra assertions (lines 109–227 area) keep passing unchanged.
