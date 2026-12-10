# Phase 169: Webhook Hardening & Broken-Windows Disposition - Pattern Map

**Mapped:** 2026-12-10
**HEAD at mapping:** `cf692d8b`
**Files analyzed:** 6 file surfaces (2 product-code, 1 test, 1 planning artifact, 2 release surfaces, 1 ephemeral script)
**Analogs found:** 5 / 6 (the ledger artifact has no in-repo analog; it is governed by an external tool contract)

**Tracked-source note:** every analog path named below was verified with `git ls-files -- <path>` and is git-tracked repo source. The only non-repo artifact referenced is the installed GSD tool module `~/.config/opencode/gsd-core/bin/lib/broken-windows.cjs` — that is an **external tool dependency on this machine**, not a gitignored mirror of tracked repo source. Never copy it into the repo, and never name a `.gsd/` capability mirror as an analog.

## File Classification

| New/Modified File | Role | Data Flow | Closest Analog | Match Quality |
|---|---|---|---|---|
| `server.js` (edit at :9512-9515) | route handler (in-line authorization gate) | request-response | `server.js:7237-7315` — the five existing `passTokenOk(` call sites (same file) | exact |
| `test/webhook-routes.test.mjs` (add 1-2 `test(...)` cases) | test (HTTP integration, real server + real SQLite) | request-response + DB side-effect assertion | same file: `postTest` helper `:210-217`, SSRF test `:232-245`, `NOW` `:13`, `insertHook` `:22-38` | exact |
| `.planning/WINDOWS.md` (repair + 19-row adjudication) | planning artifact / config (ledger) | transform (read → parse → render → atomic write) | none in repo → governed by `broken-windows.cjs` tool contract | no analog |
| one-off repair/regeneration script (ephemeral; `/tmp/opencode/…` unless owner wants it committed) | utility script | transform / file-I/O | `scripts/i18n-scan.mjs` (repo script shape) + the tool module's `parseLedger`/`renderLedger`/`renderTable` API | role-match |
| `package.json` (version) | config | transform | `test/release-identity.test.mjs:37-45` (the pin), `package.json:3` | exact |
| `package-lock.json` (both version fields) + `CHANGELOG.md` (first heading) | config / docs | transform | `test/release-identity.test.mjs:46-62`, `CHANGELOG.md:1-10` | exact |

---

## Pattern Assignments

### `server.js` — second-layer token compare at :9512 (route handler, request-response)

**Analog:** `server.js:7250` (one of the five precedent sites) — same file, same guard family.

**Import already in place** (`server.js:64`) — no import change needed:
```js
import { passTokenOk } from './pass-token.mjs';
```

**Auth/guard precedent shape** (`server.js:7237-7252`):
```js
if (pathname === '/api/internal/webhook-pass' && method === 'POST') {
  if (!process.env.WEBHOOK_TEST_TOKEN || !passTokenOk(req.headers['x-webhook-token'], process.env.WEBHOOK_TEST_TOKEN)) {
    return fail(res, 404, 'notFound', 'Not found');
  }
```
The other four sites are `:7237` (REMINDER), `:7282` (EMAIL), `:7303` / `:7315` (BACKUP). All six occurrences in the file use the identical `!process.env.X || !passTokenOk(...)` shape.

**Current target and the three gates that must survive unchanged** (`server.js:9508-9523`):
```js
    /* T-67-10: the test rides the IDENTICAL guarded pipeline as real
       events — deliverWebhook re-checks ssrfOk per attempt, signs with the
       hook secret, and the fetch carries the same 10 s timeout. No bypass
       path exists. Awaited here: the caller wants the immediate result. */
    const tokenOk = process.env.WEBHOOK_TEST_TOKEN && req.headers['x-webhook-token'] === process.env.WEBHOOK_TEST_TOKEN;
    const fetchFn = tokenOk && body?.fetch ? webhookTestFetch(body.fetch, []) : undefined;
    const lookup = tokenOk && body?.lookup ? webhookTestLookup(body.lookup) : undefined;
    const atMs = tokenOk && Number.isFinite(body?.now) ? body.now : now();
```

