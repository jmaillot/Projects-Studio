/* =====================================================================
   GOVERNANCE (79-02, WSG-07/WSG-08, D-02..D-06/D-08/D-11)
   The operator's single instance-wide surface: EVERY workspace on the
   instance with filter/segment states, archive/unarchive (D-02), the
   empty-only delete with the per-member orphan disposition modal
   (D-05/D-06/D-08), and honest refusals.
   =====================================================================
   The page renders ONLY from the GET /api/auth/operator/workspaces
   response (T-60-05 doctrine) — never from the client document: the
   listing includes workspaces the operator holds no membership in, so
   the client copy cannot know them. One fill loop with a monotonic
   sequence + in-flight abort lives in actions.js (dashboard.js:27-46
   pattern); NO auto-poll — a low-frequency surface. A non-operator
   deep-linking the route gets the server 403 surfaced as a fullstate —
   never a blank page, never a client-side guess (D-11: the server is
   the control, the nav gate is cosmetic). All payload strings render
   through esc() — text nodes only, no raw interpolation (T-79-10). */
import { esc, ago, foldForSearch } from '../core/utils.js';
import { ic } from '../core/icons.js';
import { S } from '../core/store.js';
import { api } from '../core/api.js';
import { t } from '../core/i18n.js';
import { av, empty } from '../ui/helpers.js';
import { ROUTE_TEARDOWN } from '../shell/render.js';
import { refreshGovernanceWorkspaces, refreshInstanceRoles, refreshOperatorUsers } from '../actions/actions.js';

/* The four fullstates are verbatim dashboard.js:84-87 shapes: 403 → lock
   glyph + err.code403 + route name + keyed body + home way out; other
   fetch errors → cloud-alert + retry (explicit, never auto re-kicked
   while the error state is set — CR-01); first visit → aria-busy faint
   busy body; empty → the documented empty() copy. */
const full403 = () =>
  `<div class="fullstate"><div class="box"><div class="empty-state" style="padding:0"><div class="glyph">${ic('lock', 20)}</div></div><span class="code">${t('err.code403')}</span><h1>${t('nav.route.governance')}</h1><p>${t('err.operatorOnly')}</p><div class="row"><button class="btn btn-primary" data-a="go" data-r="home">${t('nav.goHome')}</button></div></div></div>`;
const fullErr = () =>
  `<div class="fullstate"><div class="box"><div class="empty-state err" style="padding:0"><div class="glyph">${ic('cloud-alert', 20)}</div></div><h1>${t('page.somethingWrong')}</h1><p>${t('page.loadFailedBody')}</p><div class="row"><button class="btn btn-primary" data-a="govRetry">${ic('refresh-cw', 14)}${t('page.tryAgain')}</button></div></div></div>`;

/* Client-side name/slug filter — the ONLY scaling affordance this phase
   (planner assumption: unpaginated listing, small instance). Never server
   pagination here. */
const govFiltered = () => {
  const segV = S.ui.govSegV || 'all';
  const q = (S.ui.govQ || '').trim().toLowerCase();
  let rows = S.ui.govWs || [];
  if (segV === 'active') rows = rows.filter(w => !w.archived);
  else if (segV === 'archived') rows = rows.filter(w => w.archived);
  if (q) rows = rows.filter(w => (w.name || '').toLowerCase().includes(q) || (w.slug || '').toLowerCase().includes(q));
  return rows;
};

const wsRow = w => {
  /* Honest creator (Pitfall 1): null renders '—' — never a fake name. The
     Delete control renders on EVERY row — the server is the authority
     (workspaceNotEmpty surfaces as its keyed err toast; the client may not
     silently pre-filter non-empty rows, T-79-09). Long names/emails ride
     .trunc overflow behavior (UI-SPEC long-text backstop). */
  return `<tr>
    <td style="padding-left:14px"><span class="trunc" style="display:inline-block;max-width:260px;vertical-align:bottom;font-weight:600">${esc(w.name)}</span></td>
    <td><span class="mono faint trunc" style="display:inline-block;max-width:180px;vertical-align:bottom">${esc(w.slug || '—')}</span></td>
    <td>${esc(String(w.memberCount ?? 0))}</td>
    <td>${w.creator ? `<span class="trunc" style="display:inline-block;max-width:220px;vertical-align:bottom">${esc(w.creator.name)}</span>` : '<span class="faint">—</span>'}</td>
    <td class="faint">${esc(ago(w.createdAt))}</td>
    <td>${w.archived ? `<span class="badge amber">${t('page.governance.archivedBadge')}</span>` : `<span class="badge green">${t('page.governance.activeBadge')}</span>`}</td>
    <td><span class="row" style="gap:8px;justify-content:flex-end">${api.canSuperAccess ? `<a class="btn btn-secondary btn-sm" href="/w/${esc(w.slug)}">${t('page.governance.open')}</a>` : ''}<button class="btn btn-secondary btn-sm" data-a="govEditAsk" data-id="${esc(w.id)}">${t('page.governance.edit')}</button>${w.archived ? `<button class="btn btn-secondary btn-sm" data-a="govUnarchive" data-id="${esc(w.id)}">${t('page.governance.unarchive')}</button>` : `<button class="btn btn-secondary btn-sm" data-a="govArchiveAsk" data-id="${esc(w.id)}">${t('page.governance.archive')}</button>`}<button class="btn btn-danger btn-sm" data-a="govDeleteAsk" data-id="${esc(w.id)}">${t('page.governance.delete')}</button></span></td>
  </tr>`;
};

