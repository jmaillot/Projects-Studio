# Phase 136: Screenshot Pipeline - Context

**Gathered:** 2026-12-01
**Status:** Ready for planning

<domain>
## Phase Boundary

A re-runnable Node script in `scripts/` that boots a throwaway Projects Studio instance on loopback with the app's own demo seed, drives it with Playwright, captures full-viewport screenshots of the UI-bearing wiki pages, bakes red boxes and numbered callouts derived from `locator.boundingBox()` into each PNG, writes them under `docs/wiki/assets/`, and updates the wiki pages to embed them as figures with translated numbered legends.

The phase therefore also owns the wiki markdown renderer's **image support** — `src/core/wiki-md.js` renders zero images today, so `![alt](assets/…)` is not a usable path until this phase adds it — and the retirement of the phase-135 assets fence that asserts `docs/wiki/assets/` holds only `.gitkeep`.

**Out of scope (Phase 137):** the sidebar Help-popover link and README link, the milestone-end owner-rulings audit, CHANGELOG.

**Carried forward from Phases 134/135 (binding):**
- `/wiki/assets/*` already maps to `docs/wiki/assets/` with path containment and immutable caching — the output directory and its serving route exist; this phase only fills it.
- Zero new runtime npm dependencies. Playwright (`@playwright/test`) is already a devDependency and is the sanctioned capture tool.
- The corpus is EN/FR paired 1:1; a page's slug is its filename. Adding images must not disturb `test/wiki-structure.test.mjs`.
- The product is named **Projects Studio** — "gr8r" never appears in user-facing pages or in a screenshot's alt text.
- Wiki pages carry CSP `script-src 'self'` — no inline script, ever; external modules only.
- `src/wiki/wiki.css` uses design tokens only, zero hardcoded colors.
</domain>

<decisions>
## Implementation Decisions

### Screenshot inventory
- **D-01:** Capture **only pages that describe visible UI** — roughly eight user-guide pages (projects & views, tasks, settings, search & command palette, templates, members & roles, teams, notifications & inbox) — rather than one shot per user-guide page. Pages whose content is text or CLI stay text-only. — **Reversibility:** reversible — adding a manifest entry adds a shot.
- **D-02:** The three operator pages that genuinely have a UI are captured too (webhooks settings panel, backup console, API-key/TOTP surface); the rest of the developer guide stays text-only. The exact three are confirmed against the real screens during research — the decision is the **policy** (UI-bearing operator pages only), not a frozen list.
- **D-03:** Exactly **one image per page** — no step sequences, no element crops. A page that walks through a flow gets a single annotated view of the screen that flow lives on.

### Annotation
- **D-04:** Annotations are **baked into the PNG** by injecting a **fixed-position** SVG overlay (viewport-sized, `inset: 0`) into the page before capture, with every box/arrow/badge coordinate derived from `locator.boundingBox()` on the target element. `fixed` is load-bearing, not stylistic: `boundingBox()` returns main-frame viewport coordinates, so an `absolute` layer would disagree with them the moment the page is scrolled. No post-processing and no image library — Node has none built in and new dependencies are off the table.
- **D-05:** The PNG carries a **red box plus a numbered badge** per annotated control; the **numbered legend lives in the markdown caption** below the image. The legend is therefore translated, searchable, screen-reader accessible, and editable without re-running the pipeline. No legend text is rasterised.
- **D-06:** Annotation targets are declared in a **manifest file next to the script**, mapping page slug → route, UI state to establish, and `{ selector, n, label }` entries. The corpus stays pure content; the pipeline is the single place to audit what each image claims to show.

### Capture language
- **D-07:** **English-UI captures only** for now. The manifest schema is keyed by language from day one so French captures are a data addition later, not a redesign. French wiki pages display an English UI in screenshots — a documented, deliberate gap for this phase. — **Reversibility:** reversible — per-language capture is additive.

