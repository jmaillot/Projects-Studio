/* =====================================================================
   Phase 143 (D-21): the frozen time-tracking catalogue inventory.

   Wave-2 plans (01–04) build against this exact key list — the five
   locale catalogues were committed ahead of every consumer so parallel
   plans never edit the same files. Each entry maps a dotted key to its
   SORTED interpolation parameters ([] when the value is literal); the
   i18n-shell catalogue test asserts both the key set and the parameter
   set across en/fr/es/de/nl.

   Presets (15/30/60/120 minutes) render through fmtMinutes in every
   locale — there are deliberately NO preset keys. The time sheet's
   export headers (04) are intentionally English-neutral and are NOT
   catalogue keys; 04's failures reuse the existing err.export* keys
   listed in TIME_EXPORT_REUSED_KEYS.
   ===================================================================== */

export const TIME_KEYS = {
  /* 01 / 02 — the keyed server refusals (err.<code> translation contract) */
  'err.timeEntryMinutes': [],
  'err.timeEntryDate': [],
  'err.timeEntryNote': [],
  'err.timeEntryInvalid': [],
  'err.timeEntryForbidden': [],
  'err.timeEntryProjectArchived': [],

  /* 02 — the task drawer time section + the log-time popover */
  'page.field.logTime': [],
  'page.time.section': [],
  'page.time.total': ['total'],
  'page.time.entryBy': ['date', 'member'],
  'page.time.drawerEmpty': [],
  'page.time.deleteArm': [],
  'page.time.formerMember': [],
  'popover.logtime.title': [],
  'popover.logtime.editTitle': [],
  'popover.logtime.presets': [],
  'popover.logtime.custom': [],
  'popover.logtime.date': [],
  'popover.logtime.note': [],
  'popover.logtime.submit': [],
  'popover.logtime.update': [],
  'a11y.logTime': ['name'],
  'a11y.editTimeEntry': [],
  'a11y.deleteTimeEntry': [],
  'a11y.timeTotal': ['total'],

  /* 03 — the board/table time column + the activity verbs */
  'page.columns.time': [],
  'a11y.timeChip': ['name', 'total'],
  'act.verb.loggedTimeOn': [],
  'act.verb.editedTimeOn': [],
  'act.verb.removedTimeOn': [],
  'act.extra.timeSet': ['value'],

  /* 04 — the per-project time sheet */
  'page.project.tab.time': [],
  'page.time.title': [],
  'page.time.emptyTitle': [],
  'page.time.emptyBody': [],
  'page.time.export': [],
  'page.time.unlabeled': [],
  'page.time.col.task': [],
  'page.time.col.member': [],
  'page.time.col.date': [],
  'page.time.col.minutes': [],
  'page.time.col.label': [],
  'page.time.col.status': [],
  'page.time.col.note': [],
  'page.time.group.member': [],
  'page.time.group.label': [],
  'page.time.group.status': [],
  'page.time.group.multiLabelHint': [],
  'page.time.range.from': [],
  'page.time.range.to': [],
  'page.time.range.all': [],
  'page.time.range.invalid': [],
  'a11y.timeRange': [],
};

/* The preset ladder every locale renders through fmtMinutes (D-21). */
export const TIME_PRESET_MINUTES = [15, 30, 60, 120];

/* 04's time sheet export reuses the existing export-error keys instead of
   new duplicates — listed here so the sweep asserts their presence. */
export const TIME_EXPORT_REUSED_KEYS = [
  'err.exportInvalidRequest',
  'err.exportForbidden',
  'err.exportFailed',
];
