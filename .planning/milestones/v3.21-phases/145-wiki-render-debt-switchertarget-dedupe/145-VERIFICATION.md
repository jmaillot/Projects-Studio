---
phase: 145-wiki-render-debt-switchertarget-dedupe
verified: 2026-12-05T09:05:00Z
status: passed
score: 8/8 must-haves verified
covered_files:
  - .planning/phases/145-wiki-render-debt-switchertarget-dedupe/145-01-PLAN.md
  - .planning/phases/145-wiki-render-debt-switchertarget-dedupe/145-01-SUMMARY.md
  - server.js
  - src/core/wiki-site.js
  - test/wiki-i18n.test.mjs
  - test/wiki-mobile-menu.test.mjs
  - test/wiki-phase-gate.test.mjs
  - test/wiki-route.test.mjs
  - test/wiki-site.test.mjs
covered_digest: "v2:sha256:f18ed4d20b4d631288d30da269d032c277a4edc92761635691a27a77466d583f"
behavior_unverified: 0
overrides_applied: 0
re_verification:
  previous_status: passed
  previous_score: 6/6
  gaps_closed:
    - "STALE covered_digest refreshed — prior digest predated post-verification code-review fix commit adac5aca (WR-01/WR-02); regenerated against current HEAD 4e409867"
  gaps_remaining: []
  regressions: []
---

# Phase 145: Wiki Render Debt — `switcherTarget` Dedupe — Verification Report

**Phase Goal:** Deduplicate wiki language-switcher target selection without changing any public HTML — the missing-twin rule lives only in the tested `switcherTarget` helper; 66 public HTML responses byte-identical to shipped baseline.
**Verified:** 2026-12-05T09:05:00Z
**Status:** passed
**Re-verification:** Yes — after stale covered_digest (post-verification fix commit adac5aca: WR-01 prototype-pollution guard, WR-02 switcher href escape; dispositioned in 145-REVIEW-DISPOSITION.md)

## Goal Achievement

Must-haves merged from ROADMAP.md Phase 145 Success Criteria (contract) + PLAN frontmatter `must_haves.truths`, plus two new re-verification truths covering the WR-01/WR-02 guard behavior (must-haves 7–8). All evidence below is freshly gathered by this verifier against current HEAD (`4e409867`); the prior report's evidence was not reused.

