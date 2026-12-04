# Architecture Patterns — v3.21 Stabilization & Debt Clearing (Integration Map)

**Domain:** Stabilization milestone — four carried-debt items wired against the existing architecture (no new features)
**Researched:** 2026-12-04 (milestone-start research, code-read verified — every claim traced to the working tree at `099dadb4`)
**Mode:** Architecture (integration focus: integration points, new vs modified components, data flow, build order)
**Confidence:** HIGH for all code mappings (each verified by read/grep/run). One scope-changing finding verified live: **the lint/format gate debt is already discharged** — see §D.

---

## Recommended Architecture (the milestone, mapped)

All four items are **localized, mutually disjoint fixes** — no new components, no DDL, no dependency changes, no data-flow changes outside the client bundle. The existing architecture absorbs each one as a modification to an already-existing seam:

| # | Debt item | Component touched | New or Modified | Data-flow change |
|---|-----------|-------------------|-----------------|------------------|
| A | Wiki: dead `switcherTarget` | `src/core/wiki-site.js` export + `server.js:14641` call site + 3 test files | **Modified** (dedupe or delete) | None — render output byte-identical either way |
| B | Wiki: search empty state + 404 breadcrumb anchor | `src/wiki/search.js` (client), `src/core/wiki-site.js:200–337` (server render), `src/wiki/wiki.css` | **Modified** | None (pure render) |
| C | Wiki: Playwright fence | `e2e/wiki.spec.mjs` (**new file** only) | **NEW** (test-only) | None |
| D | OIDC: inert `api.oidcMode` getter | `src/core/api.js:34/:165/:243` + the 137 grep-fence artifact | **Modified** (client-side removal recommended) | Removes one unused client ingest; server wire field stays |
| E | CI flakes ×3 | `package.json` test script (one env var) or per-test waits | **Modified** (env/test-only) | None |
| F | Lint/format gates | — | **VERIFY-ONLY** (already green — see §D) | None |

---

## §A — Wiki: dead `switcherTarget` (ground truth verified)

**The two sources of truth, confirmed live:**

1. **The dead export:** `src/core/wiki-site.js:76–81` — `export function switcherTarget(slug, fromLang, pagesOtherLang)`. Imported and unit-tested in `test/wiki-i18n.test.mjs` (13 tests, lines 14/36–52/152/180/203/217) and `test/wiki-phase-gate.test.mjs:35/:220`. **`server.js` does NOT import it** (grep: zero hits in server.js).
2. **The live inline predicate:** `server.js:14641` — inside the wiki route's `renderPage` call:
   ```js
   langSwitchTarget: otherPages[resolved.slug] ? resolved.slug : null,
   ```
   This is the byte-equivalent of `switcherTarget(resolved.slug, lang, otherPages)` minus the `/wiki/{other}/` prefix `switcherTarget` builds (renderPage only wants the slug, see `wiki-site.js:208–209`).

**Integration options (plan-time pick, one line each):**

- **Option 1 — dedupe (recommended):** have `server.js` import `switcherTarget` from wiki-site.js and change the call site to strip the prefix, OR change `switcherTarget`'s contract to return the slug-or-null (matching what renderPage actually consumes — the `/wiki/.../` prefix it builds today is dead weight; only the truthiness is used). Single source of truth for the locked "missing slug → disabled" rule; the 13 unit tests keep pinning behavior (retitle if the contract changes to slug-or-null). Zero render diff.
- **Option 2 — delete:** remove the export + its tests, annotate the inline predicate as the sole owner. Smaller diff, but loses the corpus-wide pairing fence the tests provide (they run `switcherTarget` over the full EN↔FR corpus at wiki-i18n:152/180/203).

**Recommendation: Option 1 with a slug-or-null contract** — it collapses the duplication AND keeps the corpus-wide fence, which is exactly the coverage the new Playwright fence (§C) will complement.

**Tests touched:** `test/wiki-i18n.test.mjs` (contract retitle), `test/wiki-phase-gate.test.mjs:220` (corpus fence — keeps passing, it consumes the return truthily).

