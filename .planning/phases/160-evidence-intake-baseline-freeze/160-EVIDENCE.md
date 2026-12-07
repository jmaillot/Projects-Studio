# Phase 160 — Evidence Intake Manifest (append-only, D-03)

Measured at HEAD: `5dc6e7e2a947fb67e366d47814dac0fac999de5e`
Frozen candidate pin: `7a6eb2a458c49b6a02018fb645d1b6a8ab9dd046`

## Header identity facts

| Row | Value | Result |
|-----|-------|--------|
| Candidate→HEAD correspondence (D-05) | `git diff --exit-code 7a6eb2a458c49b6a02018fb645d1b6a8ab9dd046 HEAD -- . ':!.planning'` | exit 0 — MATCH (integrated non-planning tree equals frozen candidate) |
| Toolchain: node | v24.21.0 | recorded |
| Toolchain: git | 2.53.0 | recorded |
| POSTGRES_TEST_URL | unset | recorded (service opt-in absent) |
| MINIO_TEST_URL | unset | recorded |
| VSFTPD_TEST_URL | unset | recorded |
| SAMBATEST_URL | unset | recorded |
| SAMBATEST_SMB3_URL | unset | recorded |
| GOLDEN_CAPTURE | unset | recorded |
| GSD_WAL_TRACE* | 0 matching env vars — all unset | recorded |
| Zero-execution attestation (D-04) | No `npm test`, no test driver, no audit driver invoked during intake. Digest recomputation used `sha256sum` and `git show | sha256sum` only. | ATTESTED |

## Assumption delta decision (orchestrator assessment, verbatim)

```
noun: n/a (no identity-model change in phase 160)
decision: no-change
rationale: detector fired on the word "another" describing parallel fix lanes in the goal prose; no core assumption loses a monopoly — lane independence is process isolation, not a second platform/tenant/source-of-truth.
```

## D-18 mapping table — 159-LEDGER sealed items

Format: Source link | Resolved path | Recomputed sha256 | Result

