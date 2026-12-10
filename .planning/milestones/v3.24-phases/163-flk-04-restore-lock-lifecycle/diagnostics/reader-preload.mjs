/* reader-preload.mjs — Phase 156 diagnostics-only capture preload (FLK-04/FLK-05).
 *
 * Loaded via `NODE_OPTIONS=--import <this file>` on a calibration attempt ONLY.
 * Inert unless ALL of GSD_156_TRACE=1, GSD_156_TRACE_JSONL and GSD_156_BOUNDARY
 * are set — the shipped tree, the red test file and the helper are NEVER edited
 * (D-15/D-21); this module changes zero bytes and observes only an allowlisted,
 * redacted slice of node:sqlite statement traffic:
 *   - role "reader" (the node:test file worker): the actual assertion-side
 *     reads (done poll, :882 lock read, :1002 claims read) with their real
 *     results;
 *   - role "writer" (the fixture's spawned server.js child): the lock claim /
 *     release CAS results, the terminal restore_runs transition, the outbox
 *     enqueue inserts and the delivery-pass statement footprint.
 * The receiver is always preserved; return values pass through unchanged and
 * throws are recorded then rethrown. Only redacted, allowlisted fields are
 * persisted (T-156-01: no raw ctx, recipients, emails, credentials or DSNs —
 * fixture identifiers are sha256-truncated digests).
 */
import fs from 'node:fs';
import crypto from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import process from 'node:process';

const TRACE = process.env.GSD_156_TRACE === '1';
const OUT = process.env.GSD_156_TRACE_JSONL || null;
const BOUNDARY = process.env.GSD_156_BOUNDARY || null;

/* Inert unless explicitly opted in (calibration fallback run only). */
if (TRACE && OUT && BOUNDARY) {
  try {
    setup();
  } catch {
    /* a broken observer must never break the observed attempt */
  }
}

function sha16(v) {
  return crypto.createHash('sha256').update(String(v)).digest('hex').slice(0, 16);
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
  if (a1 === 'server.js' || a1.endsWith('/server.js')) return 'writer';
  if (a1.endsWith('.test.mjs')) return 'reader';
  return 'other'; // the --test runner process — never recorded
}

