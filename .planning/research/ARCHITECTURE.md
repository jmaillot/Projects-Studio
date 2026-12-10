# Architecture Research — Projects Studio v3.27 Everything Carried

**Domain:** Integration research inside an existing hand-rolled Node monolith (`server.js`, 15,849 lines), vanilla-JS SPA (`src/`), dual-engine SQLite/Postgres data layer (`db-adapter.mjs`), MCP agent surface (`mcp.js`), and a sealed qualification pipeline (`scripts/qualify/`)
**Researched:** 2026-12-10
**Confidence:** HIGH for every integration point (all line numbers verified in the working tree at HEAD, v3.26.1); MEDIUM for the timer's stop-flow design (no implementation exists — the design is derived from three live precedents: `docFromClient`'s `timeAck`, `mcp.js` `writeDoc`, `updateDoc`); HIGH for the four status corrections below (verified by running the gates and reading the tests).

> Supersedes the v3.24 architecture research. The v3.24 content (flake/test-reliability seams) stays in git history and in the sealed milestone archives; it is not roadmap-relevant for v3.27.

---

## 0. Status corrections that change the plan

Four of the seven advertised workstreams are **closure work, not build work**. This is the single most important architectural finding of this milestone: the roadmap must not spend phases rebuilding what already ships.

| # | Workstream | Verified state today | Evidence | Roadmap consequence |
|---|---|---|---|---|
| 1 | Token-gate pins | **OPEN** — 5 of 6 `passTokenOk` sites have no named per-route behavioural case | `test/pass-token.test.mjs` (10 cases: MJ-01 general shape + HARD-01 webhook count) | Real work, test-only |
| 2 | Tag-rule amendment | **OPEN** — `AGENTS.md` still says "every session that pushes must tag" | repo `AGENTS.md` §Release tagging | Doc-only |
| 3 | Domain admission rules | **SHIPPED** at v3.0 Phases 75–76 | `domains.js` (97 lines), 6 door call sites, 55 tests, 3 keys ×5 locales, boot log, DEPLOY + wiki | Confirmation only; one optional new read endpoint |
| 4 | Start/stop timer | **OPEN** — genuinely new product code | no `timer` table, no route, no `src/core/timer.js` | The milestone's only real product code |
| 5 | Wiki debt sweep | **MOSTLY DISCHARGED** — search empty state, wiki e2e fence (`e2e/run-wiki.mjs`) and a *live* `switcherTarget` all exist | `src/wiki/search.js:183`, `e2e/run-wiki.mjs`, `src/core/wiki-site.js:76` + consumers | Adjudication + doc annotations |
| 6 | ESLint cleanup | **DISCHARGED** — `npx eslint .` → exit 0, no output; `npx prettier --check .` → clean (both re-run today) | verified this session | Annotation/closure only |
| 7 | FLK-03 / D89-01 reopen attempts | **OPEN as evidence work** — both terminal negatives are recorded with consumed triggers | `.planning/milestones/v3.23-phases/154…/evidence/FLK-03.md`, `158-ROUTE-D89.md` | Test/evidence-only; D89-01 needs an owner decision first |

**Consequence for build order:** the milestone is one product-code wave (the timer, plus an optional operator read for admission) surrounded by closure and evidence waves. See §8.

---

## 1. System overview — where the new work attaches

```text
┌────────────────────────── SPA (src/) ────────────────────────────┐
│ main.js boot ─ pollNotifs 30s ─ render()                          │
│ shell/layout.js renderTopbar()  ← NEW: global running-timer chip  │
│ features/time-drawer.js         ← MOD: start/stop control         │
│ core/store.js  pushNow()/commitTimeEntry()  ← MOD: shared ack     │
│ core/api.js    putWorkspace()/adoptRevision() ← MOD: timer calls  │
│ core/timer.js                   ← NEW: tick + reconcile           │
└───────────────┬───────────────────────────────────────────────────┘
                │ fetch (sameOrigin-gated mutations)
┌───────────────▼──────────── server.js handleApi (7223) ───────────┐
│ pass routes       7237 7250 7282 7303 7315 | webhook /test 9512    │
│ auth              7404 oidc/start · 7432 oidc/callback (JIT 7505)  │
│ signup           12995 (gate 13015)                               │
│ workspace doc    13135 GET · 13147 PUT → docFromClient (5211)      │
│ time export      13791                                            │
│ invites         14044 create (gate 14167) · 14292 accept (gates)   │
│ NEW timer family  (declared beside 13791)                          │
└───────────────┬───────────────────────────────────────────────────┘
                │ db.get / db.all / db.run / db.tx(scope)
┌───────────────▼──────────── db-adapter.mjs (1091) ────────────────┐
│ sqlite (node:sqlite) | pg pool      tx scope: get/all/run          │
│ SCHEMA text block server.js:505    task_fts sync in-tx (58/65)     │
└───────────────────────────────────────────────────────────────────┘
                │
┌───────────────▼──── domain funnels (pure, imported everywhere) ───┐
│ domains.js  SIGNUP_DOMAINS / INVITE_DOMAINS / emailDomainRefusal   │
│ src/core/time-entry-policy.js  diffTimeEntries/validateTimeFields  │
│ src/core/subtree.js            effectiveMinutes                    │
└───────────────────────────────────────────────────────────────────┘
                │
┌───────────────▼──────── qualification (scripts/qualify) ──────────┐
│ seal-candidate → proof → gate → verify-ledger → lane/contrast      │
└───────────────────────────────────────────────────────────────────┘
```

