---
phase: "185"
slug: "mcp-residual-gates"
# status lifecycle: draft (seeded by plan-phase) → validated (set by validate-phase §6)
# audit-milestone §5.5 distinguishes NOT-VALIDATED (draft) from PARTIAL (validated + nyquist_compliant: false) (#2117)
status: validated
nyquist_compliant: true
wave_0_complete: true
created: "2026-12-15"
---

# Phase 185 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | `node --test` (Node built-in test runner, plain `.mjs`) |
| **Config file** | none — conventions in `test/mcp-gates.test.mjs`, `test/mcp.test.mjs`, `test/mcp-ops.test.mjs` |
| **Quick run command** | `cd /home/jmaillot/Projects/Projects-Studio && node --test test/mcp-gates.test.mjs` |
| **Full suite command** | `cd /home/jmaillot/Projects/Projects-Studio && node --test test/mcp-gates.test.mjs test/mcp.test.mjs test/mcp-ops.test.mjs` |
| **Estimated runtime** | ~60–120 seconds (server-boot suites) |

---

## Sampling Rate

- **After every task commit:** Run quick command (or the touched test file)
- **After every plan wave:** Run full suite command
- **Before `/gsd-verify-work`:** Full suite must be green
- **Max feedback latency:** ~120 seconds

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Threat Ref | Secure Behavior | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|------------|-----------------|-----------|-------------------|-------------|--------|
| 185-01 T1 | 01 | 1 | MED-01 (+ MED-03 slim) | T-185-01, T-185-03, T-185-04 | archived workspace freezes MCP read/write (403 `mcpWorkspaceArchived`, 401 precedes 403); authenticate limited select (no doc) | integration + static pin | `node --test test/mcp-residual-gates.test.mjs` | ✅ (new file in T1) | ✅ green |
| 185-01 T2 | 01 | 1 | MED-02 (red-first) | T-185-02 | Red-MED-02a/b/c/d cells committed red pre-fix (hidden rows present, limit slot consumed, label count 2) | integration (red observation) | `node --test --test-reporter=tap test/mcp-residual-gates.test.mjs` (≥4 `not ok .*Red-MED-02`) | ✅ (red in T2) | ✅ green |
| 185-01 T3 | 01 | 1 | MED-02 | T-185-02 | hidden-private rows absent/redacted from list_activity / list_notifications / list_labels; filter before `.slice(0, limit)`; task-only hidden rows dropped | integration | `node --test test/mcp-residual-gates.test.mjs test/mcp.test.mjs` | ✅ (new file, red in T2) | ✅ green |
| 185-02 T1 | 02 | 2 | MED-03 | T-185-05, T-185-07 | per-key session cap 32: 33rd initialize 429 JSON-RPC -32000 no session header; second key 200; DELETE frees slot | integration | `node --test test/mcp-residual-gates.test.mjs test/mcp-gates.test.mjs test/mcp.test.mjs test/mcp-ops.test.mjs` | ✅ | ✅ green |
| 185-02 T2 | 02 | 2 | MED-03 | T-185-06, T-185-08 | per-user active API-key cap 64: 65th creation 409 `tooManyKeys`; revoke frees; expired excluded; locale ×5 | integration + static | `node --test test/mcp-residual-gates.test.mjs test/error-codes.test.mjs test/i18n-core-features.test.mjs` | ✅ | ✅ green |
| 185-02 T3 | 02 | 2 | MED-01/03 docs | — | docs/MCP.md §6/§7 + EN/FR wiki lockstep | docs + wiki suites | `node --test test/wiki-i18n.test.mjs test/wiki-structure.test.mjs test/wiki-validation-134.test.mjs` | ✅ | ✅ green |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

*The planner maps exact task IDs into this table when writing PLAN.md; each finding must also record the red-then-green replay (test fails pre-fix, passes post-fix).*

---

## Wave 0 Requirements

- [x] `test/mcp-residual-gates.test.mjs` — new suite (NOT an extension of `test/mcp-gates.test.mjs`) with Red-MED-01 archived-freeze, Red-MED-02 redaction-parity and Red-MED-03 registry/key-cap cells (stubs/red cells first per red-green discipline)
- [x] Visibility fixture: pre-boot patch to seed hidden-private projects + non-empty `activity`/`notifs` rows + an instance-admin user (research notes the fixture is currently empty there)

*If none: "Existing infrastructure covers all phase requirements."*

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| docs/MCP.md error table + EN/FR wiki accuracy | MED-01/03 | prose, not testable | read rendered docs after edits |

*Unarchive-restores-MCP-access is covered automatically by 185-01 T1's red/green tracer cell (same key initializes 200 after operator unarchive) — not manual.*

---

## Validation Sign-Off

- [x] All tasks have `<automated>` verify or Wave 0 dependencies
- [x] Sampling continuity: no 3 consecutive tasks without automated verify
- [x] Wave 0 covers all MISSING references
- [x] No watch-mode flags
- [x] Feedback latency < 120s
- [x] `nyquist_compliant: true` set in frontmatter

**Approval:** validated 2026-12-16 (phase 190 campaign-close reconciliation)

---

## Validation Audit 2026-12-16

| Metric | Count |
|--------|-------|
| Gaps found | 0 |
| Resolved | 0 |
| Escalated | 0 |

Audit context: state A — VALIDATION.md was seeded at plan time with all six map rows `⬜ pending` and Wave 0/Sign-Off boxes unticked. Plans 185-01 and 185-02 executed in full; the targeted suite `node --test test/mcp-residual-gates.test.mjs` ran green (16 tests / 16 pass / 0 fail, exit 0) during the phase-190 campaign-close reconciliation on the current tree, and the named cells (`Red-MED-01 [T-185-01]`, `Red-MED-02a..02d`, `Red-MED-03a`/`Red-MED-03b`) were grep-verified present. The wiki trio (`node --test test/wiki-i18n.test.mjs test/wiki-structure.test.mjs test/wiki-validation-134.test.mjs`) ran green (34/34, exit 0) for the 185-02 T3 docs row. All six per-task statuses flipped to `✅ green`; Wave 0 and Sign-Off boxes ticked; frontmatter flipped to validated.
