# Phase 194: Delivery & Tooling Integrity - Pattern Map

**Mapped:** 2026-12-18
**Files analyzed:** 4 core (2 modified, 2 new) + 3 optional/conditional (lease variant, CHANGELOG hygiene, docs)
**Analogs found:** 4 / 4 core (plus conditional analogs)

## File Classification

| New/Modified File | Role | Data Flow | Closest Analog | Match Quality |
|-------------------|------|-----------|----------------|---------------|
| `scripts/qualify/gate.mjs` (modify) | utility / CLI gate tool | batch (git identity checks + file digests + spawn gate children) | `scripts/qualify/seal-candidate.mjs` (`PINNED_INPUTS`, `pinFiles`, `git()`/`execFileSync`, `verifyDrift`), plus `gate.mjs`'s own refusal blocks | exact (role + data flow) |
| `server.js` (modify) | service (delivery engine + module-level queue + test fetch stub) | event-driven / batch drain | in-file email twin: `emailDeliveryChain` + `runEmailDeliveryPassNow` (`server.js:4475-4527`), `emailFailDelivery`/`deliverEmail` (`:4379-4457`) | exact (in-file twin) |
| `test/nv4-gate-tree-binding.test.mjs` (new) | test | file-I/O + structural source pin (temp git repo) | `test/qualify-tooling.test.mjs:13-30,188-201` (temp dirs, fabricated SHA, never real seal); `test/qualify-gate-tools.test.mjs:1222-1225,1523-1525` (source pins) | role-match (no existing test runs `git init` in a temp repo) |
| `test/nv7-webhook-overlap.test.mjs` (new) | test | integration / event-driven (real server + SQLite + injected route) | `test/webhook-delivery.test.mjs:1-85,194-207` (harness + concurrent cell); `test/email-outbox.test.mjs:21` (sleep helper) | exact (same harness, same route) |
| `db-adapter.mjs` (modify — **conditional: lease variant only**) | migration / schema adapter | batch / schema DDL | in-file `email_outbox` DDL + `claimed_until` (`:400-418`, `:609`, `:612-621`) | exact (in-file schema twin) |
| `CHANGELOG.md` (modify — **optional: Open Question 1**) | config / doc | n/a | `CHANGELOG.md:18,28,39` link target; pinned by `test/release-identity.test.mjs:77-93` | exact |
| `docs/DEPLOY.md` (modify — only if docs go stale) | config / doc | n/a | `docs/DEPLOY.md:2040-2066` (single-instance + webhook operational notes already accurate) | role-match |

**Existing files that must stay untouched / green (pins, not edit targets):** `scripts/qualify/seal-candidate.mjs`, `test/qualify-gate-tools.test.mjs`, `test/qualify-tooling.test.mjs`, `test/webhook-delivery.test.mjs`, `test/token-gate-pins.test.mjs`, `test/pass-token.test.mjs`, `test/push-email-hygiene.test.mjs`, `test/email-outbox.test.mjs`, `test/db-adapter.test.mjs`, `test/wiki-phase-gate.test.mjs`.

Tracked-source check: all analog paths above verified via `git ls-files -- <path>` (non-empty); no gitignored mirror paths.

## Pattern Assignments

### `scripts/qualify/gate.mjs` (utility / CLI gate tool, batch)

**Analog:** `scripts/qualify/seal-candidate.mjs` + in-file refusal blocks of `gate.mjs`

**Imports pattern** (`gate.mjs:71-79`):
```js
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import console from 'node:console';
import { fileURLToPath, pathToFileURL } from 'node:url';

import { parseTapSummary } from './lane-runner.mjs';
```
Additions for NV4: `execFileSync` from `'node:child_process'` (mirror `seal-candidate.mjs:38`) and `import { PINNED_INPUTS, pinFiles } from './seal-candidate.mjs';` (no import cycle — seal-candidate imports node built-ins only). Keep the header's zero-install contract (`gate.mjs:69`).

