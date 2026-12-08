# Phase 164: FLK-06 Upload Completion & Cleanup - Pattern Map

**Mapped:** 2026-12-08
**Files analyzed:** 7 authored (1 modified product, 1 modified test, 3 new diagnostics, 2 new phase docs) + 2 runtime-generated evidence ledgers
**Analogs found:** 7 / 7 (all files have a tracked, same-role/same-flow analog)

> Every analog path below was verified git-tracked (`git ls-files --error-unmatch`) this session. No mirror/install paths are referenced.

## File Classification

| New/Modified File | Role | Data Flow | Closest Analog | Match Quality |
|---|---|---|---|---|
| `server.js` → `uploadBinary` (`:14888-14918`) | service (raw-body seam) | streaming + file-I/O, event-driven termination | itself + `readJson` (`:7183-7211`) + `drainBody` (`:11977-11982`) | exact (self) / role-match (siblings) |
| `test/upload.test.mjs` (new cells) | test (integration) | request-response + file-I/O assertions | `test/upload.test.mjs:36-62` + `test/backup-routes.test.mjs:610-677` + `test/workspace-logo.test.mjs:27-33` | exact |
| `.planning/phases/164-…/diagnostics/upload-preload.mjs` | diagnostics preload (observer) | event-driven tap (fs + stream patch) | `163-…/diagnostics/reader-preload.mjs` | role-match (patches `DatabaseSync`, same tap discipline) |
| `.planning/phases/164-…/diagnostics/capture-upload.mjs` | diagnostics adapter (join/classify) | transform / join | `163-…/diagnostics/capture-lock.mjs` | exact |
| `.planning/phases/164-…/diagnostics/driver.mjs` | diagnostics driver (CLI + slot ledger) | batch / orchestrated slots | `163-…/diagnostics/driver.mjs` | exact |
| `.planning/phases/164-…/164-DIAGNOSIS.md` | documentation (sealed gate note) | n/a | `163-…/163-DIAGNOSIS.md` | exact |
| `.planning/phases/164-…/164-PROOF.md` | documentation (sealed proof record) | n/a | `163-…/163-PROOF.md` | exact |
| `.planning/phases/164-…/evidence/{capture-attempts,proof-attempts,164-EVIDENCE-MANIFEST}.jsonl` *(runtime output, not authored)* | evidence ledger | append-only JSONL | `163-…/evidence/*.jsonl` (same writer shape) | exact |

---

## Pattern Assignments

### 1. `server.js` — `uploadBinary` internals (service, streaming + file-I/O)

**Analog:** `server.js:14888-14918` (the function itself — modify in place, do **not** restructure callers)

**Current body — the exact bytes the diff must transform** (lines 14884-14918):

```javascript
/* Raw-body upload: stream the request body straight to disk (never buffered),
   size-capped mid-stream. On overflow we keep draining the socket (WR-05) so
   the client actually receives the 413, then destroy the write stream and
   unlink the partial file. */
function uploadBinary(req, dest, cap = MAX_UPLOAD) {
  return new Promise((resolve, reject) => {
    const out = fs.createWriteStream(dest);
    /* A write in flight when we destroy the stream surfaces as an 'error' on
       the WriteStream after the fs callback fires — swallow it, the httpError
       rejection is the real outcome. */
    out.on('error', () => {});
    let size = 0;
    let overflow = null;
    req.on('data', chunk => {
      if (overflow) return; // keep draining
      size += chunk.length;
      if (size > cap) {
        overflow = httpError(413, 'Upload too large', 'uploadTooLarge');
        out.destroy();
        fs.unlink(dest, () => {});
        return;
      }
      out.write(chunk);
    });
    req.on('end', () => {
      if (overflow) return reject(overflow);
      out.end(() => resolve(size));
    });
    req.on('error', err => {
      out.destroy();
      fs.unlink(dest, () => {});
      reject(err);
    });
  });
}
```

**Invariants that must survive verbatim** (each is load-bearing; see Shared Patterns):
- the keyed error construction `httpError(413, 'Upload too large', 'uploadTooLarge')` — same 3 args, no new code;
- the drain `if (overflow) return;` on `'data'` (WR-05 — the 413 must reach the client);
- the swallow `out.on('error', () => {})` with its comment (the httpError is the real outcome);
- success resolution `out.end(() => resolve(size))` with the exact byte count (the logo caller reads the file immediately after the await);
- `size > cap` (exactly-at-cap still succeeds — §Pitfall 3 of research / Open Question 3).

**Corrected shape (Discretion area D-02 — candidate is empirically verified, research §Code Examples 2):**

