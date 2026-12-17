---
phase: 190
review: 190-REVIEW.md
titles: json
findings:
  - id: CR-03
    severity: critical
    disposition: fixed
    title: "In-tx actor re-read drops the `admin` minimum-role gate — concurrently demoted admin still authorizes member DELETE/PATCH"
  - id: CR-04
    severity: critical
    disposition: fixed
    title: "In-tx actor lookup requires a real `memberships` row — breaks instance-admin super-access on member PATCH/DELETE"
  - id: WR-04
    severity: warning
    disposition: fixed
    title: "Role validation accepts `Object.prototype` keys (`role: \"constructor\"`) and fails with an unkeyed 500"
  - id: IN-03
    severity: info
    disposition: fixed
    title: "Pre-existing WR-01-class residual — other `db.tx` bodies still call module-level `db`/default-scope `updateDoc`"
  - id: IN-04
    severity: info
    disposition: fixed
    title: "New F15 static contract cell is literal-count only and stayed green over CR-03/CR-04"
  - id: IN-05
    severity: info
    disposition: fixed
    title: "Pre-existing F17-class residual in `restore_runs` readers (`/current`, `/runs`)"
  - id: CR-05
    severity: critical
    disposition: fixed
    title: "IN-05 visibility filter is keyed on the source archive scope — an initiating restore operator's own `import_new` / project-overwrite run is hidden and `/current` reports `idle` while it runs"
  - id: IN-06
    severity: info
    disposition: fixed
    title: "Pre-existing sibling `db.tx` bodies in the SSO group-sync path still use module-level `db.run` (same WR-01/IN-03 class, not introduced by these diffs)"
  - id: CR-01
    severity: critical
    disposition: fixed
    title: "MCP `get_backup_status` omits the shared per-run visibility predicate (F17 parity gap)"
  - id: CR-02
    severity: critical
    disposition: fixed
    title: "F15 last-owner guard is still racy on PostgreSQL — no row lock, and the guard branches on stale pre-tx roles"
  - id: WR-01
    severity: warning
    disposition: fixed
    title: "`updateDoc` inside the F15 transactions escapes the transaction scope on PostgreSQL"
  - id: WR-02
    severity: warning
    disposition: fixed
    title: "Residual F17-class visibility gaps remain in restore surfaces"
  - id: WR-03
    severity: warning
    disposition: fixed
    title: "IPv6 deny-list accepts IPv4-translated, Teredo and local-use NAT64 shapes"
  - id: IN-01
    severity: info
    disposition: fixed
    title: "`pushTest` null guard does not cover its own `el.dataset.id` read"
  - id: IN-02
    severity: info
    disposition: fixed
    title: "Legacy task history computes `keptPosition` from unfiltered succeeded runs"
open: 0
fixed: 15
total: 15
recorded: 2026-12-17T20:52:00.000Z
---

# Phase 190: Code Review Disposition

