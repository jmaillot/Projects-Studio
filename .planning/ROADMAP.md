# Roadmap: Projects Studio

## Milestones

- ✅ **v3.21 Stabilization & Debt Clearing** — Phases 145-147 (shipped 2026-12-05, tag v3.21.5)
- ✅ **v3.20 Time-Tracking MCP Tools** — Phase 144 (shipped 2026-12-04)
- ✅ **v3.19 Time Tracking — Core** — Phase 143 (shipped 2026-12-04)
- ✅ **v3.18 SSO Generic-IdP Extension** — Phases 138-142 (shipped 2026-12-03)
- ✅ **v3.17 Documentation Wiki** — Phases 134-137 (shipped 2026-12-02)
- ✅ **v3.16 OIDC Multi-Mode Token Auth** — Phases 130-133 (shipped 2026-12-01)
- ✅ **v3.15 MCP v2** — Phases 126-129 (shipped 2026-11-30)
- ✅ **v3.14 Backlog Debt Clearance** — Phases 121-125 (shipped 2026-11-30)
- ✅ **v3.13 Sweep Fix & Picker Design** — Phases 119-120 (shipped 2026-11-29)
- ✅ **v3.12 Test Stability & Polish** — Phase 118 (shipped 2026-11-29)
- ✅ **v3.11 Design-Language Sweep** — Phase 117 (shipped 2026-11-29)
- ✅ **v3.10 Housekeeping Debts** — Phase 116 (shipped 2026-11-29)
- ✅ **v3.9 Backup & Settings UI Refresh** — Phases 111-115 (shipped 2026-11-29)
- ✅ **v3.8 Governance UI Refresh** — Phases 109-110 (shipped 2026-11-29)
- ✅ **v3.7 Mappings UX & Team Mapping** — Phases 106-108 (shipped 2026-11-29)
- ✅ **v3.6 Entra ID Mappings & Restore Sources** — Phases 101-105 (shipped 2026-11-28)
- ✅ **v3.5 Backup Destinations — SMB & FTP** — Phases 96-100 (shipped 2026-11-27)
- ✅ **v3.4 UX Polish & Backup Console Refinement** — Phases 91-95 (shipped 2026-11-24)
- ✅ **v3.3 Instance Operations** — Phases 85-90 (shipped 2026-11-23)
- ✅ **v3.2 Entra Group Mapping & Governance Backlog** — Phases 80-84 (shipped 2026-11-21)
- ✅ **v3.1 Workspace Governance** — Phases 75-79 (shipped 2026-11-20)
- ✅ **v3.0 Access Control & Hardening** — Phases 65-74 (shipped 2026-11-19)
- ✅ **v2.7 Installable App (PWA)** — Phases 72-74 (shipped 2026-11-19)
- ✅ **v2.3 Consolidation & Hardening** — Phases 62-64 (shipped 2026-11-15)
- ✅ **v2.2 Notifications, Search & Delivery** — Phases 56-61 (shipped 2026-11-14)
- ✅ **v2.1 Member & Project Experience** — Phases 53-55 (shipped 2026-11-11)

## Phases

<details>
<summary>✅ v3.18 SSO Generic-IdP Extension (Phases 138-142) — SHIPPED 2026-12-03</summary>

- [x] Phase 138: Cert-mode `aud` Injection (1/1 plan) — completed 2026-12-02
- [x] Phase 139: Dual-Selector Config (`readConfig`) (1/1 plan) — completed 2026-12-02
- [x] Phase 140: Generic Flow Integration + Override Deletion (ATOMIC) (1/1 plan) — completed 2026-12-02
- [x] Phase 141: Operator Surface, Recipes & Real-IdP Ship Gate (2/2 plans) — completed 2026-12-02
- [x] Phase 142: Tech-Debt Cleanup (W1–W3) (1/1 plan) — completed 2026-12-03

Full detail: [milestones/v3.18-ROADMAP.md](milestones/v3.18-ROADMAP.md)

</details>

<details>
<summary>✅ v3.20 Time-Tracking MCP Tools (Phase 144) — SHIPPED 2026-12-04</summary>

- [x] Phase 144: Time-Tracking MCP Tools (1/1 plan) — completed 2026-12-04; release v3.21.0, CI green, +20 contract tests

Full detail: [milestones/v3.20-ROADMAP.md](milestones/v3.20-ROADMAP.md)

</details>

