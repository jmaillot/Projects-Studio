# 177-FLK03-DISPOSITION.md — Phase 177 FLK-03 disposition (fresh hunt at this milestone's HEAD — bounded negative re-affirmed)

```
Status: TERMINAL. Authored at the Plan 177-01 red-capture gate by the sole
sequential executor (owner authorization per 177-CONTEXT.md D-01..D-04,
decidedBy @jmaillot, decidedAt 2026-12-12, recorded as kind=owner-auth in
177-evidence/177-EVIDENCE-MANIFEST.jsonl, joined to the predeclaration sha256
f9fa87726938836054ea4fe7f21be4b21ebd5ddb1b6f4addc257face8eedfb95 and the
hunt-ledger sha256
7e9f676d4b06d34b178faa3d79e539b24f7db32902ea37437185acbccdc80ebe — both
computed with sha256sum from the on-disk files at this record's write time,
never copied from 174 and never recomputed by hand).
The red-capture gate records qualifyingRed: false. The phase ends here.
```

## 1. Outcome

Verdict: terminal bounded negative

(Selected mechanically from the predeclared binary enum — 177-PREDECLARATION.md
§5, branch 2: zero same-signature reds → the FLK-03 negative is re-affirmed as
terminal with this phase's fresh evidence. Predeclared verdict recorded before
interpretation, per D-01/D-02.)

The predeclared bounded hunt (Plan 177-01, ledger `177-evidence/hunt.jsonl`,
anchor `0f057322e34292a1cbc030bd30f5592b7cd6ba13` = post-176, pre-gate-178 —
this milestone's candidate HEAD per D-03, seam byte-identical to the
predeclaration pin at every launch) completed **13/13 predeclared cells,
first-attempt, zero stop-bar hits** and captured **no qualifying red**:

- **Loaded:** L1 loadedFull — full suite, exit 0 at 575,650 ms of the 900 s
  watchdog, footer **3654 tests / 3620 pass / 0 fail / 34 skipped** — exactly
  the 176-SUITE-RECORD quadruple at this HEAD (green on the FLK-03 domain:
  groups-config-api + group-mappings-api + helpers, fail 0). L2 loadedTargets —
  19,828 ms, exit 0, green.
- **Isolates:** I01–I06 exact-name D-82-6 recipe, green ×6 (exit 0,
  ~5,960–5,967 ms each); I07–I11 T-147-01 adjacent boot-ownership recipe,
  green ×5 (exit 0, ~6,030–6,064 ms each). No wrapper/skip/zero-match.
- **EADDRINUSE events:** **0** across all 13 cells (`grep -l EADDRINUSE` over
  the 13 raw stdout logs → no match; includes the T-147-01 occupied-port
  control recipe, which ran clean — the port was free).
- **FLK-03 signature reds** (EADDRINUSE refusing a `server.js` bind in a
  `groups-config-api`/`group-mappings-api` boot under suite load, with the
  five identity fields pid + /proc starttime + socket inode + fd join +
  netns): **0**.
- **Watchdogs fired: 0.** Budget: loaded 2/2, isolates 11/11 — predeclared
  exhaustion stop reached with no verdict-defining red (the honest negative
  path per predeclaration §5).
- Stop-bar hits: 0 (budget exhaustion was the closing bar, per predeclaration).
- Execution order honored as predeclared: I01 (tracer) first, then L1, L2,
  I02–I11 — serially, one spawn each, `attempt: 1` everywhere, no additions,
  no re-launches (the 174 `L2b` overrun did not recur).

## 2. Slot accounting

| Counter | Value |
|---|---|
| Attempted (intent+outcome, append-only `177-evidence/hunt.jsonl`) | 13 / 13 |
| Unrun | **0** |
| Partial / invalid / retried / watchdog-fired | 0 / 0 / 0 / 0 |
| Stop-bar hits | 0 |

(The ledger holds exactly 26 raw lines — 13 intents + 13 outcomes — with
**zero correction rows needed**: no duplicate launches, no budget overrun.
`177-evidence/diagnostics/flk03-audit.mjs` validates it: `AUDIT_HUNT_OK`,
`slots: loaded 2/2, isolates 11/11`, exit 0.)

## 3. Classification (P7, honest)

- **Cause class: `unresolved`.** No qualifying red was captured; the
  hypothesized assign→release→bind port-reuse mechanism was **neither captured
  nor eliminated** — it remains a hypothesis with zero evidentiary support and
  is recorded as no candidate.
- **SC1: explicitly UNMET.** The fresh anchor-equivalent hunt preserved no
  qualifying natural loaded red; the absence is explicit (this record), and
  **no fail-first credit is earned**.
- **No fix was made, staged, or credited.** Runtime/helper/test bytes are
  byte-identical to the pin at every launch (the driver re-verified the seam
  vs the pin before each spawn, `seamCleanVsPin: true` in every intent row;
  this plan moved zero product bytes and zero test bytes). FLAKE-01 is
  **not fixed**.

## 4. Cumulative sampling context (kept separate, never blended)

- Phase 155 archived campaign: **722 boots / 17 attempts** — 0 unattributed
  leakage instances; intact controls.
