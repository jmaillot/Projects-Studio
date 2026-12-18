# Phase 192: Proxy & Client Identity - Pattern Map

**Mapped:** 2026-12-18
**Files analyzed:** 13 new/modified (`server.js`, `docker-compose.yml`, `.env.example`, `docs/DEPLOY.md`, 6 wiki pages EN+FR, `test/compose-config.test.mjs`, 2 new test files) + 4 comment-only test touch-ups
**Analogs found:** 13 / 13 (all paths verified git-tracked via `git ls-files --` this session)
**Sources:** `.planning/phases/192-proxy-client-identity/192-RESEARCH.md` (no CONTEXT.md), `AGENTS.md`

## File Classification

| New/Modified File | Role | Data Flow | Closest Analog | Match Quality |
|-------------------|------|-----------|----------------|---------------|
| `server.js` — env parse + boot-refuse (`~252`, `~328-342`) | config | transform (env → boot-frozen const) | `WORKSPACE_CREATION` / `SUPER_ACCESS` / `S3_PATH_STYLE` sentinel parse (`server.js:231-270`, `328-342`) | exact |
| `server.js` — `forwardedClientIp()`/`clientIp()` (`7669-7672` + new `TRUST_PROXY_HOPS`) | utility | request-response (per-request identity resolve) | `firstForwardedValue()` / `clientIp()` (`server.js:7617-7620`, `7669-7672`) | role-match (new hop logic, same helper region) |
| `server.js` — 2FA companion throttles (`9576`, `9825`, `9989`) + success-clear (`10084`) | route / middleware | request-response (in-memory throttle guard) | Login two-stage throttle (`server.js:8957`, `8978-8979`, `9002`) | exact |
| `server.js` — header env doc block (`28`) + boot log (`17499`) | config / docs-in-code | transform | Existing env doc lines `server.js:15-44`; boot log `17499` | exact |
| `docker-compose.yml` (`77`) | config (deployment) | transform (compose interpolation) | Sibling `${VAR:-default}` lines `docker-compose.yml:44-95` | exact |
| `.env.example` (`112-118`) | config (operator doc) | transform | Its own `TRUST_PROXY` block (`112-118`) + OIDC block pinned at `test/oidc-docs.test.mjs:75-84` | exact |
| `docs/DEPLOY.md` (`207-212`, `276-288`, `1380-1383`) | docs | — | Its own `TRUST_PROXY` prose + `WORKSPACE_CREATION`/`SUPER_ACCESS` doc style (`219-235`) | exact |
| `docs/wiki/en/deploy-proxy-dns.md` (`60-65`, `67-71`, `93-102`, `249-255`) | docs | — | Its own proxy-obligation + Nginx snippet sections; FR twin | exact |
| `docs/wiki/fr/deploy-proxy-dns.md` (`63-66`, `72-74`, `96-105`, `259-265`) | docs (FR twin) | — | EN page mirrored structure (`test/wiki-i18n.test.mjs` parity) | exact |
| `docs/wiki/en|fr/deploy-quickstart.md` (`82-84` / `86-89`) | docs (env `.env` block) | — | Their own `.env` sample block (same file) | exact |
| `docs/wiki/en|fr/deploy-troubleshooting-limits.md` (`96-99` / `102-107`) | docs (security bullet) | — | Their own `TRUST_PROXY` bullet | exact |
| `test/compose-config.test.mjs` (modify) | test (config pin) | file-I/O | Own parse pin `26-36` + config layer `47-74` | exact |
| `test/proxy-client-identity.test.mjs` (NEW) | test (regression) | request-response | `test/hardening.test.mjs:82-152`, `test/login-throttle.test.mjs:23-63`, `test/tfa-enrollment.test.mjs:183-207`, `test/tfa-login.test.mjs:49-77`, `test/creation-gate.test.mjs:22-60,106-114` | role-match |
| `test/proxy-docs-pin.test.mjs` (NEW) | test (doc/static pin) | file-I/O | `test/oidc-docs.test.mjs:18-27,75-84`, `test/wiki-validation-134.test.mjs:25-40,313-333` | role-match |

