---
phase: 166-hardening-carried-debt
verified: 2026-12-09T01:01:51Z
verifier: gsd-verifier (execution verification)
head: e57fa739
worktree_clean: true
status: passed
verdict_verbatim: "passed-with-conditions — 0 blockers; all conditions owned by the Phase 167 gate (see conditions list below)"
score: "5/5 ROADMAP success criteria; 12/12 plan truths; 6/6 requirements — 0 blockers"
full_suite: "3426 tests / 3392 pass / 0 fail / 34 skipped (exit 0) — above frozen 3384/3351 baseline"
conditions:
  - id: C-1
    item: "MN-01: compose-config image assertion is vacuous for ':3.18'/'latest'/tagless — a re-stale to a versioned pin would not go red"
    owner: "Phase 167 gate"
  - id: C-2
    item: "MN-02: pass-token behavioral asserts also pass under the old '===' compare; only the fail-closed pin and call-site precheck guard add regression protection"
    owner: "Phase 167 gate"
  - id: C-3
    item: "MN-06: DEPLOY.md says an invalid MAIL_REPLY_TO makes 'sending refused with <validation error>' — true for invite/security/digest, but notification/restore-alert kinds are silently skipped at the !MAILER.enabled gate"
    owner: "Phase 167 gate"
  - id: C-4
    item: "MN-07: DEPLOY.md §10 'compose pull stays current' paragraph coexists with the 'up -d --build' recipe; service declares both build: and image:, and the authoritative path is unstated"
    owner: "Phase 167 gate"
  - id: C-5
    item: "Pre-existing repo-wide lint debt (118 eslint errors, all under .planning/phases/16{2,3,4,5}*/diagnostics/*.mjs) still fails 'npm run lint' — will trip QUAL-01 'lint green' unless eslint-ignored or fixed"
    owner: "Phase 167 gate / owner decision"
  - id: C-6
    item: "Full-suite skip count is 34 vs frozen baseline 33 — environmental, no skips added by phase 166; must survive the Phase 167 exact skip-name multiset gate"
    owner: "Phase 167 gate"
  - id: C-7
    item: "INFO nit: the 156 driver's historical-referent comment cites a bare '157-HISTORICAL.md' (it resolves to the 157 upload-413 archive, which does not mention SERVER_PATCH_TEMPLATE); the substantive referent lives in 156-01-SUMMARY.md + sealed serverPatchNote rows"
    owner: "cosmetic, no action required"
human_verification: "none-blocking; optional: owner acknowledgement of the MJ-01 fail-closed semantic change on passTokenOk (security primitive) — machine-verified by unit + call-site guard tests"
---

# Phase 166: Hardening & Carried Debt — Execution Verification Report

**Phase Goal (ROADMAP):** The advisory hardening candidates and carried debt rows are closed with verified contracts — suppress-pattern removed, uninitialized read hardened, timing-safe compares applied, deploy/seed records reconciled to reality.
**Requirements:** HARD-01, HARD-02, HARD-03, DEBT-01, DEBT-02, DEBT-03
**Verified at:** `e57fa739`, clean worktree
**Method:** goal-backward against the 5 ROADMAP success criteria, the 3 PLAN `must_haves` blocks, and the 6 REQUIREMENTS rows — every claim re-checked in source/git, never taken from SUMMARY.md.

**Verdict: `passed-with-conditions`** — every success criterion and every plan truth is present, wired, and behaviorally exercised; no blockers. Seven conditions are open minors/pre-existing debt, all documented and owned by the Phase 167 gate.

> The pre-execution plan-verification report `166-VERIFICATION.md` was **not** modified; this file is the execution verdict.

---

## Success Criteria (ROADMAP contract)

