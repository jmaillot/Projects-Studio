/* Contract tests for the Phase 167 Gap-4 qualification tooling (167-05):
 *   - scripts/qualify.mjs — the fixed verb map, lazy dispatch and the
 *     import-safe guard;
 *   - scripts/qualify/seal-candidate.mjs — the one-shot candidate seal.
 *
 * STUBS ONLY for sibling Wave-2 modules: this file must never import
 * proof-gate.mjs or verify-ledger.mjs (a parallel Wave-2 plan builds them).
 * Routing is proven through `dispatch` with stub modules in temp dirs.
 * No test touches the real 167-SEAL.json or the real evidence manifest:
 * every seal lands in a per-test temp dir via --out.
 *
 * Zero installs: node: built-ins only (T-167-SC). */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import test from 'node:test';
import { fileURLToPath, pathToFileURL } from 'node:url';

import { VERBS, dispatch, main, usageText } from '../scripts/qualify.mjs';
import { PINNED_INPUTS, SEAL_FILENAME, main as sealMain } from '../scripts/qualify/seal-candidate.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const EXPECTED_VERBS = Object.freeze(['seal-candidate', 'proof', 'gate', 'verify-ledger', 'lane', 'contrast', 'audit-sc1']);

function tmpDir() {
  return fs.mkdtempSync(path.join(os.tmpdir(), 'qualify-tooling-'));
}

/* A stub target module whose main(argv) records the argv it received — the
 * routing contract is "the target gets the argv verbatim, verb included". */
function writeStub(dir, name, recordFile) {
  const stubPath = path.join(dir, name);
  fs.writeFileSync(
    stubPath,
    [
      "import fs from 'node:fs';",
      `const RECORD = ${JSON.stringify(recordFile)};`,
      'export async function main(argv) {',
      '  fs.writeFileSync(RECORD, JSON.stringify(argv));',
      '  return 0;',
      '}',
    ].join('\n'),
  );
  return pathToFileURL(stubPath).href;
}

test('VERBS is frozen and declares exactly the seven contract verbs', () => {
  assert.equal(Object.isFrozen(VERBS), true, 'the verb map must be frozen');
  assert.deepEqual(Object.keys(VERBS).sort(), [...EXPECTED_VERBS].sort());
  for (const spec of Object.values(VERBS)) {
    assert.match(spec, /\.mjs$/, 'every verb maps to a .mjs module');
  }
});

test('an unknown verb is refused with exit 2 and a usage line', async () => {
  const code = await dispatch(['nope']);
  assert.equal(code, 2);
  assert.match(usageText(), /seal-candidate/);
  assert.match(usageText(), /audit-sc1/);
});

test('a missing verb (empty argv) is refused with exit 2', async () => {
  assert.equal(await dispatch([]), 2);
});

test('importing the module does not execute a verb (import-safe guard)', () => {
  const res = spawnSync(
    process.execPath,
    [
      '-e',
      `import(${JSON.stringify(pathToFileURL(path.join(ROOT, 'scripts', 'qualify.mjs')).href)}).then(m => {
      if (typeof m.dispatch !== 'function') throw new Error('dispatch not exported');
      if (typeof m.main !== 'function') throw new Error('main not exported');
      if (!Object.isFrozen(m.VERBS)) throw new Error('VERBS not frozen');
    })`,
    ],
    { encoding: 'utf8', timeout: 30000 },
  );
  assert.equal(res.status, 0, `import must exit 0 without spawning any verb — stderr: ${res.stderr}`);
});

test('the real CLI refuses an unknown verb with exit 2', () => {
  const res = spawnSync(process.execPath, [path.join(ROOT, 'scripts', 'qualify.mjs'), 'nope'], {
    encoding: 'utf8',
    timeout: 30000,
  });
  assert.equal(res.status, 2, `unknown verb must exit 2 — stderr: ${res.stderr}`);
  assert.match(res.stderr, /unknown verb/);
});

test('routing contract: proof stub receives its argv VERBATIM, verb included', async () => {
  const dir = tmpDir();
  const recordFile = path.join(dir, 'proof-argv.json');
  const stubPath = writeStub(dir, 'stub-proof.mjs', recordFile);
  const argv = ['proof', '--audit', 'x.jsonl', '--candidate', 'deadbeef'];
  const code = await dispatch(argv, { proof: stubPath });
  assert.equal(code, 0);
  /* The verb token is KEPT — that first token is what later selects
     proof-gate's aggregate mode. */
  assert.deepEqual(JSON.parse(fs.readFileSync(recordFile, 'utf8')), argv);
});

test('routing contract: verify-ledger stub receives its argv VERBATIM, verb included', async () => {
  const dir = tmpDir();
  const recordFile = path.join(dir, 'verify-argv.json');
  const stubPath = writeStub(dir, 'stub-verify.mjs', recordFile);
  const argv = ['verify-ledger', '--file', 'm.jsonl', '--out', 'v.json'];
  const code = await dispatch(argv, { 'verify-ledger': stubPath });
  assert.equal(code, 0);
  /* The stub module drops the leading verb itself before parsing
     --file/--out; dispatch must NOT strip it. */
  assert.deepEqual(JSON.parse(fs.readFileSync(recordFile, 'utf8')), argv);
});

test('main(argv) dispatches like dispatch(argv) — the entry is a target of its own contract', async () => {
  const dir = tmpDir();
  const recordFile = path.join(dir, 'main-argv.json');
  const stubPath = writeStub(dir, 'stub-main.mjs', recordFile);
  const argv = ['seal-candidate', '--out', dir];
  const code = await main(argv, { 'seal-candidate': stubPath });
  assert.equal(code, 0);
  assert.deepEqual(JSON.parse(fs.readFileSync(recordFile, 'utf8')), argv);
});

