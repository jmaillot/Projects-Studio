# Phase 146: Playwright Wiki Fence + OIDC Getter Cleanup — Research

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions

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

### Deferred Ideas (OUT OF SCOPE)

None — discussion stayed within phase scope. Wiki search empty state and 404 breadcrumb fix were explicitly confirmed as owner-deferred to a later milestone (roadmap constraint), not deferred by this discussion.
</user_constraints>

- **Researched:** 2026-12-04
- **Domain:** Real-HTTP/Chromium regression testing and dead browser-client state removal
- **Confidence:** HIGH on repo contracts and demonstrated test inputs; MEDIUM on the final runner/cleanup integration until executed.

## Summary

The crucial test-design fact is that the checked-in language corpora are paired (`EN and FR slug sets are 1:1 paired`). A nonexistent page renders a disabled control via the standalone 404 renderer without running the paired-page switcher branch. It is not proof of a **200 on an existing page whose translation is missing**. Stage an EN-only Markdown fixture in a disposable **server source root**, then boot the unchanged `e2e/server.mjs` and `server.js` from there. A throwaway `DATA_DIR` by itself does not isolate the docs. [VERIFIED: test/wiki-structure.test.mjs:69–80; server.js:14419–14460,14484–14511,14624–14651; e2e/server.mjs:15–24,57–64,100–100]

D-01/D-02 settle the roadmap's research flag: use a dedicated config and the same real server bootstrap. The temporary one-sided corpus is the wiki-specific setup; it requires no production env knob. The OIDC task is independent and edits only `src/core/api.js`, preserving all server and UI behavior. [VERIFIED: 146-CONTEXT.md:16–29; .planning/ROADMAP.md:87–99]

**Primary recommendation:** Plan two disjoint implementation units and a final gate: (1) wiki fixture/HTTP and browser spec + dedicated CI invocation; (2) client-only OIDC removal and source annotation. Rebuild before combined verification. Run the same retries-zero ten-repeat npm command locally and in CI; do not present the research probe as stability proof.

## Architectural Responsibility Map

| Capability | Primary tier | Secondary tier | Planning implication |
|---|---|---|---|
| Anonymous wiki access and redirects | Frontend server / SSR | Browser | Real HTTP status, URL and content, without login or storage state. [VERIFIED: server.js:14514–14543] |
| Paired/disabled language switcher | Frontend server / SSR | Browser | Server computes URL/null; browser asserts links/disabled state and clicks both directions. [VERIFIED: server.js:14624–14651; src/core/wiki-site.js:198–218] |
| Wiki search | Browser | Frontend server / SSR | Real module lazily requests the server index and builds result links. [VERIFIED: src/wiki/search.js:119–173,184–190; server.js:14546–14565] |
| OIDC cleanup | Browser client state | API / backend (unchanged) | Remove the dead client property only; do not change boot-derived wire field. [VERIFIED: src/core/api.js:27–38,156–169,225–246; server.js:7173–7188] |

<phase_requirements>
## Phase Requirements

| ID | Description | Research support |
|---|---|---|
| WIKI-02 | A Playwright E2E spec fences the wiki at the HTTP level: public reachability, EN/FR switcher behavior (incl. missing-slug case), and search rendering — closing the WIKI-09 audit gap, following the existing `e2e/` harness pattern with no flakes (no sleeps/networkidle) | Endpoint/DOM recipes, temporary unpaired fixture proof, repeatable CI gate below. |
| OIDC-01 | The inert `api.oidcMode` client getter (getter/state/ingest in `src/core/api.js`) is removed with no UI or behavioral change; the server `/api/config` field stays untouched (test/doc-pinned) | Exact removals and unchanged contract tests below. |

Source: [VERIFIED: .planning/REQUIREMENTS.md:9–16].
</phase_requirements>

## Project Constraints (from AGENTS.md)

If any fix/update is pushed to `main`, create and push **one new** annotated `v*` release tag in that session. Calculate the next unused version with `git tag --list 'v*' --sort=-v:refname | head -1`; patch for fixes/docs/CI/small changes, minor for new functionality/phases/breaking updates. Never reuse, delete, or move an existing tag; tag the pushed commit (`git tag -a vX.Y.Z -m "<one-line summary of what shipped>" <commit-sha>`, `git push origin vX.Y.Z`). Keep `package.json` `version` synchronized before tagging. Verify `docker-publish` succeeds via `gh run list --repo jmaillot/Projects-Studio --limit 1`; report failures, do not delete/retag unless asked. No push is needed for the research itself. [VERIFIED: AGENTS.md:3–39]

