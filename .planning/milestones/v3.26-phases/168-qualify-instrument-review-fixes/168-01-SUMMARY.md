---
phase: 168-qualify-instrument-review-fixes
plan: 01
subsystem: testing
tags: [proof-gate, cli-flags, regression-suite, node-test, qualify-instruments, honest-refusal]

# Dependency graph
requires:
  - phase: 167-integrated-qualification-ledger-closure
    provides: the proof-gate instrument, the D-07 negative-fixture suite, and the REVIEW.md IN-02..07 findings this phase fixes
provides:
  - proof-gate.mjs with no --require-no-retries surface (usage header, BOOL_FLAGS, lane bars, aggregate LANE_BARS presets) — D-01 resolved
  - a green, loadable D-07 host file (E-01 archive-path re-point) — the harness every later REVIEW case runs in
  - a named REVIEW-01 regression case pinning the flag rejection AND the surviving structural retry-marker refusal
  - recorded 62-case phase baseline for the remaining plans
affects: [168-02, 168-03, 168-04, 169, 170 — every plan appending REVIEW cases to test/qualify-gate-tools.test.mjs and every consumer of the proof-gate CLI surface]

# Actuals (#2632) — pairs with the plan's `estimate` to calibrate future estimates.
# Same estimateTokens scale (chars/4 over the realized diff), never a harness token count.
actuals:
  tokens: 3757        # chars/4 over the realized diff (15030 chars across the two files)
  tasks: 3
  commits: 2          # MEASURED: git rev-list --count 2179643055..HEAD

# Tech tracking
tech-stack:
  added: []
  patterns:
    - dead-knob removal end-to-end: usage text, parser allowlist, bar map and aggregate presets change in ONE pass so documented and enforced surfaces cannot drift
    - named regression cases (REVIEW-0x: …) appended per fix at the end of the D-07 file — fix→case mapping auditable from TAP output alone
    - archive-path discipline: pre-v3.25 phase paths resolve under .planning/milestones/v3.24-phases/

key-files:
  created: []
  modified:
    - scripts/qualify/proof-gate.mjs
    - test/qualify-gate-tools.test.mjs

key-decisions:
  - "D-01 honored strictly: zero `require-no-retries`/`noRetries` tokens in proof-gate.mjs — a planned header provenance note was dropped because the plan's own verify demands grep count 0; the REVIEW-01 case is the audit trail"
  - "Stale `noRetries` bar keys removed from the test-file bar mirrors (FLK04_BARS, retry-marker gateLane call) — no reference to the removed knob survives anywhere; semantics verified neutral"
  - "gateLane's RETRY_MARKERS loop left byte-identical — the retry-marker refusal is structural, never flag-gated (prohibition upheld)"

patterns-established:
  - "REVIEW-0x named cases: one section per fix at the end of test/qualify-gate-tools.test.mjs, test name carries the fix ID verbatim"
  - "Post-removal contract pinning: unknown-argument rejection (exit 2) + --help omission + surviving refusal (exit 1) asserted in one case through the real CLI"

requirements-completed: [REVIEW-01]

