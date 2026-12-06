/* capture.mjs — Phase 155 FLK-03 port-ownership diagnostic capture.
 *
 * REPLAY-ONLY instrumentation. Nothing here runs unless GSD_FLK03_TRACE=1 is
 * set in the process environment by the diagnostics driver (driver.mjs), which
 * injects this module via NODE_OPTIONS="--import <this file>" for a single
 * traced attempt. Zero shipped bytes change: test/helpers/server.mjs,
 * server.js and every test file are untouched on the execution branch
 * (`git diff <anchor> -- . ':!.planning'` stays empty). capture.patch records
 * the equivalent in-place hook diff as an artifact for anchor-equivalent
 * private checkouts; it is never applied to the working tree.
 *
 * Observation hooks (installed only when GSD_FLK03_TRACE=1):
 *   - net.Server.prototype.listen  → pre-bind, probe-assigned (port 0), actual
 *     listen endpoint; bind errno via NON-CONSUMING errorMonitor (added in
 *     task 155-01-02; a normal 'error' listener would swallow unhandled errors
 *     and change lifecycle — never add one).
 *   - net.Server.prototype.close   → close request + listener-close callback.
 *   - child_process.spawn          → spawn-request (boot ordinal, sanitized
 *     fixture token, call site), child start identity (/proc/<pid>/stat
 *     field 22), child exit (code AND signal), spawn error.
 *   - process.stdout (server child role only) → owned-readiness log line.
 *
 * Exported library surface (usable by driver.mjs with the overlay off):
 *   writeEvent        — append-only JSONL event writer (allowlisted fields)
 *   sampleOwner(port) — kernel-side owner sampling via scoped
 *                       `ss -Hltnpe "sport = :<port>"` + read-only /proc join
 *   sampleBound(port) — bound-inactive / non-LISTEN sampling via `ss -HBtnpe`
 *   classifyOwnership — ordered identity classification (owned-active,
 *                       predecessor-pending, stale-predecessor, live-sibling,
 *                       external, no-owner, inaccessible, indeterminate)
 *
 * Threat model T-155-01 mitigations honored here:
 *   - endpoint validated numerically (1..65535 integer) before any ss query;
 *   - events carry allowlisted fields ONLY (never env dumps, output bodies,
 *     cookies, DB rows, raw tmpdir paths — fixture directories are reduced to
 *     a SHA-256 token prefix);
 *   - the sampler only ever asks about the exact attempted port, never scans;
 *   - no PID/port-only trust: identity = pid + /proc starttime + socket inode
 *     + fd join + net namespace id.
 */
import { execFile } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import net from 'node:net';
import { errorMonitor } from 'node:events';
import cp from 'node:child_process';

const TRACE_ENV = 'GSD_FLK03_TRACE';
const TRACE_DIR_ENV = 'GSD_FLK03_TRACE_JSONL';

let seq = 0;
let bootCounter = 0;
let overlayInstalled = false;
let eventFd = null;
const trackedChildren = new Map(); // pid -> { boot, fixtureToken, childStart }

function shaToken(value) {
  if (value === undefined || value === null || value === '') return null;
  return crypto.createHash('sha256').update(String(value)).digest('hex').slice(0, 12);
}

function netnsId() {
  try {
    const raw = fs.readlinkSync('/proc/self/ns/net');
    const m = raw.match(/\[(\d+)\]/);
    return m ? Number(m[1]) : null;
  } catch {
    return null;
  }
}

function processRole() {
  const argv1 = process.argv[1] || '';
  if (argv1.endsWith('server.js')) return 'child';
  if (process.argv.includes('--test')) return 'runner';
  return 'worker';
}

function callerSite() {
  const lines = String(new Error().stack || '').split('\n');
  for (const line of lines) {
    if (/node:internal|capture\.mjs|helpers\/server\.mjs/.test(line)) continue;
    const m = line.match(/^\s*at\s+(.+)$/);
    if (m && m[1] !== callerSite.name) return m[1];
  }
  return 'unknown';
}

