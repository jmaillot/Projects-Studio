#!/usr/bin/env node
/* =====================================================================
   scripts/qualify/lane-runner.mjs — the three-lane slot executor (167-07).

   D-13 forces full 20/20 re-runs for all three proof lanes at the 167
   sealed candidate. 164's sealed driver provably refuses there (its
   candidate block pins server.js b9104722… while the tree is 046a8d62…)
   and 161 has no driver at all, so this runner OWNS the slot execution
   (owner decision Q2, Route A — 167-DECISION-Q2.md). It never edits a
   sealed instrument: 164's driver.mjs, pins.json and candidate block stay
   byte-identical, and the FLK-06 batch reuses only the instrumentation
   vehicle (164 diagnostics/upload-preload.mjs via NODE_OPTIONS=--import).

   PINNED CLI (167-11/12 invoke it after the seal and cannot edit it):
     node scripts/qualify/lane-runner.mjs --lane <wal-02|flk-04|flk-06>
                                          --slots <n> --cohort <label>
                                          [--mode <seq|pair>]
                                          --candidate <sha>
                                          [--slot-start <k>]
                                          [--rows <jsonl>] [--out <dir>]
                                          [--allow-archive-write]
     --help  prints this usage and exits 0
     a missing required flag exits 2 with the usage line

   `--rows`/`--out` default from a FIXED per-lane table that matches the
   exact filenames the later plans consume — the row files are hyphen-less
   while the raw dirs keep the hyphen, so no single <lane-key> template
   can produce both:
     wal-02 → rows <write-root>/evidence/proof-wal02.jsonl, raw dir <write-root>/evidence/proof/wal-02/
     flk-04 → rows <write-root>/evidence/proof-flk04.jsonl, raw dir <write-root>/evidence/proof/flk-04/
     flk-06 → rows <write-root>/evidence/proof-flk06.jsonl, raw dir <write-root>/evidence/proof/flk-06/
   CR-03: the WRITE root defaults to the calling phase
   (.planning/phases/168-qualify-instrument-review-fixes) and moves
   wholesale with GSD_QUALIFY_EVIDENCE_ROOT — the archived milestone is a
   read-only source of truth, and main() refuses any write target inside
   .planning/milestones/ unless --allow-archive-write is passed.
   The per-slot raw directory is <out>/<cohortSlug>/<slot>/ where cohortSlug
   replaces every character outside [A-Za-z0-9] with '-' (cohort
   `SQLite/WAL-SEQ` → `SQLite-WAL-SEQ`), and the WAL adapter writes its
   trace to <that dir>/wal-trace.jsonl through GSD_WAL_TRACE_OUT — which is
   why 167-12 finds traces at evidence/proof/wal-02/<cohort-slug>/<slot>/
   without passing a path.

   Security (T-167-11): every slot spawns an argv ARRAY — never a shell
   string, never a composed command, never a recipe interpolated into a
   shell. There is no shell-out anywhere in this module by design: no shell
   strings, no composed commands, no child-process exec family.
   Each adapter scrubs the ordinary gate's opt-ins (MINIO_*, VSFTPD_*,
   SAMBATEST_*, ambient DB_URL/POSTGRES_TEST_URL — kept only where the
   lane needs them) and the other lanes' trace variables before spawning.
   T-167-13: GSD_WAL_TRACE_PG_URL is read from the environment ONLY —
   never a literal, never an argv element, never echoed.

   Dispatch contract (pinned in 167-05): exports main(argv) and drops a
   leading `lane` token; import-safe via the invokedDirectly guard. Zero
   installs: node: built-ins only (T-167-SC).
   ===================================================================== */
import { createHash } from 'node:crypto';
import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import process from 'node:process';
import console from 'node:console';
import { fileURLToPath, pathToFileURL } from 'node:url';

import { assertRedacted } from './retire.mjs';
import { PINNED_INPUTS } from './seal-candidate.mjs';

const MODULE_PATH = fileURLToPath(import.meta.url);
const REPO_ROOT = path.resolve(path.dirname(MODULE_PATH), '..', '..');
/* CR-02: the v3.24 archive (ca9edfd3) moved phases 160–167 under
 * .planning/milestones/v3.24-phases/ — only 168-* remains under
 * .planning/phases/. Every phase-rooted constant resolves through
 * resolvePhaseDir so the runner reads the layout that actually exists
 * and never mkdir-resurrects a phantom evidence tree beside the real
 * archived one (appendRows/executeSlot use recursive:true). */
const ARCHIVE_ROOT = path.join(REPO_ROOT, '.planning', 'milestones', 'v3.24-phases');
/* WR-01 (194 review, closed in the v3.31 debt pass): the CR-03 WRITE guard
 * covers the WHOLE .planning/milestones/ tree — a sibling milestone directory
 * (e.g. v3.25-phases) is preserved evidence exactly like the v3.24 archive.
 * READS (resolvePhaseDir, READ_PHASE_DIR, SEAL_PATH) stay on ARCHIVE_ROOT. */
const MILESTONES_ROOT = path.join(REPO_ROOT, '.planning', 'milestones');
const resolvePhaseDir = slug => {
  const archived = path.join(ARCHIVE_ROOT, slug);
  return fs.existsSync(archived) ? archived : path.join(REPO_ROOT, '.planning', 'phases', slug);
};
/* Reads: the archived milestone is the source of truth for sealed
 * references — the seal is READ here, never rewritten. */
const READ_PHASE_DIR = resolvePhaseDir('167-integrated-qualification-ledger-closure');
const SEAL_PATH = path.join(READ_PHASE_DIR, 'evidence', '167-SEAL.json');
/* NV3: the seal path relative to the repo root so a fixture root can carry
 * its own seal (the identity checks target any injected root). */
const SEAL_REL = path.relative(REPO_ROOT, SEAL_PATH);
const sealPathForRoot = root => path.join(root, SEAL_REL);
/* CR-03: reads and writes are SEPARATE roots — the same policy gate.mjs
 * applies. The CR-02 resolution pointed EVERY phase-rooted constant into
 * the archive, so a default lane run appended to (and its executeSlot
 * re-opened with 'w', truncating) the git-tracked evidence the archive
 * preserves. Lane WRITES now resolve under WRITE_ROOT: the calling phase
 * (168) by default, moved per invocation by GSD_QUALIFY_EVIDENCE_ROOT.
 * main() additionally REFUSES any write target inside
 * .planning/milestones/ unless --allow-archive-write is passed. */
const WRITE_ROOT = process.env.GSD_QUALIFY_EVIDENCE_ROOT
  ? path.resolve(REPO_ROOT, process.env.GSD_QUALIFY_EVIDENCE_ROOT)
  : resolvePhaseDir('168-qualify-instrument-review-fixes');
const WRITE_EVIDENCE_DIR = path.join(WRITE_ROOT, 'evidence');
const insideArchive = p => {
  const rel = path.relative(MILESTONES_ROOT, path.resolve(p));
  return rel === '' || (!rel.startsWith('..') && !path.isAbsolute(rel));
};
const PROOF_CAP = 20;

/* 164's instrumentation vehicle — reused, never edited (Q2 Route A). */
const PRELOAD_PATH = path.join(resolvePhaseDir('164-flk-06-upload-completion-cleanup'), 'diagnostics', 'upload-preload.mjs');
/* 163's pinned selector constant — read, never duplicated. */
const CAPTURE_LOCK_PATH = path.join(resolvePhaseDir('163-flk-04-restore-lock-lifecycle'), 'diagnostics', 'capture-lock.mjs');

/* FIXED per-lane default table (must_haves): row files hyphen-less, raw
 * dirs keep the hyphen. Paths are relative to the WRITE evidence dir
 * (CR-03 — resolveLaneTargets joins them under WRITE_EVIDENCE_DIR, never
 * the archived milestone). */
export const LANE_DEFAULTS = Object.freeze({
  'wal-02': Object.freeze({ rows: 'proof-wal02.jsonl', out: 'proof/wal-02' }),
  'flk-04': Object.freeze({ rows: 'proof-flk04.jsonl', out: 'proof/flk-04' }),
  'flk-06': Object.freeze({ rows: 'proof-flk06.jsonl', out: 'proof/flk-06' }),
});

const LANES = Object.keys(LANE_DEFAULTS);
const WAL_TEST = 'test/wal-visibility-trace.test.mjs';
const WAL_PAIR_TEST = 'test/group-mappings-api.test.mjs';
const FLK04_TEST_FILE = 'test/restore-overwrite.test.mjs';
const FLK04_PRODUCT_FILES = Object.freeze(['server.js', 'export/restore.js', FLK04_TEST_FILE]);
const FLK06_SELECTOR = 'uploadTooLarge 413';
const FLK06_TEST_FILE = 'test/upload.test.mjs';
/* 164's driver NEED_STAGES (:2947) — the seam stages a complete slot shows. */
const FLK06_NEED_STAGES = Object.freeze([
  'writer-open',
  'overflow-detect',
  'writer-destroy-issued',
  'writer-close',
  'unlink-issued',
  'unlink-complete',
  'reject-emitted',
  'response-written',
]);
const FLK06_CONTRACT_ORDER = Object.freeze(['writer-close', 'unlink-complete', 'reject-emitted', 'response-written']);
const SLOT_TIMEOUT_MS = 240_000;

