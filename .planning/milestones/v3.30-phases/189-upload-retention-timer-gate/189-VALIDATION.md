---
phase: "189"
slug: "upload-retention-timer-gate"
# status lifecycle: draft (seeded by plan-phase) → validated (set by validate-phase §6)
# audit-milestone §5.5 distinguishes NOT-VALIDATED (draft) from PARTIAL (validated + nyquist_compliant: false) (#2117)
status: validated
nyquist_compliant: true
wave_0_complete: true
created: "2026-12-16"
---

# Phase 189 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|---------|
| **Framework** | `node:test` (built-in) + `node:assert/strict` |
| **Config file** | none — glob in `package.json` (`node --test --test-concurrency=2 --test-timeout=120000 test/*.test.mjs`) |
| **Quick run command** | `node --test --test-timeout=120000 test/upload-retention.test.mjs test/time-timer.test.mjs test/error-codes.test.mjs test/i18n-core-features.test.mjs test/i18n-scan.test.mjs` |
| **Full suite command** | `npm test` (plus `npm run lint`, `npm run format:check`, `npm run build`) |
| **Estimated runtime** | ~quick: 60s / full: ~620s (measured at the plan 189-02 merge gate, 2026-12-16) |

---

## Sampling Rate

- **After every task commit:** Run the quick run command
- **After every plan wave:** Run `npm test` and `npm run lint` (full suite budget: `workflow.test_gate_timeout: 900`)
- **Before `/gsd-verify-work`:** Full suite must be green + `npm run build`
- **Max feedback latency:** 120 seconds (targeted quick run; full suite is a wave-level sample)

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Threat Ref | Secure Behavior | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|------------|-----------------|-----------|-------------------|-------------|--------|
| 189-01-01 | 01 | 1 | MED-09 | T-189-01 | Old unreferenced binary reaped; old doc-referenced binary survives; recent unreferenced binary survives grace | unit | `node --test test/upload-retention.test.mjs` | ✅ exists | ✅ green |
| 189-01-02 | 01 | 1 | MED-09 | T-189-01 / T-189-04 | Sweep rule over all stored workspace docs; corrupt doc aborts sweep; boot pass + unref'd daily tick | unit/integration | `node --test test/upload-retention.test.mjs` | ✅ exists | ✅ green |
| 189-01-03 | 01 | 1 | MED-09 | T-189-03 / T-189-04 | Both workspace-delete routes unlink tag-matched binaries only; foreign/legacy binaries left | integration HTTP | `node --test test/upload-retention.test.mjs` | ✅ exists | ✅ green |
| 189-02-01 | 02 | 2 | LOW-09 | T-189-06 | Member start on hidden private project task → 403 `projectPermDenied`; `'Can view'` → 403; `'Can edit'` → 200; admin unchanged; archived refusal unchanged; fail-closed missing project | integration HTTP | `node --test test/time-timer.test.mjs` | ✅ exists | ✅ green |
| 189-02-02 | 02 | 2 | LOW-09 | T-189-07 | Stop/switch-close/over-cap keep after permission downgrade closes timer with no entry; switch target gate; switch away closes denied timer | integration HTTP | `node --test test/time-timer.test.mjs` | ✅ exists | ✅ green |
| 189-02-03 | 02 | 2 | LOW-09 | T-189-08 | `err.projectPermDenied` non-empty in en+fr, present es/de/nl; catalogue parity green | static/unit | `node --test test/error-codes.test.mjs test/i18n-core-features.test.mjs test/i18n-scan.test.mjs` | ✅ exists | ✅ green |
| 189-02-04 | 02 | 2 | SEC-10 | T-189-SC | Phase gate: full `npm test` green (`ℹ fail 0`), `npm run build` / `lint` / `format:check` exit 0, no new packages | gate | `npm test && npm run build && npm run lint && npm run format:check` | ✅ exists | ✅ green (3809 tests / 3775 pass / 0 fail / 34 skipped) |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [x] `test/upload-retention.test.mjs` — new MED-09 suite (helper-level cells + boot wiring + both delete routes)
- [x] `test/time-timer.test.mjs` — LOW-09 fixtures (hidden private project/task, `'Can view'` project, `'Can edit'` control) and named D-04/D-05 cells
- [x] `src/locales/{en,fr,es,de,nl}.json` — `err.projectPermDenied` added in the same commit as the timer route emission
- [x] No framework install needed — `node:test` is built-in; harness `test/helpers/server.mjs` covers spawn/temp `DATA_DIR`/reboot

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| None | — | All phase behaviors have automated verification | — |

---

## Validation Sign-Off

- [x] All tasks have `<automated>` verify or Wave 0 dependencies
- [x] Sampling continuity: no 3 consecutive tasks without automated verify
- [x] Wave 0 covers all MISSING references
- [x] No watch-mode flags
- [x] Feedback latency < 120s (targeted quick run; full suite is a wave-level sample)
- [x] `nyquist_compliant: true` set in frontmatter

**Approval:** validated 2026-12-16 (execute-phase nyquist step hook, post-plan audit)

---

## Validation Audit 2026-12-16

| Metric | Count |
|--------|-------|
| Gaps found | 0 |
| Resolved | 0 |
| Escalated | 0 |

Audit context: state A — VALIDATION.md was seeded at plan time with every row `⬜ pending` / `❌ W0`. After execution of plans 189-01 and 189-02, all Wave-0 files exist, both new suites pass (`test/upload-retention.test.mjs` 8/8, `test/time-timer.test.mjs` 32/32), the catalogue/error-code/i18n contract suites pass, and the plan 189-02 merge gate ran the full suite green (3809 tests / 3775 pass / 0 fail / 34 skipped, exit 0) with `build`/`lint`/`format:check` green. Per-task statuses flipped to `✅ green`; a 189-02-04 phase-gate row was added for SEC-10; runtime estimate corrected to ~620s with `workflow.test_gate_timeout: 900`.
