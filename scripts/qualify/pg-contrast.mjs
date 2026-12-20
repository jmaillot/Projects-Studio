#!/usr/bin/env node
/* =====================================================================
   scripts/qualify/pg-contrast.mjs — the dual-engine contrast batch tool.

   Phase 167 Plan 08 (D-08, T-167-20, T-167-SC). Committed in Wave 1 so
   that the plan which runs the PG batch (167-12) only executes sealed
   bytes: the tool already exists at seal time and can REFUSE rather than
   produce a comfortable green.

   Contract (167-08):
     - The batch shape is PREDECLARED in the Q3 decision file: a
       `Runs: <n>` line plus exactly n pair lines
       `- sqlite->pg: what the pair discriminates`. parseDeclaration
       throws a named DeclarationError when the `Runs:` line is absent or
       when the pair-line count disagrees with it — a table can never be
       extended after the first observation.
     - Declaration rows (kind:'contrast-declaration') are appended to
       <out>/contrast.jsonl BEFORE any observation row; one
       kind:'contrast' row per declared run plus a final
       kind:'contrast-summary' row.
     - The Postgres DSN is read ONLY from POSTGRES_TEST_URL or
       GSD_WAL_TRACE_PG_URL — never from argv, never written to a row,
       a filename or stdout. When no DSN is set or the server cannot be
       reached, every declared run is recorded
       {kind:'contrast', status:'not-exercisable', reason} and the tool
       exits 0 — D-08's honest alternative, never a silent skip, never a
       fabricated pass.
     - --run <k> (Q12 ruling a, supersession #7): per-run selector. Exactly
       run k executes and exactly ONE declaration row is appended — the
       per-run-vehicle batch (each pg-source run under its OWN disposable
       container) therefore yields exactly the predeclared 6-row shape across
       six invocations. Without the flag the invocation is byte-identical to
       the sealed tool: all declared runs, one invocation. With --run k the
       DSN gate applies to the SELECTED run only: a pg-source selected run
       without a reachable DSN is recorded not-exercisable (reason, exit 0);
       a sqlite-source selected run needs no DSN and is observed directly.
     - --audit-redaction scans every *.jsonl / *.md under --out (default:
       the 167 phase evidence directory, resolved from the glob pinned in
       DEFAULT_AUDIT_GLOB below, so 167-12 can call it without repeating
       the flag) for a raw uuid-shaped 36-char id or a
       postgres(ql)://user:pass@ DSN, prints file names and match kinds
       only, and exits 1 on any hit.
     - Zero installs: node: built-ins only; the existing `pg` dependency
       is imported lazily inside the run path, only when a DSN is present
       (T-167-SC). The batch recipe per declared run replays the proven
       161/165 contrast cell: GSD_WAL_TRACE=1 GSD_WAL_TRACE_RUNS=1
       node --test test/wal-visibility-trace.test.mjs under the pair's
       source engine, DSN forwarded to the child as env secret only.

   Import-safe: importing this module never executes a verb (the
   invokedDirectly guard below). Exported main(argv) drops a leading
   `contrast` token per the dispatch contract pinned in 167-05 (the
   qualify.mjs router keeps the verb in the argv it forwards; a direct
   call starts with a flag, so there is nothing to drop).
   ===================================================================== */
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { scrubLaneEnv } from './lane-runner.mjs';

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const DEFAULT_AUDIT_GLOB = '.planning/phases/167-*/evidence';
/* CR-02: the v3.24 archive (ca9edfd3) moved phase 167 under
 * .planning/milestones/v3.24-phases/ — the default audit directory
 * resolves through both roots, archived first. The legacy glob stays
 * as the display form in the usage/error text. */
const DEFAULT_AUDIT_GLOBS = ['.planning/milestones/v3.24-phases/167-*/evidence', DEFAULT_AUDIT_GLOB];
const ROWS_FILE = 'contrast.jsonl';
const HARNESS = 'test/wal-visibility-trace.test.mjs';
const PG_PROBE_TIMEOUT_MS = 5000;
const DSN_ENV_KEYS = Object.freeze(['POSTGRES_TEST_URL', 'GSD_WAL_TRACE_PG_URL']);

