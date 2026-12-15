# Phase 186: Doc-PUT + Merge Integrity - Research

**Researched:** 2026-12-15
**Domain:** Workspace document PUT funnel (`docFromClient` → `mergeClientDoc`) — notification attribution, project invite-toggle authorization, guest scope invariant, upload ownership binding
**Confidence:** HIGH (all findings validated against live `server.js` source read this session; audit line numbers are stale)

## Phase Requirements

| ID | Description | Research Support |
|----|-------------|------------------|
| MED-04 | `server.js:docFromClient.notif-attribution-forgery`: a client doc-PUT cannot forge notification attribution (sender/origin fields are server-derived, not client-trusted). `[CITED: .planning/REQUIREMENTS.md:19]` | Merge-seam attribution enforcement in `mergeClientDoc` notif section (before `newNotifs` diff at `server.js:13677`); coercing `n.by` to `membership.member_id` for new rows fixes push (`server.js:2999`) and email (`server.js:3128`) render paths; existing fixtures that forge `by` must be reworked (see Pitfalls). |
| LOW-01 | `server.js/mergeClientDoc/allowInviteGuests-docput-lead-bypass`: a doc-PUT cannot flip `allowInviteGuests` to bypass the lead gate. `[CITED: .planning/REQUIREMENTS.md:20]` | Add an admin-rank clamp beside the existing manager pin block (`server.js:2350-2362`), covering both `prev` and `!prev` projects; the dedicated PATCH route is already `admin`-gated (`server.js:14491`). |
| LOW-02 | `server.js/mergeClientDoc/guest-scope-docput-bypass`: a guest cannot widen its scope through a doc-PUT merge. `[CITED: .planning/REQUIREMENTS.md:21]` | Reuse `validateGuestInviteShape('viewer', scopes)` (`server.js:7172-7178`) inside the merge for transition-scoped violations on viewer members; hold the offending project change via the scoped refusal channel (never whole-PUT 403). |
| LOW-03 | `server.js/mergeClientDoc/data.files-foreign-file-id`: `data.files` merge rejects foreign file ids (uploads stay owned by their uploader's workspace). `[CITED: .planning/REQUIREMENTS.md:22]` | Bind new upload ids to their minting workspace at `handleUpload` (`server.js:15612`) with a workspace-hash prefix (zero DDL, no backup/restore table changes); enforce ownership at the doc merge (`server.js:2640-2641`), `serveFileBinary` (`server.js:15916-15922`), and the PUT unlink twin (`server.js:13757-13762`). |

*No CONTEXT.md exists for this phase (`.planning/phases/186-doc-put-merge-integrity/` is empty); constraints derive from ROADMAP Phase 186 and REQUIREMENTS.md SEC-07.*

## Summary

All four findings sit on the same write funnel: the client PUTs the whole workspace document, `docFromClient` calls `mergeClientDoc`, and the PUT handler then diffs `next.data.notifs` against `storedDoc` to derive `newNotifs` for email/push fan-out and unlinks removed file binaries after commit. The audit sketches are directionally right but partly stale: MED-04's suggested sketch (`notifs` keep only incoming ids or `read` rows) would destroy today's client-authored notification feature — every mention/assign/comment/update notification is generated client-side by `notifyMembers` and rides the doc PUT; only reminder rows are server-appended. The correct MED-04 fix is **server-derived attribution**, not disabling client notif authoring: new rows get `by` forced to the authenticated actor, immutable fields on existing rows are pinned, and invalid `to`/`type` rows are dropped. This also closes phase 188's MED-08 push sink for doc-PUT rows because both email (`server.js:3128`) and push (`server.js:2999`) resolve the sender display name from `n.by`.

LOW-01 and LOW-02 are merge-level authorization invariants that belong beside the existing pin/refusal machinery in `mergeClientDoc`: below-admin actors cannot change `allowInviteGuests` (the current pin block at `server.js:2350` skips a project lead because `canManageProject` returns true for leads, and skips `!prev` creation entirely); guest scope changes made through the doc channel must satisfy the same one-project validator already enforced on invite/project-member routes. Both must use the scoped `refusals` channel (200 response `refused[]`), consistent with the Phase 53/143 Pitfall-1 convention — never a whole-PUT 403.

LOW-03 is best solved without adding the audit sketch's `uploads` table. A new table touches `SCHEMA`, the `SQLITE_SCHEMA` mirror test, the 17-table `pgSchemaVariant` assertion, the 22-table backup export contract, and restore remapping — a large blast radius for an independent surface. Embedding a deterministic workspace tag in each newly minted upload id (`<sha256(wsId)>_<uuid>`) plus a legacy allowance for unprefixed ids gives ownership binding with zero DDL, zero revision bumps, and no changes to backup/restore shapes; foreign ids from a real upload are rejected at the merge and never served or unlinked by another workspace.

**Primary recommendation:** Implement all four as merge-seam guards in `mergeClientDoc`/`docFromClient` (with the upload-id binding in `handleUpload` and the two read/unlink sinks), add a new `test/doc-put-merge-integrity.test.mjs` with named RED-first cells (`Red-MED-04`, `Red-LOW-01..03`), rework the handful of existing tests that rely on forged/self-addressed doc-PUT notification fixtures, and update the EN/FR wiki pairs in lockstep.

## Architectural Responsibility Map

| Capability | Primary Tier | Secondary Tier | Rationale |
|------------|-------------|----------------|-----------|
| Notification attribution derivation (MED-04) | API / Backend (`mergeClientDoc` notif merge) | Fan-out consumers (`queueNotifEmails`, `sendPushFor`) | The merge is the single write chokepoint for REST and MCP doc writes; fan-out consumers trust stored rows. |
| `allowInviteGuests` authority (LOW-01) | API / Backend (`mergeClientDoc` project loop) | Dedicated PATCH route (already admin-gated) | The toggle is a project access field; the doc merge must not be a weaker door than the PATCH route. |
| Guest project-scope invariant (LOW-02) | API / Backend (`mergeClientDoc` project merge) | `validateGuestInviteShape` on invite/project-member routes | Every write path that changes guest scope must share the same validator. |
| Upload ownership binding (LOW-03) | API / Backend (upload mint + merge gate + file serve/unlink) | Filesystem (`FILES_DIR`) | The server mints upload ids; binding is encoded at mint time and checked on every consumer. |
| Notification fan-out (email/push) | API / Backend (post-commit) | SMTP / Web Push | Consumes `newNotifs` after the merged doc is canonical; no client logic changes. |
| Document read redaction | API / Backend (`docForClient` / `redactDoc`) | — | Read hygiene already drops notifs to non-members and hidden rows; unchanged. |

## Standard Stack

### Core
| Library / Tool | Version | Purpose | Why Standard |
|----------------|---------|---------|--------------|
| Node.js built-in `node:test` | Node v24.21.0 (runtime probe) | Integration test runner for the new regression suite | Project standard (`package.json` `test` script uses `node --test --test-concurrency=2 --test-timeout=120000 test/*.test.mjs`). |
| `node:sqlite` (`DatabaseSync`) | bundled with Node 24 | Backend under the `db` async facade | Default DB backend; `node -e require('node:sqlite')` probe returned `sqlite-ok`. |
| `node:crypto` (`randomUUID`, `createHash`) | bundled | Existing `uid()` + workspace-tag hash for upload ids | No new dependency; `uid()` is already `crypto.randomUUID()` (`server.js:1309`). |
| Prettier | repo devDependency | Formatting gate (`npm run format:check`) | CI-enforced; run on touched JS/MD. |

**Zero new packages.** No install step; no lockfile change.

## Package Legitimacy Audit

**N/A — zero external packages are installed or upgraded by this phase.** All work uses existing server modules (`node:crypto`, existing helpers) and the repository's existing `node:test` harness. `npx`/registry checks are not applicable.

## Architecture Patterns

### System Architecture Diagram (doc-PUT merge flow and enforcement points)

```
Client PUT /api/workspaces/:ws { revision, doc }
        │  (requireWorkspace 'member', sameOrigin, revision check)
        ▼
docFromClient(incoming, stored, ws, role, membership, refusals, timeAck)
        │
        ├─ mergeClientDoc(...)  ── [ENFORCEMENT: MED-04, LOW-01, LOW-02, LOW-03]
        │     ├─ normalizeProjects / normalizeAssigneesData / templates
        │     ├─ hiddenFor(stored, membership)         → hiddenProjects
        │     ├─ below-manager content gates (tasks/comments/files) → permDenied*
        │     ├─ projects = mergeList(stored, incoming, hiddenProjects)
        │     ├─ project loop: create refusal, lead-on-create, seedPrivate,
        │     │    pin manager fields (private/members/perms/lead/teams/allowInviteGuests)
        │     │    → LOW-01 clamp lives here (admin-rank pin, prev + !prev)
        │     │    → LOW-02 guest-scope transition check (post-merge scopes)
        │     ├─ files = mergeList(stored, incoming, fileHidden)  → LOW-03 gate
        │     ├─ notifs = mergeList(stored, incoming, notifHidden) → MED-04 rewrite/pin
        │     ├─ held deletes (time entries), prefs pin, assignee guard
        │     └─ returns next
        ├─ logo pin / members pin / self-tz / strip plan|sessions|tfa|notifPrefs / normalizeProjects
        └─ refusal logging (one INFO line per refusal)
        ▼
PUT handler (inside db.tx)
        ├─ storedFileIds / keptFileIds        → post-commit unlink loop [LOW-03 unlink guard]
        ├─ storedNotifIds → newNotifs diff    → queueNotifEmails (in tx), sendPushFor (post-commit)
        ├─ update workspaces (doc, revision+1), syncTaskFts, webhook enqueue
        └─ response 200 { revision, updatedAt, refused?, timeChanges? }
```

Separate upload/serve paths touched by LOW-03:
```
POST /w/:slug/files (handleUpload)  ── mints id = <wsTag>_<uuid>  → FILES_DIR/<id>
GET  /w/:slug/file/:id (serveFileBinary) ── record in stored doc + uploadOwnedBy(ws, id) → serve
```

### Pattern 1: The doc-PUT funnel and its three refusal channels

The merge is one function: `async function mergeClientDoc(incoming, stored, membership, wsId, refusals = [], timeAck = { changes: [], refusals: [] })` `[VERIFIED: server.js:2103]`. It runs inside the PUT's `db.tx` and returns the canonical `next` doc `[VERIFIED: server.js:13666-13667]`.

Three channels exist, and choosing the right one is the core design decision for this phase:

1. **Whole-PUT keyed 400/409** (throw a keyed error inside `mergeClientDoc`, mapped by the PUT catch) — used for structural invariants like `assigneeOutOfScope`, subtask cycles, time entry validation.
2. **200 with scoped `refused[]`** (`refusals.push({ code, project|task|file|... })`) — used for per-item holds (`projectCreateForbidden`, `projectPermDenied`, `timeEntryProjectArchived`). Precedent comment: *"the refusal is keyed and scoped per item (the D-51-15 shape) — the rest of the PUT still merges, never a whole-PUT 403 (Pitfall 1)"* `[VERIFIED: server.js:2215-2218]`. Response assembly:
   ```js
   const allRefused143 = [...createRefusals, ...timeAck.refusals];
   return json(res, 200, { revision: revision + 1, updatedAt: t, ...(allRefused143.length ? { refused: allRefused143 } : {}), ... });
   ```
   `[VERIFIED: server.js:13766-13767]` (rest of response object is `timeChanges` — follow the same 200 shape).
3. **Silent hold via reserved sets** — rows whose ids enter the reserved set passed to `mergeList` keep the stored row byte-identical and drop the incoming row.

Refusals are logged once each in `docFromClient`: `logInfo(\`doc write refused (${r.code || 'unknown'}) project "${r.project || '-'}" by ${membership?.member_id || 'unknown'} [${ws?.slug || 'ws'}]\`)` `[VERIFIED: server.js:5534]`.

### Pattern 2: `mergeList` reserved-set semantics

`mergeList(storedList, incomingList, reserved)` keeps incoming rows unless their id is in `reserved`; held ids are re-inserted from the stored list at their stored index `[VERIFIED: server.js:2069-2085, 2098-2100]`. Every merge site builds its reserved set with:

```js
const reservedDependants = (storedList, incomingList, isHidden) => {
  const ids = new Set();
  for (const row of storedList || []) if (row?.id && isHidden(row)) ids.add(row.id);
  for (const row of incomingList || []) if (row?.id && isHidden(row)) ids.add(row.id);
  return ids;
};
```
`[VERIFIED: server.js:2629-2634]`

Current dependant merges (exact):
```js
const fileHidden = f => hiddenProjects.has(f?.project) || reservedTasks.has(f?.task) || permDeniedFiles.has(f?.id);
nextData.files = mergeList(storedData.files, nextData.files, reservedDependants(storedData.files, nextData.files, fileHidden));
...
const notifHidden = n => hiddenProjects.has(n?.project) || reservedTasks.has(n?.task);
nextData.notifs = mergeList(storedData.notifs, nextData.notifs, reservedDependants(storedData.notifs, nextData.notifs, notifHidden));
```
`[VERIFIED: server.js:2640-2641, 2657-2658]`

**Consequence for LOW-03:** adding a foreign file id to a separate `foreignFileIds` (or reusing `permDeniedFiles`, declared at `server.js:2223` outside the `isBelowManager` block) and including it in `fileHidden` makes the merge drop/hold the foreign record for all actor tiers, including admins/owners. Add the ownership scan **outside** `if (isBelowManager)` so it applies to every actor.

### Pattern 3: Server-pinned fields vs. invalid-row holds (MED-04 design)

Today notifications are **client-authored**: `notifyMembers` in the browser store pushes rows (`mention`, `assign`, `comment`, `update`) into `data.notifs` and the doc PUT persists them; only reminder rows (`due_reminder`/`past_due`, `by: null`) are appended server-side by the reminder pass. Fan-out trusts stored rows:
- Email self-skip: `if (n.by === n.to) continue; // never email the author about their own action` `[VERIFIED: server.js:3085]`.
- Email sender display name: `const by = ['due_reminder', 'past_due'].includes(n.type) ? tFor(recipientLocale, 'notif.email.byReminders') : authority.get(n.by)?.name || profiles.get(n.by)?.name || 'Un membre';` `[VERIFIED: server.js:3126-3128]`, carried in outbox ctx `{ type: 'notif', to, workspace: wsName, by, task: taskTitle, snippet: n.snippet || '', kind: n.type, url, locale: recipientLocale }` `[VERIFIED: server.js:3148]`.
- Push self-skip: `if (!isTest && n.by === n.to) continue; // never push the author about their own action (D-11)` `[VERIFIED: server.js:2982]`; push title uses the same `authority.get(n.by)?.name || profiles.get(n.by)?.name || 'Un membre'` `[VERIFIED: server.js:2999]`.

**Recommended MED-04 enforcement** (in the notif section of `mergeClientDoc`, before `mergeList` at line 2658, so it runs before `newNotifs` is computed at `server.js:13676-13677`):

1. Determine `memberId = membership?.member_id || null` (`server.js:2194` already computes it).
2. For every incoming notif row with an id **not present** in `storedData.notifs` (new row):
   - Force `row.by = memberId` (server-derived sender). Client-supplied `by` is discarded. Never trust client-origin/attribution extras (ignore any unknown origin-like fields or overwrite `by` only; do not carry arbitrary fields beyond the known row shape if easy to pin).
   - Validate `row.to`: must be a non-empty string. Optional hygiene: require it be a known member id (stored/next member ids ∪ authority member ids); otherwise drop the row from the merge (do not insert into `nextData.notifs`) so no email/push can reference a non-member. `docForClient` already prunes notifs addressed to removed members on read (`server.js:3562-3565`) and `normalizeDoc` drops notifs without a string `to` (`server.js:1617`), so dropping invalid rows at write is consistent.
   - Do **not** restrict `type` to a client-only whitelist blindly: MCP `send_notification` authors `type: 'note'` rows and the server funnel itself guards email/push by `NOTIF_EMAIL_KIND[n.type]` / `PUSH_NOTIF_KIND[n.type]` (`server.js:3086-3087, 2983-2984`). If a type restriction is desired, allow server/MCP types too (or gate only fan-out kinds).
3. For every incoming notif row whose id **exists** in `storedData.notifs` (an update to an existing row):
   - Pin attribution/immutable fields from the stored row (`to`, `by`, `type`, `task`, `project`, `at`, `snippet`, `key`, `vars`, etc.); only accept the read-state toggle (`read`). This stops a member rewriting another member's stored notification body/sender while keeping "mark read/unread" working (client `myNotifs().forEach(x => (x.read = true))` at `src/actions/actions.js:3233`).
4. Do not break server-appended reminder rows: they never pass through the doc-PUT merge (reminder pass mutates the doc directly), and their `by: null` remains untouched.
5. Scope note: keep the rewrite inside `mergeClientDoc` (not only in `sendPushFor`) so both REST and MCP funnels and both fan-out consumers share one rule. Cross-reference phase 188 (MED-08 push sender spoof) — this merge-level attribution closes the doc-PUT source of spoofed push sender names; phase 188 remains responsible for any push-route/push-time hardening (`MED-07`, `LOW-05..08`).

### Pattern 4: Admin-only field clamp inside the project loop (LOW-01 design)

Existing pin block (verbatim):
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
`[VERIFIED: server.js:2350-2362]`

Why this is insufficient: `canManageProject(p, memberId, role)` returns true for a plain-member project lead (`p?.lead === memberId`), so a lead skips the pin block and can flip `allowInviteGuests`; and a member creating a new project (`!prev`) has no pin block at all, so a member-created project can arrive with `allowInviteGuests: true` straight through the funnel. `isWorkspaceManager` is `ROLE_RANK[role] >= ROLE_RANK.admin` `[VERIFIED: server.js:2202]`, and `const ROLE_RANK = { viewer: 1, member: 2, admin: 3, owner: 4 };` `[VERIFIED: server.js:408]`.

**Recommended LOW-01 fix** — add an explicit admin-rank clamp beside the existing block inside the project loop (line 2350-2376), applying to every project row:
```js
// [Phase 186 LOW-01] allowInviteGuests is admin/owner-owned: a plain-member
// lead or creator cannot flip it through the doc PUT. Absent = OFF.
if (!isWorkspaceManager) {
  if (prev) p.allowInviteGuests = prev.allowInviteGuests;
  else delete p.allowInviteGuests;
}
```
- For `prev`: preserves stored `true/false/undefined` (pin, never strip — a client snapshot omitting the key must not erase a legitimate admin flip).
- For `!prev`: deleting the key keeps the "default OFF everywhere" contract (`test/invite-hierarchy.test.mjs:193` asserts `allowInviteGuests === undefined` on creation) and means a plain-member creator can never mint a toggle-ON project; an admin/owner creator still passes through unchanged.
- Optionally push a scoped refusal `{ code: 'allowInviteGuestsRequired'? }` — do **not** reuse an unrelated code; the existing manager-field pins are silent clamps, and no refusal code is required by the success criteria. If a refusal is added, use a new refusal code (refusal codes are not statically scanned by `test/error-codes.test.mjs`; only `fail()`/`httpError()` codes are) or add locale keys in all five catalogues (`src/locales/{en,fr,de,es,nl}.json`) if the client needs `err.<code>` copy.

### Pattern 5: Guest scope invariant via transition-scoped validation (LOW-02 design)

The shared validator (verbatim):
```js
function validateGuestInviteShape(role, projects) {
  if (role !== 'viewer') return null;
  const list = (Array.isArray(projects) ? projects : []).filter(Boolean);
  if (list.length === 0) return { code: 'inviteGuestProjectRequired', message: 'Guests need exactly one project' };
  if (list.length > 1) return { code: 'inviteGuestProjectSingle', message: 'Guests can only be scoped to one project' };
  return null;
}
```
`[VERIFIED: server.js:7172-7178]`

Its comment claims: *"Applied on every write path that can change a guest's project scope: the invite create route (...), the project-membership add/remove routes, and the accept path (defensive belt-and-braces). Never clamp, never auto-downgrade (D-06): the server refuses, the client disables+hints."* `[VERIFIED: server.js:7166-7171]`. The doc-PUT merge is the missing write path. Live route call sites: `server.js:14544` (project member add), `14590` (project member remove), `14713` (invite create), `14948` (accept).

**Recommended LOW-02 enforcement** (inside `mergeClientDoc`, after `nextData.projects = mergeList(...)` at `server.js:2318` and after the project loop's lead/pin mutations, or in a dedicated pass immediately after the loop):

1. Identify viewer (guest) member ids: DB membership rows with role `'viewer'` (authority for account-backed members; `select member_id, role from memberships where workspace_id = ?`) union any doc-only member profiles whose stored role label is `'Guest'`/`'viewer'` (`ROLE_LABEL.viewer === 'Guest'` `[VERIFIED: server.js:409]`).
2. Compute each viewer's project-scope sets from stored projects (`storedData.projects`) and from the post-merge `nextData.projects`.
3. **Transition-scoped**: only act when a viewer's membership set in `nextData.projects` **differs** from its stored set (adding a second project, removing the only project, or a new project carrying a viewer id). This deliberately avoids rejecting unrelated PUTs in legacy fixtures where a viewer already holds two projects created by direct DB edit — e.g. `test/invite-hierarchy.test.mjs:159-173` (`INV-04`) seeds `m_guest` into two projects via `editStoredDoc` and asserts multi-project read works.
4. On a violation of `validateGuestInviteShape('viewer', nextScopes)`:
   - Revert only the changed project-row `members` arrays that caused the violation back to `prev.members` (for new project rows, drop the project or strip the viewer id); for a project-deletion attempt that would zero a guest's scope, hold the project delete by re-inserting the stored project verbatim (mirror the held-delete pattern at `server.js:2386-2404` for time entries).
   - Push a scoped refusal `{ code: shape.code, project: p.id }` for each offending project (`inviteGuestProjectRequired` / `inviteGuestProjectSingle` — both keys already exist in en/fr catalogues: `err.inviteGuestProjectRequired` / `err.inviteGuestProjectSingle`). Never whole-PUT 403 (Pitfall 1).
   - Never clamp scope membership and never auto-downgrade role (D-06 contract in the validator comment).
5. Applies to every actor tier including admin/owner — the dedicated route validator applies to all inviter/editor tiers too (comment `14436` region and call site `14713` sits before tier branching).

> Implementation caution: `mergeClientDoc` is `async` and already queries `teamsOfMember` (`server.js:2225`), so a membership query fits. Do not assume the client doc's `members[].role` is authoritative for account-backed profiles — `syncProfiles` overwrites it with `ROLE_LABEL[row.role]` on read (`server.js:5754-5770`); the `memberships` table is the authority.

### Pattern 6: Upload ownership binding without DDL (LOW-03 design)

Current upload mint (`handleUpload`):
```js
const id = uid();
await uploadBinary(req, path.join(FILES_DIR, id));
json(res, 200, { id }); // metadata record flows through the existing doc channel
```
`[VERIFIED: server.js:15610-15614]` — no workspace binding is recorded. `FILES_DIR = path.join(DATA_DIR, 'files')` `[VERIFIED: server.js:191]`. The serve path checks only that the stored doc contains a record:
```js
const ctx = await requireWorkspace(req, res, slug, 'viewer');
...
record = Array.isArray(data?.files) ? data.files.find(f => f?.id === id) : null;
...
if (!record || path.dirname(file) !== FILES_DIR) return fail(res, 404, 'fileNotFound', 'File not found');
```
`[VERIFIED: server.js:15906, 15916, 15922]`. The PUT unlink loop unlinks any removed stored id matching `^[A-Za-z0-9_-]+$`:
```js
for (const fileId of storedFileIds) {
  if (keptFileIds.has(fileId) || !/^[A-Za-z0-9_-]+$/.test(fileId)) continue;
  fs.unlink(path.join(FILES_DIR, fileId), err => { ... });
}
```
`[VERIFIED: server.js:13757-13761]`.

**Why not the audit sketch's `uploads` table:** adding DDL touches:
- `server.js` `SCHEMA` and the verbatim mirror `db-adapter.mjs` `SQLITE_SCHEMA` — pinned equal by `test/db-adapter.test.mjs:244-252` (`SQLITE_SCHEMA mirror stays identical to server.js SCHEMA modulo comments/whitespace`).
- `test/db-adapter.test.mjs:275`: `pgSchemaVariant: all 17 tables...` — a literal table count assertion.
- Backup/restore table classification: `DATA_TABLES = ['workspaces', 'memberships', 'team_members', 'invites']` and the 22-table instance contract (`export/backup.js:110-131`; `test/backup-export.test.mjs:238-256, 744` pins scoped tables = 4 and instance archive = 22; `export/restore.js:617` consumes a frozen table set).
- Restore remaps flat file blobs `files/<[A-Za-z0-9_-]{1,64}>` (`export/restore.js:52, 86`) and remaps `files[].id` on import-as-new — a ledger table would need new remap/overwrite/import handling and tests.

**Recommended zero-DDL binding (id prefix):**
```js
// helper near uid()
const uploadTag = wsId => crypto.createHash('sha256').update(String(wsId)).digest('hex').slice(0, 16);
const UPLOAD_ID_RE = /^([0-9a-f]{16})_[0-9a-f-]{36}$/;
// legacy / test / restored bare ids do not match → unbound-but-allowed
function uploadOwnedBy(wsId, id) {
  if (typeof id !== 'string') return false;
  const m = UPLOAD_ID_RE.exec(id);
  if (!m) return true;
  return m[1] === uploadTag(wsId);
}
// handleUpload
const id = `${uploadTag(ctx.ws.id)}_${uid()}`;
```
- Length: 16 + 1 + 36 = 53 chars, within the 64-char regex of `export/restore.js:86` (`FILE_ENTRY_RE`), the unlink regex `/^[A-Za-z0-9_-]+$/` (`server.js:13758`), and `restore.js` `blobRowShape` (`files/<id>` `[A-Za-z0-9_-]{1,64}`). Check `id` characters: lowercase hex + `_` + uuid hyphens — all permitted.
- Enforcement points:
  1. **`mergeClientDoc` file gate (all actors):** before/outside `if (isBelowManager)`, scan incoming `nextData.files` rows; for any row with an id where `!uploadOwnedBy(wsId, f.id)`, add the id to `foreignFileIds` (declared alongside `permDeniedFiles` at `server.js:2221-2223`) and push a scoped refusal (e.g. `{ code: 'fileNotOwned', file: f.id }` — add locale key if client renders it; refusal codes are not in the static `error-codes.test` scan, but the repo keeps all five catalogues in lockstep). Include `foreignFileIds.has(f?.id)` in `fileHidden` (`server.js:2640`) so `mergeList` drops/holds the foreign record.
  2. **`serveFileBinary`:** reject with the same `404 fileNotFound` when `!uploadOwnedBy(ctx.ws.id, id)` (no existence oracle; same body as unknown/hidden — test `test/privacy.test.mjs:540` pins hidden ≡ nonexistent). This defends against pre-fix records that already leaked into another workspace's doc.
  3. **PUT unlink twin:** add `if (!uploadOwnedBy(row.id, fileId)) continue;` beside the existing regex guard at `server.js:13758` so a workspace can never unlink another workspace's binary even if its stored doc somehow lists the id.
- Existing fixtures and tests: synthetic ids like `f_png1`, `f_evil`, `f_drop` (`test/upload.test.mjs` `plantFile`, `test/privacy.test.mjs:316`) do not match `UPLOAD_ID_RE`, so they remain allowed as legacy ids — **existing suites stay green without fixture edits**. Real-upload tests use `handleUpload`, which mints prefixed ids; cross-workspace rejection tests must upload for real in workspace A then doc-PUT the returned id into workspace B (do not use a synthetic id for the negative cell — legacy allowance would accept it).
- Backup/restore: imported/restored bare ids are legacy-allowed; prefixed ids used in overwrite restore keep their prefix (same workspace id); import-as-new remaps ids to bare `uid()` (`export/restore.js:550-560` region) and still reads/serves via the legacy allowance. No backup/restore code or tests need changes.
- Tradeoff documented in Assumptions: legacy ids (pre-upgrade, restored-as-new, synthetic test fixtures) remain unbound. A stricter future change could migrate or subclass these, but it requires touching restore and many fixtures; out of scope for this independent security phase.

### Anti-Patterns to Avoid

- **Whole-PUT 403 for a single forged field:** breaks unrelated concurrent edits (Pitfall-1 comments at `server.js:2216-2218, 2324-2328, 13646-13648`). Use scoped refusals + held rows.
- **Adopting the audit MED-04 sketch (`notifs` keep only incoming ids or `read` rows):** would delete every legitimate client-authored mention/assign/comment/update notification and break `test/notif-i18n`, `test/email-outbox`, `test/digest`, `test/push-server`, `test/browser-push`.
- **Restricting notif `type` to email/push sendable kinds only:** drops MCP `'note'` rows and `'update'` in-app rows; fan-out maps already gate kinds.
- **Adding the `uploads` DDL table without budgeting schema/backup/restore updates:** high blast radius, breaks pinned table-count tests.
- **Using a synthetic id (e.g. `f_evil`) for the LOW-03 negative regression cell under the prefix design:** legacy allowance would accept it; the cell must use a real upload from another workspace.
- **Declaring only the actor's memberId as the guest-scope check subject:** LOW-02 must catch any viewer member id mutated by the PUT, including admin-driven changes.
- **Changing `allowInviteGuests` only inside the existing `prev && !canManageProject` block:** misses member-created projects (`!prev`) and plain-member leads (who pass `canManageProject`).

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Holding rejected rows while merging collections | New merge algorithm or rejection branch | `mergeList(storedList, incomingList, reserved)` + `reservedDependants` (`server.js:2069-2101, 2629-2634`) | Preserves stored rows byte-identical at stored index and keeps unrelated incoming rows; field-tested across all dependant collections. |
| Guest one-project invariant | A second validation predicate | `validateGuestInviteShape('viewer', projects)` (`server.js:7172-7178`) | Single source of truth with the same refusal codes and messages as the dedicated routes (T-53-05). |
| Scoped refusals to the client | New response shape or throwing 400s | `refusals.push({ code, project|file|... })` + `allRefused143` response assembly (`server.js:13648-13652, 13766-13767`) | Pitfall-1 convention; client and tests already consume `refused[]` on 200. |
| Upload id generation | `crypto.randomUUID()` call duplicated or custom filename sanitizer | Existing `uid()` helper (`server.js:1309`) composed with a workspace hash in `handleUpload` (`server.js:15612`) | `uid()` is the repo's canonical id; prefix stays inside the allowed `[A-Za-z0-9_-]{1,64}` contract for restore/unlink. |
| Test harness | bespoke server boot/SQL | `startServer`, `signup`, `login`, `client`, `withDb`, `inviteToken` from `test/helpers/server.mjs` | Every server-suite uses these; real server + real SQLite, no mocks. |
| Locale keys (only if a new refusal code is surfaced) | Hand-edit one catalogue | Add key to all five `src/locales/{en,fr,de,es,nl}.json` in the same commit | `test/i18n-core-features.test.mjs` and `test/error-codes.test.mjs` pin catalogue parity (en/fr statically scanned for `fail()`/`httpError()` codes; all 5 catalogues parity-checked). |

## Common Pitfalls

### Pitfall 1: Returning a whole-PUT 403/400 for a single forged field
**What goes wrong:** Rejecting the whole document when one project flag or notif row is invalid breaks unrelated concurrent edits from the same client snapshot and violates the established scoped-refusal contract.
**Why it happens:** The merge is one transaction for the whole document; throwing inside `mergeClientDoc` fails the PUT (except for the keyed catches that map to 400s).
**How to avoid:** Hold the offending record with a reserved set + push a scoped refusal object; return 200 with `refused[]` (Pattern 1). Precedent comments: *"the rest of the PUT still merges, never a whole-PUT 403 (Pitfall 1)"* `[VERIFIED: server.js:2216-2218]`.
**Warning signs:** New tests expecting HTTP 400/403 for LOW-01/LOW-02/LOW-03 doc-PUT attempts, or refusals array empty while the stored doc was silently clamped/rejected.

### Pitfall 2: MED-04 coercion invalidates existing notification test fixtures that forged `by`
**What goes wrong:** Several existing integration tests rely on the very forgery MED-04 eliminates — an owner/admin session doc-PUTs a notification row whose `by` names another member, often addressed to the actor themselves (the forged `by` was what defeated the fan-out self-skip `n.by === n.to`). Once `by` is forced to the authenticated actor, these fixtures either self-skip (no email/push) or change the rendered sender name.
**Why it happens:** Server-side attribution did not exist; fixtures simulated a second author with a fake `by` instead of a second session.
**How to avoid:** Budget a fixture-update task alongside the fix and verify each suite:
- `test/push-server.test.mjs`: `await putNotif(fx, mention('n-f1', fx.mA.member_id, 'mB', 't1'));` `[VERIFIED: test/push-server.test.mjs:314]` and `assert.equal(s.payload.title, 'Bob mentioned you', 'D-16: sender display name + action (EN default)');` `[VERIFIED: test/push-server.test.mjs:318]` — actor is `fx.mA.member_id` (the owner) and recipient is also `mA`; coercion makes `by === to` → self-skip, zero sends. Rework the suite so the sender is a real second member session (account + membership) and the title asserts that real sender's name, or invert recipient/actor with a second account.
- `test/notif-i18n.test.mjs` SC-1: `mention('n-en-1', ownerMemberId, frMemberId)` is PUT by the **owner** session (actor `ownerMemberId`, recipient `ownerMemberId`, forged sender `frMemberId`); coercion yields `by === to` → `queueNotifEmails` `continue` `[VERIFIED: server.js:3085]`, so the EN email never sends and `waitFor(smtp, 2, 'fr/en pair')` fails. Use two authenticated senders or swap the recipient.
- `test/digest.test.mjs` SC-3: `by: 'm-doc', // doc-only author — differs from \`to\`, so the self-skip never drops it` `[VERIFIED: test/digest.test.mjs:435]` with the PUT made by the owner (`owners.get(server.base).c`) to the owner's own `memberId`; coercion makes `by === to` → mention/assign emails suppressed → `waitFor(smtp, 2, 'mention + assign emails')` fails. Re-author the rows through a second actor or address another member.
- `test/email-outbox.test.mjs` first e2e: doc row `{ id: 'n-e2e-1', type: 'mention', to: memberId, by: 'doc-by', ... }` `[VERIFIED: test/email-outbox.test.mjs:145-149]` is PUT by `owner` where `memberId` is the owner's own membership `member_id`; coercion yields self-skip and no `email_outbox` claim row (`select * from email_outbox where dedup_key = 'notif:n-e2e-1'` returns 0) → test fails. Use a second recipient member or second sender session.
- Check remaining suites via `grep -n "notifs" test/*.test.mjs` after the fix (`test/browser-push.test.mjs` is client-side store only; `test/mcp.test.mjs` uses MCP `send_notification` which already forces honest `by` server-side).
**Warning signs:** Running the touched suites after MED-04 yields failures only in notification fan-out suites; do not weaken the server rule to satisfy a fixture — update the fixture and leave an `INTENTIONAL CONTRACT UPDATE` comment (phase 185 precedent).

### Pitfall 3: Following the audit MED-04 sketch literally destroys the notification feature
**What goes wrong:** The audit's intended-behavior sketch allows either "notification rows are server-generated only" or funnel validation of authorship. The first branch (e.g. `next.data.notifs = stored.filter(n => incomingIds.has(n.id) || n?.read)`) is incompatible with today's architecture: mention/assign/comment/update rows are authored client-side by `notifyMembers` (`src/core/store.js:538-590`) and ride the doc PUT; only reminders are server-appended.
**How to avoid:** Use server-derived attribution coercion + pinning (Pattern 3), not row suppression. Client notifications keep working with honest sender identity.

### Pitfall 4: Adding an `uploads` table breaks pinned schema/backup/restore contracts
**What goes wrong:** The audit sketch's `uploads(id, workspace_id)` table requires editing `server.js SCHEMA`, `db-adapter.mjs SQLITE_SCHEMA`, the `17 tables` assertion in `test/db-adapter.test.mjs:275`, backup `TABLES` classification (`export/backup.js:110-131`), the 4-table scoped / 22-table instance pins (`test/backup-export.test.mjs:238-256, 744`), and restore remap/overwrite paths.
**How to avoid:** Use the zero-DDL id-prefix binding in Pattern 6 (or, if the user insists on a table, budget all those changes as its own plan). Do not leave the schema mirror or backup counts unaddressed.

### Pitfall 5: LOW-03 regression cell uses a synthetic id and passes pre-fix/post-fix vacuously
**What goes wrong:** With the prefix design, unprefixed ids are legacy-allowed, so a test that pushes `{ id: 'f_evil', ... }` into another workspace's doc would still be accepted — or if the planner writes the cell without a real upload, it never exercises the ownership check.
**Why it happens:** Existing suites plant binaries directly (`test/upload.test.mjs` `plantFile`, `test/privacy.test.mjs:316`).
**How to avoid:** The negative cell must upload through the real route in workspace A (`POST /w/A/files`, capture `{ id }`), then doc-PUT a record carrying that id as workspace B (same server, two workspaces share `FILES_DIR`) and assert the record is absent/refused and A's binary survives. Keep synthetic-id tests as legacy compatibility checks rather than ownership proofs.

### Pitfall 6: LOW-02 validation rejects legacy/fixture states unrelated to this PUT
**What goes wrong:** Validating every viewer's absolute scope on every PUT would fail ordinary writes in fixtures where a viewer already holds two projects (direct-DB seeding, e.g. `INV-04` at `test/invite-hierarchy.test.mjs:159-173`: *"one viewer account holds membership in two private projects simultaneously"*).
**How to avoid:** Transition-scoped validation (Pattern 5 step 3): only enforce when the viewer's project-membership set changes because of this PUT, and revert only the offending changed rows.

### Pitfall 7: Notification rewrite happens after `newNotifs` is computed
**What goes wrong:** If attribution coercion or invalid-row dropping is placed after the diff at `server.js:13677`, the original forged row still fans out to email/push.
**How to avoid:** Do the rewrite inside `mergeClientDoc` (before return) or at latest inside `docFromClient` before it returns; the diff uses `next.data.notifs` after `docFromClient` returns `[VERIFIED: server.js:13667, 13676-13677]`.

### Pitfall 8: Over-restricting notification `type` breaks MCP `note` rows
**What goes wrong:** A strict whitelist of `['mention','assign','comment','update']` at the merge would drop MCP `send_notification` rows typed `'note'` (tested at `test/mcp.test.mjs:2005, 2037`) and any future in-app-only kind.
**How to avoid:** Keep the email/push kind gates (`NOTIF_EMAIL_KIND` / `PUSH_NOTIF_KIND` at `server.js:3086-3087, 2983-2984`) as the fan-out gate; at the merge enforce attribution (`by`) and recipient validity (`to`), not a narrow type whitelist.

### Pitfall 9: Refusal code/locale drift
**What goes wrong:** Adding `fail(res, ..., 'newCode')` requires `err.newCode` in en/fr (`test/error-codes.test.mjs`) and all five catalogues (`test/i18n-core-features.test.mjs`); refusal-channel codes are not statically scanned but are still rendered by the client error toast if surfaced.
**How to avoid:** Prefer existing codes (`inviteGuestProjectSingle`, `inviteGuestProjectRequired`) where semantics match; if adding `fileNotOwned`/similar, add `err.<code>` to all 5 catalogues in the same commit or keep the refusal code non-`err`-mapped and documented. Note `err.projectPermDenied` is absent from locales and refusal codes still pass the static scan — do not assume all refusal codes need entries, but keep client behavior tested.

## Code Examples

Verified insertion anchors (quotes verbatim from live source; proposed code is design guidance, not shipped):

### MED-04 — notif merge anchor (`server.js:2657-2658`)
```js
const notifHidden = n => hiddenProjects.has(n?.project) || reservedTasks.has(n?.task);
nextData.notifs = mergeList(storedData.notifs, nextData.notifs, reservedDependants(storedData.notifs, nextData.notifs, notifHidden));
```
Proposed rewrite immediately before the `mergeList` call:
```js
// [Phase 186 MED-04] Server-derived attribution: new doc-PUT notif rows get
// the authenticated actor as sender; existing rows keep stored attribution
// and accept only the read-state toggle.
const storedNotifById = new Map((storedData.notifs || []).map(n => [n?.id, n]).filter(([id]) => id));
const memberIds = new Set([
  ...(Array.isArray(stored?.data?.members) ? stored.data.members : []).map(m => m?.id),
  ...(Array.isArray(nextData.members) ? nextData.members : []).map(m => m?.id),
].filter(Boolean));
if (Array.isArray(nextData.notifs)) {
  nextData.notifs = nextData.notifs
    .filter(n => n && typeof n.id === 'string' && n.id)
    .map(n => {
      const prev = storedNotifById.get(n.id);
      if (prev) {
        // Existing row: pin attribution/content, allow only read-state updates.
        return { ...prev, read: n.read === true };
      }
      // New row: sender is the authenticated actor, never the client value.
      if (!memberIds.has(n.to)) return null; // drop unaddressable rows
      return { ...n, by: memberId };
    })
    .filter(Boolean);
}
```
*(Note: if server/MCP rows need extra mutable fields, extend the pinned object deliberately; keep `read` toggle as the only client-writable field.)*

### LOW-01 — project loop anchor (`server.js:2338-2362`)
Existing lead-on-create:
```js
if (!prev && !isWorkspaceManager && memberId) {
  p.lead = memberId;
  if (!Array.isArray(p.members)) p.members = [];
  if (!p.members.includes(memberId)) p.members.push(memberId);
}
```
`[VERIFIED: server.js:2338-2342]`

Existing manager pin block `[VERIFIED: server.js:2350-2362]` (quoted in Pattern 4). Add after it inside the same loop:
```js
// [Phase 186 LOW-01] allowInviteGuests is admin/owner-owned; a plain-member
// lead or creator can never flip it through the doc PUT. Absent = OFF.
if (!isWorkspaceManager) {
  if (prev) p.allowInviteGuests = prev.allowInviteGuests;
  else delete p.allowInviteGuests;
}
```

### LOW-02 — post-project-merge anchor (`server.js:2318` + loop `2321-2376`)
```js
nextData.projects = mergeList(storedData.projects, nextData.projects, hiddenProjects);
```
`[VERIFIED: server.js:2318]`

Proposed pass after the loop (before held-delete scan at `2386`):
```js
// [Phase 186 LOW-02] Guest scope invariant on the doc-PUT channel.
// Transition-scoped: only viewers whose project membership changed are checked.
const viewerRows = wsId ? await db.all("select member_id, role from memberships where workspace_id = ? and role = 'viewer'", [wsId]) : [];
const viewerIds = new Set(viewerRows.map(r => r.member_id).filter(Boolean));
for (const m of stored?.data?.members || []) {
  if (m?.id && (m.role === 'Guest' || m.role === 'viewer')) viewerIds.add(m.id);
}
const scopeOf = list => {
  const m = new Map();
  for (const p of Array.isArray(list) ? list : []) {
    for (const mid of Array.isArray(p?.members) ? p.members : []) {
      if (!viewerIds.has(mid)) continue;
      if (!m.has(mid)) m.set(mid, new Set());
      m.get(mid).add(p.id);
    }
  }
  return m;
};
const storedScopes = scopeOf(storedData.projects);
const nextScopes = scopeOf(nextData.projects);
const storedProjectsById = new Map((storedData.projects || []).map(p => [p?.id, p]));
for (const [mid, after] of nextScopes) {
  const before = storedScopes.get(mid) || new Set();
  const same = before.size === after.size && [...before].every(id => after.has(id));
  if (same) continue;
  const shape = validateGuestInviteShape('viewer', [...after]);
  if (!shape) continue;
  // Revert the changed project membership rows that affect this guest.
  // (Compare each project's incoming members against stored prev.members;
  // restore prev.members or drop/reject new project rows for offending ids,
  // and hold stored project deletes that zero the guest's scope.)
  ...
  refusals.push({ code: shape.code, project: /* offending p.id */ });
}
```
Server has no plan-time exact implementation for the revert loop; planner/executor should mirror the held-delete pattern (`server.js:2386-2404`) and cap refusals per offending project. `validateGuestInviteShape` quote in Pattern 5.

### LOW-03 — upload mint / merge / serve / unlink anchors
- Mint: `const id = uid(); await uploadBinary(req, path.join(FILES_DIR, id)); json(res, 200, { id });` `[VERIFIED: server.js:15612-15614]` → compose workspace tag into `id`.
- Merge gate anchor: `const fileHidden = f => hiddenProjects.has(f?.project) || reservedTasks.has(f?.task) || permDeniedFiles.has(f?.id);` `[VERIFIED: server.js:2640]` → add `|| foreignFileIds.has(f?.id)` and populate `foreignFileIds` for all actors before the `isBelowManager` block.
- Serve check anchor: `if (!record || path.dirname(file) !== FILES_DIR) return fail(res, 404, 'fileNotFound', 'File not found');` `[VERIFIED: server.js:15922]` → add `|| !uploadOwnedBy(ctx.ws.id, id)`.
- Unlink guard anchor: `if (keptFileIds.has(fileId) || !/^[A-Za-z0-9_-]+$/.test(fileId)) continue;` `[VERIFIED: server.js:13758]` → add `|| !uploadOwnedBy(row.id, fileId)` (row is in scope in the post-commit block).

### Test-cell skeleton (new `test/doc-put-merge-integrity.test.mjs`, red-first)
```js
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { startServer, signup, login, client, withDb } from './helpers/server.mjs';

// Red-MED-04: member B PUTs a notif with by: victimMemberId addressed to a third member;
// stored row.by must equal B's member_id (pre-fix: forged victim id → red).
// Also: existing stored notif row altered by PUT keeps by/snippet; only `read` flips.
// Red-LOW-01: plain member who leads project p1 PUTs allowInviteGuests:true → unchanged;
// plain member creates p2 with allowInviteGuests:true → stored undefined;
// admin PATCH /projects/p1 { allowInviteGuests: true } still 200 (control).
// Red-LOW-02: viewer guest already in p1; admin PUT adds guest to p2 (~ or removes from p1) →
// 200 with refused code inviteGuestProjectSingle/Required, stored p1/p2 unchanged.
// Red-LOW-03: wsA POST /w/a/files → id; wsB owner PUT doc.data.files.push({ id, project, name })
// → 200 refused { code:'fileNotOwned', file:id }, stored wsB doc lacks record,
// GET /w/b/file/<id> 404, wsA binary still present; upload + doc-PUT + remove in wsA unlinks (UPLOAD-05 control).
```

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| Audit sketch: notifications server-generated only (suppress doc-PUT rows) | Coercive server-derived `by` + pinned existing-row fields at the merge, preserving client-authored notification feature | Phase 186 (this phase) | Fixes attribution without breaking mention/assign/comment/update rows. |
| `uploads` DDL table sketch | Workspace-tag prefix on upload ids + legacy allowance, zero DDL | Phase 186 (this phase) | Ownership binding without SCHEMA/mirror/backup/restore churn. |
| Guest scope enforced only on invite/project-member routes | Same validator also enforced at the doc-PUT merge (transition-scoped) | Phase 186 (this phase) | Closes the ordinary client save channel (`shareAdd`/UI doc sync). |
| `allowInviteGuests` manager pin (`canManageProject`) | Admin-rank pin for `prev` and `!prev` | Phase 186 (this phase) | Plain-member leads/creators cannot toggle guest invites. |

## Assumptions Log

| # | Claim | Section | Risk if Wrong |
|---|-------|---------|---------------|
| A1 | MED-04 uses **coercion** of `n.by` to the authenticated actor (not refusal/drop of mismatched `by`), so legitimate clients and tests that send `by: actor` keep working and older mismatched fixtures are adapted. | Pattern 3 / Pitfall 2 | If the owner prefers refusal of mismatched `by`, existing mismatch fixtures drop instead of being re-authored, and clients that send stale `by` get rows refused; confirm with user if ambiguous. |
| A2 | LOW-03 allows unprefixed/legacy ids (pre-upgrade uploads, restored/imported bare ids, synthetic test fixtures) as unbound-but-accepted; new uploads are bound via `<sha256(wsId)[0..16]>_<uuid>`. | Pattern 6 / Pitfall 5 | If the owner demands strict fail-closed (no legacy exemption), restore import/overwrite remapping and many file fixtures need migration, and backup/restore tests may fail until updated. |
| A3 | LOW-03 ownership encoding via id prefix is preferred over the audit sketch's `uploads` table. | Pattern 6 / Pitfall 4 | If a DB ledger is required (e.g. for auditability or strict legacy handling), budget the full SCHEMA + `db-adapter.mjs` mirror + backup/restore table/remap changes (likely a separate plan). |
| A4 | LOW-02 enforces only **changed** guest scopes (transition-scoped), preserving legacy direct-DB multi-project viewer fixtures (e.g. `INV-04`). | Pattern 5 / Pitfall 6 | If strict absolute scope on every PUT is required, `test/invite-hierarchy.test.mjs` INV-04 and any fixture with a multi-project viewer must be redesigned/fixed. |
| A5 | LOW-01 clamps silently (pin) rather than pushing a refusal; LOW-03 may push a scoped refusal code `fileNotOwned` but locale additions are only needed if the client renders it. | Pattern 4/6, Pitfall 9 | If tests or UX require a refusal signal for LOW-01, add a refusal code and locale entries in all 5 catalogues; if `fileNotOwned` is surfaced, add `err.fileNotOwned`. |
| A6 | Docs lockstep touches `docs/wiki/en|fr/members-roles.md` (guest one-project scope on every write path incl. document sync; `allowInviteGuests` admin/owner-only) and `docs/wiki/en|fr/notifications-inbox.md` (server-derived sender attribution), with no DEPLOY.md change needed; wiki tests enforce EN/FR parity. | Summary / Open Questions | If the project expects DEPLOY.md operational-limits notes for every security phase, add a short section and check `docs/DEPLOY.md` section-numbering tests (`test/wiki-validation-134.test.mjs:289`). |
| A7 | Existing suites that forge `by` (`push-server`, `notif-i18n`, `digest` SC-3, `email-outbox` e2e) may be updated as intentional contract updates rather than treated as regressions. | Pitfall 2 | If those tests are considered frozen contract, MED-04 cannot be implemented as specified without conflicts; raise to user. |
| A8 | MCP `send_notification` (`type: 'note'`, honest `by` via T-126-06) and server reminder rows (`by: null`) are out of MED-04's coercion scope and remain valid. | Pattern 3 / Pitfall 8 | If MCP or reminder paths route through the same merge and get coerced, sender fields could change (`note` by owner is already honest; reminder rows bypass doc-PUT) — verify tests `test/mcp.test.mjs` and `test/due-reminders.test.mjs` after fix. |

## Open Questions (RESOLVED)

1. **MED-04 mismatch policy — coerce vs. refuse?**
   - What we know: success criterion says "Sender/origin fields on notifications produced via doc-PUT are server-derived; client-supplied values cannot forge attribution." Coercion satisfies this and preserves client feature behavior; refusal/drop also satisfies it but breaks more fixtures and may surprise clients that persist a stale `by`.
   - What's unclear: whether the owner expects a visible refusal when a client attempts forgery (audit sketch kept the possibility of validation/refusal).
   - RESOLVED: coerce (server-derived `by = actor`) + pin existing rows; add a named regression test asserting forged `by` never reaches the stored row or fan-out.

2. **LOW-03 — prefix binding vs. `uploads` table / strict legacy handling**
   - What we know: an `uploads` table has high blast radius across schema mirror/backup/restore tests; prefix binding is zero-DDL and leaves legacy/unprefixed ids accepted.
   - What's unclear: whether the security bar requires rejecting legacy ids too.
   - RESOLVED: prefix binding + legacy allowance now (documented assumption A2, residual explicitly acknowledged — pre-fix bare-UUID uploads stay cross-workspace readable/unlinkable until re-uploaded); if strictness is required, schedule the DDL/ledger migration as a follow-up with restore support.

3. **LOW-02 — refusal payload shape / correlation**
   - What we know: validator returns `{ code, message }` and refusals log/use `{ code, project }`. Reverting membership changes needs a deterministic choice when multiple projects change in one PUT.
   - What's unclear: whether the client needs to know which guest/project was refused (refusal object could include `member` id).
   - RESOLVED: include `project` at minimum and optionally `member` (the guest id); keep codes `inviteGuestProjectSingle`/`inviteGuestProjectRequired`. The plans adopt `{ code, project }` only (deduped per `code:project`); scope sets are computed from the full stored/next project lists (never `hiddenProjects`-filtered) and post-revert scope is never empty.

4. **MED-04 ↔ MED-08 boundary (Phase 188)**
   - What we know: merge-level attribution fixes the doc-PUT source of forged push sender names; phase 188 still owns push hygiene findings (`MED-07`, `MED-08`, `LOW-05..08`).
   - What's unclear: whether phase 188 expects to also patch `sendPushFor` sender resolution redundantly.
   - RESOLVED: document phase 186 as closing the doc-PUT attribution source; phase 188 may add push-time hardening but should not duplicate merge logic.

5. **Docs lockstep scope**
   - What we know: no existing doc page specifies doc-PUT/merge integrity; wiki EN/FR pairs exist for `members-roles.md` and `notifications-inbox.md`; `DEPLOY.md` sections are numbered/pinned by wiki validation.
   - What's unclear: whether a DEPLOY security note is expected in addition to wiki updates.
   - RESOLVED: update the EN/FR wiki pairs (members-roles guest scope + allowInviteGuests admin-only; notifications-inbox sender attribution); skip DEPLOY.md unless planning decides otherwise (keeps section numbering tests untouched).

## Environment Availability

| Dependency | Required By | Available | Version | Fallback |
|------------|------------|-----------|---------|----------|
| Node.js | server + `node:test` suites | ✓ | v24.21.0 | — |
| npm | `npm test` / prettier scripts | ✓ | 11.19.0 | run `node --test ...` directly |
| `node:sqlite` (`DatabaseSync`) | server DB backend | ✓ | bundled with Node 24 (`sqlite-ok` probe) | — |
| Prettier devDependency | format gate | ✓ (in repo devDeps) | — | `npx prettier` |
| `python`/external services | none for this phase | — | — | — |

**Missing dependencies with no fallback:** none.
**Missing dependencies with fallback:** none.
**Note:** No external libraries or registry packages are needed; Context7/web lookup is not required for this phase (in-repo source is authoritative).

## Validation Architecture

### Test Framework
| Property | Value |
|----------|-------|
| Framework | `node --test` (Node built-in test runner, `.mjs`) |
| Config file | none — conventions in `test/helpers/server.mjs` and existing `test/*.test.mjs` |
| Quick run command | `node --test test/doc-put-merge-integrity.test.mjs` |
| Full suite command | `npm test` (`node --test --test-concurrency=2 --test-timeout=120000 test/*.test.mjs`) |

### Phase Requirements → Test Map
| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| MED-04 | Doc-PUT new notif row forged `by` is stored as authenticated actor (`member_id`); existing row attribution pinned and only `read` toggles; invalid `to` dropped; fan-out uses server-derived sender | integration (red-first) | `node --test test/doc-put-merge-integrity.test.mjs` (cell `Red-MED-04`) + affected suites reworked (`test/notif-i18n.test.mjs test/email-outbox.test.mjs test/digest.test.mjs test/push-server.test.mjs`) | ❌ new file (Wave 0) |
| LOW-01 | Plain-member lead doc-PUT cannot flip `allowInviteGuests` (prev and `!prev` create); admin/owner PATCH control still works | integration | `node --test test/doc-put-merge-integrity.test.mjs` (`Red-LOW-01`) + `node --test test/invite-hierarchy.test.mjs test/visibility-team.test.mjs` | ❌ new file (Wave 0) |
| LOW-02 | Viewer guest cannot be added to a second project or removed from its only project via doc-PUT; scoped refusal returned; stored scope unchanged; legacy multi-project fixture untouched (INV-04) | integration | `node --test test/doc-put-merge-integrity.test.mjs` (`Red-LOW-02`) + `node --test test/invite-hierarchy.test.mjs test/perm.test.mjs` | ❌ new file (Wave 0) |
| LOW-03 | Real upload id minted in wsA rejected when doc-PUT into wsB; wsB GET 404; wsA binary survives; wsA upload→PUT→remove unlinks (UPLOAD-05 control); synthetic legacy ids still served | integration | `node --test test/doc-put-merge-integrity.test.mjs` (`Red-LOW-03`) + `node --test test/upload.test.mjs test/privacy.test.mjs test/file-route-ordering.test.mjs` | ❌ new file (Wave 0) |
| Docs | EN/FR wiki pairs updated in lockstep (members-roles, notifications-inbox) | docs + wiki structure/i18n | `node --test test/wiki-i18n.test.mjs test/wiki-structure.test.mjs test/wiki-validation-134.test.mjs` | ✅ existing suites |

### Sampling Rate
- **Per task commit:** `node --test test/doc-put-merge-integrity.test.mjs` (or the touched suite)
- **Per wave merge:** `npm test` (full suite; server-boot suites take minutes, use `--test-concurrency=2` as configured)
- **Phase gate:** full suite + `npm run format:check` green before `/gsd-verify-work`

### Wave 0 Gaps
- [ ] `test/doc-put-merge-integrity.test.mjs` — new real-server suite with named red-first cells `Red-MED-04`, `Red-LOW-01`, `Red-LOW-02`, `Red-LOW-03` (committed red pre-fix, green post-fix; phase 185 precedent)
- [ ] Fixture updates in existing notification suites that forge `by` (see Pitfall 2): `test/push-server.test.mjs`, `test/notif-i18n.test.mjs`, `test/digest.test.mjs`, `test/email-outbox.test.mjs` — rework to use a real second actor/recipient (not a server weakening)
- [ ] Locale additions only if a new refusal/error code is surfaced: `src/locales/{en,fr,de,es,nl}.json` + `test/error-codes.test.mjs` / `test/i18n-core-features.test.mjs`
- [ ] No framework install needed

## Security Domain

### Applicable ASVS Categories
| ASVS Category | Applies | Standard Control |
|---------------|---------|-----------------|
| V2 Authentication | no | Existing session/workspace auth unchanged by this merge-scoped phase. |
| V3 Session Management | no | Unchanged. |
| V4 Access Control | yes | Server-derived notif sender at merge; admin-rank clamp for `allowInviteGuests`; guest one-project invariant on doc-PUT; workspace-bound upload id checks at merge/serve/unlink. |
| V5 Input Validation | yes | Validate/coerce incoming notif attribution and recipient; validate guest scope transitions via `validateGuestInviteShape`; validate upload id ownership shape (`UPLOAD_ID_RE`); reject/hold foreign records through reserved sets. |
| V6 Cryptography | no | No new secrets/crypto primitives; `sha256` prefix is a workspace-binding tag (not authentication material), built on `node:crypto` — do not hand-roll any crypto. |

### Known Threat Patterns for this stack
| Pattern | STRIDE | Standard Mitigation |
|---------|--------|---------------------|
| Forged notification sender attribution via doc PUT → spoofed email/push sender name | Spoofing | Force `n.by = membership.member_id` for new rows in `mergeClientDoc`; pin stored attribution fields on existing rows; validate recipient `to`; fan-out reads canonical row after merge. |
| Privilege escalation by flipping `allowInviteGuests` via doc PUT (plain member / project lead) | Elevation of Privilege / Tampering | Admin-rank clamp in project loop (`prev` pin + `!prev` delete); dedicated PATCH route remains admin-gated. |
| Guest scope widening via doc-PUT merge (second project or losing only project) | Elevation of Privilege / Tampering | Transition-scoped `validateGuestInviteShape` + revert offending membership change + scoped refusal; no clamping/downgrade. |
| Cross-workspace file id injection / file serve / unlink from another workspace | Tampering / Information Disclosure | Workspace-tag-bound upload ids checked at merge (all actors), `serveFileBinary` 404, PUT unlink guard; flat blob path containment retained. |
| Whole-PUT failure as DoS/conflict amplifier on scoped violations | Denial of Service | Scoped `refused[]` + reserved-set holds; never whole-PUT 403 for per-item violations (Pitfall 1). |
| Hidden/private row resurrection via stale doc snapshot | Tampering / Info Disclosure | Existing `hiddenProjects` reserved sets unchanged; new LOW-01/LOW-02/LOW-03 gates compose with `hiddenProjects`/`reservedTasks`. |

## Sources

### Primary (HIGH confidence — live source read this session)
- `server.js:191` — `FILES_DIR = path.join(DATA_DIR, 'files')` (context: storage root).
- `server.js:408-409` — `ROLE_RANK = { viewer: 1, member: 2, admin: 3, owner: 4 }`; `ROLE_LABEL = { owner: 'Owner', admin: 'Admin', member: 'Member', viewer: 'Guest' }`.
- `server.js:1309` — `const uid = () => crypto.randomUUID();`.
- `server.js:2103` — `mergeClientDoc` signature.
- `server.js:2194-2202` — `memberId`, `role`, `createRestricted`, `isWorkspaceManager`.
- `server.js:2221-2224` — `permDeniedTasks/Comments/Files`, `isBelowManager`.
- `server.js:2288-2316` — below-manager file gate (`storedFilesById`, `incomingFileIds`, `fProj`, `effFor`, refusal push `projectPermDenied`).
- `server.js:2318-2376` — projects merge, create refusal, lead-on-create, `seedPrivateIds`, manager pin block (`2350-2362`).
- `server.js:2386-2404` — held project-delete scan (time entries) pattern to mirror for LOW-02.
- `server.js:2629-2665` — `reservedDependants`, `taskHidden`, `commentHidden`, `fileHidden`, `notifHidden`, `eventHidden`, `savedHidden`.
- `server.js:2685-2699` — prefs pin (`permCreate`, `defaultPrivate`).
- `server.js:2969-3017` — `sendPushFor` gates, self-skip `2982`, sender name `2999`.
- `server.js:3070-3154` — `queueNotifEmails` authority map, self-skip `3085`, sender name `3126-3128`, outbox ctx `3148`.
- `server.js:5527-5538, 5544` — `docFromClient` entry, refusal logging, logo pin.
- `server.js:5754-5795` — `syncProfiles` role label projection and roster completion.
- `server.js:7166-7178` — `validateGuestInviteShape` (verbatim quote in Pattern 5) + call-site contract comment.
- `server.js:13640-13677` — PUT tx, `docFromClient` call, file-id sets, `newNotifs` diff.
- `server.js:13752-13767` — unlink twin, `allRefused143` response assembly.
- `server.js:14486-14516` — PATCH allowInviteGuests admin-gated route (context for LOW-01; quoted in earlier session read).
- `server.js:14536-14566` — project member add route guest-scope validation call site (`14544`).
- `server.js:14655-14620` region, `14713`, `14948` — invite create/accept validator call sites (earlier session read).
- `server.js:15606-15615` — `handleUpload` (quoted in Pattern 6).
- `server.js:15902-15922` — `serveFileBinary` record lookup and path check (quoted in Pattern 6).
- `src/core/store.js:538-590` — client `notifyMembers` (notification rows authored client-side).
- `src/actions/actions.js:3233` — `myNotifs().forEach(x => (x.read = true));`.
- `export/backup.js:110-131` — `DATA_TABLES`/`OPERATIONAL_TABLES`/`TABLES` frozen classification (context for DDL blast radius).
- `export/restore.js:52, 86, 617` — flat `files/<[A-Za-z0-9_-]{1,64}>` blob contract, consumed table set.
- `test/db-adapter.test.mjs:244-252, 275` — `SQLITE_SCHEMA` mirror equality; `all 17 tables` assertion.
- `test/backup-export.test.mjs:238-256, 744` — scoped 4-table and instance 22-table pins.
- `test/error-codes.test.mjs:19-29` — static `fail()`/`httpError()` code scan (refusal-channel codes not scanned).
- `test/i18n-core-features.test.mjs:220` — catalogue parity/assertions (5 catalogues).
- `test/push-server.test.mjs:287-318` — `putNotif` helper, `mention('n-f1', …)` and `'Bob mentioned you'` assertion (Pitfall 2).
- `test/notif-i18n.test.mjs:126-162` — `putNotifs`/`mention` helpers, SC-1 fixture (Pitfall 2).
- `test/digest.test.mjs:426-455` — SC-3 `by: 'm-doc'` fixture (Pitfall 2).
- `test/email-outbox.test.mjs:141-155` — e2e `by: 'doc-by'` doc-PUT notif fixture (Pitfall 2).
- `test/upload.test.mjs:94-105, 390-410` — `plantFile` synthetic-id fixture and UPLOAD-05 unlink test.
- `test/invite-hierarchy.test.mjs:159-173` — INV-04 direct-DB multi-project viewer fixture.
- `test/privacy.test.mjs:316, 540` — synthetic `f_evil` fixture; hidden ≡ nonexistent 404 parity.
- `test/wiki-i18n.test.mjs`, `test/wiki-structure.test.mjs`, `test/wiki-validation-134.test.mjs` (names verified via repo; run for docs lockstep).
- `docs/wiki/en/members-roles.md:41` — `| **Guest** | Only sees projects they are invited to. |` and `docs/wiki/fr/members-roles.md` pair.
- `docs/wiki/en/notifications-inbox.md:37-65` — notification preferences section (candidate docs update).
- `package.json` scripts — `test`, `format:check`, `lint` (probed).

### Secondary (MEDIUM confidence)
- Audit findings JSON `/home/jmaillot/security-audit-skill/Projects-Studio/run-1/findings.json` — remediation intent/sketches for MED-04, LOW-01..03, and MED-08 overlap. Treated as input, not gospel; its line numbers are stale and its MED-04 sketch conflicts with today's client-authored notif architecture (Pitfall 3).
- `.planning/REQUIREMENTS.md:19-22, 33` and `.planning/ROADMAP.md:16, 38-48` — requirement and success-criteria text.

### Tertiary (LOW confidence)
- None used to lock a decision; assumptions are isolated in the Assumptions Log.

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH — no new packages; runtimes probed (`node v24.21.0`, `npm 11.19.0`, `node:sqlite` ok).
- Architecture: HIGH — all merge gates, fan-out consumers, upload/serve/unlink paths, validator, and route call sites read in live `server.js` this session; audit sketch incompatibility proven.
- Pitfalls: HIGH — existing test fixtures that would break under MED-04 coercion identified with exact lines; DDL blast radius pinned to existing mirror/count tests; LOW-02 legacy fixture (`INV-04`) identified.
- Test/validation: HIGH — helper exports and suite commands verified from `test/helpers/server.mjs`, `package.json`, and existing suites.
- Docs targets: MEDIUM — wiki EN/FR pairs exist and are test-enforced; exact prose scope for this phase is a recommendation (Assumption A6).

**Research date:** 2026-12-15
**Valid until:** 2027-01-14 (30 days; stable in-repo surface, no fast-moving external dependencies)
