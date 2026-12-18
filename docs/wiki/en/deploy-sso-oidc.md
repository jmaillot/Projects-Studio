---
title: SSO / OIDC (Three-Mode Operator Guide)
section: developer-guide
order: 3
lang: en
slug: deploy-sso-oidc
---

<!-- Derived from docs/DEPLOY.md §5 (single sign-on, OIDC operator surface, Entra group mapping); canonical lives there, any divergence is a defect in this page. -->

# SSO / OIDC (Three-Mode Operator Guide)

The app can delegate sign-in to a Microsoft Entra (Azure AD) tenant **or any standard
OIDC provider** via OpenID Connect.
Users then click **Continue with Microsoft** (Entra) or the localized neutral
**Continue with SSO** (any generic provider) on the sign-in page and any invitation
surface; the button appears **only** when the server config below is complete — nothing
is rendered from a client-side guess. This mode disclosure lives in the documentation and
the boot log only — never in the UI.

![The sign-in card with the Microsoft button, with two numbered callouts](assets/deploy-sso-oidc.png)

1. **Continue with Microsoft** (Entra) / **Continue with SSO** (generic providers) — the SSO door. It renders only when
   `OIDC_ENABLED` and one complete identity selector are present; a partial
   config leaves the page exactly as it was.
2. **Sign in** — the password door. Under `OIDC_SSO_ONLY=true` it disappears
   entirely, along with the fields above it, and the Microsoft button is the
   only way in.

## Choosing a mode

The token-endpoint authentication runs in exactly one of three
mutually exclusive modes, resolved once at boot from the environment (`oidc.js`
`readConfig()` — boot-resolved and boot-frozen; a restart is required for any change):

- **`pkce` — the documented default for self-hosters.** No credential at all: no secret,
  no certificate, nothing to rotate or leak. The Entra app is registered as a public
  client and the redirect-URI allowlist becomes the primary security boundary.
  ⚠️ **Real-tenant caveat (confirmed live, 2026-12-01):** pkce-only is **not guaranteed to
  work on every Entra tenant**. Some tenants reject the credential-less token redemption
  with `AADSTS7000218` even with *Allow public client flows* = Yes — e.g. when the redirect
  URI is registered under the **Web** platform (which forces confidential redemption;
  custom `https://` URIs cannot move to the Mobile/desktop platform), or where tenant
  policy simply demands a credential. Entra's sign-in logs may still record the
  interactive leg as success while the token POST fails. **If 7000218 persists after
  verifying the toggle, fall back to `secret` or `cert` mode** — both send a credential
  and are unaffected. pkce's invariant guarantees (no credential material, fresh
  verifier per attempt) remain fully tested against the mock IdP regardless.
- **`secret`** — for confidential-client deployments that prefer a client secret.
- **`cert`** — for deployments whose security policy mandates certificate credentials
  (`private_key_jwt`: Projects Studio signs the client assertion with the private key).

The credential environment variable only **selects** the mode — it is never required to
activate SSO.

## Activation rule

SSO turns on only when `OIDC_ENABLED=true` **and** exactly one identity selector is set —
`OIDC_TENANT_ID` (Microsoft Entra) or `OIDC_ISSUER_URL` (any standard OIDC provider).
Setting both stops the boot with a named `oidc:` refusal (fail-closed); setting neither
leaves SSO off. `OIDC_CLIENT_SECRET` is NOT part of the activation set: with a valid
selector alone the app runs in `pkce` mode. A partial selector is treated exactly like a
disabled one — the routes answer a plain 404 and reveal nothing (fail-closed, no-oracle).
`OIDC_CLIENT_ID` is required in every mode.

## Boot-time validation (fail-closed)

Ambiguous configuration stops the boot with a named `oidc:` error before any traffic is
served — the boot log is the validation surface:

- `OIDC_CLIENT_SECRET` and `OIDC_CLIENT_CERT` both set → `oidc: ambiguous config — …
  exactly one credential mode allowed`
- `OIDC_CLIENT_CERT` set without `OIDC_CLIENT_KEY` → `oidc: ambiguous config — … the
  client-assertion pair is incomplete`
- an inline var and its `_FILE` variant both set → `oidc: ambiguous config — … exactly
  one credential source allowed`
- a `_FILE` key file not owner-only (mode 0600), an unreadable or empty `_FILE` target,
  or an invalid cert/key pair (expired cert, non-RSA or <2048-bit key, cert/key
  mismatch) → refused with a named reason; the boot exits
