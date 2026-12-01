---
phase: 130-config-resolver-backward-compat-pin
verified: 2026-11-30T12:00:00Z
status: passed
score: 5/5 success criteria verified
covered_files:
  - .planning/phases/130-config-resolver-backward-compat-pin/130-01-PLAN.md
  - .planning/phases/130-config-resolver-backward-compat-pin/130-02-PLAN.md
  - .planning/phases/130-config-resolver-backward-compat-pin/130-01-SUMMARY.md
  - .planning/phases/130-config-resolver-backward-compat-pin/130-02-SUMMARY.md
  - oidc.js
  - server.js
  - test/oidc-byte-pin.test.mjs
  - test/oidc-config.test.mjs
  - test/oidc-sso.test.mjs
  - test/helpers/oidc-idp.mjs
behavior_unverified: 0
overrides_applied: 0
---

# Phase 130: Config Resolver & Backward-Compat Pin — Verification Report

**Phase Goal:** Self-hosters get a derived, fail-closed auth mode at boot — secret-less PKCE by default, secret mode preserved byte-identically, certificate material validated before first use.
**Verified:** 2026-11-30 (goal-backward, evidence from HEAD `83a17740`, fixes commit `52d70806`)
**Status:** **passed**
**Re-verification:** No — initial verification after review-fix pass (CR-01/WR-01/WR-02 verified as fixed, per disposition; not re-raised).

## Goal Achievement

### Success Criterion Analysis (ROADMAP contract)

| # | Success Criterion | Status | Evidence |
|---|-------------------|--------|----------|
| 1 | Secret-less config boots, SSO redirect, PKCE login succeeds | ✓ VERIFIED | Server-level: `test/oidc-sso.test.mjs` gating test "pkce mode (tenant + client id, NO credential vars)" → 302 to tenant IdP with `code_challenge_method=S256`, `oidcEnabled:true`. Exchange-level: `test/oidc-byte-pin.test.mjs` pkce golden — `exchangeCode` POST to mock IdP **without `client_secret`** is accepted (`idp.tokenConfig.secret: null` accepts an absent secret, oidc-idp.mjs:99-106) and a token is minted (non-ok would throw in `fetchJson`). Full session-level authorize→callback e2e per mode is Phase 132's mode matrix (deferred by design, not a gap). |
| 2 | Legacy secret config byte-identical; byte-pin written before dispatch changes | ✓ VERIFIED | `GOLDEN` literal (oidc-byte-pin.test.mjs:17-18) is wire-captured, raw-string asserted (no parsed-map equality). Commit order per D-130-11: byte-pin landed in plan 130-01 (commit history) against unchanged `exchangeCode`; resolver landed in 130-02; pin still green. Secret-mode param order preserved by the CR-01 conditional (`oidc.js:317-323` — `client_secret` set only when `config.clientSecret != null`). |
| 3 | `*_FILE` variants resolve same as inline | ✓ VERIFIED | `oidc.js:89-106` `loadCredential` (sync read, UTF-8, trim, empty→throw). Pins: `oidc-config.test.mjs:166` (parity), `:175` (Docker trailing-newline trim), `:182` (empty content throws), `:190` (unreadable throws naming var). |
| 4 | Ambiguous configs refused at boot with named reason; legacy config boots identically | ✓ VERIFIED | Throws at `oidc.js:128` (inline+_FILE, per-credential), `:135` (secret+cert), `:138` (cert-without-key) — each message names the conflicting vars. `createOidc` runs at server.js:382 module scope → throw = boot exit before listen(). Named-throw pins at oidc-config.test.mjs:126-163. Legacy: gating rows 721/722/724/725 unchanged outcomes; legacy field shape pinned at `:236` (OIDC-06). |
| 5 | Boot log names resolved mode, never credential content | ✓ VERIFIED | `oidc.js:250` emits exactly `oidc: mode=${config.mode}` — template over the enum only, via the sink server.js injects (`server.js:382 createOidc(process.env, { log: logInfo })` — sink-wiring only, one sink). Emission only for non-null config (`:228` early return before the log). Pins: single-line emission (`:87`), disabled/incomplete emit nothing (`:97,:104`), no-credential-content (`:116`), sink-absent no-crash (`:111`). The existing `sso:` line (server.js ~14686) is untouched. |

