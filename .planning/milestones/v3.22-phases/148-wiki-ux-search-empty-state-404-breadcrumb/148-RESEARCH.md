# Phase 148: Wiki UX — Search Empty State & 404 Breadcrumb - Research

**Researched:** 2026-12-05
**Domain:** In-repo wiki surfaces (client `src/wiki/search.js`, server shell `src/core/wiki-site.js`, `server.js` 404 path) + their fences (`test/wiki-*.test.mjs`, `e2e/wiki.spec.mjs`)
**Confidence:** HIGH — every claim below is a direct read of the target files this session; no external packages, no docs lookup needed.

## Summary

This phase touches only code the repo already owns; there is **no new dependency, no external API, and no version question**. All five critical questions resolve cleanly, and the one flagged conflict (D-09 aria-live vs. byte-parity) turns out to be a **non-conflict in the actual test mechanics**: no test in the repo compares page HTML attribute-precisely or against a stored golden. The parity fence is invariant-substring assertions over live-rendered corpus pages, none of which pin the `#wiki-search-results` div's attribute list. The shell-side `aria-live="polite"` attribute is therefore mechanically safe.

The 404 breadcrumb change is smaller than CONTEXT suggests: the tail crumb is already the localized "Page not found"/"Page introuvable" (it comes from `doc.title`), and the home anchor already targets `/wiki/{lang}/` — today it just has **empty anchor text** (`sectionLabel` is `''` when `section: null`). The real work is giving that anchor a localized label in a way that does not leak onto normal section-less pages, plus threading the slug into the body copy.

**Primary recommendation:** shell-render the `aria-live` attribute (D-09 resolved by evidence, not carve-out); give the 404 crumb home anchor its label via an **explicit `renderPage` opt**, not an `||` fallback; reset `indexPromise = null` inside the new catch; extend the existing e2e missing-slug test with literal breadcrumb assertions.

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions
- **D-01:** Zero-hit message renders inside the existing `#wiki-search-results` container — no new containers, no shell markup addition for placement.
- **D-02:** Empty-state content = "No results for “{query}”" (query echoed) + static "Browse all wiki pages" link to `/wiki/{lang}/`. No fake suggestions, no fuzzy nearest-match.
- **D-03:** New sibling class (e.g. `.wiki-search-empty`) alongside `.wiki-search-hit` in the existing wiki stylesheet — muted text, no hover, no inline styles.
- **D-04:** Failed search-index fetch shows a distinct "search unavailable" message — different copy and class from zero-hit; replaces the silent `.catch(() => resultsEl.textContent = '')`.
- **D-05:** Recovery = retry-on-next-input via `getIndex()` promise reset. No auto-retry, timer, or retry link.
- **D-06:** Breadcrumb tail on 404 = localized human message, never the slug.
- **D-07:** Slug appears in 404 body copy (escaped, plain text), e.g. "The page /wiki/en/{slug} does not exist." — breadcrumb stays static.
- **D-08:** Breadcrumb home link targets `/wiki/{lang}/`.
- **D-09:** `aria-live="polite"` on the results container; byte-parity fence interaction to be resolved at planning (carve-out OR client-side live region).
- **D-10:** Non-interactive elements follow the switcher's missing-slug pattern; browse-all stays a real link.
- **D-11:** FR copy drafted during planning; owner validates French strings at UAT (v3.17 precedent).
- **D-12:** The changed localized 404 body becomes a pinned third render in the corpus parity test.
- **D-13:** The e2e fence's missing-slug case extended to also assert the new breadcrumb.

