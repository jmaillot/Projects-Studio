# Pitfalls Research — v3.27 "Everything Carried"

**Domain:** Adding domain admission rules, a server-side ticking timer, per-route token-gate pins, an eslint/wiki debt sweep, and two qualification reopen attempts to an existing zero-dependency Node/SPA/dual-SQL PM workspace.
**Researched:** 2026-12-10
**Confidence:** HIGH on everything sourced from this repository (read directly at `ba53609a`, the v3.27 transition commit); LOW on the three web-corroborated generalities, which are recorded as corroboration only and carry no load-bearing weight.

## Method and evidence base

Every "what goes wrong" below is anchored to code read at `ba53609a`, not to a general checklist. Citations are `file:line` so a planner can re-read the exact seam before planning. The three web queries run through the research seam (searxng, `brave` unavailable — `BRAVE_API_KEY` unset) returned only LOW-confidence corroboration; they are cited in `## Sources` and never used to justify a claim about this repo.

Two findings up front, because they invalidate parts of the milestone's own framing:

1. **The domain admission feature already exists, in full.** `.planning/seeds/SEED-261119-f3w-domain-admission-rules.md` says `status: implemented (v3.0 Phases 75-76)`. `domains.js` (97 lines) implements the canonicalizing parser, tri-state resolver, wildcard, inheritance, and the `emailDomainRefusal` funnel; `test/domain-admission.test.mjs` is **796 lines / 34 cases** covering the door matrix, adversarial adjacency, MCP parity, and accept-time tightening. PROJECT.md's v3.27 bullet ("shared validator + env vars + JIT hook + localized refusal keys") describes work that shipped in v3.0. The only thing genuinely absent is **deny** semantics (`domains.js` is allow-list only). Any phase planned to "add domain admission rules" must first decide: *extend with deny*, or *close the seed with evidence* — otherwise it re-implements.
2. **The "v3.18 accepted eslint errors" no longer exist.** `npx eslint .` at `ba53609a` exits 0 with no output. The four historical offenders (`oidc.js:175/:177` `preserve-caught-error`, `test/oidc-docs.test.mjs:219/:225` `no-regex-spaces`) were repaired by v3.24's 118→0 lint sweep — `oidc.js:176` and `:179` now pass `{ cause: err }`. The v3.27 target ("resolved rather than accepted") is already satisfied.

## Critical Pitfalls

### Pitfall A1 — A second admission lane (rebuild, or a parallel check)

**What goes wrong:** The new allow/deny work lands as a *new* validator (a deny check inside the invite route, a `denyDomains()` helper next to `domains.js`, an inline `endsWith` in the SSO callback) instead of an extension of the one funnel. The two lanes then drift: `domains.js` canonicalizes with `trim → NFKC → toLowerCase → strip trailing dot` (`domains.js:24-29`) and compares with exact `Set.has` (`domains.js:93`); a hand-written second lane will miss at least one of those steps and become the bypass.

**Why it happens:** The seed's "One shared domain validator (funnel-shaped, like `projectPermFor`)" is prose, not an enforced boundary. `domains.js` lives at the repo root (deliberately outside `src/` — `server.js:323` explains it is outside the i18n literal scan) so it does not *look* like the obvious place to extend. `groups.js` already contains a "mirrors `domains.js` canonicalization shape" copy (`groups.js:32`, `:49`) — precedent for the wrong move.

**How to avoid:** Extend `domains.js` in place. Deny parsing must reuse `canonicalizeDomain`/`DOMAIN_SHAPE`/`parseDomainList`, and the refusal decision must reuse one exported funnel (e.g. `emailDomainRefusal` composed with a deny refusal) so the order of allow/deny is decided in exactly one expression. Add a source-invariant test in the shape of `test/domain-admission.test.mjs:789` ("source invariant: the accept-route region never references the signup-list const") — the repo already proves this technique works for doors.

**Warning signs:** A new file or function whose name contains `domain` that does not import `domains.js`. Any `endsWith(`, `includes('@')`, `split('@')[1]` appearing outside `domains.js:31-36`. A new env var parsed with `process.env.X.split(',')` at a route site.

**When to address:** plan-time (the seam choice is a planning decision) — verify at phase-time with the source-invariant test.

---

### Pitfall A2 — Deny-list bypasses: suffix, case, unicode, trailing dot

**What goes wrong:** Exact-match is the only defensive posture and the repo already knows it (`domains.js:12` — "never suffix/endsWith (verified bypass vector)"). A deny list invites the *opposite* mistake from an allow list: it feels safe to be approximate ("block `evil.com` and everything under it"), so someone writes `domain.endsWith('evil.com')` — which blocks `notevil.com` (over-block, an outage) — or `domain.includes('evil.com')`, which blocks `evil.com.attacker.tld` (under-block, no bypass) while *missing* `evil.com` itself only if written as `.endsWith('.evil.com')`. Both directions are wrong, in opposite ways.

**Why it happens:** Deny semantics feel like censorship rather than admission, so engineers reason in "contains" terms. Unicode makes it worse: `emailFromEmail` NFKC-normalizes and splits on the **last** `@` (`domains.js:33-38`), which converts a fullwidth `＠` (U+FF20) into a separator and a fullwidth full stop (U+FF0E) into `.`. A deny check written before normalization sees `ａ．ｃｏｍ` and misses it; a deny check written after normalization is correct only if it also lowercases and strips the trailing dot.

**How to avoid:** Deny is evaluated on the *same* canonicalized value the allow list uses (`emailFromEmail(email)`), with exact `Set.has`. Nothing else. Add adversarial regression rows to the existing table style (`test/domain-admission.test.mjs:121` DOM-07 canonicalization table, `:661` WR-01 malformed entries): `Evil.COM`, `evil.com.`, `sub.evil.com` (must NOT match `evil.com`), `notevil.com` (must NOT match), `ａ＠ｅｖｉｌ．ｃｏｍ` (fullwidth — MUST match after NFKC), `evil.com:25@x.com`, `x@evil.com@y.com` (last-`@` split).

**Warning signs:** Any `endsWith`/`includes`/regex `.test()` over a domain. A deny test suite that only contains exact lowercase ASCII domains.

**When to address:** plan-time (write the adversarial row list into the plan) + phase-time (the rows are the tests).

---

### Pitfall A3 — Deny × allow precedence and the tri-state collision

**What goes wrong:** The existing resolver is a **tri-state**: `undefined → null` (door off, fail-open), `'' → empty Set` (deny-all), `'*' → WILDCARD` (allow-all), anything else → exact Set (`domains.js:64-81`, pinned by `test/domain-admission.test.mjs:164-268`). A deny list added to the same parser inherits that tri-state, and the combinations are not obvious: what does `ALLOW_SIGNUP_DOMAINS=''` + `DENY_SIGNUP_DOMAINS='x.com'` mean (deny-all already)? What does `ALLOW='*'` + `DENY='x.com'` mean (allow-all minus one — the *only* case where deny is meaningful)? And does `INVITE_DOMAINS ?? SIGNUP_DOMAINS` inheritance (`domains.js:80`) now pull in a deny list too?

**Why it happens:** Two independent knobs over one concept multiply the matrix from 4 states to ~16, and the seed's owner-validated decisions (`SEED-261119-f3w:31-40`) say nothing about deny because deny was never in scope. The inherit-via-`??` idiom silently answers questions nobody asked.