Also honor zero new runtime dependencies, zero DDL, zero net pin movement, baseline `3368 tests / 0 fail / 32 skipped`, and keep Phase 147 / owner-deferred debt out of this phase. [VERIFIED: .planning/ROADMAP.md:65–83,101–105; .planning/REQUIREMENTS.md:5–5,26–40]

## Standard Stack

| Existing tool | Version | Use |
|---|---|---|
| Playwright Test (`@playwright/test`) | `"@playwright/test": "^1.65.1"`; installed CLI and npm lookup both returned `1.65.1` | Existing request/page fixtures, Chromium, webServer lifecycle, repeat runner and traces. [VERIFIED: package.json:29–36; local `playwright --version`; `npm view @playwright/test@1.65.1 version`] |
| Node / npm | Project `"node": ">=24"`; local `v24.21.0` / `11.19.0` | Run the existing server and `node --test`; use Node built-ins for fixture staging if needed. [VERIFIED: package.json:19–28; local `node --version` / `npm --version`] |
| Existing workflow | `ubuntu-latest`, `actions/setup-node@v7`, `npx playwright install --with-deps chromium` | Mirror the e2e job's setup, not a new test matrix or framework. [VERIFIED: .github/workflows/ci.yml:28–46] |

No new package/legitimacy gate or lockfile update needed for a scripts-only change. Reuse the lockfile (`npm ci`) and installed Chromium; CI installs the Chromium browser/system dependencies as it already does. [VERIFIED: 146-CONTEXT.md:80–88; .github/workflows/ci.yml:28–46]

## Architecture Patterns

```text
anonymous request / Chromium → loopback Playwright webServer → real server bootstrap
  → wiki router → localized Markdown and twin lookup → 200 content/anchor or disabled label
                                           ↘ not-found route → 404 content
  → served search module → localized HTTP index → visible result link in browser

application init → unchanged GET /api/config → existing consumed browser flags (mode no longer stored)
```

### 1. Stage an unpaired corpus without changing the product

`const WIKI_DOCS_DIR = path.join(HERE, 'docs', 'wiki');` and `const dir = path.join(WIKI_DOCS_DIR, lang);` are the actual input seams. The wrapper finds its root with `path.resolve(import.meta.dirname, '..')` and invokes `['server.js']` there. A corpus flag is unnecessary; changing only `cwd` while using the original wrapper path does not change its `ROOT`. The server uses the filename to read a `.md` document, then indexes it by `doc.meta.slug`. Fixture front matter must have `['title', 'section', 'order', 'lang', 'slug']` and numeric order. [VERIFIED: server.js:14419–14463; e2e/server.mjs:15–24,100–100; src/core/wiki-md.js:46–68]

**Recommended fixture lifecycle:** A wiki-only bootstrap stages a unique temp root from the *current working tree*, runs Playwright with that root available to its wiki config, and tears it down on success/failure/interrupt after the webServer stops. The wiki config's `webServer.command` remains `node e2e/server.mjs`, with `cwd` set to the staged root. Copy the unchanged wrapper, `server.js` and its source inputs (including a real writable docs copy); link the existing built artifact and dependencies read-only by convention. Stage one minimal EN-only document (suggested basename and slug `phase-146-unpaired`, with title/heading `Unpaired fixture`) before starting the server. Do not write/delete a doc in the live checkout, point the test at a developer server, mutate FS APIs, add prod test switches, or use `git archive HEAD` for implementation: it would miss edits under test. A dedicated runner can own staging before Playwright starts and let Playwright own readiness/shutdown. Installed runner source shows webServer plugin setup precedes `globalSetup`; don't rely on Playwright `globalSetup` to initialize a `webServer.cwd` precondition. [VERIFIED: installed Playwright runner `createGlobalSetupTasks`; e2e/server.mjs:15–24,100–138]

**Probe (research, not phase gate):** copied the tracked source into a temp root, linked installed dependencies and `dist`, staged the EN-only page, and booted the exact wrapper with a private loopback port. Observed `anonymous /wiki: 302 /wiki/fr/`, `constructor: 404 true`, `fixture twin: 404`, `fixture original: 200 disabled/no href`, `EN ↔ FR and browser search: 200`. Browser/context, server and temp root were cleaned up. This proves the fixture seam and browser inputs; the runner lifecycle and ten-run evidence are still phase work. [VERIFIED: local disposable-source-root HTTP/Chromium probe, 2026-12-04]

