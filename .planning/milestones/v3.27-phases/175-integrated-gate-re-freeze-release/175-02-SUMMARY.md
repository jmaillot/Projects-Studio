---
phase: 175-integrated-gate-re-freeze-release
plan: 02
subsystem: release-infra
tags: [qualification-gate, evidence, prediction-vs-observed, skip-allowance, byte-identity, d14-halt]

# Dependency graph
requires:
  - phase: 175-integrated-gate-re-freeze-release plan 01
    provides: the measured candidate (release identity 3.27.0, tree = HEAD), the pre-run prediction 3648/3614/0/34, the allowance copy-forward, the sealed pre-run listing (1,273 lines / 1bfb3fbc…)
provides:
  - One GREEN `kind:"gate"` row at candidate `da66fe9e7a4c1985524d3421f2e633cc03c1f6d5` — exitCode 0, allGreen true, 3648/3614/0/34, skip digest `7b68e6aa…`, allowance +2/−1 `ok`, D-06 EMPTY, 8 raw digests, hygiene all `exit 0` (D-01/D-02/D-05/D-06)
  - The predicted-vs-observed pair completed in `175-PREDICTION.md` (`predicted == observed: yes`, every axis) — the prediction was never rewritten; the run-1 red is recorded in its addendum (D-12/D-13)
  - Byte-identity proof: `sealed-evidence.post.sha256` `cmp`-silent against the pre listing, 1,273 lines, aggregate `1bfb3fbc…`; `.planning/milestones/` untouched (D-07/D-08)
  - A lintable tree again: the D-14 red's five lint errors and five prettier warnings fixed, `npm run lint` / `npm run format:check` exit 0 on plain runs
  - The non-.planning tree still equals the measured candidate `da66fe9e` — plan 03's tag condition holds (D-03)
