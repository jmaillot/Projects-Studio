# 161-DIAGNOSIS.md — Phase 161 WAL-02 diagnosis note (D-04 gating document)

```
Status: diagnosis note under owner Branch A authorization. This note gates any
adapter fix (D-04): Plan 03 is credited only against what is written here.
Sealed bar: never met in the Phase 161 hunt. The measured evidence is stated
verbatim below — nothing is fabricated, relabeled, or credited.
Authorization anchor: manifest row kind=diagnosis (161-EVIDENCE-MANIFEST.jsonl),
recorded 2026-12-07, citing the owner's explicit Branch A decision
("diagnosis accepted — proceed to fix") made AGAINST the executor's Branch B
recommendation and WITH full knowledge of the 12/12 green-negative record.
Protocol: .planning/milestones/v3.23-phases/154-evidence-intake-proof-protocol/evidence/PROTOCOL.md
(adopted by reference, D-19; P7 cause-class fields at PROTOCOL.md:42-57).
```

## 1. Current measured state — stated plainly

The sealed parameter-space hunt (Plan 02, Tasks 1–2) produced **12/12 green
negatives with intact controls and NO qualifying miss**:

- Attempts 1–12 (contiguous, local machine, SQLite engine): every launch
  classified `green-negative-normal`, first-attempt, exit 0, within the
  600 s watchdog, fresh `RUNS=1` with fresh initially-nonexistent
  `GSD_WAL_TRACE_OUT` paths.
- On every attempt the fresh cross-process reader **saw** the
  writer-API-confirmed committed row (`freshReader.count === 1` against
  `writerApiConfirmedCount === 1`) — the sealed bar
  `freshReader.count === 0` was never met.
- Controls green on all 12: rollback control clean (`markerCount === 0`);
  held-reader expectations exactly met (tx cohort: baseline 0 → heldReRead
  0 → afterTxEnd 1; conn comparison cohort: baseline 0 → heldReRead 1 →
  afterTxEnd 1).
- Zero stop-bar hits, zero invalid runs, zero operand inconsistencies
  (green TAP transport audited against operands per T-161-04). No retry,
  no replacement, no extension: 12 of ≤30 attempts spent, cause-isolation
  reserve 0/6 consumed.
- CI cycle not executed: owner-resolved LOCAL-ONLY campaign (manifest
  decision row `ci-launch`, 2026-12-07; deviation row recorded per Plan 02
  Task 2 — D-10 waived-to-unavailable, never silently skipped).
- The executor's own classification of this outcome was **Branch B —
  honest stop-and-escalate** (RESEARCH stop rule: green negatives do not
  grant an adapter fix). The owner explicitly overrode that recommendation.

## 2. Hypothesis partition — all four predeclared hypotheses currently UNSUPPORTED

The RESEARCH predeclared four hypotheses (161-RESEARCH.md:147). Against the
measured evidence, **each is currently UNSUPPORTED by qualifying evidence** —
none can be elevated to a cause class, because a cause requires a qualifying
miss and none was captured:

| # | Hypothesis | Status | Why unsupported |
|---|---|---|---|
| H1 | Writer success reported before actual commit / misplaced scope (shared-handle transaction joining, misattributed success) | **UNSUPPORTED** | Writer-API confirmation (Step A) and fresh-reader visibility (Step C) agreed on all 12 attempts; no divergence window observed |
| H2 | Same-path wrong bytes or role (wrong inode/path/replica read) | **UNSUPPORTED** | `dev:ino` of db/wal/shm captured per attempt; same-path reads throughout; `journal_mode=wal` confirmed by every fresh reader |
| H3 | Same file, completed commit, anomalous WAL-index or IO ordering | **UNSUPPORTED** | Post-hoc FULL checkpoints clean (`busy=0`); fresh readers always saw committed frames without any checkpoint; no anomalous ordering observable on green runs |
| H4 | Held-snapshot expected behavior misread as a miss | **UNSUPPORTED (vacuously)** | Held-snapshot fields were never admitted to the verdict (Pitfall 3); the verdict operand (`freshReader.count`) never missed |

