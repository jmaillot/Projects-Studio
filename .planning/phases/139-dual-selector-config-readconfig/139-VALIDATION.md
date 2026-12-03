---
phase: "139"
slug: "dual-selector-config-readconfig"
# status lifecycle: draft (seeded by plan-phase) → validated (set by validate-phase §6)
# audit-milestone §5.5 distinguishes NOT-VALIDATED (draft) from PARTIAL (validated + nyquist_compliant: false) (#2117)
status: validated
nyquist_compliant: true
wave_0_complete: true
created: "2026-12-02"
---

# Phase 139 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | node:test (built-in runner), node:assert/strict |
| **Config file** | none — `node --test` suite convention |
| **Quick run command** | `node --test test/oidc-config.test.mjs` |
| **Full suite command** | `npm test` |
| **Estimated runtime** | ~120 seconds (full suite; quick run ~2s) |

---

## Sampling Rate

- **After every task commit:** Run `node --test test/oidc-config.test.mjs`
- **After every plan wave:** Run `npm test`
- **Before `/gsd-verify-work`:** Full suite must be green
- **Max feedback latency:** 2 seconds (quick run)

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Threat Ref | Secure Behavior | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|------------|-----------------|-----------|-------------------|-------------|--------|
| 139-01-01 | 01 | 1 | CONFIG-01, CONFIG-03 | T-139-01 | selector semantics: generic/entra/ambiguity/no-oracle | unit | `node --test test/oidc-config.test.mjs` | ✅ (extend) | ✅ green |
| 139-01-02 | 01 | 1 | CONFIG-02 | T-139-01 | issuer rule table: scheme, query/fragment, trailing slash (any form, ≥2 refused), loopback carve-out, path allowed | unit | `node --test test/oidc-config.test.mjs` | ✅ (extend) | ✅ green |
| 139-01-03 | 01 | 1 | CONFIG-04 | T-139-02 | boot log enum-only `idp=` field; value-free throws; log sink assertions | unit (sink) | `node --test test/oidc-config.test.mjs` | ✅ (extend) | ✅ green |
| 139-01-04 | 01 | 1 | VERIFY-01, D-139-7 | — | entra regression + full rule table gate | suite | `node --test test/oidc-sso.test.mjs test/oidc-byte-pin.test.mjs test/oidc-gates.test.mjs` + `npm test` | ✅ | ✅ green |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [x] Existing infrastructure covers all phase requirements — test/oidc-config.test.mjs owns readConfig coverage (env scaffolding + log sink at :303–311 exist); this phase only appends vectors and updates the two pinned boot-log assertions for the `idp=` field.

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| None | — | — | All phase behavior is unit-testable via env-scaffolded readConfig calls; no manual verifications needed. |

---

## Validation Sign-Off

- [x] All tasks have `<automated>` verify or Wave 0 dependencies
- [x] Sampling continuity: no 3 consecutive tasks without automated verify
- [x] Wave 0 covers all MISSING references
- [x] No watch-mode flags
- [x] Feedback latency < 5s
- [x] `nyquist_compliant: true` set in frontmatter

**Approval:** validated 2026-12-03 (Phase 142 Task 4 / D-12 Nyquist backfill — inline audit; nested subagent dispatch unavailable, workflow executed by the executor)

## Validation Audit 2026-12-03 (Phase 142 Task 4 / D-12 backfill)

| Metric | Count |
|--------|-------|
| Gaps found | 0 |
| Resolved | 0 |
| Escalated | 0 |

Evidence at promotion time: test/oidc-config.test.mjs 88/88 (T1/T10–T15 selector + rule-table + boot-log vectors all present), test/oidc-byte-pin.test.mjs + test/oidc-gates.test.mjs 9/9, full suite 3208/3176/0/32.
