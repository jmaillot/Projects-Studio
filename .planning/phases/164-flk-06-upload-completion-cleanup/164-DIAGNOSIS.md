# 164-DIAGNOSIS.md — FLK-06 upload 413 leftover lifecycle diagnosis

```
Sealed diagnosis note (164-03 Task 3, D-07/D-11, 163-01 pattern).
This note GATES plans 164-04, 164-05 and 164-06: no product-byte edit for
FLK-06 may land while this note exists in its sealed form — the seal
(manifest line 1, evidence/164-EVIDENCE-MANIFEST.jsonl) carries the sha256
of these exact bytes; any later edit invalidates the seal and must be an
append-only amendment (new seal row pinning the amended bytes), never an
in-place rewrite.
Written on diagnosis-side files ONLY; zero product bytes touched
(`git diff --name-only -- server.js test/upload.test.mjs` is empty at seal
time, re-checked by `audit diagnosis`).
```

## GATE status: the fix plans are gated until this seal exists — the seal NOW exists

**This note is the GATE over plans 164-04, 164-05 and 164-06.** Per D-07 (strict
fail-first gating), the qualifying red — fresh traced, identity-complete, at the
archived observation boundary, on anchor-equivalent bytes per the sealed
160-CONTRACTS §FLK-06 — must be captured BEFORE any `uploadBinary` change lands.
That red exists (slots 15–19, model-labelled; see below) and the D-09
local-vs-CI mechanism is established from a real, identically instrumented CI
run (run 48085944186). **Plans 164-04, 164-05 and 164-06 are authorized to
proceed against this sealed evidence only**; every correction is judged by
`--require-fix-contract-order` (writer-close ≤ unlink-complete ≤ reject-emitted
≤ response-written) on the corrected bytes.

## SECTION: signature — historical signature match

Provenance-only offline match (driver `match historical`, `slotConsumed:false`,
basis offline-parse, never qualifying proof per P4/P7):

| Coordinate | Value |
|---|---|
| Assertion site | `test/upload.test.mjs:53:12` — immediate `files/` readdir asserting `deepStrictEqual []` (ERR_ASSERTION) |
| Leftover artifact | one uuid-shaped (36-char, 8-4-4-4-12) file — digests only, never the raw id |
| Effective limit | **1 MiB** (2 MiB body vs `MAX_UPLOAD_MB=1`) — the archived named case |
| Stages proven passed | server boot; login 200; raw 2 MiB upload fetch resolved; status-413 assertion; response JSON parse; `code`/`message` equality (`uploadTooLarge` / `Upload too large`) |
| Stage never reached | `/api/health` probe (same child) — not reached, not failed, not green |
| Stage bounds (three-way ambiguity) | (1) pending unlink at the read (fire-and-forget `fs.unlink` still in flight); (2) unlink failure (callback delivered an error); (3) unlink-callback-complete-before-the-read-with-the-file-still-present (writer/stream-open ordering) |
| `rejectingLayer` | archived assertion site only — the cited archive carries no server-side construction site |
| `responseEmission` | not recorded in cited archive |

The three undecidable stage bounds are exactly what the joined server-side
chronology below resolves.

## Fail-first campaign record (slots consumed / cap 30)

One predeclared budget-declaration row (owner decision 2026-12-07,
`.planning/STATE.md:79`; cap shape mirrored from 156-ROUTE.md:149-152 —
2 session-cycles, ≤30 isolated exact-name launches; the sealed contract's
legacy 31-slot budget closed at budget-exhaustion and DEC-157-02-FLK-06
reopened no slots — both facts carried on the declaration row, never assumed).

| Shape | Caps (predeclared) | Consumed slots | slotConsumed | Authorization | Outcome |
|---|---|---|---|---|---|
| 164-01 minimal-drain tracer | 1 | 1 | true | owner decision 2026-12-07 (`.planning/STATE.md:79`) | `pending-cleanup` 1/1 |
| 164-02 minimal-drain | 7 | 7 (slots 2–8) | true | same | `pending-cleanup` 7/7; honest observation: barely-over-cap single write → artifact ABSENT at both boundaries |
| 164-02 named-case | 3 | 3 (slots 9–11) | true | same | `clean-ordered` 3/3 — **honest negative**: the local margin holds at the archived parameters; the divergence mechanism is a margin, not an ordering-independent property |
| 164-02 abort (abandoned client) | 3 | 3 (slots 12–14) | true | same | `right-censored` 3/3: fire-and-forget cleanup observed (unlink-complete + redundant ENOENT on the req-error path), settlement recorded (no hang), `/api/health` survived 3/3; boundary stamps right-censored with explicit `identityCensored` basis |
| 164-02 injected-latency (model) | 5 | 5 (slots 15–19) | true | same | `pending-cleanup` 5/5 with **5/5 client-read reds at HEAD** (413 + artifact present at the client-observed boundary) — the fresh red D-07 requires, under a clearly labelled CI-runner MODEL |
| 164-02 writer-open (model) | 3 | 3 (slots 20–22) | true | same | `writer-open` 3/3: artifact ABSENT at the reject instant, **PERMANENT SURVIVOR** at the client-observed boundary — the class the current code cannot see |
| 164-03 ci (D-09 diagnosis run) | 1 | 1 (slot 23) | true | same + checkpoint outcome 2026-12-08 (option A, gate blocking) | `clean-ordered` at the archived named-case parameters on a real GitHub Actions runner — observed-CI provenance, full chronology joined |

