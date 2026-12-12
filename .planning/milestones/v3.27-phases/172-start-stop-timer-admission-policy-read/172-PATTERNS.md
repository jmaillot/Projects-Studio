# Phase 172: Start/Stop Timer & Admission Policy Read - Pattern Map

**Mapped:** 2026-12-11
**Files analyzed:** 10 (5 modified, 3 new tests, 2 new SPA components)
**Analogs found:** 10 / 10

## File Classification

| New/Modified File | Role | Data Flow | Closest Analog | Match Quality |
|-------------------|------|-----------|----------------|---------------|
| `server.js` — `time_timers` DDL in SCHEMA + epoch registration (modify) | model/migration | CRUD | `server.js:810-849` email_outbox/group_mappings DDL; `db-adapter.mjs:567-580` PG_EPOCH_COLUMNS | exact |
| `db-adapter.mjs` — SQLITE_SCHEMA mirror (modify) | model/migration | CRUD | `db-adapter.mjs:174-561` SQLITE_SCHEMA + mirror test `test/db-adapter.test.mjs:244` | exact |
| `server.js` — timer start/stop/switch routes (modify) | controller | request-response + CRUD | `server.js:13791-13806` timeExport route shape; `server.js:4352-4431` scoped `db.tx` pattern | exact |
| `server.js` — admission-policy GET (modify) | controller | request-response | `server.js:13293-13298` PATCH route ctx+sameOrigin shape; `server.js:1495-1546` is_instance_admin check | exact |
| `server.js` — boot-sweep abandonment (modify) | service | batch | `server.js` stale-sweep discipline (`sweepStaleBackupStaging`/`sweepStaleRestoreRuns` imports :105-128) | role-match |
| `src/core/api.js` — startTimer/stopTimer + adoptRevision (modify) | service | request-response | `src/core/api.js:824-837` setMember/removeMember (adopt on ok) vs `:838-845` setMemberTeams (deliberate no-adopt) | exact |
| `src/components/timer-button.js` (new) | component | event-driven (delegated) | `src/components/time-chip.js` (whole file, 36 lines) | exact |
| `src/components/timer-bar.js` (new) | component | event-driven (interval + visibility) | `src/actions/actions.js:4148-4192` startAwaitPoll/stopAwaitPoll (interval + visibilitychange + teardown); `src/core/store.js:366-371` visibilitychange flush | exact |
| `src/views/*.js` — bar mount + route-change teardown (modify) | component | event-driven | existing view mount lifecycle (esc/t/ic imports per time-chip.js) | role-match |
| `src/locales/{en,fr,es,de,nl}.json` + `test/helpers/time-machine-pins.mjs` (modify) | config/test-helper | — | `time-machine-pins.mjs:19-27` frozen set | exact |
| `test/time-timer.test.mjs` (new) | test | integration | `test/time-entries.test.mjs` (server.mjs harness, withDb introspection) | exact |
| `test/admission-policy.test.mjs` (new) | test | integration | `test/time-entries.test.mjs` harness + 403/404 pins per `test/i18n-shell.test.mjs:433` site-pinning style | role-match |
| `test/time-timer-client.test.mjs` (new) | test | static/DOM | `test/creation-gate-client.test.mjs` (client-surface static/DOM precedent) | role-match |

All analogs verified git-tracked (`git ls-files` non-empty for every path named).

## Pattern Assignments

### `server.js` — `time_timers` DDL (model, CRUD)

**Analog:** `server.js:810-825` (email_outbox DDL, the canonical comment-custody style)

```js
create table if not exists email_outbox (
  id               text primary key,
  workspace_id     text not null,
  ...
  created_at       integer not null,
  delivered_at     integer
);
create index if not exists email_outbox_due on email_outbox(status, next_attempt_at);
```

Copy the style: table comment block above with phase/decision tags, `create table if not exists`, epoch column as `integer not null`, and a sibling `create unique index if not exists` (see `group_mappings_pair` at :849). The partial unique index for the timer follows the index-statement form; keep the clause identical in both engines (the nocase-strip transform at `db-adapter.mjs:589` does not affect it — no `collate nocase` in the index).

**Epoch registration:** `PG_EPOCH_COLUMNS` is a `new Set([...])` at `db-adapter.mjs:567-580` (pg widens those columns to bigint at :591). `started_at` is **already registered** (:577) — the timer's `started_at` column reuses it for free; add nothing unless you introduce a differently-named epoch column. The DDL itself lives in `server.js` SCHEMA; `db-adapter.mjs` SQLITE_SCHEMA (:174-561) mirrors it verbatim modulo comments — mirror-sync test `test/db-adapter.test.mjs:244` fails on drift.

