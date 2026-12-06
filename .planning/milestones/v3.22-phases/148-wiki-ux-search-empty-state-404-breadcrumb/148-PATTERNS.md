# Phase 148: Wiki UX — Search Empty State & 404 Breadcrumb - Pattern Map

**Mapped:** 2026-12-05
**Files analyzed:** 7 (3 code surfaces + 1 stylesheet + 3 test/fence files)
**Analogs found:** 7 / 7

## File Classification

| New/Modified File | Role | Data Flow | Closest Analog | Match Quality |
|-------------------|------|-----------|----------------|---------------|
| `src/wiki/search.js` (modify) | component (client JS module) | event-driven (input → fetch → render) | itself — the render() and getIndex() blocks being extended | exact (self) |
| `src/core/wiki-site.js` (modify) | component (server shell renderer) | transform (string concat → HTML) | breadcrumb block lines 335-344 + switcher aria-disabled pattern lines 212-218 | exact (self) |
| `server.js` `wikiNotFoundPage` (modify) | controller (HTTP 404 render) | request-response | itself lines 14487-14512 + `renderPage` breadcrumb (wiki-site.js 335-344) | exact (self) |
| `src/wiki/wiki.css` (modify) | config (stylesheet) | — | `.wiki-search-hit` family lines 225-254, `.wiki-lang-switch--disabled` line 88 | exact (self) |
| `test/wiki-site.test.mjs` (modify) | test (unit, node --test) | batch | existing `renderPage` tests lines 261-308; corpus tests lines 318-360 | exact (self) |
| `e2e/wiki.spec.mjs` (modify) | test (Playwright fence) | request-response | missing-slug case lines 56-79; search case lines 87-100 | exact (self) |
| 404 corpus parity pin (D-12, likely `test/wiki-validation-135.test.mjs` or wiki-site.test.mjs) | test | batch | corpus fence pattern in `test/wiki-site.test.mjs` lines 318-360 | role-match |

All analogs verified git-tracked (`git ls-files` non-empty).

## Pattern Assignments

### `src/wiki/search.js` (client component, event-driven) — WUX-01

**Analog:** `src/wiki/search.js` itself — every new behavior slots into existing functions.

**Render pattern — createElement/textContent ONLY (T-135-06)** (lines 138-154) — the empty-state and error messages MUST be built the same way, never innerHTML:

```javascript
const render = results => {
  /* T-135-06: createElement/textContent only — never innerHTML. */
  resultsEl.textContent = '';
  for (const r of results) {
    const a = document.createElement('a');
    a.className = 'wiki-search-hit';
    a.href = '/wiki/' + language + '/' + r.slug;
    const title = document.createElement('span');
    title.className = 'wiki-search-hit-title';
    title.textContent = r.title;
    ...
    resultsEl.appendChild(a);
  }
};
```

Note the `className` assignment and `textContent` echo of user-controlled data (the query in "No results for…" must ride this exact path — it is XSS-safe only via textContent).

**Zero-hit location:** `rankResults` returns `[]` for a no-match query (lines 72-101, `scored` stays empty). The empty state belongs in `render()` or between `rankResults` and `render` in the `.then` at line 163 — one branch when `results.length === 0`.

**Silent catch to replace (D-04)** (lines 156-167):

```javascript
const onInput = () => {
  const q = inputEl.value;
  if (!q.trim()) {
    resultsEl.textContent = '';
    return;
  }
  getIndex()
    .then(index => render(rankResults(q, index)))
    .catch(() => {
      resultsEl.textContent = '';
    });
};
```

**Retry-on-next-input is already free (D-05)** (lines 127-136): `getIndex()` caches the promise in `indexPromise`; on failure the promise stays cached. For D-05's natural retry, the catch must RESET it (`indexPromise = null`) — one line, inside the new catch, before rendering the error message. No timer, no loop.

**Language resolution (both messages)** (lines 106-117): `findLanguage(root)` — `data-lang` attr → `lang` attr → 'en'. `initSearch` already computes `language` at line 126; both new messages key off it.