---

## 2. Component map — NEW vs MODIFIED vs UNTOUCHED

| Component | Class | Responsibility | Exact anchor |
|---|---|---|---|
| `time_timers` table | **NEW** | one running-state row per (workspace, user); survives reload/tab-close | add to `const SCHEMA` (`server.js:505`) |
| Timer route family (`/api/workspaces/:slug/timers`) | **NEW** | start / read-active / stop / discard | new block beside `timeExportMatch` (`server.js:13791`) |
| Timer stop write (tx-scoped doc mutation) | **NEW** | close row + append entry + activity + revision bump + FTS sync, one transaction | modelled on `mcp.js:424 writeDoc` |
| `src/core/timer.js` | **NEW** | 1 s derived-elapsed tick, visibility/workspace reconcile, server-clock offset | imported by `main.js` boot |
| `test/timers.test.mjs` | **NEW** | route contract, idempotency, rounding, cap, permission floor, dual-engine DDL | follows `test/domain-admission.test.mjs` harness style |
| `test/pass-token.test.mjs` | **MOD** | +5 named per-route cases | same file |
| `server.js` SCHEMA / `handleApi` / boot | **MOD** | table, routes, boot sweep of stale timers | 505, 7223, ~15760 |
| `updateDoc()` (`server.js:5521`) | **MOD (optional)** | accept a tx `scope` so it can be used inside `db.tx` on PG | default behaviour unchanged |
| `src/shell/layout.js` `renderTopbar()` (278) | **MOD** | global running-timer chip (between search and bell) | 278–288 |
| `src/features/time-drawer.js` | **MOD** | Start/Stop/Discard beside the preset ladder | `TIME_PRESETS` block |
| `src/core/store.js` | **MOD** | extract the `timeChanges` reconciliation loop (`commitTimeEntry`, `300–323`) into a shared `applyTimeChanges()` the timer stop also calls | 263–323 |
| `src/core/api.js` | **MOD** | `timerStart/timerActive/timerStop/timerDiscard`; `adoptRevision` on stop | 130 (`adoptRevision`), 797 (`putWorkspace`) |
| `test/helpers/time-machine-pins.mjs` | **MOD** | add the new `data-a` ids to the frozen `TIME_ACTIONS` set — keeps the legacy 634 byte-stable | `TIME_ACTIONS` |
| `src/locales/{en,fr,nl,de,es}.json` | **MOD** | timer strings + refusals ×5, same commit (`i18n:scan` prebuild) | — |
| `AGENTS.md` | **MOD** | tag rule scoped to code-bearing pushes | repo root |
| `domains.js` | **UNTOUCHED** | the admission funnel is complete | — |
| `mergeClientDoc` time branch (`server.js:2384–2625`) | **UNTOUCHED** | client PUT path keeps its `timeAck` contract | — |
| `src/core/project-time.js`, `src/core/subtree.js`, xlsx export, MCP `log_time`/`task_time`/`workspace_time_report` | **UNTOUCHED** | timer stop produces an ordinary entry, so every reader lights up for free | — |

**The hard rule this map encodes:** *entries stay entries*. A separate timer-entry shape would force every reader (`subtreeTimeEntries`, `project-time.js`, MCP `task_time`, the project Time tab, xlsx export) to branch, and re-open the D4 double-count discipline. A timer is `started_at` plus a promise to write one normal row.

---

## 3. Integration point A — domain admission (confirmation, not construction)

### 3.1 The six doors, as wired today

