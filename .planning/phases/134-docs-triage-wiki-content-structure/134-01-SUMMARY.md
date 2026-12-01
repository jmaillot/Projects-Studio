---
phase: 134-docs-triage-wiki-content-structure
plan: 01
subsystem: docs-wiki
tags: [docs, wiki, i18n, test-infrastructure]
requires: []
provides:
  - docs/wiki/{en,fr,assets}/ scaffold
  - locked front-matter schema (title/section/order/lang/slug)
  - test/wiki-structure.test.mjs mechanical gate (schema, pairing, ordering, GitHub-URL ban, SSO fence)
  - refreshed docs/DEVELOPMENT.md
  - first derived wiki page pair (en/fr development.md)
affects: [134-02..134-12 (all later plans write pages against this contract), phase 135 serving]
tech-stack:
  added: []
  patterns: [flat --- delimited front-matter, parallel EN/FR directories + shared slug, Node built-in test runner]
key-files:
  created:
    - test/wiki-structure.test.mjs
    - docs/wiki/en/development.md
    - docs/wiki/fr/development.md
    - docs/wiki/assets/.gitkeep
  modified:
    - docs/DEVELOPMENT.md
decisions:
  - 'order: 100 for the development page in developer-guide (headroom below for deploy/postgres/mcp pages added by later plans)'
  - 'Wiki copy restructured (not byte-identical) from refreshed DEVELOPMENT.md, per research Pitfall 1 and ruling 9 derived-copy policy'
  - 'SSO fence greps the page BODY only (front-matter excluded) with four exact operator markers'
metrics:
  duration: ~35 min
  completed: 2026-12-01
status: complete
actuals:
  tokens: 28000
  tasks: 2
  commits: 3
commits: 3
plan_head_before: 5ae699e1215ee6a8498a5f58030b66787aaa6183
plan_head_after: 98e4edd0
---

# Phase 134 Plan 01: Wiki Scaffold, Structure Test & First Refresh→Derive Pipeline Summary

**Tracer slice:** in-repo wiki scaffold with a locked front-matter schema, mechanically enforced by a Node built-in-runner test, proven end-to-end by refreshing `docs/DEVELOPMENT.md` and deriving its EN+FR wiki page pair.

## What Was Built

- **Wiki scaffold (D-01):** `docs/wiki/en/`, `docs/wiki/fr/`, `docs/wiki/assets/` (with `.gitkeep`). No GitHub URL hardcoded anywhere.
- **Front-matter schema locked:** flat `---`-delimited block with `title`, `section` (`user-guide`|`developer-guide`), `order` (integer), `lang` (`en`|`fr`, must match parent directory), `slug` (shared across the EN/FR pair). No nested YAML, no arrays — regex-parseable dependency-free for phase 135.
- **`test/wiki-structure.test.mjs` (6 tests):** scaffold existence, per-page front-matter validity, EN↔FR slug 1:1 pairing (no duplicates), `order` unique within (section, lang), no hardcoded GitHub URL, and the D-08 SSO-disclosure fence. Tolerant of partial corpora — later plans add pages without touching the core checks, and add coverage assertions on top.
- **SSO fence (ruling 8):** any page with `section: user-guide` whose body contains `OIDC_CLIENT_SECRET_FILE`, `private_key_jwt`, `AADSTS`, or `x5t#S256` fails the suite. Verified both ways: the dev-guide pair passes; a seeded violating user-guide page failed with a precise assertion message (page removed after the spot-check, not committed).
- **`docs/DEVELOPMENT.md` refreshed in place (WIKI-16, ruling 11):** exact test command (`node --test --test-concurrency=2 test/*.test.mjs`, verified against `package.json:19`), suite scope broadened beyond "tenancy, membership, privacy and migration" (the suite now covers auth, backups, OIDC doc pins…), CI build job now correctly listed as lint + format check + build + test (verified against `.github/workflows/ci.yml`), pointer added to `POSTGRES.md`.
- **Derived wiki pair:** `docs/wiki/en/development.md` + `docs/wiki/fr/development.md` — restructured copies (not byte dumps) of the refreshed canonical doc, full front-matter (`section: developer-guide`, `order: 100`, `slug: development`), FR copy following `docs/i18n-fr-glossary.md` terminology. Fix-outdated content lives in the wiki copy; `DEPLOY.md` and other pinned docs untouched.

## Tasks Completed

| Task | Name | Commit |
|------|------|--------|
| 1a | Wiki scaffold + structure-enforcement test | f6f8ee44 |
| 1b | DEVELOPMENT.md refresh + derived EN/FR wiki pair | 695a6a47 |
| 2 | SSO-disclosure fence extension | 98e4edd0 |

## Verification

- `node --test test/wiki-structure.test.mjs` — 6/6 pass, 0 fail.
- `npm test` (full suite, `node --test --test-concurrency=2 test/*.test.mjs`) — **2978 tests, 0 failures** (2946 pass, 32 skipped/todo — unchanged baseline).
- Malformed-page spot-checks: missing/wrong `lang` failed the schema test; SSO marker in a user-guide page failed the fence test. Both fixtures removed after verification.
- No new npm dependencies; Node built-in runner only (D-07 / T-134-SC).

## Deviations from Plan

**1. [Rule 3 - Blocking] DEVELOPMENT.md CI claim was stale (precondition of the refresh itself)**
- **Found during:** Task 1 (step 4 — "verify each claim against the repo, no guesswork")
- **Issue:** the doc said CI "runs `npm test` in the build job" but `ci.yml` also runs lint, format:check and build there; and the suite description predated the backup/OIDC-doc-pins suites.
- **Fix:** corrected both statements in the refreshed canonical doc; mirrored in the wiki pair.
- **Files modified:** docs/DEVELOPMENT.md, docs/wiki/{en,fr}/development.md
- **Commit:** 695a6a47

Otherwise the plan executed exactly as written.

## Notes for Later Plans in This Phase

- Write pages against the schema this test enforces; `order` within `developer-guide` currently occupies only 100 — use lower numbers for deploy/postgres/mcp pages.
- The SSO fence only scans `user-guide` pages; Developer Guide SSO content must stay derived from DEPLOY.md (ruling 9).
- Postgres/DEPLOY canonical docs were not touched (Pitfall 1) — DEPLOY.md untouched entirely in this plan.

## Known Stubs

None — no placeholders, TODOs, or unwired content in the produced files.

## Self-Check: PASSED

- [x] docs/wiki/{en,fr,assets}/ exist (with .gitkeep)
- [x] docs/wiki/en/development.md + docs/wiki/fr/development.md — same slug `development`, all five front-matter keys
- [x] test/wiki-structure.test.mjs green (6/6)
- [x] Commits f6f8ee44, 695a6a47, 98e4edd0 present in `git log`
- [x] npm test baseline: 0 failures
