# Phase 165: D89-01 CI Restore Readiness — Pattern Map

**Mapped:** 2026-12-08
**Files analyzed:** 11 authored / modified (5 new diagnostics, 3 CI surfaces, 2 phase docs, 1 conditional-forbidden test) + 4 runtime-generated evidence files
**Analogs found:** 11 / 11 (every authored file has a tracked, same-role analog)

> Every analog path below was verified git-tracked (`git ls-files --error-unmatch`) this session. No `.gsd/`, `node_modules/` or other gitignored mirror path is referenced anywhere in this document.
>
> **House fact the planner must not re-derive:** this phase writes **zero product bytes** unless a qualifying red proves provisioning causal. Everything except the CI surfaces (`.github/workflows/*.yml`) and the phase docs is diagnostics-side composition of machinery that already exists in Phases 158/163/164.

## File Classification

| New/Modified File | Role | Data Flow | Closest Analog | Match Quality |
|---|---|---|---|---|
| `.planning/phases/165-…/diagnostics/driver.mjs` | diagnostics driver (CLI + slot orchestrator + ledger) | batch / orchestrated slots → append-only JSONL | `164-…/diagnostics/driver.mjs` (3330 L, most recent) **+** `158-…/diagnostics/driver.mjs` (the D89 classifier it must carry) | exact (both) |
| `.planning/phases/165-…/diagnostics/d89-preload.mjs` | diagnostics preload (observer, `--import`) | event-driven tap (prototype patch), inert-by-gate | `164-…/diagnostics/upload-preload.mjs` **+** `163-…/diagnostics/reader-preload.mjs` | exact (164 for gate/model discipline; 163 for reader/writer roles + `DatabaseSync` tap) |
| `.planning/phases/165-…/diagnostics/capacity.mjs` | diagnostics sampler (pure adapter) | transform / timestamp-joined sampling | `164-…/diagnostics/capture-upload.mjs` (pure-adapter module shape) **+** `158 diagnostics/driver.mjs:1327-1335` (the statfs floor it must extend) | role-match (no dedicated capacity module exists yet) |
| `.planning/phases/165-…/diagnostics/driver.test.mjs` | test (unit, fixture-driven) | pure function assertions | `test/backup-ftp-parser.test.mjs` | role-match (offline golden-vector `node:test` idiom; first diagnostics-side test) |
| `.planning/phases/165-…/diagnostics/manifest.json` | sealed config (recipes/budgets/protected sha256) | n/a (read by every audit) | `.planning/milestones/v3.23-phases/158-…/diagnostics/manifest.json` | exact |
| `.planning/phases/165-…/diagnostics/pins.json` *(conditional — only if a clean-tree pin is needed beyond the manifest)* | sealed config (clean-tree file pins) | n/a | `164-…/diagnostics/pins.json` | exact |
| `.github/workflows/ci.yml` (**modified** — add `d89-diagnosis` job + allowlist-deviation ledger row) | CI job definition | request-response (dispatch → job → artifact) | `ci.yml:166-198` — the `flk06-diagnosis` job | exact |
| `.github/workflows/d89-proof.yml` (**new**, recommended by research §Pattern 1 cost caveat) | CI workflow (dispatch-only proof matrix) | batch (20 parallel slot jobs) | `.github/workflows/pages.yml` (standalone workflow idiom) **+** `ci.yml` job block shape | role-match |
| `.github/workflows/d89-ab.yml` (**new** — 165-03 Task 3, the SC3 matched A/B venue: dispatch-only, observer-free, lint-free) | CI workflow (single-job, one `arm` input, before/after) | request-response (dispatch → job → log/TAP artifact) | `.github/workflows/d89-proof.yml` (§7 shape, but one job and no matrix) **+** `ci.yml` `build` steps minus `lint`/`format:check` | role-match |
| `.planning/phases/165-…/165-DIAGNOSIS.md` | documentation (sealed gate note) | n/a | `163-…/163-DIAGNOSIS.md` **+** `164-…/164-DIAGNOSIS.md` | exact |
| `.planning/phases/165-…/165-PROOF.md` *(only if SC4 closes)* | documentation (sealed proof record) | n/a | `164-…/164-PROOF.md` | exact |
| `test/restore-instance.test.mjs` (**DO NOT MODIFY before the capture**) | test (the seam under diagnosis) | request-response + polling | itself — protected-source identity | forbidden-until-capture (see §Shared Patterns → Protected sources) |
| `.planning/phases/165-…/evidence/{165-EVIDENCE-MANIFEST,d89-attempts,qualification}.jsonl` *(runtime output, not authored)* | evidence ledger | append-only JSONL | `164-…/evidence/*.jsonl` | exact |

---

## Pattern Assignments

### 1. `diagnostics/driver.mjs` — (driver, batch/orchestrated slots)

**Analog A (structure + CI verb + seal verbs):** `.planning/phases/164-flk-06-upload-completion-cleanup/diagnostics/driver.mjs`
**Analog B (the D89 vocabulary it must carry):** `.planning/milestones/v3.23-phases/158-d-89-wal-dispositions/diagnostics/driver.mjs`

**Header + path resolution pattern** (164 driver, lines 54-91 — copy verbatim, retarget the phase):

