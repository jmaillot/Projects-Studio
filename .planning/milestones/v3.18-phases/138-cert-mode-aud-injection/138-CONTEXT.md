# Phase 138: Cert-mode `aud` Injection - Context

**Gathered:** 2026-12-02
**Status:** Ready for planning

<domain>
## Phase Boundary

Make `buildClientAssertion` provider-agnostic by injecting `aud` as an explicit dependency (like the existing `now`/`jti` deps). Entra behavior stays byte-identical — the golden byte-pins (GOLDEN_ASSERTION, CERT_GOLDEN wire pin) pass unchanged. New test vectors prove a generic-mode assertion audiences the discovery `token_endpoint`. **No config, server.js or test-harness code changes** — smallest blast radius held; the generic flow wiring itself is Phase 140.

Requirements: FLOW-02 (with the cert-vector half of VERIFY-01).
</domain>

<decisions>
## Implementation Decisions

### Entra-aud home
- **D-138-1:** The entra hardcode moves to a **`readConfig` config field** (e.g. `assertionAud`, set to the current hardcoded Entra token-endpoint URL in entra mode; generic mode fills it from discovery in Phase 140). Chosen over a module constant (leaves Phase 140's generic mode reaching elsewhere for its value) and over inline at the exchangeCode call site (value anonymous at the call site). Mirrors how `issuer`/`mode` already live on the config object. — **Reversibility:** reversible — single field on one config object; renaming/re-homing touches oidc.js only.

### Generic-aud sourcing
- **D-138-2:** Generic mode obtains `aud` from the **cached discovery value** — `ensureDisco()` already caches the discovery doc and `exchangeCode` already destructures `token_endpoint` (oidc.js:473); the cached value passes into the assertion builder. Chosen over fresh-per-exchange (doubles discovery traffic per cert exchange) and over config-pinning at first fetch (a second cache-invalidation story to maintain). Consistent with the locked authorize-URL decision (fetch discovery in `buildAuthUrl`, draft §9-4). — **Reversibility:** reversible — reads an existing cache; no new state.

### Test vectors
- **D-138-3:** Generic-`aud` vectors **extend `test/oidc-assertion.test.mjs`** rather than a new file — that file owns the golden discipline, byte-pin helpers and PS256 vector machinery, and the vectors reuse the same `build()` helper that gains the explicit `aud:` line (research ARCHITECTURE.md (c): golden literal byte-frozen, only the helper changes). — **Reversibility:** reversible — test reorganization, no contract impact.

### Locked invariants (carried, pre-decided — not re-asked)
- **D-138-4:** Golden byte-pins (GOLDEN_ASSERTION, CERT_GOLDEN) pass unchanged after the refactor; entra mode injects the current hardcode verbatim (draft §9-5, roadmap success criterion 1).
- **D-138-5:** `buildClientAssertion` takes `aud` as an injected dep like `now`/`jti`; pure-function contract preserved (no module-state reads); grep-verified no hardcoded entra audience remains in the builder body (roadmap success criterion 3).
- **D-138-6:** Phase never touches config resolution, server.js routes or the test harness (roadmap success criterion 4 — the refactor never splits from its goldens). Note: D-138-1 places the *field* in readConfig; this criterion is interpreted as "no behavior change to config resolution or routes" — the field addition rides with the builder refactor as one unit, verified by the unchanged entra test suite.

### the agent's Discretion
- Exact field name on the config object (`assertionAud` suggested, not mandated).
- Whether the entra `aud` value is computed in readConfig from `tenantId` or stored as the literal — planner's call, golden byte-pin is the arbiter.
- Vector count/shape for the generic case (one happy-path vector with the mock token_endpoint as aud is sufficient; edge cases belong to Phase 140's flow tests).

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Owner-locked design
- `docs/draft-sso-generic-idp.md` — the design source of truth; §3 (decision table), §4 (endpoint matrix incl. aud injection), §9 (locked decisions), §10 (examples). §9 decision 3 as amended by REQUIREMENTS.md owner rulings (trailing-slash acceptance — matters for 139/140, not this phase).

### Milestone artifacts
- `.planning/REQUIREMENTS.md` — 16 requirements + the three owner rulings (issuer shape + trailing slash, loopback carve-out, cert mode Entra-validated-only, smoke-test ship gate); FLOW-02 is this phase's requirement.
- `.planning/ROADMAP.md` — Phase 138 details, success criteria, suite-baseline note (WIKI-01 accepted red — do not fix).
- `.planning/research/ARCHITECTURE.md` — integration map (c) `aud` injection with file:line precision (golden literal :38, build() helper :51, exchangeCode :496–509); build order rationale.
- `.planning/research/PITFALLS.md` — Pitfall 1 (four cert-mode Entra-isms — aud fix is necessary not sufficient, generic cert stays Entra-validated-only) and Pitfall 7 (golden discipline: goldens written/discharged before refactor).
- `.planning/research/SUMMARY.md` — phase-1 rationale and research flags.

### Code
- `oidc.js` — buildClientAssertion (:278–300), exchangeCode cert branch (:496–509), readConfig (:191–249), the `aud` hardcode at :287.
- `test/oidc-assertion.test.mjs` — golden literal + build() helper the vectors extend.
- `test/oidc-sso.test.mjs` — CERT_GOLDEN wire pin (must pass unchanged).

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- `buildClientAssertion` deps pattern: `now`/`jti` injected as explicit params with defaults at the createOidc seam — `aud` follows the same shape.
- `build()` helper in test/oidc-assertion.test.mjs — single place to add the explicit `aud:` line.
- `timingSafeEq`/`crypto.sign` PS256 OPTIONS-OBJECT pattern — unchanged, but the golden vectors pin it; any drift is caught byte-exactly.

### Established Patterns
- Golden byte-pin discipline (v3.16): pin before refactor, goldens never rewritten to match new output.
- Named-reason throw style (`oidc: cert config — ` prefix family) — not needed this phase (builder throws propagate, D-131-12/17).
- Config-object field pattern (`issuer`, `mode`, `x5tS256` all live on config) — D-138-1 follows it.

### Integration Points
- `exchangeCode` cert branch (oidc.js:496–509): the only production caller of `buildClientAssertion` — passes `aud` from config (entra) / cached disco (generic, Phase 140).
- Phase 140 will consume D-138-1/D-138-2 directly: generic mode sets/overrides the aud source without re-touching the builder.

</code_context>

<specifics>
## Specific Ideas

No specific requirements — open to standard approaches. All three discussion decisions followed the research/roadmap recommendation.

</specifics>

<deferred>
## Deferred Ideas

None — discussion stayed within phase scope. (Generic cert-mode kid-header/lifetime work was ruled out of scope for v3.18 at requirements time — COMPAT-04 documents it; revisit only if a customer IdP requires generic cert mode.)

</deferred>

---

*Phase: 138-Cert-mode `aud` Injection*
*Context gathered: 2026-12-02*
