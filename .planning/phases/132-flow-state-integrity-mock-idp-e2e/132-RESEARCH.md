# Phase 132: Flow State Integrity & Mock-IdP E2E - Research

**Researched:** 2026-11-30
**Domain:** Node.js OIDC flow-state testing (node:test harness), PKCE consume-once invariants, mock-IdP wire assertions
**Confidence:** HIGH

## Summary

This phase is overwhelmingly a **test-delivery phase**: the consume-once invariant (Map delete-on-use), fresh-S256-per-attempt PKCE, TTL expiry arm, and cleared-on-every-exit flow cookie are already implemented in `server.js`/`oidc.js` (frozen in Phases 30/130/131). The production surface is tiny: one injectable clock seam in `server.js` (D-132-10), one boot log line (D-132-4b), and one doc-source note (D-132-4a). Everything else is new e2e rows in the existing `test/oidc-sso.test.mjs` matrix plus one IdP knob in `test/helpers/oidc-idp.mjs`.

Two harness realities shape the plan and were verified in-repo this session:

1. **Tests spawn `server.js` as a child process** (`test/helpers/server.mjs:64` — `spawn(process.execPath, ['server.js'], …)`), so a literal in-process options-bag like oidc.js's `nowFn` (oidc.js:390) cannot reach the OIDC_FLOWS TTL path. The established repo pattern for cross-process injection is a **test-token-gated internal route** (four precedents in server.js:6715–6790: `/api/internal/reminder-pass`, `webhook-pass`, `email-pass`, backup-scheduler with `*_TEST_TOKEN` env gates + header check). D-132-10's "no env-var override" bans env-configuring the *clock/TTL*; the token-gated route guard is a different, established mechanism. Recommendation: an `oidcNow()` clock (skew offset, default 0) used ONLY at the three flow sites, advanced by `POST /api/internal/oidc-clock` when a test token is set — mirrors the harness precedent exactly.
2. **The true-restart row needs NO new spawn machinery.** `startServer({ dataDir })` already supports rebooting a server against the same database (built for migration tests, server.mjs:48–50 comment "pass one explicitly when a test needs to reboot against the same database"). The restart row is: `startServer({dataDir})` → start login (capture flow cookie) → `stop()` → `startServer({dataDir: same})` → hit callback with the old cookie → assert `/login?sso=error`, no crash. The cookie jar persists the flow cookie (Max-Age 600) and the mock IdP lives in the test process, untouched by the restart.

**Primary recommendation:** Extend `test/oidc-sso.test.mjs` with the per-mode rows and restart/TTL rows, add one `rejectCodeReuse` knob + authorize-query capture to the mock IdP, and make exactly two tiny production edits (clock seam route + boot log line) plus the doc note — nothing else in `server.js`/`oidc.js`.

<user_constraints>
## User Constraints (from CONTEXT.md)

### Implementation Decisions

**Consume-once scope**
- **D-132-1:** The consume-once invariant is enforced by Map deletion ONLY — the OIDC_FLOWS entry is deleted at first callback (existing T-30-01 delete-on-use); oidc.js stays stateless with NO per-verifier ledger in exchangeCode. Replay protection = deleted entry + IdP one-time code. — Reversibility: reversible — local mechanism, no contract change
- **D-132-2:** The matrix carries a replayed-callback e2e row: replay the exact callback request (same code/state + flow cookie) and assert the second attempt lands on the generic `sso=error` redirect with NO new token POST to the IdP.
- **D-132-3:** The mock IdP gains a code-reuse rejection knob mirroring Phase 131's seen-jti Set (tokenConfig knob; second token POST with the same code+verifier pair → 400), so consume-once is also asserted from the IdP's byte-level view per mode. Only one user-selected e2e row (replayed callback); no dedicated aborted-login or map-size rows — the agent has discretion on whether a lightweight secondary assertion adds value.

