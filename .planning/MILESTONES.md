# Milestones

## v3.31 Needs-Validation Verdicts (Shipped: 2026-12-19; archived 2026-12-20; releases v3.31.0 2026-12-19 + patches v3.31.1/v3.31.2)
**Release:** v3.31.0 (2026-12-19) — annotated tag at candidate `07c4569c`, `docker-publish` confirmed success (run `50509049721`) + patch **v3.31.1** (2026-12-19) — annotated tag at candidate `c2f78eeb`, `docker-publish` confirmed success (run `50536312944`) + patch **v3.31.2** (2026-12-19) — annotated tag at candidate `62378ea6`, `docker-publish` confirmed success (run `50546483169`)
**Phases completed:** 6 phases (191–196), 26 plans (196-01..196-10), 35 tasks

**Closeout:** override_closeout — `init.manager` reported all 6 phases (191–196) verification digests `stale` at close after the post-audit debt pass moved shared covered files; owner chose proceed-anyway after the full suite, `lint`, `format:check` and `build` were re-verified green on the settled tree: `npm test` 3936 tests / 3888 pass / 0 fail / 48 skipped, exit 0 (release gate at v3.31.2 candidate `62378ea6`: 3922 tests / 3881 pass / 0 fail / 41 skipped).

**Known verification overrides:** 1 newly acknowledged, 51 carried forward from a prior close (see STATE.md Deferred Items).

**Residual dispositions (2026-12-20):** owner selected A + B after the milestone audit verdict `tech_debt` — all 11 actionable residual debt items fixed red-first (192 WR-02/WR-03/IN-03, 193 IN-01, 191 five live-PG backstop cells + cross-writer revision predicate, 194 CR-03/info + sibling asserted-string sites + sparse-checkout policy, 196 flow-mapping scanner) and explicit owner dispositions recorded for 73 plan prohibitions, 5 phase-191 `human_verification` backstop edges (resolved by live-PG cells from `60a91491`), and 3 CLOSE-01 assumptions. Record: [milestones/v3.31-RESIDUAL-DISPOSITIONS.md](milestones/v3.31-RESIDUAL-DISPOSITIONS.md) — 0 open items.

**Gap closure (v3.31.1, 2026-12-19):** 196-VERIFICATION refresh (`gaps_found` 28/29) + 196-REVIEW opened 5 findings; plan 196-05 fixed all five red-first (WR-01..WR-03, IN-01, IN-02 — disposition 0 open / 5 fixed), plan 196-06 synced release identity to 3.31.1 red-first and ran the integrated gate green at candidate `c2f78eebb11e575fceea274e814614f39656b541`, plan 196-07 pushed `main`, created and pushed the annotated tag `v3.31.1` by explicit candidate SHA (object `7af86b38`) and observed run `50536312944` with `docker-publish` = `success` (image `ghcr.io/jmaillot/projects-studio:3.31.1`).

**Gap closure (v3.31.2, 2026-12-19):** the incremental 196-REVIEW round opened WR-04; plan 196-08 fixed it red-first (`9aa3d2ed` — pin-guard scanner recognizes whitespace-before-colon and quoted `uses`/`run`/`script` keys; YAML flow-mapping limitation documented not-enforced; disposition 0 open / 6 fixed), plan 196-09 synced release identity to 3.31.2 red-first and ran the integrated gate green at candidate `62378ea664ce3f610258ab11857826cabf0abbd4`, plan 196-10 pushed `main`, created and pushed the annotated tag `v3.31.2` by explicit candidate SHA (object `f0805252`) and observed run `50546483169` with `docker-publish` = `success` (image `ghcr.io/jmaillot/projects-studio:3.31.2`).

**Key accomplishments:**
- **191 — PostgreSQL transaction semantics (NV1, NV6):** reusable live-PG harness (`test/helpers/pg-live.mjs`); NV1 `db.tx` facade atomicity via ambient `AsyncLocalStorage` client; NV6 doc-PUT conditional `where revision = ?` guard with `workspaceChanged` conflicts — validated against a local Postgres container (`PG_LIVE=1` 14/14 live cells).
- **192 — Proxy & client identity (NV2, NV5):** compose `TRUST_PROXY` default false + docs; hop-aware `clientIp` with `TRUST_PROXY_HOPS`; per-account 2FA companion throttle budgets close XFF-rotation evasion.
- **193 — Client & OIDC surfaces (NV3, NV8):** member-color avatar style injection normalised + client validation/escaping; malformed-roster guards; OIDC boot refusal when `APP_URL` unset.
- **194 — Delivery & tooling integrity (NV4, NV7):** qualification gate sealed-candidate tree binding (fail-closed seals, index-flag drift guards, archive write guard widened); webhook delivery serialization across passes and the test-send route.
- **195 — CI supply-chain pinning (CI-01, CI-02):** 26 GitHub Actions `uses:` references pinned to 40-hex SHAs with a red-first guard test; 26 semgrep accepted-risk rows closed.
- **196 — Campaign close (CLOSE-01):** 8-row verdict ledger NV1–NV8 all terminal `fixed` (none needs-validation), 195/196 review findings fixed red-first to 0 open, release identity 3.31.0/.1/.2 red-first, integrated gate exit 0 at candidates `07c4569c` / `c2f78eeb` / `62378ea6`, annotated tags pushed by explicit SHA, `docker-publish` confirmed success on all three.
- **Residual debt pass (2026-12-20):** 11 actionable audit-residual items fixed by atomic commits `8553b16c`, `2d0ef347`, `9635ab32`, `60a91491`, `25e5dcb9`, `872f210c`, `6b58a9bc`; full suite re-verified green (3936/3888/0/48) and dispositions recorded in `milestones/v3.31-RESIDUAL-DISPOSITIONS.md`.
- **Full record:** [milestones/v3.31-MILESTONE-AUDIT.md](milestones/v3.31-MILESTONE-AUDIT.md) · [milestones/v3.31-ROADMAP.md](milestones/v3.31-ROADMAP.md) · [milestones/v3.31-REQUIREMENTS.md](milestones/v3.31-REQUIREMENTS.md)

## v3.30 SEC-06+ Medium/Low Campaign (Shipped: 2026-12-17; v3.30.0 2026-12-16, gap closure v3.30.1 + review round 2 v3.30.2 shipped 2026-12-17)

**Phases completed:** 6 phases (185–190), 34 plans (24 at v3.30.0 + 6 gap-closure plans 190-09..190-14 + 4 post-v3.30.1 review plans 190-15..190-18), 52 tasks

**Closeout:** override_closeout — init.manager reported phases 185–189 verification digests `stale` at close (covered source moved after their verifications through later phases and review rounds); phase 190 verified passed 15/15 at v3.30.2 and the whole shipped surface was re-verified at the final tree; owner chose proceed-anyway.

**Known verification overrides:** 0 newly acknowledged, 51 carried forward from a prior close (see STATE.md Deferred Items).

**Key accomplishments:**
- **185 — MCP residual gates (SEC-06):** archived-workspace MCP freeze parity with the REST funnel (MED-01), `redactDoc` parity on the `list_activity` / `list_notifications` / `list_labels` projections (MED-02), session-registry document retention ended + session/API-key caps (MED-03) — `test/mcp-residual-gates.test.mjs`.
- **186 — Doc-PUT + merge integrity (SEC-07):** server-derived notification attribution (MED-04), `allowInviteGuests` admin clamp (LOW-01), fixed-point guest-scope re-validation (LOW-02), upload workspace-tag binding + foreign file-id merge rejection (LOW-03) — `test/doc-put-merge-integrity.test.mjs`.
- **187 — Auth surfaces (SEC-08):** two-stage login throttle keyed on resolved account + IP budget with the scrypt amplification removed (MED-05), armed-boot operator verification gate (MED-06), salted recovery codes under the scrypt$ family (LOW-04) — `test/login-throttle.test.mjs`, `test/bootstrap-stamp.test.mjs`, `test/recovery-hash.test.mjs`.
- **188 — Push + email hygiene (SEC-09):** push test-route held-send budget, device-cap write inside `db.tx`, send deadline, uniform `/test` response, resolved-IP screening with the numeric fail-closed deny-list, stale email claim lease (MED-07, MED-08, LOW-05..08) — `test/push-email-hygiene.test.mjs`, `test/webhook-ssrf.test.mjs`.
- **189 — Upload retention + timer gate (SEC-10):** bounded orphan-upload sweep (fail-closed on corrupt docs, fixed 24h grace) + exact-`uploadTag` binary purge on both workspace-delete routes (MED-09), below-admin timer `timerStart`/stop-entry project-perm tier with keyed 403 (LOW-09) — `test/upload-retention.test.mjs`, `test/time-timer.test.mjs`.
- **190 — Campaign close:** 20-row disposition ledger 20/20 `fixed` (10 audit-medium + 10 audit-low, IDs stable), F15 in-transaction last-owner guard + F17 shared fail-closed per-run backup visibility predicate fixed red-first, 188 WR-01/02/03 + D-08 push pending-UI fixes, 185/186/187 VALIDATION flipped to `validated`, 185–189 disposition ledgers at zero open rows.
- **Semgrep re-sweep:** whole-repo `semgrep --config auto --json` with the local 1.189.0 CLI (`npx semgrep` deviation recorded verbatim) — exit 0, 91 results / 9 errors / 541 files scanned; triage 0 fixed / 26 accepted-risk / 65 false-positive, zero escalated findings, zero results on any touched surface (evidence under `.planning/phases/190-campaign-close/evidence/`).
- **Integrated gate + release:** one chained gate at candidate `219748a443fc0aff4d4d2524ed1fceadedf6e02d` — `npm test` 3825 tests / 3791 pass / 0 fail / 34 skipped, `npm run lint`, `npm run format:check`, `npm run build` all exit 0 (190-VERIFICATION.md); release `v3.30.0` — annotated tag on the `.planning`-only seal commit (tagged non-`.planning` tree = measured candidate tree); publish record in `.planning/v3.30-MILESTONE-AUDIT.md`.
- **Gap closure (v3.30.1, shipped 2026-12-17):** 190-VERIFICATION returned gaps_found 33/36 and 190-REVIEW raised 7 findings (CR-01, CR-02, WR-01..03, IN-01..02); fixed red-first by plans 190-09..190-12 (190-REVIEW-DISPOSITION.md, 0 open / 7 fixed), reconciled by 190-13; release v3.30.1 published — tag-triggered run id and docker-publish conclusion in .planning/v3.30-MILESTONE-AUDIT.md v3.30.1 Publish Record.
- **Review round 2 (v3.30.2, shipped 2026-12-17):** 190-REVIEW round 2 raised 8 findings (CR-03, CR-04, WR-04, IN-03, IN-04, IN-05, CR-05, IN-06); fixed red-first by plans 190-15, 190-16 and 190-18 (190-REVIEW-DISPOSITION.md, 0 open / 15 fixed); release v3.30.2 published — tag-triggered run id and docker-publish conclusion in .planning/v3.30-MILESTONE-AUDIT.md v3.30.2 Publish Record.

---

## v3.27 Everything Carried (Shipped: 2026-12-12)

**Phases completed:** 5 phases, 22 plans, 33 tasks

**Key accomplishments:**
- Workspace-scoped `GET /api/workspaces/:slug/timer` ({running, abandoned}) plus four guarded timer fixes: over-cap switch keep/discard, sub-cap discard refusal, abandoned-row retirement on start, and lost-race 409 — closing CR-01/WR-03/WR-04/WR-07 from 172-VERIFICATION.md.
- Fixed the inverted tri-state mapping in the admission-policy read — an unset (fail-open) door now truthfully reports `{ allowed: true, domains: [] }` while deny-all keeps `{ allowed: false, domains: [] }`, distinguishing the two with no payload widening (D-05 literal).
- The stop/switch ack's timeChanges now merge into S.data through a cycle-free leaf (`core/time-ack.js`) so the timer entry survives the next whole-doc PUT — proven by an executable ack → merge → `diffTimeEntries` round trip — and every over-cap refusal resolves through an explicit keep/discard modal that retries with the exact `decision`.
- The SPA now hydrates the 172-04 timer-state GET on workspace entry — running bar mounts, the abandoned registry reconciles to the server list and clears on a fresh start — while a same-project tab switch keeps the running bar's stop affordance (WR-01) and the start button's accessible name escapes the task title exactly once (WR-05).
- Every SPA entry (F5, deep link, login/signup/invite) now hydrates the workspace timer through ONE funnel — `postHydrate` folding prefs → timer → views — with the boot path's timer hydrate deliberately sequenced after the deep-link navigation (IN-06) and a bare-Node executable pin proving the hydrate mounts the running bar and reconciles the abandoned registry (truths 25/26, CR-01).
- An archived project now refuses the timer ENTRY, never the CLOSE — a member's stop, switch-close or over-cap keep on a timer whose project an admin archived mid-run commits the row flip with no entry (D-04), while starts and doc-PUT time edits still refuse below admin and admins still log.
- The four advisory findings from 172-REVIEW are folded in as shipped work — the dead `toast.timerKept` key and its false-confidence pin deleted from all five catalogues (WR-01), the timer hydrate made total for the api layer's null body (IN-03) and remounting on a changed server `started_at` (IN-01), and the stop-ack merge hardened against a truthy non-array `doc.activity` (IN-02) — each proven by an executable RED→GREEN pin, zero behavioural-contract change (no D-01..D-06 touched, verbs.length still 89).
- reminder-pass pinned at all three layers — brace-bounded source window with PRECHECK/CALL failure messages, byte-identical 404 no-oracle + live pass-runs, and a proven-to-falsify precheck-dropped fixture — with zero server.js bytes moved.
- email/scheduler/rotation gates each pinned with named window-based source cases, restore-probe pinned as the documented plain-compare outlier in both directions, and a reflow-wrapped fixture proving the window technique survives prettier — 13 → 18 cases, zero server.js bytes moved.
- Every gate's live behaviour pinned on the real spawned server — unset → byte-identical 404, bad header → same, correct token → a non-vacuous pass (seeded rotation deletes real runs); the full cross-route isolation matrix holds with the backup pair's deliberate coupling; QUAL-01's predicted quadruple 3645/3611/0/34 was written BEFORE the seal and the observed run matches exactly (suite_exit=0).
- Every gate's unset-env 404 is now byte-pinned live (one all-unset server, five routes) plus the restore-probe armed-header sweep, and the CALL pin is falsified by a preserved, lint-clean call-rewritten fixture while the wrapped fixture stays a positive witness — both VERIFICATION gaps closed, zero product bytes moved.
- Owner-ordered clean re-run of the 13 predeclared FLK-03 cells into a fresh ledger `evidence/hunt-rerun.jsonl` — 13/13 executed once each, correct budget accounting (isolates 0→10), all exits 0, zero EADDRINUSE, validated AUDIT_HUNT_OK by the UNMODIFIED validator — superseding the first run's budget overrun.
- FLK-03 closes `Verdict: terminal bounded negative` re-affirmed (gate row `qualifyingRed: false`, §5 trigger diff-silent vs 162:79-85, fresh 13-cell evidence cited) and D89-01 closes record-only (2026-12-10 decision + `faad086c…` join + no-attempt) — with the L1 instrument finding disclosed outside the verdict.
- Measured proofs that Phase 174 moved nothing it must not: sealed archive untouched (pre/post, SC-5), zero product/test/package bytes vs candidate pin `4668091a…`, no `--allow-archive-write` in any recorded invocation, audit AUDIT_HUNT_OK, eslint clean, deliverables complete.
- Four-surface release-identity bump to 3.27.0 with a committed pre-run prediction (3648/3614/0/34), a byte-identical allowance copy-forward, and the sealed 167 listing pinned at 1,273 files / `1bfb3fbc…` — HEAD is the measured candidate.
- The ordinary gate re-froze the v3.27 baseline — run 1 red on lint/format (D-14 halt, owner-authorized fix batch `da66fe9e`), run 2 green at candidate `da66fe9e7a4c…` with 3648/3614/0/34 == prediction, digest `7b68e6aa…`, D-06 EMPTY, and the sealed 167 tree proven byte-identical (1,273 files, `cmp` silent).
- v3.27 sealed and released — MILESTONES/STATE/ROADMAP closed against the measured gate row (candidate `da66fe9e7a4c…`, 3648/3614/0/34, predicted == observed), annotated `v3.27.0` tagged on the seal commit `f67c8f62` (`.planning`-only descendant, tagged tree = measured tree), branch + tag pushed, and docker-publish run 48976027039 concluded `success` recorded verbatim.

---

## v3.27 Everything Carried (Shipped: 2026-12-12)

**Phases completed:** 5 phases (171–175), 22 plans, 60 tasks

**Key accomplishments:**
- **171 — Carried-Work Discharge & Annotate:** tag rule scoped honestly (code-bearing pushes to `main` require a release tag; `.planning`-only pushes exempt, any change outside `.planning/` is code-bearing), the v3.18 ESLint closure recorded from a measured `npx eslint .` run at exit 0 on the milestone HEAD (zero edits — the four accepted errors were already repaired in v3.24), all four v3.17 wiki-debt items adjudicated against the tree with closing evidence, and the ADM-01 evidence walk discharged the v3.0 admission seed as `status: implemented (verified v3.27)` with deny-list semantics deliberately out of scope — zero product bytes moved.
- **172 — Start/Stop Timer & Admission Policy Read (the product wave):** `time_timers` dual-engine DDL (server.js `SCHEMA` + db-adapter `SQLITE_SCHEMA`, epoch columns in `PG_EPOCH_COLUMNS`) with a partial unique index enforcing at most one open row per (workspace, user) via unique-violation catch; stop writes exactly one ordinary time entry through the scope-scoped transaction carrying the doc-PUT `timeChanges`/`revision` ack; boot-sweep abandonment past the 1440-minute cap; the SPA row start/stop buttons plus a running-timer bar (one text-node update per second, hidden-tab pause, route teardown, archived-project stop semantics `{ change: null }`); one `postHydrate()` funnel wiring prefs + guarded timer + views into all six SPA entries; and the instance-admin effective admission policy GET with 403/404 scoping pins and a minimized payload — 10 plans including seven gap-closure rounds, new keys ×5 locales in one commit, verb pins byte-stable.
- **173 — Token-Gate Per-Route Pins (test-only):** every `passTokenOk` route — reminder, email, backup-scheduler, backup-rotation — pinned by named window-shaped regression cases against the settled `server.js` bytes: unset-env byte-identical 404 sweep over all five gates, missing/wrong/prefix-wrong header sweep, restore-probe probe arms, cross-route isolation matrix (backup pair sharing one env var, rotation independently reachable), the 4+1 coverage statement, and preserved bad fixtures (old-compare + call-rewritten) proving every pin falsifies — zero product bytes.
- **174 — Reopen Evidence at the Sealed Candidate:** the FLK-03 reopen attempted on the owner-authorized 13-slot predeclared budget (2 loaded + 11 isolated, predeclaration timestamped ahead of the evidence) — 13/13 cells, zero qualifying reds, terminal bounded negative re-affirmed with the standing trigger verbatim; D89-01 closed record-only citing the owner decision of 2026-12-10 (reopen NOT authorized) and the consumed trigger joined `faad086c…` — no attempt manufactured; archive untouched, byte-neutral vs the candidate.
- **175 — Integrated Gate Re-Freeze & Release:** the ordinary gate re-froze the v3.27 baseline once and the release shipped — every figure below sourced from the gate row or the evidence files.

