#!/usr/bin/env node
/* =====================================================================
   scripts/qualify/retire.mjs — the verbatim-trigger retirement writer.

   Phase 167 Plan 06 (T-167-10). Consumed by 167-14 to append the three
   `kind:"retirement"` rows (WAL-02 watch retirement, D89-01 trigger
   consumption, FLK-03 trigger consumption) into THIS phase's evidence
   manifest — never by hand-editing the manifest, and never into an
   upstream phase's ledger (their allowlists reject foreign kinds, which
   is exactly the point; a wrong-file write is a repudiation fault).

   Row contract (pinned — 167-14 re-reads `source` at ledger time and
   requires `fs.readFileSync(r.source)` to still contain
   `triggerTextVerbatim` as a raw substring):

     { kind: 'retirement',
       trigger: 'WAL-02' | 'D89-01' | 'FLK-03',
       source: <repo-relative path of the sealed file the text came from>,
       triggerTextVerbatim: <raw substring of source>,
       joinedDigest: <sha256 recomputed from the source file's bytes>,
       ownerReceipt: <the owner receipt transcribed verbatim>,
       candidateSha: <64-hex>,
       at: <ISO timestamp> }

   Refusals (exit 1, nothing written):
     - the trigger name is outside {WAL-02, D89-01, FLK-03}
     - the source file is missing, absolute, or escapes the repo
     - the supplied text is not a verbatim substring of the sealed source
       (whitespace-only differences are tolerated for LOCATING the text,
       but the recorded `triggerTextVerbatim` is always the raw slice from
       the source, so a downstream re-read always matches byte-for-byte —
       a paraphrase can never be written)
     - --expected-digest is given and the recomputed source sha256 does
       not match the digest sealed upstream (Pattern P4: the receipt is
       joined to the existing sealed digest)
     - the row fails the redaction assert (165 idiom: a raw 36-char id or
       a credentialed DSN in a durable row is a hard error)
     - any artifact path is absolute or escapes the phase dir
     - the --out target smells like an upstream phase's manifest

   The 167-local allowlist is exported as KINDS so verify-ledger.mjs
   shares ONE constant instead of copying it (two copies drift; one copy
   is the single point of truth for what this phase's ledger accepts).

   --dry-run prints the row that WOULD be appended and writes nothing.

   Dispatch contract (167-05): this module is not in the frozen verb map
   (167-14 calls it directly), but a leading `retire` token is dropped
   anyway so both spellings parse identically. Exported main(argv) is
   import-safe (the guard below never runs the writer on import).
   ===================================================================== */
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import console from 'node:console';
import { fileURLToPath, pathToFileURL } from 'node:url';

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const PHASE_DIR = path.join(REPO_ROOT, '.planning/phases/167-integrated-qualification-ledger-closure');
const DEFAULT_MANIFEST = path.join(PHASE_DIR, 'evidence', '167-EVIDENCE-MANIFEST.jsonl');

const sha256Hex = buf => createHash('sha256').update(buf).digest('hex');
const isSha256 = v => typeof v === 'string' && /^[0-9a-f]{64}$/.test(v);

/* The 167-LOCAL allowlist. NOT a copy of any upstream phase's list: these
 * are the only kinds this phase's manifest accepts, and the single shared
 * source of truth for verify-ledger.mjs (imported, never copied). */
export const KINDS = Object.freeze([
  'seal',
  'proof-slot',
  'gate',
  'retirement',
  'receipt',
  'contrast',
  'contrast-declaration',
  'contrast-summary',
  'sc1-audit',
  'sc1-audit-lane',
  'hygiene',
  'proof-verdict',
  'provenance',
  'sc1-waiver',
  'proof-verdict-summary',
]);

const TRIGGERS = Object.freeze(['WAL-02', 'D89-01', 'FLK-03']);

/* Redaction assert — the 165 driver idiom, copied (that module cannot be
 * imported, it executes main() at load): a raw 36-char id or a
 * credentialed DSN in a durable row is a hard error. */
export function assertRedacted(row) {
  const s = JSON.stringify(row);
  if (/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i.test(s)) {
    throw new Error('redaction violation: raw 36-char id present in a durable row');
  }
  if (/postgres(?:ql)?:\/\/\S+:\S+@/.test(s)) {
    throw new Error('redaction violation: DSN present in a durable row');
  }
  return true;
}

/* Artifact path confinement: relative, no `..`, and resolving under the
 * phase dir. Absolute paths and traversal escapes are refused outright. */
export function assertArtifactPaths(row, phaseDir = PHASE_DIR) {
  const refs = [];
  if (typeof row.artifact === 'string') refs.push(row.artifact);
  if (Array.isArray(row.artifacts)) refs.push(...row.artifacts.filter(a => typeof a === 'string'));
  for (const ref of refs) {
    if (path.isAbsolute(ref)) {
      throw new Error(`artifact path escape: ${ref} is absolute — artifact paths must stay under the phase dir`);
    }
    const resolved = path.resolve(phaseDir, ref);
    const rel = path.relative(phaseDir, resolved);
    if (rel.startsWith('..') || path.isAbsolute(rel)) {
      throw new Error(`artifact path escape: ${ref} resolves outside the phase dir`);
    }
  }
  return true;
}

