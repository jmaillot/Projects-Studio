/* =====================================================================
   TIME ENTRY POLICY — Phase 143 (143-01) — pure, DOM-free rules.
   =====================================================================
   The one shared definition of time-entry shape, validation and
   diffing, consumed by the server funnel (mergeClientDoc seam) and,
   from Wave 2, by the client's light pre-checks (Phase 102 D-08
   precedent). Module discipline mirrors src/core/subtree.js: no
   Node-only imports, no side effects, no state. The single non-std
   import is tz.js — itself zero-dependency and pure — because "today"
   resolves through the ONE localParts funnel (Phase 44, D-16: the
   per-actor member tz; the shared workspace-tz model was deleted).

   Canonical stored row (143-01 T1):
     { id, memberId, minutes, date, note, created, updated }
   - id: a bounded opaque safe token (1–64 ASCII letters/digits/_/-);
   - memberId: STAMPED from authenticated membership on writes, never
     taken from an incoming row (T-143-02); kept verbatim on reads so
     departed-member attribution survives;
   - minutes: integer 1–1440 (D-14: the 24h cap);
   - date: 'YYYY-MM-DD', a real Gregorian calendar day, never in the
     actor's future (D-14/D-16);
   - note: string ≤ 500 chars, '' the canonical default (D-14);
   - created/updated: server-clock epoch ms.
   ===================================================================== */
import { localParts } from '../../tz.js';

/* The id contract: 1–64 ASCII letters, digits, underscore, hyphen. */
export const TIME_ID_RE = /^[A-Za-z0-9_-]{1,64}$/;

export const TIME_MIN_MINUTES = 1;
export const TIME_MAX_MINUTES = 1440; /* D-14: the 24h cap */
export const TIME_NOTE_MAX = 500; /* D-14 */

/* The keyed refusal codes (frozen locale inventory, D-21). */
export const TIME_ERR = {
  minutes: 'timeEntryMinutes',
  date: 'timeEntryDate',
  note: 'timeEntryNote',
  invalid: 'timeEntryInvalid',
  forbidden: 'timeEntryForbidden',
  archived: 'timeEntryProjectArchived',
};

/* The calendar predicate (Pitfall 4): 'YYYY-MM-DD' shape via regex,
   then real Gregorian month/day ranges including the leap-day rule.
   Pure shape/calendar validity — never compares against today. */
export function isTimeDate(v) {
  if (typeof v !== 'string') return false;
  const m = v.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return false;
  const y = Number(m[1]);
  const mo = Number(m[2]);
  const d = Number(m[3]);
  if (mo < 1 || mo > 12 || d < 1) return false;
  const feb = mo === 2 ? (y % 4 === 0 && (y % 100 !== 0 || y % 400 === 0) ? 29 : 28) : null;
  const max = feb ?? [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][mo - 1];
  return d <= max;
}

/* The actor's "today" (D-16): localParts over the STORED member tz —
   an empty/unknown tz resolves to Europe/Paris inside the funnel.
   `nowMs` is injectable so tests can stand on either side of a
   midnight boundary deterministically. */
export function timeToday(tz, nowMs) {
  return localParts(tz, nowMs !== undefined ? new Date(nowMs) : undefined).date;
}

/* Field validation for one authorized entry write (D-14). Returns
   null when all three authored fields are valid, else the keyed
   refusal code. `today` is the precomputed actor-tz today string (see
   timeToday) so a whole PUT validates against ONE clock reading. */
export function validateTimeFields(row, today) {
  const { minutes, date, note } = row || {};
  if (!Number.isInteger(minutes) || minutes < TIME_MIN_MINUTES || minutes > TIME_MAX_MINUTES) return TIME_ERR.minutes;
  if (!isTimeDate(date) || date > today) return TIME_ERR.date;
  if (note !== undefined && (typeof note !== 'string' || note.length > TIME_NOTE_MAX)) return TIME_ERR.note;
  return null;
}

/* A supplied id is kept only when it is a safe token; anything else
   returns null and the caller mints (never store an unsafe id). */
