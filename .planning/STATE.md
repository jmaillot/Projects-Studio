---
gsd_state_version: "1.0"
milestone: v3.20
current_phase: 144
current_plan: 1
status: Phase 144 executed (plan 1/1) — ready for verification
stopped_at: Completed 144-01-PLAN.md (3 commits; gate 3368/3336/0/32)
last_updated: "2026-12-04T10:51:22.799Z"
last_activity: 2026-12-04
last_activity_desc: Phase 144 P01 executed — 3 time MCP tools landed (7ffbdd25, 0a417052, a2fdfbff); full gate green
state_head: a2fdfbff3fd566149b97512f9544d3632de3e55f
progress:
  total_phases: 1
  completed_phases: 0
  total_plans: 0
  completed_plans: 0
milestone_name: Time-Tracking MCP Tools
---

# STATE.md — Projects Studio

## Project Reference

- **Core value:** Self-hosted, zero-dependency, multi-tenant project-management workspace (hand-rolled Node server ~14k lines, Vite SPA, dual-engine SQLite/Postgres)
- **Current milestone:** **v3.20 Time-Tracking MCP Tools** — requirements MT-01..MT-07 (milestones/v3.20-REQUIREMENTS.md), roadmap with Phase 144 (milestones/v3.20-ROADMAP.md)
- **Current focus:** `/gsd-verify-work` for Phase 144 (plan 144-01 executed — SUMMARY at phases/144-time-tracking-mcp-tools/144-01-SUMMARY.md)

## Current Position

Phase: 144
Current Plan: 1
Total Plans in Phase: 1
Status: Phase 144 plan 01 executed — SUMMARY written
Last activity: 2026-12-04 — Phase 144 P01 executed (3 task commits; full gate 3368 tests / 3336 pass / 0 fail / 32 skipped)

## Performance Metrics

- Suite baseline: 3206 tests / 3174 pass / 0 fail / 32 skipped (Phase 142 W1/D-15 re-base — the WIKI-01 accepted red is closed; `WIKI-01` now green by absence, never weaken the gate); post-Phase-140 full gate was 3198 tests / 3165 pass / 1 fail / 32 skipped (the single red was WIKI-01)
- Post-142-W1 full gate (serial, V8): 3206 tests / 3174 pass / 0 fail / 32 skipped — WIKI-01 green by absence (draft moved to `.planning/research/draft-sso-generic-idp.md`, Phase 142 D-01/D-02); post-141-01 full gate was 3206 tests / 3173 pass / 1 fail / 32 skipped (the single red was WIKI-01, with one transient `backup-scheduler` flake documented in 141-01-SUMMARY.md)
- Zero new runtime dependencies · zero DDL · zero pin moves (targets for this milestone)
- Pins: data-a 634 / data-v 95 / data-r 64 / verbs 86

**Per-Plan Metrics:**

| Plan | Duration | Tasks | Files |
|------|----------|-------|-------|
| Phase 142 P01 | 2691s | 4 tasks | 27 files |
| Phase 143 P01 | ~3h | 3 tasks | 18 files |
| Phase 143 P02 | 110m | 3 tasks | 10 files |
| Phase 143 P04 | 23m | 3 tasks | 10 files |
| Phase 144 P01 | ~40min | 3 tasks | 12 files |

## Requirements Coverage (16/16 mapped)

