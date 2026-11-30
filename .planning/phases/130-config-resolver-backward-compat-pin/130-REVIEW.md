---
phase: 130
slug: config-resolver-backward-compat-pin
status: issues_found
depth: standard
scope:
  - oidc.js
  - server.js
  - test/helpers/oidc-idp.mjs
  - test/oidc-byte-pin.test.mjs
  - test/oidc-config.test.mjs
  - test/oidc-sso.test.mjs
base: 9bb0d56e5627665cd02508ddc5c5873d9ffe8da8^
reviewed: 2026-11-30
findings:
  critical: 1
  warning: 2
  info: 3
  total: 6
---

# Phase 130 — Code Review

Reviewer verdict on the resolver core: **clean against D-130-1…11** — evaluation order (null-gate → loadCredential ×3 → ambiguity throws → mode derivation), trim-then-judge via `text()`, named-reason throws, log-sink emission shape, and the pre-parse wire capture in the mock IdP all match the locked decisions. The byte-pin fixture is correctly captured from the wire, not hand-composed, and `exchangeCode` secret-mode ordering (client_id, client_secret, grant_type, code, redirect_uri, code_verifier) matches the golden byte-for-byte.

However, the **headline deliverable of this phase — pkce default mode — is broken at token exchange** (CR-01), and two boot-invariant regressions were introduced (WR-01, WR-02).

---

## Critical

### CR-01 — pkce mode sends the literal `client_secret=null` on the token POST wire body
- **File:** `oidc.js:283-291`
- **What:** In pkce mode, `readConfig` sets `clientSecret: null`, but `exchangeCode` builds the POST body with `new URLSearchParams({ ..., client_secret: config.clientSecret, ... })`. `URLSearchParams` stringifies `null` as the four bytes `"null"` — the wire body carries `client_secret=null`, not the parameter's omission. Verified against this Node runtime: `new URLSearchParams({a:null}).toString() === 'a=null'`.
- **Why it matters:** A confidential client that sends `client_secret=null` is rejected by Entra (`invalid_client` / unexpected credential — a non-empty malformed secret is not "no secret"). Every pkce-mode login — the phase's new default for secret-less self-hosters — fails at token exchange, AFTER the redirect round-trip. Success criterion 1 of the phase cannot hold.
- **Test gap that let it through:** the byte-pin pins secret mode only; the new pkce e2e row asserts the authorize redirect, never a pkce-mode token POST. No test observes the pkce wire body.
- **Fix (choose one, in preference order):**
  1. Build the params conditionally — omit `client_secret` entirely when `config.clientSecret == null` (pkce/public-client form: client_id, grant_type, code, redirect_uri, code_verifier).
  2. Keep a single param object but pass `undefined` instead of `null` — `URLSearchParams` skips keys whose value is `undefined`. (Subtle; option 1 is the readable one.)
- **Required follow-up:** extend `test/oidc-byte-pin.test.mjs` (or a sibling) with a pkce-mode golden pin asserting `client_secret` is ABSENT from the wire body — same wire-capture discipline as the secret-mode pin. This closes the exact blind spot that admitted CR-01.
- **fails_when:** any pkce-mode token POST body containing the substring `client_secret=`.

---

## Warnings

### WR-01 — cert material loads before mode selection: stale KEY_FILE boot-refuses unrelated modes; inline KEY alone silently ignored
- **File:** `oidc.js:107-109`
- **What:** `loadCredential(env, 'KEY')` (and `CERT`) runs unconditionally after the null-gate, before ambiguity checks and mode derivation. Consequences:
  1. A secret-mode or pkce-mode config with a stale/unreadable `OIDC_CLIENT_KEY_FILE` (dangling bind-mount, revoked read) boot-refuses — contradicting D-130-5's "stale `OIDC_*` vars are invisible" for configs that never selected cert mode. Cert material is only *needed* when the derived mode is `cert`.
  2. `OIDC_CLIENT_KEY` set inline without any CERT is silently ignored, while `OIDC_CLIENT_KEY_FILE` set without CERT throws (unreadable) or is tolerated (readable). The two spellings behave differently for the same misconfiguration.
