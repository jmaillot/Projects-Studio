# Phase 174: Reopen Evidence at the Sealed Candidate — Research

**Researched:** 2026-12-12
**Domain:** Evidence-only qualification (FLK-03 reopen attempt + D89-01 disposition record) at the v3.27 final candidate
**Confidence:** HIGH on mechanics and prior-phase precedent (all read in-tree this session); MEDIUM on the FLK-03 outcome (it is a coin-flip by construction — the plan must accept either verdict); HIGH that no product bytes move.

## Summary

Phase 174 moves **no product bytes, no test bytes, and launches no new test suite run of its own** beyond the FLK-03 slot cells it predeclares. It is a pure evidence phase: it (1) predeclares an FLK-03 reopen slot budget and admissibility criteria *before* the first launch, runs those slots honestly recording every one, and states exactly one verdict (landed fix, or bounded negative re-affirmed); and (2) writes a D89-01 disposition record that cites the owner's 2026-12-10 non-authorization, names the consumed trigger (`faad086c…`), and closes the seed trail — **without running any D89-01 attempt**.

The three closest analogs are all in-tree and were read this session:
- **Phase 162 (v3.24) FLK-03 Branch-B precedent** — the canonical bounded-negative shape: predeclared budget, append-only `hunt.jsonl` (intent+outcome rows, 17/17), a `162-DISPOSITION.md` that states one verdict and preserves the standing trigger verbatim in §5.
- **Phase 167 (v3.24) disposition ledger** — the canonical terminal-record shape: an 8-row ledger whose D89-01 and FLK-03 rows cite existing sealed digests (never re-sealed), the consumed-trigger join, and the verbatim owner receipt.
- **Phase 173 (v3.27) evidence-discipline precedent** — same milestone, established the preflight/verify-command style and the `mjs` diagnostics lint discipline.

**The single most important planning fact:** the FLK-03 *reopening trigger itself was CONSUMED at the v3.24 close* (2026-12-09). So "reopen FLK-03" cannot mean "activate a dormant trigger." The honest framing (already reinforced in `.planning/research/PITFALLS.md` Pitfall C1/C2) is: **a fresh, owner-authorized, predeclared bounded hunt** run against the final candidate whose admissibility bar *re-uses the verbatim standing signature/identity conditions*, and whose verdict is either a landed fix or the bounded negative re-affirmed. The plan's job is to make that authorization explicit up front (an owner-authorization record as Task 1, mirroring 162's D-01 checkpoint) so the reopen is not self-authorized by the instrument.

**Primary recommendation:** Structure 174 as a serial chain — (1) predeclare + owner-authorize FLK-03 budget (write-first, timestamped), (2) preflight environment + `git status` baseline, (3) run the FLK-03 slot cells appending intent+outcome rows for every slot, (4) derive the single verdict and disposition, (5) write the D89-01 disposition record (no attempt), (6) verify archive-untouched + git-status-clean proofs. Keep D89-01 deliberately attempt-free: it is a record task, not a run task.

## Architectural Responsibility Map

| Capability | Primary Tier | Secondary Tier | Rationale |
|---|---|---|---|
| FLK-03 slot budget + admissibility predeclaration | Phase-local evidence doc (`.planning/phases/174-…/`) | Sealed contract (160-CONTRACTS.md) as source of signature/identity wording | Predeclaration must be timestamped before the evidence; copy signature/identity verbatim from the sealed contract, never paraphrase |
| FLK-03 slot execution + record | Phase-local append-only JSONL ledger (intent+outcome rows) | `scripts/qualify/proof-gate.mjs` for retry-marker/dup-slot refusal (if the ledger is shaped to a supported lane) | Hand-rolled hunt ledgers (162) are precedent; the proof-gate lane vocabulary does **not** include `flk-03`, so validation of "no retry markers / no dup `(cohort,slot)` / no dropped column" is done by a phase-local audit step or an extension — see Pitfall P2 |
| FLK-03 verdict derivation | Phase-local disposition doc (mirrors 162-DISPOSITION.md) | 167 ledger row shape | One verdict, stated once; trigger preserved verbatim if negative |
| D89-01 disposition record | Phase-local disposition doc | 165 diagnostics manifest (`reopenTriggerD89`), 167 ledger row, owner 2026-12-10 decision | Record-only; cite, never re-run; `faad086c…` join |
| Archive-untouched proof | `GSD_QUALIFY_EVIDENCE_ROOT` → phase dir + `git status .planning/milestones/` | gate.mjs/lane-runner.mjs archive write-refusal (CR-03) | The instrument already refuses archive writes unless `--allow-archive-write` (forbidden); `git status` is the final proof |

## User Constraints (from CONTEXT.md)

**No CONTEXT.md exists for this phase.** No locked decisions, no agent-discretion carve-outs, and no deferred-ideas list were carried in. The binding constraints therefore come from `REQUIREMENTS.md`, `STATE.md`, `AGENTS.md`, and the sealed prior-phase records — captured below.

## Project Constraints (from AGENTS.md)

