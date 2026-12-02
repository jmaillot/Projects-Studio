# Phase 134 — full-corpus read-through (the one outstanding human item)

`134-VERIFICATION.md` is `human_needed` for exactly one reason: all 8 must-haves are
mechanically proven, but nobody has read all 62 pages. Three pages were spot-checked
against source during execution; the other 59 have only been proven to *parse*,
*render*, *resolve their anchors*, and *not say "gr8r"*.

This file exists so that check is a finite list you can tick, not an open-ended
"go read the wiki".

**Read against:** `http://127.0.0.1:4462/wiki/en/` (local server, already running).
Switch language with the header link, or go straight to `/wiki/fr/<slug>`.
The wiki is public now, so no login is needed.

---

## Already proven by machine — do not re-check by hand

| Property | Where |
| --- | --- |
| All 62 pages exist, parse, render non-empty HTML | `test/wiki-site.test.mjs` (full-corpus) |
| Every in-page anchor resolves to a real heading id | `test/wiki-site.test.mjs:327` |
| Every cross-page `/wiki/<lang>/<slug>` link resolves, never crosses language | pre-audit, 0 findings |
| EN/FR slug sets identical; `section` and `order` agree | pre-audit, 0 findings |
| Zero occurrences of `gr8r` in rendered output | `test/wiki-phase-gate.test.mjs:227` |
| Front-matter schema locked, no stub markers | `test/wiki-structure.test.mjs` |
| Every referenced image exists | `test/wiki-images.test.mjs` |
| Keyboard chords (`Ctrl/Cmd + K`, `+ Shift + L`, `+ Enter`) match `src/actions/keyboard.js` | verified 2026-12-02 |
| FR pages do not quote an English UI label where the FR catalogue translates it | pre-audit, 0 real findings (9 hits are MCP enum values and plan names — correctly untranslated) |
| Tables, fences, unicode anchors render through the real pages | `test/wiki-site.test.mjs:348` |

The pre-audit script is `/tmp/opencode/wiki-preaudit.mjs` — re-run it with
`node /tmp/opencode/wiki-preaudit.mjs` after any content edit.

---

## What only you can judge

Three questions per page. Anything that is not obviously wrong, tick it and move on.

1. **Is every UI label real?** If the page says click `Save view`, does a control with
   that exact label exist on that screen? (Wrong-label defects are invisible to the
   label grep — it only proves the string exists *somewhere* in the catalogue.)
2. **Is the described path the actual path?** Sidebar → Settings → Teams, the order of
   the steps, what appears after a click.
3. **Does the French read like French?** Not "is it translated" — is it written by
   someone who would say it that way. Look for calques, English word order, and
   borrowed UI nouns that the app itself translates.

Developer-guide pages swap question 1–2 for: does the command/env var/flag actually
exist, and does the stated default match the code.

---

## Pass A — user guide (14 pages, read these first)

These describe the running app, so they are the ones a user will notice being wrong.

| # | Page | EN | FR | Notes |
| --- | --- | --- | --- | --- |
| 18 | [index](/wiki/en/index) | ☐ | ☐ | Landing page; check the section framing still matches the 31 pages |
| 19 | [getting-started](/wiki/en/getting-started) | ☐ | ☐ | First-run path; every step must be reachable as written |
| 20 | [workspace-navigation](/wiki/en/workspace-navigation) | ☐ | ☐ | Sidebar labels and order — compare against the real sidebar |
| 21 | [projects-and-views](/wiki/en/projects-and-views) | ☐ | ☐ | Views, filters, saved views |
| 22 | [tasks](/wiki/en/tasks) | ☐ | ☐ | Task modal fields, subtasks, recurrence |
| 23 | [members-roles](/wiki/en/members-roles) | ☐ | ☐ | Role names must match the permission model exactly |
| 24 | [teams](/wiki/en/teams) | ☐ | ☐ | |
| 25 | [notifications-inbox](/wiki/en/notifications-inbox) | ☐ | ☐ | Inbox tabs and read/unread behaviour |
| 26 | [search-command-palette](/wiki/en/search-command-palette) | ☐ | ☐ | Palette commands and their shortcuts |
| 27 | [favorites-my-tasks](/wiki/en/favorites-my-tasks) | ☐ | ☐ | Spot-checked during execution; FR is new |
| 28 | [templates](/wiki/en/templates) | ☐ | ☐ | Template kinds |
| 29 | [settings](/wiki/en/settings) | ☐ | ☐ | Longest page: 14 tabs. Tab names and order |
| 30 | [keyboard-shortcuts](/wiki/en/keyboard-shortcuts) | ☐ | ☐ | Chords verified; check the *descriptions* and the scope column |
| 31 | [pwa-install](/wiki/en/pwa-install) | ☐ | ☐ | Install prompts differ per browser — check the claims are not over-specific |

## Pass B — developer guide (17 pages)

These are read by someone standing up an instance. Errors here are expensive.

