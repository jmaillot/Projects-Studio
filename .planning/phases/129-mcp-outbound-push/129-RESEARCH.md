# Phase 129: MCP Outbound Push — Research

**Researched:** 2026-11-30
**Domain:** MCP streamable-HTTP transport (protocol 2025-06-18) — SSE GET channel, resources subscriptions, post-commit event emission
**Confidence:** HIGH (all in-repo coordinates read this session; protocol facts fetched from the official spec this session)

## Summary

The transport today is a fully-buffered JSON request/response loop: `server.js:14401-14404` passes the **raw Node `http.ServerResponse`** into `MCP.handle(req, res)` (`mcp.js:2898`), which answers POSTs with `application/json` (`mcp.js:2937-2941`), DELETEs with an empty 200 (`:2943-2947`), and 405s GETs (`:2949-2952`). Phase 129 replaces only the GET block with an SSE writer — everything upstream of it (authenticate funnel `:2901-2905`, session cross-key check `:2909-2910`, scope-change drop `:2914-2916`, caps recompute `:2921`) is reused verbatim by placing the GET handler *after* those gates, inside the existing `try`. The `res` object is the plain Node `http.ServerResponse` (no Express): `res.writeHead`, `res.write`, `res.end`, `res.on('close')`, `res.flushHeaders()` are all available.

The no-import wall resolves cleanly because the sessions Map already lives in mcp.js's closure (`mcp.js:185`): **writeDoc emits directly into its own closure registry** (no import needed), and **server.js reaches the same registry through an `emit` function added to createMcp's return object** (`mcp.js:2959` currently returns `{ handle }` — becomes `{ handle, emit }`; server.js already holds the `MCP` const at `server.js:14287`). Backup run-state transitions in server.js (`server.js:3788, 3833, 3847, 4218, 4257, 4610`) call `MCP.emit(...)` fire-and-forget.

**Protocol correction to CONTEXT wording:** the capabilities field is `subscribe`, not `subscribed` — `capabilities: { resources: { subscribe: true, listChanged: false } }` per the official 2025-06-18 spec [VERIFIED: modelcontextprotocol.io/specification/2025-06-18/server/resources]. Fixtures must assert `subscribe`.

**Primary recommendation:** tracer-first — GET SSE + `resources/subscribe` round-trip end-to-end with a streaming test client, then resources methods + capabilities, then the emit hook + per-delivery filter, then lifecycle (reaper, ring, rate-limit/cross-key/revocation fixtures).

<user_constraints>
## User Constraints (from CONTEXT.md — binding, D-129-1..5)

- **D-129-1:** SSE closes on client DELETE (writer `res.end()` rides the existing delete paths, mcp.js:2915/2945) or a 30-min idle TTL sweep reusing the existing last-used stamping. NO heartbeat frames. One `setInterval`-style sweep owned by the MCP module, cleared on process exit.
- **D-129-2:** fire-and-forget emission, post-commit, outside the tx; `res.write()` never awaited; a throwing write destroys the queue entry; the sweep cleans corpses. NO back-pressure. Pipelined POST handling unchanged.
- **D-129-3:** standard MCP resources mechanism — `capabilities.resources`, `resources/list` returns the workspace resource (one per key-scoped workspace, stable URI), `resources/subscribe` subscribes the SESSION, `notifications/resources/updated` over the GET stream. NO custom tool. Unsubscribe = `resources/unsubscribe` or session end.
- **D-129-4:** ONE generic `workspace-changed` kind per workspace (end of every committed writeDoc/updateDoc) + `backup-state-changed` on ops transitions. Hollow payload `{ workspaceId, kind, ts }`. Visibility is coarse: a session only receives its own workspace's events.
- **D-129-5:** emission appends to every subscribed session queue of that workspace; the visibility filter (key live, scope read|write, still bound to this ws; ops events additionally gate `ctx.caps`) runs at DELIVERY, never cached. Queue: bounded ring cap 32, oldest dropped.
- **Non-goals:** no new npm deps (Node built-ins only); no tx-discipline changes (PUSH-03 — write-path suites pass unmodified); GET rides the SAME authenticate + per-key rate limit as POST (PUSH-02); no replay/persistence.
</user_constraints>

