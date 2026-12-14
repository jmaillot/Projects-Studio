---
phase: 179
review: 179-REVIEW.md
titles: json
findings:
  - id: CR-01
    severity: critical
    disposition: open
    title: "Workspace-scope overwrite restore has no live-membership gate — archive roster verbatim-injects members and uncapped roles into any workspace"
  - id: WR-01
    severity: warning
    disposition: open
    title: "SC3 pre-fix-compat test hashes its own crafted output — the integrity seam it mirrors is not exercised"
  - id: WR-02
    severity: warning
    disposition: open
    title: "/api/backup/runs legacy taskId branch leaks instance-run metadata (filename/sha256/scope) to non-instance-admins"
  - id: WR-03
    severity: warning
    disposition: open
    title: "`docs/DEPLOY.md` still asserts a scoped archive \"carries no credential or session material\" — self-contradicted two sentences later"
  - id: WR-04
    severity: warning
    disposition: open
    title: "Instance-tier metadata visible to any `restore_operator` across the history/stat/preview family — `?all=1` returns instance-scope rows, plus two sibling routes with the same gap"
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
  - id: IN-08
    severity: info
    disposition: open
    title: "SEC-01 scope boundary is a writer-side guarantee; the reader tolerates operational tables in scoped archives (recorded contract decision)"
  - id: IN-09
    severity: info
    disposition: open
    title: "`restore-staging/` and `restore-swap-*` swept only at boot"
  - id: IN-10
    severity: info
    disposition: open
    title: "WR-01's tar entry-set self-check pins set membership, not entry order — the `manifest.json`-first re-tar contract is unenforced"
open: 15
total: 15
recorded: 2026-12-14T11:35:34.390Z
---

# Phase 179: Code Review Disposition

| Finding | Severity | Disposition | Source |
|---------|----------|-------------|--------|
| CR-01 | critical | open | - |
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
| IN-08 | info | open | - |
| IN-09 | info | open | - |
| IN-10 | info | open | - |

Dispositions: `open` (recorded, not yet triaged), `fixed`, `skipped`, `deferred`.
Set `deferred` by hand and put the reason in the Source cell; both are preserved. A `|` in the reason is kept as prose and escaped on the next run.
Re-running the gate keeps every row it can. A row the current review no longer reports is kept and its Source cell flagged, so a finding does not leave this record silently. ONE exception: when a finding id is REUSED by a different finding, the earlier decision cannot keep a row — the id is taken — and it is dropped. A RECORDED decision (anything but `open`) is named on the console when that happens; a row still at `open` is replaced silently, because `open` records no decision to lose.
