---
phase: 159-disposition-ledger-integrated-qualification
verified: 2026-12-07T08:06:17Z
status: gaps_found
score: 10/11 must-haves verified
covered_files:
  - .planning/STATE.md
  - .planning/phases/159-disposition-ledger-integrated-qualification/159-01-PLAN.md
  - .planning/phases/159-disposition-ledger-integrated-qualification/159-01-SUMMARY.md
  - .planning/phases/159-disposition-ledger-integrated-qualification/159-02-PLAN.md
  - .planning/phases/159-disposition-ledger-integrated-qualification/159-02-SUMMARY.md
  - .planning/phases/159-disposition-ledger-integrated-qualification/159-LEDGER.md
covered_digest: "v2:sha256:2b492dd0ebd17723409a90863bdacd0fa34a1416eb5fd8994ea1876e6e3e6e94"
behavior_unverified: 0
overrides_applied: 0
gaps:
  - truth: "ROADMAP SC2 / QLG-02: Integrated qualification passes on the unchanged ordinary gate (baseline 3384 tests / 3351 pass / 0 fail / 33 skipped, exit 0) with reconciled totals and skip identities, plus lint/format/build and relevant engine parity"
    status: failed
    reason: "Suite, skip-multiset, build, SQLite engine check and PG attribution all pass exactly at measured HEAD 2a755699462024fe42159f036d65c4f19a1fbee0 (A1: exit 0, 3384/3351/0/33, cancelled/todo 0, raw log sha256 1fccc70f… verified against the retained scratch log), but `npm run lint` exit 1 (625 errors) and `npm run format:check` exit 1 (server.js). The ledger honestly records `Qualification verdict: not qualified` and the owner selected `flag-items` → v3.23 close HELD. SC2 as written (the roadmap contract) requires lint/format green; it is factually unmet. The not-qualified verdict is the plan's supported outcome at process level — the gap is the unmet hygiene qualification itself, which is exactly owner flags #1–#3."
    artifacts:
      - path: "server.js"
        issue: "Pre-existing `no-useless-assignment` at :4355 (`claimsEligible`) + Prettier drift; bytes identical to FLK-05 fix SHA 67670df1 (correspondence exit 0 re-verified at current HEAD) — NOT introduced by Phase 159, which touched zero product bytes"
      - path: ".planning/phases/{155,156,157,158}/*/diagnostics/*.mjs"
        issue: "624 accumulated eslint errors in the Phase 155–158 diagnostic drivers (no phase since 153 ran `eslint .` over the repo root)"
      - path: ".planning/REQUIREMENTS.md"
        issue: "QLG-02 is marked `[x]` / traceability `Complete` (from commit 2a755699), contradicting the recorded `not qualified` verdict — 159-02 SUMMARY itself notes this as an unrepaired observation; requirement tracking misstates the honest state"
    missing:
      - "Make `npm run lint` green: repair the 624 driver errors and the server.js:4355 no-useless-assignment — no assertion weakening, no rule deletion to force green"
      - "Make `npm run format:check` green: repair the server.js Prettier drift"
      - "Re-run the unchanged ordinary gate on the repaired tree under the frozen budget discipline (cycle 1 max 3; pause/recheck; cycle 2 max 2; stop at first full clean exit 0) and re-issue the qualification verdict with fresh attempt receipts"
      - "Correct REQUIREMENTS.md (and ROADMAP progress wording) so QLG-02 is not marked Complete while the qualification verdict is `not qualified`"
---

# Phase 159: Disposition Ledger & Integrated Qualification — Verification Report

**Phase Goal:** Every item from v3.21/v3.22 ends this milestone in a reviewed terminal state, and the combined tree qualifies on the unchanged ordinary gate.
**Verified:** 2026-12-07T08:06:17Z
**Status:** gaps_found
**Re-verification:** No — initial verification

