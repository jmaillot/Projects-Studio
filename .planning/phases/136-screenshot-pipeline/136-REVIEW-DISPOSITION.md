# Phase 136: Code Review Disposition

| Finding | Severity | Disposition | Source |
|---------|----------|-------------|--------|
| CR-01 | critical | fixed | child env is now an allowlist with `DB_URL: ''`; a capture can no longer inherit a `postgres://` URL (`scripts/wiki-screenshots.mjs`) |
| WR-01 | warning | fixed | `plainAlt()` resolves keep() sentinels to tag-stripped text on the inline path; restore now loops until stable |
| WR-02 | warning | fixed | the losing race timer is cleared — verified by the run finishing in 10.4 s instead of lingering 5 s |
| WR-03 | warning | fixed | port probe binds (`net.createServer`) instead of a 300 ms HTTP ask; `waitForHealth` fails on a dead child |
| WR-04 | warning | fixed | the locality clip is the padded rect, so the box stroke itself is inside the crop |
| WR-05 | warning | fixed | the clamp test now forces both axes (`box(1437, 893, 2, 2)`); the `cy` clamp is exercised |
| WR-06 | warning | fixed | the asset fence gained a 60 KB content floor (committed captures are 224–430 KB) |
| WR-07 | warning | fixed | manifest `label` is now the legend's leading phrase and is enforced per item in `test/wiki-figures.test.mjs` |
| WR-08 | warning | fixed | `assertPng` moved to the import-free overlay module and tested; call sites pinned by a source-shape test |
| IN-01 | info | fixed | `IMG_NAME_RE` dropped its `i` flag — the regex and its kebab-case comment now agree |
| IN-02 | info | fixed | both paths route through the same plain-text alt helper |
| IN-03 | info | fixed | the new `figcaption` rule uses `var(--fs-sm, 12.5px)`, the token's real value |
| IN-04 | info | fixed | block and inline alt accept one level of nested brackets |
| IN-05 | info | skipped | no change required — the reviewer's own note; the explicit 12-slug literal in `test/wiki-screenshots.test.mjs` stays load-bearing and must never be "cleaned up" into a derived value |
