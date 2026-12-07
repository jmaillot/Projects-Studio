---
gsd_state_version: "1.0"
milestone: v3.23
milestone_name: "[Leftovers Sweep — Transient Chase & Retained Items]"
current_plan: Not started
status: in-progress
stopped_at: Phase 159 complete — all phases complete
last_updated: "2026-12-07T10:59:01.164Z"
state_head: cad77ab782eb22807be59149e13ec7de8e82d7b3
progress:
  total_phases: 6
  completed_phases: 5
  total_plans: 17
  completed_plans: 17
  percent: 83
current_phase: 159
current_phase_name: Disposition Ledger & Integrated Qualification
---

# STATE.md — Projects Studio

## Project Reference

- **Core value:** Self-hosted, zero-dependency, multi-tenant project-management workspace (hand-rolled Node server, Vite SPA, dual-engine SQLite/Postgres, backup/restore, OIDC SSO, MCP agent surface, bilingual wiki).
- **Current focus:** Milestone **v3.23 Leftovers Sweep — Transient Chase & Retained Items** — root-cause and disposition every carried item from v3.21/v3.22 (FLK-03..07, D89-01, WAL-02, UPL-01, QLG-01, QLG-02); stabilization-only, protocol locked.
- **Constraints:** zero new runtime dependencies · zero DDL · zero pin moves · zero retry masking · zero assertion weakening · root-cause-not-mask per v3.12/v3.13/v3.22 · dormant seeds stay dormant (SEED-261203-7kp, SEED-261119-f3w).

## Current Position

Current Plan: Not started
Total Plans in Phase: 3

- **Phase:** 159 (Disposition Ledger & Integrated Qualification) — 6th of 6 (154–159) — **COMPLETE (2026-12-07); milestone v3.23 ready to close**
- **Plan:** 159-01 ✅ (sealed-evidence ingest), 159-02 ✅ closed with held checkpoint, 159-03 ✅ gap closure (2026-12-07)
- **Outcome (159-03):** hygiene repaired source-only (625 → 0 eslint errors across the eight Phase 155–158 diagnostic modules + server.js `claimsEligible` initializer; exactly two Prettier hunks; config untouched) — candidate committed and measured at full SHA `7a6eb2a458c49b6a02018fb645d1b6a8ab9dd046`. Frozen reds first (`eslint server.js` exit 1 no-useless-assignment@4355, `prettier --check` exit 1); 158 controls + three audit-d89 stages green on repaired drivers before the server edit. **A2 ordinary gate: full clean exit 0 (3384/3351/0/33, 530 s)** — budget stop fired, cycle 2 never launched; skip multiset exact vs frozen reference (`d5dc5eee…`); proof batch `proof-159-03-server-hygiene` **20/20** (H01–H20, zero retries); lint/format/build green; D-15 34/33/0/1; D-06 reconciled EMPTY; ledger appendix append-only (prefix byte-identical to `fe2d153c`). **Current qualification verdict: qualified** — QLG-02 Complete (technical qualification only)
- **Outcome (159-02):** integrated ordinary gate measured at `2a755699462024fe42159f036d65c4f19a1fbee0` — A1 first attempt full clean **exit 0 (3384/3351/0/33, 530 s)**, budget stop fired, zero reds, D-06 attestation EMPTY, skip multiset exact (33 = 32 carried + the named WAL harness skip), build PASS, SQLite D-15 PASS (34/33/0/1); `npm run lint` **FAIL 625** (624 Phase 155–158 driver errors + `server.js:4355` no-useless-assignment) and `format:check` **FAIL** (server.js) — pre-existing committed-tree properties, preserved unfixed; **Qualification verdict: not qualified** (QLG-02 unsupported on the hygiene component)
- **Owner decision (D-18/D-19):** @jmaillot selected **`flag-items` → v3.23 close HELD** — four flags verbatim (1. lint/format not qualified; 2. 624 driver eslint errors under `.planning/phases/{155,156,157,158}/*/diagnostics/*.mjs`; 3. server.js hygiene, bytes identical to FLK-05 fix SHA `67670df1`; 4. D89-01 SC1 UNMET); receipt-only append at `fe2d153c` against reviewed revision `7acf1dd9` (26 insertions, 0 deletions)
- **No D-22 audit handoff** (per plan: only on a supported close); **no release writes, pushes, tags, or archive moves**; P9 read-only preflight: 154 same-slug archive collision confirmed, `--no-archive-phases` route verified (`would_archive.phases: []` from receipt)
- **Status:** D-89 decision actor (owner-deadline-applied) and SC1 (UNMET) unchanged by the receipt; WAL-02 standing watch ACTIVE; FLK-03/04/06 keep-open standing
- **Next:** milestone v3.23 close — owner @jmaillot returned **`confirm-close`** (2026-12-07T10:54:14Z, UAT joint review of the revised packet; receipt appended to 159-LEDGER.md, append-only 13+/0− vs `05ab0be6`). Technical qualification at candidate `7a6eb2a458c49b6a02018fb645d1b6a8ab9dd046` accepted with retained exceptions: D89-01 SC1 UNMET (reopens only via sealed trigger), WAL-02 standing watch ACTIVE (never retired), FLK-03/04/06 keep-open. Close-out uses the verified P9 `--no-archive-phases` route with evidence paths preserved in place, then `/gsd-audit-milestone` v3.23 (D-22). Release v3.24 is a separate authorization.
- **Progress:** ▰▰▰▰▰▰ 6/6 phases complete; 17/17 milestone plans closed; **owner `confirm-close` receipted — milestone v3.23 ready to complete** (D89-01 SC1 UNMET by design; WAL-02 watch ACTIVE; FLK-03/04/06 keep-open)

