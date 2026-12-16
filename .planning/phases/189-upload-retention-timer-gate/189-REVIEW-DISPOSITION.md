---
phase: 189
review: 189-REVIEW.md
titles: json
findings:
  - id: WR-01
    severity: warning
    disposition: fixed
    title: "`sweepOrphanFiles` can throw when `referencedIds` is omitted or not a Set — violates its \"never throws\" contract"
  - id: WR-02
    severity: warning
    disposition: fixed
    title: "Unreadable `filesDir` is swallowed with zero diagnostics — retention silently stops"
  - id: WR-03
    severity: warning
    disposition: fixed
    title: "Timer project-permission ladder is duplicated verbatim in `timerStart` and `timerWriteStopEntry`"
  - id: IN-01
    severity: info
    disposition: open
    title: "Effective orphan age before removal is up to ~48h, not 24h"
  - id: IN-02
    severity: info
    disposition: open
    title: "`TAGGED_UPLOAD_RE` is a silent mirror of `server.js` `UPLOAD_ID_RE`"
  - id: IN-03
    severity: info
    disposition: open
    title: "Stat failures are not counted in `failed`"
  - id: IN-04
    severity: info
    disposition: open
    title: "`sweepOrphanUploads` catch-all blames the workspace doc for every failure"
  - id: IN-05
    severity: info
    disposition: open
    title: "Pre-existing — both workspace-delete transactions ignore the `scope` argument on PostgreSQL"
  - id: IN-06
    severity: info
    disposition: open
    title: "D-05 missing-project stop branch has no regression cell"
open: 6
total: 9
recorded: 2026-12-16T18:56:48.190Z
---

# Phase 189: Code Review Disposition

| Finding | Severity | Disposition | Source |
|---------|----------|-------------|--------|
| WR-01 | warning | fixed | 189-REVIEW-FIX.md |
| WR-02 | warning | fixed | 189-REVIEW-FIX.md |
| WR-03 | warning | fixed | 189-REVIEW-FIX.md |
| IN-01 | info | open | - |
| IN-02 | info | open | - |
| IN-03 | info | open | - |
| IN-04 | info | open | - |
| IN-05 | info | open | - |
| IN-06 | info | open | - |

Dispositions: `open` (recorded, not yet triaged), `fixed`, `skipped`, `deferred`.
Set `deferred` by hand and put the reason in the Source cell; both are preserved. A `|` in the reason is kept as prose and escaped on the next run.
Re-running the gate keeps every row it can. A row the current review no longer reports is kept and its Source cell flagged, so a finding does not leave this record silently. ONE exception: when a finding id is REUSED by a different finding, the earlier decision cannot keep a row — the id is taken — and it is dropped. A RECORDED decision (anything but `open`) is named on the console when that happens; a row still at `open` is replaced silently, because `open` records no decision to lose.
