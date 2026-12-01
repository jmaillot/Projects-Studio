phase: 136
source: docs/wiki/assets/*.png + scripts/wiki-screenshots.manifest.mjs + docs/wiki/en/*.md
status: complete
total: 12
inspected: 12
corrected: 4
fail: 0

# Phase 136 — visual review of the twelve captures (WIKI-12)

## Method

One PNG per page, opened with the editor's own `read` on the committed file — the image is
rendered and read as a screenshot, not inferred from the manifest or from a green test run.
For every numbered badge in the frame, the element actually enclosed by the red box is named,
then quoted against the legend sentence carrying the same number in `docs/wiki/en/<slug>.md`.
Two kinds of wrong are distinguished and recorded separately:

- **picture wrong** — the box is on the wrong control, or on empty space, a hidden element, or
  clipped by the frame edge. Fixed in `scripts/wiki-screenshots.manifest.mjs` (selector or a
  `steps` entry) and re-shot with `node scripts/wiki-screenshots.mjs --only=<slug>`. No PNG is
  ever edited and no coordinate is ever nudged.
- **sentence wrong** — the legend names a tab, filter, column or state the product does not
  have. No screenshot can fix that; the sentence is corrected in both languages.

The corpus legend is the contract (136-05 machine-checks its arity and its presence); the
manifest is the implementation that draws the boxes. A correction is only ever made in the
implementation, followed by a re-shot, so the committed PNG and the committed legend agree.

## Summary table

| slug | badges expected | badges observed | badge → element actually boxed | legend line | verdict | action |
|------|-----------------|-----------------|--------------------------------|-------------|---------|--------|
| projects-and-views | 3 | 3 | 1 → the active **Board** tab in the view-tab strip; 2 → the **gear** at the right end of the project header row; 3 → the **"Write homepage copy"** card in **Backlog** | 1 "View tabs — Board, List, Table, Calendar, Timeline and Files, all reading the same tasks." 2 "Project settings — the gear beside the project name; **Webhooks** lives inside it." 3 "A task card — drag it between columns; click it to open the task drawer." | OK | none |
| tasks | 3 | 3 | 1 → the whole **task drawer** panel; 2 → the **Done** button in the drawer header; 3 → the drawer's **properties grid** | 1 "The task drawer — the whole task in one panel: title, description, properties, subtasks, attachments and comments." 2 "**Done** — marks the task complete; a finished task offers **Reopen task** instead." 3 "Task properties — status, priority, assignee, dates, labels, estimate and blockers in one grid." | OK | none |
| settings | 3 | 3 | 1 → the **Workspace** entry under **GENERAL**; 2 → the **Appearance** entry (active); 3 → the **Language** entry | 1 "Workspace — the name, the URL, the icon and the two workspace-wide toggles." 2 "Appearance — accent colour, density and this device's theme." 3 "Language — the interface language and the spellcheck toggle." | OK | none — the content pane is on Appearance (the page's default section) while all three boxes are left-nav entries, which is what the caption says |
| search-command-palette | 3 | 3 | 1 → the **palette dialog** itself; 2 → the **query input**; 3 → the **results list** | 1 "The palette — `Ctrl/Cmd + K` opens it from anywhere." 2 was "the badge shows command mode or search mode; **Tab** switches." now "type to filter; **Tab** switches to search mode, where a badge names the scope." 3 "The results — grouped by type: suggestions, recent tasks, navigation." | CORRECTED | **sentence wrong about the app**, no re-shot: `src/overlays/palette.js:268` renders the badge only when `mode !== 'cmd'`, and this frame is command mode — there is no mode badge to point at. Legend item 2 rewritten in EN and FR |
| templates | 3 | 3 | 1 → the **Templates** entry under **WORKSPACE**; 2 → the **+ New template** button; 3 → the **"Bug report"** template row (name, Task badge, 0 subtasks, star, pencil, bin) | 1 "Templates — the Settings section that holds every starter." 2 "New template — opens the editor on a blank template." 3 "An existing template — the pencil edits it; the star favourites it, the bin deletes it." | CORRECTED | **picture wrong**: box 3 was on the pencil alone, leaving the star and the bin — two of the three affordances the sentence names — outside it. Selector `[data-a="tplEdit"]` → `.srow:has([data-a="tplEdit"])`, page re-shot |
| members-roles | 3 | 3 | 1 → the **Tanjim Islam (you)** table row; 2 → the **Members** tab; 3 → the **All** chip of the role filter | 1 "A member row — one row per person; your own row is marked **(you)**." 2 "Tabs — Members, Teams and Roles & permissions split the page into three registers." 3 "The role filter — narrow the list to a single role." | OK | none — box 2 encloses the active Members tab; the other two tabs sit outside it but are visible |
| teams | 3 | 3 | 1 → the **Design** team card; 2 → **+ New team** in the page header; 3 → the card's **2 members · 2 projects** footer | 1 "A team card — open it to reach the team page." 2 "New team — name it, pick an icon, add members." 3 "Counts — how many people and how many projects the team holds." | OK | none |
| notifications-inbox | 3 | 3 | 1 → the **All** chip of the All/Unread filter; 2 → the **Mark all as read** button; 3 → the first notification row | 1 "The filter — all or unread." 2 "Mark all as read — clears the unread badge in one click." 3 "A notification — click it to jump to the task or page it concerns." | OK | none |
| deploy-webhooks | 3 | 3 | 1 → the **Webhooks** tab; 2 → the **endpoint URL** field, showing `https://hooks.example.com/projects-studio`; 3 → the **Save** button | 1 "Webhooks — the project-settings tab that holds the hooks." 2 "The endpoint URL — your Teams Workflows webhook; `https` only, and only its host is listed afterwards." 3 "Save — pick the events and the payload format, then save." | CORRECTED | **picture wrong (missing state)**: the field was empty, so the box illustrated an empty box. Added a `fill` step to the manifest (`[data-in="whUrl"]` ← `https://hooks.example.com/projects-studio`), page re-shot |
| deploy-backups-restore | 3 | 3 | 1 → the **Scope** select, showing "Whole instance"; 2 → the **Run backup** button; 3 → the **Run history** panel (title, "Latest 50 runs", filter row, "No runs yet for this task.") | 1 "Scope — instance, workspace or project." 2 was "**Run now** — start a backup of that scope immediately." now "**Run backup** — start a backup of that scope immediately." 3 "History — past runs with their status, who started them and when." | CORRECTED | **sentence wrong about the app**, no re-shot: the button reads **Run backup** (`page.backup.runAction`); "Run now" is the section heading above it. Legend item 2 rewritten in EN and FR |
| mcp-connect-agent | 3 | 3 | 1 → the **API keys** entry under **SECURITY**; 2 → the **+ New API key** button; 3 → the key row **OpenCode — laptop**, value `psk_live_efKUDnVc…` | 1 "API keys — under **Security** in Settings." 2 "New API key — label it, pick the workspace, the permissions and an expiry." 3 "An existing key — only its prefix is stored; the full key is shown once, at creation." | OK | none — the value is a prefix followed by an ellipsis, never the full key |
| deploy-key-custody-totp | 2 | 2 | 1 → the **Two-step sign-in** entry under **SECURITY**; 2 → the **Add a second step** button beside "Two-factor authentication is off" | 1 "Two-step sign-in — under **Security** in Settings." 2 "Add a second step — the enrolment a member re-runs after a key rotation." | OK | none — the OFF state carries no QR code, no base32 secret and no recovery code |

## Detail — badge by badge

Every frame carries the same visual grammar: three (or two, for the TOTP page) red rectangles
with a white halo, each carrying a white number in a red circle. Nothing below was boxed on
empty space, on a disabled control, on a hidden element, or clipped by a viewport edge; no box
encloses the whole page.

### projects-and-views — OK

Frame: the Board view of **Website Redesign**, sidebar at left, four full board columns
(Backlog 4, To Do 5, In Progress 3, Review 2) and a fifth cut by the right edge because the
board scrolls horizontally — the app's own layout, not a clipped annotation.

| badge | expected (legend) | observed (inside the box) | match |
|-------|-------------------|---------------------------|-------|
| 1 | "**View tabs** — Board, List, Table, Calendar, Timeline and Files, all reading the same tasks." | The **Board** tab, highlighted as active, in the strip that also renders Overview, List, Table, Calendar, Timeline, Files, Activity and a saved "High priority" view. | yes |
| 2 | "**Project settings** — the gear beside the project name; **Webhooks** lives inside it." | The **gear** at the right end of the project header row, between **Export** and the `…` overflow menu. | yes — "beside the project name" is loose (name at the left of the same row, gear at its right end), but the control is the settings gear |
| 3 | "**A task card** — drag it between columns; click it to open the task drawer." | The **"Write homepage copy"** card at the top of Backlog: Content chip, title, `WEB-130`, priority glyph, due `Dec 19`, assignee avatar. | yes |

### tasks — OK

Frame: the task drawer open over the Board view, task **WEB-103 "Audit existing navigation"**,
already done ("Completed 8h ago. Reopen task" banner).

| badge | expected (legend) | observed (inside the box) | match |
|-------|-------------------|---------------------------|-------|
| 1 | "**The task drawer** — the whole task in one panel: title, description, properties, subtasks, attachments and comments." | The drawer panel itself: its left edge runs the full height of the frame; the title, the properties grid, Description, Subtasks 0/0, Attachments 0 and the Comments/Activity tab strip are all inside it. | yes |
| 2 | "**Done** — marks the task complete; a finished task offers **Reopen task** instead." | The **Done** button with a check glyph in the drawer header. The banner below it reads "Completed 8h ago. **Reopen task**", which is the sentence's second clause. | yes |
| 3 | "**Task properties** — status, priority, assignee, dates, labels, estimate and blockers in one grid." | The grid: Status **Done**, Priority **High**, Assignee **Sarah Chen**, Due date **Nov 19**, Start date **Nov 14**, Project **Website Redesign**, Labels **Research**, Repeat **Does not repeat**, Estimate **2d**, Blocked by **None**. | yes — every field the sentence names is in the box |

### settings — OK

Frame: the Settings page, content pane on **Appearance**, left nav scrolled to the top with the
**GENERAL** group first.

| badge | expected (legend) | observed (inside the box) | match |
|-------|-------------------|---------------------------|-------|
| 1 | "**Workspace** — the name, the URL, the icon and the two workspace-wide toggles." | The **Workspace** nav entry, first under GENERAL. | yes |
| 2 | "**Appearance** — accent colour, density and this device's theme." | The **Appearance** nav entry, highlighted as active; the pane at right shows Theme (Light/Dark/System), Accent colour and Density. | yes |
| 3 | "**Language** — the interface language and the spellcheck toggle." | The **Language** nav entry, third under GENERAL. | yes |

The three boxes are nav entries, which is exactly what the caption says ("three numbered
callouts in the left nav"), and the group heading they sit under is GENERAL. The content pane
showing Appearance is the page's own default section (`src/pages/settings.js:250`), not a
mismatch: the figure is about where the sections live.

### search-command-palette — CORRECTED (sentence)

Frame: the command palette open over the Projects page, in **command mode** (placeholder
"Type a command or search…", footer hint "Tab search mode"), with the Projects grid dimmed
behind the scrim.

| badge | expected (legend, after correction) | observed (inside the box) | match |
|-------|-------------------------------------|---------------------------|-------|
| 1 | "**The palette** — `Ctrl/Cmd + K` opens it from anywhere." | The palette dialog: its rounded border encloses the input row, the results and the footer strip. | yes |
| 2 | "**The query box** — type to filter; **Tab** switches to search mode, where a badge names the scope." | The query input itself: the ⌘ glyph, the placeholder text and the `Esc` key hint. | yes — and this is why the sentence changed |
| 3 | "**The results** — grouped by type: suggestions, recent tasks, navigation." | The results list, showing the SUGGESTIONS, RECENT TASKS and NAVIGATION group headings and their rows; the footer strip is outside the box. | yes |

**What was wrong and which kind it was.** The original item 2 read "the badge shows command
mode or search mode; **Tab** switches." The picture has no badge at all — and neither does the
app: `src/overlays/palette.js:268` emits the badge only when `mode !== 'cmd'`, so command mode
has none. The sentence was false about the *app*, so no re-shot could have fixed it; it is now
a sentence about the query box that holds both for the frame (type to filter, Tab in the
footer) and for the product (a scope badge appears once you are in search mode).

### templates — CORRECTED (picture)

Frame: **Settings → Templates**, with the task template list holding one row, "Bug report",
created by the capture run's own steps; the toast "Template "Bug report" saved" is the run's
own confirmation.

| badge | expected (legend) | observed (inside the box) | match |
|-------|-------------------|---------------------------|-------|
| 1 | "**Templates** — the Settings section that holds every starter." | The **Templates** nav entry under WORKSPACE. | yes |
| 2 | "**New template** — opens the editor on a blank template." | The **+ New template** button in the section toolbar. | yes |
| 3 | "**An existing template** — the pencil edits it; the star favourites it, the bin deletes it." | Before: only the **pencil**. After: the whole **"Bug report"** row — name, Task badge, "0 subtasks", and the **star**, **pencil** and **bin** at its right. | after the fix, yes |

**What was wrong and which kind it was.** The box was on the pencil alone, while the sentence
names three affordances; the star and the bin sat outside the box, so a reader matching the
picture to the legend found two of the three unnamed controls unboxed. That is a *picture*
problem: selector `[data-a="tplEdit"]` → `.srow:has([data-a="tplEdit"])`, chosen over the bare
`.srow` because the Templates section also renders an `.srow` for the "Hide built-in starters"
switch, which has no edit button. Page re-shot; the new PNG and the unchanged legend agree.

### members-roles — OK

Frame: the Members page, 8 people, 0 pending, with the full roster table.

| badge | expected (legend) | observed (inside the box) | match |
|-------|-------------------|---------------------------|-------|
| 1 | "**A member row** — one row per person; your own row is marked **(you)**." | The first table row: **Tanjim Islam (you)**, `hello@projectsstudio.com`, Owner, No team, 4 active projects, 7 tasks, Online, Active, **Revoke sessions**. | yes — the "(you)" marker the sentence promises is inside the box |
| 2 | "**Tabs** — Members, Teams and Roles & permissions split the page into three registers." | The **Members** tab, highlighted as active. The Teams and Roles & permissions tabs are visible just outside the box. | yes — the box marks the tab strip's active register; the sentence describes the strip it belongs to |
| 3 | "**The role filter** — narrow the list to a single role." | The **All** chip of the All/Owner/Admin/Member/Guest filter row, beside the name/email search. | yes |

### teams — OK

Frame: the Teams page, four team cards (Design, Engineering, Marketing, Product).

| badge | expected (legend) | observed (inside the box) | match |
|-------|-------------------|---------------------------|-------|
| 1 | "**A team card** — open it to reach the team page." | The **Design** card: palette icon, name, "Product design, brand, and research". | yes |
| 2 | "**New team** — name it, pick an icon, add members." | The **+ New team** button in the page header, top right. | yes — the page header's button, not the sidebar's |
| 3 | "**Counts** — how many people and how many projects the team holds." | The card's footer: **2 members** and **2 projects**, with the two member avatars. | yes |

### notifications-inbox — OK

Frame: the Notifications page, "9 unread", the stream grouped under TODAY.

| badge | expected (legend) | observed (inside the box) | match |
|-------|-------------------|---------------------------|-------|
| 1 | "**The filter** — all or unread." | The **All** chip of the All/Unread segmented filter. | yes |
| 2 | "**Mark all as read** — clears the unread badge in one click." | The **Mark all as read** button with its check glyph, beside the filter. | yes |
| 3 | "**A notification** — click it to jump to the task or page it concerns." | The first row: "Due today: Triage beta tester feedback … **Mobile App** · just now", with its unread dot and dismiss check. | yes |

### deploy-webhooks — CORRECTED (picture, missing state)

Frame: the project-settings modal on the **Webhooks** tab, with the new-webhook form above the
saved-hook list.

| badge | expected (legend) | observed (inside the box) | match |
|-------|-------------------|---------------------------|-------|
| 1 | "**Webhooks** — the project-settings tab that holds the hooks." | The **Webhooks** tab in the modal's tab bar (General, Access, Webhooks). | yes |
| 2 | "**The endpoint URL** — your Teams Workflows webhook; `https` only, and only its host is listed afterwards." | Before: an **empty** URL input under the "New webhook" label. After: the same field showing `https://hooks.example.com/projects-studio`, with the "https only" hint beneath. | after the fix, yes |
| 3 | "**Save** — pick the events and the payload format, then save." | The full-width **+ Save** button, directly under the Format radios (Adaptive card / Message card / Raw JSON) and the Events checklist. | yes |

**What was wrong and which kind it was.** The legend says the field holds the webhook URL; the
picture showed an empty input, so the box illustrated a blank. That is a *picture* problem
caused by a missing `steps` entry — the manifest opened the tab but never typed into it. The
manifest gained `{ fill: '[data-in="whUrl"]', value: 'https://hooks.example.com/projects-studio' }`
(the same URL the run's own webhook fixture posts, and `IN.whUrl` stores without re-rendering,
so the text survives to the shot). Page re-shot; selector unchanged.

### deploy-backups-restore — CORRECTED (sentence)

Frame: the Backup console on a cold instance — operator flags, the "Run a backup now" block,
an empty Backup tasks state, and the Run history panel with its filter row and "No runs yet
for this task."

| badge | expected (legend, after correction) | observed (inside the box) | match |
|-------|-------------------------------------|---------------------------|-------|
| 1 | "**Scope** — instance, workspace or project." | The **Scope** select showing **Whole instance**, with its dropdown affordance. | yes |
| 2 | "**Run backup** — start a backup of that scope immediately." | The **Run backup** button with its archive glyph, beside the scope select. | yes — and this is why the sentence changed |
| 3 | "**History** — past runs with their status, who started them and when." | The **Run history** panel: the heading and "Latest 50 runs", the Type / Task / Trigger / Status filter selects, Previous/Next, **Restore an archive…**, and "No runs yet for this task." | yes — the panel rendered and is legible; a cold instance legitimately has no runs |

**What was wrong and which kind it was.** The legend's item 2 said "**Run now**", which is the
*section heading* ("Run a backup now"), not the button the box encloses; the button reads **Run
backup** (`page.backup.runAction`, FR "Lancer la sauvegarde"). The sentence was false about the
*app*, so the fix is in both corpus pages, not in the manifest. The box was already on the
right control — no re-shot was needed for the legend change, and the PNG committed here is a
fresh capture from the same manifest.

### mcp-connect-agent — OK

Frame: **Settings → API keys**, under SECURITY in the left nav.

| badge | expected (legend) | observed (inside the box) | match |
|-------|-------------------|---------------------------|-------|
| 1 | "**API keys** — under **Security** in Settings." | The **API keys** nav entry, last in the SECURITY group. | yes |
| 2 | "**New API key** — label it, pick the workspace, the permissions and an expiry." | The **+ New API key** button under the section's lead paragraph. | yes |
| 3 | "**An existing key** — only its prefix is stored; the full key is shown once, at creation." | The single key row: **OpenCode — laptop**, value `psk_live_efKUDnVc…`, scope **Read + write**, workspace **Projects Studio**. | yes — the value is a prefix followed by an ellipsis; see the privacy sweep |

### deploy-key-custody-totp — OK

Frame: **Settings → Two-step sign-in**, in the OFF state.

| badge | expected (legend) | observed (inside the box) | match |
|-------|-------------------|---------------------------|-------|
| 1 | "**Two-step sign-in** — under **Security** in Settings." | The **Two-step sign-in** nav entry, under SECURITY. | yes |
| 2 | "**Add a second step** — the enrolment a member re-runs after a key rotation." | The **Add a second step** button, beside "Two-factor authentication is off" and its explanatory paragraph. | yes — and this is the OFF state: no QR code, no base32 secret, no recovery code anywhere in the frame |

## Page ↔ image

For each slug, what the corpus page promises at the figure anchor, what the committed image
shows there, and whether they agree. This is the check a machine cannot make: a page about the
six views illustrated by a shot of the palette would pass every structural test.

| slug | page promises at the anchor | image shows | agree |
|------|-----------------------------|-------------|-------|
| projects-and-views | Under "## The six views", a tour of the views a project page offers and the table that documents them. | The Board view of a project, with the view-tab strip carrying Board/List/Table/Calendar/Timeline/Files and columns of task cards. | yes — the strip is the subject and the cards are the things the views read |
| tasks | Under "## What a task carries", the fields a task holds (status, priority, assignee, labels, milestones, dates, estimate). | The open drawer with the properties grid in frame and Description / Subtasks / Attachments / Comments below it. | yes |
| settings | The "## General" tour of Workspace, Appearance, Language and Date & time, with the left-nav group as the organising device. | Settings at the top of the nav, GENERAL group first, with the Workspace/Appearance/Language entries boxed. | yes |
| search-command-palette | "## The command palette" — `Ctrl/Cmd + K`, command mode, typing filters commands, `Tab` reaches search. | The palette in command mode over the Projects page: query box, three result groups, footer key hints. | yes |
| templates | "## Where templates live" — Settings → Templates is the template home, listing task and project templates with a star, an editor and the import buttons. | The Templates section with its Task/Project tabs, the toolbar (New template, Import .md, the two example imports) and the "Bug report" row with star/pencil/bin. | yes |
| members-roles | The Members page as the roster: one row per person, the tab split, and the role filter over four roles. | The roster table with the "(you)" row first, the three tabs, and the role filter set to All. | yes |
| teams | The Teams page: "lists every team, its members, and the projects it can access", plus creation. | Four team cards with their member/project counts and the page's New team button. | yes |
| notifications-inbox | "## Notifications page" — the broader activity stream, with the all/unread filter and a one-click clear. | The stream under TODAY, the All/Unread filter, Mark all as read, and rows carrying project and relative time. | yes |
| deploy-webhooks | The Teams Workflows setup: create the webhook, paste the URL, pick events and a payload format. | The Webhooks tab with a filled `https://` URL, the three Format options, the Events checklist and Save. | yes |
| deploy-backups-restore | "## Backups" — the console's scope choice, the immediate run, and the run history. | The Run-a-backup-now block with its scope select and Run backup button, and the Run history panel with filters and an empty state. | yes |
| mcp-connect-agent | "## Create an API key" — Settings → API keys, New API key, and the note that only a prefix is stored. | The API keys section with the New API key button and one existing key shown as a prefix plus an ellipsis. | yes |
| deploy-key-custody-totp | The key-custody runbook's two-step sign-in section: the Security entry, and the enrolment a member re-runs after a rotation. | The Two-step sign-in section in its OFF state, with the Add a second step button. | yes |

## Privacy sweep

Every frame was re-read for anything that must not be public: a full API key (`psk_live_`
followed by 43 characters), a password field with a value in it, a webhook signing secret, an
email address that is not `@projectsstudio.com`, a browser chrome strip, a real person's name,
an internal hostname, or a token in a URL. Findings, per slug:

| slug | finding |
|------|---------|
| projects-and-views | clean — fictional project and people; no address bar, no email |
| tasks | clean — assignee "Sarah Chen" is seeded fiction; no email rendered |
| settings | clean — workspace URL renders the loopback host `127.0.0.1:4319` the throwaway instance runs on, not a real internal hostname |
| search-command-palette | clean — no query text, no result carrying an address |
| templates | clean |
| members-roles | clean — seven of the eight addresses are `@projectsstudio.com`; the eighth is `diego@freelance.io`, which is the seed's own fictional guest (`src/data/seed.js:93`), not a real correspondent. No password field is rendered on this page at all |
| teams | clean |
| notifications-inbox | clean — snippets are seeded prose, no addresses |
| deploy-webhooks | clean — the URL is `https://hooks.example.com/projects-studio` (`example.com` is the reserved placeholder domain), and no signing secret appears: the secret is rendered only in the create-success dialog, which this shot is not |
| deploy-backups-restore | clean — no archive path, no token |
| mcp-connect-agent | clean — the key reads `psk_live_efKUDnVc…`: a prefix and an ellipsis, not a 43-character secret. 136-03 discards the plaintext unread, so no full key exists anywhere in the run |
| deploy-key-custody-totp | clean — the OFF state: no QR code, no base32 secret, no recovery code |

The seeded data is fictional by construction; the sweep exists to prove the construction held,
and it did. No browser chrome is in frame in any capture (the shots are viewport captures of
the app, not of a browser window).

## Known non-determinism

Two runs of the pipeline are **not byte-identical**, and that is by design:

- the seed builds **relative timestamps at seed time**, so rows read "just now", "2h ago",
  "8h ago", "1d ago" with values that move between runs, and the notification stream's "9
  unread" counter moves with them (the capture log reports 10 visible notifications on this
  run against 13 on the 136-04 run — the two-phase boot's backfill decides how many seeded
  notifications resolve to the operator);
- the page header shows the **current date**, so the top-right of the frame differs day to day.

What *does* hold across runs, and is therefore what the guards assert: the **twelve filenames**,
the **2880×1800 dimensions**, and the **box geometry** — geometry comes from
`locator.boundingBox()` against the live DOM, never from a clock, so the same manifest draws
the same boxes on the same screen at any time of day.

## Verdict

`WIKI-12: satisfied — twelve images inspected, 4 corrected, 8 clean`

The four corrections, by kind:

- **picture** (manifest + re-shot): `templates` box 3 widened from the pencil to its row;
  `deploy-webhooks` box 2 given a URL to show, via a new `fill` step.
- **sentence** (corpus, both languages): `search-command-palette` item 2 no longer claims a
  mode badge that command mode does not render; `deploy-backups-restore` item 2 names the
  button (**Run backup**) rather than the section heading above it.

No page failed: every one of the twelve shots can show what its page describes.

## Verification run

Executed on the final tree, after the two re-shots and the four corrections:

```
$ node --test test/wiki-figures.test.mjs test/wiki-screenshots.test.mjs test/wiki-screenshot-overlay.test.mjs test/wiki-phase-gate.test.mjs
ℹ tests 48
ℹ pass 48
ℹ fail 0
ℹ skipped 0

$ npm test
ℹ tests 3098
ℹ pass 3066
ℹ fail 0
ℹ skipped 32
```

The corpus↔manifest↔assets triangle, the manifest contract, the overlay geometry matrix and
the phase gate all agree with the corrected manifest — including the widened `templates`
selector, which `test/wiki-screenshots.test.mjs` accepts under the emitted-attribute whitelist
(`.srow` class plus `[data-a="tplEdit"]`), and the `deploy-webhooks` fill step, which the same
suite checks for carrying a non-empty value. The full suite sits at the plan's baseline
(3098 / 3066 / 0 / 32): this plan added no tests and changed none.


