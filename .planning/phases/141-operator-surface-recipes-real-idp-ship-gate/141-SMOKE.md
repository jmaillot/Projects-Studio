---
status: awaiting-owner-run
phase: 141
providers: [google, authentik]
verdict: pending
---

# Phase 141 — Live smoke evidence (VERIFY-02)

Owner-run evidence artifact for the real-IdP ship gate. The agent wrote this checklist and
will audit it afterwards; **the owner performs every step and replaces every bracketed
placeholder cell with what was actually observed**. No cell may be pre-filled with a guessed value, and a
PASS is accepted only when both provider blocks are complete.

Recipes (client creation, issuer shape, mode, claim mapping) are canonical in
`docs/DEPLOY.md` → `Optional: single sign-on (OIDC)` → `Generic OIDC providers` → the
`##### Google` and `##### Authentik` subsections. This file never duplicates them.

## Redaction rules (read before you paste)

Never record any of the following in this file:

- client secrets (`OIDC_CLIENT_SECRET`), private keys, certificate material;
- session cookies or any cookie value;
- the raw id_token string;
- a full `sub` or `email` value — record **prefix + length** only, e.g.
  `sub: "104…(28 chars)"`, `email: "alice…(17 chars)"`.

Always record: `iss`, `aud` (the client ID is non-secret), the JSON **type** of
`email_verified` (`boolean` vs `string` — only the boolean `true` links), the `exp` shape,
the discovery `issuer` string, the boot log line, the app base URL, and the outcome.

> **A pasted secret is a leaked secret.** This file is committed to git history; rotating a
> credential after committing it does not un-commit it. If a secret ever lands here, stop,
> do not commit, rotate the credential, and redact the value first.

## What this proves, and what it does not

- A green `node --test` run proves the documentation contracts only. **VERIFY-02 is
  satisfied only by the recorded fields in this file, for both providers** — a test run is
  never a substitute, and an empty issuer or token field leaves the gate unsatisfied
  regardless of test status.
- Browser-only, attested rather than machine-verified: the interactive IdP sign-in itself,
  the resulting session cookie, the claim that the SSO button appears only when config is
  complete, and that `prompt=select_account` is harmless on each provider. Everything else
  (boot line, discovery issuer, config probe, token claims) is captured here verbatim.
- **Location rule:** this artifact lives in the phase directory. A copy under `docs/` would
  trip the WIKI-01 triage gate and is forbidden.

## Pre-flight

Run these before creating or booting anything; paste the printed values verbatim (quotes,
trailing slash and all). The discovery `issuer` must equal the configured
`OIDC_ISSUER_URL` byte-for-byte.

### Google discovery

```sh
curl -s https://accounts.google.com/.well-known/openid-configuration | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>{const d=JSON.parse(s);console.log(JSON.stringify({issuer:d.issuer,methods:d.token_endpoint_auth_methods_supported,pkce:d.code_challenge_methods_supported},null,2))})'
```

| Item | Recorded value |
|------|----------------|
| Date/time (UTC) | [[FILL: e.g. 2026-12-03T14:02:00Z]] |
| Printed issuer (byte-exact) | [[FILL: paste the printed issuer string]] |
| `token_endpoint_auth_methods_supported` | [[FILL: paste the printed array]] |
| `code_challenge_methods_supported` | [[FILL: paste the printed array]] |

### Authentik discovery

```sh
curl -s "$OIDC_ISSUER_URL/.well-known/openid-configuration" | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>console.log(JSON.stringify(JSON.parse(s).issuer)))'
curl -s -o /dev/null -w '%{http_code}\n' "$OIDC_ISSUER_URL//.well-known/openid-configuration"
```

| Item | Recorded value |
|------|----------------|
| Date/time (UTC) | [[FILL: e.g. 2026-12-03T14:40:00Z]] |
| Printed issuer (byte-exact) | [[FILL: paste the printed issuer string, trailing slash included if present]] |
| Doubled-slash HTTP status | [[FILL: e.g. 404]] |
| Notes | [[FILL: anything unusual, e.g. redirect or version banner]] |

With the 141-01 discovery-join fix in place, the doubled-slash probe is informational only
and never gates the run (D-141-14 supersedes the Wave-0 probe).

## Google (secret mode)

Recipe: `docs/DEPLOY.md` → `Generic OIDC providers` → `Google`. Web application client,
`secret` mode, issuer `https://accounts.google.com`.

**Redirect-URI trap:** register the **exact origin you type in the browser** plus
`/api/auth/oidc/callback`. `http://localhost:<port>` and `http://127.0.0.1:<port>` are
different allowlist strings, and `APP_URL` overrides the request origin when set.

### Environment

