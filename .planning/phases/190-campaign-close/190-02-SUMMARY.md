---
phase: 190-campaign-close
plan: 02
subsystem: server-membership
tags: [v3.30, F15, toctou, transaction-guard, red-first, concurrency]
requires: ["190-01 disposition ledger (F15 row open, pending 190-02)"]
provides:
  - "F15 fixed at all three sites: leave (POST /leave), member DELETE and member PATCH demotion count other owners inside db.tx via scope.get and throw keyed lastOwnerLeaves/needOwner before mutating"
  - "Outside-tx keyed 409 mapping preserving the existing lastOwnerLeaves/needOwner wire contract verbatim"
  - "One-socket pipelined-pair concurrency harness (pipePair) proving the TOCTOU deterministically over real HTTP"
  - "4 F15 regression cells in test/membership.test.mjs (2 behavioral red-first, 1 behavioral invariant pin, 1 static in-tx contract)"
affects: ["190-05 (flips the F15 ledger row to fixed with these commits)", "190-07 (integrated gate over the suite incl. the new cells)"]
tech-stack:
  added: []
  patterns: ["in-transaction keyed-refusal guard (pushDeviceLimit/WR-02 precedent)", "single-write HTTP/1.1 pipelined pair as a deterministic same-macrotask race harness", "static source-slice contract cell for guards that HTTP cannot race on SQLite"]
key-files:
  created: []
  modified:
    - server.js
    - test/membership.test.mjs
decisions:
  - "Single-write pipelined raw-socket pair (pipePair) replaces Promise.all as the race delivery: requests on separate sockets are parsed in separate event-loop macrotasks, so each handler drains atomically and the pre-fix guard window never opens (measured: Promise.all 200/409, pipelined 200/200 + zero owners, deterministic)"
  - "PATCH×PATCH behavioral race is unobservable over HTTP on SQLite — Node dispatches a bodied pipelined request only after the previous body stream is consumed, so the second actor's membership re-read lands post-commit (measured 200/403 ownerManagedRoles x10 pre-fix); covered instead by a behavioral invariant pin + a red-first static in-tx contract cell"
  - "Keyed refusals throw inside db.tx and map outside (lastOwnerLeaves/needOwner unchanged), mirroring the WR-02 pushDeviceLimit precedent at server.js:9193-9209"
  - "Pre-tx ownerCount() calls removed from the three in-scope routes only; the sibling pre-tx ownerCount sites at server.js:8552/8637 (workspace-transfer/role-map routes) are outside this plan's scope and untouched"
metrics:
  duration: 28 min
  completed: 2026-12-17
  status: complete
actuals:
  tokens: 4800
  tasks: 2
  commits: 4
commits: 4
plan_head_before: 7b4b31fedf4c58bcdc72cfaafcff33f764f6905d
plan_head_after: ff0b24661363293c9612da726916163d54ac925d
---

# Phase 190 Plan 02: F15 In-Transaction Last-Owner Guards Summary

**One-liner:** F15 (`server.js:wsLeaveMatch.owner-count-toctou`) fixed red-first at all three membership-removal sites — leave, member DELETE and PATCH demotion now count other owners with `scope.get` inside the same `db.tx` as their membership writes, throw keyed `lastOwnerLeaves`/`needOwner` before mutating, and keep the existing 409 wire contract — proven by deterministic one-socket pipelined-pair race cells that measured `200/200` with zero surviving owners pre-fix.

## What Was Built

### Task 1 — Red-first F15 concurrent last-owner leave + in-transaction guard (tracer, tdd)

**Red** (commit `6ac357e4`): added `F15: concurrent last-owner leave keeps one owner` plus the shared `bootTwoOwners`/`ownersOf`/`pipePair` harness to `test/membership.test.mjs`. The cell boots a fresh isolated server, promotes a second owner (roster pinned at 2 owners), fires two `POST /api/workspaces/acme/leave` through ONE socket with a single write, and asserts sorted statuses `[200, 409]`, refusal code `lastOwnerLeaves`, and ≥1 surviving owner row. Measured red pre-fix: `[200, 200]` / zero owners, three consecutive runs.

**Green** (commit `8d9d3144`): the wsLeaveMatch leave route's pre-tx `ownerCount` guard was removed; inside `db.tx(async scope => { ... })` the owner count runs via `scope.get("... user_id is not ?", [ctx.ws.id, ctx.user.id])`, zero throws `Object.assign(new Error('lastOwnerLeaves'), { code: 'lastOwnerLeaves' })` before any mutation, both deletes use `scope.run`, `updateDoc` stays in-tx, and the outside-tx catch maps the keyed error to the unchanged `fail(res, 409, 'lastOwnerLeaves', ...)`.

