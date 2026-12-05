---
phase: 147-ci-stabilization-green-baseline-close-out
verified: 2026-12-05T14:10:00Z
status: human_needed
score: 14/14 must-haves verified
covered_files:
  - .planning/phases/147-ci-stabilization-green-baseline-close-out/147-01-PLAN.md
  - .planning/phases/147-ci-stabilization-green-baseline-close-out/147-01-SUMMARY.md
  - .planning/phases/147-ci-stabilization-green-baseline-close-out/147-02-PLAN.md
  - .planning/phases/147-ci-stabilization-green-baseline-close-out/147-02-SUMMARY.md
  - .planning/phases/147-ci-stabilization-green-baseline-close-out/147-03-PLAN.md
  - .planning/phases/147-ci-stabilization-green-baseline-close-out/147-03-SUMMARY.md
  - .planning/phases/147-ci-stabilization-green-baseline-close-out/147-04-PLAN.md
  - .planning/phases/147-ci-stabilization-green-baseline-close-out/147-04-SUMMARY.md
  - CHANGELOG.md
  - package-lock.json
  - package.json
  - test/backup-scheduler.test.mjs
  - test/group-mappings-api.test.mjs
  - test/helpers/server.mjs
  - test/release-identity.test.mjs
covered_digest: "v2:sha256:768319f9c976cd60646d2cc549e1ef8b82b2144617f9eed4cab354a38709dd39"
behavior_unverified: 0
overrides_applied: 0
human_verification:
  - test: "Adjudicate the retained red main-tip CI run 47521563470 (D-89 pollDb timeout flake, test/restore-instance.test.mjs:540) on docs-only commit 680cb4c7. Review it against: tag run 47521561058 (f326fde1, 5/5 green incl. docker-publish + French catalogue smoke), and main runs 47527346636 (8f31fb38) + 47527354701 (03212a80, current main tip) — both completed/success at non-planning bytes identical to the green candidate (verifier-confirmed: git diff --exit-code f326fde1 680cb4c7 -- . ':!.planning' exit 0)."
    expected: "Owner accepts the red as a transient fire of the pre-existing D-89 restore-instance pollDb flake family (outside Phase 147's declared scope: PATCH ladder + backup-scheduler overlap + T2 deferral) — the SUMMARY's 'requalify on next push' option has effectively self-resolved: two subsequent identical-byte main runs are green, including the current tip. Alternatively, owner commissions dedicated D-89 flake stabilization in the next milestone."
    why_human: "The phase plan explicitly reserved this decision for the owner ('retained un-rerun per plan, open for owner adjudication'); accepting a historical red as flake-classified rather than demanding stabilization is a risk-acceptance judgment, not programmatically verifiable. No rerun-masking occurred — the greens are fresh runs on fresh commits."
---

# Phase 147: CI Stabilization & Green-Baseline Close-out — Verification Report

**Phase Goal:** The group-mappings PATCH ladder flake is root-caused and stabilized (not masked), and the milestone closes on a trustworthy fully-green baseline: lint/format gates verified green with evidence, stale records annotated, and the final full-suite run doubling as the milestone close-out proof.
**Verified:** 2026-12-05T14:10:00Z
**Status:** human_needed — all 14 must-haves VERIFIED; one owner-adjudication item (the honestly retained D-89 main-tip red) keeps this from a clean `passed`
**Re-verification:** No — initial verification

## Verdict (flagged clearly, per orchestrator framing)

**Under the candidate-green framing (exact-SHA `f326fde1`, tag run 5/5 jobs), the phase goal is ACHIEVED.** Every programmatic dimension passes, most independently re-executed by this verifier:

- Both flakes root-caused with kept trace evidence and **test-only** fixes (`server.js` byte-identical pre-phase→HEAD — verified `git diff` empty, D-02 held); assertions intact, no retry-masking, no weakening.
- The stabilization is proven **behaviorally**, not just by presence: the verifier re-ran both stabilized named tests (1/1 green each), the fail-first wrong-child regression T-147-01 (1/1 green — proves the fix mechanism, not just the outcome), and a full independent `npm test` re-run at HEAD reproducing the recorded footer exactly: **3371 tests / 3339 pass / 0 fail / 32 skipped / 0 cancelled / 0 todo, exit 0**.
- Lint + prettier independently re-run green by the verifier at current HEAD; discharge annotations verified by the plan's own deterministic awk adjacency gate (exit 0), originals byte-intact (D-05 annotate-not-rewrite).
- Remote CI independently verified via `gh` (not SUMMARY-trusted): tag run 47521561058 at `f326fde1`/`v3.21.5`, attempt 1 — **all 5 jobs success** (build, e2e, wiki-fence, docker-build incl. the `/api/health` + French-catalogue-marker smoke step, docker-publish → GHCR).
- **Materially new since 147-04:** the two post-publication docs-only pushes (`8f31fb38`, `03212a80` — non-planning diff vs HEAD empty) produced fresh main-branch CI runs **47527346636 and 47527354701, both completed/success**. The current main tip is therefore fully green at bytes identical to the proven candidate, and the retained red at `680cb4c7` is doubly corroborated as a transient D-89 flake — with no rerun-masking at any point.

The single open thread is the owner adjudication the 147-04 SUMMARY itself reserved ("complete except the owner decision on the retained main-tip flake: defer, or requalify on next push"). The requalification limb has now factually occurred and is green; the owner's confirmation (or a decision to chase the D-89 family) is the only thing standing between this phase and `passed`.

## Goal Achievement

