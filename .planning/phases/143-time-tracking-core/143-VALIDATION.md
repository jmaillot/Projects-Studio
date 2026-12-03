---
phase: "143"
slug: "time-tracking-core"
# status lifecycle: draft (seeded by plan-phase) → validated (set by validate-phase §6)
# audit-milestone §5.5 distinguishes NOT-VALIDATED (draft) from PARTIAL (validated + nyquist_compliant: false) (#2117)
status: draft
nyquist_compliant: false
wave_0_complete: false
created: "2026-12-04"
---

# Phase 143 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.
> Seeded from 143-RESEARCH.md (Validation Architecture, :319–349) and the four plans' `<verification>` blocks.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | node:test (built-in) |
| **Config file** | none — `npm test` runs `node --test test/` |
| **Quick run command** | `node --test test/time-rollup.test.mjs test/time-entries.test.mjs` |
| **Full suite command** | `npm test` |
| **Estimated runtime** | ~30–60 seconds (full suite) |

---

## Sampling Rate

- **After every task commit:** Run the task's targeted `node --test` command(s) from the map below
- **After every plan wave:** Run `npm test` (Wave 1 boundary after 143-01; Wave 2 merge boundary after 02/03/04)
- **Before `/gsd-verify-work`:** Full suite must be green
- **Max feedback latency:** ~60 seconds

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Threat Ref | Secure Behavior | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|------------|-----------------|-----------|-------------------|-------------|--------|
| 143-01-01 | 01 | 1 | TT-01, TT-02 | T-143-01/02 | Server-stamped memberId; whitelist funnel; reader projection drops malformed rows | unit | `node --test test/time-entries.test.mjs test/time-rollup.test.mjs` | ❌ W0 | ⬜ pending |
| 143-01-02 | 01 | 1 | TT-01, TT-02 | T-143-03/04/05/10 | Foreign entries held byte-identical; keyed 400 validation; no-future-date in actor tz; server-authored activity only | unit | `node --test test/time-entry-policy.test.mjs test/time-entries.test.mjs test/digest.test.mjs` | ❌ W0 | ⬜ pending |
| 143-01-03 | 01 | 1 | TT-07 | — | Frozen ×5 locale inventory + delegated-action contract lands atomically before fan-out | unit (pins) | `node --test test/i18n-shell.test.mjs test/i18n-toast.test.mjs test/i18n-scan.test.mjs` | ✅ | ⬜ pending |
| 143-02-01 | 02 | 2 | TT-03 | T-143-06 | Acknowledged-delta-only reconciliation; no duplicate PUTs; scoped refusal shown | unit | `node --test test/time-drawer.test.mjs test/time-entries.test.mjs test/i18n-overlays.test.mjs` | ❌ W0 (time-drawer) | ⬜ pending |
| 143-02-02 | 02 | 2 | TT-03 | — | Staged two-click delete; subtask rows target their own entry; edit pre-fills | unit | `node --test test/time-drawer.test.mjs test/time-entries.test.mjs test/subtask-tree.test.mjs` | ❌ W0 (time-drawer) | ⬜ pending |
| 143-02-03 | 02 | 2 | TT-03 | — | One-shot drawer Time focus consumer (contract side: consumes) | unit | `node --test test/time-drawer.test.mjs` | ❌ W0 | ⬜ pending |
| 143-03-01 | 03 | 2 | TT-04 | T-143-SC | Table Time column = effectiveMinutes; zero hides | unit | `node --test test/time-display.test.mjs test/time-rollup.test.mjs` | ❌ W0 (time-display) | ⬜ pending |
| 143-03-02 | 03 | 2 | TT-04 | T-143-SC | Board/list faint chips >0 only; exact focus attributes + a11y name | unit | `node --test test/time-display.test.mjs` | ❌ W0 | ⬜ pending |
| 143-03-03 | 03 | 2 | TT-03 | — | Time activity verbs render via shared formatter; legacy filter pins intact | unit | `node --test test/activity-verbs.test.mjs test/time-display.test.mjs` | ✅ (activity-verbs) | ⬜ pending |
| 143-04-01 | 04 | 2 | TT-05 | T-143-SC | Raw-entry aggregation (never sums effectiveMinutes across nodes); project scoping; date filter | unit | `node --test test/project-time.test.mjs test/i18n-pages.test.mjs` | ❌ W0 (project-time) | ⬜ pending |
| 143-04-02 | 04 | 2 | TT-06 | T-143-08/09 | Export gated member+ AND canManageProject; hidden-project 404 parity; no formula injection | unit | `node --test test/time-export.test.mjs test/project-time.test.mjs test/export-route.test.mjs test/export-xlsx.test.mjs test/export-prohibition.test.mjs` | ❌ W0 (time-export) | ⬜ pending |
| 143-04-03 | 04 | 2 | TT-07 | — | Phase-wide frozen ×5 locale parity; no unlocalized copy | unit | `node --test test/time-i18n.test.mjs test/i18n-scan.test.mjs test/i18n-pages.test.mjs` | ❌ W0 (time-i18n) | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

Merged-wave extras: `TIME_PHASE_MERGED=1 node --test test/time-i18n.test.mjs` (04) and the merged-wave `npm test` gate (02/03 verification blocks).

---

## Wave 0 Requirements

- [ ] `test/time-rollup.test.mjs` — effectiveMinutes / fmtMinutes units (REQ TT-02) — created in 01-T1
- [ ] `test/time-entries.test.mjs` — funnel round-trip (REQ TT-01) — created in 01-T1
- [ ] `test/time-entry-policy.test.mjs` — validation policy units (REQ TT-01/02) — created in 01-T2
- [ ] `test/time-drawer.test.mjs` — drawer UI contract (REQ TT-03) — created in 02-T1
- [ ] `test/time-display.test.mjs` — column/chip display (REQ TT-04) — created in 03-T1
- [ ] `test/project-time.test.mjs` — tab aggregation (REQ TT-05) — created in 04-T1
- [ ] `test/time-export.test.mjs` — export route (REQ TT-06) — created in 04-T2
- [ ] `test/time-i18n.test.mjs` — phase-wide locale parity (REQ TT-07) — created in 04-T3

All Wave 0 stubs are created in Wave 1 (Plan 01) before any Wave 2 consumer.

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Keyboard focus path: time chip → drawer Time section | TT-04 | DOM focus behavior needs a live browser | Tab to a card chip, Enter, confirm drawer opens focused on the time section |
| Merged-wave drawer/subtask smoke | TT-03 | End-to-end interaction against a real workspace | Log time on a task and on a subtask; edit and staged-delete one entry each |
| Viewer read-only Time tab | TT-05 | Role-gated UI check | Sign in as viewer: Time tab visible, no mutation/export controls |

---

## Validation Sign-Off

- [ ] All tasks have `<automated>` verify or Wave 0 dependencies
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency < 60s
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
