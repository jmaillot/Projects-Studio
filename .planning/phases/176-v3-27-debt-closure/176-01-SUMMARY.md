---
phase: 176-v3-27-debt-closure
plan: 01
subsystem: tooling/test-pins
tags: [eslint, pin-suite, wr-03, wr-04, debt-01, d-06, d-07, d-08]
requires:
  - eslint.config.js fixture exemption (Phase 173) with its rationale comment
  - test/fixtures/pass-token-gate-wrapped.mjs + pass-token-gate-weakened.mjs
provides:
  - test/eslint-config.test.mjs — 4-case pin suite executing the exemption and its three claims
  - truthful eslint.config.js exemption comment naming its enforcing suite
affects:
  - Phase 178 gate re-freeze (repo-wide lint leg runs on this finished tree)
  - any future edit to eslint.config.js ignores (red pin by design)
tech-stack:
  added: []
  patterns: [standalone node:test pin suite (oidc-gates shape), structural config import, whitespace-normalized comment-substring pins]
key-files:
  created:
    - test/eslint-config.test.mjs
  modified:
    - eslint.config.js
key-decisions:
  - "Comment pointer kept scoped to the three fixture claims (membership, unparseability, per-file prettier status) so it cannot over-claim build-output or history sentences as asserted (D-06/D-07)"
  - "Build-output ignores entries never asserted; they appear exactly once in the suite, in case 1's exclusion set, so an occurrence count stays falsifiable (D-06)"
  - "Structural pin: case 1 reads cfg[0].ignores from the imported default export, never a regex over the config file"
requirements-completed: [DEBT-01]
duration: ~4 min
completed: 2026-12-12
status: complete
actuals:
  tokens: ~3200   # chars/4 over the realized diff (118+ / 9- across 2 files)
  tasks: 3
  commits: 3
plan_head_before: af440b15
plan_head_after: 5c898cae
---

# Phase 176 Plan 01: Pin the eslint fixture exemption + true rationale comment Summary

**One-liner:** A 4-case standalone pin suite (node: builtins, zero deps) executes the Phase 173 eslint fixture exemption — exact membership, vm-level unparseability, per-file prettier-ignore status — and the exemption comment was rewritten so every sentence is true, with its three fixture claims asserted as normalized substrings (WR-03/WR-04, DEBT-01, D-05..D-08).

## What Shipped

- **Task 1 — membership pin (WR-03):** `test/eslint-config.test.mjs` case 1 dynamically imports the config, reads `cfg[0].ignores` structurally, asserts both fixture paths present, and proves exclusivity: the non-build-output exemption set equals exactly the two fixtures (sorted deepEqual, order not pinned). Build-output entries are never asserted (D-06) — they appear in the suite exactly once, in the `BUILD_OUTPUT` exclusion set.
- **Task 2 — truthful comment (D-08):** rewrote only the leading block comment of the first config object. The WR-04 falsehood ("prettier never formats them") is gone; each fixture's actual prettier status is stated; the pointer is scoped to the three fixture claims executed by the suite; the Phase 175 D-14 halt note is kept. The `ignores:` array line is byte-identical.
- **Task 3 — remaining claim cases (D-07):** case 2 proves each fixture unparseable (`vm.Script` throws `Illegal return statement`; no Function-constructor loophole), case 3 pins per-file prettier status (directive immediately above the wrapped guard; none in the weakened fixture), case 4 asserts the four normalized comment sentences, the scoped pointer, both fixture paths + the suite path, and rejects the removed WR-04 falsehood by its distinguishing words.

## Coverage

- **Deliverable:** `test/eslint-config.test.mjs` — 4 named cases, exactly as the plan's artifact table
  - verification:
    - kind: test-run — ref: `node --test test/eslint-config.test.mjs` → `ℹ tests 4 / pass 4 / fail 0`, 4 × `✔` — status: pass
    - kind: lint — ref: `npx eslint eslint.config.js test/eslint-config.test.mjs` → exit 0 — status: pass
    - kind: format — ref: `npx prettier --check eslint.config.js test/eslint-config.test.mjs` → exit 0 — status: pass
    - kind: byte-scope — ref: `grep -c 'dist/'` and `grep -c 'playwright-report/'` each read 1 (the BUILD_OUTPUT line only); `grep -c 'new Function('` reads 0 — status: pass
  - human_judgment: false
