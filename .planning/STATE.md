---
gsd_state_version: "1.0"
milestone: v3.17
milestone_name: Documentation Wiki
current_phase: 136
current_phase_name: Screenshot Pipeline
status: executing
stopped_at: Completed 136-06-PLAN.md
last_updated: "2026-12-01T23:40:45.933Z"
last_activity: 2026-12-01
last_activity_desc: 136-06 executed — all twelve captures inspected badge by badge, four corrections landed with their re-shots, WIKI-12 discharged with a committed record
state_head: 7ce52507c44e807dcf88bccd418606b3ece3107d
progress:
  total_phases: 4
  completed_phases: 2
  total_plans: 24
  completed_plans: 24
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

Phase: 136 (Screenshot Pipeline) — 136-06 complete; all six plans executed. Next: `/gsd-verify-work 136`, then Phase 137 (integration: README + Help-popover links, milestone-end audit)
Previous: 135 (Wiki Site at /wiki/) — COMPLETE 2026-12-01, UAT 4/4 passed
Last activity: 2026-12-01 — 136-06 vision pass executed (3 tasks, 3 commits, 12 PNGs inspected, 4 corrections)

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
| Phase 136 P06 | 17min | 3 tasks | 8 files |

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

- Phase 136 COMPLETE: 136-01 (renderer image support), 136-02 (manifest + static contract suite), 136-03 (capture orchestrator), 136-04 (annotated captures), 136-05 (figures + EN/FR legends) and 136-06 (vision pass + review record) all executed. Next: `/gsd-verify-work 136`, then Phase 137.
- Carried debt (documented, not this milestone): 126 WR-02/WR-03 regression-cell promotion; singleton-contention parks (WINDOWS :207-209).

### Blockers

(none)

## Session Continuity

**Last session:** 2026-12-01T23:40:45.857Z
**Stopped at:** Completed 136-06-PLAN.md
**Resume file:** None

- **Last action:** executed 136-06 — the vision pass over all twelve captures. Every PNG was opened and read badge by badge against its legend sentence, recorded in `136-VISUAL-REVIEW.md` as expected vs observed. Four corrections: `templates` box 3 widened from the pencil to its row (`.srow:has([data-a="tplEdit"])`), `deploy-webhooks` box 2 given a `fill` step so the URL field is no longer empty (both re-shot), and two legends rewritten in EN+FR because they named things the app does not render (`search-command-palette` mode badge, `deploy-backups-restore` "Run now"). Eight pages clean. Wiki suites 48/48; full suite 3098 tests / 3066 pass / 0 fail / 32 skipped.
- **Next:** `/gsd-verify-work 136` — all six plans of the phase are executed and the review record is committed. Phase 137 then takes the README and Help-popover links (fenced off in 135) plus the milestone-end audit.
- **Suite baseline:** 3098 tests, 3066 pass, 0 fail, 32 skipped — unchanged by 136-06, which added no tests. One unrelated flake seen once in `test/backup-scheduler.test.mjs` under `--test-concurrency=2` (13/13 in isolation, green on the next full run).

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
- [Phase 136]: 136-06: the vision pass splits corrections by kind — a box on the wrong control is a manifest change plus a re-shot (templates box 3 widened to .srow:has([data-a=tplEdit]); deploy-webhooks box 2 given a fill step so the URL field is not empty), while a sentence naming a control the app does not render is a corpus change in both languages (search-command-palette item 2: the mode badge exists only when mode !== 'cmd'; deploy-backups-restore item 2: the button reads Run backup, not the section heading Run now).
