# Pitfalls Research — v3.21 Stabilization & Debt Clearing

**Domain:** Stabilization/debt-clearing on an existing self-hosted, zero-dependency PM app (14k-line server.js, Vite SPA, node:test + Playwright suite, 3368-test baseline)
**Researched:** 2026-12-04
**Confidence:** HIGH (grounded in codebase grep + v3.17/v3.16/v3.12 milestone records in .planning/; not generic advice)

**Context that shapes every pitfall below:** this milestone *touches nothing new*. Every item modifies shipped, owner-accepted behavior under three hard constraints (zero deps, zero DDL, zero pin moves; 3368/0 baseline holds). The dominant failure mode for this whole milestone is **the fix changing shipped behavior while "just cleaning up"** — the v3.14 prettier milestone and v3.12 TS-01/TS-02 are the in-repo precedents for doing this safely (assertions byte-identical, diff gates, annotate-not-rewrite).

---

## Critical Pitfalls

### Pitfall 1: Removing `switcherTarget` deletes the only canonical form of a locked security rule

**What goes wrong:**
`switcherTarget` (src/core/wiki-site.js:76-81) looks like dead code, but it is the unit-tested canonical form of the locked rule *"missing twin slug → disabled span, never a link, never a redirect"* (T-135-07, v3.17 security table). server.js:14214 re-implements the same predicate inline at the renderPage call site. The naive "remove dead export" fix deletes ~40 lines of tests in wiki-i18n.test.mjs and wiki-phase-gate.test.mjs that pin that rule — leaving the *inline duplicate* as the only implementation, now untested at the unit level. Worse: the v3.17 audit explicitly recorded the debt as "two sources of truth" — deleting one source (the tested one) is the opposite of the fix.

**Why it happens:**
The PROJECT.md wording says "remove dead `switcherTarget`" and grep confirms no production caller. Reading only that line, deletion looks like a pure cleanup. The audit record (v3.17-MILESTONE-AUDIT.md W1) and 135-VALIDATION.md say the *intent* was deduplication, not deletion.

**How to avoid:**
Wire server.js's renderPage call site to call `switcherTarget` and delete the inline duplicate — behavior-preserving dedupe, all 40+ existing tests stay green, single source of truth restored. Only fall back to deletion (helper + its tests together, one commit) if the owner rules the duplicate server-side is the survivor — and then port the corpus tests to target the survivor first. Never delete helper and duplicate independently.

