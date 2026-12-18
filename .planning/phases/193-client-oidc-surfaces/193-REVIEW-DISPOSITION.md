---
phase: 193
review: 193-REVIEW.md
titles: json
findings:
  - id: CR-01
    severity: critical
    disposition: open
    title: "Non-array `members` (stored or incoming) still 500s the admin doc PUT in `mergeClientDoc`, before the new `docFromClient` guard"
  - id: WR-01
    severity: warning
    disposition: open
    title: "`me()`, `fmtComment()` and `notifyMembers()` still throw on the malformed rosters the read funnel now explicitly serves unchanged"
  - id: WR-02
    severity: warning
    disposition: open
    title: "`mem(undefined)` matches id-less roster entries (`undefined === undefined`), so `av(undefined)` renders a bogus member instead of the empty avatar"
  - id: IN-01
    severity: info
    disposition: open
    title: "Object filters in `mem()` and `docFromClient` admit arrays as roster entries"
  - id: IN-02
    severity: info
    disposition: open
    title: "`mem()` source pin slices up to the first `};`, which can silently truncate"
  - id: WR-03
    severity: warning
    disposition: deferred
    title: "`av()` throws on missing or non-string member `name`"
open: 5
total: 6
recorded: 2026-12-18T19:00:49.969Z
---

# Phase 193: Code Review Disposition

| Finding | Severity | Disposition | Source |
|---------|----------|-------------|--------|
| CR-01 | critical | open | - |
| WR-01 | warning | open | - |
| WR-02 | warning | open | - |
| IN-01 | info | open | - |
| IN-02 | info | open | - |
| WR-03 | warning | deferred | 193-REVIEW.md: pre-existing unguarded `name` access in av(); NV3 scope covers colour validation + escaped initials only — nameless-member render hardening is a follow-up (not in the current review) |

Dispositions: `open` (recorded, not yet triaged), `fixed`, `skipped`, `deferred`.
Set `deferred` by hand and put the reason in the Source cell; both are preserved. A `|` in the reason is kept as prose and escaped on the next run.
Re-running the gate keeps every row it can. A row the current review no longer reports is kept and its Source cell flagged, so a finding does not leave this record silently. ONE exception: when a finding id is REUSED by a different finding, the earlier decision cannot keep a row — the id is taken — and it is dropped. A RECORDED decision (anything but `open`) is named on the console when that happens; a row still at `open` is replaced silently, because `open` records no decision to lose.
