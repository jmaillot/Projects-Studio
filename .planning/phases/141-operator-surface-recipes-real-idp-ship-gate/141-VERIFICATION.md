---
phase: 141-operator-surface-recipes-real-idp-ship-gate
verified: 2026-12-03T14:40:00Z
status: complete
score: 4/4 must-haves verified
covered_files:
  - .env.example
  - .planning/phases/141-operator-surface-recipes-real-idp-ship-gate/141-01-PLAN.md
  - .planning/phases/141-operator-surface-recipes-real-idp-ship-gate/141-01-SUMMARY.md
  - .planning/phases/141-operator-surface-recipes-real-idp-ship-gate/141-02-PLAN.md
  - .planning/phases/141-operator-surface-recipes-real-idp-ship-gate/141-02-SUMMARY.md
  - .planning/phases/141-operator-surface-recipes-real-idp-ship-gate/141-SMOKE.md
  - README.md
  - docs/DEPLOY.md
  - docs/wiki/en/deploy-quickstart.md
  - docs/wiki/en/deploy-sso-oidc.md
  - docs/wiki/fr/deploy-quickstart.md
  - docs/wiki/fr/deploy-sso-oidc.md
  - oidc.js
  - test/oidc-config.test.mjs
  - test/oidc-docs.test.mjs
covered_digest: "v2:sha256:d3acb94bc9166c98575e52b85e38f12cdaabd75b38f48fa2dd6e071bb1fd2ac6"
behavior_unverified: 0
overrides_applied: 0
re_verification:
  previous_status: complete
  previous_score: 4/4
  gaps_closed: []
  gaps_remaining: []
  regressions: []
unverified-prohibition: human review recommended — prohibitions checked by grep/judgment only (autonomous mode, judgment-tier soft gate)
gaps: []
deferred: []
behavior_unverified_items: []
coincidental_reliance_items: []
human_verification:
  - test: "Accept the recorded VERIFY-02 live-smoke evidence as the ship-gate attestation (or re-witness a sign-in)"
    expected: "Both provider blocks in 141-SMOKE.md are complete, internally consistent, and match the recipes; the owner (JM) confirms the runs happened as recorded"
    why_human: "The interactive IdP sign-ins were owner-executed in a real browser; the agent cannot re-derive browser-only attestations (session, SSO button visibility, prompt=select_account harmlessness)"
    result: "ACCEPTED by owner (JM) on 2026-12-03 — no re-witness needed; the owner personally performed both sign-ins recorded in 141-SMOKE.md and confirms the tables match the runs"
---

# Phase 141: Operator Surface, Recipes & Real-IdP Ship Gate Verification Report

**Phase Goal:** A self-hoster can enable SSO against Google, Okta, Keycloak, Authentik or Auth0 by following shipped recipes, and generic SSO is proven against a real IdP before ship
**Verified:** 2026-12-03T14:40:00Z
**Status:** human_needed (human items only; no gaps)
**Re-verification:** Yes — after Phase 142 tech-debt cleanup (draft moved to `.planning/research/`, provider-aware SSO-button docs added)

## Goal Achievement

### Observable Truths

