---
phase: 184-campaign-residue-hardening
reviewed: 2026-12-15T00:00:00Z
depth: deep
files_reviewed: 5
files_reviewed_list:
  - server.js
  - mcp.js
  - test/logo-containment.test.mjs
  - test/mcp-gates.test.mjs
  - docs/DEPLOY.md
findings:
  critical: 0
  high: 0
  medium: 1
  low: 2
  info: 3
  total: 6
status: issues_found
---

# Phase 184: Code Review Report (campaign residue hardening)

**Reviewed:** 2026-12-15
**Depth:** deep (diff 88d2bb24..0f427186)
**Files Reviewed:** 5
**Status:** issues_found

## Summary

The phase closes three residue findings: (1) a read-side symlink containment
variant for the logo GET route, (2) in-transaction tier re-checks for MCP
content writes against the tx-fresh doc, and (3) moving the workspace-delete
logo capture inside the deletion tx on both paths. The core mechanisms are
correct: `writeDoc` genuinely re-reads the row inside its own `db.tx`
(mcp.js:431), so `requireProjectPermInDoc` observes the committing state; the
in-tx gate reuses `requireProjectPerm` (single ladder discipline preserved);
both delete paths now capture `docLogo(committed)` from a read inside the tx
and correctly skip the unlink when the tx throws (blob stays referenced — no
orphan, no wrong-target unlink); `delete_comment` already gates inside its
`writeDoc` callback (mcp.js:2763) so it is not a missed site. No critical or
high findings. One medium on the read-containment TOCTOU claim, two low, three
info.

## Medium

### MD-01: containedReadableLogoPath residual TOCTOU — realpath→open is not atomic; code comment overclaims under a racing local writer

**File:** `server.js:15636-15650` (helper), consumed at `server.js:15756-15781`

**Issue:** The sequence `lstatSync(p)` → `realpathSync(p)` → `statSync(real)` →
`createReadStream(real)` is three independent syscalls with no atomicity. For
the *described* threat (a statically planted symlink inside `logos/`) the fix
is correct and complete: lstat refuses the link, and even when the link passes,
`realpathSync` resolves to the real target so the stream opens the real path.
BUT if the writer swaps the resolved real file (a legitimate-looking flat name
inside `logos/`) back to a symlink *after* `realpathSync` and before
`createReadStream`, the stream happily follows the link outside `LOGOS_DIR`.
Same window between `statSync` (Content-Length) and the stream open. The
comment at server.js:15644 claims the read "must not redirect the byte read"
without qualification — under a concurrent local writer it can still be
redirected.

**Assessment vs. threat model:** NOT worse than described for a static plant
(the documented 182 WR-02 scenario is fully closed), and an attacker who can
write into `logos/` already holds local FS access to the server's data dir,
which bounds the practical impact. Flagged because the in-code claim is
stronger than the guarantee, and the fix is cheap.

**Fix:** Open the fd atomically and stream from it, so the containment check
and the read bind to the same inode:

```js
function containedReadableLogoPath(file) {
  const p = containedLogoPath(file);
  if (!p) return null;
  try {
    if (fs.lstatSync(p).isSymbolicLink()) return null;
    const real = fs.realpathSync(p);
    const root = fs.realpathSync(LOGOS_DIR);
    if (real !== root && !real.startsWith(root + path.sep)) return null;
    // O_NOFOLLOW closes the realpath→open swap window
    const fd = fs.openSync(real, fs.constants.O_RDONLY | fs.constants.O_NOFOLLOW);
    const st = fs.fstatSync(fd);
    if (!st.isFile()) { fs.closeSync(fd); return null; }
    return { fd, size: st.size };   // stream from the fd, not the path
  } catch { return null; }
}
```

…and `createReadStream('', { fd: readableFile.fd, start: 0 })` in
`handleLogoGet`, closing the fd on stream end/error. At minimum, soften the
comment to state the race window explicitly.

## Low

### LW-01: in-tx re-check gates the pre-tx-resolved project id, not the item's live project

**File:** `mcp.js:2219,2244,2275,2312,2344,2647,2679` (the `t.project` sites)

**Issue:** The re-check calls `requireProjectPermInDoc(ctx, d, t.project, ...)`
where `t.project` was resolved from the **pre-tx snapshot**. If the task
concurrently moves into a different project between `loadDoc` and the tx
re-read, the re-check validates the tier on the OLD project (from the fresh
doc) while the write lands on the task — now in the new project, where the
caller may hold a lower tier. The visibility gate (`findVisibleTask`) has the
same snapshot staleness. Window is narrow and requires a concurrent mover, so
this is hardening depth, not an open hole — but the helper's own comment ("the
authoritative one") slightly overstates it for moved items.

