# Phase 169: Webhook Hardening & Broken-Windows Disposition - Research

**Researched:** 2026-12-10
**Domain:** Hand-rolled Node server token gating (timing-safe compare) + GSD broken-windows ledger adjudication
**Confidence:** HIGH on HARD-01 mechanics; HIGH on ledger tool semantics; MEDIUM on per-row WINDOWS dispositions (owner ratification is the gate, per D-02)

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions

**D-01 — HARD-01 implementation shape (decided from roadmap; no discussion needed).**
Replace the inline compare at `server.js:9512`
(`process.env.WEBHOOK_TEST_TOKEN && req.headers['x-webhook-token'] === process.env.WEBHOOK_TEST_TOKEN`)
with the existing `passTokenOk` helper (imported at `server.js:64`, already used by the
reminder/webhook/email/backup test routes at lines 7237/7250/7282/7303 — HARD-03 pattern
from 166-01). Constraint: **rejection behavior preserved exactly** — a valid token passes,
an invalid/missing token is rejected as before. Pinned by a regression test.
Note for the planner: `tokenOk` at :9512 also gates `body.fetch` / `body.lookup` / `body.now`
overrides — the swap must not change which requests get those override powers; only the
comparison mechanics change (timing-safe). The route's own entry guard at :7250 already
uses `passTokenOk`; this is the second layer.

**D-02 — WINDOWS-01 adjudication process: research-first batch with owner ratification (user-selected).**
The agent investigates each of the 19 open rows against the CURRENT codebase (is the defect
still real? verifiably superseded by later work? test now passing?), then proposes
`fixed` or `waived` per row WITH evidence, and the owner ratifies the batch before any
ledger write. No row is adjudicated without the owner seeing the evidence bundle.

**D-03 — Waive policy for stale/deferred verification rows (user-selected).**
Rows that are deferred manual verifications (Firefox UAT re-runs, browser smokes) or
documented transient flakes get **waived with a recorded reason** — honest ledger, stay
visible until actually run/fixed. NOT bulk-waived with a blanket reason: each waive
carries its own specific reason. Rows that are cheap to verify (e.g. a flaky test that
can be re-run in isolation, lint debt since fixed) may be proposed as `fixed` when the
evidence supports it — the research pass decides per row, owner ratifies.

**D-04 — Ledger write mechanics (decided by WINDOWS-01 success criteria).**
JSON first, table derived: edit the fenced JSON source of truth in `.planning/WINDOWS.md`,
then regenerate the rendered table from it. Use `gsd-tools windows fixed <id>` /
`gsd-tools windows waive <id> "<reason>"` (or equivalent JSON edit + regeneration per the
tool contract) — verify afterwards that `gsd_run windows status` reports an `open_count`
consistent with the adjudications and that no table/JSON drift exists. All 20 rows total:
row 15 is already `resolved` (superseded by 163-05), row 16 already `resolved` — the 19
"open" rows per the frontmatter (1–14, 17–20) are the adjudication surface; status
frontmatter counters must end consistent (`open_count: 0` expected if every open row
becomes fixed or waived).

**D-05 — Scope boundaries.**
- Rows 1–14 predate the current milestone structure; "verifiably superseded" is a valid
  `fixed` path — e.g. toast-wiring replaced by later i18n work, lint debt cleared by
  later phases. Evidence = the commit/phase that superseded it, cited in the reason.
- NO opportunistic code fixes beyond HARD-01: if research shows a row's defect is still
  real and cheap to fix, propose it — but any actual fix becomes part of the plan only if
  the owner approves during ratification (scope creep guard). Otherwise waive with reason.
- Phase 170 owns the integrated gate closure (QUAL-01) — nothing here re-runs the gate.

### the agent's Discretion

Not specified in CONTEXT.md. (The CONTEXT carries `### Decisions (locked — do not re-ask)` and a
`### Open items for research (not user questions — agent work)` block, R-01/R-02/R-03, which this
research discharges.)

### Deferred Ideas (OUT OF SCOPE)

No `## Deferred Ideas` section in CONTEXT.md. The binding scope exclusions are D-05: no
opportunistic code fixes beyond HARD-01, and no gate re-run (QUAL-01 belongs to Phase 170).
</user_constraints>

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|------------------|
| HARD-01 | The webhook test route's inline token compare (`server.js:9512`) uses the fixed-size timing-safe `passTokenOk` helper — rejection behavior preserved (HARD-03 pattern from 166-01) | Exact call-site shape that satisfies the existing MJ-01 structural pin (`test/pass-token.test.mjs:40-53`); the three-override gate semantics to preserve (`server.js:9513-9515`); a zero-network, deterministic regression-test design (§ HARD-01 below) |
| WINDOWS-01 | Every open broken-windows entry (19 rows) reaches a terminal adjudication — `fixed` (code fixed this milestone or verifiably superseded) or `waived` (owner-ratified reason recorded) — table regenerated from the fenced JSON, `windows status` `open_count` consistent, no row silently dropped | Per-row evidence bundle (§ WINDOWS-01 Row Evidence); **the ledger is currently table/JSON drifted and refuses every CLI write** (§ Critical Finding 1) — repair must precede adjudication; exact CLI verb surface and failure modes (§ Ledger Tool Contract) |
</phase_requirements>

## Summary

