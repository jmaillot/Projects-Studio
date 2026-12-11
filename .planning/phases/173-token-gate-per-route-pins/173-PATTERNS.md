# Phase 173: Token-Gate Per-Route Pins - Pattern Map

**Mapped:** 2026-12-11
**Files analyzed:** 5 (2 new test/fixture files, 1 extended test file, 2 new fixtures) + 1 read-only asserted (server.js)
**Analogs found:** 5 / 5 (every new file has a same-repo analog — this phase is composition, not invention)

## File Classification

| New/Modified File | Role | Data Flow | Closest Analog | Match Quality |
|---|---|---|---|---|
| `test/pass-token.test.mjs` (EXTEND) | test (source-text unit) | transform (read file → slice window → regex assert) | itself (existing MJ-01/HARD-01/MN-02 cases) + `test/backup-history-client.test.mjs` (byte-offset window, the anti-pattern replaced) | exact |
| `test/token-gate-pins.test.mjs` (NEW) | test (live HTTP integration) | request-response (spawn server → fetch → assert status/body) | `test/backup-scheduler.test.mjs` (`startServer` + bare-`fetch` internal route, incl. its `404 without token` case) + `test/due-reminders.test.mjs` (`x-…-token` header `fetch` helper) | exact |
| `test/fixtures/pass-token-gate-weakened.mjs` (NEW) | fixture (bad source, never imported) | transform (preserved bad input for falsification predicate) | `test/fixtures/pass-token-old-compare.mjs` | exact |
| `test/fixtures/pass-token-gate-wrapped.mjs` (NEW) | fixture (bad source, never imported) | transform (preserved reflowed input for honest-negative witness) | `test/fixtures/pass-token-old-compare.mjs` | role-match |
| `server.js` (READ / ASSERTED — **NOT modified**) | source-under-test | request-response (route handlers) | — | n/a (never edited this phase) |

> `.planning/` docs (SUMMARY with the per-file case-delta table) are written by the executor via GSD conventions — no code analog needed; the gate-row format is specified in RESEARCH §Gate-Row Accounting.

## Pattern Assignments

### `test/pass-token.test.mjs` (test, source-text unit) — EXTEND

**Analog:** `test/pass-token.test.mjs` itself (the existing cases to model) + `test/backup-history-client.test.mjs` (the byte-offset window to **replace**, not copy).

**Imports pattern** (existing, lines 7-10 — keep verbatim, add nothing):
```js
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { test } from 'node:test';
import { passTokenOk } from '../pass-token.mjs';
```

**Whole-file read pattern** (existing, line 41 / 56 / 115 — the source-text convention for this file):
```js
const src = fs.readFileSync(new URL('../server.js', import.meta.url), 'utf8');
```
Set it once at module top as `const SERVER = fs.readFileSync(new URL('../server.js', import.meta.url), 'utf8');` (new code shape in RESEARCH Pattern 1) — the existing cases each re-read; the new `routeWindow` helper takes `SERVER` as an argument so a single read serves all new cases.

**Existing generic shape pin — KEEP, do not delete** (lines 39-53, the route-agnostic fallback for any future third call site):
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
The phase **supersedes** its coverage with route-named cases but **keeps** it (RESEARCH §Call-Site Census, "Why the count must be stated as 4 + 1").

**Existing webhook-pair pin — REFERENCE, do not duplicate** (lines 55-87, `HARD-01: both WEBHOOK_TEST_TOKEN token gates compare through passTokenOk`). The fifth (restore-probe) case cites this in its 4+1 comment; it must NOT re-assert the webhook sites.

**Existing fixture-falsification pattern — COPY THE SHAPE** (lines 123-129, the `doesNotMatch`-on-bad-fixture case that proves discrimination):
```js
test('the MN-02 predicate rejects the pre-166 === compare fixture — the regression discriminates (old-compare)', () => {
  const fixture = fs.readFileSync(new URL('./fixtures/pass-token-old-compare.mjs', import.meta.url), 'utf8');
  assert.equal(
    isTimingSafeCompareSource(fixture),
    false,
    'a plain === string compare must fail the structural predicate — with the old implementation in place this suite is red',
  );
});
```
The new SC-5 falsification cases use this identical `readFileSync(fixtures/…) + assert.doesNotMatch/assert.match` shape (RESEARCH Pattern 4).

