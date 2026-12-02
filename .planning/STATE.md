---
gsd_state_version: "1.0"
milestone: v3.18
milestone_name: SSO Generic-IdP Extension
status: unknown
stopped_at: Phase 139 executed and verified
last_updated: "2026-12-02T16:35:47.469Z"
state_head: a1adfed176684b7fdc501973dff7130713494c28
progress:
  total_phases: 4
  completed_phases: 0
  total_plans: 2
  completed_plans: 0
  percent: 0
---

# STATE.md — Projects Studio

## Project Reference

- **Core value:** Self-hosted, zero-dependency, multi-tenant project-management workspace (hand-rolled Node server ~14k lines, Vite SPA, dual-engine SQLite/Postgres)
- **Current milestone:** v3.18 — SSO Generic-IdP Extension (owner-locked design `docs/draft-sso-generic-idp.md` §9 + 3 owner rulings: issuer shape with one-trailing-slash acceptance, loopback carve-out for the mock, generic cert mode Entra-validated-only, real-IdP smoke test as ship gate)
- **Current focus:** Phase 138 — Cert-mode `aud` Injection (first phase; goldens discharged first)

## Current Position

- **Phase:** 138 of 141 (v3.18)
- **Plan:** none yet — run `/gsd-plan-phase 138`
- **Status:** Roadmap created 2026-12-02
- **Progress:** ▱▱▱▱ 0/4 phases complete

## Performance Metrics

- Suite baseline: 3159 tests / 1 accepted red (`WIKI-01` untriaged-draft fence — do NOT "fix")
- Zero new runtime dependencies · zero DDL · zero pin moves (targets for this milestone)
- Pins: data-a 634 / data-v 95 / data-r 64 / verbs 86

## Requirements Coverage (16/16 mapped)

| Phase | Requirements |
|-------|--------------|
| 138 | FLOW-02 |
| 139 | CONFIG-01..04, VERIFY-01 |
| 140 | FLOW-01, FLOW-03, COMPAT-01..03 |
| 141 | DOCS-01..04, COMPAT-04, VERIFY-02 |

## Accumulated Context

### Decisions

- D-138-* pending — golden discipline: goldens written/confirmed BEFORE the `aud` refactor; any golden diff is STOP-and-justify; refactor never split from goldens (D-130/131 precedent)
- Phase 139 plan-time picks to pin: `trustTenantEmail` force-false vs refuse; `tenantId` null-or-absent config-echo semantics; rule-4 implementation edges
- Phase 140 plan-time design: pure-function extraction shape for the entra canLink/tid policy (signature + test vectors); audit tests asserting the exact `oidc: mode=` log line
- The atomic unit in Phase 140 is mandatory: override deletion (oidc.js:232/:46, server.js:45) + mock IdP reshape (`authorization_endpoint`, issuer simplification) + 17 env sites across 4 test files + doc-contract flip land together or the suite goes red mid-flight

### Blockers

- None. Owner decisions resolved pre-freeze (3 rulings recorded in REQUIREMENTS.md header).

### Watch items

- `prompt=select_account` hardcoded — confirm harmless on Keycloak in smoke test; 1-line generic-mode branch if problematic
- Authentik `email_verified` default-mapping behavior MEDIUM — verify during docs/smoke
- Generic cert mode: `aud` fix ships; kid-selection/300s-cap/PS256/Google gaps are documented-only (COMPAT-04)
- Groups claim in generic mode resolves UNMAPPED (documented, not coded — v3.19 candidate)

## Session Continuity

**Last session:** 2026-12-02T16:35:47.425Z
**Stopped at:** Phase 139 executed and verified
**Resume file:** .planning/phases/139-dual-selector-config-readconfig/139-SUMMARY.md
- **Last action:** Roadmap created for v3.18 (phases 138–141)
- **Next:** `/gsd-plan-phase 138`
- **Recent commits:** v3.17 shipped at `d52342cf..HEAD` (168 commits)
