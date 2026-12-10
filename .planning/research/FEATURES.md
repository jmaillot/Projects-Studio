# Feature Research — v3.27 Everything Carried

**Domain:** Admission control (domain allowlists) and time capture (start/stop timer) inside a self-hosted, zero-dependency, multi-tenant PM workspace (hand-rolled Node server, Vite SPA, dual-engine SQLite/Postgres, MCP agent surface)
**Researched:** 2026-12-10
**Confidence:** HIGH on the domain-admission finding (verified against live code, tests, locales, docs); HIGH on the timer's table stakes (competitor documentation + shipped local time model); MEDIUM on timer UX weight (no local usage evidence exists yet — see `SEED-261203-7kp` trigger)

> **This file supersedes the v3.24 feature research** (flake/workflow closeout). That content remains in git history at `6511e502` and in the sealed milestone archives; it is not roadmap-relevant for v3.27.

---

## ⚠ Status correction — feature #1 is already shipped

`SEED-261119-f3w` is **implemented**, not pending. v3.0 Phases 75–76 shipped the whole owner-validated door matrix and every acceptance criterion in the seed. Verified in the working tree today:

| Seed requirement | Live evidence |
|---|---|
| One shared canonicalizing validator | `domains.js` (97 lines, boot-frozen, `parseDomainList` / `emailDomainRefusal` / `emailFromEmail`) |
| `ALLOW_SIGNUP_DOMAINS` + `ALLOW_INVITE_DOMAINS`, unset-inherits, `*` = allow-all | `domains.js:53–80` (tri-state: `undefined → null` fail-open, `'' → empty Set` deny-all, `'*' → WILDCARD`) |
| Door 1 — self-serve signup | `server.js:13015` (`signupDomainNotAllowed`) |
| Door 2 — invite create | `server.js:14167` (`inviteDomainNotAllowed`, per-email) |
| Door 3 — invite accept, fail-closed re-validation (incl. link-only and SSO-linked reconcile) | `server.js:14345–14400` (`inviteDomainNoLonger`) |
| Door 4 — OIDC JIT, fresh-provision branch only, after `email_verified` | `server.js:7512` (domain-only log, no PII) |
| Door 5 — MCP `invite_member` (no bypass lane) | `mcp.js:1311–1315` |
| Localized keyed refusals ×5 | `src/locales/{en,fr,nl,de,es}.json:339–341` |
| Boot log, one source-tagged line per var + door matrix | `server.js:15769–15781` |
| Operator docs (EN+FR wiki + DEPLOY) | `docs/DEPLOY.md:202–265`, `docs/wiki/*/deploy-proxy-dns.md` |
| Door-matrix tests | `test/domain-admission.test.mjs` — 32 cases (fail-open, deny-all, `*`, inheritance, subdomain non-match, malformed warn-and-clean, JIT log line) |

**Roadmap consequence:** do **not** plan a build phase for domain rules. Plan a *confirmation* phase (evidence walk + close the residual gaps below) or fold it into the milestone's closeout. The only genuinely missing pieces are operator-facing visibility and a couple of edge-case docs — both LOW complexity, both optional.

The residual gaps, in order of value:

| Gap | Why it matters | Complexity |
|---|---|---|
| Active lists are only visible in the boot log | An operator who inherits an instance cannot answer "what is this box actually enforcing?" without shell access or a restart. `/api/config` must NOT expose them (D-04 no-policy-reveal, anonymous surface). | LOW — one operator-scoped (instance-admin) read-only GET + a Governance/Settings card; booleans/domains only, never emails |
| `*` and set-but-empty semantics live only in DEPLOY + wiki | Both are surprising (`''` = deny-all is deliberate, not a bug); an operator copy-pasting `ALLOW_INVITE_DOMAINS=` from `.env.example` locks every invite out | LOW — `.env.example` comment + one line in the refusal hint |
| No "who refused me" operator legibility | Refusals are keyed + localized for the *user*, but an operator has no counter/audit line for refused attempts | LOW–MEDIUM — optional append-only counter; do **not** log emails (D-09 PII ban) |
| No workspace-scoped variant | Explicitly out of scope (owner decision: instance-level only) | — (anti-feature, see below) |

---

