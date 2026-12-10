# SC1 audit — four-lane slot assurance (D-12)

Candidate: f2178433eafab5e243d0604caa695281ea90929d
Evidence root: /home/jmaillot/Projects/Projects-Studio
The auditor is read-only: it launches nothing and writes only sc1-audit.jsonl and sc1-audit.md.

## Lane wal-02 — holds

- slots audited: 80 (registry minimum 80)
- selector executed exactly once: 80/80 — "WAL trace verdict parity (Plan 04 Task 2, D-13)"
- first-exit integrity: 80/80
- raw log present (sha256 re-matches): 80/80
- cohort key (lane, cohort, candidateSha): 80/80
- red→green causality: holds — carried red: 161 historical signature: fresh reader count 0 with held baseline 0 before the tx end (D-13 sealed bar); fix: 826488bc; witness: WAL visibility split — a fresh reader missed the committed row until the writer tx ended (stale snapshot)
- verdict: holds

## Lane flk-04 — holds

- slots audited: 40 (registry minimum 40)
- selector executed exactly once: 40/40 — "89-05 overwrite route (BKRST-03): Backup Operator + exact CURRENT target name → 200 {runId}; the run lands done with trigger overwrite and the target doc is the archive doc (replacement, never merge)"
- first-exit integrity: 40/40
- raw log present (sha256 re-matches): 20/40
- cohort key (lane, cohort, candidateSha): 40/40
- OWNER WAIVER (owner decision Q13 Combo (2026-12-09), Route 2 — the 163 raw logs ONLY): rawPresent ×20 slots in cohort "163-proof-corrected-candidate" — the 20 Phase-163 proof slots record digest-only stdoutSha256 with no recoverable raw log (167-09 ledger entry 19) — a named, bounded retention gap; the recorded digests themselves are intact
- red→green causality: holds — carried red: 163 carried :882 red (lock held past in-process completion); repaired by the Amendment 4 corrected candidate; fix: 79d67c6a, f3649fc5; witness: the :882 restore-lock read returned claimed_by non-null before the holder CAS release was visible to an independent committed reader
- verdict: holds

## Lane flk-06 — holds

- slots audited: 40 (registry minimum 40)
- selector executed exactly once: 40/40 — "uploadTooLarge 413"
- first-exit integrity: 40/40
- raw log present (sha256 re-matches): 40/40
- cohort key (lane, cohort, candidateSha): 40/40
- red→green causality: holds — carried red: carried CI red run 47573795758 at candidate 55e62896 (anchor 7a6eb2a4); fix: 07b7797b; witness: the upload-413 cleanup ran out of contract order — the writer was destroyed and the partial file unlinked before the reject response was written
- verdict: holds

## Lane d89-01 — holds

The d89-01 lane is audit-only: no slot exists and no causality is claimed. Its 75 retained evidence rows were read and counted under auditOnly:75 but never enter a slot denominator — the 120-slot proof aggregate across wal-02, flk-04 and flk-06 cannot be reached by counting them (T-167-24).

Aggregate: 160 audited slot rows across 4 lanes; proof lanes: wal-02=80, flk-04=40, flk-06=40; the audit-only lane contributes slots:0.
