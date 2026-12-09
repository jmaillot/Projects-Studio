# Roadmap: Projects Studio

## v3.24 — Close Everything by Fixing

**Milestone goal:** Eliminate every outstanding item in the ledger by actually fixing it — no keep-open routes, no standing watches left. Owner decision (2026-12-07) consumes the sealed reopening triggers on FLK-03/FLK-06/D89-01/WAL-02.

**Coverage:** 13/13 v1 requirements mapped ✓ (FLAKE-01..03, ENV-01..02, HARD-01..03, DEBT-01..03, QUAL-01..02)

## Phases

- [x] **Phase 160: Evidence Intake & Baseline Freeze** - Pin baseline SHA, sealed v3.23 evidence, skip multiset and predeclared signatures/proof slots; capture baseline witnesses for WAL-02, D89-01 and all three flakes before any overlapping edits; start WAL-02 and D89-01 diagnosis campaigns early
- [x] **Phase 161: WAL-02 Commit & Fresh-Reader Contract** - Fix the db-adapter WAL-visibility quirk at the adapter seam, proven on SQLite AND PostgreSQL
- [x] **Phase 162: FLK-03 Owned Listener & Boot** - Fix the groups-config-api EADDRINUSE :35055 flake root-cause via owned test-listener lifecycle — **CLOSED Branch B (bounded-negative, owner 2026-12-07)**: sealed hunt 17/17 cells, 741 boots, 0 FLK-03 reds (designed controls only), cause unresolved, SC1 unmet, no fail-first credit; plans 03–05 not launched; FLAKE-01 keep-open with verbatim reopening trigger ([162-DISPOSITION.md](.planning/phases/162-flk-03-owned-listener-boot/162-DISPOSITION.md)) **[v3.24 close, 2026-12-09]** the sealed reopening trigger above was CONSUMED by owner decision 2026-12-09 and FLAKE-01 closed **terminal-honest** (the bounded negative is carried as-is — no root-cause fix made, staged, or credited; never proof of absence); record: [167-DISPOSITION-LEDGER.md §FLK-03](.planning/phases/167-integrated-qualification-ledger-closure/167-DISPOSITION-LEDGER.md) — the historical Branch B record above is retained unchanged
- [x] **Phase 163: FLK-04 Restore Lock Lifecycle** - Fix the restore-overwrite :882 restore_lock flake with one durable lock owner per restore attempt *(completed 2026-12-08 — verification 29/29 PASSED (22 phase-contract + 7 gap-closure truths); fail-first discharged by sealed owner rulings, Amendments 1–4; gap closure 163-05 closed CR-01/WR-03/WR-06)*
- [x] **Phase 164: FLK-06 Upload Completion & Cleanup** - Fix the upload 413 same-SHA divergence at the uploadBinary seam (pending-cleanup vs failed-cleanup vs writer ordering) (completed 2026-12-08)
- [x] **Phase 165: D89-01 CI Restore Readiness** - Fix the restore-instance pollDb timeout under CI load at the identified cause — **closed carried-OPEN (2026-12-09)**: sealed evidence base built (6 CI bundles + 6 hunt reds + sealed diagnosis + CI venues); falsification corrected (classifier `legIsFull` object-shape false-negative) via Amendment 1 (sealed `591e8eb2…`, original seal `fbf0c7bd…` intact, 6 retained bundles re-grade `full` at `venue:local`); Gap-3 retention fixed (parsed bundle + raw TAP persisted, grade re-derived at import) and the single authorized D89R-01 CI re-capture spent exactly once (run 48244914334) with an honest negative — the named case PASSED on the real runner (`no-bundle`), SC1 not credited, nothing re-labelled. SC1–SC4 stay OPEN under `reopenTriggerD89`; Gap-4 (proof slots/PG contrast/retirement) routed to Phase 167 QUAL-01/QUAL-02
- [x] **Phase 166: Hardening & Carried Debt** - IN-01/IN-02, timing-safe compares, MAIL_REPLY_TO/docs/compose, oidcMode getter verification, seed status reconciliation
- [x] **Phase 167: Integrated Qualification & Ledger Closure** - Clean ordinary gate on the final candidate; append-only ledger closure with every scoped item at a terminal honest disposition — **CLOSED (2026-12-09)**: sealed final candidate `20881f73…` (20881f734c6c086a0aecdd8c4ed31097d238c17d, supersession chain #1–#9, prior seals preserved byte-exact, drift-verified at every step); observed gate 3528 tests / 3494 pass / 0 fail / 34 skipped, exit 0 (measured at the gate window's seal `c41da990…`, 167-10), D-06 attestation EMPTY; SC1 audit GREEN (four lanes hold, 160/160 slot rows pass — 20 per the named ratified waiver), proof verdict {lanes:3, slots:120} (wal-02=80, flk-04=20, flk-06=20); eight-row terminal ledger ([167-DISPOSITION-LEDGER.md](.planning/phases/167-integrated-qualification-ledger-closure/167-DISPOSITION-LEDGER.md)) with the three sealed triggers consumed (WAL-02 watch RETIRED, reopenTriggerD89 CONSUMED, FLK-03 trigger CONSUMED); honest carried gaps: D89-01 terminal-unmet, FLK-03 bounded negative

## Phase Details

### Phase 160: Evidence Intake & Baseline Freeze

**Goal**: All subsequent fix work replays against a frozen, verified evidence baseline — no diagnosis or correction perturbs another lane's replay conditions, and WAL-02/D89-01 diagnosis campaigns start here with evidence v3.23 never obtained.
**Depends on**: Nothing (first phase)
**Requirements**: none directly (serves all — baseline freeze for FLAKE-01..03, ENV-01, ENV-02)
**Success Criteria** (what must be TRUE):
  1. The baseline SHA, Phase 159 ledger records, sealed evidence digests and the frozen 33-name skip multiset are verified at their original refs, with archive path mappings resolved
  2. Signatures, controls, stop bars, safe capture fields, path allowlists and 20/20 proof-slot budgets are predeclared in writing for each fix lane before any code changes
  3. Baseline witnesses for WAL-02 (fresh-reader probes), D89-01 (restore-instance seam) and all three flakes are captured against the unchanged tree before overlapping edits begin
  4. WAL-02 and D89-01 diagnosis campaigns have started independently (runner access, real PG availability, storage/quota inventory confirmed or escalated)

**Plans:** 5 plans

Plans:
- [x] 160-01-PLAN.md — Verification intake & path mappings (D-18 mapping table, skip-reference locate/reconstruct, index hygiene)
- [x] 160-02-PLAN.md — Lane contracts write & hash-seal (160-CONTRACTS.md, five sealed lane sections)
- [x] 160-03-PLAN.md — Identity-complete baseline witnesses at HEAD (five lanes, evidence/ dirs)
- [x] 160-04-PLAN.md — Availability inventory & precondition resolution (runner/PG/storage, D-15 rows)
- [x] 160-05-PLAN.md — SC1–SC4 reconciliation & joint owner freeze sign-off (D-19)

### Phase 161: WAL-02 Commit & Fresh-Reader Contract

**Goal**: The db-adapter owns commit completion and fresh-reader visibility — a post-commit write is always visible to a new independent reader on the same database, on both engines, retiring the WAL-02 standing watch by fix.
**Depends on**: Phase 160
**Requirements**: ENV-02
**Success Criteria** (what must be TRUE):
  1. A qualifying old miss (independent same-DB read sees stale data after commit) is captured as matched fail-first evidence before any correction
  2. After the adapter-seam fix, fresh independent post-commit reads are proven on SQLite AND PostgreSQL — transaction-local read-your-writes, fresh visibility, held snapshots and rollback each verified separately per engine
  3. No checkpoint-as-barrier is used; checkpointing exists only at a physical file publication boundary if evidence demands it (any zero-DDL relaxation flagged at plan-phase and owner-approved)
  4. WAL-SEQ and WAL-PAIR proof slots run 20/20 first-attempt with no retries, and the standing watch retirement is recorded for the Phase 167 ledger

**Plans**: 5/5 plans complete

Plans:
**Wave 1**
- [x] 161-01-PLAN.md — Preflight & seal: contract addendum (hunt budget/bars), evidence scaffold + manifest, owner gates (PG/CI/release-identity, D-30)

**Wave 2** *(blocked on Wave 1 completion)*
- [x] 161-02-PLAN.md — Fail-first parameter-space hunt on local+CI within the sealed budget; diagnosis note gating the fix (D-04) or honest stop

**Wave 3** *(blocked on Wave 2 completion)*
- [x] 161-03-PLAN.md — Diagnosis-gated adapter-seam correction + matched same-machine load contrast + exact-SHA attestation

**Wave 4** *(blocked on Wave 3 completion)*
- [x] 161-04-PLAN.md — Harness pg backend mode (engine-parameterized Step A–E, 4-facet parity, baseline-drift guard)

**Wave 5** *(blocked on Wave 4 completion)*
- [x] 161-05-PLAN.md — Proof slots 20/20 ×4 batches, ordinary qualification gate, watch-retirement record + owner receipt

### Phase 162: FLK-03 Owned Listener & Boot

**Goal**: The groups-config-api EADDRINUSE :35055 flake is fixed root-cause — the test child owns its listener lifecycle end to end, and the same-signature failure identity is honored.
**Depends on**: Phase 160
**Requirements**: FLAKE-01
**Success Criteria** (what must be TRUE):
  1. Matched fail-first evidence reproduces the EADDRINUSE :35055 signature (traced Phase 149 raw logs admissible as historical evidence, verified at their original ref) before any correction
  2. The actual test listener holds the OS-assigned endpoint with proven readiness and owned teardown — overlapping boots and the occupied explicit-port refusal both behave correctly
  3. The fix is credited only on the same-signature failure identity; proof slots run 20/20 first-attempt with no retries
  4. Any loaded witness that uses the changed boot helper is reattested

**Plans**: 5 plans

Plans:
**Wave 1**
- [x] 162-01-PLAN.md — Seal the local matrix, approve upstream release/source provenance, and calibrate evidence capture ✅ (source pin 878c85cd, calibration OK)

**Wave 2** *(blocked on Wave 1 completion)*
- [x] 162-02-PLAN.md — Run bounded fail-first hunt; record diagnosis and blocking owner route ✅ (green-negative 17/17; Branch B stop)

**Wave 3** *(blocked on Wave 2 and authorized diagnosis)* — **NOT LAUNCHED: Branch B stop**
- [ ] 162-03-PLAN.md — Land the scoped child-owned listener and verify overlapping boots, refusal and teardown

**Wave 4** *(blocked on Wave 3 and authorized diagnosis)* — **NOT LAUNCHED: Branch B stop**
- [ ] 162-04-PLAN.md — Marker/readiness parity and matched local contrast at the corrected SHA

**Wave 5** *(blocked on Wave 4 and authorized diagnosis)* — **NOT LAUNCHED: Branch B stop**
- [ ] 162-05-PLAN.md — Two 20/20 proof batches, one ordinary reattestation, and joint owner receipt

Cross-cutting constraints: local-only; append-only first-attempt evidence; no correction or qualification after Branch B; no causal credit without the sealed matched identity.

### Phase 163: FLK-04 Restore Lock Lifecycle

**Goal**: The restore-overwrite :882 restore_lock flake is fixed root-cause — exactly one durable lock owner per restore attempt, with the reopened budget executed to completion (NOT another keep-open adjudication).
**Depends on**: Phase 160 (and Phase 161 if DB ownership is implicated)
**Requirements**: FLAKE-02
**Success Criteria** (what must be TRUE):
  1. The :882 assertion is joined to the exact run, claimant, release CAS and commit scope; late, ineffective, foreign or invisible release are discriminated with matched fail-first evidence
  2. The narrow correction lands without weakening global exclusion — holder/contender refusal, original release boundary, subsequent success and failure cleanup all verified
  3. Proof slots run 20/20 first-attempt with no retries; FLK-05 remains a separate guard (no evidence conflation)
  4. Zero retry masking and zero assertion weakening — the ordinary gate stays clean on the lane's candidate

**Plans**: 5 plans (incl. 1 gap-closure) 5 (4 original + 1 gap-closure)
- [x] 163-01-PLAN.md — Fail-first evidence rig: 156 harness extended with token-identity fields, budget executed to honest completion per owner rulings (Amendments 1–4), sealed diagnosis note (D-07/D-08/D-09)
- [x] 163-02-PLAN.md — Token-identity correction in server.js: attempt-token CAS seam, claim-after-token ordering at three route funnels, identity-bearing 409s (restore-route scope, ratified), dead-run-only sweep (D-01/D-02/D-03/D-05)
- [x] 163-03-PLAN.md — Release lifecycle in export/restore.js: exit-gate release on success/fail/throw, loud CAS loss (D-04/D-06)
- [x] 163-04-PLAN.md — 20/20 first-attempt SQLite proof slots, ordinary gate clean, SC4 assert-strength audit, sealed proof record
- [x] 163-05-PLAN.md (gap closure) — Heartbeat-attributed lock liveness: crashed claim healed in one boot (CR-01), live-claim preservation (WR-03), PG cells model real crash shapes (WR-06); no DDL, sealed export/restore.js untouched

### Phase 164: FLK-06 Upload Completion & Cleanup

**Goal**: The upload 413 same-SHA divergence is fixed root-cause — uploadBinary owns the response and the partial-file lifetime, with pending-cleanup vs failed-cleanup vs writer-open ordering distinguished.
**Depends on**: Phase 160
**Requirements**: FLAKE-03
**Success Criteria** (what must be TRUE):
  1. The historical leftover-file signature is matched with the effective limit, rejecting layer and writer/cleanup chronology captured as fail-first evidence
  2. Where proven, writer close and cleanup are joined to overflow completion — successful and boundary uploads keep the keyed 413 and immediate artifact absence
  3. The local-vs-CI divergence mechanism is documented and corrected; UPL-01's disposition is not borrowed as proof
  4. Proof slots run 20/20 first-attempt with no retries, and liveness under affected load holds

**Plans:** 6/6 plans complete

Plans:
- [x] 164-01-PLAN.md — Upload chronology rig: observer preload + join/classify adapter + slot driver with baseline/anchor pins (D-05/D-06)
- [x] 164-02-PLAN.md — Fail-first campaign: historical signature match, natural reject-time rate, model-labelled injected-latency red, writer-open and abort classes
- [x] 164-03-PLAN.md — Identically instrumented real-CI diagnosis run (D-09) + sealed 164-DIAGNOSIS.md gating the fix (D-11)
- [x] 164-04-PLAN.md — Ordered close→unlink→reject funnel inside `uploadBinary`, loud failed-cleanup, red→green contrast, sealed candidate
- [x] 164-05-PLAN.md — Per-caller ordered-cleanup + boundary + abandoned-upload cells in `test/upload.test.mjs` (D-13)
- [x] 164-06-PLAN.md — 20/20 first-attempt proof slots, liveness under load, ordinary gate, sealed 164-PROOF.md

### Phase 165: D89-01 CI Restore Readiness

**Goal**: The restore-instance pollDb timeout under CI load is fixed at the identified cause — SC1 finally met at the real restore-instance seam under representative CI load, retiring the sealed reopening trigger by fix.
**Depends on**: Phase 160 (diagnosis started there; qualification after Phases 161–163 stabilize restore/read boundaries)
**Requirements**: ENV-01

> **Post-release note (2026-12-08, v3.25.0):** `audit anchor` / `audit contract` now report drift on
> `package.json` + `package-lock.json` + `CHANGELOG.md` + `test/release-identity.test.mjs` at HEAD —
> this is the EXPECTED release bump after the seals (release-sequencing `deferred` → orchestrator
> release), not tampering. The last green anchor/contract run at the sealed state is the phase
> evidence; post-bump integrity is asserted against the anchor and the release commit's restricted
> delta (only those four files). `package-lock` diff-nonempty at the v3.25.0 heal (3.24.5 → 3.25.0)
> is part of that restricted set.
**Success Criteria** (what must be TRUE):
  1. Diagnosis against the unchanged baseline first — temp storage, quota, scratch bytes/inodes and runner capacity conditions measured, with the discriminating timeout joined to the actual restore-instance seam (not the sibling, not an early boot failure)
  2. The correction lands at the identified cause (CI infra or TMPDIR policy where evidence demands); `pollDb` deadlines and predicates are preserved, not relaxed
  3. If provisioning is causal, it is codified in the actual CI job with a demonstrated matched A/B; D89 is not conflated with WAL
  4. SC1 is met under representative CI load with proof slots run 20/20 first-attempt — no new watch replaces the fix

**Plans**: 4/4 executed + 2 gap-closure plans (gap_closure from `165-VERIFICATION.md` gaps 1–3)

Plans:
**Wave 1**
- [x] 165-01-PLAN.md — Diagnostics rig: tracer slot end-to-end, carried classifier + fixtures, spawn-free controls, sealed budget/anchor

**Wave 2** *(blocked on Wave 1)*
- [x] 165-02-PLAN.md — CI venue: `d89-diagnosis` dispatch job, inert `d89-proof.yml`, disclosure row, bounded watch campaign + parallel local hunt

**Wave 3** *(blocked on Wave 2)*
- [x] 165-03-PLAN.md — Seal `165-DIAGNOSIS.md` (the gate), land the diagnosis-gated correction, matched A/B in the real CI job

**Wave 4** *(blocked on Wave 3)*
- [x] 165-04-PLAN.md — Proof 20/20 first-attempt at one candidate SHA, Docker-PG contrast, sealed `165-PROOF.md`, retirement evidence *(executed as designed BLOCKED: no fix-green candidate exists — zero slots spent, proof 20/20 + PG contrast 6/6 untouched, no seal forged; launch-refused ×2 + release-sequencing `deferred` rows recorded; SC1–SC4 all OPEN; release handled by orchestrator)*

**Gap closure** *(independent of each other — both Wave 1)*
- [x] 165-05-PLAN.md — Append-only amendment to the sealed `165-DIAGNOSIS.md`: mechanical re-grade of the six retained hunt bundles through the fixed classifier, resealed as an amendment, original seal preserved, no credit claimed
- [x] 165-06-PLAN.md — Gap-3 retention fix (parsed bundle + raw TAP persisted and the grade re-derived at import) + the single owner-authorised CI re-capture at the fixed classifier *(executed as designed HONEST NEGATIVE: slot spent exactly once — run 48244914334, retention succeeded, TAP committed; the named case passed on the real runner → `no-bundle`, SC1 not credited, no re-labelling)*

### Phase 166: Hardening & Carried Debt

**Goal**: The advisory hardening candidates and carried debt rows are closed with verified contracts — suppress-pattern removed, uninitialized read hardened, timing-safe compares applied, deploy/seed records reconciled to reality.
**Depends on**: Phase 163 (IN-02 lands after restore lock work; FLK-05 recheck)
**Requirements**: HARD-01, HARD-02, HARD-03, DEBT-01, DEBT-02, DEBT-03
**Success Criteria** (what must be TRUE):
  1. The `void SERVER_PATCH_TEMPLATE` suppress-pattern is removed from the Phase 156 evidence driver with any suppressed behavior now handled explicitly (archived driver preserved)
  2. `let claimsEligible` in server.js has definite assignment or explicit initialization with claims-eligibility behavior unchanged
  3. All 5 named internal routes (`reminder-pass`, `webhook-pass`, `email-pass`, `backup-scheduler-pass`, `backup-rotation-pass`) use one fixed-size timing-safe comparison — no secret-dependent prechecks, no length-leaking fallback, rejection behavior preserved (`oidc-clock` unchanged; `restore-probe` scope owner-gated)
  4. MAIL_REPLY_TO is verified as actually read in mailer.js (configured/unset/invalid behaviors), DEPLOY.md §mailer documents it accurately, and the docker-compose.yml stale image tag is corrected
  5. The inert `api.oidcMode` getter removal is verified at the release candidate (verify, not reimplement) and SEED-261130 plus any other stale seed statuses are reconciled

**Plans**: 3 plans
- [x] 166-01-PLAN.md — HARD-03 timing-safe pass-route helper + HARD-02 `claimsEligible` definite assignment
- [x] 166-02-PLAN.md — HARD-01 suppress-pattern removal from the archived driver, behind the post-seal-hygiene guard
- [x] 166-03-PLAN.md — DEBT-01/02/03 carried-debt close (MAIL_REPLY_TO, compose `:latest`, oidcMode verify-only, seed statuses)

### Phase 167: Integrated Qualification & Ledger Closure

**Goal**: The combined tree qualifies clean on the ordinary gate and the disposition ledger closes with every scoped item `fixed` — no keep-open rows, no standing watches, sealed triggers retired by owner decision.
**Depends on**: Phases 161–166
**Requirements**: QUAL-01, QUAL-02
**Success Criteria** (what must be TRUE):
  1. Red→green causality and 20/20 reserved proof slots audited across all lanes — selector execution, first exits and raw logs checked; changed executed inputs requalified
  2. The uninstrumented ordinary gate at normal concurrency on the final SHA is clean: suite baseline held or improved (3384 tests / 3351 pass / 0 fail / 33 skipped, exit 0, exact skip-name multiset), lint/format/build green, D-06 attestation EMPTY (zero new flake signatures)
  3. The disposition ledger closes append-only with every scoped item marked `fixed` with exact-SHA proof — no keep-open rows remain from the v3.23 Known Gaps list
  4. The WAL-02 standing watch and D89-01 sealed trigger are retired by an owner decision recorded in the ledger

**Plans:** 15 plans (all executed; 167-13 re-executed to GREEN after the owner Q13 Combo decision — supersession #8 at f2178433; 167-14 executed after the owner Q14 Option A decision — supersession #9 at 20881f73)

**Wave 1** *(independent pre-seal writes — must all land before the seal)*
- [x] 167-01-PLAN.md — Lint gate to exit 0 (owner Q1 → globals/`^_` declaration + 3 named seal exemptions + 8 dead-declaration removals), sealed instruments re-attested
- [x] 167-02-PLAN.md — Format gate green on five red files (pre-seal, digest receipted) + MN-01 compose guard and MN-02 pass-token regression made discriminating
- [x] 167-03-PLAN.md — MN-04 shared `fakeSmtp` helper with socket error handler, nine email suites repointed
- [x] 167-08-PLAN.md — `pg-contrast.mjs` dual-engine tool: predeclared-table refusal, DSN env-only, redaction audit (offline-tested)
- [x] 167-09-PLAN.md — `audit-sc1.mjs` read-only four-lane auditor: selector/first-exit/raw verification, D89-01 audit-only, zero spawns

**Wave 2** *(dependent pre-seal writes)*
- [x] 167-04-PLAN.md — MN-06/MN-07 DEPLOY.md corrections against the code + carry-list receipt (MN-04/06/07 with digests)
- [x] 167-05-PLAN.md — `qualify` entry with fixed seven-verb map (lazy resolution) + one-shot `seal-candidate` with drift re-assertion
- [x] 167-06-PLAN.md — `proof-gate` (four vocabularies, 20/20), `retire` (verbatim trigger), `verify-ledger` (append-only) — negative fixtures per bar
- [x] 167-07-PLAN.md — `lane-runner` slot executor + `gate.mjs` ordinary-gate assertion with skip multiset and D-06 claim separation (owner Q2)

**Wave 3** *(seal + ordinary gate)*
- [x] 167-10-PLAN.md — One-shot seal at the final non-planning commit `c41da990…` (owner Q4 substitution allowance; Q5/Q6 supersession chain) → real gate green at that exact SHA: 3528/3494/0/34, multiset digest `7b68e6aa…`, allowance +2/−1 all named verbatim, D-06 EMPTY

**Wave 4** *(requalification + contrast)*
- [x] 167-11-PLAN.md — FLK-04 20/20 and FLK-06 20/20 requalified at the sealed candidate (`167-requal-*` cohorts)
- [x] 167-12-PLAN.md — WAL-02 80 slots in four cohorts (incl. PG) + PG contrast batch predeclared (owner Q3) run with the sealed tool, redaction audited → 80/80 first-attempt gate-green at 43b7792a; contrast 6/6 observed green at 85c66bdd via Q12 --run selector; scoped audit exit 0, DSN grep 0 hits; supersession #7

**Wave 5** *(SC1 audit + proof verdict)*
- [x] 167-13-PLAN.md — **RE-EXECUTED TO GREEN (2026-12-09) after the owner Q13 Combo decision landed as ONE supersession #8** (fix commit f2178433, prior seal 85c66bdd preserved byte-exact): Route 3 — sealed auditor amended once (evidence-dir-relative rawPath base resolution + spec-reporter ✔/✖ vocabulary as TAP-equivalent evidence points + the single ratified waiver registry), 3 regression tests, Q1-style pre/post digest receipts; Route 1 — the three requal batches re-run and re-keyed to the live seal f2178433 (flk-04 20/20, flk-06 20/20 + proof-load, wal-02 80/80 across four cohorts via per-slot fresh PG containers with --slot-start), all three proof gates PASS all bars, prior 85c66bdd rows + halted refusal record retained verbatim under evidence/superseded/; Route 2 — the 20 unrecoverable 163 raw logs carried as a named, bounded waiver (rawPresent honest false ×20, never silently dropped; NO waiver for the spec-reporter class — resolved by fix (b) — or the dual-candidate class — resolved by re-key). SC1 audit exit 0: four lanes hold, 160/160 slot rows pass, causality holds all lanes, d89-01 audit-only slots:0; proof aggregate PROOF_AGGREGATE_OK — ONE proof-verdict row at the sealed SHA, aggregate {lanes:3, slots:120} (wal-02=80, flk-04=20, flk-06=20). QUAL-01/QUAL-02 complete

**Wave 6** *(ledger close)*
- [x] 167-14-PLAN.md — **EXECUTED (2026-12-09) after the owner Q14 Option A decision landed as ONE supersession #9** (fix commit 20881f73, prior seal f2178433 preserved byte-exact): the Wave-1 KINDS allowlist in retire.mjs widened by exactly three kinds (provenance, sc1-waiver, proof-verdict-summary — the kinds the sealed manifest already carries; the superseded verdict's 18 refusal lines name nothing else), pin test updated in the same commit, qualify suites + lint + format:check green; the three retirement receipts appended through retire.mjs carry verbatim trigger text verified by substring equality (WAL-02 ← 161-ROUTE-WAL-RETIREMENT gating clause, joined e7086cd7…; D89-01 ← 165 diagnostics reopenTriggerD89, text equals the sealed field, joined faad086c…; FLK-03 ← 162-DISPOSITION §5, joined fb8fc1ec…) with the owner receipts captured 2026-12-09; verify-ledger green non-vacuously — {ok:true, appendOnly:true, pathSafety:true, redaction:clean} over 31 rows with the 30550-byte pre-append committed prefix (sha256 b768655f…) re-asserted via --sealed-prefix-file; ledger prefix record filled and its verify reference converted to a resolving link. QUAL-02 complete

**Wave 7** *(amendments + close)*
- [x] 167-15-PLAN.md — REQUIREMENTS/ROADMAP/MILESTONES amendments (D-03/D-05) + close verification and STATE handoff *(executed 2026-12-09: QUAL-01 re-frozen at 3528/3494/34 + sealed SHA 20881f73, QUAL-02 amended to the terminal bar (D-01), FLAKE-01/ENV-01 terminal-honest amendments, v3.24 milestone closeout, drift + verify-ledger + prefix re-assertion green at close)*

## Progress

| Phase | Plans Complete | Status | Completed |
|-------|----------------|--------|-----------|
| 160. Evidence Intake & Baseline Freeze | 0/0 | Not started | - |
| 161. WAL-02 Commit & Fresh-Reader Contract | 5/5 | Complete    | 2026-12-07 |
| 162. FLK-03 Owned Listener & Boot | 2/5 | Stopped (Branch B) | 2026-12-07 |
| 163. FLK-04 Restore Lock Lifecycle | 0/0 | Not started | - |
| 164. FLK-06 Upload Completion & Cleanup | 6/6 | Complete    | 2026-12-08 |
| 165. D89-01 CI Restore Readiness | 6/6 | Closed carried-OPEN (SC1–SC4 OPEN under reopenTriggerD89) | 2026-12-09 |
| 166. Hardening & Carried Debt | 3/3 | Complete    | 2026-12-09 |
| 167. Integrated Qualification & Ledger Closure | 15/15 | Complete (2026-12-09) — sealed candidate 20881f73 (supersession #9), observed gate 3528/3494/0/34 exit 0, SC1 GREEN, proof {lanes:3, slots:120}; honest carried gaps recorded (D89-01 terminal-unmet, FLK-03 bounded negative) | 2026-12-09 |

## Coverage

| Requirement | Phase |
|-------------|-------|
| FLAKE-01 | Phase 162 |
| FLAKE-02 | Phase 163 |
| FLAKE-03 | Phase 164 |
| ENV-01 | Phase 165 |
| ENV-02 | Phase 161 |
| HARD-01 | Phase 166 |
| HARD-02 | Phase 166 |
| HARD-03 | Phase 166 |
| DEBT-01 | Phase 166 |
| DEBT-02 | Phase 166 |
| DEBT-03 | Phase 166 || QUAL-01 | Phase 167 |
| QUAL-02 | Phase 167 |

Mapped: 13/13 v1 requirements ✓ — no orphans, no duplicates (FLAKE-01..03, ENV-01..02, HARD-01..03, DEBT-01..03, QUAL-01..02)