const sha256Hex = buf => createHash('sha256').update(buf).digest('hex');
/* The seal contract: seal-candidate.mjs records `git rev-parse HEAD` — a
 * 40-hex git SHA. The candidate slot accepts BOTH the seal's 40-hex git SHA
 * and a 64-hex SHA-256 (Q7 Route A). Nothing else is loosened. */
export const isCandidateSha = v => typeof v === 'string' && /^[0-9a-f]{40}([0-9a-f]{24})?$/.test(v);
const fileDigest = p => sha256Hex(fs.readFileSync(p));

/* Default attested files for the flk-06 lane — path relative to the repo
   root, paired with the row field that records their raw sha256. */
const FLK06_ATTEST_FILES = Object.freeze([
  Object.freeze({ field: 'serverJsSha256', rel: 'server.js' }),
  Object.freeze({ field: 'uploadTestSha256', rel: FLK06_TEST_FILE }),
  Object.freeze({ field: 'preloadSha256', rel: path.relative(REPO_ROOT, PRELOAD_PATH) }),
]);

/* Sibling asserted-string site fix (194 review, closed in the v3.31 debt
   pass): the flk-06 attest block used to echo --candidate and hash whatever
   happened to be in the working tree, with no check that the tree WAS the
   candidate. Bind the identity before attesting: HEAD must equal the
   candidate commit and every attested file must be clean against it, so the
   recorded candidateHead names the bytes the slot was actually produced
   against. Fail closed (throw) on any mismatch. */
export function buildFlk06Attest(candidateSha, { root = REPO_ROOT, files = FLK06_ATTEST_FILES } = {}) {
  if (typeof candidateSha !== 'string' || !/^[0-9a-f]{40}$/.test(candidateSha)) {
    throw new Error(`flk-06 attestation requires a 40-hex git candidate commit, got "${candidateSha}"`);
  }
  const git = args => spawnSync('git', args, { cwd: root, encoding: 'utf8' });
  const headRes = git(['rev-parse', 'HEAD']);
  if (headRes.status !== 0) throw new Error('flk-06 attestation cannot resolve HEAD');
  const head = String(headRes.stdout || '').trim();
  if (head !== candidateSha) {
    throw new Error(`flk-06 attestation refused — HEAD ${head.slice(0, 8)}… is not candidate ${candidateSha.slice(0, 8)}…`);
  }
  /* NV3: bind the WHOLE non-.planning tree (tracked + untracked + index
   * flags) to the candidate, not just the three attested files — drift in
   * any other executed dependency is refused, not silently attested. */
  const treeRes = git(['rev-parse', `${candidateSha}^{tree}`]);
  if (treeRes.status !== 0) throw new Error('flk-06 attestation cannot resolve the candidate tree');
  const treeSha = String(treeRes.stdout || '').trim();
  const treeDiff = git(['diff', '--exit-code', candidateSha, '--', '.', ':!.planning']);
  if (treeDiff.status !== 0) {
    throw new Error(`flk-06 attestation refused — working tree differs from candidate ${candidateSha.slice(0, 8)}… outside .planning`);
  }
  const treeStatus = git(['status', '--porcelain', '--untracked-files=normal', '--', '.', ':!.planning']);
  if (treeStatus.status !== 0) throw new Error('flk-06 attestation cannot read git status for the tree');
  if (String(treeStatus.stdout || '').trim() !== '') {
    throw new Error(`flk-06 attestation refused — untracked or modified files outside .planning: ${String(treeStatus.stdout).trim().split('\n')[0]}`);
  }
  const flaggedRes = git(['ls-files', '-v', '--', '.', ':!.planning']);
  if (flaggedRes.status !== 0) throw new Error('flk-06 attestation cannot read git ls-files for the tree');
  const flagged = String(flaggedRes.stdout || '')
    .split('\n')
    .filter(l => l.length > 0 && /^[a-zS]/.test(l));
  if (flagged.length > 0) {
    throw new Error(`flk-06 attestation refused — index flags hide worktree drift: ${flagged.slice(0, 5).join(', ')}`);
  }
  const rels = files.map(f => f.rel);
  const dirty = git(['status', '--porcelain', '--untracked-files=normal', '--', ...rels]);
  if (dirty.status !== 0) throw new Error('flk-06 attestation cannot read git status for the attested files');
  if (String(dirty.stdout || '').trim() !== '') {
    throw new Error(
      `flk-06 attestation refused — attested files differ from candidate ${candidateSha.slice(0, 8)}…: ${String(dirty.stdout).trim().split('\n')[0]}`,
    );
  }
  const attest = { candidateHead: candidateSha, treeSha, treeClean: true };
  for (const { field, rel } of files) attest[field] = fileDigest(path.join(root, rel));
  attest.node = process.version;
  attest.platform = `${process.platform}/${process.arch}`;
  return attest;
}

/* NV3: bind ANY lane's executed tree to the sealed candidate before a slot
 * spawns. HEAD must equal the 40-hex candidate, the seal record must name
 * that candidate and its tree, the non-.planning worktree must be clean
 * (tracked, untracked, index-flag hidden drift all refused) and every
 * PINNED_INPUT — including the archived .planning preload — must exist and
 * match the candidate. Fail-closed: callers throw/refuse on any problem. */
export function laneIdentityProblems(candidateSha, { root = REPO_ROOT, sealPath = sealPathForRoot(root) } = {}) {
  const problems = [];
  if (typeof candidateSha !== 'string' || !/^[0-9a-f]{40}$/.test(candidateSha)) {
    return { ok: false, problems: [`candidate must be a 40-hex git commit for tree binding, got "${candidateSha}"`], treeSha: null };
  }
  const git = args => spawnSync('git', args, { cwd: root, encoding: 'utf8' });
  const headRes = git(['rev-parse', 'HEAD']);
  if (headRes.status !== 0) return { ok: false, problems: ['cannot resolve HEAD'], treeSha: null };
  const head = String(headRes.stdout || '').trim();
  if (head !== candidateSha) {
    problems.push(`HEAD ${head.slice(0, 8)}… is not candidate ${candidateSha.slice(0, 8)}…`);
  }
  const treeRes = git(['rev-parse', `${candidateSha}^{tree}`]);
  let treeSha = null;
  if (treeRes.status !== 0) problems.push(`candidate ${candidateSha} does not resolve to a commit tree`);
  else treeSha = String(treeRes.stdout || '').trim();
  if (!fs.existsSync(sealPath)) {
    problems.push(`seal record is absent at ${sealPath} — refusing to bind the lane without the sealed identity`);
  } else {
    try {
      const seal = JSON.parse(fs.readFileSync(sealPath, 'utf8'));
      if (!seal || typeof seal !== 'object' || Array.isArray(seal)) {
        problems.push(`seal record is not a JSON object at ${sealPath}`);
      } else {
        if (seal.candidateSha !== candidateSha) {
          problems.push(`candidate ${candidateSha} does not match the sealed candidate ${seal.candidateSha}`);
        }
        if (treeSha !== null && seal.treeSha !== treeSha) {
          problems.push(`sealed treeSha ${seal.treeSha} does not match candidate tree ${treeSha}`);
        }
      }
    } catch (err) {
      problems.push(`seal record unreadable at ${sealPath}: ${err?.message ?? err}`);
    }
  }
  const diff = git(['diff', '--exit-code', candidateSha, '--', '.', ':!.planning']);
  if (diff.status !== 0) problems.push(`working tree differs from candidate ${candidateSha} on non-planning paths`);
  const status = git(['status', '--porcelain', '--untracked-files=normal', '--', '.', ':!.planning']);
  if (status.status !== 0) problems.push(`git status failed: ${String(status.stderr || '').trim()}`);
  else if (String(status.stdout || '').trim() !== '') problems.push('untracked or modified files exist outside .planning');
  const flaggedRes = git(['ls-files', '-v', '--', '.', ':!.planning']);
  if (flaggedRes.status !== 0) problems.push(`git ls-files failed: ${String(flaggedRes.stderr || '').trim()}`);
  else {
    const flagged = String(flaggedRes.stdout || '')
      .split('\n')
      .filter(l => l.length > 0 && /^[a-zS]/.test(l));
    if (flagged.length > 0) {
      problems.push(`index flags hide worktree drift: ${flagged.slice(0, 5).join(', ')}${flagged.length > 5 ? `, +${flagged.length - 5} more` : ''}`);
    }
  }
  const missing = [];
  for (const rel of PINNED_INPUTS) {
    const abs = path.join(root, rel);
    if (!fs.existsSync(abs) || !fs.statSync(abs).isFile()) missing.push(rel);
  }
  if (missing.length > 0) problems.push(`pinned inputs missing from the worktree: ${missing.join(', ')}`);
  const pinnedDiff = git(['diff', '--exit-code', candidateSha, '--', ...PINNED_INPUTS]);
  if (pinnedDiff.status !== 0) problems.push(`pinned inputs differ from candidate ${candidateSha}`);
  const pinnedStatus = git(['status', '--porcelain', '--untracked-files=normal', '--', ...PINNED_INPUTS]);
  if (pinnedStatus.status !== 0) problems.push('git status failed for pinned inputs');
  else if (String(pinnedStatus.stdout || '').trim() !== '') {
    problems.push(`untracked or modified pinned inputs: ${String(pinnedStatus.stdout).trim().split('\n')[0]}`);
  }
  return { ok: problems.length === 0, problems, treeSha };
}

