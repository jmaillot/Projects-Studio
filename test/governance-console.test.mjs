/* =====================================================================
   PHASE 90 SUPER ADMINS CONSOLE (90-01, SACON-01/SC-1): static
   client-source assertions for the seg-staged console, per the
   governance-client precedent (no DOM harness → source assertions).

   Pinned invariants (plan 90-01, D-90-1..6, as amended by the owner
   ruling of 2026-11-29):
   (1) the seg control mirrors the govSeg idiom (role=group + aria-pressed,
       default 'admins' — roster-first, D-90-1/2); NO tab component exists
   (2) the roster renders is_instance_admin rows ONLY and carries the
       D-118/D-119 inline-confirm stages verbatim (D-90-2)
   (3) the add path is the Grant button + shared dialog — the D-90-3 inline
       candidate search is RETIRED (owner 2026-11-29: the operator searched
       twice for one grant; the two operator tabs had already dropped their
       inline picker for the same reason)
   (4) the D-90-4 cap / show-more affordances retired with that search
   (5) the dialog's admin mode rides the UNCHANGED A.operatorPromote refetch
       reconcile — the new Super Admin joins the roster, no page reload
       (D-90-5)
   (6) the roster-empty state is keyed and carries the grant CTA (D-90-6)
   (7) govSuperSeg joins govOrphanTeardown; the section mounts only for
       isInstanceAdmin (D-112 gate unchanged)
   (8) the console keys resolve ×5 catalogues (D-90-20/D-12)
   ===================================================================== */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';

import en from '../src/locales/en.json' with { type: 'json' };
import fr from '../src/locales/fr.json' with { type: 'json' };
import nl from '../src/locales/nl.json' with { type: 'json' };
import de from '../src/locales/de.json' with { type: 'json' };
import es from '../src/locales/es.json' with { type: 'json' };

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const src = rel => readFileSync(`${ROOT}/${rel}`, 'utf8');

const page = () => src('src/pages/governance.js');
const actions = () => src('src/actions/actions.js');

const segView = () => {
  const p = page();
  const m = p.match(/export function superAdminsView\(\) \{[\s\S]*?\n\}/);
  assert.ok(m, 'superAdminsView not found in governance.js');
  return m[0];
};
const rosterView = () => {
  const p = page();
  const m = p.match(/function superRosterView\(\) \{[\s\S]*?\n\}/);
  assert.ok(m, 'superRosterView not found in governance.js');
  return m[0];
};