## Performance Metrics

| Phase | Plans | Done | Notes |
|-------|-------|------|-------|
| 154 Evidence Intake & Proof Protocol | - | - | FLK-07 |
| 155 Port Ownership Chase | 3 | 3/3 | FLK-03 keep-open (blocked close, 2026-12-06); 0 leakage in 722 boots |
| 156 Restore Lock & Outbox Chase | 3 | 3/3 | FLK-05 qualified at 67670df1; FLK-04 keep-open |
| 157 Upload 413 Chase & Isolation Verdict | - | - | FLK-06, UPL-01 |
| 158 D-89 & WAL Dispositions | - | - | D89-01, WAL-02 |
| 159 Disposition Ledger & Integrated Qualification | 3 | 3/3 | requalified at 7a6eb2a4 (159-03); owner `confirm-close` receipted 2026-12-07 — v3.23 ready to close |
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
| Phase 159 P02 | 19min active (checkpoint pause excluded) | 3 tasks | 3 files |
| Phase 159 P03 | 21min | 3 tasks | 12 files |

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
- [Phase 159]: 159-02: integrated gate at 2a755699 = not qualified (A1 clean 3384/3351/0/33 exit 0, skip multiset exact, build PASS; lint FAIL 625 = 624 driver + 1 server.js, format:check FAIL server.js — pre-existing, preserved unfixed)
- [Phase 159]: 159-02: owner @jmaillot decision flag-items (hold, D-18/D-19) — v3.23 close HELD, four flags recorded verbatim (lint/format not qualified; 624 driver eslint errors; server.js hygiene = FLK-05 fix-SHA bytes; D89-01 SC1 UNMET); no D-22 audit handoff (supported close required); receipt-only append at fe2d153c, reviewed revision 7acf1dd9 unrevised
- [Phase 159]: 159-02: P9 read-only preflight — 154 same-slug archive collision confirmed; --no-archive-phases verified (would_archive.phases: [] from receipt); D-06 attestation EMPTY; WAL-02 watch stays ACTIVE; D-89 actor/SC1 unchanged
- [Phase 159]: 159-03: hygiene repaired source-only (625->0, config untouched); candidate 7a6eb2a4 requalified technically (A2 clean 3384/3351/0/33, skips exact, proof 20/20); QLG-02 verdict-bound tracking
- [Phase 159]: UAT joint review — owner @jmaillot `confirm-close` (2026-12-07T10:54:14Z): technical qualification at 7a6eb2a4 accepted, retained exceptions D89-01 SC1 UNMET / WAL-02 watch ACTIVE / FLK-03/04/06 keep-open; close hold lifted; receipt append-only (13+/0−) to 159-LEDGER.md; milestone v3.23 completion to use the verified `--no-archive-phases` route; release v3.24 separately authorized

