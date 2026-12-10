# Roadmap: Projects Studio

## Milestones

- ✅ **v3.24 Close Everything by Fixing** - Phases 160–167 (shipped 2026-12-10)
- 🚧 **v3.26 Fix the Candidates** - Phases 168–170 (in progress)

## Phases

- [x] **Phase 168: Qualify-Instrument Review Fixes** - Resolve the six info-severity REVIEW.md findings (IN-02..07) in the scripts/qualify instruments, each with a named regression case in the 122-case suite (completed 2026-12-10)
- [x] **Phase 169: Webhook Hardening & Broken-Windows Disposition** - Timing-safe token compare on the webhook test route, and a terminal adjudication of every open broken-windows ledger entry (completed 2026-12-10)
- [x] **Phase 170: Integrated Qualification Gate Closure** - Re-freeze the ordinary-gate baseline on the final integrated candidate and close the milestone with the qualify-instrument suite green (completed 2026-12-10)

## Phase Details

### Phase 168: Qualify-Instrument Review Fixes

**Goal**: The qualify instruments behave honestly and consistently at their flagged seams — no dead knobs, no unhandled rejections, no descriptor leaks, no unbounded spawns, single-source witness vocabulary, fail-fast argument parsing.
**Depends on**: Nothing (first phase of the milestone)
**Requirements**: REVIEW-01, REVIEW-02, REVIEW-03, REVIEW-04, REVIEW-05, REVIEW-06
**Success Criteria** (what must be TRUE):
  1. Running the proof-gate CLI with `--require-no-retries` either no longer parses that flag (usage text agrees) or documents it as an accepted no-op — header text and behavior are consistent, and the resolution is pinned by a test case
  2. A redaction violation mid-batch in `lane-runner.mjs` `runLane` produces the honest-stop path (report written, exit 1, rows retained) — never an unhandled rejection with partial rows; the negative-path behavior is demonstrated by a test case
  3. `executeSlot` closes parent-side stdout/stderr fds — a long runner process shows no per-slot descriptor growth; a test case proves the closure
  4. `gate.mjs` and `pg-contrast.mjs` spawned commands carry bounded timeouts, and a SIGTERM result is recorded as an honest red/timeout row (the run ends with a verdict, not a hang); test cases cover both the bounded-timeout behavior and the honest-row recording
  5. `audit-sc1.mjs` renders the registry's `witness` text (the witness vocabulary appears once, not the cause twice), and `parseArgs` rejects values starting with `--` with a clear message — both pinned by test cases in `test/qualify-gate-tools.test.mjs`

**Plans**: 5/5 plans complete

Plans:
- [x] 168-01-PLAN.md
- [x] 168-02-PLAN.md
- [x] 168-03-PLAN.md
- [x] 168-04-PLAN.md
- [x] 168-05-PLAN.md
- [ ] 168-PLAN-01.md — Remove the dead `--require-no-retries` knob (REVIEW-01), pin the flag-free retry-marker refusal, and restore the D-07 suite to a green baseline
- [ ] 168-PLAN-02.md — One honest-stop redaction guard across `runLane` and descriptor closure in `executeSlot` (REVIEW-02, REVIEW-03)
- [ ] 168-PLAN-03.md — Bounded spawn timeouts in `gate.mjs` / `pg-contrast.mjs` with honest timeout rows (REVIEW-04)
- [ ] 168-PLAN-04.md — Registry `witness` returned and rendered once, fail-fast `parseArgs` in `audit-sc1.mjs` (REVIEW-05, REVIEW-06)

### Phase 169: Webhook Hardening & Broken-Windows Disposition