- **Deliverable:** `eslint.config.js` — truthful exemption comment, ignores array untouched
  - verification:
    - kind: verify-chain — ref: plan Task 2 `<automated>` chain (eslint + prettier + absence of `never formats` / `every claim in this comment` + presence of suite path and bare `prettier-ignore` + no diff line touching `ignores:`) → ALL-PASS — status: pass
    - kind: comment-pin — ref: case 4 asserts all four normalized sentences, both fixture paths, suite path, and the negative on the removed falsehood — status: pass
  - human_judgment: false

## Task Commits

| Task | Commit | Description |
|------|--------|-------------|
| 1 | 360aeb36 | feat(176-01): pin eslint fixture exemption membership with dedicated suite (WR-03) |
| 2 | c492ea71 | fix(176-01): make the eslint exemption comment true sentence-by-sentence (D-08) |
| 3 | 5c898cae | feat(176-01): pin unparseability, per-file prettier status and comment claims (D-07) |

## Files Created / Modified

- Created: `test/eslint-config.test.mjs` (104 lines, 4 cases)
- Modified: `eslint.config.js` (leading block comment only, +14/−9; `ignores:` line untouched)

## Deviations from Plan

**1. [Rule 3 - Blocking] Deferred the `read`/`REPO` harness and the `fs`/`path`/`url` imports from Task 1 to Task 3**
- **Found during:** Task 1 verification
- **Issue:** The plan's Task 1 harness defines `read`/`REPO`, but they are first consumed by Task 3's cases; at Task 1 scope they trip the config's `no-unused-vars` (the `test/**/*.mjs` block only whitelists `_`-prefixed args), so `npx eslint` exits non-zero — a hard verify blocker.
- **Fix:** Task 1 ships with only the imports it uses (`node:assert/strict`, `node:test`); `fs`/`path`/`url`/`vm`, `REPO` and `read` land with Task 3. Final file state is exactly as planned (all five `node:` imports present, no helper module, no dependency).
- **Files modified:** `test/eslint-config.test.mjs`
- **Commit:** 360aeb36 (Task 1 without harness) / 5c898cae (Task 3 adds it)

No other deviations — plan executed as written otherwise.

## Issues Encountered

- None beyond the deviation above. All verify commands passed on first run after the fix; no auth gates; no package installs (T-176-SC held: supply-chain surface unchanged).

## Next Phase Readiness

- The WR-03 premise and WR-04 ground truth are now executable facts; DEBT-01's eslint half is closed by named artifacts (the flagged spec-less-probe assumption in the plan stands — DEBT-01 remains `unclassified` in the edge-coverage probe by design, covered by named artifacts, not a silent backstop).
- Wave-1 siblings (176-03 routeWindow slicer cases, 176-04 timer e2e) are unaffected; the repo-wide lint leg is reserved for the Phase 178 gate re-freeze per the plan's file-scoped-lint decision.
- Any future widening/narrowing of the `ignores` exemption or drift of the rationale comment now reds a named case in `npm test`.

## Self-Check: PASSED

Re-ran every task's acceptance criteria and the plan-level verification after the final commit:

- `node --test test/eslint-config.test.mjs` → `ℹ tests 4 / pass 4 / fail 0` ✔ (accepts 4 exact case names, reads `cfg[0].ignores`, `new Function(` count 0, `node:vm` imported)
- `npx eslint eslint.config.js test/eslint-config.test.mjs` → exit 0 ✔
- `npx prettier --check eslint.config.js test/eslint-config.test.mjs` → exit 0 ✔
- `grep -c 'dist/'` / `grep -c 'playwright-report/'` on the suite → 1 / 1 (BUILD_OUTPUT line only) ✔
- `git ls-files -- test/eslint-config.test.mjs eslint.config.js` → both tracked ✔
- All three task commits exist on `main`: 360aeb36, c492ea71, 5c898cae ✔
- Scope: no byte outside the two listed files moved by this plan (`git diff --numstat af440b15..HEAD` shows only the two files) ✔
