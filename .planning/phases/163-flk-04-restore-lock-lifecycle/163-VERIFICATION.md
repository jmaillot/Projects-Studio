---
phase: 163-flk-04-restore-lock-lifecycle
verified: 2026-12-10T07:30:00Z
status: passed
owner_rulings: |
  2026-12-08 (owner): (1) CR-01 routed to gap-closure plan 163-05 (executed: heartbeat-attributed liveness, one-boot heal, WR-03/WR-06 closed, export/restore.js zero-diff, full suite 3406/3372/0/34). (2) D-03 scope RATIFIED as restore-routes-only — backup-side :11419 409 and scheduler refusal out of scope for this phase.
  Both rulings VERIFIED as discharged (2026-12-08T12:19Z): 163-05's mechanism was code-read, cell-verified on SQLite, and behaviorally proven LIVE on a real Postgres (throwaway :5433 container, 12/12 pg-matrix pass); the full suite was independently re-run and reconciles exactly (3406/3372/0/34).
  2026-12-10 (milestone-close re-verification): both rulings re-checked at the v3.24 close state — mechanism bytes unchanged since f2178433 (zero-diff, below); requalification lane carries 20/20 first-attempt at the integrated candidate (167 evidence, below); both rulings remain discharged with no new scope opened.
score: 29/29 must-haves verified (22 phase-contract truths — includes 2 override passes; the former PARTIAL 02-t3 discharged by owner ratification — plus 7/7 gap-closure plan-163-05 truths, all ✓ VERIFIED; 0 behavior-unverified)
covered_files:
  - .planning/phases/163-flk-04-restore-lock-lifecycle/163-01-PLAN.md
  - .planning/phases/163-flk-04-restore-lock-lifecycle/163-01-SUMMARY.md
  - .planning/phases/163-flk-04-restore-lock-lifecycle/163-02-PLAN.md
  - .planning/phases/163-flk-04-restore-lock-lifecycle/163-02-SUMMARY.md
  - .planning/phases/163-flk-04-restore-lock-lifecycle/163-03-PLAN.md
  - .planning/phases/163-flk-04-restore-lock-lifecycle/163-03-SUMMARY.md
  - .planning/phases/163-flk-04-restore-lock-lifecycle/163-04-PLAN.md
  - .planning/phases/163-flk-04-restore-lock-lifecycle/163-04-SUMMARY.md
  - .planning/phases/163-flk-04-restore-lock-lifecycle/163-05-PLAN.md
  - .planning/phases/163-flk-04-restore-lock-lifecycle/163-05-SUMMARY.md
  - .planning/phases/163-flk-04-restore-lock-lifecycle/163-DIAGNOSIS.md
  - .planning/phases/163-flk-04-restore-lock-lifecycle/163-PROOF.md
  - .planning/phases/163-flk-04-restore-lock-lifecycle/evidence/163-EVIDENCE-MANIFEST.jsonl
  - .planning/phases/167-integrated-qualification-ledger-closure/evidence/proof-flk04.jsonl
  - .planning/REQUIREMENTS.md
  - .planning/WINDOWS.md
  - export/restore.js
  - server.js
  - src/locales/de.json
  - src/locales/en.json
  - src/locales/es.json
  - src/locales/fr.json
  - src/locales/nl.json
  - test/pg-matrix.test.mjs
  - test/restore-overwrite.test.mjs
  - test/restore-routes.test.mjs
covered_digest: "v2:sha256:daf7fc6829e560ae4060716778959ac9e7789de4db99bc556d89c0802048e2c9"
behavior_unverified: 0
overrides_applied: 2
overrides:
  - must_have: "The :882 assertion is joined to the exact run, claimant, release CAS and commit scope; late, ineffective, foreign or invisible release are discriminated with matched fail-first evidence (ROADMAP SC1 — the 'matched fail-first evidence' clause)"
    reason: "Discharged by owner ruling recorded as sealed 163-DIAGNOSIS.md Amendment 4 (seal chain depth 5, seal c7d67d1b924f…): the fail-first rig was executed to honest exhaustion — 60/60 capture slots across two independent predeclared shapes (30 isolated traced + 30 traced full-suite-load, the historical red's actual shape), zero named-case reds, every lifecycle identity-complete clean-release; Amendment 3 refuted all three alternative mechanism hypotheses by build-attribution and byte-diff evidence; the 156-03 tx-join incidentally narrowed the done→release window, making reproduction unobtainable under current bytes. The gate was re-scoped to OPEN-under-structural-bars, and the join/discrimination machinery itself IS delivered and verified (D-09 identity blocks on all 53 capture rows, frozen 156-vocabulary classifier, SC1 class→discriminator mapping)."
    accepted_by: "owner (via sealed 163-DIAGNOSIS.md Amendment 4, append-only seal chain depth 5)"
    accepted_at: "2026-12-08T00:00:00Z"
  - must_have: "The qualifying :882 red exists as fresh traced, identity-complete, anchor-equivalent evidence captured on UNCHANGED baseline bytes (D-08) — before any token-model change (163-01 must_haves truth 1)"
    reason: "Same owner ruling (Amendment 4): the qualifying red was never captured despite both budgets consumed honestly (30/30 + 30/30, zero reds, zero masked retries, zero extensions per D-07). Amendment 4 supersedes the depth-1 seal's 'no product-byte edit before a qualifying sealed red' clause by append-only amendment and authorized the correction under structural bars (i)–(iv), all of which are verified below. This is NOT a keep-open adjudication — the correction landed and is proven."
    accepted_by: "owner (via sealed 163-DIAGNOSIS.md Amendment 4)"
    accepted_at: "2026-12-08T00:00:00Z"
