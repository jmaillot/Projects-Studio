---
phase: 186-doc-put-merge-integrity
plan: 05
subsystem: api
tags: [doc-put, merge-integrity, guest-scope, low-02, gap-closure, red-first, structured-clone]

# Dependency graph
requires:
  - phase: 186-doc-put-merge-integrity (plan 02)
    provides: the LOW-02 guest-scope pass in `mergeClientDoc` (transition-scoped validateGuestInviteShape('viewer', ...), 200 refused[] channel) being patched here
  - phase: 186-doc-put-merge-integrity (plans 01/03/04)
    provides: red-first harness + cells (test/doc-put-merge-integrity.test.mjs), LOW-03 upload ownership, wiki docs — all kept green
provides:
  - LOW-02 gap 1 (CR-02 / T-186-15) closed: fixed-point viewer scope re-validation recomputed from live `nextData.projects` — a guest re-enrolled by another guest's project restore is re-validated and its newly added project stripped with `inviteGuestProjectSingle`, order-independent
  - LOW-02 gap 2 (CR-01 / T-186-16) closed: `restoreGuest02` restores the refused project's full stored subtree (tasks + time entries, their comments, files, activity) cloned and id-deduped BEFORE the Phase 143 time seam — no subtree loss, no `timeEntryProjectArchived` hold, no `removedTimeOn` audit row
  - T-186-17 mitigated: restored rows/members cloned (`structuredClone`, index-replaced) — `storedData`/`storedDoc` never mutated in place; T-186-18 mitigated: fixed-point loop bounded to `viewerIds02.size + 1` passes
  - Regression cells `Red-LOW-02g [T-186-15]` and extended `Red-LOW-02d` (subtree scenario) in the shared suite, red pre-fix / green post-fix
affects: [verify-work re-verification of phase 186, any future phase touching mergeClientDoc or the guest one-project invariant]

# Actuals (#2632) — chars/4 over the realized diff vs plan base decbf504
actuals:
  tokens: 5393
  tasks: 3
  commits: 2

tech-stack:
  added: []
  patterns:
    - "Fixed-point validation pass: recompute derived state from live data structures on every visit (bounded pass cap) instead of precomputing maps that a repair step can invalidate"
    - "Clone-before-merge repair: `structuredClone` stored rows + fresh members arrays, index-replace, id-dedupe — in-memory stored snapshots never mutated by the merge's own repair path"

key-files:
  created: []
  modified:
    - server.js (the `[Phase 186 LOW-02]` block inside `mergeClientDoc` only)
    - test/doc-put-merge-integrity.test.mjs (extended `Red-LOW-02d`, new `Red-LOW-02g`)

key-decisions:
  - "Fixed-point loop over per-visit recompute only: the bounded outer pass (`viewerIds02.size + 1`) plus live `scopeOf02(nextData.projects)` per visit closes CR-02 regardless of viewer iteration order; refusals stay deduped per `code:project`"
  - "Subtree restore rides the existing LOW-02 restore branch (not the Phase 143 hold): restored task clones appended to `nextData.tasks` before the seam make the deletion scan see them present, so ordering — not new code in the seam — suppresses the spurious audit/hold rows (seam untouched)"
  - "Strip branch clones the whole row + members and index-replaces (not just the members array) so a `mergeList` stored-row reference can never be mutated in place"
  - "Fixture accuracy: the seed of time entry `eR` rides a second PUT — the Phase 143 seam strips `timeEntries` carried by a brand-new task node (server.js:2646-2652), so a single seed PUT would have silently dropped it"

patterns-established:
  - "Red-first gap-closure: named cells fail pre-fix for the exact gap mechanism (transcript captured), fix commit turns only those cells green"

requirements-completed: [LOW-02]