**Replacement (boolean-identical; keeps the env precheck literally first)** — verified against the pin regex in `test/pass-token.test.mjs:49`:
```js
    /* HARD-01 (Phase 169): the compare was a raw === (timing side channel).
       The env-existence precheck stays FIRST — same shape as the five internal
       pass routes, and test/pass-token.test.mjs's MJ-01 pin requires it. */
    const testTokenRejected =
      !process.env.WEBHOOK_TEST_TOKEN || !passTokenOk(req.headers['x-webhook-token'], process.env.WEBHOOK_TEST_TOKEN);
    const tokenOk = !testTokenRejected;
    const fetchFn = tokenOk && body?.fetch ? webhookTestFetch(body.fetch, []) : undefined;
    const lookup = tokenOk && body?.lookup ? webhookTestLookup(body.lookup) : undefined;
    const atMs = tokenOk && Number.isFinite(body?.now) ? body.now : now();
```
Lines `:9513-9515` are byte-unchanged by design (D-01: the override powers must not move).

**Error handling / response contract** (`server.js:9516-9523`) — untouched; note the route returns **200** regardless of token validity:
```js
    try {
      await deliverWebhook(delivery, atMs, fetchFn, lookup);
    } catch (err) {
      logWarn(`webhook test delivery ${delivery.id}: ${err.message}`);
    }
    const after = await db.get('select status, last_status_code, last_error from webhook_deliveries where id = ?', [delivery.id]);
    return json(res, 200, { ok: after?.status === 'delivered', statusCode: after?.last_status_code ?? null, error: after?.last_error || null });
```

**The structural pin that constrains the rewrite** (`test/pass-token.test.mjs:40-53`):
```js
test('every server.js passTokenOk call site carries an env-existence precheck (MJ-01)', () => {
  const src = fs.readFileSync(new URL('../server.js', import.meta.url), 'utf8');
  const sites = src
    .split('\n')
    .map((line, i) => [i + 1, line])
    .filter(([, line]) => line.includes('passTokenOk(') && !line.trim().startsWith('//'));
  assert.ok(sites.length >= 5, `expected the internal pass routes to call passTokenOk — found only ${sites.length} call site(s)`);
  for (const [ln, line] of sites) {
    assert.ok(
      /!\s*process\.env\.[A-Z_]+\s*\|\|/.test(line),
      `server.js:${ln} calls passTokenOk without the "unset env fails first" precheck — a dropped precheck + unset env would become an auth bypass`,
    );
  }
});
```
Consequences (Pitfall 1 in RESEARCH): `const tokenOk = process.env.WEBHOOK_TEST_TOKEN && passTokenOk(...)` **reddens this test**; so does writing `passTokenOk(` on a non-`//` comment line. After the edit the scan counts **6** sites (still `>= 5`, so the assert holds).

**Helper contract being reused** (`pass-token.mjs:19-35`) — no change, reference only:
```js
export function passTokenOk(headerValue, envValue) {
  const a = crypto.createHash('sha256').update(String(headerValue ?? '')).digest();
  const b = crypto.createHash('sha256').update(String(envValue ?? '')).digest();
  const equal = crypto.timingSafeEqual(a, b);
  return equal && Boolean(envValue);
}
```

---

### `test/webhook-routes.test.mjs` — the discriminating regression (test, request-response)

**Analog:** the same file. Copy its harness idioms verbatim; do **not** introduce a new fixture.

**Imports + constants** (`:5-13`):
```js
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { startServer, withDb, signup, client, inviteToken } from './helpers/server.mjs';

const TOKEN = 'webhook-test-token';
const SECRET = 'whsec-route-secret';
// Window-relative on purpose (time-bomb fix, v3.10 / D-06 / R-18) …
const NOW = Date.now() - 86400000;
```

