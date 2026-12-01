# Phase 136: Screenshot Pipeline - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md — this log preserves the alternatives considered.

**Date:** 2026-12-01
**Phase:** 136-Screenshot Pipeline
**Areas discussed:** Screenshot inventory, Annotation style & rendering, Capture language, Reproducibility contract, Image presentation, Verification loop

---

## Screenshot inventory

| Option | Description | Selected |
|--------|-------------|----------|
| UI-heavy pages only (~8 shots) | One hero shot for pages that describe visible UI; text/CLI pages stay text-only | ✓ |
| One per user-guide page (14) | Uniform coverage including thin pages (keyboard shortcuts, PWA install) | |
| Broad + step sequences (~25) | 1–2 shots per page plus multi-step flows | |

**User's choice:** UI-heavy pages only (~8 shots)
**Notes:** Economy over uniformity — every image should earn its place.

## Developer-guide coverage

| Option | Description | Selected |
|--------|-------------|----------|
| The 3 UI-bearing operator pages | Webhooks settings, backup console, API keys; rest of the dev guide text-only | ✓ |
| No dev-guide screenshots | Pipeline stays a user-guide concern | |
| All operator pages with any UI | Including marginal terminal panels | |

**User's choice:** The 3 UI-bearing operator pages
**Notes:** Policy is "UI-bearing operator pages only"; the exact three are confirmed during research against the real screens.

## Framing

| Option | Description | Selected |
|--------|-------------|----------|
| Full-viewport hero per page | One 1440×900 capture with boxes pointing at controls, showing where things live | ✓ |
| Hero + element crop where it helps | Adds tight `locator.screenshot()` crops (~16 images, two capture modes) | |
| Element crops only | Sharp and small, but no surrounding context and little for a box to point at | |

**User's choice:** Full-viewport hero per page
**Notes:** Annotated boxes need surrounding context to be meaningful.

## Annotation rendering

| Option | Description | Selected |
|--------|-------------|----------|
| Bake an SVG overlay into the PNG | Inject absolutely-positioned overlay from `boundingBox()`, then capture — zero deps | ✓ |
| Sidecar JSON drawn by the wiki client | Re-annotate without re-capturing, but boxes break on resize and add client JS | |
| No annotations | Fails WIKI-11 as written | |

**User's choice:** Bake an SVG overlay into the PNG
**Notes:** Node has no built-in image library and new dependencies are off the table.

## Callout content

| Option | Description | Selected |
|--------|-------------|----------|
| Box + number in image, legend in markdown | Translatable, searchable, a11y-friendly, editable without re-running | ✓ |
| Everything baked into the PNG | Self-contained but English-only, unsearchable | |
| One red box, no numbers | Cannot distinguish multiple controls on one page | |

**User's choice:** Box + number in image, legend in markdown

## Annotation targets

| Option | Description | Selected |
|--------|-------------|----------|
| Manifest file next to the script | One reviewable file: slug → route, state, `{ selector, n, label }` | ✓ |
| Directives inside the markdown pages | Page and image stay in sync, but selectors live in the policed corpus | |
| Auto-derive from `data-testid` | No manifest, but no way to say which controls matter | |

**User's choice:** Manifest file next to the script

## Capture language

| Option | Description | Selected |
|--------|-------------|----------|
| EN captures only, manifest language-ready | ~11 images; FR is a later data addition; FR pages show an English UI for now | ✓ |
| Per-language from day one | ~22 images, doubles run and verification | |
| EN only, permanently | Cheapest, documented as deliberate | |

**User's choice:** EN captures only, manifest language-ready

## Entrypoint

| Option | Description | Selected |
|--------|-------------|----------|
| `scripts/wiki-screenshots.mjs` + npm script | Matches the roadmap wording; own throwaway instance; never in `npm test` | ✓ |
| A Playwright spec under `e2e/` | Reuses the harness but puts a browser+boot step in the e2e path | |
| Both: script + freshness e2e test | Best long-term guard, more moving parts now | |

**User's choice:** `scripts/wiki-screenshots.mjs` + `npm run wiki:screenshots`

## Capture definition

| Option | Description | Selected |
|--------|-------------|----------|
| Light, 1440×900, DPR 2 | Crisp on retina and in the content column; dark mode a documented gap | ✓ |
| Light + dark pairs | ~22 images, doubles run and verification | |
| 1280×800, DPR 1 | Smallest files, visibly soft when scaled up | |

**User's choice:** Light, 1440×900, DPR 2

## Demo data

| Option | Description | Selected |
|--------|-------------|----------|
| Built-in seed + minimal API fixtures | App's own demo dataset, plus a webhook/API key where the seed lacks state | ✓ |
| Built-in seed only | Simplest, but operator screens show empty states | |
| API fixtures only | Maximum control, re-implements the demo dataset | |

**User's choice:** Built-in seed + minimal API fixtures

## Image presentation

| Option | Description | Selected |
|--------|-------------|----------|
| Figure + caption, click opens full size | `<figcaption>` legend, max-width 100%, image linked to the full-res PNG; zero JS | ✓ |
| Figure + caption + JS lightbox | Better reading experience, another module and tests to own | |
| Plain inline image | Simplest renderer change, but nowhere for the legend | |

**User's choice:** Figure + caption, click opens full size

## Verification loop

| Option | Description | Selected |
|--------|-------------|----------|
| Agent vision pass + committed review record | Open every PNG, check each box against its legend, iterate, commit expected vs observed | ✓ |
| Human review only | Fastest, but no artifact behind WIKI-12 | |
| Automated geometry assertions only | Proves geometry, not that the box lands on the right thing | |

**User's choice:** Agent vision pass + committed review record

---

## the agent's Discretion

- The exact three operator pages (policy decided, list confirmed against real screens).
- Asset naming and directory layout under `docs/wiki/assets/`.
- Manifest format and schema shape.
- Overlay visual details (stroke width, badge geometry, arrowheads, contrast).
- How `wiki-md.js` emits the figure.
- How the throwaway instance is booted.
- How the manifest-completeness fence replaces the `.gitkeep` fence.

## Deferred Ideas

- French-UI captures (manifest is language-keyed; additive later).
- Dark-mode captures.
- Step sequences and element crops.
- In-page lightbox.
- A freshness e2e test tying committed images to the manifest (better suited to Phase 137's integration wave).