**Warning signs:**
A plan that says "delete export + delete tests" without saying which implementation now carries the locked rule; a diff that touches wiki-i18n.test.mjs assertions (the v3.12 R-25 discipline: assertions unchanged unless the rule itself changed, which it hasn't).

**Phase to address:**
The wiki-debt phase — as its first task, before any search-empty-state or breadcrumb work (the fence additions later in that phase depend on knowing which implementation is canonical).

---

### Pitfall 2: The wiki Playwright fence becomes the 4th CI flake

**What goes wrong:**
The v3.17 record notes the wiki has *no browser-level fence* — WIKI-09's live-server switcher wiring was "mirrored in tests, never observed over HTTP." The obvious fix is a Playwright spec. Done carelessly it imports the classic flake sources this repo already fought and defeated elsewhere (v2.3 Phase 62/63: `networkidle` waits, sleeps, un-awaited debounced writes, coordinate-clicks). A flaky wiki fence is worse than no fence: it re-opens the "documented flake" baseline the project spent v3.9–v3.12 closing, and the milestone's own goal is 0-fail.

**Why it happens:**
The wiki is public/unauthenticated (no login fixture needed — actually a simplification), but client-side search is debounced, screenshots pipeline exists, and EN/FR switcher involves navigation. Copy-paste from older specs that predate the v2.3 de-flake discipline brings back banned patterns.

**How to avoid:**
Follow the established in-repo contract (v2.3 record): no sleeps, no `networkidle`, no weakened assertions; semantic waits (`waitForResponse` arm-before-act, `expect(locator)` auto-retry); role-based queries. Fence exactly the three debt items + the locked switcher rule over HTTP (disabled span vs anchor on an unpaired slug, `/wiki/en/tasks` ↔ `/wiki/fr/tasks`, empty-state renders on a zero-hit query, 404 breadcrumb shows a non-empty anchor). Prove determinism the way Phase 63 did: 10× green at retries=0 before merge. Keep the spec to a handful of assertions — a fence that asserts the whole wiki is a flake generator.

**Warning signs:**
Any `waitForTimeout`/`sleep` in the new spec; assertions on pixel/geometry (the screenshot pipeline does that separately, don't duplicate it); CI retries masking a first-run red.

**Phase to address:**
The wiki-debt phase, as its final task (after switcherTarget is canonical and the empty-state/404 fixes exist — the fence asserts fixed behavior, so it must come last).

---

### Pitfall 3: Wiring `api.oidcMode` re-introduces mode-aware UI that was removed at owner request

**What goes wrong:**
`api.oidcMode` (src/core/api.js:165, state set at :243 from a boot-frozen enum in /api/config) has no UI consumer. "Wire it up" invites building a mode badge/hint in the auth UI — but v3.16's record says exactly that was removed post-UAT at owner request: *"mode-aware UI hint removed at owner request; disclosure = boot log + DEPLOY.md."* And src/pages/auth.js:92 documents the field stays *for contract tests only*. The worst outcome is also the subtlest: if the getter is removed instead, the /api/config contract test and the byte-frozen v3.16 response shape may drift, breaking the "three-mode auth contract" pin.

**Why it happens:**
The milestone bullet says "wire up **or remove**" — an open decision. An executor picks "wire up" because it feels like more value, and re-litigates an owner ruling recorded in PROJECT.md.

**How to avoid:**
Two safe dispositions only: (a) **remove** the getter (client-side only — `state.oidcMode` population and the /api/config payload stay byte-identical; delete api.js:165-167 and fix any consumer; confirm the contract test reads `r.data.oidcMode`, not the getter) or (b) **wire** it to an owner-approved, non-mode-revealing consumer. The getter itself is client state — removing it cannot touch the fail-closed boot derivation on the server; do not "defensively" touch server.js or /api/config. If a UI consumer is wanted, ask the owner first (the v3.16 removal was an explicit ruling).

**Warning signs:**
A plan that renders `oidcMode` anywhere in src/pages/; a diff touching server.js OIDC boot code or the /api/config payload for this item (any such diff = STOP — the v3.16 contract is fail-closed and boot-derived, and its response shape is test-pinned).

**Phase to address:**
The OIDC-debt phase (or fold into the wiki-debt phase only if the roadmap keeps debt-clearing as one phase — but it must be its own gated task with the "no UI, no server diff" check).

---

### Pitfall 4: Flake fixes that mask timing races instead of fixing them — and TMPDIR moves that change the failure

**What goes wrong:**
Three flake families, three different masks:
- **group-mappings PATCH ladder** — retrying a PATCH until 200 hides a real ordering bug (e.g. an audit write or reconcile pass racing the response). The v3.13 sweep-fix precedent is the standard: fix the server code path (the ~9% overlap flake was "the missing code path, not test timing").
- **tfa-multi-factor T2** — sprinkling waits makes the test pass locally and stay flaky on slower CI runners; it also *slows the suite*, which increases every other timing window (flake contagion).
- **TMPDIR=/dev/shm for backup-scheduler overlap** — this is a *host-environment* change (usrquota on /tmp), not a code fix. It can silently change what the test exercises (tmpfs has different fsync/latency characteristics) and won't reproduce on a dev machine with a normal /tmp — so a "green" run may prove nothing about the original failure mode.
Also: backup-scheduler already had a proper fix in v3.13 (60s wall-clock deadline with stage-in-error diagnostics, SF-03). If overlap still flakes, re-check whether that fix regressed before adding environment workarounds.

**Why it happens:**
"Make CI green" is the visible goal; the project's own discipline (v3.12: deterministic waits, root cause proven by trace evidence, ×20 isolated reproduction before closing a park) is the part that gets skipped under time pressure.

**How to avoid:**
For each family: reproduce in isolation ×20 first (R-16 park-closing precedent). Prove root cause (trace/log evidence) before touching anything. Prefer server-path fixes or deterministic seams (fixed-now injection, the D-06 pattern) over retries and sleeps. If TMPDIR=/dev/shm is chosen, document it as an *accepted environment mitigation with the original failure mode recorded*, not as a fix — and keep the test runnable (if slow) on default /tmp. Assert-pinning discipline: assertions byte-identical unless the assertion itself was wrong (v3.12 diff gates).

**Warning signs:**
A plan adding `retry`, larger timeouts, or `setExclusive`-style serialization without a root-cause note; the suite getting slower; a flake "fixed" only on the CI runner config; the backup-scheduler D-06 diagnostics (stage-in-error) no longer firing when it fails.

**Phase to address:**
The CI-flake phase — one phase covering all three families (they share the ×20-repro + root-cause discipline), executed *before* the lint phase so the final full-suite gate runs on stabilized CI.

---

### Pitfall 5: Lint cleanup auto-fix churn across server.js breaks test pins and dead-code references

**What goes wrong:**
v3.18 accepted ~16 eslint errors / 10 files. Clearing them in a 14k-line server.js with autofix invites: (a) `--fix` reformatting far beyond the error sites (prettier churn — the v3.14 prettier milestone needed *four zone commits* to keep that reviewable); (b) removing "unused" bindings that are actually load-bearing for test pins — v3.10's lint exit-0 had to add **2 D-12 annotations** precisely because source-scrape pins pointed at lint-dead code; (c) weakening rules (`no-unused-vars` → warn) to "go green" — which defeats the gate; (d) the "empty catch body → add comment" class silently swallowing errors.

**Why it happens:**
"Lint errors" reads as mechanical; the pins (data-a 634 / data-v 94 / data-r 64 / verbs 86 and source-scrape pins) live in tests, not in lint's field of view.

**How to avoid:**
Follow the v3.10 precedent exactly: enumerate allowed fix classes first (unused bindings, catch-body emptying, dead assignments, regex quantifiers, escapes, grep-verified deletions), fix manually per class, run the **full suite + i18n scan + pin counts after each class**, never `eslint --fix` wholesale. Rules unchanged — the gate gets green by fixing code, not by editing config. If a "fix" would remove code referenced by a test pin, annotate the pin (D-12) in the same commit.

**Warning signs:**
A diff over ~10 files in server.js regions with no lint error; the pin counts (data-a/data-v/data-r/verbs) moving at all — they are NET-ZERO by milestone constraint; `.eslintrc`/flat-config in the diff.

**Phase to address:**
The lint phase — last phase of the milestone, so its full-suite gate doubles as the milestone's 3368/0 close-out verification.

---

## Technical Debt Patterns

| Shortcut | Immediate Benefit | Long-term Cost | When Acceptable |
|----------|-------------------|----------------|-----------------|
| Delete dead export + its tests | smaller surface | locked rule loses its canonical, tested form (Pitfall 1) | never — dedupe instead |
| Retry/until-200 in flaky tests | green CI today | masks real ordering bugs; flake resurfaces on slow runners | never — root cause first |
| `TMPDIR=/dev/shm` in CI only | green backup-scheduler test | failure mode unrecorded; unreproducible locally | only with the original failure mode documented as accepted mitigation |
| eslint rule weakening | instant green | gate stops protecting anything | never (v3.10 precedent: fix code, not config) |
| Removing the inert getter *and* its /api/config population | tidy | breaks byte-frozen v3.16 contract test | never — getter is client-side only; payload stays |
| Playwright fence asserting everything about the wiki | thorough feeling | flake generator; reintroduces documented-flake era | never — fence the 4 debt behaviors, 10× determinism proof |

## Integration Gotchas

| Surface | Common Mistake | Correct Approach |
|-------------|----------------|------------------|
| server.js renderPage call site | touching the inline switcher predicate without replacing it with `switcherTarget` | single commit: call site uses helper, duplicate deleted, corpus tests untouched |
| /api/config | treating `oidcMode` removal as server work | client getter only; server payload + boot derivation byte-identical |
| CI runner env | mixing TMPDIR change into a code commit | environment change documented separately (owner decision, usrquota vs shm) |
| eslint config | "fixing" the gate by editing config | config out of scope; errors fixed in the 5 allowed classes |

## "Looks Done But Isn't" Checklist

- [ ] **switcherTarget:** one source of truth — grep confirms exactly one implementation (helper OR inline, not both, not zero)
- [ ] **Search empty state:** zero-hit query renders keyed empty state in *both* EN and FR chrome (labels ×5? — wiki chrome is hardcoded EN/FR dict; FR glossary-verified)
- [ ] **404 breadcrumb:** unpaired/unmapped slug renders non-empty anchor AND the disabled-switcher rule still holds (never a redirect)
- [ ] **oidcMode:** getter removed (or wired) with /api/config payload byte-identical — contract test green untouched
- [ ] **Wiki Playwright fence:** passes 10× at retries=0, zero sleeps/networkidle, covers switcher-over-HTTP (the WIKI-09 gap), empty state, 404 breadcrumb
- [ ] **Flakes:** each family reproduced ×20 isolated before fix; fix is code-path or documented environment mitigation
- [ ] **Lint:** gates green with config untouched; pin counts data-a/data-v/data-r/verbs NET-ZERO
- [ ] **Baseline:** full suite ≥3368 tests / 0 fail / 32 skipped on the final gate — count may improve (fence adds tests), never degrade

## Recovery Strategies

| Pitfall | Recovery Cost | Recovery Steps |
|---------|---------------|----------------|
| switcherTarget deleted with tests | LOW | revert commit; re-do as dedupe (all tests are in-repo, restorable) |
| Wiki fence flaky in CI | MEDIUM | park it documented (v3.12 pattern), fix waits, 10× proof before re-enabling — do not add retries |
| /api/config payload drifted | MEDIUM | revert server diff; contract test is the oracle — it is byte-pinned |
| Flake "fix" masked a real bug | MEDIUM | revert retry layer, reproduce ×20, apply v3.13-style code-path fix |
| Lint fix broke a test pin | LOW | restore binding, add D-12 annotation to the pin referencing the dead code |

## Pitfall-to-Phase Mapping

| Pitfall | Prevention Phase | Verification |
|---------|------------------|--------------|
| 1 switcherTarget deletion vs dedupe | Wiki-debt phase, task 1 | grep = single implementation; wiki-i18n corpus tests green untouched |
| 2 flaky wiki fence | Wiki-debt phase, final task | 10× green retries=0; no banned waits in diff |
| 3 oidcMode wiring re-litigates owner ruling | OIDC-debt task | diff touches api.js getter only; /api/config contract test green; no src/pages diff without owner sign-off |
| 4 masking flakes | CI-flake phase (before lint phase) | ×20 isolated repro logged per family; assertions byte-identical |
| 5 lint churn / pin drift | Lint phase (last) | eslint config unchanged; pin counts NET-ZERO; full suite 3368+/0 fail |

## Suggested Phase Ordering (roadmap implication)

Wiki-debt → OIDC-getter → CI-flakes → Lint. Rationale: wiki fence and getter are independent code work best done first while the suite is stable; flake stabilization must precede lint so lint's full-suite gate is trustworthy; lint is last because its exit-0 close-out *is* the milestone's "fully green baseline" proof.

## Sources

- `.planning/PROJECT.md` (v3.16/v3.17/v3.20 records, v3.21 milestone definition, constraints)
- `.planning/v3.17-MILESTONE-AUDIT.md` W1 (switcherTarget = two sources of truth)
- `.planning/milestones/v3.17-phases/135-wiki-site-at-wiki/` (135-05-PLAN, 135-VALIDATION WIKI-09, 135-SECURITY T-135-07)
- `src/core/wiki-site.js:76-81`, `src/core/api.js:34/165/243`, `src/pages/auth.js:92` (grep-verified)
- `test/wiki-i18n.test.mjs`, `test/wiki-phase-gate.test.mjs` (test coupling to switcherTarget)
- In-repo precedents: v3.10 lint exit-0 (allowed classes, D-12 annotations), v3.12 TS-01/TS-02 (deterministic waits, assertion diff gates), v3.13 SF-01–04 (fix-the-code-path, ×20 repro), v3.14 (zone commits for repo-wide churn), v2.3 Phase 62/63 (Playwright de-flake discipline)

---
*Pitfalls research for: v3.21 Stabilization & Debt Clearing*
*Researched: 2026-12-04*