This is the honest state: the historical WAL-02 observation (Phase 147,
5/5 with held upload) remains unreproduced by the sealed Phase 161 matrix on
the frozen baseline `7a6eb2a4…` bytes, and **no mechanism is measured**.

## 3. What a qualifying miss would need to show (sealed bar, verbatim)

From 161-CONTRACT-ADDENDUM.md §(c), copied verbatim from 160-CONTRACTS.md
WAL-02 lane (D-11):

> a hit qualifies as the SC1 miss only with `freshReader.count === 0` after
> writer-API-confirmed commit, held-snapshot + rollback controls green,
> identity-complete fields; **any stop-bar hit invalidates the run, never
> counted.**

Stop bars (verbatim set): writer-unconfirmed, dirty markers, control
failures, misordered/missing evidence, TAP-green-with-count-mismatch →
invalid, never counted as qualifying normal.

## 4. Causal discriminator — specified in advance, tied to retained raw operands

If a qualifying miss is ever captured (standing watch remains ACTIVE; any
full local recurrence is actionable per the v3.23 close), the discriminator
that separates the hypotheses is:

1. **H1 vs H2/H3:** at the moment of the miss, read writer-side state
   read-only — the adapter's own tx/commit completion marker for the
   writing connection vs the fresh reader's `data_version` and WAL
   `mtimeMs`. H1 shows a commit-ack/commit-reality gap (writer returned
   before `commit` landed); H2 shows a mismatched `dev:ino` between writer
   and reader paths; H3 shows matching paths, matched commit frontier, and
   an anomalous WAL-index state (e.g. fresh reader's `data_version`
   unchanged across a committed frame).
2. **H1 vs H3 via Step B:** the rollback control's `begin immediate`
   succeeding argues against the writer merely holding the write lock past
   the fresh probe (158-ROUTE-WAL §B discipline) — a H1 "writer still open"
   cause would typically make Step B itself behave abnormally.
3. **H4 exclusion:** held-reader fields never enter the verdict; a miss
   claim with only held-staleness operands is invalid by the sealed bar.
4. All discriminator operands come from the retained raw JSONL/stdout
   artifacts under hash-linked per-item dirs — never reconstructed.

D-06 overlay note: the frozen harness does not retain child PIDs. If a miss
is captured and the discriminator needs PID-level identity, the overlay must
be added env-gated, skipped-by-default, allowlist-confined, separately
hashed, disclosed as a deliberate difference from anchor, with matched
same-instrument comparisons — never modifying baseline bytes.

## 5. Evidence rows and digests (the 12 green attempts)

| Attempt | Cell | run.jsonl sha256 |
|---|---|---|
| 1 | tx hold0 SEQ | `5f31f99460f267885a1d38c1c2457624a305ed4e7cf03b8ba48808788224c6cd` |
| 2 | tx hold0 SEQ | `6c1b07ac2e75a9adcaa3e2d5be43544d65a15ba15ee06ec30a365372584d0ea3` |
| 3 | tx hold0 PAIR | `7c4a923257fda21e017593858fbd294e6f1b40fcae3ff3c380a9e3f7191f2263` |
| 4 | tx hold0 PAIR | `8a20da668c3d6fb85647eda1d09da34ba7a8bc979f0703f9212215f5fc797b37` |
| 5 | tx hold25 SEQ | `48764e406a0c8a7a338de2c47a70057b939aef7a998be72c49470717146bfea2` |
| 6 | tx hold25 SEQ | `da3daf7f7d5ad1ad236fec0d5618d1eac2043c5fe8ad8e457b24b65c9604e93e` |
| 7 | tx hold25 PAIR | `cdc1bfae2a902b711f462752ab4678bf2e771c1955357dc3ab2978098494cd37` |
| 8 | tx hold25 PAIR | `239d64d7cd7f46d16cfbebeb612af4693805c80688b034c5901493f060f51940` |
| 9 | conn hold0 SEQ | `edbe5b7fcf240bc76dffabac2ac2abcb0b19ee150d1647bfb1460724a5c38a8c` |
| 10 | conn hold0 PAIR | `d967e2cb37eeafc8dc47a634c8d2855827de3771b73e14124aa058987cf64e79` |
| 11 | conn hold25 SEQ | `50f336e284859865410a1297926884753c37b95fc1f65d067e5c3885231d4d90` |
| 12 | conn hold25 PAIR | `ed4870484f22f4f458847942f4076f3bfa23b0d816df7be5bb3450d274cae14e` |