/* Whitespace-tolerant verbatim location. Returns the RAW slice of `source`
 * that matches `text` (so the recorded text is always a byte-exact
 * substring of the source), or null when no raw OR whitespace-normalized
 * match exists — a paraphrase never resolves. The fallback turns each run
 * of whitespace in the query into \s+, so trailing-space slop, doubled
 * spaces and line wraps all locate the same passage. */
export function locateVerbatim(sourceText, text) {
  if (!text || text.length === 0) return null;
  if (sourceText.includes(text)) return text;
  const norm = s => s.replace(/\s+/g, ' ').trim();
  const needle = norm(text);
  if (!needle) return null;
  const escape = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const pattern = needle.split(' ').map(escape).join('\\s+');
  const m = new RegExp(pattern).exec(sourceText);
  return m ? m[0] : null;
}

function usageText() {
  return [
    'usage: node scripts/qualify/retire.mjs --trigger <WAL-02|D89-01|FLK-03>',
    '                                       --source <repo-relative sealed file>',
    '                                       --text <verbatim trigger text>',
    '                                       --receipt <owner receipt>',
    '                                       [--candidate <sha>] [--expected-digest <sha>]',
    '                                       [--artifact <path>]... [--out <manifest>]',
    '                                       [--dry-run] [--help]',
    '',
    'Writes ONE kind:"retirement" row into THIS phase\'s evidence manifest,',
    'quoting the trigger text VERBATIM out of the sealed source (a paraphrase',
    'is refused, exit 1, nothing written) and joining the owner receipt to',
    "the source's recomputed sha256. --dry-run prints the row and appends",
    'nothing. --text-file/--receipt-file read long values from a file.',
    'Upstream phase ledgers are never a write target; artifact paths must',
    'stay under the phase dir.',
  ].join('\n');
}

function parseArgs(args) {
  const BOOL_FLAGS = ['--dry-run', '--help', '-h'];
  const VALUE_FLAGS = [
    '--trigger',
    '--source',
    '--text',
    '--text-file',
    '--receipt',
    '--receipt-file',
    '--candidate',
    '--expected-digest',
    '--artifact',
    '--out',
  ];
  const out = { flags: {}, values: {}, multi: {} };
  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (BOOL_FLAGS.includes(arg)) {
      out.flags[arg.slice(2)] = true;
    } else if (VALUE_FLAGS.includes(arg)) {
      const v = args[++i];
      if (v === undefined || v.startsWith('--')) return { error: `${arg} requires a value` };
      if (arg === '--artifact') (out.multi.artifact ??= []).push(v);
      else out.values[arg.slice(2)] = v;
    } else {
      return { error: `unknown argument "${arg}"` };
    }
  }
  return { value: out };
}

/* Library entry: build the retirement row or return { refused, reasons }. */
export function buildRetirementRow({ trigger, source, text, receipt, candidateSha, expectedDigest, artifacts = [] }) {
  const reasons = [];
  if (!TRIGGERS.includes(trigger)) {
    reasons.push(`trigger ${JSON.stringify(trigger ?? null)} is outside ${TRIGGERS.join('|')}`);
  }
  if (!source || typeof source !== 'string') {
    reasons.push('--source is mandatory — every row records where its text came from');
    return { refused: true, reasons };
  }
  if (path.isAbsolute(source)) {
    reasons.push(`--source ${source} is absolute — the source must be repo-relative`);
    return { refused: true, reasons };
  }
  const sourceAbs = path.resolve(REPO_ROOT, source);
  const rel = path.relative(REPO_ROOT, sourceAbs);
  if (rel.startsWith('..') || path.isAbsolute(rel)) {
    reasons.push(`--source ${source} resolves outside the repository`);
    return { refused: true, reasons };
  }
  if (!fs.existsSync(sourceAbs)) {
    reasons.push(`--source does not exist: ${source}`);
    return { refused: true, reasons };
  }
  if (!text || typeof text !== 'string') {
    reasons.push('--text is mandatory — the trigger text is quoted, never paraphrased');
  }
  if (!receipt || typeof receipt !== 'string') {
    reasons.push('--receipt is mandatory — the owner receipt joins the row');
  }
  if (candidateSha !== undefined && !isSha256(candidateSha)) {
    reasons.push('--candidate must be a 64-hex SHA');
  }
  if (reasons.length > 0) return { refused: true, reasons };

  const sourceBytes = fs.readFileSync(sourceAbs);
  const joinedDigest = sha256Hex(sourceBytes);
  if (expectedDigest !== undefined && !isSha256(expectedDigest)) {
    reasons.push('--expected-digest must be a 64-hex SHA');
  } else if (expectedDigest !== undefined && expectedDigest !== joinedDigest) {
    reasons.push(
      `--expected-digest does not match the recomputed source sha256 (${source}: expected ${expectedDigest.slice(0, 8)}…, recomputed ${joinedDigest.slice(0, 8)}…) — the sealed upstream digest moved`,
    );
  }
  const verbatim = locateVerbatim(sourceBytes.toString('utf8'), text);
  if (!verbatim) {
    reasons.push(`the supplied text is not a verbatim substring of ${source} — a paraphrase can never be written`);
  }
  if (reasons.length > 0) return { refused: true, reasons };

  const row = {
    kind: 'retirement',
    trigger,
    source: rel.split(path.sep).join('/'),
    triggerTextVerbatim: verbatim,
    joinedDigest,
    ownerReceipt: receipt,
    ...(candidateSha !== undefined ? { candidateSha } : {}),
    ...(artifacts.length > 0 ? { artifacts } : {}),
    at: new Date().toISOString(),
  };
  return { refused: false, row };
}

