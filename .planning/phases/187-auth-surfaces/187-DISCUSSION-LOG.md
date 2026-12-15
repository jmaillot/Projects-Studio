# Phase 187: Auth Surfaces - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md — this log preserves the alternatives considered.

**Date:** 2026-12-15
**Phase:** 187-auth-surfaces
**Areas discussed:** MED-05 throttle + scrypt cost, MED-06 verification gate, LOW-04 salted storage scheme, Legacy recovery-code migration

---

## MED-05 — throttle keying

| Option | Description | Selected |
|--------|-------------|----------|
| Two-stage: IP then account | Pre-lookup IP-keyed budget; post-resolution second counter keyed on user.id; both must pass; success clears both | ✓ |
| Account-id only | Replace the key entirely with user.id once the row resolves | |
| Add persistent account lockout | Keep IP key but bind lockout to the account after N failures (DDL on users row) | |

**User's choice:** Two-stage: IP then account (recommended)

## MED-05 — scrypt cost for unknown emails

| Option | Description | Selected |
|--------|-------------|----------|
| Keep DUMMY_HASH, fix ordering | Constant work preserved (no enumeration leak); fix is throttle ordering + keying | ✓ |
| Skip scrypt on unknown email | Cheap short-circuit; leaks which emails exist via timing | |
| Reduced-cost dummy | Cheaper hash (e.g., N:1024); partial enumeration signal | |

**User's choice:** Keep DUMMY_HASH, fix ordering (recommended)

## MED-06 — what counts as verified

| Option | Description | Selected |
|--------|-------------|----------|
| OIDC-verified only | Stamp only accounts whose email was verified via OIDC claim; password-only accounts go through manual D-114 flagging; no new column/flow | ✓ |
| New email-verification flow | users.email_verified column + token-email verify route — a new subsystem | |
| Deferred verification at login | Stamp but gate operator routes until first-login verification | |

**User's choice:** OIDC-verified only (recommended)

## MED-06 — unverifiable ADMIN_EMAIL at boot

| Option | Description | Selected |
|--------|-------------|----------|
| Refuse + warn | No stamp; logWarn upgraded to name the reason; manual flagging stays the fallback | ✓ |
| Stamp with pending state | Record pending-verification, refuse operator routes until verified — touches every operator gate | |
| Refuse + error signal | Refuse and elevate the log to error-level signal | |

**User's choice:** Refuse + warn (recommended)

## LOW-04 — storage scheme

| Option | Description | Selected |
|--------|-------------|----------|
| Per-code salt + scrypt | Same scrypt family as passwords, per-code 16-byte salt, hash-only (D-09 survives MASTER_KEY loss) | ✓ |
| Per-code salt + sha256 | Cheapest change; fast hash still permits billions of guesses/sec on stolen rows | |
| HMAC with server key | Fast verify; breaks D-09 or needs a new persisted secret | |

**User's choice:** Per-code salt + scrypt (recommended)

## Legacy recovery-code migration

| Option | Description | Selected |
|--------|-------------|----------|
| Keep-until-used, re-salt on burn | Legacy rows stay verifiable (format-tagged); re-salted on next successful burn or rotation | ✓ |
| Invalidate all legacy codes | Boot migration marks legacy rows invalid; users must regenerate | |
| Hybrid: keep + expiry sweep | Keep-until-used plus boot sweep invalidating legacy rows past a grace window | |

**User's choice:** Keep-until-used, re-salt on burn (recommended)

---

## the agent's Discretion

- Throttle key strings, budget sizes, window values for the two-stage scheme
- Storage format tags for legacy vs salted recovery-code rows
- Rejection/log message wording (existing logWarn/fail key style)
- scrypt parameters for recovery codes (may differ from password params)

## Deferred Ideas

- Password-account email-verification flow (column + token email + verify route) — future phase if operator stamping should cover password-only admins
