# Phase 145: Wiki Render Debt — `switcherTarget` Dedupe - Research

- **Researched:** 2026-12-04
- **Domain:** Node HTTP routing, server-rendered wiki HTML, and regression evidence
- **Confidence:** HIGH for the in-repo contract and baseline; post-change equivalence remains to be measured.

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions

#### Contract direction
- **D-01:** Adapt the call site to the helper's existing contract — `switcherTarget` keeps returning the full `/wiki/{other}/{slug}` URL (or `null`); `server.js` is rewired to it. Do NOT retitle the helper to slug-or-null. Rationale: zero churn in wiki-i18n's 13 test rows, which are the blast radius either way.
- **D-02:** Bridge by passing the URL through, not by stripping the prefix: `renderPage` accepts the URL directly and the template emits it as-is. No URL→slug parsing owned by server.js.
- **D-03:** The null → disabled rule moves into `renderPage`: helper returns `null`, `renderPage` renders the greyed/disabled switcher. The template's disabled rendering stays untouched — byte-identical by construction.

#### Option naming
- **D-04:** Keep the `renderPage` option name `langSwitchTarget` — the option still means "where the language switcher points"; only its value's shape changes (slug → URL-or-null).
- **D-05:** Comment-only doc updates: the helper's docblock stays authoritative for the URL contract; update any comment describing the old slug-or-null contract inline. No docs sweep beyond comments.

#### Verification scope
- **D-06:** Byte-identical verification covers every `/wiki/{lang}/{slug}` page in both languages, plus the index pages and the 404 path — not just the index pages named in the success criterion.
- **D-07:** The "before" render comes from the pre-change tree (git stash/checkout before the edit) via the v3.17 two-anonymous-renders pattern — truly the shipped code, not a logical equivalent-render.
- **D-08:** The byte-identical check is a re-runnable plan gate artifact (render-diff script or inline shell recorded in the plan), results captured in phase verification — consistent with the v3.17 pattern.

### the agent's Discretion
- Exact mechanics of the re-runnable render-diff script (form, location, invocation) — left to planning.
- Wording of the updated comments/docblocks.

### Deferred Ideas (OUT OF SCOPE)
None — discussion stayed within phase scope.
</user_constraints>

## Summary

Make two production edits together: import and call `switcherTarget(resolved.slug, lang, otherPages)` at the existing option assignment, and let `renderPage` put that value directly into the switcher `href`. Keep `switcherTarget` and the disabled span byte-for-byte unchanged. Keep the route's `otherLang` for loading the twin corpus and the renderer's `other` for `hreflang`—neither computes missingness. [VERIFIED: server.js:82–94,14623–14646; src/core/wiki-site.js:70–81,194–214]

**Load-bearing discovery:** The test fence cannot stay both file-byte-identical and green under D-02. Some tests currently feed a bare slug and assert an exact prefixed `href`; others already feed the helper's full URL and assert only the prefix, which does not catch a doubled prefix. Interpret “passes untouched” as **assertions, test inventory, and coverage untouched**, with only obsolete fixture values and the phase-gate's input adapter migrated. If “untouched” means literally no test-file edits, flag the contradiction to the owner instead of introducing a dual contract. [VERIFIED: .planning/ROADMAP.md:76–83; test/wiki-i18n.test.mjs:55–85,143–195; test/wiki-site.test.mjs:282–285; test/wiki-phase-gate.test.mjs:76–91,219–221]

**Primary recommendation:** One plan: establish the genuine baseline/gate first, then atomically update production and fixture callers, then run corpus-wide anonymous HTTP byte comparison and the existing test fences. No new runtime dependency, DDL, or pin moves; leave the search empty-state and 404 breadcrumb fixes deferred and the Playwright fence to Phase 146. [VERIFIED: .planning/REQUIREMENTS.md:5–11,22–35,40–45; 145-CONTEXT.md:25–32]

## Architectural Responsibility Map

