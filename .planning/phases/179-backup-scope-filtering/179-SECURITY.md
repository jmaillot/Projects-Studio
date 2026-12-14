---
phase: 179-backup-scope-filtering
reviewed: 2026-12-14T13:50:00Z
auditor: gsd-security-auditor (secure-phase gate)
head_commit: 7b73c759
threats_total: 12
threats_open: 0
verdict: SECURED
asvs_level: 2
block_on: high
sources:
  - 179-01-PLAN.md threat_model (T-179-01..06, T-179-SC)
  - 179-02-PLAN.md threat_model (T-179-07..11, T-179-SC)
  - 179-REVIEW.md / 179-REVIEW-RECHECK.md (CR-01, WR-02..05, IN-08, IN-09)
  - 179-REVIEW-DISPOSITION.md (0/16 open)
---

# Phase 179 — Security Record (secure-phase gate)

## Verdict: SECURED

All 12 declared threats verified against the live tree at `7b73c759` (main). Every
`mitigate` disposition has its mitigation present at the declared location; both
`accept` dispositions carry owner-visible recorded evidence; the validated CR-01
hotfix (`66351604`) is in the tree and adversarially re-verified clean.

## Threat Verification

| Threat ID | Category | Severity | Disposition | Mitigation Location (verified) | Status |
|-----------|----------|----------|-------------|-------------------------------|--------|
| T-179-01 | Information disclosure | high | mitigate | `export/backup.js:148-152` (`tablesForScope`), `:848` (`scopeTables` resolution), `:850` (PASS-1 loop iterates `scopeTables`, not `TABLES` — `grep 'of TABLES'` = 0 hits in file); pins `test/backup-export.test.mjs:187` (workspace tier boundary), `:731`/`:740` (unit pin, reference identity) | mitigated |
| T-179-02 | Elevation of privilege | high | mitigate | Writer tier matches route tier: instance branch returns `TABLES` by reference (identity-pinned `tablesForScope('instance') === backup.TABLES`, `test/backup-export.test.mjs:740`; DR-verbatim pin `:238`); download route instance gate `server.js:13207-13210` (`scope?.kind === 'instance' && !isInstanceAdmin(user)` → 403 `backupDownloadAdminOnly`, checked after role gate, before location resolution) | mitigated |
| T-179-03 | Tampering | medium | mitigate | Fail-closed throw `backup: unknown scope kind ${kind}` at `export/backup.js:151`; resolution inside the existing `try` (`:848`, comment block `:841-847`), catch funnel runs `rmStaging` (`:1205`) and returns `{ ok: false }`; belt-and-braces scope-walk throw retained (`:893`); four refusing inputs pinned (`test/backup-export.test.mjs:731`) | mitigated |
| T-179-04 | Repudiation | medium | mitigate | Header bullet amended in the fix commit (`export/backup.js:13-18`): data tables ship in EVERY archive, operational/credential ONLY in instance scope; retired absolute "ALL 22 ship" sentence absent from the file | mitigated |
| T-179-05 | Repudiation | medium | mitigate | Skip-report re-pinned to manifest-derived truth: `assert.deepEqual(skippedTables, { invites: 2 })` whole-map pin (`test/restore-import.test.mjs:766`), absence assertions on `users`/`instance_roles` in tracer + project-splice sites, `prefixSkipped` compat map (`:633`) | mitigated |
| T-179-06 | Information disclosure | medium | accept | Accepted (immutable archives, sha256-recorded). Owner-visible mitigation verified: `docs/DEPLOY.md:1175-1181`, `docs/wiki/en/deploy-backups-restore.md:135-141`, `docs/wiki/fr/deploy-backups-restore.md:141-147` — pre-change scoped archives explicitly called credential-bearing, sharing/mirroring framed as a deliberate disclosure decision. Recorded in 179-01-SUMMARY "Next Phase Readiness" | recorded (accepted) |
| T-179-07 | Information disclosure | high | mitigate | Canonical paragraph verified in all three files (locations above), including the honest immutable/credential-bearing claim; WR-03 correction landed ("minted by the current release carries no credential or session **table**" — scoped quantifier, EN `:135-137`, FR `:141-143`) | mitigated |
| T-179-08 | Tampering | medium | mitigate | Pre-fix-shape compatibility case `SEC-01: a pre-fix workspace archive (22-table manifest) still imports as-new…` (`test/restore-import.test.mjs:499`): real 22-table fixture, fixture self-check before import, `prefixSkipped.users === 2` / `instance_roles === 1` reported-not-inserted (`:633`); `export/restore.js` zero phase hunks (reader tolerance exercised, not branched) | mitigated |
| T-179-09 | Repudiation | medium | mitigate | Docs edited canonical-first (DEPLOY.md §9 → EN → FR), provenance comments untouched; wiki gate measured 111/111/0 (179-02-SUMMARY); six language-neutral tokens present in all three files (verified live) | mitigated |
| T-179-10 | Tampering | medium | mitigate | SC4 replay recorded in `179-02-SUMMARY.md` § "Success criterion 4": pre-fix exit 1 with three named red pins, post-fix 21/21/0, `export/backup.js` restored byte-identically; explicitly not a CI step; tree clean at gate time (verified `git status` empty) | mitigated |
| T-179-11 | Repudiation | low | mitigate | `CHANGELOG.md` clean in the working tree (verified); paste-ready `3.29.0` bullet recorded verbatim in `179-02-SUMMARY.md` § "Milestone close"; `test/release-identity.test.mjs` first-heading rule remains the mechanical pin | mitigated |
| T-179-SC | Tampering (supply chain) | high | accept | Accepted — zero new dependencies: `git log bdfc4ba5..HEAD -- package.json` is empty (verified); helper uses only module-local scope; no package-manager install in either plan | recorded (accepted) |

