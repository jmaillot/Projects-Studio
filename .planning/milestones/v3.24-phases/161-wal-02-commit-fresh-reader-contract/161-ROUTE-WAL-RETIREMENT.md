# 161-ROUTE-WAL-RETIREMENT — WAL-02 standing-watch record (append-only, Phase 167 consumes verbatim)

Recorded: 2026-12-07 · Phase 161 (wal-02-commit-fresh-reader-contract) · Plan 05 Task 3 · D-17/D-22

> Append-only record. Nothing in the Phase 158/159 archive is rewritten. Phase 167's
> ledger closure consumes this note verbatim; full local recurrence of the same
> signature separately remains actionable until retirement.

## 1. Fix / candidate identity (exact SHA)

- **Fix commit (candidate): `826488bcbfb5705b0fd5facb1762217f43f74c19`** (`826488bc`)
  — SQLite `sqliteTx` commit-boundary correctness hardening, `db-adapter.mjs:646-663`,
  diagnosis-gated per `161-DIAGNOSIS.md` §7 under owner-authorized Branch A.
- Fix attestation: `161-EVIDENCE-MANIFEST.jsonl` `kind=attestation` row
  (`sha256After=b5d207ec…`, `allowlistAudit=clean`, D-27). Proof and gate rows below all
  ran against this candidate lineage (gate candidate `eec55ca218a38c632517ba6cd5588aa9f00eb26f`,
  which differs from `826488bc…` only by phase planning/evidence artifacts — no product
  bytes outside the allowlist: `db-adapter.mjs`, `test/wal-visibility-trace.test.mjs`).
- Contract seal: `161-CONTRACT-ADDENDUM.md` content sha256
  `c8fc8d2b3b3cc573f89147b72b21e6d76e52cc0575510587265c29963d3bd471` (D-21).

## 2. Cause class and confidence (P7, from 161-DIAGNOSIS.md §6, verbatim basis)

**Cause class: undetermined — no qualifying miss.** Confidence: HIGH that no
qualifying miss exists in the sealed Phase 161 parameter space on this machine
(12/12 controlled green negatives, operands fully consistent); confidence in ANY
causal mechanism: **none available — no mechanism is measured.** The fix is an
evidence-bounded correctness hardening (H1, the only hypothesis the historical
Phase 147 record ever pointed at), **not** a measured-mechanism remedy. The D-04
causal gap remains open.

## 3. Proof outcome — four disjoint batches, 20/20 first-attempt each (D-15/D-16/D-28, SC4)

| Batch | Engine | Attempts | Result | Proof basis |
|---|---|---|---|---|
| SQLite/WAL-SEQ | sqlite (node v24.21.0 / sqlite 3.53.4, local) | 1..20 contiguous | 20/20 `normal`, zero retries | P2 scoring basis (RESEARCH:165) |
| SQLite/WAL-PAIR | sqlite, `--test-concurrency=2` + `test/group-mappings-api.test.mjs` sibling | 1..20 contiguous | 20/20 `normal`, zero retries | SC4 pair requirement |
| PG/WAL-SEQ | pg (node v24.21.0 / postgresql 17.11, owner-approved disposable local Docker `postgres:17-alpine`) | 1..20 contiguous | 20/20 `normal`, zero retries | P2 scoring basis (pg) |
| PG/WAL-PAIR | pg, `--test-concurrency=2` + sibling | 1..20 contiguous | 20/20 `normal`, zero retries | SC4 pair requirement (pg) |

- 80 separately launched `RUNS=1` invocations (counted by invocations, never JSONL rows —
  D-16/T-161-14); every row identity-complete (D-25), hash-linked under
  `evidence/sqlite/proof-*` and `evidence/pg/proof-*` (D-23); distinct `proof` cohort (D-18).
- All 80 rows classification `normal` (writer-API-confirmed commit + fresh cross-process
  reader saw the committed row + rollback control clean + held snapshot pinned 0→0→1).
  **Zero qualifying misses; zero stop-bar hits; zero retries or replacements.**
- Engine-disjoint proof digests (per-batch `sha256` sets live in the manifest `kind=proof`
  rows; cohort digests for this note are the concatenation roots recorded there).