re_verification:
  previous_status: gaps_closure_planned  # body reported human_needed; 2 human items, 21/22
  previous_score: 21/22
  previous_verified: 2026-12-08T10:33:01Z
  gap_closure_truths: "7/7 verified — table below (one-boot heal, live-claim preservation incl. a shared PG database, process-attributed liveness, no DDL, loud retention, export/restore.js zero-diff, production-realizable PG cell)"
  gaps_closed:
    - "CR-01 boot-sweep crash-recovery liveness — gap-closure plan 163-05 executed (commits 633257dd..ba18eda3, 5 task commits RED→GREEN→RED→GREEN→T3). One-boot heal + live-claim preservation + heartbeat-attributed liveness verified in code AND behaviorally on SQLite and LIVE Postgres. WR-03, WR-06, IN-02 closed by the same mechanism."
    - "D-03 scope — RATIFIED by owner as restore-routes-only (recorded in owner_rulings above, in 163-05-PLAN assumption_delta_decision, and in 163-05-SUMMARY decisions — all three consistent). Truth 02-t3 is now VERIFIED under the ratified scope: all six restore-route refusal 409s carry { token, claimedAt }; backup-side :11419 and the scheduler refusal are explicitly out of phase scope."
  gaps_remaining: []
  regressions: []
  regression_checks:
    - ":882 assert region (test/restore-overwrite.test.mjs lines 867-886) re-diffed against anchor 7a6eb2a4 — BYTE-IDENTICAL; the assert text 'the lock released' still at exactly line 882 (SC4 holds after 163-05's +185 test-line edit)"
    - "Sealed evidence untouched by 163-05 (zero diff on evidence/, 163-DIAGNOSIS.md, 163-PROOF.md across abf87e16..HEAD); PROOF.md sha256 746828c009bdd8… still matches the manifest line-1 seal exactly"
    - "export/restore.js and db-adapter.mjs zero-diff across the entire 163-05 range; no userId-keyed release path (grep releaseRestoreLock(user → 0 hits); old status-join sweep predicate (r.id = restore_lock.claimed_by and r.status) GONE from server.js"
    - "Affected suites re-run live: restore-overwrite 40/40, restore-routes 22/22 (incl. the 89-05 BKRST-03 :882 cell), pg-matrix 12/12 LIVE on real PG — reconcile with SUMMARY claims (40/40, 22/22, 12 registered; SUMMARY's PG skips were honest env-gating, here run for real)"
    - "Full suite independently re-run ONCE during this verification: npm test → 3406 tests / 3372 pass / 0 fail / 34 skipped — EXACT reconciliation with the 163-05 SUMMARY gate claim (33 frozen baseline skips + 1 new PG-env-gated skip; the +3 test delta vs the 163-04 gate's 3403 = heartbeat + CR-01-heal + reap cells, PG cells registered)"
  milestone_close_2026_12_10:
    product_bytes: "`git diff --stat f2178433..HEAD -- server.js db-adapter.mjs export/restore.js test/restore-overwrite.test.mjs test/restore-routes.test.mjs` → EMPTY — every shipped surface of this phase is byte-unchanged since the requalification candidate f2178433eafab (the seal the 167 lanes ran against and the v3.24 milestone audit's integration checkpoint); the proof verdict therefore still describes the bytes in HEAD"
    mechanism: "server.js re-read at HEAD: sweepStaleRestoreRuns (:4743, MARK-FIRST / heartbeat-gated RELEASE-SECOND, no restore_runs join), refreshRestoreClaim (:7021, holder-checked claimed_at CAS), startRestoreHeartbeat/stopRestoreHeartbeat (:7026/:7044), claim wires heartbeat (:7054), boot sweep + 30s reaper (:15644/:15662), restore_lock DDL in db-adapter.mjs (:552-557, claimed_at in PG_EPOCH_COLUMNS :579), heartbeat-liveness invariant comment block intact at :4713-4734"
    requalification: "evidence/proof-flk04.jsonl (167 phase): 41 rows — 20 intent + 20 outcome (all attempt:1, zero retries) + 1 session row, every row keyed candidateSha f2178433eafab…; gate recorded in 167-13-PLAN/SUMMARY: `proof-gate --lane flk-04 …` → PROOF_GATE_OK (flk-04 20/20 first-attempt, LANE_BATCH_OK, 'all three proof gates PASS all bars'); the full-bar literal 'PROOF_GATE_OK lane=flk-04 slots=20' appears in the manifest/plan reference chain"
    ledger: "REQUIREMENTS.md FLAKE-02 now `[x]` (commit 07f5e01e, 2026-12-10) — traceability row cites '163 verification 29/29 PASSED … 167 flk-04 requal 20/20 proof-gate PASS'; WINDOWS.md ledger entry 16 (163-02 deviation) closed `resolved/fixed` 2026-12-08 — 'Superseded by 163-05: the two-boot contract was replaced by heartbeat-attributed liveness … One-boot heal verified live on SQLite + real PG; re-verification 29/29 PASSED'"
deferred:
  - truth: "import_new/DR funnels keep finish→release plus the DR silent catch (WR-01/WR-02)"
    addressed_in: "scoped follow-up (deferred-items.md #1; outside the sealed surfaces per Amendment 4 bar iv)"
    evidence: "deferred-items.md #1, 163-03-SUMMARY — unaffected by 163-05; the reaper now bounds the residual exposure"
  - truth: "Pre-try throw escape in restoreOverwriteUnit rides the boot sweep (WR-05-adjacent)"
    addressed_in: "deferred-items.md #3 — bounded by the 163-05 reaper to <= one stale window + one tick"
    evidence: "deferred-items.md #3; CR-01's closure makes this backstop actually work"
