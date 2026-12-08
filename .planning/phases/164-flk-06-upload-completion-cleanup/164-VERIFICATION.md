---
phase: 164-flk-06-upload-completion-cleanup
verified: 2026-12-08T16:18:00Z
status: passed
verdict: goals_achieved
score: 21/21 must-haves verified (all behavioral checks exercised; 0 behavior-unverified)
covered_files:
  - .planning/phases/164-flk-06-upload-completion-cleanup/164-01-PLAN.md
  - .planning/phases/164-flk-06-upload-completion-cleanup/164-01-SUMMARY.md
  - .planning/phases/164-flk-06-upload-completion-cleanup/164-02-PLAN.md
  - .planning/phases/164-flk-06-upload-completion-cleanup/164-02-SUMMARY.md
  - .planning/phases/164-flk-06-upload-completion-cleanup/164-03-PLAN.md
  - .planning/phases/164-flk-06-upload-completion-cleanup/164-03-SUMMARY.md
  - .planning/phases/164-flk-06-upload-completion-cleanup/164-04-PLAN.md
  - .planning/phases/164-flk-06-upload-completion-cleanup/164-04-SUMMARY.md
  - .planning/phases/164-flk-06-upload-completion-cleanup/164-05-PLAN.md
  - .planning/phases/164-flk-06-upload-completion-cleanup/164-05-SUMMARY.md
  - .planning/phases/164-flk-06-upload-completion-cleanup/164-06-PLAN.md
  - .planning/phases/164-flk-06-upload-completion-cleanup/164-06-SUMMARY.md
  - .planning/phases/164-flk-06-upload-completion-cleanup/164-DIAGNOSIS.md
  - .planning/phases/164-flk-06-upload-completion-cleanup/164-PROOF.md
  - .planning/phases/164-flk-06-upload-completion-cleanup/evidence/164-EVIDENCE-MANIFEST.jsonl
  - .planning/phases/164-flk-06-upload-completion-cleanup/evidence/capture-attempts.jsonl
  - .planning/phases/164-flk-06-upload-completion-cleanup/evidence/proof-attempts.jsonl
  - .github/workflows/ci.yml
  - CHANGELOG.md
  - package-lock.json
  - server.js
  - test/release-identity.test.mjs
  - test/upload.test.mjs
covered_digest: "v2:sha256:e2fd2bb330a2c96ac796164654a45ec4f020e940cce02914f52dcc5ec92dfa26"
behavior_unverified: 0
overrides_applied: 0
gaps: []
---

# Phase 164: FLK-06 Upload Completion & Cleanup Verification Report

**Phase Goal:** The upload 413 same-SHA divergence is fixed root-cause — `uploadBinary` owns the response and the partial-file lifetime, with pending-cleanup vs failed-cleanup vs writer-open ordering distinguished (FLAKE-03).
**Verified:** 2026-12-08T16:18:00Z
**Status:** passed — **verdict: goals_achieved**
**Re-verification:** No — initial verification

## Goal Achievement

