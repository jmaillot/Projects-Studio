---
phase: 189-upload-retention-timer-gate
plan: 189-02
subsystem: timer-permissions
tags: [timer, permission-gate, low-09, sec-10, projectPermFor, locale-contract]
requires:
  - Phase 53 content-write funnel (canSeeProject / projectPermFor / PROJECT_PERMS / teamsOfMember — the single permission ladder)
  - Phase 172-09 CR-02 close-with-no-entry pattern (timerWriteStopEntry deleted-task/archived returns)
  - Phase 143 keyed error envelope + error-code static scanner contract (fail(res, status, 'code', ...))
  - Plan 189-01 wave gate (npm test + format:check) assigned to this plan's Task 3
provides:
  - timerStart D-04 below-admin project-permission gate (visibility + 'Can edit' tier, stored-doc authority, fail-closed !project)
  - timer route keyed 403 projectPermDenied mapping (static literal, start outcomes only)
  - timerWriteStopEntry D-05 close-with-no-entry gate (missing/hidden/below-tier project below admin)
  - err.projectPermDenied in all five catalogues (en/fr/es/de/nl)
  - LOW-09 red-first regression suite: 9 named cells in test/time-timer.test.mjs + member-tier fixtures
affects:
  - client tErr rendering of the new keyed 403 (src/core/i18n.js err.<code> lookup — key now exists ×5)
  - full-suite test count baseline (3809 tests / 3775 pass / 0 fail / 34 skipped)
tech-stack:
  added: []
  patterns:
    - refuse-the-ENTRY-never-the-CLOSE (timerWriteStopEntry { change: null } returns — never a throw)
    - fail-closed undefined-project guard BEFORE canSeeProject (canSeeProject(undefined) returns true)
    - single permission ladder reuse — no parallel timer predicate (PUT-funnel parity)
    - keyed error code reuse with ×5 catalogue parity in the same commit as the emission
key-files:
  created: []
  modified:
    - server.js
    - src/locales/en.json
    - src/locales/fr.json
    - src/locales/es.json
    - src/locales/de.json
    - src/locales/nl.json
    - test/time-timer.test.mjs
decisions:
  - D-04 gate sits after the archived refusal and before stamp/the switch branch — a denied switch target returns before any row flip or entry write; the idempotent same-task early return stays before the gate (writes nothing, flagged assumption honored)
  - Explicit !project fail-closed check below admin before the predicates — canSeeProject(undefined) returns true, so the missing-project case is refused by the explicit term, never waved through
  - timerWriteStopEntry gate returns { change: null } for missing/hidden/below-'Can edit' below admin — never a throw (a throw would roll back the already-issued 'stopped' flip and strand the timer open, the CR-02 dead end)
  - err.projectPermDenied reuses the existing projectPermDenied code identifier (no new code); the five catalogue entries landed in the same commit as the route emission
  - Task 2 tier-downgrade cell keeps the member on p_edit's access list with an explicit perms 'Can view' entry (explicit perms[memberId] wins over the default access-list tier — the precedence the plan asked to verify), making the below-tier refusal sharper
metrics:
  duration: 26m
  completed: 2026-12-16T18:15:00Z
  tasks: 3
  commits: 5
status: complete
actuals:
  tokens: 7411
  tasks: 3
  commits: 5
plan_head_before: db8ea808d76b50d525e0574bd3abc2deea729825
plan_head_after: e4a269ad9e0b523cc385de20f4f03e8575ea9eaa
---

# Phase 189 Plan 02: LOW-09 Timer Project-Permission Gate Summary

Below-admin timer start now enforces the REST funnel's `canSeeProject` + `projectPermFor >= 'Can edit'` ladder on the stored doc project (keyed 403 `projectPermDenied`, fail-closed missing project), and every time-entry write below admin closes with NO entry when the running project turned missing/hidden/below-tier — red-first verified with 9 named cells.

## What Was Built

### Task 1 — RED `7dd1bb08` → GREEN `2432d7ca` (D-04 start gate + route mapping + catalogues)

