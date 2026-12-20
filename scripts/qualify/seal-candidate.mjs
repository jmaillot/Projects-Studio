#!/usr/bin/env node
/* seal-candidate.mjs — Phase 167 one-shot candidate seal (167-05).
 *
 * Writes ONE JSON record — the identity every later proof slot is judged
 * against (D-07, T-167-08):
 *   - candidateSha: the full SHA of HEAD at seal time;
 *   - treeSha: the commit's tree, so tree identity is pinned separately;
 *   - node / platform / wall: the executing runtime and wall clock;
 *   - files: sha256 of EVERY executed input (the product surfaces and the
 *     lane harness the proof waves spawn) — the record pins digests rather
 *     than merely naming them. A listed input that does not exist at seal
 *     time is recorded honestly as {missing:true} and named in
 *     missingInputs — never silently skipped. At the real seal (167-10)
 *     every input must exist; the sealer there asserts missingInputs === [].
 *
 * One-shot: the write is atomic (tmp file + rename) and a second seal at
 * the same target is REFUSED with exit 1, leaving the record byte-identical.
 * That refusal is what makes the seal one-shot — it is tested, not assumed.
 *
 * --out <dir> overrides the target directory (default: the phase's
 * evidence/ dir). Tests ALWAYS pass --out with a temp dir: no unit test
 * touches the real 167-SEAL.json or the real evidence manifest.
 *
 * --verify-drift re-asserts post-seal drift: it reads candidateSha from the
 * existing record and runs
 *   git diff --exit-code <candidateSha> HEAD -- . ':!.planning'
 * exiting non-zero on any non-planning drift (or unknown revision — a
 * fabricated SHA is drift, never a vacuous pass).
 *
 * Dispatch contract (pinned in 167-05): exports main(argv) and drops a
 * leading `seal-candidate` token (the qualify.mjs router keeps the verb in
 * the argv it forwards; a direct call starts with a flag, so there is
 * nothing to drop). Import-safe via the invokedDirectly guard.
 *
 * Zero installs: node: built-ins only (T-167-SC).
 * ===================================================================== */
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import console from 'node:console';
import { fileURLToPath, pathToFileURL } from 'node:url';

const MODULE_PATH = fileURLToPath(import.meta.url);
const REPO_ROOT = path.resolve(path.dirname(MODULE_PATH), '..', '..');
const PHASE_DIR = path.join(REPO_ROOT, '.planning', 'phases', '167-integrated-qualification-ledger-closure');
const DEFAULT_OUT_DIR = path.join(PHASE_DIR, 'evidence');
export const SEAL_FILENAME = '167-SEAL.json';

/* Fixed pin set — every executed input of the qualification. The lane
 * harness the proof waves spawn is `scripts/qualify/lane-runner.mjs`
 * (167-07); it is declared here so the seal's identity covers it the
 * moment it exists, and the honest {missing:true} marker makes its absence
 * inspectable until then. */
export const PINNED_INPUTS = Object.freeze([
  'server.js',
  'db-adapter.mjs',
  'export/restore.js',
  'test/restore-overwrite.test.mjs',
  'test/upload.test.mjs',
  'test/wal-visibility-trace.test.mjs',
  '.planning/milestones/v3.24-phases/164-flk-06-upload-completion-cleanup/diagnostics/upload-preload.mjs',
  'scripts/qualify/lane-runner.mjs',
]);

export const SEALED_BY = 'scripts/qualify/seal-candidate.mjs (167-05) — written once, never silently rewritten';

function sha256Hex(buf) {
  return createHash('sha256').update(buf).digest('hex');
}

function git(args) {
  return execFileSync('git', args, { cwd: REPO_ROOT, encoding: 'utf8' }).trim();
}

export function usageText() {
  return [
    'usage: node scripts/qualify/seal-candidate.mjs [--out <dir>] [--verify-drift] [--help]',
    '',
    '  --out <dir>       target directory for 167-SEAL.json (default: the phase evidence dir)',
    '  --verify-drift    re-assert post-seal drift: git diff --exit-code <candidateSha> HEAD',
    '                    (excluding .planning); exits non-zero on any drift',
    '  --help            this usage',
    '',
    'The seal is ONE-SHOT: a second write at the same target is refused with exit 1.',
  ].join('\n');
}