### Observable Truths

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| 1 | **SC1** — the historical leftover-file signature is matched with effective limit, rejecting layer and chronology bounds | ✓ VERIFIED | `evidence/capture-attempts.jsonl` `signature-match` row: assertion site `test/upload.test.mjs:53:12`, uuid-shaped leftover (hashed only), `effectiveLimitMb: 1` (2 MiB vs `MAX_UPLOAD_MB=1`), three explicit stage bounds, `rejectingLayer`/`responseEmission` stamped; `qualifying:false`, `slotConsumed:false`, `basis: offline-parse`; mirrored in `164-DIAGNOSIS.md` §signature |
| 2 | **SC1** — fail-first chronology captured **before** any product-byte edit (pending-cleanup vs writer-open discriminated at the client-read boundary) | ✓ VERIFIED | Pre-fix rows on anchor `7a6eb2a4`: `injected-latency` 15–19 = `pending-cleanup` 5/5 with `clientReadReading.present:true` (the client-read red); `writer-open` 20–22 = `writer-open` 3/3 permanent survivors; named-case 9–11 = `clean-ordered` 3/3 recorded as honest negative. `driver contrast` re-run: `red 5/5 → 0/2` and `red 3/3 → 0/2` |
| 3 | **SC2** — writer close and cleanup are joined to overflow completion | ✓ VERIFIED | `server.js:14888-14962`: `closed` gate created at stream creation (14898), latched `settle` does `out.destroy()` → `await closed` → `await unlinkDest` → settle (14920-14928); 20/20 proof slots report `fixContractOrderHolds:true` (writer-close ≤ unlink-complete ≤ reject-emitted ≤ response-written) |
| 4 | **SC2** — successful and boundary uploads keep the keyed 413 and immediate artifact absence | ✓ VERIFIED | `test/upload.test.mjs` per-caller cells (3 file / 2 backup / 2 logo) assert keyed 413 + absence read **after** the response body; suite independently re-run: 18/18 pass |
| 5 | **SC3** — local-vs-CI divergence mechanism documented from a real, identically instrumented CI run | ✓ VERIFIED | `ci` ledger row slot 23: run `48085944186`, job `flk06-diagnosis`, sha `6beeb57c`, provenance `observed-ci`, region `b6772873…`, full 11-stage chronology; `164-DIAGNOSIS.md` states `Mechanism verdict: ordering-sufficient` (CI margin ≈786 µs vs local ≈0.9–1.2 ms); `audit diagnosis` green |
| 6 | **SC3** — UPL-01's disposition is not borrowed as proof | ✓ VERIFIED | `164-DIAGNOSIS.md` §non-borrowing (explicit); signature row is provenance-only/offline-parse; ledger holds zero 157-prefixed session/slot ids and zero proof-kind rows |
| 7 | **SC4** — 20/20 first-attempt proof slots, no retries | ✓ VERIFIED | `evidence/proof-attempts.jsonl`: 20 `proof-outcome` rows, all `attempt:1`, `exitCode:0`, TAP 1/1/0, 0 dropped observer rows, 0 retries/replacements; `audit proof` → `PROOF_AUDIT_OK` |
| 8 | **SC4** — liveness under affected load holds | ✓ VERIFIED | `proof-load` row: watched 413 keyed, `[413,413,413,413]`, health `ok:true`, `survivorCount:0`, `green:true`, `consumesNoSlot:true` |
| 9 | Rig controls: spawn-free controls before first real launch; four negative fixtures fail their gates; capture refuses without an OK controls row | ✓ VERIFIED | `controls` row present before slot 1; driver `capture` gates on the controls row; 6 `selftest` rows (preload ×2, classify ×2, identity ×2) with documented fixtures, `spawns:0` |
| 10 | Rig: one real attempt yields a single identity-complete chronology row classified with the frozen four-class vocabulary | ✓ VERIFIED | Slot 1 `pending-cleanup` row with full chronology; classifier vocabulary `clean-ordered / pending-cleanup / failed-cleanup / writer-open` + `right-censored`; `selftest classify` 5/5 synthetic fixtures |
| 11 | Observer preload is inert unless gated and never loses rows | ✓ VERIFIED | `upload-preload.mjs:49` gates on `GSD_164_TRACE==='1'` (+ JSONL + SHAPE); every proof slot reports `droppedObserverRows:0`; exit-flush counters on all rows |
| 12 | Integrity gates refuse (not warn) on dirty bytes or anchor drift | ✓ VERIFIED | `cleanProductBytes()` and `anchorCheck()` in `driver.mjs` return refusals; independent `audit anchor` → `AUDIT_ANCHOR_OK … region sha256=10f5406e0df1`; CI row attests anchor region `b6772873…`, candidate region `10f5406e…` |
| 13 | Redaction plane: no absolute path or raw user id ever reaches the ledger | ✓ VERIFIED | `grep '/home/'` / `DATA_DIR` over all four evidence files = 0 hits; failed-cleanup rows carry `basenameHash` only with `pathLeak:false`, `userIdLeak:false` |
| 14 | `requireIdentityComplete()` is the single seven-field identity definition, with per-field refusal fixtures | ✓ VERIFIED | Single implementation in `capture-upload.mjs` consumed by 164-02 and 164-06; `selftest identity` rows recorded; every outcome row carries `identityMissing:[]` and the seven sealed fields |
| 15 | Diagnosis budget predeclared 29/30 with per-row authorization; no launch rides uncounted | ✓ VERIFIED | `budget-declaration` row (cap 30, authorization owner decision 2026-12-07); independent `audit budget --expect-consumed 29` → `consumed=29/30`; 28 intents = 28 outcomes + 1 CI row = 29 |
| 16 | 164-03: CI edit disclosed as allowlist deviation; diagnosis sealed as manifest line-1 gate over 164-04/05/06; verdict falsifiable; deferral branch not silently used | ✓ VERIFIED | `allowlist-deviation` row names `.github/workflows/ci.yml`, scope/inertness/authorization; `ci.yml` diff is **38 insertions / 0 deletions** (existing jobs byte-identical, job guarded `github.event_name == 'workflow_dispatch'`); manifest line 2 seal `sealKind:diagnosis`, `gatedPlans:[164-04,164-05,164-06]`; no `ci-deferral` row |
| 17 | 164-04: only `uploadBinary`'s own bytes change; drain, keyed 413 and success contract preserved; unlink failure loud and path-safe; no sweep | ✓ VERIFIED | `git diff -U0 4369e7c4 07b7797b -- server.js` hunks all inside 14895–14960 (`51 insertions / 7 deletions`, matching the SUMMARY); overflow branch keeps draining (14930); `unlinkDest` logs `path.basename(dest)` + code (14905-14907); no upload sweep/janitor added |
| 18 | 164-04: red→green contrast on identical shapes with zero survivors; abort carried as an honest negative; failed-cleanup loud but response-invariant | ✓ VERIFIED | Independent `contrast` run: injected-latency red 5/5 → survivors 0/2; writer-open red 3/3 → survivors 0/2; `abort: honestNegative=true launches=0`; slots 28–29 `failed-cleanup` with `cleanupWarn{count:1, code:EBUSY, pathLeak:false, noRetry:true}` and same keyed 413 |
| 19 | 164-05: per-caller ordered-cleanup cells, boundary pins both directions, abandoned-upload liveness; pure addition; selector phrase still unique; no assertion beyond seam guarantees | ✓ VERIFIED | 7 cells at `test/upload.test.mjs:494,520,551,637,659,703,720`; `grep -c "^test("` = 18; `grep -c "uploadTooLarge 413"` = 1 (line 37); `git diff -U0 7a6eb2a4 -- test/upload.test.mjs` = 287 insertions / 1 deletion whose only removal is the rewritten import (0 removals after exclusions); suite 18/18 |
| 20 | Seal chain and candidate pins bind the evidence to actual bytes | ✓ VERIFIED | `sha256sum` of `164-PROOF.md` = `d4c74511…84e` = manifest line 1; `sha256sum` of `164-DIAGNOSIS.md` = `8128403a…a38` = manifest line 2; `sha256sum server.js` = `b910472284b0…afb` = pins candidate + PROOF table; `git show 07b7797b:test/upload.test.mjs` = `47abea18…` = candidate test bytes |
| 21 | Ordinary gate is clean on the integrated candidate (claim independently reproduced) | ✓ VERIFIED | Independent `npm test` (single run): **3413 tests / 3379 pass / 0 fail / 34 skipped, exit 0** — exact match to `164-PROOF.md` §9 and the 164-06 SUMMARY; skip delta vs frozen 33 is the pre-existing phase-163 pg-matrix pair (landed before this plan) |

