#!/usr/bin/env node
/* =====================================================================
   scripts/qualify/verify-ledger.mjs — read-only append-only ledger proof.

   Phase 167 Plan 06 (T-167-10). The instrument 167-14 runs at close and
   167-15 re-asserts. Given --file (the 167 evidence manifest) and --out
   (the verdict JSON), it re-proves four boundaries READ-ONLY:

     appendOnly   the sealed prefix — every byte of the file as committed
                  at HEAD (taken from `git show HEAD:<file>`; empty when
                  the file is not yet committed, i.e. everything is new
                  append) — is byte-identical to the current file's first
                  N bytes. A rewritten or truncated prior line fails.
     pathSafety   every artifact path on every row is relative, contains
                  no `..`, and resolves under the phase dir.
     redaction    the 165 idiom (imported from retire.mjs, never copied):
                  no raw 36-char id and no credentialed DSN in any row —
                  reported as the string 'clean' or 'hit'.
     kinds        every row's kind is in the 167-LOCAL allowlist shared
                  from retire.mjs (imported, never copied — two copies
                  drift; one copy is the single point of truth).

   The verdict { ok, appendOnly, pathSafety, redaction, kinds, rows }
   is emitted as ONE JSON document (pretty-printed) to --out, and the
   process exits 0 only when ok is true, 1 on any refused boundary, 2 on
   usage problems. The word of honour this tool lives by: a verifier that
   could mutate its input cannot be trusted to report — it NEVER modifies
   --file or any row it reads (its test suite sha256s the input before and
   after a run), and it writes exactly one thing: its own --out verdict.

   `--sealed-prefix-file <path>` overrides the `git show` source of the
   sealed prefix (test convenience, and the hook 167-15 uses to re-assert
   the recorded manifestPrefixBytes/manifestPrefixSha256 after a commit
   makes the HEAD comparison vacuous).

   Dispatch contract (167-05): the frozen verb map routes
   `npm run qualify -- verify-ledger --file … --out …` here with the verb
   token KEPT in argv; a leading positional equal to verify-ledger is
   dropped, so both spellings parse identically. main(argv) is exported
   and import-safe (the guard below never runs the verifier on import).
   ===================================================================== */
import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import console from 'node:console';
import { spawnSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { KINDS, assertRedacted } from './retire.mjs';

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const PHASE_DIR = path.join(REPO_ROOT, '.planning/phases/167-integrated-qualification-ledger-closure');

/* Artifact-path safety, mirror of the writer's confinement: relative, no
 * `..`, resolving under the phase dir. Absolute paths escape outright. */
export function artifactProblems(row, phaseDir = PHASE_DIR) {
  const problems = [];
  const refs = [];
  if (typeof row.artifact === 'string') refs.push(['artifact', row.artifact]);
  if (Array.isArray(row.artifacts)) {
    row.artifacts.forEach((a, i) => {
      if (typeof a === 'string') refs.push([`artifacts[${i}]`, a]);
    });
  }
  for (const [field, ref] of refs) {
    if (path.isAbsolute(ref)) {
      problems.push(`${field} ${ref} is absolute — artifact paths must stay under the phase dir`);
      continue;
    }
    const rel = path.relative(phaseDir, path.resolve(phaseDir, ref));
    if (rel.startsWith('..') || path.isAbsolute(rel)) {
      problems.push(`${field} ${ref} resolves outside the phase dir`);
    }
  }
  return problems;
}

/* The sealed prefix: the file's bytes as committed at HEAD. A file that
 * HEAD does not know yet has an empty sealed prefix (everything is a
 * legitimate new append). Overridable for tests and for the post-commit
 * re-assertion. Returns { bytes, source } or null when unreadable. */
export function sealedPrefix(fileAbs, repoRoot = REPO_ROOT, overridePath = null) {
  if (overridePath) {
    return { bytes: fs.readFileSync(overridePath), source: overridePath };
  }
  const rel = path.relative(repoRoot, fileAbs);
  if (rel.startsWith('..') || path.isAbsolute(rel)) return { bytes: Buffer.alloc(0), source: '(outside repo)' };
  const res = spawnSync('git', ['-C', repoRoot, 'show', `HEAD:${rel.split(path.sep).join('/')}`], {
    maxBuffer: 64 * 1024 * 1024,
  });
  if (res.status !== 0) return { bytes: Buffer.alloc(0), source: '(uncommitted)' };
  return { bytes: res.stdout, source: `HEAD:${rel}` };
}

function usageText() {
  return [
    'usage: node scripts/qualify/verify-ledger.mjs --file <manifest.jsonl>',
    '                                              --out <verdict.json>',
    '                                              [--sealed-prefix-file <prefix.jsonl>]',
    '                                              [--help]',
    '',
    'Read-only append-only proof over a 167 evidence ledger: every row',
    'parses, every kind is in the shared 167-local allowlist, the sealed',
    'prefix (the committed bytes of --file) is byte-identical to the',
    'current file\'s first N bytes — prior lines are append-only, never',
    'rewritten — every artifact path stays under the phase dir, and the',
    'redaction assert holds. Writes ONLY its own --out verdict JSON:',
    '{ ok, appendOnly, pathSafety, redaction, kinds, rows }. The verified',
    'ledger is never modified; a corrupt line or any failed boundary exits',
    'non-zero (usage problems exit 2).',
  ].join('\n');
}

function parseArgs(args) {
  const BOOL_FLAGS = ['--help', '-h'];
  const VALUE_FLAGS = ['--file', '--out', '--sealed-prefix-file'];
  const out = { flags: {}, values: {} };
  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (BOOL_FLAGS.includes(arg)) {
      out.flags[arg.slice(2)] = true;
    } else if (VALUE_FLAGS.includes(arg)) {
      const v = args[++i];
      if (v === undefined || v.startsWith('--')) return { error: `${arg} requires a value` };
      out.values[arg.slice(2)] = v;
    } else {
      return { error: `unknown argument "${arg}"` };
    }
  }
  return { value: out };
}

