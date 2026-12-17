---
phase: 185-mcp-residual-gates
verified: 2026-12-15T12:17:00Z
status: passed
score: 16/16 must-haves verified
covered_files:
  - .planning/phases/185-mcp-residual-gates/185-01-PLAN.md
  - .planning/phases/185-mcp-residual-gates/185-01-SUMMARY.md
  - .planning/phases/185-mcp-residual-gates/185-02-PLAN.md
  - .planning/phases/185-mcp-residual-gates/185-02-SUMMARY.md
  - docs/MCP.md
  - docs/wiki/en/mcp-command-manual.md
  - docs/wiki/en/mcp-connect-agent.md
  - docs/wiki/fr/mcp-command-manual.md
  - docs/wiki/fr/mcp-connect-agent.md
  - mcp.js
  - server.js
  - src/locales/de.json
  - src/locales/en.json
  - src/locales/es.json
  - src/locales/fr.json
  - src/locales/nl.json
  - test/mcp-residual-gates.test.mjs
covered_digest: "v2:sha256:775eee7cee7716666b7c20c66d7bc6d31e486b96667b337bb31be9322e064e17"
behavior_unverified: 0
overrides_applied: 0
---

# Phase 185: MCP Residual Gates Verification Report

**Phase Goal:** MCP Residual Gates — archived-workspace gate parity, raw-doc projection redaction, session-registry document retention + caps (MED-01..03)
**Verified:** 2026-12-15T12:17:00Z
**Status:** passed
**Re-verification:** No — initial verification

## Goal Achievement

### Observable Truths

