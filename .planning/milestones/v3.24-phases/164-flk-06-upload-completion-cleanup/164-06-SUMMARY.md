---
phase: 164-flk-06-upload-completion-cleanup
plan: 06
subsystem: diagnostics-evidence
tags: [flake-03, upload-413, proof-campaign, liveness, sealing]
requires: ["164-05", "sealed candidate (164-04)", "sealed diagnosis (164-03)"]
provides: ["proof ledger 20/20 first-attempt", "load-liveness witness", "164-PROOF.md sealed as manifest line 1", "audit selector/proof + capture --proof/--proof-load + seal-proof driver subcommands"]
affects: ["FLAKE-03 closure"]
tech-stack:
  added: []
  patterns: ["predeclared-budget proof ledger (P2)", "selector-pinned-first campaign order", "candidate re-check before every slot (T-164-15)", "diff-captured-before-grep pure-addition gate (T-164-16)"]
key-files:
  created:
    - .planning/phases/164-flk-06-upload-completion-cleanup/evidence/proof-attempts.jsonl
    - .planning/phases/164-flk-06-upload-completion-cleanup/164-PROOF.md
  modified:
    - .planning/phases/164-flk-06-upload-completion-cleanup/diagnostics/driver.mjs
    - .planning/phases/164-flk-06-upload-completion-cleanup/evidence/164-EVIDENCE-MANIFEST.jsonl
decisions:
  - "Proof budget lives in a SEPARATE append-only ledger (proof-attempts.jsonl), predeclared cap 20 — separation by construction, not convention (P5/P6)"
  - "Selector pinned first via audit selector: exactly one TAP case (tests 1/pass 1/fail 0) before slot one; the run is the passive-first uninstrumented reference and consumes no slot"
  - "Load-liveness batch carries its own identity (consumesNoSlot) — never a named-case slot"
  - "[Rule 3] release-identity heal to 3.24.5 (pre-existing phase-163 split-brain blocking the ordinary gate), healed per the repo's own v3.24.1/v3.24.2 precedent"
metrics:
  duration: ~35 min
  completed: 2026-12-08
status: complete
actuals:
  tokens: 96000
  tasks: 2
  commits: 3
  plan_head_before: e0b9bf5b
  plan_head_after: fc6763ed
---

# Phase 164 Plan 06: Proof Campaign & Sealing Summary

**One-liner:** 20/20 first-attempt proof slots on the sealed corrected candidate (selector-verified single case, fix-contract order held in all 20) plus a green load-liveness witness, with 164-PROOF.md sealed as evidence-manifest line 1.

## What Was Done

### Task 1 — proof stage in driver.mjs + 20/20 slot campaign (commit `6b59f611`)
- **`audit selector`** pins the reserved phrase `"uploadTooLarge 413"` (exactly one test in `test/upload.test.mjs`): requires TAP `tests 1 / pass 1 / fail 0`; no-match / multi-match / red aborts before slot one. The pin run is recorded as the passive-first **uninstrumented** reference (`consumesNoSlot: true`).
- **`capture --proof --slots 20 --selector "uploadTooLarge 413"`**: predeclared `proof-declaration` (cap 20, attemptsPerSlot 1, stage `corrected-candidate-proof`), then 20 fresh-process TAP slots under the observer preload, candidate-integrity block re-verified BEFORE EVERY SLOT. Raw outcome row appended before interpretation; a red fails the batch — no retry, no replacement (P2/P4).
- **`capture --proof-load --concurrency 4`**: one watched overflow raced 4 concurrent large uploads on the real route — watched `413 uploadTooLarge` with absence-after-read, all statuses 413, health answered, survivors 0 (`consumesNoSlot: true`).
- **`audit proof`** bars: 20-first-attempt, no-retries, selector-verified, tap-single-case, load-liveness, ledger-separation (both directions vs `capture-attempts.jsonl`, P5).
- Results: **20/20 first-attempt, all exit 0, TAP 1/1/0, `fixContractOrderHolds: true` in every slot, 0 dropped observer rows**; load row green; audit OK.