### Phase 158 decisions (Wave 0)

- [Phase 158]: 158-01: dual-lane driver calibrated — 57/57 synthetic controls green (CONTROLS_OK spawns=0 campaignRows=0), PREFLIGHT_OK watchSlots=30 walHistorical=40+4; protected sources anchor-identical except the sealed 8429-byte pre-existing server.js FLK-05 delta (never attested anchor-equivalent)
- [Phase 158]: 158-01: both route predeclaration prefixes + manifest sealed by hash (recipes frozen, D-05 wordings + triggers verbatim, overlay spec + specSha256 private-only); historical 40 qualifying + 4 controls indexed by file/line/invocation, never new denominators
- [Phase 158]: 158-01: Wave 1 BLOCKED at 158-01-03 (checkpoint:human-action) — timed 60 s interactive expiry-and-resume channel must be demonstrated with @jmaillot before any real D-89 slot; receipt schema in 158-01-SUMMARY.md; verify via `driver.mjs audit-preflight --require-checkpoint` → `PREFLIGHT_OK checkpoint=verified` — **CLEARED 2026-12-07**: practice drill executed with controller `aut_24dc3bee50019lZD572742Z2A6`; attributable on-time answer support + controller-driven expiry + resume demonstrated; receipt `evidence/checkpoint-preflight.json` (practiceOnly=true, controllerVerified=true), `PREFLIGHT_OK checkpoint=verified` (exit 0)

### Todos

- Fill `**Plans**` in ROADMAP.md phase details as phases are planned.
- Phase 155/156 may share a coordinated restore/helper edit lane if Phase 155 changes the shared helper — checker must verify.

### Blockers

- **Milestone v3.23 close: ready to complete** — owner @jmaillot `confirm-close` receipted 2026-12-07 (technical qualification at 7a6eb2a4, retained exceptions). Completion must use the verified `--no-archive-phases` route (154 same-slug collision) with evidence preserved in place; D-22 handoff (`/gsd-audit-milestone` v3.23) follows. Release v3.24 is a separate authorization (no push/tag/release writes yet).
- **FLK-03 chase keep-open** (@jmaillot, 2026-12-06): diagnosis stopped at 2 completed cycles / 15 of 30 isolated attempts — **0 leakage in 722 boots**, but the historical red carries no owner/stage/boot identity (`155-HISTORICAL.md` indeterminate). Phase 155 closed as blocked (155-03 not-applicable under the keep-open route; owner approved). Reopen via: (a) original Phase 149 raw logs with independently verifiable provenance, or (b) a traced same-signature red at anchor-equivalent bytes. Route decision in `155-ROUTE.md`; terminal record appended to FLK-03.md.
- SC1 gap: D-89 record closed environment-class NOT fixed (DEC-158-D89 deadline-applied 2026-12-07) without a repaired-seam bundle — reopens via the sealed trigger (next discriminating bundle from either restore family); 158-04 owns phase reconciliation

### Key context carried

- Baseline: 3384 tests / 3351 pass / 0 fail / 33 skipped, exit 0 (33 = 32 + named intentional `GSD_WAL_TRACE` default-off harness skip per D-01).
- D-89 evidence seam repaired: `asReaderApi` shim (commit 40d7655a, smoke-proven); next terminal bundle routes to @jmaillot.
- Upload isolation carried as `isolated-result-unknown` from 152-DISPOSITION.
- Starting evidence per flake in each phase's `deferred-items.md` (149/150/151).
- v3.22 shipped tag `v3.22` → feefd23b (GHCR published, OCI revision == candidate).

## Session Continuity

**Last session:** 2026-12-07T11:05:00Z
**Stopped at:** Phase 159 complete — milestone v3.23 ready to complete (owner `confirm-close` receipted)
**Resume file:** None

