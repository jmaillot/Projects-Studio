---
phase: 156-restore-lock-outbox-chase-two-independent-proofs
verified: 2026-12-06T19:26:17Z
status: human_needed
score: 13/13 must-haves verified
covered_files:
  - .planning/phases/156-restore-lock-outbox-chase-two-independent-proofs/156-01-PLAN.md
  - .planning/phases/156-restore-lock-outbox-chase-two-independent-proofs/156-01-SUMMARY.md
  - .planning/phases/156-restore-lock-outbox-chase-two-independent-proofs/156-02-PLAN.md
  - .planning/phases/156-restore-lock-outbox-chase-two-independent-proofs/156-02-SUMMARY.md
  - .planning/phases/156-restore-lock-outbox-chase-two-independent-proofs/156-03-PLAN.md
  - .planning/phases/156-restore-lock-outbox-chase-two-independent-proofs/156-03-SUMMARY.md
  - .planning/phases/156-restore-lock-outbox-chase-two-independent-proofs/diagnostics/capture-lock.mjs
  - .planning/phases/156-restore-lock-outbox-chase-two-independent-proofs/diagnostics/capture-outbox.mjs
  - .planning/phases/156-restore-lock-outbox-chase-two-independent-proofs/diagnostics/driver.mjs
  - .planning/phases/156-restore-lock-outbox-chase-two-independent-proofs/diagnostics/reader-preload.mjs
  - .planning/phases/156-restore-lock-outbox-chase-two-independent-proofs/evidence/156-QUALIFICATION.md
  - .planning/phases/156-restore-lock-outbox-chase-two-independent-proofs/evidence/attempts.jsonl
  - .planning/phases/156-restore-lock-outbox-chase-two-independent-proofs/evidence/calibration-refused.jsonl
  - .planning/phases/156-restore-lock-outbox-chase-two-independent-proofs/evidence/calibration.jsonl
  - .planning/phases/156-restore-lock-outbox-chase-two-independent-proofs/evidence/contrast.jsonl
  - .planning/phases/156-restore-lock-outbox-chase-two-independent-proofs/evidence/proof.jsonl
  - server.js
covered_digest: "v2:sha256:efb558698ec5057f09448169485513aa517c9dd624d184d3a47d618c04d00ef4"
behavior_unverified: 0
overrides_applied: 0
deferred:  # Not actionable Phase-156 gaps — honest handoffs sanctioned by PROTOCOL.md P6/P7/P8
  - truth: "FLK-04 :882 restore_lock transient is root-caused and fixed (ROADMAP goal wording)"
    addressed_in: "Subsequent session-cycle per dated owner ruling (2026-12-06, checkpoint 156-02-02); milestone ledger Phase 159 (QLG-01 records unresolved flakes as explicit exceptions, never laundered)"
    evidence: "attempts.jsonl keep-open decision row (owner @jmaillot, REOPENED trigger, original budget rules 2 cycles/≤30 isolated routed forward); 156-ROUTE.md 'Recorded — FLK-04, 2026-12-06'; FLK-04.md 'Phase 156 Chase Outcome: Not fixed … remains open'; REQUIREMENTS.md FLK-04 stays [ ]"
  - truth: "FLK-05 exact-SHA ordinary qualification on the unchanged full gate"
    addressed_in: "Phase 159 (QLG-02 — 'integrated qualification on the unchanged ordinary gate')"
    evidence: "156-QUALIFICATION.md 'Pending exact-SHA ordinary qualification (Phase 159) — independent proofs do not transfer across SHAs'; FLK-05.md disposition cites candidate 67670df1e8ef7be04671be58cd891f18aacab057"
