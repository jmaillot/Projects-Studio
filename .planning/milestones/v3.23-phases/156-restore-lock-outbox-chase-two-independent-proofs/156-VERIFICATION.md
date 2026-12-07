---
phase: 156-restore-lock-outbox-chase-two-independent-proofs
verified: 2026-12-07T00:00:00Z
status: passed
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

covered_digest: "v2:sha256:f6762c0f1860545b8f095858b2f988fc6a019330c4ef8e0cd318700e613b2313"
behavior_unverified: 0
overrides_applied: 0
re_verification:
  previous_status: human_needed
  previous_score: 13/13
  gaps_closed:
    - "All 5 human_verification items resolved by the end-of-phase human checkpoint (156-UAT.md, status complete, 5/5 pass, 2026-12-06T20:05Z) — including the 4 judgment-tier prohibitions and the end-of-phase acknowledgment"
    - "STATE.md frontmatter staleness corrected at phase close (per UAT item 5c)"
  gaps_remaining: []
  regressions: []
post_verification_history:  # Server.js changed AFTER this phase closed — hygiene repair, not a 156 regression; historical fix SHA references stay 67670df1
  - commit: 370b2e09 / 7a6eb2a4
    what: "Phase 159-03 hygiene repair — diagnostics + server.js claimsEligible and prettier hunks"
    effect_on_phase_156: "FLK-05 fix provenance (67670df1) remains the historical qualification SHA; shipped server.js is now c565b348…, no longer byte-equal to the frozen candidate — exact-SHA ordinary qualification (Phase 159 QLG-02) covers this, not this phase's evidence"
deferred:  # Not actionable Phase-156 gaps — honest handoffs sanctioned by PROTOCOL.md P6/P7/P8; FLK-04 is owner-adjudicated keep-open by design, NOT fixed
  - truth: "FLK-04 :882 restore_lock transient is root-caused and fixed (ROADMAP goal wording)"
    addressed_in: "Subsequent session-cycle per dated owner ruling (2026-12-06, checkpoint 156-02-02); milestone ledger Phase 159 (QLG-01 records unresolved flakes as explicit exceptions, never laundered)"
    evidence: "attempts.jsonl keep-open decision row (owner @jmaillot, REOPENED trigger, original budget rules 2 cycles/≤30 isolated routed forward); 156-ROUTE.md 'Recorded — FLK-04, 2026-12-06'; FLK-04.md 'Phase 156 Chase Outcome: Not fixed … remains open'; REQUIREMENTS.md FLK-04 stays [ ]"
  - truth: "FLK-05 exact-SHA ordinary qualification on the unchanged full gate"
    addressed_in: "Phase 159 (QLG-02 — 'integrated qualification on the unchanged ordinary gate')"
    evidence: "156-QUALIFICATION.md 'Pending exact-SHA ordinary qualification (Phase 159) — independent proofs do not transfer across SHAs'; FLK-05.md disposition cites candidate 67670df1e8ef7be04671be58cd891f18aacab057"
---

# Phase 156: Restore Lock & Outbox Chase (two independent proofs) — Verification Report

**Phase Goal (ROADMAP.md, canonical):** Both restore-overwrite transients (:882 restore_lock, :1003 outbox claims) are root-caused and fixed — two distinct effect boundaries, two independent proofs, one coordinated file lane.
**Goal as framed for this verification (orchestrator, protocol-framed):** each transient diagnosed on calibrated discriminators, routed independently (fix vs owner-review), any correction shipped only when evidence-authorized, with fail-first matched proof, 20/20 fresh isolated no-retry green, append-only evidence, zero assertion weakening, and exactly one cause class declared before closure.
**Verified:** 2026-12-07T00:00:00Z (re-verification — artifact-only; sealed evidence NOT re-measured; HEAD-era server.js = post-159-03 hygiene bytes `c565b348…`, historical fix candidate `67670df1` unchanged)
**Status:** passed — all 13 must-haves verified on current artifacts; prior human items resolved via 156-UAT (5/5); FLK-04 remains owner-adjudicated keep-open **by design, not fixed** (honest semantics preserved)
**Re-verification:** Yes — after stale-digest refresh (covered files changed post-verification via 159-03 hygiene repair)

