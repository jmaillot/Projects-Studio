---
phase: 163-flk-04-restore-lock-lifecycle
plan: 04
subsystem: testing
tags: [evidence-protocol, flake-proof, sqlite, node-test, sha256-seal, cas, restore-lock]

# Dependency graph
requires:
  - phase: 163-02 (token-identity lock seam)
    provides: corrected product bytes — claimant = run id token (D-01/D-02), identity-bearing refusals, dead-run-only boot sweep
  - phase: 163-03 (loud release + exit-gate ordering)
    provides: corrected D-04 ordering (release CAS committed BEFORE the terminal run row) — the surface this proof judges
  - phase: 163-01 (diagnosis harness)
    provides: 163 diagnostics driver, reader-preload observer plane, sealed diagnosis + Amendment 4 gate scoping
  - phase: 160 (baseline freeze)
    provides: D-10 sealed 20-slot proof budget, anchor pin 7a6eb2a4, evidence protocol
provides:
  - 20/20 first-attempt identity-complete proof slots on the corrected candidate, SQLite only, sealed in 163-PROOF.md
  - proof-stage harness verbs (capture --proof, seal-proof, record-gate, audit proof/gate/assert-strength) on the 163 driver
  - two recorded green ordinary-gate rows (3403/3370/0/33) + mechanical SC4 assert-strength audit, exit 0
  - proof seal chain (2 seals, prepend pattern, latest always pins current bytes)
affects: [163 phase verification, FLAKE-02 phase closure, gsd-verify-work]

# Actuals (#2632) — pairs with the plan's `estimate` to calibrate future estimates.
actuals:
  tokens: 59000        # chars/4 over the realized diff (235,995 chars, 5 files, +965/-12)
  tasks: 2
  commits: 3           # MEASURED: git rev-list --count 50acd986..HEAD
plan_head_before: 50acd9860c89c71742b8dcecd9eeb0b32083b581
plan_head_after: ae6a1ae9ca6600a2e7584bfd9b5298c35f04a376

# Tech tracking
tech-stack:
  added: []
  patterns: [proof-seal prepend (latest seal pins current bytes, 162-01 proven shape), proof ledger separated from sealed diagnosis ledgers, per-slot clean-bytes baseline gate, passive-first uninstrumented reference run]

key-files:
  created:
    - .planning/phases/163-flk-04-restore-lock-lifecycle/163-PROOF.md
    - .planning/phases/163-flk-04-restore-lock-lifecycle/evidence/proof-attempts.jsonl
  modified:
    - .planning/phases/163-flk-04-restore-lock-lifecycle/evidence/163-EVIDENCE-MANIFEST.jsonl
    - .planning/phases/163-flk-04-restore-lock-lifecycle/diagnostics/driver.mjs
    - .planning/phases/163-flk-04-restore-lock-lifecycle/diagnostics/capture-lock.mjs

key-decisions:
  - "Proof slots judge the CORRECTED candidate (Amendment 4): clean product bytes + fixed HEAD replace the frozen candidate-pin refusal; the 7a6eb2a4 pin is provenance only in proof mode (SC4 still byte-diffs against it)"
  - "Separate proof ledger (evidence/proof-attempts.jsonl, 20-slot cap, <=2 session-cycles) — the exhausted 30/30 diagnosis budgets stay sealed and untouched (SC3/D-10)"
  - "D-09 inProcessCompletion records release-vs-done ORDER as an explicit fact (releaseBeforeDone true/false) instead of encoding pre-fix ordering as observed; token binding (claimedBy digest === runId digest) witnessed per Amendment 4 bar iii"
  - "Ordinary gate recorded as two independent green rows (A + verify-chain run B) — both pinned in the append-only manifest; skip multiset audited against the frozen baseline 33"

patterns-established:
  - "Proof seal prepend: any material edit of a sealed proof record requires a NEW prepended seal; latest proof seal (by wall) always matches current bytes; diagnosis seal chain untouched"
  - "audit assert-strength: 3-part mechanical SC4 audit (anchor region byte-equivalence, added-lines masking scan, guard-chain byte-identity) reusable for future flake lanes"

