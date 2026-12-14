---
phase: 179-backup-scope-filtering
fixed_at: 2026-12-14T12:05:00Z
review_path: .planning/phases/179-backup-scope-filtering/179-REVIEW.md
iteration: 1
findings_in_scope: 10
fixed: 10
skipped: 2
status: partial
---

# Phase 179: Code Review Fix Report

**Fixed at:** 2026-12-14
**Source review:** `.planning/phases/179-backup-scope-filtering/179-REVIEW.md`
**Iteration:** 1

**Summary:**
- Findings in scope: 10 (CR-01, WR-01, WR-02, IN-01…IN-07 — fix scope `critical_warning` + the info findings that were safe comment/test-hygiene fixes)
- Fixed: 10
- Skipped: 2 (IN-08, IN-09 — out of scope by binding disposition, see below)

## Fixed Issues

### CR-01: Workspace-scope overwrite restore has no live-membership gate — archive roster verbatim-injects members and uncapped roles into any workspace

**Status:** fixed: requires human verification (role-ceiling logic change)
**Files modified:** `server.js`, `export/restore.js`, `test/restore-overwrite.test.mjs`
**Commit:** `66351604`

**Applied fix:**

- **Route gate (server.js, post-confirmName, pre-lock):** the overwrite route's live-membership
  gate now covers ALL overwrite scopes, not just project. A non-member operator is refused
  `400 restoreNoWorkspace` with a `restore_refused:restoreNoWorkspace` audit row (the SAME keyed
  family the project branch has ridden since BKRST-05) BEFORE the restore lock is claimed.
  Members pass; `isInstanceAdmin(user) && SUPER_ACCESS` is the designated DR escape (ceiling-free).
- **Role ceiling (server.js):** the route computes `roleCeiling` — `null` for an instance-admin
  operator, else the operator's LIVE membership role in the target — and passes it into
  `restoreOverwriteUnit` as `roleCeiling: roleCeiling ?? undefined`.
- **Engine ceiling (export/restore.js):** `ROLE_RANK_CEILING` / `RANK_ROLE_CEILING` maps; archive
  memberships AND invites above the ceiling are downgraded to the operator's rank (never
  silently — counted in `summary.memberships.downgraded` / `summary.invites.downgraded`); the
  operator retention re-grant is capped when the ceiling is below member. Absent/undefined
  `roleCeiling` preserves the historical uncapped behavior (engine-level tests unaffected).
- **Regression tests (test/restore-overwrite.test.mjs):** fixture `bootOverwriteWorld` plants the
  operator as a live owner member of `ws-ow` (plus the outbox world); 3 new tests pin
  (a) non-member backup_operator → 400 `restoreNoWorkspace` + audited + zero `restore_runs` rows +
  lock untouched + target byte-identical; (b) instance-admin (non-member) → 200, run lands done,
  lock released; (c) engine `roleCeiling: 'member'` → owner roster row downgraded, planted
  owner-rank invite downgraded, both downgrades reported in the summary.

**Human verification requested:** the ceiling semantics (which roles may act, downgrade
arithmetic, retention re-grant cap) are a logic change — review the `ROLE_RANK_CEILING` mapping
against the intended DR authority model before phase close.

### WR-02: /api/backup/runs legacy taskId branch leaks instance-run metadata (filename/sha256/scope) to non-instance-admins

**Files modified:** `server.js`, `test/backup-routes.test.mjs`, `test/backup-scheduler.test.mjs`, `test/backup-prune.test.mjs`, `test/fixtures/backup-runs-legacy-golden.json`, `test/gfs-kept-until.test.mjs`, `test/wal-visibility-trace.test.mjs`, `test/backup-tasks-api.test.mjs`
**Commits:** `c92ec771`, `a317e2e2`, `f89ddff7`, `3cfe5f9f`

**Applied fix:**

- Both legacy branches (`?taskId=manual` and `?taskId=<id>`) now select `scope` and pass rows
  through `legacyVisibleRows`: when the caller is not an instance admin, parsed
  `scope.kind === 'instance'` rows are DROPPED (mirroring the download gate's
  `backupDownloadAdminOnly` posture at server.js:13094 — metadata parity, dropped never error'd;
  unparseable scope rows pass through, same as the download gate).
- `historyChrome` now destructures `scope` out (`const { scope: _internal, ...pub } = r;`) so the
  raw scope JSON stays internal (D-14 projection contract) — it is filter input only.
