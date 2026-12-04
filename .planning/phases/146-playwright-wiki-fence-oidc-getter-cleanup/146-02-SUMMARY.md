---
phase: 146-playwright-wiki-fence-oidc-getter-cleanup
plan: "02"
subsystem: client-oidc-cleanup
tags: [dead-code, oidc, api-client, historical-audit, verification]
requires:
  - 146-01 wiki fence + CI gate (wave dependency: integrated gates)
  - server.js /api/config boot-frozen contract (untouched)
provides:
  - src/core/api.js without the dead oidcMode state/getter/ingest
  - Historical-audit annotation at the old ingest site (D-07)
affects: []
tech-stack:
  added: []
  patterns: [annotate-not-rewrite, census-not-zero-grep]
key-files:
  created: []
  modified: [src/core/api.js]
decisions:
  - Census disposition per plan verify: client-src matches are comment-only (api.js D-06/D-07 annotation, auth.js D-133-3 removal note); test matches are server-contract evidence (oidc-sso live test) — raw grep zero-count was never the bar
  - Flaky backup-scheduler test + stale 3368 baseline reported, not fixed (plan forbids touching Phase 147/deferred issues); logged to deferred-items.md and WINDOWS.md
metrics:
  duration: ~35m
  completed: 2026-12-04
status: complete
commits: 1
plan_head_before: 4fc267bddf678cf346e325775643e12f5b980243
plan_head_after: 5bb863d1
actuals:
  tokens: 6000
  tasks: 2
  commits: 1
---

# Phase 146 Plan 02: OIDC Client Getter Cleanup + Integrated Verification Summary

**One-liner:** Removed the dead client `oidcMode` state key, getter and boot ingest from `src/core/api.js` with a historical-audit annotation, verified against the byte/doc/gate pins and the combined-source wiki (40× retries=0) and unit gates.

## Phase Start Anchor → Verified HEAD

- Phase start source anchor: `37c8284877a6fd701318d18aab0d31bc584da081`
- plan_head_before: `4fc267bd` · Task 1 commit: `5bb863d1` · plan_head_after / verified HEAD: `5bb863d1`

## Task 1 — Dead Client Handling Removal (tracer, tdd)

**RED (baseline census, pre-edit):** `git grep -n -w oidcMode -- src e2e test` showed the three executable client refs (api.js:34 state, :165–166 getter, :243 ingest) plus legitimate comments (auth.js:92 removal note) and server-contract test evidence (oidc-sso.test.mjs). The no-executable-client-reference condition was red as expected; the no-diff guard vs the anchor was already clean.

**GREEN (pre-edit live gate):** `node --test --test-name-pattern='anonymous /api/config carries the boot-derived oidcMode' test/oidc-sso.test.mjs` → 1 pass (two-boot enum/null + no-credential assertions), before any edit.

**Edit (D-06/D-07, single file):** deleted the `oidcMode` state key with its rationale, the getter with its rationale, and the strict-gate ingest assignment; replaced the ingest comment with the Phase 146 annotation recording the removal, the stale 137-SSO-AUDIT client-side grep counts, and the unchanged boot-frozen `/api/config` field. Net diff: 7 insertions, 13 deletions, `src/core/api.js` only.

**Post-edit gates:**

| Gate | Verdict |
|---|---|
| `git grep -n -w oidcMode -- src e2e test` | comment-only in client src (api.js annotation ×2, auth.js note) + untouched server-contract test evidence — zero executable refs |
| no-diff guard vs anchor (server.js, oidc.js, auth.js, 4 pin tests, 137-SSO-AUDIT) | exit 0, byte-identical |
| live `/api/config` boot-derived test | 1 pass / 0 fail |
| byte-pin + doc-contract + gates tests | **30 pass / 0 fail** (incl. the 21 doc-contract cases) |
| eslint + prettier on src/core/api.js | clean |

⚡ Tracer verified end-to-end before expansion; committed `5bb863d1`.

## Task 2 — Integrated Verification (combined committed source)

