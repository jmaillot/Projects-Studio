# Phase 186: Doc-PUT + Merge Integrity - Pattern Map

**Mapped:** 2026-12-15
**Files analyzed:** 10 surfaces — 1 modified source file (`server.js`, 8 anchor sites), 1 new test file, 4 modified test fixtures, 4 wiki doc pages (2 EN/FR pairs); locale catalogues conditional (only if `fileNotOwned` refusal is surfaced)
**Analogs found:** 10 / 10 (the new test suite has no prior same-topic file but has a direct red-first template: `test/mcp-residual-gates.test.mjs`, Phase 185)

All analog paths below were verified git-tracked (`git ls-files -- <path>` non-empty). No mirror paths.

## File Classification

| New/Modified File | Role | Data Flow | Closest Analog | Match Quality |
|-------------------|------|-----------|----------------|---------------|
| `server.js` — `mergeClientDoc` notif section (MED-04, ~2657-2658) | service (doc merge) | transform | `server.js:2629-2658` (`reservedDependants` + dependant `mergeList` sites) | exact (same file) |
| `server.js` — `mergeClientDoc` project loop (LOW-01 clamp, ~2350-2362) | service (doc merge) | transform | `server.js:2350-2362` (existing manager pin block) + `2685-2699` (`!isWorkspaceManager` prefs pin) | exact (same file) |
| `server.js` — `mergeClientDoc` post-project loop (LOW-02 guest scope, ~2378-2404) | service (doc merge) | transform | `server.js:2386-2404` (held project-delete scan) + `7172-7178` (`validateGuestInviteShape`) | exact (same file) |
| `server.js` — `mergeClientDoc` file gate + helper near `uid()` (LOW-03, ~1309, 2221-2223, 2640) | service (doc merge) | file-I/O + transform | `server.js:2221-2316` (`permDeniedFiles` gate) + `2629-2641` (`fileHidden`) | exact (same file) |
| `server.js` — `handleUpload` mint (LOW-03, ~15606-15615) | route handler (upload) | file-I/O | `server.js:15606-15615` (self) modeled on `serveFileBinary` contain rule `15920-15922` | exact (same file) |
| `server.js` — `serveFileBinary` + PUT unlink twin (LOW-03, ~15922, ~13757-13762) | route handler + post-commit sink | file-I/O | `server.js:15920-15922` (404 no-oracle shape) + `13757-13762` (unlink loop) | exact (same file) |
| `test/doc-put-merge-integrity.test.mjs` (NEW — red-first suite) | test (integration) | request-response | `test/mcp-residual-gates.test.mjs` (whole file template: named `Red-MED-XX` cells) + `test/upload.test.mjs:80-130` (`putDoc`/`plantFile`/`uploadFetch`) | exact (template) |
| `test/push-server.test.mjs` (Pitfall 2 fixture rework) | test (integration) | request-response | its own `putNotif`/`mention`/`sinkWorkspace` helpers `:287-318` + second-session idiom `test/notif-i18n.test.mjs:92-108` | role-match |
| `test/notif-i18n.test.mjs` (Pitfall 2 fixture rework) | test (integration) | request-response | its own `putNotifs`/`mention` `:126-162` + `signup`/`login` sessions `:92-98` | role-match |
| `test/digest.test.mjs` (Pitfall 2 SC-3 fixture rework) | test (integration) | request-response | its own SC-3 cell `:426-455` + peer-membership insert idiom `:156` / `:947` | role-match |
| `test/email-outbox.test.mjs` (Pitfall 2 e2e fixture rework) | test (integration) | request-response | its own e2e cell `:141-155` + second-member helper `:100-125` | role-match |
| `docs/wiki/{en,fr}/members-roles.md` | config/docs | — | EN/FR pair itself (`en:32-46` role table, `fr:43`) | exact |
| `docs/wiki/{en,fr}/notifications-inbox.md` | config/docs | — | EN/FR pair itself (`en:37-65`, `fr:41-60`) | exact |
| `src/locales/{en,fr,de,es,nl}.json` (`err.fileNotOwned`, **conditional**) | config (i18n catalogue) | — | `err.inviteGuestProjectRequired` / `err.inviteGuestProjectSingle` (`en.json:814-815`, `fr.json:814-815`) | exact |

