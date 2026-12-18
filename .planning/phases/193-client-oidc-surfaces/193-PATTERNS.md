# Phase 193: Client & OIDC Surfaces - Pattern Map

**Mapped:** 2026-12-18
**Files analyzed:** 11 distinct files (12 rows: `server.js` counted twice — NV3 normaliser + NV8 boot gate)
**Analogs found:** 12 / 12 (all paths verified git-tracked via `git ls-files --` this session)
**Sources:** `.planning/phases/193-client-oidc-surfaces/193-RESEARCH.md` (no CONTEXT.md), `.planning/REQUIREMENTS.md` (NV3, NV8), `AGENTS.md`, `.planning/phases/192-proxy-client-identity/192-PATTERNS.md` (shape reference)

## File Classification

| New/Modified File | Role | Data Flow | Closest Analog | Match Quality |
|-------------------|------|-----------|----------------|---------------|
| `server.js` — member colour normaliser + call sites (`~1672-1729` read funnel, `~6013-6117` write funnel, optional `updateDoc` `6331-6350`) | service / utility (doc normaliser) | transform (doc normalisation, read+write funnels) | `normalizeDoc` (`server.js:1672-1729`) + `resolveTz` funnel in `docFromClient` (`server.js:6055`, `6069`, `6088-6091`) + hex invariant at `server.js:14638-14641` | exact |
| `server.js` — NV8 boot gate (`OIDC.enabled && !APP_URL`) after `17494-17504` | config (boot-time fail-closed guard) | transform (env → boot refuse) | WR-04 MAILER boot gate (`server.js:17494-17504`) + `APP_URL` const (`server.js:251-254`) | exact |
| `src/ui/helpers.js` — `av()` hex validation + `esc(ini)` (`8-17`) | component / utility (render helper) | transform (template string → HTML) | Same file `av()` (`8-17`); escaping `esc` (`src/core/i18n.js:163-165`, re-exported `src/core/utils.js:15`) | exact |
| `test/nv3-member-color.test.mjs` (NEW) | test (regression: integration + browser-module unit) | request-response (doc GET/PUT + raw DB seed) + transform | `test/client-surfaces.test.mjs:26-49` (doc-PUT helper) + `test/i18n-search.test.mjs:20-53` (browser-module harness) | role-match |
| `test/nv8-oidc-redirect.test.mjs` (NEW) | test (regression: boot-refuse + HTTP request) | request-response + process spawn | `test/server-boot.test.mjs:47-97` (WR-04 boot gate test) + `test/creation-gate.test.mjs:22-60` (`bootAttempt` spawn helper) | role-match |
| `test/oidc-sso.test.mjs` (modify envs + `:70` assertion) | test (existing suite env fixture) | config | Own OIDC-enabled `startServer` env blocks (`:38-45`, `:134-136`, `:416-420`, …) and `FSV_ENV` (`:1208-1211`) | exact |
| `test/domain-admission-sso.test.mjs` (modify `oidcEnv` helper `:53`) | test (existing suite env helper) | config | Own `oidcEnv` helper (`:53`) | exact |
| `test/groups-sso.test.mjs` (modify `oidcEnv` `:47`, `oidcEntraEnv` `:55-63`) | test (existing suite env helpers) | config | Own `oidcEnv` (`:47`) / `oidcEntraEnv` (`:55-63`) | exact |
| `.env.example` (`13-19` APP_URL block, `194-195` redirect note) | config (operator doc) | transform | Own `APP_URL` block (`13-19`) + own OIDC block (`178-234`, pinned — do not rewrap) | exact |
| `docs/DEPLOY.md` (`331-341` APP_URL rules, `667-670` recipe preamble) | docs | — | Own `APP_URL` paragraphs (`331-341`) + recipe preamble (`667-670`) | exact |
| `docs/wiki/en/deploy-sso-oidc.md` (`66-79` boot-time validation, `86-89` portal step) | docs (EN) | — | Own boot-validation + portal sections; FR twin parity | exact |
| `docs/wiki/fr/deploy-sso-oidc.md` (`69-83` validation au boot, `90-95` portail) | docs (FR twin) | — | EN page mirrored structure | exact |

---

## Pattern Assignments

### `server.js` — member colour normaliser + call sites (service/utility, transform)

**Analog:** `server.js:1672-1729` (`normalizeDoc`) + `server.js:6013-6117` (`docFromClient`) + `server.js:14638-14641` (hex invariant precedent)