advisory: []  # both prior advisories resolved: WINDOWS.md #16 now closed `fixed` (superseded by 163-05 heartbeat liveness); ROADMAP.md Phase 163 header now reads 29/29 — consistent with this report at HEAD (2026-12-10)
---

# Phase 163: FLK-04 Restore Lock Lifecycle — Verification Report

**Phase Goal:** The restore-overwrite :882 restore_lock flake is fixed root-cause — exactly one durable lock owner per restore attempt, with the reopened budget executed to completion (NOT another keep-open adjudication).
**Verified:** 2026-12-10T07:30:00Z
**Status:** passed
**Re-verification:** Yes — milestone-close regeneration (post 163-05 gap closure; re-checked at the v3.24 close state after phases 164–167 + the post-closure hardening batch)

**Verification contract note:** per the orchestrator's ruling context and sealed 163-DIAGNOSIS.md Amendments 1–4 (chain depth 5, latest seal `c7d67d1b924f…` — `audit diagnosis --require-gated --budget-check` exit 0), this verification judges against the AMENDED contracts: structural bars (i) loud CAS loss D-06, (ii) structural verification only — never "red no longer reproduces", (iii) token identity D-01/02/03/05, (iv) minimal scoped diff — not red-reproduction. No claim in this report asserts reproduction signal, per Amendment 4 bar (ii).

## Re-Verification Summary (2026-12-08, after 163-05) — re-confirmed at milestone close (2026-12-10)

**What was checked (full 3-level verification on the previously failed/pending items; quick regression on the 21 passed items):**

1. **CR-01 (was: human item 1 / anti-pattern Warning) — CLOSED, behaviorally proven.**
   - *Mechanism code-read:* holder-checked heartbeat CAS `update restore_lock set claimed_at = ? where id = 1 and claimed_by = ?` (server.js:7012-7015); heartbeat starts on successful claim (:7045) and stops on release regardless of CAS outcome (:7052); a `changes === 0` tick stops the timer and `logWarn`s the token (:7024-7027); thrown refreshes are caught + warned (:7029) — no unhandled rejection; timers unref'd.
   - *Sweep rewritten (server.js:4734-4762):* MARK FIRST — a `status='running'` row is marked interrupted ONLY when NO fresh claim of its own id exists (`not exists … claimed_by = restore_runs.id and claimed_at > cutoff`, :4742-4744); RELEASE SECOND — purely heartbeat-gated on the single lock row (`claimed_at is null or claimed_at <= cutoff`, :4753-4754) with **no restore_runs join at all**, so a crashed run's own running row can no longer shield its claim. The old status-join predicate is gone (grep → 0 hits). Returns `{ marked, released, retained }`.
   - *Liveness ≠ status (IN-02):* the comment block (:4702-4733) now states the heartbeat contract, the assumptions (one live process per DB on SQLite; NTP-synced clocks on shared PG) and the operational cost — the false `running ⇒ live` equivalence is deleted.
   - *No DDL (D-89-31):* zero `create table`/`alter table`/`add column` lines in the server.js diff; db-adapter.mjs zero-diff; the mechanism rides the existing `claimed_at` integer only.
   - *Loud retention:* boot emits `logWarn` naming the retained token + the restores-AND-backups refusal cost (:15598-15602); asserted via boot-output match in the WR-03 cell.
   - *Reaper:* ONE unref'd + caught interval at `RESTORE_CLAIM_STALE_MS / 4` = 30s (:15608-15615), logInfo only when it acted; boot (:15591) and the reaper are the only production callers (probe is `RESTORE_TEST_TOKEN`-gated, 404 in production).
   - *Cutoff bound:* module-load assert `RESTORE_CLAIM_STALE_MS >= 3 * RESTORE_HEARTBEAT_MS` (:7003-7004); shipped defaults 120s vs 20s = **6×** the heartbeat (satisfies both the task's ≥3× assert and the key-link's ≥6× operating ratio).
   - *export/restore.js zero-diff:* `git diff HEAD -- export/restore.js` empty; no commit in `633257dd^..ba18eda3` touches it — 163-03's sealed exit gate is byte-untouched.
   - *Behavioral proof:* SQLite cells pass live — CR-01 one-boot heal (`163-05 (CR-01)`: claim released + row interrupted/failed/'interrupted at boot'/finished_at in ONE boot), WR-03 live preservation (`163-05 (WR-03)`: fresh claim retained, row still running, loud boot warn), same-process reap (`163-05 (CR-01 reap)`: probe sweep at `claimed_at + 120_000 + 1` releases + marks with no second restart), heartbeat seam (`163-05 heartbeat`: holder refresh advances, foreign refresh no-op byte-identical, release ends liveness, empty token 400 `tokenRequired`). **PG sibling proven LIVE**: a throwaway postgres:17 container on :5433 ran the full pg-matrix — 12/12 pass including `163-05 CR-01` one-boot heal on pg (production-realizable `claimed_by == run id` shape, WR-06 closed) and `163-05 WR-03/CR-01` live-claim-survives-boot + same-process reap on pg. Container removed after.
