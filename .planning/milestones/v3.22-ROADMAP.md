# Roadmap: Projects Studio

## Milestones

- 🚧 **v3.22 Wiki UX Gaps & Flake Chase** — Phases 148-153 (in progress, started 2026-12-05)
- 🚧 **v3.22 Wiki UX Gaps & Flake Chase** — Phases 148-153 (in progress, started 2026-12-05)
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

<details>
<summary>✅ v3.21 Stabilization & Debt Clearing (Phases 145-147) — SHIPPED 2026-12-05</summary>

- [x] Phase 145: Wiki Render Debt — `switcherTarget` Dedupe (1/1 plan) — completed 2026-12-05; 66/66 corpus parity, WR-01/WR-02 hardening
- [x] Phase 146: Playwright Wiki Fence + OIDC Getter Cleanup (2/2 plans) — completed 2026-12-05; 10× fence at retries=0, CI wiki-fence job, inert getter removed
- [x] Phase 147: CI Stabilization & Green-Baseline Close-out (4/4 plans) — completed 2026-12-05; both flakes root-caused ×20 proofs, lint discharge, baseline 3371/0/32, release v3.21.5

Full detail: [milestones/v3.21-ROADMAP.md](milestones/v3.21-ROADMAP.md)

</details>

## Current Milestone: v3.22 Wiki UX Gaps & Flake Chase

**Goal:** Close the two deferred wiki UX gaps, stabilize the two remaining known flake families (tfa-multi-factor T2, D-89 restore-instance pollDb), and resolve the WAL-visibility adapter finding on evidence — on top of the green 3371/0/32 baseline v3.21 established.

**Constraints:** zero new runtime dependencies, zero DDL, zero pin moves; suite baseline 3371 tests / 3339 pass / 0 fail / 32 skipped must hold or improve; wiki corpus byte-parity fence stays green (only the two localized 404 breadcrumbs may change HTTP bodies); flake work follows the v3.12/v3.13 root-cause-not-mask protocol (no retry masking, no assertion weakening, no timeout extension as a "fix"); the D-89 diagnosis and the WAL adapter remedy stay separate unless controlled tracing connects them.

### Phase Checklist

- [ ] **Phase 148: Wiki UX — Search Empty State & 404 Breadcrumb** (WUX-01, WUX-02)
- [ ] **Phase 149: T2 Deterministic Replay Stabilization** (FLK-01)
- [ ] **Phase 150: D-89 Diagnosis on the Unchanged Storage Baseline** (FLK-02 — diagnostic half)
- [ ] **Phase 151: WAL-Visibility Reproduction or Refutation** (STO-01)
- [x] **Phase 152: Evidence-Backed Remediation (Conditional)** (FLK-02 — fix half, STO-02)
- [x] **Phase 153: Close-Out Gate & Release Publication** (integration, no new requirements) (completed 2026-12-06)

### Phase 148: Wiki UX — Search Empty State & 404 Breadcrumb

**Goal**: A wiki user who searches for something that doesn't exist gets honest, localized, accessible feedback instead of silence; a user who hits a 404 gets a usable same-language breadcrumb back home.
**Depends on**: Nothing (first phase — parallel-safe with 149/150/151; disjoint file sets)
**Requirements**: WUX-01, WUX-02
**Success Criteria** (what must be TRUE):
  1. A zero-hit search in EN and FR renders a polite live-region empty state naming the query with an actionable recovery path (browse all pages), focus stays in the searchbox, and idle/pending/error states are never mistaken for misses; hit → miss → hit and clear/dismiss invalidate stale async results
  2. A real HTTP 404 wiki page renders a breadcrumb whose home link is a named same-language anchor (Home / Accueil) — never an empty anchor — followed by the non-link current page
  3. All 64 successful wiki page bodies remain byte-identical (66-route corpus comparison shows exactly two audited 404-breadcrumb deltas); HTTP 404 status, indexing, ranking and SPA localization are unchanged
     - Sanctioned third delta (recorded 2026-12-05, per plan-checker W1): the Phase 148 shell adds `aria-live="polite"` to `#wiki-search-results` (D-09), an attribute-only delta on every rendered page body — attribute-only and corpus-invariant-substring-safe (research Q1), so the corpus comparison shows 66 one-attribute deltas (shell attribute) + the two audited 404 breadcrumb/body deltas. Byte-content identity is preserved. The Phase 153 gate must read this carve-out rather than false-failing on the attribute drift.
  4. The existing Playwright wiki fence (extended for both locales, real 404 + recovery navigation, settled/stale search) passes 10× consecutive at retries=0

