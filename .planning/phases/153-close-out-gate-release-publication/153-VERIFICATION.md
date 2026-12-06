---
phase: 153-close-out-gate-release-publication
verified: 2026-12-06T10:35:05Z
status: passed
score: 10/10 must-haves verified (1 via recorded owner-adjudicated override — see overrides)
covered_files:
  - .planning/phases/153-close-out-gate-release-publication/153-01-PLAN.md
  - .planning/phases/153-close-out-gate-release-publication/153-01-SUMMARY.md
  - .planning/phases/153-close-out-gate-release-publication/153-02-PLAN.md
  - .planning/phases/153-close-out-gate-release-publication/153-02-SUMMARY.md
  - .planning/phases/153-close-out-gate-release-publication/153-03-PLAN.md
  - .planning/phases/153-close-out-gate-release-publication/153-03-SUMMARY.md
  - CHANGELOG.md
  - package-lock.json
  - package.json
  - test/release-identity.test.mjs
covered_digest: "v2:sha256:f820fa1b90c4a43b49c2c642f78365e5127e2bf294a610681896a77434038e2d"
behavior_unverified: 0
overrides_applied: 1
overrides:
  - must_have: "Both original push runs independently pass with all required jobs and Docker smoke checks; immutable digest evidence proves image publication, regardless of version alias availability."
    reason: "Main-push run 47635835842 first attempt is red with exactly one failure — the retained D-89 site (89-05 DR route phrase matrix, pollDb timeout under CI runner load), live-verified as the only failed step. The phase's own D-07/D-08 protocol held closure, preserved first-attempt evidence (no rerun/retag/force/cleanup), escalated to the owner, and the owner resolved the blocking-human checkpoint verbatim 'Accept & close out' (153-EVIDENCE.md §7, 2026-12-06) — accepting the recurrence as environment-class evidence supporting the RETAINED disposition. Publication stands on the tag-run 47635835715 (live-verified fully green first attempt incl. docker-publish + French catalogue smoke) plus immutable digest/OCI provenance (live-verified). The finding is documented as retained in CHANGELOG/PROJECT/STATE — never relabeled fixed. ROADMAP SC-4's contract ('exact-SHA CI green and any unresolved findings documented as retained') is satisfied."
    accepted_by: "@jmaillot (owner — recorded blocking-human checkpoint resolution, 153-EVIDENCE.md §7)"
    accepted_at: "2026-12-06T10:15:00Z"
---

# Phase 153: Close-Out Gate & Release Publication — Verification Report

**Phase Goal:** The milestone closes on integrated release evidence — the combined tree holds-or-improves the baseline under normal concurrency, the wiki fences hold, and the release is published through the checkpointed publication protocol.
**Verified:** 2026-12-06T10:35:05Z
**Status:** passed
**Re-verification:** No — initial verification

## Goal Achievement

### ROADMAP Success Criteria (the contract)

