---
phase: 164-flk-06-upload-completion-cleanup
reviewed: 2026-12-08T16:24:19Z
depth: deep
files_reviewed: 5
files_reviewed_list:
  - server.js
  - test/upload.test.mjs
  - .github/workflows/ci.yml
  - .planning/phases/164-flk-06-upload-completion-cleanup/diagnostics/driver.mjs
  - .planning/phases/164-flk-06-upload-completion-cleanup/diagnostics/pins.json
findings:
  critical: 0
  major: 6
  minor: 6
  total: 12
status: issues_found
---

# Phase 164: Code Review Report

**Reviewed:** 2026-12-08T16:24:19Z
**Depth:** deep
**Files Reviewed:** 5 (3 product/CI, 2 diagnosis-rig files read as evidence for the CI findings)
**Status:** issues_found

## Summary

The ordered funnel in `uploadBinary` (`server.js:14888-14962`) is directionally sound: it is latched, it awaits writer `close` before the unlink, and the 413 rejection is emitted only after the unlink resolves. `node --test test/upload.test.mjs` is green (18/18, verified), the region is byte-identical to the sealed candidate (`audit anchor` → exit 0), and no absolute path or user id reaches the unlink warning. Two of the three termination classes the phase claims to collapse are genuinely closed.

Six major problems remain. The abandoned-client branch added for D-04 is unreachable on a real client abort — Node's request `error` fires first and wins the shared latch, so aborts still surface as an unkeyed 500 with a full `ERROR` stack, and the 164-05 abort cell passes through the `error` funnel, not the new branch (deleting the branch leaves every test green). A write-stream error (ENOSPC/EIO) still resolves the upload as successful with the full byte count — reproduced against `/dev/full`. The funnel has no settle path when the request was already destroyed before the listeners attach. On the CI side, the new `flk06-diagnosis` job cannot succeed on the current tree: `capture ci` refuses because 164-05 modified `test/upload.test.mjs` after the candidate seal (`audit baseline` → `AUDIT_BASELINE_REFUSED`, exit 1), and re-sealing is forbidden by design — so the job is dead as shipped. Its `if: always()` artifact step then uploads the *committed* 164-03 evidence under this run's name.

**Verified as sound (not findings):**

- WR-05 drain contract survived the reordering. A slow client sending 8 MiB in 64 KiB slices still received a complete `413 {"code":"uploadTooLarge"}` with no leftover file — the reject now fires mid-drain, but Node keeps the connection readable, so the practical contract holds.
- No path/token leak in the loud unlink warning (`basename` + `err.code` only); no TOCTOU on `dest` (uid-scoped destinations, unlink after close, no retry).
- `size > cap` remains strict-greater-than; exact-cap acceptance and cap+1 refusal are pinned per caller.
- Committed CI artifacts (`ci-preload.jsonl`, `ci-run-report.json`) contain no absolute paths, emails or user ids (grep-verified).

## Major Issues

### MJ-01: The abandoned-client 499 branch never fires on a real client abort — aborts still log an unkeyed 500

**File:** `server.js:14948-14960` (with `server.js:15517-15520`)
**Issue:** `req.on('error')` and `req.on('close')` share the single `settled` latch. On a client disconnect Node emits `'error'` (`Error: aborted`, `ECONNRESET`) **before** `'close'`, so `settle(err)` latches with the raw Node error — `err.status` is undefined, the dispatcher treats it as 500, calls `logError(err)` and answers an unkeyed internal error. The 499 shape D-04 documents is unreachable for the case it was written for; it can only fire when `'close'` arrives with no preceding `'error'` (e.g. a server-initiated destroy).

Verified live: four mid-body aborts against a booted server produced four `ERROR Error: aborted` lines (a 499 would never be logged — the dispatcher only logs `status >= 500`) and the directory stayed empty, i.e. the *error* funnel did all the work. Consequence: every browser tab closed mid-upload writes a stack trace at ERROR level (log noise + a false error signal in CI evidence), and the documented 499 discrimination does not exist.

