---
phase: 172
review: 172-REVIEW.md
titles: json
findings:
  - id: CR-01
    severity: critical
    disposition: fixed
    title: "Timer state is hydrated only on a workspace *switch*, never on page load or login — a running timer has no bar after F5"
  - id: CR-02
    severity: critical
    disposition: fixed
    title: "Stopping (or switching away from) a timer whose project was archived is an unrecoverable dead-end — the row stays `open` and every retry 400s"
  - id: WR-01
    severity: warning
    disposition: fixed
    title: "`toast.timerKept` is dead i18n — its translation and its test pin assert a toast no code ever renders"
  - id: WR-02
    severity: warning
    disposition: fixed
    title: "The lazy `import('./timer.js')` in `openWorkspace` is unguarded — a chunk-load failure throws into workspace entry"
  - id: IN-01
    severity: info
    disposition: fixed
    title: "`hydrateTimerState` ignores a changed `startedAt` for the same task — a stale elapsed readout"
  - id: IN-02
    severity: info
    disposition: fixed
    title: "`mergeTimeAck` calls `.some` on `doc.activity` before the `Array.isArray` guard"
  - id: IN-03
    severity: info
    disposition: fixed
    title: "`hydrateTimerState(null)` throws — the `= {}` default does not cover a `null` body"
  - id: IN-04
    severity: info
    disposition: skipped
    reason: "advisory, deliberately not taken (documented in 172-10 SUMMARY)"
    title: "`pendingRetry` keeps dead state and is never cleared when the decision modal is dismissed"
  - id: IN-05
    severity: info
    disposition: skipped
    reason: "advisory, deliberately not taken (documented in 172-10 SUMMARY)"
    title: "A sub-cap `discard` is a 400 on `stop` but a silent normal stop on `start`-switch"
  - id: IN-06
    severity: info
    disposition: acknowledged
    reason: "documented as a precondition (IN-06 extended) — safe under current invariants"
    title: "`openWorkspace` resets the route to `home`, but a caller that then navigates elsewhere tears down the freshly hydrated bar"
  - id: CR-03
    severity: critical
    disposition: fixed
    reason: "resolved by plan 172-05"
    title: "`/api/admin/admission-policy` reports the opposite of the effective policy when a door is unset"
  - id: WR-03
    severity: warning
    disposition: fixed
    reason: "resolved by plan 172-07"
    title: "The D-04 abandoned flag is unreachable, and the boot sweep's discards are invisible to every client"
  - id: WR-04
    severity: warning
    disposition: fixed
    reason: "resolved by plan 172-04"
    title: "`decision:'discard'` is accepted on a sub-cap stop and throws away real time"
  - id: WR-05
    severity: warning
    disposition: fixed
    reason: "resolved by plan 172-07"
    title: "`a11y.timerStart` is double-escaped"
  - id: WR-06
    severity: warning
    disposition: fixed
    reason: "resolved by plan 172-06"
    title: "The stop toast claims a duration that was never logged when the task is gone"
  - id: WR-07
    severity: warning
    disposition: fixed
    reason: "resolved by plan 172-04"
    title: "`timerStart` can answer with no timer object → 500"
open: 16
total: 16
recorded: 2026-12-11T17:59:25.118Z
---

# Phase 172: Code Review Disposition

| Finding | Severity | Disposition | Source |
|---------|----------|-------------|--------|
| CR-01 | critical | open | - |
| CR-02 | critical | open | - |
| WR-01 | warning | open | - |
| WR-02 | warning | open | - |
| IN-01 | info | open | - |
| IN-02 | info | open | - |
| IN-03 | info | open | - |
| IN-04 | info | open | - |
| IN-05 | info | open | - |
| IN-06 | info | open | - |
| CR-03 | critical | fixed | Fixed by 172-05 (listShape truthfulness) (not in the current review) |
| WR-03 | warning | fixed | Fixed by 172-07 (hydrate + reconcile abandoned flag) (not in the current review) |
| WR-04 | warning | fixed | Fixed by 172-04 (sub-cap discard refusal + decision surface 172-06) (not in the current review) |
| WR-05 | warning | fixed | Fixed by 172-07 (single escape at render) (not in the current review) |
| WR-06 | warning | fixed | Fixed by 172-06 (honest failure branches) (not in the current review) |
| WR-07 | warning | fixed | Fixed by 172-04 (409 timerConflict on lost insert) (not in the current review) |

Dispositions: `open` (recorded, not yet triaged), `fixed`, `skipped`, `deferred`.
Set `deferred` by hand and put the reason in the Source cell; both are preserved. A `|` in the reason is kept as prose and escaped on the next run.
Re-running the gate keeps every row it can. A row the current review no longer reports is kept and its Source cell flagged, so a finding does not leave this record silently. ONE exception: when a finding id is REUSED by a different finding, the earlier decision cannot keep a row — the id is taken — and it is dropped. A RECORDED decision (anything but `open`) is named on the console when that happens; a row still at `open` is replaced silently, because `open` records no decision to lose.