/* D-04 (REVIEW-04, IN-05): the bounded-timeout policy for the harness
 * child. Mirrors SLOT_TIMEOUT_MS in lane-runner.mjs (240_000 ms) so a
 * contrast run can never outlive the slot runner it reports beside.
 * Fixed in code — deliberately NOT flag- or env-configurable. A harness
 * killed at this bound is recorded honestly as a timed-out row (never an
 * anonymous red), and the batch ends with a verdict, never a hang. */
export const HARNESS_TIMEOUT_MS = 240_000;

/* Named refusal: the declaration is the predeclared table. Any disagreement
   between the `Runs:` count and the pair lines makes the batch impossible —
   that throw is what makes a post-hoc table impossible. */
class DeclarationError extends Error {
  constructor(message) {
    super(message);
    this.name = 'DeclarationError';
  }
}

export function parseDeclaration(text) {
  const runsMatch = text.match(/^Runs:\s*(\d+)\s*$/m);
  if (!runsMatch) {
    throw new DeclarationError('decision file has no `Runs: <n>` line — the contrast table cannot be declared after the first observation (Q3/D-08)');
  }
  const runs = Number(runsMatch[1]);
  if (!Number.isInteger(runs) || runs < 1) {
    throw new DeclarationError(`\`Runs: ${runsMatch[1]}\` is not a positive integer`);
  }
  const pairs = [];
  for (const raw of text.split(/\r?\n/)) {
    const m = raw.match(/^-\s*(\S+?)\s*->\s*(\S+?)\s*:\s*(.+?)\s*$/);
    if (!m) continue;
    const source = m[1];
    const target = m[2];
    for (const engine of [source, target]) {
      if (engine !== 'sqlite' && engine !== 'pg') {
        throw new DeclarationError(`pair "${source}->${target}" names an unknown engine "${engine}" (expected sqlite/pg)`);
      }
    }
    if (source === target) {
      throw new DeclarationError(`pair "${source}->${target}" is not dual-engine`);
    }
    /* WR-04 (hardening): direction is derived here so every durable row
     * (declaration, observed, not-exercisable, stdio) is self-describing —
     * the engine pair in the 167-DECISION-Q3 table shape (`pg->sqlite` /
     * `sqlite->pg`), never a phantom undefined key dropped by stringify. */
    pairs.push({ source, target, pair: `${source}->${target}`, direction: `${source}->${target}`, discriminates: m[3] });
  }
  if (pairs.length !== runs) {
    throw new DeclarationError(`declared pair count (${pairs.length}) disagrees with \`Runs: ${runs}\` — exactly ${runs} pair line(s) must be predeclared`);
  }
  return { runs, pairs };
}

