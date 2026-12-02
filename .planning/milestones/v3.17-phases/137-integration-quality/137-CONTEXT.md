# Phase 137: Integration & Quality - Context

**Gathered:** 2026-12-02
**Status:** Ready for planning

<domain>
## Phase Boundary

Make the shipped wiki discoverable, mechanically protected, and recorded:

1. **WIKI-13** — a "Wiki" entry in the sidebar Help & Resources popover that opens `/wiki/`, plus a README link to the wiki.
2. **WIKI-14** — the `/wiki/*` **HTTP route** and its rendering are covered by automated tests; the full suite stays green at the documented baseline (0 failures).
3. **WIKI-15** — a milestone-end audit proves the wiki contains no SSO **mode UI** hints (disclosure stays in DEPLOY.md + boot log only), and `CHANGELOG.md` + project docs are updated.

Phases 134–136 shipped the content, the site, and the screenshots. This phase adds **no new wiki features** — it wires discovery, closes the test gap at the route seam, and writes the milestone record.

**Out of scope:** new wiki pages, renderer changes, screenshot changes, new runtime dependencies, lint cleanup of pre-existing errors, opportunistic fixes outside the three requirements.

**Carried forward from Phases 134–136 (binding):**
- Zero new runtime npm dependencies; `package.json` dependencies stay byte-equal to HEAD.
- Product name is **Projects Studio**; "gr8r" never renders in wiki output.
- SSO mode disclosure lives in `docs/DEPLOY.md` + the boot log only. `/api/config oidcMode` has no UI consumer and none may be created.
- `test/wiki-phase-gate.test.mjs` holds two phase-135 **fences** that phase 137 is expected to retire: README has no `/wiki`, and `src/shell/layout.js` has no wiki reference. A fence is **replaced** by a stronger positive assertion, never weakened or deleted outright.
- `npm run lint` is RED with 26–27 **pre-existing** errors. Changed files must add none; the pre-existing ones are not fixed here.
- The wiki route is served from `docs/wiki/` at runtime (no `dist/` dependency for the wiki itself).
</domain>

<decisions>
## Implementation Decisions

### WIKI-13 — discovery links
- **D-01:** The Help & Resources menu content is built in `src/overlays/popovers.js` (`case 'help'`), not in `src/shell/layout.js` — layout.js only renders the trigger button. The Wiki entry therefore lives in `popovers.js`. `layout.js` stays byte-untouched; the roadmap's parenthetical names the popover, not the menu implementation file. The phase-135 layout fence is replaced by a positive assertion that **renders the help popover** and finds the wiki link in it (a stronger, behavioral fence than a text grep).
- **D-02:** The entry is a real anchor `<a class="mi" href="/wiki/">` (not a `data-a` JS action) so middle-click / open-in-new-tab / keyboard all work natively. `.mi` already styles anchors (global `a { color: inherit; text-decoration: none }`). Icon: `file-text` (already in the Lucide subset — no bundle growth). Placed as the first item under "Help & resources", before Keyboard shortcuts.
- **D-03:** The label is a new catalogue key `popover.wiki`, added to **all five** locale files (`en`, `fr`, `de`, `es`, `nl`) as `"Wiki"` (a proper noun; identical across locales is intentional). `test/catalogue.test.mjs` parity rules must stay green.
- **D-04:** README gets one Documentation bullet: the in-app wiki at `/wiki/` with its source at `docs/wiki/`. It is a prose + repo link bullet, not a link to a served URL that does not exist on GitHub.

### WIKI-14 — route-level test coverage
- **D-05:** Add `test/wiki-route.test.mjs`, a real HTTP test using `test/helpers/server.mjs` (`startServer` + `login`). It covers the behaviors the unit seam cannot: auth gate, language redirects, trailing-slash normalization, 200 HTML, styled 404, `search-index.json` + ETag/304, asset serving + containment, `405` on non-GET/HEAD, `HEAD` with no body, and `Cache-Control: no-cache`. Redirects are asserted with `redirect: 'manual'` raw `fetch` (the shared client follows redirects).
- **D-06:** The route test boots **one** server for the file (before/after hooks), keeps the assertion count modest, and does not depend on `dist/`, `seed.json`, or a browser. It must stay fast enough for `--test-concurrency=2`.
- **D-07:** Existing unit suites (`wiki-site`, `wiki-phase-gate`, `wiki-figures`, `wiki-search`, `wiki-i18n`, `wiki-images`, `wiki-structure`, `wiki-mobile-menu`, `wiki-screenshots`, `wiki-screenshot-overlay`) are kept as-is; WIKI-14 is additive coverage, not a rewrite.

