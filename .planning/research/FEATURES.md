# Feature Research — v3.21 "Stabilization & Debt Clearing"

**Domain:** Stabilization milestone on an existing self-hosted, zero-dependency PM workspace (Projects Studio)
**Researched:** 2026-12-04
**Confidence:** HIGH (grounded in codebase evidence + project's own established precedents v3.10/v3.12/v3.14)

## Critical Pre-Flight Finding

**The lint/format gates may already be green.** On the current working tree:
- `npm run lint` (eslint 10, `eslint .`) exits **0 with zero output**
- `npx prettier --check .` reports **"All matched files use Prettier code style!"**
- CI (`.github/workflows/ci.yml:23-24`) runs exactly `npm run lint` then `npm run format:check` — the same commands.

The "16 errors / 10 files" record comes from the v3.17 milestone audit (red *at v3.16*). Either a later commit already fixed them silently, or CI fails for a different reason (node version, cache, a different working tree). **Phase 1 of the lint work must be: reproduce the CI failure or declare the debt already cleared.** Do not plan a "fix 16 eslint errors" phase sight-unseen.

## Feature Landscape

### Table Stakes (Expected of a Stabilization Milestone)

These are the minimum bar. A stabilization milestone that leaves any of them half-done has failed its own contract.

| Feature | Why Expected | Complexity | Notes / Dependencies |
|---------|--------------|------------|----------------------|
| Dead `switcherTarget` resolved (wire OR remove) | Two sources of truth for the locked "missing slug → disabled" rule is a live divergence risk; dead exported+tested code is textbook debt | **LOW** | **Decision needed, then one of two paths:** (a) *Wire* — have `server.js:14214` call `switcherTarget` from `src/core/wiki-site.js:76-81` instead of re-implementing the predicate inline (behavior byte-identical; the helper is already unit-tested 13/13 in `test/wiki-i18n.test.mjs`, including the null-when-missing path). (b) *Remove* — delete the export + its unit tests. **Recommend (a):** it is the cheaper, test-preserving fix and the audit's own wording ("two sources of truth") points at unification, not deletion. Constraint from v3.17 was "server.js deliberately untouched" — that constraint belonged to phase 135, not the product. |
| Wiki search empty state | A zero-hit query currently renders *nothing* — universal search UX requires visible feedback ("No results for 'X'") | **LOW** | Client-side render in the wiki search path (`src/core/wiki-site.js` search index/renderer). Standard pattern: message + the query echoed back + a hint ("check spelling / try another term"), optionally a clear-query affordance. **Dependencies:** new UI strings must follow the project's keyed-locale pattern if user-visible — but note the wiki chrome uses its own hardcoded EN/FR dicts in `wiki-site.js` (v3.17 D: NOT `src/locales` imports), so new strings go in the chrome dicts ×2, not ×5. Keep the FR terms glossary-checked (`docs/i18n-fr-glossary.md`). |
| 404 breadcrumb anchor fix | Empty anchor (`section: null` renders `<a>` with nothing) is both an a11y smell and a visible chrome defect on the styled 404 page | **LOW** | In `renderPage`/breadcrumb builder: when `section` is null, render plain text (or omit the breadcrumb node entirely) — never an empty `<a>`. Dependency: only `wiki-site.js`; the 404 page is fully renderer-owned. |
| Playwright fence for the wiki | Every other surface has a browser-level fence; WIKI-14 currently rests on node:test + one manual Chromium pass. A stabilization milestone closing wiki debt without a fence would recreate the gap | **MEDIUM** | New `e2e/wiki.spec.mjs` + config wiring. Cover the *served* behavior the node tests only mirror: public access without an account, nav/breadcrumbs, prev/next, language switcher both directions (EN↔FR same slug), search (incl. the new empty state), styled 404, dark mode. **Dependencies:** e2e/playwright.config.mjs + `e2e/helpers/`; must run against the wiki corpus fixture. **Ordering: lands AFTER the three wiki fixes** — the fence should pin final behavior, not mid-refactor behavior. |
| Inert `api.oidcMode` getter resolved | Dead API surface since v3.16; PROJECT.md carries it explicitly | **LOW** | **Decision needed.** Options: (a) *Remove* — delete `get oidcMode()` at `src/core/api.js:165-166` plus the `state.oidcMode` field at `:34` and the boot assignment at `:243`; `/api/config` keeps serving the field (boot-frozen enum, server-tested). (b) *Wire* — a small mode display somewhere in Settings. **Recommend (a):** the owner already *removed* the mode-aware UI hint post-UAT in v3.16 (PROJECT.md:72) — wiring UI to it now reverses an owner ruling. Also: `src/pages/auth.js:92` has a comment referencing the field; update the comment in the same commit. |
| Three CI flakes stabilized | Flaky CI erodes trust in every green run; the project's own standard (v3.12, v3.13) is "fix the cause, prove it ×20 isolated" | **MEDIUM each** | See patterns below. Files: `test/group-mappings-api.test.mjs`, `test/tfa-multi-factor.test.mjs` (T2), `test/backup-scheduler.test.mjs` (overlap). |
| Lint/format gates green | A red gate for 3 milestones means the gate is ignored noise; "green means green" must be restored | **LOW** (pending pre-flight finding) | v3.10 R-19 precedent: fix all errors in allowed classes (unused bindings, dead assignments, empty catch bodies, quantifier/escape lint), never disable rules wholesale, zero behavior change. If already green (see above), the work is *verification + a CI-log diagnosis note*. |

### Differentiators (Worth More Than the Minimum)

| Feature | Value Proposition | Complexity | Notes |
|---------|-------------------|------------|-------|
| `TMPDIR=/dev/shm` for the backup-scheduler overlap test as a *documented CI-env change*, not a hack | Removes the `/tmp` usrquota pressure class entirely — protects all future disk-touching tests, not just this one | LOW | Set in the CI workflow env, not in the test file. Must be documented (comment in `ci.yml` + PROJECT.md annotation) so it reads as a deliberate environment decision, mirroring the owner's "may raise /tmp usrquota **or** use TMPDIR=/dev/shm" framing. **Caution:** verify the backup scheduler test doesn't assume anything about the tmpfs path string; run the suite with `TMPDIR=/dev/shm` locally first. |
| Flake proof protocol (×20 isolated per fixed test) | Converts "it passes now" into evidence — the v3.13 Phase 119 discipline (SF-04, ×20 isolated green closed the park) | LOW | Apply per flake: green ×20 in isolation + ×3 full-suite runs. This is what distinguishes "stabilized" from "got lucky". |
| Wiki fence includes HTTP-level switcher verification | Closes the WIKI-09 PARTIAL gap noted in 135-VALIDATION.md ("live server's switcher wiring... never observed over HTTP") | LOW | Fold into the Playwright spec: navigate `/wiki/en/tasks` → click switcher → assert landed on `/wiki/fr/tasks`. One test, closes an audit residue for free. |

### Anti-Features (Do NOT Build)

| Anti-Feature | Why Tempting | Why Problematic | Alternative |
|--------------|--------------|-----------------|-------------|
| Blanket Playwright/test retries to "fix" flakes | One config change, everything green | Retries mask real bugs (the project's own history: webhook-routes was a time-bomb, not contention — R-21); flaky-under-retry = debt compounding | Fix each root cause (v3.12 TS-01/TS-02 pattern: explicit deadline waits, bounded polls, fixed-now injection) |
| Disabling eslint rules to force the gate green | Fast | A red gate hidden by `eslint-disable` is worse than a red gate; the project's R-19 precedent explicitly fixed errors in allowed classes | Fix the errors; if a rule is genuinely wrong for the codebase, change the rule *deliberately* with a one-line rationale |
| Sleep/timeout-based waits in the new wiki spec | Quickest to write | The project's own v2.3 standard: "no sleeps, no networkidle, no weakened assertions" | Auto-retrying waits + `waitForResponse` arm-before-act |
| Wiring a new OIDC-mode UI panel | "The getter exists, use it" | Reverses the owner's explicit v3.16 post-UAT removal of the mode-aware hint; adds UI surface for zero user value | Remove the getter |
| Rewriting `switcherTarget` to do more (redirects, fallbacks) | The helper is right there | The locked behavior is "missing slug → disabled span, **never a silent redirect**" (T-135-07, security-pinned) | Wire it as-is; behavior byte-identical |
| Broad search/wiki analytics or search-backend work while touching search | "While we're in there" | Scope creep in a stabilization milestone; zero-dep constraint | Empty state only; anything more is a new seed |

## Feature Dependencies

```
[switcherTarget wiring]        (independent; do first — smallest)
[search empty state]           (independent; adds new chrome strings)
[404 breadcrumb fix]           (independent)
        └──all three──> [Playwright wiki fence]  (fence pins FINAL behavior)
[oidcMode removal]             (independent; touches api.js + auth.js comment)
[group-mappings flake]         (independent)
[tfa-multi-factor T2 flake]    (independent)
[backup-scheduler overlap] ──enhanced-by──> [TMPDIR=/dev/shm in CI] (env-level, helps the test but is orthogonal)
[lint gates green]             (independent; PRE-FLIGHT: verify CI failure still reproduces)
```

### Dependency Notes

- **Playwright wiki fence requires the three wiki fixes:** the fence's job is to make the debt non-recurring; written first, it would assert the buggy behavior and then need rewriting.
- **TMPDIR change is orthogonal to the flake fixes:** it's an environment lever; even with it, the scheduler test should still get the v3.12-style deadline-with-diagnostics treatment so it fails *readably* under any environment.
- **oidcMode removal touches two files + tests:** `api.js` (getter, state field, boot assignment), `auth.js:92` comment, and any test asserting `api.oidcMode` — grep before removing.
- **switcherTarget wiring touches server.js:** a ~14k-line hand-rolled file — keep the diff to the one call site at server.js:14214; no reformatting (prettier zone discipline from v3.14 applies).

## Expected Behavior Patterns (How Comparable Projects Do It)

- **Search empty state:** industry table stakes = query echo ("No results for 'xyz'") + one actionable next step + persistent visible input. Never a blank region; never an error styling for a normal condition.
- **E2E fence for docs surfaces:** thin but real — a handful of navigation + render assertions on the live server, not content snapshots. Cover: public reachability, one canonical page renders, one 404 renders, search happy + empty path, language switch. 5–10 tests, not 50.
- **Flake mitigation ladder (in order):** (1) root-cause via trace/timeout evidence; (2) deterministic wait or fixed-clock injection; (3) isolation (no shared state, per-file worker); (4) environment fix (TMPDIR/tmpfs) for resource-pressure classes; (5) targeted retry *only* with a tracking annotation — the project has never needed (5) and shouldn't start.
- **Lint error clearing:** census → classify into allowed fix classes → mechanical fixes → zero-behavior-change proof (full suite) → gate green. v3.10 did exactly this for 88 errors; the pattern is proven in-repo.

## MVP Definition (this milestone)

### Launch With

- [ ] switcherTarget wired at server.js:14214 — removes the two-sources-of-truth divergence
- [ ] Search empty state + 404 breadcrumb fix — the two visible chrome defects
- [ ] Playwright wiki fence (incl. HTTP switcher check) — debt becomes non-recurring
- [ ] oidcMode getter removed (+ auth.js comment updated) — decision: remove, not wire
- [ ] Three flakes root-caused and proven ×20 isolated; TMPDIR=/dev/shm documented in ci.yml if adopted
- [ ] Lint/format gates verified green in CI (or errors fixed per R-19 classes if CI still red)

### Explicitly Out

- [ ] Start/stop timer (SEED-261203-7kp) — trigger not met, do not surface early
- [ ] Any wiki content, search-index, or screenshot-pipeline changes beyond the empty state

## Feature Prioritization Matrix

| Feature | User/Project Value | Implementation Cost | Priority |
|---------|--------------------|---------------------|----------|
| Lint gate verification/fix | HIGH (restores gate trust) | LOW | P1 |
| switcherTarget wiring | HIGH (single source of truth) | LOW | P1 |
| Search empty state | MEDIUM (visible UX defect) | LOW | P1 |
| 404 breadcrumb fix | MEDIUM (visible chrome defect) | LOW | P1 |
| oidcMode removal | MEDIUM (dead surface) | LOW | P1 |
| Playwright wiki fence | HIGH (prevents recurrence) | MEDIUM | P2 (after wiki fixes) |
| Flake stabilization ×3 | HIGH (CI trust) | MEDIUM | P1–P2 |
| TMPDIR=/dev/shm | MEDIUM (env-class fix) | LOW | P2 |

## Sources

- Codebase evidence: `src/core/wiki-site.js:76-81`, `server.js:14214`, `src/core/api.js:34,165-166,243`, `src/pages/auth.js:92`, `test/wiki-i18n.test.mjs`, `e2e/` (no wiki spec), `.github/workflows/ci.yml:23-24`
- Project precedents: v3.10 R-19 (88 lint errors, 6 allowed classes), v3.12 TS-01/TS-02 (deadline waits, bounded polls), v3.13 SF-04 (×20 isolated proof protocol), v3.14 prettier zone discipline
- v3.17 audit: `.planning/v3.17-MILESTONE-AUDIT.md` (W1, WIKI-09 PARTIAL gap), `.planning/milestones/v3.17-phases/135-*/`
- Local verification run 2026-12-04: `npm run lint` exit 0; `npx prettier --check .` clean

---
*Feature research for: v3.21 Stabilization & Debt Clearing*
*Researched: 2026-12-04*
