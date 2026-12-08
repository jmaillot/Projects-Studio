/* upload-preload.mjs — Phase 164 FLK-06 diagnostics-only observer preload.
 *
 * Loaded via `NODE_OPTIONS=--import <this file>` on a traced attempt ONLY.
 * Inert unless ALL of GSD_164_TRACE=1, GSD_164_TRACE_JSONL and GSD_164_SHAPE
 * are set — with the gate closed the module does nothing at all (no patches,
 * no files, no rows). The shipped tree (server.js, test/upload.test.mjs) is
 * NEVER edited (D-05: diagnosis-side only); this module changes zero product
 * bytes and observes only the upload-seam chronology:
 *
 *   - writer stages ride the fs.WriteStream prototype events
 *     ('open'/'close'/'error') plus a destroy tap (writer-destroy-issued,
 *     overflow-detect carrying the byte count observed at destroy);
 *   - unlink stages ride the callback-form node:fs unlink entry point — the
 *     exact seam plan 164-04 keeps using (research Pitfall 5), so the rig
 *     cannot drift from the fix;
 *   - reject-emitted is stamped where the keyed 413 reaches the response seam
 *     (http.ServerResponse.prototype.writeHead with status 413);
 *   - response-written is stamped at the RESPONSE SEAM —
 *     http.ServerResponse.prototype.end, the single emitter both json() and
 *     fail() funnel through — never derived from the client side.
 *
 * Model injection (plan 164-02, T-164-04): two env-gated latency knobs delay
 * the fs seams to MODEL the CI runner's environment —
 *   GSD_164_UNLINK_DELAY_MS  delays the unlink callback (injected-latency shape)
 *   GSD_164_OPEN_DELAY_MS    delays the fs open callback (writer-open shape)
 * Both default to 0 (no injection, the observed attempt is never affected).
 * Every row produced under an injection carries model:true + modelName naming
 * WHICH latency was injected and by how much — a model row is a model of the
 * CI runner and must never be presented as a measured CI observation
 * anywhere in the chain (the driver's audit refuses model rows claiming
 * observed-ci provenance).
 *
 * The GSD_164_ env prefix is used exclusively (never GSD_156_) so the two
 * rigs can never cross-fire. The receiver is always preserved; return values
 * pass through unchanged and original errors are rethrown. Any throw inside
 * a tap is swallowed locally and counted as an observer error (the observed
 * attempt is never disturbed). Rows are buffered and flushed in batches +
 * at exit; a SIGKILL loses the tail and the proc-exit row goes missing, so
 * honesty is preserved visibly rather than silently (P4).
 */
import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import process from 'node:process';

const sha16 = v => crypto.createHash('sha256').update(String(v)).digest('hex').slice(0, 16);

const TRACE = process.env.GSD_164_TRACE === '1';
const OUT = process.env.GSD_164_TRACE_JSONL || null;
const SHAPE = process.env.GSD_164_SHAPE || null;
/* Model knobs (T-164-04): default 0 — an untraced or uninjected run is never
 * affected. Only one knob is set per captured shape; modelName records it. */
const UNLINK_DELAY_MS = Number(process.env.GSD_164_UNLINK_DELAY_MS ?? 0) || 0;
const OPEN_DELAY_MS = Number(process.env.GSD_164_OPEN_DELAY_MS ?? 0) || 0;
/* 164-04 / Task 3 model knob: force the destination unlink to COMPLETE with a
 * non-ENOENT error (busy/locked-file style) at the corrected seam — the
 * callback receives the injected error and the underlying call never runs
 * (the artifact stays, exactly like a genuinely busy file would). A MODEL of
 * a cleanup failure, never a measured one. */
const UNLINK_FAIL_CODE = process.env.GSD_164_UNLINK_FAIL_CODE || null;
const MODEL_NAME =
  UNLINK_DELAY_MS > 0
    ? `unlink-callback-delay-${UNLINK_DELAY_MS}ms`
    : OPEN_DELAY_MS > 0
      ? `fs-open-delay-${OPEN_DELAY_MS}ms`
      : UNLINK_FAIL_CODE
        ? `unlink-forced-error-${UNLINK_FAIL_CODE}`
        : null;

/* Inert unless explicitly opted in — gate closed means zero side effects. */
if (TRACE && OUT && SHAPE) {
  try {
    setup();
  } catch {
    /* a broken observer must never break the observed attempt */
  }
}

function procStart(pid = process.pid) {
  try {
    const stat = fs.readFileSync(`/proc/${pid}/stat`, 'utf8');
    const rest = stat.slice(stat.lastIndexOf(')') + 2).split(' ');
    return Number(rest[19]);
  } catch {
    return null;
  }
}