**Plans**: 2/2 plans executed

Plans:
- [x] 148-01-PLAN.md — WUX-01: search empty state + error state + aria-live + stale-async guard (client, CSS, shell attribute, unit fence)
- [x] 148-02-PLAN.md — WUX-02: named 404 breadcrumb + escaped slug body copy, D-12/D-13 fences (server, unit pins, e2e)

**UI hint**: yes

### Phase 149: T2 Deterministic Replay Stabilization

**Goal**: The tfa-multi-factor T2 flake is dead because the replay proof is deterministic — the exact code T1 accepted is replayed while provably still within the verifier window, so the existing replay rejection is proven, never expiry-green.
**Depends on**: Nothing (parallel-safe with 148/150/151 — test file disjoint from wiki and storage work)
**Requirements**: FLK-01
**Success Criteria** (what must be TRUE):
  1. The T2 case replays the exact TOTP code accepted by T1 through a fresh normal challenge, with server-side clock control reaching the owned verifier process proving the code is still within the window at rejection time
  2. The existing replay rejection fires (400 / invalidTfaCode) and a controlled adjacent-step contrast distinguishes replay-of-a-consumed-valid-code from recomputation/genuine-fresh-code coverage
  3. The named case passes 20/20 at retries=0 in isolation and stays green under representative suite concurrency — no retry masking, no assertion weakening, no production clock override

**Plans**: 1/1 plans executed

Plans:
- [x] 149-01-PLAN.md — Deterministic T2 capture-then-replay rewrite + T2b N+1 contrast + D-08 proof protocol (×20 isolated + joint tfa-family run)

### Phase 150: D-89 Diagnosis on the Unchanged Storage Baseline

**Goal**: The D-89 restore-instance pollDb timeout red has captured failure evidence on the UNCHANGED storage baseline — the diagnosis distinguishes restore-stage failure vs observer failure vs committed-but-invisible data before anything is "fixed".
**Depends on**: Nothing (parallel-safe with 148/149/151 — diagnosis only, zero product change; must complete before 152 selects any remedy)
**Requirements**: FLK-02 (diagnostic half)
**Success Criteria** (what must be TRUE):
  1. A bounded exact-phrase Boot B trace on the unchanged storage baseline captures writer-side evidence (accepted run id, snapshot stages, pre_restore milestone, link commit, terminal state, lock release) alongside the independent reader's state with sanitized SQLite errors
  2. The diagnosis explicitly rules in/out each hypothesis: producer failed/delayed, observer error, wrong run/DB identity, true WAL-visibility failure — with file:line evidence
  3. The poll still waits on the specific run's persisted snapshot milestone with its existing bounded deadline and actionable diagnostics — no timeout extension, no retries, no observer switch
  4. If evidence stays inconclusive, the red is retained as a named item and escalated — never declared fixed from green reruns

**Plans:** 2/2 plans executed
Plans:
- [x] 150-01-PLAN.md — Instrument both pollDb copies: error ring, fork probe, evidence-in-rejection bundle (D-01..D-04, D-06)
- [x] 150-02-PLAN.md — Occurrence hunt (natural → bounded stress) + hypothesis disposition table / retain-and-escalate (D-05, D-07)

### Phase 151: WAL-Visibility Reproduction or Refutation

**Goal**: The Phase 147 WAL-visibility divergence is either reproduced at the application level with a two-process controlled trace, or honestly refuted — the finding is documented with file:line evidence either way, with no checkpoint used as a diagnosis shortcut.
**Depends on**: Nothing (parallel-safe with 148/149/150 — separate investigation track; must complete before 152 selects any adapter remedy)
**Requirements**: STO-01
**Success Criteria** (what must be TRUE):
  1. A two-process controlled trace (separate from the D-89 track unless tracing connects them) captures effective journal modes, checkpoint result rows, reader-snapshot state, DB/WAL/SHM file identities and handle-close ordering under the Phase 147 held-upload interleaving
  2. Fresh-transaction visibility vs held-snapshot staleness are measured as separate comparisons; uncommitted and rolled-back writes stay invisible; no test-triggered checkpoint, no writer-shutdown-ordering proof
   3. The finding is documented with file:line evidence as either reproduced-defect or refuted — a non-reproduction is labeled honestly and escalated, not papered over