**Hex invariant + fallback (workspace colour precedent, lines 14638-14641):**
```js
if (body?.color !== undefined) {
  if (!/^#[0-9a-f]{6}$/i.test(String(body.color))) return fail(res, 400, 'invalidColor', 'Use a hex color like #1D1C1A');
  color = String(body.color);
}
```
Client default member colour precedent (`src/actions/actions.js:2678`): `c: existing?.c || '#6B7280',` — reuse `'#6B7280'` as the fallback constant.

**Target normaliser (RESEARCH Code Examples lines 546-558) — place near `normalizeDoc` / `resolveTz` funnel helpers:**
```js
const MEMBER_COLOR_FALLBACK = '#6B7280';
const isHexColor = v => typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v);
/* Rewrite a present-but-invalid `c` only; absence rides through untouched
   (fixtures that omit `c` stay byte-stable; av() falls back client-side). */
function normalizeMemberColors(members) {
  if (!Array.isArray(members)) return;
  for (const m of members) {
    if (m && typeof m === 'object' && 'c' in m && !isHexColor(m.c)) m.c = MEMBER_COLOR_FALLBACK;
  }
}
```

**Read-funnel call site — `normalizeDoc` (lines 1699-1728):**
```js
  delete out.data.notifPrefs;
  delete out.views;
  /* [Phase 55 ...] */
  normalizeAssigneesData(out.data, []);
  normalizeSubtasksData(out.data, uid);
  normalizeTemplatesData(out.data, uid, { gate: false });
  return out;
```
Insert `normalizeMemberColors(out.data.members);` after the `delete` stripping block and before `normalizeAssigneesData` (around line 1717). All read callers (`docForClient` at `:3909-3926`, bootstrap) get the heal.

**Write-funnel call site — `docFromClient` (lines 6034-6116):**
```js
  const incomingSelfTz = /* ... */;
  if (ROLE_RANK[role] < ROLE_RANK.admin) {
    next.data.members = storedMembers;
  } else {
    /* admin doc-only `{ ...m, tz }` at :6055; account-backed spread+pins at :6058-6070;
       kept stored profiles at :6076-6079 */
  }
  /* self-tz carve-out at :6088-6091 */
  ...
  normalizeProjects(next);
  return next;
```
Insert `normalizeMemberColors(next.data.members);` **after** the self-tz carve-out block (`:6088-6091`) and the strip block (`:6092-6114`), before `normalizeProjects(next)` (`:6115`). This covers every branch: non-admin `storedMembers` reuse (heals a pre-poisoned stored value), admin doc-only, admin account-backed, kept stored profiles. Do **not** touch the role gates or the self-tz carve-out.

**Optional belt-and-braces — `updateDoc` (lines 6331-6341):**
```js
async function updateDoc(workspaceId, edit, { bumpRevision = true, scope = db, emit = true } = {}) {
  const row = await scope.get('select doc from workspaces where id = ?', [workspaceId]);
  if (!row) throw httpError(404, 'Workspace not found', 'workspaceNotFound');
  const doc = JSON.parse(row.doc);
  await edit(doc);
  await scope.run(/* update ... */, [JSON.stringify(doc), now(), workspaceId]);
```
Server-side member-route edits funnel through `updateDoc`; adding `normalizeMemberColors(doc.data?.members)` before `JSON.stringify` hardens server-created mutations too (RESEARCH A5). `memberProfile` (`7448-7464`) already seeds palette hex (`c: ['#5A67D8', …][index % 6]` at `:7459`) and `syncProfiles` (`6240-6278`) never touches an existing `c`.

**Constraints:** no new `fail()` error code (`test/error-codes.test.mjs` locale pin); do **not** inject `c` when absent (Pitfall 1 — `deepEqual` fixtures); normalise at BOTH funnels (Pitfall 2 — D-30 read/write-strip discipline comment at `server.js:6092-6095`).

---

### `server.js` — NV8 boot gate (config, boot-time transform)

**Analog:** WR-04 MAILER boot gate (`server.js:17494-17504`), inside `main()` before `server.listen` (`:17553`).

**Current WR-04 block (leave byte-identical — pinned by `test/notif-email-link.test.mjs:68-74`):**
```js
  /* Invite + notification links are absolute URLs built from APP_URL; without it
     appBase() falls back to the request's Host header, so a hostile Host would email
     invitation or notification links pointing at the attacker's domain. Fail loudly
     at boot instead of at the first email. */
  if (MAILER.enabled && !APP_URL) {
    logError('invite email: refusing to start — SMTP_HOST is set but APP_URL is empty.');
    logError(
      "Invitation and notification links are built from APP_URL; without it a request host header could point those emails at an attacker's domain. Set APP_URL (e.g. https://projects.example.com) or unset SMTP_HOST to disable email invitations.",
    );
    process.exit(1);
  }
```

