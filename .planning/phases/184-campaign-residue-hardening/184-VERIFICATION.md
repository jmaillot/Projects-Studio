---
phase: 184-campaign-residue-hardening
verified: 2026-12-15T00:00:00Z
reverified: 2026-12-15T00:00:00Z (at 6453492b)
status: passed
score: 5/5 must-haves verified
covered_digest: v2:sha256:951c5523f7b46ee9bc56365f2ba7b1757152e6909433444dc077fcd305c0f991
covered_files:
  - .planning/phases/184-campaign-residue-hardening/184-01-PLAN.md
  - .planning/phases/184-campaign-residue-hardening/184-01-SUMMARY.md
  - server.js
  - mcp.js
  - test/logo-containment.test.mjs
  - test/mcp-gates.test.mjs
  - .planning/phases/181-mcp-gate-alignment/181-REVIEW-DISPOSITION.md
  - .planning/phases/181-mcp-gate-alignment/181-SECURITY.md
  - .planning/phases/182-logo-unlink-containment/182-REVIEW-DISPOSITION.md
  - .planning/phases/182-logo-unlink-containment/182-SECURITY.md
behavior_unverified: 0
overrides_applied: 0
re_verification:
  previous_status: passed
  previous_score: 5/5
  at_commit: 6453492b
  triggered_by: review fixes a4d462dc + 6453492b (MD-01/LW-01/LW-02)
  gaps_closed: []
  gaps_remaining: []
  regressions: []
  verdict: pass
human_verification: []
---

# Phase 184: Campaign Residue Hardening — Verification Report

**Verified at:** commit 0f427186 (main)
**Status:** PASSED

## Goal Achievement

### Observable Truths (SC1–SC5)

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| SC1 | GET-only read variant with lstat symlink refusal + realpath containment; GET route uses it; `containedLogoPath` stays pure-string; unlink semantics unchanged | ✓ VERIFIED | `containedReadableLogoPath` (server.js:15648): `containedLogoPath` first, then `fs.lstatSync(p).isSymbolicLink()` → null, then `fs.realpathSync(p)`/`realpathSync(LOGOS_DIR)` prefix containment → null on escape. `containedLogoPath` (server.js:15629) is pure string/regex/path.join — no fs calls. All 8 `containedLogoPath(` call sites unchanged; the 4 unlink sites (:10300 governance, :13788 owner DELETE, plus replace/delete-logo) unchanged. `handleLogoGet` (:15740) resolves through the read variant at :15755 and answers the identical `404 logoNotFound` on refusal. Test `SEC-05 WR-02 [T-184-01]` (logo-containment.test.mjs:341) plants a symlink inside logos/, asserts 404 logoNotFound + sentinel survives byte-identical — PASSES. |
| SC2 | `requireProjectPermInDoc` reuses `requireProjectPerm`; pre-tx content-write sites re-gate inside writeDoc's edit callback; PROJECT_PERMS literal exactly once; refusal cells unchanged | ✓ VERIFIED | `requireProjectPermInDoc` (mcp.js:3387) reuses `requireProjectPerm` — no second ladder. `const PROJECT_PERMS = ` appears exactly once (mcp.js:3355). 10 call sites inside `writeDoc` edit callbacks (create_task :1918, create_task_from_template :2085, add_comment :2219, add_subtask :2244, toggle_subtask :2275, set_dependencies :2312/2344, handoff_task :2647, remove_subtask :2679, create_tasks batch :2825). Refusal cells `projectPermDenied` (:3374) / `projectParentUnresolvable` (:3369) unchanged; Red-C1–C5 + WR-01/WR-03 cells green in the run. Structural pin IN-02 (mcp-gates.test.mjs:551) asserts ≥11 uses + single literal — PASSES. |
| SC3 | Both deletion paths capture logo after/inside the committed tx, not pre-tx | ✓ VERIFIED | Governance (:10245) and owner DELETE (:13778) both do `const deletedLogo = await db.tx(async () => { const committed = await db.get(...); const committedLogo = docLogo(committed)?.file; ...; return committedLogo; })` — capture from the committed row inside the tx, unlink after commit (`containedLogoPath` at :10300/:13788). Red-first ordering pin T-184-03 (observed red in 295400aa: "logo capture must come AFTER the deletion transaction") now green in the run. Ordinary-deletion lifecycle cells green. |
| SC4 | Red cells committed red-first (295400aa); 181/182 dispositions + SECURITY reconciled closed with 184 citations | ✓ VERIFIED | Commit 295400aa exists: "test(184): red cells… Red run: 43 tests, 39 pass, 4 fail" with the 4 reds named (WR-02 symlink GET 200, T-184-03 ordering pin, IN-02 helper absent, IN-01 loop). 181-REVIEW-DISPOSITION.md:15–16 (IN-01/IN-02 → fixed, cites 26c7f33f); 181-SECURITY.md:47 phase-184 update; 182-REVIEW-DISPOSITION.md:12,14 (WR-02 → e6624dd8, IN-02 → task 4); 182-SECURITY.md:37 T-182-08 closed + :50–51 AR-1/AR-2 RESOLVED with dates. |
| SC5 | Batch create_tasks evaluates tier per distinct project per request; refusal semantics green | ✓ VERIFIED | mcp.js:2812–2820 — single `await requireProjectPerm(ctx, proj, 'Can edit')` before the item loop, per-item re-evaluation loop removed (comment block T-184-04/181 IN-01). Structural pin IN-01 (mcp-gates.test.mjs:569) asserts the per-item pattern is gone — PASSES; Red-C4 batch refusal cell stays green in the run. |

