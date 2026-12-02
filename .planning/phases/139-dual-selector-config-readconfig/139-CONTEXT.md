# Phase 139: Dual-Selector Config (`readConfig`) - Context

**Gathered:** 2026-12-02
**Status:** Ready for planning

<domain>
## Phase Boundary

`readConfig` gains the dual-selector logic: `OIDC_ISSUER_URL` selects generic mode, `OIDC_TENANT_ID` selects entra mode, both set → ambiguity boot-throw, neither set → SSO off (no-oracle). The full §9-1 issuer-shape rule table (https, path allowed, query/fragment refused, exactly-one-trailing-slash accepted, loopback carve-out) is enforced fail-closed with named-reason throws. The boot log emits the enum-only `oidc: mode=<mode> idp=entra|generic` line. **No flow wiring, no discovery fetch, no callback policy, no `OIDC_ISSUER_OVERRIDE` deletion** — those are Phase 140. The `assertionAud` field from D-138-1 already exists; this phase only sets/leaves it per mode.

Requirements: CONFIG-01, CONFIG-02, CONFIG-03, CONFIG-04, VERIFY-01 (config-rule-table half; the cert-vector half landed in 138).
</domain>

<decisions>
## Implementation Decisions

### readConfig shape
- **D-139-1:** readConfig stays the entry point and is organized as a **rule table + mode flag**: mode-agnostic checks run first (ambiguity, no-oracle, issuer shape), then a single `mode` variable routes to entra-specific or generic-specific field assembly on one config object. Chosen over two branch-reader functions (shared-rule drift risk, three functions to keep in sync) and over linear inline checks (rule table implicit, harder to enumerate in tests). The rule table maps 1:1 to the test matrix. — **Reversibility:** reversible — reorganizing readConfig internals touches oidc.js only.

### Issuer validation home
- **D-139-2:** The §9-1 issuer-shape rules live in a **pure `validateIssuerUrl(raw)` helper** near readConfig — throws with the named reason; throw-string vocabulary in one place. Chosen over inline guard clauses (rules not testable in isolation, function bloat) and per-rule methods (heavy for ~4 rules). Pure and unit-testable without env scaffolding; Phase 140 reuses it for the discovery-issuer byte-compare. — **Reversibility:** reversible — helper extraction within one module.

### Boot-log mechanics
- **D-139-3:** The `oidc: mode=<mode> idp=entra|generic` line is emitted **once, at config resolve** (wherever readConfig/createOidc resolution succeeds) via the existing house logging convention — never on failure paths (throws carry the named reason instead; no URL or credential content in the line, enum-only values). Chosen over server.js startup emission (splits SSO observability, double-emit risk when SSO off) and over success+failure lines (duplicates throw info, leak risk). — **Reversibility:** reversible — one log statement.

### 139↔140 seam
- **D-139-4:** In generic mode, `assertionAud` stays **undefined in 139**, with a **named-reason guard** in the cert branch throwing if a cert exchange is attempted in generic mode before 140 wires the discovery fill. Chosen over a null placeholder (null-vs-undefined check, no information) and over discovery-at-boot (adds network I/O to config resolution — contradicts the locked §9-4 fetch-in-buildAuthUrl decision). Fail-closed. — **Reversibility:** reversible — 140 replaces the guard with the discovery fill.

