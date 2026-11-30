# 121 — Park Verdicts (R-16 contention family, classification read of the final tree)

**Read date:** 2026-11-29 (after archive + purge commits — D-121-6 sequencing confirmed:
be4cd21e git mv batch, bcf98b93 duplicate deletion, a269a00d PROJECT.md purge all precede this read).
**Method:** read-only code read per the classification-before-measurement protocol
(research/SUMMARY §6-7). Zero product code churn: `git diff --exit-code src server.js` exit 0.
Each verdict is liftable verbatim as a WINDOWS.md F1 closure row by Phase 125 (D-121-2).

---

## Park 1 — test/backup-routes.test.mjs (restore re-upload test)

**Verdict:** chemin déterministe: non — absence documentée · disposition: fermeture documentée en 125.

- Corrected real test coordinates: the restore re-upload test is at
  `test/backup-routes.test.mjs:534` (`restore upload: a re-uploaded instance archive publishes as
  uploaded-<name>, previews like any run; invalid bytes and bad names refuse keyed; no restore
  role refuses`) — the header's `~:508` is stale.
- Code path read: `POST /api/backup/restore/upload` (server.js:10927-10979). The route's catch
  (server.js:10971-10977) is **honest**: keyed 400 `restoreUploadInvalid` / 413 `uploadTooLarge`,
  and true infrastructure errors are logged (`logWarn` server.js:10972) then surfaced as keyed
  500 `restoreUploadFailed`. No silent swallow, no swallowed catch, no scheduler-shaped
  deterministic failure path (Phase 119 scheduler bug pattern absent here).
- Failure shape is load/contention only (never reproduces isolated — 110 verification 16/16 x2
  green). Absence of a deterministic code path is documented by this read.

## Park 2 — test/governance.test.mjs (operator workspaces delete/members)

**Verdict:** chemin déterministe: non — absence documentée · disposition: fermeture documentée en 125.

- Corrected real test coordinates: the test containing the header's `:242` starts at
  `test/governance.test.mjs:197` (`delete with full dispositions → 200; memberships
  moved/dropped; workspace, memberships and invites gone; audit rows for delete AND
  dispositions`). The name the header quotes — "operator-workspaces-members …" — belongs to a
  DIFFERENT test at `test/governance.test.mjs:253` (`GET
  /api/auth/operator/workspaces/:id/members returns members and active reassign targets (delete
  target + archived excluded)`). The header's recorded line and quoted name disagree; stated
  honestly here and corrected in the header (Task 3).
- Code path read: governance delete endpoint (server.js:~12130-12144) runs its purge inside
  `db.tx` (server.js:12136). Rollback discipline is pinned at the facade:
  `db-adapter.mjs:636-650` (`sqliteTx` — begin immediate / commit / catch-rollback-throw) and
  `db-adapter.mjs:652-671` (`pgTx` — checked-out client, commit / catch-rollback-throw, release
  in finally). A tx failure rethrows and surfaces as a non-200 response — no silent swallow.
- Failure shape is full-suite contention only; isolated green is the null result.

## Park 3 — test/locale-registry-fixture.test.mjs (i18n scan gate)

**Verdict:** chemin déterministe: non — absence documentée · disposition: fermeture documentée en 125.

- Corrected real test coordinates: the scan-gate test is at
  `test/locale-registry-fixture.test.mjs:161` (`the i18n scan gate reports zero findings across
  the fixture lifecycle`) — the header carries no usable line reference.
- Code path read: the test imports `scripts/i18n-scan.mjs` and calls `main(['--report'])`
  (test:161-164). The scan is deterministic: catalogue read → walk → report; `main` returns 0/1
  (scripts/i18n-scan.mjs:1608/1681 — read verified; the file itself is NOT touched by this
  phase, its repair is Phase 122 SCN-01..03). No catch, no swallow, no timing-dependent branch.
- Failure shape is scheduler/load contention (sibling corroboration in the backup-routes
  header), not code.

---

**Aggregate disposition for PARK-01:** all three verdicts are `non — fermeture documentée en
125` → **no INSERTED phase 121.1 is required**; Phase 122 may proceed directly after this phase.
