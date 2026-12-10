#!/usr/bin/env node
/* driver.mjs — Phase 162 FLK-03 diagnostics driver (owned listener & boot).
 *
 * Evidence-first tooling under PROTOCOL.md
 * (.planning/milestones/v3.23-phases/154-evidence-intake-proof-protocol/evidence/PROTOCOL.md)
 * and the sealed Phase 162 addendum (../162-CONTRACT-ADDENDUM.md).
 * Copy-adapted from the archived 155 driver — the archive hardcodes the old
 * anchor/paths and mislabels probes; nothing is edited in place.
 *
 * Hard rules (T-155-SC / T-162-SC lineage):
 *   - NEVER edits runtime/helper bytes; Node built-ins + preinstalled ss/proc only;
 *     no package installs; never forces port 35055; never touches the default test gate.
 *   - Every run: append intent BEFORE invocation; raw outcome BEFORE interpretation;
 *     unique runIds; exclusive per-run paths (mkdtemp, never reused).
 *   - Runner discipline: arg vectors + explicit env (no shell interpolation),
 *     owned process groups (detached spawn + kill(-pid) cleanup only for its own
 *     descendants), no tree edits, no fallback retries.
 *   - identity = pid + /proc starttime + socket inode + fd join + netns.
 *   - `audit` dispatches to the separate READ-ONLY audit.mjs; this driver never audits.
 *
 * Subcommands:
 *   calibrate            — run the TWO sealed calibration controls (positive owned
 *                          bind/release + expected local refusal); freeze driver/
 *                          capture/audit digests + pinned source as Wave 2 prerequisites
 *   audit <stage>        — read-only audit dispatch (delegates to audit.mjs)
 */
import { execFile, spawn } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';
import { setTimeout as delay } from 'node:timers/promises';

const DRIVER_PATH = fileURLToPath(import.meta.url);
const DIAG_DIR = path.dirname(DRIVER_PATH);
const PHASE_DIR = path.resolve(DIAG_DIR, '..');
const EVIDENCE_DIR = path.join(PHASE_DIR, 'evidence');
const CALIBRATION = path.join(EVIDENCE_DIR, 'calibration.jsonl');
const FROZEN = path.join(EVIDENCE_DIR, 'frozen-digests.json');
const CAPTURE_PATH = path.join(DIAG_DIR, 'capture.mjs');
const AUDIT_PATH = path.join(DIAG_DIR, 'audit.mjs');
/* diagnostics → 162 dir → phases → .planning → repo root (FOUR levels up) */
const REPO_ROOT = path.resolve(DIAG_DIR, '..', '..', '..', '..');
const HELPER_MJS = path.join(REPO_ROOT, 'test', 'helpers', 'server.mjs');
const _RAW_ROOT = '/tmp/opencode';

/* ---- frozen coordinates (sealed addendum §2) ---- */
const SOURCE_PIN = '878c85cdcb0b7e81ea4e4638b55ba46afbae9f88'; // actual unfixed executable (owner heal, v3.24.4)
const SEALED_CANDIDATE = '7a6eb2a458c49b6a02018fb645d1b6a8ab9dd046';
const SEAL_TIME_HEAD = '5dc6e7e2a947fb67e366d47814dac0fac999de5e';

const CASE_NAME =
  'dead-mapping survival: the mapping row SURVIVES workspace deletion and the reboot WARNS naming the pair (D-82-6)';
const NAME_PATTERN = `^${CASE_NAME.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`;
/* Sealed recipes — frozen in the addendum; Wave 2 launches these via THIS driver only. */
export const SEALED_RECIPES = {
  loadedFull: {
    argv: ['node', '--test', '--test-concurrency=2', '--test-timeout=120000', 'test/*.test.mjs'],
    watchdogMs: 900_000,
  },
  loadedSubset: {
    argv: ['node', '--test', '--test-concurrency=2', '--test-timeout=120000',
      'test/groups-config-api.test.mjs', 'test/group-mappings-api.test.mjs'],
    watchdogMs: 180_000,
  },
  isolateNamed: {
    argv: ['node', '--test', '--test-concurrency=2', '--test-timeout=120000', '--test-reporter=tap',
      `--test-name-pattern=${NAME_PATTERN}`, 'test/groups-config-api.test.mjs'],
    watchdogMs: 120_000,
  },
};