requirements-completed: []  # FLAKE-02 is a phase-level requirement — closes at phase completion, not this plan

coverage:
  - id: D1
    description: "20/20 first-attempt proof slots on corrected candidate 50acd986, SQLite only, every slot an identity-complete token-bound clean-release witness with releaseBeforeDone=true; sealed 163-PROOF.md"
    requirement: FLAKE-02
    verification:
      - kind: other
        ref: "node .planning/phases/163-flk-04-restore-lock-lifecycle/diagnostics/driver.mjs audit proof --require-complete --require-first-attempt --slots 20"
        status: pass
      - kind: other
        ref: "jq -es '.[0].kind==\"seal\" and .[0].sha256==H' evidence/163-EVIDENCE-MANIFEST.jsonl (line-1 seal pin)"
        status: pass
    human_judgment: false
  - id: D2
    description: "Ordinary gate green with zero retry masking (2 recorded rows: 3403/3370/0/33, skips == frozen baseline) + SC4 assert-strength audit (region byte-identical, 0 masking lines, guard chain byte-identical)"
    requirement: FLAKE-02
    verification:
      - kind: unit
        ref: "npm test (3403 tests / 3370 pass / 0 fail / 33 skipped — two independent runs)"
        status: pass
      - kind: other
        ref: "node .planning/phases/163-flk-04-restore-lock-lifecycle/diagnostics/driver.mjs audit gate --require-green"
        status: pass
      - kind: other
        ref: "node .planning/phases/163-flk-04-restore-lock-lifecycle/diagnostics/driver.mjs audit assert-strength --anchor-baseline --require-unchanged"
        status: pass
    human_judgment: false

# Metrics
duration: 25min (campaign-session open 09:35:08Z -> final commit 09:59:46Z; diagnosis-side harness authoring preceded within the same session)
completed: 2026-12-08
status: complete
---

# Phase 163 Plan 04: Restore Lock Lifecycle — Proof + Gate Summary

**20/20 first-attempt identity-complete proof slots on the corrected candidate (SQLite only, zero retries, zero FLK-05 rows), sealed 163-PROOF.md with 2-deep proof seal chain, ordinary gate green ×2 (3403/3370/0/33, skips == frozen baseline), and the mechanical SC4 assert-strength audit exit 0**

## Performance

- **Duration:** 25 min (first measured campaign event → final commit; harness authoring preceded in-session)
- **Started:** 2026-12-08T09:35:08Z (proof session `163-flk04-proof-s1-…` opened)
- **Completed:** 2026-12-08T09:59:46Z
- **Tasks:** 2/2
- **Files modified:** 5 (+965/−12)

## Accomplishments
- 20/20 proof slots against the corrected candidate `50acd986…` — all first-attempt (SC3: zero retries, zero refusals, zero reds), SQLite only (engine gate clean, D-10), 1 of ≤2 session-cycles, within the sealed 160-CONTRACTS §FLK-04 budget
- Every slot: identity-complete D-09 witness + token binding (`claimedBy` digest === runId digest, Amendment 4 bar iii), `clean-release` (156 frozen vocabulary), `releaseBeforeDone=true` — the corrected D-04 exit-gate ordering witnessed in-process on the statement plane, committed release visible via the independent sidecar, actual `:882` read `claimed_by=null`, zero dropped markers
- `163-PROOF.md` written and sealed: candidate shas, engine + budget, protocol, full slot table, D-09 witness semantics, fail-first→fix→proof chain referencing the sealed `163-DIAGNOSIS.md` (Amendment 4 discipline throughout — the record never claims "the red no longer reproduces")
- Ordinary gate: two independent full-suite green runs recorded as `kind:"gate"` rows (3403 tests / 3370 pass / **0 fail** / **33 skipped**, head `cd343a4c`); skip multiset == frozen 163-01 Amendment-1 baseline (phase added +14 unskipped cells) — zero assertion weakening by skip regression
- SC4 assert-strength audit (mechanical, exit 0): (a) `:867-886` region + `:882` assert byte-identical vs anchor `7a6eb2a4`; (b) **0** added poll/sleep/retry lines across the phase product diff; (c) guard chain byte-identical (242 anchor guard lines present, 0 guard-marker diff lines)
- Proof-stage harness: `capture --proof` (separate proof ledger, per-slot clean-bytes baseline, passive-first uninstrumented reference run, 3-refusal-style honest stops), `seal-proof` (prepend), `record-gate`, `audit proof|gate|assert-strength`