| Capability | Primary tier | Secondary tier | Why |
| --- | --- | --- | --- |
| Resolve route and load corpora | Backend / Node HTTP | Markdown on disk | `resolveWikiPath` matches the request; `loadWikiLang` provides slug-keyed maps. [VERIFIED: src/core/wiki-site.js:83–95; server.js:14418–14461,14623–14632] |
| Missing-twin detection and target derivation | Backend / pure wiki helper | — | `switcherTarget` alone checks own-key membership and returns a root-relative URL or `null`. [VERIFIED: src/core/wiki-site.js:70–81] |
| Link/disabled markup | Frontend server / SSR | Browser receives static HTML | `renderPage` chooses an anchor or the existing `aria-disabled="true"` span. No viewer input. [VERIFIED: src/core/wiki-site.js:194–214; .planning/PROJECT.md:7–9] |
| Anonymous parity proof | Test / HTTP boundary | Server harness | Use an independent pre-change command/server run and a candidate run, not an in-process duplicate of route glue. [VERIFIED: test/wiki-route.test.mjs:4–16,46–49,96–105; test/helpers/server.mjs:43–103] |

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
| --- | --- | --- |
| WIKI-01 | The "missing slug → disabled switcher" rule is implemented in exactly one place — the tested `wiki-site.js` helper — with server.js calling it (dedupe; behavior byte-identical, corpus-wide test fence stays green) | Existing helper, direct URL seam, fixture-only migration, source checks, D-06–D-08 HTTP gate and baseline counts. [VERIFIED: .planning/REQUIREMENTS.md:9–11; .planning/ROADMAP.md:71–83] |
</phase_requirements>

## Project Constraints (from AGENTS.md)

- If a session pushes one or more commits to `main`, it also publishes one new `v*` tag before ending. Determine version via `git tag --list 'v*' --sort=-v:refname | head -1`; bump patch for a fix, minor for a feature/update, choose the next free number and never reuse or move tags. [VERIFIED: AGENTS.md:3–25]
- Synchronize `package.json` `version`, create an annotated tag on the exact pushed commit (`git tag -a vX.Y.Z -m "<one-line summary of what shipped>" <commit-sha>`), and push it via `git push origin vX.Y.Z`. Verify `docker-publish` using `gh run list --repo jmaillot/Projects-Studio --limit 1`; report publish failure, do not delete/retag without user request. Local research is not a push. [VERIFIED: AGENTS.md:27–39; .github/workflows/ci.yml:98–107]

## Standard Stack

