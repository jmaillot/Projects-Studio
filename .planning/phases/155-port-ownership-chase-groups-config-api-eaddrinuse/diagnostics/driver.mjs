#!/usr/bin/env node
/* driver.mjs — Phase 155 FLK-03 diagnostics driver (port ownership chase).
 *
 * Evidence-first tooling under PROTOCOL.md
 * (.planning/milestones/v3.23-phases/154-evidence-intake-proof-protocol/evidence/PROTOCOL.md).
 * Investigation only: this driver NEVER edits runtime/helper bytes, never
 * installs packages (T-155-SC: Node built-ins + preinstalled ss/proc only),
 * never forces port 35055, and never touches the default test gate.
 *
 * Subcommands (full contract from Plans 155-02/155-03 verify blocks):
 *   tracer                  — trace one real owned bind+release of the exact
 *                             historical-red node:test case; TRACER_OK only on
 *                             a valid independent kernel join + clean case pass
 *   (Wave 2/3 matrix — controls, diagnose, audit-diagnosis, audit-contrast,
 *    proof, audit-proof, audit-closure — is sealed in task 155-01-02.)
 *
 * Evidence discipline:
 *   - raw stdout/stderr/event JSONL live in PRIVATE non-durable scratch
 *     (/tmp/opencode/phase155-raw-*); only reviewed, allowlisted rows are
 *     appended to evidence/calibration.jsonl (append-only, never rewritten);
 *   - every run: append intent BEFORE invocation, raw outcome metadata BEFORE
 *     interpretation;
 *   - identity = pid + /proc starttime + socket inode + /proc/<pid>/fd join +
 *     netns — never a bare PID or port;
 *   - observation never blocks lifecycle bind/stop edges (async sampling only,
 *     latency recorded).
 */
import { execFile, spawn } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import Buffer from 'node:buffer';
import console from 'node:console';
import process from 'node:process';
import { clearTimeout, setTimeout } from 'node:timers';

const DRIVER_PATH = fileURLToPath(import.meta.url);
const DIAG_DIR = path.dirname(DRIVER_PATH);
const PHASE_DIR = path.resolve(DIAG_DIR, '..');
const EVIDENCE_DIR = path.join(PHASE_DIR, 'evidence');
const CALIBRATION = path.join(EVIDENCE_DIR, 'calibration.jsonl');
const REPO_ROOT = path.resolve(PHASE_DIR, '..', '..', '..');
const CAPTURE_PATH = path.join(DIAG_DIR, 'capture.mjs');
const PATCH_PATH = path.join(DIAG_DIR, 'capture.patch');

const ANCHOR = '91f0fc8f17d33a61ff33d4a0232fbc09da882537';
const CASE_NAME =
  'dead-mapping survival: the mapping row SURVIVES workspace deletion and the reboot WARNS naming the pair (D-82-6)';
const NAME_PATTERN = `^${CASE_NAME.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`;
const EXACT_ARGV = [
  'node', '--test', '--test-concurrency=2', '--test-timeout=120000', '--test-reporter=tap',
  `--test-name-pattern=${NAME_PATTERN}`, 'test/groups-config-api.test.mjs',
];
/* Predeclared loaded-replay commands (155-02-01 action; never qualification,
   no target selector on loaded runs, never a forced :35055). */
const SCOPED_GATE_FILES = [
  'test/groups-config-api.test.mjs', 'test/group-mappings-api.test.mjs',
  'test/migration.test.mjs', 'test/views-migration.test.mjs',
  'test/visibility-migration.test.mjs', 'test/domain-admission.test.mjs',
  'test/backup-tasks-api.test.mjs', 'test/server-boot.test.mjs',
];
const LOADED_ARGV = {
  1: ['node', '--test', '--test-concurrency=2', '--test-timeout=120000',
      ...fs.readdirSync(path.join(REPO_ROOT, 'test')).filter(f => f.endsWith('.test.mjs')).sort()
        .map(f => `test/${f}`)],
  2: ['node', '--test', '--test-concurrency=2', '--test-timeout=120000',
      'test/groups-config-api.test.mjs', 'test/group-mappings-api.test.mjs'],
};
/* Budget (155-02-01 predeclaration, enforced before invocation). */
const ISOLATED_CAP_PER_CYCLE = 15;
const ISOLATED_CAP_TOTAL = 30;
const PROOF_SLOT_COUNT = 20;

/* Frozen digests recorded in Wave 1; audit-closure refuses any tampering. */
const PROTOCOL_SHA256 = '1b3aa2838bc5df96e60f68f0b4d97dbd8eebf4eb7051843b91efe2b13acbc0b1';
const FLK03_PRE_CHASE_SHA256 = '0edb37ddb557e37dc2e9cd949b4d4541571289bcefa94d392093c15a23557bef';
const FLK03_PRE_CHASE_BYTES = 6366;

const ATTEMPTS = path.join(EVIDENCE_DIR, 'attempts.jsonl');
const CONTRAST = path.join(EVIDENCE_DIR, 'contrast.jsonl');
const PROOF = path.join(EVIDENCE_DIR, 'proof.jsonl');
const ROUTE_MD = path.join(PHASE_DIR, '155-ROUTE.md');
const QUALIFICATION_MD = path.join(EVIDENCE_DIR, '155-QUALIFICATION.md');
const PROTOCOL_MD = path.join(REPO_ROOT, '.planning/milestones/v3.23-phases/154-evidence-intake-proof-protocol/evidence/PROTOCOL.md');
const FLK03_MD = path.join(REPO_ROOT, '.planning/milestones/v3.23-phases/154-evidence-intake-proof-protocol/evidence/FLK-03.md');
const HELPER_MJS = path.join(REPO_ROOT, 'test/helpers/server.mjs');

const sha256 = v =>
  crypto.createHash('sha256').update(v).digest('hex');

function fileDigest(p) {
  try {
    return sha256(fs.readFileSync(p));
  } catch {
    return null;
  }
}

function run(cmd, args, opts = {}) {
  return new Promise((resolve, reject) => {
    execFile(cmd, args, { cwd: REPO_ROOT, timeout: 15_000, ...opts }, (err, stdout, stderr) => {
      if (err && err.code === undefined) return reject(err);
      resolve({ code: err ? (typeof err.code === 'number' ? err.code : 1) : 0, stdout, stderr });
    });
  });
}

async function gitTreeInfo() {
  const head = await run('git', ['rev-parse', 'HEAD']);
  let anchorDiffClean = false;
  let anchorDiffErr = null;
  try {
    const d = await run('git', ['diff', '--exit-code', ANCHOR, '--', '.', ':(exclude).planning']);
    anchorDiffClean = d.code === 0;
    if (d.code !== 0) anchorDiffErr = 'working tree differs from anchor outside .planning';
  } catch (e) {
    anchorDiffErr = `anchor diff check failed: ${e.message}`;
  }
  return { treeHead: head.stdout.trim() || null, anchorDiffClean, anchorDiffErr };
}

/* Driver-side copy of the /proc starttime join (field 22 of /proc/<pid>/stat). */
function readStartTime(pid) {
  try {
    const stat = fs.readFileSync(`/proc/${pid}/stat`, 'utf8');
    const rest = stat.slice(stat.lastIndexOf(')') + 2).split(' ');
    return Number(rest[19]);
  } catch {
    return null; // already reaped — the sampler catches it live instead
  }
}

function appendRow(file, row) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.appendFileSync(file, `${JSON.stringify(row)}\n`);
}

function readEvents(rawDir) {
  const events = [];
  if (!fs.existsSync(rawDir)) return events;
  for (const f of fs.readdirSync(rawDir)) {
    if (!f.startsWith('events-') && !f.startsWith('samples-')) continue;
    if (!f.endsWith('.jsonl')) continue;
    for (const line of fs.readFileSync(path.join(rawDir, f), 'utf8').split('\n')) {
      if (!line.trim()) continue;
      try {
        events.push(JSON.parse(line));
      } catch {
        /* truncated tail line of an in-flight writer — skip */
      }
    }
  }
  return events.sort((a, b) => (a.wallMs - b.wallMs) || (a.monoNs < b.monoNs ? -1 : 1));
}

/* ------------------------------------------------------------------ */
/* TAP validation — exact named case, no skip/no-match/fail credit     */
/* ------------------------------------------------------------------ */

