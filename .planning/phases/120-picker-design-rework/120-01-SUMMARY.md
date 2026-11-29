# Phase 120 — 120-01 SUMMARY

**Completed:** 2026-11-29
**Requirements:** PK-01 (captured), PK-02 (reimplemented), PK-03 (zero server diff)

## What changed

| File | Change |
|---|---|
| `src/features/team-pick.js` | list container `.col` → `.panel`; rows → `.pk` with a `.selbox` at the left, icon, truncating name |
| `src/features/assignee-pick.js` | same container + rows, plus the reference's right-hand muted column (the member's teams) |
| `src/pages/governance.js` | `govPickerList` → `.pk` div rows in the Grant dialog; the per-tab inline picker removed; Grants table gains a Granted-by column and `.gov-t` left alignment; the Super Admins tab's inline search replaced by the same Grant button + dialog (admin mode); the roster gains Grants / Granted by / Granted columns; every grant button names its role ("+ Backup Operator" / "+ Restore Operator" / "+ Super Admin") |
| `src/actions/actions.js` | `govRoleGrantAsk` seeds the dialog from the caller (active operator tab, or `super_admin` mode from the SA button); `govRoleGrantConfirm` routes the admin mode through the unchanged promote handler; `IN.govOpQ` / `A.govSuperMore` retired with the inline search |
| `server.js` | `GET /api/auth/operator/users` gains `promotedAt` / `promotedByName` per user, read from the append-only `audit_log` (`operator_promoted`, newest first, first row per target) — the SA roster's Granted-by / Granted columns. `GET /api/auth/operator/instance-roles` gains `lastLoginAt` per row so the operator tabs carry the same Last sign-in column. Two additive read-only payload fields on existing routes, no new endpoint, no schema change |
| `src/styles/components.css` | new `.selbox` (+`.on`) and the `.pk` row primitive (+ hover/hl/focus, `.on`, `.off`, `b`, `.r`, `+` divider) |
| `src/styles/pages/settings.css` | `.perm-t.gov-t` — every governance header and cell flush left |
| `src/locales/*.json` ×5 | `page.governance.rolesColGrantedBy` re-instated (its own column) |
| `.planning/phases/120-picker-design-rework/*` | the design contract (`120-CONTEXT.md`), this plan + summary, screenshots |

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
- `npx prettier --check` on the 4 touched files → **not clean**.
  *(Correction 2026-11-29, at verification: this line originally read "clean". It is
  not, and never was: `prettier --check` flags 260 files repo-wide including files
  this phase never touched, and the same three files fail identically at
  `e285e9f4^`. Repo-wide formatting drift predates this phase. `prettier --write` was
  deliberately not run — it would rewrite 260 files and bury the picker diff. The
  real lint gate, eslint, is clean.)*
- `npm run i18n:scan` → `0 literals, 0 pending, 0 unlisted, 0 stale, 0 unresolved, 0 placeholder-mismatch, 0 dead`.
- `node --test test/team-pick-client.test.mjs` → 9/9. `test/i18n-shell.test.mjs` +
  `test/i18n-toast.test.mjs` → 26/26 (pins `data-a 634 / data-v 95`, net-zero).
  *(Correction 2026-11-29, at verification: an earlier draft of this line read
  `635 / 94`. The committed pins — and a fresh run — are `634 / 95`: the SA tab's
  Grant button adds one `data-v="super_admin"` carrier while the retired
  `govSuperMore` control removes one `data-a`. The assertion in
  `test/i18n-shell.test.mjs:355/357` is the authority.)*
- `npm test` → see the run log in the commit body; baseline **2829 / 0**; the restore-lock
  family is the known transient (isolated re-run of `test/restore-overwrite.test.mjs` → 24/24).
- `git diff --stat` → PK-03 was amended by owner ruling: the column parity needs the
  granter/login stamps the console never fetched, so two additive read-only fields were
  added to two existing GET payloads (`server.js` only, no new route, no schema change).

## Not done (out of scope, by design)

- The team-edit member list itself is the reference — untouched.
- Template picker boxes, icon/colour swatches, export format boxes already are
  boxed-selection surfaces — untouched.

## Owner rulings layered on this pass (2026-11-29, same session)

1. **Governance role picker → the same boxed pattern.** `govPickerList` rows are now
   the shared `.pk` primitive (`<div role="option">` + `.selbox` + name + email as the
   right-hand column), inside the same `.panel`.
2. **One search path per role tab.** The inline per-tab picker only pre-seeded the
   Grant dialog — the operator searched twice for one grant. The tab now carries the
   Grant button only; the dialog opens on that tab's role.
3. **The Granted-by column is back.** The granter had been folded into the Granted line
   as `date · name`, which read as part of the timestamp; it is its own column again
   (`page.governance.rolesColGrantedBy`, re-instated ×5), and every per-grant cell
   stacks in the same order so badges, granters and dates stay aligned.
4. **Governance tables flush left.** `.perm-t.gov-t` left-aligns every header AND cell
   for this page only — the centered `perm-t` default left each value adrift from its
   own header (the slug read as if it belonged to Members). The settings matrices keep
   the centered default.
5. **Super Admins tab → the same Grant button.** The inline ≥2-char candidate search,
   its cap note and its show-more are retired; "+ Make Super Admin" opens the same
   dialog in admin mode (no role select, its own title/hint, confirm rides the
   unchanged `api.operatorPromote` + refetch reconcile).
6. **Every grant button names its role.** "+ Backup Operator", "+ Restore Operator",
   "+ Super Admin" — the button and its tab say the same words, so the three tabs read
   as one family. The dialog's confirm follows ("Grant Backup Operator" / "Grant Super
   Admin" / "Grant Restore Operator"); the generic "Grant role" key retired ×5.
7. **The same columns on every tab.** User / Granted by / Granted / Last sign-in /
   actions. There is no Grants badge column: on a tab that already names the role, a
   role badge in every row says nothing. The Super Admins roster's Granted-by / Granted
   cells read the append-only audit trail (`operator_promoted`, newest first, first row
   per target), so `GET /api/auth/operator/users` gained `promotedAt` /
   `promotedByName` and `GET /api/auth/operator/instance-roles` gained `lastLoginAt` —
   two additive read-only fields on existing routes, no new endpoint, no schema change.
8. **Revoke is one control everywhere.** The roster's "Remove Super Admin" becomes the
   operator tabs' red "Revoke" (`page.governance.rolesRevoke`), with the same two-stage
   inline confirm; `settings.operator.demoteShort` / `demoteConfirm` retired ×5. The
   operator tabs' own revoke control also moved to `btn-danger`, so all three tabs
   match.

9. **The roster hint was false, and is fixed.** The demote control carried "Owner
   accounts are immune to Super Admin revocation". It is not: `POST .../demote` has one
   guard, the LAST Super Admin; any Super Admin may demote a peer. `ownerImmune` is a
   SESSION-revocation rule on two other routes (operator revoke-sessions, workspace
   admin revoke) and means "only you can sign out your own Super Admin account". The
   hint now states the real consequence ("Removes instance-wide access. Workspace
   memberships stay."), and `err.ownerImmune` says what it means instead of naming a
   role it never protected.

Vocabulary note for future copy: there is no separate "instance owner" account. One
flag (`users.is_instance_admin`) marks a Super Admin; boot stamps it on `ADMIN_EMAIL`
if nobody is flagged. A "workspace owner" is an unrelated `memberships.role`. Copy
must not imply a third tier.