const SEAM_FILES = ['server.js', 'test/helpers/server.mjs', 'test/groups-config-api.test.mjs', 'test/group-mappings-api.test.mjs'];

const sha256 = (v) => crypto.createHash('sha256').update(v).digest('hex');
const fileDigest = (p) => { try { return sha256(fs.readFileSync(p)); } catch { return null; } };

function appendRow(file, row) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.appendFileSync(file, `${JSON.stringify(row)}\n`);
}

function run(cmd, args, opts = {}) {
  return new Promise((resolve) => {
    execFile(cmd, args, { cwd: REPO_ROOT, timeout: 20_000, ...opts }, (err, stdout, stderr) => {
      resolve({ code: err && typeof err.code === 'number' ? err.code : (err ? 1 : 0), stdout, stderr, err });
    });
  });
}

/* ---------- pinned-source gate (T-162-01): validated BEFORE any launch ---------- */

async function pinnedSourceState() {
  const anc = await run('git', ['merge-base', '--is-ancestor', SOURCE_PIN, 'HEAD']);
  const pinIsAncestor = anc.code === 0;
  const seamDiff = await run('git', ['diff', '--exit-code', SOURCE_PIN, '--', ...SEAM_FILES]);
  const seamClean = seamDiff.code === 0;
  const status = await run('git', ['status', '--porcelain']);
  const dirtyNonPlanning = status.stdout.split('\n')
    .filter((l) => l.trim() && !l.includes('.planning/'))
    .map((l) => l.trim());
  const head = await run('git', ['rev-parse', 'HEAD']);
  return {
    sourcePin: SOURCE_PIN,
    pinIsAncestor,
    seamCleanVsPin: seamClean,
    dirtyNonPlanning,
    treeHead: head.stdout.trim() || null,
    ok: pinIsAncestor && seamClean && dirtyNonPlanning.length === 0,
  };
}

/* ------------- bounded helper boot with owned process group ------------- */

function spawnGroup(cmd, argv, env, cwd) {
  /* detached → own process group; cleanup uses process.kill(-pid) on OUR children only */
  return spawn(cmd, argv, {
    cwd: cwd || REPO_ROOT,
    env: { ...process.env, ...env },
    stdio: ['ignore', 'pipe', 'pipe'],
    detached: true,
  });
}

async function killGroup(child, graceMs = 5000) {
  if (!child || child.exitCode !== null) return;
  const gone = new Promise((r) => child.once('exit', r));
  try { process.kill(-child.pid, 'SIGTERM'); } catch { child.kill('SIGTERM'); }
  await Promise.race([gone, delay(graceMs)]);
  if (child.exitCode === null) {
    try { process.kill(-child.pid, 'SIGKILL'); } catch { child.kill('SIGKILL'); }
    await gone;
  }
}

async function readLine(child, pattern, timeoutMs) {
  return new Promise((resolve, reject) => {
    let buf = '';
    const timer = setTimeout(() => reject(new Error(`timeout waiting for ${pattern}`)), timeoutMs).unref();
    const onData = (d) => {
      buf += d.toString('utf8');
      const m = buf.match(pattern);
      if (m) { clearTimeout(timer); child.stdout.off('data', onData); resolve(m); }
    };
    child.stdout.on('data', onData);
    child.once('exit', (code) => { clearTimeout(timer); reject(new Error(`exited early code=${code}`)); });
  });
}

/* ------------------------------ calibrate ------------------------------ */

