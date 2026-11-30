# Phase 130: Config Resolver & Backward-Compat Pin - Pattern Map

**Mapped:** 2026-11-30
**Files analyzed:** 6 (2 modify, 3 create, 1 shared helper modify)
**Analogs found:** 6 / 6 (all self-or-sibling — this phase refactors existing files; no foreign-pattern adoption needed)

## File Classification

| New/Modified File | Role | Data Flow | Closest Analog | Match Quality |
|-------------------|------|-----------|----------------|---------------|
| `oidc.js` (modify) | service (OIDC client core) | request-response / transform (env → config) | itself — `readConfig` + `verifyIdToken` fail-closed style | exact (self) |
| `server.js:378` call site (verify-only, no edit) | controller-boot | — | untouched per D-130-9 | n/a |
| `test/oidc-sso.test.mjs` (modify — matrix rows 719-726) | test (e2e gating matrix) | request-response | itself — `GATING_ROWS` table-driven loop | exact (self) |
| `test/helpers/oidc-idp.mjs` (modify — add raw-body recording) | test helper | streaming (req chunks) | itself — token handler chunks buffer at lines 80-83 | exact (self) |
| `test/oidc-byte-pin.test.mjs` (create — name at planner discretion) | test (golden fixture e2e) | request-response (raw wire bytes) | `test/oidc-sso.test.mjs` (suite shape, imports, `startServer`+`startMockIdp` before/after) | role-match |
| `test/oidc-config.test.mjs` (create — resolver unit tests, name at planner discretion) | test (unit) | transform (env → mode/throw) | `test/dependencies.test.mjs` (pure unit, direct-call style) + `oidc-sso.test.mjs` rows | role-match |
| `test/fixtures/*` (optional — golden body storage if not inline) | fixture | file-I/O | existing `test/fixtures/*.json` (e.g. `icons-baseline.json`, `backup-runs-legacy-golden.json`) | role-match |

All analog paths verified git-tracked (`git ls-files` non-empty).

## Pattern Assignments

### `oidc.js` — resolver refactor (service, transform)

**Analog:** itself — `readConfig` (lines 47-65) and the fail-closed house style in the header contract (lines 28-31) + `verifyIdToken` reason chain (lines 84-124).

**Imports pattern** (lines 33-35) — the resolver adds `node:fs` alongside `node:crypto`, both built-ins (zero-dep invariant):
```js
import crypto from 'node:crypto';
import fs from 'node:fs';          // NEW — sync only, see Anti-Pattern below
```

**Trim-then-judge helpers** (lines 37-45) — D-130-4 extends these; do not invent new parsing utilities:
```js
const text = value => String(value ?? '').trim();     // line 45 — reuse for all credential vars
function flag(value, fallback = false) { /* lines 37-43 — unchanged for OIDC_ENABLED */ }
```

**Current readConfig seam to refactor** (lines 50-65) — the exact block the resolver replaces; note line 54 already trims the secret inline the same way:
```js
function readConfig(env) {
  if (!flag(env.OIDC_ENABLED)) return null;
  const tenantId = text(env.OIDC_TENANT_ID);
  const clientId = text(env.OIDC_CLIENT_ID);
  const clientSecret = String(env.OIDC_CLIENT_SECRET ?? '').trim();
  if (!tenantId || !clientId || !clientSecret) return null;   // D-130-2 keeps null for missing tenant/clientId; secret leaves the condition
  ...
  return { tenantId, clientId, clientSecret, issuer, scopes, ssoOnly };  // resolver ADDS mode: 'pkce'|'secret'|'cert'
}
```

**Fail-closed {ok:false, reason} style** (lines 88-123) — the resolver's *ambiguity* cases are stricter than this pattern: they THROW (boot exit) rather than return. But the named-reason string format follows the header's house rule (lines 29-31: "never a throw the callback could accidentally turn into a 500" — a boot-time throw is the sanctioned exception because it fires before `listen()`):
```js
throw new Error(`oidc: ambiguous config — OIDC_CLIENT_SECRET and OIDC_CLIENT_CERT both set; exactly one credential mode allowed`);
```

**Header contract comment** (lines 9-26) — must be UPDATED: D-02 wording ("requires ... all three of ... present") and the env-var doc block gain `OIDC_CLIENT_SECRET[_FILE]`, `OIDC_CLIENT_CERT[_FILE]`, `OIDC_CLIENT_KEY[_FILE]` and the three-mode derivation.