### `server.js` — timer routes (controller, request-response)

**Analog (route shape):** `server.js:13791-13806` (time-export)

```js
const timeExportMatch = pathname.match(/^\/api\/workspaces\/([a-z0-9-]{2,40})\/projects\/([A-Za-z0-9_-]{1,64})\/time-export$/);
if (timeExportMatch && method === 'POST') {
  const ctx = await requireWorkspace(req, res, timeExportMatch[1], 'viewer');
  if (!ctx) return;
  if (!sameOrigin(req)) return fail(res, 403, 'crossOriginRejected', 'Cross-origin request rejected');
  const body = await readJson(req);
  // strict body validation: reject unknown fields, keyed 400s via fail()
```

Copy: `pathname.match` regex (house slug regex `[a-z0-9-]{2,40}`), `requireWorkspace(req, res, slug, 'member'|'viewer')` ctx guard, `sameOrigin` check, `readJson`, strict field validation with keyed `fail()` responses.

**Analog (scoped tx write):** `server.js:4352-4431` (settleRestoreRunTerminal)

```js
const claimsEligible = await (async () => {
  try {
    return await db.tx(async scope => {
      const res = await scope.run(terminalSql, terminalParams);
      if (!res.changes) return false; // terminal transition already consumed
      return handleRestoreRunOutcome(scope, ...);
    });
  } catch (err) { ... }
})();
```

Copy: ONE `db.tx(async scope => …)` per timer mutation, only `scope.get/scope.all/scope.run` inside (never global writer calls — pg lands them outside the checked-out client). The terminal-guard style `where id = ? and status = 'open'` (D-89-28 precedent, "changes zero rows and claims nothing") maps directly to the stop transition guard.

**Unique-violation catch:** use the exported classifier verbatim — `db-adapter.mjs:96-100`:

```js
export function isUniqueViolation(err) {
  if (!err) return false;
  if (err.code === '23505') return true;
  return /UNIQUE constraint failed|duplicate key value violates unique constraint/i.test(String(err.message || ''));
}
```

Resolves research A1: the exported symbol IS `isUniqueViolation`. Import it in server.js; on a second concurrent start, catch → return the already-running timer (SC1), rethrow anything else.

**Analog (ack contract):** `server.js:13284-13289` (Phase 143 doc-PUT response — the stop route returns this shape verbatim):

```js
return json(res, 200, {
  revision: revision + 1,
  updatedAt: t,
  ...(allRefused143.length ? { refused: allRefused143 } : {}),
  ...(timeAck.changes.length ? { timeChanges: timeAck.changes } : {}),
});
```

The stop entry itself rides the existing time funnel (`src/core/time-entry-policy.js` canonical `{ id, minutes, date, note: '', created, updated }`; `TIME_MAX_MINUTES = 1440` already frozen) — never `updateDoc`.

### `server.js` — admission-policy GET (controller, request-response)

**Analog (guard):** `server.js:1495-1496` — the is_instance_admin check precedent:

```js
const user = await db.get('select is_instance_admin from users where id = ?', [userId]);
if (!user || !user.is_instance_admin || !SUPER_ACCESS) return rows;
```

For the GET: authenticated non-instance-admin → keyed 403; anonymous/unauthenticated → 404 (parity with workspace-viewer redaction). Route shape = time-export match pattern above, under a NEW `/api/admin/...` namespace (none exists today — planner creates it). Recommended: `GET /api/admin/admission-policy`.

**Analog (payload source):** `server.js:328` import — `import { SIGNUP_DOMAINS, INVITE_DOMAINS, emailDomainRefusal, emailFromEmail, isWildcardList } from './domains.js';` and the tri-state in `domains.js:16-30` (`undefined → null` off, empty Set deny-all, `WILDCARD = new Set(['*'])` allow-all). Map each list to `{ allowed: bool, domains: ['company.com' | '*'] }` with the wildcard sentinel passed through verbatim (D-05).

**Anti-analog (what NOT to widen):** `/api/config` boolean-exposure custody rules, `server.js:236-253` — "The raw values never leave these consts" — the admission GET is a separate admin route; `/api/config` stays untouched.

### `server.js` — boot-sweep abandonment (service, batch)