- **Release tagging:** code-bearing pushes to `main` require a release tag (`v*`); `.planning`-only pushes are exempt. Phase 174 is `.planning`-only, so it is **tag-exempt** on its own — but it sits in the v3.27 wave and does not itself bump `package.json`.
- **Completion standard:** a task is "finished" only if build/tests/lint pass, or the failure is documented with its cause; re-read the diff before claiming done; cite every verification command with its result.
- **Docs:** update project docs at each phase/end-of-phase (PROJECT.md/STATE.md/ROADMAP.md bookkeeping happens in the milestone seal phase 175, not here — but 174 must record its verdicts where downstream phase 175 and 175's swallow will find them).
- **MCP priority:** use `searxng`/`context7`/`grep-mcp` before generic search; none of these are required for this phase (all needed facts are in-tree).
- **No opportunistic repair:** out-of-scope fixes are noted as an observation, not applied.
- **GSD hybrid mode:** execute plans via delegation (sub-agents / worktree when parallelizable); linking each PR and watching CI on verify. This phase is evidence-only so there is no PR/CI gate to watch unless the plan chooses to run in a worktree.
- **Knip / semgrep reminders:** not triggered by this phase (no `src/` edits, no security surface); no action.

## Phase Requirements

| ID | Description | Research Support |
|----|-------------|------------------|
| QUAL-02 | FLK-03 reopen attempt: budget + admissibility predeclared before first launch; every slot recorded honestly; verdict = landed fix (with regression case) or bounded negative re-affirmed (verdict verbatim, fresh evidence, no cherry-picking, no reworded trigger) | §Standard Stack (hunt-ledger shape from 162), §Architecture Patterns (Pattern 1), §Don't Hand-Roll, §Common Pitfalls C1/C2, §Code Examples (hunt intent/outcome row) |
| QUAL-03 | D89-01 disposition record: owner decision 2026-12-10 = reopen NOT authorized, verdict stands terminal-unmet; cites consumed trigger (`faad086c…`), closes seed trail, no manufactured attempt | §Architecture Patterns (Pattern 3), §Disposition-Record Fields (below), §Common Pitfalls C2, §Open Questions Q1 |

---

## Standard Stack

This phase installs **nothing**. It uses only in-tree instruments and `node:` built-ins.

### Core (in-tree, read this session)
| Tool / Path | Role | Provenance |
|---|---|---|
| `scripts/qualify.mjs` (VERBS map) | The single qualification entry point; verbs: `seal-candidate`, `proof`, `gate`, `verify-ledger`, `lane`, `contrast`, `audit-sc1` | `[VERIFIED: scripts/qualify.mjs:48-56 — `export const VERBS = Object.freeze({ 'seal-candidate': … 'proof': … 'gate': … 'verify-ledger': … 'lane': … 'contrast': … 'audit-sc1': … });`]` |
| `scripts/qualify/proof-gate.mjs` | Four-vocabulary 20/20 proof gate; **refuses retry markers** `replaced`/`retryOf`/`retry`/`relaunch`, refuses duplicate `(cohort, slot)`, requires first attempts | `[VERIFIED: scripts/qualify/proof-gate.mjs:109 — `const RETRY_MARKERS = ['replaced', 'retryOf', 'retry', 'relaunch'];`]`; dup-slot refusal at `:354` |
| `scripts/qualify/gate.mjs` | Ordinary-gate recorder (not this phase's job; belongs to Phase 175) | `[VERIFIED: scripts/qualify/gate.mjs:106-108 — `const WRITE_ROOT = process.env.GSD_QUALIFY_EVIDENCE_ROOT ? path.resolve(REPO_ROOT, process.env.GSD_QUALIFY_EVIDENCE_ROOT) : resolvePhaseDir('168-qualify-instrument-review-fixes');`]` |
| `scripts/qualify/lane-runner.mjs` | Slot executor; **write-root moves wholesale with `GSD_QUALIFY_EVIDENCE_ROOT`; refuses `.planning/milestones/` writes unless `--allow-archive-write`** | `[VERIFIED: scripts/qualify/lane-runner.mjs:95-96, :1248-1252]` |
| `scripts/qualify/retire.mjs` | Verbatim-trigger retirement writer; recomputes `joinedDigest` from source bytes; refuses paraphrase | `[VERIFIED: scripts/qualify/retire.mjs:1-40 (header contract + refusals)]` |

**Lane vocabulary caveat:** `proof-gate.mjs` `LANES` covers `wal-02`, `flk-04`, `flk-06`, `d89-01` — **not `flk-03`** `[VERIFIED: scripts/qualify/proof-gate.mjs:1-40 header lists `--lane <wal-02|flk-04|flk-06|d89-01>`]`. And `lane-runner.mjs` `--lane <wal-02|flk-04|flk-06>` only `[VERIFIED: scripts/qualify/lane-runner.mjs header]`. So a FLK-03 hunt cannot ride the sealed proof gate out of the box — see Pitfall P2 for the two honest routes.

### Supporting
| Tool | Role |
|---|---|
| `node --test` | The individual FLK-03 cells are `node --test …` invocations (162-precedent: loaded full suite + loaded subset + isolated named case) |
| `git status --porcelain .planning/milestones/` | The final archive-untouched proof (SC-5). Verified clean this session (empty output) |
| `ss` / `/proc` | Identity capture for a red (pid + /proc starttime + socket inode + fd join + netns) — the sealed identity fields |

### Alternatives Considered
| Instead of | Could Use | Tradeoff |
|---|---|---|
| Extending `proof-gate.mjs` to add an `flk-03` lane | A phase-local audit script + the existing `hunt.jsonl` shape from 162 | Extending the sealed instrument changes the test count and may break SC-5 byte discipline / the milestone baseline **before** the gate runs in 175; prefer the phase-local audit unless the plan deliberately adds a tested, count-attributed lane |
| `retire.mjs` to write a "reopen receipt" | A phase-local journal row | `retire.mjs` is for *consumption/retirement*, not for *authorizing a new attempt*; do not misuse it. A reopen-authorization is a new owner-decision record, not a retirement |

**Installation:** none. No `npm install`. No dependency edits. (Consistent with the house standard "zero-dependency" and the milestone's "no installs" tone in v3.24's PROTOCOL.)

---

## Package Legitimacy Audit

**Not applicable.** Phase 174 installs no external packages (zero-dependency house standard; evidence-only phase). No `npm view`, no registry checks, no `postinstall` scrutiny needed.

---

## Architecture Patterns

### System Architecture Diagram

```
ROADMAP Phase 174 goal
        │
        ▼
┌──────────────────────────────┐
│ Wave 0: PREDECLARE (write-it) │  ← timestamped BEFORE any launch (SC-1)
│  • FLK-03 slot budget (N cells)│
│  • admissibility: signature + │  copy verbatim from 160-CONTRACTS FLK-03
│    identity fields + anchor-  │
│    equivalent bytes           │
│  • "what counts as a red"     │
│  • owner authorization record │  ← Task 1, blocking-human, mirrors 162 D-01
└──────────────┬───────────────┘
               │ (no launch before the row exists)
               ▼
┌──────────────────────────────┐
│ Wave 1: PREFLIGHT + BASELINE │  node/npm/ss/docker/gh present; git status
│  record env; snapshot         │  .planning/milestones/ clean (pre)
│  pre-run milestones status    │
└──────────────┬───────────────┘
               │
               ▼
┌──────────────────────────────┐        each slot:
│ Wave 2: RUN SLOTS (bounded)   │──▶ append intent row (before spawn)
│  loaded full / loaded subset  │──▶ append outcome row (after exit)
│  / isolated named case        │    raw artifacts hashed per row
│  EVERY slot recorded, incl.   │    stop at budget OR named mechanism
│  boring greens                │
└──────────────┬───────────────┘
               │
        ┌──────┴───────────────┐
        │ red captured AND     │        no qualifying red
        │ passes admissibility?│        (or red fails bar)
        ▼ YES                   ▼ NO
┌───────────────────┐   ┌──────────────────────────────┐
│ Fix route:        │   │ Bounded negative re-affirmed: │
│ implement fix +   │   │ preserve trigger §5 verbatim, │
│ named regression  │   │ cite fresh evidence, state    │
│ case + qualify    │   │ exactly one verdict           │
│ (20/20 proof)     │   │                                │
└────────┬──────────┘   └───────────────┬───────────────┘
         └──────────────┬───────────────┘
                        ▼
        ┌──────────────────────────────┐
        │ Wave 3: FLK-03 DISPOSITION    │  one verdict, stated once
        │  (mirror 162-DISPOSITION.md)  │
        └──────────────┬───────────────┘
                       ▼
        ┌──────────────────────────────┐
        │ Wave 4: D89-01 DISPOSITION    │  NO attempt; cite 2026-12-10
        │  record (record-only)         │  decision + `faad086c…`
        └──────────────┬───────────────┘
                       ▼
        ┌──────────────────────────────┐
        │ Wave 5: PROOFS + BOOKKEEPING  │  git status milestones clean (post)
        │  every invocation set         │  every invocation set the env var,
        │  GSD_QUALIFY_EVIDENCE_ROOT    │  none passed --allow-archive-write
        └──────────────────────────────┘
```

### Recommended Project Structure (phase-local — no product tree changes)
```
.planning/phases/174-reopen-evidence-at-the-sealed-candidate/
├── 174-01-PLAN.md …               # plans
├── 174-PREDECLARATION.md          # SC-1: budget + admissibility, timestamped BEFORE any launch
├── 174-OWNER-AUTH.md              # owner authorization record for the FLK-03 reopen (Task 1)
├── 174-PREFLIGHT.md               # env inventory + pre-run git status snapshot (162-PREFLIGHT precedent)
├── 174-FLK03-DISPOSITION.md       # one verdict (fix or bounded-negative-reaffirmed) — mirror 162-DISPOSITION.md
├── 174-D89-01-DISPOSITION.md      # record-only; cites 2026-12-10 decision + faad086c…
├── evidence/
│   ├── hunt.jsonl                 # append-only: intent + outcome rows, ALL slots (boring greens included)
│   └── 174-EVIDENCE-MANIFEST.jsonl # append-only seal → decision → auth → slot rows → verdict (162 manifest precedent)
└── (optional) diagnostics/         # only if a phase-local audit script is written
```

### Pattern 1: FLK-03 predeclared bounded hunt (SC-1, SC-2, SC-3)
**What:** Write the budget and admissibility *before* the first launch; record every slot (intent+outcome) in an append-only ledger; derive exactly one verdict.
**When to use:** This is the whole FLK-03 half of the phase.
**Precedent:** Phase 162 (`162-DISPOSITION.md` §1–§6, `evidence/hunt.jsonl` 34 rows = 17 intents + 17 outcomes) `[VERIFIED: .planning/milestones/v3.24-phases/162-flk-03-owned-listener-boot/evidence/hunt.jsonl — 34 lines, first row kind:"hunt-intent"]`.
**Admissibility criteria to copy VERBATIM (do not reword):**
> Any **same-signature red** — `EADDRINUSE` refusing a `server.js` bind in a `groups-config-api`/`group-mappings-api` boot under suite load — captured with an active identity trace (pid + /proc starttime + socket inode + fd join + netns), at the then-current anchor-equivalent bytes; **or** provision of the original Phase 149 raw logs with independently verifiable provenance (checkpoint option `provide-historical-trace`). Either reopens the chase without waiving the protocol.
`[CITED: .planning/milestones/v3.24-phases/162-flk-03-owned-listener-boot/162-DISPOSITION.md:79-85 and 167-DISPOSITION-LEDGER.md:56-60 — verbatim identical]`

"Anchor-equivalent bytes" = the flake's seam files (`server.js` boot/bind path, `test/helpers/server.mjs`, `test/groups-config-api.test.mjs`, `test/group-mappings-api.test.mjs`) — the 162 D-04 seam and 160-CONTRACTS path allowlist. The plan must state what "current anchor" means at Phase 174 (the final post-173 candidate HEAD) and record the seam byte comparison.

### Pattern 2: Hunt-ledger row shape (intent before, outcome after)
**What:** Two rows per slot appended to `evidence/hunt.jsonl`; intent recorded *before* spawn (so a crash leaves an un-outcomed intent = a partial, not a silent drop), outcome after exit with hashed raw refs.
**Precedent:** `162 hunt.jsonl` `[VERIFIED: intent row fields: kind, runId, cell, recipe, cycle, slotClass, argv, watchdogMs, attempt, sourcePin, sealedCandidate, seamCleanVsPin, frozen*Sha256, globExpansion, conditions, budget, rawDir, wall; outcome row fields: kind, runId, cell, exitCode, signal, watchdogFired, elapsedMs, stdoutBytes, stderrBytes, rawRefs[{path,sha256,bytes}], drainedWall]`.
**Use it:** This is exactly the "every launched slot is recorded including the boring greens, with no retry markers, no duplicate `(cohort, slot)`, and no dropped column" shape SC-2 demands. Reuse the field names; do not invent a thinner row.

### Pattern 3: D89-01 disposition record — record-only, no attempt (SC-4)
**What:** A terminal note that (a) cites the owner decision of **2026-12-10** = "reopen NOT authorized; verdict stands terminal-unmet"; (b) names the consumed trigger `reopenTriggerD89` = "the next discriminating bundle from either restore family reopens the record" `[VERIFIED: .planning/milestones/v3.24-phases/167-integrated-qualification-ledger-closure/167-DISPOSITION-LEDGER.md:40]`, joined `faad086cdf817c4d43caa9421907ebb6dce775fa34f06b8cf1c8fd66df171c3c` `[VERIFIED: .planning/milestones/v3.24-phases/167-…/evidence/167-EVIDENCE-MANIFEST.jsonl:28 — "joinedDigest":"faad086c…"]`; (c) restates the v3.24 terminal-unmet outcome (run 48244914334, `no-bundle`, SC1 not credited); (d) states plainly that **no attempt was manufactured**.
**Critical distinction:** This is a *record*, not a *run*. It does NOT reopen, does NOT launch a CI re-capture, does NOT call `import-ci --recapture`. The trigger is **CONSUMED** (2026-12-09) — a future discriminating bundle starts a *fresh* record; it does not reopen this one `[CITED: .planning/MILESTONES.md:44 area / 167 ledger:40]`.

---

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---|---|---|---|
| Verbatim trigger preservation | Re-typing the trigger text from memory | Copy the trigger **byte-for-byte** from `162-DISPOSITION.md` §5 / `167-DISPOSITION-LEDGER.md:56-60` (FLK-03) and `167-...:40` (D89-01) | A reworded trigger is "an unnamed delta wearing the old name" (PITFALLS C3). `retire.mjs` even refuses paraphrase by design — but it is the *retirement* writer, not a general copier |
| Joined-digest computation | Hand-computing the `faad086c…` digest | Read it from the sealed manifest row and cite it; if you must recompute, `sha256sum` the source file `165 diagnostics/manifest.json` and confirm it equals `faad086c…` | The digest must equal the sealed value; a recomputation that disagrees is a finding, not a rounding error |
| Retry-marker / dup-slot detection | A bespoke regex over the ledger | Reuse `proof-gate.mjs`'s `RETRY_MARKERS` + dup-`(cohort,slot)` refusal **if** the ledger is shaped into a supported lane; otherwise mirror those exact checks in a tiny phase-local audit and cite `proof-gate.mjs:109,:354` as the source of truth | The instrument is the mechanical guard against cherry-picking (PITFALLS C1). Do not weaken it |
| Archive-write safety | A `--allow-archive-write` "just this once" | `GSD_QUALIFY_EVIDENCE_ROOT=<phase dir>` + never `--allow-archive-write`; the tools already refuse archive writes | `--allow-archive-write` mutates git-tracked append-only evidence → SC-5 fails |
| Environment probing | Ad-hoc shell one-liners scattered in tasks | A single `174-PREFLIGHT.md` inventory (162-PREFLIGHT precedent) recording node/npm/ss/docker/gh versions + `git status .planning/milestones/` pre and post | One canonical env record makes SC-5 reproducible and audit-friendly |

**Key insight:** Every guard this phase needs already exists as a sealed instrument or a sealed record. The phase's skill is *citation fidelity* (copy verbatim, join the right digest) and *recording completeness* (every slot, boring greens included) — not new code.

---

## Runtime State Inventory

> Not a rename/refactor phase — this section is included only to answer the one runtime-state question this phase raises: **what evidence-tree state must survive untouched.**

| Category | Items Found | Action Required |
|---|---|---|
| Stored data | None — no DB, no datastore touched. The only "data" is `.planning/milestones/` (git-tracked, append-only) | Prove untouched via `git status --porcelain .planning/milestones/` = empty (pre AND post) |
| Live service config | None — no external service config changed. D89-01 is NOT re-run against CI; `gh` is not invoked to dispatch a run | none |
| OS-registered state | None | none |
| Secrets/env vars | `GSD_QUALIFY_EVIDENCE_ROOT` MUST be set to the 174 phase dir on every evidence invocation; `--allow-archive-write` MUST NOT be passed. No secrets introduced | per-invocation discipline |
| Build artifacts | None — no build; no `package.json` version bump (tag-exempt `.planning`-only phase) | none |

**Nothing found in category "Stored data" beyond `.planning/milestones/`** — verified by `git status .planning/milestones/` empty this session. **No live-service, OS-registered, secret, or build-artifact state** — this is an evidence-only phase.

---

## Common Pitfalls

### Pitfall P1: Pretending "reopen FLK-03" is authorized by the (already consumed) trigger
**What goes wrong:** The plan treats the 2026-12-09 *consumed* FLK-03 reopening trigger as if it authorizes a fresh attempt. It does not. MILESTONES.md:44: "a future discriminating bundle starts a fresh record, it does not reopen a dormant one." Both FLK-03 and D89-01 triggers were consumed at the v3.24 close.
**Why it happens:** "Terminal negative" reads as "still open, just hard." It is closed with a documented condition.
**How to avoid:** Make the **first FLK-03 task an owner-authorization record** (verbatim question + verbatim answer), exactly as PITFALLS C2 prescribes and as 162's D-01 checkpoint did. The attempt is a *new, owner-authorized, predeclared bounded hunt*, not a trigger consumption. If the owner does not authorize, the honest outcome is "no attempt authorized; verdict stands" — a terminal note, not a failure.
**Warning signs:** A task named "reopen FLK-03" with no owner-decision artifact; a ledger row citing `attempt: 2`; a plan that skips the predeclaration.

### Pitfall P2: Assuming a proof-gate lane exists for FLK-03
**What goes wrong:** `proof-gate.mjs` and `lane-runner.mjs` have **no `flk-03` lane**. A plan that says "run 20/20 through the proof gate" fails at invocation.
**Why it happens:** The sealed instruments were built for the v3.24 fix lanes (wal-02/flk-04/flk-06/d89-01), and FLK-03 was closed as bounded-negative without a requalification batch.
**How to avoid:** Two honest routes — (a) **phase-local hunt ledger** shaped exactly like 162's `hunt.jsonl` and validated by a tiny audit that reuses `proof-gate.mjs`'s `RETRY_MARKERS` + dup-slot checks (no instrument edit, no test-count move), or (b) an explicitly-attributed `proof-gate.mjs` extension adding an `flk-03` lane with a named new test — but this moves the test count *before* Phase 175's gate, so 175's prediction must include it. **Prefer (a)** to keep SC-5 byte discipline and 175's baseline predictable.
**Warning signs:** `--lane flk-03` in a task; a plan claiming proof-gate PASS for FLK-03 without extending the lane.

### Pitfall P3: Recorded slots that silently drop boring greens or columns
**What goes wrong:** The ledger records only "interesting" slots (reds/notables). SC-2 explicitly forbids this: *every* launched slot recorded including boring greens, no dropped column.
**How to avoid:** Intent-before-spawn + outcome-after-exit for *every* cell; the ledger has every column present on every row (even if `null`). Verify row count = declared budget count; verify intent count = outcome count = budget count (or a documented partial at budget exhaustion).
**Warning signs:** Ledger row count < declared budget; a row missing `rawRefs`/`conditions`; outcome rows without matching intent rows.

### Pitfall P4: `--allow-archive-write` slipped in, or env var unset (SC-5 failure)
**What goes wrong:** An invocation omits `GSD_QUALIFY_EVIDENCE_ROOT` (defaults resolve toward archived dirs) or passes `--allow-archive-write`, writing into `.planning/milestones/` → `git status` shows modified evidence.
**Why it happens:** Default write-roots in `gate.mjs`/`lane-runner.mjs` resolve to archived phase dirs when the env var is absent `[VERIFIED: scripts/qualify/gate.mjs:106-108]`.
**How to avoid:** Every evidence invocation prefixes `GSD_QUALIFY_EVIDENCE_ROOT=".planning/phases/174-reopen-evidence-at-the-sealed-candidate"`; grep the plan's task commands for `--allow-archive-write` (must be absent); run `git status --porcelain .planning/milestones/` before and after — both empty.
**Warning signs:** A task command containing `--allow-archive-write`; a post-run `git status` with `.planning/milestones/` entries.

### Pitfall P5: Rewording the standing trigger when re-affirming the bounded negative
**What goes wrong:** The re-affirmation paraphrases §5 ("the EADDRINUSE flake could still happen") instead of quoting the canonical wording. This softens/reworks the promise.
**How to avoid:** Quote the block verbatim (Pattern 1), diff it against `162-DISPOSITION.md:79-85` byte-for-byte; SC-3 requires "preserves the standing trigger's wording verbatim."
**Warning signs:** Trigger text that differs from 162 §5 anywhere; "and/or" style edits.

### Pitfall P6: Fabricating a D89-01 attempt to satisfy old wording
**What goes wrong:** The plan runs a "close enough" CI bundle to satisfy the old trigger wording. The trigger is consumed; the owner (2026-12-10) did NOT authorize a reopen.
**How to avoid:** D89-01 is a record task (Pattern 3). No `gh run`, no `import-ci --recapture`, no bundle. State "no attempt manufactured" explicitly.
**Warning signs:** A task that dispatches a CI run for D89-01; a ledger row re-labelling SC1.

### Pitfall P7: Phase 175 baseline drift from a Phase 174 edit
**What goes wrong:** Any test count or `package.json` byte moved in 174 invalidates Phase 175's prediction (3576/3542/0/34 plus this milestone's new cases). 174 must be byte-neutral for tests and product.
**How to avoid:** No `server.js`/`src/`/`export/`/`mcp.js`/test-file edits; no dependency edits; no version bump. If a phase-local audit script is added, it lives under the phase dir and does not join the `test/*.test.mjs` glob (so it does not move the suite count). Verify with `git diff --stat v3.26.3-era HEAD -- server.js src export mcp.js test/` empty.
**Warning signs:** A new file under `test/`; a `package.json` diff; suite count drift in 175.

---

## Disposition-Record Fields (the two records the phase must produce)

### FLK-03 disposition (mirror 162-DISPOSITION.md §1–§6)
| Field | Source / value to copy |
|---|---|
| Outcome line | `terminal bounded negative` OR `fix landed` — exactly one |
| Slot accounting table | Attempted / Unrun / Partial-invalid-retried-watchdog / Stop-bar hits |
| Classification (P7) | `unresolved` (bounded negative) OR `product-bug` (fix) with mechanism |
| Cumulative sampling (if negative) | Keep separate from prior campaigns (722 boots + 741 boots = ~1465, never blended with the fresh run) |
| Trigger §5 (if negative) | Verbatim block from `162-DISPOSITION.md:79-85` |
| Evidence links table | Diagnosis note / hunt ledger / manifest / raw artifacts, all sha256-joined |
| Fresh-evidence citation (if negative) | The new run's row count, exit codes, identity observations |

### D89-01 disposition (record-only)
| Field | Source / value to copy |
|---|---|
| Disposition | `terminal-unmet (honest negative)` — unchanged |
| Owner decision 2026-12-10 | cite "reopen NOT authorized; verdict stands terminal-unmet" (verbatim from `ROADMAP.md:133`) |
| Consumed trigger | `reopenTriggerD89` text verbatim + joined `faad086c…` (from `167-…:40` and manifest row 28) |
| Terminal outcome restated | run `48244914334`, `no-bundle`, named case PASSED, SC1 not credited, SC1–SC4 close UNMET |
| No-attempt statement | "No attempt was manufactured; the trigger is CONSUMED; a fresh discriminating bundle would start a new record" |
| Seed-trail closure | State where the seed trail ends — see Open Question Q1 |

---

## Code Examples

### Hunt intent row (before spawn) — 162 field names
```jsonc
// Source: .planning/milestones/v3.24-phases/162-flk-03-owned-listener-boot/evidence/hunt.jsonl (intent row)
{"kind":"hunt-intent","runId":"<cell>-<ISO>-<pid>","cell":"C1-L","recipe":"loadedFull","cycle":1,
 "slotClass":"loaded","argv":["node","--test","--test-concurrency=2","--test-timeout=120000","test/*.test.mjs"],
 "watchdogMs":900000,"attempt":1,"sourcePin":"<40hex>","seamCleanVsPin":true,
 "frozenDriverSha256":"<64hex>","budget":{"loadedUsedBefore":0,"loadedCap":2,"isolatesUsedBefore":0,"isolatesCap":15},
 "rawDir":"/tmp/opencode/phase174-raw-<runId>","wall":"<ISO>"}
```

### Hunt outcome row (after exit) — 162 field names
```jsonc
// Source: 162 evidence/hunt.jsonl (outcome row)
{"kind":"hunt-outcome","runId":"<same>","cell":"C1-L","exitCode":0,"signal":null,
 "watchdogFired":false,"elapsedMs":530071,"stdoutBytes":362309,"stderrBytes":0,
 "rawRefs":[{"path":"…/stdout.log","sha256":"<64hex>","bytes":362309}],"drainedWall":"<ISO>"}
```

### Archive-write safety (every invocation)
```bash
# Source: scripts/qualify/gate.mjs:106-108 + :643-645; lane-runner.mjs:95-96 + :1248-1252
GSD_QUALIFY_EVIDENCE_ROOT=".planning/phases/174-reopen-evidence-at-the-sealed-candidate" \
  node scripts/qualify.mjs <verb> …        # NEVER add --allow-archive-write
git status --porcelain .planning/milestones/   # must be empty (SC-5)
```

### Verification / assertion pattern (node --test, project style — from 173)
```bash
# Source: .planning/phases/173-token-gate-per-route-pins/*-PLAN.md <automated> blocks
node --test test/qualify-gate.test.mjs 2>&1 | grep -qE '^ℹ pass [1-9][0-9]*$'   # if a phase-local audit test is added
git status --porcelain .planning/milestones/ | test -z "$(cat)"                 # archive untouched
```

---

## State of the Art

| Old Approach (v3.23) | Current Approach (v3.24/v3.27) | When Changed | Impact on 174 |
|---|---|---|---|
| Keep-open flakes with live triggers | Triggers CONSUMED at v3.24 close; terminal bounded-negative / terminal-unmet | 2026-12-09 | A fresh attempt needs a new owner authorization, not trigger activation |
| Hand-run `npm test` qualification | `scripts/qualify/*` sealed instruments, `GSD_QUALIFY_EVIDENCE_ROOT` write-root, CR-03 archive guard | v3.24→v3.26 | All evidence invocations move the write-root + refuse archive writes |
| Proof-slot lanes for fix lanes only | 4 proof lanes (wal-02/flk-04/flk-06/d89-01); FLK-03 has none | v3.24 | FLK-03 hunt ledger is hand-shaped (route (a)) unless extended |

**Deprecated/outdated:** 
- Any claim that "reopen D89-01" or "reopen FLK-03" can activate a dormant trigger — both are consumed.
- Any `--allow-archive-write` usage — CR-03 exists precisely to forbid archive mutation during qualification.

---

## Assumptions Log

| # | Claim | Section | Risk if Wrong |
|---|-------|---------|---------------|
| A1 | The owner will authorize a fresh FLK-03 bounded hunt at Phase 174 (the roadmap bullet authorizes "reopen attempt," but a fresh owner-authorization record is the honest precondition) | Pattern 1, Pitfall P1 | If not authorized → the honest outcome is "no attempt authorized; verdict stands" (a terminal note, not a failure). The plan must support this branch |
| A2 | The final candidate for 174 is the Phase-173-final HEAD (post-173, no product change since) | Pattern 1 | If the candidate moves after 173, evidence is worthless (SC-5 / ROADMAP depends-on). Confirm HEAD continuity in the preflight |
| A3 | The FLK-03 hunt rides a phase-local ledger (route (a)) rather than an extended proof-gate lane | Standard Stack caveat, Pitfall P2 | If the plan chooses route (b), 175's prediction must include the new test case count |

**Note:** Every other claim in this research was verified against an in-tree file this session (path + line cited inline) or is a verbatim citation from a sealed record. Only A1–A3 are genuine judgment calls for the planner/owner to confirm.

---

## Open Questions

1. **(RESOLVED — plan 174-03 Task 2) Where exactly does the "D89-01 seed trail" live, and what does "closing" it mean?**
   - **Resolution: Option (a).** `174-D89-01-DISPOSITION.md` is the closure note, cross-linking the 165 manifest, `167-DISPOSITION-LEDGER.md:34-42`, the `faad086c…` join, and the 2026-12-10 owner decision; `PROJECT.md`/`MILESTONES.md` are NOT edited in 174 (Phase 175 owns that bookkeeping).
   - What we know: `.planning/seeds/` contains **no** D89 seed (verified: only `SEED-261119-f3w`, `SEED-261130-oidc-token-auth-modes`, `SEED-261203-09i`, `SEED-261203-7kp`, plus `backup-restore-operators`, `super-admin-console-role-first-listing`). The D89-01 "trail" lives in `.planning/milestones/v3.24-phases/165-…/diagnostics/manifest.json` + `167-DISPOSITION-LEDGER.md:34-42` + `PROJECT.md:33`/`MILESTONES.md`. There is no `SEED-*.md` file to flip to `status: closed`.
   - What's unclear: whether "close the seed trail" means (a) a terminal note in 174 that *points* to the already-consumed trigger + 2026-12-10 decision (no file edit beyond 174), or (b) annotating `PROJECT.md`'s carried-negatives bullet to say D89-01 trail is closed. Option (a) is `.planning`-only in 174's dir and is safest.
   - Recommendation: **Option (a)** — write `174-D89-01-DISPOSITION.md` as the closure note, cross-linking 165 manifest, 167 ledger row, the `faad086c…` join, and the 2026-12-10 owner decision. Do **not** edit `PROJECT.md`/`MILESTONES.md` in 174 (those are updated at the milestone bookkeeping in 175); only cite them. This keeps 174 self-contained and avoids bookkeeping churn that a later review round flags.

2. **(RESOLVED — plan 174-01 Task 2 + owner decision 2026-12-12) How many FLK-03 slots, and which cell recipes, should the predeclaration fix?**
   - **Resolution: 2 loaded + 11 isolated = 13 cells.** Owner authorized the 13-slot budget in the planning conversation (verbatim "Authorize — 13-slot budget"). The 13 < 162's 17 is justified in the predeclaration: 6× D-82-6 + 5× T-147-01 named-case isolates instead of 15 identical D-82-6 isolates — a broader seam with fewer cells.
   - What we know: 162's sealed hunt used a budget of **2 loaded + 15 isolated = 17 cells** (`162-DISPOSITION.md` §1; `budget:{loadedCap:2, isolatesCap:15}`). Prior v3.23 campaign was 17 attempts / 722 boots.
   - What's unclear: whether 174 re-uses 162's exact 2/15 mix or a smaller budget justified by the "we already have ~1465 boots" context.
   - Recommendation: **Predeclare a fresh, smaller budget** (e.g. 1 loaded full-suite + 1 loaded subset + N isolated named-case, with N justified in the predeclaration) and state *why* it is smaller than 162's — a smaller budget with honest recording is a stronger bounded-negative than a re-run of 17 cells. Any budget is acceptable if predeclared and fully recorded. The planner should let a discuss-phase (or the plan's Task 1) fix the exact N with the owner.

