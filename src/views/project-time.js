/* =====================================================================
   PROJECT TIME TAB — Phase 143 (143-04, D-08/D-09)
   =====================================================================
   The per-project time report: this project's OWN raw entries with an
   inclusive date filter and the member / label / status rollups. The
   rows come from the shared DOM-free model (core/project-time.js) —
   the exact rows the authorized XLSX export selects (Task 2, D-10),
   so the tab and the workbook can never drift.

   The transient range state is PROJECT-scoped workspace UI state on
   S.ui (never the document, never routing) and is shared by the
   report and the Download action through THIS module (commitTimeRange
   / timeRangeOf): an inverted draft flags `invalid`, keeps the last
   accepted bounds and keeps filtering with them (D-09).

   Rendering discipline (the page-wide rules): every label reads the
   catalogue at CALL time; durations go through fmtMinutes (D-11);
   dates render their calendar day through the ONE fmtDate funnel;
   every user-originated string escapes; the tab is READ-ONLY — no
   mutation controls exist here (logging lives on the task drawer).
   ===================================================================== */
import { esc, fmtDate } from '../core/utils.js';
import { t, fmtMinutes } from '../core/i18n.js';
import { ic } from '../core/icons.js';
import { LB, ST } from '../core/constants.js';
import { api } from '../core/api.js';
import { S, D, canManageProject, mem } from '../core/store.js';
import { empty } from '../ui/helpers.js';
import { parseTimeRange, selectProjectTimeRows, rollupTimeRows } from '../core/project-time.js';

/* ---------- the shared transient range state ---------- */

/* timeRangeOf(pid): the committed project-scoped bounds ('' = open).
   Created on first touch, so a fresh project starts at All time. */
export function timeRangeOf(pid) {
  const map = S.ui.timeRanges || (S.ui.timeRanges = {});
  if (!map[pid]) map[pid] = { from: '', to: '', invalid: false };
  return map[pid];
}

/* commitTimeRange(pid, draft): parse the draft through the shared model.
   Valid → the bounds commit (canonicaalized, '' for open) and the
   invalid flag clears. Invalid → the flag sets and the LAST accepted
   bounds survive untouched (D-09). The committed bounds drive both the
   report and the export body. */
export function commitTimeRange(pid, draft) {
  const st = timeRangeOf(pid);
  const parsed = parseTimeRange(draft);
  if (parsed.ok) {
    st.from = parsed.from || '';
    st.to = parsed.to || '';
    st.invalid = false;
  } else {
    st.invalid = true;
  }
  return st;
}

/* canDownloadTime(p): the ONE export gate (D-10/T-143-08) — server mode
   plus workspace member rank (a Guest who is also the project lead is
   still read-only) plus canManageProject. The report and the
   A.timeExport handler both read this predicate. */
export function canDownloadTime(p) {
  if (!api.enabled) return false;
  const role = mem(D().me)?.role;
  const memberPlus = role === 'Owner' || role === 'Admin' || role === 'Member';
  return memberPlus && canManageProject(p);
}

/* ---------- display mappers (catalogue lookups at render time) ---------- */

const statusName = id => (ST[id] ? ST[id].name : t('task.status.backlog'));
const labelName = id => (LB[id] ? LB[id].name : id);
const memberName = id => mem(id)?.name || t('page.time.formerMember');
const fmtDay = iso => {
  try {
    return fmtDate(iso);
  } catch {
    return iso;
  }
};

/* The Task cell: subtask rows attribute as "Task / node" (D-08). */
const rowTask = r => (r.isSubtask ? `${r.taskTitle} / ${r.nodeTitle}` : r.taskTitle);

const bucketRows = (pairs, nameOf) =>
  pairs
    .map(
      b => `<div class="row" style="justify-content:space-between;gap:8px;padding:3px 0;font-size:13px">
        <span class="trunc">${esc(nameOf(b.key))}</span><b class="num" style="font-weight:600">${fmtMinutes(b.minutes)}</b>
      </div>`,
    )
    .join('');

/* ---------- the report ---------- */

