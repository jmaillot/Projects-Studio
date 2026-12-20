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
    fs.writeFileSync(sealPath, JSON.stringify({ candidateSha: sha, treeSha: tree, files: pinFiles(dir, PINNED_INPUTS).files, missingInputs: [] }));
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

test('NV4 drift boundaries: staged, committed, and untracked changes refuse', async () => {
  const mod = await import('../scripts/qualify/gate.mjs');
  const dir = tempRepo();
  const seals = sealDir();
  try {
    git(dir, ['add', '-A']);
    git(dir, ['commit', '-qm', 'seal point']);
    const sha = git(dir, ['rev-parse', 'HEAD']);
    const sealPath = path.join(seals, 'SEAL.json');
    fs.writeFileSync(
      sealPath,
      JSON.stringify({ candidateSha: sha, treeSha: git(dir, ['rev-parse', 'HEAD^{tree}']), files: pinFiles(dir, PINNED_INPUTS).files }),
    );

    // staged drift
    fs.appendFileSync(path.join(dir, 'server.js'), '\n// staged\n');
    git(dir, ['add', 'server.js']);
    let r = mod.treeIdentityProblems({ root: dir, sealPath, candidateSha: sha });
    assert.equal(r.ok, false, 'staged drift refuses');
    git(dir, ['reset', '--hard', '-q']);

    // committed drift: a new commit after the candidate (same candidate SHA, new HEAD)
    fs.appendFileSync(path.join(dir, 'server.js'), '\n// committed drift\n');
    git(dir, ['add', '-A']);
    git(dir, ['commit', '-qm', 'drift commit']);
    r = mod.treeIdentityProblems({ root: dir, sealPath, candidateSha: sha });
    assert.equal(r.ok, false, 'committed drift after the candidate refuses');
    git(dir, ['reset', '--hard', '-q', sha]);

    // untracked drift outside .planning
    fs.writeFileSync(path.join(dir, 'rogue.test.mjs'), '// untracked\n');
    r = mod.treeIdentityProblems({ root: dir, sealPath, candidateSha: sha });
    assert.equal(r.ok, false, 'an untracked file outside .planning refuses');
    fs.rmSync(path.join(dir, 'rogue.test.mjs'));
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
    fs.rmSync(seals, { recursive: true, force: true });
  }
});

test('NV4 planning-only exemption: edits and untracked files under .planning do not refuse', async () => {
  const mod = await import('../scripts/qualify/gate.mjs');
  const dir = tempRepo();
  const seals = sealDir();
  try {
    git(dir, ['add', '-A']);
    git(dir, ['commit', '-qm', 'seal point']);
    const sha = git(dir, ['rev-parse', 'HEAD']);
    const sealPath = path.join(seals, 'SEAL.json');
    fs.writeFileSync(
      sealPath,
      JSON.stringify({ candidateSha: sha, treeSha: git(dir, ['rev-parse', 'HEAD^{tree}']), files: pinFiles(dir, PINNED_INPUTS).files }),
    );

    // untracked planning-only file
    fs.writeFileSync(path.join(dir, '.planning', 'notes.txt'), 'planning only\n');
    let r = mod.treeIdentityProblems({ root: dir, sealPath, candidateSha: sha });
    assert.equal(r.ok, true, 'an untracked .planning file is not drift');
    assert.deepEqual(r.problems, []);

    // committed planning-only change after the candidate
    git(dir, ['add', '-A']);
    git(dir, ['commit', '-qm', 'planning-only commit']);
    r = mod.treeIdentityProblems({ root: dir, sealPath, candidateSha: sha });
    assert.equal(r.ok, true, 'a planning-only commit after the seal is not drift');
    assert.deepEqual(r.problems, []);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
    fs.rmSync(seals, { recursive: true, force: true });
  }
});

