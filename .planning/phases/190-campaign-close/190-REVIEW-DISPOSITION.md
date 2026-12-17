---
phase: 190
review: 190-REVIEW.md
titles: json
findings:
  - id: CR-01
    severity: critical
    disposition: open
    title: "MCP `get_backup_status` omits the shared per-run visibility predicate (F17 parity gap)"
  - id: CR-02
    severity: critical
    disposition: open
    title: "F15 last-owner guard is still racy on PostgreSQL — no row lock, and the guard branches on stale pre-tx roles"
  - id: WR-01
    severity: warning
    disposition: open
    title: "`updateDoc` inside the F15 transactions escapes the transaction scope on PostgreSQL"
  - id: WR-02
    severity: warning
    disposition: open
    title: "Residual F17-class visibility gaps remain in restore surfaces"
  - id: WR-03
    severity: warning
    disposition: open
    title: "IPv6 deny-list accepts IPv4-translated, Teredo and local-use NAT64 shapes"
  - id: IN-01
    severity: info
    disposition: open
    title: "`pushTest` null guard does not cover its own `el.dataset.id` read"
  - id: IN-02
    severity: info
    disposition: open
    title: "Legacy task history computes `keptPosition` from unfiltered succeeded runs"
open: 7
total: 7
recorded: 2026-12-17T11:57:32.993Z
---

# Phase 190: Code Review Disposition

| Finding | Severity | Disposition | Source |
|---------|----------|-------------|--------|
| CR-01 | critical | open | - |
| CR-02 | critical | open | - |
| WR-01 | warning | open | - |
| WR-02 | warning | open | - |
| WR-03 | warning | open | - |
| IN-01 | info | open | - |
| IN-02 | info | open | - |

Dispositions: `open` (recorded, not yet triaged), `fixed`, `skipped`, `deferred`.
Set `deferred` by hand and put the reason in the Source cell; both are preserved. A `|` in the reason is kept as prose and escaped on the next run.
Re-running the gate keeps every row it can. A row the current review no longer reports is kept and its Source cell flagged, so a finding does not leave this record silently. ONE exception: when a finding id is REUSED by a different finding, the earlier decision cannot keep a row — the id is taken — and it is dropped. A RECORDED decision (anything but `open`) is named on the console when that happens; a row still at `open` is replaced silently, because `open` records no decision to lose.
