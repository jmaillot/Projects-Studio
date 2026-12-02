# Phase 139: Dual-Selector Config (`readConfig`) - Research

**Researched:** 2026-12-02
**Domain:** Zero-dependency Node.js config validation — dual IdP-selector boot resolution in `oidc.js`
**Confidence:** HIGH (all claims below verified by direct reads/probes this session unless tagged otherwise)

## Summary

Phase 139 extends `readConfig` (oidc.js:191–253) with a dual IdP selector (`OIDC_ISSUER_URL` → generic, `OIDC_TENANT_ID` → entra), a pure `validateIssuerUrl(raw)` helper enforcing the §9-1 issuer-shape rule table with named-reason throws, an extended boot-log line, and a fail-closed cert-branch guard for the not-yet-wired generic `assertionAud`. No new dependencies — this is pure `node:URL` string/parsing work plus `node:test` vectors.

The single most dangerous technical trap is **`node:URL` normalization**: `new URL('https://idp.example.com')` and `new URL('https://idp.example.com/')` are indistinguishable once parsed (both get `pathname === '/'`), and `new URL()` lowercases the host. Trailing-slash counting and verbatim-issuer storage **must operate on the raw trimmed string**; the URL object is only good for scheme/query/fragment/loopback inspection. Two other findings need planner attention: (1) the existing log-line tests in `test/oidc-config.test.mjs` pin the boot log with `assert.deepEqual(lines, ['oidc: mode=pkce'])` — extending the template to `idp=` **must** update those two config-file assertions, and D-139-7's "entra tests unchanged" must be scoped to NOT cover them; (2) draft §3 rule 4's example throw quotes the offending issuer value, which conflicts with the house enum-only invariant — recommended resolution: value-free throws.

**Primary recommendation:** Selector + rule table first (mode-agnostic), one `idp` field on the config object, `validateIssuerUrl` operating on the raw trimmed string with `node:URL` used only for inspection, log template `oidc: mode=<mode> idp=<idp>` with the two config-test deepEqual assertions updated in the same commit.

<user_constraints>

## User Constraints (from CONTEXT.md)

### Locked Decisions
- **D-139-1:** readConfig organized as **rule table + mode flag**: mode-agnostic checks first (ambiguity, no-oracle, issuer shape), then a single `mode` variable routes entra/generic field assembly on one config object.
- **D-139-2:** **Pure `validateIssuerUrl(raw)` helper** near readConfig; throw-string vocabulary in one place; Phase 140 reuses it for discovery byte-compare.
- **D-139-3:** `oidc: mode=<mode> idp=entra|generic` emitted **once at config resolve** via the existing log sink; never on failure paths; enum-only values.
- **D-139-4:** Generic-mode `assertionAud` stays **undefined in 139**, with a **named-reason guard in the cert branch** throwing if a cert exchange is attempted before 140 wires the discovery fill. Fail-closed.
- **D-139-5:** Selector semantics frozen: `OIDC_ISSUER_URL` → generic, `OIDC_TENANT_ID` → entra, both → ambiguity throw, neither → SSO off. Generic requires `OIDC_CLIENT_ID`.
- **D-139-6:** Issuer rules verbatim (draft §9-1 as amended): `https://` required; path allowed; query/fragment refused; exactly one trailing slash accepted (Auth0 verbatim); loopback `http://127.0.0.1[:port]` / `[::1]` carve-out (still no path/query); no other normalization; violations boot-throw with named reason.
- **D-139-7:** Existing entra behavior byte-identical: entra test suite passes unchanged; entra `assertionAud`/issuer derivations untouched.
- **D-139-8:** No server.js changes; callback policy, `OIDC_TRUST_TENANT_EMAIL` entra-only scoping and `OIDC_ISSUER_OVERRIDE` deletion are Phase 140.

