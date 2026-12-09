# Phase 167: Integrated Qualification & Ledger Closure — Pattern Map

**Mapped:** 2026-12-09
**Files analyzed:** 30 (6 new tooling modules, 2 tests + fixtures, 1 new test helper, 3 config/build surfaces, 8 lint-batch targets, 5 carry-list/test surfaces, 5 evidence artifacts, 3 planning docs)
**Analogs found:** 28 exact or role-match / 30 (2 partial — see `## No Exact Analog Found`)

> **Placement rule carried from 167-RESEARCH.md (hard):** all new `.mjs` tooling lives under
> `scripts/` because `eslint.config.js:27` already grants `scripts/**/*.mjs` Node globals. New
> `.mjs` under `.planning/` would re-create the 100 `no-undef` errors this phase is closing.
> Evidence/docs stay under `.planning/phases/167-*/` (prettier-ignored, so `format:check` cannot trip
> on them — `.prettierignore` verified to exclude `.planning`).

---

## File Classification

| New / Modified File | Role | Data Flow | Closest Analog | Match Quality |
|---|---|---|---|---|
| `scripts/qualify.mjs` (new) | cli / entry | request-response (verb dispatch) | `.planning/phases/165-d89-01-ci-restore-readiness/diagnostics/driver.mjs` (`main()` dispatch, :2467-2504) | role-match |
| `scripts/qualify/seal-candidate.mjs` (new) | utility / writer | file-I/O, one-shot write | `scripts/copy-sqlite-to-pg.mjs` (CLI + refuse-gate + exit codes) | role-match |
| `scripts/qualify/proof-gate.mjs` (new) | validator | batch / transform | `.planning/phases/164-.../diagnostics/driver.mjs` `cmdAuditProof` (:3142-3233) | exact (logic), role-match (fresh module) |
| `scripts/qualify/gate.mjs` (new) | validator | batch / transform | 159-LEDGER `## Integrated qualification (159-02)` gate block + `gate` row shape (161 manifest) | partial |
| `scripts/qualify/pg-contrast.mjs` (new) | script | file-I/O + request-response (PG) | `scripts/copy-sqlite-to-pg.mjs` (pg `Pool`, DSN-never-printed, argv spawn rules) | role-match |
| `scripts/qualify/lane-runner.mjs` (new) | executor | file-I/O + subprocess streaming | `.planning/phases/163-.../diagnostics/driver.mjs` `spawnAttempt` (:189-229) + 164 `:706-726` | role-match |
| `test/qualify-tooling.test.mjs` (new) | test | unit + fixture-driven | `test/pass-token.test.mjs` + `test/copy-sqlite-to-pg.test.mjs` | role-match |
| `test/fixtures/qualify/*.jsonl` (new) | fixture data | append-only rows | 163/164 `evidence/proof-attempts.jsonl` row shapes | exact (schema) |
| `test/helpers/fake-smtp.mjs` (new, MN-04) | utility / test helper | in-process server | `test/notif-email-link.test.mjs:170-208` (canonical copy) + `test/helpers/mock-smb-server.mjs` (helper-module shape) | exact |
| `eslint.config.js` (modify) | config | — | its own existing `test/**/*.mjs` block (:34-45) | exact |
| `package.json` (modify) | config | — | its own `scripts` map | exact |
| `.planning/phases/16{2,3,4,5}*/diagnostics/*.mjs` (modify, 8 sites) | utility | — | `eslint.config.js` + v3.23 `node:`-import precedent (unused only where needed) | role-match |
| `test/compose-config.test.mjs` (modify, MN-01) | test | parse + config | its own line-parse block (:26-36) | exact |
| `test/pass-token.test.mjs` (modify, MN-02) | test | unit + source-scrape | its own source-scrape test (:40-53) | exact |
| 9 × `test/*.test.mjs` (modify, MN-04 import swap) | test | — | `test/notif-email-link.test.mjs` | exact |
| `docs/DEPLOY.md` (modify, MN-06/MN-07) | docs | — | its own §10 block (:1201-1239) + §Configure SMTP (:1016-1021) | exact |
| `CHANGELOG.md`, `export/restore.js`, `test/dependencies.test.mjs`, `test/restore-overwrite.test.mjs`, `test/upload.test.mjs` (modify, prettier) | mixed | — | `npx prettier --write` — no hand pattern | exact (mechanical) |
| `.planning/phases/167-.../167-DISPOSITION-LEDGER.md` (new) | docs / ledger | append-only record | `.planning/milestones/v3.23-phases/159-.../159-LEDGER.md` | exact |
| `.planning/phases/167-.../evidence/167-SEAL.json` (new) | artifact | one-shot write | 161 manifest `seal` row + 164 `pins.json` candidate block | role-match |
| `.planning/phases/167-.../evidence/167-EVIDENCE-MANIFEST.jsonl` (new) | artifact | append-only JSONL | 161 `161-EVIDENCE-MANIFEST.jsonl` | exact |
| `.planning/phases/167-.../evidence/sc1-audit.md` (new) | docs / report | transform | 159-LEDGER `Attempt receipt` table + 164 proof-audit problem list | role-match |
| `.planning/phases/167-.../167-GATE.md` (new) | docs / receipt | transform | 159-LEDGER `## Integrated qualification (159-02)` | exact |
| `.planning/REQUIREMENTS.md` (modify, D-03/D-05) | docs | — | its own QUAL-01/FLAKE-01/ENV-01 rows (:9,15,32-33,52,55,63-64) | exact |
| `.planning/ROADMAP.md` (modify, D-03) | docs | — | its own Phase 162/167 blocks | exact |
| `.planning/MILESTONES.md` (modify, D-03) | docs | — | its own v3.23 section header row | exact |

---

## Pattern Assignments

### `scripts/qualify.mjs` — entry CLI (cli, request-response)

**Analog:** `.planning/phases/165-d89-01-ci-restore-readiness/diagnostics/driver.mjs` (`main()`, :2467-2504)

