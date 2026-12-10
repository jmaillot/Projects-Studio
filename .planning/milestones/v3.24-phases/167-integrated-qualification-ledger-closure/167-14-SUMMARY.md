---
phase: 167-integrated-qualification-ledger-closure
plan: 14
subsystem: qualify
tags: [ledger-close, disposition, retirement-receipts, seal-supersession, q14, kinds-allowlist, append-only, verify-ledger, owner-receipts]

# Dependency graph
requires:
  - phase: 167-05
    provides: the sealed evidence manifest + KINDS allowlist (retire.mjs as single shared source of truth) + one-shot seal instrument
  - phase: 167-10/167-12
    provides: the supersession chain (Q5–Q13 precedent, #1–#8) and the provenance-row idiom
  - phase: 167-13
    provides: the SC1 GREEN verdict + proof-verdict row at f2178433 + the sc1-waiver/proof-verdict-summary rows
  - phase: 167-13 Task 1 work (predecessor, committed 520b02f2)
    provides: the eight-row 167-DISPOSITION-LEDGER.md with PENDING_TASK2 prefix placeholders
provides:
  - The ledger closed Task 2: the pre-append committed prefix record (manifestPrefixBytes 30550, manifestPrefixSha256 b768655f…) filled in and the verify-ledger reference converted to a resolving link
  - Three verbatim retirement receipts in the manifest (WAL-02 joined e7086cd7…, D89-01 joined faad086c…, FLK-03 joined fb8fc1ec…), each carrying triggerTextVerbatim verified by substring equality against its source and the owner receipt captured 2026-12-09
  - Q14 fix commit 20881f73: KINDS widened by exactly three kinds (provenance, sc1-waiver, proof-verdict-summary — the kinds the sealed manifest already carries), pin test updated in the SAME commit
  - Supersession #9: prior seal f2178433 preserved byte-exact (cmp clean) at 167-SEAL-superseded-f2178433.json; live seal re-pointed to 20881f734c6c086a0aecdd8c4ed31097d238c17d; drift exit 0; one-shot refusal re-asserted exit 1
  - ledger-verify.json GREEN non-vacuously: {ok:true, appendOnly:true, pathSafety:true, redaction:clean} over 31 rows with the 30550-byte pre-append prefix re-asserted via --sealed-prefix-file
affects: [167-15 (close amendments — re-asserts the prefix record), gsd-verify-work]

# Actuals (#2632) — pairs with the plan's `estimate` to calibrate future estimates.
actuals:
  tokens: 3800     # chars/4 over the realized diff (15095 chars over 520b02f2..3586ab84, most of it the four manifest JSON rows)
  tasks: 2
  commits: 3
plan_head_before: 520b02f2
plan_head_after: 3586ab84

# Tech tracking
tech-stack:
  added: []
  patterns: [verify-ledger --sealed-prefix-file non-vacuous re-assertion after a commit makes HEAD comparison vacuous, KINDS allowlist widened only by kinds the manifest already carries, supersede-never-rewrite seal chain (9th link)]

key-files:
  created:
    - .planning/phases/167-integrated-qualification-ledger-closure/evidence/ledger-verify.json (green verdict, sealedPrefixBytes 30550)
    - .planning/phases/167-integrated-qualification-ledger-closure/evidence/167-SEAL-superseded-f2178433.json (prior seal preserved byte-exact, cmp clean)
  modified:
    - scripts/qualify/retire.mjs (KINDS +3: provenance, sc1-waiver, proof-verdict-summary — nothing else loosened)
    - test/qualify-gate-tools.test.mjs (pin test updated in the same commit — 15 kinds frozen)
    - .planning/…/167-DISPOSITION-LEDGER.md (prefix record PENDING_TASK2 → 30550/b768655f…; verify-ledger reference → resolving link)
    - .planning/…/evidence/167-EVIDENCE-MANIFEST.jsonl (+5 rows: 3 retirement via retire.mjs, 1 seal (supersession #9), 1 provenance (Q14))
    - .planning/…/evidence/167-SEAL.json (supersession #9 → 20881f73)

key-decisions:
  - "Q14 Option A (owner-ratified 2026-12-09): the Wave-1 KINDS allowlist was stale relative to the manifest the sealed plans produced — widened by exactly three kinds, verified against the 18 refusal lines of the superseded verdict (15 provenance rows from 167-05/167-10/167-12/167-13, one sc1-waiver, one proof-verdict-summary — nothing else refused, nothing else loosened)."
  - "The Task-2 verify was re-run NON-vacuously after supersession #9: verify-ledger --sealed-prefix-file re-asserts the 30550-byte pre-append committed prefix (520b02f2), so the retirement rows are proven append-only against the bytes that existed before they were written — the 167-15 hook used ahead of schedule because the supersession commit necessarily included the retirement rows."
  - "The three exact trigger joins, per the plan's D-02: WAL-02 → 161-ROUTE-WAL-RETIREMENT.md gating clause (joined digest e7086cd7…), D89-01 → 165 diagnostics manifest field reopenTriggerD89 — text EQUALS the sealed field (joined faad086c…), FLK-03 → 162-DISPOSITION.md §5 verbatim trigger (joined fb8fc1ec…)."

patterns-established:
  - "A frozen allowlist must be re-derived from the manifest it will actually be asked to accept at close time — pin the test to the observed kinds, not the planned ones"

requirements-completed: [QUAL-02]

coverage:
  - id: D1
    description: "167-DISPOSITION-LEDGER.md Task 2 closure — prefix record filled, verify-ledger reference resolving, MJ-01 acknowledged"
    requirement: QUAL-02
    verification:
      - kind: unit
        ref: "node -e … RETIREMENTS_OK 3 (verbatim substring + D89 sealed-field equality + MJ-01 + prefix record checks)"
        status: pass
  - id: D2
    description: "verify-ledger green verdict at evidence/ledger-verify.json — append-only + path-safety + redaction hold over 31 rows"
    requirement: QUAL-02
    verification:
      - kind: integration
        ref: "npm run qualify -- verify-ledger --file … --out … --sealed-prefix-file … → LEDGER_VERIFY_OK rows=31 sealedPrefix=30550B"
        status: pass

## Accomplishments

**Q14 executed as authorized (Option A, supersession #9): the ledger verifier now accepts every kind the sealed manifest actually carries, the three retirement receipts verify green through the sealed instruments, and the tree is sealed again at 20881f73.**

1. **Fix commit 20881f73** — KINDS in scripts/qualify/retire.mjs widened by exactly `provenance`, `sc1-waiver`, `proof-verdict-summary`; the pinning regression test updated in the SAME commit (15 kinds frozen). Qualify gate-tools suite green (fail 0), lint green, format:check green.
2. **Supersession #9** — prior seal f2178433 preserved byte-exact (cmp clean) at evidence/167-SEAL-superseded-f2178433.json; seal row (sha256 db36c4c7…, supersedes 08219c9d…) + Q14 provenance row appended to the manifest; one-shot refusal re-asserted (exit 1); re-sealed at 20881f734c6c086a0aecdd8c4ed31097d238c17d; `--verify-drift` exit 0. Seal-pinned input digests unchanged (missingInputs=[]).
3. **Task 2 verified green** — verify-ledger {ok:true, appendOnly:true, pathSafety:true, redaction:clean}, 31 rows, the 30550-byte pre-append prefix (sha256 b768655f…) re-asserted via `--sealed-prefix-file` so the check is non-vacuous despite the supersession commit. Verdict overwritten into evidence/ledger-verify.json.
4. **Task 2 committed** — the ledger's PENDING_TASK2 placeholders replaced with the recorded prefix figures and the ledger-verify.json reference converted to a resolving markdown link (commit 3586ab84).

## Deviations from Plan

None — plan executed exactly as written. The only judgment call, documented under key-decisions: the Task-2 verify used the documented `--sealed-prefix-file` hook (167-15's own mechanism) because supersession #9 necessarily committed the retirement rows, making the default `git show HEAD:` comparison vacuous. This is stricter than the plan's letter, not looser — the plan's own warning ("committing first would compare the file to itself and pass vacuously") is honored mechanically.

## Auth gates

None.

## Known Stubs

None.

## Self-Check: PASSED

- [x] evidence/ledger-verify.json exists with ok:true
- [x] evidence/167-SEAL-superseded-f2178433.json exists, cmp clean vs prior seal at supersession time
- [x] Commits 20881f73, 4dbcd6a1, 3586ab84 present in git log
- [x] Three retirement rows with verbatim-verified trigger text + owner receipts
