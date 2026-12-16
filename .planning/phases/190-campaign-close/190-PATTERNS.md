# Phase 190: Campaign Close - Pattern Map

**Mapped:** 2026-12-16
**Files analyzed:** 36 (30 target groups: 5 runtime, 9 test, 3 release surfaces, 5 planning bookkeeping, 5 disposition ledgers, 4 validation files, 2 new docs, 3 evidence files)
**Analogs found:** 34 / 36 files matched (evidence artifacts have no in-repo analog)

> **Scope binding (user additions):** F15 (`server.js:wsLeaveMatch.owner-count-toctou`) and F17 (`backup-runs-visible-predicate-omitted-on-non-list-readers`) are fixed in-phase with red-first tests; the close ledger extends to **20 rows = 10 medium + 10 low** (not 9 + 11). 188 WR-01/02/03 and the two `188-UI-REVIEW.md` items are also fixed with tests. All analog paths below were verified git-tracked via `git ls-files -- <path>` (output non-empty for every analog). The only untracked phase file is `190-VALIDATION.md` (must be committed during execution).

## File Classification

| New/Modified File | Role | Data Flow | Closest Analog | Match Quality |
|-------------------|------|-----------|----------------|---------------|
| `server.js` (F15: leave/DELETE/PATCH owner guards) | route/controller | CRUD + transaction | `server.js:14446-14534` (same routes) + `db-adapter.mjs:768-786` (`tx` facade) | exact (self-analog) |
| `server.js` (F17: backup-run readers/verify) | route/controller | request-response / CRUD | `server.js:12656-12694` (`visible` predicate) + `12749-12761` (`legacyVisibleRows`) | exact (self-analog) |
| `server.js` (WR-02: push device cap) | route/controller | CRUD + transaction | `server.js:9191-9209` (same block) + `188-REVIEW.md:74-96` | exact (self-analog) |
| `mcp.js` (F17: `verify_backup_checksum`, shared predicate) | service/tool handler | request-response / CRUD | `mcp.js:3220-3290` (`list_backup_runs` visibility replica) | exact |
| `webhook-ssrf.js` (WR-03: numeric IP deny-list) | utility / security module | transform (pure validation) | `webhook-ssrf.js:30-60` (self) + `16-18` (`net` import) | exact (self-analog) |
| `src/core/push.js` (WR-01: narrow unsubscribe) | client service | request-response + browser API | `src/core/push.js:219-262` (self) + `188-REVIEW.md:44-64` | exact (self-analog) |
| `src/actions/actions.js` (D-08 UI pending + refresh) | client action handlers | event-driven UI | `src/actions/actions.js:2401-2408` (aria-busy restore), `2726-2735`, `2747-2782` | exact (self-analog) |
| `test/membership.test.mjs` (F15 cells) | test | integration + concurrency | `test/membership.test.mjs:256-260`, `330-345` + `test/helpers/server.mjs` | role-match |
| `test/backup-scopes.test.mjs` (F17 operator-grant harness / cells) | test | integration REST | `test/backup-scopes.test.mjs:14-23` + `test/backup-rotation.test.mjs:44-52` (`makeBackupOp`) | role-match |
| `test/backup-checksum.test.mjs` (F17 REST verify cells) | test | integration REST | `test/backup-checksum.test.mjs:93-186` | exact |
| `test/mcp-ops.test.mjs` (F17 MCP verify/list cells) | test | integration MCP | `test/mcp-ops.test.mjs:127-160`, `506-615` | exact |
| `test/browser-push.test.mjs` (WR-01 + D-08 cells) | test | unit/client (fetch stub) | `test/browser-push.test.mjs:484-528`, `591-605` | exact |
| `test/push-email-hygiene.test.mjs` (WR-02 concurrency/cap cells) | test | integration + concurrency | `test/push-email-hygiene.test.mjs:16-30`, `197-212` | exact |
| `test/webhook-ssrf.test.mjs` (WR-03 IP-form cells) | test | unit (fake DNS) | `test/webhook-ssrf.test.mjs:1-30` | exact |
| `test/settings-client.test.mjs` (D-08 static-slice cells) | test | static source-regex | `test/settings-client.test.mjs:1-18` | role-match |
| `test/release-identity.test.mjs` (REL-01 pin 3.30.0) | test | static release gate | `test/release-identity.test.mjs:33-55`, `77-94` | exact |
| `package.json` (version → 3.30.0) | config | release metadata | `package.json:3` + release-identity test | exact |
| `package-lock.json` (root + `packages[""]` → 3.30.0) | config | release metadata | `test/release-identity.test.mjs:10-11` (npm version mechanics) | role-match |
| `CHANGELOG.md` (backfill phase 189 + `[3.30.0]`) | doc/release | release record | `CHANGELOG.md:8-33` (existing 3.29.x headings) | role-match |
| `.planning/REQUIREMENTS.md` (MED-05, SEC-07, close row) | planning bookkeeping | doc edit | own lines `26`, `64`, `76` | role-match |
| `.planning/ROADMAP.md` (186 checkboxes, Phase 190, counts) | planning bookkeeping | doc edit | own lines `5`, `20`, `28-32`, `88-95` | role-match |
| `.planning/PROJECT.md` (close record, counts) | planning bookkeeping | doc edit | own lines `1-15`, `45-60` | role-match |
| `.planning/STATE.md` (position, stale table, decisions) | planning bookkeeping | doc edit | own lines `1-45`, `100-123` | role-match |
| `.planning/MILESTONES.md` (add v3.30 entry) | planning bookkeeping | doc edit | own lines `1-30` (v3.27 entry shape) | partial (no v3.28/v3.29 entries to copy) |
| `185..189-REVIEW-DISPOSITION.md` (5 files) | planning ledger | doc edit | each file's own frontmatter + row table | exact |
| `185/186/187-VALIDATION.md` (draft → validated) | planning validation | doc edit | `188-VALIDATION.md:1-10` + validated tail | role-match |
| `190-VALIDATION.md` (untracked; status flip rows) | planning validation | doc edit | `189-VALIDATION.md` / `188-VALIDATION.md` validated shape | role-match |
| `.planning/v3.30-MILESTONE-AUDIT.md` (new) | doc/audit | evidence accounting | `v3.24-MILESTONE-AUDIT.md:1-30` + `v3.28-CLOSURE-RECORD.md:17-95` | partial (composite) |
| `.planning/phases/190-campaign-close/190-VERIFICATION.md` (new) | doc/verification | evidence accounting | `189-VERIFICATION.md` (frontmatter + sections) | role-match |
| `.planning/phases/190-campaign-close/evidence/semgrep-auto.{json,err,exit}` (new) | evidence/tooling | file I/O | **none in repo** | none |