**Analog:** the stale-sweep imports/discipline at `server.js:105-128` (`sweepStaleBackupStaging`, `sweepStaleRestoreStaging`, `sweepStaleRestoreRuns`) — idempotent boot-time sweeps with an explicit WHERE clause (see the nullable-marker WHERE discipline commented at :985, :1210). The timer sweep: one boot pass, `update time_timers set status='abandoned' where status='open' and started_at < ?` (now − 1440 min), **no entry written** (D-04), no heartbeat column.

### `src/core/api.js` — timer client calls (service, request-response)

**Analog (adopt-on-ok):** `src/core/api.js:824-837`:

```js
async setMember(userId, patch) {
  const slug = state.workspace?.slug;
  if (!slug) return { ok: false, status: 0, error: t('err.noWorkspaceLoaded') };
  const r = await call('PATCH', `/api/workspaces/${encodeURIComponent(slug)}/members/${encodeURIComponent(userId)}`, patch);
  if (r.ok) adoptRevision(r.data);
  return r;
},
```

`adoptRevision` itself (`:130-133`):

```js
function adoptRevision(data) {
  const revision = Number(data?.revision);
  if (Number.isInteger(revision) && revision > 0) api.revision = revision;
}
```

The **stop** call MUST adopt (`if (r.ok) adoptRevision(r.data);` — a stale revision makes the next PUT 409). The **start** call must NOT adopt if it does not edit the doc; the deliberate-skip comment style is at `:838-840` ("…so there is deliberately no adoptRevision here (revokeInvite precedent)"). Note `:840` and `:848` are the two existing deliberate-skips — the stop route must not be added to that family.

### `src/components/timer-button.js` (new, component, delegated event)

**Analog:** `src/components/time-chip.js` (whole file — read it in full, 36 lines):

```js
import { esc } from '../core/utils.js';
import { t, fmtMinutes } from '../core/i18n.js';
import { ic } from '../core/icons.js';
import { effectiveMinutes } from '../core/subtree.js';

export function timeChip(task, opt = {}) {
  ...
  return `<button type="button" class="${opt.cls || ''}" data-a="timeOpenTask" data-id="${esc(task.id)}" data-focus="time" aria-label="${label}">${ic('timer', 12)}${esc(fmtMinutes(total))}</button>`;
}
```

Copy: esc/t/ic import block, `data-a="<frozen-id>"` + `data-id` native button contract, `aria-label` via `t('a11y.…', {name})`, delegation resolution by `events.js` (`e.target.closest('[data-a]')`, innermost wins). New `data-a` ids (`timerStart`/`timerStop` or planner-chosen) MUST join `TIME_ACTIONS` (`test/helpers/time-machine-pins.mjs:19-27`) with legacy pin counts byte-stable, and the accessible-name/verb keys must land in all five locales in the same commit (i18n-shell :433 pins every data-a site; i18n-toast :311 verb-triple pin).

### `src/components/timer-bar.js` (new, component, interval + visibility)

**Analog:** `src/actions/actions.js:4148-4192` (startAwaitPoll/stopAwaitPoll — the house module-level timer + teardown discipline):

```js
let awaitTimer = null;
let awaitVisibleHandler = null;
export function stopAwaitPoll() {
  if (awaitTimer) { clearInterval(awaitTimer); awaitTimer = null; }
  if (awaitVisibleHandler) {
    document.removeEventListener('visibilitychange', awaitVisibleHandler);
    awaitVisibleHandler = null;
  }
}
const awaitTick = async () => {
  if (document.hidden) return; // visible-tab only (WSG-10)
  ...
};
export function startAwaitPoll() {
  if (awaitTimer) return;
  awaitTimer = setInterval(awaitTick, 15000);
  awaitVisibleHandler = () => { if (!document.hidden) awaitTick(); };
  document.addEventListener('visibilitychange', awaitVisibleHandler);
  awaitTick();
}
```

Copy: module-level `let timer/handler` pair, symmetric start/stop exports, removeEventListener teardown, `document.hidden` guard. For the bar: 1 s interval, tick updates ONE text node with `now - started_at` (never accumulate), and per D-01 the tick skips while hidden (elapsed still derives from `started_at` so no drift). The visibilitychange listener precedent at `src/core/store.js:366-371` shows the minimal inline form if preferred. Bar teardown on route change mirrors `stopAwaitPoll` being called on view-exit (:4145 "torn down on entry, on sign-out … no leaked probe").

### View mount + locales/pins