3. **(RESOLVED — plan 174-02 Task 1) Does the plan need a phase-local audit script/test, and if so does it join `test/*.test.mjs`?**
   - **Resolution:** Yes — a read-only validator `diagnostics/flk03-audit.mjs` under `diagnostics/`, NOT `test/`, so Phase 175's baseline prediction is unaffected. A landed-fix regression case (fix route) would be the exception, properly count-attributed in 175's prediction.
   - What we know: 162's `diagnostics/audit.mjs` lived under the phase dir (not under `test/`), so it did not move the sealed suite count.
   - Recommendation: Keep any audit under `diagnostics/` (per 162), NOT under `test/` — so Phase 175's baseline prediction is unaffected. If a genuine regression test is needed (e.g. for a landed fix's named case), that is the *fix route* and the new case is properly count-attributed in 175's prediction.

4. **(RESOLVED — plan 174-04; no STATE edit in 174) Should Phase 174 set/adjust the carried decisions in STATE.md now?**
   - **Resolution:** No. 174 confirms the D89-01 decision in its record only; STATE.md is not edited in 174 (state transitions are handled by the execute-phase orchestrator).
   - What we know: STATE.md:79 already carries "D89-01 reopen NOT authorized (2026-12-10) — QUAL-03 records the disposition, it does not run an attempt." 
   - Recommendation: 174 confirms that decision in its D89-01 record; it need not edit STATE.md (state transitions are handled by the execute-phase orchestrator).

