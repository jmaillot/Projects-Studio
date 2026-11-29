---
gsd_state_version: "1.0"
milestone: v3.13
milestone_name: Sweep Fix & Picker Design
status: Awaiting next milestone
stopped_at: Completed 119-01-PLAN.md — sweep throw-path fix (SF-01..04; honest failed row + guarded failure email; F1 park closed)
last_updated: "2026-11-29T11:28:39.659Z"
last_activity: 2026-11-29
last_activity_desc: Milestone v3.13 completed and archived
state_head: 5118d0f0f6697b4d8295685a4322296b38690b97
progress:
  total_phases: 2
  completed_phases: 2
  total_plans: 2
  completed_plans: 2
  percent: 100
---

# Project State: Projects Studio — v3.13

## Project Reference

- **Core value:** Self-hosted, zero-dependency, multi-tenant project-management workspace.
- **Current milestone:** v3.13 Sweep Fix & Picker Design (Phases 119–120)
- **Milestone goal:** Close the carried backup-sweep failed-row item (server-side, Phase 119) and rework the designated pickers onto the owner's captured reference patterns (client-only, Phase 120).
- **Roadmap:** `.planning/ROADMAP.md` — Phase 119 (SF-01..04), Phase 120 (PK-01..03).
- **Requirements:** `.planning/REQUIREMENTS.md` (owner rulings R-26..R-28 baked in).

## Current Position

Phase: Milestone v3.13 complete
Plan: —
Status: Awaiting next milestone
Last activity: 2026-11-29 — Milestone v3.13 completed and archived

## Performance Metrics

| Phase | Plans | Tasks | Duration | Started | Completed |
|-------|-------|-------|----------|---------|-----------|
| 120 | 1 | 5 | 1h | 2026-11-29T09:20Z | 2026-11-29T10:20Z |
| 119 | 1 | 4 | 40m | 2026-11-29T11:20Z | 2026-11-29T12:00Z |
**Per-Plan Metrics:**

| Plan | Duration | Tasks | Files |
|------|----------|-------|-------|
| Phase 120 P01 | 1h | 5 tasks | 7 files |
| Phase 119 P01 | 40m | 4 tasks | 10 files |

## Accumulated Context

### Decisions (milestone-invariant)

- **R-26 Failure email on throw path** — the throw-path fires also invoke handleBackupTaskOutcome, guarded so an email failure cannot mask the row insert.
- **R-27 UPDATE-then-INSERT** — the catch marks the stale `running` row `failed` first, then records; the record step itself is guarded.
- **R-28 Picker reference-driven rework** — the owner shows reference patterns via browse, one by one; each captured pattern is documented as the design contract and becomes the requirement. Reference fidelity over invention.
- **Picker rework is presentation-only** — client-only, unless a reference demands payload fields (then surface it, never invent). The console column parity did: two additive read-only fields on two existing GETs (granter + last sign-in), no new route, no schema change.
- **Standing gates:** zero new npm dependencies; keyed refusals ×5 locales same-commit; `data-a 634 / data-v 95 / data-r 64` (annotated same-commit: −1 data-a for the retired SA show-more, +1 data-v for the SA admin-mode pin); baseline 2836 tests / 0 documented failures (≤1 transient isolated-green).

### Todos

- (none) — v3.13 complete (119 + 120). Milestone close/archive is the owner's call.

### Blockers

- (none)

## Session Continuity

**Last session:** 2026-11-29T12:10:00.000Z
**Stopped at:** Completed 119-01-PLAN.md — the sweep throw path now records an honest `failed` row and fires the failure email
**Resume file:** `.planning/phases/119-sweep-fix-server-side/119-01-SUMMARY.md`

- **Last action:** the sweep catch fix in `server.js` (UPDATE-then-INSERT + guarded `handleBackupTaskOutcome`) and the `:198` assertion widening; the D-06 overlap test ran 20/20 isolated.
- **Next:** `/gsd-complete-milestone` for v3.13, or a new milestone — the roadmap has no queued phase.
- **Known transients (isolated-green, pre-existing):** `test/restore-overwrite.test.mjs` restore-lock family; `test/backup-scheduler.test.mjs:197` is **fixed** (Phase 119) and no longer a transient; `oidc-sso` port collision and `locale-registry-fixture` remain runner-serialization parks (R-16).

## Decisions

- [Phase 119]: the sweep catch SELECTs the task's `running` row before deciding UPDATE vs INSERT — `task_id = ?` is what keeps a concurrent MANUAL run (task_id NULL) safe from being marked failed by a scheduled fire's throw.
- [Phase 119]: the throw-path email reuses `handleBackupTaskOutcome` unchanged — its compare-and-update on `last_notified_state` is the anti-mail-storm guard, so a throw that escaped AFTER the seam's own `fail` event stays silent here.
- [Phase 119]: both the record step and the notify step keep their own try/catch → logWarn (T-87-04): history or mail trouble must never starve the remaining due tasks in the tick.
- [Phase 120]: `.selbox` is a decorative `aria-hidden` span, not an `<input>` — the picker rows are `<button role="option"|"checkbox">` (the click delegation and the team picker's `aria-activedescendant` contract need them), so a nested input would be invalid and unreachable.
- [Phase 120]: `.pk` is a standalone row primitive, NOT `.opt` + a modifier — the auth card's `.opt span` / `.opt.on .i` would repaint the box and its check, and the governance rows are `<div>`s that must not inherit card chrome.
- [Phase 120]: one search path per governance tab — the Grant button opens the shared dialog, which seeds its role from the active operator tab; `super_admin` is a client-side mode tag on the same dialog, never a server role.
- [Phase 120]: the two cascade guards (`.opt.pk .selbox { color: var(--on-accent) }`, `.opt.pk .selbox .i { color: inherit }`) are load-bearing — `auth.css`'s `.opt span` / `.opt.on .i` would otherwise paint the check accent-on-accent.
- [Phase 120]: focus restore falls back to `data-in` for TEXT controls only — a checkbox/radio group shares one `data-in` and resolving it to the group's first member would steal focus from the control the user touched.
- [Phase 101]: D-02 overrides MAP-01: GET unthrottled, DELETE throttled-before-gate (403 consumes a try)
- [Phase 101]: isUniqueViolation classifier exported from db-adapter.mjs; SC-4 mismatch = liveMembers===0; SC-1 = 403 non-operator + 404 unknown-id (no oracle)
- [Phase 106]: Option A: sync cell owns all group team writes off raw mappings; changes-only WHERE-guard upsert protects zero-write pins
- [Phase 108]: created_by captured at the 3 start-event emit sites; display name resolved server-side via left join users; additive DDL only (no schema-block/epoch registry)

## Operator Next Steps

- Start the next milestone with /gsd-new-milestone
