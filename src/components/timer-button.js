/* =====================================================================
   Phase 172 (172-02, TIMER-03, D-01/D-02) — the task-row timer control
   and its delegated handlers.
   =====================================================================
   Mirrors time-chip.js exactly (esc/t/ic imports, native button with
   the frozen delegated-action contract data-a + data-id + aria-label):
   the row control is a play button that STARTS the timer (or, while
   this session shows the task's timer as running, a stop button that
   stops it). D-02: the start control ALWAYS calls start — the server
   stops the running timer implicitly and starts the new task in one
   tx; the UI never asks and never confirms. The SPA is a thin layer
   over the server semantics (172-01): no local accumulation, no dialog.

   The handlers register on the shared delegated-action object A
   (webhooks-settings/subtasks precedent) so the click never leaves the
   events.js funnel. The running bar mounts through timer-bar.js. */

import { esc } from '../core/utils.js';
import { t, fmtMinutes } from '../core/i18n.js';
import { ic } from '../core/icons.js';
import { api } from '../core/api.js';
import { task } from '../core/store.js';
import { render } from '../shell/render.js';
import { toast } from '../ui/toast.js';
import { A } from '../actions/actions.js';
import { noteAbandoned, runningTimerTaskId, startTimerBar, stopTimerBar, taskFlaggedAbandoned } from './timer-bar.js';

export function timerButton(t0, opt = {}) {
  const running = runningTimerTaskId() === t0.id;
  const cls = opt.cls || 'meta-mini';
  if (running) {
    const label = t('a11y.timerStop');
    return `<button type="button" class="${cls}" data-a="timerStop" data-id="${esc(t0.id)}" aria-label="${esc(label)}">${ic('square', 11)}</button>`;
  }
  const label = t('a11y.timerStart', { name: esc(t0.title) });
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

A.timerStart = async el => {
  const r = await api.startTimer(el.dataset.id);
  if (!r.ok) return toast(r.error);
  const running = r.data?.timer || {};
  const tk = task(running.taskId);
  startTimerBar({ slug: api.workspace?.slug, taskId: running.taskId, title: tk?.title || running.taskId, startedAt: running.startedAt });
  toast(t('toast.timerStarted', { title: tk?.title || running.taskId }));
  render(); // flip the previous task's row button back to start
};

A.timerStop = async () => {
  const r = await api.stopTimer();
  if (!r.ok) return toast(r.error); // an over-cap refusal keeps the bar: the server preserved the row for the keep/discard decision
  const stopped = r.data?.timer || {};
  stopTimerBar();
  if (stopped.status === 'abandoned') noteAbandoned(stopped.taskId); // D-04: the discard answer flags the task
  toast(stopped.status === 'abandoned' ? t('toast.timerDiscarded') : t('toast.timerStopped', { duration: fmtMinutes(stopped.minutes || 1) }));
  render(); // flip the row button back to start
};