export function pageGovernance() {
  /* The server decision, surfaced verbatim (DASH-04/D-52-4 shape): the gate
     is the server's 403; the page only reports it — keyed message, home
     way out. */
  if (S.ui.govWsErr?.status === 403) return full403();
  if (S.ui.govWsErr?.status) return fullErr();

  const loading = !S.ui.govWs;
  if (loading && !S.ui.govWsErr) refreshGovernanceWorkspaces(); // in-render kick covers a boot-time deep link (TRN-01 precedent)

  const segV = S.ui.govSegV || 'all';
  const q = (S.ui.govQ || '').trim().toLowerCase();
  const rows = loading ? [] : govFiltered();
  /* 79-03 (WSG-09/D-01): the Operators section mounts ONLY for an
     isInstanceAdmin user (server payload — D-112/D-11; the endpoint 403 is
     the control). The list's ground truth is refreshOperatorUsers()
     (GET /api/auth/operator/users, D-121) — the in-render kick covers a
     boot-time deep link, same pattern as the workspaces fill loop. */
  if (api.user?.isInstanceAdmin && !S.ui.operatorUsers) refreshOperatorUsers();
  /* 85-02 (D-29/D-32): the Instance Roles tab's ground truth — one GET
     (rows + recent activity, the dead-mappings {orphans, trail} shape), the
     in-render kick covers a boot-time deep link, same pattern as above. */
  if (api.user?.isInstanceAdmin && !S.ui.govRoles) refreshInstanceRoles();
  const seg = `<div class="seg" role="group" aria-label="${t('page.governance.wsTitle')}">${[
    ['all', 'page.governance.segAll'],
    ['active', 'page.governance.segActive'],
    ['archived', 'page.governance.segArchived'],
  ]
    .map(([v, k]) => `<button class="${segV === v ? 'on' : ''}" data-a="govSeg" data-v="${v}" aria-pressed="${segV === v}">${t(k)}</button>`)
    .join('')}</div>`;

  const body = loading
    ? `<div class="panel-b faint" aria-busy="true">${t('page.governance.loading')}</div>`
    : !(S.ui.govWs || []).length
      ? empty('archive', t('page.governance.emptyTitle'), t('page.governance.emptyBody'), '', 'sm', 3)
      : rows.length
        ? `<table class="perm-t gov-t" style="min-width:880px"><thead><tr><th style="padding-left:14px">${t('page.governance.colName')}</th><th>${t('page.governance.colSlug')}</th><th>${t('page.governance.colMembers')}</th><th>${t('page.governance.colCreator')}</th><th>${t('page.governance.colCreated')}</th><th>${t('page.governance.colStatus')}</th><th></th></tr></thead><tbody>${rows.map(wsRow).join('')}</tbody></table>`
        : empty('search', t('page.governance.noMatchesTitle'), t('page.governance.noMatchesBody', { query: esc(q) }), '', 'sm', 3);

  return `<div class="page wide" style="max-width:1200px">
    <div class="ph"><div><h1>${t('nav.route.governance')}</h1><p>${t('page.governance.subtitle')}</p></div></div>
    <div class="sblock">
      <h2>${t('page.governance.wsTitle')}</h2>
      <p class="hint">${t('page.governance.lead')}</p>
      <div class="row" style="margin-bottom:12px;gap:8px;flex-wrap:wrap"><div class="inwrap">${ic('search', 13)}<input class="input search-sm" id="gov-q" data-in="govQ" placeholder="${t('page.governance.searchWs')}" value="${esc(S.ui.govQ || '')}" aria-label="${t('page.governance.searchWs')}"></div>${seg}</div>
      <div class="panel" style="overflow-x:auto">${body}</div>
    </div>
    ${api.user?.isInstanceAdmin ? superAdminsView() : ''}
  </div>`;
}

/* =====================================================================
   SUPER ADMINS CONSOLE (90-01, SACON-01/SC-1, D-90-1..6) — ONE seg-staged
   section replacing the previously stacked operator + roles sblocks. The
   .seg control is the govSeg idiom (research Pitfall 7: there is NO tab
   component on this page) switching between the Super Admins roster
   (DEFAULT — roster-first is the seed's non-negotiable core) and the
   Instance Roles card relocated verbatim inside the switched section.
   Seg state lives in S.ui.govSuperSeg ('admins' | 'roles'), torn down on
   route exit. The whole section renders ONLY for isInstanceAdmin (server
   ground truth — D-112; the D-112 gate is unchanged). Every payload
   string renders through esc() — text nodes only, no raw interpolation
   (T-79-10). Zero API change anywhere: the split is presentation over the
   existing GET /api/auth/operator/users payload (seed Option B).
   ===================================================================== */