coverage:
  - id: D1
    description: "proof-gate.mjs carries no --require-no-retries surface: header contract, usageText(), BOOL_FLAGS, lane-mode bars map and all three aggregate LANE_BARS presets are free of the flag and the noRetries key (D-01)"
    requirement: REVIEW-01
    verification:
      - kind: other
        ref: "command: grep -c 'require-no-retries' scripts/qualify/proof-gate.mjs → 0"
        status: pass
      - kind: other
        ref: "command: grep -c 'noRetries' scripts/qualify/proof-gate.mjs → 0"
        status: pass
      - kind: unit
        ref: "test/qualify-gate-tools.test.mjs#REVIEW-01: --require-no-retries is rejected and the retry-marker refusal still fires"
        status: pass
    human_judgment: false
  - id: D2
    description: "The retry-marker structural refusal fires with no flag at all: the retry-marker fixture exits 1 with PROOF_GATE_REFUSED and the `replaced marker present` reason, and gateLane's RETRY_MARKERS loop is byte-identical to its pre-change form"
    requirement: REVIEW-01
    verification:
      - kind: other
        ref: "command: node scripts/qualify/proof-gate.mjs --lane flk-04 --file test/fixtures/qualify/retry-marker.jsonl → exit 1, PROOF_GATE_REFUSED, 'replaced marker present'"
        status: pass
      - kind: unit
        ref: "test/qualify-gate-tools.test.mjs#CLI: each negative fixture is refused for its own reason (exit 1) — retry-marker row now flag-free"
        status: pass
    human_judgment: false
  - id: D3
    description: "E-01: test/qualify-gate-tools.test.mjs loads again — all archived-phase references re-pointed to .planning/milestones/v3.24-phases/, restoring the full pre-existing 61-case suite on unchanged assertions"
    requirement: REVIEW-01
    verification:
      - kind: unit
        ref: "command: node --test test/qualify-gate-tools.test.mjs → 61 tests / 61 pass / 0 fail (measured after Task 1, commit 44423e62)"
        status: pass
      - kind: other
        ref: "command: grep -c 'milestones/v3.24-phases' test/qualify-gate-tools.test.mjs → 15 (≥10 required)"
        status: pass
    human_judgment: false
  - id: D4
    description: "A REVIEW-01-named regression case pins the post-removal contract through the real CLI: the token is an unknown argument (exit 2), --help omits it, and the same fixture without the flag is still refused (exit 1)"
    requirement: REVIEW-01
    verification:
      - kind: other
        ref: "command: node --test --test-reporter=tap test/qualify-gate-tools.test.mjs → 'ok 62 - REVIEW-01: --require-no-retries is rejected and the retry-marker refusal still fires'"
        status: pass
      - kind: other
        ref: "command: node scripts/qualify/proof-gate.mjs --lane flk-04 --require-no-retries --file test/fixtures/qualify/retry-marker.jsonl → exit 2, stderr 'unknown argument \"--require-no-retries\"'"
        status: pass
    human_judgment: false
  - id: D5
    description: "Honest sweep and recorded phase baseline: no require-no-retries token in scripts/, no noRetries in proof-gate.mjs, remaining LANE_BARS keys intact, whole D-07 file green at 62/62/0 — the baseline later plans measure against"
    requirement: REVIEW-01
    verification:
      - kind: other
        ref: "command: grep -rn 'require-no-retries' scripts/ → empty"
        status: pass
      - kind: unit
        ref: "command: node --test test/qualify-gate-tools.test.mjs → 62 tests / 62 pass / 0 fail / 0 skipped (phase baseline, post Task 3)"
        status: pass
    human_judgment: false

# Metrics
duration: 5min
completed: 2026-12-10
status: complete
---

# Phase 168 Plan 01: REVIEW-01 Dead-Knob Removal + D-07 Harness Restore Summary

**`--require-no-retries` deleted end-to-end from proof-gate.mjs (usage, parser, bar maps, aggregate presets) with the structural retry-marker refusal proven intact, and the D-07 suite restored to a loadable green 62-case harness with a named REVIEW-01 regression case.**

## Performance

- **Duration:** 5 min
- **Started:** 2026-12-10T08:21:52Z
- **Completed:** 2026-12-10T08:26:39Z
- **Tasks:** 3 (Task 3 verification-only — zero residuals found, no commit)
- **Files modified:** 2

## Accomplishments

- **D-01 resolved:** the dead `--require-no-retries` knob no longer exists in `scripts/qualify/proof-gate.mjs` — removed from the module-header lane-mode contract block, `usageText()`, `parseArgs`'s `BOOL_FLAGS`, the lane-mode `bars` object, and all three aggregate `LANE_BARS` presets (`wal-02`, `flk-04`, `flk-06`). Zero `require-no-retries` and zero `noRetries` tokens remain (grep-verified).
- **E-01 enabling work:** every archived-phase reference in `test/qualify-gate-tools.test.mjs` re-pointed from `.planning/phases/…` to `.planning/milestones/v3.24-phases/…` (D89 manifest constant, `retireArgs` `--source` + `r.source` assertion, `realAllowance`, CR-01 `upstreamTargets` + digest reads + refused `--out` calls, `artifactProblems` 167 path). The file registers all its cases again — same assertions, no weakening.
- **REVIEW-01 pinned:** a named case at the end of the D-07 file asserts through the real CLI that (1) the token is rejected as `unknown argument "--require-no-retries"` with exit 2, (2) `--help` no longer contains it, and (3) the same `retry-marker.jsonl` fixture with no flag still exits 1 with `replaced marker present`.
- **Structural refusal preserved:** `gateLane`'s `RETRY_MARKERS` loop is byte-identical to its pre-change form (T-168-01 mitigation held).
- **Phase baseline recorded:** 62 tests / 62 pass / 0 fail / 0 skipped — the honest count every later plan in this phase measures against.

## Task Commits

Each task was committed atomically:

1. **Task 1: End-to-end tracer — the D-07 file loads, runs, and reports an honest count** - `44423e62` (test) — tracer verified end-to-end (61/61/0) before expansion
2. **Task 2: Remove `--require-no-retries` everywhere it exists (D-01) and pin the new contract** - `5fc08f33` (fix)
3. **Task 3: Honest sweep — no dead knob left behind, whole file still green** — verification-only; the sweep found zero residuals, so no commit exists for it (nothing to commit)

**Plan metadata:** committed with the SUMMARY (see below).

## Files Created/Modified

