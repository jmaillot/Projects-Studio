---
id: SEED-261130-oid
title: OIDC token endpoint auth modes (PKCE / client secret / client certificate)
status: shipped (milestone v3.16, Phases 130–133 — release 2026-12-01; proof: milestones/v3.16-ROADMAP.md, v3.16-phases/130..133, 146-VERIFICATION.md)
planted: 2026-11-30
trigger_when: the next milestone includes OIDC/SSO or auth work
scope: medium — three mutually exclusive token-endpoint auth modes for Entra ID OIDC
---

# OIDC token endpoint auth: three modes — PKCE (secret-less), client secret, client certificate

source: user discussion (session 2026-11-30, v3.15 ongoing — deferred to next milestone; owner-confirmed planned-next at v3.15 close)
area: auth / oidc

## Goal

Support three mutually exclusive token-endpoint authentication modes for the
Entra ID OIDC SSO, so a self-hosting admin can run **without any secret or
certificate**:

1. **PKCE (public client, no credential)** — documented default. No secret,
   no cert, nothing to rotate or leak. App registered as public client.
2. **Client secret** (confidential, current behavior) — for deployments
   that prefer it.
3. **Client certificate** (private_key_jwt) — for customers whose security
   policy mandates certs.

## Design decisions (from the discussion)

- **PKCE is always sent, in all three modes.** It is NOT a fourth mode — it
  is a constant layer. Microsoft recommends PKCE even with a secret. Modes
  become: pkce-only, secret+pkce, cert+pkce. Never regress the secret-less
  path.
- Mode resolution in `readConfig()` (oidc.js): read all three optional vars,
  resolve exactly one mode:
  - `OIDC_CLIENT_SECRET` set → `mode: 'secret'`
  - `OIDC_CLIENT_CERT` (PEM or path) → `mode: 'cert'`
  - neither → `mode: 'pkce'` (public client)
  - both set → refuse / disable with clear log (fail-closed, per D-02
    no-oracle pattern). Ambiguous config is worse than missing config.
- Token POST body is the only fork:
  - secret: `client_secret` in body (current, oidc.js ~line 218, D-01).
  - cert: `client_assertion_type=urn:ietf:params:oauth:client-assertion-type:jwt-bearer`
    + `client_assertion` = small JWT signed RS256 with the cert's private
    key; iss/sub = client_id, aud = token endpoint, exp ~5 min, `x5t` =
    cert SHA-1 thumbprint (must match cert uploaded in Entra app
    registration). Hand-rolled signer consistent with existing
    no-JWT-library pattern (see `verifyIdToken`).
  - pkce: no credential fields, only `code_verifier` (already implemented:
    `pkcePair()` exists; verifier currently rides the secret-mode POST).
- Group claims orthogonal: user already has Entra group assignment on the
  app + group mapping inside gr8r. Watch the `groups` claim overage trap
  (>150 groups → `hasgroups` fallback) — consider app roles as the more
  robust alternative, but that is a separate discussion.

## Implementation sketch

- `readConfig()`: mode resolver (one more branch, same fail-closed shape).
- One client-assertion builder for cert mode (RS256 via node:crypto).
- Switch in token POST body assembly.
- Config surface: document the three env-var alternatives; validation
  message "set exactly one of: nothing (PKCE), OIDC_CLIENT_SECRET,
  OIDC_CLIENT_CERT".
- Docs: describe that PKCE is always used; secret/cert are additive
  token-endpoint credentials on top of it. PKCE mode = documented default
  for self-hosters (nothing to rotate).
- Entra admin docs: PKCE mode requires "Allow public client flows" = Yes
  and strict redirect-URI allowlisting (it becomes the primary boundary);
  cert mode requires uploading the cert public part to the app registration.

## Sizing

~15 lines for pkce-only support (mostly already there); mode resolver +
assertion builder + docs are the bulk. No change to login flow, claims,
group mapping.

## Post-implementation discharge (Phase 133)

Checklist materialized at discharge time (D-133-7): the item set below is the
research's SEED Discharge Map, one checkbox per item, each ticked with a
pointer to where it landed.

- [x] Three-mode env-var alternatives / validation message → docs/DEPLOY.md
      "Choosing a mode" framing + env-var matrix + "Boot-time validation
      (fail-closed)" ambiguity list (boot throws ARE the validation surface)
- [x] PKCE always sent, modes additive → docs/DEPLOY.md "Why PKCE always"
      rationale paragraph (verifier in every mode, fresh per attempt, RFC 9700)
- [x] PKCE = documented default for self-hosters, nothing to rotate →
      docs/DEPLOY.md choosing-a-mode framing + "Credential rotation" pkce row
- [x] Entra setup: PKCE mode "Allow public client flows" = Yes + strict
      redirect-URI allowlisting → docs/DEPLOY.md per-mode setup checklist,
      pkce branch
- [x] Entra setup: cert mode = upload cert public part → docs/DEPLOY.md
      per-mode setup checklist, cert branch (x5t#S256 = SHA-256 of cert DER)
- [x] Settings/validation messaging → `oidcMode` on /api/config (133-01) +
      ssoModeHint() mode-aware sign-in copy in src/pages/auth.js + 5 locales
- [x] Fail-closed rules → docs/DEPLOY.md activation-rule rewrite (enabled =
      ENABLED + tenant + clientId, credential only selects mode) + merged
      AADSTS diagnosis table; enforced by test/oidc-gates.test.mjs (133-02)
      and pinned by test/oidc-docs.test.mjs (133-03)
