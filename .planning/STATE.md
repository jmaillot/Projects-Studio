---
gsd_state_version: "1.0"
milestone: v3.28
milestone_name: Zero Open
status: unknown
stopped_at: Phase 176 context gathered
last_updated: "2026-12-12T18:02:29.640Z"
state_head: 7018b8ab27a9147f3ed5f4e81992af86ed9701ed
progress:
  total_phases: 3
  completed_phases: 0
  total_plans: 5
  completed_plans: 0
current_phase_name: v3-27-debt-closure
---

# STATE.md

## Project Reference

**Core value:** Self-hosted, zero-dependency, multi-tenant PM workspace — hand-rolled Node server (~14k lines), Vite SPA, dual-engine SQLite/PostgreSQL, backup/restore across local/S3/FTP/SMB, OIDC SSO multi-mode, bilingual wiki, MCP agent surface.

**Current focus:** Milestone **v3.28 Zero Open** — close without exception every remaining open or poorly-sealed point; after this milestone `audit-open` is structurally empty and no carrier survives.

## Current Position

- **Milestone:** v3.28 Zero Open (started 2026-12-12)
- **Phase:** 176 — v3.27 Debt Closure (DEBT-01..03)
- **Status:** Not started (roadmap revised — 3 phases)
- **Progress:**

```
[░░░░░░░░░░] 0/3 phases · 0% · v3.28 Zero Open
```

## Milestone Phases

| Phase | Goal | Requirements | Status |
|-------|------|--------------|--------|
| 176 | v3.27 debt closure (WR-01..04, W-3/W-4, 172-02-02) — byte-moving work first | DEBT-01..03 | Not started |
| 177 | Evidence, re-seal & housekeeping (FLK-03/D89-01, seeds, wiki/eslint verdicts) — records-only, zero bytes | REOPEN-01..02, SEAL-01..03 | Not started |
| 178 | Gate re-freeze at new measured quadruple + release | QUAL-04 | Not started |

## Entering Baseline (v3.27 close)

- Suite: **3648 tests / 3614 pass / 0 fail / 34 skipped, exit 0**
- Candidate: `da66fe9e7a4c…` · skip digest `7b68e6aa…`
- QUAL-04's job at close: rewrite the house standard to the NEW measured quadruple.

## Key Constraints (this milestone)

- **Byte-stability ladder:** product/test byte-moving work FIRST (Phase 176), evidence/records second (177), ONE gate re-freeze at the end (178). QUAL-04 is the LAST phase; nothing may move bytes after it.
- DEBT-03 (172-02-02 human flows) is the most likely to move product bytes → Phase 176, first.
- REOPEN-01/02 are predeclared-verdict evidence phases — honest either way; no attempt manufactured without authorization.
- No new product features. No retag/re-release of v3.27. No gate-mechanism rewrite.

## Accumulated Context

### Decisions (entering this milestone)

- Tag rule (v3.27/171): code-bearing pushes to `main` require a release tag; `.planning`-only pushes exempt.
- FLK-03 terminal bounded negative re-affirmed at Phase 174 (fresh 13-cell evidence); D89-01 closed record-only citing the 2026-12-10 owner decision. Reopen conditions stand.
- W-3/W-4 routeWindow gaps: test-only. WR-01..04: CHANGELOG wording + eslint fixture assertion pin. 172-02-02: timer human flows (tick/hidden-tab/live) — automate or execute.
- All items not closed here must get an explicit verdict (terminal / fixed / waived with reason) — never a silent carry.

### Blockers

- None.

## Session Continuity

**Last session:** 2026-12-12T16:07:59.311Z
**Stopped at:** Phase 176 context gathered
**Resume file:** .planning/phases/176-v3-27-debt-closure/176-CONTEXT.md

- **Last action:** Roadmap revised per owner request — 4 phases compressed to 3 (REOPEN+SEAL folded into one records-only phase 177). Coverage re-validated: 10/10.
- **Next action:** `/gsd-plan-phase 176`.
- **Full context:** `.planning/ROADMAP.md` (phase details) · `.planning/PROJECT.md` (v3.28 goal + v3.27 shipped record) · `.planning/MILESTONES.md` (v3.27 record: gate row, prediction table, release details).
