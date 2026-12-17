---
phase: 179-backup-scope-filtering
reviewed: 2026-12-14T12:30:00Z
review_type: consolidated-fix-recheck
head_commit: fa3c6905
diff_base: 838547ec
depth: deep
files_reviewed: 18
files_reviewed_list:
  - server.js
  - export/restore.js
  - export/backup.js
  - test/restore-overwrite.test.mjs
  - test/restore-import.test.mjs
  - test/backup-export.test.mjs
  - test/backup-routes.test.mjs
  - test/backup-prune.test.mjs
  - test/backup-scheduler.test.mjs
  - test/gfs-kept-until.test.mjs
  - test/wal-visibility-trace.test.mjs
  - test/backup-tasks-api.test.mjs
  - test/fixtures/backup-runs-legacy-golden.json
  - docs/DEPLOY.md
  - docs/wiki/en/deploy-backups-restore.md
  - docs/wiki/fr/deploy-backups-restore.md
  - src/actions/actions.js
  - src/pages/backup.js
fix_commits_verified:
  - 66351604  # CR-01
  - c92ec771  # WR-02
  - b3bf7d70  # WR-01
  - 5db33d72  # IN-03
  - 9b55a3d6  # IN-05
  - f25404eb  # IN-06
  - ba56dab6  # IN-02 (+ IN-03 test-side)
  - fe870243  # IN-07
  - fb5ee6ee  # IN-01
  - d2a769d6  # IN-04
  - a317e2e2  # WR-02 follow-up gfs-kept-until
  - f89ddff7  # WR-02 follow-up wal-visibility-trace
  - 3cfe5f9f  # WR-02 follow-up backup-tasks-api
findings:
  critical: 0
  warning: 2
  info: 1
  total: 3
status: findings_open
verdict: findings_open
---

# Phase 179: Consolidated Fix Re-Review

**Reviewed:** 2026-12-14T12:30:00Z
**Mode:** fresh verifier — every claim below was re-derived from source, not from `179-REVIEW-FIX.md`
**Fix range:** `838547ec..fa3c6905` (14 commits: 12 fix + 2 docs)
**Depth:** deep (cross-file: route → engine call chain, engine → writer, client → route)

## Summary

The headline fix (CR-01) is **correct and complete for the stated defect**, and I could not find
any route variant that still lets a non-member `backup_operator` reach the overwrite. The WR-02
fix is correct, its four harness follow-ups are test-side only and honest, and the ceiling it
introduced does **not** create the "owner downgrade breaks a legit restore" defect the prompt asked
me to hunt for. WR-01 and IN-01…IN-07 are fixed as claimed. The full suite reproduces the
fixer's quadruple claim **exactly**: `3662 tests / 3628 pass / 0 fail / 0 cancelled / 34 skipped`.

Three defects survive. Two are **new** (a doc/behaviour mismatch in a doc *bullet that survived*
the IN-01/IN-04 rewrites, and the `?all=1` instance-tier asymmetry the fixer itself flagged), and
one is an **unfixed dependency** in the path the WR-01 fix relies on (re-tar entry order). None
is critical-tier: no control is defeated, no credential crosses a boundary that held before.

| ID | Severity | One line |
|----|----------|----------|
| WR-01 | warning | `docs/DEPLOY.md` still asserts a scoped archive "carries no credential or session material" — contradicted by its own next sentence (the very defect IN-01/IN-04 were filed to fix) |
| WR-02 | warning | `GET /api/backup/runs?all=1` returns instance-scope rows to any `restore_operator` — the asymmetry the fixer recorded as "NOT fixed" (re-filed, now with the sibling routes that expose the same gap) |
| IN-01 | info | WR-01's new tar-set self-check cannot pin entry *order*, and the re-tar contract it depends on is unenforced (`manifest.json` first) |

Detail on each below, plus a per-check verdict table.

## Check-by-check verdict

