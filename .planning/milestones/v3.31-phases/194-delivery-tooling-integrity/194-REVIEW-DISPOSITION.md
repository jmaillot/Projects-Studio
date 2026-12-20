---
phase: 194
review: 194-REVIEW.md
titles: json
findings:
  - id: WR-01
    severity: warning
    disposition: deferred
    title: "CR-03 archive write guard still scoped to `.planning/milestones/v3.24-phases` in `lane-runner.mjs` — sibling/future milestone write targets are accepted"
  - id: IN-01
    severity: info
    disposition: skipped
    title: "Dead `!result` guard in the test-send route"
  - id: IN-02
    severity: info
    disposition: deferred
    title: "Fail-closed `ls-files -v` refusal also rejects legitimate sparse-checkout `skip-worktree` entries"
  - id: WR-02
    severity: warning
    disposition: fixed
    title: "NV4 untracked-drift check depends on git config (`status.showUntrackedFiles`) and index flags — the guard silently no-ops"
  - id: WR-03
    severity: warning
    disposition: fixed
    title: "CR-03 archive guard only covers `.planning/milestones/v3.24-phases`, not `.planning/milestones/` as documented"
  - id: CR-01
    severity: critical
    disposition: fixed
    title: "An absent/mistyped `--seal` path silently skips the entire seal binding (fail-open)"
  - id: WR-04
    severity: warning
    disposition: fixed
    title: "The hook \"send test webhook\" route still delivers outside `webhookDeliveryChain` — NV7's double-send window remains open for that trigger"
  - id: WR-05
    severity: warning
    disposition: fixed
    title: "NV7 \"empty input\" test runs a real-clock, real-DNS webhook pass (`trigger({})`) — violates the suite's zero-network/zero-real-timers contract and purges mid-suite rows"
  - id: WR-06
    severity: warning
    disposition: fixed
    title: "NV7 overlap/FIFO tests establish \"pass A is in flight\" with a 200 ms `sleep` — ordering race under load"
open: 0
total: 9
recorded: 2026-12-18T23:36:15.584Z
---

# Phase 194: Code Review Disposition

| Finding | Severity | Disposition | Source |
|---------|----------|-------------|--------|
| WR-01 | warning | deferred | 194-REVIEW.md gap-closure re-review: pre-existing sibling `scripts/qualify/lane-runner.mjs` (phase 168) outside the phase-194 delta; plan 194-05 prohibits sibling-site edits — follow-up for Phase 196 ledger |
| IN-01 | info | skipped | 194-REVIEW.md gap-closure re-review: unreachable `!result` defensive guard in `server.js:10638`, no behavioral impact; left as-is out of gap-closure scope |
| IN-02 | info | deferred | 194-REVIEW.md gap-closure re-review: fail-closed index-flag refusal is intentional per 194-05; sparse-checkout operator note deferred (no guard weakening) |
| WR-02 | warning | fixed | 194-05 fix `033c2ac4` (red-first `835e4009`, pins `d70b1229`); re-review verified `--untracked-files=normal` + `ls-files -v` refusal |
| WR-03 | warning | fixed | 194-05 fix `033c2ac4` (red-first `835e4009`, pins `d70b1229`); re-review verified `MILESTONES_ROOT` write guard with reads on `ARCHIVE_ROOT` |
| CR-01 | critical | fixed | 194-03 fix `b9b4bb4e` (red-first `d7e3003d`); prior re-review confirmed absent/malformed seal refuses with named problems |
| WR-04 | warning | fixed | 194-04 fix `296bb4c0` + `47d362c5`; 194-06 `160096a3` completed route enqueue atomicity; re-review verified both `deliverWebhook` callers serialized |
| WR-05 | warning | fixed | 194-04 `47d362c5` — uninjected absent-body empty pass runs first with zero hook/delivery rows; re-review confirmed |
| WR-06 | warning | fixed | 194-04 `47d362c5` — bounded `waitFor` claim poll replaces fixed sleeps; re-review confirmed |

## Prior-review findings replaced by id reuse (pre-gap-closure review at `bef7a676`)

- **WR-01 (original, warning):** Test-send route enqueues delivery outside the serialized chain — **fixed** by 194-06 `160096a3` (red-first `37285ba5`, pins `f89930cf`); re-review verified enqueue/read/atMs/deliver/outcome live in one `serializeWebhookWork` unit.
- **IN-01 (original, info):** `atMs` captured before the wait — **fixed** by 194-06 `160096a3` (computed inside the serialized unit; re-review verified at `server.js:10629`).
- **IN-02 (original, info):** Gitignored trust boundary outside the identity binding — **fixed/documented** by 194-05 (`033c2ac4` docs, `d70b1229` pins); re-review verified header and `usageText()` trust-boundary text.
- Preserved here because the gap-closure re-review reused the `WR-01`/`IN-01`/`IN-02` ids for different findings and the automatic ledger reconciliation dropped the earlier rows by design.

Dispositions: `open` (recorded, not yet triaged), `fixed`, `skipped`, `deferred`.
Set `deferred` by hand and put the reason in the Source cell; both are preserved. A `|` in the reason is kept as prose and escaped on the next run.
Re-running the gate keeps every row it can. A row the current review no longer reports is kept and its Source cell flagged, so a finding does not leave this record silently. ONE exception: when a finding id is REUSED by a different finding, the earlier decision cannot keep a row — the id is taken — and it is dropped. A RECORDED decision (anything but `open`) is named on the console when that happens; a row still at `open` is replaced silently, because `open` records no decision to lose.
