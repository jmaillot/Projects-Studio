---
phase: "146"
slug: "playwright-wiki-fence-oidc-getter-cleanup"
verified: "2026-12-05T00:00:00Z"
status: passed
score: 4/4 must-haves verified
behavior_unverified: 0
overrides_applied: 0
re_verification:
  previous_status: none
  notes: "Initial verification. All behavioral evidence gathered in this verifier session, not trusted from SUMMARY.md."
covered_files:
  - ".github/workflows/ci.yml"
  - "e2e/playwright.config.mjs"
  - "e2e/run-wiki.mjs"
  - "e2e/wiki.playwright.config.mjs"
  - "e2e/wiki.spec.mjs"
  - "e2e/server.mjs"
  - "package.json"
  - "src/core/api.js"
  - "test/oidc-byte-pin.test.mjs"
  - "test/oidc-docs.test.mjs"
  - "test/oidc-gates.test.mjs"
  - ".planning/phases/146-playwright-wiki-fence-oidc-getter-cleanup/146-01-PLAN.md"
  - ".planning/phases/146-playwright-wiki-fence-oidc-getter-cleanup/146-01-SUMMARY.md"
  - ".planning/phases/146-playwright-wiki-fence-oidc-getter-cleanup/146-02-PLAN.md"
  - ".planning/phases/146-playwright-wiki-fence-oidc-getter-cleanup/146-02-SUMMARY.md"
covered_digest: "v2:sha256:cb4e43230a9fa95dcc6f7e6a93bf7439f226b7b5882457d97733ec1ac370bad1"
---

# Phase 146: Playwright Wiki Fence + OIDC Getter Cleanup — Verification Report

**Phase Goal:** The wiki is fenced at the HTTP level by a new Playwright spec pinning fixed behavior (closing the WIKI-09 audit gap), and the inert `api.oidcMode` client getter is removed with zero UI or server change.
**Verified:** 2026-12-05 (this verifier session)
**Status:** passed
**Re-verification:** No — initial verification

## Goal Achievement

### Observable Truths (Success Criteria)

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| 1 | New `e2e/wiki.spec.mjs` covers public reachability, EN/FR switcher incl. missing-slug disabled case, search rendering — existing devDep, harness pattern, no sleeps/networkidle/weakened assertions | ✓ VERIFIED | Read the spec in full (100 lines, 4 cases): no-follow HTTP GETs with `maxRedirects: 0`, browser navigation, EN→FR→EN round-trip via the page's own switcher links, disabled switcher pinned on the accessible contract (`aria-disabled="true"` + absent href, D-09), absent FR twin genuine 404, `/wiki/en/constructor` 404 (WR-01, D-08), live same-origin `/wiki/en/search-index.json` response asserted before input (D-10, positive path only). Zero `waitForTimeout`/`networkidle`/fallback selectors. Google Fonts aborted pre-navigation only; all app requests real. Dedicated `e2e/wiki.playwright.config.mjs` reuses the harness pattern (workers:1, retries:0, own port 4320); shared config `testIgnore` carve-out confirmed at `e2e/playwright.config.mjs:17`. No new deps. |
| 2 | Wiki fence passes 10× consecutive at retries=0 — not a 4th CI flake | ✓ VERIFIED | **Run by this verifier:** `npm run e2e:wiki` → exit 0, **40 passed** (4 × 10, `--repeat-ea --retries=0 --workers=1`) in 17.6s; also `npm run build && npm run e2e:wiki -- --smoke` → 4 passed. Gate flags confirmed in `e2e/run-wiki.mjs:101` and `retries: 0` pinned in `e2e/wiki.playwright.config.mjs:48`. CI enforces it independently: `wiki-fence` job in `.github/workflows/ci.yml:53-71` (npm ci → build → chromium install → `npm run e2e:wiki`, failure-only trace upload), sibling to e2e, no `needs:`/`continue-on-error`. |
| 3 | `api.oidcMode` getter/state/ingest removed from `src/core/api.js`; no UI consumer or dangling reference; 137-SSO-AUDIT annotated (annotate-not-rewrite) | ✓ VERIFIED | `git diff` vs phase-start anchor `37c8284` shows exactly the three deletions (state key ~:34, getter ~:165, strict-gate ingest ~:243) plus the replacement annotation. `git grep -n -w oidcMode -- src e2e test` in this session: matches are comment-only in client src (`api.js:231,235` — the D-06/D-07 annotation recording the stale 137-SSO-AUDIT counts and the unchanged server field; `auth.js:92` — pre-existing D-133-3 note) + server-contract test evidence (`test/oidc-sso.test.mjs`). Zero executable client references. 137-SSO-AUDIT file not rewritten. |
| 4 | Server `/api/config` oidc field untouched — byte-pins and doc-contract tests pass unchanged; any server.js OIDC diff is a STOP | ✓ VERIFIED | `git diff --name-only 37c8284 HEAD -- ':!.planning'` = **exactly the 7 allowed paths** (ci.yml, e2e/playwright.config.mjs, e2e/run-wiki.mjs, e2e/wiki.playwright.config.mjs, e2e/wiki.spec.mjs, package.json, src/core/api.js). `git diff` vs anchor over `server.js`, `oidc.js`, `auth.js` → empty (byte-identical; no STOP condition). **Run by this verifier:** `node --test test/oidc-byte-pin.test.mjs test/oidc-docs.test.mjs test/oidc-gates.test.mjs` → **30 pass / 0 fail**. |

