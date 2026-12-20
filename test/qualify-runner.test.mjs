/* Contract tests for the Phase 167 three-lane slot runner (167-07):
 *   - scripts/qualify/lane-runner.mjs — the fixed per-lane default table,
 *     cohort slugging, lane-scoped env scrubbing, the PURE per-slot
 *     invocation builder (wal-02 seq/pair + PG variant, flk-04 anchored
 *     selector, flk-06 preload vehicle), the single-case TAP parser, the
 *     argv-array spawn primitive, and the dispatch-contract main().
 *
 * STUBS ONLY: every test runs against temp dirs and in-memory fixtures.
 * No test launches a real proof slot (the 20/20 batches belong to 167-11/12)
 * — the only child process any test spawns is a two-line `node -e` probe
 * used to prove executeSlot's argv-array (never shell) semantics.
 * No test touches the real evidence row files.
 *
 * Zero installs: node: built-ins only (T-167-SC). */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

import { assertRedacted } from '../scripts/qualify/retire.mjs';
import * as proofGate from '../scripts/qualify/proof-gate.mjs';
import { PINNED_INPUTS } from '../scripts/qualify/seal-candidate.mjs';

import {
  LANE_DEFAULTS,
  appendRows,
  buildFlk06Attest,
  buildFlk06LoadRow,
  buildLaneTreeAttest,
  buildSlotInvocation,
  executeSlot,
  getCaseLock,
  laneIdentityProblems,
  main,
  parseTapSummary,
  resolveLaneTargets,
  runLane,
  scrubLaneEnv,
  slugifyCohort,
  tapSingleCaseProblem,
  usageText,
  isCandidateSha,
} from '../scripts/qualify/lane-runner.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'lane-runner-test-'));

test('LANE_DEFAULTS: the fixed per-lane table matches the consumer filenames exactly', () => {
  assert.deepEqual(LANE_DEFAULTS['wal-02'], { rows: 'proof-wal02.jsonl', out: 'proof/wal-02' });
  assert.deepEqual(LANE_DEFAULTS['flk-04'], { rows: 'proof-flk04.jsonl', out: 'proof/flk-04' });
  assert.deepEqual(LANE_DEFAULTS['flk-06'], { rows: 'proof-flk06.jsonl', out: 'proof/flk-06' });
  for (const lane of Object.keys(LANE_DEFAULTS)) {
    assert.equal(Object.isFrozen(LANE_DEFAULTS[lane]), true, `${lane} defaults are frozen`);
  }
  assert.equal(Object.isFrozen(LANE_DEFAULTS), true);
});

test('slugifyCohort: every char outside [A-Za-z0-9] becomes a hyphen', () => {
  assert.equal(slugifyCohort('SQLite/WAL-SEQ'), 'SQLite-WAL-SEQ');
  assert.equal(slugifyCohort('PG/WAL-PAIR'), 'PG-WAL-PAIR');
  assert.equal(slugifyCohort('plain'), 'plain');
  assert.equal(slugifyCohort('a b/c+d'), 'a-b-c-d');
});

test('resolveLaneTargets: defaults live under the WRITE evidence dir (CR-03 — never the archived milestone); explicit args override', () => {
  const t = resolveLaneTargets({ lane: 'wal-02' });
  const evidence = path.resolve(HERE, '..', '.planning', 'phases', '168-qualify-instrument-review-fixes', 'evidence');
  assert.equal(t.rowsAbs, path.join(evidence, 'proof-wal02.jsonl'));
  assert.equal(t.outAbs, path.join(evidence, 'proof', 'wal-02'));
  const t4 = resolveLaneTargets({ lane: 'flk-04' });
  assert.equal(t4.rowsAbs, path.join(evidence, 'proof-flk04.jsonl'));
  assert.equal(t4.outAbs, path.join(evidence, 'proof', 'flk-04'));
  for (const targets of [t, t4]) {
    assert.ok(!targets.rowsAbs.includes('milestones'), 'the default rows file must never resolve into the archived milestone');
    assert.ok(!targets.outAbs.includes('milestones'), 'the default raw root must never resolve into the archived milestone');
  }
  const d = tmp();
  const t6 = resolveLaneTargets({ lane: 'flk-06', rows: path.join(d, 'r.jsonl'), out: path.join(d, 'raw') });
  assert.equal(t6.rowsAbs, path.join(d, 'r.jsonl'));
  assert.equal(t6.outAbs, path.join(d, 'raw'));
  assert.equal(resolveLaneTargets({ lane: 'bogus' }), null);
  fs.rmSync(d, { recursive: true, force: true });
});

test('scrubLaneEnv: gate opt-ins, ambient DSNs, foreign trace vars and NODE_OPTIONS are removed', () => {
  const out = scrubLaneEnv({
    MINIO_TEST_URL: 'http://x',
    VSFTPD_TEST_URL: 'y',
    SAMBATEST_SMB: 'z',
    DB_URL: 'postgres://ambient',
    POSTGRES_TEST_URL: 'postgres://ambient',
    GSD_WAL_TRACE: '1',
    GSD_WAL_TRACE_PG_URL: 'postgres://ambient',
    GSD_164_TRACE: '1',
    NODE_OPTIONS: '--import /somewhere',
    PATH: '/usr/bin',
    HOME: '/home/x',
  });
  for (const gone of [
    'MINIO_TEST_URL',
    'VSFTPD_TEST_URL',
    'SAMBATEST_SMB',
    'DB_URL',
    'POSTGRES_TEST_URL',
    'GSD_WAL_TRACE',
    'GSD_WAL_TRACE_PG_URL',
    'GSD_164_TRACE',
    'NODE_OPTIONS',
  ]) {
    assert.equal(Object.hasOwn(out, gone), false, `${gone} must be scrubbed`);
  }
  assert.equal(out.PATH, '/usr/bin');
  assert.equal(out.HOME, '/home/x');
});

