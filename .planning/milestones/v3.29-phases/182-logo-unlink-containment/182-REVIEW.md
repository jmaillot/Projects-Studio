---
phase: 182-logo-unlink-containment
reviewed: 2026-12-15T00:00:00Z
depth: deep
files_reviewed: 4
files_reviewed_list:
  - server.js
  - test/logo-containment.test.mjs
  - docs/DEPLOY.md
  - docs/wiki/en/settings.md
  - docs/wiki/fr/settings.md
findings:
  critical: 0
  warning: 2
  info: 2
  total: 4
status: issues_found
---

# Phase 182: Code Review Report

**Reviewed:** 2026-12-15
**Depth:** deep (cross-file: doc-PUT funnel, MCP tools, timer/backup write paths, all `LOGOS_DIR` joins)
**Files Reviewed:** 4 (server.js + test suite + 3 docs)
**Status:** issues_found

## Summary

The phase goal is met at the reviewed surface. All five `logo.file` → path consumers (four unlink sites + the GET serve route) now route through the single `containedLogoPath` resolver (`server.js:15613`); the only remaining raw `path.join(LOGOS_DIR, …)` is the upload route writing a server-generated `uid()` name (`server.js:15635`) — safe by construction. The SC3 pin in `docFromClient` (`server.js:5544`) closes the doc-PUT injection source, and I traced every other doc write path (MCP tools at `mcp.js:467`, timer commit at `server.js:4932`, team-link restore `:6844`, profile backfill `:6932`, member strips `:6148/:6238`): all are server-side mutations operating on the *stored* doc — none accepts a client-shaped whole-document blob, so none can introduce or re-point `data.logo`. The pin does not break the logo routes themselves (`handleLogoUpload`/`handleLogoDelete` use `updateDoc` directly, never `docFromClient`).

Resolver robustness: `LOGO_FILE_RE = /^[A-Za-z0-9_-]{1,64}$/` has proper anchors, excludes `/`, `\`, `.`, null bytes and all non-ASCII; `path.dirname(join(LOGOS_DIR, file)) === LOGOS_DIR` is a correct second gate. `LOGO_FILE_RE.test` has no `lastIndex` hazard (no `g` flag). `typeof file !== 'string'` guards non-string legacy values.

No critical findings. Two warnings (observability of refused unlinks; symlink-following on the read path) and two info items below.

## Warnings

### WR-01: Refused unlinks skip silently — operators get no signal that a stale/hostile logo blob remains

**File:** `server.js:10294-10295`, `server.js:13774-13775`, `server.js:15651-15652`, `server.js:15713-15714`
**Issue:** At all four unlink sites, `containedLogoPath(...)` returning `null` silently skips the `fs.unlink` while the route still answers success (`{ deleted: true }` / `{ ok: true }`). For the two deletion routes this means the workspace row is purged but a hostile `logo.file` blob (or its referenced path) survives on disk with **no log line** — an operator auditing a compromised workspace has no way to discover that cleanup was refused. This is inconsistent with the GET route's explicit `logoNotFound` and with the house pattern of `logWarn` for degraded-but-continued operations (e.g. `server.js:6740` team-link restore fail-open). The refusal is *correct* (SC1 requires it) but invisible.
**Fix:**
```js
const p = containedLogoPath(logo.file);
if (p) {
  fs.unlink(p, () => {});
} else if (logo?.file) {
  logWarn(`SEC-05: refused unlink of non-contained logo.file "${String(logo.file).slice(0, 64)}" (workspace ${ws.slug ?? ws.id})`);
}
```
Apply the same logWarn shape at all four sites (the upload-replace site can log against `ctx.ws.slug`). Do not change the response bodies (SC2 pins them).

### WR-02: GET serve route follows symlinks inside `logos/` — resolver containment is name-shape only, not realpath

**File:** `server.js:15613-15617`, `server.js:15671-15696`
**Issue:** `containedLogoPath` validates the *name* and the *joined dirname*, but does not `fs.realpath` the result. A symlink planted inside `logos/` whose name matches the uid shape passes the containment gate, and `handleLogoGet`'s `fs.statSync`/`createReadStream` follow it — serving arbitrary file bytes with a guessed mime, subject only to the slug gate. For the **unlink** sites this is a non-issue (`fs.unlink` removes the link itself, never the target — the phase's security goal holds). But the phase comment at `server.js:15668` claims the resolver is "the one mechanism for every logo.file consumer, GET included", which overstates containment for the read path. Exploitability is low: the server is the only writer to `logos/`, so planting a symlink requires local filesystem access — but that is the same trust level the resolver is explicitly designed to defend against for legacy DB values.
**Fix:** In `handleLogoGet`, replace `fs.statSync(file)` with `fs.statSync(file, { throwIfNoEntry: false })` on a `fs.lstatSync`-first sequence, or resolve once and compare:
```js
const real = fs.realpathSync(file, { throwIfNoEntry: false });
if (!real || !real.startsWith(LOGOS_DIR + path.sep)) return fail(res, 404, 'logoNotFound', 'Logo not found');
```
(Or defer explicitly: note in DEPLOY.md §8 that read-path symlink containment is Phase 183 scope, so the comment's claim isn't silently wrong.)

## Info

### IN-01: Backup restore can reintroduce hostile `logo.file` values — pin preserves, never sanitizes, legacy blobs

**File:** `server.js:5544`, `server.js:13619-13635`
**Issue:** The SC3 pin is `next.data.logo = stored?.data?.logo || undefined` — correct per the pin-never-strip decision, but it means any hostile `logo.file` already present in a *restored* database (restore-operator flow restores the whole SQLite file) is preserved indefinitely and re-refused at every unlink. The `../` injection cannot re-enter via doc-PUT, but the restore path is a second origin for stored-hostile values the docs don't mention. Low severity: restore_operator is a trusted role, and DEPLOY.md §8 documents server ownership.
**Fix:** None required now; add one sentence to DEPLOY.md §8 ("restored databases may carry legacy logo refs; unlinks of non-contained names are refused and logged per WR-01") or fold into Phase 183.

### IN-02: Both workspace-deletion routes capture `deletedLogo` before the tx, unlink after — the unlinked bytes may not be the final doc's logo

**File:** `server.js:10286-10295`, `server.js:13761-13775`
**Issue:** `deletedLogo` is read from the pre-tx `docLogo(ws)` snapshot; a concurrent logo upload/delete landing between the read and the tx commits a different `data.logo` than the one captured, so the post-tx unlink removes the *old* blob (or skips a new one). Practical impact is limited to a stray orphan file in `logos/` (the row is deleted either way — the doc reference dies with it), and the window is one transaction. Noted for completeness, not worth a lock.
**Fix:** Optional: re-read the logo inside the tx scope (`const finalLogo = docLogo(await scope.get('select doc from workspaces where id = ?', ...))`) and unlink that value post-commit. Or accept and document the orphan-file tolerance as the codebase already does for fire-and-forget unlinks.

---

_Reviewed: 2026-12-15_
_Reviewer: the agent (gsd-code-reviewer)_
_Depth: deep_
