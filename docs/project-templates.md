# Templates — guide

Two template systems coexist:

1. **User templates** (Phase 66) — created and managed in **Settings → Templates**,
   stored in the workspace document (`doc.templates[]`), instantiable from the
   task or project creation flows.
2. **The built-in starter catalogue** (legacy) — seven templates frozen in the code,
   offered only in the "New project" modal as a starting point.

## 1. User templates (Phase 66)

### Where they live

Each record in `doc.templates[]` carries exactly:

```
{ id, kind: 'task'|'project', name, icon, color, body, position,
  createdBy, createdAt, updatedAt }
```

- `body` is **kind-specific** and whitelisted by construction (D-04):
  - `task` → `title`, `notes`, `priority`, `subtasks[]` (tree `{ id, parentId, position, title, done, note, dueOffsetDays }`)
  - `project` → `name`, `description`, `status`, `teams[]`, `tasks[]` (template task
    tree with `dueOffsetDays`/`startOffsetDays`)
- Any unknown field is **silently dropped** — never rejected. No
  assignees/lead/members/milestones anywhere (D-14).
- Offsets (`dueOffsetDays`) are **absolute**: each subtask anchors to the
  instantiation day, never chained to the parent's computed date (D-07). A missing offset
  = no date at instantiation, never a default (D-08).

### The funnel

`src/core/templates.js` (zero DOM imports, same discipline as `subtree.js`):

- `normalizeTemplatesData(data, uid, { gate })` — the sink run on **every** write
  and read of the doc (mergeClientDoc, normalizeDoc, MCP mirror writeDoc): sanitization,
  wholesale rejection of cycled/too-deep trees (`subtaskCycle`/`subtaskDepth`),
  in-place healing of subtasks, rank-preserving renumbering of `position` (D-03).
  Unchanged records (byte-identical body) skip wholesale validation.
- `instantiateTemplate(tmpl, uid, today, keyFn)` — the pure builder: ids regenerated
  (D-16), subtask `parentId` remapped old→new, dates = day + offset.
- `landInstantiation(data, kind, built, opts)` — the landing in a single `mutate`:
  project (lead = creator, `seq` 200+, keys `<KEY>-201…`, activity row) or task.
- `templateFromItem(kind, item, today, extra)` — the inverse: "Save as template"
  from a live task or project (offsets = live date − today).

### The surfaces

- **Settings → Templates**: full CRUD, two tabs (Tasks / Project). UI in
  `src/features/template-ui.js` (lazy chunk) + modals in `src/overlays/modals.js`.
- **New task / new project modal**: "From a template" button
  (`openTemplatePicker`, `src/actions/templates.js`) → immediate instantiation.
- **Save-as**: `saveAsTemplate` on an existing task/project.

### Editing / adding via code

User templates are **data**, not code: to pre-fill a workspace (seed, demo),
inject records into `doc.templates[]` — the funnel sanitizes and renumbers them. See
`test/*.test.mjs` (templates) for exemplary D-02/D-04-compliant records.

## 2. Built-in starter catalogue (legacy)

Offered only in the "New project" modal (and onboarding) as a frozen set of
starting tasks. Three places:

