# Phase 161: WAL-02 Commit & Fresh-Reader Contract - Context

**Gathered:** 2026-12-07
**Status:** Ready for planning

<domain>
## Phase Boundary

Phase 161 fixes the db-adapter WAL-visibility quirk at the adapter seam (ENV-02): a post-commit write is always visible to a new independent reader on the same database, on both engines, retiring the WAL-02 standing watch by fix. Delivery: (1) a qualifying old miss (independent same-DB read sees stale data after commit) captured as matched fail-first evidence via a predeclared parameter-space hunt BEFORE any correction; (2) a diagnosis-gated adapter-seam fix, with fresh independent post-commit reads proven on SQLite AND PostgreSQL — transaction-local read-your-writes, fresh visibility, held snapshots and rollback each verified separately per engine; (3) no checkpoint-as-barrier (checkpointing only at a physical file publication boundary if evidence demands it, any zero-DDL relaxation flagged at plan-phase and owner-approved); (4) WAL-SEQ and WAL-PAIR proof slots at 20/20 first-attempt with no retries, and the standing-watch retirement recorded for the Phase 167 ledger. Product bytes confined to the sealed allowlist: `db-adapter.mjs` seam + `test/wal-visibility-trace.test.mjs`.

</domain>

<decisions>
## Implementation Decisions

### Fix mechanism at the seam
- **D-01:** Diagnose-then-fix posture — the researcher first measures why a committed row is invisible (fsync/sync timing, reader cache, WAL flush ordering), then the adapter change targets the measured cause. Honors root-cause-not-mask.
- **D-02:** Pragma change allowed if diagnosis identifies the pragma set as the cause — flagged at plan-phase per roadmap (honest fix, not masking).
- **D-03:** The four connect-time pragmas (`journal_mode = wal`, `foreign_keys = on`, `busy_timeout = 5000`, `synchronous = normal`, db-adapter.mjs connectDb) frozen at current values; any change is a logged append-only contract amendment (160 D-11 pattern), never a silent edit. — **Reversibility:** one-way — the freeze predeclares the operating conditions the fail-first evidence and proof slots run under; changing values mid-phase would invalidate the matched-evidence property the whole lane audits against.
- **D-04:** Written diagnosis note gates the fix — measured cause, evidence rows, why the change targets it — committed as phase evidence before the fix merges; the fix is credited only against that note.
- **D-05:** Same-machine discipline — diagnosis/proof runs execute where the miss occurred (local machine first, CI runner if needed), matching the standing-watch wording ("same machine/CI runner before any adapter change").
- **D-06:** Harness extension allowed for deeper instrumentation (WAL file state, fsync timings, connection identity traces) — env-gated, skipped-by-default discipline preserved; product bytes stay limited to the allowlisted seam.
- **D-07:** Harness Step A–E controls immutable — writer-evidence-first ordering, rollback negative control, held-reader reported separately, checkpoint post-hoc only — preserved verbatim through the fix; they guard against masking.

### Fail-first evidence strategy
- **D-08:** Parameter-space hunt using the harness's existing tunables (`GSD_WAL_TRACE_HOLD_MS` held-window factor, `--test-concurrency=2` H-D full-suite shape, `GSD_WAL_TRACE_HELD_MODE` conn/tx) — reproduction is evidence to be captured, not a prerequisite to be skipped. With zero reproductions in 120 attempts, the hunt varies conditions instead of repeating them.
- **D-09:** Predeclared hunt budget — runs budget, machines, tunable ranges written into the 161 contract addendum before the hunt starts (160 D-12 predeclaration pattern); no ad-hoc budget extension.
- **D-10:** Hunt runs on both machines — local and CI runner (both CONFIRMED for WAL-02 per 160 Amendment 1) — maximizing condition diversity for a reproduction-sensitive quirk.
- **D-11:** Qualification by the sealed bar verbatim — a hit qualifies as the SC1 miss only with `freshReader.count === 0` after writer-API-confirmed commit, held-snapshot + rollback controls green, identity-complete fields; any stop-bar hit invalidates the run, never counted.

