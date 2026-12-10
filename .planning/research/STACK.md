# Stack Research — v3.27 "Everything Carried"

**Domain:** zero-dependency, self-hosted, multi-tenant PM workspace (hand-rolled Node server + Vite SPA + dual-engine SQLite/Postgres)
**Researched:** 2026-12-10
**Confidence:** HIGH (every claim below is either read out of this repo or verified against the Node v24 API docs)

## Verdict (read this first)

**Zero new runtime dependencies, zero new dev dependencies, zero build-step changes, no lockfile movement.**
All four v3.27 items fit the shipped stack. Two of them need *no* code-stack work at all, one needs
one additive DDL table plus two or three routes on the existing hand-rolled router, and two are
test/script-only.

| v3.27 item | Stack verdict | New deps | New runtime surface |
|---|---|---|---|
| Domain admission rules (SEED-261119-f3w) | **Already shipped in v3.0** — `domains.js` is the funnel, all five doors + MCP are wired | None | None (verification/pin work only) |
| Start/stop timer (SEED-261203-7kp) | Existing stack suffices; **one storage decision** (DB row vs doc field) | None | 1 table (dual-engine DDL) + 2–3 routes + client tick |
| Per-route `passTokenOk` regression pins | `node:test` + source-scan pattern already exists | None | Test files only |
| FLK-03 / D89-01 reopen attempts | `scripts/qualify` verb CLI already exists | None | At most one new verb module |

The single genuinely open stack question in this milestone is **where the timer's ticking state lives**.
That decision is argued in §2b below, with the zero-DDL fallback named and bounded.

## Recommended Stack (unchanged — verified in place)

### Core technologies

| Technology | Version | Purpose | Why it holds for this milestone |
|---|---|---|---|
| Node.js | `>=24` (`engines`), verified on **v24.21.0** | Runtime for server, tests, qualify scripts | Provides every built-in the four items need: `node:sqlite`, `node:crypto`, `node:test`, `node:fs`, `node:child_process` |
| `node:http` | built-in | The hand-rolled server (`server.js`) | Timer routes are three more regex match blocks in the existing dispatch chain — no framework |
| `node:sqlite` → `DatabaseSync` | built-in, **Stability 1.2 — Release candidate** in v24 docs | Default engine behind `db-adapter.mjs` | Already the storage engine for ~25 tables; a timer table is one more `create table if not exists` |
| `pg` (npm, existing) | `^8.23.1` | Postgres engine, loaded *only* when `DB_URL` is a `postgres://` URL | The timer table needs no pg-specific code beyond one epoch-column registration |
| Vanilla JS SPA + Vite | `vite ^8.3.8` | Client (`src/`), no framework | Timer UI is a `setInterval` + delegated action ids, exactly like the existing backup/restore pollers |
| `node:test` + `node:assert/strict` | built-in | ~3576-case suite | `mock.timers` (incl. `Date`) makes timer tests deterministic with no wall-clock waiting |
| `node:crypto` | built-in | `randomUUID` id minting, sha256 token digests | `uid()` (`server.js:1267`) and `pass-token.mjs` already ride it |

### Supporting libraries

| Library | Version | Purpose | When to use |
|---|---|---|---|
| *(none)* | — | — | The project has no runtime dependency for any of these concerns, and this milestone adds none |

### Development tools (existing; nothing added)

| Tool | Purpose | Notes |
|---|---|---|
| `node --test --test-concurrency=2 --test-timeout=120000 test/*.test.mjs` | The gate | New suites are `test/<name>.test.mjs`, discovered by the same glob |
| `test/helpers/server.mjs` (`startServer`, `signup`, `login`, `inviteToken`, `withDb`) | Real-server fixtures | Reuse verbatim for per-route token pins and timer route tests |
| `test/helpers/time-machine-pins.mjs` | Freezes the new `data-a` ids out of the legacy 634-site pin | The timer's action ids must be added to `TIME_ACTIONS` (or a sibling set) or the i18n pins move |
| `test/helpers/time-keys.mjs` | Time-surface locale-key fixtures | Same discipline applies to the timer's new keys |
| `scripts/qualify.mjs` (`npm run qualify -- <verb>`) | Qualification CLI | Frozen `VERBS` map, lazy `await import()`, node built-ins only |
| `eslint`, `prettier` | Lint/format gates | Unchanged |

