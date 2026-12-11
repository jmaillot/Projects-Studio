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
   the task for the row-level flagged note.
   172-06: every success merges the ack's timeChanges into S.data
   before the next PUT (CR-02 / T-172-18); an over-cap refusal
   (400 timerOverCap carrying `decision`) surfaces an explicit
   keep/discard modal that retries with the exact decision (CR-01 /
   T-172-19); every plain failure ends the bar honestly (WR-02) and
   a stop with no written entry never claims a duration (WR-06). */

import { t, fmtMinutes } from '../core/i18n.js';
import { esc } from '../core/utils.js';
import { api } from '../core/api.js';
import { mergeAck, task } from '../core/store.js';
import { render } from '../shell/render.js';
import { toast } from '../ui/toast.js';
import { closeModal, openModal } from '../overlays/modals.js';
import { A } from './actions.js';
import { clearAbandoned, hydrateTimerState, noteAbandoned, runningTimerTaskId, startTimerBar, stopTimerBar } from '../components/timer-bar.js';

/* The over-cap decision holder (CR-01): the delegated handlers receive no
   arguments (events.js passes only the element), so `decide` parks the
   retry closure + the abandon-registration id here and
   A.timerKeep/A.timerDiscard read it back. */
let pendingRetry = null;

/* WR-06: the honest stop toast — a duration ONLY when an entry was
   actually written for the stopped task (the ack carries it); a stop
   whose task left the doc toasts neutrally, never a claimed duration. */
const stopToast = (stopped, ackChanges) => {
  if (stopped.status === 'abandoned') return t('toast.timerDiscarded'); // D-04: the discard answer
  const wroteEntry = (ackChanges || []).some(ch => ch?.entry && (!stopped.taskId || ch.task === stopped.taskId));
  return wroteEntry ? t('toast.timerStopped', { duration: fmtMinutes(stopped.minutes || 1) }) : t('toast.timerStoppedNoTime');
};

/* The over-cap keep/discard modal (CR-01). The refusal payload is
   fail(res, 400, 'timerOverCap', msg, { timer, minutes, decision }) —
   the RUNNING task A lives at r.data.timer.taskId (r.data.taskId is
   UNDEFINED on that shape); `minutes` is the wire name (the internal
   field is spanMinutes) with a belt-and-braces fallback so the body
   renders a duration, never `undefined`. The body carries NO cancel
   control: the per-open-modal scrim already renders the closeModal
   action (drawer.js), so a body cancel would be redundant AND a new
   legacy data-a occurrence that bumps the frozen 634 count.
   `switchAbandonedA` is the PRE-switch running task id for an over-cap
   switch refusal — the success body of a switch carries only the NEW
   task B, so A is captured at A.timerStart entry. */
const decide = (r, retry, switchAbandonedA = null) => {
  pendingRetry = { retry, abandonedA: r.data?.timer?.taskId || switchAbandonedA || null };
  const minutes = Number.isFinite(r.data?.minutes) ? r.data.minutes : r.data?.spanMinutes;
  const body =
    `<div class="modal-h"><h2>${esc(t('modal.timerOverCap.title'))}</h2></div>` +
    `<div class="modal-b"><p class="hint">${esc(t('modal.timerOverCap.body', { duration: fmtMinutes(minutes ?? 1) }))}</p></div>` +
    `<div class="modal-f"><span class="sp"></span><button class="btn btn-secondary" data-a="timerDiscard">${esc(t('act.timerDiscard'))}</button><button class="btn btn-primary" data-a="timerKeep">${esc(t('act.timerKeep'))}</button></div>`;
  openModal({ type: 'custom', cls: 'sm', render: () => body });
};

/* INTENTIONAL EDGE (INFO — do NOT "fix"): a keep/discard retry re-posts
   the stop against the SAME running timer row; if the row dropped under
   the cap between the refusal and the retry (the sweep, or time
   passing), this is a NORMAL stop — the server logs the ordinary
   (uncapped) span and 200s. The 172-04 discard guard refuses only a
   sub-cap DISCARD; a sub-cap keep is a plain stop and must stay one
   (no sub-cap keep refusal exists, and none must be added). */
const retryStop = async decision => {
  const r = await api.stopTimer(decision);
  if (!r.ok) return toast(r.error); // the refusal repeats — the bar state is unchanged, never a silent loop
  mergeAck(r.ack?.timeChanges || []); // CR-02: the retry's ack lands in S.data too
  const stopped = r.data?.timer || {};
  stopTimerBar();
  if (stopped.status === 'abandoned') noteAbandoned(stopped.taskId); // D-04: the discard answer flags the RUNNING task A
  toast(stopToast(stopped, r.ack?.timeChanges));
  render();
};

