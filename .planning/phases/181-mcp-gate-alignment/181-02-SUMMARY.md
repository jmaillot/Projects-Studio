---
phase: 181
plan: 02
subsystem: mcp
tags: [security, mcp, authorization, project-perms, sec-04]
requires: [injected projectPermFor/teamsOfMember createMcp deps (mcp.js:205 ← server.js:15970), findVisibleTask/findVisibleProjectRef/readableProjectIds visibility funnel, 181-01 gate suite (test/mcp-gates.test.mjs)]
provides: [requireProjectPerm tier helper + PROJECT_PERMS rank literal, tier-gated MCP content writes (create/update/move task, comments, subtasks, deps, reorder, archive/restore task, batch create), Red-C tier matrix in test/mcp-gates.test.mjs, SC4 replay transcript]
affects: [SEC-04 closure; future perm work pinned by test/perm-drift.test.mjs]
tech-stack:
  added: []
  patterns: [requireProjectPerm over the injected projectPermFor dep (zero ladder drift), stored-parent-wins tier resolution (CR-01 mirror), per-item batch tier checks (REST refusal-array posture, server.js:2313)]
key-files:
  created:
    - .planning/phases/181-mcp-gate-alignment/181-02-SUMMARY.md
  modified:
    - mcp.js
    - test/mcp-gates.test.mjs
decisions:
  - "Used the INJECTED projectPermFor dep (research's 'port verbatim' superseded — flagged-assumption correction); the only new literal is the PROJECT_PERMS rank array mirroring server.js:1854, pinned by test/perm-drift.test.mjs"
  - "Every gate reads the STORED parent project row (fail closed on unresolvable) — caller-supplied refs can never launder a below-tier write (CR-01)"
  - "A2 re-check surfaced 7 additional content-write tools beyond the plan's list (remove_subtask, rename_subtask, reorder_task, handoff_task, archive_task, restore_task + delete_comment already planned) — all gated under the same helper"
  - "SC4 replay's pre-fix revision is 181-01's final tree (00d966bc), not the last pre-181 commit (9ff475b5) — the pre-181 tree 500s on MCP initialize against the current harness/fixture; see Replay discrepancy"
metrics:
  duration: ~30 min
  completed: 2026-12-14
  tasks: 3
  commits: 2
  plan_head_before: 239ee0bf050b8106ffa5e895fcab12dca67c98a5
  plan_head_after: 10e85ae8e0fd4e5d37e96e422c7b643429c94a5f
status: complete
actuals:
  tokens: 28000
  tasks: 3
  commits: 2
---

# Phase 181 Plan 02: MCP Content-Write Tier Gate Alignment Summary

**One-liner:** Closed the medium SEC-04 finding — every MCP task/comment content write now tier-checks the STORED parent project through the injected `projectPermFor` dep ('Can edit' for tasks, 'Can comment' for comments) with `projectPermDenied` refusals mirroring the REST funnel, proven by a recorded red/green replay.

## What Was Built

- **mcp.js — `requireProjectPerm(ctx, p, minTier)`**: one helper beside `requireProjectManager`. Resolves memberTeams via the injected `teamsOfMember(ctx.ws.id, ctx.membership.user_id, ctx.membership)` (team_members by user_id ∩ p.teams — Pitfall 3), calls the injected `projectPermFor(p, member_id, memberTeams, role)` (owner/admin + lead bypass live inside the dep — never re-implemented, `grep -c 'function projectPermFor' mcp.js` = 0), and compares ranks over a single local `PROJECT_PERMS = ['Can view', 'Can comment', 'Can edit', 'Full access']` literal (verbatim mirror of server.js:1854, count = 1, pinned by test/perm-drift.test.mjs). Refusal leads with the REST code: `projectPermDenied: task/comment writes on this project require <minTier> (caller tier: <tier>)`.
- **Gated tools (16 `requireProjectPerm` call sites)**: create_task (birth project, 'Can edit'), update_task / move_task / archive_task / restore_task / reorder_task (stored parent, 'Can edit'), add_comment / delete_comment (stored parent, 'Can comment'), add_subtask / toggle_subtask / remove_subtask / rename_subtask / set_dependencies / handoff_task (stored parent, 'Can edit'), create_tasks (per-item loop, 'Can edit'). Visibility funnel (canReadProject/readableProjectIds/findVisibleTask/findVisibleProjectRef) and canWrite untouched. log_time was already gated (Phase 143, ≥ 'Can edit' via the same dep). No `delete_task` tool exists (A2 resolved — grep of tool registrations found none).
- **test/mcp-gates.test.mjs — Red-C tier matrix**: tier states minted by a pre-boot `patchTierPerms` on the fixture DB (p_open per-member perms; p_publicgain `team:engA` 'Can view'). Six red cells (C1 create, C2 see≠write comment, C3 update/move, C4 batch, C5 stored-parent, C-boundary comment/edit line) + seven parity positives (lead Full access, team-link default Can edit, Can-comment comments, Can-edit member, owner/admin bypass, explicit-entry pairing). Every refusal asserts the `mcp.<tool>.error` audit row; rate-limit budget ≤ 4 calls/key.

