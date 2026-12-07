# 162-DISPOSITION.md — Phase 162 FLK-03 terminal disposition (Branch B — bounded negative)

```
Status: TERMINAL. Authored by Branch B at the Plan 162-02 Task 3 owner gate
(sole author per the campaign seal — Wave 5's append-only disposition is
mutually exclusive with this file and NEVER launches). Owner decision:
@jmaillot, 2026-12-07, verbatim answer "Branch B — stop (Recommended)",
recorded as kind=route-receipt (decision=stop-branch-b) in
evidence/162-EVIDENCE-MANIFEST.jsonl, joined to the diagnosis sha256
5224a2792fcbdbf4e5d62682abb40c83b20dfc05fd4caf73d5b1e40e128c551d.
Plans 162-03/04/05 do NOT launch for the FLK-03 lane. The phase ends here.
```

## 1. Outcome — bounded negative, stated plainly

The sealed bounded local fail-first hunt (Plan 162-02, source pin
`878c85cdcb0b7e81ea4e4638b55ba46afbae9f88` = owner heal `v3.24.4`, seam
byte-identical to sealed candidate `7a6eb2a4…`) completed **17/17 sealed
cells, first-attempt, zero stop-bar hits** and captured **no qualifying red**:

- **Loaded:** C1-L full suite (530 s of the 900 s cap, exit 0) —
  **3389 / 3356 / 0 fail / 33 skipped**, byte-equal to the frozen 161 gate
  reference; C2-L loaded subset (19.8 s, exit 0) — **38/38**, cell VALID
  (distinct target workers 3183607/3183606 joined by pid/parent+source;
  boot windows INTERSECT on the same monotonic clock — a true contention
  probe, not a null).
- **Isolates:** C1-I01–I10 + C2-I11–I15, exact-name D-82-6 recipe —
  green-exact ×15 (named case executed exactly once and passed in every run;
  no wrapper/skip/zero-match).
- **EADDRINUSE events:** exactly **2** across the campaign — both the
  **designed** T-147-01 occupied-port control (barred as substitute
  diagnosis per 160-CONTRACTS FLK-03 / 155-ROUTE.md:83), both absorbed by
  the owned-readiness gate, neither surfaced to test output.
- **FLK-03 signature reds** (EADDRINUSE refusing a `server.js` bind in a
  `groups-config-api`/`group-mappings-api` boot under suite load): **0**.
- Budget: loaded 2/2, isolates 15/15 — predeclared exhaustion stop
  (2 completed cycles, no named mechanism → escalate to owner, never extend).

## 2. Slot accounting

| Counter | Value |
|---|---|
| Attempted (intent+outcome, append-only `evidence/hunt.jsonl`) | 17 / 17 |
| Unrun | **0** |
| Partial / invalid / retried / watchdog-fired | 0 / 0 / 0 / 0 |
| Stop-bar hits | 0 |

## 3. Classification (P7, honest)

- **Cause class: `unresolved`.** No qualifying red was captured; the
  hypothesized assign→release→bind port-reuse mechanism (D-04 target) was
  **neither captured nor eliminated** — it remains a hypothesis with zero
  evidentiary support and is recorded as no candidate.
- **SC1: explicitly UNMET.** The sealed unchanged-byte hunt preserved no
  qualifying natural loaded red; the absence is explicit (this record), and
  **no fail-first credit is earned**. D-12 qualification: not met.
- **No fix was made, staged, or credited.** Runtime/helper/test bytes are
  byte-identical to the pin at every launch (launcher-validated before each
  of the 17 spawns). FLAKE-01 is **not fixed**.

## 4. Cumulative sampling context (kept separate, never blended)

- Phase 155 archived campaign: **722 boots / 17 attempts** — 0 unattributed
  leakage instances; intact controls.
- Phase 162 hunt: **741 boots / 17 attempts** — 0 candidate reds; 0 unknown
  identity fields on child pre-binds; per-boot socket inode + fd join
  recorded as **unknown** (in-stream observational limit; live full identity
  joins exist only from the Wave-1 calibration controls,
  `AUDIT_CALIBRATION_OK`).
- Combined ~1465 boots across two independent intact-control campaigns on
  candidate-equivalent seam bytes have produced zero same-signature reds.
  This is sampling evidence of rarity, **never proof of absence**, and never
  a substitute for the sealed fail-first bar.

## 5. FLAKE-01 stays keep-open — canonical reopening trigger (verbatim)

From 160-CONTRACTS.md FLK-03 (sealed), as sealed into 162-CONTRACT-ADDENDUM.md:

> Any **same-signature red** — `EADDRINUSE` refusing a `server.js` bind in a
> `groups-config-api`/`group-mappings-api` boot under suite load — captured
> with an active identity trace (pid + /proc starttime + socket inode + fd
> join + netns), at the then-current anchor-equivalent bytes; **or**
> provision of the original Phase 149 raw logs with independently verifiable
> provenance (checkpoint option `provide-historical-trace`). Either reopens
> the chase without waiving the protocol.

Nothing in Phase 162 consumed or weakened this trigger. The Phase 149 routed
red (`EADDRINUSE 127.0.0.1:35055`, `groups-config-api.test.mjs:195`, conc-2)
remains identity-incomplete (no raw log, no SHA) — never backfilled.

## 6. Evidence links

| Record | Locator | Integrity |
|---|---|---|
| Diagnosis note | `.planning/phases/162-flk-03-owned-listener-boot/162-DIAGNOSIS.md` | sha256 `5224a2792fcbdbf4e5d62682abb40c83b20dfc05fd4caf73d5b1e40e128c551d` |
| Hunt ledger (append-only, 34 rows: 17 intents + 17 outcomes) | `.planning/phases/162-flk-03-owned-listener-boot/evidence/hunt.jsonl` | sha256 at close `557f5367e707df341c831c42c6311ec3…`; every raw artifact hashed per row, re-verified by `driver.mjs audit hunt` (`AUDIT_HUNT_OK`, exit 0) |
| Evidence manifest (seal → decision → attestation → 17 hunt-cell rows → hunt-complete attestation → route-receipt) | `.planning/phases/162-flk-03-owned-listener-boot/evidence/162-EVIDENCE-MANIFEST.jsonl` | append-only; route receipt `AUDIT_ROUTE_OK`, exit 0; `--require-proceed` refuses by design (`AUDIT_ROUTE_BLOCKED`) — Waves 3–5 stay locked |
| Campaign seal | `162-CONTRACT-ADDENDUM.md` (manifest row 1) | sha256 `7da6b177782ab00033411d6d00ca2f3ce713166cb9b4a32046670fd2196d0bb9` |
| Raw artifacts | `/tmp/opencode/phase162-raw-<runId>/` | sha256 + byte counts in every outcome row (retention per 162-PREFLIGHT §5) |

Route receipt: `stop-branch-b` · decidedBy `@jmaillot` · decidedAt
`2026-12-07` · verbatim response `"Branch B — stop (Recommended)"` · joint
D-10 receipt recorded in the same row.