| Door | Handler / anchor | List consulted | Refusal code | Status |
|---|---|---|---|---|
| Self-serve signup | `POST /api/auth/signup` (`12995`) → gate `13015` | `SIGNUP_DOMAINS` | `signupDomainNotAllowed` | shipped |
| Invite create (UI) | `wsInviteMatch` (`14044`) → gate `14160–14167`, per-email | `INVITE_DOMAINS` | `inviteDomainNotAllowed` | shipped |
| Invite create (MCP) | `mcp.js:1311–1315` (`invite_member`) | `INVITE_DOMAINS` | `inviteDomainNotAllowed` | shipped |
| Invite accept — row gate | `acceptMatch` (`14292`) → `14348` | `INVITE_DOMAINS` | `inviteDomainNoLonger` | shipped |
| Invite accept — link-only body | `14380` (before `createUser`) | `INVITE_DOMAINS` | `inviteDomainNoLonger` | shipped |
| Invite accept — link-only session | `14398` (CR-01 fix) | `INVITE_DOMAINS` | `inviteDomainNoLonger` | shipped |
| OIDC JIT (fresh provision only) | `oidc/callback` (`7432`) → `7505–7519`, gate `7512` | `SIGNUP_DOMAINS` | generic `sso=error` (no oracle) + domain-only `logInfo` | shipped |
| SSO invite reconcile | `7944–7946` (filter, non-consuming) | `INVITE_DOMAINS` | silent filter | shipped |

Funnel: `domains.js` — `parseDomainList` (tri-state: `undefined → null` fail-open, `'' → empty Set` deny-all, `'*' → WILDCARD`), `emailFromEmail` (NFKC + `lastIndexOf('@')`), `emailDomainRefusal` (`{code,message}|null`). Boot-frozen at module load, so `mcp.js` and `server.js` share the *same Set objects* — that is what makes the MCP door structurally non-bypassable.

### 3.2 The only new code worth considering

An operator read-only "effective policy" surface. If approved at discuss-phase:

- **NEW route:** `GET /api/auth/operator/admission` in the operator route family (`server.js:9594–10593`), gated `isInstanceAdmin` exactly like `operatorUsersMatch`, returning **booleans/domains only** (`signup: {mode: 'off'|'deny-all'|'allow-all'|'list', domains:[…]}`, same for invite, plus `inviteSource: 'own'|'inherit'`). Reuse `domainListLog`'s classification logic (`15771`) — extract it, do not duplicate it.
- **MODIFIED:** one read-only card on the Governance page (Svelte-free, plain markup) — this moves `data-a`/`data-v` pins, so it must join a code wave (see §8).
- **Hard constraint:** never on `/api/config` (anonymous) and never echoing an email (D-04 no-policy-reveal, D-09 PII ban).

If not approved, the workstream is an evidence walk plus two doc clarifications (`.env.example` and DEPLOY: `''` = deny-all, `*` = allow-all) — **zero product bytes**.

---

## 4. Integration point B — the timer (the milestone's only product code)

### 4.1 Storage — a new table, never the workspace doc

Time entries live as `timeEntries: [{id, memberId, minutes, date, note, created, updated}]` **inside the workspace doc JSON** (`workspaces.doc`, `server.js:580–591`), written through `PUT /api/workspaces/:slug` (`13147`) → `docFromClient` (`5211`) → `mergeClientDoc` (`2061`) → `diffTimeEntries` (`src/core/time-entry-policy.js`). The doc write is **whole-document, optimistic-concurrency** (`revision` compare at `13178`), and the client debounces it (`src/core/store.js:192–212`, 450 ms).

Therefore a running timer **cannot** live in the doc: it is user-scoped, cross-task, and a doc splice would serialize every concurrent editor behind a timer start — and a background tab's `pagehide` flush (`store.js` `flushNow`) could clobber it.

**NEW table** (append to `const SCHEMA`, `server.js:505`):

```sql
create table if not exists time_timers (
  id           text primary key,
  workspace_id text not null references workspaces(id) on delete cascade,
  user_id      text not null references users(id) on delete cascade,
  member_id    text,
  project_id   text not null,
  task_id      text not null,
  subtask_id   text,
  started_at   integer not null,
  stopped_at   integer,
  ended_reason text,           /* 'stopped' | 'discarded' | 'abandoned' */
  minutes      integer,
  entry_id     text,           /* the entry this timer wrote, when stopped */
  note         text,
  created_at   integer not null,
  updated_at   integer not null
);
create index if not exists time_timers_user_open on time_timers(workspace_id, user_id, stopped_at);
```

Rationale for `time_timers` over the `active_timers` name floated in FEATURES.md: keeping stopped rows costs nothing, gives an honest audit trail, and supplies exactly the data the deferred "forgotten-timer nudge" trigger needs (`ended_reason = 'abandoned'` counts).

**One-open-timer invariant.** Enforce with a partial unique index — the strongest form and the one that survives concurrency:

```sql
create unique index if not exists time_timers_one_open
  on time_timers(workspace_id, user_id) where stopped_at is null;
```