### 2. Pin independent, user-observable evidence

| Case | Literal anchor and recommended assertion |
|---|---|
| Anonymous reachability | No account setup, auth helper, cookies, storage state or auth headers. Optional bare `/wiki` probe: `Accept-Language: fr`, `maxRedirects: 0`, expect `302` and `Location: /wiki/fr/`; also assert named documentation content on an explicit page with `200`. Do not accept a followed `/login` or fallback SPA `200`. [VERIFIED: server.js:14514–14543; docs/wiki/en/tasks.md:1–12; local probe] |
| Live EN → FR → EN | Start on `/wiki/en/tasks`, check `Tasks`; locate link `Français`, assert `href=/wiki/fr/tasks`, click; check exact destination, `html[lang=fr]` and visible level-one `Tâches`. Read/click `English` back to `/wiki/en/tasks`, check exact URL and visible `Tasks`. Keep expectations literal, not computed by importing `switcherTarget`. [VERIFIED: test/wiki-validation-135.test.mjs:482–490; docs/wiki/en/tasks.md:1–12; docs/wiki/fr/tasks.md:1–12; src/core/wiki-site.js:34–62,212–218,280–283; local probe] |
| True missing translation | Visit staged EN URL; assert `200` and fixture heading, then same-label control in header visible with `aria-disabled="true"`, `getAttribute('href') === null`, and optionally zero header links named `Français`. Probe the exact absent FR twin without following redirects and expect `404`. Never substitute the 404 page's own disabled control for the EN `200` control. [VERIFIED: server.js:14484–14511,14624–14651; src/core/wiki-site.js:212–218,302–317; local probe] |
| WR-01 | Anonymous request of `/wiki/en/constructor`, no redirect follow; assert `404` and `<h1>Page not found</h1>` in served HTML. Do not inspect breadcrumb markup. Phase 145 already fixed page lookup; this is an HTTP regression pin, not a new server change. [VERIFIED: 145-REVIEW.md:43–66; server.js:14487–14510,14632–14637; local probe] |
| Positive search | In a **fresh** EN page after `domcontentloaded`, use `getByRole('searchbox', { name: 'Search the wiki' })` and fill `tasks`. Arm a wait for the exact `/wiki/en/search-index.json` response before filling if asserting status; test the response status separately rather than filtering the wait only for success. Await a visible `Tasks` result whose href is `/wiki/en/tasks`, scoped to `#wiki-search-results` (otherwise sidebar links can make the test pass before search works). The link's accessible name includes its snippet, so use expected href and a title/text assertion rather than exact accessible name `Tasks` on the whole link. [VERIFIED: src/core/wiki-site.js:34–42,291–298,319–326; src/wiki/search.js:119–166,184–190; docs/wiki/en/tasks.md:1–9; local probe] |

The existing test `wiki-validation-135` already checks same-slug HTML from the server; new coverage adds browser interaction and a real browser search request, not a rewrite of the corpus gates. [VERIFIED: test/wiki-validation-135.test.mjs:460–490; test/wiki-phase-gate.test.mjs:147–167,219–221]

### 3. Collection, repeat and CI wiring