**Score:** 21/21 truths verified (0 present-but-behavior-unverified)

Behavior-dependent truths were exercised, not just read: the funnel's ordering and single-settle contract is proven by 20 instrumented proof slots (`fixContractOrderHolds:true`, 0 dropped rows) plus the full upload suite (overflow, boundary, abandoned-socket cells against real server processes).

### Required Artifacts

| Artifact | Expected | Status | Details |
|----------|----------|--------|---------|
| `server.js` (`uploadBinary`, 14888-14962) | ordered close→unlink→settle funnel | ✓ VERIFIED | Present, substantive, wired from all three callers (12004 backup, 14971 file, 15037 logo); hunks confined to the function |
| `test/upload.test.mjs` | per-caller ordered-cleanup + boundary + abort cells | ✓ VERIFIED | 18 tests, 7 new; all pass; pure addition over the pre-fix anchor |
| `164-DIAGNOSIS.md` | sealed diagnosis gating the fix | ✓ VERIFIED | 7 required sections present; sha matches manifest seal |
| `164-PROOF.md` | sealed 20-slot proof record | ✓ VERIFIED | sha matches manifest line 1 |
| `evidence/capture-attempts.jsonl` | append-only diagnosis ledger (29/30) | ✓ VERIFIED | 29 counted launches across 6 shapes + signature/controls/selftests |
| `evidence/proof-attempts.jsonl` | separate 20/20 proof ledger | ✓ VERIFIED | 44 rows (declaration, reference, 20 intents, 20 outcomes, load); zero diagnosis kinds |
| `evidence/164-EVIDENCE-MANIFEST.jsonl` | append-only seal chain | ✓ VERIFIED | Line 1 proof seal, line 2 diagnosis seal, both digests recomputed |
| `diagnostics/{driver,upload-preload,capture-upload}.mjs`, `pins.json` | chronology rig + pins | ✓ VERIFIED | Real launches, candidate re-check per slot, no stubs found |
| `.github/workflows/ci.yml` | dispatch-only diagnosis job (disclosed deviation) | ✓ VERIFIED | Pure addition (38+/0-), inert on push/PR/tag |
| `package-lock.json`, `CHANGELOG.md`, `test/release-identity.test.mjs` | release-identity heal to 3.24.5 (Rule 3, metadata only) | ✓ VERIFIED | `node --test test/release-identity.test.mjs` 2/2 pass; tag `v3.24.5` exists |

