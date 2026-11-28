# Roadmap: Projects Studio

## Milestones

🚧 **v3.10 Housekeeping Debts** (current — Phases 114–115)
✅ v3.9 Backup & Settings UI Refresh (Shipped: 2026-11-29 — Phases 111–113 — [archive](milestones/v3.9-ROADMAP.md))
✅ v3.8 Governance UI Refresh (Shipped: 2026-11-29 — Phases 109–110 — [archive](milestones/v3.8-ROADMAP.md))
✅ v3.7 Mappings UX & Team Mapping (Shipped: 2026-11-29 — Phases 106–108 — [archive](milestones/v3.7-ROADMAP.md))
✅ v3.6 Entra ID Mappings & Restore Sources (Shipped: 2026-11-28 — Phases 101–105 — [archive](milestones/v3.6-ROADMAP.md))
✅ v3.5 Backup Destinations SMB & FTP (Shipped: 2026-11-27 — Phases 96–100)
✅ v3.4 UX Polish & Backup Console Refinement (Shipped: 2026-11-24 — Phases 91–95)

*(full shipped-milestone history lives in PROJECT.md + CHANGELOG.md)*

---

## Milestone v3.10 — Housekeeping Debts

**Goal:** Close every accumulated debt: the 2 documented test failures are actually fixable (D-06 time-bomb + french-typography — R-18, baseline → 0), all 88 lint errors fixed (R-19, v3.0 lint-exit-0 precedent), the R-16 known-flake doc reframed to the real contention family (R-21), serialization parked with justification (R-20).

**Constraints (standing):** zero new deps; ×5 locales same commit (likely n/a); pins at data-a 635 / data-v 94 / data-r 64 / verbs 86, D-12 same-commit annotations; zero behavior change except the test-fixture fixes.

**Research:** `.planning/research/HOUSEKEEPING-DEBTS.md` (47dbf4e5 — HIGH; lint census per-error, time-bomb proof via --test-concurrency=1, serialization trade-off table).

---

## Phases

### Phase 114: Baseline → Zero + R-16 Reframe
**Goal:** Fully green suite; honest flake doc.

- D-06 time-bomb fix (test-only NOW derivation) (BASE-01)
- French-typography: 47 breaches / 21 fr.json keys (BASE-02)
- R-16 doc reframe: governance.test.mjs:242 as second member; misattribution corrected (HK-05)

**Success criteria:**
1. Full suite: 2836 tests, **0 failures**.
2. Both fixes are test/fixture-only (zero server.js/src diff; fr.json copy changes are typography of existing strings — meaning unchanged).
3. R-16 comments name the real family (backup-routes + locale-registry-fixture + governance.test.mjs, cross-referenced); PROJECT.md carries no stale webhook-routes-as-contention claim.

**Depends on:** none. **Plans:** 1 plan

Plans:
- [ ] 114-01-PLAN.md — D-06 time-bomb fix + french-typography fixes + R-16 reframe (baseline → 0 documented failures)

### Phase 115: Lint Exit 0
**Goal:** The linter runs clean repo-wide (R-19).

- All 88 errors fixed per the census worklist (LINT-01)
- Lint exit 0; zero behavior change; pins verified (LINT-02)

**Success criteria:**
1. Lint exit 0 (all 88 gone; census's 3 need-a-look items verified before deletion).
2. Full suite: 2836 / 0 fails (post-114 baseline); pins unchanged or annotated same-commit.
3. Zero behavior change — diff audit shows only dead-code/unused-var removals and the 7 catch-body patterns.

**Depends on:** 114 recommended (suite must be green to prove lint fixes behavior-neutral). **Plans:** 1

Plans:
- [ ] 115-01-PLAN.md — Fix all 88 lint errors per census worklist; lint exit-0 gate + zero-behavior-change diff audit
