# Requirements: v3.27 Everything Carried

**Milestone goal:** Close out every carried item, dormant seed, and historical candidate from the v3.24–v3.26 era in one sweep — no inherited debt survives the milestone.

**House standard (applies to every build requirement):** fix at the identified cause with a small regression test proving it; no retry masking; no assertion weakening; the ordinary gate stays clean on the integrated candidate (baseline **3576 tests / 3542 pass / 0 fail / 34 skipped**, exit 0, skip multiset with the named allowance — re-frozen at QUAL-01, D-05). Sealed evidence under `.planning/milestones/` remains append-only. New epoch columns must be registered in `PG_EPOCH_COLUMNS`; new DDL must land in **both** `server.js SCHEMA` and `db-adapter.mjs SQLITE_SCHEMA`. New timer action ids join the frozen `TIME_ACTIONS` set; new UI keys land ×5 locales in the same commit.

## v1 Requirements

### Timer (SEED-261203-7kp — the only product-code workstream)

- [x] **TIMER-01**: Server-side timer state lives outside the workspace doc — a `time_timers` table with one open row per (workspace_id, user_id) enforced by a partial unique index, storing `task_id` and `started_at`; a start on an already-running timer is idempotent (returns the running timer), and an explicit switch stops-then-starts
- [x] **TIMER-02**: Start/stop/cancel routes exist beside the time-export routes; stop writes ONE ordinary time entry (`{minutes, date, note}`) through the scope-scoped tx pattern (not `updateDoc`), rounds to the nearest minute with a floor of 1, dates the entry at the timer's start day, and returns the same `timeChanges`/`revision` contract the doc PUT uses (with `adoptRevision` semantics) so the SPA has no 409-freeze
- [x] **TIMER-03**: The SPA offers start/stop on task rows and a running-timer bar; elapsed is derived client-side from `started_at` (never accumulated from ticks); the bar shows only in the workspace where the timer started; a timer abandoned past the 1440-minute cap is auto-stopped by the existing boot sweep with a flagged note (no heartbeat column)
- [x] **TIMER-04**: Tests cover the dual-engine DDL mirror, the one-timer-per-user race (unique-violation catch, not read-then-insert), the stop → ordinary-entry write (both engines), rounding/cap/midnight policy, sweep auto-stop, and the SPA contract; timer action ids join `TIME_ACTIONS`; new keys land ×5 locales

### Admission (SEED-261119-f3w — closure + one small GET)

- [x] **ADM-01**: The shipped v3.0 admission implementation (domains.js, 6 doors, tri-state INVITE_DOMAINS, ×5 locales, boot log) is formally verified against the seed's own requirements with an evidence walk — the seed is discharged with `status: implemented (verified v3.27)`, and the deny-list extension is recorded as deliberately out of scope
- [x] **ADM-02**: An instance-admin-scoped GET endpoint returns the effective admission policy as booleans/domain lists only (never via `/api/config`, never secrets), with a test pinning both the authz scoping and the payload shape

### Pins & gates (test-only)

- [x] **PIN-01**: Every `passTokenOk` route in server.js has a named per-route regression case (4 unpinned routes), plus an explicit case documenting that `restore-probe`'s plain compare stays plain; assertions are window-based (survive prettier wrapping) with a preserved bad fixture proving redness; cross-route isolation asserted (one route's gate change cannot silently affect another's case)

### Process (closure, no product bytes)

- [x] **PROC-01**: AGENTS.md release-tagging rule is amended: code-bearing pushes to `main` require a release tag; `.planning`-only pushes are exempt; the exemption's boundary is stated (any change outside `.planning/`, including AGENTS.md itself, is code-bearing for tagging purposes)
- [x] **PROC-02**: ESLint closure recorded: the v3.18 "accepted errors" were repaired by the v3.24 sweep (measured exit 0 at `ba53609a`); terminal annotation with commit pointers, zero edits — the closure record corrects the attribution: the measured repair commit is `36afd1a6` (v3.18.2 era), not the v3.24 diagnostics sweep
- [x] **PROC-03**: v3.17 wiki debt adjudicated item-by-item in a terminal record — discharged items closed with pointers, live items (`switcherTarget` is live code, not dead) marked as such; zero edits

### Qualification (evidence)

- [x] **QUAL-01**: The integrated qualification gate re-freezes ONCE at the milestone's final candidate — observed quadruple recorded beside prediction, skip multiset digest reconciled, sealed evidence byte-identical, D-06 attestation claimed only if supported
- [x] **QUAL-02**: FLK-03 reopen attempt: slot budget and admissibility criteria predeclared before the first launch; every slot recorded honestly; verdict is either a fix landed (with regression case) or the terminal bounded negative re-affirmed with fresh evidence — no cherry-picking, no rewording of the standing trigger
- [x] **QUAL-03**: D89-01 disposition recorded: owner decision 2026-12-10 = reopen NOT authorized, verdict stands terminal-unmet; the record cites the consumed trigger (joined `faad086c…`) and closes the seed trail honestly

## Future Requirements (deferred, named so they are not re-litigated)

- Timer MCP tools (`timer_start`/`timer_stop` — 64→66 tool pin move)
- Cross-workspace running-timer visibility (v1 is workspace-scoped)
- Pause/resume, concurrent timers, idle detection, offline reconciliation, billing/approvals
- "Continue last task" / forgotten-timer nudge
- Deny-list admission semantics (allow×deny precedence)

## Out of Scope

- Any second time model or parallel timer-entry schema — stop MUST write ordinary entries
- Client-accumulated elapsed or per-second server writes (tick loop anti-feature)
- Heartbeat column (fixed cap chosen)
- `INVITE_DOMAINS` deny lists (owner decision 2026-12-10)
- Timer state in the workspace doc (revision-CAS 409 freeze + silent-row-deletion trap)

## Traceability

| Requirement | Phase | Status |
|---|---|---|
| TIMER-01 | 172 — Start/Stop Timer & Admission Policy Read | Complete |
| TIMER-02 | 172 — Start/Stop Timer & Admission Policy Read | Complete |
| TIMER-03 | 172 — Start/Stop Timer & Admission Policy Read | Complete |
| TIMER-04 | 172 — Start/Stop Timer & Admission Policy Read | Complete |
| ADM-01 | 171 — Carried-Work Discharge & Annotate | Complete |
| ADM-02 | 172 — Start/Stop Timer & Admission Policy Read | Complete |
| PIN-01 | 173 — Token-Gate Per-Route Pins | Complete |
| PROC-01 | 171 — Carried-Work Discharge & Annotate | Complete |
| PROC-02 | 171 — Carried-Work Discharge & Annotate | Complete |
| PROC-03 | 171 — Carried-Work Discharge & Annotate | Complete |
| QUAL-01 | 175 — Integrated Gate Re-Freeze & Release | Complete |
| QUAL-02 | 174 — Reopen Evidence at the Sealed Candidate | Complete |
| QUAL-03 | 174 — Reopen Evidence at the Sealed Candidate | Complete |

**Coverage:** 13/13 requirement IDs mapped, each to exactly one phase — no orphans, no duplicates.

**Wave shape (one gate re-freeze):** 171 closure (zero product bytes) → 172 product (the only byte-moving wave) → 173 pins (test-only) → 174 evidence (append-only, at the final candidate) → 175 seal + tag.
