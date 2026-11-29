# Requirements — v3.13 Sweep Fix & Picker Design

*Research: `.planning/research/SWEEP-FIX.md` (committed 23c64031, HIGH — zero migration, `failed` already first-class in schema + UI ×5 locales). The picker-design part gets its own research at phase time (owner will show reference patterns via browse, one by one).*

## Standing constraints

- ×5 locales same commit as first emitting usage. esc() discipline on any new markup. D-12 same-commit pin doctrine (current: data-a 635, data-v 94, data-r 64, verbs 86). Baseline: 2836 tests / 0 documented failures (must hold; ≤1 transient isolated-green convention).
- **Picker rework is presentation-only** (client-only phase, zero server diff) unless the owner's reference demands payload fields — then surface it at discuss before promising.

## Owner rulings

- **R-26 Failure email on throw path** — throw-path fires ALSO invoke handleBackupTaskOutcome: the operator gets the failure email like other backup failures (research open question resolved owner-side). Guarded per T-87-04 (the email step itself try/caught — an email failure must not mask the row insert).
- **R-27 UPDATE-then-INSERT** — the catch marks the stale `running` row `failed` first (keeps exactly one honest row per fire), then records; record step itself guarded.
- **R-28 Picker reference-driven rework** — the owner shows reference patterns via browse one by one ("vas-y capture"); each captured pattern is documented (DOM structure, classes, interactions) and becomes a requirement for the designated pickers. Reference fidelity over invention.

## Requirements

### Phase 119: Sweep fix — server-side (the carried backlog item)

- [x] **SF-01**: catch block UPDATE-then-INSERT per R-27 — mark stale running row `failed`, record the honest failure row; record step guarded (T-87-04). **Done:** `runBackupSchedulerPass` catch selects the task's `running` row → UPDATE to `failed` (+error, finished_at), else INSERT the 8-param `failed` row; the record step has its own try/catch → logWarn.
- [x] **SF-02**: throw-path fires invoke handleBackupTaskOutcome per R-26 (failure email), guarded. **Done:** `handleBackupTaskOutcome(task.id, failedRunId || uid(), 'failed', msg)` in its own try/catch; the transition guard keeps consecutive failures to one email, the POL-02 dedup key uses the row we just wrote.
- [x] **SF-03**: test re-enablement — backup-scheduler.test.mjs:198 `skipped_overlap` widened to `failed|skipped_overlap` (research: otherwise the ~9% race relocates one line down); park bookkeeping updated (WINDOWS.md:206, PROJECT.md:23 — annotate-not-rewrite; F1 park closed). **Done:** `:197`/`:199` byte-identical; a `failed` row must carry its `error`; WINDOWS/PROJECT/118-VERIFICATION/118-01-SUMMARY annotated (originals kept).
- [x] **SF-04**: consumer safety verified — history card, unified filter, retention/prune/GFS/checksum, boot sweep (research table); overlap test ×20 isolated + full suite as verify. **Done:** every consumer re-read (succeeded/deleted-only reads); overlap test ×20 isolated → 20/20 green; eslint clean; i18n:scan 0; build ok; full suite in the commit body.

### Phase 120: Picker design rework — client-only (research at phase time)

- [x] **PK-01**: each owner-shown reference pattern captured via browse and documented as the design contract for the designated picker(s) (R-28) — requirement text filled at phase time from the captures. **Captured 2026-11-29:** the team-edit member list (one bordered panel, compact rows, a 15px selection box at the left of every row, hairline dividers, `--surface-2` hover) → `.planning/phases/120-picker-design-rework/120-CONTEXT.md`.
- [x] **PK-02**: reimplementation ×5 locales same commit, esc() everywhere, D-12 pins annotated same-commit if shifted. **Done:** team picker + assignee picker rows; no key added/removed, `data-a 635 / data-v 94 / data-r 64` net-zero (i18n:scan clean, i18n pins 26/26). **Governance pass (owner rulings, same session):** the Grant dialog picker adopts `.pk`; the three Instance Roles tabs converge on one column set (User / Granted by / Granted / Last sign-in / actions) and one red Revoke; every grant button names its role. Pins re-annotated same commit → `data-a 634 / data-v 95 / data-r 64`.
- [x] **PK-03**: zero server diff unless a payload gap surfaces at discuss (then surfaced to owner, never invented silently). **Amended by owner ruling 2026-11-29:** the column parity surfaced exactly the payload gap this clause anticipated — the console never received the granter or the grantee's last sign-in. Two ADDITIVE read-only fields were added to two existing GET payloads (`promotedAt`/`promotedByName` on `/api/auth/operator/users`, `lastLoginAt` on `/api/auth/operator/instance-roles`); no new route, no schema change, no client-invented value.

## Requirement → phase map

| Req | Phase |
|---|---|
| SF-01..04 | 119 |
| PK-01..03 | 120 |
