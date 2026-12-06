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
| 158-01-01 | 01 | 0 | D89-01+02 | T-158-01..03 | Owned private temp tree; fixtures as data, never eval | controls | `node .planning/phases/158-d-89-wal-dispositions/diagnostics/driver.mjs controls` | ❌ W0 | ⬜ pending |
| 158-0?-01 | — | 1 | D89-01 | T-158-01 | No false owner assent from timed expiry; no provider impersonation | controls | `node .planning/phases/158-d-89-wal-dispositions/diagnostics/driver.mjs audit-d89` | ❌ W0 | ⬜ pending |
| 158-0?-01 | — | 1 | WAL-02 | T-158-01 | Raw JSONL validated independently; immutable source diff checks | controls | `node .planning/phases/158-d-89-wal-dispositions/diagnostics/driver.mjs audit-wal` | ❌ W0 | ⬜ pending |
| 158-0?-01 | — | 2 | Both | T-158-02 | Protected paths; no proof reuse across lanes; exact canonical citations | closure | `node .planning/phases/158-d-89-wal-dispositions/diagnostics/driver.mjs audit-closure` | ❌ W0 | ⬜ pending |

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
| On fix: red-before/green-after + ×20 proof, matched contrast | D89-01, WAL-02 | Real reproduction required, not synthetic | Run bounded watch + conditional one full 60 s induction (D-89) / both 20-run recipes (WAL); require matched contrast and scoped guards |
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