| Source link | Resolved path | Recomputed sha256 | Result |
|-------------|---------------|-------------------|--------|
| 159-LEDGER §D89 d89-attempts.jsonl `b9d08214…` | `.planning/milestones/v3.23-phases/158-d-89-wal-dispositions/evidence/d89-attempts.jsonl` | `b9d08214ef7951b5022e192b052ca651f10796b17de9b6ae109e9b6d8f54cdf2` | MATCH |
| 159-LEDGER §WAL wal-qualification.jsonl | `.planning/milestones/v3.23-phases/158-d-89-wal-dispositions/evidence/wal-qualification.jsonl` | `360382565c131afb49caad5ead7b182edfff5869cc5d243bcd57e3882c08e566` (full value; ledger cites by link only) | MATCH (hash-linked, no sealed digest to contradict) |
| 159-LEDGER §D89 d89-qualification.jsonl | `.planning/milestones/v3.23-phases/158-d-89-wal-dispositions/evidence/d89-qualification.jsonl` | `f1412877a70b4359a064298ac8e7b012d436a4241b73a2b922c259fc3468d8c3` (full value; ledger cites by link only) | MATCH (hash-linked) |
| 159-LEDGER §WAL wal-attempts.jsonl `3c3800d1…` | `.planning/milestones/v3.23-phases/158-d-89-wal-dispositions/evidence/wal-attempts.jsonl` | `3c3800d1e868b02be1629edb698e3144cd744e98e7fc6399417af97b706d4770` | MATCH |
| 159-LEDGER §WAL WAL-SEQ stdout `cb662416…` | `.planning/milestones/v3.23-phases/158-d-89-wal-dispositions/evidence/wal/raw/WAL-SEQ/stdout.tap` | `cb6624164d74dc6f5be0e3d4a208ba9d5a39eef5bb8a299d720c119cb0ae3c60` | MATCH |
| 159-LEDGER §WAL WAL-SEQ jsonl `e4cdbe97…` | `.planning/milestones/v3.23-phases/158-d-89-wal-dispositions/evidence/wal/raw/WAL-SEQ/wal-trace-runs.jsonl` | `e4cdbe97e690bfe447ddb4cdd01d04f9cbd6ca20ec9e94caedc8bf149cff942d` | MATCH |
| 159-LEDGER §WAL WAL-PAIR stdout `4f44e471…` | `.planning/milestones/v3.23-phases/158-d-89-wal-dispositions/evidence/wal/raw/WAL-PAIR/stdout.tap` | `4f44e47123941d8ec9b40cb2837b72914f0fd12fee0fe787e7bc9cd8c5462c50` | MATCH |
| 159-LEDGER §WAL WAL-PAIR jsonl `e924dcb0…` | `.planning/milestones/v3.23-phases/158-d-89-wal-dispositions/evidence/wal/raw/WAL-PAIR/wal-trace-runs.jsonl` | `e924dcb07f173b4babd10189aaed943d3e7369e0051802d12b9dddb2809f1260` | MATCH |
| 159-LEDGER §D89 receipt `6471a6e8…b851` | `.planning/milestones/v3.23-phases/158-d-89-wal-dispositions/evidence/d89-checkpoint-DEC-158-D89.json` | `6471a6e86e66938e0a5405b5e3718d5fe77391e15eda968fed143bbfd1a1b851` | MATCH |
| 159-LEDGER §D89 `evidence/d89/raw/` 31 hash-linked slot dirs (per-slot stdout+stderr sha256 recorded in `d89-attempts.jsonl` `rawRefs`) | `.planning/milestones/v3.23-phases/158-d-89-wal-dispositions/evidence/d89/raw/<slotId>/{stdout.tap,stderr.txt}` | 31 slots × 2 files = 64/64 recomputed digests equal the per-slot recorded values (scripted comparison, zero mismatch, zero missing) | MATCH |
| Phase 158 handoff: server.js `d2c19158…76144` (prefix in 158-04-SUMMARY.md; full value derived from 157-QUALIFICATION.md:46 / 156-QUALIFICATION.md qualify-intent — Assumption A3) | `server.js` at the original ref `67670df1e8ef7be04671be58cd891f18aacab057` (FLK-05 fix SHA tree, where the handoff digest was sealed) | `d2c191585ade830467c94e4b90186f273cee6876af13cb199d85150b72a76144` (`git show 67670df1:server.js \| sha256sum`) | MATCH at original ref |
| Phase 158 handoff: test/restore-instance.test.mjs `1694708e…` | `test/restore-instance.test.mjs` at HEAD | `1694708e47903893c76b9cc18c48f1e26f18539a865c62ed6acf11281af7610d` | MATCH |
| Phase 158 handoff: test/restore-routes.test.mjs `443e9abf…` | `test/restore-routes.test.mjs` at HEAD | `443e9abf9f6ec934a242c414601c39a5a47f2d1a4cca9888f02a0622df2f2f3d` | MATCH |
| Phase 158 handoff: db-adapter.mjs `ab088cad…` | `db-adapter.mjs` at HEAD | `ab088cad18f6eee3ac799b4b99a8f0a1d800192fdc4ff2e7789675a34a64ae4f` | MATCH |
| Phase 158 handoff: test/wal-visibility-trace.test.mjs `626605b1…` | `test/wal-visibility-trace.test.mjs` at HEAD | `626605b127789b519423ea45c580fcd010aaba7cfa2b8c35801ffe4cc2c4e320` | MATCH |

### server.js HEAD delta annotation (honest D-18 record, no repair)

