---
phase: 193-client-oidc-surfaces
plan: 03
subsystem: operator-docs
tags: [nv8, docs, app-url, oidc, en-fr-parity, doc-pins]
requires: ["193-02 NV8 boot gate contract (oidc: refusal naming OIDC_ENABLED and APP_URL, exit 1)", "test/oidc-docs.test.mjs doc-pin suite", "test/wiki-validation-134.test.mjs OIDC_* bidirectional fidelity"]
provides: ["APP_URL mandatory-under-OIDC documentation across .env.example, docs/DEPLOY.md and both wiki SSO twins", "three APP_URL-mandatory pin tests in test/oidc-docs.test.mjs"]
affects: ["future docs edits touching the APP_URL/OIDC surfaces (now pinned)", "193-02 (its boot-gate contract is what this documentation describes)"]
tech-stack:
  added: []
  patterns: ["docs-pinning discipline (fs-read the real files, pin the claims)", "EN/FR wiki twin parity with U+2019 apostrophes"]
key-files:
  created: []
  modified:
    - .env.example
    - docs/DEPLOY.md
    - docs/wiki/en/deploy-sso-oidc.md
    - docs/wiki/fr/deploy-sso-oidc.md
    - test/oidc-docs.test.mjs
key-decisions:
  - "Redirect-URI note in .env.example was APPENDED under the pinned note (lines 194-195 untouched above the insertion) rather than rewrapped — the pinned OIDC block at :178-193 stays byte-identical per test/oidc-docs.test.mjs:247-276"
  - "§5 recipe lead paragraph was EXTENDED in place (mandatory APP_URL + exact ${APP_URL}/api/auth/oidc/callback) while all four six-lead recipe bodies stayed untouched per the :362-369 pin"
  - "The literal ${APP_URL}/api/auth/oidc/callback form is pinned on all four surfaces so operators register the exact allowlist string at the IdP"
  - "The optional docs/DEPLOY.md:187 inline comment was skipped: an inline comment in the quickstart dotenv block would blur value-vs-comment semantics for copy-pasting operators"
requirements-completed: []
duration: 5 min
completed: 2026-12-18
status: complete
commits: 3
plan_head_before: 6f11fc763dae5493415f5cce12aecdb79b91b176
plan_head_after: 30d1c70d
actuals:
  tokens: 5100
  tasks: 3
  commits: 3
coverage:
  - deliverable: ".env.example APP_URL block states mandatory when SMTP_HOST set or OIDC_ENABLED=true, with redirect_uri rationale and boot refusal"
    verification: [{ kind: tests, ref: "test/oidc-docs.test.mjs#.env.example pins APP_URL as mandatory under OIDC_ENABLED", status: pass }]
    human_judgment: false
  - deliverable: ".env.example OIDC redirect note states ${APP_URL}/api/auth/oidc/callback + mandatory rule"
    verification: [{ kind: tests, ref: "test/oidc-docs.test.mjs#.env.example pins APP_URL as mandatory under OIDC_ENABLED", status: pass }]
    human_judgment: false
  - deliverable: "docs/DEPLOY.md carries the OIDC mandatory paragraph (exit 1 naming both vars) and the §5 recipe lead update"
    verification: [{ kind: tests, ref: "test/oidc-docs.test.mjs#docs/DEPLOY.md pins the APP_URL mandatory rule for OIDC and the exact redirect URI", status: pass }]
    human_judgment: false
  - deliverable: "Wiki EN/FR twins document the APP_URL mandatory rule in Boot-time validation and the Azure Portal registration step with parity"
    verification: [{ kind: tests, ref: "test/oidc-docs.test.mjs#wiki deploy-sso-oidc pages pin the APP_URL mandatory rule (EN + FR)", status: pass }]
    human_judgment: false
  - deliverable: "Pinned OIDC block, recipe bodies, fence phrases, AADSTS wording, OIDC_* lists unchanged; no new OIDC_* docs name"
    verification: [{ kind: command, ref: "git diff 6f11fc76..HEAD shows zero diff lines on the pinned .env.example block and zero recipe-lead additions; new OIDC_* names in diffs: none (docs surfaces)", status: pass }]
    human_judgment: false
  - deliverable: "Full doc-pin gate + lint + format:check green"
    verification: [{ kind: command, ref: "node --test (6 suites) 95/95 pass exit 0; npm run lint exit 0; npm run format:check exit 0", status: pass }]
    human_judgment: false
---

# Phase 193 Plan 03: NV8 APP_URL-Mandatory OIDC Documentation Summary

`APP_URL` documented as mandatory whenever `OIDC_ENABLED=true` across the three operator surfaces — `.env.example` APP_URL/redirect notes, `docs/DEPLOY.md` APP_URL section + §5 recipe lead, and the EN/FR `deploy-sso-oidc` wiki twins — with the exact `${APP_URL}/api/auth/oidc/callback` redirect URI pinned in `test/oidc-docs.test.mjs`.

## Accomplishments

