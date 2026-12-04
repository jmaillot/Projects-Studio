# Phase 146: Playwright Wiki Fence + OIDC Getter Cleanup — Pattern Map

**Mapped:** 2026-12-04

**Files classified:** 7 (6 explicit, 1 inferred implementation file)

**Analogs found:** 7/7 (4 exact, 3 partial)

## File Classification

| New/modified file | Role | Data flow | Closest tracked analog | Match quality |
|---|---|---|---|---|
| `e2e/wiki.spec.mjs` (new) | Test | Request-response and browser events: anonymous GET/navigation → SSR HTML → locale clicks and search response → visible DOM | `e2e/manifest.spec.mjs` for anonymous live HTTP; `e2e/demo-locale.spec.mjs` for accountless locale browser assertions | Partial; combine the two |
| `e2e/wiki.playwright.config.mjs` (new) | Config | Batch orchestration: select one spec, configure Chromium, start and stop a loopback server | `e2e/demo.playwright.config.mjs` for dedicated collection; `e2e/playwright.config.mjs` for real-server wiring | Partial; neither alone matches |
| `e2e/run-wiki.mjs` (new, suggested name) | Utility | File I/O and process events: stage current source and fixture → invoke Playwright → propagate result and remove staging root | `scripts/wiki-screenshots.mjs` for temp lifecycle; `e2e/server.mjs` for process handling and root contract | Partial; no source-staging runner precedent |
| `e2e/playwright.config.mjs` (modify) | Config | Batch collection filter: exclude the dedicated specs from the main suite | Existing `testIgnore` in the same file | Exact |
| `package.json` (modify) | Config | Batch entry point: npm alias → wiki runner → ten repeats at zero retries | Existing `e2e` and `wiki:screenshots` scripts in the same file | Exact |
| `.github/workflows/ci.yml` (modify) | Config | Event-driven batch execution: checkout → install/build → Chromium gate → failure artifact | Sibling `e2e` job in the same file | Exact |
| `src/core/api.js` (modify) | Service / store | Request-response → in-memory transform: `/api/config` → retained flag ingestion and getters; remove only the dead mode path | Adjacent OIDC state/getters/ingest in the same file | Exact (in place) |

The source-staging utility is inferred from RESEARCH.md; its filename is not a locked decision. The EN-only Markdown fixture is generated in the disposable source root, not added to the tracked wiki corpus. The wiki harness and the client-only cleanup are file-disjoint.

## Pattern Assignments

### `e2e/wiki.spec.mjs` (test, request-response + event-driven)

**Anonymous live HTTP:** `e2e/manifest.spec.mjs:13,26–30` imports Playwright directly, uses the supplied `request` fixture, and pins the response without account setup:

```js
import { test, expect } from '@playwright/test';
```

```js
test('GET /manifest.webmanifest returns 200 with content-type application/manifest+json', async ({ request }) => {
  const res = await request.get('/manifest.webmanifest');
  expect(res.status()).toBe(200);
  expect(res.headers()['content-type']).toBe('application/manifest+json');
});
```

**Fresh browser + visible locale proof:** `e2e/demo-locale.spec.mjs:63–75` illustrates a fresh anonymous context, a visible localized marker, and explicit disposal when manually opening a context:

```js
const context = await browser.newContext({ locale: 'fr-FR' });
try {
  const page = await context.newPage();
  await page.goto('/');
  await demoBootedIn(page, 'fr');
  await expect(page.getByRole('button', { name: fmt('nav.projects') }).first()).toBeVisible();
} finally {
  await context.close();
}
```

Use the supplied `page` fixture rather than manual contexts unless they are needed. Do **not** copy the demo's `test.skip` probe, catalogue imports or preview server; a missing wiki fixture or wrong server must fail, never skip. The wiki's expected URLs and text should be literal user-observable evidence, not calculated by importing the router/switcher.

**Wiki-specific contract anchors:**

