---
phase: 192
review: 192-REVIEW.md
titles: json
findings:
  - id: WR-01
    severity: warning
    disposition: fixed
    title: "Docs overclaim that left-most XFF entries are \"never used\" — over-counting `TRUST_PROXY_HOPS` selects a client-supplied entry"
  - id: WR-02
    severity: warning
    disposition: deferred
    title: "`/api/auth/tfa/login` burns both throttle budgets on an empty code or an expired challenge, contradicting its own comment"
  - id: WR-03
    severity: warning
    disposition: deferred
    title: "The shared `2fa-verify-acct` budget is charged before validation and never cleared on a successful enable → self-inflicted 15-minute enrollment lockout"
  - id: WR-04
    severity: warning
    disposition: fixed
    title: "Source-text pin tests are brittle — a comment or reformat can make them pass without the behaviour, and the range regex is overly loose"
  - id: IN-01
    severity: info
    disposition: fixed
    title: "Duplicated paragraph in `docs/DEPLOY.md` (newly introduced)"
  - id: IN-02
    severity: info
    disposition: fixed
    title: "`sameOrigin` / `proto` still read the left-most `X-Forwarded-Host` / `-Proto` under `TRUST_PROXY`"
  - id: IN-03
    severity: info
    disposition: deferred
    title: "`tooMany` map has no cap-removal beyond expired-key sweep"
  - id: IN-04
    severity: info
    disposition: fixed
    title: "Stale comment above the legacy enable route throttle"
open: 0
total: 8
recorded: 2026-12-18T11:15:00.000Z
---

# Phase 192: Code Review Disposition

| Finding | Severity | Disposition | Source |
|---------|----------|-------------|--------|
| WR-01 | warning | fixed | 192-REVIEW-FIX.md |
| WR-02 | warning | deferred | 192-REVIEW-FIX.md: comment corrected in 3b2626cb; budget ordering fixed by plan 192-02 prohibition |
| WR-03 | warning | deferred | 192-REVIEW-FIX.md: plan 192-02 prohibits clearing 2fa-verify-acct on enable success and changing check order relative to body read |
| WR-04 | warning | fixed | 192-REVIEW-FIX.md |
| IN-01 | info | fixed | 192-REVIEW-FIX.md |
| IN-02 | info | fixed | 192-REVIEW-FIX.md |
| IN-03 | info | deferred | 192-REVIEW-FIX.md: out of v1 scope (pre-existing memory-growth observation, not correctness) |
| IN-04 | info | fixed | 192-REVIEW-FIX.md |

Dispositions: `open` (recorded, not yet triaged), `fixed`, `skipped`, `deferred`.
Set `deferred` by hand and put the reason in the Source cell; both are preserved. A `|` in the reason is kept as prose and escaped on the next run.
Re-running the gate keeps every row it can. A row the current review no longer reports is kept and its Source cell flagged, so a finding does not leave this record silently. ONE exception: when a finding id is REUSED by a different finding, the earlier decision cannot keep a row — the id is taken — and it is dropped. A RECORDED decision (anything but `open`) is named on the console when that happens; a row still at `open` is replaced silently, because `open` records no decision to lose.