Both engines support partial indexes, **but no partial index exists in this schema today** — so this is a first-use and needs an explicit `test/db-adapter.test.mjs` case on both backends (plus the pg-contrast lane). If the planner prefers zero new DDL surface, the fallback is a conditional insert inside `db.tx` (`insert … where not exists (select 1 … where stopped_at is null)`) — weaker under PG read-committed, so pair it with a retry on the second-insert refusal. Recommendation: **partial index + tx guard as belt-and-braces.**

### 4.2 HTTP surface — four routes, one family

Declared beside the time-export route (`server.js:13791`), all `requireWorkspace(req,res,slug,'member')` (`7087`) + `sameOrigin(req)` (`6866`) for mutations:

| Route | Semantics |
|---|---|
| `POST /api/workspaces/:slug/timers` | Start. Body `{task, subtask?, note?}`. **Idempotent**: if an open timer exists for this (workspace,user) and the same target, return it (`200`, `created:false`); if a different target, `409 timerAlreadyRunning` with the running target so the client can offer "switch". Never auto-stop silently. |
| `GET /api/workspaces/:slug/timers/active` | The caller's open timer + `serverNow`. Used at workspace entry and on `visibilitychange` — this is the "survives reload/crashed tab" leg. |
| `POST /api/workspaces/:slug/timers/:id/stop` | Stop → writes one entry (§4.3). Idempotent: an already-stopped id returns the same ack instead of a second entry. |
| `DELETE /api/workspaces/:slug/timers/:id` | Discard. No entry, no activity row (symmetric to a delete, armed in the UI). |

Permission floor: `Can edit` on the project through the server's own resolvers — `projectPermFor(proj, actorId, memberTeams, role)` with `memberTeams = await teamsOfMember(wsId, actorId, membership)`. Exactly the MCP `log_time` gate (`mcp.js:2870–2878`); no new permission machinery, no admin bypass.

### 4.3 The stop flow — the one place an architecture mistake is likely

Two traps:

1. **Atomicity.** "Close the timer row" + "append the entry" + "append the activity row" + "bump the revision" must commit or roll back together, or a retry double-logs.
2. **PG tx scope.** `db.tx(fn)` hands back a `scope` with `get/all/run` (`db-adapter.mjs:726–762`). On Postgres, **module-level `db.run` inside a tx body lands OUTSIDE the checked-out client** (documented at `db-adapter.mjs:790–795`, Pitfall 2). `updateDoc()` (`server.js:5521`) uses module-level `db.get`/`db.run`, so **it cannot be used inside the timer's transaction** without either adding a `scope` option or writing the tx-scoped variant.

Preferred shape (modelled on `mcp.js:424 writeDoc`, which is already the proven tx-scoped doc mutation). Sketch — the planner must add `TIME_MAX_MINUTES` to the `server.js:71` import from `src/core/time-entry-policy.js`:

```js
const ack = await db.tx(async scope => {
  const t = await scope.get('select * from time_timers where id=? and workspace_id=? and user_id=?', [id, ws.id, ctx.user.id]);
  if (!t) return { code: 'timerNotFound' };
  if (t.stopped_at) return { already: t };                       // idempotent replay
  const wsRow = await scope.get('select * from workspaces where id=?', [ws.id]);
  const storedDoc = JSON.parse(wsRow.doc);
  const doc = JSON.parse(wsRow.doc);
  const actorId = ctx.membership.member_id || null;
  if (!actorId) return { code: TIME_ERR.forbidden };             // identity is never fabricated (log_time precedent)
  const node = findNodeById(doc, t.task_id, t.subtask_id);       // local helper, mcp.js tasksOf/projectsOf pattern (mcp.js:588–589)
  const proj = (doc.data.projects || []).find(p => p?.id === t.project_id);
  const perm = projectPermFor(proj, actorId, await teamsOfMember(ws.id, actorId, ctx.membership), ctx.membership.role);
  if (perm !== 'Can edit' && perm !== 'Full access') return { code: TIME_ERR.forbidden };
  const stamp = now();
  const elapsedMin = Math.round((stamp - t.started_at) / 60000);
  if (elapsedMin > TIME_MAX_MINUTES) return { code: 'timerTooLong', minutes: elapsedMin };  // 1440 cap: keep-or-discard prompt
  const minutes = Math.max(1, elapsedMin);                       // floor at 1, never 0
  const today = timeToday((doc.data.members || []).find(m => m?.id === actorId)?.tz || null, stamp);
  const verdict = diffTimeEntries({ prev: node.timeEntries || [], incoming: [{ minutes, date: today, note: t.note }],
                                    actorId, isAdmin: false, today, stamp, mint: uid, requireActor: true, appendOnly: true });
  if (!verdict.ok || verdict.refusals.length) return { code: verdict.refusals[0]?.code || TIME_ERR.invalid };
  node.timeEntries = verdict.rows;
  const act = { id: uid(), by: actorId, verb: 'loggedTimeOn', task: t.task_id, project: t.project_id, at: stamp,
                extra: { kind: 'timeSet', minutes } };           // reuse the existing verb — no new vocabulary
  doc.data.activity.unshift(act);
  await scope.run('update workspaces set doc=?, revision=revision+1, updated_at=? where id=?', [JSON.stringify(doc), stamp, ws.id]);
  await syncTaskFts(scope, ws.id, storedDoc, doc);                // in-tx, D-07 — never after commit
  await scope.run('update time_timers set stopped_at=?, ended_reason=?, minutes=?, entry_id=?, updated_at=? where id=?',
                  [stamp, 'stopped', minutes, verdict.changes[0].id, stamp, t.id]);
  return { revision: wsRow.revision + 1, change: { task: t.task_id, subtask: t.subtask_id || null, id: verdict.changes[0].id,
                                                   entry: verdict.changes[0].entry, activity: act } };
});
MCP.emit(ws.id, 'workspace-changed');                              // post-commit, `updateDoc`'s 129-02 discipline
return json(res, 200, ack.already ? ack : { revision: ack.revision, timeChanges: [ack.change] });
```

