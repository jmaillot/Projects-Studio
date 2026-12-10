---
phase: 160-evidence-intake-baseline-freeze
plan: 03
subagent:
---

# Plan 160-03 — Baseline Witnesses (capture-only) — SUMMARY

## Status: complete

## What was done

Task 1 (tracer, WAL-02): `evidence/wal-02/` created — `witness.jsonl` (baseline-witness row, 158 jsonl shape) + `stdout.txt` (copied sealed WAL-SEQ stdout.tap). All D-08 fields populated: signature (fresh cross-process reader missing writer-committed row, `freshReader.count === 0`), assertion, case identity (WAL-SEQ, cohort sequential, N=20), run coordinates (startedAtUtc, sourceBefore head/anchor, recipeHash, exitCode, durationMs from wal-attempts.jsonl), envState parity, stdoutRef repo-relative + sha256 `cb662416…`. jq gate + sha256sum -c green.

Task 2 (remaining four lanes): all capture-only from sealed upstream records, zero execution:
- **d89-01**: slot C1-I01 stdout (`ce5a8525…`), recipe/recipeHash, poll contract fields, sourceBefore head/anchor.
- **flk-03**: diagnosis slot jsonl artifact (`5083e932…`); EADDRINUSE signature; identity-trace fields (pid/proc-starttime/socket-inode/fd-join/netns) preserved as **unknown with citations** — never invented (FLK-03 precedent, D-08); historical-red coordinate gap recorded as the sealed record states it.
- **flk-04**: 150-full-suite.log copied (`f88368d6…` — digest equals the ledger-recorded log sha256 byte-exact); assertion `:882:12` "the lock released", case `:867:1`, run shape 3383/3350/1/32, originating SHA kept SHA-incomplete per sealed record.
- **flk-06**: sealed 157 qualification.jsonl artifact (`bb34cddc…`); CI run 47573795758 coordinates; failing stage/job coordinates kept unknown with sealed-source citations.

Task 3: witness index appended to `160-EVIDENCE.md` (5 rows, per-row HEAD pin + digest) + digest sweep row: 5/5 re-hashed, all MATCH, zero BLOCKING. Zero-execution attestation maintained.

## Verification results (all green)
- 5/5 jq identity-field gates pass (ALL_IDENTITY_COMPLETE)
- 5/5 sha256sum -c digest checks OK (checklist at /tmp/opencode/160-witness-checklist.txt)
- Manifest witness index: 8 `witness` rows (5 index + sweep + attestation lines)

## Commits
- (committed with STATE update — see git log `docs(160-03)`)

## Deviations from plan
- None material. D-08 handled the three known sealed-record gaps (flk-03 identity trace, flk-04 originating SHA, flk-06 job/stage coords) as preserved-unknown with citations, exactly as the plan's "unknown fields stay unknown never invented" rule requires.

## Success criteria
SC3 satisfied: baseline witnesses for WAL-02, D89-01 and all three flakes captured identity-complete and hash-linked against the unchanged tree before overlapping edits.