const DSN_RE = /\bpostgres(?:ql)?:\/\/[^\s:@'"]+:[^\s@'"]+@/gi;
const UUID_RE = /\b[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\b/gi;

/* Pure redaction scanner (T-167-20): returns the offending matches for a raw
   uuid-shaped 36-char id and for a postgres(ql)://user:pass@ DSN. */
export function scanForSecrets(text) {
  const hits = [];
  for (const m of text.matchAll(DSN_RE)) hits.push({ kind: 'dsn', match: m[0], index: m.index });
  for (const m of text.matchAll(UUID_RE)) hits.push({ kind: 'uuid', match: m[0], index: m.index });
  return hits.sort((a, b) => a.index - b.index);
}

function usageText() {
  return `usage: node scripts/qualify/pg-contrast.mjs --decision <decision.md> --candidate <sha> --out <dir> [--run <k>]
       node scripts/qualify/pg-contrast.mjs --audit-redaction [--out <dir>]   (default: ${DEFAULT_AUDIT_GLOB}/)

The dual-engine contrast batch (Phase 167 D-08). The batch shape is
predeclared in the Q3 decision file: a \`Runs: <n>\` line plus exactly n
pair lines \`- sqlite->pg: what the pair discriminates\`. Declaration rows
are appended to <out>/contrast.jsonl before any observation row.

--run <k> (Q12 ruling a) selects exactly run k: one declaration row, run
k executed, one summary row — the per-run-vehicle batch shape. Default
(without the flag) runs every declared run in one invocation, unchanged.

The Postgres DSN is read ONLY from POSTGRES_TEST_URL or
GSD_WAL_TRACE_PG_URL — never from argv — and is never written to a row,
a filename or stdout. When no DSN is set or the server cannot be reached,
every declared run is recorded {kind:'contrast', status:'not-exercisable',
reason} and the tool exits 0 (D-08's honest alternative). With --run k the
gate applies to the selected run only: a sqlite-source selected run needs
no DSN and is observed directly.

--audit-redaction scans every *.jsonl/*.md under --out (default:
${DEFAULT_AUDIT_GLOB}/) for a raw uuid-shaped 36-char id or a
postgres(ql)://user:pass@ DSN, prints file names and match kinds only, and
exits 1 on any hit. A run batch without --out is refused (exit 2).`;
}

function parseArgs(args) {
  const flags = { audit: false, decision: null, candidate: null, out: null, run: null };
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === '--audit-redaction') {
      flags.audit = true;
      continue;
    }
    if (a === '--decision' || a === '--candidate' || a === '--out' || a === '--run') {
      const value = args[i + 1];
      if (!value || value.startsWith('--')) return { error: `missing value for ${a}` };
      flags[a.slice(2)] = value;
      i++;
      continue;
    }
    return { error: `unknown argument: ${a}` };
  }
  return { value: flags };
}

function sha256File(file) {
  if (!fs.existsSync(file)) return 'absent';
  return createHash('sha256').update(fs.readFileSync(file)).digest('hex');
}

function relToRoot(file) {
  return path.relative(REPO_ROOT, file);
}

function gitHead() {
  const r = spawnSync('git', ['rev-parse', 'HEAD'], { cwd: REPO_ROOT, encoding: 'utf8' });
  return r.status === 0 ? String(r.stdout || '').trim() : null;
}

/* The DSN crosses only here: env-only read (T-167-20). */
function dsnFromEnv() {
  for (const key of DSN_ENV_KEYS) {
    const value = process.env[key];
    if (value) return value;
  }
  return '';
}

/* Lazy pg import (T-167-SC): reached only when a DSN is present. The probe
   never returns the driver error message — only its code — so no connection
   detail can reach a row or stdout. */
async function probePg(dsn) {
  const { Pool } = await import('pg');
  const pool = new Pool({ connectionString: dsn, max: 2, connectionTimeoutMillis: PG_PROBE_TIMEOUT_MS });
  try {
    await pool.query('select 1');
    return { ok: true, pool };
  } catch (err) {
    try {
      await pool.end();
    } catch {
      /* pool already dead — nothing left to clean */
    }
    return { ok: false, code: err.code || 'CONNECTION_FAILED' };
  }
}

/* Child env for the harness child (WR-16): the SAME lane-scoped scrubbing
   the lane-runner applies — one implementation, imported — so the gate
   opt-in traces (GSD_164_TRACE, GSD_156_TRACE), ambient NODE_OPTIONS, and
   every DSN-bearing variable are stripped here exactly as in a proof slot.
   The recipe vars are set explicitly by runHarness after the scrub; the DSN
   itself is forwarded ONLY to pg-backend children, only via env. */
function harnessEnv() {
  return scrubLaneEnv(process.env);
}

/* One bounded node-spawn helper for the harness child (D-04): the same
 * normalization rule as the gate's runBoundedCommand — `timedOut` is true
 * ONLY when the child was killed at its bound (spawnSync records that
 * authoritatively as error.code 'ETIMEDOUT' — WR-06: an externally
 * delivered SIGTERM/SIGKILL arrives as `signal` and stays a red row, but
 * is never misattributed to a bound it never reached), `errorCode` carries
 * `error.code` (or null), `hadError` records bare error presence, and
 * `timeoutMs` echoes the bound actually applied.
 *
 * The bound is hard (MAJ-02, mirroring gate.mjs): `killSignal` defaults to
 * 'SIGKILL', which a child cannot catch or ignore, so a child that survives
 * SIGTERM dies at the bound instead of overrunning it by seconds. The
 * option is a TEST SEAM ONLY — production call sites never pass it — never
 * a flag or environment surface (D-04). */
