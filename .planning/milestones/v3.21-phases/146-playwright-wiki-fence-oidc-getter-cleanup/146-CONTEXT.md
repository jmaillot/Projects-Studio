# Phase 146: Playwright Wiki Fence + OIDC Getter Cleanup - Context

**Gathered:** 2026-12-04
**Status:** Ready for planning

<domain>
## Phase Boundary

A new Playwright spec (`e2e/wiki.spec.mjs`) fences public wiki behavior over real HTTP — closing the WIKI-09 audit gap — and the inert `api.oidcMode` client getter (state + getter + ingest) is removed from `src/core/api.js` with zero UI or server change. The two items are file-disjoint and ride the same phase. The fence lands after Phase 145 so it fences fixed behavior. Wiki search empty state and 404 breadcrumb fix are owner-deferred (later milestone) — the fence must not pin them.

</domain>

<decisions>
## Implementation Decisions

### Config placement
- **D-01:** Dedicated `e2e/wiki.playwright.config.mjs`, mirroring the `demo.playwright.config.mjs` precedent: the shared `e2e/playwright.config.mjs` gets a `testIgnore` carve-out for `wiki.spec.mjs` (same mechanism as the existing `demo-locale.spec.mjs` exclusion). The fence runs accountless, isolated from the main fixture suite. — **Reversibility:** reversible — a second config file is additive; removing it restores single-config behavior with no migration.

### Server boot
- **D-02:** The dedicated wiki config reuses `e2e/server.mjs` as its webServer (same boot path as the main config). The fence proves the wiki against the exact server users run; one boot path to maintain, no drift risk.

### Stability gate wiring
- **D-03:** The 10× consecutive at `retries=0` gate is enforced BOTH in phase verification AND in CI — the fence actively guards every push, not just ships. — **Reversibility:** reversible — a CI job entry is additive.
- **D-04:** CI shape: a separate wiki-fence job in `.github/workflows/ci.yml`, parallel to the e2e job. A fence flake never blocks or gets masked by the main e2e suite.
- **D-05:** Script wiring: a new npm script (e.g. `e2e:wiki`) targets the dedicated config with the 10× retries=0 loop; `npm run e2e` stays untouched (main config only). Clear ownership per suite.

### oidcMode removal scope
- **D-06:** Full removal including the ingest line: delete `state.oidcMode` key (api.js:34), the getter (api.js:165–166), AND the ingest assignment (api.js:243). The server `/api/config` oidcMode field stays untouched (boot-frozen enum, byte-pinned, doc-contract tests pass unchanged) — it simply stops being consumed client-side. Scout confirmed zero consumers: `src/pages/auth.js` uses `api.oidcEnabled`/`api.oidcIdp` only. — **Reversibility:** reversible — local dead-code removal, single file, no contract change.
- **D-07:** Annotation home: a short comment at the old ingest site in `src/core/api.js` recording the removal and the stale 137-SSO-AUDIT grep-count evidence (annotate-not-rewrite), with a pointer to the surviving `/api/config` field. Evidence lives next to the code it describes.

### Fence spec content
- **D-08:** WR-01 closure: the `/wiki/en/constructor` slug is pinned as a case in `e2e/wiki.spec.mjs` (fetch + status/content assertion over real HTTP). The corpus unit tests stay as-is.
- **D-09:** Disabled-switcher assertion is `aria-disabled="true"`-first (the template already emits it at `src/core/wiki-site.js:214`, plus absence of href) — ties the fence to the accessible contract v3.17 locked ("disabled, never a silent redirect"). The `wiki-lang-switch--disabled` class is checked as secondary, if at all; the fence must not couple to styling classes that may legitimately be renamed.
- **D-10:** Search pin scope: positive path only — a known query renders its result over real HTTP, as shipped today. No no-match/empty-state assertions; that behavior is owner-deferred (v3.21 milestone constraints) and unimplemented.

### Baseline accounting
- **D-11:** No baseline impact: Playwright specs are outside the unit-suite baseline (3368 tests / 0 fail / 32 skipped). The 10× retries=0 gate is the fence's own quality bar; no count updates or spec-count tracking.