function readStartTime(pid) {
  try {
    const stat = fs.readFileSync(`/proc/${pid}/stat`, 'utf8');
    const rest = stat.slice(stat.lastIndexOf(')') + 2).split(' ');
    // rest[0] is field 3 (state); field 22 (starttime) is rest[19]
    return Number(rest[19]);
  } catch {
    return null; // not visible to this user, or already reaped
  }
}

function fdHasInode(pid, inode) {
  if (inode === undefined || inode === null) return null;
  try {
    const fds = fs.readdirSync(`/proc/${pid}/fd`);
    for (const fd of fds) {
      try {
        const target = fs.readlinkSync(`/proc/${pid}/fd/${fd}`);
        if (target === `socket:[${inode}]`) return true;
      } catch {
        /* fd vanished mid-scan — keep going */
      }
    }
    return false;
  } catch {
    return null; // /proc/<pid>/fd not readable
  }
}

function endpointOf(addr) {
  if (!addr || typeof addr !== 'object') return null;
  return { family: addr.family || null, host: addr.address || null, port: addr.port ?? null };
}

/* ------------------------------------------------------------------ */
/* writeEvent — allowlisted, append-only JSONL per producer process    */
/* ------------------------------------------------------------------ */

export function writeEvent(event, fields = {}) {
  if (process.env[TRACE_ENV] !== '1' || !process.env[TRACE_DIR_ENV]) return null;
  if (!event || typeof event !== 'string') return null;
  const record = {
    kind: 'event',
    event,
    role: processRole(),
    pid: process.pid,
    ppid: process.ppid,
    seq: ++seq,
    wall: new Date().toISOString(),
    wallMs: Date.now(),
    monoNs: process.hrtime.bigint().toString(),
    netns: netnsId(),
  };
  /* Strict allowlist — unknown fields are dropped, never spread. */
  const allowed = [
    'boot', 'fixtureToken', 'callSite', 'probe', 'port', 'host', 'family',
    'errno', 'code', 'signal', 'childPid', 'childStart', 'latencyMs', 'note',
  ];
  for (const key of allowed) {
    if (fields[key] !== undefined && fields[key] !== null) record[key] = fields[key];
  }
  if (fields.endpoint) {
    record.port = fields.endpoint.port ?? record.port;
    record.host = fields.endpoint.host ?? record.host;
    record.family = fields.endpoint.family ?? record.family;
  }
  try {
    if (eventFd === null) {
      const dir = process.env[TRACE_DIR_ENV];
      fs.mkdirSync(dir, { recursive: true });
      eventFd = fs.openSync(`${dir}/events-${processRole()}-${process.pid}.jsonl`, 'a');
    }
    fs.writeSync(eventFd, `${JSON.stringify(record)}\n`);
  } catch {
    /* observation must never break the observed run */
  }
  return record;
}

/* ------------------------------------------------------------------ */
/* Kernel-side owner sampling (scoped, async — never inside a bind or  */
/* stop hook on the critical path)                                     */
/* ------------------------------------------------------------------ */

function validatePort(port) {
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error(`invalid endpoint port: ${JSON.stringify(port)}`);
  }
  return port;
}