- `OIDC_ENABLED=true` with an empty `APP_URL` → a named `oidc:` refusal naming
  `OIDC_ENABLED` and `APP_URL` (exit 1, before any traffic is served): the OIDC
  `redirect_uri` is built from `APP_URL`, so it must be non-empty; the callback to
  register at the IdP is the exact `${APP_URL}/api/auth/oidc/callback`

## Azure Portal app registration (common to every mode)

Entra admin center → Applications → App registrations → New registration:

1. Name the app, select _Accounts in this organizational directory only_ (single tenant).
2. Platform **Web**, redirect URI: `https://<your-host>/api/auth/oidc/callback` — this
   exact path, HTTPS, no trailing slash. When `APP_URL` is set, the redirect URI to
   register is the exact `${APP_URL}/api/auth/oidc/callback`; `APP_URL` is mandatory
   whenever OIDC is enabled (the boot refuses to start without it). **Note:** the Web
   platform is the only one that
   accepts a custom `https://` URI (Mobile/desktop rejects it) — see the pkce caveat
   above for what that implies on strict tenants.
3. Copy the Directory (tenant) ID and Application (client) ID from the overview page
   into `OIDC_TENANT_ID` / `OIDC_CLIENT_ID`.

Then the per-mode step:

**pkce mode:** App registration → Authentication → **Allow public client flows** = **Yes**.
With a public client there is no shared secret to protect, so the **redirect-URI
allowlisting is the primary boundary** — register only the exact callback URL above and
remove any unused redirect URIs. Set no credential variable in `.env`.

**secret mode:** Certificates & secrets → New client secret → copy the **value** (not the
secret ID) into `OIDC_CLIENT_SECRET`.

**cert mode:** Certificates & secrets → Certificates → Upload certificate: upload the
certificate's **public part** (.cer). The private key never leaves the server — it rides
`OIDC_CLIENT_KEY` (or `OIDC_CLIENT_KEY_FILE`, which must be owner-only 0600). Projects Studio sends
the assertion thumbprint as `x5t#S256` (the SHA-256 of the certificate DER) and requires
an RSA key of at least 2048 bits whose SPKI digest matches the certificate — the boot
validation above refuses anything else. Set `OIDC_CLIENT_CERT` and `OIDC_CLIENT_KEY` in
`.env`.

## Every operator `OIDC_*` variable

Defaults verified against `oidc.js` `readConfig()`; configuration is boot-frozen — every
change requires a container restart:

| Variable | Modes | Default | Effect |
|----------|-------|---------|--------|
| `OIDC_ENABLED` | all | `false` | Master switch: `false` → SSO off, routes answer 404 |
| `OIDC_TENANT_ID` | Entra selector | — (one selector required) | Entra tenant GUID; the Entra selector. Exactly one of `OIDC_TENANT_ID` / `OIDC_ISSUER_URL` is required — both → boot refusal, neither → SSO off (no-oracle) |
| `OIDC_ISSUER_URL` | generic selector | — (one selector required) | Generic issuer URL; the generic selector. Set **or** `OIDC_TENANT_ID`, never both (both → boot refusal) |
| `OIDC_CLIENT_ID` | all | — (required) | Application (client) ID; missing → SSO off (no-oracle) |
| `OIDC_CLIENT_SECRET` (+`_FILE`) | selects `secret` | — | Presence (trimmed non-empty) → mode `secret`; inline + `_FILE` both set → boot refusal |
| `OIDC_CLIENT_CERT` (+`_FILE`) | selects `cert` | — | Presence → mode `cert`; requires `OIDC_CLIENT_KEY` or boot refusal. `\n` escapes in single-line values are un-escaped for PEM convenience |
| `OIDC_CLIENT_KEY` (+`_FILE`) | `cert` only | — | RSA ≥2048 private key, must pair with the cert (SPKI digest); `_FILE` must be owner-only 0600; invisible (ignored) in `secret`/`pkce` modes |
| `OIDC_SSO_ONLY` | all | `false` | `true` → password sign-in path closed (`/api/auth/login` answers 404); reversible |
| `OIDC_SCOPES` | all | `openid profile email` | Overrides the requested scope string |
| `OIDC_TRUST_TENANT_EMAIL` | Entra only | `false` | `true` → pinned-tenant members substitute for `email_verified` (see the Entra linking policy); ignored in generic mode |

## Generic OIDC providers (Google, Okta, Keycloak, Authentik)

Set exactly one identity selector: `OIDC_ISSUER_URL` is the selector for every
non-Entra provider. The button label is provider-aware: generic providers show the
localized neutral **Continue with SSO** with a key icon (Entra keeps **Continue with
Microsoft**) — driven by the boot-frozen `oidcIdp` enum from `/api/config`; mode
disclosure itself stays documentation/boot-log-only.

