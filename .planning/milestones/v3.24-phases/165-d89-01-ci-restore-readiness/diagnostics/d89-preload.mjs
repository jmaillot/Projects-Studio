/* d89-preload.mjs — Phase 165 D89 `--import` observer (inert by gate).
 *
 * Loaded via NODE_OPTIONS=--import on slots launched by the phase driver
 * (`watch`). It reaches BOTH observed processes because the test harness
 * merges ...process.env into the spawned server.js child env
 * (test/helpers/server.mjs:59) — one observer, role-tagged reader (the
 * node:test worker) and writer (the spawned server.js child).
 *
 * Discipline (163 reader-preload precedent):
 *  - INERT unless GSD_165_TRACE=1 AND GSD_165_TRACE_JSONL AND GSD_165_SHAPE
 *    are ALL set. Gate closed = zero side effects.
 *  - A broken observer must never break the observed attempt: setup runs
 *    inside try/catch; an observer throw is recorded then rethrown by the
 *    tap, and return values pass through UNCHANGED.
 *  - Redaction (T-165-02): only sha16 digests of ids/paths leave this
 *    module; no DATA_DIR tree listing, no DSN, no raw 36-char id, no row
 *    contents — presence/shape only, error message+code sanitized.
 *  - Buffered emission: rows flush at 64 rows and at process exit
 *    (per-row appendFileSync on the writer's insert path measurably
 *    perturbs the race being observed — 163 measured this live).
 */
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { DatabaseSync } from 'node:sqlite';

const TRACE = process.env.GSD_165_TRACE === '1';
const OUT = process.env.GSD_165_TRACE_JSONL || null;
const SHAPE = process.env.GSD_165_SHAPE || null;
const SLOT = process.env.GSD_165_SLOT || null;

function roleOf() {
  const a1 = process.argv[1] || '';
  if (a1 === 'server.js' || a1.endsWith('/server.js')) return 'writer';
  if (a1.endsWith('.test.mjs')) return 'reader';
  return 'other'; // the --test runner process — never recorded
}

if (TRACE && OUT && SHAPE) {
  try {
    setup();
  } catch {
    /* a broken observer must never break the observed attempt */
  }
}

function setup() {
  const role = roleOf();
  if (role === 'other') return;
  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  const seq0 = { n: 0 };
  const counters = { recorded: 0, dropped: 0, errors: 0 };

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
    kind: 'd89-trace',
    shape: SHAPE,
    slot: SLOT,
    role,
    pid: process.pid,
    seq: seq0.n++,
    wall: Date.now(),
    monoUs: nowUs(),
  });

  /* Boot identity: gate inputs as booleans only (never values — T-156-01). */
  emit({
    ...base(),
    event: 'proc-boot',
    gate: {
      slotSet: !!SLOT,
      jsonlSet: !!OUT,
      shapeSet: !!SHAPE,
    },
  });

  process.on('exit', () => {
    try {
      flush();
      fs.appendFileSync(OUT, `${JSON.stringify({ ...base(), event: 'proc-exit', counters })}\n`);
    } catch {
      /* nothing else to do at exit */
    }
  });

  /* Statement tap: only statements touching restore_runs / backup_runs.
     The receiver is always preserved; return values pass through unchanged
     and throws are recorded then rethrown. */
  const sha16 = v => crypto.createHash('sha256').update(String(v)).digest('hex').slice(0, 16);
  const tableOf = sql => {
    const s = String(sql).replace(/\s+/g, ' ').trim().toLowerCase();
    if (s.includes('restore_runs')) return 'restore_runs';
    if (s.includes('backup_runs')) return 'backup_runs';
    return null;
  };
  const summarize = res => {
    if (res === undefined || res === null) return { hasRow: false };
    if (Array.isArray(res)) return { rows: res.length };
    if (typeof res === 'object') return { hasRow: true, changes: res.changes ?? null };
    return { primitive: true };
  };
  const record = (op, table, args, res, err) => {
    try {
      emit({
        ...base(),
        event: err ? 'db-error' : 'db',
        op,
        table,
        paramsSha16: args.length ? sha16(JSON.stringify(args)) : null,
        result: err ? null : summarize(res),
        err: err ? { code: err?.code ?? null, message: String(err?.message ?? '').slice(0, 120) } : null,
      });
    } catch {
      /* observation trouble never disturbs the statement */
    }
  };

  const origPrepare = DatabaseSync.prototype.prepare;
  if (typeof origPrepare !== 'function') return;
  DatabaseSync.prototype.prepare = function (sql) {
    const stmt = origPrepare.call(this, sql);
    try {
      const table = tableOf(sql);
      if (!table) return stmt;
      for (const op of ['get', 'all', 'run']) {
        const orig = stmt[op];
        if (typeof orig !== 'function') continue;
        Object.defineProperty(stmt, op, {
          value: function (...args) {
            try {
              const res = orig.apply(this, args);
              record(op, table, args, res, null);
              return res; // return value passes through unchanged
            } catch (err) {
              counters.errors += 1;
              record(op, table, args, undefined, err);
              throw err; // receiver AND throw preserved
            }
          },
          writable: true, configurable: true, enumerable: false,
        });
      }
      return stmt;
    } catch {
      return stmt; // observer trouble never disturbs the statement
    }
  };
}