- **Refusals / negatives:** the named-case 3/3 honest negative is recorded as
  measured, never retried; zero rig-failure rows in the sealed ledger (the two
  Task-3 bring-up iterations of 164-02 were pre-seal scratch resets — nothing
  sealed, no retries of any sealed slot, per the 164-01 precedent).
- **Baseline integrity (T-164-01):** every launch asserted `git status
  --porcelain` empty on `server.js` / `test/upload.test.mjs`, hash equality
  with `pins.json` (driver-written from a clean tree), and byte-identity of the
  `uploadBinary` region with sealed candidate `7a6eb2a4…` (region sha256
  `b6772873…`), verified before AND after every run — including the CI run.
- **Totals:** **29 of 30 diagnosis slots** predeclared-consumed when plan
  164-04's six contrast launches land (23 consumed at this note's sealing +
  6 declared for 164-04 = 29, closing with 1 unspent; 23/30 at seal time,
  checked by `audit budget --expect-consumed 23`).

### Harness-fault disclosure (honest record, never papered over)

- 164-02 Task 3 bring-up rounds 1–2 (11 launch rows + 1 rig-failure row in the
  UNCOMMITTED scratch ledger) used a callback-only delay that mis-modelled both
  shapes (artifact deleted instantly / never re-created). Per the 164-01
  pre-seal-reset precedent the scratch rows were reset to the sealed boundary
  and the shapes re-captured clean after the model was corrected to defer the
  ENTIRE fs call (syscall included). The sealed ledger has zero failed rows.
- `audit capture` field bars were scoped to campaign rows (explicit `shape`
  field) so the append-only 164-01 legacy slot-1 row (predating the fields)
  stays under its own `audit trace`/`audit budget` bars — scoping printed,
  never silent.

## Observed evidence join (identity-complete rows, D-09)

All campaign rows carry the sealed identity fields (`originatingSha` = pinned
HEAD, ref = `server.js uploadBinary seam (sealed candidate 7a6eb2a4,
D-08 anchor-equivalent)`, stage = `upload-binary-seam`, attempt id, effective
limit 1 MiB, both boundary stamps). The CI run row (slot 23) additionally
carries the run identity: run 48085944186, attempt 1, job `flk06-diagnosis`,
sha `6beeb57c`, ref `diagnosis/164-flk06-ci`, event `workflow_dispatch`,
runner `GitHub Actions / ubuntu26-20261129.15.1`, Node v24.22.3.

## SECTION: chronology — per-class chronology at both boundaries

