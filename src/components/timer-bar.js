/* =====================================================================
   Phase 172 (172-02, TIMER-04, D-01) — the running-timer bar.
   =====================================================================
   A slim bar docked at the bottom of the workspace view: task name +
   elapsed, derived from the SERVER-issued started_at on every tick —
   never accumulated from ticks (T-172-06: there is no stored counter
   to forge). One text-node update per second; render() is never called
   from the tick. The element lives on document.body (outside #app) so
   a shell re-render cannot wipe it. D-02: startTimerBar remounts
   (stop-then-start) — switching tasks replaces the bar, never stacks
   a second one.

   (172-02 Task 2 hardens this bar to the full D-01 discipline —
   visible-tab-only ticks with a symmetric visibilitychange pair,
   route-change teardown through go(), and workspace scoping — pinned
   by test/time-timer-client.test.mjs.) */

import { esc } from '../core/utils.js';
import { t, fmtMinutes } from '../core/i18n.js';
import { ic } from '../core/icons.js';

let barTimer = null;
let barEl = null;
let barTextNode = null;
let barStartedAt = 0;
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

/* The task id whose timer this session is showing as running — the row
   button reads it to flip start/stop. Empty when no bar is live. */
export const runningTimerTaskId = () => (barTimer ? barTaskId : '');

const barTick = () => {
  if (!barTextNode) return stopTimerBar();
  barTextNode.nodeValue = fmtMinutes(Math.max(1, Math.round((Date.now() - barStartedAt) / 60000)));
};

export function stopTimerBar() {
  if (barTimer) {
    clearInterval(barTimer);
    barTimer = null;
  }
  if (barEl) {
    barEl.remove();
    barEl = null;
    barTextNode = null;
  }
  barTaskId = '';
}

export function startTimerBar({ taskId, title, startedAt }) {
  stopTimerBar(); // D-02: a switch remounts the bar for the new task — never two bars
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
  barTick(); // the elapsed readout never starts blank
}