| # | Truth (SC) | Status | Evidence |
|---|------------|--------|----------|
| 1 | SC-1: `.env.example` dual-selector SSO block with mutual-exclusion rule + five ready-to-copy issuer examples (Google, Okta, Keycloak, Authentik, Auth0) | ✓ VERIFIED | `.env.example:160-168` dual-selector rule ("exactly one … Both set -> boot refusal; neither -> SSO off"), `:175-181` five issuer examples, `:182-189` `OIDC_ISSUER_URL=`; pinned by green `test/oidc-docs.test.mjs` (`.env.example` block test, 0 fail) |
| 2 | SC-2: DEPLOY §5 titled "Optional: single sign-on (OIDC)"; Entra preserved as subsection; AADSTS scoped Entra-only; generic section states `email_verified` "fix it at the IdP" + groups UNMAPPED; four recipes in DEPLOY + wiki EN/FR 1:1; Auth0 = table row + trailing-slash note | ✓ VERIFIED | `docs/DEPLOY.md:341` (`### Optional: single sign-on (OIDC)`), `:439` `#### Microsoft Entra`, `:611` `#### Generic OIDC providers` (claim-literal rule, UNMAPPED, Entra-only AADSTS sentence at :618-619), four `#####` recipes at :641/:662/:680/:698 (each with Client/Redirect/Issuer/Mode/email_verified/Run-it leads; Authentik property-mapping precedes its Run it), Auth0 row at :737 + trailing-slash note; wiki EN `:118-142` / FR `:124-156` carry `OIDC_ISSUER_URL` rows and the generic section at mirrored `##` ordinals; census WIKI-03 green |
| 3 | SC-3: `test/oidc-docs.test.mjs` asserts new sections while every Entra assertion keeps passing; COMPAT-04 cert-mode scoping stated in docs and pinned | ✓ VERIFIED | `node --test test/oidc-docs.test.mjs` → fail 0; COMPAT-04 four-row limits table + `prompt=select_account` quirk present in DEPLOY (four limitations incl. kid-selection/300s/PS256/Google-private_key_jwt) and pinned by the doc-contract suite; the 12 Entra behaviour pins untouched (only the two stale activation pins rewritten per D-141-7) |
| 4 | SC-4: real-IdP live smoke (Authentik + Google, owner ruling 4) executed with findings recorded in a VERIFICATION artifact — ship gate | ✓ VERIFIED (attested; artifact complete) | `141-SMOKE.md` complete: 0 `[[FILL:` survivors, both `VERIFY-02:` PASS verdicts (lines 178-179), issuer triples byte-identical, `email_verified` boolean true both providers, boot line `oidc: mode=secret idp=generic` both, Google JIT + Authentik link, redaction scan clean, no (c) product defect. See `## Live smoke (VERIFY-02)` below. Browser-only attestations routed to human verification. |

**Score:** 4/4 truths verified (0 present, behavior-unverified)

SC-1..3 are fully machine-verified (artifacts + wiring + green doc-contract + census gates). SC-4's machine-checkable evidence (fill markers, verdict lines, redaction, no `(c)` defect) is verified; the interactive sign-ins themselves are browser-only attestations that only the owner can re-witness — hence human_needed, not gaps.

### Deferred Items

None — no gap matched any later milestone phase (none exist; Phase 141 is the last of v3.18).

### Required Artifacts

| Artifact | Expected | Status | Details |
|----------|----------|--------|---------|
| `oidc.js` | `ensureDisco` builds metadata URL from `discoBase`, compares untouched | ✓ VERIFIED | `:561` `const discoBase = config.issuer.replace(/\/$/, '')` with RFC 8414 §3.1/§4.1 + D-141-14 comment; `doc.issuer !== config.issuer` and the `iss` compare untouched; wired in the discovery path exercised by the live smoke |
| `test/oidc-config.test.mjs` | T15 trailing-slash vector + negative sibling | ✓ VERIFIED | `:641` T15 passes; asserts exact fetched URL without `//` in pathname, raw-issuer mismatch still throws |
| `.env.example` | Dual-selector block + five examples + contiguous TRUST block | ✓ VERIFIED | `:160-189` as quoted below; `OIDC_TRUST_TENANT_EMAIL` comment adjacency intact (A2 pin green) |
| `test/oidc-docs.test.mjs` | A1/A2 rewritten + new pins | ✓ VERIFIED | fail 0; pre-existing `no-regex-spaces` moved to `:219/:225` (accepted, untouched) |
| `docs/DEPLOY.md` | Retitled §5, byte-preserved Entra subsection, generic subsection, recipes, Auth0 row | ✓ VERIFIED | heading tree confirmed by grep (`:341/:439/:611/:641/:662/:680/:698/:737`); Entra pins green |
| `docs/wiki/en|fr/deploy-sso-oidc.md` | Selector-aware rows + generic section at mirrored ordinal | ✓ VERIFIED | EN generic section `:128` before `## Why PKCE always` `:145`; FR `:136` before `## Pourquoi PKCE toujours` `:156`; FENCE pins green |
| `docs/wiki/{en,fr}/deploy-quickstart.md`, `README.md` | Provider-neutral one-liners (both README mentions) | ✓ VERIFIED | `README.md:28/:152` "Microsoft Entra or any standard OIDC provider"; grep for "Microsoft Entra SSO" = 0 across quickstarts + README |
| `141-SMOKE.md` | Complete evidence artifact, both providers, no fill markers | ✓ VERIFIED | 0 `[[FILL:`; both VERIFY-02 PASS; frontmatter `status: complete` |

### Key Link Verification

