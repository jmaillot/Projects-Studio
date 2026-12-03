# Projects Studio

A calm, structured project management workspace: home dashboard, inbox, my tasks, favorites,
notifications, projects with board / list / table / calendar / timeline / files views,
members, teams, saved views, templates, activity and settings. Multi-workspace, multi-user,
self-hostable — and still a fully working browser-only demo.

Built with plain JavaScript ES modules and CSS, bundled by [Vite](https://vite.dev). There is
no UI framework and no runtime dependency beyond three well-scoped server libraries
(`pg`, `web-push`, `@office-kit/xlsx`).

![Projects Studio home dashboard](docs/preview.png)

> **Fork notice** — this project started as a fork of gr8r-studio, the browser-only
> demo (now run directly from this repository:
> [jmaillot.github.io/Projects-Studio](https://jmaillot.github.io/Projects-Studio/)).
> See [What this fork adds](#what-this-fork-adds) below.

## What you can do with it

**In the browser (demo mode)** — the original experience: open the app, explore a seeded demo
workspace, everything stays in your browser (`localStorage`). No server, no accounts. That is
what the [browser-only demo](https://jmaillot.github.io/Projects-Studio/) ships, and it still works here
(`npm run dev`).

**Self-hosted** — run one Node container and the same interface becomes a real multi-user tool:

- **Accounts and roles.** Sign in with email and password (or SSO via
  Microsoft Entra or any standard OIDC provider — OIDC with `pkce`, `secret` or
  `cert` modes). Owners, admins, members and guests each see and change
  only what their role allows. Admins manage accounts, workspaces and password resets from a
  CLI or the settings pages.
- **Several workspaces in one instance.** Each workspace has its own URL (`/w/<slug>`), its
  own projects, members and settings. Switch from the sidebar or the command palette; the
  server enforces membership on every call — a non-member gets `404`, never a leak.
- **Private projects.** A project can be shared with everyone or restricted to an invited
  list. Hidden projects are filtered out of every response — tasks, comments, files, activity,
  notifications and saved views included.
- **Projects with seven views.** Overview, board (drag & drop), list, table, calendar,
  timeline and files — plus named saved views per project, shared with an access granularity
  of your choice, and per-view column show/hide.
- **Subtask trees.** Tasks take multi-level subtasks with completion cascades and leaf-based
  progress rollups — visible in the drawer, list/table subrows, board, timeline and exports.
- **Task & project templates.** Manage reusable templates in Settings (with favourites),
  import them from a Markdown file, or save any live task/project as one; hideable built-in
  starters.
- **Real file uploads.** Attach files to tasks; they are stored as real binaries on the server
  (25 MB per file by default, configurable) with image and PDF previews in the browser.
- **Full-text search.** Fuzzy-friendly task search across both backends, merged into the
  Ctrl-K command palette.
- **Favorites, inbox & notifications.** A favorites page for pinned projects, an inbox of
  what changed around you, per-type notification settings, real browser push and
  notification / reminder / digest emails delivered through a claim-then-deliver outbox with
  retry/backoff.
- **Members & teams.** Invite teammates by email (optional SMTP — without it the server still
  generates invite links to copy), organize them into teams with team-scoped project
  grouping.
- **Exports.** A project exports to Excel (six sheets with charts and Gantt), MS Project
  (ordered MSPDI XML, round-trip verified) and CSV; subtask trees are included.
- **Automation webhooks — Microsoft Teams only for now.** Per-project outbound webhooks
  deliver 8 event types to Microsoft Teams (Workflows incoming webhooks; adaptive card,
  MessageCard or raw-JSON payload formats) with exactly-once delivery, SSRF-guarded
  HMAC-signed requests and retry/backoff. There is no generic third-party target yet — raw
  JSON is for advanced Teams setups, not a supported Slack/n8n integration.
- **Bilingual interface.** English and French, chosen per account. A browser sweep and a
  build-time scan guarantee no untranslated string ships.
- **AI agents via MCP.** A built-in Model Context Protocol server exposes 61 tools (tasks,
  projects, comments, prompts…) over streamable HTTP, authenticated with per-agent API keys.
  Ready-made integration bundles for OpenCode, [CC] and the DeepSeek harness live in
  [`integrations/`](integrations/) — see [`docs/MCP.md`](docs/MCP.md) for the full manual.
- **Admin oversight.** A power-admin dashboard over the raw stored document, a per-member
  access self-view, and a transparency view of exactly what any member can access — plus an
  operator console for instance operators, `WORKSPACE_CREATION` / `SUPER_ACCESS` gates and
  email-domain admission doors.
- **Operations.** Backups (manual, scheduled tasks, off-site S3 / FTP / FTPS destinations),
  restore, updates and rollback, PWA install, VAPID push-key custody and key-rotation
  runbooks — all documented step by step.
- **Built-in documentation wiki.** A bilingual (English/French) wiki served by the app itself
  at `/wiki/` — 31 pages per language covering every feature and the whole deployment runbook.
  It is readable without an account (the sign-in screen links to it), illustrated with
  annotated screenshots, and every page is a Markdown file you can edit without touching code.

## Quickstart

One VPS with Docker, two commands, a handful of env vars — the full runbook is
[`docs/DEPLOY.md`](docs/DEPLOY.md).

```sh
git clone <your-repo-url> /opt/projects && cd /opt/projects
cp .env.example .env && chmod 600 .env
```

Set at least these in `.env`:

```dotenv
PRJSTUDIO_HOST=projects.example.com   # your DNS record → server IP
ADMIN_EMAIL=you@example.com
ADMIN_PASSWORD=<long unique password>
WORKSPACE_NAME=Projects Studio
WORKSPACE_SLUG=projects-studio
ALLOW_SIGNUP=false                    # accounts are created by the admin CLI
SEED_DATA=true                        # false = empty workspace, no demo data
```

Start it (ports 80/443 open for Traefik + Let's Encrypt; the container publishes **no** host
port — Traefik reaches it on the internal `:8080`):

```sh
docker compose up -d --build
curl -fsS https://projects.example.com/api/health   # {"ok":true,...}
```

Then add teammates from the server CLI:

```sh
docker compose exec projects node server.js --add-user alice@example.com "Alice"
```

Requirements: Docker Engine 24+ with Compose v2, a DNS record for the hostname, and Traefik
(entrypoints `web`/`websecure`, cert resolver `letsencrypt`, external network `traefik`) —
a minimal Traefik setup is included as an appendix in DEPLOY.md.

## Install

- **Self-hosted (recommended):** follow [`docs/DEPLOY.md`](docs/DEPLOY.md) §0–§8 — DNS,
  Docker, firewall, deploy key, `.env`, first start, first-run checks, accounts and
  workspaces. The rest of the guide covers backups, updates, SSO, key rotation, Postgres,
  MCP deployment, webhooks, PWA and backup destinations.
- **Local development:** Node ≥ 24 (see `.nvmrc`), then `npm ci`, `npm run dev`, and open
  the Vite URL. Tests: `npm test` (Node built-in runner). Details in
  [`docs/DEVELOPMENT.md`](docs/DEVELOPMENT.md).
- **Demo mode:** `vercel.json` builds with Vite and serves `dist/` as a static,
  browser-local demo — no backend, data stays in `localStorage`.

## Data & backends

By default the app runs on embedded SQLite (`node:sqlite`) on a Docker volume. Setting
`DB_URL` in `.env` switches it to Postgres (fail-closed boot, automatic schema and
migrations). See [`docs/POSTGRES.md`](docs/POSTGRES.md) and
[`docs/DEPLOY.md §14`](docs/DEPLOY.md).

## What this fork adds

Compared with the original gr8r-studio — a static,
browser-only demo with seeded data and no backend — this fork turns it into a
self-hostable product:

| Area | Original | This fork |
|---|---|---|
| Backend | None — data lives in `localStorage` | Node 24 server (`server.js`), hand-rolled JSON API, accounts and sessions |
| Persistence | Browser only | Server-side SQLite (default) or PostgreSQL, on a Docker volume |
| Users | Single local user | Accounts, scrypt passwords, sessions, Microsoft Entra or any standard OIDC provider, invitations (SMTP optional) |
| Tenancy | One local workspace | Multiple workspaces per instance, role-based access (owner/admin/member/guest) |
| Privacy | Everything visible | Private projects filtered server-side from every response |
| Files | Records only, no binary | Real uploads on disk with previews and workspace-scoped links |
| Automation | — | Multi-level subtask trees, task/project templates (with Markdown import), per-project webhooks — Microsoft Teams only for now |
| Notifications | — | Per-type emails with an outbox retry, due-date reminders, digests and real browser push |
| Search & views | Basic | Full-text search in the Ctrl-K palette, saved views and column show/hide |
| AI | — | MCP server (61 tools), API keys per agent, integration bundles for OpenCode, [CC] and [DSH] |
| CLI | — | Account/workspace management, backups, key rotation (`node server.js …`) |
| Operations | Static hosting | Docker image, Traefik guide, backups and restore, updates and rollback runbook |
| Languages | English only | English + French catalogues with a translation guarantee enforced in CI |
| CI | Lint, format, build | Plus server tests, browser UAT (Playwright) and a Docker image build job |

## Project structure

```
index.html              HTML entry; loads src/main.js
public/favicon.svg      brand mark
vite.config.js          Vite config, including the Lucide icon-subset plugin
eslint.config.js        lint rules (ESLint flat config); formatting by Prettier (.prettierrc.json)
server.js               self-hosted server: JSON API, auth, storage (SQLite/Postgres), wiki
mcp.js                  MCP server: the 61-tool surface over streamable HTTP
oidc.js, mailer.js,     supporting server libraries: SSO, SMTP, roles, domains,
totp.js, webhook-*.js   TOTP, Teams webhook formats, retry and SSRF guards, …
.github/workflows/      CI: lint, format check, build, server tests, browser UAT
docs/                   deployment, development, MCP, Postgres and i18n guides
  wiki/                 the built-in wiki corpus: 31 pages per language (en/ fr/) + assets
integrations/           ready-made MCP bundles (OpenCode, [CC], [DSH])
scripts/                build-time and maintenance tooling (i18n scan, seed export, …)
src/
  main.js               entry: imports styles and modules, then boots the app
  styles/               tokens, base, components, views and pages stylesheets
  core/                 utilities, constants, icons, store (state + lookups), theme,
                        wiki engine (wiki-md.js, wiki-site.js)
  locales/              en.json / fr.json catalogues
  data/seed.js          demo workspace data
  ui/ shell/ components/  render helpers, layout, router, view engine
  pages/ views/ overlays/ one module per route, project views, task drawer & modals
  features/ actions/    teams & archive rendering, user actions, drag and drop
```

## Continuous integration

Every push to `main` and every pull request runs two required jobs
(`.github/workflows/ci.yml`), both reading the Node version from `.nvmrc` (24):

- **build** — `npm ci`, `npm run lint`, `npm run format:check`, `npm run build` and `npm test`.
- **e2e** — builds `dist/`, installs Chromium with system dependencies
  (`npx playwright install --with-deps chromium`) and runs `npm run e2e`. Playwright traces and
  screenshots are uploaded as an artifact only when the job fails.

A third job, `docker-build`, builds the image and asserts the French catalogue is served
with French content — so the shipped image is verified to carry the French catalogue.

## Documentation

- **Documentation wiki** — a bilingual guide served publicly by the app itself at `/wiki/`,
  readable without an account and linked from the sign-in screen; every page lives in
  [`docs/wiki/`](docs/wiki/) and is editable without a code change
- [`docs/DEPLOY.md`](docs/DEPLOY.md) — self-hosting runbook: Docker, Traefik, accounts,
  backups, updates, SSO, key rotation
- [`docs/DEVELOPMENT.md`](docs/DEVELOPMENT.md) — local development and testing
- [`docs/POSTGRES.md`](docs/POSTGRES.md) — the optional PostgreSQL backend
- [`docs/MCP.md`](docs/MCP.md) — MCP server: API keys and the 61-tool manual
- [`integrations/`](integrations/) — connect an agent (OpenCode, [CC], [DSH])
- [`docs/i18n-fr-glossary.md`](docs/i18n-fr-glossary.md) — French terminology choices
- [`docs/project-templates.md`](docs/project-templates.md) — templates: the two systems, the
  Markdown import format (with downloadable examples) and the built-in starters toggle
- [`CHANGELOG.md`](CHANGELOG.md) — release history
