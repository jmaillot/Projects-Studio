---
phase: 176-v3-27-debt-closure
plan: 06
subsystem: testing
tags: [gap-closure, prettier, playwright, node-test, eslint-ignores, timing-safe, disposition-ledger]
requires:
  - 176-01 (eslint-config pin suite — case 1 under test here)
  - 176-03 (pass-token W-3/W-4 cases — W-4 under test here)
  - 176-04 (timer e2e spec — flow 3 under test here)
  - 176-05 (PREDICTION quadruple + SUITE-RECORD this plan must not disturb)
provides:
  - Gate-ready tree — `npx prettier --check .` exits 0 repo-wide (CR-01 closed, `formatCheck` leg green)
  - Discriminating resume pin — flow 3's same-task sentinel probe reds when `barVisibleHandler` is unregistered (WR-01 closed)
  - Property-based exemption pin — eslint-config case 1 asserts the no-source-tree/no-glob/no-JS-file property, header true (WR-02 closed)
  - Complete W-4 inventory — exact-two sha256 sites, guard-before-compare ordering, both-operand-order comparison negatives (WR-03/IN-01 closed)
  - Triaged disposition ledger — 176-REVIEW-DISPOSITION.md: 5 fixed with fixing commits, 7 skipped with reasons, 0 open
affects:
  - Phase 177 (records-only; consumes the gate-ready tree without moving a byte)
  - Phase 178 (gate re-freeze + release; CR-01 no longer blocks `npm run format:check`)
tech-stack:
  added: []
  patterns: [same-task-sentinel-probe, property-not-allowlist-pin, raw-string-negative-pair, mutation-verified-pin]
key-files:
  created:
    - .planning/phases/176-v3-27-debt-closure/176-06-SUMMARY.md
  modified:
    - e2e/time-timer-flows.spec.mjs
    - test/eslint-config.test.mjs
    - test/pass-token.test.mjs
    - .planning/phases/176-v3-27-debt-closure/176-REVIEW-DISPOSITION.md
key-decisions:
  - "Flow 3 keeps its exact case name (172-VERIFICATION.md cites it in covered_by); the discrimination lives in the assertion body, not a rename."
  - "Sentinel mutation goes through firstChild.nodeValue, never textContent — textContent would detach barTextNode and let the sentinel survive a present handler."
  - "eslint-config case 1 asserts the property (string, trailing slash, no glob, no JS extension, no source-tree prefix per non-fixture entry) instead of subtracting a hardcoded BUILD_OUTPUT allowlist; eslint.config.js byte-frozen (D-06/D-08)."
  - "W-4 negatives anchored on comparison operators (===|!==|==|!=) in both operand orders from one String.raw HEADER constant; bare = deliberately not matched (benign local reads must not red)."
  - "Ledger proofs carry the three fixing commit hashes resolved with git log -1 --format=%h -- <path> at edit time (T-176-13)."
patterns-established:
  - "Same-task sentinel probe: overwrite a live text node in one synchronous evaluate task, dispatch, read back — the only writer that can restore the value is the handler under test."
  - "Property-not-allowlist pin: walk every entry for the shape property so additions/renames of the tolerated class stay green and the dangerous class reds."
  - "Mutation-verified pin: every strengthened pin is exercised by removing the guarded code, running, expecting exactly one failure, then restoring with a git diff gate."
requirements-completed: [DEBT-01, DEBT-02, DEBT-03]
duration: 35min
completed: 2026-12-12
status: complete
---

# Phase 176 Plan 06 Summary: Gap Closure — Four Failed Truths, Zero Open Rows

**The shipped tree is gate-ready (`prettier --check .` exits 0), all four failed verification truths are closed with mutation-exercised pins, and the disposition ledger reads 0 open / 5 fixed / 7 skipped — executed counts and the predeclared quadruple untouched, zero product bytes moved.**

## Accomplishments

