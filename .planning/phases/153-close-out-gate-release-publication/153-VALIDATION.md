---
phase: "153"
slug: "close-out-gate-release-publication"
# status lifecycle: draft (seeded by plan-phase) → validated (set by validate-phase §6)
# audit-milestone §5.5 distinguishes NOT-VALIDATED (draft) from PARTIAL (validated + nyquist_compliant: false) (#2117)
status: draft
nyquist_compliant: false
wave_0_complete: false
created: "2026-12-06"
---

# Phase 153 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | node:test suite (`npm test`) |
| **Config file** | package.json (`npm test`) |
| **Quick run command** | `node test/release-identity.test.mjs` |
| **Full suite command** | `npm test` |
| **Estimated runtime** | ~minutes (full standard suite, existing concurrency) |

---

## Sampling Rate

- **After every task commit:** Run `node test/release-identity.test.mjs`
- **After every plan wave:** Run `npm test` (baseline ≥3371 tests, ≥3339 passes, 0 failures/cancellations, ≤32 skips)
- **Before `/gsd-verify-work`:** Full suite must be green
- **Max feedback latency:** full-suite duration (gate phase — no sub-minute target for the suite itself)

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Threat Ref | Secure Behavior | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|------------|-----------------|-----------|-------------------|-------------|--------|
| {assigned by planner} | 01 | 1 | (integration — all six) | — | N/A | gate/script | `npm test` + wiki byte-parity fence (10× retries=0) + lint/format/i18n/doc-contract gates | ✅ | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

*Existing infrastructure covers all phase requirements.* (No new test files — this phase runs the existing suite and fences on the combined candidate tree.)

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Release publication approval (tag + GHCR push) | SC-4 | Blocking-human publication checkpoint — the release is only pushed after an explicit human go/no-go with the exact-SHA CI evidence presented | Present candidate SHA, test baseline, fence results, digest; obtain explicit approval; tag and push; verify `gh run list` docker-publish success |

---

## Validation Sign-Off

- [ ] All tasks have `<automated>` verify or Wave 0 dependencies
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency within full-suite budget
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