| # | Check | Verdict |
|---|-------|---------|
| 1 | CR-01 gate / ceiling / adversarial pass | ✅ correct — no reachable bypass found |
| 2 | WR-02 filter + 4 harness follow-ups test-side | ✅ correct and test-side only |
| 3 | `?all=1` observation adjudication | ❌ **real** → filed as WR-02 below |
| 4 | WR-01 tar entry-set self-check | ⚠️ improved as claimed, but **cannot** catch a swap (see IN-01) |
| 5 | IN-01…IN-07 docs/comments/tests truthful, EN/FR parity | ⚠️ mostly — **one doc bullet still false** (WR-01 below); parity kept |
| 6 | Regression sweep / quadruple claim | ✅ reproduced exactly; no weakened negative assertion, no deleted coverage |

---

## Warnings

### WR-01: `docs/DEPLOY.md` still asserts a scoped archive "carries no credential or session material" — the exact claim IN-01 and IN-04 were filed to remove

**File:** `docs/DEPLOY.md:1177-1178` (and its EN/FR wiki twins, `docs/wiki/en/deploy-backups-restore.md:133-134`, `docs/wiki/fr/deploy-backups-restore.md:141-143`)

**Issue:** The IN-01 commit (`fb5ee6ee`) inserted an accurate paragraph stating that a scoped
archive carries **every workspace's** rows of the four data tables ("dumped in full … cross-workspace
included"), and the IN-04 commit (`d2a769d6`) rewrote the *following* sentence to say "treat
**every** scoped archive from an earlier release as **credential-bearing** — the run history does
not distinguish tiers". Between those two edits, one bullet survived verbatim and still asserts the
opposite:

```
docs/DEPLOY.md:1177  dumped only in instance-scope archives, whose download is Super Admin only, which is why a
docs/DEPLOY.md:1178  scoped archive carries no credential or session material and its restore imports or overwrites
docs/DEPLOY.md:1179  data content only.
```

Read as written, that bullet says *every* scoped archive (current **and** legacy, since the
quantifier is unqualified) carries no credential material — immediately followed by "treat every
scoped archive from an earlier release as credential-bearing". The paragraph now contradicts
itself two sentences apart.

This is the same defect IN-01 (`179-REVIEW.md:142-147`) and IN-04 (`:174-184`) were filed for: an
operator-facing overstatement of scoped-archive containment. The fix touched the surrounding
sentences but left the offending clause untouched. For a *current*-release scoped archive the
bullet's narrow claim (no credential/session **table**) is true; the broken part is the unqualified
"carries no credential or session material", which an operator will read as "safe to share" for the
legacy archives too — the exact decision IN-04 was trying to make explicit. EN and FR carry the
identical clause (`":133-134"` / `":141-143"`), so parity is preserved but the defect is preserved
with it.

**Fix:** Qualify the clause to the current tier boundary and scope it to non-legacy archives, e.g.:

```diff
- dumped only in instance-scope archives, whose download is Super Admin only, which is why a
- scoped archive carries no credential or session material and its restore imports or overwrites
- data content only.
+ dumped only in instance-scope archives, whose download is Super Admin only, which is why a
+ scoped archive minted by this release carries no credential or session **table** (its data tables
+ are still dumped instance-wide — see above) and its restore imports or overwrites data content only.
```

Apply identically to the EN and FR wiki twins.

---

### WR-02: `GET /api/backup/runs?all=1` serves instance-scope run rows to non-instance-admins — the asymmetry the fixer recorded as "NOT fixed"

**File:** `server.js:12005-12016` (`visible()` in the `?all=1` branch)

**Issue:** The fixer's own observation (`179-REVIEW-FIX.md:178-181`) is **correct and should now be
treated as a live finding**, not a note. The `?all=1` unified cross-task branch admits instance-scope
rows for any caller who passed the operator gate at all:

```js
server.js:12005  const visible = async r => {
...
server.js:12011    if (scope.kind === 'instance') return true; // covered by the operator gate above
```

