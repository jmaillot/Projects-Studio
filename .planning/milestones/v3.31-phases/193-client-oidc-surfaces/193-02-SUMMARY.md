---
phase: 193-client-oidc-surfaces
plan: 02
subsystem: oidc-boot-gate + oidc-test-harness
tags: [nv8, oidc, app-url, boot-gate, redirect-uri, tdd, red-first]
requires: ["createOidc boot-frozen OIDC.enabled (server.js:455)", "APP_URL const (server.js:252-254) and appBase(req)", "WR-04 MAILER boot gate block (server.js main(), before server.listen)", "test/helpers/server.mjs BASE_ENV/startServer"]
provides: ["fail-closed NV8 boot gate: OIDC.enabled && !APP_URL exits 1 naming OIDC_ENABLED and APP_URL, after the WR-04 block and before server.listen", "test/nv8-oidc-redirect.test.mjs (4 named tests: red-first boot refusal, forged-host positive control, gate placement/source pin, disabled/incomplete no-fire)", "APP_URL 'https://app.test' pinned into every OIDC-enabled test boot across the three SSO suites"]
affects: ["193-03 (its doc pins describe this boot-gate contract verbatim)", "future OIDC-enabled test boots (must carry APP_URL — BASE_ENV deliberately does not)", "existing OIDC deployments upgrading without APP_URL (intentional breaking config change, documented by 193-03)"]
tech-stack:
  added: []
  patterns: ["fail-closed boot gate mirroring the WR-04 SMTP_HOST precedent", "red-first TDD with persisted RED_EVIDENCE_OK record", "fixed-APP_URL test-boot pinning (mock IdP does not validate redirect_uri — test/helpers/oidc-idp.mjs:209)"]
key-files:
  created:
    - test/nv8-oidc-redirect.test.mjs
  modified:
    - server.js
    - test/oidc-sso.test.mjs
    - test/domain-admission-sso.test.mjs
    - test/groups-sso.test.mjs
key-decisions:
  - "NV8 fixed fail-closed at boot: if (OIDC.enabled && !APP_URL) exits 1 with an oidc: refusal naming OIDC_ENABLED and APP_URL, inserted immediately after the WR-04 MAILER block (byte-identical) and before server.listen — the authorize and token-POST redirect_uri can never derive from a request Host/x-forwarded-host"
  - "APP_URL 'https://app.test' added to all 16 OIDC-enabled env sites in test/oidc-sso.test.mjs (incl. FSV_ENV), domain-admission oidcEnv, and groups oidcEnv/oidcEntraEnv; the redirect_uri assertion now expects the APP_URL-pinned callback — BASE_ENV deliberately NOT extended so the unset state stays exercisable and /api/config url assertions in other suites stay untouched"
  - "Boot-refusal test captures the startServer result and always stops a booted server instead of assert.rejects — a booted (RED-state) server leaked live pipes that measurably hang the finished test process; the capture form asserts the identical behavior (boot aborts + error names APP_URL)"
requirements-completed: [NV8]
duration: 13 min
completed: 2026-12-18
status: complete
commits: 3
plan_head_before: 8415c129927202678a256e10b3ce5186edd28da8
plan_head_after: 66edea3411cf02627d87c9ffeafc16855dadd690
actuals:
  tokens: 4200
  tasks: 2
  commits: 3
