---
gsd_state_version: "1.0"
milestone: v3.29
milestone_name: Security High Fixes
current_phase: 179
current_phase_name: Backup Scope Filtering
status: executing
stopped_at: Completed 179-01-PLAN.md
last_updated: "2026-12-14T08:44:05.760Z"
last_activity: 2026-12-14
last_activity_desc: Plan 179-01 executed (SEC-01 writer fix + pins)
state_head: 2de43742ef26a3b6759057e017631eb035a9bce2
progress:
  total_phases: 4
  completed_phases: 0
  total_plans: 2
  completed_plans: 1
---

# STATE.md

## Project Reference

**Core value:** Self-hosted, zero-dependency, multi-tenant PM workspace — hand-rolled Node server (~14k lines), Vite SPA, dual-engine SQLite/PostgreSQL, backup/restore across local/S3/FTP/SMB, OIDC SSO multi-mode, bilingual wiki, MCP agent surface.

**Current focus:** Phase 179 — Backup Scope Filtering

## Current Position

Phase: 179 (Backup Scope Filtering) — EXECUTING
Plan: 2 of 2
Status: Ready to execute
Last activity: 2026-12-14 — Plan 179-01 executed (SEC-01 writer fix + pins)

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

**Last session:** 2026-12-14T08:43:19.421Z
**Stopped at:** Completed 179-01-PLAN.md
**Resume file:** None

- **Last action:** Plan 179-01 executed — SEC-01 writer fix + pins (3 tasks, commits 5d6a92a6/99db5ba5/2de43742), SUMMARY written.
- **Next action:** Execute plan 179-02 (wave 2: e2e restore cases, pre-fix compatibility pin, docs/DEPLOY.md + EN+FR wiki pair, full-suite gate) — then mark SEC-01 complete (shared with 179-02).
- **Full context:** `.planning/ROADMAP.md` · `~/security-audit-skill/Projects-Studio/run-1/FINDINGS-DETAIL.md`

## Performance Metrics

| Plan | Duration | Tasks | Files |
|------|----------|-------|-------|
| *(no plans executed yet this milestone)* | | | |
| Phase 179 P01 | 10 min | 3 tasks | 3 files |

## Decisions

- [Phase 179]: tablesForScope instance branch returns the frozen TABLES array by reference (identity-pinned in test) so the DR path is provably unchanged
- [Phase 179]: CREDENTIAL_TABLES lives test-side only - the writer never grows a second classification list (single allow-list doctrine, export/restore.js:47-51)
- [Phase 179]: Old-contract assertions re-pinned in the same plan/commit as the fix (project 22-table pin, three skip-report sites) so the suite is green at every commit