**Hook fixture + env injection** (`:22-38`, `:40-41`) — direct DB insert (bypasses URL validation, so a private-IP literal is legal here):
```js
const insertHook = (h = {}) => {
  const hook = {
    id: h.id || `wh-${Math.random().toString(36).slice(2, 8)}`,
    url: h.url || 'https://hook.test/flows/abc',
    format: h.format || 'teams-adaptive',
    events: h.events || '["task.created"]',
    status: h.status || 'active',
  };
  withDb(server.dbPath, db => db.prepare('insert into webhook_hooks (…) values (?,?,?,?,?,?,?,?,?,?)')
    .run(hook.id, ws.id, 'p1', hook.url, SECRET, hook.format, hook.events, hook.status, 'u-owner', NOW));
  return hook;
};

before(async () => {
  server = await startServer({ env: { WEBHOOK_TEST_TOKEN: TOKEN } });
```

**Existing call helper** (`:210-217`) — note it **always** sends the token, so the new discriminating test needs its own parameterised `send(hook, token)` (as sketched in RESEARCH § Code Examples). Keep the `cookie: cl.cookie()` + `'content-type': 'application/json'` header shape:
```js
const postTest = (cl, path, body) =>
  fetch(server.base + path, {
    method: 'POST',
    headers: { 'content-type': 'application/json', cookie: cl.cookie(), 'x-webhook-token': TOKEN },
    body: JSON.stringify(body),
  }).then(async r => ({ status: r.status, data: await r.json().catch(() => null) }));
```

**Side-effect assertion pattern to copy** (`:232-245`) — the SSRF test proves refusal is observed on the delivery row, not the status code:
```js
test('POST /test: a denied resolved IP is refused BEFORE any HTTP call (ssrfOk invoked)', async () => {
  const hook = insertHook({ id: 'wh-test-ssrf', url: 'https://sendtest-ssrf.logic.azure.com/w' });
  const r = await postTest(owner, `/api/workspaces/${ws.slug}/projects/p1/webhooks/${hook.id}/test`, {
    event: 'task.created',
    fetch: { statusCode: 200 },
    lookup: { 'sendtest-ssrf.logic.azure.com': ['10.1.2.3'] },
    now: NOW,
  });
  assert.equal(r.status, 200);
  assert.equal(r.data.ok, false, 'the SSRF refusal surfaces as ok:false');
  assert.equal(r.data.statusCode, null, 'no HTTP status — the call never left');
  const row = withDb(server.dbPath, db => db.prepare("select * from webhook_deliveries where hook_id = 'wh-test-ssrf'").get());
  assert.ok(row.last_error.includes('ssrf'), 'the refusal is recorded on the delivery row');
});
```

**Zero-network refusal proven by source** — `webhook-ssrf.js:23-29, 31-52`: a numeric host still goes through the resolver, `dns.lookup('10.0.0.1')` answers locally, `deniedIp` returns `a === 10` → `{ ok: false, reason: 'denied-ip: 10.0.0.1' }`. No DNS server, no socket.

**The discriminator math** — `next_attempt_at = atMs + BACKOFF_MS[0]`:
- `webhook-retry.js:12` → `export const BACKOFF_MS = [60_000, 300_000, …]`
- `server.js:3791-3794`:
```js
  const nextAt = nextAttemptMs({ attempt: d.attempt, retryAfterHeader, now: atMs });
  await db.run(
    "update webhook_deliveries set status = 'failed', next_attempt_at = ?, last_status_code = ?, last_error = ?, payload_hash = coalesce(?, payload_hash) where id = ? and attempt = ?",
    [nextAt, statusCode, lastError, payloadHash ?? null, d.id, newAttempt],
  );
```
So `body.now` honoured → `next_attempt_at ≈ NOW + 60_000`; ignored → `≈ now() + 60_000` (≈ a day apart). Three cases (valid / wrong / absent) per RESEARCH § Regression-test design; assert `200` + `ok:false` + `error` contains `ssrf` in all three so the test also pins the status contract.

**Validation note:** `body.now` is used only after `Number.isFinite(body?.now)` (`server.js:9515`) — do not broaden that check.

