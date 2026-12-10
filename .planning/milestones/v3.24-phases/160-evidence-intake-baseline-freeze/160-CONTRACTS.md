# 160-CONTRACTS.md — v3.24 fix-lane predeclared contracts

```
Status: contract sealing ONLY (D-09/D-11, Phase 160) — no test, fixture, diagnostic
campaign or replay was launched to produce this document.
This file is sealed at write time (content hash recorded in 160-EVIDENCE.md); any later edit
is an append-only logged amendment, never an in-place rewrite.
```

- **Protocol:** adopted by reference — `.planning/milestones/v3.23-phases/154-evidence-intake-proof-protocol/evidence/PROTOCOL.md` (P1–P9, D-01–D-08). P8 requires this exact repo-relative path.
- **Coordinates (all lanes):** frozen candidate `7a6eb2a458c49b6a02018fb645d1b6a8ab9dd046` (D-05 pin); HEAD pin at seal time `5dc6e7e2a947fb67e366d47814dac0fac999de5e`; non-planning correspondence `git diff --exit-code 7a6eb2a4… HEAD -- . ':!.planning'` → exit 0 (verified in 160-EVIDENCE.md). Every qualification row additionally records stage + run identity.
- **Proof-slot budget (D-10):** 20/20 fresh isolated valid slots per lane — restated inline per lane below. Zero retries; a retry or transfer across SHAs voids the slot (P2; independent proofs do not transfer across SHAs).

---

## FLK-03 — groups-config-api port collapse (EADDRINUSE)

- **Contract:** sealed 2026-12-07, content sha256 recorded in 160-EVIDENCE.md (D-11).
- **Fail-first qualification (D-12):** signature string = `EADDRINUSE` refusing a `server.js` bind in a `groups-config-api`/`group-mappings-api` boot under suite load; identity fields required = pid + /proc starttime + socket inode + fd join + netns; coordinates = candidate `7a6eb2a4…` + HEAD pin + stage + run identity.
- **Controls / stop bars / safe capture fields (from 155-ROUTE.md):** occupied-port control shape barred as a substitute diagnosis (155-ROUTE.md:83); budget stop at completed cycles with no named mechanism → escalate to owner, never extend mid-plan (155-ROUTE.md:10). Safe capture: active identity trace captured at the red, raw logs preserved with provenance.
- **Path allowlist (155-ROUTE seam):** `server.js` (boot/bind path), test files driving the `groups-config-api`/`group-mappings-api` boot. No other product paths.
- **Proof-slot budget:** 20/20.
- **Predeclared precondition row (D-15):** availability `UNCONFIRMED (pending Plan 160-04 inventory)`.
- **Protocol:** adopted by reference — `.planning/milestones/v3.23-phases/154-evidence-intake-proof-protocol/evidence/PROTOCOL.md` (P1–P9, D-01–D-08).
- **Reopening trigger (canonical standing wording, from [155-ROUTE.md](../../milestones/v3.23-phases/155-port-ownership-chase-groups-config-api-eaddrinuse/155-ROUTE.md), via [159-LEDGER.md:47](../../milestones/v3.23-phases/159-disposition-ledger-integrated-qualification/159-LEDGER.md), verbatim):** "Any **same-signature red** — `EADDRINUSE` refusing a `server.js` bind in a `groups-config-api`/`group-mappings-api` boot under suite load — captured with an active identity trace (pid + /proc starttime + socket inode + fd join + netns), at the then-current anchor-equivalent bytes; **or** provision of the original Phase 149 raw logs with independently verifiable provenance (checkpoint option `provide-historical-trace`). Either reopens the chase without waiving the protocol."

## FLK-04 — restore-lock claim/settle race (`:882`)