## Feature 1 — Domain admission rules (SEED-261119-f3w)

### Table Stakes (users/operators expect these)

For a self-hosted instance, "we only let `company.com` in" is an operator expectation, not a UX delight. Every item below is already true in the product; they are listed so the roadmap can *verify* rather than *rebuild*.

| Feature | Why expected | Complexity | Notes |
|---|---|---|---|
| Exact-domain allowlist per door | The whole point: signup ≠ invite ≠ JIT | SHIPPED | `domains.js` Set membership; never `endsWith` (bypass vector, verified) |
| Fail-open on unset | Zero behavior change for existing installs; no migration story needed | SHIPPED | `undefined → null`, not falsiness — the tri-state is the contract |
| Deny-all on set-but-empty | Explicit "close this door" without uninstalling the feature | SHIPPED | `''` parses to empty Set; documented in DEPLOY |
| Unset `ALLOW_INVITE_DOMAINS` inherits signup | One variable covers the 90% "company.com only" deployment | SHIPPED | `?? SIGNUP_DOMAINS` |
| One door, one rule (invite never consults signup) | Makes "invite a gmail contractor, but gmail can never self-register" work | SHIPPED | DP-3/DP-4 separation; the canonical owner scenario |
| Existing accounts immune | Tightening must never lock out or degrade current members | SHIPPED | Login, mentions, mail untouched; only *new admissions* |
| Accept-time re-validation (fail-closed) | An invite sent before tightening must not become a bypass | SHIPPED | `inviteDomainNoLonger` on accept + SSO reconcile |
| Keyed, localized refusal | Silent failure is the failure mode to avoid | SHIPPED | 3 keys × 5 locales; generic copy (no policy reveal) |
| Canonicalization (NFKC, trailing dot, case) | Fullwidth `＠`, `Company.COM.` must not slip through | SHIPPED | `emailFromEmail` — one `lastIndexOf('@')` call site |
| Boot visibility for the operator | "What is enforced here?" answerable without reading source | SHIPPED (boot log) | `server.js:15772–15781`; the gap is *runtime* visibility, not boot |
| Malformed entry never aborts boot | A typo must not take the instance down | SHIPPED | warn-and-clean to stderr, entry dropped |
| Same rules on every surface, including the agent | An MCP tool must not be a bypass lane | SHIPPED | `mcp.js` composes the identical pipeline (T-75-16) |

### Differentiators (small, and already taken)

| Feature | Value proposition | Complexity | Notes |
|---|---|---|---|
| Door *matrix* rather than one list | The single most common real request — "staff by SSO, contractors by invite" — solved with two vars | SHIPPED | Rare in the field: most products have one "allowed email domains" box |
| Explicit `*` allow-all wider than unset-inherit | Lets an operator say "signup closed, but if I ever open it, no domain filter" without ambiguity | SHIPPED (UAT G-75-5) | Sentinel `Set(['*'])`, unproducible by parsing |
| MCP parity | Agent-driven invites obey the same admission rules — no privileged agent path | SHIPPED | The product's structural differentiator, applied to admission |
| Operator read-only effective-policy card | Answers "what is enforced" live, without restarting or ssh | LOW (residual) | Must be instance-admin scoped; snapshot booleans/domains only |

### Anti-Features

