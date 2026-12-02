# Phase 141: Operator Surface, Recipes & Real-IdP Ship Gate - Pattern Map

**Mapped:** 2026-12-02
**Files analyzed:** 12 (1 code create/edit, 2 test edits, 8 doc edits, 1 new phase artifact, plus 2 planning docs already amended)
**Analogs found:** 12 / 12 (this is a docs-validation phase — for every file the closest analog is *that same file's* existing house pattern, plus one artifact precedent)

**Tracking check:** every analog path below is git-tracked (`git ls-files -- <path>` non-empty for `oidc.js`, `test/oidc-config.test.mjs`, `test/oidc-docs.test.mjs`, `.env.example`, `docs/DEPLOY.md`, both `deploy-sso-oidc.md`, both `deploy-quickstart.md`, `README.md`, `src/core/wiki-md.js`). No gitignored mirror path is named anywhere in this document.

**Anchor corrections applied (verified this session, RESEARCH offsets where noted):**
- `no-regex-spaces` pre-existing violations are at `test/oidc-docs.test.mjs:203` and `:209`, **not** `:200/:206` (verified with `npx eslint test/oidc-docs.test.mjs` → `203:5`, `209:5`). Do not touch those two lines.
- `.planning/REQUIREMENTS.md` rulings 4 & 5 and `.planning/ROADMAP.md` Phase-141 SC4 are **already committed** (`a83f85a4`, `1e4c6bb5`). The "amendment lands as part of this phase" work is done — see §12; verify, do not redo.
- `docs/wiki/fr/deploy-quickstart.md` carries the Entra phrase on `:138-139`, not `:131` (the EN file is on `:131`). Both are one-line edits.

## File Classification

| New/Modified File | Role | Data Flow | Closest Analog | Match Quality |
|-------------------|------|-----------|----------------|---------------|
| `oidc.js` — `ensureDisco()` (MODIFY `:552-555`, one expression) | service (discovery client) | request-response (fetch → cached doc + exact compare) | the same function, `oidc.js:552-564`; issuer build `:297-299`; validator `:221-243` | exact |
| `test/oidc-config.test.mjs` (EXTEND — 1 new trailing-slash vector) | test | batch (rule-table / stubbed-fetch vectors) | `T14` generic cert discovery vector, `test/oidc-config.test.mjs:561-604`; simpler `buildAuthUrl (i)` stub `:647-667` | exact |
| `.env.example` — SSO block (MODIFY `:159-201`) | config (operator surface) | transform (template consumed by `readConfig`) | the same block `:159-201`; `OIDC_TRUST_TENANT_EMAIL` contiguous comment `:192-199` | exact |
| `docs/DEPLOY.md` — §5 (RESTRUCTURE `:339-600`) + TOC `:24-25` | documentation (canonical) | static content, read whole-file by doc-contract tests | §5 itself `:339-600`; `#### Entra group mapping` `:544` as the existing `####` precedent | exact |
| `docs/wiki/en/deploy-sso-oidc.md` (MODIFY: env row, activation, +1 `##` section) | documentation (derived, EN) | static content, mirrored 1:1 with FR | the same page `:1-17` (front matter + derived-from note), `:107-123` (env table), `:54-60` (activation) | exact |
| `docs/wiki/fr/deploy-sso-oidc.md` (same, FR mirror) | documentation (derived, FR) | static content, ordinal-mirrored | the same page `:1-18`, `:114-129`, `:58-65` | exact |
| `docs/wiki/en/deploy-quickstart.md` (`:131`) | documentation (derived, EN) | static content, one line | the "Next steps" list `:125-131` | exact |
| `docs/wiki/fr/deploy-quickstart.md` (`:138-139`) | documentation (derived, FR) | static content, one line | the "Étapes suivantes" list `:132-139` | exact |
| `README.md` (`:27`) | documentation (root) | static content, one bullet line | the self-hosted bullet list `:25-30` | exact |
| `test/oidc-docs.test.mjs` (REWRITE 2, ADD ~6 `test()` blocks) | test (doc-contract) | batch (whole-file `assert.match` / `doesNotMatch`) | the file's own conventions: fixtures `:24-27`, A1 `:106-118`, A2 `:217-231`, TRUST block `:75-84` | exact |
| `.planning/phases/141-.../141-SMOKE.md` (NEW) | phase artifact (evidence report) | manual evidence capture (two provider blocks) | `140-VERIFICATION.md:1-70` (front matter + status/evidence tables) | role-match (report shape, not content) |
| `.planning/phases/141-.../141-VERIFICATION.md` (NEW at verify time) | phase artifact (verdict report) | links the smoke, does not duplicate | `140-VERIFICATION.md` (`## Goal Achievement`, evidence tables, `Status: passed`) | role-match |
| `.planning/REQUIREMENTS.md`, `.planning/ROADMAP.md` (VERIFY-02 amendment) | planning doc | static content | **already applied** — `REQUIREMENTS.md:10,11,40`, `ROADMAP.md:69` | n/a (verify only) |

## Pattern Assignments

---

### 1. `oidc.js` — the D-141-14 discovery-join fix

**Role:** service (discovery client) · **Data flow:** request-response
**Analog:** `ensureDisco()` itself (`oidc.js:552-564`), bounded by `validateIssuerUrl` (`:221-243`) and the generic issuer build (`:297-299`).

**Current lines to change** (`oidc.js:552-555`, verified):
```js
  async function ensureDisco() {
    if (disco) return disco;
    const doc = await fetchJson(`${config.issuer}/.well-known/openid-configuration`);
    if (doc.issuer !== config.issuer) throw new Error('oidc discovery issuer mismatch');
```

**The validator contract that must NOT change** (`oidc.js:239-242`):
```js
  if (/\/{2,}$/.test(raw)) {
    throw new Error(`${ISSUER_PREFIX}OIDC_ISSUER_URL — more than one trailing slash; exactly one is allowed on any issuer form (D-139-9)`);
  }
  return raw;
```
**…and the verbatim issuer it feeds** (`oidc.js:297-299`):
```js
  const issuer = idp === 'generic'
    ? validateIssuerUrl(issuerRaw)
    : `https://login.microsoftonline.com/${tenantId}/v2.0`;
```
**…and the second exact compare that must keep looking at the raw issuer** (`oidc.js:464`):
```js
  if (claims.iss !== issuer) return { ok: false, reason: 'iss' };
```

**Target shape** (RESEARCH §1.6 — one statement, nothing else touched):
```js
    // Strip ONE terminating slash for the metadata request only
    // (RFC 8414 §3.1 / OIDC Discovery 1.0 §4.1). config.issuer and the
    // `===` compare below stay verbatim (Discovery §4.3 / §7.2).
    const discoBase = config.issuer.replace(/\/$/, '');
    const doc = await fetchJson(`${discoBase}/.well-known/openid-configuration`);
    if (doc.issuer !== config.issuer) throw new Error('oidc discovery issuer mismatch');
```

**Copy:** the surrounding idiom — a local const + decision-comment block above an existing statement (same style as `oidc.js:283-299`), and the value-free literal error string left byte-identical.
**Change:** only the URL argument of `fetchJson`. Do **not** touch `config.issuer`, `:555`, `:464`, `:297-299`, the Entra derivation, or `resolveEmailTrust`.
**Proves it:** the new vector in `test/oidc-config.test.mjs` (§2) + `node --check oidc.js` + `node --test test/oidc-config.test.mjs test/oidc-assertion.test.mjs test/oidc-byte-pin.test.mjs` (Entra byte-goldens must stay green).

**Risk:** the Entra issuer has no trailing slash ⇒ `replace(/\/$/,'')` is a no-op, but if someone "tidies" it into `config.issuer = config.issuer.replace(...)` the Auth0/Authentik `===` compare and every `oidc_identities.issuer` row change meaning. This is a security constant (Discovery §7.2), not formatting.

---

### 2. `test/oidc-config.test.mjs` — trailing-slash regression vector

**Role:** test · **Data flow:** batch (stubbed-fetch vectors)
**Analog:** `T14` generic cert discovery vector, `test/oidc-config.test.mjs:561-604` (best match: it captures every fetch and asserts on URLs).

**Stub shape to copy** (`:571-604`, abridged):
```js
  const calls = [];
  const realFetch = globalThis.fetch;
  globalThis.fetch = async (u, init = {}) => {
    calls.push({ url: String(u), init });
    if (String(u).endsWith('/.well-known/openid-configuration')) {
      return {
        ok: true,
        status: 200,
        json: async () => ({
          issuer: cfg.issuer,
          jwks_uri: `${cfg.issuer}/jwks`,
          token_endpoint: `${cfg.issuer}/token`,
          authorization_endpoint: `${cfg.issuer}/authorize`,
        }),
      };
    }
    return { ok: true, status: 200, json: async () => ({ id_token: 'x' }) };
  };
  try {
    await oidc.exchangeCode('code', 'verifier', 'https://app/cb');
  } finally {
    globalThis.fetch = realFetch;
  }
  assert.ok(calls[0].url.endsWith('/.well-known/openid-configuration'), 'first fetch is discovery');
```
Supporting conventions in the same file: `BASE` (`:55`), `configOf` (`:57-60`), `GENERIC` (`:519`), `assert.throws(..., err => ...)` with a message regex naming vars verbatim (`:521-526`).

**Existing slash-shape vectors to sit beside** (`:461-478`) — validator only, no discovery:
```js
const ISSUER_ACCEPTANCES = [
  ['origin form, one trailing slash (D-139-9)', 'https://auth.example.com/'],
  ['path-bearing form, one trailing slash (D-139-9)', 'https://idp.example.com/realms/x/'],
  ...
```

**New vector (about 15 lines, one `test()`)** — recommended shape:
1. `createOidc({ ...BASE, OIDC_ISSUER_URL: 'http://127.0.0.1:9/application/o/slug/' })` (drop `BASE`'s `OIDC_TENANT_ID` via spread order — see `GENERIC` at `:519`, which sets `OIDC_TENANT_ID: undefined`; you **must** override it or the ambiguity throw fires).
2. Stub `fetch` exactly like `T14`, returning `issuer: cfg.issuer` **with the slash**.
3. Trigger discovery (`await oidc.buildAuthUrl(...)` is the cheapest path — see `:647-667`; it fails closed on missing `authorization_endpoint`, so include that field).
4. Assert: the discovery request equals the slash-stripped form, the raw issuer still matches exactly (swap `doc.issuer` to the un-slashed value in a second call and assert it **throws** `/oidc discovery issuer mismatch/`), and the fetch succeeded.

**Copy:** the save/restore-`fetch`-in-`finally` discipline, `calls.push` URL capture, `endsWith('/.well-known/openid-configuration')` matcher, and a decision-id comment above the block (`:559` style).
**Change:** nothing in the harness; add one vector + its negative sibling.
**Proves it:** `node --test test/oidc-config.test.mjs`.

**Risk (subtle, will bite):** a naive `assert.ok(!calls[0].url.includes('//'))` is **always false** — `http://` contains `//`. Assert on the intended exact string, or on `new URL(calls[0].url).pathname` not containing `//`, or `calls[0].url.slice(calls[0].url.indexOf('://') + 3)`.
**Second risk:** `GENERIC` at `:519` only neutralises `OIDC_TENANT_ID` because `BASE` (`:55`) sets it; if the new vector spreads `{ ...BASE, OIDC_ISSUER_URL: ... }` without `OIDC_TENANT_ID: undefined`, `readConfig` throws the ambiguity error at `oidc.js:289-291` and the test fails for the wrong reason.

---

### 3. `.env.example` — dual-selector SSO block

**Role:** config (operator surface) · **Data flow:** transform (template)
**Analog:** the same block, `.env.example:159-201`.

**Current head + activation comment** (`:159-163`, `:170-177`, verified):
```
# ---- Single sign-on with Microsoft Entra (optional) ----
# SSO turns on only when OIDC_ENABLED=true AND the base set (OIDC_TENANT_ID,
# OIDC_CLIENT_ID) is present. A partial base set is treated exactly like a
# disabled one. The credential variable only SELECTS the token-endpoint auth
```
```
# Full walkthrough (per-mode checklists, env-var matrix, AADSTS diagnosis
# table, rotation runbooks) in DEPLOY.md, section
# "Optional: single sign-on with Microsoft Entra".
# Redirect URI to register in the Azure portal:
#   https://<PRJSTUDIO_HOST>/api/auth/oidc/callback
OIDC_ENABLED=false
OIDC_TENANT_ID=
OIDC_CLIENT_ID=
```

**The adjacency constraint — the `OIDC_TRUST_TENANT_EMAIL` block is contiguous** (`:192-199`, verified):
```
# true = a pinned-tenant member's email is trusted without the Azure AD
# `email_verified` claim (work/school tokens omit it). Guests — identities
# ... (7 comment lines) ...
OIDC_TRUST_TENANT_EMAIL=false
```
Pinned by `test/oidc-docs.test.mjs:76-77`:
```js
  const block = envExample.match(/(?:^|\n)(#[^\n]*\n)+OIDC_TRUST_TENANT_EMAIL=/);
  assert.ok(block, 'the comment block directly above OIDC_TRUST_TENANT_EMAIL= must exist');
```
→ Insert `OIDC_ISSUER_URL` **above** `:192`, never between the comment and the variable.

**The line-wrap constraint — the activation comment is pinned literally** (`test/oidc-docs.test.mjs:218-222`, verified):
```js
  assert.match(
    envExample,
    /SSO turns on only when OIDC_ENABLED=true AND the base set \(OIDC_TENANT_ID,\s*\n# OIDC_CLIENT_ID\) is present/,
    'the corrected activation comment (base set, no secret)',
  );
```
Note the literal `,\s*\n# ` — the new comment's wrap and the new regex must be written together, same commit (D-141-7).

**Edit plan (from RESEARCH §7.2, verified against the file):** neutralise the `:159` header and `:172` DEPLOY pointer (neither is test-pinned — `grep "Single sign-on" test/` = 0 hits), rewrite `:160-162` to the dual-selector rule, insert the five issuer examples + `OIDC_ISSUER_URL=` between `:176` (`OIDC_TENANT_ID=`) and `:177` (`OIDC_CLIENT_ID=`), leave `:178-199` byte-identical.

**Issuer example values to copy verbatim** (RESEARCH §2/§3/§7.2): `https://accounts.google.com`, `https://<your-org>.okta.com`, `https://<host>/realms/<realm>`, `https://<host>/application/o/<slug>/` (slash shown truthfully), `https://<tenant>.auth0.com/` (slash shown truthfully).
**Copy:** the `# ---- … ----` section-marker style, the `# ->` mode bullet alignment, the `VAR=` empty-value convention.
**Change:** activation sentence + neutral header + selector pair + examples. Not the credential or TRUST blocks.
**Proves it:** `node --test test/oidc-docs.test.mjs` (rewritten A2 + new examples pin).

**Risk:** inserting examples immediately after `:177` is also legal, but anything that lands **between** `:191` (`OIDC_SSO_ONLY=false`) and `:192` severs the TRUST comment block. Also `:189` ("the Microsoft button becomes the only door") and `:173` ("Azure portal") are Entra-flavoured — discretionary to neutralise, **not** test-pinned.

---

### 4. `docs/DEPLOY.md` — §5 restructure (`:339-600`) + TOC (`:24-25`)

**Role:** documentation (canonical) · **Data flow:** static content read whole-file by `test/oidc-docs.test.mjs`
**Analog:** §5 itself; `#### Entra group mapping` (`:544`) is the existing `####` precedent; `## 6. Start it` (`:602`) is the hard right edge.

**Current heading + intro** (`:339-344`, verified):
```markdown
### Optional: single sign-on with Microsoft Entra

The app can delegate sign-in to a Microsoft Entra (Azure AD) tenant via OpenID Connect.
Users then click **Continue with Microsoft** on the sign-in page and any invitation
surface; the button appears **only** when the server config below is complete — nothing
is rendered from a client-side guess.
```

**Current activation rule (must be rewritten, D-141-7)** (`:370-374`):
```markdown
**Activation rule:** SSO turns on only when `OIDC_ENABLED=true` **and** the base set
(`OIDC_TENANT_ID`, `OIDC_CLIENT_ID`) is present. `OIDC_CLIENT_SECRET` is NOT part of the
activation set: with the base set alone the app runs in `pkce` mode. A partial base set
(missing tenant or client ID) is treated exactly like a disabled one — the routes answer
a plain 404 and reveal nothing (fail-closed, no-oracle).
```
Keep the "`OIDC_CLIENT_SECRET` is NOT part of the activation set … runs in `pkce` mode" half verbatim — `test/oidc-docs.test.mjs:112-116` pins it and it is still true.

**Env matrix to extend additively** (`:422-432`; add one `OIDC_ISSUER_URL` row, keep the 9 existing rows and the `| Variable | Modes | Default | Effect |` header):
```markdown
| Variable | Modes | Default | Effect |
|----------|-------|---------|--------|
| `OIDC_ENABLED` | all | `false` | Master switch: `false` → SSO off, routes answer 404 |
| `OIDC_TENANT_ID` | all | — (required) | Entra tenant GUID; missing → SSO off (no-oracle) |
| `OIDC_CLIENT_ID` | all | — (required) | Application (client) ID; missing → SSO off (no-oracle) |
```

**Demotion precedent** (`:544`): `#### Entra group mapping` → `##### Entra group mapping`; heading **text** stays verbatim so the GitHub slug `entra-group-mapping` (and TOC `:25`) survives.

**TOC to edit** (`:24-25`, verified):
```markdown
   - [Optional: single sign-on with Microsoft Entra](#optional-single-sign-on-with-microsoft-entra)
   - [Entra group mapping](#entra-group-mapping)
```

**Target tree:** copy RESEARCH §5.2 verbatim as the task list. Placement rule: mode/activation/matrix/PKCE/flow-state/SSO-only stay at `###` (they govern both selectors); `:390-418` (Entra registration + per-mode steps), `:461-476` (linking policy, work/school, guest carve-out), `:478-499` (AADSTS), `:501-515` (rotation), `:517-542` (Entra smoke list) move under `#### Microsoft Entra`; `:544` demotes to `#####`; then `#### Generic OIDC providers` with the four behaviour rules + COMPAT-04 table + `prompt=select_account` note + `##### Google|Okta|Keycloak|Authentik` + Auth0 table row.

**Copy:** the `**Bold lead-in.**` paragraph convention, the `####`/`#####` depth introduced at `:544`, the markdown-table shape at `:422-432`.
**Change:** the title, the intro sentence (`:341`), the activation rule, the TOC anchor, and the section nesting. **Move, do not reflow** — see risk below.
**Proves it:** `node --test test/oidc-docs.test.mjs` (12 Entra pins unchanged + 2 rewrites + new title/subsection/COMPAT-04 pins).

**Risks (this is the riskiest file in the phase):**
1. **The 12 surviving Entra pins are wrap-sensitive.** Several regexes span a line break (`\s*\n`): `:114`, `:126`, `:133`, `:137`, `:139`, `:168`, `:171-172`, `:182`, `:203`, `:209`, `:212-213`. Cut/paste blocks **byte-preserving**; any reflow during the move turns green pins red and looks like a doc bug.
2. **TOC has no test.** `#optional-single-sign-on-oidc` is a human-only check (RESEARCH §5.3). Verify by eye or render.
3. **Long single-line table rows** (`:424-432` are 150-250 char lines). Adding the `OIDC_ISSUER_URL` row must not rewrap its neighbours.
4. `:540-542` (the Entra smoke list's "base set … blank") moves under Entra and stays factually fine there; do not "fix" it into the dual-selector rule — the generic negative check lives in `141-SMOKE.md`.
5. `WIKI-16` requires the 0–22 numbered sections to survive; the SSO block stays a `###` under §5 and gains only `####`/`#####` (CONTEXT locked invariant).

---

### 5. `docs/wiki/en/deploy-sso-oidc.md` + `docs/wiki/fr/deploy-sso-oidc.md` — generic summary + accuracy

**Role:** documentation (derived, EN/FR 1:1) · **Data flow:** static content; ordinals must mirror
**Analog:** the pages' own front matter + derived-from note (EN `:1-17`, FR `:1-18`) and env table (EN `:107-123`, FR `:114-130`).

**Front matter + the canonical-source contract** (EN `:1-11`, verified):
```markdown
---
title: SSO / OIDC (Three-Mode Operator Guide)
section: developer-guide
order: 3
lang: en
slug: deploy-sso-oidc
---

<!-- Derived from docs/DEPLOY.md §5 (single sign-on, OIDC operator surface, Entra group mapping); canonical lives there, any divergence is a defect in this page. -->
```

**The FENCE sentences that MUST survive byte-identical** (EN `:16-17`, FR `:17-18`):
```markdown
is rendered from a client-side guess. This mode disclosure lives in the documentation and
the boot log only — never in the UI.
```
```markdown
côté client. Cette divulgation de mode vit dans la documentation et le log de boot
uniquement — jamais dans l’interface.
```
Pinned by `test/wiki-phase-gate.test.mjs:550-561` on whitespace-flattened text:
```js
const flat = s => s.replace(/\s+/g, ' ');
assert.ok(en.includes('mode disclosure lives in the documentation and the boot log only'));
assert.ok(en.includes('never in the UI'));
assert.ok(fr.includes('divulgation de mode vit dans la documentation et le log de boot'));
assert.ok(/jamais dans l[’']interface/.test(fr));
```
Also `SSO_UI_PROBES` (`:565-578`) forbid a new section claiming the UI shows the mode.

**Env table to extend** (EN `:112-122`, FR `:119-129`) — add an `OIDC_ISSUER_URL` row in both languages; the census (`test/wiki-validation-134.test.mjs:210,224-227`) makes this mandatory the moment DEPLOY.md names the var.

**Stale activation sentence to update in both languages** (EN `:56-60`, FR `:60-65`):
```markdown
SSO turns on only when `OIDC_ENABLED=true` **and** the base set
(`OIDC_TENANT_ID`, `OIDC_CLIENT_ID`) is present. `OIDC_CLIENT_SECRET` is NOT part of the
activation set: with the base set alone the app runs in `pkce` mode.
```
Not test-pinned (`grep "base set" test/` hits only `oidc-docs`), so it will drift silently if skipped (RESEARCH P12).

**Second unpinned stale spot RESEARCH missed** — the intro's numbered list also says "the base set" (EN `:21-23`: "It renders only when `OIDC_ENABLED` and the base set are present"; FR `:22-24`: "l'ensemble de base"). Fix it in the same commit or the page contradicts itself two paragraphs above its own activation section.

**Insertion point for the new `##` section** (ordinal-identical in both languages): EN immediately before `:124` (`## Why PKCE always`), FR immediately before `:131` (`## Pourquoi PKCE toujours`). Proposed headings and content rules: RESEARCH §6.3.

**Copy:** front-matter keys in the same order, the `##` heading style and "Default verified against `oidc.js` `readConfig()`" framing, the relative-link style already used in the page.
**Change:** +1 `##` section, +1 env-table row, the activation paragraph, the intro list.
**Proves it:** `node --test test/wiki-validation-134.test.mjs test/wiki-phase-gate.test.mjs test/wiki-structure.test.mjs test/wiki-screenshots.test.mjs` → WIKI-03/15/16 green; **WIKI-01 stays red by design** (untracked `docs/draft-sso-generic-idp.md`).

**Risks:**
1. **Ordinal drift.** An insert at EN `:124` that lands at FR `:130` breaks the 1:1 mirror; no test pins ordinals for this page, so it is a silent defect (`test/wiki-structure.test.mjs` checks registration, not ordinals).
2. **`#####` is safe** — `src/core/wiki-md.js:179` accepts `#{1,6}` and renders `<h5>`; the search index harvests only `<h[1-4]>` (`src/core/wiki-site.js:163-174`), so no test breaks, but H5s are not search entries (RESEARCH §6.6). The wiki summary should stay `##` + prose/bullets, not `#####`.
3. **Do not restate the recipes** — `D-141-6` + the `invented` census direction (`wiki-validation-134:226-227`): a recipe in the wiki that names a var DEPLOY lacks fails the build, and a duplicated recipe is a second source of truth.
4. **FENCE-adjacent edits**: the intro paragraph containing the FENCE sentence also carries the stale Entra-only framing ("delegate sign-in to a Microsoft Entra (Azure AD) tenant", EN `:13`, FR `:13-14`). Reword **around** the fence sentences; never the two sentences themselves.

---

### 6. `docs/wiki/en/deploy-quickstart.md` (`:131`) + `docs/wiki/fr/deploy-quickstart.md` (`:138-139`)

**Role:** documentation (derived) · **Data flow:** static content, one line each
**Analog:** the "Next steps" list in each file.

**EN** (`:127-131`, verified):
```markdown
1. [First Run & Accounts](deploy-first-run-accounts.md) — post-boot checks, creating
   accounts and workspaces, SMTP.
2. [Backups & Restore](deploy-backups-restore.md) — set up backups **before** you go
   live; a Docker volume is not a backup.
3. [SSO / OIDC](deploy-sso-oidc.md) — optional single sign-on with Microsoft Entra.
```
**FR** (`:138-139`, verified):
```markdown
3. [SSO / OIDC](deploy-sso-oidc.md) — authentification unique optionnelle avec Microsoft
   Entra.
```
**Copy:** the numbered-list link style and the "link — short description" dash convention.
**Change:** only the description → provider-neutral ("optional single sign-on (Microsoft Entra or any standard OIDC provider)" / "authentification unique optionnelle (Microsoft Entra ou tout fournisseur OIDC standard)"). No test pin.
**Proves it:** `grep -c 'single sign-on with Microsoft Entra' docs/wiki/en/deploy-quickstart.md docs/wiki/fr/deploy-quickstart.md` → 0, plus the wiki gates.

**Risk:** FR wraps the phrase across `:138-139`; edit both physical lines or the list renders with a dangling word.

---

### 7. `README.md` (`:27`)

**Role:** documentation (root) · **Data flow:** static content, one bullet
**Analog:** the self-hosted bullet list (`:25-30`).

**Current** (`:27-28`, verified):
```markdown
- **Accounts and roles.** Sign in with email and password (or Microsoft Entra SSO — OIDC with
  `pkce`, `secret` or `cert` modes). Owners, admins, members and guests each see and change
```
**Copy:** the bold-lead-in bullet + parenthetical convention.
**Change:** "Microsoft Entra SSO" → "Microsoft Entra or any standard OIDC provider" (keep the `pkce`/`secret`/`cert` parenthetical intact; it is still accurate).
**Proves it:** no test pin (`WIKI-16`'s README mirrors, `test/wiki-validation-134.test.mjs:273-287`, check env vars / start command / section headings — not this phrase); verify by `grep -c 'Microsoft Entra SSO' README.md` → 0.

---

### 8. `test/oidc-docs.test.mjs` — doc-contract edits

**Role:** test (doc-contract) · **Data flow:** batch (`assert.match` over whole-file fixtures)
**Analog:** the file's own conventions.

**Fixtures read once at module load** (`:24-27`, verified):
```js
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = rel => fs.readFileSync(path.join(REPO, rel), 'utf8');
const deploy = read('docs/DEPLOY.md');
const envExample = read('.env.example');
```

**The two assertions to rewrite (exactly these; nothing else).**

A1 — DEPLOY activation (`:106-118`, verified):
```js
test('DEPLOY.md activation rule rewritten: ENABLED + tenant + clientId, secret NOT required', () => {
  assert.match(
    deploy,
    /SSO turns on only when `OIDC_ENABLED=true` \*\*and\*\* the base set\s*\(`OIDC_TENANT_ID`, `OIDC_CLIENT_ID`\) is present/,
    'activation = ENABLED + tenant + clientId (oidc.js readConfig ground truth)',
  );
  assert.match(
    deploy,
    /`OIDC_CLIENT_SECRET` is NOT part of the\s*\nactivation set: with the base set alone the app runs in `pkce` mode/,
    'the secret is explicitly excluded from the activation set',
  );
  assert.doesNotMatch(deploy, /complete variable\s*\nset \(`OIDC_TENANT_ID`, `OIDC_CLIENT_ID`, `OIDC_CLIENT_SECRET`\)/, 'the stale secret-required activation rule must be gone');
});
```
→ Rename the test title (it must stop saying "tenant + clientId"), pin the dual-selector sentence, and **keep the second `assert.match` byte-identical** (`OIDC_CLIENT_SECRET` still not part of the set — still true). Keep the `doesNotMatch` as-is.

A2 — `.env.example` activation (`:217-231`, excerpt `:218-222` above) → mirror the new comment's exact wrap, including `\s*\n#`.

**New pins to add (one `test()` per contract area, RESEARCH §4.2):** section title + subsections; dual-selector rule in DEPLOY; generic behaviour rules (`email_verified` literal, no substitution, fix-at-IdP, `OIDC_TRUST_TENANT_EMAIL` no-effect, groups UNMAPPED); AADSTS-sited-under-Entra; COMPAT-04 table (4 rows + `prompt=select_account`); `.env.example` both selectors + 5 issuer examples; trailing-slash statement.

**The 12 pins that must stay verbatim** (do not open these blocks): `:29-41`, `:43-50`, `:52-65`, `:67-73`, `:75-84`, `:97-104`, `:120-127`, `:129-142`, `:144-162`, `:164-173`, `:175-196`, `:198-215`.

**Copy:** module-load fixtures, one `test()` per contract area, `assert.match(whole file, /sentence/, 'why')` phrasing, negative assertions via `assert.doesNotMatch`.
**Change:** A1 + A2 wording; add new blocks at the end (the matrix test at `:144-152` is additive — it enumerates 9 vars and forbids none, so an `OIDC_ISSUER_URL` row needs no change there).
**Proves it:** `node --test test/oidc-docs.test.mjs` (14 pass today → 14 + new).

**Risks:**
1. **`no-regex-spaces` is live at `:203` and `:209`** (verified by eslint). Do not edit those lines; in new regexes write `\s\s` or `{2}` instead of two literal spaces.
2. **`doesNotMatch` is a trap for prose that is already correct**: the AADSTS `9002327` absence pin (`:188`) and the stale-activation `doesNotMatch` (`:117`, `:230`) must survive the DEPLOY move untouched.
3. `:160`'s message says "OIDC_ISSUER_URL docs land in Phase 141" — update the **message** (now landed), keep the assembled-name mechanism (`:159`) exactly.

---

### 9. `.planning/phases/141-.../141-SMOKE.md` (NEW)

**Role:** phase artifact (evidence report) · **Data flow:** manual evidence capture
**Analog:** `140-VERIFICATION.md:1-70` — the front-matter + `| # | Truth | Status | Evidence |` table idiom (verified read).

**Shape to copy** (`140-VERIFICATION.md:1-38`, abridged):
```markdown
---
phase: 140-generic-flow-integration-override-deletion-atomic
verified: 2026-12-02T20:21:47Z
status: passed
score: 8/8 must-haves verified
covered_files:
  - ...
---
# Phase 140: … — Verification Report
**Verified:** …
**Status:** passed
| # | Truth | Status | Evidence |
|---|-------|--------|----------|
```
**Content shape:** RESEARCH §9.1 per-provider field table (Provider, configured issuer, discovery `issuer` byte-exact, id_token `iss` byte-exact, app base URL, mode, non-secret `OIDC_*` set, boot log line, redacted payload, linking/JIT outcome, `email_verified` behaviour incl. JSON **type**, notes) + the §9.2 redaction header at the top + the Authentik-only extras (double-slash probe result, property-mapping applied).

**Copy:** YAML front matter with `phase:`/`verified:`/`status:`, the markdown evidence tables, the explicit PASS/FAIL per row.
**Change:** everything content-wise — this is a receipt, not a verification report.
**Proves it:** completeness of the fields (manual); `141-VERIFICATION.md` links `[141-SMOKE.md](./141-SMOKE.md)` and does not duplicate the tables.
**Hard constraint:** **never** create this file under `docs/` — `WIKI-01` (`test/wiki-validation-134.test.mjs:64-76`) fails on any unclassified `docs/` entry and the accepted red is already at its limit.

---

### 10. `.planning/phases/141-.../141-VERIFICATION.md`

**Role:** phase artifact (verdict) · **Data flow:** links the smoke
**Analog:** `140-VERIFICATION.md` (`# Phase … — Verification Report`, `## Goal Achievement`, `### Observable Truths`).
**Copy:** front matter (`status`, `score`, `behavior_unverified`, `re_verification`), truth→evidence table, "for any FAIL classify (a) setup / (b) claim-mapping / (c) product defect".
**Change:** add `## Live smoke (VERIFY-02)` — PASS/FAIL per provider + a link to `141-SMOKE.md` only (D-141-3: no duplication), date + operator.
**Proves it:** a green `node --test` proves the docs contracts, **not** the smoke; only a complete `141-SMOKE.md` satisfies VERIFY-02 (RESEARCH §9.3).

---

### 11. `src/core/wiki-md.js` / `src/core/wiki-site.js` — read-only constraints (no edit)

Cited only to justify heading depth. `src/core/wiki-md.js:179` `const HEADING_RE = /^(#{1,6})\s+(.*)$/;` and `:323-336` (generic `<h${level}>` emit, so `#####` renders as `<h5>`); `src/core/wiki-site.js:163-174` harvests `<h[1-4]>` only (`:165`). Both git-tracked. **Do not modify.**

---

### 12. `.planning/REQUIREMENTS.md` + `.planning/ROADMAP.md` (VERIFY-02 amendment) — ALREADY DONE

**Verify, do not re-edit** (this is the "never redo an applied change" rule):
- `REQUIREMENTS.md:10` — owner ruling 4 (Authentik + Google; loopback path wording corrected).
- `REQUIREMENTS.md:11` — owner ruling 5 (discovery-join fix, strip for discovery URL only, keep both exact compares).
- `REQUIREMENTS.md:40` — VERIFY-02 text now says "Authentik + Google — owner ruling 4".
- `ROADMAP.md:69` — Phase-141 success criterion 4 says "Authentik + Google — owner ruling 4".
Committed in `a83f85a4` (ruling 4) and `1e4c6bb5` (ruling 5). A plan task that "applies the amendment" should be a checkpoint/assert (`git log -S` or `grep`), not an edit.

## Shared Patterns

### S1. Canonical page → derived pages → contract test (the governing chain)
```
docs/DEPLOY.md                        ← canonical
  │ derived-from comment (wiki EN :9, FR :9)
  ▼
docs/wiki/{en,fr}/deploy-sso-oidc.md  ← derived, 1:1, links back
  ▼
test/oidc-docs.test.mjs               ← pins DEPLOY + .env.example sentences
test/wiki-validation-134.test.mjs     ← census: every OIDC_*/AADSTS in DEPLOY ⊆ both wiki, no invention
test/wiki-phase-gate.test.mjs         ← FENCE + no-UI-disclosure negative controls
```
**Apply to:** every doc file in this phase. Never add a fact to a derived page the canonical page lacks; never add a canonical fact without mirroring it into both derived pages.

### S2. Bidirectional census (automatic, cross-file)
**Source:** `test/wiki-validation-134.test.mjs:209-229` (verified):
```js
const DEPLOY = read('docs', 'DEPLOY.md');
const OIDC_VARS = [...new Set(DEPLOY.match(/\bOIDC_[A-Z0-9_]+/g) || [])].sort();
...
const missing = OIDC_VARS.filter(v => !body.includes(v));
assert.deepEqual(missing, [], ...);
const invented = [...new Set(body.match(/\bOIDC_[A-Z0-9_]+/g) || [])].filter(v => !OIDC_VARS.includes(v));
assert.deepEqual(invented, [], ...);
```
**Apply to:** adding `OIDC_ISSUER_URL` = a **four-surface** edit (DEPLOY matrix row + DEPLOY prose + wiki EN + wiki FR). Current census = 10 vars; becomes 11. No test edit needed — but it goes red until both languages name it.

### S3. Wrap-sensitive doc pins
**Source:** `test/oidc-docs.test.mjs:114,126,133,168,171,182,203,209,212-213` — regexes that cross line breaks with `\s*\n`.
**Apply to:** DEPLOY §5 move (byte-preserving cut/paste) and `.env.example` comment rewrite (comment and regex in the same commit).

### S4. Fail-closed, value-free error vocabulary
**Source:** `oidc.js:221-243` (`ISSUER_PREFIX` + named reason + decision id, never the offending value) and `oidc.js:555` (`'oidc discovery issuer mismatch'`).
**Apply to:** the new discovery fix — keep the literal error byte-identical; do not add the issuer value to any message (T-141-01 threat row).

### S5. Stub-fetch test hygiene
**Source:** `test/oidc-config.test.mjs:571-596`, `:613-634`, `:650-666` — always `const realFetch = globalThis.fetch`, restore in `finally`, capture every call in an array, branch on `String(u).endsWith('/.well-known/openid-configuration')`.
**Apply to:** the new trailing-slash vector only.

### S6. Two exact compares, one join
**Source:** `oidc.js:555` (`doc.issuer !== config.issuer`) and `oidc.js:464` (`claims.iss !== issuer`).
**Apply to:** `141-SMOKE.md` evidence columns (configured / discovery `issuer` / id_token `iss` recorded side by side) and the docs' trailing-slash statement.

### S7. Commit shape (D-141-12)
One code commit (`oidc.js` + `test/oidc-config.test.mjs`, standalone), then per-task docs commits, then the smoke artifact once both providers are recorded, then the planning-doc commit(s) (already landed). Docs commits must contain no code.

## No Analog Found

| File | Role | Data Flow | Reason |
|------|------|-----------|--------|
| — | — | — | None. Every file has a same-file or same-repo analog; the only genuinely new artifact (`141-SMOKE.md`) borrows the `140-VERIFICATION.md` report shape. |

## Risk Register (files whose current structure makes the edit dangerous)

| File | Risk | Concrete guard |
|------|------|----------------|
| `docs/DEPLOY.md` `:339-600` | 12 wrap-sensitive Entra pins; TOC untested; `WIKI-16` 0–22 numbering | Byte-preserving move; `node --test test/oidc-docs.test.mjs` after the move *before* writing new prose |
| `.env.example` `:160-162`, `:192-199` | TRUST comment adjacency (`oidc-docs:76`); pinned line break (`oidc-docs:220` = literal `,\s*\n# `) | Insert selector above `:192`; change comment + regex in one commit |
| `docs/wiki/{en,fr}/deploy-sso-oidc.md` `:16-18` | FENCE sentences load-bearing; ordinals must mirror | Never touch those two sentences; insert new `##` at the same ordinal (EN before `:124`, FR before `:131`) |
| `test/oidc-docs.test.mjs` `:203/:209` | Pre-existing `no-regex-spaces` (verified at 203/209, not 200/206) | Do not edit; write `\s\s`/`{2}` in new regexes |
| `test/oidc-config.test.mjs` new vector | `BASE` sets `OIDC_TENANT_ID`; `http://` contains `//` | Spread `OIDC_TENANT_ID: undefined`; assert on `pathname` or the exact expected URL, never `!url.includes('//')` |
| `docs/DEPLOY.md:424-432` | 150-250 char table rows | Add one row; rewrap nothing |
| Whole repo | Accepted `WIKI-01` red (untracked `docs/draft-sso-generic-idp.md`) | Never add a `docs/` file; never classify/delete the draft to "go green" |
| `.planning/REQUIREMENTS.md` / `ROADMAP.md` | Amendment already committed → risk of a duplicate edit | Verify with grep/git-log; edit nothing |

## Metadata

**Analog search scope:** repo root code (`oidc.js`, `server.js` read via RESEARCH), `test/*.test.mjs` (config, docs, wiki gates), `docs/DEPLOY.md`, `docs/wiki/{en,fr}/`, `README.md`, `.env.example`, `src/core/wiki-*.js`, `.planning/phases/140-*/` artifact precedent.
**Files scanned:** 16 (all read this session at the cited ranges; anchors re-verified, three RESEARCH offsets corrected).
**Tracking:** `git ls-files` non-empty for all 13 tracked analogs/paths named above; no mirror paths used.
**Pattern extraction date:** 2026-12-02