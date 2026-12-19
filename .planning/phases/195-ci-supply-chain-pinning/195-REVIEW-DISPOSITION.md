---
phase: 195
review: 195-REVIEW.md
titles: json
findings:
  - id: WR-01
    severity: warning
    disposition: open
    title: "Block-scalar scanner mishandles inline sequence-item `- run: |` headers and lets comment lines skip block termination"
  - id: WR-02
    severity: warning
    disposition: open
    title: "Quote stripping happens before comment splitting, rejecting valid quoted `uses:` references with a trailing comment"
  - id: WR-03
    severity: warning
    disposition: open
    title: "Per-file \"at least one uses reference\" assertion is applied to every workflow YAML, so a legitimate uses-less workflow breaks the guard"
  - id: WR-04
    severity: warning
    disposition: open
    title: "`d89-proof.yml` still interpolates `${{ matrix.slot }}` directly into a `run:` shell script, contradicting the repo's shell-injection hardening"
  - id: IN-01
    severity: info
    disposition: open
    title: "The allow-list test re-implements `uses:` parsing instead of reusing a shared helper"
  - id: IN-02
    severity: info
    disposition: open
    title: "Version comment is not tied to the pinned SHA; cross-major SHA swaps within one action pass silently"
open: 6
total: 6
recorded: 2026-12-19T09:34:06.511Z
---

# Phase 195: Code Review Disposition

| Finding | Severity | Disposition | Source |
|---------|----------|-------------|--------|
| WR-01 | warning | open | - |
| WR-02 | warning | open | - |
| WR-03 | warning | open | - |
| WR-04 | warning | open | - |
| IN-01 | info | open | - |
| IN-02 | info | open | - |

Dispositions: `open` (recorded, not yet triaged), `fixed`, `skipped`, `deferred`.
Set `deferred` by hand and put the reason in the Source cell; both are preserved. A `|` in the reason is kept as prose and escaped on the next run.
Re-running the gate keeps every row it can. A row the current review no longer reports is kept and its Source cell flagged, so a finding does not leave this record silently. ONE exception: when a finding id is REUSED by a different finding, the earlier decision cannot keep a row — the id is taken — and it is dropped. A RECORDED decision (anything but `open`) is named on the console when that happens; a row still at `open` is replaced silently, because `open` records no decision to lose.