```javascript
const closed = new Promise(res => out.once('close', res));
let done = false;
const funnel = err => {                      // exactly once, ordered (D-01/D-02)
  if (done) return;
  done = true;
  out.destroy();
  closed
    .then(() => new Promise(res => fs.unlink(dest, e => {
      if (e && e.code !== 'ENOENT') logWarn(`upload cleanup failed (${e.code}): ${path.basename(dest)}`);
      res();
    })))
    .then(() => reject(err));                // the 413 is observable ONLY now
};
req.on('end', () => { if (overflow) return funnel(overflow); /* success path unchanged */ });
req.on('error', err => funnel(err));
req.on('close', () => { if (!req.readableEnded) funnel(httpError(499, 'Upload aborted')); });
```

**`req 'close'` guard analog — copy the shape verbatim** from `drainBody` (`server.js:11977-11982`), which already encodes the `readableEnded` gate:

```javascript
const drainBody = () =>
  new Promise(resolve => {
    if (req.readableEnded) return resolve();
    req.on('close', resolve);
    req.resume();
  });
```

An unguarded `'close'` handler funnels every *successful* upload into the abort path (research §Pitfall 4) — the `!req.readableEnded` check is mandatory, and the `done` latch prevents `'error'`-then-`'close'` double-settle.

**Sibling cap+drain pattern (do not modify — reference for shape parity)** — `readJson` (`server.js:7183-7211`):

```javascript
req.on('data', chunk => {
  /* WR-05: on overflow, keep draining the request instead of destroying the
     socket — the response is only written once the body is fully consumed,
     so the client actually receives the 413 with its code. */
  if (overflow) return;
  size += chunk.length;
  if (size > MAX_BODY) { overflow = httpError(413, 'Request body too large', 'bodyTooLarge'); return; }
  chunks.push(chunk);
});
req.on('end', () => { if (overflow) return reject(overflow); /* … */ });
req.on('error', reject);
```

**Loud-on-failure logging helper (D-03)** — `server.js:282-291`; use `logWarn`, never `console.log`:

```javascript
function logLine(level, msg) {
  if (LOG_LEVELS[level] < LOG_LEVELS[LOG_LEVEL]) return;
  const line = `${new Date().toISOString()} ${level.toUpperCase()} ${msg}`;
  if (level === 'error') console['error'](line);
  else if (level === 'warn') console['warn'](line);
  else console['log'](line);
}
const logWarn = msg => logLine('warn', msg);
```

Payload discipline (security V7): `path.basename(dest)` + the error code only — never the full path (it encodes `DATA_DIR`), never a user id.

**Rejection → response** — `httpError` (`server.js:6748-6753`) and the dispatcher catch (`server.js:15473-15478`) are the ordering surface. Both stay untouched:

```javascript
function httpError(status, message, code) {
  const err = new Error(message);
  err.status = status;
  err.code = code;
  return err;
}
// dispatcher catch — the 413 body is emitted the instant the promise rejects
const status = err.status || 500;
if (status >= 500) logError(err);
if (!res.headersSent) json(res, status, { error: status >= 500 ? 'Internal server error' : err.message, code: err.code });
else res.end();
```

**Caller contract — zero edits (D-12).** Three `await uploadBinary(...)` sites, each with its own 413 mapping:

```javascript
// backup (server.js:12004, cap override) + 413 mapping at :12032
const size = await uploadBinary(req, tmpPath, MAX_BACKUP_UPLOAD);
// … catch: fs.unlink(tmpPath, () => {});   // :12025 — now ENOENT on the overflow path, harmless
if (err?.httpCode === 413 || err?.status === 413) return fail(res, 413, 'uploadTooLarge', 'Upload too large');

// file (server.js:14927-14928)
const id = uid();
await uploadBinary(req, path.join(FILES_DIR, id));
json(res, 200, { id });

// logo (server.js:14993-14994) — reads the file immediately after the await
await uploadBinary(req, file); // D-04: MAX_UPLOAD cap + mid-stream 413 via uploadBinary, unchanged
const ext = sniffLogoExt(readLogoHead(file));
```

**Cap knobs for tests** (`server.js:361-367`): `MAX_UPLOAD_MB`, `MAX_BACKUP_UPLOAD_MB` are `Number(...)` (fractional accepted — research A5), `MAX_BODY` is separate. Storage roots: `FILES_DIR = DATA_DIR/files` (`:180`), `LOGOS_DIR = DATA_DIR/logos` (`:184`), backup tmp under `backupsRoot()` = `DATA_DIR/backups` (`:12002`).

---

### 2. `test/upload.test.mjs` — new ordered-cleanup cells (test, request-response + file-I/O)

**Analog:** the file's own `uploadTooLarge 413` case (`test/upload.test.mjs:36-62`) — **do not weaken it (research P3)** — plus per-caller upload recipes from `test/backup-routes.test.mjs` and `test/workspace-logo.test.mjs`.

