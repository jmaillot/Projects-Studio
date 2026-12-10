# Phase 164: FLK-06 Upload Completion & Cleanup - Research

**Researched:** 2026-12-08
**Domain:** Raw-body upload stream-to-disk lifecycle (writer close / unlink / response ordering), fail-first flake evidence, sealed-lane qualification
**Confidence:** HIGH — every product-side claim below was read verbatim from `server.js` this session, and every lifecycle claim was reproduced experimentally against a verbatim copy of `uploadBinary` (diagnosis-side probe harnesses under `/tmp/opencode/`, product bytes untouched)

## Summary

The flake is not "a slow CI filesystem". It is an **ordering defect with a measured margin**. `uploadBinary` issues `out.destroy()` and a fire-and-forget `fs.unlink(dest, () => {})` at overflow-detection time, but it rejects only on the later `req` `'end'` event — and it never awaits either the writer's close or the unlink. The 413 therefore leaves the function while cleanup is still in flight, and the caller-visible contract ("413 received AND artifact already absent", asserted at `test/upload.test.mjs:53`) holds **only while the filesystem finishes the unlink inside the residual drain window**. Locally that window is large enough (0 reds in 180 product-level attempts this session); the archived CI red failed exactly this assertion with one leftover file (`157-HISTORICAL.md §6`).

Four distinguishable lifecycle classes are all reproducible at HEAD bytes, and each one is closed by the same ordering contract:

1. **pending-cleanup** — artifact present at the moment of rejection while the unlink is still queued: **291/400** (73%) in a minimal-drain overflow, and **30/30** on a mid-upload client abort.
2. **failed-cleanup** — unlink errors are swallowed by `fs.unlink(dest, () => {})`; no signal exists anywhere (log, response, evidence). SC1 requires this class be discriminated.
3. **writer-open** — when the unlink lands before the `WriteStream`'s pending `fs.open` completes, the unlink ENOENTs and the open then **creates the file**: **20/20 permanent survivors** with a 5 ms open delay, while the artifact was *absent* at rejection (`presentAtReject 0/20`) and every response was a correct keyed 413. This is a disk leak invisible to the current test.
4. **client-disconnect** — both disconnect shapes (RST and graceful FIN) emit `data/aborted/error/close` and settle with `ECONNRESET`; cleanup is issued fire-and-forget, exactly like overflow (no hang — a plausible assumption that this session **refuted**).

A candidate ordering (`writer close → unlink → resolve/reject`, draining preserved for WR-05) was implemented against the same harness and produced **0 survivors in every shape**, including with both `fs.open` and `fs.unlink` delayed 5 ms, while an ordinary successful upload still resolved with the exact byte count and an intact file.

**Primary recommendation:** Change only `uploadBinary`'s internals in `server.js:14888-14918`: keep the mid-stream stop-write + drain (WR-05 is load-bearing for the 413 actually reaching the client), replace both fire-and-forget `out.destroy(); fs.unlink(dest, () => {})` pairs with one shared early-termination funnel that awaits `writer 'close'` then awaits a callback-form `fs.unlink` (loud on any non-ENOENT error) and only then settles the promise with the pre-built `uploadTooLarge` `httpError`. Add a `req` `'close'` guard so an abandoned request cannot outlive its promise. Add **no** new error code (the allowlist forbids it — §Pitfalls 6). Put all per-caller tests inside `test/upload.test.mjs` (the sealed allowlist's only test path), and build the chronology rig under `.planning/phases/164-flk-06-upload-completion-cleanup/diagnostics/` as a 163-style preload + join + slot ledger.

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions

- **D-01:** `uploadBinary` remains the single owner of the partial-file lifetime; the 413 rejection fires only AFTER the unlink completes — rejection and artifact-absence become ordered, observable facts. Callers stay untouched. — **Reversibility:** costly — the ordering contract is the evidence join; changing who owns the rejection-vs-cleanup sequencing after fail-first evidence is captured would invalidate the chronology fields the sealed contract judges against.
- **D-02:** Ordering enforced inside `uploadBinary`: writer close → unlink → resolve/reject. The 413 reaches the caller only once the artifact is provably gone; the writer can never be open when cleanup runs.
- **D-03:** Unlink failure (EBUSY, Windows file-lock, CI fs quirk) is logged loudly but the 413 still rejects with the same keyed error (`uploadTooLarge`) — response semantics never change; the failure is visible in logs and capture evidence. Never silently swallowed: SC1 requires failed-cleanup to be discriminated.
- **D-04:** The close→unlink→reject ordering applies to EVERY early-termination path: mid-stream overflow, `req` 'error', and client disconnect (abandoned early). No partial-file survivor path remains.
- **D-05:** New lightweight upload capture rig around `uploadBinary` — a chronology trace scoped to the upload seam (163-style capture adapter discipline, new and small). Not the 156 harness extension, not throwaway instrumentation. Diagnosis-side only, outside product bytes.
- **D-06:** The rig records a full chronology trace per upload attempt: overflow detected (byte count), writer destroy issued/completed, unlink issued/completed, rejection fired — each with monotonic timestamps and stage identity, matching the sealed contract's chronology-identity requirement (stage identity, CI/server chronology fields, originating SHA/ref).
- **D-07:** Strict fail-first gating (163-CONTEXT D-08 pattern): the historical signature captured as evidence (raw logs, stage-identified) PLUS a fresh reproduced red at HEAD under the sealed qualification — BEFORE any `uploadBinary` change lands. Diagnosis note gates the fix.
- **D-08:** Diagnosis and 20/20 proof slots run on SQLite locally — 156/163 precedent, engine-neutral seam. No CI proof slots; the CI divergence is handled by mechanism documentation (D-09/D-10), not CI runs.
- **D-09:** The divergence mechanism is established from observed facts: the capture rig is instrumented identically on local AND one real CI run (diagnosis phase only, not proof slots) to observe the actual chronology difference in the environment where it diverged.
- **D-10:** The ordered close→unlink→reject contract itself IS the correction — once cleanup ordering is deterministic and observable, the divergence classes (pending-cleanup vs failed-cleanup vs writer-open) collapse; the diagnosis document shows why. No environment-specific correction unless instrumented diagnosis proves ordering alone doesn't cover the divergence.
- **D-11:** The mechanism documentation lives in a dedicated `164-DIAGNOSIS.md` in the phase dir (163 precedent): signature match, chronology capture, mechanism narrative, and an explicit statement of why UPL-01's disposition is not borrowed as proof. This is the diagnosis note that gates the fix.
- **D-12:** All three `uploadBinary` call sites adopt the ordered contract for free by changing `uploadBinary`'s internals — no per-caller edits, uniform semantics; each caller's existing 413 mapping keeps working (e.g. backup route's `uploadTooLarge` mapping at `server.js:12032`).
- **D-13:** Proof coverage is per-caller: each call site gets at least one ordered-cleanup test in `test/upload.test.mjs` (or its own test file) — overflow → 413 received AND artifact provably absent after rejection, per caller cap.

### the agent's Discretion

- Exact capture-schema field names and rig layout for the upload chronology trace (D-05/D-06), as long as the sealed identity fields are present.
- Internal sequencing implementation inside `uploadBinary` (promise chaining vs event gates), as long as close→unlink→reject holds on every early-termination path and unlink failure is loud (D-02/D-03/D-04).
- How the CI diagnosis run is authorized and executed within the diagnosis budget, without consuming proof slots (D-09).
- Test file organization for per-caller coverage (D-13).

### Deferred Ideas (OUT OF SCOPE)

None — discussion stayed within phase scope. UPL-01's disposition remains sealed history only (SC3 forbids borrowing it as proof); no evidence conflation.
</user_constraints>

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|------------------|
| FLAKE-03 | FLK-06 (upload 413 same-SHA divergence) is fixed root-cause — the local-vs-CI divergence mechanism is captured and corrected (pending-cleanup vs failed-cleanup vs writer ordering distinguished), with fail-first evidence and 20/20 proof | The four lifecycle classes are reproduced and quantified below (§Summary, §Code Examples). Fail-first red is obtainable at HEAD with zero product edits: 73% minimal-drain reject-time leftovers, 30/30 on abort, 20/20 permanent survivors under open latency, and 30/30 client-observable reds under 5 ms unlink latency at the real test's own parameters. The ordering fix closes all of them (0 survivors in every shape) while a keyed 413 and WR-05 drain are preserved. Seam bytes are provably anchor-equivalent to the sealed candidate `7a6eb2a4` (§Baseline integrity), so the sealed qualification applies at HEAD without release-identity gymnastics. |
</phase_requirements>

## Architectural Responsibility Map

| Capability | Primary Tier | Secondary Tier | Rationale |
|------------|-------------|----------------|-----------|
| Partial-file lifetime ownership | API/Backend — `uploadBinary` (`server.js:14888`) | — | D-01 locks single ownership inside the seam; callers never see the file's lifecycle |
| Writer-close / unlink sequencing | API/Backend — `uploadBinary` event wiring | libuv fs threadpool (the async open/unlink it must order against) | The defect lives in the gap between the stream's close and the fs callback; only the seam can join them |
| 413 response emission | API/Backend — `handleUpload` → dispatcher catch (`server.js:15473-15477`) | — | The response is produced by the top-level catch from `err.status`; the seam controls only *when* the rejection is observable |
| WR-05 socket drain (413 actually received) | API/Backend — `uploadBinary` `if (overflow) return;` | — | Non-negotiable: answering before the body is drained costs the client the response (documented CI flake at `server.js:11971-11978`) |
| Per-caller 413 mapping | Route tier — backup (`:12032`), file (`handleUpload`), logo (`handleLogoUpload`) | — | Three call sites keep their own mapping; D-12 requires they stay untouched |
| Fail-first chronology capture | Diagnostics (phase dir, outside product bytes) | Server child (preload) + driver (client-side read) | D-05: a trace scoped to the seam, never shipped |
| Proof slots 20/20 + liveness | Test seam — `test/upload.test.mjs` (allowlisted) | node:test runner (`--test-name-pattern`) | P2 requires per-slot selector identity; verified working (§Validation Architecture) |

## Standard Stack

**No new packages. Zero installs. Package Legitimacy Audit: N/A (zero external packages).**

### Core (existing, verified this session)

| Component | Location | Purpose | Why it is the right seam |
|-----------|----------|---------|--------------------------|
| `uploadBinary(req, dest, cap = MAX_UPLOAD)` | `server.js:14888-14918` | Raw-body stream-to-disk with mid-stream cap | Sole owner of the partial file (D-01); byte-identical to the sealed candidate (§Baseline integrity) |
| `httpError(status, message, code)` | `server.js:6748-6753` | Builds the keyed rejection | Produces `err.status = 413`, which the dispatcher maps to the 413 body |
| Dispatcher catch | `server.js:15473-15478` | Emits the HTTP response from `err.status`/`err.code` | Proves the 413 is emitted at the moment the promise rejects — the ordering surface |
| `fs`, `path`, `http` node builtins | `server.js:52` (`import fs from 'node:fs'`, no other fs import) | Writer + unlink | `fs.promises` needs no import; a callback-form unlink keeps the rig's single patch seam |
| node:test harness | `test/helpers/server.mjs` (`startServer`, per-test `mkdtemp` DATA_DIR) | Boots a real `server.js` child with `MAX_UPLOAD_MB` / `BACKUP_UPLOAD_MB` overrides | Caps are env knobs (`server.js:362-367`) → overflow tests stay cheap |

### Alternatives Considered

| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| Await `'close'` on the WriteStream | `await fs.close(fd)` on the stream's fd | `fd` is private; `'close'` is the documented stream-level signal and fires even when destroy lands during a pending open (verified) |
| Callback-form `fs.unlink` inside a Promise | `fs.promises.unlink` | Both work; callback form keeps **one** patchable seam for the rig and avoids the `fs.promises` lazy-getter mutation hazard (§Pitfalls 5) |
| A new `cleanupFailed` error code | Same keyed `uploadTooLarge` | A new code requires `err.<code>` entries in **all five catalogues** and breaks the pinned catalogue-count test — outside the sealed allowlist (§Pitfalls 6) |
| Sequencing by promise chaining on events | Explicit `async` funnel + `done` latch | Either is fine (Discretion); a single latched funnel is what was empirically proven in this session |

## Package Legitimacy Audit

**No external packages are installed by this phase.** The diff is confined to `server.js`'s `uploadBinary` internals plus `test/upload.test.mjs`, using only `node:fs`, `node:path`, `node:http` and `node:test`. No `npm install`, no new dependency, no lockfile change — so the legitimacy gate has nothing to check and no `[SUS]`/`[SLOP]` disposition applies.

| Package | Registry | Age | Downloads | Source Repo | Verdict | Disposition |
|---------|----------|-----|-----------|-------------|---------|-------------|
| — none — | — | — | — | — | — | N/A (zero installs) |

**Packages removed due to [SLOP] verdict:** none
**Packages flagged as suspicious [SUS]:** none

## Baseline integrity — the sealed qualification applies at HEAD (verified)

This is the single most valuable precondition finding of this research. The sealed FLK-06 contract requires **anchor-equivalent bytes** and identity fields (originating SHA/ref). This session verified:

- `uploadBinary` body is **byte-identical** between the sealed candidate `7a6eb2a458c49b6a02018fb645d1b6a8ab9dd046` and HEAD `1bc49cfe` (coordinate refreshed at revision iteration 1; the earlier note cited the then-HEAD `6803f1f4`) — extracting the function from `git show 7a6eb2a4:server.js` and from the working tree and diffing the two regions produced no output. `[VERIFIED: git show 7a6eb2a4:server.js + diff of the extracted function, re-run at 1bc49cfe]`
- `test/upload.test.mjs` is **byte-identical**: the same blob `48cdb9846b491305f704497ee9d5005795f4de25` at both refs (`git rev-parse 7a6eb2a4:test/upload.test.mjs` == `git hash-object test/upload.test.mjs`), and `git diff --stat 7a6eb2a4 HEAD -- test/upload.test.mjs` is empty. `[VERIFIED: git, this session]`
- The three call-site lines are content-identical at both refs (only line numbers moved: backup `11868→12004`, file `14782→14927`, logo `14848→14993`; the 413 mapping `11896→12032`). `[VERIFIED: grep of both refs, this session]`
- Working tree is clean at the planning HEAD `1bc49cfe`. `[VERIFIED: git status --porcelain (empty); git rev-parse --short HEAD, revision iteration 1]`

Consequence for planning: the lane needs **no** release-identity dance (unlike Phase 161/162). The baseline-integrity refusal the rig must re-assert before every slot is simply `git status --porcelain` empty on the three allowlisted paths + `git hash-object` equality with the pinned blobs.

## Architecture Patterns

### System Architecture Diagram

```
                        client (fetch / raw socket)
                                  │  POST /w/:slug/files  (raw body, Content-Length)
                                  ▼
   ┌───────────────────── dispatcher (server.js:15380) ─────────────────────┐
   │ uploadMatch ? → handleUpload(req,res,slug)                             │
   │   sameOrigin ─► requireWorkspace(member) ─► uid() ─► uploadBinary(...) │
   └────────────────────────────────▲──────────────────────────────────────┘
                                    │ await (settles ONLY at the end now)
   ┌────────────────────────────────┴───── uploadBinary (14888) ────────────┐
   │ fs.createWriteStream(dest)  ─► WRITER (open → write… → close)          │
   │      ▲ 'error' swallowed (pre-existing; the httpError is the outcome)  │
   │ req 'data' ── size>cap ? ─┬─ YES ─► overflow=httpError(413,'uploadTooLarge')
   │                           │          stop writing, KEEP DRAINING (WR-05)
   │                           └─ NO  ─► out.write(chunk)
   │ req 'end'   ── overflow ? reject(overflow) : out.end(() => resolve(size))
   │ req 'error' ── destroy + unlink + reject(err)   ◄── fire-and-forget today
   │ req 'close' ── (NOT HANDLED today)              ◄── abandoned early
   └────────────────────────────────┬───────────────────────────────────────┘
                                    │ reject(httpError 413)
                                    ▼
        dispatcher catch (15473): status=err.status → json(413,{error,code})
                                    │
                                    ▼
        client: assert 413 + code + files/ EMPTY   ◄── the assertion that reds
```

Corrected shape (D-01/D-02/D-04) — one latched funnel, drain still honoured:

```
 req 'data'  overflow detected → record bytes, STOP WRITING, return (drain)
 req 'end'   ─ overflow → funnel(httpError)      ─ else out.end(resolve(size))
 req 'error' ─ funnel(err)
 req 'close' ─ !readableEnded → funnel(abortErr)     (guard: done latch)
                     │
                     ▼   funnel(err):            (exactly once — `done` latch)
             out.destroy()
             await writer 'close'        ← writer provably closed (or never opened)
             await fs.unlink(dest)       ← awaited; non-ENOENT → logWarn (D-03)
             settle(err)                 ← ONLY NOW does the 413 become observable
```

### Pattern 1 — Latched early-termination funnel (the proven fix shape)

**What:** one `abort(err)` closure guarded by a `done` latch, awaited in order, called from every early-termination path.
**When to use:** every path in `uploadBinary` that is not a clean `end` without overflow.
**Why the latch:** `req` emits both `'error'` and `'close'` on a disconnect (`data, aborted, error, close` — observed); without the latch the funnel would run twice and reject twice.

### Pattern 2 — Drain-then-settle for overflow (WR-05 is not optional)

**What:** overflow stops *writing* immediately but continues consuming `'data'`; the funnel runs at `'end'`.
**Why:** answering while the client is still uploading costs the client the response (`server.js:11971-11978` documents the 2026-12-03 CI flake: "a client still streaming a multi-MB archive dies with `write EPIPE` and never sees the 403/400/429"). D-02's ordering must be implemented *inside* the drain contract, not instead of it. `[VERIFIED: server.js:11969-11983, read verbatim]`

### Pattern 3 — Ordered contract in the seam, not in the callers (D-12)

All three callers `await uploadBinary(...)` and then treat "resolved" as "bytes complete" / "rejected" as "nothing landed". Because the funnel settles last, the callers inherit the guarantee with zero edits — including the backup route, whose catch still re-runs `fs.unlink(tmpPath, () => {})` (`server.js:12025`) and now gets `ENOENT` on the overflow path (harmless; that unlink remains necessary for the *non-413* failure paths: sha256, archive verification). `[VERIFIED: server.js:12004-12035, read verbatim]`

### Anti-Patterns to Avoid

- **Rejecting at overflow-detection time.** Would break WR-05 → the client loses the 413 (EPIPE) and the fix would "pass" its own test while regressing the product contract.
- **`await fs.unlink` without awaiting writer close first.** Leaves the writer-open class open: with a lagging `fs.open`, the unlink ENOENTs and the open re-creates the file (20/20 in this session).
- **Retrying the unlink.** Masking (SC4/P3). One attempt, loud failure, same 413.
- **`unlink` error swallowed as today.** SC1 requires the failed-cleanup class to be discriminated.
- **A new keyed error code** (`cleanupFailed`, `uploadAborted`, …). Breaks the catalogue parity test and leaves the allowlist.
- **Resolving on `'close'` for the success path.** The success contract is resolve-on-finish with the byte count, and the logo caller reads the file immediately after the await — it must be fully written (and closed) by then. The call site is verbatim `await uploadBinary(req, file); // D-04: MAX_UPLOAD cap + mid-stream 413 via uploadBinary, unchanged` followed by `sniffLogoExt(readLogoHead(file))`. `[VERIFIED: server.js:14993-14994, read verbatim]` Only termination paths need close-joined cleanup.

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Writer-close detection | A poller/`setInterval` on `fs.existsSync` | `out.once('close')` | The stream owns the fd lifecycle; `'close'` also fires when destroy lands during a pending open (verified) |
| Knowing when cleanup is done | A sleep / `setTimeout` before asserting | `await` the unlink inside the seam | Sleeps are masking (P3) and turn a race into a flake |
| Awaiting a callback API | A bespoke `deferred()` helper module | `new Promise(res => fs.unlink(dest, err => …))` inline | ~100 bytes; keeps one patchable seam for the rig |
| Chronology capture | New instrumentation framework | 163-style `diagnostics/{preload,join,driver}` trio | D-05 mandates that discipline; the shapes are already established (`capture-lock.mjs`, `reader-preload.mjs`, `driver.mjs`) |
| Slot identity | A custom test runner | `node --test --test-name-pattern="…"` | Verified: selects exactly 1 test (`tests 1 / pass 1`) |
| Per-test isolation | Shared DATA_DIR fixtures | `startServer()` from `test/helpers/server.mjs` | Fresh `mkdtemp` per server, deleted on stop — a leaked file cannot cross slots |

**Key insight:** the only thing this phase needs to *build* is the evidence rig. The fix itself is ~20 lines inside one function, and every "helper" a hand-rolled version would add (close detection, drain handling, keyed 413) already exists in the file.

## Runtime State Inventory

Not a rename/refactor, but this lane has a genuine runtime-state dimension — partial files persist across boots and are **never** swept:

| Category | Items Found | Action Required |
|----------|-------------|------------------|
| Stored data (artifacts on disk) | Leaked partials live under `DATA_DIR/files/<uid>` (`FILES_DIR`, `server.js:180`), `DATA_DIR/logos/<uid>` (`LOGOS_DIR`, `:184`), and `BACKUPS_DIR/.upload-<uid>.tmp` (restore-upload tmp, `:12003`). The archived CI red left exactly one such file (`841c0f94-b580-4af1-86d3-3f5b440527be`, `157-HISTORICAL.md §6`). | Code edit only (the creation path). **No migration, no sweep** — the allowlist forbids new product surface, and a files/* orphan is deliberately never swept ("a binary on disk with NO record must never be swept", `test/upload.test.mjs:395`), so the leak is permanent by design. Record this in `164-DIAGNOSIS.md` as the consequence that makes the leak, not just the assertion, the harm. |
| Stored data (metadata) | `handleUpload` returns `{id}` *before* the client PUTs the file record (`server.js:14926-14928`), so a survivor is an orphan binary that no doc record ever references — invisible in the UI, never reclaimed. | None (state the consequence). |
| Live service config | None — no external service holds upload state. | None. |
| OS-registered state | None. | None. |
| Secrets/env vars | `MAX_UPLOAD_MB` (`server.js:362`), `BACKUP_UPLOAD_MB` (`:366`) — read at boot; **no rename**, and both accept non-integer values (`Number(...)`), which the rig can exploit for cheap overflow tests. | None. |
| Build artifacts | None — plain source modules. | None. |

## Common Pitfalls

### Pitfall 1: Reproducing at the test's own parameters instead of the defect's shape
**What goes wrong:** the named case (2 MiB against a 1 MiB cap) leaves ~1 MiB of residual drain after overflow, which is ~ms of event-loop time — enough for a local unlink to win. Phase 157 burned 31/31 slots here and captured zero reds. This session reproduced the same negative through the real product — **0 reds in 180 product-level attempts** across five body/cap pairs (2 MiB/30 KB, 40 KB/30 KB, 33 KB/30 KB via `fetch`, 33 KB/30 KB single-write, 8 KB/1 KB single-write).
**Why:** the assertion is satisfied by *latency*, not by *ordering*.
**How to avoid:** capture the red at a **predeclared** discriminating shape, not by repetition. Three exist, all measured:
1. **minimal-drain, server-observed** — single-write body barely over the cap: **291/400 (73%)** artifacts present at the rejection instant, and **1/400 permanent** survivors at the client's read 500 ms later. The single natural client-read red satisfies D-07's "fresh reproduced red at HEAD" but is far too rare to be the rig's substrate.
2. **injected fs latency, client-observed** — `fs.unlink` delayed 5 ms at the real parameters (cap 1 MiB / body 2 MiB): **30/30** and **300/300** reds at the client's read. This is the CI-shape discriminator.
3. **injected open latency** — `fs.open` delayed 5 ms: **20/20 permanent** survivors with a correct 413 and a clean reject-time reading (the writer-open class).
Declare which shape each slot uses, and label injected latency as a **model** of the CI runner, never as an observed CI measurement.
**Warning signs:** a plan that says "run the named case N times until it reds".

### Pitfall 2: Sampling at the wrong boundary
**What goes wrong:** "artifact present at rejection" (server side) and "artifact present when the client reads" (after the response travels) are **different observations**, and this session measured very different rates for them on the same unpatched bytes — **291/400 (73%)** at the rejection instant versus **1/400 (0.25%)** still present at the client's read 500 ms later. Conflating them produces either a false "fixed" or a false "unreproducible".
**How to avoid:** the rig must stamp both boundaries (`reject emitted` and `response written`), and the DIAGNOSIS must state which boundary each class is observed at. The archived signature is a **client-side read** (`test/upload.test.mjs:53`), so the fail-first claim must be made at that boundary.
**Warning signs:** chronology rows without a `response-written`/client-read stamp.

### Pitfall 3: Destroying without awaiting, then unlinking — the writer-open class
**What goes wrong:** `out.destroy()` on a stream whose `fs.open` is still pending; the unlink runs first and ENOENTs; the open then creates the file. 20/20 permanent survivors in this session, with a *correct* 413 and a *clean* artifact-at-reject reading.
**How to avoid:** `await` `'close'` before unlinking (the close signal fires after the pending open resolves or fails), and treat `ENOENT` on the unlink as benign.
**Warning signs:** any fix that orders unlink before close.

### Pitfall 4: The `'close'` guard needs `readableEnded`
**What goes wrong:** `req` emits `'close'` on **normal** completion too. An unguarded `'close'` handler funnels every successful upload into the abort path.
**How to avoid:** `if (!req.readableEnded) funnel(...)`, plus a `done` latch so `'error'`-then-`'close'` cannot double-settle.
**Warning signs:** a 200 upload whose file is missing.

### Pitfall 5: The rig patches a seam the fix no longer uses
**What goes wrong:** a preload that patches `fs.unlink` while the fix uses `fs.promises.unlink` records nothing (and `fs.promises` is a lazily-created getter, so mutating it is fragile).
**How to avoid:** pin the implementation to **callback-form `fs.unlink` inside a Promise** (single seam, no new import), and have the preload patch `fs.unlink` *and* the `WriteStream` prototype events. State the choice in the plan so the rig and the fix cannot drift.
**Warning signs:** rig rows missing `unlink-issued`.

### Pitfall 6: A new error code silently breaks the sealed allowlist
**What goes wrong:** `test/error-codes.test.mjs` extracts every literal from `server.js` — the `codes` set is filled by `serverSource.matchAll(/fail\(res,\s*\d+,\s*'([A-Za-z][A-Za-z0-9]*)'/g)` and `/httpError\(\s*\d+,\s*'[^']*',\s*'([A-Za-z][A-Za-z0-9]*)'/g)` — then asserts a non-empty `err.<code>` in **both** `en` and `fr`. The house convention is stronger still: every emitting commit carries all five catalogues (`src/locales/{de,en,es,fr,nl}.json` — verified directory listing), so a `cleanupFailed`/`uploadAborted` code would force edits to `src/locales/*.json` — **outside** the sealed path allowlist (`server.js` upload/stream path + `test/upload.test.mjs`). Note the historical 1553-key tally in `test/i18n-core-features.test.mjs:220-226` is explicitly **"prose history, no longer an assertion"**, so the hard blocker is the en/fr extraction test, not a pinned count. `[VERIFIED: test/error-codes.test.mjs:19-29 and test/i18n-core-features.test.mjs:220-226, read verbatim; src/locales/ listing, this session]`
**How to avoid:** reuse `uploadTooLarge` for every overflow outcome; on the disconnect path reject with the raw stream error (today's behaviour) or `httpError(499, 'Upload aborted')` with **no third argument**, so no code literal enters the extraction set. `[VERIFIED: test/error-codes.test.mjs:20-29, read verbatim]`

### Pitfall 7: Answering a dead socket
**What goes wrong:** after an abort, the dispatcher's catch still calls `json(res, …)`. There is **no** `res.on('error')` and no `clientError` handler in `server.js` (grep: no matches), so a write to a destroyed socket has no listener of its own.
**What the evidence says:** this is **not** a crash risk today — a product-level abort probe against the real route (`probe-real.mjs`) returned `ECONNRESET` to the client, left `files/` empty, and the server answered `/api/health` afterwards. The dispatcher catch is shared by every route, so touching it is a **wider allowlist question** than this lane's "upload/stream path" scope.
**How to avoid:** do **not** modify the shared catch as part of the fix. Instead prove survivability with a test cell (abort an upload, then assert `/api/health` still answers and `files/` is empty). If a slot ever shows liveness fail after an abort, escalate that as its own finding rather than widening the diff silently.
**Warning signs:** a slot where the health probe fails after an abort slot — or a plan that quietly edits `server.js:15473-15478`.

### Pitfall 8: Per-caller tests outside the allowlist
**What goes wrong:** D-13 permits "its own test file", but the sealed contract's allowlist is `server.js` (upload/stream path) + `test/upload.test.mjs` only. A new `test/upload-cleanup.test.mjs` would break the exact-SHA/allowlist attestation.
**How to avoid:** put all three callers' ordered-cleanup cells in `test/upload.test.mjs` (it can `fetch` `/w/acme/logo` and `/api/backup/restore/upload` directly); state the resolution explicitly in the plan.
**Warning signs:** `git status` showing a new file at attestation time.

### Pitfall 9: Evidence conflation with UPL-01 / FLK-03
**What goes wrong:** SC3 forbids borrowing UPL-01's `not reproduced in 30 isolated attempts` verdict; FLK-03's 741-boot campaign is unrelated.
**How to avoid:** `164-DIAGNOSIS.md` carries an explicit non-borrowing statement, and the slot ledger uses its own ids (`164-flk06-slotNN-<epoch>`), never a 157 slot id.

## Code Examples

### 1. The defect, verbatim (what must change and what must survive)

```javascript
// Source: server.js:14888-14918 — read verbatim this session (byte-identical to 7a6eb2a4)
function uploadBinary(req, dest, cap = MAX_UPLOAD) {
  return new Promise((resolve, reject) => {
    const out = fs.createWriteStream(dest);
    /* A write in flight when we destroy the stream surfaces as an 'error' on
       the WriteStream after the fs callback fires — swallow it, the httpError
       rejection is the real outcome. */
    out.on('error', () => {});
    let size = 0;
    let overflow = null;
    req.on('data', chunk => {
      if (overflow) return; // keep draining
      size += chunk.length;
      if (size > cap) {
        overflow = httpError(413, 'Upload too large', 'uploadTooLarge');
        out.destroy();
        fs.unlink(dest, () => {});
        return;
      }
      out.write(chunk);
    });
    req.on('end', () => {
      if (overflow) return reject(overflow);
      out.end(() => resolve(size));
    });
    req.on('error', err => {
      out.destroy();
      fs.unlink(dest, () => {});
      reject(err);
    });
  });
}
```

Three facts about this text matter for the diff: the `uploadTooLarge` keyed error must be produced **unchanged**; the drain (`if (overflow) return;`) must stay; the `out.on('error', () => {})` swallow stays (the httpError is the real outcome, per the in-code comment).

### 2. Candidate corrected seam — empirically verified in this session

```javascript
// Sketch (Discretion area D-02). Behaviour verified against a verbatim copy:
// 0 survivors in all four classes, incl. fs.open and fs.unlink each delayed 5 ms;
// successful uploads still resolve with the exact byte count and an intact file.
function uploadBinary(req, dest, cap = MAX_UPLOAD) {
  return new Promise((resolve, reject) => {
    const out = fs.createWriteStream(dest);
    out.on('error', () => {});                       // unchanged: httpError is the outcome
    const closed = new Promise(res => out.once('close', res));
    let size = 0;
    let overflow = null;
    let done = false;
    const funnel = err => {                          // exactly once, ordered (D-01/D-02)
      if (done) return;
      done = true;
      out.destroy();
      closed
        .then(() => new Promise(res => fs.unlink(dest, e => {
          // D-03: loud, never swallowed; ENOENT is the benign writer-open/already-gone case
          if (e && e.code !== 'ENOENT') logWarn(`upload cleanup failed (${e.code}): ${path.basename(dest)}`);
          res();
        })))
        .then(() => reject(err));                    // the 413 is observable ONLY now
    };
    req.on('data', chunk => {
      if (overflow) return;                          // WR-05 drain, unchanged
      size += chunk.length;
      if (size > cap) { overflow = httpError(413, 'Upload too large', 'uploadTooLarge'); return; }
      out.write(chunk);
    });
    req.on('end', () => {
      if (overflow) return funnel(overflow);
      if (done) return;
      done = true;
      out.end(() => resolve(size));                  // success contract unchanged
    });
    req.on('error', err => funnel(err));             // D-04 path 2
    req.on('close', () => {                          // D-04 path 3: abandoned early
      if (!req.readableEnded) funnel(httpError(499, 'Upload aborted')); // no 3rd arg → no code literal
    });
  });
}
```

### 3. Evidence basis for the class rates (measured this session)

Same-harness red→green contrast (`probe-upload8.mjs`, one script, both implementations, identical params):

| Shape (verbatim function bytes) | Implementation | Leftover at the client's read | Permanent leftovers |
|---|---|---|---|
| cap 1 KB / 8 KB body, single-chunk overflow | current (unpatched) | **104/300** | 0 |
| cap 1 KB / 8 KB body, single-chunk overflow | corrected funnel | **0/300** | 0 |
| same, `fs.unlink` delayed 5 ms | current (unpatched) | **300/300** | 0 |
| same, `fs.unlink` delayed 5 ms | corrected funnel | **0/300** | 0 |
| cap 1 MiB / 2 MiB body (the named case) | current (unpatched) | 0/20 | 0 |
| cap 1 MiB / 2 MiB body (the named case) | corrected funnel | 0/20 | 0 |

Cross-shape class rates (separate harnesses, same verbatim bytes):

| Shape | Observation | Result |
|---|---|---|
| cap 1 MiB / 2 MiB body, **client abort** mid-stream | artifact present at the server's rejection | **30/30** |
| cap 1 MiB / 2 MiB body, unpatched fs | survivor at the client's read after the 413 | **0/30** (local margin holds) |
| same, with `fs.unlink` delayed 5 ms | survivor at the client's read | **30/30** (the CI-shape red) |
| cap 1 KB / 8 KB body, unpatched, 400 slots | artifact present at the rejection point | **291/400 (73%)**; 1 permanent survivor after 500 ms |
| same, with `fs.open` delayed 5 ms | **permanent** survivors; artifact absent at reject; 413 correct | **20/20** |
| corrected seam, `fs.open` + `fs.unlink` each delayed 5 ms | survivors, overflow and abort | **0** |
| unpatched, 4 concurrent 8 MiB load uploads + watched overflow | survivor at the client's read (CI-condition model) | **0/20** — load alone does **not** red it |

### 4. Existing test assertion that reds (do not weaken it — P3)

```javascript
// Source: test/upload.test.mjs:51-58 — read verbatim (byte-identical to 7a6eb2a4)
    /* the half-written file must be gone — no partial entry under files/ */
    const filesDir = path.join(server.dataDir, 'files');
    assert.deepEqual(fs.readdirSync(filesDir), []);

    /* WR-05 drain contract: fetch resolved above with the full response, and
       the server still answers on the same port. */
    const alive = await fetch(`${server.base}/api/health`);
    assert.ok(alive.ok);
