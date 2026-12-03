---
gsd_state_version: "1.0"
milestone: v3.18
milestone_name: SSO Generic-IdP Extension
status: in_progress
stopped_at: Completed 142-01-PLAN.md
last_updated: "2026-12-03T12:28:12.874Z"
state_head: b8ef7e3979192a14500a947cd9edb3285a838e2f
progress:
  total_phases: 5
  completed_phases: 5
  total_plans: 6
  completed_plans: 6
  percent: 100
current_phase_name: tech-debt-cleanup-draft-placement-generic-sso-button-brandin
---

# STATE.md — Projects Studio

## Project Reference

- **Core value:** Self-hosted, zero-dependency, multi-tenant project-management workspace (hand-rolled Node server ~14k lines, Vite SPA, dual-engine SQLite/Postgres)
- **Current milestone:** v3.18 — SSO Generic-IdP Extension (owner-locked design `.planning/research/draft-sso-generic-idp.md` §9 [moved from `docs/` by Phase 142 W1/D-01] + 4 owner rulings: issuer shape with one-trailing-slash acceptance and path-allowed loopback, generic cert mode Entra-validated-only, real-IdP smoke test as ship gate against **Authentik + Google**)
- **Current focus:** Phase 142 — Tech-Debt Cleanup (W1–W3 + Nyquist backfill) — executed

## Current Position

- **Phase:** 142 of 5 (v3.18 milestone capstone) — plan 142-01 executed 4/4 tasks
- **Plan:** 142-01 done (4/4 tasks; commits `d5407cc8`, `6d4f259e`, `ad773058`, `b8ef7e39`); full suite 3210 tests / 3178 pass / 0 fail / 32 skipped; D-16 audit clean (oidc.js byte-identical across the plan)
- **Status:** Phase 142 executed — awaiting /gsd-verify-work; v3.18 milestone ready for ship (zero known warnings; audit W1/W2/W3 closed, phases 138–141 validated)
- **Progress:** ▰▰▰▰ 4/4 phases verified; 5/5 plans executed

## Performance Metrics

- Suite baseline: 3206 tests / 3174 pass / 0 fail / 32 skipped (Phase 142 W1/D-15 re-base — the WIKI-01 accepted red is closed; `WIKI-01` now green by absence, never weaken the gate); post-Phase-140 full gate was 3198 tests / 3165 pass / 1 fail / 32 skipped (the single red was WIKI-01)
- Post-142-W1 full gate (serial, V8): 3206 tests / 3174 pass / 0 fail / 32 skipped — WIKI-01 green by absence (draft moved to `.planning/research/draft-sso-generic-idp.md`, Phase 142 D-01/D-02); post-141-01 full gate was 3206 tests / 3173 pass / 1 fail / 32 skipped (the single red was WIKI-01, with one transient `backup-scheduler` flake documented in 141-01-SUMMARY.md)
- Zero new runtime dependencies · zero DDL · zero pin moves (targets for this milestone)
- Pins: data-a 634 / data-v 95 / data-r 64 / verbs 86

**Per-Plan Metrics:**

| Plan | Duration | Tasks | Files |
|------|----------|-------|-------|
| Phase 142 P01 | 2691s | 4 tasks | 27 files |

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

- D-141-1..13 (recorded in 141-CONTEXT.md): VERIFY-02 amended by owner ruling 4 to **Authentik + Google** (both required, no downgrade); owner executes the live sign-ins, the agent ships the checklist + `141-SMOKE.md`; recipes canonical in DEPLOY.md (`#### Microsoft Entra` + `#### Generic OIDC providers` with per-provider `#####`), wiki = summary + inline-code pointers (the renderer dead-texts hrefs outside `/wiki`), EN/FR 1:1; the stale activation sentence (DEPLOY `:370`, `.env.example:160`) is rewritten to the 139 dual selector with its two pinned assertions updated; loopback + path issuer accepted (ruling 1's "(still no path/query)" corrected, no code change); Google = Web client in secret mode; smoke-finding escalation policy (a product defect stops the phase)
- D-141-14 (owner ruling 5, from research): the discovery join was wrong for trailing-slash issuers — `ensureDisco` built `${issuer}/.well-known/...` while the validator preserves one slash (`oidc.js:554` + `:239`); Auth0 404s today (observed), Authentik almost certainly. Fix: strip the slash for the discovery URL only, keep `doc.issuer === config.issuer` (`:555`) and `claims.iss === issuer` (`:464`) exact, add one regression vector; Entra is a no-op
- [Phase 142]: D-08 realized as forced-unmapped guard form (no re-indent); entra test harness = env-gated NODE_OPTIONS --import preload in the server child (Rule 3: child-process interception)
- [Phase 142]: W1 closed the accepted WIKI-01 red by absence; baseline re-based to 3174/0/32 then 3178/0/32 after W2/W3 pins
- [Phase 142]: Nyquist backfill: 138-141 VALIDATION.md promoted (validated/true); 138 Manual-Only grep gate automated; auditor ran inline (subagent depth limit)

### Blockers

- None. Owner decisions resolved at discuss (4 rulings recorded in REQUIREMENTS.md header).

### Watch items

- `prompt=select_account` hardcoded — documented as a generic quirk (D-141-9); harmless on Google/Authentik, kept for Entra byte-identity
- Authentik `email_verified` default-mapping behavior MEDIUM — the generic recipe must carry the property-mapping step; the smoke test is where it gets proven
- Generic cert mode: `aud` fix ships; kid-selection/300s-cap/PS256/Google gaps are documented-only (COMPAT-04)
- Groups claim in generic mode resolves UNMAPPED (documented, not coded — v3.19 candidate)
- Environment: `/tmp` fills with thousands of stale `projects-*` fixture dirs and can make the backup-scheduler suite fail spuriously; clear them (or use `TMPDIR=/dev/shm`) before a gate run
- Pre-existing lint: `npx eslint oidc.js` reports two `preserve-caught-error` errors at oidc.js:175/:177 (from `84419a7a`, out of phase scope — not fixed)
- UAT deferred by owner to the end of the milestone (after Phase 141), not per-phase; VERIFY-02 scope is now settled as **Authentik + Google** by owner ruling 4

## Session Continuity

**Last session:** 2026-12-03T12:28:12.825Z
**Stopped at:** Completed 142-01-PLAN.md
**Resume file:** None
- **Last action:** Executed Phase 141 Plan 01 — 6/6 tasks, 6 atomic commits (`966c7f23`…`546b2f0b`): D-141-14 trailing-slash discovery fix + T15 vector, `.env.example` dual selector, DEPLOY §5 restructure with four provider recipes, wiki EN/FR selector-aware surface + generic section, provider-neutral quickstart/README; full serial suite green apart from the accepted WIKI-01 red
- **Next:** `/gsd-execute-phase 141` for plan 141-02 — ship `141-SMOKE.md`, owner runs the Authentik + Google live sign-ins, record the VERIFY-02 verdict
- **Recent commits:** `161af405` → `6f408ec2` → `2593d1e8` → `dcdf0e27` → `786f39e2` → `208fd202`

## Accumulated Context

### Roadmap Evolution

- Phase 142 added: Tech-Debt Cleanup (W1–W3) — draft placement, generic SSO button branding, groups-claim pin (from v3.18-MILESTONE-AUDIT.md)