```javascript
import { execFile, spawn } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import console from 'node:console';
import { setTimeout as sleep } from 'node:timers/promises';

const DRIVER_PATH = fileURLToPath(import.meta.url);
const DIAG_DIR = path.dirname(DRIVER_PATH);
const PHASE_DIR = path.resolve(DIAG_DIR, '..');
const EVIDENCE_DIR = path.join(PHASE_DIR, 'evidence');
const ATTEMPTS = path.join(EVIDENCE_DIR, 'capture-attempts.jsonl');
const REPO_ROOT = path.resolve(PHASE_DIR, '..', '..', '..');
const PRELOAD_PATH = path.join(DIAG_DIR, 'upload-preload.mjs');
const PINS_PATH = path.join(DIAG_DIR, 'pins.json');
const TEST_FILE = 'test/upload.test.mjs';
const PRODUCT_FILES = ['server.js', TEST_FILE];
const CANDIDATE_ANCHOR = '7a6eb2a458c49b6a02018fb645d1b6a8ab9dd046';
const BOUNDARY = 'FLK-06';
const SLOT_CAP = 30;
```

For 165 the analogue constants come from the 158 driver (lines 98-110) — **these values are sealed and must be carried unchanged**:

```javascript
const ANCHOR = '7a6eb2a458c49b6a02018fb645d1b6a8ab9dd046';
const ANCESTOR = '40d7655a'; // asReaderApi seam repair; must be an ancestor of ANCHOR
const NODE_MIN_MAJOR = 24;
const POLL_DEADLINE_MS = 60000;
const SIBLING_DEADLINE_MS = 20000;
const D89_CASE_SUBSTR = '89-05 DR route phrase matrix';
const D89_PREDICATE = "restore_runs row (trigger 'instance') with snapshot_tag === 'pre_restore'";
const BUNDLE_MARKER = 'pollDb timeout \u2014 '; // em dash, exactly as the committed call site emits
const MIN_TMP_FREE_BYTES = 2 * 1024 * 1024 * 1024;
const MIN_TMP_FREE_INODES = 100_000;
```

**Append-only ledger primitives** (164 driver, lines 119-138 — the writer every 165 ledger row goes through):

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
    try {
      rows.push(JSON.parse(line));
    } catch {
      // 164 stops here: a corrupt line is fatal, never repaired
    }
  }
  return rows;
}
```

**Classifier to carry verbatim** (158 driver, lines 459-516 — this is `Do-Not-Hand-Roll` #1 in RESEARCH.md; a new heuristic fails the phase):

```javascript
function legIsFull(leg) {
  if (!leg || typeof leg !== 'object') return false;
  if ('error' in leg) return false;
  if (!('row' in leg)) return false; // missing field — a PRESENT null row is fine
  return typeof leg.journal_mode === 'string'
    && leg.checkpoint !== null && typeof leg.checkpoint === 'object'
    && typeof leg.t === 'number' && Number.isFinite(leg.t);
}

function classifyD89Capture({ bundle, provenance }) {
  const inv = reason => ({ grade: 'invalid', reason, provenance, repairedSeamPass: false });
  if (!bundle || typeof bundle !== 'object') return inv('bundle-not-an-object');
  for (const k of ['predicate', 'errors', 'writer', 'reader', 'dbPath', 'deadlineMs', 'ticks']) {
    if (!(k in bundle)) return inv(`missing-field:${k}`);
  }
  if (bundle.predicate !== D89_PREDICATE) return inv('predicate-mismatch');
  …
  const topology = bundle.deadlineMs === POLL_DEADLINE_MS ? 'instance-seam'
    : bundle.deadlineMs === SIBLING_DEADLINE_MS ? 'sibling' : 'unknown-deadline';
  …
  const full = writerFull && readerFull;
  return { grade: full ? 'full' : 'degraded', topology, provenance, repairedSeamPass: full, … };
}
```

> **Documented deviation the planner must decide in writing** (RESEARCH.md §Code Examples): the sealed classifier rejects any bundle whose `predicate` ≠ `D89_PREDICATE`, so a red at `:715`/`:756` classifies `invalid`. Either widen the allowlist to the three-predicate set (documented in the note) or restrict SC1 to the historical `:664-675` site. Do not discover this at audit time.

**Protected-source contract audit** (158 driver, lines 184-187 + 739-762 + 766-795 — this is the `audit contract` verb SC2 is graded on):

```javascript
const POLL_INVARIANTS = {
  timeout60000: { instance: 3, routes: 0 },
  tick40: { instance: 1, routes: 2 },
};

function contractCountsPure() {
  const instance = fs.readFileSync(INSTANCE_TEST, 'utf8');
  const routes = fs.readFileSync(ROUTES_TEST, 'utf8');
  return {
    timeout60000: { instance: countOccurrences(instance, 'timeoutMs: 60000'), routes: countOccurrences(routes, 'timeoutMs: 60000') },
    tick40: { instance: countOccurrences(instance, 'setTimeout(tick, 40)'), routes: countOccurrences(routes, 'setTimeout(tick, 40)') },
  };
}

