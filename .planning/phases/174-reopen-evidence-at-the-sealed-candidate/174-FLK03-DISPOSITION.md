# 174-DISPOSITION.md — Phase 174 FLK-03 terminal disposition (fresh hunt — bounded negative re-affirmed)

```
Status: TERMINAL. Authored at the Plan 174-03 red-capture gate by the sole
sequential executor (owner authorization per 174-OWNER-AUTH.md — decision
authorize-fresh-hunt, decidedBy @jmaillot, decidedAt 2026-12-12, verbatim
answer "Authorize — 13-slot budget (Recommended)", recorded as kind=owner-auth
in evidence/174-EVIDENCE-MANIFEST.jsonl, joined to the predeclaration sha256
3791bc4cfb1c16739725c1a91d5cacda193007233b72ff139d6f4dc094956a49 and the
hunt-ledger sha256
ba1af94ea682b221dede9c217425929ffe2091d130111da72587e5ead8849807).
The red-capture gate records qualifyingRed: false. The phase ends here.
```

## 1. Outcome

Verdict: terminal bounded negative

(The single verdict line above is the phase's one honest outcome — enum value
per predeclaration §5.)

The owner-authorized fresh bounded hunt (Plan 174-02, anchor
`4668091a94b116bc5e6db0d8f7cd07a66f5ae427` = the post-173 final candidate,
seam byte-identical to the predeclaration pin at every launch) completed
**13/13 predeclared cells, first-attempt, zero stop-bar hits** and captured
**no qualifying red**:

- **Loaded:** L1 loadedFull — full suite (227 tracked test files, 3,648 tests:
  3,612 pass / 2 instrument-adjacent fails / 34 skipped), exit 1 at 576 s of
  the 900 s watchdog; the 2 failures are the `GSD_QUALIFY_EVIDENCE_ROOT`
  env-scope instrument finding recorded in 174-FLK03-OPEN-FINDINGS.md —
  **not** the FLK-03 signature (no EADDRINUSE, no identity trace) and per
  predeclaration §2 they do not reopen the chase; on the FLK-03 domain
  (groups-config-api + group-mappings-api + helpers) L1 is green. L2
  loadedTargets — 19.8 s, exit 0, green.
- **Isolates:** I01–I06 exact-name D-82-6 recipe, green ×6 (exit 0, ~5,960 ms
  each); I07–I11 T-147-01 adjacent boot-ownership recipe, green ×5
  (exit 0, ~6,040 ms each). No wrapper/skip/zero-match.
- **EADDRINUSE events:** **0** across all 13 cells (including the T-147-01
  occupied-port control recipe, which ran clean — the port was free).
- **FLK-03 signature reds** (EADDRINUSE refusing a `server.js` bind in a
  `groups-config-api`/`group-mappings-api` boot under suite load, with the
  five identity fields): **0**.
- Budget: loaded 2/2, isolates 11/11 — predeclared exhaustion stop reached
  with no verdict-defining red (the honest negative path per predeclaration §5).
- Stop-bar hits: 0 (budget exhaustion was the closing bar, per predeclaration).

## 2. Slot accounting

| Counter | Value |
|---|---|
| Attempted (intent+outcome, append-only `evidence/hunt.jsonl`) | 13 / 13 |
| Unrun | **0** |
| Partial / invalid / retried / watchdog-fired | 0 / 0 / 0 / 0 |
| Stop-bar hits | 0 |

(Corrections-aware counts: the raw ledger holds 14 intents + 14 outcomes +
2 `hunt-ledger-correction` rows; the 2 L2b diagnostic rows are reclassified
`hunt-diagnostic` — retained, hashed, counted **nowhere** in the budget.
The audit validates 13/13 with corrections applied: `AUDIT_HUNT_OK`, exit 0.)

## 3. Classification (P7, honest)

- **Cause class: `unresolved`.** No qualifying red was captured; the
  hypothesized assign→release→bind port-reuse mechanism (D-04 target) was
  **neither captured nor eliminated** — it remains a hypothesis with zero
  evidentiary support and is recorded as no candidate.
- **SC1: explicitly UNMET.** The fresh anchor-equivalent hunt preserved no
  qualifying natural loaded red; the absence is explicit (this record), and
  **no fail-first credit is earned**. D-12 qualification: not met.
