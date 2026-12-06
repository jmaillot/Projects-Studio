# 156-03 Qualification — evidence-authorized corrections (Lock & Outbox Chase)

Date: 2026-12-06 · Protocol: `.planning/milestones/v3.23-phases/154-evidence-intake-proof-protocol/evidence/PROTOCOL.md` (P1–P9)

This record qualifies the correction composed from the independently proven
patches of plan 156-03. Each boundary's patch was qualified on its own
evidence chain (contrast red→green, then a 20-slot fresh-isolated proof
batch, zero retries); only patches carrying independent proofs entered this
composition. **Pending exact-SHA ordinary qualification (Phase 159)**: the
integrated candidate carries this plan's own live-matrix gate evidence below;
any downstream consumer must re-cite the exact SHA it ships — **independent
proofs do not transfer across SHAs**.

## Composition

| Boundary | Route | Candidate | Proof | Status |
| -------- | ----- | --------- | ----- | ------ |
| FLK-05 | fix (`done-poll-precedes-enqueue-completion`, product-bug, high) | `67670df1e8ef7be04671be58cd891f18aacab057` (server.js only; diff vs anchor `91f0fc8f` = exactly `[server.js]`) | batch `proof-156-03-flk05`: 20/20 fresh isolated, no retries | qualified |
| FLK-04 | owner-review (ROUTE_BLOCKED) | n/a — no patch composed | not applicable — no proof slots consumed | **FLK-04: not fixed** (reopened budget routed to a subsequent session-cycle per the frozen ledger; owner adjudication owns it) |

The composition equals the FLK-05 patch byte-for-byte: one boundary, one
patch, candidate = task-1 correction SHA `67670df1`. Nothing else diverges
from the anchor.

## Gate

Exact frozen command, run once, from the candidate root, on an owned
disposable Postgres (Docker `postgres:17-alpine` on loopback :5433, removed
afterwards; DSN never persisted):

```
node --test --test-concurrency=2 --test-timeout=120000 test/restore-overwrite.test.mjs test/restore-instance.test.mjs test/restore-routes.test.mjs test/email-outbox.test.mjs test/backup-scheduler.test.mjs test/pg-matrix.test.mjs test/backup-ftp-restore-gates.test.mjs test/backup-smb-restore-gates.test.mjs
```

Sealed machine rows: `<!-- gsd156:qualify-intent … -->` / `<!-- gsd156:qualify-result … -->` below (append-only; the driver audits them).
<!-- gsd156:qualify-intent {"candidateSha":"67670df1e8ef7be04671be58cd891f18aacab057","candidateServerSha256":"d2c191585ade830467c94e4b90186f273cee6876af13cb199d85150b72a76144","boundaries":["FLK-05"],"perBoundaryBatches":[{"boundary":"FLK-05","batchId":"proof-156-03-flk05"}],"gateCommand":"node --test --test-concurrency=2 --test-timeout=120000 test/restore-overwrite.test.mjs test/restore-instance.test.mjs test/restore-routes.test.mjs test/email-outbox.test.mjs test/backup-scheduler.test.mjs test/pg-matrix.test.mjs test/backup-ftp-restore-gates.test.mjs test/backup-smb-restore-gates.test.mjs","gateEnvironment":"privately owned local disposable Postgres via POSTGRES_TEST_URL (owned scratch only, DSN never printed, service removed afterward); live matrix cases required, not default skips","wall":"2026-12-06T18:49:57.188Z","protocolCites":["P2 green proof 20/20 fresh isolated, no retries","P5 experiment matrix fields","P8 downstream citation + independent records"],"protocol":".planning/milestones/v3.23-phases/154-evidence-intake-proof-protocol/evidence/PROTOCOL.md"} -->
<!-- gsd156:qualify-result {"candidateSha":"67670df1e8ef7be04671be58cd891f18aacab057","gateLogPath":".planning/phases/156-restore-lock-outbox-chase-two-independent-proofs/evidence/156-03-gate.log","gateLogSha256":"09c0359878c58dbc27366eeac5c1aa08948fbb96a8a4d0f3cc71837aa237953f","gateExit":0,"gateSummary":{"tests":116,"pass":116,"fail":0,"cancelled":0,"skipped":0,"todo":0},"gateFailNames":[],"gateSkipCount":0,"matrixExecuted":true,"matrixEvidence":{"liveCaseCount":11,"names":["✔ pg matrix: boot + auth on live Postgres; second boot is a row-identical no-op (tracer) (1733.480427ms)","✔ pg matrix: fail-closed boot — unreachable Postgres refuses startup, DSN never printed (D-04) (250.553439ms)","✔ pg matrix: reminders_sent exactly-once — the {changes: 0} branch suppresses the duplicate (REM-03) (1124.081152ms)","✔ pg matrix: case-variant email login — collate nocase rewrite end-to-end (Pitfall 4) (1038.984118ms)","✔ pg matrix: bigint epoch columns decode as NUMBERS at the API boundary (Pitfall 1) (1075.400288ms)","✔ pg matrix: user_notif_prefs upsert keeps ONE row with the last write (Pitfall 3) (1077.648564ms)","✔ pg matrix: login_challenges round-trip — facade-level insert/read, no external IdP (1066.590301ms)","✔ pg matrix: backup export parity — identical manifest row counts + per-table sha256 across engines (337.591949ms)","✔ pg matrix: restore_runs + restore_lock exist on pg; stale sweep interrupts running rows and releases the lock (89-02) ","✔ pg matrix: restore_lock CAS claim/release behaves identically to sqlite under live pg (89-02) (980.20474ms)","✔ pg matrix: searchTasks accent round-trip + rank-before-limit on the pg branch (127-01 SC-1) (26.956258ms)"]},"status":"green-live-matrix","wall":"2026-12-06T18:50:56.341Z","protocol":".planning/milestones/v3.23-phases/154-evidence-intake-proof-protocol/evidence/PROTOCOL.md"} -->