| SC | Criterion | Status | Live evidence |
|----|-----------|--------|---------------|
| SC-1 | Full standard suite ≥3371 tests / ≥3339 passes / 0 fail / ≤32 skips + named intentional WAL skip, no silent skip-identity changes, exit 0 | ✓ VERIFIED | Ledger §1: single undisturbed qualifying run at frozen candidate `feefd23b` → **3384/3351/0/0/0/33, exit 0** (529 s). Skip multiset reconciled: baseline 32 identities from CI run 47521561058 (live-verified: headSha `f326fde1` = peeled v3.21.5, headBranch v3.21.5, success) + exactly one added named skip (`WAL visibility trace … GSD_WAL_TRACE` default-off), zero removals/renames; both extraction counts footer-reconciled (32/32, 33/33). Independent corroboration at the exact SHA: CI main-run footer **3384 tests / 33 skipped** (live via gh). D-01 amendment present in ROADMAP (`GSD_WAL_TRACE` grep = 1, "named intentional skips" wording live-verified). WAL harness confirmed skipped-by-default/env-gated in `test/wal-visibility-trace.test.mjs`. Suite NOT re-run by the verifier: D-07 designates the single undisturbed run as the measurement — a rerun cannot substitute for it and would be a second sample, not better evidence. |
| SC-2 | Wiki byte-parity fence: 64/64 successful bodies byte-identical + Playwright wiki fence green 10× retries=0 on the combined tree | ✓ VERIFIED | Ledger §3: 66 real routes (64×200 + 2×404, manifests deepEqual, `redirect: manual`), **66/66 normalized bodies byte-equal, attributeDeltas: 66, audited404Deltas: 2, mismatches: []** after reversing exactly the sanctioned Phase 148 carve-out (` aria-live="polite"` shell attribute + the two named 404 crumb/slug deltas — exact fragments tabulated §3c, per-route raw SHA-256 both sides §3d, render-gate source embedded verbatim §3f with SHA-256). §3e: fresh detached candidate build + default `npm run e2e:wiki` → **80/80, banner `mode=gate --repeat-each=10 --retries=0 --workers=1`**, exit 0. Live corroboration: `e2e/run-wiki.mjs:101` hardcodes exactly those gate flags; `e2e/wiki.spec.mjs` has exactly 8 cases (8×10=80); **wiki-fence job green in BOTH CI runs at the exact SHA** (live via gh). First-compare FAIL (comparator bug) documented with first result preserved, immutable baseline, honest re-run — recorded, not masked (§3c). |
| SC-3 | Lint/format/i18n/doc-contract green; zero new runtime deps, zero DDL, zero pin moves audited | ✓ VERIFIED | **Re-run live by the verifier at HEAD (product bytes proven byte-identical to candidate):** `npm run lint` exit 0 · `npm run format:check` exit 0 ("All matched files use Prettier code style!") · `npm run i18n:scan` exit 0 (0 literals/0 pending/0 unlisted/0 stale/0 unresolved/0 placeholder-mismatch/0 dead) · doc contracts `release-identity + wiki-validation-137 + oidc-docs` **30/30 pass, exit 0**. Dependency audit **re-run live**: anchor `f326fde1` vs candidate `feefd23b` — all four manifest dependency maps + full version-exempt lock deep-equal ("dependency maps and version-exempt lock match"); `test/dependencies.test.mjs`, `test/i18n-toast.test.mjs`, `test/i18n-core-features.test.mjs` byte-identical to anchor (live `git diff --exit-code`). Pins live-confirmed at HEAD: **data-a 634 / data-v 96 / data-r 64 / verbs 86** (i18n-shell:355-357, i18n-toast:303-305, i18n-core-features:171). Ledger §4c: phase-entry→candidate non-planning diff = exactly the four-file release bump set; §4d: 17-file milestone path list contains zero adapter/SQL/migration/schema/storage paths (zero DDL). Corroborated by 153-REVIEW (clean, full-span lock byte-diff = 2 version lines only). |
| SC-4 | Release versioned, tagged and published (GHCR) via the blocking-human publication checkpoint, exact-SHA CI green, unresolved findings documented as retained — never relabeled fixed | ✓ VERIFIED | All live-verified: `package.json` = **3.22.0** (release-identity test 2/2 pass); remote `main` = `feefd23bc89e2b1f714a3b557de7074cfdb407f3`; `v3.22` annotated (local type `tag`, object `4ae56f19…`), **peeled == candidate**, remote refs equal via `git ls-remote`. **Tag run 47635835715: attempt 1, success, headSha == candidate, all 5 jobs green incl. docker-publish** (live gh). Main run 47635835842: attempt 1, failure confined to `build`/`Run npm test` (only failed step, live gh) — the retained D-89 site under CI load; e2e/wiki-fence/docker-build green, docker-publish skipped by design. Third run at SHA is the `pages` workflow — **no ci.yml rerun masking** (live gh). GHCR live: registry digest **`sha256:4b1e1a45…` exact match** (OCI index, size 856); runnable linux/amd64 config `org.opencontainers.image.revision` == **candidate**; `latest` resolves to the same index digest (embedded platform manifest `sha256:2b4e4cbc…` matches ledger §6e). Blocking-human checkpoint recorded: approval bundle §5a–§5h (verbatim `approve feefd23b… v3.22`), pre-push recheck §6a, one atomic push §6b (09:57:22Z exit 0), hold §6f, owner adjudication §7 (verbatim `Accept & close out`). CHANGELOG carries the D-10 wording verbatim ("red retained + escalated — never declared fixed"); "never relabeled fixed" present in CHANGELOG/PROJECT/STATE/ledger; zero "D-89 fixed/resolved" claims. AGENTS.md tagging rules honored (tag on the pushed commit, version in sync, docker-publish confirmed green). |

