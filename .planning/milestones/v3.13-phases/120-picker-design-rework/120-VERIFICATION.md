---
phase: 120-picker-design-rework
verified: 2026-11-29T00:00:00Z
status: passed
score: 7/7 must-haves verified
covered_files:
  - .planning/phases/120-picker-design-rework/120-01-PLAN.md
  - .planning/phases/120-picker-design-rework/120-01-SUMMARY.md
  - .planning/phases/120-picker-design-rework/120-CONTEXT.md
  - server.js
  - src/actions/actions.js
  - src/features/assignee-pick.js
  - src/features/team-pick.js
  - src/locales/de.json
  - src/locales/en.json
  - src/locales/es.json
  - src/locales/fr.json
  - src/locales/nl.json
  - src/pages/governance.js
  - src/styles/components.css
  - src/styles/pages/settings.css
  - test/i18n-shell.test.mjs
  - test/team-pick-client.test.mjs
covered_digest: "v2:sha256:e382fa14b2ea53b4a8d14de99bf3fb137830c218d82ef83ce5f00c85c3d5cb09"
behavior_unverified: 0
overrides_applied: 0
requirements: [PK-01, PK-02, PK-03]
---

# Phase 120: Picker Design Rework — Verification Report

**Phase Goal:** The two row-list pickers (team, assignee) and the governance role picker adopt the owner's reference pattern — one bordered panel, compact rows, a selection box at the left of every row — and the three Instance Roles tabs share one column set.
**Verified:** 2026-11-29
**Status:** passed (all must-haves code-verified + exercised in the real browser on the live app; zero human items)

## Goal Achievement

### Observable Truths

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| 1 | **PK-01** — the reference (team-edit member list) is captured as a design contract before any code changes | ✓ VERIFIED | `120-CONTEXT.md` + `reference-team-members.png`; the contract states the five invariants (one `.panel`, ~36px rows, hairline `--divider`, 15px `.selbox` far left, identity then muted right metadata, `--surface-2` hover) |
| 2 | **PK-02** — the team picker adopts it: `.col` of card-style `.opt` buttons → `.panel` of `.pk` rows with a `.selbox`, icon, truncating name | ✓ VERIFIED | `src/features/team-pick.js`; browse snapshot: filter `eng` → 1 row, ArrowDown/Enter → chip added and query cleared with the input keeping focus, click → toggle, Escape → close (`after-team-pick.png`) |
| 3 | **PK-02** — the assignee picker adopts it, plus the reference's right-hand muted column (the member's teams); cap-blocked rows are visibly `.off` | ✓ VERIFIED | `src/features/assignee-pick.js`; two rows toggled → two chips with `.selbox.on` + `aria-checked=true`; at `ASSIGNEE_CAP` (5) the remaining rows carry `.off` + `aria-disabled=true`, 0.45 opacity, `cursor: not-allowed` (`after-assignee-pick.png`, `after-assignee-cap.png`) |
| 4 | **PK-02** — `.selbox` is decorative, never an `<input>`; the aria state stays on the row | ✓ VERIFIED | `.selbox` is an `aria-hidden="true"` `<span>`; picker rows are `<button role="option">`, governance rows `<div role="option">` — a nested input inside a button is invalid HTML and unreachable, so the box could not have been an input |
| 5 | **PK-02** — `.pk` is a standalone primitive, not `.opt` + a modifier, and the two cascade guards hold in both themes | ✓ VERIFIED | `src/styles/components.css` `.pk` + `.selbox`; `.opt.pk .selbox { color: var(--on-accent) }` and `.opt.pk .selbox .i { color: inherit }` pin the check. Computed style: `rgb(255,255,255)` light, `rgb(18,19,28)` dark — the `--on-accent` pair of each palette (`after-team-pick-dark.png`) |
| 6 | **PK-02** — the governance console adopts the same pattern, and the three Instance Roles tabs share one column set (User / Granted by / Granted / Last sign-in / red Revoke) with no Grants badge column | ✓ VERIFIED | `src/pages/governance.js`; live app: Super Admins tab renders `User \| Granted by \| Granted \| Last sign-in \| Revoke`; the Backup Operator tab's empty state carries the `+ Backup Operator` button; the Grant dialog opens seeded on that tab's role (`v313-gov-sa-final.png`, `v313-gov-backup-tab.png`, `v313-gov-grant-dialog.png`) |
| 7 | **PK-03** — no new server route, no schema change, no new npm dependency | ✓ VERIFIED | `server.js` diff is two additive read-only payload fields on two existing GETs (`promotedAt`/`promotedByName` on `/api/auth/operator/users`, `lastLoginAt` on `/api/auth/operator/instance-roles`). `package.json` untouched. **Owner ruling:** the column parity needed the granter/login stamps the console never fetched, so these two fields were surfaced to the owner and explicitly accepted as an amendment to PK-03's letter — still zero new routes, zero schema change |

