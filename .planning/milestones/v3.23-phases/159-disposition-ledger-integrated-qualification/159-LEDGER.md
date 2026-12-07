# Phase 159 Disposition Ledger — sealed-evidence ingest (159-01)

**Status:** evidence ingest ONLY (D-21, plan 159-01). Built from sealed upstream records — no test, fixture, diagnostic campaign, proof, or replay was launched; verification is artifact-only. This ledger is ready for measurement and one joint owner review (159-02); it is **not** an owner-approved or qualified verdict.

- **Milestone anchor (unchanged-baseline coordinate):** `91f0fc8f17d33a61ff33d4a0232fbc09da882537`
- **Plan-entry SHA (comparison pin for this ingest):** `cefef62ca72080cecdffa3d93d939083f916bf12`
- **Ingest rules:** D-01/D-02/D-03 — one file, one full row per tracked item, fields per D-01; sealed records linked, never re-derived or rewritten (158 P8/P9 "ingest without reconstruction"). Where no cause/confidence/trigger is declared or applicable, the field carries the explicit reason — never a fourth outcome, never a negative recast as causal proof.
- **Sealed upstream evidence is read-only.** No product bytes, tests, diagnostics, CHANGELOG, wiki, release metadata or dormant seeds change in this plan (SEED-261203-7kp, SEED-261119-f3w stay dormant).

## Disposition ledger (eight tracked items)

