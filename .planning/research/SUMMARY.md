# Project Research Summary — v3.27 "Everything Carried"

**Project:** Projects-Studio — zero-dependency, self-hosted, multi-tenant PM workspace (hand-rolled `node:http` server, vanilla-JS + Vite SPA, dual-engine SQLite/Postgres document store, 64-tool MCP surface, sealed qualification pipeline)
**Domain:** Closeout milestone — inventory/discharge of carried debt plus one genuinely new product feature (server-authoritative start/stop timer)
**Researched:** 2026-12-10 (all four researchers, independently, at HEAD `v3.26.1` / `ba53609a`)
**Confidence:** HIGH — every load-bearing claim was read out of this repository at a named `file:line`, not inferred.

---

## Executive Summary

This is **not a build milestone with some cleanup attached — it is a closeout milestone with one build item inside it.** Four of the seven advertised workstreams were researched independently by all four agents and all four reached the same conclusion: domain admission rules (SEED-261119-f3w) shipped in full at v3.0 Phases 75–76; ESLint is already exit 0 because v3.24's 118→0 sweep repaired the four "accepted errors" that v3.27 still lists; and the v3.17 wiki debt is largely discharged by adjacent work (search empty state, breadcrumb anchors, a live `switcherTarget`, an existing `e2e/wiki.spec.mjs`). Planning these as build/fix phases produces either no work or — the documented failure mode — *manufactured* work: rule churn, deleted justifications, "fixing" code that works. The correct instrument for them is a measurement-first closure phase whose legitimate outcome is a terminal record with evidence and zero product bytes. Only two things are genuinely absent: **deny-list semantics** (an owner decision, not an implementation) and optionally an **operator-scoped effective-policy GET**.

The one real product-code workstream is the **start/stop timer** (SEED-261203-7kp). Its architecture is fully determined by the repo, and the single most expensive available mistake is storing ticking state in the workspace document: the doc is written whole under a `revision` compare-and-set, so a tick would 409 every co-editor every minute (`store.js:203` → `S.ui.conflict` freezes all writes), and the escape hatch (`bumpRevision:false`) causes the same member's next PUT to *silently delete* the timer row, because `diffTimeEntries` only holds *foreign* rows (`time-entry-policy.js:284-295`). The recommendation is unanimous across all four files: **running state in its own table, one open timer per user, elapsed derived from an absolute `started_at`, and a stop that writes exactly one ordinary time entry through the existing funnel.** Entries stay entries — every reader (rollups, `project-time.js`, MCP `task_time`/`workspace_time_report`, Time tab, xlsx export) then lights up with zero changes.

The milestone's real cost driver is **seal economics, not phase count**: the qualification gate is sealed once against a frozen candidate, and any product byte or test count that moves afterwards invalidates the sealed evidence, the 1,273-file byte-identity check and the FLK/D89 captures. So the plan must be shaped to produce **one gate re-freeze total**: closure wave (no bytes) → one product-code wave (all bytes, timer + optional admission GET) → token pins (test-only, written against final source) → evidence at the sealed candidate → integrated gate + tag. The three highest risks are: a timer tick landing in the doc (a rewrite, not a bug fix), a second admission lane drifting from `domains.js` (an invisible bypass), and pin brittleness — the `passTokenOk` pins are **line-shaped** against `server.js` at prettier's 160-column width, so a wrapped call reads as a security regression.

---

## Key Findings

### Status correction — the single most important table in this research

| # | Workstream | Verified state | Verdict |
|---|---|---|---|
| 1 | Per-route `passTokenOk` pins | **OPEN** — 4 of 6 `passTokenOk` sites have no named behavioural case (`pass-token.test.mjs` has 10 cases: MJ-01 general shape + HARD-01 webhook count) | **BUILD** (test-only) |
| 2 | Tag-rule amendment | **OPEN** — `AGENTS.md` still asserts "every session that pushes must tag" | **CLOSURE** (doc-only) |
| 3 | Domain admission rules | **SHIPPED** at v3.0 Phases 75–76 — `domains.js` (97 lines), 6 door call sites + MCP parity, 32–37 case matrix + ~18 SSO cases, 3 keys ×5 locales, boot log, DEPLOY + wiki | **CLOSURE** (evidence walk) |
| 4 | Start/stop timer | **OPEN** — no table, no route, no `src/core/timer.js` | **BUILD** (the only product code) |
| 5 | Wiki debt sweep (v3.17) | **MOSTLY DISCHARGED** — `src/wiki/search.js:183` empty state, `e2e/run-wiki.mjs` + Playwright config, `switcherTarget` live at `src/core/wiki-site.js:76`/`:200` | **CLOSURE** (adjudication) |
| 6 | ESLint cleanup | **DISCHARGED** — `npx eslint .` → exit 0, no output; `npx prettier --check .` → clean (re-measured this session at `ba53609a`) | **CLOSURE** (annotation) |
| 7 | FLK-03 / D89-01 reopen | **OPEN as evidence work** — both terminal negatives recorded; **both triggers consumed** at the v3.24 close | **EVIDENCE** (D89-01 needs a fresh owner decision) |

