---
phase: "158-d-89-wal-dispositions"
phase_number: "158"
created: "2026-12-06"
---

# Phase 158 Context — D-89 & WAL Dispositions

<domain>
## Phase Boundary

Both retained items reach terminal, honest dispositions without re-litigating the closed STO-02 no-adapter-change ruling: (1) D-89 — a terminal bundle captured via the repaired `asReaderApi` seam (commit 40d7655a) routed to @jmaillot with the 60 s deadline and `3/0 + 1/2` poll contract unchanged, ending the record either fixed (named mechanism + red-before/green-after + ×20 proof) or finalized environment-class NOT-fixed with a documented reopening trigger; (2) WAL-02 — the Phase 147 watch closed by a scoped replay under the standing `GSD_WAL_TRACE=1` harness with validated JSONL (writer-API-confirmed commit, fresh independent reader, held-snapshot and rollback controls, checkpoints only after observations) and an explicit final decision: a fix if the replay reproduces the visibility defect, or a permanent disposition with reopening trigger. Neither disposition touches the db-adapter, pg/schema, or the named default-off WAL test skip; the 40 historical qualifying replays are reported separately from new results and controls. All under the Phase 154 proof protocol.
</domain>

<canonical_refs>
- .planning/milestones/v3.23-phases/154-evidence-intake-proof-protocol/evidence/PROTOCOL.md — canonical proof protocol; every disposition MUST cite this (P6 budgets, D-15 negative-result path, immediate @jmaillot checkpoints)
- .planning/milestones/v3.22-phases/150-d-89-diagnosis-on-the-unchanged-storage-baseline/deferred-items.md — D-89 canonical record: hypothesis table (post-audit amendment), induced-smoke proof of the repaired seam, pollDb-unification decision standing, owner environment-class adjudication precedent
- .planning/milestones/v3.22-phases/150-d-89-diagnosis-on-the-unchanged-storage-baseline/D89-EVIDENCE.md — frozen D-89 evidence (1 natural watch + 10 isolated + 3 concurrency-2 rounds, all green, SHA fd73aee2)
- .planning/milestones/v3.22-phases/151-wal-visibility-reproduction-or-refutation/deferred-items.md — WAL watch resolution record: STO-01 closed at app level, standing harness + watch condition (D-04), 40 qualifying replay provenance
- .planning/milestones/v3.22-phases/151-wal-visibility-reproduction-or-refutation/151-WAL-TRACE-FINDING.md + wal-trace-runs.jsonl / wal-trace-runs-concurrency2.jsonl — historical 151 evidence; reported separately from new 158 runs
- .planning/milestones/v3.21-phases/147-ci-stabilization-green-baseline-close-out/147-BACKUP-EVIDENCE.md:99-103 — the named 147 observation (fresh reader PASSIVE log:0 vs writer FULL log:4) — the reproduction signature target
- .planning/phases/157-upload-413-chase-isolation-verdict/157-CONTEXT.md — most recent chase decisions (D-01..D-07); budget and route discipline mirrored here
- .planning/phases/155-port-ownership-chase-groups-config-api-eaddrinuse/155-ROUTE.md — route-record pattern for predeclaration/attempt-ledger/owner-decision recording
- test/restore-instance.test.mjs — the repaired seam (`asReaderApi` shim, :449/:472/:523); pollDb 60s call site; red-file surface if a D-89 fix ships
- test/wal-visibility-trace.test.mjs — the standing WAL instrument (default-off, `GSD_WAL_TRACE=1`); read-only in this phase
</canonical_refs>

<decisions>
## Implementation Decisions

### D-89 terminal bundle provenance
- **D-01: Induced capture qualifies as the terminal bundle; natural preferred.** A natural occurrence (CI or local red in either restore family) gets priority routing when it happens; otherwise one induced capture (forced-timeout against the committed 60 s call site, as in the seam-repair smoke) may be routed as the terminal bundle, clearly labeled induced. The adjudication is over mechanism, not occurrence-naturalness. The induced bundle must carry full discriminating legs (writer row + checkpoint counts + journal_mode on both legs, plus `errors[]`), same as the 2026-12-06 smoke proved.
- **D-02: Watch first, then induced — predeclared budget.** A bounded natural-occurrence watch window runs before the induced fallback fires, shaped like 157: 2 cycles, ~15 attempts/cycle, 30 total — calibrated watch runs of the restore-family suites (restore-instance + restore-routes) where a natural D-89 red would appear. A natural red during the window supersedes the induced bundle and routes instead. At budget end without a natural red, the induced capture becomes the terminal bundle.
- **D-03: Attribution discipline.** Every capture in the record is labeled natural or induced; the induced label never upgrades itself to natural. The 150 degraded CI bundle (run 47635835842) stays provenance-only with its verbatim quote — never isolation evidence.

### D-89 owner adjudication contract
- **D-04: 60 s deadline auto-closes.** The bundle is routed via a route-record (155 ROUTE.md pattern) + immediate @jmaillot interactive checkpoint with the bundle summary. If the 60 s deadline passes with no response, the disposition auto-closes as environment-class (NOT fixed) with a documented reopening trigger — per the Phase 150 owner "Accept & close out" precedent. The auto-close is recorded as owner-deadline-applied, never as an owner affirmation.
- **D-05: Both decision wordings predeclared.** Before routing, the route record predeclares both outcomes: 'fixed' requires a named mechanism + red-before/green-after + ×20 proof on the poll seam; otherwise environment-class NOT-fixed with reopening trigger ("the next discriminating bundle from either restore family reopens the record"). Bundle legs quoted verbatim in the disposition record.