- **Claim-literal linking.** The id_token must carry `email_verified` as the JSON boolean
  `true`; missing, `false`, the string `"true"` or `1` never link or provision. Fix it at
  the IdP.
- **`OIDC_TRUST_TENANT_EMAIL` has no effect** in generic mode — it is an Entra-only flag.
- **Groups resolve UNMAPPED:** group-to-workspace mapping stays Entra-only in v3.18. The
  mapping pass is gated on the configured IdP enum (`idp === 'entra'`), never on claim
  shape — GUID-shaped generic claims can never grant (Phase 142).
- **The AADSTS table is Entra-only;** a generic provider surfaces no IdP detail.

The canonical per-provider recipes (client type, redirect URI, issuer, mode and the
Authentik `email_verified` mapping) live in `docs/DEPLOY.md` → `Generic OIDC providers`
→ the `##### Google`, `##### Okta`, `##### Keycloak` and `##### Authentik` headings.

## Why PKCE always

Projects Studio sends the PKCE `code_verifier` on every token exchange in all
three modes — it is not a fourth mode but a constant layer: `pkce` mode carries only the
verifier, while `secret` and `cert` modes add their credential on top of it. A fresh
verifier is generated for every login attempt (S256 challenge), which protects the
authorization code even if it is intercepted — the alignment is with RFC 9700 and the
OAuth 2.1 draft, which require PKCE for authorization-code clients. Microsoft recommends
PKCE even when a client secret is used; Projects Studio simply never turns it off.

## Single-process flow state (multi-instance limitation)

The OIDC flow state is in-memory
per process — the login flow state is in-memory and single-process by design (an operator
can confirm this from the `oidc:` boot line). Multi-instance deployments (replicas behind a
load balancer)
must pin each user's login flow to a single instance — sticky sessions or a shared-state
strategy — otherwise a callback that lands on a different instance than the one that
issued the login (or a mid-login restart) fails with a generic error redirect to
`/login?sso=error`.

## SSO-only mode (`OIDC_SSO_ONLY=true`)

The password sign-in path is closed —
`/api/auth/login` answers a plain 404 with no explanation, and the login page shows only
the Microsoft button. The 2FA, logout and session endpoints keep working. The mode is
fully **reversible**: clear `OIDC_SSO_ONLY` and restart; every account keeps its password
credential intact and password sign-in resumes with no data loss.

After restarting the container, run one real sign-in with an IdP account as a smoke
test — the authorize → IdP → callback round-trip is the one check that cannot be
verified without a real provider.

## Linking policy — verified email required

SSO only links an existing account,
JIT-provisions a new one, or auto-accepts a pending invitation when the IdP token carries
`email_verified: true`. Fail closed: tokens without a verified email get the generic SSO
error — no account is created, linked, or reconciled. Once an identity has been linked,
repeat sign-ins resolve to the same account without re-checking the claim.

**Azure AD work/school tenants:** their tokens routinely omit `email_verified` entirely,
which fail-closed blocks linking AND JIT provisioning for genuine tenant members. Set
`OIDC_TRUST_TENANT_EMAIL=true` to substitute the tenant pin for the claim: the substitution
applies to **pinned-tenant members only** (the token's `tid` matches your configured
`OIDC_TENANT_ID`, non-guest shape) and covers both account linking and JIT provisioning.

**Guest carve-out:** guest accounts (Microsoft `acct=1`) and external-IdP identities
(`idp` claim present and different from your issuer) **always** require the literal
`email_verified: true` claim — the flag never applies to them. Fix guests at the IdP by
verifying their mail, not with app config.

## Diagnosing a failed exchange

Projects Studio surfaces **no** IdP error detail anywhere — every
failure funnels to the generic `/login?sso=error` marker and the UI shows only
"Sign-in with Microsoft failed". The AADSTS codes below therefore appear only on the
IdP side / in server logs; look one up (with its trace/correlation ID) at
`https://login.microsoftonline.com/error?code=<code>`. Semantics per Microsoft Learn's
official error-code reference; ordered by failure point (boot → exchange → linking).