### the agent's Discretion
- Exact helper/`mode` variable naming (suggested: `validateIssuerUrl`; enum matches boot log).
- Rule table as data literal vs ordered guard clauses — must be enumerable as a table in tests.
- Whether boot log emits when SSO off (recommendation: emit nothing when SSO off).
- Test placement: extend `test/oidc-config.test.mjs` (owns readConfig tests today).

### Deferred Ideas (OUT OF SCOPE)
- Generic callback policy, `OIDC_TRUST_TENANT_EMAIL` scoping, `OIDC_ISSUER_OVERRIDE` deletion + mock migration — Phase 140.
- Discovery-issuer byte-compare reuse of `validateIssuerUrl` — Phase 140.
- `.env.example` dual-selector block + operator docs — Phase 141.
</user_constraints>

<phase_requirements>

## Phase Requirements

| ID | Description | Research Support |
|----|-------------|------------------|
| CONFIG-01 | Generic SSO via `OIDC_ISSUER_URL` + `OIDC_CLIENT_ID` (+ `OIDC_ENABLED=true`), no Entra vars | Selector block in readConfig; verified `text()`/`flag()` helpers (oidc.js:86, :95) give trim-then-judge presence semantics |
| CONFIG-02 | Fail-closed issuer validation: https required (loopback carve-out), path allowed, query/fragment refused, ≤1 trailing slash; named-reason boot throws | `validateIssuerUrl(raw)` design + verified `node:URL` primitives and normalization traps (below) |
| CONFIG-03 | Both selectors → ambiguity throw; neither → SSO off | Rule 3/7 of draft §3 table verbatim; mirrors D-130-6 throw style already in readConfig (:211–222) |
| CONFIG-04 | Enum-only boot log `oidc: mode=<mode> idp=entra|generic` | Verified existing emit seam (oidc.js:409–412); template extension; log-line test collision identified |
| VERIFY-01 | Full rule-table test coverage in config tests | `test/oidc-config.test.mjs` structure (47 tests, all green at HEAD), env scaffolding helpers `BASE`/`configOf`/`sinkLines` reusable verbatim |

</phase_requirements>

## Architectural Responsibility Map

| Capability | Primary Tier | Secondary Tier | Rationale |
|------------|-------------|----------------|-----------|
| IdP selector resolution | API/Backend (`oidc.js` readConfig) | — | Boot-time env resolution, server.js only consumes the resolved object (D-139-8) |
| Issuer shape validation | API/Backend (`oidc.js` pure helper) | — | Pure function, no I/O; reusable by Phase 140 discovery check |
| Boot log emission | API/Backend (`oidc.js` createOidc seam) | — | Existing sink injection at oidc.js:412; server.js passes `logInfo` |
| Cert-mode generic guard | API/Backend (`oidc.js` exchangeCode cert branch) | — | Locked at the buildClientAssertion call site (oidc.js:502–514) |

## Standard Stack

No new packages. **Package Legitimacy Audit: N/A — zero-dependency invariant, nothing installed.** Stack is entirely `node:url`, `node:test`, `node:assert/strict` — all already in use in `oidc.js` and the config test file.

## Architecture Patterns

### System Architecture Diagram

```
operator env vars
        │
        ▼
createOidc(env, {log})                    [oidc.js:387]
        │
        ▼
readConfig(env)                           [oidc.js:191]
  1. OIDC_ENABLED gate ──falsy──▶ null (SSO off, no log)
  2. selector rule table (mode-agnostic):
     ├─ OIDC_CLIENT_ID missing ──▶ null (no-oracle)
     ├─ ISSUER_URL + TENANT_ID ──▶ THROW ambiguity (named reason)
     ├─ ISSUER_URL set ──▶ validateIssuerUrl(raw) ──invalid──▶ THROW (named reason)
     │                      └─valid──▶ idp='generic', issuer=raw verbatim
     └─ only TENANT_ID ──▶ idp='entra', issuer derived :232 (untouched)
  3. credential judging secret/cert/pkce (unchanged, :202–230)
  4. field assembly per idp:
     ├─ entra: assertionAud=token endpoint :244, trustTenantEmail as today
     └─ generic: assertionAud=undefined, cert-mode ──▶ exchange-time guard
        ▼
log sink: `oidc: mode=<mode> idp=<idp>`   [oidc.js:412 — extend template]
        ▼
config object ──▶ server.js (read-only consumer, unchanged)
```

