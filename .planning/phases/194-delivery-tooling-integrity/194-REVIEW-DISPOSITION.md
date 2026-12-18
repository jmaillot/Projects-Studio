---
phase: 194
review: 194-REVIEW.md
titles: json
findings:
  - id: WR-01
    severity: warning
    disposition: open
    title: "CR-03 archive write guard still scoped to `.planning/milestones/v3.24-phases` in `lane-runner.mjs` — sibling/future milestone write targets are accepted"
  - id: IN-01
    severity: info
    disposition: open
    title: "Dead `!result` guard in the test-send route"
  - id: IN-02
    severity: info
    disposition: open
    title: "Fail-closed `ls-files -v` refusal also rejects legitimate sparse-checkout `skip-worktree` entries"
  - id: WR-02
    severity: warning
    disposition: open
    title: "NV4 untracked-drift check depends on git config (`status.showUntrackedFiles`) and index flags — the guard silently no-ops"
  - id: WR-03
    severity: warning
    disposition: open
    title: "CR-03 archive guard only covers `.planning/milestones/v3.24-phases`, not `.planning/milestones/` as documented"
  - id: CR-01
    severity: critical
    disposition: open
    title: "An absent/mistyped `--seal` path silently skips the entire seal binding (fail-open)"
  - id: WR-04
    severity: warning
    disposition: open
    title: "The hook \"send test webhook\" route still delivers outside `webhookDeliveryChain` — NV7's double-send window remains open for that trigger"
  - id: WR-05
    severity: warning
    disposition: open
    title: "NV7 \"empty input\" test runs a real-clock, real-DNS webhook pass (`trigger({})`) — violates the suite's zero-network/zero-real-timers contract and purges mid-suite rows"
  - id: WR-06
    severity: warning
    disposition: open
    title: "NV7 overlap/FIFO tests establish \"pass A is in flight\" with a 200 ms `sleep` — ordering race under load"
open: 9
total: 9
recorded: 2026-12-18T23:36:15.584Z
---

# Phase 194: Code Review Disposition

| Finding | Severity | Disposition | Source |
|---------|----------|-------------|--------|
| WR-01 | warning | open | - |
| IN-01 | info | open | - |
| IN-02 | info | open | - |
| WR-02 | warning | open | - (not in the current review) |
| WR-03 | warning | open | - (not in the current review) |
| CR-01 | critical | open | - (not in the current review) |
| WR-04 | warning | open | - (not in the current review) |
| WR-05 | warning | open | - (not in the current review) |
| WR-06 | warning | open | - (not in the current review) |

Dispositions: `open` (recorded, not yet triaged), `fixed`, `skipped`, `deferred`.
Set `deferred` by hand and put the reason in the Source cell; both are preserved. A `|` in the reason is kept as prose and escaped on the next run.
Re-running the gate keeps every row it can. A row the current review no longer reports is kept and its Source cell flagged, so a finding does not leave this record silently. ONE exception: when a finding id is REUSED by a different finding, the earlier decision cannot keep a row — the id is taken — and it is dropped. A RECORDED decision (anything but `open`) is named on the console when that happens; a row still at `open` is replaced silently, because `open` records no decision to lose.
