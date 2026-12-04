/* =====================================================================
   Phase 143 (143-03) — the shared read-only time chip (D-19/D-20).
   =====================================================================
   ONE renderer for every positive-minutes trigger: the table Time
   column, the board card, the project list row and the compact list
   row. The total is THE shared rollup (subtree.effectiveMinutes, D-07)
   and the text is THE shared formatter (i18n.fmtMinutes, D-11) — a
   surface that needs a different total or a different duration format
   is a bug, not a variation.

   Zero renders NOTHING by default (D-19: "only when subtree minutes
   > 0"); the table passes { dash: true } for its house dash cell.
   A positive chip is a native <button type="button"> carrying the
   frozen delegated action contract

     data-a="timeOpenTask" data-id data-focus="time"

   — the innermost data-a wins the delegation (events.js resolves
   e.target.closest('[data-a]')), so the chip stays distinct from the
   surrounding openTask card/row and its saved focus key. Plan 02's
   drawer handler consumes data-focus="time" and focuses the Time
   section. The accessible name is a11y.timeChip with the task name and
   the formatted total (D-21); entries themselves are NEVER rendered
   here — only the aggregate (T-143-07, D-02). */

import { esc } from '../core/utils.js';
import { t, fmtMinutes } from '../core/i18n.js';
import { ic } from '../core/icons.js';
import { effectiveMinutes } from '../core/subtree.js';

export function timeChip(task, opt = {}) {
  const total = effectiveMinutes(task);
  if (!(total > 0)) return opt.dash ? '<span class="faint">—</span>' : '';
  const label = t('a11y.timeChip', { name: esc(task.title), total: fmtMinutes(total) });
  return `<button type="button" class="${opt.cls || ''}" data-a="timeOpenTask" data-id="${esc(task.id)}" data-focus="time" aria-label="${label}">${ic('timer', 12)}${esc(fmtMinutes(total))}</button>`;
}