| # | Page | EN | FR | Notes |
| --- | --- | --- | --- | --- |
| 1 | [deploy-quickstart](/wiki/en/deploy-quickstart) | ☐ | ☐ | The `docker run` block must actually work; env vars must be real |
| 2 | [deploy-proxy-dns](/wiki/en/deploy-proxy-dns) | ☐ | ☐ | Headers, `X-Forwarded-*`, TLS termination |
| 3 | [deploy-sso-oidc](/wiki/en/deploy-sso-oidc) | ☐ | ☐ | Three modes; each mode's config keys |
| 4 | [deploy-first-run-accounts](/wiki/en/deploy-first-run-accounts) | ☐ | ☐ | Admin bootstrap, signup switches |
| 5 | [deploy-backups-restore](/wiki/en/deploy-backups-restore) | ☐ | ☐ | `VACUUM INTO`, restore order, `EXDEV` note |
| 6 | [deploy-backup-destinations](/wiki/en/deploy-backup-destinations) | ☐ | ☐ | S3/FTP/FTPS/SMB field names |
| 7 | [deploy-updates-rollback](/wiki/en/deploy-updates-rollback) | ☐ | ☐ | Migration ordering, rollback limits |
| 8 | [deploy-troubleshooting-limits](/wiki/en/deploy-troubleshooting-limits) | ☐ | ☐ | Every stated limit must match a constant in code |
| 9 | [deploy-key-custody-totp](/wiki/en/deploy-key-custody-totp) | ☐ | ☐ | `MASTER_KEY` custody, TOTP rotation |
| 10 | [postgres-backend](/wiki/en/postgres-backend) | ☐ | ☐ | Parity claims vs SQLite |
| 11 | [deploy-vapid-push](/wiki/en/deploy-vapid-push) | ☐ | ☐ | Key generation steps |
| 12 | [deploy-webhooks](/wiki/en/deploy-webhooks) | ☐ | ☐ | Payload shape, retry policy, `Retry-After` |
| 13 | [deploy-pwa](/wiki/en/deploy-pwa) | ☐ | ☐ | Service worker scope |
| 14 | [mcp-connect-agent](/wiki/en/mcp-connect-agent) | ☐ | ☐ | Client config snippets |
| 15 | [mcp-concepts](/wiki/en/mcp-concepts) | ☐ | ☐ | Auth model |
| 16 | [mcp-command-manual](/wiki/en/mcp-command-manual) | ☐ | ☐ | 61 tools — check the count and a sample of signatures against `mcp.js` |
| 17 | [development](/wiki/en/development) | ☐ | ☐ | Scripts, test commands, repo layout |

---

## Sign-off

When the table is fully ticked (or the defects it found are fixed):

- [ ] Pass A complete
- [ ] Pass B complete
- [ ] Defects found: `settings.md` said "four groups" then named five (fixed 2026-12-02, EN only — the FR page already said `cinq`)

---

## Run log

### 2026-12-02 — Pass A read by the agent (EN), FR checked for parity

All 14 user-guide pages were read against the source, not against the rendered
page: every claim that names a label, a route, a count, a default or a
shortcut was traced to the code that implements it. Six defects were found and
fixed in both languages:

| Page | Claim | Reality |
| --- | --- | --- |
| `settings.md` | "organized into four groups", then names five | five — `SET_NAV` has 5 groups, 19 sections |
| `workspace-navigation.md` | sidebar lists My Tasks before Inbox; **Search** is a sidebar row; Archive is a top-level destination | Inbox comes before My Tasks; Search is the field at the top, not a row; Archive sits at the bottom of the Projects group. Tasks, Calendar, Timeline, Members, Activity, Settings were all missing |
| `getting-started.md` | "The new project opens on its **Board** view" | a blank project opens on **Overview**; only templated projects land on Board |
| `projects-and-views.md` | visibility is "everyone, leads only, members only, or a specific team" | the model is binary: workspace-wide, or private with an access list (lead + members + granted teams). There is no "leads only" mode |
| `keyboard-shortcuts.md` | "Everything below is listed in Settings → Keyboard shortcuts" | `E`, `1`–`5` and `Enter`/`Space` are real but are not in `SHORTCUTS` |
| `templates.md` | favourites are "pinned under **Favorites**"; the page links to itself for format details | starred templates lead the picker and get their own block in the create-project dialog; the self-link was removed |

`pwa-install.md` also gained the fact that the dismiss is a 14-day cooldown,
not permanent.

FR was checked mechanically (slug parity, section/order parity, every quoted
label against `fr.json` — 0 mismatches) and the six fixes were applied in
French too. **The FR prose has not been read end to end**; that is the part
still owed to a human.

- [ ] `134-VERIFICATION.md` flipped from `human_needed` to `passed`, with the date and
      the name of who read it

If defects are found, they are content fixes in `docs/wiki/<lang>/<slug>.md` — no code
change, no test change, one commit per logical fix.
