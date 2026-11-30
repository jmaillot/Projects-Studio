# 122 Review Disposition

**Review:** [122-REVIEW.md](./122-REVIEW.md) — status `issues_found` (0 critical / 2 warning / 3 info)
**Recorded:** 2026-11-29 (execute-phase code_review_gate)

> Ledger only — one row per finding, default `open`. `fixed`/`skipped` reconciled from REVIEW-FIX.md when present.

| ID | Severity | File | Disposition | Reason |
|----|----------|------|-------------|--------|
| WR-01 | warning | scripts/gen-timezones.mjs:17-21,68,97 | open | Generator can't bootstrap a missing artifact (raw ENOENT); HEADER constant computed then sliced off (dead code, future header edits silently frozen). Real robustness gap, non-blocking; the marker-splice works as shipped and is idempotent. Candidate for a later scripts/ hardening pass. |
| WR-02 | warning | scripts/i18n-scan.mjs:1030-1041 | open | Concatenation rule matches file-wide, not frame-scoped; template/paren concat forms unrecognized. Accepted scope per D-122-1 (targeted rule, smallest diff) — but the unpinned boundary is now recorded here. Next reflow shape may need another rule. |
| IN-01 | info | e2e/await-access.spec.mjs:59 | open | `test.expect` vs bare `expect` inconsistency in the new test body. Cosmetic; the spec runs green. |
| IN-02 | info | .prettierignore:7,9 | open | "64 lines"/"838 list lines" conflate measured diff delta with line count (matches measure-deltas.txt; prose overstates). Cosmetic comment precision. |
| IN-03 | info | scripts/i18n-scan.mjs:975-978,1002-1006,1024-1029 | open | Same rationale comment duplicated three times — drift risk. Cosmetic. |

**Summary:** 0 open blockers. 2 warnings intentionally carried (both documented trade-offs of the user-selected targeted/one-time-change routes D-122-1 and marker-splice). Phase may proceed; findings surface in `/gsd-progress` and any future `/gsd-code-review 122 --fix`.
