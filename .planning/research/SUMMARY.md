# Project Research Summary

**Project:** Projects Studio — Milestone v3.21 "Stabilization & Debt Clearing"
**Domain:** Stabilization / debt-clearing on an existing self-hosted, zero-dependency Node 24 PM workspace (14k-line hand-rolled server.js, Vite SPA, node:test 3368-test baseline + Playwright e2e suite)
**Researched:** 2026-12-04
**Confidence:** HIGH (all four research files verified against the working tree at `099dadb4`; lint/format verified by execution)

## Executive Summary

This milestone touches nothing new: every item modifies shipped, owner-accepted behavior under three hard constraints — zero new dependencies, zero DDL, zero version-pin moves — with the 3368/0/32-skipped test baseline holding. The research converges on a single headline finding that reshapes the milestone: **the eslint/format gate debt is already discharged.** `npm run lint` exits 0 and `prettier --check .` is clean on the current tree, and recent CI runs are green — v3.20's executor fixed the last eslint error and the v3.21.1 format-fix release closed the prettier gap. The "16 errors / 10 files" census from the v3.17 audit is historical. The lint item therefore collapses from a fix-phase into a **verify-and-record task** (run both gates, capture evidence, annotate the stale carried-debt wording in PROJECT.md/MILESTONES.md per house annotate-not-rewrite discipline).

The remaining work is four localized, file-disjoint debt items: (1) wiki render debt — dedupe the dead `switcherTarget` helper by **wiring server.js's renderPage call site to the tested `wiki-site.js` helper** (dedupe, not delete: the helper is the unit-tested canonical form of the locked "missing slug → disabled span, never a redirect" rule), plus the search empty state and 404 breadcrumb anchor fixes; (2) a Playwright wiki fence — the only new file — which must land *after* the wiki fixes so it fences fixed behavior, and which closes the WIKI-09 HTTP-level gap (live-server switcher wiring never observed over HTTP); (3) removing the inert `api.oidcMode` **client getter only** — the server `/api/config` field stays (boot-frozen, test-pinned, doc-pinned); and (4) stabilizing the three CI flakes following the established v3.12/v3.13 protocol (bounded waits, root-cause evidence, ×20 isolated reproduction), with `TMPDIR=/dev/shm` as a documented environment decision in `ci.yml`.

The dominant risk across the whole milestone is **the fix changing shipped behavior while "just cleaning up"**: deleting `switcherTarget` with its tests, wiring `oidcMode` into the UI (re-litigating a closed v3.16 owner ruling), touching the `/api/config` payload, masking flakes with retries, or adding sleeps/`networkidle` to the new wiki fence. All of these have in-repo precedents defining the safe path.

## Key Findings

### Recommended Stack

**Zero new packages.** Every item is reachable with tooling already in `package.json`, Node built-ins, or environment variables (see STACK.md).

