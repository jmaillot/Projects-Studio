#!/usr/bin/env node
/* capture.mjs — Phase 162 FLK-03 observational preload (copy-adapted from the
 * archived 155 diagnostics/capture.mjs; never edits runtime bytes in place).
 *
 * RESEARCH-mandated adaptations vs the 155 archive:
 *   - distinguishes WORKER PROBES (helper freePort listen-on-0-then-close) from
 *     CHILD binds (the spawned server.js process) — the archive labeled every
 *     port===0 as "probe-assigned", which would mislabel post-fix evidence;
 *   - derives the ACTUAL bound endpoint from server.address() at listen time,
 *     never from process.env.PORT;
 *   - adds pre-bind capture of the attempted port (near-refusal incumbent
 *     identity) with non-consuming errorMonitor (never a consuming 'error'
 *     listener — the unhandled-bind-error→exit-1 shape must be preserved).
 *
 * Discipline (unchanged from 155):
 *   - hooks install ONLY under GSD162_TRACE=1 with GSD162_TRACE_JSONL=<abs dir>;
 *     injected into a target process via NODE_OPTIONS="--import <this file>".
 *     Imported directly (no env) it exposes sampling utilities only.
 *   - observation never blocks lifecycle bind/stop edges: listeners observe,
 *     never consume; writes are single small appends; every wait is bounded.
 *   - identity = pid + /proc starttime (field 22) + socket inode + /proc fd
 *     join + netns — never a bare PID or port. Inaccessible/ambiguous samples
 *     are recorded as unknown, never as no-owner.
 *   - ss queries are scoped to ONE validated numeric loopback port; only
 *     allowlisted fields are emitted (no env dumps, no response bodies, no
 *     raw fixture paths — fixtures reduced to opaque tokens upstream).
 */
import { execFile } from 'node:child_process';
import * as cp from 'node:child_process';
import fs from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import process from 'node:process';
import { errorMonitor } from 'node:events';
import { fileURLToPath } from 'node:url';

const TRACE_ON = process.env.GSD162_TRACE === '1';
const TRACE_DIR = process.env.GSD162_TRACE_JSONL || null;
const SELF_BASENAME = process.argv[1] ? path.basename(process.argv[1]) : '';
const ROLE = SELF_BASENAME === 'server.js' ? 'child' : 'worker';

function emit(event) {
  if (!TRACE_ON || !TRACE_DIR) return;
  const row = {
    role: ROLE,
    pid: process.pid,
    ppid: process.ppid,
    monoNs: Number(process.hrtime.bigint()),
    wallMs: Date.now(),
    wall: new Date().toISOString(),
    ...event,
  };
  try {
    fs.appendFileSync(
      path.join(TRACE_DIR, `events-${ROLE}-${process.pid}.jsonl`),
      `${JSON.stringify(row)}\n`,
    );
  } catch {
    /* observation must never break the observed process */
  }
}

function procStat(pid) {
  try {
    const stat = fs.readFileSync(`/proc/${pid}/stat`, 'utf8');
    const rest = stat.slice(stat.lastIndexOf(')') + 2).split(' ');
    return { start: Number(rest[19]), ppid: Number(rest[1]), state: rest[0] };
  } catch {
    return null; // already reaped — record unknown, never invent
  }
}

function netnsInode(pid) {
  try {
    const target = fs.readlinkSync(`/proc/${pid}/ns/net`);
    const m = target.match(/net:\[(\d+)\]/);
    return m ? Number(m[1]) : null;
  } catch {
    return null;
  }
}

function fdSocketJoin(pid, inode) {
  let fds;
  try {
    fds = fs.readdirSync(`/proc/${pid}/fd`);
  } catch {
    return { fdInodeMatch: null, reason: 'fd-dir-unreadable' };
  }
  const want = `socket:[${inode}]`;
  for (const fd of fds) {
    try {
      if (fs.readlinkSync(path.join(`/proc/${pid}/fd`, fd)) === want) {
        return { fdInodeMatch: true, fd: Number(fd) };
      }
    } catch {
      /* fd vanished mid-scan — keep scanning */
    }
  }
  return { fdInodeMatch: false };
}

