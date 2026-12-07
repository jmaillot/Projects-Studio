---
phase: 154-evidence-intake-proof-protocol
plan: "01"
subsystem: planning/evidence
tags: [req-FLK-07, evidence-intake, proof-protocol, transient-chase, documentation-only]
requires:
  - 91f0fc8f17d33a61ff33d4a0232fbc09da882537 (frozen milestone anchor, parent of milestone-open 7da3673a, peeled v3.22.1)
  - ".planning/milestones/v3.22-phases/149-t2-deterministic-replay-stabilization/deferred-items.md"
  - ".planning/milestones/v3.22-phases/150-d-89-diagnosis-on-the-unchanged-storage-baseline/deferred-items.md"
  - ".planning/milestones/v3.22-phases/151-wal-visibility-reproduction-or-refutation/deferred-items.md"
  - ".planning/milestones/v3.22-phases/152-evidence-backed-remediation-conditional/152-RESEARCH.md"
  - ".planning/milestones/v3.22-phases/152-evidence-backed-remediation-conditional/152-DISPOSITION.md"
  - ".planning/milestones/v3.22-phases/153-close-out-gate-release-publication/153-EVIDENCE.md"
  - ".planning/milestones/v3.22-phases/153-close-out-gate-release-publication/153-RESEARCH.md"
provides:
  - ".planning/milestones/v3.23-phases/154-evidence-intake-proof-protocol/evidence/FLK-03.md"
  - ".planning/milestones/v3.23-phases/154-evidence-intake-proof-protocol/evidence/FLK-04.md"
  - ".planning/milestones/v3.23-phases/154-evidence-intake-proof-protocol/evidence/FLK-05.md"
  - ".planning/milestones/v3.23-phases/154-evidence-intake-proof-protocol/evidence/FLK-06.md"
  - ".planning/milestones/v3.23-phases/154-evidence-intake-proof-protocol/evidence/UPL-01.md"
  - ".planning/milestones/v3.23-phases/154-evidence-intake-proof-protocol/evidence/PROTOCOL.md"
affects:
  - "Phases 155–158 (chases cite PROTOCOL.md + applicable records in canonical_refs; plan checker verifies citations)"
  - "Phase 159 (disposition ledger reconciliation, anchor/gate preservation, candidate qualification, archive-collision preflight)"
tech-stack:
  added: []
  patterns:
    - "Fixed six-H2 evidence-record skeleton (Provenance / Baseline Signature / Archived-red Links / Cause Class / Evidence Log / Disposition)"
    - "Three-role SHA attribution: frozen anchor vs imported gate measurement vs historical red provenance"
key_files:
  created:
    - ".planning/milestones/v3.23-phases/154-evidence-intake-proof-protocol/evidence/FLK-03.md"
    - ".planning/milestones/v3.23-phases/154-evidence-intake-proof-protocol/evidence/FLK-04.md"
    - ".planning/milestones/v3.23-phases/154-evidence-intake-proof-protocol/evidence/FLK-05.md"
    - ".planning/milestones/v3.23-phases/154-evidence-intake-proof-protocol/evidence/FLK-06.md"
    - ".planning/milestones/v3.23-phases/154-evidence-intake-proof-protocol/evidence/UPL-01.md"
    - ".planning/milestones/v3.23-phases/154-evidence-intake-proof-protocol/evidence/PROTOCOL.md"
  modified: []
decisions:
  - "Single frozen anchor 91f0fc8f17d33a61ff33d4a0232fbc09da882537 in every record/protocol; ordinary gate (3384/3351/0/33, exit 0, 32 + named GSD_WAL_TRACE skip) separately attributed to Phase 153 at feefd23b — never presented as a measurement of the anchor or of Phase 154."
  - "FLK-03 boot ambiguity preserved (first vs second boot not guessed); isolated file passes (8/8, 24/24) labeled as test-count observations, never green proof."
  - "FLK-05 keeps BOTH reds (full-suite + isolated) as separate observations; FLK-06 keeps main run 47573795758 red and v3.21.9 tag run 47573795731 green as separate CI observations at identical SHA 55e62896 — contrast is provenance, not isolation."
  - "UPL-01 opened as isolated-result-unknown; tag-CI green and ordinary-suite green explicitly ruled out as isolation proof; D-15 closure paths predeclared."
  - "PROTOCOL.md P1–P9: fail-first/matched discriminator, 20/20 fresh isolated no-retry green, zero masking, append-only first-attempt retention, experiment matrix, earlier-of diagnosis cap (~30 attempts / 2 session-cycles) with immediate @jmaillot checkpoint, exactly four closure classes, D-15 negative-result closure, downstream citation obligation, Phase 159 archive-collision handoff."
metrics:
  duration: "~2 minutes (first task commit 2026-12-06T15:13:54+01:00, execution audit complete 2026-12-06T14:15:43Z)"
  completed: 2026-12-06
  tasks: 2
  files: 6
status: complete
actuals:
  tokens: 9984
  tasks: 2
  commits: 2
plan_head_before: 2d1f5475db3e74a55be7145717adcb20b843b647
plan_head_after: a9990530
---

# Phase 154 Plan 01: Evidence Intake & Proof Protocol Summary

Freeze the v3.23 baseline (anchor `91f0fc8f…`, imported Phase 153 ordinary gate at `feefd23b…`) and open five source-linked evidence records — FLK-03/04/05/06 plus the separate UPL-01 isolation-verdict record — under one canonical `PROTOCOL.md` proof/stop/exception contract, so every chase in Phases 155–158 is comparable and honest from its first attempt.

## Execution-Entry Head

