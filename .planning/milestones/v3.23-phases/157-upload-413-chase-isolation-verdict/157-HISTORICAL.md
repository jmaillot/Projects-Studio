# 157-HISTORICAL.md — Upload 413 historical provenance (Phase 157, Plan 157-01 Task 157-01-01)

Rules: [PROTOCOL.md](../../milestones/v3.23-phases/154-evidence-intake-proof-protocol/evidence/PROTOCOL.md) (P4 first-attempt retention, P5 experiment rows, P8 citation).
Records: [FLK-06.md](../../milestones/v3.23-phases/154-evidence-intake-proof-protocol/evidence/FLK-06.md) (root cause) · [UPL-01.md](../../milestones/v3.23-phases/154-evidence-intake-proof-protocol/evidence/UPL-01.md) (isolation verdict).
This file preserves reviewed excerpts, primary identifiers and raw-source hashes **before** any experiment. It does not rerun CI, does not rewrite the frozen intake, and grants **zero attempt credit** (P4).

Frozen: 2026-12-06T20:22:35Z (execution start) · retrieval re-verified 2026-12-06 ~20:2xZ.

## 1. Primary observations (immutable, first attempt, P4)

| Role | Run / job / attempt | SHA | Ref/event | Outcome at the named case |
|---|---|---|---|---|
| **Red** | main CI run `47573795758`, build job `145842410868`, attempt 1 | `55e6289637e8cf9129666294767f69ce5e0696c5` | push → `main` | ✖ `uploadTooLarge 413: oversize upload rejected mid-stream with its stable code, partial file unlinked, server alive` (504.698151ms) — `npm test` exit 1 |
| **Green** | tag CI run `47573795731`, build job `145842410680`, attempt 1 | `55e6289637e8cf9129666294767f69ce5e0696c5` (identical bytes) | push → `v3.21.9` | ✔ same named case green (504.203085ms); all jobs green |

