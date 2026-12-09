---
phase: 167-integrated-qualification-ledger-closure
plan: 05
subsystem: qualify-tooling
tags: [gap-4-tooling, qualify-entry, seal-candidate, one-shot-record, drift-check, node-esm]

# Dependency graph
requires:
  - phase: 167-01
    provides: lint gate restored for scripts/**/*.mjs + test/**/*.mjs (scoped eslint green on the new files)
  - phase: 165-d89-01-ci-restore-readiness
    provides: routed Gap-4 here; main() + invokedDirectly CLI idiom copied verbatim
provides:
  - scripts/qualify.mjs — the fixed 7-verb qualification entry (`npm run qualify -- <verb>`), lazy dynamic import dispatch, exit-2 refusal, import-safe guard
  - the pinned dispatch contract: target main(argv) receives argv verbatim with the verb kept (proof-gate selects on it, others drop it)
  - scripts/qualify/seal-candidate.mjs — one-shot atomic 167-SEAL.json writer pinning candidateSha/treeSha/node/platform/wall + sha256 of every executed input, --out override, --verify-drift drift re-assertion
  - test/qualify-tooling.test.mjs — first slice: 13 contract tests (dispatch refusal, routing via stubs, write-once, drift negative+positive)
affects: [167-06, 167-07, 167-08, 167-09, 167-10, 167-11, 167-12, 167-13, 167-14, 167-15]

# Actuals (#2632)
actuals:
  tokens: 6289
  tasks: 2
  commits: 2
  plan_head_before: 7cd61f65414499cbe36c49f88ecac3a148895f4a
  plan_head_after: 32235fb493cfe2948ebf4fad8f191d4c8660c6d2

# Tech tracking
tech-stack:
  added: [] # zero installs — node: built-ins only (T-167-SC), no lockfile churn
  patterns:
    - fixed frozen verb map with lazy await import() dispatch (declaring a verb never imports an unwritten sibling module)
    - invokedDirectly guard idiom (165 driver) — import-safe modules that export main(argv)
    - verb-token-forwarded dispatch contract (target drops/selects on its own leading token)
    - one-shot atomic seal (tmp + rename, refuses on existing target)

key-files:
  created:
    - scripts/qualify.mjs
    - scripts/qualify/seal-candidate.mjs
    - test/qualify-tooling.test.mjs
  modified:
    - package.json (the `qualify` alias only — one line)

key-decisions:
  - "Verb map is fixed and frozen from this commit: lane/contrast/audit-sc1 declared here even though their modules arrive in 167-07/08/09 — a later plan may never edit qualify.mjs (two plans must never write one file); 167-10 asserts every declared verb resolves before it seals"
  - "Pinned inputs that do not exist yet are recorded honestly as {missing:true} + missingInputs (scripts/qualify/lane-runner.mjs until 167-07 lands), never silently skipped — the real seal in 167-10 asserts missingInputs === []"
  - "main(argv, map) forwards the optional verb map so the entry is testable without importing sibling Wave-2 modules; proof/verify-ledger routing is proven with stub modules in temp dirs only"
  - "--verify-drift reads candidateSha from the existing record; a fabricated/unknown SHA is reported as drift (non-zero), never a vacuous pass"
  - "Record filename 167-SEAL.json; default out dir is the phase evidence dir; tests always pass --out with temp dirs"

patterns-established:
  - "Fixed-verb-map lazy dispatch: scripts/qualify.mjs VERBS + dispatch(argv, map = VERBS) — reused by every 167 verb module"
  - "One-shot seal protocol: atomic write + refuse-on-existing + git-diff drift re-assertion (mirrors 164's append-only candidate block)"
  - "Honest missing-input pinning: {missing:true} marker + missingInputs array instead of fake digests"

requirements-completed: [QUAL-01]

