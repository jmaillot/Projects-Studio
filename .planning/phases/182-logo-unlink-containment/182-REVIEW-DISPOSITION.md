---
phase: 182-logo-unlink-containment
updated: 2026-12-15
source: 182-REVIEW.md (deep review, 0 critical / 2 warnings / 2 info)
---

## Dispositions

| Finding | Severity | Disposition | Reason | Source |
|---------|----------|-------------|--------|--------|
| WR-01 | warning | fixed | Refused unlinks now log a `logWarn` line (operator visibility for hostile legacy blobs) with responses byte-identical (SC2 preserved) | REVIEW.md |
| WR-02 | warning | fixed | Symlink-following on the GET read path — closed in phase 184 (plan 184-01, task 2, e6624dd8): new `containedReadableLogoPath` read variant (lstat symlink refusal + realpath containment inside realpath(LOGOS_DIR)) consumed by the GET route; identical 404 `logoNotFound`, sentinel survives; DEPLOY §8 note refreshed | REVIEW.md |
| IN-01 | info | skipped | Backup restore as second origin for hostile stored logo.file — doc gap only; the pin preserves whatever the (now-contained) restore flow stored | REVIEW.md |
| IN-02 | info | fixed | Pre-tx capture / post-tx unlink orphan window — closed in phase 184 (plan 184-01, task 4): both workspace-delete paths now read the committed row INSIDE the deletion tx and capture `data.logo` from the tx's returned final state before the purge | REVIEW.md |
