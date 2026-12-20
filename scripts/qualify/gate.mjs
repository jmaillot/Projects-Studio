#!/usr/bin/env node
/* =====================================================================
   scripts/qualify/gate.mjs — ordinary-gate assertion (167-07, T-167-12).

   The gate stage of the D-15 pipeline: run the FIXED uninstrumented
   ordinary gate at the sealed candidate and record an honest verdict.

   What it does, in order:
     0. IDENTITY BINDING (NV4) — after the CR-03 archive guard and BEFORE
        any child process runs, bind the executed working tree to the
        sealed candidate identity: the candidate SHA must resolve to a
        real commit; when a seal record is in play (see --seal), its
        candidateSha / treeSha / pinned `files` digests must match; the
        non-planning working tree must have no diff against the candidate
        commit and no untracked/modified files outside .planning (untracked
        reporting is pinned on the git command line — a
        `status.showUntrackedFiles=no` config cannot hide it — and
        `git ls-files -v` REFUSES worktree drift hidden by
        assume-unchanged/skip-worktree index flags; the refusal is
        fail-closed regardless of content, so a partial/sparse checkout
        must materialize the full tracked non-.planning tree before
        gating). TRUST BOUNDARY: the
        binding covers git-TRACKED non-.planning content plus the
        PINNED_INPUTS digests; gitignored paths (`node_modules/`, `dist/`,
        `.env*`, `/data/`) are excluded and assumed provisioned from the
        lockfile. Any
        mismatch refuses with `gate: IDENTITY REFUSED — ...` and exit 1
        BEFORE the first child — no gate command starts and no row is
        appended, so a drifted/untracked/mismatched tree can never record
        a green promotion row under the sealed SHA. `--seal <file>` is a
        READ-only target (default the archived evidence/167-SEAL.json);
        a fresh one-shot seal written outside .planning/milestones/ by
        `seal-candidate.mjs --out <dir>` binds a new candidate via
        `--seal <dir>/167-SEAL.json` — the archived seal is never
        rewritten, deleted, or relocated.
     1. PREFLIGHT — refuse to run unless every optional-backend opt-in
        (MINIO_*, VSFTPD_*, SAMBATEST_*, ambient DB_URL / POSTGRES_TEST_URL)
        and every WAL/FLK instrumentation variable (GSD_WAL_TRACE*,
        GSD_164_TRACE*, GSD_156_TRACE*) is UNSET, plus any NODE_OPTIONS
        that attaches a preload hook (--import / --require / -r — the FLK
        instrumentation vehicle is exactly this). The ordinary gate is
        uninstrumented by definition; an instrumented environment can
        never attest anything.
     2. Run the four FIXED commands as four SEPARATE child processes:
        `npm run lint`, `npm run format:check`, `npm run build`, `npm test`.
        Never a scoped `eslint <subset>` — the owner rejected narrowing the
        gate (T-167-12). Raw outputs are retained under evidence/gate-raw/
        with sha256 digests (CR-03: under the write root's per-candidate
        gate-raw/<candidateSha>/ — a re-run never truncates a prior
        candidate's evidence, and the archived milestone is never a write
        target).
     3. Parse the native spec footer for tests/pass/fail/skipped/suites/
        cancelled/todo.
     4. Extract the skip-name multiset with the SEALED method — the exact
        transformation `grep '# SKIP' | sed -E 's/^﹣ //; s/ \([0-9.]+ms\) # SKIP$//' | LC_ALL=C sort`
        produces — digest it (sha256 over each name + '\n'), and reconcile
        it against the sealed 33-name reference
        (.planning/phases/160-evidence-intake-baseline-freeze/evidence/
        skip-reference/skip-multiset-33.txt). EVERY delta (added or removed
        name, with multiplicity) must be named verbatim in the --allowance
        file, whose lines are `[+-]<count> <text>` entries; the +/- sums
        must equal the observed diff exactly. ANY unnamed delta is a
        refusal — the gate never stretches the wording (D-06 as amended).
     5. Assert the D-06 flake attestation EMPTY as a claim SEPARATE from
        the multiset: EMPTY only when the gate's own observed run shows
        zero failure marks and zero cancellations (the 159 attestation-
        empty check shape — an attestation is claimed only if supported).
     6. Append a `gate` row (the 161 key set plus skipMultisetDigest,
        allowance, refrozen) to the evidence manifest under the WRITE
        root (CR-03: never the archived milestone — default
        .planning/phases/168-…/evidence/167-EVIDENCE-MANIFEST.jsonl,
        overridable with --manifest) and render the 167-GATE.md receipt
        under the same root (overridable with --receipt).

   Exit codes: 0 verdict recorded and green; 1 honest refusal or red
   verdict (raw outputs stay on disk for forensics); 2 usage problem.
   The tool executes ONLY on an explicit `--run` — an accidental
   invocation must never start a ~9-minute gate.

   PINNED CLI (167-10 invokes this after the seal and cannot edit it):
     node scripts/qualify/gate.mjs --run --allowance <file> [--candidate <sha>] [--out <dir>]
                                        [--manifest <file>] [--receipt <file>] [--seal <file>]
     --help  prints the usage and exits 0
   `--candidate` defaults to the seal's candidateSha read from
   evidence/167-SEAL.json (asserted, never assumed). `--out` overrides the
   raw-output directory (default <write-root>/evidence/gate-raw/<candidateSha>/).
   `--seal <file>` selects the READ-only seal record used for candidate
   resolution and identity binding (default the archived
   evidence/167-SEAL.json); to qualify a new candidate, seal it one-shot
   outside the archive (`node scripts/qualify/seal-candidate.mjs --out <dir>`)
   and pass `--seal <dir>/167-SEAL.json`.
   Every write target lives under the WRITE root — the calling phase
   (168-qualify-instrument-review-fixes) by default, moved wholesale by
   GSD_QUALIFY_EVIDENCE_ROOT, per-file by --manifest/--receipt; a write
   target inside .planning/milestones/ is refused (exit 2) unless
   --allow-archive-write is passed (CR-03).

   Dispatch contract (pinned in 167-05): exports main(argv) and drops a
   leading `gate` token; import-safe via the invokedDirectly guard. The
   module spawns argv ARRAYS only — no shell strings, no composed commands.
   Zero installs: node: built-ins only (T-167-SC).
   ===================================================================== */
