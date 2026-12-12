# Phase 174: Reopen Evidence at the Sealed Candidate - Pattern Map

**Mapped:** 2026-12-12
**Files analyzed:** 8 (7 required artifacts + 1 optional diagnostics/audit.mjs)
**Analogs found:** 8 / 8

> **Evidence-only phase — no product bytes, no test bytes.** Every artifact lives under
> `.planning/phases/174-reopen-evidence-at-the-sealed-candidate/`. There is **no** controller /
> component / service to pattern-map; the analogs are all sealed `*.md` and `*.jsonl` records
> plus one `diagnostics/audit.mjs` read-only validator. The phase's skill is **citation fidelity**
> (copy verbatim, join the right digest) and **recording completeness** (every slot, boring greens
> included) — not new product code.

> **Tracked-source gate (#3645):** all analog paths below are git-TRACKED source, verified this
> session with `git ls-files --error-unmatch`. None are gitignored install/runtime mirrors. The
> 162/167/160 analogs live under `.planning/milestones/v3.24-phases/…` (tracked, read-only); the
> 173 verify-style analog lives under `.planning/phases/173-token-gate-per-route-pins/` (tracked).

## File Classification

| New/Modified File | Role | Data Flow | Closest Analog | Match Quality |
|---|---|---|---|---|
| `174-PREDECLARATION.md` | evidence doc (predeclaration) | write-first record | `162-CONTEXT.md` D-01/D-03 + `160-CONTRACTS.md` FLK-03 § | role-match |
| `174-OWNER-AUTH.md` | evidence doc (owner checkpoint) | blocking-human record | `162-PREFLIGHT.md` §4 (Owner gate) + `162-CONTEXT.md` D-01 | exact |
| `174-PREFLIGHT.md` | evidence doc (env inventory) | request-response snapshot | `162-PREFLIGHT.md` §1 | exact |
| `evidence/hunt.jsonl` | append-only ledger | event-driven (intent→outcome) | `162 …/evidence/hunt.jsonl` (34 rows) | exact |
| `evidence/174-EVIDENCE-MANIFEST.jsonl` (supporting) | append-only manifest | event-driven (seal→auth→slot→verdict) | `167 …/evidence/167-EVIDENCE-MANIFEST.jsonl` | exact |
| `174-FLK03-DISPOSITION.md` | evidence doc (verdict) | terminal record | `162-DISPOSITION.md` §1–§6 | exact |
| `174-D89-01-DISPOSITION.md` | evidence doc (verdict, record-only) | terminal record | `167-DISPOSITION-LEDGER.md` §D89-01 (:34-42) | exact |
| `diagnostics/audit.mjs` (optional) | read-only validator | batch (assert over hunt.jsonl) | `162 …/diagnostics/audit.mjs` | exact |

## Pattern Assignments

### `174-PREDECLARATION.md` (evidence doc, write-first)

**Analog:** `162-CONTEXT.md` decisions D-01/D-03 + `160-CONTRACTS.md` FLK-03 section (lines 16–25)
**Why:** The budget + admissibility must be timestamped BEFORE the first launch (SC-1), and the
admissibility wording is copied **verbatim** from the sealed contract — never paraphrased.

**Admissibility block — copy VERBATIM** (identical in three sealed places; from `162-DISPOSITION.md:79-85` = `167-DISPOSITION-LEDGER.md:50-56` = `160-CONTRACTS.md:25`):
```markdown
> Any **same-signature red** — `EADDRINUSE` refusing a `server.js` bind in a
> `groups-config-api`/`group-mappings-api` boot under suite load — captured
> with an active identity trace (pid + /proc starttime + socket inode + fd
> join + netns), at the then-current anchor-equivalent bytes; **or**
> provision of the original Phase 149 raw logs with independently verifiable
> provenance (checkpoint option `provide-historical-trace`). Either reopens
> the chase without waiving the protocol.
```

**Predeclaration structure to mirror** (`162-CONTEXT.md` D-03 lines 19 + D-09 lines 31):
- Slot budget: state the cell recipes and N (Research Open Q2 recommends a *fresh, smaller*
  budget than 162's 2 loaded + 15 isolated, with the reason stated).
- Admissibility: the verbatim block above + "what counts as a red" (the EADDRINUSE signature,
  barred occupied-port control per `155-ROUTE.md:83`).
- Anchor-equivalence: define "current anchor" = the final post-173 candidate HEAD, and record
  the seam byte comparison (`server.js`, `test/helpers/server.mjs`,
  `test/groups-config-api.test.mjs`, `test/group-mappings-api.test.mjs`).
- A leading fenced `Status:` block, timestamped (mirror `162-DISPOSITION.md:3-12` header style).

---

### `174-OWNER-AUTH.md` (evidence doc, blocking-human)

**Analog:** `162-PREFLIGHT.md` §4 "Owner gate (BLOCKING — silence is not assent)" (lines 54–67)
+ `162-CONTEXT.md` D-01 (line 17) + `162-DISPOSITION.md:3-12` (route-receipt record)

**Why:** The consumed trigger does NOT authorize a fresh attempt (Pitfall P1). The first task is
an owner-authorization record, exactly as `162`'s D-01 checkpoint did. This is the honest
precondition that keeps the reopen from being self-authorized by the instrument.

**Owner-gate pattern to copy** (`162-PREFLIGHT.md:54-67`):
```markdown
## 4. Owner gate (BLOCKING — silence is not assent)

... requires the owner to authorize ... outside this lane:

1. **<verbatim question posed to owner>** ...
2. **<verbatim decision requested>** ...

**Owner options:**

| Option | Meaning |
|---|---|
| Authorize fresh bounded hunt | Plan continues: authorization row appended; Wave-2 slot cells may launch |
| `hold` / not authorized | Plan stops here; no hunt row; the honest outcome is "no attempt authorized; verdict stands" (a terminal note, not a failure) |
```

**Record shape** (mirror the `kind=route-receipt` record and its verbatim-capture discipline,
`162-DISPOSITION.md:101-103`): `decidedBy @jmaillot`, `decidedAt <ISO date>`, and the
**verbatim** owner answer. The two branches (authorize / not-authorize) are both honest terminal
outcomes — the plan must support the not-authorize branch (Research Assumption A1).

---

### `174-PREFLIGHT.md` (evidence doc, env snapshot)

**Analog:** `162-PREFLIGHT.md` §1 "Machine / tools / conditions (sanitized)" (lines 13–24)

**Why:** One canonical env record makes SC-5 reproducible (Research "Don't Hand-Roll").

**Inventory table to copy** (`162-PREFLIGHT.md:15-23`) — adapt rows to Phase 174's measured values:
```markdown
## 1. Machine / tools / conditions (sanitized)

| Field | Value |
|---|---|
| Machine | local workstation, Linux <kernel> |
| Node / npm | v24.21.0 / npm 11.19.0 |
| Observer tools | ss (iproute2); /proc readable; netns stat readable |
| Repo state at preflight | main @ `<HEAD-sha>` |
| Env conditions | `GSD_QUALIFY_EVIDENCE_ROOT` set to phase dir on every evidence invocation; `--allow-archive-write` NEVER passed |
| Archive state (pre) | `git status --porcelain .planning/milestones/` → empty |
```

Add the **pre AND post** `git status .planning/milestones/` snapshots (SC-5) — the `162-PREFLIGHT`
precedent only had one preflight; 174 needs both because SC-5 is "archive untouched".

---

### `evidence/hunt.jsonl` (append-only ledger, intent→outcome)

**Analog:** `162 …/evidence/hunt.jsonl` (34 rows = 17 intent + 17 outcome), shape extracted below.
`[VERIFIED: 34 lines, first row kind:"hunt-intent"]`

**Why:** This is the exact shape SC-2 demands — every launched slot recorded (boring greens
included), intent-before-spawn, outcome-after-exit, hashed raw refs, no retry markers, no
duplicate `(cohort, slot)`, no dropped column. Reuse the field names; do not invent a thinner row.

**Intent row (append BEFORE spawn)** — field names verbatim:
```jsonc
{"kind":"hunt-intent","runId":"<cell>-<ISO>-<pid>","cell":"C1-L","recipe":"loadedFull","cycle":1,
 "slotClass":"loaded","argv":["node","--test","--test-concurrency=2","--test-timeout=120000","test/*.test.mjs"],
 "watchdogMs":900000,"attempt":1,"sourcePin":"<40hex>","sealedCandidate":"<40hex>","sealTimeHead":"<40hex>","treeHead":"<40hex>",
 "seamCleanVsPin":true,"frozenDriverSha256":"<64hex>","frozenCaptureSha256":"<64hex>","launchModuleSha256":"<64hex>","auditModuleSha256AtLaunch":"<64hex>",
 "globExpansion":{"pattern":"test/*.test.mjs","trackedFiles":227},
 "conditions":{"node":"v24.21.0","serviceOptInEnvNamesPresent":[],"valuesOmitted":true},
 "budget":{"loadedUsedBefore":0,"isolatesUsedBefore":0,"loadedCap":2,"isolatesCap":15,"countsToward":"<label>"},
 "rawDir":"/tmp/opencode/phase174-raw-<runId>","wall":"<ISO>"}
```

**Outcome row (append AFTER exit)** — field names verbatim:
```jsonc
{"kind":"hunt-outcome","runId":"<same>","cell":"C1-L","exitCode":0,"signal":null,
 "watchdogFired":false,"watchdogMs":900000,"elapsedMs":530071,"stdoutBytes":362309,"stderrBytes":0,
 "rawRefs":[{"path":"…/stdout.log","sha256":"<64hex>","bytes":362309}],"drainedWall":"<ISO>"}
```

**Discipline (from `162/…/audit.mjs` hunt stage, lines 436–519):**
- `runId` unique (line 453); a cell is NEVER launched twice (line 454).
- Every outcome has a prior intent; every intent has a later outcome (lines 461–474).
- Budget caps: loaded ≤ `LOADED_CAP`, isolates ≤ `ISOLATE_CAP` (lines 456–459).
- Every `rawRefs[].sha256` must re-match the on-disk file (lines 484–489).
- `attempt:1` always — a `replaced`/`retry`/`relaunch` marker or `attempt:2` is a retry (Pitfall P3).

> **Lane caveat (Research Pitfall P2):** `proof-gate.mjs`/`lane-runner.mjs` have **no `flk-03`
> lane**. Route (a) = this hand-shaped ledger validated by the phase-local `diagnostics/audit.mjs`.
> Never write `--lane flk-03`.

---

### `evidence/174-EVIDENCE-MANIFEST.jsonl` (append-only manifest, supporting)

**Analog:** `167 …/evidence/167-EVIDENCE-MANIFEST.jsonl` — the consumed-trigger join row (line 28)
is the canonical record shape for citing the sealed digest:
```jsonc
{"kind":"retirement","trigger":"D89-01","source":".planning/phases/165-…/diagnostics/manifest.json",
 "triggerTextVerbatim":"the next discriminating bundle from either restore family reopens the record",
 "joinedDigest":"faad086cdf817c4d43caa9421907ebb6dce775fa34f06b8cf1c8fd66df171c3c",
 "ownerReceipt":"...","at":"2026-12-09T21:59:42.111Z"}
```
**Use it:** the manifest is the append-only spine (seal → owner-auth → intent/outcome refs →
verdict). Cite `faad086c…` from the sealed row; never recompute unless recomputation is a finding
(Research "Don't Hand-Roll"). If the plan omits a separate manifest, record the same join fields
inside `174-D89-01-DISPOSITION.md`.

---

### `174-FLK03-DISPOSITION.md` (evidence doc, verdict)

**Analog:** `162-DISPOSITION.md` §1–§6 (the Branch-B bounded-negative template).

**Section skeleton to mirror** (`162-DISPOSITION.md`):
- Leading `Status: TERMINAL` fenced block with the owner decision + joined digest (`:3-12`).
- **§1 Outcome** — one plain verdict (either `fix landed` OR `terminal bounded negative`), slot
  accounting summary (`:14-37`).
- **§2 Slot accounting table** (`:39-46`):
  ```markdown
  | Counter | Value |
  |---|---|
  | Attempted (intent+outcome, append-only `evidence/hunt.jsonl`) | N / N |
  | Unrun | 0 |
  | Partial / invalid / retried / watchdog-fired | 0 / 0 / 0 / 0 |
  | Stop-bar hits | 0 |
  ```
- **§3 Classification (P7)** — `unresolved` (negative) OR `product-bug` (fix) (`:48-59`).
- **§4 Cumulative sampling** — kept separate from 162's ~1465 boots, never blended (`:61-73`).
- **§5 Trigger (if negative)** — the verbatim block above, diffed byte-for-byte vs `162-DISPOSITION.md:79-85`.
- **§6 Evidence links table** — hunt ledger / manifest / raw artifacts, each sha256-joined (`:91-99`).

**Two honest verdicts only (SC-3):** `Verdict:` appears exactly once, value ∈ {`fix landed`,
`terminal bounded negative`}. On the fix route, add the named regression case + 20/20 proof; on
the negative route, preserve §5 verbatim.

---

### `174-D89-01-DISPOSITION.md` (evidence doc, record-only)

**Analog:** `167-DISPOSITION-LEDGER.md` §D89-01 (:34-42) + the manifest row 28 join.

**Why:** This is a **record, not a run** (Research Pattern 3). No `gh run`, no
`import-ci --recapture`, no bundle. State "no attempt manufactured" explicitly (Pitfall P6).

**Fields to copy, verbatim (from `167-DISPOSITION-LEDGER.md:34-42` + `167-EVIDENCE-MANIFEST.jsonl:28`):**
```markdown
## D89-01 — restore-instance pollDb timeout (terminal-unmet — honest negative)

- **Disposition:** `terminal-unmet` — SC1–SC4 close UNMET; nothing re-labelled.
- **Owner decision (2026-12-10):** "reopen NOT authorized; verdict stands terminal-unmet"
  (cite `.planning/ROADMAP.md:133` + `.planning/STATE.md:79`).
- **Terminal outcome restated:** run `48244914334`, `classification.grade: no-bundle`, reason
  `named-case-not-failing`; named D89 case PASSED on the real runner; SC1 explicitly NOT credited.
- **Consumed trigger (verbatim, `reopenTriggerD89`):** "the next discriminating bundle from either
  restore family reopens the record" — joined digest `faad086cdf817c4d43caa9421907ebb6dce775fa34f06b8cf1c8fd66df171c3c`.
- **No-attempt statement:** "No attempt was manufactured; the trigger is CONSUMED (2026-12-09); a
  fresh discriminating bundle would start a NEW record, not reopen this one."
- **Seed-trail closure:** Option (a) per Research Open Q1 — this note is the closure, cross-linking
  165 `diagnostics/manifest.json`, `167-DISPOSITION-LEDGER.md:34-42`, the `faad086c…` join, and the
  2026-12-10 decision. Do NOT edit `PROJECT.md`/`MILESTONES.md` (those belong to Phase 175).
```

---

### `diagnostics/audit.mjs` (optional, read-only validator)

**Analog:** `162 …/diagnostics/audit.mjs` (583 lines; hunt-stage validation at lines 436–519).

**Why (Route a):** A tiny phase-local audit that re-uses `proof-gate.mjs`'s checks **by mirroring**
(retry markers + dup-slot + intent=outcome=budget), without editing the sealed instrument and
without joining `test/*.test.mjs` (so Phase 175's baseline is unaffected — Pitfall P7).

**Structural pattern to copy** (`162 …/audit.mjs`):
- `#!/usr/bin/env node` + `import` only `node:` built-ins (`:17-22`) — zero dependencies.
- Read-only: it NEVER writes; verdicts `OK` / `FAILED` / `NOT_RUN` (`:8-12`).
- `readJsonl(file)` with `missing`/`corrupt` honest flags (`:90-98`).
- `verifyRawRefs(rawRefs)` — re-hash every raw artifact (`:100-110`).
- Hunt-stage assertions to mirror (`:436-519`): unique runId, no repeated cell, budget caps,
  intent↔outcome pairing, raw-hash re-match, sealed argv/watchdog match.
- The retry-marker source of truth to cite: `scripts/qualify/proof-gate.mjs:109`
  (`RETRY_MARKERS = ['replaced','retryOf','retry','relaunch']`) and the dup-`(cohort,slot)` refusal
  at `proof-gate.mjs:354`.
- `exit 0` on OK, `exit 1` on FAILED (so a `<automated>` grep can gate on it).

## Shared Patterns

### Verbatim-trigger preservation (SC-3 / Pitfall P5)
**Source:** `162-DISPOSITION.md:79-85` = `167-DISPOSITION-LEDGER.md:50-56` = `160-CONTRACTS.md:25`
**Apply to:** `174-PREDECLARATION.md`, `174-FLK03-DISPOSITION.md` §5
Copy the block byte-for-byte; `diff` it against the source as the identity check:
```bash
diff <(sed -n '79,85p' .planning/milestones/v3.24-phases/162-flk-03-owned-listener-boot/162-DISPOSITION.md) <(grep -A6 '^> Any' .planning/phases/174-.../174-FLK03-DISPOSITION.md) && echo TRIGGER_IDENTICAL
```

### Archive-untouched proof (SC-5 / Pitfall P4)
**Source:** `scripts/qualify/gate.mjs:106-108` + `lane-runner.mjs:95-96, :1248-1252`
**Apply to:** every evidence invocation
```bash
GSD_QUALIFY_EVIDENCE_ROOT=".planning/phases/174-reopen-evidence-at-the-sealed-candidate" \
  node scripts/qualify.mjs <verb> …        # NEVER add --allow-archive-write
git status --porcelain .planning/milestones/   # must be empty (pre AND post)
# absence check — the flag must not appear in any RECORDED INVOCATION
# (manifest + hunt ledger). It legitimately appears in plan prose; the contract
# is "no task PASSES the flag", not "the token never exists".
! grep -rn -- '"--allow-archive-write"' .planning/phases/174-reopen-evidence-at-the-sealed-candidate/evidence/
```

### Verification / assertion style (Phase 173 discipline)
**Source:** `.planning/phases/173-token-gate-per-route-pins/173-04-PLAN.md:129, :166, :210`
**Apply to:** every `<automated>` verify block in 174's plans — a single bash line, explicit exit
check, observed-vs-predicted recorded:
```bash
node --test … 2>&1 | grep -qE '^ℹ pass ([0-9]+)$'          # if the optional audit test is added
git status --porcelain .planning/milestones/ | test -z "$(cat)" && echo ARCHIVE_UNTOUCHED
grep -F 'faad086c' .planning/phases/174-.../174-D89-01-DISPOSITION.md && grep -F 'reopen NOT authorized' .planning/phases/174-.../174-D89-01-DISPOSITION.md
```

### Byte-neutrality guard (SC-5 / Pitfall P7)
**Source:** Research Validation Architecture (phase gate) + AGENTS.md completion standard
**Apply to:** the final bookkeeping task
```bash
git diff --stat <v3.27-base-sha> -- server.js src export mcp.js test/   # must be empty
git diff --stat <v3.27-base-sha> -- package.json                        # must be empty (no version bump)
```

## No Analog Found

None. Every Phase 174 artifact has a direct sealed-record analog (all git-tracked, all read this
session). Only the exact FLK-03 budget N and the "seed-trail closed" wording are genuine judgment
calls for the planner/owner (Research Open Q1/Q2, Assumptions A1–A3).

## Metadata

**Analog search scope:** `.planning/milestones/v3.24-phases/{162,167,160}-*`, `.planning/phases/173-token-gate-per-route-pins/`; scripts/qualify/* referenced for source-of-truth check codes only.
**Files scanned:** 10 analogs read in full or by targeted section (162-DISPOSITION, 162-PREFLIGHT, 162-CONTEXT, 162 hunt.jsonl, 162 diagnostics/audit.mjs, 167-DISPOSITION-LEDGER, 167 manifest row 28, 160-CONTRACTS FLK-03, 173-04-PLAN `<automated>` blocks, scripts/qualify.{mjs,proof-gate.mjs,gate.mjs,lane-runner.mjs} references).
**Byte-state verified this session:** `git rev-parse HEAD` = `da142e8675…`; `git status --porcelain .planning/milestones/` = empty (archive clean, SC-5 baseline).
**Pattern extraction date:** 2026-12-12
