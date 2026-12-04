/* =====================================================================
   PROJECT TIME MODEL — Phase 143 (143-04, D-08/D-09)
   =====================================================================
   The one DOM-free, dependency-light selection model for a project's
   logged time, shared VERBATIM by the SPA Time tab (D-08) and the
   server's time-export route (D-10). Module discipline mirrors
   src/core/subtree.js and src/core/time-entry-policy.js: no DOM
   access, no state, plain comparators only (never localeCompare) so
   ordering is byte-identical across hosts. The single non-std import
   is the 143-01 policy — the SAME isTimeDate the write seam validates
   with, so a row the tab can read is a row the export can read.

   Aggregation discipline (the subtree.js warning, kept here as law):
   this model iterates RAW timeEntries only. It never composes
   effectiveMinutes across nodes — a parent's and a child's entries are
   separate rows, so any subtree-total composition would double-count.

   Canonical row shape (one per canonical raw entry):
     { id, taskId, taskTitle, nodeTitle, isSubtask, memberId,
       minutes, date, note, labels, status }
   - labels/status ride the ROOT task (D-08: subtask rows attribute to
     their task's current labels and status);
   - labels is a fresh array — mutating a row can never touch the doc.
   ===================================================================== */
import { isTimeDate, TIME_MIN_MINUTES, TIME_MAX_MINUTES } from './time-entry-policy.js';

/* parseTimeRange({from,to}) → { ok:true, from, to } with ''/null/undefined
   canonicaalized to null (open bound), or { ok:false } when a bound is
   malformed or the bounds are inverted. ISO day strings compare
   lexically, so 'from > to' is a plain string compare — no Date, no
   timezone (D-09: the calendar day never shifts). Fresh objects every
   call: callers may hold a parsed range without aliasing surprises. */
export function parseTimeRange({ from, to } = {}) {
  const canon = v => (v === undefined || v === null || v === '' ? null : isTimeDate(v) ? v : undefined);
  const f = canon(from);
  const t = canon(to);
  if (f === undefined || t === undefined) return { ok: false, from: null, to: null };
  if (f && t && f > t) return { ok: false, from: null, to: null };
  return { ok: true, from: f, to: t };
}

/* A canonical raw entry: minutes 1–1440 (D-14), a real calendar day.
   The write seam stores only canonical rows; this re-check keeps the
   read side honest against hand-migrated docs. */
function isCanonicalEntry(e) {
  return (
    !!e &&
    typeof e === 'object' &&
    Number.isInteger(e.minutes) &&
    e.minutes >= TIME_MIN_MINUTES &&
    e.minutes <= TIME_MAX_MINUTES &&
    isTimeDate(e.date)
  );
}

/* selectProjectTimeRows(data, projectId, range):
   the project's eligible tasks (non-archived — the tasksOf semantics)
   flattened to ONE row per canonical raw entry, date-descending with a
   deterministic id tiebreak. `range` may be a parseTimeRange result or
   the raw {from,to} draft; an invalid range selects nothing. */
export function selectProjectTimeRows(data, projectId, range) {
  const r = range && typeof range === 'object' && 'ok' in range ? range : parseTimeRange(range);
  if (!r.ok) return [];
  const tasks = (Array.isArray(data?.tasks) ? data.tasks : []).filter(
    x => x && typeof x === 'object' && x.project === projectId && !x.archived,
  );
  const rows = [];
  for (const task of tasks) {
    const labels = (Array.isArray(task.labels) ? task.labels : []).filter(l => typeof l === 'string');
    const status = typeof task.status === 'string' ? task.status : '';
    const taskTitle = typeof task.title === 'string' ? task.title : '';
    /* the root node first, then the FLAT subtask array (subtree.js shape:
       every descendant, at any depth, is an entry of task.subtasks) */
    const nodes = [{ node: task, isSubtask: false }];
    if (Array.isArray(task.subtasks)) {
      for (const s of task.subtasks) if (s && typeof s === 'object') nodes.push({ node: s, isSubtask: true });
    }
    for (const { node, isSubtask } of nodes) {
      if (!Array.isArray(node.timeEntries)) continue;
      for (const e of node.timeEntries) {
        if (!isCanonicalEntry(e)) continue;
        if (r.from && e.date < r.from) continue;
        if (r.to && e.date > r.to) continue;
        rows.push({
          id: typeof e.id === 'string' ? e.id : '',
          taskId: task.id,
          taskTitle,
          nodeTitle: typeof node.title === 'string' ? node.title : '',
          isSubtask,
          memberId: typeof e.memberId === 'string' ? e.memberId : '',
          minutes: e.minutes,
          date: e.date,
          note: typeof e.note === 'string' ? e.note : '',
          labels: [...labels],
          status,
        });
      }
    }
  }
  /* date descending, id ascending as the tiebreak — plain compares only */
  rows.sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  return rows;
}

/* rollupTimeRows(rows): the three reconciling buckets over the ALREADY
   filtered rows. Label buckets OVERLAP by design — a row contributes
   once per DISTINCT label (the multiLabelHint tells the user) — so the
   label buckets close on the total only together with the unlabeled
   sum. Member and status buckets each reconcile to the total exactly.
   Buckets are [key, minutes] pairs sorted minutes-desc, key-asc —
   deterministic in every locale. */
export function rollupTimeRows(rows) {
  const total = rows.reduce((a, r) => a + r.minutes, 0);
  const bucket = (map, key, minutes) => {
    if (!map.has(key)) map.set(key, 0);
    map.set(key, map.get(key) + minutes);
  };
  const byMember = new Map();
  const byStatus = new Map();
  const byLabel = new Map();
  let unlabeled = 0;
  for (const row of rows) {
    bucket(byMember, row.memberId, row.minutes);
    bucket(byStatus, row.status, row.minutes);
    const labels = [...new Set(row.labels)];
    if (labels.length) for (const l of labels) bucket(byLabel, l, row.minutes);
    else unlabeled += row.minutes;
  }
  const toPairs = map =>
    [...map.entries()]
      .map(([key, minutes]) => ({ key, minutes }))
      .sort((a, b) => b.minutes - a.minutes || (a.key < b.key ? -1 : a.key > b.key ? 1 : 0));
  return { total, byMember: toPairs(byMember), byStatus: toPairs(byStatus), byLabel: toPairs(byLabel), unlabeled };
}