---

## Pattern Assignments

### `server.js` — env parse + boot-refuse (config, transform)

**Analog:** `server.js:231-241` (sentinel parse) + `server.js:328-342` (boot-refuse block)

**Sentinel + strict-token parse pattern** (lines 231-241, 252, 269-270):
```js
const _SUPER_ACCESS_RAW = process.env.SUPER_ACCESS;
const SUPER_ACCESS = _SUPER_ACCESS_RAW === undefined ? true : _SUPER_ACCESS_RAW === 'true' ? true : _SUPER_ACCESS_RAW === 'false' ? false : null; // sentinel → boot-refuse
...
const TRUST_PROXY = process.env.TRUST_PROXY === 'true';
...
const _S3_PATH_STYLE_RAW = process.env.S3_PATH_STYLE;
const S3_PATH_STYLE = _S3_PATH_STYLE_RAW === undefined ? true : _S3_PATH_STYLE_RAW === 'true' ? true : _S3_PATH_STYLE_RAW === 'false' ? false : null; // sentinel → boot-refuse
```

**Boot-refuse pattern** (lines 328-342):
```js
/* Phase 78 (T-78-01): boot-refuse on an invalid WORKSPACE_CREATION token — a
   typo must never silently weaken or open the gate. Runs before listen (the
   module top evaluates before main()), via the wired main().catch exit path. */
if (WORKSPACE_CREATION === null) {
  logError(`WORKSPACE_CREATION: invalid value ${JSON.stringify(_WORKSPACE_CREATION_RAW)} — only 'true' or 'false' are accepted (unset defaults to false)`);
  process.exit(1);
}
...
if (S3_PATH_STYLE === null) {
  logError(`S3_PATH_STYLE: invalid value ${JSON.stringify(_S3_PATH_STYLE_RAW)} — only 'true' or 'false' are accepted (unset defaults to true)`);
  process.exit(1);
}
```

**Apply:** add `const TRUST_PROXY_HOPS` right after `TRUST_PROXY` (line 252) with `''` → `1`, integer `1..10` accepted, else `null` sentinel (RESEARCH Code Examples lines 297-303); append `if (TRUST_PROXY_HOPS === null) { logError(...); process.exit(1); }` to the same block at `~342` with an error naming the variable and the range `1 to 10`. `logError` is defined at `server.js:316`.

**Env doc header pattern** (line 28, to extend after):
```
     TRUST_PROXY=false      opt-in: read X-Forwarded-* (set true behind Traefik)
```
Add `TRUST_PROXY_HOPS=1` line directly after. Boot log analog (`17499`):
```js
logInfo(`sessions: ${SESSION_DAYS}d ttl · sign-ups: ${ALLOW_SIGNUP ? 'open' : 'closed'} · secure cookie: ${SECURE_COOKIE} · trust proxy: ${TRUST_PROXY}`);
```
(append `(hops: ${TRUST_PROXY_HOPS})` only when `TRUST_PROXY` is true — optional, no test pin.)

**Imports:** add `import net from 'node:net';` next to `server.js:51-57` (`import http from 'node:http'; import fs ...`).

---

### `server.js` — `forwardedClientIp()` / `clientIp()` (utility, request-response)

**Analog:** `server.js:7614-7620` (`firstForwardedValue`) and `server.js:7669-7672` (`clientIp`)

**Current helper region** (lines 7614-7620, 7669-7672):
```js
/* HARD-05 (D-07): one first-value discipline for every trusted proxy header —
   multi-value x-forwarded-* collapses to its first value. An absent header
   yields '' so each caller's existing truthiness gate behaves unchanged. */
function firstForwardedValue(req, header) {
  const raw = req.headers[header];
  return raw ? String(raw).split(',')[0].trim() : '';
}
...
function clientIp(req) {
  if (TRUST_PROXY && firstForwardedValue(req, 'x-forwarded-for')) return firstForwardedValue(req, 'x-forwarded-for');
  return req.socket.remoteAddress || 'unknown';
}
```

