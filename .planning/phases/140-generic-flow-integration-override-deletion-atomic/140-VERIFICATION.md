---
phase: 140-generic-flow-integration-override-deletion-atomic
verified: 2026-12-03T00:00:00Z
status: passed
score: 8/8 must-haves verified
covered_files:
  - .planning/phases/140-generic-flow-integration-override-deletion-atomic/140-01-PLAN.md
  - .planning/phases/140-generic-flow-integration-override-deletion-atomic/140-01-SUMMARY.md
  - docs/DEPLOY.md
  - docs/wiki/en/deploy-sso-oidc.md
  - docs/wiki/fr/deploy-sso-oidc.md
  - oidc.js
  - server.js
  - test/domain-admission-sso.test.mjs
  - test/groups-sso.test.mjs
  - test/helpers/oidc-idp.mjs
  - test/oidc-assertion.test.mjs
  - test/oidc-byte-pin.test.mjs
  - test/oidc-config.test.mjs
  - test/oidc-docs.test.mjs
  - test/oidc-sso.test.mjs
covered_digest: "v2:sha256:527a4f030e70b0682c3ff3b8e6a76e6ba919a2f4f463de9557c6f208fdc3d6fa"
behavior_unverified: 0
overrides_applied: 0
re_verification:
  previous_status: passed
  previous_score: 8/8
  gaps_closed: []
  gaps_remaining: []
  regressions: []
  trigger: "Phase 142 commits (966c7f23, 6d4f259e, ad773058) touched oidc.js and server.js after this verification ran — digest refreshed, all truths re-verified against current source, all suites re-run green."
---

# Phase 140: Generic Flow Integration + Override Deletion (ATOMIC) — Verification Report

**Phase Goal:** Generic mode runs the full OIDC flow from discovery with no provider-specific branches; Entra deployments are byte-identical; the test-only `OIDC_ISSUER_OVERRIDE` is gone.
**Verified:** 2026-12-03T00:00:00Z
**Status:** passed
**Re-verification:** Yes — after Phase 142 (tech-debt cleanup, commits `966c7f23`/`6d4f259e`/`ad773058`) touched `oidc.js` and `server.js`; fresh `covered_files` digest, source re-checked against current tree, all suites re-executed green (config+assertion+byte-pin 105 pass, sso+groups+domain 109 pass, docs 21 pass; only the 2 pre-existing `preserve-caught-error` lint errors at `oidc.js:175/177` remain). No regressions: discovery derivation (`oidc.js:605`), generic completeness guard (`:568`), `email_verified === true` literal (`:266/275`), cert `aud` (`:664`), `await` buildAuthUrl (`server.js:6922`), `resolveEmailTrust` delegation (`server.js:6978`), override grep still 0 hits.
**Commit verified:** `6f408ec2` (feat, 12 files, +359/−177) — tree unchanged since (`2593d1e8` touches only `.planning/`; working tree clean except the untracked draft).

## Goal Achievement

