---
phase: 115-lint-exit-zero
verified: 2026-11-28T21:55:00Z
status: passed
score: 5/5 must-haves verified
covered_files:
  - .planning/phases/115-lint-exit-zero/115-01-PLAN.md
  - .planning/phases/115-lint-exit-zero/115-01-SUMMARY.md
  - export/backup.js
  - export/ftp.js
  - export/restore.js
  - export/s3.js
  - export/smb.js
  - server.js
  - src/actions/actions.js
  - src/pages/backup.js
  - src/pages/mappings.js
  - src/pages/settings.js
  - test/backup-ftp-wiring.test.mjs
  - test/backup-smb-wiring.test.mjs
  - test/governance-console.test.mjs
  - test/client-surfaces.test.mjs
  - test/backup-history-client.test.mjs
  - test/helpers/smb-mock.mjs
  - test/helpers/mock-smb-server.mjs
covered_digest: "v2:sha256:810bc325142b803ee2ccdddd8139af8e89db52b6926fadbbf749ee8ec387157e"
behavior_unverified: 0
overrides_applied: 0
re_verification:
  previous_status: none
  previous_score: n/a
  gaps_closed: []
  gaps_remaining: []
  regressions: []
---

# Phase 115: Lint Exit 0 Verification Report

**Phase Goal:** The linter runs clean repo-wide (R-19) — all 88 census errors fixed, lint exit 0, zero behavior change, pins unchanged.
**Verified:** 2026-11-28T21:55:00Z
**Status:** passed

## Goal Achievement

### Observable Truths

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| 1 | `npx eslint .` exits 0, all 88 census errors gone | ✓ VERIFIED | Ran `npx eslint .` myself: **exit 0**. No eslint config / package.json / package-lock touched in range (`git diff --name-only b14a76da..6b8b7532` — zero lint-config hits), so the errors are gone via fixes, not config change. 10 census entries spot-checked in the diff: backup.js:228 mtime, backup.js:317 sha256File deleted, backup.js:463 catch, ftp.js:473 pipeErr, ftp.js:608 catch, restore.js:973 startedAt, restore.js:1544 dirs param + 9 call-site args, restore.js:2183 `verification`, s3.js:66 escape, smb.js:262 `off +=` — all genuinely changed. |
| 2 | Zero behavior change — only allowed diff classes (a)–(f) | ✓ VERIFIED | 15+ hunks read across all 3 commits, all 6 classes represented: (a) unused imports/bindings (server.js unsubscribeUrl/restoreStagingDir/clearMirrorFlag, settings.js resolveTz, mappings.js ns, backup.js fsize/tzPreselect, actions.js 4 bindings), (b) catch-body emptying (server.js scope ×5 + liveProject, `catch { /* scope stays null */ }` — try blocks kept), (c) dead assignments (smb.js off, restore.js twins), (d) `{n}` quantifiers (visual diff: counts preserved 4→{4}, 2→{2}, 6→{6}, 8→{8} in every compared pair), (e) s3.js:66 `\/` removal, (f) the 3 need-a-look deletions. No behavioral lines found. |
| 3 | The 3 need-a-look items verified before deletion | ✓ VERIFIED | Independent grep at HEAD: (1) `repairFromSnapshot` now 3 params (restore.js:1542), all 9 call sites (1714/1764/2163/2241/2286/2878/2961/3009) pass exactly 3 args; (2) `sha256File` exists only in restore.js (live copy); crypto/fs imports kept in backup.js (still used); (3) `SMB2_HDR_FLAGS_REPLY` gone from smb.js. Grep evidence also present in commit aa65f634 message. |
| 4 | Full suite 2836 / 0 fails; pins unchanged | ✓ VERIFIED | Ran `npm test` myself: **2836 tests / 2805 pass / 0 fail / 31 skipped** — baseline exact. Pins data-a 635 / data-v 94 / data-r 64 / verbs 86 asserted inside the green run (i18n-shell.test.mjs:332 et al.). Zero new deps (package.json/package-lock untouched in range, grep-verified). |
| 5 | Pin fallout honest — D-12 annotations + genuinely lint-dead removed code | ✓ VERIFIED | client-surfaces.test.mjs:243 pin now tolerant `/(?:\w+ \|\(\) )?=> \{/` matching the paramless `runNowCard`; backup-history-client.test.mjs:71 + :422 carry `v3.10 (115-01, D-12 same-commit annotation)` comments. Removed code proven lint-dead: grep of src/ shows `backupFinishedArrived`/`backupPrevStage`/`backupPrevRunId`/`backupNowRunId` gone from source (only the pin comments reference them); backup.js's dead `tzPreselect` import removed while the legitimate tzPreselect users (settings.js, actions.js, lib/timezones.js) untouched. |

**Score:** 5/5 truths verified (0 present-behavior-unverified)

### Required Artifacts

| Artifact | Expected | Status | Details |
|----------|----------|--------|---------|
| `npx eslint .` clean run | exit 0 standing proof | ✓ VERIFIED | exit 0 confirmed |
| Diff audit table in SUMMARY | classes a–f only | ✓ VERIFIED | Independently re-sampled; matches |

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
|----------|---------|--------|--------|
| Lint exit 0 | `npx eslint .` | exit 0 | ✓ PASS |
| Full suite | `npm test` | 2836/2805/0/31 | ✓ PASS |
| Pin 635 | inside suite (i18n-shell:332) | passed | ✓ PASS |
| Quantified regexes still match source | ftp/smb-wiring + governance-console tests inside suite | passed (the scrapes run against real source at HEAD) | ✓ PASS |

### Deviation Review (4 items — all reasonable)

1. **Pin fallout D-12** — two source-scrape pins asserted the now-dead code; updated same-commit with v3.10 annotations. Pins rewritten as tolerant/absence forms, not deleted. ✓ Reasonable, matches the D-12 rule.
2. **Cascade orphans** (backupPrevRunId/backupNowRunId) — orphaned by the census-anchored `backupFinishedArrived` removal; verified zero readers at HEAD; same class (a). ✓
3. **Census drift** (`ns` in mappings.js not annotations.js) — plan explicitly pre-authorized re-deriving from live eslint output. ✓
4. **void _x precedent** (server.js:3148) — rest-omit destructure can't be deleted; `void _wsId; void _logoUrl;` mirrors the pre-existing house pattern at server.js:10640 (`void _internal`). Zero behavior change. ✓

### Notes

- Verifier's own suite run 1 saw 1 transient failure (test/push-server.test.mjs:380 "non-sweep failures are logged" — log-capture race, not a code path touched by this phase); run 2 (recorded above) was 0 fail. Inside the [0, ≤1 transient] gate; matches the known transient posture.
- `gsd_run query verification.fingerprint` was unavailable in this environment; covered_digest computed manually as sha256 over sorted per-file `path:hash16` lines of the covered_files list.
- Human verification: none required — no behavior-dependent truths (all fixes are dead-code removals; suite + lint provide behavioral proof).

---

_Verified: 2026-11-28T21:55:00Z_
_Verifier: the agent (gsd-verifier)_