> **Phase-level vs milestone-level distinction (read this first).** Both plans were executed exactly as written, including their designed honesty discipline: "An honest blocked or not-qualified verdict is a supported outcome, not a passing milestone" (159-02 objective). Every *process* must-have — the eight-row sealed ledger, the frozen skip reference and budget, the reconciled gate measurement, the honest `not qualified` verdict, the P9 no-write preflight, and the attributable owner `flag-items` receipt with hold semantics honored — is VERIFIED against raw evidence. However, ROADMAP SC2 is the milestone contract and cannot be reduced by plan wording: it states integrated qualification **passes** "plus lint/format/build". Lint and format fail on the measured tree. SC2 is therefore FAILED, the phase goal's second clause ("the combined tree qualifies") is factually unmet, and the milestone close is correctly HELD. The gap below is precisely the owner's flagged work (hygiene repair + gate re-run), not a process defect in Phase 159.

## Goal Achievement

### Observable Truths

| # | Truth (source) | Status | Evidence |
|---|----------------|--------|----------|
| 1 | ROADMAP SC1: ledger carries every cause class, confidence, evidence link, fix SHA, owner, reopening trigger; owner-reviewed at close; unresolved flakes recorded as explicit exceptions, never laundered | ✓ VERIFIED | 8-row table in 159-LEDGER.md (FLK-05/03/04/06/07, UPL-01, D89-01, WAL-02 — grep count 8) with all D-01 fields; verbatim canonical triggers per row; owner review executed: receipt commit `fe2d153c` is a receipt-only append vs reviewed revision `7acf1dd9` (numstat re-verified: **26 insertions / 0 deletions**); exceptions explicit: D89-01 SC1 UNMET, WAL-02 watch ACTIVE, FLK-03/04/06 keep-open |
| 2 | ROADMAP SC2: integrated qualification **passes** on the unchanged ordinary gate (3384/3351/0/33, exit 0) with reconciled totals and skip identities, plus lint/format/build and engine parity | ✗ FAILED | Suite component passes exactly (raw A1 log sha256 `1fccc70fd9b6b57e…` matches ledger claim; footer `tests 3384 / pass 3351 / fail 0 / cancelled 0 / skipped 33 / todo 0`; zero `✖` marks; skip multiset byte-identical to the frozen 33-name reference; build PASS; SQLite D-15 34/33/0/1 PASS) — but `npm run lint` exit 1 (625 errors, raw log verified) and `npm run format:check` exit 1 (server.js). Ledger records `Qualification verdict: not qualified` (exactly one standalone verdict line). See gap. |
| 3 | ROADMAP SC3: every shipped correction shows 20/20 fresh no-retry proof + matched fail-first/post-fix contrast at the exact candidate SHA; first-attempt CI reds preserved; zero new flakes, zero assertion weakening, zero rebaselining | ✓ VERIFIED | Re-ran the sealed read-only audits live: `audit-contrast --boundary FLK-05` → **CONTRAST_OK**; `audit-proof --boundary FLK-05 --batch proof-156-03-flk05` → **PROOF_AUDIT_OK (20 unique slots, all unskipped passes, exit 0, digests verified)**. FLK-05 is the sole fix row; non-planning diff anchor→fix = exactly `server.js` (re-verified). Reds R1–R5 preserved in the append-only index with controls C1–C6 kept apart; D-06 final attestation **EMPTY — attested**; skip reconciliation shows zero rebaselining |
| 4 | 159-01 T1: eight distinct disposition rows traceable to sealed sources; a keep-open record or bounded negative never becomes a fix | ✓ VERIFIED | 8 rows, each with sealed-source links; all six spot-checked link targets exist on disk; keep-opens carry `none — no fix` SHA fields; UPL-01 recorded as bounded negative with no cause/fix inferred; `audit-closure` (158 driver) re-run → **CLOSURE_AUDIT_OK** |
| 5 | 159-01 T2: D89-01 SC1 explicitly UNMET and the WAL-02 standing watch remains active | ✓ VERIFIED | Ledger D89-01 row/section: "SC1 explicitly **UNMET** — carried, never laundered"; sealed trigger quoted verbatim; actor `owner-deadline-applied` distinct from accountable owner; free-text reply preserved as NON-DECISION. WAL-02: "standing watch ACTIVE after milestone close (NOT retired)", verbatim Phase 151 trigger, 40 fresh normals never blended with historical 40+4 |
| 6 | 159-01 T3: FLK-05 alone shipped with matched fail-first/post-fix contrast and 20/20 fresh no-retry proof at the exact fix SHA; original reds remain visible | ✓ VERIFIED | Same evidence as SC3 (truth 3); fix SHA `67670df1…` scoped to that SHA exactly, not transferred to the integrated HEAD; refused candidate `5e505622` retained as development failure |
| 7 | 159-01 T4: the historical 33-skip reference and the full-suite budget exist before any Phase 159 attempt | ✓ VERIFIED | Freeze commit `ed51751d` is a git ancestor of gate-receipt commit `717ca319` (ancestry re-checked); scratch multisets still on disk and hash-verified: baseline 32 names `641f1bac…` ✓, candidate 33 names `d5dc5eee…` ✓, single WAL delta; ledger skip section extracts to exactly 33 lines and `diff`s clean against the pinned candidate multiset; exactly one standalone `Skip reference readiness: ready` and one verbatim `Qualification budget:` line; journal records A1 intent **before** launch |
| 8 | 159-02 T1: the measured HEAD qualifies **only** with a clean full run on the unchanged gate, exact counters, the historical skip multiset, zero cancelled/todo, and separate successful lint/format/build and engine checks | ✓ VERIFIED | The conditional discipline was honored exactly: suite green but hygiene red → verdict `not qualified`, never laundered into `qualified`; no repair, no rerun, no weakening. Measured HEAD `2a755699…` identical pre/between/post (journal); non-planning correspondence vs `67670df1` exit 0 re-verified at current HEAD; five protected digests recorded as matching |
| 9 | 159-02 T2: every attempt including the first red remains visible; known recurrences and unmatched exceptions separately classified; no unmatched result earns zero-new-flake credit | ✓ VERIFIED | Single attempt A1 fully receipted (command, UTC window, 530 s, exit, counters, log sha256 — hash independently re-verified against the retained raw log); budget stop fired on first clean exit 0, slots 2–3/cycle 2 never launched; zero `✖` in the raw log (re-counted: 0); D-06 attestation EMPTY only after reconciling upstream + gate outcomes |
| 10 | 159-02 T3: one actual owner decision covers all eight rows, proof, exceptions and verdict; no response, flags, or missing qualification cannot produce a successful close | ✓ VERIFIED | Attributable owner receipt: @jmaillot, `flag-items`, 2026-12-07T07:51:19Z, reviewed revision `7acf1dd9`, four flags verbatim; consequence binding: **milestone v3.23 close HELD, no D-22 audit handoff, no completion/archive/release writes**. Release boundary intact: latest tag still `v3.22.1`, package version `3.22.1`, zero post-measurement writes to package.json/lockfiles/CHANGELOG (git log re-checked) |
| 11 | 159-02 T4: P9 identifies the Phase 154 collision and confirms the no-phase-moves path without writing archives | ✓ VERIFIED | Collision real and re-confirmed on disk: nonempty `.planning/milestones/v3.23-phases/154-evidence-intake-proof-protocol/` coexists with active `.planning/phases/154-…/`; retained receipt `p9-dryrun-2.json` re-parsed: `dry_run: true`, `would_archive.phases: []` (read from receipt, not inferred); sealed inputs unmoved; no archive mutation occurred |

