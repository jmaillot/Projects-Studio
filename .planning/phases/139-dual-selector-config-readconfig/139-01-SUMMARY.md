# Plan 139-01 Summary: Dual-Selector Config (`readConfig`)

**Completed:** 2026-12-02
**Requirements:** CONFIG-01, CONFIG-02, CONFIG-03, CONFIG-04, VERIFY-01
**Plans executed:** 1/1 (139-01, 3 tasks)
**Verification:** VERIFIED — 5/5 success criteria (see 139-VERIFICATION.md)

## What was built

`readConfig` now resolves an IdP selector: `OIDC_ISSUER_URL` → generic mode, `OIDC_TENANT_ID` → entra mode, both → ambiguity boot-throw, neither → SSO off (no-oracle). A pure `validateIssuerUrl(raw)` helper enforces the §9-1 rule table fail-closed — https required, path-bearing issuers accepted, query/fragment refused, exactly one trailing slash accepted on any form (≥2 refused), loopback carve-out for `127.0.0.1`/`[::1]`, `localhost` refused, no further normalization — with value-free named-reason throws (`oidc: issuer config — ` family). Generic config assembly sets `idp: 'generic'`, forces `trustTenantEmail` false, echoes `tenantId: null`, and leaves `assertionAud` undefined with a named guard as the first statement of the cert branch (the seam Phase 140 wires from discovery). The boot log emits once at config resolve: `oidc: mode=<mode> idp=<idp>` — enum-only, nothing when SSO is off.

## Decisions honored

- D-139-1 rule table + mode flag; D-139-2 pure validateIssuerUrl; D-139-3 single emit at resolve; D-139-4 undefined assertionAud + named guard; D-139-5/6 selector semantics + §9-1 rules; D-139-7 entra unchanged (goldens untouched); D-139-8 no server.js change, `OIDC_ISSUER_OVERRIDE` ignored-not-deleted; D-139-9 any-form trailing slash; D-139-10 value-free throws.

## Deviations

1. Public config whitelist extended with `idp` + `assertionAud` (the explicit echo whitelist was dropping them; no entra assertion depends on it).
2. test/oidc-gates.test.mjs:122 boot-log regex pin updated alongside the template change (separate commit `5c70e487`).
3. Duplicate `issuer` declaration removed during the selector landing.

## Verify results

- test/oidc-config.test.mjs: 68/68 (15 issuer vectors + selector/log/guard vectors)
- entra suites (oidc-sso + oidc-byte-pin + oidc-gates): 67/67, zero golden edits
- server.js diff: empty; blast radius = oidc.js, test/oidc-config.test.mjs, test/oidc-gates.test.mjs
- Full suite at `5c70e487`: 3182 tests / 3148 pass / 2 reds — WIKI-01 (accepted) + backup-scheduler overlap test (environmental: `/tmp` usrquota ~88 MiB vs the test's 96 MB footprint; passes isolated with `TMPDIR=/dev/shm`; fails identically at base).
- Final gate re-run at `0f0d3dd4` (after clearing ~5,400 stale `/tmp/projects-*` dirs): **3182 tests / 3149 pass / 1 red / 32 skipped** — WIKI-01 only; backup-scheduler passes 13/13 in isolation and in-suite.

## Commits

- `b3a3cad5` — validateIssuerUrl + rule-table vectors
- `363a5d51` — dual selector + generic assembly + cert guard + idp boot log
- `5c70e487` — gate (a) pin update
- `0f0d3dd4` — lint cleanup (duplicate `tenantId` key, issuer-prefix constant pin)

## Notes for next phase

- Phase 140 replaces the cert-branch guard with the discovery fill and reuses `validateIssuerUrl` for the discovery-issuer byte-compare.
- Owner action recommended: raise `/tmp` quota for uid 1000 (or run suite with `TMPDIR=/dev/shm`); ~5,474 stale `/tmp/projects-*` dirs (~5 GB) are cleanup candidates.