**`APP_URL` const (lines 251-254):**
```js
/* Public base URL (no trailing slash). Empty means "use the request host". */
const APP_URL = String(process.env.APP_URL || '')
  .trim()
  .replace(/\/+$/, '');
```
`OIDC` is boot-frozen at `server.js:455`: `const OIDC = createOidc(process.env, { log: logInfo });`

**Request-derived base being closed (lines 7643-7660):**
```js
function publicBase(req) {
  const forwarded = TRUST_PROXY
    ? String(req.headers['x-forwarded-host'] || '')
        .split(',')[0]
        .trim()
    : '';
  return `${proto(req)}://${forwarded || req.headers.host || 'localhost'}`;
}
/* Absolute base for links shown to users: APP_URL when set, else the request host. */
function appBase(req) {
  return APP_URL || publicBase(req);
}
```
Used at `server.js:8287`: `const redirectUri = `${appBase(req)}/api/auth/oidc/callback`;` (stored on flow `:8296`, echoed by `oidc.js` `buildAuthUrl`/`exchangeCode`).

**Target gate (insert immediately AFTER line 17504, before the reminder/backup/webhook tick setup, well before `server.listen` at `:17553`):**
```js
  /* NV8 (Phase 193): the OIDC authorize redirect_uri and token-POST redirect_uri
     are built from appBase(req); without APP_URL that base is the request Host /
     x-forwarded-host — a request-controlled value. Fail closed at boot, mirroring
     the SMTP_HOST gate above. */
  if (OIDC.enabled && !APP_URL) {
    logError('oidc: refusing to start — OIDC_ENABLED is set but APP_URL is empty.');
    logError(
      "The OIDC redirect_uri is built from APP_URL; without it a request Host or x-forwarded-host header could point the callback at an attacker's domain. Set APP_URL (e.g. https://projects.example.com) or disable OIDC.",
    );
    process.exit(1);
  }
