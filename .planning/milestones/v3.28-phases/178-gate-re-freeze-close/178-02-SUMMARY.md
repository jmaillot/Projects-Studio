---
phase: 178
plan: 02
subsystem: release-identity-gate
tags: [release-bump, predeclaration, gate-run, honest-negative, owner-authorized-rerun, re-freeze]
requires:
  - 178-01-SUMMARY.md (validator hardened, dispositions terminal, preflight recorded)
  - v3.27-close baseline (3648 / 3614 / 0 / 34, skip digest 7b68e6aa…, candidate da66fe9e…)
provides:
  - coherent 3.28.0 candidate commit cc871c42 (five identity surfaces, fast gate green)
  - committed timestamped predeclaration (quadruple 3654/3620/0/34 + derived digest, pinned candidate)
  - sealed v3.28 skip-multiset reference (34 names, digest 7b68e6aa…) + copy-forward allowance
  - TWO durable kind:"gate" rows at the candidate (row 1 mismatch preserved, row 2 owner-authorized re-run, allGreen) + 8 raw captures + rendered receipts
  - cmp-silent sealed-listing pair across BOTH runs (4,516 files)
  - re-freeze record (D-10): house standard re-frozen to 3654/3620/0/34 at cc871c42 — tag target for 178-03
affects: [178-03 (tag v3.28.0 + docker-publish on the authorized match), 178-04 (closure/diff anchor), /gsd-verify-work]
tech-stack:
  added: []
  patterns: [prediction-before-measurement, candidate-pin-as-bump-commit, single-run binary verdict, owner-authorized re-run, append-only receipt]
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
    - .planning/phases/177-evidence-re-seal-housekeeping/177-evidence/diagnostics/flk03-audit.mjs (owner-authorized one-line lint fix)
decisions:
  - "Candidate = the version-bump commit cc871c42 (bump inside the candidate, D-17); predeclaration committed as its .planning-only child"
  - "D-05 corrected as authorized: derived digest equals the entering 7b68e6aa… — the v3.27 allowance already carried the 89-02→163-05 substitution"
  - "Gate ran once → lint exit 1 → Verdict: mismatch recorded, row durable, no repair (D-07/D-08); owner then authorized fix + exactly ONE re-run, which matched on every axis"
  - "Run-1 evidence preserved via git history (512c104c: raw captures + first twin); on-disk gate-raw/ and twin now hold the re-run's captures"
metrics:
  duration: 45m
  completed: 2026-12-13T08:46:30Z
status: complete
commits: 8
plan_head_before: 94ecf1d81e45cf4c5875a9cecdf1d768baadfeaa
plan_head_after: 7077b249d6e1626f6289c6f76895aa27ee8dbc3b
actuals:
  tokens: 31000
  tasks: 3
  commits: 8
requirements-note: "QUAL-04 remains UNCHECKED — it is the PHASE outcome (gate re-frozen + tag + publish) delivered by 178-02..04. The re-freeze is now authorized by the match verdict; QUAL-04 flips at phase close (178-03)."
---

# Phase 178 Plan 02: Integrated Gate Re-Freeze Summary

Bumped v3.28.0 across the five identity surfaces, committed a method-derived predeclaration pinning the bump commit as candidate, ran the gate exactly once — every suite axis matched but `npm run lint` exited 1, so the predeclared verdict was **mismatch** and execution halted at the owner checkpoint. The owner authorized a one-line lint fix plus exactly ONE re-run, which matched on every axis: **Verdict: match**, house standard re-frozen to 3654 tests / 3620 pass / 0 fail / 34 skipped at candidate `cc871c42`.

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
- Commit `40511cb5` is the candidate's `.planning`-only direct child; `git diff --name-only <CAND> HEAD -- . ':!.planning'` empty at measurement and at every later step.

**Verify:** `PREDICTION_DERIVED_OK 3654 3620 0 34 7b68e6aa cc871c42` → `DECLARATION_OK`.

### Task 3 — gate run 1: mismatch → owner checkpoint; run 2 (authorized): match

**Run 1** (commit `512c104c` records it): preflight `[]`, sealed pre-image (4,516 files), candidate resolved FROM THE PREDECLARATION with all four assertions green. One invocation, exact plan flags. Result: exit 1 with a durable row — lint **exit 1** (`flk03-audit.mjs:206:7 no-useless-assignment`), all other commands exit 0, every suite axis matching (3654/3620/0/34, digest `7b68e6aa…`, D-06 EMPTY, allowance +2/−1, 8 rawDigests). Sealed pair cmp-silent. `Verdict: mismatch` recorded with the attributed cause; STATE → blocked (D-22). No repair, no re-run at that point.

