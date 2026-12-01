---
gsd_state_version: "1.0"
milestone: v3.17
milestone_name: Documentation Wiki
current_phase: 136
current_phase_name: Screenshot Pipeline
status: executing
stopped_at: Completed 136-01-PLAN.md
last_updated: "2026-12-01T21:48:35.802Z"
last_activity: 2026-12-01
last_activity_desc: 136-01 executed — wiki image rendering (figure + figcaption legend)
state_head: 9d226f2b3e688cd3ed0dc6d108709a71d374c6f0
progress:
  total_phases: 4
  completed_phases: 2
  total_plans: 24
  completed_plans: 19
  percent: 50
---

# Project State: Projects Studio — v3.17 Documentation Wiki (in progress)

## Project Reference

See: `.planning/PROJECT.md`

- **Core value:** Self-hosted, zero-dependency, multi-tenant project-management workspace.
- **Current focus:** v3.17 Documentation Wiki — a bilingual EN/FR wiki served at `/wiki/*` by the app's own server, written from the running app.
- **Roadmap:** `.planning/ROADMAP.md` — 4 phases (134–137), 16/16 requirements mapped.
- **Requirements:** `.planning/REQUIREMENTS.md` — WIKI-01..WIKI-16.

## Current Position

Phase: 136 (Screenshot Pipeline) — 136-01 complete, next is 136-02 (manifest + contract suite)
Previous: 135 (Wiki Site at /wiki/) — COMPLETE 2026-12-01, UAT 4/4 passed
Last activity: 2026-12-01 — 136-01 wiki image rendering executed (3 tasks, 3 commits)

## Performance Metrics

| Phase | Plans | Tasks | Duration | Started | Completed  |
| ----- | ----- | ----- | -------- | ------- | ---------- |
| 134   | 12    | —     | —        | —       | 2026-12-01 |
| 135   | 6     | —     | —        | —       | 2026-12-01 |
**Per-Plan Metrics:**

| Plan | Duration | Tasks | Files |
|------|----------|-------|-------|
| Phase 136 P01 | 7min | 3 tasks | 3 files |

## Accumulated Context

### Decisions (milestone-invariant)

- **Wiki content is runtime data.** `docs/wiki/{en,fr}/*.md` is read from disk per request, not bundled — so it ships in the Docker image (`COPY --from=build /app/docs/wiki ./docs/wiki`, commit `a9267e10`) and stays owner-editable without a code change (WIKI-04).
- **`src/core/template-md.js` is byte-untouched.** The wiki renderer is a sibling, `src/core/wiki-md.js`; the template renderer's escaping contract was never widened for a second consumer.
- **Wiki chrome labels live in a per-language dict in `src/core/wiki-site.js`**, never in `src/locales/` — the standalone pages must not couple to the SPA locale registry. FR terms follow `docs/i18n-fr-glossary.md`.
- **CSP `script-src 'self'` is absolute on wiki pages.** No inline `<script>` ever; the theme boot, search and mobile menu are external modules (`/wiki/boot.js`, `/wiki/search.js`, `/wiki/nav.js`) served through the chrome route.
- **CSS cascade order is load-bearing on the wiki stylesheet.** The `@media (max-width: 900px)` block must stay at the END of `src/wiki/wiki.css`: it and the base `.wiki-sidebar`/`.wiki-main` rules share specificity (0,1,0), so only source order makes the mobile rules win. Violating it silently re-breaks every phone (nav becomes a sticky viewport-tall scroll trap painted over the article). Pinned by `test/wiki-mobile-menu.test.mjs`.
- **The wiki is auth-gated.** `/wiki/*` runs the same `currentUser` gate as the app: document navigations 302 to `/login?next=…` (built only from `url.pathname`), fetch-style requests get JSON 401 `signInRequired`.
- **SSO mode disclosure stays in DEPLOY.md and the boot log only** — never a UI hint, never a wiki page. Checked at milestone end (WIKI-15).
- **Standing gates:** zero new npm dependencies for the wiki (node: builtins only); no DDL; prettier byte-identical; full suite green at 0 documented failures.

### Open questions (decide at phase discuss)

- **Phase 136:** decided 2026-12-01 — see `.planning/phases/136-screenshot-pipeline/136-CONTEXT.md` (D-01..D-12). Short form: UI-bearing pages only, one full-viewport 1440×900 DPR-2 light-theme shot each; annotations baked in from `boundingBox()` via an injected SVG overlay; numbered legend in the markdown caption; EN captures only with a language-keyed manifest; `scripts/wiki-screenshots.mjs` run by hand, never in `npm test`.
- **Phase 137:** README + Help-popover links were fenced OFF in phase 135 (gate tests assert `README.md` has no `/wiki` link and `src/shell/layout.js` has zero wiki references); both fences come down in 137.

### Todos

- Phase 136 in progress: 136-01 done (renderer image support); 136-02..136-06 remain. 137 follows.
- Carried debt (documented, not this milestone): 126 WR-02/WR-03 regression-cell promotion; singleton-contention parks (WINDOWS :207-209).

### Blockers

(none)

## Session Continuity

**Last session:** 2026-12-01T21:48:35.732Z
**Stopped at:** Completed 136-01-PLAN.md
**Resume file:** None

- **Last action:** executed 136-01 — wiki image rendering: block image rule → `<figure>` + `<figcaption>` ordered legend, inline rule, token-only CSS, 10-case renderer matrix. 62 wiki tests green; full suite 3071 tests / 3039 pass / 0 fail / 32 skipped.
- **Next:** `/gsd-execute-phase 136` continues with 136-02 (capture manifest + static contract suite + `npm run wiki:screenshots`). The `.gitkeep`-only fence at `test/wiki-phase-gate.test.mjs:410` is still in place — 136-04 retires it.
- **Suite baseline:** 3071 tests, 3039 pass, 0 fail, 32 skipped.

## Decisions

- 2026-12-01 — Phase 136 screenshots are annotated at capture time, not post-processed: the overlay is injected into the live page from `locator.boundingBox()` before the shot, because Node ships no image library and the project forbids new runtime dependencies. The numbered legend stays in markdown so it is translatable and searchable.
- 2026-12-01 — Phase 135 closed on executed evidence, not on assertion: the four `human_needed` items were run against a live loopback server rather than accepted from the verifier's read of the source. That pass found a real mobile defect the automated gates could not see.
- [Phase 136]: Wiki images: the renderer rejects foreign schemes and .svg at render time (not via CSP) and only an ordered list becomes a legend — imageSrc() is the single whitelist gate for the block and inline rules.
