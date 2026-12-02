# Phase 139: Dual-Selector Config (`readConfig`) - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md — this log preserves the alternatives considered.

**Date:** 2026-12-02
**Phase:** 139-Dual-Selector Config (`readConfig`)
**Areas discussed:** readConfig shape, Issuer validation home, Boot-log mechanics, 139↔140 seam

---

## readConfig shape

| Option | Description | Selected |
|--------|-------------|----------|
| Rule table + mode flag | Mode-agnostic checks first (ambiguity, no-oracle, issuer shape), single `mode` variable routes entra/generic field assembly on one config object. Rule table maps 1:1 to tests. | ✓ |
| Two branch readers | readConfig delegates to readEntraConfig()/readGenericConfig() + shared checks. Cleaner per-mode units but drift risk. | |
| Linear inline | Checks in flow order with if/else. Smallest diff but rule table implicit. | |

**User's choice:** Rule table + mode flag
**Notes:** None — followed the recommendation.

---

## Issuer validation home

| Option | Description | Selected |
|--------|-------------|----------|
| Pure helper | Pure validateIssuerUrl(raw) throwing with named reason; throw-string vocabulary in one place; unit-testable without env scaffolding; Phase 140 reuses for discovery byte-compare. | ✓ |
| Inline guard clauses | Checks inside readConfig's rule table. Fewer indirections but rules not isolated-testable. | |
| Per-rule methods | Validator object with one method per rule. Heavy for ~4 rules. | |

**User's choice:** Pure helper
**Notes:** None.

---

## Boot-log mechanics

| Option | Description | Selected |
|--------|-------------|----------|
| Single emit at config resolve | One console.log after config resolves; never on failure paths; enum-only values. | ✓ |
| server.js startup | Defers emit to server boot logs; splits SSO observability, double-emit risk. | |
| Success + failure lines | More observability but duplicates throw info, leak risk near URLs. | |

**User's choice:** Single emit at config resolve
**Notes:** None.

---

## 139↔140 seam

| Option | Description | Selected |
|--------|-------------|----------|
| Undefined + named guard | assertionAud undefined in generic mode; cert branch throws named reason if reached before 140. Fail-closed, no placeholder cleanup. | ✓ |
| null placeholder | Explicit null marking the 140 fill-point; null-vs-undefined check, no information. | |
| Discovery at boot | Fill assertionAud at config time; adds network I/O, contradicts locked §9-4. | |

**User's choice:** Undefined + named guard
**Notes:** None.

---

## the agent's Discretion

- Helper/variable naming (`validateIssuerUrl`, `mode: 'entra'|'generic'` suggested).
- Rule table as data literal vs ordered guard clauses — must be enumerable in tests either way.
- Whether the boot log emits when SSO is disabled (recommendation: nothing when off).
- Rule-table vectors extend test/oidc-config.test.mjs (D-138-3 house pattern).

## Deferred Ideas

- Callback policy, TRUST_TENANT_EMAIL scoping, OIDC_ISSUER_OVERRIDE deletion + mock migration → Phase 140.
- validateIssuerUrl reuse for discovery-issuer byte-compare → Phase 140.
- .env.example block + operator recipes → Phase 141.