## Review Findings Cross-Check (179-REVIEW.md, disposition 0/16 open)

| Finding | Severity | Disposition | Evidence in Tree (verified) |
|---------|----------|-------------|------------------------------|
| CR-01 — workspace-scope overwrite: no live-membership gate, uncapped roster roles | high (validated) | fixed `66351604` | Commit in main history. `server.js` overwrite route: membership check hoisted out of `if (projectScope)` into an unconditional block before lock claim (refuse `restoreNoWorkspace` keyed + audited); `roleCeiling` resolved from the operator's live membership and passed into the unit. `export/restore.js:2231` ceiling enforcement: roster roles outranking the operator downgraded to their rank and counted (`membershipsDowngraded`), operator re-grant honors the ceiling. Adversarially re-verified clean by 179-REVIEW-RECHECK.md — no reachable bypass |
| WR-02 — legacy `?taskId=` history leaks instance-run metadata | warning | fixed | `legacyVisibleRows` filter (`server.js:12113-12125`): non-instance-admins get instance-scope rows dropped, never errored |
| WR-04 — `?all=1` + stat/preview instance-tier metadata gap | warning | fixed | `?all=1`: `if (scope.kind === 'instance') return isInstanceAdmin(user)` (`server.js:12038`); `restore/stat` 403 `backupDownloadAdminOnly` (`server.js:11755-11757`); `restore/preview` 403 (`server.js:13028-13031`) |
| WR-05 — `restore/backups` lists instance rows' filename/sha256 to restore_operator | warning | fixed | `scope` added to the select and instance rows dropped for non-admins (`server.js:12280-12295`, WR-05 comment block verified) |
| WR-03 — docs self-contradiction on credential material | warning | fixed | Scoped quantifier in all three files (see T-179-07) |
| WR-01 / IN-01..07 / IN-10 | warning/info | fixed | Per 179-REVIEW-DISPOSITION.md — all `fixed`, 0 open |
| IN-08 — reader tolerance contract | info | skipped (decision) | **Recorded, deliberately kept** — user decision 2026-12-14: the SEC-01 boundary is writer-side; the reader tolerates operational tables in scoped archives (never inserts them). Must be described honestly as writer-side, not as a reader refusal. Baked into docs + this record |
| IN-09 — staging swept only at boot | info | skipped (residue) | **Recorded, accepted residue** — `restore-staging/` / `restore-swap-*` swept at boot only (`server.js:16130`); not route-reachable (download streams from run-row truth, no directory listing); becomes exposure only if `DATA_DIR` is served/backed up/shared |

## Unregistered Flags

- No `## Threat Flags` section in either plan summary (no executor-declared new attack surface).
- CR-01 was unregistered attack surface surfaced by the adversarial code review (not by the
  executor's flags); it is remediated at `66351604` and re-verified clean — noted here for
  the record, not as an open flag.

## Counting Notes

- `threats_total: 12` counts T-179-01..11 plus T-179-SC (the SC id appears in both plan
  registers describing the same zero-dependency constraint; counted once).
- IN-08 and IN-09 are review findings with recorded `skipped` dispositions (deliberate
  contract decision / accepted residue) — they are **not** counted as open threats.
- `threats_open: 0` — no `mitigate` threat is missing its mitigation; both `accept`
  threats carry owner-visible recorded evidence.

**threats_open: 0**
