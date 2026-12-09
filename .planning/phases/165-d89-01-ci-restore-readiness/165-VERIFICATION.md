---
phase: 165-d89-01-ci-restore-readiness
verified: 2026-12-08T21:17:29Z
status: gaps_found
score: 24/37 must-haves verified
goal_attainment: partial # phase mechanics/evidence assets delivered; ENV-01 fix NOT achieved (SC1–SC4 OPEN)
goal_attainment_note: "Work quality is high (all gates green at phase head 904d98ff, zero product bytes, ledgers sealed/append-only), but the goal-backward outcome is not met and the sealed negative diagnosis is invalidated by an instrument grading defect (see gap 2)."
covered_files:
  - .github/workflows/ci.yml
  - .github/workflows/d89-proof.yml
  - .planning/phases/165-d89-01-ci-restore-readiness/165-01-PLAN.md
  - .planning/phases/165-d89-01-ci-restore-readiness/165-01-SUMMARY.md
  - .planning/phases/165-d89-01-ci-restore-readiness/165-02-PLAN.md
  - .planning/phases/165-d89-01-ci-restore-readiness/165-02-SUMMARY.md
  - .planning/phases/165-d89-01-ci-restore-readiness/165-03-PLAN.md
  - .planning/phases/165-d89-01-ci-restore-readiness/165-03-SUMMARY.md
  - .planning/phases/165-d89-01-ci-restore-readiness/165-04-PLAN.md
  - .planning/phases/165-d89-01-ci-restore-readiness/165-04-SUMMARY.md
  - .planning/phases/165-d89-01-ci-restore-readiness/165-DIAGNOSIS.md
  - .planning/phases/165-d89-01-ci-restore-readiness/diagnostics/capacity.mjs
  - .planning/phases/165-d89-01-ci-restore-readiness/diagnostics/d89-preload.mjs
  - .planning/phases/165-d89-01-ci-restore-readiness/diagnostics/driver.mjs
  - .planning/phases/165-d89-01-ci-restore-readiness/diagnostics/driver.test.mjs
  - .planning/phases/165-d89-01-ci-restore-readiness/diagnostics/manifest.json
  - .planning/phases/165-d89-01-ci-restore-readiness/evidence/165-EVIDENCE-MANIFEST.jsonl
