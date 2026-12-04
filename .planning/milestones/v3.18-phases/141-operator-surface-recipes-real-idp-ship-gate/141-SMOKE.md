---
status: complete
phase: 141
providers: [google, authentik]
verdict: PASS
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
| Date/time (UTC) | 2026-12-03T09:12:05Z |
| Printed issuer (byte-exact) | `https://accounts.google.com` |
| `token_endpoint_auth_methods_supported` | `["client_secret_post","client_secret_basic"]` |
| `code_challenge_methods_supported` | `["plain","S256"]` |

### Authentik discovery

```sh
curl -s "$OIDC_ISSUER_URL/.well-known/openid-configuration" | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>console.log(JSON.stringify(JSON.parse(s).issuer)))'
curl -s -o /dev/null -w '%{http_code}\n' "$OIDC_ISSUER_URL//.well-known/openid-configuration"
```

| Item | Recorded value |
|------|----------------|
| Date/time (UTC) | 2026-12-03T09:12:05Z |
| Printed issuer (byte-exact) | `http://127.0.0.1:9000/application/o/gr8r-smoke/` |
| Doubled-slash HTTP status | `301` (redirect to the single-slash path) |
| Notes | informational only per D-141-14 — the join fix strips exactly one trailing slash, so the probe never gates the run |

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
| Date/time (UTC) | 2026-12-03T09:58:24Z |
| Operator initials | JM |
| App base URL (exact origin typed in the browser) | `http://127.0.0.1:3000` |
| Registered redirect URI at Google | `http://127.0.0.1:3000/api/auth/oidc/callback` |
| Mode | `secret` |
| Non-secret `OIDC_*` set | `OIDC_ENABLED=true`, `OIDC_ISSUER_URL=https://accounts.google.com`, `OIDC_CLIENT_ID=349322572232-…apps.googleusercontent.com`, `OIDC_CLIENT_SECRET` present (value withheld), `OIDC_SCOPES` unset (default `openid profile email`), no `OIDC_TENANT_ID` |

### Evidence

| Field | Recorded value |
|-------|----------------|
| Issuer configured (`OIDC_ISSUER_URL`) | `https://accounts.google.com` |
| Discovery `issuer` (byte-exact) | `https://accounts.google.com` |
| id_token `iss` (byte-exact) | `https://accounts.google.com` |
| Boot log line | `2026-12-03T09:17:46.901Z INFO oidc: mode=secret idp=generic` (plus `INFO sso: enabled via https://accounts.google.com`) |
| id_token payload (redacted JSON: `iss`, `aud`, `email_verified`, `exp` shape) | `{"iss":"https://accounts.google.com","aud":"349322572232-…apps.googleusercontent.com","email_verified":true,"exp":"number (epoch seconds)"}` |
| `email_verified` JSON type | boolean |
| Linking / JIT outcome | JIT-provisioned — `…(operator gmail, 23 chars)` created at 09:58:24 as a bare account (no workspace); one `oidc_identities` row with issuer `https://accounts.google.com`; the app then showed the workspace gate ("Waiting for access"), which is the designed post-JIT state |
| Failure path observed? | no |
| Notes | discovery issuer has no trailing slash; the `email_verified` claim came from Google (no IdP-side mapping needed); `sub` recorded as `117255…(21 chars)`, `email` as `…(23 chars)`; `nonce` verified `true`; `exp` − `iat` = 3600 s; no duplicate account and no link to `…(16 chars, throwaway bootstrap)` |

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
| Date/time (UTC) | 2026-12-03T07:53:05Z |
| Operator initials | JM |
| App base URL (exact origin typed in the browser) | `http://127.0.0.1:3000` |
| Registered redirect URI at Authentik | `http://127.0.0.1:3000/api/auth/oidc/callback` (matching mode `strict`) |
| Mode | `secret` |
| Non-secret `OIDC_*` set | `OIDC_ENABLED=true`, `OIDC_ISSUER_URL=http://127.0.0.1:9000/application/o/gr8r-smoke/`, `OIDC_CLIENT_ID=gr8r-smoke`, `OIDC_CLIENT_SECRET` present (value withheld), `OIDC_SCOPES` unset (default `openid profile email`) |
| Authentik version | `2025.10.4` |
| Property mapping applied (name + expression, no secret) | name `gr8r email (verified)`, scope `email`, expression `return {"email": request.user.email, "email_verified": True,}` |
| Mapping applied before the run? (yes/no) | yes |

