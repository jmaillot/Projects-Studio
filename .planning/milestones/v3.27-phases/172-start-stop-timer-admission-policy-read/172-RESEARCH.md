# Phase 172: Start/Stop Timer & Admission Policy Read - Research

**Researched:** 2026-12-11
**Domain:** Hand-rolled Node server (zero-dependency) + Vite SPA — server-authoritative timer outside the workspace doc, stop→ordinary time entry, instance-admin admission-policy GET
**Confidence:** HIGH (all claims verified in-repo this session; no external packages involved)

## User Constraints (from CONTEXT.md)

### Implementation Decisions (locked)

- **D-01:** Row button + fixed bar — small start/stop button per task row, slim running-timer bar (task name + elapsed) docked at the **bottom** of the workspace view. Reuses existing task-row and chip patterns (`src/components/time-chip.js` precedent). Bar visible only in the workspace where the timer started, torn down on route change, per-second update pauses when tab hidden. Elapsed derives from `started_at` — never accumulated from ticks.
- **D-02:** Auto-switch, no confirm — starting on task B while A runs silently stops A (one entry via the normal stop path) and starts B. One click, no dialog; the server's explicit-switch semantics are the contract.
- **D-03:** Empty note — the stop-written entry's note is empty; the task carries context; user edits later in the Time tab. No prefill, no prompt.
- **D-04:** Abandoned timers — auto-stopped by the existing boot sweep as `abandoned`, **no entry written**. Task row shows a flagged note next time the user sees the task. No `heartbeat` column.
- **D-05:** Admission GET payload — booleans plus the two resolved domain lists as plain arrays (e.g. `["company.com"]`), wildcard sentinel as-is when allow-all. Admin-only, so exact lists are intended.
- **D-06:** Admin-namespaced route — planner picks the exact name (e.g. `GET /api/admin/admission-policy`), existing instance-admin guard pattern, test pins 403/404 for non-instance-admins and the payload shape (never an email, never via `/api/config`).

### the agent's Discretion
- Exact route name/path for the admission GET (within admin-namespace constraint).
- Exact DDL shape of `time_timers` beyond required `(workspace_id, user_id, task_id, started_at)` + partial unique index (dual-engine mirror non-negotiable).
- Exact bottom-bar markup/styling, following existing shell patterns and ×5-locale key rules.
- Timer MCP tools stay deferred (tools/list pin stays 64).

### Deferred Ideas (OUT OF SCOPE)
- None.

## Architectural Responsibility Map

| Capability | Primary Tier | Secondary Tier | Rationale |
|------------|-------------|----------------|-----------|
| Timer persistence + start/stop/switch semantics | API/Backend (`server.js` + `db-adapter.mjs`) | — | Server-authoritative; state lives in SQL, never in the workspace doc |
| Stop → one ordinary time entry | API/Backend (scoped `db.tx`) | — | Entries are doc-resident (`task.timeEntries`); write rides the time funnel, never `updateDoc` |
| Boot sweep abandonment | API/Backend | — | Extends existing boot sweep; no heartbeat column |
| Admission policy GET | API/Backend (`server.js` route) | — | Reads `SIGNUP_DOMAINS`/`INVITE_DOMAINS` server consts only |
| Row button + running bar | Browser/Client (SPA) | API (start/stop calls) | Thin layer over server semantics; one text-node update per second |
| Doc-PUT ack adoption | SPA (`src/core/api.js`) | server response shape | `adoptRevision` on the stop response prevents 409 |

## Standard Stack

No new packages. Zero-dependency house standard — everything below exists in-repo.