### PostgreSQL side of the contract
- **D-12:** One harness, two backends — extend the existing trace harness with a pg backend mode (same Step A–E discipline, engine-parameterized) so proof slots run identically on both engines.
- **D-13:** Full 4-facet parity on pg — transaction-local read-your-writes, fresh visibility, held snapshots, rollback — each verified separately per engine, exactly as SC2 reads.
- **D-14:** Real non-matrix PostgreSQL (160 D-14 bar: engine/version recorded) for pg proof slots; if still unreachable, escalate per D-15/D-16 rather than substitute matrix PG. — **Reversibility:** reversible — a later-acquired real PG can run the same slots without redoing SQLite work.
- **D-15:** Same 20/20 no-retry bar on pg as on SQLite; slot split across engines at planner discretion.

### Proof slot & watch retirement
- **D-16:** WAL-SEQ and WAL-PAIR as separate named slots, 158 harness output naming — 20/20 first-attempt, zero retries — so the Phase 167 ledger closure is mechanical.
- **D-17:** Watch retirement recorded in 161 phase artifacts (route/ledger note) with exact-SHA proof and the watch trigger quoted verbatim; Phase 167's ledger closure marks WAL-02 `fixed` and retires the watch by consuming that record — append-only, nothing rewritten.
- **D-18:** Cohort discipline preserved — fresh qualifying normals from the fix proof reported separately from the historical 40+4 and Phase 158's 40 (158-ROUTE-WAL:74).
- **D-19:** Phase 154 protocol adopted wholesale by reference (as Phase 160 did) — no new protocol doc.

### Contract amendment mechanics
- **D-20:** One `161-CONTRACT-ADDENDUM.md` (160 Amendment 1 pattern) captures 161's new decisions (pg backends, hunt budget, sealed-bar confirmation) as append-only rows with content hashes; sealed lane text in `160-CONTRACTS.md` untouched.
- **D-21:** The addendum is sealed at write time like 160 (content sha256 recorded in the evidence manifest); later changes are logged amendments.
- **D-22:** Joint owner sign-off receipt at phase end covering the addendum + evidence (160 D-19 freeze sign-off pattern).

### Evidence storage & pg artifacts
- **D-23:** `evidence/` subfolder under the 161 phase dir, per-item hash-linked dirs (158/160 pattern), with pg run artifacts in engine-tagged sibling dirs (`pg/` vs `sqlite/`) so cohorts and engines never mix.
- **D-24:** One evidence manifest (161-EVIDENCE-style) with engine, machine, cohort and sha256 per row — hunt hits, diagnosis rows and proof slots are all append-only rows in the same file.
- **D-25:** Identity-complete strict bar (160 D-08) — a run without full identity fields (engine, version, machine, coordinates, digests) is invalid, not accepted; no honest-gap captures.

### Gate & attestation scope
- **D-26:** Full ordinary gate on the phase candidate — 3384/3351/0/33 baseline held, exit 0, exact skip-multiset check, lint/format/build green, D-06 attestation EMPTY — same bar as every fix lane in this milestone.
- **D-27:** Exact-SHA product-byte attestation AND the sealed allowlist both enforced (db-adapter.mjs seam + trace harness only).
- **D-28:** pg proof runs count toward phase qualification (per-engine 20/20), distinct from the SQLite-backed ordinary suite gate.