## Pattern Assignments

### `server.js` — F15 in-transaction owner guard (leave, member DELETE, PATCH demotion)

**Analog:** `server.js:14446-14534` (same routes); `server.js:6181-6183` (`ownerCount`); `db-adapter.mjs:670-725`, `783-786` (`tx` facade)

**Current bug shape** (`server.js:14451-14459` — guard outside tx):
```js
if (ctx.membership.role === 'owner' && (await ownerCount(ctx.ws.id, ctx.user.id)) === 0) {
  return fail(res, 409, 'lastOwnerLeaves', 'Promote someone else to owner before you leave');
}
await db.tx(async () => {
  await db.run('delete from memberships where workspace_id = ? and user_id = ?', [ctx.ws.id, ctx.user.id]);
  // TEAM-01: leaving purges the team_members authority rows too.
  await db.run('delete from team_members where workspace_id = ? and user_id = ?', [ctx.ws.id, ctx.user.id]);
  await updateDoc(ctx.ws.id, doc => stripMember(doc, ctx.membership.member_id, ctx.user.id));
});
```
Three guard sites share the same pre-tx pattern:
- leave `server.js:14451` → tx at `14454`
- member DELETE `server.js:14479` (`needOwner`) → tx at `14480`
- PATCH demotion `server.js:14496` (`needOwner`) → tx at `14502`

**Module-level helper — must NOT be used inside the tx** (`server.js:6181-6183`):
```js
async function ownerCount(workspaceId, excludeUserId = null) {
  return (await db.get("select count(*) as n from memberships where workspace_id = ? and role = 'owner' and user_id is not ?", [workspaceId, excludeUserId])).n;
}
```

**Transaction facade pattern** (`db-adapter.mjs:783-786`):
```js
export async function tx(fn) {
  if (backendKind === 'pg') return pgTx(fn);
  return sqliteTx(() => sqliteTxScope(fn));
}
```
Adapter comment (`db-adapter.mjs:670-672`): async tx bodies can interleave awaits, so concurrent SQLite tx calls serialize on a promise-queue mutex — **only the transaction body is serialized, not the outside-tx guard**.

**In-tx scope precedent** (`server.js:9193-9205`, push device cap): `await db.tx(async scope => { ... scope.get(...) ... scope.run(...) })` — all statements inside the tx body use `scope.*`, never module-level `db.*`.

**Fix shape:** move each guard inside its `db.tx(async scope => { ... })`, counting with `scope.get("select count(*) as n from memberships where workspace_id = ? and role = 'owner' and user_id is not ?", [...])`; throw/return the existing keyed 409 (`lastOwnerLeaves` for leave, `needOwner` for DELETE/PATCH) before mutation. Note: a `return fail(...)` inside the tx callback would commit an empty tx — throw a keyed error and map it outside (mirror `server.js:9198` `throw Object.assign(new Error('pushDeviceLimit'), { code: 'pushDeviceLimit' })` / catch at `9206-9209`). Keep the three guards covered — Pitfall 8 says moving only one site is a fail.

---

### `server.js` — F17 shared per-run backup-run visibility predicate

**Analog:** `server.js:12656-12694` (unified `?all=1` predicate), `server.js:12749-12761` (`legacyVisibleRows`), `mcp.js:3237-3255` (verbatim MCP replica)

**Canonical fail-closed predicate** (`server.js:12654-12686`, applied at `12694`):
```js
const superAccess = isInstanceAdmin(user) && SUPER_ACCESS;
/* Per-run fail-closed visibility (T-92-01). */
const visible = async r => {
  let scope = null;
  try {
    scope = JSON.parse(r.scope);
  } catch {
    return false;
  }
  if (!scope?.kind) return false;
  if (scope.kind === 'instance') return isInstanceAdmin(user);
  if (scope.kind === 'workspace') return superAccess || !!(await membershipOf(scope.id, user.id));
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
};
...
for (const r of rows) {
  if (!(await visible(r))) continue; // dropped, never error'd
```

**Legacy (insufficient) filter** (`server.js:12749-12761`) — only drops instance rows for non-admins, so foreign workspace/project rows leak:
```js
const legacyVisibleRows = rows => {
  if (isInstanceAdmin(user)) return rows;
  return rows.filter(r => {
    let s = null;
    try { s = JSON.parse(r.scope); } catch { /* ... */ }
    return s?.kind !== 'instance';
  });
};
```