coverage:
  - id: D1
    description: "CR-02: two guests sharing pX — a PUT deleting pX and adding G2 to q returns both `inviteGuestProjectRequired pX` and `inviteGuestProjectSingle q`, pX restored with both stored members, q stripped of G2, each guest scoped to exactly one project (order-independent)"
    requirement: LOW-02
    verification:
      - kind: unit
        ref: "test/doc-put-merge-integrity.test.mjs#Red-LOW-02g [T-186-15] two guests sharing a project: deleting it while adding one guest elsewhere leaves both scoped to one project"
        status: pass
    human_judgment: false
  - id: D2
    description: "CR-01: refusing a guest-only project deletion restores the full subtree (task + time entry, comment, file, activity) for both a plain-member and an owner deletion PUT, with no `timeEntryProjectArchived` refusal and no `removedTimeOn` audit row"
    requirement: LOW-02
    verification:
      - kind: unit
        ref: "test/doc-put-merge-integrity.test.mjs#Red-LOW-02d [T-186-06] doc-PUT cannot delete a guest only project (extended subtree scenario, restore-ws)"
        status: pass
    human_judgment: false
  - id: D3
    description: "No regression across the phase surfaces: doc-put-merge-integrity + invite-hierarchy (INV-04 legacy multi-project fixture) + perm + visibility-team suites green; full phase gate `npm test` fail 0 and `npm run format:check` exit 0"
    requirement: LOW-02
    verification:
      - kind: integration
        ref: "command: node --test test/doc-put-merge-integrity.test.mjs test/invite-hierarchy.test.mjs test/perm.test.mjs test/visibility-team.test.mjs (57/57) + npm test (3757 tests, fail 0) + npm run format:check (exit 0)"
        status: pass
    human_judgment: false

# Metrics
duration: 20 min
completed: 2026-12-15
status: complete
---

# Phase 186 Plan 05: Doc-PUT + Merge Integrity — LOW-02 Gap Closure Summary

**Fixed-point guest-scope re-validation + cloned full-subtree restore in `mergeClientDoc`'s LOW-02 pass, closing the two verification gaps (CR-02 two-guest scope bypass, CR-01 refused-deletion data loss) behind red-first regression cells.**

## Performance

- **Duration:** 20 min
- **Started:** 2026-12-15T16:48:28Z
- **Completed:** 2026-12-15T17:08:47Z
- **Tasks:** 3
- **Files modified:** 2

## Accomplishments

- **Gap 1 / CR-02 (T-186-15) closed:** the precomputed `nextScopes02` scope map is gone; the viewer pass now iterates to a bounded fixed point (`pass <= viewerIds02.size + 1`, break when a full pass mutates nothing), recomputing each viewer's scope from the live `nextData.projects` on every visit. When restoring a shared deleted project re-enrolls a second guest, the next pass sees the widened scope `{pX, q}`, strips the newly added project from a cloned row with `inviteGuestProjectSingle q`, and both guests end scoped to exactly one project — regardless of viewer iteration order.
- **Gap 2 / CR-01 (T-186-16) closed:** `restoreGuest02` now restores the refused project's full stored subtree — tasks with `project === pid` (their stored time entries intact), comments of those tasks, files with `project === pid`, activity with `project === pid` — cloned (`structuredClone`) and id-deduped, appended to `nextData.*` BEFORE the Phase 143 time seam and the dependant `mergeList` calls. The deletion scan (`incomingTaskIdsT`) sees the restored tasks as present, so a plain-member refusal emits no `timeEntryProjectArchived` hold and an owner refusal emits no `removedTimeOn` audit row. The time seam code itself is untouched (ordering fix only).
- **T-186-17 mitigated:** existing-row restore and strip branches clone the row + `members` and index-replace; deleted-row restore `structuredClone`s the stored row and every subtree row — `storedData`/`storedDoc` is never mutated in place by the merge's own repair path. **T-186-18 mitigated:** the fixed-point loop is bounded and every mutation moves membership toward the stored scope; refusals remain deduped per `code:project`.
- **Regression proof (SC5):** new cell `Red-LOW-02g [T-186-15]` and the extended `Red-LOW-02d` subtree scenario fail against the pre-fix tree for the exact gap mechanisms and pass post-fix; all 8 LOW-02 cells plus controls, and the INV-04 / perm / visibility-team suites, stay green.

