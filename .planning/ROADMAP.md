# Roadmap: Projects Studio

## Milestones

🚧 **v3.11 Design-Language Sweep** (current — Phases 116–117 — **branch workflow**: feat/design-sweep, dev-server review before merge)
✅ v3.10 Housekeeping Debts (Shipped: 2026-11-29 — Phases 114–115 — [archive](milestones/v3.10-ROADMAP.md))
✅ v3.9 Backup & Settings UI Refresh (Shipped: 2026-11-29 — Phases 111–113 — [archive](milestones/v3.9-ROADMAP.md))
✅ v3.8 Governance UI Refresh (Shipped: 2026-11-29 — Phases 109–110 — [archive](milestones/v3.8-ROADMAP.md))
✅ v3.7 Mappings UX & Team Mapping (Shipped: 2026-11-29 — Phases 106–108 — [archive](milestones/v3.7-ROADMAP.md))
✅ v3.6 Entra ID Mappings & Restore Sources (Shipped: 2026-11-28 — Phases 101–105 — [archive](milestones/v3.6-ROADMAP.md))
✅ v3.5 Backup Destinations SMB & FTP (Shipped: 2026-11-27 — Phases 96–100)
✅ v3.4 UX Polish & Backup Console Refinement (Shipped: 2026-11-24 — Phases 91–95)

*(full shipped-milestone history lives in PROJECT.md + CHANGELOG.md)*

---

## Milestone v3.11 — Design-Language Sweep

**Goal:** Close the last 4 design-language drifts (the sweep is nearly done — research: 4 on-idiom, ~12 exempt, 4 drifts): projects table min-width 880, dashboard gutters (R-22, revertible on branch), members pending-invites → perm-t (the last data list in cards).

**Constraints (standing):** zero new deps; ×5 locales same commit; zero server/API changes; pins at data-a 635 / data-v 94 / data-r 64 / verbs 86; baseline 2836 / 0 failures (must hold). **Branch workflow per owner:** commits land on feat/design-sweep; merge after dev-server review.

**Research:** `.planning/research/DESIGN-SWEEP.md` (7f145ca9 — HIGH; per-surface census, exemption list ratified by R-23).

---

## Phases

### Phase 116: Table Detailing Sweep
**Goal:** The two mechanical drifts closed; dashboard gutters judgeable live.

- projects.js min-width 860 → 880 (SW-01)
- overview portfolio + home progress trailing gutters (R-22) (SW-02)
- zero keys/pins expected (SW-03)

**Success criteria:**
1. projects.js table at min-width:880; both dashboard tables carry the gutter th.
2. Zero server diff; zero new keys; pins unchanged (annotated same-commit if shifted).
3. Full suite 2836 / 0 failures.

**Depends on:** none. **Plans:** 1 plan

Plans:
- [x] 116-01-PLAN.md — projects 860→880 + overview/home trailing gutters, zero-diff gates

### Phase 117: Members Pending-Invites Conversion
**Goal:** The last data list in cards on the design language.

- pending-invites cards → perm-t with When from served expiresAt (INV-01)
- ≤3 new page.members.* keys ×5 same commit; data-a net-zero (INV-02)

**Success criteria:**
1. Pending-invites render a perm-t table consistent with the members directory table in the same file (idiom reference).
2. ×5 parity + i18n:scan clean; zero server diff; pins net-zero or annotated same-commit.
3. Full suite 2836 / 0 failures.

**Depends on:** none (independent files vs 116 — may run parallel). **Plans:** 1 plan

Plans:
- [x] 117-01-PLAN.md — pending-invites cards → perm-t (in-file idiom mirror) + 2 col keys ×5, pins net-zero
