# Roadmap: Projects Studio

## Milestones

- ✅ **v3.22 [Wiki UX Gaps & Flake Chase]** — shipped 2026-12-06 (phases 148–153)
- 🚧 **v3.23 [Leftovers Sweep — Transient Chase & Retained Items]** — current milestone

## Phases

- [x] **Phase 154: Evidence Intake & Proof Protocol** - Freeze baseline signatures, open the four evidence records, and lock the red-before/green-after + ×20 proof discipline (completed 2026-12-06)
- [x] **Phase 155: Port Ownership Chase (groups-config-api EADDRINUSE)** - Root-cause and fix the :35055 EADDRINUSE transient with an owned bind/teardown discriminator (completed 2026-12-06 — **closed as blocked**: chase keep-open, FLK-03 not fixed, no mechanism captured in 722 boots; reopening trigger recorded in 155-ROUTE.md)
- [x] **Phase 156: Restore Lock & Outbox Chase (two independent proofs)** - Root-cause and fix the restore-overwrite :882 restore_lock and :1003 outbox-claims transients as two distinct effect boundaries (completed 2026-12-06)
- [x] **Phase 157: Upload 413 Chase & Isolation Verdict** - Root-cause the uploadTooLarge 413 same-SHA divergence and take `isolated-result-unknown` to a definite verdict (completed 2026-12-06)
- [x] **Phase 158: D-89 & WAL Dispositions** - Route the D-89 terminal bundle via the repaired `asReaderApi` seam for owner adjudication and close the Phase 147 WAL watch with a scoped replay (completed 2026-12-07)
- [x] **Phase 159: Disposition Ledger & Integrated Qualification** - Assemble the owner-reviewed ledger and qualify the candidate SHA on the unchanged ordinary gate (completed 2026-12-07)

## Phase Details

### Phase 154: Evidence Intake & Proof Protocol

**Goal**: Every chase in this milestone is comparable and honest from the first attempt — baseline signatures preserved, proof rules fixed, first-attempt reds never lost.
**Depends on**: Nothing (first phase)
**Requirements**: FLK-07
**Success Criteria** (what must be TRUE):
  1. Each of the four routed flake signatures has an opened per-signature evidence record carrying provenance (SHA/ref/event, run/attempt/job, exact test/assertion/stage) linked back to the archived reds
  2. The proof protocol (red-before/green-after matching, ×20 isolated no-retry, first-attempt CI reds preserved, zero assertion weakening) is written down once and referenced by every subsequent chase
  3. Cause classes (`test-bug` / `product-bug` / `environment-class` / `unresolved`) and budget/stop rules are predeclared so a bounded chase without a discriminator can only end as an explicit owner-reviewed exception

**Plans**: 1/1 plans complete
- [x] [154-01-PLAN.md](phases/154-evidence-intake-proof-protocol/154-01-PLAN.md) — Freeze baseline provenance, open the five evidence records, and lock the proof protocol.

### Phase 155: Port Ownership Chase (groups-config-api EADDRINUSE)

**Goal**: The groups-config-api :35055 EADDRINUSE transient is root-caused and fixed — bind ownership is proven, not assumed.
**Depends on**: Phase 154
**Requirements**: FLK-03
**Success Criteria** (what must be TRUE):
  1. A discriminator distinguishes stale-child bind leakage from teardown handoff gap (listener/child identity captured for the historical and replayed failures)
  2. If a handoff gap is proved, the teardown/ownership correction ships with matching red-before/green-after evidence; if leakage is disproved, the bounded chase closes as an explicit owner-reviewed exception with evidence
  3. The shipped correction (or any shared-helper change) passes ×20 isolated attempts with zero retries and requalifies explicit-port and reboot behavior for all helper consumers

**Plans**: 3 plans
- [x] [155-01-PLAN.md](phases/155-port-ownership-chase-groups-config-api-eaddrinuse/155-01-PLAN.md) — Calibrate the ownership tracer and immutable attempt runner.
- [x] [155-02-PLAN.md](phases/155-port-ownership-chase-groups-config-api-eaddrinuse/155-02-PLAN.md) — Run bounded diagnosis and route to correction or immediate owner review.
- [x] [155-03-PLAN.md](phases/155-port-ownership-chase-groups-config-api-eaddrinuse/155-03-PLAN.md) — Qualify the correction or record the eligible signed exception. *(closed as blocked — keep-open route; FLK-03 not fixed, zero proof credit)*

### Phase 156: Restore Lock & Outbox Chase (two independent proofs)