test('NV4 fabricated SHA and unreadable seal refuse', async () => {
  const mod = await import('../scripts/qualify/gate.mjs');
  const dir = tempRepo();
  const seals = sealDir();
  try {
    git(dir, ['add', '-A']);
    git(dir, ['commit', '-qm', 'seal point']);
    const sha = git(dir, ['rev-parse', 'HEAD']);

    // fabricated 40-hex SHA that is not a commit
    const fabricated = 'f'.repeat(40);
    let r = mod.treeIdentityProblems({ root: dir, sealPath: path.join(seals, 'SEAL.json'), candidateSha: fabricated });
    assert.equal(r.ok, false, 'a fabricated 40-hex SHA refuses');
    assert.ok(
      r.problems.some(p => p.includes('does not resolve to a commit')),
      `a resolution problem is named: ${r.problems}`,
    );

    // malformed seal JSON
    const badSeal = path.join(seals, 'bad.json');
    fs.writeFileSync(badSeal, '{ not json !!');
    r = mod.treeIdentityProblems({ root: dir, sealPath: badSeal, candidateSha: sha });
    assert.equal(r.ok, false, 'an unreadable seal refuses');
    assert.ok(
      r.problems.some(p => p.includes('seal record unreadable')),
      `an unreadable-seal problem is named: ${r.problems}`,
    );

    // an absent sealPath refuses even on a clean tree with an explicit 40-hex candidate — the seal is mandatory for binding
    const absent = path.join(seals, 'absent.json');
    r = mod.treeIdentityProblems({ root: dir, sealPath: absent, candidateSha: sha });
    assert.equal(r.ok, false, 'an absent seal record refuses (fail-closed binding)');
    assert.ok(
      r.problems.some(p => p.includes('seal record is absent')),
      `an absent-seal problem is named: ${r.problems}`,
    );
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
    fs.rmSync(seals, { recursive: true, force: true });
  }
});

test('NV4 malformed seal shapes refuse instead of throwing', async () => {
  const mod = await import('../scripts/qualify/gate.mjs');
  const dir = tempRepo();
  const seals = sealDir();
  try {
    git(dir, ['add', '-A']);
    git(dir, ['commit', '-qm', 'seal point']);
    const sha = git(dir, ['rev-parse', 'HEAD']);
    for (const [label, payload] of [
      ['null', 'null'],
      ['array', '[]'],
      ['primitive', '"x"'],
    ]) {
      const sealPath = path.join(seals, `shape-${label}.json`);
      fs.writeFileSync(sealPath, payload);
      let r;
      try {
        r = mod.treeIdentityProblems({ root: dir, sealPath, candidateSha: sha });
      } catch (err) {
        assert.fail(`a ${label} seal payload must refuse, not throw: ${err.message}`);
      }
      assert.equal(r.ok, false, `a ${label} seal payload refuses`);
      assert.ok(
        r.problems.some(p => p.includes('seal record is not a JSON object')),
        `the ${label} refusal names the shape problem: ${r.problems}`,
      );
    }
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
    fs.rmSync(seals, { recursive: true, force: true });
  }
});

test('NV4 seal files map is driven from PINNED_INPUTS', async () => {
  const mod = await import('../scripts/qualify/gate.mjs');
  const dir = tempRepo();
  const seals = sealDir();
  try {
    git(dir, ['add', '-A']);
    git(dir, ['commit', '-qm', 'seal point']);
    const sha = git(dir, ['rev-parse', 'HEAD']);
    const tree = git(dir, ['rev-parse', 'HEAD^{tree}']);
    const sealPath = path.join(seals, 'SEAL.json');
    const base = { candidateSha: sha, treeSha: tree, files: pinFiles(dir, PINNED_INPUTS).files, missingInputs: [] };

    // positive control: the valid seal binds
    fs.writeFileSync(sealPath, JSON.stringify(base));
    let r = mod.treeIdentityProblems({ root: dir, sealPath, candidateSha: sha });
    assert.equal(r.ok, true, 'a valid seal still binds');
    assert.deepEqual(r.problems, []);

    // omitted server.js key
    const withoutServer = { ...base };
    delete withoutServer.files['server.js'];
    fs.writeFileSync(sealPath, JSON.stringify(withoutServer));
    r = mod.treeIdentityProblems({ root: dir, sealPath, candidateSha: sha });
    assert.equal(r.ok, false, 'a seal omitting server.js refuses');
    assert.ok(
      r.problems.some(p => p.includes('does not pin required input: server.js')),
      `the omitted server.js refusal names the input: ${r.problems}`,
    );

    // empty files map
    fs.writeFileSync(sealPath, JSON.stringify({ ...base, files: {} }));
    r = mod.treeIdentityProblems({ root: dir, sealPath, candidateSha: sha });
    assert.equal(r.ok, false, 'a seal with files: {} refuses');
    assert.ok(
      r.problems.some(p => p.includes('does not pin required input')),
      `the empty-files refusal names missing pinned inputs: ${r.problems}`,
    );

    // omitted .planning pinned input
    const planningKey = '.planning/milestones/v3.24-phases/164-flk-06-upload-completion-cleanup/diagnostics/upload-preload.mjs';
    const withoutPlanning = { ...base };
    delete withoutPlanning.files[planningKey];
    fs.writeFileSync(sealPath, JSON.stringify(withoutPlanning));
    r = mod.treeIdentityProblems({ root: dir, sealPath, candidateSha: sha });
    assert.equal(r.ok, false, 'a seal omitting the .planning pinned input refuses');
    assert.ok(
      r.problems.some(p => p.includes(`does not pin required input: ${planningKey}`)),
      `the omitted .planning input refusal names the key: ${r.problems}`,
    );
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
    fs.rmSync(seals, { recursive: true, force: true });
  }
});

