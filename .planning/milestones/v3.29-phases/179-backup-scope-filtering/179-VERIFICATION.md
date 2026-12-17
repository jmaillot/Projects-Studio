---
phase: 179-backup-scope-filtering
verified: 2026-12-14T12:53:09Z
status: passed
score: 22/22 must-haves verified
covered_files:
  - export/backup.js
  - export/restore.js
  - server.js
  - test/backup-export.test.mjs
  - test/restore-import.test.mjs
  - test/restore-overwrite.test.mjs
  - docs/DEPLOY.md
  - docs/wiki/en/deploy-backups-restore.md
  - docs/wiki/fr/deploy-backups-restore.md
  - .planning/phases/179-backup-scope-filtering/179-01-PLAN.md
  - .planning/phases/179-backup-scope-filtering/179-01-SUMMARY.md
  - .planning/phases/179-backup-scope-filtering/179-02-PLAN.md
  - .planning/phases/179-backup-scope-filtering/179-02-SUMMARY.md
  - .planning/phases/179-backup-scope-filtering/179-REVIEW.md
  - .planning/phases/179-backup-scope-filtering/179-REVIEW-RECHECK.md
  - .planning/phases/179-backup-scope-filtering/179-REVIEW-DISPOSITION.md
  - .planning/phases/179-backup-scope-filtering/179-SECURITY.md
covered_digest: "v2:sha256:ed285af5f0f1a1aa220d36476c243563f7660d2c48c3afeda4ded1c75f9dd482"
behavior_unverified: 0
overrides_applied: 0
prohibition_notes:
  - prohibition: "179-01/179-02 — 'no hunk in export/restore.js' (literal clause)"
    verdict: "not met literally — one review-driven hunk set landed (66351604, CR-01)"
    review_required: "unverified-prohibition — human review recommended (recorded, not silent)"
    rationale: "The clause's stated purpose (no reader-side refusal or compatibility shim for the narrower archive) holds: the hunks add an authorization role ceiling + a route-side membership gate plumbing (`opts.roleCeiling`), and an undefined ceiling preserves the historical engine behavior. 4-table and 22-table archives both still import (tests + probe). Disposition recorded as `fixed` in 179-REVIEW-DISPOSITION.md and re-verified clean in 179-REVIEW-RECHECK.md."
deviations:
  - id: DEV-01
    what: "export/restore.js is not zero-diff for the phase (plan 179-01/179-02 prohibited any hunk there)"
    why: "CR-01 (critical access-control finding) from the phase's own code-review gate: workspace-scope overwrite restore had no live-membership gate and accepted uncapped roster roles"
    evidence: "66351604 — export/restore.js +42/-9 (role ceiling, downgrade counters), server.js route gate, 3 new restore-overwrite cases (40 -> 43)"
    impact_on_goal: "none — archive-shape tolerance unchanged; SC3 both halves green"
advisory:
  - finding: ".planning/STATE.md phase table still reads 'Not started' for phase 179 while the frontmatter says status: verifying and the ROADMAP records 2/2 plans executed"
    category: other
    reason: "Bookkeeping drift owned by the verify/close workflow; no code or contract impact. Orchestrator should refresh STATE.md at verification close."
    evidence_status: "reproducible (read .planning/STATE.md:39 vs :8/:34)"
---

# Phase 179: Backup Scope Filtering Verification Report

**Phase Goal:** A workspace- or project-scope backup archive can no longer exfiltrate credential-bearing tables — the archive tier boundary the download route already enforces (`server.js:13037`) is honored by the writer itself (finding fingerprint `export/backup.js:runExport.scope-blind-credential-table-dump`).
**Verified:** 2026-12-14T12:53:09Z (HEAD `afdf098b`, working tree clean)
**Status:** passed
**Re-verification:** No — initial verification

**Method note.** Nothing below rests on a SUMMARY claim. The writer was exercised end-to-end in an independent probe (`/tmp/opencode/p179-probe.mjs`: temp `DATA_DIR`, real `runSchema`, seeded `users` row with a password hash, real `runExport` per scope, `tar tzf` + `tar xzf -O` byte scan), the SC4 replay was re-performed against the fix commit's parent, and every must-have is cited to file:line or to a command result.

