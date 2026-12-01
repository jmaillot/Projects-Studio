---
gsd_state_version: "1.0"
milestone: v3.17
milestone_name: Documentation Wiki
current_phase: 136
current_phase_name: Screenshot Pipeline
status: executing
stopped_at: Completed 136-05-PLAN.md
last_updated: "2026-12-01T23:09:44.318Z"
last_activity: 2026-12-01
last_activity_desc: 136-05 executed — twelve figures with EN/FR legends in the corpus, corpus↔manifest↔assets contract pinned
state_head: d39b62ebec4775703070ba6368d6ef822919aa66
progress:
  total_phases: 4
  completed_phases: 2
  total_plans: 24
  completed_plans: 23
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

Phase: 136 (Screenshot Pipeline) — 136-05 complete, next is 136-06 (vision pass over the twelve PNGs + review record)
Previous: 135 (Wiki Site at /wiki/) — COMPLETE 2026-12-01, UAT 4/4 passed
Last activity: 2026-12-01 — 136-05 figures and translated legends executed (3 tasks, 3 commits, 24 pages + 1 test)

## Performance Metrics

| Phase | Plans | Tasks | Duration | Started | Completed  |
| ----- | ----- | ----- | -------- | ------- | ---------- |
| 134   | 12    | —     | —        | —       | 2026-12-01 |
| 135   | 6     | —     | —        | —       | 2026-12-01 |
**Per-Plan Metrics:**

| Plan | Duration | Tasks | Files |
|------|----------|-------|-------|
| Phase 136 P01 | 7min | 3 tasks | 3 files |
| Phase 136 P02 | 17min | 3 tasks | 3 files |
| Phase 136 P03 | 105m | 3 tasks | 1 files |
| Phase 136 P04 | 40min | 3 tasks | 17 files |
| Phase 136 P05 | 20min | 3 tasks | 25 files |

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

- Phase 136 in progress: 136-01 (renderer image support), 136-02 (manifest + static contract suite), 136-03 (capture orchestrator), 136-04 (annotated captures) and 136-05 (figures + EN/FR legends) done; 136-06 remains. 137 follows.
- Carried debt (documented, not this milestone): 126 WR-02/WR-03 regression-cell promotion; singleton-contention parks (WINDOWS :207-209).

### Blockers

(none)

## Session Continuity

**Last session:** 2026-12-01T23:09:44.245Z
**Stopped at:** Completed 136-05-PLAN.md
**Resume file:** None

- **Last action:** executed 136-04 — the annotation overlay: `scripts/wiki-screenshot-overlay.mjs` (pure `overlayShapes` geometry + `page.evaluate` SVG mount + the Buffer-only `assertOverlayDrew` pixel-delta guard), a twelve-case geometry matrix with no browser, and the twelve annotated 2880×1800 PNGs committed to `docs/wiki/assets/` (3.9 MB) alongside the replacement manifest-completeness fence. Overlay suite 12/12; phase gate 21/21; full suite 3091 tests / 3059 pass / 0 fail / 32 skipped.
- **Next:** `/gsd-execute-phase 136` continues with 136-05 — embed the twelve figures in `docs/wiki/{en,fr}` with translated numbered legends matching the manifest's `n` values. The `.gitkeep`-only fence at `test/wiki-phase-gate.test.mjs` is gone; the assets directory is now populated.
- **Suite baseline:** 3091 tests, 3059 pass, 0 fail, 32 skipped (the +12 over 3079 is the new overlay geometry suite). One unrelated flake seen once in `test/backup-scheduler.test.mjs` under `--test-concurrency=2` (13/13 in isolation, green on the next full run).

## Decisions

- 2026-12-01 — Phase 136 screenshots are annotated at capture time, not post-processed: the overlay is injected into the live page from `locator.boundingBox()` before the shot, because Node ships no image library and the project forbids new runtime dependencies. The numbered legend stays in markdown so it is translatable and searchable.
- 2026-12-01 — Phase 135 closed on executed evidence, not on assertion: the four `human_needed` items were run against a live loopback server rather than accepted from the verifier's read of the source. That pass found a real mobile defect the automated gates could not see.
- [Phase 136]: Wiki images: the renderer rejects foreign schemes and .svg at render time (not via CSP) and only an ordered list becomes a legend — imageSrc() is the single whitelist gate for the block and inline rules.
- [Phase 136]: 136-02: the capture manifest is inert data — zero imports, frozen exports — so npm test can police all twelve captures without ever loading Playwright; selectors are validated by a positive attribute whitelist (data-a/data-in/data-r/data-sec/data-tab/data-v/data-k/data-id), not a test-id substring check.
- [Phase 136]: 136-02: the twelve slugs are asserted as an explicit literal list, so a dropped or renamed capture fails loudly; 136-05 must translate the target labels recorded in the manifest rather than inventing new legend wording.
- [Phase 136]: Two-phase boot on one temp DATA_DIR: boot 2's backfillMemberships() rewrites the membership id to the seeded profile m1, which is what makes the 13 seeded notifications visible — asserted before the browser opens
- [Phase 136]: Playwright launched with handleSIGINT/SIGTERM/SIGHUP off and cleanup memoised as a promise plus a process.on('exit') backstop: Playwright's own SIGINT handler exits the process the moment ours returns, which leaked the temp data directory
- [Phase 136]: Fixture POSTs use project id p1, never the key WEB: the route regex accepts both but the lookup is by id and WEB answers 404 (Pitfall 6)
- [Phase 136]: 136-04: the annotation overlay is a fixed viewport-sized SVG injected with page.evaluate (addScriptTag throws under the wiki CSP), and its geometry is pure and import-free so npm test proves the arithmetic without a browser
- [Phase 136]: 136-04: overlayShapes throws on non-finite, zero-size and off-frame boxes instead of skipping them, and the pixel-delta guard requires BOTH the frame and the first target's crop to change — ink that landed elsewhere fails the run
- [Phase 136]: 136-04: three manifest selectors were scoped to the panel they name (drawer, teams page) rather than nudged by coordinate — the sidebar renders [data-r=team] and [data-a=newTeam] too, and a hover-only .kcard button matched [data-a=toggleDone] first
- [Phase 136]: Figure legends take the shipped PNG's manifest labels as ground truth, not the plan's draft prose — the three selectors re-scoped in 136-04 changed what the boxes actually show.
- [Phase 136]: Every legend sentence was checked against app source: no Gantt tab (the timeline entry uses a chart-gantt icon only), the notification filter has exactly all/unread, and the backup history row has no size column.
- [Phase 136]: deploy-key-custody-totp carries a two-item legend because its manifest declares two targets; the schema permits 2–4, so padding a third would invent a box the PNG does not draw.