Failure paths (throws) never reach the log — the named reason is the throw message itself.

### Recommended Structure (within oidc.js only)

```
oidc.js
├── const text/flag helpers        (:86, :95 — reuse as-is)
├── const CERT_PREFIX              (:76 — throw-prefix precedent)
├── function validateIssuerUrl(raw)   ← NEW, pure, above readConfig
├── function readConfig(env)          ← selector block inserted after clientId check
└── export function createOidc        ← log template extension :412 only
```

### Pattern 1: Raw-string validation, URL-object inspection (CRITICAL)

**What:** Parse with `new URL(raw)` for scheme/query/fragment/loopback checks, but never derive the stored issuer from the URL object.
**Why (verified by probe, Node v24.21.0):**

```js
// Source: local probe this session
new URL('https://idp.example.com').pathname   // '/'  ← URL NORMALIZES empty path
new URL('https://idp.example.com/').pathname  // '/'  ← indistinguishable from above
new URL('HTTP://IDP.EXAMPLE.COM').host        // 'idp.example.com' ← host lowercased
new URL('login.example.com')                  // THROWS Invalid URL (schemeless caught by parser)
new URL('https://idp.example.com?a=b').search // '?a=b'  (u.search !== '' detects query)
new URL('https://idp.example.com#f').hash     // '#f'    (u.hash !== '' detects fragment)
new URL('http://[::1]:9000').hostname         // '[::1]' ← brackets RETAINED, port stripped
new URL('https://idp.example.com/%2e%2e/')    // pathname NOT dot-segment-normalized by WHATWG parser
```

Consequences for `validateIssuerUrl`:
- **Trailing-slash counting must run on the raw trimmed string**: exactly one = `/\/$/.test(raw) && !/\/\/$/.test(raw)`; more-than-one violation = `/\/{2,}$/.test(raw)`.
- **Stored issuer = trimmed raw verbatim** (draft §3 rule 5: "trimmed value verbatim, never normalized"). `u.href`/`u.toString()` would lowercase host and re-encode — forbidden.
- **Loopback detection**: `u.protocol === 'http:' && (u.hostname === '127.0.0.1' || u.hostname === '[::1]')` — `[VERIFIED: oidc.js n/a; probe above]` hostname keeps brackets and strips port, so both loopback forms match without port enumeration. `http://localhost:8080` is NOT in the carve-out (ruling says 127.0.0.1 / [::1] explicitly) — expect a `localhost` refusal vector or an explicit test pinning it [ASSUMED — planner/user pick].
- **Scheme check before/with parse**: `new URL` throws on schemeless input — wrap in try/catch and convert to the named `missing https:// scheme` reason rather than letting a raw `Invalid URL` escape.

### Pattern 2: Named-reason throw prefix family

Existing vocabulary: `oidc: ambiguous config — …` (oidc.js:211, 218, 221) and `oidc: cert config — ` fixed prefix (oidc.js:76, pinned by a docs-style test at test/oidc-config.test.mjs:241). The issuer throws should follow with a parallel fixed prefix, e.g. `oidc: issuer config — ` + rule name. Note the draft §3 example includes the value (`OIDC_ISSUER_URL='login.example.com'`), but the house invariant and roadmap criterion 4 say enum-only, and the existing ambiguity throws name **vars, never values**. **Recommendation: value-free throws** — name the var and the violated rule, quote nothing. Flag for planner: the draft example's value quoting is a doc artifact; making throws value-free keeps the throw-string vocabulary consistent and leak-proof (issuer URLs are not credentials, but a value-free rule costs nothing and matches D-130-6 style). [VERIFIED: oidc.js:211–222 — no value quoting in any existing throw; VERIFIED: docs/draft-sso-generic-idp.md:42 — draft example does quote; conflict resolved by recommendation]

