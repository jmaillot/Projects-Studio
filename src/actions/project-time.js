/* =====================================================================
   ACTIONS · PROJECT TIME — Phase 143 (143-04, D-08/D-09/D-10)
   =====================================================================
   The delegated handlers of the read-only project Time tab. The only
   new delegated ids are the FROZEN Wave-2 set timeRangeClear /
   timeExport (data-a) and timeRange (data-in — test/helpers/
   time-machine-pins.mjs). State lives in the project-scoped S.ui map
   owned by the view module, so a handler is a pure state transition +
   render — the handlers never touch the document and never change
   routing. timeExport re-checks the CURRENT workspace/project and the
   ONE gate predicate before it sends, and carries only the committed
   range (D-10).
   ===================================================================== */
import { S, D, proj } from '../core/store.js';
import { t } from '../core/i18n.js';
import { toast } from '../ui/toast.js';
import { download, saveBlob } from '../core/download.js';
import { render } from '../shell/render.js';
import { A, IN } from './actions.js';
import { canDownloadTime, commitTimeRange, timeRangeOf } from '../views/project-time.js';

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

/* A.timeExport (D-10): download the SAME filtered rows as XLSX. The
   gate re-runs at click time against the CURRENT membership (a role
   change between render and click cannot slip through), the body
   carries ONLY the committed range, and failures toast keyed. */
A.timeExport = async el => {
  const pid = el.dataset.id;
  const p = proj(pid);
  if (!p || !canDownloadTime(p)) return;
  const st = timeRangeOf(pid);
  if (st.invalid) return toast(t('page.time.range.invalid'), { kind: 'err' });
  const body = {};
  if (st.from) body.from = st.from;
  if (st.to) body.to = st.to;
  const r = await download(`/api/workspaces/${encodeURIComponent(D().ws.url)}/projects/${pid}/time-export`, body);
  if (!r.ok) return toast(r.error || t('err.exportFailed'), { kind: 'err' });
  saveBlob(r.blob, r.filename);
};
