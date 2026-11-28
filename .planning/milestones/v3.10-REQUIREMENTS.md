# Requirements — v3.10 Housekeeping Debts

*Research: `.planning/research/HOUSEKEEPING-DEBTS.md` (committed 47dbf4e5, HIGH — live reproduction, run-2 confirmation).*

## Standing constraints

- Zero new npm dependencies. ×5 locales same commit as first emitting usage (likely n/a — no user copy). D-12 same-commit pin doctrine (current: data-a 635, data-v 94, data-r 64, verbs 86). Baseline identity evolves THIS milestone: 2836 tests / 2 documented failures → **0 documented failures** end-state.

## Owner rulings

- **R-18 Baseline → 0** — fix the D-06 webhook-routes time-bomb (test-only NOW derivation from Date.now(), zero server diff) AND the 47 french-typography breaches (21 fr.json keys, mechanical typography). End-state: fully green suite, zero documented failures.
- **R-19 Lint exit 0** — all 88 errors repo-wide (v3.0 precedent): export/ 19, server.js 12, src/ 7, test/ ~50; mechanical-class (unused vars, dead catch-default assignments, one escape); ~75 trivial, 7 need the shared catch-body-emptying pattern, 3 need a look before deletion.
- **R-20 Serialization parked (third time)** — full suite 4m36 at concurrency-2, serial ≈ +60%; contention family too unreliable to justify CI slowdown; status quo better.
- **R-21 R-16 doc reframed** — the second contention-family member is **test/governance.test.mjs:242** (webhook-routes was a misattribution — its `active`/`failing` assertion IS the D-06 time-bomb, fails in every context since ~Nov 22).

## Requirements

### Phase 114: Baseline → Zero + R-16 reframe (test/docs-only)

- [x] **BASE-01**: D-06 time-bomb fixed — webhook-routes.test.mjs NOW derived relative to Date.now() (test-only); suite loses documented failure #2.
- [x] **BASE-02**: french-typography fixed — 47 breaches / 21 fr.json keys corrected (mechanical D-05 typography: punctuation/spacing rules); suite loses documented failure #1; full suite = **0 failures**.
- [x] **HK-05**: R-16 known-flake doc reframed per R-21 — governance.test.mjs:242 named as the second contention member (cross-referenced in both existing comment blocks); webhook-routes misattribution corrected in PROJECT.md if referenced.

### Phase 115: Lint exit 0 (R-19)

- [x] **LINT-01**: all 88 errors fixed with the research's per-error census as the worklist; the 7 catch-body cases use the shared emptying pattern; the 3 need-a-look items verified before deletion (no dead code that pins or docs reference).
- [x] **LINT-02**: linter runs exit 0; zero behavior change (suite stays 2836 / 0 fails after 114); pins unchanged (635/94/64/86) — annotate same-commit if any shift.

## Requirement → phase map

| Req | Phase |
|---|---|
| BASE-01, BASE-02, HK-05 | 114 |
| LINT-01, LINT-02 | 115 |