---

### `.planning/WINDOWS.md` — repair then adjudicate (planning artifact, transform)

**Analog:** none in the repo. The contract is the installed tool module. Do **not** hand-write table rows (that is exactly how the current drift was produced by commit `187241b1`).

**Current on-disk shape** — frontmatter counters (`:1-7`), a `TABLE_HEADER_LINE` table (`:16-35`), then the fenced JSON source of truth opened at `:37` with a **4-backtick** fence:
```
---
schema_version: 1
open_count: 19
waived_count: 0
fixed_count: 1
total_count: 20
last_updated: 2026-12-10T00:00:00.000Z
---
…
| id | phase | kind | file | line | description | status | reason | recorded_at | resolved_at |
|----|-------|------|------|------|-------------|--------|--------|-------------|-------------|
```
After the closing fence there is **trailing prose** — four legacy park-closure rows (`:301-304`, ids 118/125, "Park record closed, not rewritten"). They are *not* ledger entries and must be preserved byte-for-byte (RESEARCH anti-pattern list).

**Drift guard that blocks every write today** (`broken-windows.cjs:944-965`):
```js
        const onDiskEntries = parseJsonBlock(existing, preImageExpectedTotal);
        const expectedTable = renderTable(onDiskEntries);
        const actualTable = extractTableRegion(existing, preImageExpectedTotal);
        if (actualTable === null) { throw new WindowsError(exports.REASON.WINDOWS_LEDGER_TABLE_DRIFT, …); }
        if (actualTable !== expectedTable) {
            const driftedIds = diffTableRowIds(expectedTable, actualTable);
            throw new WindowsError(exports.REASON.WINDOWS_LEDGER_TABLE_DRIFT, `Ledger table in ${p} disagrees with the fenced JSON entries (the sole source of truth) …`);
        }
```

**Verified state at HEAD** (read-only run of the module this session):
```
entries 20   extractNull false   identical false
open ids 1,2,…,15,17,18,19,20          ← 19 rows; row 15 IS open (CONTEXT is off by one)
drifted: row 16 wording + status cell, rows 17/18 description text, rows 19/20 ABSENT from the table
```

**Verified repair recipe (simulated read-only end-to-end this session; both checks printed `true`):**
```js
// One-off node script (CJS require works from `node -e`; from an .mjs use createRequire)
const fs = require('fs');
const m = require(process.env.HOME + '/.config/opencode/gsd-core/bin/lib/broken-windows.cjs');
const raw = fs.readFileSync('.planning/WINDOWS.md', 'utf8');
const ledger = m.parseLedger(raw);                                   // throws WINDOWS_LEDGER_MALFORMED on counter drift

// (a) table repair — splice ONLY the table region, keep frontmatter + fence + trailing prose untouched
const expected = m.renderTable(ledger.entries);
const actual   = m.extractTableRegion(raw, ledger.entries.length);
const repaired = raw.replace(actual, expected);
// guard predicate now reports identical → CLI becomes writable

// (b) statuses + reasons in one pass — mutate entries, recompute counts yourself
const entries = ledger.entries.map(e => RATIFIED[e.id] ?? e);       // {status, reason, resolved_at}
const counts = { open: 0, waived: 0, fixed: 0 };
for (const e of entries) counts[e.status] += 1;
const next = { ...ledger, entries, ...counts, open_count: counts.open, waived_count: counts.waived,
               fixed_count: counts.fixed, total_count: entries.length, last_updated: new Date().toISOString() };

// (c) trailing prose survives renderLedger — slice after the closing fence
const trailing = repaired.slice(repaired.lastIndexOf('\n````') + 6);
fs.writeFileSync('/tmp/opencode/WINDOWS.md', m.renderLedger(next) + trailing);
// then re-parse the produced bytes and assert parseLedger + the drift predicate both pass before moving into place
```
Both properties were verified this session: the repaired file re-satisfies `extractTableRegion === renderTable`, and `renderLedger(next) + trailing` re-parses through `parseLedger` with consistent counters and a passing drift predicate.

