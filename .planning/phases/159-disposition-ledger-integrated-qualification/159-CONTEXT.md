# Phase 159: Disposition Ledger & Integrated Qualification - Context

**Gathered:** 2026-12-07
**Status:** Ready for planning

<domain>
## Phase Boundary

Ingest the sealed disposition records from Phases 155–158 (plus the 154 protocol) into one owner-reviewed disposition ledger, and qualify the unchanged tree on the ordinary gate — integration and qualification only. Every item from v3.21/v3.22 ends this milestone in a reviewed terminal state: the ledger carries cause class, confidence, evidence links, fix SHA, owner, and reopening trigger for all 8 tracked items, with D-89 SC1 carried as an explicit unmet exception (never laundered into a green). Integrated qualification runs the unchanged ordinary gate locally (npm test + lint/format/build per the 153 close-out gate), reconciling totals and skip identities against the 153 baseline (3384 tests / 3351 pass / 0 fail / 33 skipped, exit 0 — comparison history only, never a new denominator). No new chases, no product changes, no re-derivation of sealed evidence — ingest without reconstruction per the 158 P8/P9 handoff.
</domain>

<decisions>
## Implementation Decisions

### Ledger format & scope
- **D-01: One file, phase dir.** A single `159-LEDGER.md` in the phase dir, one full row per tracked item, fields: item, cause class, confidence, evidence links, fix SHA, owner, reopening trigger, disposition type. Mirrors the 155-ROUTE/153-EVIDENCE patterns.
- **D-02: All 8 tracked items as full rows.** FLK-03 (keep-open), FLK-04 (keep-open), FLK-05 (qualified fix at 67670df1), FLK-06 (keep-open), FLK-07, UPL-01 (closed not-reproduced in 30 isolated attempts, D-15 path), D89-01 (environment-class NOT fixed), WAL-02 (permanent bounded non-fix).
- **D-03: Link sealed records.** Each row cites the sealed records already on disk (154 `evidence/*.md`, 155-ROUTE.md, 156/157 qualification ledgers, 158-ROUTE-D89/WAL + hash-linked JSONL) — no re-derivation, no re-quoting; ingest without reconstruction per the 158 P8/P9 handoff.
- **D-04: Skip identities own section.** The ledger has a dedicated section enumerating all 33 skips with test names + reasons, reconciled against the 153 baseline's 32 + the named intentional `GSD_WAL_TRACE` default-off harness skip per D-01.
- **D-05: Planning artifact only.** The ledger lives in `.planning/`, owner-reviewed; no CHANGELOG entry, no wiki page — stabilization-only milestone constraints mean zero product-surface change.
- **D-06: New-flake attestation section.** A dedicated ledger section "new flake signatures observed during v3.23" expected EMPTY; any red seen in 155–158 attempts or the 159 gate that does NOT match a carried signature gets its own row as a new exception (never silently absorbed). SC1's "zero new flakes introduced" attestation lives here.

### D-89 SC1 carry & open items
- **D-07: SC1 = explicit exception row.** D89-01 SC1 (repaired-seam discriminating bundle) is carried as explicitly UNMET: environment-class NOT fixed, confidence low, decision basis owner-deadline-applied (never owner assent — the owner free-text reply is retained as a non-decision). Never laundered into a green; no integrated green attributed to Phase 158's D-89 lane.
- **D-08: Verbatim carry.** The exception row quotes the reopening trigger and decision basis verbatim from 158: "the next discriminating bundle from either restore family reopens the record".
- **D-09: WAL watch stays active.** The standing WAL watch (151 D-04) is recorded in the WAL-02 row as ACTIVE post-milestone with the verbatim trigger — the watch is NOT retired by the milestone close.
- **D-10: FLK-05 = the only full fixed row.** Fix SHA 67670df1, 20/20 fresh no-retry record + matched fail-first/post-fix contrast at the exact candidate SHA — the ledger's SC3 worked example. No other shipped corrections exist (both 158 lanes closed with `candidateSha=null`); SC3 is vacuously satisfied elsewhere, recorded per row.
- **D-11: Keep-open routing.** Ledger rows carry the verbatim triggers; open items are also recorded in each prior phase's deferred-items.md convention only if not already there — no new routing files; next-milestone candidate selection stays the owner's call at milestone close.

