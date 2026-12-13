---
phase: 178
plan: 04
subsystem: release-publish
tags: [closure-record, docker-publish, publish-verdict, byte-freedom-attestation, tag-integrity, audit-open, v3.28.0, milestone-close]
requires:
  - 178-03-SUMMARY.md (v3.28.0 tagged on the measured candidate cc871c42 and pushed; publish verdict pending)
  - evidence/178-EVIDENCE-MANIFEST.jsonl (the gate row of judgment: candidateSha, final quadruple)
  - 178-PREDECLARATION.md (the candidate: pin and the predicted quadruple)
provides:
  - verbatim docker-publish verdict recorded in 178-GATE.md § Publish record (run 49090966843: docker-publish success, run-conclusion failure disclosed) + owner disposition Accept as-is
  - .planning/v3.28-CLOSURE-RECORD.md (D-23) — measurement log, 9/9 per-requirement disposition, tag facts, publish record with disclosure
  - ROADMAP closed (Phase 178 checked, 4/4 plans complete, Complete 2026-12-13) and STATE closed (status complete, 3/3 phases, 14/14 plans, milestone closed)
  - byte-freedom attestation: zero non-.planning diff and zero non-.planning commits candidate→HEAD; tag integrity re-proved (annotated, unique, gh-identical, describe-exact); audit-open empty by count
affects: [/gsd-complete-milestone, /gsd-verify-work 178]
tech-stack:
  added: []
  patterns: [verdict-selected-by-headBranch-never-recency, honest-negative-recorded-not-smoothed, owner-disposition-appended-not-plan-rewritten, count-based-attestation-with-verbatim-outputs]
key-files:
  created:
    - .planning/v3.28-CLOSURE-RECORD.md
    - .planning/phases/178-gate-re-freeze-close/178-04-SUMMARY.md
  modified:
    - .planning/phases/178-gate-re-freeze-close/178-GATE.md
    - .planning/ROADMAP.md
    - .planning/STATE.md
key-decisions:
  - "Owner disposition 2026-12-13: Accept as-is — docker-publish success = image shipped; run-conclusion failure disclosed (build-job lint on the tagged tree predating .planning-only fix 3c91fb01); tag stands; no new release, no ci.yml change"
  - "Publish verdict recorded verbatim in 178-GATE.md (run 49090966843, selected by headBranch == v3.28.0, never recency) — pending marker replaced with a pointer, never edited in place"
  - "SC3 amended in the record text only: docker_publish success (image published) + build-job lint failure disclosed — the closed plan file untouched"
  - "Task-1 verify run verbatim (fails exactly at the run-conclusion clause) THEN an amended verify reflecting the disposition — both outputs recorded, no green forged"
metrics:
  duration: 39m
  completed: 2026-12-13T09:52:15Z
status: complete
commits: 4
plan_head_before: 2172a67e1f7d2e72262331fbb4068280817d26eb
plan_head_after: 11ace54f9e1ea0344a5f23fa717f2934e067ea18
actuals:
  tokens: 9500
  tasks: 3
  commits: 4
requirements-completed: [QUAL-04]
---

# Phase 178 Plan 04: Publish Verdict, Closure Record & Milestone Close Summary

