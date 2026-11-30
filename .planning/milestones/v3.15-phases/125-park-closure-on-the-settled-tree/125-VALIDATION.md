---
phase: "125"
slug: "park-closure-on-the-settled-tree"
# status lifecycle: draft (seeded by plan-phase) → validated (set by validate-phase §6)
status: draft
nyquist_compliant: false
wave_0_complete: false
created: "2026-11-29"
---

# Phase 125 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | node:test (built-in), `--test-concurrency=2` (frozen; R-20 forbids adoption of 1) |
| **Config file** | none (glob `test/*.test.mjs`) |
| **Quick run command** | `node --test test/backup-routes.test.mjs test/governance.test.mjs test/locale-registry-fixture.test.mjs` (the 3 park host files) |
| **Full suite command** | `npm test` (baseline 2832 / 2801 / 31 / 0 — actuals govern per D-125-4) |
| **Estimated runtime** | ~10 s quick · ~4m39s full suite; ×3 window ≈ 14 min + retry budget |

---

## Sampling Rate

- **After every task commit:** Run the quick command (park hosts) or task-specific verify
- **Phase evidence:** the ×3 consecutive full-suite green window (D-125-1 protocol; last run doubles as the regression gate per D-125-5)
- **Before `/gsd-verify-work`:** full suite green + WINDOWS rows landed
- **Max feedback latency:** ~5 min

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Threat Ref | Secure Behavior | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|------------|-----------------|-----------|-------------------|-------------|--------|
| coordinate re-verification | 01 | 1 | PARK-02 | — | N/A | shell | `grep -n` per park quoted verbatim into notes/ transcript; corrected coordinates match RESEARCH's verified values | ✅ | ⬜ pending |
| header corrections | 01 | 1 | PARK-02 | — | N/A | shell | corrected headers carry test-name keys; grep confirms appended verdict lines; suite quick-run green (headers are docs-only) | ✅ | ⬜ pending |
| ×3 evidence window | 02 | 2 | PARK-03 | — | N/A | suite | 3 consecutive `npm test` runs at --test-concurrency=2 = 2832/2801/31/0; transcripts in notes/ with commit sha per run | ✅ | ⬜ pending |
| WINDOWS closure rows | 02 | 2 | PARK-04 | — | N/A | shell | F1-shape rows present; grep verifies row count and verdict text | ✅ | ⬜ pending |
| immutability proof | 02 | 2 | PARK-05 | — | N/A | shell | `grep -c -- '--test-concurrency=2' package.json` = 1; `git diff b4774cb1 -- package.json` = enumerated lines only; e2e/playwright.config.mjs byte-identical; `.skip(` = 3 | ✅ | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- None — infrastructure fully covers the phase.

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| D-125-1 protocol judgment (family red inside the ×3 window) | PARK-03 | Retry/restart decision is judgment per the named-family protocol | family red → retry ONCE → green = count restarts; second consecutive family red = documented/unfixed closure; any other red = STOP |

*All other phase behaviors have automated verification.*

---

## Validation Sign-Off

- [ ] All tasks have `<automated>` verify or Wave 0 dependencies
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency < 5 min
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
