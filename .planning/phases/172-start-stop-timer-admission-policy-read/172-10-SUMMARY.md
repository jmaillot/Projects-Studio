---
phase: 172-start-stop-timer-admission-policy-read
plan: 10
subsystem: spa-timer-hygiene
tags: [wr-01, in-01, in-02, in-03, gap-closure, advisory-hardening, timer-hydrate, ack-merge, client-gate]
requires:
  - 172-08 (the hydrate funnel, the real-timer-bar-loader executable harness and the truths 25/26 pin this plan extends; hydrateTimerState's contract)
  - 172-REVIEW.md (findings WR-01, IN-01, IN-02, IN-03 with verbatim fixes)
  - 172-07 (hydrateTimer() — the only hydrateTimerState caller, whose catch hid the IN-03 throw)
provides:
  - toast.timerKept deleted from all five catalogues + its pin dropped — the expected-key table describes only rendered surfaces (T-172-34)
  - hydrateTimerState total for every body the api layer can produce (undefined / null / partial): a null body reconciles the registry to empty and mounts nothing (IN-03, T-172-31-shape)
  - the same-task hydrate remounts on a changed server started_at — the elapsed readout always re-derives from the server's epoch (IN-01, T-172-33; strengthens D-01)
  - mergeTimeAck tolerant of a truthy non-array doc.activity, with the normalization site kept authoritative — no doc-shape growth on a no-activity merge (IN-02, T-172-32)
  - three new executable client pins (IN-01 remount, IN-03 null payload, IN-02 non-array activity) observed RED→GREEN
affects: ["172 phase verification (advisory disposition table fully dispositioned)", "Phase 173 pins (verbs.length 89 unchanged; no call-site delta)"]
tech-stack:
  added: []
  patterns:
    - executable behavioural pins over source regexes (createElement counter as the remount witness)
    - minimal-form guard narrowing (normalize at the existing site instead of hoisting, to avoid doc-shape growth on a no-op)
key-files:
  created: []
  modified:
    - src/locales/en.json
    - src/locales/fr.json
    - src/locales/es.json
    - src/locales/de.json
    - src/locales/nl.json
    - src/components/timer-bar.js
    - src/core/time-ack.js
    - test/time-timer-client.test.mjs
key-decisions:
  - IN-02 deliberately narrowed from the review's hoisted `if (!Array.isArray(doc.activity)) doc.activity = []` — hoisting would materialize `activity: []` on a doc that never had the key, growing the PUT doc shape on a no-activity merge; the existing normalization site stays authoritative
  - the IN-01 remount routes through startTimerBar's own stopTimerBar() (D-02) — a changed epoch replaces the bar, never stacks a second one; Number() coercion prevents a string startedAt from forcing a needless remount every hydrate
  - the dead-key scanner was NOT changed — findDeadKeys counts the composed `toast.${…}` prefix (actions.js:6203) as keeping the namespace alive, so a dead toast key is only findable by reading call sites; reason recorded, scanner untouched per plan
  - WR-01's pin removal keeps the array's seven remaining rows including toast.timerStoppedNoTime (the archived/no-entry stop toast this phase actually ships)
requirements-completed: [TIMER-04]
coverage:
  - id: D1
    description: "WR-01 — dead toast.timerKept key deleted from five catalogues; pin removed from TIMER_KEYS"
    requirement: TIMER-04
    verification:
      - kind: command
        ref: "grep -c 'toast.timerKept' src/locales/*.json → 0 for all five; grep -rn timerKept src/ test/ → no hits; JSON.parse ok ×5"
        status: pass
      - kind: unit
        ref: "test/time-timer-client.test.mjs#every timer key lands in all five locales (timerKept row removed; parity green)"
        status: pass
    human_judgment: false
  - id: D2
    description: "IN-03 — hydrateTimerState total for undefined/null/partial bodies; a null body reconciles the registry to empty"
    requirement: TIMER-04
    verification:
      - kind: unit
        ref: "test/time-timer-client.test.mjs#172-10: hydrateTimerState survives a null body and remounts on a changed started_at (IN-03/IN-01) — doesNotThrow(null), doesNotThrow(), flag cleared by null"
        status: pass
    human_judgment: false
  - id: D3
    description: "IN-01 — a same-task hydrate with a changed server started_at remounts the bar (one element, never two)"
    requirement: TIMER-04
    verification:
      - kind: unit
        ref: "test/time-timer-client.test.mjs#172-10 IN-01/IN-03 — createElement counter: +1 on setup, +0 on same-epoch, +1 on changed-epoch"
        status: pass
    human_judgment: false
  - id: D4
    description: "IN-02 — mergeTimeAck survives a truthy non-array doc.activity; no gratuitous activity:[] on a no-activity merge"
    requirement: TIMER-04
    verification:
      - kind: unit
        ref: "test/time-timer-client.test.mjs#172-10: mergeTimeAck tolerates a truthy non-array activity and grows no keys on a no-activity merge (IN-02)"
        status: pass
    human_judgment: false
metrics:
  duration: 14 min
  completed: 2026-12-11T20:55:33Z
  tasks: 3
  commits: 3
  plan_head_before: 4fb44460f2979531086487e7a388ee0039e5b850
  plan_head_after: e62d47c1
actuals:
  tokens: 3231 # chars/4 over the realized diff (12,925 diff chars) — estimate was 46,000; tight because every fix was one guard/expression plus its pin
  tasks: 3
  commits: 3 # MEASURED: git rev-list --count 4fb44460..HEAD
status: complete
---

# Phase 172 Plan 10: Advisory Gap Closure — WR-01/IN-01/IN-02/IN-03 Summary

**One-liner:** The four advisory findings from 172-REVIEW are folded in as shipped work — the dead `toast.timerKept` key and its false-confidence pin deleted from all five catalogues (WR-01), the timer hydrate made total for the api layer's null body (IN-03) and remounting on a changed server `started_at` (IN-01), and the stop-ack merge hardened against a truthy non-array `doc.activity` (IN-02) — each proven by an executable RED→GREEN pin, zero behavioural-contract change (no D-01..D-06 touched, verbs.length still 89).

## What Was Built

### Task 1 — WR-01 dead key + pin removal (commit 06f60663)
- `toast.timerKept` deleted from en/fr/es/de/nl (one line each, no re-serialization — position-parity untouched); `['toast.timerKept', ['duration']]` dropped from TIMER_KEYS (7 rows remain, incl. `toast.timerStoppedNoTime`).
- `grep -rn "timerKept" src/ test/` → zero hits; all five catalogues JSON-parse clean; client/catalogue/i18n-scan suites green (93/93).
- Scanner left unchanged, reason recorded (see key-decisions).

### Task 2 — IN-03 + IN-01 total, epoch-aware hydrate (commit 605fb0d5)
- `hydrateTimerState(state = {})` with `const { running, abandoned } = state || {};` (IN-03) — doc comment states the contract: no argument, a partial object and null are all legal; a null body means "nothing open".
- Same-task early return → `if (runningTimerTaskId() === running.taskId && barStartedAt === Number(running.startedAt)) return;` (IN-01) — a server-side restart of the same task falls through to startTimerBar, which stops and remounts (D-02).
- Executable pin: `assert.doesNotThrow` for null and omitted payloads; a null body clears a previously-flagged id (reconcile, same as an explicit empty list); createElement counter proves +1 mount on setup, +0 on a same-epoch repeat, +1 on a changed epoch, `runningTimerTaskId()` still `t_restart` after the remount; `stopTimerBar()` in finally.

### Task 3 — IN-02 minimal-form guard + wave gate (commit e62d47c1)
- Dedupe condition → `ch.activity?.id && doc && (!Array.isArray(doc.activity) || !doc.activity.some(a => a?.id === ch.activity.id))`; the existing `if (!Array.isArray(doc.activity)) doc.activity = [];` inside the `acts.length && doc` block kept authoritative (the review's hoist deliberately NOT taken — doc-shape growth on a no-activity merge).
- Executable pin: no throw on `activity: 'junk'`; the junk value normalized and the ack activity lands newest-first (`ret.activities === 1`); a doc without the key keeps `Object.hasOwn(doc, 'activity') === false` after a no-activity merge.
- **Wave gate:** focused files 56/56; full suite `node --test --test-concurrency=2 --test-timeout=120000 test/*.test.mjs` exit 0 — **3632 tests / 3598 pass / 0 fail / 34 skipped** = carried baseline (172-08: 3629/3595/34) +3 (the three new executable pins), skip multiset unchanged. `verbs.length` pin still 89; TIME_ACTIONS and the legacy 634 partition pin green; each commit's `git show --name-only` names only this plan's eight files (exact eight across the plan: 115 insertions / 11 deletions, zero file deletions).

## RED→GREEN observations (the pins have teeth)
- **IN-03/IN-01 pin, step 1 RED**: `TypeError: Cannot destructure property 'running' of … as it is null` — the null body threw, exactly as the review described.
- **IN-01 pin, step 4 RED (after the null-safety fix alone)**: `a changed started_at on the same task must REMOUNT the bar` — the flat counter proved the stale epoch survived the hydrate.
- **IN-02 pin RED**: `Got unwanted exception: a truthy non-array doc.activity must not throw…` — the old `doc.activity?.some(...)` threw on `'junk'`.

## Deviations from Plan

None — plan executed exactly as written (the IN-02 minimal-form narrowing was the plan's own stated decision, not a deviation).

## Issues Encountered

None.

## Known Stubs

None.

## Threat Flags

None — the surface matches the plan's threat register exactly (T-172-32: the guard no longer calls `.some` on a non-array; T-172-33: the bar always re-derives elapsed from the server-issued `started_at`; T-172-34: no key exists only to satisfy a pin; T-172-SC: no dependency added or upgraded).

## Advisory disposition (all advisories now dispositioned)

| Finding | Disposition | Where |
|---------|-------------|-------|
| WR-01 dead `toast.timerKept` | TAKEN | 172-10 Task 1 (06f60663) |
| WR-02 unguarded import | TAKEN | 172-08 Task 1 |
| IN-01 stale started_at | TAKEN | 172-10 Task 2 (605fb0d5) |
| IN-02 non-array activity | TAKEN (narrowed, reason recorded) | 172-10 Task 3 (e62d47c1) |
| IN-03 null payload throws | TAKEN | 172-10 Task 2 (605fb0d5) |
| IN-04 `pendingRetry` dead state | NOT TAKEN — unreachable-state cleanup in the over-cap modal path, no user-visible defect; touching it would re-open the verified 172-06 decision flow | 172-VERIFICATION.md carry-forward |
| IN-05 sub-cap discard divergence (stop 400 vs switch fall-through) | NOT TAKEN — unreachable from the shipped UI (client only sends `discard` after an over-cap refusal); the divergence is benign in its only reachable direction (sub-cap switch falls through to the NORMAL stop, which LOGS the time — nothing lost); mirroring would contradict 172-09's single-branch invariant | recorded here |
| IN-06 hydrate-then-navigate teardown | TAKEN for the reachable path (172-08 Task 1); the `leaveTo` variant accepted as an unreachable edge (no setter writes `prefs.home`) | 172-08 Task 1 |

## Verification

- `node --test test/time-timer-client.test.mjs test/catalogue.test.mjs test/i18n-scan.test.mjs` → 93/93 (Task 1)
- `node --test test/time-timer-client.test.mjs` → 23/23 (Task 2), step-4 RED observed pre-fix
- `node --test test/time-timer-client.test.mjs test/time-timer.test.mjs test/admission-policy.test.mjs` → 56/56 (Task 3)
- Full suite exit 0: 3632/3598/0/34 (baseline +3, skips unchanged)
- `grep -c "toast.timerKept" src/locales/*.json` → 0 ×5; `grep -rn timerKept src/ test/` → nothing; JSON.parse ×5 ok; the other 13 timer keys and `toast.timerStoppedNoTime` intact in all five
- `grep -n "export function hydrateTimerState"` → `state = {}`; `barStartedAt === Number(running.startedAt)` on the early return; `Array.isArray(doc.activity)` in the dedupe condition AND the untouched normalization line
- `verbs.length` still 89 (i18n-core-features pin, green in the suite)

## Commits

| Task | Commit | Content |
|------|--------|---------|
| 1 | 06f60663 | toast.timerKept deleted ×5 catalogues, TIMER_KEYS row dropped (WR-01) |
| 2 | 605fb0d5 | hydrateTimerState null-safety + changed-epoch remount (IN-03/IN-01) + executable pin |
| 3 | e62d47c1 | time-ack minimal-form activity guard (IN-02) + executable pin + wave gate |

## Self-Check: PASSED

- All eight modified files exist on disk; no file created or deleted
- Commits 06f60663, 605fb0d5, e62d47c1 in git log from plan_head_before 4fb44460 — FOUND (3 commits measured)
- Full suite exit 0 at/above the carried baseline; commit file lists scoped to the plan's eight files