/* The durable per-slot attestation for wal-02 / flk-04 rows. */
export function buildLaneTreeAttest(candidateSha, { root = REPO_ROOT, sealPath = sealPathForRoot(root) } = {}) {
  const identity = laneIdentityProblems(candidateSha, { root, sealPath });
  if (!identity.ok) throw new Error(`lane identity refused — ${identity.problems.join('; ')}`);
  const files = {};
  for (const rel of PINNED_INPUTS) files[rel] = fileDigest(path.join(root, rel));
  return { candidateHead: candidateSha, treeSha: identity.treeSha, treeClean: true, files };
}

export function usageText() {
  return [
    'usage: node scripts/qualify/lane-runner.mjs --lane <wal-02|flk-04|flk-06>',
    '                                            --slots <n> --cohort <label>',
    '                                            [--mode <seq|pair>] --candidate <sha>',
    '                                            [--rows <jsonl>] [--out <dir>]',
    '',
    '  --lane <wal-02|flk-04|flk-06>   the proof lane to run (required)',
    '  --slots <n>                     how many first-attempt slots 1..20 (required)',
    '  --cohort <label>                the cohort label for this batch (required)',
    '  --mode <seq|pair>               wal-02 only: seq replays the sealed 161 seq',
    '                                  recipe, pair the WAL-PAIR recipe; refused on',
    '                                  flk-04/flk-06',
    '  --candidate <sha>               the sealed candidate SHA the slots are judged',
    '                                  against (default: candidateSha from the phase',
    '                                  evidence/167-SEAL.json — asserted, never assumed)',
    '  --rows <jsonl>                  lane rows file (default from the fixed per-lane',
    `                                  table: ${LANE_DEFAULTS['wal-02'].rows}, ${LANE_DEFAULTS['flk-04'].rows},`,
    `                                  ${LANE_DEFAULTS['flk-06'].rows} under the WRITE evidence dir)`,
    '  --out <dir>                     per-slot raw-log root (default from the same',
    '                                  table: proof/wal-02, proof/flk-04, proof/flk-06);',
    '                                  the per-slot dir is <out>/<cohortSlug>/<slot>/',
    '  --slot-start <k>                wal-02 offset: slots run k..k+n-1 and rows',
    '                                  record attempt = the actual slot index (the',
    '                                  per-slot fresh-container sequence then records',
    '                                  attempt 1,2,3… across separate invocations);',
    '                                  default 1 (byte-identical to the pinned CLI)',
    '  --allow-archive-write           permit write targets inside .planning/milestones/',
    '                                  — refused by default (CR-03: the archive',
    '                                  preserves prior evidence in place)',
    '  --help                          this usage',
    '',
    'Every slot spawns an argv ARRAY with a lane-scoped env (gate opt-ins scrubbed).',
    'A red or a refusal is an honest stop for that slot — never a retry.',
    '',
    'The WRITE root defaults to the calling phase',
    '(.planning/phases/168-qualify-instrument-review-fixes) and moves wholesale',
    'with GSD_QUALIFY_EVIDENCE_ROOT; the archived milestone is read-only.',
  ].join('\n');
}

function parseArgs(argv) {
  const VALUE_FLAGS = ['--lane', '--slots', '--cohort', '--mode', '--candidate', '--slot-start', '--rows', '--out'];
  const BOOL_FLAGS = ['--help', '-h', '--allow-archive-write'];
  const out = { flags: {}, values: {} };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (BOOL_FLAGS.includes(arg)) {
      out.flags[arg === '-h' ? 'help' : arg.slice(2)] = true;
    } else if (VALUE_FLAGS.includes(arg)) {
      const v = argv[++i];
      /* WR-05 (D-06/T-168-13) + WR-19: a flag is never data — `--cohort
         --mode` and `--cohort --help` must name the VALUE flag as the
         mistake, not swallow --mode (or a boolean like --help) as the
         label and then blame an unrelated token. Mirrors
         pg-contrast.mjs. */
      if (v === undefined || v.startsWith('--') || BOOL_FLAGS.includes(v)) return { error: `${arg} requires a value` };
      out.values[arg.slice(2)] = v;
    } else {
      return { error: `unknown argument "${arg}"` };
    }
  }
  return { value: out };
}

/* cohortSlug — every character outside [A-Za-z0-9] becomes '-'. */
export function slugifyCohort(cohort) {
  return cohort.replace(/[^A-Za-z0-9]/g, '-');
}

/* Resolve the lane's rows file + raw-log root. Explicit --rows/--out
 * override the fixed default table; defaults resolve under the WRITE
 * evidence dir (CR-03: never the archived milestone — a default run must
 * not append to git-tracked preserved evidence). */
export function resolveLaneTargets({ lane, rows, out }) {
  const defaults = LANE_DEFAULTS[lane];
  if (!defaults) return null;
  const rowsAbs = rows ? path.resolve(rows) : path.join(WRITE_EVIDENCE_DIR, defaults.rows);
  const outAbs = out ? path.resolve(out) : path.join(WRITE_EVIDENCE_DIR, defaults.out);
  return { rowsAbs, outAbs };
}

/* Lane-scoped env: the ordinary gate's opt-ins are scrubbed (Security V5).
 * MINIO_-, VSFTPD_- and SAMBATEST_-prefixed keys always; DB_URL and
 * POSTGRES_TEST_URL always (the pg WAL lane reads GSD_WAL_TRACE_PG_URL
 * only); the other lanes' trace variables and any ambient NODE_OPTIONS
 * (re-set per adapter) go too. */
export function scrubLaneEnv(env = process.env) {
  const out = { ...env };
  for (const key of Object.keys(out)) {
    if (/^MINIO_/.test(key) || /^VSFTPD_/.test(key) || /^SAMBATEST_/.test(key)) delete out[key];
    if (key === 'DB_URL') delete out[key];
    /* Ambient POSTGRES_TEST_URL is ALWAYS scrubbed: the pg WAL lane reads
     * GSD_WAL_TRACE_PG_URL from the environment ONLY (D-25, T-167-13). */
    if (key === 'POSTGRES_TEST_URL') delete out[key];
    if (/^GSD_WAL_TRACE/.test(key)) delete out[key];
    if (/^GSD_164_TRACE/.test(key)) delete out[key];
    if (/^GSD_156_TRACE/.test(key)) delete out[key];
    if (key === 'NODE_OPTIONS') delete out[key];
  }
  return out;
}

/* 163's CASE_LOCK — imported from the sealed diagnostics module (read-only;
 * the string is the sealed selector, never duplicated into this file). */
let caseLockCache = null;
export async function getCaseLock() {
  if (caseLockCache) return caseLockCache;
  const mod = await import(pathToFileURL(CAPTURE_LOCK_PATH).href);
  if (typeof mod.CASE_LOCK !== 'string' || mod.CASE_LOCK.length === 0) {
    throw new Error(`lane-runner: ${CAPTURE_LOCK_PATH} exports no CASE_LOCK — the FLK-04 selector is unavailable`);
  }
  caseLockCache = mod.CASE_LOCK;
  return caseLockCache;
}

const escapeRe = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/* buildSlotInvocation(lane, slot, opts) — PURE (no spawning): returns
 * {argv, env, cohort, expectedTap}.
 *   wal-02  replays the sealed 161 recipe as env; PG variants add
 *           GSD_WAL_TRACE_BACKEND=pg and read GSD_WAL_TRACE_PG_URL from
 *           the environment ONLY; --mode selects seq/pair argv.
 *   flk-04  163's exactArgv(CASE_LOCK) — anchored, reporter=tap.
 *   flk-06  the pinned selector argv + 164's preload vehicle. */
