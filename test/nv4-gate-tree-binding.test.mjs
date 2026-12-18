import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

import { PINNED_INPUTS, pinFiles } from '../scripts/qualify/seal-candidate.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

/* argv arrays only — never a shell string (house rule, T-167-SC). */
function git(cwd, args) {
  return execFileSync('git', args, { cwd, encoding: 'utf8' }).trim();
}

/* A disposable git repo with a baseline server.js and an empty .planning
 * dir. Never touches the real archived 167-SEAL.json. */
function tempRepo() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'nv4-gate-'));
  git(dir, ['init', '-q']);
  git(dir, ['config', 'user.email', 't@t.t']);
  git(dir, ['config', 'user.name', 't']);
  fs.writeFileSync(path.join(dir, 'server.js'), '// baseline\n');
  fs.mkdirSync(path.join(dir, '.planning'), { recursive: true });
  return dir;
}

/* The seal record lives in a SECOND temp directory outside the repo root,
 * so the untracked-status check cannot flag the seal file itself. */
function sealDir() {
  return fs.mkdtempSync(path.join(os.tmpdir(), 'nv4-seal-'));
}

test('NV4 red-first: a clean sealed tree binds and a drifted working tree refuses', async () => {
  const mod = await import('../scripts/qualify/gate.mjs');
  assert.equal(typeof mod.treeIdentityProblems, 'function', 'gate exports its identity-binding helper');
  const dir = tempRepo();
  const seals = sealDir();
  try {
    git(dir, ['add', '-A']);
    git(dir, ['commit', '-qm', 'seal point']);
    const sha = git(dir, ['rev-parse', 'HEAD']);
    const tree = git(dir, ['rev-parse', 'HEAD^{tree}']);
    const sealPath = path.join(seals, 'SEAL.json');
    fs.writeFileSync(
      sealPath,
      JSON.stringify({ candidateSha: sha, treeSha: tree, files: pinFiles(dir, PINNED_INPUTS).files, missingInputs: [] }),
    );
    const clean = mod.treeIdentityProblems({ root: dir, sealPath, candidateSha: sha });
    assert.equal(clean.ok, true, 'a clean sealed tree binds');
    assert.deepEqual(clean.problems, []);
    fs.appendFileSync(path.join(dir, 'server.js'), '\n// working-tree drift\n');
    const drifted = mod.treeIdentityProblems({ root: dir, sealPath, candidateSha: sha });
    assert.equal(drifted.ok, false, 'working-tree drift refuses');
    assert.ok(drifted.problems.length > 0, 'a refusal names concrete problems');
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
    fs.rmSync(seals, { recursive: true, force: true });
  }
});

test('NV4 structural pin: main() invokes treeIdentityProblems before runGateCommands', () => {
  const src = fs.readFileSync(path.join(ROOT, 'scripts/qualify/gate.mjs'), 'utf8');
  const mainAt = src.indexOf('export async function main(');
  const bindAt = src.indexOf('treeIdentityProblems(', mainAt);
  const runAt = src.indexOf('runGateCommands(', mainAt);
  assert.ok(bindAt > mainAt && bindAt < runAt, 'the identity check sits inside main() before runGateCommands');
  assert.ok(src.includes("import { PINNED_INPUTS, pinFiles } from './seal-candidate.mjs';"), 'the gate reuses the seal pin set');
});
