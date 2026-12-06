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
/* dispatch                                                            */
/* ------------------------------------------------------------------ */

const COMMANDS = {
  tracer: cmdTracer,
};

const requested = process.argv[2];
const handler = COMMANDS[requested];
if (!handler) {
  console.error(`usage: node driver.mjs <tracer>
  (Wave 1 sealed subcommand set; controls/diagnose/audit-*/proof arrive with task 155-01-02)`);
  process.exit(2);
}
handler(...process.argv.slice(3)).catch(err => {
  console.error(`driver error: ${err.stack || err.message}`);
  process.exit(1);
});
