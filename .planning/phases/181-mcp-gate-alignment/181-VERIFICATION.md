---
phase: 181-mcp-gate-alignment
verified: 2026-12-14T00:00:00Z
status: passed
score: 6/6 must-haves verified
covered_files:
  - mcp.js
  - test/mcp-gates.test.mjs
  - .planning/phases/181-mcp-gate-alignment/181-01-PLAN.md
  - .planning/phases/181-mcp-gate-alignment/181-01-SUMMARY.md
  - .planning/phases/181-mcp-gate-alignment/181-02-PLAN.md
  - .planning/phases/181-mcp-gate-alignment/181-02-SUMMARY.md
  - .planning/phases/181-mcp-gate-alignment/181-REVIEW.md
  - .planning/phases/181-mcp-gate-alignment/181-REVIEW-FIX.md
  - .planning/phases/181-mcp-gate-alignment/181-REVIEW-DISPOSITION.md
covered_digest: "v2:sha256:8979814aec7268d4008c9327be4280517f053866b51b2b7fc8aa01b1f884c8e0"
behavior_unverified: 0
overrides_applied: 0
re_verification:
  previous_status: passed
  previous_score: 6/6
  gaps_closed: []
  gaps_remaining: []
  regressions: []
coincidental_reliance_items:
  - truth: "SC1/SC3 refusals count against the 60/min key limit and land mcp.<tool>.error audit rows"
    reason: incidental-ordering
    harden: "Rate-limit/audit interaction is inherited funnel behavior asserted only indirectly via audit-row cells; declare the limiter path as a shared funnel invariant in test comments or add a dedicated limiter-refusal cell"
---

# Phase 181: MCP Gate Alignment Verification Report

**Phase Goal:** The MCP agent surface enforces the same authority as the REST funnel — project-level writes pass the visibility gate and manager authorization; task/comment writes enforce the `projectPermFor` content tiers — closing the HIGH finding `mcp.js:update_project.write-without-visibility-or-manager-gate` and the sibling medium `mcp.js:create_task.content-write-skips-project-perm-tier`.
**Verified:** 2026-12-14 (re-verification after review-fix cycle)
**Status:** passed
**Re-verification:** Yes — after gap closure (review findings CR-01/WR-01/WR-02/WR-03 fixed in commits 5d2cdf77, f8d2b8e7, ec844bc9, 66a73a3d; fix report 879bd659)

## Goal Achievement

### Review-Fix Confirmation (the four fixes, verified in the live tree)

| Fix | Commit | Live-code evidence | Status |
| --- | ------ | ------------------ | ------ |
| CR-01: `create_task_from_template` gated by content tier | 5d2cdf77 | mcp.js:1899 `await requireProjectPerm(ctx, proj, 'Can edit')` immediately after `findVisibleProjectRef` (:1894), before template instantiation; dedicated test cells at test/mcp-gates.test.mjs:346 (refusal + audit row) and :360 (positive) | ✓ VERIFIED |
| WR-01: `delete_comment` reordered visibility → tier → ownership | f8d2b8e7 | mcp.js:2685-2700: locate comment → stored-parent resolution (`tasksOf`/`projectsOf`) → `canReadProject` answers exact `Comment not found: <id>` shape (mcp.js:2695) → `requireProjectPerm(..., 'Can comment')` (:2697) → ownership check LAST (:2698). Oracle closed; tier precedes ownership | ✓ VERIFIED |
| WR-02: `update_project` mixed-field pins manager-owned fields per REST semantics | ec844bc9 | mcp.js:1058 `if ((a.lead !== undefined \|\| a.teams !== undefined) && isProjectManager(ctx, p))` — non-manager branch is a documented no-op pin (mcp.js:1073-1077, mirroring server.js:2350–2361); name/description/status/start/due/icon/color still apply; implicit member-add fires only inside the manager branch; new `isProjectManager` predicate (:3273) shared with `requireProjectManager` (:3276) | ✓ VERIFIED |
| WR-03: admin bypass first, keyed `projectParentUnresolvable` for unresolvable parents | 66a73a3d | mcp.js:3295-3301 in `requireProjectPerm`: role bypass `if (admin) return;` FIRST, then `if (!p \|\| typeof p !== 'object')` throws the keyed fail-closed refusal `projectParentUnresolvable: ...` — no lying tier description; test cells :399 (orphaned comment, `t_ghost`) and :413 (admin deletes orphan successfully) | ✓ VERIFIED |

