---
phase: 143
plan: 02
subsystem: client-time-tracking
tags: [time-tracking, drawer, popover, tdd, i18n]
requires:
  - 143-01 (frozen server seam: timeChanges/refused, entry shape, TIME_ACTIONS, locale inventory)
provides:
  - drawer-only log-time surface (pill + section + logtime popover)
  - store.commitTimeEntry — the ONE client time write seam
  - staged two-click delete (D-18) + edit via stable draft id (D-17)
  - A.timeOpenTask + data-focus="time" one-shot section deep-link (D-20)
affects: [143-03 (chips consume data-focus), 143-04 (export reads the same entries)]
tech-stack:
  added: []
  patterns:
    - optimistic row + pushNow mutex + timeChanges/refused reconciliation
    - stable-draft-id edit-not-duplicate (D-17)
    - workspace-keyed armed confirm (D-18)
key-files:
  created:
    - src/features/time-drawer.js
    - test/time-drawer.test.mjs
  modified:
    - src/actions/actions.js
    - src/core/store.js
    - src/core/api.js
    - src/overlays/drawer.js
    - src/overlays/popovers.js
    - src/features/subtask-detail.js
    - src/features/subtask-popovers.js
    - test/i18n-shell.test.mjs
decisions:
  - commitTimeEntry is server-mode-only (local/demo mode never logs time; canLog gates on api.enabled)
  - one optimistic row + full-entries echo PUT (diffTimeEntries: omitted = deletion), never a delta payload
  - data-v pin bumped 95→96 for the preset buttons (legacy tree-wide count; documented delta per D-12 protocol)
  - copy paths (dupTask/dupProject/recurrence) strip time history at the clone literal, not in createTask
metrics:
  duration: ~1h50m
  completed: 2026-12-04
  tasks: 3
  files: 10
status: complete
actuals:
  tokens: 21000 # chars/4 over the realized diff (~84k chars, plan's own files)
  tasks: 3
  commits: 3 # MEASURED own commits b8cbc7ff/eab13062/1b7cf777; rev-list over the ledger base counts 4 because parallel plan 143-04 (92ea965e) interleaved on the same checkout between T2 and T3
plan_head_before: 3dca01925557fa64ff23ff97ea108bf09741d819
plan_head_after: 1b7cf777
---

# Phase 143 Plan 02: Time Tracking — Core Summary

Drawer-only time logging/edit/delete on 143-01's frozen contracts: kv pill + Time section + native-form logtime popover, one optimistic commit seam with server-acknowledged reconciliation, staged two-click delete, admin attribution, and the chip deep-link into the section.

## What Was Built

- **`src/features/time-drawer.js` (new)** — the shared drawer Time module: the kv prop pill (viewer/`!api.enabled` degrades to an honest read-only total, never a dead button), the Time section (`data-drawer-section="time" tabindex="-1"` — the D-20 focus target), entry rows (members read ONLY their own rows; admins read every row with attribution + the honest `page.time.formerMember` label), the subtask subtree rollup (`ownMinutes` + descendantsOf — never composing effectiveMinutes across nodes, D-07), the draft lifecycle (`timeDraftOpen` actor-tz date via `localParts(me()?.tz)`, id minted once per draft), client-side bounds mirroring the server codes (`timeDraftError`), and the popover body (presets `aria-pressed` labeled through fmtMinutes, ONE native `data-submit="timeSubmit"` form with `data-in="timeDraft"` inputs — deliberately never data-a).
- **`store.commitTimeEntry`** — the ONE time write seam: optimistic row on the target node → `pushNow()` (shared `pushing` mutex, honors `flushing`) → reconciliation from the response: only coordinates-matching `timeChanges` are adopted (entry replaces the draft identity; `entry: null` confirms deletion), server activity merged deduped by id (client NEVER logActs time — D-12/D-13), scoped refusals matched by coordinates with task-wide shapes refusing children, keyed 400s revert WITHOUT tripping conflict mode, the optimistic row reverts and the DRAFT SURVIVES every failure (D-17), and the reconciled state re-snapshots localStorage without scheduling another push.
- **`api.putWorkspace`** — the acked revision is published only while the SAME workspace slug is still active (mid-flight switch guard).
- **Actions** — `A.timePop` (stable draft reuse across rerenders), `A.timePreset`, `IN.timeDraft`, `A.timeSubmit` (popover + draft survive refusals), `A.timeDelete`/`A.timeDeleteCancel` (D-18: first click only arms a ws+task+subtask+entry-keyed confirm — nothing is written), `A.timeOpenTask` (frozen alias over `A.openTask`) + the one-shot `data-focus="time"` section focus/scroll in `A.openTask` (D-20).
- **Surfaces** — drawer gets the Log-time prop + Time section + `logTime: true` checklist opt (drawer-only per-row affordance, D-19); `subtask-detail.js` renders the same section scoped to the node; `popovers.js` switches the `logtime` case.
- **Copy hygiene** — `A.dupTask`, `A.dupProject` and the recurrence clone strip time history; templates already whitelist fields.