/* ------------------------------------------------------------------ *
 * seal-candidate — one-shot record, full pin set, drift re-assertion.
 * No test touches the real 167-SEAL.json: every seal lands in a temp
 * dir via --out.
 * ------------------------------------------------------------------ */

const REQUIRED_SEAL_KEYS = ['candidateSha', 'treeSha', 'node', 'platform', 'wall', 'files'];

test('seal writes one record with every required key into --out (temp dir)', async () => {
  const dir = tmpDir();
  const code = await sealMain(['seal-candidate', '--out', dir]);
  assert.equal(code, 0, 'first seal must succeed');
  const record = JSON.parse(fs.readFileSync(path.join(dir, SEAL_FILENAME), 'utf8'));
  for (const key of REQUIRED_SEAL_KEYS) {
    assert.ok(record[key] !== undefined, `seal record must carry ${key}`);
  }
  assert.match(record.candidateSha, /^[0-9a-f]{40}$/, 'candidateSha is the FULL HEAD sha');
  assert.match(record.treeSha, /^[0-9a-f]{40}$/, 'treeSha is a full tree sha');
  assert.equal(typeof record.node, 'string');
  assert.equal(typeof record.platform, 'string');
  assert.ok(!Number.isNaN(Date.parse(record.wall)), 'wall is an ISO wall clock');
  /* Every executed input is pinned — by digest when present, honestly as
     {missing:true} when not (never silently skipped). */
  for (const rel of PINNED_INPUTS) {
    assert.ok(rel in record.files, `files map must cover ${rel}`);
  }
  assert.match(record.files['server.js'], /^[0-9a-f]{64}$/, 'present inputs are pinned by sha256');
  /* NV3: the pin set must name the ARCHIVED preload (the file the v3.24
     archive move actually left on disk), never the legacy pre-archive path
     that pinFiles records as {missing:true} while the executed preload goes
     unpinned. */
  const archivedPreload = '.planning/milestones/v3.24-phases/164-flk-06-upload-completion-cleanup/diagnostics/upload-preload.mjs';
  assert.ok(PINNED_INPUTS.includes(archivedPreload), 'PINNED_INPUTS points at the archived preload path');
  assert.ok(
    !PINNED_INPUTS.includes('.planning/phases/164-flk-06-upload-completion-cleanup/diagnostics/upload-preload.mjs'),
    'the legacy pre-archive path is gone from PINNED_INPUTS',
  );
  assert.match(record.files[archivedPreload], /^[0-9a-f]{64}$/, 'the executed archived preload is pinned by sha256');
  assert.ok(!record.missingInputs.includes(archivedPreload), 'the archived preload is not recorded missing');
  /* Executed inputs that exist on the tree are pinned by digest; inputs not
     yet authored are honestly {missing:true} (never silently skipped).
     lane-runner.mjs (167-07) now exists, so it must pin as a digest. */
  const laneRunnerPin = record.files['scripts/qualify/lane-runner.mjs'];
  const laneRunnerExists = fs.existsSync('scripts/qualify/lane-runner.mjs');
  if (laneRunnerExists) {
    assert.match(laneRunnerPin, /^[0-9a-f]{64}$/, 'existing lane-runner.mjs is pinned by sha256');
    assert.ok(!record.missingInputs.includes('scripts/qualify/lane-runner.mjs'));
  } else {
    assert.deepEqual(laneRunnerPin, { missing: true });
    assert.ok(record.missingInputs.includes('scripts/qualify/lane-runner.mjs'));
  }
});

test('a second seal is refused (exit 1) and leaves the record byte-identical', async () => {
  const dir = tmpDir();
  assert.equal(await sealMain(['seal-candidate', '--out', dir]), 0);
  const target = path.join(dir, SEAL_FILENAME);
  const before = fs.readFileSync(target);
  const code = await sealMain(['seal-candidate', '--out', dir]);
  assert.equal(code, 1, 'second seal must be refused with exit 1');
  assert.deepEqual(fs.readFileSync(target).toString('hex'), before.toString('hex'), 'record must stay byte-identical after refusal');
});

test('dispatch routes seal-candidate through the real module (verb token dropped by the module)', async () => {
  const dir = tmpDir();
  /* dispatch forwards ['seal-candidate', '--out', dir] verbatim; the real
     module drops the leading verb token and parses --out. */
  const code = await dispatch(['seal-candidate', '--out', dir]);
  assert.equal(code, 0);
  assert.ok(fs.existsSync(path.join(dir, SEAL_FILENAME)), 'routed seal wrote its record');
});

test('--verify-drift against a fabricated SHA reports drift, never a vacuous pass', async () => {
  const dir = tmpDir();
  const fabricated = 'f'.repeat(40);
  fs.writeFileSync(path.join(dir, SEAL_FILENAME), JSON.stringify({ candidateSha: fabricated, treeSha: '0'.repeat(40) }));
  const code = await sealMain(['--verify-drift', '--out', dir]);
  assert.notEqual(code, 0, 'a fabricated candidateSha is drift, not a pass');
});

test('--verify-drift on the real record is clean on an undrifted tree', async () => {
  const dir = tmpDir();
  assert.equal(await sealMain(['--out', dir]), 0);
  const code = await sealMain(['--verify-drift', '--out', dir]);
  assert.equal(code, 0, 'a tree identical to the sealed candidate has no non-planning drift');
});
