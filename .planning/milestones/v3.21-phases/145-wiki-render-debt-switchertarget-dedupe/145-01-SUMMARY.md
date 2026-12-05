---
phase: 145-wiki-render-debt-switchertarget-dedupe
plan: "01"
subsystem: wiki
tags: [wiki, i18n, dedupe, render-parity, byte-gate]
requires:
  - "switcherTarget helper (src/core/wiki-site.js:76) — unchanged, now the sole missing-twin predicate"
provides:
  - "handleWiki delegates langSwitchTarget to switcherTarget(resolved.slug, lang, otherPages)"
  - "renderPage emits langSwitchTarget verbatim as the switcher href; null keeps the disabled span"
  - "Rerunnable before/tracer/compare byte gate (145-01-PLAN.md render_gate) + pinned baseline capture evidence"
affects:
  - "Phase 146 wiki fence (WIKI-02) fences this now-helper-only behavior"
tech-stack:
  added: []
  patterns:
    - "Pinned-detached-checkout byte-parity gate (two isolated anonymous renders, D-06/D-07)"
key-files:
  created: []
  modified:
    - server.js
    - src/core/wiki-site.js
    - test/wiki-i18n.test.mjs
    - test/wiki-site.test.mjs
    - test/wiki-phase-gate.test.mjs
    - test/wiki-mobile-menu.test.mjs
decisions:
  - "D-01/D-02 honored: call site adapted to the helper's URL-or-null contract; renderPage passes the URL through verbatim (no parsing/prefixing)"
  - "D-03: null → disabled span branch byte-for-byte unchanged"
  - "D-05: renderer docblock documents URL-or-null; helper docblock stays authoritative"
metrics:
  duration: 6m39s
  completed: 2026-12-04T15:00:30Z
status: complete
estimate:
  tokens: 9321
  tasks: 3
actuals:
  tokens: 1457
  tasks: 3
  commits: 2
commits: 2
plan_head_before: 7a77aa6851d1d1efc81687c00bb6eb8f291cd6e5
plan_head_after: e376cf07176675f09e545fde91569208415e2e90
---

# Phase 145 Plan 01: Wiki Render Debt — `switcherTarget` Dedupe Summary

**One-liner:** `handleWiki` now sources the language-switcher target exclusively from the tested `switcherTarget` helper, with `renderPage` emitting the URL verbatim — all 66 public wiki HTML responses proven byte-identical against the pinned shipped tree.

## What Was Done

### Task 1 — Route a real anonymous wiki page through the canonical helper (tracer) — commit `1ca836e7`

- **Before capture (pre-edit, D-06/D-07):** gate `before` mode from a detached pinned worktree `d25fc3fd4a274fd907c421c5518914bf60f5a74a`; active non-planning tree verified identical to the pin (`git diff --exit-code pin -- . ':!.planning'` clean; no untracked non-planning files). Captured 66 anonymous HTML bodies: **64 HTTP 200, 2 HTTP 404**. Capture kept at `/tmp/opencode/phase145-render.ndiHfp` through Tasks 2–3, cleaned after results recorded.
- **Atomic seam change:** added `switcherTarget` to the existing named import in `server.js`; `langSwitchTarget: switcherTarget(resolved.slug, lang, otherPages)` replaces the duplicate eligibility expression. `otherLang` retained for corpus loading, redirects, caching and 404 plumbing. Helper untouched.
- **Renderer (D-02/D-03/D-04/D-05):** anchor emits the provided URL verbatim (`href="' + langSwitchTarget + '"`, no parsing/prefixing/fallback); option name and `null` default unchanged; null → existing greyed/`aria-disabled` span byte-for-byte; hreflang, label escaping, translated text untouched; docblock documents the URL-or-null contract only.
- **Fixture migrations in the same commit (input-only):** wiki-i18n 3 bare index values (EN→`/wiki/fr/index` ×2, FR→`/wiki/en/index`), wiki-site EN tasks → `/wiki/fr/tasks`, wiki-phase-gate adapter → `switcherTarget(page.slug, lang, otherPages)`. Assertions, test names, null fixtures, helper tests, slug fields unchanged.
- **Tracer gate:** `run_gate tracer` → `{"compared":1,"mismatches":[]}` on `/wiki/en/tasks` with exact `class="wiki-lang-switch" href="/wiki/fr/tasks" hreflang="fr"` assertion. ⚡ Tracer verified end-to-end.
- **Touched tests:** `node --test test/wiki-i18n.test.mjs test/wiki-phase-gate.test.mjs test/wiki-site.test.mjs` → **62 pass / 0 fail / 0 skipped**.

### Task 2 — Expand parity to the entire corpus (auto) — commit `e376cf07`

- Migrated the last FR mobile-menu fixture input (`'tasks'` → `'/wiki/en/tasks'`); assertion unchanged.
- **Compare gate:** `run_gate compare` → `{"compared":66,"mismatches":[]}` — **66/66 raw bodies byte-identical** (62 explicit slug URLs incl. both `/index`, 2 trailing-slash index aliases `/wiki/{en,fr}/`, 2 localized styled 404s). Statuses: **64 HTTP 200, 2 HTTP 404 on both trees**.
- **Wiki fence:** `node --test test/wiki-*.test.mjs` → **187 tests / 187 pass / 0 fail / 0 skipped**.
- **Diff review vs pin:** non-planning changes confined to exactly the two production files + four fixture files; helper definition and disabled branch unchanged; exactly five literal option values + one adapter expression changed in tests.