/* (1) the seg control: the ONLY "tab" mechanism — the govSeg idiom verbatim */
test('the seg control mirrors the govSeg idiom: role=group, aria-pressed, default admins (D-90-1/2)', () => {
  const v = segView();
  assert.match(v, /class="seg" role="group" aria-label="\$\{t\('page\.governance\.superSegAria'\)\}"/, 'the seg group is missing its role/aria shape');
  assert.match(v, /data-a="govSuperSeg" data-v="\$\{v\}" aria-pressed="\$\{segV === v\}"/, 'the seg buttons lost the aria-pressed two-state contract');
  assert.match(v, /S\.ui\.govSuperSeg \|\| 'admins'/, 'the seg default is not admins — roster-first is non-negotiable (D-90-2)');
  assert.match(
    v,
    /segV === 'admins' \? `\$\{superRosterView\(\)\}\$\{recentHtml\(\)\}` : roleTabView\(segV === 'backup' \? 'backup_operator' : 'restore_operator'\)/,
    'the 93-01 three-tab switch is missing (roster/trail under admins, role tabs for backup/restore)',
  );
  // there is NO tab component: no role="tab" anywhere on the page
  assert.doesNotMatch(page(), /role="tab"/, 'a tab component leaked into the console (research Pitfall 7)');
  // the handler mirrors the govSeg idiom: set the staged stage, rerender
  const a = actions();
  assert.match(a, /A\.govSuperSeg = el => \{\s*S\.ui\.govSuperSeg = el\.dataset\.v;/, 'the seg-switch handler drifted');
});

/* (2) roster-first: admins only, D-118/D-119 stages verbatim */
test('the roster renders is_instance_admin rows ONLY and carries the D-118/D-119 inline stages verbatim (D-90-2)', () => {
  const p = page();
  const r = rosterView();
  assert.match(r, /all\.filter\(u => u\.is_instance_admin\)/, 'the roster does not filter on is_instance_admin');
  for (const a of ['operatorDemoteAsk', 'operatorDemote', 'operatorDemoteCancel', 'operatorRevokeAsk', 'operatorRevokeConfirm', 'operatorRevokeCancel']) {
    assert.match(p, new RegExp(`data-a="${a}"`), `the ${a} control left the roster`);
  }
  assert.match(p, /S\.ui\.operatorDemote === u\.id/, 'the demote D-90 stage gate moved');
  assert.match(p, /S\.ui\.operatorRevoke === u\.id/, 'the revoke D-90 stage gate moved');
  // demote/revoke ride the UNCHANGED Phase 78 api methods — no endpoint drift
  const a = actions();
  assert.match(a, /api\.operatorDemote\(id\)/);
  assert.match(a, /api\.operatorRevokeSessions\(id\)/);
});

/* (3) the add path: Grant button + shared dialog; the inline search is gone */
test('the add path is the Grant button + shared picker dialog; the D-90-3 inline search is retired (owner 2026-11-29)', () => {
  const r = rosterView();
  /* the same button idiom/position as roleTabView's grant button, and the
     label names the role it grants ("+ Super Admin" — owner 2026-11-29) */
  assert.match(
    r,
    /const grantBtn = `<button class="btn btn-primary btn-sm" data-a="govRoleGrantAsk" data-v="super_admin">\$\{ic\('plus', 13\)\}\$\{t\('page\.governance\.superRoleName'\)\}<\/button>`/,
    'the Super Admins grant button is missing, lost its admin-mode pin, or stopped naming the role',
  );
  assert.match(r, /justify-content:flex-end">\$\{grantBtn\}<\/div>/, 'the grant button is not right-aligned above the roster (the operator tabs position)');
  /* owner 2026-11-29: the roster mirrors the operator tabs — Granted by /
     Granted — plus the last sign-in the console already carried. There is no
     Grants column: on a page that only lists Super Admins, "Super Admin" in
     every row says nothing. */
  const head = r.match(/<thead><tr>([\s\S]*?)<\/tr><\/thead>/);
  assert.ok(head, 'the roster header row is missing');
  const cols = [...head[1].matchAll(/t\('(page\.governance\.[A-Za-z]+)'\)/g)].map(m => m[1]);
  assert.deepEqual(
    cols,
    ['page.governance.rolesColUser', 'page.governance.rolesColGrantedBy', 'page.governance.rolesColGranted', 'page.governance.superColWhen'],
    'the roster header lost the Granted by / Granted columns (or regained the redundant Grants one)',
  );
  assert.match(r, /esc\(u\.promotedByName \|\| '—'\)/, 'the Granted-by cell does not fall back to an honest dash');
  assert.match(r, /u\.promotedAt \? esc\(ago\(u\.promotedAt\)\) : '—'/, 'the Granted cell does not fall back to an honest dash');
  /* owner 2026-11-29: the row action is the operator tabs' Revoke — red, and
     named like theirs (`page.governance.rolesRevoke`), not "Remove Super
     Admin" */
  assert.match(
    r,
    /<button class="btn btn-danger btn-sm" data-a="operatorDemoteAsk" data-id="\$\{esc\(u\.id\)\}">\$\{t\('page\.governance\.rolesRevoke'\)\}<\/button>/,
    'the roster revoke control is not the red roleRevoke button the operator tabs use',
  );
  assert.doesNotMatch(page(), /settings\.operator\.demoteShort/, 'the retired "Remove Super Admin" label is still referenced');
  /* owner 2026-11-29: the old row hint claimed "Owner accounts are immune to
     Super Admin revocation" — false on this control (the demote route only
     guards the LAST operator; peers demote freely). The hint now states the
     real consequence, and the session-revoke copy stays on the session-revoke
     control only. */
  assert.match(r, /t\('settings\.operator\.demoteNote'\)/, 'the demote hint does not state the real consequence');
  assert.doesNotMatch(page(), /settings\.operator\.(ownerImmune|selfNote)/, 'a session-revocation hint still sits on the demote control');
  /* the inline search surface is GONE: no input, no candidate rows, no cap */
  assert.doesNotMatch(r, /data-in="govOpQ"/, 'the inline search input still renders');
  assert.doesNotMatch(r, /candRow/, 'the inline candidate rows still render');
  assert.doesNotMatch(r, /q\.length >= 2/, 'the 2-char search floor still guards a candidates block');
  assert.doesNotMatch(page(), /govSuperShown/, 'the retired slice counter still referenced');
  /* the dialog renders admin mode without a role select and with its own copy */
  const modal = page().match(/export function govRoleBody\(\)[\s\S]*?\n\}/);
  assert.ok(modal, 'govRoleBody missing');
  assert.match(modal[0], /const isAdmin = role === 'super_admin';/, 'the dialog lost its admin mode');
  assert.match(
    modal[0],
    /t\(isAdmin \? 'page\.governance\.superGrantTitle' : 'page\.governance\.rolesGrantTitle'\)/,
    'the dialog title does not switch on the mode',
  );
  assert.match(
    modal[0],
    /t\(isAdmin \? 'page\.governance\.superGrantHint' : 'page\.governance\.rolesModalHint'\)/,
    'the dialog hint does not switch on the mode',
  );
  assert.match(modal[0], /const roleSel = isAdmin\s*\?\s*''\s*:/, 'the role select still renders in admin mode (there is exactly one role)');
});

/* (4) the retired cap / show-more affordances leave no dead handlers */
test('the D-90-4 cap, show-more and query handler retired with the search — no dead actions remain', () => {
  const a = actions();
  assert.doesNotMatch(a, /A\.govSuperMore/, 'the show-more handler is still registered');
  assert.doesNotMatch(a, /IN\.govOpQ/, 'the retired inline-query handler is still registered');
  assert.doesNotMatch(a, /S\.ui\.govSuperShown/, 'the slice counter still lives in actions.js');
});

/* (5) the promote reconcile rides the UNCHANGED api + refetch (D-90-5) */
test('the dialog confirm in admin mode rides the UNCHANGED A.operatorPromote reconcile (D-90-5)', () => {
  const a = actions();
  assert.match(
    a,
    /if \(st\.role === 'super_admin'\) \{\s*const res = await api\.operatorPromote\(st\.userId\);/,
    'the admin-mode confirm does not ride api.operatorPromote',
  );
  assert.match(
    a,
    /api\.operatorPromote\(st\.userId\);[\s\S]{0,600}?await refreshOperatorUsers\(\);[\s\S]{0,120}?toast\(t\('settings\.operator\.toastPromoted'\)\);/,
    'the admin-mode reconcile drifted off the refetch + keyed-toast idiom',
  );
  /* 'super_admin' is a client-side mode tag: it never reaches the server role API */
  assert.doesNotMatch(a, /instanceRoleGrant\([^)]*super_admin/, 'the mode tag leaked into the server role grant');
  assert.match(a, /const adminMode = el\?\.dataset\?\.v === 'super_admin';/, 'the dialog opener does not read the admin mode off the button');
});

/* (6) the roster-empty state is keyed and carries the grant CTA */
test('the roster-empty guard is keyed and carries the grant CTA (D-90-6/D-34)', () => {
  const r = rosterView();
  assert.match(
    r,
    /empty\(\s*'users',\s*t\('page\.governance\.superRosterEmptyTitle'\),\s*t\('page\.governance\.superRosterEmptyBody'\),\s*`/,
    'the roster-empty guard is missing/unkeyed',
  );
  assert.match(r, /justify-content:center;margin-top:10px">\$\{grantBtn\}</, 'the empty state does not offer the grant CTA');
});

/* (7) teardown + mount gate */
test('govSuperSeg joins govOrphanTeardown, ROUTE_TEARDOWN still resolves to it, and the section mounts only for isInstanceAdmin', () => {
  const p = page();
  assert.match(p, /S\.ui\.govSuperSeg = null;/, 'the seg stage is not torn down on route exit');
  assert.match(p, /ROUTE_TEARDOWN\.governance = govOrphanTeardown;/, 'the governance teardown registry moved');
  assert.match(p, /api\.user\?\.isInstanceAdmin \? superAdminsView\(\) : ''/, 'the section is not gated on the server isInstanceAdmin payload (D-112)');
});

/* esc() discipline: the roster row interpolations never render raw payload strings */
test('roster payload strings render through esc() (T-79-10 backstop)', () => {
  const r = rosterView();
  const row = r.match(/const rosterRow = u =>[\s\S]*?\n {2}<\/tr>`;/);
  assert.ok(row, 'rosterRow not found');
  assert.match(row[0], /\$\{esc\(u\.name \|\| ''\)\}/, 'the roster name cell lost esc()');
  assert.match(row[0], /\$\{esc\(u\.email\)\}/, 'the roster email cell lost esc()');
  assert.match(row[0], /data-id="\$\{esc\(u\.id\)\}"/, 'the roster action ids lost esc()');
  assert.doesNotMatch(row[0], /\$\{u\.(name|email)\}/, 'a payload string escapes escaping in the roster row');
});

/* 90-UAT item 3 (owner chose FIX): trunc+title discipline on the console
   rows — every truncating name/email span carries title="…" (through esc())
   so the full value is reachable on hover, matching the UI-SPEC long-text
   backstop used elsewhere. */
test('console roster rows carry title= on their truncating cells (90-UAT item 3)', () => {
  const r = rosterView();
  const row = r.match(/const rosterRow = u =>[\s\S]*?\n {2}<\/tr>`;/);
  assert.ok(row, 'rosterRow not found');
  assert.match(row[0], /title="\$\{esc\(u\.name \|\| ''\)\}"/, 'the roster name cell lost title=');
  assert.match(row[0], /title="\$\{esc\(u\.email\)\}"/, 'the roster email cell lost title=');
});

/* locale parity: every console key ×5 catalogues (D-90-20/D-12) */
test('the console keys resolve in all 5 catalogues and the retired search keys are gone (D-90-20)', () => {
  const KEYS = [
    'page.governance.superTitle',
    'page.governance.superSegAria',
    'page.governance.superSegAdmins',
    'page.governance.superSegBackup',
    'page.governance.superSegRestore',
    'page.governance.superLead',
    'page.governance.superGrantTitle',
    'page.governance.superGrantHint',
    'page.governance.superRosterEmptyTitle',
    'page.governance.superRosterEmptyBody',
    /* owner 2026-11-29: the role-named buttons + the shared column set (the
       same four columns on every tab — no Grants badge column) */
    'page.governance.superRoleName',
    'page.governance.rolesGrantConfirm',
    'page.governance.rolesColGrantedBy',
    'page.governance.rolesColGranted',
    'page.governance.superColWhen',
  ];
  /* retired with the inline search (owner 2026-11-29) — the i18n scan gate
     fails on any of them coming back as a dead key. `rolesGrant` retired with
     the generic "Grant role" label: every grant button now names its role. */
  const RETIRED = [
    'page.governance.superSearchHint',
    'page.governance.superMatchCount',
    'page.governance.superCapNote',
    'page.governance.superShowMore',
    'page.governance.superNoMatchesTitle',
    'page.governance.superNoMatchesBody',
    'page.governance.rolesGrant',
  ];
  for (const [lang, cat] of Object.entries({ en, fr, de, es, nl })) {
    for (const k of KEYS) assert.ok(cat[k], `${lang} catalogue lost ${k}`);
    for (const k of RETIRED) assert.ok(!(k in cat), `${lang} catalogue still carries the retired ${k}`);
  }
});