**Restart handling / single-process limitation**
- **D-132-4:** The single-process limitation is documented in BOTH: (a) the Entra setup checklist (Phase 133 delivers those docs — the note lands in this phase's doc source so 133 can format it) covering multi-instance deployments needing sticky sessions or shared state; and (b) a boot log line in the `oidc:` family noting flow state is in-memory/single-process. Boot log must carry no credential content (D-130-9 discipline).
- **D-132-5:** SC3 is proven by a TRUE process-restart e2e row: boot server → start login (flow entry created) → kill/restart the process mid-flow → hit callback with the old flow cookie → assert clean `sso=error`, no crash, no orphan state. No simulated map-clear substitute.

**Mode-matrix shape**
- **D-132-6:** The per-mode PKCE matrix extends the EXISTING e2e gating matrix in `test/oidc-sso.test.mjs` (where 131-03's cert rows landed) — one fresh-verifier row per mode (pkce/secret/cert), reusing the harness, IdP knobs and assertion helpers. No dedicated matrix suite.
- **D-132-7:** Assertion depth per mode row is FULL: verifier is exactly 64-char base64url (`^[A-Za-z0-9_-]{64}$`), challenge recomputed server-side by the mock IdP equals the sent `code_challenge`, `code_challenge_method=S256` literal in the POST body, and `aud` byte-equals the derived token endpoint. Freshness also proven (two logins in the same mode → different verifiers).

**Flow-cookie & replay edges**
- **D-132-8:** The flow-cookie invariant is: cleared on EVERY callback exit (both errorRedirect and success path already reset it) — locked as the invariant and proven by the replayed-callback row. Already-true fresh-flowKey-per-start is not given a dedicated row.
- **D-132-9:** One additional failure-branch row: TTL expiry mid-flow — an entry older than the TTL is rejected at callback even though still in the map (proves the expiry arm, not just the deletion arm). Tampered-state row not selected; the state-hash arm is already covered.
- **D-132-10:** TTL ageing uses a test-injectable clock seam in server.js for the OIDC_FLOWS TTL (mirroring the nowFn options-bag seam Phase 131 added to oidc.js) — a tiny production change; no env-var override, no test-side map surgery.

### the agent's Discretion
- Whether the freshness proof (two logins → different verifiers) is one helper shared by all three mode rows or asserted inline per row.
- Exact knob naming for the IdP code-reuse Set (follow the D-131-28/29 naming style).
- Where the boot log line sits in the existing `oidc:` log family.
- The restart row's process-spawn mechanics (child_process spawn vs existing harness pattern).

### Deferred Ideas (OUT OF SCOPE)
None — discussion stayed within phase scope
</user_constraints>

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|------------------|
| OIDC-08 | PKCE (S256) sent in ALL three modes, fresh verifier per attempt, never reused (RFC 9700/OAuth 2.1) | `pkcePair()` (oidc.js:253-257) already generates a fresh 48-byte base64url verifier per start; `server.js:6864` calls it per `/start` request. The per-mode matrix rows (D-132-6/7) prove it byte-level via `idp.tokenBodies` `code_verifier` capture + authorize-query `code_challenge` |
| OIDC-11 | All three modes pass mock-IdP e2e — consume-once, fresh verifier, restart mid-login graceful, multi-instance limitation documented, no DDL | Delete-on-use already at server.js:6900-6901; restart row via `startServer({dataDir})` reboot (server.mjs:48); limitation note + boot log line (D-132-4); TTL-expiry row via clock seam (D-132-9/10) |
</phase_requirements>

## Architectural Responsibility Map

| Capability | Primary Tier | Secondary Tier | Rationale |
|------------|-------------|----------------|-----------|
| Fresh S256 verifier per attempt | API/Backend (server.js `/start` → oidc.js `pkcePair`) | — | Server owns PKCE pair generation and flow storage; browser never sees the verifier |
| Consume-once flow state | API/Backend (server.js `OIDC_FLOWS` Map) | Mock IdP (test) | In-memory per owner ruling; IdP one-time code is the second enforcement layer, asserted in tests |
| Clock seam for TTL | API/Backend (server.js flow sites + internal test route) | — | Cross-process injection forces the internal-route precedent |
| Code-reuse rejection | Test harness (mock IdP token endpoint) | — | Pure test-infrastructure knob, zero production code |
| Restart mid-login handling | API/Backend (missing flow entry → errorRedirect) | Test harness (spawn/stop) | Behavior already fails closed; the test proves it across a real process boundary |
| Single-process limitation doc | Docs (doc source for Phase 133) | Boot log (server.js) | Operator-facing documentation + credential-free observability line |

## Standard Stack

### Core
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| node:test | Node v24.21.0 built-in | Test runner (existing suites) | `[VERIFIED: package.json:19 — "test": "node --test --test-concurrency=2 test/*.test.mjs"; node --version → v24.21.0]` |
| node:child_process spawn | built-in | Server under test is spawned per suite | `[VERIFIED: test/helpers/server.mjs:4,64]` |
| node:crypto | built-in | sha256 challenge recompute, timingSafeEqual | `[VERIFIED: oidc.js:255, test/helpers/oidc-idp.mjs:7]` |

### Supporting
| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| `test/helpers/oidc-idp.mjs` (in-repo) | — | Mock IdP: discovery, JWKS, token endpoint, wire capture | Extend with code-reuse knob + authorize capture |
| `test/helpers/server.mjs` (in-repo) | — | spawn/startServer/stop/client jar/withDb | Reuse as-is; `dataDir` param enables the restart row |

**Installation:** none — zero new packages. No Package Legitimacy Audit required.

## Architecture Patterns

### System Architecture Diagram

```
Test process                              Spawned server.js child            Mock IdP (test process, port 0)
┌────────────────────┐   HTTP   ┌──────────────────────────┐   HTTP   ┌─────────────────────────┐
│ node:test suite    │─────────▶│ /api/auth/oidc/start     │          │ discovery /jwks /token  │
│  nav() client jar  │◀──────── │  pkcePair → OIDC_FLOWS   │─────────▶│ tokenBodies[] raw wire  │
│  (flow cookie)     │ 302 authz│  cookie= flowKey         │          │ seenJtis Set (131)      │
│                    │          │ /api/auth/oidc/callback  │  POST    │ [NEW] seenCodes knob    │
│  test-token route  │─────────▶│  get+delete flow entry   │─────────▶│ [NEW] authorize capture │
│  /api/internal/    │ advance  │  TTL check (oidcNow)     │ exchange │ code_challenge recompute│
│  oidc-clock        │ skew     │  errorRedirect funnel    │          │                         │
└────────────────────┘          └──────────────────────────┘          └─────────────────────────┘
        │                                  ▲
        │ stop() → startServer({dataDir})  │ restart row: old flow cookie against fresh process
        └──────────────────────────────────┘  → OIDC_FLOWS empty → /login?sso=error
```

### Pattern 1: Test-token-gated internal route (the D-132-10 clock seam)
**What:** A route that exists only while a `*_TEST_TOKEN` env var is set, guarded by header comparison — the established cross-process injection mechanism (four precedents).
**When to use:** Any test needing to reach inside the spawned server process.
**Example** (verbatim precedent shape, server.js:6715-6727):

```js
// [VERIFIED: server.js:6715-6722] — the reminder-pass precedent
// route exists ONLY while REMINDER_TEST_TOKEN is set (the node:test harness)
if (pathname === '/api/internal/reminder-pass' && method === 'POST') {
  if (!process.env.REMINDER_TEST_TOKEN || req.headers['x-reminder-token'] !== process.env.REMINDER_TEST_TOKEN) {
    // 404 / reject
  }
  // …
}
```

**Recommended seam for this phase** (new, mirrors the precedent):
- `let oidcClockSkew = 0;` + `const oidcNow = () => now() + oidcClockSkew;` near the flow constants (server.js:356-372 area).
- Replace `now()` with `oidcNow()` at exactly the three flow sites: `createdAt: now()` (server.js:6875), the prune loop `now() - entry.createdAt` (server.js:6877), and the callback TTL arm `now() - flow.createdAt` (server.js:6901). NO other call site changes.
- `POST /api/internal/oidc-clock` gated by an `OIDC_TEST_CLOCK_TOKEN` env + header (harness passes the token in `startServer({env})`); body `{ skewMs: number }` sets the offset. Default behavior (token unset) is byte-identical production behavior.

### Pattern 2: Restart row via harness dataDir reuse
**What:** `startServer({ dataDir })` accepts an explicit directory so a server can be rebooted against the same database (migration-test precedent, server.mjs:48 comment). No hand-rolled child_process work needed.
**Sequence:** boot with shared `dataDir` → `nav('/api/auth/oidc/start')` → capture flow cookie + state → `srv.stop()` → `startServer({ dataDir: same })` (fresh ephemeral port) → GET callback with the OLD flow cookie + old code/state → assert 302 `/login?sso=error`, no session minted, `idp.tokenBodies.length` unchanged (no token POST reached the IdP).
**Caveat:** the callback URL embeds the port — reconstruct it from the NEW `srv.base`, not the old one (the flow's `redirectUri` is dead with the old process; the state check happens before exchangeCode anyway — server.js:6905 runs before any token call, so port mismatch is irrelevant to the assertion).

### Pattern 3: Per-mode fresh-verifier row shape
Each mode row follows the 131 cert-row template (test/oidc-sso.test.mjs:446+): fresh server via mode-specific env → `runFlow()` → assertions off `start.location` query + `idp.tokenBodies`:
- pkce mode: `OIDC_CLIENT_SECRET` absent (server boots without it; pkce gating row at test/oidc-sso.test.mjs:909-910 shows the env shape)
- secret mode: `OIDC_CLIENT_SECRET: 'sec'` (default suite env, test/oidc-sso.test.mjs:37-43)
- cert mode: `OIDC_CLIENT_CERT`/`OIDC_CLIENT_KEY` from `test/fixtures/oidc-client-test.{crt,key}` + `ASSERTION_KNOBS` (test/oidc-sso.test.mjs:427-434)
Use `freshMatrixServer()`-style isolation: each row gets a fresh server (fresh throttle map — the start route allows 10 attempts per IP per 15 min, test/oidc-sso.test.mjs:141-144 comment).

### Anti-Patterns to Avoid
- **Test-side map surgery:** do not reach into OIDC_FLOWS from the test — D-132-10 explicitly forbids it; the clock route is the only lever.
- **Extending the `oidc: mode=` line:** `test/oidc-config.test.mjs:303-310` pins the resolver emission to EXACTLY one line (`assert.deepEqual(lines, ['oidc: mode=secret'])`) and line 335 pins `^oidc: mode=(pkce|secret|cert)$`. The single-process note must be a SEPARATE emission, from server.js boot (see Pitfall 3).
- **Unconditional code-reuse Set:** honest tests reuse literal codes (`'auth-code-1'`, `'mx-code-pkce'`, `'cert-code-1'`) across suites and servers. An always-on Set keyed on code would 400 legitimate flows. Must be knob-gated (D-132-3 says "tokenConfig knob").
- **`transition`-style refactor of exchangeCode:** frozen surface; cert branch already appends assertion params conditionally (oidc.js:474-487). No changes needed there this phase.

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Spawning/booting the server under test | Custom child_process orchestration | `startServer({dataDir, env})` (helpers/server.mjs) | Ready-loop, port allocation, cleanup, cookie jar all built |
| Cross-process clock injection | env-var TTL override, map surgery | Token-gated internal route (server.js precedent) | Matches D-132-10 and four existing precedents |
| PKCE pair generation | Custom verifier math | `pkcePair()` (oidc.js:253-257) | Already RFC 7636-compliant, frozen |
| Wire capture | Re-serializing form bodies | `idp.tokenBodies` raw capture (oidc-idp.mjs:130-137) | Byte-exact pre-parse capture already exists |

## Common Pitfalls

### Pitfall 1: `code_challenge_method=S256` is in the AUTHORIZE URL, not the token POST body
**What goes wrong:** D-132-7 says "S256 literal in the POST body", but the token POST body contains only `code_verifier` — the `code_challenge_method=S256` literal rides the authorize redirect query (oidc.js:439-440: `code_challenge: challenge, code_challenge_method: 'S256'` inside `buildAuthUrl`). `[VERIFIED: oidc.js:431-442]`
**How to avoid:** Assert S256 literal against the authorize location query (already partially done in the happy-path test, test/oidc-sso.test.mjs:41) and assert the challenge recompute against IdP-captured authorize query params. Flag this interpretation in the plan.
**Warning signs:** a test grepping tokenBodies for `code_challenge_method` will never match.

### Pitfall 2: Challenge recompute needs IdP-side authorize capture (the one new IdP surface)
**What goes wrong:** The test client currently never actually requests the IdP authorize URL — it parses the Location header and jumps straight to the callback (runFlow, test/oidc-sso.test.mjs:140-159). The mock IdP has no `/authorize` route, so "challenge recomputed server-side by the mock IdP" (D-132-7) has nothing to compute from.
**How to avoid:** Add a capture endpoint to the mock IdP (e.g. `/oauth2/v2.0/authorize` → record `{code_challenge, code_challenge_method, state, nonce, client_id}` into `idp.authorizeQueries`), and have the mode rows actually GET the authorize URL once (harmless 200/302) before driving the callback. Recompute `sha256(verifier) → base64url` from the captured tokenBodies `code_verifier` and compare to the captured `code_challenge` — inside an IdP-side assertion helper or immediately after, test-side, reading the IdP's captures. Either placement satisfies "server-side by the mock IdP" as long as the comparison consumes IdP-captured bytes.
**Warning signs:** the row passing without the authorize ever being requested.

### Pitfall 3: The boot log line must not touch oidc.js's pinned emission
**What goes wrong:** Extending the existing `oidc: mode=…` line or emitting a second line from oidc.js resolver breaks `test/oidc-config.test.mjs:303-310` (`assert.deepEqual(lines, ['oidc: mode=secret'])` — "exactly one") and the `^oidc: mode=(pkce|secret|cert)$` pin at line 335. `[VERIFIED: test/oidc-config.test.mjs:303-335]`
**How to avoid:** Emit from **server.js** at boot, adjacent to the OIDC const (server.js:382), gated on `OIDC.enabled`, e.g. `logInfo('oidc: flow state in-memory (single-process)')` — credential-free, in the `oidc:` family, satisfying D-130-9 discipline. This is also the cleaner Discretion answer ("where the boot log line sits").
**Warning signs:** oidc-config tests failing after an "innocent" log edit.

### Pitfall 4: Fixed test codes collide with an unconditional code-reuse Set
**What goes wrong:** The mock IdP's `tokenConfig.code` is a literal ('auth-code-1' etc.) reused across dozens of existing rows; an always-on seen-codes Set (mirroring unconditional seenJtis) would reject honest second tests in the same run.
**How to avoid:** Gate the Set behind a tokenConfig knob — recommended naming per the D-131-28/29 style: `rejectCodeReuse: true` + `idp.seenCodes` Set, recorded ONLY for accepted token POSTs while the knob is active, and reset (`idp.seenCodes.clear()`) alongside `idp.tokenBodies.length = 0` per test. Key on the wire pair `(code, code_verifier)` per D-132-3 wording.
**Warning signs:** pre-existing matrix rows suddenly 400ing.

### Pitfall 5: The restart row must not depend on stale ports
**What goes wrong:** The flow cookie + code/state from process #1 are fine to replay, but the callback URL embeds the (now dead) port of server #1.
**How to avoid:** Hit the callback on server #2's base URL. The state-hash compare (server.js:6905) fires before exchangeCode, so the assertion path never needs the old port. Also assert `idp.tokenBodies.length` did not grow — proving no token POST leaked from the dead flow.
**Warning signs:** ECONNREFUSED in the row.

### Pitfall 6: Freshness proof needs per-row body isolation
**What goes wrong:** `idp.tokenBodies` accumulates for the whole run (reset per test via `idp.tokenBodies.length = 0`, oidc-idp.mjs:74 comment) — two logins in one test will see both bodies.
**How to avoid:** Snapshot `tokenBodies.length` before each start, or clear per login; extract `code_verifier` via `new URLSearchParams(raw).get('code_verifier')` and assert inequality across the two logins in the same mode (D-132-7 freshness).
**Warning signs:** cross-test contamination false-failing.

## Code Examples

### The three flow-clock call sites (the ONLY production edits for D-132-10)
```js
// [VERIFIED: server.js:6870-6877] — verbatim flow-entry creation + prune
OIDC_FLOWS.set(flowKey, {
  stateHash: sha256(state),
  nonce,
  verifier,
  redirectUri,
  createdAt: now(),
});
for (const [key, entry] of OIDC_FLOWS) if (now() - entry.createdAt > OIDC_FLOW_TTL_MS) OIDC_FLOWS.delete(key);

// [VERIFIED: server.js:6899-6905] — verbatim delete-on-use + TTL arm at callback
const flow = flowKey ? OIDC_FLOWS.get(flowKey) : null;
if (flowKey) OIDC_FLOWS.delete(flowKey);
if (!flow || now() - flow.createdAt > OIDC_FLOW_TTL_MS) return errorRedirect();
```
Each `now()` in these three statements becomes `oidcNow()`. Constants (verbatim, server.js:359-365): `OIDC_FLOW_COOKIE = 'projects_oidc_flow'`, `OIDC_FLOW_TTL_MS = 10 * 60 * 1000`, `OIDC_FLOWS = new Map()`.

### Mock IdP code-reuse knob (mirrors seenJtis, oidc-idp.mjs:24-59 shape)
```js
// In the /token handler's 'end' callback, after verifierOk/secretOk/assertionOk:
// [PATTERN VERIFIED: test/helpers/oidc-idp.mjs:56-57,141-169]
const codeKey = `${form.get('code')}|${form.get('code_verifier')}`;
const reuseOk = !idp.tokenConfig.rejectCodeReuse
  || !idp.seenCodes.has(codeKey);           // knob-gated per D-132-3
if (ok && reuseOk) idp.seenCodes.add(codeKey);
// !reuseOk → 400 invalid_grant (same fail shape as line 170-173)
```

### The byte assertions per mode row (all data already on the wire)
| Assertion | Source | Availability |
|-----------|--------|--------------|
| `code_verifier` matches `^[A-Za-z0-9_-]{64}$` | `idp.tokenBodies` raw POST (captured pre-parse, oidc-idp.mjs:130-137) | ✅ already captured — no new capture needed (research Q4 answered: verifier IS in the captured body) |
| sha256(verifier) base64url == authorize `code_challenge` | authorize query (new IdP capture, Pitfall 2) + tokenBodies verifier | ❌ needs new authorize capture |
| `code_challenge_method === 'S256'` | authorize query (buildAuthUrl, oidc.js:440) | via new authorize capture (S256 literal also already pinned in happy path, test/oidc-sso.test.mjs:41) |
| `aud` byte-equals `https://login.microsoftonline.com/t-1/oauth2/v2.0/token` | client_assertion JWT payload (cert mode only) — base64url-decode segment 2 from tokenBodies | ✅ cert-row only (oidc.js:287 pins aud; ASSERTION_AUD constant already exists at test/oidc-sso.test.mjs:426). pkce/secret rows carry no assertion JWT — the aud arm is N/A there |
| two logins → different verifiers | two tokenBodies in the same row | ✅ |

## Validation Architecture

### Test Framework
| Property | Value |
|----------|-------|
| Framework | node:test (Node v24.21.0 built-in) |
| Config file | none — `node --test` convention |
| Quick run command | `node --test test/oidc-sso.test.mjs` |
| Full suite command | `npm test` (`node --test --test-concurrency=2 test/*.test.mjs`) |

### Phase Requirements → Test Map
| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| OIDC-08 | fresh S256 verifier per attempt, per mode, byte-asserted | e2e (spawned server + mock IdP) | `node --test test/oidc-sso.test.mjs` | ✅ extends existing file |
| OIDC-08 | freshness: two logins → different verifiers | e2e | same | ✅ new rows in existing file |
| OIDC-11 | replayed callback → `sso=error`, no token POST (D-132-2) | e2e | same | ✅ replay partial exists (happy-path step 5, :176-188) — extend with no-new-token-POST assertion |
| OIDC-11 | TTL expiry mid-flow (D-132-9) via clock seam | e2e | same | ✅ new row |
| OIDC-11 | true process restart mid-flow → clean `sso=error` (D-132-5) | e2e | same | ✅ new row |
| OIDC-11 | single-process limitation documented + boot log line | doc + log assertions | `node --test test/oidc-sso.test.mjs` (log line) / grep DEPLOY.md note | ✅ new |

### Sampling Rate
- **Per task commit:** `node --test test/oidc-sso.test.mjs` (plus touched suites, e.g. oidc-idp changes → also `node --test test/oidc-config.test.mjs test/oidc-byte-pin.test.mjs`)
- **Per wave merge:** `npm test`
- **Phase gate:** full suite green before `/gsd-verify-work`

### Wave 0 Gaps
None — existing test infrastructure covers all phase requirements (`test/oidc-sso.test.mjs` + `test/helpers/oidc-idp.mjs` + `test/helpers/server.mjs` + committed cert fixtures all exist). New content is added INSIDE existing files; no new test files required.

## Runtime State Inventory

> Omitted — not a rename/refactor/migration phase. No stored-data, OS-registered, or build-artifact state changes; the only "state" touched is the in-memory OIDC_FLOWS Map whose behavior is the test subject (no DDL per owner ruling).

## Security Domain

### Applicable ASVS Categories
| ASVS Category | Applies | Standard Control |
|---------------|---------|-----------------|
| V2 Authentication | yes | PKCE S256 consume-once (this phase PROVES it, doesn't rebuild) |
| V3 Session Management | yes | flow cookie cleared on every callback exit (D-132-8 invariant) |
| V4 Access Control | no | no authorization surface touched |
| V5 Input Validation | yes | state-hash timingSafeHex compare (server.js:367-372, 6905) — unchanged |
| V6 Cryptography | yes | node:crypto sha256/timingSafeEqual only — never hand-rolled |

### Known Threat Patterns
| Pattern | STRIDE | Standard Mitigation |
|---------|--------|---------------------|
| Authorization-code replay / verifier reuse | Spoofing | delete-on-use Map + IdP one-time code + new IdP-side reuse-rejection knob proving the second layer |
| Callback error oracle | Information Disclosure | single generic `/login?sso=error` funnel — every new failure row must land on it |
| Log credential leakage | Information Disclosure | D-130-9: new boot log line carries mode/booleans only |

## Assumptions Log

| # | Claim | Section | Risk if Wrong |
|---|-------|---------|---------------|
| A1 | D-132-10's "no env-var override" bans env-configuring the clock/TTL value but permits the established `*_TEST_TOKEN` env gate on the internal route (precedent: REMINDER/WEBHOOK/EMAIL/BACKUP tokens) | Clock seam pattern | If the user intended zero new env vars, the seam needs a different guard (e.g., allowed only when DATA_DIR is a mkdtemp path) — planner may add a checkpoint question |
| A2 | D-132-7's "S256 literal in the POST body" is interpreted as: S256 literal asserted on the authorize query (where it actually lives), `code_verifier` asserted on the token POST body | Pitfall 1 | If literally intended, the token POST would need a new param — contradicts frozen oidc.js wire goldens; flag to user in planning if contested |
| A3 | The aud byte assertion applies to the cert-mode row only (pkce/secret POST bodies carry no aud) | Code Examples table | Low — matrix shape still satisfies D-132-7's intent; note in plan |
| A4 | D-132-4a doc note lands in `docs/DEPLOY.md` (the only doc already covering OIDC/Entra; Phase 133 reformats into per-mode checklists) | Sources | Low — Phase 133 owns final placement |
| A5 | "challenge recomputed server-side by the mock IdP" accepts the recompute consuming IdP-captured bytes (compare executed in test code over `idp.authorizeQueries` + tokenBodies) | Pitfall 2 | If a strictly-IdP-internal check is required, move the comparison into the mock IdP's token handler — cosmetic difference |

## Open Questions

1. **Clock-seam guard mechanism (A1)** — recommendation: `OIDC_TEST_CLOCK_TOKEN`-gated `/api/internal/oidc-clock`, mirroring four existing precedents. Resolve via the plan's checkpoint if the user wants a stricter guard.
2. **Where the freshness proof lives** (discretion): recommend one shared helper `assertFreshVerifierPerLogin(srv, modeEnv)` used by all three mode rows — less duplication, one reset discipline.
3. **Secondary lightweight assertion for aborted login** (D-132-3 discretion): recommend skipping — the replayed-callback row already proves no-orphan-state; an aborted-login row adds harness complexity for no invariant not already covered.

## Environment Availability

| Dependency | Required By | Available | Version | Fallback |
|------------|------------|-----------|---------|----------|
| Node.js | all tests | ✓ | v24.21.0 | — |
| npm test runner | suite | ✓ | node:test built-in | — |

No external services, databases (SQLite via node:sqlite temp dirs), or CLI tools required. Nothing blocking.

## Sources

### Primary (HIGH confidence — all read in-repo this session)
- `server.js:356-372` — OIDC_FLOW_COOKIE/OIDC_FLOW_TTL_MS/OIDC_FLOWS/timingSafeHex (quoted verbatim)
- `server.js:6857-6883` — /api/auth/oidc/start (flow entry creation, prune, cookie append)
- `server.js:6885-6905` — /api/auth/oidc/callback (errorRedirect funnel, delete-on-use, TTL arm, state-hash)
- `server.js:6715-6790` — the four test-token internal-route precedents
- `server.js:382` — `const OIDC = createOidc(process.env, { log: logInfo })` (boot wiring)
- `oidc.js:253-257` — pkcePair; `oidc.js:359-497` — createOidc options-bag (nowFn/jtiFn seam, :386-391) + exchangeCode param assembly + cert dispatch
- `test/helpers/oidc-idp.mjs:1-190` — tokenConfig knobs, tokenBodies raw capture, seenJtis Set, verifier/secret/assertion checks
- `test/helpers/server.mjs:1-239` — spawn-based startServer (dataDir reuse), client jar, withDb
- `test/oidc-sso.test.mjs:25-188,140-159,400-460` — happy path, runFlow, matrix rows, 131 cert rows
- `test/oidc-config.test.mjs:303-335` — `oidc: mode=` line pins (exactly-one + regex)
- `package.json:19` — test script; `node --version` → v24.21.0

### Secondary
- `.planning/REQUIREMENTS.md:23,32` — OIDC-08/OIDC-11 wording; `.planning/ROADMAP.md` — Phase 133 doc scope (DEPLOY.md checklists)

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH — zero new packages, all infrastructure read in-repo
- Architecture (seam + restart mechanics): HIGH — verified precedents at exact lines
- Pitfalls: HIGH — all pitfalls grounded in pinned test/code evidence

**Research date:** 2026-11-30
**Valid until:** 2026-12-30 (stable — in-repo code, no external deps)
