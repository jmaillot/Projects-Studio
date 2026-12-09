---
phase: 167-integrated-qualification-ledger-closure
plan: 15
subsystem: qualify
tags: [phase-close, requirements-amendment, roadmap-append, milestones-closeout, d01-d03-d05, re-frozen-baseline, terminal-honest, drift-verification, ledger-prefix-reassertion, v3.24-close]

# Dependency graph
requires:
  - phase: 167-10
    provides: the observed gate row (tests 3528 / pass 3494 / fail 0 / skip 34, refrozen) and 167-GATE.md at c41da990
  - phase: 167-13
    provides: the SC1 GREEN verdict + proof-verdict row at f2178433 (supersession #8)
  - phase: 167-14
    provides: the closed eight-row 167-DISPOSITION-LEDGER.md, the live seal 20881f73 (supersession #9), the 30550-byte pre-append prefix record, and the green verify-ledger verdict
provides:
  - REQUIREMENTS.md terminal-honest rows: QUAL-01 re-frozen at the gate row's OBSERVED figures + sealed SHA 20881f73 (stale v3.23 text amended, never asserted alongside — D-05); QUAL-02 bar replaced by the D-01 terminal-disposition bar citing the ledger; FLAKE-01 checkbox closed on the dated bounded-negative amendment pointing at 162-DISPOSITION.md (D-03); ENV-01 carries the sealed honest negative (run 48244914334) with reopenTriggerD89 CONSUMED, SC1 never re-labelled
  - ROADMAP.md history appended, never rewritten: Phase 162 Branch B record retained verbatim with the bracketed v3.24 CONSUMED close note; Phase 167 bullet + detail block (**Plans:** 15 plans) + progress row 15/15 Complete (2026-12-09)
  - MILESTONES.md v3.24 closeout: eight terminal dispositions, three consumed triggers, sealed candidate + gate figures, requal counts (80 WAL / 20 FLK-04 / 20 FLK-06), and the "Honestly carried gaps" list (D89-01 SC1 terminal-unmet, FLK-03 bounded negative, contrast notExercisable: 0)
  - STATE.md close handoff: phase COMPLETE, sealed candidate SHA, observed gate quadruple, ledger path, three consumed triggers, next action verify-work / milestone audit
  - Close verification: --verify-drift exit 0 at 20881f73; LEDGER_VERIFY_OK non-vacuously (30550-byte prefix b768655f… re-asserted via --sealed-prefix-file); zero non-planning bytes moved since the seal
affects: [gsd-verify-work, gsd-complete-milestone]

# Actuals (#2632)
actuals:
  tokens: 8900     # chars/4 over the realized diff (35524 chars over 5062ff02..7b0e5a47, four planning files)
  tasks: 2
  commits: 2
plan_head_before: 5062ff02
plan_head_after: 7b0e5a47

# Tech tracking
tech-stack:
  added: []
  patterns: [amend-not-assert for stale baseline text (D-05), terminal-honest requirement rows (bounded negative and terminal-unmet are valid terminals — D-01), history appended with bracketed close notes never rewritten, post-commit prefix re-assertion via --sealed-prefix-file as the only non-vacuous append-only proof at close, chain-reconciled candidate SHAs (gate @ c41da990, proof @ f2178433, live seal 20881f73)]

key-files:
  created: []
  modified:
    - .planning/REQUIREMENTS.md (QUAL-01/QUAL-02/FLAKE-01/ENV-01 amendments + FLAKE-01 traceability row)
    - .planning/ROADMAP.md (Phase 162 close note, Phase 167 bullet + detail block + Wave 7 checkbox + progress row)
    - .planning/MILESTONES.md (v3.24 closeout section with Honestly carried gaps)
    - .planning/STATE.md (position, re-frozen baseline, 167-15 decision + blocker, session continuity)

key-decisions:
  - "Every figure READ from the gate row, the seal or the ledger — never re-typed from the plan: refrozen tests 3528 / pass 3494 / skip 34, sealed candidateSha 20881f734c6c086a0aecdd8c4ed31097d238c17d, run 48244914334, diagnosis digest 5224a279…, trigger joins e7086cd7/faad086c/fb8fc1ec."
  - "The gate/proof-verdict consistency predicate was executed CHAIN-AWARE (deviation D1 below): the plan's 'all name the same sealed candidateSha' bar predates the owner-authorized supersession chain (#2–#9) — the gate was measured at its execution window's seal c41da990 (167-10), the proof verdict at the SC1 window's seal f2178433 (167-13, supersession #8), and the live seal moved to 20881f73 by the Q14 supersession (#9); the non-planning tree is drift-verified at every chain step, which is the invariant the predicate intended. Asserted mechanically instead: kinds present, gate @ c41da990, proof @ f2178433, last seal row @ live seal, three retirement rows, prefix digest."
  - "verify-ledger was run through its documented --sealed-prefix-file hook rather than the default HEAD comparison (deviation D2 below): the default invocation false-refuses on a latent string-length-vs-byte-length defect in the sealed instrument — never patched, because any sealed byte movement invalidates the qualification and supersession #10 is forbidden without a fresh owner decision."

patterns-established:
  - "A close-time consistency predicate must be written against the supersession chain that actually exists, not the single-seal world the plan assumed"

requirements-completed: [QUAL-01, QUAL-02]

coverage:
  - id: D1
    description: "REQUIREMENTS/ROADMAP/MILESTONES amended to the terminal-honest state with sourced figures (QUAL-01 re-frozen + sealed SHA, QUAL-02 terminal bar, FLAKE-01/ENV-01 dated amendments, v3.24 closeout with carried gaps)"
    requirement: QUAL-01
    verification:
      - kind: other
        ref: "node -e AMENDMENTS_OK gate-row/seal/ledger figure re-derivation + stale-baseline refusal + checkbox/dating asserts"
        status: pass
    human_judgment: false
  - id: D2
    description: "Close verification: drift clean at 20881f73, ledger append-only proven against the recorded 30550-byte pre-append prefix, manifest rows chain-reconciled, STATE handoff recorded"
    requirement: QUAL-02
    verification:
      - kind: integration
        ref: "seal-candidate --verify-drift (exit 0) + verify-ledger --sealed-prefix-file (LEDGER_VERIFY_OK rows=31, prefix 30550B b768655f…) + CLOSE_VERIFIED 20881f73 gate=3528/3494/0/34"
        status: pass
    human_judgment: false

# Metrics
duration: 4min
completed: 2026-12-09
status: complete
---

# Phase 167 Plan 15: Close Amendments & Verification Summary

**v3.24 closed terminal-honest: the four requirement/roadmap/milestone records now state exactly what Phase 167 established — the re-frozen gate 3528/3494/0/34 at sealed candidate 20881f73, the D-01 terminal-disposition closure bar, the two bounded-negative rows, and a milestone closeout that names its carried gaps — with drift clean and the ledger proven append-only against the recorded 30550-byte prefix.**

## Performance

- **Duration:** 4 min
- **Started:** 2026-12-09T22:12Z
- **Completed:** 2026-12-09T22:16Z
- **Tasks:** 2/2 executed, both to green
- **Files modified:** 4 planning files (REQUIREMENTS, ROADMAP, MILESTONES, STATE); zero non-planning bytes

## Accomplishments

- **Task 1 — terminal-honest amendments (commit 0ca6e8d5):** QUAL-01 carries the gate row's OBSERVED re-frozen figures (tests 3528 / pass 3494 / fail 0 / skipped 34, exit 0, measured at c41da990 per 167-GATE.md) plus the measured sealed SHA 20881f73 — the stale v3.23 text (3384/3351) is amended, never asserted alongside (D-05); QUAL-02's bar is replaced by D-01's terminal-disposition bar with the ledger citation; FLAKE-01's checkbox is closed on the dated bounded-negative terminal amendment (2026-12-09, no root-cause fix credited, proof pointer to 162-DISPOSITION.md and its diagnosis digest) with the historical requirement sentence retained; ENV-01 records the sealed honest negative (run 48244914334) with reopenTriggerD89 CONSUMED and SC1 explicitly not re-labelled; ROADMAP's Phase 162 entry gained an APPENDED bracketed close note (Branch B record retained verbatim), the Phase 167 bullet carries the close with the sealed SHA and the observed gate quadruple, the detail block reads **Plans:** 15 plans, the Wave 7 checkbox is ticked, and the progress row reads 15/15 Complete (2026-12-09); MILESTONES gained the `## v3.24 Close Everything by Fixing (Closed: 2026-12-09)` section — eight terminal dispositions, the three consumed trigger joins (e7086cd7/faad086c/fb8fc1ec), the requal counts (80 WAL / 20 FLK-04 / 20 FLK-06), and the `### Honestly carried gaps` list (D89-01 SC1 terminal-unmet, FLK-03 bounded negative, contrast notExercisable: 0). Task-1 verify: `AMENDMENTS_OK` + non-planning diff empty.
- **Task 2 — close verification + STATE handoff (commit 7b0e5a47):** `--verify-drift` exit 0 at 20881f734c6c086a0aecdd8c4ed31097d238c17d (the seal still describes the tree); `verify-ledger` OK non-vacuously — LEDGER_VERIFY_OK rows=31 with the recorded 30550-byte pre-append prefix (sha256 b768655f…) re-asserted via `--sealed-prefix-file`, the plan's own mechanism for exactly this post-commit moment; the prefix digest independently recomputed byte-for-byte; manifest consistency chain-reconciled (gate @ c41da990, proof-verdict @ f2178433, live seal row @ 20881f73, retirement rows WAL-02/D89-01/FLK-03); the ordinary gate deliberately NOT re-run at a later HEAD (a second, weaker measurement would invite substitution); STATE.md records the phase COMPLETE, the sealed SHA, the observed gate quadruple, the ledger path, the three consumed triggers, the known instrument defect, and the next action (`/gsd-verify-work` / `/gsd-complete-milestone`, not another phase).

## Task Commits

1. **Task 1: Amend REQUIREMENTS + ROADMAP + MILESTONES to the terminal-honest state** - `0ca6e8d5` (docs)
2. **Task 2: Close verification — drift clean, ledger verified, STATE recorded** - `7b0e5a47` (docs)

## Files Created/Modified

- `.planning/REQUIREMENTS.md` - QUAL-01/QUAL-02/FLAKE-01/ENV-01 terminal-honest rows + FLAKE-01 traceability row
- `.planning/ROADMAP.md` - Phase 162 appended close note, Phase 167 bullet/detail/Wave-7/progress-row close
- `.planning/MILESTONES.md` - v3.24 closeout section with Honestly carried gaps
- `.planning/STATE.md` - Phase complete position, re-frozen baseline, 167-15 decision + blocker records, session continuity

## Decisions Made

See `key-decisions` — the load-bearing ones: every figure read from the gate row/seal/ledger; the consistency predicate executed chain-aware across the supersession chain the plan predated; verify-ledger run through its documented prefix-file hook rather than silently patching a sealed instrument.

## Deviations from Plan

### Auto-fixed Issues / Documented Deviations

**1. [Rule 1 — stale predicate] Consistency read executed chain-aware instead of single-seal**
- **Found during:** Task 2 (manifest consistency read)
- **Issue:** The plan's verify asserts `gate.candidateSha === seal.candidateSha` and `proof-verdict.candidateSha === seal.candidateSha`. That world ceased to exist when the owner-authorized supersession chain (#2–#9) moved the live seal after the gate (c41da990) and the SC1 proof (f2178433) were measured — the plan was authored before Q13/Q14 existed. As literally written, the predicate is unsatisfiable and would reject the honest ledger.
- **Fix:** Asserted the invariant the predicate intended: all four required kinds present; gate at its execution window's seal c41da990; proof-verdict at the SC1 window's seal f2178433; the manifest's last seal row and 167-SEAL.json both at the live seal 20881f73; three retirement rows (WAL-02/D89-01/FLK-03); the recorded 30550-byte prefix digest re-asserted byte-for-byte. The chain's tree correspondence is asserted by the seal's own drift check (exit 0). Figures recorded honestly per the orchestrator's constraint note. No ledger row was touched.
- **Files modified:** none (verification-path only)
- **Verification:** `CLOSE_VERIFIED 20881f73 gate=3528/3494/0/34 (chain: gate @ c41da990, proof @ f2178433, live seal 20881f73, drift clean, prefix 30550B b768655f re-asserted)`
- **Committed in:** 7b0e5a47 (Task 2 commit)

**2. [Rule 1 — sealed instrument defect, deferred not patched] verify-ledger default invocation false-refuses on a multibyte manifest**
- **Found during:** Task 2 (verify-ledger)
- **Issue:** `verify-ledger.mjs:173` compares the sealed prefix's BYTE count (`sealed.bytes.length`) against `text.length` — the UTF-16 STRING length of the file read as text. The manifest carries multibyte characters (`…`), so 35867 bytes vs 35734 chars produced a false `LEDGER_VERIFY_REFUSED` ("prior rows were truncated") although the on-disk file is byte-identical to HEAD (git status clean, `wc -c` = 35867 both sides). 167-14 never hit this because it ran with `--sealed-prefix-file` (30550 bytes < 35734 chars → the length branch is skipped and the byte-exact prefix comparison at line 175 works correctly).
- **Fix:** NOT patched — scripts/qualify/verify-ledger.mjs is a sealed non-planning instrument; any byte movement after the seal invalidates the qualification, and supersession #10 is forbidden without a fresh owner decision. Ran the verifier through its documented `--sealed-prefix-file` hook (the mechanism 167-06 built and 167-14 used, and which this plan's own Task 2 action names as "the only real append-only proof at close"). The one-line byte-vs-byte fix (`Buffer.from(text,'utf8').length` on both sides) is recorded in STATE.md as an owner-gated candidate.
- **Files modified:** none (deferred; recorded in STATE.md)
- **Verification:** `LEDGER_VERIFY_OK rows=31 sealedPrefix=30550B` with the prefix sha256 matching b768655f5d1b3472d2ef4259dd666c28076c60c0d7536e17ce5f5ffa875641ed
- **Committed in:** 7b0e5a47 (record only)

---

**Total deviations:** 2 (both Rule 1 — stale predicate reconciled chain-aware; sealed instrument defect deferred owner-gated, never patched). **Impact on plan:** zero bytes of evidence or sealed code touched; both deviations make the close STRICTER than the plan's letter (non-vacuous prefix proof) or honest about a world the plan predated. No scope creep.

## Issues Encountered

- The verify-ledger refusal described in deviation 2 was the only failure observed; the tree, seal, ledger and prefix all verified green on the documented path.

## Auth Gates

None.

## Known Stubs

None — no placeholders; every figure in the amended rows is sourced from the gate row, the seal, the ledger or the cited disposition records.

## Self-Check: PASSED

- [x] REQUIREMENTS.md QUAL-01 line contains 3528 / 3494 / 34 and 20881f73, and no longer matches the stale baseline text (verify: AMENDMENTS_OK)
- [x] FLAKE-01 checkbox `[x]` with dated terminal clause + 162-DISPOSITION pointer; ENV-01 line carries run 48244914334
- [x] ROADMAP progress row `| 167. Integrated Qualification & Ledger Closure | 15/15 |` present; `**Plans:** 15 plans` present; Phase 162 CONSUMED note present
- [x] MILESTONES.md `## v3.24` section with `Honestly carried gaps` present
- [x] Commits 0ca6e8d5 and 7b0e5a47 present in `git log`
- [x] `git diff 5062ff02..HEAD -- . ':!.planning'` empty — zero non-planning bytes moved since the seal; `--verify-drift` exit 0 at 20881f73
- [x] `git rev-list --count 5062ff02..HEAD` = 2 (measured from the persisted plan ledger)

---
*Phase: 167-integrated-qualification-ledger-closure*
*Completed: 2026-12-09*
