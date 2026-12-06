# Phase 153: Close-Out Gate & Release Publication — Research

**Researched:** 2026-12-06
**Domain:** Integration verification, Git publication, GitHub Actions and GHCR provenance
**Confidence:** HIGH on the repository contract and historical evidence; candidate results and remote side effects remain execution-time checks.

<user_constraints>

## User Constraints (from CONTEXT.md)

### Locked Decisions

[VERIFIED: `153-CONTEXT.md:16-40`] Verbatim decisions:

### Skip-cap reconciliation
- **D-01:** Measure the actual `npm test` skip inventory first (do not assume node:test and npm test enumerate identically — 152-DISPOSITION.md's reconciliation obligation), then amend ROADMAP Phase 153 criterion 1 from "≤32 skips" to "≤32 skips + named intentional skips (WAL trace harness, `GSD_WAL_TRACE` default-off)". The cap predates the Phase 151 harness; the 33rd skip is intentional and env-gated with zero suite cost. No silent skip-identity changes allowed. — **Reversibility:** reversible

### Version & tag scheme
- **D-02:** First v3.22 release tag is **`v3.22`** (minor), matching the v3.18–v3.21 convention. package.json, lockfile, release-identity test pin, and CHANGELOG bump to 3.22.0 in the same session (REL-01 / D-121-5 rule). Tag availability on origin re-checked immediately before release; never reuse, move, or force a tag. — **Reversibility:** one-way — pushing the annotated tag starts external GHCR image publication and tags are immutable under project policy
- **D-03:** CHANGELOG gets a **single consolidated v3.22 milestone entry** (waves A + collapse + close-out), consolidating the 3.21.9 wave-A entry at publication time.
- **D-04:** Version bump + tag prep land **BEFORE** the final full-suite gate, so the gate measures the exact versioned candidate that gets published (147-04 precedent: publish the exact measured SHA).

### Publication authority
- **D-05:** **Approve → executor publishes.** The executor prepares the candidate and stops at a `checkpoint:decision` gate="blocking-human"; on the owner's explicit approval the executor pushes main + the annotated v3.22 tag atomically, then verifies exact-SHA CI (147-04 "approve" option). — **Reversibility:** one-way — same tag immutability + remote publication
- **D-06:** The checkpoint presents the **full evidence bundle**: exact candidate SHA, tag name, every unpushed commit, the local→candidate non-planning diff summary, and the required-green CI jobs (build incl. lint/format, e2e, wiki-fence, docker-build + deployed health + French catalogue smoke, tagged docker-publish).
- **D-07:** **Hard hold on any red gate** at close-out — including the retained D-89 red or any watch-ledger transient recurring under the gate battery. Publication holds; the finding is documented as retained; the phase stays open. Never publish with a known red.
- **D-08:** CI evidence = **both runs** green and recorded with immutable run URLs at the exact released SHA: the main-push CI run AND the tag-push docker-publish run (147-04 convention, incl. headSha match and no-rerun-masking rules).

### Retained-findings surface
- **D-09:** Retained findings surface in **CHANGELOG + PROJECT.md**: the consolidated v3.22 entry names D-89 as diagnosed-and-retained; PROJECT.md gets the new measured baseline + carried items. The watch-ledger transients stay planning-docs-only (not product copy).
- **D-10:** CHANGELOG wording is **explicit diagnose-and-retain**: "diagnosed with captured evidence on the unchanged storage baseline; all four hypotheses unresolved; red retained + escalated — never declared fixed", mirroring 152-DISPOSITION.md §3 exactly. No euphemisms.
- **D-11:** At close, ROADMAP milestone constraints update to the new measured baseline with the amended skip rule (D-01), and the 152-DISPOSITION watch-ledger routing rules carry forward to the next milestone's candidates.

### Gate battery
- **D-12:** **Serial gates with a single evidence file**: full suite → wiki byte-parity + Playwright fence (10× retries=0) → lint/format/i18n/doc-contract → dependency/DDL/pin audit → publication checkpoint. Each gate's result recorded in `153-EVIDENCE.md` before moving to the next (147-04 evidence structure).

### Handoff items
- **D-13:** The upload-failure isolation gap (152 handoff: "not documented") is **carried as a named watch**: recorded in 153-EVIDENCE.md as isolated-result-unknown, routed to the next milestone. No new isolation attempt in 153.
- **D-14:** The **milestone audit runs after publication** — the release goes live first, then `/gsd-audit-milestone` checks the whole v3.22 cycle including shipped evidence.

### the agent's Discretion

[VERIFIED: `153-CONTEXT.md:42-43`]

- Exact gate command phrasing (npm test vs node --test enumeration proof), evidence-file section order, CHANGELOG prose details, checkpoint presentation format, traceability-row wording — within the v3.21/147-04 precedents.

### Deferred Ideas (OUT OF SCOPE)

[VERIFIED: `153-CONTEXT.md:100-103`]

None — discussion stayed within phase scope. (Upload-isolation and transients are carried forward as named watches per D-13/D-11, not deferred features.)

</user_constraints>

## Project Constraints (from AGENTS.md)

- Any session pushing `main` must push **one new release tag**; the `v*` tag triggers `docker-publish` to `ghcr.io/jmaillot/projects-studio`. No early main-only push, including for paperwork. [VERIFIED: `AGENTS.md:3-12`]
- Check `git tag --list 'v*' --sort=-v:refname | head -1`; patch for fixes/docs/CI, minor for feature or new-phase work; never reuse or move a tag. If the locked `v3.22` is taken, hold for owner reconciliation rather than silently choose a replacement. [VERIFIED: `AGENTS.md:12-25`; `153-CONTEXT.md:19-25`]
- Annotate the tag at the commit actually pushed, keep `package.json` `version` synchronized before tagging, and confirm the publish via `gh run list --repo jmaillot/Projects-Studio --limit 1` plus D-08's exact-run checks. Report publish failure; no delete/retag. [VERIFIED: `AGENTS.md:27-39`; `153-CONTEXT.md:25-28`]

## Summary

Use a single frozen versioned candidate for the local battery, pushed `main`, and peeled `v3.22` target. Unlike the historical close-out, **both** push runs must be independently green at that exact SHA; a docs-only main tip or a green tag run cannot substitute for main. Keep gate evidence and ledger updates local (outside the frozen candidate) when their content depends on results. [VERIFIED: `153-CONTEXT.md:19-40`; archived `147-04-SUMMARY.md:33-38,58-61,72-87`; `AGENTS.md:27-39`]

Three material corrections for the planner: (1) the literal release pin is in `test/release-identity.test.mjs`, not the WIKI-15 docs-contract file; (2) the archived byte comparator must be reused with bounded exceptions, not as a raw-equality invocation; (3) the minor Git tag can publish a GHCR image with **only `latest`**, not a same-named/semver registry alias. Pin proof to the image digest and OCI revision, and disclose this at approval. [VERIFIED: `test/release-identity.test.mjs:27-54`; `test/wiki-validation-137.test.mjs:180-223`; `.planning/ROADMAP.md:101-103`; `.github/workflows/ci.yml:123-160`; GitHub Actions run `47320635049`, job `144999281183`]

**Primary recommendation:** Plan one serial execution chain: prepare/freeze → local gates and append evidence → hard human checkpoint → atomic publication → independent remote proof → local close-out and then milestone audit. Don't schedule an independent push task or any second pre-publication test run to erase a red. [VERIFIED: `153-CONTEXT.md:19-40`]

## Architectural Responsibility Map

| Capability | Primary tier | Secondary tier | Rationale |
|---|---|---|---|
| Candidate identity and acceptance | Local Git / CI harness | Planning evidence ledger | One SHA; test results and exceptions belong to evidence, not production code. [VERIFIED: `153-CONTEXT.md:9,19-36`] |
| Wiki HTTP parity | Backend / SSR | Anonymous loopback HTTP collector | Real response bytes and statuses, independent of Playwright DOM assertions. [VERIFIED: archived `145-01-PLAN.md:197-257`; `.planning/ROADMAP.md:98-103`] |
| Wiki interaction stability | Browser | Disposable staged server | Browser exercises the combined rendered and client behavior at fixed zero retries. [VERIFIED: `e2e/run-wiki.mjs:5-34,86-104`; `e2e/wiki.playwright.config.mjs:37-72`] |
| Storage evidence | Existing tests / storage process boundary | Planning disposition | Observe without an adapter correction or poll contract change. [VERIFIED: `152-DISPOSITION.md:46-71,94-114`] |
| Release authorization and provenance | Owner → Git remote → Actions → GHCR | Read-only verification | Ref write requires approval; CI and registry results are separately verified. [VERIFIED: `153-CONTEXT.md:24-28`; `.github/workflows/ci.yml:123-160`] |

<phase_requirements>

## Phase Requirements

No new requirement IDs. The phase integrates all six already marked Complete; do not reopen or relabel their dispositions. [VERIFIED: `.planning/ROADMAP.md:178-187`; `.planning/REQUIREMENTS.md:40-51`]

| ID | What Phase 153 validates | Research support |
|---|---|---|
| WUX-01 | Bilingual, accessible search empty state and recovery | Full-suite wiki search tests + staged 10× browser fence. [VERIFIED: `.planning/REQUIREMENTS.md:9-12`; `148-02-SUMMARY.md:44-60`] |
| WUX-02 | Named localized HTTP 404 breadcrumbs, success corpus unchanged apart from sanctioned attribute | Per-route byte comparison + browser recovery and 404 assertions. [VERIFIED: `.planning/REQUIREMENTS.md:12-12`; `.planning/ROADMAP.md:98-103`; `148-02-SUMMARY.md:44-65`] |
| FLK-01 | Exact accepted TOTP replay remains deterministic | Qualifying full-suite replay/contrast outcome plus earlier ×20 evidence, not new verifier changes. [VERIFIED: `.planning/STATE.md:91-95`; `.planning/ROADMAP.md:113-126`] |
| FLK-02 | Unchanged poll contract, diagnosed-and-retained | Observe the real `89-05 DR route phrase matrix` under standard load; route any terminal bundle to `@jmaillot`. [VERIFIED: `test/restore-instance.test.mjs:617-660`; `152-DISPOSITION.md:75-114`] |
| STO-01 | Bounded app-level refutation remains evidence-backed | Separately gated WAL control on the combined candidate; never turn the standard-suite default-off skip into a pass by enabling it there. [VERIFIED: `152-DISPOSITION.md:10-42,55-67,149-154`; `test/wal-visibility-trace.test.mjs:83-93`] |
| STO-02 | “no adapter change required” | No storage/schema diff plus full-suite regressions; conditional pg/adapter correction branch remains N/A. [VERIFIED: `152-DISPOSITION.md:46-71,131-139`; `.planning/REQUIREMENTS.md:19-22,47-49`] |

</phase_requirements>

## Standard Stack

| Tool | Version / contract | Use |
|---|---|---|
| Node / npm | `.nvmrc` contains `24`, manifest engine `>=24`; local `v24.21.0` / `11.19.0` | Run repository scripts unchanged; use `npm version 3.22.0 --no-git-tag-version` for manifest and dual lock versions. [VERIFIED: `.nvmrc:1-1`; `package.json:19-29`; live `node --version` / `npm --version`; `test/release-identity.test.mjs:9-15`] [CITED: github.com/npm/cli/blob/v11.21.1/docs/lib/content/commands/npm-version.md] |
| Playwright / Vite / ESLint / Prettier | Manifest `^1.65.1` / `^8.3.8` / `^10.15.0` / `^3.10.1`; local installed versions `1.65.1` / `8.3.8` / `10.15.0` / `3.10.1` | Use existing `build`, `e2e:wiki`, `lint`, `format:check` scripts and installed Chromium. [VERIFIED: `package.json:9-25,30-37`; live `npm ls --depth=0` and Playwright dry-run/cache probes] |
| Git / GitHub CLI / Docker | Local `2.53.0` / `2.104.0` / `29.9.3` | Atomic refs, exact-run inspection and registry digest inspection. [VERIFIED: live `git --version`, `gh --version`, `docker --version`, `docker info`] [CITED: git-scm.com/docs/git-push; cli.github.com/manual/gh_run_list; github.com/docker/buildx/blob/master/docs/reference/buildx_imagetools_inspect.md] |

**Installation / Package Legitimacy Audit:** No new package or version upgrade proposed. Reuse existing locked installs (CI uses `npm ci` and `npx playwright install --with-deps chromium`); do not regenerate dependency resolutions or download alternate tooling. [VERIFIED: `153-CONTEXT.md:9`; `.github/workflows/ci.yml:19-26,57-65`; `.planning/ROADMAP.md:82,186`]

## Architecture Patterns

```text
Wave-A commits + no-change disposition + version set → freeze candidate SHA
  → standard suite + skip reconciliation → wiki HTTP + staged browser
  → hygiene/doc contracts → constraint audit → evidence + owner checkpoint
  → approved atomic main/tag Git push → two CI runs ─→ GHCR digest inspection
  → both green and digest matched → local closure → milestone audit
  ↳ red / uncertainty / hold: preserve first evidence, stop, do not claim closure
```

[VERIFIED: `153-CONTEXT.md:9,16-40`; `.github/workflows/ci.yml:3-6,123-160`]

### 1. Prepare and freeze exact identity

- Use the **actual** four-file product allowlist: `package.json`, `package-lock.json`, `test/release-identity.test.mjs`, `CHANGELOG.md`. Agree on `3.22.0` for manifest, lock root, lock `packages[""]`, first release heading, and the test pin **and its message**. `test/wiki-validation-137.test.mjs` is a verification target, not an edit target: it checks the historical `3.17.0` entry, empty `[Unreleased]`, and docs links. Replace the leading `## [3.21.9]` wave-A heading with one consolidated release section; retain older history and `[Unreleased]`, and don't insert links to artifacts that don't yet exist or will move. [VERIFIED: `153-CONTEXT.md:9,19-22,65-70`; `package.json:1-4`; `package-lock.json:1-13`; `test/release-identity.test.mjs:27-54,72-93`; `test/wiki-validation-137.test.mjs:180-238`; `CHANGELOG.md:1-17`]
- Capture phase-entry SHA, milestone anchor (peeled `v3.21.5`, `f326fde1faa547926ad5969b0964067ca6ff9b2f`), and refreshed remote main; don't substitute one for another. Audit phase-entry→candidate for the four-file product allowlist; audit milestone anchor→candidate for dependency/DDL/pin invariants; list **every** remote-main→candidate commit for approval. The research-time `origin/main` was `b96da02d8a269be0b53c1b2661741b6ac4f5bb1b`, local `a352e6db` was 13 commits ahead, and that ahead range had no non-planning diff. Recompute at execution. [VERIFIED: live `git status -sb`, `git rev-parse 'v3.21.5^{commit}'`, `git ls-remote`, `git log` and scoped `git diff`; archived `147-EVIDENCE.md:14-17,45-53`; `153-CONTEXT.md:20-28`]
- Freeze a committed candidate before the qualifying suite. Keep evidence/baseline edits as local work or later local planning commits; push the **explicit frozen SHA** as both main and tag target. Approve exactly the commit range ending at that SHA, and separately disclose any local-only evidence commits excluded. Never tag the measured SHA while pushing a later docs tip, never push a post-proof planning commit to main by habit, and don't claim the archive/audit was shipped in the earlier SHA. [VERIFIED: `153-CONTEXT.md:20-28,35-40`; `AGENTS.md:27-39`; archived `147-04-SUMMARY.md:33-38,58-61`]

### 2. Suite, skip identities, and storage witness

- Run plain `npm test` once, undisturbed, no selectors, retries, changed concurrency or timeout. Capture shell exit, full raw output in owned scratch, actual spec footer, UTC times, SHA, Node version, fixture capacity and non-secret gate environment. Source command is `node --test --test-concurrency=2 --test-timeout=120000 test/*.test.mjs`. Check ≥3371 tests / ≥3339 pass / 0 fail / 0 cancelled / 0 todo and exit 0; compare the skip identity **multiset**, not count only, and amend criterion 1 only after observation. Keep skip/service opt-ins in their normal default-off state. [VERIFIED: `package.json:19-25`; `.planning/ROADMAP.md:178-187`; `153-CONTEXT.md:16-17,26-36`; archived `147-04-PLAN.md:57-73`] [CITED: nodejs.org/docs/latest-v24.x/api/test.html]
- **Usable exact 32-skip baseline:** extract names from the `build` job log of [v3.21.5 run 47521561058](https://github.com/jmaillot/Projects-Studio/actions/runs/47521561058). Research compared that run's **32** explicit `# SKIP` lines with [main run 47576888671](https://github.com/jmaillot/Projects-Studio/actions/runs/47576888671) at the above remote SHA: **33**, and the only added line after removal of timings/prefix was `WAL visibility trace: 147 held-upload replay, fresh-vs-held two-process comparison, N-run driver (D-01/D-02, N=20)`. The latter actual CI `npm test` footer was **3384 / 3351 / 0 / 33**, not the earlier wave-A `3401 / 3368 / 0 / 33` in disposition. This is a retrospective cross-check, **not** the prospective local candidate's verdict. Paste/record actual baseline and measured inventories and their diff in the single evidence file. [VERIFIED: live `gh run view … --job … --log`, sorted extracted names and diff for cited run IDs; `test/wal-visibility-trace.test.mjs:83-93,442-450`; `152-DISPOSITION.md:149-154`]
- Tag evidence for D-89, T2 and storage regressions in the full, unchanged suite rather than inferring they passed from aggregate counts alone. For the ROADMAP storage rerun, use the Phase 152 five-run command/JSONL contract as a **separate**, bounded supplementary subgate immediately after the qualifying suite, with a fresh out-of-tree `GSD_WAL_TRACE_OUT` (default points into Phase 151's historical file) and stop on any red. Check fresh-reader count, rollback negative control, held-snapshot release, and pre-checkpoint ordering independently of process exit. No new diagnosis campaign, checkpoints as a remedy, or upload isolation. [VERIFIED: `.planning/ROADMAP.md:180-182`; `152-DISPOSITION.md:10-42,75-127,149-155`; `test/wal-visibility-trace.test.mjs:83-93,444-469`; `153-CONTEXT.md:26-40`]

### 3. Wiki fence and audited deltas

- Reuse the archived 145 collector's deterministic 66-route manifest and anonymous loopback design: two locales × 31 explicit slug routes (including `/index`), two trailing-slash index aliases, and two localized `/nope-no-such-page` probes. Compare both SHA manifests and statuses (64 HTTP 200, 2 HTTP 404), fetch `arrayBuffer` with manual redirect handling and `accept-encoding: identity`, keep content-type/chrome checks, and capture raw body hashes. Use its immutable pre-change pin `d25fc3fd4a274fd907c421c5518914bf60f5a74a`, or explicitly use the previous shipped `v3.21.5` peeled SHA and document why. Adapt the scratch comparator, not a tracked product script. The archived strict `cmp` of lockfiles rejects even the known version bump: verify semantic lock equality excluding **only** root release-version fields before sharing installed modules, or provision dependencies from the baseline's own lock. `REPLAY=1` only skips the pre-edit active-tree assertion; it does not skip lock, manifest, or body checks. [VERIFIED: archived `145-01-PLAN.md:126-185,193-274`; archived `145-01-SUMMARY.md:62-80`; live version-only lock diff from archived pin to research HEAD; `package-lock.json:1-13`]
- Require exactly one known shell substitution per body: `<div class="wiki-search-results" id="wiki-search-results" aria-live="polite"></div>` → the same literal tag without ` aria-live="polite"`, on the candidate only. Assert occurrence counts and preserve all remaining bytes. Then require **64/64** successful bodies equal; on the two real 404s additionally allow only the Home/Accueil anchor text delta and the exact localized escaped-slug paragraph as independent replacements. Verify both original/candidate fragments before comparison; record 66 shell deltas and two 404 route-specific diffs, and fail on any extra byte, missing expected delta, different status or route. Do not normalize general whitespace, HTML, or arbitrary `aria-live` attributes. [VERIFIED: `.planning/ROADMAP.md:98-103`; `148-02-SUMMARY.md:44-50,63-69`; `src/core/wiki-site.js:319-328`; `server.js:14490-14516,14520-14532`]
- Build fresh assets with `npm run build` as a browser-gate prerequisite, then run `npm run e2e:wiki` (not `--smoke`/`--list`). Expect the runner's `--repeat-each=10 --retries=0 --workers=1` banner and 80/80 by existing evidence; record observed counts. Prebuild's i18n invocation is a build prerequisite, not a replacement for the subsequent explicit hygiene gate. [VERIFIED: `package.json:9-13,22-25`; `e2e/run-wiki.mjs:86-104,186-205,230-238`; `148-02-SUMMARY.md:50-60`]

### 4. Hygiene, constraint evidence, and handoff

- Run `npm run lint`, `npm run format:check`, `npm run i18n:scan`, and attach explicit doc-contract results using existing release-identity and wiki contract tests (plus OIDC docs contract and corpus/route contracts as desired); run with stdlib `node:test`, no new test product files. `.planning` is ignored by Prettier; audit planning Markdown separately. [VERIFIED: `package.json:7-25`; `.prettierignore:1-14`; `test/release-identity.test.mjs:27-54,72-93`; `test/wiki-validation-137.test.mjs:180-241`; `test/oidc-docs.test.mjs:1-26`]
- Record manifest dependency map and complete lock diff after excluding only the two release-version fields; cite the runtime dependency contract for `@office-kit/xlsx`, `pg`, `web-push`. For DDL, inspect milestone diff of SQL/schema and storage entry points, including changed `server.js` (research diff showed only 404 handler hunks), not a blanket assertion that server is unchanged. For pins, compare test/source expressions against the milestone anchor, not stale project prose. **STATE's `data-v 95` is stale relative to the directly-read `assert.equal(v, 96, 'data-v sites')`.** The other directly read assertions are `assert.equal(a, 634, 'data-a sites')`, `assert.equal(r, 64, 'data-r sites')`, `assert.equal(verbs.length, 86, 'a call site moved')`. Record the observed pinned values and unchanged diff; do not repin. [VERIFIED: `test/dependencies.test.mjs:41-65`; `package-lock.json:1-24`; `test/i18n-toast.test.mjs:295-306`; `test/i18n-core-features.test.mjs:165-171`; `.planning/STATE.md:36-40`; live `git diff v3.21.5..HEAD -- server.js`]
- Preserve D-10 required wording, with an explicit qualifier that evidence includes the original CI red/diagnostic instrumentation and **no natural terminal bundle was captured** in Phase 150. Historical red is not a new red gate by itself; recurrence blocks. Watch ledger: keep the groups-config port collision, restore-overwrite lock/outbox observations, upload as **isolated-result-unknown**, and separate Phase 147 WAL environmental watch. Close only quiet transient watches as environment-class, without claiming fixes, and carry forward recurrence routing; the upload gap remains a named next-milestone watch. Use 40 faithful replays (44 rows incl. 4 controls) plus five Phase 152 controls, not Phase 151's internally inconsistent ×64 reference. [VERIFIED: `153-CONTEXT.md:26-40`; `152-DISPOSITION.md:55-67,75-127,149-155`; `D89-EVIDENCE.md:3-14,57-68`; `151-WAL-TRACE-FINDING.md:78-85,88-101,108-115`]

### 5. Checkpoint, atomic push and remote verification

- Checkpoint is `type="checkpoint:decision" gate="blocking-human"`, with explicit approve/executor-publishes or hold; present SHA, tag, tag intent, refreshed remote tip, full push commit list, local-to-candidate and remote-to-candidate non-planning summaries, required jobs, and GHCR side effects. After approval, re-fetch/read remote main, verify ancestor and approved range, clean candidate bytes, tag locally and remotely unused, then annotate and push both explicit refs with `--atomic` (no force and no separate fallback pushes). `ls-remote --exit-code` only means no match on status `2`, not arbitrary nonzero; inspect both remote refs after an ambiguous push rather than replaying the write. [VERIFIED: `153-CONTEXT.md:19-28`; `AGENTS.md:12-39`; archived `147-04-PLAN.md:77-117`] [CITED: git-scm.com/docs/git-push; git-scm.com/docs/git-ls-remote]
- Both runs: require `event=push`, matching `headSha`, ref (`main` and `v3.22`), terminal success, and success for `build`, `e2e`, `wiki-fence`, `docker-build`; require tag `docker-publish` success, main `docker-publish` skipped by design. Record run URL, attempt, job results, and `Wait for /api/health, then assert the served French catalogue chunk` successful with `contains the French catalogue marker` from each `docker-build` log. The last coordinated same-SHA pair at `55e6289637e8cf9129666294767f69ce5e0696c5` actually diverged (main failure / tag success), demonstrating why both records matter. Don't use reruns, an unrelated latest green, or the other ref to mask a failure. [VERIFIED: `.github/workflows/ci.yml:3-7,13-65,73-127`; `153-CONTEXT.md:25-28`; live `gh run list` for [main 47573795758](https://github.com/jmaillot/Projects-Studio/actions/runs/47573795758) and [tag 47573795731](https://github.com/jmaillot/Projects-Studio/actions/runs/47573795731)] [CITED: cli.github.com/manual/gh_run_list; cli.github.com/manual/gh_run_view]
- **Publication is not contingent on all jobs.** `docker-publish` declares only `needs: docker-build`; a successful tag publish may update GHCR while `build`/tests or main CI fail. This occurred on the prior minor-tag run: `docker-publish success`, `build failure`. Hold **before push** for any known red; if red appears **after** the authorized atomic push, hold closure, preserve logs, disclose any already-published refs/digest and escalate. No unilateral cleanup, rerun, force or repoint. A CI-before-GHCR guarantee is not provided by the authorized workflow/scope. [VERIFIED: `.github/workflows/ci.yml:123-130`; live `gh run view 47320635049 --json jobs`; `153-CONTEXT.md:25-28`; `AGENTS.md:37-39`]
- **GHCR evidence:** the current metadata rules are `type=semver,pattern={{version}}`, `type=semver,pattern={{major}}.{{minor}}`, and raw `latest`. The actual prior `v3.21` publication log positively falsifies assuming two-component tags yield semver aliases: `##[warning]v3.21 is not a valid semver. More info: https://semver.org/` twice and `DOCKER_METADATA_OUTPUT_TAGS: ghcr.io/jmaillot/projects-studio:latest`. Expect the analogous behavior and read the actual `v3.22` job outputs rather than assert `:3.22` or `:3.22.0` exists. Match the published manifest/index digest from the exact tag job against a registry inspect by digest and match `org.opencontainers.image.revision` to candidate. Record observed tags and immutable `ghcr.io/jmaillot/projects-studio@sha256:…`; inspect `:latest` at publication time as a mutable pointer, not long-lived proof. [VERIFIED: `.github/workflows/ci.yml:123-160`; [historical tag run 47320635049](https://github.com/jmaillot/Projects-Studio/actions/runs/47320635049), job `144999281183` log; live read-only `docker buildx imagetools inspect` on existing `:3.21.9` returned manifest index and OCI revision matching its Git tag] [CITED: github.com/docker/metadata-action/blob/v5/README.md; github.com/docker/buildx/blob/master/docs/reference/buildx_imagetools_inspect.md]

## Don't Hand-Roll

| Problem | Use instead |
|---|---|
| Suite discovery and flaky sampling | Existing plain `npm test`; no wrapper flags, alternate default glob, filtering or retries. [VERIFIED: `package.json:19-25`; `153-CONTEXT.md:16-17,26-36`] |
| Browser staging and timing | Existing `npm run e2e:wiki`; no replacement server, DOM mock, manual repeat loop, or app source edit. [VERIFIED: `e2e/run-wiki.mjs:5-34,86-104`; `e2e/wiki.playwright.config.mjs:58-72`] |
| Corpus collection and storage validation | Reuse 145 anonymous manifest/byte collector and 152 WAL JSONL row contract. Only tailor the comparator's explicit deltas, not render semantics. [VERIFIED: archived `145-01-PLAN.md:193-274`; `152-DISPOSITION.md:10-38`] |
| External release scripting | Use native Git atomic push, GH CLI exact-run lookup and registry inspect; do not introduce a release bot, second tag or workflow edit. [VERIFIED: `153-CONTEXT.md:9,19-28`; `.github/workflows/ci.yml:123-160`] [CITED: git-scm.com/docs/git-push; cli.github.com/manual/gh_run_view] |

## Common Pitfalls

- **Two different SHAs:** The old precedent's non-planning equality was insufficient; `measured SHA = pushed main SHA = peeled annotated tag SHA = both CI headSha = OCI revision` is the Phase 153 invariant. [VERIFIED: `153-CONTEXT.md:19-28`; archived `147-04-SUMMARY.md:33-38,58-61`]
- **Silent skip trade:** A footer at 33 is not proof. Compare the exact baseline name multiset, with only the named WAL addition accepted and any removed skip explicitly evidenced; a missing/renamed case is not an improvement by default. [VERIFIED: `153-CONTEXT.md:16-17`; `152-DISPOSITION.md:149-154`; live comparisons of runs `47521561058` and `47576888671`]
- **Evidence gets lost or claims too much:** Record per-gate command, SHA, times, raw exit and result before moving onward; keep sanitized excerpts, skip names and hashes in the durable ledger; preserve first red, don't rewrite historical controls or promise a post-publication artifact before it exists. [VERIFIED: `153-CONTEXT.md:26-40`; `152-DISPOSITION.md:13-24,90-127`; archived `147-EVIDENCE.md:12-35`]
- **Capacity and stale artifacts:** Preflight disk bytes/inodes, loopback ports, owned temp dirs and idle environment before the suite; stop rather than sweep shared fixtures or reuse stale web/build artifacts. [VERIFIED: `.planning/STATE.md:106-111`; `e2e/run-wiki.mjs:24-29,186-205`; `e2e/wiki.playwright.config.mjs:34-35,58-72`; `test/wal-visibility-trace.test.mjs:444-450`]

## Code Examples

Read-only lookups for an approved/published candidate. Compare exact JSON fields before selecting IDs. For historical or local `spec` output with the shown glyph and suffix, strip only log prefix/timing; verify extracted count equals the actual summary and retain originals. Adapt parsing to observed reporter format, not case names. [VERIFIED: archived `147-04-PLAN.md:104-117`; live log probes on runs `47521561058`, `47576888671`; `.github/workflows/ci.yml:1-6`] [CITED: cli.github.com/manual/gh_run_list; cli.github.com/manual/gh_run_view; nodejs.org/docs/latest-v24.x/api/test.html]

```bash
gh run list --repo jmaillot/Projects-Studio --workflow ci.yml --commit "$candidate" --event push \
  --json databaseId,attempt,headSha,headBranch,event,status,conclusion,url
gh run view "$run" --repo jmaillot/Projects-Studio --json attempt,headSha,headBranch,status,conclusion,jobs,url
gh run view "$run" --repo jmaillot/Projects-Studio --job "$job" --log
sed -nE 's/.*﹣ (.+) \([0-9.]+ms\) # SKIP$/\1/p' "$log" | LC_ALL=C sort
```

After explicit approval and successful preflight, use one atomic ref update with the approved SHA (illustrative plan command, not run in research). [VERIFIED: `AGENTS.md:27-36`; `153-CONTEXT.md:19-28`] [CITED: git-scm.com/docs/git-push; git-scm.com/docs/git-ls-remote]

```bash
git tag -a v3.22 -m "$release_summary" "$candidate"
git push --atomic origin "$candidate:refs/heads/main" refs/tags/v3.22:refs/tags/v3.22
git ls-remote origin refs/heads/main refs/tags/v3.22 'refs/tags/v3.22^{}'
```

## State of the Art

| Do not carry forward | Phase 153 approach |
|---|---|
| 147's measured/tagged SHA differing from a docs-only main tip; green tag plus retained red main | Identical main/tag SHA and both exact runs green, with no masking. [VERIFIED: archived `147-04-SUMMARY.md:33-38,58-61`; `153-CONTEXT.md:25-28`] |
| 145 raw equality across all 66 routes | Strict per-route HTTP/byte check minus the exact sanctioned shell and two 404 deltas. [VERIFIED: archived `145-01-SUMMARY.md:62-80`; `.planning/ROADMAP.md:98-103`] |
| Historical literal ceiling of 32 | Measure identities, one explicit WAL exception, no new generic slack. [VERIFIED: `153-CONTEXT.md:16-17`; `152-DISPOSITION.md:149-153`] |

## Assumptions Log

No training-only claim needed. The prospective release SHA, exact local result, CI and registry evidence are intentionally pending, not inferred from historical checks. [VERIFIED: `153-CONTEXT.md:19-36`]

## Open Questions (RESOLVED)

1. **(RESOLVED) Does an immutable GHCR digest satisfy publication without a version-named alias?** D-02 locks `v3.22`, Phase 153 forbids workflow/product changes beyond the bump set, and the existing workflow published only `latest` for historical `v3.21`. Present “Git tag + GHCR digest, likely `latest` only” in the owner checkpoint. If a version-named image alias is independently required, hold and escalate scope **before** push; don't change tag or workflow silently. [VERIFIED: `153-CONTEXT.md:9,19-28`; `.github/workflows/ci.yml:141-160`; run `47320635049` publish log]
2. **(RESOLVED) Where does post-proof documentation land?** Put measured baseline, CI links and disposition updates in local planning commits/evidence and carry them forward. A remote evidence-only update would require its own release tag and would no longer be the published candidate. Don't let automation push or retag to synchronize phase status. [VERIFIED: `AGENTS.md:3-12,27-39`; `153-CONTEXT.md:20-40`; archived `147-04-PLAN.md:82,104-118`]

## Environment Availability

| Dependency | Research observation | Execution fallback |
|---|---|---|
| Node/npm, installed project tooling, Chromium | Available; Node `v24.21.0`, npm `11.19.0`, cached Chromium v1255 / headless shell / ffmpeg seen via dry-run and filesystem. [VERIFIED: live CLI and cache probes; `.nvmrc:1-1`] | Recheck binaries and use existing pinned setup, not new dependencies. [VERIFIED: `.github/workflows/ci.yml:57-65`] |
| Git / GitHub CLI / origin | Installed, auth/read worked; `git ls-remote --exit-code origin refs/tags/v3.22` returned `2` (no matching ref at probe), not a reservation. [VERIFIED: live Git/gh probes] [CITED: git-scm.com/docs/git-ls-remote] | Recheck tag and fast-forward immediately pre-push. [VERIFIED: `153-CONTEXT.md:19-28`; `AGENTS.md:24-31`] |
| Docker / public GHCR inspection | Docker daemon `29.9.3`; existing released image digest and revision readable via `buildx imagetools inspect`. [VERIFIED: live CLI/registry probes] | Unavailable exact digest evidence leaves closure open. [VERIFIED: `.planning/ROADMAP.md:186-187`; `153-CONTEXT.md:25-28`] |
| Temp fixture capacity | `/tmp` ~4.2 GiB and 913159 free inodes at probe. [VERIFIED: live `df -h /tmp`, `df -i /tmp`] | Recheck actual owned scratch mount before execution; no blanket cleanup or changed suite defaults. [VERIFIED: `.planning/STATE.md:106-111`; `test/wal-visibility-trace.test.mjs:444-450`] |

## Validation Architecture

| Layer | Artifact / command | Acceptance |
|---|---|---|
| Prep / fast check | `node --test test/release-identity.test.mjs` | Exact version surfaces and CHANGELOG links. [VERIFIED: `test/release-identity.test.mjs:27-54,72-93`] |
| Integration / FLK-01, FLK-02, STO-02 | Plain `npm test` | Once on frozen SHA, baseline thresholds, skip diff, named case evidence; zero masking. D-89 not fixed. [VERIFIED: `package.json:19-25`; `.planning/ROADMAP.md:178-187`; `153-CONTEXT.md:16-36`; `152-DISPOSITION.md:75-114`] |
| Storage / STO-01 | Separate bounded Phase 152 opt-in witness | Five JSONL controls + preserved historic refutation, no writes to old artifacts and no modified suite skip inventory. [VERIFIED: `152-DISPOSITION.md:10-42,55-67,149-154`; `test/wal-visibility-trace.test.mjs:83-93`] |
| Wiki / WUX-01, WUX-02 | Archived collector adapted in scratch, then `npm run build` and `npm run e2e:wiki` | 64 successes byte-equal after exact attribute reversal; 2 audited 404s; 10× zero retry. [VERIFIED: archived `145-01-PLAN.md:193-274`; `.planning/ROADMAP.md:98-103`; `e2e/run-wiki.mjs:99-104,198-205`; `package.json:9-13,22-25`] |
| Hygiene and release | Existing CLI/check files; human decision; remote runs and registry | All greens recorded serially in `153-EVIDENCE.md`; no auto-release, no completion before evidence. [VERIFIED: `153-CONTEXT.md:24-40`; `.github/workflows/ci.yml:13-26,73-160`] |

**Sampling:** targeted version test can run at candidate prep; the qualifying full suite and browser gate run once in the ordered phase gate, not as hidden repeated per-commit checks. The earlier full-suite precedent took 529 s; allocate sufficient timeout without changing the suite's own deadline. **Wave 0 gaps:** no new framework or committed test required; executor must prepare the scratch byte comparator and retrieve the historical skip inventory. [VERIFIED: archived `147-EVIDENCE.md:12-35`; archived `145-01-PLAN.md:126-146`; `153-CONTEXT.md:9,35-36`]

## Security Domain

| Applicable ASVS 5.0 lens | Release-specific control |
|---|---|
| V8 Authorization | Explicit human approval scoped to immutable SHA/ref pair; no premature remote writes. [CITED: github.com/OWASP/ASVS/blob/v5.0.0/5.0/en/0x17-V8-Authorization.md] [VERIFIED: `153-CONTEXT.md:24-28`] |
| V13 Configuration | Use existing workflow permissions and staged sandbox environment; no secrets added to commits or evidence. [CITED: github.com/OWASP/ASVS/blob/v5.0.0/5.0/en/0x22-V13-Configuration.md] [VERIFIED: `.github/workflows/ci.yml:9-10,123-139`; `e2e/run-wiki.mjs:211-231`] |
| V16 Security Logging and Error Handling | Preserve red run IDs and sanitized diagnostic bundles, not ambient credentials or raw secrets. [CITED: github.com/OWASP/ASVS/blob/v5.0.0/5.0/en/0x25-V16-Security-Logging-and-Error-Handling.md] [VERIFIED: `152-DISPOSITION.md:79-114`; `153-CONTEXT.md:25-36`] |

**Threats to model:** unauthorized publication (elevation → owner approval + fresh ref compare); result substitution (tampering/spoofing → exact-SHA run/ref/digest chain); CI logs or HTML treated as instructions (untrusted data → parse/compare only; quote bounded snippets); irrelevant credentials leaking into local fixture jobs (disclosure → curated environments and sanitized evidence). Existing application authentication/authorization and persistence are regression targets, not new surfaces. [VERIFIED: archived `147-04-PLAN.md:123-132`; `153-CONTEXT.md:9,24-36`; `e2e/run-wiki.mjs:211-231`; `152-DISPOSITION.md:79-114`]

## Sources and Metadata

- **Primary repository evidence:** direct reads of `153-CONTEXT.md`, `REQUIREMENTS.md`, `ROADMAP.md`, `STATE.md`, `PROJECT.md`, `AGENTS.md`, 147-04 plan/summary/evidence, archived 145 render collector, Phase 148 carve-out, D-89 evidence, Phase 151 finding, Phase 152 disposition, release tests and current workflow; read-only exact CI job and GHCR probes linked above. The research run did not execute the final local battery or publish anything.
- **Official docs via Context7:** `/websites/git-scm` (atomic push, ref probe), `/websites/cli_github_manual` (exact run lookup/logs), `/docker/metadata-action` v5 (semver rules), `/docker/buildx` (manifest/image inspect), `/websites/nodejs_latest-v24_x_api` (reporter format), `/npm/cli` v11 (version command). Also GitHub Actions workflow branch/tag filters and official OWASP ASVS v5 chapter index.
- **Confidence:** HIGH on actual repository constraints, version pin, historical skip comparison and demonstrated earlier publication behavior; MEDIUM on exactly which GHCR aliases will be observed prospectively until the approved run publishes. Research date 2026-12-06; recheck all live observations at execution, not from this snapshot.