covered_digest: "v2:sha256:a09769940bc49f5c9e0e05c40bc36d44f70ed0f55062f4fbd22539d521646c59"
behavior_unverified: 2
overrides_applied: 0
gaps:
  - truth: "ENV-01 / roadmap SC1: the restore-instance pollDb timeout is diagnosed at a discriminating cause and SC1 is finally met at the real seam (and SC2/SC3/SC4 follow: correction, matched A/B, 20/20 proof, trigger retired by fix)"
    status: failed
    reason: "No qualifying full+repairedSeamPass ci-dispatch bundle was credited (sealed verdict indistinguishable-with-this-bundle), so no correction, no A/B and no proof batch ran. SC1–SC4 are OPEN in ROADMAP/REQUIREMENTS. The designed honest branch was taken and owner-accepted ('carry OPEN'), but the goal outcome is not delivered."
    artifacts:
      - path: ".planning/phases/165-d89-01-ci-restore-readiness/165-DIAGNOSIS.md"
        issue: "Sealed verdict is indistinguishable-with-this-bundle; GATE CLOSED; no cause named."
      - path: ".planning/phases/165-d89-01-ci-restore-readiness/evidence/d89-attempts.jsonl"
        issue: "budget-exhausted row (sc1Status OPEN), no-correction-authorized (SC2 OPEN), ab-not-authorized (SC3 OPEN), 2 launch-refused rows, release-sequencing deferred. Zero fix-green/proof-slot/retirement rows."
    missing:
      - "A qualifying (or honestly re-adjudicated) full + repairedSeamPass:true instance-seam bundle at venue ci-dispatch"
      - "A diagnosis-gated correction at the identified cause (or a decision-based retirement, which does NOT satisfy 'fixed')"
      - "Matched A/B in a real CI venue (SC3)"
      - "20/20 first-attempt proof slots + sealed 165-PROOF.md + retirement evidence (SC4)"

  - truth: "Every live bundle is graded by the carried classifier and a PRESENT-null row is full-grade, not a missing field (165-01 must-have; SC1's grading premise)"
    status: failed
    reason: "Proven live-shape defect: test/restore-instance.test.mjs emits `journal_mode` as an OBJECT (`raw.prepare('pragma journal_mode').get()` -> {journal_mode:'wal'}), but legIsFull() requires `typeof leg.journal_mode === 'string'` (driver.mjs:585). Therefore NO live bundle can ever grade `full` -> repairedSeamPass is always false -> qualify --stage red can never credit anything. All six local hunt raw bundles (D89H-01..06) are complete instance-seam, pre_restore, present-null, zero-error bundles that the classifier wrongly grades `degraded`. D89W-05 (the one real CI red) has the identical summary leg shape. The fixture that 'pins' present-null-as-full uses a synthetic string journal_mode (driver.test.mjs:33,41,91-92), so the unit test passes on a shape the production path never emits."
    artifacts:
      - path: ".planning/phases/165-d89-01-ci-restore-readiness/diagnostics/driver.mjs"
        issue: "legIsFull() line 585 requires string journal_mode; classifyD89Capture() lines 620-635 therefore always returns degraded/repairedSeamPass:false for live bundles."
      - path: ".planning/phases/165-d89-01-ci-restore-readiness/diagnostics/driver.test.mjs"
        issue: "Fixtures use journal_mode:'wal' (string), never the live object shape -> misleading pin."
      - path: "test/restore-instance.test.mjs"
        issue: "Lines 477 and 527 emit journal_mode as an object (unchanged since 14561c3a/40d7655a; not introduced by this phase, but never validated against the classifier)."
    missing:
      - "Align legIsFull with the live bundle shape (accept the {journal_mode} object or normalize `.journal_mode`) or make the bundle emit a string — then re-grade the captured bundles"
      - "Add a fixture built from a REAL captured bundle (object journal_mode) so the pin exercises the production shape"
      - "Re-adjudicate D89W-05 after the fix (see gap 3 for the missing raw)"

  - truth: "SC1's basis is mechanical and the sealed verdict is falsifiable (165-03 must-have; the note must rest on an auditable bundle)"
    status: failed
    reason: "The CI artifact allowlist in ci.yml uploads only report.json, events-preload.jsonl, capacity.jsonl and driver-stdout.log — NOT the test stdout/TAP that carries the bundle JSON. capture ci parses the bundle in memory and writes only the classifier summary; the raw bundle/payload is never persisted (driver.mjs:1451-1502). So D89W-05's leg internals cannot be re-adjudicated from committed evidence, and the sealed note's central negative claim ('no full bundle exists') rests on a summary produced by the defective classifier (gap 2). The note also states the degraded surface 'does not carry checkpoint or journal-mode values' — the raw local bundles DO carry them; the summary discards them."
    artifacts:
      - path: ".github/workflows/ci.yml"
        issue: "d89-diagnosis artifact `path:` allowlist omits the test stdout/TAP and the parsed bundle."
      - path: ".planning/phases/165-d89-01-ci-restore-readiness/diagnostics/driver.mjs"
        issue: "capture ci (lines 1451-1502) keeps bundle.bundle only in memory; report.json stores classification only."
      - path: ".planning/phases/165-d89-01-ci-restore-readiness/evidence/ci/48146345960/report.json"
        issue: "Only the classifier summary survives; raw legs unrecoverable."
    missing:
      - "Persist the raw bundle (payload + rawLine) into report.json (redaction-asserted) and/or upload the test stdout/TAP"
      - "Re-adjudicate D89W-05 against the corrected classifier before any 'budget exhausted' conclusion is reused"

  - truth: "165-04 proof-path mechanisms exist and gate the outcome: seal-candidate copies one literal candidateSha; qualify --stage proof declares 20/20 (exactly twenty rows, one candidateSha, zero non-zero exits); retirement-evidence cites the batch"
    status: failed
    reason: "None of these mechanisms is implemented. driver.mjs has no `seal-candidate` verb (0 occurrences), `qualify` accepts only --stage red|green (no proof stage), there is no retirement-evidence writer and no PG-contrast verb. The plan's own key link 'qualify --stage proof is the only thing that can declare 20/20' is therefore not real. This is consistent with the designed BLOCKED (the batch never ran), but the phase's promised capability is absent, so a future candidate cannot be qualified without completing the tooling."
    artifacts:
      - path: ".planning/phases/165-d89-01-ci-restore-readiness/diagnostics/driver.mjs"
        issue: "Missing verbs/stages: seal-candidate, qualify --stage proof, contrast/PG batch, retirement-evidence."
    missing:
      - "Implement seal-candidate (copy fix-green.candidateSha, refuse non-.planning drift) and qualify --stage proof (20 rows / one SHA / zero non-zero exits / named-case executed)"
      - "Implement the PG contrast batch + retirement-evidence writer before Phase 167 can claim SC4/QUAL-02"

deferred: # addressed in a later phase's goal/SC — informational, not actionable here
  - truth: "The D89-01 sealed reopening trigger is retired by an owner decision recorded in the ledger (D89-01 retirement; distinct from retiring it BY FIX)"
    addressed_in: "Phase 167"
    evidence: "Phase 167 SC4: 'The WAL-02 standing watch and D89-01 sealed trigger are retired by an owner decision recorded in the ledger'"
  - truth: "Release tagging / version bump for the session"
    addressed_in: "Orchestrator (post-phase)"
    evidence: "165-04 deferred the release inside the plan; the orchestrator subsequently shipped v3.25.0 (e1f77e98) — see Anti-Patterns/Info. Not a phase gap."
behavior_unverified_items:
  - truth: "The candidateSha is one literal end to end and seal-candidate copies (never re-derives) it, refusing any non-.planning drift to HEAD"
    test: "Run seal-candidate against a fix-green row whose candidateSha differs from HEAD, then against one that matches"
    expected: "Refusal on drift; a single candidate row whose candidateSha equals fix-green's githubSha; no HEAD re-derivation"
    why_human: "The verb is unimplemented and no candidate ever existed, so no test or run exercises the invariant"
  - truth: "The PG contrast DSN is env-only and never printed; artifacts/harness output are grep-free of it before the record is sealed"
    test: "Run one PG contrast with a canary DSN and grep every produced artifact + stdout for the canary"
    expected: "Zero occurrences of the DSN outside the child env"
    why_human: "No contrast batch ran (no candidate), so the redaction path was never exercised"