export function superAdminsView() {
  const segV = S.ui.govSuperSeg || 'admins';
  /* 93-01 (D-01): ONE seg control, THREE tabs — Super Admin / Backup
     Operator / Restore Operator. The former Super Admins roster is the
     admins tab's content; the former rolesCard dissolved into the
     backup/restore tab bodies. */
  const seg = `<div class="seg" role="group" aria-label="${t('page.governance.superSegAria')}">${[
    ['admins', 'page.governance.superSegAdmins'],
    ['backup', 'page.governance.superSegBackup'],
    ['restore', 'page.governance.superSegRestore'],
  ]
    .map(([v, k]) => `<button class="${segV === v ? 'on' : ''}" data-a="govSuperSeg" data-v="${v}" aria-pressed="${segV === v}">${t(k)}</button>`)
    .join('')}</div>`;
  /* 93-01 (D-04): the recent-activity trail lives ONLY under the SA tab
     roster — it renders whenever the SA tab is active and the `recent`
     payload exists (the hasRows gate is dropped). The backup/restore tabs
     render without it. */
  const body = segV === 'admins' ? `${superRosterView()}${recentHtml()}` : roleTabView(segV === 'backup' ? 'backup_operator' : 'restore_operator');
  /* Owner 2026-11-29: the admins tab's lead no longer promises an inline
     search — adding rides the Grant button + dialog, exactly like the two
     operator tabs; the roster stays the managing surface. */
  const lead = segV === 'admins' ? `<p class="hint" style="margin:0 0 10px">${t('page.governance.superLead')}</p>` : '';
  return `<div class="sblock" style="margin-top:16px"><h2 style="margin-bottom:4px">${t('page.governance.superTitle')}</h2><div class="row" style="margin-bottom:10px;gap:8px;flex-wrap:wrap">${seg}</div>${lead}${body}</div>`;
}

/* The Super Admins roster (D-90-2): is_instance_admin rows ONLY from the
   S.ui.operatorUsers payload. Owner ruling 2026-11-29 (supersedes the D-90-3
   inline search, exactly as it superseded 93-01 D-03 on the operator tabs):
   adding a Super Admin is the SAME gesture as granting an operator role — a
   "+ Make Super Admin" button opening the shared searchable picker dialog in
   admin mode. The inline ≥2-char candidate search, its cap note and its
   show-more are gone: they made the operator search twice for one grant.
   The inline-confirm stages (revoke / demote) and the row markup carry over
   verbatim — D-118/D-119 semantics untouched; owner rows are immune, the
   operator's own row explains the keep-current semantics. Roster-empty is a
   defensive keyed guard (the instance owner is always a Super Admin — never
   an expected shape). */