## Goal Achievement

### Observable Truths

Artifact-only re-verification: prior behavioral evidence (audit re-runs, digests, full-suite regression) was sealed at the 2026-12-06 initial verification and is NOT re-measured here. Each truth re-checked against current artifacts on disk; verdict semantics preserved.

| # | Truth | Status | Evidence (current artifacts, 2026-12-07) |
|---|-------|--------|----------|
| T1 | SC1 — For :882, the discriminator distinguishes late lock release from leaked lock or wrong identity (exact-run `done`, actual release, reader observation compared) | ✓ VERIFIED | Calibration row (clean-release classifier, real joined lifecycle) intact in `calibration.jsonl`; `calibration-refused.jsonl` 7 refusal rows intact; applied to 30/30 covered attempts in `attempts.jsonl` (all clean-release, 0 matching red — confirmed on disk) |
| T2 | SC2 — For :1003, the discriminator distinguishes lag from failed enqueue, wrong identity, or competing consumer (eligible enqueue + committed claims followed) | ✓ VERIFIED | FLK-05 calibration row intact (actual :1002 read, boot-frozen MAILER gate, right-censoring); real red classified as lag shape `done-poll-precedes-enqueue-completion` — row preserved in ledger |
| T3 | SC3 — Each shipped correction carries its own red-before/green-after + ×20 isolated no-retry proof, verified separately and together, original assertions byte-for-byte | ✓ VERIFIED | Sealed rows intact: contrast-red (natural fail-first, 34s before fix commit `5e505622`), contrast-green on `67670df1`, proof batch 20 unique slots + passed result in `proof.jsonl` (on disk); gate 116/116 sealed in `156-QUALIFICATION.md` + gate log sha `09c03598…` matching; frozen test/helper sha256 attestations recorded — historical, untouched by 159-03 |
| T4 | 01 — Overwrite test joins its actual done read + lock assertion to correct writer, claim generation, release outcome | ✓ VERIFIED | `calibration.jsonl` FLK-04 row present with route-returned run ID, claim generation, CAS release commit, exact :882 read — verified on disk |
| T5 | 01 — Outbox test independently joins actual count read to effective gate, producer commit, exact delivery-pass touches | ✓ VERIFIED | `calibration.jsonl` FLK-05 row present (actual :1002 read, effective MAILER.enabled at producer decision, enqueue CAS results, censored pass schedule) |
| T6 | 01 — Missing coverage blocks diagnosis; calibration/controls earn zero proof credit | ✓ VERIFIED | 7 durable refusal rows in `calibration-refused.jsonl` on disk; `countsToward` separation preserved in ledger schema |
| T7 | 02 — Per-boundary attempts/unknowns/cause/confidence/authorization; shared loaded launch earns no shared proof credit | ✓ VERIFIED | `attempts.jsonl` exactly 143 rows (unchanged since phase close — `wc -l` 143), append-only; loaded replays carry `unknownAttributionLoaded`, never counted (schema intact) |
| T8 | 02 — Every unmatched boundary stops at declared cap or earlier discriminator stop and goes immediately to owner, never auto-closes | ✓ VERIFIED | FLK-04 route row (stop at budget-expiry 30/30) + terminal `keep-open` owner decision row (line 143 of attempts.jsonl, owner @jmaillot, dated 2026-12-06, REOPENED trigger) — verified verbatim on disk; FLK-05 stopped earlier at supported mechanism |
| T9 | 02 — A fix route requires independent causal attribution and comparable P1 fail-first evidence at its own boundary | ✓ VERIFIED | FLK-05 route row intact (natural red `diag-c1-FLK-05-iso-26-2649779`, exactly one cause class `product-bug` high, frozen matched recipe); FLK-04 never auto-promoted — route snapshot in keep-open row confirms `owner-review`, `matchingRed: 0` |
| T10 | 03 — Fixed boundary: sealed matched red before edits, own comparable green, 20/20 fresh passes on correction-only tree | ✓ VERIFIED | contrast-red sealed before fix commit (wall-clock ordering in rows); honest green refusal on `5e505622` retained; contrast-green on `67670df1` with comparability attestation; proof batch rows intact. **Historical SHA note:** shipped server.js is now `c565b348…` after 159-03 hygiene repair — the qualification SHA `67670df1` remains the historical provenance anchor, per the Phase-159 exact-SHA qualification handoff |
| T11 | 03 — Integrated candidate with only qualified corrections: first-attempt unfiltered green across all eight suites with live disposable PostgreSQL matrix before promotion | ✓ VERIFIED | Sealed qualify-intent/qualify-result machine rows in `156-QUALIFICATION.md` intact on disk; gate log sha256 `09c03598…` matches sealed row; 11 named live pg cases; 0 DSN strings in gate log — all re-checked on current artifacts |
| T12 | 03 — No proof borrowed between boundaries; exception/keep-open remain not fixed; original assertions and first reds intact | ✓ VERIFIED | FLK-04 `proof-step-status: not-applicable` row intact (zero proof slots consumed); frozen test/helper sha256 attestations unchanged (test bytes untouched by 159-03 — server.js-only hygiene); first reds intact (`150-full-suite.log` present in evidence/; refusal rows preserved); FLK-04.md/FLK-05.md appends strictly append-only (last commit on those files = `384e9345`, phase-156 close — unchanged since, `git log` confirmed) |
| T13 | 03 — Completed bookkeeping audit is distinct from a fixed phase; unresolved requirements and non-green gates remain explicitly open | ✓ VERIFIED | REQUIREMENTS.md FLK-04 still `[ ]` with truthful keep-open note (verified on disk line 12); FLK-04 stays `Keep-open (owner-review — not fixed, reopened budget routed to a later cycle)` in the traceability table; 156-QUALIFICATION.md reads "**FLK-04: not fixed**" (line 19, verified); ROADMAP Phase-156 checkbox now `[x]` (completed 2026-12-06) — this is the **owner-accepted close** from the UAT end-of-phase acknowledgment (human checkpoint passed 5/5), not a completion-implication: the goal-wording divergence was explicitly reconciled in UAT item 5, and FLK-04's keep-open state remains on every requirement surface |

