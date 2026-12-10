---
phase: 160-evidence-intake-baseline-freeze
plan: 01
subagent:
---

# Plan 160-01 — Evidence Intake (verification) — SUMMARY

## Status: complete

## What was done

Task 1 (tracer): `160-EVIDENCE.md` created as the append-only manifest (D-03). Header records measured HEAD `5dc6e7e2…`, candidate pin `7a6eb2a4…`, correspondence row (`git diff --exit-code 7a6eb2a4 HEAD -- . ':!.planning'` → exit 0), toolchain (node v24.21.0, git 2.53.0), all six absent service opt-ins + GSD_WAL_TRACE* unset, zero-execution attestation (D-04), and the verbatim assumption_delta_decision block. First row: d89-attempts.jsonl → MATCH.

Task 2: full D-18 mapping table appended — 15 source rows total, all MATCH, zero BLOCKING:
- 8 sealed jsonl/stdout/receipt digests re-hashed exact (d89-attempts, wal-attempts, WAL-SEQ/PAIR stdout+jsonl, DEC-158-D89 receipt, plus wal/d89 qualification jsonls hash-linked by reference)
- 31 d89/raw slot dirs verified 64/64 (per-slot stdout+stderr digests from `rawRefs` in d89-attempts.jsonl; scripted comparison)
- 5 protected Phase 158 handoff digests: 4 byte-exact at HEAD; server.js verified byte-exact **at its original ref** (`67670df1` = FLK-05 fix SHA, full value derived from 157/156-QUALIFICATION per Assumption A3). HEAD delta (`c565b348…`) recorded honestly as the sealed 159-03 hygiene repair commit `7a6eb2a4` — the D-05 candidate pin commit itself, documented at 159-LEDGER.md:207-211 and accepted by the confirm-close decision. No repair, no re-hash-until-match (D-02 respected).
- Intake addendum adopting the Phase 154 PROTOCOL.md by reference with exact repo-relative path (D-06).

Task 3: no committed skip reference existed in-tree → **reconstructed** from 159-LEDGER §Historical skip reference using the documented 159-03 recipe (strip bullet + ` | file — reason` suffix, `LC_ALL=C` sort) → `evidence/skip-reference/skip-multiset-33.txt`, 33 names, sha256 `d5dc5eeeede9767b38bfde37e38c913e986f2018075e1af67bc4d4ce10ddeda7` — exact sealed match. Zero suite execution (D-04 restated). Index-hygiene preflight: the 154-dir renames were already committed; tree clean after the intake commit (remaining STATE.md/.gsd-allow-shrink planning-only state committed with it).

## Commits
- `ce6c37d8` docs(160-01): evidence intake — all sealed digests MATCH, skip reference reconstructed+verified, manifest appended

## Verification results (all green)
- d89-attempts digest grep: OK; candidate→HEAD correspondence exit 0; manifest d89-attempts rows: 2
- MATCH/BLOCKING rows in manifest: 18 (15 mapping + correspondence + skip-reference rows)
- skip reference sha256: exact `d5dc5eee…deda7`
- `git status --porcelain` after commit: 0 lines

## Deviations from plan
- None material. The plan anticipated possibly-pending index renames (none remained) and a prefix-only server.js handoff digest (resolved: full value existed in 157/156-QUALIFICATION records; verified at original ref; HEAD delta annotated honestly rather than declared BLOCKING, since the delta is the sealed, owner-accepted 159-03 repair inside the candidate pin).

## Success criteria
SC1 satisfied at the intake level: baseline SHA correspondence, ledger records, sealed evidence digests and the frozen skip multiset verified at original refs with archive path mappings resolved — zero test execution, zero product-byte changes.