## Goal Achievement

### Observable Truths

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| R1 | A workspace- or project-scope archive's manifest lists only data-classification tables — none of the eight SEC-01 credential tables appears anywhere in the archive (ROADMAP SC1) | ✓ VERIFIED | Probe: `scope=workspace` → `tables: ["workspaces","memberships","team_members","invites"]`, classifications `["data"]`, ndjson entries exactly those four, byte scan for the seeded `pbkdf2$deadbeef` hash and `secret@test.local` = **false**; same for `scope=project`. Pins: `test/backup-export.test.mjs:187-220` (manifest name set + per-table absence + `<name>.ndjson` absence for all eight) and `:116-120` (project tar `.ndjson` set deep-equals the four names) |
| R2 | An instance-scope (Super Admin tier) archive still carries the full table set — the DR path is unchanged in capability (ROADMAP SC2) | ✓ VERIFIED | Probe: `scope=instance` → 22 tables in frozen order, `users`/`totp_factors`/`recovery_codes`/`api_keys`/`webhook_hooks`/`sessions`/`login_challenges`/`instance_roles` all present and `users.ndjson` carries the seeded hash. `export/backup.js:149` returns the `TABLES` reference itself; probe prints `instance identity: true`. Order-sensitive pin `test/backup-export.test.mjs:238-267`; route gate `server.js:13207-13210` |
| R3 | A workspace-scope archive still restores successfully — import-as-new and overwrite (ROADMAP SC3) | ✓ VERIFIED | `node --test test/restore-import.test.mjs` → 8/8 pass (tracer re-pin at `:338-344`, project splice at `:728-738`, mixed archive `{ invites: 2 }` whole-map pin at `:766`); `node --test test/restore-overwrite.test.mjs` → **43/43 pass**, cases minting real `runExport({kind:'workspace'\|'project'})` archives (`:213`, `:537`, `:717`) |
| R4 | A named regression test (manifest-content pin) fails against the pre-fix `runExport` and passes post-fix (ROADMAP SC4) | ✓ VERIFIED (independently reproduced) | Replay against `5d6a92a6^`: `node --test test/backup-export.test.mjs` → `ℹ tests 21 / pass 18 / fail 3`; TAP capture gives exactly the three SUMMARY-claimed reds — `not ok 1 - project-scope export round-trips…`, `not ok 3 - SEC-01: a workspace-scope archive carries data-classification tables only (tier boundary)`, `not ok 21 - SEC-01: tablesForScope projects the frozen classification…`. After restoring the committed file: `sha256sum -c` OK, `git status --porcelain` empty, suite 21/21/0 |
| T1 | 179-01 truth 1 — workspace archive declares exactly the four data tables and carries no `.ndjson` for the eight credential tables nor the other operational tables | ✓ VERIFIED | Same probe/pins as R1; loop head `export/backup.js:850` iterates `scopeTables`; `grep -c 'of TABLES' export/backup.js` = **0** |
| T2 | 179-01 truth 2 — project-scope archive has the same data-only shape (`manifest.tables.length` 4, every entry `data`) | ✓ VERIFIED | Probe project run (4 tables, all `data`); pin `test/backup-export.test.mjs:132-136` |
| T3 | 179-01 truth 3 — instance archive deep-equals the frozen `TABLES` verbatim (22 entries, frozen order, all eight present) | ✓ VERIFIED | Probe order matches `DATA_TABLES ++ OPERATIONAL_TABLES`; pin `test/backup-export.test.mjs:251-262` |
| T4 | 179-01 truth 4 — `tablesForScope(kind)` exported and pure; `instance` returns the array reference; `workspace`/`project` return the four data tables; every other value throws `/unknown scope kind/` | ✓ VERIFIED | `export/backup.js:148-152`; probe: `galaxy`, `''`, `null`, `undefined` **and** `'INSTANCE'` each throw `backup: unknown scope kind <input>`; unit pin `test/backup-export.test.mjs:731-757` (identity at `:739-743`, four refusals `:753-756`) |
| T5 | 179-01 truth 5 — an unrecognized kind is a returned failure, not a rejected promise: `{ ok: false }`, stage `failed`, no `backup-*` staging dir survives | ✓ VERIFIED | Probe: `runExport({kind:'galaxy'})` → `{"ok":false,"error":"backup: unknown scope kind galaxy"}`, stage `failed`, staging dirs 0 → 0. Resolution sits inside the `try` (`export/backup.js:848`, `try` at `:828`, catch with `rmStaging`/`failRun` at `:1205`) |
| T6 | 179-01 truth 6 — a scoped restore's `summary.skipped` reports only `invites`; every negative row-count assertion survives and still runs | ✓ VERIFIED | `test/restore-import.test.mjs:338` (`skippedTables.users, undefined`), `:344` (`invites, 2`), `:766` (`deepEqual(skippedTables, { invites: 2 })`), negatives at `:645`, `:736-740`, `:775-777` |
| U1 | 179-02 truth 1 — a pre-fix-shape (22-table manifest) workspace archive still imports as-new: fresh id, `-restored` name, operational rows reported from the manifest and never inserted | ✓ VERIFIED | `test/restore-import.test.mjs:499-649`: fixture self-check 22/18 at `:551-556`, per-entry `sha256Hex` + line-count `rows` at `:541-545`, tar set+order self-check `:601-611`, report `prefixSkipped.users 2` / `instance_roles 1` at `:633-634`, negatives `:638-645`. Case passes in the 8/8 run |
| U2 | 179-02 truth 2 — the tier boundary is documented in DEPLOY.md §9 and both wiki languages with the three claims (data-only archives; instance-only credential family behind the Super-Admin download; pre-change archives remain credential-bearing and immutable) | ✓ VERIFIED | `docs/DEPLOY.md:1169-1184` (paragraph between the import/overwrite paragraph and the legacy CLI paragraph), `docs/wiki/en/deploy-backups-restore.md:126-140`, `docs/wiki/fr/deploy-backups-restore.md:134-150`; six language-neutral tokens present 1× in each file (`instance_roles`, `api_keys`, `totp_factors`, `recovery_codes`, `login_challenges`, `team_members`); no "cleaned/repaired/re-minted" claim (grep) |
| U3 | 179-02 truth 3 — SC4 demonstrated by a recorded replay with the production file restored byte-identically | ✓ VERIFIED | Independently reproduced (R4); SUMMARY record at `179-02-SUMMARY.md:118-134` |
| U4 | 179-02 truth 4 — the integrated suite quadruple `3658/3624/0/34` is recorded, not assumed | ✓ VERIFIED (recorded at plan head; superseded by later review commits) | `179-02-SUMMARY.md:136-146`. Not re-run here by instruction; current-tree evidence: every phase-touched suite green (see Behavioral Spot-Checks) and HEAD~4 full run green at 0 fail. The count has since grown (CR-01 added 3 overwrite cases, the WR-02..05 parity fixes added route cases) — no red evidence anywhere |
| U5 | 179-02 truth 5 — `CHANGELOG.md` untouched in this phase, bullet queued verbatim | ✓ VERIFIED | `git log bdfc4ba5..HEAD -- CHANGELOG.md` empty; `git log … -- package.json` empty (zero deps); bullet at `179-02-SUMMARY.md:148-154` |
| P1 | 179-01 prohibition — no second classification list in `export/backup.js` | ✓ VERIFIED | `grep CREDENTIAL_TABLES\|SENSITIVE_TABLES export/backup.js` → none; only `DATA_TABLES`/`OPERATIONAL_TABLES` (`:110-130`) compose the frozen `TABLES`; scoped set is `TABLES.filter(t => t.classification === 'data')` (`:150`) |
| P2 | 179-01 prohibition — the instance (DR) branch is not narrowed (no filter/spread/sort/re-derivation) | ✓ VERIFIED | `export/backup.js:149` `return TABLES;`; identity assertion `test/backup-export.test.mjs:739-743`; probe identity `true` plus frozen-order match |
| P3 | 179-01 prohibition — the restore engine gains no reader-side refusal and the three skip-report sites are re-pinned with negatives intact | ✓ VERIFIED (substance; see prohibition_notes for the literal "no hunk" clause) | Reader still manifest-driven and tolerates absent tables (`export/restore.js:598-627`); 4-table archives restore (8/8 + 43/43); re-pins verified at T6 |
| V1 | 179-02 prohibition — no reader-side refusal or compatibility shim in `export/restore.js` | ✓ VERIFIED (substance; see prohibition_notes / DEV-01) | The only restore.js hunk set in the phase (`66351604`) adds an authorization role ceiling (`ROLE_RANK_CEILING`, `opts.roleCeiling`) with `ceilingRank === null` preserving historical behavior — it refuses operators, never archives |
| V2 | 179-02 prohibition — `CHANGELOG.md` not edited in-phase | ✓ VERIFIED | Same evidence as U5 |
| V3 | 179-02 prohibition — documentation does not claim the historical exposure was remediated | ✓ VERIFIED | All three files state the pre-change archives "still contain those tables" / "contiennent encore ces tables", "immutable by design / immuables par conception", and frame sharing as a deliberate disclosure decision; no remediation verb present |
| V4 | 179-02 prohibition — wiki front-matter, EN/FR 1:1 pairing and provenance comments intact, no hardcoded URL | ✓ VERIFIED | Wiki gate suite 111/111/0 (`node --test test/wiki-{structure,phase-gate,validation-137,search,site,figures,i18n}.test.mjs`); FR paragraph read side-by-side with EN — a faithful translation of the same three claims |

