---
gsd_state_version: "1.0"
milestone: v3.17
milestone_name: Documentation Wiki
current_phase: 137
current_phase_name: Integration & Quality
status: shipped
stopped_at: Milestone v3.17 shipped 2026-12-02 — audit passed, archived, tagged; no next milestone defined
last_updated: "2026-12-02T13:00:00.000Z"
last_activity: 2026-12-02
last_activity_desc: Milestone v3.17 audit passed (16/16 requirements, 12/12 connections, 4/4 flows), 18 lint/format violations cleared, archived and tagged
state_head: 06a60c801808e7791c0727b3502472bf1372d758
progress:
  total_phases: 4
  completed_phases: 4
  total_plans: 27
  completed_plans: 27
  percent: 100
---

# Project State: Projects Studio — v3.17 Documentation Wiki (shipped 2026-12-02)

## Project Reference

See: `.planning/PROJECT.md`

- **Core value:** Self-hosted, zero-dependency, multi-tenant project-management workspace.
- **Current focus:** v3.17 Documentation Wiki — a bilingual EN/FR wiki served at `/wiki/*` by the app's own server, written from the running app.
- **Roadmap:** `.planning/ROADMAP.md` — collapsed to shipped entries; the next milestone is undefined.
- **Requirements:** archived to `.planning/milestones/v3.17-REQUIREMENTS.md` (WIKI-01..WIKI-16, all satisfied). The live `.planning/REQUIREMENTS.md` is retired at close; the next milestone creates its own.

## Current Position

**Milestone v3.17 SHIPPED 2026-12-02.** All four phases complete and verified, milestone audit
passed, artifacts archived to `.planning/milestones/v3.17-*`, tagged `v3.17`.

Phase: 137 — Integration & Quality (complete)
Previous: 135 (Wiki Site at /wiki/) — COMPLETE 2026-12-01, UAT 4/4 passed
Last activity: 2026-12-02 — milestone audit passed; 18 lint/format violations cleared; closed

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

- **Phase 136:** decided 2026-12-01 — see `.planning/milestones/v3.17-phases/136-screenshot-pipeline/136-CONTEXT.md` (D-01..D-12). Short form: UI-bearing pages only, one full-viewport 1440×900 DPR-2 light-theme shot each; annotations baked in from `boundingBox()` via an injected SVG overlay; numbered legend in the markdown caption; EN captures only with a language-keyed manifest; `scripts/wiki-screenshots.mjs` run by hand, never in `npm test`.
- **Phase 137:** README + Help-popover links were fenced OFF in phase 135 (gate tests assert `README.md` has no `/wiki` link and `src/shell/layout.js` has zero wiki references); both fences come down in 137.

### Todos

- Phases 134-137 COMPLETE and verified. 27/27 plans executed; `137-VERIFICATION.md` is `passed` 20/20.
- Milestone v3.17 CLOSED. Phase 134's `human_needed` item was closed 2026-12-02 on an **agent-verified** basis by owner decision: all 31 EN pages read against the code across two passes (12 defects), the owner's own review of the shipped wiki found 5 more, all 17 fixed in EN and FR; FR verified mechanically (parity, label grep, every fix mirrored), not read as prose. No human reader is attributed.
- Non-blocking UI review warnings (recorded in `137-UI-REVIEW.md`, not fixed): pager overhangs the 46rem text column by 140px; `h3` and `h4` are byte-identical so `####` collapses into `###`; no skip link (35 tab stops before the article); search lacks combobox roles and an empty state; badges are illegible at 1× render; the header sits off the 1200px grid.
- Deliberately left alone: the `|| true` tautology at `test/wiki-phase-gate.test.mjs:173` (pre-existing phase-135 defect; the gap it left is covered by `test/wiki-validation-135.test.mjs`).
- Carried debt (documented, not this milestone): 126 WR-02/WR-03 regression-cell promotion; singleton-contention parks (WINDOWS :207-209).

### Blockers

(none)

## Session Continuity

**Last session:** 2026-12-02T13:00:00.000Z
**Stopped at:** Milestone v3.17 shipped — audited, archived, tagged. No next milestone defined.
**Resume file:** None — the next action is `/gsd-new-milestone`.

- **Last action:** ran `/gsd-audit-milestone` (owner's choice: audit before close rather than an
  override closeout). The integration checker wired all 12 expected cross-phase connections and
  found the one real defect the milestone had been carrying: **CI's lint and format gates**, which
  run before `npm test`, had gained 10 lint errors and 8 prettier failures in files this milestone
  wrote — invisible because both gates were already red at v3.16 (16 errors / 10 files), so the
  extra violations changed nothing observable. `137-VERIFICATION.md:132` had recorded lint as
  "✓ PASS" by scoping the command to four files. All 18 were removed at source (dead code deleted,
  unused parameters dropped, eight files reformatted); both gates are now back to their v3.16
  baseline and no longer worse. Audit report: `v3.17-MILESTONE-AUDIT.md`.