**Prediction beside observation (D-12 / SC1):** the full-suite quadruple was predicted per-file BEFORE the gate invocation (`175-PREDICTION.md`, authored 2026-12-12T11:58:32Z, baseline v3.26 close 3576/3542/0/34):

| File | Before (cases) | After (cases) | Δ | What landed |
|---|---|---|---|---|
| `test/admission-policy.test.mjs` | 0 (new file) | 9 | +9 | Phase 172 admission-policy GET pins |
| `test/time-timer.test.mjs` | 0 (new file) | 23 | +23 | Phase 172 server timer |
| `test/time-timer-client.test.mjs` | 0 (new file) | 24 | +24 | Phase 172 SPA timer |
| `test/token-gate-pins.test.mjs` | 0 (new file) | 7 | +7 | Phase 173 per-route pins |
| `test/pass-token.test.mjs` | 10 | 19 | +9 | Phase 173 named regressions |
| `test/i18n-core-features.test.mjs` | — | — | 0 | Phase 172 assertion-only edits |
| `test/notif-hydration.test.mjs` | — | — | 0 | Phase 172 assertion-only edits |
| `test/release-identity.test.mjs` | — | — | 0 | 175-01 version literal 3.26.3 → 3.27.0 |

- Predicted: `3576 + 9 + 23 + 24 + 7 + 9 = 3648 tests / 3614 pass / 0 fail / 34 skipped`
- Observed (gate row, run 2 at candidate `da66fe9e…`): **3648 tests / 3614 pass / 0 fail / 34 skipped**
- `predicted == observed`: **yes (every axis)** — each per-file After count is the actual `ℹ tests` value, not arithmetic. Run 1's red lint/format verdict is recorded honestly (its test leg already matched this prediction exactly); see the D-14 note under the gate row.

**Skip reconciliation (D-04 / D-05 / D-06 / SC2):** observed skip multiset 34 names, digest `7b68e6aaba297a218d50f7e9e25c7c5eec3c3b728d6a085eb53027b36e5be00e` — unchanged from the v3.26 freeze; the byte-identical copied-forward allowance reconciles `ok: true` — added 2 / removed 1, all three `±` delta lines pg-matrix rows named verbatim in `175-GATE.md`; zero problems, zero renumbering, zero re-wording — the instrument (`reconcileWithAllowance`) rendered the per-skip attribution.

**Gate row and hygiene (SC3):** one green `kind:"gate"` row at candidate `da66fe9e7a4c1985524d3421f2e633cc03c1f6d5` — 3648/3614/0/34, exit 0, `allGreen: true`, all four commands (`npm run lint` / `npm run format:check` / `npm run build` / `npm test`) exit 0, D-06 attestation **EMPTY** — cited to `evidence/175-EVIDENCE-MANIFEST.jsonl` with the 8 raw command digests under `evidence/gate-raw/da66fe9e…/`. The first invocation (candidate `86c7b57d…`) went RED on lint/format:check; the D-14 halt preserved that row unedited, the owner authorized one assertion-neutral fix batch (`da66fe9e`), and run 2 was the final authorized re-run — both rows append-only in the manifest.

**Byte-identity proof (D-07 / D-08 / SC4):** the sealed 167 evidence tree was proven byte-identical across the run — **1,273 files**, aggregate `1bfb3fbc854bbfeb157cf36323fd4949f50ec0d9b2f35fa1e985da7f5b156c18`, pre/post listings `cmp` silent, nothing written under `.planning/milestones/`.