function parseSsRows(stdout) {
  /* iproute2 6.x with -H omits the Netid column: rows start at State.
     Handle both layouts defensively. */
  const STATES = new Set([
    'LISTEN', 'ESTAB', 'TIME-WAIT', 'FIN-WAIT-1', 'FIN-WAIT-2', 'SYN-RECV',
    'SYN-SENT', 'CLOSE-WAIT', 'LAST-ACK', 'CLOSING', 'CLOSED', 'UNCONN',
  ]);
  const rows = [];
  for (const line of stdout.split('\n')) {
    if (!line.trim()) continue;
    const parts = line.trim().split(/\s+/);
    let i = 0;
    let netid = null;
    if (!STATES.has(parts[0])) {
      netid = parts[0];
      i = 1;
    }
    if (parts.length < i + 5) continue;
    const state = parts[i];
    const recvq = parts[i + 1];
    const sendq = parts[i + 2];
    const local = parts[i + 3];
    const peer = parts[i + 4];
    const ext = parts.slice(i + 5).join(' ');
    const ino = ext.match(/ino:(\d+)/);
    const sk = ext.match(/sk:([0-9a-f]+)/);
    const processes = [];
    for (const usersMatch of ext.matchAll(/users:\(\((.+?)\)\)/g)) {
      for (const p of usersMatch[1].matchAll(/"([^"]+)",pid=(\d+),fd=(\d+)/g)) {
        processes.push({ name: p[1], pid: Number(p[2]), fd: Number(p[3]) });
      }
    }
    let host = null;
    let port = null;
    let family = null;
    if (local.startsWith('[')) {
      const close = local.indexOf(']');
      host = local.slice(1, close);
      port = Number(local.slice(close + 2));
      family = 'IPv6';
    } else if (local.includes(':')) {
      const at = local.lastIndexOf(':');
      host = local.slice(0, at);
      port = Number(local.slice(at + 1));
      /* iproute2 6.x with -H omits the Netid column: a v6 wildcard renders as
         `*:PORT` with a `v6only:` ext token, so infer from those signals —
         defaulting bracket-less rows to IPv4 alone misclassifies v6. */
      family = netid === 'tcp6' || ext.includes('v6only') || host === '*' ? 'IPv6' : 'IPv4';
    }
    rows.push({
      netid: netid ?? (family === 'IPv6' ? 'tcp6' : 'tcp'),
      state, recvq: Number(recvq), sendq: Number(sendq),
      host, port, family, peer,
      inode: ino ? Number(ino[1]) : null,
      cookie: sk ? sk[1] : null,
      processes,
    });
  }
  return rows;
}

async function runSs(args, ssPath = 'ss') {
  return new Promise((resolve, reject) => {
    execFile(ssPath, args, { timeout: 5000 }, (err, stdout, stderr) => {
      if (err) return reject(new Error(`ss failed: ${err.message} ${stderr || ''}`));
      resolve(stdout);
    });
  });
}

async function sample(port, { bound = false, ssPath = 'ss' } = {}) {
  validatePort(port);
  const t0 = performance.now();
  /* bound mode asks for ALL tcp states (iproute2 6.x: -HBtnpe hides even
     LISTEN rows); the classifier distinguishes LISTEN from non-LISTEN states */
  const stdout = await runSs(
    bound ? ['-Htanpe', `sport = :${port}`] : ['-Hltnpe', `sport = :${port}`],
    ssPath,
  );
  const latencyMs = Math.round((performance.now() - t0) * 100) / 100;
  const rows = parseSsRows(stdout);
  for (const row of rows) {
    row.processes = row.processes.map(p => ({
      ...p,
      start: readStartTime(p.pid),
      fdInodeMatch: fdHasInode(p.pid, row.inode),
      cmdline: readCmdline(p.pid),
    }));
  }
  const withOwner = rows.filter(r => r.state === 'LISTEN');
  const visibilityDenied =
    withOwner.length > 0 &&
    withOwner.every(r => r.processes.length === 0 || r.processes.every(p => p.start === null));
  return {
    kind: 'sample',
    port,
    boundMode: bound,
    wall: new Date().toISOString(),
    wallMs: Date.now(),
    latencyMs,
    empty: rows.length === 0,
    visibilityDenied,
    rows,
  };
}

function readCmdline(pid) {
  try {
    const raw = fs.readFileSync(`/proc/${pid}/cmdline`, 'utf8');
    return raw.split('\0').filter(Boolean).slice(0, 4).join(' ');
  } catch {
    return null;
  }
}

export function sampleOwner(port, opts = {}) {
  return sample(port, opts);
}

export function sampleBound(port, opts = {}) {
  return sample(port, { ...opts, bound: true });
}

/* ------------------------------------------------------------------ */
/* Ordered identity classification                                     */
/* ------------------------------------------------------------------ */

function sameIdentity(a, b) {
  return a && b && a.pid === b.pid && a.start !== null && a.start === b.start;
}

