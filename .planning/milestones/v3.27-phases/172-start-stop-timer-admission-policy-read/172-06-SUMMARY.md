---
phase: 172-start-stop-timer-admission-policy-read
plan: 06
subsystem: spa-timer-ack-decision
tags: [timer, time-entries, ack-merge, over-cap, i18n, client-gate]
requires:
  - 172-04 (over-cap decision forwarding, sub-cap discard refusal, abandoned-row retirement — server)
  - 172-05 (truthful tri-state listShape — untouched here)
provides:
  - src/core/time-ack.js mergeTimeAck(changes, { doc, taskNode, targetId }) — the cycle-free ack-merge leaf
  - store.mergeAck(changes) — the ack-adoption adapter (no targetId)
  - api.stopTimer(decision) / api.startTimer(taskId, decision) — decision on the existing POST body; r.ack = { timeChanges }
  - A.timerKeep / A.timerDiscard + decide() keep/discard modal (TIME_ACTIONS-frozen ids)
  - Honest failure branches: WR-02 bar teardown on plain failures, WR-06 duration only on a written entry
  - i18n keys ×5: modal.timerOverCap.title/body, act.timerKeep, act.timerDiscard, toast.timerStoppedNoTime, toast.timerKept
affects:
  - 172-07 (wave 3): consumes api/ack work; adds api.timerState() GET, hydrate, WR-01/WR-05, and the 88 → 89 verbs.length bump
tech-stack:
  added: []
  patterns:
    - cycle-free leaf module (imports nothing; api.js stays store-free — T-172-23)
    - module-level pendingRetry holder for argument-less data-a handlers
    - load-bearing/control test labeling (the CR-02 oracle names its regression)
key-files:
  created:
    - src/core/time-ack.js
  modified:
    - src/core/store.js
    - src/core/api.js
    - src/actions/timer.js
    - src/locales/en.json
    - src/locales/fr.json
    - src/locales/es.json
    - src/locales/de.json
    - src/locales/nl.json
    - test/time-timer-client.test.mjs
    - test/i18n-core-features.test.mjs
    - test/helpers/time-machine-pins.mjs
decisions:
  - mergeTimeAck lives in a leaf importing NOTHING; api.js must never import store.js (pinned) — the cycle would undefined-ify the merge on a bad boot (T-172-23)
  - commitTimeEntry's reconciliation loop lifted onto the same leaf with targetId = the draft identity; its commit-seam behavior (time-drawer suite) stays green
  - keep retry success toasts toast.timerKept {duration} (the capped copy); a stop with no ack entry toasts toast.timerStoppedNoTime (WR-06)
  - switch discard flags the PRE-switch running task captured via runningTimerTaskId() — never the success body (which carries only B) and never r.data.taskId (undefined on the refusal shape)
  - decision modal body has NO cancel control — the per-open-modal scrim already carries closeModal; a body cancel would bump the frozen legacy 634 count
  - verbs.length stays 88 at the end of this plan; the provenance note records that the +1 → 89 belongs to 172-07's net-new timerState GET
metrics:
  duration: ~12 min
  completed: 2026-12-11
status: complete
commits: 2
plan_head_before: aa6901e3c2163470662309621052786cbbd53689
plan_head_after: 70a64c7d5032bd2c65170647a6df53b056cbcbc0
actuals:
  tokens: 11640 # chars/4 over the realized diff (46,559 diff chars) — estimate was 75,000; the byte-stability ladder kept the change tight
  tasks: 2
  commits: 2 # MEASURED: git rev-list --count aa6901e3..HEAD
---

# Phase 172 Plan 06: Ack Merge + Over-cap Decision Surface Summary

**One-liner:** The stop/switch ack's timeChanges now merge into S.data through a cycle-free leaf (`core/time-ack.js`) so the timer entry survives the next whole-doc PUT — proven by an executable ack → merge → `diffTimeEntries` round trip — and every over-cap refusal resolves through an explicit keep/discard modal that retries with the exact `decision`.

## What Was Built

### Task 1 (tracer) — the CR-02 ack merge (commit 2a40cc76)
- **`src/core/time-ack.js` (NEW)** — `mergeTimeAck(changes, { doc, taskNode, targetId })`: imports nothing (T-172-23). Draft-id replacement via `targetId`, idempotent re-merge keyed by `entry.id`, `entry: null` removals, activity dedup + newest-first `unshift` (verbatim commitTimeEntry ordering).
- **`src/core/store.js`** — `mergeAck(changes)` adapter (no `targetId`; the adoption path matches by `entry.id`); `commitTimeEntry`'s reconciliation loop lifted onto the leaf with `targetId: entryId || input?.id` — the draft identity is replaced, not duplicated. `the commit seam` suite (time-drawer) green.
- **`src/core/api.js`** — each timer call keeps its literal `if (r.ok) adoptRevision(r.data);` then sets `r.ack = { timeChanges: r.data?.timeChanges || [] };` — the ack rides the existing `call()` result; signatures untouched in T1.
- **`src/actions/timer.js`** — every successful stop AND start merges before toast/render; no `putWorkspace` (pinned).
- **Executable CR-02 round trip** (`test/time-timer-client.test.mjs`): the merged doc PUTs with zero `removed` changes; the un-merged control reproduces the `{ kind: 'removed', id: 'e1' }` — labeled LOAD-BEARING with the oracle named in the assertion messages.