<details>
<summary>✅ v3.19 Time Tracking — Core (Phase 143) — SHIPPED 2026-12-04</summary>

- [x] Phase 143: Time Tracking — Core (4/4 plans) — completed 2026-12-04; UAT 10/11 clean, findings fixed in v3.20.2

Full detail: [milestones/v3.19-ROADMAP.md](milestones/v3.19-ROADMAP.md)

</details>

## Current Milestone: v3.21 Stabilization & Debt Clearing

**Goal:** Clear all standing carried debt — the wiki `switcherTarget` dedupe, the wiki's missing Playwright fence, the inert `api.oidcMode` client getter, the group-mappings CI flake, and the (already-discharged) lint-gate record — returning the project to a fully green, documented baseline.

**Constraints:** zero new runtime dependencies, zero DDL, zero pin moves (pin counts NET-ZERO); suite baseline 3371 tests / 0 fail / 32 skipped must hold or improve. Deferred by owner decision: wiki search empty state, 404 breadcrumb fix, tfa-multi-factor T2, backup-scheduler overlap, start/stop timer (SEED-261203-7kp — trigger not met). `switcherTarget` may only be deduped (wired), never deleted — it is the tested canonical form of a locked security rule.

2026-12-05: baseline triple synced to the observed Phase 147 close-out run — 3371 tests / 3339 pass / 0 fail / 32 skipped, exit 0, undisturbed `npm test` at concurrency 2 on `f326fde1` (evidence: [147-EVIDENCE.md](phases/147-ci-stabilization-green-baseline-close-out/147-EVIDENCE.md)); prior record 3368/0/32 retained in history.
2026-12-05: scope note — D-08 superseded ONLY the backup-scheduler-overlap deferral: `test/backup-scheduler.test.mjs:171` was root-caused (cross-connection SQLite WAL-visibility lag) and stabilized with a ×20 isolated proof in this phase, standing candidate [147-BACKUP-EVIDENCE.md](phases/147-ci-stabilization-green-baseline-close-out/147-BACKUP-EVIDENCE.md). The `TMPDIR=/dev/shm` env decision and the tfa-multi-factor T2 deferral remain deferred as originally recorded.

### Phase 145: Wiki Render Debt — `switcherTarget` Dedupe

**Goal:** The "missing slug → disabled switcher" rule lives in exactly one place — the tested `wiki-site.js` helper — with server.js's renderPage call site wired to it; shipped wiki behavior is byte-identical.
**Depends on:** Nothing (first phase of the milestone)
**Requirements:** WIKI-01
**Success Criteria** (what must be TRUE):
  1. server.js's renderPage call site imports and calls the `switcherTarget` helper from `src/core/wiki-site.js` — no second inline copy of the predicate remains in server.js
  2. The `wiki-site.js` helper is NOT deleted (dedupe, not removal); its unit tests pass with assertions byte-identical
  3. Public `/wiki/{en,fr}/` pages render byte-identically before/after the change (anonymous render comparison, per the v3.17 two-anonymous-renders pattern)
  4. The wiki corpus test fence (`wiki-i18n`, `wiki-phase-gate` and siblings) passes untouched — the baseline count moves only if new pins were added, never downward

**Plans:** 1/1 plans complete
- [x] 145-01-PLAN.md — Wire the canonical `switcherTarget` helper and gate on corpus-wide anonymous HTML parity.

**Research flag:** plan-time decision — adapt the call site to the helper's `/wiki/{lang}/`-prefixed contract, or retitle the contract to slug-or-null; wiki-i18n's 13 rows are the blast radius either way.

### Phase 146: Playwright Wiki Fence + OIDC Getter Cleanup

**Goal:** The wiki is fenced at the HTTP level by a new Playwright spec pinning fixed behavior (closing the WIKI-09 audit gap), and the inert `api.oidcMode` client getter is removed with zero UI or server change. The two items are file-disjoint (e2e/wiki files vs `src/core/api.js`) and ride the same phase; the fence lands after Phase 145 so it fences fixed behavior.
**Depends on:** Phase 145 (fence must assert final wiki behavior)
**Requirements:** WIKI-02, OIDC-01
**Success Criteria** (what must be TRUE):
  1. A new `e2e/wiki.spec.mjs` (existing `@playwright/test` devDep, existing `e2e/` harness pattern — no sleeps, no `networkidle`, no weakened assertions) covers: public reachability of `/wiki/*` without an account, the EN/FR switcher over real HTTP including the missing-slug disabled case, and search rendering
  2. The wiki fence passes 10× consecutive at retries=0 — it does not become the 4th CI flake
  3. `api.oidcMode` getter/state/ingest is removed from `src/core/api.js`; grep confirms no UI consumer or dangling reference; stale 137-SSO-AUDIT grep-count evidence annotated (annotate-not-rewrite)
  4. The server `/api/config` oidc field is untouched — its byte-pins and doc-contract tests pass unchanged; any server.js OIDC diff is a STOP