**Consequence:** do not plan phases named "add domain admission rules", "resolve the v3.18 eslint errors", or "fix the wiki debt". Each of those titles is falsified by the tree.

### Recommended Stack

**Zero new runtime dependencies, zero new dev dependencies, zero build-step changes, no lockfile movement.** Every capability the milestone needs is already a language built-in in use: `node:http` (three more regex match blocks in the existing dispatch chain), `node:sqlite`/`pg` behind `db-adapter.mjs` (one more `create table if not exists`), `crypto.randomUUID` (`uid()`, `server.js:1267`), `node:test` + `mock.timers` (deterministic clock advancement, no sleep-based waits), and `scripts/qualify.mjs`'s frozen verb router for the reopen attempts. The avoid-list is decisive and each entry would *fork a single source of truth*: no `luxon`/`dayjs` (D-16: `tz.js` `localParts` is the one local-time funnel — a second time library forks the midnight boundary, the most bug-prone seam in time tracking); no `uuid`, no `express`, no `better-sqlite3`/ORM (breaks zero-dep *and* the portable-common-SQL rule, D-10), no `zod`, no `supertest`/`nock`, no realtime transport (there is no client `EventSource`; `MCP.emit` feeds MCP sessions only).

- **Node ≥24 pinned, `node:sqlite` at Stability 1.2 (release candidate)** — the API surface used is exercised by 25+ existing tables; the adapter isolates any churn to one file.
- **Dual-engine discipline is the only mechanical risk:** every new epoch-ms column must be registered in `PG_EPOCH_COLUMNS` (`db-adapter.mjs:567-580`) or pg overflows 32-bit `integer` at `Date.now()` scale on the first insert; every table must appear in **both** `server.js` `SCHEMA` *and* `db-adapter.mjs` `SQLITE_SCHEMA` (the mirror-sync test enforces it); no `insert or ignore` in `SCHEMA` (`pgSchemaVariant` is DDL-only → PG boot 42601).
- **Timer storage decision (unanimous):** `started_at` persisted once, elapsed derived on read. `running_timers`/`active_timers` (single row per user, PK `user_id`) and `time_timers` (history-bearing, `id` PK + **partial unique index** on the open row) are the two shapes on the table; they differ only in whether stopped rows are kept. See the gap list — this is a discuss-phase decision, not a stack one.

### Expected Features

**Must have (this milestone):**
- Domain admission — *confirmation scope only*: evidence walk (6 doors, 32-case matrix, boot log, docs) recorded as "shipped at v3.0, verified at v3.27"; `.env.example`/DEPLOY clarification of `''` = deny-all and `*` = allow-all. Optional and worth writing: an instance-admin read-only effective-policy GET + one read-only Governance card (booleans/domains only, never on anonymous `/api/config`, never echoing an email).
- Timer: start on task **and** subtask, server-persisted `started_at`, exactly one running timer per user; elapsed display **derived** from server time with a skew offset, visible in the drawer *and* a shell-level topbar chip (a timer you navigate away from is abandoned); stop → one ordinary entry via the existing seam, server-computed minutes with a stated rounding rule; cancel/discard with an armed confirm; 1440-minute cap with explicit keep/discard; `Can edit` permission parity; ×5 locales in the same commit.

