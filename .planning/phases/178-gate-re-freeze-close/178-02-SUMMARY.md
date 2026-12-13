---
phase: 178
plan: 02
subsystem: release-identity-gate
tags: [release-bump, predeclaration, gate-run, honest-negative, blocked]
requires:
  - 178-01-SUMMARY.md (validator hardened, dispositions terminal, preflight recorded)
  - v3.27-close baseline (3648 / 3614 / 0 / 34, skip digest 7b68e6aa…, candidate da66fe9e…)
provides:
  - coherent 3.28.0 candidate commit cc871c42 (five identity surfaces, fast gate green)
  - committed timestamped predeclaration (quadruple 3654/3620/0/34 + derived digest, pinned candidate)
  - sealed v3.28 skip-multiset reference (34 names, digest 7b68e6aa…) + copy-forward allowance
  - one durable kind:"gate" row + 8 raw captures + rendered receipt + verdict mismatch
  - cmp-silent sealed-listing pair (4,516 files byte-identical)
affects: [owner checkpoint (D-21/D-22), authorized re-run, 178-03 (blocked until owner decision)]
tech-stack:
  added: []
  patterns: [prediction-before-measurement, candidate-pin-as-bump-commit, single-run binary verdict, append-only receipt]
key-files:
  created:
    - .planning/phases/178-gate-re-freeze-close/178-PREDECLARATION.md
    - .planning/phases/178-gate-re-freeze-close/COVERAGE.md
    - .planning/phases/178-gate-re-freeze-close/evidence/skip-allowance.txt
    - .planning/phases/178-gate-re-freeze-close/evidence/skip-reference/skip-multiset-34.txt
    - .planning/phases/178-gate-re-freeze-close/178-GATE.md (+ evidence/178-GATE.rendered.md)
    - .planning/phases/178-gate-re-freeze-close/evidence/178-EVIDENCE-MANIFEST.jsonl
    - .planning/phases/178-gate-re-freeze-close/evidence/gate-raw/cc871c42891c2a41a2fe0be779f5fff847f4f1d7/ (8 captures)
    - .planning/phases/178-gate-re-freeze-close/evidence/sealed-evidence.sha256 / .post.sha256
  modified:
    - package.json, package-lock.json, CHANGELOG.md, test/release-identity.test.mjs
decisions:
  - "Candidate = the version-bump commit cc871c42 (bump inside the candidate, D-17); predeclaration committed as its .planning-only child"
  - "D-05 corrected as authorized: derived digest equals the entering 7b68e6aa… — the v3.27 allowance already carried the 89-02→163-05 substitution"
  - "Gate ran exactly ONCE; lint exit 1 → Verdict: mismatch recorded, row durable, no re-run/no repair (D-07/D-08)"
metrics:
  duration: 17m
  completed: 2026-12-13T08:18:11Z
status: blocked
commits: 3
plan_head_before: 94ecf1d81e45cf4c5875a9cecdf1d768baadfeaa
plan_head_after: 512c104c1c8c63b7e6b669b7a1ff4a81f82da951
actuals:
  tokens: 24000
  tasks: 3
  commits: 3
requirements-note: "QUAL-04 NOT complete — SC1's prediction-before-measurement contract ran and matched on every suite axis, but the binary verdict is mismatch (lint hygiene exit 1, D-08). The plan's honest-negative branch (success criteria OR-arm) is satisfied; the re-freeze is NOT authorized. QUAL-04 flips only at phase close after an owner decision."
---

# Phase 178 Plan 02: Integrated Gate Re-Freeze Summary — HONEST NEGATIVE (mismatch)

Bumped v3.28.0 across the five identity surfaces, committed a method-derived predeclaration pinning the bump commit as candidate, ran the gate exactly once — every suite axis matched the prediction, but `npm run lint` exited 1, so the predeclared binary verdict is **mismatch**. Execution halted at the owner checkpoint (D-07/D-08/D-22); no tag, no publish, no 178-03/178-04 work.

