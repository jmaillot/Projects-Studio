---
phase: 130-config-resolver-backward-compat-pin
plan: 02
subsystem: oidc-resolver
tags: [oidc, config-resolver, fail-closed, pkce, env-config, backward-compat]
requires: ["wire-captured golden token-POST body fixture (130-01)", "idp.tokenBodies raw-body accumulator (130-01)"]
provides: ["derived fail-closed auth-mode resolver (pkce|secret|cert)", "synchronous *_FILE credential loading", "createOidc(env, { log }) injected sink with oidc: mode= emission", "oidc-config resolver unit suite", "gating matrix pkce-mode default"]
affects: ["Phase 131 cert-mode crypto/assertion builder", "Phase 132 PKCE-always hardening", "Phase 133 docs (.env.example / DEPLOY.md var names frozen here)"]
key-files:
  created: [test/oidc-config.test.mjs]
  modified: [oidc.js, server.js, test/oidc-sso.test.mjs]
decisions:
  - "createOidc(env, { log }) optional second parameter carries the injected sink — server.js passes its existing logInfo (ONE sink, D-130-9); emission lives in oidc.js at resolver completion"
  - "Resolver evaluation order pinned in code: OIDC_ENABLED gate → null (missing tenant/clientId) BEFORE any credential judgment (OQ-3/D-130-2), then trim-then-judge → ambiguity throws → mode derivation"
  - "loadCredential(env, base) shared helper: one trim+empty-check path for inline and *_FILE (D-130-4/8), boot-refuses inline+_FILE conflict, unreadable path, empty content — always naming the vars"
  - "oidc.config exposure gains mode + clientSecret additively (server-side internal object; routes still serialize only oidcEnabled/oidcSsoOnly to clients)"
  - "Former GATING_ROWS row 723 removed from the disabled set and replaced by a dedicated pkce e2e test asserting the full SSO gate completes (302 → IdP with S256 challenge)"
metrics:
  duration: ~35 min (dominated by full npm test: 282 s)
  completed: 2026-11-30
status: complete
plan_head_before: d21e7158
plan_head_after: 3a7a64ec
actuals:
  tokens: 52000
  tasks: 3
  commits: 4
coverage:
  - deliverable: "Derived mode resolution — pkce default, secret, cert (inline + _FILE)"
    verification:
      - { kind: tests, ref: "tests/test/oidc-config.test.mjs#mode derivation rows", status: pass }
      - { kind: tests, ref: "tests/test/oidc-sso.test.mjs#gating pkce mode → SSO enabled, start redirects to the IdP", status: pass }
    human_judgment: false
  - deliverable: "Fail-closed ambiguity refusal with named reasons (secret+cert, cert-without-key, inline+_FILE)"
    verification:
      - { kind: tests, ref: "tests/test/oidc-config.test.mjs#ambiguity throws", status: pass }
      - { kind: command, ref: "node -e ambiguous env → throws 'oidc: ambiguous config — OIDC_CLIENT_SECRET and OIDC_CLIENT_CERT both set'", status: pass }
    human_judgment: false
  - deliverable: "*_FILE parity: identical values, Docker newline trim, empty/unreadable boot-refuse"
    verification:
      - { kind: tests, ref: "tests/test/oidc-config.test.mjs#*_FILE mechanics (real temp files)", status: pass }
    human_judgment: false
  - deliverable: "Boot log oidc: mode=pkce|secret|cert via injected sink, enabled only, no credential content"
    verification:
      - { kind: tests, ref: "tests/test/oidc-config.test.mjs#log-shape assertions", status: pass }
    human_judgment: false
  - deliverable: "Null-first ordering: disabled/incomplete configs return null before ambiguity checks, emit nothing"
    verification:
      - { kind: tests, ref: "tests/test/oidc-config.test.mjs#null-first ordering + nothing emitted", status: pass }
    human_judgment: false
  - deliverable: "Legacy secret-mode token POST byte-identical (byte-pin stays green)"
    verification:
      - { kind: tests, ref: "tests/test/oidc-byte-pin.test.mjs#golden body (3 tests, GOLDEN literal unmodified)", status: pass }
    human_judgment: false
  - deliverable: "Full-suite regression safety + zero-dep invariant"
    verification:
      - { kind: command, ref: "npm test → 2883 pass, 0 fail, 32 pre-existing skips (dependencies.test.mjs green)", status: pass }
    human_judgment: false
requirements: [OIDC-01, OIDC-04, OIDC-05, OIDC-06, OIDC-07]
---

# Phase 130 Plan 02: Config Resolver & Backward-Compat Pin Summary

