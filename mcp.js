/* =====================================================================
   MCP — Model Context Protocol endpoint (/mcp) over streamable HTTP.

   A non-interactive programmatic surface for AI agents (OpenCode & co),
   scoped to ONE workspace through a personal API key (psk_live_…). The
   key is generated from the Settings > API keys card after a full
   login + 2FA browser session; only the key's sha256 hash (same
   discipline as session tokens) is stored, in the api_keys table.

   D-12: ZERO runtime dependencies — the protocol below (JSON-RPC 2.0
   over one HTTP POST per message, mcp-session-id header, initialize →
   initialized notification → tools/list → tools/call) is implemented
   by hand on Node built-ins, exactly like oidc.js and totp.js. The
   2025-06-18 streamable-HTTP shape spoken here is what every official
   MCP client emits; `initialize` echoes the client's protocol version
   and tools/list advertises the frozen surface below. GET (the optional
   server→client SSE stream) answers 405: this server never pushes.

   Tool writes go through the same discipline as every doc mutation:
   begin-immediate transaction, JSON.parse(stored doc), edit,
   revision+1 commit — so an agent edit and a browser sync never race.
   Every tool call is audited into audit_log with a `mcp.` action prefix
   and rate-limited per key (60 req/min).

   Future Postgres migration: nothing here touches sqlite beyond the
   passed-in `db` handle and the small SQL subset below — the doc is
   read and written as one opaque JSON column, exactly like server.js.
   ===================================================================== */
import crypto from 'node:crypto';
import { searchTasks, syncTaskFts } from './db-adapter.mjs';
import { CAP, capabilitiesFor } from './roles.js'; // pure instance-roles funnel (D-09/D-12): capabilitiesFor + CAP constants, no deps of its own
/* [127-01] The ONE query sanitization path (D-13/D-15, pinned by
   test/search-terms-drift.test.mjs): raw agent query → pre-folded
   [a-z0-9]+ tokens ≥2 chars. Never a fourth inline fold, never raw
   input into searchTasks (T-127-02). */
import { searchTerms } from './search-terms.mjs';
/* [65-05, T-65-11] The ONE tree validator/normalizer (the same module the
   mergeClientDoc funnel uses) — MCP writes are not a trusted bypass. */
/* [Phase 144, D-144-5] The subtree arithmetic — effectiveMinutes and the
   moved subtaskEffectiveMinutes are the ONLY totals mcp.js may use. */
import { effectiveMinutes, normalizeTaskSubtasks, subtaskEffectiveMinutes, validateSubtree } from './src/core/subtree.js';
/* [Phase 144, D-144-1] Row coordinates for task_time: the policy's own
   inventory (root + flat subtasks), never a hand traversal. */
/* [Phase 144, D-144-3] The write seam composes the SAME policy the REST
   funnel runs: field validation, the actor-tz "today" and the singleton
   append diff. Codes are TIME_ERR's frozen inventory. */
import { TIME_ERR, diffTimeEntries, subtreeTimeEntries, timeToday, validateTimeFields } from './src/core/time-entry-policy.js';
/* [Phase 144, D-144-8] The project time model — selection and rollup are
   the shared modules; mcp.js only composes their returned buckets. */
import { parseTimeRange, rollupTimeRows, selectProjectTimeRows } from './src/core/project-time.js';
/* F17 (phase 190): the ONE fail-closed per-run backup visibility predicate —
   the same module server.js runs (parity by construction, no replica). */
import { backupRunVisible, parseRunScope } from './src/core/backup-visibility.js';
/* [66-01] The ONE template sanitizer/funnel sink — the same module
   mergeClientDoc/normalizeDoc run; MCP-authored docs are not a trusted
   bypass for doc.templates[] either (T-66-02). */
import {
  /* [126-02] The pure instantiation builders — the ONE instantiation path the
     UI uses; the MCP instantiators land through them for byte-parity (one tx,
     one activity row, same key/seq semantics). */
  instantiateTemplate,
  landInstantiation,
  normalizeTemplatesData,
} from './src/core/templates.js';
/* [126-01] The saved-view blob whitelist + sanitizer — the ONE tracked module
   (server.js imports it too); run_view sanitizes and describes through it
   rather than hand-copying a third VIEW_BLOB_KEYS list. */
import { NAMED_VIEW_KEYS, sanitizeViewBlob, VIEW_BLOB_KEYS } from './src/core/savedViews.js';
/* [T-75-16, Phase 75] The ONE canonicalizing domain funnel + the boot-frozen
   invite list — the MCP door composes the same exact-membership pipeline as
   the server doors; it is NOT a trusted bypass for ALLOW_INVITE_DOMAINS. */
import { INVITE_DOMAINS, emailDomainRefusal } from './domains.js';

/* The stored vocabulary (src/core/constants.js STATUSES / PRIOS ids). The ids
   are what the document holds — this module reads and writes them verbatim,
   never a display name. */
export const MCP_STATUSES = ['backlog', 'todo', 'progress', 'review', 'done'];
/* [127-01] Broad-FTS pre-selection cap (D-127-2): rank truncation BEFORE
   in-JS filtering creates false negatives, so the advanced search fetches
   up to 1000 ranked hits — ORDER BY precedes LIMIT on both engines, the
   ordering survives. Passed explicitly: forgetting it silently gets the
   adapter default of 30. */
export const FTS_MATCH_CAP = 1000;
export const MCP_PRIORITIES = ['none', 'urgent', 'high', 'medium', 'low']; // 'none' = UI-canonical cleared value (PRIOS, constants.js)
/* Project lifecycle ids (src/core/constants.js PSTAT). */
export const MCP_PROJECT_STATUSES = ['planning', 'active', 'risk', 'hold', 'complete'];
/* Color keys (src/core/constants.js PCOLORS) — projects store the key, teams the mapped value. */
export const MCP_COLORS = ['indigo', 'blue', 'violet', 'teal', 'rose', 'amber', 'green', 'slate'];
export const MCP_COLOR_VARS = {
  indigo: '#5A67D8',
  blue: '#3B82C4',
  violet: '#8662C9',
  teal: '#23918A',
  rose: '#C54B78',
  amber: '#C48A1E',
  green: '#3D8E5F',
  slate: '#6B7280',
};
/* The label catalog (src/core/constants.js LABELS ids). Task documents store
   label ids, never free strings — this is the closed vocabulary. The original
   product catalog plus the infrastructure/migration set (2026-11-10). */
export const MCP_LABELS = [
  'design',
  'frontend',
  'backend',
  'research',
  'content',
  'bug',
  'qa',
  'growth',
  'assessment',
  'preparation',
  'migration',
  'validation',
  'identity',
  'email',
  'licensing',
  'network',
  'security',
  'backup',
  'documentation',
  'vendor',
];
/* Dual-shape label catalog reader (D-126-3, D-126-7): a materialized
   doc.data.labels table wins (constant copy + delta); an unmigrated workspace
   reads the constant fallback shaped as objects { id, name: id }. Legacy
   bare-string table entries map to { id: s, name: s } — task labels[] stores
   plain strings, so reads tolerate both shapes. */
const labelsCatalog = doc => {
  const table = Array.isArray(doc?.data?.labels) ? doc.data.labels.filter(Boolean) : [];
  const rows = table.length ? table : MCP_LABELS.map(id => ({ id, name: id }));
  return rows.map(r => {
    const row = typeof r === 'string' ? { id: r, name: r } : { id: r.id, name: r.name || r.id };
    if (typeof r === 'object' && r?.color !== undefined) row.color = r.color;
    return row;
  });
};
/* Recurrence values exactly as the client stores them (actions.js RECUR_DAYS). */
export const MCP_RECUR = ['Daily', 'Weekly', 'Every 2 weeks', 'Monthly'];
/* Effective workspace prefs defaults (src/core/store.js DEFAULT_PREFS). store.js
   is browser-gated (its import chain touches `document`), so mcp.js hand-mirrors
   the constant — the same discipline MCP_LABELS keeps for constants.js LABELS.
   get_prefs merges doc.prefs over these; per-user overrides live client-side. */
export const MCP_DEFAULT_PREFS = {
  theme: 'system',
  accent: 'indigo',
  side: 'comfortable',
  density: 'comfortable',
  weekStart: 1,
  dateFmt: 'MMM d',
  tz: '(GMT-07:00) Pacific Time',
  motion: 'system',
  home: 'home',
  openTasks: 'drawer',
  name: 'Tanjim Islam',
  title: 'Head of Product',
};
const DUE_RE = /^\d{4}-\d{2}-\d{2}$/;
/* Local-calendar YYYY-MM-DD — the `today` anchor the template builders use
   to resolve dueOffsetDays/startOffsetDays (offsetIso, src/core/templates.js). */
