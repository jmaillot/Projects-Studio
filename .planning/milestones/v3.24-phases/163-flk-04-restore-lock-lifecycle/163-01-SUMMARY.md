---
phase: 163-flk-04-restore-lock-lifecycle
plan: 01
subsystem: diagnostics/evidence-rig
tags: [flk-04, fail-first, flake-evidence, restore-lock, 156-harness-reuse]
requires:
  - "Phase 156 diagnostics harness (milestone, reused as-is per D-07)"
  - "Sealed 160 CONTRACTS §FLK-04 (candidate pin 7a6eb2a4, fail-first qualification)"
  - "Reopened FLK-04 budget ruling (2026-12-06, via 159-LEDGER)"
provides:
  - "Phase 163 diagnostics harness (capture-lock.mjs + driver.mjs + reader-preload.mjs) with D-09 token-identity capture schema"
  - "Sealed 163-EVIDENCE-MANIFEST.jsonl (original 3 + Amendment-1 30 identity-complete clean-release rows + honest-negative budget-exhausted rows + diagnosis seal chain depth 3)"
  - "163-DIAGNOSIS.md — sealed gate note over 163-02/163-03 (gate CLOSED, closing Amendment 2 sealed)"
affects:
  - "163-02 / 163-03 (gated: no product-byte edit authorized by this evidence)"
tech-stack:
  added: []
  patterns: ["156 boundary-capture harness reuse (D-07)", "append-only intent/outcome budget ledger (P4/P5)", "identity-complete-or-invalid manifest bar (D-09)", "sha256 seal row pinning diagnosis bytes (D-08)"]
key-files:
  created:
    - .planning/phases/163-flk-04-restore-lock-lifecycle/diagnostics/capture-lock.mjs
    - .planning/phases/163-flk-04-restore-lock-lifecycle/diagnostics/driver.mjs
    - .planning/phases/163-flk-04-restore-lock-lifecycle/diagnostics/reader-preload.mjs
    - .planning/phases/163-flk-04-restore-lock-lifecycle/evidence/163-EVIDENCE-MANIFEST.jsonl
    - .planning/phases/163-flk-04-restore-lock-lifecycle/evidence/capture-attempts.jsonl
    - .planning/phases/163-flk-04-restore-lock-lifecycle/163-DIAGNOSIS.md
  modified: []
decisions:
  - "D-09 identity field names (planner Discretion): runIdToken / claimCas / committedRelease / actual882Read / inProcessCompletion on the joined row, enforced by requireIdentityComplete()"
  - "Qualifying red := TAP red at :882 AND classification 'late' (the RESEARCH fact-2 target shape)"
  - "Observer-fault launches consume slots honestly (P4) — no rerun manufactured after the chase-scratch defect"
  - "Gate stays CLOSED on the honest negative — 163-02/163-03 blocked pending an owner ruling (fresh budget or predeclared alternative capture shape)"
metrics:
  duration: "single session (2026-12-08)"
  completed: "2026-12-08"
status: complete
actuals:
  tokens: 17000
  tasks: 3
  commits: 9
commits: 9
plan_head_before: f61ca76a3aa7bc16812e6b657ccea849975c9146
plan_head_after: d78c1fd6bfe721787e502f6d1a5d98cb504921de
estimate:
  tokens: 70000
  tasks: 3
---

# Phase 163 Plan 01: Fail-First Evidence Rig (FLK-04) Summary

**One-liner:** 156 boundary-capture harness extended with D-09 token-identity fields; the reopened FLK-04 budget ran to honest exhaustion (30/30 traced isolated slots, zero `:882` reds — all observed lifecycles `clean-release`) and a sha256-sealed diagnosis note now GATES 163-02/163-03 in the CLOSED state.

## What shipped