human_verification:
  - test: "unverified-prohibition (FLK-04 safety, judgment tier) — confirm no lock-path relaxation shipped to show a cleared lock: review `git diff 91f0fc8f..HEAD -- server.js` and verify claimRestoreLock/releaseRestoreLock and the restore mutual-exclusion gates are untouched"
    expected: "Diff touches only writeRestoreRunRow / handleRestoreRunOutcome / new settleRestoreRunTerminal (outbox-visibility domain); no earlier unlock, no second blind release, no force-release"
    why_human: "Judgment-tier prohibition per plan frontmatter; autonomous verification records a non-authoritative LLM-judge verdict (PASS — diff confirms lock path untouched) and requires human confirmation"
  - test: "unverified-prohibition (FLK-04 transparency, judgment tier) — confirm no record represents a swept lock, unproven zero-leakage, or the adjudicated disposition as a repaired restore"
    expected: "Every record reads not-fixed/open: REQUIREMENTS.md FLK-04 `[ ]` keep-open, FLK-04.md 'Not fixed … remains open', 156-QUALIFICATION.md 'FLK-04: not fixed', zero-leakage claim scoped to covered rows only, ROADMAP Phase-156 checkbox unchecked"
    why_human: "Judgment-tier prohibition; LLM-judge verdict PASS (non-authoritative) — all inspected records refuse fixed-implication"
  - test: "unverified-prohibition (FLK-05 safety, judgment tier) — confirm the claims count was not made green by enabling mail against operator intent, broadening the restore-alert audience, or treating a claim as a sent notification"
    expected: "MAILER.enabled gate preserved (`if (!MAILER.enabled) return false`), recipient union SQL byte-identical, dedup key `restore-alert:<runId>:<email>` unchanged, DR trigger='instance' skip preserved, delivery pass still post-commit un-awaited (claim = enqueue, not send)"
    why_human: "Judgment-tier prohibition; LLM-judge verdict PASS (non-authoritative) — verified from the shipped diff and gate evidence"
  - test: "unverified-prohibition (FLK-05 transparency, judgment tier) — confirm restored data is not concealed by a permanently running history row to avoid showing a missing notification effect"
    expected: "On enqueue error the tx rolls back and the terminal history re-lands best-effort under the same D-89-28 transition guard with an explicit warning; a successful restore is never silently left `running`. Note deferred review finding WR-01: on a double failure (tx AND re-land both fail) the single log line overstates the outcome — deferred post-159 because candidate bytes are frozen; confirm acceptance of that deferral"
    why_human: "Judgment-tier prohibition; LLM-judge verdict PASS-with-noted-WR-01 (non-authoritative) — design intent preserved in code; residual double-failure observability gap is recorded, owner-routed, not a concealment mechanism"
  - test: "End-of-phase acknowledgment — accept Phase-156 closure with FLK-04 open: (a) confirm the keep-open handoff matches your 2026-12-06 checkpoint ruling (reopened budget belongs to a subsequent session-cycle, NOT Phase 159's gate); (b) note ROADMAP goal wording says 'root-caused and fixed' for both transients while plan 156-03 required 'if either is not fixed, record phase goal not met' — no record carries that literal phrase (equivalents exist: 'Not fixed', 'remains open', unchecked ROADMAP phase box, STATE.md parentheticals); decide whether to add the explicit sentence at close; (c) confirm Phase 159 cites only the exact SHA 67670df1 for FLK-05"
    expected: "Owner accepts the honest split: FLK-05 qualified/fixed, FLK-04 open and handed off without implying completion; STATE.md frontmatter staleness (stopped_at/state_head/completed_plans lag the body) corrected at phase close"
    why_human: "Goal-wording vs protocol-outcome reconciliation and phase-close acceptance are owner decisions, not mechanically verifiable"
---

# Phase 156: Restore Lock & Outbox Chase (two independent proofs) — Verification Report

**Phase Goal (ROADMAP.md, canonical):** Both restore-overwrite transients (:882 restore_lock, :1003 outbox claims) are root-caused and fixed — two distinct effect boundaries, two independent proofs, one coordinated file lane.
**Goal as framed for this verification (orchestrator, protocol-framed):** each transient diagnosed on calibrated discriminators, routed independently (fix vs owner-review), any correction shipped only when evidence-authorized, with fail-first matched proof, 20/20 fresh isolated no-retry green, append-only evidence, zero assertion weakening, and exactly one cause class declared before closure.
**Verified:** 2026-12-06T19:26:17Z (HEAD `880ab030`; shipped `server.js` = qualified candidate `67670df1` byte-for-byte)
**Status:** human_needed — all automated checks passed; 4 judgment-tier prohibitions flagged (non-authoritative LLM-judge PASS) + 1 phase-close acknowledgment
**Re-verification:** No — initial verification

## Goal Achievement