**NEW: `routeWindow` helper** — implement per RESEARCH Pattern 1 (brace-depth walk from the route opener, NOT a byte offset). Anti-pattern to avoid: `test/backup-history-client.test.mjs:52` uses a fixed `+9400` slice; SC-4 forbids that.

**NEW: 4 named route cases** — drive from the `PASS_ROUTES` array (RESEARCH §Code Examples):
```js
const PASS_ROUTES = [
  { label: 'reminder-pass', path: '/api/internal/reminder-pass', env: 'REMINDER_TEST_TOKEN', header: 'x-reminder-token' },
  { label: 'email-pass', path: '/api/internal/email-pass', env: 'EMAIL_TEST_TOKEN', header: 'x-email-token' },
  { label: 'backup-scheduler-pass', path: '/api/internal/backup-scheduler-pass', env: 'BACKUP_TEST_TOKEN', header: 'x-backup-token' },
  { label: 'backup-rotation-pass', path: '/api/internal/backup-rotation-pass', env: 'BACKUP_TEST_TOKEN', header: 'x-backup-token' },
];
```
Per route: two `assert.match` on the window, with the DISTINCT messages SC-4 requires (`PRECHECK MISSING` vs `CALL WRAPPED OR REWRITTEN`). Target regex verified verbatim against `server.js:7550,7595,7616,7628` this session.

**NEW: 5th case (restore-probe stays plain, SC-2)** — `assert.match` the plain `!==` window AND `assert.doesNotMatch(win, /passTokenOk\(/)`, plus the 4+1 coverage comment. Verified target `server.js:7646`.

**Error/edge handling:** the `routeWindow` helper must `assert.ok(opener !== -1, …)` (path renamed → loud red) and `throw` on unbalanced braces — mirrors the file's existing fail-loud assertion style (e.g. the `sites.length >= 5` message).

---

### `test/token-gate-pins.test.mjs` (test, live HTTP) — NEW

**Analog:** `test/backup-scheduler.test.mjs` (the `startServer` + bare-`fetch` internal-route pattern and its `404 without token` case at lines 156-168) + `test/due-reminders.test.mjs` (the `x-reminder-token` `fetch` helper at lines 29-37).

