---
phase: 168-qualify-instrument-review-fixes
plan: 04
subsystem: testing
tags: [audit-sc1, causality-witness, parse-args, fail-fast, cli, node-test, qualify-instruments]

# Dependency graph
requires:
  - phase: 168-qualify-instrument-review-fixes (plan 03)
    provides: the green 66-case D-07 baseline and the REVIEW-01..04 section convention
provides:
  - evaluateCausality carries the registry `witness` through every return path — the audited lane row owns the witness vocabulary (null for the audit-only lane), D-05 resolved
  - laneMdSection exported (signature/behaviour otherwise identical) — the rendered causality line prefers the witness and falls back to `cause` only when undeclared
  - parseArgs refuses an undefined or `--`-prefixed value on all three value flags with `${arg} requires a value`, mirroring proof-gate.mjs — D-06 resolved
  - named REVIEW-05 / REVIEW-06 regression cases in the D-07 suite (68-case suite, 0 fail / 0 skipped)
affects: [170 — the SC-1 report consumers reading the lane row's witness field, and any plan appending REVIEW cases to test/qualify-gate-tools.test.mjs]

# Actuals (#2632) — pairs with the plan's `estimate` to calibrate future estimates.
# Same estimateTokens scale (chars/4 over the realized diff), never a harness token count.
actuals:
  tokens: 3138        # chars/4 over the realized diff (12553 chars across the two files)
  tasks: 3
  commits: 3          # MEASURED: git rev-list --count 4f9c6f31..HEAD (task commits; the SUMMARY docs commit excluded, matching plans 01/02/03 convention)

# Tech tracking
tech-stack:
  added: []
  patterns:
    - registry-vocabulary threading: a field the registry declares must survive registry → evaluateCausality → lane row → render as its own field, never re-rendered from a neighbouring narrative field
    - fail-fast flag-value refusal mirroring the sibling parser: byte-exact startsWith('--') on the raw argv token, message names the flag, never a default or null fallback
    - LANES-derived test expectations: the suite reads the witness out of the registry instead of copying it, so a registry edit cannot desynchronize the case

key-files:
  created: []
  modified:
    - scripts/qualify/audit-sc1.mjs
    - test/qualify-gate-tools.test.mjs

key-decisions:
  - "The witness field exists on EVERY evaluateCausality return path (witness: null on the audit-only early return, c.witness ?? null on the evaluated return) so consumers never fall back implicitly — T-168-14 forbids an audit-only lane borrowing another lane's vocabulary"
  - "laneMdSection's causality line already carried the D-05 shape (`witness: ${c.witness ?? c.cause}`); the fix is the field threading + the export — no render-shape change was needed"
  - "The parseArgs refusal keeps the function's existing `{ value: null, error: … }` shape with proof-gate.mjs's exact `${arg} requires a value` wording; --all/--help/-h and the unknown-argument branch are byte-untouched, and main's exit-2 dispatch is untouched"

patterns-established:
  - "REVIEW-0x named cases carry the fix ID verbatim and pin their fix falsifiably — both REVIEW-05/06 cases proven red under targeted mutations (witness dropped; parser reverted to pre-168 shape), both reverted tree-clean"
  - "runAuditSc1 spawn helper mirrors runProofGate exactly (spawn(process.execPath, [AUDIT_SC1, ...args]) collecting stdout/stderr/code)"

requirements-completed: [REVIEW-05, REVIEW-06]

coverage:
  - id: D1
    description: "REVIEW-05 resolved per D-05: evaluateCausality threads the registry witness through every return path — slot-bearing lane rows carry `causality.witness` equal to the registry string; the audit-only lane (d89-01) reports witness null with holds:false and claimed:false unchanged"
    requirement: REVIEW-05
    verification:
      - kind: other
        ref: "command: node -e probe (Task 1) → exit 0 — auditLane([],{lane:'wal-02'}).laneRow.causality.witness === LANES['wal-02'].causality.witness and the d89-01 laneRow reports witness null"
        status: pass
      - kind: unit
        ref: "test/qualify-gate-tools.test.mjs#REVIEW-05: evaluateCausality returns the registry witness and the lane report renders it once — assertion (a) drives every slot-bearing lane off LANES"
        status: pass
    human_judgment: false
  - id: D2
    description: "The lane report renders the witness exactly once and never the cause in the witness slot (T-168-12): laneMdSection's causality line names `witness: <registry witness>`; the audit-only lane renders no causality line at all and keeps its literal audit-only mark (T-168-14)"
    requirement: REVIEW-05
    verification:
      - kind: unit
        ref: "test/qualify-gate-tools.test.mjs#REVIEW-05: … — assertions (b) exactly-once split-count + causality-line naming + cause-never-in-witness-slot, (c) null witness + no causality line"
        status: pass
      - kind: other
        ref: "command: rendered wal-02 line observed — `- red→green causality: … fix: 826488bc; witness: operands.held.afterTxEnd===1 with operands.fresh===1 on every proof row`"
        status: pass
    human_judgment: false
  - id: D3
    description: "REVIEW-06 resolved per D-06: parseArgs refuses an undefined or `--`-prefixed value on all three value flags (byte-exact startsWith, no trimming/normalization/default) with `audit-sc1: <flag> requires a value` on stderr and exit 2; --all/--help/-h and the unknown-argument branch are unchanged; a well-formed invocation still reaches the audit path"
    requirement: REVIEW-06
    verification:
      - kind: other
        ref: "command: node scripts/qualify/audit-sc1.mjs --all --candidate --out <dir> --evidence <dir> → exit 2, stderr `audit-sc1: --candidate requires a value` (plan verify, pass)"
        status: pass
      - kind: unit
        ref: "test/qualify-gate-tools.test.mjs#REVIEW-06: audit-sc1 parseArgs refuses a --prefixed flag value with a clear message — three malformed shapes exit 2 naming the flag + the well-formed control exits 0/1 (never 2) with both output files written"
        status: pass
      - kind: other
        ref: "command: refusal messages observed — `audit-sc1: --candidate requires a value`, `audit-sc1: --out requires a value`, `audit-sc1: --evidence requires a value` (all exit 2); `audit-sc1: unknown argument \"--bogus\"` unchanged; --help exit 0; router dispatch (qualify.mjs audit-sc1 --help) exit 0"
        status: pass
    human_judgment: false
  - id: D4
    description: "Both behaviours pinned by named, falsifiable cases in the D-07 suite (D-07): exactly 2 `REVIEW-0[56]:` TAP ok lines, each proven red under its targeted mutation, and the whole suite green at 68 tests / 68 pass / 0 fail / 0 skipped"
    requirement: REVIEW-06
    verification:
      - kind: other
        ref: "command: node --test --test-reporter=tap test/qualify-gate-tools.test.mjs | grep -cE '^ *ok [0-9]+ - REVIEW-0[56]: ' → 2 (ok 67, ok 68)"
        status: pass
      - kind: unit
        ref: "command: node --test test/qualify-gate-tools.test.mjs → 68 tests / 68 pass / 0 fail / 0 skipped"
        status: pass
      - kind: other
        ref: "command: mutation runs — dropping the witness field from the evaluated return turns REVIEW-05 `not ok`; reverting the three value flags to the pre-168 one-liner shape turns REVIEW-06 `not ok` (REVIEW-05 stays green — targeted, not coincidental); both reverted, tree clean"
        status: pass
    human_judgment: false

# Metrics
duration: 9min
completed: 2026-12-10
status: complete
---

# Phase 168 Plan 04: REVIEW-05 Witness Rendering + REVIEW-06 Fail-Fast Parser Summary

**`audit-sc1.mjs` now reports the vocabulary it already holds — `evaluateCausality` returns the registry `witness` on every return path and the lane row owns it (the cause is no longer printed in the witness slot), and `parseArgs` refuses a `--`-prefixed flag value with a flag-naming message — both pinned by named `REVIEW-05`/`REVIEW-06` cases in the 68-case D-07 suite.**

## Performance

- **Duration:** 9 min
- **Started:** 2026-12-10T08:59:10Z
- **Completed:** 2026-12-10T09:08:35Z
- **Tasks:** 3
- **Files modified:** 2

## Accomplishments

- **REVIEW-05 resolved (D-05):** `evaluateCausality` carries the registry witness through every return path — the null-causality early return gains `witness: null` (an audit-only lane has no witness to claim, and the field must exist so consumers never fall back implicitly), and the evaluated return gains `witness: c.witness ?? null`. `cause`, `redRecord`, `fixSha`, `holds` and the problems accumulation are untouched. `laneMdSection` is now exported (signature and behaviour otherwise identical); its causality line already carried the D-05 shape and now provably renders `witness: <registry witness>` — the cause narrative appears once, never twice. The audit-only early return precedes the causality line, so `d89-01` renders no witness slot at all (T-168-14).
- **REVIEW-06 resolved (D-06):** `parseArgs` reads each value-flag token and refuses it when undefined or `--`-prefixed, returning the function's existing `{ value: null, error: … }` shape with `--candidate requires a value` / `--out requires a value` / `--evidence requires a value` — mirroring `proof-gate.mjs`'s exact wording. The match is byte-exact `startsWith('--')` on the raw argv token: no trimming, no normalization, no default, no null fallback. `--all`, `--help`, `-h` and the unknown-argument branch are unchanged; `main`'s parse-error dispatch (message on stderr + usage + exit 2) is untouched.
- **D-07 pins:** two appended sections after REVIEW-04, with `LANES`, `auditLane`, `laneMdSection` added to the existing import block and a `runAuditSc1` spawn helper following the file's `runProofGate` shape. `REVIEW-05` derives every expectation from `LANES` (no literal copy), asserts exactly-once witness rendering, that the causality line names the witness and never the cause, and that the audit-only lane claims `null` with no causality line. `REVIEW-06` spawns the real CLI three times (`--candidate --out <dir>`, trailing bare `--candidate`, `--out --all --candidate <40-hex>`) asserting exit 2 with the offending flag named, then a well-formed control over an empty temp evidence dir asserting exit 0 or an honest refusal of 1 — never the usage exit 2 — with both output files written. Neither case touches the real evidence tree or any `.planning/milestones/` byte (REVIEW-05 audits zero rows; REVIEW-06 points `--evidence` at an empty temp dir).
- **Falsifiability proven by mutation:** dropping `witness` from the evaluated return turns REVIEW-05 `not ok`; reverting the three value flags to the pre-168 one-liner shape turns REVIEW-06 `not ok` while REVIEW-05 stays green (targeted, not coincidental). Both mutations applied, observed red, reverted — tree clean.
- **Suite:** 68 tests / 68 pass / 0 fail / 0 skipped (baseline 66 + 2 named cases). `audit-sc1.mjs` is prettier-clean and eslint-clean; the appended test sections introduce no new prettier drift (the file's pre-existing drift is untouched, per plan 02's scope boundary).

## Task Commits

Each task was committed atomically:

1. **Task 1: Return and render the registry witness (D-05)** - `6f6319bc` (fix)
2. **Task 2: Fail fast on a `--`-prefixed flag value (D-06)** - `ea10e063` (fix)
3. **Task 3: Pin both behaviours with named `REVIEW-05` / `REVIEW-06` cases** - `2eb72102` (test)

**Plan metadata:** committed atomically with this SUMMARY (docs commit).

## Files Created/Modified

- `scripts/qualify/audit-sc1.mjs` — `evaluateCausality` witness threading (both return paths), `laneMdSection` exported with a D-05/T-168-14 doc comment; `parseArgs` value-flag hardening on all three flags with the mirrored refusal wording; everything else byte-untouched
- `test/qualify-gate-tools.test.mjs` — named import of `LANES`/`auditLane`/`laneMdSection` in the existing import block; `AUDIT_SC1` constant + `runAuditSc1` helper; REVIEW-05 and REVIEW-06 sections appended after REVIEW-04 (no other section touched or reordered)

## Decisions Made

- **The witness field exists on every return path, including the audit-only one.** The plan's Task 1 wording ("the field must exist so consumers never fall back implicitly") is stronger than only threading `c.witness` on the evaluated path: a consumer destructuring `causality` off any lane row now sees `witness: null` for `d89-01` rather than `undefined`, which is the honest claim (nothing was fixed, so no witness exists).
- **No render-shape change.** While editing, `laneMdSection`'s causality line already read `witness: ${c.witness ?? c.cause}` — the D-05 defect was entirely upstream (the field never reached the lane row), so the fix is the threading plus the export that makes the line assertable. The `?? c.cause` fallback stays exactly as the plan describes it (registry witness when declared, cause only when absent).
- **`const error = null;` (the dead local in `parseArgs`) left byte-untouched.** It is pre-existing, outside the finding's scope (D-06 targets the value-flag consumption), and the plan's prohibitions forbid widening the change; the refusal returns `{ value: null, error: … }` literals exactly as the unknown-argument branch already does.
- **Mutation 2 reverts all three value flags, not one.** A single-flag revert leaves the case green for shapes (a)/(b) and only pins shape (c); reverting the whole pre-168 parser is the honest regression and proved REVIEW-06 red while REVIEW-05 stayed green.

## Deviations from Plan

### Documented (non-auto-fix)

**1. SUMMARY filename follows the orchestrator's canonical naming**
- **Found during:** Close-out
- **Issue:** The plan's `<output>` block names `168-PLAN-04-SUMMARY.md`; the executing instruction (and the canonical naming established in planning commit `21796430`, followed by plans 01/02/03) requires `168-04-SUMMARY.md` in the phase directory.
- **Resolution:** Wrote `168-04-SUMMARY.md` (this file) per the orchestrator instruction. No content consequence.
- **Committed in:** this docs commit

---

**Total deviations:** 1 documented (naming convention, orchestrator-directed). 0 auto-fixed.
**Impact on plan:** None — the deviation is bookkeeping only.

## Issues Encountered

- The first mutation-2 attempt (replacing the `--out` branch alone) produced an unbalanced-brace syntax error — the whole file failed to load rather than the case going red on its targeted assertion. Redone brace-balanced (all three value flags reverted to the pre-168 one-liner shape), which produced the honest targeted red. No source-file residue: `git checkout --` restored after each mutation and `git status --short scripts/` is clean.
- `node scripts/qualify.mjs --help` exits 2 — pre-existing fixed-verb-map design from 167-05 (there is no `--help` verb; it prints `qualify: unknown verb "--help"` + usage). Not a regression of this plan (`git log` confirms `qualify.mjs` was last modified in wave 2 of 167); the plan's verification item is satisfied via the audit module's own `--help` (exit 0) and the router dispatch `qualify.mjs audit-sc1 --help` (exit 0), which exercises the hardened parser's help path.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

- The D-07 suite is green at **68 tests / 68 pass / 0 fail / 0 skipped** — all six REVIEW-01..06 fixes are now resolved and pinned, completing the phase's fix set (REVIEW-01 `44423e62`/`5fc08f33`, REVIEW-02/03 `9f87d95a`/`b7dd90af`, REVIEW-04 `029bfe6d`/`eb834aa1`, REVIEW-05/06 `6f6319bc`/`ea10e063`).
- `laneMdSection` is exported and reusable: the SC-1 report consumers (and Phase 170's qualification closure) can assert the rendered witness line directly; the lane row's `causality.witness` field is the single source for the witness vocabulary.
- Known carried items unchanged by design (D-08): IN-01 (duplicated Q7 Route A comment, audit-sc1.mjs ~947-950) and the verify-ledger UTF-16 prefix defect remain deferred; instruments' own `PHASE_DIR` constants (Phase 170 scope); `test/qualify-runner.test.mjs` (19/22 at HEAD, Phase 170); pre-existing prettier drift in the D-07 file (the sections added here are prettier-clean).
- Sealed v3.24 evidence untouched: `git status --porcelain .planning/milestones/` empty before, during and after every commit.

## Verification Log (plan-level `<verification>`)

- Task 1 `node -e` probe → **exit 0** ✓ (laneRow witness === registry, `witness: <w>` exactly once in the render, d89-01 witness null)
- Task 2 CLI probe → `node scripts/qualify/audit-sc1.mjs --all --candidate --out /tmp/opencode/audit-sc1-probe --evidence /tmp/opencode` → **exit 2**, first stderr line `audit-sc1: --candidate requires a value` ✓
- `node --test --test-reporter=tap test/qualify-gate-tools.test.mjs | grep -cE '^ *ok [0-9]+ - REVIEW-0[56]: '` → **2** (ok 67, ok 68) ✓
- `node --test test/qualify-gate-tools.test.mjs` → **68 tests / 68 pass / 0 fail / 0 skipped** (≥68 required) ✓
- `node scripts/qualify/audit-sc1.mjs --help` → exit 0, usage text unchanged ✓ (see Issues Encountered for the `qualify.mjs --help` note)
- `git status --porcelain .planning/milestones/` → **empty** ✓
- Rendered causality line observed (wal-02, zero rows → does not hold): `- red→green causality: does not hold — carried red: 161 historical signature: fresh reader count 0 with held baseline 0 before the tx end (D-13 sealed bar); fix: 826488bc; witness: operands.held.afterTxEnd===1 with operands.fresh===1 on every proof row`
- Refusal messages observed: `audit-sc1: --candidate requires a value` (×3 shapes), `audit-sc1: --out requires a value`, `audit-sc1: --evidence requires a value` — all exit 2; `audit-sc1: unknown argument "--bogus"` unchanged; `--out --help` refuses rather than consuming `--help` as a value
- Mutation falsifiability: witness-field drop → REVIEW-05 `not ok`; pre-168 parser revert → REVIEW-06 `not ok`; both reverted, tree clean
- `prettier --check scripts/qualify/audit-sc1.mjs` → clean; `eslint` on both touched files → exit 0

## Self-Check: PASSED

All claimed artifacts exist on disk (`scripts/qualify/audit-sc1.mjs`, `test/qualify-gate-tools.test.mjs`, this SUMMARY) and all claimed commits exist in history (`6f6319bc` Task 1, `ea10e063` Task 2, `2eb72102` Task 3). Both named cases are present in the D-07 file (2 matches for `REVIEW-05:` / `REVIEW-06:` test declarations), and the suite reports 68/68/0/0 at HEAD.

---
*Phase: 168-qualify-instrument-review-fixes*
*Completed: 2026-12-10*
