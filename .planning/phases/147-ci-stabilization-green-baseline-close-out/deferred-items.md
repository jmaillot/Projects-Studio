
## Deferred by owner adjudication, Phase 147 close-out (2026-12-05)

- [DEFERRED — chase next milestone, owner decision 2026-12-05] D-89 restore-instance poll-family flake: CI run 47521563470 (main tip `680cb4c7`, docs-only commit byte-identical in code to tagged candidate `f326fde1`) failed on `pollDb timeout` at `test/restore-instance.test.mjs:456` from the D-89 route-matrix test at `:540` (60s poll ceiling). Tagged candidate ran 5/5 green; both subsequent main pushes produced green CI runs at identical code bytes — triply corroborated as a pre-existing timeout-class flake, not a regression. Retained un-rerun per the no-rerun-masking rule. Owner adjudication: accept the close-out on the candidate-green framing and chase the D-89 restore-instance poll family in a future milestone rather than requalify here. Evidence: 147-VERIFICATION.md (W1), 147-EVIDENCE.md § Post-approval publication outcome.
  status: acknowledged

## Deferred by 147-02 (2026-12-05)

- [DEFERRED — needs owner decision, architectural] db-adapter.mjs / node:sqlite WAL visibility: a committed INSERT on the server's main sqlite connection can stay invisible to OTHER processes' connections until the writer connection next checkpoints (two connections report different `pragma wal_checkpoint` frame counts for the same instant; reader-side PASSIVE shows `log:0` while writer-side FULL shows `log:4`). Deterministically reproduced 5/5 by 147-BACKUP-EVIDENCE.md Task 2 addendum (overlap held at `uploading`). Potential production cross-process read-lag (any out-of-process sqlite reader during/after a backup upload window). Fix = adapter-level (checkpoint-on-write? locking/shm investigation) — out of 147-02's test-only scope per D-02/D-08. Evidence: 147-BACKUP-EVIDENCE.md, "Task 2 addendum".
  status: acknowledged
