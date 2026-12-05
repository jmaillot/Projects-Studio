---
phase: "146"
slug: "playwright-wiki-fence-oidc-getter-cleanup"
verified: "2026-12-05T17:01:52Z"
status: passed
score: 4/4 must-haves verified
behavior_unverified: 0
overrides_applied: 0
re_verification:
  previous_status: passed
  previous_score: 4/4
  gaps_closed: []
  gaps_remaining: []
  regressions: []
  trigger: "covered_digest went STALE — Phase 147 bumped package.json (version-only 3.21.4→3.21.5), which is in 146's covered_files. Explained diff; no behavioral file in 146's covered set changed."
  evidence: "git diff --name-only baa13ce8..HEAD confirms: only .planning docs, CHANGELOG.md, package.json, package-lock.json and Phase 147's own test files changed. .github/workflows/ci.yml, e2e/*, src/core/api.js all byte-identical since baa13ce8."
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
covered_digest: "v2:sha256:111ba7751aea22d0559c38810888442210e894d916730db1260add788cadbe3d"
---

# Phase 146: Playwright Wiki Fence + OIDC Getter Cleanup — Verification Report

**Phase Goal:** The wiki is fenced at the HTTP level by a new Playwright spec pinning fixed behavior (closing the WIKI-09 audit gap), and the inert `api.oidcMode` client getter is removed with zero UI or server change.
**Verified:** 2026-12-05T17:01:52Z (this re-verification session, fresh against current HEAD 4e409867)
**Status:** passed
**Re-verification:** Yes — digest-refresh after Phase 147's version-only package.json bump

## Re-Verification Context

The prior verification (committed `baa13ce8`, status passed, 4/4) went digest-STALE because Phase 147 changed `package.json` — a version-only bump (3.21.4 → 3.21.5, release prep). This is an **explained diff, not a failure**: no behavioral file in 146's covered set changed since `baa13ce8` (confirmed by `git diff --name-only baa13ce8..HEAD` in this session: only `.planning/*` docs, `CHANGELOG.md`, `package.json`, `package-lock.json`, and Phase 147's own test files — `test/backup-scheduler.test.mjs`, `test/group-mappings-api.test.mjs`, `test/helpers/server.mjs`, `test/release-identity.test.mjs` — changed). All 4 must-haves were re-verified fresh with new behavioral evidence gathered in this session; none of the prior report's evidence was trusted.

## Goal Achievement

### Observable Truths (Success Criteria)

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| 1 | New `e2e/wiki.spec.mjs` covers public reachability, EN/FR switcher incl. missing-slug disabled case, search rendering — existing devDep, harness pattern, no sleeps/networkidle/weakened assertions | ✓ VERIFIED | Re-read this session (file byte-identical since `baa13ce8`): 4 cases with no-follow HTTP GETs (`maxRedirects: 0`), browser navigation, EN→FR→EN switcher round-trip, disabled switcher on the accessible contract (`aria-disabled="true"` + absent href), absent FR twin genuine 404, `/wiki/en/constructor` full-chrome 404 (WR-01), search rendering over live same-origin `/wiki/en/search-index.json` asserted before input. The single grep hit for `waitForTimeout\|networkidle` is the line-13 comment stating the policy itself — zero actual usage. Dedicated config `e2e/wiki.playwright.config.mjs` (workers:1, own port 4320) confirmed; shared config carve-out at `e2e/playwright.config.mjs:17`; CI `wiki-fence` job at `.github/workflows/ci.yml:53`; `e2e:wiki` script at `package.json:23`. No new deps. |
| 2 | Wiki fence passes 10× consecutive at retries=0 — not a 4th CI flake | ✓ VERIFIED | **Fresh run in this session:** `npm run e2e:wiki` → exit 0, **40 passed** (4 cases × 10, `--repeat-ea --retries=0 --workers=1`) in 18.0s — no flaky, no skipped. Gate flags re-confirmed at `e2e/run-wiki.mjs:101` (`gate: ['--repeat-ea','--retries=0','--workers=1']`) and `retries: 0` pinned at `e2e/wiki.playwright.config.mjs:48`. CI wiki-fence job still wired and independent (no `needs:`/`continue-on-error`). |
| 3 | `api.oidcMode` getter/state/ingest removed from `src/core/api.js`; no UI consumer or dangling reference; 137-SSO-AUDIT annotated (annotate-not-rewrite) | ✓ VERIFIED | `src/core/api.js` byte-identical since `baa13ce8`. Fresh census (`grep -rn -w oidcMode src/ e2e/ test/`): matches are comment-only in client src (`api.js:231,235` — the Phase 146 D-06/D-07 annotation; `auth.js:92` — pre-existing D-133-3 note) + server-contract test evidence (`test/oidc-sso.test.mjs:904,935,939,952-954` — server `/api/config` field, intentionally untouched). Zero executable client references. `oidcEnabled`/`oidcSsoOnly` getters intact (sign-in unaffected — sign-in covered by passing OIDC gate tests). 137-SSO-AUDIT file not rewritten. |
| 4 | Server `/api/config` oidc field untouched — byte-pins and doc-contract tests pass unchanged; any server.js OIDC diff is a STOP | ✓ VERIFIED | STOP guard re-run in this session: `git diff 37c8284 HEAD -- server.js src/server/oidc.js src/auth.js src/core/auth.js` → **empty** (byte-identical). Scope guard re-run: `git diff --name-only 37c8284 HEAD -- ':!.planning'` shows only the phase's allowed paths plus Phase 147's own later-phase files (CHANGELOG, package-lock.json, test/backup-scheduler/group-mappings/helpers/release-identity) — all Phase 147 scope, none server-side. **Fresh run:** `node --test --test-concurrency=2 test/oidc-byte-pin.test.mjs test/oidc-docs.test.mjs test/oidc-gates.test.mjs` → **30 pass / 0 fail** (338 ms), exit 0. |