async function auditProtectedSources({ mode = 'pure', expectedIdentities = null } = {}) {
  const findings = [];
  const counts = contractCountsPure();
  if (counts.timeout60000.instance !== POLL_INVARIANTS.timeout60000.instance || …) findings.push(`contract:timeoutMs-60000 …`);
  …
  if (mode === 'git') {
    const status = await run('git', ['status', '--porcelain', '--', ...PROTECTED_PATHS]);
    if (status.code !== 0) findings.push('git-status-failed');
    else if (status.stdout.trim()) findings.push(`working-tree-dirty:${status.stdout.trim().split('\n').length}-entries`);
    if (expectedIdentities) {
      for (const [rel, expected] of Object.entries(expectedIdentities)) {
        const diff = await run('git', ['diff', ANCHOR, '--', rel]);
        if (diff.code !== 0) findings.push(`diff-failed:${rel}`);
        else if (sha256(diff.stdout) !== expected) findings.push(`identity-seal-mismatch:${rel}`);
      }
    }
  }
  return { ok: findings.length === 0, findings };
}
```

> **Identity-seal mechanics (verified, non-obvious):** the manifest's `protectedSourceIdentities` values are `sha256(git diff <ANCHOR> -- <path>)`, not file digests. That is why every value in the frozen 158 manifest is `e3b0c442…` (the sha256 of an empty diff = the file is byte-identical to the anchor). Copy this exact computation or the seal will never match.

**Qualify gates** (158 driver, lines 1673-1726 — SC1/SC4 semantics; `Do-Not-Hand-Roll` #2):

```javascript
if (stage === 'red') {
  const qualifying = lane === 'd89'
    ? aRows.filter(r => (r.kind === 'watch-outcome' || r.kind === 'import-ci') && r.classification && r.classification.grade === 'full' && r.classification.repairedSeamPass === true)
    : …;
  if (qualifying.length === 0) fail('no qualifying red — a fix requires a genuine comparable red … (P1); induced captures and synthetic controls never qualify');
}
…
if (stage === 'proof') {
  const green = qRows.find(r => r.kind === 'fix-green');
  if (!green) fail('proof batch requires fix-green');
  const slots = qRows.filter(r => r.kind === 'proof-slot');
  if (slots.length !== 20) fail(`proof requires exactly 20 fresh isolated slots (have ${slots.length}); no retries, no red-slot replacement (P2)`);
  const shas = new Set(slots.map(r => r.candidateSha));
  if (shas.size !== 1 || !shas.has(green.candidateSha)) fail('proof slots must all run on the recorded correction-only candidate');
  const reds = slots.filter(r => r.result && r.result.exitCode !== 0);
  if (reds.length > 0) fail('a red fails the batch (P2)');
}
```

**CI-capture verb** (164 driver, lines 1525-1613 — the `capture ci` / `d89-watch` shape: CI-only guard, integrity gates first, attest block, report + raw preload copied, redaction assert):

```javascript
async function cmdCaptureCI(args) {
  const outIdx = args.indexOf('--out');
  const outPath = outIdx !== -1 ? path.resolve(REPO_ROOT, args[outIdx + 1]) : path.join(EVIDENCE_DIR, 'ci-run-report.json');
  if (!process.env.CI) {
    console.error('FATAL: capture ci refuses outside a CI runner — the D-09 chronology must be observed where the divergence occurs, never simulated locally and presented as CI');
    process.exit(2);
  }
  const clean = await cleanProductBytes();   // git status --porcelain on PROTECTED_PATHS
  const loaded = await loadPins();
  const pinOk = await pinsCheck(loaded.pins);
  const anchor = await anchorCheck();
  const attest = {
    head: …, candidateAnchor: CANDIDATE_ANCHOR,
    serverJsSha256: loaded.pins.files['server.js'],
    node: process.version, platform: `${process.platform}/${process.arch}`,
    runner: process.env.RUNNER_NAME ?? 'unknown-runner',
    runnerImage: process.env.ImageOS ? `${process.env.ImageOS}-${process.env.ImageVersion ?? '?'}` : 'unknown-image',
    githubRunId: process.env.GITHUB_RUN_ID ?? null,
    githubRunAttempt: process.env.GITHUB_RUN_ATTEMPT ?? null,
    githubJob: process.env.GITHUB_JOB ?? null,
    githubEventName: process.env.GITHUB_EVENT_NAME ?? null,
    githubSha: process.env.GITHUB_SHA ?? null,
    githubRef: process.env.GITHUB_REF ?? null,
  };
  …
  try { assertRedacted(outcome, attempt.dataDir); } catch (err) { console.error(`FATAL: ci capture redaction violation: ${err.message}`); process.exit(1); }
  try { fs.copyFileSync(preloadSrc, preloadDst); } catch { /* report carries the joined chronology */ }
  …
  process.stdout.write(`CI_CAPTURE_OK attempt=${attemptId} class=${outcome.classification?.class}\n`);
}
```

> The `attest` block is exactly the "bundle identity + restore-run coordinates + candidate `7a6eb2a4…` + HEAD pin" set D-07 / 160-CONTRACTS D-12 requires. Reuse it field-for-field, adding the capacity JSONL path and the shape label.

**Seal verb (manifest line 1)** (164 driver, lines 1893-1926 — `seal-diagnosis`; the gate over every downstream correction):

```javascript
function cmdSealDiagnosis() {
  const digest = fileDigest(DIAGNOSIS_PATH);
  const seals = rows.filter(r => r.kind === 'seal' && r.sealedKind === 'diagnosis');
  if (seals.length > 0 && seals.at(-1).sha256 === digest) {
    console.log(`SEAL_OK already sealed sha256=${digest} (idempotent no-op)`);
    process.exit(0);
  }
  const seal = {
    kind: 'seal', lane: BOUNDARY, sha256: digest,
    sealedFile: '.planning/phases/164-flk-06-upload-completion-cleanup/164-DIAGNOSIS.md',
    sealedKind: seals.length === 0 ? 'diagnosis' : 'amendment',
    gatedPlans: GATED_PLANS,
    wall: new Date().toISOString(),
    note: 'diagnosis seal (D-07/D-11): no product-byte edit … may land before this sealed diagnosis exists; any later edit of the note invalidates this seal and must be an append-only amendment (163 precedent)',
  };
  assertRedacted(seal);
  fs.writeFileSync(MANIFEST_PATH, `${JSON.stringify(seal)}\n${lines}`); // seal becomes manifest LINE 1
  process.exit(0);
}
```

**Diagnosis audit** (164 driver, lines 1883-1998 — `audit diagnosis --require-gated --require-sections … --require-mechanism-verdict`; note `rows[0]?.kind !== 'seal'` refuses a seal that is not line 1):

```javascript
const REQUIRED_SECTIONS = {
  signature: /SECTION:\s*signature/,
  chronology: /SECTION:\s*chronology/,
  'four-class': /SECTION:\s*four-class/,
  mechanism: /SECTION:\s*mechanism/,
  …
};
…
if (rows[0]?.kind !== 'seal') problems.push('seal is not manifest line 1');
if (args.includes('--budget-check')) {
  const proof = rows.filter(r => r.kind === 'proof' || r.kind === 'proof-outcome');
  if (proof.length > 0) problems.push(`SC3/D-08 conflation: ${proof.length} proof row(s) present in the diagnosis ledger`);
}
```

**Verb dispatch table** (164 driver, lines 3293-3330 — the fixed-vocabulary argv surface; V5 of the security domain forbids ad-hoc argv):

```javascript
async function main() {
  const args = process.argv.slice(2);
  const cmd = args[0];
  if (cmd === 'controls') return cmdControls();
  if (cmd === 'capture' && args[1] === 'ci') return cmdCaptureCI(args.slice(2));
  if (cmd === 'capture' && args.includes('--proof-load')) return cmdCaptureProofLoad(args.slice(1));
  if (cmd === 'selftest' && args[1] === 'classify') return cmdSelftestClassify();
  if (cmd === 'audit' && args[1] === 'capture') return cmdAuditCapture(args.slice(2));
  if (cmd === 'seal-diagnosis') return cmdSealDiagnosis();
  console.error(`usage: driver.mjs {…}`);
  process.exit(2);
}
main().catch(err => { console.error(`FATAL: ${err?.stack ?? err}`); process.exit(1); });
```

> **Reuse-vs-copy decision (A5 in the research assumptions log):** copy-and-reseal, never import the 158 module. `import` drags 158-scoped ledger paths, anchor `91f0fc8f` history and sealed v3.23 evidence paths Phase 165 must not touch.

---

### 2. `diagnostics/d89-preload.mjs` — (preload observer, event-driven / inert-by-gate)

**Analog A:** `164-…/diagnostics/upload-preload.mjs` (newest; gate + model-knob + role discipline)
**Analog B:** `163-…/diagnostics/reader-preload.mjs` (role-tagged reader/writer + `DatabaseSync.prototype.prepare` tap — the seam 165 needs)

**Inert gate + env prefix isolation** (164 upload-preload, lines 47-78 — copy the shape; `GSD_165_*` prefix by rule, never `GSD_156_`/`GSD_164_`):

```javascript
const TRACE = process.env.GSD_164_TRACE === '1';
const OUT = process.env.GSD_164_TRACE_JSONL || null;
const SHAPE = process.env.GSD_164_SHAPE || null;

