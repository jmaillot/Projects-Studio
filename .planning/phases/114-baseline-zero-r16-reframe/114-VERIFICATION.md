---
phase: 114-baseline-zero-r16-reframe
verified: 2026-11-28T21:43:11Z
status: passed
verdict: VERIFIED
score: 4/4 success criteria verified
range: e8882d0e..2fec8bba (114); current HEAD 2609ae75 (115 landed on top) re-checked
notes:
  - "Census said 47 breaches; live checker listed 23 lines across the same 21 keys — checker-authoritative per plan; end state is 0 breaches either way. Reasonable."
  - "*/-in-glob block-comment SyntaxError caught and fixed pre-commit (Rule 1, same-task commit 2fec8bba). Correct handling."
  - "115 (lint-exit-0) landed after 114; full suite re-run at current HEAD confirms 2836/2805/0/31 — no regression of the 114 fixes."
---

# Phase 114: Baseline → Zero + R-16 Reframe — Verification Report

**Phase Goal:** Fully green suite; honest flake doc.
**Verified:** 2026-11-28T21:43:11Z
**Verdict:** VERIFIED

## Per-Criterion Evidence

| # | Criterion | Status | Evidence |
|---|-----------|--------|----------|
| SC-1 | D-06 time-bomb truly fixed (BASE-01, R-18) | ✓ VERIFIED | `test/webhook-routes.test.mjs:13` — `const NOW = Date.now() - 86400000` with 2-line window-relative intent comment; ALL 8 NOW call sites (:26, :123 window-critical dead delivery, :156, :211/:224/:235/:243/:244) derive from the single const. Isolated run: **12 pass / 0 fail** (915ms). `git diff e8882d0e..2fec8bba -- src/` = **0 bytes** — server.js:4569 window logic untouched. |
| SC-2 | french-typography green, meaning unchanged (BASE-02) | ✓ VERIFIED | Isolated: **9 pass / 0 fail**; `npm run i18n:scan` → 0 literals / 0 pending / 0 placeholder-mismatch / 0 dead. fr.json diff = exactly **21 key pairs / 42 lines**, all mechanical: `'`→`’`, space→NBSP before `:`/`?`, NBSP-padded `« »`. Spot-read 5 diffs vs en.json semantics (purgeConfirmBody, restoreTargetMissing, s3ClockSkew, targetPickHint, snapshotTip) — meaning unchanged; placeholders `{name}` `{ws}` `{cron}` `{n}` `{done}/{total}` intact in diff. ×5 parity held (locale/catalogue suites green inside full run). |
| SC-3 | R-16 reframe honest (HK-05, R-21) | ✓ VERIFIED | Three headers cross-reference: governance.test.mjs new R-16 block names backup-routes + locale-registry-fixture + ":242" (the actual `GET /api/auth/operator/workspaces/:id/members` test sits at :253 — "~:242" is accurate, test block starts :242-region); backup-routes header names all three and explicitly says webhook-routes 404 "was the D-06 time-bomb, NOT contention"; locale-registry-fixture header adds the governance:242 cross-ref. webhook-routes is NOT named as contention anywhere. PROJECT.md: 4 bracketed `[v3.10: ...]` annotations, each riding beside the original untouched sentence (annotate-not-rewrite confirmed in diff). |
| SC-4 | End-state: 2836 tests / 0 failures; zero src diff; pins intact | ✓ VERIFIED | Ran full suite myself at current HEAD (115 landed): **2836 tests / 2805 pass / 0 fail / 31 skipped** (4m43). 114-range src/server.js diff = 0 bytes; range touches only the 6 declared files. Pins vs grep reality: data-a=**635**, data-v=**94**, data-r=**64** (grep counts match); verbs=**86** asserted at activity-verbs.test.mjs:171 — passed in suite. No same-commit pin annotation needed. |

## Deviation Review

1. **`*/` in glob inside block comment (Rule 1):** the first header draft used `.planning/phases/111-*/111-VERIFICATION.md`; the `*/` terminated the block comment → SyntaxError caught by the isolated run and fixed pre-commit (dropped the glob, cited the file directly), committed within the same task commit. Handled correctly — Rule 1 bug, caught by the plan's own verify step.
2. **23 vs 47 breach count:** research census said 47; the live D-05 checker output listed 23 lines across the same 21 keys (checker aggregates multi-rule keys at key level). Treating the checker output as the authoritative worklist was the plan-specified behavior; all listed breaches were fixed and the end state is 0 breaches / 9-0 typography test / clean i18n:scan. Reasonable — the discrepancy is a counting-method difference, not a coverage gap.

## Notes

- 115 (lint-exit-0: aa65f634, 6b8b7532, 2609ae75) landed on top of 114; may touch the same test files. Full suite re-run at current HEAD is green, so no 114 regression. No pin drift (635/94/64/86 all match current greps).
- No server/src diff in the 114 range confirmed byte-level (`git diff e8882d0e..2fec8bba -- src/` empty).

---

_Verified: 2026-11-28T21:43:11Z_
_Verifier: the agent (gsd-verifier)_
