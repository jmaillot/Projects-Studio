# Phase 138: Cert-mode `aud` Injection - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md — this log preserves the alternatives considered.

**Date:** 2026-12-02
**Phase:** 138-Cert-mode `aud` Injection
**Areas discussed:** Entra-aud home, Generic-aud sourcing, Vector placement

---

## Entra-aud home

| Option | Description | Selected |
|--------|-------------|----------|
| readConfig field | Config object gains `assertionAud` set in readConfig (entra: hardcoded URL; generic: filled from disco in phase 140). Single source, grep-able, mirrors issuer/mode. | ✓ |
| Module constant | Named const (e.g. ENTRA_ASSERTION_AUD) next to buildClientAssertion; exchangeCode passes it when mode==='entra'. Leaves phase-140 generic mode reaching elsewhere. | |
| Inline at call site | Inline template literal at the exchangeCode call site. Smallest diff but value anonymous at call site. | |

**User's choice:** readConfig field
**Notes:** None — followed the recommendation.

---

## Generic-aud sourcing

| Option | Description | Selected |
|--------|-------------|----------|
| Cached disco value | ensureDisco() already caches; exchangeCode already destructures token_endpoint (:473). One fetch, one source of truth. | ✓ |
| Fresh per exchange | Read doc.token_endpoint again per assertion build. No staleness window but doubles discovery traffic per cert exchange. | |
| Config-pinned at boot | Pin token_endpoint on config at first disco fetch. Fastest but a second cache-invalidation story. | |

**User's choice:** Cached disco value
**Notes:** Consistent with the locked authorize-URL decision (fetch discovery in buildAuthUrl).

---

## Vector placement

| Option | Description | Selected |
|--------|-------------|----------|
| Extend assertion file | Extend test/oidc-assertion.test.mjs — owns golden discipline, byte-pin helpers, PS256 machinery; vectors reuse the build() helper. | ✓ |
| New file | test/oidc-assertion-generic.test.mjs — cleaner separation but duplicates helper scaffolding and splits a family the byte-pin contract treats as one. | |

**User's choice:** Extend assertion file
**Notes:** None.

---

## the agent's Discretion

- Exact config field name (`assertionAud` suggested, not mandated).
- Entra `aud` value computed in readConfig vs stored literal — golden byte-pin is the arbiter.
- Generic vector count/shape (one happy-path vector sufficient; edge cases to Phase 140 flow tests).

## Deferred Ideas

- Generic cert-mode kid-header + assertion-lifetime work — ruled out of scope at requirements time (COMPAT-04 documents it); revisit only if a customer IdP requires generic cert mode.
