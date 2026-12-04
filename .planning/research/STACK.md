# Stack Research

**Domain:** Stabilization & debt-clearing tooling for an existing zero-dependency Node 24 app (Projects Studio v3.21)
**Researched:** 2026-12-04
**Confidence:** HIGH (versions verified locally via `npm outdated` + Context7; lint/format verified by execution)

## Recommended Stack

**Headline finding: this milestone requires ZERO new packages.** Every item is reachable with tooling already in `package.json`, Node built-ins, or environment variables. The v3.20 release already shipped a "format fix v3.21.1", and verification on 2026-12-04 confirms `npm run lint` → exit 0 and `prettier --check .` → clean. The v3.18 "accepted eslint errors" debt appears already paid; the remaining work is confirming CI parity (the gates already exist in `.github/workflows/ci.yml:23-24`) and updating PROJECT.md records.

### Core Technologies

| Technology | Version (pinned in repo) | Latest available | Purpose | Why Recommended |
|------------|--------------------------|------------------|---------|-----------------|
| Node.js + `node:test` | v24.21.0 (`engines >=24`, `.nvmrc`) | built-in | Flake fixes (group-mappings PATCH ladder, tfa-multi-factor T2, backup-scheduler overlap) | Already the test engine (`npm test` = `node --test --test-concurrency=2 --test-timeout=120000`). Flags verified current: `--test-concurrency` (defaults to `os.availableParallelism() - 1`; the repo's explicit `=2` is the anti-flake lever) and `--test-timeout`. Zero-install — fixing flakes means fixing test code / waits / env, never adding a runner. |
| `@playwright/test` | ^1.65.1 (installed 1.65.1) | 1.65.2 | Wiki Playwright fence | Already a devDependency powering `e2e/` (60+ specs, Chromium project, webServer with `/api/health` readiness) AND the v3.17 screenshot pipeline (`scripts/wiki-screenshots.mjs` imports `chromium` from it). A wiki fence is a **new config file, not a new dependency** — see integration below. |
| eslint (flat config) | ^10.15.0 (installed 10.15.0) | 10.16.0 | Lint gate parity | Config is already flat-config (`eslint.config.js`, `@eslint/js` recommended + `globals`). Verified exit 0 locally on 2026-12-04. Per "zero pin moves", do **not** bump to 10.16.0 in this milestone — fix code, keep pins. |
| prettier | ^3.10.1 (installed 3.10.1) | 3.10.2 | Format gate parity | Verified clean repo-wide on 2026-12-04. No action beyond keeping `format:check` green. |
| `TMPDIR=/dev/shm` | — | — | backup-scheduler overlap flake | Environment-only fix candidate (already suspected in the v3.20 handoff): RAM-backed tmpfs eliminates `/tmp` usrquota/latency contention in scheduler temp-dir churn. Testable in one line: `TMPDIR=/dev/shm npm test`. No package, no config file, reversible. |

### Supporting Libraries

| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| *(none)* | — | — | No supporting library is needed for any v3.21 item. `api.oidcMode` wiring (src/core/api.js:165 getter, state set at api.js:243, auth.js:92 comment documents it as intentional) and all wiki fixes (`src/core/wiki-site.js:76 switcherTarget`, search empty state, 404 breadcrumb) are plain ES modules + existing SPA primitives. |

### Development Tools

| Tool | Purpose | Notes |
|------|---------|-------|
| `e2e/wiki.playwright.config.mjs` (new file) | The wiki Playwright fence | Reuse the existing `e2e/playwright.config.mjs` shape: same `@playwright/test` import, `webServer` with `/api/health` readiness + `ALLOW_SIGNUP_DOMAINS: 'e2e.local'` env contract, `gracefulShutdown` SIGTERM block (the comment at config line 52 warns why it is load-bearing for temp-dir cleanup). Use `testMatch` scoped to the wiki spec(s). **Do not** add a second project to the main config — Playwright projects share one webServer lifecycle; a separate config isolates wiki boot env (e.g. wiki-enabled fixtures) without touching the 60-spec suite. Wire as `npm run e2e:wiki` script; CI wiring optional. |
| `.github/workflows/ci.yml` (existing) | Gate of record | Lint, format, build, unit tests, e2e, docker smoke are all present. The stabilization milestone's lint item reduces to "confirm green in CI" since CI already runs both gates on every push. |

## Installation

```bash
# Nothing to install. The only permitted dev-dep addition (@playwright/test) is already present.
# Optional local experiment for the backup-scheduler overlap flake:
TMPDIR=/dev/shm npm test

# New script to add to package.json (no dependency):
#   "e2e:wiki": "playwright test --config e2e/wiki.playwright.config.mjs"
```

## Alternatives Considered

| Recommended | Alternative | When to Use Alternative |
|-------------|-------------|-------------------------|
| Reuse `@playwright/test` config-per-suite | Add Vitest browser mode / Cypress for the wiki fence | Never for this repo: new dependency, breaks the zero-dep constraint, and the wiki renders server-side from `renderPage()` — Chromium-only Playwright matches the existing suite exactly. |
| Fix flakes in test code + `TMPDIR` | Add `jest-retries`-style rerun wrappers or `node --test-retry` | Prefer code-level determinism (the repo's v3.12 discipline: bounded polls, fixed-now injection, semantic waits — never sleeps). If `--test-retry` is ever used, verify the flag against Node 24 docs at phase time; default to fixing, not retrying. |
| Keep eslint at ^10.15.0, fix code | Bump eslint to 10.16.0 / add plugins (typescript-eslint, jsdoc, etc.) | Only if a future milestone needs a new rule class; explicitly barred here by "zero pin moves". |
| Remove `api.oidcMode` getter if no consumer surfaces | Wire a UI consumer (e.g. settings card showing auth mode) | Owner decision at phase time: v3.16 recorded "mode-aware UI hint removed at owner request", which argues for **remove**; but the getter is cheap, boot-frozen, and tested — the phase research should grep for the v3.16 rationale before deciding. Either way, zero tooling. |

## What NOT to Use

| Avoid | Why | Use Instead |
|-------|-----|-------------|
| Any new runtime dependency (a "helpful" retry lib, a search-index lib for wiki search empty state, an OIDC UI lib) | Hard constraint "zero new runtime dependencies"; repo has exactly 3 runtime deps by design (xlsx, pg, web-push) | Node built-ins + existing src/core modules |
| eslint/prettier/vite/playwright version bumps | Hard constraint "zero pin moves"; 1.65.1 → 1.65.2 patch bumps buy nothing for these items | Keep existing `^` ranges untouched |
| Second test-runner (Vitest, Jest, Mocha) | `node:test` at 3368 tests is settled; a runner split multiplies flake surface, does not reduce it | Fix the 3 flaky tests in place |
| `networkidle` waits / arbitrary sleeps in the wiki fence or flake fixes | Documented anti-pattern from v3.2/v3.3 de-flake work (role-based queries, arm-before-act, `waitForResponse`) | Semantic waits + the existing helpers (`openSettings`, etc.) |
| CI flake-retry escalations (raising e2e `retries` beyond 1, unit-test reruns) | Masks the group-mappings / tfa-T2 / backup-scheduler instability the milestone exists to kill | Deterministic waits, `TMPDIR=/dev/shm` experiment, wait-deadline pattern from TS-01 (60s wall-clock with stage-in-error diagnostics) |
| A "flaky test detector" tooling package | Overkill for 3 identified tests with known causes | Fix and record; the repo already has a park-with-evidence discipline |

## Stack Patterns by Variant

**If the wiki fence needs wiki-only boot env (e.g. wiki corpus fixtures):**
- Use a separate `e2e/wiki.playwright.config.mjs` with its own `webServer.env`
- Because Playwright merges `projects` into one webServer run; a separate config keeps the main 60-spec suite's env contract byte-identical (MAINT-02 / SUPER_ACCESS=false comments are load-bearing)

**If `TMPDIR=/dev/shm` kills the backup-scheduler overlap flake locally:**
- Encode it in the test file itself or in `npm test`, not in CI secrets — and document in the test header comment per repo convention
- Because CI (ubuntu-latest) may not reproduce the usrquota condition; the fix must be honest, not environment-conditional luck

**If the oidcMode decision lands on "remove":**
- Delete the getter (api.js:165-166) + the state field only if no test pins it; the `/api/config` `oidcMode` field itself stays (auth.js:92 comment: "boot-frozen enum, tested")
- Because the server payload is the contract; only the inert client accessor is in scope

## Version Compatibility

| Package A | Compatible With | Notes |
|-----------|-----------------|-------|
| node:test (Node 24.21.0) | `--test-concurrency`, `--test-timeout` flags | Verified current via Context7 (`/nodejs/node`); defaults: concurrency = `os.availableParallelism() - 1`, timeout = Infinity — repo pins both explicitly |
| @playwright/test 1.65.x | Chromium project + `gracefulShutdown` option | `gracefulShutdown` and per-project `testMatch`/`retries` verified via Context7 (`/websites/playwright_dev`) |
| eslint 10.x flat config | `@eslint/js` 10.0.1, `globals` 17.14.0 | Verified compatible (config runs clean today); no plugins in use |

## Sources

- Local verification (2026-12-04): `npm outdated`, `npm run lint` (exit 0), `prettier --check .` (clean), `node --version` — HIGH
- Context7 `/nodejs/node` — `--test-concurrency`, `--test-timeout`, `--test-name-pattern` semantics — HIGH
- Context7 `/websites/playwright_dev` — projects/testMatch/retries, `expect.toPass` — HIGH
- Context7 `/eslint/eslint` — flat config, `js/recommended`, `no-unused-vars` caughtErrors default — HIGH
- Repo files: `package.json`, `eslint.config.js`, `e2e/playwright.config.mjs`, `scripts/wiki-screenshots.mjs`, `.github/workflows/ci.yml`, `src/core/api.js`, `src/pages/auth.js`, `src/core/wiki-site.js` — HIGH

---
*Stack research for: v3.21 Stabilization & Debt Clearing*
*Researched: 2026-12-04*
