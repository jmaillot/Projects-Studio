# Phase 148: Wiki UX — Search Empty State & 404 Breadcrumb - Context

**Gathered:** 2026-12-05
**Status:** Ready for planning

<domain>
## Phase Boundary

Deliver the two deferred wiki UX gaps: (WUX-01) a localized, accessible empty state when a wiki search query matches zero pages, and (WUX-02) a named, same-language breadcrumb home anchor on wiki 404 pages. Real HTTP 404 status unchanged; all 64 successful page bodies byte-identical; only the two localized 404 breadcrumbs may change HTML. Indexing, ranking, SPA localization untouched.

</domain>

<decisions>
## Implementation Decisions

### Empty state (WUX-01)
- **D-01:** Zero-hit message renders inside the existing `#wiki-search-results` container (the same zone that shows hits) — no new containers, no shell markup addition for placement. — **Reversibility:** reversible
- **D-02:** Empty-state content = "No results for “{query}”" (query echoed) + a static "Browse all wiki pages" link to `/wiki/{lang}/`. No fake suggestions, no "see all results" for a zero-hit query, no fuzzy nearest-match machinery. — **Reversibility:** reversible
- **D-03:** Styling: new sibling class (e.g. `.wiki-search-empty`) alongside `.wiki-search-hit` in the existing wiki stylesheet — muted text, no hover, same visual family. Not a reuse of hit styling (would look clickable), not inline styles. — **Reversibility:** reversible

### Error path (WUX-01 adjacent)
- **D-04:** A failed search-index fetch shows a distinct "search unavailable" message in the results zone — different copy and class from the zero-hit state. Replaces today's silent `.catch(() => resultsEl.textContent = '')`. — **Reversibility:** reversible
- **D-05:** Recovery is retry-on-next-input: the existing lazy `getIndex()` promise reset gives a natural retry on the next keystroke. No auto-retry loop, no timer, no explicit retry link in the message. — **Reversibility:** reversible

### 404 breadcrumb (WUX-02)
- **D-06:** Breadcrumb tail on 404 = localized human message ("Page not found" / "Page introuvable"), never the requested slug — keeps the escape surface out of the crumb entirely. — **Reversibility:** reversible
- **D-07:** The requested slug appears in the 404 body copy (escaped, plain text), e.g. "The page /wiki/en/{slug} does not exist." — breadcrumb stays static. — **Reversibility:** reversible
- **D-08:** Breadcrumb home link targets the language root `/wiki/{lang}/` (matches the switcherTarget contract; FR 404 lands on `/wiki/fr/`). — **Reversibility:** reversible

### Accessibility
- **D-09:** `aria-live="polite"` on the results container so zero-hit and error messages announce without focus stealing. NOTE for planner: the container lives in the server-rendered shell — adding the attribute touches shell HTML, so the byte-parity fence interaction must be verified at planning (attribute addition to the shell affects ALL page bodies, which conflicts with "only the two 404 breadcrumbs may change" — resolve via an additive-attribute carve-out agreed in the plan, or render the live region client-side). — **Reversibility:** reversible
- **D-10:** Non-interactive elements follow the switcher's missing-slug pattern (`aria-disabled` + no-href); the browse-all link stays a real link; consistency with the pinned `e2e/wiki.spec.mjs` patterns. — **Reversibility:** reversible

### Copy & fence strategy
- **D-11:** FR copy is drafted during planning; owner validates French strings at UAT (v3.17 precedent: FR prose as accepted residual risk reviewed at the human gate). — **Reversibility:** reversible
- **D-12:** The changed localized 404 body becomes a pinned third render in the corpus parity test — the one sanctioned HTML diff gets a loud drift fence. — **Reversibility:** reversible
- **D-13:** The e2e fence's missing-slug case is extended to also assert the new breadcrumb (named same-language home anchor + "not found" tail) so both a11y patterns pin in one case. — **Reversibility:** reversible

### the agent's Discretion
- Exact class names, copy wording (within D-02/D-04/D-06 semantics), whether the live region is shell-rendered vs client-rendered (subject to D-09's byte-parity note), test file organization.

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Phase contract
- `.planning/ROADMAP.md` — Phase 148 section (goal, success criteria)
- `.planning/REQUIREMENTS.md` — WUX-01, WUX-02 definitions + milestone constraints

### Research (v3.22)
- `.planning/research/SUMMARY.md` — synthesis; acceptance details for both fixes
- `.planning/research/FEATURES.md` — empty-state/breadcrumb table stakes, "browse all" vs "see all results" reasoning

### Code surfaces (primary)
- `src/wiki/search.js` — client search: `initSearch`, `render()` (createElement/textContent-only rule T-135-06), `getIndex()` lazy promise, silent error catch to be replaced (D-04)
- `src/core/wiki-site.js` — server shell: search box + `#wiki-search-results` container (~line 321-326), breadcrumb nav (~line 335), 404 render path
- `test/wiki-site.test.mjs` + corpus parity test — the 64/64 byte-parity fence; add the 404 pin here (D-12)
- `e2e/wiki.spec.mjs` — fence to extend (D-13); missing-slug case pins the aria-disabled switcher pattern
- `server.js` wiki branch — 404 routing/caching context

### Prior decisions inherited
- v3.17 locked UX (135-CONTEXT): sidebar search box with live ranked results, top-8 cap — unchanged by this phase
- `.planning/milestones/v3.21-phases/146-playwright-wiki-fence-oidc-getter-cleanup/146-CONTEXT.md` — fence conventions (no sleeps, no networkidle, no weakened assertions)

</canonical_refs>

<code_context>
## Codebase Notes

- Search render is security-constrained: createElement/textContent ONLY, never innerHTML (T-135-06) — the empty state must follow it.
- `initSearch` auto-starts when `#wiki-search` + `#wiki-search-results` exist; auto-start guarded for test imports.
- Locale detection: `data-lang` attr → `lang` attr → fallback 'en'; both messages must use this resolution.
- Breadcrumb is server-rendered string concatenation with `escapeHtml` — D-06's "no slug in crumb" keeps this surface static.
- The wiki fence runs 10× at retries=0 in CI (`wiki-fence` job) — new assertions ride the existing spec.

</code_context>

<deferred>
## Noted for Later

- (none — no scope creep proposed during discussion)

</deferred>