## Verification

Per the 143-VALIDATION mapping, all green:
- `node --test test/time-drawer.test.mjs` — 21/21 (frozen action pins, visibility matrix, draft lifecycle, refusal/400 reconciliation, staged delete, copy strips, chip deep-link)
- `node --test test/time-drawer.test.mjs test/time-entries.test.mjs test/i18n-overlays.test.mjs` — 45/45 (tracer gate re-run: pass)
- plus `test/subtask-tree.test.mjs` + `test/i18n-shell.test.mjs` — 100/100 cumulative; full suite for this plan's touched suites: 101/101.

## Deviations from Plan

**1. [Rule 1 - Pin bump] i18n-shell data-v tree-wide count 95 → 96**
- **Found during:** Task 1 verification
- **Issue:** the logtime popover's preset buttons carry `data-v="<minutes>"` (the value `A.timePreset` reads off the button) — the legacy tree-wide data-v pin is not routed through the frozen TIME_ACTIONS helper (which covers data-a only), so the literal count moved.
- **Fix:** bumped the pin to 96 with a documented `//// +1 (143-02)` delta comment, the established D-12 same-commit protocol.
- **Commit:** b8cbc7ff

No other deviations — plan executed as written.

## Merged-Wave Notes (for plans 03/04 + verify)

- **Keyboard smoke (D-20):** when 143-03's chips merge, the keyboard path to verify is: focus a time chip → Enter → `A.timeOpenTask` → drawer opens → focus lands on `[data-drawer-section="time"]` (Escape returns to the drawer shell via the existing focus chain). The one-shot is consumed per open; a plain task open never re-targets the section.
- **Parallel interleaving:** plan 143-04 committed 92ea965e on the same checkout between this plan's T2 and T3; `git rev-list` over the ledger base therefore counts 4 commits of which 3 belong to this plan (frontmatter `commits` records both readings).
- `server.js` and `export/xlsx.js` working-tree changes belong to plan 04 and were never staged by this plan.

## Known Stubs

None — every surface is wired to the store/commit seam; no placeholder data paths.

## Threat Surface

Files match the plan's `<threat_model>` registrations (T-143-05 cosmetic access pre-checks client-side; the server seam stays the authority — PUT refusals revert; T-143-06 entry rows render through `esc()` everywhere; SC staged-delete keys include the workspace slug). No new unregistered surface introduced.

## Self-Check: PASSED

- `src/features/time-drawer.js`, `test/time-drawer.test.mjs` — FOUND on disk
- Commits b8cbc7ff, eab13062, 1b7cf777 — FOUND in `git log`
- Ledger base 3dca0192 → plan_head_after 1b7cf777 (with the documented 143-04 interleaving)
