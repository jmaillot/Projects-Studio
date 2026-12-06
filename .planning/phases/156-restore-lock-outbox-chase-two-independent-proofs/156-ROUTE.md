# 156-ROUTE.md — Predeclared diagnosis budget, independent routes, owner decisions

Phase 156 Plan 02 (diagnosis wave). Protocol cited verbatim (P8):
`.planning/milestones/v3.23-phases/154-evidence-intake-proof-protocol/evidence/PROTOCOL.md`
This file is the **predeclaration** required by P6: conditions, discriminator and
session-cycle boundaries were fixed here BEFORE any diagnosis launch. Historical
coordinates: [156-HISTORICAL.md](156-HISTORICAL.md). Ledger: `evidence/attempts.jsonl`
(append-only; intents before launches, first raw outcomes before interpretation, P5).

## Predeclared budget (D-04 — mirror Phase 155 caps)

Two shared loaded cycles with normal runner settings and **no selectors**, then bounded
isolated expansion per still-open boundary:

- **Cycle 1 loaded attempt (ordinary runner):** `npm test`
  (= `node --test --test-concurrency=2 --test-timeout=120000 test/*.test.mjs`).
  Ordinary full-suite shape — **no qualification credit** (P5: diagnosis budget only).
- **Cycle 2 loaded attempt (overlapping two-file subset):**
  `node --test --test-concurrency=2 --test-timeout=120000 test/restore-overwrite.test.mjs test/restore-instance.test.mjs`
- Each cycle begins with its loaded attempt; evidence is retained before isolated expansion.
  Loaded attempts are uninstrumented (passive sidecar only) — attribution per boundary via
  exact named-case TAP outcome; worker overlap is recorded from concurrent fixture
  observations, or labelled unproved.
- **Isolated expansion:** up to **15 fresh exact-name invocations per still-open boundary
  per cycle**, alternating FLK-04 then FLK-05, each traced with the hashed opt-in
  reader-preload (both statement planes) + read-only sidecar at the calibrated settings.
- **Stop rule per branch (earlier-of):** supported mechanism · disproved discriminator ·
  the earlier of **30 isolated launches** (total across both cycles) and **2 completed cycles**. No further active slots are consumed on a stopped boundary, even if its case
  runs incidentally inside a shared loaded attempt (incidental rows carry
  `slotConsumed: false`).
- **Ledger discipline:** intent logged before every launch; first raw outcome logged
  before interpretation (P5 fields); an interrupted intent counts as spent and is never
  rerun; the calibrated termination horizon is reused (fixture deletion / process exit
  grace / assertion-read+1s / hard deadline); complete / matching-red / clean / anomalous /
  unknown / unrun counts are recorded separately and only covered (fully joined) rows
  support zero-leakage / zero-missing claims.
- **D-18 FLK-03 spillover:** a matching `EADDRINUSE 127.0.0.1:35055` red observed during
  these loaded replays is recorded as a sanitized, dated, append-only entry in
  [FLK-03.md](../../milestones/v3.23-phases/154-evidence-intake-proof-protocol/evidence/FLK-03.md)
  only — no discriminator, no reclassification, no additional runs for that chase;
  Phase 155's keep-open route owns FLK-03.
- **D-19:** SQLite-only diagnosis (both historical reds occurred there).

## Discriminators and route semantics (D-10/D-11)

Route states (frozen): `fix` · `owner-review` · `exception` · `keep-open`.

- **FLK-04 dimensions:** late release / leaked lock / wrong identity (distinct) /
  visibility-indeterminate. A **supported mechanism** = a captured red whose joined
  statement planes name exactly one of: release committed after the actual `:882` read
  (`late`), no release CAS through in-process completion (`leak`), or a different holder
  generation at the read (`distinct`).
- **FLK-05 dimensions:** lag / failed enqueue / disabled gate / wrong identity /
  competing consumer (D-05/D-20 gate + delivery-pass inputs). A **supported mechanism** =
  a captured red whose joined planes name exactly one cause, e.g. matching claims
  committed only after the actual `:1002` read (`lag`, including the done-poll-precedes-
  enqueue-completion shape), inserts failed/missing (`failed-enqueue`), gate closed at
  boot (`disabled-gate`), foreign run/dedup identity (`wrong-identity`), or positively
  identified removal before the read (`competing-consumer`).