## What Was Done

### Task 1 — five-surface v3.28.0 bump (tracer, commit `cc871c42`)

`npm version 3.28.0 --no-git-tag-version` (package.json + both lockfile fields atomically), identity-test literal `'3.27.0'`→`'3.28.0'` plus the append-only reason clause `; v3.28.0 closes the v3.28 Zero Open milestone (phases 176–178: …)`, and a new `## [3.28.0] — 2026-12-13 — …` CHANGELOG section (one bullet per phase, zero relative links).

**Execution deviation caught and fixed before commit (Rule 1):** the first CHANGELOG edit consumed the `## [3.27.0]` heading (oldString anchored on the heading itself). Detected immediately via `grep -n '^## \['` and re-inserted before the commit — historical sections intact.

**Tracer verify:** `BUMP_OK` — identity test 2/2 green pre- and post-commit, all four version surfaces `3.28.0`, commit touches exactly the four files, zero `](` links in the new section.

### Task 2 — derived predeclaration, pinned candidate (commit `40511cb5`)

- Step 0 pin: `CAND=cc871c42891c2a41a2fe0be779f5fff847f4f1d7` (the task-1 bump commit, HEAD at authoring), verified commit-type / subject / package.json 3.28.0 / first CHANGELOG heading 3.28.0.
- Delta since 177 close `8e53d6d2`: exactly `test/release-identity.test.mjs`.
- Per-file measured counts: pass-token 21 (skipped 0), eslint-config 4 (skipped 0), release-identity 2 (skipped 0) — all match the recorded figures.
- Quadruple derived: 3648+6 = **3654 / 3620 / 0 / 34**; agrees with `176-SUITE-RECORD.md`'s sealed post-176 observation — no attribution halt.
- Skip multiset derived from code (sealed 33-name reference + the three byte-identical ± allowance lines, `Array.prototype.sort()`, sha256 over `name+"\n"`): 34 names → **`7b68e6aa…`, numerically identical to the entering digest**. D-05's corrected premise recorded in the predeclaration with the derivation commands. Sealed as `evidence/skip-reference/skip-multiset-34.txt`; historical 33-name file untouched.
- `evidence/skip-allowance.txt`: three ± lines byte-identical to the archived 175 allowance (diff-verified empty), `#` header re-pointed to 178 with the bounded byte-identity claim only.
- `COVERAGE.md`: no-external-API declaration (`detected: false`).
- Commit `40511cb5` is the candidate's `.planning`-only direct child; `git diff --name-only <CAND> HEAD -- . ':!.planning'` empty.

**Verify:** `PREDICTION_DERIVED_OK 3654 3620 0 34 7b68e6aa cc871c42` → `DECLARATION_OK`.

### Task 3 — one gate run, honest negative (commit `512c104c`)

- Preflight: `preflightProblems()` = `[]`, env clean (`DB_URL`/`MINIO_*`/trace vars unset, `NODE_OPTIONS` unset), porcelain dirty paths only under `.planning/`, milestones clean.
- Sealed listing pre-image: 4,516 files under `.planning/milestones`, LC_ALL=C sorted.
- Candidate resolved FROM THE PREDECLARATION (never HEAD); all four assertions green (commit type, 3.28.0, ancestor, non-`.planning` diff empty).
- Instrument invoked ONCE with the plan's exact flags, unchanged, no `--allow-archive-write`.
- **Result: exit 1 with a durable row.** `commandExitCodes`: lint **1**, formatCheck 0, build 0, test 0 → `allGreen: false`. Quadruple **3654/3620/0/34** (matches), digest `7b68e6aa…` (matches), allowance +2/−1 (reconciled), D-06 EMPTY, 8 rawDigests, `refrozen` mirrors the footer.
- Sealed pair: **cmp-silent** (4,516 files byte-identical before/after).
- Receipt rendered to `178-GATE.md`, copied to `evidence/178-GATE.rendered.md` pre-append; verdict appended below the rendered block: `Verdict: mismatch` with the attributed cause.

