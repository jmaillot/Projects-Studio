---
phase: 159-disposition-ledger-integrated-qualification
reviewed: 2026-12-07T09:30:00Z
depth: standard
files_reviewed: 9
files_reviewed_list:
  - server.js
  - .planning/phases/155-port-ownership-chase-groups-config-api-eaddrinuse/diagnostics/capture.mjs
  - .planning/phases/155-port-ownership-chase-groups-config-api-eaddrinuse/diagnostics/driver.mjs
  - .planning/phases/156-restore-lock-outbox-chase-two-independent-proofs/diagnostics/capture-lock.mjs
  - .planning/phases/156-restore-lock-outbox-chase-two-independent-proofs/diagnostics/capture-outbox.mjs
  - .planning/phases/156-restore-lock-outbox-chase-two-independent-proofs/diagnostics/driver.mjs
  - .planning/phases/156-restore-lock-outbox-chase-two-independent-proofs/diagnostics/reader-preload.mjs
  - .planning/phases/157-upload-413-chase-isolation-verdict/diagnostics/driver.mjs
  - .planning/phases/158-d-89-wal-dispositions/diagnostics/driver.mjs
findings:
  critical: 0
  warning: 0
  info: 2
  total: 2
status: clean
---

# Phase 159: Code Review Report (hygiene repair, commits 370b2e09 + 7a6eb2a4)

**Reviewed:** 2026-12-07T09:30:00Z
**Depth:** standard (per-file analysis with full diff review against base 67670df1)
**Files Reviewed:** 9
**Status:** clean

## Summary

This review covers the gap-closure plan 159-03 hygiene repair — a SOURCE-ONLY eslint fix slice (commits `370b2e09` and `7a6eb2a4`, diffed against `67670df1`). The claimed contract: eslint 625→0 errors with config untouched; the `server.js` delta must be exactly a dead-initializer removal plus two Prettier hunks, preserving CAS restore, in-transaction claims, fallback, and post-commit kick.

**Verification result: the contract holds.** Every hunk in the 9-file diff was traced for behavior preservation:

- **`server.js` (`settleRestoreRunTerminal`)** — `let claimsEligible = false` → `let claimsEligible`: behaviorally equivalent. All paths reaching the `if (claimsEligible)` post-commit kick assign the variable first (assignment inside `try` from `db.tx`, or `claimsEligible = false` in `catch`). `undefined` and `false` are both falsy, so even the degenerate path (tx callback returning `undefined`) is identical to the old default. CAS restore, in-transaction claim enqueue via `handleRestoreRunOutcome`, best-effort fallback `db.run(terminalSql, …)` on rollback, and the un-awaited post-commit `runEmailDeliveryPass().catch(…)` kick are byte-for-byte unchanged. The other server.js hunk is a pure Prettier array reformat of `terminalParams` (same 8 elements, same order) and an object-literal reformat of the `handleRestoreRunOutcome` call (same arguments).
- **`155/diagnostics/capture.mjs`** — removed unused `bootCounter` / `trackedChildren` (zero remaining references, confirmed by grep); `fs.rmSync` wrapper narrowed to `function (p)` but still forwards via `origRmSync.apply(this, arguments)`, so the `opts` argument is fully preserved — no behavior change to the overlay or its trace events.
- **`155/diagnostics/driver.mjs`** — added explicit `node:buffer`/`node:console`/`node:process`/`node:timers` imports (globals made explicit, eslint no-undef class fixes); removed unused `label` destructured default (other callers use `spawnAttempt`, a different function where `label` remains live and used at lines 197–209); the `c1Ok` chain kept identical short-circuit `&&` semantics — assertion evaluation order and skip-on-failure behavior are unchanged, only the (unused) const binding was dropped; `siblingPort` de-defaulted but assigned at line 792 before its only read at line 793.
- **`156/capture-lock.mjs` / `capture-outbox.mjs` / `reader-preload.mjs`** — unused local `failed` and unused `parseDedupShape` import removed (no remaining references); `process` import added. No logic touched.
- **`156/diagnostics/driver.mjs`** — de-defaulted `names`, `sample`, `detail` are all assigned in every path before use (`names`/`sample` in try+catch; `detail` unconditionally at line 2009 before its read); unused digests `liveTest`/`liveHelper` removed; `void SERVER_PATCH_TEMPLATE;` neutralizes the historical template without altering any runtime path. Added imports are globals made explicit. Comment added to the template block is documentation only.
- **`157/diagnostics/driver.mjs`** — removed unused `net` import, `PROTOCOL_MD`, `ISOLATED_CAP_TOTAL`, `startedWall`, `EV_DIR_REL` (no remaining references); added `URL` import is live (used at line 362); `coords.filter(([k, v]) …)` → `([, v])` is a pure unused-binding rename; `SLOT_MANIFEST` budget semantics unchanged.
- **`158/diagnostics/driver.mjs`** — removed unused `PROTOCOL_MD` and `GROUP_MAPPINGS_TEST` constants (references gone); `receipt` de-defaulted but assigned in both try success and catch paths before use; the `git worktree remove --force` result was previously captured in an unused variable — it is now still awaited with identical sequencing relative to the following `fs.rmSync`, so error-timing behavior is unchanged.