**Browse-all link (D-02)**: a real `<a href="/wiki/{language}/">` built via createElement — mirror lines 142-144 (`a.href = '/wiki/' + language + '/'`), plus a textContent span for the label.

### `src/core/wiki-site.js` (server shell, transform) — WUX-02 + D-09/D-10

**Analog:** `renderPage` — breadcrumb + switcher blocks.

**Breadcrumb pattern (the surface D-06/D-08 modify)** (lines 335-344):

```javascript
'<nav class="wiki-breadcrumbs" aria-label="' +
escapeHtml(labels.crumbsAria) +
'">' +
'<a href="' +
sectionHome +
'">' +
escapeHtml(sectionLabel) +
'</a> <span aria-hidden="true">/</span> <span>' +
escapeHtml(title) +
'</span></nav>\n' +
```

Notes for the planner:
- `sectionHome` (line 210) is ALWAYS `'/wiki/' + lang + '/'` — the same-language home anchor D-08 wants already exists as a variable; a 404 passes `section: null` so `sectionLabel` is `''` (empty anchor text today). The 404 fix is: make the crumb's home anchor carry a localized label ("Home"/"Accueil" — already in CHROME as `labels.home`) and the tail crumb the localized "Page not found" (D-06), never the slug.
- The 404 render path is in `server.js` `wikiNotFoundPage` (lines 14487-14512): it calls `renderPage({ title: lang === 'fr' ? 'Page introuvable' : 'Page not found', section: null, html: body404 }, { lang, slug: '', nav: ... })`. Because `doc.title` lands in the tail crumb via `escapeHtml(title)` (line 343), the localized tail may come free from `doc.title` — or be made explicit in renderPage. `escapeHtml` import: line 22 of wiki-site.js, from `./wiki-md.js`.
- Body copy with the slug (D-07): `wikiNotFoundPage` builds `body404` by string concat with `escapeHtml` (lines 14491-14502 precedent). The requested slug is available in `handleWiki` before `wikiNotFoundPage(req, res, lang)` is called (line 14637) — it must be threaded as a parameter to land escaped in the `<p>` (plain text, never in the crumb).

**aria-disabled / no-href non-interactive pattern (D-10)** (lines 212-218) — the locked contract for any non-link crumb tail:

```javascript
const switcher = langSwitchTarget
  ? '<a class="wiki-lang-switch" href="' + escapeHtml(langSwitchTarget) + '" hreflang="' + other + '">' + escapeHtml(labels.otherLang) + '</a>'
  : '<span class="wiki-lang-switch wiki-lang-switch--disabled" aria-disabled="true" title="' +
    escapeHtml(labels.otherLang) +
    '">' +
    escapeHtml(labels.otherLang) +
    '</span>';
```

**Localized label pattern (D-11 FR copy)** (lines 33-66): add new keys to `CHROME.en` / `CHROME.fr` following the existing shape — sentence case, `« vous »` form, U+2019 apostrophes in French (e.g. `Fil d’Ariane`). Fallback `CHROME[lang] || CHROME.en`.

**D-09 byte-parity interaction:** the results container is emitted at lines 321-326:

```javascript
'<input class="wiki-search" id="wiki-search" type="search" placeholder="' +
escapeHtml(labels.search) +
'" aria-label="' +
escapeHtml(labels.searchLabel) +
'">\n' +
'<div class="wiki-search-results" id="wiki-search-results"></div>\n' +
```

Adding `aria-live="polite"` here changes EVERY page body — the planner must resolve the carve-out (D-09 note) or render the live region client-side from `initSearch`. If client-side: the container creation goes through `createElement`/`setAttribute('aria-live', 'polite')` and is inserted into/near `resultsEl` — same security rule as render().

### `server.js` `wikiNotFoundPage` (controller, request-response) — WUX-02

**Analog:** `wikiNotFoundPage` lines 14484-14512.

**404 render pattern** (lines 14487-14511):

