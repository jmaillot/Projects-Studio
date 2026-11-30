---
phase: "133"
slug: "docs-settings-surface-security-review"
# status lifecycle: draft (seeded by plan-phase) → validated (set by validate-phase §6)
# audit-milestone §5.5 distinguishes NOT-VALIDATED (draft) from PARTIAL (validated + nyquist_compliant: false) (#2117)
status: draft
nyquist_compliant: false
wave_0_complete: false
created: "2026-11-30"
---

# Phase 133 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | node:test built-in runner (Node v24.21.0, zero new deps), concurrency 2 |
| **Config file** | none (glob in package.json) |
| **Quick run command** | `node --test test/oidc-gates.test.mjs test/oidc-docs.test.mjs` |
| **Full suite command** | `npm test` |
| **Estimated runtime** | static gates <5s; full suite ~2 min |

---

## Sampling Rate

- **After every task commit:** `node --test test/oidc-gates.test.mjs test/oidc-docs.test.mjs` (fast, static) — plus the task's own `<automated>` verify
- **After every plan wave:** `npm test`
- **Before `/gsd-verify-work`:** Full suite must be green
- **Max feedback latency:** ~2 minutes

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Threat Ref | Secure Behavior | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|------------|-----------------|-----------|-------------------|-------------|--------|
| 133-01-01 | 01 | 1 | OIDC-13 | T-133-01+ | public `oidcMode` enum in /api/config, no credential fields, no credential leakage (D-133-3/4) | dynamic spawned-server | `node --test test/oidc-sso.test.mjs && npm test` | ✅ (extend) | ⬜ pending |
| 133-01-02 | 01 | 1 | OIDC-13 | — | mode-aware copy, ×5 locale parity standing gate | suite | `npm test` | ✅ | ⬜ pending |
| 133-02-01 | 02 | 1 | OIDC-13 | T-133-03+ | gates (a) credential-free log sinks + (b) no `===` on credential contents (D-133-5a/b) | static fs grep-gate | `node --test test/oidc-gates.test.mjs && npm test` | ❌ Wave 0 (new) | ⬜ pending |
| 133-02-02 | 02 | 1 | OIDC-13 | T-133-02+ | gate (c) no-oracle funnel pin, dynamic-row truth referenced (D-133-5c) | static fs + reference | `node --test test/oidc-gates.test.mjs test/oidc-sso.test.mjs && npm test` | ❌ Wave 0 (new) | ⬜ pending |
| 133-03-01 | 03 | 2 | OIDC-12 | — | DEPLOY.md six-part rework + .env.example refresh, verified AADSTS semantics (D-133-1/2/6/8) | static fs (docs pins) + suite | `node --test test/oidc-docs.test.mjs && node --test test/oidc-gates.test.mjs test/oidc-docs.test.mjs && npm test` | ✅ (extend existing; old pins trip intentionally) | ⬜ pending |
| 133-03-02 | 03 | 2 | OIDC-12 | — | extended docs pins — matrix rows, checklist steps, AADSTS codes, rotation steps cannot drift | static fs | `node --test test/oidc-docs.test.mjs && npm test` | ✅ | ⬜ pending |
| 133-03-03 | 03 | 2 | OIDC-13 | — | SEED-261130 checklist fully ticked with landing pointers + SUMMARY discharge map (D-133-7) | static fs (SEED scan) | `grep -v '^#' … SEED… \| grep -c '\- \[ \]' \| awk '{exit ($1==0)?0:1}' && grep -v '^#' … SEED… \| grep -c '\- \[x\]' \| awk '{exit ($1>=7)?0:1}' && node --test test/oidc-docs.test.mjs` | ✅ (SEED file) | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [ ] Create `test/oidc-gates.test.mjs` — gates (a)/(b)/(c) (covers D-133-5a/b/c); the oidcMode payload assertion lives in test/oidc-sso.test.mjs (133-01)
- [ ] Extend `test/oidc-docs.test.mjs` — pins for the reworked DEPLOY.md sections. NOTE: existing pins on the old secret-only prose WILL go red during the 133-03 rework — that is the intended tripwire; update pins to the new wording in the SAME commit, never loosen.
- [x] No new fixtures or helpers needed — `test/helpers/server.mjs` + `test/helpers/oidc-idp.mjs` cover the dynamic rows

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Real-Entra AADSTS row semantics as observed in actual Entra logs | OIDC-12 | Requires a real tenant to reproduce error codes | At milestone-end UAT, exercise each mode against real Entra; any doc drift vs observed AADSTS codes is a small follow-up fix (D-133-9) |

*All other phase behaviors have automated verification.*

---

## Validation Sign-Off

- [x] All tasks have `<automated>` verify with `<fails_when>` (filled this pass; no checkpoint tasks in this phase)
- [x] Sampling continuity: no 3 consecutive tasks without automated verify
- [x] Wave 0 gaps identified and assigned to owning plans (gates file → 133-02; docs pins → 133-03)
- [x] No watch-mode flags
- [x] Feedback latency < 2 min
- [ ] `nyquist_compliant: true` set in frontmatter (set by validate-phase §6)

**Approval:** approved 2026-11-30 (plan-phase checker revision pass; source: 133-RESEARCH.md Validation Architecture)