**Should have (v3.27.x, triggered):** cross-midnight split into two dated entries (trigger: a real complaint); "continue last task" prefill; forgotten-timer nudge on the *existing* notification cadence (the new table's `ended_reason='abandoned'` counts are exactly its trigger); `timer_start`/`timer_stop` MCP tools (trigger: agent-side time usage).

**Deliberately out — name these as out, do not silently omit:** deny-lists (unless the owner explicitly authorizes them — see gaps); `*.domain` regex/suffix matching; per-workspace admission policy; DNS/MX/disposable checks; runtime-editable lists; pause/resume segments; multiple concurrent timers; per-second server tick writes; idle detection / auto-tracker / offline reconciliation; billing rates, timesheet approvals, invoicing; a **second timer-entry model**; cross-user "who is tracking now" presence; MCP timer tools in v3.27 (the `tools/list` pin is 64 — deferral must be recorded so the count does not drift).

### Architecture Approach

One new table, four routes in one family, one tx-scoped stop flow, one client ticker. The component map is explicit about what must stay **UNTOUCHED**: `domains.js`, the `mergeClientDoc` time branch, `project-time.js`, `subtree.js`, xlsx export, and all three MCP time tools — because the timer writes an *ordinary* entry.

**Major components:**
1. **`time_timers` table** (NEW) — one open row per (workspace, user); `started_at` (+ `heartbeat_at` recommended), `stopped_at`, `ended_reason` (`stopped|discarded|abandoned`), `minutes`, `entry_id`, note. Enforced one-open via **partial unique index** `… (workspace_id, user_id) where stopped_at is null` — the only form that survives concurrency. Both engines support partial indexes, but **no partial index exists in this schema today**, so it is a first-use needing an explicit `db-adapter` case on both backends plus the pg-contrast lane. Belt-and-braces: a conditional insert inside `db.tx` with a unique-violation catch (the `oidc_identities` idiom, `server.js:7536-7548`) — never read-then-insert, which passes on SQLite's global mutex and fails on PG READ COMMITTED.
2. **Route family** `/api/workspaces/:slug/timers` (NEW) — `POST` start (idempotent: same target → `200 created:false`; different target → `409 timerAlreadyRunning` **with the running target**, never a silent auto-stop), `GET …/active` (+ `serverNow`), `POST …/:id/stop`, `DELETE …/:id`. Declared beside `timeExportMatch` (`server.js:13791`); `requireWorkspace(…,'member')` + `sameOrigin(req)`; `Can edit` via `projectPermFor` + `teamsOfMember` — the exact MCP `log_time` gate, no new permission machinery.
3. **The stop flow** (NEW, the one likely-mistake site) — modelled on `mcp.js:424 writeDoc`, **not** `updateDoc`: `updateDoc` uses module-level `db.get`/`db.run`, which on PG land **outside** the checked-out tx client (`db-adapter.mjs:790-795`). Inside one `db.tx(scope)`: re-resolve the target from the live doc, re-check the permission floor, compute minutes, `diffTimeEntries({appendOnly:true, mint:uid, actorId})`, append the activity row (reuse the existing `loggedTimeOn` verb), `revision+1`, `syncTaskFts(scope,…)` in-tx (D-07), then close the timer row. Clear the row only **after** the entry write commits — a stale row is recoverable, a lost span is not. Emit `MCP.emit` **post-commit**.
4. **Stop response reuses the existing ack contract** — `{revision, timeChanges:[…]}`, byte-compatible with the doc-PUT ack (`server.js:13280-13288` → `store.js:304-323`). The client must `adoptRevision()` before any further write or its next debounced PUT 409s (the revision trap). Factor `applyTimeChanges()` out of `commitTimeEntry` so the PUT path and the stop path converge on one merge implementation.
5. **`src/core/timer.js` + topbar chip + drawer control** (NEW/MOD) — one 1 s `setInterval` that updates **one text node by id** (never calls `render()`; the `backupPollTick` precedent), torn down via `ROUTE_TEARDOWN`, paused on `visibilitychange`, reconciled at workspace entry and by a low-frequency `GET …/active`. New `data-a` ids join the frozen `TIME_ACTIONS` set in `test/helpers/time-machine-pins.mjs` — the legacy `data-a 634` / `data-v 96` / `data-r 64` counts stay byte-stable; bumping the legacy number is the anti-pattern.
6. **Abandoned-timer handling** — boot sweep + a low-frequency `.unref()`'d interval with try/catch **and** `.catch()` (an uncaught throw in `setInterval` kills the process), marking rows older than a bound as `abandoned` **without writing any entry**, then surfacing keep/discard on the next `GET …/active`. Never bill a 3-day timer as 1440 minutes.

### Critical Pitfalls

1. **B1 — ticking into the versioned document.** The single most expensive mistake available here; it produces a rewrite. A tick write invalidates every open client's revision → `S.ui.conflict` freezes all saves → the recovery toast **drops unsaved local edits** (`src/main.js:167-176`). The `bumpRevision:false` escape is worse: the member's own next PUT omits the row and `diffTimeEntries` deletes it silently (holds fire only for *foreign* rows). **Avoid:** state in its own table; exactly one revision bump, at a human-initiated stop. Also never pre-create a 1-minute placeholder to hold the slot — `minutes` has a hard floor of 1 and the placeholder makes the node permanently `nodeHasTime`, blocking structural deletion.
2. **A1/A2/A3 — a second admission lane, and deny-list semantics.** `groups.js:32,49` already contains a "mirrors `domains.js`" copy: precedent for the wrong move. Deny parsing must reuse `canonicalizeDomain`/`parseDomainList` and be evaluated on the *same* canonicalized value, exact `Set.has` only — no `endsWith` (blocks `notevil.com`: an outage), no `includes` (misses the target). The four allow states × deny are **~16 combinations**, and the inherit-via-`??` idiom silently answers questions nobody asked: deny must **not** inherit, and `allow='*'` + deny is the only sanctioned "everything except" deployment. Decide precedence as a numbered decision **before** code. A4: never gate `createUser` — a denied `ADMIN_EMAIL` boots an instance with zero accounts and no operator; keep enforcement at the doors and prove the bootstrap lane with a test.
3. **B2/B3/B6 — clock arithmetic.** Never accumulate ticks (`setInterval` delay is a lower bound; a blocked loop loses ticks permanently; a stopped process stops the counter while wall time does not). Never bill `now − started_at` across a weekend: add a heartbeat and cap at it, and follow the restore-lock rule — a fresh claim is *retained and logged*, not swept. Minutes are whole 1–1440 on one calendar `date` derived from the **stored member tz** (not the device), so foreign-device stops can produce a future date and be refused. Clamp clock jumps to `[0,…]`, and route >1440 through a named refusal + keep/discard, never a silent truncation.
4. **B4/B5 — orphans and double starts.** Resolve `(project, task, subtask)` **at stop**, from the live doc, and give each disappearance its own keyed outcome: archived project (mutation *held* for non-admins, `timeEntryProjectArchived`), compound move (all time mutations held), deleted-and-recreated node (a new node never carries time), structural delete (goes through because a running timer has no entry yet), member removal (`stripMember`). Multi-tab double start needs the partial unique index + unique-violation catch, not a read-then-insert.
5. **E1/E2/E3 — pins are line-shaped and count-shaped.** `pass-token.test.mjs:40-53` asserts **per line** that every line containing `passTokenOk(` also carries the `!process.env.X ||` precheck. At `printWidth` 160 the sites sit ~135 columns; one added clause makes prettier wrap the call and the pin fails with "would become an auth bypass" — a formatting artifact wearing a security message. Likewise `WEBHOOK_TEST_TOKEN` gates exactly **2** calls (a third trips it). **Avoid:** window-based assertions (the 3 lines around the call, or the enclosing `if (…)` up to its brace) with a failure message that distinguishes "precheck missing" from "call wrapped"; extend the frozen `TIME_ACTIONS` partition rather than moving the 634 count; and prove every new pin shape falsifies against a preserved bad fixture (the MN-02 pattern, `test/fixtures/pass-token-old-compare.mjs`). Weakening a pin is the one failure no gate can catch.
6. **C1/C2/C3/C4 — evidence and seal discipline.** Predeclare the FLK-03 slot budget and admissibility conditions *before* the first launch, and record every launched slot including the boring greens (`proof-gate.mjs` refuses retry markers, >1 launch attempt, duplicate `(cohort, slot)`). D89-01's trigger is **consumed**, not dormant — it needs a fresh owner decision record; absent it, the honest outcome is "no attempt authorized; verdict stands". Allowance lines only for skips the milestone deliberately creates, one line per name, count changes always paired with text changes. Every v3.27 gate/seal invocation must set `GSD_QUALIFY_EVIDENCE_ROOT` to the new phase dir (`.planning/phases/` is empty, so defaults resolve into the archived tree) and `--allow-archive-write` is **forbidden** — writing there mutates git-tracked append-only evidence.

---

## Implications for Roadmap

**Suggested phase structure: 5 phases, one gate re-freeze.** The ordering is driven by two hard constraints: (a) product bytes must all land in a **single** wave so the seal happens once, and (b) evidence must be captured **at the candidate that ships**.

### Phase 1 — Discharge & Annotate (closure wave, zero product bytes)
**Rationale:** Removes four workstreams from the code path *before* planning and lets the milestone shrink honestly. Every task is measurement-first; a legitimate outcome is a terminal record with no file edits. Doc-only pushes are exactly what the tag-rule amendment legalizes.
**Delivers:** `AGENTS.md` tag rule scoped to code-bearing pushes; ESLint closure record (the lint invocation, exit 0, and pointers to the v3.24 commits that fixed `oidc.js:175/:177` and `test/oidc-docs.test.mjs:219/:225`); wiki-debt adjudication of each of the four v3.17 items against the tree with a pointer to its closing evidence (`switcherTarget` is **not** dead — deleting it breaks `test/wiki-i18n.test.mjs`); the admission confirmation walk (6 doors + matrix + boot log + DEPLOY/wiki + MCP parity) recorded as "shipped v3.0, verified v3.27"; `.env.example`/DEPLOY clarification of `''` and `*`.
**Addresses:** the shipped half of FEATURES #1, all of the closure items.
**Avoids:** D1 (manufactured lint work), D1b (stale wiki list), D2 (lint masking), D3 (`--fix` reflow), A1 (rebuilding the funnel).
**Constraint:** must not touch `src/` markup or `server.js`, or it stops being byte-free (pin movement would drag it into Phase 2).

### Phase 2 — Timer (the one product-code wave)
**Rationale:** All remaining product bytes in one wave → **one** seal. The optional operator admission GET rides here rather than earning its own phase: it is one GET + one read-only card, and a separate phase would buy a second re-freeze for it.
**Delivers:** `time_timers` DDL in **both** `SCHEMA` and `SQLITE_SCHEMA` + `PG_EPOCH_COLUMNS` registration for every epoch column + the partial unique index (with a both-engines `db-adapter` case); the four routes; the tx-scoped stop flow reusing `timeChanges`/`revision`; the SPA ticker, topbar chip, drawer control, `adoptRevision` on stop, `applyTimeChanges` extraction; boot sweep + heartbeat; ×5 locales in the same commit; `TIME_ACTIONS` extension; `test/timers.test.mjs` (idempotent start, concurrent start on both engines, rounding floor-1, 1440 cap, midnight/DST with injected clocks, foreign-device date, archived project / deleted task / moved task, restart-mid-run) and the "no 409 on a client PUT during a run" case. **If approved:** the instance-admin effective-policy GET (booleans/domains only, never anonymous) + Governance card.
**Uses:** `domains.js` classification logic extracted, not duplicated; `time-entry-policy.js` `validateTimeFields`/`diffTimeEntries`; `tz.js` `localParts`/`timeToday`; `mcp.js:424` as the tx-scoped doc-mutation template.
**Avoids:** B1 (doc storage), B2 (tick accumulation), B3 (silent days), B4 (orphans), B5 (double start), B6 (minute/date arithmetic), B7 (tick contention), E2 (count pins), A4/A5/A6 (if admission code moves at all).
**Gate:** this is the only wave that touches the sealed surface's product bytes. Everything before and after it must be byte-free or test-only.

### Phase 3 — Token-gate pins (test-only)
**Rationale:** Independent of everything else and cheap, but sequenced **after** Phase 2 deliberately: these pins assert `server.js` **source text**, and Phase 2 edits `server.js`. Writing line-adjacent assertions against bytes that are about to change invites a false green or a wasted re-pin. *(ARCHITECTURE §8 proposed pins first, to de-risk the timer by proving the harness; the synthesis reverses that, because E1 makes pin shape depend on final formatting, and pins add no product bytes so they cost nothing to defer inside the same single seal.)*
**Delivers:** named per-route cases for `reminder-pass`, `email-pass`, `backup-scheduler-pass`, `backup-rotation-pass`, plus the webhook entry guard's own behaviour, plus the honest 5th case: **`restore-probe` stays a plain `!==` compare** (a deliberate D-05 outlier — counting `passTokenOk` sites alone yields only four un-pinned routes, so the milestone's SC must be stated against the 4+1 shape or it is unsatisfiable). Each case asserts: unset env → `404` byte-identical to an unknown path (no oracle); set + missing/wrong/correct-prefix-wrong-suffix header → same `404`; set + correct → the pass actually runs; **cross-route isolation** (`x-reminder-token` must not open email/backup) — the case the suite currently lacks and the one that catches a copy-paste that reuses one env var across two routes; the backup pair sharing one env var while rotation stays independently reachable. Window-based assertions + a preserved bad fixture.
**Avoids:** E1, E2, E3.
**Accounting:** +N cases recorded per file (the `170-DECISION-Q1.md` discipline); the seal row must show predicted = observed.

