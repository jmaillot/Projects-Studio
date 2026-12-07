# Phase 154: Evidence Intake & Proof Protocol - Context

**Gathered:** 2026-12-06
**Status:** Ready for planning

<domain>
## Phase Boundary

Phase 154 delivers the evidence and protocol substrate for the entire v3.23 Transient Chase milestone. It does not fix any flake itself. It delivers:

1. A frozen milestone baseline (commit + recorded ordinary-gate numbers) that every chase in Phases 155–158 treats as its unchanged baseline, and that Phase 159 verifies nothing moved from.
2. Four opened per-signature evidence records (FLK-03, FLK-04, FLK-05, FLK-06) plus one for the isolation verdict (UPL-01), each carrying provenance, baseline signature, and links back to the archived reds — status `open` until their chase fills them.
3. One PROTOCOL.md locking the proof rules: red-before/green-after matching, ×20 isolated no-retry, first-attempt CI reds preserved, zero assertion weakening, the four cause classes, and budget/stop/exception rules.

Success = every chase in 155–159 is comparable and honest from the first attempt, without renegotiating rules mid-chase.

</domain>

<decisions>
## Implementation Decisions

### Evidence record layout

- **D-01:** All evidence records live in a shared evidence directory inside the Phase 154 phase dir: `.planning/milestones/v3.23-phases/154-evidence-intake-proof-protocol/evidence/` — one directory, one record per flake. Matches the existing per-phase evidence-file convention (152-EVIDENCE.md, D89-EVIDENCE.md).
- **D-02:** Each record is Markdown with a fixed section skeleton: provenance, baseline signature, archived-red links, cause class, evidence log, disposition. Freeform additions allowed within sections, but the skeleton is fixed so the Phase 159 ledger can index records uniformly.
- **D-03:** Phase 154 opens ALL records up front (status `open`, provenance + signature only) rather than seeding a template — the roadmap says "open the four evidence records" in this phase.
- **D-04:** Records are named by requirement ID: `FLK-03.md`, `FLK-04.md`, `FLK-05.md`, `FLK-06.md`, plus `UPL-01.md` (isolation verdict recorded separately from the FLK-06 root cause, per REQUIREMENTS.md). Requirement IDs are the milestone's cross-reference currency.

### Baseline signature content

- **D-05:** Each record freezes symptom + conditions + provenance: test file + exact test name/assertion, error signature (e.g. `EADDRINUSE 127.0.0.1:35055`), observed conditions (e.g. full-suite at concurrency 2, passes isolated 8/8), and provenance (SHA/ref, run/job). Straight from the 149 deferred-items routing record.
- **D-06:** Archived-red linkage is by reference to existing `.planning` archives — the 149/150/151 deferred-items records, `152-RESEARCH.md`, `152-DISPOSITION.md`. No CI log mining, no copied log excerpts; records stay lean and the archives stay canonical.
- **D-07:** Phase 154 freezes a single milestone baseline SHA (main at milestone start) recorded in every evidence record, so each chase's "unchanged baseline" is a specific commit and Phase 159's integrated qualification can verify nothing moved. — **Reversibility:** reversible — it is a recorded value in planning artifacts, not a code or config change.
- **D-08:** No fresh baseline test run in Phase 154. The recorded ordinary-gate numbers (3384 tests / 3351 pass / 0 fail / 33 skipped, exit 0) are reused as the pre-chase green baseline.

### Protocol doc anchoring

- **D-09:** One `PROTOCOL.md` in the Phase 154 evidence dir covers: red-before/green-after matching rules, ×20 isolated no-retry, first-attempt CI reds preserved, zero assertion weakening, the four cause classes, and budget/stop/exception rules.
- **D-10:** Downstream enforcement is documentation-based: each chase phase's CONTEXT/PLAN lists `PROTOCOL.md` in its canonical_refs, and the plan checker verifies every fix task cites it. No new tooling, no CI enforcement — fits the zero-dependency constraint.
- **D-11:** Cause classes are exactly the four from the roadmap: `test-bug` / `product-bug` / `environment-class` / `unresolved`. Each chase must declare one before closing; `unresolved` can only close as an owner-reviewed exception. No finer taxonomy.
- **D-12:** The exception/budget rules (D-13..D-15) are written into PROTOCOL.md now — chases never renegotiate them mid-flight.

### Budget/stop & exception rules

