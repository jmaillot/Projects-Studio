# Phase 142: Tech-Debt Cleanup (W1–W3) - Pattern Map

**Mapped:** 2026-12-03
**Files analyzed:** 18 (touched/modified files + pin-test targets)
**Analogs found:** 12 / 15 code targets (planning/doc files have process analogs, not code analogs)

## ⚠️ CRITICAL PLANNING FINDING (W2 — read before planning Task 2)

**The entire `test/groups-sso.test.mjs` suite already runs in GENERIC mode.**
`oidcEnv()` (test/groups-sso.test.mjs:37) sets `OIDC_ISSUER_URL: idp.issuer` — per
oidc.js:292 (`const idp = issuerRaw ? 'generic' : 'entra'`), every one of the ~30
existing grant vectors derives `idp='generic'`. The suite header's "mock-Entra IdP"
comment (line 2) is a misnomer left from pre-139.

Consequences for D-08/D-09:
1. **After the structural gate, every existing grant test in this suite fails**
   (generic mode → skip pass → no grant). "Existing suite stays green" (D-09) is
   only achievable by converting the suite's default env to Entra mode, or by
   scoping the gate's effect in tests.
2. **A true Entra control vector cannot use the current mock IdP**: in entra mode
   the issuer hardcodes `https://login.microsoftonline.com/<tenant>/v2.0`
   (oidc.js:297-299) and `assertionAud` pins the MS token endpoint (oidc.js:350-352) —
   the mock at `idp.base` is unreachable and `runFlow`'s token exchange would hit the
   real MS endpoint. The test-only issuer override was deliberately deleted in
   Phase 140 (D-140-9, noted at oidc.js:293-296) — do NOT re-introduce it for the
   compare sites (D-16 byte-identical contract).