export function safeTimeId(v) {
  return typeof v === 'string' && TIME_ID_RE.test(v) ? v : null;
}

/* Canonicalize one accepted NEW entry. actorId and stamp are
   authoritative server inputs (authenticated membership + server
   clock) — the incoming row never carries identity or metadata
   (T-143-02). Only minutes/date/note are accepted from the payload. */
export function canonicalTimeEntry(row, actorId, stamp) {
  return {
    id: safeTimeId(row?.id) || null /* caller mints when null */,
    memberId: actorId,
    minutes: row.minutes,
    date: row.date,
    note: row.note === undefined ? '' : row.note,
    created: stamp,
    updated: stamp,
  };
}

/* The tolerant read projection (143-01 T1): "missing means empty".
   Runs on every docForClient AFTER flat subtask normalization. Rules:
   - a missing/non-array field is left absent (means empty; consumers
     read through ownMinutes) — never materialized onto every node;
   - malformed rows are dropped wholesale, the read NEVER fails;
   - known fields are whitelisted onto a fresh row object (entry rows
     are ours — only the CONTAINING task/subtask objects must never be
     rebuilt, the whitelist trap);
   - a historical date is never compared against the reader's today;
   - departed-member attribution (memberId) survives verbatim. */
export function healTimeEntriesForRead(node) {
  if (!node || typeof node !== 'object' || !('timeEntries' in node)) return;
  if (!Array.isArray(node.timeEntries)) {
    delete node.timeEntries; /* wrong shape is not data */
    return;
  }
  const kept = [];
  for (const row of node.timeEntries) {
    if (!row || typeof row !== 'object' || Array.isArray(row)) continue;
    const id = safeTimeId(row.id);
    if (!id) continue; /* malformed row */
    if (!Number.isInteger(row.minutes) || row.minutes < TIME_MIN_MINUTES || row.minutes > TIME_MAX_MINUTES) continue;
    if (!isTimeDate(row.date)) continue;
    kept.push({
      id,
      memberId: typeof row.memberId === 'string' && row.memberId ? row.memberId : null,
      minutes: row.minutes,
      date: row.date,
      note: typeof row.note === 'string' && row.note.length <= TIME_NOTE_MAX ? row.note : '',
      created: Number.isFinite(row.created) ? row.created : null,
      updated: Number.isFinite(row.updated) ? row.updated : null,
    });
  }
  node.timeEntries = kept;
}

/* =====================================================================
   Phase 143 (143-01 T2) — the canonical per-node entry diff.
   =====================================================================
   The ONE definition of "what did this PUT change" for one node's
   timeEntries (a task root or a flat subtask). Clock, trusted actor id
   and rank arrive as INPUTS (the server owns identity — T-143-02);
   the policy owns only arithmetic and decisions. D-01/D-02 live here:
   members touch their OWN rows; admin+ (isAdmin input) touches any;
   foreign mutations below admin are HELD byte-identical at PER-ENTRY
   granularity while valid own changes on the same node still land
   (never a whole-PUT 403, the 53-01 funnel doctrine).

   Rules (143-01 T2):
   - incoming undefined           → preserve (missing never deletes);
   - incoming not an array        → preserve (wrong shape is not an
     implicit delete);
   - a row whose safe id matches a stored row is an edit (or a no-op
     when only metadata differs — the client echoes stored rows on
     every PUT and must not churn audit);
   - ownership is checked BEFORE validating a foreign mutation's
     contents — held foreign junk is held, never a 400 for a row the
     actor may not even read;
   - an omitted stored row is a deletion request — held when foreign
     below admin, removed otherwise;
   - a row with a duplicated NEW safe id is ambiguous → keyed 400
     (never a second entry under one identity);
   - new logs without an attributed member are refused (scoped
     timeEntryForbidden) — identity is never fabricated;
   - metadata stamped on edits: created keeps the stored instant,
     updated takes the stamp, memberId keeps the STORED author (an
     admin correction never re-attributes the entry).
   - appendOnly (Phase 144, D-144-3): the MCP log_time opt-in. Accepts
     exactly ONE authored row with NO id, runs the same add/hold/actor
     checks and canonicalization, and preserves every stored row
     verbatim in original order — Pass 2's delete-on-omission never
     applies. Default callers are unchanged.

   Returns:
   - { kind: 'absent' } | { kind: 'invalid-shape' }   → preserve, no-op;
   - { ok: false, code }                              → keyed 400;
   - { ok: true, rows, changes, refusals }
       rows     — the final canonical array (stored order + additions);
       changes  — [{ kind: 'logged'|'edited'|'removed', id, minutes,
                    entry }] (entry null for a removal; minutes is the
                    stored value for a removal);
       refusals — [{ code: 'timeEntryForbidden', id }] per held foreign
                    change; the caller adds the project/task/subtask
                    coordinates.
   ===================================================================== */ /* A row is a NO-OP when the authored triple (minutes, date, note) equals
   the stored row — metadata (created/updated/memberId) never counts. */