- **D-13:** Diagnosis stop rule: if a discriminator has not named the failing mechanism after ~30 isolated reproduction attempts or 2 full session-cycles (whichever comes first), the chase stops, records its evidence, and routes to exception review. The ×20 isolated no-retry rule for green proofs stays as-is from the roadmap; this cap governs the diagnosis side.
- **D-14:** Exception handling is immediate per-chase review, not batched: when a chase hits its diagnosis cap, an owner-review checkpoint goes to @jmaillot at that point. Phase 159's ledger still aggregates all dispositions at close. Required exception content: cause class `unresolved` (or disproved discriminator), full attempt log (what was tried, counts, conditions), the honest state of what remains unknown.
- **D-15:** A reproducible non-reproduction is honest evidence and closes without escalation: e.g. UPL-01 closes as `not reproduced in N isolated attempts` with conditions documented; a chase that never goes red closes as `environment-class` (or `unresolved` → exception per D-14) with the negative result recorded — never silently extended.

### Agent's Discretion

- Exact section wording of the record skeleton and PROTOCOL.md (structure is locked by D-02/D-09, prose is not).
- How the baseline SHA is captured (git rev-parse at phase start) and presented in records.
- Formatting of the attempt log within records.

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Milestone planning artifacts
- `.planning/ROADMAP.md` §Phase 154 — Goal, success criteria (baseline signatures, proof protocol, cause classes)
- `.planning/REQUIREMENTS.md` — FLK-03..07, D89-01, WAL-02, UPL-01, QLG-01, QLG-02 + milestone constraints (zero deps/DDL/pin moves/retry masking/assertion weakening)
- `.planning/STATE.md` — accumulated decisions: ordering, STO-02 closed, "all lanes converge at the exact candidate SHA"

### Archived reds — the provenance chain each evidence record must link
- `.planning/milestones/v3.22-phases/149-t2-deterministic-replay-stabilization/deferred-items.md` — FLK-03 routing record (groups-config-api :35055 EADDRINUSE, full-suite concurrency 2, passes isolated 8/8)
- `.planning/milestones/v3.22-phases/150-d-89-diagnosis-on-the-unchanged-storage-baseline/deferred-items.md` — FLK-04 routing record (restore-overwrite :882 restore_lock)
- `.planning/milestones/v3.22-phases/151-wal-visibility-reproduction-or-refutation/deferred-items.md` — FLK-05/FLK-06 routing records (restore-overwrite :1003 outbox claims; uploadTooLarge 413) and WAL watch state
- `.planning/milestones/v3.22-phases/152-evidence-backed-remediation-conditional/152-RESEARCH.md` — transient analysis carried into the chase
- `.planning/milestones/v3.22-phases/152-evidence-backed-remediation-conditional/152-DISPOSITION.md` — disposition format precedent

### Protocol precedents
- `.planning/milestones/v3.22-phases/153-close-out-gate-release-publication/153-EVIDENCE.md` — evidence-file format precedent
- Root-cause-not-mask protocol per v3.12/v3.13/v3.22 discipline (referenced from STATE.md constraints)

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- Per-phase evidence-file convention (`152-EVIDENCE.md`, `D89-EVIDENCE.md`, `153-EVIDENCE.md`): the record skeleton in D-02 extends this established pattern.
- Deferred-items routing records (149/150/151): already contain the four transients' symptoms, conditions, and routing decisions — the primary source for baseline signatures.
- Existing `tdd/red-*.json` evidence JSONs (e.g. `51-01-tdd-red-evidence.json`): show the project's red-evidence tracking precedent (records here are Markdown per D-02, but the naming/first-red discipline echoes it).

### Established Patterns
- Root-cause-not-mask discipline (v3.12/v3.13/v3.22): constrains PROTOCOL.md — no retry masking, no assertion weakening, first-attempt reds preserved.
- `.planning`-resident documentation: protocol and records live in planning artifacts, not repo `docs/` — consistent with D-09.
- Requirement IDs (FLK-xx, UPL-xx, D89-xx, WAL-xx, QLG-xx) as the cross-reference currency — records and protocol cite by these.

### Integration Points
- Phases 155–158 consume PROTOCOL.md + the open records (canonical_refs entry per D-10).
- Phase 159 aggregates records into the disposition ledger (QLG-01) and verifies the frozen baseline SHA is unchanged (QLG-02).
- D-89/WAL (Phase 158) run independently of the four chases but link their dispositions through the same ledger.

</code_context>

<specifics>
## Specific Ideas

- The user wants lean records: symptom + conditions + provenance, linked by reference — not self-contained log dumps.
- Honesty mechanics are the point of this phase: numeric, countable budgets (×20 green, ~30/2-cycle diagnosis), immediate owner review on exceptions, and negative results treated as valid evidence.
- "Written down once and referenced by every subsequent chase" — PROTOCOL.md is the single anchor; chases cite, never restate or renegotiate.

</specifics>

<deferred>
## Deferred Ideas

None — discussion stayed within phase scope.

</deferred>

---

*Phase: 154-Evidence Intake & Proof Protocol*
*Context gathered: 2026-12-06*
