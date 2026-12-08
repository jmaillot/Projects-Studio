---
phase: "164"
slug: "flk-06-upload-completion-cleanup"
# status lifecycle: draft (seeded by plan-phase) → validated (set by validate-phase §6)
# audit-milestone §5.5 distinguishes NOT-VALIDATED (draft) from PARTIAL (validated + nyquist_compliant: false) (#2117)
status: draft
nyquist_compliant: false
wave_0_complete: false
created: "2026-12-08"
---

# Phase 164 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | node --test (built-in test runner, .mjs) |
| **Config file** | none — package.json scripts only |
| **Quick run command** | `node --test --test-concurrency=2 --test-timeout=120000 test/upload.test.mjs` |
| **Full suite command** | `npm test` |
| **Estimated runtime** | ~60 seconds (upload suite), ~5 min full |

---

## Sampling Rate

- **After every task commit:** Run `node --test --test-concurrency=2 --test-timeout=120000 test/upload.test.mjs`
- **After every plan wave:** Run `npm test`
- **Before `/gsd-verify-work`:** Full suite must be green
- **Max feedback latency:** 120 seconds

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Threat Ref | Secure Behavior | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|------------|-----------------|-----------|-------------------|-------------|--------|
| 164-01-01 | 01 | 0 | FLAKE-03 | — | Wave 0: diagnostics trio + red capture harness | harness | `node .planning/phases/164-flk-06-upload-completion-cleanup/diagnostics/driver.mjs capture --single --require-identity-fields` | ❌ W0 | ⬜ pending |
| 164-01-02 | 01 | 1 | FLAKE-03 | — | funneled cleanup: no artifact survives a 413 | lifecycle probe | `node .planning/phases/164-flk-06-upload-completion-cleanup/diagnostics/probe-upload8.mjs --red-green` | ❌ W0 | ⬜ pending |
| 164-01-03 | 01 | 1 | FLAKE-03 | — | per-caller cells in test/upload.test.mjs | unit | `node --test --test-concurrency=2 --test-timeout=120000 test/upload.test.mjs` | ❌ W0 | ⬜ pending |
| 164-01-04 | 01 | 2 | FLAKE-03 | — | full-suite green, no collateral codes broken | regression | `npm test` | ✅ | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [ ] `.planning/phases/164-flk-06-upload-completion-cleanup/diagnostics/driver.mjs` — capture/audit driver (163 pattern)
- [ ] `.planning/phases/164-flk-06-upload-completion-cleanup/diagnostics/probe-upload8.mjs` — 4-class lifecycle probe (red→green on identical params)
- [ ] `164-DIAGNOSIS.md` — gates the fix (D-09 instrumented run slot predeclared: ≤30 diagnosis slots, distinct from 20/20 proof slots)
- [ ] New error-code cells land in `test/upload.test.mjs` (NOT error-codes.test.mjs — extraction tally is not an assertion)

*Framework: none to install — node --test already the project runner.*

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| D-09 CI-margin attribution | FLAKE-03 | Real CI margin exceeds local model; 5 ms is a model, not a measurement | Authorize `workflow_dispatch` with env-injected preload (no ci.yml edit); record allowlist deviation row if an edit proves necessary |

---

## Validation Sign-Off

- [ ] All tasks have `<automated>` verify or Wave 0 dependencies
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency < 120s
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