| #   | Truth   | Status     | Evidence       |
| --- | ------- | ---------- | -------------- |
| 1   | MED-01: bearer key for a member of an archived workspace is refused on every MCP path (POST initialize, POST tools/call on pre-archive session, GET SSE, DELETE) with 403 `{error:'This workspace is archived', code:'mcpWorkspaceArchived'}` inside `authenticate()` | ✓ VERIFIED | `mcp.js:374` gate in `authenticate()`; `mcp.js:3628` calls `authenticate(req)` before any protocol work in `handle()`; passing Red-MED-01 integration cell asserts all four paths (test/mcp-residual-gates.test.mjs:103-170) |
| 2   | MED-01: unarchive restores the same bearer key (row re-read per request, no caching) | ✓ VERIFIED | Authenticate re-queries per request (`mcp.js:365`); Red-MED-01 cell archives via operator route, verifies 403s, unarchives, re-initializes SAME key → 200 (test:162-165) |
| 3   | MED-01: 401 existence/membership refusal stays FIRST, 403 archived SECOND; no operator carve-out | ✓ VERIFIED | `mcp.js:367` (`if (!user \|\| !ws \|\| !membership) … 401`) precedes `mcp.js:374` (403); no role/operator condition on the 403; REST parity oracle `server.js:7431-7446` mirrors order |
| 4   | MED-02: `list_activity` / `list_notifications` drop rows whose project is hidden AND rows whose task belongs to a hidden project (task-only rows incl.); null project rows do not drop; unknown/deleted task id kept | ✓ VERIFIED | `mcp.js:2633-2643` (notifications) and `mcp.js:2678-2688` (activity) two-term `visibleRow` built from `readableProjectIds` + `taskProject` map; Red-MED-02a, Red-MED-02c, ghost-task control cells pass |
| 5   | MED-02: filtering happens BEFORE `.slice(0, a.limit ?? 30)`; `limit: 1` returns first visible row | ✓ VERIFIED | `mcp.js:2646-2650` (`.filter(visibleRow)` before `.slice`), `mcp.js:2691` (`.filter(visibleRow).slice(...)`); Red-MED-02b and limit-1 assertion of Red-MED-02c pass |
| 6   | MED-02: `list_labels` counts only over `visibleTasks(ctx, doc)`; member sees count 1; admin mirror residue pinned at 2; `canReadProject` unchanged | ✓ VERIFIED | `mcp.js:1786` iterates `await visibleTasks(ctx, doc)`; Red-MED-02d asserts 1, Residue cell asserts m_admin 2; `canReadProject` body unchanged (`mcp.js:596-609`) |
| 7   | MED-03 slim: `authenticate` selects only `id, slug, name, color, archived` from workspaces; no doc in `ctx.ws`; all consumers keep working | ✓ VERIFIED | `mcp.js:365` exact five-column select; static pin test (test:176-190) passes; `loadDoc` re-selects `doc` (`mcp.js:440`); grep of `ctx.ws.` shows only id/name/slug/color reads; full existing MCP suites green |
| 8   | Named regression cells fail pre-fix and pass post-fix; red transcripts recorded | ✓ VERIFIED | Red logs on disk (`/tmp/opencode/p185-t1-red.log`, `p185-t2-red.log`, `p185-t1-cap-red.log`, `p185-t2-cap-red.log`); red/fix commit pairs in git log (`217a01d7`→`4f78e024`, `a6a287a0`→`ed34479d`, `0af77878`→`fc42e7c6`, `7ce3384c`→`f2477033`); both SUMMARYs transcribe them |
| 9   | Existing MCP suites stay green (`mcp-gates`, `mcp`, `mcp-ops`) | ✓ VERIFIED | `node --test test/mcp-residual-gates.test.mjs test/mcp-gates.test.mjs test/mcp.test.mjs test/mcp-ops.test.mjs` → tests 154, pass 154, fail 0 |
| 10  | MED-03 session cap: `MAX_SESSIONS_PER_KEY = 32`; 33rd initialize → 429 JSON-RPC `-32000` `'Too many MCP sessions for this API key'`, no `mcp-session-id`; per-key not global; DELETE frees slot | ✓ VERIFIED | `mcp.js:178`, guard `mcp.js:3495-3504` in `initialize` before `sessions.set`; Red-MED-03a integration cell passes (32×200, 33rd 429 no header, keyB 200, DELETE then re-init 200) |
| 11  | MED-03 API-key cap: `export const API_KEY_MAX_PER_USER = 64` in mcp.js imported by server.js; `POST /api/keys` counts live keys after validation/membership guards; 409 `tooManyKeys`; revoke frees, expired excluded | ✓ VERIFIED | `mcp.js:187`, `server.js:65`, `server.js:9562-9563` after 400 guards (9550-9554) and 403 membership (9557); count predicate `revoked_at is null and expires_at > ?`; Red-MED-03b cell passes (64×201, 65th 409 tooManyKeys, expired row no-slot, revoke → 201) |
| 12  | `err.tooManyKeys` non-empty in all five locale catalogues | ✓ VERIFIED | `src/locales/{en,fr,es,de,nl}.json:1874` present and non-empty; `test/error-codes.test.mjs` + `test/i18n-core-features.test.mjs` pass |
| 13  | `test/mcp.test.mjs` stays green with no churn (~41 live keys < 64) | ✓ VERIFIED | Suite included in the 154-pass run, file unmodified by phase |
| 14  | Docs: docs/MCP.md (limits, §1, §6, §7) + EN/FR wiki pairs document 403 `mcpWorkspaceArchived`, 429 JSON-RPC session refusal, 409 `tooManyKeys`, 32/64 caps; tool counts untouched | ✓ VERIFIED | `docs/MCP.md:11-16,64,1331-1360,1363`; `docs/wiki/{en,fr}/mcp-connect-agent.md` limits bullets; `docs/wiki/{en,fr}/mcp-command-manual.md` error tables; wiki-i18n/wiki-structure/wiki-validation-134 tests pass; tool counts (25/64) unchanged |
| 15  | Named cap regression cells fail pre-fix and pass post-fix; red transcripts captured | ✓ VERIFIED | Red logs exist; SUMMARYs transcribe red assertions (`200 !== 429` / `201 !== 409`) and commit ids |
| 16  | Existing suites stay green including error-codes, i18n-core-features and wiki suites | ✓ VERIFIED | `node --test test/error-codes.test.mjs test/i18n-core-features.test.mjs test/wiki-i18n.test.mjs test/wiki-structure.test.mjs test/wiki-validation-134.test.mjs` → tests 84, pass 84, fail 0 |

**Score:** 16/16 truths verified (0 present-behavior-unverified)

### Required Artifacts

