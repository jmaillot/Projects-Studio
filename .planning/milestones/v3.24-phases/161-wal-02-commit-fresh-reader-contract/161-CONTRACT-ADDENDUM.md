# 161-CONTRACT-ADDENDUM.md — Phase 161 WAL-02 contract addendum

```
Status: append-only amendment document (D-20) extending 160-CONTRACTS.md without
unsealing it. Sealed at write time 2026-12-07T18:21:56Z — content sha256 recorded as
the first row of evidence/161-EVIDENCE-MANIFEST.jsonl (D-21). No diagnostic launch of
any kind had occurred when this document was sealed (P6 predeclaration: this addendum
is written BEFORE any hunt launch). Any later edit is a logged amendment row, never an
in-place rewrite.
Protocol: adopted by reference —
.planning/milestones/v3.23-phases/154-evidence-intake-proof-protocol/evidence/PROTOCOL.md
(P1–P9, D-01–D-08; Phase 154 PROTOCOL.md adopted wholesale by reference per D-19).
```

## (a) Coordinates and the release-identity mismatch (candidate gating, NOT WAL evidence)

- **Frozen candidate SHA:** `7a6eb2a458c49b6a02018fb645d1b6a8ab9dd046` — the Phase 160 baseline freeze coordinate (D-05 pin). All fail-first evidence and proof slots anchor to these exact bytes; proof never transfers across SHAs (P2).
- **Live HEAD coordinate at seal time:** `deded4f9767f7846957cd7858602cd2e52d9e542`.
- **Correspondence at seal time:** `git diff --name-only 7a6eb2a458c49b6a02018fb645d1b6a8ab9dd046 HEAD -- db-adapter.mjs test/wal-visibility-trace.test.mjs server.js` → EMPTY (verified 2026-12-07T18:21Z). The only non-planning delta from the frozen baseline is `package.json` (release identity `3.22.1` → `3.22.2`, introduced at `5ac80a28`, CI run 47844737585), plus an unstaged, unauthorized `package-lock.json` working-tree delta which is **not a candidate and is not touched**.
- **Release-identity mismatch — separate candidate-gating issue, outside the WAL allowlist.** It is never rebaselined, never hidden, never carried into D-06 attestation, and never laundered into WAL evidence. The dirty lockfile is not copied into evidence. The qualification route (upstream resolution with byte correspondence vs separately qualified allowlisted-only candidate atop frozen coordinates `7a6eb2a4…`) is an owner decision recorded as a `release-identity` gate row in the evidence manifest before any post-fix proof slot is reserved.

## (b) Runtime and machine identities (D-10)

- **Local machine:** Node `v24.21.0`, SQLite `3.53.4` (via `sqlite_version()` on node:sqlite), npm `11.19.0`. /tmp storage ≥ 4.1G free at plan time (harness requires > 2 GiB).
- **CI machine class:** `ubuntu-latest` GitHub runner, Node configured via `.nvmrc` (node parity v24.x per 160 Amendment 1 availability rows 1, 2, 5 — WAL-02 `CONFIRMED` on both local machine + CI runner class).
- Every run additionally captures filesystem/mount identity and `dev:ino` for DB/WAL/SHM per 158-ROUTE-WAL §B discipline.

## (c) Sealed hit bar and stop bars — copied VERBATIM from 160-CONTRACTS.md WAL-02 lane (D-11)

- **Fail-first qualification (D-12, verbatim from 160-CONTRACTS.md):** signature = fresh cross-process reader missing a writer-API-confirmed committed row (`freshReader.count === 0` with held-snapshot and rollback controls behaving as expected); identity fields required = run identity, machine/CI-runner identity, WAL trace capture fields (158-ROUTE-WAL §B discipline); coordinates = candidate `7a6eb2a4…` + HEAD pin + stage + run identity.
- **Qualification bar (D-11):** a hit qualifies as the SC1 miss only with `freshReader.count === 0` after writer-API-confirmed commit, held-snapshot + rollback controls green, identity-complete fields; **any stop-bar hit invalidates the run, never counted.**
- **Stop bars (verbatim set):** writer-unconfirmed, dirty markers, control failures, misordered/missing evidence, TAP-green-with-count-mismatch → invalid, never counted as qualifying normal. Partial or control-invalid runs are not an honest negative — stop and surface (158-ROUTE-WAL:52). **Cohort discipline: the fresh Phase 158 40 qualifying normals are never blended with the historical 40+4 — reported separately (158-ROUTE-WAL:74).**
- **Clarification 1 (`conn` cohort):** `conn` (`GSD_WAL_TRACE_HELD_MODE=conn`) is a **comparison cohort, never SC1 and never a proof normal**. The sealed held-snapshot validator explicitly requires `'tx'` on parent and child; `conn` does not pin a transaction. It is a diagnostic control that must meet its own valid expectations (baseline 0, new statement after commit sees 1); its launches count against the budget but are never scored as SC1 or proof normals.
- **Clarification 2 (green TAP is instrument transport only):** a green TAP stream is transport, not proof. Consistent operands showing an actual miss qualify. Green TAP with operands inconsistent with the claimed classification, or missing controls, is **invalid, never normal**.