### WIKI-15 — SSO audit + milestone record
- **D-08:** The audit is both an artifact and a fence. `137-SSO-AUDIT.md` records the grep evidence and the per-page verdict; a mechanical assertion in `test/wiki-phase-gate.test.mjs` pins the invariant: the SSO page states disclosure is documentation + boot log only, and no wiki page claims the UI displays the SSO mode (regex probes for "sign-in page shows the mode", "UI shows/displays the mode", "mode badge", etc.).
- **D-09:** `CHANGELOG.md` gets a `## [3.17.0] — 2026-12-02 — Documentation Wiki` section above `[Unreleased]`; the current Unreleased entries (mobile layout fix, mobile menu) fold into it. The entry summarizes phases 134–137, requirements WIKI-01..16, zero new runtime deps, and links the milestone roadmap/requirements/audit artifacts.
- **D-10:** `docs/DEVELOPMENT.md` gains a short "Documentation wiki" section: where pages live (`docs/wiki/{en,fr}`), front-matter, how to add a page (slug = filename, order, section, EN+FR twins), `npm run wiki:screenshots`, and the test commands. README's Documentation list already points at DEVELOPMENT.md.

### Process
- **D-11:** The full suite is run once at the end and compared against the documented baseline (3105 tests / 3073 pass / 0 fail / 32 skipped before this phase). New tests may raise the totals; `fail` must stay 0.
- **D-12:** `npm run lint` is checked **on changed files only**; pre-existing errors are reported, not fixed. Prettier is checked on changed files (printWidth 160, `arrowParens: "avoid"`); `src/core/wiki-md.js` and `test/wiki-phase-gate.test.mjs` carry pre-existing prettier drift and must not be reformatted wholesale.
- **D-13 (owner, 2026-12-02):** An unknown wiki slug answered **HTTP 200** with a "Page not found" body — `wikiNotFoundPage()` composes the right page but `sendWikiHtml()` hardcodes `writeHead(200)`, and phase 135's fence only checked the rendered body, never the status. Verified live. Phase 137 **fixes it**: `sendWikiHtml(req, res, html, status = 200)` and `404` from the not-found call site, with the 304 branch kept first. The route suite asserts a real 404 in EN, FR and for an unsupported language segment. Owner rejected the alternative of pinning the observed 200. — **Reversibility:** reversible — one defaulted parameter.

### the agent's Discretion
- Exact wording of the README bullet and the DEVELOPMENT wiki section.
- Exact placement of the Wiki entry within the Help menu.
- How the route test structures its request helper and which extra headers it asserts.
- Whether the SSO audit fence lives as one test or several.
</decisions>

<canonical_refs>
- `.planning/ROADMAP.md` §Phase 137 — success criteria.
- `.planning/REQUIREMENTS.md` — WIKI-13/14/15.
- `src/overlays/popovers.js` `case 'help'` — menu content.
- `src/shell/layout.js:242` — Help & Resources trigger.
- `test/wiki-phase-gate.test.mjs` — fences to replace (README + layout).
- `test/helpers/server.mjs` — `startServer`, `login`, `client`.
- `server.js` `handleWiki` (~14083) — route contract.
- `src/core/wiki-site.js` — `redirectTarget`, `wikiEtag`, `isPathContained`.
- `docs/wiki/en/deploy-sso-oidc.md` — SSO disclosure statement.
- `README.md` §Documentation.
- `docs/DEVELOPMENT.md`.
- `CHANGELOG.md` — `[Unreleased]` head.
</canonical_refs>

<specifics>
- Baseline suite before phase: 3105 tests, 3073 pass, 0 fail, 32 skipped.
- `npm test` = `node --test --test-concurrency=2 test/*.test.mjs`.
- Locale files: `src/locales/{en,fr,de,es,nl}.json`; catalogue rules forbid `<`, `>`, `"` in values.
- `data-testid` does not exist here; use `data-a` / `data-r` / `data-sec` vocabulary.
- The wiki auth gate: document navigation or no `Sec-Fetch-Dest` → 302 `/login?next=…`; fetch-style → JSON 401 `signInRequired`.
- `GET /wiki` → 302 `/wiki/<accept-language|user.locale|en>/`; `/wiki/en` → 302 `/wiki/en/`.
- Unknown slug → 404 with the styled page (sidebar + search preserved).
- `search-index.json` is `Cache-Control: no-cache` with an ETag; `If-None-Match` match → 304.
- `/wiki/assets/*` is flat-only and path-contained; traversal is rejected.
</specifics>

<deferred>
- Arrows in screenshot annotations (phase 136 D-05) — acknowledged follow-on, not part of 137.
- Any pre-existing lint errors or the intermittent `backup-scheduler` flake — untouched.
- Wiki edits through MCP, server-side search, extra locales — future requirements.
</deferred>