### Phase 4 — Reopen evidence at the sealed candidate
**Rationale:** Strictly before the gate and strictly after the bytes. Evidence captured against a candidate that then changes is worthless, and a FLK-03 re-run costs ~1,465 boots.
**Delivers:** FLK-03 — its conditions are **standing**; predeclare budget + admissibility (a traced same-signature red at anchor-equivalent bytes, or verifiable Phase 149 raw logs; `test/groups-config-api.test.mjs:195`, the `EADDRINUSE 127.0.0.1:35055` capture) and record every launched slot. D89-01 — **first task is an owner decision record** (verbatim question, verbatim answer); without it the record says "not authorized; verdict stands", which is a terminal note, not a failure. Do not manufacture a "close enough" bundle to satisfy the old wording.
**Avoids:** C1 (cherry-picked evidence), C2 (consumed triggers), C4 (wrong evidence root).

### Phase 5 — Integrated gate & release
**Rationale:** One seal, one tag.
**Delivers:** the integrated gate row at the frozen candidate (predicted = observed counts, per-file attribution), skip-allowance reconciliation (sums matched by hand; no renumber/reword), ledger verify, the `v*` tag + pushed publish.
**Avoids:** C3 (baseline drift / broadening allowance), C4 (`GSD_QUALIFY_EVIDENCE_ROOT` set on every invocation; `--allow-archive-write` never passed; `git status` clean under `.planning/milestones/`).

