---
phase: 182-logo-unlink-containment
plan: 01
subsystem: server/logo-security
tags: [security, path-traversal, SEC-05, containment, doc-put-funnel]
requires: []
provides:
  - "containedLogoPath(file) — the single module-private resolver turning a stored logo.file into an unlinkable/serveable path"
  - "SC3 pin: data.logo is server-owned on the doc-PUT write path"
  - "test/logo-containment.test.mjs — SC1 four-site sentinel suite + SC3 pin cases + SC2 benign-sync tripwire"
affects:
  - "plan 182-02 (SC4 green-half replay + docs) consumes this suite"
tech-stack:
  added: []
  patterns:
    - "single-gate doctrine (Phase 180 D-06 posture): one resolver, consumers inherit"
    - "pin-never-strip for server-owned doc fields (members-pin precedent)"
key-files:
  created:
    - test/logo-containment.test.mjs
  modified:
    - server.js
decisions:
  - "One resolver (LOGO_FILE_RE flat-uid gate + typeof guard + join/dirname containment) beside docLogo/logoShape — no per-site checks"
  - "GET route unified onto the resolver (T-43-06 comment updated), flat-id behavior byte-identical"
  - "SC3 pin uses the pin variant (next.data.logo = stored?.data?.logo || undefined), never a strip"
  - "Post-pin, the SC1 suites exercise the resolver via a legacy-stored hostile value (direct DB write) — the doc-PUT channel is closed by the pin, and legacy values are the forward-only threat the resolver must refuse"
metrics:
  duration: ~35 min
  completed: 2026-12-14
  tasks: 3
  commits: 3
status: complete
plan_head_before: 2b993b6906fcab2646cbd1a4980eb8987467bbee
plan_head_after: 41e6bcb7
actuals:
  tokens: 3600
  tasks: 3
  commits: 3
estimate:
  tokens: 62000
estimate_note: "Actual diff ~14.4k chars (~3.6k tokens at chars/4) — far under the 62k estimate; the plan's line-precise observed_tree_facts eliminated all exploration."
commits: 3
---

# Phase 182 Plan 01: Logo Unlink Containment Summary

**One-contained-resolver fix for SEC-05:** `containedLogoPath()` gates all four `fs.unlink` sites that consume a stored `logo.file`, the GET route shares the same predicate, and the SC3 pin makes `data.logo` server-owned on the doc-PUT write path — proven by a red-then-green sentinel suite driving the real server.

## Verbatim pre-fix red run (SC4 red half)

Recorded against the untouched tree at base `2b993b69`, before any `server.js` change (commit `9867f351` carries the suite alone):

```
node --test test/logo-containment.test.mjs
ℹ tests 7
ℹ pass 1
ℹ fail 6
✖ SEC-05 SC1-delete: planted traversal logo.file via doc-PUT does not delete the sentinel on logo delete (handleLogoDelete.logo-unlink-uncontained) (547.875853ms)
✖ SEC-05 SC1-replace: planted traversal logo.file does not delete the sentinel on logo replace (logo-file-unlink-path-injection) (585.482734ms)
✖ SEC-05 SC1-workspace-delete: planted traversal logo.file does not delete the sentinel on owner workspace delete (logo-file-unlink-path-injection) (579.981868ms)
✖ SEC-05 SC1-governance-delete: planted traversal logo.file does not delete the sentinel on operator governance delete (logo-file-unlink-path-injection) (582.257519ms)
✖ SEC-05 SC3-introduce: a member doc-PUT cannot introduce a fresh data.logo (server-owned pin) (575.884924ms)
✖ SEC-05 SC3-repoint: a member doc-PUT cannot re-point the stored logo.file (server-owned pin) (584.614053ms)
✔ SEC-05 SC2-benign-sync: an ordinary member PUT that OMITS data.logo preserves the stored logo and its blob (pin, never strip) (585.157266ms)
```

Failure modes, verbatim (from the red trace):

- SC1-delete: `AssertionError [ERR_ASSERTION]: the sentinel was DELETED: /tmp/p182-sentinel-3178713-1.txt`
- SC1-replace: `AssertionError [ERR_ASSERTION]: the sentinel was DELETED: /tmp/p182-sentinel-3178713-2.txt`
- SC1-workspace-delete: `AssertionError [ERR_ASSERTION]: the sentinel was DELETED: /tmp/p182-sentinel-3178713-3.txt`
- SC3-introduce: `the planted data.logo must not land in the stored doc` → the planted `{ file, ext, uploaded_at }` WAS stored.
- SC3-repoint: `the stored data.logo is unchanged by the member PUT` → the member PUT re-pointed `file` to `'../../../victim.txt'`.

**SC1-governance-delete red correction (honest re-record):** the first red run's governance case failed at its own fixture assert (409 dispositionRequired — the invited member also needs a disposition), NOT at sentinel deletion. The fixture was fixed (release every member) and the case was re-recorded red against the pre-fix tree with server.js temporarily reverted to base `2b993b69`:

```
node --test --test-name-pattern 'SC1-governance' test/logo-containment.test.mjs
ℹ tests 1
ℹ pass 0
ℹ fail 1
AssertionError [ERR_ASSERTION]: the sentinel was DELETED: /tmp/p182-sentinel-3179916-1.txt
```