| From | To | Via | Status | Details |
|------|----|-----|--------|---------|
| `oidc.js` `ensureDisco` | discovery URL join | `discoBase` local const | ✓ WIRED | slash-stripped join; exact `doc.issuer === config.issuer` compare immediately after; exercised by T15 and by the live Authentik trailing-slash smoke |
| `.env.example` activation comment | `test/oidc-docs.test.mjs` A2 regex | wrap-mirrored pin | ✓ WIRED | both changed in commit `11529781`; suite green |
| `docs/DEPLOY.md` `OIDC_*` set | wiki census (`test/wiki-validation-134.test.mjs` WIKI-03) | derived `OIDC_VARS` | ✓ WIRED | census = 11, both languages name `OIDC_ISSUER_URL`; WIKI-03 green |
| DEPLOY §5 move | 12 wrap-sensitive Entra pins | byte-preserving reflow | ✓ WIRED | all Entra assertions pass unchanged |
| Wiki EN insert | FR insert | `##` ordinal parity | ✓ WIRED | generic section precedes PKCE section in both languages at matching ordinals |
| Authentik recipe order | property mapping before Run it | prose order | ✓ WIRED | `##### Authentik` mapping block precedes `**Run it.**`; doc-contract pin green |

### Data-Flow Trace (Level 4)

Docs phase — the only dynamic value is the smoke evidence, which flows from the owner's real observations (per-provider tables) into `141-SMOKE.md` and is referenced (not duplicated) here. No static/hollow data path found.

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
|----------|---------|--------|--------|
| Doc-contract suite green (re-verified) | `node --test test/oidc-docs.test.mjs` | tests 21 · pass 21 · fail 0 (post-142) | ✓ PASS |
| Wiki census/WIKI-01 (re-verified) | `node --test test/wiki-validation-134.test.mjs` | tests 14 · pass 14 · fail 0 — WIKI-01 green by absence after the draft moved to `.planning/research/` | ✓ PASS |
| Doc-contract suite green (original) | `node --test test/oidc-docs.test.mjs` | fail 0 | ✓ PASS |
| Discovery-fix vector | `node --test test/oidc-config.test.mjs` (T15 named) | ✔ T15 pass | ✓ PASS |
| Serial full suite at baseline | `flock /tmp/gr8r-test.lock -c 'node --test --test-concurrency=1 test/*.test.mjs'` | tests 3206 · pass 3173 · fail 1 · skipped 32 — the single fail is WIKI-01 (`draft-sso-generic-idp.md` untracked), the accepted red | ✓ PASS (baseline exact) |
| eslint accepted sites unchanged | `npx eslint oidc.js test/oidc-docs.test.mjs` | `preserve-caught-error` oidc.js:175/:177; `no-regex-spaces` test/oidc-docs.test.mjs:219/:225 — exactly the accepted set | ✓ PASS |

### Probe Execution

None declared — no `scripts/*/tests/probe-*.sh` for this phase; the live smoke itself is the owner-gated probe (VERIFY-02), recorded in `141-SMOKE.md`.

### Requirements Coverage

| Requirement | Source Plan | Description | Status | Evidence |
|-------------|------------|-------------|--------|----------|
| DOCS-01 | 141-01 | `.env.example` dual-selector SSO block | ✓ SATISFIED | Truth 1 |
| DOCS-02 | 141-01 | DEPLOY §5 restructure + generic rules | ✓ SATISFIED | Truth 2 |
| DOCS-03 | 141-01 | Four recipes + Auth0 row + wiki EN/FR + quickstart/README neutrality | ✓ SATISFIED | Truth 2 + key links |
| DOCS-04 | 141-01 | Doc-contract asserts new sections, Entra pins survive | ✓ SATISFIED | Truth 3 |
| COMPAT-04 | 141-01 | Generic cert-mode limits documented-only | ✓ SATISFIED | Limits table + quirk pinned |
| VERIFY-02 | 141-02 | Real-IdP live smoke, Authentik + Google | ✓ SATISFIED | Truth 4 + `## Live smoke (VERIFY-02)` below |

No orphaned requirements: all Phase-141 IDs in REQUIREMENTS.md appear in the plans.

### Anti-Patterns Found