## §B — Wiki: search empty state + 404 breadcrumb anchor

**Search empty state (client, `src/wiki/search.js:134–160`):** `render()` (line ~137) clears `resultsEl.textContent` and appends one anchor per hit; a zero-hit query renders **nothing** — no feedback. `onInput` (~line 158) only special-cases the *empty query* (clears), not *no results*. Fix is entirely inside `render()`: append a `createElement/textContent` empty-state node (T-135-06 discipline — never innerHTML) when `results.length === 0` and the query is non-empty. Locale question: the wiki chrome is intentionally NOT on `src/locales` (hardcoded per-language dict in `wiki-site.js`, 135-05 "NOT src/locales imports" precedent) — the empty-state label belongs in the same per-language chrome dict (`labels` in wiki-site.js) passed through `initSearch`, **not** as a new locale key (would trip `i18n:scan` + the ×5 parity gate for a wiki-only string). New key budget: 2 (en + fr dicts).

**404 breadcrumb anchor (server render, `src/core/wiki-site.js:200–337`):** confirmed live at :205–206 —
```js
const sectionLabel = sectionId ? labels[sectionId] || sectionId : '';
const sectionHome = sectionId ? '/wiki/' + lang + '/' : '/wiki/' + lang + '/';
```
`sectionHome` is the same either way, but when `sectionId` is null (the 404 path — `wikiNotFoundPage` at server.js:14486 passes `slug: ''`, no section), `sectionLabel` is `''`, producing `<a href="/wiki/en/"></a>` — a focusable, empty, mislabeled anchor. Fix: when `sectionId` is absent render the anchor with the dict's home label (dicts already carry `labels.home` — "Accueil"/"Home" per the 135-05 glossary pin) or emit a plain `<span>`; pick one, pin it in `test/wiki-i18n.test.mjs` (the rendered-chrome assertions live there, e.g. :217's `langSwitchTarget` row).

**`server.js` impact:** none — `wikiNotFoundPage` (:14486) already passes what renderPage needs; the fix is inside renderPage's markup assembly.

## §C — Wiki: Playwright fence (the only new file)

**How existing Chromium tests boot the server (the pattern to follow — verified):**

- `e2e/playwright.config.mjs`: one `webServer` = `node e2e/server.mjs`, readiness via `${BASE_URL}/api/health`, port 4317 (`E2E_PORT`), `workers: 1` in CI, `retries: 1` in CI, trace retain-on-failure, SIGTERM graceful shutdown so the wrapper's temp-dir cleanup runs.
- `e2e/server.mjs`: `mkdtempSync(os.tmpdir(), 'projects-e2e-')` DATA_DIR, `SEED_DATA=false`, dist staleness guard (sha256 manifest stamp, fail-closed D-05), port 4317, cleanup on stop.
- Specs live flat in `e2e/*.spec.mjs`; `demo-locale.spec.mjs` is excluded via `testIgnore` (config:19–23) — a new wiki spec needs **no config edit** unless it should also be excluded.

**Why the wiki needs zero harness work:** `/wiki/*` is public (owner decision, server.js:14519 comment) — no auth, no fixture accounts, no signup needed. The corpus is the repo's own `docs/wiki/{en,fr}/*.md`, served from disk with mtime cache (`wikiCache`, server.js:14422) — a spec can assert real corpus content, not seeded content. One spec file (`e2e/wiki.spec.mjs`) covers the milestone's fence requirements:

- home redirect by Accept-Language (server.js:14528–14534 ordering, LOCKED)
- language switcher maps the same slug both directions — the HTTP-level observation WIKI-09's node:test fence could never make (`135-VALIDATION.md:74` marks exactly this gap: "the *live server's* switcher wiring was only mirrored in tests, never observed over HTTP")
- search: type a real term → hits render; type a garbage term → **the new empty state renders** (asserts §B's fix live)
- 404: unknown slug → the not-found page renders with a **non-empty, labeled** breadcrumb anchor (asserts §B's fix live)
- breadcrumb anchor for a sectioned page names the section

**Do NOT:** spin a second server, add a second Playwright project, or touch the chunk gate (v2.3 D-04 discipline). The wiki is static server-rendered output — no locale patching, no `networkidle`, plain `goto` + text assertions fit the house style (no sleeps, semantic waits only).

## §D — OIDC: inert `api.oidcMode` getter (verified ground truth)

**Definition census (grep-verified):**
- `src/core/api.js:34` — `oidcMode: null` state default
- `src/core/api.js:165–167` — `get oidcMode() { return state.oidcMode; }`
- `src/core/api.js:243` — strict-gate ingest from `/api/config`
- `server.js:7180` — emission: `oidcMode: OIDC.enabled ? OIDC.config.mode : null` (boot-frozen, D-130-9)
- Consumers: **none.** `src/pages/auth.js:92` carries the standing owner-ruling comment ("mode disclosure lives in the boot log and DEPLOY.md only. The /api/config oidcMode field stays (boot-frozen enum, tested)").
- Test pins: `test/oidc-sso.test.mjs:932–954` pins the **server** emission (present, enum-or-null, no credential field). The 137 SSO audit (`137-SSO-AUDIT.md:43–53`) records the 5 `src/` hits and asserts "no render path reads `api.oidcMode`".

**Decision guidance against the v3.16/v3.18 architecture:**

- **The server wire field must stay.** It is boot-frozen, test-pinned (:932–954), doc-pinned (DEPLOY.md + wiki EN/FR via oidc-docs gates), and — critically — it is the *template* `oidcIdp` (v3.18, server.js:6882) was explicitly built to mirror. Removing it would orphan the pin family and break the doc-contract tests.
- **The client-side getter should be removed, not wired.** The owner ruling (137-CONTEXT: "no UI consumer and none may be created") closes the wire-up path; v3.18 shipped the actual UI disclosure consumers wanted (`oidcIdp` driving `ssoBtn()`, which **is** read by auth.js). `api.oidcMode` is now strictly redundant with `api.oidcIdp` for any future client need (mode ≠ needed for markup; IdP is). Removal = delete the 3 api.js lines; the getter's removal *strengthens* the 137 fence rather than fighting it — but the 137-SSO-AUDIT artifact's hit-count evidence (`11/2/45/1/1` EN, grep output listing 5 hits) becomes stale and needs an annotate-not-rewrite bracket (house discipline), and `137-VERIFICATION.md` command-2 reproducibility note likewise.
- **Zero locale, zero i18n-oracle risk** — removal only; no new keys anywhere.

**Anti-pattern to avoid:** "wire it up" via a mode-aware hint — that exact UI was removed at owner request in v3.16 (52a5c81b); re-adding it re-litigates a closed ruling.

## §E — CI flakes ×3 (mechanics verified)

**Shared-server/tmpdir mechanics (the root cause channel):**
- Every node:test suite spawns its own real `server.js` via `test/helpers/server.mjs:50` — `fs.mkdtempSync(path.join(os.tmpdir(), 'projects-test-'))` → each suite's SQLite DB + backups live under **`os.tmpdir()`**.
- The runner is `node --test --test-concurrency=2` (package.json:20) → **two suites in parallel**, each with its own spawned server, all writing to the same tmpdir.
- The e2e wrapper does the same (`e2e/server.mjs`: `mkdtemp(os.tmpdir(), 'projects-e2e-')`).
- **Grep verified: zero occurrences of `TMPDIR` or `/dev/shm` anywhere in test/ or CI** — the `TMPDIR=/dev/shm` option has never been wired; it is pure env, and because both harnesses read `os.tmpdir()`, setting `TMPDIR=/dev/shm` on the `npm test` command (package.json script or CI step env) redirects **every** suite's DATA_DIR at once. No code change. Caveat to verify at plan time: /dev/shm capacity (CI runners give 64MB in docker; GitHub ubuntu-latest gives ~32GB free — fine for hundreds of small SQLite DBs; the docker smoke does not run tests so it is unaffected).

**The three flake sites (verified):**
1. **group-mappings PATCH ladder** — `test/group-mappings-api.test.mjs:416` (401/403 cross-origin/operator ladder) and `:440` (throttle-before-gate: 5×403 then the 6th must be 429, key `group-mapping-edit`). Both boot a fresh server per test (`startServer({})`); the 429 test depends on the throttle counter being fresh **for that suite's server** — cross-suite port/tmp contention is the suspected channel; also the throttle window's clock (server-side fixed-now?) vs test pacing.
2. **tfa-multi-factor T2** — `test/tfa-multi-factor.test.mjs:101` — "the same code is refused on replay — the per-factor last_step guard (D-10)". Replay-guard semantics are step-window based; the flake signature (from `tfa-security-email.test.mjs:85` comment, which copied the pattern) suggests the TOTP `step` boundary: a code generated near a 30s window edge can land in the *next* step between the first auth and the replay, making the replay legitimately succeed. Fix direction: inject/pin the TOTP timestamp (time-machine pins exist — `test/helpers/time-machine-pins.mjs`) rather than widen the assertion.
3. **backup-scheduler overlap** — `test/backup-scheduler.test.mjs:190–214` — already hardened twice (v3.12 TS-01 60s wall-clock deadline; v3.13 SF-03 accepts `failed|skipped_overlap`). The residual race is the manual-run reaching an active stage before the sweep polls it (25ms poll loop against real scheduler timing). Remaining options: /dev/shm removes disk-latency noise (cheapest first), or a deterministic scheduler seam (inject the pass trigger — larger, only if /dev/shm doesn't clear it).

**Integration shape:** try the env fix first (`TMPDIR=/dev/shm` on `npm test` in package.json + a `.github/workflows/ci.yml` no-change — the workflow just runs `npm test`), re-run the three suites ×20 isolated (R-16/Phase-119 reproduction discipline), and only escalate to per-test determinism (time-machine pin for T2, scheduler seam for overlap) where the env fix doesn't clear the evidence. CI yml itself likely needs **no edit**.

## §F — Lint/format gates: ALREADY GREEN (scope-changing finding, verified live)

**Verified 2026-12-04 on `099dadb4`:**
- `npx eslint .` → **exit 0**, zero output (error set is empty; `eslint.config.js` flat config untouched)
- `npm run format:check` → **all files pass**
- `npm run lint` → exit 0
- CI: the two most recent `CI` runs (`47335805581` on 2026-12-04, and the v3.20-era run) are **`completed success`** — the workflow's `npm run lint` + `npm run format:check` steps passed in CI.

**Explanation:** v3.20's executor fixed the last eslint error in-scope (`a562c8ce fix(144): lint — drop dead node binding…`) and the v3.21.1 format-fix release closed the prettier gap (`d25fc3fd style(144): prettier…`). The "16 errors / 10 files" census from v3.17's MILESTONES.md note is historical.

**Integration consequence:** this milestone item collapses from "fix the error set" to a **verify-and-record task**: run both gates at milestone start (evidence in the phase artifact), correct the carried-debt wording in PROJECT.md/CHANGELOG (annotate-not-rewrite), and confirm the gates' CI history. No eslint.config.js change, no error-class work. **Budget impact: the lint phase likely shrinks to near-zero — do not plan a multi-plan phase for it.**

---

## Patterns to Follow

### Pattern 1: Annotate-not-rewrite for stale evidence
The 137-SSO-AUDIT grep counts and PROJECT.md's carried-debt bullets become factually stale by this milestone's own fixes (oidcMode removal, lint green). House rule: bracketed `[v3.21: …]` annotations beside originals, never silent rewrites (v3.8/v3.13 precedent).

### Pattern 2: Determinism before tolerance
v3.12/v3.13 discipline: fix the *cause* (injected time, env) before widening assertions; when a behavior genuinely has two valid outcomes (skipped_overlap|failed), accept both but pin never-silent. T2 is a candidate for a time-machine pin, not an assertion loosening.

### Pattern 3: Reproduce ×20 before declaring dead
R-16/Phase-119 rule — each flake fix closes only with an isolated ×20 green reproduction (or documents the real cause in red).

### Pattern 4: The e2e suite extends, never forks
One new spec file in the existing flat `e2e/` directory, sharing the single `webServer`; no second config, no second project, no harness edits (the public wiki needs none).

## Anti-Patterns to Avoid

- **Deleting the `/api/config` `oidcMode` server field** — it is test-pinned, doc-pinned, and the structural template for `oidcIdp`; only the client getter dies.
- **Adding the wiki search empty-state label to `src/locales`** — wiki chrome is deliberately off the locale registry (135-05); a new key trips `i18n:scan` and the ×5 parity gate for a wiki-only string.
- **Wiring a mode-aware UI hint from `api.oidcMode`** — re-litigates the closed v3.16 owner ruling (52a5c81b).
- **Widening T2's replay assertion to "either status"** — masks a real step-boundary determinism bug; pin time instead.
- **Re-running `prettier --write` repo-wide "while we're here"** — the tree is clean; a reformat diff would violate zero-behavior-change review discipline for no gain.

## Scalability / risk notes

| Concern | Assessment |
|---|---|
| Suite baseline (3368 / 0 fail / 32 skipped) | LOW risk — all items are removals, render-identical dedupes, or additive tests. Baseline count shifts only by deleted switcherTarget unit rows (contract-dependent) and added e2e specs (e2e counts are tracked separately). |
| TMPDIR=/dev/shm | MEDIUM confidence it clears all three flakes — it is an *environment* hypothesis; must be proven by the ×20 protocol before being declared the fix. |
| switcherTarget contract change | MEDIUM — touching a test-pinned export; wiki-i18n's 13 rows are the blast radius, all client-visible behavior unchanged. |
| Lint item | Already done — verified. Risk is only stale documentation claiming otherwise. |

---

## Suggested Build Order (dependency-respecting)

All items are file-disjoint; the only true dependency is **§B before §C** (the Playwright fence should fence the *fixed* empty state and breadcrumb, not the buggy ones).

1. **Phase 1 — Wiki client/render debt (§A + §B together, same file cluster).**
   `src/core/wiki-site.js` (switcher dedupe + breadcrumb), `src/wiki/search.js` + `src/wiki/wiki.css` (empty state), `server.js:14641` (one line), `test/wiki-i18n.test.mjs` / `test/wiki-phase-gate.test.mjs`. One phase because both render fixes and the dedupe land in the same render-pipeline tests; chrome-dict labels (en+fr) ride along.
2. **Phase 2 — Playwright wiki fence (§C). Depends on Phase 1.**
   New `e2e/wiki.spec.mjs` only. Fences: redirect ordering, switcher over HTTP, search + empty state, 404 breadcrumb. Run under the existing config; e2e baseline grows by the new spec.
3. **Phase 3 — `api.oidcMode` client removal (§D). Independent of 1–2.**
   `src/core/api.js` 3-line removal + 137-audit annotation. Could run parallel with Phase 1 (disjoint files) if the roadmap wants waves; sequential is house-safe.
4. **Phase 4 — CI flake stabilization (§E). Independent of all; last for evidence reasons.**
   Wire `TMPDIR=/dev/shm` on `npm test`, then ×20-reproduce each of the three suites; escalate to the T2 time-pin / scheduler seam only where /dev/shm doesn't clear the evidence. Last because its evidence run needs the suite otherwise undisturbed, and its conclusion (which flakes were environmental) is the milestone's closing record.
5. **Verify-and-record: lint/format gates (§F).** Not a phase — one verification task folded into Phase 4 (or the milestone-close housekeeping): run both gates, capture evidence, annotate the stale debt wording in PROJECT.md/MILESTONES.md.

**Wave shape:** Phases 1 → 2 strictly sequential (fence fences fixes). Phase 3 parallel-safe with Phase 1 (disjoint: api.js vs wiki files) — checker-confirm disjointness. Phase 4 strictly last. Estimated 3 phases + one folded verification task; the milestone is small by design.