**How to avoid:** Decide precedence **explicitly and first**, as a numbered decision in the plan, before any code: (1) deny is evaluated *after* allow (deny only subtracts from an admitted set), (2) deny does NOT inherit (a deny list must be its own decision — inheriting a deny silently blocks domains the operator never named), (3) `allow='*'` + deny is the sanctioned "everything except" deployment and must be tested, (4) deny-all + deny is a no-op, not an error. Then extend the existing env-matrix test block (`test/domain-admission.test.mjs:164-268`) rather than writing a new suite, so the matrix stays in one place.

**Warning signs:** A plan that describes deny semantics in prose without a state table. A boot-log line that prints a resolved deny list without a `source: own|inherit` tag (the existing log discipline tags sources — `server.js:15772-15781`).

**When to address:** plan-time (this is the single highest-value planning decision in the admission phase; getting it wrong is a rewrite).

---

### Pitfall A4 — Gating `createUser` instead of the doors (bootstrap brick, CLI/restore lanes)

**What goes wrong:** The tempting "one place to enforce everything" is `createUser` (`server.js:6713`). Gating it breaks three callers that must not be gated: `ensureAdmin()` at first boot (`server.js:5599-5615`) — if `ADMIN_EMAIL` is in a denied domain, the instance **boots with zero accounts and no operator**, unrecoverable without DB surgery; `--add-user` (`server.js:15550-15572`) — the operator break-glass CLI; and the invite-accept path, where the domain rule is *the invite list*, not the signup list (`server.js:14386`, one door one rule). It also cannot enforce "existing accounts are never touched" (seed decision 3) because `createUser` never runs for existing accounts.

**Why it happens:** "Put the check where the account is created" is the natural reading of "control who can create an account", and it is wrong precisely because the repo has *four* account-creating lanes with different authorities.

**How to avoid:** Keep enforcement at the doors, as v3.0 already did: signup (`server.js:13015`), SSO JIT fresh-provision only, *after* `email_verified` (`server.js:7510-7520`), invite-create (`server.js:14161-14168`), invite-accept ×3 shapes (`server.js:14348`, `:14380`, `:14398`), MCP `invite_member` (`mcp.js:1314`). Prove the bootstrap lane stays ungoomed with a named case: boot with `ADMIN_EMAIL` inside a denied domain and assert the instance starts and the operator can log in.

**Warning signs:** A diff touching `createUser` for policy. A plan task named "centralize admission in createUser". No test that boots with a denied `ADMIN_EMAIL`.

**When to address:** plan-time (the seam is the decision) + phase-time (the bootstrap test).

---

### Pitfall B1 — Ticking the timer into the versioned workspace document

**What goes wrong:** The obvious place for "server-side ticking state" is `timeEntries` on the task node inside the workspace document. That document is written whole, with optimistic concurrency: `PUT /api/workspaces/:slug` requires `body.revision` and refuses with `workspaceChanged` when `row.revision !== revision` (`server.js:13153-13180`). Every such write bumps `revision = revision + 1`. So a per-tick doc write:
- invalidates every open client's held revision;
- the client's next write 409s, sets `S.ui.conflict = true` (`src/core/store.js:203`), and locks all further pushes until the user clicks through a `err.workspaceChanged` toast whose recovery **drops unsaved local edits** (`src/main.js:167-176`: "Unsaved local edits at conflict time are dropped (no surviving payload to replay)");
- a 1-minute tick therefore delivers a conflict toast every minute to every user in the workspace, and eats in-flight typing when they accept the retry.

The escape hatch is worse: `updateDoc(..., { bumpRevision: false })` (`server.js:5521-5540`) leaves the revision still. Clients then hold a **stale copy that lacks the timer's row**, and their next whole-doc PUT omits it — and `diffTimeEntries` treats an omitted stored row as a delete request, held only when the row is *foreign* (`src/core/time-entry-policy.js:284-295`, `held = foreign && !isAdmin`). The timer's row belongs to the *same member* as the client, so it is **silently deleted, no refusal, no ack**. The repo already hit this exact class and solved it once: `bumpRevision: false` is used at exactly one site — the invite-accept profile mirror — and it is safe only because the membership table is the source of truth and the roster is repaired on read (`test/invite-revision.test.mjs:1-8`).

**Why it happens:** `timeEntries` is the only place time data lives today, so it reads as "the" model. And the revision contract is invisible from the timer's viewpoint — nothing in `time-entry-policy.js` mentions revisions.

**How to avoid:** Keep authoritative ticking state **outside the document**, in its own table (the `memberships` / `restore_lock` precedent), and project it into read payloads the way the roster is projected (`syncProfiles`). Materialize exactly one entry into the document at **stop**, through the existing funnel, accepting one revision bump at a human-initiated moment. Do not pre-create a placeholder entry to hold the slot: `minutes` has a hard floor of 1 (`src/core/time-entry-policy.js:74`, `TIME_MIN_MINUTES`), so a 0-minute placeholder is not representable, and a 1-minute placeholder would make the node permanently "has time" for the structural-deletion guard (`nodeHasTime`, `:301-305`).

**Warning signs:** A plan whose timer task writes `updateDoc` or `revision` at tick frequency. Any new `bumpRevision: false` call site. A timer entry id that changes across ticks (recommitting = churn for the same span).

**When to address:** plan-time (storage model) + phase-time. This is the single most expensive mistake available in this milestone — it produces a rewrite, not a bug fix.

---

### Pitfall B2 — Elapsed time computed by accumulating ticks (drift, and no ticks at all)

**What goes wrong:** A tick handler that does `elapsed += intervalMs` is wrong three ways in this codebase: `setInterval` delay is a lower bound, not a schedule (a 9-minute gate run or a `scryptSync` burst blocks the loop — see `test/package.json`'s `--test-timeout=120000` and the gate's 900 s bounds); a skipped tick is permanent loss; and the process may be stopped entirely, at which point the counter simply stops while wall time does not.

**Why it happens:** Ticking state *looks* like a counter, and `setInterval` looks like a clock.

