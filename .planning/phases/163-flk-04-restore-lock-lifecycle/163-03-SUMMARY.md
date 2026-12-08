---
phase: 163-flk-04-restore-lock-lifecycle
plan: 03
subsystem: restore-lock-seam
tags: [flk-04, restore-lock, exit-gate, cas, d-04, d-06, sc4, tdd]
requires:
  - "163-01 sealed diagnosis Amendment 4 (gate OPEN-under-structural-bars, depth-5 seal) — the four binding bars governed every edit"
  - "163-02 token-identity lock seam — the route-supplied releaseLock closures this plan consumes return releaseRestoreLock's boolean (changes===1), token-keyed per attempt"
provides:
  - "Loud release funnel in export/restore.js (D-06): CAS loss (changes=0) and closure throws are logged via the logRestoreWarn idiom with runId + honest loss fact; the silent 'catch { /* best-effort */ }' at :1917-1923 is gone"
  - "One exit gate owning release for success/failure/throw exactly once (D-04): failWith releases BEFORE the terminal fail row; the workspace success path releases BEFORE the terminal finish commit; the project branch releases via a releaseGate handed into overwriteProjectFragment before its :1879 finish commit"
  - "Closed terminal-row-with-held window: no reader can observe a terminal run row (done OR failed) while the token is still claimed — the :882 'late' shape's structural elimination"
  - "Once-per-attempt release gate ('released' flag): the project-branch refusal path's pre-existing silent double-release (failWith + the :2132 backstop's second changes=0 CAS) is structurally impossible"
  - "8 new structural test cells (test/restore-overwrite.test.mjs): 4 D-06 loud-loss cells + 4 D-04 ordering/double-exit cells with REAL CAS releaseLock closures (changes=0 is a genuine loss, never a stub)"
affects:
  - "163-04 (gate re-check — re-verifies :882 assert strength, loud-loss presence, exit-gate coverage)"
tech-stack:
  added: []
  patterns: ["exit-gate release ordering: release committed BEFORE the terminal run-row commit on every path (release < finish in one awaited sequence log — proven structurally, not by timing)", "once-per-attempt release funnel with loud CAS-loss logging (the 2482 logRestoreWarn idiom)", "TDD RED-first per task: failing behavioral cells committed before the correction, red confirmed against current bytes"]
key-files:
  created: []
  modified:
    - export/restore.js
    - test/restore-overwrite.test.mjs
    - .planning/phases/163-flk-04-restore-lock-lifecycle/deferred-items.md (new, diagnosis-side only)
decisions:
  - "Ordering shape: release moves BEFORE the terminal commit (fail row / finish row) rather than a try/finally wrapper — a finally would re- release AFTER the terminal row and leave the :882 window open; release-before-terminal is the only shape that closes it (D-04 'the lock never outlives the attempt')"
  - "Project branch: the gate rides INTO overwriteProjectFragment as releaseGate (its finish emit at :1879 is one of the sealed correction coordinates) + a once-guarded backstop at :2132 — no signature widening beyond the sealed surface"
  - "No body-wide try/finally re-indent of the ~500-line unit: bar (iv) forbids it; every real exit already funnels through failWith (resolveRestoreSource is resolve-by-design); crash-class escapes remain the D-04-documented boot-sweep backstop (deferred-items #3)"
  - "Strict boolean interpretation: only freed === false is a CAS-loss signal (releaseRestoreLock returns changes===1; all three route closures return the boolean) — no false-positive warns on undefined"
  - "runRestore (:2576) and restoreInstanceUnit funnels left untouched: same ignored-boolean shape exists there but neither is a sealed 163 root surface — bar (iv); logged to deferred-items #1"
metrics:
  duration: "~10 min (2026-12-08T08:54Z → 09:03Z)"
  completed: "2026-12-08"
status: complete
actuals:
  tokens: 4938
  tasks: 2
  commits: 4
commits: 4
plan_head_before: 41a11ee7c8e4661d72067efa70b1667dae370a8d
plan_head_after: 89e919e4f1f1055843c907fc28c272b315cdb28b
estimate:
  tokens: 80000
  tasks: 2
---

# Phase 163 Plan 03: Exit-Gate Release Ordering + Loud Release Summary

**One-liner:** the overwrite unit's release is now one once-per-attempt exit gate that fires BEFORE the terminal run-row commit on success, failure and throw (D-04) — the done-with-held window the :882 flake is made of is structurally closed — and release CAS loss is loud (D-06): changes=0 and closure throws log the runId and the loss fact via logRestoreWarn, with the silent best-effort swallow gone.

## What shipped

