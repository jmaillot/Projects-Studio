# Roadmap: Projects Studio

## Milestones

- ✅ **v3.24 Close Everything by Fixing** — Phases 160–167 (shipped 2026-12-10)
- ✅ **v3.26 Fix the Candidates** — Phases 168–170 (shipped 2026-12-10)
- 🚧 **v3.27 Everything Carried** — Phases 171–175 (in progress)

## Phases

<details>
<summary>✅ v3.24 Close Everything by Fixing (Phases 160–167) — SHIPPED 2026-12-10</summary>

Full detail: [milestones/v3.24-ROADMAP.md](milestones/v3.24-ROADMAP.md)

</details>

<details>
<summary>✅ v3.26 Fix the Candidates (Phases 168–170) — SHIPPED 2026-12-10</summary>

- [x] Phase 168: Qualify-Instrument Review Fixes (5/5 plans) — completed 2026-12-10
- [x] Phase 169: Webhook Hardening & Broken-Windows Disposition (2/2 plans) — completed 2026-12-10
- [x] Phase 170: Integrated Qualification Gate Closure (6/6 plans) — completed 2026-12-10

Full detail: [milestones/v3.26-ROADMAP.md](milestones/v3.26-ROADMAP.md) · requirements: [milestones/v3.26-REQUIREMENTS.md](milestones/v3.26-REQUIREMENTS.md) · audit: [milestones/v3.26-MILESTONE-AUDIT.md](milestones/v3.26-MILESTONE-AUDIT.md)

</details>

## v3.27 Everything Carried — Phases 171–175 (In Progress)

**Milestone goal:** Close out every carried item, dormant seed, and historical candidate from the v3.24–v3.26 era in one sweep — no inherited debt survives the milestone.

**Shape — one gate re-freeze, a strict byte-stability ladder.** Seal economics, not phase count, drives the ordering: the closure wave moves no product bytes, the product wave moves all of them, the pins wave moves only test counts, the evidence wave appends only evidence, and the gate seals once at the end. Baseline carried into the milestone: **3576 tests / 3542 pass / 0 fail / 34 skipped, exit 0** (re-frozen at QUAL-01).

- [x] **Phase 171: Carried-Work Discharge & Annotate** - Discharge four carried workstreams on measured evidence — tag rule, ESLint record, wiki adjudication, admission evidence walk — with zero product bytes; plus the carried MAIL_REPLY_TO cleanup (todo 134: implement Reply-To in mailer.js or drop the dead header comment)
- [x] **Phase 172: Start/Stop Timer & Admission Policy Read** - Ship the milestone's only product code: the server-authoritative timer plus the instance-admin effective admission policy GET (completed 2026-12-11)
- [x] **Phase 173: Token-Gate Per-Route Pins** - Give every `passTokenOk` route its own named regression case against the settled `server.js` bytes — test-only (completed 2026-12-12)
- [x] **Phase 174: Reopen Evidence at the Sealed Candidate** - Attempt the FLK-03 reopen on a predeclared budget and record the D89-01 disposition, at the final candidate (completed 2026-12-12)
- [x] **Phase 175: Integrated Gate Re-Freeze & Release** - Seal the ordinary gate once, reconcile the skip allowance, then tag and publish the release (completed 2026-12-12)

## Phase Details

### Phase 171: Carried-Work Discharge & Annotate