### Qualification run shape
- **D-12: Local primary.** The ordinary `npm test` runs locally at current head, reconciled against the 153 baseline; CI green is tracked separately as provenance if it happens, never as the qualifying bar (153 local qualifying run precedent).
- **D-13: Transient red = record + rerun honestly.** A red on a known-flake signature is evidence, never masked: record it, no retry-as-pass. If it matches a documented keep-open signature (FLK-03/04/06, D-89 family), the ledger notes it as a live recurrence feeding the standing triggers. Qualification cannot claim exit-0 without a clean full run.
- **D-14: Bounded budget, predeclared.** Attempt budget stated in the ledger before the first run (2 cycles / ~5 full-gate attempts shape); stop at the earlier of a clean exit-0 run or budget exhaustion with every red recorded — P6 budget/stop-rule discipline.
- **D-15: Engine parity = SQLite local + cite pg.** Run the sqlite-engine suite locally; Postgres parity is cited from the 153-era evidence since zero product bytes were touched in 155–158 (verify via the 158 handoff hashes).
- **D-16: Gate commands mirror 153.** Exactly what the 153 close-out gate ran: npm test (ordinary), npm run lint, npm run format check, npm run build — same commands, no additions. Exact commands + exit codes recorded.
- **D-17: Light SHA check.** Before the gate: record HEAD SHA + git status clean check; after: re-verify clean. No full anchor attestation — the 158 handoff already sealed exact hashes.

### Owner review & archive
- **D-18: Single joint checkpoint.** One joint owner checkpoint at ledger close presents the full 8-row ledger + new-flake attestation + qualification verdict (gate output, skip reconciliation) together — one decision surface: owner confirms milestone close or flags items. 156 D-12 joint-checkpoint precedent; per-row checkpoints rejected as re-batching.
- **D-19: No auto-close deadline.** The joint checkpoint carries no deadline — this is a milestone close-out decision, not a per-record adjudication; wait for the owner's actual response.
- **D-20: P9 preflight as scoped.** The P9 non-overwriting archive preflight verifies archive paths don't overwrite existing evidence (154–158 evidence dirs are immutable), runs before any archive write, and records its result in the ledger. No full evidence re-archive (hash-linked records stay where they are).

### Plan shape & close mechanics
- **D-21: Two plans.** 159-01 builds the ledger from sealed records (pure ingest, no runs — verifiable before any gate time is spent); 159-02 runs the qualification gate, joint owner checkpoint, and archive preflight.
- **D-22: Close mechanics pinned.** After 159 completes: standard GSD close-out — `/gsd-audit-milestone` on v3.23, then release tagging per repo AGENTS.md (minor bump → `v3.24`, docker-publish confirmation via `gh run list`).

### the agent's Discretion
- Exact ledger table column order and section ordering within D-01's field set; the predeclared attempt-budget exact numbers within D-14's shape; evidence file naming within the phase dir; suite/command sequencing inside the gate; checkpoint presentation formatting.
</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Proof protocol & milestone contracts
- `.planning/milestones/v3.23-phases/154-evidence-intake-proof-protocol/evidence/PROTOCOL.md` — canonical proof protocol; P6 budgets, P7 cause-class declaration, P8 obligation, P9 archive-collision handoff, D-15 negative-result path
- `.planning/ROADMAP.md` §Phase 159 — QLG-01/QLG-02 requirements and the three success criteria being verified

