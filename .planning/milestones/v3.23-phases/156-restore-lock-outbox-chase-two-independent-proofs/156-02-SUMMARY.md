---
phase: 156
plan: 02
subsystem: diagnostics-evidence
tags: [flk-04, flk-05, restore-lock, outbox, diagnosis, proof-protocol, owner-adjudication]
requires:
  - "anchor 91f0fc8f17d33a61ff33d4a0232fbc09da882537 (milestone baseline, diff-clean at every launch)"
  - "PROTOCOL.md (.planning/milestones/v3.23-phases/154-evidence-intake-proof-protocol/evidence/PROTOCOL.md) P1–P8"
  - "156-01 calibration ledger (CAPTURE_OK both boundaries) + frozen driver verb interface"
  - "Owner checkpoint response 2026-12-06 (@jmaillot): provide-historical-trace + raw Phase-150 red log"
provides:
  - "evidence/attempts.jsonl — 143 append-only rows: intents before launches, first raw outcomes before interpretation, per-boundary routes, two dated owner decisions (P4/P5/P6)"
  - "Terminal routes: FLK-05 `fix` (product-bug / done-poll-precedes-enqueue-completion, high, frozen recipe) · FLK-04 owner-adjudicated keep-open + reopen ruling routed to Wave 3"
  - "evidence/150-full-suite.log — retained raw Phase-150 red trace (P4), identity-validated against the FLK-04 Baseline Signature"
  - "156-HISTORICAL.md trace-validation findings; 156-ROUTE.md dated owner-decision record"
affects:
  - "156-03 (contrast/proof) — consumes FLK-05 FIX_ROUTE_OK; FLK-04 enters Wave 3 with a fresh bounded budget per the owner reopen ruling"
tech-stack:
  added: []           # zero new deps — Node built-ins only
  patterns: ["predeclared loaded→isolated diagnosis budget (P6)", "append-only intent/outcome/classified ledger joins", "reparse-loaded append-only reporter correction", "owner decision rows via driver decide"]
key-files:
  created:
    - .planning/phases/156-restore-lock-outbox-chase-two-independent-proofs/evidence/150-full-suite.log
  modified:
    - .planning/phases/156-restore-lock-outbox-chase-two-independent-proofs/diagnostics/driver.mjs
    - .planning/phases/156-restore-lock-outbox-chase-two-independent-proofs/156-HISTORICAL.md
    - .planning/phases/156-restore-lock-outbox-chase-two-independent-proofs/156-ROUTE.md
    - .planning/phases/156-restore-lock-outbox-chase-two-independent-proofs/evidence/attempts.jsonl
decisions:
  - "FLK-05 fix route: fresh natural red `diag-c1-FLK-05-iso-26-2649779` (:1003 claims.length 0 !== 2) + joined planes prove done CAS and the actual :1002 read precede every enqueue insert — product-bug, high confidence, matched recipe frozen (FIX_ROUTE_OK)"
  - "FLK-04 owner adjudication: provide-historical-trace recorded; trace identity/assertion/stage exact-validated; originating SHA honestly stays unrecorded (log carries none) — verifiable provenance = package version 3.21.5 + mtime + git window cad92698..89d66604 (contains fd73aee2/8faaddd8)"
  - "FLK-04 reopen ruling recorded: original budget rules (2 cycles, ≤30 isolated, alternating, traced) routed to Wave 3; ledger terminal keep-open (append-only second row) with explicit trigger — not fixed, zero proof credit, cause class undeclared"
  - "Loaded replays stay unattributed by predeclaration; the cycle-1 spec-vs-TAP misparse was corrected append-only via reparse-loaded (sha-verified), never rewritten"
metrics:
  duration: ~77 min (17:38–18:55 UTC; task 1 diagnosis wave + task 2 continuation adjudication)
  completed: 2026-12-06
  tasks: 2
status: complete
actuals:
  tokens: 174000    # chars/4 over the realized diff (5118 added lines incl. the 3592-line retained trace + 260KB ledger)
  raw_tokens: 696000
  tasks: 2
  commits: 3
