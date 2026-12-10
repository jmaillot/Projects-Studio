---
phase: 161-wal-02-commit-fresh-reader-contract
generated: 2026-12-07T00:00:00Z
status: issues_found
findings:
  critical: 0
  warning: 1
  info: 4
  total: 5
---

# Phase 161 — Code Review Disposition Ledger

One row per finding from [161-REVIEW.md](161-REVIEW.md). Advisory — never blocks.
Hand-edit the Status/Source cells to triage (open | fixed | skipped | deferred, with a reason).

| Finding | Title | Status | Source |
|---------|-------|--------|--------|
| WR-01 | Rollback attempted twice on commit failure — contradicts the documented "exactly once per failure mode" contract | fixed | severity=warning; fixed by fix(161) commit d4f7b835 (rolledBack flag), recorded by code-review-fix workflow |
| IN-01 | Unrecoverable open-transaction state after failed rollback is logged but not escalated | open | severity=info; recorded by execute-phase orchestrator, default open |
| IN-02 | Held-reader `stdin.write('go\n')` can throw EPIPE if the child died between READY and the write | open | severity=info; recorded by execute-phase orchestrator, default open |
| IN-03 | pg facet expectations (0→0→1 held sequence, `markerCount === 0`) silently mislabel on a reused disposable database | open | severity=info; recorded by execute-phase orchestrator, default open |
| IN-04 | Redundant duplicate assertion in verdict-parity Test 5 | open | severity=info; recorded by execute-phase orchestrator, default open |

open: 4 of 5 (WR-01 fixed by d4f7b835)
