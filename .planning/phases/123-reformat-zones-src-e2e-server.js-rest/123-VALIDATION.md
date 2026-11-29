---
phase: "123"
slug: "reformat-zones-src-e2e-server.js-rest"
# status lifecycle: draft (seeded by plan-phase) → validated (set by validate-phase §6)
# audit-milestone §5.5 distinguishes NOT-VALIDATED (draft) from PARTIAL (validated + nyquist_compliant: false) (#2117)
status: draft
nyquist_compliant: false
wave_0_complete: false
created: "2026-11-29"
---

# Phase 123 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | node:test (built-in), `--test-concurrency=2` (frozen) |
| **Config file** | none (glob `test/*.test.mjs`) |
| **Quick run command** | `node --test test/i18n-core-features.test.mjs test/i18n-shell.test.mjs test/i18n-toast.test.mjs` (pin files) |
| **Full suite command** | `npm test` (clean-tree baseline 2832 / 0 documented failures — the "2829" figure is stale by 3, annotate per D-123 research) |
| **Estimated runtime** | ~10 s quick · ~4m37s full per zone · ~6.6 min e2e (D-123-7, once) |

---

## Sampling Rate

- **After every task commit:** Run pin-files quick command (or task-specific verify)
- **After every plan wave:** Run full gate cycle (scan → lint → npm test → git status)
- **Before `/gsd-verify-work`:** Full suite must be green
- **Max feedback latency:** ~5 min (full gate cycle)

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Threat Ref | Secure Behavior | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|------------|-----------------|-----------|-------------------|-------------|--------|
| 123-0x-xx | 0x | x | FMT-08 | — | N/A | unit | `node --test test/i18n-core-features.test.mjs` (reflow-tolerant regex, 86/86/85 mutation proof) | ✅ | ⬜ pending |
| 123-0x-xx | 0x | x | FMT-01 | — | N/A | shell+suite | `node scripts/i18n-scan.mjs && npm run lint && npm test && git status --short` (full gate cycle post-src-zone) | ✅ | ⬜ pending |
| 123-0x-xx | 0x | x | FMT-02 | — | N/A | e2e | full gate cycle + `npm run e2e` vs 122-E2E-BASELINE.md actuals (159/154/5) | ✅ | ⬜ pending |
| 123-0x-xx | 0x | x | FMT-03 | — | N/A | shell+suite | full gate cycle; `git show --stat` proves server.js carries no other path | ✅ | ⬜ pending |
| 123-0x-xx | 0x | x | FMT-04 | — | N/A | shell+suite | full gate cycle; repo-wide `--check .` fails only on test/ paths (criterion 1) | ✅ | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- None — existing infrastructure covers all requirements; the only new test logic is the reflow-tolerant regex inside the existing pin file (D-123-2 pre-zone commit).

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Scratch proofs (regex 3-way measurement, pin stability) | FMT-08 | Proof is notes/ transcripts per D-121-2 convention | copy → format with `--config .prettierrc.json` → measure → discard |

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