coverage:
  - id: D1
    description: "qualify entry point dispatches a frozen 7-verb map lazily and refuses any other argv with a usage line and exit 2; import-safe via invokedDirectly"
    requirement: QUAL-01
    verification:
      - kind: unit
        ref: "test/qualify-tooling.test.mjs#VERBS is frozen and declares exactly the seven contract verbs"
        status: pass
      - kind: unit
        ref: "test/qualify-tooling.test.mjs#an unknown verb is refused with exit 2 and a usage line"
        status: pass
      - kind: unit
        ref: "test/qualify-tooling.test.mjs#importing the module does not execute a verb (import-safe guard)"
        status: pass
      - kind: other
        ref: "command: npm run qualify -- nope → exit 2"
        status: pass
    human_judgment: false
  - id: D2
    description: "npm alias `qualify: node scripts/qualify.mjs` added; nothing else changed in package.json (no dependency edits, no lockfile churn)"
    verification:
      - kind: other
        ref: "command: node -e \"require('./package.json').scripts.qualify === 'node scripts/qualify.mjs'\" → QUALIFY_ENTRY_OK"
        status: pass
      - kind: other
        ref: "command: git diff HEAD~2 -- package-lock.json → empty"
        status: pass
    human_judgment: false
  - id: D3
    description: "Routing contract: dispatch hands each target module the argv verbatim with the verb token kept — proven with stub modules in temp dirs (never imports sibling Wave-2 modules)"
    requirement: QUAL-01
    verification:
      - kind: unit
        ref: "test/qualify-tooling.test.mjs#routing contract: proof stub receives its argv VERBATIM, verb included"
        status: pass
      - kind: unit
        ref: "test/qualify-tooling.test.mjs#routing contract: verify-ledger stub receives its argv VERBATIM, verb included"
        status: pass
      - kind: unit
        ref: "test/qualify-tooling.test.mjs#main(argv) dispatches like dispatch(argv)"
        status: pass
    human_judgment: false
  - id: D4
    description: "One-shot seal writes 167-SEAL.json atomically (tmp+rename) pinning candidateSha (full HEAD), treeSha, node, platform, wall and sha256 of every executed input; a second seal is refused (exit 1) leaving the record byte-identical"
    requirement: QUAL-01
    verification:
      - kind: unit
        ref: "test/qualify-tooling.test.mjs#seal writes one record with every required key into --out (temp dir)"
        status: pass
      - kind: unit
        ref: "test/qualify-tooling.test.mjs#a second seal is refused (exit 1) and leaves the record byte-identical"
        status: pass
      - kind: unit
        ref: "test/qualify-tooling.test.mjs#dispatch routes seal-candidate through the real module (verb token dropped by the module)"
        status: pass
    human_judgment: false
  - id: D5
    description: "--verify-drift re-asserts git diff --exit-code <candidateSha> HEAD -- . ':!.planning'; fabricated SHA reports drift, clean tree passes"
    requirement: QUAL-01
    verification:
      - kind: unit
        ref: "test/qualify-tooling.test.mjs#--verify-drift against a fabricated SHA reports drift, never a vacuous pass"
        status: pass
      - kind: unit
        ref: "test/qualify-tooling.test.mjs#--verify-drift on the real record is clean on an undrifted tree"
        status: pass
    human_judgment: false
  - id: D6
    description: "Scoped eslint green on the three new files; zero new dependencies (node: built-ins only, T-167-SC)"
    verification:
      - kind: other
        ref: "command: npx eslint scripts/qualify.mjs scripts/qualify/seal-candidate.mjs test/qualify-tooling.test.mjs → exit 0"
        status: pass
    human_judgment: false

# Metrics
duration: 3min
completed: 2026-12-09
status: complete
---

# Phase 167 Plan 05: Qualify Entry Point + One-Shot Candidate Seal Summary

**Fixed 7-verb `qualify` entry with lazy module dispatch (verb-inclusive argv contract) plus an atomic one-shot `167-SEAL.json` writer that pins every executed input by sha256 and re-asserts post-seal drift via `git diff --exit-code`.**

## Performance

- **Duration:** 3 min
- **Started:** 2026-12-09T11:31:29Z
- **Completed:** 2026-12-09T11:34:40Z
- **Tasks:** 2
- **Files modified:** 4 (3 created, 1 modified)