### Key Link Verification

| From | To | Via | Status | Details |
|------|----|-----|--------|---------|
| `handleUpload` (14964) | `uploadBinary` (14888) | `await uploadBinary(req, path.join(FILES_DIR,id))` (14971) | ✓ WIRED | Awaited; success returns id only after resolve |
| backup restore route (12004) | `uploadBinary` | `await uploadBinary(req, tmpPath, MAX_BACKUP_UPLOAD)` | ✓ WIRED | Inherits funnel; route's 413 mapping unchanged |
| logo route (15037) | `uploadBinary` | `await uploadBinary(req, file)` | ✓ WIRED | Exact-cap logo cell proves the stored artifact is complete/byte-identical after the await |
| `pins.json` candidate block | actual `server.js` / `test/upload.test.mjs` bytes | `proofIntegrity()` re-checked before every slot (T-164-15) | ✓ WIRED | `audit anchor` + proof attest hashes equal current bytes |
| `164-EVIDENCE-MANIFEST.jsonl` line 1/2 | `164-PROOF.md` / `164-DIAGNOSIS.md` | sha256 seal rows | ✓ WIRED | Recomputed digests match exactly |
| `upload-preload.mjs` taps | the same `fs.unlink`/WriteStream seam the fix uses | callback-form unlink wrap + stream events | ✓ WIRED | All 20 proof slots produced the full stage set with 0 drift |

### Data-Flow Trace (Level 4)

Not a rendering phase. The evidence data path was traced instead: raw launch → `proof-intent`/`proof-outcome` rows (appended before interpretation) → `audit proof`/`contrast`/`budget` gates → sealed record. Every row is a real process launch or an explicitly labelled honest negative; no static/mock source feeds a "pass".

| Artifact | Data Variable | Source | Produces Real Data | Status |
|----------|---------------|--------|--------------------|--------|
| `proof-attempts.jsonl` | slot rows | `execFile` of the named TAP case per slot | Yes (20 real launches, real TAP output) | ✓ FLOWING |
| `capture-attempts.jsonl` | outcome rows | rig launches + one real CI dispatch + offline archive parse | Yes (28 launches + 1 CI run; provenance row marked offline) | ✓ FLOWING |
| `164-PROOF.md` tables | slot/load results | the two ledgers | Yes (values reconcile row-for-row) | ✓ FLOWING |

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
|----------|---------|--------|--------|
| Upload suite (per-caller proof) | `node --test --test-concurrency=2 --test-timeout=120000 test/upload.test.mjs` | 18 tests / 18 pass / 0 fail (15.6 s) | ✓ PASS |
| Selector resolves to exactly one case | `grep -c "uploadTooLarge 413" test/upload.test.mjs` | 1 (line 37) | ✓ PASS |
| Proof ledger bars | `driver audit proof --require-20-first-attempt --require-no-retries --require-selector-verified --require-tap-single-case --require-load-liveness --require-ledger-separation` | `PROOF_AUDIT_OK 20/20` | ✓ PASS |
| Contrast / honest negative | `driver contrast --require-zero-survivors --require-same-shapes --require-keyed-413 --require-honest-negative abort` | `CONTRAST_OK … injected-latency red 5/5 → 0/2; writer-open red 3/3 → 0/2; abort honestNegative=true` | ✓ PASS |
| Diagnosis budget | `driver audit budget --budget-max 30 --require-declaration --expect-consumed 29` | `AUDIT_BUDGET_OK consumed=29/30` | ✓ PASS |
| Diagnosis gate | `driver audit diagnosis --require-gated --budget-check --require-mechanism-verdict ordering-sufficient` | `DIAGNOSIS_AUDIT_OK seal=8128403a… budget=29/30` | ✓ PASS |
| Seam discipline | `driver audit seam --require-ordered --require-drain --require-keyed-413 --only-function uploadBinary` | `AUDIT_SEAM_OK … changedLines=0` | ✓ PASS |
| Anchor equality | `driver audit anchor` | `AUDIT_ANCHOR_OK … region sha256=10f5406e0df1` | ✓ PASS |
| Fix-contract order | `driver audit trace --require-fix-contract-order` | `AUDIT_TRACE_OK … order holds` | ✓ PASS |
| Release identity heal | `node --test test/release-identity.test.mjs` | 2/2 pass | ✓ PASS |
| **Ordinary gate** | `npm test` (single independent run) | **3413 tests / 3379 pass / 0 fail / 34 skipped, exit 0** (536.7 s) | ✓ PASS |