- **Contract:** sealed 2026-12-07, content sha256 recorded in 160-EVIDENCE.md (D-11).
- **Fail-first qualification (D-12):** signature = fresh traced same-signature red at `:882` (restore-lock branch), anchor-equivalent bytes; identity fields required = originating SHA/ref, exact assertion, case/stage identity — validated independently against the archive; coordinates = candidate `7a6eb2a4…` + HEAD pin + stage + run identity.
- **Controls / stop bars / safe capture fields (from 156-ROUTE.md):** predeclared diagnosis budget mirrored from Phase 155 caps (156-ROUTE.md:10); ordinary full-suite shape grants no qualification credit (P5 — diagnosis budget only); reopened branch budget = 2 session-cycles, ≤30 slots, never extended mid-plan (156-ROUTE.md:149-152); prior indeterminates never rewritten (156-ROUTE.md:131).
- **Path allowlist (156-ROUTE seam):** `server.js` (restore-lock/outbox path), `test/restore-overwrite.test.mjs`, restore-lock seam tests. No other product paths.
- **Proof-slot budget:** 20/20.
- **Predeclared precondition row (D-15):** availability `UNCONFIRMED (pending Plan 160-04 inventory)`.
- **Protocol:** adopted by reference — `.planning/milestones/v3.23-phases/154-evidence-intake-proof-protocol/evidence/PROTOCOL.md` (P1–P9, D-01–D-08).
- **Reopening trigger (canonical, from [156-ROUTE.md](../../milestones/v3.23-phases/156-restore-lock-outbox-chase-two-independent-proofs/156-ROUTE.md), via [159-LEDGER.md:55](../../milestones/v3.23-phases/159-disposition-ledger-integrated-qualification/159-LEDGER.md), verbatim, FLK-04 branch):** "a verifiable original trace (raw red log with originating SHA/ref, exact assertion, case/stage identity — validated independently against the archive) or a fresh traced same-signature red at anchor-equivalent bytes (`:882` for FLK-04, `:1003 claims.length 0 !== 2` for FLK-05). On such evidence the branch reopens with its original budget rules; prior indeterminates are never rewritten."

## FLK-06 — upload 413 same-SHA CI divergence

- **Contract:** sealed 2026-12-07, content sha256 recorded in 160-EVIDENCE.md (D-11).
- **Fail-first qualification (D-12):** signature = comparable stage-identified anchor red in the upload-413 lifecycle (server-side unlink/writer chronology), in a separately authorized reopened cycle; identity fields required = stage identity, CI/server chronology fields, originating SHA/ref; coordinates = candidate `7a6eb2a4…` + HEAD pin + stage + run identity.
- **Controls / stop bars / safe capture fields (from 157-ROUTE.md):** every real attempt counts toward `diagnosis-budget(P6)`; synthetic controls (`driver.mjs controls`) run BEFORE the first real launch (157-ROUTE.md:101-102); the 31-slot budget remains closed at `budget-exhaustion` — DEC-157-02-FLK-06 reopens no slots (157-ROUTE.md:196); a reopened cycle requires separate owner authorization.
- **Path allowlist (157-ROUTE seam):** `server.js` (upload/stream path), `test/upload.test.mjs`. No other product paths.
- **Proof-slot budget:** 20/20.
- **Predeclared precondition row (D-15):** availability `UNCONFIRMED (pending Plan 160-04 inventory)`.
- **Protocol:** adopted by reference — `.planning/milestones/v3.23-phases/154-evidence-intake-proof-protocol/evidence/PROTOCOL.md` (P1–P9, D-01–D-08).
- **Reopening trigger (verbatim, DEC-157-02-FLK-06, via [159-LEDGER.md:64](../../milestones/v3.23-phases/159-disposition-ledger-integrated-qualification/159-LEDGER.md)):** "Verifiable historical lifecycle data (e.g., CI log level exposing server-side unlink/writer chronology) or a comparable stage-identified anchor red in a separately authorized reopened cycle."

## WAL-02 — WAL cross-process visibility (permanent bounded non-fix, standing watch ACTIVE)

