/* =====================================================================
   Shared fail-closed per-run backup visibility predicate (F17, phase 190).

   F17 (audit `backup-runs-visible-predicate-omitted-on-non-list-readers`,
   low): the per-run scope authorization contract lived ONLY on the unified
   list surfaces — REST `GET /api/backup/runs?all=1` (server.js visible()
   closure) and MCP `list_backup_runs` (a verbatim replica). Every other
   backup_runs reader/mutator omitted it, letting any instance-role holder
   read foreign workspace/project run metadata and flip foreign checksum
   state. This module is the SINGLE implementation both surfaces now share:
   one predicate, deps injected (`db`, `membershipOf`, `isInstanceAdmin`,
   `user`, `superAccess`, `instanceTier`), no imports from server.js or
   mcp.js — so parity is by construction and there is no circular import.

   Semantics (identical to the WR-04/T-92-01 unified-list predicate):
   - parsing is FAIL-CLOSED: an unparseable / non-object / kind-less scope
     is invisible, everywhere (dropped on reads, refused keyed on verify);
   - `instance` rows ride the caller-declared tier: `instanceTier: 'admin'`
     (REST unified list + legacy history — WR-02/WR-04: instance rows stay
     instance-admin-only) or `instanceTier: 'operator'` (/current,
     rotation-preview, both verify surfaces, MCP list — the operator gate
     already covers instance rows there);
   - `workspace` rows need a LIVE membership (or instance-admin
     super-access, the server.js super-access union);
   - `project` rows need super-access or membership in a workspace whose
     stored doc contains the project id;
   - any other kind is invisible. A run the caller cannot see is DROPPED,
     never error'd (T-92-01 posture).
   ===================================================================== */

/* Parse one stored `backup_runs.scope` value. Stored as JSON text; the
   predicate also accepts an already-parsed object (the /current run-state
   holder). Returns null for anything that is not JSON-object-shaped —
   the caller treats null as invisible (fail-closed). */
export function parseRunScope(raw) {
  if (typeof raw === 'string') {
    try {
      return JSON.parse(raw);
    } catch {
      return null;
    }
  }
  if (raw && typeof raw === 'object') return raw;
  return null;
}

/* Per-run visibility decision. `deps`:
   - db            — the live facade (`.all` used for the project-doc walk)
   - membershipOf  — (workspaceId, userId) → membership row | null
   - isInstanceAdmin — user → boolean (the D-112 flag funnel)
   - user          — the authenticated user row
   - superAccess   — isInstanceAdmin(user) && SUPER_ACCESS (call sites
                     state their own union, server.js:1282 idiom)
   - instanceTier  — 'admin' (default): instance rows visible to
                     instance admins only (WR-02/WR-04 parity) — or
                     'operator': instance rows always visible (the
                     surface's operator gate already covers them). */
export async function backupRunVisible(scopeOrRaw, deps) {
  const { db, membershipOf, isInstanceAdmin, user, superAccess = false, instanceTier = 'admin' } = deps ?? {};
  const scope = parseRunScope(scopeOrRaw);
  if (!scope || typeof scope !== 'object' || !scope.kind) return false;
  if (scope.kind === 'instance') {
    if (instanceTier === 'operator') return true; // covered by the surface's operator gate
    return !!(isInstanceAdmin && isInstanceAdmin(user));
  }
  if (scope.kind === 'workspace') return !!superAccess || !!(await membershipOf(scope.id, user.id));
  if (scope.kind === 'project') {
    if (superAccess) return true;
    for (const ws of await db.all('select id, doc from workspaces')) {
      let doc;
      try {
        doc = JSON.parse(ws.doc)?.data ?? {};
      } catch {
        continue;
      }
      if ((Array.isArray(doc.projects) ? doc.projects : []).some(p => p?.id === scope.id) && (await membershipOf(ws.id, user.id))) return true;
    }
    return false;
  }
  return false;
}