---

## Environment Availability

| Dependency | Required By | Available | Version | Fallback |
|---|---|---|---|---|
| node | FLK-03 `node --test` cells | ✓ | v24.21.0 (measured this session) | — |
| npm | `npm test` load replays | ✓ | 11.19.0 | — |
| `ss` (iproute2) | socket identity capture on a red | ✓ | `/usr/bin/ss` present | `/proc/net/tcp` parsing |
| docker | only if a PG contrast is needed | ✓ | 29.9.3 | — (not required by 174) |
| gh | NOT used (D89-01 is not re-run) | ✓ | 2.104.0 | — |
| `git` + `sha256sum` | digest joins + archive-untouched proof | ✓ | — | — |
| `GSD_QUALIFY_EVIDENCE_ROOT` | all evidence invocations | must be set per-invocation | — | none — mandatory (Pitfall P4) |

**Missing dependencies with no fallback:** none.
**Missing dependencies with fallback:** none.

---

## Validation Architecture

> `.planning/config.json` does not set `workflow.nyquist_validation` to `false` (the key is absent), so this section is included per the research contract. Because Phase 174 is **evidence-only** (no product/test bytes), the "tests" here are assertion-shell checks that the evidence discipline held, not product unit tests.

### Test Framework
| Property | Value |
|---|---|
| Framework | `node:test` (built-in) — project baseline `npm test` is `node --test --test-concurrency=2 --test-timeout=120000 test/*.test.mjs` |
| Config file | none (harness is the CLI) |
| Quick run command | `git status --porcelain .planning/milestones/` (archive-untouched, must be empty) |
| Full suite command | `npm test` (only if the **fix route** lands a new regression case; otherwise not run in 174 — it belongs to Phase 175's gate) |

### Phase Requirements → Test Map
| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|---|---|---|---|---|
| QUAL-02 | Predeclaration timestamped before first launch | artifact/assertion | `test -f 174-PREDECLARATION.md && grep -n 'timestamp' … && (first-launch wall > predecl wall)` (checked by inspection of evidence manifest order) | ❌ Wave 0 (produced by Task 1) |
| QUAL-02 | Every slot recorded, no retry markers, no dup `(cohort,slot)`, no dropped column | assertion over `hunt.jsonl` | `node -e '…parse hunt.jsonl; assert(no RETRY_MARKERS); assert(unique (cohort,slot)); assert(all columns present); assert(intentCount===outcomeCount===budgetCount)'` | ❌ (phase-local audit in `diagnostics/`, if written) |
| QUAL-02 | Exactly one verdict, and which honest outcome | artifact | grep the disposition doc for exactly one `Verdict:` line and a valid enum | ❌ (produced by Task 4) |
| QUAL-02 | Trigger §5 preserved verbatim (negative route) / named regression case (fix route) | textual identity | `diff` the quoted block against `162-DISPOSITION.md:79-85` (must be identical) | ❌ (disposition doc) |
| QUAL-03 | D89-01 record cites 2026-12-10 decision + `faad086c…` + no attempt | textual | `grep -F 'faad086c' 174-D89-01-DISPOSITION.md && grep -F 'reopen NOT authorized' …` | ❌ (produced by Task 5) |
| SC-5 | Archive untouched, no `--allow-archive-write` | git-status + grep | `git status --porcelain .planning/milestones/` empty AND `! grep -rn allow-archive-write <plan+evidence>` | ✅ command exists; baseline clean this session |

### Sampling Rate
- **Per task commit:** re-run `git status --porcelain .planning/milestones/` (must stay empty) + the phase-local ledger audit.
- **Per wave merge:** full manifest integrity check (intent=outcome=budget).
- **Phase gate (before 175):** both dispositions written, `git status .planning/milestones/` empty, `GSD_QUALIFY_EVIDENCE_ROOT` set on every recorded invocation (traceable in evidence), and no product/test-byte diff (`git diff --stat v3.26.3-era -- server.js src export mcp.js test/` empty).

### Wave 0 Gaps
- [ ] `174-PREDECLARATION.md` — timestamped budget + admissibility (Task 1, before any launch)
- [ ] `174-OWNER-AUTH.md` — owner authorization record (Task 1, blocking-human)
- [ ] `174-PREFLIGHT.md` — env inventory + pre-run `git status` snapshot
- [ ] `evidence/hunt.jsonl` + optional `diagnostics/audit.mjs` (if route (a) needs a validator) — covers QUAL-02 slot recording
- [ ] `174-FLK03-DISPOSITION.md` — covers QUAL-02 verdict
- [ ] `174-D89-01-DISPOSITION.md` — covers QUAL-03

*(If the plan decides no phase-local test harness is needed and accepts inspection-based assertion of QUAL-02/03, that is acceptable for an evidence phase — but the Wave-0 artifacts above are still required as deliverables.)*

---

## Security Domain

> `workflow.security_enforcement` is not set to `false` (absent → enabled), so this section is included. Phase 174 introduces no authentication, session, access-control, input-validation, or cryptography surface.

### Applicable ASVS Categories
| ASVS Category | Applies | Standard Control |
|---|---|---|
| V2 Authentication | no | — (no new auth) |
| V3 Session Management | no | — (no sessions) |
| V4 Access Control | no | — (no new routes) |
| V5 Input Validation | no | — (no user input; evidence JSONL is tool-generated) |
| V6 Cryptography | no | — (sha256 digests are integrity joins, not secrecy; use `node:crypto`/`sha256sum`, never hand-roll) |

### Known Threat Patterns for evidence-only Node tooling
| Pattern | STRIDE | Standard Mitigation |
|---|---|---|
| Writing into sealed `.planning/milestones/` | Tampering | `GSD_QUALIFY_EVIDENCE_ROOT` to phase dir + never `--allow-archive-write` + `git status` proof (SC-5) |
| Paraphrased/reworded trigger smuggling a softened promise | Repudiation | Verbatim copy + `diff` identity check; `retire.mjs` refuses paraphrase (precedent) |
| Cherry-picked red (sampling until red, present as slot 1) | Repudiation | Append-only intent-before-outcome ledger; retry-marker/dup-slot refusal; predeclared budget (PITFALLS C1) |
| Secret leakage in evidence rows | Information Disclosure | The tools' `assertRedacted` (uuid/DSN redaction) already guards durable rows; D89-01 is a record, not a run |

---

## Sources

### Primary (HIGH confidence — read in-tree this session)
- `.planning/REQUIREMENTS.md:33-35` — QUAL-01/02/03 definitions + baseline (3576/3542/0/34) + house standard + append-only rule
- `.planning/STATE.md:79,103-118` — carried decisions (D89-01 NOT authorized 2026-12-10; FLK-03 reopen budgeted in 174; seal economics; GSD_QUALIFY_EVIDENCE_ROOT discipline)
- `.planning/ROADMAP.md:124-136` — Phase 174 goal, depends-on, SC 1–5, Plans TBD
- `.planning/milestones/v3.24-phases/162-flk-03-owned-listener-boot/162-DISPOSITION.md:1-103` — Branch-B bounded-negative precedent; §5 trigger verbatim
- `.planning/milestones/v3.24-phases/162-flk-03-owned-listener-boot/162-CONTEXT.md` — D-01/D-03 fail-first owner-checkpoint pattern, predeclared matrix
- `.planning/milestones/v3.24-phases/162-flk-03-owned-listener-boot/162-PREFLIGHT.md` — preflight/env inventory precedent
- `.planning/milestones/v3.24-phases/162-flk-03-owned-listener-boot/evidence/hunt.jsonl` — 34-row intent/outcome ledger shape
- `.planning/milestones/v3.24-phases/167-integrated-qualification-ledger-closure/167-DISPOSITION-LEDGER.md:1-56` — 8-row ledger; D89-01 §34-41 and FLK-03 §43-60 rows; consumed-trigger joins
- `.planning/milestones/v3.24-phases/167-…/evidence/167-EVIDENCE-MANIFEST.jsonl:28` — `joinedDigest: faad086c…`
- `.planning/milestones/v3.24-phases/160-evidence-intake-baseline-freeze/160-CONTRACTS.md:16-30, :79` — sealed FLK-03 contract (signature, identity fields, path allowlist, trigger)
- `.planning/MILESTONES.md:24-56` — v3.24 close narrative; triggers consumed
- `.planning/milestones/v3.26-phases/170-…/170-GATE.md:14,39` + `evidence/skip-allowance.txt` — carried baseline reference
- `scripts/qualify.mjs:43-56` — VERBS map
- `scripts/qualify/proof-gate.mjs:1-40, :109, :354` — lane vocabularies, RETRY_MARKERS, dup-slot
- `scripts/qualify/gate.mjs:88-113, :643-645` — resolvePhaseDir/archive guard/WRITE_ROOT
- `scripts/qualify/lane-runner.mjs:95-96, :1248-1252` — WRITE_ROOT + archive write-refusal
- `scripts/qualify/retire.mjs:1-40` — verbatim-trigger retirement contract
- `.planning/research/PITFALLS.md:182-208` — Pitfall C1 (cherry-pick) and C2 (consumed trigger)
- `.planning/research/SUMMARY.md:73,102-103,165` — evidence/seal discipline + phase 174 role
- `.planning/phases/173-token-gate-per-route-pins/*-PLAN.md` — `<automated>` verify-command style
- `AGENTS.md` — release tagging, completion standard, hybrid mode, no-opportunistic-repair
- `package.json` scripts (`test`, `qualify`) + version 3.26.3

### Secondary (MEDIUM confidence)
- Environment versions measured this session (node v24.21.0, npm 11.19.0, docker 29.9.3, gh 2.104.0, ss present, `git status .planning/milestones/` empty)

### Tertiary (LOW confidence)
- The exact FLK-03 budget N for 174 (Open Q2 — recommend owner/planner fixes a smaller fresh budget with justification)

---

## Metadata

**Confidence breakdown:**
- Standard stack / instruments: **HIGH** — every path and line read this session; verbatim values quoted.
- Architecture / prior-phase precedent: **HIGH** — 162 and 167 analogs read directly.
- Pitfalls: **HIGH** — grounded in PITFALLS.md and the sealed records.
- FLK-03 outcome: **MEDIUM** — inherently a coin-flip; the plan must accept either verdict (that is the point of SC-3's two honest outcomes).
- D89-01 "seed trail" closure semantics: **MEDIUM** — the trail is distributed across `PROJECT.md`/`MILESTONES.md`/165/167, not a single seed file; Open Q1 recommends a phase-local closure note (Option a).

**Research date:** 2026-12-12
**Valid until:** 2026-12-26 (14 days — stable in-tree evidence; re-verify HEAD continuity and `git status` at plan/execute time, since Phase 175 seals after this)