| File | Line | Pattern | Severity | Impact |
|------|------|---------|----------|--------|
| `docs/draft-sso-generic-idp.md` (untracked) | — | untracked docs file tripping WIKI-01 | ℹ️ Info | Accepted red per plan + orchestrator; causes the suite's single baseline fail. Do not track or delete. **Resolved by Phase 142 W1:** the draft moved to `.planning/research/draft-sso-generic-idp.md`; WIKI-01 is now green by absence (wiki-validation suite 14/14 pass). |
| `oidc.js` | 175/:177 | pre-existing eslint `preserve-caught-error` | ℹ️ Info | Accepted, untouched per plan |
| `test/oidc-docs.test.mjs` | 219/:225 | pre-existing eslint `no-regex-spaces` (shifted from :203/:209 by the A1 rewrite) | ℹ️ Info | Accepted, untouched per plan |

No TBD/FIXME/XXX debt markers in any phase-modified file. No stubs: zero `[[FILL:` markers survive in `141-SMOKE.md`; every recipe carries all six leads.

## Live smoke (VERIFY-02)

Evidence artifact: **[141-SMOKE.md](./141-SMOKE.md)** (single source of truth — linked, not duplicated).

- **Run date:** 2026-12-03 · **Operator initials:** JM
- **Per-provider one-liners (verbatim from `141-SMOKE.md:178-179`):**
  - VERIFY-02: PASS — Google — live sign-in via https://accounts.google.com in `secret` mode; issuer triple byte-identical; `email_verified` JSON boolean `true`; JIT-provisioned bare account (no workspace gate error).
  - VERIFY-02: PASS — Authentik — live sign-in via http://127.0.0.1:9000/application/o/gr8r-smoke/ in `secret` mode; issuer triple byte-identical; `email_verified` JSON boolean `true` (custom mapping applied pre-run); existing account linked, no JIT duplicate.

No (c) product defect; both identity-resolution branches (JIT + link) exercised. Ship gate satisfied.

## Human Verification Required

### 1. Accept the recorded VERIFY-02 attestation (or re-witness)

**Test:** Review `141-SMOKE.md` per-provider blocks for internal consistency against the DEPLOY recipes; the owner confirms the two sign-ins happened as recorded. Optionally re-witness one live sign-in.
**Expected:** Tables complete and consistent; issuer triples byte-identical; `email_verified` boolean true; no secret leakage.
**Why human:** The interactive IdP sign-ins, session cookie, SSO-button visibility and `prompt=select_account` harmlessness are browser-only attestations the agent cannot re-derive.

### Re-Verification Notes (Phase 142 impact)

Phase 142's tech-debt cleanup moved `docs/draft-sso-generic-idp.md` to `.planning/research/draft-sso-generic-idp.md` and its WR-01/WR-02 gap-closure (`1eb995c7`) edited `docs/DEPLOY.md`, both `deploy-sso-oidc.md` mirrors and `test/oidc-docs.test.mjs`. All Phase-141 surface checks re-verified against the current tree:

- `.env.example` dual-selector block intact (`:160-168` rule, `:189` `OIDC_ISSUER_URL=`), doc-contract pin green.
- DEPLOY §5 heading tree intact (`:341` title, `:440` Entra, `:612` Generic, four `#####` recipes at `:645/:666/:684/:702`, Auth0 row at `:741`); COMPAT-04 limits table (kid/PS256/prompt=select_account) still present.
- Wiki EN/FR still name `OIDC_ISSUER_URL` with selector rows; wiki-validation suite 14/14 pass (WIKI-01 green by absence — the draft moved out of `docs/`).
- Doc-contract suite 21/21 pass — the Phase-142 edits (provider-aware SSO-button wording) keep every 141-04 pin green.
- `141-SMOKE.md` untouched: `status: complete`, both `VERIFY-02: PASS` verdicts at `:178-179`, zero `[[FILL:` survivors. Still linked (not duplicated) below.
- `oidc.js`, `test/oidc-config.test.mjs`, `README.md`, quickstarts: no regressions (wiring evidence below unchanged).

No gaps, no regressions. The owner attestation below remains ACCEPTED (2026-12-03).

## Gaps Summary

No gaps. All four success criteria are delivered in the codebase: the discovery-join fix is wired and regression-tested, the dual-selector operator surface exists across `.env.example`/DEPLOY/wiki/quickstart/README with mirrored EN/FR ordinals, the doc-contract suite is green with Entra pins intact, and the VERIFY-02 evidence artifact is complete with both providers PASS. The only human items are the browser-only attestations inherent to an owner-run live smoke; status is human_needed per the decision tree (human items present, zero gaps).

---

_Verified: 2026-12-03T14:40:00Z (re-verified after Phase 142)_
_Verifier: the agent (gsd-verifier)_
