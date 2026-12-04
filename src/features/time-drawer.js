/* =====================================================================
   TIME DRAWER — Phase 143 (143-02) — the shared drawer Time surfaces.
   =====================================================================
   ONE module for everything the task drawer (and the subtask detail
   view inside it) renders for time tracking: the kv prop pill, the
   drawer Time section (own/admin entry rows + the shared rollup), and
   the log-time popover body. The delegated action ids are 01's frozen
   set (test/helpers/time-machine-pins.mjs): timePop / timePreset /
   timeDelete / timeDeleteCancel; the popover form is a NATIVE
   data-submit="timeSubmit" form with data-in="timeDraft" inputs —
   deliberately never data-a (the pin suites count literal sites).

   Module discipline mirrors src/core/subtree.js: DOM-free exports
   (pure markup/string helpers over store state), no side effects, and
   no import back into overlays/* — drawer.js and popovers.js import
   THIS module, never the reverse. All display text reads the frozen
   catalogue inventory (D-21); presets render through the ONE shared
   fmtMinutes formatter (D-11). */
import { esc, fmtDate, uid } from '../core/utils.js';
/* Markup helpers here take the task as `t`, so the catalogue lookup is imported under an alias. */
import { t as tMsg, fmtMinutes } from '../core/i18n.js';
import { ic } from '../core/icons.js';
import { S, D, me, mem, proj, projTeams, memberTeams, currentSlug, task } from '../core/store.js';
import { api } from '../core/api.js';
import { ownMinutes, effectiveMinutes, descendantsOf } from '../core/subtree.js';
import { isTimeDate } from '../core/time-entry-policy.js';
import { localParts } from '../../tz.js';

/* The preset ladder (D-04): 15m / 30m / 1h / 2h — labels come from
   fmtMinutes in every locale; there are no preset keys. */
export const TIME_PRESETS = [15, 30, 60, 120];

/* The permission tier ladder — byte-identical to server.js PROJECT_PERMS
   (pinned in test/perm-drift.test.mjs; modals.js PERMS is the UI twin).
   The client mirror is COSMETIC only (Phase 102 D-08 light pre-checks):
   the server seam decides what actually merges. */
const TIME_PERMS = ['Can view', 'Can comment', 'Can edit', 'Full access'];

/* The actor's "today" (D-16): the STORED member tz through the ONE
   localParts funnel — the same engine due dates use. */
export const timeTodayFor = () => localParts(me()?.tz).date;

/* A time-only mirror of server.js projectPermFor: best direct/team tier,
   member default only when on the access list or a linked team (see ≠
   write). The client does not export a general content-edit mirror. */
function timeProjectPerm(p, memberId, teams, role) {
  if (!p) return 'Can view';
  if (role === 'owner' || role === 'admin') return 'Full access';
  if (memberId && p.lead === memberId) return 'Full access';
  const rank = v => {
    const i = TIME_PERMS.indexOf(v);
    return i === -1 ? -1 : i;
  };
  const perms = p.perms && typeof p.perms === 'object' ? p.perms : {};
  let best = rank(perms[memberId]);
  const pt = projTeams(p);
  for (const tid of teams || []) if (pt.includes(tid)) best = Math.max(best, rank(perms['team:' + tid]));
  if (best === -1) {
    const onAccessList = Array.isArray(p.members) && p.members.includes(memberId);
    const onLinkedTeam = pt.some(x => (teams || []).includes(x));
    if (!onAccessList && !onLinkedTeam) return 'Can view';
    return role === 'viewer' ? 'Can comment' : 'Can edit';
  }
  return TIME_PERMS[best];
}

/* Cosmetic access for one task's drawer Time surfaces (T-143-05): the
   viewer rank sees totals only; the member rank needs ≥ Can edit on the
   project and a non-archived container to log (D-02/D-15); admin+ (D-01)
   may correct any entry — archived projects included, as the server
   allows. Local (demo) mode never logs client-only time. */
