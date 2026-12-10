---
phase: 164
review: 164-REVIEW.md
titles: json
findings:
  - id: MJ-01
    severity: critical
    disposition: open
    title: "The abandoned-client 499 branch never fires on a real client abort — aborts still log an unkeyed 500"
  - id: MJ-02
    severity: critical
    disposition: open
    title: "A write-stream error resolves the upload as successful with the full byte count (silent truncation)"
  - id: MJ-03
    severity: critical
    disposition: open
    title: "No settle when the request was already destroyed before the listeners attach — hung promise + surviving partial file"
  - id: MJ-04
    severity: critical
    disposition: open
    title: "The 164-05 abort cell does not exercise the branch it claims to cover (false green)"
  - id: MJ-05
    severity: critical
    disposition: open
    title: "The new `flk06-diagnosis` job cannot succeed on the current tree — the candidate seal pins the test file that 164-05 had to modify"
  - id: MJ-06
    severity: critical
    disposition: open
    title: "`if: always()` uploads the committed 164-03 evidence under this run's artifact name — evidence conflation"
  - id: MI-01
    severity: warning
    disposition: open
    title: "`settle()`'s success branch is dead code and would resolve a partial size"
  - id: MI-02
    severity: warning
    disposition: open
    title: "The `data` handler guards `overflow` but not `settled`"
  - id: MI-03
    severity: warning
    disposition: open
    title: "The abort cell claims \"below the cap\" but delivers exactly the cap"
  - id: MI-04
    severity: warning
    disposition: open
    title: "Several new cells skip the login-status assertion, failing later as a TypeError"
  - id: MI-05
    severity: warning
    disposition: open
    title: "`assert.notEqual(res.data.code, …)` dereferences a possibly-null payload"
  - id: MI-06
    severity: warning
    disposition: open
    title: "The loud unlink failure (D-03/SC1) has no product-level regression test"
open: 12
total: 12
recorded: 2026-12-08T00:00:00Z
---

# Phase 164: Code Review Disposition

| Finding | Severity | Disposition | Source |
|---------|----------|-------------|--------|
| MJ-01 | critical | open | - |
| MJ-02 | critical | open | - |
| MJ-03 | critical | open | - |
| MJ-04 | critical | open | - |
| MJ-05 | critical | open | - |
| MJ-06 | critical | open | - |
| MI-01 | warning | open | - |
| MI-02 | warning | open | - |
| MI-03 | warning | open | - |
| MI-04 | warning | open | - |
| MI-05 | warning | open | - |
| MI-06 | warning | open | - |

Dispositions: `open` (recorded, not yet triaged), `fixed`, `skipped`, `deferred`.
Set `deferred` by hand and put the reason in the Source cell; both are preserved.

Note: the reviewer used MJ-/MI- id prefixes (major/minor) instead of the CR/WR/IN headings this ledger's parser expects; the table above was written by hand to match. MJ-* map to critical-tier findings (6), MI-* to warnings (6) — matching the review's own frontmatter (`critical: 0, major: 6, minor: 6, total: 12`, status `issues_found`). The review is **advisory** per the code-review gate; 0 findings are critical-tier blockers under the reviewer's own classification.