export function runBoundedNode(args, { timeoutMs = HARNESS_TIMEOUT_MS, cwd = REPO_ROOT, env, killSignal = 'SIGKILL', maxBuffer = 64 * 1024 * 1024 } = {}) {
  const startedAtMs = Date.now();
  const r = spawnSync(process.execPath, args, {
    cwd,
    env,
    stdio: ['ignore', 'pipe', 'pipe'],
    encoding: 'utf8',
    timeout: timeoutMs,
    killSignal,
    /* IN-02: an explicit buffer bound (64 MiB) — the default 1 MiB spawnSync
       buffer would truncate (ENOBUFS) a verbose harness child's stdio and
       the run would be judged on clipped evidence. */
    maxBuffer,
  });
  return {
    status: r.status,
    signal: r.signal ?? null,
    stdout: r.stdout ?? '',
    stderr: r.stderr ?? '',
    durationMs: Date.now() - startedAtMs,
    timedOut: r.error?.code === 'ETIMEDOUT',
    errorCode: r.error?.code ?? null,
    hadError: Boolean(r.error),
    timeoutMs,
  };
}

/* One declared run = one proven contrast-cell recipe (161/165):
   GSD_WAL_TRACE=1 GSD_WAL_TRACE_RUNS=1 GSD_WAL_TRACE_HELD_MODE=tx
   GSD_WAL_TRACE_HOLD_MS=0 GSD_WAL_TRACE_OUT=<fresh path>
   GSD_WAL_TRACE_BACKEND=<source engine> node --test <harness>.
   The harness child is bounded by HARNESS_TIMEOUT_MS through
   runBoundedNode (D-04) — a missing or wedged backend is killed at
   the bound (SIGKILL since 168-05 hardened it) instead of hanging
   the instrument. */
function runHarness(declarationRun, outDir, dsn) {
  const stamp = String(declarationRun.run).padStart(2, '0');
  const runsArtifact = path.join(outDir, `contrast-run-${stamp}.runs.jsonl`);
  const stdioArtifact = path.join(outDir, `contrast-run-${stamp}.out.jsonl`);
  const env = {
    ...harnessEnv(),
    GSD_WAL_TRACE: '1',
    GSD_WAL_TRACE_RUNS: '1',
    GSD_WAL_TRACE_HELD_MODE: 'tx',
    GSD_WAL_TRACE_HOLD_MS: '0',
    GSD_WAL_TRACE_OUT: runsArtifact,
    GSD_WAL_TRACE_BACKEND: declarationRun.source,
  };
  if (declarationRun.source === 'pg') env.GSD_WAL_TRACE_PG_URL = dsn;
  const child = runBoundedNode(['--test', HARNESS], { cwd: REPO_ROOT, env });
  const durationSec = Math.round(child.durationMs / 100) / 10;
  /* stdio capture is a *.jsonl artifact so --audit-redaction scans it too.
   * `timedOut` is the one deliberate timeout addition (D-04) — the
   * pre-existing field set (kind/run/pair/direction/command/exitCode/
   * signal/stdout/stderr) is unchanged. */
  fs.writeFileSync(
    stdioArtifact,
    `${JSON.stringify({
      kind: 'contrast-stdio',
      run: declarationRun.run,
      pair: declarationRun.pair,
      direction: declarationRun.direction,
      command: `GSD_WAL_TRACE=1 GSD_WAL_TRACE_RUNS=1 GSD_WAL_TRACE_HELD_MODE=tx GSD_WAL_TRACE_HOLD_MS=0 GSD_WAL_TRACE_BACKEND=${declarationRun.source} node --test ${HARNESS}`,
      exitCode: child.status,
      signal: child.signal,
      timedOut: child.timedOut,
      stdout: child.stdout,
      stderr: child.stderr,
    })}\n`,
  );
  return {
    status: child.status,
    signal: child.signal,
    timedOut: child.timedOut,
    runsArtifact,
    stdioArtifact,
    durationSec,
  };
}