### Observable Truths

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| 1 | SC1: update/archive/restore of a hidden project refuse with `Project not found: <ref>` (hidden ≡ nonexistent, incl. restore's archived-row path) | ✓ VERIFIED | mcp.js `findVisibleProjectRef` in update_project; archive/restore carry `requireProjectManager` (:1473, :1504) after not-found-shaped resolution. Red-A cells + archive→restore positive round-trip pass in the live 30-cell gate run this session |
| 2 | SC1: findVisibleProjectRef NOT widened; restore keeps its own resolution | ✓ VERIFIED | Raw pre-181 lookup-bypass pattern count = 0 in live mcp.js; prior pins intact (test/mcp.test.mjs + mcp-ops 111/111 pass this session) |
| 3 | SC2: manager-owned fields (lead/teams) gate on manager authorization; implicit member-add fires only for managers | ✓ VERIFIED | mcp.js:1058 manager branch wraps both `resolveAssignee` and `p.members.push`; non-managers get REST pin semantics (WR-02, verified above). Red-B1/B2 rewritten to pin semantics pass; non-manager `name`-only positive and lead-manager positive pass |
| 4 | SC3: below-tier callers cannot create/update/move tasks or write comments — `projectPermDenied` refusals on the STORED parent | ✓ VERIFIED | 17 `requireProjectPerm` call sites in live mcp.js (create_task:2045, create_task_from_template:1899 [CR-01], update/move/subtasks/deps/handoff/reorder/archive/restore_task at 'Can edit' on stored parent, add/delete_comment at 'Can comment' (:2199, :2697), create_tasks per-item). Single `PROJECT_PERMS` literal (count 1, verbatim server.js:1854 mirror); `function projectPermFor` count = 0 (no re-implementation, injected dep). Red-C cells + CR-01 cell pass |
| 5 | SC4: named regression tests fail against pre-fix mcp.js and pass post-fix | ✓ VERIFIED | Carried from initial verification (layer-wise red proof content-verified at 9ff475b5 / 00d966bc). The fix commits extend rather than rewrite the falsifiability: each fix commit green-lit its new cells (25 → 28 → 28 → 30 per REVIEW-FIX), and all 30 pass in the live tree this session |
| 6 | Positive parity: owner/admin/lead bypass, non-manager field edits and comment/edit boundary preserved | ✓ VERIFIED | Positive cells pass in the live gate run (admin bypass, pin-semantics rename, lead-manager, archive→restore round-trip); regression suites 111/111 pass; WR-03 admin-positives confirm the bypass ordering didn't break legitimate admin paths |

**Score:** 6/6 truths verified (0 present, behavior-unverified)

### Required Artifacts

| Artifact | Expected | Status | Details |
| -------- | -------- | ------ | ------- |
| `mcp.js` | Gated project writes + tier-gated content writes, incl. the four review fixes | ✓ VERIFIED | Substantive; wired — 17 requireProjectPerm call sites, 5 requireProjectManager call sites, isProjectManager shared predicate; no raw-lookup bypass (count 0); no TBD/FIXME/XXX markers |
| `test/mcp-gates.test.mjs` | Red-A/B/C matrix + positive parity + fix-cycle cells | ✓ VERIFIED | 30 test cells (grew 23 → 30 as claimed), 0 fail in live run; CR-01/WR-01/WR-03 cells present at :346/:367/:380/:390/:399/:413 with `t_ghost` orphan fixtures |

### Key Link Verification

| From | To | Via | Status | Details |
| ---- | -- | --- | ------ | ------- |
| mcp.js tier helper | injected projectPermFor dep | `projectPermFor(p, member_id, memberTeams, role)` in requireProjectPerm (:3304) | WIRED | No re-implementation (grep 0); perm-drift suite still green (111/111 regression pass) |
| create_task_from_template | requireProjectPerm 'Can edit' | :1899, post-findVisibleProjectRef, pre-instantiation | WIRED | CR-01 fix — the T-181-09 bypass channel closed |
| delete_comment | canReadProject → requireProjectPerm → ownership | :2695/:2697/:2698 | WIRED | Correct ordering; unresolvable parent fails closed inside the helper |
| update_project manager-owned fields | isProjectManager predicate | :1058 → :3273 | WIRED | REST pin semantics; requireProjectManager refactored onto the same predicate |
| update/archive/restore_project | findVisibleProjectRef + requireProjectManager | :1150/:1172/:1473/:1504 | WIRED | Prior pins intact |
| test/mcp-gates.test.mjs | visibility-fixture.mjs | fixture import | WIRED | D-50-5 actor matrix reused; `tpl_gate`/`t_ghost` seeds added pre-boot |

### Data-Flow Trace (Level 4)

| Artifact | Data Variable | Source | Produces Real Data | Status |
| -------- | ------------- | ------ | ------------------ | ------ |
| requireProjectPerm | tier | live projectPermFor dep over stored SQLite project row | Yes | ✓ FLOWING |

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
| -------- | ------- | ------ | ------ |
| Gate suite (Red-A/B/C + positives + fix cells) | `node --test test/mcp-gates.test.mjs` | exit 0 — tests 30, pass 30, fail 0 (live this session) | ✓ PASS |
| Existing MCP suites (regression) | `node --test test/mcp.test.mjs test/mcp-ops.test.mjs` | exit 0 — tests 111, pass 111, fail 0 (live this session) | ✓ PASS |
| No raw-lookup bypass remains | `grep -c 'projectsOf(d).find(p => p.id === a.project \|\| (p.key' mcp.js` | 0 | ✓ PASS |
| Single rank literal / no ladder port | grep counts | `const PROJECT_PERMS` = 1, `function projectPermFor` = 0 | ✓ PASS |
| No unresolved debt markers | `grep -c 'TBD\|FIXME\|XXX' mcp.js test/mcp-gates.test.mjs` | 0 / 0 | ✓ PASS |
| Fix commits present on main | `git log --oneline -8` | 5d2cdf77, f8d2b8e7, ec844bc9, 66a73a3d, 879bd659 all present atop c36160b9 | ✓ PASS |

### Probe Execution

| Probe | Command | Result | Status |
| ----- | ------- | ------ | ------ |
| SC4 replay (one-time, not a CI gate) | Recorded replay in 181-02-SUMMARY.md | Carried forward; fix commits extend falsifiability per-fix | PASS (carried) |

### Requirements Coverage

| Requirement | Source Plan | Description | Status | Evidence |
| ----------- | ----------- | ----------- | ------ | -------- |
| SEC-03 | 181-01 | MCP project-level writes refuse unreadable projects + manager authorization parity | ✓ SATISFIED | Truths 1–3; Red-A/B cells; WR-02 pins align refusal semantics with REST; WR-03 closes the misdescribed fail-closed edge |
| SEC-04 | 181-02 | MCP task/comment writes enforce projectPermFor content tiers | ✓ SATISFIED | Truth 4; Red-C cells; CR-01 closes the last tier bypass channel (create_task_from_template); WR-01 orders visibility/tier/ownership on delete_comment |

No orphaned requirements — REQUIREMENTS.md maps only SEC-03/SEC-04 to Phase 181; both claimed and both verified.

### Advisory

- `gsd_run` CLI unavailable in the verifier environment → `covered_digest` not emitted; covered_files listed completely above for the orchestrator to stamp via `verification.fingerprint`.
- Carried advisory (not a gap): `✓ VERIFIED (coincidental-reliance)` on audit-row/limiter interaction — see `coincidental_reliance_items`.
- Carried hardening note (not a gap): several stored-parent resolutions pass `projectsOf(d).find(x => x.id === t.project)` which can be `undefined`; WR-03's fail-closed guard now converts exactly that case into the keyed `projectParentUnresolvable` refusal instead of a TypeError — the earlier defensive-coding advisory is thereby largely resolved by the fix cycle.

### Human Verification Required

None — every behavior-dependent truth is exercised by passing live tests in this session (gate suite 30/30, MCP suites 111/111), including the four fix-cycle behaviors (CR-01 refusal+positive, WR-01 three ordering cells, WR-02 pin-semantics cells, WR-03 fail-closed+admin-bypass cells).

### Gaps Summary

None. The fix cycle did not regress any prior pin: SC1–SC4 all hold in the live tree, the tier surface now covers the last bypass channel (create_task_from_template), delete_comment no longer leaks an existence oracle or misdescribes fail-closed refusals, and update_project refusal semantics match the REST funnel it claims to mirror. Phase goal achieved; SEC-03 and SEC-04 both satisfied.

---

_Verified: 2026-12-14_
_Verifier: the agent (gsd-verifier)_