The "operator gate above" is `BACKUP_MANAGE || RESTORE_USE` (`server.js:11954`), which a
`restore_operator` (RESTORE_USE only) satisfies. So a `restore_operator` reading
`GET /api/backup/runs?all=1` receives per-run `filename`, `sha256`, `size_bytes`, `checksum_ok`,
`gfs_bucket` and the derived `label` for every **instance-scope** run — while the WR-02 parity
argument now guarantees the *legacy* `?taskId=` branches drop exactly those rows for the same
principal (`server.js:12096-12104`), and `/api/backup/download` refuses the archive with
`backupDownloadAdminOnly` (`server.js:13141-13144`).

This is metadata-only (no bytes), identical in blast radius to the WR-02 finding that *was* fixed
(`179-REVIEW.md:124-128`), which is why it sits at warning, not critical. But it is now strictly
worse than before the fix: the two history surfaces disagree about what a `restore_operator` may
see, and the fix's own justification ("metadata parity with the download gate") is falsified by the
sibling branch.

Two more sibling routes expose the same instance-tier gate gap to the same principal (both
**untouched** by this fix range — verified: `git diff 838547ec..HEAD -- server.js` contains no
`restore/stat` hunk, and `sed -n 11716,11745p server.js | grep -c isInstanceAdmin` → `0`):

- `POST /api/backup/restore/stat` (`server.js:11716-11745`) — gate is `RESTORE_USE || BACKUP_MANAGE`,
  then `select id, task_id, filename, uploaded, ftp_uploaded, smb_uploaded from backup_runs` by id
  with **no** `isInstanceAdmin` tier filter (`server.js:11728`). A `restore_operator` who guesses a
  run id gets a straight existence oracle for an instance archive *and* its stored filename.
- `POST /api/backup/restore/preview` (`server.js:12422`, no `isInstanceAdmin` reference in the whole
  handler) — a `restore_operator` receives `manifest.scope` plus manifest-derived `tables`
  (name/classification/rows) for an instance-scope archive.

Listing these as part of the same finding because the fix's stated invariant ("instance tier is
enforced server-side at the download route") is incomplete across the family. Scoping them out
explicitly would also be acceptable — but the WR-02 parity comment in `server.js:12086-12096`
now reads as if the whole history surface is gated.

**Fix:** Mirror the legacy filter in the `?all=1` branch (one line), and decide the stat/preview
question explicitly:

```diff
-        if (scope.kind === 'instance') return true; // covered by the operator gate above
+        // WR-02 parity: the instance tier is Super-Admin-only on download; the
+        // metadata view must not be wider than the byte view (T-90-02).
+        if (scope.kind === 'instance') return isInstanceAdmin(user);
```

For `restore/stat` and `restore/preview`, either add
`if (scopeRow?.kind === 'instance' && !isInstanceAdmin(user)) return fail(res, 403, 'backupDownloadAdminOnly', …)`
after the run-row read, or record a decision that manifest metadata of an instance archive is
allowed for `restore_operator` (in which case say so in the WR-02 comment and the docs).

---

## Info

### IN-01: WR-01's tar-set self-check pins the entry *set*, not entry order — and the re-tar contract it depends on (`manifest.json` first) is unenforced by the helper it guards

**File:** `test/restore-import.test.mjs:574-580` (new self-check), `test/restore-import.test.mjs:568-572` (re-tar), `export/restore.js:363-383` (`readArchiveEntries`, no entry-0 assertion)

**Issue:** The WR-01 fix is a genuine improvement and I confirmed it does what the commit message
says: it re-reads the crafted archive with `tar -tzf` and asserts `tarNames.has(t.path ?? \`${t.name}.ndjson\`)`
for every manifest table before the restore assertions run. I verified by mutation that the getter
is honestly wired — setting `security_log.path = 'tables/security_log.ndjson'` in the crafted
manifest makes the self-check fail (`pass 0`), so it is not a tautology over the writer's own name.

But the self-check is a **set** membership test, so the precise failure mode the finding described
("a bug that silently *swapped* a table's file for another's would sail through") is still not
caught when the swap is an *ordering* swap. I confirmed empirically that:

- `tar -tzf` preserves archive order (`security_log.ndjson` before `users.ndjson` when created
  that way) — `tar -tzvf` with `-v` likewise;
- `extractArchive` does not compare manifest order to archive order and happily extracts a
  reordered tar (verified: `OK extracted [ 'security_log.ndjson', 'users.ndjson', 'manifest.json' ]`);
- per-entry integrity is enforced against the manifest, so a **name-preserving** reorder passes
  cleanly (verified directly through `extractArchive` with a swapped content/name pairing — see
  the note below — the run returns `OK: swap tolerated`).

Separately, the re-tar's own stated contract — `manifest.json` first (entry 0) — is not asserted
anywhere: `readArchiveEntries` has no entry-0 check, and the SC3 case only requires *some*
`manifest.json` entry to satisfy `streamVerifyArchive`'s "manifest body captured" rule. Swapping the
first two entries of the crafted tar keeps the case green.

None of this is exploitable (the crafted tar is self-hashed via `expectedSha256: sha256Hex(crafted)`,
so it is a test-only fixture), which is why this stays info. It is noted because WR-01's fix
advertises the swap scenario as closed, and it is not.

**Fix:** Pin order as well as membership, in one extra assertion after the existing check:

```js
assert.equal([...tarNames][0], 'manifest.json', 'the re-tar keeps the writer entry-0 contract (manifest first)');
// and, for the table-set pin, compare ordered slices rather than set membership:
const tarList = execFileSync('tar', ['tzf', crafted], { encoding: 'utf8' }).trim().split('\n');
const declared = manifest.tables.map(t => t.path ?? `${t.name}.ndjson`);
assert.deepEqual(
  tarList.filter(n => declared.includes(n)),
  declared,
  'the re-tar emits every manifest table in manifest order',
);
```

---

## CR-01 — full verification record (no finding; recorded because the fixer requested human sign-off)

The fixer flagged the ceiling "requires human verification" (`179-REVIEW-FIX.md:53-55`). I traced it
end to end and found nothing to fix. Evidence, all from current source:

**Gate placement (`server.js:12797-12810`, before any destructive step or lock claim):**

- The membership read moved *out* of `if (projectScope)` into an unconditional block. The lock probe
  (`server.js:12819`) and `claimRestoreLock` (`:12827`) both follow it → a refused trigger never
  touches the lock (pinned by the new test at `test/restore-overwrite.test.mjs:936-951`:
  `claimed_by` stays `null`, `restore_runs` count `0`, target doc byte-identical).
- Correct 403 family: `400 restoreNoWorkspace` + `restore_refused:restoreNoWorkspace` audit
  (`server.js:12801-12809`) — the same keyed family and HTTP status the project branch has used
  since BKRST-05 (`server.js:12485-12486`), so no new refusal vocabulary and no client change is
  required (`src/actions/actions.js:5227` already maps it, all 5 locales present).
- `superAccess` (`isInstanceAdmin(user) && SUPER_ACCESS`, `server.js:12798`) is the same union the
  other four restore triggers use (`server.js:12478`, `12646`, `1538`) — not a new escape hatch.
  Honours the `SUPER_ACCESS=false` opt-out, so the DR escape cannot silently outlive an instance's
  stricter policy.
- **Project branch:** the message is now conditional (`server.js:12806-12808`) but the gate condition
  and the `projectScope` derivation (`:12797`) are byte-identical to the pre-fix
  `if (projectScope) { ... }` — no regression.
- **Instance scope:** still refused earlier by `scope.kind !== 'workspace' && scope.kind !== 'project'`
  at `server.js:12781-12784`, and the DR route (`/api/backup/restore/instance`, `server.js:12571`)
  is untouched by this commit.
- **Import-as-new:** untouched (`/api/backup/restore` @ `server.js:12422`; restore.js drifted to
  `:1099-1108` only because the CR-01 hunk shifted lines — the workspace branch still creates a new
  workspace and never reads `targetWorkspaceId`).

