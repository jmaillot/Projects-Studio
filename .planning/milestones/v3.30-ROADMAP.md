# Roadmap: Projects-Studio

## Milestones

- ✅ **v3.30 SEC-06+ Medium/Low Campaign** (started 2026-12-15, shipped 2026-12-16, releases v3.30.0 + v3.30.1 + v3.30.2) — close the remaining 20 confirmed findings of security audit `projects-studio-run-1` (source `bbcac375`): 10 medium + 10 low across 5 surfaces, each with a regression test that fails without the fix (audit-severity correction vs the campaign labels: F15 + LOW-04 are audit-medium, MED-08 + F17 are audit-low — see the 20-row ledger in `.planning/v3.30-MILESTONE-AUDIT.md`). 6 phases (185–190), 24 plans at v3.30.0 + 6 gap-closure plans 190-09..190-14 + 4 post-v3.30.1 review plans 190-15..190-18 (34 plans total; gap closure v3.30.1 shipped 2026-12-17 — 190-VERIFICATION returned gaps_found 33/36 and 190-REVIEW raised 7 findings, all fixed by 190-09..190-12; review round 2 v3.30.2 shipped 2026-12-17 — 190-REVIEW raised 8 findings CR-03, CR-04, WR-04, IN-03..06, all fixed by 190-15, 190-16, 190-18). **Ledger:** [.planning/v3.30-MILESTONE-AUDIT.md](.planning/v3.30-MILESTONE-AUDIT.md)

- ✅ **v3.29 Security High Fixes** (shipped 2026-12-15) — fix every confirmed finding of security audit `projects-studio-run-1` (source `bbcac375`): the 5 high findings plus all audit/review residuals, each with a regression test that fails without the fix. 6 phases (179–184), 9 plans, releases `v3.29.3` + `v3.29.4`. **Details:** [milestones/v3.29-ROADMAP.md](milestones/v3.29-ROADMAP.md)

- ✅ **v3.28 Zero Open** (shipped 2026-12-13) — close without exception every remaining open or poorly-sealed point; `audit-open` structurally empty at close. 3 phases, 14 plans, release `v3.28.0`. **Details:** [milestones/v3.28-ROADMAP.md](milestones/v3.28-ROADMAP.md)

- ✅ **v3.27 Everything Carried** (shipped 2026-12-12) — carried workstreams discharged, timer shipped, FLK-03/D89-01 dispositions, gate re-freeze. Release `v3.27.0`. **Details:** [milestones/v3.27-ROADMAP.md](milestones/v3.27-ROADMAP.md)

## Phases

- [x] **Phase 185: MCP Residual Gates** — archived-workspace gate parity, raw-doc projection redaction, session-registry document retention + caps (MED-01..03) (completed 2026-12-15)
- [x] **Phase 186: Doc-PUT + Merge Integrity** — notif attribution forgery, allowInviteGuests/guest-scope bypasses, foreign file-id merge (MED-04 + LOW-01..03) (completed 2026-12-15)
- [x] **Phase 187: Auth Surfaces** — login throttle keying + scrypt DoS amplification, armed-boot operator verification gate, recovery-code salting (MED-05..06 + LOW-04)
- [x] **Phase 188: Push + Email Hygiene** — test-route held-send cap, sender-spoof, status oracle, unbounded await, endpoint IP screening, stale email claim (MED-07..08 + LOW-05..08) (completed 2026-12-16)
- [x] **Phase 189: Upload Retention + Timer Gate** — bounded file retention, timer route project-perm tier (MED-09 + LOW-09) (completed 2026-12-16)
- [x] **Phase 190: Campaign Close** — integrated gate, disposition reconciliation, zero confirmed findings left, release

## Plans

- Phase 185: MCP Residual Gates
  - [x] 185-01-PLAN.md — Archived-workspace gate (MED-01), projection redaction (MED-02), slim authenticate select (MED-03 slim)
  - [x] 185-02-PLAN.md — Per-key session cap + per-user API-key cap + locales (MED-03), docs MCP + EN/FR wiki lockstep
- Phase 186: Doc-PUT + Merge Integrity
  - [x] 186-01-PLAN.md — Server-derived notification attribution in mergeClientDoc (MED-04), fixture reworks, VALIDATION test infra
  - [x] 186-02-PLAN.md — allowInviteGuests admin clamp (LOW-01), transition-scoped guest-scope invariant (LOW-02)
  - [x] 186-03-PLAN.md — Upload workspace-tag binding, merge/serve/unlink ownership gates + locales (LOW-03)
  - [x] 186-04-PLAN.md — EN/FR wiki lockstep (members-roles, notifications-inbox) + phase gate
  - [x] 186-05-PLAN.md — Gap closure (LOW-02): fixed-point guest-scope re-validation + subtree-preserving project restore (CR-01/CR-02)