| Field | Recorded value |
|-------|----------------|
| Date/time (UTC) | [[FILL: when the sign-in was completed]] |
| Operator initials | [[FILL: e.g. JM]] |
| App base URL (exact origin typed in the browser) | [[FILL: e.g. http://localhost:3000]] |
| Registered redirect URI at Google | [[FILL: <app base>/api/auth/oidc/callback]] |
| Mode | `secret` |
| Non-secret `OIDC_*` set | [[FILL: OIDC_ENABLED, OIDC_ISSUER_URL, OIDC_CLIENT_ID, OIDC_CLIENT_SECRET (present, value withheld), OIDC_SCOPES …]] |

### Evidence

| Field | Recorded value |
|-------|----------------|
| Issuer configured (`OIDC_ISSUER_URL`) | `https://accounts.google.com` |
| Discovery `issuer` (byte-exact) | [[FILL: paste the pre-flight printed issuer verbatim]] |
| id_token `iss` (byte-exact) | [[FILL: paste the decoded id_token iss verbatim]] |
| Boot log line | [[FILL: paste `docker compose logs projects \| grep "oidc: mode="` output; shape `oidc: mode=<mode> idp=<idp>`, the idp value must be the generic selector]] |
| id_token payload (redacted JSON: `iss`, `aud`, `email_verified`, `exp` shape) | [[FILL: e.g. {"iss":"https://accounts.google.com","aud":"…apps.googleusercontent.com","email_verified":true,"exp":"number (epoch seconds)"}]] |
| `email_verified` JSON type | [[FILL: boolean \| string \| absent]] |
| Linking / JIT outcome | [[FILL: linked existing account \| JIT-provisioned \| refused]] |
| Failure path observed? | [[FILL: e.g. no / email_verified false → /login?sso=error]] |
| Notes | [[FILL: e.g. discovery issuer had no trailing slash]] |

## Authentik (pkce or secret)

Recipe: `docs/DEPLOY.md` → `Generic OIDC providers` → `Authentik`. Loopback + path issuer,
Confidential (`secret`) or Public (`pkce`). **The `email_verified` property mapping must be
applied to the provider before the sign-in** — Authentik ≥2025.10 defaults the claim to
false, and the claim-literal rule then refuses the link.

**Redirect-URI trap:** register the **exact origin you type in the browser** plus
`/api/auth/oidc/callback`. At loopback, use `http://127.0.0.1:<port>` consistently — it is a
different string from `http://localhost:<port>`, and `APP_URL` overrides the request origin
when set.

### Environment

| Field | Recorded value |
|-------|----------------|
| Date/time (UTC) | [[FILL: when the sign-in was completed]] |
| Operator initials | [[FILL: e.g. JM]] |
| App base URL (exact origin typed in the browser) | [[FILL: e.g. http://127.0.0.1:3000]] |
| Registered redirect URI at Authentik | [[FILL: <app base>/api/auth/oidc/callback]] |
| Mode | [[FILL: secret \| pkce]] |
| Non-secret `OIDC_*` set | [[FILL: OIDC_ENABLED, OIDC_ISSUER_URL, OIDC_CLIENT_ID, OIDC_SCOPES … plus whether a secret is present (value withheld)]] |
| Authentik version | [[FILL: e.g. 2025.10.x]] |
| Property mapping applied (name + expression, no secret) | [[FILL: name + expression body]] |
| Mapping applied before the run? (yes/no) | [[FILL: yes \| no]] |

### Evidence

| Field | Recorded value |
|-------|----------------|
| Issuer configured (`OIDC_ISSUER_URL`) | [[FILL: http://127.0.0.1:<port>/application/o/<slug>/]] |
| Discovery `issuer` (byte-exact) | [[FILL: paste the pre-flight printed issuer verbatim, trailing slash included if present]] |
| id_token `iss` (byte-exact) | [[FILL: paste the decoded id_token iss verbatim]] |
| Boot log line | [[FILL: paste `docker compose logs projects \| grep "oidc: mode="` output; shape `oidc: mode=<mode> idp=<idp>`, the idp value must be the generic selector]] |
| id_token payload (redacted JSON: `iss`, `aud`, `email_verified`, `exp` shape) | [[FILL: e.g. {"iss":"http://127.0.0.1:<port>/application/o/<slug>/","aud":"…","email_verified":true,"exp":"number (epoch seconds)"}]] |
| `email_verified` JSON type | [[FILL: boolean \| string \| absent]] |
| Linking / JIT outcome | [[FILL: linked existing account \| JIT-provisioned \| refused]] |
| Failure path observed? | [[FILL: e.g. no / refused before the mapping was applied → /login?sso=error]] |
| Notes (include the pre-flight doubled-slash status) | [[FILL: e.g. doubled slash 404, informational only]] |

## Cross-provider summary

| Provider | Happy path | Issuer byte-compare | `email_verified` | Notes |
|----------|------------|---------------------|------------------|-------|
| Google | [[FILL: signed in \| /login?sso=error]] | [[FILL: match \| mismatch]] | [[FILL: boolean true \| …]] | [[FILL: …]] |
| Authentik | [[FILL: signed in \| /login?sso=error]] | [[FILL: match \| mismatch]] | [[FILL: boolean true \| …]] | [[FILL: …]] |

## Completion rules and verdict

Tick each rule only after the corresponding evidence above is complete:

- [ ] Google block fully filled (every bracketed placeholder replaced with an observed value)
- [ ] Authentik block fully filled (every bracketed placeholder replaced with an observed value)
- [ ] Both issuer triples byte-identical per provider (configured = discovery = id_token `iss`)
- [ ] Boot line captured for both providers
- [ ] No secret, cookie, raw token, full `sub` or full `email` pasted anywhere
- [ ] Authentik property mapping applied before the run and recorded

VERIFY-02: [[FILL: PASS or FAIL]] — Google — [[FILL: one-line verdict]]
VERIFY-02: [[FILL: PASS or FAIL]] — Authentik — [[FILL: one-line verdict]]

Failure classification (only if FAIL): **(a)** operator setup · **(b)** missing claim mapping
at the IdP · **(c)** product defect.

Per D-141-13, a **(c) product defect stops the phase**: the evidence stays in this file, the
phase escalates to the owner, and `oidc.js` / `server.js` are **not** patched inside this
phase. A FAIL recorded as (a) or (b) is fixed at the operator/IdP level and re-run — the
checklist is never rewritten to make a failure disappear.