/* ------------------------------ hooks ------------------------------ */

if (TRACE_ON && TRACE_DIR) {
  emit({
    event: 'preload-boot',
    argv1Basename: SELF_BASENAME,
    selfStart: procStat(process.pid)?.start ?? null,
    selfNetns: netnsInode(process.pid),
    nodeVersion: process.version,
  });

  const origListen = net.Server.prototype.listen;
  net.Server.prototype.listen = function tracedListen(...args) {
    let requestedPort = null;
    let host = null;
    let cb = null;
    const rest = [...args];
    const first = rest[0];
    if (typeof first === 'number') requestedPort = first;
    else if (first !== null && typeof first === 'object') requestedPort = Number(first.port) || null;
    for (const a of rest) {
      if (typeof a === 'string' && !/^\d+$/.test(a)) host = a;
      if (typeof a === 'function') cb = a;
    }
    const isEphemeral = requestedPort === 0;
    const isProbe = ROLE === 'worker' && isEphemeral; // freePort() pattern: listen 0 → close
    emit({
      event: 'pre-bind',
      attemptedPort: requestedPort,
      host,
      bindKind: isEphemeral ? (isProbe ? 'probe-ephemeral' : 'child-ephemeral') : 'explicit',
      bindStart: procStat(process.pid)?.start ?? null,
      selfNetns: netnsInode(process.pid),
    });
    const wrapped = typeof cb === 'function'
      ? function tracedCallback(...cbArgs) {
          let actualPort = null;
          let actualHost = null;
          try {
            const addr = this.address();
            if (addr && typeof addr === 'object') {
              actualPort = addr.port;
              actualHost = addr.address;
            }
          } catch {
            /* address() unavailable — recorded as unknown below */
          }
          emit({
            event: 'listen',
            requestedPort,
            actualPort,
            actualHost,
            endpointKnown: actualPort !== null && actualPort !== 0,
            probe: isProbe,
          });
          return cb.apply(this, cbArgs);
        }
      : cb;
    const listenArgs = typeof cb === 'function'
      ? [...rest.slice(0, rest.indexOf(cb)), wrapped, ...rest.slice(rest.indexOf(cb) + 1)]
      : rest;
    this.on(errorMonitor, (err) => {
      emit({
        event: 'bind-error',
        attemptedPort: requestedPort,
        errno: err && err.code ? err.code : null,
        syscall: err && err.syscall ? err.syscall : null,
        /* non-consuming observer: the process's own unhandled-error fate is untouched */
      });
    });
    return origListen.apply(this, listenArgs);
  };

  const origClose = net.Server.prototype.close;
  net.Server.prototype.close = function tracedClose(...args) {
    let closedPort = null;
    try {
      const addr = this.address();
      if (addr && typeof addr === 'object') closedPort = addr.port;
    } catch {
      /* unknown */
    }
    emit({ event: 'listener-close', port: closedPort });
    return origClose.apply(this, args);
  };

  const origSpawn = cp.spawn;
  cp.spawn = function tracedSpawn(cmd, argv, opts) {
    const cmdBasename = path.basename(String(cmd));
    const targetBasename = Array.isArray(argv) && argv[0] ? path.basename(String(argv[0])) : null;
    const child = origSpawn.apply(this, [cmd, argv, opts]);
    const childPid = child.pid ?? null;
    emit({
      event: 'spawn-request',
      cmdBasename,
      targetBasename,
      childPid,
      spawnStart: childPid ? (procStat(childPid)?.start ?? null) : null,
      cwdBasename: opts && opts.cwd ? path.basename(String(opts.cwd)) : null,
      detached: !!(opts && opts.detached),
    });
    if (childPid) {
      child.once('exit', (code, signal) => {
        /* worker-side observation of the child terminal state (never consuming) */
        emit({ event: 'child-exit', childPid, code: code ?? null, signal: signal ?? null });
      });
    }
    return child;
  };

  process.once('exit', (code) => {
    emit({ event: 'child-self-exit', code: code ?? null, exitCode: process.exitCode, signalCode: process.signalCode });
  });
}