**Plans:** 2/2 plans complete
- [x] 146-01-PLAN.md — Trace anonymous bilingual navigation, add the wiki HTTP/browser regression cases and wire the separate zero-retry CI gate.
- [x] 146-02-PLAN.md — Remove the dead client OIDC mode handling, preserve the server contract, and verify the combined baseline.

### Phase 147: CI Stabilization & Green-Baseline Close-out

**Goal:** The group-mappings PATCH ladder flake is root-caused and stabilized (not masked), and the milestone closes on a trustworthy fully-green baseline: lint/format gates verified green with evidence, stale records annotated, and the final full-suite run doubling as the milestone close-out proof.
**Depends on:** Phases 145-146 (evidence runs need the final code state)
**Requirements:** CI-01, HYG-01
**Success Criteria** (what must be TRUE):
  1. The group-mappings PATCH ladder test is root-caused with evidence (trace/log, per the v3.12/v3.13 protocol) and stabilized via bounded waits / deterministic sequencing — no retry masking, no assertion weakening; green ×20 isolated
  2. Full-suite gate at `--test-concurrency=2`: ≥3368 tests / 0 fail / 32 skipped, on an undisturbed run — none of the documented CI flakes fires
  3. `npm run lint` exits 0 and `npx prettier --check .` is clean, with evidence captured in the phase artifact; the stale "accepted eslint errors" records in PROJECT.md/MILESTONES.md are annotated as discharged (annotate-not-rewrite)
  4. CI is green end-to-end, including docker smoke

**Plans:** 4/4 plans complete (all waves done)
**Wave 1**
- [x] 147-01-PLAN.md — Trace and stabilize the PATCH ladder while preserving guard and throttle contracts. *(root cause: wrong-child readiness; test-only owned-listen-output fix; ×20 integrated proof in 147-03 per D-09)*
- [x] 147-02-PLAN.md — Trace and stabilize the backup scheduler's manual-overlap case. *(root cause: cross-connection SQLite WAL-visibility lag — row committed but invisible to other processes until the writer checkpoints; deterministic hold/release S3 sink + server-view assertions, test-only; adapter-level finding deferred to owner decision; see 147-BACKUP-EVIDENCE.md)*

**Wave 2** *(blocked on Wave 1 completion)*
- [x] 147-03-PLAN.md — Verify the merged candidate with forty isolated outcomes and record lint/format discharge. *(×20/×20 isolated: PATCH ladder + backup overlap both 20/20 green, joint two-file run 43/43 at concurrency 2 — see 147-GATES-EVIDENCE.md; release candidate 3.21.5 staged locally; lint+prettier exit 0 at 8d077858 with dated discharge notes; CI-01/HYG-01 closed)*

**Wave 3** *(blocked on Wave 2 completion)*
- [x] 147-04-PLAN.md — Run the undisturbed suite, sync its baseline, and capture independent exact-SHA CI and Docker proof. *(close-out run 3371/0/32 exit 0; baseline 3368→3371 improved-only; approved publication — main `680cb4c7`, tag `v3.21.5`→`f326fde1`; tag CI 5/5 green incl. GHCR docker-publish + French catalogue smoke; docs-only main-tip run red on D-89 pollDb timeout flake retained un-rerun per D-10 for owner adjudication)*

**Research flag:** flake root causes are hypotheses, not proven — the throttle-clock question needs server-side verification before the fix; `/dev/shm` capacity and tmp-path assumptions verified if an env lever is considered.

## Next Milestone

**Not yet defined.** Standing candidates: wiki search empty state + 404 breadcrumb fix (deferred this milestone by owner decision), tfa-multi-factor T2 flake, backup-scheduler overlap (check v3.13 fix regression first), start/stop timer (SEED-261203-7kp — trigger NOT met: needs logged-usage evidence; do not surface early). Run `/gsd-new-milestone` when v3.21 ships.
