---
gsd_state_version: "1.0"
milestone: v3.23
milestone_name: "[Leftovers Sweep — Transient Chase & Retained Items]"
current_plan: 2
status: in-progress
stopped_at: Completed 159-01-PLAN.md
last_updated: "2026-12-07T07:29:28.176Z"
state_head: ed51751dbcd7642c60982382672c4349211a715d
progress:
  total_phases: 6
  completed_phases: 5
  total_plans: 16
  completed_plans: 15
current_phase: 159
current_phase_name: Disposition Ledger & Integrated Qualification
---

# STATE.md — Projects Studio

## Project Reference

- **Core value:** Self-hosted, zero-dependency, multi-tenant project-management workspace (hand-rolled Node server, Vite SPA, dual-engine SQLite/Postgres, backup/restore, OIDC SSO, MCP agent surface, bilingual wiki).
- **Current focus:** Milestone **v3.23 Leftovers Sweep — Transient Chase & Retained Items** — root-cause and disposition every carried item from v3.21/v3.22 (FLK-03..07, D89-01, WAL-02, UPL-01, QLG-01, QLG-02); stabilization-only, protocol locked.
- **Constraints:** zero new runtime dependencies · zero DDL · zero pin moves · zero retry masking · zero assertion weakening · root-cause-not-mask per v3.12/v3.13/v3.22 · dormant seeds stay dormant (SEED-261203-7kp, SEED-261119-f3w).

## Current Position

Current Plan: 2
Total Plans in Phase: 2

- **Phase:** 157 (Upload 413 Chase & Isolation Verdict) — 4th of 6 (154–159) — **COMPLETE (2026-12-06)**
- **Plan:** 157-01 ✅, 157-02 ✅ (owner decision DEC-157-02-FLK-06), 157-03 ✅ — all closed; **158-01 ✅, 158-02 ✅, 158-03 ✅, 158-04 ✅** — Phase 158 plans complete (phase gate pending)
- **Outcome (158-04):** both lanes sealed independently on admissible negative branches — D-89 closure-record (environment-class NOT fixed, DEC-158-D89 owner-deadline-applied, candidateSha=null, zero qualification slots, SC1-unmet retained) + WAL closure-record (DEC-158-WAL permanent bounded non-fix, candidateSha=null, 40/40 valid new normals, trigger verbatim, watch not retired); `CLOSURE_AUDIT_OK`; zero product bytes touched; exact-SHA Phase 159 handoff contains NO candidates to compose
- **Outcome:** UPL-01 closed (not reproduced in 30 isolated attempts, D-15); FLK-06 keep-open per DEC-157-02-FLK-06 with reopening trigger; zero reds in 31/31 slots; zero proof credit; live product tree untouched
- **Next:** Phase 159 (Disposition Ledger & Integrated Qualification) — ingest the two sealed 158 records; owns integration, ordinary `npm test`, P9 non-overwriting archive preflight
- **Status:** Phase 155 **complete as a blocked close** — discriminator ran (0 leakage in 722 boots, no mechanism), route owner-review/keep-open signed by owner 2026-12-06; reopening trigger standing; Phase 159 owns the ledger entry
- **Progress:** ▰▰▰▱▱▱ 3/6 phases complete; 3/3 Phase 155 plans closed

## Performance Metrics

| Phase | Plans | Done | Notes |
|-------|-------|------|-------|
| 154 Evidence Intake & Proof Protocol | - | - | FLK-07 |
| 155 Port Ownership Chase | 3 | 3/3 | FLK-03 keep-open (blocked close, 2026-12-06); 0 leakage in 722 boots |
| 156 Restore Lock & Outbox Chase | 3 | 3/3 | FLK-05 qualified at 67670df1; FLK-04 keep-open |
| 157 Upload 413 Chase & Isolation Verdict | - | - | FLK-06, UPL-01 |
| 158 D-89 & WAL Dispositions | - | - | D89-01, WAL-02 |
| 159 Disposition Ledger & Integrated Qualification | - | - | QLG-01, QLG-02 |
**Per-Plan Metrics:**