function superRosterView() {
  const all = S.ui.operatorUsers;
  if (!all) return '';
  const meId = api.user?.id;
  const admins = all.filter(u => u.is_instance_admin);
  /* 109-01 (GOV-01): the srow cards → the v3.7 perm-t table idiom (the
     mappings.js recipe) — container restyle ONLY.
     Owner 2026-11-29: the three tabs carry the SAME columns — User / Granted
     by / Granted / Last sign-in / actions — so the console reads as one table
     in three slices. There is no Grants badge column: on a page whose tab
     already names the role, "Super Admin" (or "Backup operator") in every row
     says nothing. `promotedAt` / `promotedByName` come from the append-only
     audit trail (operator_promoted); the bootstrap owner has neither and an
     honest '—' renders instead of a guessed date. */
  const rosterRow = u => `<tr>
    <td style="padding-left:14px"><span class="row" style="gap:8px"><span class="trunc" style="display:inline-block;max-width:260px;vertical-align:bottom" title="${esc(u.name || '')}">${esc(u.name || '')}</span><span class="faint trunc" style="display:inline-block;max-width:220px;vertical-align:bottom" title="${esc(u.email)}">${esc(u.email)}</span>${u.id === meId ? `<span class="badge green">${t('settings.operator.youBadge')}</span>` : ''}</span></td>
    <td><span class="faint trunc" style="display:inline-block;max-width:200px;vertical-align:bottom" title="${esc(u.promotedByName || '')}">${esc(u.promotedByName || '—')}</span></td>
    <td class="faint" style="white-space:nowrap">${u.promotedAt ? esc(ago(u.promotedAt)) : '—'}</td>
    <td><span class="faint" style="white-space:nowrap">${u.last_login_at ? ago(u.last_login_at) : '—'}</span></td>
    <td><span class="row" style="gap:8px;justify-content:flex-end">${
      S.ui.operatorRevoke === u.id
        ? `<span class="row" style="gap:8px"><span class="hint">${t('settings.operator.confirmBody')}</span><button class="btn btn-danger btn-sm" data-a="operatorRevokeConfirm" data-id="${esc(u.id)}">${t('settings.operator.confirm')}</button><button class="btn btn-secondary btn-sm" data-a="operatorRevokeCancel">${t('common.cancel')}</button></span>`
        : S.ui.operatorDemote === u.id
          ? `<span class="row" style="gap:8px"><span class="hint">${t('settings.operator.demoteConfirmBody')}</span><button class="btn btn-danger btn-sm" data-a="operatorDemote" data-id="${esc(u.id)}">${t('page.governance.rolesRevoke')}</button><button class="btn btn-secondary btn-sm" data-a="operatorDemoteCancel">${t('common.cancel')}</button></span>`
          : u.is_instance_admin
            ? `<span class="row" style="gap:8px"><span class="hint">${t('settings.operator.demoteNote')}</span><button class="btn btn-danger btn-sm" data-a="operatorDemoteAsk" data-id="${esc(u.id)}">${t('page.governance.rolesRevoke')}</button></span>`
            : `<span class="row" style="gap:8px"><button class="btn btn-secondary btn-sm" data-a="operatorPromote" data-id="${esc(u.id)}">${t('settings.operator.promote')}</button><button class="btn btn-secondary btn-sm" data-a="operatorRevokeAsk" data-id="${esc(u.id)}">${t('settings.operator.revokeShort')}</button></span>`
    }</span></td>
  </tr>`;
  /* The add path — the SAME button idiom and position as roleTabView's grant
     button (owner 2026-11-29). data-v pins the admin mode on the shared
     dialog opener; the dialog's confirm rides the UNCHANGED A.operatorPromote
     refetch reconcile (D-90-5) — the new Super Admin joins the roster with no
     page reload. The label names the role being granted ("+ Super Admin"), the
     same way the operator tabs read "+ Backup Operator" / "+ Restore
     Operator". */
  const grantBtn = `<button class="btn btn-primary btn-sm" data-a="govRoleGrantAsk" data-v="super_admin">${ic('plus', 13)}${t('page.governance.superRoleName')}</button>`;
  const roster = `<div class="panel" style="overflow-x:auto">${
    admins.length
      ? `<table class="perm-t gov-t" style="min-width:900px"><thead><tr><th style="padding-left:14px">${t('page.governance.rolesColUser')}</th><th style="white-space:nowrap">${t('page.governance.rolesColGrantedBy')}</th><th style="white-space:nowrap">${t('page.governance.rolesColGranted')}</th><th style="white-space:nowrap">${t('page.governance.superColWhen')}</th><th></th></tr></thead><tbody>${admins.map(rosterRow).join('')}</tbody></table>`
      : /* D-90-6: the defensive roster-empty guard — the instance owner is always
         a Super Admin, so this shape is never expected; the grant CTA sits
         front and center (the D-34 idiom the operator tabs use). */
        empty(
          'users',
          t('page.governance.superRosterEmptyTitle'),
          t('page.governance.superRosterEmptyBody'),
          `<div class="row" style="justify-content:center;margin-top:10px">${grantBtn}</div>`,
          'sm',
          1,
        )
  }</div>`;
  return `<div>${admins.length ? `<div class="row" style="margin-bottom:10px;justify-content:flex-end">${grantBtn}</div>` : ''}${roster}</div>`;
}

/* =====================================================================
   85-02 INSTANCE ROLES (D-29..D-31/D-34) — the grant/revoke surface for
   Backup Operator / Restore Operator roles (BKROLE-01). Rendered ONLY
   from the single GET /api/auth/operator/instance-roles fetch
   (refreshInstanceRoles — rows + recent activity, dead-mappings shape);
   granted_by arrives resolved server-side (D-33, raw-id fallback), times
   render via ago(). Revoke rides the D-90 inline-confirm stage
   (S.ui.govRoleRevoke) + keyed toast, no separate dialog (D-31). A
   duplicate-grant refusal (D-08) highlights the existing row
   (S.ui.govRoleDup, amber). The grant modal reuses the operator user
   list as its target pool (D-07) and the Phase 84 picker pattern
   (searchable, staged state, confirm-to-apply, D-30). Role names surface
   via the i18n labels only (D-15 — no client role vocabulary). Super
   Admins never appear here: the server refuses those grants (D-05) and
   the short-circuit holds their capabilities implicitly (D-12) — no
   client-side filtering.
   ===================================================================== */