```
Rules: use the `oidc:` prefix; message must name **both** `OIDC_ENABLED` and `APP_URL`; do not edit the WR-04 block; must precede `server.listen`.

---

### `src/ui/helpers.js` — `av()` hex validation + `esc(ini)` (component/utility, transform)

**Analog:** same file, `av()` at lines 8-17 (imports at line 2: `import { TODAY, diffD, esc, foldForSearch, parse, relDate } from '../core/utils.js';`).

**Current sink (lines 8-17):**
```js
export function av(id, cls = '', tip = true) {
  const m = mem(id);
  if (!m) return `<span class="av empty ${cls}" ${tip ? `data-tip="${t('common.unassigned')}"` : ''}>${ic('user', 11)}</span>`;
  const ini = m.name
    .split(' ')
    .map(x => x[0])
    .join('')
    .slice(0, 2);
  return `<span class="av ${cls}" style="--c:${m.c}" ${tip ? `data-tip="${esc(m.name)}"` : ''} aria-label="${esc(m.name)}">${ini}</span>`;
}
```
`esc` is `escHtml` from `src/core/i18n.js:163-165` (re-exported by `src/core/utils.js`), the single escaping table:
```js
export function escHtml(s) {
  return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
}
```
`mem` reads the served doc (`src/core/store.js:496`): `export const mem = id => D().members.find(m => m.id === id);`

**Target shape (RESEARCH Code Examples lines 573-586):**
```js
const HEX_COLOR = /^#[0-9a-f]{6}$/i;
export function av(id, cls = '', tip = true) {
  const m = mem(id);
  if (!m) return `<span class="av empty ${cls}" ${tip ? `data-tip="${t('common.unassigned')}"` : ''}>${ic('user', 11)}</span>`;
  const ini = m.name
    .split(' ')
    .map(x => x[0])
    .join('')
    .slice(0, 2);
  const c = HEX_COLOR.test(String(m.c ?? '')) ? m.c : '#6B7280';
  return `<span class="av ${cls}" style="--c:${c}" ${tip ? `data-tip="${esc(m.name)}"` : ''} aria-label="${esc(m.name)}">${esc(ini)}</span>`;
}
```
Constraints:
- i18n-clean: hex literal + regex are exempt via `scripts/i18n-scan.mjs:650-660` (`/^[${<#/]/` and `/^[0-9a-f]{6}$/i`); no English string literals, no comments-in-strings. Pinned by `test/i18n-ui-helpers.test.mjs:188-194`.
- No new `data-a`/`data-v` markup (`test/i18n-shell.test.mjs:355-356` pins 634 / 96).
- `avStack()` (`src/ui/helpers.js:23-38`) delegates to `av()` and hardcodes `style="--c:var(--gray)"` — no change.
- Do not touch adjacent raw sinks (`src/pages/members.js` team `tm.c`) — out of scope observation.

---

### `test/nv3-member-color.test.mjs` (NEW — test, regression: request-response + browser module)

**Analogs (compose these three):**

1. **Doc-PUT helper + raw DB assert** — `test/client-surfaces.test.mjs:26-38`:
```js
const storedDoc = () => JSON.parse(withDb(server.dbPath, db => db.prepare('select doc from workspaces where id = ?').get(VIS_WS.id)).doc);

async function docPutAs(email, mutate) {
  const c = sessions[email];
  const get = await c.get(`/api/workspaces/${VIS_WS.slug}`);
  assert.equal(get.status, 200, `${email} reads the workspace doc`);
  const doc = JSON.parse(JSON.stringify(get.data.doc));
  mutate(doc);
  return c.put(`/api/workspaces/${VIS_WS.slug}`, { revision: get.data.revision, doc });
}
```

2. **Browser-module harness** — `test/i18n-search.test.mjs:20-53` (copy verbatim header):
```js
import assert from 'node:assert/strict';
import { register } from 'node:module';
import { test } from 'node:test';

register(new URL('./helpers/virtual-icons-loader.mjs', import.meta.url));

globalThis.document = {
  querySelectorAll: () => [],
  querySelector: () => null,
  getElementById: () => null,
  addEventListener: () => {},
  body: {},
  title: '',
};
Object.defineProperty(globalThis, 'navigator', { value: { platform: 'Linux', userAgent: 'node' }, configurable: true, writable: true });
globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
globalThis.matchMedia = () => ({ matches: false, addEventListener() {}, addListener() {} });
globalThis.addEventListener = () => {};

const store = await import('../src/core/store.js');
const { av } = await import('../src/ui/helpers.js');
```

3. **Harness boot/login/withDb** — `test/helpers/server.mjs:13` (`ADMIN`), `:57` (`startServer`), `:224-228` (`login`), `:69-77` (env merge / `undefined` stripping). Workspace GET/PUT shape at `server.js:14425-14434` / `14436-14499` (GET returns `{ ...workspacePayload, revision, updatedAt, doc }`, PUT takes `{ revision, doc }`).

**Test cases (RESEARCH Code Examples lines 590-660):**
- Server write: `startServer({})`, login `ADMIN`, GET `/api/workspaces/acme`, set `doc.data.members[0].c = PAYLOAD`, PUT with revision, assert stored row `members[0].c` matches `/^#[0-9a-f]{6}$/i` and payload (`onerror`) absent from stored JSON, served GET normalised. **RED on HEAD** (stored verbatim).
- Server read-heal: `withDb` update `workspaces.doc` member `c` to `PAYLOAD` directly, GET, assert served `c` 6-hex and payload absent. **RED on HEAD**.
- Client `av()`: seed `store.S.data = { members: [{ id: 'm_x', name: 'Mallory Eve', c: PAYLOAD }, { id: 'm_y', name: '<b> Evil', c: '#5A67D8' }] }`; assert `av('m_x')` has `style="--c:#6B7280"`, no `<img`, no `onerror=`; `av('m_y')` escapes initials (`&lt;`, no raw `<b>`) and keeps `#5A67D8` unchanged. **RED on HEAD**.
- `PAYLOAD = 'red"><img src=x onerror=window.__xss=1>';`

Note (RESEARCH line 662): verify `get.data.role` is Owner/Admin (operator is owner in default fixture) or seed a fixture like `test/client-surfaces.test.mjs:42` (`createVisibilityFixtureDb`).

---

### `test/nv8-oidc-redirect.test.mjs` (NEW — test, regression: boot-refuse + HTTP)

**Analogs:**

1. **Boot-gate test + spawnSync capture** — `test/server-boot.test.mjs:47-97`:
```js
test('boot gate: SMTP_HOST without APP_URL refuses to start and names both variables', async () => {
  await assert.rejects(
    startServer({ env: { SMTP_HOST: 'smtp.example.net', MAIL_FROM: 'invites@test.local', APP_URL: undefined } }),
    /did not start|APP_URL/,
    'a mail-enabled boot without APP_URL must abort before listening',
  );
  const dir = await fs.promises.mkdtemp(path.join(os.tmpdir(), 'projects-gate-'));
  try {
    const result = spawnSync(process.execPath, ['server.js'], {
      cwd: ROOT,
      env: { ...process.env, HOST: '127.0.0.1', PORT: '47192', DATA_DIR: dir, /* ... */ APP_URL: '' },
      encoding: 'utf8',
      timeout: 15_000,
    });
    assert.equal(result.status, 1, 'the process exits 1 before opening the listener');
    assert.match(result.stderr, /SMTP_HOST/, 'the message names SMTP_HOST');
    assert.match(result.stderr, /APP_URL/, 'the message names APP_URL');
  } finally {
    await fs.promises.rm(dir, { recursive: true, force: true });
  }
});
```
(Also `test/creation-gate.test.mjs:22-60` `bootAttempt` spawn helper is an alternative shape.)

2. **Target skeleton (RESEARCH Code Examples lines 677-730):**
```js
const OIDC_BASE = { OIDC_ENABLED: 'true', OIDC_TENANT_ID: 't-1', OIDC_CLIENT_ID: 'cid' };

test('boot gate: OIDC_ENABLED without APP_URL refuses to start and names both variables', async () => {
  await assert.rejects(startServer({ env: { ...OIDC_BASE, APP_URL: undefined } }), /did not start|APP_URL/);
  /* spawnSync with APP_URL: '' → status 1, stderr /OIDC_ENABLED/ and /APP_URL/ */
});

test('positive control: APP_URL pins redirect_uri and ignores a forged x-forwarded-host', async () => {
  const server = await startServer({ env: { ...OIDC_BASE, APP_URL: 'https://app.test', TRUST_PROXY: 'true' } });
  try {
    const res = await fetch(`${server.base}/api/auth/oidc/start`, {
      redirect: 'manual',
      headers: { 'x-forwarded-host': 'evil.example', 'x-forwarded-proto': 'https' },
    });
    assert.equal(res.status, 302);
    const location = res.headers.get('location');
    const redirectUri = new URL(location).searchParams.get('redirect_uri');
    assert.equal(redirectUri, 'https://app.test/api/auth/oidc/callback');
    assert.ok(!location.includes('evil.example'));
  } finally {
    await server.stop();
  }
});
```
Constraints: use Entra tenant selector (`OIDC_TENANT_ID`) so `buildAuthUrl` builds the authorize URL locally (no `ensureDisco()` network fetch — Pitfall 9); `fetch` sends no `Origin`, exercising `sameOrigin` absent-Origin pass (`server.js:7719-7724`); `Host` cannot be forged with fetch — use `node:http` for a `Host` leg or rely on `TRUST_PROXY: 'true'` + `x-forwarded-host` (Pitfall 8). `startServer` strips `undefined` env keys (`test/helpers/server.mjs:74-77`). Do not add `APP_URL` to `BASE_ENV` (`:16-39`).

---

### `test/oidc-sso.test.mjs` (modify — test env fixture)

**Analog:** own OIDC-enabled env blocks. Verified call sites with `OIDC_ENABLED: 'true'` this session: `:38-45`, `:134-136`, `:416-420`, `:563-569`, `:709-710`, `:885-887`, `:907-912`, `:940-942`, `:973+`, `:992+`, `:1025+`, `:1057+`, `:1078-1080`, `:1127+`, `:1208-1211` (`FSV_ENV`), `:1280`, `:1327`, `:1371`, `:1408`. Leave OIDC-disabled rows (`env: {}` at `:907`/`:940`, `GATING_ROWS` `:848-850`) untouched.

**Apply:** add `APP_URL: 'https://app.test'` to every OIDC-enabled env object and to `FSV_ENV` (`:1208-1211`):
```js
const FSV_ENV = {
  OIDC_ENABLED: 'true',
  OIDC_CLIENT_ID: 'cid',
  APP_URL: 'https://app.test',
};
```
Update the single redirect_uri assertion at `:70`:
```js
// before
assert.equal(q.get('redirect_uri'), `${server.base}/api/auth/oidc/callback`);
// after
assert.equal(q.get('redirect_uri'), 'https://app.test/api/auth/oidc/callback');
```
Safe because the mock IdP ignores `redirect_uri` (`test/helpers/oidc-idp.mjs:209`) and callbacks/`freshVerifierLogin` navigate `server.base` / `idp.base` (RESEARCH A4).

---

### `test/domain-admission-sso.test.mjs` (modify — test env helper)

**Analog:** own helper at line 53:
```js
const oidcEnv = () => ({ OIDC_ENABLED: 'true', OIDC_CLIENT_ID: 'cid', OIDC_CLIENT_SECRET: 'sec', OIDC_ISSUER_URL: idp.issuer });
```
**Apply:** add `APP_URL: 'https://app.test'` to this helper (covers every `startServer` call in the file via `{ ...oidcEnv(), ... }`).

---

### `test/groups-sso.test.mjs` (modify — test env helpers)

**Analog:** own helpers at lines 47 and 55-63:
```js
const oidcEnv = () => ({ OIDC_ENABLED: 'true', OIDC_CLIENT_ID: 'cid', OIDC_CLIENT_SECRET: 'sec', OIDC_ISSUER_URL: idp.issuer });

const oidcEntraEnv = () => ({
  OIDC_ENABLED: 'true',
  OIDC_CLIENT_ID: 'cid',
  OIDC_CLIENT_SECRET: 'sec',
  OIDC_TENANT_ID: 't-1',
  GR8R_ENTRA_DISCO_SHIM: '1',
  GR8R_MOCK_IDP_BASE: idp.base,
  NODE_OPTIONS: `--import ${SHIM_URL}`,
});
```
**Apply:** add `APP_URL: 'https://app.test'` to both helpers (covers `:69`, `:147`, `:216`, `:392`, `:428`, `:459`, `:568`, `:1535`, `:1542`, `:1555`).

---

### `.env.example` (config/operator doc)

**Analog:** own blocks at `13-19` (APP_URL) and `194-195` (redirect URI note). Current text:
```dotenv
# Absolute URL users see in share links, invite links and the workspace URL
# field, e.g. https://projects.example.com. Leave empty to use the request host,
# which is correct for most single-domain deployments.
# MANDATORY when SMTP_HOST is set: invite emails are built from APP_URL, and
# without it a hostile Host header could email invitation links pointing at
# an attacker's domain. The server refuses to start in that configuration.
APP_URL=
```
```dotenv
# Redirect URI to register in the IdP console:
#   https://<PRJSTUDIO_HOST>/api/auth/oidc/callback
```
**Apply:** extend the MANDATORY paragraph to cover `OIDC_ENABLED=true` (OIDC `redirect_uri` is built from `APP_URL`; server refuses to start when empty), and extend the redirect URI comment: the callback is `${APP_URL}/api/auth/oidc/callback` when `APP_URL` is set and `APP_URL` is mandatory whenever `OIDC_ENABLED=true`.
**Do NOT rewrap** the pinned OIDC comment block at `178-193` (regex-pinned by `test/oidc-docs.test.mjs:247-276`). Do not introduce a new `OIDC_*` variable name. Re-run `node --test test/oidc-docs.test.mjs`.

---

### `docs/DEPLOY.md` (docs)

**Analog:** own paragraphs at `331-341` and `667-670`. Current text:
```markdown
`APP_URL` becomes **mandatory** as soon as `SMTP_HOST` is configured: invitation emails
contain absolute `/join/<token>` links, and without `APP_URL` those links would be built
from the request's Host header — a hostile Host header would email invites pointing at the
attacker's domain. The server refuses to start in that configuration (exit 1, a message
naming both variables); set `APP_URL` or unset `SMTP_HOST`.
```
```markdown
Each recipe below follows the same six steps. The redirect URI is always the exact
origin you type plus `/api/auth/oidc/callback`; `http://localhost:<port>` and
`http://127.0.0.1:<port>` are **different** allowlist strings, and `APP_URL` overrides
the request host (`appBase`) when set.
```
**Apply:** add `OIDC_ENABLED=true` to the mandatory list (OIDC `redirect_uri` is `${APP_URL}/api/auth/oidc/callback`; without `APP_URL` the base would come from the request `Host`/`X-Forwarded-Host`; boot exits 1 naming `OIDC_ENABLED` and `APP_URL`). Update `667-670` to state `APP_URL` is mandatory when `OIDC_ENABLED=true` and the redirect URI must be the exact `${APP_URL}/api/auth/oidc/callback` when set.
**Constraints:** keep the six-lead recipe bodies untouched (`test/oidc-docs.test.mjs:362-369` pins `**Client.**`, `**Redirect URI.**`, …); do not add a new `OIDC_*` name (`test/wiki-validation-134.test.mjs:210-229` bidirectional fidelity); do not touch `--repo`/`git clone` lines (`:313-333`).

---

### `docs/wiki/en/deploy-sso-oidc.md` (docs EN)

**Analog:** own Boot-time validation section (`66-79`) and Azure Portal step (`86-89`):
```markdown
## Boot-time validation (fail-closed)

Ambiguous configuration stops the boot with a named `oidc:` error before any traffic is
served — the boot log is the validation surface:

- `OIDC_CLIENT_SECRET` and `OIDC_CLIENT_CERT` both set → `oidc: ambiguous config — …
  exactly one credential mode allowed`
...
```
**Apply:** add an `APP_URL` rule (not `OIDC_*`) to the Boot-time validation list / prose: with `OIDC_ENABLED=true`, `APP_URL` is mandatory and an empty `APP_URL` stops the boot with a named `oidc:` refusal naming `OIDC_ENABLED` and `APP_URL`; the redirect URI is `${APP_URL}/api/auth/oidc/callback`. Optionally note the exact callback is derived from `APP_URL` at the portal step.
**Constraints:** keep fence phrases verbatim (`test/wiki-phase-gate.test.mjs:550-561`: "mode disclosure lives in the documentation and the boot log only" / "never in the UI"); add no sentence matching mode-in-UI probes (`:565-578`); keep every `OIDC_*` name and the `AADSTS` table (`test/wiki-validation-134.test.mjs:210-242`). EN/FR parity is required.

---

### `docs/wiki/fr/deploy-sso-oidc.md` (docs FR twin)

**Analog:** own sections `69-83` (Validation au boot) and `90-95` (portail). Current opening:
```markdown
## Validation au boot (fail-closed)

Une configuration ambiguë arrête le boot avec une erreur nommée `oidc:` avant que le
moindre trafic soit servi — le log de boot est la surface de validation :
```
**Apply:** mirror the EN addition in French with the same `APP_URL`/`OIDC_ENABLED` names (variable names stay ASCII), keeping U+2019 apostrophes and the FR fence phrases (`test/wiki-phase-gate.test.mjs:550-561`: "divulgation de mode vit dans la documentation et le log de boot" / "jamais dans l'interface"). Keep slug, headings and `OIDC_*` names identical to EN.

---

## Shared Patterns

### Doc normaliser read/write-strip discipline (D-30)
**Source:** `server.js:6092-6095` comment + `normalizeDoc` (`1672-1729`) / `docFromClient` (`6013-6117`)
**Apply to:** NV3 member colour — normalise in BOTH funnels independently
```js
// server.js:6092-6095
// The plan, invoices, sessions and tfa fields are gone; a stale client's copy
// must never resurrect them. Both the read path (normalizeDoc) and this write
// path strip independently (D-30, P-A), so a stored document is cleaned on the
// first load and stays clean after every save.
```
Call the read-side normaliser inside `normalizeDoc`, the write-side one in `docFromClient` after the role gates + self-tz carve-out. Do not widen to a new `fail()` error code.

### Hex colour invariant
**Source:** `server.js:14639` and legacy heal `server.js:6784`; client fallback `src/actions/actions.js:2678`
**Apply to:** server normaliser, client `av()`, and tests
```js
/^#[0-9a-f]{6}$/i   // workspace colour write validation, server.js:14639
const color = /^#[0-9a-f]{6}$/i.test(meta.c || '') ? meta.c : '#1D1C1A';  // legacy heal, server.js:6784
c: existing?.c || '#6B7280',  // member default colour, src/actions/actions.js:2678
```
Member fallback: `'#6B7280'`. Only rewrite a **present** `c` (`'c' in m`) — absent stays absent (Pitfall 1).

### Client escaping primitive (`esc`)
**Source:** `src/core/i18n.js:163-165` (`escHtml`), re-exported `src/core/utils.js:15`
**Apply to:** `src/ui/helpers.js` `av()` — wrap `ini` (and every interpolation of untrusted member data)
```js
export function escHtml(s) {
  return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
}
```
Imported at `src/ui/helpers.js:2`. No second escaping map.

### i18n-clean helper edits
**Source:** `scripts/i18n-scan.mjs:650-660`; pins `test/i18n-ui-helpers.test.mjs:188-194`, `test/i18n-shell.test.mjs:355-356`
**Apply to:** `src/ui/helpers.js`
```js
if (/^[${<#/]/.test(text)) return true; // markup, a path, a fragment
if (/^[0-9a-f]{6}$/i.test(text)) return true; // a hex colour
```
Only regex/hex literals in `av()`; no English UI strings; no new `data-a`/`data-v` attributes.

### Boot-refuse gate (fail-closed, before listen)
**Source:** WR-04 gate `server.js:17494-17504`; test shape `test/server-boot.test.mjs:51-81`; boot-refuse spawn `test/creation-gate.test.mjs:22-60`
**Apply to:** NV8 `if (OIDC.enabled && !APP_URL)` block after line `17504`
```js
if (MAILER.enabled && !APP_URL) {
  logError('invite email: refusing to start — SMTP_HOST is set but APP_URL is empty.');
  logError(/* ... */);
  process.exit(1);
}
```
Pattern: two `logError` lines naming the variables + `process.exit(1)`, inside `main()` before `server.listen` (`:17553`). `logError` defined at `server.js:316`.

### Test harness (real server, real SQLite, no mocks)
**Source:** `test/helpers/server.mjs:13, 16-39, 57-127, 190-228`; `test/client-surfaces.test.mjs:26-49`; `test/i18n-search.test.mjs:20-53`
**Apply to:** both new test files
```js
const server = await startServer({ env: { ... } });
try { ... } finally { await server.stop(); }
```
- `ADMIN = { email: 'owner@test.local', password: 'owner-password-1', name: 'Owner' }` (`:13`); `login(base, email, password)` returns `{ client, status, data }`; `client` tracks cookies incl. `projects_oidc_flow` (`:202`).
- `startServer` merges `BASE_ENV` then `env`; `env: { KEY: undefined }` strips the variable (`:74-77`); `port` option accepted (`:57-65`).
- Do **not** add `APP_URL` to `BASE_ENV` — it would mask the unset state the boot gate test exercises.

### OIDC test env strategy (`APP_URL` fixed constant)
**Source:** `test/oidc-sso.test.mjs:38-45`, `:1208-1211`; `test/domain-admission-sso.test.mjs:53`; `test/groups-sso.test.mjs:47, 55-63`
**Apply to:** the three existing SSO suites + the new NV8 test
`APP_URL: 'https://app.test'` in every OIDC-enabled env object; update `test/oidc-sso.test.mjs:70` to `'https://app.test/api/auth/oidc/callback'`. Mock IdP does not validate `redirect_uri` (`test/helpers/oidc-idp.mjs:209`); flows navigate `server.base`, not the redirect host. Use `OIDC_TENANT_ID` mode for the NV8 positive control (no discovery fetch).

### Docs EN/FR parity + pinned prose
**Source:** `test/oidc-docs.test.mjs:247-276, 362-369`; `test/wiki-validation-134.test.mjs:210-242, 313-333`; `test/wiki-phase-gate.test.mjs:550-578`; `test/notif-email-link.test.mjs:68-74`
**Apply to:** `.env.example`, `docs/DEPLOY.md`, both wiki `deploy-sso-oidc.md`
Only extend the `APP_URL`/redirect paragraphs; never reword pinned blocks, never add a new `OIDC_*` name, keep fence phrases and AADTS tables, keep FR U+2019 apostrophes and EN/FR structural parity. `docs/` and `.env.example` are `.prettierignore`d; JS/tests use Prettier (`printWidth: 160`, `singleQuote: true`).

---

## No Analog Found

| File | Role | Data Flow | Reason |
|------|------|-----------|--------|
| *(none)* | — | — | Every file has a direct in-repo analog or composes known harness idioms listed above. The only structurally-new bits are the small `normalizeMemberColors` helper (model on `normalizeDoc`/`resolveTz` funnel style) and the byte-assertion/forged-header test legs (model on `test/server-boot.test.mjs` + `node:http` per RESEARCH Pitfall 8). |

## Metadata

**Analog search scope:** repo root (`server.js`, `oidc.js`, `src/ui/`, `src/core/`, `src/actions/`, `src/pages/`, `scripts/`, `.env.example`), `docs/`, `docs/wiki/{en,fr}/`, `test/`, `test/helpers/`
**Files scanned:** 28 (all verified git-tracked via `git ls-files --`; no `.gsd/` mirror paths — `.gsd/` is gitignored)
**Pattern extraction date:** 2026-12-18
