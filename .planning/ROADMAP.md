# Roadmap: Projects Studio

## Milestones

- ✅ **v3.22 Wiki UX Gaps & Flake Chase** — Phases 148-153 (shipped 2026-12-06, tag v3.22)
- ✅ **v3.21 Stabilization & Debt Clearing** — Phases 145-147 (shipped 2026-12-05, tag v3.21.5)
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
<summary>✅ v3.22 Wiki UX Gaps & Flake Chase (Phases 148-153) — SHIPPED 2026-12-06</summary>

- [x] Phase 148: Wiki UX — Search Empty State & 404 Breadcrumb (2/2 plans) — completed 2026-12-06; localized zero-hit empty state + named 404 breadcrumb, unit + e2e fences
- [x] Phase 149: T2 Deterministic Replay Stabilization (1/1 plan) — completed 2026-12-05; deterministic T2 capture-then-replay + T2b contrast, ×20 proof
- [x] Phase 150: D-89 Diagnosis on the Unchanged Storage Baseline (2/2 plans) — completed 2026-12-05; pollDb instrumentation + honest non-reproduction, retain-and-escalate
- [x] Phase 151: WAL-Visibility Reproduction or Refutation (2/2 plans) — completed 2026-12-05; gated two-process trace harness, verdict REFUTED (44-row evidence)
- [x] Phase 152: Evidence-Backed Remediation (Conditional) (1/1 plan) — completed 2026-12-06; STO-02 no-adapter-change disposition, D-89 retention carried
- [x] Phase 153: Close-Out Gate & Release Publication (3/3 plans) — completed 2026-12-06; v3.22.0 published (tag v3.22, GHCR sha256:4b1e1a45…), baseline 3384/3351/0/33

Full detail: [milestones/v3.22-ROADMAP.md](milestones/v3.22-ROADMAP.md)

</details>

<details>
<summary>✅ v3.21 Stabilization & Debt Clearing (Phases 145-147) — SHIPPED 2026-12-05</summary>

- [x] Phase 145: Wiki Render Debt — `switcherTarget` Dedupe (1/1 plan) — completed 2026-12-05; 66/66 corpus parity, WR-01/WR-02 hardening
- [x] Phase 146: Playwright Wiki Fence + OIDC Getter Cleanup (2/2 plans) — completed 2026-12-05; 10× fence at retries=0, CI wiki-fence job, inert getter removed
- [x] Phase 147: CI Stabilization & Green-Baseline Close-out (4/4 plans) — completed 2026-12-05; both flakes root-caused ×20 proofs, lint discharge, baseline 3371/0/32, release v3.21.5

Full detail: [milestones/v3.21-ROADMAP.md](milestones/v3.21-ROADMAP.md)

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

<details>
<summary>✅ v3.18 SSO Generic-IdP Extension (Phases 138-142) — SHIPPED 2026-12-03</summary>

- [x] Phase 138: Cert-mode `aud` Injection (1/1 plan) — completed 2026-12-02
- [x] Phase 139: Dual-Selector Config (`readConfig`) (1/1 plan) — completed 2026-12-02
- [x] Phase 140: Generic Flow Integration + Override Deletion (ATOMIC) (1/1 plan) — completed 2026-12-02
- [x] Phase 141: Operator Surface, Recipes & Real-IdP Ship Gate (2/2 plans) — completed 2026-12-02
- [x] Phase 142: Tech-Debt Cleanup (W1–W3) (1/1 plan) — completed 2026-12-03

Full detail: [milestones/v3.18-ROADMAP.md](milestones/v3.18-ROADMAP.md)

</details>
