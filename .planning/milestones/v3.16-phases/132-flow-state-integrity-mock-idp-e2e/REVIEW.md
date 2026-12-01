---
phase: 132-flow-state-integrity-mock-idp-e2e
reviewed: 2026-11-30T21:30:00Z
depth: standard
files_reviewed: 10
files_reviewed_list:
  - server.js
  - test/helpers/oidc-idp.mjs
  - test/oidc-sso.test.mjs
  - docs/DEPLOY.md
  - src/locales/en.json
  - src/locales/fr.json
  - src/locales/de.json
  - src/locales/es.json
  - src/locales/nl.json
  - test/oidc-config.test.mjs (read for cross-check of boot-line pin)
findings:
  critical: 0
  high: 0
  medium: 2
  low: 3
  total: 5
status: issues_found
---

# Phase 132: Code Review Report

**Reviewed:** 2026-11-30T21:30:00Z
**Depth:** standard
**Files Reviewed:** 10
**Status:** issues_found

## Summary

Reviewed the 7 phase commits: the `oidcNow()` clock seam, the token-gated `/api/internal/oidc-clock` route, the boot log line, DEPLOY.md note, mock-IdP authorize capture + `rejectCodeReuse` knob, the `err.badRequest` locale catalogue additions, and the five new e2e rows (TTL expiry, pkce/cert/secret fresh-verifier, replay, IdP code-reuse 400, true process-restart).

The core security invariants hold on inspection: the `oidcNow()` seam appears at exactly the 3 flow-TTL sites (entry `createdAt` server.js:6881, prune loop server.js:6882, callback TTL arm server.js:6907) and nowhere else — id_token verification still uses the real clock (`now()/1000`, server.js:6923), deliberately unskewed. The clock route 404s when `OIDC_TEST_CLOCK_TOKEN` is unset and 404s (not 403) on a wrong token — no oracle distinguishing "route exists" from "token wrong". `Number.isFinite` rejects `Infinity`/`NaN` skew. `err.badRequest` is a generic client-facing message in all 5 locales with no internals leaked. The replay/expiry/restart rows assert the no-oracle surface, no session minting, no token-POST growth, and flow-cookie clearing correctly.

Two medium findings and three low ones below; no blockers.

## Medium Issues

### CR-01-equivalent / M-01: Clock-route token comparison is not timing-safe (violates stated T-132 requirement)

**File:** `server.js:7523`
**Issue:** The route guard uses plain string inequality: `req.headers['x-oidc-clock-token'] !== process.env.OIDC_TEST_CLOCK_TOKEN`. The phase security context explicitly requires "header comparison must be timing-safe" (ASVS L1 / T-132 threat register). A byte-by-byte short-circuit comparison leaks token prefix information via response-time deltas. The codebase already has the house pattern (`timingSafeHex`, server.js:373-379, and the sha256-then-`timingSafeEqual` pattern at server.js:1268).
**Mitigating context:** in production the env is unset → unconditional 404, so exposure is limited to environments where `OIDC_TEST_CLOCK_TOKEN` is set; the route can only shift the flow-TTL clock (no map access, no secrets). Also note the five pre-existing internal test-token routes (server.js:6732, 6745, 6777, 6810, 6828) share the same non-timing-safe pattern — this finding is per the phase's explicit requirement, but the fix is worth applying house-wide.
**Fix:**
```js
function tokenMatches(headerValue, envValue) {
  if (!envValue) return false;
  const a = crypto.createHash('sha256').update(String(headerValue ?? '')).digest();
  const b = crypto.createHash('sha256').update(String(envValue)).digest();
  return crypto.timingSafeEqual(a, b);
}
if (!tokenMatches(req.headers['x-oidc-clock-token'], process.env.OIDC_TEST_CLOCK_TOKEN)) {
  return fail(res, 404, 'notFound', 'Not found');
}
```

### M-02: Restart row leaks server #1 (and deletes its dataDir live) when an assertion fails mid-row

