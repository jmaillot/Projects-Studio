---
phase: 186-doc-put-merge-integrity
plan: 02
subsystem: server-merge-authorization
tags: [doc-put, guest-scope, allowInviteGuests, mergeClientDoc, validateGuestInviteShape, red-first]
requires: [186-01]
provides:
  - "Admin-rank allowInviteGuests clamp in the mergeClientDoc project loop (LOW-01)"
  - "Transition-scoped guest scope invariant after the merge project loop (LOW-02)"
affects: [186-03]
tech-stack:
  added: []
  patterns: ["transition-scoped invariant pass (only changed scope sets validated)", "surgical revert via shared inline restore step + 200 refused[] channel", "admin-rank silent pin (no refusal, no locale key)"]
key-files:
  created:
    - "test/doc-put-merge-integrity.test.mjs LOW-01/LOW-02 cells + setupLow01/setupScope/reseedScopeGuest fixtures (appended to the 186-01 shared harness)"
  modified:
    - server.js
decisions:
  - "LOW-01 is a silent pin (no refusal, no locale key) — matches the existing manager-field pins (A5)"
  - "LOW-02 is transition-scoped: only viewers whose project-membership set changed in this PUT are validated — preserves the legacy INV-04 direct-DB multi-project fixture (A4)"
  - "Scope sets use the FULL stored/next project lists, never hiddenProjects-filtered — a below-manager lead cannot widen a guest whose real existing project is private-hidden (Red-LOW-02e)"
  - "Surgical revert: strip only the guest id from newly-added rows; shared restoreGuest02 re-adds the guest or re-inserts the stored project row verbatim + projOrder mergeIds (held-delete pattern); post-revert non-empty guard (Red-LOW-02f)"
  - "Refusals deduped per code:project; payload carries { code, project } only"
metrics:
  duration: ~50 min
  completed: 2026-12-15T15:48:15Z
status: complete
actuals:
  tokens: 5800
  tasks: 2
  commits: 5
plan_head_before: 3af3b6aa
plan_head_after: 7fa253b3
commits: 5
---

# Phase 186 Plan 02: doc-PUT merge authorization — LOW-01 clamp + LOW-02 guest scope Summary

Closed the two LOW doc-PUT authorization holes: a plain-member project lead/creator can no longer flip `allowInviteGuests` through the merge (admin-rank pin/delete in the project loop), and a doc-PUT merge can no longer widen or zero a guest's one-project scope (transition-scoped `validateGuestInviteShape` pass with surgical revert + 200 `refused[]`).

## Commits

| Commit | Message | Scope |
|--------|---------|-------|
| 7822c8a1 | test(186-2): red-first LOW-01 allowInviteGuests cells (intentionally red) | test file |
| 3ee2ca10 | fix(186-2): admin-rank allowInviteGuests clamp in the merge project loop (LOW-01) | server.js |
| 48bfcc8b | test(186-2): red-first LOW-02 guest-scope cells (intentionally red) | test file |
| 7fa253b3 | fix(186-2): transition-scoped guest scope invariant after the merge project loop (LOW-02) | server.js |
| (this commit) | docs(186-2): complete plan summary | .planning |

## Transcripts (red-first)

| Cell group | Red transcript | Green transcript |
|-----------|----------------|------------------|
| LOW-01 (Red-LOW-01/01b/01-control red pre-fix) | `/tmp/opencode/p186-02-t1-red.log` (fail 3 / pass 3) | `/tmp/opencode/p186-02-t1.log` (fail 0 / pass 25) |
| LOW-02 (Red-LOW-02/02b/02c/02d/02e/02f red pre-fix; control green) | `/tmp/opencode/p186-02-t2-red.log` (fail 6 / pass 7) | `/tmp/opencode/p186-02-t2.log` (fail 0 / pass 42) + TAP `/tmp/opencode/p186-02-t2-tap.log` (13/13) |

## What was built