**Attributed cause:** exactly one eslint error — `flk03-audit.mjs:206:7 no-useless-assignment` (the dead `null` initializer overwritten by the following try/catch; line shape introduced by 178-01's hardening `b18ba51c`). The D-08 invariant "`npx eslint .` must pass before the gate" was not exercised in 178-01's verify, which ran the validator on fixtures but never the repo-wide lint.

**Disposition per the predeclared enum:** no re-run, no repair, no byte moved. `178-GATE.md` § Verdict records the honest negative; `STATE.md` → `status: blocked`, `stopped_at: Phase 178 gate mismatch — owner checkpoint` (D-22). Task 3's `<verify>` was NOT run to green — its `fails_when` explicitly treats a mismatch verdict as a stop, not a completed plan.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] CHANGELOG edit consumed the `## [3.27.0]` heading**
- **Found during:** Task 1 (immediately after the edit, via `grep -n '^## \['`)
- **Issue:** the edit's oldString anchored on the heading line itself, deleting the historical 3.27.0 section heading and leaving its bullets orphaned under 3.28.0.
- **Fix:** re-inserted the exact heading line between the new section and the Phase 171 bullet.
- **Files modified:** `CHANGELOG.md`
- **Commit:** `cc871c42` (fixed before commit; verify `BUMP_OK` green on the committed tree)

### Process misses recorded honestly (not auto-fixed)

- The plan's D-08 hygiene precondition (`npx eslint .` / `npx prettier --check .` before the gate) appears in the plan's critical invariants but in NO task's action steps, so no task executed it; 178-01's hardening introduced the lint error and it surfaced only inside the gate — the milestone's one measurement. This is the direct cause of the mismatch and belongs to the owner's resume decision.

### Intentional omissions

- `gsd_run state.advance-plan` / `roadmap.update-plan-progress` were NOT run: the plan halted on the mismatch branch — advancing the pointer or marking plan progress in ROADMAP would forge a completed state. D-22 keeps the phase not-complete; the orchestrator re-drives after the owner decision.
- `requirements.mark-complete QUAL-04` NOT run — QUAL-04 is the phase outcome, not delivered (see requirements-note).

## Authentication Gates

None.

## Known Stubs

None — no code paths stubbed; no product bytes moved beyond the candidate bump.

## Threat Flags

None — no new network endpoints, auth paths, or trust-boundary surface. Zero installs (T-178-SC honored: lockfile delta is the two version fields only).

## Verification Summary

| Probe | Result |
|-------|--------|
| Task 1 `BUMP_OK` (identity 2/2, four surfaces 3.28.0, exact file set, zero links) | PASS |
| Task 2 `PREDICTION_DERIVED_OK 3654 3620 0 34 7b68e6aa cc871c42` → `DECLARATION_OK` | PASS |
| Task 3 gate row quadruple/digest/allowance/D-06/rawDigests/refrozen vs prediction | MATCH (all axes) |
| Task 3 hygiene `commandExitCodes.lint` | **1 → allGreen false → Verdict: mismatch** |
| Sealed listing pair `cmp` | silent (4,516 files byte-identical) |
| Rendered receipt bytes vs `178-GATE.rendered.md` | byte-identical (verdict appended below only) |

## Self-Check: PASSED

- Task 1/2 verify OK strings quoted above; task 3 halted per the predeclared enum (its verify's mismatch branch is a stop by design).
- All artifacts exist on disk: predeclaration, COVERAGE.md, allowance, sealed 34-name reference, manifest row, 8 raw captures, receipt + rendered twin, sha pair.
- Commits `cc871c42`, `40511cb5`, `512c104c` present in `git log main`.
- `git diff --name-only cc871c42891c2a41a2fe0be779f5fff847f4f1d7 HEAD -- . ':!.planning'` empty at measurement and at SUMMARY time.
