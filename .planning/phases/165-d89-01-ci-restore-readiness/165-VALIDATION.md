---
phase: "165"
slug: "d89-01-ci-restore-readiness"
# status lifecycle: draft (seeded by plan-phase) → validated (set by validate-phase §6)
# audit-milestone §5.5 distinguishes NOT-VALIDATED (draft) from PARTIAL (validated + nyquist_compliant: false) (#2117)
status: draft
nyquist_compliant: false
wave_0_complete: false
created: "2026-12-08"
---

# Phase 165 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | node:test (Node v24.21.0 built-in runner) |
| **Config file** | none — CLI flags (`--test-concurrency=2 --test-timeout=120000`) |
| **Quick run command** | `node --test --test-concurrency=2 --test-timeout=120000 test/restore-instance.test.mjs` |
| **Full suite command** | `npm test` |
| **Estimated runtime** | restore file ~60–120 s; full suite ~several minutes (whole-suite shape is itself the variable under test) |

---

## Sampling Rate

- **After every task commit:** Run quick command (restore seam file + any new unit tests for the 165 driver/classifier)
- **After every plan wave:** Run full suite (`npm test`) — the whole-suite shape on the local machine is the proximate red reproducer
- **Before `/gsd-verify-work`:** Full suite green locally AND the CI proof workflow recorded 20/20 first-attempt
- **Max feedback latency:** ~300 s locally; CI dispatch results are wave-boundary checks, not per-task

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Threat Ref | Secure Behavior | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|------------|-----------------|-----------|-------------------|-------------|--------|
| 165-01-01 | 01 | 0 | ENV-01 | — | N/A | unit (driver selftest) | `node .planning/phases/165-d89-01-ci-restore-readiness/diagnostics/driver.mjs selftest` | ❌ W0 | ⬜ pending |
| 165-01-02 | 01 | 0 | ENV-01 | — | N/A | diag (baseline conditions) | `node .planning/phases/165-d89-01-ci-restore-readiness/diagnostics/driver.mjs conditions` | ❌ W0 | ⬜ pending |
| 165-02-01 | 02 | 1 | ENV-01 | — | N/A | diag (red capture, whole-suite shape) | `node .planning/phases/165-d89-01-ci-restore-readiness/diagnostics/driver.mjs capture --shape ci-load` | ❌ W0 | ⬜ pending |
| 165-03-01 | 03 | 2 | ENV-01 | — | N/A | fix + regression | `node --test --test-concurrency=2 --test-timeout=120000 test/restore-instance.test.mjs && npm test` | ✅ | ⬜ pending |
| 165-04-01 | 04 | 3 | ENV-01 | — | N/A | proof (CI dispatch 20/20) | `node .planning/phases/165-d89-01-ci-restore-readiness/diagnostics/driver.mjs proof --slots 20` | ❌ W0 | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

*(Exact task IDs/commands belong to the planner — the table above sketches the sampling contract; plans supersede.)*

---

## Wave 0 Requirements

- [ ] `.planning/phases/165-d89-01-ci-restore-readiness/diagnostics/` — 165 driver copied/adapted from the 164 driver pattern, with selftest + reseal (Wave-0 gap enumerated in 165-RESEARCH.md)
- [ ] Preload observer + capacity sampler stubs (temp storage, quota, scratch bytes/inodes, runner capacity conditions)
- [ ] Classifier unit tests widening the allowlist for the `:715`/`:756` seams (avoid `invalid` classification)
- [ ] Dispatch-only proof workflow in `.github/workflows/` (avoids re-running FLK-06 20× via `workflow_dispatch` inclusivity)

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Matched A/B on real runner provisioning (if causal) | ENV-01 | Requires GitHub Actions runner conditions; local tmpfs ≠ runner ext4 | Dispatch paired workflows (with/without the provisioning fix), compare red rates |

---

## Validation Sign-Off

- [ ] All tasks have `<automated>` verify or Wave 0 dependencies
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency < 300 s
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