**Tool surface facts the plan must respect** (all verified this session against `~/.config/opencode/gsd-core/bin/gsd-tools.cjs`):
- `node ~/.config/opencode/gsd-core/bin/gsd-tools.cjs windows status` → `{ ok: true, ledger: { open_count: 19, waived_count: 0, fixed_count: 1, total_count: 20, entries: […] } }` — the acceptance oracle. (There is no `gsd_run` MCP tool on this machine; invoke the CLI shim above.)
- `windows waive <id> "<reason>"` / `windows fixed <id>` exist and each acquire `.planning/.WINDOWS.lock`; `fixed` **cannot record a reason** (`markFixed` at `broken-windows.cjs:289-297` never touches `reason`), which is why reasons need the JSON-first regeneration path.
- The module exports `parseLedger, renderLedger, renderTable, extractTableRegion, markWaived, markFixed, withLedgerLock, cmdWindows*` — **`writeLedgerAtomic` is NOT exported**, so a script must write the file itself (tmp + rename) or go through the CLI.
- `markWaived` validates only non-emptiness (`broken-windows.cjs:277-280`); it does **not** reject a 4-backtick run. A reason containing ```` ```` ```` terminates the JSON fence and bricks the next parse — never put 4+ backticks in a reason.

---

### `package.json` + `package-lock.json` + `CHANGELOG.md` (release identity, transform)

**Analog:** `test/release-identity.test.mjs` is the executable pin; `CHANGELOG.md:8-10` is the heading format; AGENTS.md § Release tagging is the process.

**The pin that makes a partial bump red** (`test/release-identity.test.mjs:37-63`):
```js
test('release identity: package.json, package-lock (root + packages[""]) and CHANGELOG first heading agree', () => {
  assert.equal(pkg.version, '3.25.10', 'package.json version must be 3.25.10 (REL-01, D-121-5): …');
  assert.equal(lock.version, pkg.version, 'package-lock.json root version must equal package.json version (REL-02, …)');
  assert.equal(lock.packages[''].version, pkg.version, 'package-lock.json packages[""].version must equal package.json version (REL-02, …)');
  assert.ok(firstHeading, 'CHANGELOG.md has no `## [x.y.z]` heading (REL-01, D-121-4): …');
  assert.equal(firstHeading[1], pkg.version, 'CHANGELOG.md first heading version must equal package.json version (REL-03, …)');
});
```
Four surfaces move together: `package.json:3`, `package-lock.json:3`, `package-lock.json:9` (`packages[""]`), and `CHANGELOG.md` first `## [x.y.z]` heading. The test's **hardcoded literal** must be updated in the same commit (a bump without it fails the gate). Preferred mechanics (D-121-5, used by the v3.25.4 heal): `npm version <x.y.z> --no-git-tag-version`, then hand-add the CHANGELOG heading.

**Heading precedent** (`CHANGELOG.md:8-10`):
```
## [3.25.10] — 2026-12-10 — Phase 168: qualify-instrument review fixes (35 findings, two review waves, UAT 7/7)
```
Bump class per AGENTS.md: fix/patch → next patch (e.g. `3.25.11`); feature/update → next minor (e.g. `3.26.0`). Owner decides at ship time (RESEARCH A6).

---

## Shared Patterns

### Timing-safe token comparison
**Source:** `pass-token.mjs:19-35` (SHA-256 both sides → `crypto.timingSafeEqual` on fixed 32-byte digests → `equal && Boolean(envValue)` belt)
**Apply to:** the `server.js:9512` edit only. The helper is deliberately a separate module because `server.js` boots a real server on import; unit tests import `pass-token.mjs` directly. Do not add a second hand-rolled compare, do not add a length precheck.

### MJ-01 structural pin (env-existence precheck first)
**Source:** `test/pass-token.test.mjs:40-53`
**Apply to:** every `passTokenOk(` line in `server.js`. Regex `/!\s*process\.env\.[A-Z_]+\s*\|\|/` must match on the very line carrying `passTokenOk(`. Never write the helper name followed by `(` inside a `/* … */`-only line.