affects: [175-03 (seal commit + tag v3.27.0 on a descendant of da66fe9e; its pre-tag checks re-run against the row's candidateSha)]

# Actuals (#2632) — pairs with the plan's `estimate` (27000 tokens / 2 tasks / high confidence)
actuals:
  tokens: 301767      # chars/4 over the realized diff (1,207,083 chars — dominated by the two 436 KB test-stdout raw captures; 26 files)
  tasks: 2
  commits: 4

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "D-14 halt discipline: a red gate leg halts the seal with the instrument's row preserved unedited; the failure is diagnosed from raw captures and fixed as its own owner-authorized commit, then ONE re-run at the new candidate"
    - "Fixture exclusion class: a preserved source fragment that cannot parse as a module is eslint-excluded exactly where prettier is already told (in-file ignore / config ignores), not rule-disabled"

key-files:
  created:
    - .planning/phases/175-integrated-gate-re-freeze-release/evidence/175-EVIDENCE-MANIFEST.jsonl (2 rows: run-1 red at 86c7b57d, run-2 green at da66fe9e)
    - .planning/phases/175-integrated-gate-re-freeze-release/evidence/gate-raw/86c7b57d…/ (8 instrument-written captures, run 1)
    - .planning/phases/175-integrated-gate-re-freeze-release/evidence/gate-raw/da66fe9e…/ (8 instrument-written captures, run 2)
    - .planning/phases/175-integrated-gate-re-freeze-release/175-GATE.md (instrument-rendered receipt for run 2)
    - .planning/phases/175-integrated-gate-re-freeze-release/evidence/sealed-evidence.post.sha256
  modified:
    - eslint.config.js (fixture ignores block)
    - test/time-timer.test.mjs (dead memberMid removed)
    - test/time-timer-client.test.mjs (no-regex-spaces ×2 → ` {2}`)
    - test/notif-hydration.test.mjs, test/helpers/real-timer-bar-loader.mjs, test/helpers/timer-go-loader.mjs (prettier --write only)
    - .planning/phases/175-integrated-gate-re-freeze-release/175-PREDICTION.md (addendum + observed column)

key-decisions:
  - "Run 1 (candidate 86c7b57d) went RED — lint=1, formatCheck=1 while the test leg matched the prediction exactly (3648/3614/0/34, digest 7b68e6aa…, D-06 EMPTY). D-14 halt: row preserved unedited, no prediction fill, no post listing, no tag; checkpoint returned to the owner."
  - "Owner authorized option A verbatim ('verified — authorize re-run'): one assertion-neutral fix batch as one commit (da66fe9e), then exactly one re-run. The 'gate runs EXACTLY ONCE' rule was satisfied per-run: run 1 spent its evidence honestly, run 2 was the owner-authorized second and final run."
  - "Fix batch kept assertion-neutrality provable: per-file re-runs after the fix reproduced the recorded inputs exactly (time-timer 23, time-timer-client 24, notif-hydration 9/9), so the predicted quadruple was unchanged and no delta re-attribution fired (D-13)."
  - "The two pass-token fixtures got an eslint `ignores` entry (not a rule-off, not fabricated globals): they are preserved bug fragments that cannot parse as modules — the same exemption class as build output, mirroring their in-file prettier-ignore. D-09's rule-configuration treatment applies to lintable code."

patterns-established:
  - "D-14 halt → diagnose-from-raw → owner-authorized fix commit → one re-run at the new candidate, both rows kept append-only"

requirements-completed: [QUAL-01]  # SC1/SC2/SC3/SC4 evidence recorded; QUAL-01 fully closes at plan 03's tag

# Coverage metadata (#1602)
coverage:
  - id: SC1
    description: "Instrumented run judged against a prediction written before it — observed 3648/3614/0/34 == predicted, recorded beside the prediction"
    requirement: QUAL-01
    verification:
      - kind: other
        ref: "command: task-1/task-2 judges (verbatim from the plan) → GATE_ROW_OK 3648 3614 0 34 7b68e6aa; 175-PREDICTION.md `predicted == observed: yes`"
        status: pass
    human_judgment: false
  - id: SC2
    description: "Skip multiset reconciled: 34 names, digest 7b68e6aa…, allowance +2/−1 ok, zero problems, no re-wording"
    requirement: QUAL-01
    verification:
      - kind: other
        ref: "command: judge asserts digest/allowance; 175-GATE.md renders the three named deltas verbatim from the allowance file"
        status: pass
    human_judgment: false
  - id: SC3
    description: "Sealed 167 evidence tree byte-identical across the run: pre/post listings cmp-silent at 1,273 lines / 1bfb3fbc…, milestones untouched"
    requirement: QUAL-01
    verification:
      - kind: other
        ref: "command: cmp (silent), wc -l 1273, sha256sum 1bfb3fbc…, git status --porcelain .planning/milestones/ empty"
        status: pass
    human_judgment: false
  - id: SC4
    description: "D-06 attestation EMPTY on the record itself — the instrument refuses to emit a row otherwise; no flake signature at the candidate"
    requirement: QUAL-01
    verification:
      - kind: other
        ref: "command: judge asserts d06Attestation === 'EMPTY'; 175-GATE.md D-06 section renders EMPTY"
        status: pass
    human_judgment: false
  - id: D14-halt
    description: "Run 1's red verdict halted the seal per D-14: row preserved, no partial seal, owner checkpoint, fix as own commit"
    requirement: QUAL-01
    verification:
      - kind: other
        ref: "commits: 4f9c8a3a (halt record) → da66fe9e (fix) → d184fac9 (green row); manifest holds both rows unedited"
        status: pass
    human_judgment: true
    rationale: "Halting instead of auto-fixing-and-re-running was an owner decision (a second gate run is above executor authority); the owner's verbatim authorization is quoted in the checkpoint and in key-decisions"
---

# Phase 175 Plan 02: Integrated Gate Run & Seal Proof Summary

**One-liner:** The ordinary gate re-froze the v3.27 baseline — run 1 red on lint/format (D-14 halt, owner-authorized fix batch `da66fe9e`), run 2 green at candidate `da66fe9e7a4c…` with 3648/3614/0/34 == prediction, digest `7b68e6aa…`, D-06 EMPTY, and the sealed 167 tree proven byte-identical (1,273 files, `cmp` silent).

## What Was Built

- **Run 1 (the plan's one measurement, candidate `86c7b57dc71e…`, commit `4f9c8a3a`)** — The gate ran exactly once with all five write targets explicit (`--allowance/--candidate/--out/--manifest/--receipt`, no `GSD_QUALIFY_EVIDENCE_ROOT`, no `--allow-archive-write`). Verdict RED: `hygiene lint=exit 1, formatCheck=exit 1, build=exit 0, test=exit 0`; the row was emitted with `allGreen:false` and the process exited 1. Diagnosis from raw captures: 5 eslint errors (2 fixture parse errors in the Phase 173 fixtures, `no-regex-spaces` ×2 + `no-unused-vars` in Phase 172 test files) and 5 non-prettier-clean Phase 172/173 files. Root cause: phases 172/173 never ran the full lint/format legs; the 175 rehearsal measured only the test leg. D-14 halt executed: row/raw/receipt preserved unedited and committed as the halt record; no prediction fill, no post listing, no tag.
- **Owner checkpoint → authorization** — Checkpoint returned with the full diagnosis and two options; the owner replied verbatim: **"verified — authorize re-run"** (option A: fix + one re-run at the new candidate).
- **Fix batch (commit `da66fe9e`)** — eslint.config.js excludes the two pass-token fixtures (they cannot parse as modules; exemption mirrors their in-file prettier-ignore); `test/time-timer-client.test.mjs` regexes `\n  \}` → `\n {2}\}` (identical match semantics); `test/time-timer.test.mjs` loses the never-read `memberMid` declaration + its members-GET assignment (no assertion cites it); the five flagged files get `prettier --write`. `175-PREDICTION.md` gained the addendum (run-1 red + re-pin) without touching the predicted values. Plain verification: `npm run lint` → 0, `npm run format:check` → 0; per-file re-runs 23/24/9 reproduced the recorded inputs exactly.
- **Run 2 (owner-authorized, final, candidate `da66fe9e7a4c…`, commit `d184fac9`)** — Same five explicit flags, new CAND captured once. GREEN: exit 0, 3648/3614/0/34, digest `7b68e6aa…`, D-06 EMPTY, allowance +2/−1, 8 raw digests, hygiene all `exit 0`; durations 10,657 / 12,440 / 4,984 / 575,860 ms.
- **Judgment + proof (commit `93940ae1`)** — `175-PREDICTION.md` observed column filled from run 2's row: `predicted == observed: yes (every axis)`. `evidence/sealed-evidence.post.sha256` computed (`find | xargs sha256sum | LC_ALL=C sort -k2`), `cmp` vs pre silent, 1,273 lines, aggregate `1bfb3fbc854bbfeb157cf36323fd4949f50ec0d9b2f35fa1e985da7f5b156c18`. `.planning/milestones/` untouched; `git diff --stat <CAND> HEAD -- . ':!.planning'` empty.

## Verification Results (each `<verify><automated>` run verbatim, after the task's commit)

- **Run 1 judge (at 86c7b57d, D-14 evidence):** `{ bad: [ 'allGreen', 'hygiene' ], observed: [3648,3614,0,34], predicted: [3648,3614,0,34] }`, exit 1 — the failure axes were exactly the two red legs; every prediction axis matched.
- **Task 1 (run 2):** `GATE_ROW_OK 3648 3614 0 34 7b68e6aa` + 4 `-stdout.txt` + 4 `-stderr.txt` + `175-GATE.md` non-empty → TASK1_VERIFY_OK.
- **Task 2:** `GATE_ROW_OK 3648 3614 0 34 7b68e6aa`; `predicted == observed` line states `yes`; `cmp` silent; post listing 1,273 lines; non-.planning diff candidate..HEAD empty; `.planning/milestones/` clean; tree clean → TASK2_VERIFY_OK.
- **Fix-batch pre-gate:** `npm run lint` exit 0; `npm run format:check` exit 0 ("All matched files use Prettier code style!").

## Deviations from Plan

**[Rule 4 - Owner decision] Run 1 went red → D-14 halt → owner-authorized fix + one re-run**
- **Found during:** Task 1 (the gate run itself)
- **Issue:** The candidate's lint and format:check legs failed (Phase 172/173 files shipped without ever passing the full ordinary gate). Any fix moves non-.planning bytes → new candidate → a second gate run, which the plan's hard rules reserve to the owner.
- **Fix:** Halt per D-14 (row preserved, no partial record, no tag), checkpoint to the owner, then on verbatim authorization land one assertion-neutral fix batch (`da66fe9e`) and run the gate exactly once more (`d184fac9`). Both rows live in the manifest, append-only.
- **Files modified:** eslint.config.js, test/time-timer{,-client}.test.mjs, test/notif-hydration.test.mjs, test/helpers/{real-timer-bar-loader,timer-go-loader}.mjs, 175-PREDICTION.md (addendum + observed)
- **Commits:** 4f9c8a3a, da66fe9e, d184fac9

**[Structure] Task evidence split across four commits instead of the plan's two**
- The plan assumed one run; the D-14 halt and the re-run each needed their own honest record: `4f9c8a3a` (halt record) → `da66fe9e` (fix) → `d184fac9` (run-2 row/raw/receipt) → `93940ae1` (task 2: judgment + post listing, with the plan's exact commit message).

**[Observation] Known cosmetic staleness in `175-GATE.md`, recorded not fixed** — the hardcoded `# 167-GATE` title and the pre-archive `.planning/phases/160-…` reference path (the archived copy lives under `.planning/milestones/v3.24-phases/`): identical to the 170 precedent; editing the instrument after the gate would move a non-.planning byte (D-14/SC3).

**Total deviations:** 1 owner decision + 2 structural/observational. **Impact:** the phase's evidence claims all hold — the extra run is recorded honestly in the manifest, the prediction, and here.

## Authentication Gates

None.

## Known Stubs

None.

## Next

Ready for 175-03 — seal commit + tag `v3.27.0`. Its pre-tag checks must use the row's `candidateSha` `da66fe9e7a4c1985524d3421f2e633cc03c1f6d5` (not a re-derived HEAD): the non-.planning diff from the candidate to the tagged commit is empty today and must remain so through the seal commit.

## Self-Check: PASSED
