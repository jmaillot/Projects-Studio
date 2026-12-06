---
gsd_state_version: "1.0"
milestone: v3.23
milestone_name: "[Leftovers Sweep — Transient Chase & Retained Items]"
status: unknown
stopped_at: Completed 156-01-PLAN.md
last_updated: "2026-12-06T17:38:08.172Z"
state_head: 8962077fd12c2d336825f1b80226f40a7a49ac91
progress:
  total_phases: 6
  completed_phases: 1
  total_plans: 7
  completed_plans: 4
current_phase: 155
current_phase_name: restore-lock-outbox-chase-two-independent-proofs
---

# STATE.md — Projects Studio

## Project Reference

- **Core value:** Self-hosted, zero-dependency, multi-tenant project-management workspace (hand-rolled Node server, Vite SPA, dual-engine SQLite/Postgres, backup/restore, OIDC SSO, MCP agent surface, bilingual wiki).
- **Current focus:** Milestone **v3.23 Leftovers Sweep — Transient Chase & Retained Items** — root-cause and disposition every carried item from v3.21/v3.22 (FLK-03..07, D89-01, WAL-02, UPL-01, QLG-01, QLG-02); stabilization-only, protocol locked.
- **Constraints:** zero new runtime dependencies · zero DDL · zero pin moves · zero retry masking · zero assertion weakening · root-cause-not-mask per v3.12/v3.13/v3.22 · dormant seeds stay dormant (SEED-261203-7kp, SEED-261119-f3w).

## Current Position

- **Phase:** 155 (Port Ownership Chase) — second of 6 (154–159)
- **Plan:** 155-01 ✅, 155-02 ✅ (keep-open decision), 155-03 ⛔ blocked by route gate
- **Status:** Phase 155 **BLOCKED (keep-open)** — 0 leakage / 722 boots; FLK-03 stays open
- **Progress:** ▰▱▱▱▱▱ 1/6 phases complete; 2/3 Phase 155 plans done

## Performance Metrics

| Phase | Plans | Done | Notes |
|-------|-------|------|-------|
| 154 Evidence Intake & Proof Protocol | - | - | FLK-07 |
| 155 Port Ownership Chase | 3 | 2/3 | FLK-03 — blocked keep-open |
| 156 Restore Lock & Outbox Chase | - | - | FLK-04, FLK-05 |
| 157 Upload 413 Chase & Isolation Verdict | - | - | FLK-06, UPL-01 |
| 158 D-89 & WAL Dispositions | - | - | D89-01, WAL-02 |
| 159 Disposition Ledger & Integrated Qualification | - | - | QLG-01, QLG-02 |
**Per-Plan Metrics:**

| Plan | Duration | Tasks | Files |
|------|----------|-------|-------|
| Phase 156 P01 | 78m | 2 tasks | 6 files |

## Accumulated Context

### Decisions

- Phase numbering continues from v3.22 (ended at Phase 153) — v3.23 starts at Phase 154, no reset.
- Research-recommended ordering adopted: baseline/evidence first → port → restore (two independent proofs) → upload 413 + isolation → D-89/WAL → integrated qualification. D-89/WAL run independently of the four chases; all lanes converge at the exact candidate SHA.
- STO-02 closed (no db-adapter change required) — WAL-02 closure must not re-litigate it.
- [Phase 156]: 156-01: reader-witness rule — the actual assertion read is an independent connection; seeing expected null/claims IS committed visibility when the writer event precedes it (40ms sidecar cannot win sub-ms races)
- [Phase 156]: 156-01: controls never launch fixtures or write ledger rows (zero proof credit); refused attempts persisted durably to evidence/calibration-refused.jsonl (P4)

### Todos

- Fill `**Plans**` in ROADMAP.md phase details as phases are planned.
- Phase 155/156 may share a coordinated restore/helper edit lane if Phase 155 changes the shared helper — checker must verify.

### Blockers

- **FLK-03 chase keep-open** (@jmaillot, 2026-12-06): diagnosis stopped at 2 completed cycles / 15 of 30 isolated attempts — **0 leakage in 722 boots**, but the historical red carries no owner/stage/boot identity (`155-HISTORICAL.md` indeterminate). Phase 155 Wave 3 (155-03) blocked by `audit-diagnosis --require-route` (ROUTE_BLOCKED, by design). Reopen via: (a) original Phase 149 raw logs with independently verifiable provenance, or (b) a traced same-signature red at anchor-equivalent bytes. Route decision recorded in `155-ROUTE.md`; reopening trigger proposed there.

### Key context carried

- Baseline: 3384 tests / 3351 pass / 0 fail / 33 skipped, exit 0 (33 = 32 + named intentional `GSD_WAL_TRACE` default-off harness skip per D-01).
- D-89 evidence seam repaired: `asReaderApi` shim (commit 40d7655a, smoke-proven); next terminal bundle routes to @jmaillot.
- Upload isolation carried as `isolated-result-unknown` from 152-DISPOSITION.
- Starting evidence per flake in each phase's `deferred-items.md` (149/150/151).
- v3.22 shipped tag `v3.22` → feefd23b (GHCR published, OCI revision == candidate).

## Session Continuity

**Last session:** 2026-12-06T17:38:08.135Z
**Stopped at:** Completed 156-01-PLAN.md
**Resume file:** None

- **Last action:** Executed 155-01 (tracer + controls calibrated, TRACER_OK/CONTROLS_OK, commits 489c4cbf→82fc57da) and 155-02 (bounded diagnosis: 2 loaded cycles, 15/30 isolated, 0 leakage / 722 boots, DIAGNOSIS_AUDIT_OK; route owner-review → owner keep-open appended, commits 39ae2c03→49dde351). Helper bytes unchanged (anchor 91f0fc8f clean throughout) → no Phase 156 coordination flag needed.
- **Next step:** `/gsd-plan-phase 156`; Phase 155 stays open pending evidence (Phase 149 raw logs or traced same-signature red — see Blockers).
- **Resume from:** 155-02-SUMMARY.md, 155-ROUTE.md (owner decision + reopening trigger), evidence/attempts.jsonl.