> **Discovery beyond RESEARCH.md:** the LOW-03 gate must land **outside** the `if (isBelowManager)` block at `server.js:2226-2316` (which is member-scoped). The admin/owner actor also needs the foreign-file scan. Declare `foreignFileIds` beside `permDeniedFiles` (`server.js:2221-2223`) and run the scan before the projects merge — the `if (isBelowManager)` block is the only place that currently populates `permDeniedFiles`. Same rule applies to MED-04 (notif rewrite runs for every actor) and LOW-02 (viewer scope applies to admin/owner callers — the dedicated route validator sits before tier branching, `server.js:7167-7171`).

## Pattern Assignments

### `server.js` — `mergeClientDoc` notif section (MED-04, server-derived attribution)

**Analog (same file):** the notif dependant merge at `server.js:2629-2658` (and `reservedDependants` contract).
**Insertion point:** immediately BEFORE `const notifHidden = ...` (`server.js:2657`) so the rewrite runs before the PUT diff at `server.js:13676-13677` computes `newNotifs` (Pitfall 7).

**Current anchor** (`server.js:2629-2634, 2657-2658`):
```js
const reservedDependants = (storedList, incomingList, isHidden) => {
  const ids = new Set();
  for (const row of storedList || []) if (row?.id && isHidden(row)) ids.add(row.id);
  for (const row of incomingList || []) if (row?.id && isHidden(row)) ids.add(row.id);
  return ids;
};
...
const notifHidden = n => hiddenProjects.has(n?.project) || reservedTasks.has(n?.task);
nextData.notifs = mergeList(storedData.notifs, nextData.notifs, reservedDependants(storedData.notifs, nextData.notifs, notifHidden));
```

**Actor identity in scope** (`server.js:2194-2195, 2202`):
```js
const memberId = membership?.member_id || null;
const role = membership?.role || 'member';
...
const isWorkspaceManager = ROLE_RANK[role] >= ROLE_RANK.admin;
```

**Required shape** (RESEARCH Pattern 3 / Code Examples lines 353-378): build `storedNotifById` from `storedData.notifs`, build `memberIds` set from stored + next `data.members`, then rewrite `nextData.notifs`:
- existing id → `{ ...prev, read: n.read === true }` (pin attribution/content; only read-state mutable — client `myNotifs().forEach(x => (x.read = true))` at `src/actions/actions.js:3233`);
- new id → drop unless `n.to` is a known member id; else `{ ...n, by: memberId }` (force sender; ignore client `by`).

**Do NOT copy the audit sketch** (Pitfall 3): `notifs` filtering to `incomingIds.has(n.id) || n?.read` destroys client-authored `mention`/`assign`/`comment`/`update` rows produced by `notifyMembers` (`src/core/store.js:538-590`). Only reminder rows (`by: null`) are server-appended and bypass this merge.

**Fan-out consumers to leave untouched** (they read the canonical row after merge):
- self-skip email `server.js:3085` (`if (n.by === n.to) continue;`) and sender line `3126-3128`; outbox ctx `3148`.
- self-skip push `server.js:2982` (`if (!isTest && n.by === n.to) continue;`) and sender line `2999`.
- type gates `NOTIF_EMAIL_KIND` (`3040-3046`) / `PUSH_NOTIF_KIND` (`~2983`) — do not add a narrow `type` whitelist (Pitfall 8; MCP `note` rows at `test/mcp.test.mjs:2005, 2037`).

**Refusal log context** (`server.js:5527-5538`, `docFromClient`): refusals pushed by the merge are logged once each; no change needed.

---

### `server.js` — project loop `allowInviteGuests` admin clamp (LOW-01)

**Analog (same file):** the existing manager pin block `server.js:2350-2362` and the `!isWorkspaceManager` prefs pin `server.js:2685-2699` (same shape: stored-wins clamp keyed on admin rank).