## Red Transcript (Task 1, verbatim against pre-tier mcp.js — commit 2c35b26d)

```
ℹ tests 23
ℹ pass 17
ℹ fail 6
✖ Red-C1 [T-181-07]: a Can-view-tier key cannot create_task — refusal carries projectPermDenied
✖ Red-C2 [T-181-08]: a caller with no perms entry (off both lists — see ≠ write) cannot add_comment
✖ Red-C3 [T-181-07]: a Can-view-tier key cannot update_task or move_task
✖ Red-C4 [T-181-09]: a Can-view-tier batch create_tasks refuses with projectPermDenied (per-item posture)
✖ Red-C5 [T-181-10]: the tier reads the task's STORED parent project, not the caller's other grants (CR-01)
✖ Red-C-boundary [T-181-07]: a Can-comment-tier key cannot create_task (the comment/edit boundary)
```

All six red cells bit on their `ok === false` / `projectPermDenied` assertions; Red-A/Red-B (181-01) and all 17 positive cells stayed green. Post-fix: **23/23 pass, fail 0**.

## SC4 replay

This is a **recorded one-time replay** proving SC4 falsifiability (T-180-11 procedure). It is **not a committed CI step** and left the working tree unmodified (sha256-restored, `git status --porcelain -- mcp.js` empty).

**Pre-fix revision resolved BY CONTENT, not commit adjacency** (both gate symbols probed):

| Revision | requireProjectPerm | requireProjectManager | verdict |
|---|---|---|---|
| 10e85ae8 (HEAD, this plan) | 16 | 6 | fixed tree |
| 00d966bc (181-01 final) | **0** | 6 | **chosen pre-fix for the tier layer** |
| 9ff475b5 (last pre-181) | 0 | 0 | pre-181 (raw-lookup probe = 3, present) |

Child of the chosen pre-fix (10e85ae8) declares the gate: requireProjectPerm = 16. The content probe confirms 00d966bc lacks the tier gate (`requireProjectPerm` = 0) while carrying 181-01's manager gate — the exact isolation needed for SC4's viewer-task-write half.

### Replay discrepancy

