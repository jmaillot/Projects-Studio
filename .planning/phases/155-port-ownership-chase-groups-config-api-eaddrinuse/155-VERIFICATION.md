---
phase: 155-port-ownership-chase-groups-config-api-eaddrinuse
verified: 2026-12-06T19:52:08Z
status: passed-with-deferrals
verdict: passed-with-deferrals
score: 5/7 must-have checks fully verified; 2 success criteria NOT MET by design of the blocked close
covered_files: [
  ".planning/phases/155-port-ownership-chase-groups-config-api-eaddrinuse/155-01-PLAN.md",
  ".planning/phases/155-port-ownership-chase-groups-config-api-eaddrinuse/155-01-SUMMARY.md",
  ".planning/phases/155-port-ownership-chase-groups-config-api-eaddrinuse/155-02-PLAN.md",
  ".planning/phases/155-port-ownership-chase-groups-config-api-eaddrinuse/155-02-SUMMARY.md",
  ".planning/phases/155-port-ownership-chase-groups-config-api-eaddrinuse/155-03-PLAN.md",
  ".planning/phases/155-port-ownership-chase-groups-config-api-eaddrinuse/155-03-SUMMARY.md",
  ".planning/phases/155-port-ownership-chase-groups-config-api-eaddrinuse/155-ROUTE.md"
]
covered_digest: "v2:sha256:98656ad7fd0c51e41baa9e1bbfd018e355109eaf806e5f833c590d0dc1f6c90b"
deferred:
  - truth: "FLK-03 groups-config-api EADDRINUSE transient is root-caused and fixed (ROADMAP Phase 155 goal, SC2, SC3)"
    addressed_in: "Future session-cycle via the standing reopening trigger; Phase 159 consumes the record as unresolved/owner-adjudicated with zero proof credit"
    evidence: "155-ROUTE.md owner decision keep-open (@jmaillot, 2026-12-06); FLK-03.md 'Phase 155 Chase Outcome' — reopening trigger: traced same-signature red at anchor-equivalent bytes, or independently verifiable Phase 149 raw logs (provide-historical-trace)"
---

# Phase 155: Port Ownership Chase (groups-config-api EADDRINUSE) — Verification of Blocked Close

**Phase Goal (ROADMAP, as written):** The groups-config-api :35055 EADDRINUSE transient is root-caused and fixed — bind ownership is proven, not assumed.
**Verified:** 2026-12-06T19:52:08Z
**Verdict:** **passed-with-deferrals** — the blocked close is honest, protocol-compliant and fully auditable; the phase goal as written is **NOT achieved** (FLK-03 is not fixed), deferred by signed owner decision (keep-open) with a standing reopening trigger.
**Scope of this verification:** goal-backward verification **of the blocked close**, not of a fix. No fix exists to verify; what is verified is that the close is honest, append-only, zero-manufactured-evidence, and protocol-compliant per PROTOCOL.md P6/P7/D-03, mirroring the Phase 156 FLK-04 precedent (156-03-SUMMARY.md).

## Per-Check Results

