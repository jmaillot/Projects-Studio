# SC1 audit — four-lane slot assurance (D-12)

Candidate: 85c66bdd6e0db0dd68c428e7245a710e438004b4
Evidence root: /home/jmaillot/Projects/Projects-Studio
The auditor is read-only: it launches nothing and writes only sc1-audit.jsonl and sc1-audit.md.

## Lane wal-02 — does not hold

- slots audited: 80 (registry minimum 80)
- selector executed exactly once: 21/80 — "WAL trace verdict parity (Plan 04 Task 2, D-13)"
- first-exit integrity: 80/80
- raw log present (sha256 re-matches): 80/80
- cohort key (lane, cohort, candidateSha): 80/80
- red→green causality: holds — carried red: 161 historical signature: fresh reader count 0 with held baseline 0 before the tx end (D-13 sealed bar); fix: 826488bc; witness: WAL visibility split — a fresh reader missed the committed row until the writer tx ended (stale snapshot)
- refused slots: 59
  - SQLite/WAL-PAIR#02 [proof SQLite/WAL-PAIR pair tx hold0]: selectorVerified: selector matches 0 ok/not ok lines (exactly 1 required); assertion count is 0 — a zero-assertion log is not execution
  - SQLite/WAL-PAIR#03 [proof SQLite/WAL-PAIR pair tx hold0]: selectorVerified: selector matches 0 ok/not ok lines (exactly 1 required); assertion count is 0 — a zero-assertion log is not execution
  - SQLite/WAL-PAIR#04 [proof SQLite/WAL-PAIR pair tx hold0]: selectorVerified: selector matches 0 ok/not ok lines (exactly 1 required); assertion count is 0 — a zero-assertion log is not execution
  - SQLite/WAL-PAIR#05 [proof SQLite/WAL-PAIR pair tx hold0]: selectorVerified: selector matches 0 ok/not ok lines (exactly 1 required); assertion count is 0 — a zero-assertion log is not execution
  - SQLite/WAL-PAIR#06 [proof SQLite/WAL-PAIR pair tx hold0]: selectorVerified: selector matches 0 ok/not ok lines (exactly 1 required); assertion count is 0 — a zero-assertion log is not execution
  - SQLite/WAL-PAIR#07 [proof SQLite/WAL-PAIR pair tx hold0]: selectorVerified: selector matches 0 ok/not ok lines (exactly 1 required); assertion count is 0 — a zero-assertion log is not execution
  - SQLite/WAL-PAIR#08 [proof SQLite/WAL-PAIR pair tx hold0]: selectorVerified: selector matches 0 ok/not ok lines (exactly 1 required); assertion count is 0 — a zero-assertion log is not execution
  - SQLite/WAL-PAIR#09 [proof SQLite/WAL-PAIR pair tx hold0]: selectorVerified: selector matches 0 ok/not ok lines (exactly 1 required); assertion count is 0 — a zero-assertion log is not execution
  - SQLite/WAL-PAIR#10 [proof SQLite/WAL-PAIR pair tx hold0]: selectorVerified: selector matches 0 ok/not ok lines (exactly 1 required); assertion count is 0 — a zero-assertion log is not execution
  - SQLite/WAL-PAIR#11 [proof SQLite/WAL-PAIR pair tx hold0]: selectorVerified: selector matches 0 ok/not ok lines (exactly 1 required); assertion count is 0 — a zero-assertion log is not execution
- verdict: does not hold

## Lane flk-04 — does not hold

- slots audited: 40 (registry minimum 40)
- selector executed exactly once: 20/40 — "89-05 overwrite route (BKRST-03): Backup Operator + exact CURRENT target name → 200 {runId}; the run lands done with trigger overwrite and the target doc is the archive doc (replacement, never merge)"
- first-exit integrity: 40/40
- raw log present (sha256 re-matches): 0/40
- cohort key (lane, cohort, candidateSha): 20/40
- red→green causality: holds — carried red: 163 carried :882 red (lock held past in-process completion); repaired by the Amendment 4 corrected candidate; fix: 79d67c6a, f3649fc5; witness: the :882 restore-lock read returned claimed_by non-null before the holder CAS release was visible to an independent committed reader
- refused slots: 40
  - slot1 [163-proof-corrected-candidate]: rawPresent: no retained raw log matches the recorded digest under the lane raw root
  - slot2 [163-proof-corrected-candidate]: rawPresent: no retained raw log matches the recorded digest under the lane raw root
  - slot3 [163-proof-corrected-candidate]: rawPresent: no retained raw log matches the recorded digest under the lane raw root
  - slot4 [163-proof-corrected-candidate]: rawPresent: no retained raw log matches the recorded digest under the lane raw root
  - slot5 [163-proof-corrected-candidate]: rawPresent: no retained raw log matches the recorded digest under the lane raw root
  - slot6 [163-proof-corrected-candidate]: rawPresent: no retained raw log matches the recorded digest under the lane raw root
  - slot7 [163-proof-corrected-candidate]: rawPresent: no retained raw log matches the recorded digest under the lane raw root
  - slot8 [163-proof-corrected-candidate]: rawPresent: no retained raw log matches the recorded digest under the lane raw root
  - slot9 [163-proof-corrected-candidate]: rawPresent: no retained raw log matches the recorded digest under the lane raw root
  - slot10 [163-proof-corrected-candidate]: rawPresent: no retained raw log matches the recorded digest under the lane raw root