**How to avoid:** Store an absolute `started_at` (epoch ms, the repo's `now() = Date.now()`, `server.js:1265`) and compute `elapsed = now() - started_at` at read and at stop. The tick then exists only to refresh derived displays, and a missed tick costs nothing. Convert to whole minutes once, at stop, with a declared rounding rule (floor is the honest default; document it, because 59 s → 0 minutes must not write an illegal entry — see B6).

**Warning signs:** Any `+= 1000`, `+= interval`, or `tickCount` in the design. A test that asserts elapsed after `await sleep(n)` (sleep-based waits are a house-standard violation here — STATE.md "no sleep-based waits").

**When to address:** plan-time + phase-time.

---

### Pitfall B3 — Restart and downtime accounting for a running timer

**What goes wrong:** After a restart (or a container stop over a weekend) `started_at` is days old, so "elapsed = now − started_at" bills two days to a task whose 24 h cap is 1440 minutes (`TIME_MAX_MINUTES`, `src/core/time-entry-policy.js:31`). Conversely, a naive boot sweep that marks every `running` timer "interrupted" destroys a legitimately long timer that spans the restart — the exact mistake the restore-lock family already litigated (FLK-04: one durable lock owner per attempt, requalified 20/20; `server.js:15643-15660` logs a RETAINED claim loudly rather than releasing it).

**Why it happens:** The repo's boot-sweep idiom (`sweepStaleBackupRuns`, `sweepStaleRestoreRuns`, `sweepStaleBackupStaging`) makes "mark stale rows interrupted at boot" feel like the house pattern — but those sweeps handle *crash residue*, while a timer's row is *live user state* that a restart does not invalidate.

**How to avoid:** Add a heartbeat column (`last_seen_at`-shaped) updated by the owner's own client/read path, and cap billable elapsed at the heartbeat (or at a declared maximum, e.g. the 1440 ceiling). Never write an entry it cannot justify: at stop, if elapsed exceeds the cap, clamp and **tell the user** (a keyed refusal or a clamped-entry note), never silently write 1440. Follow the restore-lock rule verbatim: a claim whose heartbeat is fresh is *retained and logged*, not swept.

**Warning signs:** A boot sweep for timers with no heartbeat predicate. A stop path that clamps silently. A test that only covers "restart while stopped".

**When to address:** plan-time (heartbeat or not is a schema decision) + phase-time (boot + restart tests).

---

### Pitfall B4 — Orphaned timers on task delete, archive, project move, member removal

**What goes wrong:** The timer's authority row points at `(project, task, subtask)` ids. Every one of those can disappear or become unwritable between start and stop, and each has a *different* refusal shape in the merge funnel:
- **archived project** — a non-admin's time mutation is *held*, not refused at the route: `holdCode` yields `timeEntryProjectArchived` and the stored rows ride byte-identical (`server.js:2440-2452`, `:2418-2432`; `src/core/time-entry-policy.js:212-217`);
- **compound move** — a task that changed project in the same PUT holds *every* time mutation, admin included (`server.js:2496-2510`);
- **new node** — a task created by a PUT has `timeEntries` stripped ("A NEW node never carries time", `server.js:2483-2490`), so a timer cannot land on a task that was deleted and re-created with the same id;
- **structural delete** — the deletion is *held* when the subtree holds time (`nodeHasTime`), and the erasure is audited from `subtreeTimeEntries`; a running timer has no entry yet, so the delete goes through and the span has nowhere to land;
- **member removal** — `stripMember` rewrites the doc on membership removal (`server.js:7769`, `:13368`).

**Why it happens:** Start and stop are far apart in time; the UI that started the timer was looking at coordinates that no longer mean the same thing.

**How to avoid:** Resolve coordinates **at stop**, from the live document, and handle each refusal explicitly with its own keyed message. Cancel-on-delete is a *second* belt, not the primary one (deletes can come from MCP, restore, or another tab). Decide and document what happens to elapsed time when the target is gone: the honest options are "the span is discarded with a named notice" or "the span is offered as an unattached entry" — never a silent drop. Never auto-recreate the task.

**Warning signs:** A stop path that assumes `findTask(id)` succeeds. No test where the project is archived between start and stop. No test where the task is deleted mid-run.

**When to address:** phase-time (each refusal is a test row) — but the discard policy is plan-time.

---

### Pitfall B5 — Multi-tab double start (two running timers for one member)

**What goes wrong:** Two tabs (or a tab plus the MCP surface) both POST "start". The route reads `where member_id = ? and stopped_at is null` → finds none → inserts. Two rows. On stop, the client stops the one it holds and the other runs forever, then gets reaped as an abandoned timer and bills phantom minutes. On SQLite this is less likely (the global tx mutex serializes) — on Postgres the adapter uses plain `BEGIN` at the default isolation (`db-adapter.mjs:704-716`), so a read-then-insert race is genuinely open, which is the dual-engine divergence trap (see Integration Gotchas).

**Why it happens:** "One running timer per member" is a real invariant with no schema enforcement unless it is written as one.

**How to avoid:** Enforce in the schema — a partial unique index (`create unique index ... on time_timers(member_id) where stopped_at is null`) — and make start idempotent by catching the unique violation and returning the existing row (the `oidc_identities` concurrency-backstop idiom, `server.js:7536-7548`). Do not implement it as read-then-insert, on either engine; the SQLite path would pass and Postgres would fail in CI only under load.

**Warning signs:** A start route with `select` then `insert` and no unique index. A test suite that never starts two timers concurrently.

**When to address:** plan-time (schema) + gate-time (the PG contrast batch is where it shows up — see `scripts/qualify/pg-contrast.mjs`).

---

### Pitfall B6 — Minute arithmetic: the 1440 cap, midnight split, and actor-tz date

**What goes wrong:** A stop that computes 1500 minutes writes nothing (validation refuses `minutes > 1440` with `timeEntryMinutes`), losing the whole span. A stop at 00:10 after a 23:50 start assigns the whole span to the *stop* day, or worse, writes a `date` in the actor's future — refused by `date > today` (`src/core/time-entry-policy.js:75`) — when the timer is stopped from a device in a timezone ahead of the stored member tz. Note `today` is derived from the **stored member tz**, not the request (`server.js:2404`, `timeToday(actorMemberRowT?.tz)`, D-16), so "today" can differ from the user's device day by design.

**Why it happens:** Timers make spans cross boundaries that single-shot logging never did (a preset session is always "minutes, right now").

**How to avoid:** Split spans that cross local midnight using `localParts(tz, epochMs)` (`tz.js`) — the repo's one timezone funnel, which is DST-correct — and write one entry per local day (that is what the data model already expresses: one `date` per row). Clamp at the cap with a named refusal, not a silent truncation. Pin the boundary cases: 23:50→00:10 across a DST transition, a stop from a device in `Asia/Tokyo` for a member stored in `Europe/Paris`, and a 25 h timer.

**Warning signs:** A design sentence like "the timer writes one entry with the total minutes". No DST case in the test plan. A `date` computed with `new Date().toISOString().slice(0,10)` anywhere (UTC, not member tz).

**When to address:** plan-time (split policy) + phase-time (the boundary tests).

---

### Pitfall B7 — Tick load against the SQLite global write mutex (and the flake ledger)

**What goes wrong:** SQLite transactions are **globally serialized** by a promise-queue mutex around `begin immediate` (`db-adapter.mjs:640-700`). A timer tick that opens a transaction competes with every document PUT, restore claim and backup-scheduler pass. At one tick per second per instance this is a latency tax on everyone; under the qualification gate it is worse — the gate runs the full suite with `--test-concurrency=2` and the repo's history is a long fight with contention-shaped flakes (R-16's family: `backup-routes`, `locale-registry-fixture`, `governance.test.mjs:242`; FLK-03/04/06). A new periodic write is exactly the ingredient that turns a rare red into a signature, and the house rules forbid absorbing it: a new flake signature must be named, never folded into "known flake" (D-06 attestation must stay EMPTY for a green gate).

**Why it happens:** "Server-side ticking" is read literally as "write on a clock".

**How to avoid:** Prefer **zero periodic writes**: `started_at` + read-time derivation (B2) needs no tick at all. If a sweep is genuinely required (e.g. auto-stop abandoned timers), use **one** shared `setInterval` pass over due rows, not one interval per timer, with the house rules copied verbatim from the existing ticks: `try`/`catch` inside the callback **and** `.catch()` on the promise, `.unref()`, and `logInfo` only when it acted (`server.js:15693-15745`). Bound its work per pass the way `runReminderPass` bounds its windows.

**Warning signs:** A `setInterval(...)` created per start call. A tick that is not `.unref()`'d (it will hold the process open and hang the test runner). Any new flake signature appearing in the gate's D-06 section.

**When to address:** phase-time + gate-time.

---

### Pitfall C1 — Cherry-picked evidence on a reopen attempt

**What goes wrong:** An FLK-03 or D89-01 reopen slips into "run slots until something reds, then present the red". The lane vocabulary forbids exactly this mechanically, if the instrument is used: `scripts/qualify/proof-gate.mjs` refuses **retry markers** (`replaced`, `retryOf`, `retry`, `relaunch` — `:109`, `:334`), refuses a launch attempt above one (`:48-51`), refuses duplicate `(cohort, slot)` pairs, and the 20/20 bar requires first attempts. The cherry-pick moves *outside* the instrument: run slot batches out of the predeclared budget, then hand the one red to the ledger as if it were slot 1.