test('NV4 git status failure becomes a refusal problem', async () => {
  const mod = await import('../scripts/qualify/gate.mjs');
  const dir = tempRepo();
  const seals = sealDir();
  try {
    git(dir, ['add', '-A']);
    git(dir, ['commit', '-qm', 'seal point']);
    const sha = git(dir, ['rev-parse', 'HEAD']);
    const sealPath = path.join(seals, 'SEAL.json');
    fs.writeFileSync(
      sealPath,
      JSON.stringify({ candidateSha: sha, treeSha: git(dir, ['rev-parse', 'HEAD^{tree}']), files: pinFiles(dir, PINNED_INPUTS).files }),
    );
    fs.writeFileSync(path.join(dir, '.git', 'index'), 'not a real git index');
    let r;
    try {
      r = mod.treeIdentityProblems({ root: dir, sealPath, candidateSha: sha });
    } catch (err) {
      assert.fail(`a failing git status must become a refusal problem, not throw: ${err.message}`);
    }
    assert.equal(r.ok, false, 'a git status failure refuses');
    assert.ok(
      r.problems.some(p => p.includes('git status failed')),
      `the git-status failure problem is named: ${r.problems}`,
    );
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
    fs.rmSync(seals, { recursive: true, force: true });
  }
});

test('NV4 direct invocation catches unexpected rejection', () => {
  const src = fs.readFileSync(path.join(ROOT, 'scripts/qualify/gate.mjs'), 'utf8');
  const tail = src.slice(src.indexOf('const invokedDirectly'));
  assert.ok(tail.includes('.catch('), 'the direct main() invocation has a .catch');
  assert.match(tail, /console\.error\([^)]*gate:/, 'the catch prints a structured gate: message');
  assert.ok(tail.includes('process.exitCode = 1'), 'the catch sets exit code 1');
});