**File:** `test/oidc-sso.test.mjs:1379-1412` (commit d7959d4d)
**Issue:** `srv1` is booted inside the `try` but the `finally` only stops `srv2` (`await srv2?.stop()`). If any assertion between `const srv1 = await boot()` and `srv2 = await boot()` throws (e.g. `start.status !== 302`), `srv1` is never stopped: its listening socket and SQLite handle stay open in the test process, and `fs.rmSync(dir, ...)` in the same `finally` then deletes the dataDir out from under the live process — an unlink-while-open that can produce flaky failures that mask the real assertion error.
**Fix:** track both servers and stop both unconditionally:
```js
const servers = [];
try {
  const srv1 = await boot(); servers.push(srv1);
  ...
  srv2 = await boot(); servers.push(srv2);
  ...
} finally {
  for (const s of servers) await s.stop?.();
  fs.rmSync(dir, { recursive: true, force: true });
  ...
}
```

## Low Issues

### L-01: Clock skew accepts unbounded values

**File:** `server.js:7536-7538`
**Issue:** `Number.isFinite(skewMs)` admits any finite number, including `±1e15`. With the token, a caller can push every existing flow entry permanently out of the TTL window (or permanently expire all future ones). Gated by the token and test-only in practice, so low impact — but a clamp documents intent and bounds blast radius.
**Fix:** `if (!Number.isFinite(skewMs) || Math.abs(skewMs) > 24 * 60 * 60 * 1000) return fail(res, 400, 'badRequest', 'Bad request');`

### L-02: Redundant double `clock(0)` call in TTL-expiry row cleanup

**File:** `test/oidc-sso.test.mjs:1145-1146` (commit c10836d8)
**Issue:** `const reset = await clock(0); assert.equal(reset.status, 200);` is followed by `assert.deepEqual((await (await clock(0)).json()), { skewMs: 0 });` — the reset is issued twice. Harmless but obscures the "reset once, verify" intent.
**Fix:**
```js
const reset = await clock(0);
assert.equal(reset.status, 200);
assert.deepEqual(await reset.json(), { skewMs: 0 });
```

### L-03: Debug `console.log` diagnostics left in shipped test rows

**File:** `test/oidc-sso.test.mjs` (commits 5383105a, d7959d4d — e.g. `console.log('SERVER OUT (start failed):', srv.output())`, `console.log('SERVER OUT:', srv.output())`)
**Issue:** unconditional stdout dumps on the failure path. They follow an existing row pattern in the file, so this is consistent house style — but they fire even when the guard `if` is entered on a passing-but-unexpected path, and they are noise in green runs if triggered. Borderline; noted for awareness only, not a defect in test reliability.
**Fix:** if desired, route through a helper that only prints on actual assertion failure, or drop.

## Verified-clean items (no findings)

- **3-site skew containment (T-132 / D-132-10):** confirmed exactly `createdAt` (6881), prune loop (6882), callback TTL arm (6907) use `oidcNow()`; id_token `now` option (6923) and cookie `Max-Age` remain real-clock — correct.
- **Route gating / no-oracle:** 404 on unset env, 404 on wrong token (same shape as unknown route), placed before `/api/auth/login` inside `handleApi` alongside the other five internal routes.
- **No credential leakage:** boot line (server.js:392) and DEPLOY.md addition are static prose; clock route logs nothing; `oidc.js` mode emission untouched.
- **`err.badRequest` catalogue:** added in all 5 locales (en/fr/de/es/nl) with generic wording — no internals exposed; satisfies the error-codes/governance parity gates.
- **Mock IdP `rejectCodeReuse` knob:** checked only for ACCEPTED POSTs (`ok` must be true before the key is recorded), repeat → 400 `invalid_grant` matching the existing rejection shape; knob-off leaves `seenCodes` untouched so honest rows reusing literal codes still pass. Correct per D-132-3/Pitfall 4.
- **Replay row:** asserts no token-POST growth, no session, flow cookie `Max-Age=0` clear — matches the `errorRedirect()` implementation (server.js:6896-6900) which clears the cookie on every callback exit.
- **Map mutation during iteration** in the prune loop is safe (`Map` iteration tolerates deletes of the current/visited entries).

---

_Reviewed: 2026-11-30T21:30:00Z_
_Reviewer: the agent (gsd-code-reviewer)_
_Depth: standard_
