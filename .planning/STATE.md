---
gsd_state_version: "1.0"
milestone: v3.23
milestone_name: "[Leftovers Sweep — Transient Chase & Retained Items]"
status: unknown
stopped_at: Phase 154 complete, ready to plan Phase 155
last_updated: "2026-12-06T14:27:33.288Z"
state_head: de74bbf2f402c6a13b2fe4976452d688f5130632
progress:
  total_phases: 6
  completed_phases: 1
  total_plans: 1
  completed_plans: 1
  percent: 17
current_phase: 155
current_phase_name: Port Ownership Chase (groups-config-api EADDRINUSE)
---

# STATE.md — Projects Studio

## Project Reference

- **Core value:** Self-hosted, zero-dependency, multi-tenant project-management workspace (hand-rolled Node server, Vite SPA, dual-engine SQLite/Postgres, backup/restore, OIDC SSO, MCP agent surface, bilingual wiki).
- **Current focus:** Milestone **v3.23 Leftovers Sweep — Transient Chase & Retained Items** — root-cause and disposition every carried item from v3.21/v3.22 (FLK-03..07, D89-01, WAL-02, UPL-01, QLG-01, QLG-02); stabilization-only, protocol locked.
- **Constraints:** zero new runtime dependencies · zero DDL · zero pin moves · zero retry masking · zero assertion weakening · root-cause-not-mask per v3.12/v3.13/v3.22 · dormant seeds stay dormant (SEED-261203-7kp, SEED-261119-f3w).

## Current Position

- **Phase:** 154 (Evidence Intake & Proof Protocol) — first of 6 (154–159)
- **Plan:** 154-01 complete (SUMMARY: `.planning/phases/154-evidence-intake-proof-protocol/154-01-SUMMARY.md`)
- **Status:** Phase 154 executed — evidence substrate + PROTOCOL.md delivered
- **Progress:** ▱▱▱▱▱▱ 0/6 phases

## Performance Metrics

| Phase | Plans | Done | Notes |
|-------|-------|------|-------|
| 154 Evidence Intake & Proof Protocol | - | - | FLK-07 |
| 155 Port Ownership Chase | - | - | FLK-03 |
| 156 Restore Lock & Outbox Chase | - | - | FLK-04, FLK-05 |
| 157 Upload 413 Chase & Isolation Verdict | - | - | FLK-06, UPL-01 |
| 158 D-89 & WAL Dispositions | - | - | D89-01, WAL-02 |
| 159 Disposition Ledger & Integrated Qualification | - | - | QLG-01, QLG-02 |

## Accumulated Context

### Decisions

- Phase numbering continues from v3.22 (ended at Phase 153) — v3.23 starts at Phase 154, no reset.
- Research-recommended ordering adopted: baseline/evidence first → port → restore (two independent proofs) → upload 413 + isolation → D-89/WAL → integrated qualification. D-89/WAL run independently of the four chases; all lanes converge at the exact candidate SHA.
- STO-02 closed (no db-adapter change required) — WAL-02 closure must not re-litigate it.

### Todos

- Fill `**Plans**` in ROADMAP.md phase details as phases are planned.
- Phase 155/156 may share a coordinated restore/helper edit lane if Phase 155 changes the shared helper — checker must verify.

### Blockers

- None.

### Key context carried

- Baseline: 3384 tests / 3351 pass / 0 fail / 33 skipped, exit 0 (33 = 32 + named intentional `GSD_WAL_TRACE` default-off harness skip per D-01).
- D-89 evidence seam repaired: `asReaderApi` shim (commit 40d7655a, smoke-proven); next terminal bundle routes to @jmaillot.
- Upload isolation carried as `isolated-result-unknown` from 152-DISPOSITION.
- Starting evidence per flake in each phase's `deferred-items.md` (149/150/151).
- v3.22 shipped tag `v3.22` → feefd23b (GHCR published, OCI revision == candidate).

## Session Continuity

**Last session:** 2026-12-06 (154-01 execution)
**Stopped at:** Phase 154 complete, ready to plan Phase 155
**Resume file:** .planning/phases/154-evidence-intake-proof-protocol/154-01-SUMMARY.md

- **Last action:** Executed 154-01 (commits 04ecaaca, a9990530): FLK-03/04/05/06/UPL-01 records opened + PROTOCOL.md written; anchor 91f0fc8f frozen; Phase 153 gate at feefd23b attributed separately; Phase 159 archive-collision handoff documented.
- **Next step:** `/gsd-execute-phase 154` remaining plans, then `/gsd-verify-work`; Phase 155 chase must cite PROTOCOL.md in canonical_refs.
- **Resume from:** 154-01-SUMMARY.md and evidence/PROTOCOL.md.
