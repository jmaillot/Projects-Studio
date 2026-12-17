---
phase: 184-campaign-residue-hardening
plan: 184-01
subsystem: server-logo-routes, mcp-gates
tags: [security, symlink-containment, toctou, tier-gates, dedup]
requires: [phase-182 logo containment seams, phase-181 requireProjectPerm ladder]
provides: [containedReadableLogoPath GET read variant, requireProjectPermInDoc in-tx re-check, post-commit logo capture on workspace deletion, per-distinct-project batch tier evaluation]
affects: [server.js logo GET/deletion paths, mcp.js content-write tools]
tech-stack:
  added: []
  patterns: [red-first TDD cells, static source-slice pins (180 DR-slice idiom), tx-return-value capture]
key-files:
  created: []
  modified:
    - server.js
    - mcp.js
    - test/logo-containment.test.mjs
    - test/mcp-gates.test.mjs
    - docs/DEPLOY.md
    - .planning/phases/182-logo-unlink-containment/182-REVIEW-DISPOSITION.md
    - .planning/phases/182-logo-unlink-containment/182-SECURITY.md
    - .planning/phases/181-mcp-gate-alignment/181-REVIEW-DISPOSITION.md
    - .planning/phases/181-mcp-gate-alignment/181-SECURITY.md
decisions:
  - containedLogoPath stays PURE-STRING (no lstat/realpath inside); symlink containment lives in a GET-only read variant
  - in-tx tier re-check reuses requireProjectPerm verbatim (no second PROJECT_PERMS ladder, T-181-13)
  - logo capture moved INSIDE the deletion tx; value returned from the tx callback (db.tx returns fn's result on both sqlite and pg backends)
  - non-fixtureable race windows pinned as static source slices (180 precedent); behavioral cells for the fixtureable symlink case
metrics:
  duration: ~45 min
  completed: 2026-12-15
status: complete
commits: 5
plan_head_before: 88d2bb24
plan_head_after: 5fe57c55
---

# Phase 184 Plan 01: Campaign Residue Hardening Summary

Closed the three substantive 181/182 review residuals — symlink-following on the logo GET read (182 WR-02), the snapshot-vs-in-tx MCP tier TOCTOU (181 IN-02), the pre-tx logo-capture orphan race on workspace deletion (182 IN-02) — plus the batch tier-loop dedup (181 IN-01), all red-first with the dispositions reconciled to closed.

## Commits

| Hash | Subject |
|------|---------|
| 295400aa | test(184): red cells for campaign residue hardening (T-184-01/02/03/04) |
| e6624dd8 | fix(184): symlink containment on the logo GET read path (182 WR-02, T-184-01) |
| 26c7f33f | fix(184): in-tx tier re-check for MCP content writes + batch dedup (181 IN-02/IN-01, T-184-02/04) |
| 5fe57c55 | fix(184): post-commit logo capture on workspace deletion + disposition reconciliation (182 IN-02, T-184-03; SC4) |

## Red transcript (Task 1, commit 295400aa)

`node --test test/logo-containment.test.mjs test/mcp-gates.test.mjs` pre-fix:
**43 tests, 39 pass, 4 fail** — exactly the four new cells, each for the planned reason:

1. **WR-02 symlink GET [T-184-01]** (behavioral): `AssertionError: expected the
   refused-read 404 logoNotFound, got 200` / `200 !== 404` — the route followed the
   planted symlink inside `logos/` and served the outside sentinel's bytes.
2. **IN-02 ordering pin [T-184-03]** (source slice): `owner: the logo capture must
   come AFTER the deletion transaction — a pre-tx capture races a concurrent logo
   set/unset and orphans the blob (182 IN-02)`.
3. **IN-02 in-tx tier pin [T-184-02]** (source slice): `requireProjectPermInDoc`
   absent — 0 of the 11 expected in-tx re-check uses.
4. **IN-01 dedup pin [T-184-04]** (source slice): `the per-item loop re-evaluated
   ONE project ≤20× (181 IN-01) — the batch must evaluate per distinct project`.

## Per-task results

### Task 1 — Red cells (295400aa)
Four red cells committed alone with the transcript above. The symlink cell is fully
behavioral (real server, real FS). The two race-window cells (in-tx re-check,
post-commit capture) are **structural pins**: the honest concurrent-write scenario
needs a race hook inside the real server that the harness does not support — pinned
as source slices over `mcp.js`/`server.js` per the 180 DR-slice precedent the plan
explicitly permits. Green companions (legitimate flat-file serving byte-identical,
below-tier batch refusal Red-C4) already passed pre-fix.

### Task 2 — Symlink containment (e6624dd8, SC1)
- New `containedReadableLogoPath(file)` beside `containedLogoPath` (server.js):
  resolves through `containedLogoPath` first (string containment unchanged),
  then `fs.lstatSync` symlink refusal + `fs.realpathSync` containment of both the
  file and `LOGOS_DIR` root inside the real root. All failures → null.
- GET route additionally resolves through the read variant; refusal answers the
  identical `404 logoNotFound` and logs one `logWarn` shape-class line
  (`refusedLogoReadShape`: `symlink` / `outside-root` / `unreadable` / `non-contained-name`
  — never the raw value, WR-01 hygiene). Plain-missing files keep today's silent 404.
- **`containedLogoPath` remains PURE-STRING** — zero `lstat`/`realpath` inside it;
  the unlink sites (:10295 governance, :13777 owner delete, :15668 replace-unlink,
  :15733 logo delete) keep exact semantics. Static check: 0 lstat in the function body.
- DEPLOY.md §8 logo sentence extended in the same voice (one sentence).

### Task 3 — In-tx tier re-check + batch dedup (26c7f33f, SC2/SC5)
- New `requireProjectPermInDoc(ctx, freshDoc, projectId, minTier)` beside
  `requireProjectPerm` — locates the project in the tx-fresh doc and calls the SAME
  `requireProjectPerm` (single `PROJECT_PERMS` literal, count = 1, T-181-13 intact).
- **All 16 `requireProjectPerm` call sites walked; per-site decisions:**

| Site | Tool | Decision |
|------|------|----------|
| :1898 | create_task_from_template | pre-check stays + **in-tx re-check added** (`proj.id`, 'Can edit') |
| :2044 | create_task | pre-check stays + **in-tx re-check added** (`proj.id`, 'Can edit') |
| :2114 | update_task | already-in-tx (gates `projectsOf(d)` inside writeDoc) — **stays as-is** |
| :2180 | move_task | already-in-tx — **stays as-is** |
| :2206 | add_comment | pre-check stays + **in-tx re-check added** (`t.project`, 'Can comment') |
| :2229 | add_subtask | pre-check stays + **in-tx re-check added** ('Can edit') |
| :2258 | toggle_subtask | pre-check stays + **in-tx re-check added** |
| :2289 | set_dependencies | pre-check stays + **in-tx re-check added** |
| :2322 | handoff_task | pre-check stays + **in-tx re-check added** |
| :2373 | archive_task | already-in-tx — **stays as-is** |
| :2399 | restore_task | already-in-tx — **stays as-is** |
| :2624 | remove_subtask | pre-check stays + **in-tx re-check added** |
| :2655 | rename_subtask | pre-check stays + **in-tx re-check added** |
| :2690 | reorder_task | already-in-tx — **stays as-is** |
| :2744 | delete_comment | already-in-tx (inside writeDoc, `pp` from `projectsOf(d)`) — **stays as-is** |
| :2795 | create_tasks batch | per-item loop **replaced** by one evaluation per distinct project + **in-tx re-check added** (`proj.id`) |

- Batch dedup (SC5/T-184-04): the batch carries a single resolved birth project, so
  the per-item loop re-evaluated one project ≤20×; now ONE pre-tx evaluation
  (refusal semantics unchanged — Red-C4 green) + one in-tx re-check. The counting
  red cell is the structural pin: no injected-dep spy is reachable through the
  real-server harness (deps injected in server.js `createMcp`), so the per-item-loop
  absence is pinned over source, with behavioral refusal/positive cells as the
  no-regression half.

### Task 4 — Post-commit logo capture + SC4 reconciliation (5fe57c55, SC3/SC4)
- Both deletion paths now read the committed row INSIDE the tx right before the
  purge and return `data.logo.file` from the tx callback (`db.tx` returns the
  callback's value on both backends — verified in db-adapter.mjs `pgTx`/`sqliteTxScope`).
  `containedLogoPath` resolve + unlink + `logWarn` discipline unchanged; responses
  byte-identical (lifecycle cells green). `db.get` inside a tx body matches the
  existing mcp.js `writeDoc` precedent.
- Dispositions reconciled: 182 WR-02 skipped→fixed (e6624dd8), 182 IN-02
  skipped→fixed (5fe57c55); 181 IN-02 + IN-01 skipped→fixed (26c7f33f). 182
  SECURITY: T-182-08 accept→mitigate/closed, AR-1/AR-2 marked RESOLVED. 181
  SECURITY: phase-184 note added; AR-1 (T-181-06 test rate-limit budgeting) stays
  accepted — not touched, as directed.

## SC1–SC5 evidence

| SC | Evidence | Commit |
|----|----------|--------|
| SC1 | Symlink-in-logos/ cell: pre-fix 200+sentinel bytes → post-fix identical `404 logoNotFound`, sentinel byte-identical (sha256); legit flat-file serves byte-identical with same headers; 4 unlink-site cells unchanged green; `containedLogoPath` lstat-count = 0 | 295400aa → e6624dd8 |
| SC2 | `requireProjectPermInDoc` in-tx at all 10 pre-tx sites (pin ≥11 uses green); 6 already-in-tx sites verified untouched; single `PROJECT_PERMS` literal (count 1); 143/143 gate-suite green — no double-gating | 295400aa → 26c7f33f |
| SC3 | Ordering pin: `docLogo(` capture after `db.tx(` in BOTH delete regions — red pre-fix, green post-fix; workspace-logo/governance lifecycle cells green (blob still cleaned, responses identical) | 295400aa → 5fe57c55 |
| SC4 | Dispositions/registers reconciled closed with commit citations (verify grep "fixed" hit) | 5fe57c55 |
| SC5 | Per-item loop gone (pin green); Red-C4 below-tier batch refusal + batch positive cells unchanged green | 26c7f33f |

## Verification (final)

- Logo suite (`logo-containment` + `workspace-logo` + `governance`): 41 tests, 41 pass, 0 fail (t4 run incl. mcp-gates: 73/73)
- Gate suite (`mcp-gates` + `mcp` + `mcp-ops`): 143 tests, 143 pass, 0 fail
- Static pins (`release-identity` + `perm-drift`): 3 tests, 3 pass, 0 fail
- Full `npm test`: **3721 tests, 3687 pass, 0 fail, 34 skipped** (exit 0, ~588 s; baseline 3716+ preserved)
- Static: `containedLogoPath` pure-string (0 lstat inside); `PROJECT_PERMS` count = 1; 180/183 negative slices untouched (perm-drift green)

## Deviations from Plan

1. **[Rule 3 - Blocking] Branch creation**: the worktree started on detached HEAD;
   the intended `worktree-agent-phase-184` branch did not exist. Created it at the
   plan base and re-homed the red commit (no protected-branch contact).
2. **[Rule 3 - Blocking] node_modules restore**: the worktree lacked node_modules
   (boot error `@office-kit/xlsx`); symlinked the main checkout's node_modules
   (gitignored, zero new dependencies, no installs).
3. **[Plan-permitted] Structural pins** for the two non-fixtureable race cells and
   the batch dedup counting (real-server harness has no race hook / dep spy) —
   the plan's Task 1 text explicitly allows the DR-slice pattern; recorded above.
4. **[Rule 1 - Bug] Pin anchor re-aim**: the IN-01 pin anchored on the comment text
   the fix replaced; re-anchored to the stable `create_tasks: {` region marker.
5. **Plan-path correction**: the plan's `<automated>` verify blocks hardcode the
   main-checkout path (`/home/jmaillot/Projects/Projects-Studio`); all commands
   were run in this worktree instead, same commands.

## Self-Check: PASSED

- Commits 295400aa, e6624dd8, 26c7f33f, 5fe57c55 verified in `git log`.
- All modified files present in the worktree; suites green as recorded.
