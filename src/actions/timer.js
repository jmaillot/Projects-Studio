/* =====================================================================
   ACTIONS · TIMER: the delegated start/stop handlers for the 172-02
   SPA timer surface.
   =====================================================================
   The actions/subtasks.js precedent (65-04): a sibling module that
   assigns onto the shared A object OUTSIDE actions.js, riding a
   pre-warmed lazy chunk from main.js — imported AFTER actions.js has
   fully evaluated, so the A-assignment never sees the TDZ (the eager
   view graph reaches timer-button.js through render/task-list while
   actions.js is still mid-evaluation; a component-side A-assignment
   would crash every suite that imports the graph — caught by the full
   suite, fixed here).

   D-01/D-02: the SPA is a thin layer over the 172-01 server
   semantics — start never asks (the server stops the running timer
   implicitly in the same tx), stop adopts the revision through the
   api.js call. D-04: a stop answered with status 'abandoned' flags
   the task for the row-level flagged note. */

import { t, fmtMinutes } from '../core/i18n.js';
import { api } from '../core/api.js';
import { mergeAck, task } from '../core/store.js';
import { render } from '../shell/render.js';
import { toast } from '../ui/toast.js';
import { A } from './actions.js';
import { noteAbandoned, startTimerBar, stopTimerBar } from '../components/timer-bar.js';

A.timerStart = async el => {
  const r = await api.startTimer(el.dataset.id);
  if (!r.ok) return toast(r.error);
  mergeAck(r.ack?.timeChanges || []); // 172-06 (CR-02): the switch-start ack lands in S.data before the next PUT
  const running = r.data?.timer || {};
  const tk = task(running.taskId);
  startTimerBar({ slug: api.workspace?.slug || '', taskId: running.taskId, title: tk?.title || running.taskId, startedAt: running.startedAt });
  toast(t('toast.timerStarted', { title: tk?.title || running.taskId }));
  render(); // flip the previous task's row button back to start
};

A.timerStop = async () => {
  const r = await api.stopTimer();
  if (!r.ok) return toast(r.error); // an over-cap refusal keeps the bar: the server preserved the row for the keep/discard decision
  mergeAck(r.ack?.timeChanges || []); // 172-06 (CR-02): the stop ack lands in S.data before the next PUT
  const stopped = r.data?.timer || {};
  stopTimerBar();
  if (stopped.status === 'abandoned') noteAbandoned(stopped.taskId); // D-04: the discard answer flags the task
  toast(stopped.status === 'abandoned' ? t('toast.timerDiscarded') : t('toast.timerStopped', { duration: fmtMinutes(stopped.minutes || 1) }));
  render(); // flip the row button back to start
};