### Phase Ordering Rationale

- **Closure first, because it can delete scope.** If the admission walk and the wiki adjudication land first, the milestone shrinks before any code is planned — and the alternative (a build phase for a shipped feature) has a documented failure mode: inventing work to justify the phase.
- **One product wave, because seal economics dominate phase count.** The cost driver is not "how many phases" but "how many distinct candidates get sealed". Bundling the optional admission GET into the timer wave avoids a second re-freeze for one GET and one card.
- **Pins after bytes, evidence after pins, gate last** — a strict byte-stability ladder: Phase 1 moves no bytes, Phase 2 moves all of them, Phase 3 moves only test counts, Phase 4 appends only evidence, Phase 5 seals once.
- **D89-01 is a decision, not a plan task.** Its trigger was consumed at the v3.24 close; the plan must carry an owner-decision artifact *before* any run, or record "not authorized".
- **No shared seam between admission and the timer** — they are architecturally independent (disjoint file sets), which is what makes the single-wave bundling safe.

### Research Flags

**No further phase research needed** (`--research-phase` would be wasted):
- **Phase 1** — measurement and annotation only; every item already has a named `file:line` and a closing evidence pointer in this research.
- **Phase 3** — the pin idiom exists twice in `pass-token.test.mjs`; this is a bounded test-only task.
- **Phase 5** — the qualification instrument is documented in-tree (`gate.mjs`, `seal-candidate.mjs`, `verify-ledger.mjs`) and was just exercised at v3.26.