- **Loud release funnel (D-06, Task 1)** — `export/restore.js:1916-1944`: the `catch { /* best-effort */ }` at the old :1917-1923 is REMOVED. The route-supplied `releaseLock` closure's boolean is honored: `false` → `logRestoreWarn('overwrite <runId>: release CAS lost — token no longer owner (restore_lock changes=0)')`; closure throw → `logRestoreWarn('... release closure threw — release not confirmed: <err>')`. Release failure NEVER masks the attempt outcome (proven: a loss inside the failure funnel still lands the fail event carrying the ATTEMPT error 'tx sabotaged'). A `released` once-per-attempt flag makes the gate single-fire — which also eliminates the pre-existing silent double-release on the project-branch refusal path (failWith released, then the :2132 backstop ran a second changes=0 CAS silently).
- **Exit-gate ordering (D-04, Task 2)** — three reorders + one gate pass-through, all inside the sealed correction scope:
  - `failWith` releases BEFORE emitting the terminal fail row (fail-event semantics byte-preserved — same event, same payload, only release ownership/order moved into the gate);
  - workspace success path: `cleanup()` → `release()` → finish emit (was finish → cleanup → release);
  - project branch: `releaseGate: release` handed into `overwriteProjectFragment`, which releases before its :1879 finish emit; the :2132 backstop remains as a once-guarded no-op belt-and-braces;
  - the outer catch (:2474-2486) releases via the same gate through failWith — its snapshot-repair + cleanup bytes untouched.
- **Structural proof cells** (8 new, all with REAL CAS releaseLock closures planted on the real `restore_lock` row — a loss is a genuine changes=0, never a stub):
  - D-06: loss → exactly one warn naming runId + 'token no longer owner'; throw → one warn with the closure error, outcome ok:true preserved; failure-funnel loss → loud + fail event carries the attempt error; happy path (changes=1) → zero warn lines.
  - D-04: success/failure ordering via ONE awaited sequence log (release marker pushed by the closure itself + terminal event kinds from the emitter seam) — `release < finish` / `release < fail` are sequencing facts, not timing races; throw-path cell pins catch-funnel release-exactly-once + the D-89-3/D-89-32 repair/cleanup pins (mirrors the 89-05 repair-net cell); project-branch double-exit cell proves failWith + the :2132 backstop collapse to ONE CAS.

## Verify results

