/* =====================================================================
   ACTIONS · PROJECT TIME — Phase 143 (143-04, D-08/D-09)
   =====================================================================
   The delegated handlers of the read-only project Time tab. The only
   new delegated ids are the FROZEN Wave-2 pair timeRangeClear /
   timeRange (data-a / data-in — test/helpers/time-machine-pins.mjs);
   Task 2 adds the frozen timeExport action to this same module. State
   lives in the project-scoped S.ui map owned by the view module, so a
   handler is a pure state transition + render — the handlers never
   touch the document and never change routing.
   ===================================================================== */
import { S } from '../core/store.js';
import { render } from '../shell/render.js';
import { A, IN } from './actions.js';
import { commitTimeRange, timeRangeOf } from '../views/project-time.js';

/* IN.timeRange: a date bound committed its value. The other bound
   rides the committed state; the pair parses through the shared model.
   An inverted/malformed pair keeps the last accepted bounds and flags
   invalid (D-09) — the renderer shows page.time.range.invalid. */
IN.timeRange = el => {
  const pid = el.dataset.id;
  if (!pid) return;
  const st = timeRangeOf(pid);
  const bound = el.dataset.bound === 'to' ? 'to' : 'from';
  commitTimeRange(pid, { from: bound === 'from' ? el.value : st.from, to: bound === 'to' ? el.value : st.to });
  render();
};

/* A.timeRangeClear: back to All time — both bounds open, invalid flag
   cleared, scoped to THIS project only. */
A.timeRangeClear = el => {
  const pid = el.dataset.id;
  if (!pid) return;
  timeRangeOf(pid);
  S.ui.timeRanges[pid] = { from: '', to: '', invalid: false };
  render();
};
