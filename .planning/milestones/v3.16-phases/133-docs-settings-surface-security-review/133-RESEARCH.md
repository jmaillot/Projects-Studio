# Phase 133: Docs, Settings Surface & Security Review - Research

**Researched:** 2026-11-30
**Domain:** Operator documentation (DEPLOY.md rework), /api/config settings surface extension, static grep-gate tests, SEED discharge
**Confidence:** HIGH (all findings verified in-repo this session; AADSTS rows verified against Microsoft Learn)

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions
- **D-133-1:** All three-mode documentation lives IN `docs/DEPLOY.md` — no new doc files. The existing secret-mode-only OIDC section is reworked into: "Choosing a mode" framing, a per-mode setup checklist (pkce / secret / cert), ONE env-var matrix table, and a "Why PKCE always" rationale paragraph. DEPLOY.md remains the single operator surface.
- **D-133-2:** ONE merged diagnosis table in DEPLOY.md: the ROADMAP-named AADSTS rows (7000215 wrong client-assertion type, 7000218 bad client secret/assertion, 700025 assertion client mismatch, 50148 cert/expiry issues, 9002327-family public-client/PKCE rows) PLUS the existing `email_verified` rows — one table, symptom → cause → fix, ordered by failure point (boot → authorize → exchange). The existing table's rows are absorbed, not kept separate.
- **D-133-3:** Settings-page surface = mode display + copy. The resolved mode is exposed in `/api/config` as a new `oidcMode` field ('pkce'|'secret'|'cert'), boot-derived, carrying no credential content. The settings/sign-in copy becomes mode-aware where cheap (e.g. help text). NO admin config editing in the UI — env vars remain the only config surface (boot-frozen discipline, D-130-9).
- **D-133-4:** `oidcMode` in /api/config is PUBLIC (visible to anonymous callers, next to the existing `oidcEnabled`). Rationale: mode selection is not a secret — it is observable by anyone who initiates a login (assertion vs secret vs none on the wire), and it matches the existing button-visibility flag pattern.
- **D-133-5:** SC5's invariants are enforced by AUTOMATED grep-gate tests in the suite (permanent, run in `npm test`): (a) no credential variable value reaches any `logInfo`/`logWarn`/`logError` call near the OIDC code paths, (b) no `===`/`!==` comparison on credential contents (client secret, cert/key PEM, client_assertion) in `server.js`/`oidc.js`, (c) the D-02 no-oracle refusal shapes (404 equality assertions) — referencing/extending the existing assertions. Timing-safe compare discipline from the 132 review (sha256-then-timingSafeEqual, house pattern) is part of the (b) intent.
- **D-133-6:** A "Credential rotation" subsection inside the reworked DEPLOY.md OIDC section: secret rotation (Entra new secret → env swap → restart → old secret expiry) and cert rotation (upload new cert → env swap → restart → remove old cert in Entra), each with zero-downtime notes where Entra allows overlap.
- **D-133-7:** The SEED-261130 checklist is discharged with BOTH: checkboxes ticked in the SEED file itself (it becomes the live tracker) AND the item-by-item discharge mapping recorded in the phase SUMMARY (audit evidence).
- **D-133-8:** The matrix documents ALL `OIDC_*` vars: the three mode/credential vars (`OIDC_CLIENT_SECRET`, `OIDC_CLIENT_CERT`, `OIDC_CLIENT_KEY`) plus related knobs (`OIDC_ENABLED`, `OIDC_TENANT_ID`, `OIDC_CLIENT_ID`, `OIDC_SSO_ONLY`, `OIDC_SCOPES`, `OIDC_TRUST_TENANT_EMAIL`, and the `_FILE` variants) — each with mode relevance, default, and activation effect.
- **D-133-9:** Docs are written from the implemented code + mock-IdP test knowledge + public AADSTS error-code semantics. Real-Entra verification stays with the milestone-end UAT (owner-deferred). Any UAT-discovered doc drift is a small follow-up fix, not a two-pass doc landing.

### the agent's Discretion
- Exact DEPLOY.md section ordering and heading structure within the constraints above.
- Which settings/sign-in copy strings become mode-aware (cheap, non-structural copy only).
- Grep-gate test file name and assertion granularity (follow existing test naming).
- Whether the grep gates scan all of server.js/oidc.js or scope to the OIDC region (agent should pick the false-positive-free scope).