function setup() {
  const role = roleOf();
  if (role === 'other') return;
  const seq0 = { n: 0 };
  const counters = { recorded: 0, dropped: 0, suppressedRows: 0, errors: 0 };

  /* Buffered emission — per-statement appendFileSync on the writer's insert
     path measurably perturbs the exact commit race this boundary observes
     (observed live: a fallback run lost the race and the fixture test failed
     under instrumentation). Rows are buffered and flushed in batches + at
     exit; a SIGKILL loses the tail and the calibration refuses on the missing
     exit-flush rows, so honesty is preserved (P4). */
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
    boundary: BOUNDARY,
    role,
    pid: process.pid,
    pstart: procStart(),
    seq: seq0.n++,
    wall: Date.now(),
    monoUs: nowUs(),
  });

  /* Boot identity: writer role records the effective-gate ENV INPUTS as
     booleans only (never values — T-156-01). */
  if (role === 'writer') {
    emit({
      ...base(),
      event: 'proc-boot',
      gate: {
        smtpHostPresent: !!process.env.SMTP_HOST,
        mailFromPresent: !!process.env.MAIL_FROM,
      },
    });
  }

  process.on('exit', () => {
    try {
      flush();
      fs.appendFileSync(
        OUT,
        `${JSON.stringify({ ...base(), event: 'proc-exit', counters })}\n`,
      );
    } catch {
      /* nothing else to do at exit */
    }
  });

  const norm = sql => String(sql).replace(/\s+/g, ' ').trim().toLowerCase();
  const parseDedup = k => {
    const m = /^restore-alert:(.+):(.+)$/.exec(String(k ?? ''));
    return m ? { runId: sha16(m[1]), rcpt: sha16(m[2]) } : null;
  };
  const ctxOutcome = ctx => {
    try {
      const o = JSON.parse(ctx);
      return { outcome: o?.outcome ?? null, runId: o?.runId != null ? sha16(o.runId) : null };
    } catch {
      return { outcome: null, runId: null };
    }
  };
  const dOf = v => (v === null || v === undefined ? null : sha16(v));
  const redactRunRow = r => ({
    id: dOf(r.id),
    status: r.status,
    stage: r.stage,
    trigger: r.trigger,
    createdBy: dOf(r.created_by),
    startedAt: r.started_at,
    finishedAt: r.finished_at,
  });
  const redactOutboxRow = r => ({
    id: dOf(r.id),
    dedup: parseDedup(r.dedup_key),
    kind: r.kind,
    status: r.status,
    attempt: r.attempt,
    rcpt: dOf(r.recipient),
    ...(r.ctx !== undefined ? ctxOutcome(r.ctx) : {}),
  });
  const capRows = rows => {
    const CAP = 200;
    if (rows.length > CAP) counters.suppressedRows += rows.length - CAP;
    return rows.slice(0, CAP);
  };

  /* Per-signature aggregation of the done-poll's null ticks — the resolving
     read carries the null-read statistics so the ledger stays bounded. */
  const pollState = new Map(); // key -> {nulls, firstNullWall, lastNullWall}

  /* Allowlist: normalized-SQL prefix → signature + statement op redactor. */
  const TABLE = [
    // ---- reader: the actual assertion reads ----
    {
      sig: 'restore-run-done-poll',
      re: /^select .* from restore_runs where id = \? and status = 'done'$/,
      ops: ['get'],
      params: p => ({ runId: dOf(p[0]) }),
      result: (r, op) =>
        r === undefined || r === null
          ? { present: false }
          : op === 'get'
            ? { present: true, row: redactRunRow(r) }
            : { rows: capRows(r.map(redactRunRow)) },
    },
    {
      sig: 'lock-read-882',
      re: /^select claimed_by from restore_lock where id = 1$/,
      ops: ['get'],
      params: () => null,
      result: r =>
        r === undefined || r === null ? { present: false } : { present: true, claimedBy: dOf(r.claimed_by), claimedAt: r.claimed_at ?? null },
    },
    {
      sig: 'outbox-claims-read',
      re: /^select \* from email_outbox where dedup_key like \? order by recipient/,
      ops: ['all'],
      params: p => ({ likeRunId: dOf(String(p[0] ?? '').replace(/^restore-alert:/, '').replace(/:%$/, '')) }),
      result: r => ({ rows: capRows((r ?? []).map(redactOutboxRow)) }),
    },
    // ---- writer: lock + restore_runs lifecycle ----
    {
      sig: 'lock-held-probe',
      re: /^select claimed_by from restore_lock where id = 1 and claimed_by is not null$/,
      ops: ['get'],
      params: () => null,
      result: r => (r === undefined || r === null ? { present: false } : { present: true, claimedBy: dOf(r.claimed_by) }),
    },
    {
      sig: 'lock-claim-cas',
      re: /^update restore_lock set claimed_by = \?, claimed_at = \? where id = 1 and claimed_by is null$/,
      ops: ['run'],
      params: p => ({ actor: dOf(p[0]), claimedAt: p[1] }),
    },
    {
      sig: 'lock-release-cas',
      re: /^update restore_lock set claimed_by = null, claimed_at = null where id = 1 and claimed_by = \?$/,
      ops: ['run'],
      params: p => ({ actor: dOf(p[0]) }),
    },
    {
      sig: 'restore-run-start',
      re: /^insert into restore_runs \(/,
      ops: ['run'],
      params: p => ({ runId: dOf(p[0]), trigger: p[2], createdBy: dOf(p[6]) }),
    },
    {
      sig: 'restore-run-terminal',
      re: /^update restore_runs set status = \?, stage = \?/,
      ops: ['run'],
      params: p => ({ outcome: p[0] }),
    },
    {
      sig: 'restore-run-trigger-read',
      re: /^select trigger from restore_runs where id = \?$/,
      ops: ['get'],
      params: p => ({ runId: dOf(p[0]) }),
      result: r => (r === undefined || r === null ? { present: false } : { present: true, trigger: r.trigger }),
    },
    // ---- writer: outbox producer ----
    {
      sig: 'restore-outcome-recipients',
      re: /^select distinct u\.email, u\.locale from instance_roles/,
      ops: ['all'],
      params: () => null,
      result: r => ({ rowCount: (r ?? []).length }),
    },
    {
      sig: 'outbox-insert',
      re: /^insert or ignore into email_outbox/,
      ops: ['run'],
      params: p => ({ id: dOf(p[0]), dedup: parseDedup(p[2]), kind: p[3], rcpt: dOf(p[4]), ...(p[5] ? ctxOutcome(p[5]) : {}) }),
    },
    // ---- writer: delivery pass footprint ----
    {
      sig: 'outbox-purge',
      re: /^delete from email_outbox where created_at < \?$/,
      ops: ['run'],
      params: () => null,
    },
    {
      sig: 'outbox-due-select',
      re: /^select \* from email_outbox where status in \('pending', 'failed'\)/,
      ops: ['all'],
      params: () => null,
      result: r => ({ rows: capRows((r ?? []).map(redactOutboxRow)) }),
    },
    {
      sig: 'outbox-attempt-cas',
      re: /^update email_outbox set attempt = attempt \+ 1/,
      ops: ['run'],
      params: p => ({ id: dOf(p[0]), prevAttempt: p[1] }),
    },
    {
      sig: 'outbox-delivered',
      re: /^update email_outbox set status = 'delivered'/,
      ops: ['run'],
      params: p => ({ id: dOf(p[1]), attempt: p[2] }),
    },
    {
      sig: 'outbox-dead',
      re: /^update email_outbox set status = 'dead'/,
      ops: ['run'],
      params: p => ({ id: dOf(p[1]) ?? dOf(p[2]) }),
    },
    {
      sig: 'outbox-failed',
      re: /^update email_outbox set status = 'failed'/,
      ops: ['run'],
      params: p => ({ id: dOf(p[2]) ?? dOf(p[3]) }), // (next, lastError, id, attempt) — id is p[2]
    },
  ];

  const matchSql = sql => {
    const n = norm(sql);
    for (const t of TABLE) if (t.re.test(n)) return t;
    return null;
  };

  const origPrepare = DatabaseSync.prototype.prepare;
  if (typeof origPrepare !== 'function') return;
  DatabaseSync.prototype.prepare = function (sql) {
    const stmt = origPrepare.call(this, sql);
    try {
      const t = matchSql(sql);
      if (!t) return stmt;
      for (const op of t.ops) {
        const orig = stmt[op];
        if (typeof orig !== 'function') continue;
        const sig = t.sig;
        const record = (args, res, err) => {
          const row = {
            ...base(),
            event: 'stmt',
            sig,
            op,
            params: t.params ? t.params(args) : null,
            error: err ? true : undefined,
          };
          if (!err && t.result) row.result = t.result(res, op);
          if (!err && op === 'run' && res && typeof res === 'object') {
            row.changes = res.changes;
            if (res.lastInsertRowid !== undefined) row.lastInsertRowid = res.lastInsertRowid;
          }
          if (sig === 'restore-run-done-poll' && op === 'get') {
            const st = pollState.get(sig) ?? { nulls: 0, firstNullWall: null, lastNullWall: null };
            if (!row.result?.present) {
              st.nulls += 1;
              if (st.firstNullWall === null) st.firstNullWall = row.wall;
              st.lastNullWall = row.wall;
              pollState.set(sig, st);
              if (st.nulls > 1) return; // first null marks poll start; later ticks are counted only
            } else {
              row.nullPoll = { count: st.nulls, firstWall: st.firstNullWall, lastWall: st.lastNullWall };
            }
          }
          emit(row);
        };
        Object.defineProperty(stmt, op, {
          value: function (...args) {
            try {
              const res = orig.apply(this, args);
              record(args, res, null);
              return res;
            } catch (err) {
              counters.errors += 1;
              record(args, undefined, err);
              throw err; // preserve receiver, return AND throw
            }
          },
          writable: true,
          configurable: true,
          enumerable: false,
        });
      }
      return stmt;
    } catch {
      return stmt; // observer trouble never disturbs the statement
    }
  };
}