### Pattern 3: Exchange-time fail-closed guard (D-139-4)

The cert branch in `exchangeCode` (oidc.js:502–514) calls `buildClientAssertion({ … aud: config.assertionAud … })`. In generic mode `assertionAud` is `undefined`; signing with `aud: undefined` would produce a garbage-but-valid JWT. The guard must sit **before** the `buildClientAssertion` call, inside the `if (config.mode === 'cert')` block, throwing a named reason (e.g. `oidc: cert exchange unavailable in generic idp mode — discovery aud wiring lands in Phase 140`). It is an exchange-time refusal, not a boot throw — D-139-4's locked wording places it "in the cert branch". Alternative (boot-throw when `idp==='generic' && mode==='cert'`) would be more fail-closed but contradicts the locked decision — do not substitute it without the user.

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| URL parsing (scheme/query/fragment/host) | regex scheme sniffing | `new URL()` (WHATWG, Node built-in) | parser catches schemeless/garbage input, exposes `.search`/`.hash`/`.hostname` reliably |
| Trailing-slash / verbatim handling | `new URL(...).href` roundtrip | raw-string suffix checks | URL normalizes path + lowercases host (probe above) |
| Env truthiness/trim | ad-hoc checks | existing `text()` (oidc.js:86) / `flag()` (:95) | trim-then-judge is the pinned D-130-4 semantics; one parser |
| Throw vocabulary | ad-hoc strings per rule | `validateIssuerUrl` single home (D-139-2) | Phase 140 reuses the helper for discovery byte-compare |

**Key insight:** the entire phase is config-string adjudication; every primitive needed exists in Node stdlib or the module itself.

## Runtime State Inventory

Not a rename/migration phase — no runtime state changes. **Stored data:** none (config is resolved from env at boot, never persisted). **Live service config:** none. **OS-registered state:** none. **Secrets/env vars:** no key renames; `OIDC_ISSUER_URL` is a new var, `OIDC_ISSUER_OVERRIDE` survives untouched until 140 (D-139-8; verified usages: oidc.js:46/:232, server.js:45, test/oidc-sso.test.mjs ×11, test/oidc-byte-pin.test.mjs ×3, test/helpers/oidc-idp.mjs — all stay as-is this phase). **Build artifacts:** none.

## Common Pitfalls

### Pitfall 1: `node:URL` normalization corrupts the trailing-slash and verbatim rules
**What goes wrong:** validating `pathname` or storing `u.href` silently accepts `https://x//` (normalized path is `/` in the parsed object only for single-vs-empty — but `//` suffix on raw string is the detectable form) or lowercases/encodes the stored issuer.
**Why:** WHATWG URL normalizes empty path to `/`, lowercases host, percent-encodes.
**Avoid:** all suffix and verbatim decisions on the raw trimmed string (Pattern 1). **Warning signs:** a test where `https://idp.example.com` (no slash) boots in generic mode when it should be refused, or `HTTP://IDP` appearing verbatim in config.

### Pitfall 2: The log-line tests pin the template exactly
**What goes wrong:** extending the template at oidc.js:412 to `idp=` breaks `assert.deepEqual(lines, ['oidc: mode=secret'])` and `['oidc: mode=pkce']` (test/oidc-config.test.mjs:303–311).
**Why:** those tests deepEqual the full line.
**Avoid:** scope D-139-7's "entra tests unchanged" to `test/oidc-sso.test.mjs` + `test/oidc-byte-pin.test.mjs` goldens only; updating the two deepEqual assertions **inside the config test file is in-scope for this phase** (it is the file the new vectors go into). Do NOT change the template semantics — only append ` idp=<idp>`; `mode=` keeps its credential-mode meaning (`pkce|secret|cert`), `idp=` is the new selector enum (`entra|generic`). [VERIFIED: oidc.js:412, test/oidc-config.test.mjs:301–311, draft §3 line 62 — template reads `mode=secret idp=entra|generic`, i.e. both fields coexist]