async function cmdCalibrate() {
  const pin = await pinnedSourceState();
  if (!pin.ok) {
    console.error('FATAL: pinned-source gate failed — refusing to calibrate (T-162-01)');
    console.error(JSON.stringify(pin, null, 2));
    process.exit(1);
  }
  const capture = await import(CAPTURE_PATH); // hooks dormant (GSD162_TRACE unset) — sampling utilities only
  const helper = await import(HELPER_MJS);
  const results = [];
  const runIds = [];

  const check = (label, pass, detail = null) => { results.push({ name: label, pass: !!pass, detail }); return !!pass; };

  /* ============ Control 1: positive owned local bind + release ============ */
  {
    const runId = `cal-pos-${new Date().toISOString().replace(/[:.]/g, '-')}-${process.pid}`;
    runIds.push(runId);
    const rawDir = fs.mkdtempSync(path.join(os.tmpdir(), 'phase162-raw-positive-'));
    appendRow(CALIBRATION, {
      kind: 'calibration-intent', runId, control: 'positive-owned-bind-release', stage: 'calibration',
      recipe: 'startServer() default boot via test helper under GSD162_TRACE preload; kernel join while listening; stop(); release sample',
      sourcePin: SOURCE_PIN, sealedCandidate: SEALED_CANDIDATE, sealTimeHead: SEAL_TIME_HEAD,
      treeHead: pin.treeHead, argv: null, countsToward: 'none — calibration is never a hunt/proof/gate cell',
      rawDir, wall: new Date().toISOString(),
    });
    process.env.GSD162_TRACE = '1';
    process.env.GSD162_TRACE_JSONL = rawDir;
    process.env.NODE_OPTIONS = [process.env.NODE_OPTIONS, `--import ${CAPTURE_PATH}`].filter(Boolean).join(' ');

    let boot = null;
    let problems = [];
    try {
      boot = await helper.startServer({});
      const startedAt = Date.now();
      const sample = await capture.sampleOwner(boot.port);
      const owner = sample.rows.find((r) => r.state === 'LISTEN')?.procs?.[0] ?? null;
      const join = {
        kernelOwnerPid: owner?.pid ?? null,
        kernelOwnerStart: owner?.start ?? null,
        kernelInode: sample.rows.find((r) => r.state === 'LISTEN')?.inode ?? null,
        fdInodeMatch: owner?.fdInodeMatch ?? null,
        netns: owner?.netns ?? null,
        latencyMs: sample.latencyMs,
        sampleLagBoundMs: Date.now() - startedAt,
      };
      const preloadListens = readTraceEvents(rawDir, 'listen', 'child');
      const childListen = preloadListens.find((e) => e.actualPort === boot.port) ?? null;
      const identityComplete = !!(owner && owner.pid && owner.start !== null && join.kernelInode && join.fdInodeMatch === true && join.netns !== null);
      check('positive: kernel LISTEN row with full identity join (pid+start+inode+fd+netns)', identityComplete, join);
      check('positive: kernel owner joins to the child preload listen record (same pid)', !!owner && !!childListen && owner.pid === childListen.pid, { childListenPid: childListen?.pid ?? null });
      check('positive: actual endpoint derived from listen (not env PORT)', !!childListen && childListen.endpointKnown === true, { actualPort: childListen?.actualPort ?? null });

      await boot.stop();
      await delay(150); // bounded teardown grace before release sample
      const after = await capture.sampleOwner(boot.port);
      const stillOwner = after.rows.some((r) => r.state === 'LISTEN' && r.procs.some((p) => owner && p.pid === owner.pid && p.start === owner.start));
      const releaseObserved = after.empty || after.rows.every((r) => r.state !== 'LISTEN') || !stillOwner;
      check('positive: listener release observed after stop()', releaseObserved, { postExitRows: after.rows.length, visibilityDenied: after.visibilityDenied });
      if (!releaseObserved && after.visibilityDenied) results.push({ name: 'unknown: post-stop sample visibility-denied', pass: true, detail: 'recorded as unknown — never no-owner' });

      const bootOutput = typeof boot.output === 'function' ? boot.output() : '';
      fs.writeFileSync(path.join(rawDir, 'boot-output.txt'), bootOutput ?? '');
    } catch (e) {
      problems.push(`control-1 error: ${e.message}`);
    } finally {
      if (boot) { try { await boot.stop(); } catch { /* already stopped */ } }
      delete process.env.GSD162_TRACE;
      delete process.env.GSD162_TRACE_JSONL;
    }
    const rawRefs = hashRawDir(rawDir);
    const ok1 = problems.length === 0 && results.every((r) => r.pass);
    appendRow(CALIBRATION, {
      kind: 'calibration-outcome', runId, control: 'positive-owned-bind-release',
      verdict: ok1 ? 'ok' : 'failed', problems,
      checks: results.slice(), rawRefs, rawDir,
      unknowns: collectUnknowns(results),
      wall: new Date().toISOString(),
    });
    void ok1;
  }

  /* ============ Control 2: expected local refusal (observer-effect only) ============ */
  {
    const runId = `cal-ref-${new Date().toISOString().replace(/[:.]/g, '-')}-${process.pid}`;
    runIds.push(runId);
    const rawDir = fs.mkdtempSync(path.join(os.tmpdir(), 'phase162-raw-refusal-'));
    appendRow(CALIBRATION, {
      kind: 'calibration-intent', runId, control: 'expected-local-refusal', stage: 'calibration',
      recipe: 'holder child occupies a free loopback port; startServer({port}) must refuse /did not start/; refused child errno+exit preserved; incumbent joined at pre-bind/at/after; BARRED as substitute diagnosis per 160',
      sourcePin: SOURCE_PIN, sealedCandidate: SEALED_CANDIDATE, sealTimeHead: SEAL_TIME_HEAD,
      treeHead: pin.treeHead, argv: null, countsToward: 'none — calibration is never a hunt/proof/gate cell',
      rawDir, wall: new Date().toISOString(),
    });

    const results2 = [];
    const check2 = (label, pass, detail = null) => { results2.push({ name: label, pass: !!pass, detail }); return !!pass; };
    process.env.GSD162_TRACE = '1';
    process.env.GSD162_TRACE_JSONL = rawDir;
    process.env.NODE_OPTIONS = [process.env.NODE_OPTIONS, `--import ${CAPTURE_PATH}`].filter(Boolean).join(' ');

    let holder = null;
    const problems = [];
    try {
      /* allocate an unused port via the helper's exported probe (control setup only) */
      const target = await helper.freePort();
      /* holder: test-owned fixture child in its own process group */
      const holderScript = "const net=require('node:net');const s=net.createServer();s.listen(" +
        `${target}, '127.0.0.1', () => console.log('HELD ${target}'));` +
        "process.on('SIGTERM',()=>process.exit(0));setTimeout(()=>{},30000);";
      holder = spawnGroup(process.execPath, ['-e', holderScript], {});
      await readLine(holder, new RegExp(`HELD ${target}`), 10_000);
      const holderStat = fs.existsSync(`/proc/${holder.pid}/stat`)
        ? (() => { const s = fs.readFileSync(`/proc/${holder.pid}/stat`, 'utf8'); return Number(s.slice(s.lastIndexOf(')') + 2).split(' ')[19]); })()
        : null;

      /* incumbent identity BEFORE the attempt (near-refusal capture) */
      const before = await capture.sampleOwner(target);
      const inc = before.rows.find((r) => r.state === 'LISTEN')?.procs?.[0] ?? null;
      const incJoin = {
        pid: inc?.pid ?? null, start: inc?.start ?? null,
        inode: before.rows.find((r) => r.state === 'LISTEN')?.inode ?? null,
        fdInodeMatch: inc?.fdInodeMatch ?? null, netns: inc?.netns ?? null,
        isHolder: !!inc && holderStat !== null && inc.pid === holder.pid && inc.start === holderStat,
      };
      check2('refusal: incumbent (holder) joined with complete identity at pre-bind', !!(incJoin.pid && incJoin.start !== null && incJoin.inode && incJoin.fdInodeMatch === true && incJoin.netns !== null && incJoin.isHolder), incJoin);

      /* the expected refusal — outcome preserved, never masked */
      let refused = false;
      let refusalErr = null;
      try {
        await helper.startServer({ port: target });
      } catch (e) {
        refused = /did not start/.test(String(e.message));
        refusalErr = e.message;
      }
      check2('refusal: occupied explicit port refused by the readiness gate (/did not start/)', refused, { message: refusalErr ? String(refusalErr).split('\n')[0] : null });

      /* refused child's errno + exit from preload events (preserved verbatim).
       * The refused child emits child-side events (pre-bind explicit port,
       * bind-error, self-exit); the holder emits worker-side events into the
       * same raw dir. Driver-process hooks stay dormant by design — the child
       * is the evidence source, the helper's thrown error corroborates. */
      const bindErrors = readTraceEvents(rawDir, 'bind-error', 'child').filter((e) => e.attemptedPort === target);
      const selfExits = readTraceEvents(rawDir, 'child-self-exit', 'child');
      const refusedErrno = bindErrors[0]?.errno ?? null;
      const refusedExit = selfExits[0]?.code ?? null;
      check2('refusal: refused child bind errno preserved as EADDRINUSE', refusedErrno === 'EADDRINUSE', { errno: refusedErrno, bindErrorEvents: bindErrors.length });
      check2('refusal: refused child exit status preserved (non-zero, no signal)', typeof refusedExit === 'number' && refusedExit !== 0, { childSelfExit: selfExits[0] ?? null, helperMessage: refused ? 'did-not-start-matched' : String(refusalErr ?? '').split('\n')[0] });

      /* incumbent unchanged after refusal; refused child never owned the listener */
      await delay(150);
      const afterRef = await capture.sampleOwner(target);
      const afterInc = afterRef.rows.find((r) => r.state === 'LISTEN')?.procs?.[0] ?? null;
      const stillHolder = !!afterInc && afterInc.pid === (incJoin.pid ?? -1) && afterInc.start === incJoin.start;
      const refusedOwned = selfExits.some((e) => e.pid === incJoin.pid); // would mean the refused pid == incumbent pid
      check2('refusal: incumbent identity unchanged after refusal; refused child never owned it', stillHolder && !refusedOwned, { afterIncPid: afterInc?.pid ?? null, stillHolder });

      /* holder teardown: own process group only */
      await killGroup(holder);
      const afterKill = await capture.sampleOwner(target);
      check2('refusal: holder released the tuple after group teardown', afterKill.empty || afterKill.rows.every((r) => r.state !== 'LISTEN'), { rows: afterKill.rows.length });
    } catch (e) {
      problems.push(`control-2 error: ${e.message}`);
    } finally {
      await killGroup(holder);
      delete process.env.GSD162_TRACE;
      delete process.env.GSD162_TRACE_JSONL;
    }
    const rawRefs = hashRawDir(rawDir);
    const ok2 = problems.length === 0 && results2.every((r) => r.pass);
    appendRow(CALIBRATION, {
      kind: 'calibration-outcome', runId, control: 'expected-local-refusal',
      verdict: ok2 ? 'ok' : 'failed', problems,
      checks: results2.slice(), rawRefs, rawDir,
      unknowns: collectUnknowns(results2),
      barredAsDiagnosis: 'occupied-port control shape is barred as a substitute diagnosis (160-CONTRACTS FLK-03 / 155-ROUTE:83)',
      wall: new Date().toISOString(),
    });
    void ok2;
  }

  /* ============ freeze digests + pinned source (Wave 2 prerequisites) ============ */
  const rePin = await pinnedSourceState();
  const freeze = {
    frozenAt: new Date().toISOString(),
    driverSha256: fileDigest(DRIVER_PATH),
    captureSha256: fileDigest(CAPTURE_PATH),
    auditSha256: fileDigest(AUDIT_PATH),
    sourcePin: SOURCE_PIN,
    pinIsAncestorOfHead: rePin.pinIsAncestor,
    seamCleanVsPin: rePin.seamCleanVsPin,
    nonPlanningTreeClean: rePin.dirtyNonPlanning.length === 0,
    treeHeadAtFreeze: rePin.treeHead,
    calibrationRunIds: runIds,
    note: 'Wave 2 prerequisite: launch validates this file + re-derives digests before every sealed cell (T-162-01)',
  };
  fs.mkdirSync(EVIDENCE_DIR, { recursive: true });
  fs.writeFileSync(FROZEN, `${JSON.stringify(freeze, null, 2)}\n`);

  const outcomes = readCalibrationOutcomes();
  /* verdict = latest outcome PER CONTROL (Map overwrite = last run wins);
   * earlier failed rows stay preserved in the ledger as their own artifacts. */
  const latestByControl = new Map();
  for (const o of outcomes) latestByControl.set(o.control, o);
  const allOk = latestByControl.size >= 2 && [...latestByControl.values()].every((o) => o.verdict === 'ok');
  console.log(allOk ? 'CALIBRATION_OK' : 'CALIBRATION_FAILED');
  for (const o of latestByControl.values()) console.log(`  ${o.control}: ${o.verdict} (${o.checks?.length ?? 0} checks, unknowns: ${(o.unknowns ?? []).length}) runId=${o.runId}`);
  const failedHistoric = outcomes.length - latestByControl.size;
  if (failedHistoric > 0) console.log(`  (preserved earlier failed attempts: ${failedHistoric} — kept in the ledger, never rewritten)`);
  console.log(`  digests frozen: ${FROZEN}`);
  process.exit(allOk ? 0 : 1);
}

