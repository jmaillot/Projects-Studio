---
phase: "163"
slug: "flk-04-restore-lock-lifecycle"
# status lifecycle: draft (seeded by plan-phase) → validated (set by validate-phase §6)
# audit-milestone §5.5 distinguishes NOT-VALIDATED (draft) from PARTIAL (validated + nyquist_compliant: false) (#2117)
status: draft
nyquist_compliant: false
wave_0_complete: false
created: "2026-12-07"
---

# Phase 163 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | node:test (project test suite, 3389 tests at Phase 162 gate) |
| **Config file** | none — plain `node --test` runner |
| **Quick run command** | targeted `node --test` on the lock/restore test files touched by the task |
| **Full suite command** | project ordinary gate (same lane as Phase 162's sealed witness gate) |
| **Estimated runtime** | ~full gate per Phase 162 sealed witness |

---

## Sampling Rate

- **After every task commit:** Run the targeted lock/restore test files for the task
- **After every plan wave:** Run the ordinary gate (full suite)
- **Before `/gsd-verify-work`:** Full suite must be green
- **Max feedback latency:** ordinary gate duration (per Phase 162 sealed witness)

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Threat Ref | Secure Behavior | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|------------|-----------------|-----------|-------------------|-------------|--------|
| (filled by planner per plan task) | 01 | 1 | FLAKE-02 | T-163-01.. | one durable lock owner per restore attempt | targeted + hunt/proof slots | per PLAN `<automated>` blocks | ❌ W0 | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [ ] Fail-first evidence harness for the :882 restore_lock signature (matched to sealed evidence)
- [ ] Lock claim/release CAS test fixtures (SQLite and PostgreSQL where DB ownership implicated)

*If none: "Existing infrastructure covers all phase requirements."*

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| (none expected) | FLAKE-02 | — | — |

*If none: "All phase behaviors have automated verification."*

---

## Validation Sign-Off

- [ ] All tasks have `<automated>` verify or Wave 0 dependencies
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency < ordinary gate duration
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