### PG unavailability path
- **D-29:** Stop-and-escalate per 160 D-15/D-16 — if real PG remains unreachable when pg slots are due: record the escalation, close the phase honestly with the pg facet of SC2 marked UNMET (not hidden); owner decides acquisition. SQLite side may complete.
- **D-30:** Early plan-phase availability check — PG availability re-checked and escalated at plan-phase, not discovered mid-execution (matches 160 D-15 precondition gating).
- **D-31:** SQLite-side split permitted — the SQLite fix and proof proceed to completion (the WAL defect's home); pg parity rows stay honestly open and are consumed by the Phase 167 ledger with the escalation recorded.

### the agent's Discretion
- Exact tunable ranges and run counts inside the predeclared hunt budget (D-09) — values chosen from diagnosis knowledge, as long as predeclared before the hunt.
- Internal layout of the pg backend mode inside the trace harness, as long as Step A–E discipline and engine-parameterization are preserved (D-12/D-13).
- WAL-SEQ/WAL-PAIR slot-to-engine distribution (D-15) and evidence dir naming details under the engine-tagged pattern (D-23).

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Sealed lane contract & protocol
- `.planning/phases/160-evidence-intake-baseline-freeze/160-CONTRACTS.md` — the sealed WAL-02 lane contract (fail-first bar, controls/stop bars, path allowlist, 20/20 budget, CONFIRMED availability row); Phase 161 executes under it.
- `.planning/milestones/v3.23-phases/154-evidence-intake-proof-protocol/evidence/PROTOCOL.md` — the adopted evidence protocol (P1–P9, D-01–D-08); Phase 161 runs under it by reference (D-19).
- `.planning/phases/160-evidence-intake-baseline-freeze/160-CONTEXT.md` — prior phase decisions (D-01–D-19), evidence/ manifest pattern, owner-receipt pattern.

### WAL-02 terminal records & evidence
- `.planning/milestones/v3.23-phases/158-d-89-wal-dispositions/158-ROUTE-WAL.md` — WAL-02 terminal record, standing-watch wording, cohort discipline (:74), stop bars, B-section trace capture fields.
- `.planning/milestones/v3.23-phases/158-d-89-wal-dispositions/evidence/` — hash-linked raw WAL evidence (qualification jsonl, attempts jsonl, receipts, slot dirs) at original refs.
- `.planning/milestones/v3.23-phases/159-disposition-ledger-integrated-qualification/159-LEDGER.md` — the disposition ledger whose WAL-02 row and evidence links Phase 161 retires by fix.

### Milestone-level direction
- `.planning/ROADMAP.md` §Phase 161 — goal, depends-on, success criteria SC1–SC4.
- `.planning/REQUIREMENTS.md` §ENV-02 — the requirement this phase satisfies, including the zero-DDL relaxation flag rule.
- `.planning/PROJECT.md` — v3.24 milestone constraints (zero retry masking, root-cause-not-mask absolute).
- `.planning/STATE.md` — suite baseline frozen reference (3384/3351/0/33, candidate `7a6eb2a4…`).

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- `test/wal-visibility-trace.test.mjs` (494 lines) — the permanent env-gated diagnostic harness with Step A–E discipline, driver with JSONL per-run persistence, tunables (`GSD_WAL_TRACE_RUNS/OUT/HOLD_MS/HELD_MODE`), H-D concurrency invocation — the base to extend with a pg backend mode (D-12).
- `db-adapter.mjs` (1054 lines) — the seam: connectDb sets the four pragmas (~1017–1021); `sqliteOnly` capability gate (:957) no-ops checkpoint/pragma ops on pg — the natural inspection point for both the diagnosis and any fix.
- Phase 158 evidence pattern (per-item hash-linked dirs, jsonl rows, sha256-recorded stdout) — reusable for 161 evidence storage (D-23).

### Established Patterns
- Append-only evidence discipline: records never rewritten; amendments are logged rows; mismatch = block, not repair (160 D-02/D-11, reused via D-03/D-20/D-21).
- Anchor + candidate pin (156 pattern): HEAD captures with `7a6eb2a4…` as frozen comparison coordinate.
- Owner receipt pattern (159-02 / 160 D-19): the addendum seal counts on an explicit joint owner sign-off (D-22).
- Identity-complete trace bar (P7 discipline, tightened by 160 D-08): unknown fields stay unknown rather than invented; 161 keeps the strict bar (D-25).

### Integration Points
- `160-CONTRACTS.md` WAL-02 lane (availability CONFIRMED per Amendment 1) gates phase start; the `161-CONTRACT-ADDENDUM.md` extends it without unsealing.
- The trace harness's PG mode connects through the adapter's pg branch (`connectDb` postgres:// path, Pool max 10) — engine-parity proof runs against the same seam being fixed.
- Phase 167 ledger consumes 161's retirement record and pg-parity disposition rows (D-17/D-31).

</code_context>

<specifics>
## Specific Ideas

- The diagnosis note must gate the fix (D-04): the user explicitly chose the strictest binding — the fix is credited only against a written measured-cause record, echoing the root-cause-not-mask absolute.
- Controls are immutable (D-07): the harness's Step A–E discipline is the anti-masking guard and passes through the fix untouched.
- The pg side must not be a lesser proof (D-13/D-15): full 4-facet parity at the same 20/20 bar — the contract is dual-engine by definition.
- Honest partial over hidden gap (D-29): if real PG stays unreachable, the phase closes with the pg facet of SC2 marked UNMET and an escalation — never substituted silently.

</specifics>

<deferred>
## Deferred Ideas

None — discussion stayed within phase scope.

</deferred>

---

*Phase: 161-WAL-02 Commit & Fresh-Reader Contract*
*Context gathered: 2026-12-07*