export function buildSlotInvocation(lane, slot, { cohort, mode, slotDir, caseLock, parentEnv = process.env } = {}) {
  if (!LANE_DEFAULTS[lane]) throw new Error(`buildSlotInvocation: unknown lane "${lane}"`);
  const pgVariant = lane === 'wal-02' && /^PG\//.test(cohort);

  if (lane === 'wal-02') {
    if (mode !== 'seq' && mode !== 'pair') throw new Error('buildSlotInvocation: wal-02 requires --mode <seq|pair>');
    const env = scrubLaneEnv(parentEnv);
    env.GSD_WAL_TRACE = '1';
    env.GSD_WAL_TRACE_RUNS = '1';
    env.GSD_WAL_TRACE_HELD_MODE = 'tx';
    env.GSD_WAL_TRACE_HOLD_MS = '0';
    env.GSD_WAL_TRACE_OUT = path.join(slotDir, 'wal-trace.jsonl');
    if (pgVariant) {
      env.GSD_WAL_TRACE_BACKEND = 'pg';
      const dsn = parentEnv.GSD_WAL_TRACE_PG_URL;
      if (!dsn)
        throw new Error(
          'buildSlotInvocation: PG cohort but GSD_WAL_TRACE_PG_URL is unset — the DSN is read from the environment ONLY and must be present there',
        );
      env.GSD_WAL_TRACE_PG_URL = dsn;
    }
    /* The sealed 161 recipe replayed verbatim (seq / pair argv). */
    const argv = mode === 'pair' ? ['node', '--test', '--test-concurrency=2', WAL_PAIR_TEST, WAL_TEST] : ['node', '--test', WAL_TEST];
    return { argv, env, cohort, expectedTap: null };
  }

  if (lane === 'flk-04') {
    if (mode) throw new Error('buildSlotInvocation: --mode is a wal-02-only flag — refused on flk-04');
    if (!caseLock) throw new Error('buildSlotInvocation: flk-04 requires the sealed CASE_LOCK (pass opts.caseLock from getCaseLock())');
    const pattern = `^${escapeRe(caseLock)}$`;
    const argv = ['node', '--test', '--test-concurrency=2', '--test-timeout=120000', '--test-reporter=tap', `--test-name-pattern=${pattern}`, FLK04_TEST_FILE];
    return { argv, env: scrubLaneEnv(parentEnv), cohort, expectedTap: { tests: 1, pass: 1, fail: 0 } };
  }

  /* flk-06 — Q2 Route A: 167-owned slot, identical instrumentation vehicle. */
  if (mode) throw new Error('buildSlotInvocation: --mode is a wal-02-only flag — refused on flk-06');
  if (!fs.existsSync(PRELOAD_PATH)) {
    throw new Error(`buildSlotInvocation: the 164 preload vehicle is missing (${PRELOAD_PATH}) — Route A requires it unmodified`);
  }
  const env = scrubLaneEnv(parentEnv);
  env.NODE_OPTIONS = `--import ${PRELOAD_PATH}`;
  env.GSD_164_TRACE = '1';
  env.GSD_164_TRACE_JSONL = path.join(slotDir, 'events-proof.jsonl');
  env.GSD_164_SHAPE = 'proof-slot';
  const argv = ['node', '--test', `--test-name-pattern=${FLK06_SELECTOR}`, FLK06_TEST_FILE];
  return { argv, env, cohort, expectedTap: { tests: 1, pass: 1, fail: 0 } };
}