- **Last action:** Completed UAT for Phase 159: owner @jmaillot reviewed the revised packet and returned **`confirm-close`** — receipt appended to 159-LEDGER.md (append-only, 13 insertions / 0 deletions, commit `eda274c0`), evidence recheck exit 0 (`git diff 7a6eb2a4 HEAD -- . ':!.planning'`); UAT 1/1 passed; VERIFICATION.md regenerated by the verifier — **11/11 must-haves, status passed** (digest refreshed to the CLI fingerprint `26df008c…`, commit `cad77ab7`); phase 159 marked complete in ROADMAP/STATE (3/3 plans). Retained exceptions: D89-01 SC1 UNMET, WAL-02 watch ACTIVE, FLK-03/04/06 keep-open.
- **Next step:** `/gsd-complete-milestone v3.23` — completion must use the verified `--no-archive-phases` route (P9 154 same-slug collision), then `/gsd-audit-milestone` v3.23 (D-22). Release v3.24 is a separate authorization (per AGENTS.md tagging rules, intended next minor on the actual pushed SHA).
- **Blocked on:** nothing — phase complete, milestone ready to close.

- **Last action:** Executed 158-01 tasks 01-02: driver.mjs (dual-lane validators, 57 green controls, spawns=0/campaignRows=0) committed 590ec25f; manifest + both route prefixes + historical index sealed, PREFLIGHT_OK watchSlots=30 walHistorical=40+4, AUDIT_D89_OK/AUDIT_WAL_OK, committed 8b6dca90. SUMMARY written; zero real slots.
- **Next step:** Task 158-01-03 (checkpoint:human-action): @jmaillot + orchestrator demonstrate the timed 60 s practice expiry-and-resume in the real channel, record `evidence/checkpoint-preflight.json`, verify `driver.mjs audit-preflight --require-checkpoint` → `PREFLIGHT_OK checkpoint=verified`; then Wave 1 = 158-02 (D-89 watch).
- **Blocked on:** timed interactive channel (D-04) — no simulated silence or post-hoc timestamps allowed.

- **Last action:** Closed Phase 155 as blocked: 155-03 closed not-applicable under the signed keep-open route (owner decision @jmaillot 2026-12-06, reaffirmed at this session's checkpoint); FLK-03.md received an append-only "Phase 155 Chase Outcome" section (not fixed, unresolved class P7, zero proof credit, helper bytes unchanged, standing reopening trigger); 155-03-SUMMARY.md written; ROADMAP/STATE updated. Verified: `155-VERIFICATION.md` verdict **passed-with-deferrals** (SC1 MET; SC2/SC3 not met — blocked close is the honest outcome; commit e6f0cb27).
- **Next step:** Phase 157 — Upload 413 Chase & Isolation Verdict (FLK-06, UPL-01).
- **Deferred follow-ups:** FLK-03 fix attempt (reopens only via the recorded trigger: traced same-signature red or verifiable Phase 149 raw logs); FLK-04 fix attempt (reopened budget, subsequent session-cycle per 2026-12-06 ruling — NOT Phase 159's gate); WR-01 logging-honesty fix via Phase 159; ROADMAP goal-wording reconciliation for Phase 156 ("root-caused and fixed" vs FLK-04 not-fixed) — owner chose to defer explicit "phase goal not met" sentence decision to phase close [acknowledged in 156-UAT.md test 5].

- **Last action:** Executed 156-02 (bounded diagnosis: 2 loaded replays green, FLK-04 30/30 traced clean → owner-review; FLK-05 fresh natural red `diag-c1-FLK-05-iso-26-2649779` → fix route product-bug/high, frozen recipe; owner checkpoint answered — provide-historical-trace validated against the FLK-04 Baseline Signature, retained raw log evidence/150-full-suite.log sha256 f88368d6…, SHA honestly unrecorded, reopen ruling recorded; DECISIONS_AUDIT_OK; commits 50f6ce83→41f98697).
- **Next step:** `/gsd-execute-phase 156` remaining plan → 156-03 (contrast/proof): FLK-05 authorized fix per FIX_ROUTE_OK; FLK-04 Wave-3 entry = reopened budget per owner ruling (see 156-ROUTE.md 'Recorded — FLK-04, 2026-12-06').
- **Resume from:** 156-02-SUMMARY.md, 156-ROUTE.md (owner decision + reopen routing), evidence/attempts.jsonl.