- **Fixtures** (test/time-timer.test.mjs `before()`): member invite/signup/accept moved before the doc-shaping PUT; `memberMid` resolved from the members GET and stored module-level; `p_timer`/`p_live` members extended with `memberMid` (default access-list `'Can edit'` preserved — the Phase 189 D-04 fixture note); new projects `p_hidden` (owner-only private), `p_view` (public, explicit `perms: { [memberMid]: 'Can view' }`), `p_edit` (public, member on access list); new tasks `t_hidden`, `t_view`, `t_edit`, `t_orphan` (project `p_missing` — the fail-closed case); `setProjectFields(pid, patch)` helper beside `setProjectArchived`.
- **RED evidence**: 3 target cells failed pre-fix on planned assertions (`200 !== 403` — the hidden/'Can view'/orphan member starts all started pre-fix; the denied-switch cell even showed the pre-fix switch writing an entry onto `t_edit`); all 23 pre-existing cells stayed green. `gsd_run check tdd-red-evidence` → `RED_EVIDENCE_OK` ×3.
- **server.js `timerStart`**: below-admin gate after the archived refusal, before `const stamp = now()`/`if (open)` — explicit `!project → { permDenied: true }` fail-closed, then `canSeeProject` AND `PROJECT_PERMS.indexOf(projectPermFor(...)) >= PROJECT_PERMS.indexOf('Can edit')` with live `teamsOfMember(ctx.ws.id, ctx.membership.member_id, ctx.membership)`; comment cites D-04, the pg tx-scope rule, and the super-access upstream refusal.
- **Route mapping**: `if (timerOutcome.permDenied) return fail(res, 403, 'projectPermDenied', 'You do not have permission to edit this project');` after the `taskMissing` mapping — static single-quoted literal (scanner shape). Upstream `timeEntryForbidden` untouched; no stop-route permission refusal; no new error code.
- **Catalogues**: `err.projectPermDenied` added to all five (`en/fr/es/de/nl`) in the SAME commit as the emission; values carry no `<`, `>`, or `"` (catalogue lint).
- Two ordering pins ride the same suite: genuinely-missing task still 404 `timerTaskNotFound`; archived start below admin still 400 `timeEntryProjectArchived` ahead of the gate.

### Task 2 — RED `015c4525` → GREEN `278efa17` (D-05 close-with-no-entry gate)

- **RED evidence**: 4 target cells failed pre-fix on the "no ack" assertions (pre-gate stop/keep/switch wrote the entry); D-04 cells and all pre-existing cells stayed green. `RED_EVIDENCE_OK` ×4.
- **server.js `timerWriteStopEntry`**: below-admin gate beside the archived return — `!project` → `{ change: null }` (fail-closed, mirroring the D-04 explicit term), `!canSeeProject(...)` or tier < `'Can edit'` → `{ change: null }`, with live team ids via the same `teamsOfMember` call. NEVER throws (a throw would roll back the caller's already-issued `'stopped'` flip and strand the timer open — the CR-02 dead end named in the plan's prohibition). The archived and deleted-task returns stay byte-identical; `timerStop`, the switch branch and the route are untouched (callers already omit `timeChanges` when the ack is null); admin/owner never enter the block. Helper doc comment extended to name the D-05 rule.
- **Cells**: stop after the project is hidden; stop after the tier drops to `'Can view'` (explicit perms entry wins over the default access-list tier — member stays visible on the access list, making the refusal tier-driven); over-cap keep after a downgrade (cap refusal 400 `timerOverCap` preserved first, then keep closes with no entry); switch away from a now-denied timer to an allowed target (one tx: A stopped with zero entries, B open, no ack, no activity row). `setProjectFields` gained the undefined-deletes-key restore rule so a restored `p_edit` is byte-identical (the `setProjectArchived` discipline).

### Task 3 — verification gate (`e4a269ad` format only)

No production changes needed — no pinned tally/expectation updates required. Touched-file formatting (Prettier re-indented the 5 locale insertions to the 2-space catalogue style, wrapped the long `p_view` fixture line; zero semantic change).

## Verification

