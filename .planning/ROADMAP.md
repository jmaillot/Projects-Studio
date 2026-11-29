# Roadmap: Projects Studio

## Milestones

- 🚧 **v3.14 Backlog Debt Clearance** — Phases 121–125 (in progress)
- ✅ **v3.13 Sweep Fix & Picker Design** — Phases 119–120 (shipped 2026-11-29 — [archive](milestones/v3.13-ROADMAP.md))
- ✅ v3.12 Test Stability & Polish (Shipped: 2026-11-29 — Phase 118 — [archive](milestones/v3.12-ROADMAP.md))
- ✅ v3.11 Design-Language Sweep (Shipped: 2026-11-29 — Phases 116–117 — [archive](milestones/v3.11-ROADMAP.md))
- ✅ v3.10 Housekeeping Debts (Shipped: 2026-11-29 — Phases 114–115 — [archive](milestones/v3.10-ROADMAP.md))
- ✅ v3.9 Backup & Settings UI Refresh (Shipped: 2026-11-29 — Phases 111–113 — [archive](milestones/v3.9-ROADMAP.md))
- ✅ v3.8 Governance UI Refresh (Shipped: 2026-11-29 — Phases 109–110 — [archive](milestones/v3.8-ROADMAP.md))
- ✅ v3.7 Mappings UX & Team Mapping (Shipped: 2026-11-29 — Phases 106–108 — [archive](milestones/v3.7-ROADMAP.md))
- ✅ v3.6 Entra ID Mappings & Restore Sources (Shipped: 2026-11-28 — Phases 101–105 — [archive](milestones/v3.6-ROADMAP.md))
- ✅ v3.5 Backup Destinations SMB & FTP (Shipped: 2026-11-27 — Phases 96–100)
- ✅ v3.4 UX Polish & Backup Console Refinement (Shipped: 2026-11-24 — Phases 91–95)

*(full shipped-milestone history lives in PROJECT.md + CHANGELOG.md)*

---

## Phases

**Phase Numbering:**
- Integer phases (121, 122, …): planned milestone work — v3.14 continues from v3.13's 120 and never restarts at 1
- Decimal phases (121.1, …): urgent insertions, marked INSERTED, executed between their neighbours

**v3.14 Backlog Debt Clearance — milestone goal:** close the verified backlog debt — release
bookkeeping (v3.13 shipped without a version bump or a CHANGELOG entry), 18 unarchived phase
directories, the 260-file prettier gap that keeps CI red, the dead e2e gate, and the R-16 parks —
with **zero product behaviour change**.

**Ordering is load-bearing: bookkeeping → reformat → park evidence.** Bookkeeping lands first so
the 260-file diff is attributable to v3.14 and not entangled with release/archive edits. The
reformat is split into zone commits (`test/` last, because it hosts the repairs from every earlier
zone) so a red suite is never undiagnosable. Park evidence is taken on the settled tree. The
before/after disagreement between the researchers is dissolved by splitting the park work:
**classification lands with the bookkeeping** (read-only, and it decides whether a real code fix is
needed), **Tier-1 full-suite evidence lands last**.

- [x] **Phase 121: Release Identity, Archive Hygiene & Park Classification** - Make the repo's account of what shipped true, empty `.planning/phases/`, and classify the three parks — all before the reformat diff exists (completed 2026-11-29)
- [x] **Phase 122: Reformat Pre-Flight — Carve-Outs, Scanner & E2E Gate Repair** - Exclude the four paths the reformat would destroy, fix the i18n scanner so a paren-stripped lookup is not read as a display table, and bring the dead e2e gate back to life before the e2e zone needs verifying (completed 2026-11-29)
- [x] **Phase 123: Reformat Zones — src, e2e, server.js, rest** - Four zone commits, each green on its own, with `server.js` alone and the pins unmoved (completed 2026-11-29)
- [x] **Phase 124: Reformat Zone — test/ Last, and the 19 Re-Anchors** - The 167-file zone lands last with its 19 reformat-caused assertions repaired by matching strategy, closing the repo-wide format gate (completed 2026-11-29)
- [ ] **Phase 125: Park Closure on the Settled Tree** - Close the three parks at the evidence tier each classification supports, keyed on test name, with no skip and no retry

**Coverage:** 33/33 requirements mapped — 121 → 10 (REL-01..04, ARC-01..05, PARK-01) ·
122 → 10 (CAR-01..04, SCN-01..03, E2E-01..03) · 123 → 5 (FMT-01..04, FMT-08) ·
124 → 4 (FMT-05..07, FMT-09) · 125 → 4 (PARK-02..05). Zero orphans, zero duplicates.