## (d) Predeclared hunt budget (D-08/D-09) — sealed BEFORE any launch; no ad-hoc extension

- **Machines:** both — local machine first, then CI runner (D-10). Two session-cycles: local → CI.
- **Per cycle:** 12 fresh `RUNS=1` launches:
  - `tx` cohort (GSD_WAL_TRACE_HELD_MODE=tx): hold 0/25 ms × SEQ/PAIR shapes × two each;
  - `conn` cohort (GSD_WAL_TRACE_HELD_MODE=conn): hold 0/25 ms × SEQ/PAIR × one each.
- **Cause-isolation reserve:** up to six additional single attempts, reserved only for named discrimination after a red or an unexpected classification, consumed inside the two cycles.
- **Total cap:** **≤30 attempts** across the whole hunt (both cycles + reserve), **counts include failed setup, no replacements**.
- **No budget extension:** a completed cycle budget with no named mechanism → stop and escalate to owner; never extended mid-plan.
- **Watchdog:** 600 s per-launch outer ceiling (historical watchdog value, per-launch ceiling only — not a request to increase existing test deadlines).
- **Early-red rule:** if red early, preserve it and prioritize named discrimination on that machine without exceeding the seal; document how the both-machine requirement (D-10) is fulfilled or owner-resolved if an immediate stop prevents the CI cycle.
- **The 25 ms hold value is an experimental hunt factor, never a remediation or proof delay.**

## (e) Tunable ranges (predeclared; values only from this list)

- `GSD_WAL_TRACE_HOLD_MS` ∈ {0, 25}
- `GSD_WAL_TRACE_HELD_MODE` ∈ {tx, conn}
- Cohort shapes: WAL-SEQ (isolated single named launch) and WAL-PAIR (named WAL test + `test/group-mappings-api.test.mjs` sibling, `--test-concurrency=2`)
- `GSD_WAL_TRACE=1`, `GSD_WAL_TRACE_RUNS=1`, `GSD_WAL_TRACE_OUT=<fresh absolute initially-nonexistent path>` per launch
- Frozen connect-time pragmas (D-03, unchanged): `journal_mode = wal`, `foreign_keys = on`, `busy_timeout = 5000`, `synchronous = normal` (db-adapter.mjs connectDb). Any change is a logged append-only contract amendment, never a silent edit.

## (f) Acquisition-status rows (D-30 — checked at plan-phase, escalated, not discovered mid-execution)

Checked 2026-12-07T18:21Z (plan-phase executor, facts-only probes; no acquisition performed):

| Subject | Probe result | Status |
|---|---|---|
| `pg-availability` | `POSTGRES_TEST_URL` / `DATABASE_URL` / `GSD_WAL_TRACE_PG_URL` all unset; TCP probes 127.0.0.1:5432/5433/5434 → ECONNREFUSED; `psql` not installed; no running postgres container. Docker images `postgres:16-alpine` / `17-alpine` / `18-alpine` exist locally — a possible vehicle ONLY if the owner explicitly approves local Docker as a non-matrix real instance. | **UNCONFIRMED — owner-gated** (checkpoint Task 3; if unreachable, D-29/D-31 SQLite-only route predeclared with the pg facet of SC2 honestly UNMET — no matrix/mock substitute) |
| `ci-launch` | Existing npm-test workflow proves runner class only; it is NOT the campaign. No CI workflow modification inside the lane allowlist; no push/tag workaround. | **UNCONFIRMED — owner-gated** (checkpoint Task 3: authorized launch path for the exact diagnostic recipe on a matching-class runner with raw-log retention) |
| `release-identity` | `package.json` 3.22.1→3.22.2 at `5ac80a28`, CI run 47844737585 failed release-identity check; unstaged package-lock delta not a candidate. | **UNCONFIRMED — owner-gated** (checkpoint Task 3: route (a) upstream resolution with byte correspondence, or (b) separately qualified allowlisted-only candidate atop frozen coordinates; no post-fix proof slot reserved before decision) |

## (g) Protocol adoption

Phase 154 `.planning/milestones/v3.23-phases/154-evidence-intake-proof-protocol/evidence/PROTOCOL.md` (P1–P9, D-01–D-08) is adopted wholesale by reference (D-19), exactly as Phase 160 adopted it. The exact repo-relative path above is the P8-required citation used in plans and every fix task.

---

## Amendment log (append-only; never rewritten)

- `2026-12-07T18:21:56Z` — Initial seal. Written before any hunt launch; sha256 recorded as first row of `evidence/161-EVIDENCE-MANIFEST.jsonl` (D-21). No entries after this line exist at seal time.
