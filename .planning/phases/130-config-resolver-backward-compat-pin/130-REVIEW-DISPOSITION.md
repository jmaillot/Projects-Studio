---
phase: 130
review: 130-REVIEW.md
updated: 2026-11-30
---

# Review Disposition — Phase 130

One row per finding. Default disposition: `open`. `fixed` rows carry the commit that closed them.

| Finding | Severity | File | Disposition | Reason / Commit |
|---------|----------|------|-------------|-----------------|
| CR-01 | critical | oidc.js:283-291 | open | pkce-mode token POST sends literal `client_secret=null` on the wire (`URLSearchParams` stringifies null); Entra rejects every pkce-mode exchange — the phase's headline default mode is broken, and no test observes a pkce wire body. Needs fix + pkce wire-body golden pin before `/gsd-verify-work`. |
| WR-01 | warning | oidc.js:107-109 | open | CERT/KEY credentials load before mode selection: a stale unreadable `OIDC_CLIENT_KEY_FILE` boot-refuses secret/pkce configs (contradicting D-130-5 "stale vars invisible"), while an inline KEY without CERT is silently ignored — asymmetric handling of the same misconfiguration. |
| WR-02 | warning | server.js:6955-6959 | open | `OIDC_TRUST_TENANT_EMAIL` read from `process.env` per request via a hand-rolled truthy list — violates the boot-frozen env invariant and duplicates oidc.js's `flag()`. Hoist into `readConfig`. |
| IN-01 | info | oidc.js (verifyIdToken) | open | No `nbf` check in `verifyIdToken`. Latent — Entra does not issue future `nbf` for id_tokens. Add alongside the `exp` check when convenient. |
| IN-02 | info | server.js (callback entry) | open | Disabled-OIDC callback path returns without clearing the stale flow cookie. Harmless today; add a clearCookie for tidiness. |
| IN-03 | info | test/helpers/oidc-idp.mjs:61,91 | open | Mock IdP hard-codes HS256 secret `'sec'` (this is what the byte-pin golden pins — fine for this phase) and lacks `iat`/`nbf` knobs. Test-only note for a future phase. |

**Summary:** 6 findings — 1 critical, 2 warning, 3 info. All `open` at review time.