| Plan | Duration | Tasks | Files |
|------|----------|-------|-------|
| Phase 156 P01 | 78m | 2 tasks | 6 files |
| Phase 156 P02 | 77m | 2 tasks | 5 files |
| Phase 156 P03 | 34m | 3 tasks | 7 files |
| Phase 157 P01 | ~20min | 2 tasks | 7 files |
| Phase 157 P02 | ~36min wall (incl. checkpoint pause) | 2 tasks | 38 files |
| Phase 157 P03 | ~5min | 2 tasks | 6 files |
| Phase 158 P01 | ~40min (tasks 01-02; 03 = human checkpoint) | 2 of 3 tasks | 6 files |
| Phase 158 P02 | ~45min | 3 tasks | 68 files |
| Phase 158 P03 | ~27min | 2 tasks | 9 files |
| Phase 158 P04 | ~12min | 3 tasks | 5 files |
| Phase 159 P01 | 8m16s | 3 tasks | 1 files |

## Accumulated Context

### Decisions

- Phase numbering continues from v3.22 (ended at Phase 153) — v3.23 starts at Phase 154, no reset.
- Research-recommended ordering adopted: baseline/evidence first → port → restore (two independent proofs) → upload 413 + isolation → D-89/WAL → integrated qualification. D-89/WAL run independently of the four chases; all lanes converge at the exact candidate SHA.
- STO-02 closed (no db-adapter change required) — WAL-02 closure must not re-litigate it.
- [Phase 156]: 156-01: reader-witness rule — the actual assertion read is an independent connection; seeing expected null/claims IS committed visibility when the writer event precedes it (40ms sidecar cannot win sub-ms races)
- [Phase 156]: 156-01: controls never launch fixtures or write ledger rows (zero proof credit); refused attempts persisted durably to evidence/calibration-refused.jsonl (P4)
- [Phase 156]: 156-02: FLK-05 cause class = product-bug, done-poll-precedes-enqueue-completion (high) — fix route authorized, matched recipe frozen; fix lands in 156-03
- [Phase 156]: 156-02: FLK-04 owner adjudication — trace validated identity-complete/SHA-incomplete (package ref 3.21.5 window cad92698..89d66604); reopen with original budget rules routed to Wave 3; ledger terminal keep-open, not fixed, zero proof credit
- [Phase 156]: 156-03: FLK-05 fix = tx-join (terminal CAS + claim writes in ONE db.tx via scoped tx ops); qualified red→green(clean)→20/20 proof→gate 116/116 live-matrix at candidate 67670df1 — pending exact-SHA re-qualification in Phase 159
- [Phase 156]: 156-03: adapter tx scopes do not default params=[] (unlike the global facade) — paramless scoped queries must pass [] explicitly
- [Phase 156]: 156-03: FLK-04 second-fix step recorded not-applicable (ROUTE_BLOCKED) — keep-open budget routes to a subsequent session-cycle, never to Phase 159's gate
- [Phase 155]: 155-02: FLK-03 diagnosis bounded stop — 0 leakage in 722 boots at anchor bytes, no named mechanism; the two replay EADDRINUSE events are the designed T-147-01 decoy refusal, never a red
- [Phase 155]: 155-02: FLK-03 owner adjudication — keep-open (option 3, @jmaillot, 2026-12-06); fix and exception routes both unavailable (no comparable red; historical red identity indeterminate); reopening trigger: traced same-signature red or verifiable Phase 149 raw logs
- [Phase 155]: 155-03: closed as blocked/not-applicable under the signed keep-open route (owner approved closing the phase as blocked at this session's checkpoint) — zero proof slots, zero helper edits, cause class unresolved (P7); FLK-03 remains open, owned by owner adjudication
- [Phase 157]: C1-I01 verdict input: one eligible observation — named 413 case PASS at anchor bytes; zero proof credit; greens never disprove (frozen)
- [Phase 157]: Non-observing launches (infrastructure/capture-invalid) preserved but never consume slots; C1-I01 stays first-in-line
- [Phase 157]: 157-02: budget exhausted 31/31 slots, zero reds captured — UPL-01 closed not-reproduced-in-30-isolated-attempts (D-15); FLK-06 owner keep-open DEC-157-02-FLK-06 (@jmaillot, 2026-12-06) with verbatim reopening trigger; NOT-FIXED, zero proof credit
- [Phase 157]: 157-03: negative path — route-blocked NOT-FIXED zero proof credit per DEC-157-02-FLK-06; zero executable edits, zero qualification slots; audit-fix-step ROUTE_BLOCKED + audit-closure CLOSURE_AUDIT_OK; Phase 159 exact-SHA handoff recorded (no 157 candidate to compose; P9 preflight owed)
- [Phase 157]: 157-03: negative path — route-blocked NOT-FIXED zero proof credit per DEC-157-02-FLK-06; zero executable edits, zero qualification slots; audit-fix-step ROUTE_BLOCKED + audit-closure CLOSURE_AUDIT_OK; Phase 159 exact-SHA handoff recorded (no 157 candidate to compose; P9 preflight owed)
- [Phase 158]: 158-02: D-89 watch exhausted 30/30 frozen slots — 30 eligible natural greens, zero reds; the one conditional induction consumed on a Boot A setup defect (never re-run, auditable gap)
- [Phase 158]: 158-02: driver fixes resealed — spec-reporter parser (+P05-P07 controls 60/60), induce dependency-reuse symlink (dormant), ledger-backed preflight route check, audit-receipt verb
- [Phase 158]: DEC-158-D89: owner-deadline-applied on VERIFIED controller expiry (aut_24dd786a00016wLiceGsKqZ6ls) — environment-class NOT fixed, confidence low, exact sealed reopening trigger; owner free-text reply retained verbatim as a non-decision, never assent
- [Phase 158]: 158-02: SC1 (repaired-seam terminal capture) explicitly UNMET on the route — phase acceptance on the repaired-seam criterion stays blocked; no bundle exists, no extra measurement authorized
- [Phase 158]: 158-03: DEC-158-WAL — both sealed WAL recipes replayed once on unchanged bytes (600 s watchdogs never fired); WAL-SEQ 20/20 + WAL-PAIR 20/20 operand-validated qualifying normals (0 reproductions, 0 invalid), reported separately from the historical 40+4
- [Phase 158]: 158-03: WAL-02 disposition = permanent bounded non-fix, NOT REPRODUCED under these exact conditions, NOT fixed, no candidate, zero proof credit; P7 cause class environment-class (confidence high); full local recurrence actionable; standing Phase 151 trigger verbatim; watch NOT retired; STO-02 untouched
- [Phase 158]: 158-03: WAL-PAIR sibling completion independently proven from raw tap (31/31 pass = 30 sibling tests + WAL harness N=20 at 75.9 s); ledger heuristic false negative (spec reporter prints no file names) logged dormant as DEF-158-01 — driver stays sealed, evidence immutable
- [Phase 158]: 158-04: D-89 closure-record sealed — environment-class NOT fixed (DEC-158-D89 owner-deadline-applied), candidateSha=null, zero qualification invocations/proof credit, trigger verbatim; SC1 stays explicitly UNMET and phase acceptance on the repaired-seam criterion stays blocked (reconcile-gap semantics carried to Phase 159)
- [Phase 158]: 158-04: WAL closure-record sealed independently — DEC-158-WAL permanent bounded non-fix on 40 separately accounted valid new normals (never blended with the historical 40+4), candidateSha=null, zero qualification slots, Phase 151 trigger verbatim, local recurrence actionable, standing watch NOT retired
- [Phase 158]: 158-04: closure audit green (CLOSURE_AUDIT_OK) — both records joined read-only; skip canary green with all GSD_WAL_TRACE* scrubbed (exactly one named # SKIP, N=20); protected sources byte-identical task-start vs live (poll contract 3/0 + 1/2 unchanged); Phase 159 handoff contains NO candidates to compose from either lane
- [Phase 159]: Ledger 159-01 built as pure sealed-evidence ingest (D-21): 8 rows, FLK-05 sole fixed row at exact SHA 67670df1, D89-01 SC1 UNMET, WAL-02 watch ACTIVE; skip reference ready (33 names, sha256-pinned), budget line frozen

### Phase 158 decisions (Wave 0)

- [Phase 158]: 158-01: dual-lane driver calibrated — 57/57 synthetic controls green (CONTROLS_OK spawns=0 campaignRows=0), PREFLIGHT_OK watchSlots=30 walHistorical=40+4; protected sources anchor-identical except the sealed 8429-byte pre-existing server.js FLK-05 delta (never attested anchor-equivalent)
- [Phase 158]: 158-01: both route predeclaration prefixes + manifest sealed by hash (recipes frozen, D-05 wordings + triggers verbatim, overlay spec + specSha256 private-only); historical 40 qualifying + 4 controls indexed by file/line/invocation, never new denominators
- [Phase 158]: 158-01: Wave 1 BLOCKED at 158-01-03 (checkpoint:human-action) — timed 60 s interactive expiry-and-resume channel must be demonstrated with @jmaillot before any real D-89 slot; receipt schema in 158-01-SUMMARY.md; verify via `driver.mjs audit-preflight --require-checkpoint` → `PREFLIGHT_OK checkpoint=verified` — **CLEARED 2026-12-07**: practice drill executed with controller `aut_24dc3bee50019lZD572742Z2A6`; attributable on-time answer support + controller-driven expiry + resume demonstrated; receipt `evidence/checkpoint-preflight.json` (practiceOnly=true, controllerVerified=true), `PREFLIGHT_OK checkpoint=verified` (exit 0)

### Todos

- Fill `**Plans**` in ROADMAP.md phase details as phases are planned.
- Phase 155/156 may share a coordinated restore/helper edit lane if Phase 155 changes the shared helper — checker must verify.

### Blockers

- **FLK-03 chase keep-open** (@jmaillot, 2026-12-06): diagnosis stopped at 2 completed cycles / 15 of 30 isolated attempts — **0 leakage in 722 boots**, but the historical red carries no owner/stage/boot identity (`155-HISTORICAL.md` indeterminate). Phase 155 closed as blocked (155-03 not-applicable under the keep-open route; owner approved). Reopen via: (a) original Phase 149 raw logs with independently verifiable provenance, or (b) a traced same-signature red at anchor-equivalent bytes. Route decision in `155-ROUTE.md`; terminal record appended to FLK-03.md.
- SC1 gap: D-89 record closed environment-class NOT fixed (DEC-158-D89 deadline-applied 2026-12-07) without a repaired-seam bundle — reopens via the sealed trigger (next discriminating bundle from either restore family); 158-04 owns phase reconciliation

### Key context carried

- Baseline: 3384 tests / 3351 pass / 0 fail / 33 skipped, exit 0 (33 = 32 + named intentional `GSD_WAL_TRACE` default-off harness skip per D-01).
- D-89 evidence seam repaired: `asReaderApi` shim (commit 40d7655a, smoke-proven); next terminal bundle routes to @jmaillot.
- Upload isolation carried as `isolated-result-unknown` from 152-DISPOSITION.
- Starting evidence per flake in each phase's `deferred-items.md` (149/150/151).
- v3.22 shipped tag `v3.22` → feefd23b (GHCR published, OCI revision == candidate).

## Session Continuity

**Last session:** 2026-12-07T07:29:28.092Z
**Stopped at:** Completed 159-01-PLAN.md
**Resume file:** None

- **Last action:** Executed 158-04 (closure): D-89 closure-record sealed (commit 25727c57, `AUDIT_D89_OK stage=terminal`) and WAL closure-record sealed independently (commit 40c1fb56, `AUDIT_WAL_OK stage=terminal`); skip canary green (one named # SKIP with GSD_WAL_TRACE* scrubbed); `audit-closure` → `CLOSURE_AUDIT_OK`; protected sources byte-attested task-start vs live; 158-04-SUMMARY.md written with the exact-SHA Phase 159 handoff (`candidateSha=null` both lanes, no composition); ROADMAP (4/4 summaries), REQUIREMENTS (D89-01 ✅) and STATE updated.
- **Next step:** Phase 159 (Disposition Ledger & Integrated Qualification) — ingest the two sealed 158 records (route files + qualification ledgers + hash-linked raw + verbatim triggers), integrate into the disposition ledger, run the unchanged ordinary `npm test` gate, and perform the P9 non-overwriting archive preflight. Phase 158's phase gate itself remains pending (SC1 retention documented).
- **Blocked on:** nothing for Phase 159 entry; D-89 SC1 gap remains the standing block on phase acceptance per the sealed reopening trigger (next discriminating bundle from either restore family reopens the record).

- **Last action:** Executed 158-01 tasks 01-02: driver.mjs (dual-lane validators, 57 green controls, spawns=0/campaignRows=0) committed 590ec25f; manifest + both route prefixes + historical index sealed, PREFLIGHT_OK watchSlots=30 walHistorical=40+4, AUDIT_D89_OK/AUDIT_WAL_OK, committed 8b6dca90. SUMMARY written; zero real slots.
- **Next step:** Task 158-01-03 (checkpoint:human-action): @jmaillot + orchestrator demonstrate the timed 60 s practice expiry-and-resume in the real channel, record `evidence/checkpoint-preflight.json`, verify `driver.mjs audit-preflight --require-checkpoint` → `PREFLIGHT_OK checkpoint=verified`; then Wave 1 = 158-02 (D-89 watch).
- **Blocked on:** timed interactive channel (D-04) — no simulated silence or post-hoc timestamps allowed.

- **Last action:** Closed Phase 155 as blocked: 155-03 closed not-applicable under the signed keep-open route (owner decision @jmaillot 2026-12-06, reaffirmed at this session's checkpoint); FLK-03.md received an append-only "Phase 155 Chase Outcome" section (not fixed, unresolved class P7, zero proof credit, helper bytes unchanged, standing reopening trigger); 155-03-SUMMARY.md written; ROADMAP/STATE updated. Verified: `155-VERIFICATION.md` verdict **passed-with-deferrals** (SC1 MET; SC2/SC3 not met — blocked close is the honest outcome; commit e6f0cb27).
- **Next step:** Phase 157 — Upload 413 Chase & Isolation Verdict (FLK-06, UPL-01).
- **Deferred follow-ups:** FLK-03 fix attempt (reopens only via the recorded trigger: traced same-signature red or verifiable Phase 149 raw logs); FLK-04 fix attempt (reopened budget, subsequent session-cycle per 2026-12-06 ruling — NOT Phase 159's gate); WR-01 logging-honesty fix via Phase 159; ROADMAP goal-wording reconciliation for Phase 156 ("root-caused and fixed" vs FLK-04 not-fixed) — owner chose to defer explicit "phase goal not met" sentence decision to phase close [acknowledged in 156-UAT.md test 5].

- **Last action:** Executed 156-02 (bounded diagnosis: 2 loaded replays green, FLK-04 30/30 traced clean → owner-review; FLK-05 fresh natural red `diag-c1-FLK-05-iso-26-2649779` → fix route product-bug/high, frozen recipe; owner checkpoint answered — provide-historical-trace validated against the FLK-04 Baseline Signature, retained raw log evidence/150-full-suite.log sha256 f88368d6…, SHA honestly unrecorded, reopen ruling recorded; DECISIONS_AUDIT_OK; commits 50f6ce83→41f98697).
- **Next step:** `/gsd-execute-phase 156` remaining plan → 156-03 (contrast/proof): FLK-05 authorized fix per FIX_ROUTE_OK; FLK-04 Wave-3 entry = reopened budget per owner ruling (see 156-ROUTE.md 'Recorded — FLK-04, 2026-12-06').
- **Resume from:** 156-02-SUMMARY.md, 156-ROUTE.md (owner decision + reopen routing), evidence/attempts.jsonl.