export function timeAccess(t) {
  const p = proj(t?.project);
  const m = me();
  const role = String(api.workspace?.role || m?.role || '').toLowerCase();
  const admin = role === 'owner' || role === 'admin';
  const viewer = role === 'viewer' || role === 'guest';
  const archived = p?.archived === true;
  const canWrite = TIME_PERMS.indexOf(timeProjectPerm(p, m?.id || null, memberTeams(m), role)) >= TIME_PERMS.indexOf('Can edit');
  return {
    role,
    admin,
    viewer,
    archived,
    canLog: api.enabled && !viewer && canWrite && (!archived || admin),
    canEditAll: api.enabled && admin,
  };
}

/* The actor's member id — the doc mirror wins when the api seam has none. */
const myMemberId = () => api.memberId || D().me;

/* A subtask node's subtree-inclusive total: its own entries plus every
   child chaining to it in the same flat array — the SAME ownMinutes
   arithmetic effectiveMinutes uses for the root, never a second
   definition (D-07 double-count discipline: entries of ONE node set). */
export function subtaskEffectiveMinutes(t, s) {
  let total = ownMinutes(s);
  for (const d of descendantsOf(Array.isArray(t?.subtasks) ? t.subtasks : [], s?.id)) total += ownMinutes(d);
  return total;
}

/* The staged delete key (D-18): workspace + task + subtask + entry, so
   an armed confirm can never leak across contexts. */
export const timeArmKey = (taskId, subtaskId, entryId) => ({ ws: currentSlug(), task: taskId, subtask: subtaskId || null, entry: entryId });
export const timeArmMatch = (arm, key) =>
  !!arm && !!key && arm.ws === key.ws && arm.task === key.task && (arm.subtask || null) === (key.subtask || null) && arm.entry === key.entry;

/* Resolve one drawer time target: the task plus the node (root or flat
   subtask) its entries live on. Checklist launch from any depth uses the
   root task id plus the flat subtask id (data-id/data-sid). */
export function timeTarget(taskId, subtaskId = null) {
  const tk = task(taskId);
  if (!tk) return null;
  const node = subtaskId ? (tk.subtasks || []).find(s => s?.id === subtaskId) : tk;
  return node ? { task: tk, node } : null;
}

/* Build the popover draft for one target (D-05/D-17): an existing entry
   pre-fills minutes/date/note and keeps its id (edit); a fresh log
   mints its stable id ONCE per draft — resubmits and rerenders reuse
   it, so the server never sees one draft under two identities. */
export function timeDraftOpen(taskId, subtaskId = null, entryId = null) {
  const r = timeTarget(taskId, subtaskId);
  if (!r) return null;
  const entry = entryId ? (Array.isArray(r.node.timeEntries) ? r.node.timeEntries : []).find(e => e?.id === entryId) : null;
  if (entryId && !entry) return null;
  return {
    task: r.task.id,
    subtask: subtaskId || null,
    entry: entryId || null,
    edit: !!entry,
    id: entry ? entry.id : uid('e'),
    minutes: entry ? String(entry.minutes) : '',
    date: entry ? entry.date : timeTodayFor(),
    note: entry ? entry.note || '' : '',
  };
}

/* The light client pre-checks (Phase 102 D-08 precedent / D-14): the same
   bounds the server enforces, keyed with the same frozen codes. Returns
   null when the draft is submittable. */
export function timeDraftError(d, today = timeTodayFor()) {
  const minutes = Number(d?.minutes);
  if (!Number.isInteger(minutes) || minutes < 1 || minutes > 1440) return 'timeEntryMinutes';
  if (!isTimeDate(d?.date) || d.date > today) return 'timeEntryDate';
  if (typeof d?.note !== 'string' || d.note.length > 500) return 'timeEntryNote';
  return null;
}

/* ---------- markup ---------- */

