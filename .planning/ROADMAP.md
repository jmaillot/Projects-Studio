# Roadmap: Projects Studio

## Milestones

🚧 **v3.13 Sweep Fix & Picker Design** (current — Phases 119–120)
✅ v3.12 Test Stability & Polish (Shipped: 2026-11-29 — Phase 118 — [archive](milestones/v3.12-ROADMAP.md))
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

## Milestone v3.13 — Sweep Fix & Picker Design

**Goal:** Two parts. (1) The carried server-side fix: the sweep fire-loop catch records an honest `failed` row (UPDATE-then-INSERT per R-27) AND fires the failure email (R-26) — restoring the D-06 never-silent contract and closing the F1 park permanently. (2) The picker design rework: the owner shows reference patterns via browse one by one (R-28), each captured pattern becomes the design contract for the designated pickers (research + requirements filled at phase time from the captures).

**Constraints (standing):** ×5 locales same commit; pins at data-a 634 / data-v 95 / data-r 64 / verbs 86; baseline 2829 / 0 documented failures; picker rework presentation-only (zero server diff unless a payload gap surfaces at discuss).
*(Corrected 2026-11-29 at milestone close: this line was written as "data-a 635 / data-v 94" and "2836". The measured pins at both phase commits are 634 / 95 / 64, and the suite count after Phase 120's two key retirements is 2829. Annotated rather than silently rewritten — the delta is explained in the Phase 120 verification report.)*

**Research:** `.planning/research/SWEEP-FIX.md` (23c64031 — HIGH; zero migration, `failed` already in the schema CHECK both engines + UI ×5; the one design decision: UPDATE-then-INSERT; consumer-safety table all-green).

---

## Phases

### Phase 119: Sweep Fix — Server-Side
**Goal:** D-06 never-silent restored on the throw path; F1 park closed permanently.
**Status:** ✅ Complete 2026-11-29 — 119-01 (SF-01..04); see `.planning/phases/119-sweep-fix-server-side/119-01-SUMMARY.md`

- Catch UPDATE-then-INSERT (R-27, guarded) (SF-01)
- Failure email on throw path (R-26, guarded) (SF-02)
- Test :198 widened to failed|skipped_overlap; park bookkeeping closed (SF-03)
- Consumer safety verified; overlap test ×20 isolated + full suite (SF-04)

**Success criteria:**
1. A throwing fire leaves exactly one honest row (status `failed`), visible in history + unified filter; the failure email fires. ✅
2. The overlap test passes ×20 isolated (the ~9% race is dead, not relocated); full suite 2829 / 0 documented. ✅ (20/20 isolated)
3. Park bookkeeping closed annotate-not-rewrite; pins/keys untouched (research: zero migration, zero locale change). ✅

**Depends on:** none. **Plans:** 119-01 (complete)

### Phase 120: Picker Design Rework — Client-Only
**Goal:** The designated pickers adopt the owner's reference patterns (R-28).
**Status:** ✅ Complete 2026-11-29 — 120-01 (PK-01..03); see `.planning/phases/120-picker-design-rework/120-01-SUMMARY.md`

- Reference patterns captured via browse, one by one, as design contracts (PK-01)
- Reimplementation ×5, esc(), pins annotated if shifted (PK-02)
- Zero server diff unless a payload gap surfaces at discuss (PK-03) — the console
  column parity surfaced that gap: two additive read-only fields on existing GETs

**Success criteria:**
1. Each designated picker matches its captured reference pattern (structure + interaction), verified via browse snapshot of the real app.
2. ×5 parity + i18n:scan clean; pins net-zero or annotated same-commit; zero NEW server route.
3. Full suite 2829 / 0 documented failures. ✅

**Depends on:** owner captures (phase starts when the owner shows the first reference). **Plans:** 120-01 (team picker + assignee picker — the boxed-selection pattern).