### Observable Truths

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| T1 | SC1 — For :882, the discriminator distinguishes late lock release from leaked lock or wrong identity (exact-run `done`, actual release, reader observation compared) | ✓ VERIFIED | Classifier vocabulary (clean-release/late/leak/distinct/visibility-indeterminate) calibrated on a real joined lifecycle (writer release CAS precedes actual :882 read which saw `claimed_by` null; overhead 7ms, 0 dropped markers); 18/18 synthetic controls pass **live re-run** (`CONTROLS_OK`); `CAPTURE_OK` **live re-run** in anchor-equivalent scratch worktree at `41f98697`; applied to 30/30 covered attempts (all `clean-release`, 0 matching red) |
| T2 | SC2 — For :1003, the discriminator distinguishes lag from failed enqueue, wrong identity, or competing consumer (eligible enqueue + committed claims followed) | ✓ VERIFIED | Calibration row `clean` (actual :1002 read witnessed 2/2 claims, boot-frozen MAILER gate, delivery-pass start/finish with right-censoring); controls cover lag/disabled-gate/failed-enqueue/wrong-identity/competing-consumer + refusal paths; the real red was classified as the lag shape `done-poll-precedes-enqueue-completion` from joined statement planes |
| T3 | SC3 — Each shipped correction carries its own red-before/green-after + ×20 isolated no-retry proof, verified separately and together, original assertions byte-for-byte | ✓ VERIFIED | FLK-05 is the only shipped correction: red sealed (natural fail-first, frozen-recipe match, no replay) → green `clean` on correction-only `67670df1` → 20/20 fresh isolated (`PROOF_AUDIT_OK` **live re-run**: 20 unique slots, all unskipped passes, exit 0, stdout digests verified) → together: 8-suite gate 116/116, 0 skipped, 11 live pg-matrix cases + verifier full-suite re-run at HEAD (below). Test/helper sha256 identical to frozen anchor values (`13e30bac…`/`f9f8bf7d…`) — assertions byte-preserved |
| T4 | 01 — Overwrite test joins its actual done read + lock assertion to correct writer, claim generation, release outcome | ✓ VERIFIED | `calibration.jsonl` FLK-04 row: route-returned run ID, claim generation (`claimed_by`/`claimed_at`), CAS release commit, exact :882 read on an independent connection, in-process completion joined; `audit-calibration` → `CAPTURE_OK` **live re-run** |
| T5 | 01 — Outbox test independently joins actual count read to effective gate, producer commit, exact delivery-pass touches | ✓ VERIFIED | `calibration.jsonl` FLK-05 row: actual :1002 read, effective `MAILER.enabled` at producer decision, enqueue CAS results on writer plane, pass schedule vs actual start/finish (right-censored separately recorded); overhead 3ms; `CAPTURE_OK` **live re-run** |
| T6 | 01 — Missing coverage blocks diagnosis; calibration/controls earn zero proof credit | ✓ VERIFIED | 7 durable refusal rows in `calibration-refused.jsonl` (incl. 2 live transient manifestations + observer-effect refusals); controls write no ledger rows and launch nothing (`CONTROLS_OK` **live re-run**; evidence tree git-clean after all audit re-runs); `countsToward` fields separate diagnosis budget from proof slots |
| T7 | 02 — Per-boundary attempts/unknowns/cause/confidence/authorization; shared loaded launch earns no shared proof credit | ✓ VERIFIED | `attempts.jsonl` 143 append-only rows (45 intents before launches, 47 first outcomes, 45 classified, 2 route rows, 2 owner decision rows, 2 cycle-complete rows); loaded replays carry `unknownAttributionLoaded`, never counted; `DIAGNOSIS_AUDIT_OK` **live re-run** |
| T8 | 02 — Every unmatched boundary stops at declared cap or earlier discriminator stop and goes immediately to owner, never auto-closes | ✓ VERIFIED | FLK-04 route row: stop at budget-expiry (30/30 isolated, 2/2 cycles — earlier-of horizon honored); blocking-human checkpoint same day; two dated owner decision rows (`provide-historical-trace` then terminal `keep-open` with reopening trigger); FLK-05 stopped earlier at supported mechanism; `DECISIONS_AUDIT_OK` **live re-run** |
| T9 | 02 — A fix route requires independent causal attribution and comparable P1 fail-first evidence at its own boundary | ✓ VERIFIED | FLK-05 route row: fresh natural red `diag-c1-FLK-05-iso-26-2649779` (:1003 `claims.length 0 !== 2` on anchor-equivalent bytes), named mechanism from joined planes, exactly one cause class `product-bug` (high), frozen matched recipe; `FIX_ROUTE_OK` **live re-run**; FLK-04 (no named mechanism) correctly returned `ROUTE_BLOCKED` exit 1 **live re-run**, never auto-promoted to fix |
| T10 | 03 — Fixed boundary: sealed matched red before edits, own comparable green, 20/20 fresh passes on correction-only tree | ✓ VERIFIED | `contrast-red` sealed 18:43:17Z — 34s **before** fix commit `5e505622` (18:43:51Z); honest green refusal on `5e505622` retained (paramless tx-scope bug); `contrast-green` sealed on `67670df1` with comparability attestation (diff vs anchor = exactly `[server.js]`, frozen test bytes); proof batch on correction-only SHA whose server.js sha256 `d2c19158…` **equals the currently shipped bytes**; `CONTRAST_OK` + `PROOF_AUDIT_OK` + `FIX_STEP_OK` ×2 **live re-runs** |
| T11 | 03 — Integrated candidate with only qualified corrections: first-attempt unfiltered green across all eight suites with live disposable PostgreSQL matrix before promotion | ✓ VERIFIED | Sealed `qualify-intent`/`qualify-result` machine rows: exact frozen 8-suite command run once at `67670df1`; `gateExit 0`, 116/116 pass, 0 fail, **0 skipped**, `matrixExecuted: true` with 11 named live pg cases; owned disposable docker PG (loopback :5433) removed after, DSN never persisted (0 DSN matches in gate log); gate log sha256 `09c03598…` matches sealed row; gate ran (18:50Z) before documentation/promotion commits |
| T12 | 03 — No proof borrowed between boundaries; exception/keep-open remain not fixed; original assertions and first reds intact | ✓ VERIFIED | FLK-04 `proof-step-status: not-applicable` (zero contrast/proof slots, zero runtime edit, zero manufactured records — P8); server.js diff contains no lock-path change; frozen test/helper sha256s unchanged anchor→HEAD (`git diff --stat 91f0fc8f..HEAD -- test/` empty); first reds intact: retained Phase-150 raw red log sha256 `f88368d6…` matches ledger, `calibration-refused.jsonl` and `contrast-refused` rows preserved, cycle-1 misparse corrected via append-only `reparse-loaded` (originals never rewritten); FLK-04.md/FLK-05.md appends strictly append-only (git diff `ecb4913a..384e9345`: 0 removed lines) |
| T13 | 03 — Completed bookkeeping audit is distinct from a fixed phase; unresolved requirements and non-green gates remain explicitly open | ✓ VERIFIED | `CLOSURE_AUDIT_OK` **live re-run** — sentinel text itself: "every non-qualified branch recorded honestly not fixed"; FLK-04 stays `[ ]` in REQUIREMENTS.md; FLK-04.md "remains open, owned by owner adjudication"; 156-QUALIFICATION.md "FLK-04: not fixed"; ROADMAP Phase-156 checkbox unchecked; no push/tag/package change (origin/main still at anchor `91f0fc8f`, latest tag v3.22.1, package.json byte-identical to anchor) |