export function roleTabView(role) {
  const all = S.ui.govRoles;
  if (!all) return '';
  const rows = all.filter(r => r.role === role);
  const dupUid = S.ui.govRoleDup;
  /* 93-01 (D-02): one row per USER per tab — the payload is one row per
     (user_id, role) via the unique index, so grouping by userId never
     dedupes a grant, only folds a multi-grant user (impossible per role
     today, defensive) into stacked badges. */
  const byUser = new Map();
  for (const r of rows) {
    if (!byUser.has(r.userId)) byUser.set(r.userId, []);
    byUser.get(r.userId).push(r);
  }
  /* One line per grant: the date only — the column header already says
     "Granted", so the old "Granted <when>" prefix just repeated it. */
  const grantMeta = r => esc(ago(r.grantedAt));
  /* Revoke per GRANT (never per user) — each badge row carries its own
     control riding the unchanged DELETE /api/auth/operator/instance-roles
     handler; refusals surface verbatim via the keyed tErr toast. */
  const revokeCtl = r =>
    S.ui.govRoleRevoke === r.id
      ? `<span class="row" style="gap:8px;justify-content:flex-end"><span class="hint">${t('page.governance.rolesRevokeConfirm')}</span><button class="btn btn-danger btn-sm" data-a="govRoleRevokeConfirm" data-id="${esc(r.id)}">${t('page.governance.rolesRevoke')}</button><button class="btn btn-secondary btn-sm" data-a="govRoleRevokeCancel">${t('common.cancel')}</button></span>`
      : `<button class="btn btn-danger btn-sm" data-a="govRoleRevokeAsk" data-id="${esc(r.id)}">${t('page.governance.rolesRevoke')}</button>`;
  const row = grants => {
    const first = grants[0];
    const dup = dupUid === first.userId;
    /* Stacked cells: one line per grant, in the same order in every column so
       the granters and the dates stay aligned. grantedByName is resolved
       server-side (D-33, raw-id fallback), so a deleted granter still shows
       something honest rather than an empty cell.
       Owner 2026-11-29: no Grants badge column — every row on this tab holds
       the same role, which the tab itself already says. The three tabs now
       carry the SAME columns: User / Granted by / Granted / Last sign-in. */
    const cell = (html, cls = 'hint') =>
      `<div style="display:flex;flex-direction:column;gap:6px">${grants.map(r => `<div class="${cls}" style="margin:0">${html(r)}</div>`).join('')}</div>`;
    return `<tr${dup ? ' style="background:var(--amber-soft)"' : ''}>
   <td style="padding-left:14px"><span class="row" style="gap:8px"><span class="trunc" style="display:inline-block;max-width:220px;vertical-align:bottom;font-weight:600">${esc(first.userName)}</span>${first.userEmail ? `<span class="faint trunc" style="display:inline-block;max-width:200px;vertical-align:bottom">${esc(first.userEmail)}</span>` : ''}${dup ? `<span class="badge amber">${t('page.governance.rolesDupBadge')}</span>` : ''}</span></td>
    <td>${cell(r => esc(r.grantedByName || '—'), 'faint trunc')}</td>
    <td>${cell(r => grantMeta(r))}</td>
    <td><span class="faint" style="white-space:nowrap">${first.lastLoginAt ? ago(first.lastLoginAt) : '—'}</span></td>
    <td><span class="row" style="gap:8px;justify-content:flex-end;align-items:flex-start;flex-direction:column">${grants.map(r => revokeCtl(r)).join('')}</span></td>
  </tr>`;
  };
  /* Owner 2026-11-29: the button names the role it grants — "+ Backup
     Operator" / "+ Restore Operator" — so the three tabs read as one family
     (the Super Admins tab carries "+ Super Admin"). The labels reuse the tab
     keys: the button and its tab say the same words. */
  const roleLabel = t(role === 'backup_operator' ? 'page.governance.superSegBackup' : 'page.governance.superSegRestore');
  const grantBtn = `<button class="btn btn-primary btn-sm" data-a="govRoleGrantAsk">${ic('plus', 13)}${roleLabel}</button>`;
  /* Owner ruling 2026-11-29 (supersedes 93-01 D-03's inline tab picker): the
     tab carries NO picker. The inline search only pre-seeded the Grant
     dialog — the operator searched once inline, picked, then searched/confirmed
     the same list again inside the modal. ONE path now: the Grant button opens
     the dialog, whose own picker (govRoleBody) does the searching, and the
     dialog opens on THIS tab's role. */
  const body = byUser.size
    ? `<table class="perm-t gov-t" style="min-width:900px"><thead><tr><th style="padding-left:14px">${t('page.governance.rolesColUser')}</th><th style="white-space:nowrap">${t('page.governance.rolesColGrantedBy')}</th><th style="white-space:nowrap">${t('page.governance.rolesColGranted')}</th><th style="white-space:nowrap">${t('page.governance.superColWhen')}</th><th></th></tr></thead><tbody>${[...byUser.values()].map(row).join('')}</tbody></table>`
    : /* D-34: the standard governance empty box — the Grant button front and center. */
      empty(
        'users',
        t('page.governance.rolesEmptyTitle'),
        t('page.governance.rolesEmptyBody'),
        `<div class="row" style="justify-content:center;margin-top:10px">${grantBtn}</div>`,
        'sm',
        3,
      );
  return `<div>${byUser.size ? `<div class="row" style="margin-bottom:10px;justify-content:flex-end">${grantBtn}</div>` : ''}<div class="panel" style="overflow-x:auto">${body}</div></div>`;
}

/* D-32: the recent-activity trail — rendered ONLY from the server-supplied
   `recent` payload (the append-only audit_log, newest first, capped at 8),
   never reconstructed client-side. Bounded like the dead-mappings trail
   (now the Mappings page's card, 102-01 D-06): 8 entries max, no
   pagination. A missing trail renders
   nothing — no skeleton, no fake rows (honest nulls, D-34 doctrine). */