Two independent deliverables. **HARD-01** is a five-token change with one non-obvious trap: the repo already pins *every* `passTokenOk(` call site in `server.js` to a literal `!process.env.X ||` precheck shape (`test/pass-token.test.mjs:40-53`), so a naïve `process.env.WEBHOOK_TEST_TOKEN && passTokenOk(...)` swap **turns an existing security regression test red**. The correct shape is the negated "rejected" form the five internal pass routes already use. The second trap is the regression test: an invalid token does **not** produce a 4xx on this route (the route's real guards are sameOrigin→auth→manage-only→hook-active→known-event); the token only unlocks the `body.fetch` / `body.lookup` / `body.now` injection powers. So "rejection behavior preserved" has to be observed through a *side effect of the injection*, not through a status code.

**WINDOWS-01** is not a documentation chore — the ledger is currently in a state where **the first `windows waive`/`windows fixed` call is guaranteed to fail**. The rendered table disagrees with the fenced JSON source of truth on four rows (16, 17, 18 render stale text; 19 and 20 are missing entirely), and `writeLedgerAtomic` refuses any write when the on-disk table ≠ `renderTable(on-disk JSON)` (`WINDOWS_LEDGER_TABLE_DRIFT`). Repair-then-adjudicate is the only working order. Separately, **the CONTEXT's row arithmetic is wrong**: `open_count` is 19 and the open set is **1–15, 17–20** — row 15 is *open* in the JSON (row 16 is the already-`fixed` one). The 19-row surface is intact, but row 15 must be adjudicated, and it is the one row CONTEXT says is already resolved.

All 19 rows have been investigated against HEAD with concrete evidence (13 proposed `fixed`, 6 proposed `waived`), matching D-03's policy. Final expected counters: `open 0 / waived 6 / fixed 14 / total 20`.

**Primary recommendation:** Two plans, executed in either order (independent). Plan A = HARD-01 (one call-site edit + one discriminating route-level test, satisfying the MJ-01 pin). Plan B = (1) repair the table/JSON drift programmatically, (2) present the 19-row evidence bundle for owner ratification, (3) apply the ratified statuses + reasons as a single JSON-first regeneration, (4) prove `windows status` reports 0/6/14/20 and that the drift guard predicate now passes.

## Critical Finding 1 — the ledger refuses all writes at HEAD (blocks WINDOWS-01 step 1)

Verified drift, computed read-only against HEAD (`cf692d8b`) with the shipped ledger module:

| Symptom | Detail |
|---|---|
| Rows 19, 20 | present in the JSON, **absent from the rendered table** (table stops at row 18) |
| Row 16 | table row says `status: resolved` (not a valid status) with `reason`/`resolved_at` in the wrong columns; JSON says `fixed` with a long reason |
| Row 17, 18 | table description text is the pre-edit wording; JSON description was later shortened |
| Trailing prose | four legacy park-closure table lines (`kind = deviation`, ids 118/125) sit **below** the closing JSON fence (lines 301–304) — historical park closures, not ledger entries |

The write path is a hard guard, not a warning ([VERIFIED: ~/.config/opencode/gsd-core/bin/lib/broken-windows.cjs:938-965] — quoted verbatim):

```
const onDiskEntries = parseJsonBlock(existing, preImageExpectedTotal);
const expectedTable = renderTable(onDiskEntries);
const actualTable = extractTableRegion(existing, preImageExpectedTotal);
if (actualTable === null) {
  throw new WindowsError(exports.REASON.WINDOWS_LEDGER_TABLE_DRIFT, ...
```

with `WINDOWS_LEDGER_TABLE_DRIFT: 'windows_ledger_table_drift'` in the frozen `REASON` enum
([VERIFIED: broken-windows.cjs:98]). Consequences:

- `gsd_run windows fixed <id>` and `gsd_run windows waive <id> "<reason>"` **all fail** until the table matches the JSON. There is no `--force`, no repair verb (`Available: status, append, waive, fixed` [VERIFIED: `windows` with no subcommand]).
- Deleting the table entirely does *not* help: `extractTableRegion` returns `null` → the guard throws with the "table region could not be located" message (same REASON).
- Only a **programmatic regeneration** (write the byte-exact `renderTable(entries)` output, or a full `renderLedger` rewrite) can clear it. Hand-writing table rows is exactly what produced this state (commit `187241b1` hand-edited row 16's table cells alongside the JSON).

**Repair recipe (verified logically against `writeLedgerAtomic`'s own predicate):** read `.planning/WINDOWS.md`, `JSON.parse` the ```` ```json ```` block, compute `renderTable(entries)` with the module's own renderer (never a re-implementation — column escaping of `\` and `|` is easy to get wrong), splice it into the table region (keep everything from the last `| id | phase | kind | …` header line to just before the fence, keep the trailing prose), write. Then re-run the read-only comparison — the guard predicate must report identical — before the first CLI mutation.

## Critical Finding 2 — CONTEXT row arithmetic is wrong (row 15 is open, not resolved)

| Source | Claim | Reality at HEAD |
|---|---|---|
| CONTEXT D-04 | "row 15 is already `resolved` (superseded by 163-05), row 16 already `resolved`" | row 16 = `fixed` ✓; **row 15 = `open`** with `reason: ""` and `resolved_at: null` |
| CONTEXT D-04 / phase description | 19 open rows = "1–14, 17–20" (that set is 18 rows) | 19 open rows = **1–15, 17–20** (frontmatter `open_count: 19` + `fixed_count: 1`) |
| STATE.md / REQUIREMENTS.md | 19 open rows: "1–14, 17–20" | same off-by-one |

`gsd_run windows status` recomputes from entries and would throw `windows_ledger_malformed` if the frontmatter disagreed — it returns `19/0/1/20`, so the JSON is self-consistent and the prose is the wrong part. **The plan must adjudicate row 15** (proposed: `waived`, transient load-contention flake — see evidence table) and must not carry the "1–14" set forward.

## Architectural Responsibility Map

| Capability | Primary Tier | Secondary Tier | Rationale |
|---|---|---|---|
| Timing-safe token comparison | API / Backend (`server.js` route handler + `pass-token.mjs` pure module) | — | The comparison is a server-side authority decision; `pass-token.mjs` is deliberately a separate module because `server.js` boots a real server on import, so the unit test can import the helper directly |
| Override authorization (`fetch`/`lookup`/`now`) | API / Backend | — | `tokenOk` only decides whether test-injection powers attach to a delivery; it is an authorization input, never a response status |
| Behavioral regression pin | Test tier (`test/webhook-routes.test.mjs`, real server + real SQLite) | Pure unit (`test/pass-token.test.mjs`) | The route contract (200 + `ok:false` even for a refused injection) only exists at the HTTP layer; the helper's timing-safe shape is already pinned at the unit layer |
| Ledger adjudication | Planning artifact (`.planning/WINDOWS.md`) + gsd tooling | — | Not product code; the only executable surface is `gsd-tools`'s `windows` verbs, which own atomicity, locking and the drift guard |
| Ledger table rendering | gsd tooling (`renderTable`) | — | Must never be hand-rolled; escaping + column order are the tool's contract |

## Standard Stack

No new dependencies. This phase touches hand-rolled Node code and a planning artifact only.

### Core
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| `node:crypto` (`createHash('sha256')` + `timingSafeEqual`) | Node v24.21.0 runtime builtin | Fixed-size timing-safe compare | Already the project's chosen mechanism (`pass-token.mjs`); both sides hashed to 32 bytes so input length never leaks |
| `node:test` + `node:assert/strict` | Node v24.21.0 builtin | Test runner | Whole repo's suite (`npm test` → `node --test --test-concurrency=2 --test-timeout=120000 test/*.test.mjs`) |
| `gsd-tools windows {status,append,waive,fixed}` | `@opengsd/gsd-core` shim on this machine | Ledger reads/mutations | The only writer that maintains frontmatter counters, atomic rename, cross-process lock and the drift guard |

### Supporting
| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| `eslint` (repo config `eslint.config.js`) | repo-installed | Lint evidence for rows 6/7/8 | `npx eslint <file>` returns clean at HEAD for all three cited files |
| `webhook-ssrf.js` (`ssrfOk`, `pinnedFetch`) | in-repo | Supplies the zero-network refusal used by the HARD-01 test | Hook URL with a private IP literal is refused after a local-only `dns.lookup` — no DNS server, no socket |

### Alternatives Considered
| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| `passTokenOk` | Inline `crypto.timingSafeEqual` in `server.js` | Rejected by D-01 and by HARD-03 precedent; a second hand-rolled compare is the divergence class Phase 166 removed |
| CLI `windows waive/fixed` for all 19 rows | Single JSON-first regeneration | The CLI cannot record a `reason` on `fixed` (see below), D-05 wants the supersession cited *in the reason*, and row 16's precedent carries a reason — so a regeneration pass is needed regardless. CLI remains the **verification** surface |
| Hand-editing the rendered table | `renderTable`/`renderLedger` output | Hand-editing is what broke the ledger (commit `187241b1`); cell escaping (`\\` before `\|`) and column order are not reproducible by hand |

**Installation:** none.

## Package Legitimacy Audit

No external packages are installed in this phase — no `package.json` change, no new import. Package Legitimacy Gate not applicable. (The phase *does* bump `package.json`'s `version` field for the mandated release tag; that is a version string, not a dependency.)

## Ledger Tool Contract (R-03 answered)

Verbs [VERIFIED: `gsd-tools windows` → `Error: Unknown windows subcommand: (none). Available: status, append, waive, fixed`]:

| Verb | Argv shape | Effect | Failure modes that matter here |
|---|---|---|---|
| `windows status` | none | Prints `{ ok: true, ledger: { schema_version, open_count, waived_count, fixed_count, total_count, last_updated, entries[] } }` — **same JSON in human and `--raw` mode** | Throws `windows_ledger_malformed` if frontmatter counts ≠ entries-derived counts. This is the acceptance oracle for WINDOWS-01 |
| `windows waive <id> "<reason>"` | 2 positionals (extra positionals tolerated) | Sets `status='waived'`, `reason`, `resolved_at=now`, recomputes counters, rewrites atomically under `.planning/.WINDOWS.lock` | `windows_waive_reason_empty`, `windows_id_not_found`, `windows_already_resolved`, **`windows_ledger_table_drift`** (blocks today) |
| `windows fixed <id>` | 1 positional | Sets `status='fixed'`, `resolved_at=now`; **leaves `reason` untouched** (so an existing reason survives, but a fresh `fixed` gets `reason: ''`) | same as above |
| `windows append …` | flags | Not used by this phase | — |

Notes that shape the plan:

- `markWaived` validates only non-emptiness of the reason — it does **not** run `rejectBacktickRun`. A reason containing a 4-backtick run would terminate the ```` ```json ```` fence and brick the next parse. **Never put 4+ backticks in a waive reason.** Pipes and quotes are fine (pipes are escaped by `renderTable`; apostrophes just need shell-safe quoting).
- `resolved_at` is always set by the tool via `new Date().toISOString()`; frontmatter `last_updated` follows. A regeneration script must set both itself.
- `fixed` cannot record evidence. Row 16's precedent (reason carries the 163-05 supersession citation) means fixed rows here should also carry a reason → a post-CLI JSON edit + regeneration, i.e. the same regeneration routine as the repair. **Recommendation:** do the repair, then apply statuses/reasons as one JSON-first regeneration, then use `windows status` as the oracle; optionally prove CLI-writability afterwards.
- Locks: `.planning/.WINDOWS.lock` (cross-process, 50-attempt budget). A stale lock file from a crashed writer is reclaimed automatically — nothing for the plan to clean up.
- `workflow.windows_enforce` is **not set** in `.planning/config.json` (verified), so `/gsd-ship` will not hard-block on the count; WINDOWS-01's `open_count: 0` is a phase criterion enforced by verification, not by the ship gate.

## Architecture Patterns

### HARD-01 call-site pattern (the shape the existing pin forces)

Every current site uses the negated guard; the MJ-01 test asserts the regex `/!\s*process\.env\.[A-Z_]+\s*\|\|/` against **every** `server.js` line containing `passTokenOk(` (comments excluded only when the line *starts* with `//`) [VERIFIED: test/pass-token.test.mjs:45-51].

```js
// server.js:7250 — the precedent shape (one of five)
if (!process.env.WEBHOOK_TEST_TOKEN || !passTokenOk(req.headers['x-webhook-token'], process.env.WEBHOOK_TEST_TOKEN)) {
```

Recommended replacement at `server.js:9512-9515` (boolean-identical to today's truthiness; keeps the env precheck first; keeps the three override gates untouched):

```js
/* HARD-01 (Phase 169): the compare was a raw === (timing side channel).
   The env-existence precheck stays FIRST — same shape as the five internal
   pass routes, and test/pass-token.test.mjs's MJ-01 pin requires it. The
   helper's own Boolean(envValue) belt rides underneath. */
const testTokenRejected =
  !process.env.WEBHOOK_TEST_TOKEN || !passTokenOk(req.headers['x-webhook-token'], process.env.WEBHOOK_TEST_TOKEN);
const tokenOk = !testTokenRejected;
const fetchFn = tokenOk && body?.fetch ? webhookTestFetch(body.fetch, []) : undefined;
const lookup = tokenOk && body?.lookup ? webhookTestLookup(body.lookup) : undefined;
const atMs = tokenOk && Number.isFinite(body?.now) ? body.now : now();
```

Do **not** write `const tokenOk = process.env.WEBHOOK_TEST_TOKEN && passTokenOk(...)` — that line matches the scan (`passTokenOk(`) and fails the `!env ||` regex, reddening `test/pass-token.test.mjs`.

Do **not** place `passTokenOk(` inside a `/* … */` block-comment line that does not start with `//` — the scan counts it as a call site and it will fail the regex. Writing the helper's name without the paren is safe.

### Behaviour to preserve (route semantics, not status codes)

`POST /api/workspaces/:slug/projects/:pid/webhooks/:hookId/test` guards, in order: `sameOrigin` → `requireUser` → project manage permission → hook exists → `hook.status === 'active'` → `WEBHOOK_EVENTS.includes(event)`. `tokenOk` is **not** one of those guards; it only grants the test-injection powers:

```js
const fetchFn = tokenOk && body?.fetch ? webhookTestFetch(body.fetch, []) : undefined;
const lookup  = tokenOk && body?.lookup ? webhookTestLookup(body.lookup) : undefined;
const atMs    = tokenOk && Number.isFinite(body?.now) ? body.now : now();
```

[VERIFIED: server.js:9505-9522]. An invalid/missing token therefore still returns **200**; it simply runs the delivery un-injected (`atMs = now()`, no injected fetch, real SSRF guard). "Rejection preserved" = *the override powers stay gated*, and the test must observe that through a side effect.

### Regression-test design (zero network, deterministic)

Use a hook whose URL is a **private IP literal** — `https://10.0.0.1/w`. `ssrfOk` always calls the resolver, but for a numeric host `dns.lookup` answers locally (no DNS server, no socket), then `deniedIp('10.0.0.1')` → `a === 10` → `{ ok:false, reason:'denied-ip: 10.0.0.1' }` [VERIFIED: webhook-ssrf.js:19-23, 30-50]. The delivery therefore lands `status='failed'`, `last_error` containing `ssrf refused`, with `next_attempt_at = atMs + BACKOFF_MS[0]` (`60_000`) [VERIFIED: webhook-retry.js:12, 23-31; server.js:3782-3796].

That makes `body.now` the discriminator:

| Case | `atMs` | `next_attempt_at` | Assertion |
|---|---|---|---|
| `x-webhook-token: TOKEN` (valid) + `now: NOW` | `NOW` (a day ago) | `NOW + 60_000` | within a minute of `NOW + 60_000` → the override was honoured |
| `x-webhook-token: 'wrong'` (or header absent) + `now: NOW` | real `now()` | ≈ `now + 60_000` | `Math.abs(row.next_attempt_at - (NOW + 60_000)) > 3_600_000` → the override was **not** honoured |

Both calls return HTTP 200 with `{ ok:false, error: /ssrf/ }` — assert that too, so the test also documents that the token gate never changes the route's status contract. If the swap regressed to always-true, case 2's `next_attempt_at` collapses onto `NOW + 60_000` and the test goes red; if it regressed to always-false, the existing `POST /test rides the real pipeline` test (line 224) goes red because the injected fetch would no longer be honoured. Together the pair is discriminating in both directions.

Suggested test file: `test/webhook-routes.test.mjs` (R-02 answered — it already owns the send-test route contract, `insertHook`, `webhook_deliveries` reads and the `NOW` window constant). Add one or two `test(...)` cases; record the delta in the SUMMARY because the gate baseline (3528 tests) moves and Phase 170 re-freezes it.

### Anti-patterns to avoid
- **Asserting a 4xx for a bad token on `/test`** — there is none; the route returns 200 by design. A test written that way is wrong, not failing code.
- **Observing the token gate through DNS/network** — an un-injected delivery resolves for real; that is slow, network-dependent, and forbidden by the house standard.
- **Hand-writing ledger table rows** — the exact failure mode that produced Finding 1.
- **`windows waive` with a blanket reason** — explicitly forbidden by D-03; each waive carries its own specific reason.
- **Dropping the trailing legacy park rows (lines 301–304)** — they are historical park closures ("Park record closed, not rewritten"), not ledger entries. Preserve them as trailing prose unless the owner explicitly ratifies removal.

## WINDOWS-01 Row Evidence (19 open rows, investigated at HEAD `cf692d8b`)

Proposed dispositions follow D-03. `fixed` = verifiably superseded / no longer reproducible at HEAD, with the evidence to cite in the reason. `waived` = deferred manual verification, documented-by-design seam, or transient flake with no deterministic cause.

| # | Kind | Row gist | Evidence at HEAD | Proposal |
|---|---|---|---|---|
| 1 | unmet-truth | Language-switch toast renders in English ~1.5 s (t() resolves before catalogue load); "phase 8 replaces the wiring" | The success toast is **gone**: `IN.langSel` now `await setLocale(code)` first and only toasts on a failed PATCH (`toast.localeSaveFailed`). The cited line 2180 is now `A.shareInvite` — the old wiring was replaced [VERIFIED: src/actions/actions.js:3548-3563] | `fixed` — superseded by the later i18n wiring (D-05's own example) |
| 2 | unrun-verify | Manual Firefox re-run of 12-UAT tests 1–2 (Chromium cannot exercise Firefox's PDF viewer) | Artifact archived to `.planning/milestones/v1.2-phases/12-real-file-uploads-and-previews/12-UAT.md`; the live `.planning/phases/12-*` path no longer exists. Manual-only by construction | `waived` — manual Firefox verification still unrun; Chromium geometry/redirect pin is the automated stand-in |
| 3 | deviation | Pre-existing v1.2 failure `test/i18n-prefs.test.mjs:246` '## Phase 6' ROADMAP assertion | The assertion still exists (now ~:288-290, `roadmap.slice(indexOf('## Phase 6'), indexOf('## Phase 7'))`) and the suite is green at HEAD (gate 0 fail) [VERIFIED: test/i18n-prefs.test.mjs:287-292 + README of the v1.2 archive note at :32] | `fixed` — the ROADMAP regained the section; the assertion now passes |
| 4 | unmet-truth | 13-DECISIONS D-04 landing-phase contradiction + D-13 copy-scope ambiguity (VERIFICATION gaps) | Archived `13-VERIFICATION.md` records "**Re-verification:** Yes — after gap closure (plan 13-02, commits 85cc20a, 6a4b6cb, f282a71, a8a2001)" and both gaps row-marked `CLOSED` | `fixed` — closed by 13-02 gap closure |
| 5 | deviation | Interim replay-guard divergence: disable/regen step-ups still verify against `users.two_fa_last_step` until Plan 02 converts them | All step-up paths now call `verifyTotpAgainstFactors` (`server.js:8741, 8807, 8865, 8997, 9083`); remaining `two_fa_last_step` references are schema/migration/backfill only (`:528, :1235, :6171, :6208`) [grep at HEAD] | `fixed` — the conversion landed; no replay compare against the legacy column survives |
| 6 | deviation | Pre-existing lint debt (13 errors) in `test/totp-rewrap.test.mjs` cleared by 31-03 | `npx eslint test/totp-rewrap.test.mjs` → **no output (clean)** | `fixed` — lint clean at HEAD |
| 7 | deviation | Pre-existing Phase 60 lint error: `lastRequestedWindow` unused, `src/pages/dashboard.js:36` | `npx eslint src/pages/dashboard.js` → **no output (clean)**; the identifier no longer exists in the file | `fixed` — lint clean at HEAD |
| 8 | deviation | Pre-existing Phase 60 lint error: `fileURLToPath` unused, `test/dashboard-client.test.mjs:17` | `npx eslint test/dashboard-client.test.mjs` → **no output (clean)** | `fixed` — lint clean at HEAD |
| 9 | unrun-verify | 84-02 manual browser smoke of both team-pick surfaces deferred to e2e/verify-work | `src/features/team-pick.js` present (3 550 B); the row itself records 7 source pins + full unit suite + chunk gate as coverage | `waived` — manual browser smoke still unrun; automated coverage unchanged |
| 10 | deviation | D-16 recovery test asserts via the delivery-kick log (test-process DB read-visibility quirk after the export snapshot fence) | `test/backup-rotation.test.mjs:368-400` still asserts through the documented enqueue → delivery-kick seam (explicit comment at :394-397). It is the accepted seam, not a regression | `waived` — documented-by-design test seam; no defect left to fix |
| 11 | unrun-verify | Pre-existing `due.reminder` claim failure in `test/webhook-events.test.mjs` | `node --test test/webhook-events.test.mjs` → **21/21 pass, 0 fail** at HEAD, including "a due task with a subscribed hook yields exactly ONE due.reminder delivery per reminder claim" | `fixed` — no longer reproduces; cite the green isolated run |
| 12 | deviation | 89-05: `npm test` baseline carried 4 pre-existing failures + scheduler load-flake | Archived `89-05-SUMMARY.md` (milestone v3.3). The v3.24 re-frozen gate baseline is **3528/3494 pass/0 fail/34 skipped, exit 0** (STATE.md D-05) | `fixed` — superseded: the baseline has 0 failures |
| 13 | deviation | 90-01: 2 pre-existing failures (french-typography Phase-88 S3 keys; webhook-routes health test) verified pre-existing at `a7e59e51` | `test/backup-routes.test.mjs:44-51` records "the 'exactly 2 documented failures' baseline identity … is retired — baseline is now 0 documented failures: french-typography fixed (v3.10) and webhook-routes was the D-06 time-bomb, not a stable failure"; the health test is green at :128-159 | `fixed` — both cited failures retired (v3.10 + D-06 fix) |
| 14 | unmet-truth | Flaky full-suite failure (2/3): sweep-during-active-run expects `skipped_overlap` row, got 0; passes isolated | The test at `:170` now carries the **147-02 determinism rewrite**: "a loopback S3-shaped sink HOLDS the manual run's upload PUT open, pinning the overlap window exactly … No more blob-size timing race for the active window." `node --test test/backup-scheduler.test.mjs` → **13/13 pass** isolated | `fixed` — the 147-02 rewrite removed the race; cite 147-02 + the green isolated run |
| 15 | deviation | Out-of-scope transient flake: `test/restore-overwrite.test.mjs:1003` outbox claims `0!==2`, passes 3/3 isolated | Line 1003 is now a different (163-02 orphan-claim) test; `node --test test/restore-overwrite.test.mjs` → **40/40 pass** isolated at HEAD. **NOTE: this row is `open` in the JSON — CONTEXT's "row 15 is already resolved" is wrong** | `waived` — load-contention transient with no deterministic cause; green 40/40 isolated. (Alternative: `fixed` — owner's call at ratification) |
| 17 | deviation | 163-02 Task 1: probe-shim caller contract `body.userId → body.token` (also `test/pg-matrix.test.mjs:465-468`), files outside `files_modified` | The contract is the committed state: `test/restore-routes.test.mjs:177-181` posts `{ action:'claim', token:'user-1' }` and the suite passes; the change is in the repo, not a pending deviation | `fixed` — the deviation landed and is the current contract |
| 18 | deviation | 163-02 Task 2: claim-CAS-loss 409 identity covered structurally, race unreachable in-process | `restoreLockClaimIdentity` exists at `server.js:7081` and every 409 branch returns it (`:12158, 12169, 12288, 12297, 12465, 12474`) | `fixed` — the shared-identity builder is in place; the structural bar (Amendment 4 ii) is met as recorded |
| 19 | unmet-truth | 167-09: 163 historical slot raws unrecoverable (0/20 `stdoutSha256` digests match); a real-tree audit honestly reports `rawPresent:false`, so 167-13's all-slots verify stops | The evidence lives **sealed** at `.planning/milestones/v3.24-phases/163-flk-04-restore-lock-lifecycle/evidence/proof-attempts.jsonl`; the ledger's `file` field still names the pre-archive `.planning/phases/163-*` path. Sealed evidence is append-only (STATE.md blocker): the missing raws cannot be manufactured, and manufacturing green is forbidden | `waived` — honest strict auditor outcome on unrecoverable historical raws; sealed history cannot be rewritten |
| 20 | deviation | 167-09: `audit-sc1.mjs` evidence root defaults to repo root; `--evidence` re-roots ALL registry source resolution | The behaviour is the documented contract: the tool's own usage text says "`--evidence <dir>` repository-root override for evidence resolution" (`scripts/qualify/audit-sc1.mjs:856-861`, header at `:31`), per 167-09-SUMMARY Decisions #1 | `waived` — documented-by-design flag semantics, not a defect |

**Rollup:** 13 × `fixed` (1, 3, 4, 5, 6, 7, 8, 11, 12, 13, 14, 17, 18) + 6 × `waived` (2, 9, 10, 15, 19, 20) = 19. With row 16 already `fixed`: final `.planning/WINDOWS.md` frontmatter must read `open_count: 0 / waived_count: 6 / fixed_count: 14 / total_count: 20`.

**Stale `file` fields worth flagging to the owner (not silently "fixed"):** rows 2, 4, 12, 19 point at pre-archive `.planning/phases/…` paths. Correcting them is a JSON-field edit (part of the same regeneration) and is recommended for rows 2/4/19 so the ledger does not point readers at non-existent paths — but it changes recorded history, so it belongs in the ratification batch.

**Row 10 caveat (MEDIUM confidence):** the disposition rests on the assertion still riding the kick seam at HEAD. If a later phase re-pointed it at a direct DB read, the row becomes `fixed` instead. The evidence above is what the planner should hand to the owner.

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Timing-safe token compare | A second inline `timingSafeEqual` or a length precheck | `passTokenOk` from `pass-token.mjs` | Fixed-size digests, empty-env belt, and a discriminating structural regression test already exist |
| Ledger table rendering | Hand-written markdown rows | `renderTable` / the tool's own renderer | `cell()` escapes `\\` before `\|`; column order is fixed; hand-editing produced the current drift |
| Ledger bookkeeping (counters, lock, atomic rename) | `sed`/`jq` in-place edits + manual count updates | `windows status` / `windows waive` / `windows fixed`, or a regeneration that goes through the module | Frontmatter↔entries cross-check throws on any disagreement; the rename retry and cross-process lock are non-obvious |
| SSRF-safe test target | A mock DNS/HTTP layer in the new test | A private IP-literal hook URL | `ssrfOk` refuses it locally: deterministic, zero sockets, mirrors the per-attempt production guard |

## Common Pitfalls

### Pitfall 1: The MJ-01 pin reddens on the obvious swap
**What goes wrong:** `process.env.WEBHOOK_TEST_TOKEN && passTokenOk(...)` is the natural rewrite and it fails `test/pass-token.test.mjs:40-53` ("calls passTokenOk without the 'unset env fails first' precheck").
**Why:** the test scans every `server.js` line containing `passTokenOk(` and requires `/!\s*process\.env\.[A-Z_]+\s*\|\|/`.
**Avoid:** write the negated "rejected" form (pattern above) so the precheck is literally first, as at `:7237/:7250/:7282/:7303/:7315`.
**Signals:** `npm test` red on `pass-token.test.mjs` with a `server.js:95xx` line number.

### Pitfall 2: "Rejection" is invisible in the status code
**What goes wrong:** a test asserting `403`/`404` for a bad token on `/test` can never pass — the route returns 200 regardless, and re-reading the route suggests loosening the assertion (forbidden).
**Why:** the token only gates the `fetch`/`lookup`/`now` injections.
**Avoid:** assert the injection side effect (`next_attempt_at` reflects `body.now` only when the token is valid), plus `ok:false`/`ssrf` for the un-injected run.
**Signals:** a test that needs a real network call or a 10 s timeout.

### Pitfall 3: The first ledger write is refused (drift guard)
**What goes wrong:** `windows waive 1 "…"` returns `windows_ledger_table_drift` and the phase stalls mid-adjudication with a half-applied ledger.
**Why:** rows 16/17/18 render stale text and rows 19/20 are missing from the table (Finding 1).
**Avoid:** repair the table first, then prove the predicate passes (read-only comparison) **before** any mutation; apply all 19 statuses in one coherent pass so a crash cannot leave a half-adjudicated ledger.
**Signals:** the first CLI call failing with `windows_ledger_table_drift`; a table whose last row is `| 18 |`.

### Pitfall 4: A waive reason bricks the file (`reason: ''` is fine, 4 backticks are not)
**What goes wrong:** `markWaived` does not run `rejectBacktickRun`; a reason containing ```` ```` ```` terminates the JSON fence and the next `parseLedger` throws `windows_ledger_malformed` — an unreadable ledger that also fails the ship gate closed.
**Avoid:** no 4+ backtick runs in any reason; prefer prose without backticks at all. Verify with `gsd_run windows status` after the write.
**Signals:** `Ledger JSON code block not terminated`.

### Pitfall 5: Fixed rows lose their evidence
**What goes wrong:** `windows fixed <id>` leaves `reason: ''`, so D-05's "evidence cited in the reason" is unmet and a future reader sees a bare `fixed`.
**Avoid:** either backfill `reason` in the same JSON-first regeneration (recommended; row 16 already carries a reason this way) or accept the phase SUMMARY as the evidence home and say so explicitly.
**Signals:** `windows status` showing `status: fixed`, `reason: ""` for rows 1/3/4/…

### Pitfall 6: CONTEXT's row set is off by one
**What goes wrong:** the plan adjudicates 18 rows (1–14, 17–20), leaving row 15 open → `open_count: 1`, criterion 2 and 3 both fail.
**Avoid:** drive the work-list from `gsd_run windows status` (`entries.filter(e => e.status === 'open')`), never from prose; that yields exactly 1–15, 17–20.

## Code Examples

### Replacing the compare (server.js:9512)
```js
// Source: server.js:9513-9515 (unchanged gates) + server.js:7250 (precedent shape)
const testTokenRejected =
  !process.env.WEBHOOK_TEST_TOKEN || !passTokenOk(req.headers['x-webhook-token'], process.env.WEBHOOK_TEST_TOKEN);
const tokenOk = !testTokenRejected;
const fetchFn = tokenOk && body?.fetch ? webhookTestFetch(body.fetch, []) : undefined;
const lookup = tokenOk && body?.lookup ? webhookTestLookup(body.lookup) : undefined;
const atMs = tokenOk && Number.isFinite(body?.now) ? body.now : now();
```

### Discriminating route test (test/webhook-routes.test.mjs)
```js
// Pattern sources: existing postTest helper (:206-215), NOW constant (:15),
// ssrfOk IP-literal refusal (webhook-ssrf.js:19-23,30-50),
// next_attempt_at = atMs + BACKOFF_MS[0] (webhook-retry.js:12, server.js:3791-3794)
test('HARD-01: the /test token gate still rejects — overrides ride the timing-safe compare only', async () => {
  const mk = (id) => insertHook({ id, url: 'https://10.0.0.1/w' }); // private IP literal → refused with zero DNS/network
  const send = (hook, token) =>
    fetch(`${server.base}/api/workspaces/${ws.slug}/projects/p1/webhooks/${hook.id}/test`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', cookie: owner.cookie(), ...(token ? { 'x-webhook-token': token } : {}) },
      body: JSON.stringify({ event: 'task.created', now: NOW }),
    }).then(async (r) => ({ status: r.status, data: await r.json().catch(() => null) }));
  const row = (id) => withDb(server.dbPath, (db) => db.prepare('select * from webhook_deliveries where hook_id = ?').get(id));

  const ok = mk('wh-hard01-ok');
  const okRes = await send(ok, TOKEN);                     // valid token → body.now honoured
  assert.equal(okRes.status, 200);
  assert.equal(okRes.data.ok, false, 'the private literal is refused by the SSRF guard');
  assert.ok(String(okRes.data.error).includes('ssrf'));
  assert.ok(Math.abs(row(ok.id).next_attempt_at - (NOW + 60_000)) < 60_000, 'valid token → the clock override applies');

  const bad = mk('wh-hard01-bad');
  const badRes = await send(bad, 'not-the-token');          // invalid token → overrides ignored
  assert.equal(badRes.status, 200, 'the route status contract is unchanged');
  assert.equal(badRes.data.ok, false);
  assert.ok(String(badRes.data.error).includes('ssrf'));
  assert.ok(Math.abs(row(bad.id).next_attempt_at - (NOW + 60_000)) > 3_600_000, 'invalid token → the clock override must NOT apply');

  const none = mk('wh-hard01-none');
  const noneRes = await send(none);                        // missing header behaves like an invalid one
  assert.equal(noneRes.status, 200);
  assert.ok(Math.abs(row(none.id).next_attempt_at - (NOW + 60_000)) > 3_600_000, 'missing token → the clock override must NOT apply');
});
```

### Drift predicate check (read-only; the guard's own comparison)
```js
// Source: broken-windows.cjs:944-952 (renderTable vs extractTableRegion)
const m = require('<gsd-core>/bin/lib/broken-windows.cjs');
const raw = fs.readFileSync('.planning/WINDOWS.md', 'utf8');
const entries = /* parsed entries */;
console.log(m.extractTableRegion(raw, entries.length) === m.renderTable(entries) /* must print true */);
```

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|---|---|---|---|
| Raw `===` token compare on the webhook test route | `passTokenOk` (SHA-256 both sides + `timingSafeEqual`) | Phase 166 (HARD-03) for the 5 internal routes; Phase 169 for `/test` | Closes the prefix-length timing channel; no behaviour change on the 200/`ok:false` contract |
| Hand-edited ledger table | Table derived from fenced JSON; drift guard refuses mismatched writes | gsd-core #3689 | Every write re-renders the table; a drifted file must be regenerated, not patched |
| Fixture-based release accounting | 4-surface version identity test (`test/release-identity.test.mjs`) | Phase 121 | A version bump must touch `package.json`, both lockfile version fields, and the CHANGELOG's first heading together |

**Deprecated/outdated:** the ledger status value `resolved` — the enum is `open | waived | fixed` only; any prose or table cell using `resolved` is drift.

## Assumptions Log

| # | Claim | Section | Risk if Wrong |
|---|-------|---------|---------------|
| A1 | Node joins duplicate non-`set-cookie` request headers into a single comma-joined string, so `req.headers['x-webhook-token']` is never an array and `String()` in `passTokenOk` cannot turn a previously-rejecting input into an accepting one | HARD-01 call-site pattern | LOW — if a duplicate-header client could produce an array, `'a,b'` still cannot equal a single secret; behaviour unchanged in practice |
| A2 | `test/backup-scheduler.test.mjs`'s 147-02 rewrite genuinely removed the full-suite race (not merely narrowed it); a full-suite run was not executed this session (only the 13-test isolated file) | Row 14 | MEDIUM — if the flake still fires in a full run, `fixed` is wrong and the row should be `waived`; the owner can decide at ratification |
| A3 | Row 10's delivery-kick assertion is still the intended seam (no later phase replaced it with a direct DB read) | Row 10 | LOW-MEDIUM — a `fixed`/`waived` swap; both are terminal |
| A4 | Row 20's `--evidence` semantics are intended by design rather than an unfinished wart | Row 20 | LOW — if the owner considers the re-rooting a latent bug, it becomes a scope item (D-05 forbids opportunistic fixes) |
| A5 | No automated test asserts the ledger's contents, so repairing/regenerating `WINDOWS.md` cannot redden `npm test` | WINDOWS-01 | LOW — `grep WINDOWS.md test/` finds comment references only (governance/locale-registry-fixture/backup-routes headers) |
| A6 | The next release tag is a patch bump (`v3.25.11`) or a minor bump (`v3.26`) per AGENTS.md's feature/patch rule | Release tagging | MEDIUM — AGENTS.md mandates a tag per pushed session but leaves the bump class to judgement; the owner decides at ship time |

## Open Questions

1. **Do fixed rows carry a reason?** — (RESOLVED: yes — statuses and reasons applied in one JSON-first regeneration, seen 169-02 Task 3; row-16 precedent followed)
   - What we know: `windows fixed` cannot record one; row 16's precedent does carry one; D-05 asks for the supersession citation in the reason.
   - Recommendation: yes — apply statuses and reasons in a single JSON-first regeneration, and keep the tool as the verification surface. Owner ratifies the wording (D-02 requires the evidence bundle anyway).

2. **Repair-then-CLI vs single regeneration?** — (RESOLVED: repair first (169-02 Task 1), then one regeneration pass (169-02 Task 3); the CLI stays the verification surface only)
   - What we know: both clear the drift; only the regeneration path can attach reasons to `fixed` rows; the CLI path needs 19 invocations plus a reason backfill.
   - Recommendation: one regeneration pass (table derived from JSON by the module's own renderer, trailing prose preserved), then `windows status` as the oracle. If the executor prefers the CLI, the drift repair is still a mandatory pre-step.

3. **Row 15: `waived` or `fixed`?** — (RESOLVED: proposed `waived`; the owner may flip it to `fixed` at the ratification checkpoint — 169-02 Task 2 item 1)
   - What we know: 40/40 isolated green at HEAD; the row describes a load-contention flake logged out-of-scope in Phase 151.
   - Recommendation: `waived` (D-03's transient-flake rule). Flip to `fixed` only if the owner accepts one green isolated run as proof.

4. **Stale `file` paths on rows 2/4/12/19** — correct them during the regeneration, or leave recorded history untouched? Recommendation: correct 2/4/19 (they point at non-existent `.planning/phases/…` paths), leave 12 as-is (its summary exists in the archive under the same relative name). — (RESOLVED: correct 2/4/19 to the verified archive paths, subject to owner ratification — 169-02 Task 2 item 2 and Task 3 step 3)

## Environment Availability

| Dependency | Required By | Available | Version | Fallback |
|------------|------------|-----------|---------|----------|
| Node.js | server + `node --test` | ✓ | v24.21.0 | — |
| `gsd-tools.cjs` shim | `windows status/waive/fixed` | ✓ | `@opengsd/gsd-core` at `~/.config/opencode/gsd-core/bin/gsd-tools.cjs` (identity unverified this session; `windows` verbs respond) | Regeneration path requires `bin/lib/broken-windows.cjs` from the same install |
| `eslint` | Rows 6/7/8 evidence | ✓ | repo-local (`npx eslint`) | — |
| Network / DNS | NOT required | ✓ (deliberately avoided) | — | The HARD-01 test targets a private IP literal; `ssrfOk` refuses locally |

**Missing dependencies with no fallback:** none.
**Missing dependencies with fallback:** none.

## Validation Architecture

> `workflow.nyquist_validation` is **absent** from `.planning/config.json` → treated as enabled.

### Test Framework
| Property | Value |
|----------|-------|
| Framework | `node:test` (builtin) + `node:assert/strict`; Node v24.21.0 |
| Config file | none — suite is invoked by glob from `package.json` |
| Quick run command | `node --test test/webhook-routes.test.mjs` |
| Full suite command | `npm test` (`node --test --test-concurrency=2 --test-timeout=120000 test/*.test.mjs`) |

### Phase Requirements → Test Map
| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| HARD-01 | Valid token still grants the `fetch`/`lookup`/`now` overrides; invalid/missing token still does not; route still answers 200 | integration (real server + SQLite, zero network) | `node --test test/webhook-routes.test.mjs` | ✅ (new case added) |
| HARD-01 | Every `passTokenOk(` call site keeps the env-existence precheck | structural unit | `node --test test/pass-token.test.mjs` | ✅ (must stay green, now 6 sites) |
| WINDOWS-01 | All 19 open rows terminal; counters consistent; no table/JSON drift | tool-level verification (not `npm test`) | `gsd_run windows status` → `open 0 / waived 6 / fixed 14 / total 20`; plus the read-only drift predicate printing `true` | ✅ (no file to add) |

### Sampling Rate
- **Per task commit:** `node --test test/webhook-routes.test.mjs test/pass-token.test.mjs`
- **Per wave merge:** `npm test` (full suite; the baseline moves by the new case count and is re-frozen by QUAL-01/Phase 170)
- **Phase gate:** full suite green + `gsd_run windows status` showing `open_count: 0` before `/gsd-verify-work`

### Wave 0 Gaps
- None — `test/webhook-routes.test.mjs`, `test/pass-token.test.mjs`, `test/helpers/server.mjs` (`startServer` env injection, `withDb`) all exist and are green at HEAD. No new framework or fixture is needed.

## Security Domain

> `security_enforcement` is absent from `.planning/config.json` → enabled.

### Applicable ASVS Categories
| ASVS Category | Applies | Standard Control |
|---------------|---------|-----------------|
| V2 Authentication | no | — (route guard is session/`requireUser`, already in place) |
| V3 Session Management | no | — |
| V4 Access Control | yes | The `tokenOk` gate grants test-injection powers; it must remain an authorization input, never a status-code change. Env-existence precheck stays first (MJ-01 pin) |
| V5 Input Validation | yes (adjacent) | `body.now` must be `Number.isFinite`-checked before use — already the case; the swap must keep it |
| V6 Cryptography | yes | `crypto.timingSafeEqual` over fixed 32-byte SHA-256 digests; never a hand-rolled compare, never a length precheck before the digest |

### Known Threat Patterns for this stack
| Pattern | STRIDE | Standard Mitigation |
|---------|--------|---------------------|
| Token prefix/length leaking via response-time delta | Information Disclosure | Fixed-size digest compare (`passTokenOk`); no secret-dependent precheck before it |
| Unset-env auth bypass (`'' === ''` authenticates) | Spoofing / Elevation | Call-site `!process.env.X ||` precheck **and** the helper's `equal && Boolean(envValue)` belt |
| Un-injected test delivery escaping to the network in CI | — (test-integrity) | Private IP-literal hook URL refused by `ssrfOk` before any socket |
| Ledger corruption via fence-breaking text | Tampering | No 4-backtick runs in descriptions (validated on append) or waive reasons (not validated — see Pitfall 4) |

## Sources

### Primary (HIGH confidence)
- `server.js:9505-9522` (Read) — the `/test` route's override gates and the inline compare at `:9512`
- `server.js:7237-7315` (grep) — the five `passTokenOk` call sites and their `!env ||` shape
- `pass-token.mjs` (Read) — helper contract, empty-env belt, "the unset-env existence precheck stays at each call site"
- `test/pass-token.test.mjs:40-53` (Read) — the MJ-01 structural pin (regex + `passTokenOk(` line scan)
- `webhook-ssrf.js:19-50` (Read) — `deniedIp` incl. `a === 10`, `ssrfOk` always resolves then denies
- `webhook-retry.js` (Read) — `BACKOFF_MS[0] = 60_000`, `nextAttemptMs`
- `db-adapter.mjs:378-395` (grep) — `webhook_deliveries` columns (`next_attempt_at`, `last_error`, …)
- `.planning/WINDOWS.md` (Read) — frontmatter `open_count: 19 / waived_count: 0 / fixed_count: 1 / total_count: 20`, the table, and the fenced JSON
- `~/.config/opencode/gsd-core/bin/lib/broken-windows.cjs:1-1143` (Read) — `REASON` enum, `renderTable`/`extractTableRegion`, `writeLedgerAtomic` drift guard, `markWaived`/`markFixed`, CLI verb dispatch
- `node --test test/webhook-events.test.mjs` → 21/21 pass; `test/backup-scheduler.test.mjs` → 13/13; `test/restore-overwrite.test.mjs` → 40/40 (executed this session at `cf692d8b`)
- `npx eslint test/totp-rewrap.test.mjs src/pages/dashboard.js test/dashboard-client.test.mjs` → clean
- `gsd_run windows status` → `19/0/1/20`, entries as quoted

### Secondary (MEDIUM confidence)
- `git log --oneline -- .planning/WINDOWS.md` + `git show 187241b1` — the hand-edit that produced the row-16 table drift
- `.planning/milestones/v1.3-phases/13-investigation-invariant-pinning/13-VERIFICATION.md` — gap-closure re-verification for row 4
- `test/backup-routes.test.mjs:44-51` — the "baseline is now 0 documented failures" note retiring row 13's two failures

### Tertiary (LOW confidence)
- Row 10's "documented-by-design" reading (A3) and row 20's "intended design" reading (A4) — both rest on the row text plus in-repo comments, not on an owner statement.

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH — no dependencies; the helper, the runner and the ledger tool are all in-repo or verified on this machine
- Architecture (HARD-01 mechanics): HIGH — call-site shape forced by an existing pin; discriminator derived from raw file reads
- Architecture (ledger mechanics): HIGH — the drift guard and verb surface were read line by line and reproduced against the live file
- Per-row WINDOWS dispositions: MEDIUM — evidence is concrete but the terminal status is the owner's ratification (D-02)

**Research date:** 2026-12-10
**Valid until:** 2027-01-09 (ledger rows are code-state claims; re-verify row evidence if HEAD moves before execution)