## Phase Requirements

| ID | Description | Research Support |
|----|-------------|------------------|
| PUSH-01 | Subscribe + per-session SSE replaces GET 405; capabilities advertise | GET block mcp.js:2949-2952; capabilities :2822; spec facts §4 below |
| PUSH-02 | Session↔key binding + per-key rate limit on subscriptions | cross-key check :2909-2910 reusable for GET; `tooMany` :2905 / server.js:6562 |
| PUSH-03 | Emitter hook on write paths, tx discipline unchanged | writeDoc boundary :292-335; updateDoc server.js:5027; hook shapes §3 |
| PUSH-04 | Hollow payload, visibility parity at delivery | payload `{workspaceId, kind, ts}`; filter at delivery D-129-5 |

## Architectural Responsibility Map

| Capability | Primary Tier | Secondary Tier | Rationale |
|------------|-------------|----------------|-----------|
| GET SSE channel + registry extension | mcp.js closure (`handle` + sessions Map) | — | Transport lives in mcp.js; server.js only forwards raw req/res |
| resources/list / subscribe / unsubscribe | mcp.js `dispatch()` | — | New method branches before the tools/call branch (:2851) |
| workspace-changed emission (MCP writes) | mcp.js `writeDoc` post-commit | — | Registry + writeDoc are the same closure |
| workspace-changed emission (REST writes) | server.js `updateDoc` post-commit (`server.js:5027-5036`) | — | One hook at the funnel covers every REST write |
| backup-state-changed emission | server.js backup run-status sites (`:3788, 3833, 3847, 4218, 4257`) | — | Ops writes live in server.js; reach registry via `MCP.emit` |
| SSE test client | `test/mcp.test.mjs` | — | Node built-in fetch + body reader |

## Coordinates (all verified this session)

### 1. The handle() transport structure

