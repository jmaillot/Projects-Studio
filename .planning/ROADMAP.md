# Roadmap: Projects Studio

## Milestones

- ✅ **v3.15 MCP v2 — the Complete Agent Surface** — Phases 126–129 (shipped 2026-11-30 — [archive](milestones/v3.15-ROADMAP.md))
- ✅ **v3.14 Backlog Debt Clearance** — Phases 121–125 (shipped 2026-11-30 — [archive](milestones/v3.14-ROADMAP.md))
- ✅ **v3.13 Sweep Fix & Picker Design** — Phases 119–120 (shipped 2026-11-29 — [archive](milestones/v3.13-ROADMAP.md))
- ✅ v3.12 Test Stability & Polish (Shipped: 2026-11-29 — Phase 118 — [archive](milestones/v3.12-ROADMAP.md))
- ✅ v3.11 Design-Language Sweep (Shipped: 2026-11-29 — Phases 116–117 — [archive](milestones/v3.11-ROADMAP.md))
- ✅ v3.10 Housekeeping Debts (Shipped: 2026-11-29 — Phases 114–115 — [archive](milestones/v3.10-ROADMAP.md))
- ✅ v3.9 Backup & Settings UI Refresh (Shipped: 2026-11-29 — Phases 111–113 — [archive](milestones/v3.9-ROADMAP.md))
- ✅ v3.8 Governance UI Refresh (Shipped: 2026-11-29 — Phases 109–110 — [archive](milestones/v3.8-ROADMAP.md))
- ✅ v3.7 Mappings UX & Team Mapping (Shipped: 2026-11-29 — Phases 106–108 — [archive](milestones/v3.7-ROADMAP.md))
- ✅ v3.6 Entra ID Mappings & Restore Sources (Shipped: 2026-11-28 — Phases 101–105 — [archive](milestones/v3.6-ROADMAP.md))
- ✅ v3.5 Backup Destinations SMB & FTP (Shipped: 2026-11-27 — Phases 96–100)
- ✅ v3.4 UX Polish & Backup Console Refinement (Shipped: 2026-11-24 — Phases 91–95)

*(full shipped-milestone history lives in PROJECT.md + CHANGELOG.md)*

---

**v3.14 Backlog Debt Clearance** (shipped 2026-11-30): closed release bookkeeping (CHANGELOG 3.13.0 + version/lock alignment + identity test), archive hygiene (18 phase dirs), the 260-file prettier gap (repo-wide `prettier --check` green, test/ last), the dead e2e gate (159 tests, 0 import aborts), and the three R-16 parks (closed "documented, cause identified, unfixed" on the settled tree) — zero product behaviour change. Full detail: [milestones/v3.14-ROADMAP.md](milestones/v3.14-ROADMAP.md).

---

## v3.15 MCP v2 — the Complete Agent Surface

**v3.15 MCP v2** (shipped 2026-11-30): the MCP server became the complete agent surface — doc tools (templates instantiators, views, labels, notifications, prefs), rich search (FTS5 + composable filters with per-row visibility), ops read-only behind capability inheritance with the D-128-1 hardened governance gate, and outbound push (per-session SSE, hollow-payload events, post-commit emit hooks, fire-and-forget delivery) — registry 51 → 61 tools, zero deps / zero DDL / zero pin moves. Full detail: [milestones/v3.15-ROADMAP.md](milestones/v3.15-ROADMAP.md).

