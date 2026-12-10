---
phase: 169
review: 169-REVIEW.md
findings:
  - id: WR-01
    severity: warning
    disposition: skipped
    title: "The /test route answers \"is this token valid?\" in the 200 response body — the timing-safe compare does not close the observable channel (claim in 169-01-PLAN.md:145 overstates the mitigation)"
  - id: WR-02
    severity: warning
    disposition: fixed
    title: "The new structural case counts comment lines — a one-line // comment naming the helper and the env var turns the suite red, and it is the *less* robust of the two neighbouring pins"
  - id: IN-01
    severity: info
    disposition: skipped
    title: "pass-token.mjs's own contract comment now under-counts its consumers (\"the five internal pass routes\")"
  - id: IN-02
    severity: info
    disposition: skipped
    title: "Case A's discriminator can pass vacuously, and its tolerance is hard-coded against a NOW that happens to be a day old"
  - id: IN-03
    severity: info
    disposition: skipped
    title: "The wrong-token and absent-header branches are a copy-paste pair"
  - id: IN-04
    severity: info
    disposition: skipped
    title: "No test exercises /test with WEBHOOK_TEST_TOKEN unset — the T-169-02 empty-vs-empty path is pinned structurally only"
  - id: IN-05
    severity: info
    disposition: skipped
    title: "server.js:9512-9513 carries no hint that the two-statement negation shape is load-bearing"
  - id: IN-06
    severity: info
    disposition: fixed
    title: "169-01-SUMMARY.md test-count table is off by one per file"
open: 0
total: 8
recorded: 2026-12-10
---

# Phase 169: Code Review Disposition

| Finding | Severity | Disposition | Source |
|---------|----------|-------------|--------|
| WR-01 | warning | skipped | record-only finding — the `/test` route's residual (token *validity* is observable through the delivery outcome) is already disclosed in 169-REVIEW.md WR-01; `passTokenOk` there is HARD-03 shape-parity, not confidentiality, and correcting the route comment would add a `server.js` byte for no behavior change |
| WR-02 | warning | fixed | fix commit e21f7700 (test(170-01): harden the HARD-01 structural pin against comment lines) — the comment-excluding, call-shape filter that mirrors the MJ-01 pin |
| IN-01 | info | skipped | one-line header drift in `pass-token.mjs` ("five internal pass routes"); the helper file is untouched by 170 and the comment costs a non-planning byte with zero behavior |
| IN-02 | info | skipped | the Case A tolerance coupling to a day-old `NOW` is documented in the case's own comment; tightening a green security pin in a closure phase adds gate risk with no defect behind it |
| IN-03 | info | skipped | the wrong-token / absent-header branches are a deliberate pair asserting the same discriminator; refactoring a green pin adds churn for no coverage gain |
| IN-04 | info | skipped | the coverage claim is corrected here (the unset-env path is pinned structurally by MJ-01 and at the helper unit level in `test/pass-token.test.mjs`); no new 170-authored case is added (RESEARCH assumption A4) |
| IN-05 | info | skipped | a comment-only hint about the load-bearing negation shape; the shape is already pinned by two suites whose failure messages name the cause |
| IN-06 | info | fixed | the two SUMMARY cells corrected by annotation in 169-01-SUMMARY.md (see the bracketed note beside the test-count table — measured `12 → 13` / `9 → 10`) |

Dispositions: `open` (recorded, not yet triaged), `fixed`, `skipped`, `deferred`.