**Goal**: Four carried workstreams leave the code path on measured evidence rather than new code — the release-tagging rule is scoped honestly, the v3.18 ESLint "accepted errors" are recorded as already repaired, every v3.17 wiki-debt item is adjudicated against the tree, and the v3.0 admission implementation is verified and the seed discharged.
**Depends on**: Nothing (first phase of the milestone)
**Requirements**: PROC-01, PROC-02, PROC-03, ADM-01
**Success Criteria** (what must be TRUE):
  1. `AGENTS.md` states the tagging rule as "code-bearing pushes to `main` require a release tag; `.planning`-only pushes are exempt", and the exemption boundary is stated explicitly — any change outside `.planning/`, including `AGENTS.md` itself, is code-bearing for tagging purposes
  2. The ESLint closure record cites a measured `npx eslint .` run at exit 0 on the milestone's HEAD, names the four v3.18 accepted errors and the v3.24 commit(s) that repaired them (`oidc.js:175`/`:177`, `test/oidc-docs.test.mjs:219`/`:225`), and states "zero edits" — every claim verifiable from the record's pointers
  3. The v3.17 wiki-debt adjudication covers all four items individually — `switcherTarget`, the search empty state, the 404 breadcrumb anchor, the Playwright/wiki fence — each closed with a pointer to its closing evidence or marked live with the `file:line` proving it must not be deleted (deleting `switcherTarget` breaks `test/wiki-i18n.test.mjs`); no item silently dropped
  4. The ADM-01 evidence walk checks the shipped v3.0 implementation against the seed's own requirements (6 doors, the 32–37 case matrix plus ~18 SSO cases, tri-state `INVITE_DOMAINS`, refusal keys ×5 locales, boot log, MCP parity, DEPLOY/wiki coverage) with a `file:line` per claim, discharges the seed as `status: implemented (verified v3.27)`, and records deny-list semantics as deliberately out of scope
  5. Zero product bytes moved — no diff in `server.js`, `src/`, `export/`, or `mcp.js`; the legacy `data-a`/`data-v`/`data-r`/verb pin counts are unchanged, so this phase cannot drag the product wave into a second seal

**Plans**: 1/1 plans executed (171-01)

Plans:
- [x] 171-01-PLAN.md — Measure the baseline, assemble the closure record, amend the AGENTS.md tag rule, add the MAIL_REPLY_TO wiki bullet, discharge the seed, bump release identity to 3.26.2, single tagged push

### Phase 172: Start/Stop Timer & Admission Policy Read

**Goal**: A member can start and stop a real timer that persists server-side and lands as one ordinary time entry, and an instance admin can read the effective admission policy as data — the milestone's only product-code wave, sealed once.
**Depends on**: Phase 171 (the closure wave must be byte-free so this is the sole wave that moves product bytes)
**Requirements**: TIMER-01, TIMER-02, TIMER-03, TIMER-04, ADM-02
**Success Criteria** (what must be TRUE):
  1. Timer state lives outside the workspace document: `time_timers` exists in both `server.js` `SCHEMA` and `db-adapter.mjs` `SQLITE_SCHEMA`, every epoch column is registered in `PG_EPOCH_COLUMNS`, and a partial unique index keeps at most one open row per (workspace, user) — a second start returns the running timer, an explicit switch stops-then-starts, and a concurrent double start yields exactly one row through a unique-violation catch (not read-then-insert), proven on both engines
  2. Stopping writes exactly one ordinary time entry through the scope-scoped transaction pattern (never `updateDoc`, never a second entry model), and that entry then appears in the Time tab, `project-time.js` rollups, `task_time`, `workspace_time_report` and the xlsx export with zero changes to those readers; the stop is dated at the timer's start day, rounds to the nearest minute with a floor of 1, and a >1440-minute span goes through a named refusal plus an explicit keep/discard rather than silent truncation
  3. The stop response carries the same `timeChanges`/`revision` ack the doc PUT uses with `adoptRevision` semantics, so the SPA's next debounced PUT does not 409 — and a client PUT issued while a timer is running neither conflicts nor silently deletes the timer row
  4. The SPA offers start/stop on task rows plus a running-timer bar whose elapsed is derived from `started_at` (one text-node update per second, never a `render()`, torn down on route change and paused when the tab is hidden), the bar shows only in the workspace where the timer started, and a timer abandoned past the 1440-minute cap is auto-stopped by the existing boot sweep as `abandoned` with no entry written
  5. New timer action ids join the frozen `TIME_ACTIONS` set with the legacy pin counts byte-stable, new keys land ×5 locales in the same commit, and the instance-admin effective admission policy GET returns booleans/domain lists only — never via anonymous `/api/config`, never an email — with a test pinning both its authz scoping (403/404 for non-instance-admins) and its payload shape