### Observable Truths (merged PLAN frontmatter must_haves — 3 plans, 10 truths)

| # | Truth (source plan) | Status | Evidence |
|---|---------------------|--------|----------|
| 1 | Single committed 3.22.0 candidate with synchronized release identity passes the undisturbed standard suite with the named default-off WAL skip reconciled (01) | ✓ VERIFIED | Candidate `feefd23b` is one commit (4-file bump set); identity sync live-proven (release-identity 2/2 at HEAD, product tree == candidate); ledger §1 suite footer 3384/3351/0/33 exit 0; §1 skip reconciliation exactly one named added skip. |
| 2 | Real T2/T2b, D-89 and storage-regression outcomes evidenced on that SHA; quiet D-89 remains diagnosed-and-retained (01) | ✓ VERIFIED | Ledger §1 named-case table read from the run log (not the footer): T2 replay ✔, T2b contrast ✔ (FLK-01), `89-05 DR route phrase matrix` ✔ quiet in this run, backup/restore/export families ✔, zero `✖` in the whole log; watch-seam recurrence check: zero. D-89 retention preserved in CHANGELOG/PROJECT/STATE (live grep). |
| 3 | Five separate fresh-reader WAL controls pass on the same candidate without mutating the historical trace or changing the default suite (01) | ✓ VERIFIED | Ledger §2: exact Phase-152 gated command once at candidate, strict independent JSONL validation **5/5** (writer-confirm 1, fresh-reader 1 in WAL, rollback control 0, held 0→1 after tx end, post-hoc checkpoint only), timing order asserted on all five runs. **Live re-verified:** historical trace `wal-trace-runs.jsonl` = 24 rows + `wal-trace-runs-concurrency2.jsonl` = 20 rows, `git diff --exit-code feefd23b --` both → clean (TRACE-INTACT-OK). Default suite unchanged: WAL test remains env-gated skipped-by-default (live grep). |
| 4 | Measured SHA returns 64 HTTP 200 + two HTTP 404 wiki pages, no differences beyond 66 exact shell-attribute insertions and two audited 404 changes (02) | ✓ VERIFIED | Ledger §3b/§3c/§3d: 66 routes, exact statuses both trees, byte-splice-only normalization with two-sided occurrence counts, `mismatches: []`, per-route raw hashes both sides, exact 404 fragments tabulated. SC-2 row above. |
| 5 | Staged wiki browser fence runs 10× with no retries; all explicit hygiene and docs gates pass on the same SHA (02) | ✓ VERIFIED | Ledger §3e (80/80, exact gate banner) + §4a (lint/format/i18n/doc-contracts 30/30). Hygiene independently **re-run live** by the verifier (all green — SC-3 row); gate flags live-confirmed in `e2e/run-wiki.mjs:101`; wiki-fence CI job green in both runs at the exact SHA. |
| 6 | Phase-entry diff contains only the release bump set outside planning; dependency, DDL, storage and invariant pin audits green (02) | ✓ VERIFIED | Ledger §4c (exactly 4 files, version-only hunks outside CHANGELOG) + §4d (17-file milestone list, zero storage/DDL paths, pins 634/96/64/86). Dependency-map + version-exempt-lock audit and invariant-test byte-equality **re-run live** → match. REVIEW independently confirms the full-span diff. |
| 7 | Only explicit owner approval of the measured SHA and v3.22 authorizes a single atomic main/tag push (03) | ✓ VERIFIED | Ledger §5h: decision scoped to exactly the displayed SHA/ref/range, verbatim owner authorization `approve feefd23b… v3.22` recorded BEFORE any push; §6a pre-push recheck confirmed every approval-scope assumption unchanged (remote main `b96da02d` strict ancestor, tag absent local+remote exit 2); §6b exactly one `git push --atomic` at 09:57:22Z exit 0. Remote state today (live): main == candidate, no later product commit pushed. |
| 8 | Pushed main, peeled annotated v3.22, both first-attempt CI headShas and published GHCR OCI revision equal the one measured SHA (03) | ✓ VERIFIED (live) | Full equality chain re-proven live this verification: `git ls-remote` main `feefd23b…`, tag object `4ae56f19…` (annotated), peeled `feefd23b…`; `gh run view` both runs attempt 1 headSha == `feefd23b…`; `docker buildx imagetools inspect` OCI revision label == `feefd23b…` on the runnable config; digest `sha256:4b1e1a45…` registry-exact. |
| 9 | Both original push runs independently pass with all required jobs and Docker smoke checks; immutable digest evidence proves image publication (03) | ✓ PASSED (override) | **Literal expectation not met on the main run — deviation openly adjudicated, not absorbed.** Tag run: fully green first attempt (all 5 jobs, French catalogue smoke marker — live gh + ledger §6c). Main run: first-attempt FAILURE, single failed step `Run npm test` (live gh), the retained D-89 site under CI runner load (verbatim error + footer preserved §6d; no rerun substituted). Closure was HELD per D-07/D-08 (§6f), escalated, and the owner resolved the blocking-human checkpoint verbatim `Accept & close out` (§7) — recorded as environment-class evidence supporting the retained disposition. Digest/OCI publication proof complete and live-verified. See `overrides` in frontmatter; the retained finding is documented as retained everywhere (never relabeled fixed). |
| 10 | Local close-out records the measured baseline and carried findings without claiming a fix; milestone audit follows verified publication (03) | ✓ VERIFIED | **Live-verified:** PROJECT.md shipped record (tag→SHA, digest, baseline **3384/3351/0/33** with D-01 named-skip rule, D-89 retained + environment-class recurrence, STO-02 no-change, single ledger linked); STATE.md `status: closed_accepted`, baseline synced, CI recurrence documented as non-baseline, pins corrected data-v 95→96 (candidate-read authoritative — confirmed against live test bytes), `isolated-result-unknown` carried (4× in ledger), audit handoff released for `/gsd-audit-milestone v3.22` (D-14 — post-publication, signs its own outcome). ROADMAP left orchestrator-owned (deviation documented in SUMMARY 03; `GSD_WAL_TRACE` rule verified present read-only). Zero fix claims (live grep). |

