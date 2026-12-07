---
phase: "161"
slug: "wal-02-commit-fresh-reader-contract"
# status lifecycle: draft (seeded by plan-phase) → validated (set by validate-phase §6)
# audit-milestone §5.5 distinguishes NOT-VALIDATED (draft) from PARTIAL (validated + nyquist_compliant: false) (#2117)
status: draft
nyquist_compliant: false
wave_0_complete: false
created: "2026-12-07"
---

# Phase 161 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | Node 24 native `node:test` (existing) |
| **Config file** | `package.json:19-23` (`node --test --test-concurrency=2 --test-timeout=120000 test/*.test.mjs`) |
| **Quick run command** | `node --test test/wal-visibility-trace.test.mjs` (opt-ins unset: exactly one named skip, no fixture writes) |
| **Full suite command** | `npm test` (full undisturbed suite — run only at phase qualification, after contrast and proofs) |
| **Estimated runtime** | ~120 s (suite); quick check < 30 s |

---

## Sampling Rate

- **After every task commit:** Static diff/byte/hash checks + quick default-off harness check (`node --test test/wal-visibility-trace.test.mjs`)
- **After every plan wave:** Full undisturbed suite, lint, format, build — only at phase qualification after contrast and proofs
- **Before `/gsd-verify-work`:** Full suite must be green; preserve failures, resolve upstream/scope issues without retry
- **Max feedback latency:** 30 s during harness tasks; qualification gate at end
- **Proof slots:** First-attempt only — count invocations, not JSONL rows; never spend a labeled development tracer as candidate credit

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Threat Ref | Secure Behavior | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|------------|-----------------|-----------|-------------------|-------------|--------|
| 161-01-01 | 01 | 1 | ENV-02 SC1 | T-161-01 / — | Fail-first miss captured; operand audit predeclared | integration | `GSD_WAL_TRACE=1 GSD_WAL_TRACE_RUNS=1 GSD_WAL_TRACE_HELD_MODE=tx GSD_WAL_TRACE_HOLD_MS=0 GSD_WAL_TRACE_OUT=<fresh abs path> node --test test/wal-visibility-trace.test.mjs` | ✅ (harness exists; strict audit pending) | ⬜ pending |
| 161-0x-0x | 0x | x | ENV-02 SC2 | — | Four separate facet verdicts per engine (SQLite + PG) | integration | Opt-in single-case fresh subprocess, per-engine backend mode | ❌ W0 | ⬜ pending |
| 161-0x-0x | 0x | x | ENV-02 SC3 | T-161-02 / — | No checkpoint-as-barrier; reviewed allowable diff; owner gate for pragma/DDL | audit | Reviewed diff + post-hoc Step E trace command only | ✅ | ⬜ pending |
| 161-0x-0x | 0x | x | ENV-02 SC4 | — | 20/20 first-attempt WAL-SEQ and WAL-PAIR; ledger recorded | integration | WAL-SEQ recipe; WAL-PAIR adds `--test-concurrency=2` and `test/group-mappings-api.test.mjs`; exact-SHA auditor | ✅ (ready to plan, not run) | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

*(Task IDs are placeholders — the planner finalizes this map when PLAN.md files exist.)*

---

## Wave 0 Requirements

- [ ] Clean matching checkout (same class as baseline witness)
- [ ] Authorized matching-class CI launcher + retention path (owner decision — current-main CI fails release-identity test outside WAL allowlist)
- [ ] Dedicated non-matrix PostgreSQL availability receipt (or escalation — no substitute for PG proof)
- [ ] Addendum + manifest predeclaration before any proof batch
- [ ] Red/invalid/normal auditor controls prepared without starting a campaign
- [ ] No new default suite registration to close validation gaps

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Standing watch retirement recorded for Phase 167 ledger | ENV-02 SC4 | Ledger entry is an owner-facing record | Record retirement decision + evidence links in phase SUMMARY/ledger after 20/20 proof |
| Owner approval for any zero-DDL relaxation | ENV-02 SC3 | Decision gate, not automatable | Flag at plan-phase; obtain explicit owner confirmation before relaxing any guard |

---

## Validation Sign-Off

- [ ] All tasks have `<automated>` verify or Wave 0 dependencies
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency < 30 s (harness tasks)
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
