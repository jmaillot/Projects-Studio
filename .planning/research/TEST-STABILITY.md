# Research: v3.12 Test Stability & Polish

**Milestone:** v3.12 "Test Stability & Polish"
**Researched:** 2026-11-29 (census from .planning artifacts v3.8–v3.11 + line-verified test/source reads at HEAD)
**Overall confidence:** HIGH (every sighting quoted from a named VERIFICATION/SUMMARY file; mechanisms read from source)

## Executive Summary

The full-suite transient census across v3.8–v3.11 yields **six distinct families**, of which two are genuinely fixable with test-only, assertion-preserving changes backed by in-repo precedent:

1. **backup-scheduler.test.mjs:160** (D-06 skipped_overlap) — 3 sightings (104-01 run 1, 111 run B, 117-VERIFICATION). The test uses a **fixed-iteration poll loop** (200 × sleep(25ms)) to wait for the manual run to reach an active stage — not a time bound. Under full-suite load each HTTP roundtrip inflates and the loop can exhaust before the stage is observed; a sibling deadline-based helper (`waitRunFinished`, same file, Date.now() deadline) already exists as the house pattern. A deadline-loop conversion preserves every assertion. **Fix attempt justified.**
2. **push-server.test.mjs:372/:380** (PUSH-04 log-capture race) — 2 sightings (115-VERIFICATION run 1, 116-VERIFICATION). `server.output()` is a string appended from stdout `data` events; the warn log asserted at :380 is emitted asynchronously after delivery failure, and the assertion reads the buffer synchronously. A bounded poll-until-match is trivial and weakens nothing. **Fix justified** (2 of the last 3 verification runs sighted it — the most recurrent unfixed family).

The remaining families (restore-overwrite 89-05 EPIPE-class; backup-routes ~:508 / locale-registry-fixture / governance :242 CPU-contention) have no seam that fixes them without either masking real failures or paying serialization's +60% on every run — **document-and-keep stands, with R-20's evidence intact**.

Polish census: the 2 v3.11-audit typos (117 plan `pt.json`, 117 SUMMARY spurious `requires: [PH-116]`) plus **one new line-verified find: STATE.md header drift** (title/current-milestone still say v3.9 while frontmatter says v3.11 complete).

## 1. D-06 Transient Census — Complete Family Table (v3.8–v3.11)

| # | Family (test / anchor) | Sightings (artifact, run type) | Isolated-green proof | Recurrence | Class |
|---|------------------------|-------------------------------|----------------------|------------|-------|
| F1 | **backup-scheduler.test.mjs:160** "a sweep fire during an active run records skipped_overlap" (D-06) | 104-01-SUMMARY run 1 · 111-01-SUMMARY run B · **117-VERIFICATION SC-3** (fail 1, full suite) | 117: single-file re-run **13 pass / 0 fail** | 3 full-suite sightings over ~8 verification windows; never back-to-back | Timing (fixed-iteration poll) |
| F2 | **push-server.test.mjs:372/:380** "429 and network errors keep the row and only log a warning" (PUSH-04, log-capture) | 115-VERIFICATION Notes run 1 (`expected /push send n-f5/`) · 116-VERIFICATION transient table | 116: `node --test test/push-server.test.mjs` → **18/18 pass** | 2 of the last 3 verification runs — **most recurrent unfixed family** | Log-capture race (async stdout vs sync assert) |
| F3 | **restore-overwrite.test.mjs 89-05** "the lock released" (EPIPE-class) | 101-01-SUMMARY (flaked once) · 104-01-SUMMARY run 1 · 109-01-SUMMARY · 109-VERIFICATION (rotating 3rd) | 109-01: **3/3 isolated** + sibling backup-routes green | ~4 sightings, rotating | Stream/environmental under load |
| F4 | **backup-routes.test.mjs ~:508** restore re-upload (R-16 family record holder) | 110-01-SUMMARY + 110-VERIFICATION reproduction | 110: **16/16 ×2 isolated** | Rare (1 recorded reproduction) | CPU contention |
| F5 | **locale-registry-fixture.test.mjs** i18n scan gate | 110-VERIFICATION:34 | 110: **5/5 isolated** | 1 sighting | CPU contention (process/fixture) |
| F6 | **governance.test.mjs:242** operator-workspaces-members | 111-VERIFICATION Note 1 (initially misattributed to webhook-routes; corrected by R-21/v3.10) | 111: passes alone, fails only under concurrency-2 | 1 sighting | CPU contention |
| F7 | webhook-routes 404 transient | 109-VERIFICATION | — | Retired: v3.10 proved the cited assertion was the D-06 **time-bomb**, fixed (fixed-now injection). No contention member. | Resolved |
| F8 | npm-test pipeline itself: `fetch failed / EPIPE` in test-output streaming | 117-01-SUMMARY | isolated re-run to file: **2836/0** | 1 sighting | Environmental (shell pipeline), not a test |

