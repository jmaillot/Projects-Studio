---
phase: 175
review: 175-REVIEW.md
titles: json
findings:
  - id: WR-01
    severity: warning
    disposition: open
    title: "The release record claims a byte-identical skip-allowance copy-forward that `cmp` disproves"
  - id: WR-02
    severity: warning
    disposition: open
    title: "The shipped CHANGELOG says the gate \"re-sealed once\" and omits the red first invocation"
  - id: WR-03
    severity: warning
    disposition: open
    title: "The new `ignores` exemption contradicts the repo's documented lint convention and its premise is unpinned"
  - id: WR-04
    severity: warning
    disposition: open
    title: "The exemption's stated justification (\"prettier-ignored in-file\") is false for one of the two files"
  - id: IN-01
    severity: info
    disposition: open
    title: "Indentation-exact source-scrape pins stay brittle after the `{2}` fix"
  - id: IN-02
    severity: info
    disposition: open
    title: "`175-GATE.md` carries a stale instrument title and a dangling evidence path"
  - id: IN-03
    severity: info
    disposition: open
    title: "The identity gate still has an unasserted fifth surface — the git tag"
  - id: IN-04
    severity: info
    disposition: open
    title: "The red gate row carries `exitCode: 0`, distinguishable only via `allGreen`"
  - id: IN-05
    severity: info
    disposition: open
    title: "The release-identity expectation is written twice, in the assert and in its own message"
  - id: IN-06
    severity: info
    disposition: open
    title: "`.claude/` ignores the whole directory, wider than the stated rationale"
  - id: IN-07
    severity: info
    disposition: open
    title: "Module loaders match by substring, not by path identity"
open: 11
total: 11
recorded: 2026-12-12T13:21:23.330Z
---

# Phase 175: Code Review Disposition

| Finding | Severity | Disposition | Source |
|---------|----------|-------------|--------|
| WR-01 | warning | open | - |
| WR-02 | warning | open | - |
| WR-03 | warning | open | - |
| WR-04 | warning | open | - |
| IN-01 | info | open | - |
| IN-02 | info | open | - |
| IN-03 | info | open | - |
| IN-04 | info | open | - |
| IN-05 | info | open | - |
| IN-06 | info | open | - |
| IN-07 | info | open | - |

Dispositions: `open` (recorded, not yet triaged), `fixed`, `skipped`, `deferred`.
Set `deferred` by hand and put the reason in the Source cell; both are preserved. A `|` in the reason is kept as prose and escaped on the next run.
Re-running the gate keeps every row it can. A row the current review no longer reports is kept and its Source cell flagged, so a finding does not leave this record silently. ONE exception: when a finding id is REUSED by a different finding, the earlier decision cannot keep a row — the id is taken — and it is dropped. A RECORDED decision (anything but `open`) is named on the console when that happens; a row still at `open` is replaced silently, because `open` records no decision to lose.
