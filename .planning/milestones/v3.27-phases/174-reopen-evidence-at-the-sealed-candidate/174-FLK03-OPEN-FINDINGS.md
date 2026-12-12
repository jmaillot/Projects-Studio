# 174-OPEN-FINDINGS.md — Phase 174 instrument findings OUTSIDE the FLK-03 verdict

```
Scope: DISCLOSED INSTRUMENT FINDINGS ONLY — no FLK-03 verdict input.
Per the 174 predeclaration §2 admissibility, none of the findings below
carry the FLK-03 signature (EADDRINUSE refusing a server.js bind with the
five identity fields), so none reopen the chase and none alter the single
verdict in 174-FLK03-DISPOSITION.md.
```

## Finding F-1 — L1 instrument env-scope red (`GSD_QUALIFY_EVIDENCE_ROOT` poisoning)

- **Cell:** L1 (loadedFull — full suite, 227 tracked test files, 3,648 tests).
- **Observation:** L1 exited 1 with 2/3,648 failures: `qualify-gate-tools.test.mjs:1718`
  (CR-03 default-path pin) and `qualify-runner.test.mjs:63`, both asserting lane
  defaults resolve to Phase 168's evidence dir.
- **Cause (reproduced by the hunt harness itself):** the hunt runner injected
  `GSD_QUALIFY_EVIDENCE_ROOT=<174 phase dir>` into the suite child's
  environment; `scripts/qualify/lane-runner.mjs:95-96` resolves `WRITE_ROOT`
  from that variable, so the cross-phase default-pin assertions observed the
  174 root instead of the 168 default.
- **Ruling (2026-12-12, from the 174-02 ledger and hunt-complete attestation):**
  a red **without** the five identity fields (no pid / /proc starttime /
  socket inode / fd join / netns trace) and **not** the EADDRINUSE
  signature → per predeclaration §2 it does **not** qualify and does **not**
  reopen the chase. It is recorded here, OUTSIDE the verdict.
- **Remediation applied during 174-02:** the env injection was removed from
  the suite child (`GSD_QUALIFY_EVIDENCE_ROOT` stays scoped to evidence-tool
  invocations, per preflight §2 and the owner SC-5 ruling F-3); L1's FLK-03-domain
  result (0 failures across groups-config-api + group-mappings-api + helpers)
  is recorded in the hunt-complete attestation.
- **Re-run confirmation (owner-ordered clean re-run, ledger
  `evidence/hunt-rerun.jsonl`, sha256 `ec5fa5dd…`):** L1 exited 0 with fail 0 —
  the env-scope failure did not reproduce, confirming this diagnosis end-to-end.
- **Dispositions:** the FLK-03 verdict in `174-FLK03-DISPOSITION.md` is
  `terminal bounded negative` on the strength of zero qualifying reds — this
  finding neither supports nor softens it. The instrument weakness itself is
  real and reproducible: a suite child carrying `GSD_QUALIFY_EVIDENCE_ROOT`
  flips two cross-phase pin assertions. Any future phase that env-scopes the
  evidence root must keep it out of suite children, or the pins move with it.

## Finding F-2 — L2b executor tooling error (disclosed, reclassified)

- **What:** one non-predeclared duplicate boot (L2b) was launched between L1
  and the isolates as a post-mortem diagnostic probe — an executor tooling
  error that breached the predeclared budget arithmetic transiently.
- **Honest handling:** the two L2b ledger rows remain on disk UNMODIFIED;
  two append-only `hunt-ledger-correction` rows reclassify them to
  `hunt-diagnostic` with per-line sha256s as tamper evidence. Diagnostic rows
  stay marker-scanned and raw-hash-verified but count nowhere in the budget.
  (First-run history: the owner-ordered clean re-run ledger
  `evidence/hunt-rerun.jsonl` contains no duplicate launches and needed no
  correction rows.)
- **Finding:** the append-only correction-row pattern works under audit — the
  validator refused the breach until the disclosure row existed
  (`AUDIT_HUNT_OK` only after corrections applied). Recorded here so the
  incident is visible outside the verdict; Phase 175 bookkeeping may inherit
  it.

## Finding F-3 — SC-5 interpretation ruling: "evidence invocation" = evidence-TOOL invocation (owner decision, 2026-12-12)

- **What was ruled:** SC-5's clause "GSD_QUALIFY_EVIDENCE_ROOT is set on every
  evidence invocation" is interpreted per the preflight's own wording
  (`174-PREFLIGHT.md` §2) as **every EVIDENCE-TOOL invocation** — i.e. the
  qualify/evidence tools (`flk03-audit.mjs`, manifest/ledger writers) — and
  **NOT** suite child processes (`node --test` hunt cells).
- **Standing implementation:** the first-run F-1 fix during 174-02 (scoping the
  variable OUT of suite child envs, after live poisoning of two cross-phase
  pin assertions) IS the implementation of that reading. The variable stays
  scoped to evidence-tool invocations and is never exported to a `node --test`
  child.
- **Owner decision:** decided by @jmaillot, **2026-12-12** (owner ruling
  recorded in the verification Gap-2 decision; see `174-VERIFICATION.md`
  Gap 2 and the re-run SUMMARY for the execution of this ruling).
- **Effect:** hunt cells (L1/L2/isolates) are not "evidence invocations" for
  SC-5 purposes; the substantive SC-5 clause (sealed archive untouched, no
  `--allow-archive-write`) is unaffected and remains verified.