Why `timeChanges` and not a bespoke payload: that is **already the doc-PUT ack contract** (`server.js:13280–13288` → `src/core/store.js:304–323`). Reusing it means the SPA's reconciliation loop can be factored once (`applyTimeChanges`) and both the client PUT and the timer stop converge on the same merge code — no second entry-merge implementation, no second source of truth for "what the server accepted".

**Revision trap (must be in the plan):** the stop bumps `workspaces.revision`. The client holds the old one; its next debounced `push()` would 409 and set `S.ui.conflict`, freezing the app (`store.js:203`). The stop response therefore must carry `revision`, and the client must call `adoptRevision(res.data)` (`src/core/api.js:130`) before any further write. Sequence on the client: if `hasPendingChanges()` → `pushNow()` first, then stop, then adopt + merge.

**Cross-midnight:** `date` = the actor's day **at stop**, unless discuss-phase prefers the start day. `timeToday(tz, stamp)` takes the stamp, so the choice is one argument — but it must be decided, documented, and tested (a single entry can only carry one date).

### 4.4 SPA — tick locally, reconcile rarely

| Piece | Design |
|---|---|
| Elapsed display | 1 s `setInterval` **derived** from `started_at` + a server/client offset captured from the `start`/`active` response (`serverNow`). Never a per-tick network call, never a per-tick DB write. |
| Placement | `renderTopbar()` (`src/shell/layout.js:278`) for the global chip (the user navigates away from the task); the start/stop button in `src/features/time-drawer.js` beside `TIME_PRESETS`. |
| Reconcile triggers | workspace entry (the `hydrateViews` precedent, `src/core/viewSync.js`), `visibilitychange`, and a 60 s low-frequency `GET …/timers/active` — **not** the 30 s `pollNotifs` cadence (that one is hydration-heavy and skips on pending changes). |
| Render discipline | The ticker must not call `render()` (a full SPA re-render per second). It updates one text node by id, the same way `backupPollTick` (`src/actions/actions.js:5162`, 1 s) drives progress. |
| Pins | New `data-a` ids (`timeTimer`, `timeTimerStop`, …) join `TIME_ACTIONS` in `test/helpers/time-machine-pins.mjs`, so the legacy `data-a = 634` / `data-v = 96` / `data-r = 64` pins (`test/i18n-shell.test.mjs:355–357`) stay byte-stable. Adding them to the legacy count instead is the anti-pattern. |
| Locales | All strings keyed ×5 in the same commit (`i18n:scan` runs at prebuild). Refusals: `timerAlreadyRunning`, `timerTooLong`, `timerNotFound`, `timeEntryForbidden` (reuse). |

### 4.5 Abandoned timers — boot sweep + honest prompt

House idiom: `sweepStale*` at boot + an `unref()`'d interval (`server.js:15620–15690`: backup staging, stale runs, restore lock). Add `sweepStaleTimers()`: mark `stopped_at = null` rows older than a bound (e.g. 12 h) as `ended_reason='abandoned'` **without writing any entry**, then surface "you had a timer running since X — log it or discard?" on next `GET …/active`. Never auto-log a 3-day timer as 1440 minutes; the 1440 cap returning `timerTooLong` is the second line of defence.