### Reproducibility
- **D-08:** The pipeline is a **standalone script** — `scripts/wiki-screenshots.mjs`, run via `npm run wiki:screenshots` — that owns its throwaway instance. It is **never part of `npm test`** (a browser download and a full app boot do not belong in the unit-test path).
- **D-09:** A capture is defined as **light theme, 1440×900 viewport, `deviceScaleFactor: 2`, English UI**. Crisp on retina and in the wiki content column; dark mode is a documented gap, not a capture target.
- **D-10:** Demo data is the **app's own seed** (`SEED_DATA` default — fictional `@projectsstudio.com` people, projects, boards, tasks, relative timestamps computed at seed time so re-runs match), plus **minimal API-created fixtures** only where a screen needs state the seed lacks (a webhook, an API key).
- **D-11:** In the page, a screenshot renders as a **`<figure>` with a `<figcaption>` holding the numbered legend**, at `max-width: 100%` of the content column, with the image wrapped in a link to the full-resolution PNG so a click opens it natively in the browser. No lightbox, no new client JS.

### Verification
- **D-12:** WIKI-12 is discharged by an **agent vision pass plus a committed review record**: after a run, every PNG is opened and each numbered box checked against the control its legend names; the manifest is corrected and the script re-run until clean; a per-image record of expected vs observed is committed. "Visually verified" therefore has evidence behind it, not an assertion.

### Resolved at plan time (2026-12-01, after research)
- **D-13:** Output stays **PNG**. Measured: 12 shots at 2880×1800, 218–424 KB each, **≈3.6 MB total**. WebP would roughly halve it, but PNG is lossless and D-11 already names it. — **Reversibility:** reversible — re-running the script in another format is a script change plus a re-link.
- **D-14:** Google Fonts are **blocked during capture**. Screenshots render in the `ui-sans-serif` fallback so the run is deterministic and offline; the typeface differs from production, the layout does not. — **Reversibility:** reversible.
- **D-15:** The operator set is **all three** UI-bearing pages — `deploy-webhooks`, `deploy-backups-restore`, and **both** `mcp-connect-agent` (API keys) and `deploy-key-custody-totp` (TFA) — **12 captures total**. — **Reversibility:** reversible — dropping a manifest entry drops a shot.
- **D-16:** **One asset file per slug**, shared by the EN and FR page (`docs/wiki/assets/<slug>.png`). The `/wiki/assets/*` route is flat-only — the server rejects any subdirectory — so per-language files would need a `slug.fr.png` suffix later. — **Reversibility:** reversible — a rename plus two link updates per page.

### the agent's Discretion
- The manifest file's format and schema shape.
- Overlay visual details — stroke width, badge geometry, arrowheads, contrast handling on light backgrounds.
- How `src/core/wiki-md.js` emits the figure (new block rule vs an extension of the existing link handling).
- How the throwaway instance is booted (mirroring `e2e/server.mjs` vs a leaner spawn of its own).
- How the manifest-completeness fence replaces the phase-135 `.gitkeep` fence.
</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Phase scope and requirements
- `.planning/ROADMAP.md` §"Phase 136: Screenshot Pipeline" — goal and the three success criteria
- `.planning/REQUIREMENTS.md` — WIKI-10, WIKI-11, WIKI-12 (verbatim acceptance text)
- `.planning/phases/135-wiki-site-at-wiki/135-CONTEXT.md` — binding decisions from the phase that built the site (assets route, CSP, tokens, caching)

### The corpus this phase edits
- `docs/wiki/en/*.md` + `docs/wiki/fr/*.md` — 31 pages per language; the pages receiving figures
- `.planning/phases/134-docs-triage-wiki-content-structure/134-OUTLINE.md` — the authoritative page inventory, sections and order
- `.planning/phases/134-docs-triage-wiki-content-structure/134-CONTEXT.md` — D-01..D-11 owner rulings (no hardcoded GitHub URLs, SSO disclosure fence, product naming)
- `docs/i18n-fr-glossary.md` — FR terminology for the legends

### Rendering and serving
- `src/core/wiki-md.js` — the wiki markdown renderer; renders **zero images** today, so image support is new work here
- `src/core/wiki-site.js` — the page shell and chrome labels (EN/FR dict) that surround the content
- `src/wiki/wiki.css` — wiki stylesheet; figure/figcaption styling goes here, tokens only
- `server.js` ~13998 (`WIKI_ASSETS_DIR`) and ~14151 (`/wiki/assets/*` route) — the containment-guarded, immutable-cache route that serves the output
- `test/wiki-phase-gate.test.mjs:410` — the fence asserting `docs/wiki/assets/` holds only `.gitkeep`; this phase retires it

