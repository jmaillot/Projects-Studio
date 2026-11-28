# Requirements — v3.11 Design-Language Sweep

*Research: `.planning/research/DESIGN-SWEEP.md` (committed 7f145ca9, HIGH — all 20 page files read in full; the sweep is nearly done: 4 surfaces on-idiom, ~12 legitimately exempt, 4 real drifts).*

## Standing constraints

- Zero new npm dependencies. ×5 locales same commit as first emitting usage. esc() discipline. D-12 same-commit pin doctrine (current: data-a 635, data-v 94, data-r 64, verbs 86). Baseline: 2836 tests / **0 failures** (fully green since v3.10) — v3.11 must hold zero documented failures.
- **Zero server/API changes** — every When-field already served (pending-invite expiresAt proven by members.js:127 countdown math).
- **BRANCH WORKFLOW (owner request)**: all v3.11 commits land on a feature branch (feat/design-sweep); the owner reviews on a local dev server; merge to main only after the eyeball pass. Tags allow rollback regardless.

## Owner rulings

- **R-22 Gutter implemented, revertible** — the overview portfolio table and home progress table GET the trailing gutter th (option A) on the branch; the owner judges live on the dev server; a 2-line revert if disliked.
- **R-23 Exemptions ratified** — the ~12 exempt surfaces stay as-is (feed/card/task-view/forms idioms with pinned architecture decisions): dashboard D-60 server-truth panels, inbox/notifications/activity feeds, search/favorites, my-tasks/tasks/project view-engine family, auth/errors/design-system.

## Requirements

### Phase 116: Table detailing sweep (client-only, tiny)

- [x] **SW-01**: projects.js table view min-width 860 → 880 (:56).
- [x] **SW-02**: overview.js portfolio table (:34) + home.js progress table (:69) get the trailing gutter th per R-22 — judgeable live on the dev server.
- [x] **SW-03**: zero new keys expected (0 keys, 0 pins per research); verify counts and annotate same-commit only if greps prove a shift.

### Phase 117: Members pending-invites conversion (client-only, small)

- [x] **INV-01**: members.js pending-invites cards (:122–131) → perm-t table — the last true "data list in cards"; the members directory table (:72–121) is the in-file idiom reference; When column from served expiresAt.
- [x] **INV-02**: 1–3 new page.members.* keys ×5 same commit (within the W4 ≤4/task budget); data-a net-zero expected (2 card buttons → 2 gutter buttons); annotate same-commit if greps prove a shift.

## Requirement → phase map

| Req | Phase |
|---|---|
| SW-01..03 | 116 |
| INV-01, INV-02 | 117 |
