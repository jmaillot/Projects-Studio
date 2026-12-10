# 170 — Owner Decision Q1: The Re-Freeze of the Ordinary-Gate Baseline

**Date:** 2026-12-10
**Plan:** 170-04 (Integrated Qualification — Gate Closure)
**Decision required by:** QUAL-01 names the sealed baseline 3528/3494/0/34, but the integrated candidate observes 3576/3542/0/34 — D-05 explicitly authorizes a re-freeze "at gate time" provided the skip multiset is explained. This record explains it with the measured accounting beside the observed figures.

## Question

Should the ordinary-gate baseline be re-frozen at the candidate's observed figures, and is the accounting for every added test nameable?

## Measured state at decision time

- Candidate: `d7421c6733882569bd1b23b94895f5e13d1dfead` (the gate row's `candidateSha`, pinned in 170-03 task 1).
- Observed quadruple verbatim from the gate row (`170-EVIDENCE-MANIFEST.jsonl`, kind `gate`): **tests 3576 / pass 3542 / fail 0 / skip 34, exit 0**, `allGreen: true`, hygiene `lint` / `formatCheck` / `build` / `test` all `exit 0`, D-06 attestation `EMPTY`. No documented deviation from the predicted figures — observed equals predicted exactly.
- Delta accounting, frozen `c41da990` → candidate, per file (seven deltas sum to exactly +48 in both `tests` and `pass`):

| File | Before | After | Δ |
|------|-------:|------:|--:|
| `test/qualify-gate-tools.test.mjs` | 55 | 84 | +29 |
| `test/qualify-runner.test.mjs` | 16 | 22 | +6 |
| `test/qualify-contrast.test.mjs` | 6 | 12 | +6 |
| `test/qualify-audit.test.mjs` | 9 | 14 | +5 |
| `test/webhook-routes.test.mjs` | 12 | 13 | +1 |
| `test/pass-token.test.mjs` | 9 | 10 | +1 |
| **Total** | | | **+48** |

- Skip multiset: 34 names, digest `7b68e6aaba297a218d50f7e9e25c7c5eec3c3b728d6a085eb53027b36e5be00e` — byte-identical to the sealed 167 gate row's `skipMultisetDigest`. Reconciliation against the sealed 33-name reference (`d5dc5eee…`) is `ok: true`, added 2, removed 1 — the archived 167 allowance (the one retired 89-02 `pg matrix` cell plus the two shape-specific 163-05 cells, `evidence/skip-allowance.txt`) still fits exactly. **No allowance wording change and no owner amendment is required** — contrast 167 Q4, which needed one because its wording was arithmetically false.
- SC3 restatement (honest, measured): `test/qualify-gate-tools.test.mjs` = **84 cases** (84/84 pass, 4.2 s measured at the candidate); the five `test/qualify-*.test.mjs` suites = **145** at the candidate; **122** was the five-suite total at tag `v3.25.9` — recorded here so the correction is auditable rather than a quiet overwrite.

## Options presented

| Option | Route | Effect |
|--------|-------|--------|
| A | Hold 3528/3494 (the sealed figures) | Impossible: +48 legitimate cases from phases 168/169 and the post-167 commits. A "hold" would require deleting cases — exactly the assertion-weakening the house standard forbids. |
| B | Re-freeze at the observed figures with the accounting beside them (the D-05 route) | The row records observed counts plus the re-frozen `{tests,pass,skip}` verbatim; every delta is attributable; the skip multiset is unchanged so the frozen explanation still holds. |
| C | Close on a red/unmeasured gate | Manufactures an unmet qualification requirement from a wording defect; rejected. |

Decision: B — Re-freeze the baseline at **3576 tests / 3542 pass / 0 fail / 34 skipped, exit 0**, with the +48 six-file accounting and the unchanged skip multiset digest recorded beside the observed figures. The re-frozen figures land in `.planning/REQUIREMENTS.md` (QUAL-01 and the house standard) in 170-04 task 2; the stale `122 cases` figure is replaced by the honest 84/145 composition with its `v3.25.9` derivation kept on record.

## Rationale

- Every delta is attributable to a named phase/commit: the +29, +6, +6, +5 instrument cases come from 168 (REVIEW-01..06 coverage) and 169 (hardening and windows coverage); the +1 in `webhook-routes` and `pass-token` are the 169 hardening regression cases. Nothing was deleted to "hold" the baseline.
- The skip multiset did not move (digest identical to the sealed 167 row), so the owner-amended allowance from 167 Q4 still explains it completely — no new owner decision is needed.
- The observed footer is the fact; the frozen text is history. Recording the derivation of `122` (the five-suite total at `v3.25.9`) keeps the correction auditable instead of silently rewriting the milestone's premise.