/* The switch retry STARTS the REQUESTED task B — the id travels through
   this closure (bound at A.timerStart from the clicked button), never
   re-read from a response. `abandonedA` is the pre-switch running task:
   on a discard ok, A is flagged — never B, and never r.data.taskId
   (undefined on the refusal shape). */
const retrySwitch = (requestedId, abandonedA) => async decision => {
  const r = await api.startTimer(requestedId, decision);
  if (!r.ok) return toast(r.error);
  mergeAck(r.ack?.timeChanges || []); // CR-02: the switch writes the previous span server-side — its ack lands in S.data too
  if (decision === 'discard' && abandonedA) noteAbandoned(abandonedA); // D-04/CR-01: A's id is not in the success body (it carries only B)
  const running = r.data?.timer || {};
  clearAbandoned(running.taskId); // 172-07: the starting task's own 'abandoned' rows retired server-side by this start (172-04 Task 2 step 3) — mirror locally, same as A.timerStart
  const tk = task(running.taskId);
  startTimerBar({ slug: api.workspace?.slug || '', taskId: running.taskId, title: tk?.title || running.taskId, startedAt: running.startedAt });
  toast(t('toast.timerStarted', { title: tk?.title || running.taskId }));
  render();
};

/* 172-07 (TIMER-03/WR-03): the workspace-entry hydrate — read the 172-04
   timer-state GET and hand its { running, abandoned } to the bar module
   (running bar mounts/ends; the abandoned registry RECONCILES to the
   server list). TIMER-04 boundary: a failed read (offline, 500) is SILENT —
   the hydrate must never break workspace entry. Read-only: never a whole-doc
   push, no race with the debounced save (a no-op hydrate of the same running
   task never remounts the bar). */
export async function hydrateTimer() {
  try {
    const r = await api.timerState();
    if (r.ok) hydrateTimerState(r.data);
  } catch {
    /* offline / 500: workspace entry proceeds without a hydrated timer */
  }
}

A.timerStart = async el => {
  const requestedId = el.dataset.id;
  const preSwitchA = runningTimerTaskId(); // capture BEFORE the call: a discard must flag the PRE-switch running task A, never the new task B
  const r = await api.startTimer(requestedId);
  if (!r.ok) {
    if (r.data?.decision) return decide(r, retrySwitch(requestedId, preSwitchA)); // over-cap switch refusal (CR-01)
    return toast(r.error);
  }
  mergeAck(r.ack?.timeChanges || []); // 172-06 (CR-02): the switch-start ack lands in S.data before the next PUT
  const running = r.data?.timer || {};
  clearAbandoned(running.taskId); // 172-07 (WR-03): this start's tx retired the task's 'abandoned' rows server-side (172-04 Task 2 step 3) — mirror locally on the click; the next hydrate re-derives the same cleared set
  const tk = task(running.taskId);
  startTimerBar({ slug: api.workspace?.slug || '', taskId: running.taskId, title: tk?.title || running.taskId, startedAt: running.startedAt });
  toast(t('toast.timerStarted', { title: tk?.title || running.taskId }));
  render(); // flip the previous task's row button back to start
};

A.timerStop = async () => {
  const r = await api.stopTimer();
  if (!r.ok) {
    if (r.data?.decision) return decide(r, retryStop); // over-cap stop refusal (CR-01): the bar stays — the server preserved the row for the keep/discard choice
    // WR-02: 409 timerNotRunning/timerConflict is a keyed refusal — end the bar honestly, never a phantom ticking bar
    stopTimerBar();
    return toast(r.error);
  }
  mergeAck(r.ack?.timeChanges || []); // 172-06 (CR-02): the stop ack lands in S.data before the next PUT
  const stopped = r.data?.timer || {};
  stopTimerBar();
  if (stopped.status === 'abandoned') noteAbandoned(stopped.taskId); // D-04: the discard answer flags the task
  toast(stopToast(stopped, r.ack?.timeChanges));
  render(); // flip the row button back to start
};

A.timerKeep = () => {
  const p = pendingRetry;
  pendingRetry = null;
  closeModal();
  p?.retry('keep');
};

A.timerDiscard = () => {
  const p = pendingRetry;
  pendingRetry = null;
  closeModal();
  p?.retry('discard');
};
