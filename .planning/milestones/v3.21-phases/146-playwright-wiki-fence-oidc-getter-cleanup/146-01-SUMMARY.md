---
phase: 146-playwright-wiki-fence-oidc-getter-cleanup
plan: "01"
subsystem: e2e-wiki-fence
tags: [playwright, wiki, e2e, ci, stability-gate]
requires:
  - e2e/server.mjs wrapper (unchanged)
  - docs/wiki corpus pairing (unchanged)
  - @playwright/test ^1.65.1 + installed Chromium
provides:
  - e2e/wiki.spec.mjs — 4 permanent anonymous fence cases
  - e2e/wiki.playwright.config.mjs — wiki-only collection + staged-source webServer
  - e2e/run-wiki.mjs — disposable staging runner + fixed 10×/retries-0 gate
  - "npm run e2e:wiki" — local + CI gate entry
  - ci.yml wiki-fence job — independent verdict + wiki-playwright-traces artifact
affects:
  - e2e/playwright.config.mjs (testIgnore carve-out only)
  - package.json (e2e:wiki alias only)
tech-stack:
  added: []
  patterns: [staged-disposable-source-root, testIgnore-carve-out, curated-child-env, signal-translated-runner]
key-files:
  created: [e2e/wiki.spec.mjs, e2e/wiki.playwright.config.mjs, e2e/run-wiki.mjs]
  modified: [e2e/playwright.config.mjs, package.json, .github/workflows/ci.yml]
decisions:
  - Runner translates ANY received interrupt (SIGINT/SIGTERM) into the SIGINT Playwright 1.65 understands — a forwarded SIGTERM killed the CLI outright and orphaned the webServer listener; the runner still exits with the RECEIVED signal's status (130/143)
  - Staging manifest derives from `git ls-files -z` filtered to an explicit allowlist (root server modules, package.json, src, export, integrations, public, docs/wiki, e2e/server.mjs) — tracked files only, worktree bytes, no .env/git metadata by construction
  - dist/ and node_modules/ are symlinked into the stage; only the corpus is a writable copy; fixture written exclusively into the staged EN corpus with two-locale collision refusal
  - Traces/screenshots under e2e/test-results (gitignored) so a wiki run can never wipe the main suite's root test-results (Playwright clears outputDir at start)
metrics:
  duration: ~40m
  completed: 2026-12-04
status: complete
commits: 2
plan_head_before: eddfb638dfd66c084779a0045e5b78813d7d3bf3
plan_head_after: 9e3232fbabc19e5ae93b577291091372a4ed79ce
actuals:
  tokens: 21000
  tasks: 2
  commits: 2
---

# Phase 146 Plan 01: Playwright Wiki Fence Summary

**One-liner:** Anonymous real-HTTP wiki fence — 4 permanent cases (bilingual switcher round-trip, disabled switcher on an unpaired 200 page + absent-twin 404, constructor 404, live search-index result) run 10× each at retries=0 by a disposable staged-source runner, enforced in CI by an independent wiki-fence job.

## Tracer Output (Task 1)

- `npm run build` → vite build ✓ (321 ms, pre-existing INEFFECTIVE_DYNAMIC_IMPORT warning only).
- `npm run e2e:wiki -- --smoke` → **1 passed** (2.2 s), Chromium only, no skipped/flaky — tracer verified end-to-end, committed `326e5a17` before expansion.
- Collection inventories:
  - `npm run e2e -- --list` → 159 tests / 27 files, **zero** wiki and **zero** demo-locale entries.
  - `node e2e/run-wiki.mjs --list` → exactly **1** case: `anonymous reader switches between Tasks and Tâches`.
  - `npx playwright test --config e2e/demo.playwright.config.mjs --list` → exactly the 2 demo-locale cases.

## Isolated Discovery

- The staged corpus is the real input seam: the wrapper's `ROOT` resolves from its own location, so copying tracked server inputs into a `wiki-e2e-*` temp root and symlinking `dist`/`node_modules` serves the staged corpus without touching the checkout. The unpaired fixture is written only into the staged EN corpus (FR collision refused).
- Playwright 1.65.1 installs a **SIGINT-only** handler (`FixedNodeSIGINTHandler`): a forwarded SIGTERM killed the CLI outright, orphaning the webServer listener. The runner therefore translates every received interrupt into SIGINT for the child and propagates the RECEIVED signal's status (130/143).
- Rendered headings carry heading-text slugs (`<h1 id="tasks">`, `<h1 id="unpaired-fixture">`) — the fence pins those literal bytes.

## 40-Pass Run (Task 2)

- `npm run e2e:wiki` → **40 passed** (4 cases × 10 repeats, `--repeat-each=10 --retries=0 --workers=1`, 17.6 s), exit 0; no failed/flaky/skipped/interrupted results. Re-verified after every runner fix (3 gate runs total).

## Lifecycle Probes (all five outcomes)