## Accomplishments
- `scripts/qualify.mjs`: frozen verb map (`seal-candidate`, `proof`, `gate`, `verify-ledger`, `lane`, `contrast`, `audit-sc1`), each resolved with `await import()` only when invoked — declaring a verb never imports a module a sibling Wave-1/2 plan has not written yet; unknown/missing verb prints the usage list to stderr and exits 2; `invokedDirectly` guard makes the module import-safe; exports `VERBS`/`dispatch`/`main`
- Dispatch contract pinned for 167-06/07/08/09 and consumed by 167-10/13/14/15: the target's `main(argv)` receives the argv verbatim with the verb token kept (proof-gate selects on it; every other module drops it); direct CLI use of each module keeps working through its own guard
- `scripts/qualify/seal-candidate.mjs`: one-shot atomic record (`tmp` + `rename`) pinning `candidateSha` (full HEAD), `treeSha`, `node`, `platform`, `wall` and sha256 of every executed input (`server.js`, `db-adapter.mjs`, `export/restore.js`, the three proof test files, 164's `upload-preload.mjs`, and the `lane-runner` harness the proof waves spawn); second write refused with exit 1 leaving the record byte-identical; `--out` override keeps tests off the real record; `--verify-drift` re-asserts `git diff --exit-code <candidateSha> HEAD -- . ':!.planning'`
- `package.json`: `"qualify": "node scripts/qualify.mjs"` — one line, no dependency edits, no lockfile churn
- `test/qualify-tooling.test.mjs`: 13 contract tests — frozen exact verb set, exit-2 refusal (dispatch-level and real CLI), import-safety, routing via stub modules in temp dirs, full pin set, write-once refusal, drift negative + positive

## Task Commits

Each task was committed atomically:

1. **Task 1: `scripts/qualify.mjs` — fixed verb map, lazy module resolution, import-safe** - `9af249df` (feat)
2. **Task 2: `seal-candidate.mjs` — one-shot record, full pin set, drift re-assertion** - `32235fb4` (feat)

**Plan metadata:** committed together with SUMMARY (docs: complete plan)

## Files Created/Modified
- `scripts/qualify.mjs` - entry point: frozen verb map, lazy dispatch, exit-2 refusal, import-safe guard
- `scripts/qualify/seal-candidate.mjs` - one-shot candidate seal with full pin set and drift re-assertion
- `test/qualify-tooling.test.mjs` - contract tests for both modules (13 cases, stubs only for Wave-2 siblings)
- `package.json` - the `qualify` npm alias (single line added)

## Decisions Made
- Verb map is fixed and frozen from this commit; `lane`/`contrast`/`audit-sc1` are declared here even though their modules arrive in 167-07/08/09 (dispatch contract: a later plan may not edit `qualify.mjs`; 167-10 asserts every declared verb resolves before it seals)
- Pinned inputs that do not exist yet are recorded honestly as `{missing:true}` + `missingInputs` (only `scripts/qualify/lane-runner.mjs`, until 167-07 lands) — never silently skipped, never faked; the real seal in 167-10 asserts `missingInputs === []`
- `main(argv, map)` forwards the optional verb map so the router is testable without importing sibling Wave-2 modules; the seal module also proves the drop-the-verb-token contract end-to-end through `dispatch`
- `--verify-drift` reads `candidateSha` from the existing record; a fabricated/unknown SHA exits non-zero (drift), never a vacuous pass
- Record filename `167-SEAL.json`; default out dir is the phase `evidence/`; every test passes `--out` with a temp dir — no test touches the real record or the real evidence manifest

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered
None.

## Verification (plan-level, all green)

- `node --test test/qualify-tooling.test.mjs` → 13 tests / 13 pass / 0 fail
- `npm run qualify -- nope` → exit 2 (usage list to stderr)
- Seven verbs declared + lazy resolution confirmed by structural check (`QUALIFY_ENTRY_OK`, `SEAL_TOOL_OK`)
- Scoped `npx eslint scripts/qualify.mjs scripts/qualify/seal-candidate.mjs test/qualify-tooling.test.mjs` → exit 0
- Zero new dependencies; `package-lock.json` untouched; no test writes the real `167-SEAL.json`

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness
- Ready for 167-06 (`proof-gate`/`retire`/`verify-ledger` against the pinned dispatch contract) and 167-07 (`lane-runner`, whose path is already pinned in the seal's input set)
- 167-10 consumes this plan directly: asserts every declared verb resolves, then takes the real seal (`missingInputs === []` assertion included)

---
*Phase: 167-integrated-qualification-ledger-closure*
*Completed: 2026-12-09*

## Self-Check: PASSED

- Created files verified on disk: scripts/qualify.mjs, scripts/qualify/seal-candidate.mjs, test/qualify-tooling.test.mjs, 167-05-SUMMARY.md
- Commits verified in history: 9af249df (Task 1), 32235fb4 (Task 2), 387ea0eb (plan metadata)
- Plan-level verification re-run: 13/13 tests green, `npm run qualify -- nope` exit 2, scoped eslint exit 0, package-lock.json untouched