**Current anchor** (`server.js:2350-2362`, inside `for (const p of nextData.projects)` loop starting `2321`):
```js
if (prev && !canManageProject(prev, memberId, role)) {
  // Access fields belong to a manager even when the project is visible.
  p.private = prev.private;
  p.members = prev.members;
  p.perms = prev.perms;
  p.lead = prev.lead;
  /* [2026-11-08 T-50-01] The team link and the per-project invite toggle
     are manager-owned too: a stale client doc PUT from a non-manager can
     never delete p.teams (which would silently revoke a whole team) or
     flip p.allowInviteGuests. */
  p.teams = prev.teams;
  p.allowInviteGuests = prev.allowInviteGuests;
}
```
Why insufficient: `canManageProject` returns true for a plain-member project lead (`p?.lead === memberId`), and `!prev` creates have no pin at all.

**Lead-on-create neighbor to copy the comment style from** (`server.js:2338-2342`):
```js
if (!prev && !isWorkspaceManager && memberId) {
  p.lead = memberId;
  if (!Array.isArray(p.members)) p.members = [];
  if (!p.members.includes(memberId)) p.members.push(memberId);
}
```

**Required addition** (after line 2362, inside the same loop, applying to every row):
```js
// [Phase 186 LOW-01] allowInviteGuests is admin/owner-owned; a plain-member
// lead or creator can never flip it through the doc PUT. Absent = OFF.
if (!isWorkspaceManager) {
  if (prev) p.allowInviteGuests = prev.allowInviteGuests;
  else delete p.allowInviteGuests;
}
```
- `prev` preserves stored true/false/undefined (pin, never strip — logo pin rationale at `server.js:5539-5544`).
- `!prev` deletes the key, preserving `allowInviteGuests === undefined` creation contract (`test/invite-hierarchy.test.mjs:193`).
- Dedicated admin route oracle (already gated, control cell): `server.js:14486-14516` — `requireWorkspace(..., 'admin')` at `14491`.

---

### `server.js` — guest scope invariant post-merge (LOW-02)

**Analog (same file):** shared validator `server.js:7172-7178` + held-project-delete scan `server.js:2386-2404`.
**Insertion point:** immediately after the project loop closes (`server.js:2376`) and before the held-delete scan block (`server.js:2386`), so it sees the post-loop project rows before the dependant merges.

**Validator (copy verbatim reference — do NOT re-implement; call it)** (`server.js:7172-7178`):
```js
function validateGuestInviteShape(role, projects) {
  if (role !== 'viewer') return null;
  const list = (Array.isArray(projects) ? projects : []).filter(Boolean);
  if (list.length === 0) return { code: 'inviteGuestProjectRequired', message: 'Guests need exactly one project' };
  if (list.length > 1) return { code: 'inviteGuestProjectSingle', message: 'Guests can only be scoped to one project' };
  return null;
}
```
Refusal codes already localised: `src/locales/en.json:814-815` (`err.inviteGuestProjectRequired`, `err.inviteGuestProjectSingle`) + `fr.json:814-815` + es/de/nl parity (no new locale key needed for LOW-02).

**Held-delete / revert pattern to mirror** (`server.js:2386-2404`):
```js
{
  const storedProjects143 = Array.isArray(storedData.projects) ? storedData.projects : [];
  const incomingProjectIds143 = new Set((nextData.projects || []).map(p => p?.id).filter(Boolean));
  const heldProjectDeletes143 = [];
  for (const sp of storedProjects143) {
    if (!sp?.id || incomingProjectIds143.has(sp.id)) continue;
    const prevTask143 = (storedData.tasks || []).find(t => t?.project === sp.id);
    if (prevTask143 && nodeHasTime(prevTask143)) heldProjectDeletes143.push(sp.id);
  }
  if (heldProjectDeletes143.length) {
    const heldSet143 = new Set(heldProjectDeletes143);
    const heldRows143 = storedProjects143.filter(p => heldSet143.has(p?.id));
    nextData.projects = [...(nextData.projects || []), ...heldRows143];
    nextData.projOrder = mergeIds(storedData.projOrder, [...(nextData.projOrder || []), ...heldProjectDeletes143], hiddenProjects);
    for (const pid of heldProjectDeletes143) timeAck.refusals.push({ code: TIME_ERR.archived, project: pid });
  }
}
```
Note: this analog pushes onto `timeAck.refusals`; LOW-02 pushes onto the merge's `refusals` array (mapped to `createRefusals` in the PUT — `server.js:13649, 13667`) so it reaches `allRefused143` at `13766` and the `docFromClient` refusal logger at `5532-5538`.