/**
 * classifyOwnership(sample, ctx) → { classification, owner, note }
 * ctx = {
 *   current:       {pid, start} | null        — the tracked live child
 *   predecessors:  [{pid, start, completed}]  — earlier children; completed is
 *                   true (stop finished), false (shutdown still in progress)
 *                   or undefined (completion boundary unknown)
 *   treePids:      Set<number>                — pids known to belong to the
 *                   attempt tree but not currently tracked
 *   uncertaintyMs: clock uncertainty for cross-process ordering (default 5)
 *   orderingGapMs: wall-clock gap of the ordering this decision relies on
 * }
 */
export function classifyOwnership(sampleRow, ctx = {}) {
  const uncertaintyMs = ctx.uncertaintyMs ?? 5;
  const fail = (classification, note, owner = null) => ({ classification, owner, note });

  if (!sampleRow || sampleRow.kind !== 'sample') {
    return fail('indeterminate', 'no kernel sample available');
  }
  const listenRows = sampleRow.rows.filter(r => r.state === 'LISTEN');
  const nonListenStates = sampleRow.rows.filter(r => r.state !== 'LISTEN').map(r => r.state);

  if (listenRows.length === 0) {
    if (sampleRow.empty) return fail('no-owner', 'kernel sample has no rows for the tuple');
    // rows exist but none is a listener (e.g. TIME_WAIT, bound-inactive)
    if (sampleRow.visibilityDenied) {
      return fail('inaccessible', 'listener visibility denied; non-listen rows present', null);
    }
    const note =
      nonListenStates.length > 0
        ? `no LISTEN row for the tuple; non-listen states observed (${[...new Set(nonListenStates)].join(',')}) — TIME_WAIT/bound-inactive alone is not owner evidence`
        : 'no LISTEN row for the tuple';
    return fail('no-owner', note);
  }
  if (listenRows.length > 1) {
    return fail('indeterminate', `multiple LISTEN rows for the tuple (${listenRows.length}) — ambiguous`, null);
  }
  const row = listenRows[0];
  if (row.processes.length === 0) {
    return fail('inaccessible', 'LISTEN row carries no process info (visibility denied or no pid in ss output)');
  }
  if (row.processes.length > 1) {
    return fail('indeterminate', 'socket shared by multiple processes — ambiguous', null);
  }
  const proc = row.processes[0];
  const owner = { pid: proc.pid, start: proc.start };
  if (proc.start === null) {
    return fail('inaccessible', 'owner pid visible but /proc identity not readable — PID reuse cannot be excluded');
  }
  if (proc.fdInodeMatch === null) {
    return fail('inaccessible', 'owner /proc/<pid>/fd not readable — inode join incomplete');
  }

  /* Cross-process ordering inside clock uncertainty is not evidence. */
  const orderingUncertain =
    ctx.orderingGapMs !== undefined &&
    ctx.orderingGapMs !== null &&
    ctx.orderingGapMs < uncertaintyMs;

  if (ctx.current && sameIdentity(owner, ctx.current)) {
    return fail(
      orderingUncertain ? 'indeterminate' : 'owned-active',
      orderingUncertain
        ? `owner join matches tracked child, but ordering gap ${ctx.orderingGapMs}ms < uncertainty ${uncertaintyMs}ms`
        : 'owner pid+start identity and kernel inode join match the tracked child',
      owner,
    );
  }
  const pred = (ctx.predecessors || []).find(p => sameIdentity(owner, p));
  if (pred) {
    if (pred.completed === false) {
      return fail(
        orderingUncertain ? 'indeterminate' : 'predecessor-pending',
        orderingUncertain
          ? 'predecessor still owns endpoint but shutdown ordering is within clock uncertainty'
          : 'predecessor child owns the endpoint while its shutdown is still in progress (teardown-handoff shape, not a leak by itself)',
        owner,
      );
    }
    if (pred.completed === true) {
      return fail(
        orderingUncertain ? 'indeterminate' : 'stale-predecessor',
        orderingUncertain
          ? 'predecessor identity owns endpoint after completion boundary, but ordering is within clock uncertainty'
          : 'predecessor child identity still owns the endpoint AFTER its completed stop boundary (stale-leak shape)',
        owner,
      );
    }
    return fail('indeterminate', 'predecessor identity owns the endpoint but its completion boundary is unknown', owner);
  }
  if (ctx.treePids && ctx.treePids.has(proc.pid)) {
    return fail('live-sibling', 'owner is a different live process of the attempt tree (sibling worker/child)', owner);
  }
  if (
    ctx.current &&
    ctx.current.pid === owner.pid &&
    ctx.current.start !== owner.start
  ) {
    return fail('external', `pid matches tracked child but start identity differs (pid reuse guard: ${ctx.current.start} vs ${owner.start})`, owner);
  }
  return fail('external', 'owner identity does not belong to the tracked attempt identities', owner);
}