**Fix:**
```js
req.on('error', err => {
  /* Normalize an aborted body to the same 499 shape the close handler
     documents, so the class is observable regardless of which event wins. */
  if (!ended && !overflow && err && !err.status) {
    const aborted = new Error('Upload aborted: client disconnected before the body completed');
    aborted.status = 499;
    aborted.cause = err;
    return settle(aborted);
  }
  settle(err);
});
```

### MJ-02: A write-stream error resolves the upload as successful with the full byte count (silent truncation)

**File:** `server.js:14894` and `server.js:14939-14947`
**Issue:** `out.on('error', () => {})` swallows every WriteStream failure (ENOSPC, EIO, EDQUOT). No funnel path is entered on that error: `closed` resolves, nothing rejects. When the request then ends, `out.end(cb)` runs on the already-destroyed stream, its callback is invoked (with an error that is ignored) and the code resolves `size` — the number of bytes *received*, not bytes durably written. Every caller then proceeds as if the artifact is complete: the file caller answers `200 {id}` for a truncated/empty file, the logo caller may sniff a truncated-but-valid PNG header and store it. The new comment "the ONLY place a termination-path rejection is produced" is therefore wrong: write failures are not a termination path at all.

Reproduced with the funnel logic lifted verbatim (unlink stubbed) writing 300 KiB to `/dev/full`: result `RESOLVED with size = 307200 (no error surfaced)`.

Pre-existing in nature, but this is the function the phase rewrote, and the `closed` gate makes the fix two lines.
**Fix:**
```js
let writeError = null;
out.on('error', err => {
  if (settled) return;            // post-destroy noise, the httpError wins
  writeError = err;
  settle(httpError(500, 'Upload failed while writing to disk', 'uploadWriteFailed'));
});
...
out.end(err => {
  if (settled) return;
  if (err || writeError) return;  // never resolve a short write as success
  settled = true;
  resolve(size);
});
```

### MJ-03: No settle when the request was already destroyed before the listeners attach — hung promise + surviving partial file

**File:** `server.js:14888-14961`
**Issue:** `handleUpload`/`handleLogoUpload` call `uploadBinary` *after* `await requireWorkspace(...)`. If the socket died during that await, the request's `'close'` (and `'error'`) were already emitted; attaching handlers afterwards fires nothing. `fs.createWriteStream(dest)` has already created the file, so the promise never settles, the caller never answers, the empty file stays in `files/` or `logos/` forever and the request/write-stream listeners leak. The same holds for a `req` that is already at `readableEnded` when the function is entered. D-04 states "No partial-file survivor path remains" — that claim is absolute; the code has no guard for the attach-time state.

The window is narrow (my six back-to-back header-then-RST attempts did not hit it — the RST loses to the synchronous continuation after the last `await`), but it widens exactly where it matters: slow `requireWorkspace` under load, pg backend, or a client that gives up while a request is queued. Second face of the same defect: `closed` is a promise with no rejection or timeout, so any stream whose `'close'` never arrives leaves `settle` pending forever with no bound other than Node's `requestTimeout`.
**Fix:**
```js
    req.on('close', () => { ... });
    /* Attach-time state: a request that died (or completed) before we got
       here will emit nothing else — settle now instead of hanging. */
    if (req.destroyed || req.readableEnded) {
      if (req.readableEnded && !overflow) ended = true;
      else if (!ended) {
        const err = new Error('Upload aborted: client disconnected before the body completed');
        err.status = 499;
        settle(err);
      }
    }
```

### MJ-04: The 164-05 abort cell does not exercise the branch it claims to cover (false green)

