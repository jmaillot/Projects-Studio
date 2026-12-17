---
phase: 190-campaign-close
plan: 15
subsystem: member-routes
tags: [security, authorization, gap-closure, CR-03, CR-04, WR-04, IN-04]
requires:
  - "v3.30.1 member-route in-tx actor re-read (CR-02, plan 190-09)"
  - "requireWorkspace synthetic super-access operator membership"
provides:
  - "in-tx admin rank re-enforcement on member DELETE/PATCH (keyed adminOnly → 403)"
  - "synthetic super-access actor preserved on leave/DELETE/PATCH (no memberships row created)"
  - "own-property role validation (Object.hasOwn ROLE_RANK/ROLE_LABEL) with keyed 400 unknownRole"
  - "red-first regression cells: super-access behavioral + membership static contract"
affects:
  - "campaign close condition (zero confirmed findings open)"
tech-stack:
  added: []
  patterns: ["in-tx actorRole fallback (aRow ? aRow.role : 'owner')", "Object.hasOwn enum validation", "keyed throw → catch mapping"]
key-files:
  created: []
  modified:
    - server.js
    - test/super-access.test.mjs
    - test/membership.test.mjs
decisions:
  - "CR-03/CR-04 share one shape: isSuper fallback on the fresh actor re-read feeds actorRole, which every later in-tx role gate branches on"
  - "Leave keeps the pre-v3.30.1 operator no-op behavior via actor?.member_id ?? null strip and actorRole-based owner-count gate"
  - "Role enums validated with Object.hasOwn pre-tx AND in-tx (recompute) — keyed 400 unknownRole instead of a SQL CHECK 500"
  - "CR-03 demotion race pinned statically (SQLite cannot interleave the tx over HTTP); CR-04/WR-04 proven behaviorally"
metrics:
  duration: ~18 min
  completed: 2026-12-17
status: complete
commits: 2
plan_head_before: 384309c2526976474dbaff1e0eb238c8ae1fdbc7
plan_head_after: 4bc58588d277efc71786dffa97531a76e5291306
actuals:
  tokens: 3800
  tasks: 2
  commits: 2
---

# Phase 190 Plan 15: Member-route auth fixes (CR-03/CR-04/WR-04/IN-04) Summary

**One-liner:** Re-enforced the admin rank on the fresh in-tx actor row and preserved the synthetic super-access operator across leave/DELETE/PATCH (keyed 403 `adminOnly`), with own-property role validation refusing `constructor`/`__proto__` keyed 400 `unknownRole` — pinned red-first by 3 super-access behavioral cells and 1 membership static contract cell.

## What was done

### Task 1 — CR-03 + CR-04 (tracer)

- **RED:** added behavioral cells to `test/super-access.test.mjs` (before the archived-workspace cell; `withDb` added to the import) and a static contract cell to `test/membership.test.mjs` (after the CR-02/WR-01 cell). RED run 1: 3 new cells failed (operator PATCH/DELETE on a foreign-ws member → 404 `notAMember`; operator leave non-200; static cell `0 !== 3` SUPER_ACCESS fallbacks) while all existing cells passed (44 tests total).
- **Fix (`server.js` lines ~14569–14590, ~14634–14655, ~14692–14743):**
  - Leave tx: `const isSuper = !actor && isInstanceAdmin(ctx.user) && SUPER_ACCESS;`, `if (!actor && !isSuper) throw ...notAMember`, `const actorRole = actor ? actor.role : 'owner'`, owner-count gate on `actorRole === 'owner'`, strip via `stripMember(doc, actor?.member_id ?? null, ctx.user.id)`.
  - DELETE tx: after the `aRow` re-read → `isSuper`/`notAMember` guard/`actorRole`/`roleRank(actorRole) < ROLE_RANK.admin` → keyed `adminOnly`; `ownerManagedRoles` gate on `roleRank(actorRole)`; catch maps `adminOnly` → 403 `'Only workspace admins can do that'`.
  - PATCH tx: identical block after the `aRow` re-read; `ownerManagedRoles` and `ownerTransferOnly` gates branch on `roleRank(actorRole)`; catch maps `adminOnly` → 403. Pre-tx fast-path gates untouched.
