---
phase: 143
plan: 01
subsystem: time-tracking
tags: [time-entries, i18n, policy, server, activity-audit]
requires: []
provides:
  - time-entry policy module (diff/validate/canonical/heal) at src/core/time-entry-policy.js
  - PUT timeChanges/refused response contract for Wave-2 plans 01–03
  - frozen five-locale catalogue inventory (53 keys × en/fr/es/de/nl)
  - frozen delegated-action id set + pin helpers (time-keys.mjs, time-machine-pins.mjs)
affects: [143-02, 143-03, 143-04]
tech-stack:
  added: []
  patterns:
    - pure policy module with injected clock/stamp/mint (server owns coordinates)
    - per-entry scoped refusals in the PUT response (never whole-PUT 403 for holds)
    - server-generated activity with verb reservation in the client-merge
key-files:
  created:
    - src/core/time-entry-policy.js
    - test/time-entry-policy.test.mjs
    - test/time-entries.test.mjs
    - test/time-rollup.test.mjs
    - test/helpers/time-keys.mjs
    - test/helpers/time-machine-pins.mjs
  modified:
    - server.js
    - src/core/subtree.js
    - src/core/i18n.js
    - src/locales/en.json
    - src/locales/fr.json
    - src/locales/es.json
    - src/locales/de.json
    - src/locales/nl.json
    - test/i18n-shell.test.mjs
    - test/i18n-toast.test.mjs
    - scripts/i18n-scan.mjs
    - test/error-codes.test.mjs
decisions:
  - "Validation boundary uses the STORED member tz (D-16) — a same-PUT tz edit cannot move it"
  - "Foreign/archived holds are per-entry scoped refusals, never whole-PUT 403; acks echo only accepted rows"
  - "Compound project move holds time mutations silently (byte-identical carry); archived holds report with timeEntryProjectArchived (D-14/D-15)"
  - "Server-generated time activity is reserved in the client merge; incoming time-verb claims are dropped (D-12)"
  - "Scanner DEAD_KEY_ALLOWLIST extended with D-21 prefixes — inventory committed ahead of consumers by contract"
metrics:
  duration: "~3h across two sessions"
  completed: 2026-12-04
  tasks: 3
  commits: 4
status: complete
plan_head_before: 050f9d504d483f930d6e231f2bff80f0773799f3
plan_head_after: 84202bae5e51c3e039f68f5f0853dc9c3f349d8a
actuals:
  tokens: 503000
  tasks: 3
  commits: 4
---

# Phase 143 Plan 01: Time Tracking — Prove the Core Trace Summary

**One-liner:** Authenticated PUT → persisted GET → formatted rollup proven end-to-end, backed by a pure per-entry diff policy (foreign/archived/move holds with scoped refusals and server-owned audit), and the ×5-locale catalogue + action-id contracts frozen ahead of Wave-2 fan-out.

## What Was Built

- **Task 1 (`21d2ddab`)** — the tracer slice: `src/core/time-entry-policy.js` (leap-aware `isTimeDate`, field validation, canonical entry with safe opaque ids, read heal), `ownMinutes`/`effectiveMinutes` rollup in subtree.js, `fmtMinutes` (1h 30m style) in i18n.js, the server seam + read projection + keyed 400s, and 13 round-trip tests.
- **Task 2 (`5d9d6707`)** — the full lifecycle: `diffTimeEntries` owns ownership/validation/no-ops/holds with injected clock; the server seam owns coordinates, node-level gates (compound move D-14, archived D-15, structural deletion guards at task AND subtask granularity), stored-tz validation clock (D-16), audit generation with verb reservation (D-12), and the `timeChanges`/`refused` response contract.
- **Task 3 (`b9ad9492`)** — the frozen contracts: 53 catalogue keys across en/fr/es/de/nl in one atomic batch, `time-keys.mjs` (inventory + preset ladder + reused export-error keys), `time-machine-pins.mjs` (frozen data-a set + legacy-count splitter wired into both pin suites), catalogue/interpolation coverage tests in i18n-shell.
- **Wave-boundary fixes (`84202bae`)** — fr NBSP colon (D-05 typography), un-backticked `stamp` comment token that moved the Lucide icon baseline, refusal codes added to CLIENT_ONLY_ERR_CODES.

## Published Contracts (for Wave-2 consumers)

### Response contract (PUT `/api/workspaces/:slug`)
- Success adds `timeChanges: [{ task, subtask, id, entry, activity }]` where `subtask` is the subtask id or `null`; entries present only when non-empty.
- `refused: [{ code, project, task, subtask?, id }]` — scoped holds; a hold is NEVER a whole-PUT 403.
- Entry shape: `{ id, memberId, minutes, date, note, created, updated }`; id = 1–64 ASCII `[A-Za-z0-9_-]`; only minutes/date/note accept writes; metadata stamped from authenticated membership + server clock. Unsafe supplied ids are replaced by server-minted ids.
- Error codes (400 keyed): `timeEntryMinutes`, `timeEntryDate`, `timeEntryNote`, `timeEntryInvalid`; refusal codes in `refused[]`: `timeEntryForbidden`, `timeEntryProjectArchived`.

