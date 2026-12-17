---
phase: 187-auth-surfaces
review: 187-REVIEW.md
status: changes_requested
recorded: 2026-12-16
total: 9
open: 0
fixed: 5
deferred: 3
skipped: 1
---

# Phase 187 — Code Review Disposition

Ledger: one row per finding from 187-REVIEW.md (verdict `changes_requested`: 0 critical, 4 major, 5 minor).
Reviewer used `MAJ-`/`MIN-` ids (non-standard prefix; severity taken from the review's severity column, majors ≡ warning tier, minors ≡ info tier).

> To triage a row by hand, change its Disposition cell to `fixed` / `skipped` / `deferred` and add the reason in Source.
> Suggested bulk path: `/gsd-code-review 187 --fix`

| Finding | Severity | Disposition | Source |
| --- | --- | --- | --- |
| MAJ-01 | major | fixed | b89dd1e1 (187-04, cell MAJ-01 in test/login-throttle.test.mjs) — unknown email locks like a known one via hashed-email stage-2 key |
| MAJ-02 | major | fixed | 9301393a (187-04, cell MAJ-02 in test/login-throttle.test.mjs) — non-extendable 5-min account cooldown |
| MAJ-03 | major | fixed | dbdd44e4 (187-04, cell MAJ-03 in test/login-throttle.test.mjs) — stage-1 IP budget 50/15min |
| MAJ-04 | major | fixed | fdae9072 (187-04, cell MAJ-04 in test/login-throttle.test.mjs) — success clears only the account key; IP budget failure-consumed |
| MIN-01 | minor | deferred | synchronous scrypt is bounded by the throttle budgets; async scrypt is a KDF refactor outside close scope |
| MIN-02 | minor | skipped | legacy hex rows are an internal stored shape verified by timing-safe compare with a length guard; shape validation not required |
| MIN-03 | minor | deferred | malformed boot-refusal log line is a formatting follow-up with no runtime effect |
| MIN-04 | minor | fixed | fdae9072 (187-04, resolved as side effect: success clears only the account key) |
| MIN-05 | minor | deferred | XFF leftmost trust is the parked deployment-sensitive lead in ROADMAP Backlog; needs owner deployment observation |