/* Inert unless explicitly opted in — gate closed means zero side effects. */
if (TRACE && OUT && SHAPE) {
  try {
    setup();
  } catch {
    /* a broken observer must never break the observed attempt */
  }
}
```

**Role detection** (163 reader-preload, lines 51-59 — 165 needs both legs observed: the test worker and the spawned `server.js` child):

```javascript
function roleOf() {
  const a1 = process.argv[1] || '';
  if (a1 === 'server.js' || a1.endsWith('/server.js')) return 'writer';
  if (a1.endsWith('.test.mjs')) return 'reader';
  return 'other'; // the --test runner process — never recorded
}

function setup() {
  const role = roleOf();
  if (role === 'other') return;
  …
}
```

**Buffered emission + exit flush (honesty under SIGKILL)** (163 reader-preload, lines 64-121 — buffering is load-bearing: per-row `appendFileSync` perturbs the race being observed):

```javascript
const buf = [];
const flush = () => { if (buf.length === 0) return; try { fs.appendFileSync(OUT, buf.join('')); buf.length = 0; } catch { counters.dropped += buf.length; buf.length = 0; } };
const emit = row => { counters.recorded += 1; buf.push(`${JSON.stringify(row)}\n`); if (buf.length >= 64) flush(); };
…
process.on('exit', () => {
  try {
    flush();
    fs.appendFileSync(OUT, `${JSON.stringify({ ...base(), event: 'proc-exit', counters })}\n`);
  } catch { /* nothing else to do at exit */ }
});
```

**Observer-never-disturbs-statement tap** (163 reader-preload, lines 294-355 — the exact `DatabaseSync` patch discipline to clone; 165 additionally needs `backup_runs` and `restore_runs.error`, per the discriminator table H-A/H-B):

```javascript
const origPrepare = DatabaseSync.prototype.prepare;
if (typeof origPrepare !== 'function') return;
DatabaseSync.prototype.prepare = function (sql) {
  const stmt = origPrepare.call(this, sql);
  try {
    const t = matchSql(sql);
    if (!t) return stmt;
    for (const op of t.ops) {
      const orig = stmt[op];
      if (typeof orig !== 'function') continue;
      Object.defineProperty(stmt, op, {
        value: function (...args) {
          try {
            const res = orig.apply(this, args);
            record(args, res, null);
            return res;                       // return value passes through unchanged
          } catch (err) {
            counters.errors += 1;
            record(args, undefined, err);
            throw err;                        // receiver AND throw preserved
          }
        },
        writable: true, configurable: true, enumerable: false,
      });
    }
    return stmt;
  } catch {
    return stmt; // observer trouble never disturbs the statement
  }
};
```

**Redaction helpers** (163 reader-preload, lines 37-39 + 136-154 — sha16 digests + allowlisted fields only; never a `DATA_DIR` listing):

```javascript
function sha16(v) {
  return crypto.createHash('sha256').update(String(v)).digest('hex').slice(0, 16);
}
const dOf = v => (v === null || v === undefined ? null : sha16(v));
```

> **Gate wiring is NOT in the preload** — the driver sets it on the child env (164 driver, lines 1182-1186). `NODE_OPTIONS` propagates into the spawned `server.js` because the harness merges `process.env` first (`test/helpers/server.mjs:59`, excerpt in §Shared Patterns). That single fact is why one preload observes both processes.

---

### 3. `diagnostics/capacity.mjs` — (sampler, transform / timestamp-joined)

**Analog A (module shape — pure adapter, no spawn, exported functions):** `164-…/diagnostics/capture-upload.mjs` (lines 1-55)
**Analog B (the measurement code to extend):** `158 diagnostics/driver.mjs:1327-1335`

**Module shape** (capture-upload, lines 1-55 — header states frozen vocabulary + what it never does; the "never a bare boolean" rule applies equally to capacity readings):

```javascript
/* capture-upload.mjs — Phase 164 FLK-06 capture adapter (upload partial-file lifecycle).
 *
 * Attribution code ONLY: it joins real capture events (upload-preload rows +
 * artifact samples) and classifies the upload partial-file lifecycle at the
 * upload seam (uploadBinary, server.js). It never launches processes, never
 * writes to any DATA_DIR, and returns an attribution plus explicit coverage /
 * unknown / right-censored fields — never a bare boolean.
 */
