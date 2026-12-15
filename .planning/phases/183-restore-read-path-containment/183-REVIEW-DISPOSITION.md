---
phase: 183-restore-read-path-containment
updated: 2026-12-15
source: 183-REVIEW.md (deep review, 0 critical / 2 warnings / 3 info) + 183-REVIEW-FIX.md (fix cycle)
---

## Dispositions

| Finding | Severity | Disposition | Reason | Source |
|---------|----------|-------------|--------|--------|
| WR-01 | warning | fixed | `repairFromSnapshot` now validates every row through the repair-local validator BEFORE the flag filter (93960b7a) — flagged+hostile rows throw the keyed refusal, D-01 ordering restored; NCALL pin stays 4 via the alias | REVIEW-FIX.md |
| WR-02 | warning | fixed | DEPLOY §9 rewritten: extraction-completeness → `restoreArchiveIncomplete`, verify-stage traversal → `restoreEntryRejected`, shape mismatches → `restoreBlobEntryRejected`/`restoreBlobFlagMismatch` (5884d48a); docs grep confirmed DEPLOY.md is the sole referencing file | REVIEW-FIX.md |
| IN-01 | info | skipped | NCALL static count pin is gameable by future consumers via the alias — accepted convention per the plan (matches 180's pin discipline); hardening suggestion noted for a future phase | REVIEW.md |
| IN-02 | info | skipped | DR `blobFor` raw-join exemption — reviewer traced the full exploit chain; unreachable from archive input (dies at extraction completeness, mechanism corrected vs 180-review's stated reason); scope guard D-10 honored | REVIEW.md |
| IN-03 | info | skipped | 180-review's stated dismissal reason for the DR exemption was imprecise; corrected in the 183 review record — documentation only, no code impact | REVIEW.md |
