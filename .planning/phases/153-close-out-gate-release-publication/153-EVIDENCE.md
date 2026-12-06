# Phase 153 Evidence Ledger — Plan 01 (Local Qualification + WAL Witness)

Single serial evidence file per D-12. Every gate's result recorded here before moving to the next. No ref published from this plan.

## 0. Frozen candidate coordinates

| Coordinate | Value |
|---|---|
| Phase-entry HEAD | `48553e45b064016701a66587beadebac41822aa4` |
| Milestone anchor (peeled `v3.21.5`) | `f326fde1faa547926ad5969b0964067ca6ff9b2f` |
| Freshly fetched `origin/main` (2026-12-06, pre-work) | `b96da02d8a269be0b53c1b2661741b6ac4f5bb1b` |
| Local vs origin/main | 19 ahead, 0 behind (fast-forwardable) |
| Latest version-sorted local tag at entry | `v3.21.9` |
| `v3.22` availability probe | Local: absent. Remote: `git ls-remote --exit-code origin refs/tags/v3.22` → exit 2 (**no match**, re-verified after the freeze — status 2, not an auth/transport failure) |
| **Frozen candidate SHA** | **`feefd23bc89e2b1f714a3b557de7074cfdb407f3`** |
| Candidate commit message | `feat(153-01): freeze v3.22.0 release candidate — synchronized four-surface identity` |
| Candidate four-file diff | `package.json` + `package-lock.json` (exactly two version fields, `npm version 3.22.0 --no-git-tag-version`, no resolution changes) · `test/release-identity.test.mjs` (pin + message 3.21.9 → 3.22.0) · `CHANGELOG.md` (consolidated 3.22.0 entry per D-03/D-09/D-10) |
| Intended tag annotation (NOT created; no tag write in this plan) | `v3.22 — Projects Studio 3.22.0: wiki UX + flake stabilization + evidence-backed close-out (Phases 148–153). Tagged at the exact measured candidate after close-out gate approval per D-05/D-06.` |

### Preflight (task 153-01-01 step 1)

| Guard | Observed |
|---|---|
| Tree clean at entry | yes (`git status --short` empty) |
| Work integrated | HEAD at phase-entry docs tip, all phase-148..152 work in history |
| Node matches `.nvmrc` | `v24.21.0` / npm `11.19.0` vs `.nvmrc` = `24`, engines `>=24` |
| Locked tooling | existing install reused; no new packages, no resolution changes (T-153-SC) |
| Disk bytes | `/tmp` tmpfs 7.5G total, 4.2G free |
| Disk inodes | 913153 free |
| Competing suites | none (`pgrep -af "node --test"` matched only the probing shell itself) |
| Loopback isolation | fixtures bind ephemeral 127.0.0.1 ports; no fixture port collisions observed at entry |
| Shared fixtures | untouched — no cleanup performed |
| Owned scratch dir | `/tmp/opencode/phase153-wal.1115Dz` (`mktemp -d /tmp/opencode/phase153-wal.XXXXXX`, out-of-tree, private). Scratch is not durable evidence; sanitized results are recorded here. |
| Quick identity verifier (post-freeze, at candidate) | `node --test test/release-identity.test.mjs` → 2/2 pass, exit 0 |

## 1. Undisturbed local standard suite (the single qualifying run, D-07)

- **Tested SHA:** `feefd23bc89e2b1f714a3b557de7074cfdb407f3` (frozen candidate; `git rev-parse HEAD` == candidate verified immediately before and after the run; zero product drift, clean tree)
- **Command:** plain `npm test` (= `node --test --test-concurrency=2 --test-timeout=120000 test/*.test.mjs`), no selectors, no alternate reporter, no timeout/concurrency changes, no retries, no opt-in service/WAL variables, exit status not piped away. Run exactly **once** — no rerun to replace the result (D-07 single sampling).
- **Window (UTC):** 2026-12-06T09:07:12Z → 2026-12-06T09:16:02Z (duration 529.3 s, matching the historical close-out precedent)
- **Process exit:** `0`
- **Runtime:** Node `v24.21.0`, npm `11.19.0`
- **Raw output:** owned scratch `/tmp/opencode/phase153-wal.1115Dz/npm-test-full.log` (not durable; sanitized evidence below)

| Triple | Prior record (Phase 147 close-out, `f326fde1`) | Observed at candidate | Verdict |
|---|---|---|---|
| Tests | 3371 | **3384** | ≥3371 ✅ |
| Pass | 3339 | **3351** | ≥3339 ✅ |
| Fail | 0 | **0** | ✅ |
| Cancelled | 0 | **0** | ✅ |
| Todo | 0 | **0** | ✅ |
| Skipped | 32 | **33** | reconciled below (D-01) |

### Named-case outcomes (read from the run log, not inferred from the footer)