- Follow-ups (commits `a317e2e2`, `f89ddff7`, `3cfe5f9f`): the full-suite regression sweep caught
  four test harnesses that read instance-scope rows through the legacy history AS a plain
  backup_operator — `gfs-kept-until` (8 keptPosition/GFS tests), `wal-visibility-trace` (writer
  confirmation step), `backup-tasks-api` (`waitApiRun`) and `backup-prune` (golden key-set read).
  Each now rides an instance-admin client for that read (the self-visibility / read-your-writes
  property under test is unchanged: same server, same connection that wrote the row). Route
  parity itself is pinned by a new dedicated test in `test/backup-routes.test.mjs` (operator sees
  `[]`, admin sees the rows, no `scope` key in the payload).
- Golden fixture `test/fixtures/backup-runs-legacy-golden.json` regenerated deliberately via
  `GOLDEN_CAPTURE=1` per its own documented procedure and inspected before commit (the seeded
  rows are instance-scope and the caller is a non-admin operator → the frozen response is now
  `{runs: []}` — the byte-identity gate still holds against the NEW authorized behavior).

### WR-01: SC3 pre-fix-compat test hashes its own crafted output — the integrity seam it mirrors is not exercised

**Files modified:** `test/restore-import.test.mjs`
**Commit:** `b3bf7d70`

**Applied fix:** after the crafted re-tar, the fixture now re-reads the archive with
`tar -tzf` and asserts the entry-name set covers `t.path ?? \`${t.name}.ndjson\`` for every
manifest table — before the restore assertions. The restore hashes this very file, so without
the pin a re-tar bug that swapped or dropped a table file would sail through as "reader
tolerated the legacy shape".

### IN-01: Scoped table dump is whole-table, not scope-filtered — a workspace/project archive still carries every other workspace's rows

**Files modified:** `docs/DEPLOY.md`, `docs/wiki/en/deploy-backups-restore.md`, `docs/wiki/fr/deploy-backups-restore.md`
**Commit:** `fb5ee6ee`

**Applied fix:** the scope-tiered paragraph now qualifies that the four data-classified tables
are **dumped in full** — every workspace's rows ride a scoped archive (cross-workspace included)
— and it is the RESTORE that splices only the archived scope's fragment into the target. The
tier-boundary statement (no credential/operational tables below instance tier) is kept.

### IN-02: `CREDENTIAL_TABLES` test constant omits operational tables that carry identity/linkage material

**Files modified:** `test/backup-export.test.mjs`
**Commit:** `ba56dab6`

**Applied fix:** renamed `CREDENTIAL_TABLES` → `SENSITIVE_TABLES` and rewrote the comment
truthfully: the names are a TEST-side expectation SAMPLE of the credential/secret-bearing family,
NOT the exhaustive set (oidc_identities, security_log, audit_log, email_outbox and the rest of
the operational family also carry identity/PII/secret material — excluded by the classification
assertions, never by this list).

### IN-03: Header/doc comment cites `export/restore.js:47-51` for the allow-list but the enforcing code is `:83-85`

**Files modified:** `export/backup.js` (commit `5db33d72`), `test/backup-export.test.mjs` (citation corrected inside the IN-02 comment block, commit `ba56dab6`)
**Commits:** `5db33d72`, `ba56dab6`

**Applied fix:** both citations now point at `export/restore.js:83-85` — the enforcing
`ALLOWED_TABLE_NAMES` construction — instead of the `:47-51` doctrine comment block.

### IN-04: Docs promise a `backup_runs` enumeration but give no query

**Files modified:** `docs/DEPLOY.md`, `docs/wiki/en/deploy-backups-restore.md`, `docs/wiki/fr/deploy-backups-restore.md`
**Commit:** `d2a769d6`

**Applied fix:** the legacy-archive guidance now reads: treat **every** scoped archive from an
earlier release as **credential-bearing** — the run history does not distinguish tiers — and
treat the sharing or mirroring of any of them as a disclosure decision to make deliberately.

### IN-05: Header bullet claim "identical archive content" for the instance branch is slightly overstated

**Files modified:** `export/backup.js`
**Commit:** `9b55a3d6`

**Applied fix:** the instance-branch comment now claims an identical **table set, order and
capability** — bytes still differ per run (manifest.createdAt, uniquified filename).

### IN-06: `scopeTokenFor(undefined) === 'instance'` — malformed scope labeled as instance in filenames before failing

**Files modified:** `export/backup.js`
**Commit:** `f25404eb`

**Applied fix:** comment documents that the token is a FILENAME/LABEL nicety only, never the
tier authority: `undefined` (malformed stored scope) falls through to the 'instance' token in a
name that never publishes, and the DOWNLOAD route re-derives the tier from the run row's STORED
scope (server.js:13087-13094).

### IN-07: Test extraction paths are fixed sibling names — harmless but not collision-proof by construction

**Files modified:** `test/backup-export.test.mjs`
**Commit:** `fe870243`