### Observable Truths

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| 1 | Generic `/start` Location is the discovery `authorization_endpoint` (origin+path verbatim) carrying exactly the ten D-140-1 params; no Entra hardcode consulted (FLOW-01, roadmap SC1) | ✓ VERIFIED | `oidc.js:596-613` — `async buildAuthUrl`, generic base `(await ensureDisco()).authorization_endpoint`, `URLSearchParams` ten keys unchanged. `buildAuthUrl (iii)` vector (vendor path honoured, `AUTH_PARAM_ORDER`) + e2e `test/oidc-sso.test.mjs:66` (`location.startsWith(\`${idp.base}/oauth2/v2.0/authorize\`)`) both green. |
| 2 | Generic discovery without `authorization_endpoint` fails closed with the existing value-free throw; Entra keeps jwks/token check set (D-140-2, T-140-01) | ✓ VERIFIED | `oidc.js:561` `if (config.idp === 'generic' && !doc.authorization_endpoint) throw new Error('oidc discovery document incomplete')` — exact same literal; exact-issuer compare `oidc.js:556` untouched. `buildAuthUrl (i)` vector asserts `/oidc discovery document incomplete/`. |
| 3 | Generic `email_verified` omitted/`false`/`'true'`/`1` never links or JIT-provisions; only literal `=== true` links (FLOW-03, SC2, T-140-03) | ✓ VERIFIED | `oidc.js:242` literal `claims.email_verified === true`; generic branch returns `canLink:true`. 5 generic unit rows (`true`/omitted/`'true'`/`1`/`false`) in `TRUST_ROWS`; e2e omitted+false negatives kept at `test/oidc-sso.test.mjs:198-226`. All green. |
| 4 | Generic `tid`/`acct`/`idp` are ignored; a verified email links a pre-existing local account (D-140-4) | ✓ VERIFIED | Generic branch returns `isPinnedTenant:false, guestShape:false`; gate `server.js:6984` unchanged (`existing && !(canLink && verifiedEmail)` reduces to `existing && !verifiedEmail`). Unit rows carry `tid/acct/idp` and still pass. |
| 5 | Entra (no `OIDC_ISSUER_URL`) authorize URL + cert assertion golden byte-identical; `buildAuthUrl` never fetches (COMPAT-01, D-140-L1) | ✓ VERIFIED | Entra arm textually the old expression (`\`${config.issuer.replace(/\/v2\.0$/, '')}/oauth2/v2.0/authorize\``); `test/oidc-assertion.test.mjs` untouched since `dae3b240` and green in V2; `buildAuthUrl (ii)` stubs fetch to throw and still resolves; `test/oidc-byte-pin.test.mjs` green. |
| 6 | Generic cert assertion `aud` = the exact discovery `token_endpoint` POSTed to; Entra keeps `config.assertionAud` (D-140-3, T-140-02) | ✓ VERIFIED | `oidc.js:621` destructures `token_endpoint`, used at `:657` (aud) and `:663` (POST) — same value, no second fetch. T14 decodes wire assertion → `aud === ${issuer}/token` with two fetches; T14b proves Entra `aud = config.assertionAud` while POSTing a different discovery endpoint. |
| 7 | Truthy `OIDC_TRUST_TENANT_EMAIL` in generic emits exactly one extra value-free line; Entra tid/canLink/trust policy byte-equivalent (COMPAT-02, D-140-6/7) | ✓ VERIFIED | `oidc.js:534-536` second literal `log('oidc: OIDC_TRUST_TENANT_EMAIL is ignored in generic idp mode')` (enum line at `:531` untouched). `resolveEmailTrust` (`oidc.js:236`) reproduces the four `server.js` expressions incl. `typeof claims.idp === 'string'` (verified against the pre-140 diff). 14-row trust table + boot-note deepEqual test all green. |
| 8 | Override gone outside `.planning/` and the untracked draft; mock + all suites boot generic via `OIDC_ISSUER_URL`, green against loopback mock (COMPAT-03, SC5) | ✓ VERIFIED | V1 grep = 0 hits; `grep -c OIDC_ISSUER_OVERRIDE` = 0 in `oidc.js`/`server.js`/mock/4 suites; mock `idp.issuer = idp.base` (`:231`), discovery at `/.well-known/openid-configuration` advertising `authorization_endpoint` (`:135`); V3 112/112 pass. |

**Score:** 8/8 truths verified (0 present-behavior-unverified)

### Required Artifacts

| Artifact | Expected | Status | Details |
|----------|----------|--------|---------|
| `oidc.js` | exported pure `resolveEmailTrust({idp,issuer,tenantId,trustTenantEmail,claims})` | ✓ VERIFIED | `:236`; no `process.env`/config/clock; returns 4-field object in both modes |
| `oidc.js` | `async buildAuthUrl` branching only the base | ✓ VERIFIED | `:596`; Entra expression textually old; generic via discovery |
| `oidc.js` | generic-only completeness guard; cert `aud = config.idp === 'generic' ? token_endpoint : config.assertionAud` | ✓ VERIFIED | `:561`, `:657` |
| `oidc.js` | second literal value-free boot note | ✓ VERIFIED | `:534-536` |
| `oidc.js` | Entra issuer arm no longer reads the override; header entry deleted | ✓ VERIFIED | `:294-296`; header lines removed |
| `server.js` | `await` at /start; callback delegates; override comment deleted | ✓ VERIFIED | `:6915` (1 await); `:6971` (1 `resolveEmailTrust({`); grep = 0 |
| `test/helpers/oidc-idp.mjs` | issuer=origin, discovery at origin path w/ `authorization_endpoint` | ✓ VERIFIED | `:135`, `:231`; authorize route/capture unchanged |
| `test/oidc-config.test.mjs` | rewritten T14 (+T14b), 3 buildAuthUrl vectors, 14 trust rows, boot note | ✓ VERIFIED | diff + green suite |
| 4 suites | env on `OIDC_ISSUER_URL`, call-time knobs, computed cert payload | ✓ VERIFIED | 17/3/1/1 `OIDC_ISSUER_URL` refs; `assertionKnobs()` factory; `expectedCertPayload()` |
| docs ×3 | override matrix row removed | ✓ VERIFIED | one row deleted per file; census 10; no `OIDC_ISSUER_URL` added |