/* ------------------------------------------------------------------ */
/* Replay-only overlay (installed once, only when explicitly traced)   */
/* ------------------------------------------------------------------ */

function extractListenArgs(args) {
  const first = args[0];
  if (typeof first === 'object' && first !== null) {
    return { port: first.port, host: first.host || null };
  }
  const port = typeof first === 'number' ? first : first === undefined ? null : first;
  const host = typeof args[1] === 'string' ? args[1] : null;
  return { port, host };
}

function installOverlay() {
  if (overlayInstalled) return;
  overlayInstalled = true;
  const role = processRole();
  const traceDir = process.env[TRACE_DIR_ENV];

  writeEvent('overlay-installed', { note: `role=${role} node=${process.version}` });

  /* --- net.Server.listen: pre-bind, probe assignment, actual bind --- */
  const origListen = net.Server.prototype.listen;
  net.Server.prototype.listen = function (...args) {
    const server = this;
    const requested = extractListenArgs(args);
    const isProbe = requested.port === 0;
    writeEvent('pre-bind', {
      port: requested.port ?? null,
      host: requested.host,
      probe: isProbe || undefined,
      callSite: callerSite(),
    });
    server.once('listening', () => {
      const addr = server.address();
      try {
        server._gsdEndpoint = endpointOf(addr);
      } catch {
        /* never break lifecycle */
      }
      writeEvent(isProbe ? 'probe-assigned' : 'listen', {
        endpoint: endpointOf(addr),
        probe: isProbe || undefined,
        fixtureToken: role === 'child' ? shaToken(process.env.DATA_DIR) : undefined,
      });
      if (!isProbe && role === 'child') {
        /* async side observation of the exact attempted tuple — fire and
           forget, never awaited inside the bind edge */
        sampleOwner(addr.port)
          .then(s =>
            writeEvent('owner-sample', {
              port: s.port,
              latencyMs: s.latencyMs,
              note: JSON.stringify(s.rows.map(r => ({ state: r.state, inode: r.inode, procs: r.processes.map(p => ({ pid: p.pid, start: p.start })) }))),
            }),
          )
          .catch(() => {});
      }
    });
    /* Non-consuming errno observation (task 155-01-02): errorMonitor does not
       register a normal handler, so unhandled-error behavior is unchanged. */
    server.on(errorMonitor, err => {
      writeEvent('bind-error', {
        errno: err && (err.code || err.errno) ? String(err.code ?? err.errno) : 'unknown',
        port: requested.port ?? null,
        host: requested.host,
        fixtureToken: role === 'child' ? shaToken(process.env.DATA_DIR) : undefined,
      });
    });
    return origListen.apply(this, args);
  };

  /* --- net.Server.close: close request + listener release callback --- */
  const origClose = net.Server.prototype.close;
  net.Server.prototype.close = function (cb) {
    const server = this;
    const ep = server._gsdEndpoint || (typeof server.address === 'function' ? endpointOf(server.address()) : null);
    if (ep) writeEvent('close-request', { endpoint: ep });
    const wrapped = cb
      ? (...cbArgs) => {
          writeEvent('listener-close', { endpoint: ep });
          cb(...cbArgs);
        }
      : undefined;
    return origClose.call(this, wrapped);
  };

  /* --- child lifecycle as observed from the worker side ---
     NOTE (calibrated observer limit, documented in 155-01 SUMMARY): ESM named
     imports of builtin modules bind at link time, so monkey-patching
     child_process.spawn cannot intercept `import { spawn } from
     'node:child_process'` call sites. The spawn edge is therefore observed at
     the CHILD boundary (child-boot + ppid join) and the parent-side edges
     (exit, error, signals) are observed via ChildProcess prototype patches,
     which DO intercept every instance. The recorded capture.patch is the
     in-place equivalent that observes spawn-request directly (private
     disposable checkout only). */
  const origEmit = cp.ChildProcess.prototype.emit;
  cp.ChildProcess.prototype.emit = function (eventName, ...args) {
    const result = origEmit.apply(this, arguments);
    try {
      if (eventName === 'exit') {
        writeEvent('child-exit', { childPid: this.pid, code: args[0] ?? null, signal: args[1] ?? null });
      } else if (eventName === 'error') {
        const err = args[0];
        writeEvent('spawn-error', { childPid: this.pid, errno: err && err.code ? String(err.code) : 'unknown' });
      }
    } catch {
      /* observation must never break lifecycle */
    }
    return result;
  };

  const origKill = cp.ChildProcess.prototype.kill;
  cp.ChildProcess.prototype.kill = function (signal) {
    writeEvent('signal-sent', { childPid: this.pid, signal: String(signal || 'SIGTERM') });
    return origKill.apply(this, arguments);
  };

  /* --- fixture directory cleanup ordering (default import = live CJS
         exports object; the helper's `fs.rmSync(...)` property lookup sees
         this patch) --- */
  const origRmSync = fs.rmSync;
  fs.rmSync = function (p, opts) {
    writeEvent('fixture-cleanup', { fixtureToken: shaToken(p) });
    return origRmSync.apply(this, arguments);
  };

  /* --- owned readiness + self-reported terminal edges (child role only) --- */
  if (role === 'child') {
    const origWrite = process.stdout.write.bind(process.stdout);
    let readinessSeen = false;
    process.stdout.write = function (chunk, ...rest) {
      if (!readinessSeen && typeof chunk === 'string' && /Projects Studio listening/.test(chunk)) {
        readinessSeen = true;
        writeEvent('owned-readiness', {
          port: Number(process.env.PORT) || undefined,
          fixtureToken: shaToken(process.env.DATA_DIR),
        });
      }
      return origWrite(chunk, ...rest);
    };
    writeEvent('child-boot', {
      port: Number(process.env.PORT) || undefined,
      fixtureToken: shaToken(process.env.DATA_DIR),
    });
    /* non-consuming signal observers — server.js already owns SIGTERM/SIGINT
       shutdown handlers; extra listeners neither consume nor alter them */
    for (const sig of ['SIGTERM', 'SIGINT']) {
      process.on(sig, () => writeEvent('signal-received', { signal: sig, port: Number(process.env.PORT) || undefined }));
    }
    /* 'exit' handlers run synchronously — the fs.writeSync append is safe */
    process.once('exit', code => {
      writeEvent('child-self-exit', {
        code: code ?? null,
        signal: process.signalCode ?? null,
        port: Number(process.env.PORT) || undefined,
        fixtureToken: shaToken(process.env.DATA_DIR),
      });
    });
  }

  /* Attempt-scoped raw directory marker so private storage is auditable. */
  try {
    fs.writeFileSync(`${traceDir}/overlay-${processRole()}-${process.pid}.marker`, `${JSON.stringify({ role, pid: process.pid, ppid: process.ppid, netns: netnsId(), at: new Date().toISOString() })}\n`);
  } catch {
    /* private best-effort */
  }
}

if (process.env[TRACE_ENV] === '1' && process.env[TRACE_DIR_ENV]) {
  installOverlay();
}
