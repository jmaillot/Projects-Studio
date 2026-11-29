---
phase: 122-reformat-pre-flight-carve-outs-scanner-e2e-gate-repair
plan: 01
subsystem: build-tooling
tags: [prettier, prettierignore, gen-timezones, carve-outs, contract-gates]
requires:
  - prettier 3.10.1 explicit-path filtering
  - scripts/gen-timezones.mjs generator
provides:
  - four unreachable .prettierignore carve-outs (public/sw.js, src/lib/timezones.js, docs, README.md)
  - marker-spliced generator preserving the 87-04 hand tail
  - measured-delta proof in notes/measure-deltas.txt
affects: [phase-123-reformat]
tech-stack:
  added: []
  patterns: [marker-splice hand-section preservation, measure-then-carve]
key-files:
  created:
    - .planning/phases/122-reformat-pre-flight-carve-outs-scanner-e2e-gate-repair/notes/measure-deltas.txt
  modified:
    - .prettierignore
    - scripts/gen-timezones.mjs
    - src/lib/timezones.js
decisions:
  - "CAR-03 resolved via marker-splice route (user-approved at Task 2 checkpoint): hand-section marker in src/lib/timezones.js + generator splice, one-time sanctioned byte change"
metrics:
  duration: ~15 min (resumed at Task 2)
  completed: 2026-11-29
status: complete
commits: 2
plan_head_before: 06197d1e~1
plan_head_after: d48b768a
actuals:
  tokens: 68000
  tasks: 3
  commits: 2
---

# Phase 122 Plan 01: Reformat Pre-Flight Carve-Outs + Generator Tail Preservation Summary

**One-liner:** Four measured .prettierignore carve-outs make sw.js, the timezones artifact, docs/ and README.md unreachable to Phase 123's reformat, and gen-timezones.mjs now marker-splices the 87-04 hand tail so generator and artifact agree again (CAR-03 was RED, now green).

## Tasks Completed

| Task | Name | Commit | Files |
| ---- | ---- | ------ | ----- |
| 1 | Measure-then-carve — four .prettierignore entries (CAR-01/02/04) | 06197d1e | .prettierignore, notes/measure-deltas.txt |
| 2 | Checkpoint: CAR-03 resolution route (decision recorded) | — (decision task) | — |
| 3 | Marker-splice gen-timezones to preserve the 87-04 hand tail (CAR-03) | d48b768a | scripts/gen-timezones.mjs, src/lib/timezones.js |

## Checkpoint Decision (Task 2)

**Decision: marker-splice (Option 1, the recommended route) — approved by the user at the checkpoint.** The one-time byte change to src/lib/timezones.js (a single marker comment line) was sanctioned: the file is carved out of prettier, is not hash-pinned (only public/sw.js is), is in the i18n scanner's EXCLUDED_FILES, and its exports/behaviour are unchanged. The "leave CAR-03 red" alternative was rejected because it would block ROADMAP criterion 3 and Phase 123's trust in the generator.

## CAR-03 Deviation Flag (was RED, now fixed)

`node scripts/gen-timezones.mjs && git diff --exit-code src/lib/timezones.js` exited 1 at plan start: commit 8953d1dc (87-04) hand-appended the header prose, the `resolveTz` import, and the `tzPreselect` block to the generated artifact without teaching the generator to preserve them (the generator blindly rewrote the whole file). Fixed via marker-splice per the user-approved route:

- `src/lib/timezones.js` gained one marker line after the generated `];`: `/* ==== hand-maintained section: preserved by scripts/gen-timezones.mjs ==== */` — the plan's only sanctioned byte change to this file.
- `scripts/gen-timezones.mjs` now splices back the hand head (87-04 header prose + `resolveTz` import, everything before `export const TIMEZONES = [`) and the hand tail (marker onward, incl. `tzPreselect`), rewriting only the generator-owned body. Pre-emit integrity checks (mirroring the existing checks at lines 38-51): missing marker → non-zero exit with re-add instructions; empty/truncated hand tail; marker not directly after `];`; unlocatable list start. Zero new imports/dependencies.
- Two consecutive runs produce byte-identical output (deterministic claim preserved).

## Verification Results

- `npx prettier --check public/sw.js src/lib/timezones.js docs README.md` → exit 0; `--write` over the same paths → `git status --short` empty (byte no-op proof) — Task 1, criterion 1
- `node --test test/sw-contract.test.mjs` green, SW_HASH_PIN byte-identical to b4774cb1 (pin never updated); `node --test test/oidc-docs.test.mjs` green (§19 nesting + symptom→cause table intact) — CAR-02/CAR-04
- `node scripts/gen-timezones.mjs && node scripts/gen-timezones.mjs && git diff --exit-code src/lib/timezones.js` → exit 0 post-commit — CAR-03 gate green, 87-04 hand tail (resolveTz import, tzPreselect) preserved
- `node --test test/i18n-scan.test.mjs` green (belt-and-braces; file is scanner-excluded)
- Measured deltas recorded: sw.js 64, timezones.js 838, README 32, docs/ 269 across 5 files (notes/measure-deltas.txt)
- `.prettierrc.json` byte-identical to b4774cb1 throughout

## Deviations from Plan

None beyond the plan-sanctioned CAR-03 fix itself. Commit granularity: 2 code commits (Task 1 carve-outs, Task 3 marker-splice) + this docs commit — Task 2 is a decision checkpoint with no files. D-122-13's single-commit shape was adjusted to per-task atomic commits per the executor protocol; each commit is independently green, satisfying D-122-13's intent.

## Decisions Made

1. CAR-03 resolved via user-approved marker-splice route (see Checkpoint Decision above).

## Self-Check: PASSED

- Found: .prettierignore, scripts/gen-timezones.mjs, src/lib/timezones.js, notes/measure-deltas.txt
- Found commits: 06197d1e, d48b768a
- CAR-03 gate re-verified post-commit: exit 0