**Fixed-argv dispatch + import-safe guard** (:2467-2504):
```js
async function main() {
  const args = process.argv.slice(2);
  const cmd = args[0];
  if (cmd === 'qualify') return cmdQualify(args.slice(1));
  if (cmd === 'audit' && args[1] === 'proof') return cmdAuditProof(args.slice(2));
  /* … */
  console.error('usage: driver.mjs {reseal-manifest|…|qualify|audit …|record}');
  process.exit(2);
}

/* Import-safe: driver.test.mjs imports this module … main() only runs on direct invocation. */
const invokedDirectly = Boolean(process.argv[1]) && pathToFileURL(process.argv[1]).href === import.meta.url;
if (invokedDirectly) {
  main().catch(err => { console.error(`FATAL: ${err?.stack ?? err}`); process.exit(1); });
}
```

**Why this shape for 167:** the tooling must be importable by `test/qualify-tooling.test.mjs`
(unit-test the gate without spawning), and every ad-hoc argv form must be refused (V5 in the
Security Domain: *"ad-hoc argv refused"*). Copy the `invokedDirectly` guard verbatim.

**Entry contract to add (from RESEARCH `Recommended Project Structure`):**
```
npm run qualify -- --stage proof|gate
npm run qualify -- --verify-ledger
npm run qualify -- --audit-redaction
```
Add the alias in `package.json` `scripts` — same shape as `"lint": "eslint ."`, `"test": "node --test …"`:
```json
"qualify": "node scripts/qualify.mjs",
```

---

### `scripts/qualify/seal-candidate.mjs` — one-shot candidate record (utility, file-I/O)

**Analog:** `scripts/copy-sqlite-to-pg.mjs` (:1-90) for CLI ceremony + the 164 candidate-block
refusal semantics (:216-227) for the write-once rule.

**CLI ceremony — header block, REPO_ROOT, usage(code), env validation, exit codes** (:31-90):
```js
#!/usr/bin/env node
/* =====================================================================
   scripts: qualify/seal-candidate — write-once candidate record (D-07).
   … one paragraph: what it writes, what it refuses.
   ===================================================================== */
import fs from 'node:fs';
import path from 'node:path';
import url from 'node:url';

const REPO_ROOT = path.resolve(path.dirname(url.fileURLToPath(import.meta.url)), '..');

function usage(code) {
  console.error(`usage: node scripts/qualify/seal-candidate.mjs

<what it does, step by step>`);
  process.exit(code);
}

const [arg] = process.argv.slice(2);
if (!arg) usage(1);
```