import { createHash } from 'node:crypto';
import { spawnSync, execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import console from 'node:console';
import { fileURLToPath, pathToFileURL } from 'node:url';

import { parseTapSummary } from './lane-runner.mjs';
import { PINNED_INPUTS, pinFiles } from './seal-candidate.mjs';

const MODULE_PATH = fileURLToPath(import.meta.url);
const REPO_ROOT = path.resolve(path.dirname(MODULE_PATH), '..', '..');
/* CR-02: the v3.24 archive (ca9edfd3) moved phases 160–167 under
 * .planning/milestones/v3.24-phases/ — resolve phase roots against the
 * layout that actually exists, falling back to the legacy path only
 * when the archived one is absent. */
const ARCHIVE_ROOT = path.join(REPO_ROOT, '.planning', 'milestones', 'v3.24-phases');
/* WR-03: the CR-03 WRITE guard covers the WHOLE .planning/milestones/ tree —
 * a sibling milestone directory (e.g. v3.25-phases) is preserved evidence
 * exactly like the v3.24 archive. READS (resolvePhaseDir, READ_PHASE_DIR,
 * SEAL_PATH) stay on ARCHIVE_ROOT: v3.24-phases is the source of truth for
 * sealed references. */
const MILESTONES_ROOT = path.join(REPO_ROOT, '.planning', 'milestones');
const resolvePhaseDir = slug => {
  const archived = path.join(ARCHIVE_ROOT, slug);
  return fs.existsSync(archived) ? archived : path.join(REPO_ROOT, '.planning', 'phases', slug);
};
/* Reads: the archived milestone is the source of truth for sealed
 * references — the seal is READ here, never rewritten. */
const READ_PHASE_DIR = resolvePhaseDir('167-integrated-qualification-ledger-closure');
const SEAL_PATH = path.join(READ_PHASE_DIR, 'evidence', '167-SEAL.json');
/* CR-03: reads and writes are SEPARATE roots. The CR-02 resolution fixed
 * EVERY phase-rooted constant — including the write targets — so a gate
 * run truncated the git-tracked evidence the archive preserves in place
 * (the round-1 fix report records this happening once). Writes now
 * resolve under WRITE_ROOT: the calling phase (168) by default, moved
 * per invocation by GSD_QUALIFY_EVIDENCE_ROOT. main() additionally
 * REFUSES any write target inside .planning/milestones/ unless
 * --allow-archive-write is passed explicitly, and the default raw-output
 * directory is per-candidate so a re-run can never truncate a prior
 * candidate's evidence. */
const WRITE_ROOT = process.env.GSD_QUALIFY_EVIDENCE_ROOT
  ? path.resolve(REPO_ROOT, process.env.GSD_QUALIFY_EVIDENCE_ROOT)
  : resolvePhaseDir('168-qualify-instrument-review-fixes');
const EVIDENCE_OUT = path.join(WRITE_ROOT, 'evidence');
const MANIFEST_OUT = path.join(EVIDENCE_OUT, '167-EVIDENCE-MANIFEST.jsonl');
const GATE_MD_OUT = path.join(WRITE_ROOT, '167-GATE.md');
const RAW_DIR_DEFAULT = path.join(EVIDENCE_OUT, 'gate-raw');
const SKIP_REFERENCE_PATH = path.join(resolvePhaseDir('160-evidence-intake-baseline-freeze'), 'evidence', 'skip-reference', 'skip-multiset-33.txt');

/* CR-03: the archive guard — a resolved path inside the milestone tree
 * (or the tree itself) is a write into git-tracked, preserved evidence.
 * WR-03: scoped to MILESTONES_ROOT (.planning/milestones/) so a sibling
 * milestone write target is refused too; reads remain on ARCHIVE_ROOT. */
const insideArchive = p => {
  const rel = path.relative(MILESTONES_ROOT, path.resolve(p));
  return rel === '' || (!rel.startsWith('..') && !path.isAbsolute(rel));
};

/* The four FIXED gate commands (T-167-12). Four separate child processes;
 * `npm run lint` is the whole lint gate — a scoped single-file eslint
 * subset is not a pass and is never constructed here. */
export const GATE_COMMANDS = Object.freeze([
  Object.freeze({ name: 'lint', display: 'npm run lint', args: ['run', 'lint'] }),
  Object.freeze({ name: 'formatCheck', display: 'npm run format:check', args: ['run', 'format:check'] }),
  Object.freeze({ name: 'build', display: 'npm run build', args: ['run', 'build'] }),
  Object.freeze({ name: 'test', display: 'npm test', args: ['test'] }),
]);

/* D-04 (REVIEW-04, IN-05): the bounded-timeout policy for all four gate
 * commands. Fixed in code — deliberately NOT flag- or env-configurable, so
 * an unbounded regression cannot be papered over with a knob. A child
 * still running at this bound is SIGKILLed by spawnSync (killSignal
 * defaults to SIGKILL — a child cannot catch or ignore it) and recorded as
 * an explicit timeout row (never an anonymous green), and the run ends
 * with a verdict, never a hang. */
export const GATE_CMD_TIMEOUT_MS = 900_000;

/* Preflight families: every optional-backend opt-in and every WAL/FLK
 * instrumentation variable must be unset (the gate is uninstrumented).
 * GSD_156_TRACE joins the family — scrubLaneEnv (lane-runner.mjs) treats
 * it as instrumentation, so the gate and the lane runner must agree on
 * what "instrumented" means in the same tree. */
const PREFLIGHT_PREFIXES = [/^MINIO_/, /^VSFTPD_/, /^SAMBATEST_/, /^GSD_WAL_TRACE/, /^GSD_164_TRACE/, /^GSD_156_TRACE/];
const PREFLIGHT_NAMES = ['DB_URL', 'POSTGRES_TEST_URL'];

export function usageText() {
  return [
    'usage: node scripts/qualify/gate.mjs --run --allowance <file> [--candidate <sha>] [--out <dir>]',
    '                                     [--manifest <file>] [--receipt <file>] [--seal <file>]',
    '',
    '  --run                explicit permission to execute the ~9-minute gate;',
    '                       without it this usage is printed and the tool exits 2',
    '  --allowance <file>   REQUIRED with --run: the named-skip-delta file; each line',
    '                       is `[+-]<count> <text>` naming, verbatim, every permitted',
    '                       delta versus the sealed 33-name skip reference — ANY',
    '                       unnamed delta is a refusal (the gate never stretches',
    '                       the wording)',
    '  --candidate <sha>    the sealed candidate SHA the gate is judged at',
    '                       (default: candidateSha from evidence/167-SEAL.json —',
    '                       asserted, never assumed)',
    '  --seal <file>        READ-only seal record used for candidate resolution',
    '                       and identity binding (default: the archived',
    '                       evidence/167-SEAL.json — never rewritten, deleted,',
    '                       or relocated). Fresh-seal handoff: seal a new',
    '                       candidate one-shot outside the archive with',
    '                       `node scripts/qualify/seal-candidate.mjs --out <dir>`',
    '                       and pass `--seal <dir>/167-SEAL.json`.',
    '  --out <dir>          raw-output directory (default: <write-root>/evidence/',
    '                       gate-raw/<candidateSha>/ — per-candidate, so a re-run',
    "                       never truncates a prior candidate's evidence)",
    '  --manifest <file>    the evidence-manifest jsonl the gate row is appended to',
    '                       (default: <write-root>/evidence/167-EVIDENCE-MANIFEST.jsonl)',
    '  --receipt <file>     the rendered GATE.md receipt path (default:',
    '                       <write-root>/167-GATE.md)',
    '  --allow-archive-write  permit write targets inside .planning/milestones/ —',
    '                       refused by default (CR-03: the archive preserves',
    '                       prior evidence in place; writes must never truncate',
    '                       it — the guard covers the WHOLE milestones tree,',
    '                       sibling milestones included)',
    '  --help               this usage',
    '',
    'The WRITE root defaults to the calling phase',
    '(.planning/phases/168-qualify-instrument-review-fixes) and moves',
    'wholesale with GSD_QUALIFY_EVIDENCE_ROOT; the archived milestone is a',
    'read-only source of truth (the seal, the sealed skip reference).',
    '',
    'Runs the four FIXED commands (npm run lint, npm run format:check,',
    'npm run build, npm test) as separate child processes in an uninstrumented',
    'environment, reconciles the skip-name multiset against the sealed',
    '33-name reference, asserts the D-06 flake attestation EMPTY separately,',
    'and emits the gate row plus the GATE.md receipt.',
    '',
    'Identity precondition (NV4, enforced before the first child process):',
    'the candidate SHA must resolve to a real commit; the seal record',
    '(candidateSha, treeSha, pinned files digests) must match it; the',
    'non-planning working tree must have no diff against the candidate and',
    'no untracked/modified files outside .planning — untracked reporting is',
    'pinned on the git command line (--untracked-files=normal) and drift',
    'hidden by assume-unchanged/skip-worktree index flags is refused. The',
    'index-flag refusal is fail-closed regardless of worktree content, so a',
    'partial/sparse checkout (skip-worktree entries outside the sparse cone)',
    'must materialize the full tracked non-.planning tree before gating.',
    'Trust boundary (IN-02): the binding covers git-tracked non-.planning',
    'content plus the PINNED_INPUTS digests; gitignored paths (node_modules/,',
    'dist/, .env*, /data/) are excluded and assumed provisioned from the',
    'lockfile. Any mismatch prints',
    '`gate: IDENTITY REFUSED — ...` and exits 1 — no gate command starts,',
    'no row is appended.',
  ].join('\n');
}

function parseArgs(argv) {
  const VALUE_FLAGS = ['--allowance', '--candidate', '--out', '--manifest', '--receipt', '--seal'];
  const BOOL_FLAGS = ['--run', '--help', '-h', '--allow-archive-write'];
  const out = { flags: {}, values: {} };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (BOOL_FLAGS.includes(arg)) {
      out.flags[arg === '-h' ? 'help' : arg.slice(2)] = true;
    } else if (VALUE_FLAGS.includes(arg)) {
      const v = argv[++i];
      /* WR-05 (D-06/T-168-13) + WR-19: a flag is never data — `--allowance
         --out` and `--allowance --run` must name the VALUE flag as the
         mistake, not swallow --out (or a boolean like --run) as the file
         and then blame an unrelated token. Mirrors pg-contrast.mjs. */
      if (v === undefined || v.startsWith('--') || BOOL_FLAGS.includes(v)) return { error: `${arg} requires a value` };
      out.values[arg.slice(2)] = v;
    } else {
      return { error: `unknown argument "${arg}"` };
    }
  }
  return { value: out };
}

