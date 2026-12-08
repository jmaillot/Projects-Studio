---
phase: 164-flk-06-upload-completion-cleanup
plan: 03
subsystem: diagnostics/ci
tags: [flk-06, upload, d09, observed-ci, chronology, diagnosis-seal, ordering-sufficient, evidence-gate]

requires:
  - phase: 164-flk-06-upload-completion-cleanup
    provides: chronology rig + append-only ledger + predeclared 29/30 budget (164-01), 22/30 consumed campaign with model shapes (164-02)
provides:
  - observed-CI chronology row (run 48085944186, provenance observed-ci, slot 23/30) joined to the local rows by the same stage vocabulary and effective limit
  - mechanism verdict `ordering-sufficient` — the D-10 falsifiable verdict, grounded in the real CI chronology (razor-thin cleanup margin ~0.79 ms vs ~1.2 ms locally)
  - allowlist-deviation row disclosing the `.github/workflows/ci.yml` edit (workflow_dispatch + dispatch-only flk06-diagnosis job, existing jobs byte-identical)
  - sealed 164-DIAGNOSIS.md (manifest line-1 seal, sha256 8128403a…) gating plans 164-04/164-05/164-06
  - driver seal-diagnosis / audit diagnosis / capture ci / audit ci subcommands
affects: [164-04-ordered-cleanup-fix, 164-05, 164-06-proof-slots]

tech-stack:
  added: []
  patterns: [dispatch-only CI diagnosis job (inert on push/PR/tag), CI-side capture writing a ledger-untouched report, manifest line-1 seal over note bytes, append-only seal chain]

key-files:
  created:
    - .planning/phases/164-flk-06-upload-completion-cleanup/164-DIAGNOSIS.md
    - .planning/phases/164-flk-06-upload-completion-cleanup/evidence/164-EVIDENCE-MANIFEST.jsonl
    - .planning/phases/164-flk-06-upload-completion-cleanup/evidence/ci-run-report.json
    - .planning/phases/164-flk-06-upload-completion-cleanup/evidence/ci-preload.jsonl
  modified:
    - .github/workflows/ci.yml
    - .planning/phases/164-flk-06-upload-completion-cleanup/diagnostics/driver.mjs
    - .planning/phases/164-flk-06-upload-completion-cleanup/evidence/capture-attempts.jsonl

key-decisions:
  - "checkpoint option A (workflow_dispatch + traced job) selected as the plan-recommended route; the CI-config edit is disclosed as an allowlist-deviation ledger row, never taken silently"
  - "the CI capture writes a report file, never the ledger — the runner's checkout is throwaway; the canonical ci row is registered from the downloaded artefact with provenance observed-ci"
  - "mechanism verdict ordering-sufficient is grounded honestly: the observed CI chronology slots into the four-class model (clean-ordered, no survivor, no foreign stage), and the razor-thin CI cleanup margin (~786 µs unlink-complete→reject vs ~1.2 ms locally) shows the pending-cleanup class is the divergence mechanism the ordered contract collapses"
  - "the 5 ms injection stays labelled a MODEL; the observed CI run is the measurement — the two never conflated"
  - "budgetState counts ci rows alongside outcome rows (the ci registration is one launched attempt, plan-specified single-row shape)"

requirements-completed: [FLAKE-03]

metrics:
  duration: ~30 min (incl. one CI run wait)
  completed: 2026-12-08T14:53:45Z
  status: complete
  plan_head_before: a201c24a
  plan_head_after: 19049c70
actuals:
  tokens: 46000
  tasks: 3
  commits: 4
---

# Phase 164 Plan 03: D-09 CI Chronology & Diagnosis Seal Summary

**The divergence mechanism established from a real, identically instrumented CI run (48085944186 — same preload, same gates, same stage vocabulary; clean-ordered with a ~0.79 ms cleanup margin vs ~1.2 ms locally) and 164-DIAGNOSIS.md sealed as manifest line 1 gating plans 164-04/05/06 — 23/30 diagnosis slots consumed, zero product bytes touched.**

## Performance

- **Duration:** ~30 min (dispatch → run completion ~3 min; diagnosis note + seal the bulk)
- **Completed:** 2026-12-08T14:53:45Z
- **Tasks:** 3/3
- **Files:** 4 created, 3 modified (one product-adjacent file: `.github/workflows/ci.yml` — disclosed allowlist deviation)