**Score:** 4/4 truths verified (0 present-but-behavior-unverified)

### Required Artifacts

| Artifact | Expected | Status | Details |
|----------|----------|--------|---------|
| `e2e/wiki.spec.mjs` | 4 anonymous fence cases over real HTTP | ✓ VERIFIED | Substantive, byte-identical since `baa13ce8`, loaded by the wiki config (wired) |
| `e2e/wiki.playwright.config.mjs` | Dedicated config, retries=0, workers=1 | ✓ VERIFIED | `retries: 0` at line 48; webServer via e2e/server.mjs staging runner |
| `e2e/run-wiki.mjs` | Disposable staged-source runner + 10× gate | ✓ VERIFIED | Gate flags at line 101; `e2e:wiki` npm script wired |
| `e2e/playwright.config.mjs` testIgnore | wiki.spec.mjs carve-out | ✓ VERIFIED | Line 17 |
| `.github/workflows/ci.yml` wiki-fence job | Independent CI gate | ✓ VERIFIED | Job at line 53, no needs/continue-on-error, trace artifact on failure |
| `package.json` `e2e:wiki` | Script alias only | ✓ VERIFIED | `"e2e:wiki": "node e2e/run-wiki.mjs"` at line 23; the 3.21.5 version bump is Phase 147's release prep — explained diff |
| `src/core/api.js` | oidcMode removed + annotation | ✓ VERIFIED | Byte-identical since `baa13ce8`; comment-only annotation at 231–235 |

### Key Link Verification

| From | To | Via | Status | Details |
|------|----|-----|--------|---------|
| `npm run e2e:wiki` | `e2e/run-wiki.mjs` | package.json script | ✓ WIRED | Executed by this verifier (40 passed) |
| wiki config | `e2e/server.mjs` webServer | config webServer | ✓ WIRED | Same boot path as main suite |
| shared config | wiki spec exclusion | `testIgnore` | ✓ WIRED | Main suite collection excludes wiki.spec.mjs |
| `ci.yml` | `npm run e2e:wiki` | wiki-fence job step | ✓ WIRED | Independent job on every push |
| UI (`src/pages/auth.js`) | removed getter | grep census | ✓ WIRED | Zero executable consumers; comment-only note pre-existing |

### Behavioral Spot-Checks (run fresh in this session)

| Behavior | Command | Result | Status |
|----------|---------|--------|--------|
| Full 10× retries=0 gate | `npm run e2e:wiki` | exit 0, **40 passed** (18.0 s), no flaky/skipped | ✓ PASS |
| OIDC byte-pin + doc-contract + gates | `node --test --test-concurrency=2 test/oidc-byte-pin.test.mjs test/oidc-docs.test.mjs test/oidc-gates.test.mjs` | **30 pass / 0 fail** (338 ms) | ✓ PASS |
| Scope guard | `git diff --name-only 37c8284 HEAD -- ':!.planning'` | allowed paths + Phase 147's own files only | ✓ PASS |
| Server STOP guard | `git diff 37c8284 HEAD -- server.js src/server/oidc.js src/auth.js src/core/auth.js` | empty | ✓ PASS |
| Stale-digest cause | `git diff --name-only baa13ce8..HEAD` | no behavioral file in 146's covered set changed; only package.json + Phase 147 files | ✓ PASS |
| Sleep/networkidle census | `grep -n "waitForTimeout\|networkidle" e2e/wiki.spec.mjs` | single hit = the policy comment itself (line 13) | ✓ PASS |

### Requirements Coverage

| Requirement | Source Plan | Description | Status | Evidence |
|-------------|------------|-------------|--------|----------|
| WIKI-02 | 146-01 | Public wiki fenced over real HTTP by a permanent Playwright spec with a zero-retry CI gate | ✓ SATISFIED | SC1 + SC2 re-verified fresh; 40/40 fence run in this session |
| OIDC-01 | 146-02 | Dead client oidcMode removed; server contract preserved | ✓ SATISFIED | SC3 + SC4 re-verified fresh; 30/0 pin tests; empty server diff |

No orphaned requirements — REQUIREMENTS mapping for this phase is WIKI-02, OIDC-01, both claimed and satisfied.

### Anti-Patterns Found

| File | Line | Pattern | Severity | Impact |
|------|------|---------|----------|--------|
| — | — | None found in the changed paths (no TBD/FIXME/TODO, no stub returns, no sleeps/networkidle usage) | — | — |

### Human Verification Required

None. All success criteria are machine-verifiable and were machine-verified fresh in this session.

### Gaps Summary

None. All four success criteria hold at current HEAD (4e409867), proven by commands run in this session. The stale digest was caused solely by Phase 147's version-only `package.json` bump — an explained diff with zero behavioral impact on this phase's deliverables.

---

_Verified: 2026-12-05T17:01:52Z_
_Verifier: the agent (gsd-verifier)_