### Pitfall 3: `mode` name collision
**What goes wrong:** D-139-1's "single `mode` variable" collides with the existing `config.mode` = credential mode (`secret|cert|pkce`, oidc.js:223).
**Avoid:** name the config field `idp` (matches the log's `idp=` key); the internal routing variable can be anything (`idpMode`). Discretion area, but `idp` on the object is the only name consistent with CONFIG-04's template.

### Pitfall 4: Query/fragment smuggling via `?`/`#` in the raw string
**What goes wrong:** checking only `pathname` misses `?a=b`/`#f` — but also, a URL like `https://x/?a=b` has empty path + query. Detect via `u.search !== '' || u.hash !== ''` on the parsed object. Trailing-slash suffix checks on the raw string must run **after** query/fragment refusal, or a trailing-slash count on `…x/?a=b` misfires.
**Avoid:** rule order: parse → scheme → loopback-carve-out (http) → query → fragment → trailing slash (raw) → verbatim accept.

### Pitfall 5: Loopback carve-out scope creep
**What goes wrong:** accepting `http://localhost` or any-port http hosts because "dev mode".
**Why:** the ruling is byte-specific: `http://127.0.0.1[:port]` and `http://[::1][:port]` only, and even for loopback "still no path/query" (D-139-6).
**Avoid:** hostname equality against exactly the two literals; carve-out only relaxes **scheme**, never path/query/fragment/trailing-slash rules. Verify `u.hostname === '[::1]'` bracket retention (verified by probe).

### Pitfall 6: Generic-mode `trustTenantEmail` leak-through
**What goes wrong:** generic config copies `flag(env.OIDC_TRUST_TENANT_EMAIL)`; if true, server.js's entra tid-linking policy activates against a non-Entra token without any server.js change.
**Avoid (recommendation, plan-time pick):** force `trustTenantEmail: false` on the config object when `idp === 'generic'` — pure config-level change, no server.js edit (D-139-8 holds), fail-closed, and Phase 140's COMPAT-02 "ignored with a boot note" then only adds the note. STATE.md already lists "force-false vs refuse" as a Phase 139 plan-time pick — this research recommends force-false.

### Pitfall 7: Ambiguity throw ordering vs no-oracle
**What goes wrong:** checking selectors before `OIDC_CLIENT_ID` presence changes D-130-2 null-first semantics (e.g. both selectors + no clientId would throw instead of returning null).
**Avoid:** the draft §3 table pins evaluation order: gate (1) → clientId (2) → selector ambiguity (3) → issuer shape (4). The rule table in readConfig must insert **after** the existing null checks (oidc.js:192–195).

### Pitfall 8: `text()` returns `''`, never null/undefined
**What goes wrong:** config-echo assertions expecting `tenantId: null` in generic mode fail because `text(env.OIDC_TENANT_ID)` is `''`. [VERIFIED: oidc.js:86 — `const text = value => String(value ?? '').trim()`]
**Avoid (plan-time pick):** set `tenantId: null` explicitly in generic-mode field assembly (explicit absence beats empty string in the echo); or keep `''` — pick one and pin it in the rule-table vectors. STATE.md flags this pick.

## Code Examples

### Selector block insertion point (readConfig, after oidc.js:195)

```js
// Source: oidc.js:191-253 (current), draft §3 decision table
function readConfig(env) {
  if (!flag(env.OIDC_ENABLED)) return null;
  const tenantIdRaw = text(env.OIDC_TENANT_ID);
  const clientId = text(env.OIDC_CLIENT_ID);
  if (!clientId) return null;                       // D-130-2: null before any credential check
  /* Dual selector (Phase 139, D-139-5/6): mode-agnostic rule table first. */
  const issuerRaw = text(env.OIDC_ISSUER_URL);
  const hasTenant = Boolean(tenantIdRaw);
  const hasIssuer = Boolean(issuerRaw);
  if (hasIssuer && hasTenant) {
    throw new Error('oidc: ambiguous config — OIDC_ISSUER_URL and OIDC_TENANT_ID both set; exactly one IdP selector allowed');
  }
  const idp = hasIssuer ? 'generic' : hasTenant ? 'entra' : null;
  if (!idp) return null;                            // neither selector → SSO off (no-oracle)
  const issuer = idp === 'generic'
    ? validateIssuerUrl(issuerRaw)                  // throws named reason; returns trimmed raw verbatim
    : text(env.OIDC_ISSUER_OVERRIDE) || `https://login.microsoftonline.com/${tenantIdRaw}/v2.0`;
  /* …credential judging unchanged (:202–230)… */
  return {
    /* … */
    issuer,
    idp,                                            // 'entra' | 'generic' — new enum, log key
    assertionAud: idp === 'entra'
      ? `https://login.microsoftonline.com/${tenantIdRaw}/oauth2/v2.0/token`   // :244 untouched
      : undefined,                                  // D-139-4: 140 wires the discovery fill
    trustTenantEmail: idp === 'entra' ? flag(env.OIDC_TRUST_TENANT_EMAIL) : false,
    tenantId: idp === 'entra' ? tenantIdRaw : null, // plan-time pick: explicit null echo
    mode,
  };
}
```

### validateIssuerUrl (pure, D-139-2)

```js
// Source: probe-verified node:URL behavior (Node v24.21.0) + draft §9-1/§3 rules
function validateIssuerUrl(raw) {
  let u;
  try { u = new URL(raw); }
  catch { throw new Error('oidc: issuer config — OIDC_ISSUER_URL — not a parseable URL (missing https:// scheme?)'); }
  const loopback = u.protocol === 'http:'
    && (u.hostname === '127.0.0.1' || u.hostname === '[::1]');
  if (u.protocol !== 'https:' && !loopback) {
    throw new Error('oidc: issuer config — OIDC_ISSUER_URL — scheme must be https:// (loopback 127.0.0.1/[::1] http carve-out excepted)');
  }
  if (u.search !== '') throw new Error('oidc: issuer config — OIDC_ISSUER_URL — query strings are not allowed in an issuer');
  if (u.hash !== '') throw new Error('oidc: issuer config — OIDC_ISSUER_URL — fragments are not allowed in an issuer');
  if (/\/{2,}$/.test(raw)) throw new Error('oidc: issuer config — OIDC_ISSUER_URL — more than one trailing slash; exactly one is allowed (Auth0 form)');
  return raw;   // trimmed raw verbatim — never the URL object's serialization
}
```

Note: `https://` + path is accepted implicitly (no pathname check). "Exactly one trailing slash accepted" needs no explicit branch — it is the absence of the `/\/{2,}$/` violation. (Draft §3 rule 4's original "trailing slash refused" is superseded by the owner ruling in REQUIREMENTS.md header and D-139-6.)