### the agent's Discretion
- Exact mechanics of the 10× loop inside the `e2e:wiki` script (repeat-each vs. shell loop) and its CI job steps.
- Fence spec test organization, selectors beyond the aria-disabled contract, and the constructor-page assertion details.
- Wording and exact placement of the api.js annotation comment.
- npm script naming (`e2e:wiki` is a suggestion, not a lock).

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Phase definition
- `.planning/ROADMAP.md` §Phase 146 — goal, success criteria, milestone constraints (zero new deps, zero DDL, zero pin moves; baseline 3368/0/32)
- `.planning/ROADMAP.md` §Constraints (line ~69) — owner-deferred items list: wiki search empty state, 404 breadcrumb fix are NOT in scope; `switcherTarget` may only be wired, never deleted

### Code (fence surface)
- `e2e/playwright.config.mjs` — shared config to carve out `wiki.spec.mjs` via `testIgnore`; note the existing `demo-locale.spec.mjs` exclusion as the pattern
- `e2e/demo.playwright.config.mjs` — the second-config precedent (structure, webServer shape, reporting)
- `e2e/server.mjs` — the webServer boot path the dedicated config reuses (D-02)
- `src/core/wiki-site.js:204-216` — `renderPage` switcher rendering: `aria-disabled="true"` + disabled class on the null `langSwitchTarget` path (D-09 assertion target)
- `src/core/api.js:34,165-166,243` — the dead `oidcMode` surface (state key, getter, ingest) to remove (D-06)
- `src/pages/auth.js:~80-93` — proof of zero consumers (`api.oidcEnabled`/`api.oidcIdp` only) and the comment documenting that mode disclosure was removed from UI at owner request

### Code (server contract — must remain untouched)
- `server.js` `/api/config` handler — oidcMode field is byte-pinned; doc-contract tests must pass unchanged
- `test/wiki-i18n.test.mjs`, `test/wiki-phase-gate.test.mjs` — corpus fence; baseline counts never move downward

### Prior decisions
- `.planning/phases/145-wiki-render-debt-switchertarget-dedupe/145-CONTEXT.md` — wiki render debt; fence lands on fixed behavior; WR-01 origin
- `.planning/phases/145-wiki-render-debt-switchertarget-dedupe/145-REVIEW.md` — WR-01 ("add `/wiki/en/constructor` to a gate inventory") closed by D-08
- `.planning/PROJECT.md` — v3.17 wiki record: public wiki locked, missing-slug = "disabled, never a silent redirect"

No external specs/ADRs — requirements fully captured in decisions above and the roadmap success criteria.

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- `e2e/demo.playwright.config.mjs` — structural model for the dedicated config (defineConfig, testIgnore carve-out in shared config, own npm invocation)
- `e2e/server.mjs` webServer + `/api/health` readiness check — boot path reused by the wiki config
- `@playwright/test` ^1.65.1 devDependency and the 28-spec `e2e/` harness — conventions (list reporter, trace retain-on-failure, locale pinning) to follow

### Established Patterns
- Second-config carve-out via `testIgnore` in the shared config (demo precedent) — the exact mechanism D-01 reuses
- CI workflow `.github/workflows/ci.yml` — where the parallel wiki-fence job lands (D-04)
- Corpus fence tests pin rendered output; baseline counts move only upward

### Integration Points
- `src/core/api.js` ingest path (`/api/config` boot fetch) — the only file touched by the OIDC cleanup
- `e2e/wiki.spec.mjs` (new) — connects to nothing server-side; pure HTTP/page assertions against `e2e/server.mjs`

</code_context>

<specifics>
## Specific Ideas

The disabled-switcher assertion must bind to the accessible contract (`aria-disabled="true"`, no href), not styling classes — v3.17 locked the behavior as "disabled, never a silent redirect". The fence pins behavior as shipped (positive search path, constructor slug, EN/FR switcher incl. missing-slug disabled case, public reachability) and must not pin owner-deferred debt (search empty state, 404 breadcrumb).

</specifics>

<deferred>
## Deferred Ideas

None — discussion stayed within phase scope. Wiki search empty state and 404 breadcrumb fix were explicitly confirmed as owner-deferred to a later milestone (roadmap constraint), not deferred by this discussion.

</deferred>

---

*Phase: 146-Playwright Wiki Fence + OIDC Getter Cleanup*
*Context gathered: 2026-12-04*
