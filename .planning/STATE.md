---
gsd_state_version: "1.0"
milestone: v3.24
milestone_name: Close Everything by Fixing
current_phase: 167
current_phase_name: Integrated Qualification & Ledger Closure
status: executing
stopped_at: Completed 167-15-PLAN.md — Phase 167 CLOSED, v3.24 milestone closed
last_updated: "2026-12-09T22:15:00.000Z"
state_head: cb813d22ffe5e9070138cbc5317156750a63d397
progress:
  total_phases: 8
  completed_phases: 6
  total_plans: 50
  completed_plans: 44
  percent: 88
---

# Project State — Projects Studio

*Last updated: 2026-12-07 — v3.24 roadmap created*

## Project Reference

**Core value:** Self-hosted, zero-dependency, multi-tenant project-management workspace — hand-rolled Node server (server.js ~14k lines), Vite SPA under src/, dual-engine SQLite/Postgres, backup/restore (local+S3+FTP+SMB), OIDC SSO, bilingual wiki, MCP agent surface (64 tools).

**Current focus:** Phase 167 — Integrated Qualification & Ledger Closure

## Current Position

**Milestone:** v3.24 Close Everything by Fixing — **CLOSED (2026-12-09)**
**Phase:** 167 (Integrated Qualification & Ledger Closure) — **COMPLETE**
**Plan:** 15 of 15 (01–12 executed; 167-13 re-executed to GREEN after the owner Q13 Combo decision — supersession #8 at f2178433, SC1 audit exit 0, proof-verdict row appended; 167-14 executed with owner Q14 Option A — supersession #9 at 20881f73, ledger verified green; 167-15 executed — the close amendments)
**Status:** PHASE COMPLETE — v3.24 closed on the sealed candidate `20881f734c6c086a0aecdd8c4ed31097d238c17d`. Next action: `/gsd-verify-work` / milestone audit (`/gsd-complete-milestone`), not another phase.

**Progress:**[████████░░] 88%

```
[██████--] 6/8 phases (v3.24)
```

**Suite baseline (re-frozen 2026-12-09, owner D-05):** tests 3528 / pass 3494 / fail 0 / skipped 34, exit 0 — OBSERVED at the gate window's seal `c41da9907b2050ca326ab3185ecbe36376e22472` (167-10, [167-GATE.md](phases/167-integrated-qualification-ledger-closure/167-GATE.md)); multiset identity + named allowance replaces the frozen 33-name list. Supersedes the v3.23 frozen reference 3384/3351/0/33 at candidate `7a6eb2a458c49b6a02018fb645d1b6a8ab9dd046` (amended, not asserted alongside).

## Performance Metrics

| Metric | Value |
|--------|-------|
| Phases planned | 8 (160–167) |
| Requirements mapped | 13/13 |
| Plans executed | 0 |
| Gate status | green (v3.23 close) |
**Per-Plan Metrics:**

| Plan | Duration | Tasks | Files |
|------|----------|-------|-------|
| Phase 161 P01 | 5m | 3 tasks | 6 files |
| Phase 161 P02 | 11m | 3 tasks | 39 files |
| Phase 161 P03 | ~22m | 3 tasks | 38 files |
| Phase 161 P04 | ~35m | 3 tasks | 5 files |
| Phase 161 P05 | ~50 min | 3 tasks | 83 files |
| Phase 165 P165-01 | 11 min | 3 tasks | 11 files |
| Phase 165 P02 | 96m | 3 tasks | 8 files |
| Phase 165 P03 | 4m | 3 tasks | 5 files |
| Phase 165 P04 | 3 min | 4 tasks | 1 files |
| Phase 166 P01 | 12 min | 3 tasks | 3 files (+1 planning doc) |
| Phase 166 P02 | ~10 min | 2 tasks | 1 file (+4 planning docs) |
| Phase 166 P03 | ~10 min | 3 tasks | 6 files (+3 planning docs) |
| Phase 165 P165-05 | 25 min | 2 tasks | 8 files |
| Phase 165 P06 | 35m | 3 tasks | 10 files |
| Phase 167 P01 | 3 min | 3 tasks | 6 files |
| Phase 167 P02 | 4 min | 3 tasks | 9 files |
| Phase 167 P03 | 5 min | 2 tasks | 10 files |
| Phase 167 P08 | 5 min | 2 tasks | 2 files |
| Phase 167 P09 | 36m | 2 tasks | 2 files |
| Phase 167 P04 | 1 min | 2 tasks | 2 files |
| Phase 167 P05 | 3 min | 2 tasks | 4 files |
| Phase 167 P05 | 3 min | 2 tasks | 4 files |
| Phase 167 P06 | 16m | 3 tasks | 8 files |
| Phase 167 P07 | 47m | 3 tasks | 4 files |
| Phase 167 P10 | ~75m | 3 tasks | 13 files |
| Phase 167 P13 | ~64m | 2 tasks (1 halted by design) | 2 files |
| Phase 167 P13 (re-exec) | 95m | 2 tasks | 4 commits (fix + seal + evidence ×2) |
| Phase 167 P15 | 4m | 2 tasks | 4 planning files (REQUIREMENTS/ROADMAP/MILESTONES/STATE) |

## Roadmap Summary (v3.24)

| Phase | Goal | Requirements |
|-------|------|--------------|
| 160 Evidence Intake & Baseline Freeze | Frozen, verified evidence baseline; early WAL/D89 diagnosis | (serves all) |
| 161 WAL-02 Commit & Fresh-Reader Contract | Adapter-seam fix, dual-engine proven | ENV-02 |
| 162 FLK-03 Owned Listener & Boot | EADDRINUSE :35055 fixed root-cause | FLAKE-01 |
| 163 FLK-04 Restore Lock Lifecycle | One durable lock owner per restore attempt | FLAKE-02 |
| 164 FLK-06 Upload Completion & Cleanup | Upload 413 divergence fixed root-cause | FLAKE-03 |
| 165 D89-01 CI Restore Readiness | SC1 met at real seam under CI load | ENV-01 |
| 166 Hardening & Carried Debt | IN-01/02, timing-safe compares, debt reconciliation | HARD-01..03, DEBT-01..03 — ALL COMPLETE (166-01..03) |
| 167 Integrated Qualification & Ledger Closure | Clean gate + append-only all-`fixed` ledger | QUAL-01..02 |

## Accumulated Context

### Decisions

- Owner decision 2026-12-07: consume sealed reopening triggers — FLK-03/FLK-06/D89-01/WAL-02 reopen for FIX, not re-adjudication.
- FLK-04 reopened budget routed here per the 2026-12-06 ruling.
- House standard for every fix: matched fail-first evidence → correction at identified cause → 20/20 first-attempt proof slots (no retries, no masking) → clean ordinary gate on integrated candidate. Zero retry masking and root-cause-not-mask remain absolute.
- WAL-02/D89-01 honest fixes may cross zero-DDL / infra constraints — flag at plan-phase if so.
- Verify-don't-reimplement for DEBT-01/DEBT-02 (independently corroborated by two researchers).
- v3.23 evidence is append-only: verify seals at original refs; new dispositions appended, never rewritten.
- [Phase 161]: 161-01 owner gates: local Docker postgres approved as non-matrix real-PG vehicle; CI lane unavailable (local-only campaign); release identity resolved via route (a) upstream with byte correspondence vs 7a6eb2a4…
- [Phase 161]: Plan 02 hunt outcome: 12/12 green negatives, NO qualifying miss (12/30 budget, reserve 0/6, zero stop-bar hits); executor recommended Branch B stop-and-escalate; OWNER OVERRIDE: Branch A 'diagnosis accepted — proceed to fix'; 161-DIAGNOSIS.md written honestly (cause class undetermined), Plan 03 bounded to SQLite tx commit-boundary hardening candidate, fix qualification may not rest on green negatives, standing watch ACTIVE
- [Phase 161]: D-10 CI cycle owner-resolved LOCAL-ONLY executed as planned: manifest deviation row recorded, CI attempts 13-24 not executed, never silently skipped
- [Phase 161]: Plan 03 landed SQLite tx commit-boundary hardening (commit 826488bc, diagnosis-gated per DIAGNOSIS §7): commit verified before sqliteTx resolves, fail-closed on ambiguous completion, original commit error never masked; pragmas byte-identical (D-03 upheld); matched 12-cell contrast at corrected SHA all green — no red, diagnosis not reopened; WAL-02 NOT claimed fixed/retired, standing watch ACTIVE; attestation row (allowlist clean) feeds Plan 05 gate
- [Phase 161]: Plan 04: harness engine-parameterized (GSD_WAL_TRACE_BACKEND sqlite|pg), pg dev run green with 4-facet verdicts; disclosed fixture deviation (pg grant API 22003, int4 granted_at, server.js outside allowlist) + Rule 1 test-polarity correction to sealed bar; guard attestation sha 180be22b ready for Plan 05
- [Phase 161]: Plan 05: all four proof batches 20/20 first-attempt on BOTH engines (no D-29/D-31 escalation — PG via approved disposable Docker 17.11); gate 3389/3356/0/33 with exact frozen skip digest (+5 delta = Plan 04's authorized unit tests); WAL-02 retired-with-open-causal-gap, owner-signed
- [Phase 162]: Release-identity healed at 878c85cdcb0b7e81ea4e4638b55ba46afbae9f88 (v3.24.4): pin 3.22.2->3.24.2, lock 3.22.1->3.24.2 (settles pre-existing dirty delta), CHANGELOG heading added - metadata only, no assertion semantics change; release-identity.test green at heal SHA. Owner approved create-heal route for 162-01 Task 2 source-pin gate.
- [Phase 162]: Hunt outcome Branch B (owner, 2026-12-07, verbatim 'Branch B - stop (Recommended)'): intact green-negative, 17/17 sealed cells first-attempt, 741 boots, 0 FLK-03 reds (2 designed controls only), cause unresolved, SC1 unmet, no fail-first credit. Plans 162-03/04/05 not launched; 162-DISPOSITION.md terminal; FLAKE-01 keep-open with verbatim reopening trigger. Cumulative local sampling: 155 (722 boots) + 162 (741 boots), all controls intact.
- [Phase 165]: 165-01: diagnostics rig sealed at anchor 0ecb2007; classifier widened to 3 instance-seam predicates with seamSite; tracer D89-TRACER-01 ran end-to-end green (no-bundle shape)
- [Phase 165]: 165-02: campaign dispatched at origin/main 247fabe4 (push-to-main-without-tag approved; tag deferred to 165-04)
- [Phase 165]: 165-02: budget exhausted honestly (SC1 OPEN); 1 CI + 6 local degraded natural bundles recorded as owner-routing material per DEC-158-D89 reopening trigger
- [Phase 165]: Verdict indistinguishable-with-this-bundle sealed: no full+repairedSeamPass ci-dispatch bundle exists; Bundle ref = budget-exhausted row
- [Phase 165]: 165-03 branches: no-correction-authorized (SC2 OPEN) + ab-not-authorized (SC3 OPEN); d89-ab.yml never built; owner decision 'carry OPEN'
- [Phase 165]: 165-04 executed as designed BLOCKED (orchestrator: dispatch as-is): no fix-green candidate exists, zero slots spent — proof 20/20 + PG contrast 6/6 untouched; no engine-scope-decision row (decision never exercised); two launch-refused rows record candidate/proof refusals; release-sequencing deferred (no bump/tag — orchestrator handles AGENTS.md release)
- [Phase 165]: POST-PHASE FINDING (orchestrator falsification, 2026-12-08): the carried classifier's `legIsFull` requires `journal_mode` to be a STRING but the live test emits `pragma journal_mode`).get()` = OBJECT `{journal_mode:'wal'}` — proven by grading the six committed D89H raw bundles: as-emitted all `degraded`, with the object unwrapped ALL SIX grade `full` + `repairedSeamPass:true` at instance-seam pre_restore (rowNull both legs, ticks 1492-1493, deadline 60000). The same unwrapping applies to the D89W-05 CI red. The campaign's "no qualifying bundle" was an instrument false negative, not a clean negative; VERIFICATION.md 165 records it. Re-grade + re-adjudication is carried to the owner: fix legIsFull to accept the live shape (or unwrap at capture), re-grade the retained bundles, then decide SC1 credit vs re-capture. Budget stays exhausted; nothing re-labelled silently.
- [Phase 166]: 166-01: passTokenOk helper lives in new root module pass-token.mjs (Rule 3 deviation — server.js boots on import, not unit-testable directly); unset-env prechecks kept at call sites outside the helper; claimsEligible restructured as awaited IIFE, catch preserves 156-03 best-effort re-land verbatim, no bare `= false` default (D-03). Suite 3418/3384/0/34 (skip delta +1 environmental). Pre-existing lint errors (118) confined to .planning/**/diagnostics — deferred-items.md.
- [Phase 166]: 166-02: D-02 guard GO (pre-edit SHA e4195371 pinned; no byte-seal of driver.mjs found in 156/159 evidence tree — only string refs + preload SHAs); suppress-pattern removed in place per D-01, historical referent documented pointing at Git history + sealed serverPatchNote rows + 157-HISTORICAL.md; sealed evidence bytes untouched (append-only honored); post-edit SHA 08bad06d receipted in SUMMARY.
- [Phase 165]: 165-05: sealed diagnosis amended append-only (Amendment 1, seal 591e8eb2): 'no full bundle exists' withdrawn as instrument artefact; six D89H bundles re-grade full/true at venue local (tapSha256-pinned) — no SC1 credit (D-03 join rule); verdict literal unchanged, basis amended; SC1 OPEN pending 165-06
- [Phase 165]: 165-06: ENV-01 marked complete on the instrument's own mechanical credit gate; SC1 stays OPEN on the honest negative (run 48244914334: named D89 case passed at the fixed classifier, no bundle emitted); causal question governed by reopenTriggerD89
- [Phase 165]: 165-06: single owner-authorized CI re-capture slot D89R-01 spent exactly once with a durable pre-download dispatch marker pushed to branch d89-recapture; budget sealed at 6/6/18/20/6, never extended
- [Phase 167]: Q1 Route A ratified (owner, 2026-12-09): node-globals declaration + ^_ config + 3 by-symbol exemptions citing seal digests; no ignores, no rule-off — Zero sealed bytes changed — pre-edit SHA pins + seal grep guard; both instruments re-verified green post-batch (audit hunt exit 0, PREFLIGHT_OK)
- [Phase 167]: 167-02: format gate closed pre-seal via 5-file scoped prettier --write + pre/post digest receipts; MN-01 compose tag-or-digest guard and MN-02 pass-token source predicate both ship with proven negative cases
- [Phase 167]: 167-03: fakeSmtp deduped into test/helpers/fake-smtp.mjs (canonical shape + MN-04 socket error handler); {srv,port,messages} suites adapt at call site via live LF-normalised messages getter — nine suites 145/145 unchanged, zero assertion edits
- [Phase 167]: 167-08: pg-contrast tool sealed in Wave 1 — parseDeclaration refuses a batch whose declared table is absent (Runs: line / pair-count mismatch, named DeclarationError); declaration rows precede observations; DSN env-only (POSTGRES_TEST_URL/GSD_WAL_TRACE_PG_URL), never argv/row/stdout; not-exercisable + reason + exit 0 is the D-08 honest alternative — The seal is unforgiving: any non-planning edit after it invalidates the qualification, so the batch must consume a tool that already exists and can refuse rather than produce a comfortable green
- [Phase 167]: 167-08: --audit-redaction scans *.jsonl/*.md under --out (default: 167 phase evidence dir), prints file names + match kinds only, exit 1 on any hit; probe failure rows carry err.code only, never err.message — no connection detail can reach a row or stdout — T-167-20 mitigation: a DSN with credentials must never cross into a committed artifact or a log line
- [Phase 167]: audit-sc1 evidence root defaults to the repo root; --evidence re-roots ALL registry source resolution (plan's 167-*/evidence/ default honored as the batch rows' registry home)
- [Phase 167]: per-lane raw retention vocabulary: 161 file+digest, 167 rawPath+sha, 164 embedded rawTail hashed into rawSha256, 163 digest-only resolved via lane rawRoot
- [Phase 167]: minSlots completeness enforced at lane assembly (runAudit), not auditLane — the decision engine audits the rows it is given
- [Phase 167]: 161 manifest 'attempt' field is the slot index, not a launch counter; the launch-attempt key is registry-declared (flk-06 only)
- [Phase 167]: 167-04: MN-06 DEPLOY.md bullet rewritten from the read code paths (mailer.js:279, server.js:15760, MAILER.enabled gates at 3290/3418/4415/4804/7182) — mailer disabled at boot on invalid MAIL_REPLY_TO, notification/alert kinds skipped, 'sending is refused' claim removed
- [Phase 167]: 167-04: MN-07 resolved prose-only — §10 names one authoritative production update path (docker compose pull && docker compose up -d, published image), --build framed as local compose/Dockerfile development only, no fenced snippet touched (oidc-docs pins safe); MN-04/06/07 receipted as terminal fixed with live-read digests in evidence/carry-list-receipt.json
- [Phase 167]: Verb map fixed and frozen from 167-05: lane/contrast/audit-sc1 declared before their modules exist — later plans may not edit scripts/qualify.mjs; 167-10 asserts every declared verb resolves pre-seal
- [Phase 167]: Seal pins not-yet-written inputs honestly as {missing:true}+missingInputs (lane-runner until 167-07); real seal in 167-10 asserts missingInputs === []
- [Phase 167]: Dispatch contract: target main(argv) gets argv verbatim with the verb kept (proof-gate selects on it, others drop it); proof/verify-ledger routing proven with stub modules only
- [Phase 167]: Aggregate proof gate scopes bars per lane (167-11/12 sets); locateVerbatim records the raw source slice; verify-ledger gained --sealed-prefix-file for 167-15's post-commit re-assertion
- [Phase 167 / 167-11]: Owner decisions Q7/Q8/Q9 ratified (supersessions #3–#5, all owner-authorized); the seal is final at candidateSha eec707502b7daab63f198622f4b128ac3c55d989 — lane-runner now emits flk-06 proof-load rows (164 load PROCEDURE, not 164 identity checks); FLK-04 and FLK-06 requalified 20/20 first-attempt in cohorts 167-requal-flk04/167-requal-flk06, both proof gates PASS all bars incl. --require-load-liveness; 164 pins byte-unchanged. Later supersession is forbidden without a fresh owner decision.
- [Phase 167]: Q2 Route A honored in lane-runner: 164's upload-preload.mjs reused via NODE_OPTIONS=--import (no sealed byte touched)
- [Phase 167]: Ambient POSTGRES_TEST_URL scrubbed unconditionally — pg WAL lane reads GSD_WAL_TRACE_PG_URL from env ONLY (D-25)
- [Phase 167]: gate.mjs D-06 attestation = gate's own claim, EMPTY only when zero failure/cancel marks observed (159 attestation-empty shape)
- [Phase 167]: Q4 Route A (owner, 2026-12-09): D-06 amended to the named substitution — frozen 33-name reference byte-identical, deltas named in skip-allowance.txt
- [Phase 167]: Q5 Route A (owner): gate candidateSha 64-hex vs seal 40-hex contract mismatch fixed in b67af54f; seal superseded once (b96dc47c preserved byte-exact)
- [Phase 167]: Q6 Route A (owner): instrument-name collision — a test NAME contained the literal '# SKIP', making the sealed extraction nondeterministic; fixed name-only (c41da990), seal superseded again per Q5 procedure, false-positive allowance line removed
- [Phase 167]: 167-10 GATE GREEN at sealed candidate c41da9907b2050ca326ab3185ecbe36376e22472: 3528/3494/0/34, exit 0, multiset digest 7b68e6aa…, allowance +2/-1 all named verbatim, D-06 EMPTY; re-frozen figures 3528/3494/34 ready for the QUAL-01 amendment in 167-15
- [Phase 167 / 167-13]: owner Q13 Combo executed (2026-12-09) as ONE supersession #8 (fix commit f2178433, seal re-pinned, prior seal 85c66bdd preserved byte-exact): Route 3 — audit-sc1.mjs amended once (a) evidence-dir-relative rawPath resolves against the rows-file dir as second base (the seam lived in the auditor alone; proof-gate.mjs untouched), (b) node --test spec-reporter ✔/✖/skip lines + ℹ footers parse as TAP-equivalent evidence points, (c) a single-ratified-waiver registry — 3 regression tests, Q1-style pre/post digest receipts (proof-gate + lane-runner digests unchanged); Route 1 — the three requal batches re-run and re-keyed to f2178433 (flk-04 20/20, flk-06 20/20 + proof-load, wal-02 80/80 four cohorts, PG cohorts via per-slot fresh containers with --slot-start + select-1 gate), all proof gates PASS, prior 85c66bdd rows + halted refusal record superseded verbatim under evidence/superseded/; Route 2 — the 20 unrecoverable 163 raw logs are a named, bounded waiver (rawPresent honest false ×20 in the report, lane bars waived:20); NO waiver for the spec-reporter class (resolved by the fix: wal-02 selectorVerified 80/80) or the dual-candidate class (resolved by re-key: cohortKey 160/160). SC1 audit exit 0 GREEN — four lanes hold, 160/160 slot rows pass, causality holds all lanes; proof aggregate PROOF_AGGREGATE_OK — ONE proof-verdict row at f2178433, {lanes:3, slots:120}. QUAL-01/QUAL-02 complete. A PG/WAL-PAIR transient container-vehicle failure (slot 8, trace never written) was superseded verbatim per the Q12 precedent and the cohort re-ran fresh 20/20. No further supersession without a fresh owner decision.
- [Phase 167 / 167-14]: owner Q14 Option A executed (2026-12-09) as supersession #9 (fix commit 20881f73, seal re-pinned, prior seal f2178433 preserved byte-exact at 167-SEAL-superseded-f2178433.json): the Wave-1 KINDS allowlist in retire.mjs was stale relative to the manifest the sealed plans produced — widened by exactly three kinds (provenance, sc1-waiver, proof-verdict-summary; the 18 refusal lines of the superseded verdict name nothing else), pin test updated in the SAME commit; the three retirement receipts (WAL-02 e7086cd7…, D89-01 faad086c…, FLK-03 fb8fc1ec…) verify green; verify-ledger {ok:true, appendOnly:true, pathSafety:true, redaction:clean} over 31 rows with the 30550-byte pre-append prefix (b768655f…) re-asserted non-vacuously via --sealed-prefix-file. QUAL-02 complete. No further supersession without a fresh owner decision.
- [Phase 167 / 167-15]: PHASE CLOSED (2026-12-09) — REQUIREMENTS/ROADMAP/MILESTONES amended to the terminal-honest state per owner decisions D-01/D-03/D-05 (QUAL-01 re-frozen at 3528/3494/0/34 + sealed SHA 20881f73, stale v3.23 text amended not asserted alongside; QUAL-02 bar replaced by the terminal-disposition bar citing 167-DISPOSITION-LEDGER.md; FLAKE-01 checkbox closed on the dated bounded-negative terminal amendment pointing at 162-DISPOSITION.md; ENV-01 carries the sealed honest negative run 48244914334 with reopenTriggerD89 CONSUMED); ROADMAP history appended (Phase 162 closure note, Phase 167 close, progress row 15/15); MILESTONES gained the v3.24 closeout with the three honestly carried gaps. Close verification: --verify-drift exit 0 at 20881f73; LEDGER_VERIFY_OK non-vacuously (30550-byte pre-append prefix b768655f… re-asserted via --sealed-prefix-file — the plan's own mechanism, because after a commit verify-ledger alone compares the file to itself); manifest consistency: seal/gate/proof-verdict/retirement rows all present — gate measured at its execution window's seal c41da990 (167-10), proof verdict at the SC1 window's seal f2178433 (167-13), live seal re-pointed to 20881f73 by the owner-authorized Q14 supersession (#9), non-planning tree drift-verified across the whole chain. Ordinary gate deliberately NOT re-run at a later HEAD (a second, weaker measurement would invite substitution). KNOWN INSTRUMENT DEFECT (deferred, owner-gated): verify-ledger.mjs:173 compares the sealed prefix's BYTE length to text.length (UTF-16 chars) — the default HEAD-comparison invocation false-refuses on a multibyte manifest ("35734 bytes vs 35867"); the --sealed-prefix-file path is unaffected; a one-line byte-vs-byte fix requires a fresh owner decision (supersession #10 is forbidden without one). [RESOLVED 2026-12-10 by the post-closure hardening batch, commit a6de3caa — the phase-167 seal was already shipped (v3.25.8), the tree is no longer sealed, and the fix is byte-vs-byte (Buffer) with the --sealed-prefix-file hook intact; the real 167 evidence/seal bytes are untouched.]

### Todos

- (from research) Acquire matching CI runner and real PostgreSQL access before Phase 161/165 planning.
- Resolve `restore-probe` timing-safe scope with owner before Phase 166 execution (owner-gated, not in named scope).
- docker-compose image tag: distinguish validated Compose config from authorized image publication (Phase 166).

### Blockers

- 167-12 Task-3 blocker RESOLVED (2026-12-09, owner Q12 rulings (a)+(c) ratified): supersession #7 executed — pg-contrast --run selector shipped (85c66bdd), seal re-pinned to 85c66bdd, redaction-audit scope/allowlist ruling recorded in the manifest. Contrast batch 6/6 observed green at 85c66bdd. WAL-02 80/80 gate-green at 43b7792a (dual-candidate record flagged in 167-12-SUMMARY for 167-13's cross-lane audit).
- 167-13 RESOLVED GREEN (2026-12-09, owner Q13 Combo ratified and executed as supersession #8): SC1 audit exit 0 at seal f2178433eafab5e243d0604caa695281ea90929d — four lanes hold (160/160 slot rows; 20 waived per the ratified 163 raw-logs waiver, values honest), proof-verdict row appended ({lanes:3, slots:120}, audit holds). All four prior refusal classes resolved: spec-reporter vocabulary (auditor fix), rawPath base seam (auditor fix), dual-candidate keying (re-key re-runs), 163 raw logs (ratified waiver). 167-14 may run.
- 167-14 EXECUTED (2026-12-09, owner Q14 Option A ratified and executed as supersession #9): verify-ledger honestly refused the Q13 manifest rows at close (18 lines — 15 provenance rows, the sc1-waiver, the proof-verdict-summary) because the Wave-1 KINDS allowlist was frozen before those plans produced their rows. Resolved by widening retire.mjs KINDS by exactly the three carried kinds (fix commit 20881f73, pin test same commit), supersession #9 re-sealed at 20881f734c6c086a0aecdd8c4ed31097d238c17d (prior seal preserved byte-exact), and the three retirement receipts verified green ({ok, appendOnly, pathSafety, redaction} all hold, 31 rows, 30550-byte pre-append prefix re-asserted). 167-15 may run.
- 167-15 EXECUTED — PHASE 167 CLOSED (2026-12-09): all close assertions green — `--verify-drift` exit 0 at seal 20881f73 (non-planning tree untouched since the seal), `verify-ledger` OK non-vacuously via the recorded 30550-byte prefix (`--sealed-prefix-file`, sha b768655f… re-asserted), manifest rows seal/gate/proof-verdict/retirement ×3 all present with the chain-reconciled candidate SHAs (gate c41da990, proof f2178433, live seal 20881f73). The default no-override verify-ledger invocation false-refuses on the sealed instrument's string-length-vs-byte-length comparison (multibyte manifest) — deferred as an owner-gated one-line fix, never silently patched into sealed bytes. No further supersession without a fresh owner decision. [The deferred verify-ledger defect was RESOLVED 2026-12-10 by the post-closure hardening batch: commit a6de3caa fixes the byte-vs-byte comparison + WR-05 clean refusals; the phase's evidence/seal history is untouched.]
- Post-closure hardening batch EXECUTED (2026-12-10, after v3.25.8 shipped — the seal no longer constrains work): REVIEW.md findings resolved with regression tests — CR-01 (retire upstream-manifest write-guard widened to a phase-directory invariant, 690d6a3f), WR-01 (proof-gate lane mode validates --candidate, 530cd8a3), WR-02 (allowance reconciliation matches parsed entries only, 08f6ee88), WR-03 (audit-sc1 corrupt JSONL → honest inspectable refusal, 416de515), WR-04 (pg-contrast direction derived from the engine pair, b411d1a1), WR-05 (verify-ledger clean refusals + the deferred UTF-16 byte-vs-byte fix, a6de3caa); regression suite 42de19ce. Info items IN-01 (duplicated comment) fixed in the WR-03 commit; IN-02..IN-07 intentionally not fixed (info-severity, non-trivial). Qualify suites 122/122, lint 0, format:check green.
- 165-04 executed as designed BLOCKED and recorded honestly (2026-12-08): no fix-green candidate exists → launch-refused rows for candidate-seal/PG-contrast and proof-dispatch; release-sequencing `deferred` (no bump, no tag; orchestrator handles the AGENTS.md session release). Proof 20/20 + PG contrast 6/6 untouched. SC1–SC4 all OPEN — owner must extend watch budget, authorise an induced capture (D-06), or carry the gap

## Session Continuity

**Last session:** 2026-12-09T22:15:00Z
**Stopped at:** Completed 167-15-PLAN.md (Phase 167 CLOSED — terminal-honest amendments landed, close verification green at seal 20881f73, v3.24 milestone closed)

**Last action:** 167-15 amendments + close verification committed; drift exit 0, LEDGER_VERIFY_OK non-vacuously (prefix b768655f… re-asserted), STATE/ROADMAP/REQUIREMENTS/MILESTONES updated
**Next action:** `/gsd-verify-work` (milestone-level) / `/gsd-complete-milestone` — NOT another phase. The verify-ledger string-vs-byte length defect (verify-ledger.mjs:173) and all REVIEW.md findings (CR-01, WR-01..WR-05) are RESOLVED by the post-closure hardening batch (commits 690d6a3f, 530cd8a3, 08f6ee88, 416de515, b411d1a1, a6de3caa, tests 42de19ce); info items IN-02..IN-07 intentionally carried.
**Recent commits:** v3.25.0 (release + version heal), v3.25.1 (legIsFull fix + re-grade), v3.25.2 (lint hygiene + reseal). docker-publish succeeded on all three tags.