/* Single-case TAP parser — the only parse the runner performs. */
export function parseTapSummary(stdout) {
  const summary = { tests: null, pass: null, fail: null, skipped: null, cancelled: null, todo: null };
  for (const line of stdout.split('\n')) {
    const m = line.match(/^(?:ℹ|#)\s+(tests|suites|pass|fail|skipped|cancelled|todo)\s+(\d+)/);
    if (m) summary[m[1]] = Number(m[2]);
  }
  return summary;
}

/* Selector violation reporter: null when the summary is exactly one
 * passing case, otherwise the reason it is not (a 2-case file, a skip,
 * a zero-test wrapper…). */
export function tapSingleCaseProblem(tap) {
  if (!tap || typeof tap !== 'object') return 'no TAP summary captured';
  if (tap.tests === null || tap.tests === undefined) return 'TAP footer not found in the raw output';
  if (tap.tests !== 1) return `TAP tests=${tap.tests} — a selector must match exactly one case`;
  if (tap.pass !== 1 || tap.fail !== 0) return `TAP pass=${tap.pass} fail=${tap.fail} — the single case did not pass`;
  if ((tap.skipped ?? 0) !== 0) return 'TAP skipped is not 0 — a skip is ambiguity, never a pass';
  if ((tap.cancelled ?? 0) !== 0) return 'TAP cancelled is not 0';
  return null;
}

/* WR-13: the timeout-authoritative exit code for a recorded row. When the
 * slot was killed at the SIGKILL bound, the child's `code` is whatever an
 * interrupted process happened to leave behind (often null) — recording it
 * verbatim would make a bound-kill indistinguishable from a red exit. The
 * recorded exit code is therefore -1 on a bound kill, and falls back to -1
 * when the child left no code at all. `signal`/`timedOut` stay recorded
 * alongside — this only fixes which value the exit-code field carries. */
export const slotExit = r => (r.timedOut === true ? -1 : (r.code ?? -1));

/* executeSlot — spawn the argv ARRAY (never a shell), write the raw logs
 * under the per-slot dir, apply the SIGKILL timer, return the exit facts. */
export function executeSlot({ argv, env, slotDir, label = 'attempt', timeoutMs = SLOT_TIMEOUT_MS, cwd = REPO_ROOT }) {
  if (!Array.isArray(argv) || argv.length < 2) throw new Error('executeSlot: argv must be a non-empty array (never a shell string)');
  fs.mkdirSync(slotDir, { recursive: true });
  const stdoutFile = path.join(slotDir, `${label}-stdout.tap`);
  const stderrFile = path.join(slotDir, `${label}-stderr.log`);
  const startedWall = new Date().toISOString();
  const startedMs = Date.now();
  /* D-03 (REVIEW-03): the parent owns the descriptors it hands the child.
   * Open them into named locals — never inline in the stdio array, where a
   * failed spawn would silently leak them — pass them through, and close
   * both exactly once AFTER the child exits (never before: the child
   * writes its raw logs through the inherited handles, and truncating
   * them would destroy the evidence substrate, T-168-07). A boolean latch
   * plus a per-handle try/catch makes the close idempotent and defensive. */
  const out = fs.openSync(stdoutFile, 'w');
  const err = fs.openSync(stderrFile, 'w');
  let closed = false;
  const closeHandles = () => {
    if (closed) return;
    closed = true;
    for (const fd of [out, err]) {
      try {
        fs.closeSync(fd);
      } catch {
        /* already closed — idempotent by design */
      }
    }
  };
  const child = spawn(argv[0] === 'node' ? process.execPath : argv[0], argv.slice(1), {
    cwd,
    env,
    stdio: ['ignore', out, err],
  });
  return new Promise(resolve => {
    /* Single-settle latch (MAJ-01): every terminal outcome must resolve
     * exactly once. `settle` clears the SIGKILL timer and resolves on the
     * first call; later calls are no-ops. */
    let settled = false;
    const settle = payload => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      resolve(payload);
    };
    /* WR-04: the timer marks its own kill so the settled payload can state
     * "killed by the bound" — a timeout must never be indistinguishable
     * from an ordinary non-zero exit (the MAJ-03 class, lane side). */
    let killedByBound = false;
    const timer = setTimeout(() => {
      killedByBound = true;
      child.kill('SIGKILL');
    }, timeoutMs).unref();
    child.once('exit', (code, signal) => {
      closeHandles();
      settle({
        code: code ?? null,
        signal: signal ?? null,
        timedOut: killedByBound,
        timeoutMs,
        startedWall,
        endedWall: new Date().toISOString(),
        durationMs: Date.now() - startedMs,
        stdoutFile,
        stderrFile,
      });
    });
    child.once('error', spawnErr => {
      /* A spawn failure must not leak either handle AND must not leave
       * the caller awaiting forever: closing alone leaves the promise
       * unsettled (Node emits 'error'/'close' — never 'exit' — when the
       * spawn itself fails, so the exit handler above never runs).
       * Only act when the child never spawned (pid undefined): a
       * post-spawn error (a failed kill on a live child) must NOT close
       * or settle while the child can still write its raw logs — that
       * is the T-168-07 truncation path, and the exit handler will
       * close and settle there. The settled payload carries `spawnError`
       * (IN-04: the handler's parameter is `spawnErr` — it is a spawn
       * error, not a generic err) so the caller writes an honest red row
       * instead of hanging. */
      if (child.pid === undefined) {
        closeHandles();
        settle({
          code: null,
          signal: null,
          timedOut: false,
          timeoutMs,
          startedWall,
          endedWall: new Date().toISOString(),
          durationMs: Date.now() - startedMs,
          stdoutFile,
          stderrFile,
          spawnError: spawnErr?.code ?? spawnErr?.message ?? 'ERR_CHILD_PROCESS_SPAWN',
        });
      }
    });
  });
}

function relToRows(rowsAbs, target) {
  return path.relative(path.dirname(rowsAbs), target).split(path.sep).join('/');
}

export function appendRows(rowsAbs, rows) {
  fs.mkdirSync(path.dirname(rowsAbs), { recursive: true });
  const text = rows.map(r => `${JSON.stringify(r)}\n`).join('');
  fs.appendFileSync(rowsAbs, text);
}

/* appendRedacted — the ONE assert-then-append guard in this module
 * (D-02, REVIEW-02). Every durable row written to a lane rows file
 * passes through here: the redaction gate runs first and only a clean
 * row reaches appendRows. On a refusal the offending row is NEVER
 * appended, a `lane-runner:`-prefixed message reports the refusal, and
 * the helper returns 1 — the caller is expected to `return 1` (honest
 * stop: the report is written, the rows already on disk are retained,
 * and the batch must not exit 0). Exactly one assertRedacted call site
 * lives in this module — this helper — so a later edit cannot guard
 * five sites and miss the sixth. */
export function appendRedacted(rowsAbs, row) {
  try {
    assertRedacted(row);
  } catch (err) {
    console.error(`lane-runner: row refused by the redaction gate: ${err.message} — nothing appended, honest stop`);
    return 1;
  }
  appendRows(rowsAbs, [row]);
  return 0;
}

function readLastTraceRecord(traceFile, expectedLines) {
  const text = fs.readFileSync(traceFile, 'utf8').trim();
  if (!text) throw new Error(`trace file is empty: ${traceFile}`);
  const lines = text.split('\n');
  if (expectedLines != null && lines.length !== expectedLines) {
    throw new Error(`trace file holds ${lines.length} records, expected ${expectedLines}`);
  }
  return JSON.parse(lines[lines.length - 1]);
}

/* FLK-06 seam observation — identical computation to 164's driver (:2945). */
function observeFlk06Seam(traceFile) {
  const text = fs.readFileSync(traceFile, 'utf8').trim();
  const events = text
    ? text
        .split('\n')
        .map(l => {
          try {
            return JSON.parse(l);
          } catch {
            return null;
          }
        })
        .filter(e => e && e.kind === 'trace' && e.role === 'server')
    : [];
  const seamStages = [...new Set(events.map(e => e.stage))];
  const dropped = events.filter(e => e.stage === 'proc-exit').reduce((n, e) => n + (e.counters?.dropped ?? 0), 0);
  const missingStages = FLK06_NEED_STAGES.filter(s => !seamStages.includes(s));
  const stamps = FLK06_CONTRACT_ORDER.map(
    s =>
      events
        .filter(e => e.stage === s)
        .map(e => e.monoUs)
        .sort((a, b) => a - b)[0] ?? null,
  );
  const fixContractOrderHolds = stamps.every(v => v !== null) && stamps.every((v, i) => i === 0 || v >= stamps[i - 1]);
  return { seamStages, missingStages, droppedObserverRows: dropped, fixContractOrderHolds };
}

/* ------------------ Q9 Route A: flk-06 load-liveness step -------------------
 * 164's load PROCEDURE (driver.mjs cmdCaptureProofLoad) replicated here so the
 * flk-06 lane emits a genuine `proof-load` row — the row shape proof-gate's
 * --require-load-liveness bar expects. 164's IDENTITY checks (proofIntegrity /
 * pins.json candidate pin) are NOT replicated: they are 164-sealed and refuse
 * at the 167 candidate (Q2 measured state). This is a NEW attestation against
 * the 167 candidate, owner-ratified (Q9, 2026-12-09). Assert-then-append per
 * the Q8 fix. The load row has its own identity — consumesNoSlot:true, never
 * part of the 20-slot denominator. */
const sleep = ms => new Promise(r => setTimeout(r, ms));

function freePort() {
  return new Promise((resolve, reject) => {
    const probe = net.createServer();
    probe.once('error', reject);
    probe.listen(0, '127.0.0.1', () => {
      const { port } = probe.address();
      probe.close(() => resolve(port));
    });
  });
}

/* Pure row-shape builder — the exact keys --require-load-liveness inspects
 * (proof-gate.mjs): green, watchedOverflow{status,code,absenceAfterResponseRead},
 * health.ok, survivorCount. Exported so the regression suite proves the row
 * shape is gate-acceptable without spawning the load procedure. */
export function buildFlk06LoadRow({
  cohort,
  candidateSha,
  attest,
  concurrency,
  watchedOverflow,
  uploadStatuses,
  health,
  survivorCount,
  wall = new Date().toISOString(),
}) {
  const row = {
    kind: 'proof-load',
    boundary: 'FLK-06',
    wall,
    stage: '167-requal-proof',
    cohort,
    candidateSha,
    concurrency,
    watchedOverflow,
    uploadStatuses,
    health,
    survivorCount,
    green: false,
    consumesNoSlot: true,
    slotConsumed: false,
    basis:
      'load-liveness batch (Q9 Route A) — its own identity, separate from the 20 named-case slots (P2); 164 load PROCEDURE replicated, 164 identity checks not (owner-ratified 2026-12-09)',
    attest,
  };
  row.green =
    watchedOverflow?.status === 413 &&
    watchedOverflow?.code === 'uploadTooLarge' &&
    watchedOverflow?.absenceAfterResponseRead === true &&
    health?.ok === true &&
    survivorCount === 0 &&
    Array.isArray(uploadStatuses) &&
    uploadStatuses.length === concurrency &&
    uploadStatuses.every(s => s === 413);
  return row;
}

/* The live procedure — 164's cmdCaptureProofLoad body, replicated verbatim
 * minus the proofIntegrity gate (164-sealed identity checks). */
async function runFlk06LoadLiveness({ cohort, candidateSha, rowsAbs, attest }) {
  const concurrency = 4;
  const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'projects-167-proof-load-'));
  const port = await freePort();
  const base = `http://127.0.0.1:${port}`;
  const childEnv = {
    HOST: '127.0.0.1',
    PORT: String(port),
    DATA_DIR: dataDir,
    DB_PATH: path.join(dataDir, 'projects.db'),
    SEED_DATA: 'false',
    ALLOW_SIGNUP: 'true',
    WORKSPACE_CREATION: 'true',
    ADMIN_EMAIL: 'owner@test.local',
    ADMIN_PASSWORD: 'owner-password-1',
    ADMIN_NAME: 'Owner',
    WORKSPACE_NAME: 'Acme',
    WORKSPACE_SLUG: 'acme',
    MAX_UPLOAD_MB: '1',
    PATH: process.env.PATH ?? '/usr/bin:/bin',
  };
  const child = spawn(process.execPath, ['server.js'], { cwd: REPO_ROOT, env: childEnv, stdio: ['ignore', 'pipe', 'pipe'] });
  let output = '';
  child.stdout.on('data', c => (output += c));
  child.stderr.on('data', c => (output += c));
  const exited = new Promise(resolve => child.once('exit', (code, signal) => resolve({ code, signal })));
  let failure = null;
  let observed = { watchedOverflow: null, uploadStatuses: [], health: null, survivorCount: null };
  try {
    let ready = false;
    const deadline = Date.now() + 12_000;
    while (!ready && Date.now() < deadline && child.exitCode === null) {
      try {
        const res = await fetch(`${base}/api/config`, { headers: { connection: 'close' }, signal: AbortSignal.timeout(1000) });
        ready = res.ok && /Projects Studio listening/.test(output);
      } catch {
        ready = false;
      }
      if (!ready) await sleep(100);
    }
    if (!ready) throw new Error(`server child did not become ready on ${base}\n${output.slice(-2000)}`);
    const loginRes = await fetch(`${base}/api/auth/login`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', connection: 'close' },
      body: JSON.stringify({ email: 'owner@test.local', password: 'owner-password-1' }),
    });
    const cookie = (loginRes.headers.getSetCookie?.() ?? []).map(l => l.split(';')[0]).join('; ');
    if (!cookie) throw new Error(`login produced no session cookie (status ${loginRes.status})`);

    const big = () => Buffer.alloc(2 * 1024 * 1024, 7);
    const postUpload = () =>
      fetch(`${base}/w/acme/files?name=load.bin`, {
        method: 'POST',
        headers: { cookie, 'content-type': 'application/octet-stream', connection: 'close' },
        body: big(),
        signal: AbortSignal.timeout(20_000),
      });
    const readDirFiles = () => {
      try {
        return fs.readdirSync(path.join(dataDir, 'files'));
      } catch {
        return null;
      }
    };
    /* N concurrent large uploads + ONE watched overflow, all in flight together. */
    const watched = postUpload();
    const others = Array.from({ length: concurrency }, () => postUpload());
    const [watchedRes, ...otherRes] = await Promise.all([watched, ...others]);
    const uploadStatuses = otherRes.map(r => r.status);
    const watchedData = await watchedRes.json().catch(() => null);
    const absenceAfterResponseRead = readDirFiles()?.length === 0;
    const watchedOverflow = { status: watchedRes.status, code: watchedData?.code ?? null, absenceAfterResponseRead };
    /* Settle grace, then the hard bars: health answered + artifacts gone. */
    await sleep(500);
    const health = { ok: (await fetch(`${base}/api/health`, { headers: { connection: 'close' }, signal: AbortSignal.timeout(5000) })).ok };
    const survivorCount = readDirFiles()?.length ?? -1;
    observed = { watchedOverflow, uploadStatuses, health, survivorCount };
  } catch (err) {
    failure = String(err?.message ?? err);
  } finally {
    if (child.exitCode === null) {
      child.kill('SIGTERM');
      await Promise.race([exited, sleep(5000).then(() => null)]);
      if (child.exitCode === null) {
        child.kill('SIGKILL');
        /* IN-10: the SIGKILL path had no exit wait — the process could
         * still be tearing down while the parent moved on. Wait for the
         * exit (bounded, best-effort) before touching the data dir. */
        await Promise.race([exited, sleep(5000).then(() => null)]);
      }
    }
    /* IN-10: the temp data dir is removed whether the probe passed or
     * failed — evidence lives in the lane row, not in /tmp litter. */
    fs.rmSync(dataDir, { recursive: true, force: true });
  }
  const row = buildFlk06LoadRow({
    cohort,
    candidateSha,
    attest,
    concurrency,
    ...observed,
  });
  if (failure) row.error = failure;
  /* assert-then-append (Q8 fix) — append the ROW OBJECT through the D-02 guard. */
  if (appendRedacted(rowsAbs, row) === 1) return 1;
  if (failure || !row.green) {
    console.error(
      `lane-runner: load-liveness NOT proven (flk-06, Q9 Route A): ${failure ?? `watched=${JSON.stringify(row.watchedOverflow)} statuses=[${row.uploadStatuses}] health=${JSON.stringify(row.health)} survivors=${row.survivorCount}`} — the raw proof-load row is retained, honest stop`,
    );
    return 1;
  }
  console.log(
    `lane-runner: PROOF_LOAD_OK concurrency=${concurrency}+1 watched keyed 413 with absence after read, health answered, survivors=0 (consumesNoSlot:true)`,
  );
  return 0;
}