Historical context (pre-v3.8, per HOUSEKEEPING-DEBTS.md): the D-06 webhook-routes time-bomb (deterministic, fixed v3.10) and the french-typography breaches (fixed v3.10) were the 2 documented baseline failures; both retired. Baseline since v3.10: **2836 tests / 0 documented failures**, verification gates tolerate **[0, ≤1 transient]** with isolated-green proof.

## 2. backup-scheduler :160 — Mechanism Analysis

### What the test asserts (test/backup-scheduler.test.mjs:160-203)

1. Start server with 48 MB incompressible `blob.bin` (holds the manual export open "long enough to observe the overlap deterministically — no sleeps-as-logic", :164-166).
2. Start a manual instance backup; **poll `/api/backup/runs/current` until stage ∈ {collecting, archiving, verifying}** — a loop bounded at **200 iterations** with `sleep(25)` only on idle-stage polls (:172-178), breaking early on `done`/`failed`.
3. `assert.ok(active, 'manual run reached an active stage before the sweep fired')` (:179).
4. Force a task due, fire the sweep via the injectable-clock internal route, assert exactly **one** `skipped_overlap` row (:188-191) — the D-06 semantics under test.
5. `waitRunFinished` (30 s Date.now() deadline) + `next_run_at` recomputation asserts.

### Why it fails under full-suite load — three candidate mechanisms

- **M-A (primary): fixed-iteration bound, not a time bound.** Each poll iteration costs one HTTP roundtrip; under `--test-concurrency=2` full-suite load, roundtrips inflate to seconds. 200 iterations was calibrated for an idle machine; the *wall clock* available to observe the active window is unbounded in iterations but the run's active window is finite (48 MB gzip + sha256). If polls are slow, the loop can exhaust (or the run can pass through `collecting` between two slow polls… no — slow polls *widen* the chance of landing inside; exhaustion is the risk) before asserting `active`.
- **M-B: EPIPE-class export failure.** If the manual export fails under load (same stream-teardown family as F3), stage becomes `failed`, the loop breaks early, and :179 fails. Honest assertion, bogus trigger — this is F3 wearing F1's clothes.
- **M-C: waitRunFinished 30 s deadline** expiring under extreme load → "run never finished" error. Less likely (30 s is generous) but same fixed-time shape.

**Deterministic seam: YES.** The exact fix pattern already lives in the same file: `waitRunFinished` (:65-75) uses a `Date.now()` deadline + 100 ms poll. Converting the :172-178 loop to the same deadline idiom (e.g. 60 s, early-exit only on `failed`) changes *how long the test is willing to observe* — not *what it tests*. Assertions :179/:188-191/:199 are untouched: the sweep must still fire during a genuinely active run, the refusal must still be recorded, the single-run invariant must still hold.

**Masking risk: LOW.** If the run genuinely failed (M-B), the deadline loop exits on `failed` and :179 still fails honestly. The only failure the change absorbs is "the test gave up observing too early" — which is precisely the flake, never a regression. One honesty requirement: **the next sighting's exact assertion message is unrecorded** (117-VERIFICATION names the test but not which assert tripped). The fix should log the observed stage on timeout so a post-fix recurrence is diagnosable — if sightings continue and the message shows M-B (stage `failed`), park F1 with that evidence: it is F3, not a timing seam.

### Fix options ranked (per the milestone's option classes)

