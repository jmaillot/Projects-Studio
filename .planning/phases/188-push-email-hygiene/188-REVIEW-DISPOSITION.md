---
phase: 188
review: 188-REVIEW.md
titles: json
findings:
  - id: WR-01
    severity: warning
    disposition: fixed
    title: "`enablePush` unsubscribes the browser subscription on every failed POST — destroys working/shared subscriptions on transient errors"
  - id: WR-02
    severity: warning
    disposition: fixed
    title: "Device-cap transaction uses the pre-transaction `existing` snapshot — cap race and false `pushDeviceLimit` refusal"
  - id: WR-03
    severity: warning
    disposition: fixed
    title: "IPv6 deny-list still matches textual prefixes — expanded loopback/unspecified and IPv4-embedded IPv6 forms bypass `deniedIp`"
  - id: IN-01
    severity: info
    disposition: deferred
    title: "Attempt-guarded malformed-ctx dead write still tallies `dead: 1` when it updated zero rows"
  - id: IN-02
    severity: info
    disposition: skipped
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
open: 0
fixed: 9
deferred: 1
skipped: 1
total: 11
recorded: 2026-12-16T14:53:55.724Z
---

# Phase 188: Code Review Disposition

| Finding | Severity | Disposition | Source |
|---------|----------|-------------|--------|
| WR-01 | warning | fixed | 190-04 (50878361) — test/browser-push.test.mjs cell "188 WR-01: enablePush keeps the local subscription on transient and endpoint-owned refusals" |
| WR-02 | warning | fixed | 190-04 (606053ac) — test/push-email-hygiene.test.mjs cells "188 WR-02: concurrent same-new-endpoint POSTs at the cap both succeed with one row and preserved created_at" and "188 WR-02: concurrent distinct devices with one free slot never exceed the cap" (plus the red-first static in-tx contract cell) |
| WR-03 | warning | fixed | 190-04 (606053ac) — test/webhook-ssrf.test.mjs cell "188 WR-03: numeric IP deny-list blocks alternate IPv6 spellings, embedded IPv4, multicast, reserved and malformed addresses" |
| IN-01 | info | deferred | malformed-ctx dead-write tally is a cosmetic count follow-up; no data effect |
| IN-02 | info | skipped | superseded by 190-04 WR-03 fail-closed net.isIP denial of non-IP address strings in deniedIp; the fake-DNS seam remains test-only |
| CR-01 | critical | fixed | verified fixed by incremental re-review 2026-12-16 (188-03 d5eb2687); not in the current review |
| WR-04 | warning | fixed | verified fixed by incremental re-review 2026-12-16 (188-03 98636afa); not in the current review |
| WR-05 | warning | fixed | verified fixed by incremental re-review 2026-12-16 (188-03 d5eb2687, tx-scoped cap); not in the current review |
| WR-06 | warning | fixed | verified fixed by incremental re-review 2026-12-16 (188-03 98636afa, client unsubscribe); not in the current review |
| WR-07 | warning | fixed | verified fixed by incremental re-review 2026-12-16 (188-03 d5eb2687, deny-list additions); not in the current review |
| IN-03 | info | fixed | verified fixed by incremental re-review 2026-12-16 (188-03 d5eb2687, trailing-dot normalization); not in the current review |

Dispositions: `open` (recorded, not yet triaged), `fixed`, `skipped`, `deferred`.
Set `deferred` by hand and put the reason in the Source cell; both are preserved. A `|` in the reason is kept as prose and escaped on the next run.
Re-running the gate keeps every row it can. A row the current review no longer reports is kept and its Source cell flagged, so a finding does not leave this record silently. ONE exception: when a finding id is REUSED by a different finding, the earlier decision cannot keep a row — the id is taken — and it is dropped. A RECORDED decision (anything but `open`) is named on the console when that happens; a row still at `open` is replaced silently, because `open` records no decision to lose.
