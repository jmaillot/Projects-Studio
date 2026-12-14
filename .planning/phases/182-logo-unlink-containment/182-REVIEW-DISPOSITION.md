---
phase: 182-logo-unlink-containment
updated: 2026-12-15
source: 182-REVIEW.md (deep review, 0 critical / 2 warnings / 2 info)
---

## Dispositions

| Finding | Severity | Disposition | Reason | Source |
|---------|----------|-------------|--------|--------|
| WR-01 | warning | fixed | Refused unlinks now log a `logWarn` line (operator visibility for hostile legacy blobs) with responses byte-identical (SC2 preserved) | REVIEW.md |
| WR-02 | warning | skipped | Symlink-following on the GET read path — unlink sites safe (fs.unlink removes the link, not target); read path requires local FS write access to plant a symlink inside logos/; deferred with explicit doc note in DEPLOY §8 | REVIEW.md |
| IN-01 | info | skipped | Backup restore as second origin for hostile stored logo.file — doc gap only; the pin preserves whatever the (now-contained) restore flow stored | REVIEW.md |
| IN-02 | info | skipped | Pre-tx capture / post-tx unlink orphan window — minor race, optional; noted for backlog | REVIEW.md |