---

## Phase Details

### Phase 121: Release Identity, Archive Hygiene & Park Classification

**Goal**: The repository's account of what shipped is true and the tree is a clean starting point — a real `3.13.0` release record, an archive split that puts six milestones' directories where they belong, no dead bookkeeping, and a written classification per park that decides whether a code fix must precede the reformat. Zero product code churn: this phase moves files, writes records, and reads code.

**Depends on**: Nothing (first phase of v3.14)

**Requirements**: REL-01, REL-02, REL-03, REL-04, ARC-01, ARC-02, ARC-03, ARC-04, ARC-05, PARK-01

**Standing constraints**: zero new npm dependencies · `.prettierrc.json` byte-identical to `b4774cb1` · pins `data-a 634 / data-v 95 / data-r 64` · baseline 2829 tests / 0 documented failures · `--test-concurrency=2` unchanged · no `src/` or `server.js` behaviour change (reformatted, never rewritten)

**Success Criteria** (what must be TRUE):
  1. `node -p "require('./package.json').version"` prints `3.13.0`, both `package-lock.json` version fields (root and `packages[""]`) read `3.13.0`, and `CHANGELOG.md`'s first `## [` heading is `[3.13.0] — 2026-11-29 — Sweep Fix & Picker Design` — the string `3.14.0` appears in none of them
  2. `node --test test/release-identity.test.mjs` passes, and mutating any one of the three version fields turns it red (mutation reverted; the red run recorded) — the gate is disprovable, not decorative
  3. `phases clear --confirm` reports `{"cleared": 0}`, and the archive arrived as renames: `git log --diff-filter=R --name-status` shows phases 106→118 as `R100` entries inside the six destination folders `v3.7-phases` … `v3.12-phases`, with no directory from v3.12 or earlier left in `.planning/phases/`
  4. Phases 101–105 are absent from `.planning/phases/`, the recorded `diff -rq` against `milestones/v3.6-phases/` was silent before deletion, and `.planning/milestone.lock` no longer exists
  5. `PROJECT.md` carries zero of the three dead `Active` entries and one disposition line per entry (56-02 closed v3.2 · 999.1/Phase 57 grep-verified dangling · chip-input superseded by v3.13); `git rev-parse v3.13` is unchanged from its pre-milestone value with the tag/CHANGELOG discrepancy annotated in `milestones/v3.13-ROADMAP.md`; each park carries a written verdict naming a deterministic code path as `file:line` or documenting its absence, and `git diff --exit-code src server.js` exits 0 — classification read code, it did not change it

**Plans**: TBD

**Conditional insertion**: if PARK-01's classification finds a deterministic code path, an INSERTED phase `121.1` lands **before** Phase 122 so the code fix is never entangled with a reformat commit. If it finds none, no insertion is created and the parks proceed to Phase 125 as "documented, cause identified, unfixed" candidates.

---

### Phase 122: Reformat Pre-Flight — Carve-Outs, Scanner & E2E Gate Repair

**Goal**: The reformat can run without destroying pinned, generated, or operator-contract files, without failing the build, and with an e2e gate that actually executes — because the four exclusions are written down with their measured reasons, the i18n scanner no longer misreads a paren-stripped lookup as a display table, and the spec that kills all 155 e2e tests at import time is repaired.

**Depends on**: Phase 121 (and `121.1` if inserted)

**Requirements**: CAR-01, CAR-02, CAR-03, CAR-04, SCN-01, SCN-02, SCN-03, E2E-01, E2E-02, E2E-03

**Standing constraints**: zero new npm dependencies · `.prettierrc.json` byte-identical to `b4774cb1` · pins `data-a 634 / data-v 95 / data-r 64` · baseline 2829 tests / 0 documented failures · `--test-concurrency=2` unchanged · no `src/` or `server.js` behaviour change — the scanner lives in `scripts/`, so the reformat-only constraint does not bind it, and `src/` is not edited to dodge a scanner bug