- **Contract:** sealed 2026-12-07, content sha256 recorded in 160-EVIDENCE.md (D-11).
- **Fail-first qualification (D-12):** signature = fresh cross-process reader missing a writer-API-confirmed committed row (`freshReader.count === 0` with held-snapshot and rollback controls behaving as expected); identity fields required = run identity, machine/CI-runner identity, WAL trace capture fields (158-ROUTE-WAL §B discipline); coordinates = candidate `7a6eb2a4…` + HEAD pin + stage + run identity. Stop bars: writer-unconfirmed, dirty markers, control failures, misordered/missing evidence, TAP-green-with-count-mismatch → invalid, never counted as qualifying normal (158-ROUTE-WAL). **Cohort discipline: the fresh Phase 158 40 qualifying normals are never blended with the historical 40+4 — reported separately (158-ROUTE-WAL:74).** Partial or control-invalid runs are not an honest negative — stop and surface (158-ROUTE-WAL:52).
- **Controls / stop bars / safe capture fields:** standing harness run on the same machine/CI runner BEFORE any adapter change; "probably fixed" labeling barred.
- **Path allowlist (158-ROUTE-WAL seam):** `db-adapter.mjs` seam + `test/wal-visibility-trace.test.mjs`. No other product paths.
- **Proof-slot budget:** 20/20.
- **Predeclared precondition row (D-15):** availability `UNCONFIRMED (pending Plan 160-04 inventory)`.
- **Protocol:** adopted by reference — `.planning/milestones/v3.23-phases/154-evidence-intake-proof-protocol/evidence/PROTOCOL.md` (P1–P9, D-01–D-08).
- **Standing watch trigger (verbatim Phase 151 wording; punctuation preserved; via [159-LEDGER.md:94](../../milestones/v3.23-phases/159-disposition-ledger-integrated-qualification/159-LEDGER.md)):** "if any future CI run shows a fresh cross-process reader missing a writer-API-confirmed committed row, run the standing harness on the same machine/CI runner before any adapter change; never label such a finding \"probably fixed\"". **Full local recurrence of the same signature is actionable too.**

## D89-01 — D-89 instance-seam terminal bundle gap

- **Contract:** sealed 2026-12-07, content sha256 recorded in 160-EVIDENCE.md (D-11).
- **Fail-first qualification (D-12):** signature = a discriminating bundle from either restore family (instance-seam terminal evidence); identity fields required = bundle identity, restore-run coordinates (slot/cycle/run), raw refs sha256-recorded (158 jsonl field discipline); coordinates = candidate `7a6eb2a4…` + HEAD pin + stage + run identity.
- **Controls / stop bars / safe capture fields (from 158-ROUTE-D89.md):** watch first, induced only at budget exhaustion (158-ROUTE-D89:15); immediate owner escalation (no extra attempts) for incomplete budgets (158-ROUTE-D89:61); gates after any fix: `CONTROLS_OK spawns=0 campaignRows=0` (60/60), `PREFLIGHT_OK checkpoint=verified`, `AUDIT_D89_OK stage=slot`, `AUDIT_D89_OK stage=capture` (rows=94) (158-ROUTE-D89:97); protected sources + poll contract (`timeoutMs: 60000` = 3/0, `setTimeout(tick, 40)` = 1/2) unchanged.
- **Path allowlist (D89 seam):** `test/restore-instance.test.mjs` seam + restore family tests (`test/restore-routes.test.mjs`, restore overwrites/routes). No other product paths.
- **Proof-slot budget:** 20/20.
- **Predeclared precondition row (D-15):** availability `UNCONFIRMED (pending Plan 160-04 inventory)`.
- **Protocol:** adopted by reference — `.planning/milestones/v3.23-phases/154-evidence-intake-proof-protocol/evidence/PROTOCOL.md` (P1–P9, D-01–D-08).
- **Reopening trigger (verbatim, sealed, via [159-LEDGER.md:86](../../milestones/v3.23-phases/159-disposition-ledger-integrated-qualification/159-LEDGER.md)):** "the next discriminating bundle from either restore family reopens the record"

---

## Amendment 1 (2026-12-07) — D-15 precondition resolution (Plan 160-04, append-only per D-11)

Resolves the `UNCONFIRMED (pending Plan 160-04 inventory)` placeholder rows above. Sealed lane text untouched.

| Lane | D-15 precondition (resolved) | Evidence |
|---|---|---|
| FLK-03 | `CONFIRMED` (CI runner class) | availability inventory row 5 (gh auth + healthy CI) |
| FLK-04 | `CONFIRMED` (CI runner class) | availability inventory row 5 |
| FLK-06 | `CONFIRMED` (CI runner class) | availability inventory row 5 |
| WAL-02 | `CONFIRMED` (local machine + CI runner class; node v24.21.0 parity) | inventory rows 1, 2, 5 |
| D89-01 | `UNCONFIRMED — escalation: owner-gated` (storage CONFIRMED 4.1G /tmp free; real non-matrix PostgreSQL unreachable — probe-only per Assumption A1; acquisition is an owner decision per D-16) | inventory row 6 |