## Task Commits

Each task was committed atomically:

1. **Task 1: 20/20 proof slots — first-attempt, no retries, SQLite only** - `cd343a4c` (feat)
2. **Task 2: Ordinary gate clean + SC4 assert-strength audit** - `ae6a1ae9` (feat)

**Prep commit:** `9d23dccf` (chore: proof-stage harness extension, Rule 3 — diagnosis-side only, zero product bytes)

## Files Created/Modified
- `.planning/phases/163-flk-04-restore-lock-lifecycle/163-PROOF.md` - sealed proof record (9 sections; §9 gate + SC4 appended by Task 2, re-sealed)
- `.planning/phases/163-flk-04-restore-lock-lifecycle/evidence/proof-attempts.jsonl` - append-only proof ledger: 1 session row, 1 reference intent/outcome, 20 slot intents + 20 outcomes (all pass)
- `.planning/phases/163-flk-04-restore-lock-lifecycle/evidence/163-EVIDENCE-MANIFEST.jsonl` - +23 rows: 20 proof capture rows, 2 gate rows, 2 proof seals (line 1 + line 2, latest pins current bytes)
- `.planning/phases/163-flk-04-restore-lock-lifecycle/diagnostics/driver.mjs` - proof-stage verbs + audits (see Deviations)
- `.planning/phases/163-flk-04-restore-lock-lifecycle/diagnostics/capture-lock.mjs` - D-09 ordering-as-fact + token binding (see Deviations)

## Decisions Made
- **Proof mode baseline = clean corrected bytes + fixed HEAD, not the frozen candidate pin**: per Amendment 4 the corrected bytes ARE the judged candidate; the 7a6eb2a4 pin is carried as provenance and remains the byte-diff anchor for SC4 only
- **Separate proof ledger**: `evidence/proof-attempts.jsonl` with the 20-slot D-10 cap and ≤2 session-cycles; sealed diagnosis ledgers untouched (lane separation)
- **Order-as-fact identity**: the capture adapter records `releaseBeforeDone` as an explicit witnessed fact for both orderings instead of hard-coding the pre-fix shape — the D-09 block is evidence of the correction, and the frozen classification vocabulary is untouched
- **Both suite runs recorded**: gate rows A (09:49:54Z) and B (09:59:15Z) both pinned; latest row is green with identical counts

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] Driver had no proof-stage/audit verbs the plan's verify commands require**
- **Found during:** Task 1 (pre-execution analysis)
- **Issue:** The 163-01 driver shipped only `capture --single|--chase|--loaded-shape`, `seal-diagnosis`, `audit diagnosis`. The plan's verify commands call `audit proof`, `audit gate`, `audit assert-strength` — none existed. Additionally, the diagnosis capture path could not run against corrected bytes: `baselineIntegrity()` pins the pre-fix candidate `7a6eb2a4` and would refuse, and the diagnosis ledger `capture-attempts.jsonl` is exhausted 30/30 (P6 budget closed).
- **Fix:** Extended the driver (diagnosis-side only, zero product bytes): `capture --proof` (separate `evidence/proof-attempts.jsonl`, 20-slot cap, ≤2 session-cycles, SQLite engine gate, clean-bytes + fixed-HEAD baseline enforced per slot, passive-first uninstrumented reference run, honest stop semantics for red/refusal with the slot consumed — never a retry), `seal-proof` (proof-seal prepend, 162-01 proven shape), `record-gate`, `audit proof --require-complete --require-first-attempt --slots N`, `audit gate --require-green` (skip multiset vs frozen baseline 33), `audit assert-strength --anchor-baseline --require-unchanged` (3-part mechanical SC4). The frozen `seal-diagnosis`/`audit diagnosis` paths are byte-untouched.
- **Files modified:** `.planning/phases/163-flk-04-restore-lock-lifecycle/diagnostics/driver.mjs`
- **Verification:** negative tests (audit proof/gate honestly refuse at 0 slots / 0 gate rows), full campaign run, `audit proof` OK at 20/20, `audit gate` OK, `audit assert-strength` OK
- **Committed in:** `9d23dccf`