```

(The historical red failed exactly here: `AssertionError [ERR_ASSERTION] deepStrictEqual` at `test/upload.test.mjs:53:12`, actual = one leftover uuid-named file — `[CITED: .planning/milestones/v3.23-phases/157-upload-413-chase-isolation-verdict/157-HISTORICAL.md §6]`.)

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|---|---|---|---|
| Fire-and-forget `destroy()` + `unlink()` at overflow detection; reject at `'end'` | Await writer close → await unlink → settle | This phase | The contract stops depending on a sub-millisecond fs race; the three classes become observable chronology instead of timing luck |
| Unlink errors swallowed (`() => {}`) | Loud `logWarn` on non-ENOENT, same 413 | This phase | SC1's failed-cleanup class becomes evidence instead of silence |
| No `req 'close'` handling | Guarded abort funnel | This phase | D-04's abandoned-early path stops being the only unowned survivor path |
| Suite-green as the only signal for this seam (157: 31/31 green) | Reject-time + response-time chronology classes | This phase | The mechanism can be *shown*, not inferred from a rate |

**Deprecated/outdated:** Phase 157's conclusion that "the fix route is unavailable (no comparable captured cleanup red and no determinate joined mechanism exists)" is **superseded** by the owner's 2026-12-07 reopening decision plus this session's determinate mechanism. Do not re-run 157's passive-overlay shapes (they are precluded by Amendment-2 discipline); the new rig is a new, small, predeclared shape (D-05).

## Assumptions Log

| # | Claim | Section | Risk if Wrong |
|---|-------|---------|---------------|
| A1 | The archived CI red's leftover came from the unlink/writer race this phase targets, not from an unrelated mechanism (e.g. a different concurrent writer in the same `files/`). The three classes named by the archive map exactly onto the three measured here, and the archive's own stage classification (`red@cleanup-assert`, one uuid file, health not reached) is consistent with all three. | Summary / Pitfalls 1 | If wrong, the D-09 instrumented CI run will not show a chronology difference and D-10's "ordering IS the fix" must be revisited — that is exactly why D-09 exists; do not close SC3 without it. |
| A2 | CI runner fs latency exceeds the local post-reject margin often enough to red the assertion. Measured locally: 0/180 across five product-level shapes; a 5 ms unlink delay produces 30/30. The 5 ms figure is a **model**, not a CI measurement. | Pitfalls 2 / Summary | SC3 must be stated as "the margin is sub-millisecond locally; the divergence mechanism is the margin" and the CI attribution confirmed by the D-09 run. Never present 5 ms as an observed CI number. |
| A3 | The reopening's diagnosis budget is not fixed by the sealed contract (the 31-slot budget is closed at budget-exhaustion; DEC-157-02 reopened no slots; the 2026-12-07 owner decision authorized the fix lane). A diagnosis cap must be predeclared by the plan. | Open Questions | If the owner intends a specific cap, a plan that invents one is an unauthorized budget. Recommend mirroring 156/163 (≤30 slots, ≤2 session-cycles) and recording it as a predeclared plan decision. |
| A4 | Rewriting `164-DIAGNOSIS.md` after the fix lands is not required (163 precedent: the note is sealed and later amended append-only). | Open Questions | If the seal must also cover the post-fix proof, the plan needs an amendment step (163 Amendment 1-4 pattern). |
| A5 | `MAX_UPLOAD_MB` / `BACKUP_UPLOAD_MB` fractional values are acceptable in tests (they are `Number(...)`, not `parseInt`). Verified by value read, not by an existing test. | Validation Architecture | If a config surface rounds them, per-caller overflow tests must use larger bodies instead — cheap to adjust, no product change. |

## Open Questions (RESOLVED)

Resolved at checker-revision iteration 1 against the six actual plans; each answer names the plan disposition that carries it so the questions are not re-opened during execution.

1. **What diagnosis budget does the reopened cycle carry?**
   - What we know: the sealed contract's 31-slot budget is closed at `budget-exhaustion`; DEC-157-02-FLK-06 reopened no slots; the 2026-12-07 owner decision consumed the reopening trigger for a *fix*; CONTEXT D-07/D-08 fix neither a slot count nor a session-cycle count.
   - What's unclear: whether the owner expects a fresh bounded diagnosis budget recorded in the ledger.
   - Recommendation: the first plan predeclares `≤30 slots, ≤2 session-cycles, never extended mid-plan` (156/163 wording) **plus** the explicit note that these are diagnosis slots, separate from the 20/20 proof slots (P5/P6), and records the declaration as an append-only ledger row. If the owner has a different cap, it is a one-line amendment before any slot runs.
   - **Resolution:** plan 164-01 Task 3 writes the predeclaration as one ledger row with per-row `slotConsumed` and an authorization column, predeclaring `≤30 slots, 2 session-cycles`. The allocation closes at 29 of 30 across the phase: 164-01 = 1, 164-02 = 21, 164-03 = 1 (CI), 164-04 = 6, 164-05/06 = 0 diagnosis. Authorization cites the owner decision at `.planning/STATE.md:79` (2026-12-07) and the cap shape from 156-ROUTE.md:149-152. Enforced by `audit budget --budget-max 30` in plans 02, 03 and 04.

2. **Does the D-09 CI run need a workflow change?**
   - What we know: `gh` is authenticated (account `jmaillot`, `repo` scope) and `.github/workflows/ci.yml` exists; Phase 160's inventory row 5 resolved FLK-06 availability as `CONFIRMED (CI runner class)`. `[VERIFIED: gh auth status; .github/workflows/ listing, this session]`
   - What's unclear: whether the rig can be attached to an existing CI job without editing `ci.yml` (which is outside the product allowlist — a *planning* artifact path, so likely a workflow-file edit **is** outside the sealed allowlist and must be either (a) authorized as a diagnosis-side CI change with its own allowlist note, or (b) run as a manual dispatch that injects `NODE_OPTIONS`).
   - Recommendation: prefer `workflow_dispatch` with an env-injected preload (no `ci.yml` edit); if a `ci.yml` edit proves necessary, record it as an explicit allowlist deviation row in the diagnosis (163/161 precedent: deviations are recorded, never silently taken).
   - **Resolution:** plan 164-03 opens with a `checkpoint:decision` offering a `workflow_dispatch` job, a reuse-existing-trigger attempt, or an explicit deferral; the executed branch records an `allowlist-deviation` row for `.github/workflows/ci.yml`, and the deferral branch records `ci-deferral` with `sc3Status:"OPEN"` plus a BLOCKED escalation (no local substitution).

3. **Is "boundary upload" (SC2) exactly-at-cap?**
   - What we know: the cap test is `if (size > cap)`, so a body of exactly `cap` succeeds and `cap + 1` overflows. `[VERIFIED: server.js:14900]`
   - What's unclear: whether the plan must add an exactly-at-cap success cell per caller or one shared cell is enough.
   - Recommendation: one `cap` and one `cap + 1` cell per caller (cheap, and it pins that the fix did not narrow the accepted envelope).
   - **Resolution:** plan 164-05 adds exactly one cap and one cap-plus-one cell per caller (3 file, 2 backup, 2 logo). Each boundary cell asserts only what the seam guarantees: the exact-cap body is not refused as too large (`status !== 413`, `code !== 'uploadTooLarge'`), and absence is asserted only where `uploadBinary`'s awaited unlink makes it a seam guarantee.

4. **Should historical leftovers be reported, not swept?**
   - What we know: leaked `files/<uid>` orphans are never reclaimed by design (UPLOAD-05's "never swept" rule).
   - Recommendation: `164-DIAGNOSIS.md` records the class as a permanent-disk-leak consequence and explicitly scopes the phase to the creation path (no sweep — outside the allowlist).
   - **Resolution:** plan 164-03 writes the leak section as required part (8) of `164-DIAGNOSIS.md`, scoped to the creation path with no sweep; `audit diagnosis --require-sections …leak…` refuses a note without it.

## Environment Availability

| Dependency | Required By | Available | Version | Fallback |
|------------|-------------|-----------|---------|----------|
| node | server + node:test runner | ✓ | v24.21.0 | — |
| SQLite (node:sqlite via db-adapter) | D-08 diagnosis + proof slots | ✓ | existing adapter | — |
| `gh` CLI + authenticated | D-09 CI diagnosis run | ✓ (account `jmaillot`, `repo` scope) | — | Manual run via the repo UI, same evidence shape |
| GitHub Actions minutes / runner | D-09 one real CI run | ✓ (`.github/workflows/ci.yml`) | — | If unavailable, SC3 stays open — do **not** substitute a local simulation (D-09 chose "instrument both envs" over "local CI-simulation only") |
| `test/helpers/server.mjs` harness | every test + the rig driver | ✓ (11/11 in `test/upload.test.mjs`, 10.2 s) | — | — |

**Missing dependencies with no fallback:** none blocking. The only owner-gated item is the CI diagnosis run's authorization (D-09/Open Question 2).

## Validation Architecture

### Test Framework

| Property | Value |
|----------|-------|
| Framework | node:test (built-in), concurrency 2, timeout 120 000 ms |
| Config file | none — flags live in `package.json` (`"test": "node --test --test-concurrency=2 --test-timeout=120000 test/*.test.mjs"`) |
| Quick run command | `node --test --test-concurrency=2 --test-timeout=120000 test/upload.test.mjs` — **verified today: 11 tests / 11 pass / 0 fail, 10.2 s** |
| Named-slot selector | `node --test --test-concurrency=2 --test-timeout=120000 --test-name-pattern="uploadTooLarge 413" test/upload.test.mjs` — **verified: `tests 1 / pass 1`, 5.5 s** |
| Full suite command | `npm test` — baseline to hold or improve: 3384 / 3351 pass / 0 fail / 33 skipped, exit 0, exact skip-name multiset, candidate `7a6eb2a4…` (frozen reference consumed, never regenerated) `[VERIFIED: .planning/STATE.md:42, read verbatim]` |

### Phase Requirements → Test Map

| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|---|---|---|---|---|
| FLAKE-03 (SC1) | Historical signature matched + fresh red at HEAD captured fail-first (reject-time / response-time chronology; three classes discriminated) | diagnosis (rig, outside suite) | `164/diagnostics/driver.mjs` slot invocation (predeclared shape) | ❌ Wave 0 (rig + slots) |
| FLAKE-03 (SC2) | File caller: overflow → 413 `uploadTooLarge` received AND `files/` empty *after* the rejection | integration | `--test-name-pattern="uploadTooLarge 413"` | ✅ (exists — assert unchanged, P3) |
| FLAKE-03 (SC2) | Backup caller: overflow against `BACKUP_UPLOAD_MB` → 413 `uploadTooLarge` AND no `.upload-*.tmp` in `backups/` | integration | same file, new cell | ❌ Wave 0 (new cell) |
| FLAKE-03 (SC2) | Logo caller: overflow → 413 AND `logos/` empty | integration | same file, new cell | ❌ Wave 0 (new cell) |
| FLAKE-03 (SC2) | Boundary: exactly `cap` succeeds with intact bytes; `cap + 1` → 413 + absence | unit/integration | same file, new cell | ❌ Wave 0 (new cell) |
| FLAKE-03 (D-04) | Abandoned client: server survives, `/api/health` ok, no survivor in `files/` after settle | integration | same file, new cell (raw socket abort) | ❌ Wave 0 (new cell) |
| FLAKE-03 (D-03) | Unlink failure is loud and still yields the same 413 | diagnosis only (fs-error injection via preload) | rig slot with an EBUSY-injecting mode | ❌ Wave 0 (rig mode) |
| FLAKE-03 (SC4) | 20/20 proof slots first-attempt, no retries; liveness under load | proof slots | selector per slot + a concurrent-load batch | ❌ Wave 0 (budgeted session) |

### Sampling Rate

- **Per task commit:** quick run (`test/upload.test.mjs`, ~10 s)
- **Per wave merge:** `npm test` (full suite)
- **Phase gate:** full suite green on the lane candidate **and** the 20/20 slot ledger sealed with per-slot outcomes

### Wave 0 Gaps

- [ ] `test/upload.test.mjs` — three per-caller ordered-cleanup cells + boundary cells + abort cell (never a new file: Pitfall 8)
- [ ] `.planning/phases/164-…/diagnostics/upload-preload.mjs` — chronology preload (inert unless env-gated; patches `fs.unlink` and WriteStream events)
- [ ] `.planning/phases/164-…/diagnostics/capture-upload.mjs` — join + classification into the four classes with explicit coverage/unknown fields
- [ ] `.planning/phases/164-…/diagnostics/driver.mjs` — slot ledger (intent-before/outcome-after), baseline-integrity refusal, budget cap, `--shape` preselection (minimal-drain / injected-latency / ci)
- [ ] `164-DIAGNOSIS.md` — sealed gate note (163 pattern) before any `server.js` edit
- [ ] `164-PROOF.md` — 20/20 slot record + ordinary gate row

## Security Domain

`security_enforcement` is absent from `.planning/config.json` → enabled. No new auth, session, crypto or input-parsing surface is introduced; the change is entirely inside a raw-body writer whose guards run before it.

| ASVS Category | Applies | Standard Control |
|---|---|---|
| V4 Access Control | yes (unchanged) | Guard chain stays verbatim: `sameOrigin` → `requireWorkspace(member)` → `uid()` → `uploadBinary`; the fix must not touch it |
| V5 Input Validation | yes (unchanged) | The mid-stream cap **is** the validation; the fix must preserve `size > cap` (exactly-cap accepted) |
| V7 Logging | yes (new: D-03) | `logWarn` on non-ENOENT unlink failure. Payload must be the basename + error code only — never the full path (it encodes `DATA_DIR`) and never a user id |
| V6 Cryptography | no | none |
| V12 File resources | yes | The fix *reduces* the file-handling surface: awaited close before unlink removes the fd/open race; no new path construction (`dest` stays caller-provided and already validated by callers: `uid()` names, `basename()`-sanitised archive names) |

### Known Threat Patterns for this stack

| Pattern | STRIDE | Standard Mitigation |
|---|---|---|
| Unbounded body → disk exhaustion (DoS) | Denial of service | Existing mid-stream cap; the fix must not remove the drain (WR-05) nor delay the cap check |
| Partial-file survivor as a lingering artifact | Information disclosure / Tampering | Ordered cleanup (this phase); leaked bytes are uuid-named and unrecorded, so unreachable via routes — but they persist, which is the recorded harm |
| Log injection via filename in the D-03 warning | Tampering (log forging) | Log `path.basename(dest)` only; `dest` ids are `uid()`-shaped for files/logos and `basename()`-sanitised for archives (`server.js:11992-11997`) |
| Response written to a destroyed socket | Tampering (spurious errors) | Measured non-issue at HEAD (`probe-real.mjs`: abort → client `ECONNRESET`, server alive, `files/` clean). Do **not** widen the diff into the shared dispatcher catch; keep a liveness test cell instead (Pitfall 7) |

## Sources

### Primary (HIGH confidence — read verbatim this session)
- `server.js:14888-14918` — `uploadBinary` (the defect; byte-identical to the sealed candidate)
- `server.js:14920-14929` — `handleUpload` (caller 2), guard chain + `uploadBinary` call
- `server.js:14993` — logo caller (caller 3), cap default
- `server.js:11996-12035` — restore-upload caller (caller 1): `.upload-<uid>.tmp`, `MAX_BACKUP_UPLOAD`, catch-level unlink, `413 uploadTooLarge` mapping at `:12032`
- `server.js:11969-11983` — WR-05 drain rationale (the EPIPE CI flake this design exists to prevent)
- `server.js:15380-15479` — dispatcher: upload interception, catch → `json(res, err.status, {error, code})`
- `server.js:6748-6753` — `httpError`; `server.js:52,180-185,362-367` — `fs` import, `FILES_DIR`/`LOGOS_DIR`, cap knobs
- `server.js:7183-7211` — `readJson` (the sibling cap+drain pattern that keeps its shape)
- `test/upload.test.mjs:36-62` (the named case + `files/`-empty assertion), `:389-417` (UPLOAD-05's never-sweep rule), `:419-468` (guard cells)
- `test/error-codes.test.mjs:13-35` — the code→catalogue parity extraction (no new codes possible inside the allowlist)
- `.planning/phases/164-flk-06-upload-completion-cleanup/164-CONTEXT.md` — D-01…D-13
- `.planning/phases/160-evidence-intake-baseline-freeze/160-CONTRACTS.md:38-47,73-82` — sealed FLK-06 lane contract + Amendment 1 availability row
- `.planning/phases/163-flk-04-restore-lock-lifecycle/163-DIAGNOSIS.md`, `163-RESEARCH.md`, `diagnostics/{capture-lock.mjs,reader-preload.mjs,driver.mjs}` — the note-gates-fix + capture-adapter precedent
- `test/helpers/server.mjs:40-60,122` — `startServer`, per-test `mkdtemp` DATA_DIR
- `.planning/milestones/v3.23-phases/154-evidence-intake-proof-protocol/evidence/PROTOCOL.md` — P1-P9
- `.planning/milestones/v3.23-phases/157-upload-413-chase-isolation-verdict/157-HISTORICAL.md §6` — the archived red's stage classification
- `.planning/milestones/v3.23-phases/154-evidence-intake-proof-protocol/evidence/FLK-06.md` — the record + DEC-157-02-FLK-06
- **Experimental (this session, verbatim-function harnesses under `/tmp/opencode/`):** `probe-upload.mjs`, `probe-upload2.mjs` (class rates), `probe-upload3.mjs` (writer-open, 20/20 survivors), `probe-upload4.mjs` (candidate fix), `probe-upload5.mjs` (disconnect events), `probe-upload6.mjs` (load alone does not red), `probe-upload7.mjs` (73% reject-time), `probe-upload8.mjs` (red→green contrast), `probe-natural.mjs` / `probe-natural2.mjs` / `probe-real.mjs` (real-product negatives). Reproduce-or-replace: the plan should re-materialize the discriminating probe inside `164/diagnostics/`, since `/tmp` is ephemeral.
- Commands run: `node --test … test/upload.test.mjs` (11/11, 10.2 s); `--test-name-pattern="uploadTooLarge 413"` (1/1, 5.5 s); `git show 7a6eb2a4:server.js` + function diff (identical); `git hash-object test/upload.test.mjs` == `git rev-parse 7a6eb2a4:test/upload.test.mjs` (`48cdb984…`); `gh auth status` (authenticated).

### Secondary (MEDIUM confidence)
- `.planning/milestones/v3.23-phases/157-upload-413-chase-isolation-verdict/{157-ROUTE.md,157-QUALIFICATION.md}` — cited for the closed budget and the passive-overlay shapes that must not be re-run; not re-read in full this session, so the plan must read them before designing the rig
- `.github/workflows/ci.yml` — exists; the job that could host the D-09 run was not inspected this session

### Tertiary (LOW confidence)
- None.

## Metadata

**Confidence breakdown:**
- Defect mechanism & class rates: HIGH — reproduced against the verbatim function; reds and greens measured, not inferred
- Fix shape: HIGH — the candidate was executed against all four classes with slowed `open` and `unlink`
- Baseline/anchor equivalence: HIGH — git blob + function-diff equality at both refs
- CI attribution (A2): MEDIUM/LOW — the margin is proven; the *cause* of CI exceeding it must be confirmed by the D-09 instrumented run
- Process/budget rules (A3): MEDIUM — sealed contract read verbatim; the reopened cycle's diagnosis cap is an owner-facing gap
- Pitfalls: HIGH — each maps to a cited line or a measured result

**Research date:** 2026-12-08
**Valid until:** 2027-01-07 (stable, dependency-free seam; re-verify the three blob hashes if any product commit lands before planning)