- **Fix:** derive the mode from inline/FILE *presence* (trimmed emptiness) first; only `loadCredential` the CERT/KEY pair when the mode is cert. Secret-mode and pkce-mode configs must boot with arbitrary stale cert material present. The ambiguity checks (secret+cert, cert-without-key) must key on presence, not on loaded content — which they should already, given `loadCredential` throws on unreadable `_FILE`s.
- **fails_when:** a boot with `OIDC_CLIENT_SECRET=sec` + an unreadable `OIDC_CLIENT_KEY_FILE` refuses; per D-130-5 it must boot in secret mode.

### WR-02 — `OIDC_TRUST_TENANT_EMAIL` read from `process.env` per request via a hand-rolled truthy list
- **File:** `server.js:6955-6959`
- **What:** Inside the OIDC callback path, the trust-tenant-email gate is computed on every request from `process.env.OIDC_TRUST_TENANT_EMAIL` with an inline `['true','1','yes','on']` list. Two problems:
  1. It violates the boot-frozen env invariant used throughout (`createOidc(config, env)` closes over a snapshot; no `process.env` reads after boot on hot paths) — an env change mid-process alters auth behavior without a restart, exactly what the boot-derived config exists to prevent.
  2. It duplicates oidc.js's `flag()` truthy-list semantics — two parsers for one boolean will drift.
- **Fix:** hoist into `readConfig` (e.g. `trustTenantEmail: flag(env.OIDC_TRUST_TENANT_EMAIL)` on the returned config), consume `OIDC.config.trustTenantEmail` at the callback. Update the env-var header comment block in oidc.js accordingly.
- **fails_when:** a `grep -n "process.env.OIDC_TRUST_TENANT_EMAIL" server.js` still hits the callback path after the fix.

---

## Info

### IN-01 — `verifyIdToken` does not check `nbf`
- **File:** `oidc.js:163-186` (verify/claims validation block)
- `exp` and (via `iat`-adjacent checks where present) are validated, but `nbf` is not consulted. Entra currently does not issue `nbf` materially in the future for id_tokens, so this is latent. Add `if (claims.nbf != null && claims.nbf > now + CLOCK_SKEW) throw` alongside the `exp` check when convenient — not worth a dedicated task.

### IN-02 — disabled-OIDC callback path leaves a stale flow cookie
- **File:** `server.js:~6894` (callback entry when `!OIDC.config`)
- The 404 branch does not clear the `oidc_flow` cookie set at authorize start. Harmless today (the flow record is gone after a reboot), but a `clearCookie` alongside the 404 keeps the cookie contract tidy.

### IN-03 — mock IdP hard-codes HS256 secret `'sec'` and lacks `iat`/`nbf` knobs
- **File:** `test/helpers/oidc-idp.mjs:61,91`
- Test-only. The hard-coded `'sec'` is what the byte-pin golden pins — fine for this phase; note it if a future phase varies the secret.

---

## Coverage Notes

- Resolver sequencing (D-130-2 null-first, D-130-4 trim-then-judge, D-130-6/7 ambiguity throws with named vars, D-130-9 log-sink shape, D-130-10 wire-captured golden): **verified clean** in source.
- `exchangeCode` body ordering vs the committed GOLDEN literal: **byte-identical** (secret mode).
- Zero-dependency invariant: no new imports in the diff — `node:test`, `node:fs`, `URLSearchParams`, existing helpers only.
- Threat-model mitigations from 130-01/02 plans (no credential content in logs; ambiguity fail-closed; `_FILE` read errors refuse rather than fall through): verified present.

## Disposition Recommendation

- CR-01 must be fixed **before** `/gsd-verify-work` — it invalidates success criterion 1. Fix + pkce wire-body pin is a small, well-bounded change (one conditional in `exchangeCode`, one golden test).
- WR-01 and WR-02 are boot-invariant/consistency regressions best fixed in the same pass (both touch `readConfig`/callback config consumption already in scope).
- IN-01..03: optional, note for a hygiene phase.