## Feature 1 — Domain admission rules: NO STACK WORK, and that is the finding

The seed's own frontmatter reads `status: implemented (v3.0 Phases 75-76, shipped 2026-11-19 — door matrix DP-1..DP-5, owner-validated design realized)`. The code confirms it end to end:

| Door | Rule | Verified site |
|---|---|---|
| DP-1 self-serve signup | `SIGNUP_DOMAINS` | `server.js:13015` |
| DP-2 invite create (batch, per-email, pre-transaction) | `INVITE_DOMAINS` | `server.js:14167` |
| DP-3 invite accept — stored row | `INVITE_DOMAINS` | `server.js:14349` |
| DP-3 invite accept — link-only body email | `INVITE_DOMAINS` | `server.js:14380` |
| DP-3 invite accept — signed-in session email (CR-01) | `INVITE_DOMAINS` | `server.js:14398` |
| DP-4 OIDC JIT (fresh-provision arm only, after `email_verified`) | `SIGNUP_DOMAINS` | `server.js:7512` |
| DP-5 SSO pending-invite reconciliation filter | `INVITE_DOMAINS` | `server.js:7946` |
| MCP `invite_member` (no bypass lane) | `INVITE_DOMAINS` | `mcp.js:1314` |

The shared machinery is `domains.js`: `canonicalizeDomain` (trim → NFKC → lowercase → trailing-dot strip), `emailFromEmail` (NFKC **before** `lastIndexOf('@')`), `parseDomainList` (tri-state: `undefined` → `null` fail-open, `''` → empty Set deny-all, lone `'*'` → wildcard Set, malformed entries warn-and-clean), and `emailDomainRefusal` (exact `Set.has`, never suffix matching). Boot-frozen at module load — tightening requires a restart, by design.

**Stack conclusion.** Adding a library here would *weaken* the design: the whole point is one canonicalizer used by every door, with exact membership matching. `String.prototype.normalize('NFKC')` and `Set` are language built-ins, not dependencies. Nothing to install, nothing to build.

**What the milestone should actually do.** Treat this item as *verification + discharge bookkeeping*, not implementation:
- Re-run `test/domain-admission.test.mjs` and `test/domain-admission-sso.test.mjs` (door matrix, inheritance, accept-time tightening, member immunity, subdomain non-match, empty-default fail-open, wildcard).
- Note in the milestone record that the `invite edit` door named in the seed has **no route to gate** — the invite lifecycle here is create / list / delete / accept (`server.js:14044-14275`), with no PATCH. If the owner wants an invite-edit route, that is a product decision with its own plan, not a stack gap.
- Note that the pending-invitations **listing** route deliberately does not consult the funnel (Phase 76 plan assumption A2: `GET …/invites` is a read projection, not a door; `server.js:7946` is the SSO *reconcile* filter) — an intentional no-oracle posture, not a hole.

## Feature 2 — Start/stop timer: existing stack suffices; the decision is storage

### 2a. What already exists (and therefore must be reused, not rebuilt)