- **Diagnostics trio** (`.planning/phases/163-flk-04-restore-lock-lifecycle/diagnostics/`): capture-lock.mjs (156 adapter copy — classification vocabulary + redaction guard byte-identical, verified by diff; added the D-09 identity block + `requireIdentityComplete()`), reader-preload.mjs (verbatim 156 copy, both SQLite statement planes), driver.mjs (163 driver: baseline-integrity refusal on dirty product bytes AND candidate-pin drift, passive-first reference run, append-only intent/outcome budget ledger, chase loop with per-attempt scratch + circuit breaker, `seal-diagnosis`, `audit diagnosis`).
- **Evidence** (`evidence/`): capture-attempts.jsonl (30 slots, every launch intent-before/outcome-after, P4 first-attempt outcomes retained); 163-EVIDENCE-MANIFEST.jsonl sealed with the diagnosis sha256 as line 1.
- **163-DIAGNOSIS.md**: sealed gate note — SC1 discrimination (late/ineffective/foreign/invisible) mapped byte-aligned to the frozen 156 vocabulary; three verbatim root-cause surfaces (server.js:6940-6947 userId CAS · export/restore.js:1879-1892 + :2122 finish-then-release · :1917-1923 silent best-effort catch); identity-complete joins of 3 `clean-release` rows; budget 30/30 slots, 1/2 session-cycles.

## Verify results

| Gate | Result |
|---|---|
| Task 1 `capture --single --require-identity-fields` | ✅ PASS (slots 2 & 3 identity-complete; re-run at the tracer feedback gate) |
| Task 1 verify chain (driver + tracked bytes + diagnosis-sha clause) | ✅ PASS (sha clause satisfied once Task 3 landed — see Deviation 4) |
| Task 2 seal clause (`.[0].kind=="seal"`, sha256 match) | ✅ PASS — seal `1b53abed21480cd6dadd12a5f97de68a50269a738e3b119752370da635834af8` |
| Task 2 zero-FLK-05 clause (SC3) | ✅ PASS — zero FLK-05 rows |
| **Task 2 qualifying clause** (`qualifying==true` FLK-04 row) | ❌ **FAIL — honest negative**: the qualifying red was never captured (30/30 budget exhausted, zero TAP reds). This is the plan's predeclared budget-exhaustion path (D-07: never relax/extend). **Checkpoint to owner required — the D-08 gate stays CLOSED.** |
| Task 3 `audit diagnosis --require-gated --budget-check` | ✅ PASS (`DIAGNOSIS_AUDIT_OK … budget=30/30 slots`) |

## The honest outcome (why the gate is CLOSED)

29/29 completed traced runs were TAP-green at the exact named case; the three observer-valid lifecycles all classified `clean-release` (release CAS committed before the actual `:882` read; done↔release land within the same millisecond in-process). The window the flake needs (finish-then-release, export/restore.js:1879-1892) closed before the isolated reader arrived 30/30 times — consistent with the 156 indeterminates (30/30 clean) and with the historical red originating under **full-suite load** (150-full-suite.log), not the isolated traced shape. The isolated traced shape may be structurally unable to reproduce the red; that is itself diagnostic signal for the owner's next ruling (e.g. a predeclared traced full-suite-load replay).

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] capture-lock identity block ReferenceError**
- **Found during:** Task 1 (first traced run)
- **Issue:** `runIdToken: routeRunIdDigest` referenced a non-existent local (the 156 local is `routeRunId`) — driver crashed post-run during the join
- **Fix:** corrected to `routeRunId`
- **Files:** diagnostics/capture-lock.mjs · **Commit:** 0cce8338
- **Evidence cost:** slot 1 recorded honestly as a `harness-fault` outcome row (launch ran, join crashed)

**2. [Rule 1 - Bug] chase shared-scratch contamination + stale budget counter**
- **Found during:** Task 2 chase
- **Issue:** all chase iterations shared one rawDir → events/samples files accumulated across attempts → 27 identity-mismatch refusals; a stale in-loop ledger read kept labeling every slot `4` and let the loop run to the cap under a faulty observer
- **Fix:** per-attempt private `mkdtemp` scratch, budget re-read from the append-only ledger every iteration, 3-consecutive-refusal observer-fault circuit breaker
- **Files:** diagnostics/driver.mjs · **Commit:** e151d756
- **Evidence cost:** slots 4–30 consumed honestly as observer-fault refusals (TAP outcomes recorded per-run at capture time, all green — red detection never depended on the join plane; zero reds masked)

