# Developing Projects Studio

How to run the app locally and work on the code. For self-hosting — one Node
container behind Traefik — see [`DEPLOY.md`](DEPLOY.md); for the optional Postgres
backend, see [`POSTGRES.md`](POSTGRES.md).

## Quick start

Requires Node.js 24 or newer (`.nvmrc` pins 24, and the Docker image uses `node:24-alpine`).

Browser-local demo, no API (the original behaviour):

```sh
npm ci
npm run dev       # http://localhost:5173 with hot reload
npm run build     # production build in dist/
npm run preview   # serve the production build locally
npm run lint      # ESLint
npm run format    # Prettier
```

Full stack:

```sh
npm ci
npm run build
npm run seed:json
DATA_DIR=./data ADMIN_EMAIL=you@example.com ADMIN_PASSWORD='local password' \
  PORT=8080 npm start
npm run dev            # Vite proxies /api to localhost:8080
```

`API_ORIGIN` overrides the proxy target. If the API is not running, `/api/config` fails and
the client falls back to local demo mode.

## Tests

```sh
node --test --test-concurrency=2 test/*.test.mjs   # what `npm test` runs
npm test              # the whole suite: auth/tenancy, membership, privacy, backups,
                      # OIDC docs pins, migration and more (real servers)
npm run test:privacy  # phase 3 privacy matrix only
```

Both spawn `server.js` on an ephemeral loopback port with a temporary `DATA_DIR`; they need
Node 24 (for `node:sqlite`), no developer database and no built `dist/`.

The browser suite needs a production build and Chromium first:

```sh
npm run build
npx playwright install chromium   # add --with-deps on a fresh Linux host
npm run e2e
```

## Documentation wiki

The app serves its own documentation at `/wiki/` — bilingual (EN + FR), styled with the app's
design tokens, with a sidebar, breadcrumbs, prev/next, client-side search and a language
switcher. Pages are Markdown files read from disk on each request: no build step, no `dist/`
dependency, so you can edit a page and reload.

- **Pages:** `docs/wiki/en/*.md` and `docs/wiki/fr/*.md`, paired 1:1.
- **Front-matter:** `title`, `slug`, `order`, `section` (`user-guide` | `developer-guide`).
  `slug` must equal the filename stem; `order` sorts within the section.
- **Adding a page:** create the EN file and its FR twin with the same slug. The sidebar,
  prev/next and the language switcher pick it up with no code change;
  `test/wiki-structure.test.mjs` enforces the pair and the front-matter.
- **Screenshots:** `npm run wiki:screenshots` re-shoots the annotated captures listed in
  `scripts/wiki-screenshots.manifest.mjs` (needs Playwright + Chromium; never runs inside
  `npm test`).
- **Code:** renderer `src/core/wiki-md.js`, chrome/nav/search-index `src/core/wiki-site.js`,
  stylesheet `src/wiki/wiki.css`, route `handleWiki` in `server.js`.
- **Tests:** `node --test test/wiki-*.test.mjs` for the wiki family — `test/wiki-phase-gate.test.mjs`
  is the content/rendering gate, `test/wiki-route.test.mjs` pins the HTTP contract — and
  `npm test` for everything.

## Continuous integration

CI runs lint, format check and `npm test` in the build job, and `npm run e2e` in a separate job that uploads Playwright
traces when it fails (`.github/workflows/ci.yml`). A third job, `docker-build`, builds the
image, boots a throwaway container from it, and asserts the French catalogue chunk is served
with French content — so the shipped image is verified to carry the French catalogue.