**Sibling readers/mutators currently lacking the predicate (all must be covered — Pitfall 7):**
- `GET /api/backup/runs/current` — `server.js:12558-12587`: returns `getRunState()` with `scope: { kind, id }`, no per-run visibility check; gate is `hasInstanceRole(user.id, CAP.BACKUP_MANAGE)` at `12564`. Needs the shared predicate before emitting non-idle payload (scope is already on `rs.scope`).
- Legacy manual history — `server.js:12776-12781` (`taskId === 'manual'`, `legacyVisibleRows(rows)` at `12780`).
- Legacy task history — `server.js:12782-12809` (`legacyVisibleRows(rows)` at `12805`; row select at `12801` includes `scope`).
- Rotation preview — `server.js:12826-12883`: selects `id, created_at, filename` at `12845` and `id, filename, created_at` at `12866` — **no `scope` column**; foreign runs included in groups/count.
- REST `POST /api/backup/verify-checksum` — `server.js:13938-14052`: row select at `13954` is `select id, task_id, sha256, filename, uploaded, ftp_uploaded, smb_uploaded from backup_runs where id = ?` (**no `scope`**); refusal path `restoreArchiveMissing` at `13956-13957`; checksum mutation write at `14047`; instance capability tier at `13945` (`BACKUP_MANAGE` || `RESTORE_USE`).
- MCP `verify_backup_checksum` — `mcp.js:3291-3318`: row select at `3299` is `select id, sha256, filename from backup_runs where id = ?` (**no `scope`**); capability gate at `3297`; `verifyChecksum(row.id)` at `3305`.

**MCP replica shape** (`mcp.js:3233-3255`):
```js
const superAccess = ctx.caps.isInstanceAdmin && ctx.caps.SUPER_ACCESS;
const visible = async scope => {
  if (!scope?.kind) return false;
  if (scope.kind === 'instance') return true; // covered by the operator gate above
  if (scope.kind === 'workspace') return superAccess || !!(await membershipOf(scope.id, ctx.user.id));
  if (scope.kind === 'project') { /* same loop through deps-injected db + membershipOf */ }
  return false;
};
```

**Parity caveats:**
- REST instance branch is `isInstanceAdmin(user)` (WR-04/T-90-02 parity, `server.js:12664-12670`). Do NOT widen it.
- MCP `list_backup_runs` instance branch is `true` ("covered by the operator gate above", `mcp.js:3239`). When extracting/duplicating the predicate for `verify_backup_checksum`, preserve the surface's existing instance-tier posture; the audit finding targets **workspace/project** foreign-run disclosure/mutation, and the keyed refusal for invisible runs must fire before any checksum write (audit smallest fix, `REPORT.md:955-962`).
- Unparseable scope → `false` (fail-closed), dropped on reads, refused keyed (`restoreArchiveMissing`) on verify.

---

### `server.js` — WR-02 in-transaction device-cap lookup/count

**Analog:** `server.js:9158-9209` (same route block); exact fix quoted at `.planning/phases/188-push-email-hygiene/188-REVIEW.md:74-96`

**Current bug shape** (`server.js:9158-9205`):
```js
const existing = await db.get('select workspace_id, user_id, created_at from push_subscriptions where endpoint = ? and workspace_id = ? and user_id = ?', [endpoint, ws.id, user.id]);
const foreign = await db.get('select user_id from push_subscriptions where endpoint = ?', [endpoint]);
if (!existing && foreign) return fail(res, 409, 'pushEndpointOwned', 'Push endpoint belongs to another member');
if (!existing && !(await resolveEndpointSafe(endpoint)).ok) return fail(res, 400, 'invalidSubscription', 'Invalid push subscription');
const createdAt = existing?.created_at ?? t;
try {
  await db.tx(async scope => {
    if (!existing) {
      if (backendKind === 'pg') await scope.get('select 1 from users where id = ? for update', [user.id]);
      const n = await scope.get('select count(*) as n from push_subscriptions where workspace_id = ? and user_id = ?', [ws.id, user.id]);
      if ((n?.n || 0) >= PUSH_MAX_DEVICES) {
        throw Object.assign(new Error('pushDeviceLimit'), { code: 'pushDeviceLimit' });
      }
    }
    await scope.run(
      'insert or replace into push_subscriptions (workspace_id, user_id, endpoint, p256dh, auth, label, created_at, last_seen_at) values (?,?,?,?,?,?,?,?)',
      [ws.id, user.id, endpoint, keys.p256dh, keys.auth, label, createdAt, t],
    );
  });
} catch (err) {
  if (err?.code === 'pushDeviceLimit') return fail(res, 409, 'pushDeviceLimit', 'Push device limit reached');
  throw err;
}
```

**Required shape** (from `188-REVIEW.md:74-96`): keep the pg `for update` lock and keyed refusal, but re-read own row inside the tx and derive both cap decision and `created_at` from it:
```js
await db.tx(async scope => {
  if (backendKind === 'pg') await scope.get('select 1 from users where id = ? for update', [user.id]);
  const own = await scope.get(
    'select created_at from push_subscriptions where endpoint = ? and workspace_id = ? and user_id = ?',
    [endpoint, ws.id, user.id],
  );
  if (!own) {
    const n = await scope.get('select count(*) as n from push_subscriptions where workspace_id = ? and user_id = ?', [ws.id, user.id]);
    if ((n?.n || 0) >= PUSH_MAX_DEVICES) {
      throw Object.assign(new Error('pushDeviceLimit'), { code: 'pushDeviceLimit' });
    }
  }
  await scope.run(
    'insert or replace into push_subscriptions (workspace_id, user_id, endpoint, p256dh, auth, label, created_at, last_seen_at) values (?,?,?,?,?,?,?,?)',
    [ws.id, user.id, endpoint, keys.p256dh, keys.auth, label, own?.created_at ?? t, t],
  );
});
```
Keep the pre-tx `foreign` ownership check (`9163-9169`) and the DNS screen ordering (`9178` — non-member no-oracle invariant from 188 CR-01). `existing` may still guard the DNS screen (IN-03: existing-endpoint refresh stays DNS-independent); only the cap/createdAt decision must move in-tx.

