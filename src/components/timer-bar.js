/* =====================================================================
   Phase 172 (172-02, TIMER-04, D-01) — the running-timer bar.
   =====================================================================
   A slim bar docked at the bottom of the workspace view: task name +
   elapsed, derived from the SERVER-issued started_at on every tick —
   never accumulated from ticks (T-172-06: there is no stored counter
   to forge, and a hidden period cannot drift the readout). One
   text-node update per second; render() is never called from the tick.
   The element lives on document.body (outside #app) so a shell
   re-render cannot wipe it. The interval + visibilitychange listener
   follow the startAwaitPoll/stopAwaitPoll module discipline
   (actions.js:4148-4192): module-level timer/handler pair, symmetric
   start/stop exports, removeEventListener teardown, visible-tab-only
   ticks (WSG-10 shape) — the next visible tick re-derives from
   started_at, so nothing accumulates while hidden.

   The bar is WORKSPACE-SCOPED (SC4): it is keyed to the slug it started
   in; a tick that finds a different workspace (or the auth view) tears
   it down. The route-change teardown call site is go() in
   src/shell/render.js — the bar never leaks an interval past
   navigation. D-02: startTimerBar remounts (stop-then-start) —
   switching tasks replaces the bar, never stacks a second one. */

import { esc } from '../core/utils.js';
import { t, fmtMinutes } from '../core/i18n.js';
import { ic } from '../core/icons.js';
import { D, S, task } from '../core/store.js';

let barTimer = null;
let barVisibleHandler = null;
let barEl = null;
let barTextNode = null;
let barStartedAt = 0;
let barSlug = '';
let barTaskId = '';

/* D-04 (172-02 Task 3): session-scoped registry of task ids whose timer
   the server reported as 'abandoned' (the 172-01 stop-with-discard
   payload — status 'abandoned'). The flagged note reads this registry;
   boot-sweep abandons have no client surface in 172-01 (no timer-state
   GET), so only timer-payload-reported abandons register here. */
const abandonedTasks = new Set();
export const noteAbandoned = taskId => {
  if (taskId) abandonedTasks.add(taskId);
};
export const taskFlaggedAbandoned = taskId => abandonedTasks.has(taskId);

/* 172-07 (WR-03): remove one id immediately (a successful new start on that
   task). This mirrors, LOCALLY and on the click, the server-side retirement
   the same start's tx performs (172-04 Task 2 step 3 flips the task's own
   'abandoned' rows to 'retired') — the flag is gone on the click, not only
   at the next hydrate. */
export const clearAbandoned = taskId => {
  abandonedTasks.delete(taskId);
};

/* 172-07 (TIMER-03/WR-03): the workspace-entry hydrate — the 172-04 GET's
   { running, abandoned } payload lands here.
   RECONCILE, never accumulate: the registry is rebuilt from the server's
   authoritative list (present ids added, absent ids dropped), so a
   windowed/pruned server list cannot leave a stale flag. An explicit
   discard in this session can still add between hydrates via noteAbandoned.
   COHERENCE — a reconcile can never undo a clear: the server retires a
   task's 'abandoned' rows inside that task's next successful start (172-04
   Task 2 step 3), so clearAbandoned() at the start's 200 is the immediate
   local mirror of a retirement that ALREADY happened server-side; by the
   time the next hydrate runs, the GET's list no longer names that id, and
   re-deriving the set from it yields the same cleared state. The reconcile
   is not a second opinion — it is the same fact arriving later. */