/* (a) preflight — the offending env keys, empty when the environment is
 * clean for an uninstrumented ordinary gate. */
export function preflightProblems(env = process.env) {
  const bad = [];
  for (const key of Object.keys(env)) {
    if (PREFLIGHT_PREFIXES.some(re => re.test(key)) || PREFLIGHT_NAMES.includes(key)) bad.push(key);
  }
  /* CR-01: NODE_OPTIONS is this repository's instrumentation vehicle —
   * the FLK lane attaches 164's preload with
   * `env.NODE_OPTIONS = '--import …upload-preload.mjs'` and scrubLaneEnv
   * deletes ambient NODE_OPTIONS for exactly that reason. runBoundedCommand
   * passes no env, so every gate child inherits the parent's NODE_OPTIONS:
   * a preload hook under it means the measured suite was preloaded and the
   * gate can attest nothing. WR-11: the vehicle has more doors than
   * --import/-r/--require — the legacy `--loader` and the experimental
   * `--experimental-loader` forms attach hooks identically, so they are
   * refused too. */
  if (env.NODE_OPTIONS && /(^|\s)(--import|--require|-r|--loader|--experimental-loader)(\s|=|$)/.test(env.NODE_OPTIONS)) bad.push('NODE_OPTIONS');
  return bad.sort();
}

