# Phase 131 — Discussion Log

**Discussed:** 2026-11-30
**Mode:** default (interactive), 20 areas, 34 decisions

## Areas & Questions

### 1. Cert pair validation depth
| Question | Options presented | Selected |
|---|---|---|
| Pairing rule | SPKI digest match / modulus compare / parse-only | SPKI digest match |
| Key type/size | RSA ≥ 2048 only / RSA ≥ 1024 / RSA+EC | RSA ≥ 2048 only |
| Cert validity dates | No check / refuse expired / warn | Refuse expired certs |
| Refusal style | Boot-throw named reasons / parse-only throw / aggregate | Boot-throw, named reasons |
| x5t source | Compute from DER / x5t fallback header / always both | Compute from DER |
| Key file perms | No checks / refuse world-readable / warn | Refuse world-readable key |

### 2. Assertion golden-vector shape
| Question | Options presented | Selected |
|---|---|---|
| Golden form | Full-JWT golden + injected clock / field-level / both | Full-JWT golden |
| Deps design | Pure fn explicit deps / factory-closed / global stubs | Pure fn, explicit deps |
| Vectors source | Generated + openssl-verified / published / runtime | Generated + openssl-verified |
| Freshness | jti-diff + exp=600 pins / inequality only / pin exact jti | jti-diff + exp=600 pins |
| Claims set | Minimal standard / +nbf / aud array | Minimal standard set |
| Sign failure | Throw, existing catch / ok:false / assume unreachable | Throw, existing catch |
| Test layout | Own file plan-sequenced / inside oidc-sso / separate fixtures | Own file, plan-sequenced |

### 3. exchangeCode dispatch shape
| Question | Options presented | Selected |
|---|---|---|
| Dispatch form | Conditional params goldens frozen / per-mode builders / fragment merge | Conditional params, goldens frozen |
| Cert wire params | Two params + cert golden / two params no pin / assertion replaces PKCE | Two params, pin cert golden |
| Assertion lifetime | Per exchange / cache near-expiry / boot-once | Build per exchange |
| Cert e2e | Verify-signed IdP + cert e2e / trust well-formed / wire-only | Verify-signed IdP + cert e2e |
| Matrix rows | Cert row + refusal rows / happy only / extra regression row | Cert row + refusal rows |
| Rejected assertion | Existing error marker / dedicated marker / clear cookie | Existing error marker path |

### 4. `\n`-escaped PEM tolerance
| Question | Options presented | Selected |
|---|---|---|
| Scope | loadCredential CERT+KEY / all credentials / separate normalizePem | loadCredential, CERT+KEY only |
| Mixed content | Real newlines win / refuse mixed / always un-escape | Real newlines win |
| Docs+tests | Parity tests now docs 133 / docs now / happy path only | Parity tests now, docs in 133 |

### 5-8. Follow-on areas (user-requested expansion)
| Area | Question | Selected |
|---|---|---|
| Cert wire golden mechanics | Pin form | Wire-captured cert literal |
| Authorize + boot log | Changes? | Untouched + same log |
| Test key provisioning | Source | Committed fixtures |
| Mock IdP plumbing | Key source | Shared fixture keys |
| jti replay semantics | IdP enforcement | Seen-jti set, replay 400s |
| Runtime sign-failure test | Coverage | No runtime failure test |
| Cert material on config | Access shape | On config, secret-precedent |
| Matrix organization | Layout | Adjacent rows, unit refusals |
| Loader/validation seam | Pipeline home | Cert pipeline in readConfig |
| Escape ordering | Canonical order | Un-escape → trim → parse → validate |
| SHA-1 fallback | Disposition | Document-only in 133 |
| exp safety margin | TTL | exp = now + 600 exact |
| JWKS mode-agnosticism | Scope | Untouched, mode-agnostic |
| Error prefix convention | Pinning | Pinned prefix family |
| REQUIREMENTS tracking | When | Workflow housekeeping |
| Performance expectation | Budget | No explicit budget |

## Deferred (scope guardrail applied)
- Dedicated assertion-rejection error marker → Phase 133 (error taxonomy)
- Flow-cookie hygiene (130 IN-02), nbf check (130 IN-01) → hygiene backlog
- SHA-1 x5t documentation → Phase 133
- No scope-creep redirects needed — discussion stayed within phase boundary throughout.

## Checkpoints
- Checkpoint written after each area (`131-DISCUSS-CHECKPOINT.json`); deleted at commit time (CONTEXT.md is canonical).
