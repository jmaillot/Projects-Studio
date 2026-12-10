---
phase: 170-integrated-qualification-gate-closure
plan: 04
subsystem: planning-artifacts
tags: [decision-record, requirements, validation-contract, re-freeze, qual-01]
requires:
  - 170-03 gate row (candidateSha d7421c67, observed 3576/3542/0/34, digest 7b68e6aa…, allowance +2/−1)
provides:
  - 170-DECISION-Q1.md re-freeze record (D-05 route, +48 accounting, 84/145/122 derivation)
  - QUAL-01 flipped complete with observed figures in .planning/REQUIREMENTS.md
  - Populated 170-VALIDATION.md (wave_0_complete: true, 9 per-task rows)
affects:
  - 170-05 (closes ROADMAP/STATE/PROJECT from the figures recorded here)
  - 170-06 (tags the commit containing these records)
tech-stack:
  added: []
  patterns: [167-Q4 decision-record skeleton, measured-vs-asserted restatement]
key-files:
  created:
    - .planning/phases/170-integrated-qualification-gate-closure/170-DECISION-Q1.md
  modified:
    - .planning/REQUIREMENTS.md
    - .planning/phases/170-integrated-qualification-gate-closure/170-VALIDATION.md
decisions:
  - "Re-freeze decision B: baseline re-frozen at observed 3576/3542/0/34 with the +48 accounting beside it; no allowance amendment needed (digest unchanged)"
  - "The 122 figure is not erased: its derivation (five-suite total at v3.25.9) stays on record in the DECISION and this SUMMARY"
metrics:
  duration: ~15 min
  completed: 2026-12-10
status: complete
actuals:
  tokens: 21000
  tasks: 3
  commits: 4
commits: 3
plan_head_before: b5e2bc4e
plan_head_after: 5128d811
---

# Phase 170 Plan 04: Decision Record, SC3 Restatement, Validation Contract — Summary

**Recorded the D-05 re-freeze with measured accounting (decision B), restated SC3 honestly (84/145 vs the stale 122), and filled the phase's validation contract — all `.planning`-only, candidateSha intact.**

## Tasks Completed

| Task | Name | Commit | Files |
| ---- | ---- | ------ | ----- |
| 1 | Re-freeze decision record (measured, not asserted) | 8fa84198 | 170-DECISION-Q1.md |
| 2 | SC3 restated honestly + QUAL-01 flipped in REQUIREMENTS.md | f6b2dd43 | .planning/REQUIREMENTS.md |
| 3 | Phase validation contract filled | 5128d811 | 170-VALIDATION.md |
| — | Plan summary | (this commit) | 170-04-SUMMARY.md |

## The Re-Freeze Decision

**Decision: B** — re-freeze at the observed figures, with the accounting beside them (the D-05 route, per `170-DECISION-Q1.md`, skeleton mirrored from 167-DECISION-Q4).

- Candidate `d7421c6733882569bd1b23b94895f5e13d1dfead` (from the 170-03 gate row), observed **3576 tests / 3542 pass / 0 fail / 34 skipped, exit 0**, `allGreen: true`, D-06 `EMPTY` — observed equals predicted exactly.
- +48 accounting table (frozen `c41da990` → candidate), six files summing to exactly +48 in both `tests` and `pass`: gate-tools 55→84 (+29), runner 16→22 (+6), contrast 6→12 (+6), audit 9→14 (+5), webhook-routes 12→13 (+1), pass-token 9→10 (+1).
- Skip multiset: digest `7b68e6aaba297a218d50f7e9e25c7c5eec3c3b728d6a085eb53027b36e5be00e` — byte-identical to the sealed 167 row; reconciliation `ok: true`, added 2, removed 1. **No allowance wording change and no owner amendment required** (contrast 167 Q4, which needed one).

## The `122` Derivation (auditable correction — not a quiet overwrite)

- `122` was the five-suite total of the `test/qualify-*.test.mjs` suites **at tag `v3.25.9`**.
- At the candidate: **84 cases** in `test/qualify-gate-tools.test.mjs` (84/84 pass, 4.2 s measured); **145** across the five qualify suites.
- House standard (line 5) before → after: `(122 cases, \`test/qualify-gate-tools.test.mjs\`)` → `**84 cases** in \`test/qualify-gate-tools.test.mjs\` (145 across the five \`test/qualify-*.test.mjs\` suites), including the 10 \`REVIEW-01..06\` cases and 13 \`FIX-168\` cases`. Surrounding wording (fix-at-cause, no retry masking, no assertion weakening, append-only sealed evidence) untouched.
- QUAL-01: `- [ ]` → `- [x]` carrying the observed 3576/3542/0/34, exit 0, unchanged digest, allowance +2/−1, and the honest composition; its own stale `(122 cases)` parenthetical removed (derivation lives in the DECISION record).
- Traceability flips: `REVIEW-01..06 | Phase 168 | Pending → Complete`; `QUAL-01 | Phase 170 | Pending → Complete`. HARD-01 and WINDOWS-01 untouched (already Complete).

## Validation Contract

`170-VALIDATION.md` fully populated: framework `node --test` (Node v24.21.0), no config file (glob in `package.json:21`), quick run `node --test test/qualify-gate-tools.test.mjs`, full `npm test` (~562 s), gate `node scripts/qualify/gate.mjs --run …`. Nine per-task rows (170-01×3, 170-02×3, 170-03×3), each with its plan's own verify command, `T-170-NN` threat ref, `QUAL-01`, and green status. Wave-0 section names what closed each gap (Prettier repair — 170-01; DECISION-Q1 — 170-04; pre/post digests — 170-03). Manual-only row: git-tag/docker-publish confirmation owned by 170-06. Frontmatter: `wave_0_complete: true`, `status: draft`, `nyquist_compliant: false` preserved for `/gsd-validate-phase`.

## Verification Evidence (real outputs)

- `DECISION_OK d7421c67` (task 1 probe: all row figures, digest, deltas, 84/145/122, skeleton present)
- `REQUIREMENTS_OK` (task 2 probe: no `122 cases` in house standard or QUAL-01, 84 named, checkbox flipped, observed figures, traceability Complete)
- `VALIDATION_OK 9` (task 3 probe: zero curly-brace placeholders in body, frontmatter flags preserved, real commands, 9 non-thin rows) — first run failed on `{reconcileWithAllowance}` / `{preflightProblems}` import braces, fixed by rewording those cells
- `git status --porcelain -- . ':!.planning'` → empty (non-planning drift check clean)
- `git diff --stat d7421c67…HEAD -- . ':!.planning'` → 0 lines (candidateSha still describes the product/instrument bytes at HEAD)

## Deviations from Plan

None — plan executed exactly as written. (The VALIDATION placeholder-probe edit noted above was to satisfy the plan's own verify probe, not a scope change.)

## Known Stubs

None.

## Self-Check: PASSED

- 170-DECISION-Q1.md: FOUND · .planning/REQUIREMENTS.md: FOUND · 170-VALIDATION.md: FOUND
- Commits 8fa84198, f6b2dd43, 5128d811: FOUND on main