| Named case | Requirement | Observed |
|---|---|---|
| `89-05 DR route phrase matrix: missing / wrong / near-miss confirmPhrase → keyed confirmPhraseMismatch, ZERO state change (D-89-27/P8); exact RESTORE-INSTANCE triggers — on a fresh boot, refused attempts consume throttle tries (D-89-22)` | FLK-02 | ✔ pass under normal suite load — the D-89 site is **quiet in this run**; the historical red alone is not a new recurrence, and no new red occurred. Diagnosed-and-retained status unchanged. |
| `T2: the same code is refused on replay — the per-factor last_step guard (D-10)` | FLK-01 | ✔ pass (replay) |
| `T2b: a code from the NEXT step after a step-N login is genuinely fresh — the guard rejects consumed steps, not codes (D-04)` | FLK-01 | ✔ pass (contrast) |
| `dead-mapping survival: the mapping row SURVIVES workspace deletion and the reboot WARNS naming the pair (D-82-6)` | T2 groups-config seam (watch #1) | ✔ pass — no `EADDRINUSE` anywhere in the log |
| `89-05 overwrite route outbox gate` + `89-05 DR route CR regression … releases the restore_lock` | restore lock/outbox seams (watches #2/#3) | ✔ pass — no `claims.length 0 !== 2`, no restore-lock wedge |
| `uploadTooLarge 413: oversize upload rejected mid-stream with its stable code, partial file unlinked, server alive` | upload seam (watch #4) | ✔ pass — no red at the seam (recurrence watch stays open per D-13; a pass here is observation, not isolation proof) |
| Backup/restore/export storage-regression families | STO-02 | ✔ pass — zero `✖` failure marks in the entire run log |

**Watch-seam recurrence check:** zero recurrences in this run — no `EADDRINUSE`, no outbox-claim mismatch, no restore-lock wedge, no upload 413 red. D-89 did not recur. The run is green end-to-end; no hold condition triggered (D-07).

### Skip-identity reconciliation (D-01 / D-12)

- **Baseline extraction:** 32 `# SKIP` lines from the `build` job (`145678851661`) of CI run [`47521561058`](https://github.com/jmaillot/Projects-Studio/actions/runs/47521561058) (verified `headSha f326fde1…` = peeled `v3.21.5`, `headBranch v3.21.5`, conclusion success). Extraction count **32 == footer `skipped 32`** (footer 3371/3339/0/32/0/0). ✅
- **Candidate extraction:** 33 `# SKIP` lines from the local qualifying log. Extraction count **33 == footer `skipped 33`**. ✅
- **Normalization:** reporter `﹣ ` prefix and `(…ms)` timing stripped only; names and multiplicities preserved verbatim (`LC_ALL=C sort`; all identities have multiplicity 1 in both inventories).
- **Sorted multiset diff:** exactly **one** added line, zero removals, zero renames:
  `WAL visibility trace: 147 held-upload replay, fresh-vs-held two-process comparison, N-run driver (D-01/D-02, N=20)` — the named intentional default-off `GSD_WAL_TRACE` harness skip. No unexplained removal, rename, or new skip.
- **Verdict: PASS** — base count 32 (unchanged multiset) + that one named skip = 33. Criterion 1 amendment per D-01 recorded in task 153-01-02 below.
- CI run `47576888671` is retained as a retrospective cross-check reference only; it is **not** candidate proof.

## 2. Independent WAL witness subgate (STO-01, task 153-01-02)

Immediately following the standard suite, as a separate bounded subgate (D-12), at the same candidate.

- **Provenance guard:** historical trace intact — `wal-trace-runs.jsonl` = 24 rows, `wal-trace-runs-concurrency2.jsonl` = 20 rows (44 rows incl. four controls; 40 faithful-replay attempts preserved), and `git diff --exit-code feefd23b -- W1 W2` clean (guard exit 0). The Phase 151 trace and the Phase 152 five witnesses remain untouched history. Product bytes at execution HEAD verified equal to candidate (`git diff --exit-code candidate -- . ':!.planning'` clean — the only local commits since the freeze are `.planning` evidence/roadmap docs).
- **Exact command (run once, no rerun):** `GSD_WAL_TRACE=1 GSD_WAL_TRACE_RUNS=5 GSD_WAL_TRACE_OUT="$SCRATCH/runs.jsonl" GSD_WAL_TRACE_HOLD_MS=0 GSD_WAL_TRACE_HELD_MODE=tx node --test test/wal-visibility-trace.test.mjs >"$SCRATCH/tap.log" 2>&1` — `$SCRATCH` = fresh owned out-of-tree `/tmp/opencode/phase153-wal-witness.kMLhTg` (never pointing at the historical JSONL).
- **Process exit:** `0` (2026-12-06T09:18:02Z UTC)
- **Independent JSONL validation (strict, not driver-exit-dependent):** 5 rows parsed; sequential `run` 1–5; `writerApiConfirmedRow === true`, `writerApiConfirmedCount === 1`; `freshReaderSawCommittedRow === true`, `freshReader.count === 1`, `freshReader.journal_mode === 'wal'`; `rollbackControlClean === true`, `rollbackControl.freshReaderCount === 0`; `heldReader.heldReRead === 0`, `heldReader.afterTxEnd === 1`; `outcome === 'normal'`; `postHocCheckpoint` present. **Result: 5/5 controls validated** (inline `node:assert/strict` validator, exit 0).

| Run | Writer API confirmed | Fresh reader count | Journal mode | Rollback control (fresh count) | Held snapshot 0→1 after tx end | Outcome | Post-hoc checkpoint |
|---|---|---|---|---|---|---|---|
| 1 | 1 | 1 | wal | 0 | 0 / 1 | normal | `{busy:0, log:0, checkpointed:0, wal}` |
| 2 | 1 | 1 | wal | 0 | 0 / 1 | normal | `{busy:0, log:0, checkpointed:0, wal}` |
| 3 | 1 | 1 | wal | 0 | 0 / 1 | normal | `{busy:0, log:0, checkpointed:0, wal}` |
| 4 | 1 | 1 | wal | 0 | 0 / 1 | normal | `{busy:0, log:0, checkpointed:0, wal}` |
| 5 | 1 | 1 | wal | 0 | 0 / 1 | normal | `{busy:0, log:0, checkpointed:0, wal}` |

- **Timing/order proof (all five runs):** `writerConfirmedAt ≤ freshProbedAt ≤ heldProbedAt ≤ totalMs` asserted and observed (e.g. run 1: 3270 ≤ 3317 ≤ 3342 ≤ 3823). The committed row was visible to the fresh reader **before** any checkpoint; the only harness checkpoint is post-hoc, after both observations, while the writer remains alive — no checkpoint was introduced as a remedy and none is attributed visibility.
- **Verdict: PASS** — zero reproductions of application-level WAL invisibility on the release candidate; STO-01's evidence-backed refutation holds on the combined versioned tree; STO-02 remains **no adapter change required** (no adapter/pg/schema change made or revisited; the conditional correction branch stays N/A).
- **D-13 carry:** upload-failure isolation status remains **`isolated-result-unknown`** — recorded as a named watch routed to the next milestone; no new upload isolation was attempted in this plan. The suite's passing `uploadTooLarge 413` case is an observation under normal load, not isolation proof.

**Plan 01 verdict: both subgates green at the frozen candidate `feefd23bc89e2b1f714a3b557de7074cfdb407f3`. No red, no hold, no ref published. Handoff to 153-02 (wiki fences) proceeds on this ledger.**




## 3. Wiki byte parity on the real HTTP surface + 10× browser fence (WUX-01/WUX-02, task 153-02-01)

Executed serially after §1/§2, per D-12. Baseline = peeled `v3.21.5` `f326fde1faa547926ad5969b0964067ca6ff9b2f` (last shipped pre-148 renderer, the milestone anchor — per 153-01, NOT the pre-145 pin). Candidate = frozen `feefd23bc89e2b1f714a3b557de7074cfdb407f3`. Everything ran in owned scratch `/tmp/opencode/phase153-wikigate.9d1B2B`; separate detached baseline/candidate worktrees created and removed per invocation (no tracked script, no repo edits).

### 3a. Collector provenance

- Adapted from the Phase 145 embedded collector (`145-01-PLAN.md:126–274`), saved at `$SCRATCH/render-gate.sh` — final source embedded verbatim in §3e below. Script SHA-256 (final, the one that produced the PASS): `1e61eb5d2167d388f9d39d91e937f82e55aeae094c512dd6587734946d79638e`. Intermediate buggy revision `6721a7cb8d0e47eba4dd1e43f84744a5e89e27a5af67e81eb7ec5d3b2d03aa09` (see 3c).
- Semantic lock gate (replaces 145's raw `cmp`): strips ONLY root `version` + `packages[''].version` from anchor/candidate/active-tree locks, then requires full equality → matched, so existing locked `node_modules` were symlinked into both detached checkouts (zero installs, T-153-SC).
- `REPLAY=1` used on the `before` call only (bypasses the pre-edit active-tree check only; product bytes at execution HEAD were separately verified equal to candidate: `git diff --exit-code feefd23b -- . ':!.planning'` clean).

### 3b. Route manifest + HTTP collection

| Check | Observed |
|---|---|
| Manifest derivation | 31 explicit slugs per locale (incl. `index`) from each committed tree (`git ls-tree` vs worktree corpus asserted equal), + 2 slash aliases, + 2 `/nope-no-such-page` probes |
| Manifest equality | before/candidate inventories `deepEqual` ✅ (66 unique routes) |
| Statuses | **64 × HTTP 200, 2 × HTTP 404** on both trees; `redirect: 'manual'` (no following — any 3xx would have failed the exact-status assert) |
| Content type | `text/html` on all 66 responses ✅ |
| Chrome | `<article class="wiki-content">` + `wiki-sidebar` on all 66 ✅ |
| 404 pages | localized `<h1>Page introuvable</h1>` / `<h1>Page not found</h1>` + `wiki-lang-switch--disabled … aria-disabled="true"` on both ✅ |
| Collection window (UTC) | before capture complete 09:23:30Z; green compare 09:23:55Z (anonymous loopback, `accept-encoding: identity`, ephemeral ports) |

### 3c. Carve-out comparison (Phase 148 sanctioned deltas only)

- Fragment provenance asserted from the two Git trees before comparing: baseline `wiki-site.js` carries the plain `#wiki-search-results` div exactly once and never the `aria-live` literal; candidate carries the ` aria-live="polite"` literal exactly once; baseline `server.js` has no `crumbHomeLabel`/slug-sentence construction; candidate has both (148 audit).
- Per-body occurrence counts asserted on BOTH sides (baseline: plain shell 1×, aria-live 0×; candidate: aria-live 1×; 404s additionally: empty crumb 1× baseline / named crumb 1× candidate, slug paragraph exactly once and only directly after the 404 `<h1>`).
- Literal byte splices only — no whitespace/DOM/global attribute normalization.
- **Verdict: PASS** — 66/66 normalized bodies byte-equal (`attributeDeltas: 66, audited404Deltas: 2, mismatches: []`), rejecting every other byte. Raw per-route SHA-256 maps: §3d (both sides).

**Harness deviation (recorded, not masked):** the FIRST compare run (09:23:32Z, script `6721a7cb…`) returned FAIL with two residual mismatches — `/wiki/en/nope-no-such-page` (cand 5117 vs base 5113 bytes, first diff 4456) and `/wiki/fr/nope-no-such-page` (5260 vs 5253, first diff 4587). Root cause: a comparator bug in my adapted collector — the crumb fragment counts were asserted but the crumb byte splice was never applied (shell + slug-paragraph splices were). The diffs showed exactly the sanctioned 148 crumb fragments, proving the CANDIDATE bytes were correct and the COMPARATOR incomplete. First result preserved and diagnosed before any re-run; comparator fixed (final SHA above); baseline `before` capture immutable throughout; compare re-run → green. No candidate byte was ever altered, no scope changed. (Rule 1 auto-fix, documented in 153-02-SUMMARY.)

Concrete route deltas (the only two non-attribute deltas allowed):

| Route | Candidate fragment (reversed) | Baseline fragment (restored) |
|---|---|---|
| `/wiki/en/nope-no-such-page` | `<a href="/wiki/en/">Home</a>` + `<p>The page /wiki/en/nope-no-such-page does not exist.</p>\n` | `<a href="/wiki/en/"></a>` (no paragraph) |
| `/wiki/fr/nope-no-such-page` | `<a href="/wiki/fr/">Accueil</a>` + `<p>La page /wiki/fr/nope-no-such-page n’existe pas.</p>\n` (U+2019) | `<a href="/wiki/fr/"></a>` (no paragraph) |

Plus the shell attribute on ALL 66 bodies: ` …id="wiki-search-results" aria-live="polite"></div>` → ` …id="wiki-search-results"></div>`.

### 3d. Raw SHA-256 per route (baseline f326fde1 / candidate feefd23b)

| Route | St | Baseline SHA-256 | Candidate SHA-256 |
|---|---|---|---|
| `/wiki/en/` | 200 | `1112fc29f58860b66c1ccc75c58ce17b779379b0ced186ef6395b9fa842edece` | `57669147edfc0f77cd7d292d79afe5b9289b8970774edfd96a4fccd544db17ae` |
| `/wiki/en/deploy-backup-destinations` | 200 | `6a4ffdabbfd79cebd051b539be3826991008a847cecdce134ac116b126b63023` | `7e6e48a102929ad3cc54c0d937fb96fee7dfd69548480dba145a803319392bd2` |
| `/wiki/en/deploy-backups-restore` | 200 | `676503823dc17e18a62b7478cd1994356756d27860a7ed6af60633ee8b7fe23d` | `a3c9a6ac6f971cd95c51169830512970bfb645383e7d51cc0b8a69bc86c00790` |
| `/wiki/en/deploy-first-run-accounts` | 200 | `c8e2ed2889e318cd04cb54c5f5cbac5f6411b9d61af4555c258cb4d86618b610` | `9463d108e19b1cb62a0826ee76034d4f8124f5e187f421c97c18e68a2858f9c3` |
| `/wiki/en/deploy-key-custody-totp` | 200 | `787ded8b46f203b6bc25faddb09b9d73378cb1cbaeea5321ec955cd540f9af03` | `4f60d2fc75631c7e1452cf5a70f16eb5dc7481e470e0f7c95ca352a62a5d1fda` |
| `/wiki/en/deploy-proxy-dns` | 200 | `b2189356b4f01b33f0f55ab6775641e28c3e76cb016b62c751fb0289ab8e8075` | `c1fc8acfcf7926b4067c711d5bdeb4699f4720c89c108d88f60bcc08325ff7c3` |
| `/wiki/en/deploy-pwa` | 200 | `fdfdf7e52662dbd0508a4123651404b9d9553e50e5f74805e7786ed8dcf0f7c4` | `6128a92ee84dc03a3c431506fc1db3edb339eec5607405053e5836bbe52b30f8` |
| `/wiki/en/deploy-quickstart` | 200 | `a97e3d2b5e2ad23eaff00966c9ae2a951c142e207f0cdad35cf16f2a2c04db44` | `d3eb47c2e9fee5be0a6d871df345d366136d61802dae7124d6b8e05df1ab277d` |
| `/wiki/en/deploy-sso-oidc` | 200 | `69bba6584dbf43ae166ed3296f1778ca8c70e04baf8b51a29ebc103b3a01f1aa` | `8c4f6b0454566b6d6efecf21795059ddde817a0f9ae4b7af85ab453ccea004c9` |
| `/wiki/en/deploy-troubleshooting-limits` | 200 | `b6db1610a18d95c2081edb9979e6ff19ff6a3f77504c9f50e2f42c098af43b18` | `218441fb6b85a21978315032fc2db2a6138f7799a5f8491918e7c9526621a983` |
| `/wiki/en/deploy-updates-rollback` | 200 | `8d24a9994c79e9f53414a637f4508cab769e83df7f613096291ffc49c69c0c3b` | `4bd9264e0eb04c3eedea4d5e4e821ca25fb6985047230c2b63286b73de6b0170` |
| `/wiki/en/deploy-vapid-push` | 200 | `657df558ef881a5b40a15531f379d5950c735329eaefbf72d1612dd66dda9c03` | `be9d4cc0712bfd75a0600f34c7a310abb67bc851f6789c46ebd9f24065d30a52` |
| `/wiki/en/deploy-webhooks` | 200 | `cb6e348cc05b04a33d596e5bad58f12da7f42585b9d1de7f04a9ac1cf680d52a` | `81e218b4fe245abecadd564714fe4e8501a58fc8f6c54b2be9837dd824a01397` |
| `/wiki/en/development` | 200 | `68e035c0592664c81ce9ce92a62443b1207564bd2f824d5384262cc339eddfd6` | `24633bef94c92769f796348297da6a599876130ca9f7704c3d83b927523edf84` |
| `/wiki/en/favorites-my-tasks` | 200 | `dd27789eeb24959cc1bc5cf3f673f46fcb7b8de5673a66760df3c53c9e236a1c` | `aba11441eac7b6f386476e8d842c6cb83dfd9f843cde51adb0480c4f7970192f` |
| `/wiki/en/getting-started` | 200 | `21d0fc867865ba9376843b57f0ab074f3246208e72848e8c0caac4d3ef2b12d7` | `9d45f5c33a55f98822940113e302b15752f014ad4154a9096c7ae27ae49caaf8` |
| `/wiki/en/index` | 200 | `1112fc29f58860b66c1ccc75c58ce17b779379b0ced186ef6395b9fa842edece` | `57669147edfc0f77cd7d292d79afe5b9289b8970774edfd96a4fccd544db17ae` |
| `/wiki/en/keyboard-shortcuts` | 200 | `8495e744b4cad74c508f363c7ba0cde4748d342a9aabb0fd11588e2bc0ce15a6` | `5f3417bbd8a0ebf4cb98a7aa1bda35891a5bf40cd78efef449b2eec6624b6332` |
| `/wiki/en/mcp-command-manual` | 200 | `d005548b5cca6f4f0fdda11750d504d1a65f810453f6d749cceb034a4d155e00` | `0c7034228334f2993bc7f1c43c4a3387d2bd3b3ecd5f0708cc040dce62fba1c5` |
| `/wiki/en/mcp-concepts` | 200 | `724f41d02aa0265c405f9cef9e1431a2f727ca5310aab0fdaaa4123b05a977b6` | `e6a04771dbcfdc05c680eaf5af9166a3c7ec1ac92daf9045b365283f9929c3fb` |
| `/wiki/en/mcp-connect-agent` | 200 | `6831a3f467a8dc93e2d21d434b4ecbae45a77c0776c240f6a924d63e375b99cb` | `ec2fbb69e22b5671228eab5fee35ad7ffa16d57b3c89198627839d4db4daa109` |
| `/wiki/en/members-roles` | 200 | `df1e648340407e8728fb7ce0f6046ee0da7581e45292570fe113312793298051` | `fa92fc442f91bdb63b6211097ec9b67eeec74e189f2ea976afdd6e215b4955d5` |
| `/wiki/en/nope-no-such-page` | 404 | `ed7a990a56dcd62512fe6a77622f4d309c7b42c43d03d9d70934c43d1fa95a9a` | `0daeca28f4233b561e4b812653be4355b0a5f21e8f5cecc5d75c4e9fac6135fe` |
| `/wiki/en/notifications-inbox` | 200 | `af2feabb49b0e62ebd3e016078eceb1dde9a8f0ea40d8dfa96bfb75acf74fa99` | `5f90e80bb05e239c49ab12d128d7e6069c1397c9e772877110b49da046950616` |
| `/wiki/en/postgres-backend` | 200 | `a7dfa87bc706e78c5bb37e47aa667473c1c918b8a3530a9892fabd4c49db16a9` | `4c184682cc3c085ac3ba877bd2c3f55c01618f132cedca168083e6e71c6c0647` |
| `/wiki/en/projects-and-views` | 200 | `8599e4642a8409a2a83cf1ee604e5bdbccb4c51292a05f860cdb4487352ea4f1` | `880bb644e024754e8d34a0da934bc072a75d386984a82d0133b1c953bf62a55c` |
| `/wiki/en/pwa-install` | 200 | `d043a59a0f1f703b89d71edfd224a8679d17f72ef89fe203f8e77a8b20abbb68` | `a8b31d2f16608de13959abcac749bfb07cb5d5c3bc4d3d57938fec822dc2a3d7` |
| `/wiki/en/search-command-palette` | 200 | `1e65af4f33cc7fd114b52b9c3f2667536803548bfa8b336575ee1e2a830cb417` | `a7c555817da7c490e1bae66291dd9fa6731fd6385d67b27ef445ef4607900a83` |
| `/wiki/en/settings` | 200 | `8e5a68718260aadff73fa92f965e4e8b96f8a7fe1a30add7da73957702852b50` | `7f096e9e71a8c48a52fc961d9fa8791b724a1be9aebf61073f522729601d17f1` |
| `/wiki/en/tasks` | 200 | `042d51aae5bacc0d45c159781a6f5d33ab2a7247534d36ba3b98706b717b9fb6` | `6ce132b19932fbb0c94e8f1e16fb841412ffb5c2073e334bce22ce1fca14ee63` |
| `/wiki/en/teams` | 200 | `7ea5f47014d6a055217522bea14b8dbc0e1d67812053b33e20bae68d14613deb` | `547d7034502b539b37baab8357db73f2cf185997608a63a09c8f843eb595983a` |
| `/wiki/en/templates` | 200 | `527f4d2f44ef342339dd6eab2be7e8005ae5e8d3d3063a323be1da3c57195a2b` | `3d1f0347b71c1f86a505a629493a832872ccb47ba72d31c94277ba7bdeb2d503` |
| `/wiki/en/workspace-navigation` | 200 | `eed2f8d3ea8debfad637576f0e02157ae1160103f13c304f57328fc17b4ac32f` | `9d89aff47503ffd79785245906a5d2f9e5079602602e7594fc9115c319bf6588` |
| `/wiki/fr/` | 200 | `386fcc0231c94cee43f34ff250688d61aa2d3420678d5089701c3a350319ca67` | `92cba0ccb4d5a31d4b7f39f7f82f7e48b4c77bbe2953d4bd34c18a9c7e4dd42e` |
| `/wiki/fr/deploy-backup-destinations` | 200 | `ab53b403353b43c38ce13693766644970d40f3f10ade8f21b5478ce40f568cb1` | `731dd4874917c7229be155d94e7f3cc4e8b75088934d23d16c34dcb6cf85671e` |
| `/wiki/fr/deploy-backups-restore` | 200 | `b796ce1f9f59ebe895ed1ea1c570a987290379eb0ce849f290d8e9bf6141bd40` | `828d85cde676a131ecc716de8f73c1d221ee3b261e0a9c52eced952b36c73a93` |
| `/wiki/fr/deploy-first-run-accounts` | 200 | `fb3a09c38180fe54dec9521bd461383c4f2830ed8c8cd1890d5ef879ae84db6b` | `aeb352879b44f0d3826ad55ede79c1e14e4da24980ca13ae0bb5cc1af17de0f9` |
| `/wiki/fr/deploy-key-custody-totp` | 200 | `fdf9d2319bf53b2f3ea61559212c9cc742abcee5abebd8422a0ebcb8551e5d1c` | `b609e014dd89e98860e897707e95af8a40eeae594a00903feaae286dbdc966f8` |
| `/wiki/fr/deploy-proxy-dns` | 200 | `b0e5b843637bc87ccd3016162e799c308fb0e35f27297981b404e2da76fff05d` | `8a556b1b2f86ac9cf4937c811717db320e3fa155f3d4d6a411127ada768d44a4` |
| `/wiki/fr/deploy-pwa` | 200 | `baf377d8c7198c170a4ccfcea14128d425e93e043d935b400ffaf32e0c21399d` | `8c50f40ea946e1a07771d5398b0e78dbdcc391b6a0c0f60568c31d284558c5eb` |
| `/wiki/fr/deploy-quickstart` | 200 | `29a0e452f288d70852df8c55dd2c591ae7c23fa3be7f46e81cfe8b395c7d9010` | `8cd826b3585a02f56748058efc081fb14cdbafef7c2bae257802ff8c2da06ff0` |
| `/wiki/fr/deploy-sso-oidc` | 200 | `7a069a3e3960163d149f8d2116e97a5bc41cbd10f1b7277ec7639606308e3f7e` | `f8f3d71ae567a6cddb3734d9ad8543211443f2138e17bc16d3b7dd4161e3f74a` |
| `/wiki/fr/deploy-troubleshooting-limits` | 200 | `c49c75554fe110d0adea0d4bdd25a2934db61f04335f077d5077800874e05882` | `10ee833d009d2c2a9ac901a1cfe150e9be68d31446627df96e54cc136c0b5f4e` |
| `/wiki/fr/deploy-updates-rollback` | 200 | `a074eed71b2207ef98b1d7733940838ed261c5511685808afd75168b4f1f8305` | `a9f480225116f1a72ccb09985d1ff25c18040f058d51b9b1f424a8eac01338a7` |
| `/wiki/fr/deploy-vapid-push` | 200 | `effec02c36a42c7dce6bf0a4b9a562f52b031eaf090f8420a2fcf72e1945c997` | `f6eb385fdc5986fd738e7e40aa763ac24108c1e3f206141e5183967315a9d11a` |
| `/wiki/fr/deploy-webhooks` | 200 | `d635058fcb0f77035a48bc8084880f342639e356602e028119aa5623b620138c` | `1e0a105d22384c63c469119af8c2b752495ff9e7c75aaa864b0122a955ea909d` |
| `/wiki/fr/development` | 200 | `f8046a337f0c955c357b5670af8b700c68e841e759667d7b7cc63aae72dbc05b` | `936a0ed0591a28f14c0d24e6ff3ffc2634f978fc9bdd93583bb614b3806d03a1` |
| `/wiki/fr/favorites-my-tasks` | 200 | `582962f7556db4c009895cb12783eda1a6202112ba7f11c72d8a3d249b1a8969` | `7b44b4e2a8a8f16d13bc47bd2b616a8b9f041fa0794d9a1b6d4d68223e2f11d1` |
| `/wiki/fr/getting-started` | 200 | `55363b7cf8d24c74d1b50ec823eeb3931b40b775e587ecdce51c7c2a216dbc21` | `13c8b34cd5743276967a513bfb7f090c128706a2553b1d3c93101f85f43b4b73` |
| `/wiki/fr/index` | 200 | `386fcc0231c94cee43f34ff250688d61aa2d3420678d5089701c3a350319ca67` | `92cba0ccb4d5a31d4b7f39f7f82f7e48b4c77bbe2953d4bd34c18a9c7e4dd42e` |
| `/wiki/fr/keyboard-shortcuts` | 200 | `e322ebf24e257ca93914534bea440459446e176c967d7da966fa973033e917c3` | `b9b4111f25c778b2c70c4e358c384c3c4c0d4046e409c6ac139954b35d6da805` |
| `/wiki/fr/mcp-command-manual` | 200 | `969bb79d18adb8d8b4389812d8018960b086c5bf38bf2b4184b91194e7843232` | `9419d015a69ac0db3db9cd95750f8304adbb6f97222841ef44a8d6482646fcbc` |
| `/wiki/fr/mcp-concepts` | 200 | `c776cdcbdf636f052552f0036d4966094f35f4e5ce84cb2c8bc55134ea4b482f` | `7272bab24d9a36ef7cd11364c72f9d2eaa150d13dcf2fb4942d469620c39f051` |
| `/wiki/fr/mcp-connect-agent` | 200 | `a323bde69e02560ae07f182e72c5780b3485e0d811ddcb4a3b60cf05beafc185` | `7bac16b4b651418c28110815825ac90bfd33bbb867f9b4e57dd0cb53349ef040` |
| `/wiki/fr/members-roles` | 200 | `f0cb8ba9fc77c455beea8b796ce2b55465e67af8a85ebb9a22d9e3c2d26a6d74` | `cadcfe8381fe54ecd487ac53801117cce975c2253d292e60f6cf488bae1584b7` |
| `/wiki/fr/nope-no-such-page` | 404 | `7362625128c14369a0851e1b10cbbc7b09ee2480e68b6f731675e21c98feeca3` | `d6be3b1a685d1a92e071b5858ba868c0677fccd676e6df9ec74fed74a3d8b85c` |
| `/wiki/fr/notifications-inbox` | 200 | `524fcacc189083ab421a3c625e1b5e44b3d87d64b51fc6c3f91073228e5e4bee` | `e68197e02ac3160579ad7e326a1287895bab795ac823efbd630780a20ff27734` |
| `/wiki/fr/postgres-backend` | 200 | `6c4b3994e9752da76e95eb47f5a2ffbf365543f0a8babfae925b2f418f92a270` | `a0b99e1d894445d49766c0b89f4d8627ae7a0e0d813ca7eb1701886a52d86544` |
| `/wiki/fr/projects-and-views` | 200 | `8b9d8dcbe42827fbcc2228639f02054a501b52e0563b84454633af6c4bb17f17` | `54bfc3ddd46e8f0d8840a0cea4864b5963f701133c295d4a494943a93be33336` |
| `/wiki/fr/pwa-install` | 200 | `a8444cdf70da9aa120eb9ca74dee80a32c423563a61a661d7ba4f3db858a755a` | `be07a3e036ced2d7a8460656673c265aa9c97d30828d9a1aed31a0ac06523425` |
| `/wiki/fr/search-command-palette` | 200 | `bf998417ff6140bb00aa01aa31b381401013099f41f66920795a5cce45a05747` | `4e6fa9d0fa6d7bcfcb6aca080618447d1d8382facf969b2e443a0213b7bc231b` |
| `/wiki/fr/settings` | 200 | `a8eded5fa741dcce1623f565191ff64ee1e0d6441a1738ace247f23ccdd28e3b` | `aab69cbc3cea9796a35849a852079f323a6c04ac058d094d9441f1c526b2b898` |
| `/wiki/fr/tasks` | 200 | `5477eb6fb1caf5b411d02d799263228fee820a737bbae0731300f68a0dc95c0a` | `46aa154722e34336515061b8131ec0490efda1ac1c278dc1b56cb2912bbf76c7` |
| `/wiki/fr/teams` | 200 | `466f32a1f690b4df35b8d29ad0247a50986582a47bdfb82127d1aac5d578b139` | `588d6070aea472bbe593863be9cdb3990ee15b2407e01f307f5be426db5c8f2f` |
| `/wiki/fr/templates` | 200 | `bb07959b1cc563e2731d2800b04b599c3c0d43d98693f465770e0b4568b60ba3` | `9a9dfc4054e8917e6e2e5e239f4ef71c59c8ba8b16a31df14026d83852f50e19` |
| `/wiki/fr/workspace-navigation` | 200 | `d4bec5584b503d4b0f4c88364108d2aa2f1b1405469c5d07d8cb197b124f5e64` | `ad5bfd541f5b878ab89b99d7c05bdae0ccdbc7c1f0cd31932b519efcb72fbfa0` |

### 3e. Browser fence (fresh build + default gate, same candidate tree)

- Fresh detached candidate checkout at `feefd23b` (clean, `node_modules` symlinked, no inherited build artifacts); `npm run build` 09:24:06Z→09:24:11Z exit 0 (fresh `dist/` built in that tree).
- `npm run e2e:wiki` (default gate — no `--smoke`/`--list`) 09:24:14Z→09:24:44Z, **exit 0**, runner banner: `wiki e2e: mode=gate --repeat-each=10 --retries=0 --workers=1 (staged root: /tmp/wiki-e2e-zrGHWw)`.
- **80/80 passed (29.2s)** — 8 cases × 10 repeats at retries=0, workers=1; zero ✘, zero skipped, zero retries/flakes in the log. Covers both locales, zero-hit empty state + recovery, abort/error recovery, settled/stale search, disabled-switcher unpaired twin, and real 404 breadcrumbs (D-12 browser fence).

**Task 153-02-01 verdict: GREEN** — exact carve-out accounting proven on all 66 real routes, exact candidate identity, 10× zero-retry wiki browser success at `feefd23bc89e2b1f714a3b557de7074cfdb407f3`.

### 3f. Render gate source (verbatim, reproducibility)

```bash
# BEGIN PHASE 153 RENDER GATE (153-02-01 — adapted from the Phase 145 embedded collector)
# Baseline: peeled v3.21.5 f326fde1faa547926ad5969b0964067ca6ff9b2f (last shipped pre-148 renderer,
# the v3.22 milestone anchor). Candidate: frozen feefd23bc89e2b1f714a3b557de7074cfdb407f3.
# Modes: before (capture baseline bodies) | compare (candidate bodies, exact carve-out normalization).
# REPLAY=1 bypasses ONLY the pre-edit active-tree check; never lock, manifest, status or byte checks.
set -euo pipefail
mode=${1:?expected before or compare}
capture=$(realpath "${2:?expected an owned temporary capture directory}")
repo=$(git rev-parse --show-toplevel)
cd "$repo"
anchor=f326fde1faa547926ad5969b0964067ca6ff9b2f
candidate=feefd23bc89e2b1f714a3b557de7074cfdb407f3
work=''
cleanup() {
  if [[ -n "$work" ]]; then
    if [[ -L "$work/tree/node_modules" ]]; then unlink "$work/tree/node_modules"; fi
    if [[ -e "$work/tree/.git" ]]; then
      git worktree remove --force "$work/tree"
    fi
    rmdir "$work"
  fi
}
trap cleanup EXIT
[[ -d "$capture" && -d "$repo/node_modules" ]]
git cat-file -e "$anchor^{commit}"
git cat-file -e "$candidate^{commit}"

# Strict SEMANTIC lock comparison: strip ONLY root `version` and `packages[''].version`
# from both sides, then require full equality before linking the existing locked modules.
# A raw cmp would reject the sanctioned release bump; anything else must NOT share modules.
lock_semantic_eq() {
  node -e '
  const { execFileSync } = require("node:child_process");
  const fs = require("node:fs");
  const read = (src) => {
    const l = JSON.parse(src.startsWith("refs/") || /^[0-9a-f]{40}$/.test(src)
      ? execFileSync("git", ["show", src.replace(/^refs\//, "") + ":package-lock.json"], { encoding: "utf8" })
      : fs.readFileSync(src, "utf8"));
    delete l.version; delete l.packages[""].version;
    return JSON.stringify(l);
  };
  process.stdout.write(read(process.argv[1]) === read(process.argv[2]) ? "1" : "0");
  ' "$1" "$2"
}
[[ "$(lock_semantic_eq "$anchor" "$candidate")" == "1" ]] || { echo "FATAL: version-exempt package-lock mismatch baseline↔candidate — refusing to share node_modules" >&2; exit 3; }
[[ "$(lock_semantic_eq "$candidate" "$repo/package-lock.json")" == "1" ]] || { echo "FATAL: version-exempt package-lock mismatch candidate↔active tree — refusing to share node_modules" >&2; exit 3; }

if [[ "$mode" == before ]]; then
  [[ ! -e "$capture/manifest.json" ]]
  if [[ "${REPLAY:-0}" != 1 ]]; then
    git diff --exit-code "$candidate" -- . ':!.planning'
    [[ -z $(git ls-files --others --exclude-standard -- . ':!.planning') ]]
  fi
  work=$(mktemp -d /tmp/opencode/phase153-tree.XXXXXX)
  git worktree add --quiet --detach "$work/tree" "$anchor"
  ln -s "$repo/node_modules" "$work/tree/node_modules"
  source=$work/tree
  sha=$anchor
else
  [[ "$mode" == compare ]]
  [[ -f "$capture/manifest.json" ]]
  work=$(mktemp -d /tmp/opencode/phase153-tree.XXXXXX)
  git worktree add --quiet --detach "$work/tree" "$candidate"
  ln -s "$repo/node_modules" "$work/tree/node_modules"
  source=$work/tree
  sha=$candidate
fi

env -i PATH="$PATH" HOME="$HOME" TMPDIR=/tmp/opencode TZ=UTC \
  node --input-type=module - "$source" "$capture" "$mode" "$sha" "$anchor" "$candidate" <<'NODE'
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const [root, capture, mode, sha, anchor, candidate] = process.argv.slice(2);
const git = (...args) => execFileSync('git', ['-C', root, ...args], { encoding: 'utf8' });
const show = (t, p) => execFileSync('git', ['-C', root, 'show', `${t}:${p}`], { encoding: 'utf8' });
const count = (h, n) => (n ? h.split(n).length - 1 : 0);
const manifest = join(capture, 'manifest.json');
const routes = [];

/* --- 66-route manifest, derived independently from each committed tree --- */
git('diff', '--exit-code', 'HEAD', '--', 'docs/wiki');
for (const lang of ['en', 'fr']) {
  const dir = 'docs/wiki/' + lang;
  const names = git('ls-tree', '-r', '--name-only', 'HEAD', '--', dir)
    .trim().split('\n').filter(name => name.endsWith('.md')).sort();
  const actual = readdirSync(join(root, dir)).filter(name => name.endsWith('.md'))
    .map(name => dir + '/' + name).sort();
  assert.deepEqual(actual, names, lang + ' working corpus differs from Git');
  assert.equal(names.length, 31, lang + ' slug count');
  for (const name of names) {
    const slug = name.slice(dir.length + 1, -3);
    assert.match(slug, /^[a-z0-9-]+$/);
    routes.push({ route: '/wiki/' + lang + '/' + slug, status: 200 });
  }
  assert.ok(names.includes(dir + '/index.md'));
  routes.push({ route: '/wiki/' + lang + '/', status: 200 });
  routes.push({ route: '/wiki/' + lang + '/nope-no-such-page', status: 404 });
}
routes.sort((a, b) => (a.route < b.route ? -1 : a.route > b.route ? 1 : 0));
assert.equal(routes.length, 66);
assert.equal(new Set(routes.map(({ route }) => route)).size, 66);
assert.equal(routes.filter(({ status }) => status === 200).length, 64);
assert.equal(routes.filter(({ status }) => status === 404).length, 2);

if (mode === 'before') {
  assert.equal(sha, anchor, 'before capture must come from the peeled v3.21.5 anchor');
  writeFileSync(manifest, JSON.stringify({ sha, routes }, null, 2) + '\n', { flag: 'wx' });
} else {
  const stored = JSON.parse(readFileSync(manifest, 'utf8'));
  assert.equal(stored.sha, anchor, 'before capture is not from the peeled v3.21.5 anchor');
  assert.deepEqual(routes, stored.routes, 'before and candidate route inventories differ');
}

/* --- exact carve-out fragments, sourced from the two Git trees (148 audit) --- */
const SHELL_CAND = '<div class="wiki-search-results" id="wiki-search-results" aria-live="polite"></div>';
const SHELL_BASE = '<div class="wiki-search-results" id="wiki-search-results"></div>';
const CRUMB_FULL = lang => `<a href="/wiki/${lang}/">${lang === 'fr' ? 'Accueil' : 'Home'}</a>`;
const CRUMB_EMPTY = lang => `<a href="/wiki/${lang}/"></a>`;
const SLUG_P = (lang, slug) =>
  lang === 'fr'
    ? `<p>La page /wiki/${lang}/${slug} n’existe pas.</p>\n`
    : `<p>The page /wiki/${lang}/${slug} does not exist.</p>\n`;
const H1 = lang => `<h1>${lang === 'fr' ? 'Page introuvable' : 'Page not found'}</h1>\n`;

const siteA = show(anchor, 'src/core/wiki-site.js');
const siteC = show(candidate, 'src/core/wiki-site.js');
assert.equal(count(siteA, SHELL_BASE), 1, 'baseline tree: plain shell literal must appear exactly once');
assert.equal(count(siteA, SHELL_CAND), 0, 'baseline tree must not carry the aria-live shell literal');
assert.equal(count(siteC, SHELL_CAND), 1, 'candidate tree: aria-live shell literal must appear exactly once');
assert.equal(count(siteC, SHELL_BASE), 0, 'candidate tree plain shell literal must be absent');
const serverA = show(anchor, 'server.js');
const serverC = show(candidate, 'server.js');
assert.ok(!serverA.includes('crumbHomeLabel'), 'baseline server must not pass crumbHomeLabel');
assert.ok(serverC.includes("crumbHomeLabel: lang === 'fr' ? 'Accueil' : 'Home'"), 'candidate server crumb opt (148 audit)');
assert.ok(!serverA.includes("'The page /wiki/'") && !serverA.includes("'La page /wiki/'"), 'baseline server has no slug-sentence construction');
assert.ok(serverC.includes("'The page /wiki/'") && serverC.includes("'La page /wiki/'"), 'candidate server slug-sentence construction (148 audit)');

/* --- anonymous owned loopback collection --- */
const { startServer } = await import(pathToFileURL(join(root, 'test/helpers/server.mjs')).href);
const server = await startServer();
const hashes = {};
let compared = 0;
let attrDeltas = 0;
let audited404 = 0;
const mismatches = [];
const normDir = join(capture, 'normalized');
if (mode === 'compare') mkdirSync(normDir, { recursive: true });
try {
  for (const [i, { route, status }] of routes.entries()) {
    const res = await fetch(server.base + route, {
      method: 'GET', credentials: 'omit', redirect: 'manual',
      headers: { 'accept-language': 'en', 'accept-encoding': 'identity' },
      signal: AbortSignal.timeout(5000),
    });
    assert.equal(res.status, status, route + ' status');
    assert.match(res.headers.get('content-type') || '', /^text\/html(?:;|$)/i, route + ' content-type');
    const body = Buffer.from(await res.arrayBuffer());
    const html = body.toString('utf8');
    assert.ok(body.includes('<article class="wiki-content">'), route + ' wiki article');
    assert.ok(body.includes('wiki-sidebar'), route + ' wiki chrome');
    const lang = route.startsWith('/wiki/fr/') ? 'fr' : 'en';
    const slug404 = route.split('/').pop();
    if (status === 404) {
      assert.ok(html.includes(lang === 'fr' ? '<h1>Page introuvable</h1>' : '<h1>Page not found</h1>'), route + ' localized headline');
      assert.ok(html.includes('class="wiki-lang-switch wiki-lang-switch--disabled" aria-disabled="true"'), route + ' disabled switch');
    }
    const sha256 = createHash('sha256').update(body).digest('hex');
    hashes[route] = sha256;
    const hashFile = mode === 'before' ? join(capture, 'hashes.before.json') : join(capture, 'hashes.candidate.json');
    writeFileSync(hashFile, JSON.stringify(hashes, null, 2) + '\n');

    if (mode === 'before') {
      /* occurrence counts on the BASELINE side */
      assert.equal(count(html, SHELL_BASE), 1, route + ' baseline shell literal count');
      assert.equal(count(html, SHELL_CAND), 0, route + ' baseline must not carry the aria-live tag');
      writeFileSync(join(capture, i + '.body'), body);
      continue;
    }

    /* --- candidate side: occurrence counts, then exact literal byte splices --- */
    assert.equal(count(html, SHELL_CAND), 1, route + ' candidate aria-live tag count');
    let norm = html.split(SHELL_CAND).join(SHELL_BASE);
    attrDeltas += 1;
    if (status === 404) {
      const crumbFull = CRUMB_FULL(lang);
      const crumbEmpty = CRUMB_EMPTY(lang);
      const slugP = SLUG_P(lang, slug404);
      const h1 = H1(lang);
      const base = readFileSync(join(capture, i + '.body')).toString('utf8');
      /* baseline side counts for the audited 404 fragments */
      assert.equal(count(base, crumbEmpty), 1, route + ' baseline empty crumb count');
      assert.equal(count(base, crumbFull), 0, route + ' baseline named crumb must be absent');
      assert.equal(count(base, slugP), 0, route + ' baseline must not contain the slug paragraph');
      /* candidate side counts + location (slug paragraph sits directly after the h1) */
      assert.equal(count(norm, crumbFull), 1, route + ' candidate named crumb count');
      assert.equal(count(norm, crumbEmpty), 0, route + ' candidate empty crumb must be absent');
      assert.equal(count(norm, h1 + slugP), 1, route + ' slug paragraph not directly after the 404 heading');
      norm = norm.split(crumbFull).join(crumbEmpty);
      norm = norm.split(h1 + slugP).join(h1);
      audited404 += 1;
    }
    writeFileSync(join(normDir, i + '.body'), Buffer.from(norm, 'utf8'));
    compared += 1;
    const baseBuf = readFileSync(join(capture, i + '.body'));
    if (!Buffer.from(norm, 'utf8').equals(baseBuf)) {
      const a = Buffer.from(norm, 'utf8');
      let off = -1;
      for (let k = 0; k < Math.min(a.length, baseBuf.length); k++) {
        if (a[k] !== baseBuf[k]) { off = k; break; }
      }
      mismatches.push({ route, candLen: a.length, baseLen: baseBuf.length, firstDiff: off });
    }
  }
} finally {
  await server.stop();
}

if (mode === 'before') {
  console.log(JSON.stringify({ mode, sha, routes: routes.length, http200: 64, http404: 2 }));
  console.log('Before captured: 66 anonymous HTML bodies (64 HTTP 200, 2 HTTP 404) + SHA-256 map');
} else {
  const verdict = {
    mode, baseline: anchor, candidateHead: sha, routes: routes.length,
    http200: 64, http404: 2, attributeDeltas: attrDeltas,
    audited404Deltas: audited404, normalizedCompared: compared,
    mismatches, verdict: mismatches.length === 0 ? 'PASS' : 'FAIL',
  };
  writeFileSync(join(capture, 'verdict.json'), JSON.stringify(verdict, null, 2) + '\n');
  console.log(JSON.stringify(verdict));
  assert.equal(compared, 66);
  assert.equal(attrDeltas, 66, 'expected exactly one shell attribute delta per body');
  assert.equal(audited404, 2, 'expected exactly the two audited 404 route deltas');
  assert.equal(mismatches.length, 0, 'residual byte mismatch after sanctioned carve-out: ' + JSON.stringify(mismatches));
  console.log('Carve-out parity PASS: 64/64 successful + 2/2 404 bodies byte-equal after 66 attribute reversals + 2 audited 404 reversals');
}
NODE
# END PHASE 153 RENDER GATE
```

## 4. Hygiene gates + milestone invariant audit (STO-02/SC-3, task 153-02-02)

Executed serially per D-12, immediately after §3, on the same clean candidate `feefd23bc89e2b1f714a3b557de7074cfdb407f3` — product bytes at execution HEAD re-verified equal to candidate immediately before the gates (`git diff --exit-code feefd23b -- . ':!.planning'` clean). The prebuild i18n call inside `npm run build` (§3e) did NOT substitute for the explicit scan below.

### 4a. Explicit hygiene / doc-contract gates (serial, no fix-ups)

| Gate | Command | Exit | Observed |
|---|---|---|---|
| Lint | `npm run lint` | **0** | eslint . — no findings |
| Format | `npm run format:check` | **0** | "All matched files use Prettier code style!" |
| i18n scan | `npm run i18n:scan` | **0** | "0 literals, 0 pending, 0 unlisted, 0 stale, 0 unresolved, 0 placeholder-mismatch, 0 dead" |
| Doc contracts | `node --test test/release-identity.test.mjs test/wiki-validation-137.test.mjs test/oidc-docs.test.mjs` | **0** | tests 30 / pass 30 / fail 0 — zero skipped, zero failure marks (release identity 3.22.0, WIKI-15 changelog contract, OIDC docs contract) |

Window start 2026-12-06T09:26:06Z UTC; raw outputs in owned scratch `/tmp/opencode/phase153-wikigate.9d1B2B/{lint,format,i18n,doctest}.log` (non-durable; summaries above).

### 4b. Whitespace hygiene (`git diff --check`, separate from Prettier)

| Range | Exit |
|---|---|
| `git diff --check $phase_entry $candidate` | 0 (clean) |
| `git diff --check $candidate HEAD -- .planning` | 0 (clean) |
| `git diff --check HEAD -- .planning` | 0 (clean) |

(`$phase_entry` = `48553e45`, `$candidate` = `feefd23b`. Planning Markdown audited independently of Prettier, which ignores `.planning`.)

### 4c. Phase-entry → candidate release diff audit

- `git diff --name-status $phase_entry $candidate -- . ':!.planning'` → **exactly** `CHANGELOG.md`, `package-lock.json`, `package.json`, `test/release-identity.test.mjs` ✅ (the four-file release bump set, nothing else).
- Hunk review outside CHANGELOG: every changed line is a `3.21.9` → `3.22.0` version literal (package.json `version`, both lock version fields, release-identity test pin + its failure message). CHANGELOG: single hunk replacing the `## [3.21.9]` wave-A heading with the consolidated `## [3.22.0]` entry (D-03/D-09/D-10). No other content. ✅

### 4d. Milestone anchor → candidate constraint audit (zero new runtime deps / zero DDL / zero pin moves)

Full non-planning changed-path list (17 files, reviewed in full): `CHANGELOG.md`, `e2e/wiki.spec.mjs`, `package-lock.json`, `package.json`, `scripts/i18n-scan.mjs`, `server.js`, `src/core/wiki-site.js`, `src/wiki/search.js`, `src/wiki/wiki.css`, `test/i18n-scan.test.mjs`, `test/release-identity.test.mjs`, `test/restore-instance.test.mjs`, `test/restore-routes.test.mjs`, `test/tfa-multi-factor.test.mjs`, `test/wal-visibility-trace.test.mjs` (added — test-only harness, D-01), `test/wiki-search.test.mjs`, `test/wiki-site.test.mjs`. All wave-A (Phases 148–152) surfaces — wiki UX, flake test pins, WAL harness. **No adapter/SQL/migration/schema/storage path appears** (explicit filter run → empty).

| Constraint | Evidence | Verdict |
|---|---|---|
| Zero new runtime dependencies | manifest `dependencies`/`devDependencies`/`optionalDependencies`/`peerDependencies` deep-equal to milestone anchor `f326fde1`; version-exempt full-lock comparison (both root version fields removed) deep-equal → "dependency maps and version-exempt lock match", exit 0 | ✅ |
| Runtime dep contract intact | `test/dependencies.test.mjs` byte-identical to anchor; pins confirmed at candidate: dependencies exactly `{@office-kit/xlsx: 0.27.0` exact, `pg: ^8.x`, `web-push: 4.0.0` exact} | ✅ |
| Zero DDL | server.js milestone hunks inspected in full: exactly the wiki 404 surface (defaulted `slug` param, escaped slug sentence, `crumbHomeLabel` opt, call-site slug pass) — no schema/SQL/migration hunks anywhere in the 17-file list | ✅ |
| Unchanged storage adapters | no `db-adapter`/`pg`-adapter/storage entry-point path changed; STO-02 "no adapter change required" holds | ✅ |
| Invariant pins unmoved | `test/i18n-toast.test.mjs`, `test/i18n-core-features.test.mjs`, `test/dependencies.test.mjs` `git diff --exit-code` vs anchor → clean. Observed assertions at candidate: `assert.equal(a, 634, 'data-a sites')`, `assert.equal(v, 96, 'data-v sites')`, `assert.equal(r, 64, 'data-r sites')`, `assert.equal(verbs.length, 86, 'a call site moved')` | ✅ |

Note per plan/research: the directly-read candidate pins are authoritative — STATE.md's `data-v 95` prose line is stale and is NOT the source of truth (research §4 flagged this; no pin/test expectation moved anywhere; the only release-identity movement is the sanctioned 3.21.9→3.22.0 synchronization).

**Task 153-02-02 verdict: GREEN** — every explicit hygiene check green, exact four-file release diff, zero runtime dependency additions, zero DDL, zero invariant pin moves on the candidate.

**Plan 153-02 verdict: both tasks GREEN at the frozen candidate `feefd23bc89e2b1f714a3b557de7074cfdb407f3`. No red, no hold, no ref published. 153-03 (publication checkpoint) is locally authorized by this ledger.**

## 5. Publication approval bundle (task 153-03-01, checkpoint:decision gate="blocking-human")

Recorded 2026-12-06. All checks re-run live at checkpoint time; ordered ledger (§0–§4) fully green for exactly one SHA. Nothing pushed yet.

### 5a. Ref state (refreshed `origin/main`)

| Check | Observed |
|---|---|
| `git fetch origin` | clean, no errors |
| Refreshed `origin/main` | `b96da02d8a269be0b53c1b2661741b6ac4f5bb1b` (unchanged from §0 pre-work fetch) |
| Ancestry | `git merge-base --is-ancestor origin/main feefd23b…` → exit 0 — origin/main is a **strict ancestor** of the candidate (fast-forward push, candidate NOT already on main) |
| Local tag `v3.22` | absent (`git tag -l v3.22*` → no match) |
| Remote tags | `git ls-remote origin refs/tags/v3.22 'refs/tags/v3.22^{}'` → **no tag lines returned** (exit 0, ref query OK — `v3.22` free both sides) |

### 5b. Release identity

| Item | Value |
|---|---|
| **Candidate SHA (the one and only publish scope)** | `feefd23bc89e2b1f714a3b557de7074cfdb407f3` |
| package.json version | **3.22.0** (lockfile both fields 3.22.0, release-identity test pin 3.22.0, CHANGELOG `## [3.22.0] — 2026-12-06`) |
| Tag | annotated **`v3.22`** (minor, D-02 convention), created locally only at approval: `git tag -a v3.22 -m "$release_summary" feefd23b…` |
| Intended annotation | `v3.22 — Projects Studio 3.22.0: wiki UX + flake stabilization + evidence-backed close-out (Phases 148–153). Tagged at the exact measured candidate after close-out gate approval per D-05/D-06.` |

### 5c. Commits in the atomic push (`git log --format='%H %s' origin/main..candidate`, no path filter — 20 commits)

```
feefd23bc89e2b1f714a3b557de7074cfdb407f3 feat(153-01): freeze v3.22.0 release candidate — synchronized four-surface identity
48553e45b064016701a66587beadebac41822aa4 docs(phase-153): advisory fixes — pin WAL byte-guard to candidate, sync VALIDATION map
7f98d4f66168fed556a952034d63fce3ad83be17 docs(phase-153): apply plan-checker fixes — retype 153-01-01 auto, WAL guard both artifacts, resolve research open questions
7fab693107e81aeded2adfd781a66915eb2dbfcb docs(phase-153): add phase plans (3 waves)
1e54f522647797540fce361ddb8705876c364f6e docs(phase-153): add pattern map
65fe5107645f8f2ce4e28d5b276f6831ccd8ef4f docs(phase-153): add validation strategy
9755dbbf0f82aa22302f74af4887985c2b2c2900 docs(153): research close-out and release publication
a352e6db757c2c1a6a0b8f73b6782593875995c0 docs(state): record phase 153 context session
7370404904f3574a09d13dac3ead2b0666a2b8f7 docs(153): capture phase context
8c199239a5124ee99fde31acfe4f78d38fa1d8a9 docs(phase-152): mark Phase 152 complete in roadmap checklist
1016086b3b97fcf763b677d76f58042a9538d95f docs(phase-152): verification passed — 4/4 must-haves, zero product diff confirmed
57d9b2e02212521a789e3dedd8aec0a0996a49a7 docs(phase-152-01): complete evidence-backed remediation plan
b788688c2c623df24b839284544e9a055e5de6d5 docs(phase-152-01): record D-89 diagnosed-and-retained, watch ledger, Phase 153 handoff; sync traceability
1bc78f3cd061b00d8fc0eae47ad935415c8ac5ec docs(phase-152-01): record STO-02 no-adapter-change disposition with fresh-tree WAL witness
4ca6e8747ac33c49a9614915e404c818b26c0854 docs(phase-152): address plan checker feedback
f2706d7c5e72c17dc1aa9eb0235c242d95a87a3a docs(phase-152): reconcile validation sampling with docs-only plan override
e3eea1fcf79e6b73f72a0d239a9341cfa354dbc1 docs(phase-152): track pattern map (audit allowlist prerequisite)
2fd5de8cf58f57f245bc88b821f7e1230c84c1ee docs(152): create phase plan
d74279861d9fc6aba744661546d35dead4e0184c docs(phase-152): add validation strategy
b8e774844ef603b418b08c333b623695a5653eaa docs(152): research evidence-backed remediation
```

### 5d. Non-planning diff summaries (both ranges — identical, the four-file release bump set)

`git diff --stat|--name-status <base> candidate -- . ':!.planning'`:

| Range | Files |
|---|---|
| Phase-entry `48553e45` → candidate | `CHANGELOG.md` (+8/−1), `package-lock.json` (2 version fields), `package.json` (1 version field), `test/release-identity.test.mjs` (pin + message) — 4 files, 12 insertions, 6 deletions. Nothing else. |
| Refreshed `origin/main` → candidate | identical four files, identical stat (product content of the 19-commit range is exactly the sanctioned release bump set; all other commits are `.planning`-only) |

### 5e. Tested-source equality + excluded evidence commits

- **Local-tested source → candidate equality:** `git diff --exit-code feefd23b -- . ':!.planning'` → **exit 0** — the tree the §1–§4 gates measured is byte-identical to the candidate for all product files. Working tree clean.
- **Later local-only evidence commits EXCLUDED from the push** (candidate..HEAD, 6 commits, `.planning`-only):
  `31e579ef` `c90d4714` `68ece826` (153-01 evidence), `5523c451` `245f3dfc` `c9111bef` (153-02 evidence + SUMMARY) — plus this §5 ledger commit. Per D-02/D-05, **none of these docs tips are pushed**; main lands exactly at the candidate.

### 5f. Expected CI requirements per run (both must independently pass at the exact SHA, D-08)

`.github/workflows/ci.yml` triggers: `push` → `branches: [main]` + `tags: ['v*']`. The one atomic push creates **two** runs at `headSha = feefd23b…`:

| Job | main-push run | tag-push run |
|---|---|---|
| `build` (lint, format, build, `npm test`) | required green | required green |
| `e2e` | required green | required green |
| `wiki-fence` (10× retries=0) | required green | required green |
| `docker-build` (incl. deployed `/api/health` wait + **served French catalogue chunk assert** → `contains the French catalogue marker`) | required green | required green |
| `docker-publish` | **skipped by design** (`if: startsWith(github.ref, 'refs/tags/v')`) | required green (`needs: docker-build`) |

First attempts only; no rerun substitution (D-08). Immutable run URLs/IDs/attempt/job/step conclusions recorded in the ledger after push.

### 5g. GHCR disclosure

- The tag push triggers `docker-publish` → GHCR `ghcr.io/jmaillot/projects-studio`. The workflow's metadata step requests semver `{{version}}`/`{{major}}.{{minor}}` aliases plus `type=raw,value=latest` on v* tags, **but prior `v3.21` tag metadata emitted no semver aliases in practice — the registry may expose ONLY `latest`**. Provenance will be proven via the **published manifest/index digest** and its OCI `org.opencontainers.image.revision == feefd23b…`, not via alias names. Absence of unpromised semver aliases is not failure; if a version-named alias is required, the answer is **hold** (no tag/workflow change).
- **Side-effect disclosure (D-02/D-05/D-07):** `docker-publish` needs only `docker-build`. The image may publish to GHCR before any other CI job or the main-push run completes; a post-push red **holds closure but does not automatically undo publication side effects**. Publication is one-way; the annotated tag is immutable under project policy and will never be moved, reused, or deleted.

### 5h. Scope of the decision + authorization record

**Decision put to the owner:** *May the executor publish this frozen SHA as main and annotated v3.22 in one atomic update, with the stated GHCR effects?* Approval is scoped to **exactly** the displayed SHA `feefd23bc89e2b1f714a3b557de7074cfdb407f3`, ref `refs/heads/main` from `b96da02d`, and tag `refs/tags/v3.22` — any changed assumption (moved origin/main, occupied tag, auth ambiguity) aborts and requires new approval. **No auto-approval exists for this gate, even in auto-advance mode.**

- **Owner's exact authorization:** `approve feefd23b… v3.22` (verbatim owner response at checkpoint resolution, 2026-12-06 — explicit approval of publishing frozen SHA `feefd23bc89e2b1f714a3b557de7074cfdb407f3` as main + annotated `v3.22`, one atomic push, GHCR publish triggered, provenance via immutable digest + OCI revision)
- **Outcome:** approve → task 153-03-02 executed; post-push verdict recorded in §6 (**CLOSURE HELD** — D-89 CI recurrence on the main-push run).

## 6. Publication record + post-push hold (task 153-03-02)

### 6a. Pre-push recheck (all approval-scope assumptions re-verified live, 2026-12-06 ~09:56 UTC)

| Assumption | Observed | Verdict |
|---|---|---|
| `git fetch origin` | exit 0 | ✅ |
| Exact remote main | `b96da02d8a269be0b53c1b2661741b6ac4f5bb1b` (unchanged from §5a) | ✅ |
| Strict fast-forward | `git merge-base --is-ancestor origin/main feefd23b…` → exit 0 | ✅ |
| Local tag absence | `git tag -l 'v3.22*'` → no match | ✅ |
| Remote tag absence | `git ls-remote --exit-code origin refs/tags/v3.22 'refs/tags/v3.22^{}'` → **exit 2** (confirmed absence, not auth/transport failure) | ✅ |
| Tree clean | `git status --short` empty | ✅ |
| Tested checkout equality | `git diff --exit-code feefd23b -- . ':!.planning'` → exit 0 | ✅ |
| Version sync | package.json 3.22.0; lockfile root + packages[''] both 3.22.0 | ✅ |

All assumptions identical → push authorized scope unchanged; no new approval required.

### 6b. Tag creation + the one atomic push

| Item | Value |
|---|---|
| Tag created (UTC) | 2026-12-06T09:57:19Z — `git tag -a v3.22 -m "$release_summary" feefd23b…` → exit 0 |
| Local tag object type / SHA | `tag` (annotated) / `4ae56f19c483620d213bf707dc9c0ab0b599ff50` |
| Peeled commit | `feefd23bc89e2b1f714a3b557de7074cfdb407f3` == candidate |
| Annotation | exact §5b intended text, verified via `git tag -l v3.22 --format='%(contents)'` |
| **The atomic push (UTC)** | **2026-12-06T09:57:22Z → 09:57:25Z, exit 0** — exactly one `git push --atomic origin feefd23b…:refs/heads/main refs/tags/v3.22:refs/tags/v3.22`. Output: `b96da02d..feefd23b … -> main` + `* [new tag] v3.22 -> v3.22`. No force, no fallback, no later docs tip pushed. |
| Remote equality after push | remote main `feefd23b…` == local tag object `4ae56f19…` == remote peeled `feefd23b…` == candidate ✅ (`git ls-remote origin refs/heads/main refs/tags/v3.22 'refs/tags/v3.22^{}'`) |

### 6c. Both original first-attempt CI runs (distinct IDs, coordinated push time, exact SHA)

Both runs: `ci.yml`, event `push`, `headSha feefd23bc89e2b1f714a3b557de7074cfdb407f3`, attempt **1**, createdAt 2026-12-06T09:57:27Z.

| Property | Main-push run | Tag-push run |
|---|---|---|
| Immutable run URL (attempt 1) | https://github.com/jmaillot/Projects-Studio/actions/runs/47635835842/attempts/1 | https://github.com/jmaillot/Projects-Studio/actions/runs/47635835715/attempts/1 |
| Run ID / headBranch | `47635835842` / `main` | `47635835715` / `v3.22` |
| `build` (lint/format/build/npm test) | **FAILURE** — `Run npm test` step failed (§6d) | success — all four steps success |
| `e2e` | success | success (all steps success) |
| `wiki-fence` | success | success (all steps success incl. `npm run e2e:wiki`) |
| `docker-build` | success — health-wait step success; log **contains the French catalogue marker** | success — health-wait step success; log **contains the French catalogue marker** |
| `docker-publish` | skipped (**by design**, main push) | **success** (`needs: docker-build` satisfied) |
| Run conclusion | **failure** | **success** |

No reruns were triggered or substituted (D-08). First-attempt logs preserved: main-run `build` job (`146038681600`) full log at owned scratch `/tmp/opencode/phase153-ci-evidence/main-run-build-job.log` (3856 lines; scratch is non-durable — failure excerpts recorded verbatim in §6d); tag-run `docker-publish` job (`146038894018`) log at `/tmp/opencode/phase153-ci-evidence/tag-run-publish-job.log` (945 lines; digest evidence recorded in §6e).

### 6d. Main-run `build` failure — D-89 recurrence under CI load (first-attempt log evidence)

- Failing test (verbatim): `✖ 89-05 DR route phrase matrix: missing / wrong / near-miss confirmPhrase → keyed confirmPhraseMismatch, ZERO state change (D-89-27/P8); exact RESTORE-INSTANCE triggers — on a fresh boot, refused attempts consume throttle tries (D-89-22) (60879.650951ms)` at `test/restore-instance.test.mjs:617:1`.
- Error (verbatim from log): `Error: pollDb timeout — {"predicate":"restore_runs row (trigger 'instance') with snapshot_tag === 'pre_restore'","errors":[],"writer":{"row":null,"error":{"message":"db.get is not a function"},…},"reader":{…same…},"dbPath":"/tmp/projects-studio-dr-route-88v1Sy/projects.db","deadlineMs":60000,"ticks":1492}` — the 60 s poll deadline exhausted (1492 ticks), the historical D-89 load/timing signature on the unchanged storage baseline.
- Footer (main run npm test): tests **3384** / pass **3350** / fail **1** / cancelled **0** / skipped **33** (33 == the reconciled D-01 skip inventory; the single fail is the D-89 site, nothing else).
- **This is the exact retained D-89 red recurring under CI load** — the local qualifying run (§1) had this site quiet; the recurrence is environment/load-class, consistent with the historical evidence that it does not reproduce locally under normal load.

### 6e. GHCR publication (side effects occurred and are preserved — disclosure per D-07)

| Item | Value |
|---|---|
| `DOCKER_METADATA_OUTPUT_TAGS` (actual, publish job log) | `ghcr.io/jmaillot/projects-studio:latest` — **only `latest`**, no semver aliases (exactly the §5g disclosure; prior releases' alias tags visible in registry listing are historical, none added for v3.22) |
| Pushed manifest/index digest (publish job log, verbatim) | `#36 pushing manifest for ghcr.io/jmaillot/projects-studio:latest@sha256:4b1e1a45ac0692d26fde3f333242862e686f3b2633c59cfe30ba5640f23f4f68 … done` |
| Registry-reported digest (`buildx imagetools inspect` by digest) | `sha256:4b1e1a45ac0692d26fde3f333242862e686f3b2633c59cfe30ba5640f23f4f68` — **exact match**, OCI index (`application/vnd.oci.image.index.v1+json`, size 856) |
| Runnable platform manifest | `linux/amd64` → manifest `sha256:2b4e4cbc618a13b6178db351f3cde072367d67e88e69317d4c1f4f1aa7b2332f` (size 5608); plus `attestation-manifest` descriptor `sha256:fc5b896b…` (`architecture/os unknown` — not a runnable image, excluded from revision proof) |
| OCI revision on the runnable image config (linux/amd64) | `org.opencontainers.image.revision` = **`feefd23bc89e2b1f714a3b557de7074cfdb407f3`** == candidate ✅ (single runnable platform; inspected the actual config, not attestation descriptors) |
| `latest` resolution at publication time | resolves to **`sha256:4b1e1a45…`** — the same immutable index ✅ |
| Observed registry tags | listing includes historical `3.18.x`–`3.21.9` alias tags; **no `3.22`/`3.22.0` alias added** — absence of unpromised aliases is not failure per §5g; digest proof is authoritative |

### 6f. Verdict: CLOSURE HELD (D-07/D-08)

- **SHA equality chain achieved:** measured candidate = remote main = peeled annotated `v3.22` = tag-push run headSha = main-push run headSha = OCI image revision. Ref and provenance proof complete.
- **CI proof NOT complete:** the main-push run's first attempt is red (`build`/`npm test`, D-89 recurrence). D-08 requires both runs green; D-07 hard-holds on any red, including the retained D-89 red. **Closure is held; the phase stays open.**
- **No remediation actions taken:** no rerun, no retag, no force, no ref move, no cleanup, no workflow change. The already-published state (main at candidate, annotated `v3.22`, GHCR image at `sha256:4b1e1a45…` with revision = candidate) is disclosed and preserved exactly as §5g anticipated.
- **Escalation routing (per D-11/D-13 watch contract):** D-89 recurrence under CI load is escalated to the next terminal bundle routed to @jmaillot, carrying the full §6d first-attempt evidence. The four historical watch hypotheses remain unresolved — **never relabeled fixed**. Upload-failure isolation remains `isolated-result-unknown` (D-13), routed to the next milestone.
- **Task 153-03-03 baseline sync NOT executed:** its precondition ("only with completed remote proof") is unmet — PROJECT/ROADMAP/STATE shipped-baseline updates are deferred until a future publication attempt achieves both green runs. The milestone audit (`/gsd-audit-milestone v3.22`, D-14) is **not** routed yet — audit follows *verified* publication, and verification is held.

**Plan 153-03 verdict: push executed exactly once and ref/provenance proof complete; closure HELD on the main-push D-89 CI recurrence. First-attempt evidence preserved; already-published state disclosed; phase open pending owner decision on the recurrence.**

## 7. Owner decision record: D-89 CI-load recurrence accepted as environment-class — closure RELEASED (checkpoint resolution)

Recorded 2026-12-06. Resolves the §6f closure-held escalation routed to @jmaillot per the D-11/D-13 watch contract.

- **Owner response (verbatim):** `Accept & close out` (2026-12-06, resolving the blocking-human checkpoint on the D-89 main-run CI recurrence).
- **Decision semantics:** the owner accepts the main-run recurrence (§6d) as **environment-class evidence** — the retained D-89 site reproduces under CI runner load while quiet under normal local load (§1), matching the load/timing signature retained since Phase 150. It is recorded as **evidence supporting the retained disposition**, not as a closure:
  - **D-89 (FLK-02) stays diagnosed-and-retained** — the finding is RETAINED, never relabeled fixed (D-10 wording unchanged). The four hypotheses remain UNRESOLVED (no capture in Phase 150); the bounded D-89 poll contract (3/0 + 1/2) is preserved; the next terminal bundle still routes to @jmaillot.
  - **Upload-failure isolation remains `isolated-result-unknown`** (D-13), routed to the next milestone unchanged. The environment-class recurrence is consistent with (and strengthens) that isolation-unknown posture; it closes neither finding.
  - The Phase 147 WAL watch stays carried separately, unchanged.
- **Closure release:** with the recurrence accepted as environment-class, the owner releases the hold and authorizes local close-out. **Publication stands on the tag-run green + immutable provenance**, per D-08's division of proof:
  - Tag-push run [`47635835715`](https://github.com/jmaillot/Projects-Studio/actions/runs/47635835715/attempts/1) — **fully green** (build incl. lint/format/build/npm test, e2e, wiki-fence, docker-build with French catalogue marker, docker-publish success).
  - GHCR digest proof **`sha256:4b1e1a45ac0692d26fde3f333242862e686f3b2633c59cfe30ba5640f23f4f68`** with registry-reported exact match and OCI `revision == feefd23b…` on the runnable linux/amd64 config (§6e).
  - SHA equality chain complete (§6f): candidate = remote main = peeled `v3.22` = both run headShas = OCI revision.
  - The main-push red (`47635835842`, one D-89 site under runner load) is documented above as retained environment-class evidence — not concealed, not rerun, not masked.
- **No remote effects:** this decision authorizes **no** retag, force, rerun, or cleanup. All remote refs (`main` = `feefd23b…`, annotated `v3.22` object `4ae56f19…`, GHCR `sha256:4b1e1a45…`) are final.

## 8. Local close-out + audit handoff (task 153-03-03)

Executed 2026-12-06, after §7 released the hold. All edits planning-only; released candidate untouched.

| Item | Recorded |
|---|---|
| PROJECT.md Current State | v3.22 shipped record: tag `v3.22` → `feefd23b…`, digest `sha256:4b1e1a45…`, OCI revision == candidate; D-89 diagnosed-and-retained with the environment-class recurrence; STO-02 "no adapter change required"; measured baseline **3384 / 3351 / 0 / 33** with the D-01 named-skip rule (32 + `GSD_WAL_TRACE`) |
| STATE.md | Status closed_accepted; suite baseline synced (3384/3351/0/33, CI-load recurrence documented as non-baseline); pins line corrected data-v 95 → 96 (candidate-read pin authoritative, §4c); held blocker resolved with the owner decision; FLK-02 retained + STO-02 no-change preserved without reopening any requirement; four hypotheses remain unresolved; poll contract 3/0 + 1/2 preserved; next terminal bundle → @jmaillot; Phase 147 WAL watch carried separately |
| ROADMAP.md | **Not modified** — orchestrator-owned per execution dispatch (the GSD_WAL_TRACE D-01 skip rule was already present and verified `grep -c` = 1) |
| Whitespace/source guards | `git diff --check candidate HEAD -- .planning` clean; `git diff --check HEAD -- .planning` clean; `git diff --exit-code candidate -- . ':!.planning'` clean — no evidence-only remote write, no source drift |
| Remote state recheck | `origin/main` = `feefd23b…`, peeled `v3.22` = `feefd23b…` — unchanged and final at close-out time |

### Audit handoff (D-14)

The execution orchestrator must run **`/gsd-audit-milestone v3.22`** now — publication is verified (tag-run green + digest/OCI provenance, §6/§7) and Phase 153 close-out is recorded. The audit is a **post-publication workflow, not a second release**: it signs its own real outcome and does not treat release approval or the owner's close-out acceptance as audit proof. Supply the audit with:

- **Single evidence ledger:** `.planning/phases/153-close-out-gate-release-publication/153-EVIDENCE.md` (§0–§8)
- **Immutable run URLs:** tag run [`47635835715`](https://github.com/jmaillot/Projects-Studio/actions/runs/47635835715/attempts/1) (success) · main run [`47635835842`](https://github.com/jmaillot/Projects-Studio/actions/runs/47635835842/attempts/1) (failure — retained environment-class D-89, owner-accepted, §6d/§7)
- **Registry digest:** `sha256:4b1e1a45ac0692d26fde3f333242862e686f3b2633c59cfe30ba5640f23f4f68` (OCI revision == `feefd23bc89e2b1f714a3b557de7074cfdb407f3`)
- **Released refs:** `main` = `feefd23bc89e2b1f714a3b557de7074cfdb407f3`; annotated `v3.22` object `4ae56f19c483620d213bf707dc9c0ab0b599ff50` (peeled == candidate) — immutable, never moved
- **Carried findings:** FLK-02/D-89 diagnosed-and-retained (environment-class recurrence accepted, never relabeled fixed); STO-02 "no adapter change required"; upload isolation `isolated-result-unknown` → next milestone; Phase 147 WAL watch carried separately

No audit artifacts are archived or pushed by this plan.