| Option | Verdict | Rationale |
|--------|---------|-----------|
| (b) Polling/awaitable condition — deadline loop replacing the 200×25 ms bound, with stage-in-error diagnostics | **DO** | Test-only, ~10 lines, house precedent in the same file (`waitRunFinished`) and repo-wide (webhook-events/webhook-routes fixed-now injections are the seam-injection precedents; 63-02's "no sleeps, no networkidle, auto-retrying waits" is the e2e equivalent). Zero assertion change. Zero masking. |
| (a) Deterministic seam injection | No | The clock is already injectable (`schedulerPass(now)`); the instability is observation timing, not clock. Nothing to inject. |
| (c) Fresh fixture / order independence | No | The test is already startServer-per-case and fixture-clean; contention comes from the *runner*, not shared state. |
| (d) Document-and-keep | Fallback | Only if a post-fix sighting proves M-B (stage `failed`) — then F1 merges into F3's record and the park stands with evidence. |

## 3. Fix Options per Remaining Family

### F2 push-server :380 log-capture race — **DO (trivial)**

**Mechanism:** `startServer` accumulates `child.stdout/stderr` into a string via `data` events (test/helpers/server.mjs:54, :69-70); `output()` returns the buffer as-is (:93). The `push send n-f5` warning is logged by the server *after* the delivery attempt fails asynchronously; :380 asserts `sink.output()` **synchronously** right after the DB-row sweep check. Under load the log chunk lands after the assert reads the buffer. Both sightings quote exactly this shape (`expected: /push send n-f5/`).

**Fix:** bounded poll — read `sink.output()` until `/push send n-f5/` matches or a ~5 s deadline expires, then assert once. Same idiom as `waitRunFinished`; the assertion still requires the log line to actually exist, so nothing is weakened. Effort: ~8 lines in one test.

**Masking risk:** none — a missing log line still fails after the deadline.

### F3 restore-overwrite 89-05 EPIPE-class — **KEEP DOCUMENTED**

**Mechanism:** EPIPE/stream-teardown during restore output streaming under load — environmental, no observation seam to widen (the failure is inside the server's stream lifecycle, not the test's polling). Any "fix" (retry, tolerate-EPIPE, longer waits) either masks a real stream regression or adds flake-tolerance logic the R-16 ruling explicitly forbids adding. Effort high, risk of masking high. 4 sightings, all isolated-green on demand. **Document-and-keep stands.**

### F4/F5/F6 backup-routes ~:508 · locale-registry-fixture · governance :242 — **KEEP PARKED (R-20 evidence intact)**

Root cause is CPU contention between concurrently scheduled test files; the only root fix is runner serialization — measured at 4m36 concurrency-2 vs ~7–8 min serial (+60% every run) to suppress a class that fires in a minority of runs and is always isolated-green (HOUSEKEEPING-DEBTS §Q3). `--test-isolation=none` is actively harmful (locale-registry-fixture depends on process isolation). Park a fourth time; the R-16 header comments (backup-routes:31+, locale-registry-fixture:1+, governance :242-region) already name the full family. **No action.**

### F7/F8 — resolved / environmental. No action.

## 4. Polish Census (line-verified)

| # | Residue | Location (line-verified) | Status | Action |
|---|---------|--------------------------|--------|--------|
| P1 | Plan names nonexistent `src/locales/pt.json` in frontmatter covered_files (:13) and `<files>` tag (:68); repo locales are en/fr/es/de/nl | `.planning/phases/117-members-pending-invites-conversion/117-01-PLAN.md:13,:68` | v3.11 audit observation ("No action"); deviation correctly documented in 117 SUMMARY:24/:79 + VERIFICATION:42 | Bracketed one-line annotation beside each occurrence (annotate-not-rewrite) — or leave; the deviation record already makes history honest. **Recommend: annotate, cheap.** |
| P2 | SUMMARY frontmatter `requires: [PH-116 design-language sweep]` — spurious; 116/117 were declared independent and executed in parallel (members.js untouched by 116) | `.planning/phases/117-members-pending-invites-conversion/117-01-SUMMARY.md:6` | v3.11 audit observation ("No action") | Bracketed annotation beside the line. **Recommend: annotate.** |
| P3 | **STATE.md header drift (new find, not in the v3.11 audit):** H2 title still "Projects Studio — **v3.9**" (:17), "Current milestone: v3.9 Backup & Settings UI Refresh (Phases 111–113)" (:22), Roadmap ref "Phases 101–105, 15/15 requirements" (:23) — while the same file's frontmatter (`milestone: v3.11`, status milestone_complete) and Current Position (:30 "Milestone v3.11 complete — audit passed") are current. v3.10/v3.11 shipped without updating the v3.9-era prose header. | `.planning/STATE.md:17,:22,:23` | Live-doc drift (not a historical record — STATE.md is the live state file; v3.9's HK-04 fixed exactly this class of drift) | **Fix in place** (live doc, rewording permitted — 110 precedent): bump title/milestone lines to v3.11-complete posture. |
| P4 | PROJECT.md:7 carries *two overlapping* v3.10 annotations on one sentence (a backticked `[status v3.10: both since fixed — …]` plus a second `[v3.10: both fixed — … R-21]`) — reads garbled, says the same thing twice | `.planning/PROJECT.md:7` | Cosmetic; both annotations historically accurate | Optional one-line consolidation when the doc is next touched; not worth a dedicated commit. **Note only.** |