**Goal**: The webhook test route compares tokens through the fixed-size timing-safe helper with rejection behavior preserved, and the broken-windows ledger reaches a terminal, internally-consistent adjudication of all 19 open rows.
**Depends on**: Nothing (independent of Phase 168 — may execute in parallel; both small)
**Requirements**: HARD-01, WINDOWS-01
**Success Criteria** (what must be TRUE):
  1. The webhook test route's inline token compare at server.js:9512 is replaced by the `passTokenOk` timing-safe helper — a valid token still passes and an invalid token is still rejected exactly as before (rejection behavior preserved, HARD-03 pattern from 166-01), pinned by a regression test
  2. Every open broken-windows entry (rows 1–15, 17–20) carries a terminal adjudication — `fixed` (code fixed this milestone or verifiably superseded) or `waived` (owner-ratified reason recorded) — with no row silently dropped
  3. The rendered table in `.planning/WINDOWS.md` is regenerated from the fenced JSON source of truth (JSON edited first, table derived), and `gsd_run windows status` reports an `open_count` consistent with the adjudications — no table/JSON drift remains

**Plans**: 2/2 plans complete

Plans:
- [x] 169-01: HARD-01 — webhook /test token gate swaps to the timing-safe `passTokenOk` helper (env precheck first, override gates byte-unchanged) + two named `HARD-01:` regression cases
- [x] 169-02: WINDOWS-01 — repair the ledger table/JSON drift, owner-ratify the 19-row disposition batch (13 fixed / 6 waived), one JSON-first regeneration, `windows status` oracle at 0/6/14/20

### Phase 170: Integrated Qualification Gate Closure

**Goal**: The milestone closes on an honestly measured integrated candidate — ordinary gate clean at the held or re-frozen baseline, gates green, and the qualify-instrument regression suite passing with new cases for every Phase 168 fix.
**Depends on**: Phase 168, Phase 169
**Requirements**: QUAL-01
**Success Criteria** (what must be TRUE):
  1. The ordinary gate is clean on the final integrated candidate — observed at **3528 tests / 3494 pass / 0 fail / 34 skipped, exit 0**, or honestly re-frozen at new observed figures with the skip multiset explained against the frozen reference (named allowance stated) [observed at the gate row: **3576 tests / 3542 pass / 0 fail / 34 skipped, exit 0** — re-frozen honestly per the named allowance (+2 / −1, digest `7b68e6aa…`), see `170-DECISION-Q1.md`]
  2. Lint, format and build all exit 0 on the same candidate
  3. The qualify-instrument regression suite (`test/qualify-gate-tools.test.mjs`, 122 cases) passes on the integrated candidate with at least one new case per REVIEW-01..06 fix [correction at close: the figure beside `test/qualify-gate-tools.test.mjs` is **84** cases (the five qualify suites total **145**; `122` was the five-suite total at tag `v3.25.9`), see `170-DECISION-Q1.md`]
  4. No sealed v3.24 evidence bytes changed — `.planning/milestones/v3.24-phases/167-*/evidence/` remains append-only and untouched, verifiable by digest

**Plans**: 6/6 plans complete

Plans:
**Wave 1**
- [x] 170-01: format repair + HARD-01 pin hardening

**Wave 2** *(blocked on Wave 1 completion)*
- [x] 170-02: release identity 3.26.0 + allowance copy-forward + 169 dispositions

**Wave 3** *(blocked on Wave 2 completion)*
- [x] 170-03: gate run, row judge, sealed-evidence integrity proof

**Wave 4** *(blocked on Wave 3 completion)*
- [x] 170-04: re-freeze decision + REQUIREMENTS restatement + validation contract

**Wave 5** *(blocked on Wave 4 completion)*
- [x] 170-05: ROADMAP/STATE/PROJECT close

**Wave 6** *(blocked on Wave 5 completion)*
- [x] 170-06: tag v3.26.0 and publish confirmation

## Progress

**Execution Order:**
Phases execute in numeric order: 168 → 169 → 170 (168 and 169 are independent and may parallelize — disjoint surfaces)

| Phase | Plans Complete | Status | Completed |
|-------|----------------|--------|-----------|
| 168. Qualify-Instrument Review Fixes | 5/5 | Complete    | 2026-12-10 |
| 169. Webhook Hardening & Broken-Windows Disposition | 2/2 | Complete    | 2026-12-10 |
| 170. Integrated Qualification Gate Closure | 6/6 | Complete    | 2026-12-10 |