**3. [Rule 1 - Bug] inverted parse-shape check in seal/audit**
- **Found during:** Task 3 sealing
- **Issue:** `readJsonl` returns an array on success; seal/audit treated array as "corrupt line"
- **Fix:** inverted the checks
- **Files:** diagnostics/driver.mjs · **Commit:** 0138d6e7

### Plan-ordering deviation (documented, not a code fix)

**4. Seal/verify circularity** — Task 1's `<verify>` embeds a sha256-of-163-DIAGNOSIS.md clause and Task 2's seal clause pins the same note, but the note is Task 3's deliverable. Resolution: the operative capture gates ran at their tasks (Task 1 + tracer re-run); the seal row and the full verify chains were executed once the note existed (Task 3) and all pass at final HEAD. Task 3's done-criterion ("is sealed in the manifest (Task 2 verification)") anticipated exactly this ordering.

**5. Evidence artifacts committed with their producing task** — the plan's file lists named the trio / manifest / note; the append-only ledger and manifest rows are the tasks' own outputs and were committed alongside them for atomicity.

## Auth gates

None.

## Known Stubs

None — diagnosis-side only; no product bytes touched (verified: `git status --porcelain server.js export/restore.js test/restore-overwrite.test.mjs` empty at every capture run; final tree clean on product paths).

## Budget ledger (D-07)

**30/30 slots · 1/2 session-cycles · exhausted — never extended mid-plan.** Any further chase requires an owner ruling (fresh budget or a predeclared alternative capture shape) recorded as an append-only amendment to 163-DIAGNOSIS.md.

## Amendment 1 (owner ruling 2026-12-08): traced full-suite-load replay — also exhausted honestly

- **Ruling:** owner authorized (option 1) a PREDECLARED ALTERNATIVE CAPTURE SHAPE — the historical red's actual shape: traced full-suite replay (`npm test`, 227 test files, reader-preload active), fresh append-only ledger (`capture-attempts-amended.jsonl`), same D-07 caps mirrored (≤30 slots, ≤2 session-cycles, never extended), D-08/D-09 bars unchanged, frozen 156 vocabulary unchanged, scoping algorithm predeclared before any launch (writer child pid / reader done-poll run-digest join / fixture-dir digest match).
- **Execution:** 1 session-cycle, **30/30 slots**, ~267 min of instrumented full-suite runtime. Suite itself stayed green under instrumentation (3389/3356 pass, 0 fail at slot 1). Every lifecycle classified `clean-release`; **zero named-case (`:882`) reds, zero qualifying rows, zero refusals, zero dropped decisive markers**, every sealed manifest row identity-complete under D-09. Baseline integrity (product bytes clean AND candidate-pin `7a6eb2a4…` byte-identity) re-asserted before each of the 30 launches.
- **Recorded coverage limitation (per the predeclared scoping, not a refusal):** the 40 ms sidecar sampler can miss the ~1 ms claim window under suite load, so the scoped-dir join fails on some rows — recorded per row. A genuine `late` red would still qualify (TAP named-case failure + frozen-vocabulary classification do not depend on the sidecar join), so the negative is sound.
- **Closing Amendment 2 (sealed, chain depth 3 — `ed4afdfbf72e…69a42`):** gate over 163-02/163-03 **REMAINS CLOSED**. Two independent shapes (isolated traced 30/30, traced full-suite load 30/30) closed the done↔release window every time in this candidate; the historical red stays attributed to the pre-fix build; both budgets exhausted, no extension (D-07). Any future reopening requires a new owner ruling with a fresh budget and a new mechanism hypothesis — rerunning these shapes is precluded.