---

# Phase 165: D89-01 CI Restore Readiness — Verification Report

**Phase Goal (ROADMAP):** The restore-instance pollDb timeout under CI load is fixed at the identified cause — SC1 finally met at the real restore-instance seam under representative CI load, retiring the sealed reopening trigger by fix.
**Verified:** 2026-12-08T21:17:29Z (HEAD `e1f77e98`; phase head `904d98ff`)
**Status:** `gaps_found` — phase mechanics complete and honest, goal not achieved
**Re-verification:** No — initial verification

## Verdict in one paragraph

Every mechanical gate is green and every ledger is sealed/append-only: the diagnostics rig, the dispatch-only CI venue, the six-dispatch/six-hunt campaign, the sealed `165-DIAGNOSIS.md` (`fbf0c7bd…`, verdict `indistinguishable-with-this-bundle`), and the two designed BLOCKED branch rows are all real, substantive and internally consistent. The phase also took exactly the branches its own plans and the owner mandated. **But the goal was not delivered (ENV-01 SC1–SC4 OPEN), and — the finding that changes the recommendation — the negative diagnosis that justifies "carry OPEN" is not evidentially sound: the carried classifier requires `journal_mode` to be a string while every live bundle emits an object, so no live bundle can ever grade `full`. The campaign was structurally incapable of crediting even a perfect CI capture, and the one real CI red (D89W-05) has the exact summary shape of the six local bundles that are provably complete-but-mis-graded.** Extending the watch budget (owner option 1) would reproduce the same false negative. The fix must first repair the leg-grading shape and retain the raw bundle.

## Goal Achievement

### Roadmap contract (non-negotiable)

| # | Roadmap Success Criterion | Status | Evidence |
|---|---|---|---|
| R1 | Diagnosis against the unchanged baseline first — capacity/quota/scratch/runner conditions measured, discriminating timeout joined to the actual restore-instance seam (not sibling, not early boot) | ✗ FAILED | Capacity measured (26 rows, join OK) and topology instance-seam/pre_restore confirmed (H-E excluded), but no discriminating cause: 5 of 6 hypotheses not distinguishable, and the "no qualifying bundle" premise is invalidated by the classification defect (gap 2). |
| R2 | The correction lands at the identified cause; `pollDb` deadlines/predicates preserved, not relaxed | ✗ FAILED | No correction byte landed (by design); contract preserved (3/0 + 1/2) but no cause was identified. |
| R3 | If provisioning causal, codified in the actual CI job with a demonstrated matched A/B; D89 not conflated with WAL | ✗ FAILED | No A/B (`ab-not-authorized`, SC3 OPEN). WAL separation holds. |
| R4 | SC1 met under representative CI load with 20/20 first-attempt proof slots; no new watch replaces the fix | ✗ FAILED | Zero proof slots spent; `qualification.jsonl` absent; no `165-PROOF.md`; trigger not retired. |

### Plan-level must-haves — 165-01 (diagnostics rig)

| # | Truth | Status | Evidence |
|---|---|---|---|
| 1 | Rig runs end-to-end on ONE real local slot: intent/raw/outcome chain, both preload roles, capacity bracket, classification | ✓ VERIFIED | D89-TRACER-01 raw dir on disk; preload roles 10 reader / 56 writer; capacity rows; watch-intent→raw→outcome chain. |
| 2 | Every bundle graded by carried classifyD89Capture; a PRESENT-null row is full-grade, pinned by fixtures | ✗ FAILED | Live bundle D89H-05 (row null, no `error`, errors [], checkpoint object) grades `degraded` because `journal_mode` is an object and `legIsFull` demands a string. Fixture pins a synthetic string. **See gap 2.** |
| 3 | Gate vocabulary self-proving: controls spawn-free, contract 60000=3/0 & tick40=1/2, anchor byte-identical at HEAD | ✓ VERIFIED | `CONTROLS_OK spawns=0 campaignRows=0 negatives=6`; `CONTRACT_OK 3/0 + 1/2`; test file unchanged in phase diff. (Anchor identity now drifts only on package.json/lock — post-phase release, see Info.) |
| 4 | Capacity premise measured per slot, timestamped, joins by wall-clock | ✓ VERIFIED | `AUDIT_CAPTURE_OK outcomes=13 capacityRows=26 requireJoin=true requireClassified=true`. |
| 5 | Budget predeclared in sealed manifest BEFORE first launch; never extended mid-plan | ✓ VERIFIED | manifest frozen 18:18:26Z (budgets 6/6/18/20/6) before tracer 18:23; `AUDIT_BUDGET_OK 6/6/18/20/6`; no extension row. |
| 6 | A broken/absent observer cannot break an attempt (inert, value-transparent, rethrows) | ✓ VERIFIED | `SELFTEST_OK preload gateClosed=3 observerThrow=rethrown`; D89W-05 captured both roles under real load. |
| 7 | Predicate allowlist pinned (3 instance-seam predicates; sibling rejected) with a fixture per variant | ✓ VERIFIED | `SELFTEST_OK classify fixtures=7`; `driver.test.mjs` 9/9 pass; sibling fixture. |