const sha256Hex = buf => createHash('sha256').update(buf).digest('hex');

/* (c) native spec footer — the lane-runner's parser plus the `suites` line
 * (the gate's footer contract is tests/pass/fail/skipped/suites/cancelled/todo). */
export function parseSpecFooter(stdout) {
  const base = parseTapSummary(stdout);
  let suites = null;
  for (const line of stdout.split('\n')) {
    const m = line.match(/^(?:ℹ|#)\s+suites\s+(\d+)/);
    if (m) suites = Number(m[1]);
  }
  return { ...base, suites };
}

/* (d) the sealed skip-multiset extraction, implemented byte-identically to
 * `grep '# SKIP' | sed -E 's/^﹣ //; s/ \([0-9.]+ms\) # SKIP$//' | LC_ALL=C sort`:
 * keep the lines containing '# SKIP', strip the `﹣ ` prefix, strip the
 * ` (Xms) # SKIP` suffix, sort in the C collation (code-unit order). */
export function extractSkipNames(stdout) {
  const names = [];
  for (const line of stdout.split('\n')) {
    if (!line.includes('# SKIP')) continue;
    let name = line.replace(/^﹣ /, '');
    name = name.replace(/ \([0-9.]+ms\) # SKIP$/, '');
    names.push(name);
  }
  return names.sort();
}

/* The multiset text digested by the gate: each name + '\n' — byte-identical
 * to the sealed skip-reference file shape (33 lines, trailing newline). */
export function multisetText(names) {
  return names.map(n => `${n}\n`).join('');
}

export function multisetDigest(names) {
  return sha256Hex(multisetText(names));
}

function multisetDiff(reference, observed) {
  const count = list => {
    const m = new Map();
    for (const n of list) m.set(n, (m.get(n) ?? 0) + 1);
    return m;
  };
  const ref = count(reference);
  const obs = count(observed);
  const added = [];
  const removed = [];
  for (const [n, c] of obs) {
    const short = Math.max(0, c - (ref.get(n) ?? 0));
    for (let i = 0; i < short; i++) added.push(n);
  }
  for (const [n, c] of ref) {
    const extra = Math.max(0, c - (obs.get(n) ?? 0));
    for (let i = 0; i < extra; i++) removed.push(n);
  }
  return { added, removed };
}

/* Parse the allowance file: `[+-]<count> <text>` lines; blank and '#'
 * comment lines carry owner annotations only. WR-12: a zero delta is a
 * refused padding line — it asserts nothing and can cover nothing, so it
 * may never appear. Each entry carries `remaining` (= |delta|): the count
 * of equal delta names the line may still cover. */
export function parseAllowance(text) {
  const entries = [];
  for (const line of text.split('\n')) {
    const t = line.trim();
    if (!t || t.startsWith('#')) continue;
    const m = t.match(/^([+-][0-9]+)\s+(.*)$/);
    if (!m) return { error: `allowance line is not a named delta: "${t}"` };
    const delta = Number(m[1]);
    if (delta === 0) return { error: `allowance line declares a zero delta: "${t}"` };
    entries.push({ delta, remaining: Math.abs(delta), text: m[2] });
  }
  return { entries };
}

/* (d) reconciliation — EVERY delta must be named verbatim in the allowance
 * (added names AND removed names), the +/- sums must equal the diff exactly,
 * and no delta line may be padding beyond the observed diff.
 *
 * WR-02 (hardening): name attribution is tied to the PARSED entries, never
 * to the raw file text. An entry's `text` is one full skip name (a name may
 * itself contain " + ", so entries are not tokenized); every delta name must
 * EQUAL one entry text exactly, and each entry is consumed against its
 * `remaining` count (WR-12: |delta|) so a single allowance line can never
 * cover more equal delta names than its declared count. A name appearing
 * only in a `#` comment satisfies nothing. */
export function reconcileWithAllowance({ referenceNames, observedNames, allowanceText }) {
  const { added, removed } = multisetDiff(referenceNames, observedNames);
  const parsed = parseAllowance(allowanceText ?? '');
  if (parsed.error) return { ok: false, added, removed, problems: [parsed.error] };
  const entries = [...parsed.entries];
  const plusSum = entries.filter(e => e.delta > 0).reduce((n, e) => n + e.delta, 0);
  const minusSum = entries.filter(e => e.delta < 0).reduce((n, e) => n + -e.delta, 0);
  const problems = [];
  /* WR-01: name attribution is SIGN-AWARE — an added delta may only be
   * covered by a positive entry and a removed delta only by a negative
   * one, so a wholesale sign swap never passes merely because the +/- sums
   * happen to be equal. WR-12: consumption decrements the entry's
   * `remaining` count instead of splicing it away, so a `+3 name` line
   * covers exactly three occurrences of that name and no more. */
  const coverDelta = (name, wantPositive) => {
    const idx = entries.findIndex(e => e.text === name && e.remaining > 0 && (wantPositive ? e.delta > 0 : e.delta < 0));
    if (idx === -1) return false;
    entries[idx].remaining -= 1;
    return true;
  };
  for (const name of added) {
    if (!coverDelta(name, true)) problems.push(`added skip is not named verbatim as a positive delta in the allowance: "${name}"`);
  }
  for (const name of removed) {
    if (!coverDelta(name, false)) problems.push(`removed skip is not named verbatim as a negative delta in the allowance: "${name}"`);
  }
  if (plusSum !== added.length) problems.push(`allowance +${plusSum} does not equal the observed added count ${added.length}`);
  if (minusSum !== removed.length) problems.push(`allowance -${minusSum} does not equal the observed removed count ${removed.length}`);
  /* IN-07: the former `parsed.entries.length === 0 && (added.length > 0 ||
   * removed.length > 0)` branch was dead weight — with no entries,
   * coverDelta has already reported every delta name and the sum checks
   * have already flagged every count mismatch, so a checker whose value is
   * a short auditable rule set carries no third redundant problem. */
  return { ok: problems.length === 0, added, removed, plusSum, minusSum, problems };
}

/* (e) the D-06 flake attestation — a claim SEPARATE from the multiset.
 * EMPTY only when supported: zero failure marks, zero cancellations, and
 * no failing case in the gate's own observed suite output. */
export function d06AttestationFor({ footer, testStdout }) {
  const notOk = testStdout
    .split('\n')
    .map(l => l.trim())
    .filter(l => l.startsWith('✖'));
  const marks = [];
  if ((footer.fail ?? 0) !== 0) marks.push(`footer fail=${footer.fail}`);
  if ((footer.cancelled ?? 0) !== 0) marks.push(`footer cancelled=${footer.cancelled}`);
  for (const l of notOk) marks.push(`failure mark: ${l.slice(0, 120)}`);
  if (marks.length === 0) return { attestation: 'EMPTY', marks: [] };
  return { attestation: `NOT EMPTY — ${marks.length} failure/cancel mark(s) observed during the gate run`, marks };
}

/* (b) one bounded spawn helper for every gate child (D-04). Normalizes the
 * spawnSync outcome to a fixed shape: `timedOut` is true ONLY when the
 * child was killed at its bound — spawnSync records that authoritatively
 * as error.code 'ETIMEDOUT' (WR-06: an externally delivered SIGTERM or
 * SIGKILL — the OOM killer, a supervisor — arrives as `signal` and stays
 * a red verdict, but is never misattributed to a bound it never reached),
 * `errorCode` carries `error.code` (or null), `hadError` records bare
 * error presence (backing the gate's exact `status ?? (error ? -1 : null)`
 * exitCode rule), and `timeoutMs` echoes the bound actually applied — the
 * field `commandHygiene` and the gate row render from.
 *
 * The bound is hard (MAJ-02): `killSignal` defaults to 'SIGKILL', which a
 * child cannot catch or ignore, so a child that survives SIGTERM dies at
 * the bound instead of overrunning it by seconds. Production call sites
 * never pass this option — it exists so a test case can inject 'SIGTERM'
 * and reproduce the catch-and-exit-0 shape that CR-01 guards against; it
 * is NOT a flag or environment surface (D-04). */
export function runBoundedCommand({
  bin = 'npm',
  args,
  cwd = REPO_ROOT,
  timeoutMs = GATE_CMD_TIMEOUT_MS,
  encoding = 'utf8',
  maxBuffer = 64 * 1024 * 1024,
  killSignal = 'SIGKILL',
}) {
  const started = Date.now();
  const r = spawnSync(bin, args, { cwd, encoding, maxBuffer, timeout: timeoutMs, killSignal });
  return {
    status: r.status,
    signal: r.signal ?? null,
    stdout: r.stdout ?? '',
    stderr: r.stderr ?? '',
    durationMs: Date.now() - started,
    timedOut: r.error?.code === 'ETIMEDOUT',
    errorCode: r.error?.code ?? null,
    hadError: Boolean(r.error),
    timeoutMs,
  };
}

/* The verdict helpers (CR-01 / T-168-15): a timeout is AUTHORITATIVE over
 * the child's own exit status. `gateExitCode` forces -1 whenever the spawn
 * was killed at its bound — no caller can resurrect a green from a timed-out
 * status — and otherwise keeps the existing rule
 * `status ?? (hadError ? -1 : null)`. `gateAllGreen` is true only when every
 * command both exits 0 and was not timed out; a timed-out command can never
 * contribute to a green verdict. */
export function gateExitCode({ status, hadError, timedOut }) {
  if (timedOut) return -1;
  return status ?? (hadError ? -1 : null);
}

export function gateAllGreen(results) {
  /* IN-05: an EMPTY results array is vacuously `.every`-green — a gate run
   * that somehow executed zero commands must not attest green. Zero
   * commands is a failure, not a pass. */
  return results.length > 0 && results.every(r => r.timedOut !== true && r.exitCode === 0);
}

/* (b) the four fixed commands — four separate child processes, argv arrays
 * only, raw output retained with digests. Every child is bounded by
 * GATE_CMD_TIMEOUT_MS through runBoundedCommand; a timed-out command keeps
 * the exitCode semantics THROUGH gateExitCode — the helper forces -1 when
 * `timedOut` (a timeout is authoritative over the child's own exit status,
 * CR-01: a child that catches the kill signal and exits 0 stays red) and
 * otherwise falls back to `status ?? (error ? -1 : null)` — and carries
 * additive `timedOut` / `timeoutMs` fields for the honest row. */
export function runGateCommands({ rawDir, cwd = REPO_ROOT }) {
  fs.mkdirSync(rawDir, { recursive: true });
  const results = [];
  for (const cmd of GATE_COMMANDS) {
    const r = runBoundedCommand({ bin: 'npm', args: cmd.args, cwd });
    const stdoutPath = path.join(rawDir, `${cmd.name}-stdout.txt`);
    const stderrPath = path.join(rawDir, `${cmd.name}-stderr.txt`);
    fs.writeFileSync(stdoutPath, r.stdout);
    fs.writeFileSync(stderrPath, r.stderr);
    results.push({
      name: cmd.name,
      display: cmd.display,
      exitCode: gateExitCode(r),
      signal: r.signal,
      durationMs: r.durationMs,
      stdout: r.stdout,
      stderr: r.stderr,
      stdoutPath,
      stderrPath,
      stdoutSha256: sha256Hex(r.stdout),
      stderrSha256: sha256Hex(r.stderr),
      timedOut: r.timedOut,
      timeoutMs: r.timeoutMs,
    });
  }
  return results;
}

/* The hygiene map for the receipt and the gate row (T-168-10): the ordinary
 * shape stays `exit <code> (<signal>)`; a child killed at its bound (D-04)
 * reads `exit <code> (killed at the <timeoutMs>ms timeout bound by <signal>)`
 * so the receipt distinguishes an explicit timeout from an anonymous red —
 * and names the signal only when one was actually observed (WR-06: an
 * ETIMEDOUT child that already exited records no signal, and none is
 * fabricated). A timed-out command can never be read as green. */
export function commandHygiene(results) {
  return Object.fromEntries(
    results.map(r => [
      r.name,
      r.timedOut
        ? `exit ${r.exitCode} (killed at the ${r.timeoutMs ?? GATE_CMD_TIMEOUT_MS}ms timeout bound${r.signal ? ` by ${r.signal}` : ''})`
        : `exit ${r.exitCode}${r.signal ? ` (${r.signal})` : ''}`,
    ]),
  );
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

/* (f) the gate row — the 161 key set plus skipMultisetDigest, allowance,
 * refrozen:{tests,pass,skip}, and (WR-02) the AGGREGATE verdict:
 * `allGreen` plus every command's own exit code. The row is the durable
 * artifact 167-10 judges — a lint/format/build red with a green `npm test`
 * must never persist as a green-looking row. */
export function buildGateRow({ candidateSha, footer, testExitCode, digest, hygiene, allowance, d06Attestation, rawDigests, allGreen, commandExitCodes }) {
  return {
    kind: 'gate',
    engine: 'sqlite',
    version: `node ${process.version} / sqlite ${sqliteVersion()}`,
    machine: 'local',
    cohort: 'ordinary-gate',
    candidateSha,
    tests: footer.tests,
    pass: footer.pass,
    fail: footer.fail,
    skip: footer.skipped,
    exitCode: testExitCode,
    allGreen: allGreen === true,
    commandExitCodes,
    d06Attestation,
    hygiene,
    /* IN-08: the digest lives here ONCE (skipMultisetDigest) — the former
     * second `digest` key stored the same value under two names and no
     * consumer ever read the short one. */
    skipMultisetDigest: digest,
    allowance,
    refrozen: { tests: footer.tests, pass: footer.pass, skip: footer.skipped },
    rawDigests,
  };
}

/* (f) the receipt — attempt table, skip reconciliation, hygiene table and
 * the D-06 EMPTY section, rendered as 167-GATE.md. */
export function renderGateMd({ row, results, referenceCount, added, removed, allowancePath }) {
  const cmdRows = results
    .map(r => `| \`${r.display}\` | ${r.exitCode} | ${r.durationMs}ms | \`${path.basename(r.stdoutPath)}\` \`${r.stdoutSha256.slice(0, 12)}…\` |`)
    .join('\n');
  const hyg = Object.entries(row.hygiene)
    .map(([k, v]) => `| ${k} | ${v} |`)
    .join('\n');
  const deltaLines =
    added.length === 0 && removed.length === 0
      ? 'None — the observed multiset equals the sealed 33-name reference exactly.'
      : [...added.map(n => `- ADDED (named in the allowance): ${n}`), ...removed.map(n => `- REMOVED (named in the allowance): ${n}`)].join('\n');
  return [
    '# 167-GATE — ordinary-gate attempt receipt',
    '',
    `Candidate: \`${row.candidateSha}\` — uninstrumented ordinary gate (preflight clean, every opt-in unset).`,
    '',
    '## Attempt receipt',
    '',
    '| command | exit | duration | raw stdout (sha256 prefix) |',
    '| --- | --- | --- | --- |',
    cmdRows,
    '',
    `Suite footer (native spec): tests ${row.tests} / pass ${row.pass} / fail ${row.fail} / skipped ${row.skip} / cancelled 0 (observed).`,
    '',
    '## Skip reconciliation',
    '',
    `- Sealed reference: ${referenceCount} names (\`.planning/phases/160-evidence-intake-baseline-freeze/evidence/skip-reference/skip-multiset-33.txt\`).`,
    `- Observed multiset digest: \`${row.skipMultisetDigest}\`.`,
    `- Allowance: \`${allowancePath}\`.`,
    '',
    deltaLines,
    '',
    '## Hygiene',
    '',
    '| command | result |',
    '| --- | --- |',
    hyg,
    '',
    '## D-06 flake attestation',
    '',
    `**${row.d06Attestation}** — claimed separately from the skip multiset: the gate's own observed run shows zero failure marks and zero cancellations, so no new flake signature is attested by this gate.`,
    '',
    `Re-frozen baseline (167-10 judges this row): tests ${row.refrozen.tests} / pass ${row.refrozen.pass} / skip ${row.refrozen.skip}.`,
    '',
  ].join('\n');
}

/* NV4 (T-194-03): git subprocesses use argv ARRAYS only — never a shell
 * string, never composed commands. Mirror of seal-candidate.mjs's git()
 * with an injectable cwd so the binding check can target any root. */
function gitOut(root, args) {
  return execFileSync('git', args, { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
}

/* NV4 (T-194-01): bind the executed working tree to the sealed candidate
 * identity. Fail-closed — every check either passes or contributes a
 * concrete problem; the caller refuses with exit 1 before any child runs
 * (a drifted/untracked/mismatched tree can never record a green row under
 * the sealed SHA). The seal record is a READ target only. */
export function treeIdentityProblems({ root = REPO_ROOT, sealPath = SEAL_PATH, candidateSha } = {}) {
  const problems = [];
  if (typeof candidateSha !== 'string' || !/^[0-9a-f]{40}$/.test(candidateSha)) {
    return { ok: false, problems: ['candidate is not a 40-hex SHA'] };
  }
  let candidateTree;
  try {
    gitOut(root, ['rev-parse', '--verify', `${candidateSha}^{commit}`]);
    candidateTree = gitOut(root, ['rev-parse', `${candidateSha}^{tree}`]);
  } catch {
    problems.push(`candidate ${candidateSha} does not resolve to a commit in ${root}`);
    return { ok: false, problems };
  }
  /* Fail-closed (CR-01): the seal record is MANDATORY for binding — an
   * absent path (including with an explicit --candidate) refuses; it never
   * downgrades to git-only binding. */
  if (!fs.existsSync(sealPath)) {
    return { ok: false, problems: [`seal record is absent at ${sealPath} — refusing to bind the tree without the sealed identity`] };
  }
  let seal;
  try {
    seal = JSON.parse(fs.readFileSync(sealPath, 'utf8'));
  } catch (err) {
    problems.push(`seal record unreadable at ${sealPath}: ${err && err.message ? err.message : err}`);
    return { ok: false, problems };
  }
  /* WR-02: validate the parsed shape before any property read. */
  if (!seal || typeof seal !== 'object' || Array.isArray(seal)) {
    problems.push(`seal record is not a JSON object at ${sealPath}`);
    return { ok: false, problems };
  }
  if (seal.candidateSha !== candidateSha) {
    problems.push(`candidate ${candidateSha} does not match the sealed candidate ${seal.candidateSha}`);
  }
  if (seal.treeSha !== candidateTree) {
    problems.push(`sealed treeSha ${seal.treeSha} does not match candidate tree ${candidateTree}`);
  }
  /* Structural equality: values are 64-hex digests OR the honest
   * {missing:true} marker (pinFiles) — string comparison would
   * mishandle the marker, so compare JSON forms. */
  /* WR-03: the loop is driven from PINNED_INPUTS (the authoritative pin
   * set) so an omitted pinned input refuses; extra seal keys are
   * deliberately accepted — a stale extra key cannot weaken the binding. */
  const pinned = pinFiles(root, PINNED_INPUTS).files;
  if (!seal.files || typeof seal.files !== 'object' || Array.isArray(seal.files)) {
    problems.push(`seal record carries no pinned files map at ${sealPath}`);
  } else {
    const sealedFiles = seal.files;
    for (const rel of PINNED_INPUTS) {
      if (!Object.hasOwn(sealedFiles, rel)) {
        problems.push(`seal record does not pin required input: ${rel}`);
      } else if (JSON.stringify(pinned[rel]) !== JSON.stringify(sealedFiles[rel])) {
        problems.push(`pinned input drifted: ${rel}`);
      }
    }
  }
  try {
    gitOut(root, ['diff', '--exit-code', candidateSha, '--', '.', ':!.planning']);
  } catch {
    problems.push(`working tree differs from candidate ${candidateSha} on non-planning paths`);
  }
  /* WR-01: a failing git status becomes a refusal problem — never a throw.
   * T-194-10: untracked reporting is pinned ON THE COMMAND LINE
   * (--untracked-files=normal) so a repo/global `status.showUntrackedFiles=no`
   * config cannot hide untracked non-.planning drift from this check. */
  try {
    if (gitOut(root, ['status', '--porcelain', '--untracked-files=normal', '--', '.', ':!.planning']) !== '') {
      problems.push('untracked or modified files exist outside .planning');
    }
  } catch (err) {
    problems.push(`git status failed: ${err && err.message ? err.message : err}`);
  }
  /* T-194-10: index flags can hide worktree drift from BOTH `git diff` and
   * `git status` — a lowercase tag marks an --assume-unchanged entry and `S`
   * marks a --skip-worktree entry; a normal `H` entry is accepted. Any
   * flagged tracked non-.planning entry refuses (fail-closed): a flagged
   * entry could carry uncommitted drift invisible to the checks above. */
  try {
    const flagged = gitOut(root, ['ls-files', '-v', '--', '.', ':!.planning'])
      .split('\n')
      .filter(l => l.length > 0 && /^[a-zS]/.test(l));
    if (flagged.length > 0) {
      problems.push(`index flags hide worktree drift: ${flagged.slice(0, 5).join(', ')}${flagged.length > 5 ? `, +${flagged.length - 5} more` : ''}`);
    }
  } catch (err) {
    problems.push(`git ls-files failed: ${err && err.message ? err.message : err}`);
  }
  return { ok: problems.length === 0, problems };
}

function candidateFromSeal(sealPath = SEAL_PATH) {
  if (!fs.existsSync(sealPath)) return null;
  try {
    const seal = JSON.parse(fs.readFileSync(sealPath, 'utf8'));
    return typeof seal.candidateSha === 'string' && /^[0-9a-f]{40}$/.test(seal.candidateSha) ? seal.candidateSha : null;
  } catch {
    return null;
  }
}

/* main(argv) — the dispatch-contract entry. Drops a leading `gate` token.
 * Exit 0 = green verdict recorded; 1 = honest refusal/red; 2 = usage. */
export async function main(argv) {
  const args = argv[0] === 'gate' ? argv.slice(1) : argv.slice();
  const parsed = parseArgs(args);
  if (parsed.error || args.length === 0) {
    if (parsed.error) console.error(`gate: ${parsed.error}`);
    console.error(usageText());
    return 2;
  }
  const { flags, values } = parsed.value;
  if (flags.help) {
    console.log(usageText());
    return 0;
  }
  if (!flags.run) {
    console.error('gate: refusing to start — the gate executes only on an explicit --run (an accidental invocation must never start a ~9-minute gate)');
    console.error(usageText());
    return 2;
  }
  if (!values.allowance) {
    console.error('gate: --allowance <file> is required with --run');
    console.error(usageText());
    return 2;
  }
  const problems = preflightProblems();
  if (problems.length > 0) {
    console.error(
      `gate: PREFLIGHT REFUSED — the ordinary gate must run uninstrumented; these opt-in/instrumentation variables are set: ${problems.join(', ')}`,
    );
    return 1;
  }
  if (!fs.existsSync(values.allowance)) {
    console.error(`gate: the allowance file is absent: ${values.allowance}`);
    return 1;
  }
  /* NV4: --seal selects the READ-only seal record for both candidate
   * resolution and the identity binding below. */
  const sealPath = values.seal ? path.resolve(values.seal) : SEAL_PATH;
  let candidateSha = values.candidate;
  if (candidateSha === undefined) candidateSha = candidateFromSeal(sealPath);
  if (typeof candidateSha !== 'string' || !/^[0-9a-f]{40}$/.test(candidateSha)) {
    console.error(`gate: --candidate must be a 40-hex git SHA (or a readable ${sealPath} carrying one), got "${values.candidate ?? '<none>'}"`);
    return 2;
  }

  /* CR-03: resolve every write target BEFORE anything runs, and refuse the
   * archived milestone unless the operator explicitly allows it. The
   * refusal happens before the first child process — a refused run must
   * not even truncate a raw file. */
  const rawDir = values.out ? path.resolve(values.out) : path.join(RAW_DIR_DEFAULT, candidateSha);
  const manifestPath = values.manifest ? path.resolve(values.manifest) : MANIFEST_OUT;
  const gateMdPath = values.receipt ? path.resolve(values.receipt) : GATE_MD_OUT;
  const archiveTargets = [rawDir, manifestPath, gateMdPath].filter(insideArchive);
  if (archiveTargets.length > 0 && !flags['allow-archive-write']) {
    console.error(
      `gate: refusing to write into the archived milestone — every write target must live outside .planning/milestones/ (pass --allow-archive-write to override): ${archiveTargets.join(', ')}`,
    );
    return 2;
  }

  /* NV4 (T-194-01): bind the executed tree to the sealed candidate identity
   * BEFORE anything runs — after the CR-03 archive guard, before the
   * allowance/skip-reference reads and runGateCommands. A refusal starts no
   * child process and appends no gate row: a drifted, untracked, or
   * seal-mismatched tree can never produce a green promotion row under the
   * sealed SHA. */
  const identity = treeIdentityProblems({ root: REPO_ROOT, sealPath, candidateSha });
  if (!identity.ok) {
    console.error(`gate: IDENTITY REFUSED — ${identity.problems.join('; ')}`);
    for (const p of identity.problems) console.error(`  - ${p}`);
    console.error('gate: no gate row emitted, no gate command started — the executed tree does not match the sealed identity.');
    return 1;
  }

  const allowanceText = fs.readFileSync(values.allowance, 'utf8');
  if (!fs.existsSync(SKIP_REFERENCE_PATH)) {
    console.error(`gate: the sealed skip reference is missing: ${SKIP_REFERENCE_PATH}`);
    return 1;
  }
  const referenceNames = fs
    .readFileSync(SKIP_REFERENCE_PATH, 'utf8')
    .split('\n')
    .filter(l => l.length > 0);

  console.log('gate: running the four FIXED commands (lint, format:check, build, test) — uninstrumented, separate child processes');
  const results = runGateCommands({ rawDir });
  const testResult = results.find(r => r.name === 'test');
  const footer = parseSpecFooter(testResult.stdout);
  if (footer.tests === null || footer.tests === undefined) {
    console.error(`gate: REFUSED — the native spec footer was not found in the npm test output (raw retained at ${testResult.stdoutPath})`);
    return 1;
  }

  const observedNames = extractSkipNames(testResult.stdout);
  const digest = multisetDigest(observedNames);
  const reconciliation = reconcileWithAllowance({ referenceNames, observedNames, allowanceText });
  if (!reconciliation.ok) {
    console.error(
      `gate: SKIP-MULTISET REFUSED — observed ${observedNames.length} names (digest ${digest}); every delta must be named verbatim in ${values.allowance}:`,
    );
    for (const p of reconciliation.problems) console.error(`  - ${p}`);
    console.error('gate: no gate row emitted — the gate never stretches the wording.');
    return 1;
  }

  const d06 = d06AttestationFor({ footer, testStdout: testResult.stdout });
  if (d06.attestation !== 'EMPTY') {
    console.error(`gate: D-06 REFUSED — ${d06.attestation}`);
    console.error('gate: no gate row emitted — an attestation is claimed only if supported.');
    return 1;
  }

  const hygiene = commandHygiene(results);
  /* WR-02: the verdict is computed BEFORE the row is built, so the durable
   * row carries it — a lint/format/build red with a green npm test can
   * never persist as a green-looking gate row. */
  const allGreen = gateAllGreen(results);
  const row = buildGateRow({
    candidateSha,
    footer,
    testExitCode: testResult.exitCode,
    digest,
    hygiene,
    allGreen,
    commandExitCodes: Object.fromEntries(results.map(r => [r.name, r.exitCode])),
    allowance: { file: values.allowance, added: reconciliation.added.length, removed: reconciliation.removed.length },
    d06Attestation: d06.attestation,
    rawDigests: Object.fromEntries(
      results.flatMap(r => [
        [`${r.name}.stdout`, r.stdoutSha256],
        [`${r.name}.stderr`, r.stderrSha256],
      ]),
    ),
  });

  fs.mkdirSync(path.dirname(manifestPath), { recursive: true });
  fs.appendFileSync(manifestPath, `${JSON.stringify(row)}\n`);
  const md = renderGateMd({
    row,
    results,
    referenceCount: referenceNames.length,
    added: reconciliation.added,
    removed: reconciliation.removed,
    allowancePath: values.allowance,
  });
  fs.writeFileSync(gateMdPath, md);

  console.log(
    `gate: verdict recorded — ${row.tests}/${row.pass}/${row.fail}/${row.skip}, multiset digest ${digest}, D-06 ${row.d06Attestation}, hygiene ${results.map(r => `${r.name}=exit ${r.exitCode}`).join(', ')}`,
  );
  console.log(`gate: row appended to ${manifestPath}; receipt rendered at ${gateMdPath}`);
  return allGreen ? 0 : 1;
}

const invokedDirectly = Boolean(process.argv[1]) && pathToFileURL(process.argv[1]).href === import.meta.url;
if (invokedDirectly) {
  main(process.argv.slice(2))
    .then(code => {
      process.exitCode = Number(code) || 0;
    })
    .catch(err => {
      console.error(`gate: ${err && err.message ? err.message : err}`);
      process.exitCode = 1;
    });
}