**Release (SC5):** tagged `v3.27.0` (annotated, object `644416fb6611f948578df373841af2b1e034d9e4`) on the seal commit `f67c8f626159af20c1fe6311756c55bc32e8b3b7` — a `.planning`-only descendant of the measured candidate `da66fe9e7a4c1985524d3421f2e633cc03c1f6d5` with an empty non-`.planning` diff (the tagged tree IS the measured tree) — after the checks→push `main`→tag→push tag ordering, with `package.json` 3.27.0 in sync with the tag (the minor bump carries the patch component so `docker/metadata-action`'s `type=semver` emits the full version; the rejected `v3.27` alternative is recorded in `175-RELEASE.md`). Both `main` and `refs/tags/v3.27.0` pushed to `origin`; confirmed **docker-publish run 48976027039 concluded `success`** (image `ghcr.io/jmaillot/projects-studio`), and the verdict is recorded verbatim in `175-RELEASE.md` and `STATE.md`.

**Carried to the next milestone (D-18):** the next milestone's house standard must cite the v3.27 numbers — 3648 tests / 3614 pass / 0 fail / 34 skipped, candidate `da66fe9e7a4c1985524d3421f2e633cc03c1f6d5`, skip digest `7b68e6aa…` — because `REQUIREMENTS.md` still cites 3576 and this phase deliberately leaves it untouched. The remaining milestone-completion records — QUAL-01's REQUIREMENTS checkbox/traceability flip and PROJECT.md's shipped record — belong to the `/gsd-complete-milestone` step, not this phase; the record has no silent hole.

---

## v3.26 Fix the Candidates (Shipped: 2026-12-10)

**Phases completed:** 3 phases, 13 plans, 31 tasks

**Key accomplishments:**
- `--require-no-retries` deleted end-to-end from proof-gate.mjs (usage, parser, bar maps, aggregate presets) with the structural retry-marker refusal proven intact, and the D-07 suite restored to a loadable green 62-case harness with a named REVIEW-01 regression case.
- One hoisted `appendRedacted` honest-stop guard now fronts every durable lane-row append (exactly one `assertRedacted` call site), and `executeSlot` closes its parent-side descriptors on exit — both pinned by mutation-falsifiable REVIEW-02/REVIEW-03 cases in the 64-case D-07 suite.
- Both gate-side instruments now bound every hang-capable child by a fixed named constant — the four npm gate commands at 900_000 ms, the Postgres-backed contrast harness at 240_000 ms (mirroring `SLOT_TIMEOUT_MS`) — and a timeout is recorded as an explicit red/timeout row that names the bound, pinned by two mutation-falsifiable `REVIEW-04:` cases in the 66-case D-07 suite.
- `audit-sc1.mjs` now reports the vocabulary it already holds — `evaluateCausality` returns the registry `witness` on every return path and the lane row owns it (the cause is no longer printed in the witness slot), and `parseArgs` refuses a `--`-prefixed flag value with a flag-naming message — both pinned by named `REVIEW-05`/`REVIEW-06` cases in the 68-case D-07 suite.
- Closed both verification gaps — a timed-out gate command or harness run can never be recorded green (SIGKILL-hard bounds + timeout-authoritative verdict helpers), and `executeSlot` settles an error-shaped result with `spawnError` on a spawn failure instead of hanging the caller.
- Both Phase 169 format offenders repaired by the tool with proof of cosmetic-only change, and the HARD-01 structural pin hardened to match call shapes only — tree-wide `npm run format:check` green, 23/23 across the two suites.
- The pre-gate tree is final: all four release-identity surfaces read 3.26.0 with the pin suite green, the gate's skip-allowance is a byte-identical copy-forward of the archived 167 file (`ok: true`, +2/−1, digest `7b68e6aa…`), and Phase 169's eight review findings are terminally disposed at `open: 0`.
- One honest gate row recorded at candidate `d7421c6733…` — 3576/3542/0/34, all four commands exit 0, D-06 EMPTY — and the sealed 167 evidence tree proven byte-identical across the run (1,273 files, pre/post `cmp` silent, nothing written under `.planning/milestones/`).
- Recorded the D-05 re-freeze with measured accounting (decision B), restated SC3 honestly (84/145 vs the stale 122), and filled the phase's validation contract — all `.planning`-only, candidateSha intact.
- Closed the milestone's three bookkeeping records against the measured gate row: ROADMAP Phase 170 Complete (6/6), STATE at 100 % with the re-frozen baseline, PROJECT carrying the v3.26 shipped record — every figure sourced from the gate row, a register frontmatter, or 170-DECISION-Q1.md.
- Tagged `v3.26.0` (annotated, object 505da03a) on the measured candidate's descendant 45c398a8 after the checks→push→tag ordering, pushed it, confirmed docker-publish run 48624323322 concluded `success`, and recorded the verdict verbatim in 170-RELEASE.md, PROJECT.md and STATE.md.

---

## v3.24 Close Everything by Fixing (Closed: 2026-12-09)

**Phases completed:** 8 phases (160–167), 15 plans in Phase 167

**Key accomplishments:**
- **The disposition ledger closed terminal-honest over the sealed v3.23 evidence base** ([167-DISPOSITION-LEDGER.md](phases/167-integrated-qualification-ledger-closure/167-DISPOSITION-LEDGER.md), owner decisions D-01/D-02/D-05, 2026-12-09) — eight tracked items, every row at a terminal honest disposition with exact-SHA or sealed-digest proof, no row open, no row softened into a promise:
  - **WAL-02** — fixed at the adapter seam (`826488bc…`, SQLite tx commit-boundary correctness hardening, 161) with the standing watch RETIRED (RETIRED-WITH-OPEN-CAUSAL-GAP honestly stated; joint D-22 sign-off receipt).
  - **FLK-04** — fixed (`79d67c6a`/`f3649fc5`, 163, one durable lock owner per restore attempt) and requalified 20/20 first-attempt at the sealed candidate (cohort `167-requal-flk04`; SC1 lane holds with the single owner-ratified rawPresent waiver ×20, values honest).
  - **FLK-06** — fixed (`07b7797b`, 164, ordered close→unlink→reject funnel) and requalified 20/20 + proof-load at the sealed candidate (cohort `167-requal-flk06`; carried CI red 47573795758 vs green 47573795731 at identical SHA `55e62896…` remains the divergence provenance).
  - **FLK-05** — fixed at `67670df1` (v3.23); the v3.23 exact-SHA proof is cited and explicitly NOT transferred to this HEAD.
  - **UPL-01** — closed bounded negative (30 isolated attempts + 1 loaded, zero reds; D-15 verdict stands unchanged).
  - **FLK-07** — completed evidence obligation (proof-protocol machinery produced exactly one compliant correction; duty-fulfillment cross-link, never a second disposition).
  - **FLK-03** — **terminal bounded negative** (owner 2026-12-09): 17/17 sealed cells, ~1465 cumulative boots across two intact-control campaigns, zero same-signature reds — sampling evidence of rarity, never proof of absence; no fix made, staged, or credited.
  - **D89-01** — **terminal-unmet honest negative** (owner 2026-12-09): the single authorized CI re-capture (run 48244914334) found the named case PASSED on the real runner (`no-bundle`); SC1–SC4 close UNMET, nothing re-labelled.
- **All three sealed triggers CONSUMED at close (D-02), none dormant:** the WAL-02 standing-watch retirement gating clause (joined `e7086cd7…`), `reopenTriggerD89` (joined `faad086c…`), and the FLK-03 reopening trigger (joined `fb8fc1ec…`) — each receipted verbatim in the sealed manifest via `retire.mjs` with owner receipts captured 2026-12-09.
- **Integrated qualification sealed and green:** observed ordinary gate **3528 tests / 3494 pass / 0 fail / 34 skipped, exit 0** (uninstrumented, single undisturbed run 536308ms at the gate window's seal `c41da990…`, 167-10), skip-multiset digest `7b68e6aa…` with the honest −1/+2 named allowance vs the frozen 33-name reference, lint/format/build exit 0, D-06 attestation EMPTY (zero new flake signatures). Sealed final candidate `20881f734c6c086a0aecdd8c4ed31097d238c17d` (supersession chain #1–#9, owner-authorized Q5/Q6/Q11/Q12/Q13/Q14, every prior seal preserved byte-exact, `--verify-drift` clean at every step).
- **Requalification at the sealed candidate (proof verdict {lanes:3, slots:120}):** 80/80 WAL-02 slots in four cohorts (SQLite SEQ/PAIR single-invocation; PG SEQ/PAIR via per-slot fresh `postgres:17-alpine` containers with `--slot-start` and a select-1 readiness gate), 20/20 FLK-04 (cohort `167-requal-flk04`), 20/20 FLK-06 + the 164 load-liveness proof-load (cohort `167-requal-flk06`) — all first-attempt, re-keyed to the then-live seal f2178433 (supersession #8) with the live seal later moved to 20881f73 by the drift-verified Q14 supersession. SC1 audit GREEN: four lanes hold, 160/160 slot rows pass (20 per the named ratified waiver), causality holds on all three proof lanes; D89-01 audit-only, slots:0. PG contrast batch 6/6 declared runs observed green — `notExercisable: 0` on every summary row.
- **Baseline re-frozen (D-05):** the suite baseline is re-frozen at the gate row's observed figures — **3528 / 3494 / 0 / 34** — superseding the v3.23 frozen text (3384/3351/0/33); multiset identity with the named allowance replaces the exact 33-name list as the gate criterion.
- **Post-seal hygiene landed before the seal:** lint 118 pre-existing errors → 0 (no ignores, no rule-off; three by-symbol seal-citing exemptions for frozen 162 modules), five prettier-red files formatted with pre/post digest receipts, MN-04 fakeSmtp dedup (nine suites 145/145 unchanged), MN-01 compose tag-or-digest guard and MN-02 pass-token regression shipped with proven negative cases, MN-06/MN-07 DEPLOY.md corrections rewritten from the read code paths.

### Honestly carried gaps

- **D89-01 SC1 — terminal-unmet** (honest negative): the divergence did not reproduce in the single authorized re-capture (run 48244914334, named case PASSED at the fixed classifier); SC1–SC4 close UNMET, nothing re-labelled; the causal question stays governed by `reopenTriggerD89` (consumed at close — a future discriminating bundle starts a fresh record, it does not reopen a dormant one).
- **FLK-03 — bounded negative carried** (owner 2026-12-09): no root-cause fix credited; the mechanism remains unresolved (P7); the consumed trigger's terms (traced same-signature red at anchor-equivalent bytes, or verifiable Phase 149 raw logs) stand as the standing conditions for any future chase.
- **Contrast non-exercisable rows: none.** The predeclared PG contrast batch executed all 6 declared runs observed green — `notExercisable: 0` on every summary row; nothing was skipped for non-exercisability.

---
## v3.23 Leftovers Sweep — Transient Chase & Retained Items (Shipped: 2026-12-07)

**Phases completed:** 6 phases, 17 plans, 9 tasks

**Key accomplishments:**
- Plan closed as **not-applicable under the signed keep-open route** — no fix was authorized and no exception was granted, so no correction, contrast, proof batch or qualification was run; FLK-03 records an append-only not-fixed terminal outcome with zero proof credit.
- Two boundary capture instruments (FLK-04 restore-lock, FLK-05 outbox claims) calibrated against the unmodified fixture with real joined lifecycles — FLK-04 classified `clean-release`, FLK-05 `clean`, plus a durable record of the FLK-05 transient firing live at ~25% flake rate.
- Two predeclared loaded cycles + 43 traced isolated launches routed the signatures independently — FLK-05 earned a `fix` route (done-poll races the enqueue loop), FLK-04 exhausted its budget 30/30 clean and was owner-adjudicated with a validated historical trace and a reopen ruling routed to Wave 3.
- FLK-05 outbox race fixed via tx-join (terminal CAS + claim writes in one `db.tx`), qualified red→green→20/20-proof→live-matrix gate 116/116; FLK-04 honestly recorded not fixed (owner-review keep-open) — zero evidence conflation.
- Preserved the historical CI red/green provenance with byte-verified hashes, sealed a 31-slot diagnosis predeclaration, and executed exactly one real unchanged-source invocation (C1-I01) at anchor `91f0fc8f…` — the named 413 case **passed** locally (eligible observation, zero proof credit), which does **not** disprove the historical cleanup-stage red.
- Executed the frozen 31-slot diagnosis budget to exhaustion with **zero reds captured** (30/30 isolated eligible passes + a CI-load-shaped loaded replay pass at 3384/3351/0/33), closing **UPL-01 as `not reproduced in 30 isolated attempts`** (D-15) while **FLK-06 went to immediate owner review and was kept open by @jmaillot** (DEC-157-02-FLK-06) with a verbatim reopening trigger — NOT-FIXED, zero proof credit.
- With no evidence-authorized correction (zero reds in 31/31 bounded slots; FLK-06 owner keep-open per DEC-157-02-FLK-06), Plan 157-03 took the negative path: **NOT FIXED with zero proof credit** — executable bytes attested unchanged, zero qualification slots launched, sealed `ROUTE_BLOCKED` / `CLOSURE_AUDIT_OK` audits shipped, and the exact-SHA Phase 159 handoff (P9 preflight obligation included) recorded.
- Dual-lane Phase 158 evidence driver with 57 green synthetic controls and a sealed preflight (`PREFLIGHT_OK watchSlots=30 walHistorical=40+4`), both route prefixes frozen — stopped at the planned human-action checkpoint for the timed interactive channel, with zero real slots spent.
- D-89 natural watch ran the full frozen 30-slot budget to 30/30 eligible greens with zero reds; the one permitted induction was consumed on a setup defect (never re-run); DEC-158-D89 was adjudicated owner-deadline-applied on a controller-verified 60 s expiry — environment-class NOT fixed with the sealed reopening trigger — and SC1 remains explicitly unmet with phase acceptance blocked on the repaired-seam criterion.
- Both sealed WAL recipes replayed once each on unchanged bytes — WAL-SEQ 20/20 and WAL-PAIR 20/20 qualifying normals (0 reproductions, 0 invalid) — supporting the predeclared permanent bounded non-fix: the full 147 signature is NOT REPRODUCED under these exact conditions, NOT fixed, zero proof credit, P7 environment-class (high), with the Phase 151 standing trigger preserved verbatim and the watch explicitly never retired.
- Both records sealed independently on their admissible negative branches — D-89 environment-class NOT fixed (owner-deadline-applied, SC1-unmet retained) and WAL permanent bounded non-fix (40/40 valid new normals) — with zero qualification slots, zero product bytes touched, `CLOSURE_AUDIT_OK`, and an exact-SHA Phase 159 handoff that contains no candidates to compose.
- Built the eight-row disposition ledger `159-LEDGER.md` as pure sealed-evidence ingest — FLK-05 the sole fixed row (exact-SHA proof, 20/20 no-retry), five keep-open/closed rows with verbatim triggers, D89-01 SC1 explicitly UNMET, WAL-02 watch ACTIVE — plus the append-only red index, the EMPTY D-06 section, and the frozen 33-name skip reference with the bounded qualification budget.
- Integrated gate measured at `2a755699462024fe42159f036d65c4f19a1fbee0` returned `not qualified` (suite green/reconciled, lint+format unmet); owner @jmaillot responded `flag-items` — milestone v3.23 close HELD, no audit handoff.
- Lint/format repaired source-only (625→0 errors, config untouched) and the committed candidate `7a6eb2a458c49b6a02018fb645d1b6a8ab9dd046` requalified on the unchanged gate: A2 full clean exit 0 (3384/3351/0/33, 530 s), skip multiset exact, proof batch 20/20, lint/format/build green, ledger verdict `qualified` — technical qualification only. **Owner @jmaillot returned `confirm-close` at the UAT joint review (2026-12-07T10:54:14Z; receipt appended to 159-LEDGER.md, append-only) accepting technical qualification with the retained exceptions below; close hold lifted.**

### Known Gaps (override closeout — requirements 7/10)

Recorded at close with owner consent (2026-12-07, per the `confirm-close` receipt's retained exceptions):

- **FLK-03** (groups-config-api EADDRINUSE :35055): keep-open — 0 leakage in 722 boots, no mechanism captured, historical red identity indeterminate; reopen via traced same-signature red or verifiable Phase 149 raw logs.
- **FLK-04** (restore-overwrite :882 restore_lock): keep-open — owner-adjudicated with validated historical trace; reopened budget routed to a subsequent session-cycle per the 2026-12-06 ruling.
- **FLK-06** (upload 413 same-SHA divergence): keep-open — DEC-157-02-FLK-06, zero reds in 31/31 bounded slots, zero proof credit; verbatim reopening trigger recorded. UPL-01 closed not-reproduced (D-15).
- **D89-01 SC1** remains explicitly UNMET (environment-class NOT fixed, owner-deadline-applied); reopens only via the sealed trigger. **WAL-02** standing watch stays ACTIVE after close (never retired). DEF-158-01 (sibling heuristic false negative) was resolved at close: driver fixed and re-sealed (manifest reseal v2, anchor `7a6eb2a4`), `PREFLIGHT_OK` green.

Known verification overrides: 1 newly acknowledged (DEF-158-01 resolved before close — now a closed item, no carried suppressions), 48 carried forward from prior closes.

---

## v3.22 Wiki UX Gaps & Flake Chase (Shipped: 2026-12-06)

**Phases completed:** 6 phases, 11 plans, 10 tasks

**Key accomplishments:**
- Localized (EN/FR) zero-hit empty state with browse-all recovery link, distinct fetch-error state with retry-on-next-input, stale-async guard, and the sanctioned `aria-live="polite"` shell attribute on `#wiki-search-results` — all pinned unit-side.
- Named same-language breadcrumb home anchors (Home/Accueil → /wiki/{lang}/) on wiki 404s with the escaped slug in body copy only, pinned unit-side (D-12) and e2e-side (D-13) with zero-hit/error/stale browser fences — HTTP 404 status unchanged, 64 successful page bodies byte-identical.
- Approved atomic push of candidate `feefd23bc89e2b1f714a3b557de7074cfdb407f3` executed exactly once (main + annotated v3.22, exit 0); provenance proven by immutable digest + OCI revision; the main-push CI run's single red (retained D-89 site under CI load) was escalated, adjudicated by the owner as environment-class evidence ("Accept & close out"), and the closure was released — close-out executed with the red documented as RETAINED, never relabeled fixed.

---

## v3.21 Stabilization & Debt Clearing (Shipped: 2026-12-05)

**Phases completed:** 3 phases (145-147), 7 plans · timeline 2026-12-04 → 2026-12-05 (86 commits, 135 files, +6998/−1122; code 20 files +847/−86) · release v3.21.5 (tag → f326fde1, GHCR published, tag CI 5/5 green) · milestone audit run mid-milestone (`gaps_found`, expected — Phase 147 pending), gaps closed by Phase 147 execution + Phase 146 verification completion · closeout type: verified_closeout (all phases re-verified PASSED at HEAD — 145 8/8 fresh digest incl. WR-01/WR-02 guard evidence; 146 4/4 incl. 10× fence at retries=0; 147 14/14) · requirements 5/5 validated

**Key accomplishments:**
- **Wiki dedupe shipped byte-identical.** `switcherTarget` helper is the single tested home for the missing-slug→disabled rule; 66/66 anonymous-HTML corpus parity at HEAD; hardened post-review with prototype-pollution guard + href escaping (WR-01/WR-02, named regression tests).
- **Wiki fenced at HTTP level.** `e2e/wiki.spec.mjs` pins public reachability, EN/FR switcher (incl. missing-slug disabled case) and search over real HTTP; 10× consecutive green at retries=0; independent CI `wiki-fence` job closes the WIKI-09 audit gap.
- **Two CI flakes root-caused, not masked.** PATCH ladder (wrong-child readiness adoption → owned-listen-output gate) and backup overlap (SQLite WAL-visibility lag → deterministic hold/release), both test-only; ×20/×20 isolated proofs, joint run 43/43 — D-09 bar met; zero retry masking, zero assertion weakening.
- **Trustworthy green close-out.** Lint/format gates green with dated discharge notes, stale records annotated not rewritten, undisturbed suite baseline improved 3368→3371 tests / 3339 pass / 0 fail / 32 skipped, release v3.21.5 published with independent exact-SHA CI + FR-catalogue smoke proof.

**Known gaps / carried debt:** D-89 restore-instance pollDb timeout flake (owner: chase next milestone); db-adapter WAL-visibility quirk (architectural, owner decision); wiki search empty state + 404 breadcrumb (owner-deferred); tfa-multi-factor T2 (never fired this milestone); SEED-261203-7kp dormant. Zero new deps, zero DDL, zero pin moves.

**Full detail:** [milestones/v3.21-ROADMAP.md](milestones/v3.21-ROADMAP.md) · requirements archive: [milestones/v3.21-REQUIREMENTS.md](milestones/v3.21-REQUIREMENTS.md).

---

## v3.20 Time-Tracking MCP Tools (Shipped: 2026-12-04)

**Phases completed:** 1 phase (144), 1 plan, 3 tasks + gate · timeline 2026-12-04 (single day) · release v3.21.0 (format fix v3.21.1) · plan-checker goal-backward PASS (1 warning fixed pre-execution: Task 1 verify covers time-drawer tests; README wording) · executor full-suite gate 3368 tests / 3336 pass / 0 fail / 32 skipped (+20 contract tests, zero new failures, none of the 3 documented CI flakes fired) · CI green incl. docker-publish + container smoke · no separate milestone audit (owner-directed single-phase close-out)

**Key accomplishments:**
- **Read tools (`task_time`, `workspace_time_report`).** `task_time` returns the subtree total, visible entry rows (drawer-visibility: own rows for members, all with names for admins/owners, none for viewers) and a flat per-subtask map; `workspace_time_report` gives per-project/per-member rollups over an optional date range, computed strictly via `selectProjectTimeRows` + `rollupTimeRows` — pinned by contract tests against the shared helpers (no independent oracle). Minutes are raw integers; agents format for humans in chat.
- **Write tool (`log_time`).** Composes `validateTimeFields` + an append-only mode added to `diffTimeEntries` (default callers unchanged — replacement-mode regression tests stayed green) INSIDE `writeDoc`'s edit callback with a live tx recheck; viewer-role gate fires before any write; frozen keyed refusal codes (`timeEntryMinutes/Date/Note/Forbidden/Archived`) surface as MCP tool errors; actor = the API key's workspace member, no impersonation field.
- **Shared-math discipline.** `subtaskEffectiveMinutes` moved to subtree.js (drawer keeps a re-export); mcp.js never sums raw timeEntries (grep-verified); zero data-a/v/r ids, zero locale keys, zero DDL, zero deps.
- **Docs + pins.** docs/MCP.md Time-tracking section, EN/FR wiki command manuals 1:1, README 61→64 ×4; only the two inventory pins moved (sorted name list, 129-01 count + write-scope advertising check).

**Known gaps / carried debt:** none new — suite baseline re-based to 3368/3336/32; the 3 documented CI flakes are pre-existing.

**Full detail:** [milestones/v3.20-ROADMAP.md](milestones/v3.20-ROADMAP.md) · requirements archive: [milestones/v3.20-REQUIREMENTS.md](milestones/v3.20-REQUIREMENTS.md).

---

## v3.19 Time Tracking — Core (Shipped: 2026-12-04)

**Phases completed:** 1 phase (143), 4 plans, 12 tasks · timeline 2026-12-03 → 2026-12-04 · releases v3.20.0 → v3.20.2 · conversational UAT executed at close: 11/11 tests, 10 clean pass, findings F1 (viewer subtask log-button gating) + F2 (xlsx export label) fixed and live-verified in v3.20.2 · suite 3348 tests / 3315 pass / 0 fail / 32 skipped + 2 pre-existing CI flakes · no milestone audit run at close (owner-directed, single-phase milestone; phase validated via UAT + full-suite gate)

**Key accomplishments:**
- **Core logging funnel (Phase 143-01).** `timeEntries` on task docs with server-side normalize/validation/ownership; one shared `effectiveMinutes` subtree rollup (sum leaves, never parent+children); `fmtMinutes` ("1h 30m") in i18n; leap-aware date validation with per-member-tz "today" (D-16).
- **Drawer logging UX (143-02).** Logtime popover (presets 15m/30m/1h/2h + custom + date + note), draft survives refusals (D-17), staged two-click delete (D-18), subtask affordance drawer-only (D-19), activity verbs loggedTimeOn/editedTimeOn/removedTimeOn (D-12), foreign-entry byte-identical holds with scoped `timeEntryForbidden` refusals.
- **Display surfaces (143-03).** Board/list chips (>0 only, open drawer focused on the Time section), table Time column showing the subtree total.
- **Time tab + export (143-04).** Project-scoped Time page: entries list, per-member/per-label/per-status rollups, date filter, gated xlsx export (member+ AND canManageProject) with English-neutral headers; ×5 locale catalogue (53 keys) in one atomic commit with frozen data-a set + machine pins.

**Known gaps / carried debt:** viewer sees subtask Log-time buttons — fixed in v3.20.2 (UAT F1) · export label CSV→xlsx — fixed in v3.20.2 (UAT F2) · F3 (info): activity attributes subtask entries to the task name (accepted) · CI flakes: `group-mappings` PATCH ladder, `tfa-multi-factor` T2, `backup-scheduler` overlap (pre-existing family, documented).

**Full detail:** [milestones/v3.19-ROADMAP.md](milestones/v3.19-ROADMAP.md).

---

## v3.18 SSO Generic-IdP Extension (Shipped: 2026-12-03)

**Phases completed:** 5 phases (138–142), 6 plans, 11 tasks · timeline 2026-10-22 → 2026-12-03 · milestone audit **FULLY VALIDATED** (17/17 requirements mapped Done, all 5 phases `validated` + `nyquist_compliant`, all seams WIRED) · suite 3210 tests / 3178 pass / 0 fail / 32 skipped · deferred conversational UAT for Phases 140+141 executed at close: 6/6 + 7/7 passed, 0 issues (owner-attested live smoke carried forward)

**Key accomplishments:**
- **Cert-mode `aud` injection (Phase 138).** The client-assertion audience in cert mode derives from the discovery `token_endpoint` in generic mode (entra keeps its hardcode; golden byte-pins identical).
- **Dual-selector config (Phase 139).** `readConfig` selects Entra vs generic by the `OIDC_ISSUER_URL`/`OIDC_TENANT_ID` mutual-exclusion rule — ambiguity throws at boot, no-oracle keeps SSO off, boot log enum-only.
- **Generic flow integration, atomic (Phase 140).** Generic OIDC now runs the full discovery-driven flow — authorize URL and cert audience from the pinned discovery document — with the callback email-trust policy extracted to a pure exported `resolveEmailTrust`, and the test-only `OIDC_ISSUER_OVERRIDE` deleted everywhere in one atomic unit.
- **Operator surface + real-IdP ship gate (Phase 141).** Generic OIDC became a first-class documented surface: a slash-tolerant discovery join, a dual-selector operator contract, four provider recipes (Google/Okta/Keycloak/Authentik + Auth0 row) and EN/FR docs — all pinned by the doc-contract. The VERIFY-02 ship gate was executed live: both providers PASS, recorded in `141-SMOKE.md`.
- **Tech-debt cleanup + Nyquist backfill (Phase 142).** Audit W1/W2/W3 closed (draft moved to `.planning/research/`, structural entra-only groups gate, idp-aware SSO button ×5 locales); all five phases promoted to `nyquist_compliant: true`.

**Known gaps / carried debt (2 pre-existing, non-blocking):** backup-scheduler test flake under concurrency 2 (environmental, serial gate sanctioned) · 4 accepted eslint errors (`oidc.js:175/:177`, `test/oidc-docs.test.mjs:219/:225`) untouched by design.

2026-12-05: discharged — gates verified green on HEAD `8d0778585c1c7f2754ef463e1f23d8070deebb32`, lint+prettier exit 0, evidence in [147 phase artifact](phases/147-ci-stabilization-green-baseline-close-out/147-GATES-EVIDENCE.md).

**Full detail:** [milestones/v3.18-ROADMAP.md](milestones/v3.18-ROADMAP.md) · requirements archive: [milestones/v3.18-REQUIREMENTS.md](milestones/v3.18-REQUIREMENTS.md) · audit: [milestones/v3.18-MILESTONE-AUDIT.md](milestones/v3.18-MILESTONE-AUDIT.md).

---

## v3.17 Documentation Wiki (Shipped: 2026-12-02)

**Phases completed:** 4 phases (134–137), 27 plans, 168 commits (`d52342cf..HEAD`), 286 files +32669/−1391 · suite 3159 tests / 3126 pass / **1 accepted red** / 32 skip · zero new npm dependencies, zero DDL, zero pin moves · milestone audit **PASSED** (16/16 requirements, 12/12 cross-phase connections wired, 4/4 E2E flows, Nyquist compliant 4/4) · human UAT: **1 owner disposition** — the full-corpus read-through was closed on an agent-verified basis, with the unread FR prose recorded as accepted residual risk.

**Key accomplishments:**
- **The corpus, written from the running app (Phase 134).** Every file in `docs/` + `README.md` refreshed against the current product with a recorded disposition in `134-TRIAGE.md`, then 31 EN + 31 FR wiki pages on a locked front-matter schema, paired 1:1, owner-editable without a code change. The User Guide was written new (no end-user docs existed); the Developer Guide was derived from DEPLOY/MCP/POSTGRES/DEVELOPMENT at a language seam. The corpus was then read end to end against the code and **17 real defects** were found and fixed in both languages — invented UI labels, stale claims, English controls on French screens — none of which any mechanical gate had caught.
- **The site (Phase 135).** A zero-dependency markdown renderer (`src/core/wiki-md.js`) and site logic (`src/core/wiki-site.js`) served by the app's own server at `/wiki/*`, styled from the existing design tokens, with a collapsible native-`<details>` sidebar, prev/next, breadcrumbs, client-side ranked search and an EN/FR switcher — under CSP `script-src 'self'` with no inline script anywhere. Unknown slugs answer a real HTTP 404. `src/core/template-md.js` stayed byte-untouched: the wiki renderer is a sibling, not an extension.
- **The pictures (Phase 136).** A re-runnable Playwright pipeline that boots a throwaway seeded instance, measures elements with `boundingBox()`, draws the annotation layer as an SVG overlay and publishes **19 PNGs** with numbered legends in both languages. Nothing is eyeballed and nothing is hand-placed. Capture instances are declared by capability (`features: ['s3'|'oidc']`) so a default screen is never photographed on a maximally-configured server; vision review caught three wrong pictures and each was fixed in the manifest and re-shot.
- **The seams (Phase 137).** A Help & Resources popover anchor plus a sign-in-screen link and a README link, a real-HTTP route suite, an SSO-hint audit with a mutation-live negative-control fence, and the release record.
- **The wiki is public — by structural argument, not policy.** The auth gate was removed from `handleWiki` at owner decision, because gating the hosting guide behind an account made it readable only by people who already had one. Safety rests on a property that cannot drift: `renderPage()` takes no user parameter, so the document cannot vary by viewer. Two anonymous renders are asserted byte-identical.

**Carried debt / advisories:** `switcherTarget` is exported and unit-tested but never called — the server re-implements the same predicate inline (two sources of truth for the locked "missing slug → disabled" rule) · search has no empty state, so a zero-hit query renders nothing · the styled 404 renders an empty breadcrumb anchor (`section: null`) · front-matter `lang` is required by the parser but never read at runtime, and `section` membership is test-fenced rather than renderer-fenced · `/wiki/assets/.gitkeep` is publicly served (harmless) · **no browser-level (Playwright) fence covers the wiki** — WIKI-14 rests on node:test plus one manual Chromium pass · **CI's lint and format gates were already red at v3.16** (16 errors / 10 files) and remain so; this milestone removed the 18 violations it had added and stopped there.

**Full detail:** [milestones/v3.17-ROADMAP.md](milestones/v3.17-ROADMAP.md) · requirements archive: [milestones/v3.17-REQUIREMENTS.md](milestones/v3.17-REQUIREMENTS.md) · audit: [v3.17-MILESTONE-AUDIT.md](v3.17-MILESTONE-AUDIT.md).

## v3.16 OIDC Multi-Mode Token Auth — Secret-less by Default (Shipped: 2026-12-01)

**Phases completed:** 4 phases (130–133), 11 plans, 102 commits (`1b5e831d..d52342cf`), 212 files +10496/−2096 · suite 2940 pass / 0 fail / 32 skip · zero new npm dependencies (node:crypto / node:test only), zero DDL, zero pin moves · milestone audit **PASSED** (13/13 requirements, 10/10 cross-phase chains wired, E2E SSO complete ×3 modes) · milestone-end human UAT on a live Entra tenant: **3 PASS + 1 owner disposition**.

**Key accomplishments:**
- **Boot-derived fail-closed mode contract (Phase 130).** `pkce`/`secret`/`cert` resolved once at boot and frozen; ambiguity (secret+cert, cert-without-key, inline+`_FILE` doubles) throws with named reasons before `server.listen`; `*_FILE` credential variants incl. `\n`-escaped inline PEM for cert/key; secret-mode token POST byte-pinned BEFORE any dispatch code changed (P12); boot log names the mode, never credential contents.
- **Cert mode: PS256 private_key_jwt, proven before wiring (Phase 131).** node:crypto-only assertion builder — `x5t#S256` = base64url(SHA-256(DER)), exact tenant issuer audience, per-exchange `jti`, exp ≤ 10 min — golden-vector suite green on the UNCHANGED exchangeCode before the dispatch commit; CERT_GOLDEN wire pin; IdP-side jti-replay refusal row; live-Entra validated (real tenant accepted the assertion, user landed signed-in).
- **PKCE is a constant layer; flow state is honest (Phase 132).** Fresh S256 verifier per attempt in ALL three modes (mock-IdP byte assertions); consume-once flow state (hashed-at-rest, delete-on-first-use, replay row = no second token POST); TTL expiry via the `oidcNow` clock seam; true process-restart mid-login row; IdP code-reuse 400. Single-process in-memory state kept per owner ruling, limitation documented; multi-instance observation disposed satisfied-by-documentation.
- **Operator surface + permanent review gates (Phase 133).** DEPLOY.md six-part rework: per-mode Entra checklists, all-`OIDC_*` env matrix, AADSTS symptom table (7000215 live-matched in the UAT failure drill; 7000218 real-tenant caveat — pkce-only is NOT guaranteed on every tenant, secret/cert fallback prescribed), zero-downtime rotation runbooks (walk validated live); `.env.example` refreshed; SEED-261130 discharged 7/7; `test/oidc-gates.test.mjs` pins no-leak/no-compare/no-oracle permanently in `npm test` (review-hardened: occurrence-level compare scan with WR-01/02 tripwires, string-aware sink walker, enum-strict ingest).
- **UAT findings shipped, not parked.** Token-fetch failures now surface a sanitized AADSTS code (digits + error slug only; `error_description` never read — no-oracle held, T-108-06 discipline), making the documented diagnosis flow executable; the mode-aware sign-in UI hint was removed at owner request (mode disclosure = boot log + DEPLOY.md; `/api/config oidcMode` kept, boot-frozen and tested).

**Carried debt / advisories:** inert `api.oidcMode` getter (no UI consumer since hint removal — clean up or revive in a future milestone) · mock-IdP `rejectCodeReuse` knob is test-only infra · gates (a)/(b) whitelists intentionally pin current oidc.js compare shapes (future non-whitelisted credential compares trip the gates by design) · house-wide timing-safe fix for 5 pre-existing internal routes deferred as backlog (132 review) · pkce-on-strict-tenants is an environment-side limitation (documented fallback).

**Full detail:** [milestones/v3.16-ROADMAP.md](milestones/v3.16-ROADMAP.md) · requirements archive: [milestones/v3.16-REQUIREMENTS.md](milestones/v3.16-REQUIREMENTS.md) · audit: [v3.16-MILESTONE-AUDIT.md](v3.16-MILESTONE-AUDIT.md).

## v3.14 Backlog Debt Clearance (Shipped: 2026-11-30)

**Phases completed:** 5 phases (121–125), 7 plans · gate 2832 tests / 2801 pass / 31 skip / 0 documented failures at `--test-concurrency=2` · zero new dependencies, zero product behaviour change · milestone audit passed (27/27 requirements, 0 blockers)

**Key accomplishments:**
- **The release record is true (REL-01..04, Phase 121).** v3.13 had shipped with a tag but no version: the retroactive `## [3.13.0]` CHANGELOG entry was written from the shipped record, package.json + package-lock aligned at 3.13.0 via `npm version 3.13.0 --no-git-tag-version` (D-121-5), and `test/release-identity.test.mjs` now guards the chain (package.json ↔ lock ↔ first CHANGELOG heading) so the split-brain cannot recur. The `v3.13` tag / `3.12.0` discrepancy is annotated in `milestones/v3.13-ROADMAP.md`, the tag not re-pointed.
- **`.planning/` archive hygiene restored (ARC-01..05, Phase 121).** Phases 106→118 `git mv`'d into per-milestone archive folders with rename detection preserved; 101→105 deleted after a recorded byte-identity `diff -rq` against `milestones/v3.6-phases/`; the stale `milestone.lock` (phase 100, dead pid) deleted; the three dead `Active` entries purged from PROJECT.md each with a one-line disposition.
- **The 260-file prettier gap is closed (FMT-01..09, Phases 122–124).** Zone-committed in load-bearing order — bookkeeping → src (43) → e2e (20) → server.js ALONE → rest remainder → test/ LAST (168 files) — with the four carve-outs protected first (`.prettierignore` for public/sw.js, timezones.js, docs/, README; sw-contract + timezones-generator + DEPLOY-fragment gates) and the i18n scanner fixed so a paren-stripped lookup is not misread as a display table (SCN-01..03). Zero reformat-caused failures survived (FMT-06 vacuously satisfied, annotated); `npx prettier --check .` exits 0 repo-wide with `.prettierrc.json` byte-identical to `b4774cb1` (FMT-07), pins data-a 634 / data-v 95 / data-r 64 unmoved (FMT-08).
- **The dead e2e gate is alive (E2E-01..03, Phase 122).** `e2e/await-access.spec.mjs` re-pointed at the real catalogue keys (`demoteNote`/`demoteConfirmBody`/`confirm` — the v3.13 rename had left it asserting keys that no longer exist, silently aborting all 155 tests at import); assertions moved inside `test()` so a missing key fails one test instead of the run; all 159 tests now import (6 pre-existing failures recorded as carried debt per E2E-02).
- **The three R-16 parks closed honestly on the settled tree (PARK-01..05, Phases 121+125).** Classified first (no deterministic code path — full-suite contention on varying singleton victims), keyed on test name with stale coordinates corrected (:48→:602, :242→:211+:269-270, locale no-line→:162), then closed as "documented, cause identified, unfixed" after the attempted ×3 Tier-1 window stopped twice on two DIFFERENT non-family singleton victims (workspace-logo D-09/A4, backup-ftp-client T10) that each ran green isolated and paired — the documented cause demonstrating itself (WINDOWS.md :207-209). No skip added, no retry added, `--test-concurrency=2` untouched.

**Carried debt:** the three documented-closure parks (contention cause, WINDOWS :207-209) · 6 pre-existing e2e failures (E2E-02 record) · singleton-contention flakes remain park-class events, keyed by test name.

---

## v3.15 MCP v2 — the Complete Agent Surface (Shipped: 2026-11-30)

**Phases completed:** 4 phases (126–129), 7 plans · gate 2887 tests / 2855 pass / 0 fail / 32 skip at `--test-concurrency=2` · 65 commits (`27d15e23..c1269a63`), 44 files +8306/−112 · zero new npm dependencies, zero DDL, zero pin moves (data-a 634 / data-v 95 / data-r 64 / verbs 86), `src/locales/` untouched · MCP registry 51 → **61 tools** · milestone audit INTEGRATED (5 cross-phase flows connected, 24/24 requirements WIRED, Tier C anti-coverage clean)

**Key accomplishments:**
- **The doc surface is complete (Phase 126).** Template instantiators through `landInstantiation` (one tx, one activity entry, create_project key derivation replicated exactly); saved views per-user-scoped with blob-verbatim `run_view` + `readableProjectIds` redaction (private projects never leak through a saved scope); admin-gated labels with same-tx rename re-point; notifications self-scope + honest attribution with the in-place refresh rule; `get_prefs` read-only. Ten tools, zero pin moves — LBL/NTF shaped so no activity verb was ever added.
- **Expressive, honest search (Phase 127).** `search_tasks_advanced`: broad FTS → per-row visibility intersection (never cached) → composable filters → limit last; both-empty refusal; `search_tasks` untouched. Revoke-then-search pins mid-session ACL drift on the same session; a live-Postgres cell proves the dual-engine leg (accent Élodie round-trip, ts_rank ordering).
- **Operational reads behind a hardened gate (Phase 128).** `ctx.caps` recomputed per call (sessions-Map revocation trap fixture-pinned); backup trio byte-mirroring REST with the frozen D-19 payload (whitelist by construction); governance pair behind the **D-128-1 deliberate divergence** — isInstanceAdmin AND superAccess where REST allows the admin alone — a documented hardening, kill-switch fixture-proven, "NEVER fix to match REST" pinned. Registry at 61.
- **Outbound push — agents stop polling (Phase 129).** GET 405 → per-session SSE riding the SAME authenticate + rate-limit funnel (cross-key + same-bucket-429 fixtures); standard MCP resources/subscribe with the spec-corrected `resources: {subscribe: true}` capability; emit hooks post-commit on both sides of the no-import wall feeding ONE registry; hollow payloads `{uri, kind, ts}` (PUSH-04 by construction); per-delivery visibility filter — one role revocation cuts tools AND stream; fire-and-forget delivery (tx never blocks on a subscriber), 30-min sweep, bounded ring 32.
- **Discipline held across the whole milestone.** Review→fix→verify per phase (128's WR-01 falsified then fixed; 129's WR-02 resolved fail-closed); integration audit INTEGRATED; OPS-02's anti-bypass intent satisfied by exceeding it (hardening ≥ parity, owner sign-off recorded).

**Carried debt / advisories:** promote the 126 WR-02/WR-03 regression cells permanently into `test/mcp.test.mjs` (documented verifier scratch tests, 126-VERIFICATION.md:85-89) · singleton contention flakes remain park-class (WINDOWS :207-209) · **next-milestone seed:** SEED-261130-oid (planned-next, owner-confirmed) — OIDC token endpoint auth modes (PKCE / client secret / client certificate).

**Full detail:** [milestones/v3.15-ROADMAP.md](milestones/v3.15-ROADMAP.md) · requirements archive: [milestones/v3.15-REQUIREMENTS.md](milestones/v3.15-REQUIREMENTS.md).

---

## v3.13 Sweep Fix & Picker Design (Shipped: 2026-11-29)

**Phases completed:** 2 phases (119–120), 2 plans · gate 2829 tests / 0 documented failures · zero new dependencies, zero new server routes, zero schema change

**Key accomplishments:**
- **The sweep throw path is honest now (SF-01/02, Phase 119).** `runBackupSchedulerPass`'s per-task catch was a `logWarn`-only swallow: a fire that THREW left no `backup_runs` row at all, so history lied by omission — the ~9% F1-sweep transient v3.12 parked with A/B evidence. The catch now UPDATEs the task's stale `running` row to `failed` (or INSERTs the 8-param row when the throw preceded the writer seam's start emit), then fires `handleBackupTaskOutcome` so the operator gets the same failure email as any other backup failure. Both steps carry their own try/catch, so a history-write or email failure degrades to a log line instead of starving the remaining due tasks. The `task_id = ?` filter is load-bearing: manual runs carry `task_id IS NULL`, so a scheduled throw can never mark a concurrent manual row failed. Zero migration — `failed` was already in the status CHECK on both engines and already a first-class label in all 5 locales.
- **The D-06 race is dead, not relocated (SF-03).** `backup-scheduler.test.mjs:198` was pinned to `skipped_overlap` alone, which only proved the RETURN paths; it now accepts `failed` too and asserts that a `failed` row carries its error text. The overlap test runs 20/20 green in isolation — the flake was the missing code path, not test timing.
- **Pickers adopt the owner's reference pattern (PK-01/02, Phase 120).** The team picker, assignee picker and governance role picker all move from card-style option rows to one bordered `.panel` of compact `.pk` rows with a 15px `.selbox` at the far left, identity next, muted metadata right, `--surface-2` hover. `.pk` is a standalone primitive rather than an `.opt` modifier, because `auth.css`'s `.opt span` / `.opt.on .i` rules would repaint the box and its check — two cascade guards pin the check to `--on-accent` in both themes. The box is a decorative `aria-hidden` span; the aria state stays on the row, because a nested input inside a `<button>` is invalid and unreachable.
- **The three Instance Roles tabs became one family (owner rulings, Phase 120).** Every tab carries the same columns (User / Granted by / Granted / Last sign-in / red Revoke), the same Grant button naming its own role, and the same dialog — the Super Admins tab's inline ≥2-char candidate search retired in favour of it, with `super_admin` as a client-side mode tag that never reaches a server role API. Governance tables go flush left (`.perm-t.gov-t`) because the centered default left each value adrift from its own header.
- **A false permission hint was found and fixed.** The demote control claimed "Owner accounts are immune to Super Admin revocation". It is not — the demote route's only guard is the LAST Super Admin, so any Super Admin may demote a peer. `ownerImmune` is a session-revocation rule on two other routes. The hint now states the real consequence, `err.ownerImmune` was reworded ×5, and the vocabulary note is recorded: there is no separate "instance owner" tier, only `users.is_instance_admin`.
- **The inherited v3.5 human-verification debt was paid, not deferred again.** `98-VERIFICATION.md` and `100-VERIFICATION.md` had sat at `human_needed` because the original verifier was instructed not to run docker. Both were re-driven against real containers: vsftpd e2e 3/3, dperson/samba e2e 5/5 (including the SMB3 `smbDialectUnsupported` refusal and the guest-session pin), a scheduled FTP+SMB mirror with digest-verified sidecars, killed-share fault injection landing in `upload_failed` with the local archive intact and the `ok→failed` email captured on an SMTP sink, SMB rotation prune with the archive moved to `.deleted` and `backup_prune_ok:smb` audited, and a restore whose only surviving copy was SMB. Both reports now read `passed`.

**Known accepted gaps → next milestone candidates:** `pass.fired` semantics and `next_run_at` advancement untouched by Phase 119 (throw path only); the R-16 runner-serialization parks (`backup-routes.test.mjs:48`, `governance.test.mjs:242`, `locale-registry-fixture`) stay open as their own family; `npx prettier --check .` reports 260 unformatted files repo-wide, untouched by either phase.

---

## v3.6 Entra ID Mappings & Restore Sources (Shipped: 2026-11-28)

**Phases completed:** 5 phases (101–105), 10 plans, 21 tasks · 135 files, +9,627/−1,179 LOC since milestone start · 61 commits · gate ~2,767 tests / 2–3 documented pre-existing failures (D-05 fr-typography, D-06 webhook-routes, webhook-events due.reminder flake)

**Key accomplishments:**
- **Mappings backend (GM-01..03, Phase 101).** GET/DELETE `/api/governance/group-mappings` with opaque row ids and uniform 404s, throttled-before-gate DELETE, `group_mapping_deleted` same-tx audit; dead-mapping hints (orphaned GUIDs, guard-refused trail) with the mismatch discipline `dead` ⇔ `liveMembers === 0`.
- **Mappings SPA (MAPUI-01..04, Phase 102).** Dedicated Entra ID Mappings page (lazy route, nav gated `oidcEnabled` + operator, server 403 is the real gate); create form with client GUID canonicalization (verbatim port of groups.js — groups.js not client-importable); delete moves members at their NEXT Microsoft sign-in (lazy revocation, R-3) with staged inline-confirm copy ×5; dead-mappings card relocated from Governance.
- **Restore-source refactor (RSRC-01, Phase 103).** The ×6 duplicated staged-fetch ladders (3 server routes + 3 engine units — scope corrected from the roadmap's stale "×3") extracted into ONE `resolveRestoreSource` helper in export/restore.js; byte-identity proven by a 16-case golden test file passing unchanged pre/post; disabled-destination divergence preserved via `opts.disabledBehavior`.
- **Restore-source backend (RSRC-02/03, Phase 104).** Explicit `source` param on preview/download (`?source=`) and verify-checksum + 3 trigger POSTs (`body.source`, camelCase), validated against the run's mirror flags BEFORE selection and pre-lock on triggers; keyed refusals `restoreSourceInvalid`/`restoreSourceNotMirrored` ×5 locales shipped with the first emitting gate; server-derived `sources[]` on the restore backups GET (enabled-only, local > s3 > ftp > smb); dedicated throttled probe POST `/api/backup/restore/probe` (`restoreprobe|` key, RESTORE_USE ∥ BACKUP_MANAGE) through the existing probeS3/probeFtp/probeSmb seams — never on list GETs (D-89-14 pinned statically: 12 call sites + behavioral), never mutating run state.
- **Restore-source SPA + OIDC docs (RSRC-04 + OIDCDOC-01..03, Phase 105).** Restore-drawer chip picker fed by `sources[]` (fail-open), per-source probe with honest badges + detail toasts, armed source rides all 6 restore calls (omitted-when-default), zero probes on load (structural test), no mid-run swap; DEPLOY.md linking policy rewritten to lead with `OIDC_TRUST_TENANT_EMAIL` (guest carve-out `acct=1`/foreign-idp, symptom→cause table) verified verbatim against server.js:6673-6727; Azure GUID copy-path bullet; .env.example expansion; 5 fidelity pins in test/oidc-docs.test.mjs.

**Owner UAT:** validated 2026-11-28 — restore picker + probe badges (all six UAT checks passed), mappings page live (mapping created → member granted at next sign-in, proven the same day), DEPLOY.md symptom table validated live by an actual SSO triage (missing `email` optional claim, root cause Azure-side; diag commit added and removed same-day).

**Integration audit:** 15/15 requirements wired (code-verified), both E2E flows (mapping→sign-in→grant; run→sources[]→chip→probe→restore) traced, 0 code blockers — findings were bookkeeping staleness only, reconciled pre-archive (.planning/milestones/v3.6-MILESTONE-AUDIT.md).

**Known accepted gaps → v3.7 candidates:** probe = destination reachability (marker PUT/DELETE), not per-run archive presence (owner requested the latter for v3.7); restore_runs lacks an initiator column; SSO callback catch-all (:7093) swallows silently without a logWarn; DEPLOY.md symptom table lacks the email-claim row.

---

## v3.5 Backup Destinations SMB & FTP (Shipped: 2026-11-27)

**Phases completed:** 5 phases (96–100), 14 plans · 132 files, +17914/−464 LOC · gate 2672 tests / 2639 pass / 2 documented pre-existing failures (D-05 fr-typography, D-06 webhook-routes)

**Key accomplishments:**
- **Cross-destination seam generalization (DEST-01).** The S3 single-slot seam became an insertion-ordered destination registry (descriptor: enabled/manualPrefix/upload/rm/verify/config); dormant ftp/smb slots with boot-frozen `FTP_*`/`SMB_*` env custody mirror `S3_*`; per-task opt-in via `ftp_enabled`/`smb_enabled` columns (dual-engine DDL); Wave-0 static gate pins seam shape, D-04 order, single uploaded=1 write site.
- **Zero-dep FTP/FTPS client (FTP-01).** export/ftp.js on node:net/node:tls — USER/PASS, TYPE I, EPSV with PASV fallback + `FTP_PASV_HOST` override, STOR/DELE/SIZE, PBSZ/PROT P, NOOP keep-alive, REST resume, TLS session-reuse; golden-vector parser contract; vsftpd env-gated e2e.
- **FTP destination end-to-end (FTP-02).** Toggle in the task editor, staged upload after local publish with SIZE+sidecar verify, location badges in run rows and restore list, restore read-back via the shared staged seam, probe route cloning the S3 guard chain with typed error classes ×5 (authFailed/tlsFailed/passiveFailed/quotaExceeded/... + insecureTls warning).
- **Zero-dep SMB2.1 client (SMB-01).** export/smb.js (~1,600 LOC) on node:crypto — hand-rolled MD4 pinned by RFC 1320 vectors, NTLMv2 auth, unconditional HMAC-SHA256 signing with verify-before-dispatch, serial session engine with MessageId correlation, structural retry envelope (re-auth + single replay, offset-resume); NTLM material scrubbed from every surfaced error.
- **SMB destination end-to-end (SMB-02).** Same seams as FTP — toggle, staged upload + read-back sha256 verify, badges, restore twins (import_new + DR + overwrite), probe with SMB error classes ×5 incl. guestSession info flag; STATUS_NOT_SUPPORTED keys dialectUnsupported; real-samba e2e 5/5 (SMB2-min + guest pin + SMB3-min refusal; guest sessions proven to sign NOTHING — flag-gated unsigned both directions).
- **Mirror-truth maintenance (owner ruling).** A live staged fetch proving the remote object gone (ftp 550 / SMB not-found NTSTATUS / s3 404) clears the run's mirror flag — audited `mirror_flag_cleared:<dest>`, history auto-refreshes; NTSTATUS map completed (0xc000003a PATH_NOT_FOUND, 0xc0000056 DELETE_PENDING → pathNotFound) so SMB deletions clear like ftp/s3.
- **Follow-local remote prune (DEST-02).** Rotation removes rotated-out runs' SMB/FTP copies (remote_pruned additive column, soleCopy guard, per-destination containment, never touches live runs).
- **Restore surface honesty.** archive_name column (start events carry the filename; Run cell leads mono with the archive), preview/download/verify-checksum routes gained mirror legs (flag IS the truth, registry order s3 > ftp > smb), overwrite-restore gained s3+ftp+smb read-back twins, restore emails name the project (overwriteProject branch ×5), restoreArchiveMissing surfaces the seam error + auto-refresh.
- **Ops hardening found by owner UAT (11 rounds).** SMB upload corrupt-by-construction FIXED (write(path) wrote path text; now readFileSync + R-4 read-back sha256 verify at upload); Run-now per-task opt-in parity (taskId gates all three registries); pre-restore snapshots stay LOCAL (never mirrored); workspace-logo blob id fixed.

**Owner UAT:** validated 2026-11-27 on the real Synology NAS — backup → mirror → restore → overwrite on local+S3+FTP+SMB; scheduled-run badges; out-of-band deletion badge clearing (FTP, S3, SMB); SMB restore confirmed working end-to-end. Deferred to backlog: GFS rotation live UAT (2-day-retention job, observe with prune badges); restore-source selection (phase 101 / v3.6).

**Integration audit:** PASS — 8/8 surfaces wired, 4/4 E2E flows complete, 0 blockers (.planning/v3.5-MILESTONE-AUDIT.md + v3.5-MILESTONE-AUDIT-INTEGRATION.md).

---

## v3.4 UX Polish & Backup Console Refinement (Shipped: 2026-11-24)

**Phases completed:** 5 phases (91–95), 10 plans, ~40 tasks · 53 files, +5092/−806 LOC · 48 scoped commits

**Key accomplishments:**
- Digest dedup (NOTIF-01): root-caused the 4× duplicate to per-workspace transport rows; one per-user outbox row per user/day inside the same tx, workspace-grouped sections, user-locale rendering, global unsubscribe, restart/MAILER-off paths proven never to double-send — red regression test pinned first.
- Server payload contracts (BKNAME-01/02): GFS naming with server-resolved workspace/project names (never raw ids), one pure GFS function shared with rotation stored in an additive `gfs_bucket` column (SQLite+Postgres lockstep), `describeCron` structured descriptors, unified runs `?all=1`, operator-gated `/api/backup/scopes` — `workspacesForUser` byte-unchanged.
- Instance Roles governance UX (ROLE-01/02/03): role-tabbed roster with stacked grant entries, selectable user pickers (Teams Edit-team contract) with working Grant-dialog search, zero new mutation endpoints, audit funnel untouched.
- Backup console UX (BKUI-01..04): real task table with humanized schedules and honest Next/Last run columns, pre-filled editor seeded from the server descriptor, all four GFS retention scales, unified cross-task run history with fail-closed per-run authorization — 11 owner UAT rounds absorbed.
- Settings polish + cross-workspace pickers (XWS-01, SET-01..04): My Access card grid grouped by workspace, revoked-key purge with append-only audit, one-line Workspace URL, Edit-Teams picker parity — membershipsOf byte-gate pinned by test.
- BKRST-05 project-overwrite restore (owner request): `restoreOverwriteUnit` project branch — doc-splice ids-verbatim, D-01 deletion set with transitive task closure, self-excluding collision scan (typed refusal ×5), pre-restore snapshot DR, one tx, global restore lock unchanged (owner-confirmed one-way ruling D-04); drawer offers Restore-as-new AND Overwrite with confirm-phrase vs current name.

**Closeout note:** override_closeout — 91–93 verifications "stale" (covered-source digests predate phase-95 shared-file changes), covered by the phase-95 regression gate (2492 tests, 2 documented pre-existing failures) + owner UAT on Prod; 94 verification frontmatter added at close (PASS 5/5 pre-existing); 95 verified passed 20/20 + 4/4 owner UAT. 1 audit-open item acknowledged (94-UAT status artifact, 0 pending scenarios). Known verification overrides: 1 newly acknowledged (94-UAT), 32 carried forward.

## v3.3 Instance Operations — Backup, Restore & Roles (Shipped: 2026-11-23)

**Phases completed:** 6 phases, 21 plans, 18 tasks

**Key accomplishments:**
- `instance_roles` table + pure `roles.js` capability funnel (ARCHIVE_READ reserved, Super-Admin short-circuit inside) behind Super-Admin-only audited grant/revoke routes and gated `/api/backup/tasks` stubs, with payload `canBackup`/`canRestore` flags and 55 pinned tests green.
- gr8r backup v1 export pipeline: hand-rolled ustar+gzip writer, two-pass staged choreography (snapshot fence → collect+NDJSON → hash → tar → fail-closed self-verify → atomic rename), scope-containment file collection, and the frozen manifest entry-0 format Phases 87/88/89 consume — verified end-to-end on SQLite and LIVE Postgres (identical per-table sha256).
- Frozen trigger/poll API over the 86-01 export pipeline — POST /api/backup/runs returns the D-18 UUID behind the full guard chain (throttle → gate → scope → concurrency, every refusal keyed AND audited), GET current serves the D-19 payload, and the Backup page grew a scope-picking Run now card with live stage progress rendered verbatim from the poll.
- Exactly-one-bucket GFS rotation (yearly/monthly/weekly/daily, keep-N per bucket, newest-verified excluded by id) hooked into the writer-seam complete event, plus D-15/D-16 transition-only backup alert emails (backup_operator role + instance admins) via a third POL-02 outbox claim site and a full MIME mailer builder.
- Backup page task console — builder-based schedule form (4 presets + Custom 5-field dropdowns, no free-text cron), reused tz combobox, toggle/delete/Run-now per task, verbatim per-task run history card, 5-locale parity.
- Zero-dep SigV4 S3 client (`export/s3.js`) pinned by AWS-documented golden vectors, proven end-to-end with a signed PUT→GET roundtrip against the user-ratified `pgsty/minio:latest` image, plus keyed error mapping (s3ClockSkew, SC-3), D-88-15 probe, and the Phase 89 download seam.
- Boot-frozen `S3_*` env custody with an additive `s3_enabled` column and a CHECK-widened `backup_runs` status enum (invites-rebuild idiom, dual-engine lockstep), plus the `s3Enabled` task gate with audited keyed refusals and a probe-at-save route returning keyed results (success / deleteFailed / badCreds / s3ClockSkew / unreachable + httpWarning) — all keys in 5 locales, same commit.
- Zero-dependency ustar+gzip stream reader + D-89-33 allow-list gate + bounded staged extraction for the frozen 86 "gr8r backup v1" archive format, with keyed refusal classes ready for the 03/04 route handlers
- restore_runs + restore_lock on both engines (single-row CAS, D-89-31), the D-89-29 stage-vocabulary writer seam, boot sweeps that heal stale runs and release stale claims, and the D-89-1 export-side mutual exclusion (trigger 409 + scheduler skipped_overlap while a restore holds the lock)
- Honest dual-location restore list and a stream-verified manifest-derived preview route (BKRST-01) — run-row-truth badges, one-pass sha256+manifest verification, keyed refusal mapping for every 89-01 producer class, zero archive bytes to the client.
- BKRST-02 import-as-new restore engine — pure planRemap with totality-validated full-ID remap, one-transaction restoreImportAsNew with a frozen `{ skipped: [{table, rows}], memberships: {skipped, inserted} }` skip report, POST /api/backup/restore trigger + poll/history routes behind the verbatim backup guard chain, and D-89-28 outcome emails riding the outbox transition gate with EN fallback pending plan 06.
- Guarded overwrite + Super-Admin-only instance DR: snapshot-first destructive units behind server-revalidated type-to-confirm routes, with the D-89-1 mutual exclusion proven end-to-end
- Restore client surface on the shared Backup page — 7-method api family, payload-flag-gated restore section (list + manifest preview drawer + stage panel + history card), ONE shared poll timer for both surfaces, exact-name/exact-phrase confirm flows, closed refusal-toast map, 67 new locale keys ×5 — closing the error-codes catalogue suite.
- Kept-until retention visibility as an always-true bucket-position badge (`kept: 3/7 daily`), an on-demand mutation-free rotation-deletion preview endpoint behind the D-89-22 throttle, and the D-90-23 missing-blob warning stamp + D-90-22 restore-list invalidation — 13 new i18n keys ×5 locales in the same commits as the emitting markup.
- 18-test DST boundary matrix on the pure cron contract (EU+US, spring+fall, 2026+2027, instants computed live through `nextRunAt` itself), one env-gated PG-parity e2e that drove the whole backup→S3→DR-restore cycle through the live containers — and exposed + fixed a real DR bug (uploaded-only archives were unrestorable) — plus the DEPLOY.md trust documentation (backup engines, NTP posture).

---

## v3.2 Entra Group Mapping & Governance Backlog (Shipped: 2026-11-21)

**Phases completed:** 5 phases, 12 plans, 9 tasks

**Key accomplishments:**
- Inert groups.js core (GUID canonicalization, keyed refusal funnel, four-outcome overage detector, D-82-1 highest-role-wins resolver with operator-flag tri-state) plus the group_mappings table in both schema mirrors, pinned by a pure zero-boot unit suite
- Operator-gated POST /api/governance/group-mappings with four keyed 5-locale refusals, D-82-6 dead-mapping boot warnings, and the groups.js Dockerfile COPY contract — nothing invalid ever stored, empty config boots byte-identically
- Operator rename route (Phase 79 guard order, slug rules reused verbatim, no existence oracle) + on-read dead-mappings route (orphans + encoded guard trail) with their api.js client methods, proven by a 17-case Wave 0 node:test suite.
- Governance Edit modal (name-only direct save, slug-change danger confirm with the old slug bold via esc() and type-to-confirm), one-click slugTaken-suggestion adopt, display-only dead-mapping warning card (hidden entirely at zero items, first-colon trail split), and 14 five-locale keys — pinned by 8 new source assertions.
- Repaired all 4 failing e2e specs root-cause-first (operator nav swap to /governance, STOP_LIST cognate 'Instance', flows 2FA nextWindow/retry hardening) — full suite 155/155 green ×3 consecutive, zero debt waivers.
- Searchable multi-add team pickers (assignee-modal clone, own lazy chunk) on invite-form and member-edit with D-03 keyboard contract, plus the IN-02 derived i18n catalogue check replacing the 2030 pin.
- Columns button label collapses at phone width via the sibling hide-m pattern, phone-viewport overflow sweep (dashboard/members/governance) pinned green with zero overflow found, and the rename route now stamps updated_at = now() (IN-01) with a unit pin.

**Known gaps / tech debt carried forward:**
- Nyquist VALIDATION.md missing for phases 80, 81, 82, 84 (83 is a draft) — requirements were verified goal-backward instead; fill via `/gsd-validate-phase` if desired.
- Ship-gate e2e env now pins `SUPER_ACCESS=false` (milestone-close decision 2026-11-21): the suite tests pre-super-access tenancy semantics; the super-access default path is covered by unit tests (test/super-access.test.mjs) only.
- 20 artifact-audit items carried forward as acknowledged (suppressed in future audits); seed captured for next milestone: Super Admin console role-first listing (`.planning/seeds/super-admin-console-role-first-listing.md`).

---

## v3.1 Workspace Governance (Shipped: 2026-11-20)

**Phases completed:** 2 phases, 5 plans, 5 tasks

**Key accomplishments:**
- `WORKSPACE_CREATION` strict-token boot gate (unset=false fail-closed, boot-refuse on any other token) decoupled from `ALLOW_SIGNUP`, with operator-only closed-gate enforcement, `/api/config` boolean, and console-managed multi-seat operator promote/demote endpoints backed by transactional audit rows.
- Gate-aware client — gated users lose every creation surface and get an honest await-access page with a 15 s visible-tab-only poll that soft-enters the app once membership or operator rights appear; operators manage multi-seat operator identity from the console (D-90 inline-confirm promote/demote on the 78-01 endpoints, lastOperator 409 as a keyed toast), proven end-to-end in the browser on a closed-gate throwaway server.
- Soft-archive flag + operator-gated /api/auth/operator/workspaces route family (listing, archive/unarchive, empty-only delete with orphan dispositions, member reassign/release) behind the requireWorkspace archived funnel, proven by a 14-test RED→GREEN suite
- Operator governance page (every-workspace table with filter/segments, slug type-to-confirm archive/delete, orphan disposition modal blocking until every member is reassigned or released) backed by 46 new locale keys × 5 catalogues and an 8-assertion TDD client suite.
- operatorCard promote/demote/revoke UI relocated verbatim from Settings into the governance page as its Operators section — Settings stripped to zero remnants, Phase 78 endpoints untouched, full suite 1954 pass / 0 fail.

---

## v3.0 Access Control & Hardening (Shipped: 2026-11-19)

**Phases completed:** 3 phases, 7 plans, 10/10 requirements

**Key accomplishments:**
- Instance-level email-domain admission per the owner-validated SEED-261119-f3w door matrix — one shared canonicalizing funnel (`domains.js`), exact `Set` matching (never `endsWith` — verified bypass vector), tri-state env parse (unset = inherit/fail-open, empty = deny-all), `'*'` wildcard allow-all, zero new dependencies.
- Five decision points (DP-1..DP-5) across signup, invite create, fail-closed non-consuming invite accept, MCP invite, and OIDC JIT — each door checks exactly one list (invite-crosses-domains preserved); every refusal key landed in all 5 locale catalogues (en/fr/nl/de/es) in the same commit as the first emitting gate.
- Existing-account immunity proven by named contract rows: authentication never consults the lists, tightening never locks out members, and accept-time re-validation applies to ALL admits (Option B, owner-approved) with non-consuming refusals revived by loosening.
- Standing gates made honestly clean: lint exits 0 with zero suppressions added (hazard-safe per typescript-eslint #3456), 9/9 carried review advisories fixed with regression pins (ledger open: 0), and nl/de/es refusal rendering verified end-to-end in the built app — uncovering and fixing a real `LOCALE_CODES` production bug.

---

## v2.7 Installable App (PWA) (Shipped: 2026-11-19)

**Phases completed:** 3 phases, 7 plans, 9 tasks

**Key accomplishments:**
- Installable-app wire contract shipped: hand-written manifest.webmanifest served with `application/manifest+json` + `no-cache` via a 3-touch server.js diff, head tags in index.html, everything double-pinned by a static contract test and a live e2e header check.
- Five owner-approved opaque PNG install icons (any 192/512, maskable 192/512, apple-touch 180×180) rendered from favicon.svg's light-scheme palette plus the maskable SVG re-render source, frozen by a byte-level PNG contract test (exact IHDR dimensions, apple-touch opacity, manifest cross-check).
- Chromium install banner end-to-end as a lazy chunk — captured-event strip with prompt-from-gesture, 14-day localStorage cooldown, iOS boot-time hint pre-check, Firefox silence — proven by 20 node:test unit/contract cases plus a real-vite-build entry-delta gate (entry 495,560 vs 499,995 baseline, delta −4,435).
- Platform degradation matrix proven (iPadOS clause, Firefox silence, boot-shape pin) plus four Playwright journeys — stubbed-event EN→prompt, dismissal persistence across reload, FR after a real language switch, and an iOS-simulated boot that exposed and fixed a real checkIos() hydration race — 25 unit cases + 4 e2e green, zero new dependencies, entry untouched.
- onBip now survives the pre-hydration `beforeinstallprompt` race with a checkIos-shaped 300-frame rAF retry, proven end-to-end by a delay-free e2e scenario that is measurably RED against the old one-shot code, plus a single-clock-base cooldown boundary test.
- Automated sw-contract test proves `public/sw.js` is byte-identical to the Phase 48/59 contract (sha256 pin) and locks the single `navigator.serviceWorker.register` call site, `/sw.js` literal, `api.enabled` gate, both boot paths, and manifest↔SW scope agreement — zero production code changes.
- DEPLOY.md §18 documents the full PWA operator posture (root-domain-only, iOS manual A2HS, no-back-button stance, strictly-online, no-custom-SW rationale, Lighthouse troubleshooting) and 74-UAT.md carries 4 passed real-device test results — PWA-03 complete, v2.7 milestone accepted end-to-end.

---

## v2.6 Exports Verification (Test 11) (Shipped: 2026-11-18)

**Phases completed:** 3 phases, 11 plans, 9 tasks

**Key accomplishments:**
- Lifted the three subtask exclusions — Board lanes gain flat dotted-key child cards (counts = parents + children), Timeline gains parent-grouped DFS child bars with real-depth indent (depth+1) and per-bar status (statusLabelById retired), SHAPE_CAP 400 stays strict child-inclusive; CSV/MSPDI/Tasks-sheet/route untouched.
- one-line model fix (`due: s.due || t.due || ''`, exact mirror of the start inheritance on the previous line) + TDD pin rewrites so a manually-set subtask due wins in every export channel while due-less subtasks still inherit the top-level task due.
- Subtask meta cells now sit at the same horizontal px offset as the parent task's cells under each column header: one CSS rule (`padding: 0 8px` on `.subrow > .c-meta`) plus a grow-only source-contract pin, closing the cosmetic gap G-71-1 reported in 71-UAT.
- .subrow .c-status .stchip now carries the .pillbtn padding/height/radius contract (0 7px / var(--h-sm) / var(--r-sm)) so chip content sits at the parent pill's content x-position, pinned by 3 new grow-only e2e tests measuring inner chip content vs pill content-box edge on List, My Tasks, and depth-2.
- Wrapped the subrow assignee/priority/due cell content in a `.stpill` element carrying the parent `.pillbtn` padding/height/radius contract, and pinned the inner-content alignment metric for all three cells in the e2e spec on both call sites.

---

## v2.5 Template Polish & Import (Shipped: 2026-11-16)

**Type:** owner-directed quick work (no formal GSD phases — 67-05/67-06/67-07)
**Closeout:** verified_closeout (2026-11-16) — milestone audit PASSED (4/4 requirements, all gates green, UAT verified on the Docker server)
**Git range:** `v2.4..f99359c` — 8 commits, 27 files, +1068/−88

**Key accomplishments:**
- Subtask tree indent fixed at the root: the shared renderer now emits `--ind` and every surface ADDS it to its CSS base (`calc(base + var(--ind))`) — the list view's 64px base no longer pulls children left of their parent; the e2e asserts real content-box geometry (65-05).
- Template favourites shipped end-to-end: persistent `fav` flag through the sanitizer, star buttons in Settings, favourites-first in both "From template…" pickers, and a create-modal Favourites block that instantiates on one click (67-05).
- Template import from Markdown: a pure DOM-free parser (front matter, `##`/`###`/`####` nesting for both kinds, `+Nd` offsets honoring D-05/D-07/D-08) lands a draft in the ORDINARY editor — review before Save, funnel re-validation on save (67-06).
- Two complete downloadable per-kind examples (task: 3-level tree, offsets, priority; project: 4 tasks with 3-level nesting), each parse-verified; visible labels after owner UAT flagged the icon-only buttons (67-07).
- The six built-in starter projects became hideable via a `prefs.hideStarters` workspace toggle; Projet vierge (blank) always shows; onboarding untouched by design (67-07).
- Gate discipline discoveries documented: the icon scanner captures any bare quoted Lucide name (label keys must not collide — `importBtn`), and examples stay EN-only (no-French-byte build gate).

**Deferred:** Phase 65 UAT Test 11 (exports/MS Project real import) carried to backlog; lint baseline 15 pre-existing errors unchanged.

---

## v2.4 Automation & Productivity (Shipped: 2026-11-16)

**Phases completed:** 4 phases, 17 plans, 1 tasks

**Key accomplishments:**
- Proved the D-01/D-03 flat subtask-tree storage shape end-to-end — `{ id, parentId, position }` round-trips byte-identical through the mergeClientDoc whitelist sink, legacy docs heal lazily, crafted cross-task linkage never persists — with the shared DOM-free `subtree.js` module and the Wave-0 test harness all later plans extend.
- The server now owns tree legality — cycle/depth-violating restructures are rejected wholesale at the mergeClientDoc funnel with tx-atomic rollback and localized `subtaskCycle`/`subtaskDepth` codes — while completion cascades symmetrically at every level (D-14, reopen cascades nothing per D-13), deletion removes whole subtrees, and parent progress became a leaf-only rollup with zero double-counting at both duplicated definition sites.
- The multi-level subtask tree is now user-visible everywhere — drawer checklist, list/table subrows, board open-leaf badge with a popover checklist, and indented collapsible timeline bars with date inheritance — all through ONE shared recursive renderer ordered by the single `orderedSiblings` comparator, all progress leaf-based via the 65-02 rollup, collapse state session-only in `S.ui` (D-10).
- The subtask tree now survives every non-view surface — subtask titles are searchable on both backends through one byte-identical folded suffix and forget deleted ones on the next funnel write, exports walk the tree in (position, arrayIndex) order with per-level keys, true depth and MSPDI OutlineLevel, and MCP writeDoc faces the same subtree gate as the funnel while stripping members without losing tree shape.
- Exactly-once webhook delivery substrate — UNIQUE dedup_key claim, SSRF-guarded HMAC-signed fetch (redirect:'error' + 10s timeout), D-05 5-strike retry with Retry-After, D-07 7-day purge, and task.created wired doc-PUT → diff → in-tx claim → post-commit fire-and-forget.
- All 8 webhook events fire from their two emission sites (doc-PUT diff + runReminderPass, dedup-shared, no double-fire), whitelisted envelopes format into teams-adaptive / teams-messagecard / raw-json under a UTF-8-byte-measured 28 KB cap with truncate-and-deliver, real AAD `<at>` mentions resolve from `users.oid` persisted at Entra login.
- Owner/admin/leader-gated hook CRUD (create/list/edit/delete) with a server-generated secret returned exactly once, https/format/event-filter validation, D-06 health derived from dead deliveries, and a D-11 send-test endpoint riding the identical SSRF-guarded, HMAC-signed, 10 s-timeout delivery pipeline with an immediate visible result.
- Test webhook payload body rebranded from « gr8r » to « Projects Studio » in server.js, closing gap G-67-2 with green webhook suites (23/23)
- Scoped the WR-01 squeeze fix to `.page.flush .toolbar` ≤900px (POL-03/D-09) with a byte-level Wave-0 test, and formally accepted 64-VALIDATION.md per audit-milestone §5.5 (POL-04/D-10).
- Notification and digest emails moved from fire-and-forget to the Phase 67 claim-then-deliver machinery — a new `email_outbox` transport-claim table (byte-identical on SQLite+pg), claim inserts inside the semantic-claim transactions, and a `runEmailDeliveryPass` drain with webhook-identical backoff (1m→5m→30m→2h→8h), dead-state and 7-day silent purge.
- The mobile card stack (.mcard, ≤900px) now renders priority/due/estimate/progress as a pure function of the existing hidden[] view state — driven by the re-enabled cols popover — with status/title/key/assignees structurally exempt (minimum identity), proven by a dedicated 390×844 e2e.

---

## v2.3 Consolidation & Hardening (Shipped: 2026-11-15)

**Phases completed:** 3 phases (62–64), 9 plans
**Closeout:** verified_closeout (2026-11-15) — milestone audit PASSED
(`v2.3-MILESTONE-AUDIT.md`): 7/7 requirements satisfied, 5/5 cross-phase integration
chains wired live, 0 conflicts, 0 open artifacts. Zero waivers at close.

**Key accomplishments:**
- E2E readiness contract race-free: `/api/health` is the sole readiness owner, `assertServerUp()` is a fail-fast single fetch wired into all three fixture paths — zero ECONNREFUSED 127.0.0.1:4317, `reuseExistingServer`/retries/`gracefulShutdown` untouched
- The 9 drifted specs (french-overflow ×7 + locale:122) repaired against the lazy-chunk Settings contract via role-based queries (native `<select>` by its combobox role) and auto-retrying waits; shared `openSettings()`/`selectLanguage` helpers in setup.mjs so exactly one place knows the lazy-chunk contract
- VIEW-02 flake root cause proven with trace evidence (coordinate-click popover dismissal + un-awaited debounced `persistLiveView` PUT) and fixed at both sites: semantic Escape dismissal + `waitForResponse` arm-before-act — deterministic at retries=0 (10× repeat proof)
- Mobile hide-the-button contract: Columns popover hidden ≤900px by a generic `[data-pop='cols']` rule in the existing 900px tier; Option B band (641–900px card stack); desktop untouched (projects-table/saved-views specs green unmodified)
- Honestly usable card stack: wrap-everything CSS, zero horizontal overflow at 390×844 proven red→green by TDD, long-task truncation suite, toolbar flex-shrink fix (mode tabs were clipped at 390px); card template polish under the 500 kB chunk gate (498.11 kB)
- Close run: **115/115 e2e passed (6.9m), 0 failed, 0 flaky, VIEW-02 included**, unit 1524/1524, lint clean, chunk gate 498.11 kB < 500 kB (threshold untouched), EN+FR i18n green — zero waivers, zero D-16 fixes needed

---

## v2.2 Notifications, Search & Delivery (Shipped: 2026-11-14)

**Phases completed:** 6 phases, 19 plans, 14 tasks
**Closeout:** override (2026-11-14) — init.manager stale bookkeeping on phases 56-60
(STATE.md is source of truth, 6/6 Complete, each phase verified in session); no
v2.2 milestone audit run; 1 newly acknowledged deferred item (56-02 e2e 9 specs),
19 carried forward.
**Post-close fix:** notifyMembers duplicate-unread refresh ruling shipped `c03404a`;
lint baseline errors fixed `0ca7ff1` (lint fully clean at close).

**Key accomplishments:**
- D-02 500 kB build gate installed as a real-build test + async renderPage loader map splitting settings into its own chunk (entry 606,073 → 552,830 B)
- D-02 500 kB gate GREEN without touching the threshold: entry 552,830 → 499,780 B via design-system/members/activity/search lazy chunks + the seed-lazy migration (inline emptyState fallback, explicit async ensureSeedData)
- Content-hash staleness detection: every `vite build` stamps sha256 of dist/.vite/manifest.json, and e2e/server.mjs refuses to boot a stale dist fail-closed with `e2e: dist/ stale — run \`npm run build\`.` — proven by a three-case spawn test on the real wrapper.
- `saved_views` rows (sentinel name='') behind revision-free `/api/me/views` routes, a pure localStorage mirror for demo mode, debounced write-through on column toggle, and the idempotent boot sweep that moves legacy `doc.views` into owner-attributed rows and strips the field at all three sites — VIEW-01 proven end-to-end by 14 new tests.
- Server-guarded named views (≤20/member/key, 2 kB blobs, case-insensitive unique names, lenient old-schema loads) behind the `/api/me/views` routes, a lazy savedViewsUi popover that saves/applies/updates/deletes them with an explicit overwrite confirm, and the D-14 live-row reset completed server-side.
- `prefs.defaultPrivate` — an owner toggle that seeds `private: true` on newly created projects (client `createProject` + server `mergeClientDoc` parity, stored-doc reads only, explicit choice always wins), an informational Access-tab hint, zero changes to the visibility funnel, proven by 6 server pins and a full owner-story e2e.
- Contentless task_fts shadow index (FTS5 unicode61 remove_diacritics 2) synced in-transaction from both write sites (doc-PUT funnel + MCP writeDoc), membership-gated GET /api/workspaces/:slug/search route with byte-level-leak-proof per-hit filtering, and a conditional boot sweep that heals drift.
- Dialect-complete FTS on pg — `task_search_projection` (JS-folded plain text + `to_tsvector('simple')` + GIN) maintained by the same in-tx `syncTaskFts` path, implicit-AND prefix `to_tsquery` search with ts_rank + task_id tiebreak, boot-sweep healing — proven byte-for-byte behavior-identical to SQLite by the DBA parity suite ("elodie" finds "Élodie" on both backends), with zero extension dependencies (D-12).
- Entry-chunk-safe `searchTasksServer` (demo-gated, abortable, silent-degrading) with a 250 ms debounced AbortController dispatcher merging server tasks into the Ctrl-K palette's instant local list (deduped by id, local-first), and the /search page merging server-only rows into the existing task-row markup with hl() titles and plain-text snippets — all standing gates green.
- One-line guard fix releases the Ctrl-K palette's hybrid server merge into cmd mode, with a 5-case dispatch-matrix regression test locking the behavior (TDD RED→GREEN)
- push_subscriptions mirrored on SQLite+pg with endpoint-UNIQUE replace, env-overridable /data-persisted VAPID custody proven by a restart tracer test, fail-absent push-config, self-service subscribe/list/delete routes, web-push@4.0.0 exact-pinned, push_due re-livened per D-09.
- `sendPushFor()` mirrors the email gate order (self-suppression → per-type pref → memberCanReadProject at send time, never digest-suppressed, never MAILER-gated) at both fan-out sites, with the 404/410 same-pass row sweep, the 4096-octet payload budget proven with pathological FR titles, and a per-device test-send route riding the real payload path.
- Service-worker push handler with open-tab suppression + deep-link display, gesture-gated Settings opt-in with device list and per-device test push, owner UAT passed 6/6 on production.
- Two read-only routes in server.js — the admin-gated four-panel aggregate dashboard computed over the RAW stored doc (power-admin ruling, exact-403 matrix) and the member self-view of the Phase 52 visibility funnel (byte-level TRN-02 redaction) — locked by 34 new tests with hand-derived fixture expectations.
- The admin-only `/w/:slug/dashboard` lazy page (four panels rendered verbatim from the 60-01 aggregate, skeleton-then-fill, 30 s poll with abort + route-exit teardown, deep-linking rows, 24h/7d/30d activity selector) plus the Settings › My access self-view section reusing the Phase 52 reason vocabulary, proven by a Chromium e2e that walks the per-role story end-to-end.
- Test-first closure of all three Phase 60 verification gaps — bounded fetch kick (CR-01), poll re-entry restart (WR-01), and whitelist-before-parse ordering (WR-02) — each pinned by a regression test that failed on the pre-fix behavior.

---

## v2.1 Member & Project Experience + Export + Multi-assignee parity (Shipped: 2026-11-11)

**Phases completed:** 3 phases, 18 plans, 19 tasks

**Key accomplishments:**
- Per-team permission levels stored as `p.perms['team:'+teamId]` keys, enforced server-side through the doc-PUT funnel by `projectPermFor` on every content write, with the visibility oracle + client/MCP mirrors proven in lockstep.
- Invite email draft bound with a silent `data-in` binding, Projects chips feeding the invite scope, and the guest = exactly-one-project invariant enforced by one shared server validator across create/edit/accept — with D-06 disable+hint in EN+FR and the MCP invite-tool ceiling pinned by test.
- One `projectSettings` modal (General + Access tabs) replaces both projectModal and shareModal — per-team perm dropdowns on `p.perms['team:']`, full data-in discipline with per-field survival e2e in EN+FR, and honest concurrent-edit conflict surfacing.
- Projects table gains a Members count column and a per-row settings gear to the unified modal's General tab; the project page is reduced to exactly one labeled Share button opening the Access tab, with dead keys pruned and pins bumped in the same commits.
- Edit Team members box gains foldForSearch accent-insensitive search that never loses checked state; the owner's multi-team hint replaces the primary-team wording in EN+FR; the team page loses its invite button; the milestone i18n gate closes at 0 dead / 0 stale with the unit suite fully green.
- Ordered MSPDI XML serializer (exact schema order, five Text field IDs, estimate-grammar durations, resolvable finish-to-start links) wired into the route and modal with EN+FR catalogue; Microsoft Project open check left open as UAT per owner skip verdict.
- Read-time normalize migrates every task/subtask scalar `assignee` to an invariant-enforced `assignees[]` array (dedupe, junk/non-member strip, cap 5, scalar deleted), the write-guard re-derives `memberCanReadProject` per member over tasks AND subtasks, member removal sweeps arrays (empties stay `[]`), the reminder/digest passes read arrays per member, and assignment event logging is diff-based.
- Per-assignee reminder fan-out proven by test — five multi-assignee fixtures (mixed-TZ windows, prefs-off isolation, replay exactly-once, private-project read-check isolation, subtask-exclusion) over the fan-out loop 55-01 landed; server-side scalar `assignee` reads verified gone (only normalize migration input remains).
- Every client membership predicate, filter, group-by, sort and drag-drop path now speaks the `assignees[]` array — `includes(me)` membership everywhere, any-of filtering with an explicit `'none'`→empty-array sentinel, multi-assignee tasks land in every member's group, drag-drop replaces the array, and `assignableInProject` takes the array for the picker.
- The single-assignee pop is replaced everywhere by a chip-pattern search modal (draft in `S.ui.assigneePick`, data-in-bound search, `assignableInProject` candidate filter, cap-5 block with EN+FR hint), the confirm applies the whole draft as one array write, and removed assignees now get the `notif.assignRemoved` notification while untouched members are never pinged.
- The export model carries the full `assigneeIds` array per task/subtask row with comma-joined name cells (one row per task everywhere), per-member KPI/Members counts count a shared task once per member, and MSPDI emits one Resource per member plus one Assignment row per task×assignee pair in task-major order.
- Subtasks render and write `assignees[]` through the shared picker modal (avStack rows, first-name +N label, scalar reads gone), and subtask `start` dates work end-to-end — detail-view Start row, `substart` date pop with inherited tips EN+FR, promotion inherit, and export model rows writing `s.start || t.start` for MS Project.
- avStack(ids, 3) with an always-on overflow-chip tooltip replaces every scalar `av(t.assignee, …)` render across board/table/timeline/calendar/task-list/home/search/recents, with the 55-04 picker wiring and empty-assignee behavior preserved.
- Project-scoped invite accept no longer moves the workspace revision (bumpRevision:false), 409s recover by re-hydrating + resetDirty instead of dead-locking the 30s poll, and assignableInProject offers p.members grantees — the assignee-picker roster is live without reboot.

**Verification:** all 3 phases re-verified passed post-fix (53: 17/17 with 2 owner overrides · 54: 13/13 · 55: 8/8); requirements 13/13.
**Known verification overrides:** 5 newly acknowledged, 7 carried forward. Closeout type: override_closeout — the human Microsoft Project/xlsx visual check (54-05) remains open, owner-acknowledged ("no Project machine"), carried to the backlog alongside the round-3 UI-spec adjustments recorded in 53-VERIFICATION.md.

---

## v2.0 Project-level Permissions & Invitations (Shipped: 2026-11-09)

**Phases completed:** 4 phases, 17 plans, 10 tasks

**Key accomplishments:**
- 13-cell visibility fixture with a hand-derived (probed, anti-tautology) oracle, a green-today set-equality + byte-identity migration harness, a server↔MCP parity harness across every actor shape, and model-neutral 404 body-equality rows — all green against the unchanged old-model server, giving Plans 02/03 an independent verification oracle.
- Collapsed visibility to boolean-private ∨ access list across server + MCP mirror, retired every scope writer (route, invites, addMembership, promotion), and rewrote the suites to the collapsed model — 1079 pass / 0 fail with canaries unmodified.
- Repo-wide residual sweep cleared (one real code fix: mcp legacy `p.access` fallback deleted), permissions docs rewritten to the collapsed model, all five Phase 49 success criteria individually evidenced — 1079 pass / 0 fail, canaries byte-unmodified.
- The one-boot visibility sweep now detects the pre-Phase-32 scalar `p.team` marker, converts it with the retired 2eec642 semantics before the grants loop, and pins the materialized grant end-to-end with a new `p_legacyteam` fixture cell — closing verification gap CR-01 plus review warnings WR-01/WR-02.
- restoreTeamLinks now removes only p.members entries positively provable as team-derived (member_id → memberships.user_id → team_members ∩ restored teams), and the invite.project p.members grant runs for every successful accept (existing members keep their role).
- Share-modal private toggle made real end-to-end (two-state control, optimistic revert, doc-sync only) plus the two missing server capabilities — stored-prefs-only `permCreate` enforcement with a scoped keyed `projectCreateForbidden` refusal, and server-enforced creator-as-lead — pinned by 13 new authority-matrix/project-creation/team-link tests; full suite 1119 pass / 0 fail.
- The share modal gains a canManage-gated Teams section (invite list excluding linked teams, linked-teams note with remove, live-semantics copy, Member-level invites on doc-sync with snapshot revert), clients that lose a project render an honest localized not-found state via an applyDoc visibility-epoch marker, and restricted members get a disabled-with-tooltip create control whose refused attempts map the server's keyed `projectCreateForbidden` to a localized toast + optimistic-insert revert — 8 new EN+FR keys, full suite 1123 pass / 0 fail.
- The Settings > Permissions page is gone end-to-end (nav entry, case body, permGuests/permPublic toggles, 6 catalogue keys EN+FR) with permCreate relocated to Workspace > General under the phase-wide `=== true` polarity, unknown `?sec=` deep-links fall back to the first tab, and the i18n gate gains a dead-key detector — shape-based reference collection over src/ + server surfaces, gated into `i18n:scan`/`prebuild` — whose first sweep deleted 17 more orphaned keys (catalogue 1718 → 1701); full suite 1130 pass / 0 fail / 11 documented skips.
- Both permission domain docs rewritten to the shipped Phase 51 model (two-state share-modal toggle with optimistic revert, Teams section with live semantics and Member-level invites, the D-51-17 lead role mirroring `canManageProject`, permCreate as a real server-enforced setting, Permissions page removed end-to-end) with D-NN-tagged supersessions and file:line references verified against the live tree; all five roadmap success criteria individually evidenced; full suite 1130 pass / 0 fail / 11 documented skips and i18n gate fully clean.

---

## v1.10 Extensions & Adapters (Shipped: 2026-11-07)

**Phases completed:** 4 phases, 9 plans, 7 tasks

**Known verification overrides:** 1 newly acknowledged (phase 45 full-suite flake — resolved
non-issue, verified firsthand), 13 carried forward from prior closes (see STATE.md Deferred
Items). Phases 46/47 were branch-delivered (feat/mcp e541e45, fix/commands 62b1826) and
verified this session from backfilled retrospective artifacts.

**Key accomplishments:**
- Async dual-backend `db-adapter.mjs` — node:sqlite default with pg loaded via dynamic import only under `DB_URL=postgres://`, fail-closed boot probe that never leaks the DSN, and a test-pinned literal-aware SQL rewrite table neutralizing every SQLite-ism (D-02/D-04/D-05/D-06/D-09/D-10).
- Single pg-enabled Docker image (runtime stage now COPYs node_modules + db-adapter.mjs) with the D-12 COPY pin amended to match exactly, and DB_URL documented in .env.example + forwarded via docker-compose with the SQLite-default posture explicit.
- Boot path runs through the async `db-adapter` facade (`connectDb`/`initDb`), every SQLite-specific op is `sqliteOnly`-gated, and migrations, seed, auth, 2FA, OIDC, recovery, claims, scheduler and reminder/digest sweeps now run on awaited `db.get/all/run/tx` with `transaction()` retired.
- Every remaining db.prepare/db.exec callsite (85 sites + 18 async-rippled helpers) now runs through the awaited `db.get/all/run/tx` facade, the transitional prepare/exec shim is deleted, and the phase's D-05/D-10 gates are pinned by a permanent static-audit test suite.
- A 7-test POSTGRES_TEST_URL-gated matrix proves every critical path on live Postgres — boot+auth, second-boot row-identical no-op, D-04 fail-closed boot (closed-port child, DSN never printed), reminders_sent exactly-once, case-variant login, bigint epoch typing, prefs upsert, login_challenges round-trip — invisible (all skipped, exit 0) when the env is unset; the matrix immediately exposed and closed three real pg-only bugs (two SQL rewrites + int8 typing).
- Minimal notification-click service worker plus a `src/core/push.js` module delivering exactly one toast (visible tab) or browser Notification (hidden tab) per new gated mention/assign/comment row, with a per-user+workspace seen-set and session prime.
- Derived browser-blocked badge + requestPermission user-gesture pre-step in npToggle (one-time denied toast), poll permission memo that clears the badge without reload, catalogue at 1710

---

## v1.9 Digest Context & One-Click Unsubscribe (Shipped: 2026-11-07)

**Delivered:** digest emails are self-identifying and honestly unsubscribable — one email
per workspace with its name in the subject, "Project — Task" task lines leak-safe through
the memberCanReadProject funnel, hostile-name-proof RFC 2047 subjects, and RFC 8058
one-click unsubscribe via the codebase's first anonymous mutating route on a stateless
HMAC token. Shipped alongside: per-workspace logo and per-member timezones (canonicalizing
resolveTz funnel, per-member 09:00 windows).

**Phases completed:** 40-44 (5 phases, 13 plans — 40-42 = v1.9 REQs; 43-44 = v1.10 polish pulled forward)

**Stats:**
- 151 commits, 127 files changed (+15,075 / −1,039 lines)
- 5 phases, 13 plans; milestone audit: 6/6 requirements, 12/12 cross-phase wiring, 4/4 E2E flows, 0 blockers
- 3 days from milestone start to ship (2026-11-05 → 2026-11-07)
- Suite at close: 1042 tests, 1038 pass / 1 pre-existing environmental fail (totp-rewrap D-74) / 3 skipped; `npm run i18n:scan` clean

**Git range:** `0022125` (docs: archive milestone v1.8) → `d666a7d` (chore: deferred-items clean)

**Known verification overrides:** 4 newly acknowledged, 12 carried forward from a prior close (see STATE.md Deferred Items) — `override_closeout`; verification digests for Phases 40/41/43 were stale from intra-milestone source drift and were re-fingerprinted (all VERIFICATION.md files read `passed`); the milestone audit re-verified requirements, wiring and flows at HEAD (`v1.9-MILESTONE-AUDIT.md`).

**Key accomplishments:**
- `[WS]` digest subjects with "Project Name — Task Name" lines (SUBJ-01/02) — server-side project resolution, hiddenFor-funnel-safe degradation, single hardened `encodeWord` (C0 strip + RFC 2047 folding) across all four Subject call sites (SUBJ-03)
- RFC 8058 one-click: stateless HMAC token contract (UNSUB-01) consumed by `POST /unsubscribe/:token` (UNSUB-02) — 15-test response matrix, anonymous/sameOrigin-exempt/throttled/convergent, GET no-op, token never logged — with footer + settings re-subscribe preserved (UNSUB-03) and the DKIM caveat documented in DEPLOY.md §14
- Per-workspace logo: upload (magic-byte validated, role-gated), favicon fallback on every identity surface, digest header `<img>` with versioned absolute URL
- Per-member timezones: one canonicalizing resolveTz funnel, per-member scheduler windows, 418-zone static list + searchable combobox, dedup keys byte-identical under tz change; gap closure 44-04 funneled the admin doc-PUT path (WR-01) and canonicalized aliases (WR-02, A2 consciously updated)

---
## v1.8 Notification Sanity (Shipped: 2026-11-05)

**Delivered:** Every server-emitted notification renders in the recipient's locale, due-date reminders are capped at two per task, an opt-in 09:00 digest email replaces individual reminder emails, and a full cited notification audit (all rows `proposed`) gates any future trim work behind owner validation.

**Phases completed:** 36-39 (4 phases, 12 plans, 28 tasks)

**Stats:**
- 147 commits, 106 files changed (+11,768 / −951 lines)
- 4 phases, 12 plans, 28 tasks
- 2 days from milestone start to ship (2026-11-04 → 2026-11-05)
- Suite at close: 943 pass / 0 fail / 3 skipped; `npm run i18n:scan` clean

**Git range:** `4ed4c17` (docs: start milestone v1.8) → `02e9084` (docs: acknowledge D-12)

**Known verification overrides:** 1 newly acknowledged, 9 carried forward from a prior close (see STATE.md Deferred Items) — `override_closeout`; verification digests for Phases 36–38 were stale from intra-milestone source drift (incl. out-of-phase commit 7a7a423), all VERIFICATION.md files read `passed`, and the milestone audit re-verified 13/13 requirements, 11/11 cross-phase wiring and 4/4 E2E flows at HEAD (`v1.8-MILESTONE-AUDIT.md`).

**Key accomplishments:**
- Locale-parameterized `tFor()` translation core with t() delegation, Intl-failure degradation and locale clamping, plus 15 `notif.reminder.*` / `notif.email.*` server keys landed in identical EN+FR flat catalogues.
- Recipient-locale notification emails — server.js boot-registers the shared FR catalogue, resolves `u.locale` on the authority query and passes `msg.locale` into a fully tFor-rendered `buildNotifMessage` frame (greeting/verb/sentence/openTask/button/footer), with reminders getting their own keyed by-label, verb and subject; FR and EN recipients of the same workspace notification get their own language in one run.
- Reminder rows now store `key` + send-time `vars` snapshot alongside the unchanged English snippet, and the inbox localizes keyed rows per viewer locale (sentence AND preview) with byte-identical legacy rendering and snippet fallback for unknown keys.
- The i18n build gate now covers the server side — every t/tFor notif.* literal in server.js/mailer.js must resolve in en.json AND fr.json, and the notif.* namespace is parity-checked both directions, so a missing FR key or drifted catalogue entry fails `npm run i18n:scan` (SC-4) while the src-side scan output stays byte-identical.
- Opt-in daily digest — one localized 09:00-window email per member listing due-today + overdue tasks with deep links, exactly-once via a `ws:{userId}:digest:{localDate}` ledger claim, proven by a 5-test integration suite on the reminder-pass harness.
- Digest users lose individual reminder emails at the fan-out (email-only — rows/push/mentions intact) while `email_digest` becomes a real undefined-falsy opt-in with D-13 replace-framing settings copy in EN+FR.
- Recipient-scoped digest filter (`t.assignee === r.member_id` gate) closing the CR-01 confidentiality leak, proven red-before/green-after by a multi-member CI pin, plus WR-02 tautology cleanup
- docs/notification-audit.md — full cited notification audit (six type sections, RFC 8058 decision with DKIM split), every trim recommendation `proposed` pending owner validation

---

## v1.7 Team Visibility & Hardening (Shipped: 2026-11-04)

**Phases completed:** 4 phases, 12 plans, 13 tasks

**Key accomplishments:**
- Team intersection (`project.teams ∩ member.teams ≠ ∅`) now opens projects through the single `hiddenFor()` funnel via one shared `memberCanReadProject` helper also adopted by the reminder pass and email mirror — purely additive reach, byte-identical 404s preserved, MATRIX extended with team cells across doc-get/file/reminder/fanout/doc-put families.
- sameOrigin guard ordered FIRST on the invite-accept route (HARD-01/D-08), a shared `firstForwardedValue()` helper closing the multi-value x-forwarded-host gap (HARD-05/D-07), and a structural silent `{name,email,password}` whitelist with spoof pins (HARD-04/D-06) — 7 new tests, full 824-test suite green.
- both `firstWorkspace()` invite twins fail closed in one commit (accept 410 `workspaceGone`, SSO twin consumes the dead invite and lands the generic `/login?sso=error`), and link-only admin/owner invites are now impossible at creation (400 `inviteAdminEmailRequired`), harmless at accept (403 refusal), and extinct in stored data (update-only boot sweep) — with the code catalogued EN+FR and 5 new pins.
- Per-user notification preferences as SQLite rows keyed (workspace_id, user_id): single getUserNotifPrefs accessor, GET/PUT /api/me/notif-prefs with a 17-key whitelist, notifPrefs stripped from documents both directions, and reminder/email consumers resolving prefs per recipient.
- One-time guarded backfill `migrateUserNotifPrefs` — a structural clone of the migrateTeamMembership recipe that copies workspace-doc `notifPrefs` into a user_notif_prefs row for EVERY member (D-09) and deletes the doc field in the same `begin immediate` transaction (D-11), gated on a pre-migration backup — plus byte-identical-second-boot, later-joiner, corrupt-doc and SETTINGS-03 invoices pins.
- Recent-search redaction rebuilt on a tokenized matcher (src/lib/redaction.js): full-token NFC+lowercase intersection replaces substring includes, pinned by a 22-test table suite, the D-13 end-to-end scope pin, the D-15 workspace-wide pin, and the CHANGELOG SEARCH-01 limitation note.
- One branching persistence adapter for per-user notif prefs — per-workspace localStorage in local mode, PUT /api/me/notif-prefs in API mode — with the seed block removed and legacy client snapshots stripped so the doc field can never resurrect.
- GET-on-open hydration of stored notification prefs via a pure mergeNotifPrefs helper, wired at all five API-mode workspace-entry paths so an unchecked pref survives F5.
- Closed the F5-reload gap — the /w/<slug> boot routine in main.js now awaits hydrateNotifPrefs after hydrateFromServer succeeds, so an unchecked pref stays unchecked after reload in API mode, pinned by a static sweep test.
- delTeam's toast undo now awaits one doc push (new exported `pushNow()` in store.js) then replays each affected member's union team set through `api.setMemberTeams`, re-creating purged `team_members` rows without erasing newer changes.
- Forward MASTER_KEY_PREVIOUS through docker-compose.yml via the optional `${MASTER_KEY_PREVIOUS:-}` form, proven by a parse + two-case `docker compose config` test, with a DEPLOY.md §14 compose rotation walkthrough.

---

## v1.6 Team Access & Federation (Shipped: 2026-11-02)

**Phases completed:** 4 phases, 17 plans, 13 tasks

**Key accomplishments:**
- `team_members` join table is the single membership authority — guarded backfill
- every client roster/mention/picker surface now reads the projected `teams[]`
- invites now carry a full team set — `invites.teams` JSON column backfilled from
- Wired `memberInProjectTeams` into assignment surfaces via new `assignableInProject(m, p, currentAssigneeId)` predicate — assignee, subassignee, and ctx-menu pickers now exclude out-of-set members while keeping the current assignee visible.
- Membership/invite JSON scope columns + the shared `projectScope`/`hiddenFor` predicate funneled into both `redactDoc` and `mergeClientDoc`, with an admin-gated whitelist-validated scope route — proven end-to-end by a tracer slice (set → read filters → write reserved).
- The D-03 grant inversion (scope OPENS private projects — visible ⟺ in scope for scoped members) riding the single `hiddenFor` funnel, the file-serve by-id side door closed with byte-identical 404 `fileNotFound`, and the named table-driven 404-matrix per endpoint family.
- The scope predicate runs through every send-time resolution point — the server reminder pass, the defensive email mirror, the server-side assignee write-guard (400 `assigneeOutOfScope`), and the advisory client emit pre-filter (`memberScopeEligible`) — so a scoped member is never assigned, mentioned, reminded, or emailed about out-of-scope content.
- Invitations now carry a validated scope (`invites.scope`) that lands on the membership at acceptance, the guest collaborator model rides viewer + exactly-one-project (server-enforced `guestSingleProject`, private projects included via the D-03 grant), and both admin UI surfaces — invite form scope section and member modal scope editor — express the same id-based scope model with EN+FR strings at write time and no scoped-member self-indicator.
- Hand-rolled Entra OIDC authorization-code flow (confidential client + PKCE S256, RS256 id_token via JWKS) over node:crypto only — two no-oracle routes in server.js with the verbatim login session-mint, an additive oidc_identities table, oidcEnabled ground truth in /api/config, and a mock-IdP integration suite proving the whole path plus the D-02 env-gating matrix.
- Pinned-tenant verified-email linking (tid match + non-guest shape + email claim) with guest-shape rejection and a unique-index race backstop in the callback, JIT default-role clamp test-pinned at readConfig, and a 13-row table-driven SSO-08 matrix proving every tamper/claim vector fails closed with no session minted.
- The OIDC callback now stops at the verbatim D-68 challenge for TOTP-enrolled accounts (challenge row + cookie, NO session, 302 → /#tfa; the unchanged /api/auth/tfa/login completes it), and JIT provisioning reconciles pending invitations — auto-accepting a single unexpired invite through the verbatim acceptance recipe, surfacing (never mass-accepting) multiple, ignoring expired — pinned by 6 new test rows.
- With `OIDC_SSO_ONLY=true` the password door is a bare 404 (never 403-with-message, auth family intact, fully reversible with password_hash retained), the Microsoft button renders on login + join surfaces strictly from `/api/config` ground truth, all callback failures surface one generic `page.auth.ssoError` banner, the `/#tfa` and `/#invitations` fragments are wired into the SPA, and DEPLOY.md makes Entra deployment self-serve.
- Removed the parsed-but-never-consumed `OIDC_DEFAULT_ROLE` env var end-to-end (oidc.js config + factories, server.js env doc, DEPLOY.md contract, 8 clamp unit tests) per D-05's locked bare-account model, and recorded the required override on plan-02's SSO-04 must-have truth.
- Replaced the A2 tenant-vouching approximation with the literal `email_verified === true` claim — SSO linking, JIT provisioning and invite reconciliation now all fail closed to `/login?sso=error` for unverified-email tokens, pinned by 3 new negative tests and documented for operators.
- `totp_factors` single source of truth with one-time boot copy (D-06/D-09), a shared `verifyTotpAgainstFactors()` helper converted into the login second step, and a localized factor list in the existing settings 2FA card.
- All tfa step-ups and the enable challenge verify through the `totp_factors` single source of truth, plus the three factor-lifecycle routes — enroll (password + existing-factor code + required label), enable (staged secret, per-factor baseline, transactional insert), and remove (survivor-code guard, verbatim disable teardown for the last factor).
- The settings 2FA card gains the full factor lifecycle — localized list rows with relative last-used, the "Add factor" staged wizard (required naming → password + existing-factor code → QR/verify), and a per-factor remove confirm echoing the factor name — completing TOTP2-02/TOTP2-05 and the EN+FR i18n gate.

---

## v1.5 Reliability & Rotation (Shipped: 2026-11-01)

**Phases completed:** 5 phases, 17 plans, 13 tasks

**Known verification overrides:** 5 newly acknowledged, 3 carried forward from a prior close
(see STATE.md Deferred Items). Verification digests for phases 23–26 are stale (shared files
touched by later phases); final-tree evidence from Phase 27 verification (11/11) and the
v1.5 milestone audit (tech_debt, 15/15 REQs, integration 6/6, flows 5/5).

**Key accomplishments:**
- /w/:slug/task/:key now lands on the existing task drawer over the project board with the URL persisted across reload, unknown/hidden keys get the localized not-found toast, and every notification email links to APP_URL + /w/:slug/task/:key — proven by 4 e2e scenarios (EN+FR), 6 node tests, and a 575/575 full suite.
- A signed-out visitor hitting /w/:slug/task/:key gets the sign-in view with the path carried via ?next= and lands on the exact task after sign-in; the open-redirect guard is pinned by tests at both carry sites.
- Every SPA view now mirrors into browser history — go() pushes per-view URLs (/w/:slug/inbox, /project/:key, /task/:key…), one boot-time popstate handler restores views through the deep-link resolver with { back: true }, and closing the task drawer pushes the underlying view URL so Back re-opens the task.
- queueNotifEmails now resolves the byline and recipient email from the memberships⋈users authority rows (workspace-scoped), so account-backed authors show their real name instead of "Un membre" and account-backed recipients are never silently skipped.
- /w/:slug/team/:id is now a first-class deep link — urlForView() emits the keyed team URL and applyDeepLink resolves it (unknown ids land home with no oracle, bare /team shows the list) — closing the last lossy URL from 23-04.
- Relaxed the audit-trail client gates (fetch + card mount) so workspace admins see their workspace-scoped revoke rows on Settings → sessions, with the server-contract pinned by a cross-membership test — closing UAT gap G-24-5.
- Boot-time TOTP re-wrap rotation: two env vars + one reboot converges every old-envelope 2FA secret to `v2:<new-key-id>` — idempotent, transactional, backup-guaranteed, with no 2FA re-enrollment (KEY-03)
- DEPLOY.md §14 "Key custody & rotation" — a copy-pasteable operator lifecycle (generate → inject → rotate → verify 0 stale → roll back → converge → compromise policy) with every command pinned to server behavior by doc-parsing parity tests (KEY-04)
- DEPLOY.md §14 now stops a broken keyring BEFORE rotating — image-currency grep (`migrateTotpReWrap ≥ 1`) and key-id coverage (`id(MASTER_KEY_PREVIOUS)` vs DB-stamped `v2:` ids) — and a no-data-loss recovery note covers the D-K7-without-re-wrap signature (closes gap G-26-1)
- Clock-injectable `runReminderPass()` in server.js — 09:00 workspace-local window scan with transactional exactly-once dedup in a new `reminders_sent` table, `by:null` reminder rows riding the existing `queueNotifEmails` pipeline behind the `email_reminder` gate, boot catch-up + 60s unref'd tick that never writes off-hour (13 new tests, full suite 646 green).
- Three notifPrefs reminder toggles (email_reminder/due_reminder/past_due, all ON by default for new and legacy workspaces via bootstrap defaults + a normalize-on-read merge) rendered through the existing Settings tog/np save path, plus inbox filter chips and guarded system-actor rendering for the two reminder types with complete EN+FR catalogue entries (8 new keys).

---

## v1.3 Auth Hardening (Shipped: 2026-10-28)

**Phases completed:** 6 phases, 19 plans, 29 tasks

**Known verification overrides:** 0 unresolved; stale verification digests for phases 14–17
(shared files touched by later phases) accepted with final-state evidence from Phase 18 and
the milestone integration check; 3 deferred items acknowledged as documented dispositions.

**Key accomplishments:**
- 13-DECISIONS.md: the canonical D-01…D-17 citation target for Phases 14–18, carrying the code-verified stub diagnosis and all four pinned decision areas plus the Phase 14 removal scope
- 13-DECISIONS.md now cites to one answer on both verification gaps: D-04's replay-guard column lands in Phase 14 (AUTH-02 migration) with Phase 16 owning the guard behavior, and D-13's generic-copy override covers the existing server.js:1235 429 string itself; 13-01-SUMMARY.md's citation count corrected 11 → 16 with erratum
- Central mid-session 401 intercept in api.js call() funnels every revocation 401 (code signInRequired) through the single registered signOutRevoked teardown — honest signedOutElsewhere toast, full sign-out, login screen — with a once-per-revocation latch, boot-guard, and re-arm.
- Rewrote the falsified `settings.pw.done` banner copy in EN/FR to state that other sessions were signed out, and added a substring-level honesty regression guard.
- password-correct logins on 2FA accounts now stop at an inert 5-minute challenge (`pending2fa` + separate `projects_tfa_challenge` cookie); only a live TOTP or a burn-once recovery code on the new `POST /api/auth/tfa/login` mints the session — atomically, inside one shared throttle budget, with generic lockout copy.
- a correct password on an enrolled account now parks the client on a dedicated full-screen `s === '2fa'` card — masked email, one dual-shape code field, no persisted pending state — and a correct TOTP/recovery code enters through the same post-success landing as any login, with an honest post-landing report when a recovery code was burned.
- WR-01/WR-02 client state fixes for the 2FA login flow — the auth card resets before finishLogin and stale recovery-toast state can no longer survive a login — pinned by a 4-test source-structure regression suite
- Chromium proof of the three auth flows — full 2FA login (TOTP computed locally via totp.js + recovery-code burn with the honest once-only toast), session revocation and password-change revocation with the signedOutElsewhere teardown — parametric EN + FR, 10 new tests inside flows.spec.mjs
- Post-17 schema parity for login_challenges (the real pending-2FA surface — no sessions.pending_tfa column exists), a no-filter walk of every workspace document proving zero auth-bearing keys, and a second-boot snapshot extended to sessions rows + login_challenges count/pragma/DDL — D-78/D-79 discharged inside test/migration.test.mjs.
- Evidence-audited the full pitfalls checklist (22+13 rows, all green, IN-02 filed as backlog), ran the human real-device UAT — 3/3 PASS across Google Authenticator, Microsoft Authenticator and a live 2FA login — and closed with a fully green gate (526/526 unit, lint, format, build incl. i18n-scan, 55/55 e2e).

---

## v1.2 Localization (Shipped: 2026-10-25)

**Phases completed:** 8 phases, 50 plans, 68 tasks

**Key accomplishments:**
- A leaf `t()` layer over JSON catalogues, with the escaping, plural and build contracts pinned by 16 tests before a single string moves.
- The catalogue contract as 23 named tests: the markup-injection lint, the key and plural shapes, the placeholder parity, the registry agreement and the zero-dependency guard.
- The build layout became a contract: the French catalogue travels as its own chunk, an English-only build carries none of its bytes, and no catalogue key can add an icon to the bundle.
- The stored `'MMM d'` now means "follow the locale": the date and time settings rows offer an `'auto'` option, its preview is computed by the locale's own formatter, and the sentinel reaches the preference bag verbatim so it survives the first save.
- The last nine uses of the English `MON`/`MONL`/`WD`/`WDL` arrays now read the locale through `monthName()` and `weekdayName()`, the arrays are deleted, and every English header — `Sun`, `Su`, `October 2026`, `Friday, July 24`, `Jul 24` — is byte-identical to what it was.
- "elodie" now finds "Élodie" in the global search and in all nine filters — one `foldForSearch()` helper folds both sides, `hl()` maps its `<mark>` window back to the original characters, and the sort order is byte-identical (no `Intl.Collator` anywhere).
- The sixteen `n > 1 ? 's' : ''` expressions became sixteen catalogue plural objects selected by Intl.PluralRules, with the English rendering byte-identical and no hand-written plural rule left under src/
- auth.js, design-system.js and settings.js swept into the catalogue — 551 findings extracted across 482 new keys (719 → 1201), allow-list 874 → 381, scan 0 violations, all gates green
- The modal, confirmation and accessible-name half of `src/actions/actions.js` plus the six other action modules now read the catalogue — 109 literals extracted, the scanner reports zero findings for all seven files, and the machine identifiers (`data-a`, route ids, keyboard keys) are byte-identical
- The stored vocabulary now displays through the catalogue while the document keeps holding `backlog`, `todo`, `urgent`, `design` and `Owner` untouched — the display is an id-keyed `t()` lookup behind lazy getters, the core modules and the three feature modules carry no user-visible literal, and the allow-list shrank 1383 → 1299 with the scan green at 0 violations
- The task list and the five overlays now read the English catalogue — 425 literals swept, the stored permission names stay the values the document holds while only their display is a catalogue value, the action keys and icon names and sort keys stayed machine, and the allow-list shrank 1299 → 874 with the scan green at 0 violations
- The thirteen remaining page modules — activity, 404, favourites, home, inbox, members, my tasks, notifications, overview, project, projects, search and tasks — now read every heading, subtitle, empty state, form label and accessible name from the catalogue through 184 new keys, the allow-list shrank by exactly the 266 literals the wave extracted (381 → 115), and the scan is green at 0 violations
- Implemented `has()` and `tErr()` in `src/core/i18n.js` with parameter interpolation and integrated them into `src/core/api.js`, closing out the ERR-02 error-code contract.
- Activity journal stores machine verbs + structured extras end-to-end: priority as tracer slice, full 25-writer expansion, and unified drawer rendering — with D-06-equivalent filter classification over legacy + machine vocabularies.
- actExtraHtml drops legacy string extras instead of leaking them, the demo seed carries 4 structured extras, and the Projects filter selects project creation from both vocabularies.
- The keyboard-hint modifier became a lazy getter evaluated at render, the duplicated escaping table collapsed into the escHtml re-export, and uid() moved to crypto.getRandomValues with 200-call uniqueness pinned by a test.
- The 16-route overflow spec now carries a 21-route French sweep — every route first proves a catalogue-driven French marker, then proves zero English-catalogue-value leaks across text nodes, `aria-label`, `data-tip` and `document.title`, hidden nodes included.
- Two node:test contract pins now make the phase's already-true properties regression-proof — the i18n allow-list must stay exactly `[]` with the scan exiting 0 on the live tree, and package.json must carry no `dependencies` key with the Dockerfile runtime stage staying bare node + su-exec + four app COPY targets.
- A `docker-build` CI job builds the image, serves it, resolves the French catalogue chunk dynamically from the served assets and asserts French content; a Chromium e2e proves the server-less demo renders French and that the EN↔FR switch survives a reload through localStorage.
- Docs state the D-13/D-15 boundary (interface en+fr; demo seed and prototype pages not; four languages absent), the 1.2.0 draft release notes, and the new `docker-build` CI job — with the version bump and tag deliberately deferred to milestone close.
- Raw-body `POST /w/:slug/files` streams real bytes flat to `DATA_DIR/files/<id>` behind sameOrigin + member auth, size-capped mid-stream by `MAX_UPLOAD_MB` (default 25) with a 413 `uploadTooLarge` stable code — proven by real-server integration tests.
- `GET /w/:slug/file/:id` serves stored bytes to workspace members behind the D-06 fixed-mime inline/attachment policy with Accept-header SPA negotiation (D-13), and the doc-PUT handler now unlinks dropped file binaries after commit (D-04) — no orphans, no existence oracle.
- `handleFiles` now uploads real bytes over XHR with real progress (the simulated timer is gone), failures toast the stable error code and leave no record, the preview modal renders real bytes (`<img>`/native `<iframe>`), and the copied `/w/:slug/file/:id` link opens that modal inside the SPA while the server serves bytes outside it.
- the i18n/error-code contract verified green over the whole phase, `MAX_UPLOAD_MB` documented for operators with `DATA_DIR/files/` backup guidance, the retired "file contents are metadata only" limitation retracted, and the full phase gate (build + 442 tests + 43 e2e) passing.
- `/w/:slug/file/:id` is now byte-only (no Accept:text/html SPA branch), and both « Copier le lien » entry points put the identical published URL on the clipboard — the PDF iframe renders and a top-level paste delivers the bytes.
- `/api/config` now discloses `maxUploadMb`, `api.init()` carries it into client state, and the dropzone hint in both locales interpolates the live knob (`{n}` placeholder at files.js:42) — an operator who turns MAX_UPLOAD_MB sees the cap they turned; the hardcoded 250 is unreachable, pinned by integration + e2e proofs.
- Byte-range serving (206/416) in serveFileBinary plus a ~70vh PDF preview iframe close the Firefox stall/clip, and anonymous file-URL navigations now land on the login page with a path-preserving return trip — with the D-05 no-oracle, the D-06 header map and the iframe/fetch 401 contract intact.
- PDF previews widen to a 900px `.modal.xl` whose iframe crosses pdf.js's 750px Firefox toolbar breakpoint, and a PDF-only footer Download button provides a viewer-independent save affordance — with images, other preview types, the byte-only route and every locked D-03/D-05/D-06/D-09 contract exactly as they were.

---

## v1.1 Multitenant (Shipped: 2026-10-22)

**Phases completed:** 4 phases, 7 plans, 10 tasks
**Requirements:** 8/8 validated (R1–R8) · **Audit:** `tech_debt` — no blockers
**Releases:** 1.1.0 (milestone), 1.1.1 (patch, the three revision fixes)
**Archive:** `milestones/v1.1-ROADMAP.md` · `milestones/v1.1-REQUIREMENTS.md` ·
`milestones/v1.1-MILESTONE-AUDIT.md` · `milestones/v1.1-phases/`

**Delivered:** a workspace is a real tenant. It has its own row, its own unique slug, its own
document and its own URL (`/w/:slug`); an account can belong to several workspaces with a role in
each; every API call is authorised against the caller's membership of that workspace; and a
private project is redacted on the server, so a member who is not on it receives no trace of it
and cannot write to it. Existing installs migrate in place with a backup, and the milestone ships
with a real test suite: 50 `node:test` cases and 6 Chromium tests against real `server.js`
processes and real SQLite databases, wired into CI.

**Key accomplishments:**

- A workspace is a row with a unique slug and its own document; the document is redacted on read
  and merged on write, so a redacted client cannot delete or rewrite what it cannot see.
- The membership table is the single source of truth for access. Roles, status, removal, leave,
  invites, the plan and workspace deletion all go through dedicated endpoints, and the roster is
  repaired on read rather than trusted from the document.
- The migration is proven against the exact pre-tenancy schema: one backup before any rewrite, the
  workspace derived from the old document, members and invites linked, and a byte-identical
  second boot.
- A Chromium suite boots its own throwaway server and proves two-tenant isolation and
  private-project invisibility in a real browser, and CI runs it as a required job.

**Found by the milestone audit and fixed in 1.1.1:**

- Three defects in one family: the workspace revision moved without the client being able to
  follow it, so the next write was rejected with `409` and dropped while the interface still
  announced it. The triggers were a role or plan change, an invite accepted in another session,
  and a restart. Each fix has a regression guard that fails without it — server, client and
  browser.

**Known gaps (deferred, tracked in the audit and in `PROJECT.md`):** the browser URL is
write-only, two routes and eight client exports have no caller, the invite-accept route has no
`sameOrigin` check, a guest profile can be spoofed by an admin, a link-only invite can carry the
admin role, the recent-search redaction is substring-based, and eight UI flows are still unproven
by an automated test.

---

## v1.0 Initial release (pre-milestone)

Single-workspace Projects Studio: dashboard, inbox, my tasks, projects with board / list / table /
calendar / timeline / files views, members, teams, activity and settings, served by a single
Docker image behind Traefik.
