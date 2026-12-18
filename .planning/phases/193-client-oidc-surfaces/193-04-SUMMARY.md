---
phase: 193-client-oidc-surfaces
plan: 04
subsystem: client-store-ui + server-doc-funnels
tags: [nv3, gap-closure, malformed-roster, tolerance, red-first]
requires: ["193-01 member-colour normalisation at both doc funnels + av() hex validation"]
provides: ["guarded mem()/av() client helpers (non-array / null-primitive / nameless tolerance)", "docFromClient write-funnel object-only roster (no 500 on stored malformed roster, junk dropped on write)", "read-funnel pass-through pins (malformed entries served unchanged)"]
affects: ["pageMembers() null-entry crash remains (out-of-scope observation)", "Phase 196 verdict ledger NV3 row"]
tech-stack:
  added: []
  patterns: ["Array.isArray + object-entry guard at the store lookup seam", "write-funnel drop vs read-funnel pass-through distinction"]
key-files:
  created: []
  modified:
    - server.js
    - src/core/store.js
    - src/ui/helpers.js
    - test/nv3-member-color.test.mjs
decisions:
  - "mem() stays an arrow const (block-bodied) with an Array.isArray + object-entry guard; me() deliberately left unguarded (page-level tolerance out of scope per prohibition 4)"
  - "av() coerces a non-string/missing name to '' and keeps the existing empty-avatar early return, hex validation and esc() sites; avStack() byte-identical"
  - "docFromClient drops non-object entries on WRITE only; normalizeDoc/normalizeMemberColors still pass malformed entries through unchanged on READ"
  - "the red commit's junk-PUT cell used the `doc2` shorthand key instead of `doc: doc2` (test-harness bug, 400 missingDocument) — corrected inside the fix commit, RED evidence unaffected"
metrics:
  duration: ~6 min
  completed: 2026-12-18
status: complete
commits: 3
plan_head_before: f1195bbcc6d9fb7a891c3097d9249f903a6addf9
plan_head_after: b910e4855d68906bfddc3315f95e63db02747934
actuals:
  tokens: 3634
  tasks: 2
  commits: 3
---

# Phase 193 Plan 04: NV3 Malformed Roster Tolerance (gap closure) Summary

**One-liner:** Guarded `mem()`/`av()` against non-array rosters, null/primitive entries and nameless member records, hardened `docFromClient` so a stored malformed roster no longer 500s the next admin PUT and junk entries are never persisted — read funnel still passes malformed entries through unchanged, all pinned red-first in `test/nv3-member-color.test.mjs`.

## What Was Built

Closing `193-VERIFICATION.md` truth #7 (NV3 malformed-shape backstop, client half) and review findings WR-02/WR-03 (`193-REVIEW.md`), deferred in `193-REVIEW-DISPOSITION.md` and scheduled here by plan 193-04:

- **`src/core/store.js` — `mem(id)`** (was `D().members.find(m => m.id === id)`): reads `D()?.members` once, returns `undefined` for a non-array value, matches only entries where `m && typeof m === 'object' && m.id === id`. Stays an arrow const; `me()` and every other export untouched.
- **`src/ui/helpers.js` — `av(id, cls, tip)`**: after the existing empty-avatar early return, `const name = typeof m?.name === 'string' ? m.name : ''`; initials via `name.split(' ').map(x => x[0]).filter(Boolean).join('').slice(0, 2)`; `HEX_COLOR` test + `#6B7280` fallback kept; `esc(name)` in `data-tip`/`aria-label` and `esc(ini)` in the body. `avStack()` byte-identical; no new attributes, markup or English literals.
- **`server.js` — `docFromClient` (WR-02)**: `storedMembers = Array.isArray(stored?.data?.members) ? stored.data.members.filter(m => m && typeof m === 'object') : []` (non-array → `[]`; null/primitive stored entries dropped so `official`, the `kept` loop and the non-admin replacement never dereference them); `incomingMembers.filter(m => m && typeof m === 'object')` before the existing member map (the old ride-through early return removed, doc-only `{ ...m, tz }` and account-backed userId/pinning branches unchanged, `.filter(Boolean)` kept). `normalizeMemberColors`, `normalizeDoc` and the post-gate write call are byte-identical — **read funnel still passes malformed entries through unchanged**.
- **`test/nv3-member-color.test.mjs`**: two red-first named behavioral tests, one read pass-through test, extended source pin (original assertions intact). All nine pre-existing NV3 tests unchanged and passing.

## Red-First Evidence (recorded verbatim)

