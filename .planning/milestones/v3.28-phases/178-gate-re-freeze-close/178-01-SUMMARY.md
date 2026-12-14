---
phase: 178
plan: 01
subsystem: planning-records
tags: [validator-hardening, review-disposition, preflight, evidence-durability, gate-freeze]
requires:
  - 177-REVIEW.md (8 review findings MAJ-01..03, MIN-01..05)
  - 177-evidence/hunt.jsonl (26-row ledger, sha 7e9f676d…)
  - /tmp/opencode/phase177-raw-* (13 raw-ref fixture dirs)
provides:
  - hardened flk03-audit.mjs (outcome uniqueness, 1:1, positional ordering, fail-closed corrupt/empty ledger, manifest cross-check, hunt-diagnostic vocabulary, correction cap)
  - 177-REVIEW-DISPOSITION.md fully terminal (0 open)
  - 178-PREFLIGHT.md (SC4 emptiness + freeze-readiness record for 178-02)
  - durable raw-ref copy at .planning/phases/178-gate-re-freeze-close/evidence/rawrefs-177/ (13 dirs, 26 files, MANIFEST.sha256)
affects: [178-02 (gate run quotes preflight), 178-03 (correction of 10/10 coverage line), /gsd-verify-work]
tech-stack:
  added: []
  patterns: [fail-closed validators, named-failure-string forgeries, record-only terminal dispositions, measured-figure preflights]
key-files:
  created:
    - .planning/phases/178-gate-re-freeze-close/178-PREFLIGHT.md
    - .planning/phases/178-gate-re-freeze-close/evidence/rawrefs-177/ (13 dirs + MANIFEST.sha256)
  modified:
    - .planning/phases/177-evidence-re-seal-housekeeping/177-evidence/diagnostics/flk03-audit.mjs
    - .planning/phases/177-evidence-re-seal-housekeeping/177-REVIEW-DISPOSITION.md
    - .planning/phases/177-evidence-re-seal-housekeeping/177-SEED-RETIREMENT.md
    - .planning/phases/177-evidence-re-seal-housekeeping/177-RESEAL-RECORD.md
decisions:
  - "MAJ-03 fixed as a record correction (scoped archival claim), not waived — owner SC4 decision 2026-12-13"
  - "MIN-05 left terminal (record-only): a closed PLAN.md is an execution record; the disclosed substitution in 177-03-SUMMARY.md:73-77 IS the record"
  - "Raw refs copied, never re-pointed: validator still resolves /tmp paths; durable copy is loss insurance only"
  - "Manifest read moved BEFORE the early gate so an emptied ledger fails closed unless the manifest itself claims nothing was attempted"
  - "Positional ordering enforced via per-kind line-index maps (intent and outcome share a runId, so a single map collapses them)"
metrics:
  duration: 8m
  completed: 2026-12-13T07:58:05Z
status: complete
commits: 3
plan_head_before: 449b2a312ec0078d4c6d64a440f4dc8eaa80719d
plan_head_after: c63ec0bff163a9cc933dd87e0573e7a58c917c1d
actuals:
  tokens: 9022
  tasks: 3
  commits: 3
requirements-note: "Plan frontmatter lists QUAL-04, but QUAL-04 (gate re-frozen + tag + publish) is the PHASE outcome delivered by 178-02..04. It was deliberately left unchecked — marking it complete here would forge a green and contradict 178-PREFLIGHT.md's own record. It flips at phase close."
---

# Phase 178 Plan 01: Validator Hardening & Disposition Closure Summary

Hardened the FLK-03 hunt validator against all proven review findings (7 forgeries now exit 1 with named strings, real ledger still green), drove all eight 177 review rows to terminal dispositions, and wrote the pre-freeze evidence pack for 178-02.

## What Was Done

### Task 1 — Validator hardening + raw-ref durability (tracer, commit `b18ba51c`)

Raw-ref durability FIRST (before touching the validator): the 26 raw artifacts referenced by `hunt.jsonl`'s `rawRefs` (13 `/tmp/opencode/phase177-raw-*` dirs, ~480 KB) were copied to `.planning/phases/178-gate-re-freeze-close/evidence/rawrefs-177/` with an `LC_ALL=C`-sorted `MANIFEST.sha256` (26 entries). The validator was NOT re-pointed at the copies — `/tmp` remains restore-only, and no `rawRefs` path in the ledger changed (sha proof below).

