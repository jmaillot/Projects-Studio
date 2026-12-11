/* =====================================================================
   TIME ACK — Phase 172 (172-06, T-172-18/T-172-23) — the cycle-free
   ack-merge leaf.
   =====================================================================
   The one place the server's timer/commit ack `timeChanges` are merged
   into the client document. The stop/switch ack and the mergeClientDoc
   commit ack share the Phase 143 wire shape
     { task, subtask, id, entry, activity }
   and the merge discipline: the ack row REPLACES the local row
   identity (a draft id disappears — the server's created/updated/
   minted-id authority wins), a re-merge with the same entry id is
   idempotent (replace in place, never duplicate), and the
   server-generated activity is deduped by id and unshifted
   newest-first (verbatim commitTimeEntry ordering — the client never
   logActs time, D-12).

   LEAF DISCIPLINE (T-172-23): this module imports NOTHING. store.js
   imports api.js (which owns fetch-dependent code), so api.js must
   never import store.js — a cycle would leave mergeTimeAck undefined
   at first call on a load-order unlucky boot. The leaf is importable
   by store.js, by api.js consumers, and by plain node tests without
   dragging any of that graph in. Mutation is synchronous and shallow
   (the injected doc/taskNode nodes are mutated in place) — no push,
   no persistence: the caller owns scheduling.
   ===================================================================== */

/**
 * Merge server ack `timeChanges` into the injected document nodes.
 *
 * @param {Array<{task: string, subtask: string|null, id: string, entry: object|null, activity: object}|*>} changes
 * @param {{ doc: object, taskNode: (taskId: string, subtaskId: string|null) => object|null, targetId?: string }} host
 *        doc      — the workspace document (its `activity` array absorbs ack activities)
 *        taskNode — resolves the target task/subtask node for one change
 *        targetId — the LOCAL row identity to replace (a draft id); when a
 *                   row with that id exists it is replaced by `ch.entry`,
 *                   exactly commitTimeEntry's draft-id replacement. Omitted
 *                   on the ack-adoption path, which matches by `ch.entry.id`.
 * @returns {{ rows: number, activities: number }} mutation counts for assertion
 */
export function mergeTimeAck(changes, { doc, taskNode, targetId } = {}) {
  const list = Array.isArray(changes) ? changes : [];
  let rows = 0;
  const acts = [];
  for (const ch of list) {
    if (!ch || typeof ch !== 'object') continue;
    const node = typeof taskNode === 'function' ? taskNode(ch.task, ch.subtask || null) : null;
    if (node) {
      if (ch.entry && ch.entry.id) {
        if (!Array.isArray(node.timeEntries)) node.timeEntries = [];
        /* Replace by the caller's target identity first (the draft id),
           else by the entry's own id — the re-merge is idempotent: the
           now-present ack row matches its own id and is replaced in
           place, never pushed beside itself. */
        let i = targetId !== undefined && targetId !== null ? node.timeEntries.findIndex(e => e?.id === targetId) : -1;
        if (i < 0) i = node.timeEntries.findIndex(e => e?.id === ch.entry.id);
        if (i >= 0) node.timeEntries[i] = ch.entry;
        else node.timeEntries.push(ch.entry);
        rows++;
      } else if (!ch.entry) {
        /* An entry:null change confirms a removal — drop the row by the
           caller's target identity when supplied, else by the ack id. */
        const rid = targetId !== undefined && targetId !== null ? targetId : ch.id;
        if (Array.isArray(node.timeEntries) && rid !== undefined && rid !== null) {
          const i = node.timeEntries.findIndex(e => e?.id === rid);
          if (i >= 0) {
            node.timeEntries.splice(i, 1);
            rows++;
          }
        }
      }
    }
    /* 172-10 (IN-02, T-172-32): the old `doc.activity?.some(...)` guarded only
       null/undefined — any other truthy non-array (a string, an object) threw
       a TypeError out of a leaf the SPA calls on every stop ack, losing the
       ack. The guard tolerates a non-array doc.activity; the junk value is
       normalized at the EXISTING site below, only when an activity is actually
       appended. Deliberately NOT the review's hoisted
       `if (!Array.isArray(doc.activity)) doc.activity = [];`: hoisting would
       materialize `activity: []` on a doc that never had the key, growing the
       doc shape on a no-activity merge. */
    if (ch.activity?.id && doc && (!Array.isArray(doc.activity) || !doc.activity.some(a => a?.id === ch.activity.id))) acts.push(ch.activity);
  }
  if (acts.length && doc) {
    if (!Array.isArray(doc.activity)) doc.activity = [];
    doc.activity.unshift(...acts.reverse()); /* server prepends newest-first */
  }
  return { rows, activities: acts.length };
}