RED run at `52c470df` (unfixed production tree) — `node --test test/nv3-member-color.test.mjs`: 11 tests / 9 pass / **2 fail**, exit non-zero:

```
✖ NV3 malformed client av(): non-array members, null/primitive entries and nameless object do not throw
  TypeError: D(...).members.find is not a function
      at mem (file:///home/jmaillot/Projects/Projects-Studio/src/core/store.js:496:38)
      at av (file:///home/jmaillot/Projects/Projects-Studio/src/ui/helpers.js:15:13)

✖ NV3 malformed write: stored null/primitive roster tolerates the next admin PUT and persists only object entries
  AssertionError [ERR_ASSERTION]: the admin PUT after a stored null/primitive roster does not 500
  500 !== 200
```

Exactly the failure signatures the plan predicted (unguarded `D().members.find`; `storedMembers.filter(m => m.userId)` 500 on the stored null). GREEN after the fix: 11/11.

## Deviations from Plan

**1. [Rule 1 - Bug, test-only] Junk-PUT cell sent `doc2` instead of `doc: doc2`**
- **Found during:** Task 1 GREEN phase (probe showed `400 missingDocument` on the second PUT cell)
- **Issue:** the red commit's second PUT cell used the object shorthand `{ revision, doc2 }`, so the server saw no `doc` key; the RED evidence (first PUT cell 500) was unaffected
- **Fix:** `{ revision: fresh.data.revision, doc: doc2 }` — corrected inside the fix commit `0d88ad7c`
- **Files modified:** test/nv3-member-color.test.mjs
- **Commit:** 0d88ad7c

No other deviations — the fixes follow the plan's artifact specs and the WR-02/WR-03 review sketches exactly. No new `fail()` code, i18n key or 400 rejection was added; `src/pages/members.js`, team-colour sinks, `avStack()` and `package.json` are untouched (zero diff).

## Verification Results (cited)

- `node --test test/nv3-member-color.test.mjs test/i18n-ui-helpers.test.mjs test/i18n-shell.test.mjs test/client-surfaces.test.mjs test/self-visibility.test.mjs` → **75 tests / 75 pass / 0 fail / 0 skipped**, exit 0 (includes the i18n tree-wide `data-a`/`data-v` count pin and the helpers scanner — both green, so no new literals/markup)
- `npm run lint` → exit 0
- `npm run format:check` → exit 0 (`All matched files use Prettier code style!`)
- `npm run build` → exit 0 (`✓ built in 336ms`; the INEFFECTIVE_DYNAMIC_IMPORT notice on `src/core/download.js` is pre-existing, unrelated)
- **Known pre-existing failure, out of scope, NOT fixed and NOT gated on:** `test/release-identity.test.mjs` fails on three `CHANGELOG.md` links to `.planning/v3.30-MILESTONE-AUDIT.md` (tracked since phase 191, queued in phase 191 `deferred-items.md`). Full `npm test` was intentionally not run as a gate per plan/project notes.

## Commits

| Commit | Message | Content |
|--------|---------|---------|
| `52c470df` | test(193-04): add red-first NV3 malformed roster tolerance tests | the two named tests, RED on the unfixed tree (9 pre-existing tests green) |
| `0d88ad7c` | fix(193-04): tolerate malformed member rosters in mem()/av() and docFromClient (NV3) | store/helpers/server guards + the `doc: doc2` test-harness correction |
| `b910e485` | test(193-04): pin NV3 malformed roster read pass-through and source invariants | read pass-through test + extended source pin |

## Known Stubs

None — no stub patterns, placeholders or skipped tests in the touched files; every client test restores `store.S.data`; no `.skip`/`.todo`.

## Out-of-Scope Observation (not claimed by this plan)

`me()` remains unguarded and `src/pages/members.js` `pageMembers()` indexes roster entries directly (`m.role` at :47, `m.id` at :77, `me()` at :50, `av(m.id)` at :105), so a stored `[null,'x',7]` roster — served unchanged by the read funnel by design — still throws at that page's render. Prohibition 4 forbids touching `src/pages/members.js`; this residual crash is recorded as a follow-up observation for the Phase 196 ledger, exactly as the plan's scope boundary states.

## Self-Check: PASSED

- [x] `server.js`, `src/core/store.js`, `src/ui/helpers.js`, `test/nv3-member-color.test.mjs` modified and committed
- [x] Commits `52c470df`, `0d88ad7c`, `b910e485` present in `git log`
- [x] RED output recorded above (2 named failures with the predicted signatures)
- [x] Targeted suite 75/75, lint/format:check/build exit 0