- Add wiki-only `testMatch`; turn the shared `testIgnore` into an array retaining the existing `**/demo-locale.spec.mjs` exclusion and adding the new wiki exclusion. Leave `npm run e2e`, the demo config and the shared wrapper unchanged. Use a dedicated `WIKI_E2E_PORT` default of 4320 (unused by the existing harness) and **map it to `webServer.env.E2E_PORT`** as a string, so `baseURL`, health URL and the actual listener agree; leave `reuseExistingServer: false`. Keep existing readiness `'/api/health'` and `gracefulShutdown` pattern; separate output/report folders for wiki artifacts so concurrent local runs don't clobber the main artifacts. [VERIFIED: e2e/playwright.config.mjs:4–18,31–54; e2e/demo.playwright.config.mjs:4–22,29–38; e2e/await-access.spec.mjs:71; e2e/server.mjs:15–18,57–63; CITED: https://github.com/microsoft/playwright/blob/main/packages/playwright/src/plugins/webServerPlugin.ts]
- Use explicit `retries: 0`, `workers: 1`, and one runner invocation over `playwright test --config e2e/wiki.playwright.config.mjs --repeat-each=10 --retries=0 --workers=1` behind `npm run e2e:wiki`. One invocation makes failures visible in a single report and repeats each test ten times, not ten fresh server boots; the tests must use fresh contexts and an immutable corpus across repeats. This satisfies D-03's allowance for `repeat-each`. Use normal locator waits and the server health gate, not sleeps or `networkidle`. [VERIFIED: 146-CONTEXT.md:22–25,39–43; installed `playwright test --help`; CITED: https://github.com/microsoft/playwright/blob/main/docs/src/test-api/class-testinfo.md]
- Wiki shell loads external Google Fonts styles. For a non-visual functional test, abort only those third-party font hosts before navigation to make it independent of outbound availability; leave `/wiki/*` and other local requests real. Use `domcontentloaded` before search because the search module registers the input listener during execution, not when HTML merely starts arriving. [VERIFIED: src/core/wiki-site.js:291–298; src/wiki/search.js:173–190; local probe; CITED: https://github.com/microsoft/playwright/blob/main/docs/src/release-notes-js.md]
- Add a sibling `wiki-fence` job without `needs: e2e`, without `continue-on-error`, and without weakening or editing the main e2e job. Mirror checkout/setup/npm ci/build/Chromium install, run `npm run e2e:wiki`, and upload the dedicated test-results path on failure. Existing workflow event scope includes `push` to `main` / `v*` tags and `pull_request`; keep it, rather than broadening triggers for all jobs. A wiki failure should fail its own check, not skip or rerun the main suite. [VERIFIED: .github/workflows/ci.yml:3–15,28–46; 146-CONTEXT.md:22–25]

### 4. OIDC-01: remove obsolete code and annotate at the old ingest site

Remove `oidcMode: null,` and the stale preceding rationale at lines 31–34; remove `get oidcMode() { return state.oidcMode; }` and its preceding comment at 164–167; replace the block at 239–243 ending in `state.oidcMode = ['pkce', 'secret', 'cert'].includes(r.data?.oidcMode) ? r.data.oidcMode : null;` with a short comment. Suggested wording: “Phase 146: Removed the unused client mode state/getter/ingest; the 137-SSO-AUDIT grep counts are historical. The boot-frozen `/api/config` `oidcMode` field is unchanged.” Leave the historical artifact untouched. Its source census counted four code lines and one comment; a replacement annotation and the still-accurate `auth.js` comment are not dangling consumers. Use a broad `git grep -n -w oidcMode -- src e2e test` and inspect hits rather than expecting raw grep to be empty. Do not alter `oidcEnabled`, `oidcSsoOnly`, `oidcIdp` or the UI. [VERIFIED: src/core/api.js:27–38,156–169,225–246; src/pages/auth.js:77–92; .planning/milestones/v3.17-phases/137-integration-quality/137-SSO-AUDIT.md:40–53; local git grep]

Preserve server literal `oidcMode: OIDC.enabled ? OIDC.config.mode : null,` and its neighboring auth fields. The existing dynamic pin tests disabled `null`, configured `'pkce'`, membership in `['pkce', 'secret', 'cert']` or null, and absence of credential material. Preserve static docs/gates tests too; require empty diff for all of `server.js` relative to the Phase 146 starting commit (stricter and simpler than inspecting only the response hunk). [VERIFIED: server.js:7173–7188; test/oidc-sso.test.mjs:934–963; test/oidc-docs.test.mjs:300–335; .planning/ROADMAP.md:89–96]

## Don't Hand-Roll

| Don't | Use instead |
|---|---|
| Add a second server implementation, a production corpus-path knob, or fixture content to shipped docs | Existing wrapper in disposable source root; only that corpus is unpaired. |
| Use `/wiki/en/constructor` or any generic 404 as the *only* missing-slug assertion | Assert the distinct existing-page `200`/absent-twin `404` pair as well as the WR-01 row. |
| Test search with `page.route` returning fake JSON or match a sidebar link | Fill the real search box and assert scoped result content from the actual index. |
| Replace deterministic readiness with timing sleeps, `networkidle`, a soft assertion, retry, or fallback selector | Built-in health check and exact, auto-retrying DOM assertions. |
| Treat grep hits in comments or historical docs as code, or remove the server field to get zero text matches | Review raw hits and prove no executable client read/write; run untouched wire/docs pins. |

## Common Pitfalls

- A happy-path test with the one-sided corpus can still pass a bad fixture if it never checks the original page status/heading. Assert both fixture URL outcomes independently, with no fallbacks or skip when the fixture is absent.
- A source-root runner that copies the whole checkout may pick up ignored secrets, developer databases or generated artifacts. Use an explicit set of server inputs or a tracked-file manifest limited to server inputs, copy current worktree bytes, and never copy `.env`/local data. Validate that staging and cleanup occur once per invocation, not once per test worker. [VERIFIED: wrapper's build and DB boundaries at e2e/server.mjs:15–24,35–55,57–64]
- Distinguish repeat count from local setup. Allow a wiki-only list/single-run entry for collection and smoke if useful, but the CI `e2e:wiki` entry must remain the ten-repeat command at retries zero. [VERIFIED: 146-CONTEXT.md:22–25,39–43; installed CLI flags]

## Code Examples

Illustrative assertion shape using the verified browser probe (not an implementation); use `baseURL` from the dedicated config and use Playwright's test fixtures in the final spec. `Français`, `English`, their paired hrefs and the 404 body come from the sources quoted above. [VERIFIED: local Chromium probe; src/core/wiki-site.js:34–62,212–218; test/wiki-validation-135.test.mjs:482–490; server.js:14487–14510]

```js
const pageResponse = await page.goto('/wiki/en/tasks', { waitUntil: 'domcontentloaded' });
expect(pageResponse?.status()).toBe(200);
const french = page.getByRole('link', { name: 'Français', exact: true });
await expect(french).toHaveAttribute('href', '/wiki/fr/tasks');
await french.click();
await expect(page).toHaveURL(new URL('/wiki/fr/tasks', baseURL).href);
```

```js
const result = await request.get('/wiki/en/constructor', { maxRedirects: 0 });
expect(result.status()).toBe(404);
expect(await result.text()).toContain('<h1>Page not found</h1>');
```

## Runtime State Inventory

| Category | Findings and action |
|---|---|
| Stored data | Removed client property is initialized and assigned in module-local memory; no persistence of it was found in source grep. No data or schema changes. [VERIFIED: src/core/api.js:27–38,225–246; local git grep] |
| Live service config | Server `/api/config` still emits the same boot-resolved field and no deployment needs reconfiguration for removal. [VERIFIED: server.js:7173–7188] |
| OS-registered state | No OS registration involved in the client cleanup; the wiki harness starts only a temporary loopback process and cleans its temp files on shutdown. [VERIFIED: e2e/server.mjs:15–24,100–138] |
| Secrets/env vars | No OIDC env rename/change; wiki uses only test port/root coordination and the existing wrapper. [VERIFIED: 146-CONTEXT.md:19–29; e2e/server.mjs:57–98] |
| Build artifacts | Rebuild the bundle after client edits; `dist/index.html` and stamp/manifest are required by the wrapper. The stamp comparison alone isn't proof that the source currently under test built the artifact, so always run the build for verification. [VERIFIED: e2e/server.mjs:20–55] |

## Environment Availability

| Dependency | Observed availability | Fallback |
|---|---|---|
| Node/npm | `v24.21.0` / `11.19.0` | CI's `.nvmrc` runner setup, as existing. |
| Playwright Test / Chromium | `1.65.1`; launched headless Chromium `159.0.8154.6`; local probe passed | Existing Chromium-only CI install step. |
| Local built app / loopback | Existing build booted cleanly in a disposable root; phase execution must rebuild | `npm run build`; keep health readiness and bounded shutdown. |
| Search utility | `rg: command not found` in shell | `git grep`, `grep`, or dedicated grep tool. |

Source: [VERIFIED: environment commands and live probe, 2026-12-04; .github/workflows/ci.yml:28–46]. No external IdP service required by the wiki fence; use the existing spawned-server OIDC payload pin. [VERIFIED: test/oidc-sso.test.mjs:934–963]

## Validation Architecture

| Requirement / check | Quick task gate | Final evidence |
|---|---|---|
| WIKI-02 suite isolation | `npm run e2e -- --list` shows no wiki or demo spec; a wiki-config `--list` invocation shows wiki only. Listing is collection proof, not browser execution. | Fresh `npm run build`; one wiki run at zero retries as smoke, then `npm run e2e:wiki` green at `--repeat-each=10 --retries=0 --workers=1`; record actual report and add CI job using that same script. |
| WIKI-02 unchanged corpus guards | `node --test test/wiki-structure.test.mjs test/wiki-i18n.test.mjs test/wiki-phase-gate.test.mjs` | No code/corpus/pin changes and no residual fixture in source tree. |
| OIDC-01 compiled + client census | `git grep -n -w oidcMode -- src e2e test` + inspect hits; `git diff --exit-code <phase-start> -- server.js oidc.js src/pages/auth.js test/oidc-sso.test.mjs test/oidc-docs.test.mjs` | `node --test --test-name-pattern='anonymous /api/config carries the boot-derived oidcMode' test/oidc-sso.test.mjs` plus `node --test test/oidc-docs.test.mjs test/oidc-gates.test.mjs`; no rewriting the audit output. |
| Phase hygiene | `npm run lint`, `npm run format:check`, `git diff --check` | `npm run build`, existing relevant tests, and full `npm test` for baseline evidence; report any pre-existing failure explicitly without weakening assertions or addressing Phase 147 here. |

Wave 0 gap is the wiki config / staged-corpus runner / spec and its CI script, not a new framework or auth fixture. The work is fully automatable; no human visual approval needed. Pre-change OIDC smoke ran locally: config pin **1 pass**, doc-contract **21 pass**, zero failures (about 1.56s and 0.10s respectively). No full phase suite or ten-round run was performed during research. [VERIFIED: local node:test outputs; package.json:7–24; 146-CONTEXT.md:22–37; CITED: https://github.com/microsoft/playwright/blob/main/packages/playwright/src/runner/testRunner.ts]

## Security Domain

| Concern | Applicable control |
|---|---|
| Authentication/session/access boundary | Test the intended public surface from fresh cookie-free clients and confirm only documentation is involved. Do not touch sign-in, auth/session gates or tenant data. [VERIFIED: server.js:14514–14543; src/pages/auth.js:77–92] |
| Input validation / routing | Pin the repaired unknown-page status/content; no changes to route processing or production corpus validation. [VERIFIED: server.js:14484–14511,14624–14651] |
| Disclosure / cryptography | Client dead-state deletion does not imply server disclosure change. Enforce the unchanged enum/no-credentials test and server byte fence; no crypto changes. [VERIFIED: server.js:7173–7188; test/oidc-sso.test.mjs:934–963] |
| Test isolation | Adopt a unique temp source/data root, fresh loopback server and browser, no external fixture data, no persisted secrets or artifacts on success except standard reports. Keep cleanup on errors. [VERIFIED: e2e/server.mjs:15–24,57–64,100–138; 146-CONTEXT.md:16–25] |

ASVS planning lens (project's category labels): V2 Authentication and V3 Session Management are unchanged, with uncredentialed verification only; V4 Access Control applies to intended public reachability; V5 Input Validation applies to the existing route edge/404 regression assertion; V6 Cryptography is out of scope. Disclosure and tampering guardrails are the unchanged credential-exclusion test and no changes to production route/renderer or OIDC wire bytes. [VERIFIED: server.js:7173–7188,14514–14543,14624–14651; test/oidc-sso.test.mjs:934–963]

## Assumptions and Open Questions (RESOLVED)

No product decision is blocked. Exact sandbox staging/teardown implementation, report path and test organization are plan choices. Validate the staged runner in success, assertion failure, and startup/interrupt cases; only the fixture mechanism, not the final runner, was probed. The Phase 145/146 live assertions and OIDC boundary use source plus executable evidence; Playwright API lookup used Context7 `/microsoft/playwright` current docs (no version-specific index for `1.65.1`), cross-checked against the installed CLI and live browser. No package upgrade is proposed.

## Sources and Metadata

- **HIGH:** Repo source/locked decisions cited inline, installed CLI, disposable Chromium/HTTP probe and existing OIDC tests.
- **MEDIUM:** Context7 `/microsoft/playwright` (webServer env, redirects, collection, repeat index and navigation milestones); official source links cited where used. See also [Playwright Test CLI](https://playwright.dev/docs/test-cli) and [APIRequestContext](https://playwright.dev/docs/api/class-apirequestcontext).
- **Researched:** 2026-12-04. Reconfirm installed-runner and server-wrapper details if either changes before execution.