- `server.js:14401-14404` (`else if (url.pathname === '/mcp' || '/mcp/')`): intercepted before the `/api/` branch and serveStatic; `await MCP.handle(req, res)` — **raw `http.ServerResponse`, no framework**. So `res.writeHead/write/end/on('close')/flushHeaders()` all work; `fail()` (`mcp.js:228-234`) already guards `headersSent`.
- Auth funnel, in order: `authenticate(req)` `:2901` (bearer parse regex `:210`, key row + revocation/expiry `:212-214`, user/ws/membership `:215-218`, caps `:219`, throttled last-used stamp `:222-224` — **this `last_used_at` stamp is the TTL sweep's "last used" source**, plus a new in-memory last-delivery/last-request stamp per session entry for finer granularity); rate limit `:2905` `tooMany('mcp|' + ctx.key.id, 60, 60000)`; cross-key session check `:2909-2910`; scope-change drop `:2914-2916` (**this delete path must also close the stream**); caps recompute `:2921`.
- POST `:2924-2942`: readJsonBody → dispatch → 202 for notifications (`:2933-2935`) or buffered JSON `Content-Type: application/json; charset=utf-8` (`:2937-2941`). Fully-buffered today — nothing streams.
- DELETE `:2943-2947`: `sessions.delete(sid)` + empty 200. This is the D-129-1 close hook — before deleting, look up the entry and `res.end()` its stream handle.
- GET `:2949-2952`: the 405 block to replace.
- Error wrap `try/catch` `:2923-2956` — the GET handler should sit inside it (a write failure before headers sent falls through to the 500 path; after headers sent, `fail()` no-ops the writeHead and just ends).

### 2. Sessions registry

- Declared `mcp.js:185` `const sessions = new Map()`, comment documents the session↔key binding.
- Entry created **only** in `dispatch` initialize: `mcp.js:2816` `sessions.set(session, { ctx, scope: ctx.scope })`.
- All delete paths today: DELETE method `:2945`; scope-change drop `:2915`. No timer exists anywhere — the Map never expires (confirmed: no `setInterval` in mcp.js). Caps are deliberately never cached in the entry (T-128-03 comment `:191-193, :2918-2920`).
- **New entry shape:**
  ```js
  { ctx, scope,                       // existing
    res: null,                        // live ServerResponse once GET opens
    subscribed: false,                // resources/subscribe accepted
    queue: [],                        // bounded ring, cap 32, shift() on overflow
    lastActivity: Date.now(),         // stamp on every authenticated request + delivery
  }
  ```
  GET opening sets `entry.res`; DELETE/scope-drop/sweep sets `entry.res = null` and `res.end()`s. The sweep uses `entry.lastActivity` (refreshed in `handle` after auth passes — one assignment, no db) against a 30-min TTL; `last_used_at` (db, 1/min throttle `:222-224`) is the coarse fallback but is too coarse alone (throttled), so the in-memory stamp is the primary.
- GET without a valid session: keep today's semantics — no/unknown `mcp-session-id` on GET → 400 `Bad Request: Server not initialized` shape (`:2828` precedent) or 405 preserved for servers-without-stream semantics; simplest spec-clean choice: require a live session, else 400. **Trap:** a GET with a session id belonging to another key must still hit the `:2910` cross-key refusal — it already does, since the funnel runs before method dispatch.

### 3. Commit boundaries and the no-import wall

- **writeDoc:** `mcp.js:292-336`. Entire body is `return await db.tx(async scope => { ... db.run(update workspaces...) :332; syncTaskFts :333; return doc; })`. The hook slots by un-wrapping the return:
  ```js
  async function writeDoc(ws, edit) {
    const doc = await db.tx(async scope => { /* body unchanged */ });
    mcpEmit(ws.id, 'workspace-changed');   // post-commit, fire-and-forget
    return doc;
  }
  ```
  Anything emitted *inside* the tx callback runs before commit and fires on rollback paths too — the trap. The tx's own throw still rolls back and skips the emit (emit only runs when `db.tx` resolved).
- **updateDoc (server.js):** `server.js:5027-5036` — plain get/edit/db.run, no tx wrapper; commit boundary = after the `db.run` at `:5030-5034`. Add the same post-commit `MCP.emit(workspaceId, 'workspace-changed')` there; it is the one funnel for all REST doc writes (callers at `:2925, 7170, 12682, 12708, 12732, 13105, 13154, 13203, 13667, 13955, 14013` are covered by the funnel hook — do NOT hook each call site).
- **Ops transitions (backup):** `insert into backup_runs` `server.js:3778`; status updates `:3788` (succeeded), `:3833` (failed), `:3847` (failed variant), `:4218` (stale→failed), `:4257` (boot interrupted sweep), `:4610` (deleted), plus `:3814/:4399` (gfs bucket) and `:4517` (remote_pruned). Run rows carry `task_id`, not workspace_id — the emit site resolves the workspace through the task (existing resolution patterns around those sites already load the task row). Hook the primary status transitions (`:3788, :3833, :3847` at minimum; the planner may scope to run-status changes per D-129-4 "backup run state transitions").
- **No-import wall resolution:** mcp.js owns the emitter (it owns `sessions`). `createMcp` return at `:2959` becomes `{ handle, emit }`. server.js already holds `MCP` (`:14287`) — its `updateDoc` funnel and backup transitions call `MCP.emit(wsId, kind)`. mcp.js never imports server.js (house constant-mirror discipline, comment `:344-347`), and this preserves it: only server→mcp direction, which already exists.
  ```js
  // mcp.js closure
  function emit(workspaceId, kind) {
    const ts = now();
    for (const [sid, e] of sessions) {
      if (e.ctx.ws.id !== workspaceId) continue;
      e.queue.push({ kind, ts });
      if (e.queue.length > 32) e.queue.shift();   // D-129-5 ring
      deliver(sid, e);                            // per-delivery filter + res.write
    }
  }
  ```
- Hook shape verdict: **deps-injected emit fn is unnecessary**; the closure emitter + returned `emit` export is the cleanest and touches the fewest seams. (Alternative rejected: module-level emitter in mcp.js would need export plumbing server.js imports directly — breaks the `createMcp(deps)` factory pattern.)

### 4. Protocol 2025-06-18 — facts the fixtures pin [VERIFIED: modelcontextprotocol.io/specification/2025-06-18/basic/transports + /server/resources, both fetched this session]

- **GET:** client MUST send `Accept: text/event-stream`; server MUST return `Content-Type: text/event-stream` **or** 405. Server MAY send JSON-RPC notifications on the stream; **MUST NOT send a JSON-RPC response on the GET stream** (responses ride POSTs). Server MAY close at any time; client MAY close at any time. Nothing forbids SSE comment lines, but D-129-1 forbids heartbeats — fixtures assert the stream stays silent between events (no comment keepalives).
- **Wire frames (SSE):** each JSON-RPC message is one `data:` line: `data: {"jsonrpc":"2.0","method":"notifications/resources/updated","params":{"uri":"..."}}\n\n`. Notification frames have NO `id`. Existing test precedent already parses `data:` lines this way (`test/mcp.test.mjs:45-53`).
- **Capabilities:** `resources: { subscribe: true, listChanged: false }` — field is **`subscribe`** (CONTEXT's "subscribed" is a paraphrase slip). Advertised in initialize result at `mcp.js:2822`.
- **resources/list** result: `{ resources: [{ uri, name, description?, mimeType? }] }`. Workspace resource: stable URI form (e.g. `gr8r://workspace/<wsId>`), `name` = workspace name or slug, `mimeType` optional. No pagination needed (`nextCursor` omitted).
- **resources/subscribe** params: `{ uri }`; result: empty `{}` (subscription confirmed). Unknown URI → JSON-RPC error `-32002` (Resource not found). Subscribes the SESSION per D-129-3.
- **notifications/resources/updated** params: `{ uri }` — one frame per hollow event, uri = the workspace resource. The coarse `{workspaceId, kind, ts}` payload rides as the notification's `params` extension or as a second generic notification; D-129-4 pins the hollow shape — recommend `params: { uri, kind, ts }` (uri is spec-mandated; kind/ts are the hollow extension) so the agent can still discriminate ops events.
- **initialize is the gate:** a client that never saw `resources.subscribe: true` should not call subscribe — but the server should still answer `resources/subscribe` correctly regardless; fixtures assert capabilities in the initialize result, not client gating.
- **Session management:** DELETE = explicit session end (client SHOULD, server MAY 405 — we answer 200 today, keep it). After the server terminates a session (TTL sweep), spec says requests with that session id SHOULD get 404 — today's code answers 400 (`:2828`); keeping 400 is consistent with current behavior and D-129-1 ("the agent re-subscribes"); fixtures assert the *observable* (session gone → next POST fails), not the status code choice. `MCP-Protocol-Version` header: clients should send it post-2025-06-18; server treats absence as 2025-03-26 assumption — no code change needed (server never validates it today; do not add validation this phase).

### 5. Rate limit + auth on GET

- `tooMany` (`server.js:6562-6572`) is a plain in-memory counter keyed by string; the MCP bucket is `mcp|<key.id>` (`mcp.js:2905`), 60/min per key. **A GET that reaches the funnel consumes from the same bucket** — subscribe GETs and POSTs share it, exactly what PUSH-02 wants. Since the GET handler sits *after* `:2905`, this is automatic; the fixture just opens/loops GETs until 429.
- **429 on GET observable:** plain JSON error **before the stream opens** — `fail(res, 429, 'mcpTooManyRequests', ...)` (`:2905`) writes `application/json` with `Cache-Control: no-store` and no `text/event-stream` content type. Fixture asserts: `status === 429`, `content-type` starts `application/json`, body parses as `{ error, code: 'mcpTooManyRequests' }`. No SSE error frame — headers never went SSE.
- 401 on GET (bad/missing bearer, cross-key session id): same — `fail()` JSON, pre-stream. **Trap:** never write SSE headers before auth completes; the funnel order guarantees it structurally.

### 6. Test harness for streaming

- Existing helpers buffer: `mcpPost`/`rpc` (`test/mcp.test.mjs:24-59`) use `fetch` + full `res.text()`/`res.json()`. The SSE parse precedent (`:45-53`) already splits `data:` lines and JSON-parses them — reuse the line parsing on a reader.
- Streaming client pattern (Node ≥18 built-ins, zero deps):
  ```js
  const openStream = async (key, session) => {
    const res = await fetch(`${server.base}/mcp`, {
      method: 'GET',
      headers: { accept: 'text/event-stream', authorization: `Bearer ${key}`, 'mcp-session-id': session },
    });
    return res; // caller drives res.body via getReader
  };
  const readFrames = async (res, count, timeoutMs = 5000) => {
    const reader = res.body.getReader();
    const dec = new TextDecoder();
    let buf = '', frames = [];
    const timer = setTimeout(() => reader.cancel(), timeoutMs);
    while (frames.length < count) {
      const { value, done } = await reader.read();
      if (done) break;
      buf += dec.decode(value, { stream: true });
      let i; while ((i = buf.indexOf('\n\n')) !== -1) {
        const chunk = buf.slice(0, i); buf = buf.slice(i + 2);
        const data = chunk.split('\n').filter(l => l.startsWith('data:')).map(l => l.slice(5).trim()).join('');
        if (data) frames.push(JSON.parse(data));
      }
    }
    clearTimeout(timer);
    return frames;
  };
  ```
  Trigger events from a *second* concurrent `rpc()` POST (write tool on the same key) while the reader is pending — the test's natural shape is: open stream → POST writeDoc-driving tool → readFrames(1) → assert hollow payload → close. `test/mcp-ops.test.mjs` (2225-line sibling, `:29` own mcpPost) is the host for ops-stream fixtures; `test/push.test.mjs` (browser web-push) has no SSE streaming precedent — this pattern is new but self-contained.
- Close assertions: after DELETE, `reader.read()` resolves `{ done: true }` (server `res.end()`); after revocation mid-stream, next delivery is skipped and the *next* event after re-auth dies — assert via a follow-up write producing no frame within timeout.
- Note the tests set `accept: 'application/json, text/event-stream'` on POSTs (`:29`) — GET fixtures must send `text/event-stream` (spec-mandated for GET).

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| SSE framing | An SSE library | Manual `data: ...\n\n` writes | D-129 non-goals forbid new deps; framing is 3 lines; Node http handles chunked encoding |
| Rate limiting | New limiter for GET | Same `tooMany` funnel | Already per-key, already in the funnel path |
| Event bus | EventEmitter + subscriptions map | The sessions Map itself is the bus | One process, one workspace per session — a bus would duplicate the registry |

## Common Pitfalls / Trap List

1. **The no-import wall, both sides:** mcp.js never imports server.js. workspace-changed from *MCP* writes emits inside mcp.js's closure (free); workspace-changed from *REST* writes and backup-state events come from server.js → must go through `MCP.emit` returned from `createMcp` (`mcp.js:2959`). Forgetting the return-object extension is the classic miss.
2. **Hook AFTER commit:** emitting inside the `db.tx` callback fires on uncommitted/rolled-back writes. Un-wrap writeDoc's `return await db.tx(...)` (`:293`) and emit after resolution; same for server.js updateDoc (after the `db.run`, `:5034`).
3. **GET must not bypass auth/rate-limit:** the handler sits after `:2905` and reuses the funnel; a naive "handle GET before authenticate" refactor breaks PUSH-02 and leaks a session oracle.
4. **`res.write` on a closed socket:** throws `ERR_STREAM_WRITE_AFTER_END`/EPIPE. Wrap every stream write in try/catch; on throw, mark the entry corpse (`entry.res = null`) and let the sweep drop the registry entry (D-129-2). Also listen: `res.on('close', () => { entry.res = null; })` — client disconnect must not leave a zombie handle the sweep thinks is alive.
5. **Sweep vs live session race:** the sweep must re-check the filter before ending — a session that made an authenticated request between snapshot and kill is not idle. Single-threaded JS makes this safe if the stamp check and delete happen synchronously in one tick.
6. **DELETE path must close the stream first:** `:2945` deletes the entry but the old pattern doesn't touch `entry.res` — end the response BEFORE `sessions.delete`, or the socket hangs until client timeout.
7. **Cross-key on GET:** `:2910` runs before method dispatch — keep the GET branch after it; the fixture proves a key-B GET with key-A's session id gets 401 JSON, not the stream.
8. **Hollow payload ≠ no filter needed:** the payload has nothing to leak, but the ws-binding filter at delivery (`entry.ctx.ws.id === workspaceId`) is still what keeps another workspace's *events* out, and the caps gate keeps ops events from a revoked-caps session. Fixtures: private-ws-event-never-delivered (key scoped elsewhere), caps-cut-ops-stream.
9. **Scope-change drop during an open stream:** `:2914-2916` deletes the entry — must also `entry.res.end()`. Fixture: scope change cuts the stream (next read done:true).
10. **Protocol field name:** `subscribe`, not `subscribed`, in capabilities.resources [VERIFIED: spec]. Also: never send a JSON-RPC *response* (with `id`) on the GET stream — notifications only.
11. **405 removal is observable:** any client (or fixture) relying on the old 405 breaks — grep for 405 expectations in tests (none exist today in `test/mcp.test.mjs`; confirmed by grep).
12. **202 path on POST untouched:** the pipelined sequential POST handling (D-129-2) — don't accidentally switch POST replies to SSE; POST stays buffered JSON.

## Code Examples

### GET handler skeleton (inside handle's try, replacing :2949-2952)

```js
if (method === 'GET') {
  if (!sid || !sessions.has(sid)) return fail(res, 400, 'mcpInvalidRequest', 'Bad Request: Server not initialized');
  const e = sessions.get(sid);
  if (e.res) return fail(res, 409, 'mcpStreamExists', 'SSE stream already open for this session');
  res.writeHead(200, {
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-store',
    'Connection': 'keep-alive',
  });
  res.flushHeaders?.();
  e.res = res;
  e.lastActivity = Date.now();
  res.on('close', () => { e.res = null; });
  return; // do NOT res.end() — the stream lives until DELETE/scope-drop/sweep
}
```

### Delivery (per-delivery filter, D-129-5)

```js
function deliver(sid, e) {
  if (!e.res || !e.queue.length) return;
  // filter: key still live (authenticate already rejects revoked keys per-request,
  // but the stream persists between requests — re-check the db here) + ws binding + caps for ops
  const frames = e.queue.splice(0);      // drain; ring overflow already dropped oldest
  for (const ev of frames) {
    try {
      e.res.write(`data: ${JSON.stringify(ev.frame)}\n\n`);
      e.lastActivity = Date.now();
    } catch {
      e.res = null;                       // corpse; sweep drops the entry
      return;
    }
  }
}
```

### Sweep (D-129-1)

```js
const MCP_TTL_MS = 30 * 60 * 1000;
const sweep = setInterval(() => {
  const cutoff = Date.now() - MCP_TTL_MS;
  for (const [sid, e] of sessions) {
    if (e.lastActivity < cutoff) {
      if (e.res) { try { e.res.end(); } catch {} }
      sessions.delete(sid);
    }
  }
}, 60 * 1000);
sweep.unref?.();  // don't hold the event loop open on process exit
```

## Validation Architecture

### Test Framework
| Property | Value |
|----------|-------|
| Framework | node:test + node:assert (existing suites) |
| Config file | none — plain `node --test` |
| Quick run command | `node --test test/mcp.test.mjs` |
| Full suite command | `npm test` |

### Phase Requirements → Test Map
| Req | Behavior | Test Type | File |
|-----|----------|-----------|------|
| PUSH-01 | subscribe round-trip over SSE streaming client; capabilities advertise `resources.subscribe` | integration | test/mcp.test.mjs (new describe) |
| PUSH-02 | cross-key GET refusal; 429 on subscribe GET (same bucket) | integration | test/mcp.test.mjs |
| PUSH-03 | write-path suites green unmodified; events fire post-commit | regression | existing suites + new emit assertions |
| PUSH-04 | hollow payload; private-ws-event-never-delivered; caps-cut-ops-stream; revocation-cuts-stream | integration | test/mcp.test.mjs + test/mcp-ops.test.mjs |
| lifecycle | TTL sweep; ring overflow (cap 32); DELETE closes stream | integration (fake timers / short TTL via injectable constant) | test/mcp.test.mjs |

**Wave 0 gaps:** the `openStream`/`readFrames` helpers (see §6) — add before implementation; everything else exists.

## Sources

### Primary (HIGH confidence)
- Official MCP spec 2025-06-18, Transports page (fetched this session) — GET/POST/SSE/session rules
- Official MCP spec 2025-06-18, Resources page (fetched this session) — capabilities `subscribe`, list/subscribe/updated shapes, -32002
- `mcp.js` lines read this session: 180-348, 2800-2959
- `server.js` lines read this session: 5027-5055, 6555-6572, 14266-14287, 14385-14404, 3774-3850, 4218, 4257, 4610
- `test/mcp.test.mjs:20-90` read this session

### Secondary
- `.planning/research/MCP-V2.md` item 9 (line refs there predate phases 126-128 — mcp.js grew 2117→2960 lines; this doc's refs are current)

## Assumptions Log

| # | Claim | Section | Risk if Wrong |
|---|-------|---------|---------------|
| A1 | `res.flushHeaders` exists on the Node version in use (Node ≥18.5) — guarded with `?.` anyway | Code Examples | None (optional-chained) |
| A2 | Backup emit sites resolve workspace via the run's task row; exact resolution helper chosen at plan time | Coordinates §3 | Ops events could target wrong ws — fixture pins it |
| A3 | 400 (not spec's 404) on requests to a swept session is acceptable, matching today's `:2828` behavior | Coordinates §4 | Cosmetic; fixture asserts observability not code |
| A4 | Tasks table links backup_runs.task_id → workspace (resolution exists in nearby server.js code) | Coordinates §3 | Planner must locate the exact resolver |

**No npm packages installed this phase** (D-129 non-goal: zero new deps) — Package Legitimacy Audit not applicable. Security: the SSE surface inherits the existing bearer/401/429 funnel; hollow payloads make payload-leak structurally impossible; the only new security-relevant behavior is the per-delivery filter (PUSH-04 fixtures pin it).

## Task Breakdown Suggestion

1. **Tracer:** GET SSE handler + `resources/subscribe` round-trip end-to-end with `openStream`/`readFrames` helpers (proves transport + auth funnel + session id on GET).
2. **Resources methods + capabilities:** `resources/list` (workspace resource), `resources/unsubscribe`, `-32002` on unknown URI, capabilities `{ resources: { subscribe: true, listChanged: false } }` at `mcp.js:2822`.
3. **Emit hook + delivery filter:** closure emitter + `writeDoc` un-wrap + server.js `updateDoc` funnel hook + `MCP.emit` export + backup-transition hooks; per-delivery filter (ws binding, caps gate); ring cap 32.
4. **Lifecycle:** DELETE closes stream (`:2945` path), scope-drop closes (`:2915`), `res.on('close')` cleanup, 30-min sweep timer (`unref`), fixture battery: revocation-cuts-stream, cross-key, 429-on-GET, private-ws, caps-cut, tx-unchanged proof (write-path suites green), ring overflow.