Tracer feedback gate: the full `<verify>` chain (`--test-name-pattern='F15'` + full membership suite) re-ran green end-to-end at `8d9d3144` before expansion.

### Task 2 — Red-first F15 DELETE + PATCH demotion guards (auto, tdd)

**Red** (commit `0214c03a`):
- `F15: concurrent owner DELETE keeps one owner` — crossing owner removals via the pipelined pair; measured red pre-fix `200/200` with zero owners, ten consecutive runs.
- `F15: crossing owner PATCH demotions never orphan the workspace` — behavioral invariant pin (exactly one demotion applies, one owner survives); green by design, see Deviations for why this site cannot race behaviorally.
- `F15: the member DELETE and PATCH demotion guards count owners inside the transaction` — static source-slice contract over the `wsMemberMatch` route block: zero `ownerCount(` calls, exactly two `db.tx(async scope => {`, two in-tx `scope.get` owner counts, two keyed `needOwner` throws; measured red pre-fix on all four assertions.

**Green** (commit `ff0b2466`): member DELETE and PATCH demotion guards moved inside their transactions with `scope.get` counts excluding `target.id`, keyed `needOwner` throws before mutation, `scope.run` membership writes, outside-tx 409 mapping; the PATCH guard is gated on `row.role === 'owner' && nextRole !== 'owner'`; all permission/validation pre-checks (404 `notAMember`, 409 `removeSelfViaLeave`, 403 `ownerManagedRoles`/`ownerTransferOnly`) unchanged outside the tx.

## Red-First Observations (required by plan output)

| Cell | Pre-fix (measured) | Post-fix | Red commit | Fix commit |
|------|--------------------|----------|------------|------------|
| F15: concurrent last-owner leave keeps one owner | `[200, 200]`, 0 owners (x3 runs) | `[200, 409]` `lastOwnerLeaves`, ≥1 owner | `6ac357e4` | `8d9d3144` |
| F15: concurrent owner DELETE keeps one owner | `[200, 200]`, 0 owners (x10 runs) | `[200, 409]` `needOwner`, 1 owner | `0214c03a` | `ff0b2466` |
| F15: crossing owner PATCH demotions never orphan the workspace | green by design (invariant pin — 200/403, 1 owner) | `[200, 403]`, 1 owner | — | `ff0b2466` |
| F15: static in-tx contract (DELETE + PATCH) | all 4 assertions fail (ownerCount pre-tx, no scope) | all pass (2 tx-scopes, 2 counts, 2 throws) | `0214c03a` | `ff0b2466` |

## Why the Race Delivery Changed (measured, not assumed)

The plan's flagged assumption ("Promise.all reproduces the race deterministically") is false on the SQLite backend, proven empirically:

1. `db.get`/`db.run`/`tx` on SQLite are synchronous work under async wrappers (`db-adapter.mjs:769-786`) — a request handler with no body drains entirely within its socket-read macrotask. Two requests on separate sockets are therefore serialized handler-by-handler: Promise.all measured `[200, 409]` pre-fix (green — no race).
2. HTTP/1.1 pipelining via a **single socket write** puts both requests in one parse turn: both handlers start in the same macrotask and their continuations interleave, so both pre-tx guards read pre-mutation state before either tx serializes on the adapter's `sqliteTxTail` promise chain. Measured `[200, 200]` / 0 owners pre-fix, deterministic.
3. PATCH requests carry bodies, and Node defers a pipelined request's dispatch until the previous request's body stream is consumed — the second demotion's membership re-read lands post-commit, so its refusal arrives via `ownerManagedRoles` (403), never via the owner-count guard. Ten consecutive pre-fix runs: `200/403`, 1 owner. No HTTP delivery interleaves two bodied requests on this stack, hence the static contract cell for the DELETE/PATCH sites (the same source-slice pattern as `test/settings-client.test.mjs`).

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] Promise.all cannot reproduce the TOCTOU on SQLite**
- **Found during:** Task 1 red run — the new cell passed against the pre-fix tree (`200/409`)
- **Issue:** separate-socket requests are parsed in separate macrotasks; each handler (guard AND tx) drains atomically, so the pre-fix window never opens
- **Fix:** replaced the delivery with a single-write pipelined raw-socket pair (`pipePair`) — same real HTTP surface, both handlers proven to interleave, race reproduced deterministically; probes archived in `/tmp/opencode/f15-probe*.mjs` (session-scratch, not committed)
- **Files modified:** test/membership.test.mjs (harness only)