### Core (in-repo assets)
| Asset | Location | Purpose | Why |
|-------|----------|---------|-----|
| `SCHEMA` / `PG_EPOCH_COLUMNS` | `server.js` (~:809-1029 region) | DDL for new `time_timers` table | Dual-engine discipline: every new table lands here [VERIFIED: server.js:809-1029 comments] |
| `SQLITE_SCHEMA` | `db-adapter.mjs:174+` | pg variant of the same DDL | Mirror-sync test pins the pair [VERIFIED: test/db-adapter.test.mjs:244 — 'SQLITE_SCHEMA mirror stays identical to server.js SCHEMA modulo comments/whitespace'] |
| unique-violation classifier | `db-adapter.mjs:86-99` | Engine-agnostic unique-violation detection | Verbatim: the classifier tests `/UNIQUE constraint failed|duplicate key value violates unique constraint/i` on the message, covering SQLite node:sqlite and pg 23505 [VERIFIED: db-adapter.mjs:86-99] — use this for the concurrent-double-start catch instead of hand-rolled message matching |
| Scoped tx pattern | `server.js:4352-4431` | `db.tx(async scope => …)` with `scope.get/all/run` | "writes in ONE db.tx using SCOPED tx operations (scope.get/all/run — never global writer calls inside the transaction: on pg those would land outside the checked-out client)" [VERIFIED: server.js:4352-4355] |
| Phase 143 ack contract | `server.js:13280-13288` | `timeChanges`/`revision` response shape | Verbatim response: `{ revision: revision + 1, updatedAt: t, ...(allRefused143.length ? { refused: allRefused143 } : {}), ...(timeAck.changes.length ? { timeChanges: timeAck.changes } : {}) }` [VERIFIED: server.js:13284-13289] |
| `adoptRevision` | `src/core/api.js:130-135` | Client-side revision adoption | Verbatim: "Adopt the revision reported by a server-side document change… a stale revision makes the next write fail with 409" — `adoptRevision(data)` sets `api.revision` from `data.revision` [VERIFIED: src/core/api.js:128-135] |
| Time entry policy | `src/core/time-entry-policy.js` | Entry canonicalization + refusal codes | Verbatim: `TIME_MIN_MINUTES = 1`, `TIME_MAX_MINUTES = 1440 /* D-14: the 24h cap */`, `TIME_NOTE_MAX = 500`, `TIME_ERR = { minutes: 'timeEntryMinutes', date: 'timeEntryDate', note: 'timeEntryNote', invalid: 'timeEntryInvalid', forbidden: 'timeEntryForbidden', archived: 'timeEntryProjectArchived' }` [VERIFIED: src/core/time-entry-policy.js:30-39] |
| Rollup reader | `src/core/project-time.js` | `selectProjectTimeRows` iterates RAW `task.timeEntries` | Zero changes needed once the stop entry is a canonical raw entry [VERIFIED: src/core/project-time.js:54-60] |
| Chip / delegated action pattern | `src/components/time-chip.js` | `data-a="…"` native button + `events.js` delegation | Row button mirrors this; any new `data-a` id MUST join the frozen `TIME_ACTIONS` set [VERIFIED: src/components/time-chip.js:31-36] |
| Frozen action set | `test/helpers/time-machine-pins.mjs:19-28` | Where new timer action ids join | Verbatim members: `'timePop'`, `'timePreset'`, `'timeDelete'`, `'timeDeleteCancel'`, `'timeOpenTask'`, `'timeRangeClear'`, `'timeExport'` [VERIFIED: test/helpers/time-machine-pins.mjs:19-28] |
| Domain machinery | `domains.js` (repo root) | `SIGNUP_DOMAINS`, `INVITE_DOMAINS`, `isWildcardList`, `emailDomainRefusal` | Imported by server.js:328: `import { SIGNUP_DOMAINS, INVITE_DOMAINS, emailDomainRefusal, emailFromEmail, isWildcardList } from './domains.js';` [VERIFIED: server.js:328]. Tri-state: `undefined → null` (off), empty Set (deny-all), `WILDCARD = new Set(['*'])` (allow-all) [VERIFIED: domains.js:16-30] |
| Instance-admin flag | `users.is_instance_admin` | Guard for the admission GET | Verbatim DDL: `is_instance_admin integer not null default 0` [VERIFIED: server.js:529]; runtime check precedent: `const user = await db.get('select is_instance_admin from users where id = ?', [userId])` + `!!user.is_instance_admin` [VERIFIED: server.js:1495, 1546] |
| visibilitychange precedent | `src/core/store.js:368`, `src/actions/actions.js:4142-4190` | Pause pattern for the bar timer | Existing `document.addEventListener('visibilitychange', …)` patterns [VERIFIED: grep hits] |