test('buildSlotInvocation wal-02 seq: the sealed 161 recipe replayed as env, trace routed into the slot dir', () => {
  const d = tmp();
  const { argv, env, cohort, expectedTap } = buildSlotInvocation('wal-02', 1, {
    cohort: 'SQLite/WAL-SEQ',
    mode: 'seq',
    slotDir: d,
    parentEnv: { PATH: '/usr/bin' },
  });
  assert.deepEqual(argv, ['node', '--test', 'test/wal-visibility-trace.test.mjs']);
  assert.equal(env.GSD_WAL_TRACE, '1');
  assert.equal(env.GSD_WAL_TRACE_RUNS, '1');
  assert.equal(env.GSD_WAL_TRACE_HELD_MODE, 'tx');
  assert.equal(env.GSD_WAL_TRACE_HOLD_MS, '0');
  assert.equal(env.GSD_WAL_TRACE_OUT, path.join(d, 'wal-trace.jsonl'));
  assert.equal(Object.hasOwn(env, 'GSD_WAL_TRACE_BACKEND'), false);
  assert.equal(Object.hasOwn(env, 'DB_URL'), false);
  assert.equal(Object.hasOwn(env, 'POSTGRES_TEST_URL'), false);
  assert.equal(cohort, 'SQLite/WAL-SEQ');
  assert.equal(expectedTap, null);
  fs.rmSync(d, { recursive: true, force: true });
});

test('buildSlotInvocation wal-02 pair: --test-concurrency=2 with the group-mappings sibling file', () => {
  const d = tmp();
  const { argv } = buildSlotInvocation('wal-02', 2, { cohort: 'SQLite/WAL-PAIR', mode: 'pair', slotDir: d });
  assert.deepEqual(argv, ['node', '--test', '--test-concurrency=2', 'test/group-mappings-api.test.mjs', 'test/wal-visibility-trace.test.mjs']);
  fs.rmSync(d, { recursive: true, force: true });
});

test('buildSlotInvocation wal-02 PG variant: backend=pg, DSN from the environment ONLY, ambient DSN scrubbed', () => {
  const d = tmp();
  assert.throws(
    () => buildSlotInvocation('wal-02', 1, { cohort: 'PG/WAL-SEQ', mode: 'seq', slotDir: d, parentEnv: { PATH: '/usr/bin' } }),
    /GSD_WAL_TRACE_PG_URL is unset/,
  );
  const dsn = 'postgres://secret@127.0.0.1:5432/db';
  const { env, argv } = buildSlotInvocation('wal-02', 1, {
    cohort: 'PG/WAL-SEQ',
    mode: 'seq',
    slotDir: d,
    parentEnv: { PATH: '/usr/bin', GSD_WAL_TRACE_PG_URL: dsn, POSTGRES_TEST_URL: 'postgres://ambient' },
  });
  assert.equal(env.GSD_WAL_TRACE_BACKEND, 'pg');
  assert.equal(env.GSD_WAL_TRACE_PG_URL, dsn);
  assert.equal(Object.hasOwn(env, 'POSTGRES_TEST_URL'), false, 'ambient POSTGRES_TEST_URL must never reach the slot');
  assert.deepEqual(argv, ['node', '--test', 'test/wal-visibility-trace.test.mjs']);
  fs.rmSync(d, { recursive: true, force: true });
});

test('buildSlotInvocation flk-04: 163 anchored exactArgv semantics with reporter=tap', async () => {
  const d = tmp();
  const caseLock = await getCaseLock();
  assert.match(caseLock, /^89-05 overwrite route/);
  const { argv, env, expectedTap } = buildSlotInvocation('flk-04', 3, { cohort: '163-argv-replay', slotDir: d, caseLock });
  assert.equal(argv[0], 'node');
  assert.equal(argv[1], '--test');
  assert.equal(argv[2], '--test-concurrency=2');
  assert.equal(argv[3], '--test-timeout=120000');
  assert.equal(argv[4], '--test-reporter=tap');
  assert.match(argv[5], /^--test-name-pattern=\^/);
  assert.match(argv[5], /\$$/);
  assert.ok(argv[5].includes('\\(BKRST-03\\)'), 'regex specials in the CASE_LOCK are escaped');
  assert.equal(argv[6], 'test/restore-overwrite.test.mjs');
  assert.deepEqual(expectedTap, { tests: 1, pass: 1, fail: 0 });
  assert.equal(Object.hasOwn(env, 'DB_URL'), false);
  assert.throws(() => buildSlotInvocation('flk-04', 1, { cohort: 'c', slotDir: d }), /requires the sealed CASE_LOCK/);
  assert.throws(() => buildSlotInvocation('flk-04', 1, { cohort: 'c', slotDir: d, caseLock, mode: 'seq' }), /wal-02-only/);
  fs.rmSync(d, { recursive: true, force: true });
});

test('buildSlotInvocation flk-06: the 164 preload vehicle via NODE_OPTIONS, selector uploadTooLarge 413', () => {
  const d = tmp();
  const { argv, env, expectedTap } = buildSlotInvocation('flk-06', 1, { cohort: '167-requal-flk06', slotDir: d, parentEnv: { PATH: '/usr/bin' } });
  assert.equal(
    env.NODE_OPTIONS,
    `--import ${path.resolve(HERE, '..', '.planning', 'milestones', 'v3.24-phases', '164-flk-06-upload-completion-cleanup', 'diagnostics', 'upload-preload.mjs')}`,
  );
  assert.equal(env.GSD_164_TRACE, '1');
  assert.equal(env.GSD_164_TRACE_JSONL, path.join(d, 'events-proof.jsonl'));
  assert.equal(env.GSD_164_SHAPE, 'proof-slot');
  assert.deepEqual(argv, ['node', '--test', '--test-name-pattern=uploadTooLarge 413', 'test/upload.test.mjs']);
  assert.deepEqual(expectedTap, { tests: 1, pass: 1, fail: 0 });
  assert.equal(Object.hasOwn(env, 'GSD_WAL_TRACE'), false, "the WAL lane's trace vars never leak into a FLK-06 slot");
  assert.throws(() => buildSlotInvocation('flk-06', 1, { cohort: 'c', slotDir: d, mode: 'pair' }), /wal-02-only/);
  fs.rmSync(d, { recursive: true, force: true });
});

