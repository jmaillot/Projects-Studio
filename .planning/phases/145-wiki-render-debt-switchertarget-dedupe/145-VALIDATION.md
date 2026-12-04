---
phase: "145"
slug: "wiki-render-debt-switchertarget-dedupe"
# status lifecycle: draft (seeded by plan-phase) → validated (set by validate-phase §6)
# audit-milestone §5.5 distinguishes NOT-VALIDATED (draft) from PARTIAL (validated + nyquist_compliant: false) (#2117)
status: validated
nyquist_compliant: true
wave_0_complete: false
created: "2026-12-04"
---

# Phase 145 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | `node:test` (Node built-in) with existing `.mjs` test files |
| **Config file** | `package.json` (`test` script) — no config install needed |
| **Quick run command** | `node --test test/wiki-i18n.test.mjs test/wiki-phase-gate.test.mjs test/wiki-site.test.mjs` |
| **Full suite command** | `npm test` |
| **Wiki fence (full)** | `node --test test/wiki-*.test.mjs` (187 tests) |
| **Render byte gate** | `run_gate before / tracer / compare` (embedded in 145-01-PLAN.md `<render_gate>`) |
| **Estimated runtime** | ~90 seconds (full suite); ~10–20 seconds (wiki fence); ~15 seconds (render gate) |

---

## Sampling Rate

- **After every task commit:** Run the quick run command (62 tests, measured 2026-12-04) plus `run_gate` in the task's designated mode (`before` / `tracer` / `compare`)
- **After every plan wave:** Run `node --test test/wiki-*.test.mjs` (187 tests), then `npm test` at Task 3 (final gate)
- **Before `/gsd-verify-work`:** Full suite must be green — 3368 tests / ≥3336 pass / 0 fail / ≤32 skipped
- **Max feedback latency:** 90 seconds

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Threat Ref | Secure Behavior | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|------------|-----------------|-----------|-------------------|-------------|--------|
| 145-01-01 | 01 | 1 | WIKI-01 | T-145-01 / T-145-03 | URL source confined to switcherTarget helper; anonymous render deterministic | integration + render-gate | `run_gate before` (pre-edit) → `run_gate tracer` + `node --test test/wiki-i18n.test.mjs test/wiki-phase-gate.test.mjs test/wiki-site.test.mjs` | ✅ | ✅ green |
| 145-01-02 | 01 | 1 | WIKI-01 | T-145-01 / T-145-02 / T-145-03 | Raw byte parity over all 66 public HTML routes; statuses unchanged | corpus render-gate + regression | `run_gate compare` + `node --test test/wiki-*.test.mjs` + `git diff --check d25fc3fd4a274fd907c421c5518914bf60f5a74a` | ✅ | ✅ green |
| 145-01-03 | 01 | 1 | WIKI-01 | T-145-02 / T-145-03 | No out-of-scope diff; baseline held; evidence recorded for phase verification | full-suite + diff audit + lint | `run_gate compare` + `npm test` + `git status --porcelain -- . ':!.planning'` (empty) + `git diff --name-only d25fc3fd4a274fd907c421c5518914bf60f5a74a HEAD -- ':!.planning'` + `./node_modules/.bin/eslint` / `./node_modules/.bin/prettier --check` on the 6 touched files | ✅ | ✅ green |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

None. All verification infrastructure exists: wiki fence tests (187), full suite script, `test/helpers/server.mjs` harness, and the rerunnable render gate defined inside 145-01-PLAN.md's `<render_gate>` block. The genuine `before` capture (Task 1, pre-edit, D-07) is the only prerequisite and is produced by Task 1 itself.

*Existing infrastructure covers all phase requirements.*

---

## Manual-Only Verifications

None. All phase behaviors have automated verification (render byte gate, wiki fence, full suite, diff audit).

---

## Validation Audit 2026-12-04

| Metric | Count |
|--------|-------|
| Gaps found | 0 |
| Resolved | 0 |
| Escalated | 0 |

Audited post-execution during /gsd-audit-milestone: all 3 tasks had automated verification commands that ran green during phase verification (66/66 byte-parity replay, wiki fence 187/187, full suite 3368/3336/0/32 exit 0). No Wave 0 needed, no manual-only items. Promoted draft → validated.

## Validation Sign-Off

- [x] All tasks have `<automated>` verify or Wave 0 dependencies
- [x] Sampling continuity: no 3 consecutive tasks without automated verify
- [x] Wave 0 covers all MISSING references (none)
- [x] No watch-mode flags
- [x] Feedback latency < 90s
- [x] `nyquist_compliant: true` set in frontmatter

**Approval:** validated 2026-12-04 (gsd-validate-phase audit)