**Constants/defaults pattern** (`gate.mjs:81-95`):
```js
const MODULE_PATH = fileURLToPath(import.meta.url);
const REPO_ROOT = path.resolve(path.dirname(MODULE_PATH), '..', '..');
...
const READ_PHASE_DIR = resolvePhaseDir('167-integrated-qualification-ledger-closure');
const SEAL_PATH = path.join(READ_PHASE_DIR, 'evidence', '167-SEAL.json');
```
The new helper should default `root = REPO_ROOT`, `sealPath = SEAL_PATH`, `candidateSha` as injectable options (testability, RESEARCH Pattern 1).

**Git invocation pattern** (`seal-candidate.mjs:73-75`, `:196-211`):
```js
function git(args) {
  return execFileSync('git', args, { cwd: REPO_ROOT, encoding: 'utf8' }).trim();
}
```
and drift error handling:
```js
try {
  execFileSync('git', ['diff', '--exit-code', candidateSha, 'HEAD', '--', '.', ':!.planning'], {
    cwd: REPO_ROOT,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  console.log(`seal-candidate: no drift against ${candidateSha} (non-planning paths)`);
  return 0;
} catch (err) {
  console.error(`seal-candidate: DRIFT against ${candidateSha} (non-planning paths) — the sealed identity no longer matches HEAD`);
  if (err && err.stdout && err.stdout.trim()) console.error(err.stdout.trim());
  return 1;
}
```
Use argv arrays only, never shell strings (`gate.mjs:68`, `seal-candidate.mjs:73-75`, `:200`). For the new helper, pass `cwd: root` so tests can target a temp repo. Include `git rev-parse --verify <sha>^{commit}` (fabricated SHA → refuse; precedent `seal-candidate.mjs:174-176`, `test/qualify-tooling.test.mjs:188-194`), `git rev-parse <candidateSha>^{tree}`, `git diff --exit-code <candidateSha> -- . ':!.planning'`, and `git status --porcelain -- . ':!.planning'` (closes untracked-file gap — `git diff` alone returns 0 for untracked files, RESEARCH Pitfall 4).

**Seal digest map pattern** (`seal-candidate.mjs:56-65`, `:110-125`):
```js
export const PINNED_INPUTS = Object.freeze([
  'server.js',
  'db-adapter.mjs',
  'export/restore.js',
  'test/restore-overwrite.test.mjs',
  'test/upload.test.mjs',
  'test/wal-visibility-trace.test.mjs',
  '.planning/phases/164-flk-06-upload-completion-cleanup/diagnostics/upload-preload.mjs',
  'scripts/qualify/lane-runner.mjs',
]);

export function pinFiles(root = REPO_ROOT, inputs = PINNED_INPUTS) {
  const files = {};
  const missingInputs = [];
  for (const rel of inputs) {
    const abs = path.join(root, rel);
    if (fs.existsSync(abs) && fs.statSync(abs).isFile()) {
      files[rel] = sha256Hex(fs.readFileSync(abs));
    } else {
      files[rel] = { missing: true };
      missingInputs.push(rel);
    }
  }
  return { files, missingInputs };
}
```
Compare `seal.files` entries against `pinFiles(root, PINNED_INPUTS).files` structurally (values are either 64-hex strings or `{ missing: true }` objects — not string comparison). Reuse exports; don't re-implement sha256/path loops (`gate.mjs:233` already has `sha256Hex` for raw output digests).

