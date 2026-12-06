---
phase: "156"
slug: "restore-lock-outbox-chase-two-independent-proofs"
# status lifecycle: draft (seeded by plan-phase) → validated (set by validate-phase §6)
# audit-milestone §5.5 distinguishes NOT-VALIDATED (draft) from PARTIAL (validated + nyquist_compliant: false) (#2117)
status: draft
nyquist_compliant: false
wave_0_complete: false
created: "2026-12-06"
---

# Phase 156 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | node:test (Node built-in test runner) |
| **Config file** | none — CLI flags only |
| **Quick run command** | `node --test --test-concurrency=2 --test-timeout=120000 test/restore-overwrite.test.mjs` |
| **Full suite command** | `node --test --test-concurrency=2 --test-timeout=120000 test/{restore-overwrite,restore-instance,restore-routes,email-outbox,backup-scheduler,pg-matrix,backup-ftp-restore-gates,backup-smb-restore-gates}.test.mjs` |
| **Estimated runtime** | ~120–300 seconds (scoped gate with live pg-matrix) |

**Combined scoped gate:** supply `POSTGRES_TEST_URL` privately for the combined gate only; `pg-matrix` drops/rebuilds its schema — never point it at a shared or developer DB. Verify the live matrix actually ran (a default skip is not engine coverage). FTP/SMB gate tests include source-shape pins: keep route seam/config plumbing intact.

---

## Sampling Rate

- **After every task commit:** Run the no-launch contract/negative controls for diagnostic tooling (`node .planning/phases/156-*/diagnostics/driver.mjs controls` pattern per plan)
- **After every plan wave:** Audit calibration/diagnosis ledger rows per wave contract (Wave 1 → calibration rows; Wave 2 → independent routes)
- **Before `/gsd-verify-work`:** Wave 3 predeclared contrast, isolated ×20 proof batches, and the scoped eight-suite gate
- **Max feedback latency:** ~300 seconds

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Threat Ref | Secure Behavior | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|------------|-----------------|-----------|-------------------|-------------|--------|
| 156-01-01 | 01 | 1 | FLK-04 | — | N/A | diagnostic calibration | exact-case FLK-04 discriminator via driver | ❌ W0 | ⬜ pending |
| 156-01-02 | 01 | 1 | FLK-05 | — | N/A | diagnostic calibration | exact-case FLK-05 discriminator via driver | ❌ W0 | ⬜ pending |
| 156-02-xx | 02 | 2 | FLK-04 | — | N/A | red-before/green-after | matched contrast per correction route | ❌ W0 | ⬜ pending |
| 156-02-xx | 02 | 2 | FLK-05 | — | N/A | red-before/green-after | matched contrast per correction route | ❌ W0 | ⬜ pending |
| 156-03-xx | 03 | 3 | FLK-04 | — | N/A | ×20 isolated no-retry | 20 fresh FLK-04 invocations on FLK-04-only correction | ✅ | ⬜ pending |
| 156-03-xx | 03 | 3 | FLK-05 | — | N/A | ×20 isolated no-retry | 20 fresh FLK-05 invocations on FLK-05-only correction | ✅ | ⬜ pending |
| 156-03-xx | 03 | 3 | Joint | — | N/A | scoped gate | eight-suite combined gate on integrated candidate | ✅ | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

**Evidence invariants (from RESEARCH.md / PROTOCOL.md):**
- `git diff --exit-code <base> <candidate> -- test/restore-overwrite.test.mjs test/helpers/server.mjs` reviewed per batch; hashes recorded — assertions preserved byte-for-byte (null lock, overwrite checks, exactly-two claims, duplicate detection)
- Pin assertion-file equivalence across diagnostic runs too
- No proof slots from calibration/diagnosis; one red fails a batch, no replacement
- No exploratory exact-case runs outside the calibration/diagnosis/proof ledgers
- Phase 159 alone gets full ordinary qualification (`npm test` unchanged)

---

## Wave 0 Requirements

- [ ] Diagnostic driver/discriminator tooling under `.planning/phases/156-*/diagnostics/` — calibration + controls for FLK-04/FLK-05
- [ ] No new application test files — only diagnostic tooling and auditable calibration/control coverage

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Owner review of correction route vs signed exception | FLK-04/05 | Route decision is owner-adjudicated per milestone protocol | Review diagnosis ledger route at checkpoint |
| Combined-gate `POSTGRES_TEST_URL` provisioning | Joint | Secret — must be supplied privately, never committed | Provide URL for scoped gate run only |

---

## Validation Sign-Off

- [ ] All tasks have `<automated>` verify or Wave 0 dependencies
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency < 300s
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