- **`.env.example`**: APP_URL comment block now reads *MANDATORY when SMTP_HOST is set OR OIDC_ENABLED=true*, naming the OIDC `redirect_uri`, the hostile `Host`/`x-forwarded-host` vector, and the boot refusal. The redirect-URI note gained the exact `${APP_URL}/api/auth/oidc/callback` callback form plus the mandatory rule. The pinned OIDC block (:178-193) stayed byte-identical; `APP_URL=` untouched.
- **`docs/DEPLOY.md`**: new mandatory-under-OIDC paragraph after the `SMTP_HOST` rule (redirect_uri form, request-header derivation, exit 1 naming `OIDC_ENABLED` and `APP_URL`, set-or-disable remediation). §5 recipe lead now states `APP_URL` is mandatory whenever `OIDC_ENABLED=true` and the redirect URI must be the exact `${APP_URL}/api/auth/oidc/callback`. The four recipe bodies, trailing-slash note, and `--repo`/`git clone` lines untouched.
- **Wiki EN/FR twins**: Boot-time validation gained the `OIDC_ENABLED=true` + empty `APP_URL` → named `oidc:` refusal bullet (exit 1 before traffic, callback to register); the Azure Portal registration step gained the exact-`${APP_URL}` redirect-URI sentence. FR twin uses U+2019 apostrophes; fence phrases, all `OIDC_*` names, and the AADSTS table verbatim; no mode-in-UI wording.
- **`test/oidc-docs.test.mjs`**: three new pin tests (`.env.example`, `docs/DEPLOY.md`, wiki EN+FR incl. the FR U+2019 slice check) asserting the mandatory rule, boot-refusal wording, and the literal `${APP_URL}/api/auth/oidc/callback` on all four surfaces. All existing tests untouched.

## Verification Results

- `node --test test/oidc-docs.test.mjs test/wiki-validation-134.test.mjs test/wiki-phase-gate.test.mjs test/wiki-structure.test.mjs test/wiki-i18n.test.mjs test/notif-email-link.test.mjs` → **95 tests / 95 pass / 0 fail**, exit 0.
- `npm run lint` → exit 0. `npm run format:check` → exit 0 (one prettier --write on the new test block between commit staging; the committed file is the formatted one).
- Prohibition sweep (`git diff 6f11fc76..HEAD`): pinned `.env.example` OIDC block — zero diff lines; recipe bodies — zero additions; new `OIDC_*` names on docs surfaces — none (`OIDC_CALLBACK` is a JS const inside the test file only, not a documented env name).
- Known pre-existing failure (out of scope, unchanged): `node --test test/release-identity.test.mjs` still fails on three `CHANGELOG.md` links to `.planning/v3.30-MILESTONE-AUDIT.md` (archive commit b6cfeef4; logged in STATE.md since 191-01). Full `npm test` was NOT used as this plan's gate per the plan contract.

## Deviations from Plan

None — plan executed exactly as written. (One intra-task test iteration before the Task 3 commit: the redirect-note slice terminator `indexOf('OIDC_ENABLED=', …)` matched the note's own comment line; fixed to `'\nOIDC_ENABLED='` before staging — not a deviation, no commit carried the bug. The skipped optional `docs/DEPLOY.md:187` inline comment is recorded under key-decisions.)

## Notes for the verifier

- **Shared-ID gate**: `NV8` is declared by both 193-02 and 193-03; 193-02 has no SUMMARY yet, so `requirements.ready-ids` returned 0 ready and NV8 was NOT marked complete here. The last plan to finish marks it.
- **Plan ordering**: this docs plan executed before 193-02 (both wave 1, `depends_on: []`); it pins the documentation contract of the 193-02 boot gate, so 193-02's execution must keep that contract verbatim (`oidc:` refusal naming `OIDC_ENABLED` and `APP_URL`, exit 1) or these pins break by design.
- `docker-compose.yml` untouched (`APP_URL: ${APP_URL:-}` forwarding stands).

## Commits

| Commit | Type | Message |
|--------|------|---------|
| dad3ed69 | docs | document APP_URL as mandatory under OIDC_ENABLED |
| 421ee9b4 | docs | document APP_URL requirement in the EN/FR SSO wiki pages |
| 30d1c70d | test | pin APP_URL-mandatory OIDC documentation claims |

Measured: `git rev-list --count 6f11fc76..HEAD` = 3 · plan head before `6f11fc763dae5493415f5cce12aecdb79b91b176` → after `30d1c70d`.

## Known Stubs

None — documentation and doc-pin tests only; no placeholder or unwired data path.

## Authentication Gates

None.

## Self-Check: PASSED

- Files exist on disk: `.env.example`, `docs/DEPLOY.md`, `docs/wiki/en/deploy-sso-oidc.md`, `docs/wiki/fr/deploy-sso-oidc.md`, `test/oidc-docs.test.mjs` (all modified), this SUMMARY.
- Commits verified in history: dad3ed69, 421ee9b4, 30d1c70d.
- All task acceptance criteria re-run green; plan-level `<verification>` commands logged above.