test('parseTapSummary: both the spec-reporter (ℹ) and TAP-reporter (#) footers parse', () => {
  const spec = parseTapSummary('✔ one (1ms)\nℹ tests 3\nℹ pass 2\nℹ fail 0\nℹ skipped 1\nℹ cancelled 0\nℹ todo 0\n');
  assert.deepEqual(spec, { tests: 3, pass: 2, fail: 0, skipped: 1, cancelled: 0, todo: 0 });
  const tap = parseTapSummary('1..1\nok 1 - named\n# tests 1\n# pass 1\n# fail 0\n');
  assert.equal(tap.tests, 1);
  assert.equal(tap.pass, 1);
  assert.equal(tap.fail, 0);
  assert.equal(parseTapSummary('no footer here').tests, null);
});

test('tapSingleCaseProblem: exactly one passing case or a named reason', () => {
  const good = { tests: 1, pass: 1, fail: 0, skipped: 0, cancelled: 0 };
  assert.equal(tapSingleCaseProblem(good), null);
  assert.match(tapSingleCaseProblem({ ...good, tests: 2 }), /exactly one case/);
  assert.match(tapSingleCaseProblem({ ...good, pass: 0, fail: 1 }), /did not pass/);
  assert.match(tapSingleCaseProblem({ ...good, skipped: 1 }), /skip is ambiguity/);
  assert.match(tapSingleCaseProblem({ ...good, cancelled: 1 }), /cancelled/);
  assert.match(tapSingleCaseProblem({ tests: null }), /footer not found/i);
  assert.match(tapSingleCaseProblem(null), /no TAP summary/);
});

test('executeSlot: argv-array spawn (never a shell), raw logs written, exit facts returned', async () => {
  const d = tmp();
  const r = await executeSlot({
    argv: ['node', '-e', "console.log('hello-from-execslot'); console.error('err-line');"],
    env: { PATH: process.env.PATH },
    slotDir: d,
    label: 'probe',
    timeoutMs: 5000,
  });
  assert.equal(r.code, 0);
  assert.equal(r.signal, null);
  assert.ok(r.durationMs >= 0);
  assert.equal(fs.readFileSync(r.stdoutFile, 'utf8').includes('hello-from-execslot'), true);
  assert.equal(fs.readFileSync(r.stderrFile, 'utf8').includes('err-line'), true);
  const red = await executeSlot({ argv: ['node', '-e', 'process.exit(3)'], env: { PATH: process.env.PATH }, slotDir: d, label: 'red', timeoutMs: 5000 });
  assert.equal(red.code, 3);
  assert.throws(() => executeSlot({ argv: 'node -e "x"', env: {}, slotDir: d }), /argv must be a non-empty array/);
  assert.throws(() => executeSlot({ argv: ['node'], env: {}, slotDir: d }), /argv must be a non-empty array/);
  fs.rmSync(d, { recursive: true, force: true });
});