**Plans:** 2/2 plans executed

Plans:
- [x] 151-01-PLAN.md — Gated two-process WAL-visibility trace harness (faithful 147 replay + N-run driver)
- [x] 151-02-PLAN.md — Refutation protocol execution + 151-WAL-TRACE-FINDING.md verdict (reproduced/refuted + 152 routing)

**Plans**: TBD

### Phase 152: Evidence-Backed Remediation (Conditional)

**Goal**: Every shipped storage correction is the smallest demonstrated fix for a mechanism proven in Phase 150 or 151 — or, where evidence refuted the defect, the deliverable collapses to recorded evidence and a documented "no change required" disposition.
**Depends on**: Phases 150 + 151 (remedy selection is gated on both diagnoses; if tracing connects D-89 and WAL, a single linked remedy may be A/B'd — otherwise they are fixed at their own proven seams separately)
**Requirements**: STO-02, FLK-02 (fix half)
**Success Criteria** (what must be TRUE):
  1. If STO-01 reproduced a visibility defect: the smallest adapter-level correction ships (writer-side post-commit checkpoint hook or equivalent proven connection policy, existing handle topology preserved), proven by an independent fresh-reader test from a separate process, with PostgreSQL behavior verified without porting SQLite checkpoint mechanics and the sqliteOnly gate/adapter API unchanged — plus blast-radius regression proof (scheduled/manual overlap, export/CLI snapshot integrity, restore locks/revocation, WAL growth & checkpoint latency measured if checkpoint policy changed)
  2. If STO-01 refuted the defect: "no adapter change required" is recorded with the Phase 151 evidence — zero product diff
  3. The D-89 correction (if Phase 150 proved a fixable mechanism) is the smallest demonstrated correction at the proven seam, verified by running the named case 20/20 at retries=0; if D-89 evidence was inconclusive, the red stays retained and escalated — never masked
  4. Fail-first proof exists for every shipped correction (red against the unfixed tree, green after)

**Plans:** 1/1 plans executed

Plans:
- [x] 152-01-PLAN.md — WAL control, no-change disposition, D-89 retention, and Phase 153 handoff

### Phase 153: Close-Out Gate & Release Publication

**Goal**: The milestone closes on integrated release evidence — the combined tree holds-or-improves the baseline under normal concurrency, the wiki fences hold, and the release is published through the checkpointed publication protocol.
**Depends on**: Phases 148, 149, 152 (all functional work landed; re-runs D-89 and storage regressions on the combined candidate)
**Requirements**: (integration — validates all six)
**Success Criteria** (what must be TRUE):
  1. The full standard suite under existing concurrency reports ≥3371 tests, ≥3339 passes, 0 failures/cancellations, ≤32 skips + named intentional skips (WAL trace harness, `GSD_WAL_TRACE` default-off), with no silent skip-identity changes, exit 0 — baseline held or improved (amended 2026-12-06 per D-01 after actual inventory measurement: the 33rd skip is the named default-off WAL trace harness, zero suite cost; no generic slack added)
  2. The wiki byte-parity fence passes: 64/64 successful page bodies byte-identical and the Playwright wiki fence green (10× at retries=0) on the combined tree
  3. Lint/format/i18n/doc-contract gates green; zero new runtime dependencies, zero DDL, zero pin moves audited and recorded
  4. The release is versioned, tagged and published (GHCR) via the blocking-human publication checkpoint, with exact-SHA CI green and any unresolved findings documented as retained — never relabeled fixed

**Plans:** 3/3 plans complete

- [x] 153-01-PLAN.md — Freeze versioned candidate, qualify the standard suite and reconcile named skips; verify WAL control
- [x] 153-02-PLAN.md — Wiki byte/browser fences, hygiene checks and dependency/DDL/pin audit
- [x] 153-03-PLAN.md — Blocking owner approval, atomic main/tag publication, exact-SHA CI/GHCR proof and close-out handoff

## Next Milestone

**Not yet defined.** Standing candidates: SEED-261203-7kp (start/stop timer — trigger NOT met: needs logged-usage evidence; do not surface early), SEED-261119-f3w (domain admission rules — needs an access-control/invite/SSO milestone), any retained D-89 red or WAL escalation carried honestly out of Phases 150-152. Run `/gsd-new-milestone` when v3.22 ships.