**Do NOT touch** `firstForwardedValue`, `proto()` (`7622-7625`), `publicBase()` (`7627-7634`), `sameOrigin()` (`7674-7679`) — `test/hardening.test.mjs:89-152` pins first-value `x-forwarded-host`.

**Target shape** (RESEARCH Code Examples lines 322-341): new `forwardedClientIp(req)` (split comma, trim, filter Boolean, `idx = parts.length - TRUST_PROXY_HOPS`, `idx < 0` → `''`, `net.isIP(candidate)` else `''`) called only by `clientIp`; fallback `req.socket.remoteAddress || 'unknown'`. Single-element header with default hops=1 must resolve to `parts[0]` (keeps `test/login-throttle.test.mjs:44-60` and `test/error-codes.test.mjs:460-517` harnesses green).

**All callers benefit** — 8 `tooMany(...clientIp(req))` sites quoted in RESEARCH (`8237`, `8957`, `9576`, `9825`, `9989`, `14226`, `15874`, `17025`); none need edits except the 2FA additions below.

---

### `server.js` — 2FA companion throttles + success-clear (route/middleware, request-response)

**Analog (exact):** login two-stage throttle at `server.js:8957`, `8978-8979`, `9002`.

**Two-stage pattern** (lines 8957, 8978-8979):
```js
if (tooMany(`login-ip|${clientIp(req)}`, 50, 15 * 60 * 1000)) return fail(res, 429, 'tooManyAttempts', 'Too many attempts. Try again later.');
...
const acctKey = row ? `login-acct|${row.id}` : `login-acct|h:${sha256(email)}`;
if (tooMany(acctKey, 10, 5 * 60 * 1000)) return fail(res, 429, 'tooManyAttempts', 'Too many attempts. Try again later.');
```

**Success-clear discipline** (lines 8999-9002 — account key only, IP key is failure-consumed):
```js
/* MAJ-04 (187-04): success clears ONLY the account key — the IP budget is
   failure-consumed, so a valid credential can never reset the shared
   per-IP scrypt cap. */
attempts.delete(acctKey); // same key that was checked — unknown-email lock clears too (MAJ-01)
```

**Current 2FA sites to extend** (`9571-9577`, `9820-9826`, `9988-9990`, `10084`):
```js
// server.js:9571-9577 (/api/auth/tfa/enable)
if (pathname === '/api/auth/tfa/enable' && method === 'POST') {
  if (!sameOrigin(req)) return fail(res, 403, 'crossOriginRejected', 'Cross-origin request rejected');
  const user = await requireUser(req, res);
  if (!user) return;
  // D-11: this exact budget shape is what Phase 17's login second step reuses.
  if (tooMany(`2fa-verify|${clientIp(req)}|${user.email}`, 5, 15 * 60 * 1000))
    return fail(res, 429, 'tooManyAttempts', 'Too many attempts. Try again later.');
```
```js
// server.js:9820-9826 (/api/auth/tfa/factors/enable) — same shape, same key
  // D-11 budget shape — the same band the legacy enable route uses.
  if (tooMany(`2fa-verify|${clientIp(req)}|${user.email}`, 5, 15 * 60 * 1000))
    return fail(res, 429, 'tooManyAttempts', 'Too many attempts. Try again later.');
```
```js
// server.js:9988-9990 (/api/auth/tfa/login) — challenge already carries user_id/email
  // D-11 budget shape, keyed 2fa-login|ip|email (constants match tfa/enable).
  if (tooMany(`2fa-login|${clientIp(req)}|${challenge.email}`, 5, 15 * 60 * 1000))
    return fail(res, 429, 'tooManyAttempts', 'Too many attempts. Try again later.');
```
```js
// server.js:10077-10084 (success-clear list; comment pinned by MAJ-04 rule)
for (const key of [`login-acct|${outcome.user.id}`, `2fa-login|${clientIp(req)}|${challenge.email}`]) attempts.delete(key);
```