**Refusal pattern + placement** (`gate.mjs:617-648`, `:660-661`):
```js
  const problems = preflightProblems();
  if (problems.length > 0) {
    console.error(`gate: PREFLIGHT REFUSED — ...`);
    return 1;
  }
  ...
  let candidateSha = values.candidate;
  if (candidateSha === undefined) candidateSha = candidateFromSeal();
  if (typeof candidateSha !== 'string' || !/^[0-9a-f]{40}$/.test(candidateSha)) {
    console.error(`gate: --candidate must be a 40-hex git SHA ...`);
    return 2;
  }
  /* CR-03: resolve every write target BEFORE anything runs... */
  const archiveTargets = [rawDir, manifestPath, gateMdPath].filter(insideArchive);
  if (archiveTargets.length > 0 && !flags['allow-archive-write']) {
    console.error(`gate: refusing to write into the archived milestone — ...`);
    return 2;
  }

  // ── INSERT identity precondition HERE (after archive guard, before
  //    allowance/skip-reference reads AND before runGateCommands) ──
  // if problems: console.error(`gate: IDENTITY REFUSED — ${...}`); return 1;

  console.log('gate: running the four FIXED commands (lint, format:check, build, test) — uninstrumented, separate child processes');
  const results = runGateCommands({ rawDir });
```
Placement is critical: after the CR-03 archive guard (`:643-648`) so `test/qualify-gate-tools.test.mjs:1697-1715` (fabricated 40-hex + archive manifest → exit 2) keeps exit 2. Failure is exit 1 with no child spawned and no row written (row append is at `:711-721`). Keep `buildGateRow` shape unchanged unless adding additive binding keys (A3; unit test constructs named fields at `test/qualify-gate-tools.test.mjs:1760-1775`).

**Existing source pins not to break** (`test/qualify-gate-tools.test.mjs:1222-1225`, `:1523-1525`):
```js
assert.ok(gateSrc.includes('export const GATE_CMD_TIMEOUT_MS = 900_000;'), ...);
assert.ok(gateSrc.includes('timeoutMs = GATE_CMD_TIMEOUT_MS'), ...);
assert.ok(gateSrc.includes('timeout: timeoutMs'), ...);
assert.match(gateSrc, /exitCode:\s*gateExitCode\(/, ...);
assert.match(gateSrc, /=\s*gateAllGreen\(results\)/, ...);
```

**Docs/header update:** gate.mjs header behavior list (`:2-69`) and `usageText()` (`:149-187`) should mention the identity precondition.

---

### `server.js` (service / delivery engine, event-driven + batch drain)

**Analog:** in-file email delivery twin (`server.js:4367-4527`)

**Current webhook pass to split** (`server.js:4319-4357`):
```js
/*
 * One delivery pass over webhook_deliveries. Injectable clock (`now`, an
 * epoch-ms number or Date), fetch and DNS lookup — the test harness drives
 * attempts without network or real timers. Starts with the D-07 retention
 * purge, then drains due rows. Fail-absent: resolves even when every
 * delivery throws. */
async function runWebhookDeliveryPass({ now: at, fetch: fetchFn, lookup } = {}) {
  const atMs = at instanceof Date ? at.getTime() : Number.isFinite(at) ? at : now();
  const tally = { purged: 0, due: 0, delivered: 0, failed: 0, dead: 0, skipped: 0 };
  try {
    const purge = await db.run('delete from webhook_deliveries where created_at < ?', [atMs - WEBHOOK_RETENTION_MS]);
    ...
  let due;
  try {
    due = await db.all(
      "select * from webhook_deliveries where status in ('pending', 'failed') and (next_attempt_at is null or next_attempt_at <= ?) order by created_at",
      [atMs],
    );
  } ...
  tally.due = due.length;
  for (const d of due) {
    try {
      const r = await deliverWebhook(d, atMs, fetchFn, lookup);
      for (const k of ['delivered', 'failed', 'dead', 'skipped']) tally[k] += r?.[k] || 0;
    } catch (err) {
      /* fail-absent: one bad delivery never kills the pass (house rule) */
      tally.failed += 1;
      logWarn(`webhook delivery ${d.id}: ${err.message}`);
    }
  }
  return tally;
}
```
Rename body to `runWebhookDeliveryPassNow`, add wrapper using the email chain verbatim (names swapped):

