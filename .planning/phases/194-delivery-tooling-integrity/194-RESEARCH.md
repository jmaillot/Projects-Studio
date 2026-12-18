# Phase 194: Delivery & Tooling Integrity - Research

**Researched:** 2026-12-18
**Domain:** Qualification-gate tree/identity binding (`scripts/qualify/gate.mjs`, Node built-ins + git CLI) and webhook delivery pass concurrency (`server.js` delivery engine, SQLite/PostgreSQL mirrors)
**Confidence:** HIGH for every in-repo fact below (files opened verbatim with the Read tool this session; line ranges cited with quoted values). Design choices and their tradeoffs are logged in the Assumptions Log and Open Questions for planner/user confirmation.

## Summary

Phase 194 closes two `needs-validation` leads from `~/security-audit-skill/Projects-Studio/run-1/NEEDS-VALIDATION.md` (read-only evidence base — read verbatim this session at lines 119-152 for NV4 and 238-275 for NV7; never modify):

- **NV4** (`scripts/qualify/gate.mjs:buildGateRow`) — `candidateFromSeal()` validates only that `seal.candidateSha` is 40-hex (`scripts/qualify/gate.mjs:582-590`, quote: `return typeof seal.candidateSha === 'string' && /^[0-9a-f]{40}$/.test(seal.candidateSha) ? seal.candidateSha : null;`) and never reads the same record's `treeSha` or `files` digest map. `main()` then runs lint / format:check / build / test against the working tree via `runGateCommands({ rawDir })` (`scripts/qualify/gate.mjs:661`, cwd defaults to `REPO_ROOT` at `:443`) with no comparison between the sealed identity and the executed tree, and persists the asserted `candidateSha` into the green row (`buildGateRow` at `:506-531`, key at `:513`). Meanwhile `seal-candidate.mjs` already ships `PINNED_INPUTS` (`:56-65`), `pinFiles()` (`:112-125`) and `verifyDrift()` (`:176-212`), and no caller outside its own module and tests uses them.
- **NV7** (`server.js:deliverWebhook.claim-stale-attempt-overlap`) — `runWebhookDeliveryPass` (`server.js:4325-4357`) is unserialized: the post-commit kick (`server.js:14631`), the 30 s tick (`server.js:17593`) and the awaited internal test route (`server.js:8185`) can run overlapping passes. The due-select (`server.js:4337-4340`) has no in-flight exclusion, and `deliverWebhook`'s claim only bumps `attempt` (`server.js:4250`, quote: `'update webhook_deliveries set attempt = attempt + 1 where id = ? and attempt = ? and status in (?, ?)'`) and touches no lease column, so a pass that selects a row after another pass's claim reads the already-bumped `attempt` and its own claim succeeds (`changes=1`). Both passes then hold the same delivery and both issue HMAC-signed POSTs (the fetch is held up to 10 s by `signal: AbortSignal.timeout(10_000)` at `server.js:4296`); the first claimant's outcome writes, guarded by `where id = ? and attempt = ?` (`server.js:4303-4306` delivered; `:4223-4233` failed/dead), silently affect 0 rows. The email twin already solved the identical same-tick failure with a module-level promise chain `emailDeliveryChain` (`server.js:4468-4483`, comment: `two concurrent passes re-select a row whose attempt was already bumped and deliverEmail's \`where attempt = ?\` claim matches again, double-sending`) and a `claimed_until` lease (`server.js:4371-4377`, `:4407-4410`, `:4448-4451`); webhook has neither.

**Primary recommendation:**

- **NV4:** Add a fail-closed executed-tree binding precondition in `gate.mjs` **before** `runGateCommands` runs (after the CR-03 archive-write guard at `:642-648` so existing gate tests keep their exit-code expectations), refusing with exit 1 when the executed tree differs from the sealed candidate identity. Bind on all four facts: (1) the candidate SHA resolves to a real commit (`git rev-parse --verify <sha>^{commit}`); (2) when the seal record exists, its `treeSha` matches `git rev-parse <candidateSha>^{tree}` and the recomputed `pinFiles(root)` digests equal the seal's `files` map (reuse `PINNED_INPUTS` + `pinFiles` from `scripts/qualify/seal-candidate.mjs`); (3) the working tree has no drift versus the candidate commit on non-planning paths (`git diff --exit-code <candidateSha> -- . ':!.planning'`); (4) no untracked non-ignored files exist outside `.planning` (`git status --porcelain -- . ':!.planning'` empty — probe below shows `git diff` alone misses untracked files). Export the check as a helper with injectable `root`/`sealPath` for a red-first regression test (`test/nv4-gate-tree-binding.test.mjs`) that never lets the pre-fix `main()` reach the ~9-minute gate.
- **NV7:** Serialize webhook delivery passes on a module-level promise chain exactly mirroring `emailDeliveryChain` (`server.js:4475-4483`), with the current body renamed to `runWebhookDeliveryPassNow`; all three call sites keep calling the wrapper unchanged. Add an optional `delayMs` knob to the test-only `webhookTestFetch` (`server.js:4529-4553`) so a delayed-stub red-first regression test (`test/nv7-webhook-overlap.test.mjs`) can hold pass A in flight while pass B fires. Documented deployment is single-instance (`docs/DEPLOY.md:2040-2045`), so per-process serialization closes every pass source with zero schema/migration changes. The lease-column variant (`claimed_until` mirroring email Phase 188) is a viable alternative/belt-and-braces; its full surface is mapped below if the planner chooses it.
- Ship two new named red-first regression tests, demonstrated RED then GREEN and recorded in the phase summary. Zero new dependencies.
- **Flag for the planner (Open Question 1):** `npm test` does **not** currently exit 0 — `test/release-identity.test.mjs:77-93` fails on 3 CHANGELOG links to `.planning/v3.30-MILESTONE-AUDIT.md` (pre-existing since archive commit `b6cfeef4`, logged in `.planning/STATE.md:114` and `phases/191-.../deferred-items.md`; reproduced this session). Success criterion 4 requires `npm test` exit 0; phases 191–193 recorded this as a documented pre-existing exception. The planner must decide whether to fix the 3 CHANGELOG links in this phase or record the documented carve-out.

## Architectural Responsibility Map

| Capability | Primary Tier | Secondary Tier | Rationale |
|------------|-------------|----------------|-----------|
| Gate executed-tree identity binding | **Build/Tooling CLI** (`scripts/qualify/gate.mjs`) | Local git CLI + repo filesystem | The gate owns the verdict it writes; only it can refuse before spawning children. Git/working-tree state is the executed artifact's source of truth. |
| Seal record production / digest pinning | **Build/Tooling CLI** (`scripts/qualify/seal-candidate.mjs`) | — | Already implemented (`pinFiles`, `PINNED_INPUTS`, `verifyDrift`); gate should consume it rather than reimplement. |
| Gate verdict row persistence | **Evidence store** (append-only JSONL via `buildGateRow` + `renderGateMd`) | — | Row is the durable promotion artifact keyed by `candidateSha` (`audit-sc1.mjs:562-566`, `verify-ledger.mjs`); additive fields are safe, refusals must prevent row emission entirely. |
| Webhook delivery pass scheduling | **API / Backend** (`server.js` module-level queue) | — | Three in-process callers (post-commit kick, 30 s tick, internal route) share one process; a promise chain in the module owns serialization, mirroring the email twin. |
| Webhook delivery claim/outcome state machine | **Database / Storage** (`webhook_deliveries` table, guarded `UPDATE`s) | API / Backend (`deliverWebhook`) | Claim and outcome writes live in SQL; the guarded attempt claim remains the storage-level invariant. A lease column would also live here (optional variant). |
| Test-only fetch/DNS/clock injection | **API / Backend** (`/api/internal/webhook-pass`, `webhookTestFetch`) | Test harness (`test/helpers/server.mjs`) | Existing token-gated route (`WEBHOOK_TEST_TOKEN`, `server.js:8162-8165`) is the sanctioned seam; the delay knob belongs there, never in the production fetch path. |
| Deployment-shape guarantee for serialization | **Operator docs** (`docs/DEPLOY.md`) | — | Serialization is sufficient only under the documented single-instance deployment (`docs/DEPLOY.md:2040-2045`); docs already state it. |

## Project Constraints (from AGENTS.md)

From `/home/jmaillot/Projects/Projects-Studio/AGENTS.md` and the global `/home/jmaillot/.config/opencode/AGENTS.md`:

1. **Release tagging deferred to Phase 196.** Code-bearing pushes to `main` require a release tag (explicit SHA, never `HEAD~1`; `package.json` version in sync; confirm `docker-publish`). Latest tag is `v3.30.2`, `package.json` version `3.30.2`. The v3.31 roadmap puts the integrated gate + release sequence in Phase 196 (`ROADMAP.md:119-121`, `.planning/STATE.md:49`, `:100-101`) — do **not** tag in Phase 194; Phase 194 changes are code-bearing (`server.js`, `scripts/qualify/gate.mjs`, tests), so note the obligation for 196.
2. **Zero new runtime dependencies.** `package.json` `dependencies` are exactly `{"@office-kit/xlsx":"0.27.0","pg":"^8.23.1","web-push":"4.0.0"}` (`package.json:41-45`); `test/wiki-phase-gate.test.mjs:622-626` pins `dependencies` byte-equal to HEAD (quote: `assert.deepEqual(now.dependencies, head.dependencies, 'runtime dependencies byte-equal to HEAD');`). Gate tooling is `Zero installs: node: built-ins only (T-167-SC).` (`scripts/qualify/gate.mjs:69`). No packages are added.
3. **Full gate + pre-existing failure.** `npm test` = `node --test --test-concurrency=2 --test-timeout=120000 test/*.test.mjs`, `npm run lint` = `eslint .`, `npm run format:check` = `prettier --check .`, `npm run build` = `prebuild` (`node scripts/i18n-scan.mjs`) + `vite build` (`package.json:10-25`). Pre-existing failure: `test/release-identity.test.mjs:77-93` (CHANGELOG relative links broken: 3 × `.planning/v3.30-MILESTONE-AUDIT.md`; reproduced this session; tracked at `.planning/STATE.md:114` and `phases/191-postgresql-transaction-semantics/deferred-items.md`). Documented as pre-existing by phases 191–193; see Open Question 1.
4. **Verdict-scoped fixes only.** No architectural rewrites beyond the minimum fix each verdict requires; accepted-risk with observed rationale is valid (`.planning/STATE.md:82`). No opportunistic fixes.
5. **Evidence base read-only.** `~/security-audit-skill/Projects-Studio/run-1/NEEDS-VALIDATION.md` is reference only, never modified (`.planning/STATE.md:84`).
6. **Red-first discipline.** Every fixed lead ships with a named regression test that fails without the fix, demonstrated red-then-green and recorded in the phase summary (`ROADMAP.md:103`; house convention from 191–193).
7. **Formatting/lint.** Prettier: `printWidth: 160`, `singleQuote: true`, `trailingComma: "all"`, `arrowParens: "avoid"` (`.prettierrc.json`, read this session). `scripts/qualify/*.mjs` and `test/*.test.mjs` are linted by ESLint (eslint config ignores only `dist/`, `playwright-report/`, two pass-token fixtures).
8. **Docs at phase end.** Update in-code header comments (gate.mjs's documented behavior list and `webhookTestFetch`'s spec comment) and any operator docs the change makes stale; docs are `.prettierignore`d but wiki pages are bilingual EN+FR twins.
9. **Security-surface audit reminder.** This phase touches the security surface (`server.js` delivery engine, gate tooling). Remind the user once at session end that a one-shot semgrep audit is recommended (`npx semgrep --config auto`) — do not run it automatically (global AGENTS.md).
10. **Verification evidence.** Every verification command run must be cited with its result; re-read the diff before declaring done.

