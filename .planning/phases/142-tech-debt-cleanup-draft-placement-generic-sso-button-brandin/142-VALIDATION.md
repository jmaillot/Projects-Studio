---
phase: "142"
slug: "tech-debt-cleanup-draft-placement-generic-sso-button-brandin"
# status lifecycle: draft (seeded by plan-phase) → validated (set by validate-phase §6)
# audit-milestone §5.5 distinguishes NOT-VALIDATED (draft) from PARTIAL (validated + nyquist_compliant: false) (#2117)
status: validated
nyquist_compliant: true
wave_0_complete: true
created: "2026-12-03"
---

# Phase 142 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | node:test (Node built-in, `.mjs` test files) |
| **Config file** | none — node:test default runner |
| **Quick run command** | `node --test test/<target>.test.mjs` |
| **Full suite command** | `node --test test/` |
| **Estimated runtime** | ~30 seconds (full suite; per-file < 2 s) |

---

## Sampling Rate

- **After every task commit:** Run the task's targeted `node --test test/<file>.test.mjs`
- **After every plan wave:** Run `node --test test/` (full suite)
- **Before `/gsd-verify-work`:** Full suite must be green
- **Max feedback latency:** 30 seconds

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Threat Ref | Secure Behavior | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|------------|-----------------|-----------|-------------------|-------------|--------|
| 142-01-01 | 01 | 1 | W1 (draft placement) | — | N/A | gate/unit | `node --test test/wiki-validation-134.test.mjs` | ✅ | ✅ green |
| 142-01-02 | 01 | 1 | W2 (entra gate) | T-142-01 | Generic-mode groups never match entra-only claim pass | unit | `node --test test/groups-sso.test.mjs` | ✅ / ✅ | ✅ green |
| 142-01-03 | 01 | 1 | W3 (SSO button) | — | N/A | i18n/unit | `node --test test/oidc-sso.test.mjs test/i18n-pages.test.mjs` | ✅ | ✅ green |
| 142-01-04 | 01 | 1 | suite re-base (D-15) | — | N/A | full suite | `flock /tmp/gr8r-test.lock npm test` | ✅ | ✅ green |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [x] Pin test for W2 (generic-mode groups never match) — delivered as two D-09 pin vectors in `test/groups-sso.test.mjs` (generic-refusal / entra-control) + `test/helpers/entra-disco-shim.mjs`
- [x] `test/i18n-pages.test.mjs` oracle table update (`continueGeneric` row) landed with the locale change in the same commit (`ad773058`)

*Existing infrastructure (node:test, 3210/3178/0/32 post-phase) covers all other phase requirements.*

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| SSO button label renders correctly per IdP mode in the live login page | W3 | Visual rendering of HTML template with locale substitution | Load `/auth` login page with `OIDC_ISSUER_URL` set to a generic IdP; confirm label is generic (not "Continue with Microsoft"); repeat with entra issuer |

---

## Validation Sign-Off

- [x] All tasks have `<automated>` verify or Wave 0 dependencies
- [x] Sampling continuity: no 3 consecutive tasks without automated verify
- [x] Wave 0 covers all MISSING references
- [x] No watch-mode flags
- [x] Feedback latency < 30s
- [x] `nyquist_compliant: true` set in frontmatter

**Approval:** validated 2026-12-03

---

## Validation Audit 2026-12-03

| Metric | Count |
|--------|-------|
| Gaps found | 0 |
| Resolved | 0 |
| Escalated | 0 |

Cross-reference (State A audit): W1 → `test/wiki-validation-134.test.mjs` green by absence (14/14); W2 → `test/groups-sso.test.mjs` 35/35 with both D-09 pins + entra shim (`test/helpers/entra-disco-shim.mjs`); W3 → `test/oidc-sso.test.mjs` (oidcIdp pin) + `test/i18n-pages.test.mjs` (continueGeneric oracle row) green; 5 locales verified; Task 4 backfill → phases 138–141 all `status: validated`. Targeted run: 154/154 across the six phase test files. Full serial suite: 3210 tests / 3178 pass / 0 fail / 32 skipped. One manual-only row remains (W3 live-page visual rendering) — legitimate per contract.
