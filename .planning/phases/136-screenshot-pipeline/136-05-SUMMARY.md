---
phase: 136-screenshot-pipeline
plan: 05
subsystem: docs
tags: [wiki, screenshots, figures, i18n, french, manifest, markdown-renderer]

# Dependency graph
requires:
  - phase: 136-screenshot-pipeline
    provides: 136-01's block-image renderer rule (image line + one blank line + ordered list → figure/figcaption/ol) and 136-04's twelve committed annotated PNGs
  - phase: 135-wiki-site
    provides: the /wiki/ shell, the locked front-matter schema, and the EN/FR 1:1 pairing gate
provides:
  - Twelve capture pages, in both languages, each carrying exactly one figure and one numbered legend
  - A corpus↔manifest↔assets contract test (test/wiki-figures.test.mjs) that fails on any arity or asset drift
  - French legends written in the corpus's own register, on the same flat PNG (D-16)
affects: [136-06, 137]

actuals:
  tokens: 12669
  tasks: 3
  commits: 8
  plan_head_before: 972383dcc2a2d96ada4376a3ad855d68f20a5407
  plan_head_after: 05260d9a8edfa2f9decf7b11f13866d5eb839bc2

tech-stack:
  added: []
  patterns:
    - "Figure block: `![alt](assets/<slug>.png)` + ONE blank line + a numbered list — the renderer turns exactly that into <figure><a><img></a><figcaption><ol>"
    - "Corpus tests render pages through parseWikiDoc+renderMarkdown and assert on the HTML, never on the markdown source"

key-files:
  created:
    - test/wiki-figures.test.mjs
  modified:
    - docs/wiki/en/projects-and-views.md
    - docs/wiki/en/tasks.md
    - docs/wiki/en/settings.md
    - docs/wiki/en/search-command-palette.md
    - docs/wiki/en/templates.md
    - docs/wiki/en/members-roles.md
    - docs/wiki/en/teams.md
    - docs/wiki/en/notifications-inbox.md
    - docs/wiki/en/deploy-webhooks.md
    - docs/wiki/en/deploy-backups-restore.md
    - docs/wiki/en/mcp-connect-agent.md
    - docs/wiki/en/deploy-key-custody-totp.md
    - docs/wiki/fr/projects-and-views.md
    - docs/wiki/fr/tasks.md
    - docs/wiki/fr/settings.md
    - docs/wiki/fr/search-command-palette.md
    - docs/wiki/fr/templates.md
    - docs/wiki/fr/members-roles.md
    - docs/wiki/fr/teams.md
    - docs/wiki/fr/notifications-inbox.md
    - docs/wiki/fr/deploy-webhooks.md
    - docs/wiki/fr/deploy-backups-restore.md
    - docs/wiki/fr/mcp-connect-agent.md
    - docs/wiki/fr/deploy-key-custody-totp.md

key-decisions:
  - "The manifest's targets[].label, not the plan's draft prose, is the legend's ground truth — three labels were re-scoped in 136-04 and the legends follow the shipped PNGs"
  - "Every legend sentence was checked against the app source, not just against the manifest: the view tabs are overview/board/list/table/calendar/timeline/files/activity (no Gantt tab despite the chart-gantt icon), the notification filter has exactly two values (all, unread), and the backup history row carries type/status/initiator/date with no size column"
  - "deploy-key-custody-totp gets a two-item legend because its manifest declares two targets — the manifest permits 2–4, so a shorter legend is the truthful one rather than a padded third item"
  - "The French key-custody legend's first item reads 'Connexion en deux étapes' (settings.tfa.nav), the label the French Settings page actually shows, not the page title 'Garde des clés et rotation TOTP'"

patterns-established:
  - "Figure legends are an ordered list immediately after the image, so the renderer's block-image rule keeps them attached to <figcaption> — two blank lines silently detaches the legend into a body <ol>"
  - "A corpus test that needs ground truth imports it (SHOTS from scripts/wiki-screenshots.manifest.mjs) instead of restating counts"

requirements-completed: [WIKI-11]

coverage:
  - id: D1
    description: "All twelve capture pages carry exactly one figure with a numbered legend whose arity matches the manifest's targets, in English and French"
    requirement: WIKI-11
    verification:
      - kind: unit
        ref: "test/wiki-figures.test.mjs#coverage: exactly the twelve capture pages carry a figure, in both languages"
        status: pass
      - kind: unit
        ref: "test/wiki-figures.test.mjs#legend arity: item count equals the manifest target count, and FR equals EN"
        status: pass
    human_judgment: false
  - id: D2
    description: "Each figure renders as linked image + <figcaption><ol>, with no second image, no lightbox and no client script"
    requirement: WIKI-11
    verification:
      - kind: unit
        ref: "test/wiki-figures.test.mjs#no client-side machinery: the figure is inert markup and the page loads only the three wiki scripts"
        status: pass
    human_judgment: false
  - id: D3
    description: "Every referenced PNG exists and no committed PNG is an orphan"
    requirement: WIKI-11
    verification:
      - kind: unit
        ref: "test/wiki-figures.test.mjs#assets both ways: every figure resolves to a file, and no PNG is an orphan"
        status: pass
    human_judgment: false
  - id: D4
    description: "The French legend reads as real French and matches the French UI labels the screenshot shows"
    requirement: WIKI-11
    verification: []
    human_judgment: true
    rationale: "Register, glossary and UI-label fidelity are editorial judgements; the test can prove a legend exists and has the right arity, not that 'Connexion en deux étapes' is the wording a French user would expect to see on that screen."