**Score:** 5/5 truths verified

### Required Artifacts

| Artifact | Expected | Status |
|----------|----------|--------|
| `server.js` — `containedReadableLogoPath` | read variant, wired into GET route | ✓ VERIFIED |
| `server.js` — `containedLogoPath` | pure-string, 4 unlink sites unchanged | ✓ VERIFIED |
| `mcp.js` — `requireProjectPermInDoc` + 10 in-tx sites | re-gate inside writeDoc callbacks | ✓ VERIFIED |
| `server.js` :10245/:13778 | post/in-tx logo capture both delete paths | ✓ VERIFIED |
| `test/logo-containment.test.mjs`, `test/mcp-gates.test.mjs` | red-first cells (295400aa), now green | ✓ VERIFIED |
| 181/182 REVIEW-DISPOSITION + SECURITY | reconciled closed with 184 commit citations | ✓ VERIFIED |

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
|----------|---------|--------|--------|
| Full phase test contract | `node --test test/logo-containment.test.mjs test/mcp-gates.test.mjs test/mcp.test.mjs test/mcp-ops.test.mjs` | tests 154, pass 154, **fail 0** | ✓ PASS |
| Symlink-in-logos GET refusal | covered by the run (T-184-01 cell) | 404 logoNotFound, sentinel survives | ✓ PASS |
| In-tx tier re-check / batch dedup pins | covered by the run (IN-01/IN-02 structural pins) | green | ✓ PASS |

### Probe Execution

Not applicable — no probe scripts declared for this phase.

### Anti-Patterns Found

None — no TBD/FIXME/stub markers introduced in modified files.

### Human Verification Required

None. All truths verified programmatically including behavioral evidence (full run 154/154, 0 fail).

## Gaps Summary

No gaps. All five roadmap success criteria are observable in the codebase and exercised by passing tests.

## Re-Verification (post-review fixes, commit 6453492b)

**Trigger:** behavior-relevant review fixes landed after the initial verification (0f427186 → a4d462dc + 6453492b), per the 181/183 re-verification precedent. Diff scope: server.js, mcp.js, test/mcp-gates.test.mjs + 184-REVIEW-DISPOSITION.md. Re-verification mode: failed items none — full regression check of all 5 truths, deep verification of the three changed truths (SC1, SC2, SC5-pin).