**Applied fix:** both SEC-01 extraction dirs are derived per run via `crypto.randomUUID()`
(already imported) — a crashed predecessor or a parallel suite shard can never collide with or
silently reuse a stale extraction.

### WR-03: `docs/DEPLOY.md` still asserts a scoped archive "carries no credential or session material" — self-contradicted two sentences later

**Files modified:** `docs/DEPLOY.md`, `docs/wiki/en/deploy-backups-restore.md`, `docs/wiki/fr/deploy-backups-restore.md`
**Commit:** `2de4e80d`

**Applied fix:** the surviving bullet is now qualified to the current tier boundary in all three
docs (EN/FR semantics aligned): a scoped archive **minted by the current release** carries no
credential or session **table** (its data tables are still dumped instance-wide — see above) and
its restore imports or overwrites data content only — legacy archives are explicitly NOT covered,
and the following sentence's "treat every scoped archive from an earlier release as
credential-bearing" now reads without self-contradiction. prettier clean on all three.

### WR-04: Instance-tier metadata visible to any `restore_operator` across the history/stat/preview family — `?all=1` returns instance-scope rows, plus two sibling routes with the same gap

**Files modified:** `server.js`, `test/backup-routes.test.mjs`, `test/restore-preview.test.mjs`, `test/restore-stat.test.mjs`, `test/restore-source-param.test.mjs`, `test/restore-source-resolution.test.mjs`, `test/restore-s3-e2e.test.mjs`
**Commit:** `0744b8ca`