### Boot-log extension (createOidc, oidc.js:412)

```js
// Source: oidc.js:409-412
if (typeof log === 'function') log(`oidc: mode=${config.mode} idp=${config.idp}`);
```

Disabled/partial (null) paths emit nothing — already true at :390–407 (no log call before the null return) [VERIFIED: oidc.js:387–412].

## Rule Table → Test Matrix (VERIFY-01)

| # | Vector | Expected |
|---|--------|----------|
| T1 | `OIDC_ISSUER_URL` + `OIDC_TENANT_ID` both set | throw `/exactly one IdP selector/` |
| T2 | `OIDC_ISSUER_URL=https://auth.example.com/` (one slash) | generic boots, issuer verbatim |
| T3 | `…//` (two trailing slashes) | throw `/more than one trailing slash/` |
| T4 | `https://keycloak.example.com/realms/gr8r` (path) | generic boots, issuer verbatim |
| T5 | `https://x/?a=b` / `https://x/#f` | throw (query / fragment) |
| T6 | `http://example.com` (non-loopback http) | throw (scheme) |
| T7 | `http://127.0.0.1:8080` and `http://[::1]:9000` | generic boots (carve-out) |
| T8 | loopback + path or query | throw (carve-out relaxes scheme only) |
| T9 | schemeless `login.example.com` | throw (named reason, not raw `Invalid URL`) |
| T10 | neither selector | `enabled: false` (SSO off), no log line |
| T11 | generic + `OIDC_CLIENT_ID` echo, `assertionAud === undefined`, `trustTenantEmail === false` even with env true, `tenantId` echo pick | config echo |
| T12 | generic log line = `oidc: mode=pkce idp=generic` (and secret/cert variants) | exact sink lines |
| T13 | entra log lines updated to `… idp=entra` | two deepEqual assertions updated (Pitfall 2) |
| T14 | generic + cert credentials + exchangeCode | cert-branch guard named throw (D-139-4) |
| T15 | entra regression: existing 47 config tests + oidc-sso + byte-pin goldens | unchanged green |