- Phase 162 hunt: **741 boots / 17 attempts** — 0 candidate reds.
- Phase 167 requalification: **3 boots** — 0 candidate reds.
- Phase 174 fresh hunt: **13 cells** (owner-ordered clean re-run, ledger
  `evidence/hunt-rerun.jsonl` in the 174 tree) — 0 EADDRINUSE events, 0
  same-signature reds.
- **Phase 177 fresh hunt (this run): 13 cells** (ledger
  `177-evidence/hunt.jsonl`) — 0 EADDRINUSE events, 0 same-signature reds, 0
  identity-trace reds; raw artifacts hashed per row under
  `/tmp/opencode/phase177-raw-<runId>/`.

Each campaign's boots are reported separately and are NEVER blended with
another's. Across four prior campaigns PLUS this fresh run, zero
same-signature reds have been observed. This is sampling evidence of rarity,
**never proof of absence**, and never a substitute for the sealed fail-first
bar.

## 5. FLAKE-01 stays keep-open — canonical reopening trigger (verbatim)

From 160-CONTRACTS.md FLK-03 (sealed), as sealed into 162-CONTRACT-ADDENDUM.md
(identical block to 177-PREDECLARATION.md §2):

> Any **same-signature red** — `EADDRINUSE` refusing a `server.js` bind in a
> `groups-config-api`/`group-mappings-api` boot under suite load — captured
> with an active identity trace (pid + /proc starttime + socket inode + fd
> join + netns), at the then-current anchor-equivalent bytes; **or**
> provision of the original Phase 149 raw logs with independently verifiable
> provenance (checkpoint option `provide-historical-trace`). Either reopens
> the chase without waiving the protocol.

Nothing in Phase 177 consumed or weakened this trigger. Fresh evidence cited:
the 177 ledger (`177-evidence/hunt.jsonl`, 26 raw lines → 13 intents / 13
outcomes, sha256
`7e9f676d4b06d34b178faa3d79e539b24f7db32902ea37437185acbccdc80ebe`); exit
codes L1 = 0, L2 = 0, I01–I11 = 0 ×11; zero EADDRINUSE observations anywhere
in the raw artifacts; watchdogs 0. The Phase 149 routed red
(`EADDRINUSE 127.0.0.1:35055`, `groups-config-api.test.mjs:195`, conc-2)
remains identity-incomplete (no raw log, no SHA) — never backfilled. The
carried status line stands at `.planning/STATE.md:63` ("FLK-03 terminal
bounded negative re-affirmed at Phase 174 (fresh 13-cell evidence); D89-01
closed record-only citing the 2026-12-10 owner decision. Reopen conditions
stand."), re-measured at this phase's HEAD; the owner-decision string lives at
`.planning/milestones/v3.27-ROADMAP.md:133` (re-measured, live at HEAD).

## 6. Evidence links

| Record | Locator | Integrity (sha256) |
|---|---|---|
| Predeclaration (SC-1: authoredAt 2026-12-12T22:13:33Z < first intent wall 2026-12-12T22:14:42.105Z — asserted mechanically by the Plan 177-01 Task 1 verify) | `.planning/phases/177-evidence-re-seal-housekeeping/177-PREDECLARATION.md` | `f9fa87726938836054ea4fe7f21be4b21ebd5ddb1b6f4addc257face8eedfb95` |
| Hunt ledger — evidence of record (append-only: 13 intents + 13 outcomes → 13/13 slots) | `.planning/phases/177-evidence-re-seal-housekeeping/177-evidence/hunt.jsonl` | `7e9f676d4b06d34b178faa3d79e539b24f7db32902ea37437185acbccdc80ebe`; every raw artifact hashed per row, re-verified by `177-evidence/diagnostics/flk03-audit.mjs` (`AUDIT_HUNT_OK`, exit 0) |
| Evidence manifest (pin → owner-auth → hunt-complete → red-capture-gate → flk03-verdict rows, ascending `at`) | `.planning/phases/177-evidence-re-seal-housekeeping/177-evidence/177-EVIDENCE-MANIFEST.jsonl` | append-only; the `flk03-verdict` row carries `ledgerSha256` + `predeclarationSha256` computed from the on-disk files at write time |
| Validator (byte copy of 174's, `LEDGER` re-pointed to `177-evidence/hunt.jsonl`) | `.planning/phases/177-evidence-re-seal-housekeeping/177-evidence/diagnostics/flk03-audit.mjs` | `69a23c00c66c0d9ab3c66f62ab0b0555ecf23b551f1f731df4f2f82e2c83d8a2` |
| Preflight (read-only inventory, zero launches; archive clean pre-run) | `.planning/phases/177-evidence-re-seal-housekeeping/177-PREFLIGHT.md` | `4ef8c022580fd4aadbb14daa73cb71ca0323b41d431df203d66698a1d152ecf1` |
| Raw artifacts (this run) | `/tmp/opencode/phase177-raw-<runId>/` | sha256 + byte counts in every outcome row (outside git; retention per 162-PREFLIGHT §5) |