| Feature | Why requested | Why problematic | Alternative |
|---|---|---|---|
| Deny-list (`BLOCK_DOMAINS`) | "Just block the free-mail domains" | Deny-lists fail open on every new provider; two lists intersect confusingly with the allowlists and double the door matrix | Allowlist per door; document "enumerate what you want" |
| Wildcards/regex beyond `*` (`*.corp.com`) | Corporate subdomains are real | `*.corp.com` matching invites a subdomain-suffix bypass class, and regex turns an env var into a code surface | List the exact subdomains; a second env var for suffix mode only if a real deployment asks |
| Per-workspace domain rules | "Each client workspace should have its own domain" | Admission is *instance* identity, not workspace authorization; it multiplies the matrix by N workspaces and breaks the single funnel | Instance lists + invites for workspace-scoped entry |
| Editing the lists from the UI at runtime | "Operators shouldn't need a restart" | Boot-frozen is the safety property (D-02 no-oracle); a runtime-editable policy means a compromised session can silently open admission, and dual-engine persistence for it is real cost | Env + boot log + restart, the same posture as every other gate (`ALLOW_SIGNUP`, `WORKSPACE_CREATION`, OIDC) |
| DNS/MX validation, disposable-domain blocklists | "Stop obviously fake signups" | Requires network I/O at admission (dependency + latency + failure mode) and a list that goes stale; MX proves a domain *can* receive mail, not that this person belongs | OIDC + `email_verified` (already the gate), invite codes, allowlists |
| Retroactive re-validation at login | "Tightening should also clean up" | Strands existing members mid-session; contradicts "existing accounts are never touched" and creates a support cliff | New-admissions-only, as shipped |
| Exposing the lists on `/api/config` | "The client already fetches config" | Reveals the instance's admission policy to any anonymous visitor | Operator-scoped endpoint only |
| Per-email allowlisting | "Let just this one gmail person sign up" | Turns admission into an identity list requiring its own CRUD, audit, and UI | Send them an invite (that is precisely what the invite door is for) |

---

## Feature 2 — Start/stop timer (SEED-261203-7kp)

**Framing (settled, do not re-litigate):** the timer exists to fix *compliance* (people forget to log), not to bill time. D1/D2 of the exploration note: the rollup is the product, entry mechanics only need to be low-friction. Therefore the timer's job is to convert "I worked on this" into a normal entry with zero recall.

**Architectural fact that shapes every decision:** time is stored as `timeEntries: [{ id, memberId, minutes, date, note, created, updated }]` on the task/subtask doc, **whole minutes 1–1440**, a calendar `date`, written through the server doc seam (`mergeClientDoc` → `diffTimeEntries`, actor-stamped `memberId`), permission floor `Can edit` via `timeAccess`/`projectPermFor`. There is **no start/end timestamp in the entry model**. So a timer is *not* a new kind of entry — it is a **running-state record whose stop produces one ordinary entry**. Anything else re-derives the rollup arithmetic that `subtreeTimeEntries`/`project-time.js` already own.

### Table Stakes

| Feature | Why expected | Complexity | Notes |
|---|---|---|---|
| Start a timer on a task (and a subtask) | Same surface as logging: drawer Time section, task row/table chip | MEDIUM | Start from the task drawer + the time chip; subtask parity follows D4 (time is loggable on subtasks) |
| Visible elapsed while running | A timer that does not tick looks broken | LOW | Client-side `setInterval` rendering only — **derived** from server `started_at`, never authoritative |
| Survives reload, navigation, tab close, another device | This *is* "server-side ticking state"; a client-only timer repeats the recurrence-client-spawn lesson | MEDIUM | Requires persisted `started_at`; elapsed = `serverNow - started_at` |
| Exactly one running timer per user per workspace | Users start a second timer and expect the first to be handled, not duplicated | MEDIUM | Idempotent start (return existing), explicit switch ("stop X and start Y?") or auto-stop — pick one, document it |
| Stop writes one entry through the existing seam | No second write path, no client-computed minutes | MEDIUM | Server computes minutes from `started_at` → `now`; entry gets `memberId` from the session, `date` from the actor's tz |
| Rounding rule, stated and stable | Elapsed is seconds; the model is whole minutes | LOW | Recommend: round to nearest minute, floor at 1 (a 20 s timer logs 1 m). Never 0 |
| Cancel/discard without writing | Accidental start must be undoable | LOW | No entry, no activity row — symmetric to delete with its own arm/confirm |
| Abandoned-timer handling | Timers get abandoned; a 3-day timer must not silently log 1440 minutes | MEDIUM | Hard cap at 1440 (the existing D-14 ceiling): on stop, if elapsed > 24 h, refuse the write and offer "discard / log 24 h" |
| Permission parity | A viewer must not be able to start a timer on a project they cannot log to | LOW | Reuse `timeAccess`; same floor as preset logging |
| Cross-midnight honesty | A timer started 23:40 and stopped 00:20 cannot be one entry on two dates | MEDIUM | Recommend single entry dated the **start** day (where the work began), note unchanged; document it. Splitting is v1.x |
| Clock-skew correction | "Server-side ticking" is a lie if elapsed is `clientNow - started_at` | LOW | Compute a server/client offset once per boot (config or response `serverNow`), render with it |
| Localized strings ×5, keyed | House rule; no English-only strings | LOW | `t()` keys ×5 + `i18n:scan` |
| Pinned-surface discipline | Source-scrape pins (`data-a` **634** / `data-v` **96** / `data-r` **64** / verbs **86**, `test/i18n-shell.test.mjs:355–357`, `test/i18n-core-features.test.mjs:171`) move with every new action id | LOW | Two routes: add the new ids to the frozen `TIME_ACTIONS` set (`test/helpers/time-machine-pins.mjs` — the shell suite asserts every time id stays inside it, `:433`, and legacy counts exclude it), or bump the legacy pin with a D-12 same-commit annotation. The first is the house pattern for time surfaces and keeps the legacy number byte-stable |

