/* =====================================================================
   Phase 143 (D-21): the frozen delegated-action contract for the time
   surfaces.

   The legacy i18n pin suites (i18n-shell, i18n-toast) assert static
   data-a site counts over the whole src tree. The time machines add ONLY
   this closed set of new data-a values, so both suites count sites
   through legacyActionSites(): the legacy count stays byte-stable while
   Wave 2 lands its markup, and any observed time id is proven (shell
   suite) to stay inside the frozen set. Wave 2 suites pin the new hooks
   at their actual sites.

   The drawer form uses data-submit="timeSubmit" and its inputs use
   data-in="timeDraft" / data-in="timeRange" (routed by
   src/actions/events.js) — deliberately NOT data-a, so the native submit
   button and the inputs never touch these counts.
   ===================================================================== */

export const TIME_ACTIONS = new Set([
  'timePop' /* the task-row/section time popover opener */,
  'timePreset' /* a preset-minutes chip inside the popover */,
  'timeDelete' /* the armed delete control on an entry row */,
  'timeDeleteCancel' /* the disarm escape beside the armed delete */,
  'timeOpenTask' /* the deep link from a time row to its task */,
  'timeRangeClear' /* the time-sheet date-range reset */,
  'timeExport' /* the time-sheet export CTA */,
  'timerStart' /* Phase 172 (172-02): the task-row timer start control (D-01/D-02 — the server auto-switches) */,
  'timerStop' /* Phase 172 (172-02): the running-row/bar timer stop control */,
  'timerKeep' /* Phase 172 (172-06): the over-cap refusal's keep-the-time button (CR-01) */,
  'timerDiscard' /* Phase 172 (172-06): the over-cap refusal's discard-the-time button (CR-01) */,
]);

/* Partition every data-a site in a source text into legacy ids and
   time-machine ids. */
export function splitActionSites(text) {
  const legacy = [];
  const time = [];
  for (const m of text.matchAll(/data-a="([^"]*)"/g)) {
    (TIME_ACTIONS.has(m[1]) ? time : legacy).push(m[1]);
  }
  return { legacy, time };
}

/* The legacy site count the existing pins assert — time-machine ids are
   excluded so Wave 2 markup never moves the legacy number. */
export function legacyActionSites(text) {
  return splitActionSites(text).legacy.length;
}