function parseArgs(argv) {
  const value = {};
  const rest = [];
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--out') {
      const next = argv[++i];
      if (next === undefined) return { error: '--out requires a directory argument' };
      value.out = next;
    } else if (arg === '--verify-drift') {
      value.verifyDrift = true;
    } else if (arg === '--help') {
      value.help = true;
    } else {
      rest.push(arg);
    }
  }
  return { value, rest };
}

/* Pin digests for the fixed input set. A missing input is recorded honestly
 * ({missing:true} + missingInputs) — never silently skipped, never faked. */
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

/* One-shot seal. Returns the exit code: 0 on success, 1 on refusal
 * (record exists) or on any missing git state. */
export function seal({ outDir, root = REPO_ROOT } = {}) {
  if (!outDir) {
    console.error('seal-candidate: --out <dir> is required (tests must never consume the real record)');
    console.error(usageText());
    return 2;
  }
  fs.mkdirSync(outDir, { recursive: true });
  const target = path.join(outDir, SEAL_FILENAME);
  if (fs.existsSync(target)) {
    console.error(`seal-candidate: refusing — record already exists at ${target} (the seal is one-shot)`);
    return 1;
  }
  let candidateSha;
  let treeSha;
  try {
    candidateSha = git(['rev-parse', 'HEAD']);
    treeSha = git(['rev-parse', 'HEAD^{tree}']);
  } catch (err) {
    console.error(`seal-candidate: git identity unavailable: ${err && err.message ? err.message : err}`);
    return 1;
  }
  const { files, missingInputs } = pinFiles(root);
  const record = {
    sealedBy: SEALED_BY,
    candidateSha,
    treeSha,
    node: process.version,
    platform: process.platform,
    wall: new Date().toISOString(),
    files,
    missingInputs,
  };
  /* Atomic one-shot write: tmp file + rename inside the target dir. */
  const tmp = path.join(outDir, `.${SEAL_FILENAME}.tmp-${process.pid}`);
  fs.writeFileSync(tmp, `${JSON.stringify(record, null, 2)}\n`);
  fs.renameSync(tmp, target);
  console.log(`seal-candidate: wrote ${target}`);
  if (missingInputs.length > 0) {
    console.error(`seal-candidate: WARNING — ${missingInputs.length} pinned input(s) missing at seal time: ${missingInputs.join(', ')}`);
  }
  return 0;
}

/* Post-seal drift re-assertion. Reads candidateSha from the existing record
 * and runs git diff --exit-code <candidateSha> HEAD -- . ':!.planning'.
 * Returns the exit code: 0 clean, 1 on drift / missing record / unknown
 * revision (a fabricated SHA is drift, never a vacuous pass). */
export function verifyDrift({ outDir } = {}) {
  if (!outDir) {
    console.error('seal-candidate: --out <dir> is required');
    console.error(usageText());
    return 2;
  }
  const target = path.join(outDir, SEAL_FILENAME);
  if (!fs.existsSync(target)) {
    console.error(`seal-candidate: no seal record at ${target} — nothing to re-assert`);
    return 1;
  }
  let record;
  try {
    record = JSON.parse(fs.readFileSync(target, 'utf8'));
  } catch (err) {
    console.error(`seal-candidate: seal record unreadable: ${err && err.message ? err.message : err}`);
    return 1;
  }
  const candidateSha = record.candidateSha;
  if (typeof candidateSha !== 'string' || !/^[0-9a-f]{40}$/.test(candidateSha)) {
    console.error(`seal-candidate: record has no full candidateSha — refusing to verify drift`);
    return 1;
  }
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
}

export async function main(argv) {
  const args = argv[0] === 'seal-candidate' ? argv.slice(1) : argv.slice();
  const parsed = parseArgs(args);
  if (parsed.error) {
    console.error(`seal-candidate: ${parsed.error}`);
    console.error(usageText());
    return 2;
  }
  if (parsed.value.help) {
    console.log(usageText());
    return 0;
  }
  if (parsed.rest.length > 0) {
    console.error(`seal-candidate: unexpected positional argument(s): ${parsed.rest.join(' ')}`);
    console.error(usageText());
    return 2;
  }
  const outDir = parsed.value.out ? path.resolve(parsed.value.out) : DEFAULT_OUT_DIR;
  if (parsed.value.verifyDrift) return verifyDrift({ outDir });
  return seal({ outDir });
}

const invokedDirectly = Boolean(process.argv[1]) && pathToFileURL(process.argv[1]).href === import.meta.url;
if (invokedDirectly) {
  main(process.argv.slice(2)).then(code => {
    process.exitCode = Number(code) || 0;
  });
}
