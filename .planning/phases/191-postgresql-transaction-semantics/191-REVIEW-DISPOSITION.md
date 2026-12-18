---
phase: 191
review: 191-REVIEW.md
titles: json
findings:
  - id: CR-01
    severity: critical
    disposition: fixed
    title: "`pgTx` treats `COMMIT` of an aborted transaction as success (silent rollback + phantom 200)"
  - id: CR-02
    severity: critical
    disposition: fixed
    title: "In-tx fail-absent catch blocks poison the pg transaction under NV1"
  - id: WR-01
    severity: warning
    disposition: fixed
    title: "Ambient client outlives the connection lease for detached async work"
  - id: WR-02
    severity: warning
    disposition: fixed
    title: "`pgTx` masks the original error on rollback failure and does not discard a poisoned client explicitly"
  - id: WR-03
    severity: warning
    disposition: fixed
    title: "Static pin for pg facade is weaker than claimed — `pgGet`/`pgAll` slices include each other"
  - id: WR-04
    severity: warning
    disposition: fixed
    title: "NV6 static pin does not prove the conflict branch exits before side effects"
  - id: WR-05
    severity: warning
    disposition: fixed
    title: "Readiness \"bounded deadline\" is not bounded if the pool connect hangs"
  - id: IN-01
    severity: info
    disposition: fixed
    title: "`after` import shadowed inside the retry test"
  - id: IN-02
    severity: info
    disposition: fixed
    title: "Dead pre-clean in `startLivePg`"
open: 0
total: 9
recorded: 2026-12-18T08:03:40.479Z
---

# Phase 191: Code Review Disposition

| Finding | Severity | Disposition | Source |
|---------|----------|-------------|--------|
| CR-01 | critical | fixed | 191-REVIEW-FIX.md |
| CR-02 | critical | fixed | 191-REVIEW-FIX.md |
| WR-01 | warning | fixed | 191-REVIEW-FIX.md |
| WR-02 | warning | fixed | 191-REVIEW-FIX.md |
| WR-03 | warning | fixed | 191-REVIEW-FIX.md |
| WR-04 | warning | fixed | 191-REVIEW-FIX.md |
| WR-05 | warning | fixed | 191-REVIEW-FIX.md |
| IN-01 | info | fixed | 191-REVIEW-FIX.md |
| IN-02 | info | fixed | 191-REVIEW-FIX.md |

Dispositions: `open` (recorded, not yet triaged), `fixed`, `skipped`, `deferred`.
Set `deferred` by hand and put the reason in the Source cell; both are preserved. A `|` in the reason is kept as prose and escaped on the next run.
Re-running the gate keeps every row it can. A row the current review no longer reports is kept and its Source cell flagged, so a finding does not leave this record silently. ONE exception: when a finding id is REUSED by a different finding, the earlier decision cannot keep a row — the id is taken — and it is dropped. A RECORDED decision (anything but `open`) is named on the console when that happens; a row still at `open` is replaced silently, because `open` records no decision to lose.
