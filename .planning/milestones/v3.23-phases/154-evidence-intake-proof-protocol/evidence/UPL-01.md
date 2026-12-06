# UPL-01 — upload failure isolation verdict (unchanged-byte isolation question)

Status: closed — **not reproduced in 30 isolated attempts** (Phase 157, 2026-12-06, D-15 negative-result path; see the Evidence Log supplement below; canonical intake text preserved byte-unchanged)

Requirement: UPL-01 · Chase phase: 157 (Upload 413 Chase & Isolation Verdict) · Rules: [PROTOCOL.md](PROTOCOL.md)

## Provenance

- **Frozen milestone baseline (anchor):** `91f0fc8f17d33a61ff33d4a0232fbc09da882537` — main at the v3.23 milestone start (parent of milestone-opening commit `7da3673a020f99006e31ca34460a9cc037fdae3f`; also the peeled `v3.22.1`). Unchanged-baseline coordinate for every chase.
- **Ordinary-gate comparison reference (imported, separately attributed):** archived [153-EVIDENCE.md §1](../../../v3.22-phases/153-close-out-gate-release-publication/153-EVIDENCE.md), measured at full SHA `feefd23bc89e2b1f714a3b557de7074cfdb407f3` — **3384 tests / 3351 pass / 0 fail / 33 skipped, exit 0** (plain `npm test`, single undisturbed run). Skip identity: 32 carried skips plus the named intentional default-off `GSD_WAL_TRACE` harness skip (`WAL visibility trace: 147 held-upload replay, fresh-vs-held two-process comparison, N-run driver (D-01/D-02, N=20)`). **These totals were measured in Phase 153 at feefd23b — not on 91f0fc8f and not in Phase 154.** Comparison target, never a measurement of the anchor bytes.
- **Carried open question:** `isolated-result-unknown` — carried unchanged from [152-DISPOSITION.md §4 row 4 and §7 item 5](../../../v3.22-phases/152-evidence-backed-remediation-conditional/152-DISPOSITION.md) through the Phase 153 qualification context ([153-EVIDENCE.md §1](../../../v3.22-phases/153-close-out-gate-release-publication/153-EVIDENCE.md) watch row). This record exists to take that unknown to a definite, measured verdict.
- **Historical coordinates (same case and conditions as the root-cause record [FLK-06.md](FLK-06.md), shared CI provenance):**
  - SHA/ref/event: identical bytes at `55e6289637e8cf9129666294767f69ce5e0696c5` — main-push CI run `47573795758` (red at the named upload case) vs tag `v3.21.9` push CI run `47573795731` (all jobs green). Two separate observations; the same-SHA contrast is provenance only.
  - Run/attempt/job: as recorded in FLK-06 — attempt/job/upload-specific job coordinates not recorded in cited archive.
  - Case/assertion/stage: `test/upload.test.mjs:36` — `uploadTooLarge 413: oversize upload rejected mid-stream with its stable code, partial file unlinked, server alive`; expected contract per FLK-06 (real 2 MiB body vs `MAX_UPLOAD_MB: '1'` cap → 413 / `uploadTooLarge` / `Upload too large` / empty `files/` / same-child health).

## Baseline Signature

- **Exact identity:** `test/upload.test.mjs:36` — the named `uploadTooLarge 413` case (full expected contract in [FLK-06.md](FLK-06.md)).
- **The question this record opens:** does the same failure occur under **unchanged-byte isolation** — the named case executed in isolation on unchanged bytes (no fix, no selector drift, no load change beyond isolation itself)? At intake: **`isolated-result-unknown`.**
- **Explicit non-evidence rules:** the tag `v3.21.9` CI green (run `47573795731`) is **not** an isolated run and supplies no isolation proof; the ordinary Phase 153 suite green at feefd23b is a load-bearing pass observation and equally supplies no isolation proof. Neither closes this record.

## Archived-red Links

- Root-cause sibling record (same case, separate question): [FLK-06.md](FLK-06.md) — carries the CI provenance, the expected-vs-observed distinction and the run pair.
- Primary routing archive: [Phase 151 deferred-items, CI transient (post-wave-A)](../../../v3.22-phases/151-wal-visibility-reproduction-or-refutation/deferred-items.md).
- Isolation-gap provenance: [152-DISPOSITION.md §4](../../../v3.22-phases/152-evidence-backed-remediation-conditional/152-DISPOSITION.md) (row 4: "Isolation result: not documented") and [§7 item 5](../../../v3.22-phases/152-evidence-backed-remediation-conditional/152-DISPOSITION.md) (open escalations routed through that disposition, including the upload-isolation documentation gap).
- Qualification context: [153-EVIDENCE.md §1](../../../v3.22-phases/153-close-out-gate-release-publication/153-EVIDENCE.md) — the upload watch row: a pass there is observation, not isolation proof.
- Imported gate source: [153-EVIDENCE.md §1](../../../v3.22-phases/153-close-out-gate-release-publication/153-EVIDENCE.md) — see Provenance.

## Cause Class

- **Pending classification — no cause class declared at intake.** Confidence: not yet assessable.
- This record's closure is a **verdict record**, not a fix record: it closes as `not reproduced in N isolated attempts` (conditions + evidence recorded) or as `reproduced in isolation` with the mechanism identified and addressed — per [PROTOCOL.md](PROTOCOL.md) (D-15 path). Neither outcome relabels a red or proves a fix, and this record can close separately from the FLK-06 root-cause track. If the chase cannot support the negative-result disposition, this record remains `unresolved` and takes the owner-review path — including when the isolation verdict separately closes.

## Evidence Log