**File:** `test/upload.test.mjs:551-583`
**Issue:** The comment says the cell "exercises the guarded close path (plain 499, no code literal) that 164-04 added", but the only assertions are "no survivor within 5 s" and "health answers". Both are satisfied by the `'error'` funnel (MJ-01), which is what actually runs. Remove `server.js:14955-14960` entirely and this test still passes — the phase's D-04 deliverable has zero regression coverage, and the green suite actively hides that the new branch is dead. The cell also cannot see the 500/ERROR log that aborts produce today.
**Fix:** assert the observable outcome of the branch, not just absence — e.g. capture `server.output()` after the poll and assert no `status >= 500` error was logged for the abort (that assertion fails today, driving MJ-01), or drive a shape where `'close'` genuinely precedes `'error'` and assert the 499 status is recorded. Add a comment stating which event is expected to win.

### MJ-05: The new `flk06-diagnosis` job cannot succeed on the current tree — the candidate seal pins the test file that 164-05 had to modify

**File:** `.github/workflows/ci.yml:174-198` (evidence: `diagnostics/driver.mjs:1539-1548`, `:218-228`, `diagnostics/pins.json`)
**Issue:** `capture ci` runs `pinsCheck`, which compares the working tree against the sealed candidate block for **both** `PRODUCT_FILES` (`server.js` and `test/upload.test.mjs`). The candidate was sealed at `07b7797b` with `test/upload.test.mjs = 47abea18…`; 164-05 then added the per-caller cells required by D-13, so the file is now `e91f2224…`. `server.js` still matches; the test file does not.

Verified:
```
node driver.mjs audit anchor    → AUDIT_ANCHOR_OK … region sha256=10f5406e0df1        (exit 0)
node driver.mjs audit baseline  → AUDIT_BASELINE_REFUSED: test/upload.test.mjs sha256
                                  mismatch against the sealed candidate block …       (exit 1)
```
`cmdCaptureCI` hits the same `pinsCheck` and exits 1 with a `FATAL` before launching, so a `workflow_dispatch` of this job fails deterministically on `main`; and `seal-candidate` is explicitly one-shot ("re-run seal-candidate is FORBIDDEN"), so the job cannot be repaired by re-sealing either. The integrity gate and the D-13 allowlist requirement contradict each other: sealing a digest of a file that the same phase still has to edit. The whole D-09 surface shipped non-operational.
**Fix:** gate on `server.js` only (the product bytes the chronology judges), leave the test file out of the candidate digest, or re-baseline the candidate one time under an explicit, recorded amendment so that the CI surface is runnable again. Minimum: make the job's failure mode explicit (`audit baseline` in a pre-step, so the reason appears in the job log before the capture step).

### MJ-06: `if: always()` uploads the committed 164-03 evidence under this run's artifact name — evidence conflation

**File:** `.github/workflows/ci.yml:189-198`
**Issue:** The artifact paths point at files that are **committed in the repository** (`.planning/phases/164-…/evidence/ci-run-report.json`, `…/ci-preload.jsonl` — both tracked since `6beeb57c`). With `if: always()`, a dispatch whose capture step fails (which is guaranteed today, MJ-05) still uploads the pre-existing 164-03 report/preload as `flk06-diagnosis-report`. The report even carries `attest.githubRunId = 48085944186` and `githubRef = refs/heads/diagnosis/164-flk06-ci` from the old run, so a reviewer sees a "CI diagnosis artifact" that is not from this run. That is exactly the borrowed-evidence class D-08/SC3 forbids, produced mechanically by the workflow. The static artifact `name:` compounds it (every run looks identical).
**Fix:**
```yaml
      - name: Upload diagnosis report + raw preload JSONL
        if: success()                      # never ship stale committed evidence
        uses: actions/upload-artifact@v7
        with:
          name: flk06-diagnosis-report-${{ github.run_id }}
          path: |
            ${{ runner.temp }}/flk06/*.json
            ${{ runner.temp }}/flk06/*.jsonl
```
and have the capture step write to `${{ runner.temp }}/flk06/` (then the committed evidence files cannot be uploaded by accident), plus an assertion that `outcome.attest.githubRunId === github.run_id` before upload.

## Minor Issues

### MI-01: `settle()`'s success branch is dead code and would resolve a partial size

