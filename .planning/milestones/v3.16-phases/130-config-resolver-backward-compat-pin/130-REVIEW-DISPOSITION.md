---
phase: 130
review: 130-REVIEW.md
updated: 2026-11-30
---

# Review Disposition — Phase 130

One row per finding. Updated after the fix pass (`52d70806`): CR-01/WR-01/WR-02 fixed and pinned; info items remain `open` as hygiene backlog.

| Finding | Severity | File | Disposition | Reason / Commit |
|---------|----------|------|-------------|-----------------|
| CR-01 | critical | oidc.js:283-291 | fixed (`52d70806`) | `exchangeCode` now builds params conditionally — `client_secret` omitted entirely in pkce mode (RFC 6749 §2.1). Secret-mode param order unchanged → byte-pin golden still green. Regression pin added: pkce wire-body golden (`PKCE_GOLDEN`, raw-string equality, asserts no `client_secret` substring); mock IdP accepts absent secret via `tokenConfig.secret: null` knob. |
| WR-01 | warning | oidc.js:107-109 | fixed (`52d70806`) | Mode selection now judges PRESENCE (trimmed inline/FILE) before any content load; CERT/KEY content is loaded only when mode is cert. Pins: stale unreadable KEY_FILE boots fine in secret and pkce modes; unreadable CERT_FILE still refuses only in cert-selected configs (D-130-7 preserved); inline+FILE ambiguity throws regardless of mode. |
| WR-02 | warning | server.js:6955-6959 | fixed (`52d70806`) | `trustTenantEmail: flag(env.OIDC_TRUST_TENANT_EMAIL)` boot-frozen in `readConfig`; callback consumes `OIDC.config.trustTenantEmail`. No `process.env` read on the hot path; one `flag()` parser. Pins: default false, full truthy/falsy value matrix. |
| IN-01 | info | oidc.js verifyIdToken | open | No `nbf` check — latent (Entra doesn't issue future `nbf` for id_tokens). Hygiene backlog. |
| IN-02 | info | server.js callback entry | open | Disabled-OIDC callback leaves stale flow cookie. Harmless; hygiene backlog. |
| IN-03 | info | test/helpers/oidc-idp.mjs | open | Mock IdP hard-codes HS256 secret `'sec'` + no `iat`/`nbf` knobs. Test-only; note for a future phase. |

**Summary:** 6 findings — 1 critical, 2 warning, 3 info. 3 fixed (`52d70806`), 3 open (info/hygiene).

**Post-fix verification:** byte-pin 4/4 (incl. new pkce golden) · oidc-config 32/32 · oidc-sso + oidc-docs + dependencies green · full `npm test` 2891 pass / 0 fail / 32 pre-existing skips.