test('NV4 seal binding: candidate mismatch, treeSha mismatch, and files-digest mismatch refuse', async () => {
  const mod = await import('../scripts/qualify/gate.mjs');
  const dir = tempRepo();
  const seals = sealDir();
  try {
    git(dir, ['add', '-A']);
    git(dir, ['commit', '-qm', 'first']);
    const sha1 = git(dir, ['rev-parse', 'HEAD']);
    fs.appendFileSync(path.join(dir, 'server.js'), '\n// second\n');
    git(dir, ['add', '-A']);
    git(dir, ['commit', '-qm', 'second']);
    const sha2 = git(dir, ['rev-parse', 'HEAD']);
    // work the tree back to the candidate commit sha1
    git(dir, ['reset', '--hard', '-q', sha1]);
    const tree1 = git(dir, ['rev-parse', `${sha1}^{tree}`]);
    const sealPath = path.join(seals, 'SEAL.json');
    const base = { candidateSha: sha1, treeSha: tree1, files: pinFiles(dir, PINNED_INPUTS).files, missingInputs: [] };

    // positive control: the structurally matching seal (including {missing:true} entries) binds
    fs.writeFileSync(sealPath, JSON.stringify(base));
    let r = mod.treeIdentityProblems({ root: dir, sealPath, candidateSha: sha1 });
    assert.equal(r.ok, true, 'a seal built from pinFiles (with {missing:true} entries) structurally matches');
    assert.deepEqual(r.problems, []);

    // candidateSha mismatch
    fs.writeFileSync(sealPath, JSON.stringify({ ...base, candidateSha: sha2 }));
    r = mod.treeIdentityProblems({ root: dir, sealPath, candidateSha: sha1 });
    assert.equal(r.ok, false, 'a candidate differing from the seal candidateSha refuses');
    assert.ok(
      r.problems.some(p => p.includes('does not match the sealed candidate')),
      `candidate mismatch named: ${r.problems}`,
    );

    // treeSha mismatch
    fs.writeFileSync(sealPath, JSON.stringify({ ...base, treeSha: 'a'.repeat(40) }));
    r = mod.treeIdentityProblems({ root: dir, sealPath, candidateSha: sha1 });
    assert.equal(r.ok, false, 'a seal treeSha differing from the candidate tree refuses');
    assert.ok(
      r.problems.some(p => p.includes('does not match candidate tree')),
      `treeSha mismatch named: ${r.problems}`,
    );

    // files digest mismatch
    const driftedFiles = { ...base.files, 'server.js': 'b'.repeat(64) };
    fs.writeFileSync(sealPath, JSON.stringify({ ...base, files: driftedFiles }));
    r = mod.treeIdentityProblems({ root: dir, sealPath, candidateSha: sha1 });
    assert.equal(r.ok, false, 'a pinned-input digest mismatch refuses');
    assert.ok(
      r.problems.some(p => p.includes('pinned input drifted: server.js')),
      `digest mismatch named: ${r.problems}`,
    );
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
    fs.rmSync(seals, { recursive: true, force: true });
  }
});

test('NV4 fail-closed structural pin: the seal binding has no fail-open wrapper and drives the files loop from PINNED_INPUTS', () => {
  const src = fs.readFileSync(path.join(ROOT, 'scripts/qualify/gate.mjs'), 'utf8');
  const helperAt = src.indexOf('export function treeIdentityProblems(');
  const helperEnd = src.indexOf('function candidateFromSeal(');
  const helper = src.slice(helperAt, helperEnd);
  // the old fail-open wrapper is gone
  assert.ok(!helper.includes('if (fs.existsSync(sealPath)) {'), 'no fail-open positive gate wraps the seal checks');
  // the negative branch refuses with a named problem
  assert.ok(helper.includes('!fs.existsSync(sealPath)'), 'the absent-seal negative branch exists');
  assert.ok(helper.includes('seal record is absent'), 'the absent-seal branch names the refusal');
  // shape validation and PINNED_INPUTS-driven files loop
  assert.ok(helper.includes('seal record is not a JSON object'), 'the malformed-shape refusal exists');
  assert.ok(helper.includes('for (const rel of PINNED_INPUTS)'), 'the files loop is driven from PINNED_INPUTS');
  assert.ok(helper.includes('seal record carries no pinned files map'), 'a missing files map refuses');
  assert.ok(helper.includes('git status failed:'), 'the git status call is wrapped');
});

test('NV4 structural pin: the drift check pins the untracked mode and refuses index-flag-hidden drift', () => {
  const src = fs.readFileSync(path.join(ROOT, 'scripts/qualify/gate.mjs'), 'utf8');
  const helperAt = src.indexOf('export function treeIdentityProblems(');
  const helperEnd = src.indexOf('function candidateFromSeal(');
  const helper = src.slice(helperAt, helperEnd);
  // untracked reporting is pinned ON the argv, not left to git config
  assert.ok(helper.includes("'--untracked-files=normal'"), 'the status argv pins --untracked-files=normal');
  assert.ok(!helper.includes("['status', '--porcelain', '--'"), 'no bare status --porcelain invocation without the pinned untracked mode');
  // the index-flag refusal: ls-files -v, lowercase+S filter, named problems, wrapped failure
  assert.ok(helper.includes("'ls-files'") && helper.includes("'-v'"), 'git ls-files -v is invoked on argv arrays');
  assert.ok(helper.includes('/^[a-zS]/'), 'the filter rejects lowercase (assume-unchanged) and S (skip-worktree) tags');
  assert.ok(helper.includes('index flags hide worktree drift'), 'flagged entries produce the named refusal problem');
  assert.ok(helper.includes('git ls-files failed:'), 'an ls-files failure becomes a wrapped refusal problem, never a throw');
});

