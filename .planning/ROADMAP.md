# Roadmap: Projects Studio

## Milestones

- ✅ **v3.20 Time-Tracking MCP Tools** — Phase 144 (shipped 2026-12-04)
- ✅ **v3.19 Time Tracking — Core** — Phase 143 (shipped 2026-12-04)
- ✅ **v3.18 SSO Generic-IdP Extension** — Phases 138-142 (shipped 2026-12-03)
- ✅ **v3.17 Documentation Wiki** — Phases 134-137 (shipped 2026-12-02)
- ✅ **v3.16 OIDC Multi-Mode Token Auth** — Phases 130-133 (shipped 2026-12-01)
- ✅ **v3.15 MCP v2** — Phases 126-129 (shipped 2026-11-30)
- ✅ **v3.14 Backlog Debt Clearance** — Phases 121-125 (shipped 2026-11-30)
- ✅ **v3.13 Sweep Fix & Picker Design** — Phases 119-120 (shipped 2026-11-29)
- ✅ **v3.12 Test Stability & Polish** — Phase 118 (shipped 2026-11-29)
- ✅ **v3.11 Design-Language Sweep** — Phase 117 (shipped 2026-11-29)
- ✅ **v3.10 Housekeeping Debts** — Phase 116 (shipped 2026-11-29)
- ✅ **v3.9 Backup & Settings UI Refresh** — Phases 111-115 (shipped 2026-11-29)
- ✅ **v3.8 Governance UI Refresh** — Phases 109-110 (shipped 2026-11-29)
- ✅ **v3.7 Mappings UX & Team Mapping** — Phases 106-108 (shipped 2026-11-29)
- ✅ **v3.6 Entra ID Mappings & Restore Sources** — Phases 101-105 (shipped 2026-11-28)
- ✅ **v3.5 Backup Destinations — SMB & FTP** — Phases 96-100 (shipped 2026-11-27)
- ✅ **v3.4 UX Polish & Backup Console Refinement** — Phases 91-95 (shipped 2026-11-24)
- ✅ **v3.3 Instance Operations** — Phases 85-90 (shipped 2026-11-23)
- ✅ **v3.2 Entra Group Mapping & Governance Backlog** — Phases 80-84 (shipped 2026-11-21)
- ✅ **v3.1 Workspace Governance** — Phases 75-79 (shipped 2026-11-20)
- ✅ **v3.0 Access Control & Hardening** — Phases 65-74 (shipped 2026-11-19)
- ✅ **v2.7 Installable App (PWA)** — Phases 72-74 (shipped 2026-11-19)
- ✅ **v2.3 Consolidation & Hardening** — Phases 62-64 (shipped 2026-11-15)
- ✅ **v2.2 Notifications, Search & Delivery** — Phases 56-61 (shipped 2026-11-14)
- ✅ **v2.1 Member & Project Experience** — Phases 53-55 (shipped 2026-11-11)

## Phases

<details>
<summary>✅ v3.18 SSO Generic-IdP Extension (Phases 138-142) — SHIPPED 2026-12-03</summary>

- [x] Phase 138: Cert-mode `aud` Injection (1/1 plan) — completed 2026-12-02
- [x] Phase 139: Dual-Selector Config (`readConfig`) (1/1 plan) — completed 2026-12-02
- [x] Phase 140: Generic Flow Integration + Override Deletion (ATOMIC) (1/1 plan) — completed 2026-12-02
- [x] Phase 141: Operator Surface, Recipes & Real-IdP Ship Gate (2/2 plans) — completed 2026-12-02
- [x] Phase 142: Tech-Debt Cleanup (W1–W3) (1/1 plan) — completed 2026-12-03

Full detail: [milestones/v3.18-ROADMAP.md](milestones/v3.18-ROADMAP.md)

</details>

<details>
<summary>✅ v3.20 Time-Tracking MCP Tools (Phase 144) — SHIPPED 2026-12-04</summary>

- [x] Phase 144: Time-Tracking MCP Tools (1/1 plan) — completed 2026-12-04; release v3.21.0, CI green, +20 contract tests

Full detail: [milestones/v3.20-ROADMAP.md](milestones/v3.20-ROADMAP.md)

</details>

<details>
<summary>✅ v3.19 Time Tracking — Core (Phase 143) — SHIPPED 2026-12-04</summary>

- [x] Phase 143: Time Tracking — Core (4/4 plans) — completed 2026-12-04; UAT 10/11 clean, findings fixed in v3.20.2

Full detail: [milestones/v3.19-ROADMAP.md](milestones/v3.19-ROADMAP.md)

</details>

## Next Milestone

**Not yet defined.** Standing candidates: start/stop timer (SEED-261203-7kp — trigger NOT yet met: needs logged-usage evidence that preset logging underperforms; do not surface early), wiki debts (dead `switcherTarget`, no search empty state, empty 404 breadcrumb anchor, no Playwright fence), inert `api.oidcMode` getter, batched CI-flake stabilization. Run `/gsd-new-milestone` when ready.

### Phase 143: Time Tracking — Core

**Goal:** Per-task minute logging (presets + custom) on tasks and subtasks, written through the server API; subtree rollup with ONE shared "effective minutes" definition (double-count discipline — sum leaves, never parent+children naively); log UI in the task drawer; Time page with entries list, per-project/per-member rollups, date filter, xlsx export. Primary user: capacity/insight-driven team leads (see .planning/notes/time-tracking-exploration.md, D1–D4). MCP tools and start/stop timer deliberately deferred (SEED-261203-09i, SEED-261203-7kp).
**Requirements**: TT-01..TT-07 (assigned at planning; see PLAN frontmatter)
**Depends on:** Phase 142
**Plans:** 4/4 plans executed

Plans:
- [x] 143-01-PLAN.md — Tracer + shared helpers (effectiveMinutes/fmtMinutes) + server funnel normalize/validation/ownership (D-01, D-07, D-11, D-14, D-16)
- [x] 143-02-PLAN.md — Drawer logging UX: logtime popover, entries list, staged delete, subtask affordance, activity verbs (D-03..D-05, D-12, D-13, D-17, D-18)
- [x] 143-03-PLAN.md — Display surfaces: table Time column, board/list chips, drawer focus (D-06, D-19, D-20)
- [x] 143-04-PLAN.md — Project Time tab + xlsx export + ×5 i18n inventory sweep (D-08..D-10, D-21)
