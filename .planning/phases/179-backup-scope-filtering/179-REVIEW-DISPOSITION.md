---
phase: 179
review: 179-REVIEW.md
titles: json
findings:
  - id: WR-01
    severity: warning
    disposition: open
    title: "SC3 pre-fix-compat test hashes its own crafted output — the integrity seam it mirrors is not exercised"
  - id: IN-01
    severity: info
    disposition: open
    title: "Scoped table dump is whole-table, not scope-filtered — a workspace/project archive still carries every other workspace's rows"
  - id: IN-02
    severity: info
    disposition: open
    title: "`CREDENTIAL_TABLES` test constant omits operational tables that carry identity/linkage material"
  - id: IN-03
    severity: info
    disposition: open
    title: "Header/doc comment cites `export/restore.js:47-51` for the allow-list but the enforcing code is `:83-85`"
  - id: IN-04
    severity: info
    disposition: open
    title: "Docs promise a `backup_runs` enumeration but give no query"
  - id: IN-05
    severity: info
    disposition: open
    title: "Header bullet claim \"identical archive content\" for the instance branch is slightly overstated"
  - id: IN-06
    severity: info
    disposition: open
    title: "`scopeTokenFor(undefined) === 'instance'` — malformed scope labeled as instance in filenames before failing"
  - id: IN-07
    severity: info
    disposition: open
    title: "Test extraction paths are fixed sibling names — harmless but not collision-proof by construction"
open: 8
total: 8
recorded: 2026-12-14T09:42:17.774Z
---

# Phase 179: Code Review Disposition

| Finding | Severity | Disposition | Source |
|---------|----------|-------------|--------|
| WR-01 | warning | open | - |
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