**Score:** 4/4 truths verified (0 present-but-behavior-unverified)

### Required Artifacts

| Artifact | Expected | Status | Details |
|----------|----------|--------|---------|
| `e2e/wiki.spec.mjs` | 4 anonymous fence cases over real HTTP | ✓ VERIFIED | 5.3 KB, substantive, loaded by the wiki config (wired) |
| `e2e/wiki.playwright.config.mjs` | Dedicated config, retries=0, workers=1 | ✓ VERIFIED | Port 4320, webServer via e2e/server.mjs staging runner |
| `e2e/run-wiki.mjs` | Disposable staged-source runner + 10× gate | ✓ VERIFIED | `e2e:wiki` npm script wired to it; gate flags confirmed |
| `e2e/playwright.config.mjs` testIgnore | wiki.spec.mjs carve-out | ✓ VERIFIED | Line 17, alongside the demo-locale precedent |
| `.github/workflows/ci.yml` wiki-fence job | Independent CI gate | ✓ VERIFIED | Job present, no needs/continue-on-error, trace artifact on failure |
| `package.json` `e2e:wiki` | Script alias only | ✓ VERIFIED | `"e2e:wiki": "node e2e/run-wiki.mjs"`; no new deps, no lockfile change |
| `src/core/api.js` | oidcMode removed + annotation | ✓ VERIFIED | Diff vs anchor = 3 deletions + comment; `oidcEnabled`/`oidcSsoOnly` getters intact (sign-in unaffected) |

### Key Link Verification

| From | To | Via | Status | Details |
|------|----|-----|--------|---------|
| `npm run e2e:wiki` | `e2e/run-wiki.mjs` | package.json script | ✓ WIRED | Script present and executed by this verifier |
| wiki config | `e2e/server.mjs` webServer | config webServer | ✓ WIRED | Same boot path as main suite (D-02) |
| shared config | wiki spec exclusion | `testIgnore` | ✓ WIRED | Main suite collection excludes wiki.spec.mjs |
| `ci.yml` | `npm run e2e:wiki` | wiki-fence job step | ✓ WIRED | Independent job, runs the gate on every push |
| UI (`src/pages/auth.js`) | removed getter | grep census | ✓ WIRED | Zero executable consumers; comment-only note pre-existing |

### Behavioral Spot-Checks (run in this session)

| Behavior | Command | Result | Status |
|----------|---------|--------|--------|
| Build + wiki smoke | `npm run build && npm run e2e:wiki -- --smoke` | build ✓ (455 ms); **4 passed** (3.2 s) | ✓ PASS |
| Full 10× retries=0 gate | `npm run e2e:wiki` | exit 0, **40 passed** (17.6 s), no flaky/skipped | ✓ PASS |
| OIDC byte-pin + doc-contract + gates | `node --test test/oidc-byte-pin.test.mjs test/oidc-docs.test.mjs test/oidc-gates.test.mjs` | **30 pass / 0 fail** | ✓ PASS |
| Scope guard | `git diff --name-only 37c8284 HEAD -- ':!.planning'` | exactly the 7 allowed paths | ✓ PASS |
| Server STOP guard | `git diff 37c8284 HEAD -- server.js oidc.js auth.js` | empty | ✓ PASS |

### Requirements Coverage

| Requirement | Source Plan | Description | Status | Evidence |
|-------------|------------|-------------|--------|----------|
| WIKI-02 | 146-01 | Public wiki fenced over real HTTP by a permanent Playwright spec with a zero-retry CI gate | ✓ SATISFIED | SC1 + SC2 verified above; CI wiki-fence job |
| OIDC-01 | 146-02 | Dead client oidcMode removed; server contract preserved | ✓ SATISFIED | SC3 + SC4 verified above; 30/0 pin tests |

No orphaned requirements — REQUIREMENTS mapping for this phase is WIKI-02, OIDC-01, both claimed and satisfied.

### Anti-Patterns Found

| File | Line | Pattern | Severity | Impact |
|------|------|---------|----------|--------|
| — | — | None found in the 7 changed paths (no TBD/FIXME/TODO, no stub returns, no sleeps/networkidle) | — | — |

Note: out-of-scope discoveries reported by 146-02 (flaky `test/backup-scheduler.test.mjs:171` under full-suite load; stale 3368 ROADMAP baseline vs 3370 actual) were correctly *not* fixed in-phase — both are Phase 147 scope per the roadmap. Not gaps for this phase.

### Human Verification Required

None. All success criteria are machine-verifiable and were machine-verified in this session. The 8-test UAT (146-UAT.md, all passed) additionally covered cold start, anonymous reachability, switcher round-trip, missing-slug case, search, 10× stability, sign-in unaffected, and server no-diff.

### Gaps Summary

None. All four success criteria hold in the committed codebase, proven by commands run by this verifier (not trusted from SUMMARY.md):

1. The fence spec exists, is substantive, wired (dedicated config + runner + npm script + shared-config carve-out + CI job), and pins exactly the contracted behavior without pinning owner-deferred debt.
2. The gate is demonstrably stable: 40/40 at retries=0, re-run fresh in this session.
3. The dead client getter surface is fully removed with the required annotate-not-rewrite evidence comment; grep census shows comment-only remnants, all legitimately accounted.
4. The server contract is byte-untouched (empty diff over server.js/oidc.js/auth.js) and its 30 pin/doc/gate tests pass unchanged.

---

_Verified: 2026-12-05_
_Verifier: the agent (gsd-verifier)_
