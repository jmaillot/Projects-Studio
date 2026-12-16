---
phase: 188
review: 188-REVIEW.md
titles: json
findings:
  - id: CR-01
    severity: critical
    disposition: open
    title: "Resolved-IP screening runs before the workspace/membership gate — internal-address oracle and broken no-oracle ladder (BLOCKER)"
  - id: WR-01
    severity: warning
    disposition: open
    title: "Registration POST has no throttle around the new DNS lookup, and the lookup has no timeout"
  - id: WR-02
    severity: warning
    disposition: open
    title: "`PUSH_TEST_DNS_MAP` is a fail-open DNS override active in production whenever the env var is set"
  - id: WR-03
    severity: warning
    disposition: open
    title: "Lease stamp is derived from pass-entry `atMs`, not claim time"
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
  - id: IN-01
    severity: info
    disposition: open
    title: "429 from the new `/test` budget surfaces as a generic \"test failed\" toast"
  - id: IN-02
    severity: info
    disposition: open
    title: "German translation register inconsistent with its neighbours"
  - id: IN-03
    severity: info
    disposition: open
    title: "Re-POST of an existing endpoint now depends on live DNS"
open: 11
total: 11
recorded: 2026-12-16T11:52:10.975Z
---

# Phase 188: Code Review Disposition

| Finding | Severity | Disposition | Source |
|---------|----------|-------------|--------|
| CR-01 | critical | open | - |
| WR-01 | warning | open | - |
| WR-02 | warning | open | - |
| WR-03 | warning | open | - |
| WR-04 | warning | open | - |
| WR-05 | warning | open | - |
| WR-06 | warning | open | - |
| WR-07 | warning | open | - |
| IN-01 | info | open | - |
| IN-02 | info | open | - |
| IN-03 | info | open | - |

Dispositions: `open` (recorded, not yet triaged), `fixed`, `skipped`, `deferred`.
Set `deferred` by hand and put the reason in the Source cell; both are preserved. A `|` in the reason is kept as prose and escaped on the next run.
Re-running the gate keeps every row it can. A row the current review no longer reports is kept and its Source cell flagged, so a finding does not leave this record silently. ONE exception: when a finding id is REUSED by a different finding, the earlier decision cannot keep a row — the id is taken — and it is dropped. A RECORDED decision (anything but `open`) is named on the console when that happens; a row still at `open` is replaced silently, because `open` records no decision to lose.