### Sealed disposition records (the ledger's sources)
- `.planning/milestones/v3.23-phases/154-evidence-intake-proof-protocol/evidence/FLK-03.md`, `FLK-04.md`, `FLK-05.md`, `FLK-06.md`, `UPL-01.md` — frozen intake records for five of the eight tracked items
- `.planning/phases/155-port-ownership-chase-groups-config-api-eaddrinuse/155-ROUTE.md` — FLK-03 keep-open route record (owner-signed 2026-12-06, reopening trigger standing)
- `.planning/phases/156-restore-lock-outbox-chase-two-independent-proofs/` — FLK-05 qualified at 67670df1 (qualification ledgers + evidence), FLK-04 keep-open
- `.planning/phases/157-upload-413-chase-isolation-verdict/157-CONTEXT.md` + 157 qualification evidence — FLK-06 keep-open per DEC-157-02-FLK-06; UPL-01 closed (not reproduced in 30 isolated attempts)
- `.planning/phases/158-d-89-wal-dispositions/158-ROUTE-D89.md` + `158-ROUTE-WAL.md` — verbatim triggers and decision bases for D89-01 and WAL-02
- `.planning/phases/158-d-89-wal-dispositions/158-04-SUMMARY.md` §"Phase 159 exact-SHA handoff" — the P8/P9 ingest-without-reconstruction contract: candidateSha=null both lanes, hash-linked raw evidence paths, SC1-unmet carry, watch-not-retired, "no local composition"
- `.planning/phases/158-d-89-wal-dispositions/158-HISTORICAL.md` — historical replay provenance (reported separately, never blended)

### Baseline & gate reference
- `.planning/phases/153-close-out-gate-release-publication/153-EVIDENCE.md` — the ordinary gate reference (3384/3351/0/33 exit 0 @ feefd23b) and gate-command shape mirrored by D-16; comparison history only, never a new denominator
- `.planning/PROJECT.md` §Current State — 33-skip identity (32 + the named GSD_WAL_TRACE harness skip per D-01)

### Discussion-shape precedents
- `.planning/phases/158-d-89-wal-dispositions/158-CONTEXT.md` — most recent phase context; budget/route/checkpoint discipline mirrored
- `.planning/phases/156-restore-lock-outbox-chase-two-independent-proofs/156-CONTEXT.md` D-12 — the joint-checkpoint precedent D-18 reuses
</canonical_refs>

<code_context>
### Reusable Assets
- Sealed route records (`155-ROUTE.md`, `158-ROUTE-*.md`) — the row-format and verbatim-quote templates for ledger rows.
- Phase 156/157 qualification ledgers (`evidence/*-qualification.jsonl`) — FLK-05 proof values and negative-path closure records the ledger links.
- `158-04-SUMMARY.md` handoff section — the exact ingest contract: field values, SHA-256 hashes, reopening triggers verbatim.

### Established Patterns
- Owner-review joint checkpoint (156 D-12) — one checkpoint, per-record decisions, immediate not batched (D-18 adapts it to a single milestone-close decision).
- Ledger-as-evidence-table (153-EVIDENCE.md) — the single-file close-out view D-01 follows.
- Predeclared budgets in the ROUTE/ledger record before first run (154 P6, 157 D-02) — D-14 applies the same discipline to the qualification gate.

### Integration Points
- Phase 159 consumes the 158 exact-SHA handoff directly; no 158 artifacts are re-derived or re-measured.
- The ledger feeds `/gsd-audit-milestone` (v3.23) and the v3.24 release tag; keep-open rows feed the owner's next-milestone candidate selection.
- The standing WAL watch condition (151 D-04) remains active after this milestone — the ledger records it, never retires it.
</code_context>

<specifics>
- The 153 baseline (3384/3351/0/33, exit 0) is comparison history for reconciliation only — never a new denominator; qualification measures the current tree as it is.
- The 158 handoff states: "exact-SHA Phase 159 handoff contains NO candidates to compose" — SC3 has exactly one worked example (FLK-05) and is otherwise vacuous.
- SC1's unmet-criterion carry must survive the ledger close untouched; phase acceptance on D89-01 SC1 stays blocked unless a future discriminating bundle or explicit owner criteria change meets it.
- CI green during qualification is provenance, never the bar (D-12) — the local qualifying run is what SC2 cites.
</specifics>

<deferred>
None — discussion stayed within phase scope.
</deferred>

---

*Phase: 159-disposition-ledger-integrated-qualification*
*Context gathered: 2026-12-07*
