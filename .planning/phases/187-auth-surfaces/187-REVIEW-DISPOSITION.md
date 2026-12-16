---
phase: 187-auth-surfaces
review: 187-REVIEW.md
status: changes_requested
recorded: 2026-12-16
total: 9
open: 9
fixed: 0
skipped: 0
---

# Phase 187 — Code Review Disposition

Ledger: one row per finding from 187-REVIEW.md (verdict `changes_requested`: 0 critical, 4 major, 5 minor).
Reviewer used `MAJ-`/`MIN-` ids (non-standard prefix; severity taken from the review's severity column, majors ≡ warning tier, minors ≡ info tier).

> To triage a row by hand, change its Disposition cell to `fixed` / `skipped` / `deferred` and add the reason in Source.
> Suggested bulk path: `/gsd-code-review 187 --fix`

| Finding | Severity | Disposition | Source |
| --- | --- | --- | --- |
| MAJ-01 | major | open | Stage-2 account budget is an email-existence oracle (429 vs 401 from a fresh IP) — server.js:8712-8719 |
| MAJ-02 | major | open | Unauthenticated global account-lockout DoS via pre-verification account key — server.js:8718 |
| MAJ-03 | major | open | Shared-IP stage-1 budget locks out NAT/office egress — server.js:8703 |
| MAJ-04 | major | open | Success clears the shared IP budget → MED-05 scrypt cap bypassable — server.js:8738-8739, 9747 |
| MIN-01 | minor | open | Synchronous per-row scrypt amplifies event-loop/tx blocking — totp.js, server.js rotation/burn sites |
| MIN-02 | minor | open | Legacy hex digest validation is implicit (shape not validated) — totp.js:141-144 |
| MIN-03 | minor | open | Malformed boot-refusal log line (unbalanced parenthesis, email dropped) — server.js:6195 |
| MIN-04 | minor | open | Wrong IP key cleared on completed 2FA login when IP changes between steps — server.js:9747 |
| MIN-05 | minor | open | XFF leftmost trust + rotated-XFF test over-claims (account-budget only) — server.js:7429, 8703 |