```javascript
function wikiNotFoundPage(req, res, lang) {
  const entryPages = Object.values(loadWikiLang(lang))
    .filter(p => p.slug === 'index' || p.order === 1)
    .sort((a, b) => a.order - b.order);
  const links = entryPages.map(p => '<li><a href="/wiki/' + lang + '/' + p.slug + '">' + escapeHtml(p.title) + '</a></li>').join('\n');
  const body404 =
    '<h1>' +
    (lang === 'fr' ? 'Page introuvable' : 'Page not found') +
    '</h1>\n' +
    '<p>' +
    (lang === 'fr'
      ? 'Cette page n’existe pas (ou plus). Essayez l’une des pages d’entrée :'
      : 'This page does not exist (or no longer does). Try one of the section entry pages:') +
    '</p>\n<ul>\n' +
    links +
    '\n</ul>';
  return sendWikiHtml(
    req,
    res,
    renderPage(
      { title: lang === 'fr' ? 'Page introuvable' : 'Page not found', section: null, html: body404 },
      { lang, slug: '', nav: wikiCache.nav[lang] || buildNav(Object.values(loadWikiLang(lang)), lang) },
    ),
    404,
  );
}
```

- Ternary inline FR/EN copy is the established (only) pattern here; D-06/D-07 additions follow it.
- HTTP status stays `404` via `sendWikiHtml(..., 404)` (line 14510) — D-08 "real HTTP 404 unchanged" is automatic; only the HTML payload changes.
- Callers (lines 14637, 14658) — thread the slug into `wikiNotFoundPage` for D-07's body copy.
- Note line 14658 uses `redirectTarget(...)` for bare-language 404 lang resolution — locale resolution precedent.

### `src/wiki/wiki.css` (stylesheet) — D-03

**Analog:** `.wiki-search-hit` family (lines 225-254) and `.wiki-lang-switch--disabled` (line 88).

**Hit styling to sit beside, not reuse** (lines 225-236):

```css
.wiki-search-hit {
  display: block;
  padding: var(--s-2) var(--s-3);
  border-bottom: 1px solid var(--divider);
}

.wiki-search-hit:last-child {
  border-bottom: none;
}

.wiki-search-hit:hover,
.wiki-search-hit.selected {
  background: var(--accent-soft);
  text-decoration: none;
}
```

**D-03 recipe:** new sibling class `.wiki-search-empty` (or similar) same padding/font family, muted color from an existing token (`var(--text-3)` as used by `.wiki-search-hit-snippet` lines 251-254), NO `:hover` rule, NO `background` rule. Critically, the results zone hides when empty (lines 220-222):

```css
.wiki-search-results:empty {
  display: none;
}
```

— the empty state MUST render at least one child node or the container stays `display: none` and the message is invisible. This is the biggest hidden trap in D-01.

**Disabled/muted precedent** (line 88): `.wiki-lang-switch--disabled` — sibling-class naming convention (`base--variant`), copy it for `.wiki-search-*` naming.

### `test/wiki-site.test.mjs` (unit test) — D-12 pin + empty-state unit tests

**Analog:** existing `renderPage` chrome tests (lines 261-308) — assert on literal substrings of the composed HTML:

```javascript
test('renderPage: full shell — title, chrome, external boot script, no inline script, no gr8r', () => {
  const html = renderPage(
    ...
```

And the corpus fence (lines 318-360): `corpusFiles(lang)` walks `docs/wiki/{en,fr}/*.md`, renders each, asserts invariants with a hard count floor (`assert.ok(count >= 62, ...)` line 357). The D-12 third-pinned-render (the changed 404 body) belongs in this family: render the new 404 HTML for both languages and pin the exact breadcrumb + body substrings so any drift fails loudly. Note `node:test` + `node:assert/strict`, no server spin-up — pure-function tests only; the search.js pure helpers (matchEntry/topN/rankResults/findLanguage) are DOM-free by design (search.js header comment lines 15-19) for exactly this.