**One-liner:** `readConfig` in oidc.js is now a derived, fully synchronous fail-closed resolver — pkce is the secret-less default, ambiguity boot-refuses with named env vars, `*_FILE` credentials resolve identically to inline (Docker newline trimmed), and `oidc: mode=pkce|secret|cert` is emitted at resolver completion through the logInfo sink server.js wires into `createOidc(env, { log })` — all with the byte-pin from 130-01 green on the unmodified GOLDEN literal.

## What Was Done

- **Task 1 (TDD RED, `3ecba8fb`):** Created `test/oidc-config.test.mjs` (26 tests) in the direct-call unit style — no spawned server anywhere. Confirmed RED against unmodified oidc.js: 19 fail / 6 pass (the 6 passing were the null-first ordering pins that hold trivially today).
- **Task 2 (TDD GREEN, `4182a8e7`):** Refactored `readConfig` + added `loadCredential` per D-130-1…8: enable gate → null before any credential judgment; trim-then-judge for inline and `*_FILE`; sync `fs.readFileSync` (UTF-8, trimmed, empty/unreadable boot-refuse); ambiguity throws naming the conflicting vars verbatim; `mode: 'pkce'|'secret'|'cert'` on the config with `clientSecret: null` outside secret mode; `createOidc(env, { log })` optional sink emitting exactly `oidc: mode=<mode>` at resolver completion — enabled configs only, mode enum only. Header contract comment rewritten for the D-02 rework and the six credential vars. `exchangeCode` untouched.
- **Task 3 (`3a7a64ec`):** server.js:378 → `createOidc(process.env, { log: logInfo })` (one existing sink; emission lives in oidc.js per D-130-9; the `sso:` line at :14686 byte-untouched). GATING_ROWS row 723 flipped out of the disabled set per D-130-1; new e2e test proves a pkce-mode config (zero credential vars) completes the SSO gate — 302 to `login.microsoftonline.com` with `code_challenge_method=S256`.

## Verification Results

- `node --test test/oidc-config.test.mjs` → 26 pass, 0 fail (RED first: 19 fail / 6 pass)
- `node --test test/oidc-byte-pin.test.mjs` → 3 pass, 0 fail, GOLDEN literal unmodified; `git diff` of the Task 2 commit shows zero change to the exchangeCode body assembly
- `node --test test/oidc-sso.test.mjs` → 47 pass, 0 fail (row 723 flip + new pkce e2e row)
- `npm test` full suite → 2883 pass, 0 fail, 32 skipped (pre-existing); `test/dependencies.test.mjs` green — zero-dep invariant intact
- Boot refusal spot-check: `node -e` with secret+cert env → throws `oidc: ambiguous config — OIDC_CLIENT_SECRET and OIDC_CLIENT_CERT both set; exactly one credential mode allowed` (module-scope throw = boot exit before listen, server.js:378)
- `grep -n readFileSync oidc.js` → sync file reads only; no `await` anywhere in readConfig/loadCredential; no credential var appears in the `oidc: mode=` emission code

## Deviations from Plan

None at the plan level. Two task-internal test corrections (Rule 1, bugs in my own RED assertions, fixed before GREEN):

1. **Credential-substring assertion:** the Pitfall-5 test checked `!line.includes('sec')` — `'sec'` is a substring of the mode value `'secret'`. Fixed to assert against a distinctive credential value (`s3cr3t-CREDENTIAL-value`). File: test/oidc-config.test.mjs. Commit: 4182a8e7.
2. **Legacy-parity deepEqual:** asserted `deepEqual` against `oidc.config`, which is the narrowed exposure (`tenantId, clientId, issuer, mode, clientSecret`) — not the full resolver config (no `scopes`/`ssoOnly` there). Fixed to field-by-field assertions + `oidc.ssoOnly`. File: test/oidc-config.test.mjs. Commit: 4182a8e7.

**Total deviations:** 2 auto-fixed (both Rule 1, test-assertion bugs — no production-behavior deviation). **Impact:** none; production semantics match the plan exactly.

## Known Stubs

None.

## Threat Notes

- T-130-03 mitigated: every ambiguity case boot-throws with named vars; unit suite pins each refusal.
- T-130-04 mitigated: the mode line is a template over the mode enum only (`oidc.js:219`); unit test asserts the exact fixed format and no credential substring.
- T-130-05 mitigated: unreadable/empty `*_FILE` boot-refuses naming the `*_FILE` var (no lazy failure at first exchange).
- T-130-06 mitigated: byte-pin green through every change; GOLDEN untouched.
- T-130-SC mitigated: `node:fs` built-in only; dependencies test green.

## Self-Check: PASSED

- Files exist: `oidc.js`, `server.js`, `test/oidc-config.test.mjs`, `test/oidc-sso.test.mjs` (modified/created, committed)
- Commits found: `3ecba8fb`, `4182a8e7`, `3a7a64ec` (plan commits after `d21e7158`)
- All plan `<verification>` commands re-run and green (results above)
