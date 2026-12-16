---
phase: 188
review: 188-REVIEW.md
titles: json
findings:
  - id: WR-01
    severity: warning
    disposition: open
    title: "`enablePush` unsubscribes the browser subscription on every failed POST — destroys working/shared subscriptions on transient errors"
  - id: WR-02
    severity: warning
    disposition: open
    title: "Device-cap transaction uses the pre-transaction `existing` snapshot — cap race and false `pushDeviceLimit` refusal"
  - id: WR-03
    severity: warning
    disposition: open
    title: "IPv6 deny-list still matches textual prefixes — expanded loopback/unspecified and IPv4-embedded IPv6 forms bypass `deniedIp`"
  - id: IN-01
    severity: info
    disposition: open
    title: "Attempt-guarded malformed-ctx dead write still tallies `dead: 1` when it updated zero rows"
  - id: IN-02
    severity: info
    disposition: open
    title: "Fake-DNS map accepts non-IP address strings and lets them pass screening"
  - id: CR-01
    severity: critical
    disposition: open
    title: "Resolved-IP screening runs before the workspace/membership gate — internal-address oracle and broken no-oracle ladder (BLOCKER)"
  - id: WR-04
    severity: warning
    disposition: open
    title: "Malformed-ctx dead write omits the `attempt` guard"
  - id: WR-05
    severity: warning
    disposition: open
    title: "Device cap is a read-then-write check across awaits — concurrent POSTs can exceed 8 rows"
  - id: WR-06
    severity: warning
    disposition: open
    title: "Device-limit refusal leaves an orphaned browser PushManager subscription and shows the wrong toggle state"
  - id: WR-07
    severity: warning
    disposition: open
    title: "Reused `ssrfOk` deny-list misses IPv4-mapped IPv6 and CGNAT ranges — inherited by the new push screening"
  - id: IN-03
    severity: info
    disposition: open
    title: "Re-POST of an existing endpoint now depends on live DNS"
open: 11
total: 11
recorded: 2026-12-16T14:53:55.724Z
---

# Phase 188: Code Review Disposition

| Finding | Severity | Disposition | Source |
|---------|----------|-------------|--------|
| WR-01 | warning | open | - |
| WR-02 | warning | open | - |
| WR-03 | warning | open | - |
| IN-01 | info | open | - |
| IN-02 | info | open | - |
| CR-01 | critical | open | - (not in the current review) |
| WR-04 | warning | open | - (not in the current review) |
| WR-05 | warning | open | - (not in the current review) |
| WR-06 | warning | open | - (not in the current review) |
| WR-07 | warning | open | - (not in the current review) |
| IN-03 | info | open | - (not in the current review) |

Dispositions: `open` (recorded, not yet triaged), `fixed`, `skipped`, `deferred`.
Set `deferred` by hand and put the reason in the Source cell; both are preserved. A `|` in the reason is kept as prose and escaped on the next run.
Re-running the gate keeps every row it can. A row the current review no longer reports is kept and its Source cell flagged, so a finding does not leave this record silently. ONE exception: when a finding id is REUSED by a different finding, the earlier decision cannot keep a row — the id is taken — and it is dropped. A RECORDED decision (anything but `open`) is named on the console when that happens; a row still at `open` is replaced silently, because `open` records no decision to lose.
