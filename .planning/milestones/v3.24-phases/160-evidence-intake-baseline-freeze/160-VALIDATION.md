---
phase: "160"
slug: "evidence-intake-baseline-freeze"
# status lifecycle: draft (seeded by plan-phase) → validated (set by validate-phase §6)
# audit-milestone §5.5 distinguishes NOT-VALIDATED (draft) from PARTIAL (validated + nyquist_compliant: false) (#2117)
status: draft
nyquist_compliant: false
wave_0_complete: false
created: "2026-12-07"
---

# Phase 160 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | Node.js v24.21.0 shell tooling — git, sha256sum, jq, Docker, gh (no test framework; verification is evidence/digest-based per RESEARCH.md) |
| **Config file** | none — no Wave 0 framework install needed |
| **Quick run command** | `sha256sum <artifact>` / targeted `git diff … -- . ':!.planning'` |
| **Full suite command** | Phase-specific digest verification chain (see per-task map in PLAN.md) |
| **Estimated runtime** | ~5–60 seconds per check |

---

## Sampling Rate

- **After every task commit:** Run the task's `<automated>` verify command (digest check, git diff emptiness check, or ledger comparison)
- **After every plan wave:** Run the full frozen-tree re-verification (`git diff HEAD -- . ':!.planning'` empty + key digest recomputation)
- **Before `/gsd-verify-work`:** Full digest chain must pass; frozen-tree condition still holds
- **Max feedback latency:** 60 seconds

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Threat Ref | Secure Behavior | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|------------|-----------------|-----------|-------------------|-------------|--------|
| (to be filled by planner) | | | | | | digest/integrity | `sha256sum`/`git diff` based | ✅ | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- None — existing tooling (git, sha256sum, jq, Docker, gh) covers all phase requirements. No framework install.

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Real-PostgreSQL availability confirmation | ENV-01/WAL-02 | No psql/pg_isready installed; real PG instance not confirmed — D-16 escalation path is the default | Follow D-16 escalation: confirm runner access, real PG availability, storage/quota inventory with user/infra |
| Diagnosis campaign kickoff (WAL-02, D89-01) | Phase 160 SC-4 | Requires runner/infra access confirmation outside the tree | Confirm independent campaign start per D-16; record in ledger |

---

## Validation Sign-Off

- [ ] All tasks have `<automated>` verify or Wave 0 dependencies
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency < 60s
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