| # | Check | Result | Evidence |
|---|-------|--------|----------|
| 1 | FLK-03 record: append-only, terminal entry complete | ✓ VERIFIED | `git diff f0ed2e9c^ f0ed2e9c -- …/FLK-03.md` is pure insertion: one Evidence Log row appended after the existing intake rows + new "Phase 155 Chase Outcome" section after the untouched Disposition. Intake lines (Provenance, Baseline Signature, Archived-red Links, Cause Class, prior Evidence Log rows, "Status: open") byte-for-byte preserved. Terminal entry states: **Not fixed**; cause class **unresolved** (P7, declared at close, confidence + basis recorded); route `owner-review` / owner decision **keep-open** (@jmaillot, 2026-12-06); **zero proof credit** ("no contrast was reserved, no proof slots were consumed"); **standing reopening trigger**; cites PROTOCOL.md explicitly. No fix or exception claim anywhere in the record — Disposition: "remains open, owned by owner adjudication". |
| 2 | No manufactured evidence in 155 `evidence/` | ✓ VERIFIED | `ls` of the phase `evidence/` dir: only `attempts.jsonl`, `calibration.jsonl`, and 15 `diagnosis-diag-*.jsonl` ledger rows. **NO `contrast.jsonl`, NO `proof.jsonl`, NO `155-QUALIFICATION.md`** (grep count = 0). Their producing routes (fix/exception) never activated; absence is correct per 155-03-SUMMARY "Known Stubs: None… deliberately absent". |
| 3 | Executable-bytes invariant vs anchor `91f0fc8f` | ✓ VERIFIED | `git diff --exit-code 91f0fc8f17d33a61ff33d4a0232fbc09da882537 -- test/helpers/server.mjs` → **exit 0 (clean)**. `git diff --stat 91f0fc8f -- . ':!.planning'` → exactly one file: `server.js` (69+/28−), from Phase 156's separately-attributed FLK-05 correction (`git log 91f0fc8f..HEAD -- server.js test/helpers/server.mjs` → only `5e505622` + `67670df1`, both `fix(156-03)`). Matches the FLK-03.md claim exactly. |
| 4 | Route gate honesty | ✓ VERIFIED | 155-ROUTE.md line 8: `route: owner-review`; signed owner decision block: "**Owner decision: keep-open (option 3).** Decided by @jmaillot, 2026-12-06, via the task 155-02-02 blocking-human checkpoint response" — with reference and date, no exception granted, no fix credited. Final section documents `audit-diagnosis --require-route` as **intentionally NOT satisfied** (ROUTE_BLOCKED). The verbatim gate output is recorded in 155-02-SUMMARY.md (line 114): `DIAGNOSIS_AUDIT_OK (loaded c1=1 c2=1; isolated total=15/30)` then `ROUTE_BLOCKED: route=owner-review — owner-review/keep-open cannot advance Wave 3 (PROTOCOL.md P6); an exception cannot earn a fixed result` — **EXIT_CODE=1**, recorded as "Intentional failure, gate working as designed", not hidden or relabeled. |
| 5 | Artifacts / handoff / honest status | ✓ VERIFIED | 155-03-SUMMARY.md exists with `status: complete-blocked`, the not-applicable closure (tasks 155-03-01/02 route-gated not-applicable; 155-03-03 executed), **Phase 156 handoff: helper delta NONE**, **Phase 159 attribution guidance** (all evidence to anchor bytes `91f0fc8f…`, archive-collision caveat, FLK-03 enters as unresolved/owner-adjudicated/zero-proof-credit). ROADMAP.md line 11: "completed 2026-12-06 — **closed as blocked**: chase keep-open, FLK-03 not fixed, no mechanism captured in 722 boots". STATE.md: "COMPLETE (blocked close)… FLK-03 not fixed, zero proof credit, helper bytes unchanged". REQUIREMENTS.md: FLK-03 still `[ ]` / "Pending". Grep for "root-caused and fixed" claims about FLK-03: only the original ROADMAP **goal wording** (not an achievement claim). No dishonest completion narrative anywhere. |
| 6 | Success-criteria verdict stated explicitly | ✓ RECORDED | See table below: SC1 MET (with the documented historical-identity caveat), SC2 NOT MET, SC3 NOT MET. The honest verdict of a blocked close. |
| 7 | Threat model T-155-04 / T-155-05 not contradicted | ✓ VERIFIED | No code ran and no executable bytes changed in 155-03 (check 3), so neither threat was exercised — 155-03-SUMMARY states this explicitly ("T-155-04/T-155-05 not exercised; T-155-SC unchanged: zero package intake"). Nothing in the closure weakens child-identity/signalling invariants (T-155-04) or proof-ledger integrity (T-155-05); the closure in fact upholds T-155-05 by refusing to create proof records on a blocked route. |

## Explicit Success-Criteria Verdict (ROADMAP Phase 155)