- Phase 187: Auth Surfaces
  - [x] 187-01-PLAN.md — Two-stage login throttle keyed on resolved account + IP budget (MED-05)
  - [x] 187-02-PLAN.md — Armed-boot operator verification gate (MED-06)
  - [x] 187-03-PLAN.md — Salted recovery codes + phase gate (LOW-04, SEC-08)
- Phase 188: Push + Email Hygiene
  - [x] 188-01-PLAN.md — Push test-route budget, device cap, send deadline, uniform /test response, detached fan-out, resolved-IP screening, MED-08 pin tests (MED-07, MED-08, LOW-05, LOW-06, LOW-07)
  - [x] 188-02-PLAN.md — Email claim lease + schema/migration + phase gate (LOW-08, SEC-09)
  - [x] 188-03-PLAN.md — Gap closure: screening after workspace gate (CR-01 / LOW-05), IPv4-mapped/CGNAT deny-list + gated fail-closed fake-DNS seam (WR-07, WR-02 / LOW-07), review-warning sweep

## Phase Details

### Phase 185: MCP Residual Gates

**Goal**: The MCP agent surface enforces the remaining REST-parity gates: an archived workspace freezes MCP bearer-key read/write exactly as the REST funnel freezes the same member (`mcp.js:authenticate.archived-workspace-gate-missing`, MED-01); `list_activity`, `list_notifications`, `list_labels` stop disclosing hidden-private-project rows by running the same `redactDoc` redaction the browser read path applies (`mcp.js:list_activity.raw-doc-projections-skip-redactdoc`, MED-02); and the session registry stops retaining full workspace-document copies per `initialize`, gaining a session/API-key cap for a bounded memory posture (`mcp.js:sessions.initialize-keeps-workspace-document`, MED-03).
**Depends on**: Phase 181 (MCP gate alignment — prior parity work on the same surface)
**Requirements**: MED-01, MED-02, MED-03 (SEC-06)
**Success Criteria**: 1. A bearer key for a member of an archived workspace gets the same freeze behavior on MCP reads/writes as the REST funnel (MED-01). 2. Hidden-private-project rows are absent or redacted from `list_activity` / `list_notifications` / `list_labels` projections — redactDoc parity with the browser read path (MED-02). 3. The session registry no longer retains full workspace-document copies per initialize, and a session/API-key cap bounds registry growth (MED-03). 4. Named regression tests fail pre-fix and pass post-fix for each finding.
**Plans**: 2/2 plans complete — 185-01 (MED-01 + MED-02 + slim select), 185-02 (session/key caps + docs)

### Phase 186: Doc-PUT + Merge Integrity

**Goal**: Client doc-PUTs and `mergeClientDoc` cannot forge notification attribution (server-derived sender/origin, MED-04), cannot flip `allowInviteGuests` to bypass the lead gate (LOW-01), cannot widen a guest's scope through a doc-PUT merge (LOW-02), and `data.files` merges reject foreign file ids so uploads stay owned by their uploader's workspace (LOW-03).
**Depends on**: Nothing (independent surface)
**Requirements**: MED-04, LOW-01, LOW-02, LOW-03 (SEC-07)
**Success Criteria**: 1. Sender/origin fields on notifications produced via doc-PUT are server-derived; client-supplied values cannot forge attribution (MED-04). 2. A doc-PUT cannot flip `allowInviteGuests` past the lead gate (LOW-01). 3. A guest cannot widen its scope through a doc-PUT merge (LOW-02). 4. `data.files` merge rejects file ids belonging to another workspace/uploader (LOW-03). 5. Named regression tests fail pre-fix, pass post-fix, for each finding.
**Plans**: 5/5 plans complete — 186-01 (MED-04 notif attribution), 186-02 (LOW-01 + LOW-02), 186-03 (LOW-03), 186-04 (EN/FR wiki lockstep + phase gate), 186-05 (gap closure: LOW-02 fixed-point scope re-validation + subtree-preserving restore)

### Phase 187: Auth Surfaces