/* WAL operands — derived from the per-slot trace record (the sealed 161
 * vocabulary: identityComplete / writer / fresh / held.afterTxEnd). */
function walOperands(rec) {
  const held = rec.heldReader ?? {};
  return {
    outcome: rec.outcome,
    identityComplete: rec.outcome !== 'invalid' && rec.backend != null && rec.freshReader != null && rec.heldReader != null,
    classification: rec.outcome,
    writer: rec.writerApiConfirmedRow === true,
    wCount: rec.writerApiConfirmedCount,
    fresh: rec.freshReader?.count,
    rollbackClean: rec.rollbackControl?.writerInserted === true,
    held,
    backend: rec.backend,
    node: rec.node ?? process.version,
    pgId: rec.pgId ?? null,
    postHoc: rec.postHocCheckpoint ?? null,
  };
}

function walRecipe(pgVariant, mode) {
  const pg = pgVariant ? ' GSD_WAL_TRACE_BACKEND=pg GSD_WAL_TRACE_PG_URL=<env-secret>' : '';
  const argv =
    mode === 'pair'
      ? 'node --test --test-concurrency=2 test/group-mappings-api.test.mjs test/wal-visibility-trace.test.mjs'
      : 'node --test test/wal-visibility-trace.test.mjs';
  return `GSD_WAL_TRACE=1 GSD_WAL_TRACE_RUNS=1${pg} GSD_WAL_TRACE_HELD_MODE=tx GSD_WAL_TRACE_HOLD_MS=0 GSD_WAL_TRACE_OUT=<fresh-abs-path> ${argv}`;
}

let sqliteVersionCache = null;
function sqliteVersion() {
  if (sqliteVersionCache) return sqliteVersionCache;
  const r = spawnSync(process.execPath, ['-p', "new (require('node:sqlite').DatabaseSync)(':memory:').prepare('select sqlite_version() as v').get().v"], {
    encoding: 'utf8',
    /* IN-09: a 5s bound — a wedged child cannot hang the row builder. */
    timeout: 5000,
  });
  sqliteVersionCache = r.status === 0 ? r.stdout.trim() : 'unknown';
  return sqliteVersionCache;
}

/* runLane — the batch loop. Returns the process exit code: 0 when every
 * slot is green on its first attempt, 1 after the first honest stop
 * (the raw outcome row is retained; remaining slots are never launched —
 * a consumed slot is never relaunched and a red is never retried). */