- Bar mount/teardown in `src/views/*.js` follows each view's existing mount lifecycle; imports are `esc`/`t`/`ic` per the chip.
- Locale keys: `src/locales/{en,fr,es,de,nl}.json` — all five in the same commit; follow existing `a11y.*` / verb-toast key shapes.
- `TIME_ACTIONS` extension: append the new ids as commented set members (style per `:19-27`), legacy counts untouched via `legacyActionSites()`.

### `test/time-timer.test.mjs` (new, test, integration)

**Analog:** `test/time-entries.test.mjs` (header + harness, :1-50 read):

```js
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { ADMIN, inviteToken, login, signup, startServer, withDb } from './helpers/server.mjs';
...
let server;
...
before(async () => {
  server = await startServer();
  owner = (await login(server.base, ADMIN.email, ADMIN.password)).client;
```

Copy: helpers/server.mjs harness (startServer/login/client.get/post), `withDb(server.dbPath, db => db.prepare(...))` for direct table introspection (timer rows are SQL — this is how you assert `time_timers` state), `localParts` from `../tz.js` for date attribution assertions. Concurrency test: two parallel start calls → one open row + SC1 running-timer response (unique-violation catch), on both engines per STATE.md dual-engine discipline (source-shaped mirror test where live pg is unavailable, per `test/db-adapter.test.mjs`).

### `test/admission-policy.test.mjs` (new, test, integration)

Same harness. Pins: 403 (authenticated non-instance-admin), 404 (anonymous), payload shape = booleans + two plain arrays, wildcard `["*"]` verbatim when allow-all, and a negative scan: no email anywhere in the response JSON; assert `/api/config` body unchanged (D-06).

### `test/time-timer-client.test.mjs` (new, test, static/DOM)

**Analog:** `test/creation-gate-client.test.mjs` — the house client-surface precedent (static-source assertions + DOM harness; it is also the file actions.js:4142 cites for the A2 visibilitychange unit pin). Pin: bar markup, elapsed-from-`started_at` derivation, teardown call sites, hidden-tab skip, workspace-scoped visibility.

## Shared Patterns

### Route skeleton
**Source:** `server.js:13791-13798`
**Apply to:** timer routes AND admission GET
pathname.match regex → requireWorkspace/actor guard → if (!ctx) return → sameOrigin → fail() keyed errors only.

### Scoped tx
**Source:** `server.js:4352-4431`
**Apply to:** every timer mutation (start/switch/stop/sweep-claim)
One `db.tx` per mutation; only `scope.get/all/run` inside; guarded UPDATE transitions check `res.changes`.

### Dual-engine DDL mirror
**Source:** `server.js:810-849` + `db-adapter.mjs:174-561` + `:567-580`
**Apply to:** `time_timers` table + partial unique index
Both schema blocks in the same task; `started_at` already in PG_EPOCH_COLUMNS; mirror-sync test enforces parity.

### Ack contract + revision adoption
**Source:** `server.js:13284-13289` / `src/core/api.js:130-133, 824-837`
**Apply to:** stop route response + stop client call — verbatim `{revision, updatedAt, refused?, timeChanges?}` and `if (r.ok) adoptRevision(r.data)`.

### Delegated action contract
**Source:** `src/components/time-chip.js:31-36` + `test/helpers/time-machine-pins.mjs:19-27`
**Apply to:** row button; join TIME_ACTIONS; ×5 locales in the same commit.

### Visibility/teardown discipline
**Source:** `src/actions/actions.js:4148-4192` (+ `src/core/store.js:366-371`)
**Apply to:** running bar — module timer + handler pair, symmetric stop, hidden-tab skip, no leaks.

### Custody / payload minimization
**Source:** `server.js:236-253` (config custody), `:7514-7517` (domain-only, never full email)
**Apply to:** admission GET — booleans + lists only, `/api/config` untouched, generic refusal copy elsewhere.

## No Analog Found

| File | Role | Data Flow | Reason |
|------|------|-----------|--------|
| `/api/admin` namespace itself | route-namespace | request-response | No admin-namespaced route exists yet — the time-export match pattern is the shape, but the namespace is new (planner creates it; SC6/D-06). |

## Metadata

**Analog search scope:** `server.js` (targeted ranges), `db-adapter.mjs`, `src/components/`, `src/core/`, `src/actions/actions.js`, `src/views/`, `test/` (harnesses), `test/helpers/`
**Files scanned:** ~14
**Pattern extraction date:** 2026-12-11
