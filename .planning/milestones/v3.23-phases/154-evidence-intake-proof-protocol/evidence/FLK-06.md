# FLK-06 — upload `uploadTooLarge 413` same-SHA CI divergence (root cause record)

Status: open — owner-reviewed **keep-open** (DEC-157-02-FLK-06, @jmaillot, 2026-12-06T21:21:29Z; reopening trigger recorded; NOT-FIXED, zero proof credit; canonical intake text preserved byte-unchanged)

Requirement: FLK-06 · Chase phase: 157 (Upload 413 Chase & Isolation Verdict) · Rules: [PROTOCOL.md](PROTOCOL.md)

## Provenance

- **Frozen milestone baseline (anchor):** `91f0fc8f17d33a61ff33d4a0232fbc09da882537` — main at the v3.23 milestone start (parent of milestone-opening commit `7da3673a020f99006e31ca34460a9cc037fdae3f`; also the peeled `v3.22.1`). Unchanged-baseline coordinate for every chase.
- **Ordinary-gate comparison reference (imported, separately attributed):** archived [153-EVIDENCE.md §1](../../../v3.22-phases/153-close-out-gate-release-publication/153-EVIDENCE.md), measured at full SHA `feefd23bc89e2b1f714a3b557de7074cfdb407f3` — **3384 tests / 3351 pass / 0 fail / 33 skipped, exit 0** (plain `npm test`, single undisturbed run). Skip identity: 32 carried skips plus the named intentional default-off `GSD_WAL_TRACE` harness skip (`WAL visibility trace: 147 held-upload replay, fresh-vs-held two-process comparison, N-run driver (D-01/D-02, N=20)`). **These totals were measured in Phase 153 at feefd23b — not on 91f0fc8f and not in Phase 154.** Comparison target, never a measurement of the anchor bytes.
- **Historical CI observations (a third, separate role from both SHAs above) — TWO separate runs at the IDENTICAL SHA `55e6289637e8cf9129666294767f69ce5e0696c5`:**
  - **Main-branch CI run `47573795758` — RED.** Ref/event: main-push CI. Case: the named `uploadTooLarge 413` case went red once. Failing stage and exact error: not recorded in cited archive. Attempt/job/upload-specific job coordinates: not recorded in cited archive.
  - **Tag `v3.21.9` CI run `47573795731` — GREEN.** Ref/event: tag-push CI of the v3.21.9 tag at the identical bytes; all jobs green (build / wiki-fence / e2e / docker-publish).
  - These two runs are kept as separate observations. The same-SHA contrast is **provenance of a divergent outcome** — it is NOT an isolation verdict and NOT a mechanism. Run IDs are taken from the archived run pointers (Phase 153 research), not a new CI lookup; no rerun metadata is inferred.
- **Symptom:** the named upload case failed once on main CI while the identical-byte tag CI passed — a same-SHA divergent outcome.
- **Observed conditions:** CI runner environment on both runs; the archive records no isolated local attempt — that unknown belongs to UPL-01.

## Baseline Signature

- **Exact identity:** `test/upload.test.mjs:36` — `uploadTooLarge 413: oversize upload rejected mid-stream with its stable code, partial file unlinked, server alive`.
- **Expected contract (static test source at the anchor):** a real 2 MiB body (`Buffer.alloc(2 * 1024 * 1024, 7)`) uploaded against `MAX_UPLOAD_MB: '1'` — a real 2 MiB payload versus a 1 MiB cap — must yield: status **413**, `data.code === 'uploadTooLarge'`, `data.error === 'Upload too large'`, the `files/` directory left empty (no partial file kept), and `/api/health` answering ok from the same server child.
- **Assertion/stage:** the expected 413 contract above is what the test asks for. The **actual archived red** stopped at an unknown stage with an unknown error — the cited archive records only that the named case went red on main CI. The expected contract is not the error actually observed; do not equate them.
- **Symptom:** same-SHA CI divergence at the named upload case (main red, identical-byte tag green).

## Archived-red Links

- Primary routing record: [Phase 151 deferred-items, CI transient (post-wave-A)](../../../v3.22-phases/151-wal-visibility-reproduction-or-refutation/deferred-items.md) — the canonical archive entry for this red.
- Archived run pointers: [153-RESEARCH.md §5](../../../v3.22-phases/153-close-out-gate-release-publication/153-RESEARCH.md) — source of the recorded main run `47573795758` and tag run `47573795731` at `55e6289637e8cf9129666294767f69ce5e0696c5` (the "last coordinated same-SHA pair actually diverged" observation).
- Transient-watch ledger inputs carried into the chase: [152-RESEARCH.md](../../../v3.22-phases/152-evidence-backed-remediation-conditional/152-RESEARCH.md) and [152-DISPOSITION.md §4](../../../v3.22-phases/152-evidence-backed-remediation-conditional/152-DISPOSITION.md) (ledger row 4, with the explicit isolation documentation gap). Archives stay canonical — no raw output, secrets or row dumps copied here.
- Imported gate source: [153-EVIDENCE.md §1](../../../v3.22-phases/153-close-out-gate-release-publication/153-EVIDENCE.md) — see Provenance. The sibling isolation question lives separately in [UPL-01.md](UPL-01.md).

## Cause Class

- **Pending classification — no cause class declared at intake.** Confidence: not yet assessable.
- The Phase 157 chase declares exactly one of `test-bug` / `product-bug` / `environment-class` / `unresolved` before closing, under [PROTOCOL.md](PROTOCOL.md). Nothing in the cited archives supports a causal classification at intake — a tag-CI green next to a main-CI red is not a mechanism.

## Evidence Log