### Differentiators

| Feature | Value proposition | Complexity | Notes |
|---|---|---|---|
| Timer entries are indistinguishable from preset entries | Rollups, MCP `task_time`/`workspace_time_report`, project Time tab, table Time column, xlsx export all light up with **zero reader changes** | LOW | Falls out of "stop writes an ordinary entry" — the strongest reason to reject a separate timer-entry schema |
| Authoritative start survives a crashed tab | The compliance fix actually works when the browser dies | MEDIUM | Start persisted before any UI confirmation; idempotent on retry |
| Correct at stop → user corrects via the *existing* edit affordance | No new "edit running timer" popover | LOW | The entry row's pencil already exists; do not build a second editor |
| Agent-visible timer state (`timer_start`/`timer_stop` MCP tools) | No competitor has an agent layer; an agent could time its own work | MEDIUM | **Defer.** Adds 2 tools + docs + pins; the milestone is a closeout milestone. Revisit when MCP time tools show usage |
| "Continue last task" one-click | Removes the second recall step ("what was I doing?") | LOW | Prefill from the user's most recent entry; no new persistence |
| Forgotten-timer nudge | Removes the third failure mode (started, walked away, forgot) | MEDIUM | Only via the existing mailer/notification cadence — never a new scheduler; per-user opt-out; the timer's own existence is the trigger |
| Live "who is tracking what" for teammates | Ops legibility | MEDIUM–HIGH | **Defer/cut**: cross-user timer reads widen the tenant boundary surface for a benefit no one asked for |

### Anti-Features

| Feature | Why requested | Why problematic | Alternative |
|---|---|---|---|
| Pause/resume with segment merging | "I took a call" | Multiple segments per timer = a new sub-entity, merge arithmetic, and an entry model that no longer matches `{minutes,date,note}`; this is the exact UX weight D2 deferred | Stop (writes an entry), then restart; two honest entries beat one merged fiction |
| Multiple concurrent timers | "I'm on two things" | Every product in the field refuses this (Toggl explicitly: one timer, starting a new one stops the old); it makes "minutes worked" undefined and doubles the elapsed UI | Switch tasks; the rollup is per task anyway |
| Per-second (or per-minute) server-side ticking writes | "Real server-side state" | A write loop per user per second is a dependency-free app's worst case: SQLite write contention, PG round-trips, WAL churn — for data that is fully derivable | Persist `started_at` once; derive elapsed on read |
| Idle detection from keyboard/mouse | Clockify does it | Browsers cannot see OS-level input on other apps; a web-only approximation (visibility change) produces false "idle" for reading/meetings | Cap + confirm on stop ("this timer ran 6 h — keep or discard?") |
| Desktop/auto-tracker (app & window usage) | Toggl/Clockify do it | Requires a native client, telemetry, privacy surface — categorically outside a zero-dependency self-hosted web app | Manual timer + presets |
| Offline-first timer reconciled later | Toggl supports offline | Conflict resolution across devices for a duration-bearing record is a distributed-systems problem; the app has no offline write path at all | Timer simply requires the server; the app is documented as strictly online (PWA posture) |
| Separate timer-entry table / parallel time model | "Timers are different" | Double-counting on every rollup, two definitions of "effective minutes" (the D4 warning), and MCP/export readers branching | Running state in its own row; *entries stay entries* |
| Billing rates, billable flags, invoicing | Harvest/Tempo territory | Pulls the product toward invoicing (D1 explicitly rejects billing as the primary user) and multiplies schema/locales | Out of scope; export to xlsx and bill elsewhere |
| Timesheet submission/approval workflow | Enterprise PM norm | A second workflow engine (periods, locks, approvals, notifications) that no local usage evidence justifies | Rollups + export already answer "where did capacity go" |
| Pomodoro/countdown mode | Looks cheap to add | Turns a capture tool into a discipline tool; different product claim, new UI + notification semantics | Nothing — a presets row already exists |
| Client-only ticking (no server record) | "It's just a display" | Reload loses the timer and the entry is never written — the documented recurrence mistake | Persist `started_at` |