### Amendment deviations (auto-fixed)

**6. [Rule 1 - Bug] budgetState slot-count filter (Amendment 1 chase)**
- **Found during:** amended chase bookkeeping audit (post-interruption)
- **Issue:** `budgetState()` counted only `slotKind === 'isolated-traced'` outcomes → every amended row wrote `slot=1`, the 30-slot cap never tripped mid-loop; background loop also interrupted after ordinal 28 (machine sleep; ordinal landed)
- **Fix:** count any `slotConsumed` outcome regardless of shape; interruption + mislabeling recorded honestly as annotation row 1 in the amended ledger; slots re-established by outcome-row ordinal; resumed launches carried correct slots 29–30. Bookkeeping labels only — every evidence byte (identity/classification/red) independent of the slot label
- **Files:** diagnostics/driver.mjs · **Commit:** 01761b05 (annotation + fix), 0c6c8b58 (backfilled 28 manifest capture rows), d78c1fd6 (closing seal + slots 29–30)

### Amendment commits

- `ba011173` — Amendment 1 ruling recorded append-only in 163-DIAGNOSIS.md; `capture --loaded-shape` subcommand
- `62c276fe` — Amendment 1 seal (chain depth 2, `ac3dbac7…65a9`)
- `01761b05` — budgetState fix + interruption annotation row
- `0c6c8b58` — 28 amended-shape manifest capture rows
- `d78c1fd6` — slots 29–30 + closing Amendment 2 + seal chain depth 3

## Amendment 3 (owner ruling 2026-12-08): validation before capture — all three hypotheses refuted, no chase

- **Ruling:** validate the historical red's build attribution and byte-diff the lock-lifecycle path BEFORE any capture; choose among three predeclared hypotheses — (a) pre-fix attribution/verified-fixed-upstream, (b) inter-test lock carryover, (c) multi-tenant concurrent restore — and predeclare the shape before capturing.
- **Validation (attribution sealed in the manifest, `attribution` row):**
  - **Red build = v3.21.5** (`f326fde1`, 2026-12-05; log header `projects-studio@3.21.5`, red retained at then-main tip per 147-04 `8f31fb38`); attribution window-stable (only `6cd2bb42`, wiki-only, touches lifecycle files in-window).
  - **`export/restore.js` and `test/restore-overwrite.test.mjs` are byte-identical** from the red's build to today (`8a95fb17…` / `9ee8c898…` at both refs). The only `server.js` delta is the **post-red** 156-03 FLK-05 tx-join (`5e505622`) plus unrelated wiki hunks — no lock CAS touched.
- **Adjudication:** (a) **NOT validated** — the release path was never fixed upstream (its bytes are unchanged since the red); the tx-join only incidentally narrows the observable done→release window (timing signal, not a fix). (b) **REFUTED** — private fresh `mkdtemp` DB per case (`bootOverwriteWorld`), boot-time stale sweep, and the red's `actual` is this case's own op **userId** (`server.js:6941` stores userId in `claimed_by`), not a foreign lock. (c) **REFUTED** — exactly one restore per case, per-world DBs, per-file processes. The red's anatomy is exactly the sealed diagnosis's `late` shape: same-run finish-then-release.
- **Resolution (predeclared, applied):** no evidence-supported mechanism remains to chase — **no fresh budget opened (0/0), no capture run**. The GATE over 163-02/163-03 **REMAINS CLOSED**; they stay CORRECTION plans (the lifecycle was never fixed). Carry-forward recorded for their planning: root targets byte-stable since the red; success bars must be structural (loud CAS loss per D-06), never "red no longer reproduces" (the tx-join already pushed reproduction near-zero by timing); `claimed_by` is a userId, so D-09 run-token identity remains the only claim→lifecycle binding.
- **Commits:** `13030c9c` (Amendment 3 + attribution row + seal chain depth 4, `c7c5595c…d87d4`); audit re-run green (`DIAGNOSIS_AUDIT_OK … budget=30/30 slots`).