**File:** `server.js:14920-14928`
**Issue:** No caller passes a falsy `err` — `settle(overflow)` and `settle(err)` are always errors. `else resolve(size)` can only ever be reached by a future misuse, and it would resolve the *received* byte count as if the upload succeeded (the MJ-02 failure shape). Dead branches in a latch hide intent.
**Fix:** drop the `if (err) reject(err); else resolve(size);` fork and always `reject(err)`; let the success path own `resolve`.

### MI-02: The `data` handler guards `overflow` but not `settled`

**File:** `server.js:14929-14937`
**Issue:** After `settle()` has destroyed the stream, any chunk that still arrives is `out.write()`-ed into a destroyed stream; the resulting `ERR_STREAM_DESTROYED` is swallowed by the error no-op and `size` keeps growing with bytes that were never written. Harmless today only because the funnel latched, but it is the same "writes into a dead stream" pattern as MJ-02.
**Fix:** `if (overflow || settled) return;` at the top of the handler.

### MI-03: The abort cell claims "below the cap" but delivers exactly the cap

**File:** `test/upload.test.mjs:557` and `:577`
**Issue:** `MAX_UPLOAD_MB=1` ⇒ cap = 1 048 576; the cell writes `Buffer.alloc(1024 * 1024)` — exactly the cap, not below it. The comment's stated intent ("HALF of it (below the cap — no overflow)") is not what the fixture does, and exactly-at-cap is the one value where a `>=` vs `>` regression would flip the cell's meaning silently.
**Fix:** write a value clearly below the boundary (e.g. 256 KiB) and say so, or keep exactly-cap and add an explicit assertion that no overflow/413 occurred.

### MI-04: Several new cells skip the login-status assertion, failing later as a TypeError

**File:** `test/upload.test.mjs:526`, `:728` (and the `makeRestoreOp` cells via `:544-548`)
**Issue:** `const admin = await login(...)` without `assert.equal(admin.status, 200)` means a broken fixture surfaces as `admin.client.cookie is not a function`, hiding the actual cause. The first cell does assert it, so the file is inconsistent.
**Fix:** add `assert.equal(admin.status, 200, 'admin login');` in every cell that logs in.

### MI-05: `assert.notEqual(res.data.code, …)` dereferences a possibly-null payload

**File:** `test/upload.test.mjs:675`
**Issue:** `restoreUploadFetch` maps a non-JSON/unreadable body to `data: null` (`res.json().catch(() => null)`). The exact-cap half then does `res.data.code`, which throws `TypeError: Cannot read properties of null` if the route ever answers a non-JSON body (e.g. the connection reset the route's drain logic exists to prevent) — a confusing failure for the very cell whose point is "not a 413".
**Fix:** `assert.equal(res.data?.code !== 'uploadTooLarge', true)` or `assert.notEqual(res.data?.code, 'uploadTooLarge')` with an explicit `assert.ok(res.data, 'JSON refusal body expected')`.

### MI-06: The loud unlink failure (D-03/SC1) has no product-level regression test

**File:** `test/upload.test.mjs` (section added at `:470-754`), `server.js:14902-14910`
**Issue:** "Non-ENOENT unlink failure is loud but response-invariant" is proven only by the diagnosis rig, which forces EBUSY through a `NODE_OPTIONS --preload` knob (`GSD_164_UNLINK_FAIL_CODE`). No test in the allowlisted seam would fail if the `logWarn` line were deleted, demoted to debug, or if the response changed shape. The requirement is a product behaviour, so its regression guard should live in the product test seam, not only in a disposable capture rig.
**Fix:** add a cell that preloads a tiny fault injector (or `--import` the existing preload with `GSD_164_UNLINK_FAIL_CODE=EBUSY`), triggers an overflow, and asserts: 413 + `uploadTooLarge`, exactly one warn line mentioning the basename and code, and no absolute path or user id in it.

---

_Reviewed: 2026-12-08T16:24:19Z_
_Reviewer: gsd-code-reviewer (adversarial)_
_Depth: deep_