**Score:** 10/11 truths verified (0 present, behavior-unverified)

### Required Artifacts

| Artifact | Expected | Status | Details |
|----------|----------|--------|---------|
| `.planning/phases/159-…/159-LEDGER.md` | Single eight-row disposition ledger, sealed-evidence links, historical-red index, frozen qualification reference and budget (159-01); attempt receipts, skip diff, parity attribution, qualification verdict, P9 receipt, attributable owner decision (159-02) | ✓ VERIFIED | 281 lines, fully substantive — no section is a placeholder. All required components present: 8-row table, row details, R1–R5/C1–C6 append-only index, D-06 section (EMPTY attested), skip reference (33 lines), readiness/budget standalone lines, attempt receipt table, skip reconciliation, hygiene table with read-only attribution, D-15 engine check, engine parity attribution, verdict line, P9 section, review mechanics, owner receipt. All spot-checked relative links resolve |

Levels: exists ✓ · substantive ✓ · wired ✓ (consumed by 159-02 gate per journal: "Consumed the committed 159-01 inputs … verified present at HEAD before launch"; ancestry proven) · data flowing ✓ (every claim traces to retained raw evidence — see Data-Flow Trace).

### Key Link Verification

| From | To | Via | Status | Details |
|------|----|-----|--------|---------|
| 159-LEDGER.md | `…/156-…/evidence/proof.jsonl` | FLK-05 exact candidate and per-slot batch reference | ✓ WIRED | File exists; `audit-proof --batch proof-156-03-flk05` re-run → PROOF_AUDIT_OK (20/20, digests verified) |
| 159-LEDGER.md | `…/158-…/158-04-SUMMARY.md` | P8 exact-SHA terminal handoff and hash-linked evidence | ✓ WIRED | File exists; five protected digests from the handoff recorded as matching in the gate preflight |
| 159-LEDGER.md | `…/v3.22-phases/153-…/153-EVIDENCE.md` | Same-command measurement and independently frozen historical skip multiset | ✓ WIRED | File exists; Phase 153 baseline (3384/3351/0/33 at `feefd23b`) cited as history-only; 33-name multiset independently hash-verified from scratch captures |
| 159-LEDGER.md | `…/156-…/evidence/156-QUALIFICATION.md` | Cited live PG matrix at exact fix SHA with checked non-planning byte correspondence | ✓ WIRED | File exists; correspondence `git diff --exit-code 67670df1 HEAD -- . ':!.planning'` re-run at current HEAD → exit 0; live PG attributed to Phase 156 only, no conflation |