| # | Criterion | Status | Evidence |
|---|-----------|--------|----------|
| 1 | `void SERVER_PATCH_TEMPLATE` removed from the 156 driver; suppressed behavior documented; archived driver preserved | ✓ VERIFIED | `grep "void SERVER_PATCH_TEMPLATE"` → no match; `node --check` → PARSE_OK; old SHA `e4195371…` reproduced from `git show 4204172e^:…/driver.mjs`; new SHA `08bad06d…` on disk; 9-line referent comment at driver.mjs:99-107; sealed `serverPatchNote` row untouched at :676; commit `4204172e` (+9/−27, single file) |
| 2 | `let claimsEligible` gets definite assignment with behavior unchanged | ✓ VERIFIED | `server.js:4372` — `const claimsEligible = await (async () => { try { return await db.tx(...) } catch { logWarn; await db.run(...).catch(()=>{}); return false; } })();`; no `let claimsEligible` remains; catch body verbatim vs pre-phase; `restore-overwrite` 40/40 + `email-outbox` 18/18 green |
| 3 | All 5 named internal routes use one fixed-size timing-safe compare; rejection preserved; `oidc-clock` unchanged; `restore-probe` out of scope | ✓ VERIFIED | `pass-token.mjs` (sha256 both sides → `timingSafeEqual`, `equal && Boolean(envValue)` fails closed); 5 guards at `server.js:7237,7250,7282,7303,7315` all `!process.env.X || !passTokenOk(...)` → identical `fail(res,404,'notFound','Not found')`; `oidc-clock` diff empty in phase range; `restore-probe` (`server.js:7333`) intentionally untouched per D-05 |
| 4 | MAIL_REPLY_TO verified as read/emitted (configured/unset/invalid), DEPLOY.md §mailer accurate, stale compose tag corrected | ✓ VERIFIED (with C-3/C-4 caveats) | `mailer.js:278-279` read+validate; 7 `Reply-To` emission sites (621/762/858/999/1149/1244/1330); 4 new header-level tests against a real loopback SMTP peer; DEPLOY.md:1016-1021 documents the three behaviors; `docker-compose.yml:31` = `ghcr.io/jmaillot/projects-studio:latest` |
| 5 | `api.oidcMode` getter removal verified (not reimplemented); SEED-261130 + other stale seeds reconciled | ✓ VERIFIED | `git grep -w oidcMode -- src test e2e` → 3 comment lines (`src/core/api.js:231,235`, `src/pages/auth.js:92`) + server-contract test evidence (`test/oidc-sso.test.mjs:904,935,939,952-954`), zero executable client refs; `grep "get oidcMode"` → none; `oidcEnabled/oidcSsoOnly/oidcIdp` intact (actions 1, api 8, auth 7, layout 2); server field `server.js:7381` untouched; SEED-261130 `status: shipped (milestone v3.16, Phases 130–133 …)`; sweep of 6 seeds clean |

---

## Per-plan must-haves

### 166-01 — HARD-03 / HARD-02

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| 1 | 5 pass routes compare via one shared SHA-256 + timingSafeEqual helper | ✓ VERIFIED | `pass-token.mjs` imported at `server.js:64`; exactly 5 `passTokenOk(req.headers…)` call sites; no other compare on those 5 routes |
| 2 | Missing/unset token → identical 404; unset-env precheck first | ✓ VERIFIED | Each guard is `!process.env.X || !passTokenOk(...)` before any work; body identical on all five; `restore-probe` (the only remaining `!==` hardcoded route) is explicitly out of scope (D-05 / ROADMAP SC3) |
| 3 | `claimsEligible` is one total expression; no uninitialized read | ✓ VERIFIED | See SC2; catch returns `false` explicitly (no bare default — D-03 honored) |
| 4 | Restore behavior byte-identical; restore_alert assertions pass | ✓ VERIFIED | `node --test test/restore-overwrite.test.mjs` 40/40; `test/email-outbox.test.mjs` 18/18; `handleRestoreRunOutcome` returns boolean on all paths |

Artifacts: `pass-token.mjs` (new, Rule-3 deviation documented — server.js cannot be imported by a test), `test/pass-token.test.mjs` (7 tests, green), `server.js` (+13/−symmetric diff only in the 3 intended seams).
Key links: helper ↔ 5 guards ✓ (5 call sites); restructure ↔ existing restore/outbox suites ✓.

### 166-02 — HARD-01

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| 1 | `void SERVER_PATCH_TEMPLATE;` gone, historical referent documented | ✓ VERIFIED | No `void` match; comment names the template at driver.mjs:100/106; sealed string at :676 unchanged |
| 2 | D-02 guard ran before the edit (pre-edit SHA pinned, no byte-seal, receipted) | ✓ VERIFIED | `git show 4204172e^…driver.mjs \| sha256sum` = `e4195371…` (matches SUMMARY); no evidence file under `156-*/evidence/` or `159-*` contains that digest or digests `diagnostics/driver.mjs`; 159-LEDGER:312 confirms the "seals driver bytes" line refers to the 158 preflight, not 156 |
| 3 | Driver remains syntactically valid | ✓ VERIFIED | `node --check` → PARSE_OK |

Artifacts: driver.mjs edited in place (1 file, +9/−27); commit `4204172e` verified.
Key link: guard grep ↔ 156/159 evidence trees ✓ (re-run independently, no seal found).