**Apply** (RESEARCH Pattern 2 / Code Examples lines 347-360): append `if (tooMany(\`2fa-verify-acct|${user.id}\`, 5, 15 * 60 * 1000)) return fail(res, 429, 'tooManyAttempts', 'Too many attempts. Try again later.');` directly after the existing line at `9576` and `9825`; append `2fa-login-acct|${challenge.user_id}` check after `9989`; add `2fa-login-acct|${outcome.user.id}` to the for-of list at `10084`. Keep request order (`sameOrigin` → user/challenge → throttle → `readJson`) — pinned by `test/tfa-login.test.mjs` (Pitfall 22). Do not clear `2fa-verify-acct` on enable success.

**Throttle primitive** (`server.js:7944-7958`) is unchanged; budget constants are literal `5, 15 * 60 * 1000` at each call site (existing convention — no shared constant).

---

### `docker-compose.yml` (config, transform)

**Analog:** own `${VAR:-default}` lines in the same `environment:` block (lines 44-95), e.g.:
```yaml
      SECURE_COOKIE: ${SECURE_COOKIE:-auto}
      TRUST_PROXY: ${TRUST_PROXY:-true}
      MAX_BODY_BYTES: ${MAX_BODY_BYTES:-8388608}
```
**Apply:** replace line 77 with a comment + `TRUST_PROXY: ${TRUST_PROXY:-false}` (RESEARCH Code Examples lines 365-371). Do **not** add an `environment:` entry for `TRUST_PROXY_HOPS` (`env_file: .env` at lines 40-42 already passes it; code default 1). Note the `env_file` comment at lines 35-39 explains env_file vs interpolation semantics.

---

### `.env.example` (config/operator doc, transform)

**Analog:** own block at lines 112-118:
```
# Trust X-Forwarded-For / -Host / -Proto from the proxy in front of the app.
# The code default is FALSE: with no proxy the server reads NO X-Forwarded-* header,
# so header rotation cannot spoof the per-IP throttles. Set true ONLY behind a proxy
# that overwrites these headers (e.g. Traefik). Without it behind a proxy, the login
# throttle keys on the proxy's address (shared budget) and the Secure cookie flag is
# no longer detected from the request headers.
TRUST_PROXY=false
```
**Apply:** rewrite the comment (compose default is now false too; proxy must **append or overwrite** XFF; mention hop-aware right-most selection) and add `TRUST_PROXY_HOPS=1` line with its own short comment. Keep the OIDC block untouched — pinned by `test/oidc-docs.test.mjs:75-84,247-280`. `docs/*` and `README.md` are `.prettierignore`d; `.env.example` is not JS so prettier does not apply.

---

### `docs/DEPLOY.md` (docs)

**Analog:** own paragraphs at `207-212`, `276-288`, `1380-1383`; sibling strict-env doc style at `219-235` (`WORKSPACE_CREATION` / `SUPER_ACCESS` paragraphs) for "accepts exactly …" prose.

Excerpts to rewrite:
- `207-210`: `.env` sample comment + `TRUST_PROXY=true` (keep the explicit Traefik opt-in value; update the comment; add `TRUST_PROXY_HOPS=1` or explain it in the note).
- `276-288`: "The code default is `TRUST_PROXY=false` … The bundled `docker-compose.yml` interpolates `${TRUST_PROXY:-true}` …" → rewrite for `${TRUST_PROXY:-false}` opt-in + hop-aware `clientIp` + `TRUST_PROXY_HOPS` + supported-proxy posture (append/overwrite requirement).
- `1380-1383`: security bullet "`TRUST_PROXY` defaults to `false` in the code and must be opted into explicitly … Keep the container behind Traefik with `TRUST_PROXY=true`" → add compose default false + hops + append/overwrite requirement.

