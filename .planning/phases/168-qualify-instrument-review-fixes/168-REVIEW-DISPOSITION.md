---
phase: 168-qualify-instrument-review-fixes
source: 168-REVIEW.md
reviewed: 2026-12-10T09:17:47Z
total: 12
critical: 1
major: 3
info: 8
open: 12
---

# Phase 168 — Review Disposition

One row per finding from `168-REVIEW.md`. Default status is `open` — triage by the owner updates these rows; nothing is silently dropped.

| ID | Severity | Location | Summary | Status |
|----|----------|----------|---------|--------|
| CR-01 | critical | scripts/qualify/gate.mjs:311,336,572 | A child that catches SIGTERM and later exits 0 is recorded as green (`timedOut:true, status:0` → allGreen) — a timed-out command can be read as a pass, contradicting the honest-row contract | open |
| MAJ-01 | major | scripts/qualify/lane-runner.mjs:345-350 | `executeSlot`'s new `error` handler closes fds but never settles the promise — a spawn failure (ENOENT) leaves the caller awaiting forever | open |
| MAJ-02 | major | scripts/qualify/gate.mjs:304, pg-contrast.mjs:242-254 | Bounded timeout is SIGTERM-only — no SIGKILL escalation / process-group kill; a SIGTERM-ignoring child overran a 300 ms bound by ~3.7 s, so "never a hang" is not fully delivered | open |
| MAJ-03 | major | scripts/qualify/pg-contrast.mjs:306-309,338 | `contrastRunFields` re-derives timeout from `signal === 'SIGTERM'` only, dropping the helper's `timedOut` — an ETIMEDOUT-but-exited-0 harness is written as a clean row (violates T-168-10) | open |
| IN-01 | info | pg-contrast.mjs | maxBuffer drift: pg-contrast omits the 64 MiB maxBuffer the gate sets (shared-helper fix also covers IN-07) | open |
| IN-02 | info | scripts/qualify/gate.mjs | `commandHygiene` fabricates `SIGTERM` when `signal` is null | open |
| IN-03 | info | scripts/qualify/gate.mjs | `openSync`-before-`spawn` leak on synchronous spawn throw | open |
| IN-04 | info | scripts/qualify/gate.mjs | Inaccurate "report is written" comment in the timeout path | open |
| IN-05 | info | scripts/qualify/audit-sc1.mjs | Stale `.planning/phases/...` lane source paths after the v3.24 archive (pre-existing; deferred family) | open |
| IN-06 | info | retire dir-invariant | Phase-dir regex no longer matches the archived layout (pre-existing; deferred family) | open |
| IN-07 | info | scripts/qualify/pg-contrast.mjs | Dead `exitCode` field in `runHarness` (shared-helper fix also covers IN-01) | open |
| IN-08 | info | test/qualify-gate-tools.test.mjs | Brittle source-text test pins (grep-based assertions on source text) | open |

## Verified-correct (explicitly noted by reviewer)

- REVIEW-01 knob removal is safe — `RETRY_MARKERS` loop is unconditional.
- `appendRedacted` is the sole `assertRedacted(` site; no offending-value leak.
- REVIEW-05 witness threading and REVIEW-06 parseArgs hardening behave as specified.
