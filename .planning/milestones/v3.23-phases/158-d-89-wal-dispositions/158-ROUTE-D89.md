# 158-ROUTE-D89.md — D-89 terminal-bundle route (Phase 158)

Frozen (predeclaration): 2026-12-06, before the first watch invocation. Canonical protocol:
`.planning/milestones/v3.23-phases/154-evidence-intake-proof-protocol/evidence/PROTOCOL.md`
(cited verbatim per P8 — this route never restates or renegotiates it). Historical
provenance: [158-HISTORICAL.md](158-HISTORICAL.md) (Section A). Driver:
`diagnostics/driver.mjs` (recipes sealed in `diagnostics/manifest.json`; ad hoc argv is
rejected everywhere).

route: pending-watch (a natural red supersedes everything below; otherwise induced at
budget end per D-02)

## Predeclaration (frozen before the first invocation)

### Watch budget (D-02: watch first, induced only at exhaustion)

- Cycle 1 — 15 slots:
  - `C1-I01`..`C1-I10` run `node --test --test-name-pattern='89-05 DR route phrase matrix' test/restore-instance.test.mjs` (isolated, fresh process/fixture, retries = 0);
  - `C1-R01`..`C1-R05` run `node --test test/restore-routes.test.mjs` (whole file).
- Cycle 2 — 15 slots:
  - `C2-P01`..`C2-P15` run `node --test --test-concurrency=2 --test-timeout=120000 test/restore-instance.test.mjs test/restore-routes.test.mjs`.
- **watchSlots=30** total; 2 cycles; no other loaded or isolated retries.
- Eligibility: the selected case must actually execute (or the required whole-suite shape
  must be complete) — a skip, a no-match or a partial run is **not** a clean negative and
  is preserved as its own class; boot/setup/off-signature failures are classified as such,
  never as D-89 observations.

### Stop rules and escalations (all predeclared)

- A **matching natural red** (named D-89 case red with a parseable `pollDb timeout — `
  bundle from either restore family) stops the watch immediately and supersedes the
  induced slot. **No fallback and no induction after a matching natural red.**
- Immediate escalation (owner checkpoint, no extra attempts) for: incomplete budgets,
  degraded natural capture (missing leg fields or leg `error` — gap explicit, never
  substituted with an invented full bundle), and **sibling-only natural red**
  (restore-routes topology: reported deadline `20000`, no `asReaderApi` — routes with
  origin, reported deadline and topology preserved; it surfaces the SC1 repaired-seam
  gap rather than silently running induction or marking SC1 proved). **No implicit SC1
  waiver in any of these cases.**

### Induction (conditional, exactly once)

- `D89-INDUCE-01` — granted **only after 30 eligible natural greens and no matching
  natural red**; the driver refuses otherwise.
- Uses the isolated selector above against a **private detached anchor tree**
  (`91f0fc8f17d33a61ff33d4a0232fbc09da882537`) with **one hashed private overlay**
  (spec sealed in `diagnostics/manifest.json` → `overlay`) retaining the real read but
  changing only the Boot B callback's `pre_restore` readiness return to never resolve;
  `probeRow`, predicate descriptor, helpers, timers, database and server untouched.
- Outer watchdog frozen at **180 000 ms** for this run (setup + full 60 s deadline +
  probes + teardown); sufficient serial-watch watchdogs (600 s) for watch slots.
- The overlay is reversed in teardown and re-attested; it is never committed; the
  induced label never upgrades itself to natural (D-03). Shape validation + routing
  evidence only — never P1 fail-first.

### Owner adjudication contract (D-04, locked)

- The terminal bundle routes via this record + an immediate @jmaillot interactive
  checkpoint carrying the bundle summary, the ledger link and what remains unknown.
- Deadline: **60000 ms (60 000 ms) from actual presentation** (same value as the poll deadline).
- Verified controller expiry + same-session resume ⇒ auto-close recorded as
  **owner-deadline-applied** (environment-class, NOT fixed) — never as an affirmation.
  Dismissal, transport error, late response and ties without verified controller
  ordering are never assent (classifier: `classifyCheckpointReceipt`).

### Both decision wordings (D-05 — predeclared before routing)

- 'fixed' requires a named mechanism + red-before/green-after + ×20 proof on the poll seam.
- otherwise environment-class NOT-fixed with reopening trigger.
- Reopening trigger (exact, sealed): **“the next discriminating bundle from either restore family reopens the record”** — canonical unquoted form: the next discriminating bundle from either restore family reopens the record
- Bundle legs are quoted verbatim in the disposition record.

### Evidence layout (D-09/D-10)

- Lane ledger: `evidence/d89-attempts.jsonl`; raw per slot: `evidence/d89/raw/<id>/`.
  The WAL lane (`evidence/wal-attempts.jsonl`, `evidence/wal/raw/<id>/`) stays fully
  distinct — cross-lane credit is refused by the driver and both audits.