coverage:
  - deliverable: "NV8 boot refusal: OIDC_ENABLED + complete OIDC config with empty/unset APP_URL exits 1 before listening, stderr naming both variables (red-first: failed on the unfixed tree)"
    verification: [{ kind: tests, ref: "test/nv8-oidc-redirect.test.mjs#NV8 boot gate: OIDC_ENABLED without APP_URL refuses to start and names both variables", status: pass }]
    human_judgment: false
  - deliverable: "NV8 positive control: with APP_URL set, a forged x-forwarded-host under TRUST_PROXY cannot influence the authorize redirect_uri (equals https://app.test/api/auth/oidc/callback, Location free of evil.example)"
    verification: [{ kind: tests, ref: "test/nv8-oidc-redirect.test.mjs#NV8 positive control: APP_URL pins redirect_uri and ignores a forged x-forwarded-host", status: pass }]
    human_judgment: false
  - deliverable: "Gate placement/source pin: OIDC gate sits after the WR-04 MAILER gate and before server.listen, block carries process.exit(1) and names both variables"
    verification: [{ kind: tests, ref: "test/nv8-oidc-redirect.test.mjs#NV8 gate placement and variable naming: OIDC gate sits after the WR-04 MAILER gate and before server.listen", status: pass }]
    human_judgment: false
  - deliverable: "No-fire cases: disabled OIDC and incomplete config (no client id) boot normally with APP_URL unset, /api/config answers 200 oidcEnabled:false"
    verification: [{ kind: tests, ref: "test/nv8-oidc-redirect.test.mjs#NV8 gate does not fire when OIDC is disabled or incomplete", status: pass }]
    human_judgment: false
  - deliverable: "Existing OIDC flows stay green with the fixed APP_URL across oidc-sso (16 env sites + FSV_ENV + pinned redirect_uri assertion), domain-admission-sso, groups-sso (incl. entra mode)"
    verification: [{ kind: command, ref: "node --test test/nv8-oidc-redirect.test.mjs test/oidc-sso.test.mjs test/domain-admission-sso.test.mjs test/groups-sso.test.mjs test/notif-email-link.test.mjs test/server-boot.test.mjs → 131 tests / 131 pass / 0 fail, exit 0", status: pass }]
    human_judgment: false
  - deliverable: "WR-04 MAILER block byte-identical; email-link pin and boot harness unchanged"
    verification: [{ kind: command, ref: "git diff 8415c129..HEAD shows only additions after the WR-04 closing brace (12 added lines in server.js, none removed); test/notif-email-link.test.mjs + test/server-boot.test.mjs pass inside the 131-run", status: pass }]
    human_judgment: false
  - deliverable: "Quality gate: targeted suites + lint + format:check + production build (i18n scan + vite) exit 0 at the final tree"
    verification: [{ kind: command, ref: "npm run lint → 0; npm run format:check → 0; npm run build (prebuild i18n-scan 0 literals/0 pending + vite build) → 0", status: pass }]
    human_judgment: false
---

# Phase 193 Plan 02: NV8 Fail-Closed OIDC Boot Gate When APP_URL Is Empty Summary

`server.js` now refuses to boot when OIDC is enabled but `APP_URL` is empty (exit 1 naming both variables, mirroring the WR-04 SMTP_HOST gate) so the OIDC authorize/token-POST `redirect_uri` can never derive from a request-controlled `Host`/`x-forwarded-host` — closed red-first with `test/nv8-oidc-redirect.test.mjs`, and every existing OIDC-enabled test boot pinned to `APP_URL: 'https://app.test'`.

## Accomplishments