- **Gap 1 (CR-01):** `npx prettier --write e2e/time-timer-flows.spec.mjs` then repo-wide `npx prettier --check .` → exit 0, no `[warn]` line. The `formatCheck` gate leg (`scripts/qualify/gate.mjs`) is green; Phase 178 can re-freeze without moving a byte after Phase 177.
- **Gap 4 (WR-01):** flow 3 replaced with a same-task sentinel probe — `document.querySelector('.tb-elapsed').firstChild.nodeValue = 'RESUME-PROBE'` (letters-only, impossible for the minute-granular formatter), `document.hidden` recorded, `visibilitychange` dispatched, read-back in the SAME synchronous task; asserts `hidden === false`, same-node identity, non-sentinel, server-derived containment. Case name unchanged.
- **Gap 2 (WR-02):** eslint-config case 1's `BUILD_OUTPUT` subtraction + `deepEqual` replaced with a per-entry property walk (string, trailing slash, no `*`, no JS extension, no source-tree prefix; non-fixture set non-empty; no duplicates); header rewritten to the bounded guarantee; the absolute never-red sentence deleted.
- **Gap 3 (WR-03/IN-01):** W-4 case now asserts exactly two `createHash('sha256')` sites (one consuming the header, one the env token), guard-index-before-compare-index ordering (`guardAt < compareAt`), and both operand orders of comparison-operator negatives from one `String.raw` HEADER constant; the bare-`=` over-breadth removed.
- **Ledger:** all 12 findings terminal — CR-01, WR-01, WR-02, WR-03, IN-01 `fixed` each naming its fixing commit (`dd0194da`, `87f9585c`, `d5b9cbe4`); WR-04, WR-05, IN-02..IN-06 `skipped` with a per-row reason naming the real ground.

## Measured outcomes (the four facts Task 3's ledger proofs cite)

| Fact | Result |
|---|---|
| `npx prettier --check .` exit code | 0 (no `[warn]` line) |
| Post-format full spec run | `4 passed (9.2s)` / `0 failed` |
| Mutation run (listener registration removed) | exactly `1 failed` on the grep-filtered resume case; `git diff --exit-code -- src/components/timer-bar.js` clean after restore; mutation never committed |
| Restore cleanliness (`eslint.config.js`, `server.js`) | byte-identical after every mutation; `git diff --stat 75f5a9da HEAD -- server.js src export mcp.js package.json` empty |

## Additional demonstrations

- eslint-config: `coverage/` added to `ignores` → 4/4 green; `src/**` added → exactly `fail 1`; restore clean.
- pass-token: header-left `!==` mutation → exactly `fail 1`; header-right `===` mutation → exactly `fail 1`; restore clean.

## Counts discipline

No `test(` block added or removed: `node --test test/eslint-config.test.mjs` → `tests 4 / pass 4 / fail 0`; `node --test test/pass-token.test.mjs` → `tests 21 / pass 21 / fail 0`; e2e spec still runs 4 cases. `176-PREDICTION.md` and `176-SUITE-RECORD.md` untouched (`git diff` vs `803026a9` empty on both) — the 3654 / 3620 / 0 / 34 quadruple stays true with no reconciliation.

## Commits

| Commit | Content |
|---|---|
| `dd0194da` | test(176-06): make flow 3 witness the resume path via a same-task sentinel and format the spec (CR-01, WR-01) |
| `87f9585c` | test(176-06): assert the eslint exemption property instead of a hardcoded allowlist (WR-02) |
| `d5b9cbe4` | test(176-06): assert the full oidc-clock W-4 inventory (two sha256 sites, guard ordering, both operand orders) |
| `2742ac74` | docs(176-06): triage the phase-176 review ledger to zero open rows (5 fixed, 7 skipped with reasons) |

## Deviations from the plan

- **Execution mode:** dispatched inline in the main checkout (sequential, user-approved) instead of an isolated worktree executor — the opencode CLI's executor spawn failed repeatedly with `api key revoked` on every inferhub model. All plan gates (mutation save/restore + `git diff --exit-code`, atomic per-task commits, per-file verify blocks) were run exactly as written; nothing was committed out of scope.
- No other deviation: every task executed per its `<action>`, all `<verify>` automated blocks pass, all prohibitions hold (`eslint.config.js` byte-frozen, no `document.hidden` assignment, no ≥60 s wait, no fixture machinery, no product byte).
