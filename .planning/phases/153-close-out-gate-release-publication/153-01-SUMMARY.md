---
phase: 153-close-out-gate-release-publication
plan: "01"
subsystem: release-qualification
tags: [release-candidate, qualification-suite, skip-reconciliation, wal-witness]
requires: [phase-148-151 wave-A commits, phase-152 disposition handoff, baseline CI run 47521561058]
provides: [frozen 3.22.0 candidate feefd23b, 153-EVIDENCE.md gate ledger, D-01 amended criterion 1]
affects: [153-02 wiki fences, 153-03 publication checkpoint]
tech-stack:
  added: []
  patterns: [freeze-before-measure single-SHA qualification, multiset skip reconciliation, independent JSONL witness validation]
key-files:
  created:
    - .planning/phases/153-close-out-gate-release-publication/153-EVIDENCE.md
  modified:
    - package.json
    - package-lock.json
    - test/release-identity.test.mjs
    - CHANGELOG.md
    - .planning/ROADMAP.md
decisions:
  - "Frozen candidate = feefd23bc89e2b1f714a3b557de7074cfdb407f3 (four-file release identity commit); all gates measured at that exact SHA"
  - "D-01 amendment applied after measurement: criterion 1 now '≤32 skips + named intentional skips (WAL trace harness, GSD_WAL_TRACE default-off)' — no generic slack"
  - "CHANGELOG 3.22.0 consolidated entry carries D-10 diagnose-and-retain wording verbatim; no transient watches in product copy"
metrics:
  duration: ~16 min execution (09:07–09:18 UTC core gates; preflight/ledger extra)
  completed: 2026-12-06
  tasks: 2
  commits: 3
  plan_head_before: 48553e45b064016701a66587beadebac41822aa4
  plan_head_after: c90d4714 (current HEAD at SUMMARY write)
status: complete
actuals:
  tokens: 12000
  tasks: 2
  commits: 3
---

# Phase 153 Plan 01: Freeze & Qualify the 3.22.0 Release Candidate Summary

One committed `v3.22.0` candidate (`feefd23bc89e2b1f714a3b557de7074cfdb407f3`) passed the undisturbed standard suite (3384/3351/0/33, exit 0, 529 s) with the skip multiset reconciled to exactly the one named default-off WAL skip, and five independent WAL witnesses validated 5/5 on the same SHA — no red, no recurrence, no ref published.

## What Was Built

**Task 153-01-01 — Freeze + qualify (commit `feefd23b`, evidence `31e579ef`)**
- `npm version 3.22.0 --no-git-tag-version`: manifest + both lock version fields, nothing else; release-identity test pin + failure message → 3.22.0; CHANGELOG consolidated 3.22.0 entry (wave A + evidence-backed collapse + close-out) replacing the 3.21.9 wave-A section, `[Unreleased]` and older history preserved, D-89 worded per D-10, STO-02 recorded as no adapter change required, zero artifact links.
- Preflight: clean tree, Node `v24.21.0` = `.nvmrc`, 4.2 GiB / 913153 inodes free, no competing suites, owned scratch `/tmp/opencode/phase153-wal.1115Dz`; coordinates captured distinctly (phase-entry `48553e45`, peeled `v3.21.5` `f326fde1`, fresh `origin/main` `b96da02d`, 19 ahead/0 behind); `v3.22` absent locally and remotely (ls-remote exit 2, re-verified post-freeze).
- **The single qualifying run (D-07):** plain `npm test` at the frozen SHA, 09:07:12Z→09:16:02Z, exit 0 — 3384 tests / 3351 pass / 0 fail / 0 cancelled / 0 todo / 33 skipped. Zero `✖` marks in the whole log.
- Named evidence read from the log: `89-05 DR route phrase matrix` pass (D-89 quiet — historical red not a new recurrence), T2 + T2b pass (FLK-01), dead-mapping survival pass, restore lock/outbox gates pass, `uploadTooLarge 413` pass, storage regressions pass. Zero watch-seam recurrences.
- Skip reconciliation (D-01): baseline 32 identities extracted from CI run 47521561058 build job (verified headSha = peeled `v3.21.5`), both extraction counts reconcile against footers (32/32, 33/33); sorted multiset diff = exactly one added line, the named WAL-trace skip; no removals/renames. Run 47576888671 retained as retrospective cross-check only.

**Task 153-01-02 — Skip policy + WAL witness (commit `c90d4714`)**
- ROADMAP Phase 153 criterion 1 amended per D-01: `≤32 skips + named intentional skips (WAL trace harness, GSD_WAL_TRACE default-off)` — measured first, no generic slack. Measured-baseline update deferred to close (plan 03).
- Historical guard green: 24 + 20 JSONL rows intact, `git diff --exit-code $candidate` clean; product bytes at execution HEAD equal candidate.
- Witness: exact Phase 152 gated command once, fresh scratch `/tmp/opencode/phase153-wal-witness.kMLhTg`, exit 0; strict independent validation 5/5 (writer confirm 1, fresh reader 1 in WAL, rollback 0, held 0→1 after tx end, normal outcomes, post-hoc checkpoint present); timing order `writerConfirmedAt ≤ freshProbedAt ≤ heldProbedAt ≤ totalMs` proven on all five runs — visibility before any checkpoint, no checkpoint-as-remedy.
- D-13 carried: upload isolation remains `isolated-result-unknown`, routed to next milestone.

## Deviations from Plan

None — plan executed exactly as written. (One mechanical note: the plan-commit ledger `gsd-plan-head-before-153-01` was seeded retroactively to the phase-entry SHA `48553e45` at SUMMARY time; the three measured commits above are complete and verified via `git rev-list`.)

No auth gates occurred. No stubs introduced (no source code written beyond the four-file version set). No new threat surface beyond the plan's `<threat_model>` (no network endpoints, auth paths, or schema touched).

## Verification Results

| Verify | Result |
|---|---|
| `test HEAD == candidate && node --test test/release-identity.test.mjs` | exit 0, 2/2 pass |
| `npm test` (the qualifying run) | exit 0 — 3384/3351/0/0/0/33 |
| Skip multiset diff | exactly the named WAL skip |
| WAL guard (24+20 rows, byte-diff vs candidate) | exit 0 |
| WAL witness command | exit 0 |
| 5-row strict JSONL assertions | `5/5 controls validated` |

## Handoff to 153-02

Proceed on candidate `feefd23bc89e2b1f714a3b557de7074cfdb407f3` with `153-EVIDENCE.md` as the single gate ledger (D-12). Next gates: wiki byte-parity + Playwright fence → hygiene/doc contracts → dependency/DDL/pin audit → blocking-human publication checkpoint. No ref was published; nothing to reconcile remotely.

## Self-Check: PASSED

- `153-EVIDENCE.md` exists with §0 coordinates, §1 suite + skip reconciliation, §2 witness.
- Commits verified: `feefd23b` (4-file freeze), `31e579ef` (suite evidence), `c90d4714` (witness + amendment) — all present in `git log`, 3 commits over the plan base.
- `v3.22` tag still absent locally and remotely at last probe; no push performed.
