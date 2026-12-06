---
phase: "152"
slug: "evidence-backed-remediation-conditional"
# status lifecycle: draft (seeded by plan-phase) → validated (set by validate-phase §6)
# audit-milestone §5.5 distinguishes NOT-VALIDATED (draft) from PARTIAL (validated + nyquist_compliant: false) (#2117)
status: draft
nyquist_compliant: false
wave_0_complete: false
created: "2026-12-06"
---

# Phase 152 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | node:test (built-in runner) |
| **Config file** | none — `node --test` conventions |
| **Quick run command** | `node --test test/db-adapter.test.mjs` |
| **Full suite command** | `node --test test/` |
| **Estimated runtime** | ~30 seconds |

---

## Sampling Rate

> **Phase 152 override (per 152-01-PLAN execution_context):** This is a docs-only, zero-product-diff phase. Integrated suite validation is explicitly deferred to Phase 153 (ROADMAP 153-criterion-1); the `npm test` full-suite enumeration is not assumable identical. The per-task map below carries the phase's actual runtime checks.

- **After every task commit:** Run the task's own `<automated>` verify (see Per-Task Verification Map) — not `node --test test/db-adapter.test.mjs`
- **After every plan wave:** Task-level verifies only; no integrated suite run in Phase 152
- **Before `/gsd-verify-work`:** Task-level verifies green; integrated suite green is a Phase 153 gate, not a Phase 152 gate
- **Max feedback latency:** 60 seconds

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Threat Ref | Secure Behavior | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|------------|-----------------|-----------|-------------------|-------------|--------|
| 152-01-01 | 01 | 1 | STO-02 | — | N/A (evidence record, zero product diff) | evidence replay | `GSD_WAL_TRACE=1 GSD_WAL_TRACE_RUNS=5 node --test test/wal-visibility-trace.test.mjs` (JSONL validated outside the repo) | ✅ | ⬜ pending |
| 152-01-02 | 01 | 1 | FLK-02 | — | N/A (retention/escalation record) | record check | `grep` assertions on the disposition record naming the four unresolved D-89 hypotheses | ✅ (targets existing Phase 150 artifacts) | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

*Existing infrastructure covers all phase requirements.* This phase ships no product code, so no new tests are stubbed; validation reuses the Phase 151 WAL harness for the five-record evidence run.

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| none | — | — | — |

*All phase behaviors have automated verification.*

---

## Validation Sign-Off

- [ ] All tasks have `<automated>` verify or Wave 0 dependencies
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency < 60s
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