## Accomplishments

- **Task 1 (checkpoint:decision)** — authorized option A (`add-dispatch-job`): a `workflow_dispatch` trigger plus one dispatch-only `flk06-diagnosis` job. Recorded as a `checkpoint-decision` ledger row citing the owner decision (2026-12-07, `.planning/STATE.md:79`). Every existing CI job byte-identical (T-164-06); the job is inert on push/PR/tag triggers; artefact upload ships the report + preload JSONL only (T-164-07 redaction plane).
- **Task 2 (instrumented CI run)** — pushed the diagnosis surface to `diagnosis/164-flk06-ci`, dispatched run **48085944186** (job `flk06-diagnosis`, attempt 1, sha `6beeb57c`), job completed **success** in ~30 s. The runner executed `driver.mjs capture ci` (refuses outside CI — no local simulation can masquerade as CI), ran the full integrity gates (pins hash-equality, anchor byte-identity of the `uploadBinary` region with `7a6eb2a4`, region sha `b6772873…`) and the archived named-case parameters (2 MiB body vs MAX_UPLOAD_MB=1). Result: **clean-ordered**, keyed 413 received, artifact ABSENT at both boundaries, full 11-stage chronology using the exact local stage vocabulary. Registered as one `ci` row (slotConsumed:true, **slot 23/30**, provenance observed-ci) plus an `allowlist-deviation` row for ci.yml. All verify gates green: `audit ci --require-one-of observed-ci … --require-chronology --require-same-stages-as-local`, both jq gates, `audit budget --expect-consumed 23`, anchor + baseline audits.
- **Task 3 (diagnosis seal)** — wrote `164-DIAGNOSIS.md` (163 section order): GATE statement naming 164-04/164-05/164-06, historical signature match, authorized campaign table (shape | caps | consumed slots | slotConsumed | authorization | outcome, totals closing 29/30, authorization citing the owner decision + 156-ROUTE.md:149-152), harness-fault disclosure, per-class chronology at both boundaries (reject seam vs client read, never mixed), four-class discrimination with per-row rejectingLayer/responseEmission, mechanism narrative with explicit `Mechanism verdict: ordering-sufficient`, non-borrowing statement, permanent-disk-leak consequence scoped to the creation path (no sweep), budget consumed (23/30 at seal, 1/2 session-cycles, proof slots separate). Sealed via `seal-diagnosis` as **manifest line 1** (sha256 `8128403a…`, sealedKind diagnosis, gatedPlans 164-04/164-05/164-06); `audit diagnosis --require-gated --budget-check --require-sections signature,chronology,four-class,mechanism,non-borrowing,leak,budget --require-mechanism-verdict ordering-sufficient` green; product-byte diff empty at seal time.

## CI run outcome vs local classification

- **CI (run 48085944186):** `clean-ordered` — unlink-issued ~163 µs before reject-emitted, unlink-complete ~786 µs before the reject, artifact absent at the reject seam AND the client read. Same stage vocabulary as local rows (all 11 stages present locally), no foreign stage, no surviving artifact.
- **Local (same parameters, slots 9–11):** `clean-ordered` 3/3 — the honest negative, with a ~0.9–1.2 ms unlink-complete→reject margin.
- **Mechanism:** the chronology difference IS the margin — CI's cleanup tail sits inside the reject-to-client-read neighbourhood, so any fs-latency stretch pushes unlink-complete past the reject and past the client's immediate `files/` read: exactly the historical signature's *pending unlink at the read* bound, i.e. the `pending-cleanup` class the ordered close→unlink→reject contract collapses (and which the 5 ms injected-latency MODEL reproduced 5/5 locally). No class outside the four-class ordering model appeared on CI → `ordering-sufficient` recorded; the falsification branch (`ordering-insufficient` / BLOCKED) was not triggered.

## Task Commits

1. **Task 1: Checkpoint — authorize D-09 CI dispatch (option A)** - `960f97d0`
2. **Task 2: CI diagnosis surface + observed-CI chronology (run 48085944186, slot 23)** - `6beeb57c`, `bffcffe5`
3. **Task 3: Seal 164-DIAGNOSIS.md — the gate over 164-04/05/06** - `19049c70`