### Timer complexity, honestly

MEDIUM, and the weight is not the ticking UI. It is: **one new persisted row** (dual-engine DDL, `active_timers`-shaped like the `user_notif_prefs` precedent: `(workspace_id, user_id, task_id, subtask_id, started_at)`, composite PK, cascade on user/workspace), **one route pair** (start/stop-or-cancel, workspace-scoped, permission-gated, idempotent), **a stop that composes the existing entry write** (revision bump visible to the client — a stale-revision trap), **abandoned/midnight/rounding policy**, **a global running indicator** (topbar or shell-level bar, since the user navigates away from the task), and **×5 locales + pin updates** (new `data-a` ids join `TIME_ACTIONS` in `test/helpers/time-machine-pins.mjs` rather than moving the 634 legacy count). No new npm dependency, no scheduler, no SSE requirement (though the existing v3.15 emitter can announce stop for free).

Do **not** store the running timer in the workspace document: it is user-scoped, cross-task, and a doc-splice write would serialize every concurrent editor behind a timer start.

---

## Feature Dependencies

```
[Domain: ALLOW_SIGNUP_DOMAINS / ALLOW_INVITE_DOMAINS]
    └──requires──> [domains.js funnel]            (SHIPPED)
    └──requires──> [invites table + invite create/accept routes]   (SHIPPED)
    └──requires──> [OIDC JIT fresh-provision branch]               (SHIPPED)
    └──requires──> [mcp.js invite_member]                          (SHIPPED)
    └──enhances──> [operator visibility card]  ──requires──> [instance-admin scoped GET]

[Timer start/stop]
    └──requires──> [timeEntries row contract: minutes 1–1440, date, note]  (SHIPPED, Phase 143)
    └──requires──> [mergeClientDoc doc seam + revision discipline]         (SHIPPED)
    └──requires──> [timeAccess / projectPermFor 'Can edit' floor]          (SHIPPED)
    └──requires──> [dual-engine DDL path]                                  (SHIPPED precedent)
    └──enhances──> [subtreeTimeEntries / project-time rollups]   (zero changes — entries are entries)
    └──enhances──> [MCP task_time / workspace_time_report]        (zero changes, same reason)
    └──enhances──> [MCP log_time]                                  (unchanged; append mode untouched)
    └──enhances──> [project Time tab, table Time column, xlsx export]  (zero changes)
    └──optional──> [timer_start / timer_stop MCP tools]            (DEFER — differentiator, not MVP)

[Timer] ──conflicts──> [a second concurrent timer for the same user]
[Timer] ──conflicts──> [client-only ticking state]
[Domain rules] ──conflicts──> [per-workspace domain policy]
[Domain rules] ──conflicts──> [runtime-editable lists in the SPA]
```

### Dependency notes

- **The timer inherits the whole time stack for free — and must not fork it.** Every reader (`subtreeTimeEntries`, `project-time.js` selectors, MCP `task_time`, the Time tab, xlsx export) iterates raw `timeEntries`. Because stop produces an ordinary entry, none of them change. The moment a second "timer entry" shape exists, the D4 double-count discipline breaks and every reader needs a branch.
- **`diffTimeEntries` stays append-only for this path.** MCP `log_time` already uses `appendOnly`; the timer's stop write should ride the same mode (one new row, no rewrite of prior rows), even though the SPA's own writes are full-doc.
- **Revision discipline is the trap.** A stop writes the doc → the server bumps `revision` → any client holding the old revision must adopt it (`adoptRevision` precedent) or the next edit 409s. Plan for "user stops timer, then immediately edits the entry".
- **Domain rules and the timer are independent** — no shared seam, no ordering constraint. They can be phased in either order, or in parallel (disjoint file sets), which matters for the milestone's closeout shape.
- **Both features must not add a dependency.** Neither needs one.