**Constraint:** do not touch `--repo` / `git clone` lines in this file — scanned by `test/wiki-validation-134.test.mjs:313-333` (DEPLOY.md is in the `files` list).

---

### Wiki EN/FR twins — `deploy-proxy-dns.md`, `deploy-quickstart.md`, `deploy-troubleshooting-limits.md`

**Analog:** each page's own twin structure; parity enforced by `test/wiki-i18n.test.mjs` and `test/wiki-structure.test.mjs:163` (slug `deploy-proxy-dns` required). `test/wiki-validation-134.test.mjs:25-40` shows the `readWiki(lang, slug)` convention.

**EN `deploy-proxy-dns.md` edits** (FR twin mirrors each):
- Lines 60-65 (bullets): add `X-Forwarded-For` obligation — proxy must append or overwrite it (`$proxy_add_x_forwarded_for`, Caddy defaults, Traefik default append); `TRUST_PROXY=true` explicit opt-in; hops = number of appending proxies.
- Lines 67-71 (proxy table): update Nginx row ("`proxy_set_header` for both forwarded headers" → three headers) and Caddy/Traefik rows for XFF/hops.
```markdown
| **Traefik** | nothing — use the bundled labels and network | <https://doc.traefik.io/traefik/> |
| **Caddy** | drop the `labels:` and `networks:` blocks, publish `127.0.0.1:8080:8080`, add `flush_interval -1` | <https://caddyserver.com/docs/caddyfile/directives/reverse_proxy> |
| **Nginx** | same, plus `proxy_set_header` for both forwarded headers and `proxy_buffering off` | <https://nginx.org/en/docs/http/ngx_http_proxy_module.html> |
```
- Lines 93-102 (Nginx snippet + "needs all three directives"):
```nginx
location / {
  proxy_pass http://127.0.0.1:8080;
  proxy_set_header X-Forwarded-Proto $scheme;
  proxy_set_header X-Forwarded-Host  $host;
  proxy_set_header X-Forwarded-For   $proxy_add_x_forwarded_for;
  proxy_buffering off;
}
```
- Lines 249-255: "The bundled docker-compose passes `TRUST_PROXY=true` explicitly for the Traefik deployment." → replace with opt-in default posture + `TRUST_PROXY_HOPS` paragraph.

**FR `deploy-proxy-dns.md`** — mirror at lines 63-66 (bullets), 72-74 (table), 96-105 (snippet, "les trois directives" wording), 259-265 (TRUST_PROXY paragraph). Keep U+2019 apostrophes and existing headings/slugs; do not touch `--repo` / `git clone` lines.

**Quickstart** EN `82-84` / FR `86-89`: comment "Behind Traefik this must be true…" → compose default false, explicit `.env` opt-in behind Traefik, mention `TRUST_PROXY_HOPS` default 1. Keep `TRUST_PROXY=true` as the sample `.env` value for the documented Traefik deployment.

**Troubleshooting** EN `96-99` / FR `102-107`: remove "(the bundled compose file sets it)" / "(le fichier compose fourni le définit)"; state compose default false + opt-in + hops.

---

### `test/compose-config.test.mjs` (test, config pin)

**Analog:** own parse pin at `26-36` and optional-docker config layer at `47-74`.

**Parse pin style** (lines 26-36):
```js
test('compose forwards MASTER_KEY_PREVIOUS via optional :- form, directly after MASTER_KEY', () => {
  const lines = readFileSync(COMPOSE, 'utf8').split('\n');
  const masterIdx = lines.findIndex(l => l.trim().startsWith('MASTER_KEY:'));
  assert.ok(masterIdx !== -1, 'MASTER_KEY line exists in docker-compose.yml');
  ...
  assert.ok(line.includes('${MASTER_KEY_PREVIOUS:-'), 'uses the optional ${MASTER_KEY_PREVIOUS:-} form (fresh installs keep booting)');
  assert.ok(!line.includes(':?'), 'never uses the required :? form (T-35-03)');
});
```

