---
phase: 186-doc-put-merge-integrity
recorded: 2026-12-15
review: 186-REVIEW.md
status: issues_found
totals:
  critical: 2
  warning: 6
  info: 0
  total: 8
open: 0
fixed: 2
deferred: 8
---

# Phase 186 — Review Disposition Ledger

Advisory ledger: one row per REVIEW.md finding. Default disposition is `open` — a triaged
finding is distinguishable downstream from a forgotten one.

| ID | Severity | Location | Summary | Disposition |
|----|----------|----------|---------|-------------|
| CR-01 | critical | server.js:2453-2467 | `restoreGuest02` drops tasks/comments/files/activity of a deleted guest-only project behind an `inviteGuestProjectRequired` refusal (real data loss) | fixed (`48d741fc`, red `a2c6656e` — extended `Red-LOW-02d` subtree scenario) |
| CR-02 | critical | server.js:2440-2472 | `nextScopes02` precompute + full `members` re-insert can leave a guest scoped to two projects (invariant bypass) | fixed (`48d741fc`, red `a2c6656e` — `Red-LOW-02g [T-186-15]`) |
| WR-01 | warning | server.js:2808 | Blanket `{ ...prev, read }` pin discards client's in-place unread refresh (`snippet`/`at`) — post-61 UAT regression | deferred — review-advisory product-contract decision between server-validated refresh and retiring the client in-place refresh path (documented MED-04 pin) |
| WR-02 | warning | server.js:2808 | `read` toggle accepted for any row by any doc writer — cross-member notification read-marking | deferred — review-advisory hardening follow-up: recipient-only read-toggle narrowing beyond the MED-04 pin, not a confirmed audit finding |
| WR-03 | warning | server.js:2810 | Operator synthetic membership yields `by: null` rendered as `'Un membre'` — inconsistent with MCP identity check | deferred — review-advisory follow-up: identity-less operator notification rows are a synthetic-membership edge case outside the MED-04 attribution scope |
| WR-04 | warning | server.js:1317-1322 | Legacy unprefixed uploads remain cross-workspace readable/unlinkable (acknowledged LOW-03 A2 residual) | deferred — accepted residual (LOW-03 A2): legacy unprefixed uploads await the tracked one-shot migration, not a confirmed audit finding |
| WR-05 | warning | docs/wiki/en+fr/members-roles.md | Wiki claims absolute one-project invariant the transition-scoped code does not enforce for legacy state | deferred — docs follow-up: wiki one-project wording nuance for legacy state, no runtime effect |
| WR-06 | warning | server.js:2338 | New `refused[]` codes have no client consumer; `err.fileNotOwned` locale key unreferenced; refusal log drops `r.file` | deferred — UX follow-up: client consumption of refused[] and the refusal-log field, no runtime effect |

## Gap Closure Review Disposition (186-05) — 2026-12-15

| Finding | Severity | File | Disposition | Rationale |
| --- | --- | --- | --- | --- |
| WR-07 | warning | test/doc-put-merge-integrity.test.mjs (Red-LOW-02d member PUT vacuous — bob lacks edit right on pR) | deferred | Test-strength hardening only; both must-have truths are pinned red-first via aR drop + owner PUT and verified green. Raise as backlog test-strengthening item. |
| IN-01 | info | test/doc-put-merge-integrity.test.mjs (Red-LOW-02g single viewer order) | deferred | Order-independence verified analytically by plan-checker + reviewer; reversed-order fixture = optional hardening, backlog. |