1. **The catalogue** — `src/overlays/modals.js` (`TEMPLATES` array):

   ```js
   export const TEMPLATES = [
     { id: 'blank', icon: 'file', tasks: 0 },
     { id: 'product', icon: 'target', tasks: 6 },
     // … web, mkt, design, software, personal
   ];
   ```

   - `id`: stable stored value; **the array order = the display order**.
   - `icon`: an existing [Lucide](https://lucide.dev) name (`ic()` in `src/core/icons.js`).
   - `tasks`: number of starting tasks; `0` displays the description instead.

2. **The texts** — `src/locales/en.json` and `src/locales/fr.json`, keys
   `project.template.<id>.*` (`.name`, `.desc`, `.task.N`).

3. **The creation** — `createProject(f, tmplId)` (`src/actions/actions.js`): task 1 in
   `todo`/`high` assigned to the creator, the rest in `backlog`/`medium`, deadlines
   staggered (+5 days each). `blank` case: the project opens on the
   "overview" tab. Onboarding default: `tmpl: 'web'` in `src/core/store.js`.

### Adding a template to the catalogue

Example "event":

```js
// src/overlays/modals.js
{ id: 'event', icon: 'calendar', tasks: 5 },
```

```json
// src/locales/en.json (and the fr.json equivalent)
"project.template.event.name": "Event Planning",
"project.template.event.desc": "From concept to wrap-up",
"project.template.event.task.1": "Define goals & budget",
"project.template.event.task.2": "Book venue",
"project.template.event.task.3": "Send invitations",
"project.template.event.task.4": "Prepare materials",
"project.template.event.task.5": "Day-of checklist"
```

## 3. Import from an MD file (67-06, extended 67-07)

The Settings → Templates toolbar carries three controls: **Import .md** (file input,
filter `.md/.markdown/.txt`), **two Example buttons** (task / project — download a
complete example per kind via client-side Blob, no server route), and the **Hide built-in
starters toggle** (see §3.3). The parser (`src/core/template-md.js`, pure and DOM-free)
turns the file into a **draft** that opens in the ordinary editor: nothing is
saved before review + Save, and the funnel re-validates it like manual input.

### 3.1 Format

```markdown
---
kind: task              ← or `project` (default: task)
name: Weekly report
icon: clipboard         ← Lucide name, default: layers
color: blue             ← palette key, optional
priority: high          ← task only, optional
---
Template notes.         ← task: task notes / project: description

## +2d Collect the numbers    ← task: root subtask ; project: task
  Subtask note.               ← indented line under the title
### +2d Sales pipeline        ← ### = child of the last ## (2 levels)
## +3d Write the summary
## Send                        ← no offset = no date (D-08)
```

**Nesting (both kinds)**: `###` becomes a child of the last `##`, `####` a child
of the last `###` (3 levels for the project kind: `##` = task, `###` = root
subtask, `####` = child). An orphan `###`/`####` (no `##` above) is dropped.
Consecutive `####` are **siblings** (all children of the last `###`).

### 3.2 Offset semantics

- `+3d` / `-1d` / `7` → relative `dueOffsetDays` (absolutely anchored at
  instantiation, D-05/D-07); the same prefix works on `##`, `###` and `####`.
- Missing offset → **no date** (D-08 — never an invented default).
- Empty `##` title → the line is dropped (best-effort, never an empty node).

### 3.3 The "Hide built-in starters" toggle

The 6 thematic project starters from the creation modal (Product, Website, Marketing,
Design, Software, Personal — code catalogue `TEMPLATES` in `modals.js`, not
records) can be hidden: toggle in Settings → Templates, workspace pref
`prefs.hideStarters === true` (flag-stored convention of `permCreate`). **Blank project**
stays always visible. This hides the display, not the data — the built-in
catalogue remains in the code and onboarding (which runs before the workspace exists).

### 3.4 Extension: don't break the 500 kB gate

The import and toggle labels are EN in the lazy table
`src/features/template-md-labels.json` (consumed by `mdt()` in `template-ui.js`) and FR
under the `templates.import*` / `templates.hide*` keys of `fr.json` — the Rule-3 split
of 67-04 (parity asserted by `test/build-locales.test.mjs`).
⚠️ Two pitfalls: the icon scanner (`scripts/icons.mjs`) captures every quoted
kebab-lowercase token that exists in Lucide — the label key **must not** be named
`import` (a Lucide icon name → the whole icon enters the entry chunk). Hence
`importBtn`. And the downloadable examples are EN only: an FR twin would inline
French bytes into the template-ui chunk (the "no French bytes" gate of the EN build).

## Pitfalls to avoid

- **Forgetting a locale** (built-in catalogue): the name displays as a raw key in the
  missing language. The i18n scan gate (`npm run i18n:scan`) rejects it.
- **Misaligning `tasks` and the `task.N` keys**: broken or never-used titles.
- **Rebuilding subtask objects in a template pass**: the Phase 65 whitelist mutates
  **in place** — a `.map()` that recreates the objects drops
  `{ id, parentId, position }` and flattens the tree (pitfall documented in
  `src/core/templates.js`).
- **Titles frozen at creation** (both systems): an instantiated task stores the
  rendered title; switching the language later doesn't translate retroactively.
- **Cycled trees in a body**: rejected wholesale by the gate (never silently
  normalized) — healing only runs after validation.