Test placement: extend `test/oidc-config.test.mjs` (owns readConfig; `BASE`/`configOf`/`sinkLines` scaffolding reusable verbatim — verified at :52–65). Current baseline: 47 tests, all pass at HEAD (verified: `node --test test/oidc-config.test.mjs` → pass 47 / fail 0).

## Plan-time picks to pin (from STATE.md, resolved by this research with recommendations)

1. **`trustTenantEmail` generic semantics** → force-false at config level (Pitfall 6). Boot note deferred to 140 (COMPAT-02).
2. **`tenantId` echo in generic mode** → explicit `null` (Pitfall 8).
3. **Rule-4 trailing-slash edge** → one trailing slash accepted **anywhere** (origin-only or after path, e.g. `…/realms/x/`), refusal only for ≥2 trailing slashes, per roadmap criterion 2's literal wording ("more than one trailing slash"); Auth0's origin-only form is the cited motivating case, not the boundary. [ASSUMED — flag to user if the narrower origin-only reading is intended]
4. **Throw value quoting** → value-free named reasons (Pattern 2).
5. **`OIDC_ISSUER_URL` + `OIDC_ISSUER_OVERRIDE` both set** → unspecified in draft/rulings. Recommendation: `OIDC_ISSUER_OVERRIDE` keeps today's test-only behavior in entra mode (byte-identical, D-139-7); in generic mode the override is ignored (issuer is the validated `OIDC_ISSUER_URL`). Deletion of the override is 140. [ASSUMED]
6. **Log-line test collision** → update the two deepEqual assertions in the config file this phase (Pitfall 2).

## State of the Art

No library movement relevant — stdlib-only phase. Node 24.21.0 local; WHATWG URL semantics stable. Nothing deprecated.

## Environment Availability

| Dependency | Required By | Available | Version | Fallback |
|------------|------------|-----------|---------|----------|
| Node.js ≥ 20 (WHATWG URL, node:test) | everything | ✓ | v24.21.0 | — |

**Missing dependencies:** none.

## Validation Architecture

### Test Framework
| Property | Value |
|----------|-------|
| Framework | `node:test` (built-in), `node:assert/strict` |
| Config file | none needed — existing suite convention |
| Quick run command | `node --test test/oidc-config.test.mjs` |
| Full suite command | `node --test` (suite baseline 3159 tests / 1 accepted red `WIKI-01` — do NOT fix) |

### Phase Requirements → Test Map
| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| CONFIG-01/03 | selector semantics | unit | `node --test test/oidc-config.test.mjs` | ✅ (extend) |
| CONFIG-02 | issuer rule table | unit | `node --test test/oidc-config.test.mjs` | ✅ (extend) |
| CONFIG-04 | boot log template | unit (sink) | `node --test test/oidc-config.test.mjs` | ✅ (extend) |
| VERIFY-01 | full rule table | unit | `node --test test/oidc-config.test.mjs` | ✅ (extend) |
| D-139-7 | entra regression | suite | `node --test test/oidc-sso.test.mjs test/oidc-byte-pin.test.mjs` | ✅ |