| Gate | Result |
|---|---|
| Task 1 RED (3 loud-loss cells against current bytes) | ✅ RED confirmed — 0 warn lines (the silent swallow), happy-path quiet cell already green (property pin) |
| Task 1 GREEN (full file + siblings) | ✅ 34/34 overwrite + 70/70 sibling restore suites; scoped grep: the release funnel region :1903-1950 contains zero 'best-effort' occurrences; exactly 1 of the file's 20 baseline occurrences removed (the D-06 target) |
| Task 2 RED (2 ordering cells against Task-1-GREEN bytes) | ✅ RED confirmed — release lands AFTER the terminal commit on both paths (the sealed late window); throw-path + double-exit cells green (once-guard pins) |
| Task 2 GREEN (full file + siblings) | ✅ 38/38 overwrite (8 new 163-03 cells) + 70/70 siblings + 7/7 restore-import; pg-matrix 11 env-gated skips (unchanged from 163-02's record) |
| :882 assert strength (SC4 / T-163-09) | ✅ the assert line AND the whole route-cell region (:867-886) byte-identical to the plan baseline via diff — no poll-before-assert, no relaxed messages |
| server.js blast radius | ✅ 0 diff lines vs the plan baseline — no server.js change (the plan's own note: D-06 in-request surfacing binds only to 163-02's claim-loss 409) |
| DDL near the lock (D-89-31) | ✅ zero DDL; the release CAS touches only the existing single restore_lock row |

## Structural bars (Amendment 4) compliance

- **(i) Loud CAS loss per D-06:** the two named anti-patterns are eliminated — the silent `catch { /* best-effort */ }` at :1917-1923 and the ignored `releaseRestoreLock` boolean in the overwrite funnel. Loss is logged with runId + loss fact; in-request surfacing is out-of-scope by construction (release is fire-and-forget; the plan's note confirms the in-request clause binds only to 163-02's covered claim-loss 409).
- **(ii) Structural verification ONLY:** every claim is a code-level fact (diff review of the funnel/ordering + grep gates) or a behavioral assert on the loud-loss/ordering paths with real CAS semantics. The phrase "the red no longer reproduces" appears nowhere; reproduction is not a bar anywhere in this plan.
- **(iii) Identity discipline:** the release warn, the fail event and the finish event all name the attempt token (runId); the token binding is strengthened — a lost release is now attributable to its run, and the ordering proof keys on the token. No new identity namespace; `claimed_by` semantics untouched.
- **(iv) Minimal scoped diff:** 2 product/test files, +308/−13 lines total, every product byte inside the sealed surfaces (funnel :1916-1944, failWith, project branch :2145-2160 + fragment destructure + pre-finish gate, success reorder); zero DDL; no opportunistic refactors (the file's 19 remaining 'best-effort' comments are other, unrelated disciplines — untouched; `runRestore`/DR funnels untouched, deferred-items #1).

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Project-branch refusal path double-released silently**
- **Found during:** Task 1 GREEN (funnel rewrite)
- **Issue:** on a fragment refusal, `failWith` released the lock, then the unit's :2132 backstop ran `release()` AGAIN — a second `releaseLock()` call whose CAS returns changes=0, silently swallowed by the old catch. A release-closure counter would have seen 2 calls (and a throwing closure would have been invoked twice).
- **Fix:** the `released` once-per-attempt flag in the new funnel (part of Task 1's gate design; behaviorally pinned by the Task 2 double-exit cell).
- **Files modified:** export/restore.js · **Commit:** 4cf3fe46

### Plan-spec deviations (documented, not silent)

**2. [Verify-gate interpretation] Task 1's literal grep gate is overbreadth**
- **Issue:** the plan's verify ends with `! grep -n 'best-effort' export/restore.js`, but the file carries 19 OTHER legitimate best-effort comments (D-15 sweep tolerance, unlink ENOENT-tolerance, history-write discipline…) that predate this plan and are outside the sealed scope. The literal gate can never pass without renaming unrelated comments (noise, bar-iv violation).
- **Resolution:** the `fails_when` intent — "the silent best-effort catch pattern is still present" — is verified SCOPED: the release funnel region (:1903-1950) greps clean, and the file went from 20 → 19 occurrences (exactly the D-06 target removed). Recorded as a WINDOWS-ledger deviation; the append itself failed on a PRE-EXISTING WINDOWS.md table/JSON disagreement (rows 16-18, prior waves) — the CLI refuses appends until that's repaired; surfaced to the orchestrator, not hand-fixed (never hand-edit the rendered table).

**3. [Behavioral-cell design] Throw-path cell exercises the catch funnel, not the :2474 outer catch directly**
- **Issue:** the behavior block's throw-path bullet names the outer catch region (:2474-2486). The documented injection surface (`_hooks.afterSnapshot` / `midTx`) cannot deterministically reach the outer catch post-tx (emitRestoreEvent is best-effort and swallows emitter throws — a finish-emit sabotage is absorbed at :641, and no hook runs between tx-commit and the finish emit).
- **Resolution:** the cell drives the mid-tx throw through the tx catch → repair → cleanup → failWith → gate (the reachable throw class), pinning release-exactly-once, the D-89-3/D-89-32 repair/cleanup behavior, and lock-free state. The outer catch's release rides the SAME failWith→gate seam — its bytes are untouched (diff review, bar ii permits structural review for in-process-unreachable paths). Deferred-items #3 documents the pre-try stretch's design boundary.
- **Files:** test/restore-overwrite.test.mjs · **Commit:** a10560aa (RED) / 89e919e4 (GREEN)

**4. [Task-boundary ordering] Task 1's GREEN did NOT reorder failWith**
- **Issue:** the plan's Task 1 action bundles the funnel rewrite; releasing before the fail row is D-04 ordering territory. Applying it in Task 1 would have made Task 2's failure-ordering cell green at RED time — destroying the honest RED.
- **Resolution:** Task 1 GREEN = funnel loudness + once-guard only (failWith keeps emit→release); Task 2 GREEN = the three reorders. Both tasks' done criteria met in sequence.

## Auth gates

None.

## Known Stubs

None — every path is wired; no placeholder values; the releaseLock closures are the route's real token-keyed CAS (and in tests, real DB CAS against the planted claim).

## Self-Check: PASSED

- All 4 task commits present: `152d11ee` (T1 RED), `4cf3fe46` (T1 GREEN), `a10560aa` (T2 RED), `89e919e4` (T2 GREEN) — verified via git log.
- Commits measured from the persisted ledger: 4 (`41a11ee7..89e919e4`); plan_head_before/after recorded in frontmatter.
- Both modified product/test files and both new diagnosis-side docs exist on disk (verified by test -f).
- Zero file deletions across all 4 commits (git diff --diff-filter=D per commit); zero untracked leftovers after staging.
- Working tree at SUMMARY time: only the orchestrator-owned `M .planning/STATE.md` (never staged) + the two new .planning docs staged by the final docs commit.
- Success criteria verified: silent best-effort catch gone (scoped grep 0 hits in the funnel; 20→19 file occurrences), loud loss proven by 3 RED→GREEN cells, exit gate once-only on success/fail/throw-funnel paths (ordering + double-exit cells), terminal-row-with-held closed (release < terminal commit in one awaited sequence), :882 assert byte-equivalent.

## Threat surface scan

No surface beyond the plan's threat model. T-163-07 mitigated: the gate covers success/fail/throw-funnel paths exactly once (behavior cells + double-exit pin). T-163-08 mitigated: the CAS-loss payload is `overwrite <runId>: release CAS lost — token no longer owner (restore_lock changes=0)` — runId is [A-Za-z0-9_-]-sanitized at unit entry, no tokens beyond the run id, no user data. T-163-09 mitigated: :882 assert + route-cell region byte-identical to the plan baseline (diff-verified); no poll-before-assert. T-163-SC N/A: zero packages installed.

## Coverage

```json
[
  {"id":"D1","description":"Loud release funnel (D-06): CAS loss (changes=0) and closure throws logged with runId + honest loss fact; silent best-effort catch removed; attempt outcomes never masked","requirement":"FLAKE-02","verification":[{"kind":"unit","ref":"test/restore-overwrite.test.mjs#163-03 (D-06): a lost release CAS (changes=0 — the token is no longer owner) is LOUD","status":"pass"},{"kind":"unit","ref":"test/restore-overwrite.test.mjs#163-03 (D-06): a release closure that THROWS is logged and the attempt still terminates with its own result","status":"pass"},{"kind":"unit","ref":"test/restore-overwrite.test.mjs#163-03 (D-06): release loss inside the FAILURE funnel is loud too","status":"pass"},{"kind":"unit","ref":"test/restore-overwrite.test.mjs#163-03 (D-06): the happy-path release (changes=1) logs NOTHING at warn level","status":"pass"},{"kind":"other","ref":"scoped grep: release funnel region export/restore.js:1903-1950 contains no 'best-effort'","status":"pass"}],"human_judgment":false},
  {"id":"D2","description":"Exit-gate ordering (D-04): release committed BEFORE the terminal run-row commit on success and failure paths; once-per-attempt across failWith + backstops; throw-funnel releases exactly once with repair/cleanup unchanged","requirement":"FLAKE-02","verification":[{"kind":"unit","ref":"test/restore-overwrite.test.mjs#163-03 (D-04): SUCCESS path — the release is committed BEFORE the terminal finish event","status":"pass"},{"kind":"unit","ref":"test/restore-overwrite.test.mjs#163-03 (D-04): FAILURE path — failWith releases exactly once via the exit gate BEFORE the terminal fail event","status":"pass"},{"kind":"unit","ref":"test/restore-overwrite.test.mjs#163-03 (D-04): THROW path — an injected mid-tx throw terminates through the catch funnel","status":"pass"},{"kind":"unit","ref":"test/restore-overwrite.test.mjs#163-03 (D-04): double-exit safety on the PROJECT branch","status":"pass"}],"human_judgment":false},
  {"id":"D3","description":":882 assert strength byte-equivalent (SC4/T-163-09) — no poll-before-assert, no relaxed messages; server.js untouched","requirement":"FLAKE-02","verification":[{"kind":"other","ref":"diff vs plan baseline 41a11ee7: route-cell region :867-886 and the assert line byte-identical; server.js diff = 0 lines","status":"pass"}],"human_judgment":false}
]
```

## Issues Encountered

- The plan-literal grep gate (see deviation 2) and the WINDOWS.md pre-existing table/JSON disagreement (prior-wave rows 16-18) — both surfaced, neither hand-fixed; neither blocks this plan's structural gates.
- STATE.md and ROADMAP.md were NOT touched by this executor (orchestrator-owned); the pre-existing `M .planning/STATE.md` was never staged. FLAKE-02 in REQUIREMENTS.md left unchecked — the requirement closes at phase completion (163-04 gate pending), not at plan 03.

## Next Phase Readiness

- 163-04 (gate re-check) can verify: loud-loss presence (scoped grep + cells), exit-gate coverage (ordering cells), :882 strength (byte-diff), token binding (warns/events name the run token).
- Deferred-items #1 (runRestore/DR funnels ignore the boolean) is the only known same-shape gap — outside the sealed scope, needs an owner ruling if ever corrected.

---
*Phase: 163-flk-04-restore-lock-lifecycle*
*Completed: 2026-12-08*