- `2d1f5475db3e74a55be7145717adcb20b843b647` (main). Entry `git status --short --untracked-files=all` was clean except the pre-existing untracked `.planning/.gsd-allow-shrink`, which was left untouched and uncommitted (per instruction).
- D-07 anchor preflight PASSED: `git diff --exit-code 91f0fc8f -- . ':!.planning'` → clean at entry and re-verified clean after both commits; `91f0fc8f17d33a61ff33d4a0232fbc09da882537` confirmed as the parent of milestone-opening commit `7da3673a020f99006e31ca34460a9cc037fdae3f` and as peeled `v3.22.1`.

## Tasks Executed

| Task | Name | Commit | Files |
| ---- | ---- | ------ | ----- |
| 1 (tracer) | Trace the port red from its archive through the frozen record to the proof contract | `04ecaaca` | evidence/FLK-03.md, evidence/PROTOCOL.md |
| 2 (auto) | Open both restore records and the separate upload root-cause and isolation records | `a9990530` | evidence/FLK-04.md, FLK-05.md, FLK-06.md, UPL-01.md |

## Checks and Results (artifact/Git checks only — no runtime tests, per D-08)

| Check | Method | Result |
|---|---|---|
| Anchor preflight (D-07) | `git diff --exit-code 91f0fc8f -- . ':!.planning'`; commit-parent + tag peel probes | PASS (entry, between tasks, and after both commits) |
| Task 1 automated verify | Plan's `set -e` grep/test chain (Status/open, PROTOCOL link, EADDRINUSE signature, both SHAs in both docs, live archive links, protocol tokens incl. 20/20, @jmaillot, canonical_refs, four classes) | PASS (run at task time and re-run at plan verification) |
| Task 2 automated verify | Plan's `set -e` chain (exact six-file directory listing, per-record `Status: open`, exact ordered six-H2 skeleton, both SHAs, PROTOCOL link, per-record archive link, FLK-06 run IDs, UPL-01 isolated-result-unknown + FLK-06 link) | PASS (run at task time and re-run at plan verification) |
| Link resolution (manual verify) | Every local Markdown link resolved relative to its evidence file | PASS — 66/66 targets exist, 0 dead |
| Source-identity review (manual verify) | Records read against 149/150/151 deferred-items, 149-T2-EVIDENCE §3, 151-02-SUMMARY Deviations §2, 152-RESEARCH/152-DISPOSITION §4/§7, 153-EVIDENCE §1, 153-RESEARCH §5, static test sources at the anchor | PASS — both FLK-05 reds kept distinct; expected 413 contract distinguished from the red's unknown stage/error; no D-89/nearby-case metadata borrowed; 8/8 and 24/24 labeled as observations, not proof; five records open, zero new attempts |
| Scope audit (plan verification §2) | `git diff --name-status 2d1f5475 --` + `git ls-files --others --exclude-standard` vs entry state; `git diff --check 2d1f5475 -- "$E"`; anchor diff re-run | PASS — exactly the six allowlisted evidence files added; `.planning/.gsd-allow-shrink` the only other untracked path (pre-existing, untouched); no whitespace errors; no non-planning drift |
| Validation scope (plan verification §3) | Recorded as artifact/Git checks only | Confirmed — ordinary-gate numbers are cited historical references, not measurements |

## Phase 159 Archive-Collision Handoff

Installed GSD milestone completion performs a **whole-directory archive move** into `${version}-phases` with a same-name destination — and `.planning/milestones/v3.23-phases/154-evidence-intake-proof-protocol/` **already exists and is nonempty** (it holds this evidence directory). This is written into `PROTOCOL.md` §P9 and each record's context: the Phase 159 close-out owner MUST preflight the installed whole-directory archive move against that existing nonempty destination, then use a **non-overwriting reconciliation** — or skip automated phase archiving for that invocation and reconcile separately. Preserve the stable evidence path `.planning/milestones/v3.23-phases/154-evidence-intake-proof-protocol/evidence/`; never move or duplicate the active phase directory during a chase. Nothing was archived or moved in this phase.

## Downstream Obligations Written (not executed here)

- Phases 155–158 must list the exact repo-relative path `.planning/milestones/v3.23-phases/154-evidence-intake-proof-protocol/evidence/PROTOCOL.md` plus their applicable records in CONTEXT/PLAN `canonical_refs`; every fix task cites the protocol; the downstream plan checker verifies citations (PROTOCOL.md §P8).
- FLK-04/FLK-05 proofs: independent records plus joint verification. Phase 158 keeps independent D-89/WAL dispositions without reopening STO-02. Phase 159 reconciles all dispositions and original CI outcomes, keeps the start anchor and ordinary gate unchanged, and separately qualifies the exact integrated candidate SHA.

## Deviations from Plan

None — plan executed exactly as written. Both automated verify chains, the manual link/source reviews and the scope audit passed on first run; the tracer feedback gate was re-verified end-to-end before Task 2 expansion.

## Known Stubs

None — no stub patterns in the deliverables; every record is complete at intake by design (open status, pending cause class, explicit `not recorded in cited archive` labels for genuine historical unknowns, which are intentional D-06 unknowns, not stubs).

## Threat Surface

No new security-relevant surface: documentation-only, `.planning`-resident, no endpoints/auth/file-access/schema changes. Threat mitigations T-154-01…04 applied as written (anchor verified, first reds preserved append-only, archives linked not copied, Phase 159 collision documented).

## Self-Check: PASSED

All six deliverable files verified on disk; both task commits (`04ecaaca`, `a9990530`) verified in history; scope audit confirmed exactly six files added since execution-entry HEAD `2d1f5475db3e74a55be7145717adcb20b843b647`.