No other residues found: TODO/FIXME scan clean (v3.10 research), seeds all marked implemented, ROADMAP/PROJECT baseline sentences correctly carry v3.10 bracketed annotations (PROJECT.md:14/:38 verified current).

## 5. Recommendation

**Do (test-only, both with in-repo precedent, neither weakens an assertion):**
1. **F1 fix attempt** — backup-scheduler :160: convert the 200-iteration poll to a deadline-based wait (60 s, early-exit on `failed`, include observed stage in the timeout error). Keep the done-clause shape: any post-fix sighting must record the exact assertion message; if it shows stage `failed` (M-B), **park F1 into F3's record with that evidence** — the supersedes-R-20 instruction is honored either way, because the park would then be evidence-based, not fatigue-based.
2. **F2 fix** — push-server :380: bounded poll of `sink.output()` (~5 s) before the single assert.

**Keep documented (no churn):** F3 (EPIPE-class), F4/F5/F6 (CPU-contention family, R-16 headers already complete), R-20 serialization park (recording the 4m36/+60% evidence stands).

**Polish:** annotate P1/P2 (bracketed, annotate-not-rewrite), fix P3 in place (STATE.md live doc), note P4.

**Gate:** milestone done-clause remains full suite 2836 / 0 documented failures with the [0, ≤1 transient + isolated-green proof] tolerance — unchanged by any of the above, since none of the fixes touch assertions or server code (zero `server/`+`src/api/` diff expected; both fixes are `test/`-only, same class as the v3.10 D-06 time-bomb fix).

## Sources (all line-verified 2026-11-29)

- test/backup-scheduler.test.mjs:65-75, :160-203 (poll loop, waitRunFinished, D-06 test)
- test/push-server.test.mjs:372-381 (PUSH-04 log assert); test/helpers/server.mjs:54, :69-70, :93 (output buffer)
- test/backup-routes.test.mjs:31+ (R-16 header), test/locale-registry-fixture.test.mjs:1+ (sibling header), test/governance.test.mjs:242-region
- Sightings: 117-VERIFICATION.md:31,:57 · 116-VERIFICATION.md:51-54 · 115-VERIFICATION.md:82 · 114-VERIFICATION.md (0 flakes that day) · 111-VERIFICATION.md:86-90 · 110-VERIFICATION.md:31-39 · 109-VERIFICATION.md:49,:59 · 109-01-SUMMARY.md:56 · 104-01-SUMMARY.md:65 · 101-01-SUMMARY.md:68 · 117-01-SUMMARY.md:71
- .planning/research/HOUSEKEEPING-DEBTS.md (§Q2 reframe, §Q3 serialization evidence)
- .planning/v3.11-MILESTONE-AUDIT.md:36-37 (P1/P2 observations); .planning/STATE.md:3,:17,:22,:23,:30 (P3); .planning/PROJECT.md:7,:14 (P4)