import crypto from 'node:crypto';

export function hashId(v) {
  return v === null || v === undefined ? null
    : crypto.createHash('sha256').update(String(v)).digest('hex').slice(0, 16);
}

export function assertRedacted(row, dataDir = null) {
  const s = JSON.stringify(row);
  if (dataDir && s.includes(dataDir)) throw new Error('redaction violation: absolute DATA_DIR path present …');
  if (UUID_RE.test(s)) throw new Error('redaction violation: raw 36-char id present …');
  return true;
}
```

**Measurement to extend** (158 driver, lines 1327-1335 — the floors; RESEARCH.md §Code Examples adds the fields H-C/H-D need):

```javascript
try {
  const st = fs.statfsSync(os.tmpdir());
  const freeBytes = st.bavail * st.bsize;
  if (freeBytes <= MIN_TMP_FREE_BYTES) problems.push(`tmp-free:${freeBytes}<${MIN_TMP_FREE_BYTES}`);
  if (st.bavail <= MIN_TMP_FREE_INODES) problems.push(`tmp-inodes:${st.bavail}<${MIN_TMP_FREE_INODES}`);
} catch {
  problems.push('tmp-statfs-failed');
}
```

Per-slot extension set (from the research's discriminator table — do not invent more):
`os.tmpdir()`, `process.env.TMPDIR ?? null`, filesystem **type** (`/proc/mounts` / `df -T`; tmpfs ≠ ext4 — RESEARCH.md Pitfall 5 makes a cross-class comparison invalid), `os.cpus().length`, `os.loadavg()`, `/sys/fs/cgroup/cpu.stat` `nr_throttled`/`throttled_usec` when readable, plus `f_files`/`f_ffree` (a raw `bavail` is not comparable across filesystem classes), and the same readings again *after* the slot (delta), each row carrying `wall` so the join is by timestamp.

---

### 4. `diagnostics/driver.test.mjs` — (unit test, fixture-driven)

**Analog:** `test/backup-ftp-parser.test.mjs`

```javascript
/* =====================================================================
   Phase 97 plan 01 — FTP reply-parser golden vectors (97-01, SC-3).

   Offline, ungated, always-on (D-88-18 parity): these tests exercise
   the PURE contract surface of export/ftp.js — no sockets, no env
   gate …
   ===================================================================== */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseReply, createReplyState, parseEpsvPort, … } from '../export/ftp.js';