### WAL replay scope & budget
- **D-06: Mirror 151 — 20 sequential + 20 concurrency-2.** The scoped replay runs the standing `GSD_WAL_TRACE=1` harness: 20 sequential runs plus 20 under the exact 147 load shape (`--test-concurrency=2` paired with group-mappings-api). New results reported separately from the 40 historical qualifying replays, which are carried as provenance in the shared historical file.
- **D-07: Reproduction bar = full 147 signature.** Reproduction means: writer-API-confirmed committed row + a fresh cross-process reader NOT seeing it + held-snapshot and rollback controls behaving as expected. Checkpoint rows captured post-hoc only, never applied as a remedy. This matches the standing watch condition word-for-word; no looser "any reader miss" bar (NORMAL WAL snapshot staleness is already explained by 151 and is not a defect).
- **D-08: Local only.** All 40 new runs execute locally (matching the entire 151 evidence base). The standing watch condition continues to cover future CI recurrence separately; no CI quota spend in this phase.

### Tooling & evidence layout
- **D-09: New 158 driver.** A fresh `diagnostics/driver.mjs` in the 158 phase dir following the 155/157 architecture (append-only JSONL ledgers, intent-before-invocation, raw-outcome-before-interpretation, sealed audit verbs) with phase-specific verbs (e.g. `d89-watch`, `d89-induce`, `wal-replay`). Frozen prior drivers (155/156/157) never edited; the standing `test/wal-visibility-trace.test.mjs` harness is invoked, never modified; both records' audit trails stay separate inside the one driver.
- **D-10: Shared historical file + per-record routes.** One `158-HISTORICAL.md` (155/156 pattern) carries the 40 historical 151 replays and the D-89 provenance (150 captures, 153 §6d quote) as provenance-only sections; all new results live in the 158 driver's JSONL ledgers under the 158 phase dir. Per-record route files: `158-ROUTE-D89.md`, `158-ROUTE-WAL.md`.

### Fix-route shape (if either record routes to a fix)
- **D-11: Minimal per-record fix scope.** A D-89 fix lands only in the pollDb copy in test/restore-instance.test.mjs (the only copy the shim repaired) or its immediate call site; the restore-routes pollDb copy is NOT touched (its probe contract intentionally diverges, per the 150 close note). A WAL fix, if any, is runtime-side only — never the db-adapter (STO-02 closed). pollDb helper unification stays rejected (decided twice; stands).
- **D-12: Scoped per-record requalification.** D-89 fix → restore-instance (red file), restore-routes (sibling pollDb contract), plus a boot-heavy sample. WAL fix → wal-visibility-trace (standing harness), backup-scheduler, backup-instance families. Red-before/green-after + ×20 isolated no-retry proof per protocol. Full ordinary `npm test` gate deferred to Phase 159 (155/156/157 precedent).

### the agent's Discretion
- Driver verb design and ledger schemas; the exact composition of the 157-shaped watch cycles (which suites, ordering) within the 30-attempt budget; induced-capture implementation details; evidence file naming within the phase dir; suite sampling order within D-12's scoped sets.
</decisions>

<canonical_refs_note>See canonical_refs above — PROTOCOL.md and the two deferred-items records are the primary contracts.</canonical_refs_note>

<specifics>
- The D-89 poll contract is locked: `timeoutMs: 60000` ceiling untouched, counts `3/0` and `1/2` held (ROADMAP criterion grep-gated).
- The 60 s deadline on the owner checkpoint is the same value as the poll deadline (locked by REQUIREMENTS D89-01) — enforced in-session via the interactive checkpoint, auto-close on expiry per D-04.
- STO-02 is closed: WAL-02 closure must not re-litigate the no-adapter-change ruling; the named default-off WAL test skip is untouched.
- The 147 signature (reader PASSIVE log:0 vs writer FULL log:4 inside the held-upload window) is the discrimination target; checkpoint divergence alone never proves anything (150 Pitfall 3 guard).
- Owner checkpoints are immediate, never batched to Phase 159 (154–157 standing rule). If both records route owner-review simultaneously, a single joint checkpoint presenting both outcomes is acceptable (156 D-12 precedent) with per-record decisions.
</specifics>

<code_context>
### Reusable Assets
- `test/wal-visibility-trace.test.mjs` — the standing default-off harness; the scoped replay invokes it as-is (`GSD_WAL_TRACE=1 GSD_WAL_TRACE_RUNS=<N>`).
- `test/restore-instance.test.mjs:449` — `asReaderApi(conn)` shim: the repaired probe seam the terminal bundle flows through; field-proven by the induced-timeout smoke.
- Phase 155/157 drivers (`diagnostics/driver.mjs`) — architecture template (JSONL ledgers, audit verbs, capture overlay pattern); code reference, not mutation.

### Established Patterns
- Route-record predeclaration (155-ROUTE.md) — both outcomes predeclared before any run (D-05).
- Immediate owner checkpoint with auto-close deadline — 157 D-04 shape extended with the 60 s auto-close (D-04).
- Fresh per-phase diagnostics directory — 155/156/157 precedent (D-09).
- Shared historical file — 156- one-file-per-phase pattern (D-10).

### Integration Points
- Phase 159 owns the integrated disposition ledger; 158's SUMMARY must record trace-artifact locations, route decisions, and any reopening triggers verbatim for 159's archive.
- The standing WAL watch condition (151 D-04) remains active after this phase regardless of disposition — 158's replay either reproduces (→ fix) or documents the permanent disposition; it never retires the watch.
</code_context>

<deferred>
- None — discussion stayed within phase scope.
</deferred>

---

*Phase: 158-d-89-wal-dispositions*
*Context gathered: 2026-12-06*