### Key Link Verification

| From | To | Via | Status | Details |
|------|----|-----|--------|---------|
| `server.js:6915` | `oidc.js` async `buildAuthUrl` | `await OIDC.buildAuthUrl(...)` | ✓ WIRED | exactly 1 awaited call; `[object Promise]` tripwire (`test/oidc-sso.test.mjs:888-895`) green |
| generic cert `aud` | POSTed URL | same destructured `token_endpoint` (`oidc.js:621/657/663`) | ✓ WIRED | T14 proves it; no second `ensureDisco` |
| `resolveEmailTrust.issuer` | Entra guestShape | `claims.idp !== issuer` | ✓ WIRED | `oidc.js:247`; server passes `OIDC.config.issuer` |
| mock `idp.issuer` | discovery issuer + token `iss` | `iss: this.issuer` (`:100`), `issuer: idp.issuer` (`:135`) | ✓ WIRED | single seam `idp.issuer = idp.base` |
| `ASSERTION_KNOBS`/`FSV_ENV`/cert payload | post-`before()` base | `assertionKnobs()` factory, `${idp.base}/token` in test bodies | ✓ WIRED | suites green |
| docs | census floor 10 | no `OIDC_ISSUER_URL` added | ✓ WIRED | DEPLOY census 10; WIKI-03 4/4 green |

### Behavioral Spot-Checks / Gate Execution

| Gate | Command | Result | Status |
|------|---------|--------|--------|
| V1 | `grep -rn OIDC_ISSUER_OVERRIDE … (excl .planning, draft)` | 0 lines | ✓ PASS |
| V2 | `node --test oidc-config oidc-assertion oidc-docs oidc-gates` | 114 pass / 0 fail | ✓ PASS |
| V3 | `rm -rf /tmp/projects-*; node --test oidc-byte-pin oidc-sso groups-sso domain-admission-sso` | 112 pass / 0 fail | ✓ PASS |
| V4 | `node --test wiki-validation-134` | 13 pass / 1 fail = WIKI-01 (accepted red, untracked draft) | ✓ PASS (accepted) |
| WIKI-03 | `node --test --test-name-pattern='WIKI-03' wiki-validation-134` | 4/4 pass | ✓ PASS |
| census | derived `OIDC_*` count in DEPLOY + 2 wikis | 10 / 10 / 10 | ✓ PASS |
| V6 | `npx eslint oidc.js server.js <6 files>` | only 2 pre-existing `preserve-caught-error` @ `oidc.js:175:7`/`:177:5` (untouched code; shifted from :177/:179) | ✓ PASS |

### Threat Model Check (T-140-01..07)

| Threat | Mitigation | Status |
|--------|-----------|--------|
| T-140-01 Spoofing (discovery) | exact `doc.issuer !== config.issuer` retained (`:556`); endpoints only from pinned doc; generic completeness fails closed | ✓ PRESENT |
| T-140-02 Tampering (cert aud) | `aud` = same `token_endpoint` POSTed to (`:621/657/663`); proven by T14 | ✓ PRESENT |
| T-140-03 EoP (generic trust) | literal `email_verified === true`; unit + e2e negatives | ✓ PRESENT |
| T-140-04 Repudiation (override/doc) | override removed from prod + 3 doc rows; `oidc-docs` asserts absence; census 10 | ✓ PRESENT |
| T-140-05 EoP (Entra policy extraction) | four expressions copied verbatim incl. `typeof idp` check; `issuer` input added; guest e2e → Entra-equivalence unit rows | ✓ PRESENT |
| T-140-06 Tampering (authorize base) | base from issuer-pinned discovery; `redirect_uri = appBase(req)+callback` unchanged (`server.js:6899`) | ✓ PRESENT |
| T-140-07 Info disclosure (logs/throw) | boot note names var only; throw reuses value-free literal; `/start` failure → dispatch 500, no ad-hoc redirect | ✓ PRESENT |