**Write-once refusal (the anti-pattern 164's review caught)** — 164 driver `pinsCheck` refuses a
candidate block that no longer matches, and the block's own `sealedBy` text says
`written once, never silently rewritten` (`.planning/phases/164-…/diagnostics/pins.json`). 167's
seal must refuse a **second** write by the same rule:
```js
const SEAL_PATH = path.join(PHASE_DIR, 'evidence', '167-SEAL.json');
if (fs.existsSync(SEAL_PATH)) {
  console.error('seal-candidate: 167-SEAL.json already exists — the seal is one-shot, refusing (D-07/P2)');
  process.exit(1);
}
// … write atomically: write tmp, then fs.renameSync
```

**What the record must pin (RESEARCH P2 + `Recommended Project Structure`):** full SHA, tree SHA,
sha256 of every executed input (`server.js`, `db-adapter.mjs`, `export/restore.js`,
`test/restore-overwrite.test.mjs`, `test/upload.test.mjs`, the 164 `upload-preload.mjs`, the lane
harnesses), node/platform, wall clock. Digest helper — copy exactly from 165 driver (:221-237):
```js
const sha256 = v => crypto.createHash('sha256').update(v).digest('hex');
const stableJson = v => {
  if (Array.isArray(v)) return `[${v.map(stableJson).join(',')}]`;
  if (v && typeof v === 'object') {
    return `{${Object.keys(v).sort().map(k => `${JSON.stringify(k)}:${stableJson(v[k])}`).join(',')}}`;
  }
  return JSON.stringify(v);
};
function fileDigest(p) {
  try { return sha256(fs.readFileSync(p)); } catch { return null; }
}
```

**Post-seal drift check to emit as a runnable step** (161/159 precedent, RESEARCH P2/Pitfall 2):
```js
const drift = spawnSync('git', ['diff', '--exit-code', sealSha, 'HEAD', '--', '.', ':!.planning'], { cwd: REPO_ROOT });
// exit 0 required; `.planning` excluded — plans/ledger are the only allowed post-seal change
```

---

### `scripts/qualify/proof-gate.mjs` — 20/20 aggregate (validator, batch/transform)

**Analog:** 164 driver `cmdAuditProof` (:3142-3233) — already encodes **every** SC1 acceptance bar.

**Acceptance bar list (copy the semantics, not the file)** (:3142-3233):
```js
/*   --require-20-first-attempt    exactly 20 proof-outcome slots, each attempt 1, slots 1..20 once
 *   --require-no-retries          no replacement/retry markers, cap is the predeclared 20
 *   --require-selector-verified   pinned selector + selector-verified TAP + attest block
 *   --require-tap-single-case     every slot TAP is exactly tests 1 / pass 1 / fail 0
 *   --require-load-liveness       the load row is present and green
 *   --require-ledger-separation   no cross-budget rows (P5)
 */
function cmdAuditProof(args) {
  const problems = [];
  const { rows, corruptLine } = readProof();
  if (corruptLine) problems.push('proof-attempts.jsonl has a corrupt line');
  const outcomes = rows.filter(r => r.kind === 'proof-outcome');
  …
  if (args.includes('--require-20-first-attempt')) {
    if (outcomes.length !== PROOF_CAP) problems.push(`expected exactly ${PROOF_CAP} proof slots, found ${outcomes.length}`);
    const slots = outcomes.map(r => r.slot).sort((a, b) => a - b);
    if (slots.join(',') !== Array.from({ length: PROOF_CAP }, (_, i) => i + 1).join(',')) {
      problems.push(`slot numbers are not exactly 1..${PROOF_CAP}: [${slots}]`);
    }
    for (const r of outcomes) if (r.attempt !== 1) problems.push(`${r.attemptId}: attempt ${r.attempt} — only first attempts count (P2)`);
  }
  …
  if (problems.length) {
    console.error(`PROOF_AUDIT_REFUSED:\n  - ${problems.join('\n  - ')}`);
    process.exit(1);
  }
  console.log(`PROOF_AUDIT_OK ${outcomes.length}/${PROOF_CAP} …`);
  process.exit(0);
}
```

**167 difference (Finding F): four heterogeneous row vocabularies, one uniform verdict.** The
module must read each lane with its own field map and normalize to one tuple
`(lane, cohort, candidateSha, slot, attempt, exitCode, tap, selectorVerified, rawSha256)`:

| Lane | Carrier | Read these fields |
|---|---|---|
| WAL-02 | 161 `161-EVIDENCE-MANIFEST.jsonl` | `kind:"proof"`, `batch`, `attempt`, `exitCode`, `stdoutSha256`, `artifact`, `classification`, `operands{identityComplete,fresh,writer,held.afterTxEnd}` |
| FLK-04 | 163 `evidence/proof-attempts.jsonl` | `kind:"outcome"`, `attemptId`, `slotKind`, `slotConsumed`, `exit.code`, `tap.summary`, `tap.matched`, `countsToward` |
| FLK-06 | 164 **or 167** `proof-attempts.jsonl` | `kind:"proof-outcome"`, `slot`, `attempt`, `selector`, `exitCode`, `tap`, `instrumented`, `fixContractOrderHolds`, `attest{…}` |
| D89-01 | 165 `evidence/*` | audit-only: sealed honest negative + `recapture-*` rows (never proof slots) |

**Aggregate rule (RESEARCH Pitfall 6 / D-18):** one cohort label per batch, separate denominators,
every aggregate keyed by `(lane, cohort, candidateSha)` — never sum 167's 20 into 164's 20.

**Anti-pattern (don't hand-roll):** do **not** write a new TAP grep; reuse the harnesses' own
`tapSingleCase`/`requireNamedCase` semantics (`tap.tests===1 && pass===1 && fail===0 && skipped===0`).

---

### `scripts/qualify/gate.mjs` — ordinary-gate assertion (validator, batch/transform)

**Analog (partial):** 159-LEDGER `## Integrated qualification (159-02)` gate block (verified live
figures table) + the 161 `gate` row shape. There is **no** existing script that *computes* the
gate assertion — this is the one genuinely new validator. Follow the `problems[] → exit 1` shape
from 164's audit (above) and the row shape below.

**Gate row 167 must emit (verbatim key set from the 161 gate row):**
```json
{"kind":"gate","engine":"sqlite","version":"node v24.21.0 / sqlite 3.53.4","machine":"local",
 "cohort":"ordinary-gate","candidateSha":"<sealed sha>","tests":3426,"pass":3392,"fail":0,"skip":34,
 "exitCode":0,"digest":"<skip multiset digest>","d06Attestation":"EMPTY",
 "hygiene":{"lint":"exit 0","formatCheck":"exit 0","build":"exit 0 (incl. prebuild i18n-scan)"}}
```
167 adds `skipMultisetDigest`, `allowance`, `refrozen:{tests,pass,skip}` (RESEARCH Code Examples).

**Skip-multiset method (verified, reproduces the sealed digest byte-for-byte):**
```bash
npm test 2>&1 | grep '# SKIP' | sed -E 's/^﹣ //; s/ \([0-9.]+ms\) # SKIP$//' | LC_ALL=C sort \
  | tee /tmp/167-skip.txt | sha256sum
# sealed comparison base (tracked): .planning/phases/160-…/evidence/skip-reference/skip-multiset-33.txt
#   LC_ALL=C sort → d5dc5eee… ; live 34-name set at HEAD 598c9152 → 7b68e6aa…
diff <(LC_ALL=C sort .planning/phases/160-…/evidence/skip-reference/skip-multiset-33.txt) /tmp/167-skip.txt
# expect exactly -1 (89-02 pg matrix cell) +2 (163-05 CR-01 / WR-03-CR-01 cells)
```
**D-06 correctness note (Finding D / Open Question 4):** the allowance is a **substitution**
(−1 retired cell, +2 added cells), not `frozen ∪ one environmental skip`. The gate must name all
three and stop if any *other* delta appears (Assumption A5).

**D-06 attestation EMPTY:** separate claim from the multiset — assert the flake-signature section
has zero rows (159-LEDGER `## New flake signatures observed during v3.23 (D-06)` → `**EMPTY**`).

---

### `scripts/qualify/pg-contrast.mjs` — dual-engine batch (script, PG + file-I/O)

**Analog:** `scripts/copy-sqlite-to-pg.mjs` (:86-124, :189-198) for connection + secret discipline.

**DSN env-only, never printed** (:86-90, :189-198):
```js
const dbUrl = process.env.POSTGRES_TEST_URL;   // 167: never a literal, never a CLI arg
if (!dbUrl) {
  console.error('qualify/pg-contrast: POSTGRES_TEST_URL unset — recording not-exercisable (D-08)');
  process.exit(0); // or emit a `not-exercisable` row — never a silent close
}
/* … completion summary carries table names / counts only. NEVER print DB_URL or a connection detail. */
```

**Connection + teardown** (:113-124, :206-210): `new Pool({ connectionString, max: 2 })`, `client.release()`
before `pool.end()`. Reuse 161's approved vehicle: Docker `postgres:17-alpine`
(image already local; `postgres:18-alpine` also present). 165 declared `budgets.pgContrastRuns: 6`
(`165/diagnostics/driver.mjs:126`) — predeclare the 167 table in the ledger before the first launch.

**Redaction guard (Truth 31 / 165 `assertRedacted` idiom; 165 driver :275-289):**
```js
function assertRedacted(row) {
  const s = JSON.stringify(row);
  const raw = s.match(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/gi);
  if (raw) throw new Error('redaction violation: raw 36-char id present in a durable row');
  if (/postgres(?:ql)?:\/\/\S+:\S+@/.test(s)) throw new Error('redaction violation: DSN present in a durable row');
  return true;
}
```
Run it over **every** artifact + stdout **before** sealing; the recipes already carry
`<env-secret>` placeholders (161 proof rows). Spawn with argv arrays only — no shell strings.

**D-08 honest-close rule:** cannot run → row `{kind:'contrast', status:'not-exercisable', reason}` —
never a silent close (165's explicit instruction).

---

### `scripts/qualify/lane-runner.mjs` — requalification executor (executor, subprocess)

**Analog:** 163 driver `exactArgv` + `spawnAttempt` (:189-229) and 164's preload spawn (:706-726).

**Argv-array spawn + raw-log capture (163 :189-229):**
```js
function exactArgv(caseName) {
  const pattern = `^${caseName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`;
  return ['node', '--test', '--test-concurrency=2', '--test-timeout=120000', '--test-reporter=tap',
          `--test-name-pattern=${pattern}`, TEST_FILE];
}

function spawnAttempt({ argv, rawDir, label = 'attempt', traced = false, timeoutMs = 240_000 }) {
  const env = { ...process.env };
  delete env.GSD_156_TRACE; /* … clear lane env for the gate … */
  if (traced) env.NODE_OPTIONS = `--import ${PRELOAD_PATH}`;
  const stdoutFile = path.join(rawDir, `${label}-stdout.tap`);
  const stderrFile = path.join(rawDir, `${label}-stderr.log`);
  const child = spawn(argv[0] === 'node' ? process.execPath : argv[0], argv.slice(1), {
    cwd: REPO_ROOT, env,
    stdio: ['ignore', fs.openSync(stdoutFile, 'w'), fs.openSync(stderrFile, 'w')],
  });
  /* timer → SIGKILL; resolve { code, signal, startedWall, endedWall, durationMs, stdoutFile, stderrFile } */
}
```
`spawn(argv[0] === 'node' ? process.execPath : argv[0], argv.slice(1), …)` — never a shell string
(Security Domain V5 / Elevation-of-privilege row).

**FLK-06 vehicle (Finding C — the key design decision):** 164's `pinsCheck()` refuses at the 167
candidate because the candidate block pins `server.js` at `b9104722…` and the tree is `046a8d62…`.
Therefore the 167 runner **owns** the slot execution using the identical instrumentation vehicle
(164 :721):
```js
const childEnv = {
  /* lane-scoped env only — never the gate's */
  NODE_OPTIONS: `--import ${path.join(PHASE_164_DIR, 'diagnostics', 'upload-preload.mjs')}`,
  GSD_164_TRACE: '1', GSD_164_TRACE_JSONL: preloadOut, GSD_164_SHAPE: shape,
};
spawn(process.execPath, ['--test', '--test-name-pattern=uploadTooLarge 413', 'test/upload.test.mjs'], …)
```
Record: `attempt:1`, TAP `tests 1 / pass 1 / fail 0`, preload digest, tree digest, raw log sha256,
`instrumented:true`, cohort `167 requalification` (never merged into 164's 20 — Pitfall 4/6), and
**run `driver.mjs selftest preload` after any preload edit** to prove instrumentation semantics are
unchanged.

**WAL-02 is a recipe replay, not a driver call** (no `161-*/diagnostics/`): ambient env prefix from
the proof rows, e.g.
```bash
GSD_WAL_TRACE=1 GSD_WAL_TRACE_RUNS=1 GSD_WAL_TRACE_HELD_MODE=tx GSD_WAL_TRACE_HOLD_MS=0 \
GSD_WAL_TRACE_OUT=<fresh-abs-path> node --test test/wal-visibility-trace.test.mjs
# PG variant adds GSD_WAL_TRACE_BACKEND=pg GSD_WAL_TRACE_PG_URL=<env-secret>
```
4 cohorts × 20 (SQLite/WAL-SEQ, SQLite/WAL-PAIR, PG/WAL-SEQ, PG/WAL-PAIR — distinct `batch` values
in the 161 manifest).

**FLK-04:** either drive 163's own driver (permitted — `baselineIntegrityProof()` re-records
`productSha256` without pin equality) or reproduce `exactArgv(CASE_LOCK)` so all four lanes emit
one uniform row shape.

---

## Shared Patterns

### Append-only JSONL ledger with kind allowlist + redaction
**Source:** `.planning/phases/165-d89-01-ci-restore-readiness/diagnostics/driver.mjs` (:197-289)
**Apply to:** `167-EVIDENCE-MANIFEST.jsonl`, `seal-candidate.mjs`, `retire.mjs`, `proof-gate.mjs`, `gate.mjs`

```js
/* One rule, no ambiguity: a row kind written to the wrong file is a repudiation fault. */
const LEDGER_KINDS = {
  [ATTEMPTS]: new Set(['intent', 'outcome-raw', /* … */ 'contrast', 'budget-exhausted', 'launch-refused']),
  [QUALIFICATION]: new Set(['fix-green', 'proof-slot', 'qualify-verdict']),
  [EVIDENCE_MANIFEST]: new Set(['seal']),
};

function appendRow(file, row) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.appendFileSync(file, `${JSON.stringify(row)}\n`);
}
function assertKnownKind(file, kind) {
  const allowed = LEDGER_KINDS[file];
  if (!allowed) throw new Error(`unknown ledger ${file}`);
  if (!allowed.has(kind)) {
    throw new Error(`row kind ${JSON.stringify(kind)} is not allowlisted for ${path.basename(file)} (wrong-file writes are a repudiation fault)`);
  }
}
function appendLedger(file, row) { assertKnownKind(file, row.kind); assertRedacted(row); appendRow(file, row); }
```
**Apply to 167:** define a **167-local** `LEDGER_KINDS` (do not import 165's — its allowlist is
sealed and rejects foreign kinds; Pitfall 5). Add 167-native kinds, e.g.
`seal, proof-slot, gate, retirement, receipt, contrast, sc1-audit, hygiene`.

### Artifact path safety (no absolute / `..` in `artifact`)
**Source:** Security Domain threat row (`Path traversal in an evidence artifact field`)
**Apply to:** every writer/reader that hashes an `artifact` path
```js
const abs = path.resolve(PHASE_DIR, row.artifact);
if (path.isAbsolute(row.artifact) || !abs.startsWith(PHASE_DIR + path.sep)) {
  throw new Error(`artifact path escapes the phase dir: ${row.artifact}`);
}
```

### Ephemeral per-slot raw logs + sha256 retention
**Source:** 163/164 proof rows (`stdoutFile`/`stderrFile`, `rawTail`, `stdoutSha256`)
**Apply to:** `lane-runner.mjs`, `proof/<lane>/<slot>/`
```js
fs.mkdirSync(path.join(rawDir), { recursive: true });
/* spawn writes <label>-stdout.tap and <label>-stderr.log directly */
row.stdoutSha256 = fileDigest(stdoutFile);
row.tap = parseTapSummary(fs.readFileSync(stdoutFile, 'utf8')); // {tests,pass,fail,skipped,cancelled}
```

### Pre-edit SHA pin + seal-digest grep (D-09 guard)
**Source:** `166-01-PLAN.md` D-02 recipe; RESEARCH Code Examples
**Apply to:** the lint batch (`scripts`/`diagnostics` edits), and the prettier pass on proof inputs

```bash
# 1. pin pre-edit identity of every file the batch will touch
for f in .planning/phases/16{2,3,4,5}*/diagnostics/*.mjs; do printf '%s %s\n' "$f" "$(sha256sum "$f" | cut -d' ' -f1)"; done > /tmp/167-pre-edit-pin.txt
# 2. fail if any target is byte-attested by a live seal
grep -rl "driverSha256\|captureSha256\|auditSha256\|uploadBinaryRegionSha256\|launchModuleSha256" \
  .planning/phases/16*/ .planning/milestones/v3.23-phases/*/evidence/ \
  | xargs -r grep -o '"\(driver\|capture\|audit\)Sha256"[^,}]*'
# 3. after the batch, receipt both pins in the 167 ledger
```
Every grep must live in a runnable `<verify>`, not prose (166-PLAN-VERIFICATION W-4).

### Test patterns — three shapes to copy

**(a) Unit + source-scrape** — `test/pass-token.test.mjs` (:12-61): behavioural asserts plus a
static guard that reads the source and pins the shape:
```js
test('every server.js passTokenOk call site carries an env-existence precheck (MJ-01)', () => {
  const src = fs.readFileSync(new URL('../server.js', import.meta.url), 'utf8');
  const sites = src.split('\n').map((line, i) => [i + 1, line])
    .filter(([, line]) => line.includes('passTokenOk(') && !line.trim().startsWith('//'));
  assert.ok(sites.length >= 5, `expected the internal pass routes to call passTokenOk — found only ${sites.length} call site(s)`);
  for (const [ln, line] of sites) {
    assert.ok(/!\s*process\.env\.[A-Z_]+\s*\|\|/.test(line), `server.js:${ln} calls passTokenOk without the "unset env fails first" precheck`);
  }
});
```
This is also the **MN-02 fix shape**: a structural assertion that fails against a plain `===`
compare (e.g. `assert.match(readFileSync('pass-token.mjs','utf8'), /timingSafeEqual/)` plus a
1-byte-vs-4KB case — 166-REVIEW MN-02 suggestion :280-284).

**(b) CLI-as-contract** — `test/copy-sqlite-to-pg.test.mjs` (:1-60): the child process **is** the unit
under test; gated tests use `const maybe = PG_URL ? test : test.skip;`.
```js
function runCopy(dbPath, env = {}) {
  return new Promise(resolve => {
    const finalEnv = { ...process.env, DB_URL: PG_URL, ...env };
    for (const key of Object.keys(finalEnv)) if (finalEnv[key] === undefined) delete finalEnv[key];
    const child = spawn(process.execPath, [path.join(ROOT, 'scripts', 'copy-sqlite-to-pg.mjs'), dbPath], {
      env: finalEnv, stdio: ['ignore', 'pipe', 'pipe'],
    });
    /* collect stdout/stderr, resolve { code, stdout, stderr } */
  });
}
```
Use for `test/qualify-tooling.test.mjs`'s "second `seal-candidate` exits non-zero, pins unchanged".

**(c) Named skip, never a silent pass** — `test/compose-config.test.mjs` (:47-59):
```js
try { await execFileAsync('docker', ['compose', 'config', '--quiet'], { env, cwd: … }); }
catch (err) { if (err.code === 'ENOENT') { t.skip('docker compose unavailable'); return; } throw err; }
```

**(d) Fixtures as negative evidence** — `test/fixtures/qualify/{nineteen-of-twenty,retry-marker,two-case-tap,foreign-kind}.jsonl`
must be built from the **real** row shapes (copy keys verbatim from 163/164 outcomes), because a
proof gate that only ever sees green is untested:
```json
{"kind":"proof-outcome","attemptId":"fixture-1","slot":1,"attempt":1,"slotConsumed":true,
 "exitCode":0,"tap":{"tests":1,"pass":1,"fail":0,"skipped":0,"cancelled":0},
 "selector":"uploadTooLarge 413","rawTail":"# tests 1\n# pass 1\n# fail 0"}
```
`retry-marker.jsonl` → include `"replaced":true` or `"attempt":2`; `two-case-tap.jsonl` → `tests:2`;
`nineteen-of-twenty.jsonl` → 19 outcome rows; `foreign-kind.jsonl` → a kind outside 167's allowlist.

---

## Per-File Assignments — config, carry-list, docs

### `eslint.config.js` (config) — **owner checkpoint Q1 first**

**Analog:** its own `test/**/*.mjs` block (:34-45). Add a sibling block, mirroring the shape, for
`.planning/**/*.mjs` — **globals declaration + rule config, not `ignores`, not a rule turned off**
(D-09 authority: *"Any file found byte-sealed by a live seal is excluded from the fix batch and
recorded honestly instead"*).

```js
{
  /* Phase 167 (D-09): the phase diagnostics under .planning/phases/16{2,3,4,5}*/diagnostics
     are Node ESM but have no node globals by config (the node block omits .planning). Declared,
     not ignored: the same environment grant test/**/*.mjs gets. */
  files: ['.planning/**/*.mjs'],
  languageOptions: { globals: { ...globals.node } },
  rules: {
    'no-unused-vars': ['error', {
      argsIgnorePattern: '^_', varsIgnorePattern: '^_',
      destructuredArrayIgnorePattern: '^_', ignoreRestSiblings: true,
    }],
  },
},
{
  /* Three dead declarations inside byte-attested 162 modules (seal digests cited in the 167
     ledger): driver.mjs d23f4eec… (HARD, launch.mjs refuses on mismatch), capture.mjs fbb1ec75…
     (HARD), audit.mjs b9633d22… frozen / 0894771b… live (soft). Exempt — declaration only. */
  files: ['.planning/phases/162-flk-03-owned-listener-boot/diagnostics/{driver,capture,audit}.mjs'],
  rules: { 'no-unused-vars': ['error', { varsIgnorePattern: '^(CASE_NAME|RAW_ROOT|fileURLToPath)$' }] },
},
```
**Arithmetic proof (Finding A, live-verified):** globals block clears 100 `no-undef`; ignore family
clears 7 `_`-named; 8 in-place deletions clear the unsealed leftovers; 3 exemptions close it →
`eslint .` exit 0. **This edits a file 167-CONTEXT calls untouched → needs the owner checkpoint
before the edit** (Open Question 1).

### `.planning/phases/16{2,3,4,5}*/diagnostics/*.mjs` (8 in-place deletions, lint batch)

**Analog:** v3.23 precedent (`.planning/milestones/v3.23-phases/155-…/diagnostics/driver.mjs:35-37`)
shows the *imports* idiom — **use it only on unsealed files**; for the rest, delete the dead symbol.

| File | Line | Symbol | Action |
|---|---|---|---|
| 163 `driver.mjs` | 589 | `requireIdentity` | delete declaration |
| 163 `driver.mjs` | 1011 | `ledger` | delete dead store |
| 164 `capture-upload.mjs` | 72 | `destroy` | delete |
| 164 `driver.mjs` | 993 | `testFileUnchangedSinceBaseline` | delete |
| 164 `driver.mjs` | 1162 | `attemptId`, `model` | delete |
| 164 `driver.mjs` | 1364 | `procExitRow` | delete |
| 164 `upload-preload.mjs` | 159 | `issuedRow` (`no-useless-assignment`) | drop the dead assignment |

**Hard fail conditions:** any diff to `162/evidence/frozen-digests.json`, `164/diagnostics/pins.json`,
or `165/diagnostics/manifest.json`. `launch.mjs` exit 1 with `FROZEN DIGEST MISMATCH` is the warning sign
(162 `launch.mjs:160-163`).

### `test/compose-config.test.mjs` (MN-01) — real tag guard

**Analog:** its own line-parse test (:26-36). Replace the vacuous assertion (:80-85) with the
166-REVIEW suggestion (:261-264):
```js
test('compose app image carries an explicit tag or digest, never the stale :3.18 pin', () => {
  const text = readFileSync(COMPOSE, 'utf8');
  const line = text.split('\n').find(l => l.trim().startsWith('image: ghcr.io/jmaillot/projects-studio'));
  assert.ok(line, 'the app service image references ghcr.io/jmaillot/projects-studio');
  assert.match(line.trim(), /^image: ghcr\.io\/jmaillot\/projects-studio(:[A-Za-z0-9._-]+|@sha256:[0-9a-f]{64})$/,
    'image carries an explicit :tag or @digest');
  assert.ok(!/^image: ghcr\.io\/jmaillot\/projects-studio:3\.18$/.test(line.trim()), 'the stale :3.18 pin is gone (D-07)');
});
```
**Discriminating test rule:** it must **fail** for `:3.18` and for tagless — verify by temporarily
editing a copy, not the real compose file.

### `test/pass-token.test.mjs` (MN-02) — discriminating regression

**Analog:** its own source-scrape test (:40-53). Add the structural pin (:280-284 suggestion) so a
plain `header === env` fails; keep all behavioural cases and the MJ-01 fail-closed pins intact.
**Must fail against the old `===` compare** — that is the acceptance criterion.

### 9 × `test/*.test.mjs` → import from `test/helpers/fake-smtp.mjs` (MN-04)

**Analog:** `test/notif-email-link.test.mjs:170-208` (canonical copy) and the helper-module shape of
`test/helpers/mock-smb-server.mjs` / `test/helpers/oidc-idp.mjs`.

**New module** — `test/helpers/fake-smtp.mjs`: `export function fakeSmtp()` returning
`{ server, srv, port, mails, close }`; **adds the missing `socket.on('error', …)` handler** (166-REVIEW
:314-315 — a client reset currently surfaces as an unhandled `'error'` and can flake the suite).
**Nine call sites to repoint** (verified `grep -rn "function fakeSmtp" test/`):
`test/notif-prefs.test.mjs:303`, `test/email-outbox.test.mjs:622`, `test/tfa-security-email.test.mjs:25`,
`test/digest.test.mjs:116`, `test/subject-encode.test.mjs:17`, `test/scope.test.mjs:259`,
`test/due-reminders.test.mjs:585`, `test/notif-email-link.test.mjs:170`, `test/notif-i18n.test.mjs:28`.
The helper module lives under `test/helpers/` (already linted as Node via `test/**/*.mjs`).
MN-05 (mid-file import) is **out of scope** — leave it.

### `docs/DEPLOY.md` (MN-06, MN-07)

**Analog:** its own §10 (:1201-1239) and §Configure SMTP (:1016-1021). **Prose only — never touch
pinned snippets** (`.prettierignore` excludes `docs`, but `test/oidc-docs.test.mjs` pins §5/§19
snippet text; the §10 block is not OIDC-pinned, but the update recipe and image-tag snippet ARE the
contract MN-07 resolves).

- **MN-06** (:1016-1021): replace *"sending is refused with `MAIL_REPLY_TO must be a valid email address`"*
  with the accurate behaviour (166-REVIEW :355-357): *"invalid → the mailer is disabled at boot with
  `MAIL_REPLY_TO must be a valid email address` (logged as a warning); invitation sends throw that
  error, notification/alert kinds are skipped"*.
- **MN-07** (:1205-1230): pick one authoritative deploy path. Suggested wording (166-REVIEW :375-379):
  *"production runs the published image: `docker compose pull && docker compose up -d`; `--build` is
  only for developing compose/Dockerfile changes locally"* — and **update the sentence at :1229-1230**
  (*"the compose config test asserts the repo prefix only, never a tag value"*) because MN-01 gives
  the test a real tag guard, making that sentence false.

### Prettier pass — 5 files

`CHANGELOG.md`, `export/restore.js`, `test/dependencies.test.mjs`, `test/restore-overwrite.test.mjs`,
`test/upload.test.mjs`. **`npx prettier --write` only; review the diff line-by-line**
(Assumption A6: `test/upload.test.mjs`/`test/restore-overwrite.test.mjs` are executed inputs —
reformatting changes their sha256, so this **must** land in Wave 1, before the seal and before any
proof slot). Never run `npm run format` repo-wide unexamined.

---

## Per-File Assignments — evidence & planning artifacts

### `167-DISPOSITION-LEDGER.md` (docs, append-only)

**Analog:** `.planning/milestones/v3.23-phases/159-.../159-LEDGER.md` — **mirror its row shape and
sections, not its content.**

Header block (:1-8) → identity pins + ingest rules; then the **eight-row table** with these exact
columns (:12-13):
```markdown
| Item | Disposition type | Cause class | Confidence & basis | Evidence links | Fix SHA | Owner | Reopening trigger | SC3 applicability |
```
then `## Row details` (one `###` per item, :26-99), `## First-attempt reds … (append-only index)`
(:101-119), `## New flake signatures observed during v3.23 (D-06)` → **EMPTY** (:121-126),
`## Qualification input freeze …` (:128-134).

**167 close semantics (D-01/D-02/D-04) — what each of the eight rows becomes:**

| Item | 167 disposition | Exact-SHA proof to cite (D-04) |
|---|---|---|
| FLK-05 | fixed (carried) | fix SHA `67670df1…` (from 159) |
| FLK-03 | **bounded-negative terminal** (was keep-open) | `162-DIAGNOSIS.md` sha256 `5224a279…` + hunt ledger + ~1465 boots accounting |
| FLK-04 | fixed | 163-… fix SHA (from 163-VERIFICATION) |
| FLK-06 | fixed | 164-… fix SHA + 20/20 (from 164-VERIFICATION) |
| FLK-07 | completed obligation (unchanged) | 154 PROTOCOL.md |
| UPL-01 | closed bounded negative (unchanged) | UPL-01.md |
| D89-01 | **terminal-unmet** (SC1–SC4) | 165 sealed verdict + re-capture run `48244914334` |
| WAL-02 | fixed (carried, receipt-gated) | fix SHA `826488bc…` + 161 receipt row |

**Verbatim trigger + joined receipt (Pattern 4, the most load-bearing rule).** For each of the three
retired/consumed triggers, the row **quotes the trigger verbatim** and **joins** the owner receipt to
the existing sealed digest — exactly 162's `kind=route-receipt` pattern:

- **FLK-03 trigger, verbatim** (`162-DISPOSITION.md` §5, :79-85):
  > Any **same-signature red** — `EADDRINUSE` refusing a `server.js` bind in a
  > `groups-config-api`/`group-mappings-api` boot under suite load — captured
  > with an active identity trace (pid + /proc starttime + socket inode + fd
  > join + netns), at the then-current anchor-equivalent bytes; **or**
  > provision of the original Phase 149 raw logs with independently verifiable
  > provenance (checkpoint option `provide-historical-trace`). Either reopens
  > the chase without waiving the protocol.
- **D89-01 `reopenTriggerD89`, verbatim** (159-LEDGER :86 / sealed in `165/diagnostics/manifest.json`):
  > "the next discriminating bundle from either restore family reopens the record"
- **WAL-02 standing-watch trigger** (159-LEDGER :94): the Phase 151 canonical unquoted form
  (*"if any future CI run shows a fresh cross-process reader missing a writer-API-confirmed
  committed row, run the standing harness … never label such a finding \"probably fixed\""*).

**WAL-02 receipt is ALREADY SEALED — transcribe, do not re-ask** (Finding E, `161-EVIDENCE-MANIFEST.jsonl`):
```json
{"kind":"receipt","cohort":"joint-owner-signoff (addendum + evidence incl. 161-ROUTE-WAL-RETIREMENT.md)",
 "sha256":"e7086cd7…","artifact":".planning/phases/161-…/161-ROUTE-WAL-RETIREMENT.md",
 "signedBy":"owner @jmaillot (attributable interactive response)",
 "signoffTextVerbatim":"signed — retirement accepted as recorded","timestamp":"2026-12-07T20:14:07.564Z"}
```
Its gating clause (`161-ROUTE-WAL-RETIREMENT.md:105-108`: *"Phase 167 must not consume it before the
receipt row exists"*) is satisfied — the row was appended by commit `25e21e82`. Cite that commit;
**do not edit** the note (`161-ROUTE-WAL-RETIREMENT.md` stays history).

**Retirement rows go in the 167 ledger ONLY** — 165's `LEDGER_KINDS` (`driver.mjs:201-215`) rejects
foreign kinds as a repudiation fault (Pitfall 5).

### `evidence/167-EVIDENCE-MANIFEST.jsonl` + `167-SEAL.json`

**Analog:** 161 `161-EVIDENCE-MANIFEST.jsonl` (row shapes) and 164 `pins.json` candidate block
(one-shot identity). Row shapes to reuse verbatim (keys verified this session):

- **gate row** — see `scripts/qualify/gate.mjs` above.
- **proof row (WAL-02)** — keys: `kind,batch,attempt,engine,version,machine,cohort,sha256,stdoutSha256,stderrSha256,artifact,recipe,exitCode,durationSec,classification,operands,siblingVerification,stopBarHit,timestamp,note`.
- **outcome row (FLK-04)** — `attemptId,sessionId,boundary,stage,slotKind,slotConsumed,wall,exit{code,signal,durationMs},tap{matched,summary{...}},countsToward,protocol`.
- **outcome row (FLK-06)** — `attemptId,slot,attempt,boundary,wall,selector,stage,slotConsumed,countsToward,exitCode,durationMs,tap{...},rawTail,stderrTail,instrumented,seamStages,missingStages,droppedObserverRows,fixContractOrderHolds,attest{...}`.
- **receipt row** — the 161 receipt shape above (transcribed).
- **retirement row** — 167-native `{kind:'retirement', trigger:'WAL-02|D89-01|FLK-03', triggerTextVerbatim, joinedDigest, ownerReceipt, at}`.

### `evidence/sc1-audit.md` + `167-GATE.md` (reports)

**Analog:** 159-LEDGER `### Attempt receipt` table (:191-195) and `### Skip multiset reconciliation`
(:198-201) / `### Hygiene gates` (:203-212).

- **sc1-audit.md** — per lane, per slot: selector executed exactly once (`tap.summary.tests===1 &&
  pass===1 && fail===0`), first-exit (`attempt===1`, no `replaced`/`retryOf`, slots 1..20 each once),
  raw log present + sha256 re-matches, red→green causality witness (`releaseBeforeDone` / 
  `fixContractOrderHolds` / `operands.held.afterTxEnd===1`). D12 lanes: WAL-02 (80), FLK-04 (20),
  FLK-06 (20), 165 retained bundles (audit-only).
- **167-GATE.md** — the 159-02 gate block: preflight (opt-ins off, `GSD_WAL_TRACE*` unset), attempt
  receipt table, skip multiset reconciliation with the **named substitution allowance**, hygiene
  table (lint/format/build exit codes), D-06 attestation EMPTY.

### `.planning/REQUIREMENTS.md` / `ROADMAP.md` / `MILESTONES.md` (D-03/D-05 amendments)

**Analog:** their own rows — **append/annotate, never rewrite history**.

- `REQUIREMENTS.md:32` QUAL-01 — amend the frozen `3384 tests / 3351 pass / 0 fail / 33 skipped` to
  the re-frozen gate figures (D-05), keeping the requirement text.
- `REQUIREMENTS.md:9` FLAKE-01 — turn the unchecked `is fixed root-cause` box into
  *"terminal honest disposition (bounded negative, owner 2026-12-09)"* with a proof pointer to the
  162-DISPOSITION digest (`5224a279…`). Keep ROADMAP Phase 162's historical text intact.
- `REQUIREMENTS.md:15` ENV-01 — append the dated owner-decision note (D89-01 terminal-unmet,
  `reopenTriggerD89` consumed) **without removing** the existing `MARKED COMPLETE BY 165-06` text.
- `REQUIREMENTS.md:52,55,63-64` status table — FLAKE-01 / QUAL-01 / QUAL-02 rows to terminal.
- `ROADMAP.md:16` Phase 162 annotation and `:18` Phase 167 line — **append** a closure note
  (`~~closed~~` never; the history stays).
- `MILESTONES.md` — **add a new `## v3.24 …` section at the top** (159's milestone summary precedent:
  `## v3.23 … **Phases completed:** … **Key accomplishments:**` bullet list). No v3.24 section exists yet.

---

## No Exact Analog Found

| File | Role | Data Flow | Reason / fallback |
|---|---|---|---|
| `scripts/qualify/gate.mjs` | validator | batch/transform | No script currently *computes* the ordinary gate; the 159-02 gate was measured by hand into a markdown ledger. Build it from the `problems[] → exit 1` audit shape + the skip-multiset shell method above. |
| `.planning/phases/167-.../evidence/sc1-audit.md` | report | transform | Four heterogeneous lane schemas — no single existing audit reads all four. Compose from 159's attempt-receipt table + 164's per-slot problem list; keep per-lane sections. |

*(Everything else has a real, git-tracked analog. `scripts/qualify/lane-runner.mjs` and
`proof-gate.mjs` reuse sealed-lane logic as *read-only* inspiration — the sealed drivers themselves
must never be edited or re-run for a new candidate, per Pitfall 1.)*

---

## Metadata

**Analog search scope:** `scripts/`, `test/`, `test/helpers/`, repo root (`eslint.config.js`,
`package.json`, `docker-compose.yml`, `docs/`), `.planning/phases/{160,161,162,163,164,165,166}-*/`,
`.planning/milestones/v3.23-phases/159-*/`.
**Files scanned:** ~35 (10 read in full or in targeted ranges, 25 grep/parse-inspected).
**Tracked-source check:** every analog path above verified with `git ls-files -- <path>` → non-empty
(no gitignored mirrors used; all `.planning` evidence files are committed in this repo).
**Row shapes verified live this session:** 161 proof row, 163 outcome row, 164 outcome row,
161 receipt row (parsed from the committed JSONL).
**Locked decisions honoured:** D-01…D-15; owner receipts transcribed (never re-asked); zero new deps.
**Open owner checkpoints carried to the planner** (from 167-RESEARCH `## Open Questions`):
Q1 lint route (config edit + 3 named exemptions), Q2 FLK-06 167-owned runner, Q3 PG contrast table
shape, Q4 D-06 substitution wording.
**Pattern extraction date:** 2026-12-09