### Activity contract (for 03)
- Verbs (frozen): `loggedTimeOn` / `editedTimeOn` / `removedTimeOn`; extra: `{ kind: 'timeSet', minutes }` (stored minutes on removal). Generated rows prepend newest-first; incoming rows claiming these verbs are dropped; stored time-activity ids are reserved in the merge.

### Delegated action ids (for 01/02/04)
- `data-a` (exactly these, no others): `timePop`, `timePreset`, `timeDelete`, `timeDeleteCancel`, `timeOpenTask`, `timeRangeClear`, `timeExport`. Drawer form: `data-submit="timeSubmit"`, inputs `data-in="timeDraft"` / `data-in="timeRange"` — never `data-a` on the native submit.
- Drawer-focus/state keys and refusal rendering route through the catalogue keys below; the legacy pin suites count data-a through `legacyActionSites()` so Wave-2 markup cannot move the 634 number.

### Locale inventory (frozen, 53 keys ×5 locales)
- `err.timeEntry{Minutes,Date,Note,Invalid,Forbidden,ProjectArchived}`; `page.field.logTime`; `page.time.{section,total,entryBy,drawerEmpty,deleteArm,formerMember,title,emptyTitle,emptyBody,export,unlabeled}`; `popover.logtime.{title,editTitle,presets,custom,date,note,submit,update}`; `page.columns.time`; `page.project.tab.time`; `page.time.col.{task,member,date,minutes,label,status,note}`; `page.time.group.{member,label,status,multiLabelHint}`; `page.time.range.{from,to,all,invalid}`; `a11y.{logTime,editTimeEntry,deleteTimeEntry,timeTotal,timeChip,timeRange}`; `act.verb.{loggedTimeOn,editedTimeOn,removedTimeOn}`; `act.extra.timeSet`.
- Interpolation: `page.time.total`/`a11y.timeTotal` ← `{total}`; `page.time.entryBy` ← `{member},{date}`; `a11y.timeChip` ← `{name},{total}`; `a11y.logTime` ← `{name}`; `act.extra.timeSet` ← `{value}`. Presets (15/30/60/120) render via `fmtMinutes` — no preset keys. 04's export headers are English-neutral, NOT catalogue keys; export failures reuse `err.export{InvalidRequest,Forbidden,Failed}`.

## Verification

- Task suites: `node --test test/time-entry-policy.test.mjs test/time-entries.test.mjs test/digest.test.mjs test/time-rollup.test.mjs` → 65/65 green.
- Task 3 suites: `node --test test/i18n-shell.test.mjs test/i18n-toast.test.mjs test/i18n-scan.test.mjs` → 74/74 green.
- Wave boundary: `npm test` → **3257 tests, 3225 pass, 0 fail** (32 pre-existing skips; one transient ECONNREFUSED flake in undo-membership on first run — green in isolation and on the full re-run).
- Tracer gate: re-run of the 13 Task-1 tests after Task 1 passed end-to-end before expansion.

## Deviations from Plan

**[Rule 3 - Blocking] Task 2: TDD ordering deviation (documented honestly per plan contract)**
- The policy implementation was written before its unit tests (the plan's tdd="true" RED→GREEN order was inverted for Task 2's policy layer). Task 1 followed RED→GREEN; Task 2's pure policy + integration tests were written after the implementation and then verified green. The `holdCode` mode and several test-fixture fixes (`doc: doc2` shorthand bugs, new-nodes-never-carry-time ordering) were driven by test failures after the fact.

**[Rule 3 - Blocking] Task 3: `scripts/i18n-scan.mjs` is not in the plan's file list but required extending**
- `DEAD_KEY_ALLOWLIST` gained the D-21 prefixes (with Wave-2 call-site comments): the inventory lands ahead of its consumers by contract, and the scanner/prebuild gate would otherwise fail the tree the plan's own `<verify>` requires green.

**[Rule 3 - Blocking] `test/error-codes.test.mjs` extended at the wave boundary**
- `timeEntryForbidden` + `timeEntryProjectArchived` added to CLIENT_ONLY_ERR_CODES: the refusal codes travel in the PUT `refused[]` array via the policy's `TIME_ERR` constants, never as `fail()` literals in server.js — the reverse-parity test demands the allowlist entry.

**[Rule 1 - Bug] `src/locales/fr.json` NBSP + `src/core/time-entry-policy.js` comment token**
- fr `a11y.timeChip` needed U+00A0 before the colon (french-typography suite); a backtick-quoted `stamp` in a policy comment matched the icon-name token shape and moved the frozen icon baseline.

## Known Stubs

None — every surface built in this plan is wired end-to-end; the UI surfaces themselves belong to Wave 2 (the catalogue and action ids they consume are frozen here).

## Threat Register Compliance

- T-143-01/T-143-02 (tampering/spoofing): whitelist writes + pinned metadata — enforced in `diffTimeEntries`/`canonicalTimeEntry`, tested (identity/metadata never accepted from payload).
- T-143-03 (elevation): per-entry ownership + archived/move/deletion holds, scoped refusals — tested across (g)/(i)/(j).
- T-143-04 (repudiation): audit generated server-side from accepted diffs; time verbs reserved in the client merge — tested in (l).
- T-143-SC: no package installs, no manifest/lockfile changes.

## Self-Check: PASSED