### Test and harness patterns to reuse
- `test/wiki-structure.test.mjs` — front-matter schema, EN/FR pairing, SSO fence; images must not break it
- `test/wiki-site.test.mjs`, `test/wiki-i18n.test.mjs` — renderer and chrome test patterns
- `e2e/server.mjs` — the throwaway-instance wrapper (mkdtemp `DATA_DIR`, loopback port, graceful shutdown)
- `e2e/helpers/setup.mjs` — API-driven fixture creation against a live instance
- `e2e/playwright.config.mjs` — Playwright configuration conventions (locale, worker count, graceful shutdown)
- `src/data/seed.js` — the demo dataset the pipeline seeds from
- `scripts/export-seed.mjs` + `npm run seed:json` — how the browser seed is exported outside a browser
</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- `e2e/server.mjs`: already boots `server.js` with a fresh `mkdtemp` `DATA_DIR` on a loopback port and cleans up on shutdown — the throwaway-instance pattern, including the stale-build guard.
- `e2e/helpers/setup.mjs`: fixtures created through the real API with per-run identities, plus the `assertServerUp` readiness guard.
- `/wiki/assets/*` route: containment-guarded and immutable-cached — no server change is needed to serve new files, only to keep the route's assumptions true.
- `sendFile()` ETag/gzip path: static assets already revalidate correctly.
- `@playwright/test` is a devDependency with browsers installable — no new dependency for capture.

### Established Patterns
- Node built-in test runner (`node --test test/*.test.mjs`) is the only test harness; the screenshot pipeline must not join it.
- Zero new runtime dependencies is a standing project convention; image compositing must stay in-browser.
- `prettier` (printWidth 160, `arrowParens: "avoid"`) is enforced; do not reformat whole files.
- CSS is token-driven (`var(--…)`) with no literal colors, asserted by a gate test.
- CSP `script-src 'self'`: any injected overlay must be created by the script's own `page.evaluate`, not by a `<script>` tag in the page.

### Integration Points
- `src/core/wiki-md.js` gains image rendering; the figure/caption markup it emits is styled by `src/wiki/wiki.css`.
- The corpus pages gain figures; `test/wiki-structure.test.mjs` and the phase gate must accept them.
- `test/wiki-phase-gate.test.mjs`'s `.gitkeep`-only fence is replaced by a manifest-completeness fence (every manifest entry has an asset, every referenced asset exists).
</code_context>

<specifics>
## Specific Ideas

- 1440×900 at DPR 2, light theme, English UI — one full-viewport image per page.
- Red box + numbered badge in the image; the numbered legend under the image, in the page's language.
- Clicking an image opens the full-resolution PNG in the browser tab — native zoom, no lightbox.
- The developer guide is text-only except the operator pages that actually have a screen.
- French readers see an English UI for now; the manifest is structured so FR captures can be added later.
</specifics>

<deferred>
## Deferred Ideas

- **French-UI captures** — manifest is language-keyed so this is a data addition; deferred until the English pipeline is proven.
- **Dark-mode captures** — light theme only this phase; dark screenshots would double the run and the visual-verification loop.
- **Step sequences and element crops** — one hero shot per page now; multi-image flows are a later enhancement.
- **Directional arrows** — WIKI-11 lists "red boxes, arrows, numbered callouts" among the annotation vocabulary; the owner's D-05 chose boxes plus numbered badges, which already disambiguate several controls on one screen. An arrow would need a second geometry input (a source point) per target, so it is deferred rather than silently dropped.
- **In-page lightbox** — click-to-open-full-size covers zoom with zero JS; a lightbox module is a future nicety.
- **A freshness e2e test** that fails when committed images drift from the manifest — useful guard, but it belongs with Phase 137's integration wave rather than the pipeline phase.
</deferred>

---

*Phase: 136-Screenshot Pipeline*
*Context gathered: 2026-12-01*