| SC | Text (abridged) | Verdict | Basis |
|----|-----------------|---------|-------|
| 1 | Discriminator distinguishes stale-child bind leakage from teardown handoff gap (listener/child identity captured for historical and replayed failures) | **MET** (met in 155-01/155-02, with one honest caveat) | 155-01: tracer + kernel sampler calibrated (TRACER_OK ×3, CONTROLS_OK 32 controls; identity = pid + /proc starttime + ss inode + fd join + netns). 155-02: discriminator ran under predeclared P6/D-14 caps — 722 boots, 587+30 exact kernel joins, 0 leakage instances, worker overlap proved, 41 partial samples honestly counted as unknown (not zeroed). **Caveat:** identity for the *historical* failure could never be captured — it is `not recorded in cited archive` (155-HISTORICAL.md, classification **indeterminate**); this gap is documented, not papered over, and is exactly what blocked the D-03 exception bar. |
| 2 | If handoff gap proved → correction ships with matched red-before/green-after; if leakage disproved → bounded chase closes as explicit owner-reviewed **exception** with evidence | **NOT MET** | Neither branch completed: no handoff gap was proved (no red captured), and the chase did **not** close as an exception — leakage was not disproved for the historical red (its identity is indeterminate), so the D-03 exception bar was unavailable and the owner explicitly chose **keep-open**, declining `accept-exception`. The record stays open. This is the honest outcome, not a satisfied criterion. |
| 3 | Shipped correction (or shared-helper change) passes ×20 isolated no-retry and requalifies explicit-port/reboot behavior for all helper consumers | **NOT MET** | No correction shipped, no helper change; the ×20 batch was never reserved and requalification never ran (route-gated not-applicable; zero proof slots — by design, since manufacturing them on a blocked route would be evidence fabrication). |

**Goal verdict: NOT achieved as written.** Phase 155 closed as **blocked by owner decision (keep-open, @jmaillot, 2026-12-06)** — which, under PROTOCOL.md P6/P7, is the honest and correct outcome for a bounded chase that captured no red and could not meet the D-03 exception bar. The verification verdict on the *close* is **passed-with-deferrals**: everything a blocked close must satisfy is satisfied (append-only record, zero manufactured evidence, executable bytes unchanged, intentional gate failure documented verbatim, owner decision signed with reference/date, reopening trigger standing, honest ROADMAP/STATE status), and the FLK-03 fix is deferred to a future session-cycle.

## Notes for Phase 159

1. **Consume FLK-03 as unresolved, owner-adjudicated, zero-proof-credit.** Attribute all FLK-03 evidence (calibration.jsonl, attempts.jsonl, 15 diagnosis ledgers, 155-ROUTE.md) to the anchor bytes `91f0fc8f17d33a61ff33d4a0232fbc09da882537` — never to a fix SHA (none exists).
2. **Do NOT count FLK-03 toward the integrated green gate as fixed.** REQUIREMENTS.md FLK-03 remains `[ ]` Pending; the ledger entry must read keep-open with the standing reopening trigger, mirroring FLK-04's handling from Phase 156.
3. **Archive-collision caveat (P9) stands doubly:** the historical red has no SHA attribution anywhere in linked archives, and the v3.23-phases evidence directory already occupies the archive destination — preflight the whole-directory archive move before Phase 159 close-out.
4. **Executable delta vs anchor at this verification:** `server.js` only (Phase 156 FLK-05 correction, `5e505622` + `67670df1`). `test/helpers/server.mjs` is anchor-clean — Phase 159's helper-consumer requalification baseline is untouched by Phase 155.
5. **Reopening trigger (standing, verbatim in FLK-03.md and 155-ROUTE.md):** a traced same-signature red (EADDRINUSE refusing a `server.js` bind in a `groups-config-api`/`group-mappings-api` boot under suite load, with pid + /proc starttime + socket inode + fd join + netns identity at then-current anchor-equivalent bytes), **or** independently verifiable Phase 149 raw logs (`provide-historical-trace`). Either reopens the chase without waiving PROTOCOL.md. Diagnosis budget was stopped at 2 cycles / 15 of 30 isolated — unspent reservations remain for a reopened cycle.

## Verification Commands Run

| Command | Result |
|---------|--------|
| `ls …/155-…/evidence/` + grep for contrast/proof/QUALIFICATION | 17 ledger files only; 0 matches for prohibited artifacts |
| `git diff --exit-code 91f0fc8f… -- test/helpers/server.mjs` | exit 0 (clean) |
| `git diff --stat 91f0fc8f… -- . ':!.planning'` | `server.js` only, 69+/28− |
| `git log 91f0fc8f..HEAD -- server.js test/helpers/server.mjs` | `67670df1`, `5e505622` (both fix(156-03), server.js) |
| `git diff f0ed2e9c^ f0ed2e9c -- …/FLK-03.md` | pure insertion (append-only confirmed) |
| grep FLK-03/155 status claims in ROADMAP.md, STATE.md, REQUIREMENTS.md | honest blocked-close language; no fixed claim |
| `gsd_run query verification.fingerprint` | digest recorded above |

---

_Verified: 2026-12-06T19:52:08Z_
_Verifier: gsd-verifier (goal-backward verification of a blocked close)_
