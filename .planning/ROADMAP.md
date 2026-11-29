# Roadmap: Projects Studio

## Milestones

- ✅ **v3.13 Sweep Fix & Picker Design** — Phases 119–120 (shipped 2026-11-29 — [archive](milestones/v3.13-ROADMAP.md))
- ✅ v3.12 Test Stability & Polish (Shipped: 2026-11-29 — Phase 118 — [archive](milestones/v3.12-ROADMAP.md))
- ✅ v3.11 Design-Language Sweep (Shipped: 2026-11-29 — Phases 116–117 — [archive](milestones/v3.11-ROADMAP.md))
- ✅ v3.10 Housekeeping Debts (Shipped: 2026-11-29 — Phases 114–115 — [archive](milestones/v3.10-ROADMAP.md))
- ✅ v3.9 Backup & Settings UI Refresh (Shipped: 2026-11-29 — Phases 111–113 — [archive](milestones/v3.9-ROADMAP.md))
- ✅ v3.8 Governance UI Refresh (Shipped: 2026-11-29 — Phases 109–110 — [archive](milestones/v3.8-ROADMAP.md))
- ✅ v3.7 Mappings UX & Team Mapping (Shipped: 2026-11-29 — Phases 106–108 — [archive](milestones/v3.7-ROADMAP.md))
- ✅ v3.6 Entra ID Mappings & Restore Sources (Shipped: 2026-11-28 — Phases 101–105 — [archive](milestones/v3.6-ROADMAP.md))
- ✅ v3.5 Backup Destinations SMB & FTP (Shipped: 2026-11-27 — Phases 96–100)
- ✅ v3.4 UX Polish & Backup Console Refinement (Shipped: 2026-11-24 — Phases 91–95)

*(full shipped-milestone history lives in PROJECT.md + CHANGELOG.md)*

---

## Phases

<details>
<summary>✅ v3.13 Sweep Fix & Picker Design (Phases 119–120) — SHIPPED 2026-11-29</summary>

**Goal:** Two parts. (1) The carried server-side fix: the sweep fire-loop catch records an honest `failed` row (UPDATE-then-INSERT per R-27) AND fires the failure email (R-26) — restoring the D-06 never-silent contract and closing the F1 park permanently. (2) The picker design rework: the owner shows reference patterns via browse one by one (R-28), each captured pattern becomes the design contract for the designated pickers.

**Constraints (standing):** ×5 locales same commit; pins at data-a 634 / data-v 95 / data-r 64 / verbs 86; baseline 2829 / 0 documented failures; picker rework presentation-only (zero server diff unless a payload gap surfaces at discuss).
*(Corrected 2026-11-29 at milestone close: this line was written as "data-a 635 / data-v 94" and "2836". The measured pins at both phase commits are 634 / 95 / 64, and the suite count after Phase 120's two key retirements is 2829. Annotated rather than silently rewritten — the delta is explained in the Phase 120 verification report.)*

**Research:** `.planning/research/SWEEP-FIX.md` (23c64031 — HIGH; zero migration, `failed` already in the schema CHECK both engines + UI ×5; the one design decision: UPDATE-then-INSERT; consumer-safety table all-green).

- [x] **Phase 119: Sweep Fix — Server-Side** (1/1 plan) — completed 2026-11-29
  - Catch UPDATE-then-INSERT (R-27, guarded) (SF-01)
  - Failure email on throw path (R-26, guarded) (SF-02)
  - Test :198 widened to `failed|skipped_overlap`; park bookkeeping closed (SF-03)
  - Consumer safety verified; overlap test ×20 isolated + full suite (SF-04)
  - Success criteria: one honest `failed` row per throwing fire, visible in history + unified filter, email fires ✅ · overlap test 20/20 isolated ✅ · park bookkeeping closed annotate-not-rewrite, pins/keys untouched ✅
- [x] **Phase 120: Picker Design Rework — Client-Only** (1/1 plan) — completed 2026-11-29
  - Reference patterns captured via browse as design contracts (PK-01)
  - Reimplementation ×5, `esc()`, pins annotated if shifted (PK-02)
  - Zero server diff unless a payload gap surfaces (PK-03) — the console column parity surfaced that gap: two additive read-only fields on existing GETs, owner-accepted
  - Success criteria: each picker matches its captured reference (verified via browse on the real app) ✅ · ×5 parity + `i18n:scan` clean, zero new route ✅ · full suite 2829 / 0 ✅

</details>

---

*Next milestone: run `/gsd-new-milestone` to define it.*