### 166-03 — DEBT-01 / DEBT-02 / DEBT-03

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| 1 | MAIL_REPLY_TO verified implemented (configured→Reply-To, unset→none, invalid→refused) | ✓ VERIFIED | `mailer.js:278-290` + 7 emission sites; tests `test/email-outbox.test.mjs:667-746` (header observed in DATA payload; no `Reply-To:` line when unset; `enabled:false` + exact error string when invalid) — 18/18 green. Nuance captured as C-3 (notification kinds are skipped, not erroring) |
| 2 | DEPLOY.md documents the three behaviors + `:latest` convention | ✓ VERIFIED (C-3/C-4) | DEPLOY.md:1016-1021 (§5 Configure) and :1201-1223 (§10 Image tags + deterministic pinning) |
| 3 | compose uses `:latest`; compose tests pass | ✓ VERIFIED | `docker-compose.yml:31`; `node --test test/compose-config.test.mjs` 4/4 (docker layer available, `docker compose config` path exercised) |
| 4 | oidcMode census: comment-only client refs + server-contract tests, zero executable; flags intact | ✓ VERIFIED | See SC5 |
| 5 | SEED-261130 status shipped (v3.16) with proof links; sweep clean | ✓ VERIFIED | Proof links resolve (`v3.16-ROADMAP.md`, `v3.16-phases/130..133`, `146-VERIFICATION.md`); 6-seed sweep: 1 shipped/v3.20, 2 implemented/v3.3, 1 implemented/v3.0, 1 dormant (intentional) |

---

## Requirements coverage (REQUIREMENTS.md)

| Requirement | Marked | Evidence status |
|---|---|---|
| HARD-01 | `[x]` (166-02, `4204172e`) | ✓ satisfied |
| HARD-02 | `[x]` (166-01, `e7e71a9a`) | ✓ satisfied |
| HARD-03 | `[x]` (166-01, `e681ec0c`+`a32fa6c4`) | ✓ satisfied |
| DEBT-01 | `[x]` (166-03, `2bf36e9e`/`4d9fac87`) | ✓ satisfied (C-3/C-4 wording caveats) |
| DEBT-02 | `[x]` (166-03, `3f33f9f0`) | ✓ satisfied (verify-only, nothing reimplemented) |
| DEBT-03 | `[x]` (166-03, `3f33f9f0`) | ✓ satisfied |

No orphaned requirements: ROADMAP Coverage maps exactly these six to phase 166.

---

## Post-review fixes (166-REVIEW → disposition)

| Finding | Commit | Verified in code |
|---|---|---|
| CR-01 image crash-loop (`pass-token.mjs` absent from runtime stage) | `9277d2a5` | `Dockerfile` COPY line present; `test/dependencies.test.mjs` now walks the static ESM import graph of `server.js` and requires every local file to be covered by a runtime COPY (the old pinned array could not detect a *missing* entry) — 3/3 green |
| MJ-01 helper fails open on empty env side | `04f02aee` | `return equal && Boolean(envValue)`; runtime probe: `('','')→false`, `(undefined,undefined)→false`, `('a','a')→true`; 4 fail-closed regression tests; static guard requires `!process.env.X \|\|` at every call site |
| MJ-02 docs advertise a tag CI never publishes | `873ad014` | `.github/workflows/ci.yml:157-161` (semver `{{version}}`/`{{major}}.{{minor}}` + raw `latest` on `v*`) matches the rewritten §10: three-component tags publish `:x.y.z`/`:x.y`; two-component `v3.24` publishes only `:latest`; digest is the only immutable pin |
| MN-01…MN-07 | — | Open; see conditions C-1…C-4 (MN-03/MN-04/MN-05 pre-existing/cosmetic; MN-03 = `server.js:9512` sixth compare, out of the five named routes) |

---

## Artifacts (existence / substance / wiring)

| Artifact | Exists | Substantive | Wired | Status |
|---|---|---|---|---|
| `pass-token.mjs` | ✓ | ✓ (35 lines, real crypto) | ✓ imported by `server.js:64`, shipped by Dockerfile, tested directly | ✓ VERIFIED |
| `test/pass-token.test.mjs` | ✓ | ✓ (7 tests incl. fail-closed + call-site guard) | ✓ run in `npm test` | ✓ VERIFIED |
| `server.js` seams | ✓ | ✓ (5 guards + total expression) | ✓ routes reachable, tests exercise them | ✓ VERIFIED |
| 156 `driver.mjs` | ✓ | ✓ (referent comment, no dead `void`) | ✓ `node --check` parse | ✓ VERIFIED |
| `Dockerfile` | ✓ | ✓ (COPY `pass-token.mjs`) | ✓ import-graph test guards it | ✓ VERIFIED |
| `docker-compose.yml` | ✓ | ✓ (`:latest` + convention comment) | ✓ compose config + test | ✓ VERIFIED |
| `docs/DEPLOY.md` §5/§10 | ✓ | ✓ (MAIL_REPLY_TO row; real tag rules) | ✓ describes live code/CI | ✓ VERIFIED (C-3/C-4) |
| `test/email-outbox.test.mjs` | ✓ | ✓ (4 MAIL_REPLY_TO tests, real SMTP) | ✓ run in `npm test` | ✓ VERIFIED |
| `test/compose-config.test.mjs` | ✓ | ✓ (repo-prefix assertion) | ✓ run in `npm test` — see C-1 | ✓ VERIFIED (weak guard) |
| `.planning/seeds/SEED-261130…` | ✓ | ✓ (shipped + proof links) | n/a (record) | ✓ VERIFIED |

