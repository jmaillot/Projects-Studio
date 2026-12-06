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
| **Quick run command** | `node .planning/phases/156-restore-lock-outbox-chase-two-independent-proofs/diagnostics/driver.mjs controls` (no launches; available after Wave 1 implementation) |
| **Full suite command** | `node --test --test-concurrency=2 --test-timeout=120000 test/{restore-overwrite,restore-instance,restore-routes,email-outbox,backup-scheduler,pg-matrix,backup-ftp-restore-gates,backup-smb-restore-gates}.test.mjs` |
| **Estimated runtime** | ~120–300 seconds (scoped gate with live pg-matrix) |

**Combined scoped gate:** supply `POSTGRES_TEST_URL` privately for the combined gate only; `pg-matrix` drops/rebuilds its schema — never point it at a shared or developer DB. Verify the live matrix actually ran (a default skip is not engine coverage). FTP/SMB gate tests include source-shape pins: keep route seam/config plumbing intact.

---

## Sampling Rate

- **After tooling task commits:** Run the no-launch contract/negative controls (`controls`, once implemented in 156-01-02).
- **After every plan wave:** Audit calibration/diagnosis ledger rows per wave contract (Wave 1 → calibration rows; Wave 2 → independent routes)
- **Before `/gsd-verify-work`:** Wave 3 predeclared contrast, isolated ×20 proof batches, and the scoped eight-suite gate
- **Max feedback latency:** ~300 seconds

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Threat Ref | Secure Behavior | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|------------|-----------------|-----------|-------------------|-------------|--------|
| 156-01-01 | 01 | 1 | FLK-04 | T-156-01/02 | Read-only, joined fixture capture | diagnostic calibration | `audit-calibration --boundary FLK-04` | ❌ W1 | ⬜ pending |
| 156-01-02 | 01 | 1 | FLK-04/05 | T-156-01/02 | Redaction and noninterference | diagnostic calibration | `controls`; `audit-calibration` | ❌ W1 | ⬜ pending |
| 156-02-01 | 02 | 2 | FLK-04/05 | T-156-03 | Only bounded, attributable outcomes | diagnosis | `audit-diagnosis` | ❌ W2 | ⬜ pending |
| 156-02-02 | 02 | 2 | FLK-04/05 | T-156-03 | Real owner decisions for unresolved routes | routing | `audit-diagnosis --decisions` | ❌ W2 | ⬜ pending |
| 156-03-01 | 03 | 3 | First authorized FLK | T-156-04/06 | Preserve restore and alert gates | contrast + ×20 | `audit-fix-step --step 1` | ❌ W3 | ⬜ pending |
| 156-03-02 | 03 | 3 | Remaining authorized FLK | T-156-04/06 | No cross-borrowed proof | contrast + ×20 | `audit-fix-step --step 2` | ❌ W3 | ⬜ pending |
| 156-03-03 | 03 | 3 | Joint | T-156-05/06 | Owned scratch PG and tested SHA | scoped gate | `audit-closure` | ❌ W3 | ⬜ pending |

Driver verbs in the table run through the repository-root command path in the corresponding PLAN. Launches are single-use and happen only as predeclared in the task actions; audits are repeatable and do not launch fixtures. `NO_AUTHORIZED_FIX` is auditable but not proof credit.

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
