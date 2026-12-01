---
title: Development & Contributing
section: developer-guide
order: 100
lang: en
slug: development
---

# Development & Contributing

This page is a restructured guide for working on the Projects Studio codebase.
For self-hosting — one Node container behind Traefik — read the deployment guide
([Self-Hosting Quick Start](deploy-quickstart.md)); for the optional Postgres backend, read
the [Postgres Backend](postgres-backend.md) guide.

## Requirements

- Node.js 24 or newer (`.nvmrc` pins 24, and the Docker image uses `node:24-alpine`).
- No developer database: the test suites spawn real servers on ephemeral loopback
  ports with temporary data directories.

## Quick start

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

`API_ORIGIN` overrides the proxy target. If the API is not running, `/api/config`
fails and the client falls back to local demo mode.

## Tests

The suite uses the Node built-in test runner — no test framework dependency:

```sh
node --test --test-concurrency=2 test/*.test.mjs   # what `npm test` runs
npm test              # the whole suite: auth/tenancy, membership, privacy,
                      # backups, OIDC docs pins, migration and more
npm run test:privacy  # phase 3 privacy matrix only
```

The suites spawn `server.js` on an ephemeral loopback port with a temporary
`DATA_DIR`; they need Node 24 (for `node:sqlite`), no developer database and no
built `dist/`.

The browser suite needs a production build and Chromium first:

```sh
npm run build
npx playwright install chromium   # add --with-deps on a fresh Linux host
npm run e2e
```

## Continuous integration

CI (`.github/workflows/ci.yml`) runs three jobs:

- **build** — lint, format check, build, then the full `npm test` suite.
- **e2e** — builds, installs Chromium, runs `npm run e2e`; uploads Playwright
  traces when it fails.
- **docker-build** — builds the image, boots a throwaway container from it, and
  asserts the French catalogue chunk is served with French content — so the
  shipped image is verified to carry the French catalogue.