Data-flow: no new render path; the one data seam (`claimsEligible` → post-commit kick) is exercised by real tests. No stubs, no TODO/FIXME/XXX in any phase-touched file.

---

## Test evidence (run by this verifier)

| Command | Result |
|---|---|
| `npm test` (full suite, `--test-concurrency=2`) | **3426 tests / 3392 pass / 0 fail / 34 skipped**, exit 0 — above frozen 3384/3351 baseline |
| `node --test test/pass-token.test.mjs` | 7/7 pass |
| `node --test test/dependencies.test.mjs` | 3/3 pass (incl. new import-graph guard) |
| `node --test test/restore-overwrite.test.mjs` | 40/40 pass |
| `node --test test/email-outbox.test.mjs` | 18/18 pass (incl. 4 MAIL_REPLY_TO) |
| `node --test test/compose-config.test.mjs` | 4/4 pass (docker layer present) |
| `npx eslint server.js pass-token.mjs test/pass-token.test.mjs test/email-outbox.test.mjs test/compose-config.test.mjs test/dependencies.test.mjs` | clean (exit 0) |
| `npx eslint .` | **118 errors, all in `.planning/phases/16{2,3,4,5}*/diagnostics/*.mjs`** — pre-existing (159-LEDGER:207-212), untouched by phase 166 (git diff d8850e92..HEAD touches no such file) — C-5. Note the old `server.js:4355 no-useless-assignment` red is gone (HARD-02 removed it) |
| `node -e "passTokenOk(…)"` runtime probe | `('a','a')→true`, `('','')→false`, `(undefined,undefined)→false` |

---

## Anti-patterns / hygiene

- No `TBD|FIXME|XXX|TODO|HACK|PLACEHOLDER` in any phase-touched file (pass-token.mjs, server.js, 4 test files, docker-compose.yml, docs/DEPLOY.md, driver.mjs).
- No empty returns / hardcoded-empty props introduced; no `console.log` stubs.
- Phase diff `d8850e92..HEAD` = 20 files, all expected (no scope creep); worktree clean at `e57fa739`.
- `restore-probe` remains `!==` **by design** (D-05 / ROADMAP SC3 owner-gated scope); the sixth `WEBHOOK_TEST_TOKEN` compare at `server.js:9512` is pre-existing and outside the five named routes (MN-03).

---

## Conditions / next actions

1. **Phase 167 gate carry-list (C-1…C-4):** MN-01 (vacuous compose tag guard), MN-02 (behavior tests don't discriminate `===`), MN-06 (invalid-address doc overstates for notification kinds), MN-07 (§10 pull-vs-build recipe ambiguity). All are recorded in `166-REVIEW.md` + `166-REVIEW-DISPOSITION.md`; transfer them into the Phase 167 scope/ledger so they are not lost.
2. **C-5 (lint):** decide whether `.planning/phases/16{2..5}/diagnostics/*.mjs` are eslint-ignored or fixed — QUAL-01 requires `lint green`.
3. **C-6 (skips):** the 34-vs-33 skip delta must reconcile to the exact skip-name multiset at the Phase 167 gate.
4. **Optional:** owner acknowledgement that `passTokenOk` now fails closed on an empty/unset env side (MJ-01) — tested, but it is a security-primitive semantic change.
5. No action needed on C-7 (158/157 referent wording) — the substantive referent (sealed `serverPatchNote` rows + `156-01-SUMMARY.md`) is intact.

**Recommendation:** phase 166 goal is achieved — proceed to Phase 167, carrying conditions C-1…C-6 as explicit gate inputs.

---

_Verified: 2026-12-09T01:01:51Z_
_Verifier: gsd-verifier (execution verification) — evidence gathered by direct source/git inspection and test execution, not from SUMMARY.md claims._