- **Phase 154 attempts: none.** This phase ran no tests, reproductions, CI lookups or measurements (D-08). The entries below are intake-only observations carried from the archives.
- 2026-12-05 (post-wave-A, Phase 151 window): main-branch CI run `47573795758` at `55e6289637e8cf9129666294767f69ce5e0696c5` — the named upload case red once. First-attempt observation, immutable; later outcomes never relabel it.
- Same window: tag `v3.21.9` CI run `47573795731` at the identical SHA — all jobs green. A separate observation; the contrast proves divergence, not isolation and not a cause.
- 2026-12-06 (Phase 153 qualifying run at feefd23b): the upload seam passed under normal local suite load — no red at the seam ([153-EVIDENCE.md §1](../../../v3.22-phases/153-close-out-gate-release-publication/153-EVIDENCE.md)); the recurrence watch stayed open there because a pass is observation, not isolation proof.

## Disposition

- **Open.** No diagnosis, fix, qualification or adjudication has occurred in Phase 154. Phase 157 owns the root-cause chase under [PROTOCOL.md](PROTOCOL.md): fail-first matched proof, 20/20 fresh isolated no-retry green after any correction, append-only first-attempt retention (the run `47573795758` red is preserved as-is regardless of any same-SHA green anywhere), zero assertion weakening, exactly one cause class declared before closure. The separate isolation verdict is tracked in [UPL-01.md](UPL-01.md) and does not close this record.

## Disposition — Phase 157 update (2026-12-06, appended; intake text above preserved byte-unchanged)

**Phase 157 bounded diagnosis (budget exhausted, zero reds):** all 31 predeclared slots completed serially ([157-ROUTE.md](../../../phases/157-upload-413-chase-isolation-verdict/157-ROUTE.md); `C1-I01`…`C1-I15` isolated + `C2-L01` loaded replay + `C2-I01`…`C2-I15` isolated) at anchor `91f0fc8f…` with the hashed passive overlay, node v24.21.0 — **30/30 isolated eligible passes + 1 loaded eligible pass (3384/3351/0/33, exit 0), zero reds captured, zero proof credit.** Consequences per D-04: the **fix route is unavailable** (no comparable captured cleanup red and no determinate joined mechanism exists) and the **exception route is unavailable** (its D-04 bar requires the historical lifecycle discriminator to have actually run — it never did; the CI excerpt yields stage classification only, 157-HISTORICAL §6). Cause class stays **not-yet-declared**.

**Owner decision (P6 immediate checkpoint): DEC-157-02-FLK-06 — KEEP OPEN** (@jmaillot, 2026-12-06T21:21:29Z, recorded with evidence links in [157-ROUTE.md](../../../phases/157-upload-413-chase-isolation-verdict/157-ROUTE.md) §"Owner decisions"):

- **Reopening trigger (verbatim):** "Verifiable historical lifecycle data (e.g., CI log level exposing server-side unlink/writer chronology) or a comparable stage-identified anchor red in a separately authorized reopened cycle."
- **Not-fixed recorded explicitly, with zero proof credit** — executable bytes unchanged; nothing in this update authorizes a fix or an exception.
- No slots reopened; the budget stays closed at `budget-exhaustion`; the run `47573795758` red remains the first-attempt outcome (P4).
- The sibling isolation verdict [UPL-01.md](UPL-01.md) closed separately as `not reproduced in 30 isolated attempts` (D-15) and does not close this record.
- Sealed audit after the decision: `driver.mjs audit-diagnosis --decisions` → `DECISIONS_AUDIT_OK`.

## Disposition — Phase 157 close (2026-12-06, Plan 157-03; appended; all text above preserved byte-unchanged)

**Plan 157-03 outcome: route-blocked — NOT FIXED, zero proof credit.** No evidence-authorized correction exists to qualify, so nothing was corrected, nothing was launched, and the executable bytes (including Phase 156 bytes) are attested unchanged this plan. Cited protocol: [PROTOCOL.md](PROTOCOL.md) (P1/P2/P3/P7/P8).

- **Why no correction was shipped:** the fix route requires, per P1/D-04, a comparable captured cleanup red plus a determinate joined mechanism — the 31/31-slot bounded diagnosis captured **zero reds**, so there is no red-before to contrast against and no determinate mechanism to correct. The exception route's D-04 bar is also unmet (the historical lifecycle discriminator never ran). With no sealed fix route there is no candidate SHA, no matched contrast, no 20/20 proof batch and no scoped shared-caller suite — all of those remain at zero by design, and any manufactured record fails the sealed audits.
- **Cause class (P7): not-yet-declared** — the record stays open; no mechanism was captured this chase, so none is claimed now. Confidence: not assessable on current evidence.
- **Phase disposition:** FLK-06 remains **open** under the owner keep-open decision **DEC-157-02-FLK-06** (@jmaillot, 2026-12-06T21:21:29Z); carried to the Phase 159 disposition ledger as **not fixed with zero proof credit**. Fix SHA: none. Retained refs: none (no correction-only commit exists).
- **Reopening trigger (verbatim, unchanged):** "Verifiable historical lifecycle data (e.g., CI log level exposing server-side unlink/writer chronology) or a comparable stage-identified anchor red in a separately authorized reopened cycle."
- **Independence:** the sibling isolation record [UPL-01.md](UPL-01.md) stays closed on its own D-15 negative and does **not** close this record; this record's keep-open does not alter that verdict. Neither requirement closed because the other closed.
- **Sealed audits (Plan 157-03):** `driver.mjs audit-fix-step --step 1` → `ROUTE_BLOCKED` (valid signed non-fix; executable bytes unchanged, base `4d8eff67…`, server.js sha256 `d2c19158…`); `driver.mjs audit-closure` → `CLOSURE_AUDIT_OK`; qualification index [157-QUALIFICATION.md](../../../phases/157-upload-413-chase-isolation-verdict/157-QUALIFICATION.md).
