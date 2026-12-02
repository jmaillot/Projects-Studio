# Phase 139: Dual-Selector Config (`readConfig`) - Pattern Map

**Mapped:** 2026-12-02
**Files analyzed:** 2 modified (`oidc.js`, `test/oidc-config.test.mjs`)
**Analogs found:** 2 / 2 (this is an extension phase — the analogs are the same files being modified, i.e. their existing house patterns)

## File Classification

| New/Modified File | Role | Data Flow | Closest Analog | Match Quality |
|-------------------|------|-----------|----------------|---------------|
| `oidc.js` → `validateIssuerUrl(raw)` (NEW pure helper) | utility (validation) | transform (string → validated string or throw) | `validateCertPair` in `oidc.js:142–189` | exact (pure boot-validator with fixed throw prefix) |
| `oidc.js` → `readConfig` selector block (MODIFY :191–253) | config resolver | request-response (env → config object or null/throw) | `readConfig` itself :191–253 (D-130 resolver lineage) | exact |
| `oidc.js` → `createOidc` log emit (MODIFY :412) | config resolver seam | event-driven (side-effect log) | existing emit at `oidc.js:409–412` | exact (template extension only) |
| `oidc.js` → `exchangeCode` cert-branch guard (MODIFY :502–514) | service (token exchange) | request-response (fail-closed guard) | `if (config.mode === 'cert')` block :502–515 | exact (guard inserted before `buildClientAssertion`) |
| `test/oidc-config.test.mjs` (EXTEND — new vectors T1–T15, update 2 deepEqual assertions) | test | batch (rule-table vectors) | existing config-test structure (`BASE`/`configOf`/`sinkLines`, `CERT_REFUSALS` table :212–228) | exact |

All analog paths verified git-tracked (`git ls-files` non-empty for `oidc.js`, `test/oidc-config.test.mjs`, `test/oidc-sso.test.mjs`). No server.js changes (D-139-8).

## Pattern Assignments

### `validateIssuerUrl(raw)` — new pure helper in `oidc.js`

**Analog:** `validateCertPair` (`oidc.js:142–189`) — the established "pure boot validator with a fixed throw-prefix family" precedent.

**Imports pattern** (oidc.js:68–71 — no new imports needed; `node:URL` is a global, no `node:url` import required):
```js
import crypto from 'node:crypto';
import fs from 'node:fs';
```