export function hydrateTimerState(state = {}) {
  /* Total for every body the api layer can hand it (172-10 IN-03): call()
     returns data=null on an empty or non-JSON 200, so no argument, a partial
     object and null are all legal. A null body is treated as "nothing open":
     it reconciles the registry to empty and mounts nothing, instead of
     throwing a TypeError that hydrateTimer's catch would swallow — which
     silently stopped the reconcile. */
  const { running, abandoned } = state || {};
  const next = new Set();
  for (const id of abandoned || []) if (id) next.add(id);
  abandonedTasks.clear();
  for (const id of next) abandonedTasks.add(id);
  if (running?.taskId) {
    /* already showing THIS task's timer at THIS server epoch: do nothing — a
       remount would reset the interval for no visible change (D-01).
       172-10 (IN-01): the compare also covers barStartedAt — a hydrate that
       reports the same task with a NEW started_at (a server-side restart)
       falls through to startTimerBar, which stops and remounts (D-02), so
       the elapsed readout re-derives from the server's current epoch instead
       of keeping a stale one until a full remount. Number() coercion is
       deliberate: the GET sends a number, but a string form must not defeat
       the equality check and force a needless remount on every hydrate. */
    if (runningTimerTaskId() === running.taskId && barStartedAt === Number(running.startedAt)) return;
    startTimerBar({ slug: D().ws?.url || '', taskId: running.taskId, title: task(running.taskId)?.title || running.taskId, startedAt: running.startedAt });
  } else if (runningTimerTaskId()) {
    /* the just-hydrated state says nothing is open but this session still
       shows a bar — a server-side stop elsewhere ended the timer: end it
       locally too (a no-op hydrate of the same running task never reaches
       here, so the bar's own interval is untouched). */
    stopTimerBar();
  }
}

/* The task id whose timer this session is showing as running — the row
   button reads it to flip start/stop. Empty when no bar is live. */
export const runningTimerTaskId = () => (barTimer ? barTaskId : '');

const barTick = () => {
  if (document.hidden) return; // visible-tab only (WSG-10 shape): a hidden period costs nothing, the next visible tick re-derives from started_at
  if (S.ui.auth || D().ws?.url !== barSlug) return stopTimerBar(); // workspace-scoped (SC4): a different workspace's view never keeps the bar (the store keeps the slug in ws.url — actions.js:3638)
  if (!barTextNode) return stopTimerBar();
  barTextNode.nodeValue = fmtMinutes(Math.max(1, Math.round((Date.now() - barStartedAt) / 60000)));
};

export function stopTimerBar() {
  if (barTimer) {
    clearInterval(barTimer);
    barTimer = null;
  }
  if (barVisibleHandler) {
    document.removeEventListener('visibilitychange', barVisibleHandler);
    barVisibleHandler = null;
  }
  if (barEl) {
    barEl.remove();
    barEl = null;
    barTextNode = null;
  }
  barTaskId = '';
}

export function startTimerBar({ slug, taskId, title, startedAt }) {
  stopTimerBar(); // D-02: a switch remounts the bar for the new task — never two bars
  barSlug = slug || '';
  barTaskId = taskId;
  barStartedAt = Number(startedAt) || Date.now();
  barEl = document.createElement('div');
  barEl.className = 'timerbar';
  barEl.setAttribute('role', 'timer');
  barEl.setAttribute('aria-label', t('a11y.timerBar', { name: title }));
  /* Shell-token styling, docked bottom (D-01): no new CSS file, no grid
     track — the bar floats over the workspace view's bottom edge. */
  barEl.style.cssText =
    'position:fixed;bottom:0;left:50%;transform:translateX(-50%);z-index:60;display:inline-flex;align-items:center;gap:8px;padding:6px 14px;background:var(--surface);border:1px solid var(--border);border-bottom:none;border-radius:10px 10px 0 0;box-shadow:0 -4px 16px rgba(0,0,0,.12);font-size:12px;color:var(--text)';
  barEl.innerHTML = `<span style="display:inline-flex;color:var(--accent)">${ic('timer', 13)}</span><span style="font-weight:500;max-width:280px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(title)}</span><span class="tb-elapsed"></span><button type="button" class="ibtn ibtn-sm" data-a="timerStop" data-id="${esc(taskId)}" aria-label="${t('a11y.timerStop')}">${ic('square', 12)}</button>`;
  /* ONE text node is the only thing the tick touches (D-01). */
  barTextNode = document.createTextNode(fmtMinutes(Math.max(1, Math.round((Date.now() - barStartedAt) / 60000))));
  barEl.querySelector('.tb-elapsed').appendChild(barTextNode);
  document.body.appendChild(barEl);
  barTimer = setInterval(barTick, 1000);
  barVisibleHandler = () => {
    if (!document.hidden) barTick();
  };
  document.addEventListener('visibilitychange', barVisibleHandler);
  barTick(); // guard-first immediate tick: the elapsed readout never starts blank
}