test('NV4 structural pin: the archive guard covers MILESTONES_ROOT while reads stay on ARCHIVE_ROOT', () => {
  const src = fs.readFileSync(path.join(ROOT, 'scripts/qualify/gate.mjs'), 'utf8');
  assert.ok(
    src.includes("const MILESTONES_ROOT = path.join(REPO_ROOT, '.planning', 'milestones');"),
    'MILESTONES_ROOT points at the whole .planning/milestones tree',
  );
  const guardAt = src.indexOf('const insideArchive =');
  const guardEnd = src.indexOf('};', guardAt);
  const guard = src.slice(guardAt, guardEnd);
  assert.ok(guard.includes('path.relative(MILESTONES_ROOT,'), 'insideArchive computes against MILESTONES_ROOT');
  assert.ok(!guard.includes('ARCHIVE_ROOT'), 'insideArchive no longer scopes the write guard to the v3.24 archive only');
  // read-side constants remain on ARCHIVE_ROOT
  assert.ok(src.includes('path.join(ARCHIVE_ROOT, slug)'), 'resolvePhaseDir reads stay on ARCHIVE_ROOT');
  assert.ok(src.includes('const READ_PHASE_DIR = resolvePhaseDir('), 'READ_PHASE_DIR resolves via ARCHIVE_ROOT-backed resolvePhaseDir');
  assert.ok(src.includes("'evidence', '167-SEAL.json'"), 'SEAL_PATH still resolves under the archived read root');
});

test('NV4 structural pin: header and usage document the gitignored trust boundary (IN-02)', () => {
  const src = fs.readFileSync(path.join(ROOT, 'scripts/qualify/gate.mjs'), 'utf8');
  const header = src.slice(0, src.indexOf('import { createHash }'));
  const usage = src.slice(src.indexOf('export function usageText()'), src.indexOf('function parseArgs('));
  for (const [name, slice] of [
    ['header', header],
    ['usage', usage],
  ]) {
    assert.ok(slice.includes('node_modules'), `the ${name} names the gitignored node_modules path`);
    assert.ok(slice.includes('lockfile'), `the ${name} states gitignored paths are assumed provisioned from the lockfile`);
    assert.ok(slice.includes('PINNED_INPUTS'), `the ${name} states the binding covers PINNED_INPUTS`);
    assert.ok(slice.includes('git-tracked') || slice.includes('git-TRACKED'), `the ${name} states the binding covers git-tracked non-.planning content`);
    assert.ok(slice.includes('skip-worktree') || slice.includes('assume-unchanged'), `the ${name} mentions index-flag drift refusal`);
    assert.ok(slice.includes('sparse checkout') || slice.includes('sparse-checkout'), `the ${name} documents the sparse-checkout policy`);
  }
  // the named boundary cells from the red-first commit are present
  const testSrc = fs.readFileSync(path.join(ROOT, 'test/nv4-gate-tree-binding.test.mjs'), 'utf8');
  for (const cell of [
    'NV4 git config cannot hide untracked drift',
    'NV4 index flags cannot hide modified tracked drift',
    'NV4 CR-03 archive guard refuses sibling milestone write targets',
  ]) {
    assert.ok(testSrc.includes(`test('${cell}`), `the named cell "${cell}" is present`);
  }
});

