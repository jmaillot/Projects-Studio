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
covered_digest: "v2:sha256:c84217d6cc30e0a162c98c6fab2b8b830b4e1e4aee4cecb767000b398d232739"
behavior_unverified: 0
overrides_applied: 0
coincidental_reliance_items:
  - truth: "SC1/SC3 refusals count against the 60/min key limit and land mcp.<tool>.error audit rows"
    reason: incidental-ordering
    harden: "Rate-limit/audit interaction is inherited funnel behavior asserted only indirectly via audit-row cells; declare the limiter path as a shared funnel invariant in test comments or add a dedicated limiter-refusal cell"
---

# Phase 181: MCP Gate Alignment Verification Report

**Phase Goal:** The MCP agent surface enforces the same authority as the REST funnel — project-level writes pass the visibility gate and manager authorization; task/comment writes enforce the `projectPermFor` content tiers — closing the HIGH finding `mcp.js:update_project.write-without-visibility-or-manager-gate` and the sibling medium `mcp.js:create_task.content-write-skips-project-perm-tier`.
**Verified:** 2026-12-14 (initial verification)
**Status:** passed
**Re-verification:** No — initial verification

## Goal Achievement

### Observable Truths

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| 1 | SC1: update/archive/restore of a hidden project refuse with `Project not found: <ref>` (hidden ≡ nonexistent, incl. restore's archived-row path and error text) | ✓ VERIFIED | mcp.js:1034 `findVisibleProjectRef(ctx, a.project, doc)` in update_project; mcp.js:1465-1466 in archive_project; restore_project mcp.js:1494-1500 three-step locate→`canReadProject`→archived-check→`requireProjectManager`, all not-found-shaped. Behavioral: Red-A1/A2/A3 cells pass in `node --test test/mcp-gates.test.mjs` (23/23, run live this session) |
| 2 | SC1: findVisibleProjectRef NOT widened — restore has its own resolution | ✓ VERIFIED | mcp.js findVisibleProjectRef unchanged (raw pre-181 lookup pattern count 0; helper refuses archived rows — list_tasks still routes through it at :1520); restore_project carries its own locate loop |
| 3 | SC2: non-manager cannot set lead/teams; implicit member-add fires only past requireProjectManager, gate BEFORE resolveAssignee | ✓ VERIFIED | mcp.js:1055 `if (a.lead !== undefined || a.teams !== undefined) requireProjectManager(ctx, p);` precedes `resolveAssignee` (:1057) and the members.push (:1058). Behavioral: Red-B1/B2 + stored-row invariance assertions pass |
| 4 | SC3: below-tier callers cannot create/update/move tasks or write comments — `projectPermDenied` refusals on the STORED parent | ✓ VERIFIED | mcp.js:3258 `requireProjectPerm` uses the injected `projectPermFor`/`teamsOfMember` deps (no re-implementation: `grep -c 'function projectPermFor' mcp.js` = 0) with the single PROJECT_PERMS literal (count = 1, verbatim server.js:1854 mirror). 15 call sites: create_task:2028 (birth project), update/move/subtasks/deps/handoff/reorder/archive/restore_task at 'Can edit' on `projectsOf(d).find(x => x.id === t.project)` (stored parent), add/delete_comment at 'Can comment' (:2182, :2669), create_tasks per-item (:2630). Behavioral: Red-C1–C5 + boundary cells pass |
| 5 | SC4: named regression tests fail against pre-fix mcp.js and pass post-fix | ✓ VERIFIED | Content-verified independently by this verifier: `git show 9ff475b5:mcp.js` → requireProjectPerm=0, requireProjectManager(ctx,p)=0, raw-lookup bypass pattern=3 (fully pre-fix); `00d966bc` → rp=0, mgr=3, raw=0 (pre-tier layer); HEAD `10e85ae8` → rp=16, mgr=3, raw=0. Red transcripts recorded in both SUMMARYs; both plans' named scenarios covered layer-wise |
| 6 | Positive parity: owner/admin/lead bypass, non-manager field edits and comment/edit boundary preserved | ✓ VERIFIED | 11 positive cells in test/mcp-gates.test.mjs pass; test/mcp.test.mjs + test/mcp-ops.test.mjs 111/111 pass live (visibility pins :414/:513, hidden-parity pins intact) |

**Score:** 6/6 truths verified (0 present-behavior-unverified)

### SC4 Deviation Soundness (independently assessed)

The executor's layer-wise red proof is **sound**:

1. **Pre-181 revision 9ff475b5** is content-verified fully pre-fix (both gate symbols absent, 3 raw bypass lookups present) — the SUMMARY's claim of what that revision contains is true.
2. **Layer-wise red at 00d966bc** is red at exactly the layer plan 181-02 touched: the tier gate symbol `requireProjectPerm` = 0 while the harness-compatible manager gate (mgr=3) is present, so Red-C cells fail on their assertions rather than on harness errors — a valid red for the tier layer.
3. **The other SC4 half** (invisible-project write) went red in 181-01's own replay against commit 3ddf45ca's tree (pre-181-01-fix), per the captured transcript; content probes confirm the fix commits introduced the gates.
4. The claimed 500-on-initialize for 9ff475b5 could not be re-run without a destructive checkout, but the layer-wise proof does not depend on that claim; it is corroborated by the phase-181 dependency changes (createMcp deps/fixture contract introduced in 181).

### Required Artifacts

| Artifact | Expected | Status | Details |
| -------- | -------- | ------ | ------- |
| `mcp.js` | Gated project writes + tier-gated content writes | ✓ VERIFIED | Substantive (real gates, not stubs); wired — 15 requireProjectPerm call sites, 3 requireProjectManager in project-write tools; no raw-lookup bypass remains (count 0) |
| `test/mcp-gates.test.mjs` | Red-A/Red-B/Red-C matrix + positive parity cells | ✓ VERIFIED | 23 tests, fail 0 live this session; 12 audit-row assertion references; extends (not forks) the 181-01 harness |

### Key Link Verification

| From | To | Via | Status | Details |
| ---- | -- | --- | ------ | ------- |
| mcp.js tier helper | injected projectPermFor dep (mcp.js:205 ← server.js:15970) | `projectPermFor(p, member_id, memberTeams, role)` call in requireProjectPerm | WIRED | No re-implementation (grep 0); perm-drift suite green |
| create_task/update_task/move_task/add_comment + adjacent writes | requireProjectPerm | call sites :2028–:2719 | WIRED | All on stored-parent rows; per-item batch check present |
| update/archive_project | findVisibleProjectRef + requireProjectManager | :1034/:1055, :1465-1466 | WIRED | Pre-transaction resolution (add_milestone precedent) |
| restore_project | canReadProject on archived row | :1496 | WIRED | findVisibleProjectRef untouched |
| test/mcp-gates.test.mjs | visibility-fixture.mjs | fixture import | WIRED | D-50-5 actor matrix reused |

### Data-Flow Trace (Level 4)

| Artifact | Data Variable | Source | Produces Real Data | Status |
| -------- | ------------- | ------ | ------------------ | ------ |
| requireProjectPerm | tier | live projectPermFor dep over stored SQLite project row | Yes | ✓ FLOWING |

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
| -------- | ------- | ------ | ------ |
| Gate suite (Red-A/B/C + positives) | `node --test test/mcp-gates.test.mjs` | exit 0 — tests 23, pass 23, fail 0 | ✓ PASS |
| Existing MCP suites (regression) | `node --test test/mcp.test.mjs test/mcp-ops.test.mjs` | exit 0 — tests 111, pass 111, fail 0 | ✓ PASS |
| No raw-lookup bypass remains | `grep -c 'projectsOf(d).find(p => p.id === a.project \|\| (p.key' mcp.js` | 0 | ✓ PASS |
| Single rank literal / no ladder port | grep counts | PROJECT_PERMS=1, function projectPermFor=0 | ✓ PASS |
| Pre-fix content resolution | `git show {9ff475b5,00d966bc}:mcp.js \| grep -c …` | rp=0/raw=3 and rp=0/mgr=3/raw=0 as claimed | ✓ PASS |

### Probe Execution

| Probe | Command | Result | Status |
| ----- | ------- | ------ | ------ |
| SC4 replay (not a CI gate) | Recorded one-time replay in 181-02-SUMMARY.md (sha256-restored) | 3 transcripts, byte-identical restore; working tree clean (`git status --porcelain mcp.js` empty this session) | PASS |

### Requirements Coverage

| Requirement | Source Plan | Description | Status | Evidence |
| ----------- | ----------- | ----------- | ------ | -------- |
| SEC-03 | 181-01 | MCP project-level writes refuse unreadable projects + manager authorization parity | ✓ SATISFIED | Truths 1–3; gate suite Red-A/B cells |
| SEC-04 | 181-02 | MCP task/comment writes enforce projectPermFor content tiers | ✓ SATISFIED | Truth 4; Red-C cells |

No orphaned requirements — REQUIREMENTS.md maps only SEC-03/SEC-04 to Phase 181, both claimed and both verified.

### Anti-Patterns Found

| File | Line | Pattern | Severity | Impact |
| ---- | ---- | ------- | -------- | ------ |
| (none) | — | No TBD/FIXME/XXX/PLACEHOLDER markers in mcp.js or test/mcp-gates.test.mjs; no empty implementations | — | — |

### Advisory

- `gsd_run` CLI unavailable in the verifier environment → `covered_digest` could not be computed via `verification.fingerprint`; covered_files listed manually above. This is a tooling note, not a codebase finding.
- Minor hardening note (advisory, not a gap): several stored-parent resolutions pass `projectsOf(d).find(x => x.id === t.project)` which can be `undefined`; `requireProjectPerm` would then throw a TypeError rather than a `toolError` — still fail-closed (refusal), but a defensive not-found refusal would be cleaner.

### Human Verification Required

None — every behavior-dependent truth is exercised by passing live tests in this session (gate suite 23/23, MCP suites 111/111).

### Gaps Summary

None. Phase goal achieved: hidden ≡ nonexistent parity on all three project-write paths, manager authorization on manager-owned fields, and REST-parity `projectPermDenied` tier enforcement across 15 content-write call sites — with recorded, content-verified red/green falsifiability (SC4) and zero regressions in the existing suites.

---

_Verified: 2026-12-14_
_Verifier: the agent (gsd-verifier)_