| Artifact | Expected    | Status | Details |
| -------- | ----------- | ------ | ------- |
| `mcp.js`   | authenticate 5-col select + 403 gate; visibility-filtered projections; MAX_SESSIONS_PER_KEY=32 + initialize guard; API_KEY_MAX_PER_USER=64 export | ✓ VERIFIED | All present at lines 187, 178, 365, 374, 1786, 2633-2691, 3495-3513; substantive, wired through `handle()` |
| `server.js` | API_KEY_MAX_PER_USER import + live-key count + 409 tooManyKeys in POST /api/keys | ✓ VERIFIED | Lines 65, 9558-9563; correctly ordered after 400/403 guards |
| `src/locales/{en,fr,es,de,nl}.json` | `err.tooManyKeys` entries ×5 | ✓ VERIFIED | Line 1874 in each; validated by error-codes + i18n tests |
| `test/mcp-residual-gates.test.mjs` | Red-MED-01/02a-d/03a/03b cells + residue/controls + static pin | ✓ VERIFIED | 460 lines, 11 cells, real server/SQLite, duplicated helpers; all pass |
| `docs/MCP.md` + `docs/wiki/{en,fr}/mcp-{connect-agent,command-manual}.md` | codes/caps documented in lockstep | ✓ VERIFIED | Greps + wiki suites confirm; tool counts untouched |

### Key Link Verification

