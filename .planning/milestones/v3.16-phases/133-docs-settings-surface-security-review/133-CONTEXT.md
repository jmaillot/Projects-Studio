# Phase 133: Docs, Settings Surface & Security Review - Context

**Gathered:** 2026-11-30
**Status:** Ready for planning

<domain>
## Phase Boundary

Operator-facing documentation for the three OIDC token-endpoint auth modes (per-mode setup checklists, env-var matrix, PKCE-always rationale, merged AADSTS diagnosis table, credential rotation runbooks), the resolved-mode exposure in /api/config with settings-page copy updates, discharge of the SEED-261130 post-implementation doc TODO item by item, and permanent automated grep-gate tests holding the credential-leak / oracle / no-`===`-on-credentials invariants. No auth code behavior changes, no new admin config editing in the UI, no new doc files (DEPLOY.md stays the single operator surface).

</domain>

<decisions>
## Implementation Decisions

### Doc structure
- **D-133-1:** All three-mode documentation lives IN `docs/DEPLOY.md` — no new doc files. The existing secret-mode-only OIDC section is reworked into: "Choosing a mode" framing, a per-mode setup checklist (pkce / secret / cert), ONE env-var matrix table, and a "Why PKCE always" rationale paragraph. DEPLOY.md remains the single operator surface.

### AADSTS symptom table
- **D-133-2:** ONE merged diagnosis table in DEPLOY.md: the ROADMAP-named AADSTS rows (7000215 wrong client-assertion type, 7000218 bad client secret/assertion, 700025 assertion client mismatch, 50148 cert/expiry issues, 9002327-family public-client/PKCE rows) PLUS the existing `email_verified` rows — one table, symptom → cause → fix, ordered by failure point (boot → authorize → exchange). The existing table's rows are absorbed, not kept separate.

### Settings surface
- **D-133-3:** Settings-page surface = mode display + copy. The resolved mode is exposed in `/api/config` as a new `oidcMode` field ('pkce'|'secret'|'cert'), boot-derived, carrying no credential content. The settings/sign-in copy becomes mode-aware where cheap (e.g. help text). NO admin config editing in the UI — env vars remain the only config surface (boot-frozen discipline, D-130-9).
- **D-133-4:** `oidcMode` in /api/config is PUBLIC (visible to anonymous callers, next to the existing `oidcEnabled`). Rationale: mode selection is not a secret — it is observable by anyone who initiates a login (assertion vs secret vs none on the wire), and it matches the existing button-visibility flag pattern.

### Static review gates
- **D-133-5:** SC5's invariants are enforced by AUTOMATED grep-gate tests in the suite (permanent, run in `npm test`): (a) no credential variable value reaches any `logInfo`/`logWarn`/`logError` call near the OIDC code paths, (b) no `===`/`!==` comparison on credential contents (client secret, cert/key PEM, client_assertion) in `server.js`/`oidc.js`, (c) the D-02 no-oracle refusal shapes (404 equality assertions) — referencing/extending the existing assertions. Timing-safe compare discipline from the 132 review (sha256-then-timingSafeEqual, house pattern) is part of the (b) intent.

### Rotation runbooks
- **D-133-6:** A "Credential rotation" subsection inside the reworked DEPLOY.md OIDC section: secret rotation (Entra new secret → env swap → restart → old secret expiry) and cert rotation (upload new cert → env swap → restart → remove old cert in Entra), each with zero-downtime notes where Entra allows overlap.

### SEED discharge
- **D-133-7:** The SEED-261130 checklist is discharged with BOTH: checkboxes ticked in the SEED file itself (it becomes the live tracker) AND the item-by-item discharge mapping recorded in the phase SUMMARY (audit evidence).

### Env-var matrix scope
- **D-133-8:** The matrix documents ALL `OIDC_*` vars: the three mode/credential vars (`OIDC_CLIENT_SECRET`, `OIDC_CLIENT_CERT`, `OIDC_CLIENT_KEY`) plus related knobs (`OIDC_ENABLED`, `OIDC_TENANT_ID`, `OIDC_CLIENT_ID`, `OIDC_SSO_ONLY`, `OIDC_SCOPES`, `OIDC_TRUST_TENANT_EMAIL`, and the `_FILE` variants) — each with mode relevance, default, and activation effect.