plan_head_before: 1cb2e7776021790fce04e25ae6096be42adedf70
plan_head_after: 41f98697
estimate:
  tokens: 20714
  tasks: 2
  confidence: high
---

# Phase 156 Plan 02: Bounded SQLite Diagnosis & Independent Routing Summary

**One-liner:** Two predeclared loaded cycles + 43 traced isolated launches routed the signatures independently — FLK-05 earned a `fix` route (done-poll races the enqueue loop), FLK-04 exhausted its budget 30/30 clean and was owner-adjudicated with a validated historical trace and a reopen ruling routed to Wave 3.

## What Was Built

**Task 1 — Bounded diagnosis (tracer, `50f6ce83`):** Both predeclared shared loaded replays (cycle 1 `npm test`, cycle 2 two-file restore overlap) ran green — cycle 1 reproduced the ordinary-gate shape (3384/3351/0/33); no `:35055` FLK-03 spillover, FLK-03.md untouched. 30/30 traced isolated exact-name launches for FLK-04 (15 per cycle, alternating first) classified `clean-release` on every covered attempt — zero fresh natural reds, zero named mechanism → `owner-review` at the earlier-of horizon. FLK-05's expansion hit a fresh natural red on attempt 26 (`diag-c1-FLK-05-iso-26-2649779`): joined statement planes show the terminal done CAS (wall …799) and the actual `:1002` read (wall …800, saw 0/2 claims) both precede every per-recipient enqueue insert — named mechanism `done-poll-precedes-enqueue-completion` → `fix` route with cause class `product-bug` (high), frozen matched fail-first recipe. The cycle-1 loaded replay initially parsed `anomalous` (Node 24 spec reporter vs TAP expectation); corrected append-only via `reparse-loaded` with sha256 verification against the outcome rows — originals never rewritten. Honest counts recorded separately (covered rows only for zero-leakage claims).

**Task 2 — Owner checkpoint adjudication (continuation, `5438ff5b` + `41f98697`):** Owner @jmaillot answered the FLK-04 checkpoint with `provide-historical-trace` and the original Phase-150 red log.

- **Trace validation (all identity fields exact-match against the archived Baseline Signature):** failing case at `test/restore-overwrite.test.mjs:867:1` (log line 2559); assertion `:882:12` "the lock released" — actual `claimed_by '49136560-323f-4acc-b206-37422c90f734'` vs `null`, strictEqual (failure block log lines 3573–3595); run shape `node --test --test-concurrency=2 --test-timeout=120000 test/*.test.mjs`; totals 3383 tests / 3350 pass / 1 fail / 32 skipped — the archived first-run red shape (later greens stay distinct, P4).
- **Originating SHA: honestly unrecorded.** The log carries no commit SHA. Verifiable provenance from the trace itself: `projects-studio` package version 3.21.5 (log header) + file mtime 2026-12-05 21:40 + corroborated git window `cad92698` (3.21.5 bump, 13:23) → `89d66604` (3.21.6 bump, 22:11), containing the Phase-150 working-state commits `fd73aee2` (21:27) / `8faaddd8` (21:30). No SHA invented (owner-directed); the strict pinning-SHA element of the reopening trigger stays unmet on the trace alone.
- **Raw trace retained** at `evidence/150-full-suite.log` (sha256 `f88368d6f3e138e022549c18e0d018478801155dceddeb2528cc4f712bf002ae`), original `/tmp/opencode/150-full-suite.log` untouched; scanned before retention (test-case names and fixture identities only).
- **Decisions recorded via `driver.mjs decide`** (append-only ledger rows): 1) `provide-historical-trace` with the full validated evidence reference; 2) terminal `keep-open` carrying the owner's **reopen ruling** — FLK-04 re-opens under its original budget rules (2 cycles, ≤30 isolated, alternating, traced, anchor-equivalent bytes) in the next session-cycle, routed to Wave 3 (the frozen driver grants no new slots mid-plan and forbids rerunning completed cycles). Prior indeterminates never rewritten; validation findings appended to `156-HISTORICAL.md` without editing any prior line.

**Verify (all pass):**

