# Changelog

All notable changes to Projects Studio are documented in this file.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project
uses [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [3.31.7] — 2026-12-21 — D89-01 flake fixed: instance backups no longer open live SQLite engine files (POSIX lock theft → shm truncation/SIGBUS or index corruption)

- Root cause — `collectInstanceFiles()` in `export/backup.js` walked DATA_DIR and `fs.copyFileSync()`ed the live `projects.db`, `projects.db-wal` and `projects.db-shm` from the server process. POSIX fcntl locks are per-process and closing ANY fd on an inode releases all of that process's locks on it, so every instance backup silently dropped the server's SQLite WAL locks (including the `UNIX_SHM_DMS` deadman-switch byte). A concurrent reader connection then took first-opener ownership: `unixLockSharedMemory()` saw `F_UNLCK` and `ftruncate(shm, 3)` inside the server's still-valid mapping (SIGBUS in `walIndexReadHdr`/`walIndexRecover` during `pragma wal_checkpoint(truncate)`), or its close unlinked WAL+SHM out from under the live connection — reproducing both the `restore_runs` index corruption and the server SIGBUS seen in the D89-01 flake (`test/restore-instance.test.mjs` phrase matrix).
- Fix — the instance walk now skips the configured live SQLite database and its `-wal`/`-shm`/`-journal` sidecars (`liveSqliteFiles()`); database content still rides `snapshot.db` + the NDJSON table dumps, and legacy archives carrying those entries keep restoring unchanged (reader gate skips them). Regression in `test/backup-export.test.mjs`: archive/manifest exclusion plus a child-process reader open/read/close proving WAL+SHM survive while the in-process connection holds its locks; `test/restore-preview.test.mjs` skip-and-record parity now uses a non-engine stray root file.
- Verification — red before the fix (`projects.db must never be copied into an instance archive by the server process`), green after; parallel restore repro harness 12 instances × 60 rounds (720 restores, Node 24.21.0 / SQLite 3.53.4) 0 bad (pre-fix: index corruption at round 75 and server SIGBUS at round 3); `npm test` 3970 tests / 3922 pass / 0 fail / 48 skipped, exit 0; targeted backup/restore/wiki suites re-run 77/77 green after the final realpath tightening; lint / format:check / build exit 0.
- Release — version 3.31.7 synced across package.json, lockfile (root + packages[""]), the REL-01 pin and this heading; v3.31.0–v3.31.6 tags remain immutable.

Full detail: [Run-2 audit closure](.planning/milestones/v3.31-RUN2-AUDIT-CLOSURE.md).

## [3.31.6] — 2026-12-20 — run-2 closure: WR-14/WR-15 fixture coverage rebound, run-2 disposition ledger and post-fix one-shot audit triage

- Test coverage — `test/qualify-gate-tools.test.mjs` WR-14/WR-15 now run against a committed fixture repo (PINNED_INPUTS seeded, matching `167-SEAL.json`, copied CLI runner for the boundary case) so they reach the consumed-slot refusal and the unexpected-throw boundary instead of stopping at the NV3 lane identity check; assertions name the refusal reason and prove no row or consumed-slot evidence is mutated.
- Traceability — `.planning/milestones/v3.31-RUN2-AUDIT-CLOSURE.md` records 18/18 confirmed findings F1–F18 and 8/8 needs-validation leads NV1–NV8 terminal fixed (0 open) in `ea9041dd`, shipped as `v3.31.5` (`550b6a87`, tag run `50679676739` fully green including `docker-publish`); audit artifacts remain read-only at `~/security-audit-skill/Projects-Studio/run-2/`.
- Post-fix one-shot audits — `semgrep --config auto` (local CLI 1.189.0, 552 files): 65 findings = 40 non-literal-regexp + 25 known test/fixture/Dockerfile/app false positives; zero on `server.js`, `mcp.js`, `export/restore.js`, `export/backup.js`, `oidc.js`, `totp.js`, `mailer.js`, `file-retention.mjs`; `knip` 6.57.0: 32 unused files / 87 unused exports / 2 duplicate exports, same triage as `907ad7fe`, 0 actionable fixes.
- Release — version 3.31.6 synced across package.json, lockfile (root + packages[""]), the REL-01 pin and this heading; v3.31.0–v3.31.5 tags remain immutable.

Full detail: [Run-2 audit closure](.planning/milestones/v3.31-RUN2-AUDIT-CLOSURE.md).

## [3.31.5] — 2026-12-20 — run-2 security audit closure: 18 confirmed findings + 8 needs-validation leads fixed

- Confirmed findings (F1–F18) — hardened server.js and companions across auth/TFA/recovery, sessions/logout, upload quotas, notification fan-out deadlines, guest team scoping, OIDC/SMB/restore/MCP paths and CSV/task-list output escaping; all with red-first regression pins adjusted to the corrected contracts.
- Needs-validation leads (NV1–NV8) — finishLogin rejects ASCII control characters in `next`; `TRUST_PROXY` now requires the peer to match `TRUST_PROXY_IPS` (IP/CIDR allowlist, loopback default, boot refusal on malformed tokens, docs/compose pins updated); qualification lanes bind HEAD/tree/seal/pinned inputs (archived preload path fixed) and lane-mode proof-gate requires `--candidate`; saved-view named writes serialize with mutex + tx + advisory lock + case-insensitive unique index; restore-probe token check unified; timer doc writes use the revision predicate; task-row rendering escapes identifiers; CSV export neutralizes formula-leading values.
- Release — version 3.31.5 synced across package.json, lockfile (root + packages[""]), the REL-01 pin and this heading; v3.31.0–v3.31.4 tags remain immutable.

## [3.31.4] — 2026-12-20 — CI heal: time-timer e2e fixture grants the member edit access required by the phase-189 timer write gate

- `e2e/time-timer-flows.spec.mjs` now invites the throwaway member before building the fixture document and adds the accepted member id to project A's `members` list, so the phase-189 LOW-09 `timerProjectWritable` gate (`Can edit`) admits the member's timer start; public visibility alone is `Can view`. Test-only change, no product bytes.
- CI context — four `time-timer-flows` tests failed `403 projectPermDenied` on `v3.31.3` (and pre-existing `v3.31.2`/`main` runs); targeted Playwright run after the fix: 4 passed (9.6s).
- Release — version 3.31.4 synced across package.json, lockfile (root + packages[""]), the REL-01 pin and this heading; v3.31.0–v3.31.3 tags remain immutable.

Full detail: [time-timer e2e spec](e2e/time-timer-flows.spec.mjs).

## [3.31.3] — 2026-12-20 — v3.31 residual debt pass + milestone archive + 2026-12-20 one-shot audit triage

- Residual debt pass — all 11 actionable v3.31 audit items fixed red-first (2FA budget charging/account-budget cleanup, malformed roster guards, MCP/REST cross-writer revision predicate + widened pg epoch columns, qualify lane-runner/gate identity guards, pin-guard flow-mapping keys); residual disposition record closed at 0 open, 1 deferred item acknowledged.
- Milestone archive — phases 191–196 archived under `.planning/milestones/v3.31-phases/`; PROJECT/ROADMAP/STATE/MILESTONES/RETROSPECTIVE updated; requirements archived and the root `REQUIREMENTS.md` removed; CHANGELOG archive links repointed.
- Audit hygiene — one-shot `semgrep --config auto` (65 findings = 40 non-literal-regexp + 25 known test/fixture/Dockerfile/app false positives; 0 new vs the 91-row baseline, 26 CI-pinning rows closed; zero on `server.js`/`mcp.js`/`export/restore.js`) and one-shot `knip` (32 unused files = 24 `.planning/` diagnostics + 8 dynamic-entry false positives; 87 internal-only unused exports; 2 duplicate exports) triaged on 2026-12-20, 0 actionable fixes.
- Release — version 3.31.3 synced across package.json, lockfile (root + packages[""]), the REL-01 pin and this heading; v3.31.0–v3.31.2 tags remain immutable.

Full detail: [Milestone audit](.planning/milestones/v3.31-MILESTONE-AUDIT.md), [ROADMAP](.planning/milestones/v3.31-ROADMAP.md), [REQUIREMENTS](.planning/milestones/v3.31-REQUIREMENTS.md), [Residual dispositions](.planning/milestones/v3.31-RESIDUAL-DISPOSITIONS.md).

## [3.31.2] — 2026-12-19 — phase 196 gap closure (196-REVIEW WR-04): pin-guard scanner recognizes YAML uses-key spellings; v3.31 close surface re-released

- Review closure (plan 196-08): 196-REVIEW WR-04 fixed red-first — the CI action pinning guard scanner now recognizes valid YAML spellings of the \`uses\` key (optional whitespace before the colon, single-/double-quoted keys) and of the block-scalar header (\`run : |\`, \`"run": |\` with quoted key and indicator/comment support), so a \`uses : ...\` or \`"uses": ...\` mutable ref is reported instead of bypassing the guard; 196-REVIEW-DISPOSITION.md 0 open / 6 fixed.
- Limitations & release: flow-style \`{ uses: ... }\` mappings remain out of scope and are documented as a not-enforced limitation in the suite header and milestone audit residual ledger; patch release 3.31.2 per AGENTS.md — the v3.31.0 and v3.31.1 tags remain immutable and untouched.
- Release — version 3.31.2 synced across package.json, lockfile (root + packages[""]), the REL-01 pin and this heading; integrated gate facts and publish record in the milestone audit.

Full detail: [Milestone audit](.planning/milestones/v3.31-MILESTONE-AUDIT.md), [ROADMAP](.planning/ROADMAP.md), [REQUIREMENTS](.planning/milestones/v3.31-REQUIREMENTS.md).

## [3.31.1] — 2026-12-19 — phase 196 gap closure (v3.31 close review follow-up): 196-REVIEW WR-01..03, IN-01, IN-02 fixed; v3.31.0 close surface re-released

- Review closure (plan 196-05): WR-01 REL-01 assertion message derives from EXPECTED_VERSION (history moved to comment); WR-02 pin guard fails closed on a multi-line uses scalar; WR-03 block-scalar header regex accepts trailing comments/indent indicators; IN-01 parseUsesRef only unwraps a whole quoted scalar; IN-02 archive-repoint obligation recorded in the milestone audit residual ledger; 196-REVIEW-DISPOSITION.md 0 open / 5 fixed.
- Corrections: 196-VERIFICATION (gaps_found 28/29) flagged the 196-REVIEW disposition clause; 196-05 closed all five findings red-first; patch release 3.31.1 per AGENTS.md — the v3.31.0 tag remains immutable and untouched.
- Release — version 3.31.1 synced across package.json, lockfile (root + packages[""]), the REL-01 pin and this heading; integrated gate facts and publish record in the milestone audit.

Full detail: [Milestone audit](.planning/milestones/v3.31-MILESTONE-AUDIT.md), [ROADMAP](.planning/ROADMAP.md), [REQUIREMENTS](.planning/milestones/v3.31-REQUIREMENTS.md).

## [3.31.0] — 2026-12-19 — v3.31 Needs-Validation Verdicts close (phases 191–196): NV1–NV8 all fixed, CI actions pinned, 195 review closed

- NV1–NV8 — the 8-row verdict ledger (.planning/milestones/v3.31-MILESTONE-AUDIT.md) records every lead terminal `fixed` with named regression tests and red-first commit SHAs; NV2's red evidence was re-observed against the pre-fix tree (`e1931b75^`) with the current test file and recorded verbatim.
- CI-01/CI-02 — 26 workflow `uses:` refs pinned to 40-hex SHAs over 8 actions (guard `test/ci-action-pinning.test.mjs`); the 26 semgrep accepted-risk rows recorded closed in `.planning/milestones/v3.31-phases/195-ci-supply-chain-pinning/195-SEMGREP-CLOSURE.md`.
- Review closure — 195 WR-01..WR-04 + IN-01/IN-02 fixed red-first (guard scanner hardened, `d89-proof.yml` PROOF_SLOT env indirection); 192/193/194 deferred rows recorded terminal in the v3.31 residual ledger; 3 broken v3.30 archive links healed.
- Release — version 3.31.0 synced across package.json, lockfile (root + packages[""]), the REL-01 pin and this heading; integrated gate green at the release-identity candidate (run details and publish record in the milestone audit).

Full detail: [Milestone audit](.planning/milestones/v3.31-MILESTONE-AUDIT.md), [ROADMAP](.planning/ROADMAP.md), [REQUIREMENTS](.planning/milestones/v3.31-REQUIREMENTS.md).

## [3.30.2] — 2026-12-17 — phase 190 review round 2 (v3.30 campaign close): 190-REVIEW findings CR-03, CR-04, WR-04, IN-03, IN-04, IN-05, CR-05, IN-06 fixed — re-release of the v3.30.1 close surface

- CR-03 + CR-04 (plan 190-15): member DELETE/PATCH transactions re-enforce the admin rank on the fresh actor (keyed adminOnly → 403) and preserve the instance-admin synthetic owner actor across leave/DELETE/PATCH without creating membership rows.
- WR-04 + IN-04 (plan 190-15): role validation is own-property only (Object.hasOwn on ROLE_RANK/ROLE_LABEL) with keyed 400 unknownRole; behavioral super-access cells and a red-first static contract cell pin the authority guards.
- IN-03 (plan 190-16): the five remaining pre-existing db.tx bodies (reminder claim, group-sync removal, project PATCH/member POST/DELETE) thread the tx scope into scope.run and updateDoc and emit workspace-changed only after commit.
- IN-05 (plan 190-16): restore /current and /runs apply the shared fail-closed per-run visibility predicate (backupRunVisible, operator tier), dropping foreign/unparseable rows and scanning running rows newest-first for the first visible one.
- CR-05 (plan 190-18): restore /current and /runs keep an initiating operator's own run visible (created_by === user.id) even when its stored source scope is foreign, while other users' foreign rows stay invisible.
- IN-06 (plan 190-18): the stale team_members removal, livePair upsert and operator-promotion SSO group-sync db.tx bodies thread the tx scope into scope.run so paired writes and audit rows commit or roll back atomically.
- Corrections: 190-REVIEW round 2 opened 8 findings (CR-03, CR-04, WR-04, IN-03, IN-04, IN-05, CR-05, IN-06) against the v3.30.1 close; all eight are fixed by plans 190-15, 190-16, 190-18 (190-REVIEW-DISPOSITION.md, 0 open / 15 fixed).

Full detail: [Milestone audit](.planning/milestones/v3.30-MILESTONE-AUDIT.md), [ROADMAP](.planning/ROADMAP.md), [REQUIREMENTS](.planning/milestones/v3.30-REQUIREMENTS.md).

## [3.30.1] — 2026-12-17 — phase 190 gap closure (v3.30 campaign close): 190-REVIEW findings CR-01, CR-02, WR-01..03, IN-01, IN-02 fixed and 190-VERIFICATION gaps closed — re-release of the v3.30 close surface

- CR-02 + WR-01 (plan 190-09): F15 member-route transactions take a PostgreSQL workspace row lock and re-read actor/target membership roles inside the transaction; updateDoc accepts a transaction scope with post-commit MCP.emit.
- CR-01 + IN-02 (plan 190-11): MCP get_backup_status applies the shared per-run visibility predicate (keyed idle on invisible runs); legacy task-history keptPosition is computed over visibility-filtered succeeded runs.
- WR-03 + IN-01 (plan 190-10): deniedIp denies IPv4-translated, Teredo and local-use NAT64 shapes; pushTest extracts and guards its own dataset id before the pending-state try.
- WR-02 (plan 190-12): restore list, preview, download and stat enforce the shared fail-closed per-run visibility predicate with red-first regression cells.
- Corrections: 190-VERIFICATION (gaps_found 33/36) and 190-REVIEW superseded the v3.30.0 close statement; the 20-row campaign ledger stays 20/20 fixed and the 7 phase-review findings are fixed (190-REVIEW-DISPOSITION.md).

Full detail: [Milestone audit](.planning/milestones/v3.30-MILESTONE-AUDIT.md), [ROADMAP](.planning/ROADMAP.md), [REQUIREMENTS](.planning/milestones/v3.30-REQUIREMENTS.md).

## [3.30.0] — 2026-12-16 — v3.30 SEC-06+ Medium/Low Campaign close (phases 185–190): 20/20 confirmed findings fixed, zero confirmed findings left open

- Phase 185 — MCP residual gates (SEC-06): archived-workspace freeze (MED-01), projection redaction (MED-02), session/key caps + tooManyKeys (MED-03).
- Phase 186 — doc-PUT + merge integrity (SEC-07): server-ownership merge semantics (MED-04) and LOW-01..LOW-03 sub-tree/merge-order fixes.
- Phase 187 — auth surfaces (SEC-08): login throttle budget repair (MED-05), verified-operator OIDC stamp (MED-06), recovery-code re-salt (LOW-04).
- Phase 188 — push + email hygiene (SEC-09): test-send budget/deadline (MED-07), server-derived sender identity (MED-08), LOW-05..LOW-08 uniform responses, detached fan-out, SSRF screening, claim lease.
- Phase 189 — upload retention + timer gate (SEC-10): orphan-upload sweep with fixed 24h grace (MED-09), timer permission gate with keyed 403 (LOW-09).
- Phase 190 — campaign close: one 20-row disposition ledger (10 audit-medium + 10 audit-low) with F15 `server.js:wsLeaveMatch.owner-count-toctou` fixed by an in-transaction last-owner guard and F17 `backup-runs-visible-predicate-omitted-on-non-list-readers` fixed by a shared per-run visibility predicate (`src/core/backup-visibility.js`) across REST + MCP readers; 188 WR-01/02/03 review warnings closed red-first and D-08 push UI pending state fixed; 185/186/187 VALIDATION flipped to validated; 185–189 disposition ledgers at zero open rows; semgrep `--config auto` re-sweep evidence + 91-result triage recorded (zero findings on touched surfaces, nothing escalated); integrated gate `npm test` / `lint` / `format:check` / `build` green at the measured candidate.

Full detail: [Milestone audit](.planning/milestones/v3.30-MILESTONE-AUDIT.md), [ROADMAP](.planning/ROADMAP.md), [REQUIREMENTS](.planning/milestones/v3.30-REQUIREMENTS.md).

## [3.29.15] — 2026-12-16 — phase 189 upload retention + timer gate (SEC-10): orphan-upload sweep and timer permission gate; backfill entry (phase 189 shipped untagged on 2026-12-16 — no separate tag was cut)

- MED-09: `file-retention.mjs` orphan sweep with fixed 24h `ORPHAN_GRACE_MS` — fail-closed on corrupt workspace docs, boot + unref'd 24h interval, exact-`uploadTag` post-commit binary purge on both workspace-delete routes.
- LOW-09: `timerStart` enforces `canSeeProject` + `projectPermFor` greater-or-equal `'Can edit'` on the stored doc project with keyed 403 `projectPermDenied` in all five locales; `timerWriteStopEntry` refuses the entry, never the close.
- Evidence in `.planning/phases/189-upload-retention-timer-gate/`.

## [3.29.14] — 2026-12-16 — CI lint heal for v3.29.13: drop the useless `null` initializer in the WR-02 boot-gate test (no-useless-assignment, `let rogue` in test/push-email-hygiene.test.mjs) — the v3.29.13 build job went red on lint while docker-publish itself succeeded; test-only change, zero product bytes

## [3.29.13] — 2026-12-16 — phase 188 push + email hygiene (SEC-09): test-route held-send budget + device cap + send deadline (MED-07), server-derived notif sender identity (MED-08), uniform /test response + no row-deletion status oracle (LOW-05), detached fire-and-forget fan-out (LOW-06), resolved-IP SSRF screening behind the workspace gate with IPv4-mapped/CGNAT/6to4/site-local deny-list + fail-closed boot-gated fake-DNS seam (LOW-07, gap closure CR-01/WR-07/WR-02), 120 s email claim lease with clear-on-every-outcome (LOW-08), review-warning sweep WR-01..06 + IN-01..03; re-verified 16/16

## [3.29.12] — 2026-12-16 — phase 187 e2e harness follow-up: lazy seed import keeps the e2e wrapper fail-closed in staged roots (e2e-server-guard), wiki stage allowlists the seed helper

## [3.29.11] — 2026-12-16 — phase 187 e2e fixture parity: the Playwright harnesses seed the verified fixture operator (MED-06 residue — the D-03 boot gate refuses the password-only bootstrap, breaking instance-operator e2e: backup-console restore-op grant, await-access closed-gate promote)

## [3.29.10] — 2026-12-16 — release-identity heal: the v3.29.9 tag shipped with a manifest-only bump (package.json bumped without the lockfile, CHANGELOG heading and REL-01 pin — exactly the split the gate exists to catch); this release syncs all four surfaces. Docker image for v3.29.9 itself published successfully.

## [3.29.9] — 2026-12-16 — phase 187 auth surfaces gap closure: enumeration oracle closed via hashed-email stage-2 key (MAJ-01), IP budget failure-consumed only (MAJ-04/MIN-04), 5-min non-extendable account cooldown + D-01 amendment (MAJ-02), stage-1 IP budget 50/15min for shared egress (MAJ-03); phase 187 re-verified 13/13

## [3.29.8] — 2026-12-15 — phase 185 code-review fixes: redactDoc parity for MCP projections (WR-01), atomic api-key cap (WR-02), tooManyKeys toast surfacing (WR-03)

## [3.29.7] — 2026-12-15 — phase 185 MCP residual gates: archived-workspace freeze (MED-01), projection redaction (MED-02), session/key caps + tooManyKeys (MED-03)

## [3.29.4] — 2026-12-15 — v3.29 campaign residue hardening: phase 184, residual disposition closure

- Phase 184 — Campaign Residue Hardening (SEC-04/SEC-05 extensions): logo GET read path refuses symlinks planted inside `logos/` (lstat + realpath containment, then `O_NOFOLLOW` fd-open streaming — the read can never serve bytes from outside `LOGOS_DIR`); MCP content writes re-check the project tier INSIDE the committing transaction against the tx-fresh doc with live-project resolution (181 IN-02 fail-open window closed); workspace-deletion logo capture moved into the committed transaction (182 IN-02 orphan race closed); `create_tasks` evaluates the tier once per distinct project (181 IN-01).
- All remaining 181/182 review-disposition residuals reconciled: WR-02, IN-01, IN-02 rows fixed with 184 commit citations; AR-1/AR-2 accepted risks RESOLVED; 184 review findings MD-01/LW-01/LW-02 fixed, infos dispositioned.
- Zero new dependencies; full suite 3721 tests / 3687 pass / 0 fail / 34 skipped.

## [3.29.3] — 2026-12-15 — v3.29 Security campaign: everything fixed, no backlog (phases 179–183)

- Phase 179 — backup scope filtering (SEC-01): credential tables leave workspace/project-scope archives; WR-01..05 gate parity across the download/preview/history/stat/restorable surfaces (instance-tier rows admin-only).
- Phase 180 — restore containment (SEC-02): overwrite-restore validates manifest blob ids/paths inside `DATA_DIR` via the `blobRowShape` single-gate contract; keyed refusals, staging sweep, DR/verifier negative slices pinned.
- Phase 181 — MCP gate alignment (SEC-03/SEC-04): project writes route through the REST funnel's visibility + manager gates (hidden ≡ nonexistent parity, implicit member-add killed); task/comment writes enforce the `projectPermFor` tiers via `requireProjectPerm` (16 call sites incl. the template instantiation bypass CR-01); SC4 recorded red/green replay.
- Phase 182 — logo unlink containment (SEC-05): `containedLogoPath` gates all four unlink sites + GET; client doc-PUT can no longer introduce/re-point `data.logo` (server-ownership pin); refused unlinks log the shape descriptor (WR-01).
- Phase 183 — restore read-path containment (SEC-02 extension): import-as-new's blob plan and `repairFromSnapshot`'s joins validate through the same flat-shape contract (gate count pin 4); DEPLOY §9 refusal-channel attribution corrected (F4). All phase-180 audit residuals closed — nothing kept as backlog.
- Release hygiene: audit one-shot fixes (`acorn` devDep, CI `D_SLOT` env indirection), restore-op e2e updated to the post-179 row visibility, prettier residue swept.

Full detail: [ROADMAP](.planning/ROADMAP.md), [REQUIREMENTS](.planning/milestones/v3.29-REQUIREMENTS.md) — phases 179–183 artifacts in `.planning/phases/`.

## [3.28.0] — 2026-12-13 — v3.28 Zero Open: v3.27 debt closure, evidence re-seal, integrated gate re-freeze (phases 176–178)

- Phase 176 — v3.27 debt closure, the milestone's only test-byte wave: WR-01..04 CHANGELOG wording corrections with the eslint fixture assertion pin, W-3/W-4 routeWindow named regression cases, and the 172-02-02 timer human flows (tick, hidden-tab, live) automated as measured test cases.
- Phase 177 — evidence re-seal & housekeeping, zero product bytes: the FLK-03 terminal bounded negative re-affirmed on a fresh 13-cell hunt (13/13 green), D89-01 closed record-only with re-measured live locators, all seven carried seeds retired with explicit verdicts, and the wiki (v3.17) and eslint (v3.18) verdicts re-sealed on measured runs.
- Phase 178 — integrated gate re-freeze & release: one gate invocation at the measured candidate (prediction committed before the run), the house standard re-frozen to the observed quadruple, sealed-evidence pair cmp-silent, then tagged `v3.28.0` with the docker-publish verdict confirmed.

## [3.27.0] — 2026-12-12 — v3.27 Everything Carried: timer start/stop, admission policy read, token-gate per-route pins, sealed-candidate evidence reopen, integrated gate re-freeze (phases 171–175)

- Phase 171 — carried-work discharge & annotate: four carried workstreams closed on measured evidence (PROC-01 tagging-rule scope, PROC-02 ESLint attestation, PROC-03 wiki-debt adjudication, ADM-01 admission evidence walk) plus the carried MAIL_REPLY_TO cleanup (todo 134) — zero product bytes; carried in the `3.26.2`/`3.26.3` entries below.
- Phase 172 — start/stop timer & admission policy read, the milestone's only product-code wave: server-authoritative `time_timers` (dual-engine DDL, at most one open row per workspace+user via a unique-violation catch), stop writes exactly one ordinary time entry through the scoped-transaction pattern with the doc-PUT `timeChanges`/`revision` ack contract, the SPA gains row start/stop buttons plus a running-timer bar (one text-node update per second, hidden-tab pause, boot-sweep abandonment past the 1440-minute cap), and the instance-admin `GET /api/admin/admission-policy` read returns booleans/domain lists only under an `is_instance_admin` guard. **Phase 172's `server.js` product change shipped without its own version bump** — the manifest moved from 3.26.3 to 3.27.0 only here, at the milestone close.
- Phase 173 — token-gate per-route pins (test-only): every `passTokenOk` route got its own named regression case against the settled `server.js` bytes — unset-env byte-identity 404s, the restore-probe armed missing/wrong/prefix-wrong sweep, and the CALL-rewritten falsification fixture.
- Phase 174 — reopen evidence at the sealed candidate: the FLK-03 bounded hunt ran on a predeclared budget at the final candidate (13/13 predeclared slots, 0 qualifying reds, 0 EADDRINUSE events) and closed as an honest terminal negative, with the D89-01 disposition recorded record-only.
- Phase 175 — integrated gate re-freeze & release: the first gate invocation at `86c7b57d` went red on lint/format (D-14 halt, row preserved); after the owner-authorized assertion-neutral fix batch, the authorized second run re-sealed green at `da66fe9e` (3648 tests / 3614 pass / 0 fail / 34 skipped) — the skip allowance's three ± delta lines copied forward byte-identically from the archived 170 allowance with its `#` provenance header re-pointed to 175 (the file as a whole is not byte-identical), the sealed-evidence listing pair frozen at 1,273 files, then tagged and published.

## [3.26.3] — 2026-12-10 — Release-identity heal for the Phase 171 reason-string clause (v3.26.2→v3.26.3)

- Phase 171 landed with `test/release-identity.test.mjs`'s append-only reason string missing its planned `; v3.26.2 carries the Phase 171 carried-work discharge …` clause (the edit pattern missed; the gate stayed green since it asserts version equality only). Healed via `npm version 3.26.3 --no-git-tag-version` (D-121-5 mechanics), the clause appended in the established append-only shape, and this entry.
- No product bytes changed: `server.js`, `src/`, `export/` and `mcp.js` remain byte-identical to `v3.26.1`.

## [3.26.2] — 2026-12-10 — Phase 171 carried-work discharge: tagging-rule scope, ESLint closure, wiki-debt adjudication, admission evidence walk (zero product bytes)

- `AGENTS.md` — the §Release tagging rule is scoped to code-bearing pushes: the heading and rule 1 now read "code-bearing", the opening paragraph states the `.planning`-only exemption with its boundary (any change outside `.planning/` — docs/, AGENTS.md itself, config — is code-bearing), and rules 2-5 are unchanged.
- `docs/wiki/en/deploy-first-run-accounts.md` and `docs/wiki/fr/deploy-first-run-accounts.md` — each gains a `MAIL_REPLY_TO` bullet mirroring `docs/DEPLOY.md` (valid/configured/unset behaviours + the `test/email-outbox.test.mjs` pointer).
- New `.planning/milestones/v3.27-CLOSURE-RECORD.md` — the terminal record for todo 134 (record-only discharge), PROC-02 (ESLint attestation at exit 0, repair commit `36afd1a6`, zero edits), PROC-03 (all four v3.17 wiki-debt items adjudicated, `switcherTarget` live) and ADM-01 (admission evidence walk; seed `SEED-261119-f3w` discharged `status: implemented (verified v3.27)`).
- `.planning/todos/completed/2026-12-10-deferred-mail-reply-to.md` — todo 134 moved out of the open list.
- No product bytes changed: `server.js`, `src/`, `export/` and `mcp.js` are byte-identical to `v3.26.1`.

## [3.26.1] — 2026-12-10 — Post-release review fixes: HARD-01 pin robustness (IN-01/IN-02 from 170-REVIEW)

- `test/pass-token.test.mjs` — the hardened WEBHOOK_TEST_TOKEN gate-count pin now excludes every comment-line shape (`/*` openers and `*/` closers, not just `//` and `*` middles — IN-01), and the `=== 2` count assertion runs on the coarse `includes` predicate so a future third gate written with a destructured header variable or a wrapped call still trips the pin; the strict single-line `passTokenOk(req.headers[…])` regex drives only the per-site MJ-01 precheck loop (IN-02). Both findings fail-safe; no test case count changed (10/10 pass-token).

## [3.26.0] — 2026-12-10 — v3.26 Fix the Candidates: qualify-instrument review fixes, webhook timing-safe gate, broken-windows closure, integrated qualification re-freeze (phases 168–170)

- Phase 168 — qualify-instrument review fixes: 35 findings triaged and closed (CR-03, WR-11..19, IN-01..13 + 16 carried rows), all landed as review-fix commits; UAT 7/7. Carries v3.25.10 in the release history.
- Phase 169 — webhook `/test` token gate swapped to the shared timing-safe `passTokenOk` helper (SHA-256 both sides + `crypto.timingSafeEqual`), pinned by two `HARD-01:` regression cases (23/23 across the two suites). **Phase 169's `server.js` product change shipped without its own version bump** (Open Question Q3) — the manifest moved from 3.25.10 to 3.26.0 only here, at the milestone close.
- Phase 169 — broken-windows adjudication pass: the 19 open ledger rows went 13 fixed / 6 waived, leaving the broken-windows ledger at 0 open across 20 rows.
- Phase 170 — integrated qualification re-freeze: the skip-allowance copied forward from the archived 167 file reconciles unchanged (`ok: true`, added 2 / removed 1), the gate runs against the final candidate, and the v3.26 milestone closes.

## [3.25.10] — 2026-12-10 — Phase 168: qualify-instrument review fixes (35 findings, two review waves, UAT 7/7)

## [3.25.9] — 2026-12-10 — Post-closure instrument hardening (CR-01, WR-01..05, UTF-16) + windows ledger entry-16 closure (v3.25.8→v3.25.9)

## [3.25.8] — 2026-12-10 — Phase 167: integrated qualification & ledger closure (v3.25.4→v3.25.7)

## [3.25.4] — 2026-12-09 — Release-identity heal for the Phase 165 gap-closure close (v3.25.3→v3.25.4)

- Phase 165 gap closure landed (165-05 sealed-diagnosis Amendment 1 + mechanical re-grade; 165-06 retention fix + single authorized D89R-01 CI re-capture — honest negative, SC1 stays OPEN) with only diagnostics/evidence bytes; no product change.
- v3.25.3 bumped `package.json` alone, breaking the REL-01 four-surface identity gate; healed via `npm version 3.25.4 --no-git-tag-version` (D-121-5 mechanics) + this entry (D-121-4).

## [3.25.0] — 2026-12-08 — Phase 165 D89-01 CI restore readiness: sealed diagnostics rig, watch campaign, carried-open diagnosis (v3.25.0)

### Added

- D89 diagnostics rig (sealed): driver with fixed verb vocabulary, inert-by-gate preload observer, capacity sampler, classifier pinned by 7 fixtures, spawn-free controls, budget declaration (6/6/18/20/6) — zero product bytes touched.
- `ci.yml` dispatch-only `d89-diagnosis` job (+ `slot` input); dispatch-only `d89-proof.yml` 20-slot matrix (observer-free by construction).

### Changed

- Watch campaign: six CI dispatches + six local hunts consumed, no full-grade CI bundle — budget exhausted honestly (SC1 OPEN); D89W-05 captured a degraded instance-seam bundle on the real runner (named case failed, pre_restore, reader legs present-but-null).

### Sealed

- 165-DIAGNOSIS.md: verdict `indistinguishable-with-this-bundle` (seal fbf0c7bd…) — SC2/SC3/SC4 carried OPEN; proof slots 20/20 untouched; reopening trigger intact for the next discriminating bundle.

## [3.24.5] — 2026-12-08 — Release-identity heal for the Phase 163 ship (v3.24.5)

- Phase 163 shipped at tag `v3.24.5` (commit `703f85e1`), then the release bump (commit `560d1225`) set only `package.json` to 3.24.5 — the lockfile, CHANGELOG heading and test pin lagged at 3.24.2, the four-surface split the REL-01/REL-03 assertions exist to catch. Metadata-only sync (lockfile root + packages[""], CHANGELOG first heading, test pin); no product bytes changed.

## [3.24.2] — 2026-12-07 — Phase 161 WAL-02 commit & fresh-reader contract shipped (v3.24.2, v3.24.3)

- Phase 161 shipped at tag `v3.24.2` (commit `a1f3f511`): WAL-02 SQLite tx commit-boundary hardening, harness engine-parameterization, dual-engine proof, WAL-02 retired-with-open-causal-gap (owner-signed).
- Post-phase review fix shipped at tag `v3.24.3` (commit `d4f7b835`): WR-01 double-rollback guard (`rolledBack` flag in `sqliteTx`), re-verified.
- Release-identity heal (this entry): package.json was bumped to 3.24.2 at tag time but the CHANGELOG heading, lockfile and test pin lagged at 3.22.2 — the split the REL-01/REL-03 assertions exist to catch. Metadata-only sync; no product bytes changed.

## [3.22.2] — 2026-12-07 — Phase 160 baseline freeze shipped (v3.24.1)

- Release-identity bookkeeping for the Phase 160 baseline-freeze ship (commit `5ac80a28`, tag `v3.24.1`): the manifest/lockfile bump to 3.22.2 shipped without its CHANGELOG section and with this test still pinning the previous version — the split the REL-01/REL-03 assertions exist to catch. This entry and the test-pin sync complete the four-surface agreement (package.json, package-lock root + packages[""], CHANGELOG first heading, test pin) after the fact; no product bytes changed.

## [3.22.1] — 2026-12-06 — v3.22.1: D-89 evidence-seam repair (post-audit close-out)

- Test-only repair (milestone-audit BLOCKER-1): the restore-instance fork-probe legs threw `TypeError: db.get is not a function` at every real D-89 timeout (raw `node:sqlite` handles passed to wrapper-API callables) — field-proven by the first live capture (CI main run 47635835842, quoted in the v3.22 close-out ledger §6d). The new `asReaderApi` shim makes the timeout-branch probe legs transparent for both callable styles; an induced-timeout smoke against the committed 60s call site proves the evidence bundle now carries the full run row + checkpoint + `journal_mode` on both legs (writer `log:19/checkpointed:19` vs reader `log:0`). The D-89 finding itself remains **diagnosed-and-retained** (four hypotheses unresolved, poll ceiling untouched) — this ships the seam its next capture depends on, never a fix claim.
- Planning close-out: retroactive VERIFICATION.md for phases 148–151 (all six v3.22 phases verification-passed), milestone archive (v3.22-ROADMAP/REQUIREMENTS/AUDIT + phase directories), retrospective, and deferred-item resolution records (four transient CI flakes routed to the next milestone's suite-stabilization chase).

## [3.22.0] — 2026-12-06 — v3.22: wiki UX + flake stabilization + evidence-backed close-out (Phases 148–153)

- Wiki UX: bilingual, accessible search empty state with recovery (WUX-01) and named localized HTTP 404 breadcrumbs with the success corpus unchanged apart from the sanctioned shell attribute (WUX-02); full 66-route public HTML byte-parity evidence.
- Flake stabilization: deterministic harness-owned server readiness and pinned scheduling windows removed the groups-config port-race and backup overlap flake classes; replay/contrast evidence on the named T2 seams.
- Storage (STO-01/STO-02): application-level WAL invisibility was not reproduced — 40 faithful-replay attempts across sequential and concurrency-2 blocks (44 rows including four controls) plus five separate fresh-tree two-process witnesses all showed immediate committed-row visibility with clean rollback negative controls. Verdict: **no adapter change required**; the storage adapter, schema and poll contract are unchanged.
- D-89 pollDb timeout (`89-05 DR route phrase matrix`): **diagnosed with captured evidence on the unchanged storage baseline; all four hypotheses unresolved; red retained + escalated — never declared fixed.** The original CI red and the diagnostic capture/instrumentation added in response are distinct from a natural terminal bundle — no natural terminal bundle was captured; the retained red stays live and the poll-contract ceiling is untouched.
- Close-out gate: the integrated standard suite and an independently gated default-off WAL witness run on the exact versioned release candidate; the intentional `GSD_WAL_TRACE` harness skip (default-off, zero suite cost) is named and reconciled against the historical skip inventory.

## [Unreleased]

## [3.21.5] — 2026-12-05 — CI flake stabilization close-out (Phase 147, patch)

- Test-harness owned-readiness gate: `startServer` now requires the spawned child's own successful listen output before declaring readiness — a foreign responder on the probed port can no longer satisfy a boot. Root cause of the group-mappings PATCH ladder CI flake (wrong-child DB adoption, CI run 47284043410).
- Deterministic backup manual-overlap test: hold/release S3 sink pins the sweep-during-active-run window exactly; refusal-row assertions read through the server's own API surfaces. Root cause: cross-connection SQLite WAL-visibility lag, not a scheduler defect.
- No runtime changes — `server.js`, `db-adapter.mjs`, `export/backup.js` byte-identical; test-only fix surfaces; zero new dependencies.

## [3.21.4] — 2026-12-04 — Phase 146 planning docs (patch)

- No code changes — planning-session release: captured Phase 146 context (`docs(146)`) and state update.

## [3.21.3] — 2026-12-04 — Wiki switcher dedupe + hardening (Phase 145, patch)

- Deduplicated wiki language-switcher target selection through the tested `switcherTarget` helper — 66/66 public HTML responses byte-identical (Phase 145, WIKI-01)
- WR-01 fix: `/wiki/{lang}/constructor` now answers the styled 404 instead of a 200 empty page (own-property page lookup)
- WR-02 fix: the caller-controlled switcher href is now HTML-escaped in `renderPage`

## [3.21.0] — 2026-12-04 — Time-Tracking MCP Tools (Phase 144, milestone v3.20)

- Added: three MCP tools for time data — `log_time` (write, through the shared time-entry policy with keyed refusals), `task_time` (subtree total + visible entry rows + per-subtask totals), `workspace_time_report` (per-project/per-member rollups over a date range, computed by the shared rollup helpers). Tool inventory 61 → 64; docs/MCP.md + EN/FR wiki manuals + README updated. No UI change, no DDL, no new dependencies.

## [3.20.2] — 2026-12-04 — Phase 143 UAT fixes

- Fixed: viewers no longer see the subtask Log-time buttons in the task drawer (server already refused; UI now matches).
- Fixed: project Time-tab export button label now reads "Export xlsx" (was "Export CSV") in all 5 locales.

## [3.20.0] — 2026-12-04 — Time Tracking — Core (Phase 143)

Per-task minute logging on tasks and subtasks, with subtree rollups, a drawer logging UI,
and a project-scoped Time tab with per-project XLSX export (GSD Phase 143, requirements
TT-01..TT-07).

### Added

- **Server-side time entries** (`timeEntries` on the task doc, riding the subtasks
  embedded-array pattern — no migration): create/edit/delete through the revisioned
  workspace PUT funnel. Entries are `{id, memberId, minutes, date, note, created, updated}`;
  only `minutes`/`date`/`note` are client-writable — `memberId` is stamped server-side from
  the authenticated session (mass-assignment safe). Validation: integer minutes 1–1440,
  date today-or-earlier resolved in the **actor's own timezone** (per-member `tz` — the
  workspace-tz model was removed in Phase 44), note ≤ 500 chars; keyed 400s
  (`timeEntryMinutes/Date/Note/Invalid`). Logging is member+; viewers read-only. Logging on
  done tasks is allowed; archived projects refuse (`timeEntryProjectArchived`).
- **Ownership policy (D-01):** members edit/delete only their own entries; admins+ edit or
  delete anyone's. Foreign entries in an otherwise-valid PUT are held byte-identical and
  reported via `refused: [{code: 'timeEntryForbidden', …}]` — never a whole-PUT 403.
- **One shared rollup definition:** `effectiveMinutes(t)` in `src/core/subtree.js` (own
  entries + flat subtask entries — double-counting impossible by construction) and
  `fmtMinutes` in `src/core/i18n.js` ("1h 30m"). Every surface consumes these; aggregates on
  the Time tab sum raw entries once, never rollups-of-rollups.
- **Drawer logging UI (D-03..D-05):** a Log-time pill in the task drawer opening a popover —
  preset buttons (15m/30m/1h/2h via `fmtMinutes`) + custom minutes + date (defaults to
  today in the member's tz) + optional note. Subtask rows get the same affordance. Own
  entries edit by reopening the popover pre-filled (D-17); delete is a two-click staged
  confirm (D-18). The drawer shows the own-entries list plus one "Total incl. subtasks"
  line (D-07).
- **Read surfaces (D-06, D-19, D-20):** the table view gains a subtree-inclusive Time
  column; board cards and list rows show a faint time chip only when minutes > 0, and the
  chip opens the drawer focused on the time section.
- **Project Time tab (D-08..D-09):** entries list + per-member and per-label/status rollups
  - date-range filter, aggregating raw canonical entries.
- **Per-project XLSX export (D-10):** `POST /api/workspaces/:slug/projects/:id/time-export`,
  gated workspace-viewer (redaction parity) → sameOrigin → member+ AND project lead
  (`canManageProject`); English-neutral headers; literal shared-string cells (formula
  injection safe); exports the date-filtered rows exactly as the tab shows them.
- **Activity (D-12, D-13):** log/edit/delete write activity entries
  (`loggedTimeOn`/`editedTimeOn`/`removedTimeOn`, server-generated — client verb claims are
  dropped). No notifications; the daily digest is untouched.
- **i18n (D-21):** the full time-tracking key inventory lands in all five locales
  (en/fr/es/de/nl) in one commit, with a11y labels; frozen data-a contract
  (`timePop timePreset timeDelete timeDeleteCancel timeOpenTask timeRangeClear timeExport`)
  guarded by tree-wide pin suites.

### Upgrade notes

- No migration, no new npm dependencies. The feature is live immediately after deploy;
  entries live inside workspace documents (revisioned PUT semantics unchanged).

## [3.19.0] — 2026-12-03 — browser-only demo published from this repo via GitHub Pages

The demo previously lived in a separate repository (gr8r-studio); it now builds and ships
from this one. New `pages` workflow: on every push to `main`, Vite builds `dist/` with
`--base=/Projects-Studio/` (Pages serves under a subpath) and deploys it to GitHub Pages —
live at <https://jmaillot.github.io/Projects-Studio/>. README demo links point there.
Version bumped to 3.19.0 (tag `v3.19`).

## [3.18.9] — 2026-12-03 — restore-upload pre-body refusals drain the socket (WR-05 parity)

One remaining CI `npm test` failure from v3.18.8: the restore-upload route's pre-body
refusals (429 throttle / 403 no restore role / 400 bad name) answered while the client was
still streaming a multi-MB archive. Node destroys the socket when a response ends with the
body unconsumed, so the client's fetch died with `write EPIPE` before it could read the
error — a CI-only flake locally (socket buffers swallowed the body) and the same dead
connection for any real non-operator client. The route now drains the request body before
those refusals answer, matching the WR-05 posture `readJson`/`uploadBinary` already had.

## [3.18.8] — 2026-12-03 — workspace-logo delete race

One remaining CI `npm test` failure from v3.18.7: "deleting the workspace unlinks its logo
file". The server's D-09 unlink is fire-and-forget (`fs.unlink` + callback), so the delete
response can legitimately beat the file's disappearance on a slow runner; the test asserted
the directory synchronously right after the response. The test now polls (5s cap) for the
empty logos dir — the product behavior was always correct, only the assertion raced.

## [3.18.7] — 2026-12-03 — docs rename committed + DR-route poll headroom

Two CI `npm test` failures from the v3.18.6 run, both diagnosed from the (now-uploadable)
logs: (1) the DEPLOY.md rename edits (`gr8r` → `Projects-Studio`, including the Authentik
mapping name) were uncommitted locally while `test/oidc-docs.test.mjs` pins the exact
string — the committed tree lagged and CI failed the pin; committed now. (2) The 89-05 DR
route tests polled the restore_runs row with a 20s `pollDb` deadline, but the pre-restore
snapshot runs the full export core (wal_checkpoint(truncate) + vacuum into) behind the
reader's busy_timeout — on a slow CI runner under --test-concurrency=2 that stalls past
20s; the three poll deadlines in the file raise to 60s, predicate unchanged.

## [3.18.6] — 2026-12-03 — CI npm test hang: root cause fixed

The `build` job's `npm test` hung forever in CI twice (step in_progress 1h+). The v3.18.5
15-minute cap turned the zombie into a diagnosable failure, and the logs identified it:
`test/backup-smb-client.test.mjs` built its staging dir under the hardcoded parent
`/tmp/opencode/` — a path that exists only on the developer machine. On the CI runner
`fs.mkdtempSync` threw ENOENT instantly, and because the throw happened BEFORE the try
block, the `finally` never closed the in-process mock SMB server; its live listen handle
kept the test-file child's event loop alive, so the node --test runner waited forever.
The staging dir now uses `os.tmpdir()`, and `npm test` carries `--test-timeout=120000`
so any future hung test fails with a name instead of hanging the job.

## [3.18.5] — 2026-12-03 — CI build job timeout

The `build` CI job ran with no `timeout-minutes` — whenever `npm test` hung in the CI
environment (observed twice: the step stayed "in_progress" for 1h+ with no log blob, while
lint/format/build/e2e/docker-publish all reported green) the job zombied forever. The job
now caps at 15 minutes so a hang fails fast and uploads logs. (v3.18.4 shipped the repo-wide
prettier pass + release-identity heal; v3.18.3 the GHCR publish + e2e heal.)

## [3.18.3] — 2026-12-03 — GHCR publish + E2E suite heal

Docker image publishing to GHCR on `v*` tags (`docker-publish` job in CI, semver + latest
tags, public package), plus the e2e suite brought back to green after the 120-01 governance
rework: the operator revoke cycle re-targeted to the members surface (`memberRevokeAsk`
/`memberRevokeConfirm`), backup-console history filters targeted by `data-in` key and the
ws-trigger retry loop removed (the T-86-08 throttle counts refused attempts), the dashboard
strict-mode locator fixed, and a real i18n bug fixed — pending-invite rows on the members
surface rendered the server's English `roleLabel` verbatim. Lockfile root version healed to
match the manifest (REL-02).

## [3.17.0] — 2026-12-02 — Documentation Wiki

4 phases (134–137), 27 plans, 168 commits (`d52342cf..HEAD`), 286 files +32715/−1391. Zero new
npm dependencies, zero DDL, zero pin moves. The product now documents itself: a bilingual
(EN/FR) wiki at `/wiki/*`, written from the running app, served by the app's own server,
illustrated with screenshots annotated from DOM geometry, readable without an account, and
reachable from the sign-in screen, the sidebar and the README.

- **Docs refresh and wiki content (Phase 134)**: all of `docs/` + `README.md` reviewed against
  the current app (v3.15 MCP v2 surface, v3.16 three-mode OIDC operator surface) with a
  recorded disposition per file; README fully rewritten; 31 pages per language under
  `docs/wiki/{en,fr}` with front-matter, EN/FR paired 1:1 and owner-editable without a code
  change.
- **The wiki site (Phase 135)**: a zero-dependency markdown renderer (`src/core/wiki-md.js`)
  and site logic (`src/core/wiki-site.js`) served from `server.js` at `/wiki/*` — design-token
  styling with dark mode, sidebar + breadcrumbs + prev/next, client-side ranked search per
  language, EN/FR switcher following the FR glossary, styled not-found page and ETag
  revalidation. CSP `script-src 'self'`: no inline script anywhere.
- **Screenshots (Phase 136)**: `npm run wiki:screenshots` boots a throwaway seeded instance,
  captures 12 UI-bearing screens at 1440×900 @2x, and bakes red boxes plus numbered badges
  derived from `locator.boundingBox()` — never eyeballed coordinates. The numbered legend
  stays in the markdown caption, so it is translated, searchable and screen-reader
  accessible. Each capture was vision-verified against its legend, with the expected-vs-observed
  record committed.
- **Integration and quality (Phase 137)**: the Help & Resources popover links `/wiki/` (a real
  anchor, so middle-click works) and the README links the corpus; a new route suite boots a
  real server and pins the HTTP contract the renderer suites could not reach; the SSO
  disclosure ruling is now a fence — no page may advertise the OIDC mode in the UI — with a
  negative control proving the probes are alive.

**Public at milestone close (owner decision):** the wiki was gated behind a session, which made
the hosting guide readable only by people who already had an account — backwards, since the
guide is what tells a developer how to get one. The auth gate is removed from `handleWiki`, so
`/wiki/*` (pages, assets, chrome and search index) answers anonymously. This is safe
structurally rather than by policy: `renderPage()` takes no user parameter, so the document
cannot vary by viewer, and the corpus carries no per-user data. Two residual exposures are
accepted and written down in [`135-SECURITY.md`](.planning/milestones/v3.17-phases/135-wiki-site-at-wiki/135-SECURITY.md)
(R-135-01): the deploy/SSO/TOTP pages describe operator architecture, and the corpus is
enumerable without a session. The sign-in card now links the wiki, so the docs are reachable
before access is.

**Fixed at milestone close:** unknown wiki slugs answered **HTTP 200** with a "Page not found"
body — `sendWikiHtml()` hardcoded `writeHead(200)`, so `curl -f` could not detect the miss and
a shared cache could keep serving it. The not-found page now answers a real 404 while every
other composed page keeps the 200 default.

**Corrected by reading it (2026-12-02):** the corpus was then read end to end against
the code — all 31 EN pages, twice — and that is where most of the wrong sentences turned
up. **Seventeen defects**, every one fixed in EN and FR: the quick start told Traefik
operators to set `TRUST_PROXY=false` (which costs them a `Secure` session cookie and
shares one login throttle across the instance) and omitted `MASTER_KEY` entirely; the
deploy page called the repository private when it is public, and presented Traefik as the
only reverse proxy; the backup page gave GFS retention three groups where the code has
four; the PWA page named a manifest file that does not exist; the role table promised a
"Change the plan" permission the product has no field for; the MCP page listed board
columns the board never renders; the Entra diagnostics table was split in half by a
900-character blockquote, and its rotation runbook packed `1) … 2) … 3)` into bullets.
GSD phase numbers ("As of Phase 45") are gone from every page and from the canonical
docs — true, and meaningless to anyone installing the product. The sidebar's section
titles are now bold and foldable (`<details>`, so no script under `script-src 'self'`),
with the section holding the current page open by default.

**Seven more pages illustrated (2026-12-02):** the read-through also found pages that
described a screen and never showed it — navigation, keyboard shortcuts, My Tasks, the
invite dialog, the S3 destination form, the Push settings and the SSO sign-in card. Each
now carries a capture with a numbered legend in both languages, and three of them needed
the capture instance to be configured (S3 credentials, an OIDC registration) or to be
photographed signed out, so `npm run wiki:screenshots` now boots one throwaway instance
per capability a screen declares. Vision review caught three wrong pictures — a box on
half a key chord, a box on one retention input where the sentence names all four counts,
and a "Browser blocked" badge that was the headless browser's own denial rather than the
deployment's state — and each was fixed in the manifest and re-shot, never by nudging a
coordinate.

**Owner rulings respected (WIKI-15):** the OIDC mode disclosure stays in the boot log and the
documentation. The wiki states the rule and never advertises the mode in the UI; a fence with a
negative control enforces it, and the audit records the per-page verdict
([`137-SSO-AUDIT.md`](.planning/milestones/v3.17-phases/137-integration-quality/137-SSO-AUDIT.md)).

Requirements: WIKI-01..16, all discharged. **Full detail:**
[milestones/v3.17-ROADMAP.md](.planning/milestones/v3.17-ROADMAP.md) · requirements archive:
[milestones/v3.17-REQUIREMENTS.md](.planning/milestones/v3.17-REQUIREMENTS.md) · milestone audit:
[v3.17-MILESTONE-AUDIT.md](.planning/v3.17-MILESTONE-AUDIT.md) (passed — 16/16 requirements,
12/12 cross-phase connections wired, 4/4 E2E flows, Nyquist compliant 4/4).

### Fixed

- **Wiki mobile layout was unusable** — the `@media (max-width: 900px)` block in `src/wiki/wiki.css` sat _before_ the `.wiki-sidebar` / `.wiki-main` base rules. Same specificity (0,1,0), so source order let the base rules win: on every phone the sidebar stayed `position: sticky`, `max-height: 100vh`, `overflow-y: auto` with a desktop divider, turning the nav into a viewport-tall scroll trap that painted over the article (text on text). The block now lives at the end of the file with `overflow-y: visible` and `border-right: none` reset explicitly; a regression test pins the order contract.
- **Wiki content links were identifiable by colour alone** — `a { text-decoration: none }` left hue as the only affordance, and with the graphite accent a link measured **1.38:1** against body text in light and **1.20:1** in dark (the default dark accent was 2.14:1). WCAG 1.4.1 asks for 3:1 when colour is the only cue. Content links now underline at rest, scoped to `.wiki-content` so nav, pager and breadcrumb links — identified by position — are untouched.
- **Wiki pages scrolled sideways on phones** — 8 of 62 pages overflowed at 390px (`scrollWidth` up to 928px) because `<pre>` had `overflow-x: auto` while tables and inline code had nothing: the SSO table was 492px wide in a 390px viewport, and the MCP manual carries an 88-character inline command. Tables now render inside a scrolling wrapper and inline code wraps; fenced blocks keep `white-space: pre` and scroll in their own box.
- **The wiki renderer could break out of a class attribute** — the fence info string was the one token interpolated into markup unescaped, so a committed ` ```x><img/src=x/onerror=alert(1)> ` fence produced `<code class="lang-x><img/src=x/onerror=alert(1)>">`. CSP `script-src 'self'` blocked the handler and the construct was only reachable by committing a hostile file to the repository, so it was never remotely exploitable — but it broke the escape-then-tag invariant the renderer claims. The info string is now reduced to `[A-Za-z0-9_+-]`, which covers every fence the corpus uses.
- Wiki mobile ergonomics: search box raised to 16px (iOS Safari zoomed the page on focus at 12.5px), nav links raised to 44px tap targets (were 26px), header respects `safe-area-inset-top` in standalone/PWA, mobile header slimmed to 61px.

### Added

- **Wiki mobile menu** — on phones the sidebar (search + full section nav) collapses behind a burger in the header, so a reader lands on the article instead of scrolling past ~1000px of navigation. Icon-only button, 44×44, morphs to a close glyph; Escape closes and restores focus; picking a page closes it; every navigation starts collapsed (no persisted state). Desktop is untouched (burger hidden, panel always open). Progressive enhancement: the stylesheet gates the collapse on a `wiki-nav-js` class set by `src/wiki/nav.js`, so a browser where the module never runs keeps the always-expanded nav rather than an inert button. Honors both the OS `prefers-reduced-motion` and the app's stored `data-motion` choice.

## [3.16.0] — 2026-12-01 — OIDC Multi-Mode Token Auth — Secret-less by Default

4 phases (130–133), 11 plans, 102 commits (`1b5e831d..d52342cf`), 212 files +10496/−2096. Zero new npm dependencies (node:crypto / node:test only), zero DDL, zero pin moves. Self-hosters get a derived, fail-closed auth mode at boot — secret-less PKCE by default, secret and certificate modes preserved byte-identically — proven end-to-end against a mock IdP and validated against a live Entra tenant at milestone-end UAT.

- **Config resolver (Phase 130)**: boot-derived mode contract (`pkce`/`secret`/`cert`) resolved once and boot-frozen; fail-closed ambiguity matrix (secret+cert, cert-without-key, inline+`_FILE` doubles — all throw with named reasons before `server.listen`); `*_FILE` credential variants (cert/key also tolerate `\n`-escaped inline PEM); secret-mode token POST byte-pinned before any dispatch code changed; boot log names the mode (`oidc: mode=pkce|secret|cert`) and never credential contents.
- **Cert mode (Phase 131)**: PS256 `private_key_jwt` client-assertion builder via node:crypto only — `x5t#S256` = base64url(SHA-256(DER)), exact tenant issuer audience, per-exchange `jti`, exp ≤ 10 min — proven standalone with golden vectors before wiring into the mode-dispatched `exchangeCode`; IdP-side jti-replay rejection row; live-Entra validated (real tenant accepted the assertion).
- **Flow integrity (Phase 132)**: PKCE (S256) is a constant layer in ALL three modes — fresh verifier per attempt, consume-once flow state (hashed-at-rest), TTL expiry, restart-mid-login clean failure, IdP-side code-reuse refusal — full mode-matrix e2e against the bundled mock IdP; single-process in-memory flow state limitation documented (owner ruling kept, multi-instance behavior disposed satisfied-by-documentation).
- **Operator surface (Phase 133)**: DEPLOY.md six-part rework — per-mode Entra setup checklists, all-`OIDC_*` env-var matrix, live-validated AADSTS symptom table (7000215 matched its row in the UAT failure drill; 7000218 real-tenant caveat documented — pkce-only is not guaranteed on every tenant, secret/cert fallback prescribed), zero-downtime secret and cert rotation runbooks (rotation walk validated live); `.env.example` refreshed; SEED-261130 discharged 7/7; permanent grep-gate suite `test/oidc-gates.test.mjs` pins the credential no-leak/no-compare/no-oracle invariants inside `npm test` (review-hardened: occurrence-level compare scan, string-aware sink walker, WR-01/02 tripwires).
- **Failure diagnosis made real (UAT findings shipped)**: token-fetch failures now surface a sanitized AADSTS code (digits + error slug only — `error_description` never read, no-oracle held) in the callback log line, making DEPLOY.md's diagnosis flow actually executable; the mode-aware sign-in UI hint was removed at owner request — mode disclosure lives in the boot log and DEPLOY.md only (`/api/config oidcMode` kept, boot-frozen and tested).

**Full detail:** [milestones/v3.16-ROADMAP.md](.planning/milestones/v3.16-ROADMAP.md) · requirements archive: [milestones/v3.16-REQUIREMENTS.md](.planning/milestones/v3.16-REQUIREMENTS.md) · milestone audit: [v3.16-MILESTONE-AUDIT.md](.planning/v3.16-MILESTONE-AUDIT.md) (passed — 13/13 requirements, integration wired, E2E ×3 modes).

## [3.15.0] — 2026-11-30 — MCP v2 — the Complete Agent Surface

4 phases (126–129), 7 plans, 65 commits. The MCP server went from a task surface (51 tools) to the complete agent surface (**61 tools**) — zero new npm dependencies, zero DDL, zero pin moves (data-a 634 / data-v 95 / data-r 64 / verbs 86), `src/locales/` untouched.

- **Doc surface (Phase 126, 10 tools)**: template list + task/project instantiators through `landInstantiation` (one transaction, one activity entry, `create_project` key derivation replicated exactly); saved views per-user-scoped with blob-verbatim `run_view` + `describe` and `readableProjectIds` redaction (private projects never leak through a saved scope); admin-gated `create_label`/`update_label` with lazy materialization and same-tx rename re-point; `mark_notification_read` (self-scope) + `send_notification` (honest attribution, in-place refresh rule); `get_prefs` read-only.
- **Rich search (Phase 127)**: `search_tasks_advanced` — broad FTS over `task_fts` → per-row visibility intersection (never cached, rank order preserved) → composable filters (status × assignee × labels AND × due window × project) → limit last; both-empty refusal; `search_tasks` untouched; a live-Postgres cell proves the dual-engine leg (accent round-trip, ts_rank ordering).
- **Ops read-only (Phase 128, 5 tools)**: `ctx.caps` capability inheritance recomputed per call (sessions-Map revocation trap fixture-pinned); backup status/history/checksum byte-mirroring the REST gates with the frozen D-19 payload (whitelist by construction — 9 forbidden keys + shape regexes); governance pair (`list_governance_findings`, `list_group_mappings`) behind the **D-128-1 hardened gate** — isInstanceAdmin AND superAccess, deliberately stricter than REST (a documented feature, kill-switch fixture-proven, never to be "fixed" to match REST).
- **Outbound push (Phase 129)**: the GET 405 became a per-session SSE channel riding the SAME authenticate + rate-limit funnel (cross-key and same-bucket-429 fixtures); standard MCP `resources/subscribe` (`resources: {subscribe: true}` capability); post-commit emit hooks on both sides of the no-import wall (`writeDoc` un-wrap + `{handle, emit}` export) feeding one registry; hollow event payloads `{uri, kind, ts}` — nothing to leak by construction; per-delivery visibility filter (one role revocation cuts both the tools AND the stream); fire-and-forget delivery (a transaction never blocks on a slow subscriber), 30-min idle sweep, bounded ring 32, corpse cleanup.

Every phase closed through the full gate: review→fix→verify with zero open human items.

## [3.13.0] — 2026-11-29 — Sweep Fix & Picker Design

2 phases (119–120). Highlights:

- **The sweep throw path is honest now (SF-01/02)**: `runBackupSchedulerPass`'s per-task
  catch no longer swallows a fire that threw. It UPDATEs the task's stale `running` row to
  `failed` (or INSERTs the 8-param row when the throw preceded the writer seam's start emit),
  then fires `handleBackupTaskOutcome` so the operator gets the same failure email as any
  other backup failure. Both steps carry their own try/catch — a history-write or email
  failure degrades to a log line instead of starving the remaining due tasks. Zero
  migration — `failed` was already in the status CHECK on both engines and a label ×5.
- **The D-06 race is dead, not relocated (SF-03/04)**: `backup-scheduler.test.mjs:198` was
  pinned to `skipped_overlap` alone, which only proved the RETURN paths; it now accepts
  `failed` too and asserts that a `failed` row carries its error text. The overlap test
  runs 20/20 green in isolation — the flake was the missing code path, not test timing.
  Consumer safety re-read confirmed no consumer needed a change.
- **Pickers adopt the owner's reference pattern (PK-01/02)**: the team picker, assignee
  picker and governance role picker move from card-style option rows to one bordered
  `.panel` of compact `.pk` rows with a 15px `.selbox` at the far left, identity next,
  muted metadata right, `--surface-2` hover. `.pk` is a standalone primitive rather than
  an `.opt` modifier (the `.opt` cascade would repaint the box and its check — two cascade
  guards pin the check to `--on-accent` in both themes); the box is a decorative
  `aria-hidden` span, the aria state stays on the row.
- **One Instance-Roles tab family (PK-03, owner rulings)**: every tab carries the same
  columns, the same Grant button naming its own role, and the same dialog — the Super
  Admins tab's inline search retired in favour of it, with `super_admin` as a client-side
  mode tag. Governance tables go flush left so each value sits under its own header.
- **A false permission hint fixed**: the demote control claimed "Owner accounts are immune
  to Super Admin revocation" — untrue; the demote route's only guard is the LAST Super
  Admin. The hint now states the real consequence and `err.ownerImmune` was reworded ×5.
- **Inherited v3.5 human-verification debt paid**: `98-VERIFICATION.md` and
  `100-VERIFICATION.md` re-driven against real containers (vsftpd e2e 3/3, dperson/samba
  e2e 5/5, scheduled FTP+SMB mirror with digest-verified sidecars, killed-share fault
  injection, SMB rotation prune, restore from an SMB-only copy). Both reports `passed`.

## [3.12.0] — 2026-11-29 — Test Stability & Polish

1 phase (118). Highlights:

- **Deterministic test waits**: the backup-scheduler D-06 poll became a 60 s
  wall-clock deadline with stage-in-error diagnostics, and the push-server
  log assertion now polls the capture sink — test assertions unchanged.
- **Honest park**: A/B testing + independent reproduction proved the one
  remaining flaky assertion is a server-side swallowed export throw (not a
  wait problem); it stays documented with the exact failing assertion
  recorded, and the server-side fix (failed row on the throw path) is the
  next milestone's backlog item.
- **Polish**: documentation annotations and STATE.md drift closed.

## [3.11.0] — 2026-11-29 — Design-Language Sweep

2 phases (116–117). Highlights:

- **The design-language sweep is complete**: every data list in the SPA now
  renders the perm-t table idiom (or a ratified exemption). This milestone
  closed the last 4 drifts: the projects table min-width, trailing action
  gutters on the overview/home dashboard tables, and the members
  pending-invites cards → perm-t conversion.
- First milestone shipped via the branch workflow (feature branch → owner
  dev-server review → merge).

## [3.10.0] — 2026-11-29 — Housekeeping Debts

2 phases (114–115). Highlights:

- **Test baseline → zero documented failures**: the webhook-routes D-06
  time-bomb fixed (relative NOW fixture) and the french-typography breaches
  cleared (21 keys, mechanical rules) — the suite is fully green (2836 tests,
  0 fail).
- **Lint exit 0**: all 88 accumulated lint errors fixed with zero behavior
  change (diff-audited per hunk).
- **Flake doc honesty**: the known-flake family correctly identifies
  governance.test.mjs as its second member; serialization of the test runner
  re-assessed and parked with measured justification.

## [3.9.0] — 2026-11-29 — Backup & Settings UI Refresh

3 phases (111–113). Highlights:

- **Backup console detailing**: the run-history becomes ONE 8-column superset
  table (honest `—` per row kind, initiator under its own header); min-width
  drift closed to the 880 standard; full 11-point design-checklist sweep.
- **Settings unification**: all 6 data lists (sessions, API keys, projects,
  push devices, tfa factors, members) convert to perm-t tables; preference
  rows keep their srow shape.
- **Housekeeping**: the v3.3-era scheduler/load flake documented as
  known-flake (R-16 — comments cross-referenced, no behavior change);
  STATE.md drift fixed.

## [3.8.0] — 2026-11-29 — Governance UI Refresh

2 phases (109–110). Highlights:

- **Governance tabs unified on the v3.7 table design language**: Super Admin
  roster + candidate cards converted to perm-t tables (D-90 semantics
  untouched), the recent-activity trail becomes a compact Action/Target/By/
  When table, and the Backup/Restore operator tabs gain the Granted column +
  the standard min-width — all three tabs visually consistent.
- **Housekeeping**: 6 bracketed corrections on stale planning anchors
  (annotate-not-rewrite), seeds marked implemented, and the webhook-events
  due.reminder test flake fixed via fixed-now injection (baseline now exactly
  2 documented failures).
- **Post-phase owner change**: the settings audit-trail card removed
  (client surface only; server route + audit_log table untouched).

## [3.7.0] — 2026-11-29 — Mappings UX & Team Mapping

3 phases (106–108). Highlights:

- **Team-level group mappings** (optional, role unchanged): a mapping can
  target a team in addition to the workspace role; group-driven team
  memberships reconcile at SSO sign-in (provenance-keyed sweep, manual rows
  immune); `team-deleted` orphan class; `group_team_granted` audit verb;
  latent manual-teams purge bug fixed.
- **Mapping edit**: PATCH route + staged edit modal — workspace/team/role/
  label editable, GUID immutable, dead rows refuse, `group_mapping_updated`
  same-tx audit.
- **Mappings page restructure**: three tables (Mappings with Team/Users
  added/When, Dead group mappings, Usage Log covering all lifecycle actions
  incl. team verbs, cap-100); workspace-scoped team picker on create.
- **Per-run archive probing**: stat-only per-seam presence check (FTP SIZE,
  S3 HeadObject, SMB CREATE-frame) — three-state badge (present/missing/
  unreachable), zero marker writes.
- **Restore attribution**: run history shows who restored
  (`restore_runs.created_by`, legacy rows `—`).
- **SSO closeout**: one fixed non-interpolated callback logWarn; DEPLOY.md
  email-optional-claim symptom row.

## [3.6.0] — 2026-11-28 — Entra ID Mappings & Restore Sources

5 phases (101–105). Highlights:

- **Entra ID group → workspace mappings UI** (no Graph, no API permissions):
  operators paste a group Object-ID GUID + label; members get the mapped
  workspace role at their next Microsoft sign-in (lazy revocation, highest
  role wins, same-tx audit trail). Dedicated Mappings page replaces the
  governance dead-mappings card; staged delete with honest "next sign-in"
  copy in all 5 locales.
- **Restore-source selection end-to-end**: the previously triplicated
  staged-fetch ladder is extracted into ONE `resolveRestoreSource` helper
  (byte-identity golden-pinned), then extended with an explicit `source`
  param on preview/download/verify + all restore triggers — validated
  against the run's mirror flags (flags ARE the truth), keyed refusals ×5,
  stage vocabulary frozen.
- **Restore drawer source picker**: chips fed by server-derived `sources[]`
  (enabled destinations only, local > s3 > ftp > smb), per-source
  availability probe via a dedicated throttled POST (`restoreprobe|`, never
  on list GETs), honest probe badges, no mid-run source swap, zero probes
  on page load.
- **Honest OIDC linking docs**: DEPLOY.md linking-policy rewritten to lead
  with `OIDC_TRUST_TENANT_EMAIL` (tenant pin substitutes for the
  `email_verified` claim Azure omits; guests excluded) with a symptom→cause
  table; Azure group-membership setup steps completed with the GUID
  copy-path; `.env.example` documents the flag in depth.

## [3.5.0] — 2026-11-27 — Backup Destinations SMB & FTP

5 phases (96–100). Highlights:

- **Two new backup destinations: FTP/FTPS and SMB/CIFS**, hand-rolled on the
  Node standard library (zero new npm dependencies), joining local + S3 in a
  destination registry. Per-task opt-in toggles in the backup editor; env-only
  credential custody frozen at boot (`FTP_*`, `SMB_*` mirroring `S3_*`); a
  partial env set disables the destination with a boot warning.
- **Scheduled runs mirror to every opted-in destination** (upload → size/hash
  verify → flag), with keyed failure statuses and alerts; the local archive
  stays the primary. GFS rotation now also prunes rotated-out remote copies.
- **Restore reads any surviving mirror** — flag is the truth, registry order
  s3 > ftp > smb picks the seam, sha256 re-verified before any byte is
  consumed. Deleting a remote archive out-of-band surfaces on the next restore
  attempt and clears the run's mirror badge (audited).
- **Probes at save** per destination with typed error classes in all 5 UI
  locales; FTPS self-signed acceptance and plain-FTP carry keyed warnings;
  SMB reports guest access as informational.
- **Hand-rolled SMB2.1 client**: MD4 from RFC 1320 vectors, NTLMv2, mandatory
  signing with verify-before-dispatch, serial 60 KB writes, retry envelope —
  proven end-to-end against real samba (SMB2-min happy path, guest mapping,
  SMB3-min keyed refusal) and the owner's Synology NAS.
- **Restore UX honesty**: history leads with the archive filename, restore
  emails name the project, pre-restore snapshots stay local-only.
- **Ops fixes absorbed from owner UAT**: SMB uploads were corrupt by
  construction (path text written instead of bytes) — fixed with a read-back
  sha256 verify at upload time; Run-now now honors per-task destination
  opt-ins.

## [3.2.0] — 2026-11-20 — Entra Group Mapping & Governance Backlog

5 phases (80–84). Highlights:

- **Entra group mapping at SSO login.** Mapped Entra groups grant workspace
  membership and operator rights at sign-in (highest mapped role wins, the group
  re-asserts at each login); lost membership removes only group-derived access —
  owners, last operators and manual grants stay protected, and every group-driven
  delta is audit-logged. Mappings are managed in-app on the /governance page;
  an overage (>~200 groups) is treated as unmapped; dead mappings surface as a
  console warning card.
- **Workspace rename & slug edit.** Operators edit a workspace's name and slug
  from /governance, with dead-mapping warnings; the old slug 404s permanently by
  design (no redirect).
- **Searchable member/team pickers.** Both team-selection surfaces (invite form,
  member editor) become searchable multi-select pickers matching the assignee
  picker's modal and keyboard contract.
- **e2e suite green without waivers.** The 56-02 drift fully repaired; the full
  suite passes with zero `test.skip`/`test.fixme` debt waivers.
- **Mobile follow-ups.** Tasks-table columns-button truncation fixed on phone,
  plus a phone-viewport sweep of dashboard/members/governance.
- **Operator docs.** DEPLOY.md documents Entra group mapping: claim prerequisites,
  overage behavior, dead-mapping runbook, old-slug 404 policy.

## [3.1.0] — 2026-11-20 — Workspace Governance

2 phases (78–79). Highlights:

- **Workspace creation gate.** `WORKSPACE_CREATION=true|false` (unset = false)
  replaces the `ALLOW_SIGNUP` coupling; only instance admins create workspaces,
  and non-operators see an "await access" page that auto-polls.
- **Instance-owner console.** Operator promote/demote with the last-operator
  guard (demoting the final owner is refused).
- **Governance surface.** Operator-scoped all-workspaces listing — archive and
  delete with member reassignment; no shadow workspaces.

## [3.0.0] — 2026-11-19 — Access Control & Hardening

3 phases (75–77). Highlights:

- **Email-domain admission doors.** `ALLOW_SIGNUP_DOMAINS` /
  `ALLOW_INVITE_DOMAINS` exact-domain allowlists (never suffix matching) with
  fail-closed accept-time re-validation, existing-account immunity, and 5-locale
  keyed refusals.
- **OIDC/SSO doors & immunity.** JIT SSO gate, SSO invite reconciliation,
  existing-account immunity contract tests, boot door-matrix log.
- **Maintenance debt.** Lint cleanup, nl/de/es refusal-path locale spot-check,
  review carryover dispositions.

## [2.6.0] — 2026-11-18 — Exports Verification & Subtask Exports

3 phases (69–71), 9 plans. Highlights:

- **Real MS Project round-trip proven.** The MSPDI export re-passed owner UAT round 5
  (18/18 rows exact, 3-level Gantt structure preserved) and the Excel repair-prompt blocker
  was fixed at the drawing-anchor level (drawing rowOff inside the row height), with a guard
  test pinning every Timeline row offset.
- **Subtasks in exports.** Timeline XLSX gains parent-grouped child bars with real-depth
  indent and per-bar status; Board XLSX gains flat dotted-key child cards in status lanes
  (counts = parents + children); the subtask due field now inherits the parent task's due
  in every export channel (a manually-set due still wins).
- **Subtask columns in List view.** Opt-in per-view columns for subtask status, assignees,
  priority (inherited) and due, aligned to the parent column grid.

## [2.5.0] — 2026-11-16 — Template Polish & Import

### Added

- **Template favourites (67-05).** A persistent star on every template row in
  Settings → Templates; favourites lead both "From template…" pickers, and the
  project-create modal gains a Favourites block above the built-in catalogue that
  instantiates on click. The `fav` flag rides the template sanitizer.
- **Template import from a Markdown file (67-06).** Settings → Templates gains an
  **Import .md** control (plus downloadable examples): the pure parser
  (`src/core/template-md.js`) turns front matter (`kind`/`name`/`icon`/`color`/`priority`),
  `##` headings and `+Nd` due offsets into a draft that opens the **ordinary editor** —
  nothing saves until the user reviews and hits Save. `###`/`####` headings nest (2 levels
  for task kind, 3 for project kind; orphan deep headings drop; consecutive `####`s are
  siblings). Two complete examples download client-side, one per kind. Format documented
  in `docs/project-templates.md` §3.
- **Hide the built-in starter projects (67-07).** A workspace-level toggle in
  Settings → Templates (`prefs.hideStarters`) removes the six themed starters from the
  create-project modal; "Blank project" always stays.

### Fixed

- **Subtask tree indentation now adds to each surface's CSS base (65-05).** The shared
  recursive renderer emitted an inline `padding-left` that **replaced** the surface's
  base padding instead of stacking on it: in the list view (`.subrow`, 64px base) a
  depth-1 child rendered 48px **left** of its root parent, and in the drawer (`.subt`,
  6px base) the first indent step was only +10px. The renderer now emits an inline
  `--ind` custom property and every surface computes
  `padding-left: calc(<base> + var(--ind))`. The render e2e now asserts the child's
  real content box sits strictly right of its parent's — the visual assertion that was
  missing and let this ship.

## [2.4.0] — 2026-11-16 — Automation & Productivity

4 phases (63–66), 17 plans. Highlights:

- **Multi-level subtask trees, end to end.** The flat `{ id, parentId, position }`
  storage shape is proven byte-identical through the doc-PUT funnel; legacy docs heal
  lazily; the server rejects cycle/depth-violating restructures wholesale with
  localized `subtaskCycle`/`subtaskDepth` errors. Completion cascades at every level,
  deletion removes whole subtrees, parent progress is a leaf-only rollup. The tree is
  visible everywhere — drawer checklist, list/table subrows, board open-leaf badge
  popover, collapsible timeline bars with date inheritance — through one shared
  recursive renderer.
- **Subtasks everywhere else too.** Titles are searchable on both backends, exports
  walk the tree with per-level keys and true MSPDI OutlineLevel, and the MCP `writeDoc`
  mirror faces the same subtree gate.
- **Task & Project templates.** User-managed templates in Settings (two tabs, task and
  project kinds) stored in the workspace document, with offset-based scheduling
  (absolute due/start offsets anchored to the instantiation day), save-as-template from
  any live task/project, one-click instantiation from the new task/project modals, and
  a server funnel that whitelists, heals and validates every template body on every
  write.
- **Exactly-once webhooks (Microsoft Teams).** Unique dedup-key claim, SSRF-guarded HMAC-signed
  delivery with retry/backoff and a 7-day purge; 8 event types delivered to Microsoft Teams
  incoming webhooks (adaptive card, MessageCard or raw-JSON payload formats — Teams is the only
  supported target), with real AAD mentions; owner-gated hook CRUD with a send-test endpoint.
- **Notification & digest emails** moved to the same claim-then-delivery outbox
  machinery (transport-claim table on SQLite+pg, webhook-identical backoff).
- **Mobile cards completed**: priority/due/estimate/progress render on the ≤900px card
  stack as a pure function of view state, proven by a dedicated 390×844 e2e.

## [2.3.0] — 2026-11-15 — Consolidation & Hardening

3 phases (62–64), 9 plans. Race-free e2e readiness (`/api/health` sole owner), the 9
drifted specs repaired against the lazy-chunk Settings contract, the VIEW-02 popover
flake fixed at both sites (semantic Escape dismissal + arm-before-act waits), and the
honestly usable mobile card stack (zero horizontal overflow at 390×844, proven
red→green) — all under the untouched 500 kB chunk gate. Close: 115/115 e2e, 0 flaky.

## [2.2.0] — 2026-11-14 — Notifications, Search & Delivery

6 phases, 19 plans. Push notifications, full-text search across backends, delivery
passes and the notification center.

## [2.1.0] — 2026-11-11 — Member & Project Experience, Export, Multi-assignee parity

3 phases, 18 plans. Per-team permission levels enforced server-side through the
doc-PUT funnel, invite flows with guest = exactly-one-project invariant, project
exports and multi-assignee parity across every surface.

## [2.0.0] — 2026-11-09 — Project-level Permissions & Invitations

4 phases, 17 plans. Collapsed visibility to boolean-private ∨ access list across
server + MCP mirror, retired every scope writer, and rewrote the suites to the
collapsed model — 1079 pass / 0 fail with canaries unmodified.

## [1.2.0 milestone notes (historical draft)]

The 1.2.0 tag is cut at milestone close; these are the release notes text.

### Added

- **The accent color is now visible.** It previously painted only interaction states (buttons, focus
  rings, selection), so all six accents looked identical at rest. It now also tints the active
  sidebar item, the active tab underline, count badges and unread rows, and Settings → Appearance
  gains a live preview card showing every surface the accent drives. Light and dark palettes both
  adapt; contrast stays on `--on-accent`.
- **Leveled docker logs with `LOG_LEVEL`.** New env variable selecting debug, info (default),
  warn or error. Every log line is stamped with an ISO timestamp and level. At info, docker
  logs show the startup config summary (sessions, sign-ups, SSO, reminders), boot migration
  timing, task lifecycle events (added, renamed, assigned, commented, removed), logins and
  failed logins, sign-ups, 2FA challenges, workspace and membership changes, invites, and the
  reminder/digest pass summaries. HTTP request lines moved to debug. No new dependencies.
- **A full French interface.** Every user-visible interface string is translated: the interface,
  error messages, activity entries, dates, numbers and plurals render per locale, and each
  account's language choice persists across sessions.
- **Browser coverage in both locales.** The Chromium suite runs in English and French.
- **The French sweep.** A 21-route browser sweep visits every product route in French and proves
  no untranslated English string is served, with a coverage assertion so a blank page cannot
  pass, and a build-time static scan fails the build on a new user-visible literal that never
  reached a catalogue.
- **The French catalogue ships in the image.** CI builds the Docker image, boots it, and asserts
  the French catalogue chunk is served with French content.
- **A French server-less demo.** Demo mode without a server renders in French and can switch
  language.
- **Zero runtime dependencies, still.** The app continues to ship with none.

### Changed

- **Due-date reminders now fire at most twice per task per assignee.** Each task gets a
  "Due today" notification on the morning of its due date (09:00, workspace timezone) and,
  where applicable, a "Past due" nudge the next morning — the day-before reminder is removed,
  and the `due_reminder` setting now governs only the due-today reminder. **One-time catch-up
  burst at first deploy:** the next 09:00 pass after the server starts emits one "Due today"
  notification (and one "Past due" where applicable) for every currently-due task whose
  reminder was never sent — this is the boot catch-up mechanism working as designed, not a
  bug. Orphaned day-before ledger rows and legacy inbox rows are left untouched: they are
  inert, and legacy rows fall back to their stored English snippet. No new notification
  types and no digest messaging (planned for the next phase).

- **Recent-search redaction is token-boundary exact (SEARCH-01).** A recent-search term is now
  hidden from a member only when it shares a full token with a hidden project name (after NFC
  normalization and lowercasing on both sides), instead of a raw substring match: "Sara Corp" no
  longer leaks a hidden "Sarah", while "sarah smith" is still redacted. Names are compared
  without diacritic folding ("Café" and "cafe" stay distinct). Residual limitation, accepted:
  matching stays workspace-list-level and full-token based, so per-user free-text search
  remains out of scope — a term sharing any single full token with a hidden name (including a
  shared generic word such as "scope") is still dropped, which can over-redact, and free-text
  search results themselves are out of scope for this change.

## [1.1.1] - 2026-10-22

A patch release found by the v1.1 milestone audit.

### Fixed

- **The workspace no longer stops accepting writes after a role or plan change.** Changing a
  member's role, removing a member and changing the plan all edit the workspace document, so
  they move the document's revision. The server now reports that revision and the browser
  follows it. Before this fix the browser kept the old revision, so every following write was
  rejected with `409`, the session entered conflict mode and the edit was dropped — while the
  interface still announced it as saved.
- **An invite accepted in another session no longer locks the workspace out of writing.**
  Joining a workspace used to edit the document, which moved its revision and left the inviter's
  open session with a stale one. The membership table is now the only thing a join writes, and
  the roster is repaired when the document is read, so a join no longer disturbs anybody's
  pending edit.
- **A restart no longer locks the workspace out of writing.** The boot-time repair of the
  document wrote it back with a revision bump, so a session that was open across the restart
  held a stale revision. A restart is not an edit, and a client cannot be told about it, so the
  repair no longer moves the revision.

### Added

- **Regression coverage for the sequence, not just the endpoint.** The server suite now asserts
  that a role change, a plan change and a member removal report the new revision and that the
  next write is accepted with it, that an invite accepted elsewhere leaves the revision alone
  and still completes the roster, a new client suite pins the adoption, and the Chromium suite
  changes a role in the Members page and joins a workspace from another session, creates a
  project and reloads to prove the server really stored it.

## [1.1.0] - 2026-10-21

The multitenant milestone: a workspace is now a real tenant with its own URL, document and
membership list, isolation is enforced by the server, and the app ships with a real test suite.

### Added

- **Real multi-workspace tenancy.** An account can belong to several workspaces with a role per
  workspace. The sidebar switcher and the command palette list the account's real workspaces,
  and workspace creation follows `ALLOW_SIGNUP`.
- **Workspace URLs.** Every workspace lives at `/w/<slug>`; share, invite and workspace links are
  slug-scoped.
- **Membership lifecycle.** Workspace-scoped invites (including for existing accounts), role
  changes, member removal, self-leave, workspace rename/slug/colour, workspace delete, and a
  pending-invite list with resend and revoke.
- **Server-side private projects.** A private project and every row that references it (tasks,
  subtasks, comments, files, activity, notifications, saved views, project filters) are omitted
  from the document sent to anyone not on its access list.
- **Node test suite.** `npm test` runs tenancy, membership, privacy and migration suites against
  real `server.js` processes with temporary databases. `npm run test:privacy` remains the phase 3
  release gate.
- **Browser UAT.** A Playwright Chromium suite (`npm run e2e`) proves two-tenant isolation and
  private-project invisibility in a browser, and runs in CI.

### Changed

- **The browser demo is single-workspace.** The static/Vite-only demo no longer carries a demo
  workspace array, a switcher or a create-workspace entry; it presents its one local workspace
  honestly.
- **Node 24 everywhere.** `.nvmrc`, `engines.node`, the README and the Docker image all declare
  Node 24.
- **Documentation.** `README.md`, `DEPLOY.md` and `.env.example` describe the shipped behaviour,
  the test commands, the two CI jobs and the complete environment surface, including
  `TRUST_PROXY` and `MAX_BODY_BYTES` (default 8 MiB).

### Security

- Cross-tenant requests answer `404` for both reads and writes; an account never receives another
  workspace's document.
- Private projects are filtered and merged server-side, so a redacted document cannot delete or
  rewrite a project the caller cannot see, and access fields are restored unless the caller may
  change them.
- Sessions are opaque random tokens stored hashed and sent in an httpOnly `SameSite=Lax` cookie;
  passwords are scrypt hashes.
- Migration writes a timestamped backup before any rewrite.

### Upgrade notes

- The first start on 1.1.0 migrates an existing single-workspace database in place and writes
  `DATA_DIR/projects-premultitenant-<timestamp>.db` first. The migration is idempotent: a second boot
  changes nothing and creates no second backup. `DEPLOY.md` documents the rollback (restore that
  backup over `projects.db`, redeploy the previous image).
- Set `TRUST_PROXY=true` behind Traefik (the default) and leave `MAX_BODY_BYTES` at the 8 MiB
  default unless a workspace document grows larger.
- Node 24 is required for `node:sqlite`; upgrade the runtime before deploying.

### Known limits

- Plans (`Free` / `Team` / `Business`) are display-only labels; nothing is billed or limited.
- Invite email is optional: without `SMTP_HOST`, the server still creates copyable invite links.
- File contents are not stored; attachments are names and sizes in the workspace document.
- There is no real-time collaboration: saves carry a revision and a stale write gets `409`.
- Recent searches are workspace-wide rather than per user. A term that names a private project
  is redacted for members who cannot see it, and a non-member cannot erase or rewrite the stored
  history, but every workspace member still shares one list. Per-user storage is planned for the
  next release.