const roleVerb = a => t(a === 'instance_role_granted' ? 'page.governance.rolesVerbGranted' : 'page.governance.rolesVerbRevoked');
function recentHtml() {
  const recent = S.ui.govRolesRecent;
  /* 93-01 (D-04): renders whenever the SA tab is active and the payload
     exists — the old hasRows gate is dropped. A missing trail renders
     nothing — no skeleton, no fake rows (honest nulls, D-34 doctrine). */
  if (!Array.isArray(recent) || !recent.length) return '';
  return `<div style="margin-top:12px"><div class="label" style="margin-bottom:6px">${t('page.governance.rolesRecentTitle')}</div><div class="panel" style="overflow-x:auto"><table class="perm-t gov-t"><thead><tr><th style="padding-left:14px">${t('page.governance.rolesRecentAction')}</th><th>${t('page.governance.rolesRecentTarget')}</th><th>${t('page.governance.rolesRecentBy')}</th><th>${t('page.governance.rolesRecentWhen')}</th></tr></thead><tbody>${recent
    .map(
      a =>
        `<tr><td><span class="badge">${esc(roleVerb(a.action))}</span></td><td><span class="trunc">${esc(a.targetName || '—')}</span></td><td><span class="faint trunc">${esc(a.actorName || '—')}</span></td><td><span class="faint">${esc(ago(a.createdAt))}</span></td></tr>`,
    )
    .join('')}</tbody></table></div></div>`;
}

/* =====================================================================
   85-02/93-01 SELECTABLE USER PICKER (D-03, D-30, team-pick contract) —
   the shared candidate body used by BOTH the per-role tab pickers and the
   Grant dialog. State lives in S.ui.govRoleMod ({userId, role, q}), never
   the DOM. The pool is the operator user list (D-07) minus Super Admins —
   the server refuses those grants (instanceRoleAdminImplicit), so the
   picker never offers a target that must fail. Filtering rides
   foldForSearch (diacritic-insensitive) over name + email; zero matches
   render the honest popover.noMatches message; there is NO user-creation
   path. Options carry the aria combobox contract (role="option" +
   aria-selected) and toggle via A.govRolePick (mteamToggle idiom) —
   single-select, draft-in-S.ui.
   ===================================================================== */
const govCandidates = (role, qRaw) => {
  const needle = foldForSearch(qRaw || '').text;
  /* UAT round-11 (owner ruling): the picker offers ONLY users who do NOT
     hold the role yet — holders already sit in the roster table above, so
     offering them again just creates duplicate-grant noise. `held` is the
     set of user ids holding THIS tab's role (fix: the filter shipped in
     79e142dd referenced an undefined binding — ReferenceError on first
     keystroke).
     Admin mode (role === 'super_admin', owner 2026-11-29): the held set is
     empty by construction — the Super Admin holders ARE the `is_instance_admin`
     rows the next filter already drops, so the same expression yields exactly
     the non-admin pool. No branch needed. */
  const held = new Set((S.ui.govRoles || []).filter(r => r.role === role).map(r => r.userId));
  return (S.ui.operatorUsers || [])
    .filter(u => !u.is_instance_admin)
    .filter(u => !held.has(u.id))
    .filter(u => !needle || foldForSearch(`${u.name || ''} ${u.email || ''}`).text.includes(needle))
    .map(u => ({ u, held: false }));
};
const govPickerList = (role, st, listId) => {
  /* UAT round-10 (owner ruling, same as the Super Admins tab): the picker
     lists NOTHING by default — the panel stays idle until the operator
     types. Empty query → an idle hint; typed query → the filtered
     candidates (or the honest noMatches message). */
  const qTrim = (st.q || '').trim();
  const cands = qTrim ? govCandidates(role, st.q) : [];
  /* PK-02 [v3.13]: the row is the shared .pk primitive (one bordered panel,
     a selection box at the left, identity then the muted right column) — the
     same pattern the team and assignee pickers adopted from the owner's
     reference. The email becomes the right-hand column the reference has;
     the row stays a div with role="option" (no nested input), so the box is
     a decorative aria-hidden span and aria-selected carries the state. */
  const opt = c => {
    const on = st.userId === c.u.id;
    return `<div class="pk" role="option" aria-selected="${st.userId === c.u.id}" data-a="govRolePick" data-v="${esc(c.u.id)}" data-role="${role}"><span class="selbox${on ? ' on' : ''}" aria-hidden="true">${on ? ic('check', 10) : ''}</span><b class="grow trunc">${esc(c.u.name || '')}</b>${c.held ? `<span class="badge amber">${t('page.governance.rolesDupBadge')}</span>` : ''}<span class="r">${esc(c.u.email || '')}</span></div>`;
  };
  return `<div class="panel" role="listbox" id="${listId}" style="max-height:220px;overflow-y:auto;padding:4px">${cands.length ? cands.map(opt).join('') : `<p class="hint" style="margin:6px 4px">${qTrim ? t('popover.noMatches') : t('page.governance.rolesPickerIdle')}</p>`}</div>`;
};
const govPickerInput = (id, st, listId, role) =>
  `<div class="inwrap">${ic('search', 13)}<input class="input search-sm" id="${id}" data-in="govRoleQ" data-role="${role}" placeholder="${t('page.governance.searchOp')}" value="${esc(st.q || '')}" role="combobox" aria-expanded="${!!(st.q || '').trim()}" aria-controls="${listId}" aria-label="${t('page.governance.searchOp')}"></div>`;

