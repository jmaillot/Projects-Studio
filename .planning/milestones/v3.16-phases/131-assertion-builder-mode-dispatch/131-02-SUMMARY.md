---
phase: "131"
plan: "02"
subsystem: oidc
tags: [oidc, boot-validation, cert-pair, x5t-s256, pem-escape, fail-closed]
requires:
  - oidc.js (readConfig/loadCredential; exchangeCode frozen until 131-03)
  - test/fixtures/oidc-client-* (131-01 committed fixtures)
provides:
  - validateCertPair boot pipeline inside readConfig (parse → validity → key parse → RSA gate → size gate → SPKI pairing → x5tS256)
  - config exposes clientCert/clientKey/x5tS256 (D-131-19)
  - loadCredential \n-escape for CERT/KEY only (D-131-20/21/22)
  - refusal matrix in test/oidc-config.test.mjs with pinned `oidc: cert config — ` prefix
affects:
  - 131-03 (cert-mode dispatch consumes config.x5tS256/clientCert/clientKey; exchangeCode wiring)
tech-stack:
  added: []          # zero-dep invariant held — node:crypto / node:test / node:fs only
  patterns:
    - boot-time fail-closed validation (throw before listen(), 130 ambiguity-throw precedent)
    - crypto.timingSafeEqual on fixed-length DER with length pre-check (T-131-06)
    - PEM literal fixtures generated once at dev time with openssl (D-131-27)
key-files:
  created: []
  modified:
    - oidc.js
    - test/oidc-config.test.mjs
decisions:
  - Size gate uses asymmetricKeyDetails.modulusLength (asymmetricKeySize is undefined on Node 24) — Rule 3 deviation
  - Encrypted-PEM detection = ERR_MISSING_PASSPHRASE code OR PEM-body scan fallback (Pitfall 4)
  - World-readable check stats the resolved key _FILE path, inline env exempt (D-131-6); errors name the fix (0600)
  - loadCredential un-escape keys on trimmed interior lacking real newlines (Docker trailing-newline tolerated); SECRET untouched
metrics:
  duration: ~25 min
  completed: 2026-11-30
status: complete
actuals:
  tokens: 20000      # chars/4 over the ~330-line realized diff (estimate: 78000)
  tasks: 3
  commits: 3
plan_head_before: e5c66c7b
plan_head_after: 6d6fb6ac
commits: 3
---

# Phase 131 Plan 02: Boot Cert Validation & \n-Escape Parity Summary

**Cert pairs validated fail-closed at boot inside readConfig with x5t#S256 cached on config; inline CERT/KEY PEMs tolerate `\n`-escaped form with parity proven — no lazy failure at first token exchange (OIDC-10).**

## What Was Built

1. **`validateCertPair(certPem, keyPem, { keyFilePath })`** (oid.js → `validateCertPair` in oidc.js) — X509Certificate parse → validity-window check vs now → createPrivateKey (encrypted PEMs refused with their OWN named reason — ERR_MISSING_PASSPHRASE code or PEM-body scan, no raw error leak) → `asymmetricKeyType === 'rsa'` gate → `asymmetricKeyDetails.modulusLength ≥ 2048` gate → SPKI DER digest pairing via `crypto.timingSafeEqual` with length pre-check → returns `x5tS256 = base64url(SHA-256(cert.raw))`. Wired into readConfig's cert branch; all refusals carry the fixed `oidc: cert config — ` prefix (D-131-31); boot log stays `oidc: mode=cert` only (D-130-9/D-131-30).

2. **Config surface (D-131-19)** — `clientCert`, `clientKey`, `x5tS256` ride the resolved config (and the createOidc `config` object); disabled/inert configs keep nulls.

3. **World-readable key `_FILE` refusal (D-131-6, T-131-04)** — `statSync` mode check `(mode & 0o077) !== 0` on the resolved key file path only; inline `OIDC_CLIENT_KEY` env is exempt; message names the fix (0600).

4. **`\n`-escape tolerance (D-131-20/21/22)** — `loadCredential(env, base, { unescapeNewlines })`: CERT/KEY opt-in only, SECRET byte-path frozen. Decision keys on the trimmed interior: un-escape `\\n` → newline ONLY when no real newline exists (mixed content stays raw, D-131-21); the trailing-newline Docker mount form still parses because the trimmed interior drives the decision.

5. **Tests** — tracer row (fixtures boot to mode=cert, x5tS256 equals an independent recomputation), 7-row refusal matrix + docs-style prefix pin over every shape, `_FILE`-vs-inline parity for the escaped form, mixed-rule row, SECRET-untouched row. Test-only PEM literals (expired cert, encrypted PKCS#8, EC, RSA-1024) generated once at dev time with openssl (D-131-27 precedent); refusals live in the unit suite only (D-131-18).

## Verification

- `node --test test/oidc-config.test.mjs test/oidc-byte-pin.test.mjs test/oidc-assertion.test.mjs` → 60 pass / 0 fail (Task 3)
- `npm test` (full suite) → 2947 tests, 0 fail, 32 pre-existing skips
- GOLDEN and PKCE_GOLDEN byte-pin suites untouched and green (exchangeCode frozen until 131-03)

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] `asymmetricKeySize` is undefined on Node 24**
- **Found during:** Task 2 (TDD GREEN)
- **Issue:** `key.asymmetricKeySize` is undefined on Node 24 (size lives in `asymmetricKeyDetails.modulusLength`), so the plan's stated size gate could never fire.
- **Fix:** Gate on `asymmetricKeyDetails?.modulusLength` (BigInt compare ≥ 2048n); missing details → refusal, not a silent pass.
- **Files modified:** oidc.js
- **Commit:** 0c5db67e

**2. [Rule 1 - Bug] `crypto.createPublicKey(cert.publicKey)` rejects a KeyObject**
- **Found during:** Task 1 (tracer)
- **Issue:** Node's `createPublicKey` does not accept a KeyObject — threw ERR_CRYPTO_INVALID_KEY_OBJECT_TYPE on the happy path.
- **Fix:** Export SPKI DER directly from `cert.publicKey.export(...)`.
- **Files modified:** oidc.js
- **Commit:** 84419a7a

## Known Stubs

None — no stubs, TODOs, or placeholder values introduced.

## Threat Flags

None — the mitigations land exactly where the plan's threat register placed them (T-131-04 world-readable _FILE stat refusal; T-131-05 expiry/mismatch/weak-type boot refusals before listen(); T-131-06 timingSafeEqual DER pairing; T-131-07 named encrypted-PEM refusal). T-131-SC held: zero packages installed, stdlib only.
