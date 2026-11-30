# Phase 122: Reformat Pre-Flight — Carve-Outs, Scanner & E2E Gate Repair - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md — this log preserves the alternatives considered.

**Date:** 2026-11-29
**Phase:** 122-reformat-pre-flight-carve-outs-scanner-e2e-gate-repair
**Areas discussed:** Scanner fix approach, E2E repair scope, Carried-debt record, Prettierignore comment style, Commit splitting, E2E run budget, Regression test placement

---

## Scanner fix approach

| Option | Description | Selected |
|--------|-------------|----------|
| Targeted rule | Narrow rule recognizing concatenation-into-key forms as lookups, not display tables. Smallest diff, directly provable. | ✓ |
| Structural fix | Rebuild the heuristic on a real expression parse. Robust but large diff in the 1300-line engine. | |
| You decide | Let researcher/planner decide after reading the heuristic. | |

**User's choice:** Targeted rule
**Notes:** Follow-ups: revert-verified regression evidence (red run recorded in notes/, 121-01 style); scratch proof of reformatted inbox.js stored in phase-dir notes/ per D-121-2.

---

## E2E repair scope

| Option | Description | Selected |
|--------|-------------|----------|
| Narrow: this spec only | Wrap await-access.spec.mjs's module-top-level key loop into a test() in that spec only. | ✓ |
| Narrow + structural guard | Also add a shared catalogueSmoke guard for the whole directory. | |
| All specs audited | Audit every spec for top-level side-effectful assertions. | |

**User's choice:** Narrow — this spec only
**Notes:** Wrapping: one test(), loop inside (keeps WSG-11 comment block). Baseline: one recorded run of npm run e2e; Phase 123 compares against exactly that list. E2E-01 key truth verified live: catalogue has demoteNote/demoteConfirmBody/confirm; spec's demoteShort/demoteConfirm do not exist.

---

## Carried-debt record

| Option | Description | Selected |
|--------|-------------|----------|
| Phase-dir baseline file | Dedicated 122-E2E-BASELINE.md in the phase dir; phase-dir-only per D-121-2. | ✓ |
| Spec-file headers | Comment-only records in the 6 failing spec files (R-16 family style). | |
| Baseline file + spec headers | Both. | |

**User's choice:** Phase-dir baseline file
**Notes:** Precision: spec name AND failure signature (first failure line) so Phase 123 can distinguish same-failure from same-spec-different-failure.

---

## Prettierignore comment style

| Option | Description | Selected |
|--------|-------------|----------|
| Per-entry comments | Each entry gets its own comment line immediately above it. | ✓ |
| Group block header | One block comment above the four entries as a group. | |
| Sectioned file | `# reformat carve-outs (v3.14)` section header + per-entry reasons. | |

**User's choice:** Per-entry comments
**Notes:** Measured values inline (sha256 pin · generator drift · copy-paste snippet contract · same class as docs/). Measure-first: run prettier --write over the four paths, confirm git status stays empty, THEN write the entries.

---

## Commit splitting

| Option | Description | Selected |
|--------|-------------|----------|
| Per requirement group | Three operation-typed commits: carve-outs (CAR), scanner (SCN), e2e (E2E). Mirrors 121-02's op-typed shape. | ✓ |
| Per criterion | One commit per success criterion (7 commits). | |
| Planner decides | Deferred to plan-phase. | |

**User's choice:** Per requirement group

---

## E2E run budget

| Option | Description | Selected |
|--------|-------------|----------|
| Explicit timeout + retry | Generous explicit timeout (15–20 min); on exceed record partial and retry once before treating as deviation. | ✓ |
| No special handling | Run like any test, report wall clock in SUMMARY. | |
| Split runs | 6 known-failing specs separately from the 149 expected-pass. | |

**User's choice:** Explicit timeout + retry

---

## Regression test placement

| Option | Description | Selected |
|--------|-------------|----------|
| Extend existing file | Add the paren-stripped regression case to test/i18n-scan.test.mjs (criterion 5 names it). | ✓ |
| New focused file | New test/i18n-scan-reformat.test.mjs isolating reformat-resistance cases. | |

**User's choice:** Extend existing file

---

## the agent's Discretion

- Exact wording of .prettierignore comments and baseline file format (content fixed, prose open)
- Concrete shape of the targeted scanner rule within the narrow scope
- Internal task ordering within each of the three commits

## Deferred Ideas

None — discussion stayed within phase scope.