function readTraceEvents(rawDir, event, role) {
  const out = [];
  if (!fs.existsSync(rawDir)) return out;
  for (const f of fs.readdirSync(rawDir)) {
    if (!f.startsWith(`events-${role}-`) || !f.endsWith('.jsonl')) continue;
    for (const line of fs.readFileSync(path.join(rawDir, f), 'utf8').split('\n')) {
      if (!line.trim()) continue;
      try {
        const ev = JSON.parse(line);
        if (ev.event === event) out.push(ev);
      } catch { /* truncated tail — skip */ }
    }
  }
  return out.sort((a, b) => a.monoNs - b.monoNs);
}

function hashRawDir(rawDir) {
  const refs = [];
  if (!fs.existsSync(rawDir)) return refs;
  for (const f of fs.readdirSync(rawDir).sort()) {
    const full = path.join(rawDir, f);
    if (!fs.statSync(full).isFile()) continue;
    refs.push({ path: full, sha256: fileDigest(full), bytes: fs.statSync(full).size });
  }
  return refs;
}

function collectUnknowns(checks) {
  /* every inaccessible/ambiguous observation must be listed; not silence */
  const unknowns = [];
  for (const c of checks) {
    if (c.pass && c.name.startsWith('unknown:')) unknowns.push(c.name);
    if (!c.pass && /visibility|denied|unknown/i.test(c.name)) unknowns.push(`${c.name} (${JSON.stringify(c.detail)})`);
  }
  return unknowns;
}