**Config layer with skip** (lines 47-59):
```js
test('docker compose config exits 0 with MASTER_KEY_PREVIOUS unset (fresh install boots)', async t => {
  const env = { ...BASE_ENV };
  delete env.MASTER_KEY_PREVIOUS;
  try {
    await execFileAsync('docker', ['compose', 'config', '--quiet'], { env, cwd: fileURLToPath(new URL('../', import.meta.url)) });
  } catch (err) {
    if (err.code === 'ENOENT') {
      t.skip('docker compose unavailable');
      return;
    }
    throw err;
  }
});
```

**Apply:** import surface already present (`assert`, `execFile`, `readFileSync`, `test`, `fileURLToPath`, `promisify`, `COMPOSE`, `BASE_ENV`). Add the NV2 parse pin from RESEARCH Code Examples lines 429-436 (find `TRUST_PROXY:` line, assert includes `${TRUST_PROXY:-false}`, assert `!includes(':-true')`). Optional rendered-value assert: run `docker compose config` with `BASE_ENV` (no `TRUST_PROXY`) and assert `TRUST_PROXY: "false"` — note `BASE_ENV` at line 40 spreads `process.env`, so delete `env.TRUST_PROXY` explicitly like lines 48-49.

---

### `test/proxy-client-identity.test.mjs` (NEW — test, regression)

**Analogs (compose from these four source patterns):**

1. **Per-scenario boot + single-value XFF requests** — `test/login-throttle.test.mjs:23-63`:
```js
async function boot(name, extraEnv = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), `projects-login-throttle-${name}-`));
  const srv = await startServer({
    dataDir: dir,
    env: { MASTER_KEY: 'login-throttle-suite-key', TRUST_PROXY: 'true', ...extraEnv },
  });
  return srv;
}
...
const throttled = r => r.status === 429 && r.data?.code === 'tooManyAttempts';
```
Harness import: `import { ADMIN, signup, startServer, ... } from './helpers/server.mjs';` (helpers at `test/helpers/server.mjs`: `startServer({dataDir, env})` merges `BASE_ENV` at line 69, `signup`, `login`, `withDb`, `client`).

2. **TRUST_PROXY trust-proxy fixture + multi-value XFF via raw fetch** — `test/hardening.test.mjs:85-108`:
```js
async function trustProxyServer() {
  return startServer({ env: { TRUST_PROXY: 'true' } });
}
...
const res = await fetch(`${server.base}/api/invites/${token}/accept`, {
  method: 'POST',
  headers: { 'content-type': 'application/json', 'x-forwarded-proto': 'https', 'x-forwarded-host': 'a.com, evil.com', origin: 'https://a.com' },
  body: JSON.stringify({ ... }),
});
```

3. **2FA enable 6th-attempt lockout shape** — `test/tfa-enrollment.test.mjs:183-207`:
```js
for (let i = 0; i < 5; i++) {
  const res = await enable(a, { code: '000000' });
  assert.equal(res.status, 400, `attempt ${i + 1} is verified (not locked out yet)`);
  assert.equal(res.data.code, 'codeRejected');
}
...
const locked = await fetch(`${server.base}/api/auth/tfa/enable`, {
  method: 'POST',
  headers: { 'content-type': 'application/json', cookie: a.cookie() },
  body: JSON.stringify({ code: '000000' }),
});
assert.equal(locked.status, 429);
assert.equal((await locked.json()).code, 'tooManyAttempts');
```
Shared pattern for tfa-login: `test/tfa-login.test.mjs:49-77` (`raw()` with cookie + `extraHeaders`, `challengeCookieOf`, `pending()`) and `setupTfa` (`83-93`). Use `totpAt(secret, ...)` from `../totp.js`.