**Score:** 5/5 success criteria verified.

### Review Fixes Verified (CR-01 / WR-01 / WR-02 — commit `52d70806`)

| Finding | Fix evidence | Pin evidence | Status |
|---------|-------------|--------------|--------|
| CR-01 (pkce sends `client_secret=null`) | `oidc.js:319` conditional param build — omitted entirely in pkce mode | `PKCE_GOLDEN` raw-string equality + `!body.includes('client_secret')` (oidc-byte-pin.test.mjs:89-101) — green | FIXED ✓ |
| WR-01 (cert material loaded before mode selection) | `readConfig` judges **presence** first (`oidc.js:119-140`), `loadCredential` only for the consumed credential (`:141-143`) | oidc-config.test.mjs:269-315 (stale KEY_FILE fine in secret/pkce; CERT_FILE throws only in cert-selected; inline+FILE ambiguity throws regardless) | FIXED ✓ |
| WR-02 (per-request `process.env.OIDC_TRUST_TENANT_EMAIL`) | Boot-frozen at `oidc.js:155`; callback consumes `OIDC.config.trustTenantEmail` (server.js:6955-6959). No `process.env` read of the var anywhere in server.js | oidc-config.test.mjs:318-328 (default false, truthy matrix) | FIXED ✓ |

Info findings IN-01..03 remain open as declared hygiene backlog (disposition ledger) — not phase-goal blockers.

### Requirements Coverage

| Requirement | Status | Evidence |
|-------------|--------|----------|
| OIDC-01 | ✓ SATISFIED | Derived pkce default (D-130-1/2): SC1 evidence |
| OIDC-02 | ✓ SATISFIED | Byte-pin golden, green pre- and post-refactor: SC2 evidence |
| OIDC-04 | ✓ SATISFIED | `loadCredential` + parity/newline/empty/unreadable pins: SC3 evidence |
| OIDC-05 | ✓ SATISFIED | Named-reason boot throws: SC4 evidence |
| OIDC-06 | ✓ SATISFIED | Null-first ordering (`:109-112`), legacy-shape pin, untouched gating rows: SC4 evidence |
| OIDC-07 | ✓ SATISFIED | Mode log via injected sink, enum-only content: SC5 evidence |

(OIDC-03/08/09 correctly deferred to phases 131/132 — not implemented here, as required.)

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
|----------|---------|--------|--------|
| Byte-pin suite | `node --test test/oidc-byte-pin.test.mjs` | 4 pass / 0 fail | ✓ PASS |
| Resolver unit suite (32 tests incl. WR-01/WR-02 pins) | `node --test test/oidc-config.test.mjs` | 32 pass / 0 fail | ✓ PASS |
| Full suite | `npm test` | **2891 pass / 0 fail / 32 pre-existing skips** — matches disposition claim exactly | ✓ PASS |

### Anti-Patterns

None found in phase-touched files: no TBD/FIXME/XXX markers, no placeholder returns, no new dependencies (zero-dep invariant intact — dependencies.test.mjs green in full run; oidc.js imports only `node:crypto` + `node:fs`).

### Human Verification Required

None. All success criteria are exercisable by automated tests and were exercised.

### Gaps Summary

No gaps. The resolver implements D-130-1…11 faithfully: null-first ordering (OIDC_ENABLED gate → tenant/clientId gate before any credential judgment), trim-then-judge (`text()`/inline trim), presence-first mode selection (WR-01 fix), named-reason fail-closed throws, sync `*_FILE` reads with Docker-newline trim, sink-injected fixed-format mode log, and the CR-01 pkce wire-body fix pinned by a wire-captured golden. The full suite is green at 2891/0/32.

---

_Verified: 2026-11-30_
_Verifier: the agent (gsd-verifier)_