### Task 2 (auto, tdd) — the CR-01 decision surface + WR-02/WR-06 (commit 70a64c7d)
- RED→GREEN executed: 6 failing behavior tests first (TIME_ACTIONS membership, signatures, decision keys ×5, modal pins, honest-failure pins), then implementation, then 47/47.
- **`api.stopTimer(decision)` / `api.startTimer(taskId, decision)`** — `...(decision ? { decision } : {})` into the existing POST body; zero new call sites (`verbs.length` stays **88**; the +1 → 89 is 172-07's `timerState` GET, recorded in the provenance note).
- **`src/actions/timer.js`** — `decide(r, retry, switchAbandonedA)` opens the `type: 'custom'` modal (body reads `r.data.minutes ?? r.data.spanMinutes`, formatted with `fmtMinutes`; running task A read from `r.data.timer?.taskId`); `A.timerKeep`/`A.timerDiscard` close the modal and fire the module-level `pendingRetry`; `retryStop`/`retrySwitch` re-enter the same api calls, merge the retry's ack, and on a discard flag the RUNNING task A (stop: `r.data.timer.taskId`; switch: the pre-switch `runningTimerTaskId()` capture — never B, never the undefined `r.data.taskId`). The intentional edge is documented inline: a keep retry on a row that dropped under the cap is a NORMAL stop (172-04 refuses only a sub-cap discard).
- **WR-02** — a plain 409 `timerNotRunning`/`timerConflict` ends the bar before the keyed toast; over-cap refusals keep the bar (the server preserved the row).
- **WR-06** — `stopToast()` claims a duration only when the ack carries an entry for the stopped task; otherwise the neutral `toast.timerStoppedNoTime`.
- **TIME_ACTIONS += `timerKeep`/`timerDiscard`** — the legacy 634 count byte-stable (i18n-shell + i18n-toast both green).
- **Locales ×5** — `modal.timerOverCap.title`, `modal.timerOverCap.body` ({duration}), `act.timerKeep`, `act.timerDiscard`, `toast.timerStoppedNoTime`, `toast.timerKept` ({duration}) in the same commit; catalogue lint green.

## Verification

- `node --test test/time-timer-client.test.mjs test/i18n-core-features.test.mjs test/i18n-shell.test.mjs test/i18n-toast.test.mjs test/time-drawer.test.mjs test/catalogue.test.mjs` → **121 pass / 0 fail**
- `verbs.length` pin reads 88; api.js holds 88 `call('<VERB>'` sites (occurrence-counted by the pin)
- Legacy data-a count 634 byte-stable; the frozen TIME_ACTIONS set grew by the two decision ids only
- `git diff aa6901e3..HEAD --stat` shows exactly the plan's listed files
- Manual UAT (deferred per plan): choose keep/discard on an over-cap timer; verify the entry survives an edit after stop

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Comment text counted as a legacy data-a site**
- **Found during:** Task 2 (GREEN run)
- **Issue:** The `decide` doc-comment contained the literal text `data-a="closeModal"` — the i18n-shell/i18n-toast tree walk counts source-text occurrences (comments included), so the legacy 634 count read 635 and the task's own gate went red.
- **Fix:** Reworded the comment to prose (no literal `data-a="…"` markup in comments); count back to 634.
- **Files modified:** src/actions/timer.js
- **Commit:** 70a64c7d

### Intentional Scope Splits (per plan)
- The hydrate/WR-01/WR-05 halves (api.timerState() GET, hydrate reconcile, tab-switch teardown, the a11y escape) and the 88 → 89 verbs.length bump belong to **172-07** (wave 3), which consumes this plan's api/ack work.
- The abandoned-flag **retirement** half is server-side (172-04) and its client reconcile + immediate `clearAbandoned` is 172-07's; this plan ships only the discard **registration** half (`noteAbandoned`), exactly as the plan's must-have states.

## Known Stubs

None.

## Threat Flags

None — the surface built here matches the plan's threat register exactly (T-172-18/19/21/23 all mitigated and pinned by the client gate).

## Self-Check: PASSED

- `src/core/time-ack.js` exists on disk — FOUND
- Commit `2a40cc76` (T1) and `70a64c7d` (T2) in `git log aa6901e3..HEAD` — FOUND
- Working tree clean; 2 commits measured from the persisted plan ledger