- `test/wiki-validation-135.test.mjs:482–490` uses `/wiki/en/tasks` and `/wiki/fr/tasks` as the paired row and pins `lang="fr"`; extend this with real clicks in both directions, exact href/URL, and visible level-one `Tasks` / `Tâches` headings. For anonymous reachability assert `200` and known wiki content, not just whatever a redirect finally returns. If testing bare `/wiki`, research observed `Accept-Language: fr` → `302` with `Location: /wiki/fr/` without following redirects.
- `src/core/wiki-site.js:212–218` is the accessibility contract for an **existing** page lacking a twin:

```js
const switcher = langSwitchTarget
  ? '<a class="wiki-lang-switch" href="' + escapeHtml(langSwitchTarget) + '" hreflang="' + other + '">' + escapeHtml(labels.otherLang) + '</a>'
  : '<span class="wiki-lang-switch wiki-lang-switch--disabled" aria-disabled="true" title="' +
    escapeHtml(labels.otherLang) +
    '">' +
    escapeHtml(labels.otherLang) +
    '</span>';
```

  Prove the staged EN page is `200` with the fixture heading, then assert the visible header control named `Français` has `aria-disabled="true"` and no `href`, without depending on the styling class. Assert a direct `404` for the missing FR twin separately. Do not use the 404 renderer's disabled control as a proxy for the EN `200` branch.
- **WR-01** is an independent regression row: `/wiki/en/constructor` returns `404` and `<h1>Page not found</h1>`. This is a status/content check against Phase 145's fixed route; do not assert breadcrumb behavior or change the router.
- `src/wiki/search.js:127–152,156–173,184–190`: the real input listener lazily fetches the localized index, then appends result anchors containing title and snippet. In a fresh EN page after `domcontentloaded`, fill the `Search the wiki` searchbox with `tasks`. If checking index status, arm a wait for the exact `/wiki/en/search-index.json` response before filling, then assert status. Scope the visible `/wiki/en/tasks` link and `Tasks` text to `#wiki-search-results`; a sidebar link or exact whole-link accessible name is not the right assertion. Positive search only; no no-match/empty-state pin.

### `e2e/wiki.playwright.config.mjs` (config, batch)

**Dedicated suite:** `e2e/demo.playwright.config.mjs:1–6,12–29`:

```js
import { defineConfig, devices } from '@playwright/test';
import path from 'node:path';
```

```js
testDir: import.meta.dirname,
testMatch: '**/demo-locale.spec.mjs',
```

Copy the shape, set wiki-only `testMatch`, use Chromium, list reporting and trace retention on failure. Keep diagnostic paths separate from the main suite; `test-results/` and `playwright-report/` are already ignored (`.gitignore:12–13`), so wiki-specific subdirectories can keep this a config/CI-only decision. Pin `retries: 0`, `workers: 1`, and an explicit locale where useful; do not inherit demo/main CI retries.

**Real server lifecycle:** `e2e/playwright.config.mjs:31–35,50–54`:

```js
projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
webServer: {
  command: 'node e2e/server.mjs',
  cwd: ROOT,
  url: `${BASE_URL}/api/health`,
```

```js
  timeout: 120_000,
  /* Without this Playwright SIGKILLs the group, skipping the wrapper's temp-dir cleanup. */
  gracefulShutdown: { signal: 'SIGTERM', timeout: 5000 },
```

Point `cwd` at the staged root; in that root the command loads the unchanged copied wrapper. Keep `baseURL`, health URL, and the listener on one dedicated loopback port: pass the wiki port as `webServer.env.E2E_PORT` (string, per wrapper contract). Explicitly set `reuseExistingServer: false`; don't copy demo preview or main signup environment wiring. The staged root must exist **before** Playwright starts; research found `globalSetup` runs too late to satisfy the `webServer.cwd` precondition.

### `e2e/run-wiki.mjs` (utility, file I/O + process events; name provisional)

