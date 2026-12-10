---
phase: 160-evidence-intake-baseline-freeze
plan: 02
subagent:
---

# Plan 160-02 — Lane Contracts (predeclared + sealed) — SUMMARY

## Status: complete

## What was done

Task 1 (checkpoint): blocking decision checkpoint presented — draft per-lane outlines (signatures, identity fields, stop bars, budgets, allowlists from 155/156/157/158 ROUTE records + 159-LEDGER verbatim triggers). Owner (@jmaillot) confirmed all five lanes at the checkpoint (`confirm-contract-outlines` → Confirm). Intake from 160-01 was complete with zero unresolved BLOCKING rows (Pitfall 3 satisfied). Owner confirmation recorded in 160-EVIDENCE.md seal block.

Task 2: `160-CONTRACTS.md` written with shared boilerplate (protocol adopted by reference at the exact P8 path; status fence; shared coordinates block) + five lane sections (FLK-03, FLK-04, FLK-06, WAL-02, D89-01). Each section: contract seal line; D-12 fail-first criteria (exact signature string + identity fields + coordinates); controls/stop bars/safe-capture fields restated from the lane's ROUTE record with line citations; path allowlists strictly derived from ROUTE seams (155: server.js boot/bind; 156: restore-lock/outbox; 157: upload/stream; WAL-02: db-adapter.mjs + wal-visibility-trace test; D89: restore-instance + restore family tests); 20/20 budget restated (D-10); D-15 precondition row `UNCONFIRMED (pending Plan 160-04 inventory)`; reopening trigger quoted VERBATIM from 159-LEDGER.md lines 47/55/64/86/94 with source links (Pitfall 5). WAL-02 cohort discipline (fresh 40 never blended with historical 40+4) and D89 post-fix gates (`CONTROLS_OK` 60/60, `PREFLIGHT_OK`, `AUDIT_D89_OK` slot/capture rows=94) restated inline. No P1–P9 restatement, no new protocol doc (D-06).

Task 3: hash-sealed into `160-EVIDENCE.md` (append-only): seal row `8c4c3eea00a925f26f72522c64a2d76fbe8532b4f9246d9f85118aefefa06d54`, UTC timestamp, HEAD pin at seal time, owner-confirmation record. Live hash verified against the manifest (SEAL-OK).

## Verification results (all green)
- 5/5 lane headings present; 5 verbatim 159-LEDGER.md source links; 6 `20/20` restatements (≥5 required)
- Seal row hash == live sha256 of 160-CONTRACTS.md

## Commits
- (contracts + seal committed together with STATE update — see git log `docs(160-02)`)

## Deviations from plan
- None. D-15 rows left UNCONFIRMED exactly as the plan prescribes (updated append-only after Plan 160-04).

## Success criteria
SC2 satisfied: signatures, controls, stop bars, safe capture fields, path allowlists and 20/20 proof-slot budgets predeclared in writing for each fix lane before any code changes, sealed with recorded content hashes.