function timeEntryEqual(storedRow, incomingRow) {
  return (
    storedRow.minutes === incomingRow.minutes &&
    storedRow.date === incomingRow.date &&
    (storedRow.note ?? '') === (typeof incomingRow.note === 'string' ? incomingRow.note : '')
  );
}

export function diffTimeEntries({ prev, incoming, actorId, isAdmin, today, stamp, mint, requireActor = true, holdCode = null, appendOnly = false }) {
  if (incoming === undefined) return { kind: 'absent' };
  if (!Array.isArray(incoming)) return { kind: 'invalid-shape' };
  /* [Phase 144, D-144-3] Append-only mode — the MCP log_time singleton:
     exactly ONE authored row carrying NO id (an id here would be an edit
     or a delete, which MCP must never do). The same add/hold/actor checks
     and canonicalization run below; the difference is ONLY what happens
     to the stored rows: originals are preserved verbatim, in original
     order — Pass 2's "omitted row = delete request" never applies. */
  if (appendOnly && (incoming.length !== 1 || !incoming[0] || typeof incoming[0] !== 'object' || Array.isArray(incoming[0]) || safeTimeId(incoming[0].id))) {
    return { ok: false, code: TIME_ERR.invalid };
  }
  const prevRows = Array.isArray(prev) ? prev : [];
  const rows = [];
  const changes = [];
  const refusals = [];
  /* holdCode (Phase 143 D-15): when the caller pre-declares the node
     held (archived project), EVERY mutation — own or foreign — is held
     byte-identical and reported under the caller's scoped code instead
     of timeEntryForbidden. */
  const held = foreign => holdCode !== null || (foreign && !isAdmin);
  const refusalCode = () => (holdCode !== null ? holdCode : TIME_ERR.forbidden);
  const prevById = new Map(prevRows.filter(e => e && typeof e === 'object' && typeof e.id === 'string').map(e => [e.id, e]));
  const keyed = code => ({ ok: false, code });
  const seenNew = new Set();
  const seenStored = new Set();
  /* Pass 1: incoming rows — no-ops, edits, additions, holds, errors. */
  for (const row of incoming) {
    if (!row || typeof row !== 'object' || Array.isArray(row)) return keyed(TIME_ERR.invalid);
    const rid = safeTimeId(row.id);
    const storedRow = rid ? prevById.get(rid) : undefined;
    if (storedRow) {
      if (seenStored.has(rid)) return keyed(TIME_ERR.invalid); /* ambiguous: one stored id offered twice */
      seenStored.add(rid);
      const foreign = storedRow.memberId !== actorId;
      if (timeEntryEqual(storedRow, row)) {
        rows.push({ ...storedRow }); /* metadata-only diff or exact echo — no-op */
        continue;
      }
      if (held(foreign)) {
        rows.push({ ...storedRow }); /* held byte-identical, per entry */
        refusals.push({ code: refusalCode(), id: storedRow.id });
        continue;
      }
      const bad = validateTimeFields(row, today);
      if (bad) return keyed(bad);
      const edited = {
        id: storedRow.id,
        memberId: storedRow.memberId /* attribution is stored — admin correction never re-authors */,
        minutes: row.minutes,
        date: row.date,
        note: row.note === undefined ? '' : row.note,
        created: storedRow.created,
        updated: stamp,
      };
      rows.push(edited);
      changes.push({ kind: 'edited', id: edited.id, minutes: edited.minutes, entry: edited });
      continue;
    }
    /* An addition (new safe id or no id). Duplicate new identities are
       ambiguous — refuse, never mint two rows under one id. */
    if (rid && seenNew.has(rid)) return keyed(TIME_ERR.invalid);
    if (rid) seenNew.add(rid);
    if (holdCode !== null) {
      refusals.push({ code: holdCode, id: rid || null }); /* held additions are reported, never minted */
      continue;
    }
    if (requireActor && !actorId) {
      refusals.push({ code: TIME_ERR.forbidden, id: rid || null });
      continue;
    }
    const bad = validateTimeFields(row, today);
    if (bad) return keyed(bad);
    const canon = canonicalTimeEntry(row, actorId, stamp);
    canon.id = canon.id || (typeof mint === 'function' ? mint() : null);
    if (!canon.id) return keyed(TIME_ERR.invalid);
    rows.push(canon);
    changes.push({ kind: 'logged', id: canon.id, minutes: canon.minutes, entry: canon });
  }
  /* Pass 2: omitted stored rows — deletion requests. Append-only mode
     NEVER deletes: the originals ride verbatim (original order) ahead of
     the minted addition, and a held/refused append changes nothing. */
  if (appendOnly) {
    const addition = changes.find(c => c.kind === 'logged');
    const rowsOut = prevRows.map(r => (r && typeof r === 'object' ? { ...r } : r));
    if (addition) rowsOut.push({ ...addition.entry });
    return { ok: true, rows: rowsOut, changes, refusals };
  }
  const offered = new Set(rows.map(r => r.id));
  for (const storedRow of prevRows) {
    if (!storedRow || typeof storedRow !== 'object' || typeof storedRow.id !== 'string') continue;
    if (offered.has(storedRow.id)) continue;
    const foreign = storedRow.memberId !== actorId;
    if (held(foreign)) {
      rows.push({ ...storedRow }); /* held */
      refusals.push({ code: refusalCode(), id: storedRow.id });
      continue;
    }
    changes.push({ kind: 'removed', id: storedRow.id, minutes: storedRow.minutes, entry: null });
  }
  return { ok: true, rows, changes, refusals };
}