- Pair isolation held: no other campaign or gate ran concurrently with the batches;
  PAIR sibling completion verified from actual stdout test identities + suite footers.

## 4. Ordinary qualification gate (D-26)

- Candidate: `eec55ca218a38c632517ba6cd5588aa9f00eb26f` (same lineage as the fix
  attestation; delta vs `826488bc…` is phase planning/evidence artifacts only).
- `npm test`: **tests 3389 / pass 3356 / fail 0 / skipped 33, exit 0**, all WAL/PG/DB
  vars off, undisturbed. **Skip multiset digest exact: `d5dc5eeeede9767b38bfde37e38c913e986f2018075e1af67bc4d4ce10ddeda7`**
  (LC_ALL=C sorted, 33 names — zero additions/removals/renames).
- Count note: frozen STATE.md:42 quadruple was 3384/3351/0/33; the +5/+5 delta is
  exactly Plan 04's 5 always-on no-I/O verdict-parity unit tests (plan-authorized
  sibling, disclosed in 161-04-SUMMARY.md and the Plan 04 guard manifest row). The
  drift-sensitive identity (33-name skip multiset) is byte-exact — zero baseline drift.
- Hygiene: `npm run lint` exit 0 · `npm run format:check` exit 0 · `npm run build` exit 0.
- D-06 attestation: **EMPTY** — no D-06 instrumentation overlay was active for the gate
  (gate ran with `GSD_WAL_TRACE` unset; the gated harness test recorded its named
  default-off skip; attest from actual first-attempt signatures, not totals).
- Disclosed pre-qualification failures (preserved, resolved upstream per Plan 01 route (a)):
  one `npm test` exit-1 run on the stale release-identity pin (test hardcoded 3.22.1 vs
  shipped 3.22.2 at `5ac80a28`); resolved via CHANGELOG `[3.22.2]` section + test-pin sync
  (administrative deltas, no product bytes), plus hygiene-only eslint/prettier fixes to
  Plan 04's harness file (format-only). All recorded in the manifest `kind=gate` row.

## 5. Standing-watch trigger — QUOTED VERBATIM from the Phase 158 route note

> if any future CI run shows a fresh cross-process reader missing a writer-API-confirmed committed row, run the standing harness on the same machine/CI runner before any adapter change; never label such a finding "probably fixed"

(Canonical unquoted form, punctuation preserved — `158-ROUTE-WAL.md:136-137`, sealed in
`RESEARCH` DATA block `954ebe0a`.)

**Full local recurrence of the same signature separately remains actionable until
retirement.** This note never claims "probably fixed."

## 6. Retirement status

**Status: RETIRED-WITH-OPEN-CAUSAL-GAP (owner sign-off pending — see receipt below).**

- **SQLite facet: proven** — 20/20 WAL-SEQ + 20/20 WAL-PAIR first-attempt normals at the
  corrected SHA, plus the 12/12 matched same-machine load contrast (Plan 03) and the
  green ordinary gate.
- **PG facet: proven** — 20/20 WAL-SEQ + 20/20 WAL-PAIR first-attempt normals on real
  (non-matrix, disposable local Docker) PostgreSQL 17.11 under the owner-approved
  acquisition decision (manifest `pg-availability` row). **No D-29/D-31 escalation was
  needed — PG was available at slot time; no `kind=escalation` pg row exists and none
  is required.**
- **Causal gap: OPEN** — no measured mechanism (§2). The retirement rests on the
  standing-watch contract: the watch trigger above remains the operative detection
  instrument; any recurrence re-opens WAL-02 per its own terms. WAL-02 is marked
  `fixed` for Phase 167 ledger purposes **conditionally on this receipt**, never
  "probably fixed," and never on the green negatives as causal proof.
- The 158/159 archive is untouched; historical 40+4 and Phase 158's 40 normals remain
  separate cohorts from this phase's 80 proof + 12 contrast normals (D-18).

## 7. Joint owner sign-off receipt (D-22)

Pending: the receipt row (`kind=receipt`, sha256-hashed, covering the addendum + evidence
including this note) is appended to `161-EVIDENCE-MANIFEST.jsonl` ONLY upon the owner's
attributable sign-off via the Plan 05 Task 3 checkpoint. This note is complete except for
that receipt; Phase 167 must not consume it before the receipt row exists.
