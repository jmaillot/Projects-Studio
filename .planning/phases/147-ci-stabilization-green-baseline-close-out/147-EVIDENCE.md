# 147 — Close-out evidence (147-04): undisturbed local suite, baseline sync, publication handoff

Phase evidence index — every green claim in Phase 147 traces to one of these artifacts:

| Evidence | Artifact | What it proves |
|---|---|---|
| PATCH ladder root cause | [147-PATCH-EVIDENCE.md](147-PATCH-EVIDENCE.md) | Wrong-child readiness mechanism (red trace); throttle innocent; test-only fix |
| Backup overlap root cause | [147-BACKUP-EVIDENCE.md](147-BACKUP-EVIDENCE.md) | Cross-connection SQLite WAL-visibility lag; deterministic hold/release fix |
| 40-run ×20 proof + lint/format gates | [147-GATES-EVIDENCE.md](147-GATES-EVIDENCE.md) | 20/20 + 20/20 isolated greens, joint run 43/43, lint+prettier exit 0 at `8d077858` |
| Undisturbed close-out suite | this file, §Undisturbed local suite | Full-suite green baseline on the final candidate |

## Undisturbed local suite (D-06)

- **Full code SHA:** `f326fde1faa547926ad5969b0964067ca6ff9b2f` (HEAD at measurement, `docs(147-03): record plan self-check pass`)
- **Date:** 2026-12-05 (run started ~12:36 UTC, duration 529 s)
- **Command:** plain `npm test` (script: `node --test --test-concurrency=2 --test-timeout=120000 test/*.test.mjs`) — unmodified defaults, single undisturbed run, output captured without filtering
- **Pre-run guards:** working tree clean (`git status --porcelain -- . ':!.planning'` empty); phase-start→candidate non-planning diff `git diff --name-only cc6deb054644611755aa437e83e17aecc447af1d HEAD -- ':!.planning'` = exactly the approved allowlist (`test/group-mappings-api.test.mjs`, `test/backup-scheduler.test.mjs`, `test/helpers/server.mjs`, `package.json`, `package-lock.json`, `CHANGELOG.md`, `test/release-identity.test.mjs`) — zero dependency, DDL, or pin changes; `server.js` byte-identical; no instrumentation residue; adequate fixture capacity (6 CPUs, `/tmp` inodes 14% used); no concurrent load jobs.
- **Process exit:** `0`

Verbatim TAP footer:

```
ℹ tests 3371
ℹ suites 17
ℹ pass 3339
ℹ fail 0
ℹ cancelled 0
ℹ skipped 32
ℹ todo 0
ℹ duration_ms 529336.656459
```

**Skip inventory:** 32 skips, identical families to the standing baseline (pg-matrix, S3/FTP/SMB/FTP-live e2e, golden-capture, pg-parity cases) — inventory preserved, nothing reclassified, no new skips, no skips hidden.

**D-10 note:** tfa-multi-factor T2 did not fire in this run (0 fail / 0 cancelled / 0 todo, exit 0) — the owner deferral stands unchanged.

## Baseline comparison (D-07)

| Triple | Prior record | Observed close-out | Verdict |
|---|---|---|---|
| tests / fail / skipped | 3368 / 0 / 32 | **3371 / 0 / 32** | Improved (+3 tests from Phases 145–147 additions: wiki corpus pins, boot-ownership regression); fail and skips preserved |

Both live `Constraints` triples in ROADMAP.md and PROJECT.md synced to 3371 / 0 / 32 with this run as evidence; dated prior context retained (annotate-not-rewrite).

## Publication decision context (Task 2 — blocking-human)

Recorded BEFORE any remote write. Nothing has been pushed or tagged at the time of writing this section.

- **Candidate:** `f326fde1faa547926ad5969b0964067ca6ff9b2f` — the exact SHA measured above; local release candidate version **3.21.5** (staged in 147-03, commit `cad92698`; four-surface version identity verified).
- **Tag:** one new annotated patch tag **`v3.21.5`** pointing at `f326fde1` — confirmed unused locally and on origin as of 147-03; rechecked immediately before handoff.
- **Main update:** every currently unpushed commit from local `main` (Phase 147 wave-1/2/3 work: the two flake fixes, evidence artifacts, release-candidate bump, close-out docs). Fast-forward only — no force, no non-fast-forward path.
- **Local-to-candidate non-planning diff:** empty at publication time (candidate == measured HEAD).
- **Expected remote side effects on approval:** main push triggers CI (`ci.yml`: build incl. lint/format/npm test, e2e, wiki-fence, docker-build with the `/api/health` + French catalogue chunk smoke step "contains the French catalogue marker"); the `v3.21.5` tag push triggers `docker-publish` (GHCR image). Per AGENTS.md rule 5, `gh run list --limit 1` must show docker-publish success.
- **Options:** approve coordinated publication (executor pushes main + tag atomically) / owner publishes the same SHA + tag (executor verifies refs and CI) / hold (local evidence retained, remote CI pending, phase stays open).

Post-approval outcome recorded below when the gate resolves.

## Post-approval publication outcome (Task 3)

_Pending owner approval — nothing published yet._