**Serialization pattern — copy from `server.js:4468-4483`**:
```js
/* Phase 91 (Rule-1 fix): passes are SERIALIZED on a module-level promise
 * chain. ... every caller still gets its own full drain. */
let emailDeliveryChain = Promise.resolve();
async function runEmailDeliveryPass({ now: at, send: sendFn } = {}) {
  const run = emailDeliveryChain.then(() => runEmailDeliveryPassNow({ now: at, send: sendFn }));
  emailDeliveryChain = run.then(
    () => {},
    () => {},
  );
  return run;
}
```
Target: same 9-line shape with `webhookDeliveryChain` / `runWebhookDeliveryPassNow(opts)`. Rejection-suppressing `.then(() => {}, () => {})` keeps a failed pass from poisoning later queued passes. Call sites stay unchanged:
- route (awaited): `server.js:8185` `const pass = await runWebhookDeliveryPass({ now: body?.now, fetch: fetchFn, lookup });`
- post-commit fire-and-forget: `server.js:14631` `if (webhookClaims) runWebhookDeliveryPass().catch(err => logWarn(...));`
- 30 s tick: `server.js:17593` `runWebhookDeliveryPass().catch(err => logWarn(...));`

**Test fetch stub to extend** (`server.js:4529-4553`):
```js
/* Test-only injectable fetch + DNS lookup for the internal route — the
   node:test harness pins claim/retry/SSRF/retention behavior with ZERO
   network and ZERO real timers. Body contract:
     fetch:   { statusCode, retryAfter, throw }  (a Response or a throw)
     lookup:  { hostname: [ip, ...] }            (fake dns.lookup(all)) */
function webhookTestFetch(spec = {}, calls = []) {
  return async (url, init) => {
    calls.push({
      host: (() => {
        try {
          return new URL(url).host;
        } catch {
          return '?';
        }
      })(),
      signature: init?.headers?.['x-projects-studio-signature'] || null,
      body: typeof init?.body === 'string' ? init.body : '',
    });
    if (spec.throw) throw new Error(String(spec.throw));
    return new Response(spec.body ?? '', {
      status: spec.statusCode ?? 200,
      headers: spec.retryAfter != null ? { 'retry-after': String(spec.retryAfter) } : {},
    });
  };
}
```
Add optional bounded `delayMs` (finite, non-negative, clamped to a few seconds) after the `calls.push` and before `spec.throw` / `Response`; update the comment's body contract. Do NOT touch the production `pinnedFetch` + `AbortSignal.timeout(10_000)` path (`:4289-4297`).

**Route contract to preserve** (`server.js:8162-8187`):
```js
  if (pathname === '/api/internal/webhook-pass' && method === 'POST') {
    if (!process.env.WEBHOOK_TEST_TOKEN || !passTokenOk(req.headers['x-webhook-token'], process.env.WEBHOOK_TEST_TOKEN)) {
      return fail(res, 404, 'notFound', 'Not found');
    }
    const body = await readJson(req).catch(() => ({}));
    const calls = [];
    const fetchFn = body?.fetch ? webhookTestFetch(body.fetch, calls) : undefined;
    const lookup = body?.lookup ? webhookTestLookup(body.lookup) : undefined;
    ...
    const pass = await runWebhookDeliveryPass({ now: body?.now, fetch: fetchFn, lookup });
    return json(res, 200, { ...pass, claimed, calls });
  }
```
Do not alter the token guards (pinned by `test/token-gate-pins.test.mjs`, `test/pass-token.test.mjs`); `delayMs` rides inside existing `body.fetch`. Per-request `calls` array gives exact attribution in tests.

**Guarded claim and outcome writes (storage invariant, keep intact)** (`server.js:4247-4257`, `:4302-4306`, `:4220-4235`, `:4244`):
```js
  const claimed = await db.run('update webhook_deliveries set attempt = attempt + 1 where id = ? and attempt = ? and status in (?, ?)', [
    d.id,
    d.attempt,
    'pending',
    'failed',
  ]);
  if (!claimed.changes) return { skipped: 1 };
  const newAttempt = d.attempt + 1;
```
```js
  if (res && res.ok) {
    await db.run(
      "update webhook_deliveries set status = 'delivered', delivered_at = ?, last_status_code = ?, last_error = '', payload_hash = ? where id = ? and attempt = ?",
      [atMs, res.status, payloadHash, d.id, newAttempt],
    );
```