### Doc validation source
- **D-133-9:** Docs are written from the implemented code + mock-IdP test knowledge + public AADSTS error-code semantics. Real-Entra verification stays with the milestone-end UAT (owner-deferred). Any UAT-discovered doc drift is a small follow-up fix, not a two-pass doc landing.

### the agent's Discretion
- Exact DEPLOY.md section ordering and heading structure within the constraints above.
- Which settings/sign-in copy strings become mode-aware (cheap, non-structural copy only).
- Grep-gate test file name and assertion granularity (follow existing test naming).
- Whether the grep gates scan all of server.js/oidc.js or scope to the OIDC region (agent should pick the false-positive-free scope).

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### The docs under rework
- `docs/DEPLOY.md` § OIDC section (lines ~280-440) — current secret-mode-only prose, the single-process limitation note (132), the existing email_verified symptom table (to be absorbed), the smoke-test checklist
- `.planning/seeds/SEED-261130-oidc-token-auth-modes.md` — the checklist to discharge item by item (SC4), including "Allow public client flows" = Yes and strict redirect-URI allowlisting for PKCE mode, cert upload for cert mode

### Mode/config implementation (the documented truth)
- `oidc.js` § readConfig + mode resolver + log family (D-130-1/D-130-9, `oidc: mode=` emission ~384)
- `server.js` § OIDC flow constants + internal routes (~356-394, ~6700-6930) — boot log line, timing-safe patterns (timingSafeHex ~373, 132's sha256-then-timingSafeEqual clock guard), errorRedirect funnel
- `server.js` § /api/config handler — where `oidcMode` joins `oidcEnabled`
- `src/core/api.js` (oidcEnabled state ~29/154/229) and `src/pages/settings.js` — settings surface wiring

### Prior-phase decisions that bind
- `.planning/phases/130-config-resolver-backward-compat-pin/130-CONTEXT.md` — D-130-1 (activation rule), D-130-2, D-130-9 (log discipline)
- `.planning/phases/131-assertion-builder-mode-dispatch/131-CONTEXT.md` — D-131-30 (no credential content in logs)
- `.planning/phases/132-flow-state-integrity-mock-idp-e2e/132-CONTEXT.md` + `132-01-SUMMARY.md` — D-132-4 (limitation note already in DEPLOY.md), timing-safe fix pattern from the review

### Requirements
- `.planning/REQUIREMENTS.md` — OIDC-12 (docs coverage), OIDC-13 (SEED discharge)

No external specs — requirements fully captured in decisions above plus the SEED checklist.

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- Existing DEPLOY.md OIDC section (smoke-test checklist, symptom table, env snippets) — the rework extends rather than replaces the structure
- Existing no-oracle 404 assertion rows in test/oidc-sso.test.mjs — referenced by the D-133-5 gates
- House timing-safe patterns (`timingSafeHex` server.js:373, the 132 clock-guard sha256-then-timingSafeEqual) — the (b) gate's target discipline
- `oidcEnabled` /api/config → src/core/api.js → button visibility pipeline — the template for adding `oidcMode`

### Established Patterns
- Boot-frozen config; no per-request process.env reads (D-130-9)
- Generic `sso=error` no-oracle failure surface (D-02)
- Log discipline: fixed-format, no interpolation of credential material (D-130-9/D-131-30)
- Docs as Markdown tables with Symptom/Cause/Fix shape (existing email_verified table)

### Integration Points
- `/api/config` handler (server.js) — new `oidcMode` field
- `src/core/api.js` state + `src/pages/settings.js` / auth page copy — mode-aware display
- `docs/DEPLOY.md` — all documentation deliverables
- `.planning/seeds/SEED-261130-oidc-token-auth-modes.md` — checkbox discharge
- New grep-gate test file — permanent suite member

</code_context>

<specifics>
## Specific Ideas

No specific requirements — open to standard approaches

</specifics>

<deferred>
## Deferred Ideas

- Timing-safe compare fix house-wide for the 5 pre-existing internal test-token routes (server.js:6732-6828) — noted as backlog observation during the 132 review; out of 133's doc-scope (code change, would need its own plan).

</deferred>

---

*Phase: 133-Docs, Settings Surface & Security Review*
*Context gathered: 2026-11-30*