| Phase | 142 |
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
- [Phase 143]: Validation boundary uses the STORED member tz (D-16); holds are per-entry scoped refusals, never whole-PUT 403
- [Phase 143]: D-21: five-locale time catalogue + frozen data-a id set committed ahead of Wave-2 consumers; scanner DEAD_KEY_ALLOWLIST carries the prefixes until consumed
- [Phase 143]: 143-02: commitTimeEntry is server-mode-only; optimistic row + full-entries echo PUT; drafts survive refusals (stable id, D-17); staged delete keyed ws+task+subtask+entry (D-18)
- [Phase 143]: 143-02: copy paths (dupTask/dupProject/recurrence) strip time history at the clone; i18n-shell data-v pin 95→96 (preset buttons)
- [Phase 143]: 143-04: one shared selection model (selectProjectTimeRows) backs tab AND export; export gate = member rank AND canManageProject (viewer-lead read-only); XLSX text all literal shared strings; export headers English-neutral literals (D-21)
- [Phase 144]: D-144-1/4/5: task_time wire {total,entries,subtasks} with canonical fields + roster-resolved names; member sees own rows, admin/owner all, viewer totals-only
- [Phase 144]: D-144-8: workspace_time_report composes rollupTimeRows(selectProjectTimeRows(...)) outputs only — zero entry arithmetic in mcp.js
- [Phase 144]: D-144-2/3: log_time validates and diffs INSIDE writeDoc's edit callback on the live doc; viewer refusal precedes writeDoc; actor identity is ctx.membership.member_id
- [Phase 144]: Append-only is an opt-in flag on the ONE diffTimeEntries (appendOnly:true) — REST replace-mode behavior byte-identical
- [Phase 144]: findVisibleTaskRef is a time-only resolver (exact opaque id then case-folded full key); findVisibleTask untouched
- [Phase 144]: 144 RPC fixtures boot a dedicated second server child in mcp-ops.test.mjs — signup limiter is 5/hour per process and 128 already spends two

### Blockers

- None. Owner decisions resolved at discuss (4 rulings recorded in REQUIREMENTS.md header).

### Watch items

- `prompt=select_account` hardcoded — documented as a generic quirk (D-141-9); harmless on Google/Authentik, kept for Entra byte-identity
- Authentik `email_verified` default-mapping behavior MEDIUM — the generic recipe must carry the property-mapping step; the smoke test is where it gets proven
- Generic cert mode: `aud` fix ships; kid-selection/300s-cap/PS256/Google gaps are documented-only (COMPAT-04)
- Groups claim in generic mode resolves UNMAPPED (documented, not coded — future candidate)
- [Phase 143]: activity attributes subtask entries to the task name (D-12 verbs are task-scoped — accepted at UAT, F3)
- Environment: `/tmp` fills with thousands of stale `projects-*` fixture dirs and can make the backup-scheduler suite fail spuriously; clear them (or use `TMPDIR=/dev/shm`) before a gate run
- Pre-existing lint: `npx eslint oidc.js` reports two `preserve-caught-error` errors at oidc.js:175/:177 (from `84419a7a`, out of phase scope — not fixed)
- UAT deferred by owner to the end of the milestone (after Phase 141), not per-phase; VERIFY-02 scope is now settled as **Authentik + Google** by owner ruling 4

## Session Continuity

**Last session:** 2026-12-04T10:50:48.961Z
**Stopped at:** Completed 144-01-PLAN.md (3 commits; gate 3368/3336/0/32)
**Resume file:** None
- **Last action:** Closed out milestone v3.19 (Time Tracking — Core): UAT report (10/11 clean), F1/F2 fixes shipped in v3.20.2 (CI + Pages green), ROADMAP/STATE/MILESTONES updated, phase dir archived to milestones/v3.19-phases/
- **Next:** `/gsd-new-milestone` — Time-Tracking MCP Tools (seed SEED-261203-09i): `log_time`, `task_time`, `workspace_time_report` consuming the shared effectiveMinutes helper; contract tests per test/mcp.test.mjs precedents; no UI
- **Recent commits:** `899d343e` (UAT report) → `51faea79` (F1+F2 fixes) → `2aeabdbe` (v3.20.2)

## Accumulated Context

### Roadmap Evolution

- Phase 142 added: Tech-Debt Cleanup (W1–W3) — draft placement, generic SSO button branding, groups-claim pin (from v3.18-MILESTONE-AUDIT.md)
- Phase 143 added: Time Tracking — Core — per-task minutes, subtree rollup, core rollups page (from /gsd-explore 2026-12-03; note: .planning/notes/time-tracking-exploration.md)

## Operator Next Steps

- `/gsd-discuss-phase 144` — kick off Phase 144 (Time-Tracking MCP Tools)