test('NV4 structural placement: identity check follows the CR-03 guard, wires the refusal, and precedes runGateCommands', () => {
  const src = fs.readFileSync(path.join(ROOT, 'scripts/qualify/gate.mjs'), 'utf8');
  const mainAt = src.indexOf('export async function main(');
  const bindAt = src.indexOf('treeIdentityProblems(', mainAt);
  const runAt = src.indexOf('runGateCommands(', mainAt);
  const mainBody = src.slice(mainAt, src.indexOf('const invokedDirectly', mainAt));

  // placement: after the CR-03 archive guard, before runGateCommands
  const guardAt = mainBody.indexOf("if (archiveTargets.length > 0 && !flags['allow-archive-write'])");
  assert.ok(guardAt !== -1, 'the CR-03 archive guard sits inside main()');
  const guardAbs = mainAt + guardAt;
  assert.ok(bindAt > guardAbs && bindAt < runAt, 'the identity check follows the CR-03 archive guard and precedes runGateCommands');
  assert.ok(mainBody.includes('treeIdentityProblems({ root: REPO_ROOT, sealPath, candidateSha })'), 'the identity call passes candidateSha and sealPath');
  assert.equal(mainBody.split('runGateCommands(').length - 1, 1, 'runGateCommands appears exactly once inside main()');

  // the refusal is WIRED: stderr message, per-problem lines, and return 1 before any child call
  const refusalAt = mainBody.indexOf('IDENTITY REFUSED');
  assert.ok(refusalAt > bindAt - mainAt, 'the refusal message lives in the identity branch');
  const branch = mainBody.slice(bindAt - mainAt, runAt - mainAt);
  assert.match(branch, /IDENTITY REFUSED/, 'the branch prints gate: IDENTITY REFUSED — ...');
  assert.ok(branch.includes('console.error'), 'the refusal reaches stderr via console.error');
  assert.match(branch, /return 1/, 'the refusal returns 1');
  const refusalBranch = mainBody.slice(bindAt - mainAt, mainBody.indexOf('return 1;', refusalAt));
  assert.ok(!refusalBranch.includes('runGateCommands('), 'no gate command starts on a refusal');

  // the --seal seam
  const valueFlagsAt = src.indexOf('const VALUE_FLAGS = [');
  const valueFlags = src.slice(valueFlagsAt, src.indexOf(']', valueFlagsAt));
  assert.ok(valueFlags.includes("'--seal'"), '--seal is a VALUE_FLAGS value');
  assert.ok(mainBody.includes('values.seal ? path.resolve(values.seal) : SEAL_PATH'), 'values.seal resolves sealPath defaulting to SEAL_PATH');
  assert.ok(mainBody.includes('candidateFromSeal(sealPath)'), 'candidateFromSeal receives the resolved sealPath');
  const usage = src.slice(src.indexOf('export function usageText()'), src.indexOf('function parseArgs('));
  assert.ok(usage.includes('--seal <file>') && usage.includes('seal-candidate.mjs --out'), 'usage documents --seal and the fresh-seal handoff');
  const header = src.slice(0, src.indexOf('import { createHash }'));
  assert.ok(header.includes('--seal') && header.includes('seal-candidate.mjs --out'), 'the header documents the seal seam and handoff');
});

test('NV4 git config cannot hide untracked drift', async () => {
  const mod = await import('../scripts/qualify/gate.mjs');
  const dir = tempRepo();
  const seals = sealDir();
  try {
    git(dir, ['add', '-A']);
    git(dir, ['commit', '-qm', 'seal point']);
    const sha = git(dir, ['rev-parse', 'HEAD']);
    const sealPath = path.join(seals, 'SEAL.json');
    fs.writeFileSync(
      sealPath,
      JSON.stringify({ candidateSha: sha, treeSha: git(dir, ['rev-parse', 'HEAD^{tree}']), files: pinFiles(dir, PINNED_INPUTS).files }),
    );

    // sanity under default config: untracked drift outside .planning refuses
    fs.writeFileSync(path.join(dir, 'rogue.test.mjs'), '// untracked\n');
    let r = mod.treeIdentityProblems({ root: dir, sealPath, candidateSha: sha });
    assert.equal(r.ok, false, 'an untracked file outside .planning refuses under default git config');
    fs.rmSync(path.join(dir, 'rogue.test.mjs'));

    // repo-local config cannot disable untracked reporting
    git(dir, ['config', 'status.showUntrackedFiles', 'no']);
    fs.writeFileSync(path.join(dir, 'rogue.test.mjs'), '// untracked\n');
    r = mod.treeIdentityProblems({ root: dir, sealPath, candidateSha: sha });
    assert.equal(r.ok, false, 'repo-local status.showUntrackedFiles=no cannot hide untracked drift');
    assert.ok(
      r.problems.some(p => p.includes('untracked or modified files exist outside .planning')),
      `config-hidden untracked drift named: ${r.problems}`,
    );
    fs.rmSync(path.join(dir, 'rogue.test.mjs'));
    r = mod.treeIdentityProblems({ root: dir, sealPath, candidateSha: sha });
    assert.equal(r.ok, true, 'the clean tree still binds under status.showUntrackedFiles=no');
    assert.deepEqual(r.problems, []);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
    fs.rmSync(seals, { recursive: true, force: true });
  }
});