**Required pass (RESEARCH Pattern 5 / Code Examples lines 409-443):**
1. Viewer ids = DB `memberships` rows with `role = 'viewer'` for `wsId` (`mergeClientDoc` is `async` and already awaits `teamsOfMember` at `2225` — a `db.all` fits) ∪ stored doc members whose role label is `Guest`/`viewer` (`ROLE_LABEL.viewer === 'Guest'`, `server.js:409`).
2. `scopeOf(list)` → Map guestId → Set projectIds from `storedData.projects` and `nextData.projects`.
3. Transition-scoped: skip viewers whose set is identical (preserves legacy `INV-04` fixture, `test/invite-hierarchy.test.mjs:159-173`).
4. On `validateGuestInviteShape('viewer', [...after])` non-null: revert only the offending changed project rows (restore `prev.members`, drop/strip newly-added project rows, re-insert stored project verbatim for a delete that zeros a guest's scope), then `refusals.push({ code: shape.code, project: offendingId })` (optional `member` per Open Question 3).
5. Applies to every tier (no `isBelowManager` guard). Never clamp + never auto-downgrade (validator comment `7163-7171`).
6. Do not trust client `members[].role` for account-backed members — `syncProfiles` overwrites it (`server.js:5754-5770`); `memberships` is the authority.

---

### `server.js` — upload id binding + file merge gate (LOW-03)

**Analog (same file):** `permDeniedFiles` below-manager gate `server.js:2221-2316` + `fileHidden` merge `server.js:2640-2641`; helper style `uid`/`sha256` at `1306-1310`.
**Zero DDL** (Pitfall 4): do NOT add an `uploads` table — pinned by `test/db-adapter.test.mjs:244-252, 275`, `test/backup-export.test.mjs:238-256, 744`, `export/backup.js:110-131`, `export/restore.js:52, 86, 617`.

**Helper anchor** (`server.js:1307-1310`):
```js
const now = () => Date.now();
const sha256 = s => crypto.createHash('sha256').update(s).digest('hex');
const uid = () => crypto.randomUUID();
const emailOk = s => typeof s === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s) && s.length <= 254;
```
Add beside `uid()` (RESEARCH Pattern 6, lines 253-262): `uploadTag(wsId)` = first 16 hex of `sha256(String(wsId))`; `UPLOAD_ID_RE = /^([0-9a-f]{16})_[0-9a-f-]{36}$/`; `uploadOwnedBy(wsId, id)` → legacy/unprefixed id returns `true`, prefixed must match `uploadTag(wsId)`.

**Mint anchor** (`server.js:15606-15615`):
```js
async function handleUpload(req, res, slug) {
  /* Guard order per the login-handler contract: cross-origin rejected before
     the body read, then the workspace/role gate, then the stream. */
  if (!sameOrigin(req)) return fail(res, 403, 'crossOriginRejected', 'Cross-origin request rejected');
  const ctx = await requireWorkspace(req, res, slug, 'member');
  if (!ctx) return; // response already sent (404 workspaceNotFound / 403 readOnlyAccess)
  const id = uid();
  await uploadBinary(req, path.join(FILES_DIR, id));
  json(res, 200, { id }); // metadata record flows through the existing doc channel
}
```
→ `const id = \`${uploadTag(ctx.ws.id)}_${uid()}\`;` (53 chars, within `restore.js` `[A-Za-z0-9_-]{1,64}` and unlink regex).

**Merge gate anchors** (`server.js:2221-2224` and `2640-2641`):
```js
const permDeniedTasks = new Set();
const permDeniedComments = new Set();
const permDeniedFiles = new Set();
const isBelowManager = !isWorkspaceManager && !!memberId;
...
const fileHidden = f => hiddenProjects.has(f?.project) || reservedTasks.has(f?.task) || permDeniedFiles.has(f?.id);
nextData.files = mergeList(storedData.files, nextData.files, reservedDependants(storedData.files, nextData.files, fileHidden));
```
Add `const foreignFileIds = new Set();` beside `permDeniedFiles`; scan `nextData.files` for `!uploadOwnedBy(wsId, f.id)` **outside** `if (isBelowManager)`, pushing `{ code: 'fileNotOwned', file: f.id }` per foreign id and adding the id to `foreignFileIds`; extend `fileHidden` with `|| foreignFileIds.has(f?.id)`. Refusal codes are not in the static `fail()` scan (`test/error-codes.test.mjs:19-29`) — add `err.fileNotOwned` to all 5 catalogues only if the client renders it (Pitfall 9).

**Serve check anchor** (`server.js:15920-15922`):
```js
/* T-12-02: the id never builds a path outside FILES_DIR. */
const file = path.join(FILES_DIR, id);
if (!record || path.dirname(file) !== FILES_DIR) return fail(res, 404, 'fileNotFound', 'File not found');
```
→ add `|| !uploadOwnedBy(ctx.ws.id, id)` to the 404 condition (same body — hidden ≡ nonexistent parity pinned at `test/privacy.test.mjs:540`). `ctx` is from `requireWorkspace(req, res, slug, 'viewer')` at `15906`, so `ctx.ws.id` is in scope.

**Unlink guard anchor** (`server.js:13757-13762`, inside the post-tx block where `const { row, ... } = outcome` is destructured at `13738` — `row.id` IS in scope):
```js
for (const fileId of storedFileIds) {
  if (keptFileIds.has(fileId) || !/^[A-Za-z0-9_-]+$/.test(fileId)) continue;
  fs.unlink(path.join(FILES_DIR, fileId), err => {
    if (err && err.code !== 'ENOENT') logWarn(`file unlink ${fileId}: ${err.message}`);
  });
}
```
→ add `|| !uploadOwnedBy(row.id, fileId)` to the `continue` condition.

**Legacy allowance consequence (Pitfall 5):** synthetic fixture ids (`f_png1`, `f_evil`, `f_drop` — `test/upload.test.mjs:114`, `test/privacy.test.mjs:316`) do not match `UPLOAD_ID_RE` and stay accepted; the red cell must use a **real** `POST /w/A/files` upload from workspace A.

---

### `test/doc-put-merge-integrity.test.mjs` (NEW — red-first integration suite)

**Primary analog:** `test/mcp-residual-gates.test.mjs` (whole file — Phase 185 red-first template: header commenting each `Red-MED-XX` finding, named test cells, real server + real SQLite, per-file duplicated helpers per D-128-4).
**Secondary analogs:** `test/upload.test.mjs:29-35, 80-107` (`uploadFetch`, `putDoc`, `plantFile`, `fileFetch` — the doc-PUT/upload helpers this phase needs); `test/push-server.test.mjs:287-297` (`putNotif` revision-fetch + PUT idiom); `test/invite-hierarchy.test.mjs:168-193` (doc-PUT create/read control cells).

**Header + imports** (`test/mcp-residual-gates.test.mjs:1-32`, `test/upload.test.mjs:5-10`):
```js
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { after, before, test } from 'node:test';
import { ADMIN, login, signup, startServer, withDb } from './helpers/server.mjs';
```
(Convention D-128-4: helpers duplicated in-file, never imported from another test file. `withDb` from `test/helpers/server.mjs:212-220` opens `DatabaseSync` with `pragma busy_timeout = 5000`.)

**Doc-PUT helpers to copy** (`test/upload.test.mjs:80-107`):
```js
async function putDoc(admin, mutate) {
  const cur = await admin.client.get('/api/workspaces/acme');
  assert.equal(cur.status, 200);
  const doc = cur.data.doc;
  mutate(doc);
  return admin.client.put('/api/workspaces/acme', { revision: cur.data.revision, doc });
}
```
```js
function uploadFetch(server, cookie, body, { slug = 'acme', name = 'hello.txt' } = {}) {
  return fetch(`${server.base}/w/${slug}/files?name=${encodeURIComponent(name)}`, {
    method: 'POST',
    headers: { cookie, 'content-type': 'application/octet-stream' },
    body,
  });
}
function fileFetch(server, cookie, pathname, { accept = '*/*', redirect, ...extra } = {}) {
  return fetch(`${server.base}${pathname}`, { headers: { cookie, accept, ...extra }, redirect });
}
```
The harness client is JSON-only (`test/helpers/server.mjs:146-155`) — raw uploads/file GETs use plain `fetch` with `client.cookie()` (`server.mjs:173`).

**Revision-aware notif PUT helper** (`test/push-server.test.mjs:287-297`):
```js
async function putNotif(fixture, notif) {
  const revision = withDb(sink.dbPath, db => db.prepare('select revision from workspaces where id = ?').get(fixture.ws.id)).revision;
  const put = await fixture.client.put(`/api/workspaces/${fixture.ws.slug}`, {
    revision,
    doc: { ...fixture.doc, data: { ...fixture.doc.data, notifs: [...fixture.doc.data.notifs, notif] } },
  });
  assert.equal(put.status, 200, `doc PUT ${put.status} ${JSON.stringify(put.data)}`);
  fixture.doc.data.notifs.push(notif);
}
```

**Named cells to author** (RESEARCH Test-cell skeleton lines 453-470; test names use the Phase 185 `Red-MED-04 [T-186-XX] ...` pattern from `test/mcp-residual-gates.test.mjs:103, 456, 514`):
- `Red-MED-04`: member B PUTs notif `by: victimMemberId` to third member → stored row `by === memberB.member_id`; existing stored row altered by PUT keeps by/snippet, only `read` flips; invalid `to` dropped.
- `Red-LOW-01`: plain-member lead PUTs `allowInviteGuests: true` on `p1` → unchanged; plain member creates `p2` with `allowInviteGuests: true` → stored `undefined`; admin `PATCH /api/workspaces/<slug>/projects/p1` `{allowInviteGuests:true}` → 200 control (`server.js:14486-14516`).
- `Red-LOW-02`: guest in `p1`; admin PUT adds guest to `p2` (and separately removes from `p1`) → 200 + `refused[]` code `inviteGuestProjectSingle`/`inviteGuestProjectRequired`, stored projects unchanged.
- `Red-LOW-03`: wsA `POST /w/a/files` → real `{ id }`; wsB owner PUT `doc.data.files.push({ id, project, name })` → 200 + `refused` `{ code: 'fileNotOwned', file: id }`, wsB stored doc lacks the record, `GET /w/b/file/<id>` 404, wsA binary still in `FILES_DIR`; wsA upload→PUT→remove unlinks (UPLOAD-05 control, `test/upload.test.mjs:390-410`).
- Legacy control: synthetic `f_png1`-style id still merges/serves (documents the legacy allowance).

**Pre-boot fixture patch idiom** (`test/mcp-residual-gates.test.mjs:94-101, 217-263`): `createVisibilityFixtureDb(tempDir)` / `new DatabaseSync(dbPath)` → read doc → mutate → `update workspaces set doc = ?` → `finally { db.close(); }` BEFORE `startServer({ dataDir: tempDir })`. Or use the plain `startServer({})` + `signup`/`login` flow (`test/upload.test.mjs:110-120`) when the fixtures are `owner@test.local` / `ADMIN` (`test/helpers/server.mjs:13`).

---

### Existing notification suites — Pitfall 2 fixture rework

**Analog:** each suite's own doc-PUT helper (lines cited below) and the two-real-sessions idiom from `test/notif-i18n.test.mjs:92-108` (owner `login` + second account `signup`/`login` + `insert into memberships ... (workspace_id, user_id, role, member_id)` via `withDb`, or accept-invite `POST /api/invites/<token>/accept` — `test/assignees-guard.test.mjs:51`, `test/audit-log.test.mjs:151`).

Rework rule: the forged `by` must become a **real second authenticated member session** doing the PUT, or the recipient must be a different member than the actor — never weaken the merge rule to satisfy a fixture. Mark the change `INTENTIONAL CONTRACT UPDATE` (Phase 185 precedent).
- `test/push-server.test.mjs:314-318`: `mention('n-f1', fx.mA.member_id, 'mB', 't1')` PUT by `mA` — coercion makes `by === to` → self-skip, zero pushes; title `'Bob mentioned you'` requires the real sender to be named Bob (second session with `name: 'Bob'`).
- `test/notif-i18n.test.mjs:126-162`: SC-1 puts both rows in one owner PUT; split into two actor PUTs (owner → FR recipient; FR member session → owner) so neither row self-skips and both locales render.
- `test/digest.test.mjs:426-455`: `by: 'm-doc'` self-addresss via owner PUT → coercion self-skips; re-author with a peer actor or address the peer (peer-membership insert idiom at `:156` / `:947-949`).
- `test/email-outbox.test.mjs:141-155`: `by: 'doc-by'` to the owner's own `memberId` PUT by owner → self-skip, no outbox claim; use a second recipient member or second sender session.
- Verify remaining suites via `grep -n "notifs" test/*.test.mjs` (Pitfall 2).

---

### `docs/wiki/{en,fr}/members-roles.md` + `docs/wiki/{en,fr}/notifications-inbox.md` (docs lockstep)

**Analog:** the EN/FR pairs themselves; EN/FR parity enforced by `test/wiki-i18n.test.mjs`, `test/wiki-structure.test.mjs`, `test/wiki-validation-134.test.mjs`. Keep the front-matter intact (`title/section/order/lang/slug`), keep section headings in lockstep.

`docs/wiki/en/members-roles.md:36-41` role table:
```markdown
| Role | What it means |
|------|---------------|
| **Owner** | Full control, including deleting the workspace. |
| **Admin** | Manage members, settings, and all projects. |
| **Member** | Create projects and work on tasks. |
| **Guest** | Only sees projects they are invited to. |
```
FR pair `docs/wiki/fr/members-roles.md:43`: `| **Invité** | Ne voit que les projets auxquels il est invité. |`
Add: Guests are scoped to exactly one project on every write path including document sync; the `allowInviteGuests` toggle is admin/owner-only (and OFF by default).

`docs/wiki/en/notifications-inbox.md:37-51` (Email notifications section) + FR `:41-60`: add that notification sender attribution is server-derived (a doc write cannot forge who sent a notification).

No `docs/DEPLOY.md` edit (section numbering 0–22 pinned by `test/wiki-validation-134.test.mjs:289-297`). No MCP tool count changes (pinned by the same file `~248-264`).

---

### `src/locales/{en,fr,de,es,nl}.json` — `err.fileNotOwned` (**conditional**)

**Analog:** `src/locales/en.json:814-815` / `fr.json:814-815`:
```json
"err.inviteGuestProjectRequired": "Guests need exactly one project",
"err.inviteGuestProjectSingle": "Guests can only be scoped to one project",
```
Add only if the client renders the refusal (`tErr` → `err.${code}`, `src/core/i18n.js:247-251`); all 5 catalogues in the same commit (`test/i18n-core-features.test.mjs:236-260`, `test/error-codes.test.mjs:18-32`). Refusal-channel codes are not statically scanned by `error-codes.test`, so omitting it is valid if the refusal stays non-`err`-mapped.

## Shared Patterns

### Scoped refusal channel (never whole-PUT 403)
**Source:** `server.js:5527-5538` (`docFromClient` refusal logger `logInfo(\`doc write refused (${r.code || 'unknown'}) ...\`)`), `server.js:13646-13649` (`createRefusals`), `server.js:13766-13772` (`allRefused143` → `refused` in 200 body), precedent comment `server.js:2213-2220` and `2324-2328`.
**Apply to:** LOW-02 refusals and LOW-03 `fileNotOwned` refusals pushed from `mergeClientDoc` (they arrive in the PUT as `createRefusals` via the 6th arg `refusals` at `server.js:13667`).
```js
const allRefused143 = [...createRefusals, ...timeAck.refusals];
return json(res, 200, {
  revision: revision + 1,
  updatedAt: t,
  ...(allRefused143.length ? { refused: allRefused143 } : {}),
  ...(timeAck.changes.length ? { timeChanges: timeAck.changes } : {}),
});
```
Reminder: LOW-01 is a silent pin (matches the existing manager-field pins at `2350-2362`); no refusal needed unless planner/user decides otherwise (Assumption A5).

### `mergeList` + `reservedDependants` hold semantics
**Source:** `server.js:2069-2085` (`mergeList`), `server.js:2629-2634` (`reservedDependants`).
**Apply to:** any LOW-03 foreign file row hold (add `foreignFileIds.has(f?.id)` to `fileHidden`, line 2640). Never write a custom per-row filter in the merge — the reserved set keeps the stored row byte-identical at stored index.

### Validator single-source-of-truth
**Source:** `validateGuestInviteShape` (`server.js:7172-7178`), comment contract `7163-7171`, live call sites `14544`, `14590`, `14713`, `14948`.
**Apply to:** LOW-02. Do not duplicate the predicate or the refusal codes.

### `uploadOwnedBy` / workspace-tag helper
**Source:** `uid()` at `server.js:1309`, `sha256` at `1308`, `FILES_DIR` at `191`, unlink regex `13758`, restore blob regex `export/restore.js:52, 86`.
**Apply to:** `handleUpload` mint, `mergeClientDoc` foreign-file gate, `serveFileBinary` 404 check, PUT unlink guard. Zero DDL — do not edit `SCHEMA`/`SQLITE_SCHEMA`/backup tables.

### Server-derived attribution at the merge seam
**Source:** `mergeClientDoc` notif rewrite (`server.js:2657-2658` insertion), consumed by `queueNotifEmails` (`3084-3153`) and `sendPushFor` (`2980-3004`).
**Apply to:** MED-04. Both fan-out consumers and both write funnels (REST PUT + MCP `set_document`/`send_notification` riding `docFromClient`/`mergeClientDoc`) share this one rule. Reminder rows (`by: null`, appended by the reminder pass) bypass the merge and stay valid (Assumption A8).

### Test harness conventions
**Source:** `test/helpers/server.mjs` (`startServer`, `client`, `login`, `signup`, `withDb`, `ADMIN`), `test/mcp-residual-gates.test.mjs` header/N-4 rule (duplicate helpers per file), `test/upload.test.mjs:1-130`.
**Apply to:** `test/doc-put-merge-integrity.test.mjs` and every touched fixture. Real spawned server + real SQLite, no mocks; use `withDb` for pre-boot/post-write DB inspection; `node --test test/doc-put-merge-integrity.test.mjs` per-task, `npm test` + `npm run format:check` at the phase gate (RESEARCH Validation Architecture lines 536-562).

### Docs EN/FR lockstep
**Source:** `docs/wiki/{en,fr}/members-roles.md`, `docs/wiki/{en,fr}/notifications-inbox.md`, `test/wiki-i18n.test.mjs`, `test/wiki-structure.test.mjs`, `test/wiki-validation-134.test.mjs`.
**Apply to:** both wiki pairs in the same commit; do not touch `docs/DEPLOY.md` section numbering or MCP tool counts.

## No Analog Found

None. Every surface has a direct in-repo analog (same-file anchors for `server.js`; `test/mcp-residual-gates.test.mjs` template for the new suite; EN/FR pairs for docs; existing `err.inviteGuestProjectSingle` entries for the conditional locale key).

## Metadata

**Analog search scope:** repo root (`server.js`), `test/`, `test/helpers/`, `src/locales/`, `docs/wiki/{en,fr}/`, `export/` (read-cited from research), `.planning/phases/185-mcp-residual-gates/185-PATTERNS.md` (format template)
**Files scanned:** ~18 targeted sections via Read/grep (server.js 14 ranges; 1 new-suite template; 4 fixture suites; 1 helper; 2 wiki EN + 2 FR grep; 2 locale files)
**Pattern extraction date:** 2026-12-15
**Tracked-source verification:** `git ls-files --` confirmed all named analog paths tracked (`server.js`, `test/helpers/server.mjs`, `test/mcp-residual-gates.test.mjs`, `test/upload.test.mjs`, `test/privacy.test.mjs`, `test/push-server.test.mjs`, `test/notif-i18n.test.mjs`, `test/digest.test.mjs`, `test/email-outbox.test.mjs`, `test/invite-hierarchy.test.mjs`, `test/error-codes.test.mjs`, `test/i18n-core-features.test.mjs`, `src/locales/en.json`, `src/locales/fr.json`, `docs/wiki/{en,fr}/members-roles.md`, `docs/wiki/{en,fr}/notifications-inbox.md`). No mirror paths.