**Score:** 10/10 truths verified (0 present, behavior-unverified; 1 via recorded owner-adjudicated override, surfaced in frontmatter)

### Required Artifacts

| Artifact | Expected | Status | Details |
|----------|----------|--------|---------|
| `test/release-identity.test.mjs` | Synchronized 3.22.0 release identity assertion | ✓ VERIFIED | Live run: 2/2 pass, exit 0. Pin `3.22.0` == package.json; relational lock/CHANGELOG assertions track the pin (REVIEW §1). |
| `CHANGELOG.md` | One consolidated versioned release entry with honest D-89 and storage dispositions | ✓ VERIFIED | Single `## [3.22.0] — 2026-12-06` entry (waves A + collapse + close-out); D-10 wording verbatim; STO-02 "no adapter change required"; `[Unreleased]` + all older entries preserved; no transient watches in product copy; zero artifact links. |
| `package.json` / `package-lock.json` | Version bump set | ✓ VERIFIED | 3.22.0 live; lock diff across the entire release span = exactly the two root version fields (REVIEW §2 byte-diff + verifier's live version-exempt deep-equal re-run). |
| `.planning/phases/153-…/153-EVIDENCE.md` | Single serial gate ledger §0–§8 | ✓ VERIFIED | Present, 68 KB, complete ordered ledger: §0 coordinates, §1 suite+skips, §2 WAL witness, §3 wiki parity+fence (incl. per-route hashes + verbatim gate source), §4 hygiene+invariants, §5 approval bundle, §6 publication+hold, §7 owner adjudication, §8 close-out+audit handoff. Internally consistent with every live check performed. |
| `.planning/PROJECT.md` | Measured shipped baseline and carried findings | ✓ VERIFIED | Live-verified shipped record + retained findings (truth 10). |
| `.planning/ROADMAP.md` | Measured baseline, named skip policy, watch routing | ✓ VERIFIED | D-01 amendment live-present (criterion 1 amended wording); measured-baseline close update routed through STATE/PROJECT with ROADMAP orchestrator-owned (documented deviation). |
| `.planning/STATE.md` | Close-out state | ✓ VERIFIED | `closed_accepted`, baseline synced, blocker resolved, audit handoff recorded (live grep). |

**Levels:** all artifacts exist (L1), are substantive — real measurements, verbatim logs, hashes, immutable URLs, not placeholders (L2), and are wired — each ledger section is cross-referenced by the summaries/state docs and the released refs/CI/registry entries it describes were independently re-probed live (L3). Level 4 data-flow: N/A — this phase ships no rendered-data surface; its "data" is measurement evidence, and every chain traced (suite footer → skip inventory → CI footer; digest → registry → OCI config label; tag → remote refs) terminates in live-verified external sources, not static claims.

### Key Link Verification

| From | To | Via | Status | Details |
|------|----|-----|--------|---------|
| `test/release-identity.test.mjs` | `package.json` | Manifest/lock/changelog/pin equality before the qualifying run | ✓ WIRED | Live: test passes at HEAD; HEAD product bytes == candidate (`git diff --exit-code feefd23b -- . ':!.planning'` clean). |
| `153-EVIDENCE.md` | `.planning/ROADMAP.md` | Observed skip multiset before D-01 criterion change | ✓ WIRED | Amendment present in ROADMAP criterion 1 (live grep, count=1) and matches ledger §1 reconciliation; measured-first ordering evidenced by commit sequence (`c90d4714` amends after `31e579ef` records the run). |
| `153-EVIDENCE.md` | `.planning/ROADMAP.md` | Phase 148 carved-out literals + criteria 2–3 on the frozen SHA | ✓ WIRED | ROADMAP Phase 148 criterion 3 carve-out (66 attribute + 2 audited 404 deltas) exactly matches ledger §3c accounting. |
| `153-EVIDENCE.md` | `.github/workflows/ci.yml` | Both exact push runs, Docker smoke, tag-only publication | ✓ WIRED | Live gh: both ci.yml runs at exact SHA/attempt 1; docker-publish success on tag run, skipped on main run — matching the workflow's `v*`-tag condition cited in §5f; French catalogue smoke recorded both runs. |
| `.planning/PROJECT.md` | `153-EVIDENCE.md` | Update only after SHA equality + both CI + digest checks | ✓ WIRED | PROJECT.md written in §8 commit (`9334047d`) strictly after §6 proof + §7 release; content cites the ledger's exact SHAs/digest (live-verified equal). |

### Behavioral Spot-Checks (all re-run live by the verifier, 2026-12-06)

| Behavior | Command | Result | Status |
|----------|---------|--------|--------|
| Release identity synchronized | `node --test test/release-identity.test.mjs` | 2/2 pass, exit 0 | ✓ PASS |
| Doc contracts intact at released bytes | `node --test test/release-identity… test/wiki-validation-137… test/oidc-docs…` | 30/30 pass, exit 0 | ✓ PASS |
| Hygiene gates | `npm run lint` · `npm run format:check` · `npm run i18n:scan` | all exit 0; i18n all-zero | ✓ PASS |
| Zero dep/lock drift anchor→candidate | inline deep-equal assertion (4 dep maps + version-exempt lock) | "dependency maps and version-exempt lock match" | ✓ PASS |
| Invariant tests unmoved | `git diff --exit-code f326fde1 feefd23b -- test/dependencies… test/i18n-toast… test/i18n-core-features…` | clean; pins 634/96/64/86 read live at HEAD | ✓ PASS |
| Released refs final & exact | `git ls-remote origin …` + `git cat-file -t` + `git rev-parse v3.22^{commit}` | main == peeled tag == `feefd23b…`; tag type `tag` (`4ae56f19…`) | ✓ PASS |
| Tag-run CI green first attempt | `gh run view 47635835715 --attempt 1` | success; build/e2e/wiki-fence/docker-build/docker-publish all success; headSha == candidate | ✓ PASS |
| Main-run red confined to retained D-89 | `gh run view 47635835842 --attempt 1` | failure; only failed step `Run npm test`; all other jobs green; docker-publish skipped | ✓ PASS (matches ledger §6c/§6d exactly) |
| No rerun masking | `gh run list --commit feefd23b…` | 3 runs, all attempt 1; the extra run is the `pages` workflow, not ci.yml | ✓ PASS |
| GHCR provenance | `docker buildx imagetools inspect …@sha256:4b1e1a45…` / `:latest` | digest exact (OCI index 856 B); OCI revision label == candidate on runnable config; latest → same digest | ✓ PASS |
| Historical WAL trace immutable | `wc -l` + `git diff --exit-code feefd23b -- W1 W2` | 24 + 20 rows, byte-clean vs candidate | ✓ PASS |
| Skip-baseline CI identity | `gh run view 47521561058` | headSha `f326fde1…` == peeled v3.21.5, success | ✓ PASS |
| Full standard suite | — | **Deliberately not re-run**: D-07 designates the single undisturbed qualifying run as THE measurement (a rerun cannot substitute and is not a second sampling); counts independently corroborated by the CI footer at the exact SHA (3384 tests / 33 skips, live gh) | ? SKIP (by protocol) |

### Probe Execution

No `scripts/*/tests/probe-*.sh` convention exists in this repo (find → 0) and no probe is declared in any Phase 153 PLAN/SUMMARY (grep → 0). Step 7c: N/A — the phase's runnable-check equivalent is the gate battery above, re-probed live.

### Requirements Coverage

Phase 153 is the integration validation of all six milestone requirements (ROADMAP: "(integration — validates all six)"). Union of plan frontmatter `requirements` (01: FLK-01/FLK-02/STO-01/STO-02 · 02: WUX-01/WUX-02/STO-02 · 03: all six) = all six. REQUIREMENTS.md maps each ID to Phases 148–152, all Complete — **no orphaned requirements** (none mapped to 153 beyond the integration role; none claimed by a plan but absent from REQUIREMENTS.md).

| Requirement | Source Plan(s) | Integration evidence at the released candidate | Status |
|-------------|----------------|------------------------------------------------|--------|
| WUX-01 (search empty state) | 02, 03 | Byte-parity carve-out includes the sanctioned `aria-live="polite"` shell attribute on all 66 bodies; wiki-fence CI job green at exact SHA both runs; 80/80 browser fence covers zero-hit/recovery/stale-async in both locales | ✓ SATISFIED |
| WUX-02 (named 404 breadcrumb) | 02, 03 | The only two non-attribute deltas are exactly the audited Home/Accueil crumb + localized slug sentence; 64/64 successful bodies byte-identical; real-404 breadcrumb cases in the 10× fence | ✓ SATISFIED |
| FLK-01 (deterministic T2 replay) | 01, 03 | T2 replay + T2b contrast named passes read from the qualifying-run log at the candidate (§1); green again in tag-run CI `npm test` | ✓ SATISFIED |
| FLK-02 (D-89 diagnose-and-retain) | 01, 03 | `89-05 DR route phrase matrix` quiet in the qualifying run; CI-load recurrence on the main run preserved verbatim (§6d), adjudicated environment-class by the owner (§7); diagnosed-and-retained everywhere, four hypotheses unresolved, poll contract 3/0 + 1/2 preserved, terminal bundle → @jmaillot — never relabeled fixed | ✓ SATISFIED (as diagnosed-and-retained, per REQUIREMENTS.md disposition) |
| STO-01 (WAL reproduction-or-refutation) | 01, 03 | Refutation holds on the combined versioned tree: 5/5 fresh-reader controls at the candidate + historical 44-row trace byte-intact (live-verified) | ✓ SATISFIED |
| STO-02 (conditional adapter correction) | 01, 02, 03 | "No adapter change required" proven: zero adapter/pg/schema/storage paths in the milestone diff, storage invariant tests byte-identical to anchor, no DDL | ✓ SATISFIED (collapsed to no-change per its own conditional) |

### Anti-Patterns Found

| File | Line | Pattern | Severity | Impact |
|------|------|---------|----------|--------|
| — | — | Debt-marker scan (`TBD/FIXME/XXX`, `TODO/HACK/PLACEHOLDER`) on all four modified files | none found | Zero markers; nothing to gate. |
| — | — | Stub scan | none found | Phase wrote no product code beyond the four-file version bump; no stubs, no empty handlers, no hardcoded-empty data. |
| — | — | 153-REVIEW findings | ℹ️ Info ×2 (IN-01 `[Unreleased]` ordering pre-existing; IN-02 intermediate patch tags lack CHANGELOG sections — plan-sanctioned consolidation) | Neither introduced by this diff; neither requires action. |

Notable honesty signals (anti-anti-patterns): the first wiki-compare FAIL was preserved and root-caused as a comparator bug before any re-run; the main-run CI red triggered a documented CLOSURE HELD with no rerun/retag/force/cleanup; the STATE.md stale `data-v 95` prose was corrected to the candidate-read 96 rather than papered over; the GHCR `latest`-only alias state was disclosed pre-push (§5g) and matched reality.

### Human Verification Required

None outstanding. Both blocking-human interactions the protocol requires already occurred and are recorded verbatim in the ledger: (1) publication approval `approve feefd23b… v3.22` (§5h, before any remote write) and (2) closure adjudication `Accept & close out` (§7, resolving the D-89 CI-load recurrence as environment-class). Re-asking either would duplicate a recorded owner decision. No visual/real-time/external-surface claim remains unprobed — the wiki surfaces were fence-proven locally and re-proven by CI at the exact SHA; the registry state was re-probed live during this verification.

### Gaps Summary

No gaps. All four ROADMAP success criteria verified against live evidence; 10/10 merged plan truths verified (one via the recorded owner adjudication, surfaced as an explicit override rather than silently absorbed). The single deviation from literal expectation — the main-push CI run's one red — is the pre-existing retained D-89 finding under CI runner load, adjudicated environment-class by the owner through the phase's own blocking-human escalation path, documented as retained in every state surface, and carried to the next milestone together with `isolated-result-unknown` upload isolation and the Phase 147 WAL watch. The release refs are final and fully proven: `main` = `v3.22` peeled = both CI headShas = GHCR OCI revision = `feefd23bc89e2b1f714a3b557de7074cfdb407f3`.

**Next step (per D-14 and SUMMARY 03 routing):** the orchestrator runs `/gsd-audit-milestone v3.22` — publication is verified; the audit signs its own outcome.

---

_Verified: 2026-12-06T10:35:05Z_
_Verifier: the agent (gsd-verifier)_