const isoDay = t => {
  const x = new Date(t);
  return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`;
};
const PROTOCOL_VERSION = '2025-06-18';

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

/* ------------------------- API keys (psk_live_) ------------------------- */

export const API_KEY_PREFIX = 'psk_live_';
export const API_KEY_DAYS = [30, 90, 365]; // expiry is mandatory — no permanent keys
export const API_KEY_SCOPES = ['read', 'write'];

/* [Phase 185, MED-03, T-185-05] Per-key live-session bound for the MCP
   registry. Strictly BELOW the 60 req/min per-key rate limit (mcp.js
   handle POST branch) so the cap is reachable inside one rate-limit window —
   the audit sketch's 64 was masked by the 60/min limit before it could ever
   fire. Counted per ctx.key.id (never global) at every initialize; DELETE,
   the idle sweep and scope-drop all remove entries, so slots self-heal. */
const MAX_SESSIONS_PER_KEY = 32;

/* [Phase 185, MED-03, T-185-06] Per-user bound on ACTIVE (live) API keys:
   revoked_at is null AND expires_at is in the future. Deliberately ABOVE the
   ~41 live keys test/mcp.test.mjs mints for its single owner account, so the
   existing suite is untouched (the audit sketch's 20 would break ~30 of its
   tests from around line 1047 — documented deviation); it still bounds the
   unbounded-key-creation growth vector. Enforced in server.js POST /api/keys
   AFTER the validation/membership checks (400/403 stay first). */
export const API_KEY_MAX_PER_USER = 64;

/* One-shot generation: the raw key is returned exactly once and only its
   sha256 hash, a display prefix and metadata ever hit the database. */
export function generateApiKey() {
  const key = API_KEY_PREFIX + crypto.randomBytes(32).toString('base64url');
  return { key, prefix: key.slice(0, API_KEY_PREFIX.length + 8), hash: sha256hex(key) };
}

function sha256hex(s) {
  return crypto.createHash('sha256').update(s).digest('hex');
}

export const validKeyDays = d => (API_KEY_DAYS.includes(Number(d)) ? Number(d) : null);
export const validKeyScope = s => (API_KEY_SCOPES.includes(s) ? s : null);

/* ------------------------------ module ---------------------------------- */
/* createMcp(deps) keeps this file free of imports from server.js (no
   circular deps). server.js passes its primitives once at boot; everything
   doc-shaped is done here against the same stored-document discipline. */
export function createMcp(deps) {
  const {
    db,
    now,
    uid,
    clientIp,
    logInfo,
    logWarn,
    tooMany,
    maxBody,
    ROLE_RANK,
    superAccess,
    getRunState,
    membershipOf,
    verifyChecksum,
    projectPermFor,
    teamsOfMember,
  } = deps;

  /* Session registry: mcp-session-id → { ctx, scope }. The session is
     bound to the key that created it — a request presenting session X with a
     DIFFERENT key is rejected, so a leaked session id grants nothing. */
  const sessions = new Map();

  /* [129-01] Workspace resource URI (D-129-3): stable per-workspace form. */
  const wsResourceUri = wsId => `projects-studio://workspace/${wsId}`;

  /* [129-01] SSE frame writer (D-129-2): one data: frame, Node built-ins only
     (res.write of a JSON payload + blank line). Fire-and-forget — never
     awaited, so a slow subscriber can never delay a POST reply or a tx; a
     throwing write marks the corpse (res = null) and the plan-02 sweep drops
     the entry at its next pass. */
  function sseWrite(e, frame) {
    if (!e.res) return;
    try {
      e.res.write(`data: ${JSON.stringify(frame)}\n\n`);
      e.lastActivity = Date.now();
    } catch {
      e.res = null; // corpse — sweep cleans it (D-129-2)
    }
  }

  /* [129-02] Delivery (D-129-5): the visibility filter runs PER-DELIVERY,
     never cached in the queue — key still live (the stream persists between
     requests, so the api_keys row is re-checked on every delivery),
     scope still read-capable (read is the floor — read|write both pass),
     still ws-bound (re-checked per frame even though emit already filtered),
     and ops events additionally gate ctx.caps at delivery — the Phase 128
     revocation semantics extended to the stream (T-128-03 discipline: caps
     never served from the session cache). Async because the checks hit the
     db; emit fires it and FORGETS it (D-129-2) — the .catch at the call
     site swallows a db outage so a failed filter pass can never reject into
     the write path. */
  async function deliver(e) {
    if (!e.res || !e.queue.length) return;
    const keyRow = await db.get('select revoked_at, expires_at, scope from api_keys where id = ?', [e.ctx.key.id]);
    if (!keyRow || keyRow.revoked_at || keyRow.expires_at <= now()) return; // key no longer live — no further frames
    /* WR-01 fix (review): validKeyScope already coerces (matching the
       funnel's :325 posture), so the separate null-guard is dead —
       collapse to the single coerced read-floor check. */
    /* Coerced read-floor check (read-capable: read|write both fine, read is the floor). */
    validKeyScope(keyRow.scope) || 'read';
    const frames = e.queue.splice(0);
    /* Ops frames gate on FRESH caps — computed once per delivery run, only
       when an ops frame is actually pending (never cached). */
    const caps = frames.some(f => f.kind === 'backup-state-changed') ? await computeCaps(e.ctx.user) : null;
    for (const f of frames) {
      if (f.workspaceId && f.workspaceId !== e.ctx.ws.id) continue; // ws-bound, per delivery
      if (f.kind === 'backup-state-changed' && !(caps && caps.BACKUP_MANAGE)) continue;
      sseWrite(e, {
        jsonrpc: '2.0',
        method: 'notifications/resources/updated',
        /* Hollow by construction (D-129-4/PUSH-04): params built FIELD-BY-FIELD
           — allowed keys exactly uri, kind, ts; an event object is never
           spread. Instance-scoped events (workspaceId null) carry a null uri. */
        params: { uri: f.workspaceId ? wsResourceUri(f.workspaceId) : null, kind: f.kind, ts: f.ts },
      });
      if (!e.res) return; // corpse mid-drain — stop writing
    }
  }

  /* [129-01] Emit (D-129-2/D-129-4): fire-and-forget append to every
     subscribed session of that workspace, then immediate delivery. Hollow
     payload {workspaceId, kind, ts} — nothing else (PUSH-04 by construction).
     [129-02] Instance-scoped events (workspaceId null, D-129-6) enqueue for
     ALL subscribed sessions — the ctx.caps gate at delivery is their only
     gate. Workspace events keep the enqueue-side ws binding so the queue
     never holds another workspace's event (D-129-4 coarse rule). Callers
     MUST run this AFTER commit, outside the tx. */
  function emit(workspaceId, kind) {
    const ts = now();
    for (const [, e] of sessions) {
      if (!e.subscribed) continue;
      if (workspaceId && e.ctx.ws.id !== workspaceId) continue;
      e.queue.push({ workspaceId, kind, ts });
      if (e.queue.length > 32) e.queue.shift(); // ring cap 32, oldest dropped (D-129-5)
      deliver(e).catch(() => {}); // fire-and-forget (D-129-2) — never awaited by the write path
    }
  }

  /* [129-02] Idle sweep (D-129-1): 30-minute TTL over the in-memory
     lastActivity stamp, one 60 s tick owned by the MCP module. The
     stamp-check + delete + stream end run SYNCHRONOUSLY in the same tick —
     a session that authenticated between snapshot and kill cannot exist
     (single-threaded JS, research pitfall 5). A corpse (res nulled by a
     throwing write, D-129-2) dies here too and never resurrects: the entry
     itself is deleted. unref'd so the timer never holds the event loop open
     on process exit. NO heartbeat frames anywhere (D-129-1). The knobs ride
     the existing createMcp deps seam — the lifecycle fixtures shorten them;
     production defaults live here. */
  const SWEEP_TICK_MS = Number(deps.sweepTickMs) || 60_000;
  const SWEEP_TTL_MS = Number(deps.sweepTtlMs) || 30 * 60 * 1000;
  const sweep = setInterval(() => {
    const cutoff = Date.now() - SWEEP_TTL_MS;
    for (const [sid, e] of sessions) {
      if (e.lastActivity >= cutoff) continue;
      if (e.res) {
        try {
          e.res.end();
        } catch {
          /* client already gone — nothing to flush */
        }
        e.res = null;
      }
      sessions.delete(sid);
    }
  }, SWEEP_TICK_MS);
  sweep.unref?.();

  /* ----------------------------- auth ---------------------------------- */
  /* Instance-role capabilities (Phase 128, OPS-01): the SAME funnel REST
     uses — exact server.js userCapabilities query shape — resolved through
     roles.js capabilitiesFor (D-09/D-12). NEVER cached: computeCaps is
     called on EVERY request, so an instance_roles revocation applies on
     the very next call (T-128-03 — the sessions Map below must never
     serve stale caps). SUPER_ACCESS rides deps (single sentinel, server.js
     boot) — never re-read from process.env here. */
  async function computeCaps(user) {
    const rows = await db.all('select role from instance_roles where user_id = ?', [user.id]);
    const caps = capabilitiesFor(
      user?.is_instance_admin === 1,
      rows.map(r => r.role),
    );
    return {
      BACKUP_MANAGE: caps.includes(CAP.BACKUP_MANAGE),
      RESTORE_USE: caps.includes(CAP.RESTORE_USE),
      isInstanceAdmin: user?.is_instance_admin === 1,
      SUPER_ACCESS: superAccess === true,
    };
  }

  async function authenticate(req) {
    const m = /^Bearer\s+(.+)$/i.exec(String(req.headers['authorization'] || ''));
    if (!m) return { status: 401, code: 'mcpUnauthorized', message: 'Missing bearer token' };
    const row = await db.get('select * from api_keys where key_hash = ?', [sha256hex(m[1].trim())]);
    if (!row || row.revoked_at) return { status: 401, code: 'mcpUnauthorized', message: 'Invalid or revoked API key' };
    if (row.expires_at <= now()) return { status: 401, code: 'mcpUnauthorized', message: 'API key expired' };
    const user = await db.get('select * from users where id = ?', [row.user_id]);
    const ws = await db.get('select id, slug, name, color, archived from workspaces where id = ?', [row.workspace_id]);
    const membership = await db.get('select * from memberships where workspace_id = ? and user_id = ?', [row.workspace_id, row.user_id]);
    if (!user || !ws || !membership) return { status: 401, code: 'mcpUnauthorized', message: 'API key no longer valid' };
    /* [185-01] Archived-workspace freeze (T-185-01/T-185-03, REST parity
       server.js requireWorkspace): the 401 existence/membership refusal stays
       FIRST, the 403 archived check SECOND — same order as the REST funnel.
       No operator carve-out: MCP keys are membership-bound. The row is
       re-read per request (never cached), so unarchive restores the same
       bearer key with no re-creation. */
    if (ws.archived === 1) return { status: 403, code: 'mcpWorkspaceArchived', message: 'This workspace is archived' };
    const caps = await computeCaps(user);
    /* Throttled last-used stamp: one write per minute at most, never per
       request — the settings card shows "last used" without a write storm. */
    if (!row.last_used_at || row.last_used_at < now() - 60_000) {
      await db.run('update api_keys set last_used_at = ? where id = ?', [now(), row.id]);
    }
    return { key: row, user, ws, membership, scope: validKeyScope(row.scope) || 'read', caps };
  }

  function fail(res, status, code, message) {
    if (!res.headersSent) {
      const payload = JSON.stringify({ error: message, code });
      res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
      res.end(payload);
    } else res.end();
  }

  function readJsonBody(req) {
    return new Promise((resolve, reject) => {
      let size = 0;
      const chunks = [];
      let overflow = null;
      req.on('data', chunk => {
        if (overflow) return;
        size += chunk.length;
        if (size > maxBody) {
          overflow = new Error('Request body too large');
          return;
        }
        chunks.push(chunk);
      });
      req.on('end', () => {
        if (overflow) return reject(overflow);
        if (!chunks.length) return resolve(null);
        try {
          resolve(JSON.parse(Buffer.concat(chunks).toString('utf8')));
        } catch {
          reject(new Error('Invalid JSON body'));
        }
      });
      req.on('error', reject);
    });
  }

  /* --------------------------- audit trail ------------------------------ */
  /* Every tool call lands in the append-only audit_log in the same
     discipline as the session-revocation writers (snapshot columns, no
     FKs). Reads AND writes both — the point is "what did the agent do". */
  async function audit(ctx, ip, action, targetName) {
    try {
      await db.run(
        'insert into audit_log (id, actor_id, target_id, action, session_count, ip, workspace_id, actor_name, actor_email, target_name, target_email, created_at) values (?,?,?,?,?,?,?,?,?,?,?,?)',
        [uid(), ctx.user.id, ctx.key.id, action, 0, ip, ctx.ws.id, ctx.user.name, ctx.user.email, targetName || 'mcp', 'api-key', now()],
      );
    } catch (err) {
      logWarn(`mcp audit ${action}: ${err.message}`);
    }
  }

  /* ------------------------- document access ----------------------------- */
  async function loadDoc(ws) {
    const row = await db.get('select doc from workspaces where id = ?', [ws.id]);
    return row ? JSON.parse(row.doc) : null;
  }

  /* The same shape as server.js's PUT path: one immediate transaction,
     one JSON parse of the CURRENT row, one revision bump. Never a blind
     overwrite of a row read outside the transaction.
     SEARCH (Phase 58, D-10/Pitfall 1): the MCP mirror write path syncs the
     task_fts shadow index INSIDE this same transaction through the tx scope
     — without this call, every MCP-created/edited task would be invisible
     to search. storedDoc is snapshotted BEFORE the edit mutates the parsed
     doc in place, otherwise the diff would compare the doc with itself. */
  async function writeDoc(ws, edit) {
    /* [129-01] The tx body is UNCHANGED — the emit hook lives AFTER the tx
       resolves, outside it (D-129-2): emitting inside would fire on rollback
       paths too (research pitfall 2). Fire-and-forget, never awaited. */
    const doc = await db.tx(async scope => {
      /* Phase 191 cross-writer hardening (out-of-scope observation, closed in
         the v3.31 debt pass): the row read carries its revision and the UPDATE
         is conditional on it — a concurrent writer (REST doc-PUT or another
         MCP write) that bumped the revision first makes this write affect
         zero rows instead of silently overwriting its work. */
      const row = await db.get('select doc, revision from workspaces where id = ?', [ws.id]);
      if (!row) throw new Error('Workspace not found');
      const doc = JSON.parse(row.doc);
      const storedDoc = JSON.parse(JSON.stringify(doc));
      await edit(doc);
      /* [65-05, T-65-11] MCP writes face the SAME tree authority as the
         doc-PUT funnel — the shared whole-array gate rejects a cycle or a
         depth overflow WHOLESALE (the throw rolls the tx back, so nothing
         is written), then the shared lazy heal normalizes shape (dangling
         parentId → root, missing/junk position → array index, legacy flat
         entries gain id/parentId/position). No second validator: this is
         subtree.validateSubtree/normalizeTaskSubtasks, the exact
         definitions mergeClientDoc runs. */
      for (const t of Array.isArray(doc?.data?.tasks) ? doc.data.tasks : []) {
        if (!t || typeof t !== 'object') continue;
        const verdict = validateSubtree(Array.isArray(t.subtasks) ? t.subtasks : []);
        if (!verdict.ok) {
          throw toolError(
            `${verdict.code} — ${verdict.code === 'subtaskCycle' ? 'that change would create a subtask cycle' : 'subtasks cannot nest deeper than five levels'}`,
          );
        }
        normalizeTaskSubtasks(t, () => uid('s'));
      }
      /* [66-01, T-66-02] Templates face the SAME sink — normalizeTemplatesData
         is the one validator (sanitizeTemplate whitelist, embedded-tree gate,
         D-03 position renumber); a cyclic embedded template tree rejects
         wholesale (the throw rolls the tx back, so nothing is written). The
         sink's funnel error is surfaced as a tool error, mirroring the
         Phase 65 gate shape above. */
      try {
        normalizeTemplatesData(doc.data, () => uid('s'));
      } catch (err) {
        throw toolError(
          err.code
            ? `${err.code} — ${err.code === 'subtaskCycle' ? 'that change would create a subtask cycle' : 'subtasks cannot nest deeper than five levels'}`
            : err.message,
        );
      }
      const upd = await db.run('update workspaces set doc = ?, revision = revision + 1, updated_at = ? where id = ? and revision = ?', [
        JSON.stringify(doc),
        now(),
        ws.id,
        row.revision,
      ]);
      if (upd.changes === 0) {
        const fresh = await db.get('select revision from workspaces where id = ?', [ws.id]);
        throw toolError(`workspaceChanged — the workspace changed elsewhere${fresh ? ` (current revision ${fresh.revision})` : ''}; re-read and retry`);
      }
      await syncTaskFts(scope, ws.id, storedDoc, doc);
      return doc;
    });
    /* [129-01] Post-commit, outside the tx (D-129-2): one workspace-changed
       event per committed write. Only runs when the tx resolved. */
    emit(ws.id, 'workspace-changed');
    return doc;
  }

  function toolError(message) {
    const err = new Error(message);
    err.mcpToolError = true;
    return err;
  }

  /* [Phase 144, D-144-2] The frozen TIME_ERR codes with their existing
     English refusal text (byte-mirror of src/locales/en.json err.* — the
     house constant-mirror discipline; MCP carries no locale loader). */
  const TIME_ERR_TEXT_144 = {
    timeEntryMinutes: 'Minutes must be a whole number between 1 and 1440',
    timeEntryDate: 'Use a real date that is not in the future',
    timeEntryNote: 'Notes are limited to 500 characters',
    timeEntryInvalid: 'That time entry change is not valid',
    timeEntryForbidden: 'You can only change your own time entries',
    timeEntryProjectArchived: 'This project is archived — its time entries are read-only',
  };
  const keyedTimeToolError = code => toolError(`${code} — ${TIME_ERR_TEXT_144[code] || TIME_ERR_TEXT_144.timeEntryInvalid}`);

  /* [Phase 128] Hand mirror of the REST team-name resolver (server.js:4843) —
     the house constant-mirror discipline (cf. MCP_DEFAULT_PREFS above): the
     MCP layer never imports server.js, so this 5-line pure fn is duplicated
     verbatim. Defensive parse: a doc failure yields an EMPTY map, never a
     throw. NO JSON-in-SQL anywhere (pg parity, TEAM-08). */
  function docTeamNames(doc) {
    try {
      return new Map((JSON.parse(doc)?.data?.teams || []).filter(t => t?.id).map(t => [t.id, t?.name || null]));
    } catch {
      return new Map();
    }
  }

  /* [Phase 128, D-128-2/T-128-05] THE one governance row loader. The query is
     the VERBATIM replica of the REST group-mappings GET (server.js:9559-9571):
     LEFT JOIN workspaces, correlated memberships count with EXACT equality on
     the group provenance — never a fuzzy pattern-match, which would inflate
     live_members; team rows never enter the count. Projection computed in JS
     exactly like server.js:9573-9607; teamName resolution parses one doc per
     distinct live workspace carrying a team_id. Both governance tools consume
     THESE rows — list_governance_findings is a derived projection of the same
     row set: no second query, no second data source, no dump duplication. */
  async function governanceMappingRows() {
    const raw = await db.all(
      "select gm.id, gm.group_guid, gm.workspace_id, gm.role, gm.kind, gm.label, gm.team_id, gm.created_at, gm.updated_at, w.name as workspace_name, w.slug as workspace_slug, w.id is not null as ws_exists, w.archived as ws_archived, (select count(*) from memberships mm where mm.workspace_id = gm.workspace_id and mm.provenance = 'group:' || gm.group_guid) as live_members from group_mappings gm left join workspaces w on w.id = gm.workspace_id order by gm.created_at desc",
    );
    const teamWsIds = [...new Set(raw.filter(r => r.team_id && r.ws_exists && r.ws_archived !== 1).map(r => r.workspace_id))];
    const teamMaps = new Map();
    for (const wid of teamWsIds) {
      const wr = await db.get('select doc from workspaces where id = ?', [wid]);
      teamMaps.set(wid, docTeamNames(wr?.doc));
    }
    const mappings = raw.map(r => ({
      id: r.id,
      groupGuid: r.group_guid,
      workspaceId: r.workspace_id,
      workspaceName: r.ws_exists ? r.workspace_name : null, // dead row: never a fake name (REST parity, server.js:9580)
      workspaceSlug: r.ws_exists ? r.workspace_slug : null,
      role: r.role,
      kind: r.kind,
      teamId: r.team_id ?? null,
      teamName: r.team_id && teamMaps.get(r.workspace_id)?.has(r.team_id) ? teamMaps.get(r.workspace_id).get(r.team_id) : null,
      teamMissing: r.team_id != null && !teamMaps.get(r.workspace_id)?.has(r.team_id),
      label: r.label, // raw — REST stays dumb data (server.js:9589)
      createdAt: r.created_at,
      updatedAt: r.updated_at,
      dead: !r.ws_exists || r.ws_archived === 1,
      deadReason: !r.ws_exists ? 'workspace-deleted' : r.ws_archived === 1 ? 'workspace-archived' : null,
      liveMembers: r.live_members,
    }));
    return { mappings, raw };
  }

  /* [Phase 128, D-128-1] The HARDENED governance gate: isInstanceAdmin AND
     SUPER_ACCESS truthy at boot. Deliberately STRICTER than REST's
     isInstanceAdmin-alone guard (server.js:9556-9558) — this divergence is a
     DOCUMENTED FEATURE (128-CONTEXT D-128-1), never to be "fixed" to match
     REST: MCP must never become a SUPER_ACCESS bypass. Composition only —
     no BACKUP_MANAGE or instance ROLE enters this gate. */
  function requireGovernanceCaps(ctx) {
    if (!ctx.caps || ctx.caps.isInstanceAdmin !== true || ctx.caps.SUPER_ACCESS !== true)
      throw toolError('Governance reads require the instance admin and the SUPER_ACCESS boot flag');
  }

  /* --------------------------- visibility -------------------------------- */
  /* [2026-11-07 D-49-2/D-49-4, 2026-11-08 D-50-5, 2026-11-09 Phase 53 (53-01)]
     Mirror of memberCanReadProject (server.js) without the server import:
     boolean private flag ∨ access list ∨ LIVE team link (the same D-50-5
     third term — p.teams is read again). The admin/owner exemption stays
     (server hiddenFor keeps the same bypass); the legacy p.access spelling
     stays retired. Computed per call — never cached across requests.
     [53-01, D-03] The 53-01 per-team permission keys ride INSIDE p.perms as
     'team:'+teamId (no top-level field) and gate CONTENT WRITES only —
     visibility stays boolean, so this mirror needs NO perm-tier logic; its
     agreement with the server funnel is pinned per-actor in test/mcp.test.mjs
     (53-01 parity rows, VISIBILITY_MODEL/MIRROR_MODEL team-perm cells). */
  async function canReadProject(ctx, p) {
    if (!p || typeof p !== 'object') return false;
    if ((ROLE_RANK[ctx.membership.role] || 0) >= ROLE_RANK.admin) return true;
    if (p.private !== true) return true;
    const mid = ctx.membership.member_id;
    if (!mid) return false;
    if (Array.isArray(p.members) && p.members.includes(mid)) return true;
    /* D-50-5: resolve the caller's LIVE team ids from team_members (user_id
       space) and intersect with p.teams — the exact term server.js resolves. */
    const pTeams = Array.isArray(p.teams) ? p.teams.filter(t => typeof t === 'string' && t) : [];
    if (!pTeams.length) return false;
    const rows = await db.all('select team_id from team_members where workspace_id = ? and user_id = ?', [ctx.ws.id, ctx.membership.user_id]);
    const mine = new Set(rows.map(r => r.team_id));
    return pTeams.some(t => mine.has(t));
  }

  const tasksOf = doc => (Array.isArray(doc?.data?.tasks) ? doc.data.tasks : []).filter(t => t?.id);
  const projectsOf = doc => (Array.isArray(doc?.data?.projects) ? doc.data.projects : []).filter(p => p?.id);

  async function visibleProjects(ctx, doc) {
    const out = [];
    for (const p of projectsOf(doc)) {
      if (!p.archived && (await canReadProject(ctx, p))) out.push(p);
    }
    return out;
  }

  /* A task is readable iff its project is (every task belongs to a project;
     a project-less task is treated as invisible rather than leaked). */
  async function readableProjectIds(ctx, doc) {
    const ok = new Set();
    for (const p of projectsOf(doc)) {
      if (!p.archived && (await canReadProject(ctx, p))) ok.add(p.id);
    }
    return ok;
  }

  async function visibleTasks(ctx, doc) {
    const ok = await readableProjectIds(ctx, doc);
    return tasksOf(doc).filter(t => !t.archived && ok.has(t.project));
  }

  /* [185-REVIEW WR-01] RedactDoc parity for row/label projections (server.js
     hiddenFor/hiddenTaskIds → redactDoc): the hidden set is EXACTLY the
     projects the caller cannot read (hidden-private). Archived projects are
     NOT hidden — redactDoc keeps serving them — so their history stays
     visible. readableProjectIds' `!p.archived` term is the task/tool
     ADDRESSING predicate (list_tasks/get_task), never a row-redaction
     predicate. Extracted once so list_notifications, list_activity and
     list_labels cannot drift. */
  async function hiddenProjectIds(ctx, doc) {
    const hidden = new Set();
    for (const p of projectsOf(doc)) {
      if (!(await canReadProject(ctx, p))) hidden.add(p.id);
    }
    return hidden;
  }

  /* Two-term row filter mirroring redactDoc's activity/notifs term
     (server.js): a row drops when its `project` is hidden OR its `task`'s
     stored project is hidden. Unknown/deleted project ids and unknown/
     deleted task ids are kept (redactDoc keeps whatever is not in the
     hidden sets); a task-only row whose stored task has no project is
     kept (hiddenProjects.has(undefined) is false server-side too). */
  function hiddenRowFilter(hidden, doc) {
    const taskProject = new Map(tasksOf(doc).map(t => [t.id, t.project]));
    return r => {
      if (!r) return false;
      if (r.project != null && hidden.has(r.project)) return false;
      if (r.task != null) {
        const pid = taskProject.get(r.task);
        if (pid != null && hidden.has(pid)) return false;
      }
      return true;
    };
  }

  async function findVisibleTask(ctx, id, doc) {
    const ok = await readableProjectIds(ctx, doc);
    const t = tasksOf(doc).find(t => t.id === id);
    if (!t || t.archived || !ok.has(t.project)) throw toolError(`Task not found: ${id}`);
    return t;
  }

  /* [Phase 144] Time-tool task refs: the exact opaque id first (existing
     findVisibleTask behavior — untouched), then an exact case-folded stored
     full task key (e.g. KAN-104) so an agent can address work the way the
     UI prints it. No fuzzy match, no global lookup. Same visibility and
     archived refusals as the id path. */
  async function findVisibleTaskRef(ctx, ref, doc) {
    const ok = await readableProjectIds(ctx, doc);
    const fold = s => String(s || '').toUpperCase();
    const byId = tasksOf(doc).find(t => t.id === ref);
    const byKey = byId ? null : tasksOf(doc).find(t => t.key && fold(t.key) === fold(ref));
    const t = byId || byKey;
    if (!t || t.archived || !ok.has(t.project)) throw toolError(`Task not found: ${ref}`);
    return t;
  }

  /* A project reference may be the internal id OR the human key prefix
     (TEST, KAN…) — the stable, human-readable name an agent can carry in
     its own context (repo AGENTS.md) without a lookup round-trip. */
  async function findVisibleProjectRef(ctx, ref, doc) {
    const p = projectsOf(doc).find(p => p.id === ref) || projectsOf(doc).find(p => p.key && p.key.toUpperCase() === String(ref).toUpperCase());
    if (!p || p.archived || !(await canReadProject(ctx, p))) throw toolError(`Project not found: ${ref}`);
    return p;
  }

  /* Assignee resolution: member id first, then name, then email — so an
     agent can write "assignee": "marie@example.com" without a list_members
     round-trip. Exact id matches always win; names compare folded. */
  async function resolveAssignee(ctx, ref) {
    const members = await roster(ctx);
    const exact = members.find(m => m.id === ref);
    if (exact) return exact.id;
    const fold = s =>
      String(s || '')
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '');
    const hit = members.find(m => m.email && m.email.toLowerCase() === String(ref).toLowerCase()) || members.find(m => fold(m.name) === fold(ref));
    if (!hit) throw toolError(`Unknown member "${ref}" — use a member id, email, or exact name (see list_members)`);
    return hit.id;
  }

  /* Resolve a member reference to the membership authority row: {user_id,
     member_id, role, email, name}. Team rows and membership edits key on
     user_id; project access lists on member_id — tools need both. */
  async function resolveMembership(ctx, ref) {
    const members = await roster(ctx);
    const fold = s =>
      String(s || '')
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '');
    const hit =
      members.find(m => m.id === ref) ||
      members.find(m => m.email && m.email.toLowerCase() === String(ref).toLowerCase()) ||
      members.find(m => fold(m.name) === fold(ref));
    if (!hit) throw toolError(`Unknown member "${ref}" — use a member id, email, or exact name (see list_members)`);
    const row =
      (await db.get('select user_id, role, member_id from memberships where workspace_id = ? and member_id = ?', [ctx.ws.id, hit.id])) ||
      (await db.get('select user_id, role, member_id from memberships where workspace_id = ? and user_id = (select id from users where email = ?)', [
        ctx.ws.id,
        (hit.email || '').toLowerCase(),
      ]));
    if (!row) throw toolError(`Unknown member "${ref}" — no membership row found`);
    return { user_id: row.user_id, member_id: row.member_id || hit.id, role: row.role, email: hit.email, name: hit.name };
  }

  /* Local mirror of server.js stripMember (not in the deps): remove a member's
     profile and every reference from the document. Private projects must keep
     at least one member and a lead (same lastPrivateMember guard).
     [65-05, T-65-13] The subtask walk covers the WHOLE flat t.subtasks[]
     array — every descendant at any depth is an entry of that one array
     (D-01) — and spread-preserves unknown fields, so id/parentId/position
     survive the assignee strip (the whitelist trap, research Pitfall 1). */
  function mcpStripMember(doc, memberId, userId = null) {
    const d = doc?.data;
    if (!d) return;
    const ids = new Set(
      [memberId, ...(d.members || []).filter(m => (userId && m.userId === userId) || (memberId && m.id === memberId)).map(m => m.id)].filter(Boolean),
    );
    const hit = v => !!v && ids.has(v);
    d.members = (d.members || []).filter(m => !(userId && m.userId === userId) && !hit(m.id));
    d.tasks = (d.tasks || []).map(t => {
      /* [65-05, T-65-13] Mirror of server.js stripMember's task branch:
         assignments live in assignees ARRAYS (D-55-4) — the old mirror
         checked the dead legacy scalar `s.assignee` and never stripped a
         real subtask assignee. Filter every array, spread-preserve all
         other fields so id/parentId/position survive. */
      const next = { ...t };
      if (Array.isArray(next.assignees)) next.assignees = next.assignees.filter(id => !hit(id));
      if (hit(next.assignee)) next.assignee = null; // legacy scalar, if any
      if (Array.isArray(next.subtasks) && next.subtasks.some(s => Array.isArray(s?.assignees) && s.assignees.some(hit))) {
        next.subtasks = next.subtasks.map(s => (Array.isArray(s?.assignees) ? { ...s, assignees: s.assignees.filter(id => !hit(id)) } : s));
      }
      return next;
    });
    d.projects = (d.projects || []).map(p => {
      const members = Array.isArray(p.members) ? p.members.filter(x => !hit(x)) : p.members;
      const perms = p.perms && typeof p.perms === 'object' ? Object.fromEntries(Object.entries(p.perms).filter(([k]) => !hit(k))) : p.perms;
      let lead = hit(p.lead) ? null : p.lead;
      if (p.private === true) {
        if (!Array.isArray(members) || !members.length) {
          throw toolError(`Private project "${p.name}" would be left without a member — add someone or make it public first`);
        }
        if (!lead || !members.includes(lead)) lead = members[0];
      }
      return { ...p, lead, members, perms };
    });
  }

  /* The roster projection (syncProfiles shape): membership rows are the
     authority; doc profiles only decorate. id is member_id space when the
     membership carries one. */
  async function roster(ctx) {
    const doc = await loadDoc(ctx.ws);
    const profiles = Array.isArray(doc?.data?.members) ? doc.data.members : [];
    const rows = await db.all(
      'select m.user_id, m.role, m.member_id, u.name, u.email from memberships m join users u on u.id = m.user_id where m.workspace_id = ?',
      [ctx.ws.id],
    );
    const byUser = new Map(rows.map(r => [r.user_id, r]));
    const out = [];
    const seen = new Set();
    for (const prof of profiles) {
      if (!prof?.userId || !byUser.has(prof.userId)) continue;
      const r = byUser.get(prof.userId);
      seen.add(r.user_id);
      out.push({ id: r.member_id || prof.id, name: r.name || prof.name || '', email: r.email || prof.email || '', role: r.role });
    }
    for (const r of rows) {
      if (seen.has(r.user_id)) continue;
      out.push({ id: r.member_id || r.user_id, name: r.name || '', email: r.email || '', role: r.role });
    }
    return out;
  }

  const memberName = async (ctx, id) => (await roster(ctx)).find(m => m.id === id)?.name || null;

  /* --------------------------- projections ------------------------------- */
  async function taskOut(ctx, t, doc) {
    return {
      id: t.id,
      key: t.key || null,
      title: t.title || '',
      status: t.status || 'todo',
      project: t.project || null,
      projectKey: projectsOf(doc).find(p => p.id === t.project)?.key || null,
      assignee: t.assignee || null,
      assigneeName: t.assignee ? await memberName(ctx, t.assignee) : null,
      priority: t.priority || 'none',
      due: t.due || null,
      recur: t.recur || null,
      labels: Array.isArray(t.labels) ? t.labels : [],
      subtasksTotal: Array.isArray(t.subtasks) ? t.subtasks.length : 0,
      subtasksDone: (t.subtasks || []).filter(s => s?.done).length,
      updated: t.updated || null,
    };
  }

  /* One activity row per mutation, same shape logAct writes (machine verbs,
     `by` in member_id space) — the Activity page filters render these
     verbatim. */
  function logActivity(doc, ctx, verb, task, extra = {}, projectId) {
    doc.data.activity = Array.isArray(doc.data.activity) ? doc.data.activity : [];
    doc.data.activity.unshift({
      id: uid('a'),
      by: ctx.membership.member_id || null,
      verb,
      task: task?.id || null,
      project: task?.project || projectId || null,
      at: now(),
      extra,
    });
  }

  /* --------------------------- prompt surface ---------------------------- */
  /* Slash-command style prompts the client lists under prompts/list. Each
     builds a ready-to-run instruction grounded in the tools we ship. */
  const PROMPTS = [
    {
      name: 'daily-standup',
      description: 'Standup summary: what moved yesterday, what is in progress, what is blocked.',
      arguments: [{ name: 'project', description: 'Project id or key prefix (optional — all projects if omitted)', required: false }],
      build: a =>
        [
          'Prepare my daily standup from Projects Studio.',
          a.project ? `Scope: project ${a.project}.` : 'Scope: every project in the workspace.',
          'Using the Projects Studio MCP tools:',
          '1. whoami to confirm the workspace and project map.',
          '2. list_tasks filtered on statuses progress and review to build "in progress" and "waiting on review".',
          '3. list_activity to summarize what moved since the previous day.',
          '4. list_tasks with status backlog and a non-null dependency list (get_task) to flag anything blocked.',
          'Then output: Done since yesterday / In progress / Blocked or needs review — one bullet per task with its key, title, assignee and due date. Be factual: only what the data says.',
        ].join('\n'),
    },
    {
      name: 'triage-backlog',
      description: 'Review the backlog of a project: dedupe, prioritize, and propose a To-do ordering.',
      arguments: [
        { name: 'project', description: 'Project id or key prefix', required: true },
        { name: 'limit', description: 'How many backlog tasks to examine (default 50)', required: false },
      ],
      build: a => {
        if (!a.project) throw new Error('Missing required argument: project');
        return [
          `Triage the Backlog of project ${a.project} in Projects Studio.`,
          'Using the Projects Studio MCP tools:',
          `1. list_tasks { project: ${JSON.stringify(String(a.project))}, status: "backlog", limit: ${Number(a.limit) || 50} }.`,
          '2. Group the tasks: duplicates or near-duplicates, stale items (no update in a long time), quick wins, and everything else.',
          '3. Propose an ordering for the To-do column: urgent/high priority first, then due dates, then quick wins.',
          '4. Report proposed moves as a numbered list, and WAIT for my confirmation before calling move_task or update_task.',
        ].join('\n');
      },
    },
    {
      name: 'prepare-review',
      description: 'Prepare a code-review handoff: move a task to review, post a summary comment.',
      arguments: [
        { name: 'task', description: 'Task id', required: true },
        { name: 'summary', description: 'Short summary of what was done', required: false },
      ],
      build: a => {
        if (!a.task) throw new Error('Missing required argument: task');
        return [
          `Prepare the review handoff for task ${a.task}.`,
          'Using the Projects Studio MCP tools:',
          `1. get_task { id: ${JSON.stringify(String(a.task))} } and list_comments to gather context.`,
          a.summary ? `2. The work done: ${String(a.summary).slice(0, 500)}.` : '2. Ask me for a one-paragraph summary of what was done if it is not obvious.',
          '3. Show me the proposed summary comment for approval.',
          '4. After my approval: add_comment with the summary, then move_task to status review.',
        ].join('\n');
      },
    },
  ];

  /* --------------------------- tool surface ------------------------------ */
  /* Frozen registry: each tool carries a tiny hand-rolled argument schema
     (the D-12 constraint rules out zod). Types: s=string, n=integer,
     enum:[...], arr=string array, nullable allows explicit null. */
  const TOOLS = {
    list_projects: {
      description: 'List the projects of the workspace with open/total task counts.',
      schema: {},
      run: async ctx => {
        const doc = await loadDoc(ctx.ws);
        const counts = new Map();
        for (const t of tasksOf(doc)) {
          const c = counts.get(t.project) || { total: 0, open: 0 };
          c.total++;
          if (t.status !== 'done' && !t.archived) c.open++;
          counts.set(t.project, c);
        }
        return {
          workspace: { id: ctx.ws.id, name: ctx.ws.name, slug: ctx.ws.slug },
          statuses: MCP_STATUSES,
          projects: (await visibleProjects(ctx, doc)).map(p => ({
            id: p.id,
            key: p.key || null,
            name: p.name || '',
            description: p.desc || '',
            status: p.status || null,
            openTasks: counts.get(p.id)?.open || 0,
            totalTasks: counts.get(p.id)?.total || 0,
          })),
        };
      },
    },
    whoami: {
      description:
        'Identify the API key: workspace, your role, scope, expiry, and a compact project map (id + key prefix + name) usable as a stable project reference.',
      schema: {},
      run: async ctx => {
        const doc = await loadDoc(ctx.ws);
        return {
          workspace: { id: ctx.ws.id, name: ctx.ws.name, slug: ctx.ws.slug },
          user: { id: ctx.user.id, name: ctx.user.name, email: ctx.user.email },
          role: ctx.membership.role,
          scope: ctx.scope,
          keyPrefix: ctx.key.prefix,
          expiresAt: ctx.key.expires_at,
          statuses: MCP_STATUSES,
          projects: (await visibleProjects(ctx, doc)).map(p => ({ id: p.id, key: p.key || null, name: p.name || '' })),
        };
      },
    },
    get_project: {
      description: 'Get one project in full: description, status, lead, members, milestones.',
      schema: { project: { t: 's', req: true } },
      run: async (ctx, a) => {
        const doc = await loadDoc(ctx.ws);
        const p = await findVisibleProjectRef(ctx, a.project, doc);
        const members = await roster(ctx);
        const counts = {};
        for (const s of MCP_STATUSES) counts[s] = 0;
        for (const t of tasksOf(doc)) if (t.project === p.id && !t.archived) counts[t.status || 'todo'] = (counts[t.status || 'todo'] || 0) + 1;
        return {
          id: p.id,
          key: p.key || null,
          name: p.name || '',
          description: p.desc || '',
          status: p.status || null,
          /* D-49-4: post-sweep every project carries the boolean; the legacy
             p.access fallback spelling is retired (the boot sweep normalized
             it away before any request is served). */
          private: p.private === true,
          lead: p.lead || null,
          leadName: p.lead ? members.find(m => m.id === p.lead)?.name || p.lead : null,
          members: (Array.isArray(p.members) ? p.members : []).map(id => ({ id, name: members.find(m => m.id === id)?.name || id })),
          milestones: Array.isArray(p.milestones) ? p.milestones : [],
          tasksByStatus: counts,
        };
      },
    },
    create_project: {
      description: 'Create a project in the workspace. The key prefix (e.g. KAN) is derived from the name unless given.',
      write: true,
      schema: {
        name: { t: 's', req: true, max: 60 },
        key: { t: 's', re: /^[A-Z][A-Z0-9]{1,7}$/, max: 8 },
        description: { t: 's', max: 2000 },
        status: { t: 'enum', values: MCP_PROJECT_STATUSES, def: 'active' },
        private: { t: 'b', def: false },
        start: { t: 's', re: DUE_RE, nullable: true },
        due: { t: 's', re: DUE_RE, nullable: true },
        icon: { t: 's', max: 30 },
        color: { t: 'enum', values: MCP_COLORS },
        lead: { t: 's' },
        teams: { t: 'arr', maxLen: 25, itemMax: 40 },
      },
      run: async (ctx, a) => {
        canWrite(ctx);
        const doc = await loadDoc(ctx.ws);
        const used = new Set(
          projectsOf(doc)
            .map(p => p.key)
            .filter(Boolean),
        );
        let key = a.key || null;
        if (!key) {
          const letters = String(a.name)
            .toUpperCase()
            .replace(/[^A-Z]/g, '');
          for (const cand of [letters.slice(0, 4), letters.slice(0, 3), letters.slice(0, 5) || 'PRJ']) {
            if (cand && !used.has(cand)) {
              key = cand;
              break;
            }
          }
          if (!key) key = 'PRJ';
          let n = 2;
          while (used.has(key)) key = `PRJ${n++}`;
        } else if (used.has(key)) {
          throw toolError(`Project key "${key}" is already taken`);
        }
        const me = (await roster(ctx)).find(m => m.id === ctx.membership.member_id);
        const lead = a.lead ? await resolveAssignee(ctx, a.lead) : me?.id || null;
        const knownTeams = new Set((Array.isArray(doc?.data?.teams) ? doc.data.teams : []).map(t => t?.id).filter(Boolean));
        const teams = Array.isArray(a.teams) ? [...new Set(a.teams.map(t => String(t).slice(0, 40)))] : [];
        if (teams.some(t => !knownTeams.has(t))) throw toolError('teams[] contains an unknown team id — see list_teams');
        const project = {
          id: uid(),
          key,
          name: a.name.trim(),
          desc: a.description || '',
          icon: a.icon || null,
          color: a.color || null,
          status: a.status || 'active',
          private: !!a.private,
          start: a.start || null,
          due: a.due || null,
          members: a.private && lead ? [...new Set([lead, me?.id].filter(Boolean))] : [],
          teams,
          lead,
          milestones: [],
          fav: false,
          archived: false,
        };
        await writeDoc(ctx.ws, async d => {
          d.data.projects = Array.isArray(d.data.projects) ? d.data.projects : [];
          d.data.projects.push(project);
          /* The web UI lists projects through data.projOrder (store.js visibleProjects);
             without this entry an MCP-created project never renders on the Projects page. */
          d.data.projOrder = Array.isArray(d.data.projOrder) ? d.data.projOrder : [];
          d.data.projOrder.unshift(project.id);
          logActivity(d, ctx, 'createdProject', null, {}, project.id);
        });
        return { created: true, project: { id: project.id, key: project.key, name: project.name, status: project.status } };
      },
    },
    update_project: {
      description:
        'Update a project: name, description, dates (start/due), or lifecycle status (planning/active/risk/hold/complete). lead/teams are manager-owned: a non-manager call succeeds but lead/teams stay pinned to the stored values (REST parity, server.js:2350).',
      write: true,
      schema: {
        project: { t: 's', req: true },
        name: { t: 's', max: 60 },
        description: { t: 's', max: 2000 },
        status: { t: 'enum', values: MCP_PROJECT_STATUSES },
        start: { t: 's', re: DUE_RE, nullable: true },
        due: { t: 's', re: DUE_RE, nullable: true },
        icon: { t: 's', max: 30, nullable: true },
        color: { t: 'enum', values: MCP_COLORS, nullable: true },
        lead: { t: 's', nullable: true },
        teams: { t: 'arr', maxLen: 25, itemMax: 40 },
      },
      run: async (ctx, a) => {
        canWrite(ctx);
        /* Phase 181 (SEC-03, T-181-01): resolve through the read-visibility
           funnel pre-transaction (the add_milestone precedent) — hidden ≡
           nonexistent, archived refused, refusal text stays findVisibleProjectRef's
           own not-found shape. The raw id/key lookup inside the write
           transaction was the write-without-visibility bypass. */
        const doc = await loadDoc(ctx.ws);
        const pRef = await findVisibleProjectRef(ctx, a.project, doc);
        let result = null;
        await writeDoc(ctx.ws, async d => {
          const p = projectsOf(d).find(x => x.id === pRef.id);
          if (!p) throw toolError(`Project not found: ${a.project}`);
          if (a.name !== undefined && a.name.trim() !== p.name) {
            logActivity(d, ctx, 'renamed', null, { kind: 'renamedTo', value: a.name.trim() }, p.id);
            p.name = a.name.trim();
          }
          if (a.description !== undefined) p.desc = a.description;
          if (a.status !== undefined && a.status !== p.status) {
            logActivity(d, ctx, 'projectStatusChanged', null, { kind: 'projStatusSet', value: a.status }, p.id);
            p.status = a.status;
          }
          if (a.start !== undefined) p.start = a.start;
          if (a.due !== undefined) p.due = a.due;
          if (a.icon !== undefined) p.icon = a.icon;
          if (a.color !== undefined) p.color = a.color;
          /* Phase 181 (SEC-03, T-181-03) + [review WR-02]: lead/teams are
             manager-owned — REST PIN semantics (server.js:2350–2361): a
             non-manager's manager-owned fields are silently pinned to the
             stored values while the rest of the call still applies (REST
             applies the rename and pins the lead; no wholesale rollback).
             The lead block is skipped entirely, so the implicit member-add
             never fires for a non-manager either. */
          if ((a.lead !== undefined || a.teams !== undefined) && isProjectManager(ctx, p)) {
            if (a.lead !== undefined) {
              const lead = a.lead ? await resolveAssignee(ctx, a.lead) : null;
              if (lead && !p.members.includes(lead)) p.members.push(lead); // normalizeProjects convention: lead ∈ members
              p.lead = lead;
            }
            if (a.teams !== undefined) {
              const knownTeams = new Set((Array.isArray(d?.data?.teams) ? d.data.teams : []).map(t => t?.id).filter(Boolean));
              const teams = [...new Set(a.teams.map(t => String(t).slice(0, 40)))];
              if (teams.some(t => !knownTeams.has(t))) throw toolError('teams[] contains an unknown team id — see list_teams');
              p.teams = teams;
            }
          }
          /* [WR-02] Non-manager branch: nothing to do — the stored p.lead /
             p.teams simply stay (the REST pin), exactly like server.js:2350–2361
             copies prev.private/members/perms/lead/teams/allowInviteGuests
             back over a non-manager PUT. update_project exposes only
             lead/teams of that manager-owned set, so pinning them covers
             every manager-owned field this tool writes. */
          result = {
            id: p.id,
            key: p.key,
            name: p.name,
            description: p.desc,
            status: p.status,
            start: p.start ?? null,
            due: p.due ?? null,
            icon: p.icon ?? null,
            color: p.color ?? null,
            lead: p.lead ?? null,
            teams: p.teams ?? [],
          };
        });
        return { updated: true, project: result };
      },
    },
    add_milestone: {
      description: 'Add a milestone (name + target date) to a project. Shown on the project overview and timeline.',
      write: true,
      schema: {
        project: { t: 's', req: true },
        name: { t: 's', req: true, max: 120 },
        date: { t: 's', req: true, re: DUE_RE },
      },
      run: async (ctx, a) => {
        canWrite(ctx);
        const doc = await loadDoc(ctx.ws);
        const p = await findVisibleProjectRef(ctx, a.project, doc);
        const ms = { name: a.name.trim(), date: a.date };
        await writeDoc(ctx.ws, async d => {
          const live = projectsOf(d).find(x => x.id === p.id);
          live.milestones = Array.isArray(live.milestones) ? live.milestones : [];
          live.milestones.push(ms);
        });
        return { added: true, milestone: ms, total: (p.milestones || []).length + 1 };
      },
    },
    remove_milestone: {
      description: 'Remove a milestone from a project, by name (exact) or 0-based index.',
      write: true,
      schema: {
        project: { t: 's', req: true },
        name: { t: 's', max: 120 },
        index: { t: 'n', min: 0, max: 99 },
      },
      run: async (ctx, a) => {
        canWrite(ctx);
        const doc = await loadDoc(ctx.ws);
        const p = await findVisibleProjectRef(ctx, a.project, doc);
        let removed = null;
        await writeDoc(ctx.ws, async d => {
          const live = projectsOf(d).find(x => x.id === p.id);
          const list = Array.isArray(live.milestones) ? live.milestones : [];
          const i = a.name ? list.findIndex(m => m?.name === a.name) : a.index;
          if (i < 0 || !list[i]) throw toolError(`Milestone not found on ${p.key || p.id}`);
          removed = list[i];
          live.milestones = list.filter((_, j) => j !== i);
        });
        return { removed: true, milestone: removed };
      },
    },
    add_project_member: {
      description: 'Add a member to a project (needed for private projects). Requires write scope and project management rights (lead or admin).',
      write: true,
      schema: {
        project: { t: 's', req: true },
        member: { t: 's', req: true, max: 200 },
      },
      run: async (ctx, a) => {
        canWrite(ctx);
        const doc = await loadDoc(ctx.ws);
        const p = await findVisibleProjectRef(ctx, a.project, doc);
        requireProjectManager(ctx, p);
        const id = await resolveAssignee(ctx, a.member);
        await writeDoc(ctx.ws, async d => {
          const live = projectsOf(d).find(x => x.id === p.id);
          live.members = Array.isArray(live.members) ? live.members : [];
          if (!live.members.includes(id)) live.members.push(id);
        });
        const m = (await roster(ctx)).find(m => m.id === id);
        return { added: true, member: { id, name: m?.name || id } };
      },
    },
    remove_project_member: {
      description: 'Remove a member from a project. Requires write scope and project management rights (lead or admin).',
      write: true,
      schema: {
        project: { t: 's', req: true },
        member: { t: 's', req: true, max: 200 },
      },
      run: async (ctx, a) => {
        canWrite(ctx);
        const doc = await loadDoc(ctx.ws);
        const p = await findVisibleProjectRef(ctx, a.project, doc);
        requireProjectManager(ctx, p);
        const id = await resolveAssignee(ctx, a.member);
        await writeDoc(ctx.ws, async d => {
          const live = projectsOf(d).find(x => x.id === p.id);
          live.members = (Array.isArray(live.members) ? live.members : []).filter(x => x !== id);
        });
        return { removed: true };
      },
    },
    /* ------------------------- teams -------------------------
       Definitions live in doc.data.teams[] ({id, name, desc, icon, c});
       membership lives in the team_members SQL authority table (user_id
       space) — exactly the split TEAM-01 (D-01/D-02) pinned. */
    create_team: {
      description: 'Create a team (definition only — add members with add_team_member).',
      write: true,
      schema: {
        name: { t: 's', req: true, max: 60 },
        description: { t: 's', max: 2000 },
        icon: { t: 's', max: 30 },
        color: { t: 'enum', values: MCP_COLORS },
      },
      run: async (ctx, a) => {
        canWrite(ctx);
        const doc = await loadDoc(ctx.ws);
        const defs = Array.isArray(doc?.data?.teams) ? doc.data.teams : [];
        if (defs.some(t => (t?.name || '').toLowerCase() === a.name.trim().toLowerCase())) {
          throw toolError(`A team called "${a.name.trim()}" already exists`);
        }
        const team = {
          id: uid('tm'),
          name: a.name.trim(),
          desc: a.description || '',
          icon: a.icon || 'users',
          c: a.color ? MCP_COLOR_VARS[a.color] : MCP_COLOR_VARS.slate,
        };
        await writeDoc(ctx.ws, async d => {
          d.data.teams = Array.isArray(d.data.teams) ? d.data.teams : [];
          d.data.teams.push(team);
        });
        return { created: true, team: { id: team.id, name: team.name, color: a.color || 'slate' } };
      },
    },
    update_team: {
      description: 'Update a team definition: name, description, icon or color. Membership is managed with add/remove_team_member.',
      write: true,
      schema: {
        team: { t: 's', req: true, max: 60 },
        name: { t: 's', max: 60 },
        description: { t: 's', max: 2000, nullable: true },
        icon: { t: 's', max: 30, nullable: true },
        color: { t: 'enum', values: MCP_COLORS, nullable: true },
      },
      run: async (ctx, a) => {
        canWrite(ctx);
        let result = null;
        await writeDoc(ctx.ws, async d => {
          const defs = Array.isArray(d.data.teams) ? d.data.teams : [];
          const tm = defs.find(t => t?.id === a.team || (t?.name || '').toLowerCase() === a.team.toLowerCase());
          if (!tm) throw toolError(`Team not found: ${a.team} — use a team id or exact name (see list_teams)`);
          if (a.name !== undefined) {
            if (defs.some(t => t !== tm && (t?.name || '').toLowerCase() === a.name.trim().toLowerCase())) {
              throw toolError(`A team called "${a.name.trim()}" already exists`);
            }
            tm.name = a.name.trim();
          }
          if (a.description !== undefined) tm.desc = a.description || '';
          if (a.icon !== undefined) tm.icon = a.icon || 'users';
          if (a.color !== undefined) tm.c = a.color ? MCP_COLOR_VARS[a.color] : MCP_COLOR_VARS.slate;
          result = { id: tm.id, name: tm.name, description: tm.desc, icon: tm.icon, color: a.color || null };
        });
        return { updated: true, team: result };
      },
    },
    delete_team: {
      description: 'Delete a team: the definition goes, members keep their accounts and projects, but lose this team (and team-based project access with it).',
      write: true,
      schema: {
        team: { t: 's', req: true, max: 60 },
      },
      run: async (ctx, a) => {
        requireTeamAdmin(ctx);
        let removed = null;
        await writeDoc(ctx.ws, async d => {
          const defs = Array.isArray(d.data.teams) ? d.data.teams : [];
          const tm = defs.find(t => t?.id === a.team || (t?.name || '').toLowerCase() === a.team.toLowerCase());
          if (!tm) throw toolError(`Team not found: ${a.team} — use a team id or exact name (see list_teams)`);
          removed = { id: tm.id, name: tm.name };
          // T-28-05 order: purge the authority rows BEFORE the definition disappears.
          // F3 (run-2 audit): directory-synced `group:%` rows are the sync
          // cell's property (same immunity as REST members/:uid/teams) and
          // must survive a manual team deletion; the delete is awaited so it
          // commits inside the same tx as the definition removal.
          await db.run("delete from team_members where workspace_id = ? and team_id = ? and (provenance is null or provenance not like 'group:%')", [
            ctx.ws.id,
            tm.id,
          ]);
          d.data.teams = defs.filter(t => t !== tm);
          // Mirror the client delTeam: unlink the team from every project the
          // actor manages (admin/owner or project lead — mergeClientDoc pin).
          for (const p of projectsOf(d)) {
            const canManage = (ROLE_RANK[ctx.membership.role] || 0) >= ROLE_RANK.admin || (p.lead && p.lead === ctx.membership.member_id);
            if (!canManage) continue;
            if (Array.isArray(p.teams) && p.teams.includes(tm.id)) p.teams = p.teams.filter(x => x !== tm.id);
          }
        });
        return { deleted: true, team: removed };
      },
    },
    add_team_member: {
      description: 'Add a workspace member to a team (member id, email, or exact name).',
      write: true,
      schema: {
        team: { t: 's', req: true, max: 60 },
        member: { t: 's', req: true, max: 200 },
      },
      run: async (ctx, a) => {
        requireTeamAdmin(ctx);
        const target = await resolveMembership(ctx, a.member);
        const doc = await loadDoc(ctx.ws);
        const tm = (Array.isArray(doc?.data?.teams) ? doc.data.teams : []).find(
          t => t?.id === a.team || (t?.name || '').toLowerCase() === a.team.toLowerCase(),
        );
        if (!tm) throw toolError(`Team not found: ${a.team} — use a team id or exact name (see list_teams)`);
        await db.run('insert or ignore into team_members (workspace_id, team_id, member_id, user_id) values (?,?,?,?)', [
          ctx.ws.id,
          tm.id,
          target.member_id,
          target.user_id,
        ]);
        return { added: true, team: tm.id, member: target.member_id };
      },
    },
    remove_team_member: {
      description: 'Remove a workspace member from a team (member id, email, or exact name).',
      write: true,
      schema: {
        team: { t: 's', req: true, max: 60 },
        member: { t: 's', req: true, max: 200 },
      },
      run: async (ctx, a) => {
        requireTeamAdmin(ctx);
        const target = await resolveMembership(ctx, a.member);
        const doc = await loadDoc(ctx.ws);
        const tm = (Array.isArray(doc?.data?.teams) ? doc.data.teams : []).find(
          t => t?.id === a.team || (t?.name || '').toLowerCase() === a.team.toLowerCase(),
        );
        if (!tm) throw toolError(`Team not found: ${a.team} — use a team id or exact name (see list_teams)`);
        await db.run(
          "delete from team_members where workspace_id = ? and team_id = ? and user_id = ? and (provenance is null or provenance not like 'group:%')",
          [ctx.ws.id, tm.id, target.user_id],
        );
        return { removed: true, team: tm.id, member: target.member_id };
      },
    },
    /* ------------------------- members & invites ------------------------- */
    invite_member: {
      description:
        'Create a join invite for an email address. Returns the one-time join URL — deliver it to the invitee yourself (this server never sends email). Roles: admin, member, or viewer. A viewer (guest) invite requires an accessible project with guest invites enabled.',
      write: true,
      schema: {
        email: { t: 's', req: true, max: 200 },
        role: { t: 'enum', values: ['admin', 'member', 'viewer'], def: 'member' },
        teams: { t: 'arr', maxLen: 25, itemMax: 40 },
        project: { t: 's', max: 64 },
      },
      run: async (ctx, a) => {
        canWrite(ctx);
        if (ROLE_RANK[ctx.membership.role] < ROLE_RANK.admin) {
          throw toolError('Only admins and owners can create invites through MCP');
        }
        const email = String(a.email).trim().toLowerCase();
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw toolError(`Invalid email: ${email}`);
        /* [T-75-16, Phase 75] Fourth admission door: the same canonicalizing
           exact-membership funnel as the server doors, against the same
           boot-frozen INVITE_DOMAINS — the MCP gate can never admit a domain
           the UI invite-create door would refuse. Generic copy (D-04): no
           list reveal. */
        const domainRefusal = emailDomainRefusal(email, INVITE_DOMAINS, 'inviteDomainNotAllowed', 'This email is outside the domains allowed for invites');
        if (domainRefusal) throw toolError(domainRefusal.message);
        const doc = await loadDoc(ctx.ws);
        const knownTeams = new Set((Array.isArray(doc?.data?.teams) ? doc.data.teams : []).map(t => t?.id).filter(Boolean));
        const teams = Array.isArray(a.teams) ? [...new Set(a.teams.map(t => String(t).slice(0, 40)))] : [];
        if (teams.some(t => !knownTeams.has(t))) throw toolError('teams[] contains an unknown team id — see list_teams');
        let inviteProject = null;
        if (a.role === 'viewer') {
          const p = projectsOf(doc).find(p => p.id === a.project || (p.key && p.key.toUpperCase() === String(a.project || '').toUpperCase()));
          if (!p) throw toolError('A viewer (guest) invite requires a valid project — pass project: <id or key>');
          if (p.allowInviteGuests !== true) throw toolError(`Guest invites are off for project "${p.name}" — enable them in the project share settings first`);
          inviteProject = p.id;
        }
        // One live invite per address: a fresh link replaces the previous one (same rule as the REST route).
        const roster_ = await roster(ctx);
        if (roster_.some(m => (m.email || '').toLowerCase() === email)) throw toolError(`${email} is already a member of this workspace`);
        const token = crypto.randomBytes(24).toString('base64url');
        const t = now();
        const expiresAt = t + Number(process.env.INVITE_DAYS || 7) * 86400 * 1000;
        db.run('update invites set used_at = ? where workspace_id = ? and email = ? and used_at is null', [t, ctx.ws.id, email]);
        db.run(
          'insert into invites (token_hash, email, role, teams, scope, project, workspace_id, created_by, created_at, expires_at) values (?,?,?,?,null,?,?,?,?,?)',
          [sha256hex(token), email, a.role || 'member', JSON.stringify(teams), inviteProject, ctx.ws.id, ctx.user.id, t, expiresAt],
        );
        const base = process.env.APP_URL || '';
        return {
          invited: true,
          email,
          role: a.role || 'member',
          teams,
          project: inviteProject,
          expiresAt,
          url: base ? `${base}/join/${token}` : null,
          joinPath: `/join/${token}`, // when APP_URL is unset, prefix it with the deployment base URL yourself
        };
      },
    },
    update_member: {
      description:
        "Change a workspace member's role (admin/member/viewer — ownership transfers separately) or title. Owner-tier rules apply: only an owner manages admins/owners, and the last owner cannot be demoted or removed.",
      write: true,
      schema: {
        member: { t: 's', req: true, max: 200 },
        role: { t: 'enum', values: ['owner', 'admin', 'member', 'viewer'] },
        title: { t: 's', max: 60, nullable: true },
      },
      run: async (ctx, a) => {
        canWrite(ctx);
        if (ROLE_RANK[ctx.membership.role] < ROLE_RANK.admin) throw toolError('Only admins and owners can manage members');
        const target = await resolveMembership(ctx, a.member);
        if (target.user_id === ctx.user.id) throw toolError('Use "leave workspace" in the UI to change your own membership');
        const actorRank = ROLE_RANK[ctx.membership.role];
        if (actorRank < ROLE_RANK.owner && ROLE_RANK[target.role] >= ROLE_RANK.admin) {
          throw toolError('Only an owner can manage admins and owners');
        }
        const owners = (await db.get("select count(*) as n from memberships where workspace_id = ? and role = 'owner'", [ctx.ws.id])).n;
        if (a.role !== undefined && a.role !== target.role) {
          if (a.role === 'owner' && actorRank < ROLE_RANK.owner) throw toolError('Only an owner can transfer ownership');
          if (target.role === 'owner' && owners <= 1) throw toolError('Every workspace needs an owner — promote someone else first');
        }
        const nextRole = a.role !== undefined ? a.role : target.role;
        await db.run('update memberships set role = ? where workspace_id = ? and user_id = ?', [nextRole, ctx.ws.id, target.user_id]);
        await writeDoc(ctx.ws, async d => {
          const profile = (d.data.members || []).find(m => m.id === target.member_id || m.userId === target.user_id);
          if (profile) {
            if (a.role !== undefined && a.role !== target.role)
              profile.role = { owner: 'Owner', admin: 'Admin', member: 'Member', viewer: 'Guest' }[nextRole] || profile.role;
            if (a.title !== undefined) profile.title = a.title;
          }
        });
        return { updated: true, member: target.member_id, role: nextRole, title: a.title ?? null };
      },
    },
    remove_member: {
      description:
        'Remove a member from the workspace: their membership, team rows and profile go; their tasks keep existing unassigned. Owner-tier rules and the last-owner guard apply.',
      write: true,
      schema: {
        member: { t: 's', req: true, max: 200 },
      },
      run: async (ctx, a) => {
        canWrite(ctx);
        if (ROLE_RANK[ctx.membership.role] < ROLE_RANK.admin) throw toolError('Only admins and owners can manage members');
        const target = await resolveMembership(ctx, a.member);
        if (target.user_id === ctx.user.id) throw toolError('Use "leave workspace" in the UI to remove yourself');
        const actorRank = ROLE_RANK[ctx.membership.role];
        if (actorRank < ROLE_RANK.owner && ROLE_RANK[target.role] >= ROLE_RANK.admin) {
          throw toolError('Only an owner can manage admins and owners');
        }
        if (target.role === 'owner') {
          const owners = (await db.get("select count(*) as n from memberships where workspace_id = ? and role = 'owner'", [ctx.ws.id])).n;
          if (owners <= 1) throw toolError('Every workspace needs an owner — promote someone else first');
        }
        /* NOT wrapped in db.tx — writeDoc opens its own begin-immediate
           transaction and the facade's tx mutex serializes, so nesting would
           deadlock. SQL rows go first, then the doc ripple in its own tx. */
        await db.run('delete from team_members where workspace_id = ? and user_id = ?', [ctx.ws.id, target.user_id]);
        await db.run('delete from memberships where workspace_id = ? and user_id = ?', [ctx.ws.id, target.user_id]);
        await writeDoc(ctx.ws, async d => mcpStripMember(d, target.member_id, target.user_id));
        return { removed: true, member: target.member_id, email: target.email };
      },
    },
    list_invites: {
      description: 'Pending join invites for the workspace (admin/owner only).',
      schema: {},
      run: async ctx => {
        if (ROLE_RANK[ctx.membership.role] < ROLE_RANK.admin) throw toolError('Only admins and owners can list invites');
        const rows = await db.all(
          'select email, role, teams, project, created_at, expires_at from invites where workspace_id = ? and used_at is null and expires_at > ?',
          [ctx.ws.id, now()],
        );
        return {
          invites: rows.map(r => ({
            email: r.email,
            role: r.role,
            teams: r.teams ? JSON.parse(r.teams) : [],
            project: r.project || null,
            createdAt: r.created_at,
            expiresAt: r.expires_at,
          })),
        };
      },
    },
    archive_project: {
      description: 'Archive a project (hidden from the board, its tasks stay in the database).',
      write: true,
      schema: { project: { t: 's', req: true } },
      run: async (ctx, a) => {
        canWrite(ctx);
        /* Phase 181 (SEC-03, T-181-02): resolve through the read-visibility
           funnel pre-transaction (the update_project precedent) and require
           the manager gate — archiving is a manager-level act on the REST
           side (it mutates the whole project row). Hidden ≡ nonexistent,
           refusal text stays the not-found shape. */
        const doc = await loadDoc(ctx.ws);
        const pRef = await findVisibleProjectRef(ctx, a.project, doc);
        requireProjectManager(ctx, pRef);
        await writeDoc(ctx.ws, async d => {
          const p = projectsOf(d).find(x => x.id === pRef.id);
          if (!p) throw toolError(`Project not found: ${a.project}`);
          if (!p.archived) {
            p.archived = true;
            p.archivedAt = now();
          }
        });
        return { archived: true };
      },
    },
    restore_project: {
      description: 'Restore an archived project.',
      write: true,
      schema: { project: { t: 's', req: true } },
      run: async (ctx, a) => {
        canWrite(ctx);
        /* Phase 181 (SEC-03, T-181-02): restore addresses ARCHIVED rows, so
           it cannot reuse findVisibleProjectRef (its archived exclusion is
           load-bearing for every read tool — do NOT widen it). Restore-specific
           three-step resolution: locate → canReadProject (the only visibility
           predicate) → archived check + manager gate. All refusals keep the
           not-found shape: hidden ≡ nonexistent INCLUDING the archived-row
           path, and restoring a live row is also not-found-shaped. */
        const doc = await loadDoc(ctx.ws);
        const pRef =
          projectsOf(doc).find(p => p.id === a.project) || projectsOf(doc).find(p => p.key && p.key.toUpperCase() === String(a.project).toUpperCase());
        if (!pRef || !(await canReadProject(ctx, pRef))) throw toolError(`Project not found: ${a.project}`);
        if (!pRef.archived) throw toolError(`Project not found: ${a.project}`);
        requireProjectManager(ctx, pRef);
        await writeDoc(ctx.ws, async d => {
          const p = projectsOf(d).find(x => x.id === pRef.id);
          if (!p) throw toolError(`Project not found: ${a.project}`);
          if (p.archived) {
            p.archived = false;
            p.archivedAt = null;
          }
        });
        return { restored: true };
      },
    },
    list_tasks: {
      description: 'List tasks, optionally filtered by project (id or key prefix), status, or assignee member id.',
      schema: {
        project: { t: 's' },
        status: { t: 'enum', values: MCP_STATUSES },
        assignee: { t: 's' },
        limit: { t: 'n', min: 1, max: 200, def: 50 },
      },
      run: async (ctx, a) => {
        const doc = await loadDoc(ctx.ws);
        let rows = await visibleTasks(ctx, doc);
        if (a.project) {
          await findVisibleProjectRef(ctx, a.project, doc);
          rows = rows.filter(
            t =>
              t.project === a.project || t.project === (projectsOf(doc).find(p => p.key && p.key.toUpperCase() === String(a.project).toUpperCase()) || {}).id,
          );
        }
        if (a.status) rows = rows.filter(t => t.status === a.status);
        if (a.assignee) rows = rows.filter(t => t.assignee === a.assignee);
        rows = rows
          .slice()
          .sort((x, y) => (y.updated || 0) - (x.updated || 0))
          .slice(0, a.limit ?? 50);
        return { total: rows.length, tasks: await Promise.all(rows.map(t => taskOut(ctx, t, doc))) };
      },
    },
    get_task: {
      description: 'Get one task in full: description, subtasks, dependencies, comment count.',
      schema: { id: { t: 's', req: true } },
      run: async (ctx, a) => {
        const doc = await loadDoc(ctx.ws);
        const t = await findVisibleTask(ctx, a.id, doc);
        const comments = (doc?.data?.comments || []).filter(c => c?.task === t.id);
        const proj = projectsOf(doc).find(p => p.id === t.project) || {};
        return {
          ...(await taskOut(ctx, t, doc)),
          description: t.desc || '',
          start: t.start || null,
          estimate: t.estimate || null,
          dependencies: Array.isArray(t.deps) ? t.deps : [],
          subtasks: Array.isArray(t.subtasks) ? t.subtasks.map(s => ({ id: s?.id || null, title: s?.title || '', done: !!s?.done })) : [],
          projectName: proj.name || null,
          commentsCount: comments.length,
        };
      },
    },
    search_tasks: {
      description:
        'Search task titles, descriptions and task keys in the workspace (accent-folded, case-insensitive). For expressive queries — filters and full-text composition — use search_tasks_advanced.',
      schema: { query: { t: 's', req: true }, limit: { t: 'n', min: 1, max: 50, def: 20 } },
      run: async (ctx, a) => {
        const doc = await loadDoc(ctx.ws);
        const fold = s =>
          String(s || '')
            .toLowerCase()
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '');
        const q = fold(a.query);
        const rows = (await visibleTasks(ctx, doc))
          .filter(t => fold(t.title).includes(q) || fold(t.desc).includes(q) || fold(t.key).includes(q))
          .slice(0, a.limit ?? 20);
        return { query: a.query, total: rows.length, tasks: await Promise.all(await Promise.all(rows.map(t => taskOut(ctx, t, doc)))) };
      },
    },
    /* [127-01, Phase 127] Rich search (D-127-1..4): full-text match through the
       dual-engine searchTasks seam (SQLite FTS5 / Postgres task_search_projection)
       composed with in-JS cross-filters over visibleTasks. Pipeline order is
       FIXED (D-127-2): broad FTS at FTS_MATCH_CAP (rank order survives — ORDER BY
       precedes LIMIT on both engines) → intersection with visibleTasks(ctx, doc)
       (task_id join ONLY — hits carry no ACLs and the pg branch returns extra
       columns; visibility is re-derived from the live doc per call, never cached,
       T-127-01) → filters (AND composition, Trap 5: intersection WITH the id set,
       never replacement) → limit LAST. An empty intersection is an honest empty
       result — no unfiltered fallback exists anywhere (SRCH-03, T-127-04).
       The both-empty refusal reads the RAW args, never post-fold terms (Trap 4:
       query "a" folds to [] and must stay distinguishable from both-empty).
       Rows reuse taskOut (D-127-4); filters are echoed AS APPLIED — assignee
       resolved to the member id, project to the project id, the rest as given
       (micro-choice documented here, Trap 8). search_tasks above stays
       byte-untouched (D-127-3 coexistence). */
    search_tasks_advanced: {
      description:
        'Advanced search: accent-folded full-text match combined with filters (status, assignee, labels, dueFrom/dueTo, project). Query and filters compose as intersection — an empty intersection returns an empty result, never unfiltered matches. Filter refs are resolved: the echo reports assignee as member id and project as project id; status/labels/dueFrom/dueTo are echoed as given. Results are ranked by text-match rank (not last-updated).',
      schema: {
        query: { t: 's' },
        limit: { t: 'n', min: 1, max: 200, def: 50 },
        status: { t: 'enum', values: MCP_STATUSES },
        assignee: { t: 's' },
        labels: { t: 'arr', maxLen: 10, itemMax: 40 },
        dueFrom: { t: 's', re: DUE_RE },
        dueTo: { t: 's', re: DUE_RE },
        project: { t: 's' },
      },
      run: async (ctx, a) => {
        /* D-127-1: empty query + none of the six filter keys present is refused
           (RAW args — before any folding, T-127-05). */
        const hasQuery = a.query !== undefined;
        const hasFilter = ['status', 'assignee', 'labels', 'dueFrom', 'dueTo', 'project'].some(k => a[k] !== undefined);
        if (!hasQuery && !hasFilter) throw toolError('nothing to search — pass a query or at least one filter');
        const doc = await loadDoc(ctx.ws);
        /* Filter refs resolve through the same guards as every other tool — a
           filter cannot probe invisible entities (T-127-03). Unresolved → toolError. */
        const resolvedAssignee = a.assignee !== undefined ? await resolveAssignee(ctx, a.assignee) : null;
        const resolvedProject = a.project !== undefined ? (await findVisibleProjectRef(ctx, a.project, doc)).id : null;
        /* Fold at the query boundary: only searchTerms output reaches the
           adapter — no raw string, no match-syntax injection (T-127-02). */
        const hits = hasQuery ? await searchTasks(ctx.ws.id, searchTerms(a.query), FTS_MATCH_CAP) : [];
        /* Visibility re-derived per call from the live doc (SRCH-02). */
        const vis = await visibleTasks(ctx, doc);
        /* Trap 5: id-set membership FIRST (when a query ran), then per-filter
           predicates as AND. With no query the visible set is the candidate
           pool — filters still apply alone. */
        const byId = new Map(vis.map(t => [t.id, t]));
        const candidates = hasQuery ? hits.map(h => byId.get(h.task_id)).filter(Boolean) : vis;
        const matched = candidates.filter(t => {
          if (a.status !== undefined && t.status !== a.status) return false;
          if (resolvedAssignee !== null && t.assignee !== resolvedAssignee) return false;
          if (a.labels !== undefined && !a.labels.every(lid => Array.isArray(t.labels) && t.labels.includes(lid))) return false;
          /* Trap 7: due === null is never "in range" — only a real YYYY-MM-DD
             string compares against the ISO window. */
          if (a.dueFrom !== undefined && !(typeof t.due === 'string' && t.due >= a.dueFrom)) return false;
          if (a.dueTo !== undefined && !(typeof t.due === 'string' && t.due <= a.dueTo)) return false;
          if (resolvedProject !== null && t.project !== resolvedProject) return false;
          return true;
        });
        /* Preserve the adapter's rank order — do NOT re-sort by updated. */
        const rows = matched.slice(0, a.limit ?? 50);
        /* Envelope echo: filters AS APPLIED (resolved ids for refs). */
        const filters = {};
        if (a.status !== undefined) filters.status = a.status;
        if (resolvedAssignee !== null) filters.assignee = resolvedAssignee;
        if (a.labels !== undefined) filters.labels = a.labels;
        if (a.dueFrom !== undefined) filters.dueFrom = a.dueFrom;
        if (a.dueTo !== undefined) filters.dueTo = a.dueTo;
        if (resolvedProject !== null) filters.project = resolvedProject;
        return { query: a.query, filters, total: rows.length, tasks: await Promise.all(rows.map(t => taskOut(ctx, t, doc))) };
      },
    },
    /* Workspace row settings (name/slug/color) — the PATCH /api/workspaces/:slug
       semantics mirrored: admin-gated, slug sanitized + uniqueness-checked,
       color a hex value. The MCP surface is scoped to ONE workspace via the
       key, so there is no workspace selector — "this workspace" is implicit. */
    update_workspace: {
      description:
        "Update this workspace's settings: name, URL slug, or color (hex). Changing the slug changes every workspace URL — existing browser bookmarks and open sessions keep working through redirects, but anything referencing the old URL breaks.",
      write: true,
      schema: {
        name: { t: 's', max: 60 },
        slug: { t: 's', max: 40 },
        color: { t: 's', max: 7 },
      },
      run: async (ctx, a) => {
        canWrite(ctx);
        if (ROLE_RANK[ctx.membership.role] < ROLE_RANK.admin) throw toolError('Only admins and owners can update workspace settings');
        if (a.name === undefined && a.slug === undefined && a.color === undefined) {
          throw toolError('Nothing to update — pass name, slug or color');
        }
        let name = ctx.ws.name;
        let slug = ctx.ws.slug;
        let color = ctx.ws.color || '#1D1C1A';
        if (a.name !== undefined) {
          name = String(a.name).trim().slice(0, 60);
          if (!name) throw toolError('Workspace name must not be empty');
        }
        if (a.slug !== undefined && a.slug !== slug) {
          /* Local mirror of server.js sanitizeSlug + uniqueness probe (single
             statement per facade call, so two lookups instead of one). */
          const normalized = String(a.slug)
            .toLowerCase()
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .replace(/[^a-z0-9-]+/g, '-')
            .replace(/^-+|-+$/g, '');
          const next =
            /^[a-z0-9][a-z0-9-]{0,38}[a-z0-9]$/.test(normalized) &&
            !['api', 'w', 'join', 'assets', 'static', 'health', 'login', 'signup', 'onboarding', 'settings', 'admin'].includes(normalized)
              ? normalized
              : null;
          if (!next) throw toolError('Invalid slug — use 2–40 lowercase letters, numbers, or hyphens');
          if (await db.get('select 1 from workspaces where slug = ? collate nocase and id is not ?', [next, ctx.ws.id])) {
            throw toolError(`Slug "${next}" is already taken`);
          }
          slug = next;
        }
        if (a.color !== undefined) {
          if (!/^#[0-9a-f]{6}$/i.test(String(a.color))) throw toolError('Invalid color — use a hex value like #1D1C1A');
          color = String(a.color);
        }
        await db.run('update workspaces set name = ?, slug = ?, color = ?, updated_at = ? where id = ?', [name, slug, color, now(), ctx.ws.id]);
        return { updated: true, workspace: { id: ctx.ws.id, name, slug, color } };
      },
    },
    get_prefs: {
      description:
        'The workspace-effective preferences for this API key: DEFAULT_PREFS merged with the workspace doc prefs (permCreate/defaultPrivate ride along when set). Read-only — per-user overrides live client-side; there is no write-shaped prefs tool.',
      schema: {},
      run: async ctx => {
        const doc = await loadDoc(ctx.ws);
        return {
          prefs: { ...MCP_DEFAULT_PREFS, ...(doc?.prefs || {}) },
          scope: 'workspace',
          note: 'per-user overrides live client-side; these are the workspace-effective values',
        };
      },
    },
    list_members: {
      description: 'List the members of the workspace (member ids for assignee parameters).',
      schema: {},
      run: async ctx => ({ members: await roster(ctx) }),
    },
    list_teams: {
      description: 'The teams of the workspace (definitions + member names). Membership lives in the team_members table.',
      schema: {},
      run: async ctx => {
        const doc = await loadDoc(ctx.ws);
        const defs = Array.isArray(doc?.data?.teams) ? doc.data.teams : [];
        const members = await roster(ctx);
        const rows = await db.all('select team_id, member_id from team_members where workspace_id = ?', [ctx.ws.id]);
        return {
          teams: defs.map(t => ({
            id: t?.id || null,
            name: t?.name || '',
            color: t?.color || t?.c || null,
            members: rows
              .filter(r => r.team_id === t?.id)
              .map(r => {
                const m = members.find(m => m.id === r.member_id);
                return { id: r.member_id, name: m?.name || r.member_id };
              }),
          })),
        };
      },
    },
    list_labels: {
      description:
        'The workspace label catalog with per-label task counts. Tasks store these ids in their labels[] array. Custom labels created through create_label appear here once materialized; uncatalogued ids land in `other`.',
      schema: {},
      run: async ctx => {
        const doc = await loadDoc(ctx.ws);
        const catalog = labelsCatalog(doc);
        const counts = Object.fromEntries(catalog.map(row => [row.id, 0]));
        let other = 0;
        /* [185-01] MED-02 + [185-REVIEW WR-01]: counts exclude archived
           tasks AND tasks in projects the caller cannot read (hidden-private
           leakage) — redactDoc parity. Archived PROJECTS stay visible
           (redactDoc serves them), so their task labels still count;
           unknown project ids stay too. Admin/owner mirror drift stays
           (canReadProject bypass, pinned residue). */
        const hidden = await hiddenProjectIds(ctx, doc);
        for (const t of tasksOf(doc)) {
          if (t.archived || hidden.has(t.project)) continue;
          for (const l of Array.isArray(t.labels) ? t.labels : []) {
            if (l in counts) counts[l]++;
            else other++;
          }
        }
        return {
          labels: catalog.map(row => ({ id: row.id, name: row.name, ...(row.color !== undefined ? { color: row.color } : {}), count: counts[row.id] })),
          other,
        };
      },
    },
    create_label: {
      description:
        'Create a workspace label (vocabulary, not activity — no activity entry). Admin/owner only. The first label write materializes doc.data.labels as the constant catalog copy plus the new row (lazy — no migration); later writes append. id and name are unique per workspace.',
      write: true,
      schema: {
        id: { t: 's', req: true, max: 40 },
        name: { t: 's', max: 100 },
        color: { t: 's', max: 9 },
      },
      run: async (ctx, a) => {
        canWrite(ctx);
        if (ROLE_RANK[ctx.membership.role] < ROLE_RANK.admin) throw toolError('Only admins and owners can manage the label catalog');
        if (a.color !== undefined && !/^#[0-9a-f]{3,8}$/i.test(String(a.color))) throw toolError('Invalid color — use a hex value like #C54B78');
        await writeDoc(ctx.ws, async d => {
          const catalog = labelsCatalog(d);
          if (catalog.some(row => row.id === a.id)) throw toolError(`Label id "${a.id}" already exists`);
          const name = a.name !== undefined ? a.name : a.id;
          if (catalog.some(row => row.name === name)) throw toolError(`Label name "${name}" already exists`);
          if (!Array.isArray(d.data.labels)) {
            /* Lazy materialization (D-126-3): constant copy + delta, no boot migration. */
            d.data.labels = MCP_LABELS.map(id => ({ id, name: id }));
          }
          const row = { id: a.id, name };
          if (a.color !== undefined) row.color = a.color;
          d.data.labels.push(row);
        });
        const row = { id: a.id, name: a.name !== undefined ? a.name : a.id };
        if (a.color !== undefined) row.color = a.color;
        return { created: true, label: row };
      },
    },
    update_label: {
      description:
        'Update a workspace label: rename it, change its color, or re-point its id (newId rewrites every task labels[] entry in the same transaction). Admin/owner only. Labels still served by the frozen constant catalog must be materialized first (create a label, then update it).',
      write: true,
      schema: {
        id: { t: 's', req: true, max: 40 },
        name: { t: 's', max: 100 },
        color: { t: 's', max: 9 },
        newId: { t: 's', max: 40 },
      },
      run: async (ctx, a) => {
        canWrite(ctx);
        if (ROLE_RANK[ctx.membership.role] < ROLE_RANK.admin) throw toolError('Only admins and owners can manage the label catalog');
        if (a.name === undefined && a.color === undefined && a.newId === undefined) {
          throw toolError('Nothing to update — pass name, color or newId');
        }
        if (a.color !== undefined && !/^#[0-9a-f]{3,8}$/i.test(String(a.color))) throw toolError('Invalid color — use a hex value like #C54B78');
        let outLabel = null;
        let repointed = 0;
        await writeDoc(ctx.ws, async d => {
          const table = Array.isArray(d.data.labels) ? d.data.labels : [];
          const row = table.find(r => r && typeof r === 'object' && r.id === a.id);
          if (!row) {
            /* Absent, bare-string (legacy shape), or constant-fallback ids:
               the frozen constant is NOT mutable — the catalog must be
               materialized first. */
            throw toolError(`Label not found in the materialized catalog: ${a.id} — create_label it first`);
          }
          const newId = a.newId !== undefined ? a.newId : a.id;
          if (newId !== a.id) {
            const catalog = labelsCatalog(d);
            if (catalog.some(r2 => r2.id === newId)) throw toolError(`Label id "${newId}" already exists`);
          }
          /* WR-03 fix: name uniqueness enforced on update too — create_label
             refuses duplicates, update_label must not become the side door. */
          if (a.name !== undefined) {
            const catalog = labelsCatalog(d);
            if (catalog.some(r2 => r2.id !== a.id && r2.name === a.name)) {
              throw toolError(`Label name "${a.name}" already exists`);
            }
          }
          if (a.name !== undefined) row.name = a.name;
          if (a.color !== undefined) row.color = a.color;
          if (newId !== a.id) {
            row.id = newId;
            /* Rename re-point (T-126-04): every task labels[] entry string-equal
               to the old id, in the SAME transaction. Tasks only — subtasks
               carry no labels. */
            for (const t of Array.isArray(d.data.tasks) ? d.data.tasks : []) {
              if (!Array.isArray(t?.labels)) continue;
              let touched = false;
              t.labels = t.labels.map(l => {
                if (l === a.id) {
                  touched = true;
                  return newId;
                }
                return l;
              });
              if (touched) repointed++;
            }
          }
          outLabel = { ...row };
        });
        return { updated: true, label: outLabel, repointed };
      },
    },
    /* [126-02] TPL-02 / D-126-10 — instantiate a task template through the
       pure builders: build OUTSIDE the tx, land via landInstantiation INSIDE
       ONE writeDoc (it pushes the task, computes order = maxOrder + 1, and
       writes the 'created' activity row itself — byte-parity with the UI
       path, one tx, one entry). NO `position` arg: landInstantiation
       hard-codes the order, so an accepted-but-unapplied arg would be a
       dishonest surface (checker fix); `due` is the only anchoring arg
       (D-126-10). The writeDoc tx already runs normalizeTemplatesData —
       D-14 enforced by sanitizer silence, never a second validator. */
    create_task_from_template: {
      description:
        'Instantiate a task template into a project — one transaction, one activity entry, identical to the UI path. Subtask dueOffsetDays resolve against the optional due date (or today).',
      write: true,
      schema: {
        template: { t: 's', req: true },
        project: { t: 's', req: true },
        due: { t: 's', re: DUE_RE },
      },
      run: async (ctx, a) => {
        canWrite(ctx);
        const doc = await loadDoc(ctx.ws);
        const tmpl = (Array.isArray(doc?.data?.templates) ? doc.data.templates : []).find(t => t?.id === a.template);
        if (!tmpl || tmpl.kind !== 'task') throw toolError(`Task template not found: ${a.template}`);
        const proj = await findVisibleProjectRef(ctx, a.project, doc);
        /* [Phase 181 review CR-01] Template instantiation into an EXISTING
           project is a content write — the exact bypass channel T-181-09
           closes. Same birth-project tier gate as create_task (create_task's
           own call site): the REST funnel refuses task writes below 'Can
           edit' (server.js:2236), so the doc-PUT path refuses this identical
           write. */
        await requireProjectPerm(ctx, proj, 'Can edit');
        const usedKeys = new Set(
          tasksOf(doc)
            .map(x => x.key)
            .filter(Boolean),
        );
        /* create_task's exact key walk (usedKeys snapshot outside the tx —
           the same pre-read discipline as create_task). */
        const nextKey = proj.key
          ? () => {
              let i = 100;
              while (usedKeys.has(`${proj.key}-${i}`)) i++;
              usedKeys.add(`${proj.key}-${i}`);
              return `${proj.key}-${i}`;
            }
          : undefined;
        const built = instantiateTemplate(tmpl, uid, a.due || isoDay(now()), null);
        await writeDoc(ctx.ws, async d => {
          /* [Phase 184, T-184-02] In-tx re-check against the tx-fresh doc —
             the pre-tx gate above ran on the loadDoc snapshot (181 IN-02). */
          await requireProjectPermInDoc(ctx, d, proj.id, 'Can edit');
          landInstantiation(d.data, 'task', built, {
            now: now(),
            me: ctx.membership.member_id,
            project: proj.id,
            actId: () => uid('a'),
            nextKey,
          });
        });
        return { created: true, task: await taskOut(ctx, built.tasks[0], doc) };
      },
    },
    /* [126-02] TPL-03 / D-126-9 — minimal schema { template, name?, key? }.
       The key prefix derives with the EXACT create_project algorithm; the
       project branch of landInstantiation seeds p.seq = 200 (first embedded
       task key <key>-201), unshifts projOrder, sets lead/members, and writes
       the 'createdProject' activity row. Template bodies cannot carry
       milestones (D-14) — the new project carries milestones: []. */
    create_project_from_template: {
      description:
        'Instantiate a project template: the key prefix is derived identically to create_project (or given explicitly), embedded tasks land keyed <key>-201+, one transaction, one createdProject activity entry.',
      write: true,
      schema: {
        template: { t: 's', req: true },
        name: { t: 's', max: 120 },
        key: { t: 's', re: /^[A-Z][A-Z0-9]{1,7}$/, max: 8 },
      },
      run: async (ctx, a) => {
        canWrite(ctx);
        const doc = await loadDoc(ctx.ws);
        const tmpl = (Array.isArray(doc?.data?.templates) ? doc.data.templates : []).find(t => t?.id === a.template);
        if (!tmpl || tmpl.kind !== 'project') throw toolError(`Project template not found: ${a.template}`);
        const used = new Set(
          projectsOf(doc)
            .map(p => p.key)
            .filter(Boolean),
        );
        if (a.key && used.has(a.key)) throw toolError(`Project key "${a.key}" is already taken`);
        /* create_project's exact derivation: letters from the name (the
           explicit name arg wins over the template name), candidates 4/3/5
           chars, PRJ/PRJn fallback, uniqueness against the used set. */
        const deriveKey = name => {
          const letters = String(name)
            .toUpperCase()
            .replace(/[^A-Z]/g, '');
          let key = null;
          for (const cand of [letters.slice(0, 4), letters.slice(0, 3), letters.slice(0, 5) || 'PRJ']) {
            if (cand && !used.has(cand)) {
              key = cand;
              break;
            }
          }
          if (!key) key = 'PRJ';
          let n = 2;
          while (used.has(key)) key = `PRJ${n++}`;
          used.add(key);
          return key;
        };
        /* create_project's exact derivation: letters from the FINAL name
           (the explicit name arg wins over the template body name — WR-02
           fix: keyFn receives the override so derivation uses it), candidates
           4/3/5 chars, PRJ/PRJn fallback, uniqueness against the used set. */
        const finalName = a.name ? a.name.trim() : String(tmpl.body?.name || '');
        const built = instantiateTemplate(tmpl, uid, isoDay(now()), () => a.key || deriveKey(finalName));
        if (a.name) built.project.name = finalName;
        await writeDoc(ctx.ws, async d => {
          landInstantiation(d.data, 'project', built, { now: now(), me: ctx.membership.member_id, actId: () => uid('a') });
        });
        return { created: true, project: { id: built.project.id, key: built.project.key, name: built.project.name, status: built.project.status } };
      },
    },
    /* [126-02] TPL-01 — templates are doc reads: doc.templates[] is ALREADY
       normalized by normalizeTemplatesData on every read funnel, so this
       tool consumes records verbatim and never re-validates (T-66-02,
       one-validator rule). Summary is a compact shape string: the agent
       learns what a template produces without fetching bodies. */
    list_templates: {
      description:
        'Workspace templates (task and project kinds) with a compact shape summary — subtask counts for task kind, embedded task/subtask counts for project kind.',
      schema: {},
      run: async ctx => {
        const doc = await loadDoc(ctx.ws);
        const templates = Array.isArray(doc?.data?.templates) ? doc.data.templates : [];
        const rows = templates.map(t => {
          const b = t?.body && typeof t.body === 'object' ? t.body : {};
          const subCount = (Array.isArray(b.subtasks) ? b.subtasks : []).length;
          let summary;
          if (t?.kind === 'project') {
            const embedded = Array.isArray(b.tasks) ? b.tasks : [];
            const sub = embedded.reduce((m, e) => m + (Array.isArray(e?.subtasks) ? e.subtasks.length : 0), 0);
            summary = `${embedded.length} embedded tasks, ${sub} subtasks`;
          } else {
            summary = `${typeof b.title === 'string' ? b.title : ''} · ${subCount} subtasks`;
          }
          return {
            id: t?.id || null,
            kind: t?.kind === 'project' ? 'project' : 'task',
            name: t?.name || '',
            ...(t?.icon ? { icon: t.icon } : {}),
            ...(t?.color ? { color: t.color } : {}),
            summary,
          };
        });
        return { total: rows.length, templates: rows };
      },
    },
    create_task: {
      description: 'Create a task in a project.',
      write: true,
      schema: {
        project: { t: 's', req: true },
        title: { t: 's', req: true, max: 200 },
        description: { t: 's', max: 20000 },
        status: { t: 'enum', values: MCP_STATUSES, def: 'todo' },
        assignee: { t: 's' },
        priority: { t: 'enum', values: MCP_PRIORITIES },
        due: { t: 's', re: DUE_RE },
        start: { t: 's', re: DUE_RE },
        labels: { t: 'arr', maxLen: 10, itemMax: 40 },
        recur: { t: 'enum', values: MCP_RECUR },
        subtasks: { t: 'arr', maxLen: 20, itemMax: 200 },
        position: { t: 'enum', values: ['top', 'bottom'], def: 'bottom' },
      },
      run: async (ctx, a) => {
        canWrite(ctx);
        const doc = await loadDoc(ctx.ws);
        const proj = await findVisibleProjectRef(ctx, a.project, doc);
        /* [Phase 181, T-181-07] Content-tier gate: the argument project is the
           row's birth project — checked directly (CR-01). */
        await requireProjectPerm(ctx, proj, 'Can edit');
        if (a.assignee) a.assignee = await resolveAssignee(ctx, a.assignee);
        const tasks = tasksOf(doc);
        const maxOrder = tasks.reduce((max, x) => Math.max(max, Number(x.order) || 0), 0);
        const minOrder = tasks.reduce((min, x) => Math.min(min, Number(x.order) || 0), 0);
        const n = a.position === 'top' ? minOrder - 1 : maxOrder + 1;
        const usedKeys = new Set(tasks.map(x => x.key).filter(Boolean));
        let key = null;
        if (proj.key) {
          let i = 100;
          while (usedKeys.has(`${proj.key}-${i}`)) i++;
          key = `${proj.key}-${i}`;
        }
        const t = now();
        const task = {
          id: uid('t'),
          key,
          project: proj.id,
          title: a.title.trim(),
          status: a.status || 'todo',
          assignee: a.assignee || null,
          priority: a.priority || 'none', // UI-canonical: PR[null] would crash the client renderer
          due: a.due || null,
          start: a.start || null,
          labels: Array.isArray(a.labels) ? a.labels : [],
          subtasks: (Array.isArray(a.subtasks) ? a.subtasks : []).map(title => ({ id: uid('s'), title: String(title).trim().slice(0, 200), done: false })),
          attachments: [],
          deps: [],
          desc: a.description ? (a.description.includes('<') ? a.description : `<p>${esc(a.description)}</p>`) : '',
          estimate: null,
          created: t,
          updated: t,
          order: n,
          fav: false,
          recur: a.recur || null,
        };
        await writeDoc(ctx.ws, async d => {
          /* [Phase 184, T-184-02] In-tx re-check against the tx-fresh doc (181 IN-02). */
          await requireProjectPermInDoc(ctx, d, proj.id, 'Can edit');
          d.data.tasks = Array.isArray(d.data.tasks) ? d.data.tasks : [];
          d.data.tasks.push(task);
          logActivity(d, ctx, 'created', task, {});
        });
        return { created: true, task: await taskOut(ctx, task, doc) };
      },
    },
    update_task: {
      description:
        'Update a task: title, description, dates (due/start), estimate, priority, labels or assignee (id, email, or exact name). Use move_task for status changes.',
      write: true,
      schema: {
        id: { t: 's', req: true },
        title: { t: 's', max: 200 },
        description: { t: 's', max: 20000 },
        due: { t: 's', re: DUE_RE, nullable: true },
        start: { t: 's', re: DUE_RE, nullable: true },
        estimate: { t: 's', max: 20, nullable: true },
        priority: { t: 'enum', values: MCP_PRIORITIES, nullable: true },
        labels: { t: 'arr', maxLen: 10, itemMax: 40 },
        recur: { t: 'enum', values: MCP_RECUR, nullable: true },
        assignee: { t: 's', nullable: true },
      },
      run: async (ctx, a) => {
        canWrite(ctx);
        let result = null;
        await writeDoc(ctx.ws, async d => {
          const tasks = Array.isArray(d.data.tasks) ? d.data.tasks : [];
          const t = tasks.find(x => x?.id === a.id);
          if (!t || t.archived) throw toolError(`Task not found: ${a.id}`);
          if (!(await readableProjectIds(ctx, d)).has(t.project)) throw toolError(`Task not found: ${a.id}`);
          /* [Phase 181, T-181-07] Tier gate on the STORED parent project
             (CR-01: stored parent wins; fail closed if unresolvable). */
          await requireProjectPerm(
            ctx,
            projectsOf(d).find(x => x.id === t.project),
            'Can edit',
          );
          if (a.title !== undefined && a.title.trim() !== t.title) {
            logActivity(d, ctx, 'renamed', t, { kind: 'renamedTo', value: a.title.trim() });
            t.title = a.title.trim();
          }
          if (a.description !== undefined) t.desc = a.description.includes('<') ? a.description : `<p>${esc(a.description)}</p>`;
          if (a.due !== undefined && a.due !== t.due) {
            logActivity(d, ctx, 'changedDueDateOf', t, a.due ? { kind: 'dateSet', value: a.due } : { kind: 'dateCleared' });
            t.due = a.due;
          }
          if (a.start !== undefined && a.start !== t.start) {
            logActivity(d, ctx, 'changedStartDateOf', t, a.start ? { kind: 'dateSet', value: a.start } : { kind: 'dateCleared' });
            t.start = a.start;
          }
          if (a.estimate !== undefined && a.estimate !== t.estimate) {
            logActivity(d, ctx, 'estimated', t, a.estimate ? { kind: 'estimateSet', value: a.estimate } : {});
            t.estimate = a.estimate || null;
          }
          if (a.priority !== undefined && a.priority !== t.priority) {
            const cleared = a.priority === null || a.priority === 'none';
            logActivity(d, ctx, 'changedPriorityOf', t, { kind: 'prioritySet', value: cleared ? 'none' : a.priority }); // same shape as the UI setter (actions.js)
            t.priority = cleared ? 'none' : a.priority; // UI-canonical: never store null (PR[null] crashes the client renderer)
          }
          if (a.labels !== undefined) {
            logActivity(d, ctx, 'updatedLabelsOn', t, {});
            t.labels = a.labels;
          }
          if (a.recur !== undefined && a.recur !== t.recur) {
            logActivity(d, ctx, 'setRepeatOn', t, a.recur ? { kind: 'repeatSet', id: a.recur.toLowerCase() } : {});
            t.recur = a.recur || null;
          }
          if (a.assignee !== undefined && a.assignee !== t.assignee) {
            if (a.assignee) a.assignee = await resolveAssignee(ctx, a.assignee);
            const members = await roster(ctx);
            logActivity(
              d,
              ctx,
              'assigned',
              t,
              a.assignee ? { kind: 'assignedTo', value: members.find(m => m.id === a.assignee)?.name || a.assignee } : { kind: 'unassigned' },
            );
            t.assignee = a.assignee || null;
          }
          t.updated = now();
          result = await taskOut(ctx, t, d);
        });
        return { updated: true, task: result };
      },
    },
    move_task: {
      description: `Move a task to another column (status). Statuses: ${MCP_STATUSES.join(', ')} — any transition allowed.`,
      write: true,
      schema: { id: { t: 's', req: true }, status: { t: 'enum', values: MCP_STATUSES, req: true } },
      run: async (ctx, a) => {
        canWrite(ctx);
        let result = null;
        await writeDoc(ctx.ws, async d => {
          const tasks = Array.isArray(d.data.tasks) ? d.data.tasks : [];
          const t = tasks.find(x => x?.id === a.id);
          if (!t || t.archived) throw toolError(`Task not found: ${a.id}`);
          if (!(await readableProjectIds(ctx, d)).has(t.project)) throw toolError(`Task not found: ${a.id}`);
          /* [Phase 181, T-181-07] Tier gate on the STORED parent project (CR-01). */
          await requireProjectPerm(
            ctx,
            projectsOf(d).find(x => x.id === t.project),
            'Can edit',
          );
          const from = t.status || 'todo';
          if (from !== a.status) {
            logActivity(d, ctx, a.status === 'done' ? 'completed' : 'moved', t, { kind: 'statusMoved', from, to: a.status });
            t.status = a.status;
            t.updated = now();
          }
          result = await taskOut(ctx, t, d);
        });
        return { moved: true, task: result };
      },
    },
    add_comment: {
      description: 'Post a comment on a task. The author shown is the API key owner.',
      write: true,
      schema: { task: { t: 's', req: true }, text: { t: 's', req: true, max: 4000 } },
      run: async (ctx, a) => {
        canWrite(ctx);
        const doc = await loadDoc(ctx.ws);
        const t = await findVisibleTask(ctx, a.task, doc);
        /* [Phase 181, T-181-08] Tier gate on the comment's STORED parent
           project at 'Can comment' (server.js:2264–2265 parity). */
        await requireProjectPerm(
          ctx,
          projectsOf(doc).find(x => x.id === t.project),
          'Can comment',
        );
        const comment = { id: uid('c'), task: t.id, by: ctx.membership.member_id || null, at: now(), text: a.text.trim(), re: {} };
        await writeDoc(ctx.ws, async d => {
          /* [Phase 184, T-184-02] In-tx re-check against the tx-fresh doc (181 IN-02).
             LW-01 (184 review): re-resolve the item's LIVE project in the fresh doc —
             a concurrent move re-points t.project and the stale id would gate the
             old project while the write lands in the new one. */
          const liveTask = tasksOf(d).find(x => x.id === t.id);
          await requireProjectPermInDoc(ctx, d, liveTask?.project ?? t.project, 'Can comment');
          d.data.comments = Array.isArray(d.data.comments) ? d.data.comments : [];
          d.data.comments.push(comment);
          logActivity(d, ctx, 'commentedOn', tasksOf(d).find(x => x.id === t.id) || t, {});
        });
        return { posted: true, comment: { id: comment.id, at: comment.at } };
      },
    },
    add_subtask: {
      description: 'Add a subtask to a task.',
      write: true,
      schema: { task: { t: 's', req: true }, title: { t: 's', req: true, max: 200 } },
      run: async (ctx, a) => {
        canWrite(ctx);
        const doc = await loadDoc(ctx.ws);
        const t = await findVisibleTask(ctx, a.task, doc);
        /* [Phase 181, T-181-09] Tier gate on the stored parent project (Pitfall 5). */
        await requireProjectPerm(
          ctx,
          projectsOf(doc).find(x => x.id === t.project),
          'Can edit',
        );
        const sub = { id: uid(), title: a.title.trim(), done: false };
        await writeDoc(ctx.ws, async d => {
          /* [Phase 184, T-184-02] In-tx re-check against the tx-fresh doc (181 IN-02).
             LW-01 (184 review): re-resolve the item's LIVE project in the fresh doc —
             a concurrent move re-points t.project and the stale id would gate the
             old project while the write lands in the new one. */
          const liveTask = tasksOf(d).find(x => x.id === t.id);
          await requireProjectPermInDoc(ctx, d, liveTask?.project ?? t.project, 'Can edit');
          const live = tasksOf(d).find(x => x.id === t.id);
          live.subtasks = Array.isArray(live.subtasks) ? live.subtasks : [];
          live.subtasks.push(sub);
          live.updated = now();
          logActivity(d, ctx, 'addedSubtaskTo', live, { kind: 'subtaskAdded', value: sub.title });
        });
        return { added: true, subtask: sub };
      },
    },
    toggle_subtask: {
      description: 'Check/uncheck a subtask. The subtask id (or 0-based index) comes from get_task.',
      write: true,
      schema: {
        task: { t: 's', req: true },
        subtask: { t: 's' },
        index: { t: 'n', min: 0, max: 99 },
      },
      run: async (ctx, a) => {
        canWrite(ctx);
        const doc = await loadDoc(ctx.ws);
        const t = await findVisibleTask(ctx, a.task, doc);
        /* [Phase 181, T-181-09] Tier gate on the stored parent project (Pitfall 5). */
        await requireProjectPerm(
          ctx,
          projectsOf(doc).find(x => x.id === t.project),
          'Can edit',
        );
        let result = null;
        await writeDoc(ctx.ws, async d => {
          /* [Phase 184, T-184-02] In-tx re-check against the tx-fresh doc (181 IN-02).
             LW-01 (184 review): re-resolve the item's LIVE project in the fresh doc —
             a concurrent move re-points t.project and the stale id would gate the
             old project while the write lands in the new one. */
          const liveTask = tasksOf(d).find(x => x.id === t.id);
          await requireProjectPermInDoc(ctx, d, liveTask?.project ?? t.project, 'Can edit');
          const live = tasksOf(d).find(x => x.id === t.id);
          const list = Array.isArray(live.subtasks) ? live.subtasks : [];
          const s = a.subtask ? list.find(x => x.id === a.subtask) : list[a.index];
          if (!s) throw toolError(`Subtask not found on ${t.id}`);
          s.done = !s.done;
          live.updated = now();
          logActivity(d, ctx, s.done ? 'completedSubtaskOn' : 'reopenedSubtaskOn', live, { kind: 'quoted', value: s.title });
          result = { id: s.id, title: s.title, done: s.done, total: list.length, doneCount: list.filter(x => x.done).length };
        });
        return { toggled: true, subtask: result };
      },
    },
    set_dependencies: {
      description: 'Set the blocked-by dependencies of a task (array of task ids, replaces the whole list).',
      write: true,
      schema: {
        task: { t: 's', req: true },
        deps: { t: 'arr', maxLen: 50, itemMax: 64 },
      },
      run: async (ctx, a) => {
        canWrite(ctx);
        const doc = await loadDoc(ctx.ws);
        const t = await findVisibleTask(ctx, a.task, doc);
        /* [Phase 181, T-181-09] Tier gate on the stored parent project (Pitfall 5). */
        await requireProjectPerm(
          ctx,
          projectsOf(doc).find(x => x.id === t.project),
          'Can edit',
        );
        const ids = new Set(tasksOf(doc).map(x => x.id));
        for (const dep of a.deps) {
          if (!ids.has(dep)) throw toolError(`Unknown task id in deps: ${dep}`);
          if (dep === t.id) throw toolError('A task cannot depend on itself');
        }
        await writeDoc(ctx.ws, async d => {
          /* [Phase 184, T-184-02] In-tx re-check against the tx-fresh doc (181 IN-02).
             LW-01 (184 review): re-resolve the item's LIVE project in the fresh doc —
             a concurrent move re-points t.project and the stale id would gate the
             old project while the write lands in the new one. */
          const liveTask = tasksOf(d).find(x => x.id === t.id);
          await requireProjectPermInDoc(ctx, d, liveTask?.project ?? t.project, 'Can edit');
          const live = tasksOf(d).find(x => x.id === t.id);
          live.deps = a.deps;
          live.updated = now();
          logActivity(d, ctx, 'updatedDependenciesOf', live, {});
        });
        return { updated: true, deps: a.deps };
      },
    },
    handoff_task: {
      description:
        'Atomic review handoff: move a task to review, optionally reassign it, and post a summary comment — the gesture of an agent finishing work. One transaction, one activity trail.',
      write: true,
      schema: {
        id: { t: 's', req: true },
        summary: { t: 's', max: 4000 },
        assignee: { t: 's', max: 200 },
      },
      run: async (ctx, a) => {
        canWrite(ctx);
        const doc = await loadDoc(ctx.ws);
        const t = await findVisibleTask(ctx, a.id, doc);
        /* [Phase 181, T-181-09] Tier gate on the stored parent project (Pitfall 5). */
        await requireProjectPerm(
          ctx,
          projectsOf(doc).find(x => x.id === t.project),
          'Can edit',
        );
        const leadId = a.assignee ? await resolveAssignee(ctx, a.assignee) : null;
        let result = null;
        await writeDoc(ctx.ws, async d => {
          /* [Phase 184, T-184-02] In-tx re-check against the tx-fresh doc (181 IN-02).
             LW-01 (184 review): re-resolve the item's LIVE project in the fresh doc —
             a concurrent move re-points t.project and the stale id would gate the
             old project while the write lands in the new one. */
          const liveTask = tasksOf(d).find(x => x.id === t.id);
          await requireProjectPermInDoc(ctx, d, liveTask?.project ?? t.project, 'Can edit');
          const live = tasksOf(d).find(x => x.id === t.id);
          if (live.archived) throw toolError(`Task not found: ${a.id}`);
          const members = await roster(ctx);
          if (leadId && leadId !== live.assignee) {
            logActivity(d, ctx, 'assigned', live, { kind: 'assignedTo', value: members.find(m => m.id === leadId)?.name || leadId });
            live.assignee = leadId;
          }
          const from = live.status || 'todo';
          if (from !== 'review') {
            logActivity(d, ctx, from === 'done' ? 'reopened' : 'moved', live, { kind: 'statusMoved', from, to: 'review' });
            live.status = 'review';
          }
          if (a.summary && a.summary.trim()) {
            const comment = { id: uid('c'), task: live.id, by: ctx.membership.member_id || null, at: now(), text: a.summary.trim(), re: {} };
            d.data.comments = Array.isArray(d.data.comments) ? d.data.comments : [];
            d.data.comments.push(comment);
            logActivity(d, ctx, 'commentedOn', live, {});
            result = { commentId: comment.id };
          }
          live.updated = now();
        });
        return {
          handedOff: true,
          task: await taskOut(
            ctx,
            tasksOf(await loadDoc(ctx.ws)).find(x => x.id === t.id),
            doc,
          ),
          ...result,
        };
      },
    },
    archive_task: {
      description: 'Archive a task (hidden from every view; use restore_task to bring it back).',
      write: true,
      schema: { id: { t: 's', req: true } },
      run: async (ctx, a) => {
        canWrite(ctx);
        await writeDoc(ctx.ws, async d => {
          const t = tasksOf(d).find(x => x?.id === a.id);
          if (!t) throw toolError(`Task not found: ${a.id}`);
          if (!(await readableProjectIds(ctx, d)).has(t.project)) throw toolError(`Task not found: ${a.id}`);
          /* [Phase 181, T-181-09] Tier gate on the stored parent project (Pitfall 5). */
          await requireProjectPerm(
            ctx,
            projectsOf(d).find(x => x.id === t.project),
            'Can edit',
          );
          if (!t.archived) {
            t.archived = true;
            t.archivedAt = now();
            logActivity(d, ctx, 'archived', t, {});
          }
        });
        return { archived: true };
      },
    },
    restore_task: {
      description: 'Restore an archived task.',
      write: true,
      schema: { id: { t: 's', req: true } },
      run: async (ctx, a) => {
        canWrite(ctx);
        await writeDoc(ctx.ws, async d => {
          const tasks = Array.isArray(d.data.tasks) ? d.data.tasks : [];
          const t = tasks.find(x => x?.id === a.id && x.archived);
          if (!t) throw toolError(`Archived task not found: ${a.id}`);
          if (!(await readableProjectIds(ctx, d)).has(t.project)) throw toolError(`Task not found: ${a.id}`);
          /* [Phase 181, T-181-09] Tier gate on the stored parent project (Pitfall 5). */
          await requireProjectPerm(
            ctx,
            projectsOf(d).find(x => x.id === t.project),
            'Can edit',
          );
          t.archived = false;
          t.archivedAt = null;
          logActivity(d, ctx, 'restored', t, {});
        });
        return { restored: true };
      },
    },
    list_views: {
      description:
        "The API key owner's saved views in this workspace: live sentinel rows (name empty) and named views, as summaries (key, name, kind, schemaVersion). View blobs are per-user private state — only this key's own rows are reachable.",
      schema: {},
      run: async ctx => {
        const rows = await db.all('select key, name, blob, schema_version from saved_views where workspace_id = ? and user_id = ? order by key, name', [
          ctx.ws.id,
          ctx.user.id,
        ]);
        return {
          total: rows.length,
          views: rows.map(r => ({ key: r.key, name: r.name, kind: r.name === '' ? 'live' : 'named', schemaVersion: r.schema_version })),
        };
      },
    },
    run_view: {
      description:
        'One saved view of the API key owner, returned verbatim (the whitelisted blob keys only) plus a describe of the supported view shape. Project references inside filters[].v are redacted to the projects the key owner can read; no tasks are resolved or evaluated server-side. Omit name for the live sentinel view; named views exist only for the tasks and mytasks tables.',
      schema: { key: { t: 's', req: true, max: 40 }, name: { t: 's', max: 100 } },
      run: async (ctx, a) => {
        const key = String(a.key).trim();
        const name = a.name !== undefined ? String(a.name).trim() : '';
        if (name !== '' && !NAMED_VIEW_KEYS.includes(key)) {
          throw toolError(`Named views exist only for the "${NAMED_VIEW_KEYS.join('" and "')}" tables — "${key}" carries live state only`);
        }
        const row = await db.get('select blob, schema_version from saved_views where workspace_id = ? and user_id = ? and key = ? and name = ?', [
          ctx.ws.id,
          ctx.user.id,
          key,
          name,
        ]);
        /* Lenient-load contract (server viewsBody precedent): corrupt JSON or
           an absent row read as defaults — never a 500. */
        let raw = {};
        if (row?.blob) {
          try {
            raw = JSON.parse(row.blob);
          } catch {
            raw = {};
          }
        }
        const blob = sanitizeViewBlob(raw);
        /* VW-03 — the one sanctioned blob mutation: project references are
           re-checked against readableProjectIds on EVERY call (visibility can
           change after the view was saved; admins/owners see everything).
           Emptied filter entries are dropped — an empty v is matchF
           pass-through, so dropping is the honest shape. Label ids and
           assignee ids are workspace vocabulary / roster ids: untouched. */
        if (Array.isArray(blob.filters)) {
          const ok = await readableProjectIds(ctx, await loadDoc(ctx.ws));
          blob.filters = blob.filters.filter(f => {
            if (!f || typeof f !== 'object' || f.f !== 'project' || !Array.isArray(f.v)) return true;
            const v = f.v.filter(x => ok.has(x));
            if (!v.length) return false;
            f.v = v;
            return true;
          });
        }
        return {
          view: { key, name, blob, schemaVersion: row?.schema_version ?? null },
          describe: {
            blobKeys: [...VIEW_BLOB_KEYS],
            filterFields: ['status', 'assignee', 'priority', 'due', 'project', 'labels', 'created', 'updated'],
            filterOps: ['is', 'not'],
            note: 'the blob is returned verbatim from the saved view (whitelisted keys only) — nothing is executed server-side',
          },
        };
      },
    },
    /* [126-02] NTF-01 / T-126-05 — self-scope mutation, delete_comment's
       ownership-check shape. The ownership field is n.to in MEMBER_ID space
       (never ctx.user.id — the two id spaces); the refusal is the SAME
       generic not-found error whether the row is absent OR addressed to
       someone else (no existence leak). A legacy membership with a null
       member_id never mutates (canReadProject's !mid posture).
       D-126-4: NO logActivity — notifs are not activity. */
    mark_notification_read: {
      description: 'Mark one of YOUR OWN notifications as read. Notifications addressed to other members answer the same not-found error (self-scope only).',
      write: true,
      schema: { id: { t: 's', req: true } },
      run: async (ctx, a) => {
        canWrite(ctx);
        const me = ctx.membership.member_id;
        if (!me) throw toolError(`Notification not found: ${a.id}`);
        await writeDoc(ctx.ws, async d => {
          const notifs = Array.isArray(d.data.notifs) ? d.data.notifs : [];
          const n = notifs.find(x => x?.id === a.id);
          if (!n || n.to !== me) throw toolError(`Notification not found: ${a.id}`);
          n.read = true;
        });
        return { updated: true };
      },
    },
    /* [126-02] NTF-02 / D-126-8 / T-126-06/07 — send an agent-authored note:
       `to` resolves through resolveMembership (a live memberships row —
       dead users refuse for free); `by` is FORCED to the key owner's
       member_id (anti-spoofing, never read from args); type enum is
       ['note'] only (the machine types are client semantics agents must
       not fake); self-notify refused (notifyMembers self-skip). An unread
       row with the same (to, type, task, by) refreshes snippet + at IN
       PLACE instead of pushing a duplicate (store.js:450-454 owner ruling).
       Delivery honesty: writeDoc runs no queueNotifEmails /
       enqueueWebhookDeliveries — the fan-out lives only in the doc-PUT
       route. D-126-4: NO logActivity. */
    send_notification: {
      description:
        'Send a note notification to a workspace member (delivered in-app only; no email/push/webhook). The sender is always the API key owner; you cannot notify yourself.',
      write: true,
      schema: {
        to: { t: 's', req: true },
        type: { t: 'enum', values: ['note'], def: 'note' },
        task: { t: 's' },
        project: { t: 's' },
        snippet: { t: 's', req: true, max: 500 },
      },
      run: async (ctx, a) => {
        canWrite(ctx);
        const me = ctx.membership.member_id;
        if (!me) throw toolError('Your API key has no workspace member identity — notifications cannot be sent');
        const resolved = await resolveMembership(ctx, a.to);
        if (resolved.member_id === me) throw toolError('You cannot notify yourself');
        const row = {
          id: uid('n'),
          to: resolved.member_id,
          type: 'note',
          by: me,
          task: a.task || null,
          project: a.project || null,
          snippet: a.snippet,
          at: now(),
          read: false,
        };
        let refreshed = false;
        await writeDoc(ctx.ws, async d => {
          const notifs = Array.isArray(d.data.notifs) ? d.data.notifs : [];
          const dup = notifs.find(n => n && n.to === row.to && n.type === row.type && n.task === row.task && n.by === row.by && !n.read);
          if (dup) {
            dup.snippet = row.snippet;
            dup.at = row.at;
            refreshed = true;
          } else {
            notifs.unshift(row);
            d.data.notifs = notifs;
          }
        });
        return { sent: true, refreshed, to: row.to };
      },
    },
    list_notifications: {
      description: 'The workspace inbox: notifications (mentions, assignments, moves), newest first, names resolved.',
      schema: { unreadOnly: { t: 'b' }, limit: { t: 'n', min: 1, max: 100, def: 30 } },
      run: async (ctx, a) => {
        const doc = await loadDoc(ctx.ws);
        const members = await roster(ctx);
        /* [185-01] MED-02 + [185-REVIEW WR-01]: two-term row predicate
           mirroring redactDoc + hiddenTaskIds (server.js) — a row drops
           when its `project` is hidden OR its `task` belongs to a hidden
           project. The hidden set is canReadProject only (archived
           projects stay visible — redactDoc serves them; unknown/deleted
           project ids stay, unknown/deleted task ids stay). Filter runs
           BEFORE the limit slice — a hidden row never consumes a limit
           slot. */
        const visibleRow = hiddenRowFilter(await hiddenProjectIds(ctx, doc), doc);
        const tasks = new Map(tasksOf(doc).map(t => [t.id, t]));
        const projects = new Map(projectsOf(doc).map(p => [p.id, p]));
        const rows = (Array.isArray(doc?.data?.notifs) ? doc.data.notifs : [])
          .filter(visibleRow)
          .filter(n => n && typeof n.to === 'string')
          .filter(n => !a.unreadOnly || !n.read)
          .slice(0, a.limit ?? 30)
          .map(n => ({
            id: n.id || null,
            to: n.to,
            toName: members.find(m => m.id === n.to)?.name || n.to,
            type: n.type || null,
            by: n.by || null,
            byName: n.by ? members.find(m => m.id === n.by)?.name || n.by : null,
            task: n.task || null,
            taskTitle: n.task ? tasks.get(n.task)?.title || null : null,
            project: n.project || null,
            projectName: n.project ? projects.get(n.project)?.name || null : null,
            snippet: n.snippet || '',
            at: n.at,
            read: !!n.read,
          }));
        return { total: rows.length, notifications: rows };
      },
    },
    list_activity: {
      description: 'Recent workspace activity, newest first (machine verbs + human names resolved).',
      schema: { limit: { t: 'n', min: 1, max: 100, def: 30 } },
      run: async (ctx, a) => {
        const doc = await loadDoc(ctx.ws);
        const members = await roster(ctx);
        /* [185-01] MED-02 + [185-REVIEW WR-01]: same visibleRow predicate
           as list_notifications (project hidden OR task's project hidden,
           redactDoc parity — archived projects and unknown ids stay) —
           applied BEFORE the limit slice. */
        const visibleRow = hiddenRowFilter(await hiddenProjectIds(ctx, doc), doc);
        const tasks = new Map(tasksOf(doc).map(t => [t.id, t]));
        const projects = new Map(projectsOf(doc).map(p => [p.id, p]));
        const rows = (Array.isArray(doc?.data?.activity) ? doc.data.activity : [])
          .filter(visibleRow)
          .slice(0, a.limit ?? 30)
          .map(e => ({
            verb: e.verb,
            by: e.by,
            byName: e.by ? members.find(m => m.id === e.by)?.name || e.by : null,
            task: e.task || null,
            taskTitle: e.task ? tasks.get(e.task)?.title || null : null,
            project: e.project || null,
            projectName: e.project ? projects.get(e.project)?.name || null : null,
            at: e.at,
            extra: e.extra || {},
          }));
        return { total: rows.length, activity: rows };
      },
    },
    remove_subtask: {
      description: 'Delete a subtask from a task. The id (or 0-based index) comes from get_task.',
      write: true,
      schema: {
        task: { t: 's', req: true },
        subtask: { t: 's' },
        index: { t: 'n', min: 0, max: 99 },
      },
      run: async (ctx, a) => {
        canWrite(ctx);
        const doc = await loadDoc(ctx.ws);
        const t = await findVisibleTask(ctx, a.task, doc);
        /* [Phase 181, T-181-09] Tier gate on the stored parent project (Pitfall 5). */
        await requireProjectPerm(
          ctx,
          projectsOf(doc).find(x => x.id === t.project),
          'Can edit',
        );
        let result = null;
        await writeDoc(ctx.ws, async d => {
          /* [Phase 184, T-184-02] In-tx re-check against the tx-fresh doc (181 IN-02).
             LW-01 (184 review): re-resolve the item's LIVE project in the fresh doc —
             a concurrent move re-points t.project and the stale id would gate the
             old project while the write lands in the new one. */
          const liveTask = tasksOf(d).find(x => x.id === t.id);
          await requireProjectPermInDoc(ctx, d, liveTask?.project ?? t.project, 'Can edit');
          const live = tasksOf(d).find(x => x.id === t.id);
          const list = Array.isArray(live.subtasks) ? live.subtasks : [];
          const i = a.subtask ? list.findIndex(x => x.id === a.subtask) : a.index;
          if (i < 0 || !list[i]) throw toolError(`Subtask not found on ${t.id}`);
          result = { id: list[i].id, title: list[i].title };
          live.subtasks = list.filter((_, j) => j !== i);
          live.updated = now();
        });
        return { removed: true, subtask: result };
      },
    },
    rename_subtask: {
      description: 'Rename a subtask.',
      write: true,
      schema: {
        task: { t: 's', req: true },
        subtask: { t: 's', req: true },
        title: { t: 's', req: true, max: 200 },
      },
      run: async (ctx, a) => {
        canWrite(ctx);
        const doc = await loadDoc(ctx.ws);
        const t = await findVisibleTask(ctx, a.task, doc);
        /* [Phase 181, T-181-09] Tier gate on the stored parent project (Pitfall 5). */
        await requireProjectPerm(
          ctx,
          projectsOf(doc).find(x => x.id === t.project),
          'Can edit',
        );
        await writeDoc(ctx.ws, async d => {
          /* [Phase 184, T-184-02] In-tx re-check against the tx-fresh doc (181 IN-02).
             LW-01 (184 review): re-resolve the item's LIVE project in the fresh doc —
             a concurrent move re-points t.project and the stale id would gate the
             old project while the write lands in the new one. */
          const liveTask = tasksOf(d).find(x => x.id === t.id);
          await requireProjectPermInDoc(ctx, d, liveTask?.project ?? t.project, 'Can edit');
          const live = tasksOf(d).find(x => x.id === t.id);
          const s = (Array.isArray(live.subtasks) ? live.subtasks : []).find(x => x.id === a.subtask);
          if (!s) throw toolError(`Subtask not found on ${t.id}`);
          s.title = a.title.trim();
          live.updated = now();
        });
        return { renamed: true };
      },
    },
    reorder_task: {
      description: 'Move a task within its column: top, bottom, or relative to another task (before/after).',
      write: true,
      schema: {
        id: { t: 's', req: true },
        top: { t: 'b' },
        bottom: { t: 'b' },
        before: { t: 's' },
        after: { t: 's' },
      },
      run: async (ctx, a) => {
        canWrite(ctx);
        const hints = [a.top, a.bottom, a.before, a.after].filter(x => x !== undefined).length;
        if (hints !== 1) throw toolError('Provide exactly one of: top, bottom, before, after');
        let result = null;
        await writeDoc(ctx.ws, async d => {
          const live = tasksOf(d).find(x => x.id === a.id);
          if (!live) throw toolError(`Task not found: ${a.id}`);
          if (!(await readableProjectIds(ctx, d)).has(live.project)) throw toolError(`Task not found: ${a.id}`);
          /* [Phase 181, T-181-09] Tier gate on the stored parent project (Pitfall 5). */
          await requireProjectPerm(
            ctx,
            projectsOf(d).find(x => x.id === live.project),
            'Can edit',
          );
          const column = tasksOf(d)
            .filter(x => !x.archived && x.project === live.project && (x.status || 'todo') === (live.status || 'todo') && x.id !== live.id)
            .sort((x, y) => (Number(x.order) || 0) - (Number(y.order) || 0));
          let order;
          if (a.top) order = (Number(column[0]?.order) || 0) - 1;
          else if (a.bottom) order = (Number(column[column.length - 1]?.order) || 0) + 1;
          else {
            const refId = a.before || a.after;
            const ref = tasksOf(d).find(x => x.id === refId);
            if (!ref || ref.project !== live.project || (ref.status || 'todo') !== (live.status || 'todo')) {
              throw toolError(`Reference task must be in the same project and column: ${refId}`);
            }
            const i = column.findIndex(x => x.id === refId);
            const prev = a.before ? column[i - 1] : column[i];
            const next = a.before ? column[i] : column[i + 1];
            order = ((Number(prev?.order) || Number(next?.order) || 0) + (Number(next?.order) || Number(prev?.order) || 0)) / 2;
          }
          live.order = order;
          live.updated = now();
          result = { id: live.id, order: live.order, columnSize: column.length + 1 };
        });
        return { reordered: true, task: result };
      },
    },
    delete_comment: {
      description: "Delete a comment. Only the API key owner's own comments can be deleted.",
      write: true,
      schema: { comment: { t: 's', req: true } },
      run: async (ctx, a) => {
        canWrite(ctx);
        await writeDoc(ctx.ws, async d => {
          const comments = Array.isArray(d.data.comments) ? d.data.comments : [];
          const c = comments.find(x => x?.id === a.comment);
          if (!c) throw toolError(`Comment not found: ${a.comment}`);
          /* [Phase 181 review WR-01] Visibility BEFORE tier BEFORE ownership:
             resolve the comment's STORED parent (stored parent wins) and
             refuse an unreadable one with the exact not-found shape — hidden
             ≡ nonexistent holds for comments on the delete path too. The old
             ownership-first ordering let `Only your own comments can be
             deleted` leak the existence of a comment in a project the caller
             cannot even read (existence oracle across the visibility
             boundary). */
          const pt = tasksOf(d).find(x => x.id === c?.task);
          const pp = projectsOf(d).find(x => x.id === pt?.project);
          if (pp && !(await canReadProject(ctx, pp))) throw toolError(`Comment not found: ${a.comment}`);
          /* [Phase 181, T-181-08] Tier gate on the comment's STORED parent
             project at 'Can comment' (server.js:2264–2265 parity). An
             unresolvable stored parent fails closed inside requireProjectPerm
             with the keyed projectParentUnresolvable refusal ([WR-03]). */
          await requireProjectPerm(ctx, pp, 'Can comment');
          if (c.by !== ctx.membership.member_id) throw toolError('Only your own comments can be deleted');
          d.data.comments = comments.filter(x => x !== c);
        });
        return { deleted: true };
      },
    },
    create_tasks: {
      description: 'Create several tasks at once in the same project — one transaction, one activity entry per task. Max 20 per call.',
      write: true,
      schema: {
        project: { t: 's', req: true },
        tasks: { t: 'objs', maxLen: 20 },
      },
      run: async (ctx, a) => {
        canWrite(ctx);
        const doc = await loadDoc(ctx.ws);
        const proj = await findVisibleProjectRef(ctx, a.project, doc);
        /* Each item carries the create_task fields minus `project`. */
        const items = (Array.isArray(a.tasks) ? a.tasks : []).map(t => {
          if (!t || typeof t !== 'object' || typeof t.title !== 'string' || !t.title.trim()) {
            throw toolError('Every item of tasks[] needs a non-empty "title"');
          }
          if (
            Object.keys(t).some(
              k => !['title', 'description', 'status', 'assignee', 'priority', 'due', 'start', 'labels', 'recur', 'estimate', 'subtasks'].includes(k),
            )
          ) {
            throw toolError(
              `Unknown key in tasks[] item: ${Object.keys(t)
                .filter(k => !['title', 'description', 'status', 'assignee', 'priority', 'due', 'start', 'labels', 'recur', 'estimate', 'subtasks'].includes(k))
                .join(', ')}`,
            );
          }
          if (t.status && !MCP_STATUSES.includes(t.status)) throw toolError(`tasks[] item status must be one of: ${MCP_STATUSES.join(', ')}`);
          if (t.priority && !MCP_PRIORITIES.includes(t.priority)) throw toolError(`tasks[] item priority must be one of: ${MCP_PRIORITIES.join(', ')}`);
          if (t.due && !DUE_RE.test(t.due)) throw toolError('tasks[] item due must be YYYY-MM-DD');
          if (t.start && !DUE_RE.test(t.start)) throw toolError('tasks[] item start must be YYYY-MM-DD');
          if (t.recur && !MCP_RECUR.includes(t.recur)) throw toolError(`tasks[] item recur must be one of: ${MCP_RECUR.join(', ')}`);
          if (t.labels && (!Array.isArray(t.labels) || t.labels.length > 10)) throw toolError('tasks[] item labels must be an array of at most 10 strings');
          if (t.subtasks && (!Array.isArray(t.subtasks) || t.subtasks.length > 20))
            throw toolError('tasks[] item subtasks must be an array of at most 20 strings');
          return t;
        });
        if (!items.length) throw toolError('tasks[] must not be empty');
        /* [Phase 184, T-184-04, 181 IN-01] ONE tier evaluation per DISTINCT
           project per request — the batch carries a single resolved birth
           project, so the former per-item loop re-evaluated one project
           ≤20×. Refusal semantics unchanged: the first (and only) denial
           fails the whole call with the REST refusal key (single-response
           MCP shape), mirroring the REST refusal-array posture
           (server.js:2313). Items spanning distinct projects still gate
           per distinct project — none of today's tools do, and the loop is
           gone rather than generalized. */
        await requireProjectPerm(ctx, proj, 'Can edit');
        const assignees = new Map();
        for (const it of items) {
          if (it.assignee && !assignees.has(it.assignee)) assignees.set(it.assignee, await resolveAssignee(ctx, it.assignee));
        }
        const created = [];
        await writeDoc(ctx.ws, async d => {
          /* [Phase 184, T-184-02] In-tx re-check against the tx-fresh doc (181 IN-02). */
          await requireProjectPermInDoc(ctx, d, proj.id, 'Can edit');
          const tasks = Array.isArray(d.data.tasks) ? d.data.tasks : [];
          let n = tasks.reduce((max, x) => Math.max(max, Number(x.order) || 0), 0);
          const usedKeys = new Set(tasks.map(x => x.key).filter(Boolean));
          for (const it of items) {
            n++;
            let key = null;
            if (proj.key) {
              let i = 100;
              while (usedKeys.has(`${proj.key}-${i}`)) i++;
              key = `${proj.key}-${i}`;
              usedKeys.add(key);
            }
            const t = now();
            const task = {
              id: uid(),
              key,
              project: proj.id,
              title: it.title.trim(),
              status: it.status || 'todo',
              assignee: it.assignee ? assignees.get(it.assignee) : null,
              priority: it.priority || 'none', // UI-canonical: PR[null] would crash the client renderer
              due: it.due || null,
              start: it.start || null,
              labels: Array.isArray(it.labels) ? it.labels : [],
              subtasks: (Array.isArray(it.subtasks) ? it.subtasks : []).map(title => ({
                id: uid('s'),
                title: String(title).trim().slice(0, 200),
                done: false,
              })),
              attachments: [],
              deps: [],
              desc: it.description ? (it.description.includes('<') ? it.description : `<p>${esc(it.description)}</p>`) : '',
              estimate: it.estimate || null,
              created: t,
              updated: t,
              order: n,
              fav: false,
              recur: it.recur || null,
            };
            tasks.push(task);
            logActivity(d, ctx, 'created', task, {});
            created.push(task);
          }
          d.data.tasks = tasks;
        });
        return { created: created.length, tasks: await Promise.all(created.map(t => taskOut(ctx, t, doc))) };
      },
    },
    list_comments: {
      description: 'List the comments on a task, oldest first.',
      schema: { task: { t: 's', req: true } },
      run: async (ctx, a) => {
        const doc = await loadDoc(ctx.ws);
        const t = await findVisibleTask(ctx, a.task, doc);
        const rows = await Promise.all(
          (doc?.data?.comments || [])
            .filter(c => c?.task === t.id)
            .sort((x, y) => (x.at || 0) - (y.at || 0))
            .map(c => memberName(ctx, c.by).then(authorName => ({ id: c.id, by: c.by, authorName: c.by ? authorName : null, at: c.at, text: c.text }))),
        );
        return { task: t.id, total: rows.length, comments: rows };
      },
    },

    /* ------------------ Phase 144 (D-144-1..8): time tracking reads ------------------
       All totals come from the shared modules — effectiveMinutes /
       subtaskEffectiveMinutes (subtree.js) for one task's subtree,
       parseTimeRange / selectProjectTimeRows / rollupTimeRows (project-time.js)
       for workspace composition. mcp.js NEVER sums raw timeEntries itself: the
       report is a composition of returned rollup buckets only. Entry DETAILS
       follow workspace roles (D-144-5): members see their own rows,
       admin/owner see all permitted rows with roster names, viewers get the
       total with zero rows — the total itself never depends on visibility. */
    task_time: {
      description:
        'Logged time on ONE task: the subtree total in minutes, the entry rows you may see (own rows for members, all rows with names for admins/owners, none for viewers), and a flat {id,title,total} map of subtasks. All-time — use workspace_time_report for date ranges.',
      schema: { task: { t: 's', req: true } },
      run: async (ctx, a) => {
        const doc = await loadDoc(ctx.ws);
        const t = await findVisibleTaskRef(ctx, a.task, doc);
        /* Roles in member_id space (D-144-5): the caller's membership row is
           the authority; admin/owner read everything they can read. */
        const isAdminish = (ROLE_RANK[ctx.membership.role] || 0) >= ROLE_RANK.admin;
        const meId = ctx.membership.member_id || null;
        /* Row coordinates from the policy's own inventory (root + flat
           subtasks — no hand traversal). */
        const nodes = subtreeTimeEntries(t);
        const rosterOnce = await roster(ctx);
        const names = new Map(rosterOnce.map(m => [m.id, m.name || null]));
        let entries = [];
        if (isAdminish) {
          entries = nodes;
        } else if (meId && (ROLE_RANK[ctx.membership.role] || 0) >= ROLE_RANK.member) {
          entries = nodes.filter(({ entry }) => entry.memberId === meId);
        } /* viewers (and member rows without a member_id) get NO details */
        const out = {
          total: effectiveMinutes(t),
          entries: entries.map(({ subtaskId, entry }) => ({
            id: typeof entry.id === 'string' ? entry.id : null,
            memberId: typeof entry.memberId === 'string' ? entry.memberId : null,
            minutes: entry.minutes,
            date: entry.date,
            note: typeof entry.note === 'string' ? entry.note : '',
            subtaskId: subtaskId || null,
            memberName: entry.memberId ? names.get(entry.memberId) || null : null,
          })),
          subtasks: (Array.isArray(t.subtasks) ? t.subtasks : [])
            .filter(s => s && typeof s === 'object')
            .map(s => ({ id: s.id, title: typeof s.title === 'string' ? s.title : '', total: subtaskEffectiveMinutes(t, s) })),
        };
        return out;
      },
    },
    workspace_time_report: {
      description:
        'Logged-time rollup across projects in minutes for an inclusive [from,to] date range (YYYY-MM-DD; open bounds allowed, empty means open). Defaults to every project you can see; pass project (id or key) to narrow it. Returns totals and per-project/per-member buckets — never entry rows or notes.',
      schema: {
        project: { t: 's' },
        from: { t: 's', nullable: true, emptyOk: true },
        to: { t: 's', nullable: true, emptyOk: true },
      },
      run: async (ctx, a) => {
        const doc = await loadDoc(ctx.ws);
        /* Empty/omitted bounds reach the shared parser, which canonicalizes
           them to null (open); malformed or inverted bounds surface the
           frozen keyed code (D-144-8) — never a generic schema refusal. */
        const parsed = parseTimeRange({ from: a.from, to: a.to });
        if (!parsed.ok) {
          throw toolError('timeRangeInvalid — from/to must each be a real date (YYYY-MM-DD), and "from" must not be after "to"');
        }
        /* Default set = the caller's visible projects (the exact
           visibleProjects term); an explicit ref (id or case-insensitive
           key) can only narrow that set. */
        let selected;
        if (a.project !== undefined) {
          const one = await findVisibleProjectRef(ctx, a.project, doc);
          selected = [one];
        } else {
          selected = await visibleProjects(ctx, doc);
        }
        const rosterOnce = await roster(ctx);
        const names = new Map(rosterOnce.map(m => [m.id, m.name || null]));
        const memberBucket = new Map();
        let total = 0;
        const byProject = [];
        for (const p of selected) {
          /* The shared selector + rollup — composition of RETURNED totals
             and member buckets only (D-144-8: no entry arithmetic here). */
          const roll = rollupTimeRows(selectProjectTimeRows(doc.data, p.id, parsed));
          total += roll.total;
          byProject.push({ projectId: p.id, key: p.key || null, name: p.name || '', minutes: roll.total });
          for (const b of roll.byMember) memberBucket.set(b.key, (memberBucket.get(b.key) || 0) + b.minutes);
        }
        byProject.sort((x, y) => (x.projectId < y.projectId ? -1 : x.projectId > y.projectId ? 1 : 0));
        const byMember = [...memberBucket.entries()]
          .map(([memberId, minutes]) => ({ memberId, name: names.get(memberId) || null, minutes }))
          .sort((x, y) => y.minutes - x.minutes || (x.memberId < y.memberId ? -1 : x.memberId > y.memberId ? 1 : 0));
        return { range: { from: parsed.from, to: parsed.to }, totalMinutes: total, byProject, byMember };
      },
    },

    /* ------------------ Phase 144 (D-144-2/D-144-3): the write ------------------
       log_time is the ONLY mutation: one canonical entry attributed to the
       authenticated membership (ctx.membership.member_id — whoami exposes the
       user, never a member id), validated and diffed INSIDE writeDoc's edit
       callback against the live document (never the pre-loaded snapshot), in
       the policy's opt-in append-only mode. Every refusal carries a frozen
       TIME_ERR code with the existing English text. */
    log_time: {
      write: true,
      description:
        'Log time (one entry, 1–1440 whole minutes) on a task — or on one of its subtasks by exact id — attributed to you, dated today (actor timezone) unless a past YYYY-MM-DD is given. Optional note up to 500 characters. Edits/deletes/batch are refused by design.',
      schema: {
        task: { t: 's', req: true },
        subtask: { t: 's' },
        minutes: { t: 'raw', req: true, nullable: true },
        date: { t: 's', emptyOk: true },
        note: { t: 's', emptyOk: true },
      },
      run: async (ctx, a) => {
        /* Read-key scope error rides canWrite (its scope branch fires first);
           a viewer holding a write key gets the frozen forbidden refusal
           BEFORE writeDoc (D-144-2 ordering). */
        if (ctx.scope !== 'write') canWrite(ctx);
        if ((ROLE_RANK[ctx.membership.role] || 0) < ROLE_RANK.member) throw keyedTimeToolError(TIME_ERR.forbidden);
        /* minutes are NEVER coerced: only a whole number 1..1440 passes
           (booleans, numeric strings, fractions → the keyed refusal). */
        if (typeof a.minutes !== 'number' || !Number.isInteger(a.minutes) || a.minutes < 1 || a.minutes > 1440) throw keyedTimeToolError(TIME_ERR.minutes);
        /* date/note keep the generic schema envelope for WRONG TYPES; the
           keyed messages below cover malformed/oversized VALUES via the
           shared validateTimeFields. */
        if (a.date !== undefined && (typeof a.date !== 'string' || a.date === '')) throw keyedTimeToolError(TIME_ERR.date);
        if (a.note !== undefined && typeof a.note !== 'string') throw toolError('Argument "note" must be a non-empty string');
        const doc = await loadDoc(ctx.ws);
        const t = await findVisibleTaskRef(ctx, a.task, doc); // exact opaque id, then exact case-folded full key
        if (a.subtask !== undefined) {
          const sub = (Array.isArray(t.subtasks) ? t.subtasks : []).find(s => s && typeof s === 'object' && s.id === a.subtask);
          if (!sub) throw toolError(`Subtask not found: ${a.subtask}`); // no fuzzy match, no global lookup
        }
        const actorId = ctx.membership.member_id || null;
        if (!actorId) throw keyedTimeToolError(TIME_ERR.forbidden); // identity is never fabricated
        let outcome = null; // writeDoc returns the doc itself — the edit's payload rides a closure
        await writeDoc(ctx.ws, async d => {
          /* The LIVE recheck: task/subtask must exist on the fresh doc the
             tx just read — never mutate the initially loaded snapshot. */
          const live = tasksOf(d).find(x => x.id === t.id);
          if (!live || live.archived) throw toolError(`Task not found: ${a.task}`);
          let liveNode = live;
          if (a.subtask !== undefined) {
            liveNode = (Array.isArray(live.subtasks) ? live.subtasks : []).find(s => s && typeof s === 'object' && s.id === a.subtask);
            if (!liveNode) throw toolError(`Subtask not found: ${a.subtask}`);
          }
          const proj = projectsOf(d).find(p => p.id === live.project);
          if (!proj || proj.archived) throw keyedTimeToolError(TIME_ERR.archived);
          /* The Phase 143 content-write gate (≥ Can edit) through the
             server's own resolvers — no new permission machinery. */
          const memberTeams = await teamsOfMember(ctx.ws.id, actorId, ctx.membership);
          const perm = projectPermFor(proj, actorId, memberTeams, ctx.membership.role);
          if (perm !== 'Can edit' && perm !== 'Full access') throw keyedTimeToolError(TIME_ERR.forbidden);
          /* D-16: "today" reads the STORED member tz; ONE server stamp for
             the whole append (created === updated). */
          const storedTz = (Array.isArray(d.data.members) ? d.data.members : []).find(m => m?.id === actorId)?.tz || null;
          const stamp = now();
          const today = timeToday(storedTz, stamp);
          const date = a.date === undefined || a.date === '' ? today : a.date;
          const bad = validateTimeFields({ minutes: a.minutes, date, note: a.note }, today);
          if (bad) throw keyedTimeToolError(bad);
          /* The singleton append through the ONE diff definition — full
             prev array (never an empty one), authored fields only, actor
             identity injected, no admin bypass, server uid mint. */
          const verdict = diffTimeEntries({
            prev: Array.isArray(liveNode.timeEntries) ? liveNode.timeEntries : [],
            incoming: [{ minutes: a.minutes, date, note: a.note }],
            actorId,
            isAdmin: false,
            today,
            stamp,
            mint: uid,
            requireActor: true,
            appendOnly: true,
          });
          if (!verdict.ok || verdict.refusals.length) throw keyedTimeToolError(verdict.refusals[0]?.code || verdict.code || TIME_ERR.invalid);
          const logged = verdict.changes.filter(c => c.kind === 'logged');
          if (logged.length !== 1) throw keyedTimeToolError(TIME_ERR.invalid);
          liveNode.timeEntries = verdict.rows;
          /* The existing activity shape (D-13): one row, server-owned
             identity/timestamps, `by` = the authenticated member. */
          logActivity(d, ctx, 'loggedTimeOn', live, { kind: 'timeSet', minutes: logged[0].minutes }, proj.id);
          outcome = { entry: logged[0].entry, taskTotal: effectiveMinutes(live), projectId: proj.id };
        });
        return outcome;
      },
    },

    /* ------------------ Phase 128 (OPS-01/OPS-03): instance ops reads ------------------
       Gates ride ctx.caps (computed per call in authenticate + handle — never the
       session cache); the composition mirrors REST byte-for-byte: status =
       BACKUP_MANAGE alone (D-22), history/checksum = BACKUP_MANAGE || RESTORE_USE
       (D-33-7). Payloads are D-19 frozen shapes built field-by-field — never a row
       spread — so no path, destination flag, error string or label can leak. */
    get_backup_status: {
      description:
        'Current backup run state for the instance (D-19 shape): scope, stage, progress; the archive filename and sha256 once done. Requires the backup_operator instance role.',
      schema: {},
      run: async ctx => {
        /* D-128-1 byte-mirror: hasInstanceRole(CAP.BACKUP_MANAGE) alone — a
           Restore Operator gets the same keyed refusal as REST (backupRoleRequired). */
        if (!ctx.caps || !ctx.caps.BACKUP_MANAGE) throw toolError('Backup role required (backup_operator) to see backup status');
        const rs = getRunState();
        if (!rs) return { stage: 'idle' };
        /* F17 (phase 190): the run-state read enforces the SAME per-run
           visibility as the list surfaces — the REST /current byte-mirror
           (server.js /api/backup/runs/current). A BACKUP_MANAGE holder
           without membership gets the keyed idle payload, never the foreign
           run state. instanceTier 'operator': instance-scope runs stay
           covered by the gate above (D-22). */
        const visDeps = {
          db,
          membershipOf,
          isInstanceAdmin: u => !!(u && u.is_instance_admin === 1),
          user: ctx.user,
          superAccess: ctx.caps.isInstanceAdmin && ctx.caps.SUPER_ACCESS,
          instanceTier: 'operator',
        };
        if (!(await backupRunVisible({ kind: rs.scope.kind, id: rs.scope.id ?? null }, visDeps))) return { stage: 'idle' };
        const out = { scope: { kind: rs.scope.kind, id: rs.scope.id ?? null }, stage: rs.stage, startedAt: new Date(rs.startedAt).toISOString() };
        if (rs.stage === 'uploading') {
          out.partsDone = Number.isInteger(rs.partsDone) ? rs.partsDone : 0;
          out.partsTotal = Number.isInteger(rs.partsTotal) ? rs.partsTotal : null;
        }
        if (rs.stage === 'done') {
          out.filename = rs.filename;
          out.sha256 = rs.sha256;
        }
        return out;
      },
    },
    list_backup_runs: {
      description:
        'Last 50 backup runs, newest first (D-19 whitelisted rows: scope, trigger, status, timing, size, sha256, checksum state). Requires the backup_operator or restore_operator instance role.',
      schema: {},
      run: async ctx => {
        /* D-128-1 byte-mirror of the REST history guard: BOTH operator roles
           may read (D-33-7) — gating this on BACKUP_MANAGE alone would break
           byte-parity exactly as much as gating status on the OR. */
        if (!ctx.caps || (!ctx.caps.BACKUP_MANAGE && !ctx.caps.RESTORE_USE))
          throw toolError('Backup role required (backup_operator or restore_operator) to read backup history');
        const rows = await db.all(
          'select id, task_id, scope, checksum_ok, checksum_checked_at, trigger, status, started_at, finished_at, duration_ms, size_bytes, sha256, filename, created_at from backup_runs order by created_at desc, id desc limit 50',
        );
        const superAccess = ctx.caps.isInstanceAdmin && ctx.caps.SUPER_ACCESS;
        /* Per-run fail-closed visibility — F17 (phase 190): the SHARED
           predicate (src/core/backup-visibility.js) replaces the verbatim
           replica. instanceTier 'operator': instance rows stay covered by
           the operator gate above. Dropped, never error'd. */
        const visDeps = { db, membershipOf, isInstanceAdmin: u => !!(u && u.is_instance_admin === 1), user: ctx.user, superAccess, instanceTier: 'operator' };
        const runs = [];
        for (const r of rows) {
          if (!(await backupRunVisible(r.scope, visDeps))) continue; // dropped, never error'd (fail-closed, like REST)
          /* T-128-02 whitelist BY CONSTRUCTION: every field named, never a row
             spread — the persisted error string, the per-destination mirror
             flags, the remote-prune / bucket / missing-blob-quality columns
             and REST's derived location/label stay server-internal. scope is
             stored JSON text — parsed here, only { kind, id } crosses the
             boundary. */
          const scope = parseRunScope(r.scope);
          runs.push({
            id: r.id,
            taskId: r.task_id ?? null,
            scope: { kind: scope.kind, id: scope.id ?? null },
            trigger: r.trigger,
            status: r.status,
            startedAt: new Date(r.started_at).toISOString(),
            finishedAt: r.finished_at ? new Date(r.finished_at).toISOString() : null,
            durationMs: r.duration_ms ?? null,
            sizeBytes: r.size_bytes ?? null,
            sha256: r.sha256 ?? null,
            filename: r.filename ?? null,
            createdAt: new Date(r.created_at).toISOString(),
            checksumOk: r.checksum_ok === 1,
            checksumCheckedAt: r.checksum_checked_at ? new Date(r.checksum_checked_at).toISOString() : null,
          });
        }
        return { runs, count: runs.length };
      },
    },
    verify_backup_checksum: {
      description:
        "Re-verify one backup run's sha256 against the local archive copy and persist the checksum state. A mismatch is a RESULT (ok: false), never an error. Requires the backup_operator or restore_operator instance role.",
      schema: { runId: { t: 's', req: true, max: 64, re: /^[A-Za-z0-9_-]{1,64}$/ } },
      auditTarget: (ctx, a) => (a?.runId ? `mcp:verify_backup_checksum:${a.runId}` : null),
      run: async (ctx, a) => {
        if (!ctx.caps || (!ctx.caps.BACKUP_MANAGE && !ctx.caps.RESTORE_USE))
          throw toolError('Backup role required (backup_operator or restore_operator) to verify backup archives');
        const row = await db.get('select id, scope, sha256, filename from backup_runs where id = ?', [a.runId]);
        if (!row || !row.filename) throw toolError('That backup archive is gone from both destinations');
        /* F17 (phase 190): the verify mutator enforces the SHARED per-run
           visibility BEFORE any write — a foreign/unparseable-scope run is
           refused keyed, joining the missing-filename guard above (no
           existence oracle). Instance-scope rows stay visible to the
           operator gate (instanceTier 'operator'; the result discloses only
           ok/timestamp, D-90-11). */
        if (
          !(await backupRunVisible(row.scope, {
            db,
            membershipOf,
            isInstanceAdmin: u => !!(u && u.is_instance_admin === 1),
            user: ctx.user,
            superAccess: ctx.caps.isInstanceAdmin && ctx.caps.SUPER_ACCESS,
            instanceTier: 'operator',
          }))
        )
          throw toolError('That backup archive is gone from both destinations');
        /* Local-only verify (OPS-03): the deps-injected primitive reuses
           sha256AndSize on the local file — the S3/FTP/SMB ladder is REST-only,
           never reachable from MCP. ok:false is a RESULT (200-shape), never a
           refusal (same semantics as REST's verify route). */
        const res = await verifyChecksum(row.id);
        return {
          runId: row.id,
          filename: row.filename,
          sha256: row.sha256,
          checksumOk: !!res.ok,
          checksumCheckedAt: res.checkedAt,
          ok: !!res.ok,
          /* WR-01 fix: a missing-local run is UNVERIFIABLE, not mismatched —
             the flag lets an agent distinguish the two ok:false cases. */
          ...(res.unverifiable ? { unverifiable: true } : {}),
        };
      },
    },

    /* ------------------ Phase 128 (OPS-04): governance read pair ------------------
       The gate is the D-128-1 hardened composition — isInstanceAdmin AND
       SUPER_ACCESS truthy at boot — deliberately STRICTER than REST's
       isInstanceAdmin-alone guard (server.js:9556-9558). This divergence is a
       DOCUMENTED FEATURE, never a defect to be "fixed": under SUPER_ACCESS=false
       an admin keeps workspace powers (keys are workspace-scoped by
       construction) while governance reads refuse. Both tools consume the SAME
       one-query row set (governanceMappingRows above); findings are a derived
       projection — no second query, no dump duplication (T-128-05). */
    list_group_mappings: {
      description:
        'All group-to-workspace governance mappings for the instance (same data scope as the REST group-mappings GET, newest first, cap 200): workspace name/slug, role, kind, team, dead state with reason, live group-member count. Requires the instance admin AND the SUPER_ACCESS boot flag — deliberately stricter than REST (REST allows the admin alone; D-128-1 documented divergence, a feature not a defect).',
      schema: {},
      auditTarget: () => 'mcp:list_group_mappings:all',
      run: async ctx => {
        requireGovernanceCaps(ctx);
        const { mappings } = await governanceMappingRows();
        const capped = mappings.slice(0, 200); // D-128-3 cap 200, REST parity
        return { mappings: capped, count: capped.length };
      },
    },
    list_governance_findings: {
      description:
        'Governance anomalies derived from the same rows list_group_mappings selects (one query, projection computed in JS — no second data source): dangling mappings (workspace deleted or archived), orphaned mappings (no live group members), and kind/team inconsistencies (team not in the live workspace doc, operator-kind row carrying a team, archived workspace carrying a team). Each finding carries only its row identity and the specific evidence — never the full mapping dump. Requires the instance admin AND the SUPER_ACCESS boot flag (D-128-1 hardened gate).',
      schema: {},
      auditTarget: () => 'mcp:list_governance_findings:all',
      run: async ctx => {
        requireGovernanceCaps(ctx);
        /* T-128-05: derived projection of the SAME rows — one query total.
           Evidence fields only; the full dump is list_group_mappings's job. */
        const { mappings } = await governanceMappingRows();
        const findings = [];
        for (const r of mappings.slice(0, 200)) {
          const base = { id: r.id, groupGuid: r.groupGuid, workspaceId: r.workspaceId, kind: r.kind, teamId: r.teamId };
          /* (i) dangling — workspace deleted or archived (REST dead projection) */
          if (r.dead) findings.push({ ...base, reason: 'dangling', deadReason: r.deadReason });
          /* (ii) orphaned — zero live group members (exact-equality count) */
          if (r.liveMembers === 0) findings.push({ ...base, reason: 'orphaned', liveMembers: 0 });
          /* (iii) kind/team inconsistency — team not in the live workspace doc;
             operator-kind row carrying a team (dormant kind, defensive); archived
             workspace carrying a team (resolution is attempted for live ws only) */
          if (r.teamId != null && r.teamMissing) findings.push({ ...base, reason: 'team-missing', teamMissing: true });
          if (r.kind === 'operator' && r.teamId != null) findings.push({ ...base, reason: 'operator-kind-with-team', teamMissing: r.teamMissing });
          if (r.teamId != null && r.deadReason === 'workspace-archived') findings.push({ ...base, reason: 'archived-workspace-with-team' });
        }
        return { findings, count: findings.length };
      },
    },
  };

  const toolDefs = () =>
    Object.entries(TOOLS).map(([name, tool]) => ({
      name,
      description: tool.write ? `${tool.description} (Requires a read+write API key.)` : tool.description,
      inputSchema: { type: 'object', properties: {}, required: [] }, // agents rely on the description; keep the wire shape simple
    }));

  /* Hand-rolled argument validation (D-12): unknown keys are rejected so a
     typo'd agent argument never silently no-ops. */
  function validateArgs(ctx, name, args) {
    const tool = TOOLS[name];
    const out = {};
    for (const key of Object.keys(args || {})) {
      if (!tool.schema[key]) throw toolError(`Unknown argument "${key}" for ${name}`);
    }
    for (const [key, rule] of Object.entries(tool.schema)) {
      let v = args?.[key];
      if (v === undefined) {
        if (rule.req) throw toolError(`Missing required argument "${key}" for ${name}`);
        if (rule.def !== undefined) out[key] = rule.def;
        continue;
      }
      if (v === null) {
        if (rule.nullable) {
          out[key] = null;
          continue;
        }
        throw toolError(`Argument "${key}" cannot be null`);
      }
      if (rule.t === 's') {
        /* [Phase 144, D-144-7] Opt-in ONLY: emptyOk lets an explicitly empty
           string through so the tool's own (keyed) validation or a shared
           parser sees it — parseTimeRange canonicalizes '' to an open bound.
           No legacy rule changes: the flag defaults to the existing
           non-empty-string refusal everywhere else. */
        if (rule.emptyOk && typeof v === 'string' && !v.trim()) {
          out[key] = '';
          continue;
        }
        if (typeof v !== 'string' || !v.trim()) throw toolError(`Argument "${key}" must be a non-empty string`);
        if (rule.max && v.length > rule.max) throw toolError(`Argument "${key}" exceeds ${rule.max} characters`);
        if (rule.re && !rule.re.test(v)) throw toolError(`Argument "${key}" must match ${rule.re}`);
        out[key] = v;
      } else if (rule.t === 'n') {
        const n = Number(v);
        if (!Number.isInteger(n) || n < (rule.min ?? -Infinity) || n > (rule.max ?? Infinity)) {
          throw toolError(`Argument "${key}" must be an integer${rule.min != null ? ` between ${rule.min} and ${rule.max}` : ''}`);
        }
        out[key] = n;
      } else if (rule.t === 'raw') {
        /* [Phase 144, D-144-2] Opt-in passthrough: log_time's minutes must
           NOT be coerced (Number(true) → 1, Number('30') → 30 would launder
           junk); the tool's own strict numeric check produces the keyed
           refusal instead. No legacy rule changes. */
        out[key] = v;
      } else if (rule.t === 'enum') {
        if (!rule.values.includes(v)) throw toolError(`Argument "${key}" must be one of: ${rule.values.join(', ')}`);
        out[key] = v;
      } else if (rule.t === 'b') {
        if (typeof v !== 'boolean') throw toolError(`Argument "${key}" must be a boolean`);
        out[key] = v;
      } else if (rule.t === 'arr') {
        if (!Array.isArray(v)) throw toolError(`Argument "${key}" must be an array of strings`);
        if (rule.maxLen && v.length > rule.maxLen) throw toolError(`Argument "${key}" accepts at most ${rule.maxLen} items`);
        if (v.some(x => typeof x !== 'string' || (rule.itemMax && x.length > rule.itemMax)))
          throw toolError(`Argument "${key}" items must be strings of at most ${rule.itemMax} characters`);
        out[key] = v;
      } else if (rule.t === 'objs') {
        if (!Array.isArray(v)) throw toolError(`Argument "${key}" must be an array of objects`);
        if (rule.maxLen && v.length > rule.maxLen) throw toolError(`Argument "${key}" accepts at most ${rule.maxLen} items`);
        if (v.some(x => !x || typeof x !== 'object' || Array.isArray(x))) throw toolError(`Argument "${key}" items must be objects`);
        out[key] = v;
      }
    }
    return out;
  }

  const canWrite = ctx => {
    if (ctx.scope !== 'write') throw toolError('This API key is read-only. Create a read+write key in Settings to allow mutations.');
    if ((ROLE_RANK[ctx.membership.role] || 0) < ROLE_RANK.member) throw toolError('Viewers cannot modify this workspace. Ask an administrator.');
  };

  /* F3 (run-2 audit mcp.js:add_team_member.member-write-skips-admin-team-membership-gate):
     team membership authority mirrors REST PUT /members/:uid/teams — an
     admin or owner, never a plain member. */
  const requireTeamAdmin = ctx => {
    canWrite(ctx);
    if ((ROLE_RANK[ctx.membership.role] || 0) < ROLE_RANK.admin) throw toolError('Only workspace admins and owners can manage teams');
  };

  /* Same rule as the web client (store.js canManageProject): workspace
     admin/owner, or lead of the project. */
  const isProjectManager = (ctx, p) => (ROLE_RANK[ctx.membership.role] || 0) >= ROLE_RANK.admin || (p.lead && p.lead === ctx.membership.member_id);

  const requireProjectManager = (ctx, p) => {
    if (isProjectManager(ctx, p)) return;
    throw toolError('Only the project lead or a workspace admin can manage this project');
  };

  /* [Phase 181, SEC-03, T-181-13] Content-tier ladder. The ONLY rank literal
     here — a verbatim mirror of server.js:1854's PROJECT_PERMS (drift pinned
     by test/perm-drift.test.mjs). The tier itself comes from the INJECTED
     projectPermFor dep (createMcp deps ← server.js:15970): the server's own
     ladder, never a second implementation. memberTeams resolve through the
     injected teamsOfMember (team_members by user_id ∩ p.teams — Pitfall 3). */
  const PROJECT_PERMS = ['Can view', 'Can comment', 'Can edit', 'Full access'];

  async function requireProjectPerm(ctx, p, minTier) {
    /* [Phase 181 review WR-03] Role bypass FIRST. For a resolvable row the
       injected dep grants owner/admin 'Full access' before any rank check
       (server.js:1858) — mirror that ordering here, so an admin facing an
       unresolvable stored parent is not blocked by it. The dep's own !p
       guard (server.js:1857) runs BEFORE its bypass and answers 'Can view',
       which would misdescribe this situation (the caller's tier is not
       'Can view'; the parent row simply doesn't resolve — e.g. delete_comment
       on an orphaned comment whose task was deleted). Fail closed with an
       honest keyed refusal instead of a lying projectPermDenied. */
    if ((ROLE_RANK[ctx.membership.role] || 0) >= ROLE_RANK.admin) return;
    if (!p || typeof p !== 'object') {
      throw toolError('projectParentUnresolvable: the stored parent project of this item could not be resolved (fail-closed)');
    }
    const memberTeams = await teamsOfMember(ctx.ws.id, ctx.membership.user_id, ctx.membership);
    const tier = projectPermFor(p, ctx.membership.member_id, memberTeams, ctx.membership.role);
    if (PROJECT_PERMS.indexOf(tier) < PROJECT_PERMS.indexOf(minTier)) {
      throw toolError(`projectPermDenied: task/comment writes on this project require ${minTier} (caller tier: ${tier})`);
    }
  }

  /* [Phase 184, T-184-02, 181 IN-02] In-tx tier re-check. The pre-tx gates
     run against the loadDoc SNAPSHOT, but writeDoc re-reads the row inside
     its own db.tx — a concurrent project row change between the two reads
     slipped past the tier (the gate and the commit observed different rows).
     This helper re-runs the SAME requireProjectPerm (no second ladder,
     T-181-13) against the TX-FRESH doc inside the edit callback, where the
     committing write is built. The pre-check stays (fail-fast UX); this is
     the authoritative one. A project that vanished mid-flight fails closed
     through requireProjectPerm's unresolvable-parent guard. */
  async function requireProjectPermInDoc(ctx, freshDoc, projectId, minTier) {
    const projects = Array.isArray(freshDoc?.data?.projects) ? freshDoc.data.projects : [];
    await requireProjectPerm(
      ctx,
      projects.find(x => x?.id === projectId),
      minTier,
    );
  }

  /* --------------------------- JSON-RPC core ----------------------------- */
  function jsonRpcResult(id, result) {
    return { jsonrpc: '2.0', id, result };
  }

  function jsonRpcError(id, code, message) {
    return { jsonrpc: '2.0', id, error: { code, message } };
  }

  async function dispatch(ctx, ip, msg, sid) {
    const { id, method, params } = msg || {};
    if (method === 'initialize') {
      /* [Phase 185, MED-03, T-185-05] Per-key session cap BEFORE minting.
         Counted by e.ctx.key.id — one key can never lock other keys out.
         A 429 reply WITHOUT a session property makes the POST writer omit
         the mcp-session-id header, and the JSON-RPC error body keeps it
         distinct from the fail()-shaped rate-limit 429 (mcpTooManyRequests). */
      let owned = 0;
      for (const [, e] of sessions) if (e.ctx.key.id === ctx.key.id) owned += 1;
      if (owned >= MAX_SESSIONS_PER_KEY) {
        return { status: 429, body: jsonRpcError(id, -32000, 'Too many MCP sessions for this API key') };
      }
      const session = crypto.randomUUID();
      /* [129-01] Registry entry extended (D-129-1..3): res = the live SSE
         ServerResponse once a GET stream opens (null otherwise); subscribed =
         resources/subscribe accepted for this SESSION; queue = bounded event
         ring for a paused reader (cap 32, oldest dropped at emit);
         lastActivity = in-memory idle stamp refreshed per authenticated
         request (finer than the throttled db last_used_at — the plan-02 TTL
         sweep's primary source). Caps stay OUT (T-128-03 discipline). */
      sessions.set(session, { ctx, scope: ctx.scope, res: null, subscribed: false, queue: [], lastActivity: Date.now() });
      return {
        status: 200,
        session,
        body: jsonRpcResult(id, {
          protocolVersion: PROTOCOL_VERSION,
          capabilities: {
            tools: { listChanged: false },
            prompts: { listChanged: false },
            /* [129-01] The GET SSE channel + resources/* methods. Field name
               is subscribe (VERIFIED against the 2025-06-18 spec — NOT
               'subscribed'), listChanged false: resources/list is stable. */
            resources: { subscribe: true, listChanged: false },
          },
          serverInfo: { name: 'projects-studio', version: '1.1.1' },
        }),
      };
    }
    if (method === 'notifications/initialized') return { status: 202, body: null }; // notification: no reply body
    if (!sid || !sessions.has(sid)) return { status: 400, body: jsonRpcError(id, -32000, 'Bad Request: Server not initialized') };
    if (method === 'tools/list') return { status: 200, body: jsonRpcResult(id, { tools: toolDefs() }) };
    if (method === 'prompts/list') {
      return {
        status: 200,
        body: jsonRpcResult(id, {
          prompts: PROMPTS.map(p => ({ name: p.name, description: p.description, arguments: p.arguments || [] })),
        }),
      };
    }
    if (method === 'prompts/get') {
      const name = String(params?.name || '');
      const prompt = PROMPTS.find(p => p.name === name);
      if (!prompt) return { status: 200, body: jsonRpcError(id, -32602, `Unknown prompt: ${name}`) };
      const args = params?.arguments || {};
      let text;
      try {
        text = prompt.build(args);
      } catch (err) {
        return { status: 200, body: jsonRpcError(id, -32602, err.message) };
      }
      return { status: 200, body: jsonRpcResult(id, { description: prompt.description, messages: [{ role: 'user', content: { type: 'text', text } }] }) };
    }
    /* [129-01] Standard MCP resources mechanism (D-129-3 — NO custom
       subscribe tool). One workspace resource per key-scoped workspace,
       stable URI form, no pagination (nextCursor omitted). */
    if (method === 'resources/list') {
      return {
        status: 200,
        body: jsonRpcResult(id, {
          resources: [{ uri: wsResourceUri(ctx.ws.id), name: ctx.ws.name || ctx.ws.slug, mimeType: 'application/json' }],
        }),
      };
    }
    if (method === 'resources/subscribe') {
      const uri = String(params?.uri || '');
      if (uri !== wsResourceUri(ctx.ws.id)) return { status: 200, body: jsonRpcError(id, -32002, 'Resource not found') };
      const e = sessions.get(sid);
      if (e) e.subscribed = true; // binds the SESSION, not the key (D-129-3)
      return { status: 200, body: jsonRpcResult(id, {}) };
    }
    if (method === 'resources/unsubscribe') {
      const e = sessions.get(sid);
      if (e) e.subscribed = false;
      return { status: 200, body: jsonRpcResult(id, {}) };
    }
    if (method === 'tools/call') {
      const name = String(params?.name || '');
      const tool = TOOLS[name];
      if (!tool) return { status: 200, body: jsonRpcResult(id, { content: [{ type: 'text', text: `Unknown tool: ${name}` }], isError: true }) };
      let args;
      try {
        args = validateArgs(ctx, name, params?.arguments);
      } catch (err) {
        return { status: 200, body: jsonRpcResult(id, { content: [{ type: 'text', text: `MCP error -32602: ${err.message}` }], isError: true }) };
      }
      try {
        const out = await tool.run(ctx, args);
        /* T-128-04 (Phase 128): a tool may thread the queried resource into
           the audit target (verify_backup_checksum's runId). Every other tool
           keeps the historical mcp:<name> target. */
        let target = null;
        if (tool.auditTarget) {
          try {
            target = await tool.auditTarget(ctx, args, out);
          } catch {
            target = null;
          }
        }
        await audit(ctx, ip, `mcp.${name}`, target || `mcp:${name}`);
        logInfo(`mcp ${name} user=${ctx.user.email} ws=${ctx.ws.slug}${tool.write ? ' [write]' : ''}`);
        return { status: 200, body: jsonRpcResult(id, { content: [{ type: 'text', text: JSON.stringify(out, null, 2) }] }) };
      } catch (err) {
        if (err?.mcpToolError) {
          let target = null;
          if (tool.auditTarget) {
            try {
              target = await tool.auditTarget(ctx, args, null, err);
            } catch {
              target = null;
            }
          }
          await audit(ctx, ip, `mcp.${name}.error`, target || `mcp:${name}`);
          return { status: 200, body: jsonRpcResult(id, { content: [{ type: 'text', text: err.message }], isError: true }) };
        }
        logWarn(`mcp tool ${name}: ${err.message}`);
        return { status: 200, body: jsonRpcResult(id, { content: [{ type: 'text', text: 'Internal error' }], isError: true }) };
      }
    }
    return { status: 200, body: jsonRpcError(id, -32601, `Method not found: ${method}`) };
  }

  /* ------------------------------ handle --------------------------------- */
  async function handle(req, res) {
    /* Auth BEFORE any protocol work: no credential, no MCP handshake, no
       session oracle. Rate limit right after the key is known. */
    const auth = await authenticate(req);
    if (auth.status) return fail(res, auth.status, auth.code, auth.message);
    const ctx = auth;
    const ip = clientIp(req);
    if (tooMany(`mcp|${ctx.key.id}`, 60, 60 * 1000)) return fail(res, 429, 'mcpTooManyRequests', 'Rate limit exceeded (60 req/min per key)');

    const method = req.method.toUpperCase();
    const sid = String(req.headers['mcp-session-id'] || '');
    const entry = sid ? sessions.get(sid) : undefined;
    if (entry) entry.lastActivity = Date.now(); // [129-01] idle stamp for the plan-02 sweep (D-129-1) — no db
    if (entry && entry.ctx.key.id !== ctx.key.id) return fail(res, 401, 'mcpUnauthorized', 'Session belongs to another API key');
    /* Scope changes apply IMMEDIATELY: a live session built under the old
       scope is dropped, so the client must re-initialize (authenticate above
       already rejects revoked/expired keys outright). */
    if (entry && entry.scope !== ctx.scope) {
      /* [129-01] D-129-1: an open stream ends BEFORE the registry entry goes
         — the socket would otherwise hang until client timeout. */
      if (entry.res) {
        try {
          entry.res.end();
        } catch {
          /* client already gone — nothing to flush */
        }
        entry.res = null;
      }
      sessions.delete(sid);
      return fail(res, 401, 'mcpSessionStale', 'API key scope changed; re-initialize the session');
    }
    /* T-128-03 (Phase 128): caps are NEVER served from the cached session —
       recompute per request so an instance_roles revocation applies on the
       very next call of a live session. Cheap: one db.all + pure resolver. */
    ctx.caps = await computeCaps(ctx.user);

    try {
      if (method === 'POST') {
        let msg;
        try {
          msg = await readJsonBody(req);
        } catch (err) {
          return fail(res, err.message === 'Invalid JSON body' ? 400 : 413, 'mcpInvalidRequest', err.message);
        }
        if (!msg || typeof msg !== 'object') return fail(res, 400, 'mcpInvalidRequest', 'Invalid JSON-RPC message');
        const reply = await dispatch(ctx, ip, msg, sid);
        if (reply.status === 202) {
          res.writeHead(202, { 'Cache-Control': 'no-store' });
          return res.end();
        }
        const payload = JSON.stringify(reply.body);
        const headers = { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' };
        if (reply.session) headers['mcp-session-id'] = reply.session;
        res.writeHead(reply.status, headers);
        return res.end(payload);
      }
      if (method === 'DELETE') {
        /* Session termination: the spec's client-driven close. [129-01] The
           open SSE stream ends BEFORE the registry entry goes (D-129-1,
           research pitfall 6). */
        if (sid && sessions.has(sid)) {
          const victim = sessions.get(sid);
          if (victim?.res) {
            try {
              victim.res.end();
            } catch {
              /* client already gone — nothing to flush */
            }
            victim.res = null;
          }
          sessions.delete(sid);
        }
        res.writeHead(200, { 'Cache-Control': 'no-store' });
        return res.end();
      }
      /* [129-01] Per-session SSE stream (PUSH-01). This branch sits AFTER the
         authenticate + tooMany funnel above — a GET rides the SAME per-key
         rate limit, and the cross-key and scope checks already ran — so 401
         and 429 arrive as plain JSON from fail() BEFORE any SSE header
         (PUSH-02, structurally guaranteed, no new guard code). */
      if (method === 'GET') {
        if (!sid || !sessions.has(sid)) return fail(res, 400, 'mcpInvalidRequest', 'Bad Request: Server not initialized');
        if (entry.res) return fail(res, 409, 'mcpStreamExists', 'SSE stream already open for this session');
        res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-store', Connection: 'keep-alive' });
        res.flushHeaders?.();
        entry.res = res;
        entry.lastActivity = Date.now();
        /* A client disconnect must not leave a zombie handle the plan-02
           sweep would think alive (research pitfall 4). */
        res.on('close', () => {
          entry.res = null;
        });
        /* RETURN without ending: the stream lives until DELETE, scope-drop,
           or the plan-02 sweep (D-129-1). The GET stream carries
           notifications ONLY — never a JSON-RPC response with an id. */
        return;
      }
      return fail(res, 405, 'methodNotAllowed', 'Method not allowed (POST a JSON-RPC message, DELETE to close the session)');
    } catch (err) {
      logWarn(`mcp ${method} /mcp: ${err.message}`);
      return fail(res, 500, 'mcpInternalError', 'Internal server error');
    }
  }

  /* [129-02] The emit export (no-import wall preserved): server.js holds the
     MCP const and calls MCP.emit(workspaceId, kind) for REST write-path and
     ops events — server→mcp direction ONLY, mcp.js never imports server.js. */
  return { handle, emit };
}
