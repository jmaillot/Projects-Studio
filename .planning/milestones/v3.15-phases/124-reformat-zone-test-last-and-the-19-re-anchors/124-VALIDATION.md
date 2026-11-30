---
phase: "124"
slug: "reformat-zone-test-last-and-the-19-re-anchors"
# status lifecycle: draft (seeded by plan-phase) → validated (set by validate-phase §6)
status: draft
nyquist_compliant: false
wave_0_complete: false
created: "2026-11-29"
---

# Phase 124 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | node:test (built-in), `--test-concurrency=2` (frozen) |
| **Config file** | none (glob `test/*.test.mjs`) |
| **Quick run command** | `node --test test/i18n-shell.test.mjs test/i18n-toast.test.mjs test/i18n-core-features.test.mjs` (pins) + the 11 repair host files |
| **Full suite command** | `npm test` (clean-tree baseline 2832 / 2801 / 31 / 0 — actuals govern per D-124-5) |
| **Estimated runtime** | ~25 s quick · ~4m55s full gate cycle (scan 4.2s + lint 7.3s + build 4.9s + npm test 4m36s) |

---

## Sampling Rate

- **After every task commit:** Run the quick command (pins + repair hosts) or task-specific verify
- **After the zone commit:** Full gate cycle (scan → lint → build → npm test → git status → prettier --check . exit 0)
- **Before `/gsd-verify-work`:** Full suite green + repo-wide --check exit 0
- **Max feedback latency:** ~5 min (full gate cycle)

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Threat Ref | Secure Behavior | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|------------|-----------------|-----------|-------------------|-------------|--------|
| zone commit | 01 | 1 | FMT-05, FMT-07 | — | N/A | suite+shell | `node scripts/i18n-scan.mjs && npm run lint && npm run build && npm test` + `git status --short` empty + `npx prettier --check .` exit 0 + round-trip purity proof | ✅ | ⬜ pending |
| added-lines audit | 02 | 1 | FMT-06, FMT-09 | — | N/A | shell | regex-literal classification of phase-diff added lines; `.skip(` = 3 vs b4774cb1; no `.*` introduced; FMT-09 `git diff -w b4774cb1 -- . ':!.planning'` whitespace-only | ✅ | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- None — infrastructure fully covers the phase; the measured re-anchor list is EMPTY (research, HIGH confidence), so no repair tasks exist. Contingency A1 (planner): if execution surfaces 1–2 re-anchor sites, a fix(124-01-a) commit precedes the zone commit per D-124-3.

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Flake-family classification (if a named park test goes red in the gates) | FMT-05 gate integrity | D-124-4 protocol is judgment: re-run once, classify | re-run the single file isolated; green = gate passed, transcript to notes/; second red = STOP |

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