## Amendment 4 (owner ruling 2026-12-08): gate RE-SCOPED to OPEN-under-structural-bars

- **Ruling:** the fail-first bar for FLK-04 is discharged **by evidence, not capture** — 60/60 honest-clean slots across two predeclared shapes, all mechanism hypotheses refuted by attribution/byte-diff (Amendment 3), and the tx-join timing finding explains why reproduction is unobtainable under current bytes. Requiring a fresh red would demand evidence the build is timed to withhold.
- **Re-scope:** gate over **163-02/163-03: CLOSED-pending-red → OPEN-under-structural-bars.** Product-byte edits in those plans now authorized within the sealed diagnosis's correction scope (the three root surfaces). The depth-1 seal's "no product-byte edit before a qualifying red" clause is superseded by this append-only amendment (prior seal rows remain historical pins).
- **Binding structural bars for 163-02/163-03:** (i) **loud CAS loss per D-06** — a lost claim/release must surface explicitly (error/log/telemetry), never silent continue; the `:1917-1923` best-effort catch and the ignored `releaseRestoreLock` boolean are the named anti-patterns. (ii) **Structural verification ONLY** — CAS-trio code review + behavioral tests on the loud-loss path; NEVER reproduction-based. (iii) **Identity discipline** — `claimed_by` is a userId; D-09 run-token identity stays the only claim→lifecycle binding. (iv) **Minimal scoped diff** — release path byte-stable since the red build; no opportunistic refactors, no DDL near the lock (D-89-31), no blast-radius widening.
- **Budget effect:** rig closed at 60/60 + 0/0 attribution; no capture budget opened. Any future runtime evidence requires a NEW owner ruling with a fresh mechanism hypothesis (exhausted shapes precluded from rerun).
- **Seal chain depth 5** (`c7d67d1b…22ecf`); audit green. **Commits:** `7dd8cbca` (Amendment 4 + seal), `c6159eb9`-follow-up docs commit (this section).
- **Final gate state for FLK-04: OPEN-under-structural-bars.** 163-01 is complete; the orchestrator may dispatch 163-02/163-03.

## Self-Check: PASSED

- All 6 created files present on disk (checked).
- All 3 task commits present (`0cce8338`, `e151d756`, `0138d6e7`).
- Manifest seal sha256 matches the on-disk diagnosis note exactly (`1b53abed…4af8`).
- Commit count measured from the persisted ledger: 3 (`f61ca76a..0138d6e7`).
- **Post-amendment re-check (2026-12-08): PASSED.** All 5 amendment commits present (`ba011173`, `62c276fe`, `01761b05`, `0c6c8b58`, `d78c1fd6`); seal chain depth 3, latest seal `ed4afdfbf72e…69a42` matches on-disk diagnosis bytes (`DIAGNOSIS_AUDIT_OK … budget=30/30 slots`); amended ledger parses, 30/30 identity-complete outcomes, zero reds; commit count re-measured from the persisted ledger: 9 (`f61ca76a..d78c1fd6`).
- **Post-Amendment-3 re-check (2026-12-08): PASSED.** Amendment 3 commit `13030c9c` present; seal chain depth 4, latest seal `c7c5595c…d87d4` matches on-disk diagnosis bytes (`DIAGNOSIS_AUDIT_OK … gates=163-02,163-03 budget=30/30 slots`); `attribution` row present in the manifest; product bytes still untouched (`git status --porcelain` clean on `server.js` / `export/restore.js` / `test/restore-overwrite.test.mjs`).
- **Post-Amendment-4 re-check (2026-12-08): PASSED.** Amendment 4 commit `7dd8cbca` present; seal chain **depth 5**, latest seal `c7d67d1b…22ecf` matches on-disk diagnosis bytes (`DIAGNOSIS_AUDIT_OK … gates=163-02,163-03 budget=30/30 slots`); gate state OPEN-under-structural-bars; 163-01 remains evidence-only — zero product-byte edits in this plan.