**Imports pattern** (from `backup-scheduler.test.mjs:26-32` — only what's needed; no `fs`/`http`/`path`/`withDb` here):
```js
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { startServer } from './helpers/server.mjs';
```

**Bare-`fetch` internal-route helper** (modeled on `due-reminders.test.mjs:29-37` and `backup-scheduler.test.mjs:53-61` — but returns `{status, text}` not `.json()` because the SC-3 pin needs BYTE-identity):
```js
const UNKNOWN = '/api/internal/definitely-not-a-route';
async function call(base, path, { headers = {}, body = '{}' } = {}) {
  const res = await fetch(`${base}${path}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', ...headers },
    body,
  });
  return { status: res.status, text: await res.text() };
}
```

**Spawn + finally-stop pattern** (from `backup-scheduler.test.mjs:80-123`, `157-167` — the universal harness discipline; `startServer` owns port/DATA_DIR/teardown):
```js
const srv = await startServer({ env: { REMINDER_TEST_TOKEN: TOKEN } });
try {
  /* … assert … */
} finally {
  await srv.stop();
}
```

**404-without-token pattern** (copy from `backup-scheduler.test.mjs:156-168` — the closest exact analog for an internal route refusing when its env is unset):
```js
test('the scheduler-pass route 404s without the test token (fail-closed like the reminder-pass pattern)', async () => {
  const server = await startServer({});
  try {
    const res = await fetch(`${server.base}/api/internal/backup-scheduler-pass`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: '{}',
    });
    assert.equal(res.status, 404, 'unset BACKUP_TEST_TOKEN → 404 like any unknown route');
  } finally {
    await server.stop();
  }
});
```
Phase 173 strengthens this to **byte-identity** vs `UNKNOWN` (RESEARCH Pattern 3) — the new assertion compares `gated.text === unknown.text`.

**Multi-env single-server precedent** (the isolation-matrix + "one server per env-shape group" analog — RESEARCH Pattern 5 / Pitfall 4). Existing precedent that ALREADY sets multiple tokens in one spawn:
- `test/webhook-events.test.mjs:220` → `startServer({ env: { WEBHOOK_TEST_TOKEN: TOKEN, REMINDER_TEST_TOKEN: TOKEN } })`
- `test/email-outbox.test.mjs:33-35` → sets `EMAIL_TEST_TOKEN`, `REMINDER_TEST_TOKEN`, `RESTORE_TEST_TOKEN` together

The isolation matrix spawns ONE server with **all five** tokens set (`REMINDER_/EMAIL_/BACKUP_/WEBHOOK_/RESTORE_TEST_TOKEN`) so the only 404 cause is a wrong header — follow the `webhook-events.test.mjs:219-234` `before()`/`after()` shape for a shared server across the matrix cases:
```js
before(async () => { server = await startServer({ env: { /* all five tokens */ } }); });
after(async () => { await server?.stop(); });
```

**restore-probe post-gate trap (Pitfall 1):** the "correct token → pass runs" case for restore-probe must send `{ action: 'lockRow' }` (→ 200 `{ lock: … }`, `server.js:7668`) — NOT a bare `{}`, which returns the DIFFERENT `'Unknown probe action'` 404 at `server.js:7674`. Model the probe call on `restore-routes.test.mjs:167-172`:
```js
const probe = (srv, body) =>
  fetch(`${srv.base}/api/internal/restore-probe`, {
    method: 'POST',
    headers: { 'x-restore-token': RESTORE_TOKEN, 'content-type': 'application/json' },
    body: JSON.stringify(body),
  }).then(async r => ({ status: r.status, data: await r.json().catch(() => null) }));
```

**webhook `/test` second layer (Pitfall 3):** do NOT add a live 404 assertion for this gate — it degrades to real transport instead of 404 (`server.js:9825-9829`). It is already structurally pinned by `HARD-01` in `pass-token.test.mjs:55-87`; reference, do not duplicate.

---

### `test/fixtures/pass-token-gate-weakened.mjs` (fixture, bad source) — NEW

**Analog:** `test/fixtures/pass-token-old-compare.mjs` (the preserved-bad-input fixture convention).

**Fixture discipline pattern** (copy the docblock convention verbatim — `pass-token-old-compare.mjs:1-8`):
```js
/* FIXTURE ONLY — never imported by product code, never imported by any test
   that asserts behaviour. This is the pre-166 passTokenOk shape, kept verbatim
   so test/pass-token.test.mjs can prove its MN-02 regression is
   discriminating: the structural predicate must REJECT this source …
   Do not "fix" it to use hashing — it is the bug, preserved. */
