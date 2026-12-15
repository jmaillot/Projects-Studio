---
phase: 181-mcp-gate-alignment
updated: 2026-12-14
source: 181-REVIEW.md (deep review) + 181-REVIEW-FIX.md (fix cycle)
---

## Dispositions

| Finding | Severity | Disposition | Reason | Source |
|---------|----------|-------------|--------|--------|
| CR-01 | critical | fixed | `create_task_from_template` gated through `requireProjectPerm(... 'Can edit')` before instantiation (5d2cdf77); refusal + positive cells added | REVIEW-FIX.md |
| WR-01 | warning | fixed | `delete_comment` reordered visibility → tier → ownership; existence oracle closed (f8d2b8e7) | REVIEW-FIX.md |
| WR-02 | warning | fixed | `update_project` mixed-field now pins manager-owned fields per REST semantics (server.js:2350-2361) instead of wholesale refusal (ec844bc9) | REVIEW-FIX.md |
| WR-03 | warning | fixed | Unresolvable stored parent → honest keyed `projectParentUnresolvable` refusal, admin bypass first (66a73a3d) | REVIEW-FIX.md |
| IN-01 | info | fixed | Batch tier loop re-evaluated one project ≤20× — closed in phase 184 (plan 184-01, task 3, 26c7f33f): `create_tasks` evaluates the tier once per distinct project per request; refusal semantics unchanged (Red-C4 green) | REVIEW.md |
| IN-02 | info | fixed | Snapshot-vs-in-tx tier-check TOCTOU window — closed in phase 184 (plan 184-01, task 3, 26c7f33f): new `requireProjectPermInDoc` re-runs the SAME `requireProjectPerm` against the tx-fresh doc inside `writeDoc`'s edit callback at all 10 pre-tx content-write sites (already-in-tx sites verified untouched) | REVIEW.md |
| IN-03 | info | skipped | `projectPermDenied` parity textual not structural; batch semantics diverge from REST per-item refusals — cosmetic parity gap | REVIEW.md |
| IN-04 | info | skipped | Test order-fragility (cross-test stored state) — test-quality note, no boundary impact | REVIEW.md |
