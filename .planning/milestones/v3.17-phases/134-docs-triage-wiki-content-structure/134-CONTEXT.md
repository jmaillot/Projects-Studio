# Phase 134 Context — Docs Triage & Wiki Content Structure

**Gathered:** 2026-12-01, from owner discussion (milestone definition conversation, 2026-11-29 → 12-01). These are USER DECISIONS — locked unless the owner changes them.

## What this phase delivers

The triage + content-structure foundation for milestone v3.17 Documentation Wiki. No `/wiki/*` serving, no screenshots, no UI integration in this phase — those are phases 135–137.

## Locked decisions (owner-confirmed)

1. **Wiki lives in-repo, served by gr8r itself** (phase 135). Pages are Markdown files on disk (e.g. `docs/wiki/`), one file per page with front-matter (title, order, section). Owner must be able to edit pages without touching code. In-repo (not GitHub `.wiki.git`) so docs survive a future repo migration — repo may move in a future release; nothing may hardcode the current GitHub URL.
2. **Two guides, one corpus:** User Guide (end users) + Developer/Admin Guide (self-hosters). Inspiration: https://wiki.appdevclub.com/ (docs-style: left nav, clean pages) — but styled with gr8r's own design, not a foreign theme.
3. **Screenshots where convenient, always annotated** (phase 136): red boxes/arrows/numbered callouts drawn programmatically from `locator.boundingBox()` DOM coordinates — never eyeballed. Re-runnable script in `scripts/`, Playwright against a throwaway instance seeded with realistic demo data (no private info). Every screenshot visually verified.
4. **Wiki link placement:** in the sidebar **Help & Resources popover** (`src/shell/layout.js`, the `data-pop="help"` button area) — not a dedicated sidebar button, not both.
5. **Bilingual EN + FR** with a language switcher. FR follows `docs/i18n-fr-glossary.md`.
6. **Client-side full-text search** (phase 135) — enough for a dozen-or-so pages, zero infra.
7. **Zero new runtime npm dependencies** — markdown renderer choice is a phase-135 plan-time decision under the project's zero-dep convention.
8. **SSO owner ruling (v3.16, must be respected):** OIDC mode disclosure lives in DEPLOY.md + boot log only, never in the UI. The wiki must not invent SSO UI hints; the Developer Guide reuses the three-mode operator surface (per-mode checklists, env matrix, AADSTS table, rotation runbooks) from DEPLOY.md.

## Triage expectations (from prior inventory, to be confirmed by the phase)

- Reuse nearly verbatim: `DEPLOY.md` (~2000 lines, thorough), `MCP.md` (~1650 lines), `POSTGRES.md`, `DEVELOPMENT.md`, `project-templates.md`
- Internal working docs, excluded from wiki: `MCP-IDEAS.md`, `MCP-TEMPLATE-PROMPT.md`, `notification-audit.md`
- `i18n-fr-glossary.md`: internal tooling — referenced for FR translation, not a wiki page
- Biggest gap: **no end-user documentation exists** — the User Guide is written new from the app (boards/list/table/calendar/timeline/files views, members, teams, notifications, settings, templates, command palette). This is new writing, not copying.
- Fix outdated docs during wiki work, in context — no speculative upfront pass.

## Scope fences

- Do NOT build the `/wiki/*` server route, rendering, nav, or search (phase 135)
- Do NOT build the screenshot pipeline (phase 136)
- Do NOT touch `src/shell/layout.js` or README integration links (phase 137)
- Phase 134 output = triage record + wiki outline + the actual Markdown content files (with front-matter), in-repo, ready for phase 135 to serve them

## Model constraint (carried from milestone)

Default model GLM 5.3 Flash (`inferhub/cb/glm-5.3-flash`). Vision-heavy subtasks (screenshot verification, annotation review) may delegate to DeepSeek V4.1 Flash Images (`inferhub/cb/deepseek-v4.1-flash-sg`). Never switch models for non-vision work.

## Owner rulings added post-research (2026-12-01)

9. **DEPLOY/MCP wiki treatment = derived copies.** `docs/DEPLOY.md` stays canonical and test-pinned (`test/oidc-docs.test.mjs`, `test/totp-rewrap.test.mjs`, `test/restore-created-by.test.mjs:117`, `src/pages/auth.js:78`, `.env.example` — never move or rephrase it). Wiki Developer Guide pages are derived, restructured copies; drift risk is accepted and checked at phase 137.
10. **Wiki Home page is written fresh** — NOT derived from README.md (README stays repo-internal, unchanged).

## Owner ruling added pre-planning (2026-12-01, supersedes scope fences below where they conflict)

11. **Canonical docs get a full refresh FIRST, inside this phase (WIKI-16).** Every file in `docs/` + `README.md` is reviewed against the current app and brought up to date BEFORE the triage/outline/content work uses them. README.md is fully rewritten. DEPLOY.md content may be updated but its test pins must stay green (tests read specific anchors from it — see ruling 9). The original triage decision "fix outdated docs in context, no upfront pass" is superseded: the owner wants the refresh upfront.
