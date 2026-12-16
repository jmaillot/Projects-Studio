---
phase: "189"
slug: "upload-retention-timer-gate"
# status lifecycle: draft (seeded by plan-phase) → validated (set by validate-phase §6)
# audit-milestone §5.5 distinguishes NOT-VALIDATED (draft) from PARTIAL (validated + nyquist_compliant: false) (#2117)
status: draft
nyquist_compliant: false
wave_0_complete: false
created: "2026-12-16"
---

# Phase 189 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | `node:test` (built-in) + `node:assert/strict` |
| **Config file** | none — glob in `package.json` (`node --test --test-concurrency=2 --test-timeout=120000 test/*.test.mjs`) |
| **Quick run command** | `node --test --test-timeout=120000 test/upload-retention.test.mjs test/time-timer.test.mjs test/error-codes.test.mjs test/i18n-core-features.test.mjs test/i18n-scan.test.mjs` |
| **Full suite command** | `npm test` (plus `npm run lint`, `npm run format:check`, `npm run build`) |
| **Estimated runtime** | ~quick: 60s / full: 240s |

---

## Sampling Rate

- **After every task commit:** Run the quick run command
- **After every plan wave:** Run `npm test` and `npm run lint`
- **Before `/gsd-verify-work`:** Full suite must be green + `npm run build`
- **Max feedback latency:** 120 seconds

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Threat Ref | Secure Behavior | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|------------|-----------------|-----------|-------------------|-------------|--------|
| 189-01-01 | 01 | 1 | MED-09 | T-189-01 | Old unreferenced binary reaped; old doc-referenced binary survives; recent unreferenced binary survives grace | unit | `node --test test/upload-retention.test.mjs` | ❌ W0 | ⬜ pending |
| 189-01-02 | 01 | 1 | MED-09 | T-189-01 / T-189-04 | Sweep rule over all stored workspace docs; corrupt doc aborts sweep; boot pass + unref'd daily tick | unit/integration | `node --test test/upload-retention.test.mjs` | ❌ W0 | ⬜ pending |
| 189-01-03 | 01 | 1 | MED-09 | T-189-03 / T-189-04 | Both workspace-delete routes unlink tag-matched binaries only; foreign/legacy binaries left | integration HTTP | `node --test test/upload-retention.test.mjs` | ❌ W0 | ⬜ pending |
| 189-02-01 | 02 | 2 | LOW-09 | T-189-06 | Member start on hidden private project task → 403 `projectPermDenied`; `'Can view'` → 403; `'Can edit'` → 200; admin unchanged; archived refusal unchanged; fail-closed missing project | integration HTTP | `node --test test/time-timer.test.mjs` | ❌ W0 | ⬜ pending |
| 189-02-02 | 02 | 2 | LOW-09 | T-189-07 | Stop/switch-close/over-cap keep after permission downgrade closes timer with no entry; switch target gate; switch away closes denied timer | integration HTTP | `node --test test/time-timer.test.mjs` | ❌ W0 | ⬜ pending |
| 189-02-03 | 02 | 2 | LOW-09 | T-189-08 | `err.projectPermDenied` non-empty in en+fr, present es/de/nl; catalogue parity green | static/unit | `node --test test/error-codes.test.mjs test/i18n-core-features.test.mjs test/i18n-scan.test.mjs` | ❌ W0 | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [ ] `test/upload-retention.test.mjs` — new MED-09 suite (helper-level cells + boot wiring + both delete routes)
- [ ] `test/time-timer.test.mjs` (or new `test/time-timer-gate.test.mjs`) — LOW-09 fixtures (hidden private project/task, `'Can view'` project, `'Can edit'` control) and cells
- [ ] `src/locales/{en,fr,es,de,nl}.json` — add `err.projectPermDenied` (same commit as timer route emission)
- [ ] No framework install needed — `node:test` is built-in; harness `test/helpers/server.mjs` covers spawn/temp `DATA_DIR`/reboot.

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| None | — | All phase behaviors have automated verification | — |

---

## Validation Sign-Off

- [ ] All tasks have `<automated>` verify or Wave 0 dependencies
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency < 120s
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