**Goal**: Both restore-overwrite transients (:882 restore_lock, :1003 outbox claims) are root-caused and fixed — two distinct effect boundaries, two independent proofs, one coordinated file lane.
**Depends on**: Phase 154 (and coordinated edits with Phase 155's helper outcome if the shared helper changed)
**Requirements**: FLK-04, FLK-05
**Success Criteria** (what must be TRUE):
  1. For :882, the discriminator distinguishes late lock release from a leaked lock or wrong identity — comparing exact-run `done`, actual lock release, and reader observation
  2. For :1003, the discriminator distinguishes lag from failed enqueue, wrong identity, or competing consumer — following eligible enqueue and committed claims for the exact restore
  3. Each shipped correction carries its own red-before/green-after evidence and ×20 isolated no-retry proof, verified separately and together, with original assertions (null lock, overwrite checks, exactly-two claims, duplicate detection) preserved byte-for-byte

**Plans**: 3/3 plans complete
- [x] 156-01-PLAN.md
- [x] 156-02-PLAN.md
- [x] 156-03-PLAN.md
- [x] [156-01-PLAN.md](phases/156-restore-lock-outbox-chase-two-independent-proofs/156-01-PLAN.md) — Calibrate the lock and outbox discriminators on unchanged fixtures.
- [x] [156-02-PLAN.md](phases/156-restore-lock-outbox-chase-two-independent-proofs/156-02-PLAN.md) — Run bounded diagnosis and route each signature independently.
- [x] [156-03-PLAN.md](phases/156-restore-lock-outbox-chase-two-independent-proofs/156-03-PLAN.md) — Prove authorized corrections separately and qualify the exact composition. *(FLK-05 qualified at 67670df1; FLK-04 keep-open)*

### Phase 157: Upload 413 Chase & Isolation Verdict

**Goal**: The uploadTooLarge 413 same-SHA divergence is root-caused, and the carried `isolated-result-unknown` upload-failure isolation reaches a definite verdict — recorded separately from the root cause.
**Depends on**: Phase 154
**Requirements**: FLK-06, UPL-01
**Success Criteria** (what must be TRUE):
  1. The named case is isolated on unchanged bytes (same real 2 MiB request vs 1 MiB cap, exact 413 error contract, cleanup, same-child health) with the failing stage recorded — fetch/transport, status, error body, partial-file cleanup, or health
  2. UPL-01 verdict is published as `reproduced in isolation` with the isolation mechanism identified, or `not reproduced in N isolated attempts` with conditions and evidence — never `unknown`
  3. Any shipped 413 correction carries matching red-before/green-after evidence and ×20 isolated no-retry proof; the same-SHA main/tag divergence at `55e62896` is used as provenance only, never as proof

**Plans**: 3/3 plans complete
- [x] 157-01-PLAN.md
- [x] 157-02-PLAN.md
- [x] 157-03-PLAN.md
- [x] [157-01-PLAN.md](phases/157-upload-413-chase-isolation-verdict/157-01-PLAN.md) — Retain primary CI evidence and trace the first reserved unchanged-byte attempt end to end.
- [x] [157-02-PLAN.md](phases/157-upload-413-chase-isolation-verdict/157-02-PLAN.md) — Execute the bounded chase and route FLK-06 and UPL-01 independently.
- [x] [157-03-PLAN.md](phases/157-upload-413-chase-isolation-verdict/157-03-PLAN.md) — Qualify an authorized correction or record the reviewed non-fix and handoff. *(negative path: FLK-06 keep-open DEC-157-02-FLK-06; UPL-01 closed not-reproduced per D-15)*

### Phase 158: D-89 & WAL Dispositions

**Goal**: Both retained items reach terminal, honest dispositions — D-89 via owner adjudication on the repaired probe seam, WAL watch closed with a scoped replay — without re-litigating the closed STO-02 no-adapter-change ruling.
**Depends on**: Phase 154
**Requirements**: D89-01, WAL-02
**Success Criteria** (what must be TRUE):
  1. A D-89 terminal bundle captured via the repaired `asReaderApi` seam (commit 40d7655a) is routed to @jmaillot with the 60 s deadline and `3/0 + 1/2` poll contract unchanged — either a discriminating capture names the failing mechanism and a fix ships with red-before/green-after + ×20 proof, or the environment-class disposition stands finalized (NOT fixed) with a documented reopening trigger
  2. The WAL watch runs the standing `GSD_WAL_TRACE=1` harness with validated JSONL (writer-API-confirmed commit, fresh independent reader, held-snapshot and rollback controls, checkpoints only after observations) and yields an explicit final decision: a fix if the replay reproduces the visibility defect, or a permanent disposition with reopening trigger
  3. Neither disposition touches the db-adapter, pg/schema, or the named default-off WAL test skip; the 40 historical qualifying replays are reported separately from new results and controls

**Plans**: 4/4 plans complete
- [x] 158-01-PLAN.md
- [x] 158-02-PLAN.md
- [x] 158-03-PLAN.md
- [x] 158-04-PLAN.md
- [x] [158-01-PLAN.md](phases/158-d-89-wal-dispositions/158-01-PLAN.md) — Calibrate the driver and predeclare both routes; prove timed checkpoint expiry and resume. *(Wave 0 complete: driver controls 57/57 green + preflight sealed, commits 590ec25f/8b6dca90; checkpoint drill CLEARED 2026-12-07 — controller-verified expiry/resume)*
- [x] [158-02-PLAN.md](phases/158-d-89-wal-dispositions/158-02-PLAN.md) — Run the bounded natural-first D-89 watch and route immediately to the owner. *(DEC-158-D89 owner-deadline-applied; SC1 explicitly UNMET carried)*
- [x] [158-03-PLAN.md](phases/158-d-89-wal-dispositions/158-03-PLAN.md) — Replay both WAL shapes locally and decide from validated JSONL. *(Complete 2026-12-07: WAL-SEQ 20/20 + WAL-PAIR 20/20 qualifying normals, 0 reproductions/invalid; DEC-158-WAL = permanent bounded non-fix, P7 environment-class high, standing trigger verbatim, watch not retired; commits 8aeeaff1/7f4b1490)*
- [x] [158-04-PLAN.md](phases/158-d-89-wal-dispositions/158-04-PLAN.md) — Finalize both dispositions, qualify any supported fix, and hand off to Phase 159.

### Phase 159: Disposition Ledger & Integrated Qualification

**Goal**: Every item from v3.21/v3.22 ends this milestone in a reviewed terminal state, and the combined tree qualifies on the unchanged ordinary gate.
**Depends on**: Phases 155, 156, 157, 158
**Requirements**: QLG-01, QLG-02
**Success Criteria** (what must be TRUE):
  1. The disposition ledger carries every cause class, confidence, evidence link, fix SHA, owner, and reopening trigger — and is owner-reviewed at close, with any unresolved flake recorded as an explicit exception (never laundered into a green)
  2. Integrated qualification passes on the unchanged ordinary gate (baseline 3384 tests / 3351 pass / 0 fail / 33 skipped, exit 0) with reconciled totals and skip identities, plus lint/format/build and relevant engine parity
  3. Every shipped correction shows a 20/20 fresh no-retry attempt record plus matched fail-first/post-fix contrast at the exact candidate SHA, and first-attempt CI reds are preserved in the record — zero new flakes introduced, zero assertion weakening, zero rebaselining

**Plans**: 3/3 plans complete — 159-01/159-02 sealed under D-21; 159-03 gap closure executed. Technical qualification: **qualified** at `7a6eb2a458c49b6a02018fb645d1b6a8ab9dd046` (2026-12-07, ledger verdict `qualified`). **Milestone v3.23 close: HELD** — owner receipt from 159-02 still binds; only a fresh attributable joint owner review of the revised packet can reconsider closure.
**Wave 1**
- [x] 159-01-PLAN.md — Ingest the eight sealed dispositions, preserve first reds and proof, and freeze the historical skip reference and gate budget.

**Wave 2** *(blocked on Wave 1 completion)*
- [x] 159-02-PLAN.md — Measure the unchanged local gate, record parity and P9 preflight, and obtain one joint owner decision.

**Wave 3** *(blocked on Wave 2 completion)*
- [x] 159-03-PLAN.md — Repair lint/format, prove and requalify the exact candidate, and reconcile qualification tracking. *(159-03: qualified at 7a6eb2a4 — hygiene green, A2 clean gate, proof 20/20; close HELD pending owner review)*

## Progress

| Phase | Plans Complete | Status | Completed |
|-------|----------------|--------|-----------|
| 154. Evidence Intake & Proof Protocol | 1/1 | Complete    | 2026-12-06 |
| 155. Port Ownership Chase | 3/3 | Complete (blocked close — FLK-03 keep-open) | 2026-12-06 |
| 156. Restore Lock & Outbox Chase | 3/3 | Complete    | 2026-12-06 |
| 157. Upload 413 Chase & Isolation Verdict | 3/3 | Complete    | 2026-12-06 |
| 158. D-89 & WAL Dispositions | 4/4 | Complete    | 2026-12-07 |
| 159. Disposition Ledger & Integrated Qualification | 3/3 | Complete    | 2026-12-07 |