| Concern | Existing seam | Consequence for the timer |
|---|---|---|
| Entry shape/validation | `src/core/time-entry-policy.js` — `validateTimeFields` (1–1440 min, `YYYY-MM-DD`, never the actor's future, note ≤500), `timeToday(tz, nowMs)`, `TIME_ERR` codes | Stop-timer entries go through the **same** validator; no new rules, no new refusal codes unless a genuinely new failure mode appears |
| Write funnel | `diffTimeEntries({ …, appendOnly })` (D-144-3) — append-only accepts exactly one authored row with no id and preserves stored rows verbatim | A timer stop is *precisely* an append-only log; the MCP `log_time` path already proves it |
| Id minting | `mint: uid` at `server.js:2460`, `uid = () => crypto.randomUUID()` (`:1267`) | UUIDs satisfy `TIME_ID_RE = /^[A-Za-z0-9_-]{1,64}$/` |
| Authorization | `projectPermFor(p, memberId, teams, role)` (`server.js:1814`), and the merged-doc time gate at `server.js:~2400-2440` (archived project holds everything below admin) | Timer start/stop must run through the same gate or the entry will be silently held |
| Client commit | `commitTimeEntry` in `src/core/store.js` (optimistic row + `pushNow` + `timeChanges`/`refused` reconciliation) | Reuse for a "log & stop" path; do not invent a second client→entry path |
| Timezone | `tz.js` `localParts` / `timeToday` — the ONE local-time funnel (D-16) | Day-boundary splitting is a pure loop over this funnel |

### 2b. The one stack decision: `running_timers` table vs document field

The SPA persists by **whole-document PUT with a revision compare-and-set**: a mismatch returns 409 and `push()` sets `S.ui.conflict = true`, after which the client **stops writing entirely** (`src/core/store.js:190-215`). Every accepted write also bumps `workspaces.revision`, runs the FTS diff, and fires `MCP.emit(workspaceId, 'workspace-changed')` (`server.js:5521-5537`).

That makes "put the ticking state in the doc" a sharp trade: any per-tick or per-heartbeat write rides a CAS that can freeze a co-editing user's client, and it charges FTS/revision work for a timer beat.

**Recommendation: a single-row-per-user table, not a document field.**

```sql
create table if not exists running_timers (
  user_id      text primary key references users(id) on delete cascade,
  workspace_id text not null,
  task_id      text not null,
  subtask_id   text,
  started_at   integer not null,
  heartbeat_at integer,
  note         text not null default ''
);
```

Why this shape:
- `user_id` as PK gives the "one running timer per member" invariant for free, on both engines — no scan of every task to enforce it.
- Start/stop writes never touch `workspaces.doc`, so they cannot 409 a co-editor and never bump the workspace revision.
- Cross-workspace awareness becomes possible (a member's timer keeps running while they look at another workspace), which is the honest model for a timer.
- Abandonment detection is a cheap query (`started_at`/`heartbeat_at` age), not a doc scan.
- `started_at` is **already** in `PG_EPOCH_COLUMNS` (`db-adapter.mjs:567-580`) so pg widens it to `bigint` automatically. **`heartbeat_at` is not — it must be added to that Set or pg will overflow 32-bit `integer` at `Date.now()` (~1.79e12) and the first heartbeat will throw.**

Dual-engine obligations for this table (all mechanical, all pinned by tests):
1. Add it to **`server.js` `SCHEMA`** *and* **`db-adapter.mjs` `SQLITE_SCHEMA`** — the mirror-sync test (`test/db-adapter.test.mjs`) exists precisely to catch a one-sided edit.
2. Register every epoch-ms column in `PG_EPOCH_COLUMNS`.
3. Keep the SQL in portable common form: `?` placeholders, no `insert or replace` (unless a `PG_CONFLICT_TARGETS` entry is added), `on conflict … do update`/`do nothing` is fine on both engines.
4. pg decodes `int8` as a string by default — the adapter already overrides the parser to `Number` (`:1024`), so epoch values arrive as numbers on both backends. Do not read a bigint column outside the adapter.

**Zero-DDL fallback (Option A), and when it wins.** A `data.timers` map in the doc, holding `{ memberId: { taskId, subtaskId, startedAt } }`. It needs no table, no routes and no migration, and stop can clear the entry in the *same* doc write that logs the minutes. It costs: revision churn on start/stop, a new `mergeClientDoc` hold rule (otherwise a co-editor's stale PUT can erase someone else's timer), cross-workspace blindness, and no PK-level "one timer per user". Choose it only if the owner wants zero DDL and a strictly single-workspace timer; otherwise the table is the better fit for a multi-tenant workspace.

### 2c. Built-ins to use, and the version-sensitive caveats

- **`Date.now()` for `started_at`** — wall clock, survives restarts, is what every other timestamp in this codebase uses. Do **not** persist `performance.now()` (monotonic but meaningless across processes/restarts).
- **`performance.now()` only if** you measure an in-process duration you never persist. Not required here; elapsed = `Date.now() - started_at`.
- **Elapsed → minutes is not enough.** `TIME_MAX_MINUTES = 1440` and `validateTimeFields` refuses a future date, so a timer left running past midnight (or past 24h) must be **split per the actor's local day** into multiple entries. That is a pure loop calling `localParts(tz, instant)` from `tz.js` — no date library, and it must not introduce a second time model (D-16).
- **Clamp the clock jump.** NTP/DST-chasing wall-clock adjustments can make `now - started_at` negative or absurd. Clamp to `[0, …]` and, if a span exceeds the 24h cap, route it through the same day-split (or an explicit "discard" prompt) rather than letting the validator 400 the stop.
- **Client ticking = one `setInterval`, recomputed from the server's `started_at`.** The house pattern is `setInterval(…, 1000)` for the backup/restore poll (`src/actions/actions.js:5162`) and `30000` for the dashboard, torn down through `ROUTE_TEARDOWN` (`src/shell/render.js:77`) and paused on `document.visibilitychange`. Never accumulate elapsed locally by counting ticks — a backgrounded tab throttles timers and sleeping laptops jump.
- **No SSE to the SPA.** There is no `EventSource` anywhere in `src/`; `MCP.emit` feeds MCP sessions only (`mcp.js:279-320`). Cross-device timer freshness therefore rides the existing hydrate/poll path. That is sufficient for a timer and avoids inventing a second transport.
- **`node:test` `mock.timers`** supports `apis: ['Date', 'setTimeout']`; `tick(ms)` advances `Date.now()`, so timer expiry/splitting tests are deterministic with no real waiting. Caveat from the docs: the mock tracks the **global** `setTimeout`, not destructured imports — keep timer code on the global (or inject the clock, as `time-entry-policy.js` already does with `nowMs`).

### 2d. Concrete integration points

- **Routes:** add match blocks in the dispatch chain next to `wsInviteMatch` (`server.js:14044`), e.g. `GET /api/timer`, `POST /api/timer/start`, `POST /api/timer/stop`. Authorize with `currentUser(req)` + `membershipOf(ws.id, user.id)` and `projectPermFor(...) >= 'Can edit'` — the same predicate the doc time gate uses.
- **Stop:** server-side append via `diffTimeEntries({ appendOnly: true, mint: uid, actorId: memberId, today: timeToday(tz) })`, then clear the row with a compare-and-set (`delete from running_timers where user_id = ? and started_at = ?`) so a double-submit cannot double-log. Clear only after the entry write commits; a stale row is recoverable, a lost span is not.
- **Client:** new action ids (`timerStart`, `timerStop`, `timerDiscard`) must be registered as `A`/`IN` handlers and added to the frozen time-machine action set or the 634-site legacy `data-a` pin moves (that pin is asserted in `test/i18n-shell.test.mjs` and `test/i18n-toast.test.mjs`, both counting through `test/helpers/time-machine-pins.mjs`).
- **Locales:** every new label/refusal lands in all five catalogues (`en/fr/nl/de/es`) in the same commit — `npm run i18n:scan` is a prebuild gate and the pending allow-list is contractually `[]`.
- **Demo mode:** gate the UI on `api.enabled` (the `timeAccess` precedent) — local/demo mode has no time authority and must not pretend to tick server-side state.

## Feature 3 — Per-route `passTokenOk` regression pins: test-only, zero new tooling

The helper already exists and is already unit-tested: `pass-token.mjs` hashes both sides with `crypto.createHash('sha256')` and compares the fixed 32-byte digests via `crypto.timingSafeEqual`, then adds `equal && Boolean(envValue)` so an unset env never authenticates. Six `passTokenOk(` call sites are live:

| Route | Env var | Site | Currently named by |
|---|---|---|---|
| reminder pass | `REMINDER_TEST_TOKEN` | `server.js:7237` | MJ-01 general shape only |
| webhook pass (entry guard) | `WEBHOOK_TEST_TOKEN` | `server.js:7250` | HARD-01 count + MJ-01 |
| email pass | `EMAIL_TEST_TOKEN` | `server.js:7282` | MJ-01 general shape only |
| backup scheduler pass | `BACKUP_TEST_TOKEN` | `server.js:7303` | MJ-01 general shape only |
| backup rotation pass | `BACKUP_TEST_TOKEN` | `server.js:7315` | MJ-01 general shape only |
| webhook `/test` second layer (no early return — computes `testTokenRejected` and gates the fetch/lookup/now injection hooks) | `WEBHOOK_TEST_TOKEN` | `server.js:9512` | HARD-01 count + MJ-01 |

That is the milestone's "5 remaining": the two `WEBHOOK_TEST_TOKEN` gates already have a named HARD-01 case in `test/pass-token.test.mjs`, leaving reminder, email, scheduler and rotation (plus the webhook entry guard's own behaviour) to pin per route. Today those are covered only by the *general* MJ-01 sweep asserting that every `passTokenOk(` site carries an unset-env precheck.

**Stack:** `node:test` + `node:assert/strict` + global `fetch` + the existing `startServer` helper. Two viable shapes, both dependency-free:
1. **Real-route HTTP cases** — start a server with each token env set, call the route with correct / wrong / missing headers, assert 200 vs 401 (and that an unset env is refused *before* the compare). This is the honest pin and reuses `test/helpers/server.mjs`.
2. **Source-scan pins** — `node:fs.readFileSync(server.js)` + a per-route regex asserting the gate pair `if (!process.env.X || !passTokenOk(req.headers['x-…'], process.env.X))` appears exactly once at the named line region. This is the `test/pass-token.test.mjs` idiom already in the repo, and it survives route reordering better than line numbers.

Use shape 1 for behaviour, shape 2 for "the gate was not silently dropped". Both are plain files in `test/`.

**Explicitly not needed:** supertest, nock, `undici` — global `fetch` and the helper are already the project's HTTP test path.

## Feature 4 — FLK-03 / D89-01 reopen attempts: qualify verbs, not new tooling

`scripts/qualify.mjs` is a zero-dependency verb router: frozen `VERBS` map, lazy `await import()` per verb, `invokedDirectly` guard so importing never executes. Existing verbs cover the whole reopen loop: `seal-candidate`, `gate`, `proof`, `lane`, `contrast`, `verify-ledger`, `audit-sc1`. Every verb module under `scripts/qualify/` imports only node built-ins (`node:fs`, `node:path`, `node:url`, `node:crypto`, `node:os`, `node:net`, `node:child_process` — `spawn`/`spawnSync`/`execFileSync`).

**Stack conclusion:** reopening FLK-03 or D89-01 is a sequence of existing verb invocations plus sealed, append-only evidence files. If a new evidence format is genuinely required, add **one** module under `scripts/qualify/` and register it in `VERBS` — that is a code seam, not a dependency. Do not add a test runner, a reporter, a charting library or a TAP parser: `parseTapSummary`/`LaneRunner` already live in `lane-runner.mjs`.

Caveat: `qualify.mjs` states "Later plans may not edit this file (two plans must never write one file)". A new verb therefore implies a **single owner of the `VERBS` edit** in the phase plan — a scheduling constraint, not a stack one.

## What NOT to add

| Avoid | Why | Use instead |
|---|---|---|
| `luxon` / `dayjs` / `date-fns` / `moment` | The project has exactly one local-time model (`tz.js` `localParts`, D-16) and one calendar predicate (`isTimeDate`). A second time library would fork the midnight boundary — the single most bug-prone seam in time tracking. `moment` is also formally deprecated. | `Date`, `Intl`, and `tz.js` |
| `uuid` / `nanoid` | `crypto.randomUUID()` is already the id minter (`server.js:1267`) and satisfies `TIME_ID_RE` | `uid()` |
| `ws` / `socket.io` / an SSE library | There is no client `EventSource` in the SPA; the MCP SSE stream is hand-rolled on `node:http` (`mcp.js:222-260`). Adding a realtime transport is an architecture change for one timer, not a stack need. | Hydrate/poll (existing) |
| `express` / `koa` / `fastify` | `server.js` is the router *and* the auth funnel (`ctx` resolution, same-origin checks, rate limiting). Swapping frameworks is a rewrite of the security posture. | Regex match blocks in the dispatch chain |
| `better-sqlite3` / `sqlite3` / an ORM (Prisma, Drizzle, Knex) | `db-adapter.mjs` is the deliberate dual-engine facade over `node:sqlite`/`pg` with a literal-aware SQL rewriter and per-dialect branch sites pinned by tests. A native module breaks zero-dep *and* the bootstrap story; an ORM breaks the portable-common-SQL rule (D-10). | `get`/`all`/`run`/`tx` + raw SQL |
| `zod` / `yup` / `joi` | Validation is hand-rolled keyed-refusal funnels (`emailDomainRefusal`, `validateGuestInviteShape`, `validateTimeFields`, `webhookValidateBody`) whose return shape *is* the locale contract | The existing funnel pattern |
| `supertest` / `nock` / `sinon` | `node:test` ships `mock.fn`, `mock.method`, `mock.timers` (including `Date`); `fetch` is global | Built-in test tools + `test/helpers/server.mjs` |
| `croner` / `node-cron` | The 5-field cron subset is already hand-rolled and DST-tested (`export/cron.js`, 18-test matrix) | `parseCron` / `nextRunAt` |
| Any i18n runtime | Catalogues are plain JSON ×5 with `registerCatalogue`/`tFor`; `i18n:scan` is a build gate | The existing catalogue + scan |
| `TypeScript` / `tsx` / a bundler change | Vite builds the SPA from plain JS; introducing a type layer changes the build, the lint config and every test import | JSDoc where useful |
| `redis` / `memcached` / an in-memory timer store | A timer that dies with the process is exactly the failure the seed warns about; the row must be durable | `running_timers` row (SQLite or PG) |

## Stack patterns by variant

**If the owner accepts one additive migration (recommended):**
- `running_timers` table (dual DDL + `PG_EPOCH_COLUMNS` registration).
- Server-authoritative start/stop, entry written server-side in append-only mode.
- Because the timer survives reload, crash, device switch and workspace switch.

**If the milestone is declared "zero DDL":**
- Timer state in the doc (`data.timers`), a `mergeClientDoc` hold rule to keep co-editors from erasing it, and stop clearing it in the same PUT.
- Because there is no migration and no new route — at the cost of revision churn, cross-workspace blindness and one more merge rule to audit.

**If the timer UI ships before the server side:**
- Do not. The seed is explicit: "no client-only state, per the recurrence lesson". A client-only timer is the exact defect class this project has spent milestones removing.

**If an abandoned timer is found at load:**
- Reconcile **lazily** on the next timer GET (no new scheduler, no boot cost), and let the user choose keep/discard. A periodic sweep is available later by riding an existing pass (backup scheduler precedent) if the product needs nagging.

## Version compatibility

| Package / API | Compatible with | Notes |
|---|---|---|
| `node:sqlite` (Stability 1.2 — Release candidate) | Node 24.x | Not yet "stable" in the docs. The API used here (`DatabaseSync`, `prepare`, `run/get/all`, `exec`, `close`) is documented and exercised by 25+ existing tables; the `timeout` constructor option landed in **v24.0.0**. Still: no experimental flags are required, and the adapter isolates any future churn to one file. |
| `node:test` `mock.timers` | Node 24.x | `apis: ['Date','setTimeout']` + `tick(ms)`; docs warn that destructured `setTimeout` imports are not tracked by the mock |
| `crypto.timingSafeEqual` | all | **Throws on unequal buffer lengths** — that is why `pass-token.mjs` compares sha256 digests, never raw strings. Do not "simplify" it away. |
| `pg` `^8.23.1` | Node 24.x | `int8` decodes as string by default; `db-adapter.mjs:1024` overrides the parser to `Number` for epoch columns. New epoch columns must therefore also be widened in `PG_EPOCH_COLUMNS`, or `bigint` values would be parsed but `integer` values would overflow on insert. |
| Dual schema (`server.js` `SCHEMA` ↔ `db-adapter.mjs` `SQLITE_SCHEMA`) | — | Mirror-sync is asserted by `test/db-adapter.test.mjs`. One-sided edits fail the suite; that is intentional. |
| SQL portability | SQLite 3.54+ / pg | Allowed: `?` params, `on conflict do nothing/do update`, `begin`. Rewritten by the adapter: `begin immediate`, `insert or ignore/replace`, `collate nocase`, `is [not] ?`. Anything else is a new branch site in the adapter with its own pin. |
| `database id column type` | — | Ids are `text` on both engines; the workspace document stays a plain `text` column (D-11) — **never** `jsonb`. |

## Installation

```bash
# Nothing to install. This milestone adds no dependency.
# The only command is the existing install, to reproduce devDependencies:
npm install
```

Hard check at phase close:

```bash
git diff --stat package.json package-lock.json   # must be empty
grep -c '"dependencies"' package.json            # unchanged
```

## Confidence Assessment

| Area | Level | Reason |
|---|---|---|
| Domain admission "already shipped" | **HIGH** | Every door read at its line number; seed frontmatter says `implemented`; two dedicated suites exist |
| Timer storage recommendation | **HIGH** on mechanics (409 semantics, revision bump, FTS/emit on doc writes, `PG_EPOCH_COLUMNS` contents) / **MEDIUM** on product fit (single-timer-per-user vs per-task) | Mechanics read from code; the product model is the owner's call at discuss-phase |
| Time-entry integration | **HIGH** | `validateTimeFields`, `diffTimeEntries(appendOnly)`, `commitTimeEntry`, `uid`, `timeToday` all read in full |
| Node 24 API claims | **HIGH** | Verified against the Node v24 API docs (sqlite Stability 1.2, `DatabaseSync` sync API, `timeout` in v24.0.0; `mock.timers` `Date` support) |
| Token-gate pins | **HIGH** | Six call sites read; existing general pin read |
| Qualify verbs | **HIGH** | `VERBS` map and all `scripts/qualify/*` imports read |
| "No dependency is needed" overall | **HIGH** | Every capability maps to a built-in already in use, and every alternative on the avoid-list would fork an existing single-source-of-truth |

## Open Questions

- **Timer ownership model:** one running timer per *member* (PK `user_id`, recommended) or one per *task* (permits parallel timers, needs a different key)? Affects only the PK and the GET payload — not the stack.
- **Pause semantics:** the seed names "pause/merge UX" as the reason the timer was deferred. `running_timers` as sketched supports start/stop only; pause would need either a second row per segment or a `paused_at` column plus accumulated `spent_ms`. Decide before DDL is frozen.
- **Abandonment policy:** auto-discard after N hours, ask on next load, or keep and warn? All three are lazy-read strategies on the same columns; none changes the stack.
- **Does v3.27 audit domain admission or extend it?** If the owner wants an invite-edit route or a read-side listing gate, that is new product scope — still dependency-free, but it belongs in a plan, not in a "verify the seed is discharged" task.

## Sources

- Context7 `/websites/nodejs_latest-v24_x_api` — `node:sqlite`: "Stability: 1.2 - Release candidate", `DatabaseSync` synchronous API, `statement.run/get/all` return shapes, `timeout` option added in v24.0.0 (https://nodejs.org/docs/latest-v24.x/api/sqlite.html) — **HIGH**
- Context7 `/websites/nodejs_latest-v24_x_api` — `node:test`: `mock.timers.enable({ apis: ['setTimeout','Date'] })`, `timers.tick(ms)` advances `Date.now()`, global-timer caveat (https://nodejs.org/docs/latest-v24.x/api/test.html) — **HIGH**
- Repo, read in full: `domains.js`, `pass-token.mjs`, `db-adapter.mjs`, `src/core/time-entry-policy.js`, `src/core/store.js`, `src/core/api.js`, `scripts/qualify.mjs`, `test/helpers/time-machine-pins.mjs`, `test/pass-token.test.mjs` — **HIGH**
- Repo, read at the named sites: `server.js` schema + doors + doc funnel + dispatch chain, `mcp.js:200-330`, `src/shell/render.js:60-120`, `src/actions/actions.js:5040-5200` — **HIGH**
- `.planning/seeds/SEED-261119-f3w-domain-admission-rules.md`, `.planning/seeds/SEED-261203-7kp-start-stop-timer.md`, `.planning/PROJECT.md` — **HIGH**

---
*Stack research for: v3.27 "Everything Carried" — domain admission (already shipped) + start/stop timer (one table, zero dependencies)*
*Researched: 2026-12-10*