export function govRoleBody() {
  const st = S.ui.govRoleMod || { userId: null, role: 'backup_operator', q: '' };
  const role = st.role || 'backup_operator';
  /* Admin mode (owner 2026-11-29): the SAME dialog serves the Super Admins
     tab — one searchable picker, one confirm. The role select is meaningless
     there (there is exactly one role), so it is not rendered; the copy and the
     confirm label switch with the mode. `super_admin` is a client-side mode
     tag, never a server role: the confirm rides the promote handler. */
  const isAdmin = role === 'super_admin';
  const roleSel = isAdmin
    ? ''
    : `<div class="row" style="gap:8px;margin-top:8px;flex-wrap:wrap"><label class="label" style="margin:0" for="gov-role-sel">${t('page.governance.rolesPickRole')}</label><select class="input" id="gov-role-sel" data-in="govRoleSel">${['backup_operator', 'restore_operator'].map(r => `<option value="${r}" ${role === r ? 'selected' : ''}>${t(r === 'backup_operator' ? 'page.backup.flagBackup' : 'page.backup.flagRestore')}</option>`).join('')}</select></div>`;
  /* Owner 2026-11-29: the confirm names the role in both modes — "Grant
     Backup Operator" / "Grant Super Admin" — so the three tabs read alike. */
  const confirmLabel = t('page.governance.rolesGrantConfirm', {
    role: isAdmin ? t('page.governance.superRoleName') : t(role === 'backup_operator' ? 'page.governance.superSegBackup' : 'page.governance.superSegRestore'),
  });
  return `<div class="modal-b" style="padding-top:18px;gap:10px">
    <h2 style="margin:0;font-size:16px">${t(isAdmin ? 'page.governance.superGrantTitle' : 'page.governance.rolesGrantTitle')}</h2>
    <p class="hint" style="margin:0">${t(isAdmin ? 'page.governance.superGrantHint' : 'page.governance.rolesModalHint')}</p>
    ${govPickerInput('gov-role-q', st, 'gov-role-list', role)}
    ${roleSel}
    ${govPickerList(role, st, 'gov-role-list')}
  </div>
  <div class="modal-f"><span class="sp"></span><button class="btn btn-secondary" data-a="govRoleGrantCancel">${t('common.cancel')}</button><button class="btn btn-primary" data-a="govRoleGrantConfirm" ${st.userId ? '' : 'disabled'}>${confirmLabel}</button></div>`;
}

/* =====================================================================
   83-02 DEAD-MAPPING WARNING CARD — MOVED (102-01, D-06/D-07): the card
   renders ONLY on the Mappings page now (src/pages/mappings.js, below
   the list); Governance keeps zero dead-card/dead-fetch references and
   refreshGovernanceWorkspaces sheds the dead-mappings fetch (Pitfall 2:
   the fetch and the card moved together).
   ===================================================================== */

/* =====================================================================
   83-02 RENAME MODAL (D-01/D-02/D-07, T-83-07) — mirrors govOrphanBody:
   rendered through the generic custom host; state lives in S.ui.govEditWs
   ({id, name, slug, origSlug}) staged by A.govEditAsk. A slugTaken refusal
   keeps the modal open and offers the server's suggested slug with one
   click to adopt (D-07). Field values ride data-in handlers — the staged
   state, never the DOM, is the ground truth.
   ===================================================================== */
export function govEditBody() {
  const ws = S.ui.govEditWs;
  const suggest = S.ui.govEditSuggest;
  const fields = ws
    ? `<label class="label" style="margin:0" for="gov-edit-name">${t('page.governance.nameLabel')}</label>
    <input class="input" id="gov-edit-name" data-in="govEditName" value="${esc(ws.name || '')}" maxlength="60" aria-label="${t('page.governance.nameLabel')}">
    <label class="label" style="margin:0" for="gov-edit-slug">${t('page.governance.slugLabel')}</label>
    <input class="input" id="gov-edit-slug" data-in="govEditSlug" value="${esc(ws.slug || '')}" maxlength="40" aria-label="${t('page.governance.slugLabel')}">
    ${suggest ? `<div class="row" style="gap:8px;align-items:center;margin-top:4px;flex-wrap:wrap"><span class="hint" style="margin:0">${t('page.governance.slugTakenHint', { slug: esc(suggest) })}</span><button class="btn btn-secondary btn-sm" data-a="govEditAdopt" data-slug="${esc(suggest)}">${t('page.governance.adoptSlug')}</button></div>` : ''}`
    : '';
  return `<div class="modal-b" style="padding-top:18px;gap:10px">
    <h2 style="margin:0;font-size:16px">${t('page.governance.editTitle')}</h2>
    ${fields}
  </div>
  <div class="modal-f"><span class="sp"></span><button class="btn btn-secondary" data-a="govEditCancel">${t('common.cancel')}</button><button class="btn btn-primary" data-a="govEditSave">${t('common.save')}</button></div>`;
}