function readCalibrationOutcomes() {
  if (!fs.existsSync(CALIBRATION)) return [];
  return fs.readFileSync(CALIBRATION, 'utf8').split('\n')
    .filter((l) => l.trim())
    .map((l) => { try { return JSON.parse(l); } catch { return null; } })
    .filter((r) => r && r.kind === 'calibration-outcome');
}

/* ------------------------------- dispatch ------------------------------- */

const [, , cmd, ...args] = process.argv;
if (cmd === 'calibrate') {
  cmdCalibrate().catch((e) => { console.error(`calibrate failed: ${e.message}`); process.exit(1); });
} else if (cmd === 'audit') {
  /* read-only dispatch — the driver NEVER audits; audit.mjs owns all stages */
  const auditPathUrl = `file://${AUDIT_PATH}`;
  import(auditPathUrl).then((m) => m.runAudit(args)).catch((e) => {
    console.error(`audit dispatch failed: ${e.message}`);
    process.exit(2);
  });
} else {
  console.error('usage: driver.mjs calibrate | audit <stage> [args]');
  console.error('sealed recipes (frozen; launched by Wave 2 through this driver only):');
  for (const [k, r] of Object.entries(SEALED_RECIPES)) console.error(`  ${k}: ${r.argv.join(' ')} (watchdog ${r.watchdogMs} ms)`);
  process.exit(2);
}