All rows identity-complete per D-25 in `161-EVIDENCE-MANIFEST.jsonl`
(attempt 1 = tracer row, commits `32cc0701`/`b481a067`). Artifacts
hash-linked under `evidence/sqlite/attempt-01..12/` (D-23).

## 6. P7 cause class and confidence

**Cause class: undetermined — no qualifying miss.** Confidence: HIGH that no
qualifying miss exists in the sealed Phase 161 parameter space on this
machine (12/12 controlled green negatives, operands fully consistent);
confidence in ANY causal mechanism: **none available — no mechanism is
measured.** This is not a runtime/filesystem cause attribution; per the
RESEARCH stop rule such attributions from green negatives would be
unsupported and do not grant a fix.

## 7. Smallest allowlisted correction candidate — diagnosis-driven, evidence-bounded

Because no mechanism is measured, the owner-authorized fix path (Plan 03)
may pursue only what the EXISTING evidence — the adapter source inspection
(db-adapter.mjs:625-720, 957-1024, read-only) plus the historical Phase 147
record — actually supports. The evidence-bounded candidate, stated as a
candidate (never a predetermined patch):

**Correctness hardening of the SQLite tx commit boundary** (`sqliteTx`,
db-adapter.mjs:646-663): `sqlite.exec('commit')`'s return is not checked;
`node:sqlite` `exec` throws on failure, so the current shape is not known to
be wrong — but the Phase 147 record (a commit visible via the writer API yet
invisible cross-process until checkpoint) is exactly the signature that an
unchecked/ambiguous commit boundary would produce, and H1 is the only
hypothesis the historical evidence ever pointed at (shared module-global
handle, promise-serialized tx). The smallest allowlisted correction is:
make the SQLite tx path's commit success explicit and observable at the
adapter seam (commit completion verified before `sqliteTx` resolves, with a
fail-closed error path on ambiguous completion), without changing pragmas
(D-03 freeze), without adding checkpoints, waits, retries or replay credits
(all forbidden by the sealed contract), and without touching `pgTx` or the
facade signatures.

**Hard constraints on Plan 03 (restated from the sealed contract):** any fix
credited against this note must (a) carry matched fail-first evidence — the
current hunt provides none, so the fix's qualification rests on the standing
watch / future recurrence trigger, honestly labeled, never on the 12 green
negatives; (b) pass 20/20 first-attempt proof slots without retry masking;
(c) pass the ordinary gate (3384/3351/0/33, exit 0, exact skip multiset) at
the integrated candidate; (d) never claim WAL-02 "fixed" or "retired" —
until a qualifying miss is captured and a mechanism measured, the honest
disposition is owner-authorized hardening of the commit boundary with the
standing watch ACTIVE and the D-04 causal gap explicitly open.

## 8. Authorization anchor

- Owner decision (@jmaillot, 2026-12-07): **Branch A — "diagnosis accepted —
  proceed to fix"**, selected explicitly against the executor's Branch B
  recommendation, with full knowledge of the 12/12 green-negative record and
  of the D-01 stop rule it triggers.
- Manifest outcome row: `kind=diagnosis` in
  `evidence/161-EVIDENCE-MANIFEST.jsonl` (append-only; cites this decision).
- This note predates any adapter change (D-04). Plans 03+ are credited only
  against §7's evidence-bounded candidate.