/* The kv prop pill (D-03): the Log-time affordance lives ONLY in the
   drawer. Without the write surface the pill degrades to an honest
   read-only total (viewer / local mode) — never a dead button. */
export function timePillHtml(t, acc = timeAccess(t)) {
  const total = effectiveMinutes(t);
  if (!acc.canLog)
    return `<span class="pillbtn ${total > 0 ? '' : 'empty'}" style="cursor:default" aria-label="${esc(tMsg('a11y.timeTotal', { total: fmtMinutes(total) }))}">${ic('timer', 13)}${esc(fmtMinutes(total))}</span>`;
  return `<button class="pillbtn ${total > 0 ? '' : 'empty'}" data-a="timePop" data-pop="logtime" data-id="${esc(t.id)}" aria-label="${esc(tMsg('a11y.logTime', { name: t.title }))}">${ic('timer', 13)}${esc(total > 0 ? fmtMinutes(total) : tMsg('page.field.logTime'))}</button>`;
}

/* One entry row (T-143-05): members read their OWN rows, admins read
   every permitted row with attribution; everything is escaped text. */
function timeEntryRowHtml(t, s, e, acc) {
  const own = e.memberId === myMemberId();
  if (!own && !acc.admin) return '';
  const name = e.memberId ? mem(e.memberId)?.name || tMsg('page.time.formerMember') : tMsg('page.time.formerMember');
  const coords = ` data-id="${esc(t.id)}"${s ? ` data-sid="${esc(s.id)}"` : ''} data-e="${esc(e.id)}"`;
  const canTouch = own ? acc.canLog || acc.admin : acc.canEditAll;
  const armed = timeArmMatch(S.ui.timeArm, timeArmKey(t.id, s?.id || null, e.id));
  const controls = !canTouch
    ? ''
    : armed
      ? `<span class="row" style="gap:4px;align-items:center"><span class="faint" style="font-size:11.5px">${esc(tMsg('page.time.deleteArm'))}</span><button class="ibtn ibtn-xs" data-a="timeDelete"${coords} aria-label="${esc(tMsg('a11y.deleteTimeEntry'))}" style="color:var(--red)">${ic('trash-2', 12)}</button><button class="ibtn ibtn-xs" data-a="timeDeleteCancel"${coords} aria-label="${esc(tMsg('common.cancel'))}">${ic('x', 12)}</button></span>`
      : `<span class="row" style="gap:2px"><button class="ibtn ibtn-xs" data-a="timePop" data-pop="logtime"${coords} aria-label="${esc(tMsg('a11y.editTimeEntry'))}">${ic('pencil', 12)}</button><button class="ibtn ibtn-xs" data-a="timeDelete"${coords} aria-label="${esc(tMsg('a11y.deleteTimeEntry'))}">${ic('trash-2', 12)}</button></span>`;
  return `<div class="trow" style="display:flex;gap:8px;align-items:flex-start;padding:5px 0;border-bottom:1px solid var(--border)">
    <div class="grow" style="min-width:0">
      <div class="row" style="gap:6px"><span class="trunc" style="font-weight:500">${esc(name)}</span><span class="sp"></span><span class="num faint" style="font-size:12px">${esc(fmtMinutes(e.minutes))}</span></div>
      <div class="faint" style="font-size:11.5px">${esc(tMsg('page.time.entryBy', { member: name, date: fmtDate(e.date, true) }))}${e.note ? ` · <span class="trunc">${esc(e.note)}</span>` : ''}</div>
    </div>${controls}
  </div>`;
}

/* The drawer Time section (D-03/D-07): the shared rollup line, the
   permitted entry rows and the write controls. The root section carries
   data-drawer-section="time" tabindex="-1" — the one-shot focus target
   the time chip consumes (D-20; the subtask view carries it too, one
   section is ever in the DOM). */
