---
phase: 185-mcp-residual-gates
fixed_at: 2026-12-15T13:05:00Z
review_path: .planning/phases/185-mcp-residual-gates/185-REVIEW.md
iteration: 1
findings_in_scope: 3
fixed: 3
skipped: 0
status: all_fixed
---

# Phase 185: Code Review Fix Report

**Fixed at:** 2026-12-15T13:05:00Z
**Source review:** .planning/phases/185-mcp-residual-gates/185-REVIEW.md
**Iteration:** 1

**Summary:**
- Findings in scope: 3 (WR-01, WR-02, WR-03 — IN-01/IN-02 excluded per fix_scope)
- Fixed: 3
- Skipped: 0

**Environment note:** `workflow.use_worktrees` is `false` in `.planning/config.json`
(and `git.allow_default_branch_commits: true`), so all edits and commits were made
directly in the main checkout on `main` — no worktree, no temp branch, no recovery
sentinel. All gates below ran in the main working tree and are reproducible from it.

## Fixed Issues

### WR-01: `visibleRow` treats archived and deleted projects as hidden, dropping history and drifting from `redactDoc` parity

**Status:** fixed
**Files modified:** `mcp.js`, `test/mcp-residual-gates.test.mjs`
**Commit:** `40f76796`
**Applied fix:** Mirrored `redactDoc`'s membership semantics instead of reusing
`readableProjectIds`:

- New shared helpers extracted once (so the tools cannot drift):
  `hiddenProjectIds(ctx, doc)` — the hidden set is exactly the projects the caller
  cannot read via `canReadProject` (hidden-private), with NO archived exclusion — and
  `hiddenRowFilter(hidden, doc)` — a row drops when its `project` is hidden OR its
  `task`'s stored project is hidden; unknown/deleted project ids and unknown/deleted
  task ids are KEPT (redactDoc keeps whatever is not in the hidden sets).
- `list_notifications` and `list_activity` now build their predicate from these
  helpers (archived-project rows and deleted-project rows stay visible for all
  principals).
- `list_labels` counts tasks by `!t.archived && !hidden.has(t.project)` — archived
  PROJECT tasks and unknown-project-id tasks count again (pre-185 behavior), while
  hidden-private tasks stay excluded (MED-02's fix is preserved).

**Test updates (corrected-semantics cells, replacing the archived-exclusion
expectations):** 5 new/extended cells — archived-project activity row kept for
`m_plain` (with name resolution), unknown/deleted project id kept, archived-project
notification kept, rows whose task points at a hidden project STILL drop (the
hidden-task term is retained), and `list_labels` tallies the archived-project task's
label in `other` while the hidden-task `security` count stays 1 for `m_plain` (the
`m_admin` residue cell still pins security count 2 — untouched).

### WR-02: TOCTOU window lets concurrent `POST /api/keys` requests exceed the 64-key cap

**Status:** fixed: requires human verification (concurrency semantics — see note)
**Files modified:** `server.js`
**Commit:** `4d1e1b02`
**Applied fix:** The cap re-count and the mint insert now share ONE `db.tx` with
scoped ops (`s.get` / `s.run`), plus a per-user promise-chain mutex
(`withApiKeyMintLock`, module-level map) around the whole check+insert:

- SQLite: tx bodies serialize on the adapter's begin-immediate promise-queue mutex,
  so no two requests can count-and-insert concurrently — the cap is enforced.
- pg: both statements ride one checked-out client, and the in-process mutex closes
  the await-boundary interleave between two concurrent requests within one server
  process. A multi-process pg deployment remains outside the in-process guard's
  reach (documented in the route comment — the reviewer's "at minimum document the
  race" baseline is exceeded for the single-process case).
- Route structure unchanged: 400/403 guards stay first, the 409 verdict returns
  from the tx body and the response is written only after the transaction resolves,
  audit/security logs stay outside the tx exactly as before. The tx scope param is
  named `s` to avoid shadowing the route's key-scope string.

**Verification note (why "requires human verification"):** Tier 1/Tier 2 verify
syntax and the existing behavior suites pass, but no test can pin the race itself
under this fix's constraints (no new concurrency test suite was added). A human
should confirm the mutex + tx placement matches intent before phase verification.

### WR-03: New `409 tooManyKeys` refusal renders an empty toast — `toast(tErr(res))` passes the result object where a code string is expected

**Status:** fixed
**Files modified:** `src/actions/actions.js`
**Commit:** `e3a9863c`
**Applied fix:** All three key-route handlers (`apiKeyCreate` at ~2797,
`apiKeyRevokeConfirm` at ~2832, `apiKeyPurgeConfirm` at ~2845) now use the
neighboring call convention from the same file:
`toast(tErr(res.data?.code, res.data, res.error || t('err.serverUnreachable')), { kind: 'err' })`.
`res.error` already carries the api.js-translated message (api.js:103), so the
`err.tooManyKeys` strings in all five locales finally display on the 65th-key
refusal, and the other key-route errors get the same repair. Note: no dedicated
toast-path test covers these handlers (the i18n-toast suite is unchanged); the fix
is mechanical and matches the file's own established convention verbatim.

## Skipped Issues

None — all findings were skipped: none. (IN-01 and IN-02 were out of scope per the
orchestrator's `fix_scope: warnings` and were not attempted.)

## Verification

**Where the gates ran:** main working tree on `main` (no worktree —
`workflow.use_worktrees: false`).

Per-fix (before each commit):
- WR-01: `node --test test/mcp-residual-gates.test.mjs` → 16 pass / 0 fail
  (11 pre-existing + 5 new/extended cells); full four-suite set
  (mcp-residual-gates, mcp-gates, mcp, mcp-ops) → 159 pass / 0 fail;
  `npm run lint` clean; `npx prettier --check` clean (one `--write` reflow on the
  test file, re-tested green).
- WR-02: four MCP suites → 159 pass / 0 fail (incl. the Red-MED-03b cap cell);
  `node --check server.js` OK; lint + prettier clean.
- WR-03: i18n-toast, settings-client, i18n-core-features, error-codes → 67 pass /
  0 fail; `node --check src/actions/actions.js` OK; lint + prettier clean (one
  `--write` reflow, re-tested green).

Final sweep (after all three commits):
- `node --test` over mcp-residual-gates, mcp-gates, mcp, mcp-ops, i18n-toast,
  settings-client, i18n-core-features, error-codes, release-identity →
  **228 pass / 0 fail**.
- `npm run lint` (eslint .) → exit 0.

**Commits (in order):**
1. `40f76796` — fix(185): WR-01 visibleRow/list_labels redactDoc parity
2. `4d1e1b02` — fix(185): WR-02 api-key cap count+insert atomic
3. `e3a9863c` — fix(185): WR-03 key-route error toasts re-resolve the code

---

_Fixed: 2026-12-15T13:05:00Z_
_Fixer: the agent (gsd-code-fixer)_
_Iteration: 1_
