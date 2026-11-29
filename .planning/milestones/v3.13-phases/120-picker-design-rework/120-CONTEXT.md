# Phase 120 — Picker Design Rework: the design contract (PK-01)

**Captured:** 2026-11-29, via `browse` on the real app (dev server `http://127.0.0.1:5173`,
workspace demo), after the owner said "j'aime bien le picker, avec les box de sélection".

The reference the owner pointed at is the **team-edit member list** — captured here as
`reference-team-members.png` (Teams → Design → Edit team → Members fieldset).

## What the reference actually does

1. **One bordered container** around the whole candidate list (`.panel`: `--surface`,
   1px `--border`, `--r-lg`), never a loose stack of independently-bordered cards.
2. **Compact rows**, not cards: full-width, ~36px tall, no per-row border-radius, no
   per-row fill. The only separator is a hairline `--divider` rule between rows.
3. **A selection box at the far left of every row** — 15px, `4px` radius, 1.5px
   `--border-strong`, accent fill + white check when on. Same box geometry as the
   app's `.check` input.
4. **Then identity, then the right-hand metadata**: checkbox → avatar/icon → name
   (truncating) → a right-aligned muted column (the member's team, or the team's
   own attribute).
5. **Hover/highlight = `--surface-2` fill on the row**, never a border or shadow.

The reference's own right-hand column (the member's other teams) is reused on the
assignee picker (the member's team); the team picker has no such attribute, so its
rows stop after the name.

## Applied to (this phase)

| Picker | File | Before | After |
|---|---|---|---|
| Team picker (invite + member-edit) | `src/features/team-pick.js` | `.col` of card-style `.opt` buttons, trailing check glyph | `.panel` listbox, `.pk` rows with `.selbox` at the left |
| Assignee picker | `src/features/assignee-pick.js` | same card rows, name only | same `.panel` + `.pk` + `.selbox`, member's team as the right column |
| Governance role picker (Grant dialog) | `src/pages/governance.js` | `.srow` divs with an accent outline on the selected row | `.panel` + `.pk` div rows (same primitive), email as the right column |

`.pk` is a standalone row primitive, not `.opt` + a modifier: the auth card `.opt`
styles (`.opt span`, `.opt.on .i`) would otherwise repaint the box and its check, and
the governance rows are `<div>`s that must not inherit card chrome.

Not touched, because they already are boxed-selection surfaces: the team-edit member
list itself (the reference), the template picker boxes, the icon/colour swatches, the
export format boxes.

## Constraints honoured

- The rows stay `<button>` (`role="option"` / `role="checkbox"`) in the two feature
  pickers: a nested `<input>` inside a button is invalid HTML and unreachable, so
  `.selbox` is a **decorative** `<span aria-hidden="true">` and the aria state stays on
  the row. The governance rows are `<div role="option">` for the same reason. The
  `data-a` / `data-v` / `data-r` pins are unchanged (635 / 94 / 64 net-zero).
- Presentation only: no handler, no state shape, no i18n key changed. `i18n:scan` clean.
- Zero server diff.