### Changes reviewed (git diff 0f427186..6453492b)

- **MD-01 (closes AR-184-1):** `handleLogoGet` now opens `readableFile` with `fs.constants.O_RDONLY | fs.constants.O_NOFOLLOW` (server.js:15767), `fstatSync(fd)` (15774), and streams via `fs.createReadStream(null, { fd, start: 0 })` (15799). The fd is the only thing the read follows — `readableFile` is never re-paths after open. `containedReadableLogoPath` itself unchanged (lstat refusal + realpath containment still upstream at :15755). Kernel closes the check-then-use TOCTOU structurally. This **strengthens** SC1. All four failure paths answer the identical `fail(res, 404, 'logoNotFound', 'Logo not found')` (15753, 15758, 15771, 15784) — no oracle drift. fd released via autoClose on end/error and explicit `closeSync` on the non-file fstat path — no leak.
- **LW-01:** all **7** task-item re-check sites in mcp.js (add_comment :2221, add_subtask :2250, toggle_subtask :2285, set_dependencies :2326, handoff_task :2362, remove_subtask :2669, rename_subtask :2705) now re-resolve the item's live project inside the tx: `tasksOf(d).find(x => x.id === t.id)?.project ?? t.project` — grep count = 7, matching the disposition claim. Gate is against the LIVE project; `?? t.project` preserves the snapshot-id fallback if the task vanished mid-tx. This **strengthens** SC2 (no weakening: the gate still runs, on fresher data).
- **LW-02:** IN-02 structural pin in test/mcp-gates.test.mjs tightened from `>= 11` to exact equality `=== 11` with a comment requiring new write tools to extend the pin. Pin **passes** in the re-run.

### Re-verification truth regression check

| # | Truth | Previous | Re-check result | Status |
|---|-------|----------|-----------------|--------|
| SC1 | Read-variant containment, GET wired, unlink pure-string unchanged | ✓ | Strengthened by O_NOFOLLOW fd path (kernel-enforced, no re-path); 404 fallbacks identical logoNotFound; `containedLogoPath`/unlink sites untouched by diff | ✓ VERIFIED |
| SC2 | In-tx re-check via `requireProjectPermInDoc`, gates live project | ✓ | All 7 sites gate the LIVE project (`liveTask?.project ?? t.project`); helper + single PROJECT_PERMS literal unchanged | ✓ VERIFIED |
| SC3 | Post/in-tx logo capture both delete paths | ✓ | Diff does not touch :10245/:13778 capture blocks — regression check only | ✓ VERIFIED |
| SC4 | Red-first commits + disposition reconciliation | ✓ | 184-REVIEW-DISPOSITION.md matches code: MD-01 fixed (O_NOFOLLOW fd streaming, autoClose), LW-01 fixed (7 sites, verified count), LW-02 fixed (=== 11), IN-01/02/03 skipped with rationale | ✓ VERIFIED |
| SC5 | Batch tier per distinct project + pins | ✓ | IN-02 exact-count pin (=== 11) green in re-run; IN-01 anti-dedup pin untouched, green | ✓ VERIFIED |

### Behavioral spot-checks (re-verification)

| Behavior | Command | Result | Status |
|----------|---------|--------|--------|
| Containment + gate pins after fixes | `node --test test/logo-containment.test.mjs test/mcp-gates.test.mjs` | 43 pass, 0 fail (incl. T-184-01 symlink 404 cell, IN-02 exact-11 pin, IN-01 pin) | ✓ PASS |
| Full suite (trusted per instruction) | 3721 tests / 3687 pass / 0 fail / 34 skipped | — | ✓ PASS (trusted) |

### Re-verification verdict

**VERDICT: PASS** — 5/5 truths re-verified at 6453492b; all three review fixes (MD-01/LW-01/LW-02) strengthen the corresponding truths, no regressions, disposition file matches code.

---

_Verified: 2026-12-15_
_Verifier: gsd-verifier subagent_
