# Phase 138: Cert-mode `aud` Injection - Research

**Researched:** 2026-12-02
**Domain:** Refactor of `buildClientAssertion` (oidc.js) — inject `aud` as a dependency; entra value moves to a readConfig field; generic-aud test vectors
**Confidence:** HIGH (every claim read from the working tree this session)

## Summary

This is a small, well-scoped pure-function refactor with a golden byte-pin safety net. `buildClientAssertion` (oidc.js:278–300) currently hardcodes the Entra token-endpoint URL as `aud` at :287; the phase turns it into an injected dependency exactly like the existing `now`/`jti` deps. The entra value moves to a `readConfig` field (D-138-1); the generic value (cached discovery `token_endpoint`) is specified (D-138-2) but its wiring is Phase 140 — this phase only needs the seam and the test vectors (D-138-3).

All file:line claims from milestone ARCHITECTURE.md §(c) were re-verified against the working tree and still hold. The refactor is mechanical: one signature change, one claim-line replacement, one call-site addition, one `readConfig` field, one test-helper `aud:` line, plus appended generic vectors. **The critical byte-identity constraint is object key insertion order** — `JSON.stringify` serializes claims in insertion order, so the injected `aud` must occupy the exact claim position (3rd, between `sub` and `iat`) the hardcode occupies today. The committed goldens (GOLDEN_ASSERTION, CERT_GOLDEN segment pins) catch any drift byte-exactly.

**Primary recommendation:** Entra-mode `assertionAud` is *computed* in `readConfig` from `tenantId` (not stored as a literal string); drop the now-dead `tenantId` param from the builder; the generic branch in `exchangeCode`'s cert path reads `token_endpoint` from the already-awaited `ensureDisco()` — but since generic mode cannot even be configured until Phase 139's selector lands, this phase implements the entra side + the injected seam, and Phase 140 adds the `?? token_endpoint` fallback (or explicit branch) when generic cert wiring lands.

## User Constraints (from CONTEXT.md)

### Locked Decisions
- **D-138-1:** Entra hardcode moves to a **`readConfig` config field** (e.g. `assertionAud`, entra mode = current hardcoded Entra token-endpoint URL; generic fills from discovery in Phase 140). Chosen over module constant and over inline at the call site. Mirrors `issuer`/`mode`/`x5tS256` config-field pattern.
- **D-138-2:** Generic mode obtains `aud` from the **cached discovery value** — `ensureDisco()` caches, `exchangeCode` already destructures `token_endpoint` (oidc.js:473); the cached value passes into the builder. No fresh-per-exchange, no config-pinning at first fetch.
- **D-138-3:** Generic-`aud` vectors **extend `test/oidc-assertion.test.mjs`** — reuse the `build()` helper, which gains the explicit `aud:` line.
- **D-138-4:** Golden byte-pins (GOLDEN_ASSERTION, CERT_GOLDEN) pass unchanged; entra injects the current hardcode verbatim.
- **D-138-5:** `aud` injected like `now`/`jti`; pure-function contract (no module-state reads, no env reads); grep-verified no hardcoded entra audience remains in the builder body.
- **D-138-6:** No config-resolution behavior change, no server.js routes, no test-harness changes. Interpretation locked: the `assertionAud` **field addition** rides with the builder refactor as one unit; verified by the unchanged entra test suite.

### the agent's Discretion
- Exact field name (`assertionAud` suggested).
- Entra `aud` computed in readConfig from `tenantId` vs stored literal — **planner's call; byte-pin is arbiter** (research recommends computed — see Architecture Patterns).
- Vector count/shape: one happy-path generic vector (`aud` = mock token_endpoint) is sufficient.

### Deferred Ideas (OUT OF SCOPE)
- Generic cert-mode kid-header/lifetime work (COMPAT-04) — not in v3.18.
- Generic flow wiring (Phase 140), config selector (Phase 139).

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|------------------|
| FLOW-02 | Cert-mode client assertion is provider-agnostic: entra byte-identical, generic audiences the token endpoint | §(c) of milestone ARCHITECTURE.md + verified code map below give the exact signature, call-site, and golden touchpoints |
| VERIFY-01 (cert-vector half) | New test vectors prove generic-`aud` assertion | D-138-3: extend test/oidc-assertion.test.mjs via `build()` helper overrides — verified helper shape at :51–61 |
</phase_requirements>