- **Fix route bar (P1):** fresh natural red at the exact named case on the frozen
  unfixed baseline + independent causal attribution (named mechanism from real joined
  statement-plane evidence, never synthetic fault injection) + one pinned cause class
  with confidence. Absent a named mechanism, or with inconclusive attribution:
  **`owner-review`, not `fix`** — immediately, without spending further slots on that
  boundary before the owner checkpoint.
- A `fix` route freezes its matched fail-first recipe (exact argv, anchor, trigger,
  fixture bytes, load, assertion/stage, diagnostic hashes; differences allowed on green:
  the opt-in observer only — zero shipped-byte diffs). A red fires the batch; a green is
  never read as proof by itself.

## Routes (terminal — diagnosis wave complete, 2026-12-06)

Filled per `evidence/attempts.jsonl` route rows; both boundaries reached their stop under
the predeclared earlier-of horizon (2 completed cycles).

- **FLK-05: `fix`** — supported mechanism (P1/P7 bar met).
  - Fresh natural red at the exact named case: isolated attempt
    `diag-c1-FLK-05-iso-26-2649779` — `:1003 claims.length 0 !== 2` on the unmodified
    anchor-equivalent baseline (`91f0fc8f…`, frozen test/helper bytes re-attested).
  - Named cause class: **`product-bug`** — `done-poll-precedes-enqueue-completion`
    (confidence **high**). Joined statement planes: the terminal `done` CAS (wall
    1796580924799) and the actual `:1002` read (wall 1796580924800, saw **0/2** claims)
    both precede every per-recipient enqueue insert (walls 1796580924800/1796580924800)
    — the done poll resolves before the enqueue loop finishes. Matches the Wave-1
    refused-attempt hypothesis, now confirmed with own fail-first evidence (P5 credit
    never assumed; this is the diagnosis wave's own red).
  - Frozen matched fail-first recipe: see the `frozenRecipe` field of the route row
    (exact argv `node --test --test-concurrency=2 --test-timeout=120000
    --test-reporter=tap --test-name-pattern=^89-05 overwrite route outbox gate:…`,
    anchor `91f0fc8f…`, trigger overwrite, frozen fixture bytes, isolated fresh load,
    assertion stage `:1003`, observer = preload sha256 + read-only sidecar 40 ms;
    differences allowed on green: the opt-in observer only — zero shipped-byte diffs).
  - Coverage: 13 isolated attempts (12 clean / 1 matching-red, all covered);
    17 unrun; 2 loaded replays uninstrumented (`unknown` attribution — never counted).
- **FLK-04: `owner-review`** — inconclusive attribution is owner-review, not `fix` (D-10).
  - 30/30 isolated attempts exhausted across 2 cycles; **every covered attempt classified
    `clean-release`** — the release CAS lands before the actual `:882` read. Zero fresh
    natural reds, zero named mechanism: the historical red (Phase 150 full-suite,
    SHA not recorded in cited archive) never reproduced under any attempted load shape.
  - Standing static note retained: the same-actor release CAS matches only `claimed_by`,
    not generation (server.js:6880–6899) — a documented risk, never observed misbehaving
    in this wave either.
  - Zero-leakage claim (covered rows only): 30 covered boots, 0 with a leaked/late/
    other-generation lock — but per P4/P2 a green series is never a disproof; the
    historical red remains unresolved.
  - Owner decision: task 156-02-02 (checkpoint) — `keep-open`, `accept-exception`, or
    `provide-historical-trace` per [PROTOCOL.md](../../milestones/v3.23-phases/154-evidence-intake-proof-protocol/evidence/PROTOCOL.md) P7.
  - Wave-1 uninstrumented full-suite cycle-1 loaded replay initially parsed `anomalous`
    (spec-reporter vs TAP format) — corrected append-only via `reparse-loaded`
    (classified rows, sha-verified): the run was green 3384/3351/0/33.

Both shared loaded replays were green (cycle 1: 3384 tests / 3351 pass / 0 fail /
33 skipped — matching the Phase-153 ordinary-gate shape; cycle 2 two-file run clean).
No `:35055` FLK-03 spillover occurred; FLK-03.md untouched.

## Owner decisions (task 156-02-02 — @jmaillot only)

Per stopped `owner-review` branch, one dated decision recorded here AND as a `decision`
row in `evidence/attempts.jsonl` (via `driver.mjs decide --boundary ...`). If both
branches stop for review at the same stop, ONE joint checkpoint presents both.
Accept-exception is valid only with: the discriminator applied to the red conditions,
resolved provenance, a bounded attempt log, adequate coverage for the negative or
reproduction result, explicit owner acceptance and a reopening trigger. Keep-open and an
invalid exception remain **not fixed** with zero proof credit and never block the other
branch from its supported fix. No new slots are granted at the checkpoint.

**Reopening trigger (either branch):** a verifiable original trace (raw red log with
originating SHA/ref, exact assertion, case/stage identity — validated independently
against the archive) or a fresh traced same-signature red at anchor-equivalent bytes
(`:882` for FLK-04, `:1003 claims.length 0 !== 2` for FLK-05). On such evidence the
branch reopens with its original budget rules; prior indeterminates are never rewritten.

### Recorded — FLK-04, 2026-12-06 (@jmaillot)

- **Decision 1 — `provide-historical-trace`** (checkpoint response): the owner located the
  original Phase-150 red log. Retained at
  [evidence/150-full-suite.log](evidence/150-full-suite.log), sha256
  `f88368d6f3e138e022549c18e0d018478801155dceddeb2528cc4f712bf002ae`.
- **Independent validation** (156-02 task 02 rules; findings appended to
  [156-HISTORICAL.md](156-HISTORICAL.md) without rewriting prior indeterminates):
  case identity `:867:1` — **exact match**; assertion `:882:12` "the lock released"
  (claimed_by `'49136560-323f-4acc-b206-37422c90f734'` vs `null`, strictEqual) — **exact
  match**; run shape and totals 3383/3350/1/32 — **match the archived first-run red**.
  Originating SHA: **still not recorded** — the log carries no commit SHA; verifiable
  provenance = package version 3.21.5 (log header) + mtime 2026-12-05 21:40 + corroborated
  git window `cad92698..89d66604` (contains `fd73aee2`, `8faaddd8`). The strict
  pinning-SHA element of the reopening trigger is therefore unmet on the trace alone —
  recorded honestly, never invented.
- **Owner ruling:** the branch **re-opens under its original budget rules** (P6/P7) — a
  fresh bounded diagnosis budget per this file's predeclaration (2 session-cycles, ≤30
  isolated exact-name launches, alternating, traced), routed to the next wave (Plan 03 /
  Wave 3 entry); the frozen driver grants no new slots mid-plan, so the reopened budget
  executes in the subsequent session-cycle. Prior indeterminates (30/30 clean attempts,
  zero fresh reds at the anchor) are never rewritten — the reopen targets the historical
  red's unresolved provenance, not a relabeling of those attempts.
- **Ledger terminal within this plan — `keep-open`** (decision row 2, append-only; the
  driver's truthful-decision audit requires a terminal kind and this plan's frozen
  vocabulary has no "reopened" route state): FLK-04 remains **not fixed**, zero proof
  credit, cause class still undeclared (P7 closure happens only after the reopened budget
  produces a named mechanism or a qualified negative). Reopening evidence on record: the
  validated historical trace above (identity-complete, SHA-incomplete) and the owner's
  dated reopen ruling; advancement within the reopened budget per the trigger rules
  above. This keep-open returns `ROUTE_BLOCKED` for its own `--require-route` check only
  and never blocks FLK-05's supported fix.

FLK-05 needed no owner decision (terminal `fix` route, P1/P7 bar met by its own evidence).