All four sites are therefore red-proven: pre-fix, a member-planted `../`-style `logo.file` deletes the sentinel at every unlink site. SC2-benign-sync PASSED pre-fix, exactly as the plan predicted (the benign doc snapshot's stored value rides the wholesale clone; the plan's strip-vs-pin tripwire holds — a strip-only fix would have made it red).

## What was built

**Task 2 — the resolver (commit `de95db7d`, `server.js`):**

```js
const LOGO_FILE_RE = /^[A-Za-z0-9_-]{1,64}$/;
function containedLogoPath(file) {
  if (typeof file !== 'string' || !LOGO_FILE_RE.test(file)) return null;
  const p = path.join(LOGOS_DIR, file);
  return path.dirname(p) === LOGOS_DIR ? p : null;
}
```

Declared beside `docLogo`/`logoShape`. Grep-verified: exactly 1 declaration, 6 call sites (4 unlink sites + GET + definition), 0 remaining direct `path.join(LOGOS_DIR, logo.file)`. Call-site edits:

1. `handleLogoDelete` — `const p = containedLogoPath(logo.file); if (p) fs.unlink(p, () => {});` (doc-field clearing + 200 response untouched)
2. `handleLogoUpload` replace path — same shape from `previous`; the invalid-sniff unlink of the fresh server-generated `id` untouched
3. Owner workspace DELETE — capture-pre-tx / unlink-post-commit ordering preserved, resolver inside
4. Governance delete — same
5. `handleLogoGet` — `const file = logo?.file ? containedLogoPath(logo.file) : null;` with the dirname term dropped from the guard; `logoNotFound` unchanged; `T-43-06` comment names the resolver as the single mechanism

**Task 3 — the SC3 pin (commit `41e6bcb7`, `docFromClient`):**

```js
/* SEC-05 SC3: the logo reference is server-owned ... */
next.data.logo = stored?.data?.logo || undefined;
```

Pin variant only (grep: 1 pin, 0 strips). `mergeClientDoc` and `docForClient` untouched; the logo routes remain the sole writers of `data.logo`.

## SC4 red-half protocol note for 182-02

The red run above is the suite's own record. 182-02's green-half replay should replay the SC1 cases against a content-resolved pre-fix revision (checkout base `2b993b69`) — the sentinel-deletion asserts above are the expected result at every site.

## Deviations from Plan

**1. [Test adjustment] SC1 cases now exercise the resolver via a legacy-stored hostile value**
- **Found during:** Task 3
- **Issue:** The SC3 pin closes the doc-PUT plant channel entirely — post-pin, the planted value never lands in the stored doc, so the four SC1 doc-PUT cases became vacuous (nothing could delete the sentinel regardless of the resolver) and SC1-delete's expected 200 became 404 `logoNotFound` (D-10 unset contract).
- **Fix:** Each SC1 case now (a) attempts the doc-PUT plant and asserts the pin kept the value out (`storedLogo === null` — the channel-closure proof), then (b) writes the hostile `logo.file` directly into the stored doc as a LEGACY value (`plantStoredLogoViaDb`) and triggers the site — exercising the resolver's refuse-at-unlink-time contract, which is the threat model's "legacy stored docs -> runtime" row. The original doc-PUT-planted red run (sentinel DELETED at all four sites) remains the honest SC4 red-half evidence.
- **Files modified:** test/logo-containment.test.mjs
- **Commit:** 41e6bcb7

**2. [Test fixture] Governance delete needs a disposition for every member**
- **Found during:** Task 1
- **Issue:** First red run's governance case 409'd on `dispositionRequired` (the invited member also needs a disposition) — a fixture bug, not sentinel evidence.
- **Fix:** Release every membership user_id; re-recorded red against pre-fix server.js (see correction above).
- **Commit:** 9867f351 (amended)

## Observations (not scope claims)

- **Latent logo-loss side effect fixed:** pre-pin, an ordinary client sync (whose snapshot omits `data.logo`, because `docForClient` never ships it) wholesale-clone-replaced the stored doc and silently wiped a legitimately uploaded logo. The pin restores it as a side effect; SC2-benign-sync pins it.
- **Forward-only migration posture:** no migration script. Already-stored hostile/legacy `data.logo` values are refused at unlink/serve time by the resolver and are overwritten by the pin on the next doc write.
- **No symlink/realpath hardening added** — beyond SC1's requirement (Pitfall 3: `logos/` is server-owned; planting a symlink needs local filesystem access).
- **TOCTOU accepted** (Pitfall 4), per the plan's prohibition list.

## Verification

- `node --test test/logo-containment.test.mjs test/workspace-logo.test.mjs test/governance.test.mjs` → exit 0, `ℹ tests 37`, `ℹ pass 37`, `ℹ fail 0`
- `npx eslint server.js test/logo-containment.test.mjs` → clean; `npx prettier --check` → clean
- `grep -c 'function containedLogoPath' server.js` = 1; `grep -c 'path.join(LOGOS_DIR, logo.file)' server.js` = 0; `grep -c 'next.data.logo = stored' server.js` = 1; `grep -c 'delete next.data.logo' server.js` = 0
- No new dependency in `package.json`; no locale keys; no migration script.

## Self-Check: PASSED

- Commits verified: `9867f351` (test red, alone before fix), `de95db7d` (resolver), `41e6bcb7` (SC3 pin) — all on `worktree-agent-182-01`, base `2b993b69`.
- Files verified: `server.js` modified (resolver + 4 sites + GET + pin), `test/logo-containment.test.mjs` created.
- No STATE.md/ROADMAP.md modifications (worktree mode).
