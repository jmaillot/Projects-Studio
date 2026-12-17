---
phase: 185-mcp-residual-gates
plan: 02
subsystem: mcp
tags: [mcp, security, med-03, session-cap, api-key-cap, tooManyKeys, i18n, docs, red-first]
requires:
  - mcp.js dispatch initialize + sessions Map (registry)
  - server.js POST /api/keys guard chain + api_keys schema
  - test/mcp-residual-gates.test.mjs (185-01 harness)
  - test/error-codes.test.mjs + test/i18n-core-features.test.mjs (×5 locale pins)
  - docs/MCP.md §6/§7 + EN/FR wiki pairs
provides:
  - Per-key MCP session cap MAX_SESSIONS_PER_KEY = 32 (429 JSON-RPC -32000, no session header)
  - Per-user active API-key cap API_KEY_MAX_PER_USER = 64 (409 tooManyKeys) exported from mcp.js
  - err.tooManyKeys in all five locale catalogues
  - Red-MED-03a/03b regression cells in test/mcp-residual-gates.test.mjs
  - docs/MCP.md §1/§6/§7 + EN/FR wiki pairs documenting the caps and refusal shapes
affects: []
tech-stack:
  added: []
  patterns:
    - red-first tracer cells committed separately from the fix (v3.29 campaign convention)
    - per-key registry count loop at initialize (self-healing — no counter map to drift)
    - cap check placed after validation/membership guards (400/403 stay first)
    - server code → 5-locale catalogue in the same commit (D-12 convention)
key-files:
  created: []
  modified:
    - mcp.js
    - server.js
    - src/locales/en.json
    - src/locales/fr.json
    - src/locales/es.json
    - src/locales/de.json
    - src/locales/nl.json
    - test/mcp-residual-gates.test.mjs
    - docs/MCP.md
    - docs/wiki/en/mcp-connect-agent.md
    - docs/wiki/fr/mcp-connect-agent.md
    - docs/wiki/en/mcp-command-manual.md
    - docs/wiki/fr/mcp-command-manual.md
decisions:
  - MAX_SESSIONS_PER_KEY = 32 — strictly below the 60 req/min per-key rate limit so the cap is reachable in one window (audit sketch 64 was masked by the rate limit before it could fire — Pitfall 1)
  - API_KEY_MAX_PER_USER = 64 — above test/mcp.test.mjs's ~41 live-key watermark so the existing suite is untouched (audit sketch 20 would break ~30 tests from ~line 1047 — Pitfall 2; documented deviation)
  - Session-cap refusal is HTTP 429 + JSON-RPC error body (-32000) with NO mcp-session-id header — reply writer omits the header when reply.session is absent; distinct from the fail()-shaped mcpTooManyRequests 429 (T-185-07)
  - Live-key predicate = revoked_at is null AND expires_at > now() — revocation and expiry both free a slot; no DDL, existing api_keys_user index reused
metrics:
  duration: ~40 min
  completed: 2026-12-15T12:15:00Z
  tasks: 3
status: complete
commits: 6
plan_head_before: 75650e86
plan_head_after: b609b0a5
actuals:
  tokens: 48000
  tasks: 3
  commits: 5
---

# Phase 185 Plan 02: MCP Residual Caps (MED-03 — sessions + API keys) Summary

The MCP session registry is bounded at **32 live sessions per API key** (counted by `e.ctx.key.id` at every `initialize`; the 33rd answers HTTP 429 with a JSON-RPC `-32000` error body and no `mcp-session-id` header — per key, never global), and API-key creation is bounded at **64 active keys per account** (`API_KEY_MAX_PER_USER` exported from `mcp.js`, enforced in `POST /api/keys` after the validation/membership guards with the new `409 tooManyKeys` code and its five locale entries) — all documented in `docs/MCP.md` §1/§6/§7 and the EN/FR wiki pairs in lockstep.

## Commits

| Task | Commit | Kind | Content |
|------|--------|------|---------|
| 1 (red) | `0af77878` | test | Red-MED-03a per-key session-cap cell (intentionally red) |
| 1 (fix) | `fc42e7c6` | fix | `MAX_SESSIONS_PER_KEY = 32` + per-key count + 429 JSON-RPC refusal in dispatch initialize |
| 2 (red) | `7ce3384c` | test | Red-MED-03b per-user key-cap cell (intentionally red) |
| 2 (fix) | `f2477033` | fix | `API_KEY_MAX_PER_USER = 64` export + live-key count + `409 tooManyKeys` + err.tooManyKeys ×5 locales |
| 3 | `b609b0a5` | docs | docs/MCP.md §1/§6/§7 + limits; EN/FR wiki pairs in lockstep |