### Data-Flow Trace (Level 4 — claim → real evidence source)

| Ledger claim | Source | Produces real data | Status |
|--------------|--------|--------------------|--------|
| A1 gate: exit 0, 3384/3351/0/33, log sha256 `1fccc70f…` | Retained raw log `/tmp/opencode/phase159-gate.Nadf5Z/A1-stdout-stderr` | sha256 recomputed = match; native footer `ℹ tests 3384 / pass 3351 / fail 0 / cancelled 0 / skipped 33 / todo 0` read directly; `✖` count = 0 | ✓ FLOWING |
| Skip multiset exact, no rebaselining | `A1-observed-names-sorted.txt` vs ledger-section extraction vs pinned `candidate-skips.txt` | Three-way `diff` clean; sorted hashes `641f1bac…` (32) and `d5dc5eee…` (33) recomputed = match | ✓ FLOWING |
| Hygiene fails honestly recorded | `H-npm-run-lint` (625 problems), `H-npm-run-format-check` (server.js warn), `H-npm-run-build` (built ✓) | Raw outputs match ledger table exactly | ✓ FLOWING |
| SQLite engine check 34/33/0/1 | `D15-db-adapter-sqlite` raw footer | Match | ✓ FLOWING |
| P9 `would_archive.phases: []` | `p9-dryrun-2.json` receipt | Re-parsed from the receipt file itself | ✓ FLOWING |
| FLK-05 proof/contrast | Sealed `proof.jsonl` / `contrast.jsonl` via driver audits | CONTRAST_OK / PROOF_AUDIT_OK re-run live (read-only) | ✓ FLOWING |

No claim in the ledger was found resting on a static assertion where raw evidence was checkable.

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
|----------|---------|--------|--------|
| FLK-05 matched contrast sealed & valid | `node …/156/diagnostics/driver.mjs audit-contrast --boundary FLK-05` | `CONTRAST_OK boundary=FLK-05` exit 0 | ✓ PASS |
| FLK-05 20/20 no-retry proof batch valid | `node …/156/diagnostics/driver.mjs audit-proof --boundary FLK-05 --batch proof-156-03-flk05` | `PROOF_AUDIT_OK … 20 unique slots, all unskipped passes with exit 0, evidence digests verified` | ✓ PASS |
| 158 closure records intact (8-item ecosystem) | `node …/158/diagnostics/driver.mjs audit-closure` | `CLOSURE_AUDIT_OK` exit 0 | ✓ PASS |
| Verdict/readiness/budget lines well-formed & unique | `grep -Ex` counts on committed ledger | 1 verdict (`not qualified`), 1 readiness (`ready`), 1 budget line — all exact | ✓ PASS |
| Owner receipt is append-only | `git diff --numstat 7acf1dd9 fe2d153c -- …LEDGER.md` | `26 0` — receipt-only, reviewed content untouched | ✓ PASS |
| Integrated tree still equals fix tree | `git diff --exit-code 67670df1 HEAD -- . ':!.planning'` | exit 0 at current HEAD | ✓ PASS |
| Freeze preceded measurement | `git merge-base --is-ancestor ed51751d 717ca319` | true (also `2a755699` ancestor of receipt) | ✓ PASS |
| Release boundary untouched | tag list / package.json / post-measurement log | latest tag `v3.22.1`, version `3.22.1`, zero manifest/lock/CHANGELOG writes after `2a755699` | ✓ PASS |