export async function runLane({ lane, slots, cohort, mode, candidateSha, rowsAbs, outAbs, slotStart = 1, root = REPO_ROOT, sealPath = sealPathForRoot(root) }) {
  const cohortSlug = slugifyCohort(cohort);
  /* NV3: every lane binds its executed tree to the sealed candidate BEFORE
   * any slot spawns. HEAD must be the candidate, the worktree clean and the
   * archived .planning preload pinned — a drifted tree refuses the batch
   * (exit 1) and emits no green row under a borrowed candidateSha. */
  let batchAttest = null;
  if (lane === 'wal-02' || lane === 'flk-04') {
    try {
      batchAttest = buildLaneTreeAttest(candidateSha, { root, sealPath });
    } catch (err) {
      console.error(`lane-runner: refused — ${err.message}`);
      return 1;
    }
  } else {
    const identity = laneIdentityProblems(candidateSha, { root, sealPath });
    if (!identity.ok) {
      console.error(`lane-runner: refused — lane identity refused — ${identity.problems.join('; ')}`);
      return 1;
    }
  }
  /* CR-02: a missing pre-spawn prerequisite is an exit-1 honest refusal
   * with a named reason — never an unhandled rejection (the module's
   * documented contract is 0 green batch, 1 red/refusal, 2 usage). */
  let caseLock = null;
  if (lane === 'flk-04') {
    try {
      caseLock = await getCaseLock();
    } catch (err) {
      console.error(`lane-runner: refused — the FLK-04 selector prerequisite is missing: ${err.message}`);
      return 1;
    }
  }
  const pgVariant = lane === 'wal-02' && /^PG\//.test(cohort);
  const wall = () => new Date().toISOString();
  /* WR-08: one hoisted per-batch sessionId — the session, intent and
   * outcome rows must carry the SAME join key (the session row's
   * timestamped value was orphaned by the non-timestamped variant the
   * other rows carried, so nothing joined across the batch). */
  const flk04SessionId = lane === 'flk-04' ? `167-flk04-${cohortSlug}-${Date.now()}` : null;

  if (lane === 'flk-04') {
    /* One session row per batch, in 163's vocabulary. */
    const sessionRow = {
      kind: 'session',
      sessionId: flk04SessionId,
      boundary: 'FLK-04',
      stage: '167-requal-proof',
      wall: wall(),
      cohort,
      candidateSha,
      attest: batchAttest,
      basis: '167 requalification batch (D-13) — 163 argv replayed, reader preload NOT attached',
    };
    if (appendRedacted(rowsAbs, sessionRow) === 1) return 1;
  }

  for (let slot = slotStart; slot < slotStart + slots; slot++) {
    const slotDir = path.join(outAbs, cohortSlug, String(slot));
    /* WR-14: the refusal is on a NON-EMPTY slot dir, not only on the two
     * trace names — a consumed flk-04 slot leaves raw TAP logs but no
     * trace file, so the name-only guard let a relaunch overwrite its raw
     * evidence. Anything in the dir means the slot was consumed: no
     * relaunch, no overwrite. */
    if (fs.existsSync(slotDir) && fs.readdirSync(slotDir).length > 0) {
      console.error(`lane-runner: refusing slot ${slot} — ${slotDir} is not empty (a consumed slot is never relaunched)`);
      return 1;
    }
    /* CR-02: buildSlotInvocation throws on a missing lane prerequisite
     * (the 164 preload vehicle, an unknown lane, a missing CASE_LOCK) —
     * caught here so the operator gets the documented exit-1 refusal,
     * not a stack trace. */
    let invocation;
    try {
      invocation = buildSlotInvocation(lane, slot, { cohort, mode, slotDir, caseLock });
    } catch (err) {
      console.error(`lane-runner: refused slot ${slot} — ${err.message}`);
      return 1;
    }
    const { argv, env, cohort: usedCohort } = invocation;
    const attemptId = `167-${lane}-slot${slot}-${Date.now()}`;

    /* NV3: re-assert the tree binding per slot (wal-02 / flk-04) so a
     * mid-batch drift cannot be recorded green under the sealed candidate. */
    let slotAttest = null;
    if (lane === 'wal-02' || lane === 'flk-04') {
      try {
        slotAttest = buildLaneTreeAttest(candidateSha, { root, sealPath });
      } catch (err) {
        console.error(`lane-runner: refused slot ${slot} — ${err.message}`);
        return 1;
      }
    }

    /* Intent row before the launch (163/164 vocabularies; the 161 wal
     * vocabulary has no intent kind — its proof rows are self-contained). */
    if (lane === 'flk-04') {
      const intentRow = {
        kind: 'intent',
        attemptId,
        sessionId: flk04SessionId,
        slot,
        attempt: 1,
        boundary: 'FLK-04',
        stage: '167-requal-proof',
        slotConsumed: false,
        wall: wall(),
        cohort: usedCohort,
        candidateSha,
        attest: slotAttest,
        basis: 'proof intent — the consumed flag lives on the outcome row (one launch, one outcome)',
      };
      if (appendRedacted(rowsAbs, intentRow) === 1) return 1;
    }
    if (lane === 'flk-06') {
      let attest;
      try {
        attest = buildFlk06Attest(candidateSha, { root });
      } catch (err) {
        console.error(`lane-runner: refused slot ${slot} — ${err.message}`);
        return 1;
      }
      const intentRow = {
        kind: 'proof-intent',
        attemptId,
        slot,
        attempt: 1,
        boundary: 'FLK-06',
        wall: wall(),
        selector: FLK06_SELECTOR,
        stage: '167-requal-proof',
        slotConsumed: false,
        cohort: usedCohort,
        candidateSha,
        basis: 'proof intent (Q2 Route A) — the consumed flag lives on the outcome row',
        attest,
      };
      if (appendRedacted(rowsAbs, intentRow) === 1) return 1;
    }

    console.log(`lane-runner: slot ${slot}/${slots} launching (${lane}, cohort ${usedCohort})`);
    const r = await executeSlot({ argv, env, slotDir, label: 'attempt', cwd: root });
    const stdout = fs.readFileSync(r.stdoutFile, 'utf8');
    const stderr = fs.readFileSync(r.stderrFile, 'utf8');
    const tap = parseTapSummary(stdout);
    const rawPath = relToRows(rowsAbs, r.stdoutFile);
    const rawSha = fileDigest(r.stdoutFile);
    const stderrSha = fileDigest(r.stderrFile);

    if (lane === 'wal-02') {
      const traceFile = path.join(slotDir, 'wal-trace.jsonl');
      if (!fs.existsSync(traceFile)) {
        /* WR-07: a slot that died before writing its trace (spawn failure,
         * immediate crash) names the spawnError and the retained raw TAP —
         * the raw artifact is on disk and must be discoverable. */
        console.error(
          `lane-runner: honest stop at slot ${slot} — the WAL trace file was never written (${traceFile})${r.spawnError ? `; spawn failed: ${r.spawnError}` : ''}; raw TAP retained at ${rawPath}`,
        );
        return 1;
      }
      const rec = readLastTraceRecord(traceFile, 1);
      const operands = walOperands(rec);
      const version =
        rec.backend === 'pg' && rec.pgIdentity?.serverVersion
          ? `node ${process.version} / postgres ${rec.pgIdentity.serverVersion}`
          : `node ${process.version} / sqlite ${sqliteVersion()}`;
      const outcomeRow = {
        kind: 'proof',
        batch: `167-requal wal ${usedCohort} ${mode} tx hold0`,
        attempt: slot,
        engine: pgVariant ? 'pg' : 'sqlite',
        version,
        machine: 'local',
        cohort: `167-requal wal ${usedCohort} ${mode} tx hold0`,
        candidateSha,
        attest: slotAttest,
        recipe: walRecipe(pgVariant, mode),
        exitCode: slotExit(r),
        signal: r.signal ?? null,
        timedOut: r.timedOut === true,
        timeoutMs: r.timeoutMs ?? null,
        durationSec: Math.round(r.durationMs / 1000),
        classification: rec.outcome,
        operands,
        artifact: relToRows(rowsAbs, traceFile),
        rawPath,
        rawSha256: rawSha,
        stdoutSha256: rawSha,
        stderrSha256: stderrSha,
        siblingVerification: 'n/a',
        stopBarHit: false,
        wall: r.startedWall,
        timestamp: r.endedWall,
        note: '167 requalification slot (D-13, Q2 Route A): sealed 161 recipe replayed as env; fresh per-slot GSD_WAL_TRACE_OUT; first attempt, zero retries.',
      };
      if (appendRedacted(rowsAbs, outcomeRow) === 1) return 1;
      const problems = [
        r.code !== 0 ? `exit code ${r.code}` : null,
        r.timedOut === true ? `killed at the ${r.timeoutMs}ms slot bound` : null,
        r.signal ? `signal ${r.signal}` : null,
        operands.identityComplete !== true ? 'operands.identityComplete is not true (D-25 strict bar)' : null,
        operands.writer !== true ? 'the writer never confirmed the committed row via its own API' : null,
        rec.freshReaderSawCommittedRow !== true ? 'the fresh reader did not see the committed row' : null,
        operands.held?.afterTxEnd !== 1 ? `held.afterTxEnd=${JSON.stringify(operands.held?.afterTxEnd)} — the committed row was not there after tx end` : null,
        rec.outcome !== 'normal' ? `outcome ${JSON.stringify(rec.outcome)} is not 'normal'` : null,
      ].filter(Boolean);
      if (problems.length > 0) {
        console.error(
          `lane-runner: RED at slot ${slot}/${slots} (${lane}): ${problems.join(' — ')} — a red fails the batch: no retry, no replacement; the raw outcome row is retained`,
        );
        return 1;
      }
      console.log(`lane-runner: slot ${slot}/${slots} green (${lane}) exit=0 outcome=normal durationMs=${r.durationMs}`);
      continue;
    }

    if (lane === 'flk-04') {
      const reasons = [];
      const tapProblem = tapSingleCaseProblem(tap);
      if (tapProblem) reasons.push(tapProblem);
      const okExact = stdout.split('\n').some(l => l.trim() === `ok 1 - ${caseLock}`);
      if (!okExact && r.code === 0 && !tapProblem) reasons.push('the exact named-case line is not in the TAP output');
      if (r.timedOut === true) reasons.push(`killed at the ${r.timeoutMs}ms slot bound`);
      if (r.signal) reasons.push(`process died on signal ${r.signal}`);
      else if (r.code !== 0) reasons.push(`exit code ${r.code}, not 0`);
      const outcomeRow = {
        kind: 'outcome',
        attemptId,
        sessionId: flk04SessionId,
        slot,
        attempt: 1,
        boundary: 'FLK-04',
        stage: '167-requal-proof',
        slotKind: 'proof-isolated-untraced',
        slotConsumed: true,
        wall: r.startedWall,
        cohort: usedCohort,
        candidateSha,
        attest: slotAttest,
        exit: {
          code: slotExit(r),
          signal: r.signal,
          timedOut: r.timedOut === true,
          timeoutMs: r.timeoutMs ?? null,
          durationMs: r.durationMs,
          startedWall: r.startedWall,
          endedWall: r.endedWall,
        },
        tap: { matched: reasons.length === 0, red: (tap.fail ?? 0) > 0, summary: tap, reasons },
        slotResult: reasons.length === 0 ? 'pass' : 'fail',
        rawPath,
        rawSha256: rawSha,
        stdoutSha256: rawSha,
        stderrSha256: stderrSha,
        productSha256: Object.fromEntries(FLK04_PRODUCT_FILES.map(f => [f, fileDigest(path.join(REPO_ROOT, f))])),
        countsToward: `167 requalification (D-13) slot ${slot}/20`,
        protocol: '.planning/milestones/v3.23-phases/154-evidence-intake-proof-protocol/evidence/PROTOCOL.md',
      };
      if (appendRedacted(rowsAbs, outcomeRow) === 1) return 1;
      if (reasons.length > 0) {
        console.error(
          `lane-runner: RED at slot ${slot}/${slots} (${lane}): ${reasons.join(' — ')} — a red fails the batch: no retry, no replacement; the raw outcome row is retained`,
        );
        return 1;
      }
      console.log(`lane-runner: slot ${slot}/${slots} green (${lane}) tap=tests 1/pass 1/fail 0 durationMs=${r.durationMs}`);
      continue;
    }

    /* flk-06 */
    const traceFile = path.join(slotDir, 'events-proof.jsonl');
    if (!fs.existsSync(traceFile)) {
      /* WR-07: same honest-stop disclosure as the wal-02 guard — the
       * spawnError and the retained raw TAP are named, never swallowed.
       * WR-17: the stop is also DURABLE — an honest proof-outcome row is
       * appended before the exit, so the slot is recorded in the lane
       * evidence even though the seam it was meant to observe never
       * materialized. Every seam field states the truth: nothing was
       * observed, so every required stage is missing and the fix-contract
       * order did not hold. */
      const intentRow = JSON.parse(
        fs
          .readFileSync(rowsAbs, 'utf8')
          .trim()
          .split('\n')
          .reverse()
          .find(l => l.includes(`"proof-intent"`)) ?? '{}',
      );
      const attest = intentRow.attest ?? buildFlk06Attest(candidateSha, { root });
      const outcomeRow = {
        kind: 'proof-outcome',
        attemptId,
        slot,
        attempt: 1,
        boundary: 'FLK-06',
        wall: r.startedWall,
        selector: FLK06_SELECTOR,
        stage: '167-requal-proof',
        slotConsumed: true,
        cohort: usedCohort,
        candidateSha,
        countsToward: `167 requalification (D-13) slot ${slot}/20`,
        exitCode: slotExit(r),
        signal: r.signal ?? null,
        timedOut: r.timedOut === true,
        timeoutMs: r.timeoutMs ?? null,
        durationMs: r.durationMs,
        tap: { tests: tap.tests, pass: tap.pass, fail: tap.fail, skipped: tap.skipped ?? 0, cancelled: tap.cancelled ?? 0 },
        rawTail: stdout
          .split('\n')
          .filter(l => /^(ok|not ok) |^# (tests|pass|fail|skipped|cancelled) /.test(l))
          .join('\n')
          .slice(-2000),
        stderrTail: stderr.slice(-1000),
        rawPath,
        rawSha256: rawSha,
        stdoutSha256: rawSha,
        stderrSha256: stderrSha,
        instrumented: true,
        spawnError: r.spawnError ?? null,
        seamStages: [],
        missingStages: [...FLK06_NEED_STAGES],
        droppedObserverRows: null,
        fixContractOrderHolds: false,
        attest,
        node: process.version,
        platform: `${process.platform}/${process.arch}`,
        note: 'trace never written — seam unobservable (WR-17 durable honest stop)',
      };
      if (appendRedacted(rowsAbs, outcomeRow) === 1) return 1;
      console.error(
        `lane-runner: honest stop at slot ${slot} — the preload trace file was never written (${traceFile})${r.spawnError ? `; spawn failed: ${r.spawnError}` : ''}; raw TAP retained at ${rawPath}; honest proof-outcome row appended`,
      );
      return 1;
    }
    const seam = observeFlk06Seam(traceFile);
    const tapProblem = tapSingleCaseProblem(tap);
    const intentRow = JSON.parse(
      fs
        .readFileSync(rowsAbs, 'utf8')
        .trim()
        .split('\n')
        .reverse()
        .find(l => l.includes(`"proof-intent"`)) ?? '{}',
    );
    const attest = intentRow.attest ?? buildFlk06Attest(candidateSha, { root });
    const outcomeRow = {
      kind: 'proof-outcome',
      attemptId,
      slot,
      attempt: 1,
      boundary: 'FLK-06',
      wall: r.startedWall,
      selector: FLK06_SELECTOR,
      stage: '167-requal-proof',
      slotConsumed: true,
      cohort: usedCohort,
      candidateSha,
      countsToward: `167 requalification (D-13) slot ${slot}/20`,
      exitCode: slotExit(r),
      signal: r.signal ?? null,
      timedOut: r.timedOut === true,
      timeoutMs: r.timeoutMs ?? null,
      durationMs: r.durationMs,
      tap: { tests: tap.tests, pass: tap.pass, fail: tap.fail, skipped: tap.skipped ?? 0, cancelled: tap.cancelled ?? 0 },
      rawTail: stdout
        .split('\n')
        .filter(l => /^(ok|not ok) |^# (tests|pass|fail|skipped|cancelled) /.test(l))
        .join('\n')
        .slice(-2000),
      stderrTail: stderr.slice(-1000),
      rawPath,
      rawSha256: rawSha,
      stdoutSha256: rawSha,
      stderrSha256: stderrSha,
      instrumented: true,
      seamStages: seam.seamStages,
      missingStages: seam.missingStages,
      droppedObserverRows: seam.droppedObserverRows,
      fixContractOrderHolds: seam.fixContractOrderHolds,
      attest,
      node: process.version,
      platform: `${process.platform}/${process.arch}`,
    };
    if (appendRedacted(rowsAbs, outcomeRow) === 1) return 1;
    const problems = [
      r.code !== 0 ? `exit code ${r.code}` : null,
      r.timedOut === true ? `killed at the ${r.timeoutMs}ms slot bound` : null,
      r.signal ? `signal ${r.signal}` : null,
      tapProblem,
      seam.missingStages.length > 0 ? `seam stages missing: ${seam.missingStages.join(', ')}` : null,
      seam.droppedObserverRows !== 0 ? `observer dropped/lost rows (${seam.droppedObserverRows})` : null,
      !seam.fixContractOrderHolds ? 'fix-contract order violated' : null,
    ].filter(Boolean);
    if (problems.length > 0) {
      console.error(
        `lane-runner: RED at slot ${slot}/${slots} (${lane}): ${problems.join(' — ')} — a red fails the batch: no retry, no replacement; the raw outcome row is retained`,
      );
      return 1;
    }
    console.log(`lane-runner: slot ${slot}/${slots} green (${lane}) instrumented durationMs=${r.durationMs} fixContractOrder=true`);
  }

  /* Q9 Route A: post-batch load-liveness — a green flk-06 batch is not green
   * until the load PROCEDURE answers its health probe under affected load with
   * zero survivors. A failure here is an honest stop (exit 1, row retained). */
  if (lane === 'flk-06') {
    let loadAttest;
    try {
      loadAttest = buildFlk06Attest(candidateSha, { root });
    } catch (err) {
      console.error(`lane-runner: refused flk-06 load-liveness — ${err.message}`);
      return 1;
    }
    const loadOk = await runFlk06LoadLiveness({ cohort, candidateSha, rowsAbs, attest: loadAttest });
    if (loadOk !== 0) return 1;
  }

  console.log(
    `lane-runner: LANE_BATCH_OK ${slots}/${slots} first-attempt slots recorded for ${lane} cohort ${cohort} at candidate ${candidateSha.slice(0, 8)}…`,
  );
  return 0;
}

function candidateFromSeal() {
  if (!fs.existsSync(SEAL_PATH)) return null;
  try {
    const seal = JSON.parse(fs.readFileSync(SEAL_PATH, 'utf8'));
    return isCandidateSha(seal.candidateSha) ? seal.candidateSha : null;
  } catch {
    return null;
  }
}

/* mainInner — the dispatch-contract body. Drops a leading `lane` token
 * (the qualify.mjs router forwards the verb verbatim). Returns the exit
 * code: 0 green batch, 1 honest red/refusal, 2 usage problem. */
async function mainInner(argv) {
  const args = argv[0] === 'lane' ? argv.slice(1) : argv.slice();
  const parsed = parseArgs(args);
  if (parsed.error || args.length === 0) {
    if (parsed.error) console.error(`lane-runner: ${parsed.error}`);
    console.error(usageText());
    return 2;
  }
  const { flags, values } = parsed.value;
  if (flags.help) {
    console.log(usageText());
    return 0;
  }
  const missing = [];
  if (!values.lane) missing.push('--lane <wal-02|flk-04|flk-06>');
  if (!values.slots) missing.push('--slots <n>');
  if (!values.cohort) missing.push('--cohort <label>');
  if (missing.length > 0) {
    console.error(`lane-runner: missing required flag(s): ${missing.join(', ')}`);
    console.error(usageText());
    return 2;
  }
  if (!Object.hasOwn(LANE_DEFAULTS, values.lane)) {
    console.error(`lane-runner: unknown lane "${values.lane}" — registered lanes are ${LANES.join(', ')}`);
    return 2;
  }
  const lane = values.lane;
  if (lane === 'wal-02' && values.mode !== 'seq' && values.mode !== 'pair') {
    console.error('lane-runner: --mode <seq|pair> is required for the wal-02 lane');
    console.error(usageText());
    return 2;
  }
  if (lane !== 'wal-02' && values.mode) {
    console.error(`lane-runner: --mode is a wal-02-only flag — refused on ${lane}`);
    return 2;
  }
  const slots = Number(values.slots);
  if (!Number.isInteger(slots) || slots < 1 || slots > PROOF_CAP) {
    console.error(`lane-runner: --slots must be an integer 1..${PROOF_CAP}, got "${values.slots}"`);
    return 2;
  }
  /* Q11 Route A: optional slot offset (wal-02 per-slot fresh-container
   * cohorts). Absent → 1, byte-identical to the pinned CLI. */
  let slotStart = 1;
  if (values['slot-start'] !== undefined) {
    slotStart = Number(values['slot-start']);
    if (!Number.isInteger(slotStart) || slotStart < 1) {
      console.error(`lane-runner: --slot-start must be an integer >= 1, got "${values['slot-start']}"`);
      return 2;
    }
    /* IN-13: the offset can push the LAST slot past the D-13 proof cap
     * (`--slots 20 --slot-start 5` would run slots 5..24) — a usage
     * problem, exit 2, refused before anything spawns. */
    if (slotStart + slots - 1 > PROOF_CAP) {
      console.error(`lane-runner: slot range ${slotStart}..${slotStart + slots - 1} exceeds the D-13 proof cap (${PROOF_CAP}) — lower --slot-start or --slots`);
      return 2;
    }
  }
  let candidateSha = values.candidate;
  if (candidateSha === undefined) candidateSha = candidateFromSeal();
  if (!isCandidateSha(candidateSha)) {
    console.error(
      `lane-runner: --candidate must be a 40-hex git SHA or a 64-hex SHA (or a readable ${SEAL_PATH} carrying one), got "${values.candidate ?? '<none>'}"`,
    );
    return 2;
  }
  const targets = resolveLaneTargets({ lane, rows: values.rows, out: values.out });
  if (!targets) {
    console.error(`lane-runner: unknown lane "${lane}"`);
    return 2;
  }
  /* CR-03: the archive is a read-only source of truth — refuse any write
   * target inside it unless the operator explicitly allows it. A default
   * run must never append to, or truncate, git-tracked preserved
   * evidence (the round-1 fix report records this happening once). */
  if (!flags['allow-archive-write']) {
    const archiveTargets = [targets.rowsAbs, targets.outAbs].filter(insideArchive);
    if (archiveTargets.length > 0) {
      console.error(
        `lane-runner: refusing to write into the archived milestone — every write target must live outside .planning/milestones/ (pass --allow-archive-write to override): ${archiveTargets.join(', ')}`,
      );
      return 2;
    }
  }
  return runLane({
    lane,
    slots,
    cohort: values.cohort,
    mode: values.mode,
    candidateSha,
    rowsAbs: targets.rowsAbs,
    outAbs: targets.outAbs,
    slotStart,
  });
}

/* WR-15: the boundary every caller and the direct invocation go through.
 * An unexpected throw (an EISDIR on a --rows path, an unreadable seal, a
 * filesystem failure) must surface as the documented exit-1 refusal line —
 * never an unhandled rejection with a stack trace and exit code 1 by
 * accident, and never a silent crash of the direct CLI. */
export async function main(argv) {
  try {
    return await mainInner(argv);
  } catch (err) {
    console.error(`lane-runner: refused — ${err?.message ?? err}`);
    return 1;
  }
}

const invokedDirectly = Boolean(process.argv[1]) && pathToFileURL(process.argv[1]).href === import.meta.url;
if (invokedDirectly) {
  main(process.argv.slice(2))
    .then(code => {
      process.exitCode = Number(code) || 0;
    })
    .catch(err => {
      console.error(`lane-runner: refused — ${err?.message ?? err}`);
      process.exitCode = 1;
    });
}
