---
phase: "157"
slug: "upload-413-chase-isolation-verdict"
# status lifecycle: draft (seeded by plan-phase) → validated (set by validate-phase §6)
# audit-milestone §5.5 distinguishes NOT-VALIDATED (draft) from PARTIAL (validated + nyquist_compliant: false) (#2117)
status: draft
nyquist_compliant: false
wave_0_complete: false
created: "2026-12-06"
---

# Phase 157 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | Node built-in test runner (`node --test`), Phase 157 diagnostic driver |
| **Config file** | none — existing `test/*.test.mjs` layout; 157 driver built in Wave 0 |
| **Quick run command** | `node .planning/phases/157-upload-413-chase-isolation-verdict/diagnostics/driver.mjs controls` |
| **Full suite command** | `node --test --test-concurrency=2 --test-timeout=120000 test/upload.test.mjs test/workspace-logo.test.mjs test/backup-routes.test.mjs test/error-codes.test.mjs` |
| **Estimated runtime** | ~60–180 seconds (scoped suite); driver controls < 10 s |

---

## Sampling Rate

- **After every task commit:** Run driver controls (capture/ledger acceptance — cheap, no real test execution)
- **After every plan wave:** Run sealed read-only audits. Run the scoped suite once on the authorized correction-only candidate after matched contrast and 20/20 proof; never run it for sampling on the other waves or on non-fix branches.
- **Before `/gsd-verify-work`:** The qualified-fix branch must have exact-candidate non-retried scoped green evidence; non-fix branches must document an explicit non-run and zero proof credit.
- **Max sampling feedback latency:** 180 seconds for controls and sealed audits. The loaded diagnosis replay, matching loaded contrast if required, and full proof batch are budgeted evidence collection, not quick feedback checks.
- **Constraint (from RESEARCH and D-01/D-02):** No opportunistic real test runs. Run synthetic controls before the first launch; Wave 1 also consumes C1-I01 exactly once as the counted tracer, after predeclaration. Verifiers never launch the case again.

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Threat Ref | Secure Behavior | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|------------|-----------------|-----------|-------------------|-------------|--------|
| 157-01-01 | 01 | 1 | FLK-06, UPL-01 | T-157-01–03 | Reject no-match, wrong SHA/hash, duplicate slots and missing raw; private scratch and reviewed excerpts | controls + real tracer audit | `node .planning/phases/157-upload-413-chase-isolation-verdict/diagnostics/driver.mjs audit-calibration --boundary FLK-06` | ❌ W0 | ⬜ pending |
| 157-01-02 | 01 | 1 | FLK-06 | T-157-01–02 | Separate historical stage from lifecycle evidence; never execute raw logs | controls + historical audit | `node .planning/phases/157-upload-413-chase-isolation-verdict/diagnostics/driver.mjs controls` and `node .planning/phases/157-upload-413-chase-isolation-verdict/diagnostics/driver.mjs audit-calibration` | ❌ W0 | ⬜ pending |
| 157-02-01 | 02 | 2 | FLK-06, UPL-01 | T-157-04–05 | Independent routes; no verdict from loaded reds, partial negatives or provenance alone | sealed diagnosis audit | `node .planning/phases/157-upload-413-chase-isolation-verdict/diagnostics/driver.mjs audit-diagnosis` | ❌ built in 02 | ⬜ pending |
| 157-02-02 | 02 | 2 | FLK-06, UPL-01 | T-157-05 | Approval attributed to actual owner; no unqualified exception | owner checkpoint + audit | `node .planning/phases/157-upload-413-chase-isolation-verdict/diagnostics/driver.mjs audit-diagnosis --decisions` | ❌ built in 02 | ⬜ pending |
| 157-03-01 | 03 | 3 | FLK-06 | T-157-06, T-157-08 | Match contrast and twenty clean exact-SHA slots or explicit blocked branch | sealed qualification audit | `node .planning/phases/157-upload-413-chase-isolation-verdict/diagnostics/driver.mjs audit-fix-step --step 1` | ❌ built in 03 | ⬜ pending |
| 157-03-02 | 03 | 3 | FLK-06, UPL-01 | T-157-07–08 | Preserve adjacent guards, exact candidate and independent outcomes | scoped suite (fix only) + final read-only audit | `node .planning/phases/157-upload-413-chase-isolation-verdict/diagnostics/driver.mjs audit-closure` | ❌ audit built in 03; suite exists | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements (preflight inside the Wave 1 tracer)

- [ ] Phase 157 diagnostic driver (`diagnostics/driver.mjs`) — controls, audit-calibration, boundary selection
- [ ] Audited passive capture + historical evidence retention (raw CI excerpts retrieved before expiry)
- [ ] Parser/refusal controls (reject no-match, wrong SHA/hash, duplicate/resumed slots)
- [ ] Anchor checkout for unchanged-byte diagnosis (Phase 156 `server.js` correction is on current main)

*No new permanent harness/framework required.*

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Human route checkpoint if diagnosis blocked/exception | FLK-06 | Human decision gate per PROTOCOL.md | Review blocked/exception evidence, choose route |
| ×20 isolated no-retry proof supervision | FLK-06 | Budgeted execution under predeclared accounting | Run proof battery, capture ledger, verify 20/20 or record partial |

---

## Validation Sign-Off

- [ ] All tasks have `<automated>` verify or Wave 0 dependencies
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency < 180s
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