**Success Criteria** (what must be TRUE):
  1. `npx prettier --check public/sw.js src/lib/timezones.js docs README.md` exits 0 and `npx prettier --write` over those same paths leaves `git status --short` empty — the four carve-outs are genuinely unreachable by the reformat, and each `.prettierignore` entry carries a comment naming its own measured reason (sha256 pin · generator drift · copy-paste snippet contract · same class as `docs/`)
  2. `node --test test/sw-contract.test.mjs` is fully green and `SW_HASH_PIN` is byte-identical to its `b4774cb1` value — the pin was not updated to make a gate pass
  3. `node scripts/gen-timezones.mjs && git diff --exit-code src/lib/timezones.js` exits 0 — generator and artifact still agree
  4. With `src/pages/inbox.js` reformatted in a scratch copy of the tree, `node scripts/i18n-scan.mjs` reports 0 unlisted and exits 0; `npm run build` succeeds on the current tree and `test/fixtures/i18n-pending.json` is still empty — the allow-list absorbed nothing
  5. `node --test test/i18n-scan.test.mjs` is green and includes one regression case for the paren-stripped form that fails against the pre-fix scanner (revert-verified); `npm test` still reports 2829 / 0 documented failures on the unformatted tree; `node --test test/oidc-docs.test.mjs` is green with §19's 4-space `services:` nesting intact
  6. `npm run e2e` **executes all 155 tests** — 0 aborted at import, versus 0 executed at `b4774cb1` — with exactly the 6 recorded pre-existing failures (`backup-console-restore-op`, `dashboard`, `flows` 2FA-fr, `french-overflow` 21-route sweep, `operator-revoke-cycle` en+fr) and 149 passing; those 6 are recorded as carried debt, not fixed here
  7. Removing any single key from one catalogue makes **one** e2e test fail rather than aborting the run — the module-top-level assertion pattern that silently killed 155 tests is gone, proven by a deliberate removal and its restoration

**Plans**: 3/3 plans complete

Plans:
- [x] 122-01-PLAN.md — Carve-outs: measured `.prettierignore` entries + gen-timezones marker-splice (CAR-01..04)
- [x] 122-02-PLAN.md — Scanner repair: narrow lookup rule + revert-verified regression + scratch proof (SCN-01..03)
- [x] 122-03-PLAN.md — E2E gate repair: await-access spec fix, criterion-7 proof, baseline run (E2E-01..03)

---

### Phase 123: Reformat Zones — src, e2e, server.js, rest

**Goal**: Four of the five zones are reformatted, each in its own green commit, so the 260-file diff is attributable zone by zone — with `server.js` never bundled with anything else, the pins unmoved, and the scanner repair proven to hold *under* the reformat rather than beside it.

**Depends on**: Phase 122

**Requirements**: FMT-01, FMT-02, FMT-03, FMT-04, FMT-08

**Standing constraints**: zero new npm dependencies · `.prettierrc.json` byte-identical to `b4774cb1` · pins `data-a 634 / data-v 95 / data-r 64` · baseline 2829 tests / 0 documented failures · `--test-concurrency=2` unchanged · no `src/` or `server.js` behaviour change — a zone commit that changes an identifier, a string literal or an assertion value is a defect, not a repair

**Success Criteria** (what must be TRUE):
  1. `npx prettier --check src e2e server.js export scripts mailer.js mcp.js groups.js domains.js db-adapter.mjs vite.config.js eslint.config.js webhook-ssrf.js search-terms.mjs integrations` exits 0, while repo-wide `npx prettier --check .` fails **only** on `test/` paths — exactly the four zones are done and the fifth is untouched
  2. Each zone is exactly one commit (four distinct commits; `git show --stat` proves `server.js` carries no other path), and after every one of them `node scripts/i18n-scan.mjs` exited 0, `npm run lint` exited 0, `npm test` reported 2829 tests / 0 documented failures, and `git status --short` was empty
  3. `node scripts/i18n-scan.mjs` exits 0 against the formatted `src/` tree and `npm run build` succeeds — the scanner repair survives the reformat that triggered it
  4. Pins are unmoved at `data-a 634 / data-v 95 / data-r 64`; the `verbs` pin's `86 → 85` delta is reconciled to a named `file:line` in the phase summary **before** any pin edit, and no pin was edited to make a gate pass
  5. `git diff -w --stat` is empty for each of the four commits — no identifier, string literal or assertion value changed — and after the `e2e/` zone commit `npm run e2e` still executes all 155 tests with **exactly** the 6 pre-existing failures recorded in Phase 122 (no new failure, no abort): the reformat contributes zero e2e regressions, measured rather than assumed

**Plans**: 5/5 plans complete (sequential — one commit-group per plan, waves 1–5)