- **Owner decision, 2026-12-02:** the wiki is now **public**. The auth gate was removed from `handleWiki` (`d6da4c22`) because gating the hosting guide behind an account made it readable only by people who already had one. Safe structurally — `renderPage()` takes no user parameter, so the document cannot vary by viewer. T-135-03/T-137-05/T-137-06 moved from `mitigate` to `accept` with the residual exposures written down (R-135-01, R-137-02). The sign-in card now links the wiki.
- **Next:** nothing owed on v3.17. Open follow-ups, none blocking: the FR prose was never read by a human (accepted risk, recorded in `134-VERIFICATION.md`); the SSO generic-IdP extension is drafted but unplanned (`docs/draft-sso-generic-idp.md`, owner's file, left untriaged on purpose); the v3.17 wiki debt is listed in `v3.17-MILESTONE-AUDIT.md` (dead `switcherTarget`, no search empty state, empty 404 breadcrumb anchor, no Playwright fence for the wiki). CI's lint/format gates were already red at v3.16 (16 errors / 10 files) and remain so — this milestone removed the 18 violations it had added and stopped there.
- **Suite baseline:** 3159 tests, 3126 pass, **1 accepted red**, 32 skipped. The red is `WIKI-01` on the owner's untriaged draft (see the decision below). A second, intermittent failure has been seen in `test/workspace-logo.test.mjs` and `test/backup-scheduler.test.mjs` under `--test-concurrency=2` (each green in isolation and on the next full run) — a pre-existing contention park, `WINDOWS.md:207`. The milestone's own gates were run sequentially rather than in parallel for this reason.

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
- 2026-12-02 — **The wiki is public.** Gating documentation behind a session made the hosting guide readable only by people who already had an account, which is backwards: the guide is what tells a developer how to get one. The gate was removed from `handleWiki`; the session is resolved only where it still earns its keep (the bare `/wiki` language negotiation, falling back to Accept-Language, and the 404 chrome), so the common page path pays for no lookup. Safety rests on a structural property, not a policy: `renderPage()` takes no user parameter, so the document cannot vary by viewer — asserted by comparing two anonymous renders byte-for-byte. Accepted knowingly and recorded in the security files: the deploy/SSO/TOTP pages describe operator architecture, and the corpus is enumerable without a session (R-135-01, R-137-02).
- 2026-12-02 — **The capability gates were run sequentially, not in parallel.** The Nyquist auditors execute test suites, and three parallel suite runs invite the known `test/backup-scheduler.test.mjs` flake under `--test-concurrency=2`; the UI review ran last and alone because it needs Playwright and Chromium.
- 2026-12-02 — **The repo slug in the wiki is a placeholder, the one in DEPLOY.md is literal.** The 134 naming sweep had replaced `jmaillot/gr8r` with `jmaillot/Projects Studio` — a repository name containing a space, which GitHub cannot host and the shell splits into two words. DEPLOY.md is the owner's own runbook and restores the literal slug; the wiki ships to self-hosters who fork, so it uses `YOUR_ORG/YOUR_REPO` alongside the existing `SERVER_IP` placeholder, and rendered wiki output must never contain "gr8r".
- 2026-12-02 — **Gate artifacts are additive.** The Nyquist pass added `test/wiki-validation-13*.test.mjs` and did not modify any pre-existing test or implementation file, so the milestone's fences are strictly stronger than they were. The one exception is a deliberate fix: the phase-135 fence at `test/wiki-phase-gate.test.mjs:173` ends in `|| true` and can never fail — it was left in place (pre-existing, out of scope) but the behaviour it claims is now genuinely asserted in `test/wiki-validation-135.test.mjs`, which executes `boot.js` in a `vm`.
- 2026-12-02 — **GSD phase numbers are gone from everything a product user or a self-hoster reads.** "Depuis la phase 45" is true and means nothing to someone installing the product; it also dates the page to a development cycle they cannot see. Removed from all 62 wiki pages and from `DEPLOY.md`, `MCP.md`, `DEVELOPMENT.md` and `project-templates.md`. `DEPLOY.md` keeps its 0–22 section numbering (tests pin it) and the wiki's provenance comments now say "any divergence is a defect in this page" instead of naming the phase that last checked them. `docs/notification-audit.md` keeps its phase numbers on purpose — it is a historical audit whose subject *is* the phase sequence.
- 2026-12-02 — **The wiki sidebar sections are native `<details>`, not a scripted accordion.** The wiki ships under CSP `script-src 'self'` with no build step for the nav, so a disclosure widget had to be markup. `<details>`/`<summary>` is the only native one, it works with scripting off, and it costs zero JS. The section holding the current page is `open`; on the index and the 404 every section is open so the map stays browsable. The `<h2>` lives inside `<summary>` — the one heading element the spec permits there — so the document outline and the toggle are the same control.
- 2026-12-02 — **`docs/draft-sso-generic-idp.md` is the owner's working draft and stays untriaged.** It is a pre-phase design note for a generic-IdP extension, not a live doc, and the owner's call is to leave it exactly where it is. Consequence: `WIKI-01` (`test/wiki-validation-134.test.mjs:54`) reports one failure — that file has no disposition in `134-TRIAGE.md`. **This is the only accepted red in the suite; do not "fix" it by adding a triage row, deleting the file or editing the fence.** The fence is right to flag an untriaged `docs/` entry; the exception is the owner's, and it is recorded here so no future session re-litigates it. Suite baseline is therefore 3159 tests / 3126 pass / **1 known fail** / 32 skipped.