### Alternatives Considered
| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| `time_timers` SQL table | Timer state inside workspace doc | FORBIDDEN — STATE.md: "timer state never enters the workspace doc" |
| Read-then-insert for start | Unique-violation catch on partial unique index | Read-then-insert races; SC1 explicitly requires the unique-violation catch |
| New entry model for stop entries | Write through the existing time funnel | Second entry model breaks every reader; SC2 forbids `updateDoc` |

**Installation:** none — zero-dependency project, no npm packages added.

## Package Legitimacy Audit

Not applicable — this phase installs **zero external packages** (house standard: hand-rolled Node, zero deps). No audit required.

## Architecture Patterns

### System Architecture Diagram

```
SPA task row button (data-a="timerStart"/"timerStop")        SPA running bar (elapsed = now - started_at)
        │  POST /api/workspaces/:slug/timer (start|stop|switch)         │
        ▼                                                              ▼
server.js route ──▶ requireWorkspace ctx ──▶ db.tx (scoped ops)
        │                                     │
        │ start: INSERT time_timers … ON CONFLICT strategy:
        │   switch = UPDATE old row to 'stopped' + entry write, then INSERT new
        │   concurrent double start = unique-violation catch (db-adapter classifier)
        │                                     │
        │ stop:  UPDATE time_timers SET status='stopped'
        │        compute minutes = round((now - started_at)/60000), min 1
        │        date = calendar day of started_at (actor tz, localParts)
        │        >1440 → named refusal + keep/discard response
        │        write ONE canonical entry via the existing time funnel (NOT updateDoc)
        │                                     │
        ▼                                     ▼
Response { revision, timeChanges, timer? } ──▶ SPA adoptRevision → no 409
        │
        ▼ (boot)
Boot sweep: timers open > 1440 min → status='abandoned', NO entry
```

Admission GET (separate surface):
```
GET /api/admin/admission-policy
  → actor check: users.is_instance_admin (403/404 otherwise)
  → { signupAllowed: bool, inviteAllowed: bool,
      signupDomains: ["company.com" | "*"], inviteDomains: [...] }
  — from SIGNUP_DOMAINS / INVITE_DOMAINS Sets (null → e.g. {allowed:false, domains:[]};
    wildcard Set → ["*"] verbatim)
```

### Recommended integration points (in-repo)

```
server.js            # SCHEMA + PG_EPOCH_COLUMNS + timer routes + admission GET + boot-sweep extension
db-adapter.mjs       # SQLITE_SCHEMA mirror of time_timers (+ partial unique index, both engines)
src/core/api.js      # startTimer/stopTimer calls; stop response → adoptRevision
src/components/*     # row button + bottom bar (chip pattern, esc/t/ic imports)
src/views/*          # workspace view mounts bar; teardown on route change
test/helpers/time-machine-pins.mjs  # new action ids join TIME_ACTIONS
src/locales/{en,fr,es,de,nl}.json  # new keys ×5, same commit
```

### Pattern 1: Concurrent-safe start (unique-violation catch)

**What:** the partial unique index is the arbiter; the app never reads-then-inserts.
**When to use:** every `timer start` path, including the switch path's second insert.

```sql
-- in BOTH server.js SCHEMA and db-adapter.mjs SQLITE_SCHEMA (verbatim mirror, modulo comments)
create table if not exists time_timers (
  id           text primary key,
  workspace_id text not null,
  user_id      text not null,
  task_id      text not null,
  started_at   integer not null,   -- epoch ms; register in PG_EPOCH_COLUMNS
  status       text not null default 'open'
);
create unique index if not exists time_timers_one_open
  on time_timers(workspace_id, user_id) where status = 'open';
```
Note: SQLite supports partial indexes and so does pg — the `nocase`-stripping pg-variant transform (db-adapter.mjs:169-173, "nocase stripped + functional unique index") does not affect this shape; keep the index clause identical in both. [ASSUMED for clause parity beyond the documented transform]

### Pattern 2: Stop entry through the scoped tx + time funnel

