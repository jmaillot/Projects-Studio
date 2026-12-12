---
phase: 174-reopen-evidence-at-the-sealed-candidate
plan: 01
subsystem: evidence-governance
tags: [flk-03, owner-authorization, predeclaration, preflight, evidence-manifest]
requires: [162-DISPOSITION.md admissibility block, 162-PREFLIGHT.md shapes, 160-CONTRACTS.md stop bars]
provides: [174-OWNER-AUTH.md, 174-PREDECLARATION.md (SC-1), 174-PREFLIGHT.md, evidence/174-EVIDENCE-MANIFEST.jsonl rows 1-2 (candidate-pin, owner-auth)]
affects: [174-02 (hunt cells), 174-03 (byte-neutrality proof), 174-04 (proof bundle)]
tech-stack:
  added: []
  patterns: [write-first timestamped predeclaration (SC-1), byte-for-byte verbatim trigger citation, kind-keyed append-only manifest]
key-files:
  created:
    - .planning/phases/174-reopen-evidence-at-the-sealed-candidate/174-OWNER-AUTH.md
    - .planning/phases/174-reopen-evidence-at-the-sealed-candidate/174-PREDECLARATION.md
    - .planning/phases/174-reopen-evidence-at-the-sealed-candidate/174-PREFLIGHT.md
    - .planning/phases/174-reopen-evidence-at-the-sealed-candidate/evidence/174-EVIDENCE-MANIFEST.jsonl
  modified: []
decisions:
  - "Fresh owner authorization recorded verbatim: 'Authorize — 13-slot budget (Recommended)', decidedBy @jmaillot, decidedAt 2026-12-12"
  - "Budget fixed arithmetically pre-launch: loadedCap 2 + isolatesCap 11 = 13, trading 162's identical D-82-6 repetition for T-147-01 boot-neighbourhood coverage"
  - "Manifest canonical order pin→auth; downstream readers locate rows by kind, never line number"
metrics:
  duration: ~3 min
  completed: 2026-12-12
  status: complete
plan_head_before: 4668091a94b116bc5e6db0d8f7cd07a66f5ae427
plan_head_after: 5dfedceb
commits: 3
actuals:
  tokens: 26000
  tasks: 3
  commits: 3
---

# Phase 174 Plan 01: Reopen Evidence — Authorization + Predeclaration + Preflight Summary

Fresh owner authorization (13-slot budget) recorded verbatim ahead of a timestamped SC-1 predeclaration (2 loaded + 11 isolated cells, byte-identical admissibility block) and a clean preflight inventory — zero hunt cells launched, zero product/test bytes moved.

## What Was Done

1. **Task 1 — Owner authorization (checkpoint:decision, pre-answered):** the owner answered in the planning conversation (2026-12-12): "Authorize — 13-slot budget (Recommended)". Recorded verbatim in `174-OWNER-AUTH.md` (fenced Status block, verbatim question + answer, decidedBy @jmaillot, decidedAt 2026-12-12, explicit statement that this authorization precedes ANY hunt-intent row). Manifest row `kind=owner-auth` written with decision `authorize-fresh-hunt` and budget `{loadedCap:2, isolatesCap:11, cells:13}`. Not re-asked per plan instruction.
2. **Task 2 — Predeclaration:** `174-PREDECLARATION.md` authored at `2026-12-12T07:56:27Z` (before first launch, SC-1): arithmetic budget 2+11=13 with the smaller-than-162 justification; admissibility block byte-for-byte from `162-DISPOSITION.md:79-85` (diff silent); anchor = post-173 HEAD `4668091a…` with the four seam files; raw artifacts at `/tmp/opencode/phase174-raw-<runId>/`; verdict enum {fix landed, terminal bounded negative}. Manifest reconciled to canonical pin→auth order (the one sanctioned reorder — file had exactly one row).
3. **Task 3 — Preflight:** `174-PREFLIGHT.md` records measured env (Node v24.21.0, npm 11.19.0, Linux 7.0.0-44-generic, ss iproute2-6.19.0, /proc readable), HEAD equals the predeclaration pin, standing rules (GSD_QUALIFY_EVIDENCE_ROOT per invocation; `--allow-archive-write` never passed), crate probe (`/tmp/opencode` exists, writable, outside the work tree), pre-run `git status --porcelain .planning/milestones/` → empty (0 lines), and no ambient `*_TEST_TOKEN`.

## Verification Results (cited)

- Task 1 `<automated>`: `TASK1_VERIFY_OK` (auth file exists, decidedAt present, verbatim answer present, manifest row decision `authorize-fresh-hunt` present).
- Task 2 `<automated>`: `TASK2_VERIFY_OK` (predeclaration exists; loadedCap 2 / isolatesCap 11 greps pass; **diff of admissibility block vs 162-DISPOSITION.md:79-85 silent**; candidate-pin row present).
- Task 3 `<automated>`: `PREFLIGHT_OK` (preflight file exists, snapshot line present, `/tmp/opencode` exists+writable, archive tree empty).

## Deviations from Plan

None — plan executed exactly as written.

## Known Stubs

None.

## Threat Flags

None — no new security-relevant surface (evidence-only plan; threat register T-174-01/02/03 mitigations all landed: predeclaration timestamped pre-launch, byte-for-byte diff gate passed, archive-clean snapshot recorded).

## Self-Check: PASSED

- Files exist: 174-OWNER-AUTH.md, 174-PREDECLARATION.md, 174-PREFLIGHT.md, evidence/174-EVIDENCE-MANIFEST.jsonl (2 rows: candidate-pin, owner-auth; no hunt-intent row).
- Commits exist: 156c0d0a, 7229ccbb, 5dfedceb.