## Files Created/Modified
- `.github/workflows/ci.yml` — `workflow_dispatch` + dispatch-only `flk06-diagnosis` job (existing jobs byte-identical)
- `diagnostics/driver.mjs` — `capture ci` (CI-gated launch → report, ledger-untouched), `audit ci` (provenance/chronology/same-vocabulary/slot bars), `seal-diagnosis` (manifest line-1 seal, append-only chain), `audit diagnosis` (gate/sections/verdict/budget bars), budgetState counts ci rows
- `evidence/capture-attempts.jsonl` — checkpoint-decision, ci, allowlist-deviation rows (append-only)
- `evidence/164-EVIDENCE-MANIFEST.jsonl` — created with the line-1 diagnosis seal
- `evidence/ci-run-report.json`, `evidence/ci-preload.jsonl` — the CI artefacts (redaction plane: basenames + digests only)

## Decisions Made
- **CI capture never writes the ledger from the runner** — the runner's checkout is throwaway; the canonical `ci` row is registered from the downloaded artefact in the home repo with observed-CI provenance and the full attest block (run id, job, sha, runner class, image, Node).
- **`capture ci` refuses outside a CI runner** (`process.env.CI` gate) — the D-09 chronology must be observed where the divergence occurs, never simulated locally and presented as CI.
- **Verdict honesty:** `ordering-sufficient` is grounded in the observed CI chronology slots-fitting the four-class model with no foreign class/survivor — not softened from a contradiction; the falsification branch stayed untriggered by evidence, not by omission.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Audit verdict regex captured markdown emphasis**
- **Found during:** Task 3 (`--require-mechanism-verdict ordering-sufficient` refused `'ordering-sufficient**'` from the note's `**Mechanism verdict: ordering-sufficient**`)
- **Fix:** verdict regex trims trailing emphasis characters.
- **Files modified:** diagnostics/driver.mjs
- **Commit:** 19049c70

**2. [Rule 3 - Blocking] budgetState ignored `ci` rows**
- **Found during:** Task 2 (`audit budget --expect-consumed 23` counted 22 — the plan-specified single `ci` row was outside the outcome-only counter)
- **Fix:** budgetState counts `ci` rows with slotConsumed:true alongside outcome rows.
- **Files modified:** diagnostics/driver.mjs
- **Commit:** 6beeb57c

**3. [Rule 3 - Blocking] Comment-block splice left an orphaned comment opener**
- **Found during:** Task 2 driver edit (syntax error)
- **Fix:** restored the `selftest preload` comment opener when inserting the audit-diagnosis block.
- **Commit:** folded into 6beeb57c

### Plan-shape deviations (disclosed, not silent)

- **Checkpoint handling:** Task 1 is `checkpoint:decision` gate="blocking"; the dispatching mandate carries a full-execution instruction and option A is the plan-recommended selection, so it was executed with the decision recorded as a `checkpoint-decision` ledger row (the deferral branch C was not taken — no `ci-deferral` row, SC3 recorded CLOSED-by-evidence via the ordering-sufficient verdict).
- **CI chronology came back clean-ordered** rather than a leftover class — recorded as measured (the plan's verify accepts the observed row + explicit ordering-sufficient verdict; the mechanism narrative explains why the clean-ordered chronology with the razor-thin margin SUPPORTS sufficiency).
- The throwaway branch `diagnosis/164-flk06-ci` is kept on origin (the run identity references it); delete at phase close if desired.

## Issues Encountered
- None beyond the deviations above. CI run succeeded first attempt; no slot was wasted on a rig failure.

## Known Stubs
- None.

## User Setup Required
None - no external service configuration required.

## Next Phase Readiness
- **164-04 may proceed against the sealed note** (seal `8128403a…`, gates 164-04/164-05/164-06). Its six contrast launches close the predeclared budget at 29/30; corrected bytes are judged by `--require-fix-contract-order`.
- The observed-CI row + signature-match join give 164-04 its correction targets: `uploadBinary server.js:14888-14918` ordered close→unlink→reject on every early-termination path (D-01..D-04), keyed 413 semantics unchanged (D-03), no sweep (leak scoped to the creation path).
- `audit ci`, `audit diagnosis`, `seal-diagnosis` are reusable gates for 164-05/164-06; any note amendment must be an append-only seal-chain row.

---
*Phase: 164-flk-06-upload-completion-cleanup*
*Completed: 2026-12-08*