### Owner amendments (ruled post-research, 2026-12-02)
- **D-139-9:** Trailing-slash rule applies to **any issuer form** — origin (`https://idp.example.com/`) and path-bearing (`https://idp.example.com/realms/x/`) both accept exactly one trailing slash; two or more refused anywhere. (Research recommendation confirmed.)
- **D-139-10:** Issuer-validation throws are **value-free** — named reasons name variables and the violated rule only, never quote the offending issuer value (matches every existing oidc.js throw and the enum-only log rule; overrides draft §3's quoting example style). (Research recommendation confirmed.)

### Locked invariants (carried, pre-decided — not re-asked)
- **D-139-5:** Selector semantics frozen by REQUIREMENTS CONFIG-01..03 + draft §9: `OIDC_ISSUER_URL` → generic, `OIDC_TENANT_ID` → entra, both → ambiguity throw, neither → SSO off. Generic mode requires `OIDC_CLIENT_ID` (roadmap criterion 1).
- **D-139-6:** Issuer rules are the owner ruling verbatim (draft §9-1 as amended): `https://` required, path allowed (Keycloak `/realms/x`, Okta `/oauth2/x`), query/fragment refused, exactly one trailing slash accepted (Auth0 verbatim), loopback `http://127.0.0.1[:port]`/`[::1]` carve-out, no other normalization, violations boot-throw with named reason.
- **D-139-7:** Existing entra behavior byte-identical: entra test suite passes unchanged; entra `assertionAud`/issuer derivations untouched (D-138-1 carries forward).
- **D-139-8:** No server.js changes this phase except none — the boot log lives in oidc.js; callback policy, `OIDC_TRUST_TENANT_EMAIL` entra-only scoping and `OIDC_ISSUER_OVERRIDE` deletion are Phase 140.

### the agent's Discretion
- Exact helper name/`mode` variable naming (suggested: `validateIssuerUrl`, `mode: 'entra'|'generic'` — enum matches the boot log).
- Whether the rule table is a data literal (rule → check) or ordered guard clauses inside one validation pass — planner's call; D-139-1 requires only that the checks are enumerable as a table in tests.
- Whether the boot log emits when SSO is disabled (recommendation: emit nothing when SSO off — the no-oracle path is "SSO off", not "generic mode"; `idp=` only appears when a mode resolves).
- Test file placement for the rule table: extend `test/oidc-config.test.mjs` (it owns readConfig tests today) — new vectors appended, house pattern from D-138-3.

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Owner-locked design
- `docs/draft-sso-generic-idp.md` — §9-1 (issuer shape ruling, verbatim rule list), §10.1 (env var examples incl. dual-selector block), §3 (decision table). The canonical rule list for D-139-6.

### Milestone artifacts
- `.planning/REQUIREMENTS.md` — CONFIG-01..04 (selector semantics, fail-closed validation, boot log, config echo), VERIFY-01 (rule-table test coverage half).
- `.planning/ROADMAP.md` — Phase 139 details + 5 success criteria; suite baseline note (WIKI-01 do-not-fix).
- `.planning/phases/138-cert-mode-aud-injection/138-CONTEXT.md` — D-138-1 (`assertionAud` field this phase extends), D-138-6 (blast-radius interpretation).
- `.planning/phases/138-cert-mode-aud-injection/138-VERIFICATION.md` — post-138 code state (assertionAud at oidc.js:244, readConfig layout).
- `.planning/research/PITFALLS.md` — config-validation pitfalls (rule enumeration, normalization traps).
- `.planning/research/STACK.md` / `FEATURES.md` — per-IdP issuer forms backing the path-allowed and trailing-slash rules.

### Code
- `oidc.js` — readConfig (:191–249, incl. `assertionAud` at :244 and issuer derivation at :232), the cert branch in `exchangeCode` (where the D-139-4 guard goes), the createOidc seam (where the boot log emit lands).
- `test/oidc-config.test.mjs` — existing readConfig test coverage the rule-table vectors extend.
- `test/oidc-sso.test.mjs` — entra suites that must pass unchanged.

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- `assertionAud` computed field (oidc.js:244, from D-138-1) — the generic-mode seam this phase leaves undefined + guarded.
- Named-reason throw style (`oidc: cert config — …` prefix family) — the ambiguity/issuer-shape throws follow it.
- Pure-helper precedent: `validateIssuerUrl` mirrors how the builder stayed pure after 138.
- `test/oidc-config.test.mjs` env-scaffolding helpers — rule-table vectors reuse them.

### Established Patterns
- Fail-closed boot throws with named reasons (D-131-12/17 lineage).
- Enum-only logging; never credential/URL content in logs or throws.
- Test vectors appended to the file that owns the surface (D-138-3 precedent).

### Integration Points
- Phase 140 consumes D-139-4 directly: the guard is replaced by the discovery fill; `validateIssuerUrl` is reused for the discovery-issuer byte-compare (VERIFY-02 family).
- server.js reads the resolved config object only — no shape change intended (D-139-8).

</code_context>

<specifics>
## Specific Ideas

No specific requirements beyond the four discussion decisions — all followed the research/recommendation defaults. Planner note: the rule table should be directly enumerable as test cases (roadmap criterion 5) — ambiguity, issuer shapes (trailing-slash acceptance, loopback carve-out, path allowed), no-oracle off, generic-mode config echo, and the entra-unchanged regression set.

</specifics>

<deferred>
## Deferred Ideas

- Generic-mode callback policy, `OIDC_TRUST_TENANT_EMAIL` scoping, `OIDC_ISSUER_OVERRIDE` deletion + mock migration — Phase 140 (ATOMIC phase per roadmap).
- Discovery-issuer byte-compare reuse of `validateIssuerUrl` — Phase 140.
- `.env.example` dual-selector block + operator docs — Phase 141.

</deferred>

---

*Phase: 139-Dual-Selector Config (`readConfig`)*
*Context gathered: 2026-12-02*