- **Phase 154 attempts: none.** This phase ran no tests, reproductions, CI lookups or measurements (D-08). No isolated attempt of any kind exists yet.
- Carried state (2026-12-06, from [152-DISPOSITION.md](../../../v3.22-phases/152-evidence-backed-remediation-conditional/152-DISPOSITION.md)): `isolated-result-unknown` — no isolated unchanged-byte attempt documented anywhere in the cited archives.
- Phase 157 fills the measured verdict here; Phase 154 neither runs anything nor reaches a verdict.

## Disposition

- **Open** — question state `isolated-result-unknown`. No verdict, no attempt count, no mechanism claim. Phase 157 performs the isolated attempts and records: N, per-attempt conditions, selector confirmation, outcomes/exits and evidence per [PROTOCOL.md](PROTOCOL.md), then closes this record via the D-15 negative-result path or the reproduced-in-isolation path, independently of (and without closing) the [FLK-06.md](FLK-06.md) root-cause record.

## Disposition — Phase 157 update (2026-12-06, appended; intake text above preserved byte-unchanged)

**Verdict: `not reproduced in 30 isolated attempts`** — D-15 negative-result path (a bounded, reproducible non-reproduction closes without escalation; [PROTOCOL.md](PROTOCOL.md) P7). Zero proof credit (P5/P6): these are diagnosis-budget slots, not green-proof slots. This verdict does not relabel the historical CI red (P4) and does not close the sibling root-cause record [FLK-06.md](FLK-06.md), which remains open on its own evidence.

**N and per-attempt conditions (P5, exact):**

- **Budget:** all 31 predeclared slots completed serially with no replacement ([157-ROUTE.md](../../../phases/157-upload-413-chase-isolation-verdict/157-ROUTE.md) frozen manifest): `C1-I01`…`C1-I15` + the one loaded replay `C2-L01` + `C2-I01`…`C2-I15` — 30 isolated attempts and 1 loaded observation.
- **Bytes/identity:** private detached checkout at the frozen milestone baseline `91f0fc8f17d33a61ff33d4a0232fbc09da882537`, pre/post attested (HEAD == anchor, diff clean, no untracked files); passive semantics-preserving capture overlay `diagnostics/capture.patch` (SHA-256 `450ffd57…`) applied, byte-attested, removed; teardown re-attested clean on every attempt.
- **Command/selector:** the frozen exact argv (`node --test --test-concurrency=2 --test-timeout=120000 --test-reporter=tap --test-name-pattern='^uploadTooLarge 413: oversize upload rejected mid-stream with its stable code, partial file unlinked, server alive$' test/upload.test.mjs`); **selector confirmed on all 30 isolated attempts** — the exact named-case TAP line present, unskipped, `# tests 1`, exit 0.
- **Conditions:** node `v24.21.0` (frozen local condition of record; CI ran node `v24.22.3` — fidelity limit unchanged), linux, per-attempt env fingerprints in the ledger.
- **Loaded slot:** `C2-L01` validly completed — full tracked 227-file test set, no name filter: 3384 tests / 3351 pass / 0 fail / 33 skipped, exit 0; named case green under full-suite load; actual companion work proven overlapping the named-case interval (2 companion server-child boots inside the 542 ms window; witness recorded with raw digest in 157-ROUTE.md).
- **Outcome:** 30/30 isolated passes + 1 loaded pass; **zero reds captured**; per-attempt `no-leftover` with full unlink witnesses; no early stop; every attempt ELIGIBLE.

**Evidence links (append-only, intent → raw → interpretation):** `evidence/attempts.jsonl` (100 rows, one frozen reservation + per-slot intent/raw/outcome), per-slot `evidence/diagnosis-*.json` markers, derived routes in [157-ROUTE.md](../../../phases/157-upload-413-chase-isolation-verdict/157-ROUTE.md) §"Plan 157-02", sealed audit `driver.mjs audit-diagnosis` → `DIAGNOSIS_AUDIT_OK`.

**Independence:** this closure is a verdict-record closure only — no cause class is claimed here (not a fix record), the same-SHA tag CI green remains provenance only, and the FLK-06 root-cause record proceeds to its own immediate owner-review checkpoint (P6) because its fix and exception bars are unmet on this evidence.

## Disposition — Phase 157 close (2026-12-06, Plan 157-03; appended; all text above preserved byte-unchanged)

**Plan 157-03 outcome: closure preserved — the verdict stands unchanged.** The full-budget isolated negative (`not reproduced in 30 isolated attempts`, D-15) is preserved independent of the FLK-06 root-cause track. On the valid non-fix branch Plan 157-03 ran nothing for this record (no slots, no suite, executable bytes attested unchanged), so the N=30 isolated attempts + the validly completed loaded slot, the per-attempt conditions, selector confirmations and evidence links recorded above remain the complete and final basis of this verdict.

- **No rewriting:** the verdict, its conditions and its evidence links are untouched; no cause class is claimed here (verdict record, not a fix record); zero proof credit (diagnosis-budget slots, never green-proof).
- **Independence (P7):** this closure does **not** close [FLK-06.md](FLK-06.md), which remains open under its own owner keep-open decision (DEC-157-02-FLK-06) with its verbatim reopening trigger; conversely, FLK-06's keep-open does not alter this verdict. Neither requirement closed because the other closed.
- **Phase 159 handoff:** this record passes to the Phase 159 disposition ledger as a closed, separately attributed negative verdict (no mechanism addressed, none claimed); the imported Phase 153 baseline stays separately attributed.
- **Sealed audits (Plan 157-03):** `driver.mjs audit-closure` → `CLOSURE_AUDIT_OK` (branch=not-fixed, UPL-01 independence derived from the joined ledger itself); qualification index [157-QUALIFICATION.md](../../../phases/157-upload-413-chase-isolation-verdict/157-QUALIFICATION.md).