**Lease variant reference (ONLY if planner chooses lease too):**
- Email D-10/D-12 comments + lease constant: `server.js:4371-4377` (`const EMAIL_CLAIM_LEASE_MS = 2 * 60 * 1000;`)
- Claim with lease: `server.js:4407-4410` (`claimed_until = ? ... and (claimed_until is null or claimed_until <= ?)`)
- Clear on outcome: `:4383-4394` (failed/dead), `:4426` (malformed dead), `:4448-4451` (delivered)
- WR-03 injected-clock nuance: `:4487-4495` (`const clock = at instanceof Date || Number.isFinite(at) ? () => atMs : now;`)
- Schema + migration: server SCHEMA `server.js:872-879` (`claimed_until integer`), boot `adapterEnsureColumn` `:1345`, `:1353` (`backendKind === 'pg' ? 'bigint' : 'integer'`)
- pg twin: `db-adapter.mjs:379-394` + `:609` (already in `PG_EPOCH_COLUMNS`) + `:612-621` (`pgSchemaVariant`)
- Test template: `test/push-email-hygiene.test.mjs:424-510`

---

### `test/nv4-gate-tree-binding.test.mjs` (test, temp git repo + structural source pin)

**Analogs:** `test/qualify-tooling.test.mjs` (temp-dir discipline + fabricated-SHA refusal) and `test/qualify-gate-tools.test.mjs` (source pins)

**Imports + temp-dir pattern** (`test/qualify-tooling.test.mjs:13-30`):
```js
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import test from 'node:test';
import { fileURLToPath, pathToFileURL } from 'node:url';
...
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function tmpDir() {
  return fs.mkdtempSync(path.join(os.tmpdir(), 'qualify-tooling-'));
}
```
New test: use `execFileSync` from `node:child_process` for git commands (argv arrays, as in `seal-candidate.mjs:73-75` and RESEARCH code example). Dynamic import (`await import('../scripts/qualify/gate.mjs')`) + `assert.equal(typeof mod.treeIdentityProblems, 'function', ...)` first so the pre-fix run fails the new test only (Pitfall 1). Never call `gateMain` with a valid-looking setup that could reach `runGateCommands` (the ~9-min gate). Always clean temp dirs in `finally` (also mirror `test/qualify-gate-tools.test.mjs:947`, `:1713`).

**Structural source pin pattern** (`test/qualify-gate-tools.test.mjs:1222-1225`, `:1523-1525`):
```js
const gateSrc = fs.readFileSync(path.join(ROOT, 'scripts', 'qualify', 'gate.mjs'), 'utf8');
assert.ok(gateSrc.includes('export const GATE_CMD_TIMEOUT_MS = 900_000;'), 'the bound is fixed in code as a literal');
...
assert.match(gateSrc, /exitCode:\s*gateExitCode\(/, ...);
assert.match(gateSrc, /=\s*gateAllGreen\(results\)/, ...);
```
New pin: index of `treeIdentityProblems(` inside `main` body must be > `export async function main(` and < `runGateCommands(`.

**Honest temp-write discipline** (`test/qualify-tooling.test.mjs:9-10`, `:196-201`): never touch the real `167-SEAL.json`; write the test seal under the temp repo dir.

Test cells required (RESEARCH Phase Requirements → Test Map): clean sealed tree binds (`ok: true`); working-tree drift, staged drift, committed drift, untracked file, fabricated SHA, mismatched `treeSha`, mismatched `files` digest → `ok: false`; planning-only edit stays `ok: true`.

---

### `test/nv7-webhook-overlap.test.mjs` (test, integration / event-driven)