async function main(argv) {
  const args = Array.isArray(argv) ? [...argv] : [];
  if (args[0] === 'retire') args.shift(); // drop the verb token if dispatched
  const parsed = parseArgs(args);
  if (parsed.error || args.length === 0) {
    if (parsed.error) console.error(`retire: ${parsed.error}`);
    console.error(usageText());
    return 2;
  }
  const { flags, values, multi } = parsed.value;
  if (flags.help) {
    console.log(usageText());
    return 0;
  }
  const missing = [];
  if (!values.trigger) missing.push('--trigger <WAL-02|D89-01|FLK-03>');
  if (!values.source) missing.push('--source <repo-relative sealed file>');
  if (!values.text && !values['text-file']) missing.push('--text <verbatim trigger text>');
  if (!values.receipt && !values['receipt-file']) missing.push('--receipt <owner receipt>');
  if (missing.length > 0) {
    console.error(`retire: missing required flag(s): ${missing.join(', ')}`);
    console.error(usageText());
    return 2;
  }

  let text = values.text;
  if (!text && values['text-file']) {
    const p = path.resolve(values['text-file']);
    if (!fs.existsSync(p)) {
      console.error(`retire: --text-file does not exist: ${values['text-file']}`);
      return 2;
    }
    text = fs.readFileSync(p, 'utf8');
  }
  let receipt = values.receipt;
  if (!receipt && values['receipt-file']) {
    const p = path.resolve(values['receipt-file']);
    if (!fs.existsSync(p)) {
      console.error(`retire: --receipt-file does not exist: ${values['receipt-file']}`);
      return 2;
    }
    receipt = fs.readFileSync(p, 'utf8').trim();
  }

  const built = buildRetirementRow({
    trigger: values.trigger,
    source: values.source,
    text,
    receipt,
    candidateSha: values.candidate,
    expectedDigest: values['expected-digest'],
    artifacts: multi.artifact ?? [],
  });
  if (built.refused) {
    console.error(`RETIRE_REFUSED:\n  - ${built.reasons.join('\n  - ')}`);
    return 1;
  }
  const row = built.row;

  try {
    assertRedacted(row);
    assertArtifactPaths(row);
  } catch (err) {
    console.error(`retire: ${err.message}`);
    return 1;
  }

  const rawOut = values.out ?? DEFAULT_MANIFEST;
  if (rawOut.includes('..')) {
    console.error('retire: --out must not traverse directories');
    return 2;
  }
  /* CR-01 (hardening): the guard is a phase-DIRECTORY invariant, not a
   * hand-listed regex. Any resolved target under another phase's dir whose
   * basename smells like an evidence manifest is refused — sealed upstream
   * ledgers (158/160/161/162/163/164/165/166/…) are never a write target
   * for this phase. The 167 phase's own manifest (default or explicit)
   * stays the only sanctioned manifest target. */
  const outPath = path.resolve(rawOut);
  const relOut = path.relative(REPO_ROOT, outPath).split(path.sep).join('/');
  const otherPhase = /^\.planning\/phases\/(\d+)[^/]*\//.exec(relOut);
  if (otherPhase && otherPhase[1] !== '167' && /EVIDENCE-MANIFEST/i.test(path.basename(outPath))) {
    console.error(`retire: phase-${otherPhase[1]} evidence manifest is never a write target for this phase`);
    return 1;
  }
  if (/^\d{3,4}-EVIDENCE-MANIFEST/i.test(path.basename(outPath)) && !outPath.startsWith(PHASE_DIR)) {
    console.error('retire: an upstream phase manifest is never a write target for this phase');
    return 1;
  }

  if (flags['dry-run']) {
    console.log(`RETIRE_DRY_RUN (nothing appended):\n${JSON.stringify(row, null, 2)}`);
    return 0;
  }
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.appendFileSync(outPath, `${JSON.stringify(row)}\n`);
  console.log(`RETIRE_OK ${row.trigger} — verbatim text joined to ${row.joinedDigest.slice(0, 8)}… appended to ${path.relative(REPO_ROOT, outPath)}`);
  return 0;
}

export { main };

const invokedDirectly = Boolean(process.argv[1]) && pathToFileURL(process.argv[1]).href === import.meta.url;
if (invokedDirectly) {
  main(process.argv.slice(2)).then(code => {
    process.exitCode = Number(code) || 0;
  });
}