**Goal**: Login throttling keys on the resolved account rather than the attacker-chosen email string, and scrypt work does not amplify the unauthenticated DoS surface (MED-05); the armed-boot operator stamp refuses an unverified ADMIN_EMAIL address — verification precedes promotion (MED-06); recovery codes are stored salted (per-code salt or modern KDF) instead of bare 32-bit-entropy unsalted sha256 (LOW-04).
**Depends on**: Nothing (independent surface)
**Requirements**: MED-05, MED-06, LOW-04 (SEC-08)
**Success Criteria**: 1. Throttle counters bind to the resolved account, not the supplied email string (MED-05). 2. Unauthenticated login attempts no longer amplify DoS through scrypt work beyond the intended cost (MED-05). 3. Armed-boot promotion of ADMIN_EMAIL requires a verified address (MED-06). 4. Recovery codes verify against salted storage; legacy unsalted hashes are migrated or invalidated (LOW-04). 5. Named regression tests fail pre-fix, pass post-fix, for each finding.

### Phase 188: Push + Email Hygiene

**Goal**: The push test route cannot trigger an unbounded held-send fan-out (MED-07); notification sender identity is server-derived so a member cannot spoof another actor as notif sender (MED-08); push status is not observable via row-deletion races (LOW-05); fan-out is not awaited unboundedly inside the request response (LOW-06); `pushEndpointOk` screens the resolved endpoint IP against loopback/private networks (LOW-07); and stale queued-email claims cannot steal a row being retried by another worker (LOW-08).
**Depends on**: Nothing (independent surface)
**Requirements**: MED-07, MED-08, LOW-05, LOW-06, LOW-07, LOW-08 (SEC-09)
**Success Criteria**: 1. Push test route held-send fan-out is capped or hold-release disciplined (MED-07). 2. Notif sender identity cannot be spoofed by a member (MED-08). 3. No existence/status oracle via row-deletion races (LOW-05). 4. Fan-out is bounded or fire-and-forget with error capture, not unbounded await in the response (LOW-06). 5. `pushEndpointOk` rejects loopback/private-network resolved endpoints (LOW-07). 6. Stale queued-email claims use bounded claim semantics (LOW-08). 7. Named regression tests fail pre-fix, pass post-fix, for each finding.
**Plans**: 3/3 executed (incl. gap closure) — 188-01 (push surface: MED-07, MED-08, LOW-05, LOW-06, LOW-07), 188-02 (LOW-08 email claim lease + schema/migration + phase gate), 188-03 (gap closure: CR-01 route ordering / LOW-05 no-oracle, WR-07 + WR-02 LOW-07 screening hardening, review-warning sweep)

### Phase 189: Upload Retention + Timer Gate

**Goal**: Uploaded files gain bounded retention — orphan/temp files expire while live references never expire (MED-09) — and the timer start route enforces the same `projectPermFor` tier the REST funnel enforces (LOW-09).
**Depends on**: Nothing (independent surface)
**Requirements**: MED-09, LOW-09 (SEC-10)
**Success Criteria**: 1. Orphan/temp uploaded files expire under bounded retention; every live reference survives indefinitely (MED-09). 2. The timer start route enforces the REST funnel's `projectPermFor` tier (LOW-09). 3. Named regression tests fail pre-fix, pass post-fix, for each finding.
**Plans:** 2/2 plans complete
**Wave 1**
- [x] 189-01-PLAN.md — MED-09 upload retention: `file-retention.mjs` orphan sweep + boot/unref'd 24h interval + post-commit tag-matched purge on both workspace-delete routes

**Wave 2** *(blocked on Wave 1 completion)*
- [x] 189-02-PLAN.md — LOW-09 timer permission gate: `timerStart` fail-closed `canSeeProject` + `projectPermFor` >= `'Can edit'` with 403 `projectPermDenied`, `timerWriteStopEntry` close-with-no-entry gate, `err.projectPermDenied` ×5 catalogues

### Phase 190: Campaign Close

**Goal**: Integrated gate over the whole v3.30 campaign — disposition reconciliation across phases 185–189, zero confirmed findings left open, milestone audit, and release.
**Depends on**: Phases 185–189
**Requirements**: Campaign close condition (zero confirmed findings open)
**Success Criteria**: 1. Every finding MED-01..09 and LOW-01..09 is fixed or skipped-with-rationale at info level only. 2. Semgrep re-sweep clean on the touched surfaces. 3. Full test suite green with the campaign's regression tests included. 4. Milestone audit + release tagged and published.

**Plans**: 18/18 plans complete (8 initial + 6 gap-closure v3.30.1 + 4 gap-closure v3.30.2)

**Wave 1**
- [x] 190-01-PLAN.md — 20-row disposition ledger + in-place bookkeeping reconciliation (ROADMAP/REQUIREMENTS/audit scaffold)
- [x] 190-02-PLAN.md — F15 red-first in-transaction last-owner guards (leave, DELETE, PATCH demotion)