One-off probe at `/tmp/opencode/wiki-lifecycle-probe.mjs` (removed after verification). Replay recipe: scratch checkout copy via tar (excluding node_modules/dist/.git/.planning/data/test-results), symlink real `dist`+`node_modules`, `git init && git add -A`, then `node <probe>.mjs <mode>` with a fresh `TMPDIR` and an isolated `WIKI_E2E_PORT` per probe; modes `success`, `assertion-failure` (scratch-only 500-expectation case), `startup-failure` (dist link removed), `interruption:SIGINT` / `interruption:SIGTERM` (scratch-only case: live fixture GET → readiness marker → unresolved await; bounded marker wait, then signal the runner PID).

| Probe | Result | Evidence |
|---|---|---|
| success | PASS | exit 0, `4 passed`, owned roots gone, checkout docs/ clean |
| assertion-failure | PASS | exit 1, failing case in report + `1 failed`, staging removed |
| startup-failure | PASS | exit 2, `dist/index.html is missing` diagnostics, staging removed |
| interruption:SIGINT | PASS | exit 130 after marker, no listener survives on probe port, staging removed |
| interruption:SIGTERM | PASS | exit 143 after marker, no listener survives, staging removed |

Every probe also asserted the fixture never leaked into the live corpus (`docs/wiki/en/phase-146-unpaired.md` absent) and `git status docs/` clean in the real checkout. No `wiki-e2e-*`/`projects-e2e-*` leftovers in the OS temp root; probe workspaces and the probe script were deleted after verification.

## CI Diff Scope

`.github/workflows/ci.yml` diff = **only** the new sibling `wiki-fence` job (checkout → setup-node → `npm ci` → build → `npx playwright install --with-deps chromium` → `npm run e2e:wiki`, failure-only `wiki-playwright-traces` upload from `e2e/test-results/`). No `needs:`, no `continue-on-error`, existing jobs/triggers untouched. `package.json` diff = only the `e2e:wiki` alias. No new dependencies, no lockfile change.

## Unchanged Wiki Suite Counts

`node --test test/wiki-*.test.mjs` → **189 pass / 0 fail / 0 skipped** (meets the ≥189 phase-start baseline).

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] `fail()` inside the runner's try-block exited without staging cleanup**
- **Found during:** Task 2 (startup-failure probe)
- **Issue:** dist-missing / manifest checks called `fail()` (immediate `process.exit(2)`), bypassing `cleanup()` — the owned staging root survived.
- **Fix:** in-try checks now `throw`; the catch path runs the idempotent cleanup.
- **Files modified:** e2e/run-wiki.mjs
- **Commit:** 9e3232fb

**2. [Rule 1 - Bug] Forwarded SIGTERM orphaned the webServer listener**
- **Found during:** Task 2 (interruption:SIGTERM probe — listener survived on the isolated port)
- **Issue:** Playwright 1.65.1 handles SIGINT only; SIGTERM killed the CLI outright with no webServer teardown.
- **Fix:** runner forwards SIGINT regardless of received signal; exits with the received signal's nonzero status.
- **Files modified:** e2e/run-wiki.mjs
- **Commit:** 9e3232fb

**3. [Rule 1 - Bug] Literal heading-byte expectations used the file slug instead of the rendered heading-text slug** (`<h1 id="tasks">`, `<h1 id="unpaired-fixture">`)
- **Found during:** Tasks 1 and 2 (smoke/gate failures with full served HTML in the report)
- **Fix:** expectations corrected to the rendered bytes.
- **Files modified:** e2e/wiki.spec.mjs
- **Commits:** 326e5a17 / 9e3232fb

## Verification Commands and Verdicts

| Command | Verdict |
|---|---|
| `npm run build && npm run e2e:wiki -- --smoke` | build ✓; 1 passed (tracer slice) |
| `npm run e2e -- --list && npm run e2e:wiki -- --list && npm exec -- playwright test --config e2e/demo.playwright.config.mjs --list` | all exit 0; disjoint inventories confirmed |
| `npm run e2e:wiki` | exit 0, 40 passed, retries=0/repeat-each=10/workers=1 |
| `probe_wiki_lifecycle success && …assertion-failure && …startup-failure && …interruption` | 5/5 probes PASS (both signals) |
| `node --test test/wiki-*.test.mjs` | 189 pass / 0 fail |
| `npx eslint <changed e2e files>` / `npx prettier --check <changed e2e files>` | clean |

## Notes

- No authentication gates, no stubs, no skipped tests. Playwright specs sit outside the 3368-test unit baseline (D-11).
- No network service outside the loopback app participates in fence execution; Google Fonts hosts are aborted in browser cases before navigation (never app requests).
- Release tagging (AGENTS.md) applies only if/when this work is pushed to `main` — left to the orchestrator/user at ship time.

## Self-Check: PASSED

All created files exist on disk; all three commits (326e5a17, 9e3232fb, efe46dec) present in history; zero `wiki-e2e-*`/`probe-146-*` leftovers in the OS temp root; the one-off lifecycle probe script was removed after verification.
