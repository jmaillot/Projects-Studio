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

`☑` below means read against the source, not read-and-approved. See the run log.

| # | Page | EN | FR | Notes |
| --- | --- | --- | --- | --- |
| 18 | [index](/wiki/en/index) | ☑ | ☐ | Landing page; check the section framing still matches the 31 pages |
| 19 | [getting-started](/wiki/en/getting-started) | ☑ | ☐ | First-run path; every step must be reachable as written |
| 20 | [workspace-navigation](/wiki/en/workspace-navigation) | ☑ | ☐ | Sidebar labels and order — compare against the real sidebar |
| 21 | [projects-and-views](/wiki/en/projects-and-views) | ☑ | ☐ | Views, filters, saved views |
| 22 | [tasks](/wiki/en/tasks) | ☑ | ☐ | Task modal fields, subtasks, recurrence |
| 23 | [members-roles](/wiki/en/members-roles) | ☑ | ☐ | Role names must match the permission model exactly |
| 24 | [teams](/wiki/en/teams) | ☑ | ☐ | |
| 25 | [notifications-inbox](/wiki/en/notifications-inbox) | ☑ | ☐ | Inbox tabs and read/unread behaviour |
| 26 | [search-command-palette](/wiki/en/search-command-palette) | ☑ | ☐ | Palette commands and their shortcuts |
| 27 | [favorites-my-tasks](/wiki/en/favorites-my-tasks) | ☑ | ☐ | Spot-checked during execution; FR is new |
| 28 | [templates](/wiki/en/templates) | ☑ | ☐ | Template kinds |
| 29 | [settings](/wiki/en/settings) | ☑ | ☐ | Longest page: 14 tabs. Tab names and order |
| 30 | [keyboard-shortcuts](/wiki/en/keyboard-shortcuts) | ☑ | ☐ | Chords verified; check the *descriptions* and the scope column |
| 31 | [pwa-install](/wiki/en/pwa-install) | ☑ | ☐ | Install prompts differ per browser — check the claims are not over-specific |

## Pass B — developer guide (17 pages)

These are read by someone standing up an instance. Errors here are expensive.

| # | Page | EN | FR | Notes |
| --- | --- | --- | --- | --- |
| 1 | [deploy-quickstart](/wiki/en/deploy-quickstart) | ☑ | ☐ | The `docker run` block must actually work; env vars must be real |
| 2 | [deploy-proxy-dns](/wiki/en/deploy-proxy-dns) | ☑ | ☐ | Headers, `X-Forwarded-*`, TLS termination |
| 3 | [deploy-sso-oidc](/wiki/en/deploy-sso-oidc) | ☑ | ☐ | Three modes; each mode's config keys |
| 4 | [deploy-first-run-accounts](/wiki/en/deploy-first-run-accounts) | ☑ | ☐ | Admin bootstrap, signup switches |
| 5 | [deploy-backups-restore](/wiki/en/deploy-backups-restore) | ☑ | ☐ | `VACUUM INTO`, restore order, `EXDEV` note |
| 6 | [deploy-backup-destinations](/wiki/en/deploy-backup-destinations) | ☑ | ☐ | S3/FTP/FTPS/SMB field names |
| 7 | [deploy-updates-rollback](/wiki/en/deploy-updates-rollback) | ☑ | ☐ | Migration ordering, rollback limits |
| 8 | [deploy-troubleshooting-limits](/wiki/en/deploy-troubleshooting-limits) | ☑ | ☐ | Every stated limit must match a constant in code |
| 9 | [deploy-key-custody-totp](/wiki/en/deploy-key-custody-totp) | ☑ | ☐ | `MASTER_KEY` custody, TOTP rotation |
| 10 | [postgres-backend](/wiki/en/postgres-backend) | ☑ | ☐ | Parity claims vs SQLite |
| 11 | [deploy-vapid-push](/wiki/en/deploy-vapid-push) | ☑ | ☐ | Key generation steps |
| 12 | [deploy-webhooks](/wiki/en/deploy-webhooks) | ☑ | ☐ | Payload shape, retry policy, `Retry-After` |
| 13 | [deploy-pwa](/wiki/en/deploy-pwa) | ☑ | ☐ | Service worker scope |
| 14 | [mcp-connect-agent](/wiki/en/mcp-connect-agent) | ☑ | ☐ | Client config snippets |
| 15 | [mcp-concepts](/wiki/en/mcp-concepts) | ☑ | ☐ | Auth model |
| 16 | [mcp-command-manual](/wiki/en/mcp-command-manual) | ☑ | ☐ | 61 tools — check the count and a sample of signatures against `mcp.js` |
| 17 | [development](/wiki/en/development) | ☑ | ☐ | Scripts, test commands, repo layout |

---

## Sign-off

- [x] Pass A complete — 14 EN pages read against the source, 2026-12-02
- [x] Pass B complete — 17 EN pages read against the source, 2026-12-02
- [x] Defects found: 12 across the two read passes, plus 5 the owner found on
      the shipped wiki — 17 in total, all fixed in EN and FR (see the run log)
- [x] **FR prose — closed by owner decision, not by reading.** FR is mechanically
      clean (slug/section/order parity, every quoted label against `fr.json`)
      and every fix above was applied in French, but nobody read the French
      prose as prose. The owner accepted that basis on 2026-12-02 rather than
      spending the read; the gap is recorded, not hidden.