### Plan-level must-haves — 165-02 (CI venue + watch campaign)

| # | Truth | Status | Evidence |
|---|---|---|---|
| 8 | Dispatch-only CI job runs the named case inside a full suite on the real runner; inert on push/PR/tag | ✓ VERIFIED | `ci.yml` `d89-diagnosis` with `if: github.event_name == 'workflow_dispatch'`; 6 real runs; D89W-05 named case seen+failed (3413 executed). |
| 9 | Ordinary `build` job carries ZERO instrumentation | ✓ VERIFIED | `AUDIT_CI_OK buildUninstrumented=true`. |
| 10 | `ci.yml` edit disclosed as `allowlist-deviation` row BEFORE the edit | ✓ VERIFIED | Allowlist-deviation row present in append-only ledger ahead of the campaign rows. |
| 11 | 20-slot proof matrix in its own dispatch-only workflow, zero other triggers | ✓ VERIFIED | `d89-proof.yml` has exactly 20 numeric slots and `on: workflow_dispatch: {}` only. |
| 12 | Every dispatch's free `ci-build` observation carries the stage and can never read as green/D89-red | ✓ VERIFIED (with note) | 6 rows, each `build` = failure at `failedStep:"Run npm run lint"` + explicit note. The literal `stage` key is absent (encoded in `jobs[].failedStep`) and `slotId` is duplicated — see Warning W1. |
| 13 | Parallel local hunt on declared profiles; every hunt row stamped venue local | ✓ VERIFIED | 6 `hunt-outcome` rows venue local, all degraded/named-failed; D89H-05 `concurrencyMaterialized:false` disclosed. |
| 14 | Campaign budget-bounded; exhaustion → `budget-exhausted` row records SC1 OPEN and escalates BLOCKED | ✓ VERIFIED | Row present (sc1Status OPEN, 6/6); phase recorded BLOCKED. |
| 15 | A red is credited only via `qualify --stage red` on full+repairedSeamPass ci-dispatch | ✓ VERIFIED | Gate implemented as specified — but unsatisfiable in practice due to gap 2 (recorded there). |

### Plan-level must-haves — 165-03 (seal + gated branches)