/* --------------------------- sampling ------------------------------ */

const PORT_RE = /^(\d+)$/;
function validatePort(port) {
  const m = PORT_RE.exec(String(port));
  if (!m) return null;
  const n = Number(m[1]);
  return n >= 1 && n <= 65535 ? n : null;
}

/* Scoped ss query: exactly one validated numeric port, arg-vector exec (no shell). */
export async function sampleOwner(port) {
  const validated = validatePort(port);
  if (validated === null) throw new Error(`sampleOwner refused non-numeric/out-of-range port: ${port}`);
  const startedMs = Date.now();
  const ssResult = await new Promise((resolve) => {
    execFile('ss', ['-HltnpOe', `sport = :${validated}`], { timeout: 5000 }, (err, stdout, stderr) => {
      resolve({ err, stdout, stderr });
    });
  });
  const latencyMs = Date.now() - startedMs;
  const rows = [];
  let visibilityDenied = false;
  for (const line of ssResult.stdout.split('\n')) {
    if (!line.trim()) continue;
    const cols = line.trim().split(/\s+/);
    const state = cols[0];
    const local = cols[3] || '';
    const [host, portStr] = local.lastIndexOf(':') >= 0
      ? [local.slice(0, local.lastIndexOf(':')), local.slice(local.lastIndexOf(':') + 1)]
      : [local, ''];
    const ino = (line.match(/ino:(\d+)/) || [])[1] ?? null;
    const users = line.match(/users:\(\((.*)\)\)/);
    const procs = [];
    if (users) {
      const pidRe = /"([^"]+)",pid=(\d+),fd=(\d+)/g;
      let m;
      while ((m = pidRe.exec(users[1])) !== null) {
        const pid = Number(m[2]);
        const stat = procStat(pid);
        const join = ino ? fdSocketJoin(pid, Number(ino)) : { fdInodeMatch: null };
        procs.push({
          pid,
          start: stat ? stat.start : null,
          fdInodeMatch: join.fdInodeMatch ?? null,
          fd: join.fd ?? null,
          netns: netnsInode(pid),
          cmdline: `${m[1]}`, // basename only — no full command lines, no paths
        });
      }
    } else if (state === 'LISTEN') {
      visibilityDenied = true; // LISTEN row with no process info — inaccessible, NOT no-owner
    }
    rows.push({
      netid: (line.match(/net:(\d+)/) || [])[1] ?? null,
      state,
      host,
      port: Number(portStr) || null,
      inode: ino ? Number(ino) : null,
      cookie: (line.match(/sk:([0-9a-f]+)/) || [])[1] ?? null,
      procs,
    });
  }
  return {
    port: validated,
    empty: rows.length === 0,
    visibilityDenied,
    latencyMs,
    rows,
    sampledWall: new Date().toISOString(),
  };
}

/* Ownership classification (compact port of the 155 method).
 * ctx: { current:{pid,start}, treePids:Set, predecessors:[{pid,start,completed}] } */
export function classifyOwnership(sample, ctx = {}) {
  const listen = sample.rows.find((r) => r.state === 'LISTEN');
  if (!listen) {
    if (sample.empty || sample.rows.every((r) => r.state !== 'LISTEN')) return { classification: 'no-owner' };
    return { classification: 'no-owner' };
  }
  if (sample.visibilityDenied && listen.procs.length === 0) return { classification: 'inaccessible' };
  const proc = listen.procs[0];
  if (!proc) return { classification: 'inaccessible' };
  for (const pred of ctx.predecessors ?? []) {
    if (proc.pid === pred.pid && proc.start === pred.start) {
      return { classification: pred.completed ? 'stale-predecessor' : 'predecessor-pending' };
    }
  }
  if (ctx.current && proc.pid === ctx.current.pid) {
    if (proc.start === ctx.current.start) return { classification: 'owned-active' };
    return { classification: 'external' }; // same pid, different start identity — never joins
  }
  if (ctx.treePids && ctx.treePids.has(proc.pid)) return { classification: 'live-sibling' };
  return { classification: 'external' };
}
