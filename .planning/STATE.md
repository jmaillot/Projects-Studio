---
gsd_state_version: "1.0"
milestone: none (v3.15 shipped — next milestone not started)
milestone_name: MCP v2 — the Complete Agent Surface
current_phase: 129
current_plan: Not started
status: completed
stopped_at: "v3.15 archived + tagged. Milestone closed — run /gsd-new-milestone to start the next cycle (SEED-261130-oid OIDC auth modes is the owner-confirmed seed candidate)"
last_updated: "2026-11-30T14:25:40.326Z"
last_activity: 2026-11-30
last_activity_desc: Phase 129 complete
state_head: 1af339d015efea2a078697a604d2abec06dfc991
progress:
  total_phases: 4
  completed_phases: 4
  total_plans: 7
  completed_plans: 7
  percent: 100
---

# Project State: Projects Studio — between milestones (v3.15 shipped 2026-11-30)

## Project Reference

See: `.planning/PROJECT.md` (updated 2026-11-30 at v3.15 milestone start)

- **Core value:** Self-hosted, zero-dependency, multi-tenant project-management workspace.
- **Current focus:** between milestones — v3.15 MCP v2 shipped (61-tool agent surface, SSE push). Next cycle starts with /gsd-new-milestone.
- **Roadmap:** `.planning/ROADMAP.md` — 4 phases (126–129), 25/25 requirements mapped.
- **Requirements:** `.planning/REQUIREMENTS.md` — TPL-01..03, VW-01..03, LBL-01..03, NTF-01..03,
  PREF-01, SRCH-01..03, OPS-01..05, PUSH-01..04 (25 total).
- **Research:** `.planning/research/MCP-V2.md` (HIGH) + `SUMMARY-V3.15.md`.

## Current Position

Phase: 129
Current Plan: Not started
Total Plans in Phase: 2
Status: All phases complete
Last activity: 2026-11-30 — Phase 129 complete

Progress: [██████████] 100%

## Performance Metrics

| Phase | Plans | Tasks | Duration | Started | Completed |
|-------|-------|-------|----------|---------|-----------|

**Per-Plan Metrics:**

| Plan | Duration | Tasks | Files |
|------|----------|-------|-------|
| Phase 126 P02 | ~18 min | 3 tasks | 2 files |
| Phase 127 P01 | 2h | 3 tasks | 3 files |
| Phase 128 P01 | 65m | 2 tasks | 4 files |
| Phase 128 P02 | 35m | 2 tasks | 3 files |
| Phase 129 P01 | 25m | 2 tasks | 2 files |
| Phase 129 P01 | 25m | 2 tasks | 2 files |
| Phase 129 P02 | ~70 min | 2 tasks | 4 files |

## Accumulated Context

### Decisions (milestone-invariant)

- **Ordering is load-bearing: 126 doc-surface → 127 search → 128 ops → 129 push.** Tier A
  first because it is schema-free and builds the per-user scoping/registry patterns the later
  phases reuse; search second (standalone, only hazard is the visibility-parity matrix); ops
  reads third so the `authenticate` caps change lands on a stable, larger tool surface; push
  strictly last — it is the only transport-touching phase (opens the GET channel, emits from
  `writeDoc`/`updateDoc`), quarantining its blast radius at milestone end. Phases 126→128 are
  request/response-only.
- **Ops architecture is option (b) capability inheritance** — `authenticate` loads the key
  owner's `instance_roles` and exposes `ctx.caps`; zero schema, zero new key type.
  `psk_ops_` instance keys (option (a)) stay a pre-designed upgrade path only.
- **OPS-02 is an anti-requirement, hard.** Under `SUPER_ACCESS=false`, MCP's composition must
  mirror `server.js:189-199` EXACTLY — admin keeps workspace powers, governance access refused.
  Any divergence makes MCP an accidental bypass of the owner's hardening switch. Governance
  reads additionally refuse unless `SUPER_ACCESS` is truthy at boot.
- **Tier-1 rule (carried, still true): isolated green closes nothing.** It is the expected null
  result for a contention flake — an isolated run is `--test-concurrency=1` by construction and
  deletes the second party to the race. Tier-1 evidence (deterministic reproduction, or `×3`
  consecutive full-suite green at `--test-concurrency=2`) is the only closing evidence;
  otherwise a failure closes as "documented, cause identified, unfixed".