### Evidence

| Field | Recorded value |
|-------|----------------|
| Issuer configured (`OIDC_ISSUER_URL`) | `http://127.0.0.1:9000/application/o/gr8r-smoke/` |
| Discovery `issuer` (byte-exact) | `http://127.0.0.1:9000/application/o/gr8r-smoke/` |
| id_token `iss` (byte-exact) | `http://127.0.0.1:9000/application/o/gr8r-smoke/` |
| Boot log line | `2026-12-03T06:54:57.012Z INFO oidc: mode=secret idp=generic` (plus `INFO sso: enabled via http://127.0.0.1:9000/application/o/gr8r-smoke/`) |
| id_token payload (redacted JSON: `iss`, `aud`, `email_verified`, `exp` shape) | `{"iss":"http://127.0.0.1:9000/application/o/gr8r-smoke/","aud":"gr8r-smoke","email_verified":true,"exp":"number (epoch seconds)"}` |
| `email_verified` JSON type | boolean |
| Linking / JIT outcome | linked existing account — `…(16 chars, throwaway bootstrap)` (bootstrapped 06:54:57) gained one `oidc_identities` row at 07:53:05; user count stayed 1, no JIT account created |
| Failure path observed? | no — one operator-side obstacle **before** the run: the container's bootstrap left `akadmin` with an unusable password hash, so the first login attempt was refused at the IdP (setup, **class (a)**); corrected at the Authentik level, no product involvement |
| Notes (include the pre-flight doubled-slash status) | doubled slash `301`, informational only; `sub` stored hashed (`sub_mode: hashed_user_id`, 64 chars, `b3d20a…`), `email` recorded as `…(16 chars)`; `nonce` verified `true`; `exp` − `iat` = 3600 s |

## Cross-provider summary

| Provider | Happy path | Issuer byte-compare | `email_verified` | Notes |
|----------|------------|---------------------|------------------|-------|
| Google | signed in | match — configured = discovery = id_token `iss` = `https://accounts.google.com` | boolean true | JIT-provisioned bare account, no workspace gate error |
| Authentik | signed in | match — configured = discovery = id_token `iss` = `http://127.0.0.1:9000/application/o/gr8r-smoke/` | boolean true | linked `…(16 chars, throwaway bootstrap)`; mapping `gr8r email (verified)` applied before the run; doubled-slash 301 informational |

## Completion rules and verdict

Tick each rule only after the corresponding evidence above is complete:

- [x] Google block fully filled (every bracketed placeholder replaced with an observed value)
- [x] Authentik block fully filled (every bracketed placeholder replaced with an observed value)
- [x] Both issuer triples byte-identical per provider (configured = discovery = id_token `iss`)
- [x] Boot line captured for both providers
- [x] No secret, cookie, raw token, full `sub` or full `email` pasted anywhere
- [x] Authentik property mapping applied before the run and recorded

VERIFY-02: PASS — Google — live sign-in via https://accounts.google.com in `secret` mode; issuer triple byte-identical; `email_verified` JSON boolean `true`; JIT-provisioned bare account (no workspace gate error).
VERIFY-02: PASS — Authentik — live sign-in via http://127.0.0.1:9000/application/o/gr8r-smoke/ in `secret` mode; issuer triple byte-identical; `email_verified` JSON boolean `true` (custom mapping applied pre-run); existing account linked, no JIT duplicate.

Failure classification (only if FAIL): **(a)** operator setup · **(b)** missing claim mapping
at the IdP · **(c)** product defect.

Per D-141-13, a **(c) product defect stops the phase**: the evidence stays in this file, the
phase escalates to the owner, and `oidc.js` / `server.js` are **not** patched inside this
phase. A FAIL recorded as (a) or (b) is fixed at the operator/IdP level and re-run — the
checklist is never rewritten to make a failure disappear.

## Handoff to 141-VERIFICATION.md

The phase verifier must add a `## Live smoke (VERIFY-02)` section to `141-VERIFICATION.md`
that **links** `[141-SMOKE.md](./141-SMOKE.md)` — it must not duplicate the evidence tables.
That section records: the run date (2026-12-03) and operator initials (JM), and repeats the
per-provider one-liners verbatim from the `VERIFY-02:` lines above (both PASS). The tables
in this file are the single source of truth; anything beyond the link and the two one-liners
is duplication.