Plans:
- [x] 123-01-PLAN.md — Pre-zone verbs-regex fix (fix(123-00)) + D-123-3 scratch proof + 2832/0 baseline (FMT-08)
- [x] 123-02-PLAN.md — src zone: rows 2–8 repairs ahead (fix(123-01-a)) + pure-whitespace reformat style(123-01) + gates (FMT-01, FMT-08)
- [x] 123-03-PLAN.md — e2e zone: style(123-02) + gates + the one e2e run vs 122-E2E-BASELINE (FMT-02)
- [x] 123-04-PLAN.md — server.js alone: rows 9–10 repairs ahead (fix(123-03-a)) + solo style(123-03) + gates (FMT-03)
- [x] 123-05-PLAN.md — rest zone: row-11 repair ahead (fix(123-04-a)) + style(123-04) + criteria 1/3/5 proofs + annotations (FMT-04, FMT-08)

---

### Phase 124: Reformat Zone — test/ Last, and the 19 Re-Anchors

**Goal**: The last and largest zone lands with its own repairs, so that every repair from every earlier zone has already settled in the files being formatted — and the 19 reformat-caused failures are closed by re-anchoring each assertion's **matching strategy**, never its expected value, finally making `prettier --check .` exit 0 repo-wide.

**Depends on**: Phase 123

**Requirements**: FMT-05, FMT-06, FMT-07, FMT-09

**Standing constraints**: zero new npm dependencies · `.prettierrc.json` byte-identical to `b4774cb1` · pins `data-a 634 / data-v 95 / data-r 64` · baseline 2829 tests / 0 documented failures · `--test-concurrency=2` unchanged · no `src/` or `server.js` behaviour change — and no assertion skipped, deleted, or widened to `.*` to manufacture a green run