---

## MVP Definition

### Launch with (this milestone)

**Domain rules — confirmation scope only:**
- [ ] Evidence walk: 5 doors + 32-case matrix + boot log + docs, recorded as "already shipped at v3.0, verified at v3.27"
- [ ] Operator-visible effective policy (instance-admin GET + one read-only card) — *the only new code worth writing*
- [ ] `.env.example` / DEPLOY clarification for `''` = deny-all and `*` = allow-all

**Timer:**
- [ ] Start on task/subtask, server-persisted `started_at`, one per (workspace, user)
- [ ] Ticking elapsed display derived from server time with skew correction, visible in the drawer and a shell-level running bar
- [ ] Stop → one ordinary entry via the existing seam, server-computed minutes, nearest-minute floor-1 rounding, start-day dating
- [ ] Cancel/discard with an armed confirm; 1440-minute cap with explicit keep/discard
- [ ] Permission parity (`Can edit`), ×5 locales, dual-engine tests, pin updates, no new deps

### Add after validation (v3.27.x)

- [ ] Cross-midnight split into two dated entries (trigger: a real complaint)
- [ ] "Continue last task" one-click (trigger: repeat-entry patterns in logs)
- [ ] Forgotten-timer nudge on the existing notification cadence (trigger: abandoned timers observed in the new table)
- [ ] `timer_start`/`timer_stop` MCP tools (trigger: agent-side time usage)

### Future consideration (v2+)

- [ ] Rounding policy configuration (nearest/up/down, 6/15 min) — only if an invoicing use case appears
- [ ] Per-workspace or per-team admission nuance — only if a second admission concept is actually needed
- [ ] Idle detection / auto-tracker — requires a native client; out of category

---

## Feature Prioritization Matrix

