---
phase: 192-proxy-client-identity
fixed_at: 2026-12-18T11:13:50Z
review_path: .planning/phases/192-proxy-client-identity/192-REVIEW.md
iteration: 1
findings_in_scope: 8
fixed: 5
deferred: 3
status: partial
---

# Phase 192: Code Review Fix Report

**Fixed at:** 2026-12-18T11:13:50Z
**Source review:** `.planning/phases/192-proxy-client-identity/192-REVIEW.md`
**Iteration:** 1
**Scope:** 0 Critical, 4 Warning, 4 Info — 5 fixed, 3 deferred with reasons

**Summary:**
- Findings in scope: 8
- Fixed: 5 (WR-01, WR-04, IN-01, IN-02, IN-04)
- Deferred: 3 (WR-02, WR-03, IN-03)

**Environment:** `workflow.use_worktrees=false` — all edits and commits ran directly in the main checkout (`/home/jmaillot/Projects/Projects-Studio`, branch `main`).

## Fixed Issues

### WR-01: Docs overclaim that left-most XFF entries are "never used" — over-counting `TRUST_PROXY_HOPS` selects a client-supplied entry

**Status:** fixed
**Files modified:** `.env.example`, `docs/DEPLOY.md`, `docs/wiki/en/deploy-proxy-dns.md`, `docs/wiki/fr/deploy-proxy-dns.md`, `test/proxy-docs-pin.test.mjs`
**Commit:** `cc858a87`
**Applied fix:** every "never used" claim is qualified with the safe direction (`TRUST_PROXY_HOPS` must not exceed the number of proxies that actually append); added an explicit over-count warning (client can pad `X-Forwarded-For` to land the selector on a client-supplied entry and evade per-IP throttles; under-counting is safe because it resolves to the nearer proxy's address, a shared budget) in `.env.example`, `docs/DEPLOY.md`, and both EN/FR wiki proxy pages. Pinned the warning and replaced the loose `/1.[-–to ]+10/` range regex with an exact `integer from 1 to 10` assertion (see WR-04).

### WR-04: Source-text pin tests are brittle — a comment or reformat can make them pass without the behaviour, and the range regex is overly loose

**Status:** fixed
**Files modified:** `test/proxy-client-identity.test.mjs`, `test/proxy-docs-pin.test.mjs`
**Commits:** `37b65a69`, `cc858a87`
**Applied fix:** source pins strip block/line comments before asserting so a commented-out call cannot satisfy them; `bodyOf()` now skips quoted strings and template literals when balancing braces so a brace inside a literal cannot truncate the slice and let a negative assertion pass vacuously; the login companion pin now asserts the full `tooMany(\`2fa-login-acct|\${challenge.user_id}\`, 5, 15 * 60 * 1000)` call shape; the docs range pin asserts the normalized phrase `integer from 1 to 10` instead of the permissive character-class regex, and pins the new over-count warnings in EN and FR.

### IN-01: Duplicated paragraph in `docs/DEPLOY.md` (newly introduced)

**Status:** fixed
**Files modified:** `docs/DEPLOY.md`
**Commit:** `cc858a87`
**Applied fix:** removed the second copy of the "Behind a proxy without the opt-in…" sentences; the paragraph now ends at "no proxy."

### IN-02: `sameOrigin` / `proto` still read the left-most `X-Forwarded-Host` / `-Proto` under `TRUST_PROXY`

**Status:** fixed (documentation)
**Files modified:** `docs/DEPLOY.md`, `docs/wiki/en/deploy-proxy-dns.md`, `docs/wiki/fr/deploy-proxy-dns.md`
**Commit:** `cc858a87`
**Applied fix:** documented that the proxy must overwrite `X-Forwarded-Host` and `X-Forwarded-Proto` (not append them) because the app reads their first value, alongside the append requirement for `X-Forwarded-For`. No code change (out of phase scope; `firstForwardedValue` kept byte-for-byte).

### IN-04: Stale comment above the legacy enable route throttle

**Status:** fixed
**Files modified:** `server.js`
**Commit:** `3b2626cb`
**Applied fix:** the D-11 comment now states the login second step uses its own `2fa-login|ip|email` key shape with the same 5/15-minute budget.

## Deferred Issues

### WR-02: `/api/auth/tfa/login` burns both throttle budgets on an empty code or an expired challenge, contradicting its own comment

**Status:** deferred (comment corrected in `3b2626cb`; ordering intentionally unchanged)
**Files modified:** `server.js` (comment only)
**Reason:** plan 192-02 prohibits changing the existing `2fa-login` budget order relative to the body read / `sameOrigin` check, and the plan explicitly adds the new `2fa-login-acct` check immediately after the existing `2fa-login` check (before the body read). The misleading comment was corrected to say the request budgets are charged before the body by design; moving the account budget after the shape/expiry checks is a throttle-design change for a future phase.

### WR-03: The shared `2fa-verify-acct` budget is charged before validation and never cleared on a successful enable

**Status:** deferred
**Reason:** plan 192-02's prohibitions explicitly require `2fa-verify-acct` to stay failure-consumed (MUST NOT clear on enable success, no `attempts.delete` on either enable route) and require leaving the existing budget ordering relative to the body read unchanged. Both reviewer suggestions contradict those plan-level decisions; revisit only with an explicit plan amendment.

### IN-03: `tooMany` map has no cap-removal beyond expired-key sweep

**Status:** deferred
**Reason:** out of v1 scope (memory/performance observation on pre-existing code, not a correctness defect); recorded for a future hardening pass.

## Verification Results (final runs)

| Command | Result |
|---|---|
| `node --test --test-concurrency=2 --test-timeout=120000 test/proxy-client-identity.test.mjs test/proxy-docs-pin.test.mjs test/wiki-structure.test.mjs test/wiki-i18n.test.mjs test/wiki-validation-134.test.mjs test/oidc-docs.test.mjs test/tfa-login.test.mjs test/tfa-enrollment.test.mjs test/tfa-multi-factor.test.mjs test/tfa-state-fix.test.mjs test/login-throttle.test.mjs test/compose-config.test.mjs test/error-codes.test.mjs` | 158/158 pass, exit 0 |
| `npm run lint` | exit 0 |
| `npm run format:check` | exit 0 |
