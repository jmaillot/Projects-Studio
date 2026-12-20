/* Offline contract tests for scripts/qualify/pg-contrast.mjs (Phase 167, Plan 08).
   Deterministic by design: PostgreSQL is never required, never asserted on,
   and never started. The D-08 not-exercisable path is exercised with the PG
   env vars absent, and the reachability probe is pointed at a closed
   loopback port. Every artifact lives in a mkdtempSync temp dir — the real
   phase evidence tree is never touched (the tool's no-out audit default is
   asserted only through the usage text, never exercised).

   Covered refusals (167-08 Task 2):
     (a) a decision file with no `Runs:` line → non-zero exit, no rows written;
     (b) a well-formed declaration → contrast-declaration rows BEFORE any
         contrast row, count matching the declared `Runs:` value;
     (c) no PG env → one not-exercisable row per declared run, each with a
         non-empty reason, exit 0;
     (d) --audit-redaction → exit 1 on a DSN-bearing and on a uuid-bearing
         artifact, exit 0 on a clean one, match text never printed;
     (e) a DSN supplied through env never reaches stdout, stderr or a row;
     (f) a run batch without --out exits 2 with the usage line, while
         --audit-redaction accepts an explicit --out. */
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { parseDeclaration } from '../scripts/qualify/pg-contrast.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const TOOL = path.join(ROOT, 'scripts', 'qualify', 'pg-contrast.mjs');

const DECISION = 'Runs: 2\n- sqlite->pg: FK cascade order\n- pg->sqlite: default value drift\n';
const DECLARED_RUNS = 2;
const CANDIDATE = spawnSync('git', ['rev-parse', 'HEAD'], { cwd: ROOT, encoding: 'utf8' }).stdout.trim();
const PROBE_DSN = 'postgres://q167probe:q167probe@127.0.0.1:57699/none';
const UUID_SHAPE = '3f2504e0-4f89-11d3-9a0c-0305e82c3301';

/* Explicit child env — a whitelist, so no ambient variable (above all no
   ambient DSN) can leak into the tool under test. */
function baseEnv(extra = {}) {
  return {
    PATH: process.env.PATH || '/usr/bin:/bin',
    HOME: process.env.HOME || os.tmpdir(),
    TMPDIR: os.tmpdir(),
    ...extra,
  };
}

function runTool(args, extraEnv = {}) {
  const r = spawnSync(process.execPath, [TOOL, ...args], {
    cwd: ROOT,
    env: baseEnv(extraEnv),
    stdio: ['ignore', 'pipe', 'pipe'],
    encoding: 'utf8',
  });
  return { code: r.status, stdout: r.stdout || '', stderr: r.stderr || '' };
}

function tempDir() {
  return fs.mkdtempSync(path.join(os.tmpdir(), 'q167-contrast-'));
}

function decisionFile(dir, text = DECISION) {
  const file = path.join(dir, 'decision-q3.md');
  fs.writeFileSync(file, text);
  return file;
}

function readRows(outDir) {
  const rowsPath = path.join(outDir, 'contrast.jsonl');
  if (!fs.existsSync(rowsPath)) return null;
  return fs
    .readFileSync(rowsPath, 'utf8')
    .split('\n')
    .filter(Boolean)
    .map(line => JSON.parse(line));
}

test('(a) a decision file with no Runs: line is refused — non-zero exit, no rows written', () => {
  const dir = tempDir();
  const out = tempDir();
  const decision = decisionFile(dir, '- sqlite->pg: FK cascade order\n');
  const r = runTool(['--decision', decision, '--candidate', CANDIDATE, '--out', out]);
  assert.notStrictEqual(r.code, 0);
  assert.match(r.stderr, /Runs:/);
  assert.strictEqual(readRows(out), null);
});

test('(b) a well-formed declaration writes declaration rows before any contrast row', () => {
  const dir = tempDir();
  const out = tempDir();
  const decision = decisionFile(dir);
  const r = runTool(['--decision', decision, '--candidate', CANDIDATE, '--out', out]);
  assert.strictEqual(r.code, 0);
  const rows = readRows(out);
  const declarations = rows.filter(row => row.kind === 'contrast-declaration');
  assert.strictEqual(declarations.length, DECLARED_RUNS);
  assert.strictEqual(declarations.length, Number(DECISION.match(/^Runs:\s*(\d+)/m)[1]));
  const firstDeclaration = rows.findIndex(row => row.kind === 'contrast-declaration');
  const firstObservation = rows.findIndex(row => row.kind === 'contrast');
  assert.ok(firstDeclaration !== -1);
  assert.ok(firstObservation > firstDeclaration);
});

