---
phase: 176-v3-27-debt-closure
reviewed: 2026-12-12T19:02:51Z
source: 176-REVIEW.md
findings:
  total: 12
  critical: 1
  warning: 5
  info: 6
---

# Phase 176 Code Review Disposition

One row per finding from [176-REVIEW.md](./176-REVIEW.md), defaulting to `open`. Edit the Disposition column by hand when triaging (values: `open` | `fixed` | `skipped` | `deferred`); keep the reason in Source.

| Finding | Severity | Disposition | Source |
|---------|----------|-------------|--------|
| CR-01 | critical | open | `format:check` gate leg exits 1 — e2e spec not prettier-formatted; Phase 178 re-freeze would halt |
| WR-01 | warning | open | Flow 3 does not discriminate the resume path (stays green with handler deleted) |
| WR-02 | warning | open | eslint-config case 1 contradicts its own D-06 build-output claim |
| WR-03 | warning | open | oidc-clock negative pin is one-sided and over-broad |
| WR-04 | warning | open | W-3 case cannot distinguish match-shaped gate from route renamed/deleted |
| WR-05 | warning | open | Phase 176 byte movers undocumented in CHANGELOG; suite-record tagging-exemption claim false |
| IN-01 | info | open | W-4 messages assert ordering/negative inventory the case never checks |
| IN-02 | info | open | "cannot be parsed as a module" verified with a script parse |
| IN-03 | info | open | e2e fixture cleanup asymmetric — orphan tasks accumulate |
| IN-04 | info | open | Flow 4 dereferences bar without a guard inside page.evaluate |
| IN-05 | info | open | Flow 2 freezes a user-visible inconsistency as "honest" |
| IN-06 | info | open | `## [Unreleased]` sits below the newest release heading |

## How to update

Set Disposition to `fixed` (with the fixing commit in Source), `skipped` (waived, with reason), or `deferred` (with target). `open` rows must be resolved before the phase is treated as fully triaged — CR-01 blocks the Phase 178 gate re-freeze (`npm run format:check`).