/* Library entry. Returns the verdict object; main() turns it into the
 * exit code. `verifyLedger` is exported so the suite can drive it
 * directly where the CLI would be redundant. */
export function verifyLedger({ file, prefixOverride = null, phaseDir = PHASE_DIR, repoRoot = REPO_ROOT }) {
  const kinds = [];
  const kindProblems = [];
  const pathProblems = [];
  const redactionProblems = [];
  const parseProblems = [];
  let rows = 0;

  const text = fs.readFileSync(file, 'utf8');
  const lines = text.split('\n').filter(l => l.length > 0);
  for (let i = 0; i < lines.length; i++) {
    let row;
    try {
      row = JSON.parse(lines[i]);
    } catch (err) {
      parseProblems.push(`line ${i + 1} does not parse: ${err.message}`);
      continue;
    }
    rows++;
    if (row == null || typeof row !== 'object' || Array.isArray(row)) {
      parseProblems.push(`line ${i + 1} is not a JSON object`);
      continue;
    }
    if (typeof row.kind !== 'string' || !KINDS.includes(row.kind)) {
      kindProblems.push(`line ${i + 1} kind ${JSON.stringify(row.kind ?? null)} is outside the 167-local allowlist (${KINDS.join(', ')})`);
    } else if (!kinds.includes(row.kind)) {
      kinds.push(row.kind);
    }
    pathProblems.push(...artifactProblems(row, phaseDir).map(p => `line ${i + 1}: ${p}`));
    try {
      assertRedacted(row);
    } catch (err) {
      redactionProblems.push(`line ${i + 1}: ${err.message}`);
    }
  }

  const sealed = sealedPrefix(path.resolve(file), repoRoot, prefixOverride);
  const appendProblems = [];
  if (sealed.bytes.length > text.length) {
    appendProblems.push(`the file is ${text.length} bytes but the sealed prefix holds ${sealed.bytes.length} — prior rows were truncated`);
  } else if (!Buffer.from(text, 'utf8').subarray(0, sealed.bytes.length).equals(sealed.bytes)) {
    appendProblems.push(`the first ${sealed.bytes.length} bytes differ from the sealed prefix (${sealed.source}) — a prior line was rewritten`);
  }

  const verdict = {
    ok: parseProblems.length === 0 && kindProblems.length === 0
      && pathProblems.length === 0 && redactionProblems.length === 0
      && appendProblems.length === 0,
    appendOnly: appendProblems.length === 0,
    pathSafety: pathProblems.length === 0,
    redaction: redactionProblems.length === 0 ? 'clean' : 'hit',
    kinds,
    rows,
    parseErrors: parseProblems.length,
    sealedPrefixSource: sealed.source,
    sealedPrefixBytes: sealed.bytes.length,
    problems: [...parseProblems, ...kindProblems, ...pathProblems, ...redactionProblems, ...appendProblems],
  };
  return verdict;
}

async function main(argv) {
  const args = Array.isArray(argv) ? [...argv] : [];
  if (args[0] === 'verify-ledger') args.shift(); // drop the verb token if dispatched
  const parsed = parseArgs(args);
  const usage = () => console.error(usageText());
  if (parsed.error || args.length === 0) {
    if (parsed.error) console.error(`verify-ledger: ${parsed.error}`);
    usage();
    return 2;
  }
  const { flags, values } = parsed.value;
  if (flags.help) {
    console.log(usageText());
    return 0;
  }
  const missing = [];
  if (!values.file) missing.push('--file <manifest.jsonl>');
  if (!values.out) missing.push('--out <verdict.json>');
  if (missing.length > 0) {
    console.error(`verify-ledger: missing required flag(s): ${missing.join(', ')}`);
    usage();
    return 2;
  }
  const file = path.resolve(values.file);
  if (!fs.existsSync(file)) {
    console.error(`verify-ledger: --file does not exist: ${values.file}`);
    return 2;
  }
  if (values.out.includes('..')) {
    console.error('verify-ledger: --out must not traverse directories');
    return 2;
  }
  const out = path.resolve(values.out);
  const verdict = verifyLedger({
    file,
    prefixOverride: values['sealed-prefix-file'] ? path.resolve(values['sealed-prefix-file']) : null,
  });
  fs.writeFileSync(out, `${JSON.stringify(verdict, null, 2)}\n`);
  if (verdict.ok) {
    console.log(`LEDGER_VERIFY_OK rows=${verdict.rows} kinds=${verdict.kinds.join(',')} sealedPrefix=${verdict.sealedPrefixBytes}B (${verdict.sealedPrefixSource}) — verdict written to ${path.relative(REPO_ROOT, out)}`);
    return 0;
  }
  console.error(`LEDGER_VERIFY_REFUSED:\n  - ${verdict.problems.join('\n  - ')}`);
  console.error(`verdict written to ${path.relative(REPO_ROOT, out)}`);
  return 1;
}

export { main };

const invokedDirectly = Boolean(process.argv[1]) && pathToFileURL(process.argv[1]).href === import.meta.url;
if (invokedDirectly) {
  main(process.argv.slice(2)).then(code => {
    process.exitCode = Number(code) || 0;
  });
}