**What:** the stop handler, inside `db.tx`, writes the entry through the same validation/canonicalization the doc-PUT time funnel uses (`time-entry-policy.js` canonical shape `{ id, minutes, date, note: '', created, updated }`), then updates the doc's `task.timeEntries` with the scoped-ack machinery (`timeAck.changes`), so the response carries the Phase 143 contract verbatim. It never calls `updateDoc`.
**Why:** every reader (Time tab, `project-time.js`, `task_time`/`workspace_time_report`, xlsx via `buildTimeWorkbook`) iterates raw `task.timeEntries` — a canonical entry flows through all of them unchanged. [VERIFIED: server.js:102 `buildTimeWorkbook` import; src/core/project-time.js:52-60]

### Pattern 3: Route shape

Routes are `pathname.match` based inside one dispatcher (e.g. `server.js:13791`: `const timeExportMatch = pathname.match(/^\/api\/workspaces\/([a-z0-9-]{2,40})\/projects\/([A-Za-z0-9_-]{1,64})\/time-export$/);`). The admission GET follows the same match pattern with an admin-namespaced path; there is currently **no** `/api/admin` namespace — the planner creates it. [VERIFIED: server.js:13791; grep shows no `api/admin` today]

### Anti-Patterns to Avoid
- **Read-then-insert for start:** races under concurrency; use the unique-violation catch (`isUniqueViolation`-style classifier in db-adapter.mjs:86-99).
- **`updateDoc` for the stop entry:** bypasses the time funnel, the ack contract and every invariant; ride `db.tx` + scoped ops.
- **Accumulating elapsed in ticks:** D-01 forbids; always `now - started_at`.
- **`render()` per second:** one text-node update only; bar torn down on route change, paused on `visibilitychange`.
- **Widening `/api/config`:** D-06 forbids exposing admission data there; separate admin route only.
- **Editing the rollup readers:** Time tab / `project-time.js` / `task_time` / `workspace_time_report` / xlsx must stay byte-identical.

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Unique-violation detection | `err.message.includes('UNIQUE')` | db-adapter.mjs:86-99 dialect-parity classifier | pg and SQLite messages differ; classifier proven for both [VERIFIED: db-adapter.mjs:86-99] |
| Entry validation | ad-hoc minutes/date checks | `time-entry-policy.js` (`validateTimeEntry`-family + `isTimeDate`) | frozen refusal codes; readers depend on canonical shape [VERIFIED: src/core/time-entry-policy.js:20-39] |
| Domain resolution | re-parse env vars | `SIGNUP_DOMAINS`/`INVITE_DOMAINS` from domains.js | tri-state + wildcard semantics already boot-resolved [VERIFIED: server.js:328, domains.js] |
| Duration formatting | custom formatter | `i18n.fmtMinutes` | chip precedent — different format is "a bug, not a variation" [VERIFIED: src/components/time-chip.js header] |
| Action id registry | free-form `data-a` | join `TIME_ACTIONS` in test/helpers/time-machine-pins.mjs | i18n-shell pins every `data-a` site against the frozen set [VERIFIED: test/i18n-shell.test.mjs:433] |

**Key insight:** the entire feature is a thin extension of frozen in-repo machinery — the safety of the milestone's byte-stability ladder depends on reusing, not extending, every reader.

## Common Pitfalls

### Pitfall 1: Dual-engine drift
**What goes wrong:** DDL lands in `server.js` SCHEMA but not `db-adapter.mjs` SQLITE_SCHEMA (or vice versa), or epoch column missing from `PG_EPOCH_COLUMNS`.
**Why it happens:** two nearly-identical schema blocks.
**How to avoid:** write both in the same task; `test/db-adapter.test.mjs:244` mirror-sync test will fail otherwise. Every epoch column (at minimum `started_at`) must appear in `PG_EPOCH_COLUMNS`.
**Warning signs:** mirror-sync test red; pg boot ignores the table.