- [x] `134-VERIFICATION.md` flipped from `human_needed` to `passed`, dated
      2026-12-02 and marked **agent-verified** — no reader name is attributed,
      because no human read it

If defects are found, they are content fixes in `docs/wiki/<lang>/<slug>.md` — no code
change, no test change, one commit per logical fix.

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

### 2026-12-02 — Pass B read by the agent (EN), FR checked for parity

All 17 developer-guide pages were read the same way: every command, flag, env
var, default and count was traced to the code or config file that implements
it, not to `docs/DEPLOY.md`'s prose. Six defects, all fixed in both languages:

| Page | Claim | Reality |
| --- | --- | --- |
| `deploy-quickstart.md` | `TRUST_PROXY=false` in the "behind Traefik" env block | behind Traefik it must be `true`, or `X-Forwarded-Proto` is never read: `SECURE_COOKIE=auto` resolves to plain http, the session cookie loses `Secure`, and the login throttle keys on the proxy's address. `MASTER_KEY` was missing entirely, so 2FA and MCP API keys 503 on a fresh install |
| `deploy-first-run-accounts.md` | a "Change the plan" column in the role table | there is no plan field, label or route anywhere in the app. Also now names the id/UI split: the API says `viewer`, the interface says **Guest** |
| `deploy-backups-restore.md` | GFS retention is daily/weekly/monthly | four groups — `GFS_GROUP_ORDER` ends at `yearly`, and the form renders a yearly input |
| `deploy-pwa.md` | the manifest is `site.webmanifest` | `manifest.webmanifest` — `index.html` links it and `server.js` sets its MIME type by that name |
| `deploy-troubleshooting-limits.md` | "Plans are display-only (`Free`/`Team`/`Business`)" | nothing in the product has a plan; the note describes a build that no longer exists |
| `mcp-concepts.md` | board columns are "To do / In progress / To validate" | the board renders the locale strings — **To Do / In Progress / Review**. The old wording is `docs/MCP.md`'s id table |

`mcp-command-manual.md` was checked structurally rather than line by line: all
61 tools in `mcp.js` `TOOLS` have a section (10 of them under combined
headings such as `` `archive_task` / `restore_task` ``), the 22-read/39-write
split holds, the rate limit is 60 req/min per key, the key is `psk_live_` + 43
chars (`randomBytes(32).toString('base64url')`), and the expiry options are
`[30, 90, 365]`. Five argument tables were diffed against their schemas
(`create_task`, `update_task`, `search_tasks_advanced`, `invite_member`,
`run_view`) — all matched.

**Three defects found outside the wiki, deliberately not fixed** (out of scope
for this milestone; recorded so they are not lost):

1. `.env.example:233` says `FTP_SECURE=true uses implicit TLS (usually port
   990)`. The code sets `secure: 'explicit'`, and `docs/DEPLOY.md` documents
   explicit TLS. The comment is wrong; the wiki is right.
2. `docs/DEPLOY.md:773` still carries the `Free`/`Team`/`Business` limit that
   the wiki page just dropped.
3. `docs/DEPLOY.md` §5's sample `.env` carries `TRUST_PROXY=false` while
   claiming "the bundled docker-compose passes `TRUST_PROXY=true`". Compose
   interpolates `${TRUST_PROXY:-true}`, so a `.env` copied from
   `.env.example` (which sets `false`) wins and the claim does not hold.

FR: same mechanical parity check as Pass A — 0 mismatches — and all six fixes
applied in French. Still not read as prose.

### 2026-12-02 — the owner read the shipped wiki and found five more

The two passes above checked claims against the code. They did not check
readability, and that is a different defect class — one the agent had no probe
for. Five defects, all fixed in EN and FR:

| Page | Defect | Fix |
| --- | --- | --- |
| `deploy-proxy-dns.md` | "The repository is private, so use a read-only deploy key" | it is public. The page now leads with a plain clone and keeps the deploy key as the private-fork variant |
| `deploy-proxy-dns.md` | Traefik was presented as the only way to put the app online | it is one way. Added what a proxy has to do (forwarded headers + `TRUST_PROXY`, no buffering on the MCP event stream), a Traefik / Caddy / Nginx table, a Caddyfile and an Nginx location |
| `deploy-sso-oidc.md` | the 7000218 real-tenant note was a single 900-character blockquote, sitting **inside** the AADSTS table — neither the table nor the note could be scanned | moved out as prose after the table, with a three-step fallback |
| `deploy-sso-oidc.md` | the rotation runbook packed `1) … 2) … 3)` into bullet items | each rotation is its own `###` section with a real ordered list |
| every page | GSD phase numbers ("Depuis la phase 45", "(Phase 46)", "attendez une phase ultérieure") | removed from all 62 wiki pages and from `DEPLOY.md`, `MCP.md`, `DEVELOPMENT.md`, `project-templates.md`. `notification-audit.md` keeps them — it is a historical audit whose subject *is* the phase sequence |

The last one is the useful lesson: a claim can be true and still be noise. Phase
numbers are true, and meaningless to anyone who installs the product.

**A readability probe would not have caught these.** Three of the five are
"the text is correct and the page is still bad" — a wall of numbers, a table
split by a paragraph, a premise that excludes the reader's actual setup. That is
why the read-through could not be closed by tooling, and why the close below
records a decision rather than a proof.