**Imports + existing helper** (lines 5-9, 26-34) — the new cells sit in this file, so reuse these verbatim:

```javascript
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { ADMIN, client, inviteToken, login, signup, startServer } from './helpers/server.mjs';

/* The harness client only sends JSON; uploads are raw bodies, so POST them
   with plain fetch carrying the captured projects_session cookie. */
function uploadFetch(server, cookie, body, { slug = 'acme', name = 'hello.txt' } = {}) {
  return fetch(`${server.base}/w/${slug}/files?name=${encodeURIComponent(name)}`, {
    method: 'POST',
    headers: { cookie, 'content-type': 'application/octet-stream' },
    body,
  });
}
```

**The cell shape every new test copies** — env-override cap, receive 413, *then* assert absence (ordering matters: absence is checked after `res.json()` resolves, never concurrently):

```javascript
test('uploadTooLarge 413: oversize upload rejected mid-stream with its stable code, partial file unlinked, server alive', async () => {
  const server = await startServer({ env: { MAX_UPLOAD_MB: '1' } });
  try {
    const admin = await login(server.base, ADMIN.email, ADMIN.password);
    assert.equal(admin.status, 200);

    const big = Buffer.alloc(2 * 1024 * 1024, 7);
    const res = await uploadFetch(server, admin.client.cookie(), big, { name: 'big.bin' });
    assert.equal(res.status, 413);
    const data = await res.json();
    assert.equal(data.code, 'uploadTooLarge');
    assert.equal(data.error, 'Upload too large');

    /* the half-written file must be gone — no partial entry under files/ */
    const filesDir = path.join(server.dataDir, 'files');
    assert.deepEqual(fs.readdirSync(filesDir), []);

    /* WR-05 drain contract: fetch resolved above with the full response, and
       the server still answers on the same port. */
    const alive = await fetch(`${server.base}/api/health`);
    assert.ok(alive.ok);
  } finally {
    await server.stop();
  }
});
```

**Logo-caller cell — request shape** (`test/workspace-logo.test.mjs:27-33`, copy into this file):

```javascript
function postLogo(base, cookie, bytes, extraHeaders = {}) {
  return fetch(`${base}/w/acme/logo`, {
    method: 'POST',
    headers: { ...(cookie ? { cookie } : {}), ...extraHeaders },
    body: bytes,
  });
}
```

Assertion for the logo cap: `413` + `code === 'uploadTooLarge'` + `fs.readdirSync(path.join(server.dataDir, 'logos'))` empty **after** the response is read. Note `handleLogoUpload` needs `admin` role, and failing the upload means `sniffLogoExt` never runs — no `invalidLogo` 400 should appear.

**Backup-caller cell — fixture recipe** (from `test/backup-routes.test.mjs:628-646, 78-86, 75`; duplicate these ~20 lines locally, `withDb` is already exported by `helpers/server.mjs`):

```javascript
const userIdByEmail = (srv, email) => withDb(srv.dbPath, db => db.prepare('select id from users where email = ?').get(email).id);

async function makeBackupOp(server, email) {
  const joined = await signup(server.base, { name: 'Backup Op', email });
  assert.equal(joined.status, 201);
  const operator = (await login(server.base, ADMIN.email, ADMIN.password)).client;
  const grant = await operator.post('/api/auth/operator/instance-roles', { userId: userIdByEmail(server, email), role: 'backup_operator' });
  assert.equal(grant.status, 200);
  return (await login(server.base, email, 'password-1234')).client;
}

// the raw upload POST shape (works for any oversized body)
fetch(`${server.base}/api/backup/restore/upload?name=big.tar.gz`, {
  method: 'POST',
  headers: { cookie: holder.cookie(), 'content-type': 'application/octet-stream', connection: 'close' },
  body: big,
});
```

The backup caller also needs `restore_operator` granted on top of `backup_operator` (line 618). Its cap is `BACKUP_UPLOAD_MB` → start the server with `env: { BACKUP_UPLOAD_MB: '1' }`. Absence assertion: no `.upload-*.tmp` in `path.join(server.dataDir, 'backups')`:

```javascript
assert.deepEqual(fs.readdirSync(path.join(server.dataDir, 'backups')).filter(f => f.startsWith('.upload-')), []);
```

**Boundary cells** (Open Question 3 recommendation): one exactly-at-cap success (intact bytes, 200 `{id}`) and one `cap + 1` → 413 + absence, per caller. Cap semantics come from `size > cap` (`server.js:14900`).

**Abort/liveness cell** (research D-04 path 3 + Pitfall 7): open a raw `node:net` socket, send headers + a partial body, destroy it; then assert `/api/health` answers and `files/` holds no survivor. `node:net` is already a test-helper dependency (`test/helpers/server.mjs:6` imports `net`), so the import is house-consistent.