| Finding | Severity | Disposition | Source |
|---------|----------|-------------|--------|
| CR-03 | critical | fixed | 190-15 (8b809b31) — test/membership.test.mjs cell "F15: member routes keep the synthetic super-access actor and re-enforce the admin rank in-tx" (pins the in-tx admin rank guard + keyed adminOnly 403 mapping); test/super-access.test.mjs cell "super-access: the operator manages members of a workspace they hold NO membership in (PATCH and DELETE)" |
| CR-04 | critical | fixed | 190-15 (8b809b31) — test/super-access.test.mjs cell "super-access: the operator manages members of a workspace they hold NO membership in (PATCH and DELETE)" and cell "super-access: the operator leave on a workspace they never joined is a synthetic-actor no-op" (no membership row created); test/membership.test.mjs cell "F15: member routes keep the synthetic super-access actor and re-enforce the admin rank in-tx" (pins the 3 SUPER_ACCESS fallbacks) |
| WR-04 | warning | fixed | 190-15 (4bc58588) — test/super-access.test.mjs cell "super-access: PATCH member rejects Object.prototype role keys with a keyed 400 unknownRole"; test/membership.test.mjs cell "F15: member routes keep the synthetic super-access actor and re-enforce the admin rank in-tx" (pins Object.hasOwn ROLE_RANK/ROLE_LABEL guards + keyed unknownRole mapping) |
| IN-03 | info | fixed | 190-16 (aa876677) — test/tx-scope-residual.test.mjs cell "IN-03: pre-existing db.tx bodies thread the tx scope and emit after commit" |
| IN-04 | info | fixed | 190-15 (8b809b31) — test/super-access.test.mjs cells "super-access: the operator manages members of a workspace they hold NO membership in (PATCH and DELETE)" / "super-access: PATCH member rejects Object.prototype role keys with a keyed 400 unknownRole" + test/membership.test.mjs cell "F15: member routes keep the synthetic super-access actor and re-enforce the admin rank in-tx" (red-first authority contract beyond literal counts) |
| IN-05 | info | fixed | 190-16 (bb001b69) — test/restore-routes.test.mjs cell "IN-05: restore /current and /runs apply per-run visibility — foreign and unparseable rows dropped, own and instance rows served" |
| CR-05 | critical | fixed | 190-18 (37078efc) — test/restore-routes.test.mjs cell "CR-05: restore /current and /runs keep the initiator's own run visible when its stored scope is foreign" |
| IN-06 | info | fixed | 190-18 (e933b549) — test/tx-scope-residual.test.mjs cell "IN-06: SSO group-sync sibling tx bodies thread the tx scope (stale removal, livePair upsert, operator promotion)" |
| CR-01 | critical | fixed | 190-11 (4c58448c) — test/mcp-ops.test.mjs cell "CR-01: get_backup_status answers idle to a non-member operator while a foreign-workspace run is the run state" (not in the current review) |
| CR-02 | critical | fixed | 190-09 (b3df4f17, 3f0fff98) — test/membership.test.mjs cell "F15: member-route guards lock the workspace row, re-read roles in-tx and scope updateDoc" (not in the current review) |
| WR-01 | warning | fixed | 190-09 (b3df4f17, 3f0fff98) — test/membership.test.mjs cell "F15: member-route guards lock the workspace row, re-read roles in-tx and scope updateDoc" (pins the scoped updateDoc `{ scope, emit: false }` calls and the post-commit emits alongside the pg lock + in-tx re-reads) (not in the current review) |
| WR-02 | warning | fixed | 190-12 (dca68c3a, 05274527, 46d56052) — test/restore-preview.test.mjs cell "WR-02 (gap closure): preview refuses a foreign-workspace archive with the same keyed 404 as a missing run (no oracle), serves a real member and the admin, and fails closed on unparseable scope"; test/backup-download.test.mjs cell "WR-02 (gap closure): download refuses a foreign-workspace run with the same keyed 404 as a missing archive, and streams for a real member and the admin"; test/restore-stat.test.mjs cell "WR-02 (gap closure): stat refuses a foreign-workspace run with the same keyed 404 as a missing archive, and answers a real member"; test/backup-routes.test.mjs cell "WR-02 (gap closure): GET /api/backup/restore/backups drops foreign-workspace and unparseable-scope rows for a non-member restore operator" (not in the current review) |
| WR-03 | warning | fixed | 190-10 (dabd83b7) — test/webhook-ssrf.test.mjs cell "188 WR-03: numeric IP deny-list blocks alternate IPv6 spellings, embedded IPv4, multicast, reserved and malformed addresses" (denied array extended red-first with ::ffff:0:10.0.0.1, 2001::1, 64:ff9b:1::a00:1) (not in the current review) |
| IN-01 | info | fixed | 190-10 (9c0da407) — test/settings-client.test.mjs cell "D-08: pushEnableConfirm and pushTest disable plus aria-busy restore, and pushTest refreshes push state" (four IN-01 assertions on the pushTest slice added to this cell) (not in the current review) |
| IN-02 | info | fixed | 190-11 (513f0a8f) — test/backup-scheduler.test.mjs cell "IN-02: a hidden foreign succeeded run never shifts a visible run’s keptPosition" (not in the current review) |

Dispositions: `open` (recorded, not yet triaged), `fixed`, `skipped`, `deferred`.
Set `deferred` by hand and put the reason in the Source cell; both are preserved. A `|` in the reason is kept as prose and escaped on the next run.
Re-running the gate keeps every row it can. A row the current review no longer reports is kept and its Source cell flagged, so a finding does not leave this record silently. ONE exception: when a finding id is REUSED by a different finding, the earlier decision cannot keep a row — the id is taken — and it is dropped. A RECORDED decision (anything but `open`) is named on the console when that happens; a row still at `open` is replaced silently, because `open` records no decision to lose.