**Plans**: 10/10 plans complete, 4 gap-closure plans executed (172-04..172-07), 3 gap-closure plans planned (172-08..172-10)

Plans:
**Wave 1**
- [x] 172-01-PLAN.md — Timer server core: `time_timers` dual-engine DDL + unique-violation start routes, stop → one ordinary entry via scoped tx + ack contract, boot-sweep abandonment
- [x] 172-04-PLAN.md — Gap closure (server, wave 1): `GET /api/workspaces/:slug/timer` timer-state read, over-cap switch keep/discard forwarding, sub-cap discard guard, lost-race 409 (CR-01/WR-03/WR-04/WR-07)

**Wave 2** *(blocked on Wave 1 completion)*
- [x] 172-02-PLAN.md — Timer SPA: row button + bottom-docked running bar (D-01/D-02/D-04 UI), api.js adoptRevision, TIME_ACTIONS + ×5 locales
- [x] 172-03-PLAN.md — Admission policy GET: new `/api/admin/admission-policy` route with `is_instance_admin` guard and minimized payload, fully test-pinned
- [x] 172-05-PLAN.md — Gap closure (admission, wave 2): truthful tri-state `listShape` + per-door mode so a fail-open door never reports `allowed:false` (CR-03)
- [x] 172-06-PLAN.md — Gap closure (SPA ack/decision, wave 2): ack `timeChanges` merge so the stop entry survives the next PUT + over-cap keep/discard surface (CR-01/CR-02/WR-02/WR-06)

**Wave 3** *(blocked on Wave 2 completion)*
- [x] 172-07-PLAN.md — Gap closure (SPA hydrate/a11y, wave 3): abandoned-flag hydration reconciled to the timer-state GET, WR-01 tab-switch teardown scoping, WR-05 single escape (WR-01/WR-03/WR-05)

**Wave 4** *(gap closure for the verification findings — disjoint files, one round)*
- [x] 172-08-PLAN.md — Gap closure (SPA hydrate funnel, wave 4): one `postHydrate()` funnel (prefs + guarded timer + views) wired into all six SPA entry funnels + the boot/409 recovery paths, boot timer hydrate moved after the deep-link navigation, executable mount/reconcile pins (CR-01 truths 25/26, WR-02, IN-06)
- [x] 172-09-PLAN.md — Gap closure (server archived close, wave 4): `timerWriteStopEntry` refuses the ENTRY not the CLOSE (`{ change: null }`), so an archived project's timer always stops/switches-close with no entry and no open row; regression case (x) covers stop-close, switch-close, over-cap keep and the admin boundary (CR-02 truth 30)

**Wave 5** *(blocked on Wave 4 — shares the client suite with 172-08)*
- [x] 172-10-PLAN.md — Gap closure (advisories, wave 5): dead `toast.timerKept` ×5 + pin deleted (WR-01), `hydrateTimerState` honours a changed `started_at` and tolerates a null body (IN-01/IN-03), `mergeTimeAck` survives a non-array `activity` (IN-02), each with an executable pin; IN-04 recorded as not-taken

**UI hint**: yes

### Phase 173: Token-Gate Per-Route Pins

**Goal**: Every timing-safe token gate in `server.js` is pinned by its own named, window-shaped regression case, written against the bytes the product wave just settled, so a route's gate can never silently weaken or drift onto another route.
**Depends on**: Phase 172 (these pins assert `server.js` source text, so the product wave must be final first — line-shaped assertions against bytes about to change invite a false green or a wasted re-pin)
**Requirements**: PIN-01
**Success Criteria** (what must be TRUE):
  1. Each `passTokenOk` call site has its own named case — `reminder-pass`, `email-pass`, `backup-scheduler-pass`, `backup-rotation-pass`, plus the webhook entry guard's own behaviour — so a failure names the route that broke rather than a general shape check
  2. A fifth case documents that `restore-probe` intentionally keeps its plain `!==` compare (a deliberate outlier), stating the milestone's coverage against the 4+1 shape so "every pinned route" and "four unpinned routes" cannot be read as a contradiction
  3. Every case asserts, on the real route: unset env → `404` byte-identical to an unknown path (no oracle); env set with a missing, wrong, or correct-prefix-wrong-suffix header → the same `404`; env set with the correct token → the pass actually runs
  4. Assertions are window-based (the enclosing call/`if` up to its brace, not one physical line) with a failure message that distinguishes "precheck missing" from "call wrapped", so prettier reflow at the configured print width cannot masquerade as an auth bypass
  5. Cross-route isolation is asserted — `x-reminder-token` cannot open the email or backup routes nor vice versa, including the backup pair sharing one env var while rotation stays independently reachable — and every new pin shape is proven to falsify against a preserved bad fixture (the `test/fixtures/pass-token-old-compare.mjs` pattern), with per-file case deltas recorded for the gate row's predicted = observed check