### Probe Execution

No `scripts/*/tests/probe-*.sh` probes exist for this phase; the phase's declared probe surface is the `diagnostics/driver.mjs` audit/contrast gates, all re-run read-only by this verification (table above). Nothing was launched except the single ordinary-gate suite run.

### Requirements Coverage

| Requirement | Source Plan | Description | Status | Evidence |
|-------------|-------------|-------------|--------|----------|
| FLAKE-03 | 164-01…164-06 (all six declare it) | FLK-06 upload 413 same-SHA divergence fixed root-cause — mechanism captured and corrected, pending/failed/writer ordering distinguished, fail-first evidence + 20/20 proof | ✓ SATISFIED | Signature match + pre-fix red rows; real-CI mechanism + ordering-sufficient verdict; ordered funnel at the seam; 20/20 first-attempt proof; ordinary gate green; no orphaned/duplicate requirement rows |

No orphaned requirements: REQUIREMENTS.md maps only FLAKE-03 to Phase 164, and all six plans claim it.

### Anti-Patterns Found

| File | Line | Pattern | Severity | Impact |
|------|------|---------|----------|--------|
| — | — | None. No TBD/FIXME/XXX in any phase-touched file; no placeholder/stub return in `uploadBinary`; no skipped/todo tests in `test/upload.test.mjs` | — | — |

### Advisory notes (non-blocking)

1. **Legacy `audit baseline` is expected-red now.** It compares all product files to the baseline pins written at phase start, so `test/upload.test.mjs` (a planned pure addition from 164-05) no longer matches. The applicable post-164-05 bars are `audit anchor` (green) and the pure-addition-aware `proofIntegrity()` (records `testFilePureAddition:true`). No plan gate requires `audit baseline` after 164-05. Phase 167 should use the pure-addition-aware path if it re-verifies this lane.
2. **Fail-first red at HEAD is model-labelled.** The natural named case was an honest negative locally (3/3 clean-ordered); the 5/5 client-read red was produced by a clearly labelled 5 ms injected-latency model, and the real CI run came back clean-ordered with a ~0.79 ms margin. The sealed diagnosis and D-10 falsification branch accept this as `ordering-sufficient` (the margin IS the mechanism). Recorded for transparency: the mechanism verdict is inference from the observed margin, not from an observed CI red.
3. **164-05 plan wording references a "never-sweep test"** in `test/upload.test.mjs` that exists under no such name. The substantive bar — pre-existing tests byte-unchanged and no sweep added — is proven by the pure-addition diff gate and the `server.js` diff; no action required.
4. **Deviation ledger completeness.** The two disclosed deviations (Rule 3 release-identity heal `6603bc74`, and the ci.yml allowlist deviation) are both recorded (CHANGELOG/SUMMARY and the `allowlist-deviation` ledger row respectively); no undisclosed product path was touched.

### Human Verification Required

None. All phase success criteria are automatable and were exercised (20 proof slots, 18-test per-caller suite, one real CI run, full ordinary gate). The only judgment item — the D-10 mechanism verdict — is owner/planner-sealed in `164-DIAGNOSIS.md` and mechanically re-checked by `audit diagnosis`, so no outstanding human item remains for this phase.

### Gaps Summary

None. All 21 truths verify against the actual bytes and evidence; seals resolve to their files; the candidate pins match the working tree; the ordinary gate independently reproduces 3413/3379/0/34 at exit 0. The phase goal — `uploadBinary` owning the response and partial-file lifetime with pending-cleanup / failed-cleanup / writer-open ordering distinguished — is observably achieved.

### Verifier actions (transparency)

Verification was read-only against product code; the only execution was the single `npm test` run plus one `test/upload.test.mjs` run. One `driver.mjs selftest classify` invocation (run during inspection) appended a bookkeeping `selftest` row to `capture-attempts.jsonl`; it was reverted with `git checkout --` to restore the sealed evidence bytes exactly (verified: `git status` shows only the orchestrator-owned `STATE.md`). All subsequent checks used `audit`/`contrast` subcommands that re-read the ledger without writing.

---

_Verified: 2026-12-08T16:18:00Z_
_Verifier: gsd-verifier_