| Check | Result |
| ----- | ------ |
| Task 1 red run (pre-fix tree) | 3 target cells `not ok` (`200 !== 403` planned assertions), 23 pre-existing ok; `RED_EVIDENCE_OK` ×3 |
| Task 1 `<automated>` (`node --test test/time-timer.test.mjs test/error-codes.test.mjs test/i18n-core-features.test.mjs`) | 78 tests / 78 pass / **fail 0** |
| Task 2 red run (D-05 cells pre-fix) | 4 target cells `not ok` (pre-gate entry writes), 28 ok incl. all D-04 cells; `RED_EVIDENCE_OK` ×4 |
| Task 2 `<automated>` (`node --test test/time-timer.test.mjs`) | 32 tests / 32 pass / **fail 0** |
| Task 3 catalogue one-liner (`err.projectPermDenied` non-empty string ×5) | OK — en/fr/es/de/nl all non-empty |
| Task 3 quick contract suites (`error-codes` + `i18n-core-features` + `catalogue` + `i18n-scan`) | 121 tests / **fail 0**; post-format re-run 153 tests / **fail 0** |
| Task 3 `npm run build` (i18n-scan prebuild + Vite) | exit 0 |
| Task 3 `npm run lint` | exit 0 |
| Task 3 `npm run format:check` | exit 0 (after formatting exactly the touched files, per plan) |
| **Phase merge step: full suite `npm test`** | **3809 tests / 3775 pass / 0 fail / 34 skipped, exit 0** (`/tmp/opencode/p189-02-t3-full.log`) |
| Cross-plan gate (189-01: `upload-retention` + `dependencies` suites) | 11 tests / 11 pass / 0 fail |
| Negative criteria | no new error code (`timerProjectPermDenied` 0 hits anywhere), no stop-route permission refusal, upstream `timeEntryForbidden` line untouched, no `package.json`/`package-lock.json` changes, no DDL |

TDD discipline: both implementation tasks carry a RED `test(189-02)` commit preceding their GREEN `feat(189-02)` commit with validated RED evidence records (7 total) — no gate violations.

## Deviations from Plan

None — plan executed exactly as written. (In-plan prescription, not a deviation: `format:check` failed on the 6 touched files and was recovered by formatting exactly those files, as the plan's action directs.)

## Authentication Gates

None.

## Decisions Made

1. Gate placement verbatim per plan: after the archived refusal, before `stamp`/the switch branch — the idempotent same-task early return stays before the gate (it inserts nothing and closes nothing; a revoked user's subsequent stop closes with no entry per D-05, covered by the cells).
2. Fail-closed `!project` as an explicit term in BOTH gates (start refuses `{ permDenied: true }`; stop-entry returns `{ change: null }`) — `canSeeProject(undefined)` returns `true`, so the predicates alone would fail open.
3. `err.projectPermDenied` reuses the existing `projectPermDenied` identifier — no new code minted; the ×5 catalogue entries shipped in the same commit as the route emission (`2432d7ca`), satisfying the static scanner (en/fr), structural parity (es/de/nl ⊆ en, en ⊆ fr) and reverse parity in one step.
4. The Task 2 tier-downgrade cell keeps `memberMid` on `p_edit`'s access list with an explicit `perms: 'Can view'` entry rather than emptying `members` — `projectPermFor` precedence gives the explicit entry the win, so the cell proves the tier check (not an access-list change) drives the refusal.
5. `setProjectFields` deletes a key when the patch value is `undefined` — restore paths revert `p_edit` byte-identically (the `setProjectArchived` `flag=false` rule), so gate cells cannot leak doc shape into later cells.

## Notes for the phase tail

- SEC-10's LOW-09 surface is closed: start gate + entry-write gate + keyed refusal contract all pinned red-first. SC3 (named regression cells fail pre-fix, pass post-fix) holds for both D-04 and D-05.
- The client renders the new 403 through `tErr` (`src/core/i18n.js` `err.<code>` lookup) — the key exists in all five catalogues, so no raw-message fallback fires.
- Full-suite baseline moves 3781 → 3809 tests (+9 timer gate cells, + catalogue/error-code count deltas), 0 fail.

## Self-Check: PASSED

- All 7 modified files verified on disk and committed (`server.js`, 5 × `src/locales/*.json`, `test/time-timer.test.mjs`).
- All 5 task commits verified in history: `7dd1bb08`, `2432d7ca`, `015c4525`, `278efa17`, `e4a269ad` (5 commits measured from ledger `db8ea808`).
- SUMMARY created at `.planning/phases/189-upload-retention-timer-gate/189-02-SUMMARY.md`.