### Task 2 — ordinary gate, pure-addition gate, 164-PROOF.md, seal (commit `fc6763ed`; heal `6603bc74`)
- **Ordinary gate:** `npm test` single undisturbed run — **exit 0, 3413 tests / 3379 pass / 0 fail / 0 cancelled / 34 skipped** (frozen baseline 3384/3351/0/33 held-or-improved).
- **Skip multiset delta (resolved, pre-existing):** 34 = frozen 33 + the two `pg matrix (163-05 …)` cells (one older pg cell superseded by them) — all landed with phase-163 commits before this plan; zero deltas caused by 164-06.
- **Seam audit:** `AUDIT_SEAM_OK` — `uploadBinary` region lines 14888–14963, changedLines=0, drain + keyed-413 bars.
- **Pure-addition diff gate (T-164-16):** `git diff -U0 7a6eb2a4 -- test/upload.test.mjs` **captured before grep** (exit 0, 288 added lines, non-vacuous): 0 removals after excluding `^---` / `^-import `.
- **164-PROOF.md** written (record identity, candidate hashes, engine/budget, protocol order, 20-slot table, load witness, conflation guard, fail-first→fix→proof chain, ordinary-gate row, commands).
- **`seal-proof`** prepended the proof seal as **manifest line 1** (`sha256=d4c745113680e3b0dc4d01141efc0f31e71edb911668e26eade2f9900f73c84e`), verified with `jq -es`; the diagnosis seal remains a historical pin below (append-only chain).

## Deviations from Plan

**1. [Rule 3 - Blocking issue] Release-identity heal to 3.24.5 (metadata only)**
- **Found during:** Task 2 (first `npm test` run)
- **Issue:** the phase-163 release bump (`560d1225`) set only `package.json` to 3.24.5; lockfile root + `packages[""]`, CHANGELOG first heading and the `test/release-identity.test.mjs` pin lagged at 3.24.2 — the exact four-surface split REL-01/REL-03 exists to catch, reding the full suite and blocking this plan's ordinary gate. Pre-existing, out of plan scope, but it blocks the gate.
- **Fix:** healed per the repo's own documented precedent (v3.24.1/v3.24.2 CHANGELOG heal entries): lockfile synced to 3.24.5, CHANGELOG `[3.24.5]` heal section added, test pin updated to the already-pushed tag. Metadata only — no product bytes. `test/release-identity.test.mjs` then passes (2/2), full suite green.
- **Files modified:** `package-lock.json`, `CHANGELOG.md`, `test/release-identity.test.mjs`
- **Commit:** `6603bc74`

No other deviations. STATE.md / ROADMAP.md / 164-DIAGNOSIS.md untouched (orchestrator-owned per instructions).

## Known Stubs

None. All proof stages are fully wired and executed; no placeholders.

## Verification (as run, from the PLAN's verify blocks)

| Command | Result |
| --- | --- |
| `node "$D" audit selector --name "uploadTooLarge 413" --require-single-match --require-tests 1 --require-pass 1` | `SELECTOR_AUDIT_OK` (tests 1 / pass 1 / fail 0) |
| `node "$D" capture --proof --slots 20 --selector "uploadTooLarge 413"` | 20/20 `PROOF_SLOT_OK`, batch OK |
| `node "$D" capture --proof-load --concurrency 4` | `PROOF_LOAD_OK` (keyed 413, absence, health, survivors 0) |
| `node "$D" audit proof --require-20-first-attempt --require-no-retries --require-selector-verified --require-tap-single-case --require-load-liveness --require-ledger-separation` | `PROOF_AUDIT_OK` |
| `npm test` | exit 0 — 3413/3379/0 fail/34 skipped |
| `node "$D" audit seam --require-ordered --require-drain --require-keyed-413 --only-function uploadBinary` | `AUDIT_SEAM_OK` (changedLines=0) |
| `node "$D" seal-proof` + `jq -es` line-1 check | `SEAL_PROOF_OK`, line-1 verified |
| `git diff -U0 7a6eb2a4 -- test/upload.test.mjs` (captured pre-grep) | 0 removals after exclusions — pure addition |

## Commits

| Task | Commit | Files |
| --- | --- | --- |
| 1 | `6b59f611` feat(164-6): 20/20 first-attempt proof slots plus load liveness | driver.mjs, evidence/proof-attempts.jsonl |
| Rule 3 heal | `6603bc74` chore(164-6): heal release identity to 3.24.5 | package-lock.json, CHANGELOG.md, test/release-identity.test.mjs |
| 2 | `fc6763ed` docs(164-6): seal 164-PROOF.md | 164-PROOF.md, evidence/164-EVIDENCE-MANIFEST.jsonl |

## Self-Check: PASSED
- proof-attempts.jsonl: 44 rows (1 declaration + 1 reference + 20 intents + 20 outcomes + 1 load) — verified via jq.
- 164-PROOF.md exists, sealed sha256 `d4c74511…84e` matches manifest line 1.
- Commits `6b59f611`, `6603bc74`, `fc6763ed` present on main.