**Analog:** `test/webhook-delivery.test.mjs` (copy harness shape)

**Suite header + imports** (`test/webhook-delivery.test.mjs:1-10`):
```js
import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { after, before, test } from 'node:test';
import { startServer, withDb, signup, client } from './helpers/server.mjs';

const TOKEN = 'webhook-test-token';
const SECRET = 'whsec-tracer-secret';
const NOW = Date.parse('2026-11-15T12:00:00Z');
const LOOKUP = { 'hook.test': ['93.184.216.34'] };
```

**Server setup** (`test/webhook-delivery.test.mjs:21-41`):
```js
before(async () => {
  server = await startServer({ env: { WEBHOOK_TEST_TOKEN: TOKEN } });
  const email = 'wh-owner@test.local';
  const password = 'correct-horse-9';
  await signup(server.base, { name: 'WH Owner', email, password });
  owner = client(server.base, email);
  const login = await owner.post('/api/auth/login', { email, password });
  assert.equal(login.status, 200, 'owner login');
  const created = await owner.post('/api/workspaces', { name: 'WH Ws', slug: 'wh-ws' });
  assert.equal(created.status, 201, 'workspace create');
  ws = withDb(server.dbPath, db => db.prepare('select * from workspaces where slug = ?').get('wh-ws'));
  ...
});
after(async () => {
  await server?.stop();
});
```
(For an overlap-only suite, a baseline doc may not be needed since seed rows via `insertDelivery` directly; keep setup minimal and mirror above only if reusing the envelope rebuild path.)

**Trigger + seed helpers** (`test/webhook-delivery.test.mjs:49-85`):
```js
const trigger = (payload = {}) =>
  fetch(`${server.base}/api/internal/webhook-pass`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-webhook-token': TOKEN },
    body: JSON.stringify(payload),
  }).then(async r => ({ status: r.status, data: await r.json().catch(() => null) }));

function insertHook(h = {}) {
  const hook = { id: 'wh1', url: 'https://hook.test/flows/abc', events: '["task.created"]', status: 'active', format: 'teams-adaptive', ...h };
  withDb(server.dbPath, db =>
    db
      .prepare(
        'insert into webhook_hooks (id, workspace_id, project_id, url, secret, format, events, status, created_by, created_at) values (?,?,?,?,?,?,?,?,?,?)',
      )
      .run(hook.id, ws.id, 'p1', hook.url, SECRET, hook.format, hook.events, hook.status, 'u-wh', NOW),
  );
  return hook;
}

function insertDelivery(d = {}) {
  const hook = d.hook || 'wh1';
  const event = d.event || 'task.created';
  const row = { id: 'd1', hook, event, dedup: `${hook}:${event}:${d.subject || 't1'}`, status: 'pending', attempt: 0, nextAt: null, createdAt: NOW, ...d };
  withDb(server.dbPath, db =>
    db
      .prepare(
        'insert into webhook_deliveries (id, workspace_id, hook_id, event, dedup_key, attempt, status, next_attempt_at, created_at) values (?,?,?,?,?,?,?,?,?)',
      )
      .run(row.id, ws.id, row.hook, row.event, row.dedup, row.attempt, row.status, row.nextAt, row.createdAt),
  );
  return row;
}

const deliveryRow = id => withDb(server.dbPath, db => db.prepare('select * from webhook_deliveries where id = ?').get(id));
const callsOf = r => (Array.isArray(r.data?.calls) ? r.data.calls : []);
```

**Sleep helper (test-only real timer)** (`test/email-outbox.test.mjs:21`):
```js
const sleep = ms => new Promise(r => setTimeout(r, ms));
```
Use generous margins (hold ≈ 1000 ms, fire B at ≈ 150-200 ms); assert per-pass `callsOf(a)` / `callsOf(b)` and full row state (Pitfall 7-8). Include elapsed-hold check or stage knob-before-serializer so the red run demonstrates the bug (Pitfall 6).