## Task 1 — Red-MED-03a: per-key session cap (MED-03, T-185-05)

**Red transcript** (`/tmp/opencode/p185-t1-cap-red.log`, pre-fix tree):

```
ℹ tests 10
ℹ pass 9
ℹ fail 1
✖ Red-MED-03a [T-185-05] per-key session cap: 33rd initialize answers 429 JSON-RPC
  -32000 with no session header; another key still initializes; DELETE frees a slot
  AssertionError [ERR_ASSERTION]: 33rd initialize is refused with 429
  200 !== 429
```

Failed for exactly the planned reason: the 33rd initialize minted a 34th registry entry with HTTP 200 (unbounded registry).

**Fix** (`mcp.js`):
- Module-local `const MAX_SESSIONS_PER_KEY = 32;` beside the API-key exports — commented: strictly below the 60 req/min per-key rate limit so the cap is reachable in one window (the audit sketch's 64 was masked before it could fire, Pitfall 1).
- In `dispatch`'s initialize branch, BEFORE minting: `for (const [, e] of sessions) if (e.ctx.key.id === ctx.key.id) owned += 1;` — at the cap, `return { status: 429, body: jsonRpcError(id, -32000, 'Too many MCP sessions for this API key') }` with no `session` property, so the POST reply writer (`mcp.js`, handle POST branch) omits the `mcp-session-id` header automatically.
- Per key, never global; `DELETE /mcp`, the idle sweep and scope-drop all delete entries, so slots self-heal with no counter to drift.

**Green** (`/tmp/opencode/p185-t1-cap.log`, all four MCP suites):

```
ℹ tests 153
ℹ pass 153
ℹ fail 0
```

Cell pins: 32 × 200 with session ids → 33rd 429 with `error.code === -32000`, exact message, `mcp-session-id` header null → keyB still initializes (per-key proof) → `DELETE /mcp` on one of keyA's sessions → 200 → fresh initialize on keyA → 200 (freed slot). keyA window budget 35/60.

## Task 2 — Red-MED-03b: per-user active API-key cap (MED-03, T-185-06)

**Red transcript** (`/tmp/opencode/p185-t2-cap-red.log`, pre-fix tree):

```
ℹ tests 11
ℹ pass 10
ℹ fail 1
✖ Red-MED-03b [T-185-06] per-user active API-key cap: 65th creation answers 409
  tooManyKeys; expired rows do not count; revocation frees a slot
  AssertionError [ERR_ASSERTION]: 65th active key refused with 409
  201 !== 409
```

Failed for exactly the planned reason: the 65th key was minted (unbounded active keys per user).

**Fix**:
1. `mcp.js` exports block: `export const API_KEY_MAX_PER_USER = 64;` beside `API_KEY_DAYS` — commented: above `test/mcp.test.mjs`'s ~41 live-key watermark (audit sketch's 20 would break ~30 tests from ~line 1047, Pitfall 2 — documented deviation below).
2. `server.js` import (line 65) gains `API_KEY_MAX_PER_USER` (same precedent as `API_KEY_DAYS`).
3. `server.js` `POST /api/keys`: AFTER `if (!membership) return fail(res, 403, 'notAMember', ...)` and BEFORE key generation — `select count(*) as n from api_keys where user_id = ? and revoked_at is null and expires_at > ?` ([user.id, now()]); at `n >= 64` → `fail(res, 409, 'tooManyKeys', 'At most 64 active API keys per account')`. No DDL; the existing `api_keys_user` index covers the count.
4. `err.tooManyKeys` added to all FIVE catalogues in the same commit (en/fr/es/de/nl, beside `err.invalidExpiry`) — statically pinned by `test/error-codes.test.mjs` (en+fr extraction) and `test/i18n-core-features.test.mjs` (es/de/nl ⊆ en, en ⊆ fr).

**Green** (`/tmp/opencode/p185-t2-cap.log`, six suites):

```
ℹ tests 204
ℹ pass 204
ℹ fail 0
```

Cell pins: 64 × 201 → 65th 409 `tooManyKeys` with a readable message → expired seeded row (`expires_at` one day in the past, every NOT NULL column filled via `withDb`) does not free a slot (retry still 409) → `DELETE /api/keys/:id` on one live key → creation succeeds again (201). `test/mcp.test.mjs` passes untouched (its ~41 live keys < 64).

## Task 3 — Docs: canonical + EN/FR wiki lockstep (T-185-07)

