# Research: v3.10 Housekeeping Debts

**Milestone:** v3.10 "Housekeeping Debts"
**Researched:** 2026-11-29 (live reproduction runs executed)
**Overall confidence:** HIGH (all findings line-verified against HEAD + reproduced with live commands)

## Executive Summary

The three scoped debts reframed by live evidence:

1. **The webhook-routes "second contention family" does not exist.** The 111-VERIFICATION Note-1 attribution conflated two different failures. The `active` vs `failing` assertion at webhook-routes.test.mjs:130 IS the documented D-06 baseline failure — and it is **deterministic, not contention**: it fails isolated, at `--test-concurrency=1`, and in every full-suite run. Root cause is a **time-bomb fixture**: the test stamps the dead delivery at fixed `NOW = Date.parse('2026-11-15T12:00:00Z')` (test/webhook-routes.test.mjs:11) while the server computes the health window against the live clock (`now() - WEBHOOK_RETENTION_MS`, server.js:4569 with `WEBHOOK_RETENTION_MS = 604_800_000` at server.js:3283). Once the wall clock passed ~2026-11-22, the Nov-15 fixture fell outside the 7-day window, the dead delivery stopped counting, and health reads `active` forever. The operator-workspaces-members test cited in Note 1 actually lives in **test/governance.test.mjs:242** (webhook-routes.test.mjs contains no members test). The real R-16 fold-in should name governance.test.mjs as the second contention-family member, not webhook-routes.