- **GREEN run 1:** 44/44 pass.

### Task 2 — WR-04 (auto)

- **RED:** behavioral cell (operator PATCHes `acme` member with `{ role: 'constructor' }` and `{ role: '__proto__' }` → got unkeyed 500, expected 400 `unknownRole`) + WR-04 pins appended to the static cell (`Object.hasOwn(ROLE_RANK, nextRole)`, `Object.hasOwn(ROLE_RANK, freshNextRole)`, `Object.hasOwn(ROLE_LABEL, freshNextRole)`, 1× keyed `unknownRole` 400 mapping, keyed `unknownRole` throw, no `' in ROLE_RANK'`). RED run 2: 2 failures, existing cells green.
- **Fix (`server.js` lines ~14664–14668, ~14704–14706, ~14732, ~14744):** pre-tx gate `if (!Object.hasOwn(ROLE_RANK, nextRole)) return fail(res, 400, 'unknownRole', 'Unknown role');`; in-tx recompute throws keyed `unknownRole` when `!Object.hasOwn(ROLE_RANK, freshNextRole)`; profile label write guarded by `Object.hasOwn(ROLE_LABEL, freshNextRole)`; PATCH catch maps `unknownRole` → 400.
- **GREEN run 2:** 45/45 pass + guard gate prints `member-route authority guards verified`.

## New test cells

| File | Cell |
|---|---|
| `test/super-access.test.mjs` | `super-access: the operator manages members of a workspace they hold NO membership in (PATCH and DELETE)` |
| `test/super-access.test.mjs` | `super-access: the operator leave on a workspace they never joined is a synthetic-actor no-op` |
| `test/super-access.test.mjs` | `super-access: PATCH member rejects Object.prototype role keys with a keyed 400 unknownRole` |
| `test/membership.test.mjs` | `F15: member routes keep the synthetic super-access actor and re-enforce the admin rank in-tx` |

## Verification results

- `node --test test/super-access.test.mjs test/membership.test.mjs` → **45 tests, 45 pass, 0 fail** (includes all pre-existing cells: the 190-09 static counts intact — 3 `for update` locks, ≥5 membership re-reads, 3 `{ scope, emit: false }`, 3 post-tx emits, member-only cell 2 tx openers / 2 owner-count SQL / 2 keyed `needOwner` throws).
- `node -e` guard gate → **`member-route authority guards verified`** (3 SUPER_ACCESS fallbacks, 2 admin-rank guards, 2 keyed `adminOnly` throws + 2× 403 mapping, 1× `unknownRole` 400 mapping, own-property enum checks, zero `roleRank(aRow.role)`, zero `' in ROLE_RANK'`).
- RED→GREEN observed: run 1 `3 fail → 44 pass`; run 2 `2 fail → 45 pass`.
- `npx prettier --check` clean on all three files.

## Commits

| Commit | Task | Description |
|---|---|---|
| `8b809b31` | 1 | fix(190-15): re-enforce admin rank in-tx and keep the synthetic super actor on member routes (CR-03/CR-04) |
| `4bc58588` | 2 | fix(190-15): refuse Object.prototype role keys keyed 400 unknownRole (WR-04) |

## server.js line ranges changed (post-fix tree)

- `14569–14590`: leave tx (`isSuper`/`actorRole`/owner-count on `actorRole`/null-safe strip).
- `14634–14655`: DELETE tx admin re-check block + catch mapping.
- `14664–14668`: PATCH pre-tx `Object.hasOwn(ROLE_RANK, nextRole)` gate.
- `14692–14707`: PATCH tx `isSuper`/`actorRole`/`adminOnly` block + in-tx `freshNextRole` re-validation.
- `14732`: profile label `Object.hasOwn(ROLE_LABEL, freshNextRole)` guard.
- `14743–14744`: PATCH catch `adminOnly` + `unknownRole` mappings.

## Deviations from Plan

None — plan executed exactly as written. (One in-flight correction during task 2: the WR-04 comment initially contained the literal `` in ROLE_RANK `` inside a code span, tripping the static pin; the comment was reworded before the fix commit.)

## Known Stubs

None.

## Threat Flags

None — all changes implement the plan's threat model mitigations T-190-28/29/30 exactly.