duration: 20min
completed: 2026-12-01
status: complete
---

# Phase 136 Plan 05: Figures and translated legends in the wiki corpus Summary

**Twelve capture pages now carry one figure and one numbered legend each, in English and French, with a test that fails if any legend stops describing the boxes actually drawn in the PNG.**

## Performance

- **Duration:** 20 min
- **Started:** 2026-12-01T22:49:23Z
- **Completed:** 2026-12-01T23:08:53Z
- **Tasks:** 3
- **Files modified:** 25 (24 pages + 1 test)

## Accomplishments

- `docs/wiki/en/*.md` — the twelve capture pages each gained one figure at the anchor their section calls for: the six views, the task drawer, the General settings grid, the command palette, the template list, the member list, team cards, the notification filter, the Webhooks tab, the backup console, the API-keys section, and the two-step sign-in section.
- `docs/wiki/fr/*.md` — the same twelve figures, pointing at the same flat PNG (D-16: the image is shared, the legend is translated), with French legends written in the corpus's register: vouvoiement, sentence case, U+00A0 before `:`, U+202F before `;`, and the glossary's terms (`sauvegarde`, `clé API`, `modèles`, `authentification à deux facteurs`, `barre latérale`).
- `test/wiki-figures.test.mjs` — the full triangle, not just a smoke test: exactly the manifest slugs carry a figure in both languages; one `<figure>`, one linked `<img>`, one `<figcaption>` with an `<ol>` per page; legend item count equals `targets.length` and FR equals EN; every asset resolves and no committed PNG is an orphan; the figure is inert markup (no script, no lightbox, no inline style); and the first legend item survives tag-stripping, proving the caption is text and not pixels.

## Task Commits

Each task was committed atomically:

1. **Task 1: first corpus figure (tracer)** — `0d0de275` (feat)
2. **Task 2: figures on the other eleven English pages** — `1fe11905` (feat)
3. **Task 3: French legends + the full corpus contract** — `f815e596` (feat)
4. **Legend accuracy pass** — `4d624db8` (fix)
5. **Workspace legend restored to the plan's wording** — `05260d9a` (revert)

**Plan metadata:** `d39b62eb` (docs: complete plan), `de2d759d` (state/roadmap), `55820af8` (summary: accuracy pass), plus this SUMMARY update — 8 commits in total between `plan_head_before` and `plan_head_after`.

## Files Created/Modified

- `test/wiki-figures.test.mjs` — renders each page through `parseWikiDoc` + `renderMarkdown` and asserts the corpus↔manifest↔assets triangle
- `docs/wiki/{en,fr}/projects-and-views.md` — figure under "The six views" / "Les six vues", three items
- `docs/wiki/{en,fr}/tasks.md` — under "What a task carries" / "Ce que porte une tâche", three items
- `docs/wiki/{en,fr}/settings.md` — at the end of General, three items
- `docs/wiki/{en,fr}/search-command-palette.md` — after the opening paragraph, three items
- `docs/wiki/{en,fr}/templates.md` — under "Where templates live" / "Où vivent les modèles", three items
- `docs/wiki/{en,fr}/members-roles.md` — after the invites paragraph, three items
- `docs/wiki/{en,fr}/teams.md` — after the management bullets, three items
- `docs/wiki/{en,fr}/notifications-inbox.md` — after the opening paragraph, three items
- `docs/wiki/{en,fr}/deploy-webhooks.md` — before the operational notes, three items
- `docs/wiki/{en,fr}/deploy-backups-restore.md` — directly under "Backups" / "Sauvegardes", before the "a Docker volume is not a backup" warning, three items
- `docs/wiki/{en,fr}/mcp-connect-agent.md` — directly under "Create an API key" / "Créer une clé API", before step 1, three items
- `docs/wiki/{en,fr}/deploy-key-custody-totp.md` — before "Key generation & injection", **two** items

## Decisions Made