### Isolated-server test harness
**Source:** `test/helpers/server.mjs:48-59` (`startServer({ env })` merges `BASE_ENV` + per-test env into a spawned `server.js` with its own `DATA_DIR`/`DB_PATH`), plus `withDb(dbPath, fn)` for direct row reads.
**Apply to:** the new `test/webhook-routes.test.mjs` cases — reuse `before`'s already-running `server` and the `WEBHOOK_TEST_TOKEN: TOKEN` env it was started with; read side effects with `withDb`, never through an API route that could mask the assertion.

### Ledger write discipline (single source of truth)
**Source:** `broken-windows.cjs` — `renderTable` (`:568-597`, escapes `\` before `|`), `extractTableRegion` (`:634-676`), `renderLedger` (`:544-567`), drift guard (`:944-965`).
**Apply to:** any `WINDOWS.md` mutation. JSON entries are the source of truth; the table is always derived. Never hand-write cells, never delete the table region (extract returns `null` → same drift error), never drop the trailing prose.

### Release identity four-surface bump
**Source:** `test/release-identity.test.mjs:37-63` + `CHANGELOG.md:8`
**Apply to:** the ship step of this phase (AGENTS.md mandates one tag per pushed session). Also update the pinned literal inside the test.

---

## No Analog Found

| File | Role | Data Flow | Reason |
|---|---|---|---|
| `.planning/WINDOWS.md` (content regeneration) | planning artifact | transform | No planning-artifact writer exists in the repo; the only legal writer is the external GSD tool module. Use the verified recipe above, not a hand-rolled markdown builder. |
| one-off repair/regeneration script | utility | transform / file-I/O | No committed ledger-maintenance script exists (`grep -rln "WINDOWS.md\|renderTable" scripts/` → nothing). If the owner wants it permanent it belongs beside `scripts/i18n-scan.mjs`; otherwise keep it ephemeral under `/tmp/opencode/` so no product surface grows (D-05). |

---

## Verification Commands (per task / per wave)

```bash
# HARD-01 — the pin and the new discriminating case (fast loop)
node --test test/pass-token.test.mjs test/webhook-routes.test.mjs

# HARD-01 — the swap really is timing-safe and structurally compliant
grep -n "passTokenOk(" server.js            # expect 6 sites, each with "!process.env.X ||"

# WINDOWS-01 — the oracle (must end 0 open / 6 waived / 14 fixed / 20 total)
node ~/.config/opencode/gsd-core/bin/gsd-tools.cjs windows status

# WINDOWS-01 — the drift predicate must print true
node -e 'const fs=require("fs"),m=require(process.env.HOME+"/.config/opencode/gsd-core/bin/lib/broken-windows.cjs");const raw=fs.readFileSync(".planning/WINDOWS.md","utf8");const l=m.parseLedger(raw);console.log(m.extractTableRegion(raw,l.entries.length)===m.renderTable(l.entries))'

# Release surfaces (full gate moves by the new case count; Phase 170 re-freezes)
node --test test/release-identity.test.mjs
```

## Metadata

**Analog search scope:** repo root (`server.js`, `pass-token.mjs`, `webhook-ssrf.js`, `webhook-retry.js`, `test/helpers/server.mjs`, `test/webhook-routes.test.mjs`, `test/pass-token.test.mjs`, `test/release-identity.test.mjs`, `scripts/`), `.planning/WINDOWS.md`, plus the external tool module `~/.config/opencode/gsd-core/bin/lib/broken-windows.cjs` and the CLI shim `gsd-tools.cjs`.
**Files read:** 13 (10 repo-tracked, 2 external tool files, 1 planning artifact).
**Pattern extraction date:** 2026-12-10.
**Re-verify trigger:** if HEAD moves past `cf692d8b`, re-run the drift predicate and `windows status` before planning against these excerpts (ledger rows are code-state claims).