**The v3.28 publish verdict recorded verbatim (docker-publish `success` — image `ghcr.io/jmaillot/projects-studio` shipped — with the tag-run's build-job lint failure disclosed and owner-accepted), the D-23 closure record written, ROADMAP/STATE closed at 3/3 phases and 14/14 plans, and byte-freedom proven: zero non-`.planning` bytes after candidate `cc871c42891c2a41a2fe0be779f5fff847f4f1d7`, which tag `v3.28.0` still names exactly.**

## Performance

- **Duration:** 39 min (09:13:48Z → 09:52:15Z, including the ~12-min CI wait and the owner checkpoint round-trip)
- **Started:** 2026-12-13T09:13:48Z
- **Completed:** 2026-12-13T09:52:15Z
- **Tasks:** 3
- **Files modified:** 5 (2 created, 3 modified)

## Accomplishments

- **Task 1 (tracer, `60fca27`-family: `60f8ca27` + `d14748b5`)** — The tag-triggered CI run located by `headBranch == "v3.28.0"` (exactly ONE such entry in `gh run list --limit 10`; the siblings are `main` branch runs that publish nothing): **run 49090966843**, conclusion **`failure`** — with the **`docker-publish` job `success`** (image `ghcr.io/jmaillot/projects-studio` built and pushed, 09:09:39Z → 09:11:13Z) and the `build` job `failure` (`npm run lint` exit 1 on the TAGGED tree: `flk03-audit.mjs:206 no-useless-assignment` — the authorized fix `3c91fb01` is a `.planning`-only commit AFTER the candidate). Recorded verbatim in `178-GATE.md` § Publish record; pending marker replaced with a pointer; STATE set blocked per D-22; execution stopped at the owner checkpoint. Owner disposition **Accept as-is** (2026-12-13) appended verbatim; `.planning/v3.28-CLOSURE-RECORD.md` written (D-23): measurement log (predicted == observed on every axis incl. digest `7b68e6aa…` and D-06 EMPTY), 9/9 per-requirement disposition with the D-23 `5/5` reconciliation note, tag facts (`334d1c93` → `cc871c42`, annotated), publish record with the disclosure.
- **Task 2 (`11ace54f`)** — ROADMAP closed: Phase 178 checkbox checked `(completed 2026-12-13)`, `**Plans**: 4/4 plans complete` with one terse line per plan, progress row `| 178. Gate Re-Freeze & Close | 4/4 | Complete | 2026-12-13 |`. STATE closed: `status: complete`, `stopped_at: milestone closed`, `completed_phases: 3`, `completed_plans: 14` / `total_plans: 14`, phase row `Complete`, progress bar `3/3 · 14/14 — CLOSED`, session continuity next action `/gsd-complete-milestone`; § Entering Baseline (v3.28 close) preserved byte-identically. REQUIREMENTS verified already 9/9 (QUAL-04 checked by 178-03 — confirmed, not assumed; no flip needed). Plan verify `ROADMAP_STATE_CLOSED` green.
- **Task 3 (this commit)** — The closing attestation, commands with verbatim outputs below: byte freedom, tag integrity, audit-open emptiness, working-tree state, predeclaration never rewritten. Tag `v3.28.0` and candidate `cc871c42891c2a41a2fe0be779f5fff847f4f1d7` carried in this file per the verify contract.

## Task Commits

1. **Task 1: Capture the docker-publish verdict (tracer — honest-negative stop)** - `60f8ca27` (docs)
2. **Task 1 completion: owner disposition + closure record** - `d14748b5` (docs)
3. **Task 2: Close ROADMAP and STATE** - `11ace54f` (docs)
4. **Task 3: Byte-freedom attestation (this SUMMARY)** - see Task Commits below (docs)

## The closing attestation (commands + verbatim outputs)

`CAND = cc871c42891c2a41a2fe0be779f5fff847f4f1d7` — the last `kind:"gate"` row's `candidateSha` in `evidence/178-EVIDENCE-MANIFEST.jsonl`, asserted equal to `178-PREDECLARATION.md`'s `candidate:` line (one value, two records — verified in task 2's verify chain, clause 7 `ok`).

### 1. Byte freedom after the freeze

```
$ git diff --name-only cc871c42891c2a41a2fe0be779f5fff847f4f1d7 HEAD -- . ':!.planning'
(no output — exit 0)
$ git log --oneline cc871c42891c2a41a2fe0be779f5fff847f4f1d7..HEAD -- . ':!.planning'
(no output — exit 0)
```

**Zero non-`.planning` diff and zero non-`.planning` commits between the measured candidate and HEAD** — no product, test or lint-config byte moved after the freeze.

### 2. Tag integrity, re-proved at the close

```
$ git rev-parse v3.28.0
334d1c93fe0f75c8898926a2e4d59f9cb72b57c4
$ git rev-parse v3.28.0^{commit}
cc871c42891c2a41a2fe0be779f5fff847f4f1d7        <- equals CAND exactly
$ git cat-file -t v3.28.0
tag                                             <- annotated
$ git tag --list 'v3.28*'
v3.28.0                                         <- exactly one
$ git ls-remote --tags origin v3.28.0
334d1c93fe0f75c8898926a2e4d59f9cb72b57c4	refs/tags/v3.28.0   <- remote == local tag object
$ git describe --tags --exact-match cc871c42891c2a41a2fe0be779f5fff847f4f1d7
v3.28.0                                         <- exact-match names the tag
```

### 3. Audit-open emptiness, swept fresh (not quoted)

Every path verified tracked via `git ls-files` before reading (all four returned their own path — read from the tracked, current locations):

```
$ sed -n '2p' .planning/milestones/v3.24-phases/167-integrated-qualification-ledger-closure/167-DISPOSITION-LEDGER.md
(blank at line 2 — see the recorded contradiction below)
$ grep -n 'TERMINAL' (same file) -> 3:**Status:** TERMINAL for all eight tracked items. …
$ grep -nE '^(open|total):' .planning/milestones/v3.27-phases/175-integrated-gate-re-freeze-release/175-REVIEW-DISPOSITION.md
61:open: 0
62:total: 11
$ grep -cE '\*\*open\*\*|acknowledged-open' .planning/phases/177-evidence-re-seal-housekeeping/177-REVIEW-DISPOSITION.md
0
$ grep -c '^- \[x\]' .planning/REQUIREMENTS.md
9
$ grep -n '^- \[ \]' .planning/REQUIREMENTS.md
(no output — zero unchecked)
```

**167 TERMINAL (eight tracked items), 175 `open: 0` / `total: 11`, 177 zero open rows, REQUIREMENTS 9/9 with nothing unchecked — audit-open is empty by count at the close.**

### 4. Working-tree state

```
$ git status --porcelain
 M .planning/config.json
$ git status --porcelain .planning/milestones/
(no output — exit 0)
```

Dirty paths: only `.planning/config.json` — the orchestrator's `_auto_chain_active` toggle, deliberately left uncommitted (established precedent). The sealed archive (`.planning/milestones/`) is untouched. Zero dirty paths outside `.planning/`.

### 5. Predeclaration never rewritten

```
$ git log --oneline --diff-filter=M -- .planning/phases/178-gate-re-freeze-close/178-PREDECLARATION.md
(no output — exit 0)   count: 0 modifying commits
```

### Contradictions recorded (not smoothed)

1. **167 ledger citation off-by-one (pre-existing, recorded here):** `178-PREFLIGHT.md` § SC4 and `178-GATE.md` § SC4 quote `sed -n '2p'` as the command producing the TERMINAL status line — the status line actually sits at **line 3** (line 2 is blank; re-grepped at the close: `3:**Status:** TERMINAL for all eight tracked items…`). The verdict itself holds unchanged; only the cited line number in those earlier transcripts is off. This file records the discrepancy; the earlier records are append-only context and were not edited.
2. **Gate hygiene axis vs the tagged tree (owner-adjudicated):** the gate row's `commandExitCodes.lint: 0` was measured on the working tree (carrying fix `3c91fb01`), not the candidate tree — which fails `npm run lint` on CI (run 49090966843, `build` job). Disclosed in `178-GATE.md` § Publish record and `v3.28-CLOSURE-RECORD.md`; owner disposition **Accept as-is**. The quadruple/digest/D-06 evidence is unaffected (test bytes identical).

## Verification results

- Task 1 `<verify>` run VERBATIM: fails exactly at its `r.conclusion !== "success"` clause (live re-fetch: `Error: run conclusion failure`) — the honest negative, as designed. Task 1's acceptance wording ("run conclusion `success`") is amended by the owner disposition in the record text, never in the closed plan file.
- Amended verify (owner disposition): `PUBLISH_OK_AMENDED docker-publish=success run-conclusion=failure(disclosed)` + `CLOSURE_OK_AMENDED 3654 3620 0 34` — run id, GATE § Publish record, closure-record frontmatter keys, candidate, quadruple and 9/9 all verified.
- Task 2 `<verify>`: `CLOSE_RECORDS_OK 14` + `ROADMAP_STATE_CLOSED` (one fix during the gate: the progress row's column padding broke the exact `Complete |` pattern — aligned to the verify's exact form, recorded as a deviation below).
- Task 3 `<verify>`: run after this file — output appended in Self-Check below.

## Decisions Made

- **Owner: Accept as-is** (2026-12-13) — see verbatim rationale in `178-GATE.md` § Owner disposition; SC3 amended in record text only.
- Closure record written only after the disposition (never claimed `docker_publish: success` while the verdict was pending adjudication).
- Session-continuity next action set to `/gsd-complete-milestone` (owner's preferred route over the plan's `/gsd-verify-work 178` default).

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Progress-row column padding broke the task-2 verify's exact-match pattern**
- **Found during:** Task 2 (close ROADMAP and STATE)
- **Issue:** Wrote the row in the table's padded style (`Complete    |`, matching rows 176/177); the plan verify greps `^| 178\. Gate Re-Freeze & Close | 4/4 | Complete |` — single space, exact.
- **Fix:** Re-aligned the row to `| 178. Gate Re-Freeze & Close | 4/4 | Complete | 2026-12-13 |`.
- **Files modified:** `.planning/ROADMAP.md`
- **Verification:** Full task-2 verify chain re-run → `CLOSE_RECORDS_OK 14` + `ROADMAP_STATE_CLOSED`
- **Committed in:** `11ace54f`

**Total deviations:** 1 auto-fixed (Rule 1 formatting-for-verify). **Impact on plan:** none — cosmetic alignment to the verify contract.

**Designed stop (not a deviation):** Task 1's step-6 failure path executed as written (STATE → blocked, stop before task 2, owner checkpoint) until the owner's Accept-as-is disposition resumed the plan.

## Issues Encountered

- The tag-triggered CI run concluded `failure` despite the docker-publish job succeeding — root cause proven (tag predates the `.planning`-only lint fix), disclosed, owner-adjudicated Accept-as-is. Full transcript in `178-GATE.md` § Publish record.
- The 167-ledger TERMINAL citation off-by-one in the preflight/GATE transcripts (line 3, not line 2) — recorded under Contradictions above.

## User Setup Required

None — no external service configuration required.

## Next Phase Readiness

- **Milestone v3.28 Zero Open is closed:** 3/3 phases, 14/14 plans, QUAL-04 (the last requirement) Complete, `v3.28.0` published (`ghcr.io/jmaillot/projects-studio`), audit-open structurally empty, and nothing may move bytes after candidate `cc871c42891c2a41a2fe0be779f5fff847f4f1d7` — attested above.
- Next: `/gsd-complete-milestone` (archive v3.28, prepare the next milestone). Optional first: `/gsd-verify-work 178`.

---
*Phase: 178-gate-re-freeze-close*
*Completed: 2026-12-13*

## Self-Check: PASSED

- All created files exist on disk (`v3.28-CLOSURE-RECORD.md`, `178-04-SUMMARY.md`) and all modified files present (`178-GATE.md`, `ROADMAP.md`, `STATE.md`) — `[ -f ]` verified.
- All task commits exist in history: `60f8ca27`, `d14748b5`, `11ace54f` (+ this SUMMARY's commit).
- STATE reads `status: complete`; run id `49090966843` present verbatim in both `178-GATE.md` and `v3.28-CLOSURE-RECORD.md`.
- Task 3 `<verify>` re-run after this file existed: **FREEZE_ATTESTED_OK** (zero non-`.planning` diff/commits candidate→HEAD; tag annotated, unique, gh-identical, describe-exact on `cc871c42891c2a41a2fe0be779f5fff847f4f1d7`; 167 TERMINAL, 175 `open: 0`, 177 zero open rows, REQUIREMENTS 9/9 / 0 unchecked; dirty paths only under `.planning/`; predeclaration 0 modifying commits; SUMMARY carries tag name + candidate).