function notExercisableRow(declarationRun, reason, candidate) {
  return {
    kind: 'contrast',
    run: declarationRun.run,
    engine: declarationRun.source,
    pair: declarationRun.pair,
    direction: declarationRun.direction,
    discriminates: declarationRun.discriminates,
    status: 'not-exercisable',
    reason,
    candidate,
    timestamp: new Date().toISOString(),
  };
}

/* Row fields for an OBSERVED contrast run (T-168-10): the caller's
 * `timedOut` — the helper verdict threaded through runHarness — is
 * AUTHORITATIVE over `status` (MAJ-03): a timed-out run is forced to
 * `exitCode: -1` even when the child exited 0 after catching the kill
 * signal, so it can never be written as a clean row.
 *
 * WR-06: the signal is a SECONDARY marker only — an externally delivered
 * SIGTERM/SIGKILL (OOM killer, supervisor, ENOBUFS abort) keeps the verdict
 * red through `exitCode: status ?? -1`, but is never misattributed to the
 * HARNESS_TIMEOUT_MS bound: a non-timed-out row killed on a signal carries
 * `reason` naming the signal and stating it was NOT a bound timeout, while
 * a timed-out row names the bound and the observed signal only when one
 * exists (never a fabricated SIGKILL). A clean run keeps the pre-168 field
 * values exactly (`{ exitCode: 0, signal: null, timedOut: false,
 * durationSec }`, no `reason` key). The not-exercisable row shape above is
 * untouched: it is a different honest outcome and never gains a timeout
 * marker. */
export function contrastRunFields({ status, signal, durationSec, timedOut }, timeoutMs = HARNESS_TIMEOUT_MS) {
  const isTimedOut = Boolean(timedOut);
  const fields = { exitCode: isTimedOut ? -1 : (status ?? -1), signal: signal ?? null, timedOut: isTimedOut, durationSec };
  if (isTimedOut) {
    fields.reason = signal
      ? `harness killed by ${signal} after ${timeoutMs}ms timeout (HARNESS_TIMEOUT_MS)`
      : `harness killed at the ${timeoutMs}ms timeout bound (HARNESS_TIMEOUT_MS) — no signal recorded`;
  } else if (signal) {
    fields.reason = `harness died on ${signal} (external signal, not a bound timeout)`;
  }
  return fields;
}