- Reviewed evidence is sealed **in the current repository**, not only in a detached tree
  or temp path; raw text is secret-scanned before durable publication (T-158-03).

## Attempt ledger

Append-only via `evidence/d89-attempts.jsonl` (kinds allowlisted; intent before
invocation; raw outcome before interpretation). Human-readable summary rows are appended
below the marker as they close.

<!-- observed-outcomes: append-only below this line -->

### Observed — Cycle 1 isolated + whole-routes, Cycle 2 paired, induction gap (2026-12-07, Task 158-02-02)

- **Watch complete: 30/30 slots consumed, 30/30 eligible natural greens, zero matching natural reds, zero invalids, zero non-observing outcomes.** Per cycle:
  - Cycle 1 isolated (`C1-I02`…`C1-I10`, 9 slots): exit 0, named case executed+passed (`named=true/false`), isolated fresh process, retries=0 — 9 eligible greens.
  - Cycle 1 whole-routes (`C1-R01`…`C1-R05`, 5 slots): exit 0, complete whole-suite shape (22/22 pass, 0 fail, 0 skipped, 0 cancelled) — 5 eligible greens.
  - Cycle 2 paired (`C2-P01`…`C2-P15`, 15 slots): exit 0, complete paired shape (32/32 pass, `--test-concurrency=2 --test-timeout=120000`), 21.9–22.1 s each — 15 eligible greens.
- **Grant condition met** (exactly 30 eligible natural greens, no matching red) → `d89-induce` run **exactly once** (`D89-INDUCE-01`, private detached anchor `91f0fc8f`, hashed one-hunk overlay, 180 s watchdog).
- **Failed induction — auditable gap, NOT a second induction.** The induced invocation failed in **Boot A setup** (server did not start; `ERR_MODULE_NOT_FOUND: @office-kit/xlsx` — the private anchor tree had no dependency link): the overlay and the poll seam were **never exercised**, no bundle exists, classification `no-bundle`, exit 1. Overlay reverted + re-attested (`overlayReverted=true`), private tree removed, no lingering process, zero installs performed. Per the sealed contract ("run d89-induce exactly once; a failed induction stays an auditable gap, not a second induction") the slot stays consumed and was NOT re-run. Deviation fix (dormant): `d89Induce` now derives a `node_modules` symlink to the installed tree after re-proving manifests anchor-identical (157 precedent; T-158-SC — zero installs); the fix is inert unless an owner explicitly authorizes any future induction.
- **Net terminal-evidence state: explicit SC1 gap.** No full instance-seam terminal bundle exists (natural red never occurred in the frozen window; the one permitted induced capture is consumed on a setup defect). Protected sources, poll contract (`timeoutMs: 60000` = 3/0, `setTimeout(tick, 40)` = 1/2), and all route/recipe/budget seals unchanged throughout; gates after fix: `CONTROLS_OK spawns=0 campaignRows=0` (60/60), `PREFLIGHT_OK checkpoint=verified`, `AUDIT_D89_OK stage=slot`, `AUDIT_D89_OK stage=capture` (rows=94). The gap routes to the immediate owner checkpoint (DEC-158-D89) — no extra measurement authorized.

### Observed — DEC-158-D89 adjudication (2026-12-07T00:12:46Z, Task 158-02-03, checkpoint:decision gate=blocking-human)

- **Timed checkpoint executed on the verified Wave-0 channel pattern** (blocking interactive question + automation controller for timed expiry): presented `00:11:29Z`, cutoff `00:12:29Z` (+60 000 ms exactly), controller `aut_24dd786a00016wLiceGsKqZ6ls` fired on schedule `00:12:46Z` (controller-driven expiry), same-session resume verified (`00:36:45Z`). Receipt: `evidence/d89-checkpoint-DEC-158-D89.json` (event notes: `evidence/d89-checkpoint-DEC-158-D89-notes.md`), validated via driver `audit-receipt` → **`owner-deadline-applied`, `assent=false`**.
- **Owner interaction retained verbatim, never a decision:** the channel returned a free-text reply — *"I dont understand, do whats best"* — with no option selected and no channel-exposed timestamp, so its timing vs cutoff is unverifiable. Per `classifyCheckpointReceipt` and D-04/D-05 it is carried in the receipt's `ownerInteraction` field (practice-receipt pattern) as a NON-DECISION: no attributable on-time selection, never assent, never an authorization of any option. The deadline event is not rewritten by it.
- **Recorded disposition (D-04 deadline semantics, NOT owner affirmation):** cause class `environment-class`, disposition **NOT fixed**, confidence **low** (no discriminating evidence in either direction — the class follows the Phase 150 precedent + D-04 deadline semantics, not a captured mechanism), decision basis = verified controller expiry + verified resume, actor = owner-deadline-applied (no attributable on-time owner selection). **Reopening trigger (exact, sealed):** the next discriminating bundle from either restore family reopens the record. `bundleRef: null`.
- **SC1 remains explicitly UNMET on the route (retained even after deadline-based record closure):** no repaired-seam bundle exists — 30/30 eligible natural greens, zero matching reds, zero degraded/sibling captures, and the single induced fallback was consumed on a Boot A setup defect without ever exercising the overlay or poll seam. The 'fixed' bar (named mechanism + red-before/green-after + ×20 proof) is unreachable on this evidence and was never claimed. **Phase acceptance on the repaired-seam criterion (D89-01 SC1) stays blocked** unless the stated criterion is met by a future discriminating bundle or the owner explicitly changes the governing criteria — reconcile-gap semantics. No extra measurement was authorized or performed. Qualification ledger row (`route-blocked`, decision fields: decisionId/responseAtUtc/actor/decisionBasis/seamEligibility/cutoffAtUtc/causeClass/confidence/reopeningTrigger/bundleRef) appended to `evidence/d89-qualification.jsonl` for the Phase 159 handoff. No product bytes touched.