test('(c) with no PG env, one not-exercisable row per declared run, each with a reason, exit 0', () => {
  const dir = tempDir();
  const out = tempDir();
  const decision = decisionFile(dir);
  const r = runTool(['--decision', decision, '--candidate', CANDIDATE, '--out', out]);
  assert.strictEqual(r.code, 0);
  const rows = readRows(out);
  const na = rows.filter(row => row.kind === 'contrast' && row.status === 'not-exercisable');
  assert.strictEqual(na.length, DECLARED_RUNS);
  for (const row of na) {
    assert.ok(typeof row.reason === 'string' && row.reason.length > 0);
    assert.ok(!('observed' in row));
  }
  const summary = rows.find(row => row.kind === 'contrast-summary');
  assert.ok(summary);
  assert.strictEqual(summary.notExercisable, DECLARED_RUNS);
});

test('(d) --audit-redaction exits 1 on poisoned artifacts and 0 on a clean one, kinds only', () => {
  const dsnDir = tempDir();
  fs.writeFileSync(path.join(dsnDir, 'leak-dsn.jsonl'), '{"note":"postgres://user:pass@host/db"}\n');
  let r = runTool(['--audit-redaction', '--out', dsnDir]);
  assert.strictEqual(r.code, 1);
  assert.match(r.stdout, /: dsn$/m);
  assert.ok(!r.stdout.includes('postgres://user:pass@host/db'));

  const uuidDir = tempDir();
  fs.writeFileSync(path.join(uuidDir, 'leak-id.md'), `id ${UUID_SHAPE}\n`);
  r = runTool(['--audit-redaction', '--out', uuidDir]);
  assert.strictEqual(r.code, 1);
  assert.match(r.stdout, /: uuid$/m);
  assert.ok(!r.stdout.includes(UUID_SHAPE));

  const cleanDir = tempDir();
  fs.writeFileSync(path.join(cleanDir, 'clean.md'), '# clean\nno secrets here\n');
  fs.writeFileSync(path.join(cleanDir, 'clean.jsonl'), '{"kind":"note","sha256":"' + 'b'.repeat(64) + '"}\n');
  r = runTool(['--audit-redaction', '--out', cleanDir]);
  assert.strictEqual(r.code, 0);
  assert.match(r.stdout, /0 hit\(s\)/);
});

test('(e) a DSN supplied through env never reaches stdout, stderr or any row', () => {
  const dir = tempDir();
  const out = tempDir();
  const decision = decisionFile(dir);
  const r = runTool(['--decision', decision, '--candidate', CANDIDATE, '--out', out], {
    POSTGRES_TEST_URL: PROBE_DSN,
  });
  assert.strictEqual(r.code, 0);
  assert.ok(!r.stdout.includes(PROBE_DSN));
  assert.ok(!r.stderr.includes(PROBE_DSN));
  const rows = readRows(out);
  for (const row of rows) assert.ok(!JSON.stringify(row).includes(PROBE_DSN));
  const na = rows.filter(row => row.kind === 'contrast' && row.status === 'not-exercisable');
  assert.strictEqual(na.length, DECLARED_RUNS);
  for (const row of na) assert.match(row.reason, /probe failed|unset/);
});

test('(f) a run batch without --out exits 2 with the usage line; --audit-redaction takes an explicit --out', () => {
  const dir = tempDir();
  const decision = decisionFile(dir);
  const noOut = runTool(['--decision', decision, '--candidate', CANDIDATE]);
  assert.strictEqual(noOut.code, 2);
  assert.match(noOut.stderr, /^usage:/m);

  const out = tempDir();
  fs.writeFileSync(path.join(out, 'ok.md'), 'clean\n');
  const audit = runTool(['--audit-redaction', '--out', out]);
  assert.strictEqual(audit.code, 0);

  const bare = runTool([]);
  assert.strictEqual(bare.code, 2);
  assert.match(bare.stderr, /^usage:/m);
  /* The audit's no-out default is pinned through the usage text only — the
     real evidence tree is never pointed at from this suite. */
  assert.ok(bare.stderr.includes('.planning/phases/167-') && bare.stderr.includes('/evidence/'));
});

/* ---- Q12 ruling (a) — the --run <k> per-run selector (supersession #7) ---- */

test('(g) --run k on a pg-source run with no DSN: exactly ONE declaration row, one reasoned not-exercisable row, exit 0', () => {
  const dir = tempDir();
  const out = tempDir();
  const decision = decisionFile(dir); // Runs: 2 — run 1 is sqlite->pg, run 2 is pg->sqlite
  const r = runTool(['--decision', decision, '--candidate', CANDIDATE, '--out', out, '--run', '2']);
  assert.strictEqual(r.code, 0);
  const rows = readRows(out);
  const declarations = rows.filter(row => row.kind === 'contrast-declaration');
  assert.strictEqual(declarations.length, 1); // exactly ONE declaration row — the per-run shape
  assert.strictEqual(declarations[0].run, 2);
  assert.strictEqual(declarations[0].pair, 'pg->sqlite');
  const observations = rows.filter(row => row.kind === 'contrast');
  assert.strictEqual(observations.length, 1);
  assert.strictEqual(observations[0].run, 2);
  assert.strictEqual(observations[0].status, 'not-exercisable');
  assert.match(observations[0].reason, /DSN/);
  const summary = rows.find(row => row.kind === 'contrast-summary');
  assert.strictEqual(summary.selectedRun, 2);
  assert.strictEqual(summary.notExercisable, 1);
});