### Observable Truths

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| 1 | server.js's renderPage call site imports and calls the `switcherTarget` helper from `src/core/wiki-site.js` — no second inline copy of the predicate remains (SC1) | ✓ VERIFIED | Re-grepped at HEAD: named import `server.js:85`; call `langSwitchTarget: switcherTarget(resolved.slug, lang, otherPages)` at `server.js:14646`; `grep "otherPages\[resolved.slug\]" server.js` → no matches |
| 2 | The public wiki links to the same slug in the other language when a twin exists; only `switcherTarget` decides twin eligibility (PLAN T1) | ✓ VERIFIED | Byte-parity replay (must-have 5) confirmed live `href="/wiki/fr/tasks"` switcher anchors on all twin pages, unchanged post-guard; `wiki-phase-gate.test.mjs` exact-href assertions pass in fresh run; WR-02 test proves legitimate `/wiki/...` targets pass through `escapeHtml` unchanged |
| 3 | Without a twin, the wiki renders the unchanged disabled control and no fallback link (PLAN T2) | ✓ VERIFIED | `switcherTarget` still returns null on missing twin (`wiki-site.js:76-82`, helper body untouched by adac5aca); both styled localized 404s still assert `wiki-lang-switch--disabled" aria-disabled="true"` in the fresh byte replay (2/2 404 routes); missing-twin unit assertions pass unchanged |
| 4 | The `wiki-site.js` helper is NOT deleted (dedupe, not removal); its unit tests pass (SC2) | ✓ VERIFIED | `switcherTarget` exported at `src/core/wiki-site.js:76`; `git show adac5aca -- src/core/wiki-site.js` touches only the renderPage docblock + the anchor `escapeHtml` — helper definition absent from the diff |
| 5 | All 66 public HTML responses are byte-identical to the shipped baseline: 62 explicit slug URLs, 2 index aliases, 2 styled localized 404s (SC3 + PLAN T3) | ✓ VERIFIED | **Fresh independent replay by this verifier at HEAD** (`/tmp/opencode/phase145-reverify-gate.mjs`, same route collector/assertions as the plan's render gate): baseline worktree at pin `d25fc3fd4a…` vs candidate HEAD `4e409867` → `{"compared":66,"mismatches":[]}` — 64×200 + 2×404 on both trees, raw byte equality, **including the WR-01/WR-02 guard commit**. (Replay-mode wrapper not usable verbatim: its `cmp package-lock.json` guard fails on legitimate lockfile drift from later phases, so the gate logic was replicated — documented in Behavioral Spot-Checks.) |
| 6 | The wiki corpus test fence passes with the same inventory and byte-identical assertions; full suite holds its baseline (SC4 + PLAN T4) | ✓ VERIFIED | Verifier-run: `node --test --test-concurrency=2 test/wiki-*.test.mjs` → **tests 189 · pass 189 · fail 0 · skipped 0** (187 prior + the two WR-01/WR-02 tests — counts only grew); `npm test` → **tests 3371 · pass 3339 · fail 0 · cancelled 0 · skipped 32 · todo 0**, exit 0 — prior 3368/3336/0/32 baseline never moved downward; working tree clean, `git diff --check` clean |
| 7 | **WR-01:** the guarded page lookup answers the styled 404 for Object.prototype member slugs — `/wiki/{lang}/constructor` never renders a 200 empty page | ✓ VERIFIED | `server.js:14633-14636` uses `Object.prototype.hasOwnProperty.call(pages, resolved.slug)` (only guard change in adac5aca's server.js diff); named behavioral test `wiki-route.test.mjs:180` passes over real HTTP: `/wiki/en/constructor` and `/wiki/fr/constructor` → 404 with localized "Page not found"/"Page introuvable" + full `wiki-sidebar` chrome |
| 8 | **WR-02:** the switcher href is HTML-escaped on output; legitimate `/wiki/...` targets pass through `escapeHtml` unchanged | ✓ VERIFIED | `src/core/wiki-site.js:213` — `href="' + escapeHtml(langSwitchTarget) + '"`; named unit test `wiki-site.test.mjs:289` passes: `langSwitchTarget: '/wiki/fr/a"b<c>'` renders `href="/wiki/fr/a&quot;b&lt;c&gt;"` and never the raw value; byte-parity replay proves legitimate URLs render identically |

**Score:** 8/8 truths verified (0 present, behavior-unverified)

All behavior-dependent truths carry behavioral evidence from verifier-executed test or gate runs at HEAD — none rests on symbol presence alone.

### Required Artifacts

| Artifact | Expected | Status | Details |
|----------|----------|--------|---------|
| `server.js` | handleWiki delegates target selection to the helper; guarded own-property page lookup (WR-01) | ✓ VERIFIED | Call at :14646; import at :85; own-property guard at :14633-14636 with WR-01 rationale comment; no debt markers |
| `src/core/wiki-site.js` | Unchanged URL-or-null helper + renderer pass-through with escaped switcher href (WR-02) and unchanged disabled markup | ✓ VERIFIED | Helper at :76 untouched; `escapeHtml(langSwitchTarget)` at :213; disabled span arm untouched by adac5aca; exports intact |
| `145-01-PLAN.md` | Rerunnable before/after anonymous HTTP byte gate | ✓ VERIFIED | Gate logic re-executed by this verifier (replicated collector, see spot-check note); corpus invariant (31 slugs/lang, 66 routes) still holds |
| `test/wiki-i18n.test.mjs` | Independent helper and missing-twin assertions | ✓ VERIFIED | Passes in fresh run |
| `test/wiki-phase-gate.test.mjs` | Exact same-slug href assertions across the corpus | ✓ VERIFIED | Passes in fresh run |
| `test/wiki-site.test.mjs` | Helper rows + WR-02 escape test | ✓ VERIFIED | 9-line adac5aca addition = WR-02 test only; passes |
| `test/wiki-route.test.mjs` | WR-01 styled-404 route test (added post-verification) | ✓ VERIFIED | 15-line adac5aca addition; passes over real HTTP for both languages — new covered_files entry |
| `test/wiki-mobile-menu.test.mjs` | Migrated FR input fixture | ✓ VERIFIED | Passes in fresh run |

### Key Link Verification

| From | To | Via | Status | Details |
|------|----|-----|--------|---------|
| `server.js` | `src/core/wiki-site.js` | Named import + call `switcherTarget(resolved.slug, lang, otherPages)` | ✓ WIRED | Re-grepped at HEAD: :85 import, :14646 call with `resolved.slug`, `lang`, `otherPages` |
| `src/core/wiki-site.js` | Rendered wiki switcher | `langSwitchTarget` used for href (escaped, WR-02); null selects disabled span | ✓ WIRED | Proven live: 66/66 byte parity incl. all switcher anchors and both disabled 404s |
| `145-01-PLAN.md` | `test/helpers/server.mjs` | Isolated HTTP collector loads the harness from each source tree | ✓ WIRED | Fresh replay booted the harness from the pinned baseline worktree AND from the active repo — two isolated boots |

### Data-Flow Trace (Level 4)

| Artifact | Data Variable | Source | Produces Real Data | Status |
|----------|---------------|--------|--------------------|--------|
| `server.js` handleWiki | `langSwitchTarget` | `switcherTarget(resolved.slug, lang, otherPages)` — real corpus map from `loadWikiLang` | Yes — live GET responses carry real twin hrefs in 66/66 replay | ✓ FLOWING |
| `renderPage` switcher anchor | `href` | `escapeHtml(langSwitchTarget)` pass-through | Yes — href present and byte-identical in 64/64 captured 200 bodies | ✓ FLOWING |

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
|----------|---------|--------|--------|
| 66-route anonymous HTML parity vs pinned baseline, post-guard HEAD | Replicated gate script (`/tmp/opencode/phase145-reverify-gate.mjs`): same route collector + invariants + byte compare, baseline worktree `d25fc3fd4a…` vs HEAD `4e409867` | `{"compared":66,"mismatches":[]}`; 64×200 + 2×404 both trees | ✓ PASS |
| WR-01: Object.prototype member slug answers styled 404 | `node --test test/wiki-route.test.mjs` (named test) | `✔ Object.prototype member slug (constructor) answers the styled 404, never a 200 empty page` — both languages, real HTTP | ✓ PASS |
| WR-02: switcher href HTML-escaped | `node --test test/wiki-site.test.mjs` (named test) | `✔ renderPage: language switcher href is HTML-escaped (WR-02)`; raw value never reaches the attribute | ✓ PASS |
| Wiki fence (all `test/wiki-*.test.mjs`) | `node --test --test-concurrency=2 test/wiki-*.test.mjs` | tests 189 · pass 189 · fail 0 · skipped 0 | ✓ PASS |
| Full suite baseline | `npm test` (run once) | tests 3371 · pass 3339 · fail 0 · cancelled 0 · skipped 32 · todo 0; exit 0 | ✓ PASS |
| Clean tree / whitespace | `git status --porcelain -- . ':!.planning'`; `git diff --check HEAD -- ':!.planning'` | Empty; clean | ✓ PASS |

**Replay-mode note:** the plan's `run_gate before` REPLAY wrapper aborts at its `cmp package-lock.json` guard because the lockfile legitimately drifted in later phases (146/147). The gate's executable logic was replicated verbatim (route collector, corpus invariants, per-route status/content-type/article/chrome/404 assertions, raw byte compare) — only the lockfile byte-equality guard, which checks corpus provenance not render behavior, was omitted. The 66/66 result is a genuine independent replay, not accepted from narration.

### Probe Execution

| Probe | Command | Result | Status |
|-------|---------|--------|--------|
| Phase 145 render gate (plan-declared probe) | Replicated collector/compare (see above) | exit 0; 66/66 byte matches | PASS |

No conventional `scripts/*/tests/probe-*.sh` probes are declared for this phase.

### Requirements Coverage

| Requirement | Source Plan | Description | Status | Evidence |
|-------------|------------|-------------|--------|----------|
| WIKI-01 | 145-01-PLAN.md (`requirements: [WIKI-01]`) | "Missing slug → disabled switcher" rule in exactly one place — the tested `wiki-site.js` helper — with server.js calling it (dedupe; behavior byte-identical, fence green) | ✓ SATISFIED | Truths 1–6 fresh at HEAD; WR-01/WR-02 harden the same surface without moving behavior (66/66 parity) |

No orphaned requirements.

### Anti-Patterns Found

| File | Line | Pattern | Severity | Impact |
|------|------|---------|----------|--------|
| — | — | None | — | Phase-touched files re-scanned at HEAD for TBD/FIXME/XXX/TODO/HACK/placeholder/not-implemented: clean. WR-01/WR-02 rationale comments are decision records, not debt markers. |

### Human Verification Required

None — every must-have resolved programmatically with fresh verifier-executed evidence (independent 66/66 byte replay at HEAD + fence 189/189 + full suite 3371/0/32 + WR-01/WR-02 named tests). No visual, real-time, or external-service surface introduced; public HTML remains byte-identical by proof.

### Gaps Summary

No gaps. The dedupe remains real and singular, and the post-verification hardening (adac5aca: WR-01 own-property page lookup, WR-02 switcher href escape) is now itself verified behaviorally — `/wiki/{lang}/constructor` answers the styled 404, non-ASCII caller targets are escaped, legitimate URLs render byte-identically (66/66 replay vs the shipped pin at current HEAD). The stale covered_digest is refreshed and covered_files gains `test/wiki-route.test.mjs` (WR-01 evidence). Full-suite baseline held (counts grew only by added tests, zero failures).

---

_Verified: 2026-12-05T09:05:00Z_
_Verifier: the agent (gsd-verifier)_