async function runBatch(flags) {
  if (!flags.out || !flags.decision || !flags.candidate) {
    console.error(usageText());
    return 2;
  }
  const decisionPath = path.resolve(flags.decision);
  if (!fs.existsSync(decisionPath) || !fs.statSync(decisionPath).isFile()) {
    console.error(`pg-contrast: decision file not found: ${flags.decision}`);
    return 2;
  }
  /* The refusal happens BEFORE any row is written: a batch whose declared
     table is absent or self-inconsistent writes nothing (167-08 done). */
  let declaration;
  try {
    declaration = parseDeclaration(fs.readFileSync(decisionPath, 'utf8'));
  } catch (err) {
    console.error(`pg-contrast: ${err.name}: ${err.message}`);
    return 1;
  }
  const outDir = path.resolve(flags.out);
  fs.mkdirSync(outDir, { recursive: true });
  const rowsPath = path.join(outDir, ROWS_FILE);
  const candidate = flags.candidate;
  const head = gitHead();
  const startedAt = new Date().toISOString();
  const append = row => fs.appendFileSync(rowsPath, `${JSON.stringify(row)}\n`);

  /* Q12 ruling (a): optional per-run selector. Absent → null, byte-identical
     to the sealed CLI. Present → exactly one declared run, one declaration
     row, one summary row. */
  let selectedRun = null;
  if (flags.run !== null) {
    const k = Number(flags.run);
    if (!Number.isInteger(k) || k < 1 || k > declaration.runs) {
      console.error(`pg-contrast: --run ${flags.run} is outside the predeclared table (Runs: ${declaration.runs})`);
      return 1;
    }
    selectedRun = { ...declaration.pairs[k - 1], run: k };
  }
  const batchRuns = selectedRun ? [selectedRun] : declaration.pairs;

  /* (1) Declaration rows first — the ordering 167-12's own test asserts. */
  for (const declaredRun of batchRuns) {
    const run = declaredRun.run ?? declaration.pairs.indexOf(declaredRun) + 1;
    append({
      kind: 'contrast-declaration',
      run,
      engine: declaredRun.source,
      pair: declaredRun.pair,
      direction: declaredRun.direction,
      discriminates: declaredRun.discriminates,
      runs: declaration.runs,
      decision: flags.decision,
      candidate,
      startedAt,
    });
  }

  let observed = 0;
  let notExercisable = 0;
  /* WR-03: the exit status must match the rows — an observed run that is
   * red, timed out or externally killed is a non-zero exit; only a clean
   * observed cell (or the D-08 honest not-exercisable alternative) exits 0.
   * The rows stay exactly as they were; only the exit code changes. */
  const observedRows = [];

  /* (2) D-08 honest alternative: no DSN at all → every declared run is
     recorded not-exercisable with a reason, exit 0. With --run k the gate
     applies to the selected run only: a sqlite-source selected run needs no
     DSN and is observed directly (Q12 ruling a — the two sqlite->pg runs
     run with no container). */
  const dsn = dsnFromEnv();
  if (selectedRun && selectedRun.source === 'sqlite') {
    const result = runHarness(selectedRun, outDir, '');
    const fields = contrastRunFields({ status: result.status, signal: result.signal, durationSec: result.durationSec, timedOut: result.timedOut });
    observedRows.push(fields);
    append({
      kind: 'contrast',
      run: selectedRun.run,
      engine: selectedRun.source,
      pair: selectedRun.pair,
      direction: selectedRun.direction,
      discriminates: selectedRun.discriminates,
      observed: true,
      ...fields,
      artifact: relToRoot(result.runsArtifact),
      stdioArtifact: relToRoot(result.stdioArtifact),
      sha256: sha256File(result.runsArtifact),
      candidate,
      timestamp: new Date().toISOString(),
    });
    observed++;
  } else if (!dsn) {
    for (const declaredRun of batchRuns) {
      const run = declaredRun.run ?? declaration.pairs.indexOf(declaredRun) + 1;
      append(
        notExercisableRow(
          { ...declaredRun, run },
          'no Postgres DSN in env (POSTGRES_TEST_URL / GSD_WAL_TRACE_PG_URL both unset) — D-08 honest alternative',
          candidate,
        ),
      );
      notExercisable++;
    }
  } else {
    const probe = await probePg(dsn);
    if (!probe.ok) {
      for (const declaredRun of batchRuns) {
        const run = declaredRun.run ?? declaration.pairs.indexOf(declaredRun) + 1;
        append(notExercisableRow({ ...declaredRun, run }, `pg probe failed (code ${probe.code}) — D-08 honest alternative`, candidate));
        notExercisable++;
      }
    } else {
      /* (3) Real batch: one observed row per declared run, then the pool is
         closed (probe-only usage — the harness children hold their own
         connections). */
      try {
        for (const declaredRun of batchRuns) {
          const run = declaredRun.run ?? declaration.pairs.indexOf(declaredRun) + 1;
          const result = runHarness({ ...declaredRun, run }, outDir, dsn);
          const fields = contrastRunFields({ status: result.status, signal: result.signal, durationSec: result.durationSec, timedOut: result.timedOut });
          observedRows.push(fields);
          append({
            kind: 'contrast',
            run,
            engine: declaredRun.source,
            pair: declaredRun.pair,
            direction: declaredRun.direction,
            discriminates: declaredRun.discriminates,
            observed: true,
            ...fields,
            artifact: relToRoot(result.runsArtifact),
            stdioArtifact: relToRoot(result.stdioArtifact),
            sha256: sha256File(result.runsArtifact),
            candidate,
            timestamp: new Date().toISOString(),
          });
          observed++;
        }
      } finally {
        try {
          await probe.pool.end();
        } catch {
          /* pool already dead — nothing left to clean */
        }
      }
    }
  }

  const headMatchesCandidate = Boolean(head && head === candidate);
  const summary = {
    kind: 'contrast-summary',
    runs: declaration.runs,
    observed,
    notExercisable,
    candidate,
    head,
    headMatchesCandidate,
    decision: flags.decision,
    startedAt,
    finishedAt: new Date().toISOString(),
  };
  /* Selector bookkeeping only in --run mode — the default row is byte-identical. */
  if (selectedRun) summary.selectedRun = selectedRun.run;
  append(summary);
  console.log(
    `pg-contrast: ${observed} observed / ${notExercisable} not-exercisable of ${declaration.runs} declared run(s)${selectedRun ? ` (selector --run ${selectedRun.run})` : ''} — rows appended to ${relToRoot(rowsPath)}`,
  );
  /* WR-03: return 1 when any observed row is not clean — a wrapper that
   * trusts the exit status can tell "one contrast cell proven" from "one
   * contrast cell timed out / red".
   * Sibling asserted-string site fix (194 review, closed in the v3.31 debt
   * pass): headMatchesCandidate is now a gate, not just a recorded field —
   * a batch run on a HEAD other than --candidate exits 1 (rows stay as the
   * honest audit trail of what ran). */
  const allObservedClean = observedRows.every(r => r.exitCode === 0 && r.timedOut !== true && !r.reason);
  if (!headMatchesCandidate) {
    console.error(
      `pg-contrast: identity mismatch — HEAD ${head ? head.slice(0, 8) : '<unresolved>'} is not --candidate ${String(candidate).slice(0, 8)} — rows recorded, exit 1`,
    );
  }
  return allObservedClean && headMatchesCandidate ? 0 : 1;
}