**Score:** 22/22 must-haves verified (0 present-but-behavior-unverified).

### Deferred Items

None. No must-have is deferred to a later milestone phase; SEC-01 is phase-179-complete and phases 180-182 carry different requirement IDs (SEC-02..05).

### Advisory (New Scope, Unevidenced)

| # | Finding | Category | Why Advisory |
|---|---------|----------|--------------|
| 1 | `.planning/STATE.md:39` still lists phase 179 as "Not started" while `:8` says `status: verifying` and the ROADMAP records 2/2 executed | other | Bookkeeping only, owned by the verify/close workflow; no code or contract impact. Refresh at verification close |

### Required Artifacts

| Artifact | Expected | Status | Details |
|----------|----------|--------|---------|
| `export/backup.js` | exported `tablesForScope(kind)`, scoped PASS-1 loop, truthful header bullet | ✓ VERIFIED | Helper `:136-152` (doc comment names the route boundary + the single allow-list), `scopeTables` resolved inside the `try` at `:848`, loop `:850`, header bullet `:13-18` (retired "ALL 22 ship" claim absent) |
| `test/backup-export.test.mjs` | SC1 manifest/tar pins, project re-pin, `tablesForScope` unit pin with four refusals, instance DR-verbatim pin | ✓ VERIFIED | `:187-220`, `:238-267`, `:116-120`/`:132-136`, `:731-757`, `SENSITIVE_TABLES` sample comment `:176-185` |
| `test/restore-import.test.mjs` | three skip-report re-pins + rewritten comments, negatives intact, pre-fix-shape compatibility case | ✓ VERIFIED | `:320-350`, `:716-741`, `:745-778`, `:499-649` |
| `docs/DEPLOY.md` | canonical tier-boundary paragraph in §9 | ✓ VERIFIED | `:1169-1184` |
| `docs/wiki/en/deploy-backups-restore.md` | EN restatement, front-matter/provenance untouched | ✓ VERIFIED | `:126-140`; wiki gate green |
| `docs/wiki/fr/deploy-backups-restore.md` | FR faithful translation at the same position | ✓ VERIFIED | `:134-150`; 1:1 with EN, wiki gate green |
| `179-02-SUMMARY.md` | SC4 heading, measured quadruple, CHANGELOG handoff | ✓ VERIFIED | `:118-154` |

