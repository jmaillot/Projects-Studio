# Phase 130: Config Resolver & Backward-Compat Pin - Research

**Researched:** 2026-11-30
**Domain:** Server-side OIDC auth-mode resolution (env → mode derivation, fail-closed ambiguity refusal, `*_FILE` credential loading, byte-pin regression proof) — pure Node, zero-dependency refactor of `oidc.js`
**Confidence:** HIGH

## User Constraints (from CONTEXT.md)

### Locked Decisions
- **D-130-1:** `OIDC_ENABLED=true` + non-empty tenant + non-empty clientId activates SSO; secret/cert presence only *selects* the mode. Secret-less is the derived default.
- **D-130-2:** Missing tenant or clientId (with OIDC_ENABLED=true) keeps today's behavior: `readConfig` returns null, SSO disabled, no boot error.
- **D-130-3:** No new warning for a missing credential at boot — the mode line is the signal.
- **D-130-4:** Trim-then-judge: an env var counts as "set" only if non-empty after trim. Empty/whitespace == unset.
- **D-130-5:** The resolver reads only the documented var set (`OIDC_CLIENT_SECRET[_FILE]`, `OIDC_CLIENT_CERT[_FILE]`, `OIDC_CLIENT_KEY[_FILE]` + existing OIDC_* vars). Unknown/stale OIDC_* vars are invisible.
- **D-130-6:** Ambiguous config → process exits at boot (throw) with a named reason naming the conflicting vars.
- **D-130-7:** A set `*_FILE` path to a missing/unreadable file → boot-refuse (process exit, named reason). No lazy failure at first exchange.
- **D-130-8:** File content read as UTF-8, whitespace-trimmed (incl. Docker/K8s trailing newline), rejected if empty.
- **D-130-9:** One new `logInfo` in oidc.js at resolver completion: `oidc: mode=pkce|secret|cert` — never credential content. Existing `sso:` line (server.js:14686) untouched. Mode line only when OIDC is enabled.
- **D-130-10:** Byte-pin test pins the **full token POST body string** (params, ordering, encoding, real secret value) as a golden fixture, compared byte-for-byte.
- **D-130-11:** Sequencing: golden-body test committed in Phase 130's first task, asserted green against *unchanged* `exchangeCode`, must keep passing after the resolver lands.
- Inline + `_FILE` for same credential → boot-refuse (restates OIDC-05).

### the agent's Discretion
- Internal resolver code structure (pure function, exact error wording beyond named-reason).
- Exact test file organization for the byte-pin fixture.