- verdict: does not hold

## Lane flk-06 — does not hold

- slots audited: 40 (registry minimum 40)
- selector executed exactly once: 20/40 — "uploadTooLarge 413"
- first-exit integrity: 40/40
- raw log present (sha256 re-matches): 20/40
- cohort key (lane, cohort, candidateSha): 20/40
- red→green causality: holds — carried red: carried CI red run 47573795758 at candidate 55e62896 (anchor 7a6eb2a4); fix: 07b7797b; witness: the upload-413 cleanup ran out of contract order — the writer was destroyed and the partial file unlinked before the reject response was written
- refused slots: 20
  - slot1 [167-requal-flk06]: selectorVerified: retained TAP digest did not re-match — the log content is untrusted; rawPresent: rawPath: referenced raw file is missing (proof/flk-06/167-requal-flk06/1/attempt-stdout.tap); cohortKey: requalified cohort keyed to eec70750…, not the audited candidate
  - slot2 [167-requal-flk06]: selectorVerified: retained TAP digest did not re-match — the log content is untrusted; rawPresent: rawPath: referenced raw file is missing (proof/flk-06/167-requal-flk06/2/attempt-stdout.tap); cohortKey: requalified cohort keyed to eec70750…, not the audited candidate
  - slot3 [167-requal-flk06]: selectorVerified: retained TAP digest did not re-match — the log content is untrusted; rawPresent: rawPath: referenced raw file is missing (proof/flk-06/167-requal-flk06/3/attempt-stdout.tap); cohortKey: requalified cohort keyed to eec70750…, not the audited candidate
  - slot4 [167-requal-flk06]: selectorVerified: retained TAP digest did not re-match — the log content is untrusted; rawPresent: rawPath: referenced raw file is missing (proof/flk-06/167-requal-flk06/4/attempt-stdout.tap); cohortKey: requalified cohort keyed to eec70750…, not the audited candidate
  - slot5 [167-requal-flk06]: selectorVerified: retained TAP digest did not re-match — the log content is untrusted; rawPresent: rawPath: referenced raw file is missing (proof/flk-06/167-requal-flk06/5/attempt-stdout.tap); cohortKey: requalified cohort keyed to eec70750…, not the audited candidate
  - slot6 [167-requal-flk06]: selectorVerified: retained TAP digest did not re-match — the log content is untrusted; rawPresent: rawPath: referenced raw file is missing (proof/flk-06/167-requal-flk06/6/attempt-stdout.tap); cohortKey: requalified cohort keyed to eec70750…, not the audited candidate
  - slot7 [167-requal-flk06]: selectorVerified: retained TAP digest did not re-match — the log content is untrusted; rawPresent: rawPath: referenced raw file is missing (proof/flk-06/167-requal-flk06/7/attempt-stdout.tap); cohortKey: requalified cohort keyed to eec70750…, not the audited candidate
  - slot8 [167-requal-flk06]: selectorVerified: retained TAP digest did not re-match — the log content is untrusted; rawPresent: rawPath: referenced raw file is missing (proof/flk-06/167-requal-flk06/8/attempt-stdout.tap); cohortKey: requalified cohort keyed to eec70750…, not the audited candidate
  - slot9 [167-requal-flk06]: selectorVerified: retained TAP digest did not re-match — the log content is untrusted; rawPresent: rawPath: referenced raw file is missing (proof/flk-06/167-requal-flk06/9/attempt-stdout.tap); cohortKey: requalified cohort keyed to eec70750…, not the audited candidate
  - slot10 [167-requal-flk06]: selectorVerified: retained TAP digest did not re-match — the log content is untrusted; rawPresent: rawPath: referenced raw file is missing (proof/flk-06/167-requal-flk06/10/attempt-stdout.tap); cohortKey: requalified cohort keyed to eec70750…, not the audited candidate
- verdict: does not hold

## Lane d89-01 — holds

The d89-01 lane is audit-only: no slot exists and no causality is claimed. Its 75 retained evidence rows were read and counted under auditOnly:75 but never enter a slot denominator — the 120-slot proof aggregate across wal-02, flk-04 and flk-06 cannot be reached by counting them (T-167-24).

Aggregate: 160 audited slot rows across 4 lanes; proof lanes: wal-02=80, flk-04=40, flk-06=40; the audit-only lane contributes slots:0.
