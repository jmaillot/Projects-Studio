# Phase 120 — 120-01 SUMMARY

**Completed:** 2026-11-29
**Requirements:** PK-01 (captured), PK-02 (reimplemented), PK-03 (zero server diff)

## What changed

| File | Change |
|---|---|
| `src/features/team-pick.js` | list container `.col` → `.panel`; rows → `.opt.pk` with a `.selbox` at the left, icon, truncating name |
| `src/features/assignee-pick.js` | same container + rows, plus the reference's right-hand muted column (the member's teams) |
| `src/styles/components.css` | new `.selbox` (+`.on`) and `.opt.pk` block (+ hover/hl/focus, `.on`, `.off`, `b`, `.r`, `+` divider) |
| `.planning/phases/120-picker-design-rework/*` | the design contract (`120-CONTEXT.md`), this plan + summary, 3 screenshots |

## The contract that was applied

Captured from the team-edit member list (`reference-team-members.png`):

1. one bordered panel around the whole list (`.panel`), not per-row cards;
2. compact ~36px full-width rows, hairline `--divider` separators, no per-row radius;
3. a 15px selection box at the far left, accent fill + white check when on;
4. then identity (icon/avatar → name), then the right-aligned muted metadata;
5. hover/highlight is a `--surface-2` row fill, never a border or shadow.

## Decisions

- **`.selbox` is a decorative span, not an `<input>`.** The rows are `<button>`
  (`role="option"` / `role="checkbox"`) because the click delegation and the team
  picker's keyboard contract (`aria-activedescendant`, `.hl`) are built on them; a
  nested input inside a button is invalid HTML and unreachable. The aria state stays on
  the row, the box is `aria-hidden="true"`.
- **Two cascade guards were required.** `auth.css` owns `.opt` and would otherwise paint
  `.opt span` (the box) `--text-3` and `.opt.on .i` (the check) `--accent` — an
  accent-on-accent invisible check. `.opt.pk .selbox { color: var(--on-accent) }` plus
  `.opt.pk .selbox .i { color: inherit }` pin it; verified by computed style in both
  themes (`rgb(255,255,255)` light / `rgb(18,19,28)` dark).
- **`.opt.pk.off`** was added because the cap-blocked assignee rows carried `.off` +
  `aria-disabled` with no styling — they looked selectable. Now 0.45 opacity,
  `cursor: not-allowed`.
- The reference's right-hand column was reused only where the data exists (the
  assignee's teams); the team picker rows stop after the name.

## Verification

- **browse** on the real app (`http://127.0.0.1:5173`):
  - team picker: filter (`eng` → 1 row), ArrowDown/Enter → chip added and query cleared
    while the input keeps focus, click → toggle, Escape → close;
  - assignee picker: two rows toggled → two chips, `.selbox.on` + `aria-checked=true`;
  - at `ASSIGNEE_CAP` (5): the 2 remaining rows are `.off`, `aria-disabled=true`,
    opacity 0.45, and the cap alert is visible;
  - dark theme: box `rgb(142,154,243)` with `rgb(18,19,28)` check — the `--on-accent`
    pair of the dark palette;
  - screenshots: `after-team-pick.png`, `after-assignee-pick.png`.
- `npx eslint` on the 3 JS files → clean.
- `npx prettier --check` on the 4 touched files → clean.
- `npm run i18n:scan` → `0 literals, 0 pending, 0 unlisted, 0 stale, 0 unresolved, 0 placeholder-mismatch, 0 dead`.
- `node --test test/team-pick-client.test.mjs` → 9/9. `test/i18n-shell.test.mjs` +
  `test/i18n-toast.test.mjs` → 26/26 (pins `data-a 635 / data-v 94` net-zero).
- `npm test` → see the run log in the commit body; the restore-lock family is the known
  transient (isolated re-run of `test/restore-overwrite.test.mjs` → 24/24).
- `git diff --stat` → no `server/` file touched (PK-03).

## Not done (out of scope, by design)

- The team-edit member list itself is the reference — untouched.
- Template picker boxes, icon/colour swatches, export format boxes already are
  boxed-selection surfaces — untouched.
- The governance role picker (`govPickerList`) is a `.srow` listbox with an outline
  selection; it was not designated by the owner in this pass.