### Observed — C1-I01 (2026-12-06T23:55:18Z, Task 158-02-01, tracer)

- Slot `C1-I01` (cycle 1, `C1-ISOLATED-INSTANCE`, isolated, retries=0): exit 0 — **eligible natural green**. The named case `89-05 DR route phrase matrix` executed and passed (1188.7 ms); no bundle emitted, no D-89 observation, zero credit. Raw: `evidence/d89/raw/C1-I01/` (stdout sha256 `ce5a8525…e7e5237`, stderr empty). Ledger chain: intent → raw outcome → original outcome row + append-only corrective classification row (parser fix, below). The slot was NOT re-run — no retries, raw evidence retained.
- Deviation [Rule 1/3 — tracer-discovered blocker, fixed in Task 158-02-01]: piped `node --test` on Node ≥20 emits the **spec reporter** (`✔`/`✖` + `ℹ` tallies), not TAP13; the Wave 0 parser recognized no outcome lines, so every slot would misclassify as `no-bundle` and a matching natural red would go undetected. Fix: `parseTapForCase` now parses spec + TAP (spec ℹ tallies authoritative; "failing tests:" detail block never re-counted); synthetic controls P05–P07 added (60/60 green, `CONTROLS_OK spawns=0 campaignRows=0`); `driverSha256` resealed in `diagnostics/manifest.json`. No protected path, recipe, argv, budget, route prefix, or poll contract touched (verified `PREFLIGHT_OK checkpoint=verified` after reseal). Spec-format skip markers were not empirically exercised (the named case has no skip path here).

### Observed — D-89 TERMINAL closure (2026-12-07T00:53:10Z, Task 158-04-01, tracer)

- **Adjudicated branch confirmed and sealed:** the only branch admitted by the evidence is **environment-class NOT fixed** (`owner-deadline-applied`, DEC-158-D89) — the 'fixed' bar was unreachable (no qualifying red, no full instance-seam bundle, `bundleRef: null`), so **no correction was qualified and none ships**: `candidateSha=null`, **zero qualification invocations** (`qualify` never invoked on lane d89 — no red/green/proof/guards slots exist, zero proof credit), and **no phase correction to executable sources** (`test/restore-instance.test.mjs` and `server.js` untouched by Phase 158; poll contract unchanged at `timeoutMs: 60000` = 3/0 and `setTimeout(tick, 40)` = 1/2, re-measured 2026-12-07T00:52Z).
- **Terminal record appended** to `evidence/d89-qualification.jsonl` (kind `closure-record`, DEC-158-D89): cause class `environment-class` (exactly one), confidence **low**, disposition **NOT fixed**, decision basis = verified controller expiry (`aut_24dd786a00016wLiceGsKqZ6ls`, fired 00:12:46Z) + verified same-session resume (00:36:45Z), actor = owner-deadline-applied — **never owner assent or affirmation**; owner free-text reply ("I dont understand, do whats best") retained verbatim as a non-decision. Deadline-assigned closure is not owner affirmation. `rawRefs` hash-link the attempts ledger (`b9d08214…54cdf2`) and the receipt (`6471a6e8…a1b851`).
- **Reopening trigger (exact, sealed, verbatim):** the next discriminating bundle from either restore family reopens the record
- **SC1 remains explicitly UNMET** (retained per reconcile-gap semantics): no repaired-seam bundle exists — 30/30 eligible natural greens, zero matching reds, zero degraded/sibling captures, the single induced fallback consumed on a Boot A setup defect without exercising the overlay or poll seam. Phase acceptance on the repaired-seam criterion (D89-01 SC1) stays blocked unless a future discriminating bundle or an explicit owner criteria change meets it. No extra measurement was authorized or performed; no unqualified patch ships.
- Audit: `driver.mjs audit-d89 --stage terminal` → `AUDIT_D89_OK stage=terminal` (exit 0; protected-source identities revalidated in the same gate).