**Hard constraints for this file:**
- All cells live in `test/upload.test.mjs` — a new test file breaks the sealed allowlist attestation (research §Pitfall 8 / D-13 "or its own test file" resolved to *this* file).
- No `setTimeout`-based waits before asserting absence — the fix's whole point is that absence is ordered, not timed (research §Don't Hand-Roll).
- Do not touch the existing `uploadTooLarge 413` test or the UPLOAD-05 never-sweep test at `:389-417`.

---

### 3. `.planning/phases/164-flk-06-upload-completion-cleanup/diagnostics/upload-preload.mjs` (diagnostics preload, event-driven tap)

**Analog:** `.planning/phases/163-flk-04-restore-lock-lifecycle/diagnostics/reader-preload.mjs` (tracked). Same discipline, different patch target: the 163 file patches `DatabaseSync.prototype.prepare`; 164 patches `fs.unlink` / `fs.open` and `WriteStream` lifecycle events.

**Env-gated inertness + never-break-the-observed-run** (lines 19-35):

```javascript
import fs from 'node:fs';
import crypto from 'node:crypto';
import process from 'node:process';

const TRACE = process.env.GSD_156_TRACE === '1';
const OUT = process.env.GSD_156_TRACE_JSONL || null;
const BOUNDARY = process.env.GSD_156_BOUNDARY || null;

/* Inert unless explicitly opted in (calibration fallback run only). */
if (TRACE && OUT && BOUNDARY) {
  try {
    setup();
  } catch {
    /* a broken observer must never break the observed attempt */
  }
}
```

164 should use its own env prefix (`GSD_164_TRACE` / `GSD_164_TRACE_JSONL` / `GSD_164_SHAPE`) so the two rigs can never cross-fire — but keep the same `if (TRACE && OUT …) setup()` + try/catch shape, and the same `/* observer trouble never disturbs the statement */` philosophy.

**Row base + monotonic clock** (lines 81-96) — the chronology fields D-06 requires (stage identity + monotonic timestamps) map onto this exactly:

```javascript
const emit = row => { counters.recorded += 1; buf.push(`${JSON.stringify(row)}\n`); if (buf.length >= 64) flush(); };
const nowUs = () => Number(process.hrtime.bigint() / 1000n);
const base = () => ({
  kind: 'trace',
  boundary: BOUNDARY,
  role,                       // 'writer' (server.js child) vs 'driver'
  pid: process.pid,
  pstart: procStart(),        // pid + process birth start = process identity
  seq: seq0.n++,
  wall: Date.now(),
  monoUs: nowUs(),
});
```

**Exit-flush honesty** (lines 111-121) — buffered rows must be flushed and a `proc-exit` row emitted so a SIGKILL loses the tail visibly (research P4 / ledger honesty):

```javascript
process.on('exit', () => {
  try {
    flush();
    fs.appendFileSync(OUT, `${JSON.stringify({ ...base(), event: 'proc-exit', counters })}\n`);
  } catch { /* nothing else to do at exit */ }
});
```

**Patch seam discipline** (lines 294-354) — wrap, record, return the original receiver, rethrow; `Object.defineProperty(..., { writable: true, configurable: true })` so the patch is transparent:

```javascript
const origPrepare = DatabaseSync.prototype.prepare;
if (typeof origPrepare !== 'function') return;
DatabaseSync.prototype.prepare = function (sql) {
  const stmt = origPrepare.call(this, sql);
  try {
    /* … */
    Object.defineProperty(stmt, op, {
      value: function (...args) {
        try { const res = orig.apply(this, args); record(args, res, null); return res; }
        catch (err) { counters.errors += 1; record(args, undefined, err); throw err; }
      },
      writable: true, configurable: true, enumerable: false,
    });
    return stmt;
  } catch { return stmt; }
};
```

**164 event set to tap (D-06 chronology):** `fs.unlink` issue/complete (and `fs.open` when the injected-latency shape needs it), `WriteStream` `'open'` / `'close'` / `'error'`, and the response-write boundary. **Pin the product implementation to callback-form `fs.unlink` inside a Promise** so this single seam cannot drift (research §Pitfall 5 — `fs.promises.unlink` would be invisible to the patch).

**Boundary stamps** (research §Pitfall 2): the rig must stamp both `reject emitted` and `response written`; the archived signature is a client-side read, so a fail-first claim must be made at that boundary. Carry them as distinct stages, never conflated.

---

### 4. `.planning/phases/164-flk-06-upload-completion-cleanup/diagnostics/capture-upload.mjs` (diagnostics adapter, join/classify)

**Analog:** `.planning/phases/163-flk-04-restore-lock-lifecycle/diagnostics/capture-lock.mjs` (tracked, 329 lines). Copy the *contract*, not the vocabulary.