4. **Boot-refuse spawn helper** — `test/creation-gate.test.mjs:22-60` (`bootAttempt(extraEnv)` → `{ code, output }`) and its loop at `106-114`:
```js
for (const token of ['TRUE', '', ' ', 'yes', '1']) {
  test(`invalid WORKSPACE_CREATION token ${JSON.stringify(token)} boot-refuses ...`, async () => {
    const { code, output } = await bootAttempt({ WORKSPACE_CREATION: token });
    assert.equal(code, 1, `must exit 1, got ${code}`);
    assert.match(output, /WORKSPACE_CREATION/, 'the error names the variable');
    ...
  });
}
```
Reuse this `bootAttempt` verbatim (copy the function; helpers/server.mjs has no spawn-refuse export). For `TRUST_PROXY_HOPS` invalid tokens: `['0', '-1', 'abc', '1.5', '11']`; empty string must boot as default 1 (use `startServer` or `bootAttempt` exit path).

**Named tests to write** — exactly per RESEARCH Code Examples lines 386-425 and Validation Map: NV5 rotating left-most XFF → signup 6th = 429; rotating single-value XFF → `2fa-verify-acct` (enable) 6th = 429; rotating single-value XFF → `2fa-login-acct` 6th = 429; `TRUST_PROXY_HOPS=2` right-index selection + short-chain socket fallback; invalid token boot-refuse + empty=1. One fresh server per scenario (in-memory `attempts` Map isolation — Pitfall 8).

---

### `test/proxy-docs-pin.test.mjs` (NEW — test, doc/static pin)

**Analogs:** `test/oidc-docs.test.mjs:18-27` (read docs + `assert.match`) and `test/wiki-validation-134.test.mjs:25-40` (EN/FR loop).

```js
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = rel => fs.readFileSync(path.join(REPO, rel), 'utf8');
const deploy = read('docs/DEPLOY.md');
const envExample = read('.env.example');
```
```js
const WIKI = path.join(ROOT, 'docs', 'wiki');
const LANGS = ['en', 'fr'];
const readWiki = (lang, slug) => read('docs', 'wiki', lang, `${slug}.md`);
```

**Pins to write** (RESEARCH Validation Map NV2 row): `.env.example` has `TRUST_PROXY=false` and `TRUST_PROXY_HOPS=1`; `docs/DEPLOY.md` no longer claims compose sets `:-true` and describes opt-in + hops + append/overwrite obligation; both EN/FR `deploy-proxy-dns` Nginx snippets include `proxy_set_header X-Forwarded-For   $proxy_add_x_forwarded_for;`; both quickstart and troubleshooting twins state compose default false + hops (assert presence of `TRUST_PROXY_HOPS` and absence of the stale "(the bundled compose file sets it)" / "(le fichier compose fourni le définit)"). Loop over `LANGS` for every FR/EN assertion.

**Comment-only updates (no assertions):**
- `test/error-codes.test.mjs:456-459` — correct stale "the throttle never trips in 11 attempts" comment (test body at `484-517` unchanged; it already asserts 429 at attempt 11 via the account budget).
- `test/tfa-enrollment.test.mjs:4,59` — mention companion `2fa-verify-acct|user.id`.
- `test/login-throttle.test.mjs:8-9` — note single-value XFF = hop 0 under hop-aware `clientIp` (harness unchanged).
- `test/hardening.test.mjs:1-11` — optional wording only.

---

## Shared Patterns