- `scripts/qualify/proof-gate.mjs` — flag removed from header contract block, `usageText()`, `BOOL_FLAGS`, lane-mode `bars`, and the three `LANE_BARS` presets; remaining flags keep their pinned order and alignment; `gateLane` untouched
- `test/qualify-gate-tools.test.mjs` — archived-phase paths re-pointed (15 references), header comment documents the REVIEW-01..06 sections and the archive location, retry-marker CLI row de-flagged, `--help` pinned list updated, stale `noRetries` bar keys dropped, REVIEW-01 section appended

## Decisions Made

- **Zero-token contract wins over an in-file provenance note:** a header note naming the removed flag was drafted, then removed because the plan's verify demands `grep -c 'require-no-retries' scripts/qualify/proof-gate.mjs` = 0. The REVIEW-01 test case (name + comment + assertions) is the audit trail instead.
- **Test-file bar mirrors cleaned too:** `FLK04_BARS` and the retry-marker `gateLane` call dropped their `noRetries: true` keys — a bar no reader consults is the same dead knob in a second costume, and the mirrors must state the post-168 lane bar set honestly. Semantics-neutral (verified: the structural marker loop never consulted the key).
- **`sed`/`python3` for exact-match header edits:** the header's deep indentation defeated exact `edit` matching once; a `sed` line-delete + `python3` block-replace produced the identical intended result, then re-verified by reading the block.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 2 - Missing Critical (consistency)] Stale `noRetries` keys removed from test-file bar mirrors**
- **Found during:** Task 2
- **Issue:** The plan's Task 2 text scoped test changes to the two CLI call sites and the `--help` list; the `noRetries` keys inside the test file's `FLK04_BARS` mirror and the retry-marker `gateLane` call would have survived as inert references to the removed knob — the exact "dead knob in a second costume" shape the plan's prohibitions target.
- **Fix:** Dropped both keys; `gateLane` never read `bars.noRetries` (the refusal is structural), so no assertion semantics changed.
- **Files modified:** test/qualify-gate-tools.test.mjs
- **Verification:** full suite green (62/62/0) after removal; retry-marker refusal assertions unchanged and passing
- **Committed in:** 5fc08f33 (Task 2 commit)

---

**Total deviations:** 1 auto-fixed (1 missing-critical/consistency).
**Impact on plan:** The auto-fix prevents the removed knob from surviving as a stale reference in the test mirrors; no scope creep (same two files), no behavior change.

## Issues Encountered

- The first attempt to edit the module-header contract block failed exact-match (deep indentation in the banner comment); resolved with a `sed` delete + `python3` replace of the identical content, then re-read to confirm. No semantic consequence.
- The planned header provenance note conflicted with the plan's own zero-token verify command and was removed (see Decisions Made).

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

- The D-07 host file is loadable and green at **62 tests / 62 pass / 0 fail** — this is the recorded baseline; REVIEW-02..06 plans append their named sections here.
- The tracer slice proved all three layers later fixes touch (instrument source → CLI surface → named case), so the remaining five fixes inherit a known-good harness.
- Out of scope per D-08 and unchanged here: the instruments' own `PHASE_DIR` constants (still pointing at `.planning/phases/167-…`, now archived) and `test/qualify-runner.test.mjs` (22 tests / 19 pass / 3 fail at HEAD) — recorded for Phase 170 by the plan.
- Known carried defect, untouched by design (D-08): `verify-ledger.mjs` UTF-16 prefix comparison — owner-gated deferred item from the 167 review.
- Sealed v3.24 evidence untouched: `git status --porcelain .planning/milestones/` empty before and after every commit.

## Verification Log (plan-level `<verification>`)

- `node --test test/qualify-gate-tools.test.mjs` → 61/61/0 after Task 1; **62/62/0** after Task 3 ✓
- `grep -rn 'require-no-retries' scripts/` → empty ✓
- `node scripts/qualify/proof-gate.mjs --lane flk-04 --require-no-retries --file test/fixtures/qualify/retry-marker.jsonl` → exit 2, `unknown argument "--require-no-retries"` ✓
- `node scripts/qualify/proof-gate.mjs --lane flk-04 --file test/fixtures/qualify/retry-marker.jsonl` → exit 1, `PROOF_GATE_REFUSED`, reason contains `replaced marker present` ✓
- `git status --porcelain .planning/milestones/` → empty ✓

## Self-Check: PASSED

All claimed artifacts exist on disk (`scripts/qualify/proof-gate.mjs`, `test/qualify-gate-tools.test.mjs`, this SUMMARY) and all claimed commits exist in history (`44423e62` Task 1, `5fc08f33` Task 2, `feb8b618` SUMMARY). The named REVIEW-01 case is present in the D-07 file (1 match for `REVIEW-01: --require-no-retries`).

---
*Phase: 168-qualify-instrument-review-fixes*
*Completed: 2026-12-10*
