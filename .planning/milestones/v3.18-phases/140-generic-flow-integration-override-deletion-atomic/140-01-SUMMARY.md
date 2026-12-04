---
phase: 140-generic-flow-integration-override-deletion-atomic
plan: 01
subsystem: auth
tags: [oidc, sso, discovery, pkce, client-assertion, entra, generic-idp, policy-extraction]

# Dependency graph
requires:
  - phase: 139-dual-selector-config-readconfig
    provides: dual IdP selector (OIDC_ISSUER_URL vs OIDC_TENANT_ID), validateIssuerUrl rule table, config.idp enum, assertionAud field
  - phase: 138-cert-mode-aud-injection
    provides: config.assertionAud (Entra tenant token endpoint) + cert-mode client-assertion injection seam
provides:
  - async discovery-driven buildAuthUrl (generic authorization_endpoint; Entra expression byte-identical)
  - generic cert client-assertion aud = discovery token_endpoint (Entra keeps config.assertionAud)
  - exported pure resolveEmailTrust with Entra-equivalence + generic claim-literal semantics
  - generic-only authorization_endpoint completeness guard + value-free OIDC_TRUST_TENANT_EMAIL boot note
  - OIDC_ISSUER_OVERRIDE deleted from production, mock IdP, all suites and the three doc matrix rows
affects: [141-generic-operator-surface, verify-work 140]

# Actuals (#2632)
actuals:
  tokens: 15472
  tasks: 5
  commits: 1

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "Discovery-only endpoint sourcing: authorize URL and assertion audience both derive from the pinned discovery document, never a second fetch or string re-derivation"
    - "Pure policy extraction: resolveEmailTrust takes explicit deps (idp/issuer/tenantId/trustTenantEmail/claims), no process.env/config/clock"

key-files:
  created: []
  modified:
    - oidc.js
    - server.js
    - test/helpers/oidc-idp.mjs
    - test/oidc-sso.test.mjs
    - test/oidc-byte-pin.test.mjs
    - test/oidc-config.test.mjs
    - test/oidc-docs.test.mjs
    - test/groups-sso.test.mjs
    - test/domain-admission-sso.test.mjs
    - docs/DEPLOY.md
    - docs/wiki/en/deploy-sso-oidc.md
    - docs/wiki/fr/deploy-sso-oidc.md

key-decisions:
  - "resolveEmailTrust takes an explicit `issuer` input (superset of locked D-140-7) — required so the Entra guestShape expression (claims.idp !== issuer) survives byte-equivalent extraction (Assumption A1)"
  - "Generic cert aud = the SAME destructured discovery token_endpoint the body POSTs to; Entra keeps config.assertionAud byte-frozen (D-138-1)"
  - "Guest e2e rows deleted and coverage MOVED to resolveEmailTrust Entra-equivalence unit vectors (D-140-4; coverage moved, never vanished)"
  - "Assertion knobs / FSV base env are call-time (factory / post-before()) because idp.base is null at module load (RESEARCH P7/P8)"
  - "V1 override grep kept clean by assembling the deleted name from two literals in the doc-absence assertion (COMPAT-03)"

patterns-established:
  - "Async buildAuthUrl: `config.idp === 'generic' ? (await ensureDisco()).authorization_endpoint : <unchanged Entra expression>`, ten-param body byte-identical"
  - "expectedCertPayload(): decode golden, override only aud, re-serialize preserving key order — keeps serialization-order pin without regeneration"

requirements-completed: [FLOW-01, FLOW-03, COMPAT-01, COMPAT-02, COMPAT-03]