### Deferred Ideas (OUT OF SCOPE)
- Timing-safe compare fix house-wide for the 5 pre-existing internal test-token routes (server.js:6732-6828) — noted as backlog observation during the 132 review; out of 133's doc-scope (code change, would need its own plan).
</user_constraints>

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|------------------|
| OIDC-12 | Documentation covers the three modes + Entra admin setup per mode (public-client flows toggle for PKCE, cert upload for cert mode), PKCE-always explained, env-var matrix, AADSTS symptom table, credential rotation runbook | DEPLOY.md section boundaries mapped (§ "DEPLOY.md Rework Map"); exhaustive OIDC_* env inventory verified in oidc.js; AADSTS row semantics verified against Microsoft Learn (with corrections to the ROADMAP's code→meaning mapping); rotation runbook content derivable from boot-frozen config discipline (restart required for any env change) |
| OIDC-13 | Seed's post-implementation doc TODO discharged (checklist in SEED-261130 — three-mode docs, env-var matrix, fail-closed rules, Entra setup per mode, settings/validation messaging) | SEED discharge map skeleton (§ "SEED Discharge Map"); settings surface wiring path fully traced (/api/config → api.js → auth page) |
</phase_requirements>

## Summary

This phase is documentation + one small config-surface extension + static test gates. Nothing touches auth behavior. The single code change is adding `oidcMode` to the `/api/config` response (server.js:6843-6864) and wiring it through the existing `oidcEnabled` pipeline into mode-aware copy on the sign-in pages. The rest is a DEPLOY.md rework, a SEED checklist discharge, and a new static-analysis test file following the existing `test/oidc-docs.test.mjs` docs-pinning precedent.

Two important corrections surfaced during verification that the planner must carry into the docs:

1. **The ROADMAP's AADSTS code→meaning mapping is wrong for two rows.** Per Microsoft Learn's official error-code reference: **AADSTS50148 is "The code_verifier doesn't match the code_challenge supplied in the authorization request for PKCE"** — a PKCE-mismatch error, NOT "cert/expiry issues". **AADSTS7000215 is "Invalid client secret is provided"** — an invalid-secret error, NOT "wrong client-assertion type" (the assertion analogue is **AADSTS700027**, "Client assertion failed signature validation"). The merged table must use Microsoft's actual semantics; the resolved rows: 7000215 (invalid secret value), 7000218 (missing client_secret/client_assertion), 7000218's sibling 7000222 (expired secret keys), 700025 (public client presenting a credential), 700027 (assertion signature failure), 50148 (PKCE code_verifier/challenge mismatch), plus the existing email_verified rows. The "9002327-family public-client/PKCE rows" could NOT be found on the official reference page — treat that specific code as unverified and source the public-client rows from the verified 7000218/700025 pair instead (or verify 9002327 during doc writing).

2. **DEPLOY.md's activation rule is now stale and must be reworked, not just extended.** DEPLOY.md:306-308 still states SSO activates only with the "complete variable set" including `OIDC_CLIENT_SECRET` — post-Phase-130 truth (oidc.js:191-223) is: enabled = `OIDC_ENABLED=true` + tenant + clientId; the secret only SELECTS the mode; pkce mode needs no credential at all. The smoke-test checklist (DEPLOY.md:363-385) and `.env.example` (:160-161) carry the same stale secret-required framing. Both are in scope for the rework (the smoke checklist is named in the CONTEXT canonical refs).

**Primary recommendation:** Three tasks: (1) `/api/config` `oidcMode` field + api.js getter/ingest + mode-aware copy on the auth page copy hooks (auth.js, NOT settings.js — settings has no OIDC surface); (2) DEPLOY.md rework with a dedicated docs-fidelity test extension in `test/oidc-docs.test.mjs`; (3) new `test/oidc-gates.test.mjs` implementing gates (a)/(b)/(c) as static fs-read assertions, plus the SEED checkbox discharge.

## Architectural Responsibility Map

| Capability | Primary Tier | Secondary Tier | Rationale |
|------------|-------------|----------------|-----------|
| `oidcMode` exposure | API / Backend (server.js) | Browser/Client (api.js + auth page) | Server is ground truth (D-10: clients read /api/config, never env); client renders only from server values (render-only doctrine) |
| Mode-aware sign-in copy | Browser / Client (src/pages/auth.js) | — | Copy-only, driven by `api.oidcMode`; no server behavior change |
| DEPLOY.md docs | Documentation (fs) | test/oidc-docs.test.mjs pins | Docs-pinning discipline exists (Phase 105) — doc claims get regex-pinned to code semantics |
| Grep-gate invariants | Test suite (static fs analysis) | — | Gates scan source text; no server spawn needed (except gate (c) reusing spawned-server patterns) |
| SEED discharge | Planning docs (.planning/seeds) | Phase SUMMARY | D-133-7: checkboxes in SEED + mapping in SUMMARY |

## Standard Stack

### Core
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| node:test | Node built-in | New gate test file | House runner — `npm test` = `node --test --test-concurrency=2 test/*.test.mjs` [VERIFIED: package.json:19] |
| node:assert/strict | Node built-in | Assertions | House pattern in every test file |
| node:fs (readFileSync) | Node built-in | Static source scan for gates (a)/(b), docs fidelity | `test/oidc-docs.test.mjs` precedent — fs-reads real sources and regex-pins claims [VERIFIED: test/oidc-docs.test.mjs:20-25] |
| test/helpers/server.mjs | in-repo | Spawned-server harness for gate (c) extensions, if any | Used by hardening/oidc-sso tests [VERIFIED: test/hardening.test.mjs:11] |
| test/helpers/oidc-idp.mjs | in-repo | Mock IdP — existing three-mode E2E coverage stays authoritative for behavior | Already exercised by test/oidc-sso.test.mjs |

### Supporting
No new packages. Zero-dependency milestone invariant is pinned by test/dependencies.test.mjs — do NOT add any package (no markdown linters, no AST libraries). Regex-over-fs is the established docs-pinning idiom [VERIFIED: test/oidc-docs.test.mjs:23-24].

**Installation:** none.

## Package Legitimacy Audit

No external packages are installed by this phase — section empty by rule. Zero-dependency invariant enforced by test/dependencies.test.mjs.

## Architecture Patterns

### System Architecture Diagram

```
Boot (module scope, once)
  process.env ──> readConfig (oidc.js:191) ──> { mode: 'pkce'|'secret'|'cert', ... }
                        │ throw on ambiguity = boot exit (fail-closed)
                        └─> createOidc(env, { log: logInfo }) ── logInfo('oidc: mode=<mode>')   [oidc.js:384]
                                │
Request: GET /api/config (anonymous) ──> flat JSON { oidcEnabled, oidcSsoOnly, + NEW oidcMode, ... }  [server.js:6843-6864]
                                │
Browser: api.js ingest (r.data?.oidcMode) ──> getter ──> src/pages/auth.js copy hooks (3 render sites)
                                │
Login flow: /api/auth/oidc/start (302 → IdP) ──> callback ──> errorRedirect funnel '/login?sso=error'
            (all failures generic — no AADSTS code ever reaches the client; verified errorRedirect server.js:6901-6905)

Test suite: npm test ──> test/oidc-gates.test.mjs (NEW, static fs scan of server.js/oidc.js/DEPLOY.md)
                        ──> test/oidc-docs.test.mjs (EXTENDED with new doc pins)
                        ──> test/oidc-sso.test.mjs (existing no-oracle 404 rows referenced, unchanged)
```

### Recommended Project Structure
No new source files except one test file:
```
test/
├── oidc-gates.test.mjs      # NEW — gates (a)/(b)/(c), D-133-5
├── oidc-docs.test.mjs       # EXTENDED — pins for the reworked DEPLOY.md sections
└── oidc-sso.test.mjs        # unchanged — existing no-oracle 404 rows are gate (c)'s reference
docs/DEPLOY.md               # reworked OIDC section (~287-444)
.planning/seeds/SEED-261130-oidc-token-auth-modes.md  # checkboxes ticked
```

### Pattern 1: /api/config flat-flag extension (the template)
**What:** /api/config is a flat, anonymous JSON of booleans + scalar knobs, each with a comment naming its deciding decision.
**When to use:** adding `oidcMode`.
**Example (exact current shape, server.js:6843-6864):**
```js
if (pathname === '/api/config' && method === 'GET') {
  return json(res, 200, {
    app: 'projects',
    signup: ALLOW_SIGNUP,
    mail: MAILER.enabled,
    url: appBase(req),
    workspaceCreation: WORKSPACE_CREATION,
    superAccess: SUPER_ACCESS,
    maxUploadMb: MAX_UPLOAD_MB,
    oidcEnabled: OIDC.enabled,
    oidcSsoOnly: OIDC.ssoOnly,
    s3Enabled: S3.enabled,
    ftpEnabled: !!(FTP_HOST && FTP_USER && FTP_PASSWORD),
    smbEnabled: !!(SMB_HOST && SMB_SHARE && SMB_USER && SMB_PASSWORD),
  });
}
```
[VERIFIED: server.js:6843-6864]
Add after `oidcSsoOnly`: `oidcMode: OIDC.enabled ? OIDC.config.mode : null` — `OIDC.config` is `{ tenantId, clientId, issuer, mode, clientSecret, clientCert, clientKey, x5tS256, trustTenantEmail }` when enabled and `null` when disabled [VERIFIED: oidc.js:423 and oidc.js:365-368]. Reading `.mode` from the config object carries NO credential content (mode is one of three enum strings derived at oidc.js:223: `const mode = hasSecret ? 'secret' : hasCert ? 'cert' : 'pkce';` [VERIFIED: oidc.js:223]). Comment it per house style: public by D-133-4, mode enum only, never credential content.

### Pattern 2: client-side server-ground-truth flag (the D-10 pipeline)
**What:** every client-visible server flag follows state default → getter → ingest in src/core/api.js.
**Example (oidcEnabled, the exact template):**
```js
// state default (src/core/api.js:29-34):
oidcEnabled: false,
oidcSsoOnly: false,
// getter (~154):
get oidcEnabled() { return state.oidcEnabled; },
// ingest (~229):
state.oidcEnabled = !!r.data?.oidcEnabled;
```
[VERIFIED: src/core/api.js:29-34, 154-157, 229-230]
For `oidcMode`: default `null`, getter `get oidcMode() { return state.oidcMode; }`, ingest `state.oidcMode = typeof r.data?.oidcMode === 'string' ? r.data.oidcMode : null;` (mirror the strict-gate idiom used for s3Enabled). Non-breaking: every existing consumer reads named fields, so an added field cannot break anything [VERIFIED: ingest sites at api.js:225-245 read individually named properties].

### Pattern 3: docs-pinning test (docs cannot drift from code)
**What:** `test/oidc-docs.test.mjs` fs-reads DEPLOY.md/.env.example and regex-asserts claims survive. The reworked sections get the same treatment.
**Example (existing, exact):**
```js
const read = rel => fs.readFileSync(path.join(REPO, rel), 'utf8');
const deploy = read('docs/DEPLOY.md');
test('DEPLOY.md linking policy leads with OIDC_TRUST_TENANT_EMAIL ...', () => {
  assert.match(deploy, /\*\*Azure AD work\/school tenants:\*\*[^]*OIDC_TRUST_TENANT_EMAIL=true/, ...);
});
```
[VERIFIED: test/oidc-docs.test.mjs:22-27]

### Pattern 4: timing-safe compare discipline (gate (b)'s target)
The house patterns gate (b) protects:
- `timingSafeHex(aHex, bHex)` — server.js:373-377 (state-hash compare, used server.js:6917)
- `timingSafeEq(a, b)` — oidc.js:304-309 (nonce compare, length pre-check then crypto.timingSafeEqual)
- Buffer-form SPKI pairing — oidc.js:185: `if (certSpki.length !== keySpki.length || !crypto.timingSafeEqual(certSpki, keySpki))`
- sha256-then-timingSafeEqual clock guard — server.js:7531-7540 (132 review CR-fix M-01)

### Anti-Patterns to Avoid
- **Per-request env reads:** boot-frozen only (D-130-9); `oidcMode` must come from the boot-frozen `OIDC.config`, not a fresh readConfig call.
- **Adding a doc file:** D-133-1 forbids it; DEPLOY.md stays the single operator surface.
- **AST libraries or npm deps in the gate test:** zero-dependency invariant + existing regex idiom suffice.
- **Surfacing AADSTS codes in the UI:** the callback funnels ALL failures to `/login?sso=error` (no-oracle, D-02). The AADSTS table is operator documentation for log-level/IdP-side diagnosis, not a UI feature. gr8r surfaces no AADSTS code anywhere — the table maps IdP-side symptoms to gr8r config fixes (research question 6: NO code verification needed per row; the only gr8r-side code fact is the generic errorRedirect, verified).

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Docs-drift prevention | Manual review process | test/oidc-docs.test.mjs extension (regex pins) | Established Phase 105 discipline; automated and permanent |
| Timing-safe compare | Custom compare function | Existing `timingSafeHex` (server.js:373) / `timingSafeEq` (oidc.js:304) / sha256-then-timingSafeEqual | House pattern, already reviewed |
| Static invariant enforcement | Linter plugin / CI job | node:test fs-scan in the suite (`npm test`) | D-133-5 says "in the suite"; works locally with zero config |
| Env-var documentation truth | Writing from memory | Enumerate from oidc.js readConfig + .env.example cross-check | The matrix must be exhaustive and accurate (D-133-8); see verified inventory below |

## Runtime State Inventory

> Not a rename/migration phase — this inventory is provided for completeness only.

| Category | Items Found | Action Required |
|----------|-------------|------------------|
| Stored data | None — no DB writes; /api/config reads boot-frozen consts only | none |
| Live service config | None — env vars remain the only config surface (D-133-3) | none |
| OS-registered state | None | none |
| Secrets/env vars | No key renames; `oidcMode` is additive to /api/config payload | none |
| Build artifacts | None | none |

## Common Pitfalls

### Pitfall 1: The gate (a) scope must distinguish VAR NAMES from VALUES
**What goes wrong:** a naive "no `OIDC_CLIENT_SECRET` in logs" grep hits ~30 benign hits — the var NAME appears in throw messages, comments, and the docs (e.g. oidc.js:211/218 ambiguity throws name the vars; that's named-reason boot-refusal design, not a leak).
**Why it happens:** the credential VALUE never has a variable named after the env var; it lives in `config.clientSecret` / `config.clientCert` / `config.clientKey` / `config.x5tS256` / the `client_assertion` string.
**How to avoid:** gate (a) scans the log SINKS, not the identifier strings: assert that NO line invoking `logInfo(`/`logWarn(`/`logError(` in server.js/oidc.js contains any of `clientSecret|clientCert|clientKey|x5tS256|client_assertion|keyPem|certPem` interpolation. Verified today: the only dynamic OIDC log is oidc.js:384 `log(\`oidc: mode=${config.mode}\`)` — a template over the mode enum [VERIFIED: oidc.js:384]; the other OIDC-region sinks are fixed strings: server.js:394, 6998 (`sso signup domain refused — domain: ${emailFromEmail(email)}` — email, not credential), 7042, 7079 [VERIFIED].
**Warning signs:** if a future edit interpolates `config.clientSecret` into a log line, the gate must go red.

### Pitfall 2: Gate (b) must allow the legitimate `===` uses
**What goes wrong:** a blanket "no `===` near credentials" gate red-flags today's code: `mode === 'secret'` assignments (oidc.js:224-226, 236), `config.mode === 'cert'` (oidc.js:474), `config.clientSecret != null` presence check (oidc.js:460), and the timing-safe patterns themselves.
**Why it happens:** mode-enum comparisons and null-presence checks compare identifiers/flags, never credential CONTENTS.
**How to avoid (recommended assertion strategy):** gate (b) matches only lines where a credential-VALUE identifier (`clientSecret|clientKey|clientCert|client_assertion|keyPem|certPem`) appears on the SAME line as `===`/`!==`, then whitelists the two legitimate shapes: (i) `mode === '...'` / `'...' === mode` (enum comparison), (ii) `!= null` / `=== null` presence checks. Verified against current code: the only such lines are oidc.js:224-226, 236 (ternary mode guards) — all pass the whitelist [VERIFIED by grep this session]. Do NOT try to detect `==` on whole expressions — line-scoped regex with the two whitelists is false-positive-free today and cheap to review.

### Pitfall 3: Gate (c) is a reference, not a rewrite
**What goes wrong:** duplicating the existing no-oracle 404 assertions into the new file creates a second truth to maintain.
**How to avoid:** gate (c) = (i) a static assertion that the errorRedirect funnel exists and is the ONLY redirect target pattern in the OIDC callback region (e.g. DEPLOY.md/code pin: `'/login?sso=error'` occurs at server.js:6903 as the sole Location in the funnel), and (ii) the dynamic 404 assertions stay in test/oidc-sso.test.mjs (:865-892 gating honest-404s, :953-981 SSO-only bare 404, :1111-1117 internal-route 404, :1320 replay→generic redirect) — reference them in a comment, optionally add ONE new spawned-server row asserting `/api/config` still answers anonymously with `oidcMode ∈ {null,'pkce','secret','cert'}` and carries no `clientSecret`-shaped field [VERIFIED: test/oidc-sso.test.mjs rows exist at those lines].

### Pitfall 4: Stale doc text is the main rework risk
**What goes wrong:** only patching around the existing prose leaves contradictions: DEPLOY.md:306-308 ("complete variable set ... OIDC_CLIENT_SECRET"), :316-317 (secret as THE credential), :365-367 (smoke test requires SECRET), .env.example:160-161 (same activation rule).
**How to avoid:** the rework must rewrite the activation-rule paragraph, generalize the app-registration steps into per-mode checklists, and update .env.example's OIDC block (it is a doc surface too — Phase 105 pinned it, keep its pins green).
**Warning signs:** test/oidc-docs.test.mjs pins reference specific prose fragments — run it after every doc edit; a pin going red marks a spot you reworded (update the pin to the NEW wording, don't loosen it).

### Pitfall 5: Inheriting the ROADMAP's wrong AADSTS semantics
**What goes wrong:** the merged table (D-133-2) encodes "50148 = cert/expiry" and "7000215 = wrong client-assertion type"; real-Entra UAT then contradicts the docs (D-133-9's drift clause fires).
**Why it happens:** the ROADMAP row descriptions were imprecise; Microsoft's reference page states otherwise.
**How to avoid:** use the verified semantics: AADSTS50148 = "The code_verifier doesn't match the code_challenge supplied in the authorization request for PKCE" [CITED: learn.microsoft.com/entra/identity-platform/reference-error-codes]; AADSTS7000215 = "Invalid client secret is provided" [CITED: same page]; AADSTS7000218 = "The request body must contain the following parameter: 'client_assertion' or 'client_secret'" [CITED: same page]; AADSTS700025 = "InvalidClientPublicClientWithCredential - Client is public so neither 'client_assertion' nor 'client_secret' should be presented" [CITED: same page]; AADSTS700027 = "Client assertion failed signature validation" [CITED: same page]; AADSTS7000222 = "InvalidClientSecretExpiredKeysProvided - The provided client secret keys are expired" [CITED: same page]. gr8r-side mapping: 7000218 in pkce mode → Entra app not set to public-client / secret expected (mode mismatch); 700025 → pkce mode with a stale OIDC_CLIENT_SECRET still set or secret mode with "Allow public client flows" set wrongly; 50148 → PKCE internal failure (should never occur with gr8r's S256 pair — treat as a bug symptom); 7000215 → wrong secret VALUE (value vs Secret-ID copy error); 700027/7000222 → cert/signature and expired-secret rows. AADSTS9002327 was NOT found on the official reference page this session — do not build a row on it [VERIFIED absence on the cited page; see Assumptions Log].

### Pitfall 6: Settings-page assumption is wrong
**What goes wrong:** planning mode-aware copy into src/pages/settings.js — but settings.js has NO OIDC surface (grep for oidc/sso in settings.js returns nothing OIDC-related) [VERIFIED].
**Where the copy actually lives:** src/pages/auth.js — three render sites keyed on `api.oidcEnabled`: lines 73, 98 (`${api.oidcEnabled ? `${ssoOnly ? '' : ...}${ssoBtn()}` : ''}`), 115, 152 [VERIFIED: src/pages/auth.js:73,98,115,152]. Mode-aware help text attaches to these sign-in surfaces (e.g. tooltip/help under the Microsoft button naming the resolved mode or the rotation pointer). D-133-3's "settings/sign-in copy" means the sign-in page; the settings page needs no change.

## Code Examples

### New /api/config field (exact insertion)
```js
// server.js — inside the /api/config handler, after oidcSsoOnly:
oidcMode: OIDC.enabled ? OIDC.config.mode : null,
/* Phase 133 (D-133-3/D-133-4): the resolved token-endpoint auth mode enum
   ('pkce'|'secret'|'cert'), PUBLIC like oidcEnabled — mode selection is
   observable on the wire, so it is not a secret. Enum string only, never
   credential content (D-130-9 discipline). */
```
[VERIFIED: mode enum derivation oidc.js:223; OIDC.config null when disabled oidc.js:365-368]

### Client wiring (mirror of oidcEnabled)
```js
// src/core/api.js — state default (after oidcSsoOnly):
oidcMode: null,
// getter (after get oidcSsoOnly):
get oidcMode() { return state.oidcMode; },
// ingest (after oidcSsoOnly ingest):
state.oidcMode = typeof r.data?.oidcMode === 'string' ? r.data.oidcMode : null;
```
[VERIFIED surrounding pipeline: src/core/api.js:29-34/154-157/229-230]

### Gate (a) skeleton (test/oidc-gates.test.mjs)
```js
// Static, no server spawn — follow test/oidc-docs.test.mjs fs-read idiom.
const serverSrc = read('server.js'), oidcSrc = read('oidc.js');
const CRED = /(clientSecret|clientCert|clientKey|x5tS256|client_assertion|keyPem|certPem)/;
for (const [name, src] of [['server.js', serverSrc], ['oidc.js', oidcSrc]]) {
  for (const line of src.split('\n')) {
    if (/log(Info|Warn|Error)\(/.test(line)) {
      assert.doesNotMatch(line, CRED, `${name}: credential identifier inside a log sink`);
    }
  }
}
```
Note: multi-line log calls (one in the OIDC region spans lines — server.js:6998 area) should be checked by scanning whole-call bodies, e.g. split on `logInfo(`/`logWarn(`/`logError(` boundaries or match `log(?:Info|Warn|Error)\([^;]*CRED` over the full source with a multiline regex. Keep the assertion scoped to server.js + oidc.js full files (agent's discretion per CONTEXT): full-file scope is false-positive-free with the CRED identifier list [VERIFIED: the identifiers occur in log sinks nowhere today].

### Gate (b) skeleton
```js
const SUSPECT = /(clientSecret|clientKey|clientCert|client_assertion|keyPem|certPem)\s*(===|!==)|(===|!==)\s*(?:[A-Za-z_$][\w$.]*\.)?(clientSecret|clientKey|clientCert)/;
const ALLOW = /(mode\s*===|===\s*mode)/, NULLCHK = /(!=|==)\s*null|null\s*(!=|==)/;
// per line in server.js/oidc.js: if SUSPECT matches and !ALLOW and !NULLCHK → fail
```
Verified zero non-whitelisted hits in current server.js/oidc.js [VERIFIED by grep this session: only oidc.js:224-226/236 ternary mode guards and oidc.js:460 `clientSecret != null`].

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| Secret-only confidential client (D-01 original) | Three derived modes, boot-frozen resolver | Phase 130/131 | Docs must describe mode derivation + ambiguity boot-throws |
| No timing-safe token compare on internal routes | sha256-then-timingSafeEqual pattern | Phase 132 review | Gate (b) codifies the discipline permanently |
| Doc claims unpinned | test/oidc-docs.test.mjs pins | Phase 105 | Extend pins to the new sections |

**Deprecated/outdated in current docs (must be rewritten):**
- DEPLOY.md:306-308 activation rule (secret required) — contradicts oidc.js:191-223.
- DEPLOY.md:365-367 smoke-test step 1 (secret mandatory) — pkce mode is the documented default.
- .env.example:160-161 activation comment — same staleness.

## Env-Var Matrix Ground Truth (for D-133-8 — exhaustive, verified in code)

All `OIDC_*` vars actually read in oidc.js `readConfig`/`loadCredential` [VERIFIED: oidc.js:95-99, 191-248] plus the 132 test knob in server.js:

| Var | Code site | Mode relevance | Default | Activation effect |
|-----|-----------|----------------|---------|-------------------|
| `OIDC_ENABLED` | oidc.js:192 (`flag`) | all | false | gate: false → null (SSO off, routes 404) |
| `OIDC_TENANT_ID` | oidc.js:193 | all | — (required) | empty → null (disabled, no-oracle) |
| `OIDC_CLIENT_ID` | oidc.js:194 | all | — (required) | empty → null |
| `OIDC_CLIENT_SECRET` (+`_FILE`) | oidc.js:203-204, 206 | selects 'secret' | — | presence (trimmed non-empty) → mode 'secret'; both inline+file → boot throw |
| `OIDC_CLIENT_CERT` (+`_FILE`) | oidc.js:203-204, 207 | selects 'cert' | — | presence → mode 'cert' (requires KEY) |
| `OIDC_CLIENT_KEY` (+`_FILE`) | oidc.js:203-204, 208 | cert only | — | cert without key → boot throw; KEY in secret/pkce config invisible (D-130-5); `_FILE` must be mode 0600 (oidc.js:145-149) |
| `OIDC_SSO_ONLY` | oidc.js:242 | all | false | true → password door 404 (reversible) |
| `OIDC_SCOPES` | oidc.js:241 | all | `'openid profile email'` | overrides the scope string |
| `OIDC_TRUST_TENANT_EMAIL` | oidc.js:246 | all | false | true → pinned-tenant members substitute for email_verified (guests exempt) |
| `OIDC_ISSUER_OVERRIDE` | oidc.js:232 | all | derived from tenant | **TEST-ONLY** (mock IdP) — never in production; documented as such in oidc.js:46-47 |
| `OIDC_TEST_CLOCK_TOKEN` | server.js:7531 | n/a | unset | **TEST-ONLY** (Phase 132 clock seam); gate for the internal clock route; not an operator var — document at most as a footnote, arguably exclude from the matrix (it is not an operator knob). |
`.env.example` additionally carries: `OIDC_ENABLED`, `OIDC_TENANT_ID`, `OIDC_CLIENT_ID`, `OIDC_CLIENT_SECRET`, `OIDC_SSO_ONLY`, `OIDC_TRUST_TENANT_EMAIL`, `OIDC_SCOPES` [VERIFIED: .env.example:160-182] — the matrix in DEPLOY.md must be a superset of this (add CERT/KEY and `_FILE` variants; also refresh the stale activation comment).

## SEED Discharge Map (SC4 skeleton — D-133-7)

SEED-261130 checklist items → where they land [VERIFIED: .planning/seeds/SEED-261130-oidc-token-auth-modes.md:60-69]:
| SEED item | Lands in |
|-----------|----------|
| Three-mode env-var alternatives / validation message | DEPLOY.md env-var matrix + "Choosing a mode" framing; boot-throws are the validation surface (oidc.js:211/218/221) — document them |
| PKCE always sent, modes additive | "Why PKCE always" rationale paragraph (D-133-1); technical truth: `code_verifier` sent in all three modes (oidc.js:464 unconditional; secret conditional at 460; assertion conditional at 474) |
| PKCE = documented default for self-hosters, nothing to rotate | "Choosing a mode" framing + rotation section (pkce row: nothing to rotate) |
| Entra setup: PKCE mode "Allow public client flows" = Yes + strict redirect-URI allowlisting | per-mode setup checklist, pkce branch |
| Entra setup: cert mode = upload cert public part | per-mode setup checklist, cert branch (Entra upload → x5t#S256 pairing via oidc.js:188/278-299; note gr8r sends x5t#S256 = SHA-256 of the cert DER, Entra accepts SHA-256 thumbprints) |
| Settings/validation messaging | oidcMode in /api/config + auth-page copy (D-133-3) |
| Fail-closed rules | activation-rule rewrite (three-mode truth) + merged AADSTS table |

## Validation Architecture

### Test Framework
| Property | Value |
|----------|-------|
| Framework | node:test (Node built-in), concurrency 2 |
| Config file | none (glob in package.json) |
| Quick run command | `node --test test/oidc-gates.test.mjs test/oidc-docs.test.mjs` |
| Full suite command | `npm test` |

### Phase Requirements → Test Map
| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| OIDC-12 | DEPLOY.md three-mode sections + matrix + AADSTS table + rotation present & pinned | static fs (docs pins) | `node --test test/oidc-docs.test.mjs` | ✅ (extend existing) |
| OIDC-13 | SEED checkboxes ticked + discharge map in SUMMARY | static fs (SEED file scan, optional pin) + manual SUMMARY | `node --test test/oidc-gates.test.mjs` | ❌ Wave 0 (new file) |
| D-133-5a | no credential in log sinks | static fs (grep-gate) | `node --test test/oidc-gates.test.mjs` | ❌ Wave 0 |
| D-133-5b | no `===` on credential contents | static fs (grep-gate) | `node --test test/oidc-gates.test.mjs` | ❌ Wave 0 |
| D-133-5c | no-oracle 404 shapes hold | dynamic (existing rows) + config-payload assertion | `node --test test/oidc-sso.test.mjs` | ✅ (extend optional) |
| D-133-3/4 | `/api/config` carries public `oidcMode` enum, no credential fields | dynamic spawned-server | `node --test test/oidc-gates.test.mjs` (or extend oidc-sso) | ❌ Wave 0 |

### Sampling Rate
- **Per task commit:** `node --test test/oidc-gates.test.mjs test/oidc-docs.test.mjs` (fast, static)
- **Per wave merge:** `npm test`
- **Phase gate:** full suite green before `/gsd-verify-work`

### Wave 0 Gaps
- [ ] `test/oidc-gates.test.mjs` — gates (a)/(b)/(c) + oidcMode payload assertion (covers D-133-5, D-133-3/4)
- [ ] Extend `test/oidc-docs.test.mjs` — pins for the reworked DEPLOY.md sections (note: existing pins on old prose WILL go red during the rework; that is the intended tripwire — update pins to new wording)
- [ ] No new fixtures or helpers needed — test/helpers/server.mjs + oidc-idp.mjs cover dynamic rows

## Security Domain

### Applicable ASVS Categories
| ASVS Category | Applies | Standard Control |
|---------------|---------|------------------|
| V2 Authentication | yes (docs describe the operator's auth setup) | Existing OIDC flow unchanged; docs must not weaken fail-closed rules |
| V3 Session Management | no | — |
| V4 Access Control | no | — |
| V5 Input Validation | yes (oidcMode ingest) | Strict enum gate client-side; server emits only the derived enum |
| V6 Cryptography | yes (gate (b)) | timing-safe compare discipline; never hand-roll |
| V14 Config | yes (env-var matrix, _FILE mode 0600 rule oidc.js:145-149) | Document owner-only key file requirement |

### Known Threat Patterns
| Pattern | STRIDE | Standard Mitigation |
|---------|--------|---------------------|
| Credential material in logs | Information Disclosure | Gate (a) grep-gate, permanent |
| Timing side-channel on credential compare | Information Disclosure | Gate (b) enforcing timing-safe discipline |
| Config oracle (revealing which var is missing) | Information Disclosure | Existing no-oracle 404 funnel; gate (c) references it; `oidcMode` public by D-133-4 (observable on the wire anyway) |

## Sources

### Primary (HIGH confidence — in-repo, read this session)
- oidc.js:1-67 header (env contract), 95-125 loadCredential, 191-248 readConfig/mode resolver, 223 mode enum, 278-300 assertion builder, 359-397 createOidc, 384 mode log line, 420-497 public surface/exchangeCode
- server.js:6843-6864 /api/config handler; 6866-6930 OIDC routes + errorRedirect; 356-394 OIDC consts + sink wiring; 373-377 timingSafeHex; 7530-7545 clock guard
- src/core/api.js:29-34/154-157/229-230 oidcEnabled pipeline; src/pages/auth.js:73/98/115/152 copy hooks; src/pages/settings.js (no OIDC surface)
- docs/DEPLOY.md:287-444 OIDC section; .env.example:160-182
- test/oidc-docs.test.mjs (docs-pin idiom); test/oidc-sso.test.mjs:865-892/953-981/1111-1117/1320 (no-oracle rows); test/oidc-config.test.mjs (boot-log pins); test/oidc-assertion.test.mjs; test/oidc-byte-pin.test.mjs
- .planning/seeds/SEED-261130-oidc-token-auth-modes.md; .planning/REQUIREMENTS.md:36-37,75-76; package.json:19

### Secondary (MEDIUM confidence)
- Microsoft Learn, "Microsoft Entra authentication & authorization error codes" (learn.microsoft.com/entra/identity-platform/reference-error-codes) — verified this session for AADSTS 50148, 7000215, 7000218, 700025, 700027, 7000222 [CITED: learn.microsoft.com/entra/identity-platform/reference-error-codes]

### Tertiary (LOW confidence)
- AADSTS9002327 — not found on the official reference page this session; semantics unverified.

## Assumptions Log

| # | Claim | Section | Risk if Wrong |
|---|-------|---------|---------------|
| A1 | AADSTS9002327 exists / is a public-client-flow error (as the ROADMAP names it) | Common Pitfalls 5, AADSTS table | A table row documents a wrong code — UAT drift (small fix per D-133-9); recommendation: source public-client rows from verified 7000218/700025 instead |
| A2 | Entra accepts x5t#S256 (SHA-256 thumbprint) for cert credentials uploaded via the portal | SEED discharge map | If Entra demanded SHA-1 x5t in some flow, cert-mode doc would mislead — but Phase 131 built/tests this against the mock IdP with x5t#S256 and the ROADMAP approved it; real-Entra check deferred to UAT per D-133-9 |
| A3 | Gate (b) whitelist (mode-enum compares + null checks) stays false-positive-free as code evolves | Common Pitfalls 2 | Future code with a legitimate credential-content compare would need a house timing-safe wrapper anyway (which the gate should then whitelist by pattern) — acceptable; review on any red |

## Open Questions

1. **Should `oidcMode` render as `null` or be omitted when OIDC is disabled?**
   - What we know: existing consumers read named fields from the flat payload; `null` mirrors `oidcEnabled:false` semantics; omitting keeps payload minimal.
   - Recommendation: emit `oidcMode: OIDC.enabled ? OIDC.config.mode : null` (explicit null) — self-documenting and matches the flat-flag style. Planner decision; no user confirmation needed.

2. **Exact AADSTS row set for the merged table.**
   - What we know: verified semantics for 7000215/7000218/700025/700027/7000222/50148 + the 4 email_verified rows; 9002327 unverified.
   - Recommendation: build the table from the verified rows; drop or re-derive the 9002327 row during doc writing (planner note in the doc task). Per D-133-9 real-Entra UAT catches any remaining drift.

## Environment Availability

Step 2.6: SKIPPED — no external dependencies (docs + one API field + static tests; node:test is built-in; `npm test` already the runner).

## Project Constraints (from AGENTS.md)

Global AGENTS.md directives relevant here: verify before inventing values (done — all seams read this session); no opportunistic fixes outside scope (the 5 pre-existing internal test-token routes' timing-safe debt is explicitly DEFERRED per CONTEXT — do not touch); update project documentation at each phase end (this phase IS the documentation phase); GSD cycle respected (plan exists before code).

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH — zero new deps; all seams read this session
- Architecture: HIGH — every integration point verified with line numbers
- Pitfalls: HIGH for in-repo items (grep-verified); MEDIUM for AADSTS external semantics (official page fetched, 9002327 gap logged)
- AADSTS code semantics: HIGH for the six verified codes (Microsoft Learn fetched this session), LOW for 9002327

**Research date:** 2026-11-30
**Valid until:** 2026-12-30 (docs/code stable; AADSTS semantics stable on Microsoft Learn)