**Plans**: 4/4 plans complete

Plans:
**Wave 1**
- [x] 173-01-PLAN.md — Tracer: reminder-pass pinned end-to-end (source window + weak-fixture falsification + live 404/pass); establishes `routeWindow()` + the byte-identity technique

**Wave 2** *(blocked on Wave 1 completion)*
- [x] 173-02-PLAN.md — Source tier complete: email/scheduler/rotation named window cases, the restore-probe fifth case (4+1 statement), the wrapped fixture (SC-4 reflow proof)

**Wave 3** *(blocked on Wave 2 completion)*
- [x] 173-03-PLAN.md — Live tier complete: all-route 404 byte-identity + pass-runs, cross-route isolation matrix (backup-pair coupling + rotation independence), webhook entry guard, per-file deltas for QUAL-01

**Wave 4** *(blocked on Wave 3 completion)*
- [x] 173-04-PLAN.md — Gap closure (SC-3 unset-env + SC-5 CALL falsification): all-unset live case for all five gates (byte-identical 404), restore-probe missing/wrong/prefix-wrong sweep, preserved call-rewritten fixture + `doesNotMatch` case

### Phase 174: Reopen Evidence at the Sealed Candidate

**Goal**: Both standing terminal negatives receive their honest, predeclared treatment at the final candidate — an FLK-03 reopen attempt whose outcome is either a landed fix or a re-affirmed bounded negative, and a D89-01 disposition record that closes the seed trail on the owner's decision instead of manufacturing an attempt.
**Depends on**: Phase 173 (evidence captured against a candidate that then changes is worthless, and the FLK-03 re-run costs ~1,465 boots)
**Requirements**: QUAL-02, QUAL-03
**Success Criteria** (what must be TRUE):
  1. The FLK-03 slot budget and admissibility criteria are written down before the first launch — budget count, anchor-equivalent bytes, what signature counts as a red, which raw logs are verifiable — and the predeclaration is timestamped ahead of the evidence it governs
  2. Every launched FLK-03 slot is recorded including the boring greens, with no retry markers, no duplicate `(cohort, slot)`, and no dropped column; the phase states exactly one verdict and which of the two honest outcomes it is
  3. A landed fix carries its named regression case and its qualifying evidence; a re-affirmed bounded negative preserves the standing trigger's wording verbatim and cites the fresh evidence — no cherry-picked cells, no reworded trigger, no softened promise
  4. The D89-01 record cites the owner decision of 2026-12-10 ("reopen NOT authorized; verdict stands terminal-unmet"), names the consumed trigger (joined `faad086c…`), and closes the seed trail — no attempt is fabricated to satisfy the old wording
  5. Every evidence invocation sets `GSD_QUALIFY_EVIDENCE_ROOT` to this phase's directory and passes no `--allow-archive-write`; afterwards `git status` reports nothing modified under `.planning/milestones/`, so the sealed evidence tree is proven append-only untouched

**Plans**: 4/4 plans complete

Plans:
**Wave 1**
- [x] 174-01-PLAN.md — Owner authorization (13-slot budget: 2 loaded + 11 isolated) + SC-1 predeclaration (verbatim admissibility, anchor-equivalence) + preflight (env, /tmp/opencode crate, pre-run archive snapshot) + manifest spine (candidate-pin, owner-auth rows)

