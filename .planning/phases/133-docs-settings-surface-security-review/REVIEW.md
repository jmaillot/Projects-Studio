---
phase: 133-docs-settings-surface-security-review
reviewed: 2026-11-30T23:59:00Z
depth: deep
files_reviewed: 12
files_reviewed_list:
  - server.js
  - oidc.js
  - src/core/api.js
  - src/pages/auth.js
  - src/locales/de.json
  - src/locales/en.json
  - src/locales/es.json
  - src/locales/fr.json
  - src/locales/nl.json
  - test/oidc-gates.test.mjs
  - test/oidc-sso.test.mjs
  - test/oidc-docs.test.mjs
findings:
  critical: 0
  warning: 5
  info: 2
  total: 7
status: issues_found
---

# Phase 133: Code Review Report

**Reviewed:** 2026-11-30T23:59:00Z
**Depth:** deep
**Files Reviewed:** 12
**Status:** issues_found

## Summary

The production changes (server.js `/api/config` oidcMode, api.js state/getter/ingest, auth.js render hooks, 5 locales) are sound: I verified boot-freeze (OIDC is created once at server.js:388; the handler reads `OIDC.config.mode`, never a per-request env read), enum-only exposure with explicit null when disabled, fail-closed client handling (any non-enum or missing value degrades to `''` output), locale parity (3 new keys present in all 5 catalogues), and no credential material anywhere in the public payload. No admin config-editing UI was added (D-133-3 boundary respected). Gate (c) was verified effective by simulating a rogue open-redirect injection into the callback region — it trips.

The findings concentrate on **gate effectiveness**: the static fs-scan gates (a) and (b) can fail to detect real violations via four concrete bypass paths I verified against the gate's own logic, plus one comment/code mismatch in api.js. Gates (a)/(b) still pass today against the real sources (verified: `node --test test/oidc-gates.test.mjs` → 3/3 pass), so nothing ships broken — but the gates' stated purpose ("stop depending on human review") is partially undermined.

Severity scale used: critical / warning / info (canonical tiers; equivalent to blocker/high/medium/low where blocker=critical, high/medium=warning, low=info).

## Warnings

### WR-01: Gate (b) NULLCHK whitelist is a "contains" match — a direct content compare on the same line as any null check is whitelisted wholesale

**File:** `test/oidc-gates.test.mjs:96-104`
**Issue:** `NULLCHK = /[!=]==?\s*null|null\s*[!=]==?/` whitelists a line if ANY null comparison appears on it. A line like `if (config.clientSecret === null || config.clientSecret === userInput) bad()` — a genuine direct timing-unsafe content compare against user input — passes the gate because the first clause matches NULLCHK. Verified by replicating the gate logic: such a line produces zero hits. The same "contains" weakness applies to the ALLOW mode-enum whitelist.
**Fix:** Restrict the whitelists to the exact legitimate shapes, e.g. `/(clientSecret|clientCert|clientKey|x5tS256|client_assertion|keyPem|certPem)\s*[!=]==?\s*null/` and `/\.mode\s*===\s*'(pkce|secret|cert)'/`, and require that the ONLY comparison operator on the line is the whitelisted one (strip whitelisted matches first, then re-test for a residual `[!=]==?` on the CRED line).

### WR-02: Gate (b) per-line scan bypassed by multi-line and alias compares

**File:** `test/oidc-gates.test.mjs:93-104`
**Issue:** The scan is strictly per-line. Both bypasses verified:
1. Multi-line: `if (\n  config.clientSecret\n  === userInput)` — the CRED line has no comparison operator, the compare line has no CRED identifier → zero hits.
2. Alias: `const s = config.clientSecret; if (s === userInput) leak()` — the compare line's variable is not a CRED identifier → zero hits.
Bypass 2 is inherent to identifier-based static scanning, but the gate's header comment claims the invariant "stop[s] depending on human review" without documenting these limits.
**Fix:** Scan whole statement/call bodies rather than lines (reuse the `sinkBodies` paren-depth walker for `if (` blocks), and at minimum document the alias limitation in the header comment so reviewers know what the gate does NOT catch.

### WR-03: Gate (a) paren-depth sink extraction ignores string literals — an unbalanced `)` inside a string argument truncates the scanned body

