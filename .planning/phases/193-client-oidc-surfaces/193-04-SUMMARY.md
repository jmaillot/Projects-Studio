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

## Post-Review Remediation (code-review gate, incremental re-review)

The code-review gate re-reviewed the 193-04 delta (`ac68b230..HEAD`) at standard depth and reported 1 critical, 2 warning, 2 info. Two findings contradicted plan must-haves and were fixed immediately before phase verification:

- **CR-01 (critical, fixed — `285d963f`)**: the first fix guarded only `docFromClient`, but `mergeClientDoc` runs earlier and dereferenced the roster unguarded at `server.js:2941` (`(storedData.members || []).map`) and `:2508` (`for (const m of stored?.data?.members || [])`). A stored or incoming non-array `members` value still returned 500. Both sites now guard with `Array.isArray(...)` (non-array → `[]`), and the red-first test cells added in `e606049c` cover: stored `'not-an-array'` roster then admin PUT (200, array of objects persisted, replacement entry survives), incoming `'not-an-array'` roster (200, objects only), and stored non-iterable `{}` roster (200).
- **WR-02 (warning, fixed — `285d963f`)**: `mem(undefined)` matched an id-less object entry (`undefined === undefined`), so `av(undefined)` rendered a bogus avatar. `mem()` now returns `undefined` for a null/undefined id and rejects array entries; red test cell added in `e606049c`.
- **WR-01 (warning, deferred — out of scope)**: `me()`/`notifyMembers()` in `src/core/store.js` and `fmtComment()` in `src/ui/helpers.js` still throw on malformed rosters served unchanged. `me()` is explicitly out of scope per the plan's scope boundary; the siblings are recorded here as follow-up observations, not opportunistically changed.
- **IN-01 / IN-02 (info)**: `mem()` now rejects array entries; the `docFromClient` `.filter(m => typeof m === 'object')` expression stays as specified by the plan artifact; the source-pin slice remains as written (pin passes).

Red evidence at `e606049c` (`node --test test/nv3-member-color.test.mjs`): 12 tests / 10 pass / 2 fail, exit 1 — `mem(undefined)` returned `{ name: 'No Id', c: '#ABCDEF' }` instead of `undefined`, and the admin PUT after a stored non-array roster returned `500 !== 200`. Green at `285d963f`: 12/12. Re-ran targeted suite → **75/75 pass, exit 0**; `npm run lint`, `npm run format:check`, `npm run build` all exit 0.

## Commits

| Commit | Message | Content |
|--------|---------|---------|
| `52c470df` | test(193-04): add red-first NV3 malformed roster tolerance tests | the two named tests, RED on the unfixed tree (9 pre-existing tests green) |
| `0d88ad7c` | fix(193-04): tolerate malformed member rosters in mem()/av() and docFromClient (NV3) | store/helpers/server guards + the `doc: doc2` test-harness correction |
| `b910e485` | test(193-04): pin NV3 malformed roster read pass-through and source invariants | read pass-through test + extended source pin |
| `e606049c` | test(193-04): add red-first cells for non-array rosters and id-less mem lookup (CR-01/WR-02) | review-gap red cells (RED on unfixed tree) |
| `285d963f` | fix(193-04): guard mergeClientDoc non-array rosters and id-less mem lookup (CR-01/WR-02) | `mergeClientDoc` Array.isArray guards at :2508/:2941 + `mem()` null/undefined-id and array-entry guard |

## Known Stubs

None — no stub patterns, placeholders or skipped tests in the touched files; every client test restores `store.S.data`; no `.skip`/`.todo`.

## Out-of-Scope Observation (not claimed by this plan)

`me()` remains unguarded and `src/pages/members.js` `pageMembers()` indexes roster entries directly (`m.role` at :47, `m.id` at :77, `me()` at :50, `av(m.id)` at :105), so a stored `[null,'x',7]` roster — served unchanged by the read funnel by design — still throws at that page's render. `notifyMembers()` (`src/core/store.js:549`) and `fmtComment()` (`src/ui/helpers.js:105`) have the same unguarded pattern (review finding WR-01). Prohibition 4 forbids touching `src/pages/members.js`; these residual crashes are recorded as follow-up observations for the Phase 196 ledger, exactly as the plan's scope boundary states.

## Self-Check: PASSED

- [x] `server.js`, `src/core/store.js`, `src/ui/helpers.js`, `test/nv3-member-color.test.mjs` modified and committed
- [x] Commits `52c470df`, `0d88ad7c`, `b910e485`, `e606049c`, `285d963f` present in `git log`
- [x] RED output recorded above (original 2 named failures + 2 review-gap failures with the predicted signatures)
- [x] Targeted suite 75/75, lint/format:check/build exit 0
