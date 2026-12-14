---
gsd_state_version: "1.0"
milestone: v3.29
milestone_name: Security High Fixes
current_phase: 179
current_phase_name: Backup Scope Filtering
status: planning
stopped_at: ROADMAP.md + STATE.md written for v3.29
last_updated: "2026-12-14T08:26:14.787Z"
last_activity: 2026-12-14
last_activity_desc: v3.29 roadmap created (4 phases, 5/5 requirements mapped)
state_head: ef0314b7ded98cb819e6bbfff9d3d794d64d18f1
progress:
  total_phases: 4
  completed_phases: 0
  total_plans: 2
  completed_plans: 0
---

# STATE.md

## Project Reference

**Core value:** Self-hosted, zero-dependency, multi-tenant PM workspace — hand-rolled Node server (~14k lines), Vite SPA, dual-engine SQLite/PostgreSQL, backup/restore across local/S3/FTP/SMB, OIDC SSO multi-mode, bilingual wiki, MCP agent surface.

**Current focus:** Phase 179 — Backup Scope Filtering (first of 4)

## Current Position

Phase: 179 (Backup Scope Filtering) — READY TO EXECUTE
Plan: —
Status: Roadmap created, awaiting `/gsd-plan-phase 179`
Last activity: 2026-12-14 — v3.29 roadmap created (4 phases, 5/5 requirements mapped)

## Milestone Phases

| Phase | Goal | Requirements | Status |
|-------|------|--------------|--------|
| 179 | Backup scope filtering — credential tables leave workspace/project archives (F1) | SEC-01 | Not started |
| 180 | Restore containment — manifest blob ids/paths validated inside DATA_DIR (F2) | SEC-02 | Not started |
| 181 | MCP gate alignment — visibility + manager/perm-tier parity with REST (F3 + sibling medium F7) | SEC-03, SEC-04 | Not started |
| 182 | Logo unlink containment — all four unlink sites prefix-check inside LOGOS_DIR (F4+F5) | SEC-05 | Not started |

## Entering Baseline (v3.28 close)

- Suite: **3654 tests / 3620 pass / 0 fail / 34 skipped, exit 0**
- Candidate: `cc871c42891c2a41a2fe0be779f5fff847f4f1d7` · skip digest `7b68e6aaba297a218d50f7e9e25c7c5eec3c3b728d6a085eb53027b36e5be00e` — `state_head` is the measured candidate
- Audit base: `projects-studio-run-1` at source `bbcac375` (`~/security-audit-skill/Projects-Studio/run-1/`) — 5 high findings close this milestone; the 22 medium/low findings and 8 needs-validation leads stay in backlog.

## Key Constraints (this milestone)

- **Every fix ships with a regression test that fails without the fix** — a named test pinned against the pre-fix behavior (manifest-content pin for 179, traversal-write pin for 180, gate-refusal pins for 181, sentinel-survival pin for 182).
- Milestone scope = the 5 high findings ONLY. Mediums/lows and the 8 needs-validation leads stay in backlog (SEC-06+, owner re-raises).
- Phase 181 aligns MCP gates to the REST funnel as the single source of authority — no new permission model, reuse `findVisibleProjectRef`/`canReadProject`/`requireProjectManager`/`projectPermFor`.
- Phase 182 consolidates all logo unlink sites through ONE contained resolver (defense at the resolver, not per-site patchwork).
- No new deps, no DDL unless a fix requires it, pins discipline as usual (data-a/v/r, verbs, locales ×5).

## Accumulated Context

### Decisions (entering this milestone)

- Tag rule (v3.27/171): code-bearing pushes to `main` require a release tag; `.planning`-only pushes exempt.
- Phase numbering continues from v3.28's Phase 178 → v3.29 phases are 179–182.
- Phases 181 and 182 touch disjoint surfaces (`mcp.js` vs `server.js` logo sites) — parallelizable with 179/180 if desired; 180 follows 179 on the shared archive-shape contract.
- The audit's `FINDINGS-DETAIL.md` carries per-finding remediation strategies and concrete code changes — phases reference their finding fingerprints and treat those strategies as research input, not mandate.

### Blockers

- None.

## Session Continuity

**Last session:** 2026-12-14 (roadmap creation)
**Stopped at:** ROADMAP.md + STATE.md written for v3.29
**Resume file:** None

- **Last action:** Roadmap created — 4 phases (179–182) covering SEC-01..SEC-05, traceability updated in REQUIREMENTS.md.
- **Next action:** `/gsd-plan-phase 179`
- **Full context:** `.planning/ROADMAP.md` · `~/security-audit-skill/Projects-Studio/run-1/FINDINGS-DETAIL.md`

## Performance Metrics

| Plan | Duration | Tasks | Files |
|------|----------|-------|-------|
| *(no plans executed yet this milestone)* | | | |
