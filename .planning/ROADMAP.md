# Roadmap: Projects Studio

## Milestones

🚧 **v3.12 Test Stability & Polish** (current — Phase 118)
✅ v3.11 Design-Language Sweep (Shipped: 2026-11-29 — Phases 116–117 — [archive](milestones/v3.11-ROADMAP.md))
✅ v3.10 Housekeeping Debts (Shipped: 2026-11-29 — Phases 114–115 — [archive](milestones/v3.10-ROADMAP.md))
✅ v3.9 Backup & Settings UI Refresh (Shipped: 2026-11-29 — Phases 111–113 — [archive](milestones/v3.9-ROADMAP.md))
✅ v3.8 Governance UI Refresh (Shipped: 2026-11-29 — Phases 109–110 — [archive](milestones/v3.8-ROADMAP.md))
✅ v3.7 Mappings UX & Team Mapping (Shipped: 2026-11-29 — Phases 106–108 — [archive](milestones/v3.7-ROADMAP.md))
✅ v3.6 Entra ID Mappings & Restore Sources (Shipped: 2026-11-28 — Phases 101–105 — [archive](milestones/v3.6-ROADMAP.md))
✅ v3.5 Backup Destinations SMB & FTP (Shipped: 2026-11-27 — Phases 96–100)
✅ v3.4 UX Polish & Backup Console Refinement (Shipped: 2026-11-24 — Phases 91–95)

*(full shipped-milestone history lives in PROJECT.md + CHANGELOG.md)*

---

## Milestone v3.12 — Test Stability & Polish

**Goal:** The 2 fixable transient families get deterministic waits (deadline poll for backup-scheduler, log poll for push-server — assertions unchanged per R-25); the un-fixable parks stay documented (R-16 record complete); the polish census closes (2 typo annotations, STATE.md drift, PROJECT.md dedup).

**Constraints (standing):** zero new deps; zero server/API diff; pins at data-a 635 / data-v 94 / data-r 64 / verbs 86; baseline 2836 / 0 documented failures.

**Research:** `.planning/research/TEST-STABILITY.md` (065043c5 — HIGH; 6-family census from v3.8–v3.11 artifacts, per-test mechanism analysis, ranked fixes, park evidence).

---

## Phases

### Phase 118: Test Stability & Polish
**Goal:** The suite's remaining flake surface shrinks to the documented parks.

- backup-scheduler:160 → time-based deadline poll with stage diagnostics (TS-01)
- push-server:380 log capture → bounded poll (TS-02)
- Parks re-confirmed, no code change (TS-03)
- Polish: 2 typo annotations, STATE.md drift fixed, PROJECT.md dedup (TS-04..06)

**Success criteria:**
1. Both fixed tests pass isolated ×5 AND in a full-suite run; assertions semantically identical (diff shows only wait-mechanism changes).
2. Zero server.js/api diff; zero new deps; pins unchanged.
3. Full suite 2836 / 0 documented failures; polish items closed annotate-not-rewrite (STATE.md in place).

**Depends on:** none. **Plans:** 1 plan

Plans:
- [x] 118-01-PLAN.md — 2 assertion-preserving test fixes (deadline poll TS-01, log poll TS-02) + parks check & polish batch (TS-03..06)
