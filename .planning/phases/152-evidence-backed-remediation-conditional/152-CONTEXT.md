# Phase 152: Evidence-Backed Remediation (Conditional) - Context

**Gathered:** 2026-12-05
**Status:** Ready for planning

<domain>
## Phase Boundary

Both conditional branches were resolved by wave A: Phase 151 REFUTED the WAL-visibility defect (40 faithful-replay attempts, zero reproductions; H-A commit-boundary race best explains 147) and Phase 150 ended inconclusive on D-89 (retained + instrumented + escalated). Phase 152 therefore collapses to evidence-recording: zero product diff, zero adapter change. The deliverable is one auditable disposition artifact consolidating the collapse, the D-89 formal close, and the wave-A transient watch ledger — plus one final harness sanity run.

</domain>

<decisions>
## Implementation Decisions

### Collapse artifact
- **D-01:** A single `152-DISPOSITION.md` in the phase dir records the STO-02 collapse ("no adapter change required", citing 151-WAL-TRACE-FINDING.md + the JSONL run records) and the FLK-02 disposition (diagnosis complete, citing 150's D89-EVIDENCE.md + instrumentation commits) — one artifact the Phase 153 gate reads directly. Mirrors the 147-BACKUP-EVIDENCE.md pattern. — **Reversibility:** reversible

### D-89 formal close
- **D-02:** FLK-02 is formally closed as "diagnosed-and-retained": the diagnostic half is complete (instrumented pollDb in both copies, poll contract intact), the fix half is vacuous-by-evidence (no mechanism proven — all four hypotheses unresolved), and the red remains live with diagnostics attached, never masked. The disposition re-affirms the poll-contract grep counts (timeoutMs: 60000 = 3/0, setTimeout(tick, 40) = 1/2) still hold post-wave-A. — **Reversibility:** reversible

### Transient watch ledger
- **D-03:** The four wave-A transients are consolidated into a single watch-ledger section of 152-DISPOSITION.md — EADDRINUSE :35055 (groups-config-api), restore-overwrite :882 (restore_lock claimed_by), restore-overwrite :1003 (outbox claims), uploadTooLarge 413 — each with file:line, observed-once evidence, isolation-pass status, and a 153-gate routing rule (recurring → chase under the root-cause-not-mask protocol; silent through close-out → recorded as environment-class and closed). — **Reversibility:** reversible

### Vacuous criteria proof
- **D-04:** Each vacuous success criterion (1, 3, 4) gets an explicit N/A record in 152-DISPOSITION.md: criterion number, branch taken, the wave-A evidence that selected the branch (file:line), and what would have been required had the branch gone the other way. The collapse is auditable, not silent. — **Reversibility:** reversible

### Final harness sanity
- **D-05:** Phase 152 runs the standing gated WAL harness once (GSD_WAL_TRACE=1, a small fresh-reader control batch, e.g. 5 runs) confirming immediate committed-row visibility still holds on the current tree — strengthening the collapse against "the tree changed since 151" objections. Result recorded in 152-DISPOSITION.md as a post-wave-A data point alongside 151's 40-run record. — **Reversibility:** reversible

### the agent's Discretion
- REQUIREMENTS.md checkbox timing for STO-02/FLK-02 (during 152 vs at 153), exact control-batch size for D-05, disposition doc section order, traceability row wording.

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Phase contract
- `.planning/ROADMAP.md` — Phase 152 section (conditional criteria 1-4; criterion 2 is the branch taken)
- `.planning/REQUIREMENTS.md` — STO-02 (collapse clause) + FLK-02 (diagnosed-and-retained clause); note the traceability table's FLK-02 row already says "Complete"

### Wave-A evidence (the branches)
- `.planning/phases/151-wal-visibility-reproduction-or-refutation/151-WAL-TRACE-FINDING.md` — the refutation verdict + H-A disposition + "no adapter change required" routing
- `.planning/phases/151-wal-visibility-reproduction-or-refutation/` — wal-trace-runs.jsonl + wal-trace-runs-concurrency2.jsonl (40 records)
- `.planning/phases/150-d-89-diagnosis-on-the-unchanged-storage-baseline/` — D89-EVIDENCE.md, deferred-items.md (hypothesis table, owner ping), 150-01/02-SUMMARY.md
- `.planning/phases/151-wal-visibility-reproduction-or-refutation/deferred-items.md` — restore-overwrite :1003 + uploadTooLarge entries

### Code surfaces
- `test/wal-visibility-trace.test.mjs` — the standing gated harness for the D-05 sanity run (read-only; run only)
- `test/restore-instance.test.mjs` / `test/restore-routes.test.mjs` — instrumented pollDb (read-only; grep counts only)
- Zero product surfaces — this phase has NO product diff by design

</canonical_refs>

<code_context>
## Codebase Notes

- Harness gate: `GSD_WAL_TRACE=1 node --test test/wal-visibility-trace.test.mjs` — skipped by default (exit 0, zero suite cost).
- Poll-contract greps (established in 150-01 Task 2 verify): `grep -c "timeoutMs: 60000" test/restore-instance.test.mjs` → 3; restore-routes → 0; `setTimeout(tick, 40)` → 1 / 2.
- The release-identity test pins version surfaces — if 152's commits ride a release tag, sync pkg/lock/test-pin/CHANGELOG (v3.21.9 convention).
- Suite baseline at wave-A close: 3401 tests / 3368 pass / 0 fail / 33 skipped.

</code_context>

<deferred>
## Noted for Later

- REQUIREMENTS.md checkbox timing (STO-02/FLK-02) — agent discretion, leaning 152-with-traceability-update.
- Transient chasing — only on recurrence, at Phase 153 or later under the root-cause protocol.

</deferred>
