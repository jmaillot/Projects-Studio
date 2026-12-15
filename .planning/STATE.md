---
gsd_state_version: "1.0"
milestone: none (v3.29 shipped — next milestone not yet defined)
milestone_name: Security High Fixes
current_phase: 184
status: completed
stopped_at: Milestone v3.29 archived — ready for /gsd-new-milestone
last_updated: "2026-12-15T10:23:55.772Z"
last_activity: 2026-12-15
last_activity_desc: Phase 184-campaign-residue-hardening complete
state_head: c0b5ff329798c03808577423e8b73cf9e43fbd0b
progress:
  total_phases: 6
  completed_phases: 5
  total_plans: 10
  completed_plans: 10
  percent: 83
---

# STATE.md

## Project Reference

**Core value:** Self-hosted, zero-dependency, multi-tenant PM workspace — hand-rolled Node server (~14k lines), Vite SPA, dual-engine SQLite/PostgreSQL, backup/restore across local/S3/FTP/SMB, OIDC SSO multi-mode, bilingual wiki, MCP agent surface.

**Current focus:** Phase 183 — Restore Read-Path Containment

## Current Position

Phase: 184-campaign-residue-hardening
Plan: Not started
Status: All phases complete
Last activity: 2026-12-15 — Phase 184-campaign-residue-hardening complete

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

**Last session:** 2026-12-14T13:55:03.888Z
**Stopped at:** Phase 184-campaign-residue-hardening complete — all phases complete
**Resume file:** .planning/phases/180-restore-containment/180-CONTEXT.md

- **Last action:** Plan 179-01 executed — SEC-01 writer fix + pins (3 tasks, commits 5d6a92a6/99db5ba5/2de43742), SUMMARY written.
- **Next action:** Execute plan 179-02 (wave 2: e2e restore cases, pre-fix compatibility pin, docs/DEPLOY.md + EN+FR wiki pair, full-suite gate) — then mark SEC-01 complete (shared with 179-02).
- **Full context:** `.planning/ROADMAP.md` · `~/security-audit-skill/Projects-Studio/run-1/FINDINGS-DETAIL.md`

## Performance Metrics

| Plan | Duration | Tasks | Files |
|------|----------|-------|-------|
| *(no plans executed yet this milestone)* | | | |
| Phase 179 P01 | 10 min | 3 tasks | 3 files |
| Phase 179 P02 | 21 min | 3 tasks | 4 files |

## Decisions

- [Phase 179]: tablesForScope instance branch returns the frozen TABLES array by reference (identity-pinned in test) so the DR path is provably unchanged
- [Phase 179]: CREDENTIAL_TABLES lives test-side only - the writer never grows a second classification list (single allow-list doctrine, export/restore.js:47-51)
- [Phase 179]: Old-contract assertions re-pinned in the same plan/commit as the fix (project 22-table pin, three skip-report sites) so the suite is green at every commit
- [Phase 179]: Pre-fix-shape tolerance pinned test-side: a re-widened 22-table workspace archive restores through the untouched reader (export/restore.js zero-diff), operational rows reported from the manifest, never inserted — SC3 - archives published before the fix are immutable and cannot be re-minted; tolerance must be exercised, never a reader-side branch
- [Phase 179]: Tier boundary documented canonical-first (DEPLOY.md §9 → EN → FR wiki); pre-change scoped archives stated as credential-bearing and immutable by design — no remediation claim — T-179-07/T-179-09: the docs are the only place an operator learns what a scoped archive contains; over-claiming remediation would be false
- [Phase 179]: SC4 recorded as a one-time manual red-then-green replay against 5d6a92a6^ (pre exit 1, post 21/21/0, backup.js restored byte-identically) — never a CI step; the verbatim 3.29.0 CHANGELOG bullet is queued in 179-02-SUMMARY.md for the milestone close — T-179-10/T-179-11: falsifiability requires mutating a tracked production file mid-run; the CHANGELOG is mechanically pinned by release-identity