**Core technologies:**
- **Node `node:test`** (v24.21.0) — flake fixes are test-code/env fixes; `--test-concurrency=2` is the existing anti-flake lever. Never add a second runner.
- **`@playwright/test` ^1.65.1** — the wiki fence is a new spec + optionally a dedicated `e2e/wiki.playwright.config.mjs` (separate config isolates wiki boot env without touching the 60-spec suite's env contract), not a new dependency.
- **eslint 10 flat config + prettier** — already green; do not bump pins ("zero pin moves").
- **`TMPDIR=/dev/shm`** — env-only lever for the backup-scheduler overlap flake; documented in `ci.yml` as a deliberate environment decision, with the original failure mode recorded.

### Expected Features

See FEATURES.md for the full landscape.

**Must have (table stakes for a stabilization milestone):**
- `switcherTarget` resolved — **recommend wire (dedupe)**: server.js renderPage call site imports the tested helper; single source of truth; corpus tests stay green
- Wiki search empty state (zero-hit query renders visible feedback; EN/FR chrome dicts, not `src/locales`)
- 404 breadcrumb anchor fix (no empty, focusable `<a>` when section is null)
- Playwright wiki fence (incl. HTTP-level switcher check — closes WIKI-09 PARTIAL residue)
- Inert `api.oidcMode` resolved — **recommend remove client getter only**; `/api/config` field stays
- Three CI flakes stabilized (group-mappings PATCH ladder, tfa T2, backup-scheduler overlap), each proven ×20 isolated
- Lint/format gates green → **verify-and-record** (debt already discharged)

**Should have (differentiators):**
- `TMPDIR=/dev/shm` as a documented CI-env decision (protects the whole disk-latency flake class)
- ×20 isolated flake proof protocol per fixed test
- HTTP-level switcher verification folded into the wiki fence

**Defer / anti-features:**
- OIDC mode-aware UI hint (owner-ruled out in v3.16 — do not re-litigate)
- Start/stop timer seed (SEED-261203-7kp — trigger not met)
- Any wiki content/search-index/screenshot-pipeline work beyond the empty state; blanket retries; eslint rule weakening; repo-wide prettier reformat

### Architecture Approach

All items are localized, mutually disjoint modifications to existing seams — no new components, no DDL, no data-flow changes (see ARCHITECTURE.md for line-level mappings).

**Major components:**
1. **`src/core/wiki-site.js`** — helper dedupe target + breadcrumb fix + chrome dicts (en+fr labels for the empty state)
2. **`server.js` renderPage call site** — one-line change to use `switcherTarget`; **zero** other server.js or `/api/config` diffs
3. **`e2e/wiki.spec.mjs`** (new, test-only) — public `/wiki/*` needs no auth fixtures; plain `goto` + text assertions, house de-flake discipline
4. **`src/core/api.js`** — 3-line client getter removal + stale 137-audit evidence annotated

### Critical Pitfalls

1. **Deleting `switcherTarget` removes the only canonical, unit-tested form of a locked security rule** — always dedupe (wire the helper), never delete the tested source; assertions byte-identical.
2. **The wiki Playwright fence becoming the 4th CI flake** — no sleeps, no `networkidle`, no weakened assertions; 10× green at retries=0 before merge; fence only the debt behaviors (5–10 tests).
3. **Wiring `api.oidcMode` re-introduces UI removed at owner request** — remove the client getter only; any diff touching server.js OIDC boot or the `/api/config` payload is a STOP.
4. **Flake fixes that mask races instead of fixing them** — reproduce ×20 isolated first, root-cause with evidence; `TMPDIR=/dev/shm` is a documented mitigation, not a fix; don't widen T2's replay assertion (pin time via time-machine instead).
5. **Lint auto-fix churn** — largely moot since the debt is cleared; the residual risk is *stale documentation* claiming otherwise → annotate-not-rewrite.

## Implications for Roadmap

Based on combined research, suggested phase structure (researchers converge on this ordering; ARCHITECTURE §"Suggested Build Order" and PITFALLS §"Suggested Phase Ordering" agree with the orchestrator's cross-cutting guidance):

### Phase 1: Wiki Render Debt
**Rationale:** smallest, fully independent, and every later artifact (the fence) depends on final wiki behavior. Also clears the locked-rule divergence first, before anything asserts against it.
**Delivers:** `switcherTarget` wired at the server.js renderPage call site (dedupe, one implementation, corpus tests green untouched); search empty state (EN/FR chrome dicts); 404 breadcrumb anchor fix.
**Addresses:** FEATURES table-stakes items 1–3.
**Avoids:** Pitfall 1 (deletion vs dedupe) — dedupe is task 1.

### Phase 2: Playwright Wiki Fence (+ parallel-safe `oidcMode` client removal)
**Rationale:** the fence must land after the wiki micro-fixes to pin fixed behavior — this is the milestone's only true dependency chain. The `oidcMode` getter removal is file-disjoint (api.js vs wiki/e2e files) and can run in parallel with Phase 1 or fold here; checker confirms disjointness.
**Delivers:** new `e2e/wiki.spec.mjs` (redirect ordering, switcher over HTTP closing WIKI-09, search + empty state, 404 breadcrumb) + `api.oidcMode` client getter removal with stale 137-audit evidence annotated.
**Addresses:** fence table stake + oidcMode stake + HTTP-switcher differentiator.
**Avoids:** Pitfall 2 (flaky fence — 10× retries=0 proof) and Pitfall 3 (wire-vs-remove — remove, client only).

### Phase 3: CI Flake Stabilization
**Rationale:** independent of 1–2, but must precede the closing verification so the final full-suite gate is trustworthy. Follow the v3.12/v3.13 protocol.
**Delivers:** three flakes root-caused and stabilized — group-mappings PATCH ladder, tfa-multi-factor T2 (time-machine pin, not assertion widening), backup-scheduler overlap; `TMPDIR=/dev/shm` documented in `ci.yml` as an environment decision with the failure mode recorded; ×20 isolated + ×3 full-suite proof per family.
**Addresses:** flake table stake + TMPDIR differentiator.
**Avoids:** Pitfall 4 (masking).

### Closing: Lint/Format Verification (folded into the closing gate — not a standalone phase)
**Rationale:** the debt is already discharged (verified: lint exit 0, prettier clean, CI green). A multi-plan phase here would plan work that doesn't exist. Fold into Phase 3 or milestone-close housekeeping.
**Delivers:** both gates run with evidence captured in the phase artifact; stale carried-debt wording in PROJECT.md/MILESTONES.md annotated; final full-suite gate (≥3368/0) doubles as the milestone close-out.
**Addresses:** lint table stake (verify-and-record mode).
**Avoids:** Pitfall 5's residual form (stale docs) and any config churn.

### Phase Ordering Rationale

- **Only hard dependency:** wiki fixes → wiki fence (fence fences fixed behavior, or it asserts bugs and needs rewriting).
- **File disjointness enables waves:** oidcMode removal (api.js/auth.js comment) is parallel-safe with Phase 1; everything else is sequential by evidence discipline.
- **Flakes last-but-one and lint folded into the closing gate** so the milestone's final green run is the trustworthy "fully green baseline" proof.

### Research Flags

Phases likely needing deeper research during planning:
- **Phase 3 (CI flakes):** root causes are hypotheses, not proven — the T2 TOTP step-boundary and scheduler-overlap channels need trace evidence before fixes; the group-mappings throttle-clock question needs server-side verification.
- **Phase 2 (wiki fence config):** whether to use a dedicated `e2e/wiki.playwright.config.mjs` vs the shared config is a plan-time decision (STACK recommends a separate config only if wiki-specific boot env is needed; ARCHITECTURE notes zero harness work since `/wiki/*` is public).

Phases with standard patterns (skip research-phase):
- **Phase 1 (wiki render debt):** all three fixes are line-level, mapped to exact lines; house patterns (chrome dicts, no-innerHTML) established in v3.17 phase 135.
- **oidcMode removal:** 3-line deletion with a grep census already done.
- **Lint verification:** it's a record-keeping task.

## Confidence Assessment

| Area | Confidence | Notes |
|------|------------|-------|
| Stack | HIGH | Versions verified locally (`npm outdated`, lint/prettier executed) + Context7 for node:test/Playwright/eslint flags |
| Features | HIGH | Grounded in codebase evidence + the project's own v3.10–v3.17 precedents |
| Architecture | HIGH | Every mapping traced to the working tree by read/grep/run |
| Pitfalls | HIGH | Grep-verified sources + milestone records in `.planning/`; not generic advice |

**Overall confidence:** HIGH

### Gaps to Address

- **Flake root causes unproven (Phase 3):** TMPDIR=/dev/shm is an environment hypothesis (MEDIUM confidence it clears all three) — must be proven by the ×20 protocol; per-test determinism escalation (time-machine pin for T2, scheduler seam for overlap) only where the env lever doesn't clear the evidence.
- **switcherTarget contract choice:** helper keeps `/wiki/{lang}/` prefix today while renderPage consumes slug-or-null — plan-time pick: adapt the call site or retitle the contract to slug-or-null; wiki-i18n's 13 rows are the blast radius either way (client-visible behavior unchanged).
- **TMPDIR caveat:** verify /dev/shm capacity assumptions and that the backup-scheduler test doesn't hard-assume tmp paths; the fix must stay honest on default `/tmp` too.
- **Stale evidence surface:** 137-SSO-AUDIT grep counts and PROJECT.md carried-debt bullets go stale from this milestone's own fixes — annotate-not-rewrite, budgeted as small tasks, not rewrites.

## Sources

### Primary (HIGH confidence)
- Local verification 2026-12-04 (`099dadb4`): `npm outdated`, `npm run lint` exit 0, `prettier --check .` clean, CI run history
- Repo files: `src/core/wiki-site.js`, `src/core/api.js`, `src/pages/auth.js`, `src/wiki/search.js`, `server.js` (renderPage + OIDC emit), `test/wiki-i18n.test.mjs`, `test/wiki-phase-gate.test.mjs`, `test/group-mappings-api.test.mjs`, `test/tfa-multi-factor.test.mjs`, `test/backup-scheduler.test.mjs`, `e2e/playwright.config.mjs`, `e2e/server.mjs`, `package.json`, `.github/workflows/ci.yml`, `eslint.config.js`
- Context7: `/nodejs/node`, `/websites/playwright_dev`, `/eslint/eslint`

### Secondary (HIGH confidence, project records)
- `.planning/PROJECT.md` (v3.16/v3.17/v3.20 records; v3.21 milestone definition + constraints)
- `.planning/v3.17-MILESTONE-AUDIT.md` (W1, WIKI-09 PARTIAL)
- `.planning/milestones/v3.17-phases/135-wiki-site-at-wiki/` (135-05, 135-VALIDATION, 135-SECURITY T-135-07, 137-SSO-AUDIT)
- In-repo precedents: v3.10 R-19 (lint classes), v3.12 TS-01/TS-02 (determinism), v3.13 SF-01–04 (×20 proof), v3.14 (zone discipline), v2.3 Phase 62/63 (e2e de-flake)

---
*Research completed: 2026-12-04*
*Ready for roadmap: yes*