**Score:** 13/13 truths verified (0 present, behavior-unverified)

**Goal-wording note (honesty):** the ROADMAP goal sentence says both transients are "root-caused and fixed". FLK-04 is neither this cycle — it terminated as an owner-adjudicated `keep-open` (protocol-sanctioned under P6/P7: immediate owner checkpoint, dated decision, reopening trigger, zero proof credit, cause class honestly undeclared pending the reopened budget). All three ROADMAP **Success Criteria** are TRUE as written (SC1/SC2 are discriminator criteria — demonstrated and applied; SC3 scopes to "each shipped correction"). Plan 156-03's own truths are process truths that explicitly accommodate the keep-open terminus (T12/T13). Per plan-03's instruction "if either is not fixed, record phase goal not met", no record carries that literal phrase — substantively equivalent statements exist everywhere (see human-verification item 5). This divergence is surfaced for owner acknowledgment, not silently absorbed.

### Deferred Items

| # | Item | Addressed In | Evidence |
|---|------|-------------|----------|
| 1 | FLK-04 root-cause + fix (reopened diagnostic budget: 2 cycles, ≤30 isolated, alternating, traced, anchor-equivalent bytes) | Subsequent session-cycle per owner ruling 2026-12-06; Phase 159 ledger (QLG-01) records it as an explicit exception if still unresolved at close | keep-open decision row in attempts.jsonl; 156-ROUTE.md owner-decision section; FLK-04.md outcome section; 156-03-SUMMARY handoff ("NOT Phase 159's gate") |
| 2 | FLK-05 exact-SHA ordinary qualification on the unchanged full gate | Phase 159 (QLG-02) | 156-QUALIFICATION.md ("independent proofs do not transfer across SHAs"); FLK-05.md disposition |
| 3 | Review findings WR-01 (re-land double-failure logging honesty) + IN-01 (persistent alert-loss marker) | Post-159 / owner-routed authorized correction — candidate `67670df1` bytes are frozen for the Phase-159 handoff | 156-REVIEW.md + 156-REVIEW-DISPOSITION.md (0 open findings) |

