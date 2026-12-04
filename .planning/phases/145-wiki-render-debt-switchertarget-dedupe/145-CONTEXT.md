# Phase 145: Wiki Render Debt — `switcherTarget` Dedupe - Context

**Gathered:** 2026-12-04
**Status:** Ready for planning

<domain>
## Phase Boundary

Make the "missing slug → disabled switcher" rule live in exactly one place — the tested `switcherTarget` helper in `src/core/wiki-site.js` — with `server.js`'s `renderPage` call site wired to it. Dedupe, not removal: the helper stays. Shipped wiki behavior is byte-identical. No new capabilities; the other v3.17 wiki debt items (search empty state, 404 breadcrumb anchor, Playwright fence) belong to Phase 146 and the rest of the milestone.

</domain>

<decisions>
## Implementation Decisions

### Contract direction
- **D-01:** Adapt the call site to the helper's existing contract — `switcherTarget` keeps returning the full `/wiki/{other}/{slug}` URL (or `null`); `server.js` is rewired to it. Do NOT retitle the helper to slug-or-null. Rationale: zero churn in wiki-i18n's 13 test rows, which are the blast radius either way.
- **D-02:** Bridge by passing the URL through, not by stripping the prefix: `renderPage` accepts the URL directly and the template emits it as-is. No URL→slug parsing owned by server.js.
- **D-03:** The null → disabled rule moves into `renderPage`: helper returns `null`, `renderPage` renders the greyed/disabled switcher. The template's disabled rendering stays untouched — byte-identical by construction.

### Option naming
- **D-04:** Keep the `renderPage` option name `langSwitchTarget` — the option still means "where the language switcher points"; only its value's shape changes (slug → URL-or-null).
- **D-05:** Comment-only doc updates: the helper's docblock stays authoritative for the URL contract; update any comment describing the old slug-or-null contract inline. No docs sweep beyond comments.

### Verification scope
- **D-06:** Byte-identical verification covers every `/wiki/{lang}/{slug}` page in both languages, plus the index pages and the 404 path — not just the index pages named in the success criterion.
- **D-07:** The "before" render comes from the pre-change tree (git stash/checkout before the edit) via the v3.17 two-anonymous-renders pattern — truly the shipped code, not a logical equivalent-render.
- **D-08:** The byte-identical check is a re-runnable plan gate artifact (render-diff script or inline shell recorded in the plan), results captured in phase verification — consistent with the v3.17 pattern.

### the agent's Discretion
- Exact mechanics of the re-runnable render-diff script (form, location, invocation) — left to planning.
- Wording of the updated comments/docblocks.

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Phase definition
- `.planning/ROADMAP.md` §Phase 145 — goal, success criteria, research flag (resolved by D-01/D-02: adapt call site, pass URL through)

### Code (the dedupe surface)
- `src/core/wiki-site.js` — `switcherTarget()` (line ~76): the single home of the rule; URL-or-null contract is now authoritative per D-01/D-02
- `server.js` (~line 14623–14648) — `handleWiki` renderPage call site: inline predicate `otherPages[resolved.slug] ? resolved.slug : null` is the second copy to remove
- `test/wiki-i18n.test.mjs`, `test/wiki-phase-gate.test.mjs` — the wiki corpus fence; 13 i18n rows are the blast radius; must pass untouched, baseline counts never move downward

### Prior decisions
- `.planning/PROJECT.md` — v3.17 wiki record: public wiki locked, `renderPage()` takes no user parameter; missing-slug behavior locked as "disabled, never a silent redirect"; v3.17 two-anonymous-renders pattern (D-06/D-07 reuse it)

No external specs/ADRs — requirements fully captured in decisions above and the roadmap success criteria.

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- `switcherTarget(slug, fromLang, pagesOtherLang)` in `src/core/wiki-site.js:76` — already implemented, already unit-tested; the phase wires server.js to it rather than writing anything new
- `resolveWikiPath()` / `redirectTarget()` — sibling helpers in the same module; the call site already uses `resolveWikiPath`, so the import seam exists
- v3.17 two-anonymous-renders verification pattern — reusable for the D-06/D-07 gate

### Established Patterns
- Corpus fence tests (`wiki-i18n`, `wiki-phase-gate`) pin rendered output; baseline counts move only upward — constrains any render-affecting change to be byte-identical
- Milestone constraints: zero new runtime deps, zero DDL, zero pin moves; suite baseline 3368 tests / 0 fail / 32 skipped must hold

### Integration Points
- `server.js` `handleWiki()` — the single call site; `renderPage()` options object (line ~14641) where `langSwitchTarget` is computed
- `renderPage()` in `src/core/wiki-site.js` — receives `langSwitchTarget` in its options; with D-02/D-03 its contract becomes URL-or-null with null → disabled rendering

</code_context>

<specifics>
## Specific Ideas

No specific requirements — open to standard approaches. The roadmap's stated alternative ("retitle the contract to slug-or-null") was explicitly rejected in favor of adapting the call site.

</specifics>

<deferred>
## Deferred Ideas

None — discussion stayed within phase scope.

</deferred>

---

*Phase: 145 — Wiki Render Debt — `switcherTarget` Dedupe*
*Context gathered: 2026-12-04*