test('golden vector: multiline 2xx with embedded same-code body line (P2 pin)', () => {
  const r = parseReply('200-Command okay\r\n…');
  assert.equal(r.complete, true);
  …
});
```

**Why this analog and not a `test/*.test.mjs`-rooted file:** `package.json` `scripts.test` is `node --test --test-concurrency=2 --test-timeout=120000 test/*.test.mjs` — a `driver.test.mjs` inside the phase's `diagnostics/` dir is **not** picked up by `npm test`, so it cannot pollute the 3384-test baseline NOR be swept into a watch slot. Invoke it explicitly (RESEARCH.md §Validation Architecture command). Same `node:test` + `node:assert/strict` idiom, same "the fixtures ARE the contract" framing.

**Fixtures the classifier must be pinned against** (RESEARCH.md §Phase Requirements → Test Map): `full`, `degraded`, `sibling (deadlineMs 20000)`, `present-null-row` (must classify `full`, not `invalid`), `predicate-mismatch`, plus a real captured payload from run `47635835842` as an `invalid/degraded` regression pin.

---

### 5. `diagnostics/manifest.json` — (sealed config)

**Analog:** `.planning/milestones/v3.23-phases/158-d-89-wal-dispositions/diagnostics/manifest.json` (318 L)

Key set verified in the frozen file: `protocol`, `anchorSha`, `ancestorSha`, `nodeMinMajor`, `frozenAtUtc`, `sealedByPlan`, `driverSha256`, `reseal`, `recipes`, `watchSlots`, `budgets`, `reopenTriggerD89`, `fixedBar`, `notFixedBar`, `protectedSourceIdentities`, `laneLedgers`.

```json
{
  "protocol": ".planning/milestones/v3.23-phases/154-evidence-intake-proof-protocol/evidence/PROTOCOL.md",
  "anchorSha": "7a6eb2a458c49b6a02018fb645d1b6a8ab9dd046",
  "ancestorSha": "40d7655a",
  "nodeMinMajor": 24,
  "frozenAtUtc": "…",
  "sealedByPlan": "165-01",
  "driverSha256": "…",
  "recipes": { /* exactly the driver's FROZEN_RECIPES — audits refuse drift in either direction */ },
  "watchSlots": [ /* 165 budget: watch slots + 20 proof slots, predeclared, never extended mid-plan */ ],
  "budgets": { … },
  "protectedSourceIdentities": { "test/restore-instance.test.mjs": "<sha256 of `git diff <ANCHOR> -- path`>", … },
  "laneLedgers": { … }   /* 165-scoped paths only — never the v3.23 files */
}
```

> 165 changes three things in this shape: `anchorSha`/`sealedByPlan`/`laneLedgers` are 165-scoped, `recipes` carry the 165 slot shapes (including the full-suite shape), and `protectedSourceIdentities` is recomputed at the 165 anchor. Everything else copies. `pins.json` (164 analog) is the alternative if a clean-tree per-file digest is preferred over diff-based identities — pick ONE and be consistent with `audit anchor`.

---

### 6. `.github/workflows/ci.yml` — add `d89-diagnosis` (CI job, request-response)

**Analog (verbatim template, lines 166-198):**

```yaml
  # 164-03 / D-09: identically instrumented FLK-06 diagnosis run — the SAME
  # preload (NODE_OPTIONS --import) with the GSD_164_ env gate open, the SAME
  # integrity gates, … Dispatch-only: inert on every push/PR/tag trigger.
  # Diagnosis only — never a proof slot (D-08). …
  flk06-diagnosis:
    if: github.event_name == 'workflow_dispatch'
    runs-on: ubuntu-latest
    timeout-minutes: 15
    steps:
      - uses: actions/checkout@v7
        with:
          fetch-depth: 0
      - uses: actions/setup-node@v7
        with:
          node-version-file: .nvmrc
          cache: npm
      - run: npm ci
      - name: Traced FLK-06 diagnosis capture (D-09)
        run: node .planning/phases/164-…/diagnostics/driver.mjs capture ci --out .planning/phases/164-…/evidence/ci-run-report.json
      - name: Upload diagnosis report + raw preload JSONL
        if: always()
        uses: actions/upload-artifact@v7
        with:
          name: flk06-diagnosis-report
          path: |
            .planning/phases/164-…/evidence/ci-run-report.json
            .planning/phases/164-…/evidence/ci-preload.jsonl
          retention-days: 7
          if-no-files-found: warn
```

**Copy invariants:** `if: github.event_name == 'workflow_dispatch'`; `ubuntu-latest`; `timeout-minutes`; `checkout@v7` with `fetch-depth: 0` (the anchor/ancestry checks need history); `setup-node@v7` + `node-version-file: .nvmrc` + `cache: npm`; `npm ci`; one driver step; `upload-artifact@v7` with `if: always()` and an **explicit `path:` allowlist — never `path: .`** (T-164-07). `workflow_dispatch: {}` already exists at `ci.yml:11`, so 165 adds a job, not a trigger.

**Two things the D89 job needs that FLK-06's does not** (both from the research, both cheap):
- a capacity pre-step and post-step (`df -T`, `df -i`, `nproc`, `cat /proc/loadavg`, `cat /sys/fs/cgroup/cpu.stat || true`, `echo "$TMPDIR"`) writing to the same evidence dir the driver joins;
- a shape label (`full-suite` vs `paired`) recorded on every row — RESEARCH.md Pitfall 3 / Open Question 1.

**The `build` job stays byte-identical** (lines 17-30). A verify step must assert that: `git diff --quiet <base> -- .github/workflows/ci.yml` restricted to the build block, or a grep for `npm test` under `build:` — RESEARCH.md §Security Domain "Repudiation" row.

---

### 7. `.github/workflows/d89-proof.yml` — (new, dispatch-only proof matrix)

**Analog A (standalone-workflow idiom):** `.github/workflows/pages.yml`

```yaml
name: pages

on:
  push:
    branches: [main]
  workflow_dispatch:

permissions:
  contents: read
  pages: write
  id-token: write

jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
```

**Analog B (job/step/artifact shape):** the `build` + `flk06-diagnosis` blocks in `ci.yml`.

```yaml
name: d89-proof
on:
  workflow_dispatch: {}        # zero other triggers — inert by construction
permissions:
  contents: read
jobs:
  slot:
    runs-on: ubuntu-latest
    timeout-minutes: 15
    strategy:
      fail-fast: false
      max-parallel: 5
      matrix:
        slot: [1, 2, … 20]
    steps:
      - uses: actions/checkout@v7
      - uses: actions/setup-node@v7
        with: { node-version-file: .nvmrc, cache: npm }
      - run: npm ci
      - run: node .planning/phases/165-…/diagnostics/driver.mjs capture --proof --slot ${{ matrix.slot }}
      - uses: actions/upload-artifact@v7
        if: always()
        with: { name: d89-proof-${{ matrix.slot }}, path: <explicit list>, retention-days: 7, if-no-files-found: warn }