### Required Artifacts

| Artifact | Expected | Status | Details |
|----------|----------|--------|---------|
| `diagnostics/driver.mjs` | Shared launcher + calibration/diagnosis/contrast/proof/qualify audits | ✓ VERIFIED | 3085 lines; all 11 audit verbs re-run live by the verifier; no-launch audits confirmed read-only (evidence tree git-clean after re-runs) |
| `diagnostics/capture-lock.mjs` | Restore-lock observation + classifier | ✓ VERIFIED | Imported by driver (live import at module top); classifier classes exercised by controls |
| `diagnostics/capture-outbox.mjs` | Outbox producer/reader/consumer observation + classifier | ✓ VERIFIED | Same; gate/pass/censoring semantics per D-05/D-20 |
| `diagnostics/reader-preload.mjs` | Hashed, env-gated, reversible statement observer | ✓ VERIFIED | Present (recorded passive-coverage gap justification in 156-01-SUMMARY); sha attested in ledger rows |
| `evidence/calibration.jsonl` | Joined actual runs + overhead + negative-control separation | ✓ VERIFIED | 2 real joined calibration rows (FLK-04 clean-release, FLK-05 clean); `CAPTURE_OK` live |
| `evidence/calibration-refused.jsonl` | Durable P4 refusal record | ✓ VERIFIED | 7 rows incl. two live FLK-05 transient manifestations |
| `evidence/attempts.jsonl` | Append-only intents/first outcomes/routes/decisions | ✓ VERIFIED | 143 rows; last touched at wave-2 commit `5438ff5b` (wave 3 appended nothing here — consistent); `DIAGNOSIS_AUDIT_OK` + `DECISIONS_AUDIT_OK` live |
| `156-HISTORICAL.md` | Per-boundary archive coordinates, independent indeterminate provenance | ✓ VERIFIED | Provenance roles separated (anchor / gate reference / historical red); `not recorded in cited archive` markers present; trace-validation findings appended without rewriting |
| `156-ROUTE.md` | Predeclared budget, independent dispositions, owner decisions, reopening triggers | ✓ VERIFIED | Predeclaration predates launches; both terminal routes + dated owner ruling recorded |
| `evidence/contrast.jsonl` | Sealed red + green with honest refusals | ✓ VERIFIED | 3 rows: contrast-red (natural fail-first), contrast-refused (`5e505622`), contrast-green (`67670df1`, clean); `CONTRAST_OK` live |
| `evidence/proof.jsonl` | 20/20 batch + FLK-04 not-applicable | ✓ VERIFIED | 23 rows: batch + 20 unique slots (exit 0, TAP 1/1, stdout sha per slot) + batch-result passed + FLK-04 step-2 not-applicable; `PROOF_AUDIT_OK` live |
| `evidence/156-QUALIFICATION.md` | Candidate composition + gate result machine rows | ✓ VERIFIED | qualify-intent/qualify-result sealed; gate log sha matches; `audit-closure` consumes them (`CLOSURE_AUDIT_OK` live) |
| `evidence/156-03-gate.log` | 8-suite gate output | ✓ VERIFIED | sha256 `09c03598…` matches sealed row; tail shows `tests 116 / pass 116 / fail 0 / skipped 0`; 11 pg-matrix live cases; zero DSN strings |
| `evidence/150-full-suite.log` | Retained owner-provided raw Phase-150 red (P4) | ✓ VERIFIED | sha256 `f88368d6…` matches every ledger/doc reference; force-added past `*.log` gitignore with documented deviation |
| `server.js` (FLK-05 correction) | tx-join terminal CAS + eligible claims, scoped tx ops only | ✓ VERIFIED | Shipped bytes sha256 `d2c19158…` = qualified candidate; diff vs anchor confined to `writeRestoreRunRow`/`settleRestoreRunTerminal`/`handleRestoreRunOutcome`; sole caller of the re-signatured function is the new wrapper (grep-verified); no lock-path or dependency change |
| FLK-04.md / FLK-05.md appends | Independent dispositions after frozen prefix | ✓ VERIFIED | git diff shows 0 removed / 4+6 added lines — strictly append-only; one cause class per record (FLK-05 `product-bug`; FLK-04 explicitly undeclared pending reopened budget) |

### Key Link Verification