The plan's step-1 probe (a fully pre-181 revision, `9ff475b5`) was tested first and **abandoned as the red base**: at that revision the MCP surface errors in `before()` — `initialize → 500 Internal server error` — so all 23 cells fail for harness-incompatibility reasons, not because the tier gate is absent (that tree predates the current createMcp deps/fixture contract). Per the discrepancy protocol, presenting that run as the red would prove nothing about the tier layer. SC4 is therefore proven **layer-wise**: the red is 181-01's final tree, in which both plans' named scenarios split exactly as designed — Red-A (invisible-project write, 181-01's layer) is GREEN (its gate is present) while Red-C (viewer task write, this plan's layer) is RED (its gate is absent). Both SC4 halves are covered across 181-01's replay (invisible-project write red pre-181-01) and this replay (viewer task write red pre-181-02); the two plans' gates are independent layers of the same alignment.

### transcript 1 — fixed tree (green)

```
node --test test/mcp-gates.test.mjs
ℹ tests 23  ℹ pass 23  ℹ fail 0
✔ Red-A1/A3 (181-01 invisible-project cells)   ✔ Red-C1/C2 (viewer task write / see≠write comment)
```

### transcript 2 — verified pre-fix tree `00d966bc` (red)

```
git checkout 00d966bc6c55b03f5ce16f63df6db3534eadc17c -- mcp.js
probes: requireProjectPerm=0 requireProjectManager=6
node --test test/mcp-gates.test.mjs
ℹ tests 23  ℹ pass 17  ℹ fail 6
✖ Red-C1 … projectPermDenied assertion bites (pre-fix the call SUCCEEDS)
✖ Red-C2, Red-C3, Red-C4, Red-C5, Red-C-boundary — same shape
✔ Red-A1/A3 + all positives stay green (181-01's layer intact — the layers are independent)
```

### transcript 3 — restored tree (green)

```
git checkout HEAD -- mcp.js
ℹ tests 23  ℹ pass 23  ℹ fail 0
```

### sha256

- before (committed fixed mcp.js): `c826c8d6e9fb5fab1fa352e78226957012f95fcfbca517c42866d5634a11d238`
- after restore: `c826c8d6e9fb5fab1fa352e78226957012f95fcfbca517c42866d5634a11d238` — byte-identical
- `git status --porcelain -- mcp.js` → empty (exit 0)

## Measured test counts

- Red-C cells: **6** (C1–C5 + boundary) — red pre-fix, green post-fix
- Tier positive cells: **7**
- Gate suite post-fix: **23/23** (Red-A 3 + Red-B 2 + Red-C 6 + setup 1 + positives 11)
- Full project suite (`npm test`): **3699 tests, 3665 pass (34 skipped by design), fail 0** — including test/mcp.test.mjs, test/perm-drift.test.mjs, test/visibility-team.test.mjs: no regressions

## A2 resolution

- `grep -n "name: '"` + tool-registration sweep over mcp.js: **no `delete_task` tool exists**; the sweep surfaced `remove_subtask`, `rename_subtask`, `reorder_task`, `handoff_task`, `archive_task`, `restore_task` as additional ungated content writes — all now gated under the same helper (Pitfall 5, same channel, marginal cost). `log_time` was already gated (Phase 143). Template instantiation tools create NEW projects (181-01 project-write territory) and were not tier-gated.
- Research correction honored: the injected `projectPermFor` dep is used; **no verbatim port** (`grep -c 'function projectPermFor' mcp.js` = 0).

## Commits

| Task | Commit | Description |
| ---- | ------ | ----------- |
| 1 | 2c35b26d | test(181-02): add red tier-matrix regression tests (expected failing pre-fix) |
| 2 | 10e85ae8 | feat(181-02): enforce projectPermFor content tiers on MCP task/comment writes |
| 3 | (this commit) | docs(181-02): SC4 replay transcript + SUMMARY |

## Deviations from Plan

**1. [Rule 3 - Blocking] SC4 replay base: pre-181 revision unusable as red (see Replay discrepancy)**
- **Found during:** Task 3
- **Issue:** `9ff475b5` (fully pre-181) 500s on MCP initialize against the current harness — red run proves nothing.
- **Fix:** Layer-wise proof: red = 181-01 final tree `00d966bc` (requireProjectPerm=0, manager gate present). Both SC4 halves covered across the two plans' replays.
- **Files modified:** none (replay-only)

**2. [Rule 2 - Missing critical functionality] 7 additional content-write tools gated (A2)**
- **Found during:** Task 2
- **Issue:** remove/rename subtask, reorder, handoff, archive/restore task were ungated bypass channels around the four named tools (T-181-09).
- **Fix:** Same `requireProjectPerm` helper on each, stored-parent tier.
- **Files modified:** mcp.js — Commit 10e85ae8

## Verification

- `node --test test/mcp-gates.test.mjs` — ℹ fail 0 (23/23)
- `node --test test/mcp.test.mjs test/perm-drift.test.mjs` — 78/78
- `npm test` — 3699 tests, fail 0
- `grep -c 'function projectPermFor' mcp.js` → 0 (no re-implementation)
- `grep -cF "['Can view', 'Can comment', 'Can edit', 'Full access']" mcp.js` → 1 (single rank literal)
- `grep -c 'requireProjectPerm' mcp.js` → 16 (1 definition + 15 call sites)
- Replay sha256 byte-identity → proven; `git status --porcelain -- mcp.js` → empty
- Zero new dependencies (milestone standing constraint, T-181-SC honored)

## Self-Check: PASSED

- mcp.js gates — FOUND (commit 10e85ae8; verify greps passed)
- test/mcp-gates.test.mjs Red-C matrix — FOUND (commit 2c35b26d; 23/23 green)
- Replay artifacts — FOUND (transcripts + 2 sha256 values in this SUMMARY)
- Commits 2c35b26d / 10e85ae8 present in worktree log — FOUND

## Threat Flags

None — no new attack surface introduced; the plan's threat register (T-181-07…13, T-181-SC) is fully mitigated in-code and pinned by tests.
