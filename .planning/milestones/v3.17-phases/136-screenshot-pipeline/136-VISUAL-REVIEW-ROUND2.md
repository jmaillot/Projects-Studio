phase: 136
source: docs/wiki/assets/*.png + scripts/wiki-screenshots.manifest.mjs + docs/wiki/en/*.md
status: complete
round: 2
total: 7
inspected: 7
corrected: 3
fail: 0

# Phase 136 — visual review, round 2: the seven captures added after the read-through

## Why this file exists

`136-VISUAL-REVIEW.md` records the twelve captures the milestone shipped. The
documentation read-through then found seven pages that describe a screen without
illustrating it, and the captures were added afterwards. The review method is
identical, so it is not restated here — see `136-VISUAL-REVIEW.md` § Method. The
one thing round 2 adds is a **feature-gated group**: three of these screens do not
exist on a default install, so the capture instance boots with the capability
configured and nothing else.

`test/wiki-validation-136.test.mjs` (WIKI-12) reads both records and asserts that
their rows together cover the manifest exactly — an image recorded in neither file
is still an unverified image.

## Summary table

| slug | badges expected | badges observed | badge → element actually boxed | legend line | verdict | action |
|------|-----------------|-----------------|--------------------------------|-------------|---------|--------|
| workspace-navigation | 3 | 3 | 1 → the workspace switcher (**Projects Studio**) and its chevron; 2 → the **WORKSPACE** group heading and its eight entries; 3 → the **Search or jump to…** field in the top bar | 1 "The workspace switcher — the current workspace's name and its switch menu; the neighbouring button collapses the sidebar." 2 "A sidebar group — each bold heading (Workspace, Instance, Projects, Teams) gathers the entries beneath it." 3 "Search — the Search or jump to… field opens the command palette; it has no sidebar row of its own." | OK | none — box 2 encloses the group heading plus its entries, which is what the sentence names |
| keyboard-shortcuts | 3 | 3 | 1 → the **Keyboard shortcuts** entry under PERSONAL; 2 → the **General** group heading; 3 → the **Toggle dark mode** row (`MOD` `Shift` `L`) | 1 "Keyboard shortcuts — the Settings menu entry that opens this list." 2 "A shortcut group — General, Create, Navigate: the same split as the tables on this page." 3 "A shortcut row — the action on the left, its keys on the right; MOD is Ctrl on Windows and Linux, ⌘ on a Mac." | CORRECTED | **picture wrong (twice)**: box 3 was `.sblock kbd`, the first keycap — the `MOD` half of a two-key chord, with the `K` outside the box. The selector moved to the whole row, then to row 5 so badge 3 stops sitting on badge 2. Page re-shot twice |
| favorites-my-tasks | 3 | 3 | 1 → the **List** half of the List/Calendar toggle (active); 2 → the **Overdue** group heading with its count; 3 → the **MKT-121 Budget approval** row | 1 "List or calendar — the toggle between the grouped list and the calendar view; the list is the default." 2 "A task group — Overdue, Today, Upcoming and Completed; each heading carries its count and collapses." 3 "A task — one row per assigned task, with its project, status, priority and due date." | OK | none |
| deploy-first-run-accounts | 3 | 3 | 1 → the **Email addresses** textarea; 2 → the **Role** select, showing **Member**; 3 → the **Copy invite link** button in the modal footer | 1 "Email addresses — one address per person, comma-separated." 2 "The role — the role the person lands with; it can be changed afterwards from the Members page." 3 "Copy invite link — creates the reusable link with the chosen role, for you to copy and pass on yourself." | OK | none — with no SMTP the submit reads **Create links**, so the reusable-link button is the control the page's "you copy them yourself" sentence is about |
| deploy-backup-destinations | 3 | 3 | 1 → the **Task name** field; 2 → the whole **RETENTION** row (daily 7, weekly 4, monthly 12, yearly 5); 3 → the **Upload archives to S3** checkbox | 1 "The task name — the label the task carries in the backup list." 2 "Retention — the four GFS counts (daily, weekly, monthly, yearly); they govern the local rotation only, never the off-site copies." 3 "Upload archives to S3 — the per-task opt-in. It only renders when the three variables above are set." | CORRECTED | **picture wrong**: box 2 was the `daily` input alone, and the sentence is about all four counts. Selector `[data-in="backupTaskRetention"]` → `.row:has([data-in="backupTaskRetention"])`, page re-shot. Legend item 3 also matched the rendered label **Upload archives to S3** rather than the shortened "Upload to S3" |
| deploy-vapid-push | 3 | 3 | 1 → the **Push** entry under NOTIFICATIONS; 2 → the **Enable** button beside "Push on this device"; 3 → the **Your devices** heading and its empty-state line | 1 "Push — the Notifications tab the surface lives under. It is hidden entirely when push is absent." 2 "Enable — the master switch for this browser: it asks for the notification permission and registers a subscription against the server's public key." 3 "Your devices — one row per registered subscription, with a test send and a delete per row." | CORRECTED | **picture wrong (harness artefact)**: headless Chromium hard-reports `Notification.permission === 'denied'`, so three rows carried a red **Browser blocked** badge — a fact about the capture browser, not the deployment. The capture context now reports the browser default (documented in `scripts/wiki-screenshots.mjs`, `newCaptureContext`), page re-shot |
| deploy-sso-oidc | 2 | 2 | 1 → the **Continue with Microsoft** button; 2 → the **Sign in** button | 1 "Continue with Microsoft — the SSO door. It renders only when OIDC_ENABLED and the base set are present; a partial config leaves the page exactly as it was." 2 "Sign in — the password door. Under OIDC_SSO_ONLY=true it disappears entirely, along with the fields above it, and the Microsoft button is the only way in." | OK | none — signed out on purpose: the claim the page makes is about the sign-in card, so this is the one capture taken in a cookie-less context |

## Detail — badge by badge

Same visual grammar as round 1: red rectangles with a white halo, each carrying a white number
in a red circle. Nothing below was boxed on empty space, on a disabled control, on a hidden
element, or clipped by a viewport edge.

### workspace-navigation — OK

Frame: **Home** of the seeded workspace, sidebar expanded at left, greeting and four metric
tiles in the content pane.

| badge | expected (legend) | observed (inside the box) | match |
|-------|-------------------|---------------------------|-------|
| 1 | "The workspace switcher — the current workspace's name and its switch menu." | The **Projects Studio** button with its logo, name and `chevrons-up-down` glyph, plus the panel-collapse button beside it. | yes |
| 2 | "A sidebar group — each bold heading (Workspace, Instance, Projects, Teams) gathers the entries beneath it." | The **WORKSPACE** heading and the eight entries under it (Overview, Dashboard, Projects, Tasks, Calendar, Timeline, Members, Activity). | yes |
| 3 | "Search — the Search or jump to… field opens the command palette." | The top-bar field showing **Search or jump to…** and the `Ctrl K` hint. | yes |

### keyboard-shortcuts — CORRECTED (picture)

Frame: **Settings → Keyboard shortcuts**, with the General group fully in frame and Create and
Navigate below it.

| badge | expected (legend) | observed (inside the box) | match |
|-------|-------------------|---------------------------|-------|
| 1 | "Keyboard shortcuts — the Settings menu entry that opens this list." | The **Keyboard shortcuts** nav entry, active, under PERSONAL. | yes |
| 2 | "A shortcut group — General, Create, Navigate: the same split as the tables on this page." | The **General** heading and the six rows it owns. | yes |
| 3 | "A shortcut row — the action on the left, its keys on the right." | The **Toggle dark mode** row: the label, and `MOD` `Shift` `L` at the right. | yes — after the two corrections above; the first attempt boxed one keycap of a chord, the second put badge 3 on top of badge 2 |

### favorites-my-tasks — OK

Frame: **My Tasks**, list mode, with Overdue (2), Today (0), Upcoming (5) and Completed (1).

| badge | expected (legend) | observed (inside the box) | match |
|-------|-------------------|---------------------------|-------|
| 1 | "List or calendar — the toggle between the grouped list and the calendar view." | The two-button seg control, **List** active. | yes |
| 2 | "A task group — Overdue, Today, Upcoming and Completed; each heading carries its count and collapses." | The **Overdue 2** heading with its chevron and add button. | yes |
| 3 | "A task — one row per assigned task, with its project, status, priority and due date." | **MKT-121 Budget approval** — Marketing Campaign, Review, Urgent, Nov 29. | yes |

### deploy-first-run-accounts — OK

Frame: the **Invite** modal over the Members roster, with no SMTP configured (submit reads
**Create links**).

| badge | expected (legend) | observed (inside the box) | match |
|-------|-------------------|---------------------------|-------|
| 1 | "Email addresses — one address per person, comma-separated." | The textarea with its `name@company.com, another@company.com` placeholder and the "Separate multiple addresses with commas" hint. | yes |
| 2 | "The role — the role the person lands with." | The **Role** select showing **Member**. | yes |
| 3 | "Copy invite link — creates the reusable link with the chosen role." | The footer's link-icon button, left of Cancel / Create links. | yes |

### deploy-backup-destinations — CORRECTED (picture)

Frame: the **New backup task** form on the Backup page, with S3 configured on the instance so
the destination toggle renders.

| badge | expected (legend) | observed (inside the box) | match |
|-------|-------------------|---------------------------|-------|
| 1 | "The task name — the label the task carries in the backup list." | The empty **Task name** input, with its Scope select beside it. | yes |
| 2 | "Retention — the four GFS counts (daily, weekly, monthly, yearly)." | The whole **RETENTION** row: the caption and the four number inputs (7 / 4 / 12 / 5). | yes — after the correction; the first attempt boxed only `daily` |
| 3 | "Upload archives to S3 — the per-task opt-in." | The **Upload archives to S3** checkbox. | yes |

### deploy-vapid-push — CORRECTED (picture)

Frame: **Settings → Notifications → Push**, with the server's generated keypair in place.

| badge | expected (legend) | observed (inside the box) | match |
|-------|-------------------|---------------------------|-------|
| 1 | "Push — the Notifications tab the surface lives under." | The **Push** nav entry, active, under NOTIFICATIONS. | yes |
| 2 | "Enable — the master switch for this browser." | The **Enable** button on the "Push on this device" row. | yes |
| 3 | "Your devices — one row per registered subscription." | The **Your devices** heading and "No device subscribed yet." | yes |

### deploy-sso-oidc — OK

Frame: the sign-in card, signed out, with OIDC configured in `pkce` mode so the Microsoft
button renders.

| badge | expected (legend) | observed (inside the box) | match |
|-------|-------------------|---------------------------|-------|
| 1 | "Continue with Microsoft — the SSO door." | The outlined button with the four-square Microsoft glyph, under the "or" divider. | yes |
| 2 | "Sign in — the password door." | The primary **Sign in** button, above the divider. | yes — and the password fields it depends on are visible above it, which is what the sentence contrasts with the SSO-only mode |

## Page ↔ image

| slug | page promises at the anchor | image shows | agree |
|------|-----------------------------|-------------|-------|
| workspace-navigation | Under "## The sidebar", the grouped sidebar, the search field that is not a sidebar row, and the collapse key. | Home with the expanded sidebar, the WORKSPACE group, and the top-bar search field. | yes |
| keyboard-shortcuts | The four tables listed in Settings → Keyboard shortcuts, with `MOD` explained. | The General group with its rows and keycaps, the nav entry, and the group heading. | yes |
| favorites-my-tasks | "## My Tasks" — everything assigned to you, triaged top-down, with the group headings. | My Tasks in list mode with its four groups and a row carrying project, status, priority and due date. | yes |
| deploy-first-run-accounts | "### Invite links and email" — invite from Members → Invite, and copy the links yourself when SMTP is unset. | The invite dialog with the address field, the role select and **Copy invite link**, submit reading **Create links**. | yes |
| deploy-backup-destinations | "### Enable the destination" — three variables turn the surface on, then the per-task opt-in appears in the create/edit form. | The New backup task form with **Upload archives to S3** rendered, next to the retention row the same page documents. | yes |
| deploy-vapid-push | "## Fail-absent" — the surface exists when the keypair is available, and is hidden otherwise. | The Push tab with its master switch and the empty device list. | yes |
| deploy-sso-oidc | The activation rule — the button appears only when the config is complete, and SSO-only removes the password door. | The sign-in card with both doors visible, the state the page contrasts against SSO-only. | yes |

## Privacy sweep

Every frame was re-read for anything that must not be public:

- **No credential.** The S3 values are fictional (`AKIAEXAMPLEKEYID` /
  `example-secret-not-a-real-key`) and never rendered — the form shows only the
  boolean result of their presence. The OIDC tenant and client IDs are all-zero
  and all-one GUIDs. No VAPID key is rendered on the Push screen.
- **No real address.** Every person in every frame is a `@projectsstudio.com`
  demo member; the invite field holds its own placeholder, not a typed address.
- **No invite URL.** The dialog shows the button that creates links, not a link —
  and the seeded workspace's URL is the throwaway `projects-studio` slug on
  `127.0.0.1`.
- **No task content from a real workspace.** The seeded project names (Website
  Redesign, Mobile App, Marketing Campaign, Product Launch, Design System) and
  the seeded tasks are the demo seed's own fixtures.

## Known non-determinism

Same as round 1, plus one addition: `deploy-vapid-push` depends on the server
generating a keypair on first boot. That is deterministic on a writable temp
`DATA_DIR` (the file is written once, on the first of the two boot phases), but it
would not be on a read-only one — where the screen correctly does not exist and
the capture would fail on its `waitFor`, which is the intended failure mode.

## Verdict

WIKI-12: satisfied — seven images inspected, 3 corrected, 4 clean. Together with
`136-VISUAL-REVIEW.md` (twelve images, 4 corrected) the record covers all nineteen
manifest captures, and no image failed its vision pass.