test('buildSlotInvocation: every adapter argv is shell-free — no shell program, no -c flag, no command substitution', async () => {
  const d = tmp();
  const caseLock = await getCaseLock();
  const invocations = [
    buildSlotInvocation('wal-02', 1, { cohort: 'SQLite/WAL-SEQ', mode: 'seq', slotDir: d, parentEnv: { PATH: '/usr/bin' } }),
    buildSlotInvocation('wal-02', 1, {
      cohort: 'PG/WAL-PAIR',
      mode: 'pair',
      slotDir: d,
      parentEnv: { PATH: '/usr/bin', GSD_WAL_TRACE_PG_URL: 'postgres://secret@h/db' },
    }),
    buildSlotInvocation('flk-04', 1, { cohort: 'c', slotDir: d, caseLock }),
    buildSlotInvocation('flk-06', 1, { cohort: 'c', slotDir: d, parentEnv: { PATH: '/usr/bin' } }),
  ];
  for (const { argv } of invocations) {
    assert.equal(argv[0], 'node', 'argv[0] is the node token (executeSlot maps it to process.execPath)');
    for (const el of argv) {
      assert.doesNotMatch(el, /`/, `backtick in argv element: ${el}`);
      assert.doesNotMatch(el, /\$\(/, `command substitution in argv element: ${el}`);
      assert.doesNotMatch(el, /(?:^|\s)-c(?:\s|$)/, `shell -c flag in argv element: ${el}`);
      if (/[;|&]/.test(el)) {
        assert.match(
          el,
          /^--test-name-pattern=/,
          'shell metacharacters may only appear inside the sealed anchored selector (single argv element, never shell-interpreted)',
        );
      }
    }
    assert.equal(
      argv.some(el => ['sh', 'bash', 'dash', 'sh.exe'].includes(el)),
      false,
      'no shell program in argv',
    );
  }
  fs.rmSync(d, { recursive: true, force: true });
});

test('parseTapSummary on real temp test files: a 1-case file is tests:1/pass:1/fail:0; a 2-case file is a selector violation', () => {
  const d = tmp();
  /* Minimal child env: strip the runner-injected NODE_TEST_CONTEXT, which
   * makes a nested `node --test` refuse to run files ("run() called
   * recursively"). The child gets PATH/HOME only — same philosophy as the
   * runner's lane-scoped env. */
  const childEnv = { PATH: process.env.PATH, HOME: process.env.HOME };
  const one = path.join(d, 'one.test.mjs');
  fs.writeFileSync(one, "import test from 'node:test';\ntest('single named case', () => {});\n");
  const r1 = spawnSync(process.execPath, ['--test', one], { encoding: 'utf8', env: childEnv });
  const tap1 = parseTapSummary(r1.stdout);
  assert.equal(tap1.tests, 1);
  assert.equal(tap1.pass, 1);
  assert.equal(tap1.fail, 0);
  assert.equal(tapSingleCaseProblem(tap1), null);

  const two = path.join(d, 'two.test.mjs');
  fs.writeFileSync(two, "import test from 'node:test';\ntest('first case', () => {});\ntest('second case', () => {});\n");
  const r2 = spawnSync(process.execPath, ['--test', two], { encoding: 'utf8', env: childEnv });
  const tap2 = parseTapSummary(r2.stdout);
  assert.equal(tap2.tests, 2);
  assert.match(tapSingleCaseProblem(tap2), /exactly one case/, 'a 2-case file is reported as a selector violation');
  fs.rmSync(d, { recursive: true, force: true });
});

test('usageText: every pinned flag is documented', () => {
  const u = usageText();
  for (const flag of ['--slots', '--cohort', '--mode', '--candidate', '--rows', '--out', '--lane']) {
    assert.ok(u.includes(flag), `usage mentions ${flag}`);
  }
});

test('main: dispatch contract drops a leading `lane` token; validation refusals exit 2', async () => {
  assert.equal(await main(['lane', '--help']), 0, 'qualify.mjs forwards the verb verbatim — the runner drops it');
  assert.equal(await main(['--help']), 0);
  assert.equal(await main([]), 2);
  assert.equal(await main(['--bogus']), 2);
  assert.equal(await main(['--lane']), 2);
  assert.equal(await main(['--lane', 'flk-04']), 2, 'missing --slots/--cohort');
  assert.equal(await main(['--lane', 'bogus', '--slots', '1', '--cohort', 'c']), 2, 'unknown lane');
  assert.equal(await main(['--lane', 'wal-02', '--slots', '1', '--cohort', 'c']), 2, 'wal-02 without --mode');
  assert.equal(await main(['--lane', 'flk-04', '--slots', '1', '--cohort', 'c', '--mode', 'seq']), 2, '--mode on flk-04');
  assert.equal(await main(['--lane', 'flk-06', '--slots', '1', '--cohort', 'c', '--mode', 'seq']), 2, '--mode on flk-06');
  assert.equal(await main(['--lane', 'wal-02', '--slots', '0', '--cohort', 'c', '--mode', 'seq']), 2, 'slots below range');
  assert.equal(await main(['--lane', 'wal-02', '--slots', '21', '--cohort', 'c', '--mode', 'seq']), 2, 'slots above range');
  assert.equal(await main(['--lane', 'flk-04', '--slots', '1', '--cohort', 'c', '--candidate', 'zzz']), 2, 'non-hex candidate');
});

/* 167-11 regression (Q7 Route A): the runner's candidate slot must accept
 * BOTH the seal's 40-hex git SHA (seal-candidate.mjs records
 * `git rev-parse HEAD` — the seal's candidateSha IS 40-hex by construction)
 * and a 64-hex SHA, while still refusing anything else. */
test('candidate validation (Q7 Route A): 40-hex git SHA accepted, 64-hex still accepted, non-hex refused', async () => {
  const gitSha = 'c41da9907b2050ca326ab3185ecbe36376e22472'; // the real sealed candidate
  assert.ok(isCandidateSha(gitSha), 'the seal 40-hex git SHA is accepted');
  assert.ok(isCandidateSha('a'.repeat(64)), 'a 64-hex SHA is still accepted');
  assert.ok(!isCandidateSha('zzz'), 'non-hex refused');
  assert.ok(!isCandidateSha('b'.repeat(39)), '39-hex refused');
  assert.ok(!isCandidateSha('c'.repeat(41)), '41-hex refused');
  assert.ok(!isCandidateSha(undefined), 'undefined refused');
  assert.equal(await main(['--lane', 'flk-04', '--slots', '1', '--cohort', 'c', '--candidate', 'zzz']), 2, 'non-hex candidate still exits 2 through main');
});

/* 167-11 regression (Q8 Option 1): the 41-true-lines bug. The durable-row
 * call sites used to write `[assertRedacted({...})]` — assertRedacted
 * returns a boolean, so every serialized row was the literal `true` and the
 * proof files carried no evidence. The fix is assert-then-append: build the
 * row, call assertRedacted(row) for its redaction guarantee, then append the
 * ROW OBJECT. This round-trip proves a real appendRows write produces JSON
 * lines that parse as objects — never `true` — for every lane's row shape. */
test('appendRows round-trip (Q8 Option 1): durable rows serialize as objects, never the boolean true', () => {
  const rowsAbs = path.join(tmp(), 'proof-roundtrip.jsonl');

  /* The six fixed call sites' shapes: flk-04 session/intent/outcome,
   * wal-02 outcome, flk-06 proof-intent/proof-outcome. */
  const shapes = {
    session: {
      kind: 'session',
      sessionId: '167-flk04-c',
      boundary: 'FLK-04',
      stage: '167-requal-proof',
      wall: new Date().toISOString(),
      cohort: '167-requal-flk04',
      candidateSha: '0'.repeat(40),
      basis: 'b',
    },
    intent: {
      kind: 'intent',
      attemptId: 'a',
      sessionId: 's',
      slot: 1,
      attempt: 1,
      boundary: 'FLK-04',
      stage: '167-requal-proof',
      slotConsumed: false,
      wall: new Date().toISOString(),
      cohort: '167-requal-flk04',
      candidateSha: '0'.repeat(40),
      basis: 'b',
    },
    'wal proof': {
      kind: 'proof',
      batch: 'batch',
      attempt: 1,
      engine: 'sqlite',
      version: 'v',
      machine: 'local',
      cohort: 'c',
      candidateSha: '0'.repeat(40),
      recipe: 'r',
      exitCode: 0,
      durationSec: 1,
      classification: 'normal',
      operands: {},
      artifact: 'a',
      rawPath: 'p',
      rawSha256: 'x',
      stdoutSha256: 'x',
      stderrSha256: 'x',
      siblingVerification: 'n/a',
      stopBarHit: false,
      wall: 'w',
      timestamp: 't',
      note: 'n',
    },
    outcome: {
      kind: 'outcome',
      attemptId: 'a',
      sessionId: 's',
      slot: 1,
      attempt: 1,
      boundary: 'FLK-04',
      stage: '167-requal-proof',
      slotKind: 'proof-isolated-untraced',
      slotConsumed: true,
      wall: 'w',
      cohort: '167-requal-flk04',
      candidateSha: '0'.repeat(40),
      exit: { code: 0, signal: null, durationMs: 5 },
      tap: { matched: true, red: false, summary: { tests: 1, pass: 1, fail: 0 } },
      slotResult: 'pass',
      rawPath: 'p',
      rawSha256: 'x',
      stdoutSha256: 'x',
      stderrSha256: 'x',
      productSha256: {},
      countsToward: '167 requalification (D-13) slot 1/20',
      protocol: 'PROTOCOL.md',
    },
    'proof-intent': {
      kind: 'proof-intent',
      attemptId: 'a',
      slot: 1,
      attempt: 1,
      boundary: 'FLK-06',
      wall: 'w',
      selector: 'uploadTooLarge 413',
      stage: '167-requal-proof',
      slotConsumed: false,
      cohort: '167-requal-flk06',
      candidateSha: '0'.repeat(40),
      basis: 'b',
      attest: { candidateHead: '0'.repeat(40) },
    },
    'proof-outcome': {
      kind: 'proof-outcome',
      attemptId: 'a',
      slot: 1,
      attempt: 1,
      boundary: 'FLK-06',
      wall: 'w',
      selector: 'uploadTooLarge 413',
      stage: '167-requal-proof',
      slotConsumed: true,
      cohort: '167-requal-flk06',
      candidateSha: '0'.repeat(40),
      countsToward: '167 requalification (D-13) slot 1/20',
      exitCode: 0,
      durationMs: 5,
      tap: { tests: 1, pass: 1, fail: 0, skipped: 0, cancelled: 0 },
      rawTail: 'ok 1 - x',
      stderrTail: '',
      rawPath: 'p',
      rawSha256: 'x',
      stdoutSha256: 'x',
      stderrSha256: 'x',
      instrumented: true,
      seamStages: ['all'],
      missingStages: [],
      droppedObserverRows: 0,
      fixContractOrderHolds: true,
      attest: { candidateHead: '0'.repeat(40) },
      node: process.version,
      platform: `${process.platform}/${process.arch}`,
    },
  };

  for (const [, row] of Object.entries(shapes)) {
    assertRedacted(row); /* the redaction gate keeps its assert semantics */
    appendRows(rowsAbs, [row]); /* the ROW OBJECT is appended — not its boolean */
  }

  const lines = fs.readFileSync(rowsAbs, 'utf8').trim().split('\n');
  assert.equal(lines.length, Object.keys(shapes).length, 'one line per row');
  for (const [i, line] of lines.entries()) {
    const parsed = JSON.parse(line);
    assert.equal(typeof parsed, 'object', `line ${i + 1} parses as an object, not ${JSON.stringify(parsed)}`);
    assert.notEqual(parsed, true, `line ${i + 1} is a real row, not the literal true`);
    assert.ok(parsed.kind, `line ${i + 1} carries its kind key`);
  }
  const kinds = lines.map(l => JSON.parse(l).kind);
  assert.deepEqual(kinds, ['session', 'intent', 'proof', 'outcome', 'proof-intent', 'proof-outcome']);
});

/* 167-11 regression (Q9 Route A): the flk-06 lane's post-batch load-liveness
 * step. 164's load PROCEDURE (driver.mjs cmdCaptureProofLoad) is replicated
 * in lane-runner so a flk-06 batch emits a genuine `proof-load` row — the row
 * shape proof-gate's --require-load-liveness bar expects (164's identity
 * checks stay sealed, never replicated). This test proves the row SHAPE:
 *   1. buildFlk06LoadRow (the pure builder the live procedure uses) produces
 *      a green row from green observations;
 *   2. appendRows round-trips it as an object, never the boolean true (Q8);
 *   3. gateLane with bars.loadLiveness ACCEPTS a ledger carrying it;
 *   4. a non-green row (a survivor under load) is refused by the same bar.
 */
test('flk-06 load-liveness (Q9 Route A): the proof-load row shape is green, durable and gate-acceptable', () => {
  const { gateLane } = proofGate;
  const attest = {
    candidateHead: 'a'.repeat(40),
    serverJsSha256: 'b'.repeat(64),
    uploadTestSha256: 'c'.repeat(64),
    preloadSha256: 'd'.repeat(64),
    node: process.version,
    platform: `${process.platform}/${process.arch}`,
  };
  const green = buildFlk06LoadRow({
    cohort: '167-requal-flk06',
    candidateSha: 'a'.repeat(40),
    attest,
    concurrency: 4,
    watchedOverflow: { status: 413, code: 'uploadTooLarge', absenceAfterResponseRead: true },
    uploadStatuses: [413, 413, 413, 413],
    health: { ok: true },
    survivorCount: 0,
  });
  assert.equal(green.kind, 'proof-load');
  assert.equal(green.green, true, 'green observations produce green:true');
  assert.equal(green.consumesNoSlot, true, 'the load row has its own identity — never a slot');

  /* Durable round-trip: parses as an object (Q8 discipline). */
  const rowsAbs = path.join(tmp(), 'proof-flk06-load.jsonl');
  assertRedacted(green);
  appendRows(rowsAbs, [green]);
  const parsed = JSON.parse(fs.readFileSync(rowsAbs, 'utf8').trim());
  assert.equal(typeof parsed, 'object');
  assert.notEqual(parsed, true);
  assert.equal(parsed.kind, 'proof-load');
  assert.equal(parsed.green, true);

  /* Gate acceptance: a flk-06-shaped ledger with this row passes
   * --require-load-liveness; the load row never enters the slot denominator. */
  const okResult = gateLane([parsed], { lane: 'flk-06', bars: { loadLiveness: true } });
  assert.deepEqual(okResult.problems, [], `gate accepts the load row: ${JSON.stringify(okResult.problems)}`);
  assert.ok(okResult.ok);
  assert.deepEqual(okResult.slots, [], 'the load row consumes no slot');

  /* The bar refuses a survivor: survivorCount 1 → not green → refused. */
  const withSurvivor = buildFlk06LoadRow({
    ...{ cohort: '167-requal-flk06', candidateSha: 'a'.repeat(40), attest, concurrency: 4 },
    watchedOverflow: { status: 413, code: 'uploadTooLarge', absenceAfterResponseRead: true },
    uploadStatuses: [413, 413, 413, 413],
    health: { ok: true },
    survivorCount: 1,
  });
  assert.equal(withSurvivor.green, false);
  const refused = gateLane([withSurvivor], { lane: 'flk-06', bars: { loadLiveness: true } });
  assert.equal(refused.ok, false);
  assert.ok(
    refused.problems.some(p => p.includes('the proof-load row is not green')),
    `the liveness bar refuses the survivor row: ${JSON.stringify(refused.problems)}`,
  );

  /* And the bar refuses a ledger with no load row at all (the Q9 bug). */
  const missing = gateLane([], { lane: 'flk-06', bars: { loadLiveness: true } });
  assert.equal(missing.ok, false);
  assert.ok(missing.problems.some(p => p.includes('no proof-load row')));
});

/* ── Q11 Route A regression: --slot-start offset ────────────────────────
 * (a) default invocation records attempt = slot exactly as before (1..n);
 * (b) --slot-start 3 over 2 slots records attempts 3,4. NV3: lane-runner now
 * binds the executed tree to the sealed candidate before every slot, so the
 * regression runs against a committed fixture repo (PINNED_INPUTS seeded, a
 * minimal wal trace test, and a matching 167-SEAL.json) with explicit root —
 * never the working tree. Outputs land OUTSIDE the fixture repo so its
 * untracked-file check stays clean between slots. */
function walFixtureRepo() {
  const dir = tmp();
  const git = args => spawnSync('git', ['-c', 'user.email=t@test.local', '-c', 'user.name=t', ...args], { cwd: dir, encoding: 'utf8' });
  assert.equal(git(['init', '-q']).status, 0);
  const walTest = [
    "import fs from 'node:fs';",
    "import test from 'node:test';",
    "test('fake wal slot', () => {",
    '  const out = process.env.GSD_WAL_TRACE_OUT;',
    "  if (!out) throw new Error('GSD_WAL_TRACE_OUT missing');",
    "  const rec = { outcome: 'normal', backend: 'sqlite', freshReader: { count: 1 }, heldReader: { afterTxEnd: 1 }, writerApiConfirmedRow: true, freshReaderSawCommittedRow: true };",
    "  fs.appendFileSync(out, JSON.stringify(rec) + '\\n');",
    '});',
  ].join('\n');
  for (const rel of PINNED_INPUTS) {
    const abs = path.join(dir, rel);
    fs.mkdirSync(path.dirname(abs), { recursive: true });
    fs.writeFileSync(abs, rel === 'test/wal-visibility-trace.test.mjs' ? walTest : `// fixture ${rel}\n`);
  }
  assert.equal(git(['add', '-A']).status, 0);
  assert.equal(git(['commit', '-qm', 'fixture candidate']).status, 0);
  const head = git(['rev-parse', 'HEAD']).stdout.trim();
  const tree = git(['rev-parse', 'HEAD^{tree}']).stdout.trim();
  const sealPath = path.join(dir, '.planning', 'milestones', 'v3.24-phases', '167-integrated-qualification-ledger-closure', 'evidence', '167-SEAL.json');
  fs.mkdirSync(path.dirname(sealPath), { recursive: true });
  fs.writeFileSync(sealPath, JSON.stringify({ candidateSha: head, treeSha: tree }));
  return { dir, head, tree, sealPath, git };
}

async function runWalFixture(argvLane, slots, extra = {}) {
  const saved = process.env.NODE_TEST_CONTEXT;
  delete process.env.NODE_TEST_CONTEXT;
  const fixture = walFixtureRepo();
  const evidenceDir = tmp();
  try {
    const rows = path.join(evidenceDir, 'rows.jsonl');
    const out = path.join(evidenceDir, 'out');
    const code = await runLane({
      lane: 'wal-02',
      slots,
      mode: 'seq',
      candidateSha: fixture.head,
      rowsAbs: rows,
      outAbs: out,
      root: fixture.dir,
      ...extra,
    });
    return { code, rows, out, fixture, evidenceDir };
  } finally {
    if (saved !== undefined) process.env.NODE_TEST_CONTEXT = saved;
  }
}

test('lane-runner --slot-start: default invocation records attempt=slot exactly as before', async () => {
  const { code, rows, out, fixture, evidenceDir } = await runWalFixture(null, 2, { cohort: 'q11-default' });
  try {
    assert.equal(code, 0, 'default two-slot seq batch is green');
    const proofs = fs
      .readFileSync(rows, 'utf8')
      .trim()
      .split('\n')
      .map(JSON.parse)
      .filter(r => r.kind === 'proof');
    assert.deepEqual(
      proofs.map(r => r.attempt),
      [1, 2],
      'attempt = slot, unchanged from the pinned CLI',
    );
    for (const r of proofs) {
      assert.equal(r.candidateSha, fixture.head);
      assert.equal(r.attest.candidateHead, fixture.head, 'NV3: each outcome row carries the bound tree attestation');
      assert.equal(r.attest.treeSha, fixture.tree);
      assert.equal(r.attest.treeClean, true);
    }
    assert.ok(fs.existsSync(path.join(out, 'q11-default', '1', 'wal-trace.jsonl')));
    assert.ok(fs.existsSync(path.join(out, 'q11-default', '2', 'wal-trace.jsonl')));
  } finally {
    fs.rmSync(fixture.dir, { recursive: true, force: true });
    fs.rmSync(evidenceDir, { recursive: true, force: true });
  }
});

test('lane-runner --slot-start 3 over 2 slots records attempts 3,4 (per-slot fresh-container cohorts)', async () => {
  const { code, rows, out, fixture, evidenceDir } = await runWalFixture(null, 2, { cohort: 'q11-offset', slotStart: 3 });
  try {
    assert.equal(code, 0, 'offset two-slot seq batch is green');
    const proofs = fs
      .readFileSync(rows, 'utf8')
      .trim()
      .split('\n')
      .map(JSON.parse)
      .filter(r => r.kind === 'proof');
    assert.deepEqual(
      proofs.map(r => r.attempt),
      [3, 4],
      'attempt = the actual slot index k..k+n-1',
    );
    assert.ok(fs.existsSync(path.join(out, 'q11-offset', '3', 'wal-trace.jsonl')));
    assert.ok(fs.existsSync(path.join(out, 'q11-offset', '4', 'wal-trace.jsonl')));
  } finally {
    fs.rmSync(fixture.dir, { recursive: true, force: true });
    fs.rmSync(evidenceDir, { recursive: true, force: true });
  }
});

test('lane-runner --slot-start: usage documents the flag; non-integer / zero offsets exit 2', async () => {
  assert.match(usageText(), /--slot-start <k>/);
  const dir = tmp();
  const base = [
    '--lane',
    'wal-02',
    '--slots',
    '1',
    '--cohort',
    'q11-bad',
    '--mode',
    'seq',
    '--candidate',
    '1'.repeat(40),
    '--rows',
    path.join(dir, 'r.jsonl'),
    '--out',
    path.join(dir, 'o'),
  ];
  assert.equal(await main([...base, '--slot-start', '0']), 2, 'slot-start below range');
  assert.equal(await main([...base, '--slot-start', 'x']), 2, 'slot-start non-integer');
  assert.equal(await main([...base, '--slot-start']), 2, 'slot-start without a value');
});

test('CR-03 archive guard refuses sibling milestone write targets', async () => {
  const base = ['--lane', 'wal-02', '--slots', '1', '--cohort', 'cr03-sibling', '--mode', 'seq', '--candidate', 'a'.repeat(40)];
  const targets = [
    ['--rows', path.join(HERE, '..', '.planning', 'milestones', 'v3.25-phases', 'x', 'rows.jsonl')],
    ['--out', path.join(HERE, '..', '.planning', 'milestones', 'v3.25-phases', 'x', 'out')],
    ['--rows', path.join(HERE, '..', '.planning', 'milestones', 'rows.jsonl')],
  ];
  for (const [flag, target] of targets) {
    assert.equal(await main([...base, flag, target]), 2, `${flag} ${target} is refused with the CR-03 archive exit code 2`);
  }
  const src = fs.readFileSync(path.join(HERE, '..', 'scripts', 'qualify', 'lane-runner.mjs'), 'utf8');
  assert.ok(src.includes("const MILESTONES_ROOT = path.join(REPO_ROOT, '.planning', 'milestones');"), 'lane-runner defines MILESTONES_ROOT');
  const at = src.indexOf('const insideArchive =');
  const guard = src.slice(at, src.indexOf('};', at));
  assert.ok(guard.includes('path.relative(MILESTONES_ROOT,'), 'insideArchive computes against MILESTONES_ROOT');
  assert.ok(!guard.includes('ARCHIVE_ROOT'), 'insideArchive no longer scopes the guard to v3.24-phases');
  assert.ok(src.includes('path.join(ARCHIVE_ROOT, slug)'), 'resolvePhaseDir reads stay on ARCHIVE_ROOT');
});

test('buildFlk06Attest binds candidateHead to HEAD and attested file bytes to the candidate', () => {
  const dir = tmp();
  const git = args => spawnSync('git', ['-c', 'user.email=t@test.local', '-c', 'user.name=t', ...args], { cwd: dir, encoding: 'utf8' });
  try {
    assert.equal(git(['init', '-q']).status, 0);
    fs.writeFileSync(path.join(dir, 'server.js'), 'export const x = 1;\n');
    fs.writeFileSync(path.join(dir, 'test.js'), 'ok\n');
    fs.mkdirSync(path.join(dir, 'sub'), { recursive: true });
    fs.writeFileSync(path.join(dir, 'sub', 'preload.mjs'), 'pre\n');
    assert.equal(git(['add', '.']).status, 0);
    assert.equal(git(['commit', '-q', '-m', 'seed']).status, 0);
    const head = git(['rev-parse', 'HEAD']).stdout.trim();
    const files = [
      { field: 'serverJsSha256', rel: 'server.js' },
      { field: 'uploadTestSha256', rel: 'test.js' },
      { field: 'preloadSha256', rel: 'sub/preload.mjs' },
    ];
    const ok = buildFlk06Attest(head, { root: dir, files });
    assert.equal(ok.candidateHead, head);
    assert.equal(ok.serverJsSha256.length, 64);
    assert.equal(ok.preloadSha256.length, 64);

    assert.throws(() => buildFlk06Attest('f'.repeat(40), { root: dir, files }), /HEAD .* is not candidate/);
    assert.throws(() => buildFlk06Attest('a'.repeat(64), { root: dir, files }), /40-hex git candidate commit/);

    fs.writeFileSync(path.join(dir, 'server.js'), 'export const x = 2;\n');
    assert.throws(() => buildFlk06Attest(head, { root: dir, files }), /working tree differs from candidate|attested files differ from candidate/);
    /* NV3: drift in a dependency OUTSIDE the three attested files refuses too. */
    assert.equal(git(['checkout', '--', 'server.js']).status, 0);
    fs.writeFileSync(path.join(dir, 'untracked-dep.js'), 'drift\n');
    assert.throws(() => buildFlk06Attest(head, { root: dir, files }), /untracked or modified files outside \.planning/);
    fs.rmSync(path.join(dir, 'untracked-dep.js'));
    fs.writeFileSync(path.join(dir, 'other-dep.js'), 'x\n');
    assert.equal(git(['add', 'other-dep.js']).status, 0);
    assert.equal(git(['commit', '-qm', 'move head']).status, 0);
    assert.throws(() => buildFlk06Attest(head, { root: dir, files }), /HEAD .* is not candidate/);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('NV3: laneIdentityProblems binds HEAD, seal, clean tree and pinned inputs for flk-04/wal-02', () => {
  const fixture = walFixtureRepo();
  try {
    const ok = laneIdentityProblems(fixture.head, { root: fixture.dir });
    assert.equal(ok.ok, true, `clean fixture binds: ${JSON.stringify(ok.problems)}`);
    assert.equal(ok.treeSha, fixture.tree);

    // non-40-hex candidate refuses
    const hex64 = laneIdentityProblems('a'.repeat(64), { root: fixture.dir });
    assert.equal(hex64.ok, false);
    assert.ok(hex64.problems.some(p => p.includes('40-hex')));

    // HEAD mismatch refuses (fabricated candidate)
    const wrongHead = laneIdentityProblems('f'.repeat(40), { root: fixture.dir });
    assert.equal(wrongHead.ok, false);
    assert.ok(wrongHead.problems.some(p => p.includes('does not resolve to a commit tree')) || wrongHead.problems.some(p => p.includes('is not candidate')));

    // dirty tracked non-.planning file refuses
    fs.writeFileSync(path.join(fixture.dir, 'server.js'), '// drifted\n');
    const dirty = laneIdentityProblems(fixture.head, { root: fixture.dir });
    assert.equal(dirty.ok, false);
    assert.ok(dirty.problems.some(p => p.includes('working tree differs from candidate')));
    assert.ok(dirty.problems.some(p => p.includes('pinned inputs differ from candidate')));
    fixture.git(['checkout', '--', 'server.js']);

    // untracked dependency refuses
    fs.writeFileSync(path.join(fixture.dir, 'extra-dep.js'), 'x\n');
    const untracked = laneIdentityProblems(fixture.head, { root: fixture.dir });
    assert.equal(untracked.ok, false);
    assert.ok(untracked.problems.some(p => p.includes('untracked or modified files exist outside .planning')));
    fs.rmSync(path.join(fixture.dir, 'extra-dep.js'));

    // modified archived .planning preload (pinned input) refuses
    const preload = PINNED_INPUTS.find(rel => rel.includes('upload-preload.mjs'));
    fs.appendFileSync(path.join(fixture.dir, preload), '// drift\n');
    const pinnedDrift = laneIdentityProblems(fixture.head, { root: fixture.dir });
    assert.equal(pinnedDrift.ok, false);
    assert.ok(pinnedDrift.problems.some(p => p.includes('pinned inputs differ from candidate')));
    fixture.git(['checkout', '--', preload]);

    // absent seal refuses
    fs.rmSync(fixture.sealPath);
    const noSeal = laneIdentityProblems(fixture.head, { root: fixture.dir });
    assert.equal(noSeal.ok, false);
    assert.ok(noSeal.problems.some(p => p.includes('seal record is absent')));
  } finally {
    fs.rmSync(fixture.dir, { recursive: true, force: true });
  }
});

test('NV3: buildLaneTreeAttest throws on a drifted tree; runLane refuses before spawning a red row', async () => {
  const fixture = walFixtureRepo();
  const evidenceDir = tmp();
  try {
    assert.throws(() => buildLaneTreeAttest('f'.repeat(40), { root: fixture.dir }), /lane identity refused/);
    fs.writeFileSync(path.join(fixture.dir, 'drift.js'), 'x\n');
    const rows = path.join(evidenceDir, 'rows.jsonl');
    const code = await runLane({
      lane: 'wal-02',
      slots: 1,
      cohort: 'nv3-drift',
      mode: 'seq',
      candidateSha: fixture.head,
      rowsAbs: rows,
      outAbs: path.join(evidenceDir, 'out'),
      root: fixture.dir,
    });
    assert.equal(code, 1, 'a drifted tree is an honest refusal (exit 1)');
    assert.equal(fs.existsSync(rows), false, 'no outcome row is appended for a refused tree');
  } finally {
    fs.rmSync(fixture.dir, { recursive: true, force: true });
    fs.rmSync(evidenceDir, { recursive: true, force: true });
  }
});
