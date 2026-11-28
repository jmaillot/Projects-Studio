---
phase: 117-members-pending-invites-conversion
plan: 01
subsystem: members-ui
tags: [design-sweep, perm-t, i18n, invites]
requires: [PH-116 design-language sweep] [status v3.12: spurious dependency — 116/117 were declared independent and executed in parallel (members.js untouched by 116)]
provides: [pending-invites perm-t table, page.members.col.invite, page.members.col.expires]
affects: []
tech-stack:
  added: []
  patterns: [perm-t table idiom, When-column muted date fallback]
key-files:
  created: []
  modified:
    - src/pages/members.js
    - src/locales/en.json
    - src/locales/fr.json
    - src/locales/es.json
    - src/locales/de.json
    - src/locales/nl.json
decisions:
  - When column renders the served expiresAt as a date via fmtDate with — fallback; countdown math retired (no payload/server change)
  - Overflow wrapper is a plain div inside the existing margin-top panel (panel-h kept) rather than a nested .panel — mirrors the directory table's panel>overflow>table shape without box-in-box nesting
  - Locale set is en/fr/es/de/nl (pt.json does not exist in this repo; plan frontmatter named pt in error) — ×5 = the 5 actual locales
metrics:
  duration: ~25 min
  completed: 2026-11-28
status: complete
actuals:
  tokens: 14000
  tasks: 2
  commits: 2
commits: 2
plan_head_before: 566d376b96b3c6b4e4bd0a352cf98328a6d3a23d
plan_head_after: 980d92af
---

# Phase 117 Plan 01: Members Pending-Invites Conversion Summary

Pending invites converted from mini cards to the perm-t design language (min-width:880 table in an overflow wrapper), mirroring the members directory table in the same file — When column from served expiresAt, countdown retired, Resend/Revoke unchanged in a trailing gutter, pins net-zero.

## What Changed

- **src/pages/members.js** (:122-131 pending block): `div.mini` card list → `<table class="perm-t" style="min-width:880px">` inside the existing panel (panel-h with `page.members.pendingInvites` + count kept). Headers: Invite (`padding-left:14px`), Role (`text-align:left`), Expires (`text-align:left`), trailing gutter th. Rows: Invite cell `esc(p.email || t('page.members.anyoneWithLink'))`; Role cell `esc(p.roleLabel)`; When cell `p.expiresAt == null ? '—' : fmtDate(p.expiresAt)` with `class="muted"` (Last-active idiom); gutter cell carries the two unchanged buttons `resendPendingInvite` / `revokeInvite` (`data-id="${esc(p.id)}"`, `btn btn-secondary btn-sm`; Resend stays email-gated). `fmtDate` added to the `../core/utils.js` import. esc() in every new cell.
- **Locales ×5** (en/fr/es/de/nl): added `page.members.col.invite` + `page.members.col.expires` next to the `page.members.col.*` block; deleted `page.members.invitedAs` — i18n:scan flagged it dead after the conversion, so per plan point 5 the deletion traveled in the same commit.

## Key Count

- 2 new keys (`page.members.col.invite`, `page.members.col.expires`) ×5.
- 1 key deleted (`page.members.invitedAs`) ×5 — scan-demanded (dead), sanctioned by plan action point 5.

## Pin Deltas

- data-a **635** / data-v **94** / data-r **64** — net-zero, verified three ways:
  1. Node walk replicating i18n-shell's tree-wide counter: pre-edit 635/64/94, post-edit 635/64/94.
  2. `i18n-shell` "tree-wide data-a / data-r / data-v counts" asserts passed in the suite (pins untouched — no D-12 annotation needed).
  3. Verbs 86 asserted by i18n-core-features ("a call site moved") — passed.
- 2 card buttons → 2 gutter buttons, one-for-one.

## Gate Results

| Gate | Result |
|------|--------|
| `npm test` | tests 2836, fail 0 (2805 pass, 31 skipped — baseline shape) |
| `node scripts/i18n-scan.mjs` | 0 literals / 0 unresolved / 0 dead — exit 0 |
| ×5 parity gate (in suite) | pass; both new keys resolve in en/fr/es/de/nl |
| Chunk gate (`npm run build`) | green in 314 ms; largest chunk index 374.82 kB gzip 99.40 kB (< 500 kB); members chunk 15.58 kB |
| Server diff gate | `git diff --exit-code HEAD -- server/ src/api/` → clean (exit 0) |
| Retired-markup pins | grep of test/ for `invitedAs` / `min-height:48px` → 0 hits (nothing pinned the card shape; `err.revokeInvite` references untouched) |

Note on suite run: the first `npm test` invocation under `set -o pipefail` in a shell pipeline died with a transient `fetch failed / EPIPE` in test-output streaming before completion; the isolated re-run (output to file, exit 0) was fully green 2836/0 — the ≤1-transient-isolated-green clause is satisfied with proof.

## Commits

- `980d92af` feat(117-01): pending invites perm-t + col keys ×5 — markup + locales (new keys, invitedAs deletion) in one commit; no pin annotation needed (counts held).

## Deviations from Plan

1. **Locale set — pt.json does not exist.** Plan frontmatter/action named `src/locales/pt.json`; the repo ships en/fr/es/de/nl. The ×5 addition/deletion was applied to the 5 actual locales. No pt surface was skipped — there is none.
2. **Overflow wrapper shape.** Plan point 1 suggested `<div class="panel" style="overflow-x:auto">` inside the pending panel; that would nest a bordered panel inside a bordered panel. The implementation keeps the existing outer panel + panel-h and wraps the table in a plain `overflow-x:auto` div — the same panel>overflow>table shape as the directory table (:72) and permsTable (:146), satisfying the checklist's intent (scrollable min-width:880 table, no box-in-box).

## Self-Check: PASSED

- src/pages/members.js pending block renders perm-t (grep count 3 in file) — FOUND.
- Both new keys present in all 5 locale JSONs; invitedAs absent from all 5 — FOUND (i18n:scan 0 dead).
- Commit 980d92af in git log on feat/design-sweep — FOUND.
