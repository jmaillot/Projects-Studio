---
gsd_state_version: "1.0"
milestone: v3.30
status: Awaiting next milestone
stopped_at: Milestone v3.30 complete and archived (v3.30.0 + v3.30.1 + v3.30.2 shipped); ready for /gsd-new-milestone
last_updated: "2026-12-17T22:30:56.817Z"
last_activity: 2026-12-17
last_activity_desc: Milestone v3.30 completed and archived
state_head: 9e2f8fc5e5633979adf8ec303915062d1cb349cf
progress:
  total_phases: 6
  completed_phases: 6
  total_plans: 34
  completed_plans: 34
milestone_name: SEC-06+ Medium/Low Campaign
current_phase: 190
---

# STATE.md

## Project Reference

See: .planning/PROJECT.md (updated 2026-12-17)

**Core value:** Self-hosted, zero-dependency, multi-tenant PM workspace — hand-rolled Node server (~14k lines), Vite SPA, dual-engine SQLite/PostgreSQL, backup/restore across local/S3/FTP/SMB, OIDC SSO multi-mode, bilingual wiki, MCP agent surface.

**Current focus:** Planning next milestone (`/gsd-new-milestone`)

## Current Position

Phase: Milestone v3.30 complete
Plan: —
Status: Awaiting next milestone
Last activity: 2026-12-17 — Milestone v3.30 completed and archived

## Milestone Phases

| Phase | Goal | Requirements | Status |
|-------|------|--------------|--------|
| 185 | MCP residual gates — archived-workspace freeze parity, projection redaction, session-registry caps (MED-01..03) | SEC-06 | Complete |
| 186 | Doc-PUT + merge integrity — server-derived notification attribution, guest-scope clamps, foreign file-id rejection (MED-04, LOW-01..03) | SEC-07 | Complete |
| 187 | Auth surfaces — two-stage login throttle re-key, armed-boot operator verification gate, recovery-code salting (MED-05..06, LOW-04) | SEC-08 | Complete |
| 188 | Push + email hygiene — test-route send budget, device-cap tx, IP screening, email claim lease (MED-07..08, LOW-05..08) | SEC-09 | Complete |
| 189 | Upload retention + timer gate — bounded orphan sweep + binary purge, timer project-perm tier (MED-09, LOW-09) | SEC-10 | Complete |
| 190 | Campaign close — disposition reconciliation, zero confirmed findings open, integrated gate, release v3.30.0 | Campaign close condition (zero confirmed findings open) | Complete — gap closure v3.30.1 + review round 2 v3.30.2 shipped |

## Entering Baseline (v3.28 close)

- Suite: **3654 tests / 3620 pass / 0 fail / 34 skipped, exit 0**
- Candidate: `cc871c42891c2a41a2fe0be779f5fff847f4f1d7` · skip digest `7b68e6aaba297a218d50f7e9e25c7c5eec3c3b728d6a085eb53027b36e5be00e` — `state_head` is the measured candidate
- Audit base: `projects-studio-run-1` at source `bbcac375` (`~/security-audit-skill/Projects-Studio/run-1/`) — 5 high findings closed this milestone (v3.29); the 20 medium/low confirmed findings closed in v3.30.

## Close Baseline (v3.30 close)

- Candidate: `219748a443fc0aff4d4d2524ed1fceadedf6e02d` (release-identity commit; `state_head` is the measured candidate) — gate 2026-12-17T10:51:24Z → 11:02:23Z UTC, one chained run, rc=0 (`.planning/phases/190-campaign-close/190-VERIFICATION.md`)
- Gate: `npm test` 3825 tests / 3791 pass / **fail 0** / 34 skipped, exit 0; `npm run lint` exit 0; `npm run format:check` exit 0; `npm run build` (prebuild `node scripts/i18n-scan.mjs` + `vite build`) exit 0
- Ledger: 20/20 confirmed findings `fixed` (10 audit-medium + 10 audit-low) — `.planning/v3.30-MILESTONE-AUDIT.md`; all 185–189 disposition ledgers at zero open rows
- Semgrep: `--config auto` re-sweep exit 0 (local 1.189.0 CLI, `npx semgrep` deviation recorded), 91 results / 9 errors / 541 files, triage 0 fixed / 26 accepted-risk / 65 false-positive, zero escalated — `.planning/phases/190-campaign-close/evidence/`

## Gap closure (v3.30.1)

