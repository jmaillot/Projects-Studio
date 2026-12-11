---
phase: 172
review: 172-REVIEW.md
titles: json
findings:
  - id: CR-01
    severity: critical
    disposition: open
    title: "A timer past the 24 h cap becomes a permanent dead end — the client never sends `decision`"
  - id: CR-02
    severity: critical
    disposition: open
    title: "The timer ack is adopted for `revision` only — the next document PUT deletes the entry the timer just wrote"
  - id: CR-03
    severity: critical
    disposition: open
    title: "`/api/admin/admission-policy` reports the opposite of the effective policy when a door is unset"
  - id: WR-01
    severity: warning
    disposition: open
    title: "Any project tab switch tears down the running-timer bar while the timer keeps running"
  - id: WR-02
    severity: warning
    disposition: open
    title: "Any timer failure leaves a phantom bar whose stop button can never succeed"
  - id: WR-03
    severity: warning
    disposition: open
    title: "The D-04 abandoned flag is unreachable, and the boot sweep's discards are invisible to every client"
  - id: WR-04
    severity: warning
    disposition: open
    title: "`decision:'discard'` is accepted on a sub-cap stop and throws away real time"
  - id: WR-05
    severity: warning
    disposition: open
    title: "`a11y.timerStart` is double-escaped"
  - id: WR-06
    severity: warning
    disposition: open
    title: "The stop toast claims a duration that was never logged when the task is gone"
  - id: WR-07
    severity: warning
    disposition: open
    title: "`timerStart` can answer with no timer object → 500"
  - id: IN-01
    severity: info
    disposition: open
    title: "Closed timer rows are never pruned"
  - id: IN-02
    severity: info
    disposition: open
    title: "The abandon sweep is boot-only"
open: 12
total: 12
recorded: 2026-12-11T10:35:29.785Z
---

# Phase 172: Code Review Disposition

| Finding | Severity | Disposition | Source |
|---------|----------|-------------|--------|
| CR-01 | critical | open | - |
| CR-02 | critical | open | - |
| CR-03 | critical | open | - |
| WR-01 | warning | open | - |
| WR-02 | warning | open | - |
| WR-03 | warning | open | - |
| WR-04 | warning | open | - |
| WR-05 | warning | open | - |
| WR-06 | warning | open | - |
| WR-07 | warning | open | - |
| IN-01 | info | open | - |
| IN-02 | info | open | - |

Dispositions: `open` (recorded, not yet triaged), `fixed`, `skipped`, `deferred`.
Set `deferred` by hand and put the reason in the Source cell; both are preserved. A `|` in the reason is kept as prose and escaped on the next run.
Re-running the gate keeps every row it can. A row the current review no longer reports is kept and its Source cell flagged, so a finding does not leave this record silently. ONE exception: when a finding id is REUSED by a different finding, the earlier decision cannot keep a row — the id is taken — and it is dropped. A RECORDED decision (anything but `open`) is named on the console when that happens; a row still at `open` is replaced silently, because `open` records no decision to lose.