2. **D-03 (was: human item 2 / truth 02-t3 PARTIAL) — DISCHARGED by owner ratification.** Ratified restore-routes-only; recorded consistently in three places (this file's `owner_rulings`, 163-05-PLAN `assumption_delta_decision`, 163-05-SUMMARY `decisions`). No backup-side 409 surface was edited by 163-05 (diff confined to server.js seam/sweep/boot, the three test files, and 5 forced `err.tokenRequired` locale entries). Under the ratified scope the truth is fully satisfied: all six restore-route refusal 409s carry `{ token, claimedAt }`, gates still read `restoreLockHeld()`, and `claimedAt` now means "last seen from the owner" (heartbeat-refreshed — comment :6991-6997, :7069).
3. **Regression spot-checks on the 21 previously verified items** — see `re_verification.regression_checks` in frontmatter: :882 byte-identical at :882, sealed evidence + PROOF seal intact, zero-diff on the sealed surfaces, all affected suites green, full suite reconciles EXACTLY (3406/3372/0/34).

**Gap-closure outcome:** CR-01, WR-03, WR-06, IN-02 all closed by the heartbeat mechanism; the 89-02 healing contract (one crash → one boot heals, restores AND backups resume without a second restart) is restored and pinned by RED→GREEN regression cells on both engines. TDD discipline honored (RED commits 633257dd, 71277d0d precede GREEN 79d67c6a, f3649fc5; reds confirmed against then-current bytes, never weakened).

**Independent live re-checks performed by this pass (beyond re-running the cells):**

- **Live Postgres, reproduced from scratch:** `docker run … postgres:17-alpine` on `127.0.0.1:5433`, then `POSTGRES_TEST_URL=postgres://postgres:postgres@127.0.0.1:5433/postgres node --test test/pg-matrix.test.mjs` → **12/12 pass, 0 skipped** (both 163-05 cells included: one-boot heal on pg, live-claim-survives-boot + same-process reap on pg). Container removed afterwards.
- **Live reaper tick (scaled bounds 1500 ms stale / 500 ms heartbeat):** planted a fresh claim + its own `running` row directly in SQLite, waited for the interval → the claim was retained while fresh, then released and the row marked `interrupted`/`failed`/`interrupted at boot`/`finished_at` by the reaper itself, with `restore lock sweep: released 1 stale claim` in the log. Proves the *automatic* interval heals, not just the probe-driven sweep.
- **Live heartbeat vs reaper:** probe claim started the real 500 ms heartbeat; `claimed_at` advanced and the claim survived ~8 reaper ticks untouched (D-05/WR-03 under a genuine timer race), then released cleanly.

**Gap-closure must-haves (163-05 plan frontmatter) — 7/7 verified:**

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| 05-t1 | A crashed restore's claim (claimed_by = its own run id, row `status='running'`) is released in ONE boot; restores AND backups resume without a second restart (CR-01) | ✓ VERIFIED | CR-01 one-boot cell (SQLite) + live pg cell + same-process reap cell + **live reaper spot-check**. Timing caveat: the reap bound is the STALE bound + ≤1 tick (default 120 s + ≤30 s), not "one heartbeat bound" as the truth's prose says — the operative clause (no second restart) holds |
| 05-t2 | A claim backed by a live process (fresh heartbeat) is never released and its row never rewritten — in-boot and every tick, incl. a second instance sharing a PG database (WR-03) | ✓ VERIFIED | WR-03 cell (claim + `claimed_at` untouched, row still `running`, no error, loud boot warn) + **live heartbeat-vs-reaper spot-check** + **live pg live-preservation cell** |
| 05-t3 | Liveness attributable to a process: holder-checked `claimed_at` CAS while held; the sweep reads that refresh, NOT `restore_runs.status` (IN-02) | ✓ VERIFIED | `refreshRestoreClaim` = `update restore_lock set claimed_at = ? where id = 1 and claimed_by = ?`; sweep cutoff on `claimed_at` only; old status-join predicate grep → 0 hits; false-equivalence comment deleted (:4710-4732) |
| 05-t4 | No DDL / no new table or column — rides the existing `restore_lock.claimed_at` (D-89-31) | ✓ VERIFIED | 0 DDL lines in the 163-05 server.js diff; `db-adapter.mjs` zero-diff; `claimed_at` already in `PG_EPOCH_COLUMNS` (:579) |
| 05-t5 | A retained claim at boot is loud: `logWarn` names the token and the operational cost | ✓ VERIFIED | server.js:15598-15602; asserted verbatim by the WR-03 cell's boot-output match |
| 05-t6 | `export/restore.js` release ordering byte-unchanged | ✓ VERIFIED | `git diff HEAD -- export/restore.js` empty; file absent from `git diff --stat abf87e16..HEAD` |
| 05-t7 | The PG sweep cell models the production-realizable crash shape and asserts the post-fix behaviour (WR-06) | ✓ VERIFIED | Cell plants `claimed_by='run-pg-stale'` on row `id='run-pg-stale'`, `claimed_at = now − 600 000`, asserts interrupted/failed/error/finished_at + lock cleared in ONE boot — **executed live on Postgres: pass** |

**Ledger note (non-blocking, now fully closed):** `163-REVIEW-DISPOSITION.md` was updated (committed in 96f3830e) to mark CR-01/WR-03/WR-06/IN-02 `closed-by-163-05`. `ROADMAP.md` + `STATE.md` were updated (commit 251d71d9). The last drift, `WINDOWS.md #16` (superseded two-boot contract), is now **closed `fixed`** (supersession note cites 163-05 heartbeat liveness and this report's 29/29) — verified 2026-12-10. `REQUIREMENTS.md` FLAKE-02 is `[x]` Complete with the 29/29 + 20/20 traceability row (commit 07f5e01e). No ledger inconsistency remains.

## Milestone-Close Re-Verification (2026-12-10, v3.24 close state)

The prior verification (2026-12-08) covered files that later phases (164–167) and the post-closure hardening batch touched elsewhere in the repo. This pass re-establishes that the phase's own deliverables are untouched and its proof is still bound to the shipped bytes:

| # | Check | Command / Evidence | Result | Status |
|---|-------|--------------------|--------|--------|
| M1 | Mechanism still ships at HEAD | code-read server.js: `sweepStaleRestoreRuns` :4743 (mark-first / heartbeat-gated release-second, no restore_runs join), `refreshRestoreClaim` :7021 (holder-checked `claimed_at` CAS), `startRestoreHeartbeat` :7026 / `stopRestoreHeartbeat` :7044, claim→heartbeat wiring :7054, boot sweep + 30s reaper :15644/:15662; `restore_lock` DDL db-adapter.mjs :552-557; heartbeat-liveness invariant comment block intact :4713-4734 | all present, no stubs | ✓ VERIFIED |
| M2 | Product bytes unchanged since the proof verdict | `git diff --stat f2178433..HEAD -- server.js db-adapter.mjs export/restore.js test/restore-overwrite.test.mjs test/restore-routes.test.mjs` | EMPTY (re-confirms the v3.24 milestone audit finding) — the 20/20 proof and the 2026-12-08 verdict still describe HEAD | ✓ VERIFIED |
| M3 | Requalification evidence at the integrated candidate | `evidence/proof-flk04.jsonl` (167 phase): 41 rows = 20 intent + 20 outcome, **all `attempt:1`, zero retries**, + 1 session row; every row keyed `candidateSha f2178433eafab…`; gate in 167-13-PLAN/SUMMARY: `proof-gate --lane flk-04 …` → `PROOF_GATE_OK` (flk-04 20/20, LANE_BATCH_OK, "all three proof gates PASS all bars"; the full-bar `PROOF_GATE_OK lane=flk-04 slots=20` form is recorded in the manifest/plan reference chain) | 20/20 first-attempt at f2178433 | ✓ VERIFIED |
| M4 | REQUIREMENTS.md closure | FLAKE-02 `[x]` Complete (commit 07f5e01e, 2026-12-10); traceability row: "163 verification 29/29 PASSED … 167 flk-04 requal 20/20 proof-gate PASS" | consistent with this report | ✓ VERIFIED |
| M5 | WINDOWS.md ledger entry 16 | 163-02 deviation row status `resolved`/`fixed` — "Superseded by 163-05: the two-boot contract was replaced by heartbeat-attributed liveness … One-boot heal verified live on SQLite + real PG; re-verification 29/29 PASSED" | closed | ✓ VERIFIED |

**Conclusion:** the phase goal remains achieved at the current tree. The 29/29 score carries forward unchanged — no truth regressed, no artifact changed, no link rewired; the requalification truths (M3–M5) add independent post-hoc confirmation from phase 167's integrated ledger closure and the v3.24 audit. Score remains **29/29** (22 phase-contract + 7 gap-closure), 0 behavior-unverified. No npm test was run in this pass — none was needed: every behavior-dependent truth was already exercised live on both engines in the 2026-12-08 pass, and the bytes those runs exercised are provably identical to HEAD (M2).

## Goal Achievement

### Observable Truths

Roadmap SCs (contract, all 4) merged with the 18 plan-frontmatter truths. Deduplicated where plan truths restate SCs. Statuses below are the re-verification's final states; unchanged items carry their prior evidence plus the regression checks above.

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| SC1 | :882 assertion joined to exact run, claimant, release CAS, commit scope; late/ineffective/foreign/invisible discriminated with matched fail-first evidence | PASSED (override) | Join machinery VERIFIED: every one of 53 capture rows carries the D-09 identity block; frozen 156-vocabulary classifier; SC1 class→discriminator mapping sealed in 163-DIAGNOSIS.md. Override: "matched fail-first evidence" clause discharged by owner Amendment 4 — rig exhausted 60/60 across two shapes, zero reds, all mechanism hypotheses refuted. Re-verification: sealed evidence untouched by 163-05 (zero diff) |
| SC2 | Narrow correction lands without weakening global exclusion — holder/contender refusal, original release boundary, subsequent success and failure cleanup all verified | ✓ VERIFIED | Prior: CAS WHERE byte-identical to anchor, guard chain byte-identical, holder-refusal 409 + identity proven live, failure/throw cleanup proven live. Re-verification: restore-routes 22/22 and restore-overwrite 40/40 re-run green post-163-05; claim/release WHERE clauses unchanged by 163-05 (only the stored VALUE's refresh semantics extended); full suite 3406/0-fail reconciled |
| SC3 | Proof slots 20/20 first-attempt, no retries; FLK-05 separate (no conflation) | ✓ VERIFIED | Prior: independent jq re-aggregation (n=20, unique slots, allPass, all identity-complete, all token-bound, all releaseBeforeDone:true, qualifying=false everywhere); zero FLK-05 rows. Re-verification: manifest + PROOF.md byte-untouched by 163-05; sha256 seal `746828c009bdd8…` re-matched exactly |
| SC4 | Zero retry masking, zero assertion weakening — ordinary gate clean on the lane's candidate | ✓ VERIFIED | Prior: 2 sealed gate rows (3403/0-fail/33-skip), assert-strength audit exit 0, :867-886 byte-identical vs anchor. Re-verification: :867-886 RE-DIFFED after 163-05's test-file edits — still byte-identical, assert still at exactly :882; new ordinary gate re-run live: 3406/3372/0/34, skip delta +1 fully accounted (new PG-env-gated cell) |
| 01-t1 | Qualifying :882 red captured on unchanged baseline before any token-model change | PASSED (override) | Not captured — both budgets honestly exhausted (30/30 + 30/30, zero reds, zero masked retries). Override: Amendment 4 owner ruling superseded the depth-1 seal clause append-only; the correction landed and is proven |
| 01-t2 | Capture schema carries D-09 token-identity fields — no honest-gap captures | ✓ VERIFIED | Identity block mechanically enforced (`requireIdentityComplete()`); verified by jq on all proof + diagnosis rows. Untouched by 163-05 |
| 01-t3 | Every row classifies against the frozen 156 vocabulary; prior 156 indeterminates untouched | ✓ VERIFIED | classification.class ∈ frozen vocabulary on all rows; zero milestone-156 files touched by any phase diff incl. 163-05 |
| 01-t4 | FLK-05 evidence absent from every FLK-04 ledger row | ✓ VERIFIED | 0 FLK-05-lane rows; diagnosis ledgers untouched by 163-05 |
| 02-t1 | Every attempt claims/releases by its own run-id token; same-user cross-release impossible | ✓ VERIFIED (behavioral) | `claimRestoreLock(token)`/`releaseRestoreLock(claimant)` (now :7042-7055); all 3 funnels call `claimRestoreLock(restoreRunId)` (:12157/:12285/:12462 — re-grepped post-163-05); zero `releaseRestoreLock(user` call sites; cell :907 green in the re-run suite |
| 02-t2 | Claim-after-token ordering at all three route funnels (Pitfall 1) | ✓ VERIFIED | Code-read at overwrite/import_new/DR funnels — routes untouched by 163-05 (diff confined to seam/sweep/boot) |
| 02-t3 | D-89-1 refusal 409s expose claim identity, gate unchanged (D-03 — scope ratified restore-routes-only) | ✓ VERIFIED (owner-ratified scope) | All six restore-route refusal 409s carry `{ token, claimedAt }` via `restoreLockClaimIdentity()`; gates read `restoreLockHeld()` (never claim-to-test); `claimedAt` semantics honestly re-documented as the heartbeat stamp ("last seen from the owner", :6991-6997, :7069). Owner ratification recorded 2026-12-08 (frontmatter `owner_rulings`) — backup-side :11419 and scheduler refusal explicitly out of phase scope; no backup surface edited by 163-05 |
| 02-t4 | Boot sweep releases only dead-run claims — never a live run's claim (D-05) | ✓ VERIFIED (behavioral, STRENGTHENED by 163-05) | The status-proxy shape flagged as CR-01 is GONE: liveness is now the heartbeat. A fresh claim is never released and its running row never marked — proven on SQLite (WR-03 cell) AND live PG (live-preservation cell), in-boot and on the reaper tick (same-process reap cells). Stale/orphan/dead-row claims release in ONE boot (CR-01 cells, both engines). The prior two-boot caveat is closed |
| 02-t5 | Probe shim rides the token seam; no userId-keyed release path remains (Pitfall 2) | ✓ VERIFIED | Shim (:7331-7345) speaks `body.token`; new `heartbeat`/`sweep` actions behind the same `RESTORE_TEST_TOKEN` gate; heartbeat refuses empty/non-string tokens (400 `tokenRequired`, all 5 locales); grep `releaseRestoreLock(user` → 0 hits |
| 02-t6 | Global exclusion unchanged: CAS WHERE shape, restoreLockHeld() probe, export-side half (SC2) | ✓ VERIFIED | claim/release WHERE clauses unchanged by 163-05; `restoreLockHeld()` (:7060-7062) untouched single-row read; export-side gate mechanics untouched (export/restore.js zero-diff) |
| 03-t1 | Release joins the lifecycle via ONE exit gate covering success, failure, throw (D-04) | ✓ VERIFIED (behavioral) | Sealed surface byte-unchanged (export/restore.js zero-diff across 163-05); SUCCESS/FAILURE/THROW/double-exit cells green in the 40/40 re-run |
| 03-t2 | No reader can observe a terminal run row while the token is claimed — finish-then-release window closed | ✓ VERIFIED (behavioral) | Sealed bytes unchanged; `releaseBeforeDone:true` witnessed 20/20 on the proof plane. Scope note: import_new/DR funnels keep finish→release (WR-01) — outside the sealed surfaces, deferred-items.md #1 (still open, unaffected by 163-05) |
| 03-t3 | Release CAS loss is loud; silent best-effort catch gone (D-06) | ✓ VERIFIED (behavioral) | Sealed funnel byte-unchanged; lost-CAS cell green in re-run. 163-05 EXTENDS the loudness discipline: heartbeat CAS loss warns + stops (:7024-7027), retained claim warns at boot (:15598), reaper errors caught + warned (:15614). WR-05 stays open per disposition (untouched sealed edge) |
| 03-t4 | :882 assert and existing assertions keep byte-equivalent strength (SC4) | ✓ VERIFIED | Re-diffed post-163-05: lines 867-886 byte-identical vs anchor `7a6eb2a4`; 'the lock released' still at exactly :882 |
| 04-t1 | 20/20 proof slots first-attempt, SQLite only (D-10), no retries, within budget | ✓ VERIFIED | Sealed manifest + proof-attempts ledger untouched by 163-05; prior independent re-aggregation stands |
| 04-t2 | Ordinary gate clean, zero retry masking, zero assertion weakening (SC4) | ✓ VERIFIED | Prior sealed gates + fresh 163-05 gate: full suite independently re-run during THIS verification → 3406/3372/0/34, exact reconciliation, zero fails, no cell weakened (the WR-03 expectation change is the deliberate fix, documented in-cell) |
| 04-t3 | FLK-05 evidence separate — no conflation in the proof record | ✓ VERIFIED | Unchanged; 163-05 added zero ledger rows (gap-closure evidence is its commit chain + this report) |
| 04-t4 | Proof record sealed by sha256 against the candidate commit | ✓ VERIFIED | PROOF.md sha256 `746828c009bdd8…` recomputed during this re-verification — exact match to the manifest line-1 seal; sealed candidate pinning intact |

**Score:** 29/29 must-haves verified — 22 phase-contract truths (2 via owner-ruled override; 0 present-behavior-unverified — every behavior-dependent truth exercised live, on both engines) + 7/7 gap-closure 163-05 truths (see the table in the Re-Verification Summary)

### Deferred Items

| # | Item | Addressed In | Evidence |
|---|------|-------------|----------|
| ~~0~~ | ~~CR-01 (boot-sweep crash-recovery liveness)~~ | **CLOSED by 163-05** (this phase) | One-boot heal + live preservation + loud retention proven live on SQLite AND PG; see Re-Verification Summary |
| 1 | import_new/DR funnels keep finish→release + DR silent catch (WR-01/WR-02) | deferred-items.md #1 (scoped follow-up candidate, out of sealed scope per Amendment 4 bar iv) | deferred-items.md, 163-03-SUMMARY — unaffected by 163-05 |
| 2 | Pre-try throw escape in restoreOverwriteUnit rides the boot sweep (WR-05-adjacent) | deferred-items.md #3 — note: the 163-05 reaper now bounds this exposure to one stale window (≤120s + one 30s tick) instead of a full process lifetime | deferred-items.md |
| 3 | ~~Disposition-ledger bookkeeping: flip CR-01/WR-03/WR-06/IN-02 rows to closed-by-163-05~~ | **DONE** (commit 96f3830e) | 163-REVIEW-DISPOSITION.md reads `closed-by-163-05` on those four rows; ROADMAP/STATE updated (251d71d9). `WINDOWS.md #16` also now **closed `fixed`** (superseded by 163-05 heartbeat liveness) — no ledger drift remains |

### Required Artifacts

| Artifact | Expected | Status | Details |
|----------|----------|--------|---------|
| `diagnostics/driver.mjs` | Capture/audit driver | ✓ VERIFIED | All 4 audit verbs executed live (initial verification), exit 0; untouched by 163-05 |
| `diagnostics/capture-lock.mjs`, `reader-preload.mjs` | Capture adapter + observer | ✓ VERIFIED | sha-pinned in every capture row; untouched |
| `evidence/163-EVIDENCE-MANIFEST.jsonl` | Sealed evidence manifest | ✓ VERIFIED | 64 rows; zero-diff across 163-05; seal re-matched |
| `evidence/proof-attempts.jsonl` | Proof slots ledger | ✓ VERIFIED | 43 rows, 20 pass, 0 retries; untouched |
| `163-DIAGNOSIS.md` | Sealed diagnosis, Amendments 1–4 | ✓ VERIFIED | Seal `c7d67d1b924f…` intact; zero-diff across 163-05 |
| `163-PROOF.md` | Sealed proof record | ✓ VERIFIED | sha256 re-matched exactly during re-verification |
| `server.js` | Token-identity lock seam + heartbeat liveness + gated sweep | ✓ VERIFIED | Seam :6998-7055, sweep :4734-4762, boot wiring :15591-15615, probe :7331-7345 — all code-read this round; no stubs; no DDL |
| `export/restore.js` | Exit-gated loud release funnel — SEALED | ✓ VERIFIED | Zero-diff vs HEAD and across the entire 163-05 range |
| `test/restore-overwrite.test.mjs` | SC2/D-04/D-06 cells + untouched :882 + 163-05 heartbeat/sweep cells | ✓ VERIFIED | 40/40 green live; :867-886 byte-identical to anchor; 5 new 163-05 cells inspected and run |
| `test/pg-matrix.test.mjs` | Production-realizable PG sweep cells (WR-06) | ✓ VERIFIED | 12/12 green LIVE on real PG (throwaway :5433 container, removed after); crash cell plants `claimed_by = 'run-pg-stale'` on `id='run-pg-stale'` — the only shape producible since 163-02 |
| `test/restore-routes.test.mjs` | 89-02 sweep/CAS cells with corrected staleness stamps | ✓ VERIFIED | 22/22 green; diff is exactly the `now-60s → now-600s` stamp correction + comment (per plan: "no other change to that file") |
| `src/locales/{en,fr,nl,de,es}.json` | `err.tokenRequired` parity (forced by probe addition) | ✓ VERIFIED | One line each; documented Rule 3 deviation in 163-05-SUMMARY; error-codes + governance-client suites green in the full run |

### Key Link Verification

| From | To | Via | Status | Details |
|------|----|-----|--------|---------|
| claimRestoreLock | startRestoreHeartbeat | liveness begins with the claim | ✓ WIRED | :7045 (`if (claimed) startRestoreHeartbeat(token)`); reached from all 3 route funnels via `claimRestoreLock(restoreRunId)` |
| releaseRestoreLock | stopRestoreHeartbeat | liveness ends with the release | ✓ WIRED | :7052 — stops regardless of CAS outcome; lost CAS then loud per D-06 |
| Boot (:15591) + reaper (:15608-15615) | sweepStaleRestoreRuns | one shared function, only production callers | ✓ WIRED | Reaper = STALE/4 (30s), unref'd + caught, logInfo only when it acted; probe caller is test-gated |
| Sweep cutoff | heartbeat bound | `cutoff = nowMs - RESTORE_CLAIM_STALE_MS`; module-load assert ≥3× heartbeat | ✓ WIRED | :7003-7004 throw; defaults 120s/20s = 6× (plan key-link ratio satisfied by defaults; enforced floor is the task-mandated 3×) |
| Route funnels (×3) | releaseLock closures | close over `restoreRunId` token | ✓ WIRED | Unchanged from prior verification; routes untouched by 163-05 |
| 409 refusal payload | single-row lock read | `restoreLockClaimIdentity()` | ✓ WIRED | Additive payload; gates unchanged; comment now states heartbeat semantics |
| Proof slots / seals | candidate bytes + PROOF.md | attestations + sha256 join | ✓ WIRED | Re-matched during re-verification |

### Behavioral Spot-Checks (this re-verification)

| Behavior | Command | Result | Status |
|----------|---------|--------|--------|
| CR-01 one-boot heal + WR-03 preservation + reap + heartbeat seam (SQLite) | `node --test test/restore-overwrite.test.mjs` | 40/40 pass | ✓ PASS |
| 89-02 sweep cells + :882 cell + CAS cells | `node --test test/restore-routes.test.mjs` | 22/22 pass | ✓ PASS |
| PG matrix incl. both new 163-05 cells — LIVE Postgres | throwaway `postgres:17-alpine` on :5433 + `POSTGRES_TEST_URL=… node --test test/pg-matrix.test.mjs` | 12/12 pass (0 skipped) — independently reproduced by this pass, container removed after | ✓ PASS |
| Live reaper tick (scaled bounds: 1500 ms stale / 500 ms heartbeat, satisfies the ≥3× assert) | planted fresh claim + its own running row in SQLite, waited for the interval | retained while fresh → then released AND row marked `interrupted`/`failed`/`interrupted at boot`/`finished_at` by the reaper itself; log `restore lock sweep: released 1 stale claim` | ✓ PASS |
| Live heartbeat vs reaper (same scaled bounds, real 500 ms timer) | probe claim → observe 3 s (~8 reaper ticks) | `claimed_at` advanced; claim never released; clean release afterwards | ✓ PASS |
| Full-suite reconciliation (single run) | `npm test` | 3406 / 3372 pass / 0 fail / 34 skipped — exact match to SUMMARY | ✓ PASS |
| export/restore.js zero-diff | `git diff HEAD -- export/restore.js` | empty | ✓ PASS |
| No DDL / no old predicate / no userId release | grep gates over the 163-05 diff | all clean | ✓ PASS |
| :882 assert region vs anchor | diff of lines 867-886 vs `git show 7a6eb2a4:` | byte-identical | ✓ PASS |
| PROOF seal | sha256sum vs manifest line 1 | `746828c009bdd8…` match | ✓ PASS |

### Requirements Coverage

| Requirement | Source Plan | Description | Status | Evidence |
|-------------|------------|-------------|--------|----------|
| FLAKE-02 | 163-01..163-05 (all five) | FLK-04 :882 fixed root-cause — one durable lock owner per attempt, fail-first evidence per Amendment 4, 20/20 proof; crash backstop healed (CR-01 closed) | ✓ SATISFIED — Complete | Root-cause fix landed and behaviorally proven; reopened budget executed to completion; CR-01 closed by 163-05 with live two-engine proof. **Requalified at the integrated candidate:** 167 evidence lane `proof-flk04.jsonl` — 20/20 first-attempt (all attempt:1, zero retries), every row keyed f2178433eafab…, `PROOF_GATE_OK` all bars (167-13); product bytes zero-diff f2178433→HEAD, so the proof still describes shipped bytes. REQUIREMENTS.md FLAKE-02 now `[x]` Complete (07f5e01e, 2026-12-10) with the traceability row citing 29/29 + 20/20; maps FLAKE-02→Phase 163 only; no orphaned IDs |

### Anti-Patterns Found

| File | Line | Pattern | Severity | Impact |
|------|------|---------|----------|--------|
| (163-05 diff, added lines) | — | Debt markers (TODO/FIXME/TBD/XXX/HACK/PLACEHOLDER) | None | 0 hits across server.js + 3 test files + 5 locales |
| export/restore.js | :1929-1931 | `released = true` before `await releaseLock()` (WR-05) | ⚠️ Warning | Pre-existing sealed-surface edge, tracked open in disposition; loud per D-06; NOTE: the 163-05 reaper now bounds the exposure to ≤ one stale window instead of a process lifetime |
| ~~server.js~~ | ~~:4722 sweep~~ | ~~status='running' as liveness proxy (CR-01)~~ | ~~⚠️ Warning~~ | **CLOSED by 163-05** — proxy deleted; heartbeat-gated liveness proven on both engines |
| 163-REVIEW-DISPOSITION.md | CR-01/WR-03/WR-06/IN-02 rows | Ledger rows — **now `closed-by-163-05`** (commit 96f3830e) | ℹ️ Info | Consistent with this report; its "live on SQLite + real PG" phrase is backed by the live pg run performed during the 2026-12-08 re-verification. `WINDOWS.md #16` also closed `fixed` (2026-12-10 check) — ledger consistent at HEAD |

### Human Verification Required

None — both prior items discharged: CR-01 by executed gap-closure plan 163-05 (verified above, live, on both engines), D-03 by owner ratification (recorded, consistent across all three artifacts).

### Gaps Summary

No gaps. All 29 must-haves verified — the 22 phase-contract truths (2 via sealed owner-ruled overrides) plus all 7 gap-closure 163-05 truths. The prior verification's single critical finding (CR-01) is closed by a mechanism that was independently code-read, cell-verified on SQLite, and behaviorally proven LIVE on a real Postgres during this re-verification; the prior PARTIAL (02-t3/D-03) is discharged by recorded owner ratification with a consistent scope trail. All four Amendment 4 structural bars still hold post-163-05: (i) loud CAS loss — extended to heartbeat ticks and boot retention; (ii) structural verification only — no reproduction claim anywhere; (iii) token identity — `claimed_by` remains the run-id token, heartbeat keyed on it; (iv) minimal scoped diff — 163-05 confined to the server.js seam/sweep/boot, three test files, and five forced locale entries; zero DDL, zero sealed-surface bytes, zero 156-file edits. Full suite green and exactly reconciled: 3406/3372/0/34.

---

_Initial verification: 2026-12-08T10:33:01Z (human_needed, 21/22)_
_Re-verified after gap closure: 2026-12-08T12:19:04Z_
_Milestone-close re-verification: 2026-12-10T07:30:00Z (passed, 29/29 + 20/20 requal at f2178433; product bytes zero-diff to HEAD)_
_Verifier: the agent (gsd-verifier)_