**Why it happens:** The milestone says "either verdict acceptable" (PROJECT.md:16-18), which is honest — but a bounded negative that nobody wants is a strong incentive to keep sampling.

**How to avoid:** Predeclare the slot budget and the exact admissibility conditions *before* the first launch, in the plan, with the owner's authorization. FLK-03's standing conditions are already written down: a traced same-signature red **at anchor-equivalent bytes**, or verifiable Phase 149 raw logs (MILESTONES.md:45, :73). Anything else is sampling, and the v3.24 verdict stands unchanged. Record every launched slot, including the boring greens, in the same manifest.

**Warning signs:** A plan whose reopen task has no `--slots N` and no predeclared admissibility paragraph. A ledger row citing a slot number outside a registered cohort. Any `attempt: 2`.

**When to address:** plan-time (predeclaration is the deliverable) + gate-time (the instrument enforces the rest).

---

### Pitfall C2 — Trigger-consumption semantics (D89-01 is *consumed*, not dormant)

**What goes wrong:** v3.27's bullet reads "FLK-03 / D89-01 reopen attempts". But both triggers were **consumed at the v3.24 close** (MILESTONES.md:36 — `reopenTriggerD89` joined `faad086c…`, the FLK-03 reopening trigger joined `fb8fc1ec…`, each receipted verbatim via `retire.mjs`). MILESTONES.md:44 states the consequence plainly: "a future discriminating bundle starts a fresh record, it does not reopen a dormant one". An attempt planned as "reopen D89-01" therefore has no authorized trigger — it needs a **fresh owner decision**, which is a different (and larger) act than re-running a slot batch.

**Why it happens:** "Terminal negative" reads as "still open, just hard" rather than "closed with a documented condition". The two carried items also differ: FLK-03's conditions are *standing* (a same-signature red can arise spontaneously and is admissible), D89-01's trigger is *spent*.

**How to avoid:** Split the two into separate plan tasks with different authorization shapes. FLK-03: state the standing condition, then the budget; a red found under it is admissible evidence. D89-01: the plan's first task is an owner decision record (verbatim question, verbatim answer) — absent it, the honest outcome is "no attempt authorized; verdict stands", recorded as a terminal note, not as a failure. Do not manufacture a "close enough" bundle to satisfy the old wording.

**Warning signs:** A plan task named "reopen D89-01" without an owner-decision artifact. A ledger row whose `triggerTextVerbatim` is a *paraphrase* (the writer refuses that — `retire.mjs:22-28`).

**When to address:** plan-time (authorization) + gate-time (append-only record).

---

### Pitfall C3 — Baseline drift and the broadening allowance

**What goes wrong:** Any code change re-freezes the gate (PROJECT.md:18). v3.27 will add tests (deny matrix, timer), so the counts move — that part is expected and mechanical. The trap is the **skip multiset**: the gate reconciles the observed skip multiset against a sealed 33-name reference and requires **every** delta to be named verbatim in an allowance file as `[+-]<count> <text>`, with the `+`/`−` sums matching the observed diff exactly (`scripts/qualify/gate.mjs:31-40`). Two failure shapes: (a) `npm test` treats a `test.skip`-ed new case as a skip → an *unnamed* delta → the gate refuses, and the tempting fix is to append the name to the allowance, which turns a real "why is this test skipped" question into a green row; (b) a pre-existing skip changes multiplicity because a new test file failed to load (a load error reports differently), and the delta is "absorbed" by widening a line's count rather than explaining it. The archived allowance states the rule better than any style guide: "an unnamed delta is a refusal, and a reworded one is an unnamed delta wearing the old name" (`.planning/milestones/v3.26-phases/170-…/evidence/skip-allowance.txt:9-10`).

**Why it happens:** The allowance is the one lever that converts a refusal into a green row, and it is a text file.

**How to avoid:** Add allowance lines **only** for skips the milestone deliberately creates, one line per name with a reason in the header block, sums recomputed by hand and asserted. Never renumber, never reword, never change a count without changing the text. Re-derive the re-freeze accounting the way `170-DECISION-Q1.md` did (per-file +N accounting). Copy the archived allowance forward byte-identically when nothing changed — the v3.26 run proved that path works (`ok: true`, +2/−1).