**Score:** 7/7 truths verified

### Hard-Gate Re-Checks

| Gate | Result |
|------|--------|
| Zero new npm dependency | PASS — `git show --stat e285e9f4` touches no `package.json` |
| Zero new server route | PASS — both additions are fields on existing GET handlers |
| Zero schema change | PASS — no DDL; `promotedAt`/`promotedByName` derive from the append-only `audit_log` (`operator_promoted`, newest first, first row per target) |
| i18n ×5 parity, same commit | PASS — `rolesColGrantedBy` re-instated, `superGrantTitle`/`superGrantHint` added, the six retired search keys removed, `settings.operator.demoteShort`/`demoteConfirm` retired, `err.ownerImmune` reworded — all ×5 in `e285e9f4` |
| D-12 pins annotated same commit | PASS — `data-a 634 / data-v 95 / data-r 64`, with the +1/−1 explanations inlined at `test/i18n-shell.test.mjs:355/357` |
| `esc()` discipline | PASS — every interpolated picker/grant content goes through `esc()`; the picker aria/listbox contract test asserts it |
| eslint | PASS — exit 0 on the four JS files |
| Prettier | ⚠️ N/A — `npx prettier --check` flags 260 files repo-wide **including untouched ones**, and the same three files fail at `e285e9f4^`. This is a pre-existing repo-wide formatting drift, not a Phase 120 regression; `prettier --write` was deliberately not run (it would rewrite 260 files) |

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
|---|---|---|---|
| Picker client contract | `node --test test/team-pick-client.test.mjs` | 9 pass / 0 fail | ✓ PASS |
| Pins + toast keys | `node --test test/i18n-shell.test.mjs test/i18n-toast.test.mjs` | 26 pass / 0 fail | ✓ PASS |
| Full trio at HEAD | `node --test test/i18n-shell.test.mjs test/i18n-toast.test.mjs test/team-pick-client.test.mjs` | **35 pass / 0 fail** | ✓ PASS |
| i18n scan | `node scripts/i18n-scan.mjs` | `0 literals, 0 pending, 0 unlisted, 0 stale, 0 unresolved, 0 placeholder-mismatch, 0 dead` | ✓ PASS |
| Build | `npm run build` | `✓ built in 361ms` | ✓ PASS |
| Full suite (at commit) | `npm test` | **2829 pass / 0 fail** | ✓ PASS |

### The suite-count move, accounted for

2837 → 2829 is **not** lost coverage. `creation-gate-client`'s key loop iterates the locale keys, so retiring 2 keys × 5 locales removes 10 iterations; Phase 120 adds back 2 real tests (the promotion stamps and `lastLoginAt`). 2837 − 10 + 2 = 2829.

### The focus bug, and why the fix is the shape it is

`render()` restored focus by id only, so a re-render after a keystroke dropped the caret out of the filter input. The fix is four parts, and all four are load-bearing:

- `'in'` added to `FKEYS` — the filter input is part of the focus-restore key set;
- a `textish()` gate — only text-entry elements are candidates for caret restoration;
- `restoreFocus(sel, s0, s1)` — restores the selection range, not just the element;
- a `lost()` guard — never "restore" focus the user had already moved elsewhere.

Removing any one reintroduces a variant of the bug (caret at position 0, focus stolen back from a deliberate click, or focus jumping to a non-text element).

### `super_admin` is a client-side mode tag, not a role

The Super Admins tab's Grant button carries `data-v="super_admin"`. The dialog reads that tag, renders its own title/hint and hides the role `<select>`, and the confirm rides the unchanged `api.operatorPromote`. `super_admin` never reaches a server role API — the operator role API only knows `backup_operator` / `restore_operator`.

### The `ownerImmune` copy fix