**Existing concurrent-cell precedent** (`test/webhook-delivery.test.mjs:194-207`):
```js
test('two concurrent passes cannot both send the same delivery (guarded attempt claim)', async () => {
  insertHook({ id: 'wh-race' });
  insertDelivery({ id: 'd-race', hook: 'wh-race' });
  const [a, b] = await Promise.all([
    trigger({ now: NOW, fetch: { statusCode: 200 }, lookup: LOOKUP }),
    trigger({ now: NOW, fetch: { statusCode: 200 }, lookup: LOOKUP }),
  ]);
  assert.equal(a.status, 200);
  assert.equal(b.status, 200);
  const totalCalls = callsOf(a).length + callsOf(b).length;
  assert.equal(totalCalls, 1, 'only one pass won the attempt claim');
  const row = deliveryRow('d-race');
  assert.equal(row.status, 'delivered');
});
```
This cell must stay green under serialization.

**Lease-cell template (only if lease variant):** `test/push-email-hygiene.test.mjs:468-510` (held lease blocks claim; failed attempt clears lease; dead outcome clears lease).

---

### `db-adapter.mjs` (migration / schema adapter, batch — conditional: lease variant only)

**Analog:** in-file `email_outbox` DDL + `claimed_until` (`db-adapter.mjs:400-418`, `:609`, `:612-621`)

**DDL mirror pattern** (`db-adapter.mjs:379-394`, `:414-416`):
```js
  create table if not exists webhook_deliveries (
    id               text primary key,
    workspace_id     text not null,
    hook_id          text not null,
    event            text not null,
    dedup_key        text not null unique,
    ctx              text not null default '',
    payload_hash     text not null default '',
    attempt          integer not null default 0,
    status           text not null default 'pending',
    next_attempt_at  integer,
    last_status_code integer,
    last_error       text not null default '',
    created_at       integer not null,
    delivered_at     integer
  );
```
Mirror server.js SCHEMA byte-identically (Pitfall P-B, `server.js:855-857`). `PG_EPOCH_COLUMNS` already contains `'claimed_until'` (`:609`); `pgSchemaVariant` widens the column automatically (`:612-621`). If chosen, also add `adapterEnsureColumn('webhook_deliveries', 'claimed_until', backendKind === 'pg' ? 'bigint' : 'integer')` beside `server.js:1353`.

---

### `CHANGELOG.md` (config / doc — optional: Open Question 1)

**Analog / pinned invariant:** `test/release-identity.test.mjs:77-93` sweeps every relative link from repo root and fails on missing targets. Current broken links at `CHANGELOG.md:18,28,39` point to `.planning/v3.30-MILESTONE-AUDIT.md`; actual file is `.planning/milestones/v3.30-MILESTONE-AUDIT.md` (exists on disk). Fix is a 3-line path update; docs `.prettierignore`d. If deferred, record the documented carve-out (phases 191–193 precedent).

### `docs/DEPLOY.md` (config / doc)

**Analog:** `docs/DEPLOY.md:2040-2045` (single-instance deployment guarantee) and `:2062-2065` ("Delivery is exactly-once via a claim table…"). Both remain accurate under serialization; only edit if wording goes stale (docs are `.prettierignore`d; wiki twins are bilingual EN+FR if wiki touched).

## Shared Patterns

### Zero new dependencies
**Source:** `scripts/qualify/gate.mjs:66-69` (`Zero installs: node: built-ins only`), `test/wiki-phase-gate.test.mjs:622-626` (`runtime dependencies byte-equal to HEAD`).
**Apply to:** All files. Node built-ins (`node:child_process`, `node:crypto`, `node:fs`, `node:os`, `node:path`, `node:test`, `node:assert/strict`) + existing repo modules only.