export function projTime(p) {
  const st = timeRangeOf(p.id);
  const range = parseTimeRange({ from: st.from, to: st.to });
  const rows = selectProjectTimeRows(D(), p.id, range);
  const roll = rollupTimeRows(rows);

  const invalidBar = st.invalid
    ? `<div class="badge" style="--b:var(--amber);color:var(--amber);margin-top:8px" role="alert">${ic('clock-alert', 12)}${esc(t('page.time.range.invalid'))}</div>`
    : '';

  const rangeBar = `<div class="row" style="gap:6px;flex-wrap:wrap;align-items:center;margin-top:10px">
      <label class="row" style="gap:4px;font-size:12.5px"><span class="muted">${esc(t('page.time.range.from'))}</span>
        <input type="date" class="input search-sm" data-in="timeRange" data-id="${p.id}" data-bound="from" value="${esc(st.from)}" aria-label="${esc(t('page.time.range.from'))}"></label>
      <label class="row" style="gap:4px;font-size:12.5px"><span class="muted">${esc(t('page.time.range.to'))}</span>
        <input type="date" class="input search-sm" data-in="timeRange" data-id="${p.id}" data-bound="to" value="${esc(st.to)}" aria-label="${esc(t('page.time.range.to'))}" aria-describedby="time-range-tip"></label>
      <button class="ibtn ibtn-sm" data-a="timeRangeClear" data-id="${p.id}" data-tip="${esc(t('page.time.range.all'))}" aria-label="${esc(t('a11y.timeRange'))}">${ic('x', 14)}</button>
      <span id="time-range-tip" class="sr">${esc(t('a11y.timeRange'))}</span>
      ${st.from || st.to ? '' : `<span class="badge">${esc(t('page.time.range.all'))}</span>`}
      ${canDownloadTime(p) ? `<button class="btn btn-secondary btn-sm" data-a="timeExport" data-id="${p.id}">${ic('download', 13)}${esc(t('page.time.export'))}</button>` : ''}
    </div>`;

  const head = `<div class="row" style="justify-content:space-between;align-items:baseline;gap:10px">
      <h2 style="font-size:19px">${esc(t('page.time.title'))}</h2>
      <span class="num" style="font-size:19px;font-weight:600" aria-label="${esc(t('a11y.timeTotal', { total: fmtMinutes(roll.total) }))}">${fmtMinutes(roll.total)}</span>
    </div>${rangeBar}${invalidBar}`;

  if (!rows.length) {
    return `<div class="page" style="max-width:900px;padding-top:18px">${head}${empty('timer', t('page.time.emptyTitle'), t('page.time.emptyBody'), '', 'sm')}</div>`;
  }

  const rollups = `<div class="row" style="gap:12px;margin:14px 0;align-items:stretch;flex-wrap:wrap">
      <section class="panel" style="flex:1;min-width:180px"><div class="panel-h"><h3 style="font-size:13px">${esc(t('page.time.group.member'))}</h3></div><div class="panel-b">${bucketRows(roll.byMember, memberName)}</div></section>
      <section class="panel" style="flex:1;min-width:180px"><div class="panel-h"><h3 style="font-size:13px">${esc(t('page.time.group.label'))}</h3></div><div class="panel-b">${
        roll.byLabel.length ? bucketRows(roll.byLabel, labelName) : ''
      }${roll.unlabeled ? `<div class="row" style="justify-content:space-between;gap:8px;padding:3px 0;font-size:13px"><span class="trunc">${esc(t('page.time.unlabeled'))}</span><b class="num" style="font-weight:600">${fmtMinutes(roll.unlabeled)}</b></div>` : ''}<div class="faint" style="font-size:11.5px;margin-top:6px">${esc(t('page.time.group.multiLabelHint'))}</div></div></section>
      <section class="panel" style="flex:1;min-width:180px"><div class="panel-h"><h3 style="font-size:13px">${esc(t('page.time.group.status'))}</h3></div><div class="panel-b">${bucketRows(roll.byStatus, statusName)}</div></section>
    </div>`;

  const cols = [
    t('page.time.col.task'),
    t('page.time.col.member'),
    t('page.time.col.date'),
    t('page.time.col.minutes'),
    t('page.time.col.label'),
    t('page.time.col.status'),
    t('page.time.col.note'),
  ];
  const list = `<div class="panel" style="overflow-x:auto"><table class="perm-t" style="min-width:720px"><thead><tr>${cols
    .map(h => `<th style="text-align:left">${esc(h)}</th>`)
    .join('')}</tr></thead><tbody>${rows
    .map(
      r => `<tr>
        <td class="trunc" style="text-align:left;max-width:280px">${esc(rowTask(r))}</td>
        <td style="text-align:left">${esc(memberName(r.memberId))}</td>
        <td style="text-align:left" class="num">${esc(fmtDay(r.date))}</td>
        <td style="text-align:left" class="num">${fmtMinutes(r.minutes)}</td>
        <td style="text-align:left">${
          r.labels.length
            ? r.labels.map(l => `<span class="badge">${esc(labelName(l))}</span>`).join(' ')
            : `<span class="faint">${esc(t('page.time.unlabeled'))}</span>`
        }</td>
        <td style="text-align:left">${esc(statusName(r.status))}</td>
        <td class="trunc" style="text-align:left;max-width:220px">${r.note ? esc(r.note) : '<span class="faint">—</span>'}</td>
      </tr>`,
    )
    .join('')}</tbody></table></div>`;

  return `<div class="page" style="max-width:1020px;padding-top:18px">${head}${rollups}${list}</div>`;
}