## Phase Requirements

| ID | Description | Research Support |
|----|-------------|------------------|
| NV4 | (`scripts/qualify/gate.mjs:buildGateRow`): the qualification gate refuses to record a green row when the executed tree drifts from the sealed candidate identity (treeSha / files-map binding), pinned by a named regression test failing without the fix. Or accepted-risk with observed rationale. (`REQUIREMENTS.md:28`, read this session) | Verified unbound identity resolution (`gate.mjs:582-590`, `:628-633`), unbound execution (`gate.mjs:443-469`, `:660-661`), row persistence (`gate.mjs:506-531`, `:693-709`), existing seal instruments (`seal-candidate.mjs:56-65`, `:112-125`, `:176-212`), real seal record shape (`.planning/milestones/v3.24-phases/167-.../evidence/167-SEAL.json:1-19`), existing gate test expectations/placement constraints (`test/qualify-gate-tools.test.mjs:911-923`, `:1697-1715`, `:1794-1796`, `:1222-1226`, `:1523-1525`), git binding semantics probed this session (below), sibling asserted-string sites (`lane-runner.mjs:837-844`, `proof-gate.mjs:384-387`, `pg-contrast.mjs:528-550` — out of NV4's fingerprint, see Open Question 4). |
| NV7 | (`server.js:deliverWebhook.claim-stale-attempt-overlap`): concurrent webhook delivery passes cannot re-claim and double-send an in-flight delivery (serialisation or lease/attempt guard), pinned by a delayed-stub regression test failing without the fix. Or accepted-risk with observed rationale. (`REQUIREMENTS.md:29`, read this session) | Verified claim/deliver/outcome writes (`server.js:4220-4317`), due-select (`:4337-4340`), three pass call sites (`:8185`, `:14631`, `:17593`), email twin chain + lease (`:4371-4396`, `:4407-4410`, `:4448-4451`, `:4468-4483`, `:4487-4495`), test fetch stub (`:4529-4553`), route body (`:8162-8187`), test-send direct call (`:10592`), schema (`:833-848`, `:858-879`), migrations (`:1345`, `:1353`), pg twin (`db-adapter.mjs:379-394`, `:596-610`, `:612-621`), retry math (`webhook-retry.js:12`, `:30-32`), existing webhook suite (`test/webhook-delivery.test.mjs:12-85`, `:194-207`; 12/12 pass run this session), lease test precedent (`test/push-email-hygiene.test.mjs:424-510`), single-instance deployment doc (`docs/DEPLOY.md:2040-2045`). |

## Standard Stack

### Core

| Library / Tool | Version (verified this session) | Purpose | Why Standard |
|----------------|----------------------------------|---------|--------------|
| Node.js built-ins (`node:crypto`, `node:fs`, `node:path`, `node:child_process`, `node:url`) | `v24.21.0` (`node --version`) | Gate binding helper, sha256 digests (`createHash('sha256')` at `gate.mjs:233`), git invocation via `execFileSync` | Gate is zero-install by contract (`gate.mjs:69`); repo already spawns argv arrays only. |
| git CLI | `git version 2.53.0` (`git --version`) | Candidate commit/tree resolution, working-tree drift and untracked detection | `seal-candidate.mjs` already uses `execFileSync('git', args, { cwd: REPO_ROOT, encoding: 'utf8' })` (`:73-75`); `verifyDrift` precedent (`:200`). |
| Node `node:test` + `node:assert/strict` | Node `v24.21.0`; script `node --test --test-concurrency=2 --test-timeout=120000 test/*.test.mjs` (`package.json:20`) | New red-first regression suites + full gate | Project's only test runner. |
| Existing `test/helpers/server.mjs` (`startServer`, `withDb`, `signup`, `client`) | read this session (`test/webhook-delivery.test.mjs:10`, `:21-45`) | Boot real isolated server + SQLite, seed rows, assert via DB | House pattern for every server suite; `WEBHOOK_TEST_TOKEN` injected via `startServer({ env: { WEBHOOK_TEST_TOKEN: TOKEN } })` (`test/webhook-delivery.test.mjs:22`). |
| Existing `scripts/qualify/seal-candidate.mjs` exports `PINNED_INPUTS`, `pinFiles` | read this session (`:56-65`, `:112-125`) | Reuse the seal's digest map in the gate instead of re-implementing | Same pin set the seal record carries; no cycle (seal-candidate imports only node built-ins). |

### Supporting

| Tool | Purpose | When to Use |
|------|---------|-------------|
| `node:child_process` `execFileSync('git', [...])` | Run git identity/diff/status checks with argv arrays (never shell strings) | New gate helper; mirror `seal-candidate.mjs:73-75` signature and error handling. |
| Promise-chain serialization pattern from `emailDeliveryChain` (`server.js:4475-4483`) | Queue overlapping webhook passes | NV7 primary fix; copy verbatim with names swapped. |
| Real `setTimeout` sleep in tests (`test/email-outbox.test.mjs:21`, `const sleep = ms => new Promise(r => setTimeout(r, ms));`, used at `:467`, `:475`, `:515`) | Delayed-stub hold timing in the NV7 regression test | Only in the new test (test timeout 120 s); keep hold ≤ ~1 s. |
| `git rev-parse HEAD^{tree}` / `git rev-parse <sha>^{tree}` | Tree identity comparison | Part of NV4 seal-integrity binding. |

### Alternatives Considered

| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| NV4: working-tree-binding via `git diff <candidate> -- . ':!.planning'` + `git status --porcelain` + `pinFiles` comparison | Reuse `verifyDrift()` from `seal-candidate.mjs` as-is | `verifyDrift` compares `<candidateSha> HEAD` (commit-to-commit only, `:200`), hardcodes `REPO_ROOT` (`:201`) and reads the record from `--out`; it does not see uncommitted/working-tree edits (the exact thing the gate executes) and cannot target a test temp repo. Not sufficient without refactor. |
| NV4: full binding (git tree + working tree + untracked + pinned digests) | `pinFiles` digest comparison only | Catches the 8 pinned inputs (`server.js`, `db-adapter.mjs`, `export/restore.js`, 3 test files, the preload diagnostic, `lane-runner.mjs` — `seal-candidate.mjs:56-65`) but ignores all other executed files (tests/glob, `package.json`, `webhook-*.js`, `src/`). The audit's bounded plan drifts `server.js` (covered by pinFiles), but the seal's `treeSha` was recorded for whole-tree binding; tree/working-tree checks make the claim general. |
| NV4: compare working tree to candidate commit with `git diff --exit-code <candidateSha> -- . ':!.planning'` | Compare `git rev-parse HEAD^{tree}` to `seal.treeSha` only | `HEAD^{tree}` breaks on legitimate planning-only commits after the seal (planning artifacts are excluded by `verifyDrift`'s `:!.planning`, `seal-candidate.mjs:200`) and never sees uncommitted working-tree drift (what actually executes). |
| NV7: serialize passes with a module-level promise chain | Add a `claimed_until` lease column to `webhook_deliveries` (mirror email D-10/D-11/D-12) | Chain is ~10 lines, zero schema/migration/parity risk, and matches Phase 91's fix for the identical email defect (`server.js:4468-4474`). Lease protects cross-worker cases too but touches `server.js` SCHEMA, `db-adapter.mjs` SQLITE_SCHEMA, boot migration, every outcome write, and the WR-03 claim-clock nuance — more surface for a single-instance documented deployment (`docs/DEPLOY.md:2040-2045`). Chain alone meets the requirement's "serialisation or lease/attempt guard"; both is belt-and-braces (see Open Question 3). |
| NV7: chain only | Lease only | Lease-only leaves the same-process pass queueing behaviour untouched (pass B still selects the row and burns a `skipped` tally) though it does block the second claim. It also requires schema changes and careful clearing on every outcome (delivered / failed / dead / hook-deleted dead at `server.js:4244`). |
| NV7 delay injection: `delayMs` on `webhookTestFetch` spec | Deferred-promise hold released by a control request | Cross-request deferred state would need a new server-scoped map/route surface; `delayMs` is a one-line async sleep in the existing test stub, and the repo already uses real sleeps in tests (`test/email-outbox.test.mjs:21`, `:515`). |

**Installation:** none — zero new packages.

## Package Legitimacy Audit

Not applicable: this phase installs **no external packages** (zero new runtime dependencies; no devDependency changes; `test/wiki-phase-gate.test.mjs:622-626` pins `dependencies` byte-equal to HEAD; gate tooling stays `Zero installs: node: built-ins only` — `scripts/qualify/gate.mjs:69`). No `gsd_run query package-legitimacy check` or registry verification is required.

## Architecture Patterns

### System Architecture Diagram

**NV4 — gate identity binding flow (target):**

```
CLI: node scripts/qualify/gate.mjs --run --allowance <file> [--candidate <sha>] ...
        │
        ▼
 parseArgs ── bad ──▶ exit 2 (usage)
        │ ok
        ▼
 --run? ── no ──▶ exit 2   (refuse accidental ~9-min run, gate.mjs:607-611)
 --allowance? ── no ──▶ exit 2
        │
        ▼
 preflightProblems(env) ── instrumented env ──▶ exit 1  (gate.mjs:617-623)
        │ clean
        ▼
 allowance exists? ── absent ──▶ exit 1
 candidateSha = --candidate ?? candidateFromSeal() ── not 40-hex ──▶ exit 2
        │ 40-hex
        ▼
 resolve write targets (--out/manifest/receipt)
 archive target without --allow-archive-write? ── yes ──▶ exit 2  (gate.mjs:642-648)
        │ ok
        ▼
 ╔══ NEW: treeIdentityProblems({ root, sealPath, candidateSha }) ══╗
 ║  git rev-parse --verify <sha>^{commit}              (unknown → refuse)
 ║  seal record present?
 ║     candidateSha === seal.candidateSha              (else → refuse)
 ║     git rev-parse <sha>^{tree} === seal.treeSha     (else → refuse)
 ║     pinFiles(root) deep-equal seal.files           (else → refuse)
 ║  git diff --exit-code <sha> -- . ':!.planning'     (non-zero → drift refuse)
 ║  git status --porcelain -- . ':!.planning' === ''  (untracked → drift refuse)
 ╚═════════════════════════════════════════════════════════════════╝
        │ problems[].length > 0 ──▶ exit 1  (no child spawned, no row written)
        ▼ clean
 skip reference exists? ── no ──▶ exit 1
 runGateCommands({ rawDir })  ──▶ spawnSync npm run lint / format:check / build / test
        │
        ▼
 parseSpecFooter → skip-multiset reconcile → d06Attestation → gateAllGreen
        │
        ▼
 buildGateRow({ candidateSha, ... }) → append JSONL row + render 167-GATE.md
        │
        ▼
 exit 0 (allGreen) / 1 (red or refusal)
```

**NV7 — webhook delivery pass flow (before vs after):**

```
BEFORE (buggy):
 post-commit kick (14631) ─┐
 30 s tick (17593) ────────┼─▶ runWebhookDeliveryPass  (independent, unserialized)
 internal route (8185) ────┘        │
                                    ▼
                    due-select: status in (pending,failed) AND due (4337-4340)
                      │ selects row while pass A's fetch is in flight
                      ▼
                    deliverWebhook (4239)
                      │ claim: UPDATE ... attempt = attempt+1
                      │        WHERE id=? AND attempt=<snapshot> AND status in (pending,failed)  (4250)
                      │  ▲ pass A bumped attempt 0→1; pass B's fresh select read 1 → claim succeeds
                      ▼
                    send POST (up to 10 s AbortSignal.timeout)  ──▶ duplicate signed POST
                      │ outcome write: WHERE id=? AND attempt=<own newAttempt>
                      ▼  first claimant's write affects 0 rows → lost ack/status

AFTER (target):
 post-commit kick ─┐
 30 s tick ────────┼─▶ runWebhookDeliveryPass (promise chain: queues on webhookDeliveryChain)
 internal route ───┘        │
                            ▼
                    runWebhookDeliveryPassNow (the existing body unchanged)
                      │ due-select → claim (atomic) → fetch → outcome write
                      ▼
                    pass B's chain step runs only after pass A settles;
                    its due-select no longer admits the row pass A finished
                    (delivered → not selected; failed → next_attempt_at future → not due)
```

### Recommended Project Structure

```
scripts/qualify/
├── gate.mjs                    # NV4: add tree-binding helper + refusal precondition in main()
└── seal-candidate.mjs          # unchanged — consumption source for PINNED_INPUTS / pinFiles
test/
├── nv4-gate-tree-binding.test.mjs   # NEW: named red-first regression (temp git repo + helper + structural pin)
├── nv7-webhook-overlap.test.mjs     # NEW: named red-first delayed-stub regression
├── qualify-gate-tools.test.mjs      # existing gate pins — must stay green (see Existing Pins)
└── webhook-delivery.test.mjs        # existing 12 tests — must stay green
server.js                       # NV7: promise chain wrapper + webhookTestFetch delayMs
```

*(If the planner chooses the lease variant, `db-adapter.mjs` joins the list; see Pattern 2 edge variant.)*

### Pattern 1: NV4 — bind the executed tree to the sealed candidate identity before running commands

**What:** A pure-ish exported helper (suggested name `treeIdentityProblems({ root = REPO_ROOT, sealPath = SEAL_PATH, candidateSha } = {})` returning `{ ok, problems }`) invoked by `main()` after the CR-03 archive guard and before `runGateCommands` / `skip-reference` reads. On any problem it prints `gate: IDENTITY REFUSED — <problems>` to stderr and returns 1 (the header's `1 = honest refusal/red` contract, `gate.mjs:48-49`), so no child starts and no gate row is appended.

**When to use:** Every `--run` gate invocation, whether `candidateSha` came from `--candidate` or from `candidateFromSeal()`.

**Checks (design recommendation — exact wording/shape is planner's choice):**

1. **Candidate resolves to a real commit.** `git rev-parse --verify <candidateSha>^{commit}`; a fabricated 40-hex value exits 128 → refuse ("a fabricated SHA is drift, never a vacuous pass" — `seal-candidate.mjs:174-176`).
2. **Seal integrity (when `SEAL_PATH` exists and parses):**
   - `seal.candidateSha` must equal the resolved candidate; if `--candidate` disagrees with an existing seal, refuse (the seal is the source of truth; historical workflow superseded seals by renaming old records before re-sealing — evidence dir holds `167-SEAL-superseded-*.json` files plus `167-SEAL.json`, verified by `ls` this session). *Assumption A2.*
   - `git rev-parse <candidateSha>^{tree}` must equal `seal.treeSha` (seal ↔ candidate commit binding; verified real record `treeSha` at `167-SEAL.json:4`, and `HEAD^{tree}` = `b9d1345d4ca5d4b3fd4f10729025fcd197e4a678` for current HEAD `b5f8da5a7522bd8de0918de28f0e85c6bd484345`, verified this session).
   - `pinFiles(root)` (imported from `./seal-candidate.mjs`) must deep-equal `seal.files` for every recorded key. Comparison must handle the honest missing marker: `pinFiles` records `{ missing: true }` objects for absent inputs (`seal-candidate.mjs:119-121`), while present inputs are 64-hex sha256 strings (`:118`). Use structural equality (JSON-normalise or deepStrictEqual), not string comparison.
   - Note the historical seal's pinned key `.planning/phases/164-flk-06-upload-completion-cleanup/diagnostics/upload-preload.mjs` (`167-SEAL.json:15`) no longer exists at that path (the archive moved it to `.planning/milestones/v3.24-phases/...`; `ls` verified). `pinFiles()` against the current tree would produce `{missing:true}` there → honest refusal (the tree **is** drifted from that historical seal). A fresh seal today records `{missing:true}` for that key (honest), and a fresh gate comparison then matches.
3. **Executed-tree binding (git):**
   - `git diff --exit-code <candidateSha> -- . ':!.planning'` must exit 0. Probe this session (temp repo, git 2.53.0): clean=0; unstaged edit=1; staged edit=1; committed drift=1; planning-only edit=0; untracked file → **0 (misses it)**.
   - `git status --porcelain -- . ':!.planning'` must be empty. Probe this session: untracked root file shows `?? new.test.mjs`; planning-only tracked/untracked changes show nothing; clean=empty. This closes the untracked-file gap (`test/*.test.mjs` glob would execute a new untracked test).
   - Both commands run with `execFileSync('git', [argv...], { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] })`; no shell strings, no interpolation into a command line (`candidateSha` is already pinned to `/^[0-9a-f]{40}$/` at `gate.mjs:630`).
4. **Why not compare `HEAD^{tree}` to `seal.treeSha`?** Planning-only commits after the seal are legitimate (the `.planning` exclusion is the established contract in `verifyDrift`, `seal-candidate.mjs:200`). Step 3's `git diff <candidateSha> -- . ':!.planning'` compares the candidate commit to the **working tree** (committed drift, staged and unstaged edits all included) while excluding `.planning`; step 2 verifies the seal's `treeSha` against the candidate commit's tree. Together they bind both the seal and the executed bytes without breaking planning-only commits.

**Placement constraint (critical):** Insert the precondition **after** the CR-03 archive-target refusal (`gate.mjs:642-648`) and **before** `runGateCommands` / the `running the four FIXED commands` log line (`:660-661`). Existing tests pass fabricated 40-hex SHAs and expect later checks to decide:
- `test/qualify-gate-tools.test.mjs:1697-1715` passes `'a'.repeat(40)` + archive `--manifest` and expects exit 2 (archive refusal at `:643-648`). If the identity check ran before the archive guard, the fabricated SHA would return 1 and break this test.
- `:911-923` passes 64-hex → exit 2 at candidate-shape validation (`:630-633`) — unaffected either way.
- `:1794-1796` passes `--allowance --allow-archive-write` → parseArgs usage error exit 2 — unaffected.
The CR-03 comment already states the principle: `The refusal happens before the first child process — a refused run must not even truncate a raw file.` (`gate.mjs:635-638`).

**Row durability (optional):** Persisting `treeSha` / a `binding` object in `buildGateRow` (`gate.mjs:506-531`) is additive to the JSONL row; existing consumers key on `candidateSha` (`audit-sc1.mjs:562-566`; `proof-gate.mjs:384-391`) and `buildGateRow` unit test constructs a row from named fields (`test/qualify-gate-tools.test.mjs:1760-1775`). Keep the row shape unchanged unless the planner wants the evidence; the requirement is "refuses to record a green row". *Assumption A3.*

**Test sketch:** see Code Examples.

### Pattern 2: NV7 — serialize webhook delivery passes (mirror `emailDeliveryChain`)

**What:** Split the current `runWebhookDeliveryPass` body into `runWebhookDeliveryPassNow`, and wrap it in a module-level promise chain:

```js
let webhookDeliveryChain = Promise.resolve();
async function runWebhookDeliveryPass(opts = {}) {
  const run = webhookDeliveryChain.then(() => runWebhookDeliveryPassNow(opts));
  webhookDeliveryChain = run.then(
    () => {},
    () => {},
  );
  return run;
}
```

This mirrors `server.js:4475-4483` verbatim (names swapped). The rejection-suppressing `.then(() => {}, () => {})` keeps a failed pass from poisoning later queued passes. All three call sites stay unchanged because they call the wrapper: `server.js:8185` (awaited route), `server.js:14631` (post-commit fire-and-forget kick), `server.js:17593` (30 s tick). Fail-absent semantics of `runWebhookDeliveryPassNow` are preserved.

**Why it closes NV7:** While pass A holds a delivery in its fetch (up to 10 s by `AbortSignal.timeout(10_000)` at `server.js:4296` — real transport), pass B does not start its due-select until A settles. On settlement the row is `delivered` (not selected by `:4337-4340` since status is neither pending nor failed) or `failed` with `next_attempt_at` in the future (not due under the same pass clock), so B neither re-claims nor double-sends. A's outcome write (`:4303-4306` delivered or `:4223-4233` failed/dead) is applied by the same unattended pass, never racing a second claimant.

**Delayed-stub knob in `webhookTestFetch` (`server.js:4529-4553`):**

- Current spec contract is documented in the comment at `:4531-4533`: `fetch:   { statusCode, retryAfter, throw }  (a Response or a throw)`. Extend with an optional `delayMs` (finite, non-negative number). Implementation shape:
  ```js
  if (Number.isFinite(spec.delayMs) && spec.delayMs > 0) {
    await new Promise(r => setTimeout(r, spec.delayMs));
  }
  ```
  placed after the call is recorded at entry (`:4536-4546`) and before the `throw` / `Response` (`:4547-4551`) so both success and failure outcomes can be delayed. Cap the accepted value sensibly (e.g., ignore/clamp beyond a few seconds) so the token-gated test route (`/api/internal/webhook-pass`, `:8162-8165`) cannot be asked to hold a pass indefinitely. The production transport path (`pinnedFetch` + `AbortSignal.timeout(10_000)`, `:4289-4297`) is untouched; the knob exists only on the test URL injection (`:8168` and the test-send route `:10588`).
- The route returns `{ ...pass, claimed, calls }` (`:8186`); each pass has its own `calls` array, so the regression test can assert `callsOf(a).length === 1`, `callsOf(b).length === 0`, and `totalCalls === 1`.

**Adjacent call site (documented limitation, not the NV7 fingerprint):** the test-send route calls `deliverWebhook` directly (`server.js:10592`), bypassing the pass chain. Its row is minted with a per-call nonce (`sampleSubject = \`test-${uid()}\``, `:10571`) and is claimed exactly once; a concurrently selecting tick pass can only race it at the same snapshot attempt number, where the atomic guarded claim (`:4250`) lets exactly one claimant win — so no re-claim loop. If the planner later wants cross-worker protection too, the lease variant below covers all `deliverWebhook` callers.

**Lease variant (only if the planner chooses "both" or lease-only — full surface mapped for reference):**

- `server.js` SCHEMA DDL: add `claimed_until integer` to `webhook_deliveries` (`server.js:833-848`), mirroring `email_outbox`'s column/comment shape (`server.js:872-878`).
- `server.js` boot migration: `await adapterEnsureColumn('webhook_deliveries', 'claimed_until', backendKind === 'pg' ? 'bigint' : 'integer');` next to the existing `ctx` migration (`server.js:1345`) / `email_outbox` lease migration (`server.js:1353`).
- `db-adapter.mjs` `SQLITE_SCHEMA` twin: add `claimed_until integer` to `webhook_deliveries` (`db-adapter.mjs:379-394`) byte-identically with the server DDL (Pitfall P-B comment at `server.js:855`). `PG_EPOCH_COLUMNS` already contains `'claimed_until'` (`db-adapter.mjs:609`, source of truth: set at `:596-610`), and `pgSchemaVariant` rewrites `integer`→`bigint` by column name (`:612-621`) — no set edit needed.
- `deliverWebhook` claim (`server.js:4250-4255`): set `claimed_until = ?` and add `and (claimed_until is null or claimed_until <= ?)` (email shape at `:4408-4409`, lease constant pattern `const EMAIL_CLAIM_LEASE_MS = 2 * 60 * 1000;` at `:4377`).
- Clear `claimed_until = null` on every outcome write: delivered (`:4303-4306`), failed/dead (`webhookFailDelivery` `:4223-4233`), hook-removed dead (`:4244`). The email twin's D-12 comments (`:4382-4394`) explain why clearing is mandatory.
- Clock nuance (email Phase 188 WR-03, `:4487-4495`): when the caller injects a constant `now` (the test harness contract), stamp/check the lease from that constant (`const clock = at instanceof Date || Number.isFinite(at) ? () => atMs : now;`), otherwise a slow real-clock pass could hand out expired leases. `runWebhookDeliveryPass` currently computes `atMs` once (`:4326`) and passes it to `deliverWebhook` (`:4348`); using that same `atMs` for the lease satisfies the constant-clock requirement.
- Parity/consumers checked: `scripts/copy-sqlite-to-pg.mjs:146-162` inserts the **intersection** of source and target columns, so an additive column is tolerated on both sides; `PG_CONFLICT_TARGETS` lists `webhook_deliveries: '(dedup_key)'` (`db-adapter.mjs:56`, no column list). The db-adapter test pins pgSchemaVariant widening (`test/db-adapter.test.mjs:287-329`); no test pins the webhook DDL column list (grep of `test/*.mjs` this session found no schema-parity assertion for `webhook_deliveries`).
- Test-parity template: `test/push-email-hygiene.test.mjs:468-510` shows the three lease cells (held lease blocks claim; failed attempt clears lease; dead clears lease).

### Anti-Patterns to Avoid

- **Boolean "pass running" mutex without a queue.** A dropped second pass could lose a post-commit kick's newly enqueued rows. Use the promise chain so every caller still gets its own drain after the holder settles (the email comment at `server.js:4473-4474`: `every caller still gets its own full drain`).
- **Letting a rejected pass poison the chain.** Mirror `emailDeliveryChain = run.then(() => {}, () => {})` (`server.js:4478-4481`).
- **Comparing only `HEAD^{tree}` to `seal.treeSha`.** Planning-only commits after the seal are legitimate (`.planning` excluded in `verifyDrift`, `seal-candidate.mjs:200`), and `HEAD^{tree}` says nothing about uncommitted working-tree edits that the gate would actually execute.
- **Using `git diff` alone for working-tree cleanliness.** Probe proved untracked non-ignored files are invisible to `git diff <commit> -- . ':!.planning'`; add `git status --porcelain -- . ':!.planning'`.
- **Shelling out with a composed git command string.** Use `execFileSync('git', [argv...])`; `candidateSha` is validated to 40-hex but never interpolate into a shell.
- **Writing the NV4 red test against `gateMain` in the pre-fix state.** The pre-fix `main()` would proceed past the (missing) check into `runGateCommands` and launch the real ~9-minute `npm` gate. Test the exported helper directly (dynamic import so only the new test fails red) plus a structural source pin.
- **Placing the NV4 precondition before the CR-03 archive guard.** It breaks `test/qualify-gate-tools.test.mjs:1697-1715` (fabricated SHA + archive manifest expects exit 2).
- **Treating `{missing:true}` pinned inputs as strings.** `pinFiles` emits either a 64-hex string or `{ missing: true }` (`seal-candidate.mjs:118-121`); compare structurally.
- **Trusting a delay knob that silently no-ops.** The NV7 red test must either stage the knob+test before the serializer fix (the knob-only state demonstrates totalCalls === 2 / attempt 2) or assert the hold actually elapsed; otherwise the pre-fix suite could pass vacuously via microtask atomicity (`test/webhook-delivery.test.mjs:194-207`).
- **Making `delayMs` a production surface.** Keep it on `webhookTestFetch` only (the token-gated test route contract, `server.js:4529-4533`); the production `pinnedFetch` path and its 10 s `AbortSignal.timeout` stay untouched.
- **Modifying the read-only audit evidence base** (`~/security-audit-skill/Projects-Studio/run-1/NEEDS-VALIDATION.md`).

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Pin-set digesting for the seal binding | New sha256 + path-loop logic in `gate.mjs` | `PINNED_INPUTS`, `pinFiles` from `./seal-candidate.mjs` (`:56-65`, `:112-125`) | The seal record's `files` map is produced by `pinFiles`; same code guarantees comparison semantics (including `{missing:true}`). No import cycle (seal-candidate imports node built-ins only). |
| Git identity/drift checks | New git wrapper library or shell strings | `execFileSync('git', args, { cwd, encoding: 'utf8' })` shape from `seal-candidate.mjs:73-75`, `:200` | House pattern, argv array only, already zero-dependency. |
| Pass serialization | Hand-rolled queue/worker/debounce | The `emailDeliveryChain` promise-chain idiom (`server.js:4475-4483`) | Proven in-tree for the identical defect; 9 lines; preserves per-caller drain. |
| Delayed fetch in tests | New fake server / custom HTTP receiver / real network | `webhookTestFetch` + `/api/internal/webhook-pass` (`server.js:4529-4553`, `:8162-8187`) | Sanctioned zero-network seam already injected by `test/webhook-delivery.test.mjs`; SSRF guard is https-only and denies loopback (`webhook-ssrf.js`; audit NV7 blocker) so no real receiver is possible anyway. |
| Real-server test harness / DB row seeding | New spawn/HTTP helpers | `startServer`, `withDb`, `signup`, `client` (`test/helpers/server.mjs`), `insertHook`/`insertDelivery`/`deliveryRow` (`test/webhook-delivery.test.mjs:56-85`) | Copy into the new test or append the test to `test/webhook-delivery.test.mjs`; identical fixtures. |
| Git fixtures for the NV4 test | Mocking git or faking a repo | `git init` + commits in `fs.mkdtempSync` temp dir (probe script pattern this session) | Real git semantics (exit codes, pathspec exclusion, untracked) verified against git 2.53.0 in ~milliseconds; clean up in `finally`. |

**Key insight:** Both fixes are assembly of existing in-repo instruments — the seal's pinning code and the email twin's serialization idiom — not new subsystems.

## Existing Pins / Claims Requiring Update

- **`test/qualify-gate-tools.test.mjs` source pins on `gate.mjs`** — `:1222-1226` require the literal `export const GATE_CMD_TIMEOUT_MS = 900_000;`, `timeoutMs = GATE_CMD_TIMEOUT_MS`, `timeout: timeoutMs`; `:1523-1525` require regexes `exitCode:\s*gateExitCode\(` and `=\s*gateAllGreen\(results\)`. Adding a binding helper/call must not alter those lines/strings.
- **`gateMain` refusal tests** — `:911-923` (64-hex → exit 2), `:1697-1715` (fabricated 40-hex + archive manifest → exit 2), `:1794-1796` (value-flag usage → exit 2). Placement after the CR-03 archive guard preserves all three.
- **`test/qualify-tooling.test.mjs:128-199`** — seal tests write only to temp dirs via `--out` (`:130-131` comment: `No test touches the real 167-SEAL.json`); `--verify-drift` fabricated SHA must exit non-zero (`:188-194`), clean seal/drift check passes (`:196-199`). Do not change `seal-candidate.mjs`; do not write the real seal record.
- **`test/webhook-delivery.test.mjs:194-207`** — existing concurrent test (`two concurrent passes cannot both send the same delivery (guarded attempt claim)`) stays green under serialization (second pass drains after first → row delivered → totalCalls 1). All 12 tests were run green this session (`12 pass / 0 fail`, 5.66 s).
- **Token/route pins** — `test/pass-token.test.mjs:69-75` and `test/token-gate-pins.test.mjs:43-160` pin the `/api/internal/webhook-pass` entry guard (two `WEBHOOK_TEST_TOKEN` gates calling `passTokenOk`). Do not alter the route guard; `delayMs` rides inside the existing JSON body (`body.fetch`), keeping the guard/route shape.
- **`test/email-outbox.test.mjs:420-441`** structural pins concern email path wiring; webhook changes must not add/remove `runEmailDeliveryPass` occurrences.
- **`test/wiki-phase-gate.test.mjs:622-626`** zero-new-deps pin.
- **`test/db-adapter.test.mjs:287-329`** pgSchemaVariant pins — unchanged under serialization; if lease chosen, `claimed_until` is already an epoch column (`db-adapter.mjs:609`) and the new DDL column widens automatically.
- **Pre-existing failure untouched:** `test/release-identity.test.mjs:77-93` (3 CHANGELOG links — see Open Question 1).
- **Comments/docs to keep truthful:** gate.mjs header block (`:2-69`) and `usageText()` (`:149-187`) should mention the identity precondition; `webhookTestFetch` comment (`:4529-4533`) should list `delayMs`; `docs/DEPLOY.md:2047-2065` webhook operational note ("Delivery is exactly-once via a claim table…") stays accurate.

## Common Pitfalls

### Pitfall 1: The NV4 red test launches the 9-minute gate in the pre-fix state
**What goes wrong:** A regression test that calls `gateMain(['--run', ... ])` with a drifted tree/candidate expecting exit 1 will, before the fix, pass validation and enter `runGateCommands({ rawDir })` (`gate.mjs:661`) — spawning `npm run lint`, `format:check`, `build`, `test` in the real repo (~9 minutes, plus writes under `.planning`).
**Why it happens:** `main()` has no injection seam and `runGateCommands` defaults `cwd = REPO_ROOT` (`:443`); the pre-fix code has no check to stop it.
**How to avoid:** Test the exported helper directly via dynamic `await import('../scripts/qualify/gate.mjs')` and assert `typeof mod.treeIdentityProblems === 'function'` first (fails cleanly red without a static-import module-link failure taking out the whole test file), then exercise the helper against a temp git repo; add a structural source pin in `gate.mjs` (e.g., the helper call appears in `main(` before `runGateCommands(` — use the index of `runGateCommands(` occurrence in `main` body, mirroring the source-text pin style at `test/qualify-gate-tools.test.mjs:1222-1226`, `:1523-1525`).
**Warning signs:** The new test's duration is minutes instead of milliseconds.

### Pitfall 2: Precondition placement breaks CR-03 exit-code tests
**What goes wrong:** Moving the identity check before the archive-target guard causes `test/qualify-gate-tools.test.mjs:1697-1715` (uses `'a'.repeat(40)` + archive `--manifest`, expects 2) to receive 1.
**Why it happens:** A fabricated SHA now fails identity before the archive guard.
**How to avoid:** Place the precondition after `gate.mjs:642-648`; keep existing exit codes per path (identity refusal = 1, usage/archive = 2).
**Warning signs:** `node --test test/qualify-gate-tools.test.mjs` fails at the FIX-168 CR-03 cell.

### Pitfall 3: `HEAD^{tree}` versus `seal.treeSha` when planning-only commits landed after the seal
**What goes wrong:** Comparing `git rev-parse HEAD^{tree}` to `seal.treeSha` refuses legitimate trees where only `.planning/` evolved (the archive commit, evidence appends).
**Why it happens:** `verifyDrift`'s established exclusion is `git diff --exit-code <candidateSha> HEAD -- . ':!.planning'` (`seal-candidate.mjs:200`), not whole-tree equality.
**How to avoid:** Compare `seal.treeSha` against the **candidate commit's** tree (`git rev-parse <candidateSha>^{tree}`) and bind the executed tree via `git diff <candidateSha> -- . ':!.planning'` + `git status --porcelain -- . ':!.planning'`.
**Warning signs:** A test temp repo that commits a `.planning/x.txt` change after sealing gets refused.

### Pitfall 4: Untracked files are invisible to `git diff`
**What goes wrong:** A new untracked `test/foo.test.mjs` (or source file) would be executed by `npm test`/build but passes a `git diff` check.
**Why it happens:** Probed this session: `git diff --exit-code $C -- . ':!.planning'` returned 0 with an untracked `new.test.mjs` present; `git status --porcelain -- . ':!.planning'` reported `?? new.test.mjs`.
**How to avoid:** Require `git status --porcelain -- . ':!.planning'` to be empty (ignored paths like `node_modules`, `dist` are excluded by `.gitignore` and don't appear).
**Warning signs:** Drift test with an untracked file passes the binding check.

### Pitfall 5: Historical seal's archived pinned path
**What goes wrong:** Comparing `pinFiles()` to the real `167-SEAL.json` fails on `.planning/phases/164-.../upload-preload.mjs` (`167-SEAL.json:15` has a digest; current tree only has `.planning/milestones/v3.24-phases/164-.../upload-preload.mjs`; `PINNED_INPUTS` at `seal-candidate.mjs:63` keeps the non-archived path). A fresh seal also records `{missing:true}` for it.
**Why it happens:** The v3.24 archive moved the phase directory; `.planning` is excluded from git diffs so the digest map is the only binding for that file.
**How to avoid:** Compare exact keys recorded in `seal.files` against `pinFiles(root).files` with structural equality; treat a recorded digest vs `{missing:true}` as drift. Do not "resolve" alternate paths — that would silently widen identity. New seals honestly record `{missing:true}`.
**Warning signs:** A test writing a seal with `pinFiles(tempRoot)` and files present matches; the real historical seal refuses (correctly).

### Pitfall 6: NV7 red test passes vacuously because the delay knob is ignored pre-fix
**What goes wrong:** If the regression test sends `fetch: { statusCode: 200, delayMs: 1000 }` before `webhookTestFetch` honors `delayMs`, pass A returns instantly; the two HTTP requests serialize naturally and `totalCalls === 1`, so assertions shaped like the fixed outcome PASS on the buggy code.
**Why it happens:** Pre-fix passes are microtask-atomic with an instant stub (`test/webhook-delivery.test.mjs:194-207`; audit NV7 blocker).
**How to avoid:** Stage the red demonstration in two steps: (1) commit the test + `delayMs` knob **before** the serializer and observe the true bug (red: `callsOf(b).length === 1`, `totalCalls === 2`, row `attempt === 2`); (2) commit the serializer and observe green. Alternatively assert inside the test that pass A's elapsed time ≥ the delay and that pass B's calls length is 0, so the pre-fix run fails on the hold check too. Record the observed red output in the phase SUMMARY.
**Warning signs:** The new test is green before any fix commit.

### Pitfall 7: Assertion choice in the NV7 delayed test
**What goes wrong:** Asserting only `totalCalls === 1` misses the "first claimant's delivered/failed write is not silently dropped" clause; a fix that merely prevented B's POST but let A's outcome write no-op would pass.
**Why it happens:** The lost-ack failure is a row-state symptom (`where id = ? and attempt = ?` affecting 0 rows, `server.js:4303-4306`).
**How to avoid:** Assert the full outcome on the row: for the 200-delayed case `row.status === 'delivered'`, `row.attempt === 1`, `row.delivered_at === NOW`, `row.last_status_code === 200`, `row.last_error === ''`, and `callsOf(a).length === 1`, `callsOf(b).length === 0`; add a 500-delayed second case asserting `row.status === 'failed'`, `row.attempt === 1`, `row.next_attempt_at === NOW + 60_000` (`BACKOFF_MS[0]` = `60_000`, `webhook-retry.js:12`), `row.last_status_code === 500`, and pass B made 0 calls / 0 failed.
**Warning signs:** Tests pass with a partial guard.

### Pitfall 8: Timing margins and the 30 s server tick during a 1 s hold
**What goes wrong:** Pass B fires before A has reached its fetch; or the test server's 30 s tick (`server.js:17591-17601`) starts during the hold, adding an extra pass that muddies call counts.
**How it happens:** Local HTTP latency is small but non-zero; the tick is unref'd but live in the child server.
**How to avoid:** Use generous margins (hold ≈ 1000 ms, fire B at ≈ 150-200 ms), assert via pass-scoped `calls` arrays (`callsOf(a)` vs `callsOf(b)`) rather than only a global count, and rely on the chain: with the fix, a tick pass queues behind A and finds no due row. The route's `calls` arrays are per-request (`server.js:8167`, returned at `:8186`), so attribution is exact. Ensure `delayMs` is cleared/ignored for pass B (`delayMs: 0`).
**Warning signs:** Flaky call-count assertions.

### Pitfall 9: Clock injection vs lease (only if lease variant chosen)
**What goes wrong:** With the injected constant `now: NOW` (`test/webhook-delivery.test.mjs:14`), a lease stamped from `Date.now()` instead of `atMs` produces non-deterministic comparisons.
**Why it happens:** Email Phase 188 WR-03 fixed exactly this (`server.js:4487-4495`): lease stamped/checked from the injected constant clock, while due-select/purge keep pass-entry `atMs`.
**How to avoid:** Use `atMs` (already computed once at `server.js:4326` and passed into `deliverWebhook` at `:4348`) for both `claimed_until = atMs + WEBHOOK_CLAIM_LEASE_MS` and the predicate `claimed_until <= atMs`; with no injection, `atMs = now()` at pass entry (single-shot per pass — acceptable for serialized passes; if lease-only without the chain, apply the WR-03 `clock` helper shape to `deliverWebhook` calls).
**Warning signs:** Lease tests fail depending on wall-clock time.

### Pitfall 10: Lease-parity obligations (only if lease variant chosen)
**What goes wrong:** Adding `claimed_until` to one of the two DDL copies breaks the SQLite/pg schema mirror contract (`server.js:855-857` `pg twin: db-adapter.mjs SQLITE_SCHEMA (byte-identical DDL — Pitfall P-B)`; `db-adapter.mjs:414-416`).
**Why it happens:** Both engines' DDL are maintained by hand; the boot migration def must be backend-conditional (`bigint` on pg, `integer` on SQLite — `server.js:1353` precedent) and the outcome writes (`:4244`, `:4223-4233`, `:4303-4306`) must all clear `claimed_until`.
**How to avoid:** Mirror all four surfaces (server SCHEMA, db-adapter SQLITE_SCHEMA, adapterEnsureColumn, PG_EPOCH_COLUMNS already has the name at `db-adapter.mjs:609`); add the three lease cells modeled on `test/push-email-hygiene.test.mjs:468-510`; verify with `node --test test/db-adapter.test.mjs`.
**Warning signs:** `no such column: claimed_until` on boot; pgSchemaVariant pin fails; a failed/dead outcome leaves a stale lease and the retry waits 120 s.

### Pitfall 11: Scope creep into the sibling asserted-string sites
**What goes wrong:** NV4's source trace also cites `lane-runner.mjs:837-844` (attest digests of the current tree, no consumer compares to the seal), `proof-gate.mjs:384-387` (recorded-vs-candidate asserted-string comparison) and `pg-contrast.mjs:535` (`headMatchesCandidate: Boolean(head && head === candidate)` recorded but never gates the return at `:549-550`).
**Why it happens:** They repeat the same asserted-string weakness; the audit lists them as propagation evidence.
**How to avoid:** The requirement's fingerprint is `scripts/qualify/gate.mjs:buildGateRow` and the gate is the promotion-row producer. Keep the verdict-scoped fix on `gate.mjs`; record the sibling sites as deferred observations for the planner/Phase 196 ledger rather than touching them (see Open Question 4).
**Warning signs:** Plans include edits to `lane-runner.mjs`, `proof-gate.mjs`, or `pg-contrast.mjs`.

## Code Examples

Verified patterns from the current tree (read this session):

### NV4 — current unbound resolution and execution (`scripts/qualify/gate.mjs`)

```js
// Source: scripts/qualify/gate.mjs:582-590
function candidateFromSeal() {
  if (!fs.existsSync(SEAL_PATH)) return null;
  try {
    const seal = JSON.parse(fs.readFileSync(SEAL_PATH, 'utf8'));
    return typeof seal.candidateSha === 'string' && /^[0-9a-f]{40}$/.test(seal.candidateSha) ? seal.candidateSha : null;
  } catch {
    return null;
  }
}

// Source: scripts/qualify/gate.mjs:628-633 (candidate resolution)
  let candidateSha = values.candidate;
  if (candidateSha === undefined) candidateSha = candidateFromSeal();
  if (typeof candidateSha !== 'string' || !/^[0-9a-f]{40}$/.test(candidateSha)) {
    console.error(`gate: --candidate must be a 40-hex git SHA (or a readable ${SEAL_PATH} carrying one), got "${values.candidate ?? '<none>'}"`);
    return 2;
  }

// Source: scripts/qualify/gate.mjs:660-661 (execution — no tree binding)
  console.log('gate: running the four FIXED commands (lint, format:check, build, test) — uninstrumented, separate child processes');
  const results = runGateCommands({ rawDir });
```

### NV4 — reusable seal instruments (`scripts/qualify/seal-candidate.mjs`)

```js
// Source: scripts/qualify/seal-candidate.mjs:56-65
export const PINNED_INPUTS = Object.freeze([
  'server.js',
  'db-adapter.mjs',
  'export/restore.js',
  'test/restore-overwrite.test.mjs',
  'test/upload.test.mjs',
  'test/wal-visibility-trace.test.mjs',
  '.planning/phases/164-flk-06-upload-completion-cleanup/diagnostics/upload-preload.mjs',
  'scripts/qualify/lane-runner.mjs',
]);

// Source: scripts/qualify/seal-candidate.mjs:112-125
export function pinFiles(root = REPO_ROOT, inputs = PINNED_INPUTS) {
  const files = {};
  const missingInputs = [];
  for (const rel of inputs) {
    const abs = path.join(root, rel);
    if (fs.existsSync(abs) && fs.statSync(abs).isFile()) {
      files[rel] = sha256Hex(fs.readFileSync(abs));
    } else {
      files[rel] = { missing: true };
      missingInputs.push(rel);
    }
  }
  return { files, missingInputs };
}

// Source: scripts/qualify/seal-candidate.mjs:200 (committed-state drift precedent)
    execFileSync('git', ['diff', '--exit-code', candidateSha, 'HEAD', '--', '.', ':!.planning'], {
      cwd: REPO_ROOT,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
    });
```

### NV4 — target binding helper shape (illustrative, planner refines)

```js
// Illustrative target — not yet in the repo. Mirrors seal-candidate.mjs's git style.
import { execFileSync } from 'node:child_process';
import { PINNED_INPUTS, pinFiles } from './seal-candidate.mjs';

function gitOut(root, args) {
  return execFileSync('git', args, { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
}

export function treeIdentityProblems({ root = REPO_ROOT, sealPath = SEAL_PATH, candidateSha } = {}) {
  const problems = [];
  if (typeof candidateSha !== 'string' || !/^[0-9a-f]{40}$/.test(candidateSha)) return { ok: false, problems: ['candidate is not a 40-hex SHA'] };
  let candidateTree;
  try {
    gitOut(root, ['rev-parse', '--verify', `${candidateSha}^{commit}`]);
    candidateTree = gitOut(root, ['rev-parse', `${candidateSha}^{tree}`]);
  } catch {
    return { ok: false, problems: [`candidate ${candidateSha} does not resolve to a commit in ${root}`] };
  }
  if (fs.existsSync(sealPath)) {
    let seal;
    try {
      seal = JSON.parse(fs.readFileSync(sealPath, 'utf8'));
    } catch (err) {
      return { ok: false, problems: [`seal record unreadable at ${sealPath}: ${err.message}`] };
    }
    if (seal.candidateSha !== candidateSha) problems.push(`candidate ${candidateSha} does not match the sealed candidate ${seal.candidateSha}`);
    if (seal.treeSha !== candidateTree) problems.push(`sealed treeSha ${seal.treeSha} does not match candidate tree ${candidateTree}`);
    const pinned = pinFiles(root, PINNED_INPUTS).files;
    for (const [rel, want] of Object.entries(seal.files || {})) {
      if (JSON.stringify(pinned[rel]) !== JSON.stringify(want)) problems.push(`pinned input drifted: ${rel}`);
    }
  }
  try {
    gitOut(root, ['diff', '--exit-code', candidateSha, '--', '.', ':!.planning']);
  } catch {
    problems.push(`working tree differs from candidate ${candidateSha} on non-planning paths`);
  }
  if (gitOut(root, ['status', '--porcelain', '--', '.', ':!.planning']) !== '') {
    problems.push('untracked or modified files exist outside .planning');
  }
  return { ok: problems.length === 0, problems };
}
```

### NV4 — red-first regression skeleton (`test/nv4-gate-tree-binding.test.mjs`)

```js
// Shape only — temp git repo + dynamic import so the red run fails the new test alone.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';

function tempRepo() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'nv4-gate-'));
  execFileSync('git', ['init', '-q'], { cwd: dir });
  execFileSync('git', ['config', 'user.email', 't@t.t'], { cwd: dir });
  execFileSync('git', ['config', 'user.name', 't'], { cwd: dir });
  fs.writeFileSync(path.join(dir, 'server.js'), '// baseline\n');
  fs.mkdirSync(path.join(dir, '.planning'), { recursive: true });
  return dir;
}

test('NV4: the gate refuses when the executed tree drifts from the sealed candidate identity', async () => {
  const mod = await import('../scripts/qualify/gate.mjs');
  assert.equal(typeof mod.treeIdentityProblems, 'function', 'gate exports its identity-binding helper');
  const dir = tempRepo();
  try {
    execFileSync('git', ['add', '-A'], { cwd: dir });
    execFileSync('git', ['commit', '-qm', 'seal point'], { cwd: dir });
    const sha = execFileSync('git', ['rev-parse', 'HEAD'], { cwd: dir, encoding: 'utf8' }).trim();
    const tree = execFileSync('git', ['rev-parse', 'HEAD^{tree}'], { cwd: dir, encoding: 'utf8' }).trim();
    const sealPath = path.join(dir, 'SEAL.json');
    // ... write seal { candidateSha: sha, treeSha: tree, files: pinFiles(dir, PINNED_INPUTS).files }
    assert.equal(mod.treeIdentityProblems({ root: dir, sealPath, candidateSha: sha }).ok, true, 'clean sealed tree binds');
    fs.appendFileSync(path.join(dir, 'server.js'), '\n// whitespace drift\n');
    assert.equal(mod.treeIdentityProblems({ root: dir, sealPath, candidateSha: sha }).ok, false, 'working-tree drift refuses');
    // Further cells: committed drift, untracked file, fabricated SHA, mismatched treeSha/files digest, planning-only edit (stays ok)
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('NV4: main() invokes the tree binding before runGateCommands (structural pin)', () => {
  const src = fs.readFileSync(path.join(process.cwd(), 'scripts/qualify/gate.mjs'), 'utf8');
  const mainAt = src.indexOf('export async function main(');
  const bindAt = src.indexOf('treeIdentityProblems(', mainAt);
  const runAt = src.indexOf('runGateCommands(', mainAt);
  assert.ok(bindAt > mainAt && bindAt < runAt, 'identity check precedes runGateCommands in main()');
});
```

### NV7 — current claim, pass, and email chain exemplar (`server.js`)

```js
// Source: server.js:4247-4257 (claim — bumps attempt only)
  /* T-67-02 guarded attempt claim: bump BEFORE the fetch — a concurrent
     pass racing on the same attempt number loses (changes = 0). Status
     stays pending/failed during the HTTP call. */
  const claimed = await db.run('update webhook_deliveries set attempt = attempt + 1 where id = ? and attempt = ? and status in (?, ?)', [
    d.id,
    d.attempt,
    'pending',
    'failed',
  ]);
  if (!claimed.changes) return { skipped: 1 };
  const newAttempt = d.attempt + 1;

// Source: server.js:4337-4340 (due-select — no in-flight exclusion)
    due = await db.all(
      "select * from webhook_deliveries where status in ('pending', 'failed') and (next_attempt_at is null or next_attempt_at <= ?) order by created_at",
      [atMs],
    );

// Source: server.js:4303-4306 (delivered write guarded by own attempt)
    await db.run(
      "update webhook_deliveries set status = 'delivered', delivered_at = ?, last_status_code = ?, last_error = '', payload_hash = ? where id = ? and attempt = ?",
      [atMs, res.status, payloadHash, d.id, newAttempt],
    );

// Source: server.js:4475-4483 (email twin's chain — copy the idiom)
let emailDeliveryChain = Promise.resolve();
async function runEmailDeliveryPass({ now: at, send: sendFn } = {}) {
  const run = emailDeliveryChain.then(() => runEmailDeliveryPassNow({ now: at, send: sendFn }));
  emailDeliveryChain = run.then(
    () => {},
    () => {},
  );
  return run;
}

// Source: server.js:4529-4553 (test fetch stub — extend with delayMs)
function webhookTestFetch(spec = {}, calls = []) {
  return async (url, init) => {
    calls.push({
      host: (() => {
        try {
          return new URL(url).host;
        } catch {
          return '?';
        }
      })(),
      signature: init?.headers?.['x-projects-studio-signature'] || null,
      body: typeof init?.body === 'string' ? init.body : '',
    });
    if (spec.throw) throw new Error(String(spec.throw));
    return new Response(spec.body ?? '', {
      status: spec.statusCode ?? 200,
      headers: spec.retryAfter != null ? { 'retry-after': String(spec.retryAfter) } : {},
    });
  };
}
```

### NV7 — target chain + delayed-stub regression skeleton

```js
// Target shape in server.js (names swapped from emailDeliveryChain at 4475-4483)
let webhookDeliveryChain = Promise.resolve();
async function runWebhookDeliveryPass(opts = {}) {
  const run = webhookDeliveryChain.then(() => runWebhookDeliveryPassNow(opts));
  webhookDeliveryChain = run.then(
    () => {},
    () => {},
  );
  return run;
}

// Regression test shape (new test/nv7-webhook-overlap.test.mjs, harness copied from webhook-delivery.test.mjs:12-85)
const DELAYED = 1000;
const a = trigger({ now: NOW, fetch: { statusCode: 200, delayMs: DELAYED }, lookup: LOOKUP });
await new Promise(r => setTimeout(r, 200)); // pass A is now held inside its fetch
const b = trigger({ now: NOW, fetch: { statusCode: 200, delayMs: 0 }, lookup: LOOKUP });
const [ra, rb] = await Promise.all([a, b]);
assert.equal(callsOf(ra).length, 1, 'pass A sent exactly one POST');
assert.equal(callsOf(rb).length, 0, 'pass B never re-claimed the in-flight row');
const row = deliveryRow('d-overlap');
assert.equal(row.status, 'delivered', 'first claimant outcome applied');
assert.equal(row.attempt, 1, 'no second claim bumped the attempt');
assert.equal(row.delivered_at, NOW);
assert.equal(row.last_status_code, 200);
// Second cell: fetch { statusCode: 500, delayMs: DELAYED } → row failed, attempt 1,
// next_attempt_at === NOW + 60_000, callsOf(rb).length === 0, rb.data.failed === 0.
```

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| Asserted candidate SHA only (`candidateFromSeal` 40-hex shape) | Seal records `candidateSha` + `treeSha` + `files` digests (`seal-candidate.mjs:151-160`) and `verifyDrift` re-asserts commit-to-commit drift (`:176-212`) | Phase 167 (Dec 2026) | The instruments exist; the gate never consumes them — NV4 is a wiring gap, not a missing feature. |
| Unserialized email passes (double-send on same-tick kicks) | `emailDeliveryChain` promise chain + `claimed_until` lease (Phase 91 + Phase 188 LOW-08) | Phase 91 / Phase 188 (Nov-Dec 2026) | Webhook pass has neither — NV7 is the same class, one twin behind. |
| Per-process single-instance deployment (`docs/DEPLOY.md:2040-2045`) | — | documented | Serialization in-process covers every supported deployment; cross-worker lease is defense-in-depth only. |

**Deprecated/outdated:**
- Using `HEAD^{tree}` alone as tree identity for gates (breaks on planning-only commits; misses uncommitted working-tree drift).
- Relying on microtask-atomic test stubs to claim concurrency safety (audit NV7 blocker; the existing test at `test/webhook-delivery.test.mjs:194` only passes via harness atomicity).

## Assumptions Log

| # | Claim | Section | Risk if Wrong |
|---|-------|---------|---------------|
| A1 | Executed-tree drift binding should exclude `.planning` (matching `verifyDrift`'s `:!.planning`) and use working-tree diff + untracked status rather than `HEAD^{tree}` equality. | Pattern 1 | Refuses legitimate planning-only commits or lets untracked executed files slip through; the gate tests can pin the chosen semantics. |
| A2 | When a seal record exists, `--candidate` must match `seal.candidateSha` (a disagreeing override is refused) and the seal's `treeSha` must match the candidate commit's tree. | Pattern 1 | A legitimate workflow gating a candidate without re-sealing would be refused; historical evidence shows seals were superseded/renamed per candidate (`167-SEAL-superseded-*.json`), supporting this rule. |
| A3 | The gate row shape stays unchanged (refusal-only fix); recording `treeSha` in the row is optional/additive. | Pattern 1 | Planner may prefer recording the binding facts for evidence durability; additive keys are tolerated by consumers. |
| A4 | Per-process serialization is a complete NV7 fix under the documented single-instance deployment (`docs/DEPLOY.md:2040-2045`); lease is optional. | Pattern 2 | If multi-instance/PG deployments are considered in scope, serialization alone leaves a cross-worker window; the lease variant's surface is mapped in Pattern 2. |
| A5 | A `delayMs` spec on `webhookTestFetch` is the sanctioned hold mechanism (finite, bounded; test-only route). | Pattern 2 | A reviewer may prefer a deferred-promise release seam; delay is smaller and matches repo sleep precedent (`test/email-outbox.test.mjs:21`). |
| A6 | The 3 CHANGELOG links causing the pre-existing `release-identity` failure are handled at the planner's discretion (fix or documented carve-out) to satisfy SC4's "npm test exits 0". | Open Question 1 | Leaving it unfixed means SC4 can only be marked green with the documented pre-existing exception (as phases 191–193 did). |
| A7 | Sibling asserted-string sites (`lane-runner.mjs`, `proof-gate.mjs`, `pg-contrast.mjs`) are outside NV4's verdict-scoped fix and should be recorded as observations. | Pattern 1 / Pitfall 11 | A reviewer could ask for them as defense-in-depth; fixing them expands scope beyond the fingerprint and adds regression surface. |
| A8 | New tests may use real timers (`setTimeout`) for the delayed hold, matching `test/email-outbox.test.mjs`; no fake timers exist in the repo. | Pattern 2 | Test wall time increases ~1–2 s; still well within the 120 s per-test timeout. |

**If this table is empty:** All claims in this research were verified or cited — no user confirmation needed.

## Open Questions (RESOLVED)

1. **`npm test` exit 0 versus the pre-existing `release-identity` failure (SC4).**
   - What we know: `test/release-identity.test.mjs:77-93` fails on the current tree (3 CHANGELOG links to `.planning/v3.30-MILESTONE-AUDIT.md`, moved by archive commit `b6cfeef4` to `.planning/milestones/v3.30-MILESTONE-AUDIT.md`); reproduced this session. It is logged at `.planning/STATE.md:114` and `phases/191-postgresql-transaction-semantics/deferred-items.md`; phases 191–193 verified SC4 as "phase scope" with this failure documented.
   - What's unclear: whether Phase 194 should fix the 3 CHANGELOG links (a 3-line docs edit, code-bearing for the release-tag rule, outside NV4/NV7 scope) or record the same documented carve-out in its verification.
   - Recommendation: surface to the user/planner early. Fixing the links is trivial and makes `npm test` genuinely exit 0 for SC4 and for the Phase 196 integrated gate, but it is outside the two lead verdicts; if done, isolate it in its own plan/commit and note it as a prerequisite hygiene fix rather than part of NV4/NV7.
   - RESOLVED: documented pre-existing carve-out — do NOT fix the 3 `CHANGELOG.md` links in Phase 194 (verdict-scoped NV4/NV7 only, no opportunistic edits); plan gates run the affected suites directly plus `npm run lint` and `npm run format:check` (plus `npm run build` in 194-02); the pre-existing `test/release-identity.test.mjs` failure is recorded in both plan summaries; the 3-line fix stays queued for Phase 196 / milestone hygiene (matches phases 191–193 precedent).

2. **`--candidate` override semantics when a seal record exists.**
   - What we know: `gate.mjs:628-633` allows `--candidate` to replace the seal-derived SHA; `candidateFromSeal` reads the archived `167-SEAL.json`.
   - What's unclear: whether a `--candidate` that differs from an existing seal should refuse (recommended, A2) or whether the check should bind to the passed candidate commit alone (ignoring the seal).
   - Recommendation: refuse on disagreement when the seal parses; bind tree + working-tree + pin digests to the seal when it matches. Log the decision.
   - RESOLVED: refuse when `--candidate` disagrees with a parsable seal's `candidateSha`; bind `treeSha`, pinned `files` digests, and non-planning working-tree state to the seal (194-01). Add an optional read-only `--seal <file>` value flag (default the archived `SEAL_PATH`) wired into `candidateFromSeal(sealPath)` and `treeIdentityProblems({ sealPath })`, so a fresh one-shot seal written outside the archive via `seal-candidate.mjs --out <dir>` binds a new candidate without rewriting, deleting, or relocating the archived `167-SEAL.json`.

3. **NV7: serialization only versus lease too.**
   - What we know: requirement allows "serialisation or lease/attempt guard"; email has both; deployment doc states single instance per `/data`.
   - What's unclear: whether the reviewer/owner wants cross-worker defense-in-depth now.
   - Recommendation: serialization only (minimum verdict-scoped fix, near-zero risk); if the review insists, add the lease surface listed in Pattern 2 in a follow-up plan (server SCHEMA + db-adapter twin + ensureColumn + claim predicate + outcome clears + WR-03 clock + three lease cells).
   - RESOLVED: serialization only — module-level `webhookDeliveryChain` promise chain mirroring `emailDeliveryChain` (194-02); no lease column, no DDL/migration, no `db-adapter.mjs` change; the lease variant is explicitly out of scope (follow-up only if review insists).

4. **NV4 scope: sibling asserted-string sites.**
   - What we know: the audit's NV4 source trace names `lane-runner.mjs:837-844`, `proof-gate.mjs:384-387`, `pg-contrast.mjs:535` as propagation evidence; the requirement fingerprint and SC1 target the gate's row refusal.
   - What's unclear: whether "binding enforced on the executed tree, not the asserted string" is intended to cover only `gate.mjs`.
   - Recommendation: keep the fix in `gate.mjs`; record the three sibling sites as Phase 196 ledger observations (mirroring how 191/193 recorded out-of-scope observations).
   - RESOLVED: keep the fix in `scripts/qualify/gate.mjs` only; record `lane-runner.mjs:837-844`, `proof-gate.mjs:384-387`, and `pg-contrast.mjs:535` as Phase 196 ledger observations in the 194-01 plan summary.

5. **Optional row durability (`treeSha` / binding evidence in the gate row).**
   - What we know: `buildGateRow` currently stores `candidateSha` only (`gate.mjs:506-531`); consumers key on it.
   - What's unclear: whether reviewers want the executed tree digest recorded in the green row as durable evidence.
   - Recommendation: not required by SC1; if added, keep additive (`treeSha`, `filesDigests`) and ensure `buildGateRow`'s unit test tolerates extra keys (it constructs with named fields at `test/qualify-gate-tools.test.mjs:1760-1775`).
   - RESOLVED: keep `buildGateRow` shape unchanged; no `treeSha`/`filesDigests` row fields are added in Phase 194 (SC1 does not require them).

## Environment Availability

| Dependency | Required By | Available | Version | Fallback |
|------------|------------|-----------|---------|----------|
| Node.js | Gate, server, tests | ✓ | `v24.21.0` (`node --version`; `package.json` `engines.node >=24`) | — |
| npm | gate commands, scripts | ✓ | `11.19.0` (`npm --version`) | — |
| git CLI | NV4 binding (`rev-parse`, `diff`, `status`), seal tests | ✓ | `2.53.0` (`git --version`) | — (required for the binding; no fallback needed) |
| eslint / prettier / vite | `npm run lint`, `format:check`, `build` | ✓ | present in `node_modules/.bin/` (`ls` verified) | — |
| Docker / PostgreSQL | — (not required; PG parity unit-tested via `pgSchemaVariant`, no live PG needed) | ✓ (available but unused) | — | — |

**Missing dependencies with no fallback:** none.

**Missing dependencies with fallback:** none.

## Validation Architecture

`workflow.nyquist_validation` is absent from `.planning/config.json` (read lines 1-30 this session: `workflow` has `use_worktrees`, `_auto_chain_active`, `code_review`, `test_gate_timeout` only) → treat as enabled.

### Test Framework

| Property | Value |
|----------|-------|
| Framework | `node:test` + `node:assert/strict` (Node `v24.21.0`) |
| Config file | none — script `node --test --test-concurrency=2 --test-timeout=120000 test/*.test.mjs` (`package.json:20`) |
| Quick run command | `node --test test/nv4-gate-tree-binding.test.mjs test/nv7-webhook-overlap.test.mjs` |
| Full suite command | `npm test` (plus `npm run lint`, `npm run format:check`, `npm run build`) |

### Phase Requirements → Test Map

| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| NV4 | A clean sealed tree binds (`treeIdentityProblems` ok); working-tree drift, staged drift, committed drift, untracked file, fabricated SHA, mismatched `treeSha`, mismatched `files` digest all refuse; planning-only edits do not drift; `main()` wires the check before `runGateCommands` (structural pin) | unit + structural (temp git repo, no gate children) | `node --test test/nv4-gate-tree-binding.test.mjs` | ❌ Wave 0 |
| NV4 | Existing gate refusals/exit codes preserved (usage 2, archive guard 2, CR-03 2, preflight 1) | existing unit | `node --test test/qualify-gate-tools.test.mjs` | ✅ |
| NV7 | With delayed fetch stub holding pass A, concurrent pass B cannot re-claim/double-send; first claimant's delivered write applied (`delivered`, attempt 1, delivered_at NOW, 200); 500-delayed variant applies failed write (failed, attempt 1, next_attempt_at NOW+60 000, 500) with zero pass-B calls | integration (real server + SQLite via `/api/internal/webhook-pass`) | `node --test test/nv7-webhook-overlap.test.mjs` | ❌ Wave 0 |
| NV7 | Existing 12 webhook delivery tests (including the concurrent claim cell) stay green; retry/SSRF/purge intact | existing integration | `node --test test/webhook-delivery.test.mjs` | ✅ |
| NV7 | Route token guards unchanged (delayed knob rides existing `body.fetch`) | existing integration | `node --test test/token-gate-pins.test.mjs test/pass-token.test.mjs` | ✅ |

### Sampling Rate

- **Per task commit:** quick command (`node --test test/nv4-gate-tree-binding.test.mjs test/nv7-webhook-overlap.test.mjs test/qualify-gate-tools.test.mjs test/webhook-delivery.test.mjs`)
- **Per wave merge:** `npm test` (note pre-existing `test/release-identity.test.mjs` failure — Open Question 1)
- **Phase gate:** `npm run lint`, `npm run format:check`, `npm run build`, `npm test` green (or documented carve-out) before `/gsd-verify-work`

### Wave 0 Gaps

- [ ] `test/nv4-gate-tree-binding.test.mjs` — NEW: exercises the new exported binding helper against temp git repos + structural pin; must fail red without the gate fix without invoking `gateMain` into `runGateCommands`.
- [ ] `test/nv7-webhook-overlap.test.mjs` — NEW: delayed-stub concurrent-pass regression (and 500-delayed outcome cell); uses `startServer` + `withDb` + route trigger helpers copied from `test/webhook-delivery.test.mjs:49-85`.
- [ ] `webhookTestFetch` `delayMs` knob (`server.js:4529-4553`) — implement as the red-exposing harness step (knob + test committed before the serializer so the red run shows the actual double-send).
- [ ] No shared-fixture or framework install needed — existing harness (`test/helpers/server.mjs`) covers both suites.

## Security Domain

`security_enforcement` is absent from `.planning/config.json` → enabled (treat as required).

### Applicable ASVS Categories

| ASVS Category | Applies | Standard Control |
|---------------|---------|-----------------|
| V1 Architecture / Threat modeling | yes (light) | Trust boundary: gate verdict is promotion evidence; executed-tree binding is the integrity control. |
| V2 Authentication | no | No auth surface changed (the test-only route keeps its existing `WEBHOOK_TEST_TOKEN` + `passTokenOk` guard at `server.js:8162-8165`). |
| V3 Session Management | no | — |
| V4 Access Control | no | No role/endpoint authorization changes; internal route guard untouched. |
| V5 Input Validation | yes | `candidateSha` strict `/^[0-9a-f]{40}$/` (`gate.mjs:630`), git invoked via argv arrays (`execFileSync('git', [...])`), `delayMs` finite/bounded on the test-only spec, seal record JSON schema checks (candidateSha 40-hex, treeSha 40-hex, files map). |
| V6 Cryptography | yes | SHA-256 via `node:crypto` `createHash('sha256')` (`gate.mjs:233`, `seal-candidate.mjs:69-71`); HMAC signing unchanged (`server.js:4280`). Never hand-roll. |
| V7 Error Handling & Logging | yes | Refusals print the concrete problem list to stderr and never expose secrets; gate refusal exits 1 before any child or row write; webhook logs keep host-only (no full URL, `server.js:4260-4263`, `:4270`). |
| V8 Data Protection | yes (minor) | Delivery/outcome row integrity (status/attempt) preserved; no payload content in error rows beyond existing `last_error` truncation (`server.js:4221`). |

### Known Threat Patterns for this stack

| Pattern | STRIDE | Standard Mitigation |
|---------|--------|---------------------|
| Gate evidence tampering — executing a drifted tree while recording a green row under the sealed SHA (supply-chain / promotion forgery) | Tampering | Executed-tree binding precondition (the NV4 fix): candidate commit resolution + seal `treeSha`/`files` match + working-tree `git diff` + untracked status check, refusal before children/row write. |
| Command injection through the `--candidate` CLI flag reaching git | Tampering | 40-hex regex gate (`gate.mjs:630`) + `execFileSync` argv array (never shell interpolation); test `candidateSha` quoting. |
| Fabricated candidate SHA accepted as a vacuous pass | Spoofing / Tampering | `git rev-parse --verify <sha>^{commit}` refusal (existing `verifyDrift` precedent `seal-candidate.mjs:174-176`). |
| Duplicate outbound webhook POST (receiver-visible duplicate side effect) | Tampering / Repudiation | Pass serialization via `webhookDeliveryChain`; guarded attempt claim stays the storage invariant (`server.js:4250`). |
| First claimant's delivery acknowledgment silently dropped (delivery status corruption / false retry state) | Repudiation / Tampering | Serialization ensures the claimant that sends is the only writer of its attempt's outcome; regression test asserts row state, not just call count. |
| Test-only route abuse (delay knob causing a held pass / DoS) | Denial of Service / Elevation | Route stays gated by `WEBHOOK_TEST_TOKEN` + `passTokenOk` (`server.js:8162-8165`); `delayMs` is finite and bounded, only on the injected test fetch; production path keeps `AbortSignal.timeout(10_000)` (`:4296`). |
| Schema drift in SQLite/pg twins (if lease variant chosen) | Tampering | Byte-identical DDL mirror (`server.js:855-857`, `db-adapter.mjs:379-394`), backend-conditional `ensureColumn` (`server.js:1353`), `PG_EPOCH_COLUMNS` widening (`db-adapter.mjs:609`, `:612-621`). |

## Sources

### Primary (HIGH confidence — in-repo, read verbatim with the Read tool this session)

- `~/security-audit-skill/Projects-Studio/run-1/NEEDS-VALIDATION.md` (read-only evidence): NV4 lines 119-152; NV7 lines 238-275.
- `.planning/REQUIREMENTS.md:26-29`, `:38`, `:54-64`; `.planning/ROADMAP.md:96-118`; `.planning/STATE.md:1-170`; `.planning/config.json:1-30`.
- `scripts/qualify/gate.mjs` (lines 1-735): imports/constants `:71-147`, usage `:149-187`, preflight `:214-231`, footer/skip/allowance helpers `:237-373`, bounded spawn `:392-433`, `runGateCommands` `:443-469`, `buildGateRow` `:506-531`, `renderGateMd` `:535-580`, `candidateFromSeal` `:582-590`, `main` `:594-728`.
- `scripts/qualify/seal-candidate.mjs` (lines 50-219): `PINNED_INPUTS` `:56-65`, `git()` `:73-75`, `pinFiles` `:112-125`, `seal` `:129-170`, `verifyDrift` `:176-212`.
- `scripts/qualify/lane-runner.mjs:830-857`; `scripts/qualify/proof-gate.mjs:380-393`; `scripts/qualify/pg-contrast.mjs:524-553`; `scripts/qualify.mjs:19-51`; `scripts/copy-sqlite-to-pg.mjs:30-64`, `:146-162`.
- `.planning/milestones/v3.24-phases/167-integrated-qualification-ledger-closure/evidence/167-SEAL.json:1-19` (full record shape).
- `server.js`: webhook schema `:833-848`, email schema `:858-879`, boot migrations `:1345`, `:1353`, `webhookFailDelivery` `:4220-4235`, `deliverWebhook` `:4239-4317`, `runWebhookDeliveryPass` `:4325-4357`, email engine + lease + chain `:4367-4527`, `webhookTestFetch` `:4529-4553`, internal webhook route `:8162-8187`, test-send route `:10571-10599`, post-commit kick `:14627-14631`, 30 s tick `:17585-17601`.
- `db-adapter.mjs`: `webhook_deliveries` DDL `:379-394`, `email_outbox` DDL `:400-418`, `PG_EPOCH_COLUMNS` `:592-610`, `pgSchemaVariant` `:612-621`, `webhook_deliveries` conflict target `:56`.
- `webhook-retry.js` (full, 32 lines): `BACKOFF_MS` `:12`, `nextAttemptMs` `:18-26`, `isDead` `:30-32`.
- `package.json:10-45`; `.prettierrc.json`; `eslint.config.js`; `docs/DEPLOY.md:2036-2049`.
- Tests: `test/qualify-gate-tools.test.mjs:880-999`, `:1200-1245`, `:1500-1550`, `:1680-1806`; `test/qualify-tooling.test.mjs:120-199`; `test/webhook-delivery.test.mjs:1-100`, `:180-279`; `test/push-email-hygiene.test.mjs:420-519`; `test/email-outbox.test.mjs:15-28`; `test/db-adapter.test.mjs:285-329`; `test/release-identity.test.mjs:75-94`; `test/wiki-phase-gate.test.mjs:618-626`; `test/token-gate-pins.test.mjs`, `test/pass-token.test.mjs` (grep hits).
- Verification runs this session:
  - `node --test test/webhook-delivery.test.mjs` → `12 pass / 0 fail / 0 skipped`, duration ~5.66 s.
  - `node --test test/release-identity.test.mjs` → 1 failure: 3 broken CHANGELOG links to `.planning/v3.30-MILESTONE-AUDIT.md` (pre-existing).
  - Temp-repo git probe (git 2.53.0, `/tmp/opencode`): `git diff --exit-code <C> -- . ':!.planning'` → clean 0, unstaged 1, staged 1, committed drift 1, planning-only 0, untracked 0 (misses); `git status --porcelain -- . ':!.planning'` → untracked `?? new.test.mjs`, planning-only empty; fabricated SHA `git rev-parse --verify` exit 128.
  - `git rev-parse HEAD HEAD^{tree}` → `b5f8da5a7522bd8de0918de28f0e85c6bd484345` / `b9d1345d4ca5d4b3fd4f10729025fcd197e4a678`; working tree clean.
  - `node --version` `v24.21.0`, `npm --version` `11.19.0`, `git --version` `2.53.0`.

### Secondary (MEDIUM confidence — external fetched this session)

None. No external library/API documentation was needed: both surfaces are Node built-ins (`node:child_process`, `node:crypto`, `node:fs`, `node:test`) plus in-repo code; Context7/searxng were not consulted because there is no external library API question in scope.

### Tertiary (LOW confidence)

None.

## Metadata

**Confidence breakdown:**

- Standard stack: HIGH — Node/git versions probed; all imports and helpers read verbatim; zero new packages.
- Architecture: HIGH — current gate flow and webhook delivery flow traced line-by-line; email twin chain/lease and seal instruments read verbatim.
- Pitfalls: HIGH — placement constraints, git untracked behavior, pre-existing test failure, and red-test hazards verified by probes/runs this session; remaining design choices are explicitly logged as assumptions/open questions.

**Research date:** 2026-12-18
**Valid until:** 30 days (stable in-repo surfaces; re-verify line numbers after any commit touching `server.js`, `scripts/qualify/*`, or the test suites).
