---
gsd_state_version: "1.0"
milestone: v3.28
milestone_name: Zero Open
status: complete
stopped_at: milestone closed (v3.28.0 tagged on the measured candidate cc871c42; docker-publish job success — image shipped — with the build-job lint failure disclosed and owner-accepted "Accept as-is")
last_updated: "2026-12-13T09:30:00Z"
state_head: cc871c42891c2a41a2fe0be779f5fff847f4f1d7
progress:
  total_phases: 3
  completed_phases: 3
  total_plans: 14
  completed_plans: 14
current_phase_name: Gate Re-Freeze & Close
current_phase: 178
---

# STATE.md

## Project Reference

**Core value:** Self-hosted, zero-dependency, multi-tenant PM workspace — hand-rolled Node server (~14k lines), Vite SPA, dual-engine SQLite/PostgreSQL, backup/restore across local/S3/FTP/SMB, OIDC SSO multi-mode, bilingual wiki, MCP agent surface.

**Current focus:** Phase 178 — Gate Re-Freeze & Close

## Current Position

- **Milestone:** v3.28 Zero Open (started 2026-12-12, closed 2026-12-13)
- **Phase:** 178 — Gate Re-Freeze & Close (QUAL-04)
- **Status:** Complete — milestone closed (house standard re-frozen at the measured quadruple; `v3.28.0` tagged on the measured candidate `cc871c42`; docker-publish job `success` with the build-job lint failure disclosed and owner-accepted)
- **Progress:**

```
[▓▓▓▓▓▓▓▓▓▓] 3/3 phases · 14/14 plans · v3.28 Zero Open — CLOSED
```

## Milestone Phases

| Phase | Goal | Requirements | Status |
|-------|------|--------------|--------|
| 176 | v3.27 debt closure (WR-01..04, W-3/W-4, 172-02-02) — byte-moving work first | DEBT-01..03 | Complete |
| 177 | Evidence, re-seal & housekeeping (FLK-03/D89-01, seeds, wiki/eslint verdicts) — records-only, zero bytes | REOPEN-01..02, SEAL-01..03 | Complete |
| 178 | Gate re-freeze at new measured quadruple + release | QUAL-04 | Complete |

## Entering Baseline (v3.28 close)

- Suite: **3654 tests / 3620 pass / 0 fail / 34 skipped, exit 0**
- Candidate: `cc871c42891c2a41a2fe0be779f5fff847f4f1d7` · skip digest `7b68e6aaba297a218d50f7e9e25c7c5eec3c3b728d6a085eb53027b36e5be00e` — `state_head` is the measured candidate
- This is the frozen house standard from the single measurement recorded in `178-GATE.md` (authorized re-run, `Verdict: match`), superseding the 3648/3614/0/34 v3.27 entering baseline.

## Key Constraints (this milestone)

- **Byte-stability ladder:** product/test byte-moving work FIRST (Phase 176), evidence/records second (177), ONE gate re-freeze at the end (178). QUAL-04 is the LAST phase; nothing may move bytes after it.
- DEBT-03 (172-02-02 human flows) is the most likely to move product bytes → Phase 176, first.
- REOPEN-01/02 are predeclared-verdict evidence phases — honest either way; no attempt manufactured without authorization.
- No new product features. No retag/re-release of v3.27. No gate-mechanism rewrite.

## Accumulated Context

### Decisions (entering this milestone)

- Tag rule (v3.27/171): code-bearing pushes to `main` require a release tag; `.planning`-only pushes exempt.
- FLK-03 terminal bounded negative re-affirmed at Phase 174 (fresh 13-cell evidence); D89-01 closed record-only citing the 2026-12-10 owner decision. Reopen conditions stand.
- Phase 177 fresh evidence: the FLK-03 re-affirmation now rests on the Phase 177 13-cell run (13/13 green, anchor `0f057322`, `177-FLK03-DISPOSITION.md`); D89-01 closed definitively record-only with re-measured live locators (`177-D89-01-CLOSURE.md`); wiki v3.17 and eslint v3.18 both re-sealed on measured runs at HEAD `8e53d6d2` (`177-RESEAL-RECORD.md`); zero product/test/lint-config bytes moved (`177-ZERO-BYTE-ATTESTATION.md`). Reopen conditions stand.
- W-3/W-4 routeWindow gaps: test-only. WR-01..04: CHANGELOG wording + eslint fixture assertion pin. 172-02-02: timer human flows (tick/hidden-tab/live) — automate or execute.
- All items not closed here must get an explicit verdict (terminal / fixed / waived with reason) — never a silent carry.

### Blockers

- None (resolved: the Phase 178 gate mismatch was owner-adjudicated 2026-12-13 — one-line lint fix `3c91fb01` + exactly one authorized re-run; run 2 matched on every axis, `Verdict: match`).

## Session Continuity

**Last session:** 2026-12-13T09:30:00Z
**Stopped at:** milestone closed (Completed 178-04-PLAN.md — the v3.28 close)
**Resume file:** None

- **Last action:** Milestone v3.28 closed. 178-04 complete: the tag-triggered run **49090966843** (`headBranch == "v3.28.0"`, selected by headBranch never recency) recorded verbatim in `178-GATE.md` § Publish record — `docker-publish` job **`success`** (image `ghcr.io/jmaillot/projects-studio` shipped), run conclusion `failure` attributable solely to the build job's lint step on the tagged tree predating the `.planning`-only fix `3c91fb01`; owner disposition **Accept as-is** (2026-12-13) recorded verbatim; `v3.28-CLOSURE-RECORD.md` written (D-23) with the measurement log, 9/9 disposition, tag facts and publish record; ROADMAP Phase 178 checked, 4/4 plans, Complete 2026-12-13; byte-freedom attestation in `178-04-SUMMARY.md` — zero non-`.planning` bytes after the candidate `cc871c42`.
- **Next action:** `/gsd-new-milestone` — v3.28 Zero Open archived 2026-12-13 (see `milestones/v3.28-ROADMAP.md`, `milestones/v3.28-REQUIREMENTS.md`, `v3.28-CLOSURE-RECORD.md`). Fresh requirements come with the new milestone.
- **Full context:** `.planning/v3.28-CLOSURE-RECORD.md` · `178-GATE.md` (§ Verdict (authorized re-run), § Publish record, § Owner disposition) · `178-PREDECLARATION.md`

## Performance Metrics

| Plan | Duration | Tasks | Files |
|------|----------|-------|-------|
| Phase 177 P04 | 2m | 2 tasks | 4 files |
| Phase 178 P01 | 8m | 3 tasks | 6 files |
| Phase 178 P02 | 45m | 3 tasks | 14 files |
| Phase 178 P03 | 22m | 3 tasks | 4 files |