**Adversarial pass — could a non-member still reach the overwrite?**

| Path | Result |
|------|--------|
| workspace scope, `targetId` = victim | Refused at `server.js:12800` (no membership row) |
| project scope, `targetId` = victim | Refused at the same block (unchanged behaviour) |
| instance scope via overwrite | Refused earlier at `server.js:12781` (scope-kind allow-list) |
| import-as-new (`/api/backup/restore`) | Cannot reach `restoreOverwriteUnit`; new workspace only |
| retry / throttle / race | Throttle key `restoreoverwrite|<id>` 5/15 min consumes a try before the gate; lock claim is CAS — a refused trigger leaves `claimed_by` null (pinned) |
| pre-restore snapshot | `export/restore.js:2043` runs **after** the gate; and the writer's `runExport({kind:'workspace', id})` is not workspace-filtered at all (it dumps every table in full, `export/backup.js:855-869` parenthesises copies), so the snapshot was never a membership oracle — the pre-fix "snapshot also unchecked" note in CR-01 (`179-REVIEW.md:88`) is closed by construction. |
| engine called directly | `restoreOverwriteUnit` is only exported for tests; the route is the sole production caller (`grep restoreOverwriteUnit` → `server.js:12841` only). A missing `roleCeiling` preserves historical behaviour, which is why the engine tests stayed green — documented at `export/restore.js:2228-2229`. |

**Ceiling — does it create a new defect?**

- `ROLE_RANK_CEILING` / `RANK_ROLE_CEILING` (`export/restore.js:2231-2233`) are consistent inverses
  (viewer 1 … owner 4); `ceilingRank` is `null` for an absent/unknown ceiling, so engine-level and
  instance-admin callers keep the historical uncapped path.
- Membership rows above the ceiling are downgraded **and counted** (`export/restore.js:2242-2246`,
  summary at `:2522`); invites likewise (`:2289-2296`, summary at `:2524`). The new test pins both
  counts and asserts the landed roles (`test/restore-overwrite.test.mjs:365-395`).
- Retention re-grant is capped only **below** member (`export/restore.js:2265`:
  `ceilingRank < ROLE_RANK_CEILING.member ? … : 'member'`). So an admin-rank operator whose archive
  roster omits them is re-granted **member**, not admin — a *narrowing*, never an escalation.
- **"Owner restoring their own workspace loses nothing":** an owner operator → `ceilingRank = 4` →
  no row can exceed it → zero downgrades. Confirmed by construction and by the pre-existing
  flag-3 retention test (`test/restore-overwrite.test.mjs:355-363`) staying green.
- **Interaction with last-owner logic (`server.js:8170` GS-02 / `:7921` guardRefuse):** the ceiling
  can only *lower* roles. A lowered owner still leaves *an* owner row (the operator themselves is
  retained at ≥ viewer, and an owner operator is never lowered), so the "sole owner" invariant is
  not newly breakable by a restore — the last-owner guard is a **login-path** guard and is not on
  this code path at all.
- **Interaction with provenance (`server.js:8152`/`8156`):** the ceiling does not touch
  `provenance`; `export/restore.js:2254` still carries `r.provenance ?? 'manual'` verbatim. That is
  the *residual* of the original CR-01 concern and it is a real (pre-existing, now reachable only by
  a member) active-directory provenance-rewrite vector — see the observation block below. It is
  **not** a ceiling-induced defect and does not defeat the live-membership control, so it is not
  filed as a finding here.

**Suite-level confirmation:** the full suite passes with the gate live (see check 6), and the
fixture was updated to plant the operator as a live owner member (`test/restore-overwrite.test.mjs:851-860`,
`:1609-1619`) — i.e. existing legitimate flows were adapted at the fixture boundary, not by weakening
the gate.

---

## Residual observations (not findings — out of the fix's scope, recorded for the phase close)