### Requirements Coverage

| Requirement | Source | Status | Evidence |
|-------------|--------|--------|----------|
| FLOW-01 | 140-01 | ✓ SATISFIED | Truth 1+2; buildAuthUrl (i)/(iii); e2e happy path |
| FLOW-03 | 140-01 | ✓ SATISFIED | Truth 3; 5 generic unit rows + e2e omitted/false |
| COMPAT-01 | 140-01 | ✓ SATISFIED | Truth 5; assertion file untouched + green; buildAuthUrl (ii) |
| COMPAT-02 | 140-01 | ✓ SATISFIED | Truth 7; 14 trust rows + boot-note test |
| COMPAT-03 | 140-01 | ✓ SATISFIED | Truth 8; V1 + V3 + census |

No orphaned requirements: REQUIREMENTS.md maps only FLOW-01/03 + COMPAT-01..03 to Phase 140; COMPAT-04 is Phase 141.

### Anti-Patterns Found

| File | Line | Pattern | Severity | Impact |
|------|------|---------|----------|--------|
| — | — | No TBD/FIXME/XXX, no stub returns, no override remnants | — | None |
| `oidc.js` | 195-235 | RESOLVED after verification — `resolveEmailTrust` (with its doc block) was moved below `validateIssuerUrl`, so each JSDoc sits directly above its function (fix commit `dcdf0e27`) | ✅ RESOLVED | Cosmetic only; `node --test test/oidc-config.test.mjs test/oidc-assertion.test.mjs` → 97 pass / 0 fail after the move |

### Deferred Items

| Item | Addressed In | Evidence |
|------|-------------|----------|
| Generic operator surface (`OIDC_ISSUER_URL` docs, recipes) | Phase 141 | ROADMAP Phase 141 "Operator Surface, Recipes & Real-IdP Ship Gate"; census floor 10 preserved |
| COMPAT-04 generic cert-mode limitation docs | Phase 141 | REQUIREMENTS.md `COMPAT-04 | Phase 141` |
| Real-IdP live smoke test | Phase 141 | ROADMAP Phase 141 / VERIFY-02 |
| `docs/draft-sso-generic-idp.md` WIKI-01 red | accepted (D-140-L4) | untracked; explicitly do-not-fix |

### Human Verification Required

None. All must-have truths are exercised by passing unit/e2e vectors; no behavior-dependent invariant is left unexercised. (Visual/UX not in scope.)

### Gaps Summary

None. All 8 must-have truths and all 5 roadmap success criteria are verified against source + executed gates. `OIDC_ISSUER_OVERRIDE` has zero occurrences outside `.planning/` and the untracked draft; the mock and all suites boot generic via `OIDC_ISSUER_URL` and run green; Entra behavior is byte-frozen (assertion test untouched, byte-pin green). Only the accepted WIKI-01 red remains.

## Re-Verification (2026-12-03, after Phase 142)

| Check | Command | Result | Status |
|-------|---------|--------|--------|
| Truth re-check | grep/read current `oidc.js` + `server.js` | `:605` discovery base, `:568` completeness guard, `:266/275` `=== true` literal, `:664` aud, `:621/670` token_endpoint; `server.js:6922` await, `:6978` delegation | ✓ 8/8 unchanged |
| Override deletion | `grep OIDC_ISSUER_OVERRIDE` in prod + tests | 0 hits everywhere (only `.planning/` + untracked draft) | ✓ PASS |
| V2-style | `node --test oidc-config oidc-assertion oidc-byte-pin` | 105 pass / 0 fail | ✓ PASS |
| V3-style | `node --test oidc-sso groups-sso domain-admission-sso` (fresh `/tmp/projects-*`) | 109 pass / 0 fail | ✓ PASS |
| Docs | `node --test oidc-docs` | 21 pass / 0 fail | ✓ PASS |
| Lint | `npx eslint oidc.js server.js` | only the 2 pre-existing `preserve-caught-error` @ `oidc.js:175/177` | ✓ PASS |

---

_Verified: 2026-12-03T00:00:00Z (re-verified after Phase 142)_
_Verifier: the agent (gsd-verifier)_