/* Redaction audit (T-167-20): scans every *.jsonl / *.md under the target,
   prints ONLY file names and match kinds — never the matched text — and
   exits 1 on any hit. */
function defaultAuditDir() {
  try {
    for (const glob of DEFAULT_AUDIT_GLOBS) {
      const matches = fs.globSync(glob, { cwd: REPO_ROOT });
      if (matches.length) return path.resolve(REPO_ROOT, matches.sort()[0]);
    }
  } catch {
    /* globSync unavailable on this runtime — treated as no default directory */
  }
  return null;
}

function auditRedaction(flags) {
  let target;
  if (flags.out) {
    target = path.resolve(flags.out);
  } else {
    target = defaultAuditDir();
    if (!target) {
      console.error(`pg-contrast: --audit-redaction needs --out <dir> (no default directory matched ${DEFAULT_AUDIT_GLOB})`);
      return 1;
    }
  }
  if (!fs.existsSync(target) || !fs.statSync(target).isDirectory()) {
    console.error(`pg-contrast: audit target not found: ${flags.out || target}`);
    return 1;
  }
  const files = [];
  const walk = dir => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (/\.(jsonl|md)$/.test(entry.name)) files.push(full);
    }
  };
  walk(target);
  let hits = 0;
  for (const file of files.sort()) {
    for (const hit of scanForSecrets(fs.readFileSync(file, 'utf8'))) {
      hits++;
      console.log(`leak: ${relToRoot(file)}: ${hit.kind}`);
    }
  }
  console.log(`redaction audit: ${files.length} file(s) scanned under ${relToRoot(target)} — ${hits} hit(s)`);
  return hits > 0 ? 1 : 0;
}

/* Dispatch contract (167-05): the qualify.mjs router keeps the verb token in
   the argv it forwards, so a leading `contrast` is dropped here; a direct
   call starts with a flag and keeps everything. */
export async function main(argv) {
  const args = argv[0] === 'contrast' ? argv.slice(1) : argv.slice();
  const parsed = parseArgs(args);
  if (parsed.error || args.length === 0) {
    if (parsed.error) console.error(`pg-contrast: ${parsed.error}`);
    console.error(usageText());
    return 2;
  }
  if (parsed.value.audit) return auditRedaction(parsed.value);
  return runBatch(parsed.value);
}

const invokedDirectly = Boolean(process.argv[1]) && pathToFileURL(process.argv[1]).href === import.meta.url;
if (invokedDirectly) {
  main(process.argv.slice(2)).then(code => {
    process.exitCode = Number(code) || 0;
  });
}