### Sampling Rate
- Per task commit: `node --test test/oidc-config.test.mjs`
- Per wave merge: full `node --test`
- Phase gate: full suite green (minus accepted `WIKI-01` red)

### Wave 0 Gaps
None — test infrastructure fully exists; this phase only appends vectors.

## Security Domain

`security_enforcement` not disabled in config — included.

### Applicable ASVS Categories
| ASVS Category | Applies | Standard Control |
|---------------|---------|-----------------|
| V5 Input Validation | yes | `validateIssuerUrl` fail-closed rule table; no normalization of a `===`-pinned security constant |
| V7 Log Protection | yes | enum-only boot log + value-free throws (never credential/URL content) |
| V3/V4 Session/Access | no direct change | auth flow untouched this phase |

### Known Threat Patterns
| Pattern | STRIDE | Standard Mitigation |
|---------|--------|---------------------|
| Issuer spoofing via mixed-scheme/normalization drift (discovery `===` compare at oidc.js:430) | Tampering | fail-closed shape rules at boot; verbatim storage so boot value === discovery value |
| Credential leak through logs/throws | Info Disclosure | enum-only log template; var-named, value-free throws |
| Entra tid-linking policy firing against foreign IdP tokens | Elevation | `trustTenantEmail` forced false in generic config (Pitfall 6) |
| Garbage client assertion (`aud: undefined`) signed in generic cert mode | Tampering | D-139-4 exchange-time named guard before buildClientAssertion |

## Sources

### Primary (HIGH confidence)
- Direct reads this session: `oidc.js` :76–95, :150–253, :380–525; `test/oidc-config.test.mjs` (full); `docs/draft-sso-generic-idp.md` §3 (lines 32–64); `.planning/REQUIREMENTS.md`, `STATE.md`, `139-CONTEXT.md`
- Local probes (Node v24.21.0): URL normalization table in Pattern 1; `[::1]` hostname bracket retention; config-test baseline 47/0

### Secondary (MEDIUM)
- None needed — owner-locked draft is in-repo and read.

### Tertiary (LOW)
- None.

## Assumptions Log

| # | Claim | Section | Risk if Wrong |
|---|-------|---------|---------------|
| A1 | Exactly-one-trailing-slash acceptance applies to path-bearing issuers too (refusal only for ≥2) | Plan-time picks #3 | Keycloak-style `…/realms/x/` issuers rejected wrongly; or a stricter owner intent misses a refusal vector |
| A2 | `OIDC_ISSUER_OVERRIDE` ignored (not deleted) in generic mode this phase | Plan-time picks #5 | Mock-IdP/test interaction surprises; but D-139-8 pins deletion to 140 regardless |
| A3 | Draft §3 rule-4 example's value quoting in throws is a doc artifact; throws stay value-free | Pattern 2 | Cosmetic only; owner may prefer the draft's quoting style |
| A4 | `http://localhost[:port]` is refused (carve-out is literally 127.0.0.1/[::1]) | Pitfall 5 | A dev using localhost gets a boot throw; trivially fixable by using 127.0.0.1 |

## Open Questions (RESOLVED)

Both resolved by owner amendments D-139-9/D-139-10 (139-CONTEXT.md:30–31), confirmed 2026-12-02 and implemented in 139-01-PLAN.md:

1. **Trailing-slash boundary (A1)** — RESOLVED: any form, ≥2 refused (D-139-9).
2. **Value quoting in issuer throws (A3)** — RESOLVED: value-free throws (D-139-10).

## Metadata

**Confidence breakdown:**
- Standard stack / primitives: HIGH — all verified by direct reads + local probes
- Architecture: HIGH — locked decisions + exact insertion points read this session
- Pitfalls: HIGH — each demonstrated against the actual code/tests

**Research date:** 2026-12-02
**Valid until:** 2027-01-01 (stable stdlib domain)