- `driver.mjs audit-diagnosis` → `DIAGNOSIS_AUDIT_OK` (cycles 2/2, both routes terminal)
- `driver.mjs audit-diagnosis --decisions` → `DECISIONS_AUDIT_OK`
- `driver.mjs audit-diagnosis --boundary FLK-04 --require-route` → `ROUTE_BLOCKED` (expected: keep-open returns blocked for its own check only, per task 02 acceptance criteria)
- `driver.mjs audit-diagnosis --boundary FLK-05 --require-route` → `FIX_ROUTE_OK` (mechanism, cause class, confidence, frozen recipe all verified)

## Key Findings for Wave 3 (contrast/proof)

1. **FLK-05 fix is authorized** — contrast (`--side red|green` on the frozen recipe), 20/20 fresh isolated proof batch, and the `db.tx`-scoped enqueue visibility correction per 156-03's Task 1 text. Green side may drop the opt-in observer only; zero shipped-byte diffs otherwise.
2. **FLK-04 enters Wave 3 reopened, not fixed** — fresh bounded diagnosis budget per the 156-ROUTE.md predeclaration; the retained historical trace upgrades provenance to identity-complete/SHA-incomplete. Advancement: a traced same-signature `:882` red at anchor-equivalent bytes, or a fully SHA-provenanced trace. The standing static note (same-actor release CAS matches only `claimed_by`, not generation — server.js:6880–6899) remains the sole mechanism candidate never observed misbehaving.
3. **Joint-verification guard:** FLK-04 and FLK-05 stay independent records (P8); FLK-05's fix must not be read as progress on FLK-04.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] Raw-trace retention blocked by the blanket `*.log` gitignore**
- **Found during:** Task 2 (committing `evidence/150-full-suite.log`)
- **Fix:** force-added the single evidence file past the hygiene ignore — protocol P4 requires durable retention and the ledger/doc evidence links cite this exact path; file scanned first (no secrets)
- **Files:** evidence/150-full-suite.log · **Commit:** 41f98697

**2. [Rule 1 - Bug] Cycle-1 loaded replay misparsed as `anomalous` (spec reporter vs TAP)** — fixed during Task 1 by the prior agent via the `reparse-loaded` append-only verb (sha-verified against outcome rows; originals preserved). **Commit:** 50f6ce83.

### Documented Judgment Calls

- **Requirements NOT marked complete.** The plan frontmatter lists `requirements: [FLK-04, FLK-05]`, but neither requirement is complete: FLK-05 is fix-authorized (correction lands in 156-03), FLK-04 is reopened/not fixed. `requirements mark-complete` intentionally skipped to keep REQUIREMENTS.md truthful; 156-03 carries the same requirement IDs.
- **Reopen semantics vs frozen route vocabulary.** The driver's decision kinds have no `reopened` state; the truthful-decision audit requires a terminal kind. The owner's reopen ruling is recorded verbatim in the keep-open row's trigger + notes and in 156-ROUTE.md; the terminal `keep-open` row records "not fixed, zero proof credit, fresh budget routed forward" — which is exactly keep-open's sanctioned semantics ("a valid keep-open route passes the truthful-decision audit but returns ROUTE_BLOCKED for its own --require-route check only").
- **STATE/ROADMAP updated by direct file edits** — the `gsd_run`/gsd-tools CLI is not installed in this environment; the state_updates verbs were applied manually with the same content contract.

## Known Stubs

None. No sealed verbs remain; every driver verb exercised this plan is live and audited.

## Auth Gates

None.

## Threat Flags

None new. Evidence retention is within the plan's T-156-03 surface (attempts ledger + route doc bind evidence and owner decisions to exact boundary/process/fixture provenance); the retained raw log was secret-scanned before commit and is cited by digest in every ledger reference.

## Self-Check: PASSED

Created file `evidence/150-full-suite.log` verified on disk (sha256 matches the ledger reference); commits `50f6ce83`, `5438ff5b`, `41f98697` verified in git history; `DECISIONS_AUDIT_OK` re-verified after the final ledger append. Ledger measured: 3 commits from `plan_head_before` `1cb2e777`.