- **RED-first suite** `test/nv8-oidc-redirect.test.mjs`: boot-refusal test committed RED (`test(193-02)` `1a7b04b6`, verified `RED_EVIDENCE_OK` — 2 tests / 1 fail / 1 pass; the named boot-gate test failed because `startServer` RESOLVED, i.e. the server booted without APP_URL), then three expansion tests: forged `x-forwarded-host` positive control, gate placement/variable-naming source pin, and the disabled/incomplete no-fire test.
- **Fail-closed boot gate** (`server.js`, `fix(193-02)` `13c6042c`): `if (OIDC.enabled && !APP_URL) { logError('oidc: refusing to start — OIDC_ENABLED is set but APP_URL is empty.'); logError("The OIDC redirect_uri is built from APP_URL; ..."); process.exit(1); }` inserted immediately after the WR-04 MAILER block's closing brace (block byte-identical — diff shows 12 added lines, 0 removed) and well before `server.listen(PORT, ...).` Both stderr lines name `OIDC_ENABLED` and `APP_URL`; the `oidc:` prefix matches the existing family (D-130-9 discipline).
- **Existing OIDC suites updated** (`test(193-02)` `66edea34`): `APP_URL: 'https://app.test'` in all 16 OIDC-enabled env sites of `test/oidc-sso.test.mjs` (before(), freshMatrixServer, freshCertServer, tfaServer, inviteServer, 3× pkce/entra/generic gating servers, 4× SSO-06 rows, boot() helper, TTL clock server, `FSV_ENV`), plus `oidcEnv` in `test/domain-admission-sso.test.mjs` and `oidcEnv`/`oidcEntraEnv` in `test/groups-sso.test.mjs`. The line-70 `redirect_uri` assertion now expects `'https://app.test/api/auth/oidc/callback'`. `GATING_ROWS`, the disabled `env: {}` rows, `BASE_ENV`, `test/helpers/oidc-idp.mjs`, and `docker-compose.yml` are untouched.
- **Prohibitions honored**: WR-04 block byte-identical (the 800-char keyword pin in `test/notif-email-link.test.mjs:68-74` stays green — verified inside the 131-run); no `APP_URL` in `BASE_ENV`; no new `OIDC_*` variable; gate at boot, not at the route; `docker-compose.yml` untouched.

## RED Evidence (recorded before the fix commit)

Command: `node --test --test-reporter=tap test/nv8-oidc-redirect.test.mjs` → **exit 1, 2 tests / 1 pass / 1 fail**, gate verdict **`RED_EVIDENCE_OK`** (record `/tmp/opencode/nv8-red-record.json`):

- `not ok 1 - NV8 boot gate: OIDC_ENABLED without APP_URL refuses to start and names both variables` — `AssertionError: an OIDC-enabled boot without APP_URL must abort before listening` (expected true, actual undefined): `startServer` RESOLVED on the unfixed tree — the server booted without `APP_URL`, exactly the planned RED behavior.
- `ok 2 - NV8 positive control: APP_URL pins redirect_uri and ignores a forged x-forwarded-host` — passed pre-fix by design (with `APP_URL` set, `appBase()` already pins; the gate, not the pin, is the missing behavior).

## TDD Gate Compliance

| Plan | RED | GREEN | REFACTOR | Status |
|------|-----|-------|----------|--------|
| 193-02 | ✓ `test(193-02)` 1a7b04b6 (`RED_EVIDENCE_OK`) | ✓ `fix(193-02)` 13c6042c | — none needed | Pass |

## Temporary intermediate state (between the gate commit and the env-update commit)

Between `13c6042c` (gate) and `66edea34` (env updates), the three existing OIDC suites failed their boots with the gate's own refusal, as the plan anticipated. Captured on the intermediate tree (`test/oidc-sso.test.mjs`):

```
Error: server did not start on http://127.0.0.1:34329 — child exited with code 1 (bind failure or boot error)
ERROR oidc: refusing to start — OIDC_ENABLED is set but APP_URL is empty.
ERROR The OIDC redirect_uri is built from APP_URL; without it a request Host or x-forwarded-host header could point the callback at an attacker's domain. ...
```

Resolved by the same plan's env-update commit; the tree is green at every commit boundary from `66edea34` onward.

## Verification Results