This is deliberately *not* a new scheduler: the sweep is one `UPDATE … WHERE started_at < ? AND stopped_at IS NULL` at boot plus a low-frequency `setInterval`, and the interval callback keeps the mandatory try/catch + promise `.catch` + `.unref()` (an uncaught throw or rejection in a `setInterval` kills the process — stated at `15685`, `15713`, `15728`).

### 4.6 MCP surface — defer, and here is the cost if not

`tools/list` is pinned at **64** (`test/mcp.test.mjs:2439–2442`). A `timer_start`/`timer_stop` pair is `64 → 66`, plus `docs/MCP.md`, the EN/FR wiki manuals, and schema/i18n work. Timer state is interactive and per-session; an agent gains little. **Recommendation: no timer MCP tools in v3.27.** Note the deferral explicitly so the pin count does not drift by accident.

---

## 5. Integration point C — per-route token-gate pins (test-only)

### 5.1 The inventory, exactly

| Route | Line | Env var | Header | Named case today |
|---|---|---|---|---|
| `POST /api/internal/reminder-pass` | `7237` | `REMINDER_TEST_TOKEN` | `x-reminder-token` | none (MJ-01 shape only) |
| `POST /api/internal/webhook-pass` | `7250` | `WEBHOOK_TEST_TOKEN` | `x-webhook-token` | HARD-01 (count + precheck) |
| `POST /api/internal/email-pass` | `7282` | `EMAIL_TEST_TOKEN` | `x-email-token` | none |
| `POST /api/internal/backup-scheduler-pass` | `7303` | `BACKUP_TEST_TOKEN` | `x-backup-token` | none |
| `POST /api/internal/backup-rotation-pass` | `7315` | `BACKUP_TEST_TOKEN` | `x-backup-token` | none |
| webhook `/test` (project route) | `9512` | `WEBHOOK_TEST_TOKEN` | `x-webhook-token` | HARD-01 |

`restore-probe` (`7333`) is the deliberate outlier: a plain `!==` compare, out of scope by D-05 — **a pin asserting it stays a plain compare** is the honest 5th case if the milestone counts to five, since counting `passTokenOk` sites alone gives four un-pinned routes.

### 5.2 What a named case must assert

Each case boots the real server (`test/helpers/server.mjs`, which accepts per-server `env`) and asserts, per route:

1. Unset env → `404 {code:'notFound'}` with a body byte-identical to an unknown path (no oracle).
2. Env set, header missing / wrong / correct-prefix-wrong-suffix → same `404` body.
3. Env set, correct header → the pass actually runs (observable side-effect).
4. **Cross-route isolation:** `x-reminder-token` must not open the email/backup routes. This is the case the current suite lacks and the one that would catch a future copy-paste that reuses one env var across two routes.
5. Backup pair: the two backup routes share **one** env var — a case proving both open with it and that rotation stays independently reachable.

