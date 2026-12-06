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

### Observed — C1-I01 (2026-12-06T23:55:18Z, Task 158-02-01, tracer)

- Slot `C1-I01` (cycle 1, `C1-ISOLATED-INSTANCE`, isolated, retries=0): exit 0 — **eligible natural green**. The named case `89-05 DR route phrase matrix` executed and passed (1188.7 ms); no bundle emitted, no D-89 observation, zero credit. Raw: `evidence/d89/raw/C1-I01/` (stdout sha256 `ce5a8525…e7e5237`, stderr empty). Ledger chain: intent → raw outcome → original outcome row + append-only corrective classification row (parser fix, below). The slot was NOT re-run — no retries, raw evidence retained.
- Deviation [Rule 1/3 — tracer-discovered blocker, fixed in Task 158-02-01]: piped `node --test` on Node ≥20 emits the **spec reporter** (`✔`/`✖` + `ℹ` tallies), not TAP13; the Wave 0 parser recognized no outcome lines, so every slot would misclassify as `no-bundle` and a matching natural red would go undetected. Fix: `parseTapForCase` now parses spec + TAP (spec ℹ tallies authoritative; "failing tests:" detail block never re-counted); synthetic controls P05–P07 added (60/60 green, `CONTROLS_OK spawns=0 campaignRows=0`); `driverSha256` resealed in `diagnostics/manifest.json`. No protected path, recipe, argv, budget, route prefix, or poll contract touched (verified `PREFLIGHT_OK checkpoint=verified` after reseal). Spec-format skip markers were not empirically exercised (the named case has no skip path here).