**Score:** 13/13 truths verified (0 present, behavior-unverified)

**Goal-wording note (honesty — preserved, now owner-resolved):** the ROADMAP goal sentence says both transients are "root-caused and fixed". FLK-04 is NOT fixed this cycle — it terminated as an owner-adjudicated `keep-open` (protocol-sanctioned under P6/P7: immediate owner checkpoint, dated decision, reopening trigger, zero proof credit, cause class honestly undeclared pending the reopened budget). All three ROADMAP **Success Criteria** are TRUE as written (SC1/SC2 are discriminator criteria; SC3 scopes to "each shipped correction" — FLK-05 is the only shipped correction). Plan 156-03's instruction "if either is not fixed, record phase goal not met" has no literal-phrase record; substantively equivalent statements exist in REQUIREMENTS.md (`[ ]`), FLK-04.md ("Not fixed … remains open"), 156-QUALIFICATION.md ("FLK-04: not fixed"), and the ledger route snapshot. This divergence was surfaced to the owner (UAT item 5) and **accepted at the human checkpoint on 2026-12-06** — it is no longer an open flag, but the honest verdict on FLK-04 remains: keep-open, not fixed, by design.

### Deferred Items

| # | Item | Addressed In | Evidence |
|---|------|-------------|----------|
| 1 | FLK-04 root-cause + fix (reopened diagnostic budget: 2 cycles, ≤30 isolated, alternating, traced, anchor-equivalent bytes) | Subsequent session-cycle per owner ruling 2026-12-06; Phase 159 ledger (QLG-01) records it as an explicit exception if still unresolved at close | keep-open decision row in attempts.jsonl (verified line 143); 156-ROUTE.md owner-decision section; FLK-04.md outcome section; 156-03-SUMMARY handoff ("NOT Phase 159's gate") |
| 2 | FLK-05 exact-SHA ordinary qualification on the unchanged full gate | Phase 159 (QLG-02) | 156-QUALIFICATION.md ("independent proofs do not transfer across SHAs"); FLK-05.md disposition citing `67670df1` |
| 3 | Review findings WR-01 (re-land double-failure logging honesty) + IN-01 (persistent alert-loss marker) | Post-159 / owner-routed authorized correction — candidate `67670df1` bytes were frozen for the Phase-159 handoff | 156-REVIEW.md + 156-REVIEW-DISPOSITION.md (0 open findings) |