test('(h) --run k outside the predeclared table is refused before any row is written', () => {
  const dir = tempDir();
  const out = tempDir();
  const decision = decisionFile(dir);
  const r = runTool(['--decision', decision, '--candidate', CANDIDATE, '--out', out, '--run', '3']);
  assert.strictEqual(r.code, 1);
  assert.match(r.stderr, /outside the predeclared table/);
  assert.strictEqual(readRows(out), null);
  const bad = runTool(['--decision', decision, '--candidate', CANDIDATE, '--out', tempDir(), '--run', 'x']);
  assert.strictEqual(bad.code, 1);
});

test('(i) --run k on a sqlite-source run executes the real harness with NO DSN — observed, exitCode 0', { timeout: 120_000 }, async () => {
  const dir = tempDir();
  const out = tempDir();
  const decision = decisionFile(dir, 'Runs: 1\n- sqlite->pg: baseline classification at the sealed candidate\n');
  const r = runTool(['--decision', decision, '--candidate', CANDIDATE, '--out', out, '--run', '1']);
  assert.strictEqual(r.code, 0);
  const rows = readRows(out);
  const declarations = rows.filter(row => row.kind === 'contrast-declaration');
  assert.strictEqual(declarations.length, 1);
  const observations = rows.filter(row => row.kind === 'contrast');
  assert.strictEqual(observations.length, 1);
  assert.strictEqual(observations[0].status, undefined);
  assert.strictEqual(observations[0].observed, true);
  assert.strictEqual(observations[0].exitCode, 0);
  assert.ok(fs.existsSync(path.join(out, 'contrast-run-01.runs.jsonl')));
  assert.ok(fs.existsSync(path.join(out, 'contrast-run-01.out.jsonl')));
});

test('(j) --run k with an unreachable DSN on a pg-source run: probe-failure not-exercisable with a reason, exit 0', () => {
  const dir = tempDir();
  const out = tempDir();
  const decision = decisionFile(dir, 'Runs: 1\n- pg->sqlite: fresh reader sees the committed row\n');
  const r = runTool(['--decision', decision, '--candidate', CANDIDATE, '--out', out, '--run', '1'], {
    POSTGRES_TEST_URL: PROBE_DSN,
  });
  assert.strictEqual(r.code, 0);
  const rows = readRows(out);
  const observations = rows.filter(row => row.kind === 'contrast');
  assert.strictEqual(observations.length, 1);
  assert.match(observations[0].reason, /probe failed/);
});

test('(k) default invocation without --run is unchanged: full declaration table, all declared runs attempted', () => {
  const dir = tempDir();
  const out = tempDir();
  const decision = decisionFile(dir); // Runs: 2, no DSN
  const r = runTool(['--decision', decision, '--candidate', CANDIDATE, '--out', out]);
  assert.strictEqual(r.code, 0);
  const rows = readRows(out);
  const declarations = rows.filter(row => row.kind === 'contrast-declaration');
  assert.strictEqual(declarations.length, 2);
  for (const row of rows.filter(row => row.kind === 'contrast-summary')) assert.strictEqual(row.selectedRun, undefined);
});

test('(l) WR-04 hardening: parseDeclaration derives direction from the declared engine pair (the 167-DECISION-Q3 table shape)', () => {
  const decl = parseDeclaration(DECISION);
  assert.deepStrictEqual(
    decl.pairs.map(p => p.direction),
    ['sqlite->pg', 'pg->sqlite'],
  );
  for (const p of decl.pairs) {
    assert.strictEqual(p.direction, p.pair, 'direction is present and equals the declared engine pair — never a phantom undefined key');
  }
  // A pg->sqlite pair is normalized in the Q3 table shape, not invented.
  const pgFirst = parseDeclaration('Runs: 1\n- pg->sqlite: whatever the pair discriminates\n');
  assert.strictEqual(pgFirst.pairs[0].direction, 'pg->sqlite');
});

test('(m) HEAD/candidate identity mismatch gates exit 1 while rows remain auditable', () => {
  const dir = tempDir();
  const out = tempDir();
  const decision = decisionFile(dir);
  const mismatch = CANDIDATE === 'f'.repeat(40) ? 'e'.repeat(40) : 'f'.repeat(40);
  const r = runTool(['--decision', decision, '--candidate', mismatch, '--out', out]);
  assert.strictEqual(r.code, 1);
  assert.match(r.stderr, /identity mismatch/);
  const rows = readRows(out);
  const summary = rows.find(row => row.kind === 'contrast-summary');
  assert.ok(summary);
  assert.strictEqual(summary.headMatchesCandidate, false);
  assert.strictEqual(summary.candidate, mismatch);
});