/* The orphan disposition modal body (D-05/D-06/D-08) — rendered through the
   generic modal host; state lives in S.ui.govDispositions keyed by userId
   ({type:'reassign',wsId,role} | {type:'release'}). The footer's Delete
   button stays disabled until EVERY member carries a disposition — the
   visible enforcement of D-06 (the server re-checks regardless). */
export function govOrphanBody(o) {
  const disp = S.ui.govDispositions || {};
  const members = o?.members;
  if (!members)
    return `<div class="modal-b faint" aria-busy="true" style="padding-top:18px">${t('page.governance.loading')}</div><div class="modal-f"><span class="sp"></span><button class="btn btn-secondary" data-a="govOrphanCancel">${t('common.cancel')}</button></div>`;
  const unresolved = members.some(m => !disp[m.userId]);
  const row = m => {
    const d = disp[m.userId];
    const targets = o.targets || [];
    const pick = `<div class="seg" role="group" aria-label="${esc(m.name || m.email)}">${[
      ['reassign', 'page.governance.reassign'],
      ['release', 'page.governance.release'],
    ]
      .map(
        ([v, k]) =>
          `<button class="${d?.type === v ? 'on' : ''}" data-a="govOrphanPick" data-id="${esc(m.userId)}" data-v="${v}" data-ws="${esc(targets[0]?.id || '')}" aria-pressed="${d?.type === v}">${t(k)}</button>`,
      )
      .join('')}</div>`;
    /* D-08: reassign reveals destination (name + member count, delete target
       excluded) and role (owner/admin/member — viewer excluded) selects in
       the SAME step — no wizard. */
    const detail =
      d?.type !== 'reassign'
        ? d
          ? ''
          : `<div class="hint" style="margin-top:6px">${t('page.governance.unresolvedHint')}</div>`
        : `<div class="row" style="gap:8px;margin-top:8px;flex-wrap:wrap">
            <label class="label" style="margin:0">${t('page.governance.destLabel')}</label>
            <select class="input" data-in="govDest" data-id="${esc(m.userId)}">${targets.map(tg => `<option value="${esc(tg.id)}" ${d.wsId === tg.id ? 'selected' : ''}>${esc(tg.name)} (${esc(String(tg.memberCount))})</option>`).join('')}</select>
            <label class="label" style="margin:0">${t('page.governance.roleLabel')}</label>
            <select class="input" data-in="govRole" data-id="${esc(m.userId)}">${['owner', 'admin', 'member'].map(r => `<option value="${r}" ${d.role === r ? 'selected' : ''}>${t('common.role.' + r)}</option>`).join('')}</select>
          </div>`;
    return `<div class="srow" data-uid="${esc(m.userId)}"><div><div class="row" style="gap:8px">${av(m.userId, 'sm', false)}<span class="t trunc">${esc(m.name || '')}</span><span class="faint trunc">${esc(m.email || '')}</span><span class="badge">${t('common.role.' + (m.role || 'member'))}</span></div>${pick}${detail}</div></div>`;
  };
  return `<div class="modal-b" style="padding-top:18px;gap:10px">
    <h2 style="margin:0;font-size:16px">${t('page.governance.orphanTitle', { n: members.length, name: esc(o?.ws?.name || '') })}</h2>
    <p class="muted" style="margin:0;font-size:13px;line-height:1.55">${t('page.governance.orphanBody')}</p>
    ${members.map(row).join('')}
  </div>
  <div class="modal-f"><span class="sp"></span><button class="btn btn-secondary" data-a="govOrphanCancel">${t('common.cancel')}</button><button class="btn btn-danger" data-a="govOrphanSubmit" ${unresolved ? 'disabled' : ''}>${t('page.governance.okDelete')}</button></div>`;
}

/* Modal state hygiene: leaving the route (or a listing refresh that removes
   the target) never strands a stale orphan stage. */
export const govOrphanTeardown = () => {
  if (S.ui.govOrphan) {
    S.ui.govOrphan = null;
    S.ui.govDispositions = {};
  }
  /* 83-02: the rename modal stage never survives route exit either. */
  if (S.ui.govEditWs) {
    S.ui.govEditWs = null;
    S.ui.govEditSuggest = null;
  }
  /* 85-02: the grant-modal stage, the duplicate-highlight and the revoke
     inline-confirm stage never survive route exit either. */
  if (S.ui.govRoleMod) S.ui.govRoleMod = null;
  if (S.ui.govRoleDup) S.ui.govRoleDup = null;
  if (S.ui.govRoleRevoke) S.ui.govRoleRevoke = null;
  /* 90-01: the console's seg stage never survives route exit — a stale seg
     must never cross a route boundary. (The candidate slice counter retired
     with the inline search, owner 2026-11-29: the Grant dialog holds the
     picker now, and its stage is torn down above.) */
  S.ui.govSuperSeg = null;
};
/* Phase 60 (D-05): the teardown registry pattern — no poll to kill here, but
   a stale orphan-disposition stage must never survive route exit. */
ROUTE_TEARDOWN.governance = govOrphanTeardown;