**Lifecycle analog:** `scripts/wiki-screenshots.mjs:493–501,524–536,551–561,650` stages temp data and uses one awaitable cleanup across normal and signal exit paths:

```js
async function cleanup() {
  if (!cleanupPromise) cleanupPromise = runCleanup();
  return cleanupPromise;
}
```

```js
const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'wiki-shots-'));
```

**Wrapper process/root contract:** `e2e/server.mjs:9–18,100,104–119`:

```js
import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const PORT = Number(process.env.E2E_PORT || 4317);
const HOST = '127.0.0.1';
const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'projects-e2e-'));
```

```js
const child = spawn(process.execPath, ['server.js'], { cwd: ROOT, env, stdio: 'inherit' });
```

The existing wrapper cleans its own temp DB on child exit/startup error and handles signals (`e2e/server.mjs:104–138`). Borrow the lifecycle shape, not the wrapper's production-server spawn: the new utility owns the **source** temp root, launches Playwright with inherited diagnostics, and leaves readiness and webServer shutdown to Playwright. Await child shutdown before deleting the source tree, preserve nonzero exit status, and verify successful, failed-startup, assertion-failure and interrupted cleanup paths.

**Fixture input seam:** The wrapper derives `ROOT` from its own location, not from a caller's `cwd`. `server.js:14419–14421,14439–14449` derives the corpus from its own source tree and indexes by front-matter slug:

```js
const WIKI_DOCS_DIR = path.join(HERE, 'docs', 'wiki');
const WIKI_ASSETS_DIR = path.join(WIKI_DOCS_DIR, 'assets');
const WIKI_CHROME_DIR = path.join(HERE, 'src', 'wiki');
```

`test/wiki-structure.test.mjs:69–80` requires 1:1 pairing of all checked-in slugs. Copy the current wrapper/server/source inputs and writable docs to a unique disposable tree; link built `dist` and installed dependencies without mutating them. Do not copy `.env` or local data, link the writable corpus back to the checkout, or stage from `git archive HEAD`. A temp `DATA_DIR` alone doesn't isolate Markdown. Use `docs/wiki/en/tasks.md:1–9` as the exact front-matter template and stage a unique EN-only slug under `docs/wiki/en/` in the temp root:

```markdown
---
title: Tasks
section: user-guide
order: 4
lang: en
slug: tasks
---

# Tasks
```

### `e2e/playwright.config.mjs` (config, batch collection)

**In-place pattern:** `e2e/playwright.config.mjs:8–14`:

```js
export default defineConfig({
  testDir: import.meta.dirname,
  /* demo-locale.spec.mjs runs only under e2e/demo.playwright.config.mjs: it proves
     the server-less demo (`vite preview`, no /api), which the main suite's
     API-backed server would contradict (D-11, UAT-10 criterion 3). */
  testIgnore: '**/demo-locale.spec.mjs',
```

Retain `**/demo-locale.spec.mjs` and add `**/wiki.spec.mjs` in the same exclusion field. Do not alter main retries, fixtures, server configuration, or demo config. Verify collection both ways: main lists neither dedicated spec; wiki lists only wiki.

### `package.json` (config, batch entry point)

**In-place patterns:** `package.json:18,22` shows the thin Node utility alias and explicit Playwright config selection:

```json
"wiki:screenshots": "node scripts/wiki-screenshots.mjs",
"e2e": "playwright test --config e2e/playwright.config.mjs",
```

Add the wiki alias invoking the staging utility, which targets the dedicated config at ten consecutive repeats and zero retries. Recommended mechanics from research: one invocation with `--repeat-each=10 --retries=0 --workers=1`; this repeats each case ten times against one staged server, not ten server boots. The same default alias must run in phase verification and CI. Main `e2e`, the unit-test script, dependencies, and lockfile remain untouched.

### `.github/workflows/ci.yml` (config, event-driven batch)

**Sibling job:** `.github/workflows/ci.yml:28–46`:

```yaml
  e2e:
    runs-on: ubuntu-latest
    timeout-minutes: 20
    steps:
      - uses: actions/checkout@v7
      - uses: actions/setup-node@v7
        with:
          node-version-file: .nvmrc
          cache: npm
      - run: npm ci
      - run: npm run build
      - run: npx playwright install --with-deps chromium
      - run: npm run e2e
      - uses: actions/upload-artifact@v7
        if: failure()
        with:
          name: playwright-traces
          path: test-results/
          retention-days: 7
```

Mirror setup and failure-only upload in a sibling `wiki-fence` job, changing the npm invocation and artifact name/path to the wiki values. No `needs: e2e` or `continue-on-error`; a wiki failure must fail its own check independently. Preserve current push/PR triggers and the existing main job.

### `src/core/api.js` (service / store, request-response + transform)

**In-place pattern:** `/api/config` ingestion maps fields into module-local `state` (`src/core/api.js:225–246`); authorization UI reads the surviving getter surfaces, not the mode. Delete only the obsolete state group (`31–34`), getter group (`164–167`), and executable ingest (`239–243`). The lines below identify the three removed pieces, not a pattern to replicate:

```js
oidcMode: null,
```

```js
get oidcMode() {
  return state.oidcMode;
},
```

```js
state.oidcMode = ['pkce', 'secret', 'cert'].includes(r.data?.oidcMode) ? r.data.oidcMode : null;
```

**Retain adjacent mapping** (`src/core/api.js:237–238,244–246`):

```js
state.oidcEnabled = !!r.data?.oidcEnabled;
state.oidcSsoOnly = !!r.data?.oidcSsoOnly; // the server already composes ssoOnly ⊆ enabled
```

Replace the old ingest comment/assignment with one short annotation that the client mode state/getter/ingest was removed, the `137-SSO-AUDIT` grep counts are historical, and the boot-frozen `/api/config` field remains. The historical audit (`.planning/milestones/v3.17-phases/137-integration-quality/137-SSO-AUDIT.md:40–53`) counted four code lines and one comment; don't rewrite it or require zero textual matches. Leave `oidcEnabled`, `oidcSsoOnly`, `oidcIdp`, `src/pages/auth.js:77–92`, and the server payload unchanged.

## Shared Patterns

- **Anonymous, real HTTP:** use accountless `request`/`page` as in the test analogs; no signup helpers, stored auth, or mocked wiki routes/search index. Accountless refers to the clients, not to altering the wrapper's boot defaults.
- **Readiness rather than timing:** use the main config's health probe and graceful shutdown; after `domcontentloaded`, use locator/response assertions as appropriate. No sleeps, `networkidle`, retries, or fallback selectors; if needed isolate only third-party font requests, never local wiki requests. Rebuild first; `e2e/server.mjs:20–55` checks the built artifact and its manifest/stamp.
- **Separate evidence:** the wiki stability gate is outside the `3368 / 0 / 32` unit baseline. Do not revise corpus guards, production wiki code/boot path, deployment dependencies, DDL, or the owner-deferred empty-state and 404 breadcrumb behaviors.
- **Wire stability:** `server.js:7181` retains `oidcMode: OIDC.enabled ? OIDC.config.mode : null,` byte-for-byte. `test/oidc-sso.test.mjs:949–957` already asserts anonymous status `200`, presence and expected enum/null, and no credential material. Re-run unchanged OIDC wire/docs/gate pins; review executable vs. comment hits in the client census instead of deleting valid wire evidence.

## No Analog Found

No file is wholly unmapped. The source-root copy/link manifest and the staging handoff to Playwright have no exact tracked analog; use RESEARCH.md for that seam and the cited lifecycle patterns for implementation. No production corpus toggle or replacement server is needed.

## Metadata

**Analog search scope:** `e2e/`, `scripts/`, selected `test/` and wiki/client sources, CI/npm config, and the historical OIDC audit.

**Pattern extraction date:** 2026-12-04. Analogs checked with `git ls-files`; research's probe is not stability-gate evidence.