Full suite deliberately NOT re-launched (plan discipline: verification is artifact-only; the sealed A1 receipt is the evidence and was independently hash-verified).

### Probe Execution

No `scripts/*/tests/probe-*.sh` convention in this repo; the phase's probe-equivalents are the read-only driver audits above — all re-executed, all PASS.

### Requirements Coverage

| Requirement | Source Plan | Description | Status | Evidence |
|-------------|------------|-------------|--------|----------|
| QLG-01 | 159-01, 159-02 | Disposition ledger with all cause classes, confidence, evidence links, fix SHAs, owners, reopening triggers; owner-reviewed at close | ✓ SATISFIED | 8-row ledger complete; owner review executed and receipted (`flag-items` is a valid exercise of the review — hold honored, exceptions explicit). `[x]` marking in REQUIREMENTS.md is consistent with the evidence |
| QLG-02 | 159-01, 159-02 | Integrated qualification on the unchanged ordinary gate; zero new flakes; first-attempt CI reds preserved | ✗ BLOCKED | Red/skip-preservation portions met (SC3 evidence), but the qualification itself is `not qualified` (hygiene unmet) — QLG-02 is **unsupported**, as the ledger itself states. ⚠️ REQUIREMENTS.md nevertheless carries `[x]` / `Complete` for QLG-02 (set at commit `2a755699`, before the gate ran; 159-02 SUMMARY flagged it as an unrepaired observation). Tracking contradicts the authoritative verdict — included in the gap |

No orphaned requirements: REQUIREMENTS.md maps only QLG-01/QLG-02 to Phase 159, and both plans declare exactly those IDs.

### Anti-Patterns Found

| File | Line | Pattern | Severity | Impact |
|------|------|---------|----------|--------|
| — | — | No debt markers (TBD/FIXME/XXX/HACK/PLACEHOLDER) in any phase-159 modified file | — | Clean |
| /tmp scratch retention | — | Raw gate logs live only in `/tmp/opencode/phase159-gate.Nadf5Z` and `/tmp/opencode/phase153-wal.1115Dz` (volatile); durable record = sha256 hashes + journal excerpts in the ledger | ℹ️ Info | By design (private out-of-tree scratch per D-17/T-159-04). Hashes were verifiable this run; if scratch is lost, future re-verification falls back to the recorded hashes and ledger receipts. Not a gap |

### Human Verification Required

None outstanding. The single blocking-human surface (joint owner review, 159-02 Task 3) was already executed with an attributable receipt (@jmaillot, `flag-items`, 2026-12-07T07:51:19Z), and the verification itself required no runtime/visual/external-service judgment.

### Gaps Summary

One gap, one root cause: **pre-existing hygiene debt blocks the qualification SC2 requires.** The combined tree passes the ordinary suite gate perfectly (3384/3351/0/33, exit 0, skips exact, zero reds, D-06 EMPTY) — but `npm run lint` (625 errors: 624 in Phase 155–158 diagnostic drivers, 1 in `server.js:4355`) and `npm run format:check` (`server.js` Prettier drift, bytes identical to the FLK-05 fix SHA) fail, so the honest verdict is `not qualified` and QLG-02 is unsupported. None of this debt was introduced by Phase 159 (zero product/test/driver bytes touched); the phase's job was to *find and honestly record* it, which it did exactly. Closure path: repair lint + format (owner flags #1–#3), re-run the unchanged gate under the frozen budget discipline, re-issue the verdict, and correct the premature `[x]` on QLG-02 in REQUIREMENTS.md. Flag #4 (D89-01 SC1 UNMET) stays a carried exception reopened only by its sealed trigger — it is not repairable work for a gap-closure plan. Milestone v3.23 close remains HELD per the owner's binding decision; no D-22 audit handoff until a supported close exists.

---

_Verified: 2026-12-07T08:06:17Z_
_Verifier: the agent (gsd-verifier)_