- `docs/MCP.md`: the intro limits list gains two bullets (32 active MCP sessions per API key with the JSON-RPC refusal; 64 active API keys per account with `409 tooManyKeys`); §1 Create an API key notes the cap and that revoking/expiring frees a slot; §6 error table adds the `403 mcpWorkspaceArchived` row (shipped by 185-01, now documented) and the `409 tooManyKeys` row, plus a dedicated "Session-cap refusal" block showing the exact JSON-RPC body `{ code: -32000, message: 'Too many MCP sessions for this API key' }` and the absent `mcp-session-id` header, explicitly distinct from the `mcpTooManyRequests` shape; §7 Keys bullet mentions the cap and the live-key predicate.
- EN/FR wiki pairs in lockstep: `mcp-connect-agent.md` limits bullets (EN + FR counterparts); `mcp-command-manual.md` error tables gain the `403` / `409` rows and the session-cap block (French table headers and formatting preserved).
- Tool counts untouched (22/61 and 25/64 pre-existing drift stays pinned by `test/wiki-validation-134.test.mjs`).

**Green** (`/tmp/opencode/p185-t3-docs.log`): `wiki-i18n + wiki-structure + wiki-validation-134 + error-codes` → tests 58, pass 58, fail 0.

## Constant Decisions (documented deviations from the audit sketches)

1. **`MAX_SESSIONS_PER_KEY = 32`** (audit sketch: 64). With cap 64, requests 61–65 are refused by the pre-existing per-key rate limit (`mcpTooManyRequests`, 60/min) before the session cap can ever fire in one window — the cap would be untestable and effectively masked. 32 is strictly below 60, so the refusal is reachable and pinned in one window; growth is still bounded at 32 entries × keys, each ≤ a 30-min idle sweep.
2. **`API_KEY_MAX_PER_USER = 64`** (audit sketch: 20). `test/mcp.test.mjs` mints ~41 live keys for its single owner account on one long-lived server; a cap of 20 breaks ~30 downstream tests from ~line 1047. 64 leaves every existing suite untouched while still bounding the unbounded-key-creation growth vector; the cap cell is proven on a dedicated fresh server (64 × 201, 65th refused, expired excluded, revocation frees).

## Deviations from Plan

**[Rule 3 - Blocking fix] Harness client delete method is `del`, not `delete`**
- **Found during:** Task 2 (first run of the red cell, before commit)
- **Issue:** The plan's cell sketch used `owner.client.delete(...)`, but `test/helpers/server.mjs`'s client exposes `del` (no `delete` method exists).
- **Fix:** Cell uses `owner.client.del('/api/keys/' + id)`; verified against the harness source before running.
- **Files modified:** test/mcp-residual-gates.test.mjs (in the red commit `7ce3384c`)
- **Commit:** 7ce3384c

No other deviations — the plan executed exactly as written otherwise.

## Verification Commands (all executed, all passing)

- `node --test test/mcp-residual-gates.test.mjs test/mcp-gates.test.mjs test/mcp.test.mjs test/mcp-ops.test.mjs` → tests 153, pass 153, fail 0 (Task 1)
- `node --test test/mcp-residual-gates.test.mjs test/error-codes.test.mjs test/i18n-core-features.test.mjs test/mcp.test.mjs test/mcp-gates.test.mjs test/mcp-ops.test.mjs` → tests 204, pass 204, fail 0 (Task 2)
- `node --test test/wiki-i18n.test.mjs test/wiki-structure.test.mjs test/wiki-validation-134.test.mjs test/error-codes.test.mjs` → tests 58, pass 58, fail 0 (Task 3)
- Full plan verification (all nine suites together) → **tests 238, pass 238, fail 0**
- Greps: `MAX_SESSIONS_PER_KEY = 32` + `API_KEY_MAX_PER_USER = 64` in mcp.js ✓ · `API_KEY_MAX_PER_USER` + `tooManyKeys` in server.js ✓ · `"err.tooManyKeys"` in all five locales ✓ · `mcpWorkspaceArchived` + `tooManyKeys` in docs/MCP.md and both wiki command-manual pairs ✓ · `32` in both wiki connect-agent pages ✓

## Self-Check: PASSED

- FOUND: mcp.js · server.js · src/locales/{en,fr,es,de,nl}.json · test/mcp-residual-gates.test.mjs (Red-MED-03a + Red-MED-03b cells) · docs/MCP.md · docs/wiki/{en,fr}/mcp-{connect-agent,command-manual}.md
- FOUND commits: 0af77878 · fc42e7c6 · 7ce3384c · f2477033 · b609b0a5 (all in `git log`)
- Red transcripts on disk: /tmp/opencode/p185-t1-cap-red.log · /tmp/opencode/p185-t2-cap-red.log (transcribed above)