3. **Options the planner must choose between** for the Entra control (D-09 vector 2):
   - **(a) undici MockAgent / fetch interception** of `login.microsoftonline.com/*` inside the W2 test only (no source change, no override env);
   - **(b) runFlow-style direct-callback flow with a mocked token exchange** at the server boundary;
   - **(c) unit-level pin** of the gate decision function instead of a full flow (weaker — likely insufficient for D-09's "grant lands" assertion);
   - **(d) escalate to user**: D-09's "entra control → grant" may need a mock-MS capability that doesn't exist yet.
   Also decide the fate of the ~30 existing vectors: most likely convert `oidcEnv()`
   to an entra-flavored env (blocked by #2) or accept that only the flows exercising
   grants need the control path. **This must be resolved in planning, not discovered
   at execution.**

## File Classification

| New/Modified File | Role | Data Flow | Closest Analog | Match Quality |
|-------------------|------|-----------|----------------|---------------|
| `server.js` — `/api/config` echo (W3, ~:6875) | route/controller | request-response | `oidcMode` sibling in same payload (self) | exact — field added beside its template |
| `server.js` — groups gate (W2, :7044) | service (authz) | request-response | `resolveGroupsClaim` unmapped branch (same block) | exact — gate wraps existing code |
| `src/pages/auth.js` `ssoBtn()` (W3, :72-75) | component | request-response | `ssoBtn` itself + `renderAuth` icon-branch idioms (`ic()`) | exact |
| `src/locales/{en,fr,de,es,nl}.json` (W3, :981) | config (i18n) | — | sibling `page.auth.continueMicrosoft` keys (same files) | exact |
| `test/oidc-sso.test.mjs` :906-934 (W3 pin) | test | request-response | existing `oidcMode` pin block (:911-934) | exact — extend in place |
| `test/i18n-pages.test.mjs` TABLES (W3, :37-65) | test | — | existing oracle rows (:41-43) | exact — extend in place |
| `test/groups-sso.test.mjs` (W2 pins) | test | request-response | `runFlow` + criterion-5 regression pin (:382-405) | exact — see CRITICAL FINDING |
| `test/oidc-docs.test.mjs` (W2/W3 doc pins) | test | — | existing sentence pins (:114-128 style) | exact — extend in place |
| `docs/draft-sso-generic-idp.md` (W1) | doc (planning) | — | siblings in `.planning/research/` (e.g. `MAPPINGS-SPEC.md` style) | role-match (process move) |
| `docs/DEPLOY.md` § Generic OIDC (~:611-630) | doc | — | self (wording tweak in place) | exact |
| `docs/wiki/{en,fr}/deploy-sso-oidc.md` | doc | — | self + DEPLOY mirror convention | exact |
| `test/wiki-validation-134.test.mjs` (W1, :64-76) | test | file-I/O | self — **no edits required** (passes by absence) | n/a (read-only) |
| `.planning/STATE.md` :35-36, `.planning/v3.18-MILESTONE-AUDIT.md`, 141 artifacts (W1 refs) | planning doc | — | D-02 reference sweep; no code analog | process |
| `VALIDATION.md` ×4 (138–141, Nyquist) | planning doc | — | `/gsd-validate-phase` owns frontmatter | process |
| `oidc.js` (W3 source of `OIDC.config.idp`) | config source | — | **read-only** — :292/:345 already emit the enum; zero edits | n/a |

## Pattern Assignments

### `server.js` — `/api/config` `oidcIdp` echo (W3, D-03)

**Analog:** `oidcMode` field in the same payload — server.js:6869-6875 (verified verbatim):

```js
      /* Phase 133 (D-133-3/D-133-4): the boot-resolved token-endpoint auth
         mode — public because mode selection is observable on the wire
         (assertion vs secret vs none). Enum string only ('pkce'|'secret'|'cert',
         oidc.js:223), never credential content. Boot-frozen per D-130-9:
         read from OIDC.config resolved once at createOidc, never a fresh
         readConfig call at request time. Explicit null when disabled (OQ1). */
      oidcMode: OIDC.enabled ? OIDC.config.mode : null,
```

**Placement:** immediately after `oidcMode` (:6875), before `s3Enabled` (:6878). Mirror the comment block structure (phase/decision tag, enum values, boot-frozen rationale, null-when-disabled) with Phase 142/D-03 tags and `'entra'|'generic'` (source: oidc.js:345 `idp,`).

### `server.js` — groups-claim structural gate (W2, D-08)

**Analog:** the pass being gated — server.js:7044-7051 (verified verbatim):

```js
      const claimState = resolveGroupsClaim(claims);
      if (claimState.state === 'unmapped') {
        /* D-81-10: ONE fixed logWarn on overage — never claim content, GUIDs,
           or counts in the message. */
        if (claimState.reason === 'overage') logWarn('sso groups claim overage — treating as unmapped');
      } else {
        const mappings = await db.all('select group_guid, workspace_id, role, kind, team_id from group_mappings');
        const { grants, operatorFlag } = resolve(claimState.groups, mappings);
```

**Contract for the gate:**
- Insert immediately above `const claimState = resolveGroupsClaim(claims);` (:7044), INSIDE the existing callback `try` (:7013) — any throw funnels to `errorRedirect` (D-81-11 fail-closed).
- Gate condition is the enum: `OIDC.config.idp !== 'entra'` — never GUID-shape.
- Generic branch lands in the unmapped semantics already handled by the `unmapped` branch (no grant, no removals — SC5/D-82-4): either guard-branch or short-circuit.
- If logging: ONE fixed message, no claim content/GUIDs/counts (D-81-10 posture, per the overage logWarn above).
- Comment tag style: `/* Phase 142 (D-08): ... */` matching the block's existing comment idiom (:7034-7043).
- **Entra path byte-identical** (D-16).

### `src/pages/auth.js` — `ssoBtn()` per-provider branch (W3, D-04)

**Analog:** the function itself — src/pages/auth.js:67-79 (verified verbatim):

```js
/* Phase 30 (D-09/D-10): the Microsoft SSO entry renders ONLY when the server's
   /api/config ground truth says OIDC is enabled — never a client-side guess,
   and the false defaults keep it hidden until the config resolves. A real
   link (browser navigation) — the flow starts with a 302, not XHR. It is the
   only third-party sign-in: there is no Google/Apple button. */
export const ssoBtn = () =>
  api.oidcEnabled
    ? `<div class="social"><a class="btn btn-secondary btn-lg" href="/api/auth/oidc/start"><svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><rect width="6.4" height="6.4" fill="#F25022"/><rect x="7.6" width="6.4" height="6.4" fill="#7FBA00"/><rect y="7.6" width="6.4" height="6.4" fill="#00A4EF"/><rect x="7.6" y="7.6" width="6.4" height="6.4" fill="#FFB900"/></svg>${t('page.auth.continueMicrosoft')}</a></div>`
    : '';
/* Phase 133 (D-133-3) mode-aware sign-in hint was REMOVED from the UI at
   owner request (milestone-end UAT, 2026-12-01): ... The /api/config oidcMode field stays (boot-frozen enum, tested). */
```

**Branch shape:** keep the `entra` markup byte-identical for `api.oidcIdp === 'entra'`; `generic` → neutral icon via the project's `ic()` helper (auth.js imports `ic` from `../core/icons.js`, :4 — prefer `ic('key-round', …)` / `ic('globe', …)` over a new inline SVG, matching every other auth-screen icon usage like :178 `${ic('key-round', 20)}`) + `t('page.auth.continueGeneric')`.

**⚠️ Scope note (D-05):** `ssoBtn()` is called at THREE sites, not one: login card (:102), join-existing card (:120), signup card (:157). Branching inside `ssoBtn` changes all three. D-05 says "login card only; other call sites stay untouched (they never rendered the button)" — that premise is false: all three render it whenever `api.oidcEnabled`. The planner must either (a) interpret D-05 as "no NEW call sites; the shared render just becomes idp-aware everywhere" (recommended — smallest diff, consistent UI), or (b) add a parameter so only the login card passes the idp branch. Flag to user if (b).

### `src/locales/*.json` — new i18n key (W3, D-04)

**Analog:** the sibling key — `src/locales/en.json:981` (verified):

```json
  "page.auth.continueMicrosoft": "Continue with Microsoft",
```

Add `"page.auth.continueGeneric": "<native translation>"` adjacent to it in all 5 locales (`en,fr,de,es,nl` — same line number in each). Native-quality wording (user discretion), no literal back-translations.

### `test/oidc-sso.test.mjs` — `oidcIdp` pin (W3, D-06)

**Analog:** the existing `oidcMode` pin block — test/oidc-sso.test.mjs:906-934 (verified):

```js
/* Phase 133 (D-133-3/D-133-4): the public /api/config payload carries the
   boot-resolved oidcMode — explicit null when disabled (OQ1), the enum
   string ('pkce'|'secret'|'cert') when enabled, and NEVER credential
   content (T-133-01: no clientSecret-shaped field anywhere in the payload). ... */
test('gating: anonymous /api/config carries the boot-derived oidcMode enum (null disabled, pkce enabled) and no credential field (D-133-3/D-133-4)', async () => {
  const disabled = await startServer({ env: {} });
  const pkceSrv = await startServer({
    env: { OIDC_ENABLED: 'true', OIDC_TENANT_ID: 't-1', OIDC_CLIENT_ID: 'cid' },
  });
  ...
      const body = await res.json();
      assert.ok('oidcMode' in body, 'oidcMode is present in the payload');
      assert.equal(body.oidcMode, expected);
      assert.ok(
        body.oidcMode === null || ['pkce', 'secret', 'cert'].includes(body.oidcMode),
        'oidcMode is the enum or null',
      );
      const payloadStr = JSON.stringify(body);
      for (const cred of ['clientSecret', 'clientCert', 'clientKey', 'x5tS256', 'sec', 't-1']) {
        assert.ok(!payloadStr.includes(cred), `no credential-shaped content (${cred}) in the public payload`);
      }
```

**Extend, don't duplicate:** add a sibling test (or extend this one's matrix) pinning `oidcIdp`: `null` for `env: {}`, `'entra'` for the tenant env, `'generic'` for an issuer-bearing env (pattern: `OIDC_ISSUER_URL: 'https://...'`, cf. test/oidc-config.test.mjs:519 GENERIC const). Mirror the enum-membership assert with `['entra','generic']`.

### `test/i18n-pages.test.mjs` — English oracle row (W3, D-04/Pitfall 2)

**Analog:** the oracle table — test/i18n-pages.test.mjs:37-43 (verified):

```js
const TABLES = [
  /* ---- task 1: the authentication page ---- */
  [
    // the shell
    ['a11y.auth.toggleTheme', undefined, 'Toggle theme'],
    ['page.auth.legal', undefined, '© 2026 Projects Studio · Terms · Privacy'],
    ['page.auth.continueMicrosoft', undefined, 'Continue with Microsoft'],
```

`WAVE_FILES` (:33) includes `src/pages/auth.js` and `scanSource` runs over it — **adding `t('page.auth.continueGeneric')` to auth.js without an oracle row here makes i18n tests red**. Add `['page.auth.continueGeneric', undefined, '<en translation>']` next to line 43, in the same commit as the auth.js branch.

### `test/groups-sso.test.mjs` — W2 pin vectors (D-09)

**Analog:** the criterion-5 regression pin — test/groups-sso.test.mjs:379-405 (verified):

```js
/* Success criterion 5 regression pin: groups claim present but no mapping
   match → byte-identical to pre-milestone: same redirect, sso_login verb,
   zero group verbs, zero writes. */
test('regression pin: mapped-shape claim with no matching mapping is byte-identical (criterion 5)', async () => {
  const server = await startServer({ env: oidcEnv() });
  try {
    const { callback } = await runFlow(
      server,
      { sub: 'sub-reg', email: 'regression@example.com', email_verified: true, groups: ['e1111111-2222-3333-4444-555555555555'] },
      'code-reg',
    );
    assert.equal(callback.location, '/', 'same redirect as pre-milestone');
    assert.ok(sessionCookieOf(callback.cookies), 'session minted as usual');
    withDb(server.dbPath, db => {
      ...
      assert.equal(
        db.prepare("select count(*) as n from audit_log where actor_id = ? and action like 'group_%'").get(uid).n,
        0,
        'zero group delta rows ...',
      );
```

**Helpers already present:** `oidcEnv()` (:37 — **issuer-bearing ⇒ generic mode**, see CRITICAL FINDING), `runFlow` (:41-49, claims spread over token payload), `seedWorkspace`/`seedMapping` (:53-70), `withDb` assertions on `memberships`/`audit_log group_%` verbs. The generic-refusal vector (D-09 #1: GUID-shaped claim matching a stored `seedMapping` row → assert zero `group_%` audit rows, zero membership writes) follows this pin almost verbatim. The entra-control vector (D-09 #2) hits the mock-IdP limitation — see CRITICAL FINDING for options.

### `test/oidc-docs.test.mjs` — doc-contract pins (D-06/D-10)

**Analog:** sentence-pin style — test/oidc-docs.test.mjs:114-128 (verified pattern):

```js
    /`OIDC_TENANT_ID` \(Microsoft Entra\) or\s*\n`OIDC_ISSUER_URL` \(any standard OIDC provider\)/,
...
  assert.doesNotMatch(deploy, /complete variable\s*\nset \(`OIDC_TENANT_ID`, ...\)/, 'the stale secret-required activation rule must be gone');
```

Extend this file (never duplicate) with: (1) updated D-133-3 wording pin — mode disclosure boot-log/docs-only, button label may reflect the selector enum only; (2) DEPLOY UNMAPPED wording pin — "structurally gated (idp-enum), not shape-dependent". **Grep for the exact current sentences before editing prose** — pins assert exact wording (Pitfall 5). Accepted pre-existing lint errors at :219/:225 — do not reformat.

### `test/wiki-validation-134.test.mjs` (W1) — no edits

Verified WIKI-01 gate (test/wiki-validation-134.test.mjs:64-76): `fs.readdirSync(ROOT/docs)` diffed against `134-TRIAGE.md` membership. Removing `docs/draft-sso-generic-idp.md` turns it green **by absence with zero test edits**. Never weaken the gate (D-15).

### W1 mechanics (D-01/D-02/D-15)

- `docs/draft-sso-generic-idp.md` is **UNTRACKED** (verified: `git status --porcelain docs/` → `?? docs/draft-sso-generic-idp.md`). Plain `mv` + `git add .planning/research/draft-sso-generic-idp.md`; `git mv` will fatal. No history exists to preserve.
- Destination `.planning/research/` exists (verified — 20 sibling docs).
- Reference sweep (D-02): STATE.md:23/:36 + :35-36 (baseline re-base to 3174/0/32), `.planning/v3.18-MILESTONE-AUDIT.md`, 141 summaries/decisions naming the old path; leave 140-* artifacts as history (A2). Grep `docs/draft-sso-generic-idp` + `"accepted red"` + `3173` in the W1 commit.
- Draft file gains a one-line header note stating its new home and why.

### Docs (D-06/D-07/D-10)

- `docs/DEPLOY.md` § "Generic OIDC providers" — UNMAPPED sentence ~:620-621 ("A `groups` claim resolves **UNMAPPED** in generic mode: ... stays Entra-only in v3.18 (v3.19 candidate).") strengthened to idp-enum-gated wording; one-line disclosure-rule tweak.
- `docs/wiki/en/deploy-sso-oidc.md` (:18 has "the boot log only — never in the UI") + `docs/wiki/fr/deploy-sso-oidc.md` mirror 1:1, summary-level, plus the one-sentence generic-button caption note (screenshot kept as-is, D-07).

## Shared Patterns

### Boot-frozen enum disclosure on `/api/config` (D-130-9 lineage)
**Source:** server.js:6869-6875 (`oidcMode`), oidc.js:336-345 (config object)
**Apply to:** W3's `oidcIdp` — enum string only, resolved once at `createOidc`, explicit `null` when disabled, comment block mirroring the D-133-3 template.

### Fail-closed security surfaces: structural gate + fixed-message logging
**Source:** server.js:7034-7051 (unmapped branch + D-81-10 logWarn), callback `try` at :7013
**Apply to:** W2 gate — enum-based condition, inside the try, ONE fixed logWarn max, no claim content in messages.

### Doc-contract pins live beside the code, same commit
**Source:** test/oidc-docs.test.mjs pins ↔ DEPLOY.md/wiki prose; test/oidc-sso.test.mjs:911 ↔ server.js:6875
**Apply to:** W2 and W3 — every prose tweak and wire field lands with its pin in the same commit (D-06/D-10 mandate).

### i18n contract: source scan + en-oracle + 5 locales move together
**Source:** test/i18n-pages.test.mjs:12/:33/:43, src/locales/*.json:981
**Apply to:** W3 — `t('page.auth.continueGeneric')` in auth.js ⇒ oracle row + 5 locale keys in the same commit.

### Atomic per-concern commits
**Source:** repo convention (CONTEXT.md code_context) — `docs(...)`/`fix(...)` prefixes; verification via `flock /tmp/gr8r-test.lock npm test`; per-task suite runs: `node --test test/<touched>.test.mjs`.

## No Analog Found

| File | Role | Data Flow | Reason |
|------|------|-----------|--------|
| Entra-mode mock IdP flow (D-09 control vector) | test infrastructure | request-response | No entra-mode test flow exists anywhere — every SSO test suite runs generic mode against the mock; the entra issuer/aud hardcode microsoftonline.com (oidc.js:297-352) and D-140-9 deleted the test-only override. **Planner must pick an option from the CRITICAL FINDING.** |
| VALIDATION.md promotion | planning process | — | Process artifact; `/gsd-validate-phase` owns it (D-11) |
| `.planning/research/` doc header note | doc | — | Trivial; no convention exists — one-line note per D-02 |

## Metadata

**Analog search scope:** `server.js`, `oidc.js`, `src/pages/`, `src/locales/`, `test/`, `test/helpers/`, `docs/`, `.planning/research/`
**Files read verbatim:** src/pages/auth.js (full), server.js:6845-6904 + 7010-7089, oidc.js:280-364, test/oidc-sso.test.mjs:890-934, test/i18n-pages.test.mjs:1-65, test/groups-sso.test.mjs:1-94 + 360-405, test/wiki-validation-134.test.mjs:55-84, src/locales/en.json:978-985, test/helpers/oidc-idp.mjs (grep)
**Pattern extraction date:** 2026-12-03