### `e2e/wiki.spec.mjs` (Playwright fence) — D-13

**Analog:** missing-slug case (lines 56-79) for the a11y pattern; search case (lines 87-100) for the search interaction.

**A11y disabled pattern to extend** (lines 68-74):

```javascript
await page.goto('/wiki/en/phase-146-unpaired', { waitUntil: 'domcontentloaded' });
await expect(page.getByRole('link', { name: 'Français', exact: true })).toHaveCount(0);
const disabled = page.locator('header span[aria-disabled="true"]');
await expect(disabled).toHaveCount(1);
await expect(disabled).toBeVisible();
await expect(disabled).toHaveText('Français');
expect(await disabled.getAttribute('href')).toBeNull();
```

**Fence rules (from header, lines 3-15):** literal expected strings, never derived from app functions; `waitUntil: 'domcontentloaded'`; no sleeps, no networkidle; fonts hosts aborted in `beforeEach`; genuine 404 asserted with `{ maxRedirects: 0 }` (lines 77-78). D-13's extension goes inside the existing missing-slug test: assert the 404 breadcrumb home link `href` `/wiki/{lang}/` + named anchor text + the "not found" tail crumb.

**Search interaction pattern** (lines 87-100): arm `page.waitForResponse` BEFORE filling the searchbox; assert on `page.locator('#wiki-search-results a[href="..."]')`. The empty-state e2e follows this shape: type a garbage query (deterministic zero-hit — pick a literal that matches nothing in the corpus), then assert the empty-state element inside `#wiki-search-results`. For the error path (D-04), `page.route` the index URL to fail — the header's "no app mocks" rule refers to faking app success responses; a route-abort simulating failure is the standard way to exercise the catch, flag to planner to keep it minimal and justified.

## Shared Patterns

### XSS-safe DOM construction (T-135-06)
**Source:** `src/wiki/search.js` lines 138-154, `src/core/wiki-site.js` `escapeHtml` usage throughout
**Apply to:** empty state, error message, browse-all link, 404 body copy with slug
```javascript
const msg = document.createElement('p');
msg.className = 'wiki-search-empty';
msg.textContent = 'No results for “' + q + '”'; // textContent = safe echo
```
Server side: every interpolated value passes `escapeHtml` (imported `./wiki-md.js`, re-exported wiki-site.js line 26).

### Localized copy
**Source:** `src/core/wiki-site.js` CHROME (lines 33-66) + `chromeLabels(lang)` (line 66); server-side ternary per `wikiNotFoundPage` (lines 14493-14499)
**Apply to:** all new user-facing strings (empty state, error message, 404 crumb tail, browse-all label). Client side uses `findLanguage` (search.js 106-117); server side uses the `lang` already threaded.

### Disabled non-interactive control contract
**Source:** `src/core/wiki-site.js` lines 212-218
**Apply to:** crumb tail (D-06) — a `<span>`, no aria-disabled needed for a plain text crumb, but no `<a>` without href, no fake-button semantics.

### Byte-parity fence discipline
**Source:** `test/wiki-site.test.mjs` corpus tests (lines 318-360); `e2e/wiki.spec.mjs` header contract
**Apply to:** every change to shell HTML (D-09 carve-out) must be reconciled with the 64/64 parity corpus and the D-12 third pin before planning closes.

## No Analog Found

| File | Role | Data Flow | Reason |
|------|------|-----------|--------|
| (none — every modified surface has an exact in-file analog; the only genuinely new code is the empty-state/error render block and the `.wiki-search-empty` CSS rule, both with direct adjacent patterns above) | | | |

## Metadata

**Analog search scope:** `src/wiki/`, `src/core/`, `server.js` wiki branch (~line 14440-14660), `test/`, `e2e/`
**Files scanned:** 10 (7 analogs read in full or targeted; wiki.css via targeted range; server.js via grep + targeted reads — file is 15,552 lines, never loaded whole)
**Pattern extraction date:** 2026-12-05