**Success Criteria** (what must be TRUE):
  1. `npm test` reports 2829 tests / 0 documented failures with all 19 previously-failing assertions passing **by name**, and each of the 19 is listed in the phase summary with its repair class (bounded slice · paren-agnostic · whitespace-tolerant table regex · single-line-call re-anchor) and the strategy it was re-anchored to
  2. `npx prettier --check .` exits 0 repo-wide and `.prettierrc.json` is byte-identical to `b4774cb1` (`git diff --exit-code b4774cb1 -- .prettierrc.json`)
  3. No assertion's expected value changed and none was skipped or widened: `git diff -w` for the `test/` zone shows no value edits, the `grep -c '\.skip('` total across `test/*.test.mjs` is unchanged from `b4774cb1`, and no `.*` widening was introduced
  4. `node scripts/i18n-scan.mjs`, `npm run lint` and `npm run build` all exit 0 on the fully formatted tree, and `git status --short` is empty after the suite restores its probes
  5. `git diff -w b4774cb1 -- . ':!.planning'` shows whitespace/reflow only across all five zones — no behaviour-bearing line changed anywhere in the milestone's reformat

Plans: 2/2 plans complete

Plans:
- [x] 124-01-PLAN.md — style(124-01) zone commit over all 168 test/ files (tracer: reformat + round-trip purity + full D-123-5 gate cycle proving FMT-07 repo-wide green; re-anchor list measured EMPTY per D-124-1)
- [x] 124-02-PLAN.md — D-124-6 added-lines audit + .skip census + D-124-7 FMT-09 milestone-wide audit + criterion-1 null-result record

---

### Phase 125: Park Closure on the Settled Tree

**Goal**: The three parks close honestly — keyed on test name, at the evidence tier their Phase-121 classification actually supports, on the tree that ships. Isolated green is the expected null result for a contention flake and closes nothing; Tier-1 full-suite evidence at `--test-concurrency=2` is the only measurement that can close one, and otherwise the park closes as "documented, cause identified, unfixed".

**Depends on**: Phase 124 (evidence must describe the shipped tree, not a tree the next commit rewrites)

**Requirements**: PARK-02, PARK-03, PARK-04, PARK-05

**Standing constraints**: zero new npm dependencies · `.prettierrc.json` byte-identical to `b4774cb1` · pins `data-a 634 / data-v 95 / data-r 64` · baseline 2829 tests / 0 documented failures · `--test-concurrency=2` unchanged · no `src/` or `server.js` behaviour change · no test skipped, no retry added, `--test-concurrency=1` never adopted (R-20)

**Success Criteria** (what must be TRUE):
  1. Each park is keyed on a test name with line numbers demoted to hints, and all three stale coordinates are corrected against the formatted files — `backup-routes` → the test at 534 (not the `KNOWN FLAKE` comment at `:48`), `governance` → the `member_released` assertion inside the test at 197 (not `:242`), `locale-registry` → the scan-gate test at 161 — each confirmed by `grep -n`
  2. Each park carries the verdict its evidence supports: a deterministic reproduction, or `×3` consecutive full-suite green at `--test-concurrency=2` → **closed**; otherwise **closed as "documented, cause identified, unfixed"** with the cause named. No park is closed on isolated green alone
  3. `WINDOWS.md` carries one closure row per park in the F1 row's shape (park · test key · evidence tier · verdict · date)
  4. `npm test` at `--test-concurrency=2` reports 2829 tests / 0 documented failures on the final tree
  5. The runner configuration is untouched: `grep -c -- '--test-concurrency=2' package.json` is unchanged, `git diff b4774cb1 -- package.json` contains only the `3.13.0` version line, `e2e/playwright.config.mjs` is byte-identical, and `git diff b4774cb1 -- test/ | grep -c '\.skip('` finds no new skip

**Plans**: 2 plans

Plans:
- [ ] 125-01-PLAN.md — coordinate re-verification + park header corrections (annotate-not-rewrite, name-keyed) + coordinate transcript
- [ ] 125-02-PLAN.md — ×3 Tier-1 evidence window (D-125-1 protocol) + WINDOWS closure rows + criterion-5 immutability proof

---

## Progress

**Execution Order:**
Phases execute in numeric order: 121 → (121.1 if INSERTED) → 122 → 123 → 124 → 125

| Phase | Plans Complete | Status | Completed |
|-------|----------------|--------|-----------|
| 121. Release Identity, Archive Hygiene & Park Classification | 3/3 | Complete    | 2026-11-29 |
| 122. Reformat Pre-Flight — Carve-Outs, Scanner & E2E Gate Repair | 3/3 | Complete    | 2026-11-29 |
| 123. Reformat Zones — src, e2e, server.js, rest | 5/5 | Complete    | 2026-11-29 |
| 124. Reformat Zone — test/ Last, and the 19 Re-Anchors | 2/2 | Complete    | 2026-11-29 |
| 125. Park Closure on the Settled Tree | 0/2 | Not started | - |

---

## Shipped Milestones

<details>
<summary>✅ v3.13 Sweep Fix & Picker Design (Phases 119–120) — SHIPPED 2026-11-29</summary>

**Goal:** Two parts. (1) The carried server-side fix: the sweep fire-loop catch records an honest `failed` row (UPDATE-then-INSERT per R-27) AND fires the failure email (R-26) — restoring the D-06 never-silent contract and closing the F1 park permanently. (2) The picker design rework: the owner shows reference patterns via browse one by one (R-28), each captured pattern becomes the design contract for the designated pickers.

**Constraints (standing):** ×5 locales same commit; pins at data-a 634 / data-v 95 / data-r 64 / verbs 86; baseline 2829 / 0 documented failures; picker rework presentation-only (zero server diff unless a payload gap surfaces at discuss).
*(Corrected 2026-11-29 at milestone close: this line was written as "data-a 635 / data-v 94" and "2836". The measured pins at both phase commits are 634 / 95 / 64, and the suite count after Phase 120's two key retirements is 2829. Annotated rather than silently rewritten — the delta is explained in the Phase 120 verification report.)*

**Research:** `.planning/research/SWEEP-FIX.md` (23c64031 — HIGH; zero migration, `failed` already in the schema CHECK both engines + UI ×5; the one design decision: UPDATE-then-INSERT; consumer-safety table all-green).

- [x] **Phase 119: Sweep Fix — Server-Side** (1/1 plan) — completed 2026-11-29
  - Catch UPDATE-then-INSERT (R-27, guarded) (SF-01)
  - Failure email on throw path (R-26, guarded) (SF-02)
  - Test :198 widened to `failed|skipped_overlap`; park bookkeeping closed (SF-03)
  - Consumer safety verified; overlap test ×20 isolated + full suite (SF-04)
  - Success criteria: one honest `failed` row per throwing fire, visible in history + unified filter, email fires ✅ · overlap test 20/20 isolated ✅ · park bookkeeping closed annotate-not-rewrite, pins/keys untouched ✅
- [x] **Phase 120: Picker Design Rework — Client-Only** (1/1 plan) — completed 2026-11-29
  - Reference patterns captured via browse as design contracts (PK-01)
  - Reimplementation ×5, `esc()`, pins annotated if shifted (PK-02)
  - Zero server diff unless a payload gap surfaces (PK-03) — the console column parity surfaced that gap: two additive read-only fields on existing GETs, owner-accepted
  - Success criteria: each picker matches its captured reference (verified via browse on the real app) ✅ · ×5 parity + `i18n:scan` clean, zero new route ✅ · full suite 2829 / 0 ✅

</details>

---

*Next action: `/gsd-plan-phase 121` — the roadmap is written; no phase is planned yet.*