---

### `mcp.js` — F17 `verify_backup_checksum` visibility

**Analog:** `mcp.js:3220-3290` (`list_backup_runs`), `mcp.js:3291-3318` (target)

```js
verify_backup_checksum: {
  description: "...",
  schema: { runId: { t: 's', req: true, max: 64, re: /^[A-Za-z0-9_-]{1,64}$/ } },
  auditTarget: (ctx, a) => (a?.runId ? `mcp:verify_backup_checksum:${a.runId}` : null),
  run: async (ctx, a) => {
    if (!ctx.caps || (!ctx.caps.BACKUP_MANAGE && !ctx.caps.RESTORE_USE))
      throw toolError('Backup role required (backup_operator or restore_operator) to verify backup archives');
    const row = await db.get('select id, sha256, filename from backup_runs where id = ?', [a.runId]);
    if (!row || !row.filename) throw toolError('That backup archive is gone from both destinations');
    const res = await verifyChecksum(row.id);
    ...
```
Fix: add `scope` to the row select (`3299`), apply the shared fail-closed per-run predicate (same semantics as `list_backup_runs` `3237-3255`), refuse invisibly before `verifyChecksum`/any write with the existing keyed refusal shape (`throw toolError(...)`). Do not leak existence: refusal should not distinguish "invisible" vs "missing" beyond existing keyed message, per audit smallest fix.

---

### `webhook-ssrf.js` — WR-03 numeric IP deny-list

**Analog:** `webhook-ssrf.js:30-60` (target), `16-18` (`net` import), `62-90` (`ssrfOk`), `188-REVIEW.md:100-114`

**Current shape** (`webhook-ssrf.js:16-18`, `30-60`):
```js
import dns from 'node:dns/promises';
import https from 'node:https';
import net from 'node:net';

function deniedIp(ip) {
  const mapped = /^(?:::ffff:|0:0:0:0:0:ffff:)(.+)$/i.exec(ip);
  ...
  if (net.isIPv4(ip)) {
    const [a, b] = ip.split('.').map(Number);
    return (
      a === 127 || a === 10 || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) ||
      (a === 169 && b === 254) || (a === 100 && b >= 64 && b <= 127) || a === 0
    );
  }
  return /^(::1|f[cd]|fe[89ab]|fe[c-f][0-9a-f]|2002)/i.test(ip) || ip === '::';
}
```
`ssrfOk` (`62-90`) fail-closed contract: every refusal/lookup error returns `{ ok: false, reason }`; `pinnedFetch` (`110-145`) requires the verified `addresses` set.

**Required hardening** (`188-REVIEW.md:103-114`): parse IPv6 numerically (expand hextets / detect embedded IPv4) and range-check instead of prefix regex; reject non-IP strings fail-closed; cover:
- expanded loopback `0:0:0:0:0:0:0:1`, expanded unspecified `0:0:0:0:0:0:0:0`
- IPv4-compatible `::/96` (`::7f00:1`) and NAT64 `64:ff9b::/96` (`64:ff9b::7f00:1`) by extracting embedded IPv4 through the existing IPv4 check
- IPv6 multicast `ff00::/8` (`ff02::1`)
- IPv4 multicast/reserved/broadcast `224.0.0.0/4`, `240.0.0.0/4`, `255.255.255.255`
- keep public `::ffff:8.8.8.8` passing as currently pinned (`webhook-ssrf.js:27-28`); `net.isIP` / `net.BlockList` are built-in (no new dependency; Pitfall 13).
Keep all 13 existing `test/webhook-ssrf.test.mjs` cases green.

---

### `src/core/push.js` — WR-01 narrow unsubscribe

**Analog:** `src/core/push.js:219-262` (target), `188-REVIEW.md:39-64`

**Current shape** (`src/core/push.js:240-254`) — unsubscribes on every `!r.ok`:
```js
if (!r.ok) {
  const code = r.data?.code === 'pushDeviceLimit' ? 'deviceLimit' : 'subscribe';
  try {
    await sub.unsubscribe();
  } catch {
    /* best-effort — the refusal result is returned either way */
  }
  return { ok: false, code };
}
```

**Required shape** (`188-REVIEW.md:46-64`): only unsubscribe on the definitive device-limit refusal:
```js
if (!r.ok) {
  const code = r.data?.code === 'pushDeviceLimit' ? 'deviceLimit' : 'subscribe';
  if (r.status === 409 && r.data?.code === 'pushDeviceLimit') {
    try {
      await sub.unsubscribe();
    } catch {
      /* best-effort — the refusal result is returned either way */
    }
  }
  return { ok: false, code };
}
```
Optional: snapshot `hadSub = await reg.pushManager.getSubscription()` before `subscribe()` (`231`) to avoid unsubscribing a pre-existing working subscription on a device-limit refusal. Keep the WR-06 cell (`test/browser-push.test.mjs:591-605`) green; add no-unsubscribe cells for status 0 / 429 / 5xx / `409 pushEndpointOwned`.

---

### `src/actions/actions.js` — D-08 pending/`aria-busy` + `refreshPushState()` after test

**Analog:** `src/actions/actions.js:338-345` (`loadingBtn`), `2401-2408` (aria-busy add/restore idiom), `2726-2735` (`refreshPushState`), `2747-2782` (target handlers); `src/pages/settings.js:569-601` (button markup); `188-UI-REVIEW.md:29-30`

**Existing aria-busy idiom** (`src/actions/actions.js:2401-2408`):
```js
loadingBtn('inv-submit', 0, async () => {
  const btn = document.getElementById('inv-submit');
  const done = () => {
    btn?.classList.remove('is-loading');
    btn?.removeAttribute('aria-busy');
  };
  const res = await api.createInvites(...);
  done();
  ...
```