- 2026-12-17: the verification refresh (`190-VERIFICATION.md`) returned `gaps_found` (33/36 must-haves) and `190-REVIEW.md` opened 7 findings against the premature v3.30.0 close. The v3.30.0 close baseline above stays history.
- Gap-closure plans 190-09..190-12 fixed all 7 findings red-first: CR-01 `4c58448c` (MCP get_backup_status visibility), CR-02 `b3df4f17`/`3f0fff98` (F15 pg row lock + in-tx role re-reads), WR-01 `b3df4f17`/`3f0fff98` (scoped updateDoc + deferred emit), WR-02 `dca68c3a`/`05274527`/`46d56052` (restore list/preview/download/stat per-run visibility), WR-03 `dabd83b7` (IPv6 deny-list alternate shapes), IN-01 `9c0da407` (pushTest id guard), IN-02 `513f0a8f` (legacy keptPosition visibility filter).
- Disposition ledger `190-REVIEW-DISPOSITION.md` reconciled to 0 open / 7 fixed by plan 190-13 (bookkeeping: audit addendum, REQUIREMENTS, ROADMAP, PROJECT, MILESTONES, this file).
- The gap-closure candidate re-ships as release `v3.30.1` in plan 190-14 (release/tag/publish facts appended there).
- 2026-12-17 plan 190-14: release identity synced to 3.30.1 red-first (`92389391` — RED observed: `'3.30.1' !== '3.30.0'` on the REL-01 pin, GREEN after pin + CHANGELOG edits, 2/2); one format-only prettier fix of `test/membership.test.mjs` (`1e46016d`) between gate runs. Integrated gate re-run at the final candidate `1e46016d`: `npm test` 3832 tests / 3798 pass / fail 0 / 34 skipped, exit 0; lint / format:check / build exit 0 (first run: format:check exit 1 on `test/membership.test.mjs`, fixed per the plan's format-only protocol).
- 2026-12-17 plan 190-14 publish: `main` pushed `f2a867f5..1e46016d` (24 commits); annotated tag `v3.30.1` by explicit candidate SHA (object `004b803dffcb3e53b83c78f6d61d6ba6ebbb2274`, `^{commit}` = candidate, `ls-remote` matches); tag-triggered run `50111573959` concluded `failure` via the unrelated `e2e` job while **`docker-publish` = `success`** (image `ghcr.io/jmaillot/projects-studio:v3.30.1`) — recorded verbatim in the audit's v3.30.1 Publish Record; `.planning`-only follow-up push exempt from retagging.

## Gap closure round 2 (v3.30.2)

- 2026-12-17: the fresh review round (`190-REVIEW.md`, reviewed 2026-12-17T19:28:26Z) opened 8 findings against the v3.30.1 close — CR-03, CR-04, WR-04, IN-03, IN-04, IN-05, CR-05, IN-06. Fix plans 190-15 (CR-03/CR-04/WR-04/IN-04: `8b809b31`, `4bc58588`), 190-16 (IN-03/IN-05: `aa876677`, `bb001b69`) and 190-18 (CR-05/IN-06: `37078efc`, `e933b549`) fixed all eight red-first; the disposition ledger reads 0 open / 15 fixed. `190-VERIFICATION.md` stays historical.
- 2026-12-17 plan 190-17: release identity synced to 3.30.2 red-first (release-identity commit `6e8b208c` — RED observed `'3.30.2' !== '3.30.1'` on the REL-01 pin, GREEN after pin + CHANGELOG edits, 2/2). Integrated gate at the candidate: `npm test` 3840 tests / 3806 pass / fail 0 / 34 skipped, exit 0; lint / format:check / build exit 0. `main` pushed `be422444..6e8b208c` (16 commits); annotated tag `v3.30.2` by explicit candidate SHA (object `694ab1c5f371d57868d76a769b58f92bfcfd1874`, `^{commit}` = candidate, `ls-remote` matches); tag-triggered run `50149495776` concluded `cancelled` via the cancelled `e2e` job while **`docker-publish` = `success`** (image `ghcr.io/jmaillot/projects-studio:v3.30.2`) — recorded verbatim in the audit's v3.30.2 Publish Record.

## Key Constraints (this milestone)

- **Every fix ships with a regression test that fails without the fix** — a named test pinned against the pre-fix behavior (manifest-content pin for 179, traversal-write pin for 180, gate-refusal pins for 181, sentinel-survival pin for 182).
- Milestone scope = the 5 high findings ONLY. Mediums/lows and the 8 needs-validation leads stay in backlog (SEC-06+, owner re-raises).
- Phase 181 aligns MCP gates to the REST funnel as the single source of authority — no new permission model, reuse `findVisibleProjectRef`/`canReadProject`/`requireProjectManager`/`projectPermFor`.
- Phase 182 consolidates all logo unlink sites through ONE contained resolver (defense at the resolver, not per-site patchwork).
- No new deps, no DDL unless a fix requires it, pins discipline as usual (data-a/v/r, verbs, locales ×5).

## Accumulated Context

### Decisions (entering this milestone)

- Tag rule (v3.27/171): code-bearing pushes to `main` require a release tag; `.planning`-only pushes exempt.
- Phase numbering continues from v3.28's Phase 178 → v3.29 phases are 179–182.
- Phases 181 and 182 touch disjoint surfaces (`mcp.js` vs `server.js` logo sites) — parallelizable with 179/180 if desired; 180 follows 179 on the shared archive-shape contract.
- The audit's `FINDINGS-DETAIL.md` carries per-finding remediation strategies and concrete code changes — phases reference their finding fingerprints and treat those strategies as research input, not mandate.

### Blockers

- None.

## Session Continuity

**Last session:** 2026-12-17T22:31:00Z
**Stopped at:** Milestone v3.30 complete and archived (phases 185–190 moved to milestones/v3.30-phases); v3.30.2 released and published
**Resume file:** None

- **Last action:** Milestone v3.30 archived — ROADMAP collapsed to milestone grouping, REQUIREMENTS archived, PROJECT evolved, RETROSPECTIVE updated; override_closeout recorded (phases 185–189 digests stale at close, phase 190 re-verified 15/15 at v3.30.2). Prior action — Plan 190-17 — released v3.30.2: release identity synced red-first (`6e8b208c`), integrated gate green at the candidate (3840/3806/0 fail/34 skip; lint/format:check/build exit 0), `main` pushed (16 commits), annotated tag `v3.30.2` by explicit candidate SHA (object `694ab1c5f371d57868d76a769b58f92bfcfd1874`), tag-triggered run `50149495776` with `docker-publish` = `success` (run conclusion `cancelled` via the cancelled e2e job, recorded verbatim), disposition ledger 0 open / 15 fixed, audit v3.30.2 addendum + Release & Tag Facts + Publish Record filled, ROADMAP/PROJECT/MILESTONES/REQUIREMENTS/190-VALIDATION final closure records.
- **Next action:** Run `/gsd-new-milestone` to define the next milestone (owner routing candidates: the 8 needs-validation leads NV1–NV8 in ROADMAP Backlog, or fresh feature work).
- **Full context:** `.planning/milestones/v3.30-MILESTONE-AUDIT.md` · `.planning/milestones/v3.30-phases/190-campaign-close/190-VERIFICATION.md` · `~/security-audit-skill/Projects-Studio/run-1/FINDINGS-DETAIL.md`

## Performance Metrics

| Plan | Duration | Tasks | Files |
|------|----------|-------|-------|
| *(no plans executed yet this milestone)* | | | |
| Phase 179 P01 | 10 min | 3 tasks | 3 files |
| Phase 179 P02 | 21 min | 3 tasks | 4 files |
| Phase 187 P01 | 29 min | 2 tasks | 4 files |
| Phase 187 P02 | 576min wall (incl ~6h stalled gates) | 2 tasks | 5 files |
| Phase 187 P03 | 24min | 3 tasks | 7 files |
| Phase 187 P04 (gap closure) | 31min | 4 tasks | 3 files |
| Phase 188 P01 | 10 min | 3 tasks | 11 files |
| Phase 188 P02 | 45 min | 3 tasks | 4 files |
| Phase 188 P03 | 21 min | 3 tasks | 9 files |
| Phase 189 P189-01 | 14m | 3 tasks | 5 files |
| Phase 189 P02 | 26m | 3 tasks | 7 files |
| Phase 190 P01 | 4 min | 3 tasks | 3 files |
| Phase 190 P02 | 28 min | 2 tasks | 2 files |
| Phase 190 P03 | 25m | 3 tasks | 9 files |
| Phase 190 P04 | 24m | 3 tasks | 8 files |
| Phase 190 P05 | 19 min | 2 tasks | 9 files |
| Phase 190 P06 | ~18 min | 2 tasks | 4 files |
| Phase 190 P07 | ~25 min | 2 tasks | 6 files |
| Phase 190 P08 | 18min | 2 tasks | 5 files |

## Decisions

- [Phase 179]: tablesForScope instance branch returns the frozen TABLES array by reference (identity-pinned in test) so the DR path is provably unchanged
- [Phase 179]: CREDENTIAL_TABLES lives test-side only - the writer never grows a second classification list (single allow-list doctrine, export/restore.js:47-51)
- [Phase 179]: Old-contract assertions re-pinned in the same plan/commit as the fix (project 22-table pin, three skip-report sites) so the suite is green at every commit
- [Phase 179]: Pre-fix-shape tolerance pinned test-side: a re-widened 22-table workspace archive restores through the untouched reader (export/restore.js zero-diff), operational rows reported from the manifest, never inserted — SC3 - archives published before the fix are immutable and cannot be re-minted; tolerance must be exercised, never a reader-side branch
- [Phase 179]: Tier boundary documented canonical-first (DEPLOY.md §9 → EN → FR wiki); pre-change scoped archives stated as credential-bearing and immutable by design — no remediation claim — T-179-07/T-179-09: the docs are the only place an operator learns what a scoped archive contains; over-claiming remediation would be false
- [Phase 179]: SC4 recorded as a one-time manual red-then-green replay against 5d6a92a6^ (pre exit 1, post 21/21/0, backup.js restored byte-identically) — never a CI step; the verbatim 3.29.0 CHANGELOG bullet is queued in 179-02-SUMMARY.md for the milestone close — T-179-10/T-179-11: falsifiability requires mutating a tracked production file mid-run; the CHANGELOG is mechanically pinned by release-identity
- [Phase 187]: MED-05 stage-2 account budget is 10 (not plan's 5) to preserve the D-68/D-03 pinned one-budget-of-10 password-step contract; from one IP the effective limit is unchanged, distributed floods now drain one account budget
- [Phase 187]: Login throttle key vocabulary is now login-ip|<ip> (pre-lookup) + login-acct|<user.id> (pre-verifyPassword); both cleared on completed logins, neither touched by the 2FA-challenge branch (D-68); completed-2FA clear at ~server.js:9712 wipes both stages
- [Phase 187]: MED-06 gate keys on oidc_identities row presence (A1 verified-at-link-time); stamp by row id; refusals fail-closed citing D-114
- [Phase 187]: Test harness seeds a verified fixture operator (seedOperator opt-out) instead of weakening the D-03 gate
- [Phase 187]: LOW-04: recovery codes salt-scrypt under the password scrypt$ family (N=16384/8/1, dkLen 32); verify honors stored params; D-06 legacy sha256 rows verify until their consuming burn (re-salt by construction, no sweep)
- [Phase 188]: CR-01 closure: resolveEndpointSafe runs AFTER pushSubscriptionWorkspace on both push routes (POST: only when !existing, IN-03) — non-member uniform 404, no DNS oracle
- [Phase 188]: WR-02: PUSH_TEST_DNS_MAP is test-only — honored only under PUSH_TEST_DNS_MODE=1, boot hard-fails otherwise; the fake map is fail-closed (unmapped/malformed deny, trailing-dot normalizes, no public fallback)
- [Phase 188]: WR-07: deniedIp normalizes IPv4-mapped IPv6 (dotted/hex/uncompressed; unparsable tail fails closed) and denies CGNAT 100.64/10, 6to4 2002::/16, site-local fec0::/10
- [Phase 188]: WR-05: device-cap count+insert is one db.tx (pg user-row for update, SQLite mutex); WR-03: email lease stamps at claim time unless a test now is injected; WR-04: malformed-ctx dead write attempt-guarded; WR-06: enablePush unsubscribes on refusal
- [Phase 189]: MED-09: retention logic extracted to root module file-retention.mjs (tz.js/pass-token.mjs pattern) so tests import without booting server.js
- [Phase 189]: MED-09: orphan sweep is fail-closed — corrupt workspace doc aborts with zero removals + logWarn (unknown references, not no references)
- [Phase 189]: MED-09: delete-route purge matches exact uploadTag via tagged-upload regex only — never uploadOwnedBy (legacy allowance would delete foreign binaries)
- [Phase 189]: MED-09: fixed 24h grace ORPHAN_GRACE_MS, no env knob; warn callbacks carry basename + errno only
- [Phase 189]: D-04/D-05 timer gates sit after the archived refusal and enforce the PUT funnel's single permission ladder (canSeeProject + projectPermFor >= 'Can edit') on the stored doc project with live team ids
- [Phase 189]: Both timer gates fail CLOSED on a missing stored project with an explicit !project term — canSeeProject(undefined) returns true, so the predicates alone would fail open
- [Phase 189]: timerWriteStopEntry's D-05 gate returns { change: null } (refuse the ENTRY, never the CLOSE) — a throw would roll back the already-issued 'stopped' flip and strand the timer open (172-09 CR-02 dead end)
- [Phase 189]: err.projectPermDenied reuses the existing projectPermDenied code identifier (no new code); the x5 catalogue entries shipped in the same commit as the route emission
- [Phase 189]: 189-02 was the assigned owner of the wave merge gate: full npm test 3809/3775/0-fail/34-skip + format:check green after formatting exactly the 6 touched files
- [Phase 190]: Ledger mapping note doctrine: audit severity (MED-08 low, LOW-04 medium, F15 medium, F17 low) lives in the 20-row ledger + mapping notes only — requirement IDs never renumbered
- [Phase 190]: F15/F17 ledger rows stay open targeting plans 190-02/190-03; campaign close traceability row flips only in plan 190-07
- [Phase 190]: v3.30 severity accounting corrected to 10 medium + 10 low (audit-severity correction, not audit-evidence change)
- [Phase 190]: F15 race delivery: single-write pipelined raw-socket pair (pipePair) — separate-socket Promise.all serializes handlers in separate macrotasks on SQLite (measured 200/409 pre-fix); pipelined pair reproduces 200/200 + zero owners deterministically
- [Phase 190]: F15 PATCH×PATCH behavioral race is unobservable over HTTP (bodied pipelined dispatch deferred until previous body stream consumed; measured 200/403 x10 pre-fix) — covered by behavioral invariant pin + red-first static in-tx contract cell
- [Phase 190]: F15 keyed refusals throw inside db.tx and map outside (lastOwnerLeaves/needOwner unchanged), mirroring the WR-02 pushDeviceLimit precedent; pre-tx ownerCount sites at server.js:8552/8637 flagged out-of-scope for backlog
- [Phase 190]: F17: one shared fail-closed per-run backup visibility predicate (src/core/backup-visibility.js) with explicit per-surface instanceTier posture ('admin' history metadata / 'operator' gated surfaces)
- [Phase 190]: F17: verify surfaces refuse invisibly BEFORE any checksum write, joining the missing-filename guard (keyed restoreArchiveMissing / toolError, no existence oracle)
- [Phase 190]: 188 WR-02 behavioral race unobservable over HTTP on SQLite (bodied pipelined dispatch waits for the previous body stream; measured 200/200 pre-fix) — red-first static in-tx contract cell + behavioral invariant pins per the F15 membership precedent
- [Phase 190]: 188 WR-03 deniedIp is now numeric fail-closed (net.isIP, v6 hextet expander, embedded IPv4 extraction for ::/96 + ::ffff:0:0/96 + 64:ff9b::/96); textual IPv6 prefix regex removed
- [Phase 190]: 188 WR-01: enablePush unsubscribes only on the definitive 409 pushDeviceLimit; transient 0/429/5xx and 409 pushEndpointOwned keep the local subscription
- [Phase 190]: 190-05 flipped 185/186/187 VALIDATION to validated against live evidence (89 targeted tests exit 0, cells grep-verified) and closed all 185-189 disposition ledgers to zero-open with cited fixes + rationale-backed deferrals
- [Phase 190]: 190-05 finalized F15 (8d9d3144/ff0b2466) and F17 (d3ce327b/57e24c0e/8b9b3555) rows in the 20-row ledger as fixed with real cell names read from the test files; Campaign close traceability row stays Not started for 190-07
- [Phase 190]: 190-06 semgrep re-sweep ran once with the local 1.189.0 binary (npx semgrep exits 1 — deviation recorded verbatim); 91 results triaged 0 fixed / 26 accepted-risk / 65 false-positive, zero findings on touched surfaces, taint-rule timeouts on server.js/actions.js disclosed as coverage caveat, not escalated
- [Phase 190]: 190-07 release identity red-first: suite green at 3.29.14 -> npm version 3.30.0 -> observed RED (pin+heading stale) -> pin+CHANGELOG fix -> green; release commit 219748a4 is the measured D-06 candidate
- [Phase 190]: 190-07 integrated gate ran once at 219748a4 (npm test 3825/3791/fail 0/34 skip; lint/format:check/build exit 0, rc=0); counts recorded verbatim in 190-VERIFICATION.md ## Integrated Gate for 190-08 to copy
- [Phase 190]: 190-07 CHANGELOG: ## [3.29.15] phase-189 backfill placed above untouched ## [3.29.14] stating phase 189 shipped untagged; no 3.29.5/3.29.6 fabricated; Full-detail links limited to the three .planning files existing at the release commit
- [Phase 190]: close bookkeeping — the 20-row ledger is 10 audit-medium + 10 audit-low with stable IDs (audit severity lives in the ledger mapping note, never a renumber) and the close condition counts the 20 confirmed audit findings
- [Phase 190]: F15 in-transaction last-owner guard (leave/DELETE/PATCH count owners inside db.tx, keyed refusals mapped outside) and F17 shared fail-closed per-run backup visibility predicate fixed red-first
- [Phase 190]: 186 review warnings dispositioned deferred with per-row rationale; all 185–189 disposition ledgers closed to zero open rows
- [Phase 190]: semgrep `--config auto` re-sweep ran once with the local 1.189.0 CLI (`npx semgrep` deviation recorded verbatim); 91 results triaged 0 fixed / 26 accepted-risk / 65 false-positive, zero escalated
- [Phase 190]: release sequence locked — release-identity commit (candidate 219748a4) → single D-06 gate at the candidate → `.planning`-only seal commit → push main → explicit-SHA annotated tag `v3.30.0` → docker-publish confirmation
- [Phase 190, 2026-12-17]: 190-VERIFICATION gaps_found (33/36) superseded the premature v3.30.0 close — the gap-closure wave 190-09..190-14 re-ships the fix surface as v3.30.1; the v3.30.0 tag/history stays on record untouched
- [Phase 190, 2026-12-17]: the 7 190-REVIEW findings (CR-01, CR-02, WR-01..03, IN-01..02) are fixed red-first by plans 190-09..190-12; the disposition ledger is at 0 open / 7 fixed with each Source cell citing the fixing plan, real short SHA, test file and exact regression cell
- [Phase 190, 2026-12-17]: v3.30.1 release sequence executed and observed — release-identity candidate (`92389391`, 3.30.1 across package/lock/pin/CHANGELOG, RED-first) → format-only prettier fix (`1e46016d`) → integrated gate green at the candidate (3832/3798/fail 0/34 skip, lint+format:check+build exit 0) → push main (`f2a867f5..1e46016d`, 24 commits) → annotated tag `v3.30.1` by explicit candidate SHA (object `004b803dffcb3e53b83c78f6d61d6ba6ebbb2274`, `^{commit}` = candidate, ls-remote match) → docker-publish confirmed via `gh run view` on tag-triggered run `50111573959` (docker-publish `success`, run conclusion `failure` via unrelated e2e — recorded verbatim)
- [Phase 190, 2026-12-17]: v3.30.2 release sequence executed and observed — release-identity candidate (`6e8b208c`, 3.30.2 across package/lock/pin/CHANGELOG, RED-first) → integrated gate green at the candidate (3840/3806/fail 0/34 skip, lint+format:check+build exit 0) → push main (`be422444..6e8b208c`, 16 commits) → annotated tag `v3.30.2` by explicit candidate SHA (object `694ab1c5f371d57868d76a769b58f92bfcfd1874`, `^{commit}` = candidate, ls-remote match) → docker-publish confirmed via `gh run view` on tag-triggered run `50149495776` (docker-publish `success`, run conclusion `cancelled` via the cancelled e2e job — recorded verbatim); `.planning`-only closure-record push exempt from retagging

## Deferred Items

Items acknowledged and deferred at prior milestone closes, still suppressed at the v3.30 close (0 newly acknowledged this close):

| Category | Items | Status | Milestone |
|----------|-------|--------|-----------|
| debug_sessions | 5 | acknowledged (prior close) | carried forward |
| uat_gaps | 6 | acknowledged (prior close) | carried forward |
| deferred_items | 40 | acknowledged (prior close) | carried forward |
| **Total** | **51** | carried forward | — |

## Operator Next Steps

- Start the next milestone with /gsd-new-milestone
