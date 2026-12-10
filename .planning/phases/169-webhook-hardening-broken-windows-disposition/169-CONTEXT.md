---
phase: 169-webhook-hardening-broken-windows-disposition
analyzed: 2026-12-10
scope_scope: two independent deliverables (HARD-01 small code fix; WINDOWS-01 ledger adjudication)
---

## Phase 169 CONTEXT — Webhook Hardening & Broken-Windows Disposition

### Decisions (locked — do not re-ask)

**D-01 — HARD-01 implementation shape (decided from roadmap; no discussion needed).**
Replace the inline compare at `server.js:9512`
(`process.env.WEBHOOK_TEST_TOKEN && req.headers['x-webhook-token'] === process.env.WEBHOOK_TEST_TOKEN`)
with the existing `passTokenOk` helper (imported at `server.js:64`, already used by the
reminder/webhook/email/backup test routes at lines 7237/7250/7282/7303 — HARD-03 pattern
from 166-01). Constraint: **rejection behavior preserved exactly** — a valid token passes,
an invalid/missing token is rejected as before. Pinned by a regression test.
Note for the planner: `tokenOk` at :9512 also gates `body.fetch` / `body.lookup` / `body.now`
overrides — the swap must not change which requests get those override powers; only the
comparison mechanics change (timing-safe). The route's own entry guard at :7250 already
uses `passTokenOk`; this is the second layer.

**D-02 — WINDOWS-01 adjudication process: research-first batch with owner ratification (user-selected).**
The agent investigates each of the 19 open rows against the CURRENT codebase (is the defect
still real? verifiably superseded by later work? test now passing?), then proposes
`fixed` or `waived` per row WITH evidence, and the owner ratifies the batch before any
ledger write. No row is adjudicated without the owner seeing the evidence bundle.

**D-03 — Waive policy for stale/deferred verification rows (user-selected).**
Rows that are deferred manual verifications (Firefox UAT re-runs, browser smokes) or
documented transient flakes get **waived with a recorded reason** — honest ledger, stay
visible until actually run/fixed. NOT bulk-waived with a blanket reason: each waive
carries its own specific reason. Rows that are cheap to verify (e.g. a flaky test that
can be re-run in isolation, lint debt since fixed) may be proposed as `fixed` when the
evidence supports it — the research pass decides per row, owner ratifies.

**D-04 — Ledger write mechanics (decided by WINDOWS-01 success criteria).**
JSON first, table derived: edit the fenced JSON source of truth in `.planning/WINDOWS.md`,
then regenerate the rendered table from it. Use `gsd-tools windows fixed <id>` /
`gsd-tools windows waive <id> "<reason>"` (or equivalent JSON edit + regeneration per the
tool contract) — verify afterwards that `gsd_run windows status` reports an `open_count`
consistent with the adjudications and that no table/JSON drift exists. All 20 rows total: row 15 is OPEN, row 16 is the already-`fixed` row — the 19
"open" rows per the frontmatter (1–15, 17–20) are the adjudication surface; status
frontmatter counters must end consistent (`open_count: 0` expected if every open row
becomes fixed or waived).

> Corrected 2026-12-10 after research: the ledger JSON is authoritative; row 15 is
> open, row 16 is fixed. (The earlier claim that row 15 was already resolved was off by one.)

**D-05 — Scope boundaries.**
- Rows 1–15 predate the current milestone structure; "verifiably superseded" is a valid
  `fixed` path — e.g. toast-wiring replaced by later i18n work, lint debt cleared by
  later phases. Evidence = the commit/phase that superseded it, cited in the reason.
- NO opportunistic code fixes beyond HARD-01: if research shows a row's defect is still
  real and cheap to fix, propose it — but any actual fix becomes part of the plan only if
  the owner approves during ratification (scope creep guard). Otherwise waive with reason.
- Phase 170 owns the integrated gate closure (QUAL-01) — nothing here re-runs the gate.

### Open items for research (not user questions — agent work)

- R-01: For each row 1–15, 17–20: is the referenced file/test/defect still present at
  HEAD? Does a later phase/commit supersede it? Can a "pre-existing failure" row be
  shown green at HEAD? (e.g. row 11 webhook-events due.reminder, row 14 backup-scheduler
  flake — run once in isolation as evidence.)
- R-02: Regression test shape for HARD-01: which suite file owns webhook-route tests
  (test/webhook-routes*.test.mjs exists per row 13 reference) — pin both valid-pass and
  invalid-reject through the real route handler.
- R-03: Confirm `windows status` output schema and the exact CLI verbs available in
  gsd-tools for ledger mutation before planning.
