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
- **After every plan wave:** Run scoped suite (`node --test --test-concurrency=2 --test-timeout=120000` + upload, logo, backup-route, error-code files)
- **Before `/gsd-verify-work`:** Full scoped suite must be green
- **Max feedback latency:** 180 seconds
- **Constraint (from RESEARCH):** Do NOT run real tests opportunistically on each planning commit — that bypasses P6 predeclaration. Wave-1 acceptance uses synthetic TAP/event controls.

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Threat Ref | Secure Behavior | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|------------|-----------------|-----------|-------------------|-------------|--------|
| (assigned by planner) | 01 | 0 | FLK-06/UPL-01 infra | T-157-* | Owner-only scratch; sanitized durable evidence; never execute raw logs | driver/controls | `node <phase_dir>/diagnostics/driver.mjs controls` | ❌ W0 | ⬜ pending |
| (assigned by planner) | 01 | 1 | FLK-06 | T-157-* | Refuse no-match, skips, missing raw rows, wrong SHA/hash, duplicate/resumed slots | capture acceptance | `node <phase_dir>/diagnostics/driver.mjs audit-calibration --boundary <B>` | ❌ W0 | ⬜ pending |
| (assigned by planner) | 01 | 2 | UPL-01 | T-157-* | Sealed diagnosis audit; stage-identified unchanged-byte isolated red or bounded negative | isolation tracer | `node <phase_dir>/diagnostics/driver.mjs audit-calibration` | ❌ W0 | ⬜ pending |
| (assigned by planner) | 01 | 3 | FLK-06 | T-157-* | Scoped qualification; no regression of adjacent role/cap boundaries | integration | `node --test --test-concurrency=2 --test-timeout=120000 test/upload.test.mjs test/workspace-logo.test.mjs test/backup-routes.test.mjs test/error-codes.test.mjs` | ✅ | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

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