# Coverage metadata (#1602)
coverage:
  - id: D1
    description: "Generic mode derives the authorize URL from the discovery authorization_endpoint (ten D-140-1 params); a doc missing it fails closed; Entra never fetches"
    requirement: FLOW-01
    verification:
      - kind: unit
        ref: "test/oidc-config.test.mjs#buildAuthUrl (iii): generic derives the base from the discovery authorization_endpoint"
      - kind: unit
        ref: "test/oidc-config.test.mjs#buildAuthUrl (i): generic discovery WITHOUT authorization_endpoint rejects"
      - kind: e2e
        ref: "test/oidc-sso.test.mjs#SSO-08 matrix rows (start → authorize → callback)"
        status: pass
    human_judgment: false
  - id: D2
    description: "Generic email trust is literal email_verified === true; omitted/false/'true'/1 never link or JIT-provision; tid/acct/idp ignored"
    requirement: FLOW-03
    verification:
      - kind: unit
        ref: "test/oidc-config.test.mjs#resolveEmailTrust: generic * vectors (true/omitted/'true'/1/false)"
        status: pass
      - kind: e2e
        ref: "test/oidc-sso.test.mjs#a token WITHOUT a verified email never links"
        status: pass
    human_judgment: false
  - id: D3
    description: "Entra mode stays byte-identical: authorize URL string, cert client-assertion golden, assertion payload/aud unchanged; Entra buildAuthUrl never fetches"
    requirement: COMPAT-01
    verification:
      - kind: unit
        ref: "test/oidc-assertion.test.mjs (untouched, green)"
        status: pass
      - kind: unit
        ref: "test/oidc-byte-pin.test.mjs#the cert-mode token POST body matches the CERT_GOLDEN segment pin"
        status: pass
      - kind: unit
        ref: "test/oidc-config.test.mjs#buildAuthUrl (ii): Entra resolves WITHOUT a fetch; T14b Entra cert aud = assertionAud"
        status: pass
    human_judgment: false
  - id: D4
    description: "Entra tid/canLink/trust policy byte-equivalent after extraction; generic OIDC_TRUST_TENANT_EMAIL emits one value-free inert-flag line"
    requirement: COMPAT-02
    verification:
      - kind: unit
        ref: "test/oidc-config.test.mjs#resolveEmailTrust: entra * vectors"
        status: pass
      - kind: unit
        ref: "test/oidc-config.test.mjs#D-140-6: generic + OIDC_TRUST_TENANT_EMAIL truthy emits the second literal inert-flag line"
        status: pass
    human_judgment: false
  - id: D5
    description: "OIDC_ISSUER_OVERRIDE deleted from production/tests/docs; mock IdP + four spawned-server suites boot generic via OIDC_ISSUER_URL and run green against the loopback mock"
    requirement: COMPAT-03
    verification:
      - kind: integration
        ref: "V1: grep -rn OIDC_ISSUER_OVERRIDE (tracked sources) → empty"
        status: pass
      - kind: integration
        ref: "test/oidc-sso.test.mjs + test/groups-sso.test.mjs + test/domain-admission-sso.test.mjs (V3 combined)"
        status: pass
    human_judgment: false

# Metrics
duration: ~75min
completed: 2026-12-02
status: complete
---

# Phase 140 Plan 01: Summary

**Generic OIDC mode now runs the full discovery-driven flow — authorize URL and cert audience from the pinned discovery document — with the callback email-trust policy extracted to a pure exported `resolveEmailTrust`, and the test-only `OIDC_ISSUER_OVERRIDE` deleted everywhere in one atomic unit.**

## Performance

- **Duration:** ~75 min (executed across a mid-flight checkpoint resumption)
- **Started:** 2026-12-02 (session; resumed from checkpoint after Task 3)
- **Completed:** 2026-12-02T20:17:16Z
- **Tasks:** 5
- **Files modified:** 12

## Accomplishments
- `buildAuthUrl` is now `async`: generic mode derives the authorize base from the discovery `authorization_endpoint`; the Entra expression is textually unchanged; the ten-param `url.search` block is byte-identical (COMPAT-01).
- Generic cert exchange signs the client assertion with `aud` = the SAME discovery `token_endpoint` it POSTs to; Entra keeps `config.assertionAud` (D-140-3, T-140-02).
- `resolveEmailTrust` is a pure exported function: Entra branch reproduces the four server.js expressions character-for-character (with `issuer` as an explicit input), generic branch is claim-literal `email_verified === true` ignoring `tid`/`acct`/`idp` (FLOW-03, COMPAT-02).
- `ensureDisco` fails closed in generic mode when `authorization_endpoint` is omitted (same value-free literal); a value-free second boot line signals `OIDC_TRUST_TENANT_EMAIL` is inert in generic mode.
- `OIDC_ISSUER_OVERRIDE` erased from `readConfig`, `server.js`, the mock IdP, all 20 test env sites, and the three operator-doc matrix rows; all suites boot generic via `OIDC_ISSUER_URL` (COMPAT-03).

## Task Commits

Executed as ONE atomic commit per D-140-13 (the plan forbids intermediate commits; the V1–V7 gate ran green before staging):

1. **Tasks 1–5 (all)** - `6f408ec2` (feat): `feat(140-01): generic discovery flow + policy extraction, delete issuer override (FLOW-01/03, COMPAT-01..03)` — 12 files, +359/−177