### Key Link Verification

| From | To | Via | Status | Details |
|------|----|-----|--------|---------|
| `runExport` PASS-1 loop (`export/backup.js:850`) | `tablesForScope(scope.kind)` (`:148`) | `const scopeTables = …` at `:848` | ✓ WIRED | Only `TABLES` iteration removed (`grep 'of TABLES'` = 0); dump → manifest (`:904-912`) → tar (`:926-928`) → `verifyStagedBackup` all consume the same `tables` array |
| `tablesForScope` | frozen `TABLES` (`:131-134`) | projection on `classification` | ✓ WIRED | No second list; instance branch by reference |
| `export/restore.js` `skippedOperational` | manifest-declared `tables` | `filter(classification === 'operational' && rows > 0)` | ✓ WIRED | Data-only manifest ⇒ `skipped` carries only `invites`; pre-fix manifest ⇒ declared counts (test-proven) |
| `backup-export.test.mjs` SC1 case | extracted `manifest.json` + `tar tzf` entry list | `extractArchive` + `listArchive` | ✓ WIRED | Asserts the artifact that leaves the building, not an internal boolean |
| Writer tier boundary | download-route tier gate | `scope.kind === 'instance'` ⇒ `isInstanceAdmin` only | ✓ WIRED | `server.js:13207-13210` (+ preview `:13029`, stat `:11755`, history `:12038`/`:12118`, restorable list `:12280-12295`) — no route admits a non-admin to instance-tier bytes or metadata |

