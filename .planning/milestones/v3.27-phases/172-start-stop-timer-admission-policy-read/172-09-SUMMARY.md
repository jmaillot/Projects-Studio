---
phase: 172-start-stop-timer-admission-policy-read
plan: 09
subsystem: timer-stop-archived-close
tags: [timer, archived-project, gap-closure, CR-02, truth-30, D-04, entry-refusal]
requires:
  - 172-04 (the stop/switch tx shape; the deleted-task { change: null } precedent)
  - 172-06 (the over-cap keep decision surface; the client's no-entry toast path)
provides:
  - timerWriteStopEntry archived branch returns { change: null } below admin — the entry-refused / close-committed contract
  - test helper setProjectArchived(pid, flag) + seeded p_live/t_timer_live fixture
  - regression case (x): stop-close, switch-close, over-cap keep, admin boundary over an archived project
affects: ["Phase 173 test-only pins (server.js bytes final candidate)"]
tech-stack:
  added: []
  patterns:
    - refuse-the-write not refuse-the-transition (a policy throw after a guarded row flip rolls the flip back — the dead-end shape)
    - direct-doc archive toggle with delete-the-key restore (byte-identical live-project shape)
key-files:
  created: []
  modified:
    - server.js
    - test/time-timer.test.mjs
decisions:
  - The archived refusal moves from the ENTRY write to nothing: the branch returns { change: null } exactly like the deleted-task path, so the caller's already-issued 'stopped' flip COMMITS — the old throw fired after the flip, rolled the tx back, and left the row open forever (the dead end truth 30 named, re-introducing the phantom-bar mode via the 24h boot sweep)
  - DELIBERATE semantic change (assumption_delta_decision detected:true): the contract recorded by 172-01/172-04 ("an archived project refuses the timer stop with a keyed 400") is replaced by "an archived project refuses the ENTRY, not the CLOSE" — unreachable-in-practice contract retired; reversibility rated costly, carried below
  - The START refusal (:14212, timerStart { archived: true }) and the five doc-PUT funnel refusals (:2402/:2551/:2569/:2590/:2616) are byte-identical — only the CLOSE stops refusing; admins keep logging ordinary entries onto archived projects (143-01 held-project rule untouched)
  - Between-part restore in case (x): setProjectArchived('p_timer', false) runs at each part boundary (the test-level finally alone cannot undo a mid-test archive before the next part's resetTimers) plus the plan-prescribed finally guard
metrics:
  duration: ~10 min
  completed: 2026-12-11T20:40:00Z
  tasks: 2
  commits: 1
  plan_head_before: ef4a210407b205c92e6c91cd0a02bd7ebaffa799
  plan_head_after: ada53431
actuals:
  tokens: 8000 # chars/4 over the realized diff (~32k diff chars) — estimate was 52,000; the one-branch fix and the enumerated case (x) kept it tight
  tasks: 2
  commits: 1 # MEASURED: git rev-list --count ef4a2104..HEAD (Task 1 and Task 2's invariants ride one commit — the invariants are observations over that commit, no second diff)
status: complete
---

# Phase 172 Plan 09: Archived Entry Refusal, Close Committed (CR-02) Summary

**One-liner:** An archived project now refuses the timer ENTRY, never the CLOSE — a member's stop, switch-close or over-cap keep on a timer whose project an admin archived mid-run commits the row flip with no entry (D-04), while starts and doc-PUT time edits still refuse below admin and admins still log.

## What Was Built

### Task 1 — the fix + the regression cases (commit ada53431)
- **RED first (observed):** case (x) part 1 failed against today's bytes with `AssertionError: an archived stop must CLOSE (200), not refuse: {"error":"That project is archived","code":"timeEntryProjectArchived"} — 400 !== 200` (the row stayed open behind it).
- **server.js `timerWriteStopEntry`:** the archived branch now `return { change: null }` — identical to the deleted-task path directly above — so the caller's already-issued `status='open' -> 'stopped'` flip commits and the route answers 200 with `timer.status='stopped'`, no `timeChanges`, no `minutes`/`date` keys. Docstring states the entry-refused / close-committed contract and names the untouched refusals.
- **test/time-timer.test.mjs:** seeded project `p_live` (+ `t_timer_live`) in `before()`; helper `setProjectArchived(pid, flag)` (direct-doc toggle, delete-the-key restore); case (x) with four parts —
  1. STOP-CLOSE: 200, `status='stopped'`, no `timeChanges`, zero open rows, zero entries, zero `loggedTimeOn` activity;
  2. SWITCH-CLOSE: start on the archived project still 400, then starting `t_timer_live` closes A with no entry and opens B in one tx;
  3. OVER-CAP KEEP: 400 `timerOverCap` first, then `decision: 'keep'` closes with no entry;
  4. ADMIN BOUNDARY: an owner stop on the archived project still writes exactly one entry (`minutes === 1`).

### Task 2 — wave gate (same commit; invariants observed over it)
- Full suite `node --test --test-concurrency=2 --test-timeout=120000 test/*.test.mjs`: **exit 0, 3630 tests / 3596 pass / 0 fail / 34 skipped** — carried baseline (172-08 execution-time: 3629/3595/34) +1 (case (x)), skip multiset unchanged.
- `git show --name-only --pretty=format: HEAD` names exactly `server.js` + `test/time-timer.test.mjs`; the committed server.js hunk is ONE semantic change (`throw timerKeyedError(TIME_ERR.archived, …)` → `return { change: null }`) plus its comment/docstring — the START refusal, the discard guard, the over-cap refusal, the claim/insert/retire statements and the route block are untouched.
- `TIME_ERR.archived` region set asserted: 6 hits remain (2402, 2551, 2569, 2590, 2616, 14212) — the five doc-PUT refusals and the START refusal are byte-identical; the deleted :4891 throw is the only removal. (Region set is the invariant; the count is its consequence.)
- No deletions (`git diff --diff-filter=D` empty); prettier width 160, no formatting churn.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Archive flag leaked across case (x) parts**
- **Found during:** Task 1 (first post-fix run)
- **Issue:** The plan's `finally { setProjectArchived('p_timer', false); }` only runs at test end; part 1's archive persisted into part 2's `resetTimers()`, so the part-2 live start answered 400.
- **Fix:** Explicit `setProjectArchived('p_timer', false)` at each part boundary (2, 3, 4); the plan-prescribed finally guard kept as the last-line safety.
- **Files modified:** test/time-timer.test.mjs
- **Commit:** ada53431

### Task-2 commit shaping (no second commit)
The plan's Task 2 owns no code change — its five invariants are observations over Task 1's commit (file list, hunk shape, region set, START-400 proven inside case (x) part 2, RED→GREEN recorded here). No separate empty commit was created; `commits: 1` is measured from the ledger.

## Reversibility Note (costly, carried from the plan)

This deliberately CHANGES the recorded contract "an archived project refuses the timer stop with a keyed 400" to "it refuses the entry, not the close". Any client, wiki note or future test expecting the 400 on the stop must change with it. The diff is one branch; the lost time is now silent-but-explicit (no entry) rather than an unclosable row. The reachable refusals (START below admin, doc-PUT time edits below admin) keep their meaning.

## Known Stubs

None.

## Threat Flags

None — the surface matches the plan's threat register: T-172-30 (no fabricated attribution: zero entries and zero `loggedTimeOn` rows on an archived close, pinned by case (x) parts 1–3), T-172-31 (the below-admin predicate is unchanged, the START and doc-PUT refusals are byte-identical), T-172-SC (no dependency touched).

## Verification

- Focused: `node --test test/time-timer.test.mjs test/admission-policy.test.mjs` → 32/32 pass (RED observed pre-fix, recorded above)
- Full suite exit 0 at/above the carried baseline (figures above)
- grep assertions: 6 `TIME_ERR.archived` hits at the exact documented lines; committed hunk shows one semantic change

## Commits

| Task | Commit | Content |
|------|--------|---------|
| 1+2 | ada53431 | The { change: null } archived branch + docstring, case (x) + fixture + helper; wave-gate invariants observed over this commit |

## Self-Check: PASSED

- server.js / test/time-timer.test.mjs modified and committed — FOUND (git show HEAD)
- Commit ada53431 in git log from plan_head_before ef4a2104 — FOUND (1 commit measured via rev-list)
- Working tree clean of plan files post-commit; no accidental deletions