**2. [Rule 3 - Blocking / plan assumption invalid] PATCH×PATCH behavioral race unobservable over HTTP**
- **Found during:** Task 2 red run — the PATCH pair measured `200/403` (not `200/200`), and the 403 path survives the fix unchanged, so the plan's `[200, 409]` behavioral assertion could never turn green
- **Issue:** Node defers bodied pipelined dispatch until the previous body stream is consumed; the second actor's `ctx.membership` re-read lands after the first demotion commits and `ownerManagedRoles` refuses before any guard runs
- **Fix:** kept the crossing PATCH cell as a behavioral invariant pin (exactly one demotion applies, one owner survives) and added the red-first static in-tx contract cell as the PATCH/DELETE-site differential; both fail red pre-fix and pass green post-fix
- **Files modified:** test/membership.test.mjs

**3. [Rule 1 - Bug] Static cell sliced the route block at the wrong offset**
- **Found during:** Task 2 green run — the block boundary search started at `start + 20`, landing inside the match line itself (24-char slice, all counts 0)
- **Fix:** search for the next `pathname.match(` after the match line's newline; block measured 6003 chars with exactly 2/2/2 post-fix markers
- **Files modified:** test/membership.test.mjs (in the fix commit)

No other deviations — the leave/DELETE fix shapes match the plan's action verbatim, all existing error keys/messages/statuses unchanged, all 28 pre-existing membership cells intact.

## Known Stubs

None. The PATCH invariant-pin cell is not a stub: it asserts the real post-fix behavioral contract; the red-first differential for that site lives in the static cell, with the platform limitation measured and documented above.

## Threat Model Notes

- **T-190-03 (mitigate):** landed — all three in-scope guards count inside `db.tx(async scope => ...)` via `scope.get`, throw keyed refusals before mutation, map outside the tx; verified no `ownerCount(` call remains in the leave/DELETE/PATCH route block.
- **T-190-04 (mitigate):** landed — cells use the real `startServer` harness, two real owner accounts, real HTTP over a socket, and `withDb` owner-count inspection; the full membership suite (32 tests) runs green, so weakened/missing cells fail.
- **T-190-SC:** zero package installs, zero dependency changes — supply-chain surface unchanged.
- **Observation (out of scope):** sibling routes at `server.js:8552` and `server.js:8637` still use the pre-tx `ownerCount` shape (ownership transfer / role-mapping paths). The audit's F15 fingerprint scopes this finding to `wsLeaveMatch` and its DELETE/PATCH siblings; those two sites were not in this plan's scope and are flagged here for the owner's backlog triage.

## Verification Results

- `node --test --test-name-pattern='F15' test/membership.test.mjs` — 4/4 pass, stable across 4 consecutive runs (plus 3 repeat runs post-fix for flake-check).
- `node --test test/membership.test.mjs` — **32 tests / 32 pass / 0 fail / 0 skipped**, exit 0.
- `grep ownerCount` in the leave/DELETE/PATCH route block — no calls; helper retained at `server.js:6181` for out-of-scope routes.
- Three in-tx `scope.get` owner counts present (leave + DELETE + PATCH).
- Commit chain: `6ac357e4` (red leave) → `8d9d3144` (fix leave) → `0214c03a` (red DELETE/demotion) → `ff0b2466` (fix DELETE/PATCH) — red precedes fix per task.
- `npx eslint server.js test/membership.test.mjs` — clean; `prettier --check` clean on both files.

## Next Steps

- Plan 190-03: F17 red-first backup-run visibility predicate → flip the F17 ledger row.
- Plan 190-05: flip the F15 ledger row to `fixed` citing `8d9d3144`/`ff0b2466` + the named cells.
- Plan 190-07: integrated gate + v3.30.0 release cut (the code-bearing commits in this plan are covered by that tag per AGENTS.md release rules; do not tag mid-campaign).
- Backlog candidate: pre-tx `ownerCount` shape at `server.js:8552`/`8637` (see Threat Model Notes observation).

## Self-Check: PASSED

- `server.js` modified with three in-tx guards — FOUND (commit `ff0b2466`, `8d9d3144`)
- `test/membership.test.mjs` with 4 F15 cells — FOUND (commits `6ac357e4`, `0214c03a`, `ff0b2466`)
- Commits `6ac357e4`, `8d9d3144`, `0214c03a`, `ff0b2466` — all FOUND in `git log`
- Full membership suite 32/32 pass, exit 0 — measured