function roleOf() {
  const a1 = process.argv[1] || '';
  if (a1 === 'server.js' || a1.endsWith('/server.js')) return 'server';
  if (a1.endsWith('.test.mjs')) return 'test';
  return 'child';
}

function setup() {
  const role = roleOf();
  const seq0 = { n: 0 };
  const counters = { recorded: 0, dropped: 0, errors: 0 };

  /* Buffered emission — per-event appendFileSync on the upload path would
     perturb the close→unlink→reject window this boundary observes. Rows are
     flushed in batches and at exit; a SIGKILLed attempt loses its tail
     visibly (missing proc-exit row), never silently. */
  const buf = [];
  const flush = () => {
    if (buf.length === 0) return;
    try {
      fs.appendFileSync(OUT, buf.join(''));
      buf.length = 0;
    } catch {
      counters.dropped += buf.length;
      buf.length = 0;
    }
  };
  const emit = row => {
    counters.recorded += 1;
    buf.push(`${JSON.stringify(row)}\n`);
    if (buf.length >= 64) flush();
  };
  const nowUs = () => Number(process.hrtime.bigint() / 1000n);
  const base = () => ({
    kind: 'trace',
    boundary: 'FLK-06',
    shape: SHAPE,
    role,
    pid: process.pid,
    pstart: procStart(),
    seq: seq0.n++,
    wall: Date.now(),
    monoUs: nowUs(),
    ...(MODEL_NAME ? { model: true, modelName: MODEL_NAME, modelProvenance: 'model-of-ci-runner — never an observed CI measurement' } : {}),
  });
  const safeEmit = row => {
    try {
      emit(row);
    } catch {
      counters.errors += 1; // observer trouble never disturbs the observed attempt
    }
  };

  process.on('exit', () => {
    try {
      flush();
      fs.appendFileSync(OUT, `${JSON.stringify({ ...base(), stage: 'proc-exit', counters })}\n`);
    } catch {
      /* nothing else to do at exit */
    }
  });

  /* ---- unlink stages: callback-form node:fs unlink entry point ONLY ----
     Wrap (not replace): record issue + completion with the error code, call
     through to the original, preserve the receiver, rethrow original
     errors. Plan 164-04 keeps the product's unlink callback-form inside a
     Promise for exactly this seam. */
  const origUnlink = fs.unlink;
  fs.unlink = function (p, cb) {
    let issuedRow = null;
    try {
      issuedRow = { ...base(), stage: 'unlink-issued', target: typeof p === 'string' ? path.basename(p) : null };
      safeEmit(issuedRow);
    } catch {
      counters.errors += 1;
    }
    const wrappedCb =
      typeof cb === 'function'
        ? function (...args) {
            const emitAndCall = () => {
              try {
                safeEmit({
                  ...base(),
                  stage: 'unlink-complete',
                  target: typeof p === 'string' ? path.basename(p) : null,
                  errCode: args[0] ? (args[0].code ?? null) : null,
                  ...(UNLINK_DELAY_MS > 0 ? { injectedDelayMs: UNLINK_DELAY_MS } : {}),
                });
              } catch {
                counters.errors += 1;
              }
              return cb.apply(this, args);
            };
            return emitAndCall();
          }
        : cb;
    /* Model injection: defer the ENTIRE unlink CALL (syscall included) by the
       predeclared amount — the fs operation itself is modelled as slow, so
       the artifact survives past the reject instant and the client read; the
       completion callback fires when the deferred call completes. A model of
       the CI runner, never a measurement. */
    const doCall = () => {
      /* Forced-error injection (164-04 Task 3): the unlink COMPLETES with a
         non-ENOENT error — the injected code rides the callback, the
         underlying syscall never runs. A model of a busy/locked file, never
         a measured failure. */
      if (UNLINK_FAIL_CODE) {
        setTimeout(() => {
          const injected = Object.assign(new Error(`modelled cleanup failure (${UNLINK_FAIL_CODE})`), { code: UNLINK_FAIL_CODE });
          wrappedCb.call(fs, injected);
        }, UNLINK_DELAY_MS > 0 ? UNLINK_DELAY_MS : 0);
        return;
      }
      return origUnlink.call(fs, p, wrappedCb);
    };
    if (UNLINK_DELAY_MS > 0 && !UNLINK_FAIL_CODE) {
      setTimeout(doCall, UNLINK_DELAY_MS);
      return;
    }
    return doCall();
  };
  // Preserve the property shape the callback-form callers rely on.
  try {
    Object.defineProperty(fs.unlink, 'native', { value: origUnlink.native, configurable: true });
  } catch {
    /* best-effort */
  }

  /* ---- model injection: fs open delay (writer-open shape) ----
     Defers the ENTIRE fs open CALL (the syscall included) by the
     predeclared amount, so the writer's open lands AFTER the unlink — the
     open syscall then re-creates the artifact, which is exactly the class
     the current code cannot see: the unlink ran first and the re-created
     artifact is a permanent survivor. A model of the CI runner, never a
     measurement. */
  if (OPEN_DELAY_MS > 0) {
    const origOpen = fs.open;
    fs.open = function (p, flags, ...rest) {
      const cb = rest[rest.length - 1];
      if (typeof cb === 'function') {
        const pre = rest.slice(0, -1);
        setTimeout(() => {
          try {
            origOpen.call(fs, p, flags, ...pre, function (...args) {
              cb.apply(this, args);
            });
          } catch (err) {
            cb.call(this, err);
          }
        }, OPEN_DELAY_MS);
        return;
      }
      return origOpen.call(fs, p, flags, ...rest);
    };
  }

  /* ---- writer stages: WriteStream prototype events + destroy tap ---- */
  const origCreate = fs.createWriteStream;
  fs.createWriteStream = function (...args) {
    const ws = origCreate.apply(fs, args);
    try {
      const target = typeof args[0] === 'string' ? path.basename(args[0]) : null;
      ws._gsd164Target = target;
      ws._gsd164Bytes = 0;
      const origWrite = ws.write;
      ws.write = function (chunk, ...rest) {
        try {
          if (chunk && typeof chunk.length === 'number') ws._gsd164Bytes += chunk.length;
        } catch {
          /* byte accounting is best-effort only */
        }
        return origWrite.call(ws, chunk, ...rest);
      };
      ws.on('open', () => safeEmit({ ...base(), stage: 'writer-open', target }));
      ws.on('close', () => safeEmit({ ...base(), stage: 'writer-close', target, bytesObserved: ws._gsd164Bytes }));
      ws.on('error', err => safeEmit({ ...base(), stage: 'writer-error', target, errCode: err?.code ?? null }));
    } catch {
      counters.errors += 1;
    }
    return ws;
  };

  const origDestroy = fs.WriteStream.prototype.destroy;
  fs.WriteStream.prototype.destroy = function (...args) {
    try {
      const bytes = this._gsd164Bytes ?? 0;
      if (bytes > 0) {
        safeEmit({ ...base(), stage: 'overflow-detect', target: this._gsd164Target ?? null, byteCount: bytes });
      }
      safeEmit({ ...base(), stage: 'writer-destroy-issued', target: this._gsd164Target ?? null, byteCount: bytes });
    } catch {
      counters.errors += 1;
    }
    return origDestroy.apply(this, args);
  };

  /* ---- reject-emitted + response-written: the RESPONSE SEAM ----
     Both json() and fail() funnel through writeHead → end on
     http.ServerResponse. reject-emitted is stamped at writeHead when the
     keyed 413 reaches the response (the 413 identity carries the attempt
     match); response-written is stamped at end() of THAT SAME response
     object. Never derived from the client side. */
  const origWriteHead = http.ServerResponse.prototype.writeHead;
  http.ServerResponse.prototype.writeHead = function (status, ...rest) {
    try {
      if (Number(status) === 413 && !this._gsd164Reject) {
        /* Server-observed artifact state AT the reject instant — read from
           DATA_DIR/files at the seam itself (basename digests only, redaction
           plane). This is the exact instant the pending-cleanup class is
           judged at; the driver's 25 ms sidecar sampling cannot resolve it. */
        let rejectInstantFiles = null;
        try {
          rejectInstantFiles = fs
            .readdirSync(path.join(process.env.DATA_DIR ?? '', 'files'))
            .map(f => sha16(f));
        } catch {
          rejectInstantFiles = null; // dir may not exist yet — honest null
        }
        const row = {
          ...base(),
          stage: 'reject-emitted',
          statusCode: 413,
          artifactAtReject: rejectInstantFiles === null
            ? { present: null, count: null, note: 'files dir unreadable at the reject instant' }
            : { present: rejectInstantFiles.length > 0, count: rejectInstantFiles.length, digests: rejectInstantFiles },
        };
        this._gsd164Reject = { monoUs: row.monoUs, wall: row.wall };
        safeEmit(row);
      }
    } catch {
      counters.errors += 1;
    }
    return origWriteHead.call(this, status, ...rest);
  };
  const origEnd = http.ServerResponse.prototype.end;
  http.ServerResponse.prototype.end = function (...args) {
    try {
      if (this._gsd164Reject && !this._gsd164Written) {
        this._gsd164Written = true;
        safeEmit({
          ...base(),
          stage: 'response-written',
          statusCode: this._gsd164Reject ? 413 : null,
          rejectEmittedStamp: this._gsd164Reject,
        });
      }
    } catch {
      counters.errors += 1;
    }
    return origEnd.apply(this, args);
  };

  /* Boot identity row. */
  safeEmit({ ...base(), stage: 'proc-boot', role });
}