## Architectural Responsibility Map

| Capability | Primary Tier | Secondary Tier | Rationale |
|------------|-------------|----------------|-----------|
| Assertion claims assembly (`aud`) | API/Backend (oidc.js pure function) | — | `buildClientAssertion` is an exported pure function; all token-crypto lives in oidc.js |
| Entra `aud` value sourcing | API/Backend (oidc.js `readConfig`) | — | Boot-frozen config invariant (WR-02, oidc.js:243–245): server.js never reads env per request; aud is config like `issuer` |
| Generic `aud` sourcing (spec only, wired Phase 140) | API/Backend (oidc.js `exchangeCode`) | — | Reads the `ensureDisco()` cache already awaited at oidc.js:473 — no new state |

## Standard Stack

No new packages. Zero-dependency invariant holds: `node:crypto` + `node:test` only, pinned by `test/dependencies.test.mjs`.

| Tool | Version | Purpose | Verified |
|------|---------|---------|----------|
| node:test runner | repo's Node | test execution | [VERIFIED: package.json:20] — `"test": "node --test --test-concurrency=2 test/*.test.mjs"` |

**Package Legitimacy Audit:** N/A — no external packages installed in this phase.

## Verified Code Map (all read this session)

### `buildClientAssertion` — oidc.js:278–300 [VERIFIED: oidc.js:278-300]

```js
export function buildClientAssertion({ key, cert, clientId, tenantId, now, jti }) {
  ...
  const claims = {
    iss: clientId,
    sub: clientId,
    aud: `https://login.microsoftonline.com/${tenantId}/oauth2/v2.0/token`,   // ← the hardcode, :287
    iat: now,
    exp: now + 600,
    jti,
  };
  const h = Buffer.from(JSON.stringify(header)).toString('base64url');
  const p = Buffer.from(JSON.stringify(claims)).toString('base64url');
  const sig = crypto.sign('sha256', Buffer.from(`${h}.${p}`), { /* PS256 options-object */ }).toString('base64url');
  return `${h}.${p}.${sig}`;
}
```

**Key order is load-bearing:** claims serialize as `iss, sub, aud, iat, exp, jti` (insertion order). The golden payload b64 in GOLDEN_ASSERTION encodes exactly this key order — the refactor must keep `aud` third. Replacing the template literal with a shorthand `aud,` property at the same position preserves bytes.

### Production caller — the only one — oidc.js:496–509 [VERIFIED: oidc.js:496-509]

```js
if (config.mode === 'cert') {
  params.set('client_assertion_type', 'urn:ietf:params:oauth:client-assertion-type:jwt-bearer');
  params.set('client_assertion', buildClientAssertion({
    key: config.clientKey,
    cert: config.clientCert,
    clientId: config.clientId,
    tenantId: config.tenantId,
    now: Math.floor(now() / 1000),
    jti: freshJti(),
  }));
}
```

Grep census [VERIFIED: grep, 4 matches across *.js]: `buildClientAssertion` appears at oidc.js:278 (def), oidc.js:500 (call), test/oidc-assertion.test.mjs (import + helper). No other production callers. `login.microsoftonline.com` hardcodes exist at oidc.js:232 (issuer derivation — **stays**, not this phase) and :287 (the aud — **moves**).

### `readConfig` return object — oidc.js:233–248 [VERIFIED: oidc.js:233-248]

Config object fields today (verbatim): `tenantId, clientId, clientSecret, clientCert, clientKey, x5tS256, issuer, scopes, ssoOnly, trustTenantEmail, mode`. `assertionAud` slots naturally beside `issuer`/`mode`. `tenantId` is destructured at :193 and the null-gate at :195 (`if (!tenantId || !clientId) return null;`) means **entra mode always has a tenantId** — computing the aud URL in readConfig cannot produce `undefined` in entra mode.

### `ensureDisco` — oidc.js:421–428 [VERIFIED: oidc.js:421-428]

```js
async function ensureDisco() {
  if (disco) return disco;
  const doc = await fetchJson(`${config.issuer}/.well-known/openid-configuration`);
  if (doc.issuer !== config.issuer) throw new Error('oidc discovery issuer mismatch');
  if (!doc.jwks_uri || !doc.token_endpoint) throw new Error('oidc discovery document incomplete');
  disco = doc;
  return disco;
}
```

`exchangeCode` already awaits it at :473 and destructures `token_endpoint` — D-138-2's data source exists and requires zero new state.

### Golden touchpoints [VERIFIED: test/oidc-assertion.test.mjs:36-61]

- `GOLDEN_ASSERTION` literal at :38–39 — byte-frozen, **never edited**. Its payload decodes to claims `{ iss: 'test-client-id', sub: 'test-client-id', aud: 'https://login.microsoftonline.com/test-tenant-id/oauth2/v2.0/token', iat: 1764520000, exp: 1764520600, jti: 'fixed-jti-0001' }`.
- `build()` helper at :51–61 — takes `overrides = {}` spread over `{ key: TEST_KEY, cert: TEST_CERT, clientId: 'test-client-id', tenantId: 'test-tenant-id', now: FIXED_NOW, jti: FIXED_JTI }`. The refactor adds `aud: 'https://login.microsoftonline.com/test-tenant-id/oauth2/v2.0/token'` to the base args (this is the ONLY edit to existing test assertions, per ARCHITECTURE.md §c).
- Property tests at :75+ are aud-agnostic (jti diffing, exp pin, PSS negatives) — they inherit the helper's `aud` via `...overrides`; no change.
- Test 1 at :63 (golden byte-compare) is the proof-of-byte-frozen-discipline: if the refactor changed any other byte, it fails.

### CERT_GOLDEN wire pin — test/oidc-byte-pin.test.mjs:140–190 [VERIFIED: test/oidc-byte-pin.test.mjs:140-190]

Boots entra mode via env `{ OIDC_TENANT_ID: 't-1', OIDC_CLIENT_ID: 'cid', OIDC_CLIENT_CERT/KEY, OIDC_ISSUER_OVERRIDE: idp.issuer }` with fixed `nowFn`/`jtiFn` (:140–147). Mock expectation: `assertionAud: 'https://login.microsoftonline.com/t-1/oauth2/v2.0/token'` (:162). **Because the override keeps entra mode and tenantId 't-1', a computed `assertionAud` in readConfig reproduces the exact same aud string — CERT_GOLDEN passes unchanged with zero test edits.** (This file is a test-harness-adjacent file but D-138-6 forbids changing it; no edit is needed.)

Mock harness `verifyClientAssertion` checks `claims.aud !== cfg.assertionAud` at test/helpers/oidc-idp.mjs:52 [VERIFIED: grep] — expectations-only knob, unchanged this phase.

## Architecture Patterns

### Recommended change shape (single diff unit)

```js
// oidc.js readConfig — add to the returned config object (beside issuer/mode):
assertionAud: `https://login.microsoftonline.com/${tenantId}/oauth2/v2.0/token`,