/* Whether a stored node (task or subtask) carries any entries — the
   structural-deletion guard's input. Tolerant: junk rows don't count. */
export function nodeHasTime(node) {
  if (!node || typeof node !== 'object') return false;
  if (Array.isArray(node.timeEntries) && node.timeEntries.some(e => e && typeof e === 'object' && typeof e.id === 'string')) return true;
  return Array.isArray(node.subtasks) && node.subtasks.some(s => Array.isArray(s?.timeEntries) && s.timeEntries.some(e => e && typeof e === 'object'));
}

/* The entries of a stored node's WHOLE subtree (root + flat subtasks) —
   the structural-removal audit reads this. Each result carries the
   subtask coordinate ({ subtaskId, entry }) so the ack channel can
   point at where the erased time lived. */
export function subtreeTimeEntries(node) {
  const out = [];
  if (!node || typeof node !== 'object') return out;
  if (Array.isArray(node.timeEntries)) {
    for (const e of node.timeEntries) if (e && typeof e === 'object' && typeof e.id === 'string') out.push({ subtaskId: null, entry: e });
  }
  if (Array.isArray(node.subtasks)) {
    for (const s of node.subtasks) {
      if (!Array.isArray(s?.timeEntries)) continue;
      for (const e of s.timeEntries) if (e && typeof e === 'object' && typeof e.id === 'string') out.push({ subtaskId: s.id || null, entry: e });
    }
  }
  return out;
}