```

**Why a separate file (Pitfall 2, HIGH confidence):** `if: github.event_name == 'workflow_dispatch'` is *inclusive* — a 20-slot matrix inside `ci.yml` would also run `build` + `e2e` + `wiki-fence` + `docker-build` + `flk06-diagnosis` twenty times. Open Question 1/4 leaves the owner choice open at the first plan checkpoint; if the owner prefers `ci.yml`, add a `workflow_dispatch.inputs.lane` choice and gate **both** diagnosis jobs, recording a deviation row for the 164 job's `if:`.

**Action version hygiene:** only the actions already pinned in `ci.yml` (`checkout@v7`, `setup-node@v7`, `upload-artifact@v7`). `pages.yml` still carries `@v4`/`@v3` — do **not** copy those versions; it is the standalone-workflow *shape* that is the analog, not its pins.

---

### 8. `165-DIAGNOSIS.md` — (sealed gate note)

**Analog:** `163-…/163-DIAGNOSIS.md` (204 L; format) + `164-…/164-DIAGNOSIS.md` (mechanism-verdict discipline)

```markdown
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

## GATE status: CLOSED — the fix is NOT yet authorized

**This note is the GATE over plans 163-02 and 163-03.** Per D-08 (strict fail-first
gating), the qualifying `:882` red … must be captured BEFORE any token-model change lands.
```

**Required section markers** (the 164 audit refuses without them — `REQUIRED_SECTIONS` in §1): `signature`, `chronology`, `four-class`, `mechanism`, `non-borrowing`, `leak`, `budget` — as `<!-- SECTION: <name> -->` anchors, plus an explicit `Mechanism verdict: <value>` line (D-10 falsifiability). For 165 the four-class table becomes the **hypothesis/discriminator table** (H-A…H-F from RESEARCH.md), and `non-borrowing` becomes the **D89 ≠ WAL** statement (SC3).

---

### 9. `165-PROOF.md` — (sealed proof record, only if SC4 closes)

**Analog:** `164-…/164-PROOF.md`. Same shape: 20-slot table (slot id, attempt id, `candidateSha`, exit code, named-case-executed assertion, shape label), a single-SHA declaration, and a line-1 proof seal (`sealedKind:"proof"`, verified at `164-EVIDENCE-MANIFEST.jsonl` line 1).

---

### 10. `test/restore-instance.test.mjs` — (FORBIDDEN until the qualifying red exists)

**Analog:** itself — the seam is read, never edited, before the capture.

The protected poll contract, read verbatim this session (`test/restore-instance.test.mjs:490` and `:544-548`):

```javascript
const pollDb = (ro, read, { timeoutMs = 20000, predicate = 'caller-supplied predicate', probeRow = null } = {}) =>
  new Promise((resolve, reject) => {
    …
    const tick = async () => { … setTimeout(tick, 40); };
```

and the three 60 s call sites (`:664-675` is the historical red site):

```javascript
const row = await pollDb(ro2, db => {
  const r = db.get("select * from restore_runs where id = ? and trigger = 'instance'", ok.data.runId) ?? null;
  return r?.snapshot_tag === 'pre_restore' ? r : null;
}, {
  timeoutMs: 60000,
  predicate: "restore_runs row (trigger 'instance') with snapshot_tag === 'pre_restore'",
  probeRow: db => db.get('select * from restore_runs where id = ?', ok.data.runId),
});
```

`audit contract` must report `timeoutMs: 60000` = **3/0** and `setTimeout(tick, 40)` = **1/2** before and after the phase, and `git diff <anchor> -- test/restore-instance.test.mjs` must stay empty. RESEARCH.md Anti-Pattern #1: editing this file to "enrich the bundle" destroys the unchanged-baseline premise and the protected-source identity. The bundle is already sufficient post-`40d7655a`.

**Sibling the diagnosis must discriminate against** — `test/restore-routes.test.mjs:405-441`, `timeoutMs = 20000`, `withDb` per tick. A bundle with `deadlineMs: 20000` is the sibling and must never count toward SC1 (classifier already handles this: `topology: 'sibling'`).

---

### 11. `.github/workflows/d89-ab.yml` — (new, dispatch-only matched A/B venue)

**Analog:** `.github/workflows/d89-proof.yml` (§7) for the standalone `on: workflow_dispatch` idiom, artifact allowlist and observer-free discipline; the `build` job's step composition in `ci.yml:17-31` minus its linting steps for the job body.

```yaml
on:
  workflow_dispatch:
    inputs:
      arm:
        type: choice
        options: [before, after]
        required: true
```

**Copy invariants:** `permissions: contents: read`; one job `ab` on `ubuntu-latest` with `timeout-minutes: 25`; `checkout@v7` with `fetch-depth: 0` (the arms are joined by SHAs); `setup-node@v7` + `node-version-file: .nvmrc` + `cache: npm`; `npm ci`; **no** `npm run lint` and **no** `npm run format:check` (both arms omit them identically — that omission is what lets the suite run and is recorded in `stepCompositionDigest`); `npm test`; `upload-artifact@v7` with `if: always()` and an explicit two-file `path:` list (step log + TAP summary), never `.`.

**What makes it different from a diagnosis job:** zero observer — no `NODE_OPTIONS`, no `GSD_165_*`, no preload, no driver step. This is a behaviour contrast on shipped bytes. `audit ab --require-ab-workflow-inert --require-ab-observer-free` parses the file and fails on any extra trigger or any observer token.

**Disclosure precondition:** an `allowlist-deviation` row naming this file plus a `gate-prerequisite` row (the ordinary `build` job cannot reach `npm test` at HEAD because `npm run lint` fails on `.planning/**`) must exist in the ledger BEFORE the file is created (165-03 Task 3).

---

## Shared Patterns

### Protected sources + exact-SHA attestation
**Source:** `158 diagnostics/driver.mjs:184-207, 766-795`
**Apply to:** `diagnostics/driver.mjs` (`audit contract`, `audit anchor`, `qualify --stage guards`) and every plan's verify step.

`PROTECTED_PATHS = ['db-adapter.mjs','server.js','test/restore-instance.test.mjs','test/restore-routes.test.mjs','test/wal-visibility-trace.test.mjs','test/group-mappings-api.test.mjs','test/helpers/server.mjs','test/backup-scheduler.test.mjs','test/backup-routes.test.mjs','package.json','package-lock.json']` (158 list, verbatim — 165 should carry the same list unchanged, since the phase's claim is "zero product bytes changed").

Identity = `sha256(git diff <ANCHOR> -- <path>)`. Byte-identical ⇒ `e3b0c442…`.

### Append-only ledger with intent-before-invocation
**Source:** `164 diagnostics/driver.mjs:113-138` (primitives) + `164-03-PLAN.md:112` (the row contract)
**Apply to:** `d89-attempts.jsonl` (every slot), `qualification.jsonl` (every `qualify` call), `165-EVIDENCE-MANIFEST.jsonl` (seals only).

Row kinds to keep distinct: `intent` → `outcome-raw` → `watch-outcome`/`import-ci` (classification last, never first); `allowlist-deviation`; `budget-declaration`; `seal` (`sealedKind: diagnosis|amendment|proof`). A corrupt line is fatal — never repaired. A 165 ledger must **never** append to `.planning/milestones/v3.23-phases/158-…/evidence/*` (Pitfall 8).

### Redaction guard applied to every persisted row
**Source:** `164 diagnostics/capture-upload.mjs:35-55`
**Apply to:** preload rows, driver rows, seal rows, CI artifacts.

`hashId()` (sha16) for every id, `assertRedacted(row, dataDir)` before any durable write or artifact upload; DSNs env-only and never printed (161-04 precedent: grep-verify absence from harness + artifacts); artifact `path:` is an explicit file list, never `.`.

### Observer wiring through the harness env
**Source:** `test/helpers/server.mjs:59` (verbatim) — this is *why* one preload sees both processes:

```javascript
const finalEnv = { ...process.env, ...BASE_ENV, PORT: String(boundPort), DATA_DIR: dir, ...env, DB_PATH: path.join(dir, 'projects.db') };
```

and the log accessor the driver reads server-side failures from (line 124): `output: () => output,`.

Set `NODE_OPTIONS=--import <preload>`, `GSD_165_TRACE=1`, `GSD_165_TRACE_JSONL=<scratch>/events-preload.jsonl`, `GSD_165_SHAPE=<shape>` on the slot process (164 driver, lines 1182-1186) — the child inherits all four.

### Fail-first gate ordering (unchanged from 161/163/164)
1. `controls` (spawn-free negative fixtures — each must FAIL its gate) → 2. watch slots (CI dispatch, whole-suite shape) → 3. `qualify --stage red` → 4. `seal-diagnosis` → 5. correction (CI/TMPDIR only) → 6. `qualify --stage green` → 7. 20 proof slots **diagnosis observer absent** → 8. `qualify --stage proof` + `--stage guards`.

The diagnosis job is **never** a proof slot (164 D-08); proof slots run on shipped bytes with no observer attached.

### Plan / repo hygiene for `.planning/` diagnostics (verified this session)
- `.prettierignore:5` ignores `.planning` → new diagnostics `.mjs` are **not** run through `npm run format:check`.
- `eslint.config.js` lints `**/*.js` plus an explicit `files` list (`test/**/*.mjs`, `scripts/**/*.mjs`, `export/**/*.js`, …) that does **not** include `.planning/**` → new diagnostics `.mjs` are **not** linted by `npm run lint`.
- Consequence: the 156/163/164 house style (single quotes, 120-col, hand-aligned) is fine and will not break CI — but `npm run lint` / `npm run format:check` in the `build` job also give **zero** coverage of the new driver. Verify diagnostics files by running them (`selftest`, `driver.test.mjs`), not by trusting lint.

---

## No Analog Found

| File | Role | Data Flow | Reason / what to do |
|---|---|---|---|
| `diagnostics/capacity.mjs` | diagnostics sampler | transform / timestamp join | No dedicated capacity module exists in-repo; the measurement code lives inline in the 158 driver's `audit-preflight` and the *module* shape comes from `capture-upload.mjs`. Compose from those two; do **not** invent a new schema — the fields are enumerated in RESEARCH.md §Code Examples. |
| `.github/workflows/d89-proof.yml` | CI workflow (matrix) | batch | No matrix workflow exists in the repo. Shape from `pages.yml` (standalone `on: workflow_dispatch`) + the job block from `ci.yml`; the matrix is standard Actions (`strategy.matrix.slot`, `fail-fast: false`). |
| `diagnostics/driver.test.mjs` | unit test | pure assertions | No diagnostics-side test exists (all three prior phases tested via `selftest`/`controls` verbs inside the driver). `test/backup-ftp-parser.test.mjs` supplies the idiom; if the planner prefers, the same fixtures can ride a `selftest classify` verb instead — but the research's Wave 0 gap names the test file, and a file-level test is the cheaper defence against a misgraded SC1. |

---

## Metadata

**Analog search scope:** `.planning/phases/{161,163,164}*/`, `.planning/milestones/v3.23-phases/158-d-89-wal-dispositions/diagnostics/`, `.github/workflows/`, `test/` (227 `*.test.mjs` enumerated; closest role-match selected), `test/helpers/`, `export/` (read-only seam context), repo-root config (`package.json`, `eslint.config.js`, `.prettierignore`).
**Files scanned this session:** 18 read in full or in targeted ranges; all named analogs `git ls-files --error-unmatch` = TRACKED.
**Pattern extraction date:** 2026-12-08