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
    disposition: deferred
    title: "Effective orphan age before removal is up to ~48h, not 24h"
  - id: IN-02
    severity: info
    disposition: deferred
    title: "`TAGGED_UPLOAD_RE` is a silent mirror of `server.js` `UPLOAD_ID_RE`"
  - id: IN-03
    severity: info
    disposition: deferred
    title: "Stat failures are not counted in `failed`"
  - id: IN-04
    severity: info
    disposition: deferred
    title: "`sweepOrphanUploads` catch-all blames the workspace doc for every failure"
  - id: IN-05
    severity: info
    disposition: deferred
    title: "Pre-existing — both workspace-delete transactions ignore the `scope` argument on PostgreSQL"
  - id: IN-06
    severity: info
    disposition: deferred
    title: "D-05 missing-project stop branch has no regression cell"
open: 0
deferred: 6
total: 9
recorded: 2026-12-16T18:56:48.190Z
---

# Phase 189: Code Review Disposition

| Finding | Severity | Disposition | Source |
|---------|----------|-------------|--------|
| WR-01 | warning | fixed | 189-REVIEW-FIX.md |
| WR-02 | warning | fixed | 189-REVIEW-FIX.md |
| WR-03 | warning | fixed | 189-REVIEW-FIX.md |
| IN-01 | info | deferred | effective orphan age up to ~48h is an accepted window: the daily timer plus the 24h grace bound removal by design, no runtime change requested |
| IN-02 | info | deferred | TAGGED_UPLOAD_RE mirror of UPLOAD_ID_RE is a dedup follow-up; the two regexes are currently identical by review, no divergence measured |
| IN-03 | info | deferred | stat failures not counted in `failed` is a diagnostics follow-up; sweep still fails closed and logs warn callbacks |
| IN-04 | info | deferred | catch-all blame for workspace doc is a diagnostics follow-up; corrupt-doc abort already surfaces via logWarn with zero removals |
| IN-05 | info | deferred | pre-existing workspace-delete tx ignoring `scope` on PostgreSQL is a deployment-sensitive pgTx lead parked in ROADMAP Backlog |
| IN-06 | info | deferred | missing D-05 missing-project stop-branch regression cell is test-hardening backlog; the branch's fail-closed return is pinned by the D-05 gate contract |

Dispositions: `open` (recorded, not yet triaged), `fixed`, `skipped`, `deferred`.
Set `deferred` by hand and put the reason in the Source cell; both are preserved. A `|` in the reason is kept as prose and escaped on the next run.
Re-running the gate keeps every row it can. A row the current review no longer reports is kept and its Source cell flagged, so a finding does not leave this record silently. ONE exception: when a finding id is REUSED by a different finding, the earlier decision cannot keep a row — the id is taken — and it is dropped. A RECORDED decision (anything but `open`) is named on the console when that happens; a row still at `open` is replaced silently, because `open` records no decision to lose.