### Required Artifacts

| Artifact | Expected | Status | Details (current, 2026-12-07) |
|----------|----------|--------|---------|
| `diagnostics/driver.mjs` | Shared launcher + calibration/diagnosis/contrast/proof/qualify audits | ✓ VERIFIED | Present (3094 lines, +9 from 159-03 hygiene formatting); sealed audit sentinel runs are historical evidence, not re-measured |
| `diagnostics/capture-lock.mjs` | Restore-lock observation + classifier | ✓ VERIFIED | Present; imported by driver |
| `diagnostics/capture-outbox.mjs` | Outbox producer/reader/consumer observation + classifier | ✓ VERIFIED | Present; imported by driver |
| `diagnostics/reader-preload.mjs` | Hashed, env-gated, reversible statement observer | ✓ VERIFIED | Present; sha attested in ledger rows |
| `evidence/calibration.jsonl` | Joined actual runs + overhead + negative-control separation | ✓ VERIFIED | 2 real joined calibration rows intact on disk |
| `evidence/calibration-refused.jsonl` | Durable P4 refusal record | ✓ VERIFIED | 7 rows intact incl. two live FLK-05 transient manifestations |
| `evidence/attempts.jsonl` | Append-only intents/first outcomes/routes/decisions | ✓ VERIFIED | 143 rows (verified count); terminal keep-open row intact; unchanged since `5438ff5b` |
| `156-HISTORICAL.md` | Per-boundary archive coordinates, independent indeterminate provenance | ✓ VERIFIED | Provenance roles separated; `not recorded in cited archive` markers present |
| `156-ROUTE.md` | Predeclared budget, independent dispositions, owner decisions, reopening triggers | ✓ VERIFIED | Both terminal routes + dated owner ruling recorded |
| `evidence/contrast.jsonl` | Sealed red + green with honest refusals | ✓ VERIFIED | 3 rows: contrast-red (natural fail-first), contrast-refused (`5e505622`), contrast-green (`67670df1`) |
| `evidence/proof.jsonl` | 20/20 batch + FLK-04 not-applicable | ✓ VERIFIED | 23 rows: batch + 20 unique slots + batch-result passed + FLK-04 step-2 not-applicable |
| `evidence/156-QUALIFICATION.md` | Candidate composition + gate result machine rows | ✓ VERIFIED | qualify-intent/qualify-result sealed; gate log sha matches; composition table reads "FLK-04: not fixed" |
| `evidence/156-03-gate.log` | 8-suite gate output | ✓ VERIFIED | sha256 `09c03598…` matches sealed row; tail `tests 116 / pass 116 / fail 0 / skipped 0`; 11 pg-matrix live cases; zero DSN strings |
| `evidence/150-full-suite.log` | Retained owner-provided raw Phase-150 red (P4) | ✓ VERIFIED | sha256 `f88368d6…` matches every ledger/doc reference |
| `server.js` (FLK-05 correction, historical) | tx-join terminal CAS + eligible claims, scoped tx ops only | ✓ VERIFIED (historical provenance) | Fix candidate `67670df1` remains the qualified/proof/gate SHA on every sealed row. **Current HEAD server.js = `c565b348…`** (159-03 hygiene repair: claimsEligible + prettier hunks at `370b2e09`/`7a6eb2a4`, owner confirm-close) — no longer byte-equal to the frozen candidate, which is exactly why Phase 159 QLG-02 owns the exact-SHA ordinary qualification. No 156 evidence row references the current bytes, so nothing in this phase's evidence chain is invalidated |
| FLK-04.md / FLK-05.md appends | Independent dispositions after frozen prefix | ✓ VERIFIED | Located at `.planning/milestones/v3.23-phases/154-evidence-intake-proof-protocol/evidence/`; last modified at phase-close commit `384e9345` (git log confirmed — untouched by 159-03); strictly append-only history |

