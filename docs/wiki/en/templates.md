---
title: Templates
section: user-guide
order: 10
lang: en
slug: templates
---

# Templates

Templates turn repeated setups into one click: a starter set of tasks for a
new project, or a reusable checklist for a task.

## Where templates live

![The Templates section in Settings, with three numbered callouts](assets/templates.png)

1. **Templates** — the Settings section that holds every starter.
2. **New template** — opens the editor on a blank template.
3. **An existing template** — the pencil edits it; the star favourites it, the bin deletes it.

**Settings → Templates** is the template home. It lists **task** and
**project** templates with a preview of their tasks and subtasks, a
**favorite** star, and a full editor (**New template**, or edit an existing
one): name, icon, color, and the task tree with optional due offsets.

## Built-in starters

A new project can start from one of the **six themed starter projects**
that ship with Projects Studio, or blank. If the starters get in the way, the toggle
**Hide built-in starters** in Settings → Templates removes them from the
create-project modal (Blank stays).

## Saving your own

- **Save as template** from an existing task or project — the template
  editor opens with everything pre-filled; adjust and save.
- Tasks and projects already created from a template are not affected when
  you edit or delete the template later.
- Favorite templates are pinned under **Favorites** in the template picker.

## Due offsets

A template's tasks can carry **due offsets** — a number of days relative to
the day the template is instantiated. "3" means "due three days after
creation". Leave the offset empty for no due date. This keeps a template
evergreen: instantiate "Product launch" today and every task lands on the
right day from today.

## Importing from Markdown

**Import .md** reads a Markdown file and turns it into a template draft —
the draft opens in the ordinary editor, so you **review before saving**; a
broken file imports nothing.

The format:

```
---
kind: task | project
name: Weekly report
icon: clipboard          # optional Lucide icon name
color: blue              # optional palette key
priority: high           # task templates only, optional
---

Notes or description text.

## +3d Fix the login     # a task (project kind) or root subtask (task kind)
### +4d Repro the crash  # a subtask of the previous heading
  notes for the subtask  # indented lines become the subtask's notes
```

- `kind` picks task or project template; `name` is required.
- `##` headings are tasks; `###` nest under the previous `##`; project
  templates allow a third level with `####`.
- `+3d` / `-2d` style offsets are relative days anchored at instantiation;
  a heading without an offset gets no due date.
- Downloadable examples ("Example: task" and "Example: project") are offered
  in the import dialog as starting points.

For the editor-facing format details, see the template import section of
the [Templates](templates.md) page.
