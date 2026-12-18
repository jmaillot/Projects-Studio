---
phase: 194
review: 194-REVIEW.md
titles: json
findings:
  - id: CR-01
    severity: critical
    disposition: open
    title: "An absent/mistyped `--seal` path silently skips the entire seal binding (fail-open)"
  - id: WR-01
    severity: warning
    disposition: open
    title: "`git status` failure throws out of `treeIdentityProblems`; `main()` has no catch — gate dies with an unhandled-rejection stack instead of the documented refusal / exit code"
  - id: WR-02
    severity: warning
    disposition: open
    title: "Relaxed seal JSON payload (`null`, primitive) is not validated and throws a `TypeError` instead of refusing"
  - id: WR-03
    severity: warning
    disposition: open
    title: "`seal.files` digest check iterates only the seal's own keys — a pinned input omitted from the seal is never verified"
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
  - id: IN-01
    severity: info
    disposition: open
    title: "Duplicated and misplaced doc comment around the webhook pass wrapper"
  - id: IN-02
    severity: info
    disposition: open
    title: "`git checkout -- server.js` does not clear staged drift in the NV4 \"drift boundaries\" test setup"
open: 9
total: 9
recorded: 2026-12-18T21:10:13.287Z
---

# Phase 194: Code Review Disposition

| Finding | Severity | Disposition | Source |
|---------|----------|-------------|--------|
| CR-01 | critical | open | - |
| WR-01 | warning | open | - |
| WR-02 | warning | open | - |
| WR-03 | warning | open | - |
| WR-04 | warning | open | - |
| WR-05 | warning | open | - |
| WR-06 | warning | open | - |
| IN-01 | info | open | - |
| IN-02 | info | open | - |

Dispositions: `open` (recorded, not yet triaged), `fixed`, `skipped`, `deferred`.
Set `deferred` by hand and put the reason in the Source cell; both are preserved. A `|` in the reason is kept as prose and escaped on the next run.
Re-running the gate keeps every row it can. A row the current review no longer reports is kept and its Source cell flagged, so a finding does not leave this record silently. ONE exception: when a finding id is REUSED by a different finding, the earlier decision cannot keep a row — the id is taken — and it is dropped. A RECORDED decision (anything but `open`) is named on the console when that happens; a row still at `open` is replaced silently, because `open` records no decision to lose.