| # | Truth | Status | Evidence |
|---|---|---|---|
| 16 | `165-DIAGNOSIS.md` sealed as manifest LINE 1, `sealedKind: diagnosis`, sha256 of exact bytes | ✓ VERIFIED | Manifest line 1 seal `fbf0c7bd…`; `DIAGNOSIS_AUDIT_OK`. |
| 17 | SC1 basis mechanical: `Bundle ref:` resolves to exactly one row; causal verdict refused without a full bundle | ✓ VERIFIED | `audit diagnosis --require-full-bundle` OK; ref `budget-exhausted`; a degraded/local/no-bundle ref cannot authorise a causal verdict. |
| 18 | Per-hypothesis H-A…H-F table states discriminator + observed value, incl. honest "not distinguishable" | ✓ VERIFIED | Table present, H-E excluded, H-F `partially`, H-A/B/D not distinguishable. (The table's per-row honesty holds; the *mechanism inference* drawn from it is unsound — gap 2/3.) |
| 19 | Verdict is one of three falsifiable values; audit refuses a note without one | ✓ VERIFIED | `indistinguishable-with-this-bundle` in vocabulary; audit enforces. |
| 20 | No correction byte before the seal | ✓ VERIFIED | Phase diff has zero product/test bytes; only two workflow files. |
| 21 | The correction lands at the identified cause and nowhere else | ✗ FAILED | No cause, no correction (designed refusal). |
| 22 | Poll contract survives: 60000=3 instance/0 routes, tick40=1 instance/2 routes; no relaxation | ✓ VERIFIED | `CONTRACT_OK` both lines; `test/restore-instance.test.mjs` byte-identical. |
| 23 | SC3 demonstrated: matched A/B in a real CI venue that reaches `npm test` | ✗ FAILED | No A/B; `ab-not-authorized` (SC3 OPEN). |
| 24 | D89 never conflated with WAL: no shared ledger, no borrowed evidence | ✓ VERIFIED | Zero WAL-ledger references in the D89 ledgers; `qualification.jsonl` absent so no transfer. |

### Plan-level must-haves — 165-04 (proof + release)

| # | Truth | Status | Evidence |
|---|---|---|---|
| 25 | SC4 met: exactly 20 fresh first-attempt proof slots on one candidateSha, zero reds, enforced by qualify | ✗ FAILED | 0 slots; `qualification.jsonl` absent; `qualify --stage proof` does not exist (gap 4). |
| 26 | candidateSha one literal end-to-end; seal-candidate copies (never re-derives) it and refuses drift | ⚠️ PRESENT_BEHAVIOR_UNVERIFIED | Documented design only; no `seal-candidate` verb exists and no candidate was ever sealed. |
| 27 | Proof slots run observer-free on shipped bytes | ✓ VERIFIED (venue invariant) | `AUDIT_CI_OK proofInert=true proofObserverFree=true`; `d89-proof.yml` has no GSD_165_*/NODE_OPTIONS/preload. Execution unexercised (see gap 1). |
| 28 | A proof slot counts only when the named case actually executed (skip/no-match is its own class) | ✓ VERIFIED (implementation) | `capture --proof` classifies `named-case-absent` (driver.mjs:1678) and refuses trace env/slot >20. Aggregate 20/20 gate absent — see gap 4. |
| 29 | D-02 dual-engine: 20 SQLite proof slots + Docker-PG contrast batch on the restore family | ✗ FAILED | No contrast batch (6/6 PG runs unspent). |
| 30 | D-01 local Docker PG acquired as the closing act | ✗ FAILED | No container run; no contrast rows. |
| 31 | PG contrast DSN env-only, never printed; artifacts grep-free before seal | ⚠️ PRESENT_BEHAVIOR_UNVERIFIED | `assertRedacted` exists but no contrast ran; redaction never exercised. |
| 32 | Reopening trigger retired BY EVIDENCE (row cites trigger, candidateSha, batch id; closure deferred to 167) | ✗ FAILED | No retirement row, no batch. |
| 33 | Release bump sequenced, not smuggled (only after seal-proof + gates; separate task) | ✓ VERIFIED (in-plan) | `release-sequencing` row `status:"deferred"`; no bump/tag inside the plan; tree untouched. The orchestrator's post-phase v3.25.0 is outside the plan — see Info. |

**Score:** 24/37 truths verified (2 present, behavior-unverified; 11 failed).
Verified = 0 roadmap + 6 (165-01) + 8 (165-02) + 7 (165-03) + 3 (165-04). PBU = 2. FAILED = 4 + 1 + 0 + 2 + 4 = 11.

### Deferred Items

| # | Item | Addressed In | Evidence |
|---|------|-------------|----------|
| 1 | D89-01 sealed reopening trigger retired by **owner decision** (not by fix) | Phase 167 | Phase 167 SC4 names exactly this |
| 2 | Release tagging/version bump | Orchestrator (done) | 165-04 deferred it; orchestrator shipped v3.25.0 (e1f77e98) |

> **The fix itself is NOT deferred** — Phase 166's goal (hardening/DEBT) does not cover D89-01, and Phase 167 *assumes* every scoped item is `fixed`. Therefore SC1/SC2/SC3 and the SC4 proof remain genuine carried gaps, not later-phase work.

### Required Artifacts

| Artifact | Expected | Status | Details |
|---|---|---|---|
| `diagnostics/driver.mjs` | Sealed driver, verb surface | ✓ EXISTS + SUBSTANTIVE | 110 KB; sha256 matches manifest (`bdb4cb54…`); all exercised verbs work. Missing 165-04 positive-path verbs (gap 4). |
| `diagnostics/d89-preload.mjs` | Inert `--import` observer | ✓ EXISTS + SUBSTANTIVE | Gate-closed selftest 3/3; both roles captured. |
| `diagnostics/capacity.mjs` | Capacity sampler | ✓ EXISTS + SUBSTANTIVE | 26 joined rows. |
| `diagnostics/driver.test.mjs` | Classifier pin | ✗ MISLEADING PIN | 9/9 pass but fixtures use a string `journal_mode` the production path never emits (gap 2). |
| `diagnostics/manifest.json` | Sealed budget/anchor/identities | ✓ EXISTS + SUBSTANTIVE | Anchor 0ecb2007, budgets 6/6/18/20/6, 11 protected identities. |
| `evidence/d89-attempts.jsonl` | Append-only campaign ledger | ✓ EXISTS + SUBSTANTIVE | 68 rows, 15 kinds; all branch rows present. |
| `evidence/capacity.jsonl` | Capacity rows | ✓ EXISTS + SUBSTANTIVE | 26 rows (12 ci-dispatch + 14 prefixed). |
| `evidence/165-EVIDENCE-MANIFEST.jsonl` | Diagnosis seal (line 1) | ✓ EXISTS + SUBSTANTIVE | 1 seal, sha matches note. |
| `165-DIAGNOSIS.md` | Sealed gate note | ✓ EXISTS + SUBSTANTIVE | 6 sections, verdict, footer evidence; central inference unsound (gaps 2–3). |
| `.github/workflows/ci.yml` | `d89-diagnosis` job | ✓ EXISTS + WIRED | Dispatch-gated; 6 real runs. Artifact allowlist omits raw bundle (gap 3). |
| `.github/workflows/d89-proof.yml` | 20-slot inert matrix | ✓ EXISTS + WIRED | 20 slots; dispatch-only; observer-free. Never dispatched (by design). |
| `evidence/ci/{6 runs}/` | CI run records | ✓ EXISTS + SUBSTANTIVE | Each with report/preload/capacity/stdout; D89W-05 1.5 MB preload. |
| `evidence/raw/D89H-01..06/` + tracer | Hunt raw outputs | ✓ EXISTS + SUBSTANTIVE | Full TAP + bundle JSON retained locally (the proof for gap 2). |
| `165-PROOF.md` | Sealed proof record | ✗ MISSING (designed) | No candidate → no proof record. |
| `evidence/qualification.jsonl` | 20 proof-slot rows | ✗ MISSING (designed) | 20/20 slots untouched. |

### Key Link Verification

| From | To | Via | Status | Details |
|---|---|---|---|---|
| manifest.driverSha256 | driver.mjs bytes | reseal + preflight | ✓ WIRED | Recomputed sha == manifest. |
| diagnosis note bytes | manifest line 1 | `seal-diagnosis` / audit | ✓ WIRED | `DIAGNOSIS_AUDIT_OK seal=fbf0c7bd…`. |
| preload env gate | both processes | `test/helpers/server.mjs` env merge | ✓ WIRED | Both writer + reader rows in D89W-05 and tracer. |
| capacity rows | bundle wall-clock | `audit capture --require-join` | ✓ WIRED | 26 rows join, all classified. |
| test-emitted bundle | classifier | `parseD89Bundle` → `classifyD89Capture` | ✗ BROKEN AT SHAPE | Live `journal_mode` object vs classifier string (gap 2). |
| classifier summary | report.json / ledger | `capture ci` | ⚠️ PARTIAL | Summary persisted; raw bundle/payload discarded (gap 3). |
| `qualify --stage proof` | 20/20 declaration | — | ✗ NOT IMPLEMENTED | Verb lacks the proof stage (gap 4). |
| fix-green.candidateSha | ab-arm/proof rows | seal-candidate → proof-slot | ✗ NOT IMPLEMENTED | No `seal-candidate`; chain never exercised. |

### Data-Flow Trace (Level 4)

| Artifact | Data Variable | Source | Produces Real Data | Status |
|---|---|---|---|---|
| `evidence/ci/48146345960/events-preload.jsonl` | preload events | live `DatabaseSync` tap | Yes (17,659 events; 1,491 polled-id reads, all `hasRow:false`, all `err:null`) | ✓ FLOWING |
| `evidence/capacity.jsonl` | capacity rows | live sampler | Yes (real ext4 free bytes ≈ 92.9 GB, inodes 17.6 M) | ✓ FLOWING |
| `report.json` | `classification` | test-emitted bundle parsed in memory | Yes, but raw body discarded; legs not recoverable | ⚠️ SUMMARY-ONLY (gap 3) |
| `165-DIAGNOSIS.md` | `Bundle ref:` | `budget-exhausted` ledger row | Yes (row exists) — but the row's premise ("zero qualifying bundles") is guaranteed by the classifier defect | ⚠️ PREMISE UNSOUND (gap 2) |
| `d89-proof.yml` slots | proof rows | — | None (never dispatched) | ✗ DISCONNECTED (designed) |

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
|---|---|---|---|
| Sealed diagnosis audit | `driver.mjs audit diagnosis --require-gated --require-sections signature,chronology,hypothesis,mechanism,non-borrowing,budget --require-mechanism-verdict --budget-check --require-full-bundle` | `DIAGNOSIS_AUDIT_OK seal=fbf0c7bd… verdict=indistinguishable-with-this-bundle gates=165-04` | ✓ PASS |
| CI instrument guard | `driver.mjs audit ci --require-build-uninstrumented --require-proof-workflow-inert --require-proof-observer-free` | `AUDIT_CI_OK buildUninstrumented=true proofInert=true proofObserverFree=true` | ✓ PASS |
| Budget declaration | `driver.mjs audit budget --require-declaration` | `AUDIT_BUDGET_OK 6/6/18/20/6` | ✓ PASS |
| Capture join | `driver.mjs audit capture --require-join --require-classified` | `AUDIT_CAPTURE_OK outcomes=13 capacityRows=26` | ✓ PASS |
| Classifier fixtures | `driver.mjs selftest classify` / `node --test driver.test.mjs` | `SELFTEST_OK fixtures=7`; 9/9 pass | ✓ PASS (but see misleading-pin finding) |
| Observer controls | `driver.mjs selftest preload` / `controls` | `gateClosed=3 observerThrow=rethrown`; `CONTROLS_OK spawns=0` | ✓ PASS |
| Contract invariants | `driver.mjs audit contract` | `3/0` + `1/2` OK; identity drift on package.json/lock at HEAD (post-release) | ✓ PASS at phase head / ⚠️ at HEAD |
| Anchor integrity | `driver.mjs audit anchor` | `AUDIT_ANCHOR_PROBLEM anchor-diff-nonempty:package.json,package-lock.json` | ⚠️ post-phase release (see Info) |
| Release identity | `node --test test/release-identity.test.mjs` | 2/2 pass at HEAD (was RED at phase head: pkg 3.24.7 / lock 3.24.5 / CHANGELOG 3.24.5) | ✓ PASS at HEAD |
| **Live-shaped bundle grading (probe)** | Parse `evidence/raw/D89H-05/stdout.tap` bundle and classify | Both legs `row:null`, no `error`, `errors:[]`, `journal_mode:{"journal_mode":"wal"}` → classifier returns `degraded / repairedSeamPass:false` | ✗ **FAIL — gap 2** |

### Probe Execution

N/A — no `scripts/*/tests/probe-*.sh` exists and no probe is declared in the plans. The phase's evidence is exercised through the driver verbs above.

### Test Quality Audit

| Test File | Linked Req | Active | Skipped | Circular | Assertion Level | Verdict |
|---|---|---|---|---|---|---|
| `diagnostics/driver.test.mjs` | ENV-01 (grading) | 9 | 0 | No | Value/behavioral | ✗ MISLEADING: fixtures supply `journal_mode:'wal'` string, production emits an object → the pin proves a shape that never occurs live |
| `test/restore-identity.test.mjs` | release identity | 2 | 0 | No | Value | ✓ PASS at HEAD |

**Disabled tests on requirements:** 0.
**Circular patterns:** 0 (no capture-writes-fixture).
**Misleading assertions:** 1 → this is the mechanism behind gap 2 (treated as blocking because it is the only proof of the grading premise).

### Prohibitions (judgment-tier)

| Prohibition | Verdict | Evidence |
|---|---|---|
| Never mask the timeout (no raised timeoutMs/predicate/--test-timeout/skip/retry) | ✓ HELD | `CONTRACT_OK 3/0 + 1/2`; test file byte-identical. |
| Never present a local observation as CI | ✓ HELD | Hunt rows venue `local`; `import-ci` rows are real GitHub runs; D89W-05 attest carries run id/job/sha. |
| Never let the instrument perturb/trigger the failure | ✓ HELD | Controls spawn-free (0); observer inert; both roles captured without altering returns. |
| Never conflate D89 with WAL | ✓ HELD | No WAL-ledger refs; separate ledger; no proof transfer. |
| Never pre-commit the mechanism | ✓ HELD | Zero correction bytes before/after the seal. |
| Never retry/substitute/transfer a proof slot | ✓ HELD (vacuous) | Zero proof rows exist. |

### Requirements Coverage

| Requirement | Source Plans | Description | Status | Evidence |
|---|---|---|---|---|
| **ENV-01** | 165-01..04 | D89-01 fixed at the identified cause | ✗ **BLOCKED / CARRIED OPEN** | Sealed verdict `indistinguishable-with-this-bundle`; SC1–SC4 OPEN; no correction/A-B/proof. Additionally the negative verdict is unsound (gap 2) and its raw basis was not retained (gap 3). |

**Orphans:** none — all four plans declare ENV-01; REQUIREMENTS.md maps ENV-01 to Phase 165 only.

### Decision Coverage

| Decision | Honored? | Evidence |
|---|---|---|
| D-03 local hunt + CI capture, both venues joined | ✓ | 6 hunts + 6 dispatches; CI judged separately. |
| D-04 dispatch-only watch job; push/PR untouched | ✓ | `if: workflow_dispatch`; build uninstrumented. |
| D-05 evidence-first, correction form deferred | ✓ | No policy form pre-committed; no correction. |
| D-06 watch + hunt; induction only at exhaustion w/ owner auth | ✓ | No induction; owner not authorising; budget-exhausted surfaced. |
| D-07 fail-first gating: bundle before correction | ✓ | Seal precedes any edit; zero correction bytes. |
| D-01 real Docker PG acquired | ✗ not exercised | No contrast batch (no candidate). |
| D-02 dual-engine scope | ✗ not exercised | 0/6 PG contrast runs. |

### Anti-Patterns Found

| File / Area | Pattern | Severity | Impact |
|---|---|---|---|
| `diagnostics/driver.mjs:585` vs `test/restore-instance.test.mjs:477,527` | `typeof journal_mode === 'string'` vs live object emission | 🛑 Blocker | No live bundle can grade `full`; SC1 can never be credited (gap 2). |
| `diagnostics/driver.test.mjs:33,41,91-92` | Fixture shape ≠ production shape (present-null pinned with a string) | 🛑 Blocker | The passing test masks the above. |
| `.github/workflows/ci.yml` artifact allowlist + `driver.mjs:1451-1502` | Raw bundle parsed in memory, never persisted/uploaded | 🛑 Blocker | D89W-05 cannot be re-adjudicated (gap 3). |
| `diagnostics/driver.mjs` | `seal-candidate`, `qualify --stage proof`, PG contrast, retirement writer absent | 🛑 Blocker | Carried capability missing (gap 4). |
| `evidence/d89-attempts.jsonl` (ci-build rows) | No literal `stage` key (stage in `jobs[].failedStep`); `slotId` = `"D89W-01\nD89W-01"` | ⚠️ Warning | Data hygiene; no gate consumes these fields. |
| `eslint.config.js` (ignores only `dist/`, `playwright-report/`) | `.planning/**/*.mjs` linted under browser globals; 10 errors in this phase's diagnostics alone; `npm run lint` red | ⚠️ Warning | `build` job dies at lint and never reaches `npm test`. Pre-existing config defect + the phase's declared contribution (flagged assumption NEW-DIAGNOSTICS-MJS-ARE-LINTED). Carried to Phase 167 QUAL-01. |
| `.planning/WINDOWS.md` rows 16–18 | Table row 16 says `resolved`; the fenced JSON says `status:"open"`, `resolved_at:null` | ⚠️ Warning | Pre-existing (Phase 163); already in `deferred-items.md`; out of phase scope. |
| HEAD `e1f77e98` vs phase head `904d98ff` | Post-phase release v3.25.0 bumps package.json/lock → `audit contract`/`audit anchor` now report `identity-seal-mismatch` + `anchor-diff-nonempty` on package.json/package-lock.json | ℹ️ Info | Expected per 165-04's release handoff; the phase's "all gates green" is valid at its own head, not at shipped HEAD. Note the release was tagged (minor bump) on a carried-OPEN state with no fix candidate — honest in CHANGELOG, but contrary to 165-04's in-plan "release only after seal-proof" sequencing. |
| Phase head `904d98ff` | Release-identity test RED (pkg 3.24.7 / lock 3.24.5 / CHANGELOG 3.24.5) | ℹ️ Info | Pre-existing drift recorded by 165-04; healed by e1f77e98 (2/2 pass now). Not phase-caused. |
| `D89H-05` | concurrency profile not materialized (`--test-concurrency` in sealed script) | ℹ️ Info | Disclosed honestly; not faked. |

### Human Verification Required

**Infrastructure/foundation phase — no user-facing elements.** UAT is N/A. The items below are an **escalation gate**, not visual UX:

1. **Disposition of ENV-01 (owner).** Choose: (a) extend the watch budget — **only after** fixing the `journal_mode` grading mismatch and raw-bundle retention, otherwise the extension reproduces the same false negative; (b) authorise an induced capture (D-06, explicit authorisation); (c) carry the gap into a dedicated phase that first repairs the instrument and then re-adjudicates D89W-05.
2. **Re-adjudication of D89W-05.** With the raw CI bundle discarded, confirm via a re-capture (1 dispatch, owner-approved) whether its legs are the same complete present-null shape as D89H-01..06; if so, SC1's fail-first evidence may already exist.
3. **SC1 interpretation.** Confirm the flagged assumption that "representative CI load" = full-suite on a real GitHub runner (the plans require the verifier to treat this as human_needed, not a silent pass).

### Gaps Summary

The phase executed its designed honest branches cleanly and left a genuinely valuable instrument (dispatch-only CI venue, inert observer, sealed budget, append-only ledgers). **However, the phase goal — "the timeout is fixed at the identified cause, SC1 met, trigger retired by fix" — was not achieved, and the evidence base that justifies carrying it OPEN is itself unsound.** A one-line type mismatch in the carried classifier (`legIsFull` demands a string `journal_mode`; the committed test emits an object) means *no live bundle can ever grade `full`*; the six local raw bundles that are provably complete instance-seam present-null captures were mis-graded `degraded`, and the one real CI red (D89W-05) has the same summary shape but its raw body was never uploaded. So "budget exhausted with no qualifying bundle" is an artifact of the instrument, not an observation of the seam. The correct next step is not "spend more dispatches" but "fix the grading predicate, retain the raw bundle, re-grade the existing captures" — then decide whether the fix lands in a new phase or the trigger is retired by owner decision in Phase 167.

---

_Verified: 2026-12-08T21:17:29Z_
_Verifier: gsd-verifier_
---

## Gap-closure disposition (2026-12-09, owner-authorized)

The gaps listed above were closed by plans 165-05 and 165-06 (`gap_closure: true`):

- **Gap 1 (re-adjudication): CLOSED** — Amendment 1 appended to the sealed diagnosis
  (append-only, prefix-byte proven; resealed `591e8eb2…` as `sealedKind: "amendment"`,
  original `fbf0c7bd…` seal intact), citing the fixed-classifier mechanical re-grade
  (`evidence/regrade/REG-D89H-01..06.json`: all six retained bundles grade `full` +
  `repairedSeamPass:true` at `venue: local`; D89W-05 `not re-gradeable` — parsed payload
  not retained at capture time).
- **Gaps 2+3 (SC1 credit path / retention): CLOSED with an HONEST NEGATIVE** — retention
  made structural (`capture ci` persists bundle + raw TAP; `import-ci --recapture` re-derives
  the grade from retained bytes) and the single owner-authorized D89R-01 re-capture spent
  exactly once (run 48244914334, `workflow_dispatch`, headSha-matched). Retention SUCCEEDED
  (TAP committed, sha-pinned); the named D89 case **passed on the real CI runner** →
  `grade: no-bundle / named-case-not-failing`, no bundle emitted, SC1 not credited. One
  `recapture-retention-failure` row records the burned slot; no `recapture-import`, no red
  `qualify-verdict`; budget sealed at 6/6/18/20/6.

**Phase outcome:** closed **carried-OPEN** by owner decision (2026-12-09). SC1–SC4 remain
OPEN under `reopenTriggerD89`. Gap-4 truths (proof slots / PG contrast / retirement writer)
are explicitly deferred to Phase 167 QUAL-01/QUAL-02 (see `deferred-items.md`). The
`gaps_found` verdict above is therefore **dispositioned** — do not re-run
`/gsd-plan-phase 165 --gaps`; the gap-closure cycle is complete.
