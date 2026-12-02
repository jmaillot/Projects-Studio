# Phase 140: Generic Flow Integration + Override Deletion (ATOMIC) - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md — this log preserves the alternatives considered.

**Date:** 2026-12-02
**Phase:** 140-Generic Flow Integration + Override Deletion (ATOMIC)
**Areas discussed:** Generic linking policy, Entra policy extraction, Mock reshape + loopback path, Atomic delivery strategy

---

## Generic linking policy

| Option | Description | Selected |
|--------|-------------|----------|
| Link on verified email | Generic `canLink = true`; the gate becomes `email_verified === true`. Matches draft §5 "claim-literal, full stop"; normal existing-account sign-in. | ✓ |
| Also require non-guest shape | Keep an Entra-style guest exclusion in generic mode. Stricter, but `idp`/`acct` claims are Entra/MSA-specific. | |
| Never link existing accounts | Generic `canLink = false`; JIT-only. Safest against email takeover, but contradicts §5 and breaks existing users. | |

**User's choice:** Link on verified email (recommended)
**Notes:** Chosen as the normal "sign in with Google to my existing account" behavior. The existing `canLink && verifiedEmail` gate then reduces to the claim check in generic mode; the `tid`/guest-shape concepts remain Entra-only.

---

## Entra policy extraction

| Option | Description | Selected |
|--------|-------------|----------|
| oidc.js pure helper | Export `resolveEmailTrust({ idp, tenantId, trustTenantEmail, claims }) -> { isPinnedTenant, guestShape, canLink, verifiedEmail }`; server.js calls it; unit vectors appended to `test/oidc-config.test.mjs`. | ✓ |
| New sso-policy.js module | Same signature in a dedicated module + test file. Cleaner separation, extra import surface for ~20 lines. | |
| Export from server.js | Minimal move, but server.js is not import-friendly and unit tests drag boot side effects. | |

**User's choice:** oidc.js pure helper (recommended)
**Notes:** Rationale accepted from research Gap 2 — deleting the override removes the only Entra-mode flow harness, so the tid/canLink/`trustTenantEmail` policy must become unit-testable. The Entra branch must reproduce the current expressions exactly.

---

## Mock reshape + loopback path

| Option | Description | Selected |
|--------|-------------|----------|
| Simplify to origin | `idp.issuer = idp.base` (no path); discovery at `/.well-known/openid-configuration`; advertise `authorization_endpoint = ${base}/oauth2/v2.0/authorize`. | ✓ |
| Keep the /v2.0 path | `idp.issuer = ${base}/v2.0`; 139's validator allows loopback paths, but contradicts the ruling's "still no path". | |
| Tighten the validator too | Refuse loopback paths in `validateIssuerUrl` (re-opens 139) and simplify the mock. | |

**User's choice:** Simplify to origin (recommended)
**Notes:** Leaves Phase 139's shipped `validateIssuerUrl` untouched (no re-open) while aligning the fixture with the ruling. The mock keeps its `/oauth2/v2.0/authorize` route, so the authorize capture and existing assertions survive.

---

## Atomic delivery strategy

| Option | Description | Selected |
|--------|-------------|----------|
| One plan, one atomic commit | All edits land in one commit after a green local run; no intermediate red commit. Matches the roadmap ATOMIC framing. | ✓ |
| One plan, green every commit | Wire flow + mock ISSUER_URL support, migrate 17 sites, delete override last. Same end state, more commits, no red window. | |
| Multiple gated sub-plans | Intermediate red states allowed. Fastest to write, violates the atomic rule and breaks bisect. | |

**User's choice:** One plan, one atomic commit (recommended)
**Notes:** Treated as a release constraint: if execution would need a red window, stop and re-plan rather than commit it.

---

## the agent's Discretion

- Exact `resolveEmailTrust` field names and the generic object shape (explicit `false` values preferred).
- Exact `OIDC_TRUST_TENANT_EMAIL` ignore-note wording (variable name only, no values, once at resolve).
- Disabled-client `buildAuthUrl` stub remains a synchronous throw.
- Mock authorize path detail (`/oauth2/v2.0/authorize` recommended vs `/authorize`).
- Placement of the generic `email_verified`-omitted vector (`test/oidc-sso.test.mjs` recommended).
- Whether the helper sits near `validateIssuerUrl` or the callback-policy comment.

## Deferred Ideas

- Full generic operator docs, `.env.example` block, EN/FR recipes, AADSTS scoping — Phase 141.
- COMPAT-04 cert-mode limitations (kid selection, 300s cap, PS256, Google `private_key_jwt`) — Phase 141.
- Real-IdP live smoke test (Google + Keycloak) — Phase 141 ship gate.
- Generic `groups` mapping — v3.19 candidate.
- Auth0 full recipe — deferred (table row + trailing-slash note only).