**Current handlers** (`src/actions/actions.js:2726-2782`):
```js
export async function refreshPushState() {
  if (!api.enabled) return null;
  const m = await import('../core/push.js');
  const st = await m.readPushState();
  S.ui.pushConfig = st.config;
  S.ui.pushDevices = st.devices;
  S.ui.pushLocalEndpoint = st.localEndpoint;
  render();
  return st;
}
...
A.pushEnableConfirm = async () => {
  const label = $('#push-name')?.value?.trim() || '';
  S.ui.pushNaming = null;
  const m = await import('../core/push.js');
  const r = await m.enablePush(label);
  ... toasts ...
  await refreshPushState();
  return r;
};
A.pushTest = async el => {
  const m = await import('../core/push.js');
  const r = await m.sendTestPush(el.dataset.id);
  if (r.ok) toast(t('toast.pushTestSent'), { ms: 2000 });
  else toast(r.error || t('toast.pushTestFailed'), { kind: 'err', ms: 6000 });
};
```
Settings render buttons (`src/pages/settings.js:579-598`): `data-a="pushEnable"` / `data-a="pushEnableConfirm"` / `data-a="pushTest" data-id="..."`; click wiring passes `(el, e)`.

**Required changes** (`188-UI-REVIEW.md:29-30`):
1. `A.pushEnableConfirm` accepts `el` (`async el =>`), `A.pushTest` already has `el`. Both: before await set `el.disabled = true; el.setAttribute('aria-busy','true')`; restore (`el.disabled = false; el.removeAttribute('aria-busy')` / `aria-busy="false"`) in `finally`.
2. `A.pushTest`: append `await refreshPushState();` after the toast, before returning.
No new locale keys (Pitfall 13).

---

### `test/membership.test.mjs` — F15 regression cells

**Analog:** `test/membership.test.mjs:8-26` (harness), `256-260` (`the last owner cannot leave`), `330-345` (`leave reports the next workspace and needs another owner`)

```js
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { ADMIN, client, inviteToken, login, signup, startServer, withDb } from './helpers/server.mjs';
...
test('the last owner cannot leave', async () => {
  const res = await owner.post('/api/workspaces/acme/leave');
  assert.equal(res.status, 409);
  assert.match(res.data.error, /owner/);
});
```
New named cells must fail pre-fix: two-owner pipelined/concurrent leave (both 200 or one 409 — never both leave), concurrent DELETE of the last owner, concurrent PATCH demotion of the last owner; assert final `memberships` owner count ≥ 1 via `withDb`. Use the module-level server + `signup`/`login` clients (`test/helpers/server.mjs:13-26`).

### `test/backup-scopes.test.mjs` / `test/backup-checksum.test.mjs` / `test/mcp-ops.test.mjs` — F17 regression cells

**Analogs:**
- Operator grant harness: `test/backup-scopes.test.mjs:14-23` (`userIdByEmail`, `grantRole`), `test/backup-rotation.test.mjs:44-52` (`makeBackupOp` via `/api/auth/operator/instance-roles`).
- REST verify cells: `test/backup-checksum.test.mjs:93-186` (`startServer` per case, `withDb` row inspection, throttle/refusal/200 semantics).
- MCP cells: `test/mcp-ops.test.mjs:127-160` (`seedRun` fixture seeder), `506-543` (`visible()` parity cell — `run_ws_foreign` dropped, `run_broken_scope` dropped), `545-615` (`verify_backup_checksum` cells + refusal audit row check).
```js
const seedRun = r => withDb(server.dbPath, db => db.prepare('insert into backup_runs (...) values (?,?,...)' ).run(r.id, ...));
...
const res = await callTool(opsKey, 'list_backup_runs', {});
assert.ok(!ids.includes('run_ws_foreign'), 'foreign workspace run DROPPED, never error’d (D-128-5)');
```
New cells (red pre-fix): foreign `restore_operator` (no membership in foreign workspace) — `GET /api/backup/runs?taskId=manual`, `?taskId=<task>`, `/api/backup/runs/current`, `/api/backup/rotation-preview`, REST `POST /api/backup/verify-checksum` (404 keyed, no checksum write), MCP `verify_backup_checksum` (error, no checksum write) — plus own-workspace row visible/verifiable, unparseable scope dropped/refused, and REST instance-admin tier preserved (instance row still refused to non-admin restore_operator, allowed to admin).

### `test/push-email-hygiene.test.mjs` — WR-02 concurrency/cap cells

**Analog:** `test/push-email-hygiene.test.mjs:16-30` (module-level shared harness — real spawned server, SQLite, generated `PUSH_SINK_MODULE`), `197-212` (`MED-07 D-03` cap cell: 7 devices, 8th `#hang`, 9th 409 `pushDeviceLimit`, re-POST at cap 200).
New cells: concurrent re-POST of same new endpoint (both 200, one row, no false 409); concurrent new device at cap (no `cap + 1` rows); created_at preserved on re-POST. Use `Promise.all` against the spawned server; inspect rows with `withDb` (`subs(ownerUserId)` helper idiom at `205`).

### `test/webhook-ssrf.test.mjs` — WR-03 cells

**Analog:** `test/webhook-ssrf.test.mjs:1-30` (`resolve` fake DNS injection; pure deny-list assertions; zero network).
```js
import { ssrfOk, pinnedFetch } from '../webhook-ssrf.js';
const resolve = ips => async () => ips.map(a => ({ address: a, family: a.includes(':') ? 6 : 4 }));
```
Add deny cases for `0:0:0:0:0:0:0:1`, `0:0:0:0:0:0:0:0`, `::7f00:1`, `64:ff9b::7f00:1`, `ff02::1`, `224.0.0.1`, `255.255.255.255`, malformed strings; keep allow case for public IPv4/IPv6 and `::ffff:8.8.8.8` if currently pinned.

