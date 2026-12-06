# FLK-04 — restore-overwrite `:882` restore_lock release (`claimed_by` still set after done)

Status: open

Requirement: FLK-04 · Chase phase: 156 (Restore Lock & Outbox Chase) · Rules: [PROTOCOL.md](PROTOCOL.md)

## Provenance

- **Frozen milestone baseline (anchor):** `91f0fc8f17d33a61ff33d4a0232fbc09da882537` — main at the v3.23 milestone start (parent of milestone-opening commit `7da3673a020f99006e31ca34460a9cc037fdae3f`; also the peeled `v3.22.1`). Unchanged-baseline coordinate for every chase.
- **Ordinary-gate comparison reference (imported, separately attributed):** archived [153-EVIDENCE.md §1](../../../v3.22-phases/153-close-out-gate-release-publication/153-EVIDENCE.md), measured at full SHA `feefd23bc89e2b1f714a3b557de7074cfdb407f3` — **3384 tests / 3351 pass / 0 fail / 33 skipped, exit 0** (plain `npm test`, single undisturbed run). Skip identity: 32 carried skips plus the named intentional default-off `GSD_WAL_TRACE` harness skip (`WAL visibility trace: 147 held-upload replay, fresh-vs-held two-process comparison, N-run driver (D-01/D-02, N=20)`). **These totals were measured in Phase 153 at feefd23b — not on 91f0fc8f and not in Phase 154.** Comparison target, never a measurement of the anchor bytes.
- **Historical red provenance (a third, separate role from both SHAs above):**
  - SHA/ref/event: not recorded in cited archive — the red is attributed by phase context only; no commit SHA or CI event is documented for it.
  - Run/attempt/job: CI not applicable — documented local run: the **first** `npm test` full-suite run of Phase 150, 2026-12-05. No CI run or job ID exists for it.
  - Case/assertion/stage: `test/restore-overwrite.test.mjs:882` — the `the lock released` assertion inside the case declared at `:867`; the red is that `restore_lock.claimed_by` was **still set** right after an exact-run `done` overwrite.
  - Symptom: restore lock not released at the expected post-`done` observation point.
  - Observed conditions: one full-suite run under concurrency 2 (the ordinary `npm test` shape), red once; then two **distinct** later observations — an immediate isolated file run passing 24/24, and a later full-suite rerun passing 3383 tests / 3351 pass / 0 fail / 32 skipped. None of the later greens is a fix or proof.

## Baseline Signature

- **Exact identity:** `test/restore-overwrite.test.mjs:867` — `89-05 overwrite route (BKRST-03): Backup Operator + exact CURRENT target name → 200 {runId}; the run lands done with trigger overwrite and the target doc is the archive doc (replacement, never merge)`.
- **Assertion/stage:** `:882` — `assert.equal(w.ro.get('select claimed_by from restore_lock where id = 1').claimed_by, null, 'the lock released')`, evaluated after the pollRoute observation of the exact run row landing `done`. The overwrite replacement checks (target doc = archive doc, drift project gone) are separate upstream assertions in the same case; the archived red is specifically the lock-release assertion, not the replacement semantics.
- **Expected behavior (static test source at the anchor):** after an overwrite restore run reaches `done`, the global `restore_lock` row must read `claimed_by = null` — the lock released.
- **Symptom:** `restore_lock.claimed_by` still set right after a done overwrite run, under full-suite concurrency.
- **Conditions:** as recorded in Provenance — first full-suite red, then isolated file 24/24, then green suite rerun; three separate observations kept distinct.

## Archived-red Links

- Primary routing record: [Phase 150 deferred-items, out-of-scope observation](../../../v3.22-phases/150-d-89-diagnosis-on-the-unchanged-storage-baseline/deferred-items.md) — the canonical archive entry for this red (first `npm test` of Phase 150, 2026-12-05).
- Transient-watch ledger inputs carried into the chase: [152-RESEARCH.md](../../../v3.22-phases/152-evidence-backed-remediation-conditional/152-RESEARCH.md) and [152-DISPOSITION.md §4](../../../v3.22-phases/152-evidence-backed-remediation-conditional/152-DISPOSITION.md) (ledger row 2). Archives stay canonical — no raw output, secrets or row dumps copied here.
- Imported gate source: [153-EVIDENCE.md §1](../../../v3.22-phases/153-close-out-gate-release-publication/153-EVIDENCE.md) — see Provenance.
- **Provenance fences (do not borrow):** the D-89 red is a different site (`test/restore-instance.test.mjs`, CI run 47521563470, the DR phrase-matrix case) — its runs/SHAs and metadata are NOT this red's provenance. The Phase 153 §1 named case `89-05 DR route CR regression … releases the restore_lock` is a nearby different case label — it is not the FLK-04 identity (`:867`/`:882`), which this record uses exclusively.

## Cause Class

- **Pending classification — no cause class declared at intake.** Confidence: not yet assessable.
- The Phase 156 chase declares exactly one of `test-bug` / `product-bug` / `environment-class` / `unresolved` before closing, under [PROTOCOL.md](PROTOCOL.md). Nothing in the cited archives supports a causal classification at intake.

## Evidence Log

- **Phase 154 attempts: none.** This phase ran no tests, reproductions, CI lookups or measurements (D-08). The entries below are intake-only observations carried from the archives.
- 2026-12-05 (Phase 150, first full suite): `restore_lock.claimed_by` still set right after a done overwrite run — first-attempt observation, immutable; later observations never relabel it.
- 2026-12-05 (Phase 150, immediately after): isolated file run 24/24 pass — a file-level test count, NOT fresh single-case repetitions, and NOT green proof under [PROTOCOL.md](PROTOCOL.md).
- 2026-12-05 (Phase 150): full-suite rerun 3383 tests / 3351 pass / 0 fail / 32 skipped — a pass observation, not a fix and not proof.
- 2026-12-06 (Phase 153 qualifying run at feefd23b): the restore lock seam passed under normal suite load — no restore-lock wedge ([153-EVIDENCE.md §1](../../../v3.22-phases/153-close-out-gate-release-publication/153-EVIDENCE.md)). Pass observation only; not isolation proof.

## Disposition

- **Open.** No diagnosis, fix, qualification or adjudication has occurred in Phase 154. Phase 156 owns the chase under [PROTOCOL.md](PROTOCOL.md): its FLK-04 proof is an independent record plus joint verification with FLK-05, with fail-first matched proof, 20/20 fresh isolated no-retry green after any correction, append-only first-attempt retention, zero assertion weakening, and exactly one cause class declared before closure.

## Phase 156 Chase Outcome (2026-12-06, plan 156-03)

- **Not fixed.** FLK-04's route is `owner-review` (ROUTE_BLOCKED): no authorized fix existed for this boundary during the chase, so no contrast was reserved, no proof slots were consumed, no runtime edit was made, and no batch records were manufactured (P8 independence — the FLK-05 chase left every FLK-04 record untouched).
- The 156-02 loaded-replay diagnosis produced the historical trace (30 complete capture series, 0 matching red — the wedge did not reproduce under the frozen recipe; 2 unknown) and the owner decision dated 2026-12-06: **keep-open** — the reopened diagnostic budget routes to a subsequent session-cycle per the frozen driver (no new slots mid-plan).
- **Disposition: remains open, owned by owner adjudication.** Nothing in plan 156-03 changes FLK-04's evidence chain; a future cycle owns any fix attempt under [PROTOCOL.md](PROTOCOL.md).