### Argv-array process spawning (never shell strings)
**Source:** `scripts/qualify/seal-candidate.mjs:73-75`, `:200`; `scripts/qualify/gate.mjs:68`.
**Apply to:** All git invocations in `gate.mjs` helper and git setup in `test/nv4-gate-tree-binding.test.mjs`.
```js
execFileSync('git', ['diff', '--exit-code', candidateSha, '--', '.', ':!.planning'], {
  cwd: ...,
  encoding: 'utf8',
  stdio: ['ignore', 'pipe', 'pipe'],
});
```

### Fail-closed refusal before side effects
**Source:** `scripts/qualify/gate.mjs:617-623`, `:635-648`, `:672-679`; contract `gate.mjs:48-49` (`Exit codes: 0 verdict recorded and green; 1 honest refusal or red; 2 usage`).
**Apply to:** NV4 helper invocation in `main()` — return 1 with concrete problem list on stderr, before `runGateCommands` and before manifest/receipt writes.

### Module-level promise-chain serialization
**Source:** `server.js:4475-4483`.
**Apply to:** `runWebhookDeliveryPass` wrapper; every caller still gets its own full drain; rejection-suppressing tail.
```js
let chain = Promise.resolve();
async function wrapped(opts = {}) {
  const run = chain.then(() => inner(opts));
  chain = run.then(() => {}, () => {});
  return run;
}
```

### Fail-absent delivery pass + guarded attempt writes
**Source:** `server.js:4220-4317`, `:4325-4357`.
**Apply to:** Keep `runWebhookDeliveryPassNow` body/behavior unchanged (per-delivery try/catch, pass never rejects, guarded `where id = ? and attempt = ?` outcome writes).

### Test-only injection seam with token guard untouched
**Source:** `server.js:4529-4553`, `:8162-8187`; pins `test/token-gate-pins.test.mjs`, `test/pass-token.test.mjs`.
**Apply to:** `delayMs` lives only on `webhookTestFetch` (bounded); route guard and response shape unchanged.

### Real-server integration harness
**Source:** `test/helpers/server.mjs` (`startServer`, `withDb`, `signup`, `client`), used by `test/webhook-delivery.test.mjs:10,21-45`; temp-dir discipline `test/qualify-tooling.test.mjs:28-30,128-132`.
**Apply to:** Both new test files (NV4 uses temp git repos, never real `167-SEAL.json`; NV7 uses isolated server + SQLite).

### Formatting convention
**Source:** `.prettierrc.json` (`printWidth: 160`, `singleQuote: true`, `trailingComma: "all"`, `arrowParens: "avoid"`).
**Apply to:** All new/edited `.mjs`/`.js` files (`scripts/qualify/*.mjs` and `test/*.test.mjs` are ESLint-linted).

## No Analog Found

| File | Role | Data Flow | Reason |
|------|------|-----------|--------|
| `test/nv4-gate-tree-binding.test.mjs` (temp git repo setup) | test | file-I/O | No existing test initializes a git repo in a temp dir (`tmpDir`/`mkdtempSync` exists, but git fixtures do not). Use RESEARCH.md Code Examples (`NV4 — red-first regression skeleton`) for `git init`/`commit`/`rev-parse` fixture setup; mirror `test/qualify-tooling.test.mjs` for temp-dir + dynamic-import conventions. |

## Metadata

**Analog search scope:** `scripts/qualify/`, `test/`, repo root (`server.js`, `db-adapter.mjs`, `CHANGELOG.md`), `docs/`
**Files scanned:** `scripts/qualify/gate.mjs`, `scripts/qualify/seal-candidate.mjs`, `server.js` (targeted ranges), `db-adapter.mjs` (targeted), `docs/DEPLOY.md` (targeted), `CHANGELOG.md` (grep), `test/webhook-delivery.test.mjs`, `test/email-outbox.test.mjs` (head), `test/push-email-hygiene.test.mjs` (lease section), `test/qualify-tooling.test.mjs`, `test/qualify-gate-tools.test.mjs` (targeted), `test/release-identity.test.mjs` (targeted)
**Pattern extraction date:** 2026-12-18