**Wave 2** *(blocked on Wave 1 completion)*
- [x] 174-02-PLAN.md — Read-only hunt-ledger validator (diagnostics/flk03-audit.mjs mirroring proof-gate retry/dup-slot checks) + the 13-cell bounded hunt (intent-before-spawn, outcome-after-exit, boring greens included) + hunt-complete attestation

**Wave 3** *(blocked on Wave 2 completion)*
- [x] 174-03-PLAN.md — Red-capture gate (blocking checkpoint: a qualifying same-signature red escalates to a separate owner-authorized fix, never a doc-only fix verdict) + one FLK-03 verdict (`174-FLK03-DISPOSITION.md`, §5 trigger verbatim on the negative route / real fix commit + tracked regression case on the fix route) + D89-01 record-only disposition (`faad086c…` join, 2026-12-10 decision, no attempt)

**Wave 4** *(blocked on Wave 3 completion)*
- [x] 174-04-PLAN.md — Phase-closing proofs: pre/post archive-untouched snapshots, byte-neutrality vs candidate pin, no `--allow-archive-write`, deliverables inventory + audit OK; .planning-only commit (tag-exempt)

### Phase 175: Integrated Gate Re-Freeze & Release

**Goal**: The milestone seals once — the ordinary gate measured on the final integrated candidate with prediction and observation side by side, the skip allowance reconciled, the sealed tree proven byte-identical, and the release tagged and published.
**Depends on**: Phase 174
**Requirements**: QUAL-01
**Success Criteria** (what must be TRUE):
  1. The ordinary gate runs once on the final integrated candidate and the observed quadruple is recorded beside the prediction carried into the phase (3576/3542/0/34 plus this milestone's new cases), with every case delta attributed per file
  2. The skip multiset digest is reconciled against the frozen reference and any allowance line names each skip the milestone deliberately created — no renumbering, no rewording, and every count change paired with a text change
  3. Lint, `format:check` and build all exit 0 on that same candidate, and the D-06 attestation is claimed only if it is EMPTY
  4. The sealed evidence tree under `.planning/milestones/` is proven byte-identical across the run — file count plus aggregate digest recorded, pre/post `cmp` silent
  5. Release tag `v*` is created on the measured candidate, pushed, and the `docker-publish` job's conclusion is recorded verbatim from `gh`, with `package.json` version in sync with the tag

**Plans**: 3/3 plans complete

**Wave 1**
- [x] 175-01-PLAN.md — Finalize the measured candidate: working-tree hygiene, four-surface release-identity bump to 3.27.0, the pre-run prediction, the allowance copy-forward, the sealed pre-listing

**Wave 2**
- [x] 175-02-PLAN.md — One instrumented gate run at the candidate, the row judged against the prediction, the skip multiset reconciled, the sealed evidence tree proven byte-identical

**Wave 3**
- [x] 175-03-PLAN.md — Seal the MILESTONES/STATE/ROADMAP records, tag `v3.27.0` on the measured candidate, push branch and tag, record the `docker-publish` conclusion verbatim

## Progress

**Execution Order:**
Phases execute in numeric order: 171 → 172 → 173 → 174 → 175. Phases 173–175 are strictly serialized behind 172 (byte stability); no phase may start before its predecessor's bytes are final.

| Phase | Milestone | Plans Complete | Status | Completed |
|-------|-----------|----------------|--------|-----------|
| 171. Carried-Work Discharge & Annotate | v3.27 | 1/1 | Complete | 2026-12-10 |
| 172. Start/Stop Timer & Admission Policy Read | v3.27 | 10/10 | Complete    | 2026-12-11 |
| 173. Token-Gate Per-Route Pins | v3.27 | 4/4 | Complete    | 2026-12-12 |
| 174. Reopen Evidence at the Sealed Candidate | v3.27 | 4/4 | Complete   | 2026-12-12 |
| 175. Integrated Gate Re-Freeze & Release | v3.27 | 3/3 | Complete    | 2026-12-12 |

## Next Milestone

Not yet defined — run `/gsd-new-milestone` when v3.27 closes.