### Pitfall 2: i18n pin red — action ids and locale keys
**What goes wrong:** new `data-a` ids not in `TIME_ACTIONS` (i18n-shell fails), or new keys missing from one of the five locales.
**How to avoid:** add timer action ids to `test/helpers/time-machine-pins.mjs` and keep the legacy pin counts byte-stable; land all keys in `src/locales/{en,fr,es,de,nl}.json` (the five catalogues [VERIFIED: i18n-shell.test.mjs:23-27 imports]) in the same commit. The verb-triple pin in `test/i18n-toast.test.mjs:311` tracks alias registration — new keys must follow its format.
**Warning signs:** i18n-shell/i18n-toast failures.

### Pitfall 3: 409 after stop
**What goes wrong:** the SPA's next debounced doc PUT fails with 409 because the stop wrote the doc server-side but the client kept a stale revision.
**How to avoid:** stop response carries `{ revision: <bumped>, timeChanges: [...] }`; client calls `adoptRevision(r.data)` (api.js:130). Note `api.js:840` shows some routes deliberately skip adoption — the stop route must NOT be one of those.
**Warning signs:** 409-freeze in the SPA after a stop.

### Pitfall 4: Concurrency — two starts
**What goes wrong:** a second start creates a second open row or fails with an unhandled 500.
**How to avoid:** INSERT inside `db.tx`; catch the unique violation via the db-adapter classifier and return the already-running timer (SC1: "a second start returns the running timer").
**Warning signs:** flaky parallel-start test on pg.

### Pitfall 5: Rounding and day-assignment edge cases
**What goes wrong:** stop span rounds to 0 minutes, or a timer started yesterday is attributed to today.
**How to avoid:** minutes = `max(1, round(span/60000))` (SC2: nearest-minute, floor 1); `date` = calendar day of `started_at` in the actor's tz (`localParts` from `src/tz.js` — the same mechanism time-entry-policy uses for "today" [VERIFIED: src/core/time-entry-policy.js:20 import of `localParts`]). Span > 1440 min → named refusal + explicit keep/discard decision surfaced to the client, never silent truncation (SC2).

### Pitfall 6: PUT-while-timer-running
**What goes wrong:** a client doc PUT overwrites/deletes the timer row, or 409s.
**How to avoid:** the doc funnel must be timer-blind — the timer table is separate, so a plain PUT neither conflicts nor deletes rows; only verify (test) that PUT responses don't clobber and that revision handling stays intact.
**Warning signs:** timer row disappearing after an SPA edit.

### Pitfall 7: Admission GET payload leakage
**What goes wrong:** emails, resolved member data, or config beyond booleans+lists leak; or non-admins get data.
**How to avoid:** payload = booleans + two plain arrays (wildcard as `["*"]` verbatim per D-05); guard = `is_instance_admin` flag check; test pins 403 (authenticated non-admin) and 404 (unauthenticated/anonymous), plus payload shape. `/api/config` untouched.
**Warning signs:** any email in the response JSON.

### Pitfall 8: Byte-stability ladder damage
**What goes wrong:** prettier width drift (pins are line-shaped at 160 cols), test-count movement beyond the +2/−1 allowance, or reader files touched.
**How to avoid:** keep formatting at prettier's 160-column width; every reader stays byte-identical; run the full suite and compare counts against the carried baseline (3576 tests / 3542 pass / 34 skipped) [VERIFIED: .planning/STATE.md].

## Runtime State Inventory

Migration-phase considerations (new table, existing deployments):

| Category | Items Found | Action Required |
|----------|-------------|------------------|
| Stored data | None — `time_timers` is new; workspace docs never carried timer state | `create table if not exists` + `create unique index if not exists` = idempotent boot DDL, no data migration |
| Live service config | None — no external services hold timer state | none |
| OS-registered state | None — verified by grep (no scheduler/launchd/systemd surfaces in repo) | none |
| Secrets/env vars | None — timer needs no env vars; admission GET reads existing boot-frozen `SIGNUP_DOMAINS`/`INVITE_DOMAINS` consts | none |
| Build artifacts | None — server runs from source; Vite build picks up SPA changes automatically | none |

All five categories explicitly checked: nothing beyond the idempotent DDL. [VERIFIED: repo greps this session]

## Environment Availability