**Module doc + vocabulary block** (lines 1-29) — the classification vocabulary is frozen and declared at the top, then never silently widened. 164's four classes are predeclared by research §Summary:

```javascript
/* capture-upload.mjs — Phase 164 FLK-06 capture adapter (upload 413 cleanup).
 *
 * Boundary: test/upload.test.mjs — `files/`-empty assertion after the 413.
 * Attribution only: joins real capture events (upload-preload rows + sidecar
 * artifact samples) and classifies the partial-file lifecycle. Never launches
 * processes, never writes to a fixture dir, returns attribution plus explicit
 * coverage / unknown / right-censored fields — never a bare boolean.
 *
 * Classification vocabulary (predeclared, D-05/D-06):
 *   clean-ordered     — writer closed AND unlink completed before the rejection
 *   pending-cleanup   — artifact present at the rejection instant, unlink in flight
 *   failed-cleanup    — unlink errored (non-ENOENT) and was swallowed/never surfaced
 *   writer-open       — unlink landed before the WriteStream open; open re-created it
 *   right-censored    — attempt ended before either boundary was observed
 */
```

**Return contract** (lines 74-79, 236-316) — always `{ join, identity, coverage, classification: { class, rationale }, problems }`, with `coverage = { observed, unknown, rightCensored, plane }`:

```javascript
export function joinLock({ writer = [], reader = [], samples = [], dbIdentity = null, procIdentity = {} } = {}) {
  const problems = [];
  const unknown = [];
  const rightCensored = [];
  const observed = [];
  /* …missing-decisive-event refusals… */
  return { join, identity, coverage, classification: { class: classification, rationale }, problems };
}
```

**Identity-completeness refusal** (lines 318-329) — the witness bar; an honest-gap row is refused, never persisted:

```javascript
/* D-09 witness bar (160 D-08): the capture is identity-complete or invalid. */
export function requireIdentityComplete(identity) {
  const missing = [];
  if (!id.runIdToken) missing.push('runIdToken');
  /* … one check per sealed identity field … */
  return missing;
}
```

**Redaction guard** (lines 54-70) — copy the idea, adapt the patterns. 164's sensitive surface is **paths and ids**, not emails: forbid the absolute `DATA_DIR` path and any raw user id in persisted rows; `hashId`-style sha16 digests already exist at lines 45-47:

```javascript
export function hashId(v) {
  return v === null || v === undefined ? null : crypto.createHash('sha256').update(String(v)).digest('hex').slice(0, 16);
}
```

**164 identity fields (D-06):** `originatingSha`/`ref`, `stage` identity, per-upload attempt id (`164-flk06-slotNN-<epoch>` — never a 157 slot id, §Pitfall 9), byte count at overflow, and the ordered stage timestamps.

---

### 5. `.planning/phases/164-flk-06-upload-completion-cleanup/diagnostics/driver.mjs` (diagnostics driver, slot orchestration)

**Analog:** `.planning/phases/163-flk-04-restore-lock-lifecycle/diagnostics/driver.mjs` (tracked, ~1400 lines). Copy the skeleton, not the size — 164 needs a small subset.

**Header contract block** (lines 1-43) — declare purpose, baseline-integrity rule, budget, ledger files and subcommands before any code:

```javascript
#!/usr/bin/env node
/* driver.mjs — Phase 164 FLK-06 diagnostics driver (upload 413 cleanup).
 *
 * Every capture run FIRST asserts `git status --porcelain` EMPTY for the
 * allowlisted product paths and that `uploadBinary` + test/upload.test.mjs are
 * byte-identical to the pinned blobs. Refusal aborts before any launch.
 *
 * Budget: ≤30 diagnosis slots, 2 session-cycles, never extended mid-plan.
 * Ledger: evidence/capture-attempts.jsonl (append-only: intent BEFORE launch,
 * first raw outcome BEFORE interpretation, P4/P5).
 *
 * Subcommands:
 *   capture --shape minimal-drain|injected-latency|ci [--cap N]
 *   seal-diagnosis
 *   audit diagnosis --require-gated --budget-check
 *   capture --proof            (20/20 proof stage)
 */
```

**Self-locating paths** (lines 56-69) — derive everything from `import.meta.url`, never cwd:

```javascript
const DRIVER_PATH = fileURLToPath(import.meta.url);
const DIAG_DIR = path.dirname(DRIVER_PATH);
const PHASE_DIR = path.resolve(DIAG_DIR, '..');
const EVIDENCE_DIR = path.join(PHASE_DIR, 'evidence');
const ATTEMPTS = path.join(EVIDENCE_DIR, 'capture-attempts.jsonl');
const DIAGNOSIS = path.join(PHASE_DIR, '164-DIAGNOSIS.md');
const REPO_ROOT = path.resolve(PHASE_DIR, '..', '..', '..');
const PRELOAD_PATH = path.join(DIAG_DIR, 'upload-preload.mjs');
const { classifyUpload, requireIdentityComplete } = await import(pathToFileURL(path.join(DIAG_DIR, 'capture-upload.mjs')));
```