**2. [Rule 3 - Blocking] Capture adapter's D-09 completion check encoded the pre-fix ordering**
- **Found during:** Task 1 (pre-execution analysis, offline joinLock validation)
- **Issue:** `joinLock()` computed `inProcessCompletion.observed = release.wall >= done.wall` — "observed" meant the OLD finish-then-release shape. Under the corrected D-04 ordering (release BEFORE the terminal commit) every genuine proof slot would be refused at the D-09 identity bar, making 20/20 structurally unobtainable.
- **Fix:** `inProcessCompletion` now records both CAS events as observed whenever present, with the ORDER as an explicit fact field `releaseBeforeDone` (true = corrected D-04 ordering) plus a note; added `tokenBinding` witness (claimant digest === runId digest, Amendment 4 bar iii). Frozen classification vocabulary untouched; validated offline against BOTH orderings (synthetic corrected events → `clean-release` + `releaseBeforeDone:true` + binding true; synthetic old ordering → still `clean-release` + `releaseBeforeDone:false` — no vocabulary regression).
- **Files modified:** `.planning/phases/163-flk-04-restore-lock-lifecycle/diagnostics/capture-lock.mjs`
- **Verification:** offline `node -e` joinLock/requireIdentityComplete dual-ordering test (`CAPTURE_LOCK_CORRECTED_ORDER_OK`); then the live campaign (20/20 witnessed)
- **Committed in:** `9d23dccf`

---

**Total deviations:** 2 auto-fixed (2 × Rule 3 blocking, both diagnosis-side harness, zero product bytes touched)
**Impact on plan:** Both deviations were prerequisites for the plan's own verify commands to exist and for the proof to be structurally obtainable. No scope creep; product surface unchanged (T-163-01 verified clean at every per-slot baseline).

**Broken-windows ledger:** `gsd_run windows append` was unavailable in this environment (command not found), so the two Rule-3 deviations above are documented here and in `9d23dccf` instead of the cross-phase ledger. No stubs, skipped tests, or unrun `<verify>` items were produced by this plan.

## Issues Encountered
- None during execution: reference run passed first try, all 20 slots passed first try (5956–6032 ms each, 119,949 ms total), both suite runs green on the first pass. The `/tmp/op` scratch-dir race in an early shell probe (missing dir) was an operator-environment typo, retried once with `mkdir -p` — unrelated to the harness or product.

## User Setup Required
None - no external service configuration required.

## Next Phase Readiness
- Plan 163-04 complete: the sealed proof + green ordinary gate + SC4 audit satisfy the plan's must_haves (structural bars per Amendment 4)
- FLAKE-02 remains open at the phase level — closes at phase completion by the orchestrator (REQUIREMENTS.md intentionally untouched here)
- STATE.md / ROADMAP.md intentionally untouched (orchestrator-owned)
- Verification entry point for the phase verifier: `163-PROOF.md` (sealed, line-1 jq gate), `audit proof|gate|assert-strength` verbs, gate rows in the manifest

---
*Phase: 163-flk-04-restore-lock-lifecycle*
*Completed: 2026-12-08*

## Self-Check: PASSED

- All 6 key files verified on disk (163-PROOF.md, proof-attempts.jsonl, 163-EVIDENCE-MANIFEST.jsonl, driver.mjs, capture-lock.mjs, 163-04-SUMMARY.md)
- All 3 commits verified in history (9d23dccf, cd343a4c, ae6a1ae9)
- Proof seal line 1 verified matching current 163-PROOF.md bytes: `746828c009bdd82dd6756d379b3c3b88b8229fd9edf9cd8cb512e19b8bb42345`
- `audit proof` 20/20 OK · `audit gate` green OK · `audit assert-strength` exit 0 (final-state re-run after seal #2)