| Symptom | Cause | Fix |
|---------|-------|-----|
| Boot refuses to start with `oidc: ambiguous config — …` | Two credential modes at once (`SECRET` + `CERT`), `CERT` without `KEY`, or an inline var + its `_FILE` both set | Keep exactly one credential mode in `.env`, restart |
| AADSTS7000218 — request body must contain `client_assertion` or `client_secret`, in `pkce` mode | The Entra app registration is not a public client — Entra expects a credential Projects Studio deliberately does not send (mode mismatch) | Set **Allow public client flows** = Yes on the app registration |
| AADSTS700025 — client is public, so neither `client_assertion` nor `client_secret` should be presented | A public client is presenting a credential: a stale `OIDC_CLIENT_SECRET` still set in `pkce` mode, or the wrong public-client setting in `secret` mode | Remove the stale credential from `.env` and restart, or fix the Entra public-client setting |
| AADSTS50148 — `code_verifier` doesn't match `code_challenge` (PKCE) | PKCE mismatch — this should never occur with Projects Studio's freshly generated S256 pair | Treat as a bug symptom: file an issue with the trace ID |
| AADSTS7000215 — invalid client secret provided | The wrong secret **value** was copied (copying the Secret-ID instead of the value is the classic error) | Copy the secret's **value** into `OIDC_CLIENT_SECRET`, restart |
| AADSTS7000222 — the provided client secret keys are expired | The Entra client secret expired | Rotate the secret (runbook below) |
| AADSTS700027 — client assertion failed signature validation | `cert` mode: the assertion signature is invalid — cert/key mismatch or the wrong certificate uploaded to Entra | Verify the uploaded Entra certificate is the pair of the key in `OIDC_CLIENT_KEY`, restart |
| "Sign-in with Microsoft failed" (generic error) for a real tenant user | Azure AD work/school token omits `email_verified` | Set `OIDC_TRUST_TENANT_EMAIL=true` (pinned tenant, non-guest) |
| Guest sign-in fails with the generic error | Guests/external-IdP identities always need the literal `email_verified: true` claim | Verify the guest's email at the IdP — the flag does not cover guests |
| Still failing with the flag set | Issuer/tenant pinning mismatch (`tid` ≠ `OIDC_TENANT_ID`, or a non-guest external `idp` claim) | Check `OIDC_TENANT_ID` matches the token's `tid`; verify no `idp` claim makes the identity guest-shaped |
| One user fails sign-in where another succeeds | Azure AD omits the optional `email` claim for that user's token, so `email_verified` linking fails closed | Azure portal → App registration → Token configuration → Add optional claim → `email` |

**AADSTS7000218 can survive the toggle.** The row above says to set **Allow public
client flows** = Yes, and sometimes that is not enough. When the redirect URI is
registered under the **Web** platform, Entra treats redemption as confidential
regardless of the toggle, and its interactive leg still logs "success" while the token
POST fails. Confirmed live on 2026-12-01: the callback logged
`AADSTS7000218 (invalid_client)` with the toggle already set.

If the toggle is already Yes and you still see 7000218:

1. Reopen Authentication and confirm the toggle actually saved.
2. Allow a few minutes for propagation.
3. If it persists, the tenant is enforcing confidential redemption for this app — fall
   back to `secret` or `cert` mode, which send a credential and are unaffected.

The pkce wire format itself is byte-pinned and verified against a mock IdP, so the
failure is environment-side, not a Projects Studio bug.

## Credential rotation

Configuration is boot-frozen — every change below requires a container restart
(`docker compose up -d`), and Entra allows overlapping credentials during the window, so
rotation is zero-downtime when done in this order.

### Secret rotation

1. In Entra (Certificates & secrets → New client secret), create a new secret and copy
   its **value**.
2. Update `OIDC_CLIENT_SECRET` in `.env` and restart the container.
3. Only after a successful real sign-in, remove the old secret in Entra (or let it
   expire).

Entra accepts both secrets during the overlap and Projects Studio uses only the one in
`.env`, so users see no interruption.

### Cert rotation

1. Generate a new RSA ≥2048 cert/key pair and upload the new certificate's public part
   in Entra.
2. Update `OIDC_CLIENT_CERT` / `OIDC_CLIENT_KEY` (or their `_FILE` paths) and restart.
3. After a successful real sign-in, remove the old certificate in Entra.

Projects Studio validates the new pair at boot, so a bad pair refuses the boot rather
than causing a mid-day outage.

### pkce mode

Nothing to rotate — that is the point of the default.

## Smoke-test checklist

From an empty config to a working sign-in:

1. `cp .env.example .env` (or edit your existing `.env`) and fill one identity selector
   (`OIDC_TENANT_ID` or `OIDC_ISSUER_URL`) and `OIDC_CLIENT_ID`; set `OIDC_ENABLED=true`.
   Add the credential for the mode you chose
   (`OIDC_CLIENT_SECRET`, or `OIDC_CLIENT_CERT` + `OIDC_CLIENT_KEY`) — or leave all
   credential vars unset for `pkce` mode. Leave `OIDC_SSO_ONLY=false` for the first test
   so password sign-in still works as a fallback.
2. In your IdP console, make sure the redirect URI
   `https://<your-host>/api/auth/oidc/callback` is registered.
3. Rebuild and restart — the image must contain the new `oidc.js` module:

   ```sh
   docker compose up -d --build
   ```

4. Sanity checks before signing in:
   - `docker compose logs projects` — the server must boot with **no** `ERR_MODULE_NOT_FOUND`
     for `oidc.js` (that error means the runtime image predates the fix or the build cache
     is stale: `docker compose build --no-cache projects`).
   - `curl -s https://<your-host>/api/config | grep oidc` — must show `"oidcEnabled":true`.
5. Open `https://<your-host>/login` — the **Continue with SSO** button must be
   visible (generic provider: neutral key-icon label, not the Microsoft one).
   Click it: you should be redirected to your IdP's sign-in page, sign in
   with an IdP account, and land back in the app as a signed-in user.
6. Negative check: with `OIDC_ENABLED=false` (or the identity selector blank —
   `OIDC_TENANT_ID` for Entra, `OIDC_ISSUER_URL` otherwise), the button must disappear and
   `/api/auth/oidc/start` must answer 404 after a restart.

## Entra group mapping

Group-to-workspace mapping is configured **in the app**, not through environment
variables: operators manage the mapping table on the **/governance** page. Each row ties
one Entra group to one workspace and a role. Save-time validation refuses malformed
GUIDs, unknown workspace IDs and invalid role tokens with a keyed error — nothing half
valid ever reaches the database.

**ApplicationGroup claim prerequisites.** The Entra side must be configured before any
mapping can match:

- Set the app registration's manifest property `groupMembershipClaims` to
  `"ApplicationGroup"` (Entra admin center → App registrations → your app → Manifest).
  In this mode the `groups` claim carries **only** the groups explicitly assigned to the
  app (Enterprise applications → your app → Users and groups → Add user/group).
- The claim arrives as **Object-ID GUIDs**. The app matches mappings by GUID, never by
  the group's display name — a display label is opaque and is never guessed client-side.
- **Copy the group's GUID for the mappings form:** Entra admin center → Identity →
  Groups → your group → Overview → copy **Object ID**. That GUID is exactly the value
  pasted into the /governance mappings form.
- ApplicationGroup membership is **direct**: the claim lists groups assigned to the app,
  with no app-side nesting resolution. A user inside a group that contains an assigned
  group does not inherit the mapping. If you need transitive membership instead, the
  alternative is `groupMembershipClaims = "SecurityGroup"` — but that emits every group
  the user belongs to and makes the overage limit below far easier to hit.

**When the groups claim is too large (overage).** A token carries at most ~200 group
GUIDs. Beyond that limit Microsoft Entra omits the `groups` claim entirely and replaces
it with an `_claim_names` overage pointer. The app detects this and treats the sign-in as
**unmapped**: no grants, no removals, the login itself succeeds, and a warning is logged.
The user keeps whatever memberships and roles they already had.

Resolving overage server-side requires a Microsoft Graph fallback
(`getMemberObjects` via client-credentials). A recipe exists in
`.planning/research/STACK.md` (§ claims ingestion / overage); it is **documentation
only** — the fallback is not implemented, and ApplicationGroup mode is the recommended
posture precisely because it sidesteps the limit.

**Dead mappings — runbook.** A mapping goes dead when the Entra group it points at is
deleted, or the workspace ID it targets disappears. Dead rows do not break sign-in; they
surface in two places:

1. The **/governance** page shows a warning section listing every dead mapping (the
   section is hidden entirely when there are none).
2. The boot log prints a warning naming the same rows.

The warning card is display-only. Cleanup is done where the mappings live: open the
group-mapping editor on /governance and remove the dead row, or re-point it at the
correct workspace if the target merely moved.

**Old URLs after a slug rename.** Renaming a workspace's slug (governance page → edit →
save; a slug change is destructive and requires explicit confirm) changes the workspace's
URL. The old address `https://<host>/w/<old-slug>` then answers **404 permanently —
there is no redirect**. Users reach the renamed workspace via the new slug, which every
operator can look up on the /governance page. Bookmarks and links to the old slug stay
dead by design; nothing is rendered from a client-side guess about where the old slug
"meant" to go.