- **D-125 contention learning (carried, still true):** full-suite singleton contention produces
  varying victims (v3.14: workspace-logo D-09/A4; backup-ftp-client T10) — do not treat a
  one-off full-suite red as a regression without checking the singleton-containment pattern;
  the three v3.14 parks are closed as "documented, cause identified, unfixed" (WINDOWS :207-209).
- **Pin discipline (FMT-08):** every intentional pin move needs a named file:line reconciliation
  BEFORE any pin edit, and no pin is edited to make a gate pass. Only sanctioned movers this
  milestone: LBL (data-a/data-v) and NTF (verbs).
- **Standing gates (milestone-invariant):** zero new npm dependencies (SSE writer on Node
  built-ins); `.prettierrc.json` byte-identical; pins `data-a 634 / data-v 95 / data-r 64 /
  verbs 86`; any UI string ×5 locales same commit; dual-engine SQLite+Postgres via db-adapter;
  baseline 2832/2801/31/0 at `--test-concurrency=2`, no skip, no retry; MCP stays within the
  key ⊂ user-rights model (one workspace per key, mandatory expiry, membership enforced, audit
  on read+write).

### Open questions (decided at phase discuss)

- **Phase 126 — VW blob semantics:** `run_view` returns the UI-shaped blob verbatim + `describe`
  (research recommendation) vs server-side interpretation. Confirm before shaping `run_view`.
- **Phase 126 — prefs owner-model:** `get_prefs` read-only is clean; write-shaped prefs tools
  need a per-user data owner that does not exist today — confirm read-only or defer.
- **Phase 129 — SSE lifecycle:** idle reaper policy, write-lock vs pipelined POST with the
  in-memory session registry's `res` handle — designed at discuss before any transport code.

### Todos

- Phase 126 is ready to plan. Phases 127–129 follow in order (127 content-independent of 126,
  128 needs a stable surface, 129 strictly last).

### Blockers

(none)

## Session Continuity

**Last session:** 2026-11-30T14:25:40.270Z
**Stopped at:** Phase 129 complete (2/2 plans, WR-01/WR-02 fixed, verifier 4/4 zero human items) — MILESTONE v3.15 COMPLETE (all 4 phases). Next: milestone audit then close
**Resume file:** .planning/phases/129-mcp-outbound-push/129-02-SUMMARY.md

- **Last action:** roadmap for phases 126–129 written; PROJECT.md Next Milestone Goals updated;
  MILESTONES.md v3.15 start recorded; STATE.md reset.
- **Next:** `/gsd-plan-phase 126` — the roadmap is written; no phase is planned yet.
- **Carried debt (documented, not v3.15 scope):** the three v3.14 documented-closure parks
  (full-suite contention, WINDOWS :207-209) and the 6 pre-existing e2e failures.

## Decisions

- [Phase 126]: D-126-8/9/10 landed: notif type enum ['note'], minimal project-template schema, due-only task-template anchoring (no position arg)
- [Phase 127]: search_tasks_advanced: intersection pipeline FTS(1000)→visibleTasks→filters→limit LAST; project filter resolves exact key (production contract), not prefix
- [Phase 128]: D-128-5: list_backup_runs replicates REST visible() verbatim via deps-injected membershipOf (fail-closed)
- [Phase 128]: Caps recompute per request in handle() — revocation latency one call (T-128-03); verifyChecksum deps primitive is local-only
- [Phase 128]: Governance gate hardened: MCP list_group_mappings/list_governance_findings require isInstanceAdmin AND SUPER_ACCESS at boot — deliberate documented divergence from REST's admin-alone guard (D-128-1)
- [Phase 128]: list_governance_findings is a derived projection of the group-mappings rows (one query, JS projection, evidence-only) — no second data source, no dump (D-128-2)
- [Phase 129]: 129-01: GET SSE branch rides the auth+rate-limit funnel structurally (after tooMany/cross-key/scope); capabilities field is 'subscribe' (spec-verified); emit = closure hooks post-commit outside tx; createMcp return stays {handle}
- [Phase 129]: 129-01: GET SSE branch rides the auth+rate-limit funnel structurally; capabilities field is 'subscribe' (spec-verified); emit = closure hooks post-commit outside tx; createMcp return stays {handle}
- [Phase 129]: Ops emit workspace resolved from the run row's stored scope JSON (terminal seam events carry no scope); null → instance-scoped per D-129-6
- [Phase 129]: Sweep knobs ride the createMcp deps seam via MCP_SWEEP_TICK_MS/MCP_SWEEP_TTL_MS env (tests only); production defaults 60s/30-min in mcp.js