| From | To | Via | Status | Details |
|------|----|-----|--------|---------|
| `diagnostics/driver.mjs` | `evidence/calibration.jsonl` | intent + redacted first outcome + independently joined attribution per attempt/boundary | ✓ WIRED | `CAPTURE_OK` live re-run validates the joins against the ledger contents |
| `156-ROUTE.md` | `evidence/attempts.jsonl` | Boundary ID, evidence coordinates, frozen contrast recipe | ✓ WIRED | Route doc cites `diag-c1-FLK-05-iso-26-2649779` + frozen recipe; matching route row present; `FIX_ROUTE_OK` live |
| `evidence/156-QUALIFICATION.md` | `156-ROUTE.md` | Branch authorization; correction-only vs integrated SHA mapping | ✓ WIRED | QUALIFICATION maps FLK-05 fix-route → `67670df1` and FLK-04 ROUTE_BLOCKED → no patch; `audit-closure` live-verifies the mapping |

### Data-Flow Trace (Level 4)

| Artifact | Data Variable | Source | Produces Real Data | Status |
|----------|---------------|--------|--------------------|--------|
| `proof.jsonl` slots | per-slot exit/TAP/stdout sha | Real fixture launches on correction-only bytes | Yes — digests verified live by `audit-proof` | ✓ FLOWING |
| `156-QUALIFICATION.md` gate rows | gateSummary/matrixEvidence | Real one-shot 8-suite run on owned disposable PG | Yes — gate log on disk matches sealed sha256; 11 named live pg cases | ✓ FLOWING |
| `contrast.jsonl` red | redTap/redExit/stdout sha | Real natural red `diag-c1-FLK-05-iso-26-2649779` | Yes — wall clocks, exit 1, TAP fail 1 consistent across ledger + route row | ✓ FLOWING |
| `attempts.jsonl` classifications | joined statement planes | Real traced launches (preload + sidecar) on anchor bytes | Yes — wall-ordered mechanism evidence quoted identically in route row and contrast row | ✓ FLOWING |
| `server.js` fix | claims visibility with `done` | Real DB tx (scoped ops) exercised by the original :960 case | Yes — 20 isolated proof slots + gate + full suite assert claims-after-done on shipped bytes | ✓ FLOWING |

No value in the evidence chain terminates in a static return, hardcoded literal, or mock: every sealed row is bound to a digest, wall clock, or attempt ID that the no-launch audits re-verify.

### Behavioral Spot-Checks

All commands run by the verifier (this session), not copied from SUMMARYs. Anchor-era audits re-run in a scratch `git worktree` at `41f98697` (removed afterwards) because the frozen anchor-drift guard (`git diff --exit-code 91f0fc8f -- . ':!.planning'`) correctly refuses the post-promotion tree — fail-closed by design.

| Behavior | Command | Result | Status |
|----------|---------|--------|--------|
| Controls (no-launch, 18 synthetic + refusals) | `driver.mjs controls` | exit 0, `CONTROLS_OK` | ✓ PASS |
| Contrast integrity FLK-05 | `driver.mjs audit-contrast --boundary FLK-05` | exit 0, `CONTRAST_OK` | ✓ PASS |
| 20/20 proof batch | `driver.mjs audit-proof --boundary FLK-05 --batch proof-156-03-flk05` | exit 0, `PROOF_AUDIT_OK` (20 unique slots, unskipped passes, digests verified) | ✓ PASS |
| Fix-step audits | `driver.mjs audit-fix-step --step 1` / `--step 2` | exit 0, `FIX_STEP_OK` both (FLK-04 no-credit path explicit) | ✓ PASS |
| Closure audit | `driver.mjs audit-closure` | exit 0, `CLOSURE_AUDIT_OK` ("every non-qualified branch recorded honestly not fixed") | ✓ PASS |
| Calibration audit (anchor-era) | `driver.mjs audit-calibration` @ `41f98697` | exit 0, `CAPTURE_OK` (both boundaries, zero control proof credit) | ✓ PASS |
| Diagnosis audit (anchor-era) | `driver.mjs audit-diagnosis` @ `41f98697` | exit 0, `DIAGNOSIS_AUDIT_OK` (2/2 cycles, both routes terminal) | ✓ PASS |
| Decisions audit (anchor-era) | `driver.mjs audit-diagnosis --decisions` @ `41f98697` | exit 0, `DECISIONS_AUDIT_OK` (dated owner decision + trigger on the owner-review branch) | ✓ PASS |
| Route checks (anchor-era) | `--boundary FLK-05 --require-route` / `--boundary FLK-04 --require-route` | `FIX_ROUTE_OK` (mechanism/cause/recipe) / `ROUTE_BLOCKED` exit 1 | ✓ PASS |
| Post-merge full suite at shipped HEAD | `npm test` (run once, plain ordinary shape, no POSTGRES_TEST_URL) | **exit 0 — 3384 tests / 3351 pass / 0 fail / 33 skipped**, duration 529s; log `/tmp/opencode/156-verify-full-suite.log` sha256 `cb127facae954f7a791bdc7c0c725053e2cd2f221401e5e8c87912a8612c1fae` (scratch, non-durable) | ✓ PASS |
| Digest equality: shipped server.js = qualified candidate | `sha256sum server.js` | `d2c19158…` matches qualify-intent row | ✓ PASS |
| Digest equality: frozen test/helper bytes | `sha256sum` both files | `13e30bac…` / `f9f8bf7d…` match frozen constants | ✓ PASS |
| Append-only FLK records | `git diff ecb4913a 384e9345 -- FLK-04.md FLK-05.md` | 0 removed lines, 4/6 added | ✓ PASS |
| No push/tag/package change | `git rev-parse origin/main`; tags; `git diff 91f0fc8f HEAD -- package.json` | origin/main = anchor `91f0fc8f`; latest tag v3.22.1; package.json unchanged | ✓ PASS |