## Transcripts (red-first evidence)

| Stage | Log | Exit | Evidence |
| --- | --- | --- | --- |
| RED (pre-fix) | `/tmp/opencode/p186-05-t1-red.log` | 1 | `not ok 13 - Red-LOW-02d` (member PUT: dropped `aR` activity row — see Deviations note), `not ok 17 - Red-LOW-02g` (`expected a scoped inviteGuestProjectSingle refusal for q ..., got [{"code":"inviteGuestProjectRequired","project":"pX"}]`); all other cells `ok` |
| GREEN (post-fix) | `/tmp/opencode/p186-05-t2.log` | 0 | `ℹ tests 57 / pass 57 / fail 0` (doc-put-merge-integrity + invite-hierarchy + perm + visibility-team) |
| GREEN TAP check | `/tmp/opencode/p186-05-t2-tap.log` | 0 | `ok 10..17` — every `Red-LOW-02*` cell incl. `Red-LOW-02g` and `Red-LOW-02d` |
| FULL SUITE (phase gate) | `/tmp/opencode/p186-05-full-suite.log` | 0 | `ℹ tests 3757 / pass 3723 / fail 0 / skipped 34` (skips match the phase baseline) |
| FORMAT (phase gate) | `/tmp/opencode/p186-05-format.log` | 0 | prettier clean after `--write` on the two touched files only |
| Targeted re-run (Task 3) | `/tmp/opencode/p186-05-t3.log` | 0 | `ℹ tests 20 / pass 20 / fail 0` |

## Task Commits

Each task was committed atomically:

1. **Task 1: Red-first regression cells (`Red-LOW-02g` + extended `Red-LOW-02d`)** — `a2c6656e` (test, intentionally red; touches only `test/doc-put-merge-integrity.test.mjs`)
2. **Task 2: LOW-02 fixed-point scope re-validation + cloned full-subtree restore** — `48d741fc` (fix; `server.js` LOW-02 block + prettier formatting of the two touched files)
3. **Task 3: Phase gate + SUMMARY** — this file (docs commit)

## Files Created/Modified

- `server.js` — `[Phase 186 LOW-02]` block in `mergeClientDoc` reworked (block header comment, `restoreGuest02` + `appendMissingSubtree02`, fixed-point viewer loop; precomputed `nextScopes02` removed). Diff hunks confined to `@@2415`, `@@2438`, `@@2446` — the Phase 143 time seam, project hold, notif section (MED-04), LOW-01 clamp, LOW-03 upload path, locales and docs are untouched.
- `test/doc-put-merge-integrity.test.mjs` — extended `Red-LOW-02d` with the `restore-ws` subtree scenario (public guest-only `pR` carrying `tR`+`eR`, `cR`, `fR`, `aR`; plain-member + owner deletion PUTs) and new `Red-LOW-02g [T-186-15]` (`duo-ws`, two viewer guests sharing `pX`).

## Decisions Made

