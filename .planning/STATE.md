---
gsd_state_version: "1.0"
milestone: v3.13
milestone_name: Sweep Fix & Picker Design
status: initialized
stopped_at: Completed 120-01-PLAN.md — picker design rework (PK-01..03; boxed-selection rows on the team + assignee pickers)
last_updated: "2026-11-29T10:20:00.000Z"
state_head: e8117e1c
progress:
  total_phases: 2
  completed_phases: 1
  total_plans: 1
  completed_plans: 1
  percent: 50
---

# Project State: Projects Studio — v3.13

## Project Reference

- **Core value:** Self-hosted, zero-dependency, multi-tenant project-management workspace.
- **Current milestone:** v3.13 Sweep Fix & Picker Design (Phases 119–120)
- **Milestone goal:** Close the carried backup-sweep failed-row item (server-side, Phase 119) and rework the designated pickers onto the owner's captured reference patterns (client-only, Phase 120).
- **Roadmap:** `.planning/ROADMAP.md` — Phase 119 (SF-01..04), Phase 120 (PK-01..03).
- **Requirements:** `.planning/REQUIREMENTS.md` (owner rulings R-26..R-28 baked in).

## Current Position

- **Phase:** 120 — 120-01 complete (1/1 plans; Phase 119 not started)
- **Status:** Phase 120 done — the team + assignee pickers adopt the captured boxed-selection pattern; Phase 119 (server-side sweep fix) is next
- **Progress:** ▰▰▱▱▱ 120-01

## Performance Metrics

| Phase | Plans | Tasks | Duration | Started | Completed |
|-------|-------|-------|----------|---------|-----------|
| 120 | 1 | 5 | 1h | 2026-11-29T09:20Z | 2026-11-29T10:20Z |
**Per-Plan Metrics:**

| Plan | Duration | Tasks | Files |
|------|----------|-------|-------|
| Phase 120 P01 | 1h | 5 tasks | 7 files |

## Accumulated Context

### Decisions (milestone-invariant)

- **R-26 Failure email on throw path** — the throw-path fires also invoke handleBackupTaskOutcome, guarded so an email failure cannot mask the row insert.
- **R-27 UPDATE-then-INSERT** — the catch marks the stale `running` row `failed` first, then records; the record step itself is guarded.
- **R-28 Picker reference-driven rework** — the owner shows reference patterns via browse, one by one; each captured pattern is documented as the design contract and becomes the requirement. Reference fidelity over invention.
- **Picker rework is presentation-only** — client-only, unless a reference demands payload fields (then surface it, never invent). The console column parity did: two additive read-only fields on two existing GETs (granter + last sign-in), no new route, no schema change.
- **Standing gates:** zero new npm dependencies; keyed refusals ×5 locales same-commit; `data-a 634 / data-v 95 / data-r 64` (annotated same-commit: −1 data-a for the retired SA show-more, +1 data-v for the SA admin-mode pin); baseline 2836 tests / 0 documented failures (≤1 transient isolated-green).

### Todos

- **Phase 119 (SF-01..04)** — the carried server-side backup-sweep failed-row item: catch-block UPDATE-then-INSERT, throw-path failure email, `backup-scheduler.test.mjs:198` widening, consumer safety. Not started.

### Blockers

- (none)

## Session Continuity

**Last session:** 2026-11-29T10:20:00.000Z
**Stopped at:** Completed 120-01-PLAN.md — team + assignee pickers on the captured boxed-selection pattern
**Resume file:** `.planning/phases/120-picker-design-rework/120-01-SUMMARY.md`

- **Last action:** the focus-loss fix in `src/shell/render.js` (id-less `data-in` text fields now survive the re-render) + the picker rework; both verified in browse on the real app.
- **Next:** `/gsd-plan-phase 119` — the carried server-side sweep failed-row item (SF-01..04).
- **Known transients (both isolated-green, pre-existing):** `test/restore-overwrite.test.mjs` restore-lock family and `test/backup-scheduler.test.mjs:197` — the latter IS the SF-03 item Phase 119 fixes.

## Decisions

- [Phase 120]: `.selbox` is a decorative `aria-hidden` span, not an `<input>` — the picker rows are `<button role="option"|"checkbox">` (the click delegation and the team picker's `aria-activedescendant` contract need them), so a nested input would be invalid and unreachable.
- [Phase 120]: `.pk` is a standalone row primitive, NOT `.opt` + a modifier — the auth card's `.opt span` / `.opt.on .i` would repaint the box and its check, and the governance rows are `<div>`s that must not inherit card chrome.
- [Phase 120]: one search path per governance tab — the Grant button opens the shared dialog, which seeds its role from the active operator tab; `super_admin` is a client-side mode tag on the same dialog, never a server role.
- [Phase 120]: the two cascade guards (`.opt.pk .selbox { color: var(--on-accent) }`, `.opt.pk .selbox .i { color: inherit }`) are load-bearing — `auth.css`'s `.opt span` / `.opt.on .i` would otherwise paint the check accent-on-accent.
- [Phase 120]: focus restore falls back to `data-in` for TEXT controls only — a checkbox/radio group shares one `data-in` and resolving it to the group's first member would steal focus from the control the user touched.
- [Phase 101]: D-02 overrides MAP-01: GET unthrottled, DELETE throttled-before-gate (403 consumes a try)
- [Phase 101]: isUniqueViolation classifier exported from db-adapter.mjs; SC-4 mismatch = liveMembers===0; SC-1 = 403 non-operator + 404 unknown-id (no oracle)
- [Phase 106]: Option A: sync cell owns all group team writes off raw mappings; changes-only WHERE-guard upsert protects zero-write pins
- [Phase 108]: created_by captured at the 3 start-event emit sites; display name resolved server-side via left join users; additive DDL only (no schema-block/epoch registry)