### Observable Truths

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| 1 | SC1: PATCH ladder root-caused with evidence (v3.12/v3.13 protocol) and stabilized via bounded waits / deterministic sequencing — no retry masking, no assertion weakening; green ×20 isolated | ✓ VERIFIED | Root cause (wrong-child readiness adoption in the freePort probe-release→bind window) traced in 147-PATCH-EVIDENCE.md §Red trace — labeled startup-order control reproduced the exact CI signature (`409 !== 201` accountExists, run 47284043410; `no such table: users`, run 47410020295); throttle exonerated (process-local Map). Fix: owned-readiness gate in `test/helpers/server.mjs:76–115` (child's own `Projects Studio listening` output required + config answer + live child; bounded 12s deadline; explicit failure naming). Assertions intact (`test/group-mappings-api.test.mjs:455–477`: 401 → 403 crossOriginRejected → signup 201 → 403 operatorOnly — verifier-read, unchanged). Fail-first regression T-147-01 (line 417) proves a foreign 200-responder cannot satisfy readiness — **verifier ran it: 1/1 green**. ×20 isolated: 147-GATES-EVIDENCE.md Series 1, 20/20 rows, exit 0 each — **verifier independently re-ran the named test: 1/1 green, exit 0** |
| 2 | SC2: Full-suite gate at `--test-concurrency=2`: ≥3368 tests / 0 fail / 32 skipped on an undisturbed run — none of the documented CI flakes fires | ✓ VERIFIED | Recorded close-out run (147-EVIDENCE.md §Undisturbed local suite): `f326fde1`, plain `npm test`, exit 0, footer 3371/3339 pass/0 fail/32 skipped/0 cancelled/0 todo, 529s; pre-run guards documented (clean tree, allowlist-only diff, no instrumentation residue). Skip inventory preserved (32, same families). T2 did not fire (D-10 note). **Verifier independently re-ran the full suite at HEAD (`03212a80`, non-planning bytes identical): footer reproduced exactly — 3371/3339/0/32/0/0, exit 0, 529.9s** |
| 3 | SC3: `npm run lint` exits 0 and `npx prettier --check .` clean with evidence captured; stale "accepted eslint errors" records in PROJECT.md/MILESTONES.md annotated as discharged (annotate-not-rewrite) | ✓ VERIFIED | 147-GATES-EVIDENCE.md §Current lint and format: ESLint v10.15.0, Prettier 3.10.1, both exit 0 at tested SHA `8d077858` (versions from local binaries, D-04 current-state only). Discharge notes present as the next nonblank line after each original record (PROJECT.md line 24, MILESTONES.md line 47); originals byte-intact. **Verifier re-ran the plan's deterministic awk adjacency gate: exit 0. Verifier re-ran `npm run lint` (exit 0) and `npx prettier --check .` ("All matched files use Prettier code style!", exit 0) at current HEAD `03212a80`** |
| 4 | SC4: CI is green end-to-end, including docker smoke | ✓ VERIFIED (candidate-green framing; historical red flagged — see W1 + Human Verification) | **Verifier-confirmed via `gh`, not SUMMARY-trusted:** tag run 47521561058 — headSha `f326fde1…`, headBranch `v3.21.5`, attempt 1, conclusion success, all 5 jobs (build, e2e, wiki-fence, docker-build, docker-publish) success. Smoke step in ci.yml:82 matches the evidence claim; log marker `ok: served /assets/fr-CRmj4mnn.js contains the French catalogue marker` recorded; GHCR image published (AGENTS.md rule 5 satisfied). **Main tip at verification time (`03212a80`) — run 47527354701 completed/success**; prior docs-only push `8f31fb38` — run 47527346636 completed/success. The one red (47521563470 at docs-only `680cb4c7`, D-89 pollDb timeout in restore-instance — a pre-existing flake family outside this phase's scope) is retained un-rerun per the plan's no-rerun-masking rule; identical non-planning bytes (verifier-verified `git diff --exit-code f326fde1 680cb4c7 -- . ':!.planning'` exit 0) are green in three other runs |
| 5 | 147-01 T1: A correlated red trace identifies which child handled readiness and signup and where the failure originated | ✓ VERIFIED | 147-PATCH-EVIDENCE.md: controlled-red timeline (elapsed=4ms ready with `listened=false`, readiness answered by the sibling's child), causal chain section, throttle correlation (both signups one process, Map dies with child), sanitization section, trace-removal proof (`git diff --exit-code` clean before evidence commit). Verifier grep: zero `147TRACE`/`147DBG`/`147-TRACE` residue in any modified source |
| 6 | 147-01 T2: A fresh fixture still enforces signup 201 and the unauthenticated, cross-origin, and operator-only PATCH refusals | ✓ VERIFIED | Code read: all four assertions present unchanged (`test/group-mappings-api.test.mjs:455–477`). **Verifier ran the named test: 1/1 pass, exit 0 (572ms)** |
| 7 | 147-01 T3: The sibling throttle test still observes five operator refusals and the sixth request throttled; ladder ready for the ×20 proof | ✓ VERIFIED | Code read: 5×403 operatorOnly + 6th 429 tooManyAttempts intact (lines 479–495). ×20 landed in 147-03 per D-09 (Series 1, 20/20). Throttle test included in the verifier's full-suite re-run (0 fail) |
| 8 | 147-02 T1: An observed red overlap timeline distinguishes scheduler selection, manual export ownership, and history persistence | ✓ VERIFIED | 147-BACKUP-EVIDENCE.md: v3.13 recorder verified intact first (§Scope check); induced control labeled as such (§Red trace — labeled INDUCED); Task 2 addendum supersedes the disk-full hypothesis with the true mechanism — cross-connection SQLite WAL-visibility lag — reproduced **deterministically 5/5 naturally** via the hold barrier, with traced causal chain and reader/writer `wal_checkpoint` divergence (`log:0` vs `log:4`) |
| 9 | 147-02 T2: An explicitly fired scheduled task produces exactly one refusal history row while a real manual export holds the run claim | ✓ VERIFIED | Code read (`test/backup-scheduler.test.mjs:172–317`): hold/release loopback S3 sink; sweep fired only after the run is provably held at stage `uploading`; future-window `next_run_at` vs wall clock; `assert.equal(pass.fired, 1)`; exactly-one-row + `skipped_overlap|failed` (never silent, D-06) read through the server's own API surface (immune to the traced WAL lag); `releaseUpload` in finally. **Verifier ran the named test: 1/1 pass, exit 0 (3.8s)** |
| 10 | 147-02 T3: The manual run completes, the due cache advances, and the trace-free scenario is ready for the ×20 proof | ✓ VERIFIED | Code read: `waitRunFinished` → `stage === 'done'` asserted; `next_run_at > nowMs` asserted via `GET /api/backup/tasks` (server view); bounded waits, finally cleanup (sink connections closed). ×20 landed in 147-03 (Series 2, 20/20). ℹ️ Note: the comment at line 282–283 ("the late next_run_at read below stays withDb") is stale — the actual read at lines 304–312 goes through the server API, which is *stronger* than the comment claims (cosmetic only; see W3) |
| 11 | 147-03 T1: Forty recorded isolated outcomes pass on the merged, trace-free candidate; both files pass under joint concurrency two | ✓ VERIFIED | 147-GATES-EVIDENCE.md: Series 1 (PATCH ladder) 20 rows + Series 2 (backup overlap) 20 rows, every row `tests 1/pass 1/fail 0/skipped 0/cancelled 0/todo 0`, exit 0, fresh serial processes, no retries, correct selectors (not the archived v3.13 restore-lock one); joint run `--test-concurrency=2`: 43/43, exit 0, no new skips. Trace-free tree confirmed (verifier grep: 0 residue). ℹ️ See W2 re: the backup series' tested SHA (`cad92698`) vs the final format-only commit — final bytes independently proven by the verifier's named-test re-run + full-suite re-run |
| 12 | 147-03 T3: The release candidate has one consistent patch version across manifest, both lockfile version fields, changelog, and release-identity test | ✓ VERIFIED | Verifier-checked all four surfaces: `package.json` "3.21.5"; `package-lock.json` both fields "3.21.5" (verifier-verified the pre-phase→HEAD lock diff is exactly 2 version lines — zero dep/pin changes); `CHANGELOG.md` `## [3.21.5]` heading with the Phase 147 fix summary; `test/release-identity.test.mjs` expects '3.21.5'. **Verifier ran release-identity: 2/2 pass, exit 0.** Tag `v3.21.5` (annotated) → `f326fde1` confirmed locally; latest tag per AGENTS.md |
| 13 | 147-04 T2: The live ROADMAP and PROJECT baseline triples match the measured footer and improve or preserve the starting baseline | ✓ VERIFIED | ROADMAP.md:69 Constraints = "3371 tests / 0 fail / 32 skipped"; PROJECT.md:27 identical; both carry dated sync notes (ROADMAP:71, PROJECT:29) linking 147-EVIDENCE.md with the prior 3368/0/32 record retained (annotate-not-rewrite). REQUIREMENTS.md:5 milestone constraint synced + D-08 cross-reference note present; ROADMAP:72 carries the dated D-08 scope note (TMPDIR + T2 deferrals explicitly preserved). Improve-only: 3368→3371 (+3 tests), fail 0→0, skips 32→32 |
| 14 | 147-04 T1+T3+T4: One undisturbed final-code run (≥3368/≤32/0-fail, skip inventory preserved); exact-SHA CI incl. docker smoke + tag docker-publish; close-out evidence ties both root causes, the 40 passes and clean gates to the same final code | ✓ VERIFIED | T1: recorded footer 3371/0/32 exit 0 + verifier's independent identical re-run (see truth 2). T3: verifier-confirmed via gh (see truth 4). T4: 147-EVIDENCE.md index table links PATCH trace, BACKUP trace, GATES evidence (40 rows + lint/format) and the undisturbed run; SHA chain coherent — merged fixes `f85ed8f6` → version bump `cad92698` (identical test code) → format-only `8d077858` → measured/tagged `f326fde1` → docs-only `680cb4c7`/`8f31fb38`/`03212a80` (non-planning diff empty at every step, verifier-verified for f326fde1→680cb4c7 and 680cb4c7→HEAD) |

**Score:** 14/14 truths verified (0 present-but-behavior-unverified — every behavior-dependent truth has a passing behavioral test: the phase's ×20 series plus this verifier's independent named-test and full-suite re-runs)

### Required Artifacts

| Artifact | Expected | Status | Details |
|----------|----------|--------|---------|
| `test/helpers/server.mjs` | Owned-readiness gate in startServer | ✓ VERIFIED | Live: `/Projects Studio listening/` log-line ownership check + config answer + live-child guard (lines 76–105); bounded per-poll fetch; explicit failure naming (child exit / spawn error / timeout); bounded stop (SIGTERM→5s→SIGKILL); test-only `port` seam documented inert. Wired: imported by all server-booting suites (verifier grep: group-mappings, backup-scheduler, creation-gate, groups-sso) |
| `test/group-mappings-api.test.mjs` | Ladder + throttle intact; boot-ownership regression | ✓ VERIFIED | Ladder (455) and throttle (479) assertions unchanged; T-147-01 decoy regression (417) tracks the boot promise and terminates in both RED and GREEN states (no orphaned child). Both ran green under verifier execution |
| `test/backup-scheduler.test.mjs` | Deterministically sequenced manual-overlap case | ✓ VERIFIED | Hold/release S3 sink, task-before-run ordering, future-window clock, `fired === 1`, server-view row reads, finally release. Ran green under verifier execution. Restore-lock case (:459 family) untouched per D-08 |
| `147-PATCH-EVIDENCE.md` | Red timeline, causal finding, trace-removal + targeted green | ✓ VERIFIED | All sections present (Red trace / Controlled-red timeline / Causal chain / Throttle correlation / Sanitization / D-10 note / Trace removal proof / Green proof); `409`/`accountExists` keywords ×6 |
| `147-BACKUP-EVIDENCE.md` | Red timeline, v3.13 recorder check, targeted verification | ✓ VERIFIED | Recorder-intact scope check, induced control clearly labeled, Task 2 addendum with the true WAL-visibility mechanism (deterministic 5/5), trace cleanup + D-10 note; WAL keywords ×9 |
| `147-GATES-EVIDENCE.md` | 40 isolated outcomes, joint sanity, gate output, versions, tested SHA | ✓ VERIFIED | 20+20 rows with selector/index/exit/footer; joint 43/43 footer verbatim; lint/format table with ESLint v10.15.0 / Prettier 3.10.1 at tested SHA `8d077858`; D-10 note; trace links |
| `147-EVIDENCE.md` | Evidence index, undisturbed TAP footer, baseline comparison, final-SHA CI + Docker evidence | ✓ VERIFIED | Index table; verbatim footer (reproduced exactly by the verifier's independent re-run); pre-run guards incl. allowlist diff; baseline comparison 3368→3371 improve-only; publication decision context recorded BEFORE remote write; post-approval outcome with both CI runs, smoke marker, and the retained-red record |
| `.planning/PROJECT.md` | Dated lint-debt discharge annotation + synced baseline | ✓ VERIFIED | Line 24 discharge note (exact tested SHA + evidence link); line 27 triple 3371/0/32; line 29 dated sync note; original v3.18 debt line preserved above |
| `.planning/MILESTONES.md` | Appended discharge adjacent to the unchanged v3.18 record | ✓ VERIFIED | Line 47 discharge note immediately after the original "4 accepted eslint errors … untouched by design" paragraph; awk adjacency gate exit 0 (verifier-run) |
| `.planning/ROADMAP.md` | Measured suite baseline in milestone Constraints + D-08 scope note | ✓ VERIFIED | Line 69 triple synced; line 71 dated sync note; line 72 dated D-08 scope note (TMPDIR/T2 deferrals preserved); Phase 147 section shows 4/4 plans complete with accurate per-plan result notes |
| `package.json` / `package-lock.json` / `CHANGELOG.md` / `test/release-identity.test.mjs` | Coordinated version-only 3.21.5 bump | ✓ VERIFIED | All four surfaces consistent (verifier-checked); package.json diff = version line only; lock diff = 2 version lines only; release-identity 2/2 green |

### Key Link Verification

| From | To | Via | Status | Details |
|------|----|-----|--------|---------|
| test/group-mappings-api.test.mjs | test/helpers/server.mjs | startServer owns child, readiness, fixture identity | ✓ WIRED | Import verified (line 29); the owned-readiness gate is the only boot path; regression test exercises it directly |
| test/group-mappings-api.test.mjs | server.js | Guard order + throttle budget contracts | ✓ WIRED | Ladder/throttle assert the live 401→403(crossOrigin)→403(operatorOnly)→429 contract against the real server; server.js byte-identical (verifier `git diff cc6deb05..HEAD -- server.js` empty — D-02) |
| test/backup-scheduler.test.mjs | server.js | Test-token scheduler pass with injected now, explicit fired count, task history | ✓ WIRED | `schedulerPass(server, nowMs)` → `fired === 1` assertion; server.js untouched |
| .planning/PROJECT.md | 147-GATES-EVIDENCE.md | Discharge note with exact tested HEAD + evidence link | ✓ WIRED | Relative link resolves; SHA matches the gate evidence's tested SHA; awk gate exit 0 |
| test/release-identity.test.mjs | package-lock.json | Pins both lockfile version fields to the manifest | ✓ WIRED | Test ran green (2/2) — enforces manifest/root-lock/packages[""]/CHANGELOG agreement |
| 147-EVIDENCE.md | .github/workflows/ci.yml | Exact candidate SHA + run/job links incl. docker smoke + tagged docker-publish | ✓ WIRED | Smoke step name in ci.yml:82 matches the evidence verbatim; marker log line ci.yml:117 matches the recorded output; run URLs resolve via gh with matching headSha |
| .planning/ROADMAP.md | 147-EVIDENCE.md | Observed triple from the qualifying npm test footer | ✓ WIRED | ROADMAP:71 note links the evidence file; triple matches the recorded footer and the verifier's re-run |

### Data-Flow Trace (Level 4)

No UI/rendered-data surfaces in this phase (test-harness + evidence-artifact phase). The analogous chain — evidence claims → real executed commands → durable records — was traced: every recorded outcome (40 isolated rows, joint footer, gate exits, close-out footer, CI conclusions) is anchored to a named SHA, an exact command, and an artifact; the verifier independently re-executed the full chain end (both named tests, the regression, release-identity, both gates, the full suite, and the gh run queries) and every result reproduced. **Status: ✓ FLOWING** (no static/hollow evidence found).

### Behavioral Spot-Checks (verifier-executed, 2026-12-05, HEAD `03212a80`)

| Behavior | Command | Result | Status |
|----------|---------|--------|--------|
| Stabilized PATCH ladder | `node --test --test-name-pattern='^PATCH ladder:' test/group-mappings-api.test.mjs` | tests 1 / pass 1 / fail 0 / skipped 0, exit 0 (572ms) | ✓ PASS |
| Stabilized backup manual-overlap | `node --test --test-name-pattern='^a sweep fire during an active run records skipped_overlap' test/backup-scheduler.test.mjs` | tests 1 / pass 1 / fail 0 / skipped 0, exit 0 (3.8s) | ✓ PASS |
| Wrong-child readiness regression (fix mechanism, fail-first proven in 8db6d45d) | `node --test --test-name-pattern='^startServer boot ownership:' test/group-mappings-api.test.mjs` | tests 1 / pass 1 / fail 0, exit 0 | ✓ PASS |
| Release identity (4-surface version contract) | `node --test test/release-identity.test.mjs` | tests 2 / pass 2 / fail 0, exit 0 | ✓ PASS |
| Lint gate | `npm run lint` | exit 0, no findings | ✓ PASS |
| Format gate | `npx prettier --check .` | exit 0, "All matched files use Prettier code style!" | ✓ PASS |
| Full suite (close-out reproduction) | `npm test` | **3371 / 3339 pass / 0 fail / 32 skipped / 0 cancelled / 0 todo, exit 0** (529.9s) — byte-matches the recorded footer | ✓ PASS |
| Tag CI (independent) | `gh run view 47521561058` | `f326fde1` / `v3.21.5` / attempt 1 / success; jobs: build ✓ e2e ✓ wiki-fence ✓ docker-build ✓ docker-publish ✓ | ✓ PASS |
| Main-tip CI (current) | `gh run view 47527354701` + `47527346636` | both **completed/success** at code bytes identical to the candidate | ✓ PASS |
| Retained red (independent) | `gh run view 47521563470` | `680cb4c7` / main / attempt 1 / failure (build only; e2e ✓ wiki-fence ✓ docker-build ✓, docker-publish skipped) — matches the retained record exactly | ✓ CONFIRMED-RETAINED |
| server.js byte-identity (D-02) | `git diff cc6deb05..HEAD -- server.js` | empty, exit 0 | ✓ PASS |
| Candidate↔main-tip byte-identity | `git diff --exit-code f326fde1 680cb4c7 -- . ':!.planning'` and `680cb4c7..HEAD` | both empty, exit 0 | ✓ PASS |
| Non-planning allowlist | `git diff --name-only cc6deb05..HEAD -- ':!.planning'` | exactly the 7 approved files; zero dep/DDL/pin changes (package.json = version line only; lock = 2 version lines only) | ✓ PASS |
| Discharge adjacency gate | plan's awk gate on PROJECT.md + MILESTONES.md at SHA `8d077858` | exit 0 | ✓ PASS |
| Tag policy (AGENTS.md) | `git tag --list 'v*' --sort=-v:refname` | `v3.21.5` latest, annotated, → `f326fde1`, never moved | ✓ PASS |

### Probe Execution

Step 7c: N/A — no `scripts/*/tests/probe-*.sh` convention exists in this repository (`find` returned empty) and no probes are declared in PLAN/SUMMARY frontmatter. This phase's runnable-proof surface is the node:test suite, covered by the behavioral spot-checks above.

### Requirements Coverage

| Requirement | Source Plan(s) | Description | Status | Evidence |
|-------------|----------------|-------------|--------|----------|
| CI-01 | 147-01, 147-02, 147-03, 147-04 | PATCH ladder root-caused + stabilized via the v3.12/v3.13 protocol (bounded waits, deterministic sequencing, ×20 isolated proof) without masking the race | ✓ SATISFIED | Truths 1, 5–11: trace evidence kept, test-only owned-readiness fix with fail-first regression, 20/20 ×2 (40/40) recorded + verifier re-runs; D-08 extension (backup overlap) likewise root-caused (WAL-visibility lag) and deterministic; REQUIREMENTS.md `[x]` + Done note line 53 accurate |
| HYG-01 | 147-03, 147-04 | Lint/format gates verified green on current main, evidence captured, stale "accepted eslint errors" records annotated as discharged | ✓ SATISFIED | Truths 3, 12–14: gates exit 0 recorded at `8d077858` with versions + independently re-run green by the verifier at current HEAD; annotate-not-rewrite discharge notes pass the plan's awk gate; REQUIREMENTS.md `[x]` + Done note line 54 accurate |

**Orphan check:** REQUIREMENTS.md maps only CI-01 and HYG-01 to Phase 147 (traceability lines 53–54); both are claimed by plans and verified. No orphaned requirements. The REQUIREMENTS.md Future-Requirements section correctly retains the original backup-scheduler deferral bullet with the dated D-08 note beneath it (TMPDIR=/dev/shm + T2 deferrals untouched), per 147-04 Task 1.

### Decision Compliance (D-01 … D-10)

| Decision | Honored? | Verifier evidence |
|----------|----------|-------------------|
| D-01 throwaway trace, kept evidence | ✓ | Both evidence artifacts carry red traces + removal proofs; zero `147TRACE`/`147DBG` residue (verifier grep over all modified sources) |
| D-02 test-only preferred; server fix only if throttle defect proven | ✓ | `server.js` byte-identical pre-phase→HEAD (verifier git diff empty); db-adapter.mjs + export/backup.js also untouched (allowlist diff); throttle exonerated with trace evidence |
| D-03/D-04 gates already green → current-state evidence only | ✓ | GATES-EVIDENCE records versions + tested SHA + verbatim exits; no rule-history archaeology; no code edited to discharge |
| D-05 annotate-not-rewrite | ✓ | Originals intact; dated notes adjacent; awk adjacency gate exit 0 (verifier-run) |
| D-06 local undisturbed run + CI as independent proof | ✓ | Recorded footer reproduced exactly by the verifier's independent re-run; CI verified via gh at exact SHA |
| D-07 improve-only baseline sync | ✓ | 3368/0/32 → 3371/0/32 in ROADMAP + PROJECT + REQUIREMENTS with dated notes; prior record retained |
| D-08 backup-scheduler fixed in-phase | ✓ | Deterministic hold/release fix; ROADMAP/REQUIREMENTS D-08 scope notes present; restore-lock case untouched |
| D-09 ×20 for BOTH tests | ✓ | 40 recorded outcomes (20+20), all green, fresh serial processes, correct selectors |
| D-10 T2 stays deferred, recorded if fired | ✓ | T2 never fired in any recorded run (41 + close-out) or the verifier's re-runs; deferral text preserved in ROADMAP/REQUIREMENTS |
| Milestone constraints (zero deps/DDL/pins) | ✓ | package.json diff = 1 version line; lock diff = 2 version lines; no other non-planning file outside the allowlist |

### Anti-Patterns Found

| File | Line | Pattern | Severity | Impact |
|------|------|---------|----------|--------|
| — | — | No TBD/FIXME/XXX/TODO/HACK/PLACEHOLDER, no stubs, no empty implementations, no trace residue in any modified file | — | Clean |
| test/backup-scheduler.test.mjs | 282–283 | Stale comment: "the late next_run_at read below stays withDb" — the actual read (lines 304–312) goes through the server's `GET /api/backup/tasks` surface | ℹ️ Info | Cosmetic; the code is *stronger* than the comment claims (no cross-connection read in the assert path). Optional cleanup on next touch |

### Warnings

| # | Warning | Severity | Assessment |
|---|---------|----------|------------|
| W1 | Retained red main-tip CI run 47521563470 at docs-only `680cb4c7` — D-89 `pollDb timeout` flake (`test/restore-instance.test.mjs:540/:456`), 1 fail of 3371. Not rerun-masked, per plan | ⚠️ Warning → owner adjudication | The flake belongs to the pre-existing D-89 restore-instance family — **not** one of the two flakes Phase 147 was chartered to fix, and not one that fired in any recorded phase run (41 runs + undisturbed close-out) or the verifier's full-suite re-run. Identical non-planning bytes are green in the tag run (47521561058, 5/5) and in both subsequent main runs (47527346636, 47527354701 — the latter is the current main tip). The phase's honest candidate-green claim holds; the "requalify on next push" limb of the owner decision has factually occurred and is green. Confirmation remains an owner judgment — see Human Verification |
| W2 | ×20 Series 2 (backup overlap) was measured at `cad92698`; one format-only commit (`8d077858`, prettier drift fix, 13+/9− verified format-only by stat) touched `test/backup-scheduler.test.mjs` afterward | ℹ️ Info | Semantics were re-verified in-phase after the format fix (targeted 1/1, file 13/13), and the final bytes are covered by the undisturbed 3371/0/32 close-out run **and** the verifier's independent named-test + full-suite re-runs at HEAD. No integrity gap; noted for audit completeness |
| W3 | Stale in-test comment (see Anti-Patterns) | ℹ️ Info | Cosmetic only |

### Human Verification Required

### 1. Owner adjudication of the retained D-89 main-tip red (the phase's single open decision)

**Test:** Review red run [47521563470](https://github.com/jmaillot/Projects-Studio/actions/runs/47521563470) (docs-only `680cb4c7`, `pollDb timeout` in `test/restore-instance.test.mjs:540`) against: tag run [47521561058](https://github.com/jmaillot/Projects-Studio/actions/runs/47521561058) (`f326fde1`, 5/5 green incl. docker-publish + French catalogue smoke) and main runs 47527346636 (`8f31fb38`) / 47527354701 (`03212a80`, current tip) — both completed/success at non-planning bytes verified identical to the candidate.
**Expected:** Accept the red as a transient fire of the pre-existing D-89 restore-instance pollDb flake family (outside Phase 147's chartered scope), closing the milestone on the proven-green candidate baseline; optionally queue D-89 family stabilization as a next-milestone candidate. No rerun-masking occurred at any point — the greens are fresh runs on fresh commits.
**Why human:** The plan and 147-04 SUMMARY explicitly reserved this call for the owner ("retained … open for owner adjudication"; "complete except the owner decision on the retained main-tip flake: defer, or requalify on next push"). Accepting a historical red as flake-classified is a risk-acceptance judgment, not a programmatic check. New verifier-collected evidence (two identical-byte green main runs, including the current tip) substantially resolves the factual question; only the formal acceptance remains.

### Gaps Summary

No gaps. Every must-have truth is verified with codebase and independently re-executed behavioral evidence; both requirements are satisfied; all locked decisions D-01…D-10 were honored; milestone constraints (zero new deps, zero DDL, zero pin moves, improve-only baseline) hold byte-for-byte. The phase goal — a trustworthy fully-green baseline — is met under the candidate-green framing and is now additionally corroborated by a green main-tip run at identical code bytes. The only open item is the owner's formal adjudication of the honestly retained D-89 red (Human Verification §1); per the status decision tree, its existence makes the overall status `human_needed` rather than `passed`.

### Owner adjudication — RESOLVED (2026-12-05)

The owner adjudicated the retained D-89 red as **"chase next milestone"**: the red is accepted as a pre-existing flake of the D-89 restore-instance pollDb family (outside Phase 147's chartered scope), the close-out stands on the proven-green candidate baseline, and the D-89 family stabilization is queued for a future milestone (recorded in this phase's deferred-items.md). With this decision, the single `human_needed` item is closed and the phase verdict is **PASSED**.

---

_Verified: 2026-12-05T14:10:00Z_
_Verifier: the agent (gsd-verifier)_
