# 174-DISPOSITION.md — Phase 174 FLK-03 terminal disposition (fresh hunt — bounded negative re-affirmed)

```
Status: TERMINAL. Authored at the Plan 174-03 red-capture gate by the sole
sequential executor (owner authorization per 174-OWNER-AUTH.md — decision
authorize-fresh-hunt, decidedBy @jmaillot, decidedAt 2026-12-12, verbatim
answer "Authorize — 13-slot budget (Recommended)", recorded as kind=owner-auth
in evidence/174-EVIDENCE-MANIFEST.jsonl, joined to the predeclaration sha256
3791bc4cfb1c16739725c1a91d5cacda193007233b72ff139d6f4dc094956a49 and the
hunt-ledger sha256
ec5fa5dd60321e2a33e02be97238f6279a28e8e672c3dfa298e6add06a365330 — the
owner-ordered clean re-run ledger `evidence/hunt-rerun.jsonl`; the first-run
ledger `evidence/hunt.jsonl` (sha256
ba1af94ea682b221dede9c217425929ffe2091d130111da72587e5ead8849807) remains
append-only superseded history per the `hunt-rerun` manifest row).
The red-capture gate records qualifyingRed: false. The phase ends here.
```

## 1. Outcome

Verdict: terminal bounded negative

(The single verdict line above is the phase's one honest outcome — enum value
per predeclaration §5.)

The owner-authorized fresh bounded hunt (Plan 174-02 — the owner-ordered
clean re-run, ledger `evidence/hunt-rerun.jsonl`, anchor
`4668091a94b116bc5e6db0d8f7cd07a66f5ae427` = the post-173 final candidate,
seam byte-identical to the predeclaration pin at every launch) completed
**13/13 predeclared cells, first-attempt, zero stop-bar hits** and captured
**no qualifying red**:

- **Loaded:** L1 loadedFull — full suite (237 tracked test files, exit 0 at
  575.7 s of the 900 s watchdog) — green on the FLK-03 domain (groups-config-api
  + group-mappings-api + helpers, fail 0). With `GSD_QUALIFY_EVIDENCE_ROOT`
  scoped OUT of suite children (owner SC-5 ruling F-3, applied by construction
  in the re-run driver), the first run's 2 env-scope instrument failures did
  not reproduce; the instrument finding itself remains recorded in
  174-FLK03-OPEN-FINDINGS.md (first-run history, outside this verdict). L2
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
| Attempted (intent+outcome, append-only `evidence/hunt-rerun.jsonl`) | 13 / 13 |
| Unrun | **0** |
| Partial / invalid / retried / watchdog-fired | 0 / 0 / 0 / 0 |
| Stop-bar hits | 0 |

(The clean re-run ledger holds exactly 26 raw lines — 13 intents + 13
outcomes — with **no correction rows needed**: no duplicate launches, no
budget overrun. `diagnostics/flk03-audit.mjs` validates it unmodified:
`AUDIT_HUNT_OK`, exit 0.)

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
- **Phase 174 fresh hunt (this run): 13 cells** (owner-ordered clean re-run,
  ledger `evidence/hunt-rerun.jsonl`) — 0 EADDRINUSE events, 0 same-signature
  reds, 0 identity-trace reds; raw artifacts hashed per row under
  `/tmp/opencode/phase174-raw-rerun-<runId>/`. (First-run ledger
  `evidence/hunt.jsonl` — also 0 qualifying reds — kept as append-only
  superseded history, never blended.)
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
the 174 clean re-run ledger (`evidence/hunt-rerun.jsonl`, 26 raw lines → 13
intents / 13 outcomes, sha256
`ec5fa5dd60321e2a33e02be97238f6279a28e8e672c3dfa298e6add06a365330`; the
superseded first-run ledger `evidence/hunt.jsonl` remains append-only
history); exit codes L1 = 0, L2 + I01–I11 = 0 ×12; zero
EADDRINUSE observations anywhere in the raw artifacts. The Phase 149 routed
red (`EADDRINUSE 127.0.0.1:35055`, `groups-config-api.test.mjs:195`, conc-2)
remains identity-incomplete (no raw log, no SHA) — never backfilled.

## 6. Evidence links

| Record | Locator | Integrity |
|---|---|---|
| Predeclaration (SC-1: authored 2026-12-12T07:56:27Z < first rerun intent 09:03:36.859Z) | `.planning/phases/174-reopen-evidence-at-the-sealed-candidate/174-PREDECLARATION.md` | sha256 `3791bc4cfb1c16739725c1a91d5cacda193007233b72ff139d6f4dc094956a49` |
| Hunt ledger — evidence of record (clean re-run, append-only: 13 intents + 13 outcomes → 13/13 slots) | `.planning/phases/174-reopen-evidence-at-the-sealed-candidate/evidence/hunt-rerun.jsonl` | sha256 `ec5fa5dd60321e2a33e02be97238f6279a28e8e672c3dfa298e6add06a365330`; every raw artifact hashed per row, re-verified by `diagnostics/flk03-audit.mjs` (UNMODIFIED, byte-identical copy) (`AUDIT_HUNT_OK`, exit 0). Superseded first-run ledger `evidence/hunt.jsonl` (sha256 at close `ba1af94ea682b221dede9c217425929ffe2091d130111da72587e5ead8849807`) kept as append-only history per the `hunt-rerun` manifest row |
| Evidence manifest (pin → owner-auth → hunt-complete → red-capture-gate → verdict → d89-01-record → hunt-rerun rows) | `.planning/phases/174-reopen-evidence-at-the-sealed-candidate/evidence/174-EVIDENCE-MANIFEST.jsonl` | append-only; hunt-complete attestation (13 attempted / 0 unrun / 0 partial / 0 retried / reds 0); `hunt-rerun` row records the ledger supersession |
| Instrument finding (L1 env-scope red, first run — outside this verdict) | `.planning/phases/174-reopen-evidence-at-the-sealed-candidate/174-FLK03-OPEN-FINDINGS.md` | recorded separately from the FLK-03 verdict; did not reproduce in the clean re-run |
| Raw artifacts (clean re-run) | `/tmp/opencode/phase174-raw-rerun-<runId>/` | sha256 + byte counts in every rerun outcome row (outside git; retention per 162-PREFLIGHT §5) |