### In-memory throttle (`tooMany`) + success-clear discipline
**Source:** `server.js:7944-7958`, `server.js:8999-9002`, `server.js:10077-10084`
**Apply to:** all new 2FA throttle lines
```js
const attempts = new Map();
function tooMany(key, max = 10, windowMs = 15 * 60 * 1000) {
  const t = now() + throttleClockSkew;
  const row = attempts.get(key);
  if (!row || t > row.reset) {
    attempts.set(key, { n: 1, reset: t + windowMs });
    if (attempts.size > 5000) for (const [k, v] of attempts) if (t > v.reset) attempts.delete(k);
    return false;
  }
  row.n += 1;
  return row.n > max;
}
```
Rules: same 429 body `fail(res, 429, 'tooManyAttempts', 'Too many attempts. Try again later.')`; IP-keyed budgets are failure-consumed (never deleted on success); account-keyed budgets are cleared on successful completion (add `2fa-login-acct|<id>` to the `10084` list; never delete `2fa-verify-acct`).

### Boot-refuse for invalid env tokens
**Source:** `server.js:328-342`
**Apply to:** `TRUST_PROXY_HOPS` sentinel check — `logError` naming the variable + valid range, `process.exit(1)`, before `server.listen`.

### Test harness (real server, real SQLite, no mocks)
**Source:** `test/helpers/server.mjs:16-39, 57-127`
**Apply to:** `test/proxy-client-identity.test.mjs`
```js
const srv = await startServer({ dataDir: dir, env: { MASTER_KEY: '...', TRUST_PROXY: 'true' } });
try { ... } finally { await srv.stop(); }
```
- `BASE_ENV` sets `HOST: '127.0.0.1'`, `ALLOW_SIGNUP: 'true'`, `WORKSPACE_CREATION: 'true'`, etc.; `env` overrides merge over it; pass `undefined` for a key to strip it (lines 69-77).
- Signup is IP-throttled 5/hour per process — at most one user per fresh server; use rotating single-value XFF to simulate distinct client IPs.

### Strict-token env validation (numbers)
**Source:** `server.js:297-303` (`LOG_LEVEL` trimmed-lowercase parse style) + `328-342` (sentinel boot-refuse)
**Apply to:** `TRUST_PROXY_HOPS` (`String(process.env.TRUST_PROXY_HOPS ?? '').trim()`; `''` → 1; `/^\d+$/` and `1..10` else `null`).

### Docs EN/FR parity
**Source:** `test/wiki-i18n.test.mjs`, `test/wiki-structure.test.mjs:163`, `test/wiki-validation-134.test.mjs:313-333`
**Apply to:** all six wiki pages — identical structure/heading set, keep slugs, FR U+2019 apostrophes, `--repo`/`git clone` lines untouched.

### Source-pin comments
**Source:** `test/unsubscribe-route.test.mjs:314-329` (block matched and substring-asserted on `server.js`)
**Apply to:** do **not** edit `server.js:16974-17026` consolidated unsubscribe contract comment (`unsub|<ip>` wording stays true under hop-aware identity).

### Prettier / lint gate
`printWidth: 160`, `singleQuote: true`, trailing commas; JS/test edits must pass `npm run format:check` + `npm run lint`; `docs/` and `README.md` are `.prettierignore`d. Zero new dependencies (`package.json` `dependencies` stays `@office-kit/xlsx`, `pg`, `web-push`).

---

## No Analog Found

| File | Role | Data Flow | Reason |
|------|------|-----------|--------|
| `server.js` — hop-aware right-index selection logic (inside new `forwardedClientIp`) | utility | request-response | No hop-aware XFF parser exists in-repo; structural analog is `firstForwardedValue` (`7617-7620`) but the selection/`net.isIP` logic is new — implement per RESEARCH Pattern 1 / Code Examples `322-341`. Do not reuse `firstForwardedValue` (HARD-05). |

All other files/edits have a direct in-repo analog; the new test files assemble known harness idioms listed above.

## Metadata

**Analog search scope:** repo root (`server.js`, `docker-compose.yml`, `.env.example`), `docs/`, `docs/wiki/{en,fr}/`, `test/`, `test/helpers/`
**Files scanned:** 24 (all verified git-tracked; no `.gsd/` mirror paths used — `.gsd/` is gitignored)
**Pattern extraction date:** 2026-12-18