### Key Link Verification

| From | To | Via | Status | Details |
|------|----|-----|--------|---------|
| `diagnostics/driver.mjs` | `evidence/calibration.jsonl` | intent + redacted first outcome + independently joined attribution per attempt/boundary | ✓ WIRED | Driver imports and audits the ledger contents (sentinel `CAPTURE_OK` sealed at initial verification; ledger rows intact) |
| `156-ROUTE.md` | `evidence/attempts.jsonl` | Boundary ID, evidence coordinates, frozen contrast recipe | ✓ WIRED | Route doc cites `diag-c1-FLK-05-iso-26-2649779` + frozen recipe; matching route row present in the 143-row ledger |
| `evidence/156-QUALIFICATION.md` | `156-ROUTE.md` | Branch authorization; correction-only vs integrated SHA mapping | ✓ WIRED | QUALIFICATION maps FLK-05 fix-route → `67670df1` (historical) and FLK-04 ROUTE_BLOCKED → no patch; composition table verified on disk |

### Data-Flow Trace (Level 4)

Sealed at initial verification — every value chain verified then (digests, wall clocks, attempt IDs re-verified by no-launch audits). Re-checked artifact-only: all sealed rows remain digest-bound and unchanged.

| Artifact | Data Variable | Source | Produces Real Data | Status |
|----------|---------------|--------|--------------------|--------|
| `proof.jsonl` slots | per-slot exit/TAP/stdout sha | Real fixture launches on correction-only `67670df1` bytes (historical) | Yes — sealed digests | ✓ FLOWING (sealed) |
| `156-QUALIFICATION.md` gate rows | gateSummary/matrixEvidence | Real one-shot 8-suite run on owned disposable PG | Yes — gate log on disk matches sealed sha256 | ✓ FLOWING (sealed) |
| `contrast.jsonl` red | redTap/redExit/stdout sha | Real natural red `diag-c1-FLK-05-iso-26-2649779` | Yes — wall clocks, exit 1, TAP fail 1 consistent across rows | ✓ FLOWING (sealed) |
| `attempts.jsonl` classifications | joined statement planes | Real traced launches on anchor bytes | Yes — mechanism evidence quoted identically in route + contrast rows | ✓ FLOWING (sealed) |
| `server.js` fix (historical `67670df1`) | claims visibility with `done` | Real DB tx exercised by the original :960 case | Yes — 20 isolated proof slots + gate assert claims-after-done on candidate bytes | ✓ FLOWING (sealed; current HEAD bytes differ post-159-03 hygiene — covered by Phase-159 QLG-02) |

### Behavioral Spot-Checks

Initial verification ran all live audits (11 audit verbs, one full-suite regression 3384/3351/0/33 exit 0 at then-HEAD). Re-verification is artifact-only per orchestrator instruction — sealed evidence NOT re-measured. On-disk integrity checks only:

| Behavior | Command | Result | Status |
|----------|---------|--------|--------|
| Evidence tree intact | `ls diagnostics evidence` | All 4 diagnostics + 8 evidence artifacts present | ✓ PASS |
| Ledger append-only size | `grep -c "" evidence/attempts.jsonl` | 143 rows (matches sealed count; no post-close mutation) | ✓ PASS |
| FLK-04 keep-open row intact | grep `keep-open` attempts.jsonl | Terminal owner decision row (dated 2026-12-06, REOPENED trigger, routeSnapshot 30/30, matchingRed 0) | ✓ PASS |
| FLK-04 not-fixed record | grep 156-QUALIFICATION.md / REQUIREMENTS.md | "**FLK-04: not fixed**" present; REQUIREMENTS.md FLK-04 `[ ]` with keep-open note | ✓ PASS |
| FLK records untouched since close | `git log -- FLK-04.md FLK-05.md` | Last commit `384e9345` (156 close) — no 159-03 changes | ✓ PASS |
| Server.js current sha | `sha256sum server.js` | `c565b348…` (post-159-03 hygiene) — recorded as post-phase history, not a 156 regression; historical references stay `67670df1` | ✓ PASS (documented) |
| Phase-156 UAT resolution | read 156-UAT.md frontmatter + summary | `status: complete`, 5/5 pass, 0 pending — all human_verification items resolved 2026-12-06T20:05Z | ✓ PASS |

### Probe Execution

| Probe | Command | Result | Status |
|-------|---------|--------|--------|
| (none conventional) | no `scripts/*/tests/probe-*.sh`; no probe declared in PLAN/SUMMARY files | — | N/A |
| Phase probe equivalents (sealed) | driver's 11 no-launch audit verbs — all ran live at initial verification | all sentinels observed: CAPTURE_OK, CONTROLS_OK, DIAGNOSIS_AUDIT_OK, DECISIONS_AUDIT_OK, FIX_ROUTE_OK, ROUTE_BLOCKED, CONTRAST_OK, PROOF_AUDIT_OK, FIX_STEP_OK ×2, CLOSURE_AUDIT_OK | ✓ PASS (sealed; not re-measured) |

### Requirements Coverage

| Requirement | Source Plan | Description | Status | Evidence |
|-------------|------------|-------------|--------|----------|
| FLK-05 | 156-01, 156-02, 156-03 | :1003 outbox-claims transient root-caused and fixed with red/green + ×20 no-retry proof | ✓ SATISFIED (phase-level; exact-SHA ordinary qualification owned by Phase 159) | Root cause `done-poll-precedes-enqueue-completion` (product-bug, high — exactly one cause class); fix shipped at `67670df1` (historical qualification SHA); red-before/green-after sealed; 20/20 proof; gate 116/116 live-matrix; full suite green at phase close; REQUIREMENTS.md `[x]` |
| FLK-04 | 156-01, 156-02, 156-03 | :882 restore_lock transient root-caused and fixed | ⚠ DEFERRED by owner adjudication — **not fixed, honestly open (keep-open by design)** | 30/30 isolated attempts clean, zero matching red, zero named mechanism → `owner-review` at the declared cap; immediate owner checkpoint answered; terminal `keep-open` with reopening trigger + reopened budget routed to a subsequent session-cycle; REQUIREMENTS.md `[ ]` with truthful note; zero proof credit, no manufactured records |

**Orphaned requirements:** none — REQUIREMENTS.md traceability maps exactly FLK-04 and FLK-05 to Phase 156, and all three plans declare both IDs.
**Split-consistency check (re-verified on current artifacts):** FLK-05-complete / FLK-04-keep-open remains consistent across every surface: REQUIREMENTS.md (checkbox states + traceability rows), FLK-04.md / FLK-05.md dispositions (untouched since close), 156-QUALIFICATION.md composition table, proof.jsonl step-status row, sealed audit sentinels, and ROADMAP (plans `[x]`, phase box `[x]` post-UAT owner acceptance — divergence reconciled at the human checkpoint, not silently absorbed). No record implies FLK-04 completion; independence rule P8 held.

### Anti-Patterns Found