```

**Content:** a server-shaped reminder-pass window **with the `!process.env.REMINDER_TEST_TOKEN ||` precheck DROPPED** (keeps only the `passTokenOk(...)` call). Purpose: the "PRECHECK MISSING" predicate must go red on it (`assert.doesNotMatch`) — RESEARCH Pattern 4 / §Recommended Project Structure. Use the exact env/header pair (`REMINDER_TEST_TOKEN`, `x-reminder-token`) so the same predicate exercised against real `server.js` (green) discriminates the fixture (red).

---

### `test/fixtures/pass-token-gate-wrapped.mjs` (fixture, bad source) — NEW

**Analog:** `test/fixtures/pass-token-old-compare.mjs` (same preserved-bad-input convention; role-match because the "badness" here is a reflow, not a weakened compare).

**Content:** the SAME reminder-pass window but with the `if (!process.env.REMINDER_TEST_TOKEN || !passTokenOk(...))` **reflowed across multiple lines** (including a wrapped call). Purpose: prove the window technique (brace-bounded + `\s*`-tolerant regex), not a single-line regex, is what discriminates — a line regex would false-negative on it while the window regex still matches. The falsification case asserts `assert.match(wrapped, /passTokenOk\(/)` (still calls the helper) while the strict single-line regex would fail — RESEARCH Pattern 4, second assertion.

---

## Shared Patterns

### Isolated live-server harness
**Source:** `test/helpers/server.mjs` (`startServer` `:48-138`; `freePort` owns port, `mkdtemp` owns DATA_DIR, owned-readiness gate, SIGTERM→SIGKILL `stop()`).
**Apply to:** every case in `test/token-gate-pins.test.mjs`.
**Rule:** NEVER hand-roll `child_process.spawn` (re-introduces the T-147-01 foreign-responder race the helper fixed) — RESEARCH §Don't Hand-Roll. Pass `env: { X_TEST_TOKEN: undefined }` to spawn with a token ABSENT (the helper strips `undefined` keys, `server.mjs:64-67`).

### Env-existence precheck (`!process.env.X ||`)
**Source:** `server.js:7550` (canonical: `if (!process.env.REMINDER_TEST_TOKEN || !passTokenOk(req.headers['x-reminder-token'], process.env.REMINDER_TEST_TOKEN))`).
**Apply to:** the 4 source-pin windows + both falsification fixtures.
**Assertion (whitespace-tolerant, prettier-proof):** `/!\s*process\.env\.<ENV>\s*\|\|/` for PRECHECK; `/!passTokenOk\(\s*req\.headers\['<header>'\]\s*,\s*process\.env\.<ENV>\s*\)/` for the CALL — two separate `assert.match` with distinct messages (SC-4).

### Fail-closed 404 (no oracle)
**Source:** `server.js:7551` → `return fail(res, 404, 'notFound', 'Not found');`; serialises via `json()` (`server.js:7077-7083`) to a deterministic, key-ordered `{"error":"Not found","code":"notFound"}`.
**Apply to:** all live "unset env → 404" and "wrong header → 404" cases.
**Assertion:** byte-compare `gated.text === unknown.text` against an UNKNOWN path (never `code`-only matching — RESEARCH §Don't Hand-Roll).

### Preserved-bad-fixture falsification
**Source:** `test/pass-token.test.mjs:123-129` (MN-02 rejects `pass-token-old-compare.mjs`).
**Apply to:** the two new fixtures — each new predicate is proven discriminating by going red on its fixture.
**Rule:** fixtures carry a "FIXTURE ONLY … do not fix it" docblock (verbatim convention from `pass-token-old-compare.mjs:1-8`).

## No Analog Found

None. Every file in this phase is a composition of an existing in-repo pattern (spawn helper, fixture convention, source-text read, `x-…-token` fetch helper). No RESEARCH-pattern-only files.

## Metadata

**Analog search scope:** `test/` (236 `*.test.mjs` suites), `test/fixtures/`, `test/helpers/server.mjs`, `server.js` route windows.
**Files scanned:** `test/pass-token.test.mjs` (full), `test/helpers/server.mjs` (full), `test/fixtures/pass-token-old-compare.mjs` (full), `test/backup-scheduler.test.mjs` (`:1-180`), `test/due-reminders.test.mjs` (`:1-80`), `test/restore-routes.test.mjs` (`:160-209`), `test/webhook-events.test.mjs` (`:210-279`), `server.js` (`:7540-7684`), plus a repo-wide grep for the five `*_TEST_TOKEN` env vars across `test/`.
**Tracked-source gate:** all named analogs verified git-tracked via `git ls-files` (none are gitignored mirrors).
**Pattern extraction date:** 2026-12-11