Boundary discipline: **each class is observed at ONE stated boundary and the
two boundaries are never mixed.** `rejectInstantReading` = server-observed
artifact state AT the reject seam (preload readdir at `writeHead(413)`;
`clientReadReading` = client-observed artifact state read by the driver after
the response (or at settlement on abort). `rejectingLayer` /
`responseEmission` coordinates are stamped per row and cited in the
four-class table below.

| Class | Chronology (stage order, margins in µs from the rows) | Reject-instant boundary | Client-read boundary |
|---|---|---|---|
| `clean-ordered` | writer-open → overflow-detect (byteCount) → writer-destroy-issued → unlink-issued → unlink-complete (errCode null) → writer-error (ERR_STREAM_DESTROYED) → writer-close → reject-emitted → response-written; unlink-complete lands BEFORE reject (local slots 9–11 margin ≈ 0.9–1.2 ms; CI slot 23 margin ≈ 0.79 ms) | artifact ABSENT (CI slot 23: present=false, count=0; local slot 10 recorded present=true at the seam sample — a readdir-plane artifact noted honestly on its row, not a chronology contradiction) | artifact ABSENT (3/3 local, 1/1 CI) |
| `pending-cleanup` | writer-open → overflow-detect → writer-destroy-issued → unlink-issued → reject-emitted → response-written → unlink-complete (errCode null) → writer-close; the reject fires while the fire-and-forget unlink is still in flight | injected-latency 5/5 artifact PRESENT at the reject seam; minimal-drain 6/7 ABSENT (single write barely over cap → no pre-cap bytes to delete) | injected-latency 5/5 artifact PRESENT — **the client-read red** (413 + survivor); minimal-drain 0/7 ABSENT at the client read |
| `failed-cleanup` | unlink-issued → unlink-complete with a non-null errCode (e.g. EBUSY) — cleanup delivered an error; the 413 fires regardless (D-03 keeps the keyed semantics) | not yet observed at either boundary in this campaign (the class exists structurally at `server.js:14913` fire-and-forget `fs.unlink`'s swallowed callback; the contrast launches of 164-04 will exercise the ordered variant) | not yet observed |
| `writer-open` | unlink-issued → unlink-complete (errCode null or ENOENT on the re-created path) → reject-emitted → response-written → **writer-open** → writer-close — the unlink runs FIRST and an open writer re-creates the artifact afterward | writer-open model 3/3 artifact ABSENT at the reject instant | writer-open model 3/3 artifact PRESENT — **PERMANENT SURVIVOR** (present=true, count=1, client-observed readdir after 30 ms settle) |
| `right-censored` (abort) | raw socket: headers + partial body crossing the cap → socket destroyed; req-error path issues fire-and-forget cleanup (unlink-complete + redundant ENOENT observed); no keyed 413 exists | no 413 → the reject instant NEVER EXISTED; the reading carries the explicit `identityCensored` basis — never borrowed | artifact ABSENT (0/3 survivors), `/api/health` survived 3/3 (liveness) |

## SECTION: four-class — the frozen-vocabulary discrimination

Frozen vocabulary (byte-identical to the 164 rig's classifier, never
rewritten): `clean-ordered / pending-cleanup / failed-cleanup / writer-open`
plus `right-censored` as the honest censoring shape. Each row's SC1
discriminator coordinates:

| Class | Rejecting layer | Response emission | Discriminator at the join |
|---|---|---|---|
| `clean-ordered` | `uploadBinary server.js:14901 httpError(413,'Upload too large','uploadTooLarge')` — the construction site of the keyed 413 (caller-side dispatcher mapping e.g. `server.js:12032` is a different seam) | `http.ServerResponse.prototype.end` via the fail() caller mapping — reject-emitted stamped at `writeHead(413)`, response-written at `end()` of the same response object | unlink-complete BEFORE reject-emitted; artifact absent at both boundaries |
| `pending-cleanup` | same construction site | same emission | unlink-issued BEFORE reject-emitted, unlink-complete AFTER it — cleanup in flight at the reject; artifact presence at one/both boundaries is the class signature |
| `failed-cleanup` | same construction site | same emission | unlink-complete with non-null errCode before reject — the D-03 loud-log requirement makes the failure visible, the 413 semantics never change |
| `writer-open` | same construction site | same emission | unlink-complete BEFORE writer-open in the chronology — the open writer re-creates the artifact after cleanup; permanent survivor invisible to the current code |
| `right-censored` | no 413 constructed — the fire-and-forget cleanup was issued by the req-error path (`server.js:14912-14916`: `out.destroy()` + `fs.unlink(dest, () => {})`) | no response written — client socket destroyed mid-body; `writeHead`/`end` never reached the seam | boundary stamps absent WITH the explicit censoring basis; settlement + liveness are the row's payload |

## SECTION: mechanism — the local-vs-CI divergence mechanism

**Mechanism verdict: ordering-sufficient**

1. **The local margin is sub-millisecond and the CI margin exceeds the
   assertion's tolerance when fs latency stretches.** The observed rows:
   locally, unlink-complete lands ~0.9–1.2 ms before the reject at the
   archived named-case parameters (3/3 clean-ordered — the honest negative).
   On the real CI runner (run 48085944186, identically instrumented, same
   stage vocabulary, same effective limit 1 MiB), unlink-issued lands only
   ~163 µs before reject-emitted and unlink-complete only ~786 µs before the
   reject — the cleanup tail sits INSIDE the reject-to-client-read window's
   neighbourhood. Any runner fs-latency stretch (suite load, cold page cache,
   overlay fs) pushes unlink-complete past the reject AND past the client's
   immediate `files/` read — precisely the historical signature's bound (1),
   *pending unlink at the read*.
2. **The 5 ms injection is a MODEL.** Every injected-latency row carries
   `model:true`, `modelName:'unlink-callback-delay-5ms'` and the provenance
   string `model-of-ci-runner — never an observed CI measurement`; the audit
   refuses a model row without that negation (T-164-04). The model reproduced
   the client-read red 5/5 at HEAD — it demonstrates the CLASS, and the
   observed CI chronology (point 1) is the evidence that CI's real margin
   lives in the same window.
3. **The observed CI chronology is the evidence (D-09).** It was captured on a
   real GitHub Actions runner with the SAME preload, the SAME integrity gates
   and the SAME stage vocabulary — a difference in the chronology IS the
   mechanism, and no stage appeared that the local rows never produce, no
   artifact survived after close AND unlink completion, and no class outside
   the frozen four arose. The CI chronology slots entirely into the ordering
   model.
4. **Why the ordered contract collapses the classes (D-10).** Under
   close → unlink-complete → reject-emitted → response-written ordering inside
   `uploadBinary`: `pending-cleanup` becomes impossible at the reject seam
   (the 413 fires only AFTER unlink completes — rejection and artifact-absence
   become ordered, observable facts, D-01/D-02); `failed-cleanup` becomes loud
   but semantically identical (D-03: logged, same keyed 413); `writer-open`
   becomes impossible (the writer can never be open when cleanup runs, D-02)
   and the abort path adopts the same ordering on every early-termination
   path (D-04). The historical red's three undecidable stage bounds all
   collapse into ONE deterministic chronology the tests can assert on.

## SECTION: non-borrowing — what this note does NOT claim

- **UPL-01's disposition is sealed history and is NOT proof here.** The 159
  ledger's UPL-01 record is never cited as evidence for this diagnosis; SC3
  forbids borrowing it. The mechanism above rests ONLY on this lane's
  campaign rows (slots 1–23) and the observed-CI chronology.
- **FLK-03's campaign is unrelated.** No FLK-03 (upload divergence, requirement
  FLAKE-03's sibling lane) row, budget or conclusion is mixed into this
  ledger or this note; zero evidence conflation (the ledger carries zero
  157- or FLK-05-prefixed session/slot ids).
- The archived 157 signature row is **provenance-only**
  (`qualifying:false`, `slotConsumed:false`, basis offline-parse) — it joined
  this campaign by stage identity + effective limit, never as a slot, never
  as proof.

## SECTION: leak — the permanent-disk-leak consequence

**The `writer-open` class leaks PERMANENTLY.** When the unlink completes
before an open writer re-creates the artifact (model slots 20–22: 3/3), the
surviving `files/<uid>` file is never revisited by any code path: the current
implementation's cleanup is one fire-and-forget `fs.unlink` at the reject —
there is no sweep, no boot-time scan, no retry. The orphan persists on disk
for the life of the DATA_DIR: permanent disk leak, growing with every
occurrence of the race.

**Scope discipline: the fix is the creation path, NOT a sweep.** Per the
sealed phase boundary, plan 164-04 corrects the ordering inside `uploadBinary`
(the creation path — the artifact can then never survive) and adds NO sweep,
no janitor, no background deletion. A sweep would mask the class instead of
closing it and would expand product scope beyond the sealed allowlist
(`server.js` upload/stream path + `test/upload.test.mjs`).

## SECTION: budget — budget consumed

- **Diagnosis slots: 23 consumed of cap 30 at seal time** (slots 1–23: the
  164-01 tracer, the 21 sealed 164-02 campaign launches, the one 164-03
  observed-CI diagnosis run). The predeclared table closes at 29 of 30 when
  plan 164-04's six contrast launches land — one slot unspent, never extended
  mid-plan (D-07; cap shape from 156-ROUTE.md:149-152).
- **Session-cycles: 1 of 2** (one session row in the ledger).
- **Proof slots are SEPARATE and untouched.** The 20/20 proof budget lives in
  its own ledger and counter (P5/P6, D-08); zero proof rows exist in this
  diagnosis ledger, zero proof slots were consumed by this campaign, and the
  CI diagnosis run is NOT a proof slot (`audit diagnosis --budget-check`
  refuses any proof row in this ledger — SC3/D-08 conflation bar).

## Amendments

None yet. Any later change to this note is an append-only amendment sealed by
a new manifest seal row (depth ≥ 2); the `audit diagnosis` gate reads the
LATEST seal against the current bytes.

---

*Phase: 164-FLK-06 Upload Completion & Cleanup · Plan: 164-03 Task 3 · Sealed: 2026-12-08*