test('NV4 index flags cannot hide modified tracked drift', async () => {
  const mod = await import('../scripts/qualify/gate.mjs');
  const dir = tempRepo();
  const seals = sealDir();
  try {
    // a tracked, non-pinned file committed BEFORE the seal point
    fs.writeFileSync(path.join(dir, 'package.json'), '{"name":"nv4-temp"}\n');
    git(dir, ['add', '-A']);
    git(dir, ['commit', '-qm', 'seal point']);
    const sha = git(dir, ['rev-parse', 'HEAD']);
    const sealPath = path.join(seals, 'SEAL.json');
    fs.writeFileSync(
      sealPath,
      JSON.stringify({ candidateSha: sha, treeSha: git(dir, ['rev-parse', 'HEAD^{tree}']), files: pinFiles(dir, PINNED_INPUTS).files }),
    );

    for (const [flag, clear] of [
      ['--assume-unchanged', '--no-assume-unchanged'],
      ['--skip-worktree', '--no-skip-worktree'],
    ]) {
      git(dir, ['update-index', flag, 'package.json']);
      fs.appendFileSync(path.join(dir, 'package.json'), '\n');
      let r;
      try {
        r = mod.treeIdentityProblems({ root: dir, sealPath, candidateSha: sha });
      } finally {
        git(dir, ['update-index', clear, 'package.json']);
        git(dir, ['reset', '--hard', '-q']);
      }
      assert.equal(r.ok, false, `${flag} cannot hide modified tracked drift`);
      assert.ok(
        r.problems.some(p => p.includes('index flags hide worktree drift')),
        `${flag} refusal named: ${r.problems}`,
      );
    }

    // positive controls: clean repo binds, planning-only edits exempt
    const clean = mod.treeIdentityProblems({ root: dir, sealPath, candidateSha: sha });
    assert.equal(clean.ok, true, 'a clean repo with normal H entries still binds');
    assert.deepEqual(clean.problems, []);
    fs.writeFileSync(path.join(dir, '.planning', 'notes.txt'), 'planning only\n');
    const planningOnly = mod.treeIdentityProblems({ root: dir, sealPath, candidateSha: sha });
    assert.equal(planningOnly.ok, true, 'a planning-only untracked file still does not refuse');
    assert.deepEqual(planningOnly.problems, []);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
    fs.rmSync(seals, { recursive: true, force: true });
  }
});

test('NV4 CR-03 archive guard refuses sibling milestone write targets', async () => {
  const mod = await import('../scripts/qualify/gate.mjs');
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'nv4-allow-'));
  try {
    const allowancePath = path.join(tmp, 'allowance.txt');
    fs.writeFileSync(allowancePath, '+1 x\n');
    const targets = [
      ['--out', path.join(ROOT, '.planning', 'milestones', 'v3.25-phases', 'foo')],
      ['--manifest', path.join(ROOT, '.planning', 'milestones', 'v3.25-phases', 'manifest.jsonl')],
      ['--receipt', path.join(ROOT, '.planning', 'milestones', 'v3.25-phases', 'GATE.md')],
    ];
    for (const [flag, target] of targets) {
      const rc = await mod.main(['gate', '--run', '--allowance', allowancePath, '--candidate', 'a'.repeat(40), flag, target]);
      assert.equal(rc, 2, `${flag} ${target} is refused with the CR-03 archive exit code 2`);
    }
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});