| From | To  | Via | Status | Details |
| ---- | --- | --- | ------ | ------- |
| `authenticate()` (`mcp.js:358-382`) | `handle()` auth-first funnel (`mcp.js:3624-3630`) | single call before any method branch | WIRED | Test proves POST/GET/DELETE all frozen on archived workspace |
| `list_activity`/`list_notifications`/`list_labels` | `readableProjectIds`/`visibleTasks` (`mcp.js:611-637`) | direct calls, predicate applied before slice | WIRED | Passing integration cells |
| row predicate | `redactDoc` two-term semantics (`server.js:2056-2057`) | mirrored inline (project hidden OR task's project hidden; unknown task kept) | WIRED | Matches plan wording; see observation on WR-01 |
| authenticate select | `ctx.ws` → `sessions.set` entry (`mcp.js:3513`) | `ctx` stored directly, five-column ws | WIRED | Static pin test + no doc read of ctx.ws |
| dispatch initialize | sessions Map per `e.ctx.key.id` count → 429 JSON-RPC reply, no session header | reply writer omits header when `reply.session` absent | WIRED | Red-MED-03a passes |
| `POST /api/keys` guard chain | `API_KEY_MAX_PER_USER` → `fail(res, 409, 'tooManyKeys', …)` | count before insert | WIRED | Red-MED-03b passes |
| `fail(res, 409, 'tooManyKeys', …)` | `err.tooManyKeys` ×5 locales | static extraction + subset tests | WIRED | error-codes + i18n tests pass |
| `docs/MCP.md` | EN/FR wiki pairs | same-commit lockstep edits | WIRED | Wiki suites pass |

### Data-Flow Trace (Level 4)

| Artifact | Data Variable | Source | Produces Real Data | Status |
| -------- | ------------- | ------ | ------------------ | ------ |
| `list_activity` | `doc.data.activity` | `loadDoc(ctx.ws)` DB select | Yes — filtered from stored doc | ✓ FLOWING |
| `list_notifications` | `doc.data.notifs` | `loadDoc(ctx.ws)` DB select | Yes — filtered from stored doc | ✓ FLOWING |
| `list_labels` | counts over `visibleTasks` | `loadDoc(ctx.ws)` + tasks | Yes | ✓ FLOWING |
| `authenticate` | `ws.archived`, `ctx.ws` | per-request DB select (5 columns) | Yes | ✓ FLOWING |
| `/api/keys` cap | `count(*) from api_keys` | live DB query | Yes | ✓ FLOWING |

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
| -------- | ------- | ------ | ------ |
| Phase MCP suites (4 suites, 11 residual cells) | `node --test test/mcp-residual-gates.test.mjs test/mcp-gates.test.mjs test/mcp.test.mjs test/mcp-ops.test.mjs` | tests 154, pass 154, fail 0 | ✓ PASS |
| Locale/error/wiki suites | `node --test test/error-codes.test.mjs test/i18n-core-features.test.mjs test/wiki-i18n.test.mjs test/wiki-structure.test.mjs test/wiki-validation-134.test.mjs` | tests 84, pass 84, fail 0 | ✓ PASS |
| Positive greps | select/MAX_SESSIONS_PER_KEY/API_KEY_MAX_PER_USER/tooManyKeys×5/mcpWorkspaceArchived wiki+docs | all matched | ✓ PASS |

### Probe Execution

No probe scripts declared or conventional for this phase (non-migration source gate phase). Step 7c not applicable.

### Requirements Coverage

| Requirement | Source Plan | Description | Status | Evidence |
| ----------- | ---------- | ----------- | ------ | -------- |
| MED-01 | 185-01 | Archived-workspace gate parity on MCP | ✓ SATISFIED | authenticate 403 gate + all-path integration test |
| MED-02 | 185-01 | Projection redaction in list_activity/list_notifications/list_labels | ✓ SATISFIED | Filter-before-slice + visibleTasks; member parity cells pass |
| MED-03 | 185-01 (slim) + 185-02 (caps) | No workspace-doc retention in session registry + session/key caps | ✓ SATISFIED | 5-column select static pin; MAX_SESSIONS_PER_KEY=32; API_KEY_MAX_PER_USER=64 with 409 + locales |
| SEC-06 (traceability row MED-01..03 → phase 185) | — | Campaign umbrella requirement | ✓ ACCOUNTED FOR | All three IDs mapped to phase 185 in `.planning/REQUIREMENTS.md:56-61`; none orphaned |

### Anti-Patterns Found

No `TBD`/`FIXME`/`XXX`/`TODO` markers in modified files; no stub/placeholder implementations; no new dependencies.

**Open code-review findings (from `185-REVIEW.md` / `185-REVIEW-DISPOSITION.md`) — non-blocking to the phase must-haves:**

| File | Line | Pattern | Severity | Impact |
| ---- | ---- | ------- | -------- | ------ |
| `mcp.js` | 2633-2642, 2678-2687, 1786 | WR-01: `visibleRow` uses `readableProjectIds` which excludes archived projects (archived-project rows dropped for all principals; unknown/deleted project ids dropped while unknown task ids kept) — over-redaction / redactDoc drift | ⚠️ Warning (open) | No hidden-private disclosure leak; member oracle behavior verified as specified in must-haves; recommend follow-up |
| `server.js` | 9562-9566 | WR-02: count-then-insert across awaits (TOCTOU; concurrent key creation can overshoot 64) | ⚠️ Warning (open) | Cap enforced per request as specified; concurrency hardening recommended |
| `src/actions/actions.js` | 2797 | WR-03: pre-existing `toast(tErr(res))` passes result object — new `err.tooManyKeys` never displayed in UI toast | ⚠️ Warning (open) | Server refusal and locale entries are correct and test-pinned; out of phase file scope |
| `src/locales/*.json` | 1874 | IN-01: hardcoded "64" rather than interpolated constant | ℹ️ Info (open) | — |
| `docs/MCP.md` + wiki manuals | 1335 / 1205 / 1227 | IN-02: browser-route 409 listed inside MCP error table | ℹ️ Info (open) | — |

Also informational: `.planning/REQUIREMENTS.md` traceability still reads "Not started" / unchecked boxes for SEC-06 — bookkeeping updated at phase-ship/milestone close, not a phase deliverable.

### Human Verification Required

None — all must-have truths are exercised by passing integration tests (archived freeze on 4 paths + unarchive, hidden-row projections/filter-before-slice, label counts, session cap, key cap) or statically pinned by source/locale/doc tests.

### Gaps Summary

No gaps. All MED-01, MED-02 and MED-03 must-haves (slim select + session cap 32 + key cap 64 + locales + docs) are implemented, wired, and verified by a green 154-test MCP run and an 84-test locale/wiki run. Remaining items are open code-review warnings (over-broad archived/deleted-project row filter, non-atomic key-cap count, pre-existing toast rendering) that do not fail any phase must-have and should be triaged as follow-up work.

---

_Verified: 2026-12-15T12:17:00Z_
_Verifier: the agent (gsd-verifier)_

## Re-verification note — 2026-12-15 (post code-review --fix)

Covered source changed after the original verification run (WR-01 fix `40f76796`, WR-02 `4d1e1b02`, WR-03 `e3a9863c`), triggering stale re-verification. Targeted re-check:

- WR-01 corrected MED-02 semantics: hidden set is now `canReadProject`-only (no archived term) via `hiddenProjectIds`/`hiddenRowFilter` (mcp.js:646-660, applied at :1823/:2674/:2710) — hidden-private rows still undisclosed to members; archived-project history and unknown/deleted ids retained per redactDoc parity. The original MED-02 must-have (hidden rows absent for the member actor) still holds; 5 new cells pin the corrected behavior, admin residue cell untouched.
- WR-02: cap count+insert atomicized (db.tx + per-user mint mutex); 409 semantics unchanged.
- WR-03: UI-only toast fix; no server behavior change.

Suites re-run post-fix: mcp-residual-gates + mcp-gates + mcp.test + mcp-ops = **159 pass / 0 fail** (exit 0). Verdict unchanged: **passed**.
