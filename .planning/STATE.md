---
gsd_state_version: "1.0"
milestone: v3.18
milestone_name: SSO Generic-IdP Extension
status: verified
stopped_at: Phase 140 verified — ready for UAT
last_updated: "2026-12-02T20:23:30.000Z"
state_head: dcdf0e27ea7d47862a1be35666a00579fd66641b
progress:
  total_phases: 4
  completed_phases: 3
  total_plans: 3
  completed_plans: 3
  percent: 75
current_phase_name: generic-flow-integration-override-deletion-atomic
---

# STATE.md — Projects Studio

## Project Reference

- **Core value:** Self-hosted, zero-dependency, multi-tenant project-management workspace (hand-rolled Node server ~14k lines, Vite SPA, dual-engine SQLite/Postgres)
- **Current milestone:** v3.18 — SSO Generic-IdP Extension (owner-locked design `docs/draft-sso-generic-idp.md` §9 + 3 owner rulings: issuer shape with one-trailing-slash acceptance, loopback carve-out for the mock, generic cert mode Entra-validated-only, real-IdP smoke test as ship gate)
- **Current focus:** Phase 140 — Generic Flow Integration + Override Deletion (ATOMIC)

## Current Position

- **Phase:** 140 of 141 (v3.18); phases 138 and 139 complete and verified; Phase 140 executed and verified
- **Plan:** 01 — `140-01-PLAN.md` (5 sequential tasks, wave 1, one atomic commit, D-140-13) — complete
- **Status:** Phase 140 verified 2026-12-02 — 8/8 must-haves VERIFIED; awaiting UAT (`/gsd-verify-work 140`)
- **Progress:** ▰▰▰▱ 3/4 phases verified

## Performance Metrics

- Suite baseline: 3182 tests / 1 accepted red (`WIKI-01` untriaged-draft fence — do NOT "fix"); post-Phase-140 full gate: 3198 tests / 3165 pass / 1 fail / 32 skipped (the single red is WIKI-01)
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

- D-138-1..6 (recorded in 138-SUMMARY.md): `aud` injected as a builder dep; entra goldens byte-frozen; generic `aud` = discovery `token_endpoint` (seam only)
- D-139-1..10 (recorded in 139-01-SUMMARY.md): selector semantics (`OIDC_ISSUER_URL` vs `OIDC_TENANT_ID`, ambiguity refuses, neither = SSO off); raw-verbatim issuer validation with the §9-1 rule table; generic cert branch guarded on an undefined `assertionAud`; enum-only `idp=` boot log; no server.js change
- D-140-1..13 (recorded in 140-CONTEXT.md): async `buildAuthUrl` from discovery `authorization_endpoint` (generic completeness only); generic cert `aud` = discovery `token_endpoint`; generic linking = verified email (`canLink=true`, claim-literal); `resolveEmailTrust` pure helper in oidc.js for the Entra tid/canLink/trust policy (unit vectors in `oidc-config.test.mjs`); mock issuer = origin + `authorization_endpoint`; 17 env sites migrate to `OIDC_ISSUER_URL` (e2e suites become generic, Entra policy covered by unit vectors); doc-contract flip removes the override row; one plan / one atomic commit
- The atomic unit in Phase 140 is mandatory: override deletion (oidc.js:267/:46, server.js:45) + mock IdP reshape (`authorization_endpoint`, issuer origin) + 20 env sites across 4 test files (17 `OIDC_ISSUER_OVERRIDE` occurrences in oidc-sso alone) + doc-contract flip land together; never commit a red window

### Blockers

- None. Owner decisions resolved pre-freeze (3 rulings recorded in REQUIREMENTS.md header).

### Watch items

- `prompt=select_account` hardcoded — confirm harmless on Keycloak in smoke test; 1-line generic-mode branch if problematic
- Authentik `email_verified` default-mapping behavior MEDIUM — verify during docs/smoke
- Generic cert mode: `aud` fix ships; kid-selection/300s-cap/PS256/Google gaps are documented-only (COMPAT-04)
- Groups claim in generic mode resolves UNMAPPED (documented, not coded — v3.19 candidate)
- Environment: `/tmp` fills with thousands of stale `projects-*` fixture dirs and can make the backup-scheduler suite fail spuriously; clear them (or use `TMPDIR=/dev/shm`) before a gate run
- Pre-existing lint: `npx eslint oidc.js` reports two `preserve-caught-error` errors at oidc.js:177/:179 (from `84419a7a`, out of phase scope — not fixed)
- UAT deferred by owner to the end of the milestone (after Phase 141), not per-phase; the available real IdP is **Authentik only**, while ROADMAP VERIFY-02 names Google + Keycloak — reconcile the smoke-test scope at the Phase 141 discuss, do not silently rewrite the criterion

## Session Continuity

**Last session:** 2026-12-02T20:23:30.000Z
**Stopped at:** Phase 140 verified — ready for UAT
**Resume file:** .planning/phases/140-generic-flow-integration-override-deletion-atomic/140-VERIFICATION.md
- **Last action:** Phase 140 verified — 8/8 must-haves VERIFIED (FLOW-01/03, COMPAT-01/02/03); gates re-run independently; verifier's cosmetic JSDoc advisory fixed in `dcdf0e27`; ROADMAP ticked
- **Next:** Phase 141 discuss (`/gsd-discuss-phase 141`) — owner defers UAT to the milestone end; Authentik is the only available real IdP (reconcile VERIFY-02 scope)
- **Recent commits:** `48c52482` → `22032164` → `2fd6bb9d` → `161af405` → `6f408ec2` → `2593d1e8` → `dcdf0e27`