**File:** `test/oidc-gates.test.mjs:56-67`
**Issue:** `sinkBodies` counts raw `(`/`)` characters without string/comment awareness. A sink call like ``logInfo('oops ) early', OIDC.config.clientSecret)`` closes the "body" at the `)` inside the string literal — verified: extracted body is `logInfo('oops )` and the leak in the remainder is NOT detected. Conversely a `(` inside a string over-extends the body (false positives that could tempt a future "fix" to loosen the scan).
**Fix:** Skip over string/template-literal regions while counting (a small state machine for `'`, `"`, `` ` ``, and line comments), or, more simply, scan from the sink call start to the statement's terminating `;` instead of paren-matching, and assert the body does not contain an unbalanced-paren string edge case.

### WR-04: Gate (a) sink set is narrow — `console.*` and response-emitting sinks are unscanned

**File:** `test/oidc-gates.test.mjs:70-71`
**Issue:** Only `logInfo/logWarn/logError` (server.js) and the injected `log(` (oidc.js) are scanned. Today that is safe (verified: zero `console.*` calls in server.js/oidc.js, and credentials exist only in oidc.js), but a future `console.error('...', config.clientSecret)` debug line would sail through. The file-scope is also unpinned — if credential handling ever migrates to another module, the gate silently stops covering it.
**Fix:** Add `console` to the sink regex family (or assert its absence in the two files), and add a pin asserting the CRED identifiers only appear in server.js and oidc.js (a whole-repo grep already confirms this today — make it a gate so it stays true).

### WR-05: api.js "strict-gate" ingest is weaker than documented — any string passes, not only enum values

**File:** `src/core/api.js:238-241`
**Issue:** The comment claims "only the enum strings pass" and that a "tampered/mis-typed value degrades to null", but the code accepts ANY non-empty string: `typeof r.data?.oidcMode === 'string' ? r.data.oidcMode : null`. Currently harmless (ssoModeHint maps only the 3 known values and renders `''` otherwise), but the comment overstates the guarantee and a future consumer reading the comment could rely on enum-only invariant that does not exist.
**Fix:**
```js
const KNOWN_MODES = ['pkce', 'secret', 'cert'];
state.oidcMode = KNOWN_MODES.includes(r.data?.oidcMode) ? r.data.oidcMode : null;
```
(or fix the comment to match the code).

## Info

### IN-01: Gate (a)/(b) scope excludes runtime token material

**File:** `test/oidc-gates.test.mjs:18-27`
**Issue:** The CRED list covers config credential values only. Token-exchange results (access_token, id_token, refresh_token) held in OIDC_FLOWS / token responses are not covered by the leak gate. This appears to be the phase's intended scope ("credential-material" = config credentials), but worth recording so nobody mistakes gate (a) for a full no-token-leak invariant.
**Fix:** If runtime token no-logging is desired, extend CRED and add a behavioral row; otherwise add a scope note in the header comment.

### IN-02: oidc-sso credential-substring needles are extremely broad

**File:** `test/oidc-sso.test.mjs:952-956`
**Issue:** The no-credential-field payload assertion scans `JSON.stringify(body)` for substrings including `'sec'` and `'t-1'`. `'sec'` will false-positive trip on any future legitimate field containing "sec" (e.g. `securityContact`), making the test fragile in the false-alarm direction (not a safety hole — the failure mode is a broken build, not a leak).
**Fix:** Prefer key-name assertions (`Object.keys(body)` must not include credential-shaped keys) plus value needles anchored to realistic secret shapes (length/hex/base64 heuristics) instead of the 3-char needle.

## Verified-clean (no findings)

- **server.js:6858-6861** — `oidcMode: OIDC.enabled ? OIDC.config.mode : null`: boot-frozen (single `createOidc` at :388, no per-request env read), enum string or explicit null, no credential content.
- **Gate (c)** — verified effective: region extraction anchored correctly (36,982-byte callback region, 3 Location targets, all whitelisted); simulated rogue injection `Location: 'https://evil.example/' + req.url` trips the gate. The `ssoRedirect` assignment allowlist correctly constrains the success variable.
- **Gate (a)/(b) current state** — `node --test test/oidc-gates.test.mjs` passes 3/3 against real sources; the non-vacuous guards (`sinks.length > 0`, canonical whitelisted shapes pinned) do guard against silent vacuity.
- **auth.js ssoModeHint** — fail-closed (renders `''` on any unknown/missing mode), trusted static locale strings, no inline credentials, applied at all three OIDC surfaces (login/join/signup) per 82c172fd.
- **Locale parity** — all 3 new keys (`ssoModeHintPkce/Secret/Cert`) present in all 5 catalogues (verified programmatically).
- **No config-editing UI** added (D-133-3 boundary respected).
- **server.js:14483 `Location: next`** (outside phase scope) — inspected: server-computed, guarded against `//`, `\`, `://` — not an open redirect.

---

_Reviewed: 2026-11-30T23:59:00Z_
_Reviewer: the agent (gsd-code-reviewer)_
_Depth: deep_