- **Fixed-point over per-visit recompute alone:** the plan requires both; the bounded outer pass guarantees a guest over-scoped ONLY by another guest's restore is re-validated even when iteration order visits it before the restore happens.
- **Subtree restore in the LOW-02 branch, not the 143 hold:** restored task clones land in `nextData.tasks` before the seam, so the existing deletion scan sees them present — no seam edit, no new refusal codes, no locale keys.
- **Whole-row clone on strip:** the `inviteGuestProjectSingle` strip clones the row (not just the members array) and index-replaces, so a stored-row reference aliased by `mergeList` can never be mutated in place.
- **Time-entry seeding split into a second PUT:** the seam strips `timeEntries` on brand-new task nodes (server.js:2646-2652), so `eR` is added to `tR` in a follow-up owner PUT and asserted stored (fixture errors fail loudly).

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Fixture correction: time entry `eR` seeded in a second PUT**
- **Found during:** Task 1 (while writing the extended `Red-LOW-02d` fixture)
- **Issue:** The plan's seed PUT attaches `timeEntries: [eR]` to brand-new task `tR` in the same PUT that creates it — but the Phase 143 seam strips `timeEntries` from any node without a stored prev (server.js:2646-2652), so `eR` would never reach the stored doc and the fixture's own setup assertion would fail loudly.
- **Fix:** Split the seed: PUT 1 creates `pR`/`tR`/`cR`/`fR`/`aR` (no time), PUT 2 adds `timeEntries: [{ id: 'eR', ... }]` to the now-existing `tR`; setup asserts `eR` stored with minutes 30.
- **Files modified:** test/doc-put-merge-integrity.test.mjs
- **Verification:** red transcript shows the fixture seeds cleanly and the cell fails only on the intended gap assertions
- **Committed in:** a2c6656e (Task 1 commit)

### Pre-fix redness note (checker-advisory correction, documentation only)

The plan's Task 1 narrative said the member deletion PUT pre-fix emits `timeEntryProjectArchived` and loses comments/files/activity. Empirically, bob is a NON-member of the public `pR` (`projectPermFor` → 'Can view' < 'Can edit'), so the below-manager perm gate (server.js:2273-2277) holds `tR`/`cR`/`fR` as perm-denied reserved rows and the deletion scan skips them — no `timeEntryProjectArchived` is emitted and those rows survive pre-fix. The cell is still deterministically red pre-fix via (a) the member PUT's dropped `aR` activity row (not reserved — `activityHidden` checks `reservedTasks`, which does not include perm-denied ids) and (b) the owner PUT path (admin + lead: full subtree dropped by `mergeList`, `removedTimeOn` audit row emitted for `eR`). The plan-specified fixture was kept unchanged (per the advisory: prefer correcting the note); the RED transcript above records the actual first-failure messages.

---

**Total deviations:** 1 auto-fixed (1 bug — fixture accuracy).
**Impact on plan:** The fixture split is required for the seed to behave like the documented stored state; no scope creep. All plan prohibitions honored (no precomputed scope map, no storedData mutation, no seam edits, no new codes/locales/deps, 200 refused[] channel preserved).

## Issues Encountered

None — red cells failed for the intended mechanisms on the first pre-fix run, and the fix turned them green without touching neighboring cells.

## User Setup Required

None - no external service configuration required.

## Assumptions Probed (from plan frontmatter)

- **Ordering:** viewer iteration order is not stable; the fixed-point loop makes the outcome order-independent — verified by `Red-LOW-02g` passing with the live insertion order and by transition-skip convergence (pass 1 mutates nothing).
- **Empty subtree:** `appendMissingSubtree02` appends zero rows for a project with no stored dependants (no-op); single-guest only-project deletion keeps the existing `inviteGuestProjectRequired` restore path (original `Red-LOW-02d` scope-ws assertions stay green).
- **Cloning:** restored rows/members are cloned; `Red-LOW-02-control` and the INV-04 legacy fixture confirm no behavior change for untouched paths.
- **Concurrency:** all LOW-02 state (`viewerIds02`, `scopeOf02`, `refusedScope02`, pass counter, `appendMissingSubtree02`) is function-local per request inside `mergeClientDoc`; no shared mutable module state.

## Next Phase Readiness

- Both LOW-02 gaps closed; `186-VERIFICATION.md` gap list (CR-01/CR-02) is addressed by cells `Red-LOW-02g` / extended `Red-LOW-02d` — ready for re-verification of the phase's 34 truths.
- WARNING review items WR-01..WR-06 remain dispositioned out of scope (186-REVIEW-DISPOSITION.md); untouched here.

---
*Phase: 186-doc-put-merge-integrity*
*Completed: 2026-12-15*
