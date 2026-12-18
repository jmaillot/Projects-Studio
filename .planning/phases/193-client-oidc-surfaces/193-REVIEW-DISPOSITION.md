---
phase: 193
review: 193-REVIEW.md
titles: json
findings:
  - id: CR-01
    severity: critical
    disposition: fixed
    title: "Non-array `members` (stored or incoming) still 500s the admin doc PUT in `mergeClientDoc`, before the new `docFromClient` guard"
  - id: WR-01
    severity: warning
    disposition: deferred
    title: "`me()`, `fmtComment()` and `notifyMembers()` still throw on the malformed rosters the read funnel now explicitly serves unchanged"
  - id: WR-02
    severity: warning
    disposition: fixed
    title: "`mem(undefined)` matches id-less roster entries (`undefined === undefined`), so `av(undefined)` renders a bogus member instead of the empty avatar"
  - id: IN-01
    severity: info
    disposition: deferred
    title: "Object filters in `mem()` and `docFromClient` admit arrays as roster entries"
  - id: IN-02
    severity: info
    disposition: skipped
    title: "`mem()` source pin slices up to the first `};`, which can silently truncate"
  - id: WR-03
    severity: warning
    disposition: fixed
    title: "`av()` throws on missing or non-string member `name`"
open: 0
total: 6
recorded: 2026-12-18T19:00:49.969Z
---

# Phase 193: Code Review Disposition

| Finding | Severity | Disposition | Source |
|---------|----------|-------------|--------|
| CR-01 | critical | fixed | 193-REVIEW.md gap-closure re-review: `mergeClientDoc` `Array.isArray` guards at `server.js:2508`/`:2941`, red-first cells in `e606049c`, fix in `285d963f` |
| WR-01 | warning | deferred | 193-REVIEW.md gap-closure re-review: `me()` is explicitly out of scope per 193-04 scope boundary; `notifyMembers()`/`fmtComment()` are sibling follow-ups recorded in 193-04-SUMMARY.md observations (Phase 196 ledger), not opportunistically changed here |
| WR-02 | warning | fixed | 193-REVIEW.md gap-closure re-review: `mem()` null/undefined-id and array-entry guard in `285d963f`, red-first cell in `e606049c` |
| IN-01 | info | deferred | 193-REVIEW.md gap-closure re-review: `mem()` now rejects array entries in `285d963f`; the `docFromClient` filter shape stays as plan-pinned (`.filter(m => m && typeof m === 'object')`) — follow-up if array entries on write become a concern |
| IN-02 | info | skipped | 193-REVIEW.md gap-closure re-review: current source-pin slice passes and is not unstable for the pinned declaration; no change |
| WR-03 | warning | fixed | fixed in `0d88ad7c` (193-04) and confirmed by the gap-closure re-review ("`av()` name coercion/escaping works") |

## Prior-review finding carried forward (pre-gap-closure review at `ac68b230`)

- **WR-01 (original):** Docs and pins claim `APP_URL` is mandatory "whenever `OIDC_ENABLED=true`", but the boot gate is keyed on resolved OIDC enablement — **deferred** (plan 193-03 must_have prescribes the conservative wording; refusal firing only on a complete OIDC config is intentional per 193-02 and pinned in `test/nv8-oidc-redirect.test.mjs`; docs refinement follow-up). Preserved here because the gap-closure re-review reused the `WR-01` id for a different finding and the automatic ledger reconciliation dropped the earlier row by design.
- **WR-02 (original):** Malformed-roster guard still 500s on a stored `null` member and persists primitive entries — **fixed** across `0d88ad7c` (array/null/primitive roster) and `285d963f` (non-array roster in `mergeClientDoc`), confirmed by the gap-closure re-review's CR-01/WR-02 follow-ups.

Dispositions: `open` (recorded, not yet triaged), `fixed`, `skipped`, `deferred`.
Set `deferred` by hand and put the reason in the Source cell; both are preserved. A `|` in the reason is kept as prose and escaped on the next run.
Re-running the gate keeps every row it can. A row the current review no longer reports is kept and its Source cell flagged, so a finding does not leave this record silently. ONE exception: when a finding id is REUSED by a different finding, the earlier decision cannot keep a row — the id is taken — and it is dropped. A RECORDED decision (anything but `open`) is named on the console when that happens; a row still at `open` is replaced silently, because `open` records no decision to lose.