### the agent's Discretion
Exact class names, copy wording (within D-02/D-04/D-06 semantics), whether the live region is shell-rendered vs client-rendered (subject to D-09's byte-parity note), test file organization.

### Deferred Ideas (OUT OF SCOPE)
(none)
</user_constraints>

## Architectural Responsibility Map

| Capability | Primary Tier | Secondary Tier | Rationale |
|------------|-------------|----------------|-----------|
| Zero-hit empty state | Client (search.js render) | wiki.css | render() already owns the results zone |
| Fetch-error message + retry | Client (search.js getIndex/onInput catch) | wiki.css | the catch lives client-side; retry is a promise reset |
| aria-live announcements | Server shell (wiki-site.js attribute) | — | container is server-rendered; attribute rides it |
| 404 breadcrumb labels | Server (wiki-site.js renderPage) | server.js wikiNotFoundPage | crumb is composed in renderPage |
| 404 body slug copy | Server (server.js wikiNotFoundPage) | — | body404 string concat lives there |
| Fences (unit pins + e2e) | test/wiki-search.test.mjs, test/wiki-site.test.mjs, e2e/wiki.spec.mjs | CI wiki-fence job | existing suites, additive |

## Answers to the Five Critical Questions

### Q1 — aria-live blast radius (D-09): the "byte-parity" fence does NOT pin attributes — shell attribute is safe

There is **no stored-golden / byte-for-byte comparison test for wiki HTML in this repo**. Verified exhaustively:
- `grep -rn "byte\|parity\|baseline\|golden\|snapshot"` over `test/*.mjs` + `.github/workflows/*.yml` → zero wiki hits. The only "parity" in wiki tests is the phrase "serveStatic parity" (unrelated).
- No golden/snapshot fixture directories exist for the wiki (`find` for `*golden*`/`*snapshot*` under wiki paths → none).

What the fence actually is [VERIFIED: test/wiki-site.test.mjs:318-360, read this session]:
- Corpus tests walk `docs/wiki/{en,fr}/*.md`, render each **live** through `parseWikiDoc`/`renderMarkdown`, and assert **invariant substrings**: anchors resolve to heading ids, no `gr8r`, corpus count floor (`assert.ok(count >= 62, ...)` at line 357 — quote verbatim: `assert.ok(count >= 62, \`expected the 62-file corpus, found ${count}\`)`). They never compare two HTML strings for equality.
- The phase gate (`test/wiki-phase-gate.test.mjs`) asserts rendered bytes against *behavioral* locked decisions (regex/substring per decision), not against a stored baseline. Its header states: "T-135-08: the gate asserts rendered bytes, not intentions" — i.e. regex pins, not golden diffs.
- The only HTML pins near the search container [VERIFIED: test/wiki-search.test.mjs:159-160]:
  ```javascript
  assert.match(html, /<input class="wiki-search" id="wiki-search"/, 'search input present');
  assert.match(html, /id="wiki-search-results"/, 'results container present');
  ```
  Both are substring regexes. Changing `<div class="wiki-search-results" id="wiki-search-results"></div>` → `<div class="wiki-search-results" id="wiki-search-results" aria-live="polite"></div>` (wiki-site.js line 326) breaks **neither**.
- e2e assertions are locator-based (`page.locator('#wiki-search-results a[href="..."]')`), attribute-agnostic for the container.

**Blast radius of shell-side `aria-live="polite"`:** every rendered page gains the attribute (8 bytes in the shell). No assertion anywhere is attribute-precise on this div → **nothing fails**. The "only two 404 breadcrumbs may change HTML" contract in CONTEXT is about *content invariance*, and the corpus content is untouched.

**Recommendation:** shell-render the attribute at wiki-site.js line 326. It is simpler than client-side creation, it works from first paint (the container is live before JS boots), and it needs no carve-out because no fence compares attribute-exact HTML. Planner should ADD a positive fence asserting the attribute (e.g. extend wiki-search.test.mjs line 159-160 block with `assert.match(html, /id="wiki-search-results" aria-live="polite"/)`), so D-09 itself becomes pinned rather than merely tolerated. If the planner prefers the ultra-conservative route anyway, client-side creation inside `initSearch` via `resultsEl.setAttribute('aria-live', 'polite')` (or a wrapper div) is the fallback — also compliant with T-135-06.

### Q2 — How the corpus test pins bodies, and where the D-12 third pin attaches

Verified mechanics [VERIFIED: test/wiki-site.test.mjs:300-360, read this session]:
- `corpusFiles(lang)` reads `docs/wiki/{en,fr}/*.md` sorted; `renderCorpusPage(file, lang)` parses + renders and asserts non-empty. Rendering is **live each run** — there is no baseline file to update.
- The pin family to extend is `test('full corpus: every page parses, renders non-empty HTML, anchors resolve, no "gr8r"', ...)` and its siblings (lines 334-360).

Where the 404 third pin (D-12) attaches: **not inside the corpus loop** (the 404 is not a corpus file — `wikiNotFoundPage` lives in `server.js` and is not exported/unit-importable). Two viable homes:
1. **Unit pin in `test/wiki-site.test.mjs`**: call the exported `renderPage` with the 404 doc shape — `{ title: 'Page introuvable' | 'Page not found', section: null, html: '<h1>…</h1>…' }` — and assert literal substrings of the composed crumb (`<a href="/wiki/en/">Home</a> <span aria-hidden="true">/</span> <span>Page not found</span>`). Existing analog: the `renderPage` chrome tests at lines 261-308 assert on literal substrings of composed HTML exactly this way. **Caveat:** the `html` body passed here is a replica of `body404`, which lives in server.js — the pin fences the *crumb/shell*, not the server-side body string. The server-side body copy is fenced by e2e (option 2) instead.
2. **e2e literal pins in `e2e/wiki.spec.mjs`** (fence rule: "Expected labels, URLs and paths are LITERAL — never derived from app functions" [VERIFIED: e2e/wiki.spec.mjs:8-9]). The missing-slug test already fetches `/wiki/fr/phase-146-unpaired` with `maxRedirects: 0` and asserts status 404 (lines ~74-78). Extend it: `expect((await twin.text())).toContain('<h1>Page introuvable</h1>')` + breadcrumb literals. This pins the *real* server output including `body404`.

**Recommendation:** do both — unit pin for the shell/crumb shape (both languages, cheap, node --test), e2e literal pins for the real HTTP body (D-13 extension). That gives D-12 its "loud drift fence" on both sides of the seam.

### Q3 — The 404 render path end-to-end

Verified chain [VERIFIED: server.js:14487-14512 and 14625-14658; src/core/wiki-site.js:209-210 and 335-344, all read this session]:
1. `handleWiki(req, res, url)` → `resolveWikiPath(pathname)` yields `{lang, slug}`. If `pages[resolved.slug]` is missing (own-property check, WR-01): `if (!page) return wikiNotFoundPage(req, res, lang);` (server.js:14637).
2. If the path didn't match the grammar at all (e.g. no slug segment): falls through to `return wikiNotFoundPage(req, res, redirectTarget(req.headers['accept-language'], notFoundUser?.locale));` (server.js:14658) — **no slug variable exists on this branch**.
3. `wikiNotFoundPage(req, res, lang)` builds `body404` by string concat with inline FR/EN ternaries, then `renderPage({ title: lang === 'fr' ? 'Page introuvable' : 'Page not found', section: null, html: body404 }, { lang, slug: '', nav: ... })` and `sendWikiHtml(..., 404)` — the real HTTP 404 is automatic and stays.
4. In `renderPage`, the crumb is (wiki-site.js:335-344): `'<a href="' + sectionHome + '">' + escapeHtml(sectionLabel) + '</a> <span aria-hidden="true">/</span> <span>' + escapeHtml(title) + '</span>'`.
5. **Label plumbing today (verified verbatim):**
   ```javascript
   const sectionLabel = sectionId ? labels[sectionId] || sectionId : '';
   const sectionHome = sectionId ? '/wiki/' + lang + '/' : '/wiki/' + lang + '/';
   ```
   (wiki-site.js:209-210). So on 404 (`section: null`): `sectionHome` is already `'/wiki/{lang}/'` — **D-08 is free** — but `sectionLabel` is `''`, producing `<a href="/wiki/en/"></a>` (empty anchor text). The tail `<span>` already renders `escapeHtml(doc.title)` = the localized "Page not found"/"Page introuvable" — **D-06's tail already exists for free via doc.title**.

**The actual gap:** giving the home anchor a text label, and the body copy a slug.

- **Home anchor label (D-06 half):** `labels.home` already exists in CHROME — verbatim from wiki-site.js CHROME block: `home: 'Home',` (en, line 41) / `home: 'Accueil',` (fr, line 56); `chromeLabels(lang)` falls back `CHROME[lang] || CHROME.en`. 
  - ⚠️ **Pitfall — do NOT use a `||` fallback** like `escapeHtml(sectionLabel || labels.home)` at line 341: if any *normal* page renders with `section: null` (index pages commonly have no section), its empty crumb would silently become "Home" too, violating "only the two 404 breadcrumbs may change". The safe change is an **explicit renderPage opt**, e.g. `crumbHomeLabel` threaded only from `wikiNotFoundPage`'s call, emitted as `escapeHtml(sectionLabel || opts.crumbHomeLabel || '')` — or equivalently pass `section: null` + a dedicated opt and keep line 341's default behavior untouched for all other callers. Planner must first confirm which corpus docs have `section: null`/missing (one grep over front matter) to size the risk either way.
  - D-10 note: the tail is a plain `<span>` with text — per the locked contract (PATTERNS), no `aria-disabled` needed for a plain text crumb; only no-href `<a>` is forbidden.
- **Slug threading (D-07):** change signature to `wikiNotFoundPage(req, res, lang, slug = '')`. Caller 14637 passes `resolved.slug`; caller 14658 has no parsed slug — pass `''` and gate the body sentence on a non-empty slug (e.g. emit the "The page /wiki/{lang}/{slug} does not exist." `<p>` only when slug is truthy, else keep the current intro paragraph alone). Every interpolated value passes `escapeHtml` (already imported in server.js's wiki branch; verbatim precedent at server.js:14492 builds links with `escapeHtml(p.title)`).
- **FR/EN label plumbing:** two established patterns, both verified — server-side inline ternary per `lang` (server.js:14493-14499), and the CHROME dictionary for shell labels. Crumb tail + home label ride CHROME/`doc.title`; the new body sentence rides the ternary pattern (it lives in server.js where CHROME isn't the idiom).

### Q4 — Search-index fetch error path mechanics

Verified [VERIFIED: src/wiki/search.js:106-175, read this session]. `initSearch` closes over `language` and `indexPromise`:
```javascript
let indexPromise = null;
const getIndex = () => {
  if (!indexPromise) {
    indexPromise = fetch('/wiki/' + language + '/search-index.json').then(r => {
      if (!r.ok) throw new Error('search index ' + r.status);
      return r.json();
    });
  }
  return indexPromise;
};
```
Possible rejection shapes reaching `.catch` in `onInput`:
1. **Network failure** — `fetch` rejects with `TypeError: Failed to fetch` (server down, offline).
2. **Non-OK status** — the thrown `Error('search index ' + r.status)` (404/500 from the chrome route). 404 is realistic: the index route only exists for indexed languages.
3. **JSON parse failure** — `r.json()` rejects if the route returns non-JSON.

Today's catch is `catch(() => { resultsEl.textContent = ''; })` — silent. The rejection is **cached**: `indexPromise` keeps holding the rejected promise, so every subsequent keystroke replays the same failure with no refetch. **D-05's fix is exactly one line inside the new catch: `indexPromise = null;`** — the next `input` event builds a fresh fetch promise. No other state to reset; `resultsEl` is cleared by the new render anyway.

Interaction notes:
- The outside-`pointerdown` handler (`onDocDown`) still clears the results zone — the error message disappears when clicking elsewhere. Acceptable (same behavior as hits today); no change needed, but planner should not "fix" it.
- The error message must not collide with D-01's `:empty` CSS trap (below) — it renders ≥1 child node.
- Class separation (D-04): e.g. `.wiki-search-error` distinct from `.wiki-search-empty`; distinct copy. Both built via `createElement`/`textContent` only (T-135-06), query echoed via `textContent` (XSS-safe path).
- The `language` for both messages: `initSearch` computes `language = lang || findLanguage(document)` at init — both messages reuse the closure variable; `findLanguage` (lines 106-117) resolves `data-lang` → `lang` → `'en'`.

### Q5 — The e2e missing-slug fence case (D-13): exact extension point

Verified [VERIFIED: e2e/wiki.spec.mjs:1-100, read this session]:
- Target test: `'a page without a translation shows a disabled switcher; its missing twin 404s'` — step 3 already does:
  ```javascript
  const twin = await request.get('/wiki/fr/phase-146-unpaired', { maxRedirects: 0 });
  expect(twin.status()).toBe(404);
  ```
- Extension (all literals, per the fence header rule): from `twin.text()` assert `toContain('<h1>Page introuvable</h1>')`, the crumb home anchor `<a href="/wiki/fr/">Accueil</a>`, the tail `<span>Page introuvable</span>` inside the `.wiki-breadcrumbs` nav, and the slug body sentence for a slug-bearing case (`/wiki/en/constructor` is the existing literal-slug 404 test asserting `<h1>Page not found</h1>` — extend it the same way for EN + slug copy).
- No new test needed; selectors: `page.locator('nav.wiki-breadcrumbs')` or body-`toContain` on the request fixture (the request-based assertions match the existing style and need no browser page).
- Empty-state e2e: follow the search case's shape — arm `page.waitForResponse` for `/wiki/en/search-index.json` **before** `fill('tasks')`, then fill a deterministic zero-hit literal (pick something matching no corpus title/heading/body — verify against `docs/wiki/en/*.md` at write time) and assert the empty-state element inside `#wiki-search-results`.
- Error-path e2e (optional): `context.route('**/wiki/en/search-index.json', route => route.abort())` exercises the catch. PATTERNS flags this: the header bans *app mocks that fake success*; a route-abort simulating failure is the standard Playwright idiom — keep it minimal and justified, or leave the error path to unit tests (the unit suite already imports `initSearch` with a DOM shim, see wiki-validation-135.test.mjs:449 which stubs `getElementById` for exactly this).

## The single biggest hidden trap (from PATTERNS, re-verified)

`.wiki-search-results:empty { display: none; }` [VERIFIED: src/wiki/wiki.css:221-223]:
```css
.wiki-search-results:empty {
  display: none;
}
```
Any empty-state or error render MUST append at least one child node (e.g. a `<p class="wiki-search-empty">`). `resultsEl.textContent = 'msg'` alone also works (text node ≠ empty), but the established render pattern is element children — either way the container must become non-`:empty` or the message is invisible. This also means the empty/error state inherits the container's border/background box, which is the intended visual family.

## Standard Stack

**No new dependencies.** Everything is Node built-ins + existing first-party modules. Package Legitimacy Audit: not applicable — this phase installs zero packages (verified: no `npm install` surface involved; test stack is `node --test`, e2e is existing `@playwright/test`).

| Tool | Version | Purpose | Source |
|------|---------|---------|--------|
| `node --test` | repo `.nvmrc` pinned | unit pins | `package.json` `"test": "node --test --test-concurrency=2 --test-timeout=120000 test/*.test.mjs"` |
| `@playwright/test` | existing devDep | e2e fence | existing `e2e/wiki.spec.mjs` |
| `escapeHtml` | first-party (`src/core/wiki-md.js`) | all server-side interpolation | existing import |

## Common Pitfalls

1. **`:empty` invisibility** — see above. Warning sign: e2e passes (element exists in DOM) but screenshot shows nothing.
2. **`||` fallback on `sectionLabel` leaking "Home" onto normal section-less pages** — verify which corpus docs render with `section: null` before choosing the label mechanism; prefer explicit opt. Warning sign: corpus diff beyond the two 404 pages.
3. **Rejected-promise caching** — without `indexPromise = null`, the error message shows once and every later keystroke silently no-ops into the same cached rejection (it *does* re-enter catch, so the message re-renders, but no network retry ever happens — D-05's contract broken).
4. **Slug in the crumb** — D-06 forbids it; the tail comes from `doc.title`, which `wikiNotFoundPage` controls — never pass the slug as `title`.
5. **Caller 14658 has no slug** — a naive non-optional 4th parameter crashes the grammar-miss 404 branch (e.g. `/wiki/en/` without a slug segment). Default the parameter and gate the sentence.
6. **e2e literal discipline** — fence header bans deriving expected strings from app functions; the new assertions must be literal FR/EN strings, including U+2019 apostrophes if used in FR copy (CHROME precedent: `Fil d’Ariane` uses U+2019).

## Proposed FR copy (D-11 draft — owner validates at UAT) [ASSUMED — draft, not validated]

| Key | EN | FR draft |
|-----|----|----------|
| empty state | No results for “{q}” | Aucun résultat pour « {q} » |
| browse all | Browse all wiki pages | Parcourir toutes les pages du wiki |
| search unavailable | Search is temporarily unavailable. Try typing again. | La recherche est momentanément indisponible. Retapez pour réessayer. |
| 404 body sentence | The page /wiki/{lang}/{slug} does not exist. | La page /wiki/{lang}/{slug} n’existe pas. |
| crumb tail | (free — `Page not found`) | (free — `Page introuvable`) |
| crumb home | (free — `Home`) | (free — `Accueil`) |

## Validation Architecture

| Req | Behavior | Test | Command |
|-----|----------|------|---------|
| WUX-01 zero-hit | empty state renders in results zone, localized | unit (DOM shim, existing pattern wiki-validation-135.test.mjs:449) + e2e | `node --test test/wiki-search.test.mjs` ; `npm run e2e:wiki` |
| WUX-01 error | distinct message, retry on next input | unit via DOM shim + `fetch` stub | `node --test test/wiki-search.test.mjs` |
| WUX-02 breadcrumb | named same-language home anchor + not-found tail, HTTP still 404 | unit pin (renderPage, both langs) + e2e literals | `node --test test/wiki-site.test.mjs` ; `npm run e2e:wiki` |
| D-12 pin | 404 render drifts loudly | new test in wiki-site.test.mjs | `node --test test/wiki-site.test.mjs` |
| Parity guard | no unintended page-body change | existing corpus tests (must stay green untouched) | `npm test` |

CI: `wiki-fence` job runs `npm run e2e:wiki` (10× repeats, `--retries=0`) on every PR — new e2e assertions ride it with no workflow change [VERIFIED: .github/workflows/ci.yml:53-68].

Wave 0 gaps: none — all frameworks/configs exist. (If planner adds the error-path fetch stub, it lives inside the existing DOM-shim test file.)

## Assumptions Log

| # | Claim | Section | Risk if Wrong |
|---|-------|---------|---------------|
| A1 | FR copy drafts (table above) | Proposed FR copy | Owner corrects wording at UAT (D-11 makes this a sanctioned residual) |
| A2 | No corpus doc renders with `section: null` in a way that matters — to be confirmed by one grep before locking the crumb-label mechanism | Pitfall 2 | "Home" label leaks onto normal pages → parity violation caught by review/e2e |
| A3 | Zero-hit e2e literal (garbage query) chosen at write time matches nothing in corpus | Q5 | Test fails immediately and visibly (self-correcting) |

Everything else in this document is `[VERIFIED: <file:lines>]` from reads this session — no external docs were consulted and none were needed (no third-party APIs involved).

## Open Questions (RESOLVED)

1. **Crumb-label mechanism** — RESOLVED as an explicit `renderPage` opt (`crumbHomeLabel`), decided in Plan 148-02 Task 1, which also performs the front-matter `section` census (assumption A2) as its step-1 verification. No open questions remain.

## Sources

### Primary (HIGH confidence)
- Direct file reads this session: `src/wiki/search.js` (100-200), `src/core/wiki-site.js` (33-70, 209-210, 310-358), `server.js` (14480-14520, 14625-14665), `test/wiki-site.test.mjs` (300-360), `test/wiki-search.test.mjs` (1-30, 159-160 via grep+context), `test/wiki-validation-135.test.mjs` (1-60, 449), `e2e/wiki.spec.mjs` (1-100), `src/wiki/wiki.css` (210-256), `.github/workflows/ci.yml` (45-75), `package.json` scripts.
- Negative-evidence greps: no byte-parity/golden/snapshot wiki test exists (repo-wide `grep`/`find`, 2026-12-05).

### Secondary / Tertiary
- None used — in-repo research only.

## Metadata

**Confidence breakdown:** Standard stack — HIGH (zero new deps). Architecture — HIGH (all paths read). Pitfalls — HIGH (each verified in source).
**Research date:** 2026-12-05. **Valid until:** 30 days (in-repo surfaces; re-verify only if a parallel phase touches wiki-site.js/search.js).
