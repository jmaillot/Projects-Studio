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
    disposition: fixed
    title: "Resolved-IP screening runs before the workspace/membership gate — internal-address oracle and broken no-oracle ladder (BLOCKER)"
  - id: WR-04
    severity: warning
    disposition: fixed
    title: "Malformed-ctx dead write omits the `attempt` guard"
  - id: WR-05
    severity: warning
    disposition: fixed
    title: "Device cap is a read-then-write check across awaits — concurrent POSTs can exceed 8 rows"
  - id: WR-06
    severity: warning
    disposition: fixed
    title: "Device-limit refusal leaves an orphaned browser PushManager subscription and shows the wrong toggle state"
  - id: WR-07
    severity: warning
    disposition: fixed
    title: "Reused `ssrfOk` deny-list misses IPv4-mapped IPv6 and CGNAT ranges — inherited by the new push screening"
  - id: IN-03
    severity: info
    disposition: fixed
    title: "Re-POST of an existing endpoint now depends on live DNS"
open: 5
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
| CR-01 | critical | fixed | verified fixed by incremental re-review 2026-12-16 (188-03 d5eb2687); not in the current review |
| WR-04 | warning | fixed | verified fixed by incremental re-review 2026-12-16 (188-03 98636afa); not in the current review |
| WR-05 | warning | fixed | verified fixed by incremental re-review 2026-12-16 (188-03 d5eb2687, tx-scoped cap); not in the current review |
| WR-06 | warning | fixed | verified fixed by incremental re-review 2026-12-16 (188-03 98636afa, client unsubscribe); not in the current review |
| WR-07 | warning | fixed | verified fixed by incremental re-review 2026-12-16 (188-03 d5eb2687, deny-list additions); not in the current review |
| IN-03 | info | fixed | verified fixed by incremental re-review 2026-12-16 (188-03 d5eb2687, trailing-dot normalization); not in the current review |

Dispositions: `open` (recorded, not yet triaged), `fixed`, `skipped`, `deferred`.
Set `deferred` by hand and put the reason in the Source cell; both are preserved. A `|` in the reason is kept as prose and escaped on the next run.
Re-running the gate keeps every row it can. A row the current review no longer reports is kept and its Source cell flagged, so a finding does not leave this record silently. ONE exception: when a finding id is REUSED by a different finding, the earlier decision cannot keep a row — the id is taken — and it is dropped. A RECORDED decision (anything but `open`) is named on the console when that happens; a row still at `open` is replaced silently, because `open` records no decision to lose.