| Item | Disposition type | Cause class | Confidence & basis | Evidence links | Fix SHA | Owner | Reopening trigger | SC3 applicability |
|---|---|---|---|---|---|---|---|---|
| FLK-05 | **fixed** — qualified at the exact fix SHA; pending exact-SHA ordinary qualification (Phase 159 owns it) | `product-bug` — `done-poll-precedes-enqueue-completion` | **high** — sealed natural red with joined statement-plane evidence (terminal `done` CAS wall 1796580924799 and the actual `:1002` read wall 1796580924800, saw 0/2 claims, both precede every per-recipient enqueue insert wall 1796580924800) | [154 FLK-05.md](../../milestones/v3.23-phases/154-evidence-intake-proof-protocol/evidence/FLK-05.md) · [156-ROUTE.md](../156-restore-lock-outbox-chase-two-independent-proofs/156-ROUTE.md) · [156-03-SUMMARY.md](../156-restore-lock-outbox-chase-two-independent-proofs/156-03-SUMMARY.md) · [156-QUALIFICATION.md](../156-restore-lock-outbox-chase-two-independent-proofs/evidence/156-QUALIFICATION.md) · [contrast.jsonl](../156-restore-lock-outbox-chase-two-independent-proofs/evidence/contrast.jsonl) · [proof.jsonl](../156-restore-lock-outbox-chase-two-independent-proofs/evidence/proof.jsonl) | `67670df1e8ef7be04671be58cd891f18aacab057` (server.js only; diff vs anchor `91f0fc8f` = exactly `[server.js]`) | @jmaillot (accountable owner at joint review; the supported fix route required **no** earlier per-record owner adjudication — terminal `fix` route, P1/P7 bar met by its own evidence) | See [§FLK-05](#flk-05--restore-overwrite-1003-outbox-claims-qualified-fix) — verbatim 156-ROUTE trigger (`:1003` branch) | **Applicable — the sole SC3 worked example**: matched fail-first/post-fix contrast + batch `proof-156-03-flk05` (20/20 fresh isolated, zero retries) at the exact fix SHA. Proof is **not** replayed or transferred to the later integrated HEAD ("independent proofs do not transfer across SHAs"). |

| FLK-03 | **keep-open** (owner-signed 2026-12-06); NOT fixed, zero proof credit | `unresolved` (P7 — declared at close; historical red unclassified) | **high — scoped to sampled non-reproduction only**: 0 leakage in 722 boots at anchor bytes; NOT cause attribution | [155-ROUTE.md](../155-port-ownership-chase-groups-config-api-eaddrinuse/155-ROUTE.md) · [154 FLK-03.md](../../milestones/v3.23-phases/154-evidence-intake-proof-protocol/evidence/FLK-03.md) · [149 deferred-items](../../milestones/v3.22-phases/149-t2-deterministic-replay-stabilization/deferred-items.md) | none — no fix authorized or shipped | @jmaillot (owner adjudication) | Verbatim trigger in [§FLK-03](#flk-03--groups-config-api-port-collapse-eaddrinuse-12700135055-keep-open) | **Not applicable** — no shipped correction exists; reason: no captured red, no named mechanism (fix/exception routes unavailable) |
| FLK-04 | **keep-open** (terminal within 156-02; dated reopen ruling 2026-12-06); NOT fixed, zero proof credit | still **undeclared** (P7 closure awaits the reopened budget) | **not assessable** for cause — identity-complete/SHA-incomplete historical trace | [156-ROUTE.md](../156-restore-lock-outbox-chase-two-independent-proofs/156-ROUTE.md) · [154 FLK-04.md](../../milestones/v3.23-phases/154-evidence-intake-proof-protocol/evidence/FLK-04.md) · [150 deferred-items](../../milestones/v3.22-phases/150-d-89-diagnosis-on-the-unchanged-storage-baseline/deferred-items.md) | none — no authorized fix existed (ROUTE_BLOCKED; no contrast, no slots, no runtime edit) | @jmaillot | Verbatim trigger in [§FLK-04](#flk-04--restore-overwrite-882-restore_lock-release-keep-open); reopened budget routes to a **subsequent session-cycle** — NOT Phase 159's gate | **Not applicable** — no shipped correction exists; reason: no fix route |
| FLK-06 | **keep-open** per DEC-157-02-FLK-06 (2026-12-06T21:21:29Z); NOT-FIXED, zero proof credit | **not-yet-declared** (P7 — record stays open) | **not assessable** on current evidence (zero reds in 31 bounded attempts) | [157-ROUTE.md](../157-upload-413-chase-isolation-verdict/157-ROUTE.md) · [157-QUALIFICATION.md](../157-upload-413-chase-isolation-verdict/157-QUALIFICATION.md) · [154 FLK-06.md](../../milestones/v3.23-phases/154-evidence-intake-proof-protocol/evidence/FLK-06.md) · [151 deferred-items](../../milestones/v3.22-phases/151-wal-visibility-reproduction-or-refutation/deferred-items.md) | none — no correction-only commit exists | @jmaillot (DEC-157-02-FLK-06) | Verbatim trigger in [§FLK-06](#flk-06--upload-uploadtooblarge-413-same-sha-ci-divergence-keep-open) | **Not applicable** — no shipped correction exists; reason: fix and exception bars unmet |
| FLK-07 | **completed evidence obligation** — not a separate fix | N/A as a causal field — obligation row, not a failure mode | N/A — nothing to classify | [Phase 154 PROTOCOL.md](../../milestones/v3.23-phases/154-evidence-intake-proof-protocol/evidence/PROTOCOL.md) · [154-01-SUMMARY.md §intake records](../../milestones/v3.23-phases/154-evidence-intake-proof-protocol/evidence/PROTOCOL.md) | N/A — no fix associated | @jmaillot — accountable at the joint review (159-02), not per-record | N/A — no trigger; obligation is complete | **Not applicable** — FLK-05's proof is cross-linked as duty-fulfillment evidence, never a second correction |
| UPL-01 | **closed** — `not reproduced in 30 isolated attempts` (D-15 bounded negative) | N/A — verdict record, **no cause claim** | confidence **only in the bounded result** (30/30 selector-confirmed isolated passes + 1 loaded pass, zero reds) | [UPL-01.md](../../milestones/v3.23-phases/154-evidence-intake-proof-protocol/evidence/UPL-01.md) · [157-ROUTE.md](../157-upload-413-chase-isolation-verdict/157-ROUTE.md) · [157-QUALIFICATION.md](../157-upload-413-chase-isolation-verdict/157-QUALIFICATION.md) | none — no fix inferred from a negative verdict | joint-review owner accountable (supported D-15 verdict required no separate owner adjudication) | none declared for the supported verdict — no borrowed FLK-06 trigger; standing treatment pending the 159-02 joint review | **Not applicable** — no shipped correction; reason: D-15 negative path, not a fix record |
| D89-01 | **environment-class NOT fixed** — SC1 explicitly **UNMET** (carried, never laundered into a green) | `environment-class` | **low** — no discriminating evidence either direction (Phase 150 precedent + D-04 deadline semantics, not a captured mechanism) | [158-ROUTE-D89.md](../158-d-89-wal-dispositions/158-ROUTE-D89.md) · [d89-qualification.jsonl](../158-d-89-wal-dispositions/evidence/d89-qualification.jsonl) · [d89-attempts.jsonl](../158-d-89-wal-dispositions/evidence/d89-attempts.jsonl) · [d89-checkpoint-DEC-158-D89.json](../158-d-89-wal-dispositions/evidence/d89-checkpoint-DEC-158-D89.json) · [158-04-SUMMARY.md §Lane 1](../158-d-89-wal-dispositions/158-04-SUMMARY.md) · [150 deferred-items (D-89 entry)](../../milestones/v3.22-phases/150-d-89-diagnosis-on-the-unchanged-storage-baseline/deferred-items.md) | **none — `candidateSha=null`**; zero qualification invocations; **no Phase 158 lane green exists** | accountable owner @jmaillot; deadline actor = **owner-deadline-applied** (DEC-158-D89 — verified controller expiry, never assent; owner free-text reply retained verbatim as a non-decision) | Verbatim, sealed: "the next discriminating bundle from either restore family reopens the record" | **Not applicable** — no shipped correction exists; reason: 'fixed' bar unreachable, no bundle, `bundleRef: null` |
| WAL-02 | **permanent bounded non-fix** (DEC-158-WAL); **standing watch ACTIVE** after milestone close — NOT retired | `environment-class` | **high** — under bounded conditions: 40/40 operand-validated qualifying normals | [158-ROUTE-WAL.md](../158-d-89-wal-dispositions/158-ROUTE-WAL.md) · [wal-qualification.jsonl](../158-d-89-wal-dispositions/evidence/wal-qualification.jsonl) · [wal-attempts.jsonl](../158-d-89-wal-dispositions/evidence/wal-attempts.jsonl) · [158-HISTORICAL.md](../158-d-89-wal-dispositions/158-HISTORICAL.md) §B · [158-04-SUMMARY.md §Lane 2](../158-d-89-wal-dispositions/158-04-SUMMARY.md) · [151 deferred-items (watch entry)](../../milestones/v3.22-phases/151-wal-visibility-reproduction-or-refutation/deferred-items.md) | **none — `candidateSha=null`**; zero qualification invocations; STO-02 stays closed | @jmaillot (standing-watch owner; full local recurrence actionable) | Verbatim Phase 151 trigger in [§WAL-02](#wal-02--wal-cross-process-visibility-permanent-bounded-non-fix--standing-watch-active) — watch stays ACTIVE; 40 new normals never blended with the historical 40+4 | **Not applicable** — no shipped correction exists; reason: bounded non-fix, no candidate |

## Row details

### FLK-05 — restore-overwrite `:1003` outbox claims (qualified fix)

- **Exact identity:** `test/restore-overwrite.test.mjs:960` case; failing assertion `:1003` — `assert.equal(claims.length, 2, …)` after the exact overwrite run lands `done`; symptom `claims.length 0 !== 2`.
- **Historical reds (two distinct observations, kept distinct):** Phase 151 / Plan 02, 2026-12-05 — red 1 one full-suite run, red 2 one isolated run (isolated selector not recorded in cited archive); then 3/3 isolated passes and a green follow-up suite — later observations, never a fix claim. Canonical archive: [151 deferred-items](../../milestones/v3.22-phases/151-wal-visibility-reproduction-or-refutation/deferred-items.md).
- **Fail-first matched red (Phase 156):** sealed natural red `diag-c1-FLK-05-iso-26-2649779` at the **unfixed anchor** `91f0fc8f17d33a61ff33d4a0232fbc09da882537` (frozen test/helper bytes re-attested), reused without replay (frozen-recipe match) — [contrast.jsonl](../156-restore-lock-outbox-chase-two-independent-proofs/evidence/contrast.jsonl) `contrast-red` row; stdout sha256 `26395c34da4c0c0a4625afb5c549b968ebfd17a22311e294a859768e4c3943a5`.
- **Matched clean post-fix contrast:** green sealed on candidate `67670df1e8ef7be04671be58cd891f18aacab057`, classification `clean`, join attestation: claims commit in the SAME tx as the terminal CAS (`claimsReadCount: 2`), zero shipped-byte diffs — frozen test/helper bytes unchanged on both sides (test sha256 `13e30bac3221f90128934c35039a6ce615c5660ccab35d152ad0223bae5ee361`, helper sha256 `f9f8bf7d9218cbb6faa40a9f2bd7161d360361c37bd78103e3056625d5a5daf9`) — **sealed assertion-preservation checks**, cited, not re-derived.
- **Per-slot proof:** batch `proof-156-03-flk05` — 20 unique slots (`proof-156-03-flk05-slot-01`…`-20`), each a fresh isolated named-case invocation, plain env, exit 0, 1/1 pass — **20/20, zero retries or replacements** — [proof.jsonl](../156-restore-lock-outbox-chase-two-independent-proofs/evidence/proof.jsonl) (`proof-batch-result` row `passed 20/20`).
- **Development failure retained (honest refusal, NOT a passing retry and NOT an independently demonstrated flake):** green contrast on candidate `5e5056222159096c4d1c60caff87c2934cc9a4b3` was refused (paramless tx-scope query bug — `params is not iterable` inside the tx), retained as the `contrast-refused` row; fixed by an explicit `[]` at the callsite; amendment commit `67670df1` became the qualified candidate.
- **Qualification (156):** exact 8-suite gate run once at `67670df1` on an owned disposable Postgres — exit 0, **116/116**, 0 skipped, 11 live pg-matrix cases — [156-QUALIFICATION.md](../156-restore-lock-outbox-chase-two-independent-proofs/evidence/156-QUALIFICATION.md) sealed machine rows.
- **Fix mechanics:** terminal restore_runs CAS + eligible `restore_alert` claim writes commit in ONE `db.tx` via scoped tx operations — `done` becomes visible only together with its claims. D-89-28 terminal guard, MAILER.enabled gate, DR skip, recipient union, dedup key/ctx shapes, post-commit un-awaited delivery pass preserved unchanged.
- **Reopening trigger (verbatim, 156-ROUTE.md):** "a verifiable original trace (raw red log with originating SHA/ref, exact assertion, case/stage identity — validated independently against the archive) or a fresh traced same-signature red at anchor-equivalent bytes (`:882` for FLK-04, `:1003 claims.length 0 !== 2` for FLK-05). On such evidence the branch reopens with its original budget rules; prior indeterminates are never rewritten."
- **Scope fence:** the fix SHA's proof record applies at `67670df1…` exactly. It is **not** replayed, re-measured, or transferred to the later integrated HEAD; the integrated tree gets its own gate evidence in 159-02.

### FLK-03 — groups-config-api port collision `EADDRINUSE 127.0.0.1:35055` (keep-open)

- **Disposition:** keep-open — owner-signed ([155-ROUTE.md](../155-port-ownership-chase-groups-config-api-eaddrinuse/155-ROUTE.md), keep-open option 3, @jmaillot, 2026-12-06); **unresolved** cause class (P7, declared at close — indeterminate stays indeterminate, no mechanism proved or disproved). NOT fixed, zero proof credit, helper bytes unchanged.
- **Confidence & basis:** high — but scoped **only** to sampled non-reproduction: 0 leakage instances in 722 boots at anchor-equivalent bytes across 2 loaded replays + 15 traced isolated attempts ([155-ROUTE.md](../155-port-ownership-chase-groups-config-api-eaddrinuse/155-ROUTE.md)); **not** cause attribution — the historical red itself remains unclassified.
- **Identity gap preserved:** the historical red carries no owner/stage/boot identity and no SHA/ref/job/run coordinates ([155-HISTORICAL.md](../155-port-ownership-chase-groups-config-api-eaddrinuse/155-HISTORICAL.md), classification indeterminate); the boot ordinal (first boot vs reboot vs sibling server) is unknown — not guessed.
- **D-11 routing:** extant entry in [149 deferred-items](../../milestones/v3.22-phases/149-t2-deterministic-replay-stabilization/deferred-items.md) (out-of-scope discovery #1, status acknowledged) — linked, no rewrite, no new routing file.
- **Controls never relabeled:** the two EADDRINUSE events observed during 155 loaded replays were the designed T-147-01 decoy refusal (occupied-port control shape) — recorded as expected controls in [§Attempt index](#first-attempt-reds-and-recorded-attempt-outcomes-append-only-index), never product reds.
- **Next-milestone candidate selection:** stays the owner's call at milestone close — not selected here.
- **Reopening trigger (canonical standing wording, from [155-ROUTE.md](../155-port-ownership-chase-groups-config-api-eaddrinuse/155-ROUTE.md), verbatim):** "Any **same-signature red** — `EADDRINUSE` refusing a `server.js` bind in a `groups-config-api`/`group-mappings-api` boot under suite load — captured with an active identity trace (pid + /proc starttime + socket inode + fd join + netns), at the then-current anchor-equivalent bytes; **or** provision of the original Phase 149 raw logs with independently verifiable provenance (checkpoint option `provide-historical-trace`). Either reopens the chase without waiving the protocol."

### FLK-04 — restore-overwrite `:882` restore_lock release (keep-open)

- **Disposition:** keep-open — terminal within plan 156-02 (the frozen driver vocabulary has no "reopened" route state); owner decision @jmaillot, 2026-12-06. NOT fixed, zero proof credit. Cause class **still undeclared** (P7 closure happens only after the reopened budget produces a named mechanism or a qualified negative) — confidence **not assessable** for cause; no fix SHA (no authorized fix existed; no contrast reserved, no proof slots consumed, no runtime edit, no manufactured records).
- **Confidence & basis:** not assessable for cause. The historical trace is **identity-complete / SHA-incomplete**: independent validation (156-02) matched case identity `:867:1` exactly, assertion `:882:12` "the lock released" exactly, and run shape 3383/3350/1/32 — but the originating SHA is still not recorded (verifiable provenance = package version 3.21.5 window `cad92698..89d66604` + log sha256 `f88368d6f3e138e022549c18e0d018478801155dceddeb2528cc4f712bf002ae`). Recorded honestly, never invented.
- **Dated reopen ruling (preserved):** owner ruling 2026-12-06 — the branch re-opens under its original budget rules (P6/P7: 2 session-cycles, ≤30 isolated traced exact-name launches), routed to a **subsequent session-cycle**; the reopened budget is NOT Phase 159's gate. Prior indeterminates (30/30 clean attempts, zero fresh reds at the anchor) are never rewritten.
- **D-11 routing:** extant entry in [150 deferred-items](../../milestones/v3.22-phases/150-d-89-diagnosis-on-the-unchanged-storage-baseline/deferred-items.md) (out-of-scope observation, status acknowledged) — linked, no rewrite.
- **Reopening trigger (canonical, from [156-ROUTE.md](../156-restore-lock-outbox-chase-two-independent-proofs/156-ROUTE.md), verbatim, FLK-04 branch):** "a verifiable original trace (raw red log with originating SHA/ref, exact assertion, case/stage identity — validated independently against the archive) or a fresh traced same-signature red at anchor-equivalent bytes (`:882` for FLK-04, `:1003 claims.length 0 !== 2` for FLK-05). On such evidence the branch reopens with its original budget rules; prior indeterminates are never rewritten."

### FLK-06 — upload `uploadTooLarge 413` same-SHA CI divergence (keep-open)

- **Disposition:** keep-open per **DEC-157-02-FLK-06** (@jmaillot, 2026-12-06T21:21:29Z, recorded in [157-ROUTE.md](../157-upload-413-chase-isolation-verdict/157-ROUTE.md) §"Owner decisions"). NOT-FIXED with zero proof credit; fix SHA none; no retained refs (no correction-only commit exists). Cause class **not-yet-declared** (P7 — record stays open, no mechanism captured); confidence **not assessable on current evidence**.
- **Route basis:** fix route unavailable (no comparable captured cleanup red + no determinate joined mechanism in the 31/31-slot bounded diagnosis — zero reds); exception route unavailable (the D-04 bar requires the historical lifecycle discriminator to have actually run — it never did).
- **First red preserved separately:** main-branch CI run `47573795758` (RED) is kept apart from tag `v3.21.9` CI run `47573795731` (all jobs green) at the **identical SHA** `55e6289637e8cf9129666294767f69ce5e0696c5` — the same-SHA contrast is provenance of a divergent outcome, never an isolation verdict or a mechanism. See [§Attempt index](#first-attempt-reds-and-recorded-attempt-outcomes-append-only-index).
- **Sibling independence:** UPL-01's D-15 negative verdict closed separately and does not close this record; this keep-open does not alter that verdict.
- **D-11 routing:** extant entry in [151 deferred-items](../../milestones/v3.22-phases/151-wal-visibility-reproduction-or-refutation/deferred-items.md) (CI transient post-wave-A, status acknowledged) — linked, no rewrite.
- **Reopening trigger (verbatim, DEC-157-02-FLK-06):** "Verifiable historical lifecycle data (e.g., CI log level exposing server-side unlink/writer chronology) or a comparable stage-identified anchor red in a separately authorized reopened cycle."

### FLK-07 — proof-protocol evidence obligation (completed — not a separate fix)

- **Disposition:** **completed evidence obligation**, not a separate fix and not a second correction. The Phase 154 protocol + intake obligations (P1–P9, D-01–D-08) were established and consumed by the chases; the FLK-05 qualified fix is the cross-linked evidence that the machinery produced exactly one compliant correction — cited as **duty fulfillment**, never as a second disposition.
- **Cause class / confidence / fix SHA / reopening trigger:** N/A as causal fields — this row tracks an obligation, not a failure mode; no causal classification applies and none is invented.
- **Evidence links:** [Phase 154 PROTOCOL.md](../../milestones/v3.23-phases/154-evidence-intake-proof-protocol/evidence/PROTOCOL.md) · [154-01-SUMMARY.md §intake records](../../milestones/v3.23-phases/154-evidence-intake-proof-protocol/evidence/PROTOCOL.md) · intake records [FLK-03.md](../../milestones/v3.23-phases/154-evidence-intake-proof-protocol/evidence/FLK-03.md)/[FLK-04.md](../../milestones/v3.23-phases/154-evidence-intake-proof-protocol/evidence/FLK-04.md)/[FLK-05.md](../../milestones/v3.23-phases/154-evidence-intake-proof-protocol/evidence/FLK-05.md)/[FLK-06.md](../../milestones/v3.23-phases/154-evidence-intake-proof-protocol/evidence/FLK-06.md)/[UPL-01.md](../../milestones/v3.23-phases/154-evidence-intake-proof-protocol/evidence/UPL-01.md) · FLK-05 proof ([contrast.jsonl](../156-restore-lock-outbox-chase-two-independent-proofs/evidence/contrast.jsonl), [proof.jsonl](../156-restore-lock-outbox-chase-two-independent-proofs/evidence/proof.jsonl)).
- **Owner:** @jmaillot — accountable at the joint review (159-02), not per-record.

### UPL-01 — upload failure isolation verdict (closed — not reproduced)

- **Disposition:** **closed — `not reproduced in 30 isolated attempts`** — the independent Phase 154 D-15 bounded-negative path (a bounded, reproducible non-reproduction closes without escalation). Zero proof credit (diagnosis-budget slots, never green-proof slots); the historical CI red is not relabeled; the sibling FLK-06 record is not closed by this verdict and vice versa.
- **Confidence & basis:** confidence attaches **only to the bounded result** — all 31 predeclared slots completed serially with no replacement (C1-I01…I15 + loaded C2-L01 + C2-I01…I15) at anchor `91f0fc8f`, frozen exact argv, selector confirmed on all 30 isolated attempts, 30/30 isolated passes + 1 loaded pass, zero reds, no early stop ([UPL-01.md](../../milestones/v3.23-phases/154-evidence-intake-proof-protocol/evidence/UPL-01.md), [157-ROUTE.md](../157-upload-413-chase-isolation-verdict/157-ROUTE.md)).
- **Cause / fix / trigger:** **no cause claim and no fix inferred** — this is a verdict record, not a fix record; **no borrowed FLK-06 owner decision or trigger** (the supported D-15 verdict required no separate owner adjudication; applicability and any standing treatment are pending the joint review in 159-02).
- **Evidence links:** `157 evidence/attempts.jsonl` (100 rows), per-slot `evidence/diagnosis-*.json` markers, [157-QUALIFICATION.md](../157-upload-413-chase-isolation-verdict/157-QUALIFICATION.md), sealed audits `DIAGNOSIS_AUDIT_OK` / `CLOSURE_AUDIT_OK`.

### D89-01 — restore-instance pollDb timeout (environment-class NOT fixed — SC1 explicitly UNMET)

- **Disposition:** `environment-class`, confidence **low** (no discriminating evidence in either direction — the class follows the Phase 150 precedent + D-04 deadline semantics, not a captured mechanism), **NOT fixed**, `candidateSha=null`, zero qualification invocations, zero proof credit. **SC1 (repaired-seam discriminating bundle) is explicitly UNMET — carried, not waived, never laundered into a green.** Phase acceptance on the repaired-seam criterion stays blocked unless a future discriminating bundle or an explicit owner criteria change meets it (reconcile-gap semantics).
- **Decision basis (verbatim, from the terminal record in [158-ROUTE-D89.md](../158-d-89-wal-dispositions/158-ROUTE-D89.md)):** "decision basis = verified controller expiry (`aut_24dd786a00016wLiceGsKqZ6ls`, fired 00:12:46Z) + verified same-session resume (00:36:45Z), actor = owner-deadline-applied — **never owner assent or affirmation**". Receipt [d89-checkpoint-DEC-158-D89.json](../158-d-89-wal-dispositions/evidence/d89-checkpoint-DEC-158-D89.json) validated via `audit-receipt` → `owner-deadline-applied`, `assent=false` (presented 00:11:29Z, cutoff 00:12:29Z).
- **Owner free-text reply (preserved verbatim as a NON-DECISION — no attributable on-time selection, never assent, never an authorization of any option):** "I dont understand, do whats best"
- **Actor vs owner (kept distinct):** deadline actor = owner-deadline-applied (verified controller expiry, DEC-158-D89, 2026-12-07T00:12:46Z); **accountable owner = @jmaillot**; the 159-02 joint review is a new review receipt — it does not retrospectively change the deadline actor or satisfy the repaired-seam precondition. **No Phase 158 lane green exists and none may be attributed to this lane.**
- **Reopening trigger (verbatim, sealed):** "the next discriminating bundle from either restore family reopens the record"
- **Evidence links (hash-linked raw, immutable):** [158-ROUTE-D89.md](../158-d-89-wal-dispositions/158-ROUTE-D89.md) terminal section · [d89-qualification.jsonl](../158-d-89-wal-dispositions/evidence/d89-qualification.jsonl) (`route-blocked` + `closure-record` rows) · [d89-attempts.jsonl](../158-d-89-wal-dispositions/evidence/d89-attempts.jsonl) sha256 `b9d08214ef7951b5022e192b052ca651f10796b17de9b6ae109e9b6d8f54cdf2` (94 rows) · `evidence/d89/raw/` 31 hash-linked slot dirs · receipt sha256 `6471a6e86e66938e0a5405b5e3718d5fe77391e15eda968fed143bbfd1a1b851` · verified expiry/resume receipt (controller-driven expiry, practice-verified channel pattern) · [158-04-SUMMARY.md §Lane 1](../158-d-89-wal-dispositions/158-04-SUMMARY.md).
- **D-11 routing:** via the 158 D-89 route (terminal record) and the existing Phase 150 D-89 deferred entry ([150 deferred-items §"Retained item (D-05)"](../../milestones/v3.22-phases/150-d-89-diagnosis-on-the-unchanged-storage-baseline/deferred-items.md) — D-89 pollDb timeout retained, NOT FIXED, seam repaired with `asReaderApi` shim commit `40d7655a`, next terminal bundle routes to @jmaillot) — linked, no rewrite.
- **Audit:** `driver.mjs audit-d89 --stage terminal` → `AUDIT_D89_OK stage=terminal` (sealed upstream, not re-run here).

### WAL-02 — WAL cross-process visibility (permanent bounded non-fix — standing watch ACTIVE)

- **Disposition:** `environment-class`, confidence **high** (bounded conditions) — basis: the two complete-qualifying negative batches (40/40 operand-validated rows). **DEC-158-WAL permanent bounded non-fix** — the full Phase 147 signature is NOT REPRODUCED under these exact conditions (local machine, anchor-equivalent bytes, node v24.21.0 / sqlite 3.53.4, 20 sequential + 20 at the exact 147 load shape `--test-concurrency=2` with group-mappings-api). `candidateSha=null`, zero qualification invocations, zero proof credit, no runtime edit (db-adapter.mjs, pg/schema, standing harness, default-off skip flag all untouched). STO-02 stays closed — never re-litigated.
- **Standing watch: ACTIVE after milestone close (NOT retired).** Verbatim Phase 151 trigger (canonical unquoted form; punctuation preserved, copied from the 158 terminal route): "if any future CI run shows a fresh cross-process reader missing a writer-API-confirmed committed row, run the standing harness on the same machine/CI runner before any adapter change; never label such a finding \"probably fixed\"". **Full local recurrence of the same signature is actionable too.**
- **Counts by cohort (never blended):** fresh Phase 158 = **40 qualifying normals** (WAL-SEQ 20/20 + WAL-PAIR 20/20, zero reproductions, zero invalid, zero retries) — linked separately; historical = **40 qualifying + 4 controls** ([158-HISTORICAL.md](../158-d-89-wal-dispositions/158-HISTORICAL.md) §B) — context/provenance only. No blended denominator anywhere.
- **Evidence links (hash-linked raw, immutable):** [158-ROUTE-WAL.md](../158-d-89-wal-dispositions/158-ROUTE-WAL.md) terminal section · [wal-qualification.jsonl](../158-d-89-wal-dispositions/evidence/wal-qualification.jsonl) (single `closure-record`) · [wal-attempts.jsonl](../158-d-89-wal-dispositions/evidence/wal-attempts.jsonl) sha256 `3c3800d1e868b02be1629edb698e3144cd744e98e7fc6399417af97b706d4770` · WAL-SEQ stdout sha256 `cb6624164d74dc6f5be0e3d4a208ba9d5a39eef5bb8a299d720c119cb0ae3c60` / jsonl `e4cdbe97e690bfe447ddb4cdd01d04f9cbd6ca20ec9e94caedc8bf149cff942d` · WAL-PAIR stdout sha256 `4f44e47123941d8ec9b40cb2837b72914f0fd12fee0fe787e7bc9cd8c5462c50` / jsonl `e924dcb07f173b4babd10189aaed943d3e7369e0051802d12b9dddb2809f1260` · [158-04-SUMMARY.md §Lane 2](../158-d-89-wal-dispositions/158-04-SUMMARY.md).
- **D-11 routing:** extant [151 deferred-items §"WAL-visibility watch item (D-06)"](../../milestones/v3.22-phases/151-wal-visibility-reproduction-or-refutation/deferred-items.md) — DECIDED 2026-12-06, standing instrument is the final disposition, watch condition active — linked, no rewrite.
- **Audit:** `driver.mjs audit-wal --stage terminal` → `AUDIT_WAL_OK stage=terminal rows=6` (sealed upstream, not re-run here).
- **Dormant seed:** DEF-158-01 (`walReplay` sibling-completion heuristic false negative, [158 deferred-items](../158-d-89-wal-dispositions/deferred-items.md)) stays dormant — no driver edit, no evidence rewrite (SEED-261119-f3w posture preserved).

## First-attempt reds and recorded attempt outcomes (append-only index)

Indexed append-only by case + assertion/stage, with SHA/ref/job/run/attempt coordinates where known and source links. Unknown historical coordinates stay unknown — never invented. Carried failures, expected controls, refused candidates and setup defects are classified separately.

| # | Case / assertion-stage | Outcome class | Coordinates (where known) | Source |
|---|---|---|---|---|
| R1 | `test/groups-config-api.test.mjs:195` — dead-mapping survival case; exact failing stage not recorded | **First-attempt red (carried)** — `EADDRINUSE 127.0.0.1:35055`, full-suite, once | Phase 149 / Plan 01, 2026-12-05; local run, no CI job; SHA/ref **not recorded** | [149 deferred-items](../../milestones/v3.22-phases/149-t2-deterministic-replay-stabilization/deferred-items.md), [154 FLK-03.md](../../milestones/v3.23-phases/154-evidence-intake-proof-protocol/evidence/FLK-03.md) |
| R2 | `test/restore-overwrite.test.mjs:882` — `claimed_by` still set after done overwrite | **First-attempt red (carried)** — full-suite, once | Phase 150 first `npm test`, 2026-12-05; local run, no CI job; SHA **not recorded** (validated trace: [150-full-suite.log](../156-restore-lock-outbox-chase-two-independent-proofs/evidence/150-full-suite.log) sha256 `f88368d6…bf002ae`, package 3.21.5 window `cad92698..89d66604` — identity-complete, SHA-incomplete) | [150 deferred-items](../../milestones/v3.22-phases/150-d-89-diagnosis-on-the-unchanged-storage-baseline/deferred-items.md), [156-ROUTE.md](../156-restore-lock-outbox-chase-two-independent-proofs/156-ROUTE.md) |
| R3 | `test/restore-overwrite.test.mjs:1003` — `claims.length 0 !== 2` | **First-attempt red (carried)** — red 1 full-suite, red 2 isolated (distinct observations; isolated selector not recorded) | Phase 151 / Plan 02, 2026-12-05; local runs; no CI job; SHA/ref **not recorded** | [151 deferred-items](../../milestones/v3.22-phases/151-wal-visibility-reproduction-or-refutation/deferred-items.md), [154 FLK-05.md](../../milestones/v3.23-phases/154-evidence-intake-proof-protocol/evidence/FLK-05.md) |
| R4 | same `:1003` case | **Matched fail-first red (fix-route input)** — `diag-c1-FLK-05-iso-26-2649779`, fresh natural red at anchor `91f0fc8f…` | Phase 156 (156-02), 2026-12-06T18:15:29Z, isolated, exit 1; stdout sha256 `26395c34…943a5` | [contrast.jsonl](../156-restore-lock-outbox-chase-two-independent-proofs/evidence/contrast.jsonl) |
| R5 | `uploadTooLarge 413` — `test/upload.test.mjs:36`; failing stage/error not recorded | **First-attempt red (carried)** — main-branch CI, once | CI run `47573795758` (main push), 2026-12-05 window, at SHA `55e6289637e8cf9129666294767f69ce5e0696c5`; job/upload-specific coordinates **not recorded** | [154 FLK-06.md](../../milestones/v3.23-phases/154-evidence-intake-proof-protocol/evidence/FLK-06.md), [151 deferred-items](../../milestones/v3.22-phases/151-wal-visibility-reproduction-or-refutation/deferred-items.md) |
| C1 | same SHA `55e62896…696c5`, same named case | **Expected control context (kept apart from R5)** — tag `v3.21.9` push CI, all jobs green (build/wiki-fence/e2e/docker-publish); same-SHA divergent outcome = provenance only, never isolation proof or mechanism | CI run `47573795731` | [154 FLK-06.md](../../milestones/v3.23-phases/154-evidence-intake-proof-protocol/evidence/FLK-06.md), [153-RESEARCH.md §5](../../milestones/v3.22-phases/153-close-out-gate-release-publication/153-RESEARCH.md) |
| C2 | restore-family replay boots under 155 loaded cycles | **Expected control (decoy refusal)** — two EADDRINUSE events were the designed T-147-01 occupied-port decoy refusal; never a red, never counted as FLK-03 leakage | Phase 155 (155-02), 2026-12-06 | [154 FLK-03.md](../../milestones/v3.23-phases/154-evidence-intake-proof-protocol/evidence/FLK-03.md) §Phase 155 outcome, [155-ROUTE.md](../155-port-ownership-chase-groups-config-api-eaddrinuse/155-ROUTE.md) |
| C3 | FLK-05 green contrast attempt on candidate `5e505622…` | **Candidate-development refusal (retained)** — `contrast-refused` row; tx-scope bug, fixed at `67670df1`; NOT a passing retry, NOT an independently demonstrated flake | Phase 156 (156-03), 2026-12-06T18:44:01Z, exit 1; stdout sha256 `fec01896…f3f76` | [contrast.jsonl](../156-restore-lock-outbox-chase-two-independent-proofs/evidence/contrast.jsonl) |
| C4 | D-89 slot induction (Boot A) | **Setup defect (consumed the single permitted induction)** — never re-run, auditable gap; did NOT exercise the overlay or poll seam | Phase 158 (158-02), 2026-12-06; 1 of 30 frozen watch slots | [158-ROUTE-D89.md](../158-d-89-wal-dispositions/158-ROUTE-D89.md), [158-02-SUMMARY.md](../158-d-89-wal-dispositions/158-02-SUMMARY.md) |
| C5 | D-89 historical reds (context, distinct family) | **Carried historical observations (D-89 family, separate role)** — CI run `47521563470` (Phase 150 window restore-instance phrase-matrix, docs-only commit — timing/environment-class, not code-class) and CI run `47635835842` (first live instrument firing, degraded legs `db.get is not a function`; valid signal `errors: []` over ticks 1492) | Coordinates as cited | [150 deferred-items](../../milestones/v3.22-phases/150-d-89-diagnosis-on-the-unchanged-storage-baseline/deferred-items.md), [153-EVIDENCE.md §6d](../../milestones/v3.22-phases/153-close-out-gate-release-publication/153-EVIDENCE.md) |
| C6 | WAL historical cohort (context only) | **Historical 40 qualifying + 4 controls** — provenance context for WAL-02, never blended with the 40 fresh Phase 158 normals | Phases 147/151 | [158-HISTORICAL.md](../158-d-89-wal-dispositions/158-HISTORICAL.md) §B, [151-WAL-TRACE-FINDING.md](../../milestones/v3.22-phases/151-wal-visibility-reproduction-or-refutation/151-WAL-TRACE-FINDING.md) |

Every non-FLK-05 row above that is a first red stays a first red: no lost or relabeled first red, no green (tag CI, rerun, isolated pass, or suite rerun) is read as proof, closure, or relabeling.

## New flake signatures observed during v3.23 (D-06)

**EMPTY to date.** This section is dedicated per D-06; each unexplained red that does **not** match a carried signature gets its own exception row here (signature, stage, SHA/attempt/evidence, disposition), separate from the eight tracked rows.

- Source review of the recorded 155–158 attempt outcomes found **no unexplained nonmatching red**: every recorded red is carried above (R1–R5), and every other non-green outcome is a classified control (C2 decoy refusal, C3 candidate-development refusal, C4 setup defect) — each already separately visible.
- **The final attestation of this emptiness is deferred to 159-02**, which reviews it against the qualification gate's own outcomes before any close decision. No attestation is claimed here.

## Qualification input freeze (provenance + budget — kept outside the skip section)

- **Source (historical baseline reference):** Phase 153 v3.22 close-out gate, archived [153-EVIDENCE.md §1](../../milestones/v3.22-phases/153-close-out-gate-release-publication/153-EVIDENCE.md) — plain `npm test`, single undisturbed run at full SHA `feefd23bc89e2b1f714a3b557de7074cfdb407f3`: **3384 tests / 3351 pass / 0 fail / 33 skipped, exit 0**. Skip identity: 32 carried skips + the one WAL visibility trace case (Phase 148 test-only harness, D-01).
- **Skip multisets (independent capture, private scratch `/tmp/opencode/phase153-wal.1115Dz/`):** `baseline-skips.txt` — 32 names, sha256 `641f1bacd5bb3a5ac5a848e81800d98c26eb038edb0c5a7598caef035193ce50` (LC_ALL=C sort); `candidate-skips.txt` — 33 names, sha256 `d5dc5eeeede9767b38bfde37e38c913e986f2018075e1af67bc4d4ce10ddeda7` (LC_ALL=C sort). Single delta = the WAL trace case, verified below. Per-name reasons match the source env-guards in `test/*.mjs` (checked against the committed guards, not invented).
- **Engine parity at the candidate ([153-EVIDENCE.md §4d](../../milestones/v3.22-phases/153-close-out-gate-release-publication/153-EVIDENCE.md)):** zero new runtime dependencies / zero DDL / zero pin moves — manifest maps deep-equal to milestone anchor, version-exempt lock deep-equal.
Skip reference readiness: ready
Qualification budget: cycle 1 max 3; pause/recheck; cycle 2 max 2; stop at first full clean exit 0, exhaustion, or hard hold

---
*Ingest: 159-01 (Phase 159 — Disposition Ledger & Integrated Qualification). Sealed sources untouched.*

## Historical skip reference

- 90-02 e2e: S3-located archive downloads through downloadToStaged — 200 with the uploaded bytes, staged temp cleaned (D-89-16) | test/backup-download.test.mjs — MINIO_TEST_URL unset (opt-in S3 e2e leg, D-88-18 gate idiom)
- 90-02 e2e: S3-located archive verifies through downloadToStaged — 200 { ok: true } with the row persisted | test/backup-checksum.test.mjs — MINIO_TEST_URL unset (opt-in S3 e2e leg, D-88-18 gate idiom)
- FTS byte parity: identical folded text SQLite vs pg on a two-level subtask fixture (65-05, D-06) | test/copy-sqlite-to-pg.test.mjs — POSTGRES_TEST_URL unset (pg-gated opt-in, D-08 idiom)
- FTS parity on pg: same scenario, same results as SQLite (SEARCH-03/04, D-12 folded projection) | test/db-adapter.test.mjs — POSTGRES_TEST_URL unset (pg-matrix D-08 idiom)
- WAL visibility trace: 147 held-upload replay, fresh-vs-held two-process comparison, N-run driver (D-01/D-02, N=20) | test/wal-visibility-trace.test.mjs — GSD_WAL_TRACE unset (permanent skipped-by-default diagnostic, D-04)
- e2e 88-03: multipart upload crosses the threshold → stream-back verify → sidecar (SC-2, T-88-11, D-88-8) | test/backup-s3-e2e.test.mjs — MINIO_TEST_URL unset (opt-in MinIO S3 e2e)
- e2e 88-03: single-PUT mode below the threshold still lands the sidecar (SC-2 small path) | test/backup-s3-e2e.test.mjs — MINIO_TEST_URL unset (opt-in MinIO S3 e2e)
- e2e 89-03: S3-located archive — list badge s3 → preview via downloadToStaged → sha256 verified → staged temp cleaned (D-89-14/16/18) | test/restore-s3-e2e.test.mjs — MINIO_TEST_URL unset (opt-in MinIO S3 e2e)
- e2e 90-04 full cycle on PG: task → run → S3 upload → local delete → s3 badge → preview via downloadToStaged → DR restore on PG → run report + zero sessions (D-90-17) | test/backup-restore-fullcycle-e2e.test.mjs — POSTGRES_TEST_URL and MINIO_TEST_URL both unset (D-90-19 manual pre-ship run, no CI wiring)
- e2e SMB3-min refusal (A1-A4 falsification point): NEGOTIATE refuses KEYED with smbDialectUnsupported | test/backup-smb-e2e.test.mjs — SAMBATEST_SMB3_URL unset (opt-in SMB3-min container)
- e2e guest pin (A1/A2 falsification): an unknown user maps to the guest session — probe carries the informational guest flag | test/backup-smb-e2e.test.mjs — SAMBATEST_URL unset (opt-in samba container)
- e2e: backup analog → SMB → restore full loop (SC-5 — archive-analog under the task prefix, fetchSmbToStaged read-back) | test/backup-smb-e2e.test.mjs — SAMBATEST_URL unset (opt-in samba container)
- e2e: backup → FTP → restore full loop (SC-3/SC-5 — archive + sidecar under the task prefix, fetchToStaged read-back) | test/backup-ftp-e2e.test.mjs — VSFTPD_TEST_URL unset (opt-in vsftpd container)
- e2e: probe lands the write+delete marker (keyed success, D-02 posture vs real vsftpd) | test/backup-ftp-e2e.test.mjs — VSFTPD_TEST_URL unset (opt-in vsftpd container)
- e2e: probe lands the write+delete marker (keyed success, no TLS-warning field, vs real samba) | test/backup-smb-e2e.test.mjs — SAMBATEST_URL unset (opt-in samba container)
- e2e: probe returns success + download seam roundtrips from MinIO (D-88-15, SC-5) | test/backup-s3-e2e.test.mjs — MINIO_TEST_URL unset (opt-in MinIO S3 e2e)
- e2e: signed PUT → GET roundtrip is byte-identical (SC-2 tracer) | test/backup-s3-e2e.test.mjs — MINIO_TEST_URL unset (opt-in MinIO S3 e2e)
- golden capture cell (GOLDEN_CAPTURE=1): writes the legacy snapshot fixture for inspection | test/backup-routes.test.mjs — GOLDEN_CAPTURE !== '1' (opt-in legacy fixture writer)
- happy path: full transfer with per-table count parity, doc verbatim, exit 0 | test/copy-sqlite-to-pg.test.mjs — POSTGRES_TEST_URL unset (pg-gated opt-in, D-08 idiom)
- no-secret-leak: child output never contains the connection string (T-45-09) | test/copy-sqlite-to-pg.test.mjs — POSTGRES_TEST_URL unset (pg-gated opt-in, D-08 idiom)
- pg matrix: backup export parity — identical manifest row counts + per-table sha256 across engines | test/pg-matrix.test.mjs — POSTGRES_TEST_URL unset (opt-in live-Postgres matrix, no CI service by default)
- pg matrix: bigint epoch columns decode as NUMBERS at the API boundary (Pitfall 1) | test/pg-matrix.test.mjs — POSTGRES_TEST_URL unset (opt-in live-Postgres matrix, no CI service by default)
- pg matrix: boot + auth on live Postgres; second boot is a row-identical no-op (tracer) | test/pg-matrix.test.mjs — POSTGRES_TEST_URL unset (opt-in live-Postgres matrix, no CI service by default)
- pg matrix: case-variant email login — collate nocase rewrite end-to-end (Pitfall 4) | test/pg-matrix.test.mjs — POSTGRES_TEST_URL unset (opt-in live-Postgres matrix, no CI service by default)
- pg matrix: fail-closed boot — unreachable Postgres refuses startup, DSN never printed (D-04) | test/pg-matrix.test.mjs — POSTGRES_TEST_URL unset (opt-in live-Postgres matrix, no CI service by default)
- pg matrix: login_challenges round-trip — facade-level insert/read, no external IdP | test/pg-matrix.test.mjs — POSTGRES_TEST_URL unset (opt-in live-Postgres matrix, no CI service by default)
- pg matrix: reminders_sent exactly-once — the {changes: 0} branch suppresses the duplicate (REM-03) | test/pg-matrix.test.mjs — POSTGRES_TEST_URL unset (opt-in live-Postgres matrix, no CI service by default)
- pg matrix: restore_lock CAS claim/release behaves identically to sqlite under live pg (89-02) | test/pg-matrix.test.mjs — POSTGRES_TEST_URL unset (opt-in live-Postgres matrix, no CI service by default)
- pg matrix: restore_runs + restore_lock exist on pg; stale sweep interrupts running rows and releases the lock (89-02) | test/pg-matrix.test.mjs — POSTGRES_TEST_URL unset (opt-in live-Postgres matrix, no CI service by default)
- pg matrix: searchTasks accent round-trip + rank-before-limit on the pg branch (127-01 SC-1) | test/pg-matrix.test.mjs — POSTGRES_TEST_URL unset (opt-in live-Postgres matrix, no CI service by default)
- pg matrix: user_notif_prefs upsert keeps ONE row with the last write (Pitfall 3) | test/pg-matrix.test.mjs — POSTGRES_TEST_URL unset (opt-in live-Postgres matrix, no CI service by default)
- refuse-non-empty: populated target aborts exit 1 with the D-13 string | test/copy-sqlite-to-pg.test.mjs — POSTGRES_TEST_URL unset (pg-gated opt-in, D-08 idiom)
- source immutability: source file hash is byte-identical after runs (D-14) | test/copy-sqlite-to-pg.test.mjs — POSTGRES_TEST_URL unset (pg-gated opt-in, D-08 idiom)

## Integrated qualification (159-02) — unchanged ordinary gate at the measured HEAD

Measured at full SHA `2a755699462024fe42159f036d65c4f19a1fbee0` — `git rev-parse HEAD` identical before the gate, between commands, and after all checks; non-planning tracked diff vs HEAD empty at every checkpoint. Consumed the committed 159-01 inputs (eight rows, `Skip reference readiness: ready`, frozen budget, 33-name reference) — all verified present at HEAD before launch.

### Preflight conditions (D-17/D-16)

- Toolchain reused as installed: Node v24.21.0, npm 11.19.0, SQLite 3.53.4, git 2.53.0 — no installs, no pin moves. No concurrent `node --test` processes; single serial gate; no diagnostics, chases or canaries.
- Service opt-ins off (`POSTGRES_TEST_URL`, `MINIO_TEST_URL`, `VSFTPD_TEST_URL`, `SAMBATEST_URL`, `SAMBATEST_SMB3_URL`, `GOLDEN_CAPTURE` absent); all `GSD_WAL_TRACE*` explicitly unset at every launch.
- Correspondence: `git diff --exit-code 67670df1e8ef7be04671be58cd891f18aacab057 HEAD -- . ':!.planning'` → exit 0, checked pre- and post-gate — integrated non-planning tree equals the FLK-05 fix tree. Protected digests (Phase 158 handoff): `server.js` `d2c19158…76144` ✓ · `test/restore-instance.test.mjs` `1694708e…610d` ✓ · `test/restore-routes.test.mjs` `443e9abf…f2f3d` ✓ · `db-adapter.mjs` `ab088cad…64ae4f` ✓ · `test/wal-visibility-trace.test.mjs` `626605b1…c4e320` ✓ — all match.
- Administrative working-tree exceptions (recorded, identity-verified before/after, never hidden/staged/removed):
  1. `?? .planning/.gsd-allow-shrink` — pre-existing documented sentinel (sha256 `008a421020ffbcfe98eb0e4bcd7632196e0bd43dff979a642cc3133ee784d48a`, 19 bytes, mtime 2026-12-06); byte-identical after the gate.
  2. ` M .planning/ROADMAP.md` — tracked, planning-only: the orchestrator-owned central ROADMAP progress update following 159-01 completion (uncommitted; outside this executor's scope); content-verified and unchanged across the entire gate; cannot affect the measured non-planning tree or any gate command.
- Raw gate logs retained privately out of tree (scratch `/tmp/opencode/phase159-gate.Nadf5Z`, journal + per-command raw files + hashes); no raw log or credential committed.

### Attempt receipt (frozen budget: cycle 1 max 3; pause/recheck; cycle 2 max 2 — stop at first full clean exit 0)

| Attempt | Cycle/slot | Command (exact) | UTC window | Duration | Exit | Tests/Pass/Fail/Skipped | Cancelled/Todo | Raw log sha256 |
|---|---|---|---|---|---|---|---|---|
| A1 | 1 / 1 | `env -u GSD_WAL_TRACE -u GSD_WAL_TRACE_RUNS -u GSD_WAL_TRACE_OUT -u GSD_WAL_TRACE_HELD_MODE -u GSD_WAL_TRACE_HOLD_MS npm test` | 2026-12-07T07:34:17Z → 07:43:07Z | 530 s | **0** | **3384 / 3351 / 0 / 33** | 0 / 0 | `1fccc70fd9b6b57e1fe94bfdeb13212c128512105ee86bbc39d2f181f6c95d2c` |

- First attempt was a full clean exit-0 → the budget stop rule fired immediately; slots 2–3 of cycle 1 and all of cycle 2 were never launched. No attempt was overwritten or rerun; none interrupted.
- Zero failure marks (`✖`) anywhere in the A1 log: no red of any signature, no keep-open recurrence (FLK-03/04/06/D89 family quiet), no unmatched exception. First reds R1–R5 remain preserved upstream; none recurred in this gate.

### Skip multiset reconciliation (no rebaselining)

- Native spec footer read directly (not a TAP-only parse). Skip lines extracted from the native reporter, stripping only the reporter prefix, terminal timing decoration and skip marker; full names and multiplicity retained (all identities multiplicity 1).
- Observed 33-name `LC_ALL=C`-sorted multiset vs the precommitted ledger reference: `diff -u` clean (exit 0). Reconstruction of the reference from the committed ledger section hashes to `d5dc5eeeede9767b38bfde37e38c913e986f2018075e1af67bc4d4ce10ddeda7` — exactly the sha256-pinned candidate multiset frozen in 159-01: 32 carried skips + the single named default-off WAL harness skip. Zero additions, removals, renames, or reason drift.

### Hygiene gates (D-16 — same undisturbed HEAD, one run each)

| Command | UTC window | Exit | Result |
|---|---|---|---|
| `npm run lint` | 07:43:53Z → 07:44:02Z | **1** | **FAIL — 625 errors.** 624 in the Phase 155–158 diagnostic drivers under `.planning/phases/{155,156,157,158}/…/diagnostics/*.mjs` (committed by those phases, which never ran `eslint .`); 1 in `server.js:4355` — `no-useless-assignment` on `claimsEligible`. |
| `npm run format:check` | 07:44:02Z → 07:44:14Z | **1** | **FAIL — `server.js` flagged by `prettier --check .`** |
| `npm run build` | 07:44:14Z → 07:44:19Z | 0 | PASS (including the `prebuild` i18n-scan) |

- **Failure attribution (read-only probes on committed bytes; no repair attempted):** `server.js` at the measured HEAD is byte-identical to `server.js` at the FLK-05 fix SHA `67670df1` (correspondence exit 0), and `prettier --check --stdin-filepath server.js` on those committed fix-SHA bytes exits 1 — **the FLK-05 correction bytes themselves carry the server.js lint finding and the prettier drift; Phase 156 qualified the fix through the 8-suite gate only, which never included lint/format.** The 624 `.planning` driver errors accrued across Phases 155–158 for the same structural reason (no phase since 153 ran `eslint .` over the repo root).
- These are pre-existing committed-tree properties — NOT introduced by Phase 159 (zero product/test/driver bytes touched). Preserved verbatim per plan discipline: hygiene reds are never repaired ad hoc, weakened, or spent away with reruns.

### D-15 engine check — SQLite local (separate; never subtotaled into the gate)

| Command | UTC window | Exit | Footer |
|---|---|---|---|
| `node --test test/db-adapter.test.mjs` (default env, `POSTGRES_TEST_URL` unset) | 07:45:19Z → 07:45:25Z | 0 | 34 tests / 33 pass / 0 fail / 1 skipped, cancelled 0, todo 0 |

SQLite cases actually executed and passed; the single skip is the source-expected `POSTGRES_TEST_URL`-gated PG opt-in (`FTS parity on pg: same scenario, same results as SQLite (SEARCH-03/04, D-12 folded projection)`).

### Engine parity attribution (no conflation)

- **Phase 153** (`feefd23b`): historical adapter/SQL scope + §4d zero-deps/zero-DDL/zero-pin parity — historical scope only.
- **Phase 151** WAL finding §8: contract-only parity — explicitly not a live PG observation.
- **Live PG: Phase 156 only** — `green-live-matrix`, 116/116 pass incl. 11 live pg-matrix cases, at the exact FLK-05 fix SHA `67670df1`, carried via the non-planning byte correspondence re-verified exit 0 in this gate plus the five protected digests. Phase 156 did change `server.js`; no "zero product bytes across 155–158" claim is made.
- No new live PG run; no Phase 153 live-PG attribution; no Phase 158 integrated-green attribution (158 handoff: no candidates to compose). CI outcomes during the window, if any, are provenance only — never the qualifying result.

### D-06 final attestation (new flake signatures observed during v3.23)

**EMPTY — attested.** The 159-01 source review of all recorded 155–158 attempt outcomes, reconciled here with the Phase 159 gate outcome (A1: zero failure marks, zero recurrences, zero unmatched reds), found no unexplained red that does not match a carried signature. R1–R5 stay preserved with their classifications; C1–C6 controls stay separately classified; D-89 SC1 stays explicitly UNMET; the WAL-02 standing watch stays ACTIVE (unchanged by this gate). SC3 holds on this evidence with FLK-05 as its sole worked example at its own exact SHA — the fix-SHA proof record is not transferred to the integrated HEAD.

### Qualification verdict

The suite component is fully green and reconciled (3384/3351/0/33, exit 0, skip multiset exact, build PASS, SQLite local PASS) — but the required separate `lint` and `format:check` obligations fail on the measured tree (pre-existing, attributed above, preserved unfixed). SC2's hygiene component is unmet and QLG-02 is unsupported on this evidence; per plan, the honest verdict is recorded and no repair or assertion change was made.

Qualification verdict: not qualified

## P9 archive preflight (159-02 — read-only, D-20)

**Outcome: the whole-directory archive move is blocked by a confirmed same-name destination collision, and the safe no-phase-moves route is verified. No archive write, rename, copy, merge, or cleanup was executed — both previews are read-only dry-runs.**

- Runtime: installed `@opengsd/gsd-core` 1.15.0 (`gsd-tools.cjs`, `runtime-identity` verified before use).
- **Preview 1** — `gsd_run milestone complete v3.23 --dry-run` → exit 0, `dry_run: true`, `would_archive.phases`: all six phase slugs 154–159, `phases_archive_skipped: false`. A preview listing is not a collision check — every would-be destination was inspected directly (files, directories, symlink status):
  - **COLLISION (directory, 6 files): `.planning/milestones/v3.23-phases/154-evidence-intake-proof-protocol/`** — a nonempty existing destination carrying the same slug as the still-active Phase 154 directory (`.planning/phases/154-evidence-intake-proof-protocol/`). The installed loop constructs same-name destinations and renames in order — executing it would overwrite/merge the sealed Phase 154 evidence directory (`PROTOCOL.md`, `FLK-03…FLK-06.md`, `UPL-01.md` — immutable sealed sources). This is the exact collision predeclared in the Phase 154 protocol §P9.
  - Destinations for 155–159: free. Roadmap/requirements archive targets (`.planning/milestones/v3.23-ROADMAP.md`, `.planning/milestones/v3.23-REQUIREMENTS.md`): absent (would be created — no collision). `.planning/MILESTONES.md` / `.planning/STATE.md` exist as update targets. No dangling symlinks at any target.
- **Preview 2** — `gsd_run milestone complete v3.23 --dry-run --no-archive-phases` → exit 0, **`dry_run: true`, `would_archive.phases: []`** — verified directly from the receipt, NOT inferred from `phases_archive_skipped` (which stays `false` because it reports scope-based refusal, not emptiness). Roadmap/requirements archive targets remain listed; no phase moves of any kind.
- **Sealed inputs verified unmoved:** `git diff` from the phase-entry research commit `d3879bc9` to HEAD across `.planning/milestones/v3.23-phases/` and the 155–158 phase evidence directories shows zero changed paths.
- **Downstream route (binding):** if the milestone is completed after owner review, use the verified `--no-archive-phases` route (phase archiving skipped; all evidence paths preserved in place) and reconcile phase archiving separately under owner direction. Any non-phase target collision or unexpected move list at completion time is a hold.

## Joint owner review + close mechanics (D-18 / D-19 / D-22)

- **Single decision surface:** this committed ledger revision is the complete review packet — the eight disposition rows with explicit unresolved entries, the append-only red index (R1–R5) with controls (C1–C6) kept apart, the D-06 final attestation (EMPTY, attested above), the qualification receipts (measured SHA, exact command, native exit and footer, 33-skip reconciliation), the hygiene results with read-only failure attribution, the engine attribution (SQLite local green; live PG cited from Phase 156 at the exact fix SHA only), the D89-01 SC1-UNMET exception and the WAL-02 ACTIVE standing watch, and the P9 outcome above. One owner decision covers all rows, proof, exceptions, and the verdict — no per-row requests, no deadline (D-18/D-19). An explicit acknowledgment of the not-qualified verdict does **not** satisfy QLG-02 or license completion; only a `confirm-close` with the retained exceptions, or `flag-items` with the items to address, advances (or holds) the milestone.
- **D-22 handoff (recorded, not executed):** after a supported Phase 159 close, `/gsd-audit-milestone` for v3.23 — honest audit gaps preserved (FLK-03/04/06 not fixed; the Phase 158 D-89 SC1 gap). If the milestone is later completed: the verified `--no-archive-phases` route above, evidence paths retained.
- **Release is a separate authorization before any push — Phase 159 performs zero version writes, pushes, or tags.** Any later release must synchronize the package manifest, both lock versions, CHANGELOG, and the release-identity version pin in a separately authorized release scope, without weakening the gate (the current release-identity test pins 3.22.1 — a package-only bump fails the unchanged ordinary gate), and must actually qualify the changed release bytes. Tag discipline per repo AGENTS.md: inspect existing tags, take the next available minor (intended `v3.24`), annotate the pushed SHA, never reuse or move a tag, confirm `docker-publish` via `gh run list --repo jmaillot/Projects-Studio --limit 1`, and report failures without deleting or retagging.

## Owner decision receipt (159-02 Task 3 — joint milestone-close decision, D-18 / D-19)

- **Owner:** @jmaillot — attributable interactive response to the blocking-human checkpoint (plan 159-02, Task 3).
- **Receipt recorded UTC:** 2026-12-07T07:51:19Z (continuation executor, `date -u`).
- **Decision:** `flag-items` — **flag items and hold** (plan option `flag-items`). Per D-18/D-19, a flag means hold.
- **Measured SHA under review:** `2a755699462024fe42159f036d65c4f19a1fbee0`.
- **Reviewed ledger revision:** `7acf1dd9` — `docs(159-02): owner-review ledger revision — P9 preflight recorded, safe no-archive route verified`.
- **Evidence recheck at receipt time:** `git diff --exit-code 67670df1e8ef7be04671be58cd891f18aacab057 HEAD -- . ':!.planning'` → exit 0 (integrated non-planning tree still equals the FLK-05 fix tree); verdict line unchanged (`Qualification verdict: not qualified`). This section appends the receipt only — no reviewed content (rows, verdict, P9 outcome, review mechanics) was revised.

### Flagged entries (owner's selection, verbatim, with reasons)

1. **"Lint/format not qualified"** — the qualification verdict line itself; hygiene must be repaired before close can be reconsidered.
2. **"Driver lint debt"** — the 624 eslint errors in the Phase 155–158 diagnostic drivers under `.planning/phases/{155,156,157,158}/*/diagnostics/*.mjs`.
3. **"server.js hygiene"** — pre-existing `no-useless-assignment` + Prettier flags in `server.js` (bytes identical to the FLK-05 fix SHA `67670df1`).
4. **"D89-01 SC1 UNMET"** — environment-class not fixed, owner-deadline-applied.

### Consequence (binding)

- **Milestone v3.23 close: HELD.** Close-out cannot advance until the flagged items are addressed under owner direction.
- **No D-22 audit handoff** — per plan: "Hand off to the D-22 audit only on a supported close." There is no supported close here.
- The qualification verdict `not qualified` stands unchanged (QLG-02 unsupported on the hygiene component); the historic D-89 decision actor (owner-deadline-applied) and SC1 status (UNMET) are unchanged by this receipt; the WAL-02 standing watch stays ACTIVE.
- No release writes, pushes, tags, archive moves, or milestone completion were executed. The P9 `--no-archive-phases` route (verified read-only in the review packet above) remains the only binding completion route for any later supported close.

---
*Owner decision receipt: 159-02 Task 3 (`flag-items` — hold). Milestone v3.23 close HELD.*

## Owner decision receipt (UAT joint review of the revised packet — close decision, D-18 / D-19)

- **Owner:** @jmaillot — attributable interactive response to the UAT blocking-human checkpoint (159-UAT.md test 1).
- **Receipt recorded UTC:** 2026-12-07T10:54:14Z (`date -u`).
- **Decision:** `confirm-close` — technical qualification at candidate `7a6eb2a458c49b6a02018fb645d1b6a8ab9dd046` accepted, with the retained exceptions.
- **Reviewed ledger revision:** `05ab0be6` — `docs(159-03): append integrated requalification receipts and reconcile tracking — verdict qualified at 7a6eb2a4`.
- **Evidence recheck at receipt time:** `git diff --exit-code 7a6eb2a458c49b6a02018fb645d1b6a8ab9dd046 HEAD -- . ':!.planning'` → exit 0 (integrated non-planning tree equals the candidate); verdict line unchanged (`Current qualification verdict: qualified`). This section appends the receipt only — no reviewed content was revised.
- **Retained exceptions (carried, never laundered):** D89-01 SC1 explicitly UNMET (reopened only by the sealed trigger); WAL-02 standing watch ACTIVE (never retired); FLK-03/04/06 keep-open with declared triggers.
- **Consequence (binding):** the v3.23 close hold is lifted on the strength of this receipt; milestone completion, when executed, must use the verified P9 `--no-archive-phases` route with evidence paths preserved in place; D-22 handoff (`/gsd-audit-milestone` v3.23) follows a supported close; release v3.24 remains a separate authorization (no push, tag, or release write performed by this receipt).

---
*Owner decision receipt: UAT joint review (`confirm-close`). Technical qualification at 7a6eb2a4; retained exceptions recorded; close hold lifted.*

## Integrated requalification (159-03) — repaired-candidate gate and proof at the committed SHA

Gap-closure plan 159-03 (owner flags #1–#3). The historical prefix of this ledger — including A1, freezes, D-06 history and the owner receipt above — remains byte-for-byte intact (append verified against `fe2d153c`).

### Preflight conditions (D-12/D-14/D-17)

- **Candidate (committed before any measurement):** full SHA `7a6eb2a458c49b6a02018fb645d1b6a8ab9dd046` — `git rev-parse HEAD` identical before the gate, between commands, and after all checks. Journal: private scratch `/tmp/opencode/phase159-03/` (intent before, outcome after, per command).
- **Toolchain reused as installed:** Node v24.21.0, npm 11.19.0, git 2.53.0, eslint v10.15.0, prettier 3.10.1 — no installs, no pin moves, no runtime overrides. No concurrent `node --test` processes; single serial execution.
- **Service opt-ins off:** `POSTGRES_TEST_URL`, `MINIO_TEST_URL`, `VSFTPD_TEST_URL`, `SAMBATEST_URL`, `SAMBATEST_SMB3_URL`, `GOLDEN_CAPTURE` all unset (presence-checked, values never recorded); every launch made with all `GSD_WAL_TRACE*` explicitly unset.
- **Administrative working-tree exceptions (recorded, identity unchanged, never hidden/staged/removed):** `?? .planning/.gsd-allow-shrink` (pre-existing documented sentinel, untouched) and ` M .planning/STATE.md` (orchestrator-owned session bookkeeping, planning-only, unchanged across every measurement).
- Repair provenance: pre-fix coordinate `370b2e095567ffb2b4f15f36bea86dfe8950719f` (Task-1 commit); Task-1 slice `370b2e09`, full repair commit = the candidate itself. Non-planning tracked diff of the repair = exactly `server.js` + the eight named diagnostic modules.

### Pre-repair receipts (before any Task-2 source or server edit — coordinate `370b2e09`)

| Receipt | Command | Exit | Result |
|---|---|---|---|
| Sealed preflight (pre-fix evidence ONLY — seals driver bytes + server.js diff at that coordinate, not a repaired-candidate check) | `node …/158-…/driver.mjs audit-preflight` | 0 | `PREFLIGHT_OK watchSlots=30 walHistorical=40+4` |
| Frozen red — eslint | `./node_modules/.bin/eslint server.js` | **1** | `4355:7 error no-useless-assignment` on `claimsEligible` (genuine fail-first hygiene observation, not a recreated FLK-05 runtime red; no outbox failure synthesized) |
| Frozen red — prettier | `./node_modules/.bin/prettier --check server.js` | **1** | `[warn] server.js` formatting warning |
| Repaired-driver observer controls | `node …/158-…/driver.mjs controls` | 0 | `CONTROLS_OK spawns=0 campaignRows=0` (summary total=60 failed=0) |
| D-89 audit slot | `node …/158-…/driver.mjs audit-d89 --stage slot` | 0 | `AUDIT_D89_OK stage=slot rows=94` |
| D-89 audit capture | `node …/158-…/driver.mjs audit-d89 --stage capture` | 0 | `AUDIT_D89_OK stage=capture rows=94` |
| D-89 audit route (read-only route integrity: required text + prefix hash vs existing manifest) | `node …/158-…/driver.mjs audit-d89 --stage route` | 0 | `AUDIT_D89_OK stage=route rows=94` |

Red-log sha256 (private scratch): `red-eslint-server.log` `514d4d10b2a8d1a31ee76a140b6766ebe7df7dbde3bc1e00d2f98c9ceb8553cd` · `red-prettier-server.log` `8c42e801a8c3c7f7c9cddf2e67b95155f5c01af609bee9bd068bd427b73ace1a`. server.js at the pre-fix coordinate verified byte-identical to `67670df1` (digest `d2c19158…76144`, the Phase 158 protected digest).

### SC3 — matched hygiene correction contrast and per-slot proof at the candidate

- **Identity:** `git diff 67670df1… HEAD -- server.js` = exactly the reviewed hygiene delta (42 diff lines: the `claimsEligible` initializer removal + the two Prettier reflow hunks at `terminalParams` and `handleRestoreRunOutcome` options); protected siblings unchanged (`db-adapter.mjs` `ab088cad…64ae4f`, `test/restore-overwrite.test.mjs` `13e30bac…ee361`, `test/helpers/server.mjs` `f9f8bf7d…5daf9` — the latter two matching the sealed FLK-05 contrast digests).
- **Post-fix green (same commands, once, at the candidate):** `eslint server.js` → exit 0; `prettier --check server.js` → exit 0 (`All matched files use Prettier code style!`). Same rule/file/tool-version/conditions as the frozen reds. Log sha256: green-eslint `ba6342dbf00a485fc05f96cef9c96f7bda7a758d6974e323a0f772125b4d603b` (`sc3-eslint-server.log`), green-prettier `06a943ea05cb209230a07cbf8e852a367edd7a88a022ecc9708736ef49ee6fc5` (`sc3-prettier-server.log`); historical FLK-05 proof and its runtime contrast stay at their original coordinates (not replayed, not transferred).
- **Per-slot proof — batch `proof-159-03-server-hygiene`, slots `H01`–`H20` predeclared:** each a fresh serial process/fixture at the candidate with the frozen Phase 156 plain named-case argv (`node --test --test-concurrency=2 --test-timeout=120000 --test-reporter=tap '--test-name-pattern=^89-05 overwrite route outbox gate: …D-89-28 via the 89-04 Task 3 machinery\)$' test/restore-overwrite.test.mjs`), not its historical writing driver. **Result: 20/20 valid** — window `2026-12-07T09:40:04Z → 09:42:03Z` (5–6 s per slot); every slot exit 0 with the exact named-case `ok` line unskipped and footer exactly `tests 1 / pass 1 / fail 0 / skipped 0 / cancelled 0 / todo 0`; unchanged test/helper hashes; the two claims/recipient assertions are evidenced by the case pass (`assert.equal(claims.length, 2)` inside the unchanged test bytes). Per-slot stdout hashes: `proof/slot-hashes.txt` (20 rows, e.g. H01 `2f46ba75…fcb59`). Zero retries, zero replacements; the batch did not stop early (no red, skip, no-match or invalid slot). Proof slots do not count toward the ordinary gate.

### Ordinary gate attempt receipt (frozen budget: cycle 1 max 3; pause/recheck; cycle 2 max 2 — stop at first full clean exit 0)

| Attempt | Cycle/slot | Command (exact) | UTC window | Duration | Exit | Tests/Pass/Fail/Skipped | Cancelled/Todo | Raw log sha256 |
|---|---|---|---|---|---|---|---|---|
| A2 | 1 / 1 | `env -u GSD_WAL_TRACE -u GSD_WAL_TRACE_RUNS -u GSD_WAL_TRACE_OUT -u GSD_WAL_TRACE_HELD_MODE -u GSD_WAL_TRACE_HOLD_MS -u POSTGRES_TEST_URL -u MINIO_TEST_URL -u VSFTPD_TEST_URL -u SAMBATEST_URL -u SAMBATEST_SMB3_URL -u GOLDEN_CAPTURE npm test` | 2026-12-07T09:42:19Z → 09:51:09Z | 530 s (native `duration_ms` 529616) | **0** | **3384 / 3351 / 0 / 33** | 0 / 0 | `98d9ac75e462f9e6ff036ad3b268227e83e061615406c7430df9156bef23774b` |

- First attempt was a full clean exit-0 → the budget stop rule fired immediately; slots 2–3 of cycle 1 and all of cycle 2 were never launched. No attempt overwritten, rerun, replaced or interrupted. A1 remains sealed historical evidence; A2 is the first new-series launch (IDs continue the A-series as A2; no ID repeated).
- Zero failure marks (`✖`) in the A2 log: no keep-open recurrence (FLK-03/04/06/D89 family quiet), no FLK-05 regression, no unmatched exception, no provenance/capture error, no bad-counter exit-0.

### Skip multiset reconciliation (no rebaselining)

- Observed skip names extracted from the native reporter (33 `# SKIP` lines), stripping only the reporter mark, terminal timing decoration and skip marker; `LC_ALL=C` sort with multiplicities.
- Observed sorted multiset sha256 = **`d5dc5eeeede9767b38bfde37e38c913e986f2018075e1af67bc4d4ce10ddeda7`** — exactly the candidate multiset frozen in 159-01. Ledger reference reconstructed from the committed `## Historical skip reference` section (strip bullet + ` | file — reason` suffix) hashes to the identical value; `diff -u` clean. Exactly 33 = 32 carried + the single named default-off WAL harness skip; zero additions, removals, renames or reason drift. Never derived from new output.

### Hygiene and D-15 receipts (same undisturbed candidate, one run each)

| Command | Exit | Result | Raw log sha256 |
|---|---|---|---|
| `npm run lint` | **0** | PASS (0 problems — all 625 baseline errors absent, unchanged config, no new ignored-file or suppression warning) | `aa53ea9f9235614c8f57263d2008384ab5897dbcae2ba1a2e1b1f09c235acb96` |
| `npm run format:check` | **0** | PASS (`All matched files use Prettier code style!`) | `c694ab8c2aff951d2a532f6c57d4ffca2e8d2db4836bef13aeeec414b72a73a4` |
| `npm run build` | **0** | PASS (including the `prebuild` i18n-scan) | `2ced0c230bea0577050c47b0530c6d845117fb2c8a36dbf22c832c0ce62b94f7` |
| `node --test test/db-adapter.test.mjs` (D-15, `POSTGRES_TEST_URL` unset) | **0** | **34 / 33 / 0 / 1**, cancelled 0, todo 0 — real SQLite cases executed; the sole skip is the historical `POSTGRES_TEST_URL`-gated PG opt-in | `ec9b4b56f6d326a5ca612605d0a8676c15074d0d4eac5de35836353dae2c8502` |

### Engine parity attribution (no conflation)

- Phase 153 adapter/SQL parity (manifest deep-equal, version-exempt lock deep-equal) and the Phase 151 contract-only WAL parity are cited from their own coordinates as **historical** references.
- Phase 156's live 116/116 PG matrix is cited **only** at `67670df1` — never attributed to this candidate.
- Relevant parity on the candidate is justified by the **reviewed nonbehavioral server diff** (one dead initializer + two formatter reflows — no behavioral statement changed: the same `scope.run` CAS and changes guard, the same transaction-scoped claim call, caught-false/fallback await, eligible-only unawaited post-commit kick) plus the unchanged adapter (`ab088cad…64ae4f`), PG/schema bytes, protected tests and sibling digests — NOT by byte equality of server.js. CI green is provenance only.

### D-06 addendum (carried recurrences separate from unmatched exceptions)

- **Carried recurrences in A2: none** — zero `✖` marks; FLK-03, FLK-04, FLK-06 and the D89 family were quiet across the full suite.
- **Unmatched exceptions: none.**
- **D-06 new-flake-signatures section: EMPTY — reconciled** after checking both the upstream 155–158 attempt outcomes and this plan's A2 outcome. The earlier 159-02 attestation stands; this addendum adds the 159-03 reconciliation only.

### Current qualification verdict

Current qualification verdict: qualified

- **Measured candidate SHA:** `7a6eb2a458c49b6a02018fb645d1b6a8ab9dd046` (identical before/between/after every measurement).
- **Qualifying ordinary attempt:** A2 (cycle 1 slot 1, full clean exit 0, 3384/3351/0/33, raw log sha256 `98d9ac75e462f9e6ff036ad3b268227e83e061615406c7430df9156bef23774b`).
- **Supporting bars:** matched hygiene red→green contrast at the exact candidate; proof batch `proof-159-03-server-hygiene` 20/20 fresh isolated no-retry; frozen 33-name skip multiset exact; lint/format/build green; D-15 34/33/0/1; D-06 reconciled EMPTY; engine parity justified by reviewed nonbehavioral diff + unchanged protected digests.
- **Scope fences (unchanged):** D89-01 SC1 stays explicitly UNMET; WAL-02 standing watch stays ACTIVE; FLK-03/04/06 stay keep-open; the prior owner receipt still binds. This verdict is **technical qualification only** — it does not imply owner assent, lift the v3.23 close hold, or authorize any D-22 audit handoff, archive, push, tag or release write. Only a later fresh attributable joint owner decision on the revised packet can reconsider closure.