- **No fix was made, staged, or credited.** Runtime/helper/test bytes are
  byte-identical to the pin at every launch (launcher-validated before each
  spawn; byte-neutrality re-asserted against the candidate pin at Phase
  close). FLAKE-01 is **not fixed**.

## 4. Cumulative sampling context (kept separate, never blended)

- Phase 155 archived campaign: **722 boots / 17 attempts** — 0 unattributed
  leakage instances; intact controls.
- Phase 162 hunt: **741 boots / 17 attempts** — 0 candidate reds; 0 unknown
  identity fields on child pre-binds; per-boot socket inode + fd join
  recorded as **unknown** (in-stream observational limit; live full identity
  joins exist only from the Wave-1 calibration controls,
  `AUDIT_CALIBRATION_OK`).
- Phase 167 requalification: **3 boots** — 0 candidate reds.
- **Phase 174 fresh hunt (this run): 13 cells** — 0 EADDRINUSE events, 0
  same-signature reds, 0 identity-trace reds; raw artifacts hashed per row
  under `/tmp/opencode/phase174-raw-<runId>/`.
- Combined ~1,466 pre-existing boots across three prior campaigns PLUS the
  fresh 174 run (reported separately, never blended) have produced zero
  same-signature reds. This is sampling evidence of rarity, **never proof of
  absence**, and never a substitute for the sealed fail-first bar.

## 5. FLAKE-01 stays keep-open — canonical reopening trigger (verbatim)

From 160-CONTRACTS.md FLK-03 (sealed), as sealed into 162-CONTRACT-ADDENDUM.md:

> Any **same-signature red** — `EADDRINUSE` refusing a `server.js` bind in a
> `groups-config-api`/`group-mappings-api` boot under suite load — captured
> with an active identity trace (pid + /proc starttime + socket inode + fd
> join + netns), at the then-current anchor-equivalent bytes; **or**
> provision of the original Phase 149 raw logs with independently verifiable
> provenance (checkpoint option `provide-historical-trace`). Either reopens
> the chase without waiving the protocol.

Nothing in Phase 174 consumed or weakened this trigger. Fresh evidence cited:
the 174 ledger (`evidence/hunt.jsonl`, 30 raw lines → corrected 13 intents /
13 outcomes, sha256
`ba1af94ea682b221dede9c217425929ffe2091d130111da72587e5ead8849807`); exit
codes L1=1 (instrument-only, no identity trace), L2 + I01–I11 = 0 ×12; zero
EADDRINUSE observations anywhere in the raw artifacts. The Phase 149 routed
red (`EADDRINUSE 127.0.0.1:35055`, `groups-config-api.test.mjs:195`, conc-2)
remains identity-incomplete (no raw log, no SHA) — never backfilled.

## 6. Evidence links

| Record | Locator | Integrity |
|---|---|---|
| Predeclaration (SC-1: authored 2026-12-12T07:56:27Z < first intent 08:02:52Z) | `.planning/phases/174-reopen-evidence-at-the-sealed-candidate/174-PREDECLARATION.md` | sha256 `3791bc4cfb1c16739725c1a91d5cacda193007233b72ff139d6f4dc094956a49` |
| Hunt ledger (append-only: 14 intents + 14 outcomes + 2 corrections → 13/13 slots) | `.planning/phases/174-reopen-evidence-at-the-sealed-candidate/evidence/hunt.jsonl` | sha256 at close `ba1af94ea682b221dede9c217425929ffe2091d130111da72587e5ead8849807`; every raw artifact hashed per row, re-verified by `diagnostics/flk03-audit.mjs` (`AUDIT_HUNT_OK`, exit 0) |
| Evidence manifest (pin → owner-auth → hunt-complete → red-capture-gate → verdict rows) | `.planning/phases/174-reopen-evidence-at-the-sealed-candidate/evidence/174-EVIDENCE-MANIFEST.jsonl` | append-only; hunt-complete attestation (13 attempted / 0 unrun / 0 partial / 0 retried / reds 0) |
| Instrument finding (L1 env-scope red — outside this verdict) | `.planning/phases/174-reopen-evidence-at-the-sealed-candidate/174-FLK03-OPEN-FINDINGS.md` | recorded separately from the FLK-03 verdict |
| Raw artifacts | `/tmp/opencode/phase174-raw-<runId>/` | sha256 + byte counts in every outcome row (outside git; retention per 162-PREFLIGHT §5) |