| Tool | Use |
| --- | --- |
| Node ESM, built-in `node:test` | Keep existing `"type": "module"` and `"node": ">=24"`; full suite is `node --test --test-concurrency=2 --test-timeout=120000 test/*.test.mjs`. [VERIFIED: package.json:6–28] |
| Existing real-server harness and `fetch` | Harness uses a temporary data dir and loopback with bounded readiness and a stop hook; `anon()` in the wiki route suite uses `redirect: 'manual'`. [VERIFIED: test/helpers/server.mjs:43–103; test/wiki-route.test.mjs:46–49] |
| Git checkout of the pre-change tree | Use a detached verification checkout without touching the active tree; this is test isolation, not a change to the GSD worktree setting. [CITED: https://git-scm.com/docs/git-worktree#Documentation/git-worktree.txt-addpathcommit-ish] |

No packages to add; no package legitimacy audit needed. [VERIFIED: .planning/REQUIREMENTS.md:5,30–36]

## Architecture Patterns

`Anonymous GET → resolveWikiPath → load local and twin corpora → current page missing? → styled 404; otherwise → switcherTarget → URL/null → renderPage → sendWikiHtml → byte body + status`. A missing *page* and a missing *translation* are different: only the latter gets a `200` page with a disabled switcher; the 404 separately leaves the option at its `null` default. [VERIFIED: server.js:14438–14510,14623–14653; src/core/wiki-site.js:70–95,194–214]

### Production change and fixture inventory

| Location | Action |
| --- | --- |
| `server.js:82–94,14623–14646` | Add the named import alongside the wiki helpers. Replace `otherPages[resolved.slug] ? resolved.slug : null` with the helper call. Do not alter lookup of the current page, redirect/cache behavior, or the fallback 404. [VERIFIED: server.js:82–94,14623–14653] |
| `src/core/wiki-site.js:70–81,194–214` | Keep the helper unchanged. Document `langSwitchTarget` as a root-relative wiki URL or `null`. Emit that URL as-is in the existing anchor; retain `hreflang`, translated labels, disabled span, default `null`, and the `shell` alias. [VERIFIED: src/core/wiki-site.js:70–81,194–214,353–354] |
| `test/wiki-i18n.test.mjs:55–85` | Migrate the three bare `'index'` **option values** (one exact anchor fixture, two direction-label fixtures) to corresponding full URLs, not the actual `slug` fields. Use `'/wiki/fr/index'` for EN and `'/wiki/en/index'` for FR; the assertions stay byte-identical. Leave helper tests, `null` cases, and full-URL corpus calls alone. [VERIFIED: test/wiki-i18n.test.mjs:36–85,143–222] |
| `test/wiki-phase-gate.test.mjs:76–91` | Its adapter explicitly models the old server and repeats `otherPages[page.slug] ? page.slug : null`. Replace the adapter's value with `switcherTarget(page.slug, lang, otherPages)`, already imported; do not alter the independent literal expected href at lines 219–221 or any test. [VERIFIED: test/wiki-phase-gate.test.mjs:26–38,76–91,219–221] |
| `test/wiki-site.test.mjs:282–285` and `test/wiki-mobile-menu.test.mjs:77–89` | Replace literal `'tasks'` option with the expected `'/wiki/fr/tasks'` for EN and `'/wiki/en/tasks'` for FR. The mobile test's assertion might still pass with an invalid link because it checks the menu label; migrate its fixture anyway. [VERIFIED: test/wiki-site.test.mjs:282–285; test/wiki-mobile-menu.test.mjs:77–89; src/core/wiki-site.js:76–81] |

### Anonymous HTTP byte gate (D-06–D-08)

1. **Pin the baseline before editing.** Use a detached checkout of the latest shipped `v3.21.1` (commit `d25fc3fd4a274fd907c421c5518914bf60f5a74a`) or explicitly pin the current pre-edit SHA `c88ea73224cefd74079f39373885bcd890231e5a` and record that `git diff --name-only v3.21.1 HEAD -- ':!.planning'` returned no paths in research. Do not use floating `HEAD` after execution begins. [VERIFIED: local Git probes; .planning/PROJECT.md:7; 145-CONTEXT.md:25–32] [CITED: https://git-scm.com/docs/git-worktree]
2. **Use the same HTTP collector on each tree.** Invoke the harness from each checkout so its `ROOT` resolves to that checkout, not the agent's active tree. Run with an allowlisted outer environment (e.g. only `PATH`, `HOME`, `TMPDIR`, optional `TZ`), or otherwise explicitly clear external app configuration: the harness spreads `process.env`, and `DB_URL` can override SQLite. Let the harness allocate isolated loopback ports and temporary data, stop in `finally`, and remove the owned checkout. Reuse installed dependencies via a `node_modules` symlink if lockfiles match; explicitly unlink it before worktree removal (the research probe found Git reports the symlink as untracked). [VERIFIED: test/helpers/server.mjs:11,16–30,43–103; scripts/wiki-screenshots.mjs:122–131,196–215; local worktree and HTTP probes]
3. **Enumerate and assert route coverage:** sorted committed `.md` names in each language directory (the research probe confirmed 31 each, all filename/front-matter slugs match). Test all 62 explicit slug URLs including `/wiki/en/index` and `/wiki/fr/index`, both trailing-slash index aliases `/wiki/en/` and `/wiki/fr/`, and both valid-language missing slugs `/wiki/en/nope-no-such-page` and `/wiki/fr/nope-no-such-page`: **66 comparisons**. Optionally cover the unresolvable path `/wiki/de/index` too (separate code path, expect `404`, fix the same `Accept-Language` on both runs); don't substitute it for the localized 404 tests. Compare route inventories before bodies so omissions cannot pass. [VERIFIED: server.js:14424–14456,14623–14653; src/core/wiki-site.js:83–95; test/wiki-phase-gate.test.mjs:147–149; test/wiki-route.test.mjs:153–174; local 66-route probe]
4. **Compare actual bytes:** unconditional GET, no `Cookie`, credentials, or `If-None-Match`; do not follow redirects. Require `200` on corpus and index routes, `404` on styled missing pages, HTML content type and non-empty wiki body on both sides before comparing full raw response payloads (`Buffer`/`arrayBuffer()` or files and `cmp`). Fail with the route on any mismatch; do not normalize HTML or diff full headers with volatile fields. Optionally log per-route SHA-256 and ETags as supporting evidence, not substitutes for the byte assertion. [VERIFIED: test/wiki-route.test.mjs:46–73,96–105,153–174; server.js:14464–14480]
5. **Record evidence** in phase verification: both source SHAs, invocation, inventory and count, body mismatch count, status breakdown, wiki and full suite counts. Keep raw captures temporary, not committed golden HTML. Put the re-runnable collector/compare command in the plan or a phase-local verification script (not a new runtime module or Playwright spec). [VERIFIED: 145-CONTEXT.md:25–32; .planning/ROADMAP.md:76–94]

## Don't Hand-Roll

| Problem | Use instead |
| --- | --- |
| Twin eligibility or URL construction | Existing `switcherTarget`; no second predicate, stripping/re-prefixing, or compatibility mode. [VERIFIED: src/core/wiki-site.js:70–81; 145-CONTEXT.md:16–23] |
| Route simulation | Existing real-server harness and the v3.17 anonymous `fetch` pattern; unit-only comparisons miss route wiring. [VERIFIED: test/wiki-route.test.mjs:4–16,46–49,96–105] |
| Benchmark/browser/screenshot tooling | HTTP body bytes plus the existing Node fence; the next phase owns Playwright. [VERIFIED: .planning/ROADMAP.md:76–94] |

## Runtime State Inventory

| Category | Finding / action |
| --- | --- |
| Stored data | Wiki cache is derived in-process from Markdown, not a persisted option; no data or schema migration. Leave the corpus and page keys unchanged. [VERIFIED: server.js:14418–14461; .planning/REQUIREMENTS.md:5] |
| Live service config | The changing value is a render argument, not a service setting; no config change for this phase. [VERIFIED: server.js:14623–14646; src/core/wiki-site.js:194–214] |
| OS-registered state | The seam is invoked within the request; no scheduler/startup registration changes. [VERIFIED: server.js:14623–14646] |
| Secrets/env vars | No environment key or credential on the render seam changes. Use test-only isolated fixture configuration. [VERIFIED: server.js:14623–14646; test/helpers/server.mjs:16–30,43–67] |
| Build artifacts / installed packages | Server reads the repo corpus directly and calls the imported renderer rather than the built SPA for these routes. No rebuilt SPA needed for the render gate; normal release remains unchanged. [VERIFIED: server.js:82–94,14418–14461,14623–14646; test/helpers/server.mjs:1–3] |

## Common Pitfalls

- **Partial rollout:** A helper URL passed to the old template yields a doubled prefix; the older i18n corpus regex only checks the first prefix. Switching only the template instead emits bare relative paths from old callers. Migrate every call site atomically and use real HTTP bytes as the decisive evidence. [VERIFIED: src/core/wiki-site.js:76–81,208–214; test/wiki-i18n.test.mjs:143–195; test/wiki-phase-gate.test.mjs:219–221]
- **Confusing a 404 with a missing translation:** The shipped corpus has 1:1 pairing, so the anonymous corpus comparison alone does not exercise `switcherTarget` returning `null` for a real translated article with no twin. Keep the existing unit missing-twin smoke; the 404 default is separate. Optionally run a symmetric temporary missing-twin fixture in two disposable checkouts as additional evidence, but do not mutate the shipped corpus for the required comparison or move Phase 146's Playwright test here. [VERIFIED: test/wiki-i18n.test.mjs:198–222; server.js:14486–14510,14625–14641; .planning/ROADMAP.md:85–94]
- **Expanding scope:** `switcherTarget` checks own membership, while the old inline check used truthiness. The actual twin map stores page objects, so valid corpus entries are truthy; inherit the helper semantics rather than changing the existing route's own-page check, path grammar, or Markdown cache. [VERIFIED: src/core/wiki-site.js:76–95; server.js:14438–14461,14625–14632]
- **Stale baseline narrative:** `.planning/PROJECT.md` still lists “remove dead `switcherTarget`” and other candidates; the current roadmap, requirement and D-01/D-02 override that historic list. `.planning/STATE.md`'s “plan-time decision” watch item is already resolved by context. [VERIFIED: .planning/PROJECT.md:19–25; .planning/STATE.md:68–73; .planning/REQUIREMENTS.md:30–36; 145-CONTEXT.md:16–23]

## Code Examples

Proposed minimal integration (existing names; keep the helper's `return '/wiki/' + other + '/' + slug` and `return null` untouched): [VERIFIED: server.js:14625–14644; src/core/wiki-site.js:76–81,200–214]

```js
langSwitchTarget: switcherTarget(resolved.slug, lang, otherPages),
```

Use `href="` + `langSwitchTarget` directly in the current anchor; do not change the existing `hreflang` or the `<span class="wiki-lang-switch wiki-lang-switch--disabled" aria-disabled="true" ...` branch. [VERIFIED: src/core/wiki-site.js:200–214]

## Environment Availability

| Dependency | Observed | Purpose |
| --- | --- | --- |
| Node / npm | `v24.21.0` / `11.19.0`; existing `node_modules` | Harness, built-in tests, repository suite. [VERIFIED: local `node -v`, `npm -v`, `ls` probes; package.json:19–28] |
| Git | `2.53.0` | Detached source checkout verified locally. [VERIFIED: local Git/HTTP probe] |
| `curl` / `cmp` | `8.18.0` / GNU diffutils `3.12` | Available if the plan chooses shell collection; Node alone suffices. [VERIFIED: local tool-version probes] |

## Validation Architecture

- **Pre-change observations:** `node --test test/wiki-i18n.test.mjs test/wiki-phase-gate.test.mjs`: **36 tests, 36 pass, 0 fail, 0 skipped**. `node --test test/wiki-*.test.mjs`: **187 tests, 187 pass, 0 fail, 0 skipped**. Detached-worktree smoke verified status, HTML and body marker on all **66** anonymous routes; this is feasibility only, not post-change evidence. Full baseline **3368 / 3336 pass / 0 fail / 32 skipped** is from state, not rerun during research. [VERIFIED: local commands above; .planning/STATE.md:38–43]
- **Framework and sampling:** use `node:test` with existing `.mjs` files and the test script in `package.json`. Run targeted/complete wiki tests after the atomic contract edit; run the rerunnable byte gate and `npm test` once on the final phase code. Run lint/format for the touched files or standard `npm run lint` and `npm run format:check`; reporting baseline HYG-01 is separate. [VERIFIED: package.json:19–24; .planning/REQUIREMENTS.md:19–20; .github/workflows/ci.yml:22–26]

| Req | Behavior | Gate | Availability |
| --- | --- | --- | --- |
| WIKI-01 | Canonical call only; helper and existing assertions unchanged | Review `git diff` against pinned baseline and `git grep -nE 'langSwitchTarget\|switcherTarget\(' -- server.js src/core/wiki-site.js test`; inspect fixture-only diff. | Existing code. [VERIFIED: server.js:14623–14646; src/core/wiki-site.js:70–81; .planning/ROADMAP.md:76–80] |
| WIKI-01 | Missing slug: disabled/no fallback; paired corpus has exact links | `node --test test/wiki-*.test.mjs`; expect 187 with no new pins and no assertion edits. | Existing tests; inputs migrated as above. [VERIFIED: local baseline; test/wiki-i18n.test.mjs:36–85,198–222; test/wiki-phase-gate.test.mjs:219–221] |
| WIKI-01 | Pre-/post-change public HTML unchanged | Plan's independent real-HTTP capture and raw byte comparison, at least 66 routes. | **Wave 0 gap:** record the rerunnable cross-tree gate and take the genuine before run. Harness and corpus exist. [VERIFIED: 145-CONTEXT.md:25–32; test/helpers/server.mjs:43–103; local probe] |
| WIKI-01 | No milestone regression | `npm test`; record against 3368 / 3336 / 0 / 32, no retries/pin changes to hide a regression. | Existing script. [VERIFIED: package.json:20; .planning/STATE.md:38–43,70–72] |

## Security Domain

ASVS mapping is scoped to this seam, not a compliance claim. OWASP ASVS 5.0.0 calls chapter 1 “Encoding and Sanitization.” [CITED: https://owasp.org/www-project-application-security-verification-standard/#how-to-reference-asvs-requirements]

| Area | Scope and control |
| --- | --- |
| Input validation / HTML attribute safety | Keep the root-relative helper output as the only production `langSwitchTarget` source. Normal page routes constrain the language to `en` or `fr` and the slug to `[a-z0-9-]+`; do not let arbitrary URL/HTML data reach the anchor. Preserve label escaping. [VERIFIED: src/core/wiki-site.js:76–95,200–214; server.js:14623–14646] |
| Auth, session, authorization | No changes: public by explicit owner decision; no user parameter on `renderPage`. Keep current bare-wiki and unresolved-path locale negotiation. [VERIFIED: .planning/PROJECT.md:9; src/core/wiki-site.js:194–214; server.js:14648–14653; test/wiki-route.test.mjs:55–105] |
| Cryptography / cache | No changes: existing body-based ETag; compare response bodies directly and avoid cache conditional requests. [VERIFIED: src/core/wiki-site.js:361–367; server.js:14464–14480] |

## Assumptions Log and Open Questions

- No external compatibility assumptions required. Strict interpretation of “passes untouched” would be a blocker; otherwise prefer the minimal fixture-input migration and explicitly record zero assertion edits and zero added, deleted, or renamed tests. [VERIFIED: .planning/ROADMAP.md:76–83; test/wiki-i18n.test.mjs:55–85; test/wiki-phase-gate.test.mjs:76–91,219–221]

## Sources and Metadata

- Primary: phase CONTEXT, REQUIREMENTS, STATE and ROADMAP; `server.js`, `src/core/wiki-site.js`; existing wiki fence files and `test/helpers/server.mjs`, as cited above.
- Supporting: [Git worktree manual](https://git-scm.com/docs/git-worktree); [OWASP ASVS](https://owasp.org/www-project-application-security-verification-standard/); checked against local Git/harness behavior where applicable.
- Architecture, test impact, and tool availability are grounded in source and local execution on 2026-12-04. Recheck baseline ancestry and fixture locations if planning against a later revision.
