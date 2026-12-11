/* =====================================================================
   Phase 172 (172-02, TIMER-03, D-01/D-02) — the task-row timer control
   and the abandoned-timer flag, the RENDER half.
   =====================================================================
   Mirrors time-chip.js exactly (esc/t/ic imports, native button with
   the frozen delegated-action contract data-a + data-id + aria-label):
   the row control is a play button that STARTS the timer (or, while
   this session shows the task's timer as running, a stop button that
   stops it). This module is a PURE render function like the chip — no
   A-assignment here. The handlers live in src/actions/timer.js (the
   actions/subtasks.js precedent: assigning onto A at module-eval time
   from a module the eager view graph imports would hit the actions.js
   cycle while A is still in TDZ — actions/timer.js rides the pre-warmed
   lazy chunk from main.js, AFTER actions.js has fully evaluated).
   D-02: the start control ALWAYS calls start — the server stops the
   running timer implicitly and starts the new task in one tx; the SPA
   is a thin layer over the server semantics (172-01): no local
   accumulation, no dialog. */

import { esc } from '../core/utils.js';
import { t } from '../core/i18n.js';
import { ic } from '../core/icons.js';
import { runningTimerTaskId, taskFlaggedAbandoned } from './timer-bar.js';

export function timerButton(t0, opt = {}) {
  const running = runningTimerTaskId() === t0.id;
  const cls = opt.cls || 'meta-mini';
  if (running) {
    const label = t('a11y.timerStop');
    return `<button type="button" class="${cls}" data-a="timerStop" data-id="${esc(t0.id)}" aria-label="${esc(label)}">${ic('square', 11)}</button>`;
  }
  /* WR-05 (172-07): the interpolation carries the RAW title — exactly ONE
     escape, at render (`aria-label="${esc(label)}"` below). Escaping here too
     would render `&amp;amp;` in the accessible name for a title with & or <. */
  const label = t('a11y.timerStart', { name: t0.title });
  return `<button type="button" class="${cls}" data-a="timerStart" data-id="${esc(t0.id)}" aria-label="${esc(label)}">${ic('play', 11)}</button>`;
}

/* D-04 (172-02 Task 3): the flagged note for a task whose timer the
   server reported as discarded-as-abandoned — a small flag beside the
   row's time metadata, chip pattern (no new grid track). */
export function timerAbandonedFlag(t0, opt = {}) {
  if (!taskFlaggedAbandoned(t0.id)) return '';
  const label = t('task.timerAbandoned');
  return `<span class="${opt.cls || 'meta-mini'}" role="img" data-tip="${esc(label)}" aria-label="${esc(label)}">${ic('flag', 11)}</span>`;
}
