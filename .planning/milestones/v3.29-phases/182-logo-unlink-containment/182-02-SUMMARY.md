---
phase: 182-logo-unlink-containment
plan: 02
subsystem: docs/security-verification
tags: [SEC-05, containment, falsifiability, docs-truthfulness, replay]
requires: ["182-01 (containedLogoPath resolver, SC3 pin, test/logo-containment.test.mjs)"]
provides:
  - "SC4 red-then-green replay on record — content-resolved pre-fix revision 24276d53, three transcripts, sha256 byte-identity pair"
  - "Workspace-logo server-ownership contract documented in docs/DEPLOY.md §8 and both wiki mirrors"
  - "Queued CHANGELOG release bullet (applied at milestone close, never in-phase)"
affects: []
tech-stack:
  added: []
  patterns:
    - "content-resolved pre-fix replay (182-01/180-02 discipline) — never commit adjacency, never ~1"
    - "canonical-first docs handoff (DEPLOY -> EN mirror -> FR mirror)"
key-files:
  created:
    - ".planning/phases/182-logo-unlink-containment/182-02-SUMMARY.md"
  modified:
    - docs/DEPLOY.md
    - docs/wiki/en/settings.md
    - docs/wiki/fr/settings.md
decisions:
  - "Pre-fix revision resolved by content: 24276d53 is the newest server.js revision lacking containedLogoPath; its child neighbour de95db7d declares it — never ~1, never adjacency"
  - "Replay is a recorded one-time artifact, not a committed CI step; server.js restored byte-identically (sha256 pair equal)"
  - "Docs name only logoNotFound as the reachable keyed code — unlink refusals skip silently per SC2 response-identity (WR-03 discipline)"
metrics:
  duration: ~25 min
  completed: 2026-12-14
  tasks: 3
status: complete
plan_head_before: dbe7af45d8e1ab712e199e223dd568288dcc85a9
plan_head_after: 851195dd
actuals:
  tokens: 6800
  tasks: 3
  commits: 3
estimate:
  tokens: 34000
---

# Phase 182 Plan 02: SC4 Falsifiability Replay + Logo Ownership Docs Summary

**SC4 proven on record and the contract made legible:** the containment suite demonstrably fails against a source-level-verified pre-fix `server.js` (revision `24276d53`, resolver count 0, child neighbour `de95db7d` count 1) and passes after it, with `server.js` restored byte-identically; and `docs/DEPLOY.md` §8 plus both wiki mirrors now state the workspace-logo server-ownership contract honestly, naming only `logoNotFound` as the reachable keyed code.

## SC4 replay

Recorded one-time falsifiability replay — **not a committed CI step**. The pre-fix revision was resolved **by content**, never by commit adjacency and never by `~1` (which would be the older parent, structurally always count 0).

### Revision resolution (content-resolved walk)

Walk of `git log --format=%H -- server.js`, newest-first, `git show <sha>:server.js | grep -c 'function containedLogoPath'`:

| Commit | containedLogoPath count |
|---|---|
| `41e6bcb7` (SC3 pin, HEAD of 182-01) | 1 |
| `de95db7d` (resolver commit) | 1 |
| `24276d53` (pre-fix) | **0** |
| `0744b8ca` and older | 0 |

- **Chosen pre-fix revision:** `24276d537d9066e97373a07c0affa3752aa2b2bc` — newest revision whose `server.js` does **not** declare the resolver (`git show 24276d53:server.js | grep -c 'function containedLogoPath'` → `0`).
- **Child neighbour (newer, resolver lands):** `de95db7d4e690cde3784af6ffc7dfe1f7202a8f2` — `git show de95db7d:server.js | grep -c 'function containedLogoPath'` → `1` (non-zero). Selection confirmed genuinely last pre-fix.
- **Re-assertion after checkout:** `grep -c 'function containedLogoPath' server.js` on the working tree → `0`.

### transcript 1 — fixed tree (green)

```
$ node --test test/logo-containment.test.mjs
ℹ tests 7
ℹ pass 7
ℹ fail 0
(exit 0)
```

Precondition met: plan 182-01 committed; all four SC1 sentinel cases + SC3 pin cases + SC2 tripwire green on the fixed tree.

### transcript 2 — verified pre-fix tree (red)

`git checkout 24276d53 -- server.js` (working tree only; every other file left at HEAD so the committed suite is present). Post-checkout assert: `grep -c 'function containedLogoPath' server.js` → `0`.

```
$ node --test test/logo-containment.test.mjs
✖ SEC-05 SC1-delete: planted traversal logo.file via doc-PUT does not delete the sentinel on logo delete (handleLogoDelete.logo-unlink-uncontained) (647.975545ms)
✖ SEC-05 SC1-replace: planted traversal logo.file does not delete the sentinel on logo replace (logo-file-unlink-path-injection) (581.943419ms)
✖ SEC-05 SC1-workspace-delete: planted traversal logo.file does not delete the sentinel on owner workspace delete (logo-file-unlink-path-injection) (579.67839ms)
✖ SEC-05 SC1-governance-delete: planted traversal logo.file does not delete the sentinel on operator governance delete (logo-file-unlink-path-injection) (578.180956ms)
✖ SEC-05 SC3-introduce: a member doc-PUT cannot introduce a fresh data.logo (server-owned pin) (575.488426ms)
✖ SEC-05 SC3-repoint: a member doc-PUT cannot re-point the stored logo.file (server-owned pin) (584.415722ms)
✔ SEC-05 SC2-benign-sync: an ordinary member PUT that OMITS data.logo preserves the stored logo and its blob (pin, never strip) (584.670765ms)
ℹ tests 7
ℹ pass 1
ℹ fail 6
(exit 1)
```

Verbatim assertion failures:

- SC1-delete / SC1-replace / SC1-workspace-delete / SC1-governance-delete: `AssertionError [ERR_ASSERTION]: the pin kept the planted value out of the stored doc`
- SC3-introduce: `AssertionError [ERR_ASSERTION]: the planted data.logo must not land in the stored doc`
- SC3-repoint: `AssertionError [ERR_ASSERTION]: the stored data.logo is unchanged by the member PUT`

**Observation (recorded honestly, no case adjusted):** on the pre-pin tree, each SC1 case trips at its fixture assert "the pin kept the planted value out of the stored doc" — pre-fix, the member doc-PUT plant **lands** in the stored doc, so the case fails before reaching the legacy-DB plant + sentinel-deletion step. The suite is demonstrably red at every SC1 site on the verified pre-fix tree; the sentinel-DELETED failure shape itself (`AssertionError [ERR_ASSERTION]: the sentinel was DELETED: /tmp/p182-sentinel-*.txt` at all four sites) is separately recorded red in 182-01's own pre-fix run against base `2b993b69` (including its governance re-record). SC2-benign-sync passes pre-fix exactly as 182-01 predicted. SC4's falsifiability half is proven: the exact committed suite fails against the source-level-verified pre-fix `server.js` and passes on the fixed tree.

### transcript 3 — restored tree (green)

```
$ git checkout HEAD -- server.js
$ git status --porcelain -- server.js
(empty; captured exit code CG=0)
$ node --test test/logo-containment.test.mjs
ℹ tests 7
ℹ pass 7
ℹ fail 0
(exit 0)
```

### sha256

- Before replay (committed `server.js` at HEAD `dbe7af45`): `cfe998f5379f02b71793f34a1f94d3a6c777dae778fef325124bbf704896994c`
- After `git checkout HEAD -- server.js`: `cfe998f5379f02b71793f34a1f94d3a6c777dae778fef325124bbf704896994c`

Equal — byte-identical restoration. `git status --porcelain -- server.js` is empty with exit code 0. This replay is a recorded one-time verification, never a committed gate; no workflow file, `package.json` script, or test file was modified by it.

## Task 2 — canonical DEPLOY.md sentence, claim-by-claim verification

Sentence appended to §8 `### Workspaces` in `docs/DEPLOY.md`. Each claim traced to source actually read:

| Claim | Source verified |
|---|---|
| (a) logo is server-owned: only the admin logo routes write the stored reference; a member document sync can neither introduce nor re-point it | `server.js` logo routes (`:15603`-`:15685`) are the sole writers; `docFromClient` pin `:5527` region (`next.data.logo = stored?.data?.logo \|\| undefined`) |
| (b) a stored reference that is not a flat logo id inside `logos/` is never used to delete a file | `containedLogoPath` resolver + its four unlink call sites (182-01, verified by the SC1 suite) |
| (c) requesting such a reference through the logo URL answers the existing `logoNotFound` code | GET route `:15646` region — `logoNotFound` unchanged by 182-01; no new refusal code exists |

Prohibitions held: no client-facing refusal claimed on the unlink paths (they skip silently per SC2 response-identity), no permission-change framing (the member gate on doc-PUTs is unchanged).

## Task 3 — mirror claim table (canonical / EN / FR)

| Claim | docs/DEPLOY.md §8 | docs/wiki/en/settings.md | docs/wiki/fr/settings.md |
|---|---|---|---|
| logo is server-owned (admin routes write; member sync cannot introduce or re-point) | ✓ | ✓ | ✓ |
| non-flat-id reference inside `logos/` is never used to delete a file | ✓ | ✓ | ✓ |
| serving such a reference answers `logoNotFound` (backticked, untranslated in mirrors) | ✓ | ✓ | ✓ |

No mirror invents a refusal code or claims a permission change.

## Queued release bullet (for CHANGELOG.md at milestone close)

> - **Security (SEC-05):** contained the workspace-logo unlink path — a single `containedLogoPath()` resolver now gates all four logo-file unlink sites and the logo GET route, a stored reference that is not a flat logo id inside `logos/` is never deleted or served (it answers `logoNotFound`), and the workspace logo is server-owned on the doc-PUT write path (a member document sync can neither introduce nor re-point it). Proven by a red-then-green sentinel suite (`test/logo-containment.test.mjs`).

## Deviations from Plan

None — plan executed as written. (Noted finding, not a deviation: the SC1 red trips at the pin-assert before the sentinel-deletion step on this suite version; see the replay transcript's observation. Recorded, no case adjusted.)

## Verification

- `node --test test/logo-containment.test.mjs` post-restoration → exit 0, `ℹ fail 0`.
- `node --test test/wiki-*.test.mjs` → exit 0, `ℹ fail 0`; `node --test test/error-codes.test.mjs` → exit 0, `ℹ fail 0`.
- `npx prettier --check docs` → exit 0.
- `git status --porcelain -- server.js src/locales CHANGELOG.md` empty, exit 0.
- Negative grep (member-can-set / invented-refusal-code phrasing) over all three docs files → nothing.

## Commits

- `1caea368` — docs(182-02): record SC4 red-then-green falsifiability replay
- `29a6713a` — docs(182-02): state workspace-logo server-ownership contract in DEPLOY.md §8
- `851195dd` — docs(182-02): mirror logo server-ownership claims into EN/FR settings wikis

## Self-Check: PASSED

- Files verified present: `docs/DEPLOY.md` (§8 sentence), `docs/wiki/en/settings.md`, `docs/wiki/fr/settings.md`, this SUMMARY.
- Commits verified on `worktree-agent-182-02`, base `dbe7af45` — `git rev-list --count dbe7af45..HEAD` = 3.
- `git status --porcelain` clean after all commits; no STATE.md/ROADMAP.md modifications (worktree mode).