### Data-Flow Trace (Level 4)

| Artifact | Data Variable | Source | Produces Real Data | Status |
|----------|---------------|--------|--------------------|--------|
| `manifest.tables` in a scoped archive | `tables` array | `dumpTable(name, read, …)` inside `withSnapshotReads` (real keyset SQL, `export/backup.js:447-488`) | Yes — probe shows real row counts and the four `.ndjson` files | ✓ FLOWING |
| `manifest.tables` in an instance archive | same | same loop over `TABLES` | Yes — probe shows 22 entries; seeded hash lands in `users.ndjson` | ✓ FLOWING |
| `summary.skipped` | `plan.skippedOperational` | manifest entries + `invitesSkipped` | Yes — test-proven: `{ invites: 2 }` for 4-table, `users: 2`/`instance_roles: 1` for 22-table | ✓ FLOWING |

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
|----------|---------|--------|--------|
| Writer honors the tier boundary end-to-end | `node /tmp/opencode/p179-probe.mjs` (temp DATA_DIR, real schema + seeded credential rows) | workspace/project: 4 tables, 0 sensitive hits, 0 credential bytes; instance: 22 tables, 8 sensitive hits, seeded hash present | ✓ PASS |
| Helper is fail-closed | same probe | `galaxy`/`''`/`null`/`undefined`/`'INSTANCE'` all throw `backup: unknown scope kind …` | ✓ PASS |
| Unknown-kind run fails closed | same probe | `{ok:false}`, stage `failed`, staging dirs 0 → 0 | ✓ PASS |
| SC4 falsifiability | pre-fix `export/backup.js` (`5d6a92a6^`) in place → `node --test test/backup-export.test.mjs` | 21 tests / 18 pass / **3 fail**; TAP: `not ok 1`, `not ok 3`, `not ok 21`; file restored, `sha256sum -c` OK, tree clean | ✓ PASS |
| Phase-touched suites | `node --test test/backup-export.test.mjs test/restore-import.test.mjs test/restore-overwrite.test.mjs` | 72 tests / 72 pass / 0 fail (21 + 8 + 43) | ✓ PASS |
| WR-04/WR-05 affected suites | `node --test test/backup-routes.test.mjs test/restore-preview.test.mjs test/restore-source-param.test.mjs test/restore-source-resolution.test.mjs test/restore-stat.test.mjs` | 99 tests / 98 pass / 0 fail / 1 skipped (opt-in `GOLDEN_CAPTURE` cell, `test/backup-routes.test.mjs:396`) | ✓ PASS |
| Docs gate | 7-file wiki suite | `ℹ tests 111 / pass 111 / fail 0` | ✓ PASS |
| Format/lint | `npx prettier --check` on the 6 touched code/doc paths; `npx eslint` on the 3 code paths | "All matched files use Prettier code style!"; eslint exit 0 | ✓ PASS |

### Probe Execution

No `scripts/*/tests/probe-*.sh` exists in this repo and neither plan declares a probe script. The phase's executable evidence is the test suites above plus the independent probe recorded in Behavioral Spot-Checks (Step 7c: not applicable — no probe path declared).

