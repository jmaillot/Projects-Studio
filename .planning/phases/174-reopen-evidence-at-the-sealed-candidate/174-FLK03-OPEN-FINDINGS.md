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
  invocations, per preflight §2); L1's FLK-03-domain result (0 failures across
  groups-config-api + group-mappings-api + helpers) is recorded in the
  hunt-complete attestation.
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
- **Finding:** the append-only correction-row pattern works under audit — the
  validator refused the breach until the disclosure row existed
  (`AUDIT_HUNT_OK` only after corrections applied). Recorded here so the
  incident is visible outside the verdict; Phase 175 bookkeeping may inherit
  it.