The demote control carried *"Owner accounts are immune to Super Admin revocation."* It is false. `POST .../demote` has exactly one guard — the last Super Admin (`lastOperator`) — so any Super Admin may demote a peer. `ownerImmune` is a **session-revocation** rule on two other routes (`server.js:8760`, `server.js:12681`) and means "only you can sign out your own Super Admin account". The hint is now `settings.operator.demoteNote` ("Removes instance-wide access. Workspace memberships stay."), and `err.ownerImmune` was reworded ×5 to say what it actually means. Live app confirms the new string on the roster row.

### Vocabulary note recorded for future copy

There is no separate "instance owner" account tier. One flag — `users.is_instance_admin` — marks a Super Admin; boot stamps it on `ADMIN_EMAIL` if nobody is flagged. A "workspace owner" is an unrelated `memberships.role`. Copy must not imply a third tier.

### Required Artifacts

| Artifact | Expected | Status | Details |
|---|---|---|---|
| `src/features/team-pick.js` | `.panel` + `.pk` rows + `.selbox` | ✓ VERIFIED | row stays `<button role="option">`; state shape and pins untouched |
| `src/features/assignee-pick.js` | same + right-hand teams column + `.off` cap rows | ✓ VERIFIED | |
| `src/pages/governance.js` | `.pk` gov picker rows, Granted-by column, `.gov-t`, SA tab on the shared dialog | ✓ VERIFIED | |
| `src/actions/actions.js` | `govRoleGrantAsk` seeds from caller; `govRoleGrantConfirm` routes admin mode; `govOpQ`/`govSuperMore` retired | ✓ VERIFIED | |
| `src/styles/components.css` | `.selbox` (+`.on`), `.pk` primitive (+ hover/hl/focus, `.on`, `.off`, `b`, `.r`, `+`) | ✓ VERIFIED | standalone, not `.opt` + modifier |
| `src/styles/pages/settings.css` | `.perm-t.gov-t` flush left, this page only | ✓ VERIFIED | settings matrices keep the centered default |
| `src/locales/*.json` ×5 | column/keys rework in parity | ✓ VERIFIED | `i18n:scan` clean |
| `server.js` | two additive read-only payload fields | ✓ VERIFIED | owner-accepted PK-03 amendment |

### Key Link Verification

| From | To | Via | Status | Details |
|---|---|---|---|---|
| team picker row | `S.ui.teamPick` | click delegation on `.pk` | ✓ WIRED | unchanged state shape |
| assignee cap | `.off` + `aria-disabled` | `ASSIGNEE_CAP` gate | ✓ WIRED | now visibly muted |
| SA Grant button | dialog admin mode | `data-v="super_admin"` | ✓ WIRED | never a server role |
| dialog confirm (admin) | `api.operatorPromote` | unchanged handler | ✓ WIRED | |
| dialog confirm (operator) | `api.operatorGrant` | unchanged handler | ✓ WIRED | |
| SA roster Granted-by | `audit_log` `operator_promoted` | `promotedAt`/`promotedByName` | ✓ WIRED | append-only source, newest-first, first row per target |
| operator tabs Last sign-in | `users.last_login_at` | `lastLoginAt` | ✓ WIRED | |

### Requirements Coverage

| Requirement | Source Plan | Description | Status | Evidence |
|---|---|---|---|---|
| PK-01 | 120-01 T1 | Capture the reference as a design contract before coding | ✓ SATISFIED | Truth 1 |
| PK-02 | 120-01 T2/T3/T4/T4b | Reimplement the three pickers on the shared `.pk` primitive | ✓ SATISFIED | Truths 2-6 |
| PK-03 | 120-01 | Client-only; zero new routes, zero schema change, zero new deps | ✓ SATISFIED (owner-amended) | Truth 7 |

No orphaned requirements — all three phase requirement IDs claimed by the single plan and covered.

### Anti-Patterns Found

| File | Line | Pattern | Severity | Impact |
|---|---|---|---|---|
| (none) | — | no `transition: all`, no `scale(0)`, no `ease-in` entry; hover treatment is a `--surface-2` fill, never a border or shadow; `:focus-visible` carried with the row styling | — | — |

### Gaps Summary

None. All 7 must-haves verified with browser evidence on the live app plus the test suites. Zero human-verification items: every observable behavior (filter, keyboard contract, toggle, cap, both themes, three tabs, dialog seeding) was exercised directly.

**Observation, out of scope:** `npx prettier --check .` reports 260 unformatted files repo-wide, unchanged by this phase. Left alone deliberately — a repo-wide `--write` is its own change with its own review, and mixing it into a design phase would bury the picker diff.

---

_Verified: 2026-11-29_
_Verifier: the agent (gsd-verifier)_