All test-only: no product bytes, suite count grows (record the +N per file in the milestone's decision doc, per the `170-DECISION-Q1.md` precedent).

---

## 6. Data-flow changes

### 6.1 Timer start → stop (new path, additive)

```
[drawer/topbar click]
   → POST …/timers            → time_timers row (started_at = server now)
   → response {id, started_at, serverNow, target}
[tab reload / second device]
   → GET …/timers/active      → same row; elapsed = serverNow − started_at (local tick)
[Stop click]
   → pushNow() if pending     → (doc PUT mutex settles)
   → POST …/timers/:id/stop
        └─ db.tx(scope): close row + append entry + activity + revision++ + syncTaskFts
   → {revision, timeChanges:[…]}
   → adoptRevision + applyTimeChanges + local snapshot (no re-push)
```

Every existing reader (`subtreeTimeEntries`, `project-time.js`, MCP `task_time`/`workspace_time_report`, Time tab, xlsx export) sees a normal entry — **zero reader changes**.

### 6.2 Invite accept (existing path, unchanged)

```
POST /api/invites/:token/accept
   → row gate (14348)  →  body/link gate (14380)  →  session gate (14398)
   → createUser → addMembership → doc updateDoc(ws, …grant…) → wsRevision in response
```

Confirmation work must re-read this order, not re-implement it: the three gates are ordered deliberately (row before write, body before `createUser`, session for link-only) and are non-consuming on refusal.

---

## 7. Patterns to follow / anti-patterns

### Follow

- **Funnel purity.** New admission or time rules go in a pure module (`domains.js`, `src/core/time-entry-policy.js`), imported by both `server.js` and `mcp.js`, with no `process.env` reads inside the matcher (`parseDomainList` takes `raw` + `name`).
- **Claim + idempotency.** The backup scheduler's at-most-once claim (`next_run_at` compare-and-update) is the model for "one open timer" and for stop replay.
- **Tx scope for every in-tx write.** `scope.get/run` always; `syncTaskFts(scope, …)` always (`db-adapter.mjs:790`, D-07).
- **Post-commit emit.** `MCP.emit(workspaceId,'workspace-changed')` outside the transaction (`updateDoc` `129-02`).
- **Frozen pin sets.** New `data-a` ids join `TIME_ACTIONS`; legacy counts never move for a new surface.
- **Keyed refusals ×5 locales, same commit.**
- **Sweep + `unref()` + double catch** for any interval.

### Anti-patterns (each would be a real defect here)

| Anti-pattern | Why it breaks |
|---|---|
| Store the running timer in `workspaces.doc` | Whole-document PUT + revision compare serialize every editor behind a timer start; a background tab's `pagehide` flush can clobber it. |
| Per-second/per-minute server writes for elapsed time | SQLite write contention + PG round-trips + WAL churn for fully derivable data. Persist `started_at` once. |
| `db.run` instead of `scope.run` inside the stop transaction | On PG the write lands outside the tx client: partial commits, orphan rows, a real WAL-02-class bug. |
| A second entry shape (`timerEntries`) | Breaks the D4 double-count discipline; forces every reader to branch. |
| Client-computed minutes sent to the server | Repeats the client-side-spawn lesson; the server owns `memberId`, `created/updated`, and the clock. |
| Bumping the legacy `634` pin for new timer ids | Turns a frozen-set into a running counter; the house pattern is `TIME_ACTIONS`. |
| Serving admission policy on `/api/config` | Anonymous policy reveal (D-04). Operator-scoped only. |
| Runtime-editable domain lists | Boot-frozen is the safety property (D-02 no-oracle); a compromised session must not open admission. |
| Auto-stopping a running timer on a new start | Silent data loss; return `409 timerAlreadyRunning` and let the UI ask. |

---

## 8. Build order across the seven workstreams

**Re-freeze economics first.** The gate is sealed **once per milestone** (the Phase 170 pattern: one integrated row at a frozen candidate — currently `3576 tests / 3542 pass / 0 fail / 34 skipped`, HEAD `v3.26.1` adds the 2 pass-token cases). Any test addition moves the counts; any product byte move invalidates the sealed-evidence byte-identity check (1,273 files) and the FLK/D89 evidence captures. So the cost driver is not "how many phases", it is **how many distinct candidates get sealed**, and whether evidence runs point at a candidate that later changes.

| Wave | Workstreams | Gate impact | Why here |
|---|---|---|---|
| **0 — Closure & scope** (parallel, no product bytes) | W2 tag-rule (`AGENTS.md`), W6 eslint closure (annotation), W5 wiki debt adjudication (annotate-only), W3 admission **confirmation walk** | none (docs/`.planning` only, unless wiki markup changes — then pin-check) | Removes four workstreams from the code path *before* planning; the milestone may shrink honestly. Doc-only pushes are exactly what W2 legalizes. |
| **1 — Pins** (test-only) | W1 per-route token pins (+5 cases) | suite count only | Independent of everything else; gives the milestone an early honest green and locks the gate surface before product code lands. |
| **2 — The one product-code wave** | W4 timer (schema + routes + SPA + sweep + locales + tests); W3's operator admission GET **only if approved** | schema, routes, SPA, pins, locales | All product bytes in one wave → **one** seal. Bundling the optional operator read here (rather than its own phase) avoids a second re-freeze for one GET + one card. |
| **3 — Evidence at the sealed candidate** | W7 FLK-03 / D89-01 reopen attempts | none (evidence append-only) | Evidence must be captured at the candidate that ships. FLK-03 re-runs `test/groups-config-api.test.mjs:195` under concurrency-2 load; D89-01 needs a fresh **owner decision** first (trigger consumed) — a discuss-phase gate, not a plan task. |
| **4 — Qualification & release** | integrated gate row, ledger verify, tag | the seal | One seal, one tag. |

**Dependency notes.**

- W1 and W4 are disjoint (test files vs product); they *could* run in parallel, but W1 is hours of work and de-risks W4 by proving the harness — land it first.
- W3 and W4 are architecturally independent (no shared seam) — if the operator GET is approved, its only coupling to W4 is wave placement for the seal.
- W5/W6 must not touch `src/` markup, or they stop being wave-0 (pin movement). If a wiki markup fix is genuinely required, move it into wave 2.
- W7 is strictly last: a FLK-03 "fresh evidence" run against a candidate that is then changed by the timer is worthless, and re-running it costs ~1,465 boots.
- **D89-01 is a decision, not a plan task.** Owner must re-authorize a discriminating bundle or explicitly re-affirm the terminal verdict; write the decision into the phase's CONTEXT before any run.

**Per-workstream test accounting.** Record `+N cases` per file for each wave (the `170-DECISION-Q1.md` allowance discipline). W1 and W4 both change the counts; the seal row must show predicted = observed.

---

## 9. Risks, unknowns, and what must be decided at discuss-phase

| # | Item | Why it matters | Suggested disposition |
|---|---|---|---|
| R1 | Partial unique index is a first-use of its kind in this schema | A silent DDL divergence between SQLite and PG would surface only in the pg-contrast lane | Add a `db-adapter` case on both backends; pg-contrast in the wave |
| R2 | `updateDoc` cannot be reused inside a timer tx without a `scope` option | The stop flow is the one place a partial write would be a real bug | Either add the optional `scope` param (one function, default unchanged) or keep the tx-scoped variant local to the timer route |
| R3 | Rounding/cap/midnight policy is a product decision, not an implementation detail | A 20 s timer logging 0 minutes, or a 3-day timer logging 1440, are both user-visible defects | Decide in discuss-phase: nearest-minute with floor 1; >1440 → refuse + keep/discard prompt; entry dated **stop day** unless overturned |
| R4 | `data-a` pin movement if the operator admission card is approved | Pin churn in a closure milestone is avoidable | Approve/defer the card at discuss-phase; if approved, it rides wave 2 and joins the legacy pin with a D-12 same-commit annotation |
| R5 | Count ambiguity in "5 remaining pin sites" | The roadmap's SC will not be satisfiable against a fuzzy count | Count as: 4 `passTokenOk` routes without a named case + 1 `restore-probe` stays-plain-compare case |
| R6 | Wiki debt: `switcherTarget` is *not* dead any more | A closure phase that "deletes dead code" would break `test/wiki-i18n.test.mjs` | Adjudicate each of the four v3.17 items against current code before writing any change |
| R7 | Timer has no usage evidence (seed trigger unmet) | Owner-authorized early surfacing is recorded, but the success metric is unset | Set an explicit post-ship signal (timer-created entries vs preset entries in the same window) so the seed can be judged, not just closed |

---

## Sources

All verified in-tree at HEAD `v3.26.1` on 2026-12-10:

- `server.js` — SCHEMA (505), `sameOrigin` (6866), `requireWorkspace` (7087), pass routes (7237/7250/7282/7303/7315), webhook `/test` (9512), `restore-probe` (7333), OIDC callback (7432) with JIT gate (7505–7519) and invite reconcile (7944–7946), doc GET/PUT (13135/13147) + revision compare (13178) + `timeChanges` ack (13280), time-export (13791), invite create (14044, gate 14167), invite accept (14292, gates 14348/14380/14398), signup (12995, gate 13015), `updateDoc` (5521), `wsRevision` (5544), `docFromClient` (5211), `mergeClientDoc` (2061), boot sweeps (15620–15690), boot domain log (15771–15781)
- `domains.js` (97 lines), `mcp.js` (invite door 1311–1315, `loadDoc` 411, `writeDoc` 424, `log_time` 2819–2903), `db-adapter.mjs` (`tx` scope 726–762, PG pitfall note 790–795)
- `src/core/store.js` (`push` 192, `pushNow` 221, `commitTimeEntry` 263–323, `flushNow`, `applyDoc`), `src/core/api.js` (`adoptRevision` 130, `putWorkspace` 797), `src/shell/layout.js` (`renderTopbar` 278), `src/features/time-drawer.js`, `src/actions/actions.js` (1 s `backupPollTick` 5162), `src/core/time-entry-policy.js`, `src/core/project-time.js`
- Tests: `test/pass-token.test.mjs` (10 cases), `test/domain-admission.test.mjs` (~37) + `-sso` (~18), `test/i18n-shell.test.mjs:355–357` (634/96/64), `test/helpers/time-machine-pins.mjs`, `test/mcp.test.mjs:2439–2442` (64 tools), `test/activity-verbs.test.mjs` (verb vocabulary + `act.verb.*` ×5), `test/helpers/server.mjs`
- Evidence/protocol: `.planning/milestones/v3.23-phases/154…/evidence/FLK-03.md` (`test/groups-config-api.test.mjs:195`, `EADDRINUSE 127.0.0.1:35055`), `158-ROUTE-D89.md` (SC1 unmet, trigger consumed)
- Gates re-run this session: `npx eslint .` → exit 0, no output; `npx prettier --check .` → clean
- Sibling research: `.planning/research/FEATURES.md` (v3.27) — same status correction, feature-level detail

---

*Architecture research for: Projects Studio v3.27 "Everything Carried"*
*Researched: 2026-12-10*