**exchangeCode — DO NOT TOUCH** (lines 211-225) — the byte-pinned body assembly; only the credential portion changes in Phase 131:
```js
body: new URLSearchParams({
  client_id: config.clientId,
  client_secret: config.clientSecret,
  grant_type: 'authorization_code',
  code,
  redirect_uri: redirectUri,
  code_verifier: verifier,
}),   // ← ordering IS the pin; no reordering, no refactoring here
```

**createOidc disabled object** (lines 132-152) — `config` exposed to routes keeps its shape (`tenantId, clientId, issuer` at line 184); adding `mode` is additive and safe.

**CRITICAL constraint — sync only:** `createOidc()` is called at `server.js:378` at module scope (`const OIDC = createOidc();`). No `await` is available there. All `*_FILE` reads are `fs.readFileSync`; a throw from `readConfig` propagates through `createOidc` and crashes module evaluation before `server.listen()` — this IS the fail-closed boot exit (OIDC-05/D-130-6/7), zero new machinery.

---

### `server.js` — verify-only integration points (no edits required)

**Analog:** itself.

**createOidc call site** (server.js:378):
```js
const OIDC = createOidc();   // module scope — resolver throw here = boot exit before listen()
```

**Sole exchangeCode call site** (server.js:6903) — untouched; the byte-pin flows through this path:
```js
const tokenSet = await OIDC.exchangeCode(code, flow.verifier, flow.redirectUri);
```

**Boot log house style** (server.js:272 + 14682-14686) — D-130-9's mode line must match this one-line, no-credential-content format. Note the `sso:` line at 14686 stays UNTOUCHED; the new `oidc: mode=…` line either comes from a minimal local logger in oidc.js or rides this config-summary block (planner decision per OQ-1):
```js
const logInfo = msg => logLine('info', msg);                                        // server.js:272
...
logInfo(`sso: ${OIDC.enabled ? `enabled via ${OIDC.config?.issuer || 'configured issuer'}${OIDC.ssoOnly ? ' (sso-only)' : ''}` : 'disabled'}`);  // server.js:14686 — untouched
// NEW (only when OIDC.enabled):  logInfo(`oidc: mode=${mode}`)   — exact prefix `oidc:`, key `mode=`, values pkce|secret|cert
```
The config-summary precedent (comment at 14682: "one line each, so `docker logs` answers how is this deployed") is the style contract.

---

### `test/oidc-sso.test.mjs` — matrix row updates (test, request-response e2e)

**Analog:** itself — the `GATING_ROWS` table-driven pattern (lines 715-750).

**Imports + suite shape** (lines 6-13) — the new test files copy this import block and the `before`/`after` server+IdP lifecycle (lines 31-52):
```js
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { idp, startMockIdp } from './helpers/oidc-idp.mjs';
import { signup, startServer, withDb } from './helpers/server.mjs';
```

**Table-driven gating matrix** (lines 719-726, quoted verbatim) — row 723 flips outcome (disabled → pkce mode); rows 721/722/724/725 keep current outcomes (D-130-2):
```js
const GATING_ROWS = [
  ['fully unconfigured', {}],
  ['flag on but every var missing', { OIDC_ENABLED: 'true' }],
  ['flag on, tenant only', { OIDC_ENABLED: 'true', OIDC_TENANT_ID: 't-1' }],
  ['flag on, tenant + client id, EMPTY secret', { OIDC_ENABLED: 'true', OIDC_TENANT_ID: 't-1', OIDC_CLIENT_ID: 'cid', OIDC_CLIENT_SECRET: '' }],
  ['flag on, empty-string tenant', { OIDC_ENABLED: 'true', OIDC_TENANT_ID: '' }],
  ['all vars present, flag OFF', { OIDC_ENABLED: 'false', ... }],
];
```
Update only AFTER the byte-pin test is green on unchanged code (D-130-11 sequencing; Pitfall 1).

---

### `test/helpers/oidc-idp.mjs` — raw-body recording (test helper, streaming)

**Analog:** itself — the token handler already buffers exact wire bytes (lines 79-99). The recording addition is behavior-neutral:
```js
if (url.pathname === '/token' && req.method === 'POST') {
  const chunks = [];
  req.on('data', c => chunks.push(c));
  req.on('end', () => {
    const form = new URLSearchParams(Buffer.concat(chunks).toString('utf8'));   // line 83 — the raw string IS the golden-body source
    ...
    const ok = ... && form.get('client_secret') === 'sec';   // line 91 — pinned secret value 'sec' (research says 'sec'; CONTEXT agrees mock asserts it)
```
**Addition shape:** an exported accumulator, e.g. `idp.tokenBodies = []` on the `idp` export (line 22) plus one push of `Buffer.concat(chunks).toString('utf8')` before parsing. Do NOT capture `form.toString()` — re-serialization can re-encode; capture the pre-parse raw string. The mock currently checks `client_secret === 'sec'` (line 91, verified above) — the golden body pins that value.