| Dependency | Required By | Available | Version | Fallback |
|------------|------------|-----------|---------|----------|
| Node | test runner, server | ✓ | v24.21.0 | — |
| node:test | phase tests | ✓ | built-in | — |
| SQLite (node:sqlite) | dual-engine tests | ✓ | built into Node 24 | — |
| Postgres | dual-engine tests | see STATE.md dual-engine discipline — mirror tests exist (`test/db-adapter.test.mjs`) | — | source-shaped dual-engine tests where a live pg is unavailable |

No missing blockers identified.

## Validation Architecture

### Test Framework
| Property | Value |
|----------|-------|
| Framework | `node --test` (built-in), concurrency 2, timeout 120s [VERIFIED: package.json:21 — `"test": "node --test --test-concurrency=2 --test-timeout=120000 test/*.test.mjs"`] |
| Config file | none (flags inline in package.json) |
| Quick run command | `node --test test/<new-timer-test>.test.mjs` |
| Full suite command | `node --test --test-concurrency=2 --test-timeout=120000 test/*.test.mjs` |

### Phase Requirements → Test Map
| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| TIMER-01 | DDL dual-engine + partial unique index + epoch registration + unique-violation start semantics | unit/schema + dual-engine | `node --test test/time-timer.test.mjs` | ❌ Wave 0 |
| TIMER-02 | Stop → one ordinary entry, rounding/day rules, 1440 refusal + keep/discard | unit | `node --test test/time-timer.test.mjs` | ❌ Wave 0 |
| TIMER-03 | Ack contract (`timeChanges`/`revision`) + PUT-while-running non-interference | integration | `node --test test/time-timer.test.mjs` | ❌ Wave 0 |
| TIMER-04 | SPA bar behavior (elapsed from started_at, teardown, visibility pause, workspace-scoped visibility) | client-surface static/DOM tests | `node --test test/time-timer-client.test.mjs` | ❌ Wave 0 |
| ADM-02 | Admin GET: authz 403/404, payload shape, never an email, not via /api/config | integration | `node --test test/admission-policy.test.mjs` | ❌ Wave 0 |
| (cross) | i18n keys ×5 + TIME_ACTIONS membership + mirror-sync | existing suites | `node --test test/i18n-shell.test.mjs test/db-adapter.test.mjs` | ✅ existing |

### Sampling Rate
- **Per task commit:** the touched test file(s) only.
- **Per wave merge:** full suite; compare counts against carried baseline (3576/3542/34, allowance +2/−1 `ok: true`).
- **Phase gate:** full suite green before `/gsd-verify-work`.

### Wave 0 Gaps
- [ ] `test/time-timer.test.mjs` — TIMER-01..03 server behavior + dual-engine start/stop/switch/concurrency
- [ ] `test/time-timer-client.test.mjs` — TIMER-04 SPA surfaces (static-source + DOM harness per house precedent)
- [ ] `test/admission-policy.test.mjs` — ADM-02 authz + payload shape
- [ ] `TIME_ACTIONS` extension + legacy pin count check in `test/helpers/time-machine-pins.mjs`

## Security Domain

### Applicable ASVS Categories
| ASVS Category | Applies | Standard Control |
|---------------|---------|------------------|
| V4 Access Control | yes | `requireWorkspace` ctx for timer routes (member+); `is_instance_admin` check for admission GET; test-pinned 403/404 |
| V5 Input Validation | yes | `time-entry-policy.js` validation for stop-derived entry; route param regexes per house pattern |
| V6 Cryptography | no | — |
| V7 PII | yes | admission GET never returns an email (D-06); refusal copy generic; the D-09 "domain only, never the full email" precedent governs any logging [VERIFIED: server.js:7514-7517] |
| V14 Config | yes | `/api/config` boolean-only exposure untouched; admission GET is a new admin-namespaced route |

### Known Threat Patterns
| Pattern | STRIDE | Standard Mitigation |
|---------|--------|---------------------|
| Cross-workspace timer start/stop | Elevation | workspace scoping in every timer query (`workspace_id` in WHERE), via `requireWorkspace` ctx |
| Non-admin policy read | Information disclosure | instance-admin flag guard + test pins |
| Unbounded timer growth | DoS/abuse | 1440-min cap + boot-sweep abandonment (no heartbeat) |
| Concurrent start race | Tampering | partial unique index + unique-violation catch |