// oidc.js builder — signature + claim line:
export function buildClientAssertion({ key, cert, clientId, aud, now, jti }) {
  ...
  const claims = {
    iss: clientId,
    sub: clientId,
    aud,          // ← same position (3rd). Injected dep, no default, no env read (D-138-5)
    iat: now,
    exp: now + 600,
    jti,
  };

// oidc.js exchangeCode cert branch — inject from config:
  buildClientAssertion({
    key: config.clientKey,
    cert: config.clientCert,
    clientId: config.clientId,
    aud: config.assertionAud,
    now: Math.floor(now() / 1000),
    jti: freshJti(),
  })
```

Note: `tenantId` is dropped from the builder signature (dead param after the change — R-19 dead-param precedent per ARCHITECTURE.md §c). The test helper's `tenantId` line can be removed in the same edit; leaving it is harmless (ignored extra key) but lint-style consistency favors removal.

### Pattern 1: Injected-dep pure function (D-131-8 precedent)
`aud` joins `now`/`jti` as an explicit dep. No default that re-derives the Entra URL — a default silently re-hardcodes (ARCHITECTURE.md anti-pattern). Pure-function contract: no module state, no env reads.

### Pattern 2: Branch-don't-refactor
No per-mode builder, no builder class split, no factory. One signature, one claim line, one call-site token. The entra/generic difference lives entirely at the call site (`config.assertionAud` today; `?? token_endpoint` in Phase 140).

### Pattern 3: Byte-pin first
Goldens exist and are committed green (Phase 131 discipline). The refactor commit must keep GOLDEN_ASSERTION green with only the helper `aud:` line added. Run the assertion suite immediately after the builder edit, before anything else.

### Computed vs literal `assertionAud` — recommendation (discretion area)
**Compute from `tenantId` in readConfig** rather than storing the literal URL:
- Survives a tenant change without a second config value to keep in sync (issuer is already derived from tenantId at :232 — same shape).
- The D-138-1 wording ("set to the current hardcoded Entra token-endpoint URL in entra mode") is satisfied: the field's *value* is that URL; how it's composed is discretion.
- Byte-pin arbiter confirms: both forms produce identical strings for every test fixture (`t-1`, `test-tenant-id`).
- Storing a literal would duplicate `tenantId` inside a string — drift risk when Phase 140 touches the neighborhood.

### Anti-Patterns to Avoid
- **Re-deriving `aud` inside the builder** from `tenantId` "for convenience" — re-hardcodes, breaks D-138-5's grep check.
- **Adding a default value for `aud`** (`aud = \`https://login...\``) — same re-hardcode in disguise.
- **Reordering the claims object** (e.g. alphabetizing or moving `aud` into the destructure-defaults order) — changes JSON.stringify byte output; golden test 1 fails. Keep `aud` exactly between `sub` and `iat`.
- **Changing key order in the `build()` helper base args** in a way that reorders claims — the helper's arg order doesn't affect claim order (the builder's object literal does), but keep the `aud:` override line explicit and visible per D-138-3.
- **Touching GOLDEN_ASSERTION or CERT_GOLDEN literals** — they are byte-frozen contracts; only the helper's base args change.
- **Wiring the generic branch now** — generic mode cannot be configured until Phase 139's selector lands; premature wiring is dead code and violates D-138-6's smallest-blast-radius intent.

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Assertion correctness proof | New verification logic | Existing golden byte-pins + PSS-verify machinery in test/oidc-assertion.test.mjs | Already openssl-corroborated (D-131-9); byte-exact drift detection for free |
| Generic-aud proof | Separate test file/harness | `build({ aud: 'https://idp.example.com/token' })` override vector | D-138-3; the helper already supports overrides |

## Common Pitfalls

### Pitfall 1: JSON key-order drift breaks the golden
**What goes wrong:** Restructuring `claims` (spread, Object.assign, reordered keys) changes serialized bytes; golden test 1 fails.
**Why:** `JSON.stringify` preserves insertion order.
**Avoid:** Replace only the `aud` line with the injected value at the same position. Run `node --test test/oidc-assertion.test.mjs` immediately after the builder edit.
**Warning signs:** any diff to the claims object literal beyond the one line.

### Pitfall 2: Default-parameter re-hardcode
**What goes wrong:** `aud` given a default deriving the Entra URL "for compat" — violates D-138-5's grep check and silently breaks generic mode later.
**Avoid:** No default. Call site always passes it.

### Pitfall 3: Missing the grep verification
**What goes wrong:** Success criterion 3 requires grep-verified absence of the entra audience in the builder body.
**Avoid:** Final grep: `login.microsoftonline.com` should match only oidc.js:232 (issuer derivation, untouched) and readConfig's `assertionAud` computation — never inside `buildClientAssertion` (lines ~278–300).

### Pitfall 4: CERT_GOLDEN env assumptions
**What goes wrong:** Assuming the byte-pin test needs edits "because config changed" — it doesn't; it boots entra mode with tenantId 't-1' via OIDC_ISSUER_OVERRIDE and its aud comes from the (unchanged-value) computed field.
**Avoid:** Zero edits to test/oidc-byte-pin.test.mjs; run it to confirm.

### Pitfall 5: WIKI-01 red noise
**What goes wrong:** Full-suite run shows a known-red wiki test (WIKI-01 accepted red — do not fix).
**Avoid:** Compare failures against suite baseline; only the assertion/byte-pin/config suites matter for this phase.

## Code Examples

### New generic-aud vector (D-138-3, appended to test/oidc-assertion.test.mjs)

```js
test('generic-mode aud: assertion audiences the injected token_endpoint (FLOW-02, VERIFY-01 cert-vector)', () => {
  const jwt = build({ aud: 'https://idp.example.com/token', tenantId: undefined }).split('.');
  const claims = JSON.parse(Buffer.from(jwt[1], 'base64url').toString('utf8'));
  assert.equal(claims.aud, 'https://idp.example.com/token');
  assert.ok(pssVerify(`${jwt[0]}.${jwt[1]}`, jwt[2], fixturePub), 'strict PSS verify holds for the generic vector');
  // optional byte-pin: header segment identical to entra vector (aud is payload-only)
  assert.equal(jwt[0], GOLDEN_ASSERTION.split('.')[0], 'header byte-identical — aud does not touch the header');
});
```

(One happy-path vector suffices per CONTEXT.md discretion; edge cases belong to Phase 140.)

## State of the Art

N/A — internal refactor, no ecosystem movement relevant. RFC 7523 (private_key_jwt) aud=token_endpoint is the spec-correct generic target [ASSUMED: RFC 7523 §2.2 — standard training knowledge, consistent with milestone research; not re-fetched this session].

## Assumptions Log

| # | Claim | Section | Risk if Wrong |
|---|-------|---------|---------------|
| A1 | RFC 7523 aud should be the token endpoint (spec-correctness framing) | Code Examples | Low — aud value is injected; correctness framing only |
| A2 | Phase 140 will pass `aud: config.assertionAud ?? token_endpoint` (or explicit branch) at the same call site | Architecture Patterns | Low — seam shape is what matters; exact Phase-140 expression is that phase's call |

All other claims verified against the working tree this session — no user confirmation needed beyond what CONTEXT.md already locked.

## Open Questions

None blocking. Two discretion items already answered with recommendations (computed `assertionAud`, single generic vector) — planner may adopt or override; byte-pins arbitrate.

## Environment Availability

No external dependencies. Node + repo test script only [VERIFIED: package.json:20]. No environment audit gaps.

## Validation Architecture

### Test Framework
| Property | Value |
|----------|-------|
| Framework | node:test (built-in) |
| Config file | none (repo script) |
| Quick run command | `node --test test/oidc-assertion.test.mjs` |
| Full suite command | `npm test` (minus known-red WIKI-01) |

### Phase Requirements → Test Map
| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| FLOW-02 (entra byte-identity) | GOLDEN_ASSERTION + CERT_GOLDEN unchanged | byte-pin | `node --test test/oidc-assertion.test.mjs test/oidc-byte-pin.test.mjs` | ✅ |
| FLOW-02 (generic aud) | assertion audiences injected token_endpoint | unit | same file, new vector | ❌ Wave 0 (D-138-3 task) |
| FLOW-02 (grep criterion) | no entra hardcode in builder | grep check | manual/verify step in plan | n/a |

### Sampling Rate
- Per task commit: `node --test test/oidc-assertion.test.mjs test/oidc-byte-pin.test.mjs test/oidc-sso.test.mjs test/oidc-config.test.mjs`
- Phase gate: full `npm test` (WIKI-01 expected red)

### Wave 0 Gaps
- None — existing infrastructure covers everything; the only new artifact is the generic-aud vector inside the existing suite.

## Security Domain

- No new auth surface; refactor only. Error/throw paths unchanged (builder throws propagate — D-131-12/17 house rule).
- V5 input validation: `aud` is a boot-frozen config-derived string, not user input — no new validation surface.
- V6 crypto: PS256 OPTIONS-OBJECT signing untouched; golden vectors pin it.
- Zero-dependency invariant: no new imports.

## Sources

### Primary (HIGH confidence)
- Working-tree reads this session: oidc.js:185–254, 270–319, 415–434, 460–514; test/oidc-assertion.test.mjs:1–100; test/oidc-byte-pin.test.mjs:140–190; package.json:20; grep censuses (`buildClientAssertion`, `login.microsoftonline.com`, `CERT_GOLDEN|assertionAud`)
- .planning/research/ARCHITECTURE.md §(c) (milestone research — line numbers re-verified, all hold)
- .planning/phases/138-cert-mode-aud-injection/138-CONTEXT.md (locked decisions)

## Metadata

**Confidence breakdown:**
- Code map: HIGH — every file:line read this session
- Change shape: HIGH — mechanical, golden-protected
- Generic-mode spec: HIGH for this phase's scope (vector only); the Phase-140 wiring expression is ASSUMED (A2)

**Research date:** 2026-12-02
**Valid until:** 2027-01-01 (stable internal code)