No security issues: no new input handling, no secrets, no shell interpolation changes; the removed variables and imports were all provably dead (verified by grep for remaining references). No behavioral changes disguised as formatting were found. All de-defaulted `let` declarations were individually traced to confirm assignment-before-use on every path.

## Findings

| ID | Severity | File:Line | Issue | Fix |
|----|----------|-----------|-------|-----|
| IN-01 | Info | `.planning/phases/156-restore-lock-outbox-chase-two-independent-proofs/diagnostics/driver.mjs:922` | `void SERVER_PATCH_TEMPLATE;` is an unusual suppress-pattern; the historical template is kept alive only to satisfy a lint/no-unused rule while being documented as a historical referent. Correct but non-obvious to future readers. | Consider moving the template into the `157-HISTORICAL.md`/comment record (it already has one) and deleting the dead array, or hoisting it behind an explicit `export const` marker so the intent is structural rather than a void statement. |
| IN-02 | Info | `server.js:4364` | `let claimsEligible;` (de-defaulted) is safe today because both `try` and `catch` assign it, but it is a latent footgun: any future refactor that adds an early `return`/`throw` path between declaration and the `if (claimsEligible)` check reintroduces an uninitialized-read class of bug with no lint protection for locals. | Acceptable as-is (eslint required the change). If desired, `let claimsEligible = false` could be retained via an eslint-disable-line for `no-useless-assign`-class rules, or the catch could be restructured so the variable is always the result of one expression. Not required for this phase. |

## Classification

- **Critical issues:** none
- **Warnings:** none
- **Info:** 2 (both non-blocking hygiene observations; no code change required for this phase's contract)

## Verification Evidence

```
$ git diff --stat 370b2e09~1..7a6eb2a4
9 files changed, 52 insertions(+), 28 deletions(-)   # matches the claimed minimal delta

$ git diff 370b2e09~1..7a6eb2a4 -- server.js          # exactly 2 hunks:
  1. terminalParams array Prettier reformat (identical 8 params, same order)
  2. claimsEligible dead-initializer removal + handleRestoreRunOutcome
     object-literal reformat (identical arguments)
```

Grep confirmation that every removed symbol (`bootCounter`, `trackedChildren`, `c1Ok`, `failed`, `parseDedupShape` usage, `net`, `PROTOCOL_MD` ×2, `ISOLATED_CAP_TOTAL`, `startedWall`, `EV_DIR_REL`, `GROUP_MAPPINGS_TEST`, `liveTest`, `liveHelper`) has zero remaining references in its file. Post-repair full test gate recorded in 159-03-SUMMARY (3384/3351/0/33) is consistent with the behavior-preservation analysis above.

---

_Reviewed: 2026-12-07T09:30:00Z_
_Reviewer: the agent (gsd-code-reviewer)_
_Depth: standard_