The server.js handoff digest (`d2c19158…76144`) is sealed against the FLK-05 fix SHA tree
(`67670df1`), not against the frozen candidate. At the measured HEAD, `server.js` recomputes to
`c565b348df8451a2b2e4bc2ba49f3de6205a62ac5e6469b9732c92bf179773c4`. The delta is **documented and
sealed**, not a mismatch of evidence: commit `7a6eb2a4` ("fix(159-03): complete hygiene repair —
remaining diagnostics + server.js claimsEligible and prettier hunks") — recorded at
159-LEDGER.md:207-211 and accepted by the `confirm-close` owner decision (§Integrated
qualification, candidate `7a6eb2a4` accepted with retained exceptions) — is the very commit the
D-05 candidate pin points at. The handoff digest itself verifies byte-exact at its original ref
(row above). No evidence was repaired, re-hashed-until-match, or altered (D-02 respected).

## Skip-multiset reconciliation (159-02 idiom)

| Row | Value | Result |
|-----|-------|--------|
| Frozen reference file | `.planning/phases/160-evidence-intake-baseline-freeze/evidence/skip-reference/skip-multiset-33.txt` | created |
| Verification method | **Reconstructed** from the committed 159-LEDGER §Historical skip reference (33 bullet lines; strip bullet and the ` \| file — reason` suffix per the documented 159-03 recipe; `LC_ALL=C` sort). No committed in-tree reference existed (locate step: `find .planning -name "*skip*"` → none). | recorded |
| Reference sha256 | `d5dc5eeeede9767b38bfde37e38c913e986f2018075e1af67bc4d4ce10ddeda7` | MATCH (exact sealed value) |
| Name count | 33 (32 carried skips + the single named default-off WAL visibility trace diagnostic) | MATCH |
| Byte-compare vs sealed suite record | reconstruction is derived from the committed ledger bytes only; never from new output (D-04) | ATTESTED |
| Zero-suite-execution restatement (D-04) | No `npm test` / audit driver was run to regenerate skips during intake | ATTESTED |

## Intake addendum (D-06 / P8)

Phase 160 adopts the Phase 154 proof protocol by reference: `.planning/milestones/v3.23-phases/154-evidence-intake-proof-protocol/evidence/PROTOCOL.md` — all downstream v3.24 lane evidence (contracts, witnesses, proof slots) is captured under that protocol's rules.

## Index hygiene record

- Pending planning-only renames (Phase 154 dir → `.planning/milestones/v3.23-phases/154-evidence-intake-proof-protocol.1/`): already committed prior to intake (`git ls-files` confirms the `.1` paths are tracked). No rename backlog remained at intake time — no product-drift conflation (T-160-02).
- Tree state at intake: `.planning/STATE.md` modified (orchestrator phase-state write) + untracked `.planning/.gsd-allow-shrink` (GSD guard allowlist) — both planning-only, committed with the intake commit below.

## Contract-seal row (D-11)

| Sealed artifact | sha256 at seal time |
|---|---|
| 160-CONTRACTS.md | `8c4c3eea00a925f26f72522c64a2d76fbe8532b4f9246d9f85118aefefa06d54` |

- Sealed at: 2026-12-07T14:19:23Z (UTC)
- Reviewed HEAD pin at seal time: `abd4fb706b613f1621647979708aad3a63d8a5e1`
- Owner confirmation: contract outlines confirmed by @jmaillot at the blocking decision checkpoint (`confirm-contract-outlines`) before sealing. From this point any contract change is an append-only amendment row with a new hash — never an in-place edit.

## Witness index (Plan 160-03, append-only)

Capture-only baseline witnesses (zero live runs, D-04) — per-item hash-linked dirs under `evidence/`, 158 jsonl row shape.

| Lane | Witness path | stdout sha256 | HEAD pin at capture | Digest re-verified |
|---|---|---|---|---|
| wal-02 | `evidence/wal-02/witness.jsonl` (+ stdout.txt) | `cb6624164d74dc6f5be0e3d4a208ba9d5a39eef5bb8a299d720c119cb0ae3c60` | `671aebccc475178856223f4741bc3056464803ea` | MATCH |
| d89-01 | `evidence/d89-01/witness.jsonl` (+ stdout.txt) | `ce5a85255e1ea9f8a97009bca657334d196be41767edcc14713da4d07e7e5237` | `671aebccc475178856223f4741bc3056464803ea` | MATCH |
| flk-03 | `evidence/flk-03/witness.jsonl` (+ stdout.txt) | `5083e932dd6d82b71b8bcb0c63476a7f93f5d9c4b8eaeedd549c7b71befab301` | `671aebccc475178856223f4741bc3056464803ea` | MATCH |
| flk-04 | `evidence/flk-04/witness.jsonl` (+ stdout.txt) | `f88368d6f3e138e022549c18e0d018478801155dceddeb2528cc4f712bf002ae` | `671aebccc475178856223f4741bc3056464803ea` | MATCH |
| flk-06 | `evidence/flk-06/witness.jsonl` (+ stdout.txt) | `bb34cddc2d1c1c27eac15f134495109f195cf5b96e27a67a21f55e38fbf39e0b` | `671aebccc475178856223f4741bc3056464803ea` | MATCH |

- Digest sweep: all 5/5 stdout files re-hashed at 2026-12-07T14:22:03Z — every recomputed digest equals the recorded one (sha256sum -c over the full checklist, zero sample-skip). Zero mismatches.
- Identity bar (D-08): unknown fields preserved as unknown with their sealed-source citations (flk-03 identity trace fields, flk-04 originating SHA, flk-06 job/stage coordinates) — never invented.
- Zero-execution attestation maintained (D-04): witnesses captured from sealed records only.

## Availability inventory (Plan 160-04, append-only)

Facts-only probes (D-13); no server boots, no test runs, no restore-state touches (Pitfall 4). Raw outputs in `evidence/availability/`, one jsonl row per probe.

| Probe | Result | D-14 verdict |
|---|---|---|
| node --version | v24.21.0 | CONFIRMED — sealed-toolchain parity |
| docker server | 29.9.3; postgres:16/17/18-alpine images local | CONFIRMED — PG probe vehicle usable |
| df /tmp | tmpfs 7.5G, 4.1G free (matches earlier observation) | CONFIRMED for D89-01 needs (158 campaigns ran in this env) |
| df / | 132G free | CONFIRMED |
| gh auth + CI | jmaillot authenticated; CI workflow healthy (recent 12m success) | CONFIRMED — CI-class runner exists |
| real PostgreSQL | no containers, no processes, TCP 5432/5433/5434 closed | UNCONFIRMED — **escalation: owner-gated** (A1 probe-only; spin-up = acquisition decision, D-16) |

**D89-01 storage comparison:** D89-01 instance-seam diagnostics require disposable restore instances + slot stdout capture — the 158 campaign slots ran in this exact environment within /tmp; 4.1G free is adequate. Real-PostgreSQL reachability remains the open item for its campaigns (escalation above).

### D-15 precondition resolutions (append-only amendments, D-11/D-16)

Applied 2026-12-07T2026-12-07T14:23:40Z as logged amendments to 160-CONTRACTS.md — new content hash below; sealed text never rewritten in place.

- **WAL-02:** `CONFIRMED` — local machine + CI runner class available; standing-harness conditions (same machine/runner, node parity v24.21.0) present. Evidence: inventory rows 1, 2, 5.
- **D89-01:** `UNCONFIRMED — escalation: owner-gated` — storage CONFIRMED, but real (non-matrix) PostgreSQL unreachable (probe-only per A1); owner decides acquisition before Phase 165 campaigns. Phase 160 closes honestly with this lane unconfirmed (D-16 — does not block phase close).
- **FLK-03 / FLK-04 / FLK-06:** `CONFIRMED` (CI runner class) — CI workflow healthy + authenticated gh; evidence: inventory row 5.

**Amendment 1 content hash (D-11):** `ce91255fddbe0a524b7d6c1a689911f4c62d0a6e0198ba2151f0b9540dbddf56` (sha256 of 160-CONTRACTS.md after Amendment 1)

## Phase reconciliation (Plan 160-05, append-only)

Reconciled at 2026-12-07T14:24:18Z.

| SC | Criterion | Satisfying artifacts | Result |
|---|---|---|---|
| SC1 | Baseline SHA/ledger/digests/skip multiset verified at original refs, mappings resolved | 160-EVIDENCE.md D-18 mapping table (18 MATCH rows, zero BLOCKING) + skip-reference reconstruction verified at `d5dc5eee…deda7` | SATISFIED |
| SC2 | Signatures, controls, stop bars, safe capture fields, path allowlists, 20/20 budgets predeclared per lane before any code change, sealed | 160-CONTRACTS.md — five sealed lane sections; seal row `8c4c3eea…` + Amendment 1 hash `ce91255f…` recorded in this manifest (D-11) | SATISFIED |
| SC3 | Identity-complete witnesses for WAL-02, D89-01 and the three flakes captured at HEAD before overlapping edits | evidence/{wal-02,d89-01,flk-03,flk-04,flk-06}/ — 5/5 jq identity gates green, 5/5 digests re-verified | SATISFIED |
| SC4 | Runner access, real PostgreSQL availability and storage/quota confirmed or escalated per lane (inventory only — campaigns launch in Phases 161/165 per D-13) | Availability inventory section + Amendment 1 resolved rows: WAL-02 + three flakes `CONFIRMED`; D89-01 `UNCONFIRMED — escalation: owner-gated` — carried as a named, honest exception per D-16 (escalation recorded, non-blocking); never laundered into a "campaigns started" claim | SATISFIED (with named exception) |

- Correspondence re-check at reconciliation time: `git diff --exit-code 7a6eb2a458c49b6a02018fb645d1b6a8ab9dd046 HEAD -- . ':!.planning'` → exit 0 (zero product-byte change across the whole phase).
- Working tree: clean (all planning artifacts committed).
- Zero-execution final attestation (D-04): no `npm test`, no driver.mjs, no audit driver, no server boot ran at any point in Phase 160. Probes in Plan 160-04 were facts-only environment reads.
- Contract hash integrity: live sha256 of 160-CONTRACTS.md = `ce91255fddbe0a524b7d6c1a689911f4c62d0a6e0198ba2151f0b9540dbddf56` = Amendment 1 recorded hash — MATCH; no drift.

## Owner receipt reference (D-19)

- Receipt: `160-SIGNOFF.json` — decision `confirm-freeze`, owner @jmaillot (attributable interactive response), recorded 2026-12-07T14:26:12Z, reviewed revision `e7f571ede978c5cee10bdd2cd4437c13c8507d85`.
- Receipt-time evidence recheck: correspondence diff exit 0 (re-run immediately before the receipt write).
- Retained exceptions: D89-01 availability `UNCONFIRMED — escalation: owner-gated` (carried per D-16).
- Binding consequence: the freeze counts only on this receipt — RECEIVED. Phase 160 freeze is complete.