### Deferred Ideas (OUT OF SCOPE)
None. Also deferred to other phases (do NOT implement here): OIDC-03 cert-mode crypto (131), OIDC-09 assertion builder (131), OIDC-10 inline PEM `\n`-escaping tolerance (131), OIDC-08 PKCE-always hardening (132), OIDC-11 mock-IdP e2e (132), OIDC-12/13 docs (133).

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|------------------|
| OIDC-01 | PKCE-only public client mode when no credential env vars set | `readConfig` (oidc.js:50-65) refactor: drop secret from the enable condition; derived mode `pkce` |
| OIDC-02 | Secret mode preserved, token POST byte-identical, byte-pin written before refactor | Mock IdP already accumulates raw POST bytes (test/helpers/oidc-idp.mjs:79-99); pin full body string as golden fixture |
| OIDC-04 | `OIDC_CLIENT_CERT[_FILE]`, `OIDC_CLIENT_KEY[_FILE]`, `OIDC_CLIENT_SECRET[_FILE]` variants | Sync `fs.readFileSync` UTF-8 + trim inside resolver; resolver must be synchronous (see Architecture) |
| OIDC-05 | Ambiguous config fails closed (secret+cert, cert-without-key, inline+`_FILE`) | Throw inside `createOidc()` — called at server.js:378 module scope, so a throw exits before listening |
| OIDC-06 | Legacy configs never boot-refuse | Refusal only fires on configs that were previously impossible (cert/`_FILE` vars didn't exist); legacy secret-only config is the single non-ambiguous path |
| OIDC-07 | Boot log `oidc: mode=pkce|secret|cert`, no credential content | D-130-9; logInfo currently lives only in server.js:272 — see Open Question 1 |
</phase_requirements>

## Summary

This phase refactors one seam: `readConfig(env)` in `oidc.js` (lines 50–65) — already a pure env→config function with an established fail-closed `{ ok:false, reason }` house style. Today it requires secret non-empty to enable (D-02 original); the phase converts it to a derived-mode resolver (`pkce` | `secret` | `cert`) where credentials only select the mode, adds `*_FILE` variants with boot-refuse semantics, and adds a golden byte-pin test on the token POST body before any dispatch code changes.

Two verified code facts drive the plan's shape. **First**, `createOidc()` is invoked at `server.js:378` at module scope (`const OIDC = createOidc()`), so a throw inside the resolver IS the fail-closed boot exit (OIDC-05/D-130-6/7 need no extra boot-check machinery) — but it also means the resolver must be **fully synchronous**: `fs.readFileSync`, no async file I/O. **Second**, the test harness mock IdP (`test/helpers/oidc-idp.mjs:79-99`) already buffers the raw token-POST request bytes (`chunks` → `Buffer.concat(chunks).toString('utf8')`) before parsing, so the byte-pin fixture can capture the exact wire body with a tiny, behavior-neutral recording addition — the D-130-10 "not a parsed map" requirement is directly satisfiable. Note the current mock hard-codes `client_secret === 'sec'` (oidc-idp.mjs:91); the golden capture uses the secret value `sec`, which becomes the pinned byte stream.

**Primary recommendation:** One commit sequence — (1) golden byte-pin test green against unchanged `exchangeCode`, (2) synchronous resolver refactor of `readConfig` with mode derivation + ambiguity throws + `*_FILE` sync loading, (3) mode log line, with `oidc-sso.test.mjs`'s disabled-config matrix updated for the new pkce-mode default (its existing rows at lines 721–725 assert the OLD D-02 semantics — "flag on, tenant + client id, EMPTY secret" currently expects disabled and will now expect pkce mode).

## Architectural Responsibility Map

| Capability | Primary Tier | Secondary Tier | Rationale |
|------------|-------------|----------------|-----------|
| Mode derivation + ambiguity refusal | API/Backend (oidc.js resolver) | — | Pure env→config function; boot-time, sync, fail-closed |
| `*_FILE` credential loading | API/Backend (oidc.js) | — | Must be sync (createOidc is module-scope); fs.readFileSync |
| Boot log of resolved mode | API/Backend | — | Follows server.js config-summary logInfo house style (D-130-9) |
| Token POST body assembly | API/Backend (oidc.js exchangeCode) | — | Byte-pinned, only credential portion changes later (131) |
| Byte-pin proof | Test tier (node:test + mock IdP) | — | Golden fixture against raw wire bytes |

## Standard Stack

### Core
No new packages. **Zero-dependency invariant** is a standing project rule (MILESTONES.md, pinned by `test/dependencies.test.mjs` — node:crypto/node:fs built-ins only). This phase adds nothing.

| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| node:fs | Node v24.21.0 runtime [VERIFIED: shell `node --version`] | `readFileSync` for `*_FILE` (sync required) | Built-in; zero-dep invariant |
| node:test + node:assert/strict | built-in | Test runner — `npm test` = `node --test --test-concurrency=2 test/*.test.mjs` [VERIFIED: package.json:19] | Project convention |
| node:crypto | built-in | Already imported in oidc.js; untouched this phase | — |

**Package Legitimacy Audit:** N/A — no external packages installed this phase (zero-dep invariant; `test/dependencies.test.mjs` enforces).

## Architecture Patterns

### System Architecture Diagram

```
 env vars (process.env)
   │  OIDC_ENABLED, OIDC_TENANT_ID, OIDC_CLIENT_ID,
   │  OIDC_CLIENT_SECRET[_FILE], OIDC_CLIENT_CERT[_FILE], OIDC_CLIENT_KEY[_FILE]
   ▼
 createOidc(env)  [server.js:378, module scope — SYNC context]
   ▼
 readConfig(env)  [oidc.js:50 — THE SEAM]
   ├─ OIDC_ENABLED off? ──────────────────────► return null (sso: disabled, no mode line)
   ├─ tenant/clientId empty? ─────────────────► return null (D-130-2, no boot error)
   ├─ trim-then-judge credential vars (D-130-4)
   ├─ inline vs _FILE both set? ──────────────► THROW named reason (boot exit)
   ├─ secret + cert both set? ────────────────► THROW named reason (boot exit)
   ├─ cert without key? ──────────────────────► THROW named reason (boot exit)
   ├─ *_FILE set → fs.readFileSync (sync) ────► missing/unreadable/empty → THROW (D-130-7/8)
   ▼
 config { mode: pkce|secret|cert, credentials... }   +  logInfo "oidc: mode=…"
   ▼
 OIDC object → exchangeCode() [oidc.js:211-225]
   body: URLSearchParams{ client_id, client_secret, grant_type,
          code, redirect_uri, code_verifier }  ← BYTE-PINNED for secret mode
   ▼
 server.js:6903 callback route (sole exchangeCode call site)
```

### Recommended Project Structure
No new directories. Touchpoints:
```
oidc.js                      # resolver refactor + mode in config + (log decision, see OQ-1)
server.js:378                # createOidc() call site — unchanged, throw propagates
server.js:14686 (≈)          # sso: line — untouched per D-130-9
test/oidc-sso.test.mjs       # disabled-config matrix rows 721-725 need pkce-mode updates
test/helpers/oidc-idp.mjs    # raw-body recording (already buffers chunks, line 80-83)
test/<new byte-pin test>     # golden fixture (file name = planner discretion)
.env.example:160-182         # new _FILE var names documented here in 133, but names fixed now
docs/DEPLOY.md               # same — env-var name touchpoint
```

### Pattern 1: Fail-closed named-reason throw at boot
**What:** `readConfig` currently returns `{ok:false,reason}`-style null for incomplete config (no-oracle). Ambiguity is stricter: throw inside `createOidc`/`readConfig` so the module-scope call at server.js:378 crashes boot before `listen()`.
**When to use:** every refusal case (D-130-6/7, OIDC-05).
```js
// resolver style consistent with oidc.js house rules (fail-closed, named reason)
throw new Error(`oidc: ambiguous config — OIDC_CLIENT_SECRET and OIDC_CLIENT_CERT both set; exactly one credential mode allowed`);
```
[VERIFIED: oidc.js:1-32 header contracts; server.js:378 `const OIDC = createOidc()` — read this session]

### Pattern 2: Trim-then-judge (extends `text()` helper)
`text()` at oidc.js:45 already trims; the resolver applies it uniformly to `OIDC_CLIENT_SECRET[_FILE]`, `OIDC_CLIENT_CERT[_FILE]`, `OIDC_CLIENT_KEY[_FILE]`. Empty-after-trim == unset (D-130-4). `readConfig` line 54 already trims the secret inline the same way.
[VERIFIED: oidc.js:45-54]

### Pattern 3: Byte-pin via raw wire capture at the mock IdP
The mock IdP token handler (oidc-idp.mjs:79-99) already accumulates raw bytes:
```js
// test/helpers/oidc-idp.mjs:80-83 — the chunks buffer IS the raw body
const chunks = [];
req.on('data', c => chunks.push(c));
req.on('end', () => {
  const form = new URLSearchParams(Buffer.concat(chunks).toString('utf8'));
```
Add `idp.tokenBodies = []` (push `Buffer.concat(chunks).toString('utf8')`), run one secret-mode e2e flow, and compare the captured string against a golden literal (exact `URLSearchParams` ordering: client_id, client_secret, grant_type, code, redirect_uri, code_verifier per oidc.js:216-223). The fixture pins `client_secret=sec` (the value the mock already asserts at line 91). Store the golden string as a committed fixture file or inline literal — planner's discretion per D-130-11.
[VERIFIED: test/helpers/oidc-idp.mjs:79-99, oidc.js:216-223]

**Critical detail:** `URLSearchParams.toString()` uses `application/x-www-form-urlencoded` percent-encoding; the golden string must be produced by the *same* code path, not hand-written, or the pin is brittle. Capture-and-commit, don't compose by hand.

### Anti-Patterns to Avoid
- **Async file reads in the resolver:** `createOidc()` runs at module scope (server.js:378); `await` is unavailable there. Use `fs.readFileSync`. An async resolver would silently defer boot-refusal past `listen()`.
- **Parsed-map comparison for the byte pin:** D-130-10 explicitly rejects `Object.fromEntries(form)`-style equality — param ordering and encoding drift must be caught.
- **Logging credential values anywhere in the mode line:** the log must be exactly `oidc: mode=pkce|secret|cert`.
- **Refusing configs that used to boot:** legacy = secret inline set (or absent) with no cert/`_FILE` vars. Since `*_FILE` and cert vars never existed before, ANY config containing them is new — legacy refusal risk is only if the resolver wrongly applies ambiguity checks when OIDC is disabled or tenant/clientId are missing (those must return null first, D-130-2).
- **Half-dispatching per mode in this phase:** only the resolver + pin land. Credential-portion branching in `exchangeCode` is Phase 131; PKCE hardening is 132. `exchangeCode` behavior must not change here (D-130-11).

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Form encoding for the golden body | Hand-computed percent-encoding | Capture from the mock IdP wire (Pattern 3) | `URLSearchParams` encoding rules are subtle (+ → %20B, `*` unescaped, etc.) |
| Boot-time refusal plumbing | A new boot validation framework | The existing module-scope `createOidc()` throw | Already fail-closed by construction; zero new code |
| Trim/flag semantics | New parsing utilities | Extend `text()`/`flag()` (oidc.js:37-45) | Consistent with existing D-02 no-oracle style |

## Runtime State Inventory

Not a rename/refactor/migration phase — N/A. However one analogous note: env-var names added (`OIDC_CLIENT_*_FILE`) must be spelled identically in oidc.js, `.env.example` (lines 160-182 hold the current OIDC block), and `docs/DEPLOY.md`; docs *content* is Phase 133 but the names are frozen by this phase's resolver.

## Common Pitfalls

### Pitfall 1: Updating the disabled-config matrix breaks byte-pin sequencing
**What goes wrong:** `test/oidc-sso.test.mjs:721-725` asserts rows like "flag on, tenant + client id, EMPTY secret" are *disabled* (old D-02). After the resolver, that row is pkce mode. Tests must be updated, but only AFTER the byte-pin is green on unchanged code.
**Avoid:** order tasks: pin test → resolver → matrix updates. Keep D-130-11 sequencing explicit in the plan.

### Pitfall 2: Throw during boot in server-boot test contexts
**What goes wrong:** `test/server-boot.test.mjs` and e2e harnesses start real servers; any test env with ambiguous credentials will now crash startup. Existing tests only use `OIDC_CLIENT_SECRET: 'sec'` (non-ambiguous) — safe — but new negative tests should exercise the throw by calling `createOidc(env)` directly (unit-level) rather than spawning a server, to keep boot-crash assertions cheap and precise.
**Warning signs:** test runner exits nonzero on a "expected refusal" case that spawned a child server.

### Pitfall 3: Whitespace-only vs empty in `_FILE` content
**What goes wrong:** Docker secrets append a trailing newline (D-130-8 covers it), but a whitespace-only secret file must also be rejected as empty-after-trim, matching inline semantics.
**Avoid:** single trim+empty-check path shared by inline and file loaders.

### Pitfall 4: `cert` mode selected but key missing
**What goes wrong:** cert-without-key must refuse at boot (OIDC-05) — but in THIS phase, cert mode has no crypto yet (131). The resolver still resolves and validates the pair structurally; only the assertion builder is deferred. Beware accidentally implementing assertion JWT signing here (scope creep into OIDC-09).
**Avoid:** resolver validates presence/ambiguity only; no PEM parsing/`x5t` computation (that's OIDC-10/131 — note inline PEM `\n`-escape tolerance is ALSO 131, so raw file content trimming here is D-130-8 whitespace trim only).

### Pitfall 5: Mode line leaks credential content
**What goes wrong:** a helpful dev logs the resolved secret path or a prefix. The line is spec-fixed: `oidc: mode=pkce|secret|cert`.
**Avoid:** assert the exact log shape in a unit test (grep for `mode=` prefix, assert no env value substring).

## Code Examples

### Resolver skeleton (sync, pure — consistent with house style)
```js
// oidc.js — extends readConfig (line 50). Synchronous: createOidc runs at
// server.js:378 module scope, so no await is possible here.
import fs from 'node:fs';

function loadCredential(env, base) {
  const inline = String(env[`OIDC_CLIENT_${base}`] ?? '').trim();          // D-130-4
  const fileVar = `OIDC_CLIENT_${base}_FILE`;
  const filePath = String(env[fileVar] ?? '').trim();
  if (inline && filePath) throw new Error(`oidc: ambiguous config — OIDC_CLIENT_${base} and ${fileVar} both set; exactly one credential source allowed`);
  if (!inline && !filePath) return null;
  if (!filePath) return inline;
  let raw;
  try { raw = fs.readFileSync(filePath, 'utf8'); }                        // D-130-7 sync
  catch (err) { throw new Error(`oidc: ${fileVar} unreadable (${filePath})`); }
  const value = raw.trim();                                               // D-130-8
  if (!value) throw new Error(`oidc: ${fileVar} resolves to empty content`);
  return value;
}

// after enable checks (D-130-1/2): mode derivation
const secret = loadCredential(env, 'SECRET');
const cert   = loadCredential(env, 'CERT');
const key    = loadCredential(env, 'KEY');
if (secret && cert) throw new Error(`oidc: ambiguous config — OIDC_CLIENT_SECRET and OIDC_CLIENT_CERT both set; exactly one credential mode allowed`);
if (cert && !key) throw new Error(`oidc: ambiguous config — OIDC_CLIENT_CERT set without OIDC_CLIENT_KEY`);
const mode = secret ? 'secret' : cert ? 'cert' : 'pkce';
```
Derived from the verified current `readConfig` body [VERIFIED: oidc.js:50-65]; names/wording per D-130-5/6 — final wording is planner discretion (CONTEXT specifics: messages must name the conflicting vars).

### Disabled-config matrix rows that change semantics
[VERIFIED: test/oidc-sso.test.mjs:721-725 — quoted verbatim:]
```
721:  ['flag on but every var missing', { OIDC_ENABLED: 'true' }],
722:  ['flag on, tenant only', { OIDC_ENABLED: 'true', OIDC_TENANT_ID: 't-1' }],
723:  ['flag on, tenant + client id, EMPTY secret', { OIDC_ENABLED: 'true', OIDC_TENANT_ID: 't-1', OIDC_CLIENT_ID: 'cid', OIDC_CLIENT_SECRET: '' }],
724:  ['flag on, empty-string tenant', { OIDC_ENABLED: 'true', OIDC_TENANT_ID: '' }],
725:  ['all vars present, flag OFF', { OIDC_ENABLED: 'false', ... }],
```
Row 723 flips: previously disabled → now pkce mode (D-130-1). Rows 721/722/724/725 keep current outcomes (D-130-2).

## State of the Art

N/A for external tech — this is an internal refactor of a hand-rolled OIDC client against a stable spec (OAuth 2.0 / RFC 7636 PKCE, `client_secret_post` stays per REQUIREMENTS out-of-scope list). Node 24 runtime; no dependency changes.

## Assumptions Log

| # | Claim | Section | Risk if Wrong |
|---|-------|---------|---------------|
| A1 | `logInfo` is not importable from oidc.js today (defined only at server.js:272 as a local const); D-130-9's "one new logInfo in oidc.js" needs either a local logger in oidc.js or a mode returned to server.js for logging there | Architecture / OQ-1 | Cosmetic/log-location deviation from D-130-9 wording; resolver still logs exactly once |
| A2 | A throw from `createOidc()` at module scope crashes the process before `server.listen()` (standard Node module-evaluation semantics) | Pattern 1 | If the harness catches it, fail-closed boot still holds (no traffic served), but boot-refuse test strategy would shift to asserting the error, not process exit |
| A3 | Existing e2e tests never set cert/`_FILE` vars, so no current test boots an ambiguous config | Pitfall 2 | Would surface as surprising test crashes at refactor time — cheap to discover |

## Open Questions

1. **Where does the mode logInfo physically live?**
   - What we know: D-130-9 says "one new `logInfo` in oidc.js"; `logInfo` is a server.js-local helper (server.js:272) and oidc.js currently logs nothing.
   - Recommendation: planner picks — either give oidc.js its own minimal log helper consistent with `logLine` format, or `createOidc`'s config carries `mode` and server.js emits `oidc: mode=…` adjacent to (not replacing) the `sso:` line. Either satisfies the spec string; document the choice in the plan.
2. **Golden fixture storage** — inline literal in the new test file vs. a committed fixture file under `test/fixtures/` (fixtures dir exists). Planner discretion per CONTEXT.
3. **Ambiguity checks when OIDC_ENABLED=true but tenant/clientId missing** — D-130-2 says return null (no error). If tenant is missing but secret+cert are BOTH set, does that boot-disabled silently or refuse? Context implies null-first ordering (refusals evaluated only for a would-be-enabled config). Planner should pin the evaluation order: enable-gate → null, then ambiguity → throw.

## Environment Availability

| Dependency | Required By | Available | Version | Fallback |
|------------|------------|-----------|---------|----------|
| node | all | ✓ | v24.21.0 | — |
| npm test runner (node --test) | validation | ✓ | built-in | — |

No missing dependencies. No external services required (mock IdP is in-repo).

## Validation Architecture

### Test Framework
| Property | Value |
|----------|-------|
| Framework | node:test (built-in), Node v24.21.0 |
| Config file | none — glob convention `test/*.test.mjs` |
| Quick run command | `node --test test/oidc-sso.test.mjs test/oidc-config.test.mjs` (new file name per planner) |
| Full suite command | `npm test` (`node --test --test-concurrency=2 test/*.test.mjs`) |

### Phase Requirements → Test Map
| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| OIDC-01 | pkce mode derived when no credential vars | unit/e2e | `node --test test/oidc-sso.test.mjs` (matrix row 723 flipped) | ✅ (update) |
| OIDC-02 | secret-mode token POST byte-identical | golden e2e | new byte-pin test (Wave 0 first task) | ❌ Wave 0 |
| OIDC-04 | `_FILE` variants resolve same as inline | unit | new resolver test file | ❌ Wave 0 |
| OIDC-05 | ambiguity refuses: secret+cert / cert-no-key / inline+FILE | unit (direct `createOidc` call) | new resolver test file | ❌ Wave 0 |
| OIDC-06 | legacy config boots identically | e2e (existing secret-mode suite) | `node --test test/oidc-sso.test.mjs` | ✅ |
| OIDC-07 | `oidc: mode=…` logged, no credential content | unit | new resolver test file | ❌ Wave 0 |

### Sampling Rate
- **Per task commit:** quick run of new/changed test files
- **Per wave merge:** `npm test` (full suite; `test/dependencies.test.mjs` guards zero-dep invariant)
- **Phase gate:** full suite green before `/gsd-verify-work`

### Wave 0 Gaps
- [ ] Golden byte-pin test (first task, green on unchanged code — D-130-11)
- [ ] Resolver unit test file (`*_FILE`, ambiguity, mode derivation, log shape)
- [ ] `test/helpers/oidc-idp.mjs` raw-body recording (behavior-neutral addition)

## Security Domain

### Applicable ASVS Categories
| ASVS Category | Applies | Standard Control |
|---------------|---------|------------------|
| V5 Input Validation | yes | Trim-then-judge + fail-closed refusal; no credential ever logged |
| V6 Cryptography | no (this phase) | cert-mode crypto is 131 (node:crypto only, never hand-rolled beyond spec) |
| V2/V3/V4 | no | existing session/auth flows untouched |

### Known Threat Patterns
| Pattern | STRIDE | Standard Mitigation |
|---------|--------|---------------------|
| Credential leakage via logs | Information Disclosure | Fixed-format mode line; unit test asserts no secret substring |
| Ambiguous config silently picking a weaker mode | Tampering/Elevation | Boot throw with named vars (no-oracle D-02 lineage) |
| Partial-config half-enable | Elevation | D-130-2 null-first ordering preserved |

## Sources

### Primary (HIGH confidence)
- `oidc.js` (read in full, 229 lines) — readConfig seam, contracts header, exchangeCode body assembly, fail-closed patterns
- `server.js` lines 374-382, 6895-6910, 14680-14695 — createOidc call site, sole exchangeCode call site, sso: boot line, logInfo helper (272)
- `test/oidc-sso.test.mjs` (structure + disabled-config matrix 721-725) and `test/helpers/oidc-idp.mjs` (read in full) — mock IdP raw-body buffering, hard-coded `client_secret === 'sec'` check
- `test/dependencies.test.mjs` (header) — zero-dependency invariant
- `.env.example:160-182`, `package.json:19`, `docs/DEPLOY.md` — documentation touchpoints
- `.planning/REQUIREMENTS.md`, `130-CONTEXT.md` — requirement and decision ground truth

### Secondary (MEDIUM confidence)
- None needed — no external libraries or APIs involved.

### Tertiary (LOW confidence)
- A2 (module-scope throw semantics) — standard Node behavior, trivially proven by the first negative test.

## Metadata

**Confidence breakdown:**
- Resolver shape & sequencing: HIGH — every claim grounded in files read this session
- Test strategy (byte-pin, matrix updates): HIGH — mock IdP body buffering verified verbatim
- Boot-crash mechanics: HIGH for design intent, MEDIUM on process-exit assertion mechanics (A2)

**Research date:** 2026-11-30
**Valid until:** 2026-12-30 (internal code, stable)
