# 167 — Owner Decision Q1: Lint Route for the Sealed Dead Declarations

**Date:** 2026-12-09
**Plan:** 167-01 (Integrated Qualification & Ledger Closure)
**Decision required by:** D-09 — fix all 118 pre-existing lint errors in place, NOT eslint-ignore, no rule switched off; byte-sealed files excluded from the fix batch and recorded honestly.

## Question

Which lint route reaches `npm run lint` exit 0 without editing a byte-sealed module and without an eslint-ignore or a rule turned off (D-09)?

## Measured state at decision time

- `npm run lint` → 118 errors / 0 warnings / 10 files, all under `.planning/phases/16{2,3,4,5}*/diagnostics/*.mjs`.
- `no-undef` 100 — root cause is config: `eslint.config.js` grants `globals.node` to `scripts/**/*.mjs` and `test/**/*.mjs` but not `.planning/**`, and `.mjs` never matches `**/*.js`.
- `no-unused-vars` 17 — 7 `_`-prefixed, 8 real declarations in unsealed 163/164 modules, 3 real declarations inside byte-sealed Phase 162 modules.
- `no-useless-assignment` 1.
- Seal status: 162 `driver.mjs` (`d23f4eec…`) and 162 `capture.mjs` (`fbb1ec75…`) are HARD-sealed; 162 `audit.mjs` is soft-sealed (frozen `b9633d22…` vs live `0894771b…`).

## Options presented

| Option | Route | Sealed bytes changed |
|--------|-------|----------------------|
| A | globals block + `^_` rules + three BY-SYMBOL exemptions citing seal digests | none |
| B | same block, but also edit soft-sealed 162 `audit.mjs`; two exemptions remain | soft-sealed audit.mjs |
| C | accept the red lint gate and stop | none (QUAL-01 refused) |

Decision: A — Route A. The lint gate is closed by declaring the environment (`globals.node` for `.planning/**/*.mjs`) and configuring `no-unused-vars` with `^_` ignore patterns — a declaration and a rule configuration, never an `ignores` entry and never a rule-off. The three dead declarations inside byte-sealed Phase 162 modules are exempted BY SYMBOL NAME (`CASE_NAME`, `RAW_ROOT`, `fileURLToPath`) in a config block whose comment cites their seal digests (driver `d23f4eec…` HARD, capture `fbb1ec75…` HARD, audit `b9633d22…` frozen / `0894771b…` live soft). Zero sealed bytes change; the arithmetic closes exactly (100 declared, 7 `_`-ignored, 8 deleted, 3 named). The exclusion is documented rather than hidden, exactly as D-09 requires ("byte-sealed file is excluded from the fix batch and recorded honestly").

## Rationale

- D-09 forbids `ignores` and forbids switching a rule off; Route A honors both by construction (declaration + rule configuration).
- Editing a hard-sealed module is forbidden outright; Route B's edit of soft-sealed `audit.mjs` would desynchronize the launch digest recorded in sealed hunt rows and weaken the "sealed evidence untouched" receipt — not worth saving one named exemption.
- Route C leaves QUAL-01 unreachable by construction; the ordinary gate at the sealed candidate must be lint-green.