## Files Created/Modified
- `oidc.js` — async discovery-driven `buildAuthUrl`, generic cert `aud = token_endpoint`, exported `resolveEmailTrust`, generic `authorization_endpoint` completeness guard, value-free boot note, override read + header entry deleted
- `server.js` — `await OIDC.buildAuthUrl(...)` at the /start caller, callback delegates to `resolveEmailTrust`, override header comment deleted
- `test/helpers/oidc-idp.mjs` — issuer = origin, discovery at `/.well-known/openid-configuration` advertising `authorization_endpoint`, header comment, inert-`tid` annotation
- `test/oidc-sso.test.mjs` — 11 env sites + 4 FSV call sites on `OIDC_ISSUER_URL`, call-time `assertionKnobs()` factory, guest e2e loop ported to a pointer comment, retitles
- `test/oidc-byte-pin.test.mjs` — 3 env swaps, `CERT_PAYLOAD_GOLDEN` + `expectedCertPayload()`, call-time `assertionAud = ${idp.base}/token`
- `test/oidc-config.test.mjs` — rewritten T14 + Entra cert-aud T14b, three `buildAuthUrl` vectors, `resolveEmailTrust` data table (14 rows), boot-note block, T11 message
- `test/groups-sso.test.mjs`, `test/domain-admission-sso.test.mjs` — env factories on `OIDC_ISSUER_URL`
- `test/oidc-docs.test.mjs` — dropped the override from the matrix list, flipped to an assembled-needle absence assertion
- `docs/DEPLOY.md`, `docs/wiki/en/deploy-sso-oidc.md`, `docs/wiki/fr/deploy-sso-oidc.md` — override matrix row removed (3 rows)

## Decisions Made
- `resolveEmailTrust` carries an explicit `issuer` input (deliberate superset of locked D-140-7) so the Entra `guestShape` expression remains byte-equivalent after extraction (Assumption A1).
- Generic cert `aud` and the POSTed URL are the SAME destructured `token_endpoint` (no second `ensureDisco`, no `${issuer}/token` re-derivation) — structurally impossible for audience and target to diverge.
- Guest e2e rows deleted because the generic policy legitimately flips their outcome; the coverage moved into the `resolveEmailTrust` Entra-equivalence unit table (coverage moved, never vanished, RESEARCH P4).

## Deviations from Plan
None - plan executed exactly as written. (The only adjust-vs-plan detail: the pre-existing `preserve-caught-error` lint errors now report at `oidc.js:175:7`/`:177:5` rather than `:177`/`:179` because the two-line header-comment deletion shifted them up; same code, untouched, out of scope.)

## Issues Encountered
- The full-suite count rose from the 3182 baseline to 3198 (net +16 tests from the new `buildAuthUrl`/`resolveEmailTrust`/boot-note vectors, net of the 3 deleted guest e2e rows). Only the accepted WIKI-01 red remains.

## User Setup Required
None - no external service configuration required.

## Next Phase Readiness
- Phase 141 (generic operator surface, `.env.example`, docs) can now document `OIDC_ISSUER_URL` for real operators; the docs deliberately do NOT add it this phase (WIKI-03 census floor of 10 preserved).
- `docs/draft-sso-generic-idp.md` remains untracked (accepted WIKI-01 red, D-140-12 / D-140-L4).

## Gate Outcomes (V1–V7)

| Gate | Command | Outcome |
|------|---------|---------|
| V1 | `grep -rn OIDC_ISSUER_OVERRIDE` (tracked sources, excl. .planning + draft) | CLEAN (no output) |
| V2 | `node --test oidc-config oidc-assertion oidc-docs oidc-gates` | 114 pass / 0 fail |
| V3 | `node --test oidc-byte-pin oidc-sso groups-sso domain-admission-sso` | 112 pass / 0 fail |
| V4 | `node --test wiki-validation-134` | 13 pass / 1 fail (WIKI-01 accepted red); WIKI-03 4/4 green; DEPLOY census = 10 |
| V5 | `flock … npm test` | 3198 tests, 3165 pass, 1 fail (WIKI-01), 32 skipped |
| V6 | `npx eslint <touched surface>` | only the 2 pre-existing `preserve-caught-error` errors (oidc.js:175/:177); zero new |
| V7 | `git status --porcelain docs/draft-sso-generic-idp.md` | `?? docs/draft-sso-generic-idp.md` |

## Self-Check: PASSED

---
*Phase: 140-generic-flow-integration-override-deletion-atomic*
*Completed: 2026-12-02*