- Primary URLs: [red job](https://github.com/jmaillot/Projects-Studio/actions/runs/47573795758/job/145842410868) · [tag job](https://github.com/jmaillot/Projects-Studio/actions/runs/47573795731/job/145842410680).
- The two runs are kept as **separate first-attempt observations**. The same-SHA contrast is divergence provenance only — never isolation evidence, never proof (D-04; UPL-01 non-evidence rules).
- Later outcomes never relabel either row (P4).

## 2. Raw-source hashes (retrieved 2026-12-06 via `gh run view … --log[-failed]`; CLI renderings, not upstream zip hashes)

| Artifact | SHA-256 | Re-verified |
|---|---|---|
| Red build job, `--log-failed` (3601 lines) | `dc1df0eccdfdd59cc32ec41bafa13874fab99c6b5df911086461bd2386f06079` | ✅ 2026-12-06, byte-identical to 157-RESEARCH.md |
| Red build job, full `--log` (3871 lines) | `37220741d339a1630b613fb2a07d269a61d05d0244964c3f38793652283bab63` | ✅ 2026-12-06, byte-identical |
| Tag build job, full `--log` (3865 lines) | `1dc9672069f3879cd2b3e8dcdaa8a2aa8a0c484f6c619dbc9d646828d150127a` | ✅ 2026-12-06, byte-identical |
| Raw log-prefixed excerpt, red `--log-failed` lines 3580–3598 (verbatim, including `build<TAB>Run npm test<TAB><ts>` prefixes) | `cd0014b34e6c934fbde30bded625e9fdc6e307f4d955a29eacc840732ca26e06` | ✅ 2026-12-06 |
| Reviewed stripped rendering of the same excerpt (§3 below, UTF-8, trailing newline) | `f33f971f2639dc2df70768cfbaca6734351a3824add969948089651f887c33fc` | computed from the §3 bytes |

**Retrieval status:** the original CLI renderings **were** retrievable again on 2026-12-06 and all three raw hashes matched 157-RESEARCH.md byte-identically. The raw copies themselves stay **private scratch, not durable** (T-157-02); the durable record is exactly the hashes above plus the reviewed excerpt below. If GitHub retires these logs, the hashes above remain the identity anchors and §3 remains the reviewed rendering.

## 3. Reviewed failure excerpt (red job `145842410868`, `--log-failed` lines 3580–3598, log prefixes stripped)

```text
test at test/upload.test.mjs:36:1
✖ uploadTooLarge 413: oversize upload rejected mid-stream with its stable code, partial file unlinked, server alive (504.698151ms)
AssertionError [ERR_ASSERTION]: Expected values to be strictly deep-equal:
at TestContext.<anonymous> (file:///home/runner/work/Projects-Studio/Projects-Studio/test/upload.test.mjs:53:12)
actual: [ '841c0f94-b580-4af1-86d3-3f5b440527be' ],
expected: [],
operator: 'deepStrictEqual',
```

Full context lines 3576–3579 additionally show `✖ failing tests:` and the `duration_ms 507112.946441` wall of the whole suite; line 3599+ shows the assertion object (`generatedMessage: true, code: 'ERR_ASSERTION', … diff: 'simple'`) and `##[error]Process completed with exit code 1.`

## 4. Runtime / load conditions (both runs, from the logs)

- Runner: `Image: ubuntu-26.04`, image **Version `20261111.635`** (⚠ 157-RESEARCH.md recorded `20261129.15.1`; the re-downloaded logs show `20261111.635` on both runs — this file records the **verified** value).
- Node `v24.22.3`, npm `11.19.1` (both runs, `actions/setup-node@v7` step).
- Command: `node --test --test-concurrency=2 --test-timeout=120000 test/*.test.mjs` (via `npm test`, `projects-studio@3.21.9`).
- Whole-suite duration: 507112.946441 ms (red); named case itself: 504.698151 ms red / 504.203085 ms green.
- **Limit:** identical image/runtime labels do not identify the causal schedule; CI load shape is not locally reconstructable byte-for-byte.

## 5. Historical-to-anchor source comparison (limits, not presumed parity)

- `git diff 55e62896 91f0fc8f -- server.js` → **empty**; `uploadBinary`/`handleUpload` bytes are identical at the historical red SHA and the milestone anchor `91f0fc8f17d33a61ff33d4a0232fbc09da882537`.
- Enumerated seam files `test/upload.test.mjs`, `test/helpers/server.mjs`, `.nvmrc`, `.github/workflows/ci.yml`: **byte-identical** `55e62896 → 91f0fc8f`. `package.json` differs **only** in `version` (`3.21.9` → `3.22.1`).
- **Whole-tree limit:** the full non-planning tree at `55e62896` vs `91f0fc8f` differs materially (80 files, ~4637 insertions). Parity is therefore attested **for the upload seam files enumerated above only** — never for the tree as a whole. The anchor checkout used for capture is `91f0fc8f`, not `55e62896`; historical bytes are provenance, not the anchor (P4/D-07).

## 6. Stage classification from the excerpt (client-observed only)

The red failure is an `ERR_ASSERTION` **at `test/upload.test.mjs:53:12`** — the immediate `files/` directory read asserting `[]`, whose actual operand was one leftover file (`841c0f94-b580-4af1-86d3-3f5b440527be`). Because the test executes strictly in order, the excerpt **proves these earlier stages passed on that invocation**: server boot, login (status 200), the raw 2 MiB upload fetch resolved, status-413 assertion, response JSON parse, `data.code === 'uploadTooLarge'`, `data.error === 'Upload too large'`. The same-child `/api/health` probe was **never reached** (the test aborted at line 53; no health request exists on that path — it is `not reached`, not failed, not green).

**Stage bounds — what the excerpt cannot say (P5 honesty):**

- It cannot distinguish **pending unlink at the read** (fire-and-forget `fs.unlink` still in flight) from **unlink failure** (callback delivered an error) from **unlink callback completed before the read with the file still present** (writer/stream-open ordering). Those alternatives require a joined server-side chronology (overflow → writer open/destroy/close/error → unlink invoked/callback → response send vs the client directory read) — the excerpt has no server-side timing at all.
- It cannot say why the identical-byte tag run passed (schedule/load causality), and it is not an isolation observation (UPL-01).
- A lifecycle mechanism claimed from this excerpt alone is **invalid**; the discriminator must run on a captured real attempt (D-01/D-05), with the historical excerpt used only for **offline stage classification** (Task 157-01-02).

## 7. Retention statement (P4)

- The red at run `47573795758` remains the first-attempt outcome regardless of any green anywhere; nothing in this file relabels it.
- The frozen Phase 154 intake rows in FLK-06.md/UPL-01.md (including their "not recorded in cited archive" statements) are unchanged; this file is an **append-only provenance supplement** (retrieved coordinates, hashes, reviewed excerpt, runtime, limits).
- Zero diagnosis/proof credit is claimed by this record: hashes, downloads and diffs are read-only observations, not attempts.

## 8. Offline comparison vs the first captured outcome (appended 2026-12-06, task 157-01-02 — D-07)

Produced by `driver.mjs compare-historical` (read-only, no second fixture invocation, zero
attempt credit) and verified by `driver.mjs controls` (49 controls) + `driver.mjs
audit-calibration` / `--boundary FLK-06` (both `CALIBRATION_AUDIT_OK`).

**Coordinate separation (no conflation):**

| | Historical CI coordinate | Captured anchor coordinate |
|---|---|---|
| Identity | SHA `55e62896…` — runs 47573795758 (red) / 47573795731 (green, provenance only) | anchor `91f0fc8f…`, slot C1-I01, source `captured-attempt` |
| Runtime | ubuntu-26.04 GH runner, node v24.22.3, CI load | local linux, node v24.21.0 (frozen condition of record) |
| Upload seam bytes | identical | identical (attested in §5) |

**Stage mapping (classification only, no mechanism claim):**

- Historical red: `red@cleanup-assert` — `AssertionError [ERR_ASSERTION] deepStrictEqual` at
  `test/upload.test.mjs:53:12`, operand = one leftover uuid-named file, health **not reached**;
  boot/login/fetch/status/json/code/error proven passed before it on that invocation.
- Captured C1-I01: `pass@health-ok` — files/ empty at the read (`no-leftover`, with witnesses:
  unlink invoked + clean callback + writer-open), health reached, exact unskipped TAP line,
  one test.

**Separation enforced (D-07):** the excerpt yields STAGE classification only. The lifecycle
discriminator — `unlink-pending-at-read` vs `unlink-failed` vs
`unlink-callback-before-read-leftover` — is **not testable** on it; each alternative requires a
*different* joined server-side observation (chronology + callback result + writer witnesses).
Controls C28/C29 lock this: the excerpt shape alone classifies `indeterminate-child-not-joined`,
never a mechanism.

**Evidence limits (frozen honesty rules):**

1. The captured **pass does NOT disprove** the historical mechanism (frozen criteria: greens
   never disprove). It establishes only non-manifestation under the frozen local conditions of
   that single invocation.
2. The same-SHA tag green is provenance only (P4/D-04): it never relabels the red and never
   qualifies an attempt.
3. Ambiguous joins stay indeterminate even when captured: timestamp ties (< 5 ms), absent
   callbacks with sub-5 ms gaps, unjoined children, invalid bases.
4. The environment delta (runner vs local, node 24.22.3 vs 24.21.0, CI load shape) is a
   fidelity limit — identical seam bytes do not imply identical schedules.
5. The real CI red is retained unchanged (P4): nothing in this comparison reclassifies it.

## 9. Plan 157-02 outcome + owner decision pointer (appended 2026-12-06, task 157-02-02)

- The bounded 31-slot diagnosis budget ran to `budget-exhaustion` with **zero reds captured** (30/30 isolated eligible passes; C2-L01 loaded replay eligible pass 3384/3351/0/33, exit 0; companion overlap witnessed). Full accounting and derived routes: [157-ROUTE.md](157-ROUTE.md) §"Plan 157-02". Attempts ledger: `evidence/attempts.jsonl` (100 rows) + per-slot `evidence/diagnosis-*.json`.
- **UPL-01 closed separately** as `not reproduced in 30 isolated attempts` (D-15 negative path) — does not affect this record.
- **FLK-06 owner decision DEC-157-02-FLK-06 — keep-open** (@jmaillot, 2026-12-06T21:21:29Z): NOT-FIXED, zero proof credit, fix and exception routes both unavailable (D-04 bars unmet), cause class not-yet-declared; reopening trigger recorded verbatim in 157-ROUTE.md §"Owner decisions" and on [FLK-06.md](../../milestones/v3.23-phases/154-evidence-intake-proof-protocol/evidence/FLK-06.md).
- The historical stage classification (§6) and its stage bounds are unchanged; the same-SHA tag green (run 47573795731) remains provenance only.