## Code Examples

### Start with unique-violation catch (server-side shape)
```js
// Pattern per db-adapter.mjs:86-99 classifier + server.js:4352 scoped tx
const started = await db.tx(async scope => {
  await scope.run('insert into time_timers (id, workspace_id, user_id, task_id, started_at, status) values (?,?,?,?,?,?)', [id, wsId, userId, taskId, now, 'open']);
  return { id, taskId, startedAt: now };
}).catch(err => {
  if (isUniqueViolation(err)) return null; // caller re-reads the running timer
  throw err;
});
```
*(illustrative — the classifier's exported name/signature in db-adapter.mjs must be confirmed by the planner; the classifier predicate text at :86-99 is verbatim)* [ASSUMED for exported name]

### Stop response (Phase 143 contract verbatim reuse)
```js
// server.js:13284-13289 shape — stop route returns the same contract
return json(res, 200, {
  revision: revision + 1,
  updatedAt: t,
  ...(allRefused.length ? { refused: allRefused } : {}),
  ...(timeAck.changes.length ? { timeChanges: timeAck.changes } : {}),
});
```

### Running bar elapsed (one text node)
```js
// D-01: derive from started_at, never accumulate; pause on visibilitychange
// (pattern precedent: src/core/store.js:368, src/actions/actions.js:4142-4190)
```

## Assumptions Log

| # | Claim | Section | Risk if Wrong |
|---|-------|---------|---------------|
| A1 | Exported name/signature of the unique-violation classifier in db-adapter.mjs (predicate text verified, symbol name not read) | Code Examples / Don't Hand-Roll | Planner task references a wrong import; cheap to fix at execution |
| A2 | SQLite/pg partial-index parity beyond the documented nocase/functional transform | Pattern 1 | pg boot misses the index; dual-engine test catches it |
| A3 | `task_time` / `workspace_time_report` readers behave as claimed (grep-confirmed names; detailed semantics inferred from project-time.js structure) | Pattern 2 | Low — "zero changes to readers" is verified by the suite |

## Open Questions (RESOLVED)

1. **Exact admission GET route name** — RESOLVED: `GET /api/admin/admission-policy` (D-06 discretion), creating the `/api/admin` namespace — adopted in plan 03 Task 1.
2. **Classifier export** — RESOLVED: `export function isUniqueViolation` confirmed at db-adapter.mjs:96 (PATTERNS.md + live-verified), cited in plan 01 Task 1.

## Project Constraints (from AGENTS.md)

- Zero-dependency house standard — no new npm packages.
- House testing standard: no retry masking, no assertion weakening, no sleep-based waits.
- Dual-engine discipline (STATE.md, restated above).
- Pins sequenced AFTER this phase — Phase 173 tests pin the final `server.js` bytes, so this phase must land the final formatting (prettier 160 cols).
- Evidence under `.planning/milestones/` is append-only.
- Every phase end: update project documentation per global AGENTS.md.

## Sources

### Primary (HIGH confidence)
- In-repo reads this session: `server.js` (:529, :1495-1546, :13280-13289, :4352-4431, :13791, :7514-7517), `db-adapter.mjs` (:86-99, :169-174), `src/core/time-entry-policy.js`, `src/core/project-time.js`, `src/components/time-chip.js`, `src/core/api.js` (:128-135), `test/helpers/time-machine-pins.mjs`, `test/i18n-shell.test.mjs`, `test/db-adapter.test.mjs`, `domains.js`, `package.json`
- `.planning/STATE.md`, `.planning/phases/172-…/172-CONTEXT.md`

### Secondary / Tertiary
- None needed — no external libraries involved.

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH — everything verified by direct in-repo reads with verbatim quotes
- Architecture: HIGH — all integration points are existing, pinned machinery
- Pitfalls: HIGH — drawn from pinned invariants (mirror-sync test, i18n pins, ack contract)

**Research date:** 2026-12-11
**Valid until:** 2027-01-10 (stable — repo-internal research)