- **The shipped PNG is the legend's ground truth.** Three of the manifest's selectors were re-scoped during 136-04, so the legends describe what the captures actually show — not the plan's draft prose where the two differ.
- **Every legend sentence was verified against the app source.** The view tabs are `overview, board, list, table, calendar, timeline, files, activity` — there is no Gantt tab, even though the timeline entry uses a `chart-gantt` icon, so the legend names the tab "Timeline". The notification filter has exactly two values (`all`, `unread`). The backup history row carries type, status, initiator and date — no size column — so the legend says "status, who started them and when".
- **A two-item legend on the key-custody runbook is the truthful one.** Its manifest declares two targets; the schema permits 2–4, so padding a third item would have invented a box the PNG does not draw.
- **French legends name the controls as the French UI labels them.** The key-custody page's first item is "Connexion en deux étapes" (`settings.tfa.nav`), not the page title; the API-keys item is "Clés API" (`settings.apikeys.nav`) under "Sécurité" (`settings.group.security`).

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] French key-custody legend named the wrong control**
- **Found during:** Task 3 (French legends)
- **Issue:** The first draft item read "Authentification à deux facteurs", but the French Settings page renders that section as "Connexion en deux étapes" (`settings.tfa.nav`); the legend would have described a heading the screenshot does not show.
- **Fix:** Rewrote the item to "Connexion en deux étapes — sous **Sécurité** dans les paramètres", keeping the glossary term where the body text uses it.
- **Files modified:** `docs/wiki/fr/deploy-key-custody-totp.md`
- **Verification:** `node -e` against `src/locales/fr.json` confirms `settings.tfa.nav = "Connexion en deux étapes"`; the rendered figure text was re-read.
- **Committed in:** `f815e596` (Task 3 commit)

**2. [Rule 1 - Bug] tasks.md legend followed the plan's draft, which named a box the PNG does not draw**
- **Found during:** Task 2
- **Issue:** The plan's Task 2 text for `tasks.md` listed "the comment box" as item 3, but 136-04 re-scoped that selector to `.drawer .kv` — the properties grid — because the comment box sits below the 900 px fold and an off-frame target is a hard capture failure.
- **Fix:** Wrote the legend against the shipped PNG: the drawer, **Done**, and the properties grid (status, priority, assignee, dates, labels, estimate, blockers).
- **Files modified:** `docs/wiki/en/tasks.md`, `docs/wiki/fr/tasks.md`
- **Verification:** `test/wiki-figures.test.mjs` arity check plus a visual read of `docs/wiki/assets/tasks.png`.
- **Committed in:** `1fe11905` / `f815e596`

**3. [Rule 1 - Bug] Five legends described a neighbouring control rather than the box**
- **Found during:** Post-commit verification — reading each committed PNG against the manifest selector that drew the box
- **Issue:** `members-roles` missed the "(you)" marker that is the point of box 1 and said "Roles" where the UI says "Roles & permissions"; `templates` credited box 2 with the neighbouring Import .md button and box 3 with reordering (the pencil only edits); `search-command-palette` put the footer's key hints inside the results box; `deploy-webhooks` conflated the endpoint URL with the one-time signing secret; `projects-and-views` omitted the drag affordance its manifest label names.
- **Fix:** Rewrote all five in both languages to describe exactly what the box encloses, verified against `src/pages/members.js`, `src/features/template-ui.js`, `src/overlays/webhooks-settings.js` and `src/views/board.js`.
- **Files modified:** `docs/wiki/{en,fr}/{members-roles,templates,search-command-palette,deploy-webhooks,projects-and-views}.md`
- **Verification:** `node --test test/wiki-figures.test.mjs test/wiki-site.test.mjs test/wiki-phase-gate.test.mjs test/wiki-structure.test.mjs` — 59/59 pass; rendered figure text re-read in both languages.
- **Committed in:** `4d624db8`

---

**Total deviations:** 3 auto-fixed (3 bugs)
**Impact on plan:** Correctness only — every fix makes a legend describe the pixels it is attached to, which is the whole contract this plan exists to establish. No scope creep.

## Issues Encountered

- The full `npm test` run intermittently fails one pre-existing backup-sweep test (`skipped_overlap`) under load; a clean re-run gives the baseline plus this plan's seven tests: **3098 tests, 3066 pass, 0 fail, 32 skipped**.
- `npm run lint` remains RED with the 27 pre-existing errors recorded in the plan — none fixed, none added.

## User Setup Required

None — no external service configuration required.

## Next Phase Readiness

- The corpus now carries all twelve figures with truthful, translated legends; 136-06 (the manifest↔corpus audit and any re-capture) can diff against `test/wiki-figures.test.mjs` rather than re-deriving the triangle by hand.
- One judgement is deliberately left to a human (coverage D4): whether the French legends read as native French to a native reader. Everything mechanical is pinned.

---
*Phase: 136-screenshot-pipeline*
*Completed: 2026-12-01*

## Self-Check: PASSED

- FOUND: test/wiki-figures.test.mjs
- FOUND: docs/wiki/en/projects-and-views.md
- FOUND: docs/wiki/fr/deploy-key-custody-totp.md
- FOUND: docs/wiki/assets/deploy-key-custody-totp.png
- FOUND: 0d0de275
- FOUND: 1fe11905
- FOUND: f815e596
- FOUND: 4d624db8
- FOUND: 05260d9a