### `test/browser-push.test.mjs` — WR-01 + D-08 client cells

**Analog:** `test/browser-push.test.mjs:484-528` (fetch recorder + `pushReg` stub with real `unsubscribe`), `591-605` (WR-06 device-limit unsubscribe cell).
```js
globalThis.fetch = async (path, opts = {}) => {
  fetchCalls.push({ path: String(path), opts });
  const r = fetchRoute();
  return { ok: r.ok, status: r.status, text: async () => JSON.stringify(r.body) };
};
...
test('enablePush unsubscribes the orphaned local subscription when the server refuses with pushDeviceLimit (Phase 188 gap closure WR-06)', async () => {
  setFetchRoute(() => (lastCall('/api/me/push-subscriptions', 'POST') ? { ok: false, status: 409, body: { code: 'pushDeviceLimit' } } : configRoute()));
  ...
  assert.equal(subUnsubCalls, 1, ...);
});
```
New cells: transient failure (status 0 / 429 / 500) and `409 pushEndpointOwned` leave `subUnsubCalls === 0`; device-limit still unsubscribes (keep WR-06). For D-08 client UI behavior, either extend this harness (action module has DOM/`$` dependencies) or assert statically in `test/settings-client.test.mjs`.

### `test/settings-client.test.mjs` — D-08 static slices

**Analog:** `test/settings-client.test.mjs:1-18` (static-slice idiom: `readFileSync` + regex against real sources; no DOM harness, no server boot).
Add pinned assertions that `A.pushTest` and `A.pushEnableConfirm` set/restore `aria-busy` (and `disabled`) and that `pushTest` awaits `refreshPushState()`. Follow restore/refresh semantics, not mere token presence (Pitfall 10).

### `test/release-identity.test.mjs` — REL-01 pin bump

**Analog:** `test/release-identity.test.mjs:33-55` (four-surface equality), `77-94` (CHANGELOG relative-link sweep).
```js
assert.equal(pkg.version, '3.29.14', '...');
assert.equal(lock.version, pkg.version, '...');
assert.equal(lock.packages[''].version, pkg.version, '...');
assert.equal(firstHeading[1], pkg.version, '...');
```
Change only the pin literal `'3.29.14'` → `'3.30.0'` (line 36) and extend the history sentence as needed. First `## [` heading must be `3.30.0`; every relative CHANGELOG link must resolve from repo root.

### Release surfaces — `package.json`, `package-lock.json`, `CHANGELOG.md`

**Analog:** `test/release-identity.test.mjs:5-16` (bump mechanics: `npm version 3.13.0 --no-git-tag-version` writes `package.json`, lock root, lock `packages[""]`); `package.json:3` (`"version": "3.29.14"`), `package.json:8-27` (scripts); `CHANGELOG.md:8-33` (existing 3.29.x entries).
Sequence (D-04/D-09): run `npm version 3.30.0 --no-git-tag-version`, update REL-01 pin, backfill phase-189 entry + add `## [3.30.0]` entry (keep existing 3.29.x entries; do NOT fabricate `.5`/`.6` headings — sequence jumps `3.29.7` → `3.29.4` at `CHANGELOG.md:27-29`), then `node --test test/release-identity.test.mjs`.

### Planning bookkeeping files

**`.planning/REQUIREMENTS.md`** — analog own lines:
- line `26`: `- [ ] **MED-05** (...)` → `[x]`
- line `64`: `| SEC-07 (MED-04, LOW-01..03) | 186 | Not started |` → `Complete`
- line `76`: `| Campaign close | 190 | Not started |` → `Complete` at close
- heading line `1` + line `5`: update counts/evidence if planner adds F15/F17 rows (10 medium + 10 low; requirement ledger remains stable IDs + mapping note — Pitfall 2/Open Q5).

**`.planning/ROADMAP.md`** — analog own lines:
- line `5`: milestone blurb says "9 medium + 11 low" → correct to measured 10 medium + 10 low (Pitfall 2)
- lines `28-32`: Phase 186 plans all `[ ]` → `[x]`
- lines `15-20`: phase status list; line `20` Phase 190 `[ ]` → `[x]` at close
- lines `88-95`: Phase 190 goal/SC/Plans (`TBD` at line `95`) → plan list + completion.
- Checkboxes for 187/188/189 already `[x]` (`33-40`).

**`.planning/PROJECT.md`** — analog own lines `1-15` (header last-updated, milestone goal "(9 medium + 11 low)" correction, "Shipped (this milestone…)" blocks) and `45-60` ("Next Milestone Goals" / standing candidates). At close: add v3.30 shipped record (mirror the Phase 189 block shape) and update header.

**`.planning/STATE.md`** — analog own lines `1-18` (frontmatter: milestone, current_phase, status, stopped_at, progress), `28-33` (Current Position), `36-42` (Milestone Phases table — currently stale v3.29 rows 179–182 "Not started"), `100-123` (Decisions, Session Continuity, Performance Metrics). Update position/status/phase table/next action at each step and at close.