| Feature | User value | Implementation cost | Priority |
|---|---|---|---|
| Domain rules — verify + close as shipped | HIGH (prevents duplicate work) | LOW | P1 |
| Domain rules — operator effective-policy card | MEDIUM | LOW | P2 |
| Domain rules — deny-lists / wildcards / per-workspace | LOW | MEDIUM–HIGH | P3 (anti-feature) |
| Timer — start/stop with persisted `started_at` | HIGH | MEDIUM | P1 |
| Timer — shell-level running bar | HIGH (a timer you cannot see is abandoned) | LOW–MEDIUM | P1 |
| Timer — abandon/cancel + 1440 cap | HIGH (the seed's stated failure mode) | MEDIUM | P1 |
| Timer — rounding + start-day dating | MEDIUM (must be stated, not configured) | LOW | P1 |
| Timer — cross-midnight split | LOW until observed | MEDIUM | P2 |
| Timer — "continue last task" | MEDIUM | LOW | P2 |
| Timer — forgotten-timer nudge | MEDIUM | MEDIUM | P2 |
| Timer — MCP timer tools | MEDIUM (differentiator) | MEDIUM | P3 |
| Timer — pause/resume segments | LOW (seed says defer) | HIGH | P3 (anti-feature) |

---

## Competitor Feature Analysis

| Feature | Clockify | Toggl Track | OpenProject | Our approach |
|---|---|---|---|---|
| Running timer | Start/stop with a live entry in the list; idle detection removes inactive time; rounding configured per workspace (nearest/up/down, e.g. 6 or 15 min) | One timer at a time — starting a new one stops the previous; the running timer stays in the timer bar across workspace switches; offline mode exists with warnings on unsynced entries | "Time tracking button" inside a work package; the running timer renders at the bottom of the day on My time | One timer per (workspace, user); server-persisted start; elapsed derived; **no** idle detection, **no** rounding config, **no** offline |
| Abandoned timer | Idle detection + "you left a timer running" email with a stop link | Timer bar + reminders | Running timer visible in My time | Hard 1440-minute cap + explicit keep/discard at stop (no background monitor) |
| Rounding | Configurable per workspace; also a global 0.1 h = 6 min report base | Duration edited at stop | Duration typed at log time | Fixed nearest-minute, floor 1; user corrects with the existing entry edit |
| Timer → entry | Entry created at stop, editable in the list | Entry created at stop, editable | Worklog created from the running timer | Entry created at stop through `mergeClientDoc`, editable with the existing pencil |
| Admission control | Single "allowed email domains" per workspace, plus SSO | Google/SSO domain capture | LDAP/SSO + domain sync | Two env lists, two doors + JIT + MCP parity (a finer matrix than any of them) |
| Agent surface | none | none | none | 64 MCP tools; timer tools deferred, admission already enforced there |

*Confidence: Clockify/Toggl/OpenProject rows HIGH (vendor docs + community threads, 2026-12); the "none" agent row is a general-market observation, not an exhaustive audit.*

---

## Deliberately out — the zero-dependency, self-hosted cut list

Anything below is out for v3.27 and should be named as out in the roadmap, not silently omitted:

1. **Runtime-editable admission policy** (env + restart is the house posture for every gate).
2. **Deny-lists, regex, `*.domain`** — allowlists only; `*` is the one escape hatch.
3. **Per-workspace admission** — invites already express workspace-scoped entry.
4. **DNS/MX/disposable-domain checks** — network dependency at admission.
5. **Pause/resume, concurrent timers, offline reconciliation** — the seed's named UX weight.
6. **Idle detection, auto-tracker, native client** — different category.
7. **Billing rates, timesheet approvals, invoicing** — D1 rejects billing as the primary user.
8. **A second time-entry model for timer rows** — every rollup reader would need a branch.
9. **Background tick writers** — a derived value does not need a write loop.
10. **Cross-user "who is tracking now" presence** — widens the tenant boundary for no asked-for benefit.

---

## Sources

- **Code (HIGH):** `domains.js`; `server.js:321–330, 7512, 13015, 14167, 14345–14400, 15769–15781`; `mcp.js:68–69, 1309–1315`; `src/core/time-entry-policy.js`; `src/core/project-time.js`; `src/features/time-drawer.js`; `src/locales/*.json:339–341`; `test/domain-admission.test.mjs` (32 cases)
- **Planning (HIGH):** `.planning/seeds/SEED-261119-f3w-domain-admission-rules.md` (frontmatter: `status: implemented`), `.planning/seeds/SEED-261203-7kp-start-stop-timer.md`, `.planning/notes/time-tracking-exploration.md` (D1–D4), `.planning/PROJECT.md` (v3.20 time-tracking MCP tools record)
- **Docs (HIGH):** `docs/DEPLOY.md:202–265`; `docs/wiki/en|fr/deploy-proxy-dns.md`; `docs/MCP.md` (time tool inventory)
- **Clockify (HIGH):** [Idle detection, reminders](https://clockify.me/help/track-time-and-expenses/idle-detection-reminders); [Time rounding](https://clockify.me/help/track-time-and-expenses/time-rounding); [invoices/report 6-min base](https://clockify.me/help/troubleshooting/rate-issues/invoices-dont-match)
- **Toggl Track (HIGH):** [One timer at a time / timer bar across workspaces](https://docs.toggl.com/time-tracking-in-toggl-2-0); [Timer page overview](https://docs.toggl.com/overview-of-the-timer-page); [Offline behavior](https://support.toggl.com/en-us/article/can-toggl-track-work-offline-4r4tcw/)
- **OpenProject (HIGH):** [Time tracking (timer button, My time running timer)](https://www.openproject.org/docs/user-guide/time-and-costs/time-tracking/)
- **Industry rounding practice (MEDIUM):** [Clockify — time clock rounding rules](https://clockify.me/blog/business/time-rounding/); [Dayflow — timesheet rounding guide](https://www.dayflow.so/blog/what-is-timesheet-rounding-complete-guide/)
- **Codebase anchor for the timer's persistence (HIGH):** `server.js:616–700` — `user_notif_prefs` composite-PK `(workspace_id, user_id)` precedent; `sessions` cascade-on-user precedent

---
*Feature research for: v3.27 Everything Carried*
*Researched: 2026-12-10*