**Fixed-prefix const precedent** (oidc.js:73–76):
```js
/* D-131-31: the cert boot-refusal prefix family — every cert pipeline
   failure throws with this fixed prefix (extends the 130 named-reason
   throw style: `oidc: ambiguous config — …`). */
const CERT_PREFIX = 'oidc: cert config — ';
```
→ **Copy:** introduce a parallel `const ISSUER_PREFIX = 'oidc: issuer config — ';` (or inline the prefix; planner's call) with a matching D-139 decision-comment block above the helper.

**Parse-then-validate, named-reason-on-parse-failure pattern** (oidc.js:151–156):
```js
let cert;
try {
  cert = new crypto.X509Certificate(certPem);
} catch {
  throw new Error(`${CERT_PREFIX}certificate PEM is not a parseable X.509 certificate (D-131-4)`);
}
```
→ **Copy:** wrap `new URL(raw)` in try/catch and convert the raw `Invalid URL` into the named scheme reason (research Pattern 1, vector T9).

**Ordered guard-clause rule pipeline** (oidc.js:157–188): each rule is one `if (...) throw new Error(`${PREFIX}<named reason> (D-131-x)`);` — sequential, fail-closed, no early-return return-value games. `validateIssuerUrl` mirrors this: parse → scheme (with loopback carve-out) → query → fragment → trailing slash (raw-string suffix, `/\/{2,}$/`) → return trimmed raw **verbatim** (never `u.href`).

**Placement:** immediately above `readConfig` (below `validateCertPair`, ~line 190), mirroring how `validateCertPair` sits directly above its consumer.

---

### `readConfig` selector block — modify `oidc.js:191–253`

**Analog:** the function's own D-130 lineage, in-file.

**Pinned evaluation order** (oidc.js:191–195) — the selector block inserts AFTER the null gate, never before (research Pitfall 7, draft §3 order: gate → clientId → ambiguity → issuer shape):
```js
function readConfig(env) {
  if (!flag(env.OIDC_ENABLED)) return null;
  const tenantId = text(env.OIDC_TENANT_ID);
  const clientId = text(env.OIDC_CLIENT_ID);
  if (!tenantId || !clientId) return null;   // D-130-2: null before any credential check
```
⚠️ Note the selector changes this gate's shape: generic mode has no `tenantId`, so `!tenantId` alone no longer means "SSO off" — the null path becomes `!clientId || (!tenantId && !issuerRaw)`. Existing ambiguity-throw style to copy (oidc.js:217–222):
```js
if (hasSecret && hasCert) {
  throw new Error('oidc: ambiguous config — OIDC_CLIENT_SECRET and OIDC_CLIENT_CERT both set; exactly one credential mode allowed');
}
```
→ **Copy verbatim style** for the dual-selector throw: `oidc: ambiguous config — OIDC_ISSUER_URL and OIDC_TENANT_ID both set; exactly one IdP selector allowed` — var names only, never values (D-139-10).

**Presence-judging pattern** (oidc.js:202–216): `credSources` uses trim-then-judge presence (`String(env[X] ?? '').trim()`), booleans derived via `Boolean(...)` — the selector uses the same semantics via the existing `text()` helper (oidc.js:86: `const text = value => String(value ?? '').trim()`). Note `text()` returns `''`, never null — generic mode must set `tenantId: null` explicitly (research Pitfall 8, plan-time pick #2).

**Derived-enum ternary precedent** (oidc.js:223): `const mode = hasSecret ? 'secret' : hasCert ? 'cert' : 'pkce';` → **Copy:** `const idp = hasIssuer ? 'generic' : hasTenant ? 'entra' : null;`. ⚠️ Do NOT name the config field `mode` — `config.mode` is the credential enum (`pkce|secret|cert`); the new field is `idp` (matches the log's `idp=` key). Internal routing variable may be `idpMode`.

**Config-object assembly** (oidc.js:233–252): the return literal is where per-idp field assembly happens — `issuer` (:232), `assertionAud` (:244, entra formula untouched per D-139-7), `trustTenantEmail` (:250, forced `false` when `idp === 'generic'`), `mode` (:251). New `idp` field goes alongside; `assertionAud: idp === 'entra' ? <existing :244 formula> : undefined`.

**Issuer derivation seam** (oidc.js:232):
```js
const issuer = text(env.OIDC_ISSUER_OVERRIDE) || `https://login.microsoftonline.com/${tenantId}/v2.0`;
```
→ entra branch keeps this **byte-identical** (D-139-7); generic branch becomes `validateIssuerUrl(issuerRaw)` returning trimmed raw verbatim. `OIDC_ISSUER_OVERRIDE` ignored (not deleted) in generic mode this phase (plan-time pick #5).

---

### `createOidc` boot-log extension — modify `oidc.js:409–412`

**Analog:** the existing emit itself (exact template extension, no new pattern).

```js
/* D-130-9: exactly one fixed-format line at resolver completion, only
   for an enabled (non-null) config. Template over the mode enum ONLY —
   never credential content. Sink absent → emission is skipped. */
if (typeof log === 'function') log(`oidc: mode=${config.mode}`);
```
→ **Copy:** append ` idp=${config.idp}` to the template only — `mode=` keeps its credential meaning, `idp=` is the selector enum. Never on failure paths (null config returns at :390–407 before any log — already correct, no change). Enum-only values; no URL/credential content ever (D-130-9 contract + D-139-3).

**Test collision (research Pitfall 2):** `test/oidc-config.test.mjs:303–311` pins the template exactly:
```js
test('an enabled config emits exactly one `oidc: mode=<derived>` line through the injected sink', () => {
  const { lines } = sinkLines({ OIDC_CLIENT_SECRET: 'sec' });
  assert.deepEqual(lines, ['oidc: mode=secret']);
});

test('the pkce config emits exactly `oidc: mode=pkce`', () => {
  const { lines } = sinkLines({});
  assert.deepEqual(lines, ['oidc: mode=pkce']);
});
```
→ These two `deepEqual` assertions MUST be updated (BASE uses `OIDC_TENANT_ID: 't-1'`, so default idp is **entra** for both): `['oidc: mode=secret idp=entra']` / `['oidc: mode=pkce idp=entra']` **in the same commit** as the template change. (An earlier revision of this line said `idp=generic` for the pkce assertion — that was stale; the plan's T13 `idp=entra` is correct.) D-139-7's "entra tests unchanged" covers `test/oidc-sso.test.mjs` + `test/oidc-byte-pin.test.mjs` goldens only — not these two assertions.

---

### `exchangeCode` cert-branch guard — modify `oidc.js:502–514`

**Analog:** the cert branch itself; the guard sits at its top, before `buildClientAssertion`.

```js
if (config.mode === 'cert') {
  params.set('client_assertion_type', 'urn:ietf:params:oauth:client-assertion-type:jwt-bearer');
  params.set(
    'client_assertion',
    buildClientAssertion({
      key: config.clientKey,
      cert: config.clientCert,
      clientId: config.clientId,
      aud: config.assertionAud,   // ← undefined in generic mode (D-139-4)
      ...
```
→ **Copy:** insert the named-reason guard as the FIRST statement inside the `if (config.mode === 'cert')` block, before `buildClientAssertion`:
```js
if (config.mode === 'cert' && config.idp === 'generic') {
  throw new Error('oidc: cert config — client-assertion exchange unavailable in generic idp mode — discovery aud wiring lands in Phase 140');
}
```
(Guard must not read `config.assertionAud === undefined` — pin on the `idp` enum, fail-closed, exchange-time refusal per locked D-139-4 wording; do NOT substitute a boot-throw.)

---

### `test/oidc-config.test.mjs` — extend with rule-table vectors

**Analog:** the file's own structure (owns readConfig tests; 47 tests green at HEAD).

**Scaffolding to reuse verbatim** (test/oidc-config.test.mjs:52–65):
```js
const BASE = { OIDC_ENABLED: 'true', OIDC_TENANT_ID: 't-1', OIDC_CLIENT_ID: 'cid' };

function configOf(env) {
  const oidc = createOidc({ ...BASE, ...env });
  return oidc.enabled ? oidc.config : null;
}

function sinkLines(env) {
  const lines = [];
  const oidc = createOidc({ ...BASE, ...env }, { log: msg => lines.push(msg) });
  return { oidc, lines };
}
```
Note: for generic vectors, spread `{ ...BASE, OIDC_TENANT_ID: undefined, OIDC_ISSUER_URL: '…' }` (or build a `GENERIC_BASE`) — plain delete of `OIDC_TENANT_ID` from BASE via object spread override to `undefined` works with `?? ''` in `text()`.

**Data-literal refusal-table pattern** (test/oidc-config.test.mjs:212–228) — the closest analog for the issuer rule-table vectors (T1–T10):
```js
const CERT_REFUSALS = [
  ['mismatched pair (wrong key vs fixture cert)', { OIDC_CLIENT_CERT: TEST_CERT, OIDC_CLIENT_KEY: WRONG_KEY }, /not a matching pair/],
  ['EC key', { OIDC_CLIENT_CERT: TEST_CERT, OIDC_CLIENT_KEY: EC_KEY }, /only RSA is supported/],
  ...
];

for (const [label, env, reason] of CERT_REFUSALS) {
  test(`refusal: ${label} boot-throws with a named reason (D-131-1..4)`, () => {
    assert.throws(
      () => createOidc({ ...BASE, ...env }),
      err => err instanceof Error && reason.test(err.message),
    );
  });
}
```
→ **Copy:** an `ISSUER_REFUSALS` table in the same shape: `[label, { OIDC_TENANT_ID: undefined, OIDC_ISSUER_URL: <vector> }, /named-reason-regex/]` covering T1/T3/T5/T6/T8/T9, plus explicit `test(...)` blocks for the boot-success vectors (T2/T4/T7/T10/T11) using `configOf`.

**Throw-prefix docs-style pin** (test/oidc-config.test.mjs:241–251) — copy for the issuer family:
```js
test('docs-style pin: EVERY cert refusal message carries the fixed `oidc: cert config — ` prefix (D-131-31)', () => {
  ...
  assert.match(err.message, /^oidc: cert config — /, `prefix missing for: ${err.message}`);
```
→ Add the `oidc: issuer config — ` prefix pin over all issuer-shape vectors.

**Disabled/partial emits-nothing pattern** (test/oidc-config.test.mjs:313–324) — copy for T10 (neither selector → no log line, `oidc.enabled === false`).

**Imports** (test/oidc-config.test.mjs:14–20):
```js
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createOidc } from '../oidc.js';
```
No new imports needed for the new vectors.

## Shared Patterns

### Named-reason, value-free boot throws
**Source:** `oidc.js:99, 211, 218, 221` (var names only, never values) + fixed-prefix consts (:76)
**Apply to:** all new throws (`validateIssuerUrl`, dual-selector ambiguity, cert-branch guard). Format: `oidc: <family> config — <var/rule named> (<decision id>)`. D-139-10 rules out quoting the issuer value even though draft §3's example does.

### Fail-closed boot-time refusal
**Source:** `oidc.js:127–141` header comment (readConfig runs at server.js module scope — a throw IS the boot exit before `listen()`)
**Apply to:** selector + issuer-shape throws. Exchange-time failures (cert-branch guard) are the only non-boot refusal, and still fail closed.

### Enum-only logging
**Source:** `oidc.js:409–412` (D-130-9 comment block)
**Apply to:** the extended log line — enums only (`mode=` credential enum, `idp=` selector enum), once, only on enabled-config success.

### Raw-string adjudication, URL-object inspection only
**Source:** research Pattern 1 probe table (no in-codebase precedent — new pattern for this phase, stdlib `URL`)
**Apply to:** `validateIssuerUrl` — trailing-slash/verbatim decisions on the raw trimmed string; scheme/query/fragment/loopback via `new URL()` (`u.search !== ''`, `u.hash !== ''`, `u.hostname === '127.0.0.1' || u.hostname === '[::1]'` — brackets retained, port stripped). Rule order: parse → scheme → loopback carve-out → query → fragment → trailing slash (Pitfall 4).

### Test vectors appended to the file that owns the surface
**Source:** `test/oidc-config.test.mjs` (D-138-3 precedent)
**Apply to:** all T1–T15 vectors; regression scope = `test/oidc-sso.test.mjs` + `test/oidc-byte-pin.test.mjs` unchanged green.

## No Analog Found

| File | Role | Data Flow | Reason |
|------|------|-----------|--------|
| — (none) | | | Every touched surface has an in-file analog; no new files, no new patterns outside stdlib `URL` (covered by research Pattern 1 probe table) |

## Metadata

**Analog search scope:** `oidc.js`, `test/oidc-config.test.mjs`, `test/oidc-sso.test.mjs` (tracked check only), repo root
**Files scanned:** 3
**Pattern extraction date:** 2026-12-02