| Probe | Command | Result | Status |
|-------|---------|--------|--------|
| — | — | no project probe scripts exist | N/A |

### Requirements Coverage

| Requirement | Source Plan | Description | Status | Evidence |
|-------------|-------------|-------------|--------|----------|
| SEC-01 | 179-01, 179-02 | A backup archive created at workspace or project scope carries none of `users`, `totp_factors`, `recovery_codes`, `api_keys`, `webhook_hooks`, `sessions`, `login_challenges`, `instance_roles`; only instance-scope archives include them | ✓ SATISFIED | R1 + R2 + probe; `REQUIREMENTS.md:13` `[x]` and `:43` `Complete` |

No orphaned requirement IDs: `REQUIREMENTS.md` maps only SEC-01 to phase 179, and both plans declare it.

### Anti-Patterns Found

| File | Line | Pattern | Severity | Impact |
|------|------|---------|----------|--------|
| — | — | No `TBD`/`FIXME`/`XXX` in any phase-touched file (`export/backup.js`, `export/restore.js`, `server.js` hunks, the three test files, the three docs) | None | Clean |
| — | — | No empty implementation, no hardcoded-empty render path, no `console.log`-only handler introduced | None | Clean |

### Deviations (recorded, goal-neutral)

**DEV-01 — `export/restore.js` is not zero-diff (plan prohibitions said "no hunk").** One commit (`66351604`, CR-01) added 42 lines there: a role ceiling on restored roster/invite roles (`ROLE_RANK_CEILING`, downgrade counters) driven by a new `opts.roleCeiling`. It came from the phase's own adversarial code-review gate, which found that a workspace-scope overwrite restore had **no** live-membership gate and accepted uncapped roster roles. Evidence it does not touch the phase's goal: 4-table archives still restore (`test/restore-overwrite.test.mjs` 43/43 mints real `runExport` archives), pre-fix 22-table archives still import (`test/restore-import.test.mjs:499`), and `ceilingRank === null` preserves the historical engine behavior for engine-level callers/instance admins. Disposition `fixed` at `179-REVIEW-DISPOSITION.md:6-9`; re-verified clean at `179-REVIEW-RECHECK.md`; recorded `SECURED` at `179-SECURITY.md:48`. Flagged per the prohibition soft-gate as **unverified-prohibition — human review recommended** for the literal clause only.

**DEV-02 — the pre-restore snapshot for a workspace-scope overwrite now contains the four data tables** (`export/restore.js:2043` calls `runExport({kind:'workspace', id})`). That snapshot's purpose is rollback of what a workspace-scope overwrite changes — data content, roster and invites — all of which are data tables; the instance-scope snapshot (`:2892`) still mints a full archive. No rollback path was lost; covered by the untouched 43-case overwrite suite.

### Human Verification Required

None required for the phase goal: all four roadmap success criteria are demonstrated by executable evidence in this report. Two items are recorded above for optional human awareness rather than as gates:

1. **Prohibition soft-gate flag** — the literal "no hunk in `export/restore.js`" clause of both plans (DEV-01). The human decision already exists in `179-REVIEW-DISPOSITION.md` (CR-01 `fixed`); this note keeps it visible rather than silently absorbed.
2. **STATE.md phase-table row** reads "Not started" for phase 179 — orchestrator bookkeeping to refresh at close.

### Gaps Summary

No gaps. The writer no longer dumps operational/credential tables below the instance tier — proven on the bytes that leave the building, not on the manifest alone (independent probe found neither a table entry nor the seeded password-hash bytes in a workspace or project archive, while finding both in an instance archive). The DR branch is the frozen `TABLES` array by reference, in frozen order, pinned by identity and by an order-sensitive deep-equal. Scoped restores still work in both modes, pre-fix 22-table archives still import with their operational rows reported and never inserted, the SC4 pin is genuinely falsifiable (reproduced: 3 reds against `5d6a92a6^`, green after restore), the tier boundary is documented canonically and in EN+FR with the honest "pre-change archives remain credential-bearing" statement, and `CHANGELOG.md`/`package.json` were untouched.

---

_Verified: 2026-12-14T12:53:09Z_
_Verifier: gsd-verifier (subagent)_