| File | Line | Pattern | Severity | Impact |
|------|------|---------|----------|--------|
| — | — | No TBD/FIXME/XXX/TODO/HACK/PLACEHOLDER debt markers in phase files (driver, capture adapters, evidence) | — | Debt-marker gate: clean |
| server.js (historical `67670df1`) | 4362–4366 | WR-01: catch-block log asserts "re-landed" before attempting; re-land failure swallowed | ⚠ Warning — **dispositioned `deferred`** (0 open findings at close) | Failure-path observability only; deferred because candidate bytes were frozen for Phase 159 — which has since shipped (159-03 hygiene touched server.js), so WR-01/IN-01 resolution is owned by post-159 review |
| server.js @ `5e505622` | — | IN-02: intermediate commit alone drops claims on sqlite (bisect hazard) | ℹ Info — `skipped` (documented, history append-only) | Superseded by `67670df1`; both ancestors of HEAD |
| `.planning/STATE.md` frontmatter | — | Stale bookkeeping at initial verification | ⚠ Warning — **closed**: corrected at phase close per UAT item 5c | Resolved |

### Prohibition Dispositions (judgment tier — resolved via human checkpoint)

Per the phase's must_haves.prohibitions (all `status: resolved`, `verification: judgment`): the initial verification flagged all 4 as non-authoritative LLM-judge PASS; the end-of-phase human checkpoint (156-UAT, 2026-12-06T20:05Z) has since confirmed each. **Resolution is now human-authorized — no longer unverified:**

| # | Prohibition | LLM-judge verdict (initial) | Human resolution (156-UAT) |
|---|-------------|-----------------------------|----------------------------|
| P-1 | FLK-04 safety: no destructive restore/backup admitted merely to show a cleared lock | PASS — no lock-path or mutual-exclusion change shipped (diff-verified) | pass — human confirmed |
| P-2 | FLK-04 transparency: no swept lock / unproven zero-leakage / exception presented as repaired | PASS — every record says not-fixed/open; ROADMAP box unchecked at the time; phase box checked later only at the owner-accepted close | pass — human confirmed (post-UAT checkbox check documented above) |
| P-3 | FLK-05 safety: claims not made green via mail-enablement, audience broadening, or claim-as-sent | PASS — MAILER.enabled gate, recipient union, dedup key, DR skip, delivery semantics preserved in shipped diff | pass — human confirmed |
| P-4 | FLK-05 transparency: restored data not concealed by a permanently running history row | PASS-with-note — best-effort re-land under transition guard; WR-01 recorded and owner-deferred | pass — human confirmed incl. WR-01 deferral acceptance |

### Human Verification Required

**None outstanding.** All 5 items from the initial verification (4 judgment-tier prohibitions + end-of-phase acknowledgment) were resolved by the end-of-phase human checkpoint — see `156-UAT.md` (status `complete`, 5/5 pass, 0 pending, updated 2026-12-06T20:05Z), including: keep-open handoff matching the 2026-12-06 ruling; ROADMAP goal-wording reconciliation accepted; Phase 159 citing exact SHA `67670df1…` for FLK-05; STATE.md frontmatter staleness corrected at close.

### Gaps Summary

**No blocking gaps.** This re-verification refreshed a stale covered digest (server.js and driver.mjs changed post-verification via the 159-03 hygiene repair at `370b2e09`/`7a6eb2a4` with owner confirm-close). All 13 must-have truths re-verified against current artifacts: the evidence tree is intact and unchanged since phase close (attempts.jsonl still exactly 143 rows; FLK records last touched at `384e9345`; gate log and calibration/contrast/proof rows digested and present). The FLK-05 fix provenance remains historical SHA `67670df1` — the current server.js bytes (`c565b348…`) are post-phase hygiene and are owned by the Phase-159 exact-SHA qualification (QLG-02), not by this phase's evidence chain. The FLK-04 branch remains owner-adjudicated keep-open — **by design, not fixed** — routed to a subsequent session-cycle under the reopened budget; every requirement surface still says so.

**Next action:** Phase 159 carries FLK-04 as an explicit open exception in the QLG-01 ledger and owns the FLK-05 exact-SHA ordinary qualification on the current bytes.

---

_Verified: 2026-12-07T00:00:00Z_
_Verifier: the agent (gsd-verifier)_