**Warning signs:** An allowance diff with a changed count and an unchanged text. A new test file that fails to load (check the gate's suite count, not just pass/fail). A re-freeze recorded without per-file attribution.

**When to address:** gate-time (and plan-time as a named obligation in the closure phase).

---

### Pitfall C4 — Writing evidence to the wrong root (or "fixing" the archive guard)

**What goes wrong:** The qualification instruments' defaults still point at v3.24/v3.26 phase directories. `gate.mjs` resolves `WRITE_ROOT` from `GSD_QUALIFY_EVIDENCE_ROOT`, defaulting to `resolvePhaseDir('168-qualify-instrument-review-fixes')` (`scripts/qualify/gate.mjs:88-113`), and `.planning/phases/` is currently **empty** — every v3.27 phase dir will be new. With no env override the resolved root falls into `.planning/milestones/v3.26-phases/…`, which the CR-03 archive guard refuses (`:115-120`, plus `--allow-archive-write` exists as an explicit escape). The failure mode is not the refusal — it is the operator passing `--allow-archive-write` to make the refusal go away, which writes into git-tracked append-only evidence.

**Why it happens:** The refusal message reads like an obstacle, and the flag exists.

**How to avoid:** Every v3.27 gate/seal/ledger invocation sets `GSD_QUALIFY_EVIDENCE_ROOT=.planning/phases/<new-phase-dir>` (or passes `--out`/`--manifest`/`--receipt` explicitly). Treat `--allow-archive-write` as forbidden in this milestone; put that sentence in the closure phase's plan.

**Warning signs:** Any `git status` showing modifications under `.planning/milestones/`. A gate run whose receipt lands in a v3.24 or v3.26 directory.

**When to address:** plan-time (state it in the closure phase) + gate-time (the command is the enforcement).

---

### Pitfall D1 — Manufacturing eslint work (the premise is already satisfied)

**What goes wrong:** A phase planned as "resolve the 4 v3.18 accepted errors" finds `npx eslint .` already green (verified at `ba53609a`: exit 0, no output, both `oidc.js` catch blocks already pass `{ cause: err }`). The phase then has no work, and the failure mode is inventing some: turning rules on that the codebase was never written against, deleting the eight justified `eslint-disable` comments (`server.js:15149`, `mailer.js:57`, `src/core/wiki-md.js:77`, `test/subject-encode.test.mjs:81/:96/:139`), or "tidying" unrelated code to justify the phase's existence.

**Why it happens:** A roadmap bullet is treated as a work order rather than a hypothesis. The bullet is stale: v3.24's lint sweep (118 → 0) already discharged it.

**How to avoid:** Make the phase's first task a **measurement**, not a fix. If the measurement is green, the honest disposition is a terminal record with evidence: the lint invocation, its exit code, and a pointer to the commits that fixed each historical offender — the same shape as the "not reproduced in 30 attempts" closure for UPL-01. Zero-work-with-proof is a legitimate phase outcome in this repo.

**Warning signs:** A plan task list for this phase that contains file edits. A scope item that adds a rule. Any diff under `eslint.config.js`.

**When to address:** plan-time (write the measurement-first shape).

---

### Pitfall D1b — The wiki debt sweep has the same stale-premise shape

**What goes wrong:** PROJECT.md's "Wiki debt sweep — v3.17 carried documentation debt" reproduces a four-item list that research shows fully discharged: the search empty state and the 404 breadcrumb anchors shipped in v3.22 (MILESTONES.md:87-88), `switcherTarget` is no longer dead — it is defined and consumed in `src/core/wiki-site.js:76` and `:200` — and the Playwright fence exists (`e2e/wiki.spec.mjs`, `e2e/wiki.playwright.config.mjs`, the `e2e:wiki` script in `package.json`). A phase built to "sweep" these items will either find nothing or, worse, "fix" working code to justify itself.

**Why it happens:** Carried-debt lists are copied forward across milestones without re-measurement; three of the four items were closed by adjacent work rather than by a line item named after them.

**How to avoid:** Same remedy as D1: measure first, close with a pointer to the closing evidence (phase, commit, or test file). Where an item is genuinely still open (finish the read-through of the FR prose that v3.17 recorded as accepted residual risk), name *that* as the deliverable instead of the dead list.

**Warning signs:** A plan task that edits `src/wiki/**` or `e2e/wiki.spec.mjs` without a failing test or a documented gap behind it.

**When to address:** plan-time (measurement-first task list).

---

### Pitfall D2 — Masking a lint failure instead of fixing it

**What goes wrong:** If the sweep does find errors (new code in this milestone will produce some), the cheap greens are: an `ignores` entry, `'off'`, a `// eslint-disable-next-line` with no reason, or widening `argsIgnorePattern`/`varsIgnorePattern`. Every one is available here — `eslint.config.js` already contains by-symbol exemptions for three byte-sealed v3.24 evidence modules (`:62-75`), which is exactly the pattern that is legitimate *once* (with a seal digest in the comment) and illegitimate as a habit.

**Why it happens:** The gate is `npm run lint` over the whole tree (`scripts/qualify/gate.mjs:122-127`, "a scoped single-file eslint subset is not a pass"); a global rule change is faster than a real fix.

**How to avoid:** House rule, restated in the plan: fix-ups only — no new `ignores`, no rule turned `off`, no pattern widening, and any `eslint-disable` must carry an inline reason (the existing eight all do). A by-symbol exemption is admissible only for a file whose bytes are sealed, and the comment must carry the digest.

**Warning signs:** `eslint.config.js` in the diff. A disable comment without `—`/`--` reason text. An exit code that stays 0 while the count of disables rose.

**When to address:** phase-time.

---

### Pitfall D3 — `--fix` as a silent behavior change

**What goes wrong:** `eslint --fix` and `prettier --write` rewrite code. Most rewrites are cosmetic, but this repo's history contains a milestone whose explicit contract was "reformat, never rewrite" (v3.14: "`src/`, `server.js` and the routes may only be reformatted, never rewritten"), because several pins are **source-text scrapes** (see E1/E2). A `--fix` that reflows a `passTokenOk` call line or a `data-a` template breaks pins that look unrelated to linting.

**Why it happens:** `--fix` is one command and the diff is large, so the pin failures arrive as a surprise in the gate.

**How to avoid:** Run `npm run lint` and `npm run format:check` **check-only** first; apply fixes file by file where they are semantic no-ops; re-run the pin suites (`test/pass-token.test.mjs`, `test/i18n-shell.test.mjs`, `test/i18n-toast.test.mjs`) immediately after each batch. When a formatter must move a pinned line, re-pin deliberately in the same commit with an annotation (D-12 same-commit discipline), never afterwards.

**Warning signs:** A commit that touches `server.js` formatting and pin suites in separate commits. A pin diff with no explanatory annotation.

**When to address:** phase-time.

---

### Pitfall E1 — Line-shaped pins versus prettier's 160-column width

**What goes wrong:** `test/pass-token.test.mjs:40-53` reads `server.js` and asserts, **per line**, that every line containing `passTokenOk(` also matches `/!\s*process\.env\.[A-Z_]+\s*\|\|/`. The check is line-scoped, so it depends on the precheck and the call sharing a physical line. `printWidth` is 160 (`.prettierrc`), and the current sites are ~135 columns. Add one clause to a gate — a new env var, a second condition, a longer token name — and prettier wraps the call onto its own line; the pin then fails with the message *"a dropped precheck + unset env would become an auth bypass"*, which reads like a security regression and is a formatting artifact. The v3.27 scope **is** "named per-route regression cases for the 5 remaining `passTokenOk` call sites", so this is not hypothetical: the phase's job is to add pins right where the brittleness lives.

**Why it happens:** The pin was written against the shape of the code as it stood, and the repo reformats in milestones (v3.14 reformatted 260 files).

**How to avoid:** New per-route pins should assert **structure, not lines**: extract a small window (e.g. the 3 lines around `passTokenOk(`, or the enclosing `if (` statement up to its opening brace) and assert ordering within that window. If a line-scoped assertion is kept, add an explicit failure message that distinguishes "the precheck is missing" from "the call was wrapped" (assert the precheck exists within the window first, then assert it precedes the call). Note the precedent for getting this wrong: the HARD-01 pin in the same file was already patched twice for exactly this class (`IN-01` comment-shape exclusion, `IN-02` coarse-count backstop — `:61-68`, and the v3.26.1 post-release patch).

**Warning signs:** A pin failure whose message points to a line that visibly contains the precheck. A plan task that adds `assert.match(line, ...)` over `server.js`.

**When to address:** plan-time (choose window-based assertions as the design) + phase-time.

---

### Pitfall E2 — Count pins that conflate "more of the same" with a regression

**What goes wrong:** `test/pass-token.test.mjs:55-87` asserts `WEBHOOK_TEST_TOKEN` gates calling `passTokenOk` number **exactly 2**. A new route reusing that env var — a timer debug gate, a new internal pass — trips it. Likewise the tree-wide markup pins: `data-a` **634** (`test/i18n-shell.test.mjs:355`, `test/i18n-toast.test.mjs:303`), plus `data-v`/`data-r`/verbs counts. The timer UI will add `data-a` controls, so 634 is *expected* to move.

**Why it happens:** A count is the cheapest discriminator at write time and the most fragile at edit time.

**How to avoid:** For markup, reuse the proven mechanism rather than bumping numbers: `test/helpers/time-machine-pins.mjs` freezes a closed set of new action ids and partitions every site into legacy vs new, so the legacy count stays byte-stable while new ids are pinned **at their sites** (`:1-20`, `:30-40`). Do the same for timer ids — extend `TIME_ACTIONS` or add a sibling frozen set with a `splitActionSites`-shaped helper — and pin each new id where it renders. For the `=== 2` webhook count, the honest change is to name the third site in the message and raise the number with an annotation, or to key the count on the route path rather than on the env-var text.

**Warning signs:** A pin edit that only changes a number. A pin whose failure message cannot tell you *which* new site appeared.

**When to address:** plan-time (choose the partition mechanism before writing UI) + phase-time.

---

### Pitfall E3 — Weakening a pin to get green

**What goes wrong:** Any of E1/E2's failures can be "fixed" by loosening: `>= 5` instead of `=== 5`, `assert.ok(src.includes('process.env'))` instead of the line check, deleting the strict loop leaving only the coarse count, or replacing an exact set with a regex that matches nothing. The house rule is explicit and repeated (STATE.md: "no assertion weakening, no retry masking, no sleep-based waits"; the D-05 re-freeze discipline). A weakened pin still reports green forever — it is the only failure mode in this repo that no gate can catch.

**Why it happens:** The pin is blocking a milestone that is otherwise done, and the pin's failure is a false positive.

**How to avoid:** Treat every pin edit as a reviewed artifact: the diff must show the assertion becoming **more** discriminating (or equally discriminating in a different shape), and the commit message must say which failure the new shape still catches. The MN-02 pattern is the model — a regression test that runs the predicate against a **preserved bad fixture** and proves the predicate rejects it (`test/pass-token.test.mjs:97-130`, `test/fixtures/pass-token-old-compare.mjs`). If a new pin shape cannot be falsified against a fixture, it is decoration.

**Warning signs:** A pin diff with no accompanying fixture. `>=` where `===` was. A removed loop. A test renamed to "… is present".

**When to address:** gate-time (this is what the code review and the qualify gate exist to catch) — but name it in the plan as a prohibition.

---

## Moderate Pitfalls

### Pitfall A5 — Invite consumption is not a compare-and-swap

**What goes wrong:** The accept route reads the invite, checks `used_at`, `expires_at`, domain, role shape and the guest toggle — then **writes membership first** and marks consumption last, with an unconditional `update invites set used_at = ?, used_by = ? where token_hash = ?` (`server.js:14449`). Two concurrent accepts both pass the read. The outcome is not a privilege escalation (role and teams come only from the row, `server.js:14361-14372`), but it is an honest-record failure: an email-targeted invite's loser dies on `createUser`'s unique guard with a `409 accountExists` that is *not* the `accountExistsSignIn` shape the route uses for the same condition (`server.js:14386-14388` vs `:14358`), and a link-only invite can mint two sessions and upsert the same membership row twice (`addMembership` is an `on conflict do update`, `server.js:6694-6700`). The only serialization today is `tooMany('invite|' + ip, 5, 3600_000)` (`server.js:14296`), which bounds but does not order.

**Why it happens:** "Single-use" is checked at read time; nothing enforces it at write time, and the write happens after side effects (account creation) that cannot be rolled back by a CAS.

**How to avoid:** If v3.27 touches this route at all, consume with a CAS **before** side effects: `update invites set used_at = ? where token_hash = ? and used_at is null`, assert `changes === 1`, refuse with `inviteAlreadyUsed` otherwise, and let the keyed refusals below be non-consuming by design (D-07: a domain refusal must leave the row alive so loosening revives it — `test/domain-admission.test.mjs:473`). That means the CAS cannot be the first statement: the order is *validate (non-consuming) → CAS → side effects*. If the route is out of scope, record the race as a carried observation rather than "fixing" it silently.

**Warning signs:** A new refusal added after the membership write. A `used_at` CAS inserted before the domain re-derivation (which would consume the invite on a refusal, breaking D-07).

**When to address:** plan-time (in or out of scope, explicitly) + phase-time.

---

### Pitfall A6 — OIDC claim email versus stored account email

**What goes wrong:** The SSO callback derives the email from the `email` claim, trimmed and lowercased (`server.js:7470-7473`), then finds the account with `select * from users where email = ?` — a lookup whose case-insensitivity is **engine-provided**: SQLite `unique collate nocase` and, on Postgres, a functional `lower(email)` unique index (`server.js:511`, `db-adapter.mjs:597-601`). Both are fine *because* every writer lowercases in JS first (`createUser`, `server.js:6714`; invite-create, `:14153`; accept, `:14375`). That invariant is **implicit and untested** — no test asserts "stored emails are lowercase". A new lane that stores or compares an email without the JS lowercase step (a deny-list admin surface, an MCP admission path, a bulk import) silently splits the identity universe, and the divergence is engine-dependent: SQLite's `nocase` folds ASCII only, Postgres `lower()` folds per locale.

**Why it happens:** The invariant is enforced by convention at six call sites, none of which names it.

**How to avoid:** Any new code that touches an email routes through the existing canonical shape — `String(x || '').trim().toLowerCase()` before storage or comparison, and `emailFromEmail()` for the domain part. Add one cheap invariant test: create an account with `BOB@Example.COM` and assert the stored row is `bob@example.com`, and that an invite for `Bob@example.com` is honoured by an accept session whose email is `bob@example.com`.

**Warning signs:** `where email = ?` with a value that was not lowercased at the nearest boundary. `email.toLowerCase()` applied to a domain instead of the whole address (or vice versa).

**When to address:** phase-time (one test) — plan-time for the convention sentence.

---

### Pitfall A7 — Door parity: the MCP lane is a real second writer

**What goes wrong:** `mcp.js:1311-1340` creates invites through the same funnel, and it is easy to extend the UI door while forgetting it (or to extend it with a different refusal code). The repo already guards this with a cross-door parity case (`test/domain-admission.test.mjs:698`, "the MCP door and the UI invite-create door agree on every adversarial row (T-75-16)") and a comment at `mcp.js:68`: "it is NOT a trusted bypass".

**Why it happens:** MCP is a separate module with its own imports (`mcp.js:69`), and the domain module is at the repo root, which makes the second import feel optional.

**How to avoid:** Extend the parity table to the new cases (deny rows, wildcard+deny). If a deny list is enforced at invite-create, it must be enforced in both call sites *by construction* — both call the same exported funnel, so the code change is in one place and the test is the proof.

**Warning signs:** A new tuple of `(email, list)` cases present in the HTTP suite but absent from the parity block. A new refusal code string appearing at one site only.

**When to address:** phase-time.

---

## Technical Debt Patterns

| Shortcut | Immediate Benefit | Long-term Cost | When Acceptable |
|----------|-------------------|----------------|-----------------|
| Re-implementing domain matching near the route instead of extending `domains.js` | No need to understand the tri-state | A second lane that drifts; the bypass is invisible until audit | Never |
| Storing timer state inside the workspace document | No schema, no migration, reuses `timeEntries` | Revision churn → conflict toast storms; `bumpRevision:false` → silent row deletion | Never |
| Accumulating elapsed minutes per tick | Simple handler | Drift, lost ticks, downtime uncounted | Never |
| One `setInterval` per running timer | Trivial start/stop | Unbounded timers, blocked shutdown without `.unref()`, contention | Never |
| Widening a skip allowance to make the gate green | Green gate row today | Turns a refusal into a silent pass; contradicts D-06 | Never |
| Keeping a stale lint-phase bullet alive with busy-work | A "complete" phase | Rule churn, deleted justifications, no measurable debt retired | Never — close it with evidence |
| Loosening a pin instead of reshaping it | Unblocks the phase | A green pin that can no longer fail | Never |
| Adding `--allow-archive-write` to a hostile default | Runs immediately | Writes into append-only preserved evidence | Never |
| Deferring the deny/allow precedence decision to implementation time | Faster plan | Rewrite when the matrix lands wrong | Never |

## Integration Gotchas

| Integration | Common Mistake | Correct Approach |
|-------------|----------------|------------------|
| OIDC ↔ invite/admission | Gating the *link* path as well as JIT — refusing an already-linked identity because the claim domain fell out of the list. The code is explicit that only the fresh-provision branch is gated (`server.js:7506-7522`, DOM-05 immunity) | Gate only the fresh-provision arm; keep "existing accounts are never touched" as a test, not a comment |
| OIDC ↔ local accounts | Assuming the claim email equals the local account email. They are the same string only because both sides lowercase; aliases (`upn` vs `mail`) produce different accounts by design | Never infer identity from the domain; resolve identity by `(issuer, subject)` or exact stored email, as the code does |
| Restore import ↔ admission | Expecting a restore to honour the deny list. `export/restore.js` recreates **invite rows** (`:2425`, `:3236`) but never users ("live users are the identity universe", `:1036`, `:2185`) | Rely on the accept-time re-derivation (`server.js:14345-14352`) to refuse a restored invite whose domain is now denied; state the restore lane as an explicit non-goal |
| SQLite ↔ Postgres DDL | Adding a `started_at`/`last_tick_at` epoch column and forgetting `PG_EPOCH_COLUMNS` (`db-adapter.mjs:567-590`) → `integer` overflows 32-bit on PG at `Date.now()` scale | Register every new epoch-ms column in that set; `started_at` is already listed, a renamed or new column is not |
| SQLite ↔ Postgres DDL | Writing `insert or ignore` (or any SQLite-only DML) into `SCHEMA` — `pgSchemaVariant` is **DDL-only**, so it fails PG boot with 42601 (documented at `server.js:546-553`) | Use `on conflict do nothing` in schema-seeded rows, as `restore_lock` does |
| SQLite ↔ Postgres concurrency | Relying on SQLite's global tx mutex (`db-adapter.mjs:640-700`) to serialize a read-then-write; PG runs plain `BEGIN` (READ COMMITTED, `:704-716`) and races | Use a single conditional `UPDATE`/unique index and check `changes`/unique-violation, never read-then-write |
| Timer ↔ document merge | Writing a row under a member's own identity from the server, then having that member's next PUT omit it — no hold fires because the row is not *foreign* (`src/core/time-entry-policy.js:284-295`) | Keep timer state out of the doc (B1); if it must land in the doc, land it through the same client-visible write path |
| Timer ↔ structural-deletion guard | Pre-creating a 1-minute placeholder to hold the slot, making the node permanently "has time" (`nodeHasTime`) | Never pre-create; materialize on stop |
| ESLint/Prettier ↔ source-scrape pins | Letting `--fix`/`format` reflow a line that a pin reads textually (E1, E2) | Fix check-only first; re-pin in the same commit with an annotation |
| Qualification instruments ↔ phase archive | Relying on defaults now that `.planning/phases/` is empty and the defaults resolve into `.planning/milestones/` | Always set `GSD_QUALIFY_EVIDENCE_ROOT` (C4) |

## Performance Traps

| Trap | Symptoms | Prevention | When It Breaks |
|------|----------|------------|----------------|
| Per-tick document write | `409` toast per minute; users report "it keeps saying the workspace changed"; edits vanish after retry | Derive elapsed from `started_at`; no periodic writes (B1, B2) | At the second user in a workspace, immediately |
| Per-tick transaction on SQLite | Rising PUT latency, `--test-concurrency=2` suite slowing, new contention-shaped reds | One shared sweep, bounded per pass, `.unref()` (B7) | ~10 concurrent writers, and in the gate under load |
| One interval per timer | Process won't exit in tests (no `.unref()`), memory grows with timers | Single shared pass over due rows | At ~50 timers |
| Ticket-per-second UI refresh from the server | Unnecessary polling load; duplicate SSE-ish churn | Client derives display from `started_at` locally | Immediately, at scale |
| Re-derived documents on read for every timer row | `docForClient` becoming the hot path | Project timer state as one member-keyed payload field, not per task | At large documents |

## Security Mistakes

| Mistake | Risk | Prevention |
|---------|------|------------|
| Deny/allow decision derived from an unnormalized domain (`endsWith`, `includes`, pre-NFKC) | Homoglyph/fullwidth/trailing-dot bypass of the deny list — the exact vector `domains.js:33-38` exists to close | Exact `Set.has` on `emailFromEmail(email)` only (A2) |
| Gating `createUser` instead of the doors | Instance boots with no operator account when `ADMIN_EMAIL` is denied — denial of service you inflicted on yourself | Doors only; bootstrap test (A4) |
| A refusal that reveals the policy (echoing the list, or a distinct code for "denied" vs "malformed") | Domain enumeration oracle; contradicts the existing generic-copy posture (`domains.js:83-95`, D-04, and the SSO log that prints the domain only — `server.js:7517`) | One generic keyed refusal; log the domain, never the address |
| Consuming an invite on a policy refusal | Tightening then loosening the list destroys pending invites; contradicts D-07 and its test (`:473`) | Validate non-consuming, consume by CAS after validation (A5) |
| A new internal pass route without a `passTokenOk` precheck | Auth bypass when the env var is unset — the exact hole MJ-01 pins | Copy the call-site shape verbatim, including the `!process.env.X ||` precheck **on the same expression** (E1) |
| Timer endpoints that trust the client's elapsed minutes | Forging logged time; makes the authority row advisory | Server computes elapsed from `started_at`; client sends only start/stop |
| Member-id taken from the request in a timer write | Re-attributing work (`T-143-02`) | Identity stamped from the authenticated membership, as `canonicalTimeEntry` does |

## UX Pitfalls

| Pitfall | User Impact | Better Approach |
|---------|-------------|-----------------|
| Conflict toast on a background write | "The workspace changed" every minute; users stop trusting saves | No background doc writes (B1) |
| Silent loss of a stopped timer on an archived project | Minutes vanish with no explanation | Surface `timeEntryProjectArchived` as a named notice (B4) |
| A timer that cannot be stopped because the task was deleted | Dead UI, no escape | Stop resolves coordinates live, cancels with a named message (B4) |
| Sub-minute sessions | A 40 s session writes nothing (minutes ≥ 1) and looks like a bug | Round at stop with a declared rule, and say so in the UI copy |
| Timer state invisible after a reload | Users re-start, creating a second timer | Project the running state in the workspace/read payload (B5) |
| Device-day vs member-tz-day mismatch | An entry lands on a day the user did not expect | Show the date the entry will carry, derived from the member tz (B6) |

## "Looks Done But Isn't" Checklist

- [ ] **Deny list:** the *precedence table* exists as a decision record — not just code. Verify by reading the plan for the four combinations (unset/`''`/`'*'`/list) × deny.
- [ ] **Deny list:** adversarial rows include fullwidth `＠`, trailing dot, `notevil.com`, `sub.evil.com`, and mixed case. Verify the test file, not the summary.
- [ ] **Admission:** the bootstrap path is proven ungated (`ADMIN_EMAIL` in a denied domain boots and the operator logs in).
- [ ] **Admission:** the MCP door is proven at parity with the HTTP door for the new cases.
- [ ] **Timer:** the workspace `revision` does **not** move on a tick. Verify by starting a timer and issuing a client PUT — it must not 409.
- [ ] **Timer:** a reload during a run still shows one running timer (nothing double-started).
- [ ] **Timer:** restart mid-run is accounted (heartbeat-capped, or clamped with a named notice) — not silently billed as days.
- [ ] **Timer:** stop on an archived project / deleted task / moved task each produces a named outcome.
- [ ] **Timer:** the boundary cases (midnight, DST, 1440 cap) are covered by tests with injected clocks, not sleeps.
- [ ] **Pins:** every new `passTokenOk` site has a named case that fails if the precheck moves *or* the line wraps.
- [ ] **Pins:** `data-a` 634 / `data-v` / `data-r` / verbs counts are resolved by a frozen-set partition, not a number bump.
- [ ] **ESLint:** the phase's measurement (lint exit code) is recorded before any edit, and the edit list is empty if it was already green.
- [ ] **Wiki debt:** each of the four v3.17 items is checked against the tree (empty state, breadcrumb anchors, `switcherTarget` consumers, `e2e/wiki.spec.mjs`) before any edit is planned.
- [ ] **Qualification:** the reopen plan contains a predeclared budget and admissibility paragraph written *before* the first launch.
- [ ] **Qualification:** D89-01 has an owner-decision artifact; without it the record says "not authorized", not "attempted".
- [ ] **Qualification:** the allowance diff has no count change without a text change, and the sums reconcile by hand.
- [ ] **Qualification:** `git status` after the gate shows nothing under `.planning/milestones/`.
- [ ] **Dual engine:** any new epoch column is in `PG_EPOCH_COLUMNS`; any new concurrency guard is a CAS/index, not read-then-write.

## Recovery Strategies

| Pitfall | Recovery Cost | Recovery Steps |
|---------|---------------|----------------|
| Timer wrote into the doc at tick frequency (B1) | HIGH | Stop the tick; move state to its own table; make the client re-hydrate after stop; re-write the milestone's timer plans; expect the suite baseline to move again |
| `bumpRevision: false` used for timer state (B1) | MEDIUM | Detect the loss in a test (client PUT after a server write), then move the state out of the doc; no user data is recoverable if entries were already silently deleted |
| Deny implemented as suffix matching (A2) | MEDIUM | Replace with exact membership; add the adversarial rows; audit any admission made while the loose matcher was live (log or DB) |
| `createUser` gated (A4) | HIGH if shipped | Instance with no accounts needs a DB-level fix; before shipping, just delete the `createUser` diff |
| Allowance widened to pass the gate (C3) | MEDIUM | Re-derive the allowance from the observed multiset; name every delta; re-run the gate; annotate the superseded row rather than deleting it |
| Archive written by a gate run (C4) | HIGH | The archive is git-tracked and byte-preserved: `git diff` the milestone tree, restore the affected files, re-run with the correct write root, and record the incident — do not "clean" it silently |
| Pin weakened to green (E3) | MEDIUM | Restore the strict shape, add the missing cases, prove the pin falsifies against a fixture |
| Lint fixed by masking (D2) | LOW–MEDIUM | Remove the ignores/disables; fix the code; if a file is sealed, cite the digest |

## Pitfall-to-Phase Mapping

Phase names are placeholders for the roadmap; the important column is **when** the prevention must happen.

| Pitfall | Prevention phase | When | Verification |
|---------|------------------|------|--------------|
| A1 second admission lane | Domain admission phase | plan-time + phase-time | Source-invariant test shaped like `test/domain-admission.test.mjs:789` |
| A2 deny bypasses | Domain admission phase | plan-time (row list) + phase-time | Adversarial table passes; `endsWith`/`includes` absent outside `domains.js` |
| A3 deny × allow precedence | Domain admission phase | plan-time (decision record) | Env-matrix block covers 4 allow states × deny |
| A4 `createUser` gating | Domain admission phase | plan-time + phase-time | Denied `ADMIN_EMAIL` boots; `--add-user` works |
| A5 invite consumption race | Domain admission phase (or carried) | plan-time (scope) + phase-time | Concurrent accept yields one honest `inviteAlreadyUsed`; domain refusal stays non-consuming |
| A6 email lowercase invariant | Domain admission phase | phase-time | Mixed-case signup stores lowercase; invite honours case-folded email |
| A7 MCP door parity | Domain admission phase | phase-time | Parity block extended |
| B1 ticking into the doc | Timer phase | plan-time (storage model) | No 409 on a client PUT during a run; no new `bumpRevision:false` |
| B2 tick accumulation | Timer phase | plan-time + phase-time | Elapsed from `started_at`; a blocked loop loses nothing |
| B3 restart/downtime | Timer phase | plan-time (heartbeat) + phase-time | Restart-mid-run test with injected clock |
| B4 orphaned timers | Timer phase | plan-time (discard policy) + phase-time | Archive/delete/move/removal each produce a named outcome |
| B5 multi-start | Timer phase | plan-time (unique index) | Concurrent start yields one row on both engines |
| B6 minute/date arithmetic | Timer phase | plan-time (split rule) + phase-time | Midnight, DST, cap, foreign-device cases |
| B7 tick contention | Timer phase | phase-time + gate-time | No new tick per timer; D-06 stays EMPTY |
| C1 cherry-picked evidence | Reopen phase | plan-time (predeclaration) | Ledger has a budget and every launched slot |
| C2 consumed triggers | Reopen phase | plan-time (authorization) | Owner decision artifact, or "not authorized" |
| C3 baseline drift | Closure/gate phase | gate-time | Allowance diff: text changes with count changes; sums reconcile |
| C4 archive write root | Closure/gate phase | plan-time (forbid the flag) + gate-time | `git status` clean under `.planning/milestones/` |
| D1 manufactured lint work | Debt-sweep phase | plan-time (measurement-first) | Phase may ship with no file edits and a recorded exit code |
| D1b stale wiki debt list | Debt-sweep phase | plan-time (measurement-first) | Each carried item points at its closing evidence, or is re-scoped |
| D2 lint masking | Debt-sweep phase | phase-time | `eslint.config.js` unchanged; disable count not rising |
| D3 `--fix` drift | Debt-sweep phase | phase-time | Pin suites re-run per batch |
| E1 line-shaped pins | Token-gate pin phase | plan-time (window assertions) | A wrapped call still passes; a missing precheck fails with a distinct message |
| E2 count pins | Timer phase + pin phase | plan-time (frozen set) | New `data-a` ids pinned at sites; legacy count unchanged |
| E3 pin weakening | All phases | gate-time | Every pin diff accompanied by a falsifying fixture |

## Sources

**Repository (primary, HIGH — read at `ba53609a`):**
- `domains.js` (whole file), `server.js:323-328`, `:7440-7560` (SSO/JIT), `:13005-13020` (signup), `:14140-14210` (invite create), `:14260-14460` (accept), `:5518-5546` (updateDoc/revision), `:13130-13210` (doc PUT CAS), `:2380-2560` (time-entry seam), `:15620-15760` (boot sweeps and ticks)
- `src/core/time-entry-policy.js` (whole file), `src/core/store.js:190-330` (`push`/`pushNow`/`commitTimeEntry`), `src/main.js:160-205` (409 recovery)
- `mcp.js:60-72`, `:1300-1345`; `export/restore.js:1036`, `:2425`, `:3236`
- `db-adapter.mjs:43-170` (rewrite layer), `:540-610` (schema variant, `PG_EPOCH_COLUMNS`), `:640-760` (tx engines)
- `test/domain-admission.test.mjs` (34 cases), `test/pass-token.test.mjs`, `test/helpers/time-machine-pins.mjs`, `test/i18n-shell.test.mjs:338-360`, `test/invite-revision.test.mjs`
- `scripts/qualify/gate.mjs` (preflight, four commands, skip multiset, CR-03 write root), `proof-gate.mjs` (retry markers, cohorts), `retire.mjs` (verbatim triggers), `seal-candidate.mjs` (one-shot seal, drift mode)
- `.planning/MILESTONES.md:22-46` (v3.24 terminal verdicts, trigger consumption), `.planning/STATE.md` (house standards), `.planning/milestones/v3.26-phases/170-…/evidence/skip-allowance.txt` (allowance discipline verbatim)
- `.planning/seeds/SEED-261119-f3w-domain-admission-rules.md`, `.planning/seeds/SEED-261203-7kp-start-stop-timer.md`
- `npx eslint .` at `ba53609a` → exit 0, no output (measured, not assumed)

**Web (corroboration only, LOW — `brave` unavailable, `BRAVE_API_KEY` unset; retrieved via searxng):**
- Domain-allowlist bypass classes (case, suffix, IDN/homoglyph, trailing dot) — general security write-ups, cached under key `ba81d3be…`
- `setInterval` delay is a lower bound, not a schedule; a tick counter is not a clock — timer/stopwatch write-ups, cached under key `7709cc75…`
- Optimistic concurrency: background version bumps → 409 storms; silent non-bumping writers → lost update — cached under key `8cd28276…`

---
*Pitfalls research for: v3.27 Everything Carried (Projects-Studio)*
*Researched: 2026-12-10*