### Task 3 — Final source verification and evidence handoff (auto)

- **Final compare on committed HEAD `e376cf07176675f09e545fde91569208415e2e90`:** `run_gate compare` → `{"mode":"compare","baseline":"d25fc3fd4a274fd907c421c5518914bf60f5a74a","candidateHead":"e376cf07176675f09e545fde91569208415e2e90","compared":66,"mismatches":[]}`.
- **Full suite (unmodified `npm test`, TAP counts):** `tests 3368 · pass 3336 · fail 0 · cancelled 0 · skipped 32 · todo 0` — exact baseline held. Exit 0 confirmed against TAP, not exit status alone.
- **Clean tree:** `git status --porcelain -- . ':!.planning'` → empty.
- **Scoped diff:** `git diff --name-only <pin> HEAD -- ':!.planning'` → exactly `server.js`, `src/core/wiki-site.js`, `test/wiki-i18n.test.mjs`, `test/wiki-mobile-menu.test.mjs`, `test/wiki-phase-gate.test.mjs`, `test/wiki-site.test.mjs`. No package/lockfile, schema, corpus, test-inventory or pin changes.
- **Lint/format:** `eslint` (6 paths) exit 0; `prettier --check` (6 paths) exit 0.
- **Evidence handoff:** this SUMMARY is the evidence package for the phase verifier; D-08 requires the before/after mode invocations above to be recorded in `145-VERIFICATION.md`. The gate is re-runnable from `145-01-PLAN.md` (`run_gate` wrapper + render_gate block); a replay needs only `REPLAY=1` and a fresh capture directory. Independent replay from the pinned checkout (`REPLAY=1 run_gate before`) is available if the verifier wants a second baseline. Owned capture directory cleaned after results were recorded; the gate regenerates it.

## Route Inventory (66, sorted)

62 explicit slug URLs (`/wiki/{en,fr}/{slug}` — 31 slugs per language, including `/wiki/en/index` and `/wiki/fr/index`), 2 trailing-slash index aliases (`/wiki/en/`, `/wiki/fr/`), 2 localized styled 404 probes (`/wiki/{en,fr}/nope-no-such-page` — asserted `<h1>Page not found</h1>` / `<h1>Page introuvable</h1>` + disabled switcher). Full manifest recorded by the gate in `manifest.json` (capture dir, since removed).

## Deviations from Plan

None — plan executed exactly as written.

**Out-of-scope observation (not fixed, logged):** `git diff --check <pin> HEAD` reports `.planning/ROADMAP.md:118: new blank line at EOF` — a pre-existing whitespace artifact of the plan-creation docs commits in `.planning/`, untouched by this plan's commits; non-planning diff is `--check` clean. ROADMAP.md is orchestrator-owned.

## Verification Commands (for 145-VERIFICATION.md)

```bash
plan=.planning/phases/145-wiki-render-debt-switchertarget-dedupe/145-01-PLAN.md
capture=$(mktemp -d /tmp/opencode/phase145-render.XXXXXX)
run_gate() { bash <(sed -n '/^# BEGIN PHASE 145 RENDER GATE$/,/^# END PHASE 145 RENDER GATE$/p' "$plan") "$1" "$capture"; }
run_gate before   # Task 1 pre-edit: 66 bodies from detached pin d25fc3fd
run_gate tracer   # Task 1 post-edit: /wiki/en/tasks byte match
run_gate compare  # Tasks 2-3: 66/66 byte matches, 64×200 / 2×404 both trees
node --test test/wiki-*.test.mjs        # 187/187, 0 fail, 0 skipped
npm test                                 # 3368 tests / 3336 pass / 0 fail / 32 skipped
git status --porcelain -- . ':!.planning'   # empty
git diff --name-only d25fc3fd4a274fd907c421c5518914bf60f5a74a HEAD -- ':!.planning'  # 6 scoped files
git diff --check d25fc3fd4a274fd907c421c5518914bf60f5a74a -- . ':!.planning'         # clean
./node_modules/.bin/eslint <6 paths>     # exit 0
./node_modules/.bin/prettier --check <6 paths>  # exit 0
```

## Security Notes (T-145-01..03)

- T-145-01 mitigated: `handleWiki` URL source is exclusively `switcherTarget` on the resolved slug; route grammar, escaped labels and exact hrefs verified via raw bytes.
- T-145-02 mitigated: no viewer inputs or auth changes; anonymous chrome asserted on all 66 responses.
- T-145-03 mitigated: baseline from immutable detached pinned checkout, isolated harness boots, allowlisted env (`env -i`), inventory+status checks before body compare; candidate output never reused as baseline.
- T-145-SC accepted: zero installs; existing checkout deps against the unchanged lockfile (`cmp package-lock.json` gate check passed).

## Threat Flags

None — no security-relevant surface outside the plan's threat model was introduced.

## Known Stubs

None.
