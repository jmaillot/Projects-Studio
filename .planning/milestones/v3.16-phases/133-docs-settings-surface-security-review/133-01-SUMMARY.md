---
phase: 133-docs-settings-surface-security-review
plan: 01
subsystem: oidc-settings-surface
tags: [oidc, api-config, i18n, auth-ui]
requires: [oidc.js mode resolver (Phase 130), /api/config flat-flag payload, api.js strict-gate ingest idiom]
provides: [public oidcMode field on /api/config, ssoModeHint() mode-aware sign-in copy, 3 new i18n keys ×5 locales]
affects: [sign-in page copy (login/join/signup), anonymous config consumers]
tech-stack:
  added: []
  patterns: [boot-frozen const → payload → strict-gate ingest → render-only copy (D-130-9/D-10 doctrine)]
key-files:
  created: []
  modified:
    - server.js
    - src/core/api.js
    - src/pages/auth.js
    - test/oidc-sso.test.mjs
    - src/locales/en.json
    - src/locales/fr.json
    - src/locales/de.json
    - src/locales/es.json
    - src/locales/nl.json
decisions:
  - "oidcMode emitted as explicit null when OIDC disabled (OQ1 planner ruling), matching flat-flag payload style"
  - "Mode-aware copy implemented as shared ssoModeHint() helper in auth.js, rendered at all three OIDC sign-in surfaces (login, join, signup)"
  - "secret/cert hint text references docs/DEPLOY.md by name instead of inlining rotation steps (per plan)"
metrics:
  duration: ~8 min
  completed: 2026-11-30
status: complete
actuals:
  tokens: 22000
  tasks: 2
  commits: 2
commits: 2
plan_head_before: 587da141f4103749826976ff9645583ddb60c26b
plan_head_after: 82c172fd
---

# Phase 133 Plan 01: oidcMode settings surface Summary

**One-liner:** Boot-resolved OIDC auth mode (`oidcMode` ∈ {null,'pkce','secret','cert'}) exposed publicly on `/api/config` and wired through the strict-gate api.js pipeline into mode-aware help copy on all three sign-in surfaces — no auth behavior changes, no credential content in the payload.

## What Was Built

1. **server.js `/api/config`** — `oidcMode: OIDC.enabled ? OIDC.config.mode : null` immediately after `oidcSsoOnly`, with a house-style comment covering D-133-4 public rationale (mode is observable on the wire), enum-only content, and boot-frozen sourcing (D-130-9: read from `OIDC.config`, never a per-request env read).
2. **src/core/api.js** — state default `oidcMode: null`, getter `get oidcMode()`, strict-gate ingest `typeof r.data?.oidcMode === 'string' ? … : null` (mirrors the s3Enabled idiom; T-133-02 tampering degrades to null).
3. **src/pages/auth.js** — new `ssoModeHint()` export: renders a 12px hint line under the Microsoft button naming the resolved mode. pkce → "no secret configured, nothing to rotate"; secret/cert → pointer to docs/DEPLOY.md rotation section (doc named, steps not inlined). Rendered at the login hook in task 1, extended to the join and signup hooks in task 2. Display only — no config editing (D-133-3 boundary).
4. **Locales (×5 standing gate)** — `page.auth.ssoModeHintPkce/Secret/Cert` added to en/fr/de/es/nl in the same commit as the first copy use.
5. **test/oidc-sso.test.mjs** — one spawned-server row asserting: anonymous `GET /api/config` → 200 with `oidcMode` present, null when disabled / `'pkce'` when pkce-configured, value ∈ enum, and the payload contains no `clientSecret`/`clientCert`/`clientKey`/`x5tS256`/credential-material string (T-133-01).

## Verification Results

- `node --test test/oidc-sso.test.mjs` — **58 pass / 0 fail** (57 baseline + 1 new row)
- `npm test` (full suite) — **2960 tests, 2928 pass / 0 fail / 32 skipped** (baseline 2927 + 1 new row)
- Grep gate: no `clientSecret`/`clientCert`/`clientKey` inside the `/api/config` handler region — clean

## Commits

| Task | Commit | Files |
| ---- | ------ | ----- |
| 1 (tracer: end-to-end oidcMode) | 6582a5ae | server.js, api.js, auth.js (login hook), test row, 5 locales |
| 2 (remaining auth.js hooks) | 82c172fd | auth.js (join + signup hooks) |

## Deviations from Plan

None — plan executed exactly as written. (The ×5 locale files landed in the task 1 commit rather than task 2 because the copy strings were introduced there; the standing gate requires same-commit placement.)

## Threat Model Outcomes

- **T-133-01 (Information Disclosure, critical):** mitigated — enum string only, boot-frozen source, dynamic payload assertion proves no credential-shaped field.
- **T-133-02 (Tampering, low):** mitigated — strict-gate client ingest degrades a tampered value to null.
- **T-133-SC (package legitimacy):** n/a — zero new dependencies.

## Self-Check: PASSED

- Files exist: server.js, src/core/api.js, src/pages/auth.js, test/oidc-sso.test.mjs, 5 locale files — all verified present
- Commits exist: 6582a5ae, 82c172fd — both in `git log`
- `commits: 2` measured via `git rev-list --count 587da141..HEAD`