- `node --test test/nv8-oidc-redirect.test.mjs test/oidc-sso.test.mjs test/domain-admission-sso.test.mjs test/groups-sso.test.mjs test/notif-email-link.test.mjs test/server-boot.test.mjs` → **131 tests / 131 pass / 0 fail**, exit 0 (the NV8 suite's 4 tests, all three SSO suites with the fixed `APP_URL`, the WR-04 pin, and the boot harness).
- `npm run lint` → exit 0. `npm run format:check` → exit 0. `npm run build` (prebuild `node scripts/i18n-scan.mjs` — 0 literals / 0 pending — + `vite build`) → **exit 0** (final-tree ROADMAP SC4 build gate).
- Tracer feedback gate: the Task 1 `<verify>` chain re-run end-to-end post-fix → exit 0 (`⚡ Tracer verified end-to-end — expanding` before Task 2).
- Known pre-existing failure (out of scope, unchanged): `node --test test/release-identity.test.mjs` still fails on three `CHANGELOG.md` links to `.planning/v3.30-MILESTONE-AUDIT.md` (archive commit b6cfeef4; logged in STATE.md since 191-01). Full `npm test` was NOT used as this plan's gate per the plan contract.

## Deviations from Plan

**1. [Rule 3 - Blocker] Boot-refusal test captures the boot instead of `assert.rejects`**
- **Found during:** Task 1 (RED leg authoring, before any commit).
- **Issue:** the plan's literal shape `await assert.rejects(startServer({ env: { ...OIDC_BASE, APP_URL: undefined } }), /did not start|APP_URL/)` cannot terminate the RED run: on the unfixed tree `startServer` RESOLVES, the assertion throws, and the booted server object is dropped — its live stdout/stderr pipes keep the finished test process alive indefinitely (measured: a spawned child with piped output holds a finished parent open, `timeout` exit 124). RED evidence would be unrecordable.
- **Fix:** the test captures the boot in a try/catch/finally (`booted?.stop()` always runs) and asserts the identical contract — `assert.ok(bootError, 'an OIDC-enabled boot without APP_URL must abort before listening')` + `assert.match(bootError.message, /did not start|APP_URL/)` — then proceeds to the unchanged `spawnSync` leg. No commit ever carried the hanging shape (corrected before staging, per the 193-01 pre-commit-correction precedent); recorded here as a deviation because it departs from a literal instruction for a measured technical reason.
- **Files modified:** test/nv8-oidc-redirect.test.mjs
- **Verification:** RED run terminates (6s), fails on the planned behavior; GREEN passes; 131/131 suite green.
- **Commit:** 1a7b04b6 (RED), unchanged through 66edea34.

**Total deviations:** 1 auto-fixed (Rule 3, test-shape only — production changes match the plan verbatim). **Impact:** none on plan scope or behavior; the asserted contract is byte-for-byte the plan's intent.

## Known Stubs

None — no placeholder, mock, or unwired data path was introduced.

## Authentication Gates

None.

## Notes for the verifier

- **Shared-ID gate**: `NV8` is declared by 193-02 and 193-03; 193-03 already has a SUMMARY, so NV8 was marked complete by this plan (the last declarer to finish).
- **Docs contract**: 193-03's doc pins describe this gate verbatim (`oidc:` refusal naming `OIDC_ENABLED` and `APP_URL`, exit 1) — the wording shipped here matches those pins; `test/oidc-docs.test.mjs` stays green (docs surfaces untouched by this plan).
- The spawned-boot `spawnSync` leg uses fixed `PORT: '47193'` (mirroring the WR-04 test's `47192` precedent).

## Commits

| Commit | Type | Message |
|--------|------|---------|
| 1a7b04b6 | test | add red-first NV8 OIDC redirect_uri boot gate tests (RED, RED_EVIDENCE_OK) |
| 13c6042c | fix | refuse OIDC boot when APP_URL is empty (NV8) — GREEN |
| 66edea34 | test | add APP_URL to OIDC-enabled test boots and pin gate placement |

Measured: `git rev-list --count 8415c129..HEAD` = 3 · plan head before `8415c129927202678a256e10b3ce5186edd28da8` → after `66edea3411cf02627d87c9ffeafc16855dadd690`.

## Self-Check: PASSED

- Files exist on disk: `server.js` (modified), `test/nv8-oidc-redirect.test.mjs` (created), `test/oidc-sso.test.mjs`, `test/domain-admission-sso.test.mjs`, `test/groups-sso.test.mjs` (modified), this SUMMARY.
- Commits verified in history: 1a7b04b6, 13c6042c, 66edea34.
- All task acceptance criteria re-run green: 131/131 targeted tests, lint 0, format:check 0, build (i18n scan + vite) 0; RED_EVIDENCE_OK recorded before the fix commit; WR-04 block byte-identical; BASE_ENV unchanged.