1. **Archive-controlled `provenance` on the overwrite roster.** `export/restore.js:2254` admits
   `provenance: r.provenance ?? 'manual'` from the archive. A workspace member exercising a
   workspace-scope overwrite (now the *only* principal who can) can therefore tag another member's
   row `group:<guid>`, which the login-time group sync will later treat as group-managed and may
   downgrade or delete (`server.js:8148-8180`). Verified directly: an extracted
   `memberships.ndjson` row with `provenance:"group:team-guid-abc"` survives with the tag intact and
   the engine copies it. Medium-ish data-integrity vector, but the attacker is a legitimate member
   and the ceiling bounds the role write; recommend a follow-up to force `provenance:'restore'` (or
   drop archive provenance) on the overwrite roster path rather than ferrying it.

2. **Ceiling downgrades are reported server-side only.** `summary.memberships.downgraded` /
   `summary.invites.downgraded` land in `restore_runs.summary` (`export/restore.js:2522-2524`), but
   the restore-history row renders only `summary.skipped` (`src/pages/backup.js:847-849`), so an
   admin who overwrites a workspace and silently demotes three co-owners sees nothing in the UI.
   The fix description's "never silently" (`179-REVIEW-FIX.md:42-44`) is true of the *data* and false
   of the *product surface*. Surfacing `downgraded` in the Run cell (one line in
   `restoreRunTr`) would close it.

3. **`docs/DEPLOY.md:1178` line is over-long** (the IN-04 insert pushed it past the file's wrap
   width) and `server.js:12115` (the legacy `select` statement) — cosmetic only, prettier passes.

---

## Regression sweep

- **Full suite reproduced exactly** on `fa3c6905`: `npm test` → `tests 3662 / pass 3628 / fail 0 /
  cancelled 0 / skipped 34` (`duration_ms 577366`). Matches `179-REVIEW-FIX.md:202-203` numeral for
  numeral.
- **No negative assertion weakened.** The four harness follow-ups each *narrow* the read principal
  and *add* rigour: `gfs-kept-until` keeps every assertion and switches the history reader to the
  admin (`test/gfs-kept-until.test.mjs:74-80`); `backup-prune` **adds** a non-vacuity guard
  (`assert.ok(body.runs.length >= 1, …)`, `test/backup-prune.test.mjs:252`) that did not exist
  before; `backup-scheduler` and `backup-tasks-api` change only the client used for the wait loop.
  All four are test-side only — `git show a317e2e2 f89ddff7 3cfe5f9f --stat` touches `test/*` only.
- **Golden fixture regen is honest.** `test/fixtures/backup-runs-legacy-golden.json` now freezes
  `{runs: []}` for both branches; the seeded rows are all instance-scope (`test/backup-routes.test.mjs:370-374`)
  and the caller is a plain operator, so the frozen expectation is the *authorized* view. The
  byte-identity gate is consequently vacuous (`assert.deepEqual({runs: []}, {runs: []})`), but the
  replacement coverage is stronger: the new dedicated parity test asserts operator `[]` / admin
  non-empty / no `scope` key (`test/backup-routes.test.mjs:434-454`). Net: no lost coverage.
- **`scope` stripping is real.** `const { scope: _internal, ...pub } = r` at `server.js:12007-12008`
  and `:12109-12111`; pinned by the new test's `assert.ok(!('scope' in r))`.
- **Lint/format:** `npx eslint` on all 12 touched source/test files → exit 0; `npx prettier --check`
  on the code, docs and fixture → all clean.
- **Read-only respected:** working tree clean at the end of the review (`git status --short` empty);
  all mutation probes ran on throw-away copies under `/tmp/opencode` and in a temp `DATA_DIR`.

---

_Reviewed: 2026-12-14T12:30:00Z_
_Reviewer: the agent (gsd-code-reviewer, adversarial re-check)_
_Depth: deep_
_Verdict: **findings_open** — WR-01 (docs self-contradiction), WR-02 (`?all=1` + sibling routes instance-tier gap), IN-01 (WR-01 fix cannot catch a swap / entry-0 unenforced)_