export function timeSectionHtml(t, opt = {}) {
  const s = opt.subtask || null;
  const acc = opt.access || timeAccess(t);
  const node = s || t;
  const total = s ? subtaskEffectiveMinutes(t, s) : effectiveMinutes(t);
  const entries = Array.isArray(node.timeEntries) ? node.timeEntries : [];
  const rows = entries.map(e => timeEntryRowHtml(t, s, e, acc)).join('');
  const pill = acc.canLog
    ? `<button class="btn btn-sm btn-ghost" data-a="timePop" data-pop="logtime" data-id="${esc(t.id)}"${s ? ` data-sid="${esc(s.id)}"` : ''}>${ic('timer', 13)}${esc(tMsg('page.field.logTime'))}</button>`
    : '';
  return `<div class="dsec" data-drawer-section="time" tabindex="-1" aria-label="${esc(tMsg('page.time.section'))}">
    <div class="dsec-h"><h3>${esc(tMsg('page.time.section'))}</h3><div class="acts">${pill}</div></div>
    <div class="row" style="gap:6px;align-items:center;margin:0 0 6px" aria-label="${esc(tMsg('a11y.timeTotal', { total: fmtMinutes(total) }))}"><span class="faint" style="font-size:12px">${esc(tMsg('page.time.total', { total: fmtMinutes(total) }))}</span></div>
    ${rows || `<p class="faint" style="font-size:12.5px;margin:6px 0">${esc(tMsg('page.time.drawerEmpty'))}</p>`}
  </div>`;
}

/* The log-time popover body (D-04): presets + custom + date + note in
   ONE native form — Enter and the pointer submit once through the same
   data-submit seam; the submit button never carries data-a. Actor-date
   default and max come from the member tz (D-16). */
export function logtimeHtml(p) {
  const d = S.ui.timeDraft;
  if (!d || p?.type !== 'logtime') return '';
  const edit = !!d.edit;
  const today = timeTodayFor();
  const mins = String(d.minutes ?? '');
  const pressed = v => Number(mins) === v;
  const field = (label, inner) =>
    `<label style="display:flex;flex-direction:column;gap:3px;padding:5px 8px;font-size:12px"><span class="faint">${esc(label)}</span>${inner}</label>`;
  return `<form data-submit="timeSubmit">
    <div class="mh">${esc(tMsg(edit ? 'popover.logtime.editTitle' : 'popover.logtime.title'))}</div>
    <div class="faint" style="font-size:11.5px;padding:0 8px 4px">${esc(tMsg('popover.logtime.presets'))}</div>
    <div class="row" style="gap:4px;padding:0 8px 4px;flex-wrap:wrap">${TIME_PRESETS.map(
      v =>
        `<button type="button" class="badge" data-a="timePreset" data-v="${v}" aria-pressed="${pressed(v)}" style="cursor:pointer">${esc(fmtMinutes(v))}</button>`,
    ).join('')}</div>
    <div class="msep"></div>
    ${field(
      tMsg('popover.logtime.custom'),
      `<input class="inline-in" type="number" min="1" max="1440" step="1" inputmode="numeric" data-in="timeDraft" data-k="minutes" value="${esc(mins)}" aria-label="${esc(tMsg('popover.logtime.custom'))}">`,
    )}
    ${field(
      tMsg('popover.logtime.date'),
      `<input class="inline-in" type="date" data-in="timeDraft" data-k="date" value="${esc(d.date || '')}" max="${today}" aria-label="${esc(tMsg('popover.logtime.date'))}">`,
    )}
    ${field(
      tMsg('popover.logtime.note'),
      `<input class="inline-in" type="text" maxlength="500" data-in="timeDraft" data-k="note" value="${esc(d.note || '')}" aria-label="${esc(tMsg('popover.logtime.note'))}">`,
    )}
    <div style="padding:6px 8px 8px"><button class="btn btn-primary btn-sm" type="submit" style="width:100%">${esc(tMsg(edit ? 'popover.logtime.update' : 'popover.logtime.submit'))}</button></div>
  </form>`;
}
