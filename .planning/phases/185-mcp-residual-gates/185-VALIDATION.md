---
phase: "185"
slug: "mcp-residual-gates"
# status lifecycle: draft (seeded by plan-phase) → validated (set by validate-phase §6)
# audit-milestone §5.5 distinguishes NOT-VALIDATED (draft) from PARTIAL (validated + nyquist_compliant: false) (#2117)
status: draft
nyquist_compliant: false
wave_0_complete: false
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
| 185-01 T1 | 01 | 1 | MED-01 (+ MED-03 slim) | T-185-01, T-185-03, T-185-04 | archived workspace freezes MCP read/write (403 `mcpWorkspaceArchived`, 401 precedes 403); authenticate limited select (no doc) | integration + static pin | `node --test test/mcp-residual-gates.test.mjs` | ✅ (new file in T1) | ⬜ pending |
| 185-01 T3 | 01 | 1 | MED-02 | T-185-02 | hidden-private rows absent/redacted from list_activity / list_notifications / list_labels; filter before `.slice(0, limit)`; task-only hidden rows dropped | integration | `node --test test/mcp-residual-gates.test.mjs test/mcp.test.mjs` | ✅ (new file, red in T2) | ⬜ pending |
| 185-02 T1 | 02 | 2 | MED-03 | T-185-05, T-185-07 | per-key session cap 32: 33rd initialize 429 JSON-RPC -32000 no session header; second key 200; DELETE frees slot | integration | `node --test test/mcp-residual-gates.test.mjs test/mcp-gates.test.mjs test/mcp.test.mjs test/mcp-ops.test.mjs` | ✅ | ⬜ pending |
| 185-02 T2 | 02 | 2 | MED-03 | T-185-06, T-185-08 | per-user active API-key cap 64: 65th creation 409 `tooManyKeys`; revoke frees; expired excluded; locale ×5 | integration + static | `node --test test/mcp-residual-gates.test.mjs test/error-codes.test.mjs test/i18n-core-features.test.mjs` | ✅ | ⬜ pending |
| 185-02 T3 | 02 | 2 | MED-01/03 docs | — | docs/MCP.md §6/§7 + EN/FR wiki lockstep | docs + wiki suites | `node --test test/wiki-i18n.test.mjs test/wiki-structure.test.mjs test/wiki-validation-134.test.mjs` | ✅ | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

*The planner maps exact task IDs into this table when writing PLAN.md; each finding must also record the red-then-green replay (test fails pre-fix, passes post-fix).*

---

## Wave 0 Requirements

- [ ] `test/mcp-gates.test.mjs` — extend with archived-freeze, redaction-parity, and registry-cap cells (stubs first if red-green discipline requires)
- [ ] Visibility fixture: pre-boot patch to seed hidden-private projects + non-empty `activity`/`notifs` rows + an instance-admin user (research notes the fixture is currently empty there)

*If none: "Existing infrastructure covers all phase requirements."*

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Unarchive restores MCP access with the same key | MED-01 | requires operator route + timing across requests | archive workspace via operator route, confirm 403; unarchive, confirm same bearer key works again |
| docs/MCP.md error table + EN/FR wiki accuracy | MED-01/03 | prose, not testable | read rendered docs after edits |

---

## Validation Sign-Off

- [ ] All tasks have `<automated>` verify or Wave 0 dependencies
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency < 120s
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