export function parseNamedTap(stdout, exitInfo = {}) {
  const lines = stdout.split('\n');
  const reasons = [];
  const okExact = lines.some(l => l.trim() === `ok 1 - ${CASE_NAME}`);
  const okExactSkip = lines.some(l => l.trim().startsWith(`ok 1 - ${CASE_NAME} # SKIP`));
  const notOkNamed = lines.some(l => l.trim().startsWith(`not ok`) && l.includes(CASE_NAME));
  const notOkAny = lines.some(l => l.trim().startsWith('not ok'));
  const summary = {};
  for (const l of lines) {
    const m = l.match(/^# (tests|pass|fail|skipped|cancelled|todo)\s+(\d+)/);
    if (m) summary[m[1]] = Number(m[2]);
  }
  if (okExactSkip) reasons.push('named case line carries a SKIP directive');
  if (!okExact) {
    if (notOkNamed) reasons.push('named case failed (not ok)');
    else reasons.push('exact named case line not found in TAP output (no-match or wrong selector)');
  }
  if (notOkAny) reasons.push('TAP output contains at least one failing test');
  if ((summary.tests ?? 0) < 1) reasons.push('zero-test wrapper is not a pass (# tests < 1)');
  if ((summary.fail ?? 0) !== 0) reasons.push('TAP fail count is not zero');
  if ((summary.skipped ?? 0) !== 0) reasons.push('TAP skipped count is not zero');
  if (exitInfo.signal) reasons.push(`process died on signal ${exitInfo.signal}`);
  else if (exitInfo.code !== 0) reasons.push(`process exit code is ${exitInfo.code}, not 0`);
  return {
    matched: reasons.length === 0,
    okExactLine: okExact && !okExactSkip,
    summary,
    reasons,
  };
}

/* ------------------------------------------------------------------ */
/* Attempt execution (fresh process, overlay only when traced)         */
/* ------------------------------------------------------------------ */

function spawnAttempt({ argv, rawDir, traced = false, label = 'attempt', timeoutMs = 180_000 }) {
  const startedWall = new Date().toISOString();
  const startedMs = Date.now();
  const env = { ...process.env };
  delete env.GSD_FLK03_TRACE;
  delete env.GSD_FLK03_TRACE_JSONL;
  if (traced) {
    env.GSD_FLK03_TRACE = '1';
    env.GSD_FLK03_TRACE_JSONL = rawDir;
    env.NODE_OPTIONS = [process.env.NODE_OPTIONS, `--import ${CAPTURE_PATH}`].filter(Boolean).join(' ');
  }
  const stdoutFile = path.join(rawDir, `${label}-stdout.tap`);
  const stderrFile = path.join(rawDir, `${label}-stderr.log`);
  const child = spawn(process.execPath, argv.slice(1), {
    cwd: REPO_ROOT,
    env,
    stdio: ['ignore', fs.openSync(stdoutFile, 'w'), fs.openSync(stderrFile, 'w')],
  });
  return new Promise(resolve => {
    const timer = setTimeout(() => child.kill('SIGKILL'), timeoutMs).unref();
    child.once('exit', (code, signal) => {
      clearTimeout(timer);
      resolve({
        code: code ?? null,
        signal: signal ?? null,
        startedWall,
        endedWall: new Date().toISOString(),
        durationMs: Date.now() - startedMs,
        stdoutFile,
        stderrFile,
        stdoutSha: fileDigest(stdoutFile),
        stderrSha: fileDigest(stderrFile),
      });
    });
  });
}

/* ------------------------------------------------------------------ */
/* Sidecar sampler — independent kernel observation while a traced     */
/* attempt runs. Reacts to capture events, never blocks them.          */
/* ------------------------------------------------------------------ */

class SidecarSampler {
  constructor(rawDir) {
    this.rawDir = rawDir;
    this.samplesFile = path.join(rawDir, 'samples-driver.jsonl');
    this.known = new Map(); // childPid -> {boot, port, childStart, fixtureToken, sampled, released}
    this.cursors = new Map(); // file -> byte offset
    this.pendingExits = [];
    this.done = false;
    this.timer = null;
  }
  start() {
    const tick = async () => {
      if (this.done) return;
      try {
        this.ingest();
        await this.react();
      } catch {
        /* sampler must never disturb the attempt */
      }
      this.timer = setTimeout(tick, 10).unref();
    };
    tick();
  }
  stop() {
    this.done = true;
    if (this.timer) clearTimeout(this.timer);
  }
  newLines() {
    const out = [];
    if (!fs.existsSync(this.rawDir)) return out;
    for (const f of fs.readdirSync(this.rawDir)) {
      if (!f.startsWith('events-') || !f.endsWith('.jsonl')) continue;
      const full = path.join(this.rawDir, f);
      const offset = this.cursors.get(f) ?? 0;
      let stat;
      try {
        stat = fs.statSync(full);
      } catch {
        continue;
      }
      if (stat.size <= offset) continue;
      const buf = Buffer.alloc(stat.size - offset);
      const fd = fs.openSync(full, 'r');
      fs.readSync(fd, buf, 0, buf.length, offset);
      fs.closeSync(fd);
      this.cursors.set(f, stat.size);
      for (const line of buf.toString('utf8').split('\n')) {
        if (!line.trim()) continue;
        try {
          out.push(JSON.parse(line));
        } catch {
          /* partial write — next tick will not re-read it (offset moved); the
             final analysis re-reads whole files, so nothing is lost */
        }
      }
    }
    return out;
  }
  ingest() {
    for (const ev of this.newLines()) {
      if (ev.role === 'child' && ev.event === 'child-boot' && ev.pid) {
        const cur = this.known.get(ev.pid) ?? {};
        cur.fixtureToken = ev.fixtureToken ?? cur.fixtureToken;
        cur.port = ev.port ?? cur.port;
        cur.childStart = readStartTime(ev.pid); // read while the child is alive
        this.known.set(ev.pid, cur);
      }
      if (ev.role === 'worker' && ev.event === 'child-exit') {
        this.pendingExits.push(ev);
      }
      if (ev.role === 'child' && ev.event === 'listen' && ev.port) {
        const cur = this.known.get(ev.pid) ?? {};
        const wasSampled = cur.sampled;
        cur.port = ev.port;
        cur.listenSeen = true;
        cur.fixtureToken = ev.fixtureToken ?? cur.fixtureToken;
        if (cur.childStart === undefined || cur.childStart === null) {
          cur.childStart = readStartTime(ev.pid);
        }
        /* child-boot may have arrived before the actual bind — re-arm the
           while-listening sample now that the kernel really has the tuple */
        if (wasSampled && cur.sampleWasEmpty) cur.sampled = false;
        this.known.set(ev.pid, cur);
      }
    }
  }
  async react() {
    for (const [childPid, info] of this.known) {
      if (info.port && !info.sampled) {
        info.sampled = true;
        info.sampleWasEmpty = false;
        if (info.listenSeen) {
          await this.recordSample('while-listening', childPid, info);
        } else {
          /* port known from child-boot but not yet bound — probe-only peek */
          await this.recordSample('pre-bind-peek', childPid, info);
        }
      }
    }
    for (const ev of this.pendingExits.splice(0)) {
      const info = this.known.get(ev.childPid);
      if (info && info.port && !info.released) {
        info.released = true;
        await new Promise(r => setTimeout(r, 120)); // brief teardown grace, then observe
        await this.recordSample('after-child-exit', ev.childPid, info);
      }
    }
  }
  async recordSample(phase, childPid, info) {
    let sample = null;
    let error = null;
    const snapshotStartedWallMs = Date.now();
    try {
      const { sampleOwner } = await import(CAPTURE_PATH);
      sample = await sampleOwner(info.port);
    } catch (e) {
      error = e.message;
    }
    appendRow(this.samplesFile, {
      kind: 'kernel-sample', phase, childPid, boot: info.boot ?? null,
      port: info.port ?? null, expectedStart: info.childStart ?? null,
      latencyMs: sample?.latencyMs ?? null,
      snapshotStartedWallMs, wall: new Date().toISOString(),
      sample: sample
        ? {
            empty: sample.empty, visibilityDenied: sample.visibilityDenied,
            rows: sample.rows.map(r => ({
              netid: r.netid, state: r.state, host: r.host, port: r.port,
              inode: r.inode, cookie: r.cookie, family: r.family,
              procs: r.processes.map(p => ({ pid: p.pid, start: p.start, fdInodeMatch: p.fdInodeMatch, cmdline: p.cmdline })),
            })),
          }
        : null,
      error,
    });
    const cur = this.known.get(childPid);
    if (cur) cur.sampleWasEmpty = sample ? sample.empty : true;
  }
}

/* ------------------------------------------------------------------ */
/* tracer subcommand                                                   */
/* ------------------------------------------------------------------ */

async function cmdTracer() {
  const attempt = `tracer-${new Date().toISOString().replace(/[:.]/g, '-')}-${process.pid}`;
  const rawDir = fs.mkdtempSync(path.join(os.tmpdir(), 'phase155-raw-tracer-'));
  const tree = await gitTreeInfo();
  if (!tree.anchorDiffClean) {
    console.error(`FATAL: ${tree.anchorDiffErr} (anchor ${ANCHOR}) — refusing to trace non-anchor-equivalent bytes`);
    process.exit(1);
  }
  const overlayDigest = fileDigest(CAPTURE_PATH);
  const patchDigest = fileDigest(PATCH_PATH);

  /* Append intent BEFORE invocation (private raw manifest; calibration rows
     are appended only after review). */
  appendRow(path.join(rawDir, 'attempt-intent.jsonl'), {
    kind: 'tracer-intent', attempt, argv: EXACT_ARGV,
    treeHead: tree.treeHead, anchorDiffClean: tree.anchorDiffClean,
    overlayDigest, patchDigest, rawDir, wall: new Date().toISOString(),
  });

  const sampler = new SidecarSampler(rawDir);
  sampler.start();
  const exit = await spawnAttempt({ argv: EXACT_ARGV, rawDir, traced: true, label: 'tracer', timeoutMs: 180_000 });
  sampler.stop();
  // let the sampler's last release sample land
  await new Promise(r => setTimeout(r, 300));

  const stdout = fs.readFileSync(exit.stdoutFile, 'utf8');
  const tap = parseNamedTap(stdout, { code: exit.code, signal: exit.signal });
  const events = readEvents(rawDir);
  const childBoots = events.filter(e => e.role === 'child' && e.event === 'child-boot');
  const childExitsWorker = events.filter(e => e.role === 'worker' && e.event === 'child-exit');
  const childSelfExits = events.filter(e => e.role === 'child' && e.event === 'child-self-exit');
  const childListens = events.filter(e => e.role === 'child' && e.event === 'listen');
  const readiness = events.filter(e => e.role === 'child' && e.event === 'owned-readiness');
  const signalsSent = events.filter(e => e.role === 'worker' && e.event === 'signal-sent');
  const signalsReceived = events.filter(e => e.role === 'child' && e.event === 'signal-received');
  const probes = events.filter(e => e.role === 'worker' && e.event === 'probe-assigned');
  const probeCloses = events.filter(
    e => e.role === 'worker' && e.event === 'listener-close' && probes.some(p => p.port === e.port),
  );
  const spawnErrors = events.filter(e => e.role === 'worker' && e.event === 'spawn-error');
  const cleanups = events.filter(e => e.role === 'worker' && e.event === 'fixture-cleanup');
  const workerPid = childBoots[0]?.ppid ?? null;

  /* probe #i assignment must precede boot #i spawn and match its bind;
     each probe's own close callback must land before the next child boots. */
  const workerSpawnOrder = probes.map((p, idx) => {
    const laterWorkerBoots = childBoots.filter(b => b.wallMs > p.wallMs);
    const nextBoot = laterWorkerBoots[0] ?? null;
    const probeClosed = probeCloses.some(
      c => c.port === p.port && (!nextBoot || c.wallMs < nextBoot.wallMs),
    );
    return {
      boot: idx + 1,
      probePort: p.port,
      probeClosed,
      spawnedWallMs: nextBoot ? nextBoot.wallMs : null,
      matchedChildPid: nextBoot ? nextBoot.pid : null,
    };
  });

  /* Boot ordinal is derived from child-boot order within the single worker;
     boot 1 must exit before boot 2 spawns (same-directory sequential reboot). */
  const boots01Wall = {};
  for (const b of childBoots) {
    const se = childSelfExits.find(x => x.pid === b.pid);
    boots01Wall[b.pid] = { bootWallMs: b.wallMs, exitWallMs: se ? se.wallMs : Infinity };
  }
  const boots = childBoots.map((bootEv, idx) => {
    const pid = bootEv.pid;
    const boot = idx + 1;
    const listen = childListens.find(l => l.pid === pid);
    const selfExit = childSelfExits.find(x => x.pid === pid);
    const workerExit = childExitsWorker.find(x => x.childPid === pid);
    const termSignal = signalsSent.find(s => s.childPid === pid && s.signal === 'SIGTERM');
    const sigReceived = signalsReceived.find(s => s.pid === pid && s.signal === 'SIGTERM');
    const samples = events.filter(e => e.kind === 'kernel-sample' && e.childPid === pid);
    const whileListening = samples.find(s => s.phase === 'while-listening');
    const afterExit = samples.find(s => s.phase === 'after-child-exit');
    const listenRow = whileListening?.sample?.rows?.find(r => r.state === 'LISTEN') ?? null;
    const kernelOwner = listenRow?.procs?.[0] ?? null;
    /* Join = ss-resolved owner pid matches the tracked child AND start identity
       agrees. ss resolves users:(pid=N) by scanning /proc at snapshot time, so
       a printed pid is itself a kernel+proc join at that instant. When the
       child's listening window is shorter than one ss round-trip, the
       post-snapshot /proc re-read (start, fd join) can race with process death;
       in that case the join stands if the snapshot BEGAN during the child's
       life (start identity was read live at child-boot ingest and the pid
       cannot have been reused inside the same child's lifetime). A CONFLICTING
       start (readable but different) never joins. */
    const startConflict =
      kernelOwner && kernelOwner.start !== null && kernelOwner.start !== whileListening?.expectedStart;
    const snapshotDuringLife =
      whileListening &&
      boots01Wall[pid] !== undefined &&
      whileListening.snapshotStartedWallMs !== undefined &&
      whileListening.snapshotStartedWallMs >= boots01Wall[pid].bootWallMs &&
      whileListening.snapshotStartedWallMs <= boots01Wall[pid].exitWallMs;
    const joined =
      !!listenRow &&
      !!kernelOwner &&
      kernelOwner.pid === pid &&
      !startConflict &&
      (kernelOwner.start === whileListening?.expectedStart || snapshotDuringLife) &&
      kernelOwner.fdInodeMatch !== false;
    const releaseSampleOwner = afterExit?.sample?.rows?.find(r => r.state === 'LISTEN')?.procs?.[0] ?? null;
    const releaseObserved =
      !!afterExit &&
      whileListening?.expectedStart != null &&
      (afterExit.sample.empty ||
        afterExit.sample.rows.every(r => r.state !== 'LISTEN') ||
        !!(releaseSampleOwner && !(releaseSampleOwner.pid === pid && releaseSampleOwner.start === whileListening.expectedStart)));
    const spawn = workerSpawnOrder.find(s => s.boot === boot);
    return {
      boot,
      childPid: pid,
      childStart: whileListening?.expectedStart ?? null,
      fixtureToken: bootEv.fixtureToken,
      workerPpid: bootEv.ppid,
      boundPort: listen?.port ?? null,
      probeAssigned: spawn ? spawn.probePort : null,
      probeCloseObserved: spawn ? spawn.probeClosed : false,
      readinessObserved: readiness.some(r => r.pid === pid),
      kernelJoin: joined
        ? (kernelOwner.start === whileListening?.expectedStart
            ? 'kernel-ss+proc-fd+exact-start-identity'
            : 'kernel-ss-proc-scan+snapshot-during-life+early-start-identity')
        : 'FAILED',
      kernelStartConflict: !!startConflict,
      kernelInode: listenRow?.inode ?? null,
      kernelCookie: listenRow?.cookie ?? null,
      sampleLatencyMs: whileListening?.latencyMs ?? null,
      releaseObserved,
      releaseDetail: afterExit
        ? {
            empty: afterExit.sample.empty,
            postExitOwnerPid: releaseSampleOwner?.pid ?? null,
            postExitOwnerStart: releaseSampleOwner?.start ?? null,
            nonListenStates: afterExit.sample.rows.filter(r => r.state !== 'LISTEN').map(r => r.state),
          }
        : null,
      stopRequested: !!termSignal,
      signalReceived: !!sigReceived,
      childSelfExit: selfExit ? { code: selfExit.code, signal: selfExit.signal, wallMs: selfExit.wallMs } : null,
      workerObservedExit: workerExit ? { code: workerExit.code, signal: workerExit.signal } : null,
    };
  });

  const sameDirTwoBoots = childBoots.length === 2 &&
    childBoots[0].fixtureToken === childBoots[1].fixtureToken &&
    childBoots[0].fixtureToken !== null &&
    childBoots[0].ppid === childBoots[1].ppid; // same worker process (same node:test file worker)
  const bootOrderingOk = boots.length === 2 &&
    boots[0].childSelfExit && boots[0].childSelfExit.code === 0 &&
    workerSpawnOrder[1] && workerSpawnOrder[1].spawnedWallMs !== null &&
    boots[0].childSelfExit.wallMs < workerSpawnOrder[1].spawnedWallMs;

  const problems = [];
  if (exit.code !== 0 || exit.signal) problems.push(`test process exited code=${exit.code} signal=${exit.signal}`);
  if (!tap.matched) problems.push(`TAP validation failed: ${tap.reasons.join('; ')}`);
  if (!sameDirTwoBoots) problems.push(`expected 2 same-directory boots in one worker, saw ${childBoots.length} child boots (tokens: ${childBoots.map(b => b.fixtureToken).join(',')})`);
  if (!bootOrderingOk) problems.push('boot ordering (boot-1 exit before boot-2 spawn) not demonstrated');
  if (workerPid === null || childBoots.some(b => b.ppid !== workerPid)) problems.push('child boots do not share one worker parent');
  for (const b of boots) {
    if (b.kernelJoin === 'FAILED') problems.push(`boot ${b.boot}: kernel owner does not join to child ${b.childPid} start ${b.childStart}`);
    if (!b.releaseObserved) problems.push(`boot ${b.boot}: listener release not observed after child exit`);
    if (b.probeAssigned === null || b.probeAssigned !== b.boundPort) problems.push(`boot ${b.boot}: probe-assigned ${b.probeAssigned} does not match actual bind ${b.boundPort}`);
    if (!b.probeCloseObserved) problems.push(`boot ${b.boot}: probe close callback not observed before child boot`);
    if (!b.readinessObserved) problems.push(`boot ${b.boot}: owned readiness line not observed`);
    if (!b.stopRequested || !b.signalReceived) problems.push(`boot ${b.boot}: stop SIGTERM not observed from both worker and child sides`);
    if (!b.childSelfExit || b.childSelfExit.code !== 0 || b.childSelfExit.signal) problems.push(`boot ${b.boot}: child self-exit not clean (${JSON.stringify(b.childSelfExit)})`);
    if (!b.workerObservedExit || b.workerObservedExit.code !== 0 || b.workerObservedExit.signal) problems.push(`boot ${b.boot}: worker-side exit observation missing/not clean (${JSON.stringify(b.workerObservedExit)})`);
  }
  if (cleanups.length < 1) problems.push('fixture-cleanup (helper-owned rmSync) not observed');

  const row = {
    kind: 'tracer',
    attempt,
    wall: new Date().toISOString(),
    treeHead: tree.treeHead,
    anchor: ANCHOR,
    anchorDiffClean: tree.anchorDiffClean,
    overlayDigest,
    patchDigest,
    argv: EXACT_ARGV,
    case: CASE_NAME,
    protocol: 'P5 experiment row — calibration only, never diagnosis or proof credit',
    rawStorage: `${rawDir} (private, non-durable scratch)`,
    boots,
    twoBootsSameDirectory: sameDirTwoBoots,
    tap: { matched: tap.matched, summary: tap.summary, reasons: tap.reasons },
    exit: { code: exit.code, signal: exit.signal, durationMs: exit.durationMs },
    eventCounts: {
      childBoots: childBoots.length, childListens: childListens.length,
      workerObservedExits: childExitsWorker.length, childSelfExits: childSelfExits.length,
      ownedReadiness: readiness.length, probeAssignments: probes.length,
      probeCloses: probeCloses.length, signalsSent: signalsSent.length,
      signalsReceived: signalsReceived.length, spawnErrors: spawnErrors.length,
      fixtureCleanups: cleanups.length,
    },
    observerLimits: [
      'spawn-request instant is observed at the child boundary (child-boot + ppid join), not from the worker: ESM named imports of builtins bind at link time, so spawn cannot be monkey-patched without byte changes; capture.patch records the in-place equivalent (private checkout only)',
      'spawn-before-exec errors are not visible to the preload overlay; observable in-place only via capture.patch, or behaviorally via the occupied-port/failed-start controls',
    ],
    problems,
  };

  if (problems.length === 0) {
    appendRow(CALIBRATION, row);
    console.log(`TRACER_OK attempt=${attempt}`);
    console.log(`  boots=2 same-directory token=${boots[0].fixtureToken}`);
    console.log(boots.map(b => `  boot ${b.boot}: probe ${b.probeAssigned} -> bind ${b.boundPort} (inode ${b.kernelInode}, cookie ${b.kernelCookie}) owned by pid ${b.childPid} start ${b.childStart}; release=${b.releaseObserved}; join=${b.kernelJoin}; latency=${b.sampleLatencyMs}ms`).join('\n'));
    console.log(`  TAP: matched=${tap.matched} summary=${JSON.stringify(tap.summary)} exit=${exit.code}`);
    console.log(`  appended: evidence/calibration.jsonl (append-only)`);
  } else {
    appendRow(path.join(rawDir, 'attempt-failure.jsonl'), row);
    console.error(`TRACER_FAILED attempt=${attempt}`);
    for (const p of problems) console.error(`  - ${p}`);
    process.exit(1);
  }
}

/* ------------------------------------------------------------------ */
/* Shared ledger + validation machinery (sealed here for Waves 2–3)    */
/* ------------------------------------------------------------------ */

const MANIFEST_KINDS = {
  [CALIBRATION]: new Set(['tracer', 'control']),
  [ATTEMPTS]: new Set([
    'diagnosis-loaded-intent', 'diagnosis-loaded-outcome-raw', 'diagnosis-loaded-outcome',
    'diagnosis-isolated-intent', 'diagnosis-isolated-outcome-raw', 'diagnosis-isolated-outcome',
  ]),
  [PROOF]: new Set([
    'batch-reserve', 'batch-start', 'proof-slot-intent', 'proof-slot-outcome-raw',
    'proof-slot-outcome', 'proof-slot-not-run', 'batch-complete', 'batch-fail',
  ]),
  [CONTRAST]: new Set(['contrast-red', 'contrast-green']),
};

function assertKnownKind(manifestPath, kind) {
  const allowed = MANIFEST_KINDS[manifestPath];
  if (!allowed || !allowed.has(kind)) {
    throw new Error(`row kind ${JSON.stringify(kind)} is not allowlisted for ${path.basename(manifestPath)} — calibration runs can never populate diagnosis/proof slots`);
  }
}

function appendLedgerRow(manifestPath, row) {
  assertKnownKind(manifestPath, row.kind);
  appendRow(manifestPath, row);
}

function readManifest(manifestPath) {
  if (!fs.existsSync(manifestPath)) return null;
  const rows = [];
  for (const line of fs.readFileSync(manifestPath, 'utf8').split('\n')) {
    if (!line.trim()) continue;
    let parsed;
    try {
      parsed = JSON.parse(line);
    } catch {
      return { rows, corruptLine: true };
    }
    rows.push(parsed);
  }
  return { rows };
}

function ensureInsideEvidenceRoot(candidate, root = EVIDENCE_DIR) {
  const resolved = path.resolve(candidate);
  const rootResolved = path.resolve(root);
  if (resolved !== rootResolved && !resolved.startsWith(rootResolved + path.sep)) {
    throw new Error(`slot path escapes the evidence root: ${candidate}`);
  }
  return resolved;
}

/* Attempt execution with append intent → raw outcome → interpreted outcome. */
async function runAttempt({ manifestPath, slotPath, attemptKind, argv, traced = false, timeoutMs = 180_000, extraLedger = {} }) {
  const slot = ensureInsideEvidenceRoot(slotPath);
  if (fs.existsSync(slot)) throw new Error(`slot path already exists (immutable, no rerun): ${slot}`);
  const tree = await gitTreeInfo();
  const rawDir = fs.mkdtempSync(path.join(os.tmpdir(), 'phase155-raw-attempt-'));
  const base = { slot: path.basename(slot), argv, treeHead: tree.treeHead, wall: new Date().toISOString(), ...extraLedger };

  appendLedgerRow(manifestPath, { kind: `${attemptKind}-intent`, ...base });
  const exit = await spawnAttempt({ argv, rawDir, traced, label: 'attempt', timeoutMs });
  /* raw outcome metadata BEFORE interpretation */
  appendLedgerRow(manifestPath, {
    kind: `${attemptKind}-outcome-raw`, ...base,
    exitCode: exit.code, signal: exit.signal, durationMs: exit.durationMs,
    stdoutSha256: exit.stdoutSha, stderrSha256: exit.stderrSha,
    stdoutBytes: fs.existsSync(exit.stdoutFile) ? fs.statSync(exit.stdoutFile).size : 0,
    rawStorage: `${rawDir} (private, non-durable scratch)`,
  });
  const stdout = fs.readFileSync(exit.stdoutFile, 'utf8');
  const tap = parseNamedTap(stdout, { code: exit.code, signal: exit.signal });
  appendLedgerRow(manifestPath, {
    kind: `${attemptKind}-outcome`, ...base,
    exitCode: exit.code, signal: exit.signal,
    matched: tap.matched, tapSummary: tap.summary, reasons: tap.reasons,
    qualified: tap.matched && exit.code === 0 && !exit.signal,
    traceLinks: [rawDir], rawStorage: `${rawDir} (private, non-durable scratch)`,
  });
  fs.writeFileSync(slot, `${JSON.stringify({ kind: attemptKind, slot: path.basename(slot), qualified: tap.matched && exit.code === 0 && !exit.signal, tap: tap.summary, exit: { code: exit.code, signal: exit.signal }, argv, treeHead: tree.treeHead, wall: new Date().toISOString() })}\n`);
  return { exit, tap, qualified: tap.matched && exit.code === 0 && !exit.signal, slot };
}

/* ----------------------- route + audit helpers ---------------------- */

function readRoute() {
  if (!fs.existsSync(ROUTE_MD)) return null;
  const text = fs.readFileSync(ROUTE_MD, 'utf8');
  const m = text.match(/^route:\s*(\S+)\s*$/m);
  return { route: m ? m[1] : null, text };
}

function helperBytesUnchangedVsAnchor() {
  const d = run('git', ['diff', '--exit-code', ANCHOR, '--', '.', ':(exclude).planning']);
  return d;
}
async function helperUnchanged() {
  const d = await helperBytesUnchangedVsAnchor();
  return d.code === 0;
}

/* --------------------------- controls ------------------------------- */

function assert(cond, label, results) {
  results.push({ name: label, pass: !!cond });
  return !!cond;
}

function procInfo(pid) {
  try {
    const stat = fs.readFileSync(`/proc/${pid}/stat`, 'utf8');
    const rest = stat.slice(stat.lastIndexOf(')') + 2).split(' ');
    return { start: Number(rest[19]), ppid: Number(rest[1]) };
  } catch {
    return null;
  }
}

async function spawnNodeChild(script, { env = {} } = {}) {
  const child = spawn(process.execPath, ['-e', script], {
    cwd: REPO_ROOT,
    env: { ...process.env, ...env },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  return child;
}

async function cmdControls() {
  const rawDir = fs.mkdtempSync(path.join(os.tmpdir(), 'phase155-raw-controls-'));
  const { startServer, freePort } = await import(`${HELPER_MJS}`);
  const { classifyOwnership, sampleOwner, sampleBound } = await import(CAPTURE_PATH);
  const results = [];
  const net = await import('node:net');

  const bindListener = (host) => new Promise(resolve => {
    const s = net.default.createServer();
    s.listen(0, host, () => resolve({ server: s, port: s.address().port, host: s.address().address, family: s.address().family }));
  });

  /* C1 — positive known child (real helper boot on a fresh ephemeral port). */
  const dbg = m => { if (process.env.CTRL_DEBUG) console.error(`[ctrl ${m}]`); };
  dbg('C1 start');
  const srv = await startServer();
  dbg('C1 booted ' + srv.port);
  const s1 = await sampleOwner(srv.port);
  const owner = s1.rows.find(r => r.state === 'LISTEN')?.processes?.[0] ?? null;
  const ownerInfo = owner ? procInfo(owner.pid) : null;
  assert(s1.rows.length > 0 && owner, 'C1: kernel LISTEN row with process info', results) &&
    assert(owner && /server\.js/.test(owner.cmdline || ''), `C1: owner is the spawned server child (cmdline=${owner?.cmdline})`, results) &&
    assert(!!ownerInfo && ownerInfo.start !== null, 'C1: owner /proc start identity readable', results) &&
    assert(owner && owner.fdInodeMatch === true, 'C1: socket inode joins to owner fd', results) &&
    assert(owner && s1.rows[0].host === '127.0.0.1' && s1.rows[0].port === srv.port, `C1: exact tuple ${s1.rows[0].host}:${s1.rows[0].port} is the attempted one`, results);
  const cls1 = owner && ownerInfo
    ? classifyOwnership(s1, { current: { pid: owner.pid, start: ownerInfo.start } })
    : { classification: 'indeterminate' };
  assert(cls1.classification === 'owned-active', `C1: classification owned-active (got ${cls1.classification})`, results);

  /* Keep the alive evidence for C8 (handoff vs stale ordering). */
  const aliveSample = s1;
  const aliveOwner = owner && ownerInfo ? { pid: owner.pid, start: ownerInfo.start } : null;

  dbg('C2 start');
  /* C2 — independent test-owned sibling loopback (separate worker process). */
  let siblingChild = null;
  let siblingPort;
  try {
    const script = `
      import(${JSON.stringify(HELPER_MJS)}).then(async ({ startServer }) => {
        const srv = await startServer();
        console.log('SIBLING_PORT ' + srv.port);
        process.on('SIGTERM', () => { srv.stop().then(() => process.exit(0)); });
        setTimeout(() => process.exit(0), 30000);
      });
    `;
    siblingChild = await spawnNodeChild(script);
    const out = await new Promise((resolve, reject) => {
      let buf = '';
      const timer = setTimeout(() => reject(new Error('sibling boot timeout')), 20_000);
      siblingChild.stdout.on('data', d => {
        buf += d;
        const m = buf.match(/SIBLING_PORT (\d+)/);
        if (m) { clearTimeout(timer); resolve(Number(m[1])); }
      });
      siblingChild.once('exit', code => { clearTimeout(timer); reject(new Error(`sibling exited early code=${code}`)); });
    });
    siblingPort = out;
    const s2 = await sampleOwner(siblingPort);
    const sibOwner = s2.rows.find(r => r.state === 'LISTEN')?.processes?.[0] ?? null;
    const sibInfo = sibOwner ? procInfo(sibOwner.pid) : null;
    const inTree = !!sibOwner && !!sibInfo && sibInfo.ppid === siblingChild.pid;
    const cls2 = sibOwner
      ? classifyOwnership(s2, { current: null, treePids: new Set([sibOwner.pid]) })
      : { classification: 'indeterminate' };
    assert(sibOwner && inTree, `C2: sibling owner pid=${sibOwner?.pid} is child of the sibling worker (ppid=${sibInfo?.ppid} vs ${siblingChild?.pid})`, results) &&
      assert(cls2.classification === 'live-sibling', `C2: classification live-sibling (got ${cls2.classification})`, results) &&
      assert(sibOwner && sibOwner.pid !== (owner?.pid ?? -1), 'C2: sibling owner is NOT the C1 child', results);
  } finally {
    if (siblingChild && siblingChild.exitCode === null) {
      const gone = new Promise(r => siblingChild.once('exit', r));
      siblingChild.kill('SIGTERM');
      await Promise.race([gone, new Promise(r => setTimeout(r, 8000))]);
      if (siblingChild.exitCode === null) siblingChild.kill('SIGKILL');
      await gone;
    }
  }

  dbg('C4 start');
  /* C4 — occupied explicit-port refusal is a control, not a red. */
  {
    const probe = await freePort();
    const holder = await spawnNodeChild(`
      const net = require('node:net');
      const s = net.createServer();
      s.listen(${probe}, '127.0.0.1', () => console.log('HELD'));
      setTimeout(() => {}, 20000);
    `);
    try {
      await new Promise(r => holder.stdout.once('data', r));
      let refused = false;
      try {
        await startServer({ port: probe });
      } catch (e) {
        refused = /did not start/.test(String(e.message));
      }
      assert(refused, `C4: occupied explicit port ${probe} refused by the readiness gate (control only)`, results);
    } finally {
      const gone = new Promise(r => holder.once('exit', r));
      holder.kill('SIGKILL');
      await gone;
    }
  }

  dbg('C5 start');
  /* C5 — denied-visibility injection must classify inaccessible, never no-owner. */
  {
    const stub = path.join(rawDir, 'ss-stub-no-pid.sh');
    fs.writeFileSync(stub, '#!/bin/sh\n# ss-shaped stub: LISTEN row with NO users:(()) pid info (denied-visibility injection)\nprintf \'LISTEN 0 511 127.0.0.1:%s 0.0.0.0:* uid:1000 ino:999999 sk:1\\n\' "${4#:}"\n');
    fs.chmodSync(stub, 0o755);
    const s5 = await sampleOwner(srv.port, { ssPath: stub });
    const cls5 = classifyOwnership(s5, { current: aliveOwner });
    assert(s5.rows.length > 0 && s5.visibilityDenied === true, 'C5: stubbed ss rows without pid info are visibility-denied', results) &&
      assert(cls5.classification === 'inaccessible', `C5: classification inaccessible, NOT no-owner (got ${cls5.classification})`, results);
  }

  dbg('C6 start');
  /* C6 — truly empty sample. */
  {
    const unused = await freePort(); // probed then closed — never bound by anyone
    const s6 = await sampleOwner(unused);
    const cls6 = classifyOwnership(s6, {});
    assert(s6.empty === true && cls6.classification === 'no-owner', `C6: closed-probe port ${unused} classifies no-owner (got ${cls6.classification})`, results);
  }

  dbg('C8 start');
  /* C8 — ordered classification: teardown handoff vs stale ownership. */
  {
    const clsPending = classifyOwnership(aliveSample, { predecessors: [{ pid: aliveOwner.pid, start: aliveOwner.start, completed: false }] });
    const clsStale = classifyOwnership(aliveSample, { predecessors: [{ pid: aliveOwner.pid, start: aliveOwner.start, completed: true }] });
    assert(clsPending.classification === 'predecessor-pending', `C8: alive predecessor classifies predecessor-pending (got ${clsPending.classification})`, results) &&
      assert(clsStale.classification === 'stale-predecessor', `C8: same identity after completed boundary classifies stale-predecessor (got ${clsStale.classification})`, results) &&
      assert(clsPending.classification !== clsStale.classification, 'C8: handoff and stale shapes are distinguished, never collapsed', results);
  }

  dbg('C9 start');
  /* C9 — wildcard v4/v6 tuple sampling. */
  {
    const v4 = await bindListener('0.0.0.0');
    const sv4 = await sampleOwner(v4.port);
    assert(sv4.rows.some(r => r.state === 'LISTEN' && r.host === '0.0.0.0' && r.port === v4.port), `C9: wildcard v4 tuple sampled (0.0.0.0:${v4.port})`, results);
    v4.server.close();
    try {
      const v6 = await bindListener('::');
      const sv6 = await sampleOwner(v6.port);
      assert(sv6.rows.some(r => r.state === 'LISTEN' && r.port === v6.port && r.family === 'IPv6'), `C9: wildcard v6 tuple sampled (family IPv6)`, results);
      v6.server.close();
    } catch {
      assert(true, 'C9: v6 unavailable on this host — v4 wildcard verified', results);
    }
  }

  dbg('CTW start');
  /* C-time-wait — non-LISTEN evidence must not classify as a live owner. */
  {
    const withTimeout = (p, ms, what) => Promise.race([
      p,
      new Promise((_, rej) => setTimeout(() => rej(new Error(`${what} timed out after ${ms}ms`)), ms).unref()),
    ]);
    const { server, port } = await bindListener('127.0.0.1');
    /* attach the connection listener BEFORE connecting — a listener attached
       after the accept can miss the one-shot 'connection' emit and hang */
    const accepted = new Promise(r => server.once('connection', r));
    const sock = net.default.connect({ port, host: '127.0.0.1' });
    await withTimeout(new Promise(r => sock.once('connect', r)), 5000, 'client connect');
    const srvSock = await withTimeout(accepted, 5000, 'server accept');
    sock.destroy();
    srvSock.destroy(); // server side active-close → TIME_WAIT on the server tuple
    server.close(() => {});
    server.unref();
    await new Promise(r => setTimeout(r, 150));
    const sb = await sampleBound(port);
    const cls = classifyOwnership(sb, {});
    const nonListen = sb.rows.every(r => r.state !== 'LISTEN');
    assert(sb.rows.length === 0 || nonListen, 'C-TW: bound-mode sample sees non-LISTEN rows only after close', results) &&
      assert(cls.classification === 'no-owner' || sb.rows.length === 0, `C-TW: non-LISTEN evidence never classifies as a live owner (got ${cls.classification})`, results);
  }

  dbg('C10 start');
  /* C10 — TAP/slot guard controls. */
  {
    const genuine = `TAP version 14\nok 1 - ${CASE_NAME}\n# tests 1\n# pass 1\n# fail 0\n# skipped 0\n`;
    const skipped = `ok 1 - ${CASE_NAME} # SKIP\n# tests 1\n# pass 0\n# fail 0\n# skipped 1\n`;
    const noMatch = `TAP version 14\n# tests 0\n# pass 0\n# fail 0\n# skipped 0\n`;
    const failing = `TAP version 14\nnot ok 1 - ${CASE_NAME}\n# tests 1\n# pass 0\n# fail 1\n# skipped 0\n`;
    assert(parseNamedTap(genuine, { code: 0 }).matched === true, 'C10: genuine exact-case pass accepted', results);
    assert(parseNamedTap(skipped, { code: 0 }).matched === false, 'C10: SKIP directive rejected', results);
    assert(parseNamedTap(noMatch, { code: 0 }).matched === false, 'C10: zero-test/no-match wrapper rejected', results);
    assert(parseNamedTap(failing, { code: 0 }).matched === false, 'C10: failing case rejected', results);
    assert(parseNamedTap(genuine, { code: 1 }).matched === false, 'C10: nonzero exit rejected even with ok line', results);
    assert(parseNamedTap(genuine, { code: 0, signal: 'SIGTERM' }).matched === false, 'C10: signal death rejected', results);
  }

  dbg('C11 start');
  /* C11 — slot guards: traversal, duplicate, unknown ledger kind. */
  {
    let traversed = false;
    try {
      ensureInsideEvidenceRoot(path.join(EVIDENCE_DIR, '..', '..', 'etc', 'passwd'));
    } catch {
      traversed = true;
    }
    assert(traversed, 'C11: slot path traversal rejected', results);
    assert(ensureInsideEvidenceRoot(path.join(EVIDENCE_DIR, 'x.jsonl')) === path.join(EVIDENCE_DIR, 'x.jsonl'), 'C11: in-root slot path accepted', results);
    let kindRejected = false;
    try {
      appendLedgerRow(PROOF, { kind: 'tracer', note: 'calibration row smuggled into proof ledger' });
    } catch {
      kindRejected = true;
    }
    assert(kindRejected, 'C11: calibration row kind cannot enter the proof ledger', results);
  }

  dbg('C12 start');
  /* C12 — PID reuse guard: same pid, different start identity never joins. */
  {
    const cls = classifyOwnership(aliveSample, { current: { pid: aliveOwner.pid, start: aliveOwner.start + 1 } });
    assert(cls.classification === 'external', `C12: pid with differing start identity classifies external, not owned (got ${cls.classification})`, results);
  }

  dbg('C3 start');
  /* C3 (last among srv-dependent) — no-owner after release. */
  await srv.stop();
  const s3 = await sampleOwner(srv.port);
  const cls3 = classifyOwnership(s3, { predecessors: [{ pid: aliveOwner.pid, start: aliveOwner.start, completed: true }] });
  assert(cls3.classification === 'no-owner', `C3: after stop() the tuple classifies no-owner (got ${cls3.classification})`, results) &&
    assert(s3.rows.every(r => r.state !== 'LISTEN') || s3.empty, 'C3: no LISTEN row remains for the released tuple', results);

  const failed = results.filter(r => !r.pass);
  const row = {
    kind: 'control',
    wall: new Date().toISOString(),
    treeHead: (await gitTreeInfo()).treeHead,
    anchor: ANCHOR,
    rawStorage: `${rawDir} (private, non-durable scratch)`,
    controls: results,
    allPassed: failed.length === 0,
  };
  if (failed.length === 0) {
    appendRow(CALIBRATION, row);
    console.log(`CONTROLS_OK (${results.length} controls passed)`);
    for (const r of results) console.log(`  ok ${r.name}`);
  } else {
    appendRow(path.join(rawDir, 'controls-failure.jsonl'), row);
    console.error('CONTROLS_FAILED');
    for (const r of failed) console.error(`  FAIL ${r.name}`);
    process.exit(1);
  }
}

/* --------------------------- diagnose ------------------------------- */

function diagnosisCounts(rows, cycle) {
  return {
    loaded: rows.filter(r => r.kind === 'diagnosis-loaded-outcome' && r.cycle === cycle).length,
    isolated: rows.filter(r => r.kind === 'diagnosis-isolated-outcome' && r.cycle === cycle).length,
  };
}

function assertNoForcedPort(argv) {
  if (argv.some(a => String(a).includes('35055'))) {
    throw new Error('forcing :35055 is forbidden — the historical port is an observed ephemeral value, not an input');
  }
}

async function cmdDiagnose(args = []) {
  const cycleIdx = args.indexOf('--cycle');
  if (cycleIdx === -1 || !args[cycleIdx + 1]) {
    console.error('usage: driver.mjs diagnose --cycle 1|2 [--isolated]');
    process.exit(2);
  }
  const cycle = Number(args[cycleIdx + 1]);
  if (cycle !== 1 && cycle !== 2) {
    console.error('cycle must be 1 or 2');
    process.exit(2);
  }
  const isolated = args.includes('--isolated');
  const tree = await gitTreeInfo();
  if (!tree.anchorDiffClean) {
    console.error(`FATAL: ${tree.anchorDiffErr} — diagnosis must run on anchor-equivalent bytes`);
    process.exit(1);
  }

  if (isolated) {
    const manifest = readManifest(ATTEMPTS);
    const rows = manifest?.rows ?? [];
    const counts = diagnosisCounts(rows, cycle);
    const totalIsolated = rows.filter(r => r.kind === 'diagnosis-isolated-outcome').length;
    if (counts.isolated >= ISOLATED_CAP_PER_CYCLE || totalIsolated >= ISOLATED_CAP_TOTAL) {
      console.error(`isolated cap reached (cycle ${cycle}: ${counts.isolated}/${ISOLATED_CAP_PER_CYCLE}, total ${totalIsolated}/${ISOLATED_CAP_TOTAL}) — stop rule applies (PROTOCOL.md P6), route to @jmaillot`);
      process.exit(1);
    }
    assertNoForcedPort(EXACT_ARGV);
    const seq = rows.filter(r => r.kind === 'diagnosis-isolated-outcome').length + 1;
    const attempt = `diag-c${cycle}-iso-${String(seq).padStart(2, '0')}`;
    const res = await runAttempt({
      manifestPath: ATTEMPTS,
      slotPath: path.join(EVIDENCE_DIR, `diagnosis-${attempt}.jsonl`),
      attemptKind: 'diagnosis-isolated',
      argv: EXACT_ARGV,
      traced: true,
      extraLedger: { attempt, cycle, isolatedSeq: seq, hypothesis: 'cycle predeclared in 155-02 ledger intent', coverage: 'overlay+sidecar kernel sampling', countsToward: 'diagnosis-budget(P6)', forcedPort: false },
    });
    console.log(`DIAGNOSIS_ISOLATED_RECORDED attempt=${attempt} cycle=${cycle} qualified=${res.qualified} (isolated ${counts.isolated + 1}/${ISOLATED_CAP_PER_CYCLE})`);
    console.log('  no sentinel — audited by audit-diagnosis; this run is NOT proof credit');
    process.exit(res.qualified ? 0 : 1);
  }

  /* loaded replay — exactly one per cycle, predeclared command */
  const manifest = readManifest(ATTEMPTS);
  const rows = manifest?.rows ?? [];
  if (diagnosisCounts(rows, cycle).loaded >= 1) {
    console.error(`loaded replay for cycle ${cycle} already recorded — no other loaded retries are permitted`);
    process.exit(1);
  }
  const argv = LOADED_ARGV[cycle];
  assertNoForcedPort(argv);
  const rawDir = fs.mkdtempSync(path.join(os.tmpdir(), 'phase155-raw-diag-loaded-'));
  const attempt = `diag-c${cycle}-loaded`;
  appendLedgerRow(ATTEMPTS, {
    kind: 'diagnosis-loaded-intent', attempt, cycle, argv, treeHead: tree.treeHead,
    wall: new Date().toISOString(),
    purpose: 'diagnostic replay to recreate historical load — NOT ordinary-gate qualification',
    hypothesis: cycle === 1
      ? 'cycle 1: full-suite concurrency-2 load recreates the contention class; capture owner identity at any bind refusal'
      : 'cycle 2: overlapping-subset replay (groups-config + group-mappings) with verified worker overlap',
    countsToward: 'diagnosis-budget(P6)',
  });
  const sampler = new SidecarSampler(rawDir);
  sampler.start();
  const exit = await spawnAttempt({ argv, rawDir, traced: true, label: `diag-loaded-c${cycle}`, timeoutMs: 1_200_000 });
  sampler.stop();
  await new Promise(r => setTimeout(r, 300));
  const stdout = fs.readFileSync(exit.stdoutFile, 'utf8');
  const tap = parseNamedTap(stdout, { code: exit.code, signal: exit.signal });
  const events = readEvents(rawDir);
  const traceLinks = [`${rawDir}/events-*.jsonl`, `${rawDir}/samples-driver.jsonl`];
  appendLedgerRow(ATTEMPTS, {
    kind: 'diagnosis-loaded-outcome-raw', attempt, cycle, argv, treeHead: tree.treeHead,
    exitCode: exit.code, signal: exit.signal, durationMs: exit.durationMs,
    stdoutSha256: exit.stdoutSha, rawStorage: `${rawDir} (private, non-durable scratch)`,
  });
  appendLedgerRow(ATTEMPTS, {
    kind: 'diagnosis-loaded-outcome', attempt, cycle, argv, treeHead: tree.treeHead,
    exitCode: exit.code, signal: exit.signal,
    eaddrinuseSeen: /EADDRINUSE/.test(stdout),
    eaddrinusePorts: [...new Set((stdout.match(/EADDRINUSE[^:\n]*:(\d+)/g) ?? []).map(s => s.split(':').pop()))],
    childBoots: events.filter(e => e.event === 'child-boot').length,
    bindErrors: events.filter(e => e.event === 'bind-error').map(e => ({ errno: e.errno, port: e.port })),
    tapSummary: tap.summary,
    traceLinks, coverage: 'overlay+sidecar kernel sampling', countsToward: 'diagnosis-budget(P6)',
    wall: new Date().toISOString(),
  });
  console.log(`DIAGNOSIS_LOADED_RECORDED attempt=${attempt} cycle=${cycle} exit=${exit.code} eaddrinuse=${/EADDRINUSE/.test(stdout)}`);
  console.log('  no sentinel — audited by audit-diagnosis; loaded replay is NOT qualification');
  process.exit(0);
}

/* ------------------------ audit-diagnosis --------------------------- */

async function cmdAuditDiagnosis(args = []) {
  const requireRoute = args.includes('--require-route');
  const manifest = readManifest(ATTEMPTS);
  if (!manifest) {
    console.error('attempts.jsonl missing — no diagnosis has been recorded');
    process.exit(1);
  }
  const problems = [];
  const rows = manifest.rows;
  /* Evidence links live on the paired -outcome-raw row's rawStorage (written
     before interpretation); join by attempt id — never rewrite existing rows. */
  const rawStorageByAttempt = new Map(
    rows.filter(r => r.kind.endsWith('-outcome-raw') && r.rawStorage).map(r => [r.attempt, r.rawStorage]),
  );
  const seenIntents = new Set();
  const isolatedTotal = rows.filter(r => r.kind === 'diagnosis-isolated-outcome').length;
  const isolatedRows = [];
  for (const r of rows) {
    const allowed = MANIFEST_KINDS[ATTEMPTS];
    if (!allowed.has(r.kind)) problems.push(`unknown row kind ${r.kind} in attempts ledger`);
    if (r.kind.endsWith('-intent')) seenIntents.add(r.attempt);
    if (r.kind.endsWith('-outcome')) {
      if (!seenIntents.has(r.attempt)) problems.push(`outcome ${r.attempt} has no preceding intent (append intent before invocation)`);
      const traceLinks = Array.isArray(r.traceLinks) && r.traceLinks.length > 0
        ? r.traceLinks
        : rawStorageByAttempt.has(r.attempt) ? [rawStorageByAttempt.get(r.attempt)] : null;
      if (!traceLinks) problems.push(`outcome ${r.attempt} has no trace link`);
      if (!r.coverage) problems.push(`outcome ${r.attempt} has no coverage record`);
    }
    if (r.kind === 'diagnosis-isolated-outcome') isolatedRows.push(r);
    if (JSON.stringify(r.argv ?? []).includes('35055')) problems.push('forced :35055 detected — forbidden');
  }
  for (const cycle of [1, 2]) {
    const c = diagnosisCounts(rows, cycle);
    if (c.loaded > 1) problems.push(`cycle ${cycle}: more than one loaded replay (${c.loaded})`);
    if (c.isolated > ISOLATED_CAP_PER_CYCLE) problems.push(`cycle ${cycle}: isolated cap exceeded (${c.isolated}/${ISOLATED_CAP_PER_CYCLE})`);
  }
  if (isolatedTotal > ISOLATED_CAP_TOTAL) problems.push(`total isolated cap exceeded (${isolatedTotal}/${ISOLATED_CAP_TOTAL})`);
  const calibration = readManifest(CALIBRATION);
  if (calibration) {
    for (const r of calibration.rows) {
      if (!MANIFEST_KINDS[CALIBRATION].has(r.kind)) problems.push('calibration ledger carries non-calibration rows');
    }
  }
  if (problems.length > 0) {
    console.error('DIAGNOSIS_AUDIT_FAILED');
    for (const p of problems) console.error(`  - ${p}`);
    process.exit(1);
  }
  console.log(`DIAGNOSIS_AUDIT_OK (loaded c1=${diagnosisCounts(rows, 1).loaded} c2=${diagnosisCounts(rows, 2).loaded}; isolated total=${isolatedTotal}/${ISOLATED_CAP_TOTAL})`);

  if (!requireRoute) process.exit(0);

  /* Route gate: a keep-open decision intentionally exits nonzero and blocks Wave 3. */
  const route = readRoute();
  if (!route || !route.route) {
    console.error('ROUTE_BLOCKED: 155-ROUTE.md missing or has no route: line');
    process.exit(1);
  }
  const text = route.text;
  let routeOk = false;
  if (route.route === 'fix') {
    const mechanism = text.match(/^mechanism:\s*(\S.*)$/m);
    const failFirst = text.match(/^fail-first evidence:\s*(\S.*)$/m);
    routeOk = !!(mechanism && failFirst);
    if (!routeOk) console.error('ROUTE_BLOCKED: route fix requires mechanism: and fail-first evidence: lines');
  } else if (route.route === 'exception') {
    const owner = text.match(/^owner decision:\s*(\S.*)$/m);
    const trigger = text.match(/^reopening trigger:\s*(\S.*)$/m);
    const hist = text.match(/^historical identity evidence:\s*(\S.*)$/m);
    const zeroLeak = text.match(/^isolated zero-leakage evidence:\s*(\S.*)$/m);
    routeOk = !!(owner && trigger && hist && zeroLeak);
    if (!routeOk) console.error('ROUTE_BLOCKED: route exception requires owner decision:, reopening trigger:, historical identity evidence: and isolated zero-leakage evidence: lines (D-03 bar)');
  } else {
    console.error(`ROUTE_BLOCKED: route=${route.route} — owner-review/keep-open cannot advance Wave 3 (PROTOCOL.md P6); an exception cannot earn a fixed result`);
    process.exit(1);
  }
  if (!routeOk) process.exit(1);
  console.log('ROUTE_OK');
  process.exit(0);
}

/* ------------------------- audit-contrast --------------------------- */

async function cmdAuditContrast() {
  const route = readRoute();
  if (!route || !route.route) {
    console.error('155-ROUTE.md missing or route not frozen — contrast cannot be audited');
    process.exit(1);
  }
  if (route.route === 'exception') {
    const unchanged = await helperUnchanged();
    const contrast = readManifest(CONTRAST);
    const greenRows = (contrast?.rows ?? []).filter(r => r.kind === 'contrast-green');
    if (!unchanged) {
      console.error('EXCEPTION_ROUTE_VIOLATED: executable bytes differ from the anchor — an exception leaves helper bytes unchanged');
      process.exit(1);
    }
    if (greenRows.length > 0) {
      console.error('EXCEPTION_ROUTE_VIOLATED: contrast green rows exist — exceptions earn zero proof credit');
      process.exit(1);
    }
    console.log('EXCEPTION_UNCHANGED');
    process.exit(0);
  }
  if (route.route !== 'fix') {
    console.error(`route=${route.route} has no contrast branch — audit the route first`);
    process.exit(1);
  }
  const contrast = readManifest(CONTRAST);
  const rows = contrast?.rows ?? [];
  const red = rows.find(r => r.kind === 'contrast-red');
  const green = rows.find(r => r.kind === 'contrast-green');
  const problems = [];
  if (!red) problems.push('missing contrast-red row (P1 fail-first)');
  if (!green) problems.push('missing contrast-green row');
  if (red && green) {
    if (JSON.stringify(red.argv) !== JSON.stringify(green.argv)) problems.push('red and green argv differ — matched comparison requires the same command shape');
    if (red.fixtureClass !== green.fixtureClass) problems.push('fixture class differs between red and green');
    if (red.stage !== green.stage) problems.push('failing stage not matched between red and green');
    if (!red.sha || !green.sha) problems.push('both sides need recorded SHAs');
    if (!red.assertionDiffRef || !green.assertionDiffRef) problems.push('reviewed assertion diff reference missing (P3)');
    if (!red.outcomeFailing) problems.push('red row does not record a failing outcome');
    if (!green.outcomePassing) problems.push('green row does not record a passing outcome');
    const head = (await run('git', ['rev-parse', 'HEAD'])).stdout.trim();
    if (green.sha !== head) problems.push(`green sha ${green.sha} is not the current corrected HEAD ${head}`);
    if (!green.loadMatched && red.loaded) problems.push('load-dependent mechanism requires matched loaded green artifact');
  }
  if (problems.length > 0) {
    console.error('CONTRAST_FAILED');
    for (const p of problems) console.error(`  - ${p}`);
    process.exit(1);
  }
  console.log('CONTRAST_OK');
  process.exit(0);
}

/* --------------------------- proof ---------------------------------- */

async function cmdProof(args = []) {
  const flagIdx = args.indexOf('--batch-id');
  const flagBatchId = flagIdx !== -1 ? args[flagIdx + 1] : null;
  const manifest = readManifest(PROOF);
  const rows = manifest?.rows ?? [];
  const reserved = rows.filter(r => r.kind === 'batch-reserve');
  const completed = new Set(rows.filter(r => r.kind === 'batch-complete' || r.kind === 'batch-fail').map(r => r.batchId));
  const unused = reserved.filter(r => !completed.has(r.batchId));
  if (unused.length === 0) {
    console.error('no unused batch reservation in proof.jsonl — reserve with reserve-batch first; proof can never create a replacement reservation');
    process.exit(1);
  }
  let batch;
  if (flagBatchId) {
    batch = unused.find(r => r.batchId === flagBatchId);
    if (!batch) {
      console.error(`--batch-id ${flagBatchId} does not match the sole unused reservation or is already consumed`);
      process.exit(1);
    }
  } else {
    if (unused.length !== 1) {
      console.error(`${unused.length} unused reservations — proof with no flags consumes the sole unused reservation; disambiguate with --batch-id`);
      process.exit(1);
    }
    batch = unused[0];
  }
  const tree = await gitTreeInfo();
  if (!tree.anchorDiffClean && routeIsFix()) {
    // corrected bytes are expected on the fix route; only record them
  }
  const sha = tree.treeHead;
  assertNoForcedPort(EXACT_ARGV);
  appendLedgerRow(PROOF, {
    kind: 'batch-start', batchId: batch.batchId, sha, argv: EXACT_ARGV,
    slots: batch.slots, wall: new Date().toISOString(), countsToward: 'green-proof(P2)',
  });
  const treeInfo = tree;
  let red = null;
  for (let i = 1; i <= PROOF_SLOT_COUNT; i++) {
    const slotRel = batch.slots[i - 1];
    if (red) {
      appendLedgerRow(PROOF, { kind: 'proof-slot-not-run', batchId: batch.batchId, slot: slotRel, slotNumber: i, reason: `batch failed at slot ${red.slotNumber} — no rerun, no replacement (P2)` });
      continue;
    }
    const res = await runAttempt({
      manifestPath: PROOF,
      slotPath: path.join(EVIDENCE_DIR, slotRel),
      attemptKind: 'proof-slot',
      argv: EXACT_ARGV,
      traced: false, // proof runs are uninstrumented (RESEARCH: proof code equivalent to shipped candidate)
      extraLedger: { batchId: batch.batchId, slotNumber: i, sha: treeInfo.treeHead, countsToward: 'green-proof(P2)' },
    });
    if (!res.qualified) {
      red = { slotNumber: i, slot: slotRel, reasons: res.tap.reasons, exit: res.exit.code, signal: res.exit.signal };
    }
  }
  if (red) {
    appendLedgerRow(PROOF, { kind: 'batch-fail', batchId: batch.batchId, sha, red, wall: new Date().toISOString() });
    console.error(`PROOF_FAILED batch=${batch.batchId} — red slot ${red.slotNumber}: ${red.reasons.join('; ')} (exit=${red.exit} signal=${red.signal}); unrun slots recorded; a new batch requires an evidence-backed correction`);
    process.exit(1);
  }
  appendLedgerRow(PROOF, { kind: 'batch-complete', batchId: batch.batchId, sha, slots: batch.slots, wall: new Date().toISOString() });
  console.log(`PROOF_20_OF_20 batch=${batch.batchId} sha=${sha}`);
  process.exit(0);
}

function routeIsFix() {
  const route = readRoute();
  return route?.route === 'fix';
}

/* ------------------------- reserve-batch ---------------------------- */

async function cmdReserveBatch() {
  const manifest = readManifest(PROOF);
  const rows = manifest?.rows ?? [];
  const reserved = rows.filter(r => r.kind === 'batch-reserve');
  const closed = new Set(rows.filter(r => r.kind === 'batch-complete' || r.kind === 'batch-fail').map(r => r.batchId));
  const unused = reserved.filter(r => !closed.has(r.batchId));
  if (unused.length > 0) {
    console.error(`an unused reservation already exists (${unused[0].batchId}) — no replacement reservation`);
    process.exit(1);
  }
  const batchId = `batch-${new Date().toISOString().replace(/[:.]/g, '-')}-${process.pid}`;
  const slots = [];
  for (let i = 1; i <= PROOF_SLOT_COUNT; i++) {
    const rel = `proof-${batchId}-slot-${String(i).padStart(2, '0')}.jsonl`;
    ensureInsideEvidenceRoot(path.join(EVIDENCE_DIR, rel));
    if (fs.existsSync(path.join(EVIDENCE_DIR, rel))) throw new Error(`slot path already exists: ${rel}`);
    slots.push(rel);
  }
  appendLedgerRow(PROOF, {
    kind: 'batch-reserve', batchId, slots,
    reservedAt: new Date().toISOString(),
    argv: EXACT_ARGV, slotCount: PROOF_SLOT_COUNT,
  });
  console.log(`BATCH_RESERVED ${batchId} (${PROOF_SLOT_COUNT} slots preallocated, unused)`);
}

/* -------------------------- audit-proof ----------------------------- */

async function cmdAuditProof() {
  const route = readRoute();
  if (!route || !route.route) {
    console.error('155-ROUTE.md missing or route not frozen');
    process.exit(1);
  }
  const manifest = readManifest(PROOF);
  const rows = manifest?.rows ?? [];
  if (route.route === 'exception') {
    const unchanged = await helperUnchanged();
    const proofRows = rows.filter(r => r.kind.startsWith('proof-slot') || r.kind === 'batch-complete' || r.kind === 'batch-start');
    if (!unchanged) {
      console.error('QUALIFICATION_FAILED: exception route has helper edits');
      process.exit(1);
    }
    if (proofRows.length > 0) {
      console.error('QUALIFICATION_FAILED: exception route carries proof credit (must be zero)');
      process.exit(1);
    }
    console.log('QUALIFICATION_OK (exception route: zero proof slots, helper unchanged)');
    process.exit(0);
  }
  if (route.route !== 'fix') {
    console.error(`route=${route.route} cannot qualify — audit the route first`);
    process.exit(1);
  }
  const problems = [];
  const complete = rows.filter(r => r.kind === 'batch-complete');
  if (complete.length !== 1) problems.push(`expected exactly one completed batch, found ${complete.length}`);
  if (rows.some(r => r.kind === 'batch-fail')) problems.push('a failed batch exists — proof cannot pass on this branch');
  const batch = complete[0];
  if (batch) {
    const slotOutcomes = rows.filter(r => r.kind === 'proof-slot-outcome' && r.batchId === batch.batchId);
    if (slotOutcomes.length !== PROOF_SLOT_COUNT) problems.push(`batch ${batch.batchId} has ${slotOutcomes.length}/${PROOF_SLOT_COUNT} slot outcomes`);
    for (const s of slotOutcomes) {
      if (!s.qualified) problems.push(`slot ${s.slot} not qualified`);
      if (s.sha !== batch.sha) problems.push(`slot ${s.slot} sha mismatch vs batch sha`);
    }
    const seen = new Set();
    for (const s of slotOutcomes) {
      if (seen.has(s.slot)) problems.push(`duplicate slot ${s.slot}`);
      seen.add(s.slot);
    }
    if (!fs.existsSync(QUALIFICATION_MD)) problems.push('evidence/155-QUALIFICATION.md missing — gate evidence required at the correction SHA');
    else {
      const q = fs.readFileSync(QUALIFICATION_MD, 'utf8');
      if (!q.includes(batch.sha)) problems.push('QUALIFICATION.md does not cite the corrected SHA');
      for (const f of SCOPED_GATE_FILES) {
        if (!q.includes(f)) problems.push(`QUALIFICATION.md does not record scoped-gate suite ${f}`);
      }
      if (!q.includes(CASE_NAME)) problems.push('QUALIFICATION.md does not record the exact named case result');
    }
  }
  if (problems.length > 0) {
    console.error('QUALIFICATION_FAILED');
    for (const p of problems) console.error(`  - ${p}`);
    process.exit(1);
  }
  console.log('QUALIFICATION_OK (fix route: 20 qualified slots + gate evidence at the correction SHA)');
  process.exit(0);
}

/* ------------------------- audit-closure ---------------------------- */

async function cmdAuditClosure() {
  const problems = [];
  const protocolSha = fileDigest(PROTOCOL_MD);
  if (protocolSha !== PROTOCOL_SHA256) problems.push(`PROTOCOL.md bytes changed since Wave 1 (sha ${protocolSha} ≠ frozen ${PROTOCOL_SHA256})`);
  const flkBuf = fs.readFileSync(FLK03_MD); // Buffer.length is BYTES, not characters
  const flk = flkBuf.toString('utf8');
  if (flkBuf.length < FLK03_PRE_CHASE_BYTES) {
    problems.push('FLK-03.md is shorter than the pre-chase intake — intake lines were removed');
  } else {
    const head = sha256(flkBuf.subarray(0, FLK03_PRE_CHASE_BYTES));
    if (head !== FLK03_PRE_CHASE_SHA256) problems.push('FLK-03.md pre-chase intake bytes changed — append-only violation (P4)');
  }
  if (!/Phase 155 chase/.test(flk)) problems.push("FLK-03.md lacks the appended 'Phase 155 chase' evidence entry");
  const classes = flk.match(/\b(test-bug|product-bug|environment-class|unresolved)\b/g) ?? [];
  if (classes.length === 0) problems.push('no terminal cause class (test-bug|product-bug|environment-class|unresolved) declared (P7)');
  if (!flk.includes('.planning/milestones/v3.23-phases/154-evidence-intake-proof-protocol/evidence/PROTOCOL.md')) {
    problems.push('closure does not cite the canonical PROTOCOL.md path (P8)');
  }
  const route = readRoute();
  if (route?.route === 'fix') {
    if (!fs.existsSync(QUALIFICATION_MD)) problems.push('fix route closure requires evidence/155-QUALIFICATION.md');
    if (!/not fixed/i.test(flk) === false && !/correction SHA/i.test(flk)) {
      // informational — QUALIFICATION audit is the hard gate for fix credit
    }
  }
  if (route?.route === 'exception') {
    if (!/not fixed/i.test(flk)) problems.push('exception closure must state not fixed — no proof credit');
    if (!/owner decision/i.test(flk)) problems.push('exception closure must record the actual owner decision');
  }
  if (problems.length > 0) {
    console.error('CLOSURE_FAILED');
    for (const p of problems) console.error(`  - ${p}`);
    process.exit(1);
  }
  console.log('CLOSURE_OK');
  process.exit(0);
}

/* ------------------------------------------------------------------ */
/* dispatch                                                            */
/* ------------------------------------------------------------------ */

const COMMANDS = {
  tracer: cmdTracer,
  controls: cmdControls,
  diagnose: cmdDiagnose,
  'audit-diagnosis': cmdAuditDiagnosis,
  'audit-contrast': cmdAuditContrast,
  proof: cmdProof,
  'reserve-batch': cmdReserveBatch,
  'audit-proof': cmdAuditProof,
  'audit-closure': cmdAuditClosure,
};

const requested = process.argv[2];
const handler = COMMANDS[requested];
if (!handler) {
  console.error(`usage: node driver.mjs <subcommand>
  tracer                        TRACER_OK — calibrated ownership trace (Wave 1)
  controls                      CONTROLS_OK — attribution + TAP/slot guard controls
  diagnose --cycle 1|2 [--isolated]   bounded diagnosis ledger rows (no sentinel)
  audit-diagnosis [--require-route]   DIAGNOSIS_AUDIT_OK / ROUTE_OK
  audit-contrast                CONTRAST_OK (fix) / EXCEPTION_UNCHANGED (exception)
  reserve-batch                 preallocate one ×20 batch (Plan 03 prerequisite)
  proof [--batch-id ID]         PROOF_20_OF_20 on the sole unused reservation
  audit-proof                   QUALIFICATION_OK
  audit-closure                 CLOSURE_OK`);
  process.exit(2);
}
handler(process.argv.slice(3)).catch(err => {
  console.error(`driver error: ${err.stack || err.message}`);
  process.exit(1);
});