**Fix:** Re-resolve the item inside the tx and re-check against its live
project:

```js
const liveTask = tasksOf(d).find(x => x.id === t.id);
await requireProjectPermInDoc(ctx, d, liveTask?.project ?? t.project, 'Can edit');
```

### LW-02: structural pin uses `>= 11` — a future ungated write tool keeps the pin green

**File:** `test/mcp-gates.test.mjs:549-556`

**Issue:** The IN-02 pin asserts `invocations >= 11`. It pins presence, not
coverage: adding a new pre-tx-gated write tool *without* an in-tx re-check
still passes the test, exactly the fail-open window the pin exists to guard
(181 IN-02). The helper-definition match also inflates the count by one, so
the true site count is 10, and a future refactor renaming one site to a shared
wrapper could silently drop below the bar only at 10 sites removed.

**Fix:** Derive the expected count from the source: count `write: true` tool
definitions that contain a pre-tx `requireProjectPerm(` and assert the in-tx
count equals it, or at minimum pin exact equality (`=== 11`) with a comment
that new write tools must extend it.

## Info

### IN-01: `refusedLogoReadShape` has an unreachable `'other'` branch

**File:** `server.js:15667-15676`

**Issue:** The function is only called when `containedReadableLogoPath`
returned null, i.e. only on symlink / outside-root / fs-error /
non-contained-name outcomes; the `'other'` return (a path that passed all
checks) is dead. Harmless defensive default, but a reader may assume a fourth
real refusal class exists.

**Fix:** Either drop the branch (the `catch` already covers 'unreadable') or
comment it as unreachable-by-construction defensive code.

### IN-02: red-first test claims are plausible but source-slice pins are marker-brittle

**File:** `test/logo-containment.test.mjs:409-424`, `test/mcp-gates.test.mjs:560-567`

**Issue:** The ordering pin slices `server.js` by comment-marker strings
(`'/* ------------------------------- members ---'`, `'/* 79-03 (D-05/D-08)'`).
Any comment reflow silently breaks the test with a confusing assertion — and,
conversely, the pin verifies ordering in source text, not behavior (no
fixtureable race, which the test comment honestly discloses). Acceptable
given the stated no-race-hook constraint; noted as maintenance debt.

**Fix:** Prefer slicing between stable code anchors (e.g. the `db.tx(` call
and the `SEC-05` unlink block) rather than prose comment markers.

### IN-03: DEPLOY.md wording matches implementation — accurate

**File:** `docs/DEPLOY.md:837-842`

**Issue:** None. The claim ("the read is contained to the real `logos/`
directory and a planted link answers the same `logoNotFound` code without
following the target") is verified against the code for the static-plant
scenario it describes. No edit needed; MD-01 covers only the racing-writer
edge, which the doc does not claim.

## Verified non-issues (checked, clean)

- **Post-commit capture error paths** (`server.js:10245-10255, 13778-13788`):
  if the tx throws, `deletedLogo` is never produced and the unlink is skipped
  — the rollback restores the row, so the logo stays referenced (no orphan,
  no wrong-target unlink). `docLogo(null)` → `null` is safe if the committed
  read misses. Unlink remains contained via `containedLogoPath` with WR-01
  shape-class audit on refusal — semantics unchanged.
- **`delete_comment`** gates tier inside its own `writeDoc` callback
  (mcp.js:2763) against the tx-fresh `d`-derived parent — not a missed site.
- **`create_tasks` dedup** (mcp.js:2805-2820): items cannot carry per-item
  projects (schema has a single `project` arg), so one `requireProjectPerm`
  is correct; refusal semantics (single REST-shaped key, whole-call failure)
  unchanged; Red-C4 stays green.
- **Fail-closed on vanished project**: fresh-doc lookup miss → `undefined` row
  → `requireProjectPerm`'s `projectParentUnresolvable` guard — confirmed.
- **Refusal-shape consistency**: the in-tx gate throws the same `toolError`
  keyed refusals through the tx rollback path; no new error shape introduced.
- **Symlink no-regression cell** (`test/logo-containment.test.mjs:365-380`):
  asserts 200 + byte-identical PNG + headers through the new variant — pinned.
- **Unlink-site semantics preserved**: `containedLogoPath` remains lstat-free;
  a refused unlink of a planted link removes the link itself, never the target.

---

_Reviewed: 2026-12-15_
_Reviewer: gsd-code-reviewer subagent_
_Depth: deep_