**Baseline-integrity refusal** (lines 125-152) — adapt the pins. For 164 the check is exactly what research §Baseline integrity prescribes: clean `git status --porcelain` on `server.js`/`test/upload.test.mjs` + `git hash-object` equality with the pinned blobs (`48cdb9846b491305f704497ee9d5005795f4de25` for the test file at the candidate; re-pin `uploadBinary`'s extracted sha at plan time):

```javascript
async function baselineIntegrity() {
  const st = await run('git', ['status', '--porcelain', '--', ...PRODUCT_FILES]);
  if (st.stdout.trim() !== '') {
    return { ok: false, why: `dirty product bytes — capture refused:\n${st.stdout}` };
  }
  const head = (await run('git', ['rev-parse', 'HEAD'])).stdout.trim();
  const shas = {};
  for (const f of PRODUCT_FILES) shas[f] = fileDigest(path.join(REPO_ROOT, f));
  const attest = { head, candidatePin: CANDIDATE_PIN, productSha256: shas, preloadSha256: fileDigest(PRELOAD_PATH), node: process.version, platform: `${process.platform}/${process.arch}` };
  /* …pin comparison; return { ok: false, why } on drift… */
  return { ok: true, attest };
}
```

**Append-only ledger primitives** (lines 106-123) — reuse verbatim; a corrupt line is fatal, never repaired:

```javascript
function appendRow(file, row) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.appendFileSync(file, `${JSON.stringify(row)}\n`);
}

function readJsonl(file) {
  if (!fs.existsSync(file)) return [];
  const rows = [];
  for (const line of fs.readFileSync(file, 'utf8').split('\n')) {
    if (!line.trim()) continue;
    try { rows.push(JSON.parse(line)); } catch { return { rows, corruptLine: true }; }
  }
  return rows;
}
```

**Budget state** (lines 401-413) — count every consumed outcome regardless of shape; reference runs carry `slotConsumed: false` and never count:

```javascript
function budgetState(rows) {
  let slots = 0;
  const sessions = new Set(rows.filter(r => r.kind === 'session').map(r => r.sessionId));
  for (const r of rows) if (r.kind === 'outcome' && r.slotConsumed) slots += 1;
  return { slots, sessions: sessions.size };
}
```

**Traced attempt spawn** (lines 199-236) — env-gated preload injection, private raw dir per attempt, TAP + stderr pinned by sha256 (the 163 "shared scratch dir" defect at lines 49-56 must not recur):

```javascript
function spawnAttempt({ argv, rawDir, label = 'attempt', traced = false, timeoutMs = 240_000 }) {
  const env = { ...process.env };
  if (traced) {
    env.GSD_164_TRACE = '1';
    env.GSD_164_TRACE_JSONL = path.join(rawDir, 'events-preload.jsonl');
    env.NODE_OPTIONS = [process.env.NODE_OPTIONS, `--import ${PRELOAD_PATH}`].filter(Boolean).join(' ');
  }
  /* stdout → `${label}-stdout.tap`, stderr → `${label}-stderr.log`, both hashed */
}
```

**Slot-id form** (research §Pitfall 9): `164-flk06-slot<N>-<epoch>` / session `164-flk06-s1-<iso>` — never a 157 id, so no evidence conflation with UPL-01/FLK-03.

**Proof stage** (lines 1193-1205): a separate ledger `evidence/proof-attempts.jsonl`, `PROOF_SLOT_CAP = 20`, predeclared stage name (e.g. `proof-corrected-candidate`), passive-first uninstrumented reference before any instrumented launch. Keep the diagnosis slots and the 20 proof slots in **separate ledgers** — 164's D-07/D-08 already separate them, and the 163 driver's exposure (`budgetState` counting both shapes into one cap) is a cautionary tale.

**Shape preselection (research §Pitfall 1)** — D-05's rig must accept a `--shape` selector with exactly three predeclared values:
- `minimal-drain` — single-write body barely over the cap (server-observed reject-time leftovers; the natural client-read red is ~1/400 and too rare to be the substrate);
- `injected-latency` — `fs.unlink` (and separately `fs.open`) delayed ~5 ms at the real 1 MiB/2 MiB parameters; label it a **model** of the CI runner, never an observed CI measurement;
- `ci` — the D-09 identically-instrumented run (diagnosis only, no proof slots).

---

### 6. `164-DIAGNOSIS.md` (documentation, sealed gate note)

**Analog:** `.planning/phases/163-flk-04-restore-lock-lifecycle/163-DIAGNOSIS.md` (tracked).

**Seal preamble** (lines 1-11) — states what the seal is, which plans it gates, and that later edits are append-only amendments:

````markdown
# 163-DIAGNOSIS.md — FLK-04 restore-lock `:882` release lifecycle diagnosis

```
Sealed diagnosis note (163-01 Task 3, D-08 / 161-CONTEXT D-04 pattern).
This note GATES plans 163-02 and 163-03: no product-byte edit for FLK-04
may land while this note exists in its sealed form — the seal (manifest
line 1, evidence/163-EVIDENCE-MANIFEST.jsonl) carries the sha256 of these
exact bytes; any later edit invalidates the seal and is an append-only
amendment, never an in-place rewrite.
Written on diagnosis-side files ONLY; zero product bytes touched.
```
````

**Section order to copy** (from the 163 header scan): GATE status (the verdict, first) → fail-first campaign record table (cap / consumed / outcomes / refusals / baseline integrity) → harness-fault disclosure → observed evidence join table → SC1 discrimination framework mapped to the frozen vocabulary → root-cause surfaces with cited coordinates → budget consumed → what gated plans may do while CLOSED → numbered `## AMENDMENT n (date)` sections, append-only.

**164-specific required content** (CONTEXT D-11 + research):
- signature match against the historical leftover-file signature (with the effective limit used);
- reject-time vs response-time chronology, each class labelled with its observation boundary;
- mechanism narrative for local-vs-CI (`A2`: the margin is sub-millisecond locally; 5 ms is a model);
- the four-class discrimination (`pending-cleanup` / `failed-cleanup` / `writer-open` / `client-disconnect`);
- an explicit **non-borrowing statement**: UPL-01's disposition is sealed history and is not proof here (SC3, §Pitfall 9);
- the permanent-disk-leak consequence of unswept `files/<uid>` orphans (Runtime State Inventory), scoped to the creation path — no sweep.

---

### 7. `164-PROOF.md` (documentation, sealed proof record)

**Analog:** `.planning/phases/163-flk-04-restore-lock-lifecycle/163-PROOF.md` (tracked).

**Section skeleton to copy verbatim, adapted to FLK-06:** (1) what this record is — and is not; (2) Candidate (commit + per-file sha256 + node/platform + pin-for-provenance); (3) Engine & budget (SQLite-only, 20/20, session-cycles, ledger path, campaign wall); (4) Campaign protocol in order (baseline gate → passive-first reference → 20 slots); (5) Slot outcomes table (20 rows, first attempt, no retries); (6) identity-complete witness per slot; (7) SC3 conflation guard; (8) fail-first → fix → proof chain; (9) ordinary gate (`npm test`) + assert-strength audit.

**Opening status block** (lines 1-10) — the seal shape:

```markdown
Status: **PROOF SEALED** — this record is pinned by a `kind:"seal"` row with
`sealedKind:"proof"` prepended as **manifest line 1** in
`evidence/164-EVIDENCE-MANIFEST.jsonl`. Any later edit of this file requires a
NEW prepended seal pinning the new bytes; earlier seals remain historical pins.
```

**Baseline to hold** (research §Validation Architecture, from `.planning/STATE.md:42`): full suite `3384 / 3351 pass / 0 fail / 33 skipped`, exit 0, exact skip-name multiset. Record the observed value, never regenerate the frozen reference.

**Slot table shape** (lines 94-115): `# | Attempt | Exit | Duration | Result | Class | Token/identity bound | Dropped markers`, then totals (duration band, total ms). For 164 the "Class" column carries the four-class verdict and the "Result" column carries *413 received + artifact absent after rejection + liveness ok*.

---

### 8. `evidence/*.jsonl` (runtime ledger output — no authoring step)

Produced by the driver at run time, never hand-written. Row kinds to preserve: `session` → `intent` (before launch, with `attest`, `hypothesis`, `countsToward`) → `outcome` (first raw result, before interpretation) → `capture` (identity-complete rows only) → `seal` (line 1 of the manifest). The 163 shape is at `driver.mjs:420-442` and `:451-470`.

---

## Shared Patterns

### A. The ordered close → unlink → reject funnel
**Source:** `server.js:14888-14918` (target) with the verified shape in `164-RESEARCH.md` §Code Examples 2.
**Applies to:** the one seam only — every early-termination path (`'end'` with overflow, `'error'`, guarded `'close'`).
**Rules:** one `done` latch; `out.destroy()` first; `await out.once('close')`; `await` a callback-form `fs.unlink`; `reject` last. `ENOENT` benign; any other error → `logWarn` then reject with the unchanged keyed 413.

### B. The keyed 413 (no new error code)
**Source:** `httpError` (`server.js:6748-6753`) + `test/error-codes.test.mjs:19-29` catalogue extraction.
**Applies to:** every overflow rejection. Reuse `'uploadTooLarge'` verbatim. A new code (`cleanupFailed`, `uploadAborted`, …) forces `src/locales/{de,en,es,fr,nl}.json` edits and breaks the parity test — outside the sealed allowlist. The disconnect path uses `httpError(499, 'Upload aborted')` with **no third argument** so no literal enters the extraction set.

### C. WR-05 drain
**Source:** `server.js:14898` comment + rationale at `11969-11983`; sibling at `7189-7195`.
**Applies to:** `'data'` overflow handling. Answer only after the body is consumed, or the client dies with `write EPIPE` and never sees the 413. The ordering fix lives *inside* the drain contract, not instead of it.

### D. Loud cleanup failure
**Source:** `logWarn` (`server.js:282-291`).
**Applies to:** non-ENOENT unlink errors. `path.basename(dest)` + error code only — never the full path (encodes `DATA_DIR`), never a user id.

### E. Sealed allowlist discipline
**Source:** `160-CONTRACTS.md §FLK-06` (path allowlist) + research §Pitfall 8.
**Applies to:** all product authoring. Product bytes = `server.js` upload/stream path + `test/upload.test.mjs`. Diagnostics and phase docs live under `.planning/phases/164-…/`. No new test file, no `ci.yml` edit without a recorded deviation row.

### F. Fail-first → sealed note → gated fix
**Source:** `163-CONTEXT.md` D-08 pattern, `163-DIAGNOSIS.md` seal + gate sections.
**Applies to:** plan ordering. `164-DIAGNOSIS.md` must be sealed (manifest line 1, sha256 of its bytes) **before** any `server.js` edit lands. TAP-level red detection is independent of the observer plane — a faulty observer consumes a slot but never masks a red (163 harness-fault disclosure).

### G. Append-only, intent-before-outcome ledgers
**Source:** `163-…/driver.mjs:106-123, 401-442`.
**Applies to:** rig + proof campaigns. Corrupt line = fatal stop. Private scratch dir per attempt. Budget re-read from the ledger per iteration. Refusals and harness faults are recorded outcomes, never discarded.

### H. Test isolation via `startServer`
**Source:** `test/helpers/server.mjs:48-138`.
**Applies to:** every new cell. Fresh `mkdtemp` DATA_DIR per server, deleted on stop, so a leaked file cannot cross slots. Caps ride env (`MAX_UPLOAD_MB`, `BACKUP_UPLOAD_MB`). `server.output()` is available for log-level assertions if a cell wants to prove D-03 loudness end-to-end.

---

## No Analog Found

| File | Role | Data Flow | Reason / fallback |
|---|---|---|---|
| `diagnostics/upload-preload.mjs` | diagnostics preload | event-driven tap | No existing preload patches `fs`/`WriteStream` (163's patches `DatabaseSync`). Same inertness/shape discipline applies (`reader-preload.mjs`), but the patch targets must be written fresh; the 164 driver pins callback-form `fs.unlink` so the single seam stays patchable (research §Pitfall 5). |
| CI diagnosis run (`workflow_dispatch` + preload) | infra | batch | No existing workflow_dispatch-with-preload precedent was inspected (research Open Question 2). Record it as a diagnosis-side deviation row in `164-DIAGNOSIS.md` if a `ci.yml` edit proves necessary; prefer env-injected `NODE_OPTIONS`. |

---

## Guardrails the planner must encode (from research, one line each)

1. Never reject at overflow-detection time — breaks WR-05 (client loses the 413).
2. Never unlink before writer close — the writer-open class re-creates the file (20/20 survivors measured).
3. Never retry the unlink — masking (SC4/P3); one attempt, loud failure, same 413.
4. Never swallow an unlink error silently — SC1 requires the failed-cleanup class to be discriminated.
5. Never add an error code — breaks the catalogue parity test and leaves the allowlist.
6. Never resolve on `'close'` for the success path — the logo caller reads the file immediately after the await.
7. Never edit the shared dispatcher catch (`server.js:15473-15478`) — prove liveness with a test cell instead (Pitfall 7).
8. Never assert artifact absence on a timer — assert it after the rejection is received.
9. Never conflate reject-time and response-time observations, and never borrow UPL-01/FLK-03 as proof (SC3).

---

## Metadata

**Analog search scope:** repo root (`server.js`), `test/` (upload, backup-routes, workspace-logo, helpers), `.planning/phases/163-flk-04-restore-lock-lifecycle/` (diagnostics + diagnosis/proof records).
**Files scanned:** 12 (all git-tracked; verified with `git ls-files --error-unmatch`).
**Tracked-source gate:** PASS — every analog path resolves in `git ls-files`; no gitignored mirror paths referenced.
**Pattern extraction date:** 2026-12-08.