**`.planning/MILESTONES.md`** — analog own lines `1-30` (per-milestone entry shape: heading `## vX.Y Name (Shipped: date)`, phases/plans count, bullet accomplishments). Note: file currently starts at v3.27 (twice, duplicated) and has **no v3.28/v3.29/v3.30 entries** — add a v3.30 shipped entry; record the missing v3.28/v3.29 entries as an observation or backfill only if planner confirms (don't fabricate history beyond D-05).

### Review disposition ledgers (185–189)

**Analog:** each ledger's own frontmatter + table; status vocabulary `open` / `fixed` / `skipped` / `deferred` (defined in 189 ledger footer).

- `185-REVIEW-DISPOSITION.md`: rows 18-25 — WR-01..03 fixed; IN-01/IN-02 open → `skipped`/`deferred` with one-line rationale (D-02); update frontmatter `counts`/status if applicable.
- `186-REVIEW-DISPOSITION.md`: rows 20-31 — CR-01/CR-02 → `fixed` with commit `48d741fc` (+ red `a2c6656e`) citations; WR-01..06 triage (186-05 summary line 170 explicitly says WR-01..06 remain out of scope — do NOT blanket-flip); WR-07 (gap closure row 36) test-strength warning + IN-01 (row 37) → `skipped`/`deferred` with rationale or fix substantive warnings red-first; update frontmatter `totals`.
- `187-REVIEW-DISPOSITION.md`: rows MAJ-01..04 → `fixed` citing `b89dd1e1`/`fdae9072`/`9301393a`/`dbdd44e4` (187-04) and named tests; MIN-01..05 → `skipped`/`deferred` with rationale; update frontmatter `open: 9` / `fixed: 0` etc.
- `188-REVIEW-DISPOSITION.md`: YAML frontmatter rows `WR-01..03` + `IN-01..02` → `fixed` (new commit + named tests) / `skipped|deferred` (info, rationale); CR-01/WR-04..07/IN-03 already `fixed`; update `open: 5` / totals.
- `189-REVIEW-DISPOSITION.md`: WR-01..03 fixed; IN-01..06 → `skipped`/`deferred` with rationale; update `open: 6`.

### Validation flips — `185/186/187-VALIDATION.md` + `190-VALIDATION.md`

**Target shape analog:** `188-VALIDATION.md:1-10` and validated tail:
```yaml
status: validated
nyquist_compliant: true
wave_0_complete: true
```
```markdown
## Validation Sign-Off
- [x] All tasks have `<automated>` verify or Wave 0 dependencies
...
**Approval:** validated YYYY-MM-DD (...)
---
## Validation Audit YYYY-MM-DD
| Metric | Count |
|--------|-------|
| Gaps found | 0 |
| Resolved | 0 |
| Escalated | 0 |
```
Current draft shape: `185-VALIDATION.md:6-8`, `186-VALIDATION.md:6-8`, `187-VALIDATION.md:6-8` (`status: draft`, `nyquist_compliant: false`, `wave_0_complete: false`). Pitfall 11: audit each row's test file/cell exists and is green before flipping; flip per-task statuses `⬜ pending` → `✅ green`, tick Wave-0/Sign-Off checkboxes, and add the audit table. `190-VALIDATION.md` is untracked (`git status --short`: `?? .planning/phases/190-campaign-close/190-VALIDATION.md`) — commit it and update its per-task statuses as work lands.

### New docs — `.planning/v3.30-MILESTONE-AUDIT.md`, `190-VERIFICATION.md`

**Milestone audit analog (composite):** `v3.24-MILESTONE-AUDIT.md:1-30` frontmatter shape:
```yaml
---
milestone: v3.24
audited: 2026-12-10
status: tech_debt
scores:
  requirements: 13/13
  phases: 8/8
  integration: 6/6
  flows: 6/6
...
```
plus `v3.28-CLOSURE-RECORD.md` sections: `## Measurement log` (`17`), `## Per-requirement disposition` (`36-52`), `## Tag facts` (`52-64`), `## Publish record` (`65-77`), `## Publish lineage` (`77+`). Include the 20-row ledger table (phase, fix commit, named regression test, status, audit severity), semgrep evidence, gate counts/exit codes, release/tag facts (measured candidate SHA, tag object id, `^{commit}` equality, `git ls-remote --tags origin v3.30.0`, `gh run list` docker-publish conclusion).

**Verification analog:** `.planning/phases/189-upload-retention-timer-gate/189-VERIFICATION.md` — frontmatter (`status: passed`, timestamp, etc. lines `1-56`) then title `58` and sections `Goal Achievement` (`65`), `Observable Truths` (`67`), `Deferred Items` (`86`), `Required Artifacts` (`103`), `Key Link Verification` (`115`), `Data-Flow Trace` (`129`), `Behavioral Spot-Checks` (`137`), `Requirements Coverage` (`152`), `Test Quality Audit` (`161`), `Decision Coverage` (`173`), `Anti-Patterns Found` (`177`), `Human Verification Required` (`189`), `Gaps Summary` (`193`).

### Evidence files — `.planning/phases/190-campaign-close/evidence/semgrep-auto.{json,err,exit}`

No in-repo analog (no prior `evidence/` directory found). Use the capture shape from `190-RESEARCH.md:417-427`:
```bash
set -o pipefail
mkdir -p .planning/phases/190-campaign-close/evidence
semgrep --config auto --json > .planning/phases/190-campaign-close/evidence/semgrep-auto.json 2> .planning/phases/190-campaign-close/evidence/semgrep-auto.err
printf 'exit=%s\n' "$?" > .planning/phases/190-campaign-close/evidence/semgrep-auto.exit
```
Use local `semgrep` binary (1.189.0) — `npx semgrep` exits 1 in this environment; record the command deviation in the milestone audit. `.semgrepignore` (`1-7`) excludes `.planning/`, `node_modules/`, `dist/`, `coverage/`, `src/lib/vendor/`, `docs/`, `public/vendor/`.

## Shared Patterns

### Keyed refusals — `fail(res, status, code, message, extra)`
**Source:** `server.js:7550`; call sites in every route excerpt above (`lastOwnerLeaves`, `needOwner`, `restoreArchiveMissing`, `pushDeviceLimit`, `backupRoleRequired`, `crossOriginRejected`, `tooManyAttempts`).
**Apply to:** all new/modified route guards. Throw a keyed error inside `db.tx` and map it in a surrounding `catch` (example `server.js:9198`, `9206-9209`) rather than returning early inside the tx body.

### Transaction-scoped reads — `db.tx(async scope => ...)`
**Source:** `db-adapter.mjs:783-786`; example `server.js:9193-9205`; PostgreSQL lock idiom `select 1 from users where id = ? for update` (`server.js:9195`).
**Apply to:** F15 owner-count guards and WR-02 device-cap. Only `scope.get`/`scope.run` inside the tx body; module-level `db.get` reads outside the tx are not serialized with it (Pitfall 8).

### Fail-closed per-run visibility predicate
**Source:** `server.js:12656-12686` (REST), `mcp.js:3237-3255` (MCP replica); application `server.js:12694`.
**Apply to:** every `backup_runs` reader/mutator in F17 (`/current`, manual/task history, rotation-preview, REST verify, MCP verify). Unparseable scope → false; instance tier stays `isInstanceAdmin` on REST (MCP instance posture unchanged per surface); dropped on read, keyed refusal before write on verify.

### Client aria-busy / pending idiom
**Source:** `src/actions/actions.js:2401-2408` (`done()` remove `is-loading` + `aria-busy`), `338-345` (`loadingBtn`), `2726-2735` (`refreshPushState`).
**Apply to:** `A.pushTest`, `A.pushEnableConfirm` — disable + `aria-busy="true"` before await, restore in `finally`; `await refreshPushState()` after state-mutating push actions.

### Red-first named regression cells
**Source:** `test/push-email-hygiene.test.mjs:1-21` header ("Red-first cells — the … cells FAIL against the pre-fix server"); naming `MED-07 D-01`, `LOW-05 CR-01`, `Red-MED-04`, `Red-LOW-02g [T-186-15]`.
**Apply to:** F15/F17/188 WR-01..03/D-08 cells — new test names cite the finding ID, fail against the pre-fix tree, pass after the fix; commit red first.

### Shared test harness
**Source:** `test/helpers/server.mjs:1-26` (`startServer`, `ADMIN`, `login`, `signup`, `withDb`, `client`); `test/push-email-hygiene.test.mjs:11-21` (module-level shared harness); `test/backup-rotation.test.mjs:44-52` (`makeBackupOp`); `test/mcp-ops.test.mjs:127-160` (`seedRun`).
**Apply to:** all new integration cells; no mocks for server behavior; `withDb` for direct row/audit assertions.

### Release identity four-surface gate
**Source:** `test/release-identity.test.mjs:33-55`, `77-94`; bump mechanics `test/release-identity.test.mjs:10-11` (`npm version --no-git-tag-version`).
**Apply to:** `package.json`, `package-lock.json` (root + `packages[""]`), `CHANGELOG.md` first heading, REL-01 pin literal — all 3.30.0 in the same release commit before tagging.

### Explicit-SHA annotated tag + publish confirmation
**Source:** `AGENTS.md` §Release tagging; `190-RESEARCH.md:302-315`; `v3.28-CLOSURE-RECORD.md:52-77`.
**Apply to:** tag the measured candidate SHA only (`git tag -a v3.30.0 -m "..." <sha>`), push branch then tag, verify `git cat-file -t v3.30.0`, `git rev-parse v3.30.0^{commit}`, `git ls-remote --tags origin v3.30.0`, and select the `gh run list` entry whose `headBranch` is `v3.30.0` before recording docker-publish conclusion.

## No Analog Found

| File | Role | Data Flow | Reason |
|------|------|-----------|--------|
| `.planning/phases/190-campaign-close/evidence/semgrep-auto.json` | evidence/tooling | file I/O | No prior semgrep/evidence artifact exists in the repo (`find .planning/phases -type d -name evidence` → empty; `grep -rl semgrep .planning` → only PROJECT.md/STATE.md prose). Planner uses `190-RESEARCH.md:417-427` capture shape. |
| `.planning/phases/190-campaign-close/evidence/semgrep-auto.err` | evidence/tooling | file I/O | Same — raw stderr capture, no analog. |
| `.planning/phases/190-campaign-close/evidence/semgrep-auto.exit` | evidence/tooling | file I/O | Same — exit status capture, no analog. |

**Composite-only analog (partial):** `.planning/v3.30-MILESTONE-AUDIT.md` — no prior *campaign-close* audit exists; compose frontmatter from `.planning/v3.24-MILESTONE-AUDIT.md:1-30` and release/tag sections from `.planning/v3.28-CLOSURE-RECORD.md:17-95`. The 20-row ledger layout is planner discretion (`190-CONTEXT.md:61`).

## Metadata

**Analog search scope:** repo root modules (`server.js`, `mcp.js`, `webhook-ssrf.js`, `db-adapter.mjs`), `src/` (`core/`, `actions/`, `pages/`), `test/` + `test/helpers/`, `.planning/` (phase artifacts, disposition ledgers, validation files, milestone audits/closure record), `.github/workflows/ci.yml`, `CHANGELOG.md`, `package.json`, `.semgrepignore`, audit evidence `~/security-audit-skill/Projects-Studio/run-1/`.
**Files scanned:** ~45 source/test/planning files; all cited analogs verified tracked via `git ls-files` (only `190-VALIDATION.md` untracked).
**Pattern extraction date:** 2026-12-16
**Baseline reference:** phase 189 gate `npm test` 3809 tests / 3775 pass / 0 fail / 34 skipped, exit 0; HEAD pre-190 `4a5967b9…`, local ahead of `origin/main` (33 at research time; re-measure before push).