**LOW-01 (T-186-05) — `server.js` project loop, after the existing manager pin block:**
- `!isWorkspaceManager`: `prev` pins `p.allowInviteGuests = prev.allowInviteGuests` (stored `true`/`false`/absent preserved — T-186-08 stale-snapshot tamper closed); `!prev` deletes the key (default-OFF creation contract, pinned at `invite-hierarchy.test.mjs:193`).
- Silent — no refusal object, no locale key (matches the manager-field pin semantics).
- Manager doors untouched and asserted by `Red-LOW-01-control`: `PATCH /api/workspaces/:slug/projects/:pid` and the manager doc-PUT both still flip the toggle.

**LOW-02 (T-186-06) — `server.js`, inserted between the project loop's close and the held-delete block:**
- Viewer authority: `memberships` rows `role='viewer'` for the workspace UNION stored doc member profiles with role `Guest`/`viewer` — never the client-sent roster.
- `scopeOf02` builds per-viewer scope Sets from `storedData.projects` and post-`mergeList` `nextData.projects` — the FULL lists, never `hiddenProjects`-filtered.
- Transition-scoped: a viewer whose before/after Sets are identical is skipped (INV-04 legacy multi-project fixture stays green).
- Violations call `validateGuestInviteShape('viewer', [...after])` verbatim (single predicate, existing locale codes) and answer via the 200 `refused[]` channel — never 403/400 (T-186-07).
- Surgical revert: newly-added rows lose only the guest id (other member edits survive; new `!prev` rows are kept); `restoreGuest02` re-adds the guest to a kept row or re-inserts the deleted stored row verbatim + `projOrder` via `mergeIds` (held-delete pattern; the later :2405 merge re-merges idempotently).
- Post-revert non-empty guard: a combined remove-from-p1 + add-to-p2+p3 PUT ends with the guest scoped to exactly p1, refusing `inviteGuestProjectSingle` p2/p3 AND `inviteGuestProjectRequired` p1.
- Refusals deduped per `code:project`; payload `{ code, project }` only; applies to every actor tier including admin/owner; never clamps or downgrades (D-06).

**Test cells (appended to the 186-01 shared harness, no new signups):** `Red-LOW-01`, `Red-LOW-01b`, `Red-LOW-01-control`, `Red-LOW-02`, `Red-LOW-02b`, `Red-LOW-02c`, `Red-LOW-02d`, `Red-LOW-02e`, `Red-LOW-02f`, `Red-LOW-02-control`, with `setupLow01()` / `setupScope()` / `reseedScopeGuest()` fixtures over the in-file `createWorkspace`/`addMembership`/`putDoc`/`storedDoc` helpers.

## Deviations from Plan

None — plan executed as written. One sequencing refinement inside the plan's own instruction ("re-seed scope-ws so m_guest is only in p1"): cells 02f and the control now run an explicit `reseedScopeGuest()` repair PUT before the violating/rename PUT, because red-first violation cells (02/02b/02c/02d) leave the shared `scope-ws` stored scope dirty pre-fix — asserting pristine fixtures on it failed cells for fixture reasons instead of invariant reasons. The repair PUT itself is a legitimate 1-project guest transition (green post-fix).

## Regression sweeps (all `ℹ fail 0`)

- `doc-put-merge-integrity + invite-hierarchy + visibility-team` → 32/32 (LOW-01 gate, re-verified post-LOW-02)
- `doc-put-merge-integrity + invite-hierarchy + perm` → 42/42 (LOW-02 gate; INV-04 multi-project fixture green)

## Verification greps (all pass)

`Phase 186 LOW-01`, `delete p.allowInviteGuests`, `p.allowInviteGuests = prev.allowInviteGuests` in server.js; `Phase 186 LOW-02`, `restoreGuest02`, `validateGuestInviteShape('viewer'` in server.js; all `Red-LOW-*` cell names in the test file.

## Known Stubs

None — every cell is wired to the real spawned server and real SQLite; no placeholders.

## Self-Check: PASSED

- 4 code commits verified in `git log` (7822c8a1, 3ee2ca10, 48bfcc8b, 7fa253b3); transcripts present in /tmp/opencode.
- Suite green pre-summary: 42/42 (t2 gate), 32/32 (t1 sweep), 13/13 TAP cells.
- Line-number note: the plan's frontmatter line references had drifted from the live tree (~35 lines); all anchors were located by symbol (`mergeClientDoc`, project loop close, held-delete block, `validateGuestInviteShape` at :7207, `docFromClient` at :5562) — no behavioral impact.
