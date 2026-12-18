---
phase: 193
review: 193-REVIEW.md
titles: json
findings:
  - id: WR-01
    severity: warning
    disposition: deferred
    title: "Docs and pins claim APP_URL is mandatory \"whenever OIDC_ENABLED=true\", but the boot gate is keyed on resolved OIDC enablement"
  - id: WR-02
    severity: warning
    disposition: deferred
    title: "Malformed-roster guard still 500s on a stored `null` member and persists primitive entries"
  - id: WR-03
    severity: warning
    disposition: deferred
    title: "`av()` throws on missing or non-string member `name`"
open: 0
total: 3
recorded: 2026-12-18T16:45:00.000Z
---

# Phase 193: Code Review Disposition

| Finding | Severity | Disposition | Source |
|---------|----------|-------------|--------|
| WR-01 | warning | deferred | 193-REVIEW.md: plan 193-03 must_have prescribes the conservative "APP_URL mandatory whenever OIDC_ENABLED=true" wording; refusal firing only on a complete OIDC config is intentional per 193-02 (incomplete config boots SSO-off, pinned in test/nv8-oidc-redirect.test.mjs) — docs refinement follow-up |
| WR-02 | warning | deferred | 193-REVIEW.md: plan 193-01 must_have says malformed entries pass through unchanged; stored-roster null 500 is pre-existing and outside the NV3 colour-normalisation scope |
| WR-03 | warning | deferred | 193-REVIEW.md: pre-existing unguarded `name` access in av(); NV3 scope covers colour validation + escaped initials only — nameless-member render hardening is a follow-up |

Dispositions: `open` (recorded, not yet triaged), `fixed`, `skipped`, `deferred`.
Set `deferred` by hand and put the reason in the Source cell; both are preserved. A `|` in the reason is kept as prose and escaped on the next run.
Re-running the gate keeps every row it can. A row the current review no longer reports is kept and its Source cell flagged, so a finding does not leave this record silently. ONE exception: when a finding id is REUSED by a different finding, the earlier decision cannot keep a row — the id is taken — and it is dropped. A RECORDED decision (anything but `open`) is named on the console when that happens; a row still at `open` is replaced silently, because `open` records no decision to lose.