---

### New byte-pin test (create — test, request-response golden fixture)

**Analog:** `test/oidc-sso.test.mjs` suite shape (imports lines 6-13, before/after lifecycle lines 31-52, `runFlow`/`nav` helper pattern lines 18-27) driving the real server against the mock IdP via `OIDC_ISSUER_OVERRIDE` (lines 37-45).

**Pattern to copy:** boot a real `startServer` with the standard secret-mode env (`OIDC_CLIENT_SECRET: 'sec'`, `OIDC_ISSUER_OVERRIDE: idp.issuer`), run one full authorize → callback flow, then assert the captured raw body string equals the committed golden literal byte-for-byte (`assert.equal(idp.tokenBodies[0], GOLDEN)`).

**Golden fixture storage options** (OQ-2, planner discretion):
- Inline literal in the test file, or
- `test/fixtures/` — precedent exists (`icons-baseline.json`, `backup-runs-legacy-golden.json` are committed JSON baselines). A plain `.txt`/`.json` file holding the captured URLSearchParams-encoded string works.

**Critical rule (from research):** the golden string must be captured from the wire, never hand-composed — `URLSearchParams` percent-encoding subtleties make hand-written pins brittle.

---

### New resolver unit test (create — test, transform)

**Analog:** `test/dependencies.test.mjs` (direct-call unit style, zero-dep invariant guard) + `oidc-sso.test.mjs` row tables.

**Pattern to copy:** call `createOidc(env)` (or `readConfig` if exported) DIRECTLY with synthetic env objects — do NOT spawn a server for negative cases (research Pitfall 2: a throw in a spawned server crashes the whole runner). Cover:
- mode derivation rows (pkce/secret/cert)
- ambiguity throws (secret+cert, cert-without-key, inline+`_FILE`) via `assert.throws(/named reason/)` with messages naming the conflicting vars
- `*_FILE` success/unreadable/empty-after-trim (use real temp files — `fs.mkdtempSync` + cleanup, or point at `test/fixtures/`)
- log-shape assertion: exact `oidc: mode=pkce|secret|cert` prefix, and assert no env value substring leaks (Pitfall 5)
- D-130-2 null-first ordering: disabled/incomplete configs return null BEFORE any ambiguity check (OQ-3 — pin evaluation order: enable-gate → null, then ambiguity → throw)

---

## Shared Patterns

### Fail-closed, named-reason boot refusal
**Source:** `oidc.js` header lines 28-31 (house rule) + `server.js:378` module-scope call site
**Apply to:** every refusal case in the resolver (D-130-6/7, OIDC-05)
```js
throw new Error(`oidc: ambiguous config — ${VAR_A} and ${VAR_B} both set; exactly one credential mode allowed`);
```
Rules: name the conflicting vars explicitly (CONTEXT specifics); throw sync; never log credential content.

### Trim-then-judge
**Source:** `oidc.js:45` (`text`) and `oidc.js:54` (inline secret trim)
**Apply to:** all credential vars inline AND `*_FILE` content (D-130-4/8) — one shared trim+empty-check path for both (Pitfall 3).

### Zero-dependency invariant
**Source:** `test/dependencies.test.mjs` (guard), `oidc.js:5-6` (header statement)
**Apply to:** whole phase — `node:fs`/`node:crypto` only; no new npm packages.

### One-line, grep-able boot log
**Source:** `server.js:14682-14686` (config summary block)
**Apply to:** the new mode line — exactly `oidc: mode=pkce|secret|cert`, only when OIDC is enabled, never credential content.

### Transport behavior untouched in tests
**Source:** `oidc.js:127` (`AbortSignal.timeout(FETCH_TIMEOUT_MS)`)
**Apply to:** byte-pin test — must not alter the token request envelope; the pin compares the POST body only.

## No Analog Found

| File | Role | Data Flow | Reason |
|------|------|-----------|--------|
| (none) | — | — | Every touched file has a strong self/sibling analog; this is a refactor phase, not greenfield |

## Metadata

**Analog search scope:** repo root (`oidc.js`, `server.js` targeted reads), `test/` (oidc-sso, dependencies, helpers/, fixtures/)
**Files scanned:** 8 read (oidc.js full; oidc-idp.mjs full; oidc-sso.test.mjs lines 1-60, 690-769; server.js lines 265-282, 370-399, 6895-6910, 14680-14693); fixtures dir listing
**Pattern extraction date:** 2026-11-30