**Applied fix:** WR-02's instance-tier semantics (mirror the `backupDownloadAdminOnly` download
gate; reuse `isInstanceAdmin`, never duplicate the posture) extended to all three surfaces. The
`?all=1` `visible()` now returns `isInstanceAdmin(user)` for instance-scope rows (dropped, never
error'd — same posture as `legacyVisibleRows`); `restore/stat` selects `scope` and refuses a
non-instance-admin with keyed + audited `403 backupDownloadAdminOnly` AFTER the role/source gates
and BEFORE location resolution (the download route's T-90-02 posture, mirrored verbatim); the
`restore/preview` route carries the identical gate. Test-side: new dedicated parity tests (operator
sees `[]` on `?all=1` / admin sees the rows, no `scope` key; stat 403 + audit + admin three-state
present through a live fake FTP seam; preview 403 + audit + admin 200 with manifest scope), plus
the WR-02-style harness follow-ups — the instance-scope fixture reads in `restore-preview`,
`restore-source-param`, `restore-s3-e2e` and `backup-routes` (restore-upload preview) now ride an
instance-admin client, and the `?all=1` fail-closed-scope test asserts the honest empty authorized
slice. No golden-fixture change: the frozen snapshot covers the legacy `?taskId=` branches only.
**Observation (out of scope, flagged for a follow-up finding):** `GET /api/backup/restore/backups`
(the restorable list) does not select `scope` and shows instance-scope rows (filename + sha256) to
any `restore_operator` — a fourth sibling surface the recheck did not list; left untouched per the
directed three-route scope.

### IN-10: WR-01's tar entry-set self-check pins set membership, not entry order — the `manifest.json`-first re-tar contract is unenforced

**Files modified:** `test/restore-import.test.mjs`
**Commit:** `be9ae86b`

**Applied fix:** the SC3 fixture self-check now pins ORDER as well as membership: `tarList[0] ===
'manifest.json'` (the writer entry-0 contract) and `assert.deepEqual(tarList.filter(n =>
declared.includes(n)), declared)` (every manifest table in the manifest's declared order — an
ordering swap now fails the fixture). To make the pin honest, the re-tar itself was changed to emit
entries in manifest-declared order (previously it walked `readdirSync` order, which the new
assertion correctly flagged as a fixture-order drift); the walk remains for any non-table files.

### WR-05: `GET /api/backup/restore/backups` shows instance-scope rows' filename/sha256 to any `restore_operator` — the fourth sibling surface of the WR-02/WR-04 instance-tier gap

**Files modified:** `server.js`, `test/backup-routes.test.mjs`, `test/restore-preview.test.mjs`, `test/restore-source-param.test.mjs`, `test/restore-source-resolution.test.mjs`, `test/restore-s3-e2e.test.mjs`
**Commit:** `24276d53`

**Applied fix:** the WR-04 pattern (`0744b8ca`) mirrored verbatim on the restorable-list route —
the surface the WR-04 entry above flagged as the fourth sibling. The list query now selects
`scope` (filter input only), and for a non-`isInstanceAdmin` caller instance-scope rows are
DROPPED, never error'd — the `legacyVisibleRows` drop posture (WR-02), NOT a route-wide 403, so
workspace/project rows stay visible and the drawer stays usable for a plain `restore_operator`;
unparseable scope keeps the row (not provably instance-tier — the download gate's posture), and
the raw scope JSON stays INTERNAL (D-14: the payload map publishes an explicit field list, so the
frozen render-only row shape is untouched). No per-row keyed 403 was added here: the list has no
per-row fetch sibling — the per-row payloads (stat/preview/download) already carry the audited
`backupDownloadAdminOnly` gate from WR-04/pass-1. Test-side: a dedicated WR-05 parity test in
`backup-routes.test.mjs` (restore_operator sees `[]`, admin sees the golden rows, no `scope` key),
plus the WR-04-style harness adaptations — the restore-upload list read rides the admin client,
the "honest dual-location rows" test pins the operator's empty authorized slice before reading the
row contracts as admin, and both `makeBackupOpAndRun` helpers (source-param, source-resolution)
assert the operator's empty slice and resolve the run via the admin client; the S3 e2e drops its
now-unreachable plain-operator list read.

## Skipped Issues

### IN-08: SEC-01 scope boundary is a writer-side guarantee; the reader tolerates operational tables in scoped archives (recorded contract decision)

**File:** `export/restore.js:83-85`
**Reason:** deliberate contract decision, recorded 2026-12-14 and user-approved in
`179-REVIEW-DISPOSITION.md` — the reader-ingestion semantics stay as-is; the role-ceiling
option (implemented under CR-01 above) is the only sanctioned change to this surface. SECURITY.md
recording is handled at phase close per the disposition.

### IN-09: `restore-staging/` and `restore-swap-*` swept only at boot

**File:** `server.js` (legacy history branch)
**Reason:** accepted operational residue per `179-REVIEW-DISPOSITION.md` — rows are swept only
at boot time; no change requested.

## Observations

- **`?all=1` asymmetry (NOT fixed, per instruction):** the unified cross-task history variant
  (`GET /api/backup/runs?all=1`) was NOT given the WR-02 instance-tier filter — only the legacy
  `?taskId=` branches were. If instance-scope rows are visible there to non-admins, a follow-up
  finding should track it.
- **Golden fixture semantics:** the frozen legacy snapshot now encodes the POST-WR-02 authorized
  view (`{runs: []}` for the non-admin caller). Its role changed from "response is byte-stable"
  to "response is byte-stable **for the caller's authorized slice**".

## Verification

**Where it ran:** focused suites + WR-02 follow-up suites in the isolated worktree
(`.claude/worktrees/rf-179-2797388-1797242440`); eslint/prettier from the main checkout against
worktree file paths (no `node_modules` in the worktree); the final full `npm test` in the MAIN
checkout after the fast-forward (the numbers below are reproducible from the current tree).

- Verification bar (worktree, pre-merge): `node --test test/restore-import.test.mjs
  test/backup-export.test.mjs test/restore-overwrite.test.mjs` → **72 tests / 72 pass / 0 fail /
  0 skipped** (69 baseline + 3 new CR-01 tests).
- WR-02 blast-radius suites (worktree, pre-merge): backup-scheduler + backup-prune + backup-routes
  + backup-download → 47 tests / 45 pass / 0 fail (2 auto-skipped).
- Follow-up regressions (main checkout): `gfs-kept-until` 8/8, `wal-visibility-trace` 6/6,
  `qualify-contrast` + `qualify-runner` 34/34, `backup-tasks-api` 20/20.
- eslint: clean on all touched files. prettier --check: clean on all touched files (incl. the
  golden fixture and the three docs).
- **Full `npm test` (main checkout, post-fast-forward): 3662 tests / 3628 pass / 0 fail /
  0 cancelled / 34 skipped** (skips pre-existing).
- Working tree clean after cleanup (only the orchestrator-owned `179-REVIEW.md` left untracked).

**Pass 2 (this iteration, main checkout — commits `2de4e80d`, `0744b8ca`, `be9ae86b`):**
focused quadruple `node --test test/restore-import.test.mjs test/backup-export.test.mjs
test/restore-overwrite.test.mjs test/backup-routes.test.mjs` → **90 tests / 89 pass / 0 fail /
1 skipped** (the pre-existing GOLDEN_CAPTURE capture cell); blast-radius suites
(restore-preview, restore-stat, restore-source-param, restore-source-resolution,
backup-history-client, backup-prune, backup-scheduler, backup-tasks-api, gfs-kept-until,
wal-visibility-trace) → **163 / 162 / 0 / 1 skipped**; backup-download → **7 / 6 / 0 / 1
skipped**; eslint + prettier clean on all touched files. Full `npm test` (final tree):
**3665 tests / 3631 pass / 0 fail / 0 cancelled / 34 skipped** (skips pre-existing).

---

_Fixed: 2026-12-14_
_Fixer: the agent (gsd-code-fixer)_
_Iteration: 1_