The full-suite re-run independently confirms the orchestrator's post-merge claim (3384/3351/0/33) **and** supplies the durable-ish evidence that claim lacked — no persisted artifact for it existed in the phase directory or scratch before this verification.

### Probe Execution

| Probe | Command | Result | Status |
|-------|---------|--------|--------|
| (none conventional) | `find scripts -path '*/tests/probe-*.sh'` → no matches; no probe declared in PLAN/SUMMARY files | — | N/A |
| Phase probe equivalents | The driver's 11 no-launch audit verbs (see Behavioral Spot-Checks) | all sentinels observed live: CAPTURE_OK, CONTROLS_OK, DIAGNOSIS_AUDIT_OK, DECISIONS_AUDIT_OK, FIX_ROUTE_OK, ROUTE_BLOCKED, CONTRAST_OK, PROOF_AUDIT_OK, FIX_STEP_OK ×2, CLOSURE_AUDIT_OK | ✓ PASS |

### Requirements Coverage

| Requirement | Source Plan | Description | Status | Evidence |
|-------------|------------|-------------|--------|----------|
| FLK-05 | 156-01, 156-02, 156-03 | :1003 outbox-claims transient root-caused and fixed with red/green + ×20 no-retry proof | ✓ SATISFIED (phase-level; exact-SHA ordinary qualification owned by Phase 159) | Root cause `done-poll-precedes-enqueue-completion` (product-bug, high — exactly one cause class); fix shipped at `67670df1` (currently on HEAD); red-before/green-after sealed; 20/20 proof; gate 116/116 live-matrix; verifier full suite green; REQUIREMENTS.md `[x]` note consistent |
| FLK-04 | 156-01, 156-02, 156-03 | :882 restore_lock transient root-caused and fixed | ⚠ DEFERRED by owner adjudication — **not fixed, honestly open** | 30/30 isolated attempts clean, zero matching red, zero named mechanism → `owner-review` at the declared cap; immediate owner checkpoint answered (`provide-historical-trace` validated: case/assertion/stage exact-match, originating SHA honestly unrecorded); terminal `keep-open` with reopening trigger + reopened budget routed to a subsequent session-cycle; REQUIREMENTS.md `[ ]` with truthful note; zero proof credit, no manufactured records |

**Orphaned requirements:** none — REQUIREMENTS.md traceability maps exactly FLK-04 and FLK-05 to Phase 156, and all three plans declare both IDs.
**Split-consistency check (requested by orchestrator):** FLK-05-complete / FLK-04-keep-open is consistent across every surface inspected: REQUIREMENTS.md (checkbox states + traceability rows), FLK-04.md / FLK-05.md dispositions, 156-QUALIFICATION.md composition table, proof.jsonl step-status row, driver audit sentinels, and ROADMAP (plans `[x]`, phase checkbox `[ ]`). No record anywhere implies FLK-04 completion; the independence rule (P8) held — FLK-05's fix earned zero credit for FLK-04 and touched none of its records.

### Anti-Patterns Found