| Gate | Verdict |
|---|---|
| no-diff guard vs anchor (server/UI/pins/audit) | exit 0 — server auth/config code byte-identical |
| `git diff --name-only <anchor> HEAD -- ':!.planning'` | **exactly the 7 allowed paths**: `.github/workflows/ci.yml`, `e2e/playwright.config.mjs`, `e2e/run-wiki.mjs`, `e2e/wiki.playwright.config.mjs`, `e2e/wiki.spec.mjs`, `package.json`, `src/core/api.js` |
| `git diff --check <anchor> HEAD -- . ':!.planning'` | clean (no whitespace errors) |
| `git status --porcelain -- . ':!.planning'` | empty — no residual fixtures/untracked source |
| `npm run build && npm run e2e:wiki` | build ✓ (322 ms, pre-existing INEFFECTIVE_DYNAMIC_IMPORT warning only); **40 passed** (17.5 s), retries=0, no skips/flakes/interruptions |
| `npm test` | see Deviations — flaky pre-existing backup-scheduler test; one green run at 3370 tests / 3338 pass / 0 fail / 32 skipped / 0 cancelled / 0 todo |
| eslint + prettier on all 7 changed paths | clean |
| Server/wrapper, corpus, lockfile, dependency, schema, pin movement | none (guard + 7-path scope prove it) |

## Deviations from Plan

### Out-of-scope discovery (reported, NOT fixed — plan forbids touching Phase 147/deferred issues)

**1. [Scope boundary] Flaky unit test: `test/backup-scheduler.test.mjs:171`**
- **Found during:** Task 2 `npm test`
- **Issue:** "a sweep fire during an active run records skipped_overlap and never starts a second export (D-06, 86-D-10)" fails intermittently under full-suite load (2 of 3 runs): `AssertionError: exactly one row for the refused fire — 0 !== 1` at line 208. Passes 3/3 in isolation (`node --test test/backup-scheduler.test.mjs` → 13 pass / 0 fail ×3). Timing-sensitive sweep-deadline test; unrelated to the client OIDC removal.
- **Action:** none (per plan instruction). Logged in `deferred-items.md` and the WINDOWS.md ledger (`unmet-truth`, open).
- **Evidence:** full failing test + assertion output captured in the executor log; exact TAP line `✖ a sweep fire during an active run records skipped_overlap and never starts a second export (D-06, 86-D-10) (695.042001ms)`.

**2. [Scope boundary] Stale baseline count: `npm test` totals 3370, not 3368**
- **Found during:** Task 2 `npm test`
- **Issue:** plan expected 3368 tests / 3336 pass; actual composition is 3370 tests. `git diff <anchor> HEAD -- test/` is **empty** — the test suite is byte-identical to the phase-start anchor, so the +2 delta predates Phase 146 (server.js also unchanged). The ROADMAP baseline number (3368/3336/32) is stale relative to the anchor.
- **Action:** none (count provenance proven; no baseline script touched). Logged in `deferred-items.md` with a recommendation to refresh the ROADMAP baseline.
- **Evidence:** green full run at `tests 3370 / pass 3338 / fail 0 / skipped 32 / cancelled 0 / todo 0`, exit 0.

## Census Dispositions (verify fails_when accounting)

| Match | Disposition |
|---|---|
| `src/core/api.js:231,235` | the required D-06/D-07 historical annotation (comment-only) |
| `src/pages/auth.js:92` | pre-existing D-133-3 UI-removal note (comment-only, file untouched — guard-verified) |
| `test/oidc-sso.test.mjs:904,935,939,952–954` | existing server contract evidence under test (live two-boot HTTP test, unchanged pins) |

No executable client reference to `oidcMode` remains in src or e2e.

## Known Stubs

None — the change is a pure deletion plus comment; no placeholder code introduced.

## Notes

- No authentication gates. No push/release performed (per plan).
- Server `/api/config` still publishes the boot-frozen `oidcMode` enum/null; the client simply no longer consumes it. The 137-SSO-AUDIT file itself was not rewritten (annotate-not-rewrite).
- Release tagging (AGENTS.md) applies only if/when this work is pushed to `main` — left to the orchestrator/user at ship time.

## Self-Check: PASSED

- Commit `5bb863d1` present in history, `src/core/api.js` diff matches intent (7+/13−).
- All gate outputs quoted above are from commands run in this session.
- WINDOWS.md entry appended (ok: true); deferred-items.md written.
