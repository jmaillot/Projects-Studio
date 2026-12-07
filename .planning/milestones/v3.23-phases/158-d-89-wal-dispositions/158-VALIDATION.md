---
phase: "158"
slug: "d-89-wal-dispositions"
# status lifecycle: draft (seeded by plan-phase) → validated (set by validate-phase §6)
# audit-milestone §5.5 distinguishes NOT-VALIDATED (draft) from PARTIAL (validated + nyquist_compliant: false) (#2117)
status: draft
nyquist_compliant: false
wave_0_complete: false
created: "2026-12-06"
---

# Phase 158 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | Node v24 `node:test` (plain `npm test` expands to `node --test --test-concurrency=2 --test-timeout=120000 test/*.test.mjs` — exact, reserved for Phase 159) |
| **Config file** | `package.json` (test script); Wave 0 adds a Phase 158 diagnostics driver |
| **Quick run command** | `node .planning/phases/158-d-89-wal-dispositions/diagnostics/driver.mjs controls` (Wave 0 target — fast parser/audit controls) |
| **Full suite command** | Phase gate: both terminal dispositions (per-lane sealed audits, not ordinary `npm test`) |
| **Estimated runtime** | Fast controls: seconds; actual captures/replays deliberately exceed a short audit budget (minutes) |

---

## Sampling Rate

- **After every task commit:** Run the per-task fast control (`driver.mjs controls` or the lane's audit verb)
- **After every plan wave:** Run the lane's sealed audit (`audit-d89` / `audit-wal` / `audit-closure`)
- **Before `/gsd-verify-work`:** Both terminal dispositions present and phase gate green
- **Max feedback latency:** fast controls < ~30 s; full captures/replays are bounded and predeclared

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Threat Ref | Secure Behavior | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|------------|-----------------|-----------|-------------------|-------------|--------|
| 158-01-01 | 01 | 0 | D89-01, WAL-02 | T-158-01..03 | Owned private temp tree; fixtures as data, never eval | controls | `node .planning/phases/158-d-89-wal-dispositions/diagnostics/driver.mjs controls` | ❌ W0 | ⬜ pending |
| 158-01-02 | 01 | 0 | Both | T-158-02 | Recipes and history sealed before launches | preflight | `node .planning/phases/158-d-89-wal-dispositions/diagnostics/driver.mjs audit-preflight` | ❌ W0 | ⬜ pending |
| 158-01-03 | 01 | 0 | D89-01 | T-158-01 | Real timed expiry and resume, not owner consent | manual + preflight | `node .planning/phases/158-d-89-wal-dispositions/diagnostics/driver.mjs audit-preflight --require-checkpoint` | ❌ W0 | ⬜ pending |
| 158-02-01 | 02 | 1 | D89-01 | T-158-04 | First natural attempt or eligible CI intake immutable | slot | `node .planning/phases/158-d-89-wal-dispositions/diagnostics/driver.mjs audit-d89 --stage slot` | ❌ W0 | ⬜ pending |
| 158-02-02 | 02 | 1 | D89-01 | T-158-04, T-158-06 | Provenance, exhaustion or natural stop, and exact raw links | capture | `node .planning/phases/158-d-89-wal-dispositions/diagnostics/driver.mjs audit-d89 --stage capture` | ❌ W0 | ⬜ pending |
| 158-02-03 | 02 | 1 | D89-01 | T-158-05 | No false owner assent; no controller impersonation | decision | `node .planning/phases/158-d-89-wal-dispositions/diagnostics/driver.mjs audit-d89` | ❌ W0 | ⬜ pending |
| 158-03-01 | 03 | 2 | WAL-02 | T-158-07, T-158-08 | Exact sequential launch and raw operands linked | batch | `node .planning/phases/158-d-89-wal-dispositions/diagnostics/driver.mjs audit-wal --stage batch` | ❌ W0 | ⬜ pending |
| 158-03-02 | 03 | 2 | WAL-02 | T-158-07 | Raw JSONL validated independently across both shapes | replay | `node .planning/phases/158-d-89-wal-dispositions/diagnostics/driver.mjs audit-wal` | ❌ W0 | ⬜ pending |
| 158-04-01 | 04 | 3 | D89-01 | T-158-09, T-158-10 | No induced or borrowed proof; scope unchanged | terminal | `node .planning/phases/158-d-89-wal-dispositions/diagnostics/driver.mjs audit-d89 --stage terminal` | ❌ W0 | ⬜ pending |
| 158-04-02 | 04 | 3 | WAL-02 | T-158-09, T-158-10 | Exact candidate or 40 qualifying new normals, not TAP alone | terminal | `node .planning/phases/158-d-89-wal-dispositions/diagnostics/driver.mjs audit-wal --stage terminal` | ❌ W0 | ⬜ pending |
| 158-04-03 | 04 | 3 | Both | T-158-09..11 | Protected paths, isolated cohorts, exact handoff and canonical citations | closure | `node .planning/phases/158-d-89-wal-dispositions/diagnostics/driver.mjs audit-closure` and plan's named skip canary | ❌ W0 (driver); canary exists | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky — task IDs finalized by the planner; table re-anchored at plan creation.*

---

## Wave 0 Requirements

- [ ] Phase 158 diagnostics driver + validator (`diagnostics/driver.mjs`) — synthetic valid/invalid/degraded fixtures, natural-vs-induced discrimination, contract counts `3/0 + 1/2`, timing boundaries
- [ ] WAL validator — qualifying normal, valid miss with green TAP, dirty marker, bad held-snapshot control, bad order, writer-unconfirmed, malformed/duplicate/stale rows, separated denominators
- [ ] Manifest + route predeclaration; durable artifact paths; interactive controller preflight (timed checkpoint expiry-and-resume practice)
- [ ] No new test runner or WAL fixture

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Actual interactive timed owner decision (D-89 adjudication, 60 s deadline) | D89-01 | Not replaceable by automated controls; owner is the only valid adjudicator | Route terminal bundle via repaired `asReaderApi` seam; run the practice checkpoint first to verify expiry-and-resume; an expired deadline must NOT be recorded as owner assent |
| On fix: red-before/green-after + ×20 proof, matched contrast | D89-01, WAL-02 | Real reproduction or protocol-eligible mapped discriminator required | D-89 forced timeout is route evidence only; require a comparable natural red or mapped P1 discriminator. WAL requires a validated fresh-reader miss. Require independent matched contrast, isolated proof and scoped guards for either fix. |
| Named default-off WAL test skip stays untouched | WAL-02 | Must be tested without enabling the harness | Use immutable source diff checks against the skip's declaration |

---

## Validation Sign-Off

- [ ] All tasks have `<automated>` verify or Wave 0 dependencies
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency < 30 s for fast controls
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
