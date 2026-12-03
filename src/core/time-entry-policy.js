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

/* Canonicalize one accepted NEW entry. `actorId` and `stamp` are
   authoritative server inputs (authenticated membership + server
   clock) — the incoming row never carries identity or metadata
   (T-143-02). Only minutes/date/note are accepted from the payload. */
export function canonicalTimeEntry(row, actorId, stamp) {
  return {
    id: safeTimeId(row?.id) || null, /* caller mints when null */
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