`flk03-audit.mjs` hardening (MAJ-01, MAJ-02, MIN-03, MIN-04):

- **MAJ-01:** outcome `runId` uniqueness (`duplicate outcome runId — an outcome row was rewritten/appended twice`) + `1:1` intents/outcomes assertion (`${n} intents vs ${m} outcomes — ledger is not 1:1`).
- **MIN-03:** positional ordering — every paired outcome's ledger line index must be strictly greater than its intent's (`outcome precedes its intent for runId=<id>`), via **per-kind** line-index maps.
- **MAJ-02:** evidence manifest read BEFORE the early gate; zero-parseable existing ledger fails closed (`hunt ledger exists but holds zero parseable rows (corrupt/truncated) — NOT an honest absence`); manifest `attempted` cross-checked against intents (`manifest carried no hunt-complete row…` / `manifest attempted 12 disagrees with 13 intents`).
- **MIN-04:** `hunt-diagnostic` admitted to KINDS; correction rows capped at 3 (`corrections exceed the cap of 3`); reclassified intents still budget-counted (loaded/isolate/13-cell totals run over every hunt-intent row); summary line gains `reclassified <n>`.

**Execution deviation caught by the tracer gate (Rule 1, fixed before commit):** the first verify run failed on the REAL ledger — the initial ordering check used a single `runId→lineIndex` map, and since an intent and its outcome share a `runId`, both collapsed to the intent's index, flagging all 13 real pairs as "outcome precedes intent". Fixed with separate intent/outcome index maps. This is exactly what the tracer feedback gate exists to catch: the bug was proven against the genuine ledger before any expansion.

**Verify result:** `VALIDATOR_HARDENED_OK` — real ledger `AUDIT_HUNT_OK`, exit 0, `slots: loaded 2/2, isolates 11/11, reclassified 0`; 7 forged trees (truncated, all-corrupt, duplicate-outcome, swapped-order, manifest-disagreement, emptied-ledger-with-manifest, four-corrections) each exit 1 with their exact named string and never print `AUDIT_HUNT_NOT_RUN` spuriously; literal `hunt-diagnostic` probe exits 0 with `reclassified 1`; `hunt.jsonl` sha256 still `7e9f676d4b06d34b178faa3d79e539b24f7db32902ea37437185acbccdc80ebe`. Evidence bytes never moved.

### Task 2 — Dispositions terminal (commit `d742abf6`)

- `177-REVIEW-DISPOSITION.md`: all 8 rows terminal — MAJ-01/02/03 + MIN-01..04 at `fixed (178-01)` (each naming the hardened check and its deciding fixture), MIN-05 `terminal (record-only)` (the disclosed substitution in `177-03-SUMMARY.md:73-77` IS the record; a closed plan is not re-edited), ADV-01..07 acknowledged; new `## Resolution (Phase 178)` block; counts line now `0 open`; evidence-sha proof recorded.
- `177-SEED-RETIREMENT.md` (MAJ-03): the false "every deleted file's full content remains reachable" archival claim is replaced — git-history durability is scoped to the SIX tracked files deleted in `49e9d450` (verified via `git log --diff-filter=D`), and the untracked seventh seed (`wiki-eslint-verdict-reseals.md`) is named with its consequence: never entered any commit, its disposition-table row is the only surviving record.
- `177-RESEAL-RECORD.md` §3 (MIN-01/MIN-02): bounded eslint wording ("ran once for the record — re-executed by the plan's automated gate, deterministic, no re-roll, identical empty output") plus a single-line `Deviation` declaring the §0 pin `a3a5b720` → measured `cecaa535` supersession; §0's pin left exactly as written.

**Verify result:** `DISPOSITIONS_TERMINAL_OK`.

### Task 3 — 178-PREFLIGHT.md (commit `c63ec0bf`)

Created `.planning/phases/178-gate-re-freeze-close/178-PREFLIGHT.md` with all five required sections, every figure copied from commands executed in this session:

- **SC4 — audit-open:** 167 ledger TERMINAL (8 items, verbatim status line); 175 frontmatter `open: 0` / `total: 11`; 177 disposition 0 open rows; REQUIREMENTS 8 of 9 bullets checked with QUAL-04 the single unchecked. Recorded the D-14 arithmetic caveat (`Coverage: 10/10` line vs nine bullets/nine rows — 178-03 corrects to 9/9, not fixed here) and the D-14 `5/5` reconciliation note.
- **Validator hardening:** real-ledger green run, the green `hunt-diagnostic` probe, the seven-forgeries FAIL-string table, sha proof `7e9f676d…`, raw-ref durability record (aggregate MANIFEST.sha256 sha `be83668b…`).
- **Changed-path inventory:** `git diff --name-only 916d1d0a… HEAD` — every path under `.planning/`.
- **Byte classification (recorded correction):** accurate zoning — the validator lives under `.planning/`, so the Phase 177 zero-byte attestation (which measured `server.js src export mcp.js package.json test e2e eslint.config.js`) still holds unmodified; the validator is nonetheless a tracked executable evidence artifact, which is why the fix lands before the bump/gate. Supersedes the earlier "non-`.planning` byte" phrasing (that phrasing was wrong; not restated anywhere).
- **Freeze readiness:** the ordered 178-02 sequence (five-surface bump → per-file prediction + predeclaration → candidate pin + dirty-paths predicate → single instrument run → owner checkpoint D-21).

**Verify result:** `PREFLIGHT_OK`.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Single runId→lineIndex map collapsed intent/outcome ordering**
- **Found during:** Task 1 (tracer feedback gate — first verify run)
- **Issue:** intent and outcome rows share a `runId`; one map gave both the intent's index, so the REAL ledger failed with 13 "outcome precedes its intent" FAILs.
- **Fix:** per-kind maps (`lineIndexOfIntentRunId` / `lineIndexOfOutcomeRunId`), first occurrence wins.
- **Files modified:** `flk03-audit.mjs`
- **Commit:** `b18ba51c`

**2. [Rule 3 - Blocking] Plan-verify grep patterns required bare `| fixed` cell prefixes**
- **Found during:** Task 2
- **Issue:** disposition cells written as `**fixed** (178-01)` did not match the plan's `| MAJ-01 |.*| fixed` greps.
- **Fix:** cell prefix normalized to `fixed (178-01)` (bold kept in the Resolution prose); verify then passed verbatim.
- **Files modified:** `177-REVIEW-DISPOSITION.md`
- **Commit:** `d742abf6`

### Intentional omissions (not deviations)

- `.planning/config.json` shows `_auto_chain_active: true` modified in the worktree — orchestrator runtime state, not task work; left uncommitted.
- `requirements: [QUAL-04]` NOT marked complete — see `requirements-note` above. QUAL-04 flips at phase close (178-03), consistent with 178-PREFLIGHT.md.

## Authentication Gates

None.

## Known Stubs

None — no code paths stubbed; the only executable change is the hardened validator, fully exercised by the 9-probe verify.

## Threat Flags

None — no new network endpoints, auth paths, or trust-boundary surface. The validator reads only `.planning/` files; the rawrefs copy is byte-identical fixtures. Zero installs performed (T-178-SC honored).

## Verification Summary

| Probe | Result |
|-------|--------|
| Task 1 `VALIDATOR_HARDENED_OK` (real ledger + 7 forgeries + diagnostic probe + sha) | PASS |
| Task 2 `DISPOSITIONS_TERMINAL_OK` (0 open rows, all named greps) | PASS |
| Task 3 `PREFLIGHT_OK` (5 sections, sha, 8-of-9, `.planning`-only diff vs anchor) | PASS |
| `hunt.jsonl` sha256 invariant | `7e9f676d…` unchanged at every step |

## Commits

- `b18ba51c` — feat(178-01): harden flk03-audit.mjs against history-rewrite/fail-open forgeries (+ rawrefs-177 durable copy)
- `d742abf6` — docs(178-01): dispose all eight 177 review rows to terminal; correct MAJ-03 archival claim
- `c63ec0bf` — docs(178-01): add 178-PREFLIGHT.md — SC4 emptiness + freeze-readiness record

## Self-Check: PASSED

- All 3 verify commands executed and returned their named OK strings (quoted above with results).
- All 4 created/modified artifact sets exist on disk (checked via the verify commands and `git log`).
- All 3 commit hashes present in `git log main`.
- `git diff --name-only 449b2a31..c63ec0bf` touches only the 6 planned `.planning/` paths.