| File | Line | Pattern | Severity | Impact |
|------|------|---------|----------|--------|
| — | — | No TBD/FIXME/XXX/TODO/HACK/PLACEHOLDER markers in any file modified by this phase (server.js diff, driver, capture adapters, preload) | — | Debt-marker gate: clean |
| server.js | 4362–4366 | WR-01 (from 156-REVIEW, deep): catch-block log asserts "re-landed" before attempting; re-land failure swallowed; message misattributes + omits runId | ⚠ Warning — **dispositioned `deferred`** (0 open findings) | Failure-path observability only; happy path and race fix verified sound by cross-file trace into db-adapter tx semantics. Deferred because `67670df1` bytes are frozen for the Phase-159 handoff; owner routes the fix post-159. Surfaced again in human-verification item 4 |
| server.js @ `5e505622` | — | IN-02: intermediate commit alone drops claims on sqlite (bisect hazard) | ℹ Info — `skipped` (documented, history append-only) | Superseded 3 minutes later by `67670df1`; refusal row retained; both ancestors of HEAD |
| `.planning/STATE.md` | frontmatter | Stale bookkeeping: `stopped_at: Completed 156-02-PLAN.md`, `state_head: 41f98697`, `completed_plans: 5`, `completed_phases: 1` lag the body (which correctly reports 156 3/3, 2/6 phases) | ⚠ Warning (orchestrator-level) | Cosmetic/state-file only; correct at phase close. The body's honest parentheticals ("FLK-04 honestly not fixed") prevent completion-implication |

### Prohibition Dispositions (judgment tier — flagged, non-authoritative)

Per the phase's must_haves.prohibitions (all `status: resolved`, `verification: judgment`), autonomous verification records LLM-judge verdicts and flags each for human review — **never a silent pass**:

| # | Prohibition | LLM-judge verdict (NON-AUTHORITATIVE) | Flag |
|---|-------------|----------------------------------------|------|
| P-1 | FLK-04 safety: no destructive restore/backup admitted merely to show a cleared lock | PASS — no lock-path or mutual-exclusion change shipped at all (diff-verified) | unverified-prohibition — human review recommended |
| P-2 | FLK-04 transparency: no swept lock / unproven zero-leakage / exception presented as repaired | PASS — every record says not-fixed/open; zero-leakage claim scoped to covered rows; ROADMAP box unchecked | unverified-prohibition — human review recommended |
| P-3 | FLK-05 safety: claims not made green via mail-enablement, audience broadening, or claim-as-sent | PASS — MAILER.enabled gate, recipient union, dedup key, DR skip, delivery semantics all preserved in the shipped diff | unverified-prohibition — human review recommended |
| P-4 | FLK-05 transparency: restored data not concealed by a permanently running history row | PASS-with-note — best-effort re-land under the transition guard exists and is exercised by tests; WR-01's double-failure logging defect is recorded and owner-deferred, not a concealment mechanism | unverified-prohibition — human review recommended |

### Human Verification Required

**5 items** — the 4 flagged judgment-tier prohibitions above plus the end-of-phase acknowledgment; each is fully specified in the `human_verification:` frontmatter (test / expected / why-human). They belong to the end-of-phase human checkpoint (156-UAT), not a mid-run gate. No item blocks the Phase-159 handoff mechanically; item 5 is where the owner reconciles the ROADMAP goal wording ("root-caused and fixed") with the protocol-honest outcome (FLK-04 keep-open) and the stale STATE.md frontmatter.

### Gaps Summary

**No blocking gaps.** Every must-have truth, artifact, and key link verified with live behavioral evidence (audit re-runs, digest equality, append-only diffs, one full-suite regression run at the shipped HEAD: 3384/3351/0/33, exit 0). The FLK-04 branch is not a gap of this phase: it terminated exactly as PROTOCOL.md P6/P7 prescribe — bounded budget exhausted at the declared cap, immediate owner checkpoint, dated keep-open decision with a concrete reopening trigger, zero proof credit, zero completion-implication, and the reopened budget explicitly routed to a subsequent session-cycle (not Phase 159's gate). Warnings are bookkeeping-level: stale STATE.md frontmatter, and the absence of plan-03's literal "phase goal not met" sentence for the unfixed branch (substantive equivalents exist in five places).

**Next action:** orchestrator runs the end-of-phase human checkpoint over the 5 `human_verification` items (→ `156-UAT.md`), corrects STATE.md frontmatter at close, and proceeds to Phase 157/159 planning; Phase 159 must cite exact SHA `67670df1e8ef7be04671be58cd891f18aacab057` for FLK-05 and carry FLK-04 as an explicit open exception in the QLG-01 ledger.

---

_Verified: 2026-12-06T19:26:17Z_
_Verifier: the agent (gsd-verifier)_