2. **The lint debt is ~88 errors repo-wide, not ~19.** `npx eslint .` = 88 errors (62 no-unused-vars, 12 no-useless-assignment, 13 no-regex-spaces, 1 no-useless-escape). The scoped surfaces (export/ + src/pages/backup.js) hold only 23; server.js carries 12 and test/ carries ~50 the scope never counted (v3.0's lint-zero precedent at close — v2.7-era note "lint at its pre-existing 17" — has drifted badly). All are mechanical-class (unused vars/destructure members, dead try/catch re-assignments, one escape); none are real bugs. Highest-value pair: the dead `sha256File` duplicate in export/backup.js:317 and the 21 french-typography keys (47 breaches) which is ALSO documented failure #1.

3. **Serialization: park again — but fix the D-06 time-bomb first.** Full suite = 4m36 real at `--test-concurrency=2` (user 7m12, sys 54s). Serial (`--test-concurrency=1`) costs roughly the user-time floor ≈ **7–8 min real (~60% slowdown)** on every CI run to suppress a rare, already-tolerated [2,3]-band contention flake. With the D-06 time-bomb fixed (trivial test-only change: derive `NOW` relative to `Date.now()`), the documented baseline drops to exactly 1 failure (french-typography) and the only remaining flake class is the contention family — which the existing documented-flake posture handles honestly at near-zero cost.

**Bonus finding:** french-typography (documented failure #1) is fixable in the same housekeeping milestone — 21 keys, all in the v3.4–v3.9 restore/backup/apikeys surfaces, all mechanical typography repairs (curly apostrophe U+2019, NBSP before `:`, NNBS before `; ! ?`, padded guillemets). Fixing it drops the baseline to **0 documented failures** — a far better end-state than documenting more families.

## Q1 — Lint errors (line-verified)

Command: `npx eslint .` (eslint 10, flat config eslint.config.js; vendor/ exempted by config). **Total: 88 errors, 0 warnings.**

### Breakdown by rule

| Rule | Count | Class |
|------|-------|-------|
| no-unused-vars | 62 | dead identifiers, unused destructure members, unused imports |
| no-regex-spaces | 13 | style (test-file source-scrape regexes; `{n}` quantifier suggested) |
| no-useless-assignment | 12 | dead re-assignments, mostly try/catch default patterns |
| no-useless-escape | 1 | style (s3.js:66 `\/`) |

### Breakdown by area

| Area | Count | Notes |
|------|-------|-------|
| test/*.mjs | ~50 | backup-smb-client 12 (all unused fixture-body consts), backup-ftp-wiring 5, governance-console 5, backup-smb-wiring 4, super-access 3, gfs-kept-until 3, +13 no-regex-spaces spread over ftp/smb-wiring + governance-console, remainder singles |
| export/*.js | 19 | restore.js 10, backup.js 3, ftp.js 2, s3.js 2, smb.js 2 — **matches the v3.9 verifier count; the SUMMARY's "13" was per-file-grouping** |
| server.js | 12 | 5 no-unused-vars (61:24 `unsubscribeUrl`, 93:57 `restoreStagingDir`, 93:208 `clearMirrorFlag`, 3148:49 `_wsId`, 3148:65 `_logoUrl`) + 7 no-useless-assignment (`scope` ×6 at 10630/10988/11119/11257/11357/11564, `liveProject` ×1 at 11220) |
| src/ | 7 | backup.js 4, actions.js 2 (5032 `backupPrevStage`, 5101 `backupFinishedArrived`), settings.js 1 (17 `resolveTz`), mappings.js 1 (223 `ns`) |

### Scoped surfaces, per-error anchor (export/ + src/pages/backup.js)

export/backup.js: 228:9 `mtime` useless-assignment (catch{} already `continue`s — drop the try-assignment shape or keep and silence nothing); 317:10 `sha256File` **dead duplicate** (export/restore.js:648 has the live copy used at :1222/:1761/:2236/:2956 — backup.js's copy is referenced nowhere); 463:12 `err` unused catch-binding (`catch {`).

export/ftp.js: 473:5 `pipeErr` unused; 608:12 `e` unused catch-binding (the :602 sibling IS used — only the :608 dele catch is dead).

export/restore.js: 973:9 `startedAt` unused; 1394:9 `taskId` unused (destructure shadow); 1544:79 `dirs` unused `repairFromSnapshot` param (call-site — check arity before dropping); 1584:25 `operatorId` unused destructure of `env`; 1600:9 `projIds` built-never-read; 1876:7 + 2598:7 `snapshot` useless-assignment (the twin "SNAPSHOT FIRST" blocks — same dead pattern, fix both identically); 1953:26 + 2690:26 `archiveCounts` unused (only `archiveRows` destructured-read); 2183:9 `verification` declared-never-assigned-read.

export/s3.js: 66:47 no-useless-escape `\/` in char class (`/` needs no escape inside `[^...]`); 390:12 `e` unused catch-binding.

export/smb.js: 262:30 `off` useless-assignment (final `off +=` after last copy — drop the trailing increment); 725:7 `SMB2_HDR_FLAGS_REPLY` unused protocol constant (siblings :726-728 used — keep-or-delete is a taste call; deleting is safe, it's a named constant never referenced).

src/pages/backup.js: 36:17 `fsize` unused import; 38:10 `tzPreselect` unused import; 55:20 `flags` param of `runNowCard` never read (caller passes it — drop param + argument together); 804:7 `skipped` useless-assignment (catch{} re-assigns `[]` onto an already-`[]` binding — same dead catch-default pattern).

### Fix-risk categorization

| Risk | Errors | Guidance |
|------|--------|----------|
| **Trivial** (delete binding / `catch {` / `{n}` quantifier / drop escape) | ~75 of 88 | All unused vars, unused catch bindings, no-regex-spaces, s3 escape. Zero behavior surface. |
| **Mechanical-with-care** | ~10 | `server.js` `scope`/`liveProject` useless-assignments: the pattern is `let scope=null; try{scope=JSON.parse(x)}catch{scope=null}` — the catch re-assignment is dead because the initial value already IS null. Fix = empty catch body (`catch {}`). Do all 7 identically. |
| **Needs a look before deleting** | 3 | restore.js:1544 `dirs` param (verify no call site passes it meaningfully); backup.js:55 `flags` param (drop the argument at the caller too); backup.js:317 dead `sha256File` (delete whole function + its `crypto`/`fs` imports ONLY if nothing else in backup.js uses them — check before deleting). |
| **Cross-file coupling** | 0 | None of the 88 touch the pins (data-a/data-v/data-r/verbs) or locale catalogues. |

**Recommended scope decision for the owner:** fix all 88 (v3.0 precedent: lint exit 0 as a standing gate, zero eslint-disable policy). If the milestone wants a smaller bite, the export/ + src/ subset (23) is self-contained, but leaving server.js+test/ at 65 errors contradicts the project's own v3.0 "lint exit 0" history.

## Q2 — webhook-routes contention (REFRAMED: it's a time-bomb, not contention)

### The documented failure #2 is deterministic — three independent proofs (2026-11-29)

1. Isolated: `node --test test/webhook-routes.test.mjs` → 11 pass, **1 fail = D-06** (`actual 'active' / expected 'failing'` at webhook-routes.test.mjs:130).
2. Serial trio: `node --test --test-concurrency=1 test/governance.test.mjs test/webhook-routes.test.mjs test/backup-routes.test.mjs` → 45 tests, 43 pass, **1 fail = D-06**. Under serialization the "contention" failure persists → not contention.
3. Clock math: `NOW = 2026-11-15T12:00:00Z` vs window start `now()-604800000` = 2026-11-21T20:35Z → `NOW < windowStart` → the dead delivery is excluded from the count → `health='active'`. Deterministic since the wall clock crossed ~2026-11-22.

### Root cause chain

- server.js:4569 — `webhookHookHealth` counts dead deliveries with `created_at >= now() - WEBHOOK_RETENTION_MS` (7-day window, live clock).
- test/webhook-routes.test.mjs:11 — `const NOW = Date.parse('2026-11-15T12:00:00Z');` — a FIXED instant, and :121 stamps the dead delivery at `NOW`.
- The test was green when authored (Phase 67, 2026-11 era) because Nov-15-2026 was then inside the window relative to the then-wall-clock... in fact the fixture was authored with a future-dated instant that guaranteed expiry: any wall clock after 2026-11-22 fails it forever. This is a **time-bomb**, and it will never self-heal.

### Why 111-VERIFICATION misdiagnosed it

111-VERIFICATION Note-1 says "the webhook-routes operator-workspaces-members test (assertion 'active' vs 'failing' at webhook-routes.test.mjs:130)". Two errors in one sentence: (a) webhook-routes.test.mjs has **no members test** — the operator-workspaces-members test lives at **test/governance.test.mjs:242** (`GET /api/auth/operator/workspaces/:id/members returns members and active reassign targets`); (b) the quoted assertion `'active'` vs `'failing'` at :130 belongs to the D-06 GET-list test, which is the *documented* baseline failure and always fails. The verifier's "passes isolated" claim for that test is contradicted by today's isolated run. The genuinely new contention sighting that day was almost certainly the governance.test.mjs members test — file/name swapped in the note.

### Complete contention-family member list (v3.8/v3.9 artifacts, all full-suite-only, all isolated-green)

| Member | Sighting | Anchor |
|--------|----------|--------|
| backup-scheduler skipped_overlap / sweep | v3.3-era, 104-01 run 1, 109-VERIFICATION, 111 SUMMARY run-B | test/backup-routes.test.mjs (~:508 restore re-upload + scheduler sweep) — has the R-16 header comment |
| locale-registry-fixture i18n scan gate | 110-VERIFICATION:34 | test/locale-registry-fixture.test.mjs — has the sibling R-16 header comment |
| restore-overwrite 89-05 "the lock released" EPIPE-class | 109-01-SUMMARY (+101-01 one sighting of the same family's neighbor) | test/restore-overwrite.test.mjs |
| webhook-routes 404 transient | 109-VERIFICATION ("webhook-routes 404") | test/webhook-routes.test.mjs (specific test unidentified in the note) |
| governance operator-workspaces-members | 111-VERIFICATION Note 1 (misattributed to webhook-routes) | test/governance.test.mjs:242 |

### Recommendation for the doc fold-in (changed shape)

1. **Do NOT fold webhook-routes into R-16 as a contention family.** Instead: **fix the time-bomb** — replace the fixed `NOW` with a window-relative instant, e.g. `const NOW = Date.now() - 24*3600*1000;` (yesterday: dead delivery inside the 7-day window, deterministic forever), or keep the ISO shape as `new Date(Date.now() - 86400000).toISOString()`. Check the other `NOW` uses in the file (:154 delivered row, :209/:222/:233/:241/:242 test-trigger bodies) — all are window-safe relative stamps once derived from `Date.now()`; only :121's dead row is window-critical. Test-only change; zero server diff. **Result: documented baseline drops from 2 failures to 1.**
2. Fold **governance.test.mjs** into the R-16 known-flake family: add a sibling header comment (same pattern as locale-registry-fixture) naming the :242 members test, and update the backup-routes header + PROJECT.md annotation to list the full five-member family (table above) instead of the two originals.
3. Update every standing baseline sentence ("exactly 2 documented pre-existing failures (french-typography content, webhook-routes GET list)") wherever the milestone decides to touch it — and see Q4: french-typography itself is fixable, making the final baseline **0 documented failures**.

## Q3 — Runner serialization: park again (with the D-06 fix, the calculus improves further)

### Current invocation

package.json:19 — `"test": "node --test --test-concurrency=2 test/*.test.mjs"`. ~4m36s real (measured 2026-11-29; user 7m12s + sys 54s ≈ CPU-bound floor ~7m50s; concurrency-2 already compresses ~40%).

### Options assessed

| Option | Cost | Benefit | Verdict |
|--------|------|---------|---------|
| Fully serial local+CI (`--test-concurrency=1`) | ~7–8 min every run (+60%) | Kills the contention family at the root; baseline becomes deterministic fail-count | **No** — pays 60% on every run to suppress a rare flake the [2,3] gate already tolerates (run 2 of 2 today produced fail 2 exactly — the family doesn't even fire reliably) |
| Serial CI-only (new `test:ci` script) | CI-only slowdown; local keeps 4m36 | Same determinism where it matters (verification runs) | **Marginal** — but note the [2,3] band gates exist precisely because CI/verification runs ARE the contention runs; serializing them would let gates tighten to [0–1 documented] |
| `--test-isolation=none` | Risky | None found — locale-registry-fixture **depends on process isolation** (its header documents the fixture/`LOCALE_CODES` readdir race; separate processes are what keeps the fixture from poisoning other boots) | **Rejected — actively harmful** |
| Test-file-level batching (run files in serial batches of 2, files internally serial) | Complexity | Half-measure, no clear win | **No** |
| Status quo + documented-flake posture (R-16) | Zero | Honest record; [2,3] band absorbs sightings; three years of precedent | **Recommended** |

### Decision rationale

The contention family produces at most ONE extra failure per full run (never more observed across v3.8/v3.9), each sighting isolated-green on demand. The R-16 document-not-chase posture costs ~10 comment lines; serialization costs 3 minutes per run forever and buys determinism for a failure class that only appears during verification runs that already expect tolerance. **Park a third time — with stronger justification now that the webhook-routes half of the premise dissolved.** If the owner ever wants determinism, the CI-only serial script is the cheapest correct version; do not adopt `--test-isolation=none` (breaks the locale-fixture mutex design).

## Q4 — Other debt found

1. **french-typography (documented failure #1) is fixable — recommend doing it here.** 47 breach lines across **21 unique fr.json keys** (counts re-verified: 47 lines / 21 keys via the failing-test output), concentrated in the v3.5–v3.9 restore/backup/apikeys surfaces (full list reproducible via `node --test test/french-typography.test.mjs`). All mechanical: straight `'` → `’` (U+2019), plain space → NBSP before `:` (U+00A0), → NNBS before `; ! ?` (U+202F), pad `« »` guillemets with NBSP. Risk: keys carrying placeholders (`{name}`, `{ws}`) must be edited without touching the placeholder tokens; the D-05 rules exempt URLs/ISO/times so no false positives. ×5 locale parity untouched (fr-only rules). Fixing it + the D-06 time-bomb = **baseline 0 documented failures** — the strongest possible end-state for a housekeeping milestone, and it retires the standing "[2,3] band" gate language everywhere.
2. **TODO/FIXME/HACK/XXX/TBD scan over src/, export/, server.js, scripts/: 0 hits.** No hidden debt markers.
3. **Seeds:** all 3 seeds (domain-admission-rules, backup-restore-operators, super-admin-console-role-first-listing) are marked `status: implemented (...)`. Nothing unmarked.
4. **STATE.md:** current (v3.9, milestone_complete, Phase 112 line). No drift.
5. **deferred-items:** no `.planning/deferred-items/` directory exists; deferred-item records live inline in PROJECT.md known-gaps lines and MILESTONES.md — both current as of v3.9.
6. **Minor observation (not a debt):** the R-16 comment in backup-routes.test.mjs:38 says "baseline identity (french-typography, webhook-routes GET list)" — if Q2/Q4 fixes land, this comment needs a one-line bracketed update (v3.10 annotate-not-rewrite precedent) so the record stays honest.

## Pitfalls for the implementing phase

| Pitfall | Mitigation |
|---------|------------|
| D-06 fix touches test timing vocabulary used in other webhook tests | Only the dead-row `created_at` (:121) is window-critical; keep other `NOW` stamps but derive all from one relative const so a future window change can't re-bomb |
| Deleting export/backup.js `sha256File` may orphan its imports | Grep backup.js for remaining `crypto.`/`fs.` uses before touching imports |
| `flags` param removal (backup.js:55) | Remove the argument at the caller in the same commit |
| French typography edits near placeholders | Never alter `{name}`/`{ws}`/`{n}` tokens; run `npm run i18n:scan` + catalogue parity suites after |
| server.js try/catch default pattern | Empty the catch body, don't delete the try — JSON.parse still needs the guard |
| Baseline sentence drift | After fixes, sweep PROJECT.md/STATE.md/ROADMAP/REQUIREMENTS for "exactly 2 documented" and update with bracketed v3.10 annotations (annotate-not-rewrite) |

## Sources (all live-verified 2026-11-29)

- `npx eslint .` (88 errors, JSON breakdown), `npx eslint export/ src/pages/backup.js` (23)
- `node --test test/webhook-routes.test.mjs` isolated; `node --test --test-concurrency=1` trio; full `npm test` ×2 (4m36; run 2 counts: **2836 tests / 2803 pass / fail 2 / 31 skipped** — exactly the 2 documented failures, contention family did not fire)
- server.js:3283/:4569/:4564 D-06 health window; test/webhook-routes.test.mjs:11/:116-131 fixture
- test/governance.test.mjs:242 members test; test/french-typography.test.mjs rules + 47-breach output
- 111-VERIFICATION.md Note 1/Note 2; 113-01-PLAN/SUMMARY/VERIFICATION (R-16 structure); 104/105/106/109/112 SUMMARY+VERIFICATION contention sightings; PROJECT.md v3.9 shipped record
