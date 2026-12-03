---
phase: 142-tech-debt-cleanup-draft-placement-generic-sso-button-brandin
reviewed: 2026-12-03T12:20:00Z
depth: standard
files_reviewed: 16
files_reviewed_list:
  - docs/DEPLOY.md
  - docs/wiki/en/deploy-sso-oidc.md
  - docs/wiki/fr/deploy-sso-oidc.md
  - server.js
  - src/locales/de.json
  - src/locales/en.json
  - src/locales/es.json
  - src/locales/fr.json
  - src/locales/nl.json
  - src/pages/auth.js
  - test/groups-sso.test.mjs
  - test/helpers/entra-disco-shim.mjs
  - test/i18n-pages.test.mjs
  - test/oidc-assertion.test.mjs
  - test/oidc-docs.test.mjs
  - test/oidc-sso.test.mjs
findings:
  critical: 0
  warning: 2
  info: 2
  total: 4
status: issues_found
---

# Phase 142: Code Review Report

**Reviewed:** 2026-12-03
**Depth:** standard
**Files Reviewed:** 16
**Status:** issues_found

## Summary

Reviewed the three W1/W2/W3 audit-warning closures at standard depth: the doc move (W1), the `idp === 'entra'` structural gate on the groups pass plus its pin tests and entra discovery shim (W2), and the generic-IdP-aware SSO button across server.js, auth.js and the 5 locales (W3). The code changes are sound: the D-08 gate is correctly placed before `resolveGroupsClaim`, the `oidcIdp` config echo leaks an enum only, the shim is inert without its env flag, and the ssoBtn split keeps the entra path byte-identical. However, the W3 button change was **not** propagated to the operator docs: DEPLOY.md and both wiki mirrors still assert the button label is "not yet provider-aware", which is now factually false and misleads generic-IdP operators through the smoke-test checklist. One pre-existing DEPLOY.md duplication noted as an observation.

## Warnings

### WR-01: Docs still claim the SSO button is "not yet provider-aware" — contradicts the shipped W3 change

**File:** `docs/DEPLOY.md:747-748`
**Issue:** The **UI label** paragraph says: "The sign-in button is labelled **Continue with Microsoft** in v3.18 for every provider — the label is not yet provider-aware; the flow behind it is generic." Phase 142/W3 (D-04) made exactly this provider-aware: `api.oidcIdp === 'generic'` now renders the neutral key icon + `page.auth.continueGeneric` ("Continue with SSO"). The same stale claim appears in `docs/wiki/en/deploy-sso-oidc.md:131-132` ("The sign-in button remains labelled **Continue with Microsoft** in v3.18 — UI branding is not yet provider-aware") and `docs/wiki/fr/deploy-sso-oidc.md:137-139`. Both wiki pages carry an explicit header comment that "any divergence [from DEPLOY.md] is a defect in this page" — so the canonical file and its mirrors are stale together.

**Fix:** Update all three files to state the two renderings — `entra` keeps "Continue with Microsoft" with the Microsoft four-square logo; `generic` renders "Continue with SSO" with a neutral key icon, driven by the boot-frozen `/api/config` `oidcIdp` enum.

### WR-02: Smoke-test checklist and intro copy still instruct generic-IdP operators to expect the Microsoft button

**File:** `docs/DEPLOY.md:344, 546-548` · `docs/wiki/en/deploy-sso-oidc.md:15-16, 22, 293-295` · `docs/wiki/fr/deploy-sso-oidc.md:13-14, 22, 313-316`
**Issue:** The smoke-test step 5 reads "Open `https://<your-host>/login` — the **Continue with Microsoft** button must be visible" and the intro says "Users then click **Continue with Microsoft**". For a generic-IdP deployment (e.g. the Google/Okta/Keycloak/Authentik recipes these same documents ship), the button now renders "Continue with SSO" — an operator following the checklist verbatim would conclude their config is broken when it is correct. The wiki figure callout 1 ("**Continue with Microsoft** — the SSO door") is likewise Entra-specific as a universal claim.

**Fix:** Reword to be IdP-neutral, e.g. "the SSO button (labelled **Continue with Microsoft** for Entra, **Continue with SSO** for a generic provider) must be visible", and adjust the intro sentences the same way.

## Info

### IN-01: Duplicated intro paragraph + ASCII diagram in docs/DEPLOY.md

**File:** `docs/DEPLOY.md:48-57`
**Issue:** The "one container" intro paragraph (lines 5-7) and the Traefik diagram (lines 9-14) are repeated verbatim immediately after the table of contents (lines 48-57). Pre-existing (present at diff base 4146c674), not introduced by this phase — noted as an observation only. Out-of-scope per review rules; no opportunistic fix was applied.

**Fix:** Delete the duplicate block at lines 48-57 in a future docs pass.

### IN-02: Test-local issuer mutation in runFlow is global mock state

**File:** `test/groups-sso.test.mjs:77-91` (runFlow, `idp.issuer = ENTRA_ISSUER` swap)
**Issue:** Entra-mode flows mutate the shared mock IdP's `issuer` and restore it in `finally`. This is correct for the current serial execution within the file (node:test runs tests in a file sequentially), but it is unguarded global state: a future `t.test()` parallelization or a second concurrent flow against the same `idp` would interleave with a swapped issuer and produce confusing failures. Test-robustness note only; no current misbehavior.

**Fix:** If the mock IdP grows concurrent use, derive the minted `iss` per-flow from `idp.tokenConfig` instead of mutating the module-level `idp.issuer`.

## Verified-clean areas (evidence)

- **D-08 gate (server.js:7059-7068):** `claimState` is forced to `{state:'unmapped', reason:'non-entra-idp'}` when `OIDC.config.idp !== 'entra'`, before `resolveGroupsClaim`; the team-sync cell reads `claimState.groups` only inside the mapped else-branch, so a generic IdP structurally never reaches grants or team rows. The skip logWarn is fixed-string, no claim content (D-81-10 posture holds).
- **D-03 config echo (server.js:6882):** `oidcIdp` is the boot-frozen enum or explicit `null`; no credential/issuer content. Pinned by `test/oidc-sso.test.mjs` (null/entra/generic triple).
- **D-04 ssoBtn (src/pages/auth.js:81-88):** `entra`/null paths render the original markup byte-for-byte (only wrapped in a ternary); all three call sites (login :115, join-existing :133, signup :170) route through the shared function — no new call sites (D-05).
- **Locales:** all 5 files add `page.auth.continueGeneric` in the adjacent line after `continueMicrosoft`; en value pinned by `test/i18n-pages.test.mjs`.
- **Shim (test/helpers/entra-disco-shim.mjs):** inert unless `GR8R_ENTRA_DISCO_SHIM=1` with both `OIDC_TENANT_ID` and `GR8R_MOCK_IDP_BASE` set; intercepts exactly one URL (exact-string compare) and delegates everything else to the original fetch; generic-mode children are untouched.
- **D-16:** `git diff 4146c674..HEAD -- oidc.js` is empty (byte-identical, re-verified during this review).
- **W1:** the docs diffs add only the structural-gate sentences to DEPLOY.md and both wiki mirrors, consistent with each other; `test/oidc-docs.test.mjs` pins the new DEPLOY.md wording.

---

_Reviewed: 2026-12-03_
_Reviewer: the agent (gsd-code-reviewer)_
_Depth: standard_