**Wave 2** *(blocked on Wave 1 completion)*
- [x] 190-03-PLAN.md — F17 red-first shared fail-closed backup visibility predicate across REST and MCP readers

**Wave 3** *(blocked on Wave 2 completion)*
- [x] 190-04-PLAN.md — 188 WR-01/02/03 fixes + D-08 push pending-state UI (red-first)

**Wave 4** *(blocked on Wave 3 completion)*
- [x] 190-05-PLAN.md — flip 185/186/187 VALIDATION to validated; reconcile 185–189 disposition ledgers and finalize F15/F17 audit rows
- [x] 190-06-PLAN.md — whole-repo semgrep `--config auto` re-sweep evidence + per-result triage

**Wave 5** *(blocked on Wave 4 completion)*
- [x] 190-07-PLAN.md — release 3.30.0 surfaces + CHANGELOG backfill; single integrated gate; `190-VERIFICATION.md` + Campaign close row

**Wave 6** *(blocked on Wave 5 completion)*
- [x] 190-08-PLAN.md — milestone audit fill + PROJECT/STATE/MILESTONES/ROADMAP bookkeeping; seal commit, push, tag `v3.30.0`, confirm docker-publish

**Gap-closure waves (v3.30.1 — supersedes the premature v3.30.0 close)**

`190-VERIFICATION.md` returned `gaps_found` 33/36 and `190-REVIEW.md` raised 7 findings; the v3.30.0 close statement above is superseded by this wave and the fix surface re-ships as release v3.30.1.

**Gap-closure Wave 1**
- [x] 190-09-PLAN.md — CR-02 + WR-01: F15 pg row lock, in-tx role re-reads, scoped updateDoc + deferred emit
- [x] 190-10-PLAN.md — WR-03 + IN-01: IPv6 deny-list alternate shapes; pushTest id guard

**Gap-closure Wave 2** *(blocked on Wave 1)*
- [x] 190-11-PLAN.md — CR-01 + IN-02: MCP get_backup_status visibility; legacy task-history keptPosition visibility filter

**Gap-closure Wave 3** *(blocked on Wave 2)*
- [x] 190-12-PLAN.md — WR-02: restore list/preview/download/stat per-run visibility + red-first cells

**Gap-closure Wave 4** *(blocked on Wave 3)*
- [x] 190-13-PLAN.md — reconcile disposition ledger, audit, REQUIREMENTS, STATE, ROADMAP, PROJECT, MILESTONES

**Gap-closure Wave 5** *(blocked on Wave 4)*
- [x] 190-14-PLAN.md — release v3.30.1 (version sync, REL-01 pin, CHANGELOG, integrated gate, explicit-SHA tag, docker-publish confirm, publish record)

**Release**: v3.30.1 (phase-190 gap closure) pushed and published — docker-publish conclusion copied from the audit's v3.30.1 Publish Record; v3.30.0 remains on record.

**Gap-closure waves (v3.30.2 — review round 2)**

`190-REVIEW.md` round 2 raised 8 findings (CR-03, CR-04, WR-04, IN-03, IN-04, IN-05, CR-05, IN-06) against the v3.30.1 close; all eight are fixed red-first by plans 190-15, 190-16 and 190-18 and shipped as release v3.30.2.

**Gap-closure Wave 1**
- [x] 190-15-PLAN.md — CR-03 + CR-04 + WR-04 + IN-04: member-route authority repairs + behavioral/static cells

**Gap-closure Wave 2** *(blocked on Wave 1)*
- [x] 190-16-PLAN.md — IN-03 + IN-05: tx-scope threading + restore-run visibility residuals

**Gap-closure Wave 3** *(blocked on Wave 2)*
- [x] 190-18-PLAN.md — CR-05 + IN-06: own-run restore visibility + SSO group-sync tx-scope residuals

**Gap-closure Wave 4** *(blocked on Wave 3)*
- [x] 190-17-PLAN.md — release v3.30.2 (version sync, REL-01 pin, CHANGELOG, integrated gate, explicit-SHA tag, docker-publish confirm, closure records)

**Release**: v3.30.2 (post-v3.30.1 review round 2) pushed and published — docker-publish conclusion copied from the audit's v3.30.2 Publish Record; v3.30.1 and v3.30.0 remain on record.

## Backlog

- **Needs-validation leads**: the 8 deployment-sensitive leads (XFF throttle key, oidcStart redirect_uri, pgTx semantics, revision-guard atomicity, buildGateRow, trust-proxy compose, member-color style, webhook claim overlap) — parked pending owner deployment observations.