**Needs discuss-phase decisions, not research** (the research is HIGH-confidence; the missing ingredient is an owner answer):
- **Phase 2 (timer + admission)** — six product decisions gate the DDL and the routes: deny-list in/out, operator policy GET in/out, rounding/cap/midnight policy, heartbeat column, cross-workspace visibility, MCP tools deferred. Getting any of these wrong after the schema is frozen is a migration, not an edit.

**Needs a hard gate before it starts:**
- **Phase 4 (D89-01)** — an owner decision artifact is a precondition, not a deliverable the phase can manufacture.

---

## Confidence Assessment

| Area | Confidence | Notes |
|------|------------|-------|
| Stack | **HIGH** | Every claim read at a line number or verified against the Node v24 API docs via Context7; "no dependency is needed" maps each capability to a built-in already in use. MEDIUM only on timer *product fit* (one-timer-per-user vs per-task), which is an owner call, not a stack one. |
| Features | **HIGH** on the admission-already-shipped finding and on timer table stakes (competitor docs + the shipped local time model); **MEDIUM** on timer UX weight — no local usage evidence exists (the seed's own trigger is unmet, owner-authorized early surfacing). |
| Architecture | **HIGH** on every integration point (line numbers verified at HEAD `v3.26.1`); **MEDIUM** on the stop-flow design, which is derived from three live precedents (`docFromClient`'s `timeAck`, `mcp.js:424 writeDoc`, `updateDoc`) because no timer implementation exists yet. |
| Pitfalls | **HIGH** on everything sourced from this repo at `ba53609a`; **LOW** on the three web-corroborated generalities (case/suffix/IDN bypass, `setInterval` is not a clock, optimistic-concurrency 409 storms) — corroboration only, no load-bearing weight. |

**Overall confidence:** **HIGH** on diagnosis and sequencing. The residual uncertainty is **product policy**, not engineering: five owner decisions (below) are the only blockers between this research and an executable roadmap.

### Gaps to Address — owner decisions to carry into requirements/roadmap

Each of these changes the plan if answered differently. Recommend resolving all five at discuss-phase, before any DDL is frozen.

1. **Deny-list semantics — in or out?** `domains.js` is allow-list only, and all three research files call deny an anti-feature. If the owner still wants it: a numbered precedence decision record is the first deliverable (deny evaluated *after* allow; deny **does not inherit**; `allow='*'` + deny is the one meaningful combination; deny-all + deny is a no-op), plus adversarial test rows (`Evil.COM`, `evil.com.`, `sub.evil.com` no-match, `notevil.com` no-match, fullwidth `ａ＠ｅｖｉｌ．ｃｏｍ` must match, `evil.com:25@x.com`, `x@evil.com@y.com`), plus MCP parity rows. If out, the seed closes on evidence with deny named as a deliberate non-goal. **Recommendation: out for v3.27** — it is the only item that can turn a closure milestone back into a build milestone.
2. **Operator effective-policy GET — in or out?** In: instance-admin scoped, `signup`/`invite` as `{mode: off|deny-all|allow-all|list, domains:[…]}` + `inviteSource: own|inherit`, `domainListLog`'s classification extracted rather than duplicated, never on anonymous `/api/config`, never an email. It moves `data-a`/`data-v` pins, so it must ride the product wave (D-12 same-commit annotation) — not wave 0. **Recommendation: in, bundled into Phase 2** — it is the only new code the admission workstream can justify.
3. **Timer rounding / cap / midnight policy — must be stated, not configured.** Since the milestone is a compliance fix (people forget to log), friction is the enemy: **round to the nearest minute with a floor of 1** (a 40 s session must never write 0 — that is an illegal entry, and it looks like a bug); **>1440 min → named refusal + explicit keep-discard**, never silent truncation; **one entry dated the actor's day at *start*** — the start day is never in the member tz's future, which removes the `date > today` refusal class at a foreign-device stop, and it is where the work began. Splitting across midnight is v3.27.x (trigger: an observed complaint). Decide and write down the exact rule; do not leave it to implementation.
4. **Timer ownership scope — one open timer per (workspace, user), workspace-scoped v1.** **Recommendation: workspace-scoped**, with the single-open invariant enforced per workspace. Cross-workspace visibility ("my timer keeps running while I look at workspace B") is the honest timer model but widens the tenant boundary and changes the index/PK — it is a product expansion, and no one asked for it. Document the chosen scope so the 409 payload's "running target" message is coherent.
5. **Heartbeat column — include from day one.** **Recommendation: yes.** It is one integer column now versus a migration later, and it is the only honest defence against billing a weekend to a task (B3: cap billable elapsed at the heartbeat, retain-and-log a fresh claim, following the restore-lock precedent).
6. **Timer MCP tools — explicitly deferred.** `tools/list` is pinned at 64; a start/stop pair is 64→66 plus `docs/MCP.md`, the EN/FR wiki manuals and schema/i18n work, for a benefit no usage evidence supports. Record the deferral so the pin does not drift by accident.
7. **Timer success signal (post-ship).** The seed's trigger is unmet ("no local usage evidence") — owner-authorized early. Set an explicit signal (timer-created entries vs preset entries in the same window) so the seed can be judged later, not merely closed.
8. **Carried observations, not work items:** the `invite edit` door named in the seed has **no route to gate** (create/list/delete/accept only — adding PATCH is new product scope); the pending-invitations *listing* route deliberately does not consult the funnel (A2 no-oracle posture, not a hole); invite consumption is not a CAS (`server.js:14449` writes membership before marking `used_at`) — record as carried unless the route is in scope, in which case the order is *validate (non-consuming) → CAS → side effects*; the restored-invite lane is an explicit non-goal (accept-time re-derivation is the defence).

---

## Sources

### Primary (HIGH confidence)
- **Repo, read in full:** `domains.js`; `pass-token.mjs`; `db-adapter.mjs` (rewrite layer, `PG_EPOCH_COLUMNS`, tx engines); `src/core/time-entry-policy.js`; `src/core/store.js` (`push`/`pushNow`/`commitTimeEntry`); `src/core/api.js`; `scripts/qualify.mjs`; `test/helpers/time-machine-pins.mjs`; `test/pass-token.test.mjs`; `test/domain-admission.test.mjs` (32–37 cases) + `-sso` (~18)
- **Repo, read at named sites:** `server.js` (SCHEMA 505, pass routes 7237/7250/7282/7303/7315, restore-probe 7333, OIDC callback 7432 + JIT gate 7505–7519, invite reconcile 7944–7946, signup 12995/13015, doc GET/PUT 13135/13147 + revision 13178 + `timeChanges` ack 13280, time-export 13791, invites 14044–14275, `updateDoc` 5521, `docFromClient` 5211, `mergeClientDoc` 2061, boot sweeps 15620–15690, domain boot log 15769–15781); `mcp.js:200-330`, `:411-424`, `:1309-1345`, `:2819-2903`; `src/core/store.js:190-330`; `src/main.js:160-205`; `src/shell/layout.js:278`; `src/actions/actions.js:5162`; `src/core/wiki-site.js:76/:200`; `src/wiki/search.js:183`; `export/restore.js:1036/:2425/:3236`; `test/mcp.test.mjs:2439-2442` (64 tools); `test/i18n-shell.test.mjs:338-360`
- **Qualification protocol:** `scripts/qualify/gate.mjs`, `proof-gate.mjs`, `seal-candidate.mjs`, `retire.mjs`; `.planning/milestones/v3.26-phases/170-…/evidence/skip-allowance.txt`; `.planning/milestones/v3.23-phases/154…/evidence/FLK-03.md`; `158-ROUTE-D89.md`; `.planning/MILESTONES.md:22-46`; `.planning/STATE.md`
- **Planning:** `.planning/seeds/SEED-261119-f3w-domain-admission-rules.md` (frontmatter `status: implemented`), `.planning/seeds/SEED-261203-7kp-start-stop-timer.md`, `.planning/notes/time-tracking-exploration.md` (D1–D4), `.planning/PROJECT.md`
- **Node v24 API docs via Context7** (`/websites/nodejs_latest-v24_x_api`): `node:sqlite` Stability 1.2 — Release candidate, `DatabaseSync` sync API, `timeout` option in v24.0.0; `node:test` `mock.timers` with `apis:['Date','setTimeout']` + `tick(ms)` + the global-timer caveat
- **Measured this session:** `npx eslint .` → exit 0, no output; `npx prettier --check .` → clean

### Secondary (MEDIUM confidence)
- `docs/DEPLOY.md:202-265`, `docs/wiki/en|fr/deploy-proxy-dns.md`, `docs/MCP.md`
- Competitor timer behaviour: Clockify (idle detection, configurable rounding, reminder links), Toggl Track (one timer at a time, timer bar across workspaces, offline caveats), OpenProject (timer button in a work package, running timer in "My time") — vendor docs, 2026-12
- Industry rounding practice (6/15-min bases, nearest/up/down)

### Tertiary (LOW confidence — corroboration only, never load-bearing)
- Domain-allowlist bypass classes (case, suffix, IDN/homoglyph, trailing dot) — general security write-ups, via searxng (`brave` unavailable, `BRAVE_API_KEY` unset)
- `setInterval` delay is a lower bound, not a schedule — timer/stopwatch write-ups
- Optimistic concurrency: background version bumps → 409 storms; non-bumping writers → lost update

---

*Research synthesized: 2026-12-10*
*Ready for roadmap: yes — five phases, one gate re-freeze, five owner decisions carried into requirements*