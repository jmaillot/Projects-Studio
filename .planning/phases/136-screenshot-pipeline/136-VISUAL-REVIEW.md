phase: 136
source: docs/wiki/assets/*.png + scripts/wiki-screenshots.manifest.mjs + docs/wiki/en/*.md
status: in progress
total: 12
inspected: 1
corrected: 0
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
| projects-and-views | 3 | 3 | 1 → the active **Board** tab in the view-tab strip; 2 → the **gear** at the right end of the project header; 3 → the first task card in the **Backlog** column | 1 "View tabs — Board, List, Table, Calendar, Timeline and Files, all reading the same tasks." 2 "Project settings — the gear beside the project name; **Webhooks** lives inside it." 3 "A task card — drag it between columns; click it to open the task drawer." | OK | none — box 2 sits at the right end of the project header row rather than immediately beside the title, which the legend's "beside the project name" understates; the control is the settings gear and the box is on it |

## Detail — projects-and-views

Frame: the Board view of project **Website Redesign**, sidebar visible on the left, four
board columns (Backlog 4, To Do 5, In Progress 3, Review 2) and a fifth column cut by the
viewport's right edge because the board scrolls horizontally — that is the app's own layout,
not a clipped annotation. Three red boxes with a white halo, three white-on-red numbered
circles, all fully inside the frame.

| badge | expected (legend) | observed (inside the box) | match |
|-------|-------------------|---------------------------|-------|
| 1 | "**View tabs** — Board, List, Table, Calendar, Timeline and Files, all reading the same tasks." | The **Board** tab, highlighted as the active tab, inside the tab strip that also renders Overview, List, Table, Calendar, Timeline, Files, Activity and a saved "High priority" view. | yes — the box is on the view-tab strip, on its active tab. The legend enumerates the six views the page's table documents; the strip additionally shows Overview, Activity and the saved view. |
| 2 | "**Project settings** — the gear beside the project name; **Webhooks** lives inside it." | The **gear icon** at the right end of the project header row, between the **Export** button and the `…` overflow menu. | yes — it is the project-settings gear. "Beside the project name" is loose: the name is at the left of that same header row, the gear at its right end. |
| 3 | "**A task card** — drag it between columns; click it to open the task drawer." | The **"Write homepage copy"** card at the top of **Backlog** — label chips (Content), title, `WEB-130`, priority glyph, due date `Dec 19`, assignee avatar. | yes |

Nothing is boxed on empty space, on a disabled control, on a hidden element, or clipped by a
viewport edge; no box encloses the whole page.