**Owner authorization** (commit `3c91fb01`): `## Owner authorization (re-run)` appended with the verbatim eslint error, the one-line fix (`let parsed = null;` → `let parsed;`), and the explicit go for exactly ONE fresh invocation at the same candidate. Post-fix behavior proof: validator `AUDIT_HUNT_OK` (slots loaded 2/2, isolates 11/11, `reclassified 0`), `hunt.jsonl` sha `7e9f676d…` intact, `npx eslint .` exit 0, `npx prettier --check .` exit 0 — D-08 hygiene proven BEFORE the re-run.

**Run 2** (commit `7077b249` records it): preflight `[]` again, candidate re-read from the predeclaration, non-`.planning` diff candidate→HEAD empty. One authorized invocation. Result: exit 0 — `allGreen: true`, all four commands exit 0, quadruple 3654/3620/0/34, digest `7b68e6aa…`, D-06 EMPTY, allowance +2/−1, 8 rawDigests, `refrozen` mirrors the footer. Sealed pair **cmp-silent across both runs**. `## Verdict (authorized re-run)` appended: **Verdict: match** + D-10 re-freeze record (baseline v3.28 at the candidate; tag target for 178-03, diff anchor for 178-04).

**Evidence preservation:** the instrument re-renders `178-GATE.md` and re-captures `gate-raw/` per run at the same paths. Run-1's receipt and raw captures are durable in git history (`512c104c`); the on-disk twin and captures now hold run-2's bytes (row-2 `rawDigests` match disk). The manifest carries BOTH rows at the candidate — row 1 the preserved mismatch, row 2 the judgment row — exactly as authorized.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] CHANGELOG edit consumed the `## [3.27.0]` heading**
- **Found during:** Task 1 (immediately after the edit, via `grep -n '^## \['`)
- **Issue:** the edit's oldString anchored on the heading line itself, deleting the historical 3.27.0 section heading and leaving its bullets orphaned under 3.28.0.
- **Fix:** re-inserted the exact heading line between the new section and the Phase 171 bullet.
- **Files modified:** `CHANGELOG.md`
- **Commit:** `cc871c42` (fixed before commit; verify `BUMP_OK` green on the committed tree)

**2. [Rule 3 - Blocking] Lint red at the gate (`flk03-audit.mjs:206:7 no-useless-assignment`)**
- **Found during:** Task 3 run 1
- **Issue:** 178-01's hardening introduced a dead `null` initializer; the plan's D-08 invariant (`npx eslint .` before the gate) sat in the plan's invariants but in no task's action steps, so repo-wide lint was never exercised before the one measurement.
- **Fix:** NOT self-fixed — D-08 forbids hot-fix during the gate. Honest negative recorded, owner checkpoint surfaced; owner authorized the one-line fix + one re-run, executed as recorded above.
- **Files modified:** `.planning/.../diagnostics/flk03-audit.mjs` (one line)
- **Commit:** `3c91fb01`

### Intentional omissions

- Task 3's original `<verify>` (expects exactly ONE gate row) was superseded by the owner-authorized second run: all its other checks were re-run green (4+4 captures, cmp-silent pair, rendered-block byte-identity, verdict headings); the row-count check is satisfied in its authorized form (exactly 2 rows at the candidate: preserved mismatch + judgment row).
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
| Run 1 axes vs prediction | MATCH except lint exit 1 → Verdict: mismatch (preserved) |
| Post-fix validator (`AUDIT_HUNT_OK`, 2/2+11/11, `reclassified 0`) + `hunt.jsonl` sha `7e9f676d…` | PASS |
| `npx eslint .` / `npx prettier --check .` before re-run | exit 0 / exit 0 |
| Run 2 axes vs prediction (AXES_ALL_MATCH, `allGreen: true`) | MATCH → **Verdict: match** |
| Sealed listing pair across both runs | cmp-silent (4,516 files) |
| Rendered receipt bytes vs twin | byte-identical (verdict sections appended below only) |
| Non-`.planning` diff candidate→HEAD | empty at measurement and at close |

## Self-Check: PASSED

- Task 1/2 verify OK strings quoted above; run-2 axis judgment `AXES_ALL_MATCH` quoted above.
- All artifacts exist on disk: predeclaration, COVERAGE.md, allowance, sealed 34-name reference, manifest (2 rows), 8 raw captures, receipt + twin, sha pair.
- Commits `cc871c42`, `40511cb5`, `512c104c`, `17662269`, `81ab42fb`, `3c91fb01`, `7077b249` present in `git log main`.
- `git diff --name-only cc871c42891c2a41a2fe0be779f5fff847f4f1d7 HEAD -- . ':!.planning'` empty.
