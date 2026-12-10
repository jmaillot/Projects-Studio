# 162-PREFLIGHT.md — Plan 162-01 Task 2: upstream release identity & byte correspondence

```
Status: PRESENTED to owner (blocking-human gate). The decision row in
evidence/162-EVIDENCE-MANIFEST.jsonl is appended ONLY after the owner's
explicit answer in the conversation. No hunt, calibration, proof or gate
launch happens before that row exists with approved: true.
Per D-10 route (a) UPSTREAM ONLY: FLK-03 does not fix, stage, stash or
revert any release work. The dirty package-lock.json is never treated as
part of any pin.
```

## 1. Machine / tools / conditions (sanitized)

| Field | Value |
|---|---|
| Machine | local workstation, Linux 7.0.0-44-generic |
| Node / npm | v24.21.0 / npm 11.19.0 |
| Observer tools | ss (iproute2) 6.19.0; /proc readable; netns stat readable |
| Repo state at preflight | main @ `c554a42182dc5fbfb53741925f15b1fd63680a5d` |
| Env conditions | no DB_URL / token-type env vars present; no service opt-ins set; ambient conditions recorded per-run at launch |
| Scratch/built inputs | none created for this preflight (read-only git + sha256sum + one harness-level `node --test test/release-identity.test.mjs` invocation — a static identity check, not a suite run) |
| Privacy / releases | preflight only; no release/tag/push performed in FLK-03; no full suite launched |

## 2. Actual release coordinates (tracked + dirty), measured 2026-12-07

| Surface | Value | Set by |
|---|---|---|
| package.json `version` | **3.24.2** | `04e00e9b` "chore(161): sync package.json version with release tag v3.24.2" (single-file commit: package.json 3.22.2→3.24.2, nothing else) |
| test pin (`test/release-identity.test.mjs` literal) | **3.22.2** | `f00a317b` (161-05 gate evidence + "upstream release-identity resolution") |
| CHANGELOG first `## [x.y.z]` heading | **3.22.2** (`## [3.22.2] — 2026-12-07 — Phase 160 baseline freeze shipped (v3.24.1)`) | `f00a317b` |
| package-lock.json root + `packages[""]` — **committed** | **3.22.1** | `91f0fc8f` "chore(release): 3.22.1" — the lock has NOT been touched by any commit since (`git log f00a317b..HEAD -- package-lock.json` empty) |
| package-lock.json — **working tree (dirty)** | 3.22.2 (root + packages[""]) | pre-existing unstaged local work, NOT part of this phase; never staged/stashed/reverted here |
| Tags | v3.24.1→`60405a5d`, v3.24.2→`a1f3f511`, v3.24.3→`d4f7b835` | note: a v3.24.3 tag exists but package.json was never synced to it (tag/version gap, AGENTS.md REL rule) |

**Live consequence (measured, not inferred):** `node --test test/release-identity.test.mjs` FAILS at HEAD — `actual: '3.24.2'`, `expected: '3.22.2'` (assertion 1). Even ignoring pkg/pin, the committed lock (3.22.1) disagrees with both. The four surfaces disagree four ways; **any ordinary full gate (`npm test`) fails at this HEAD** → the SC4 gate is blocked by an issue entirely outside the FLK-03 seam.

## 3. Diff evidence vs sealed candidate `7a6eb2a458c49b6a02018fb645d1b6a8ab9dd046` (at execution HEAD `c554a421`)

- **Seam paths (allowlist):** `git diff --exit-code 7a6eb2a4… HEAD -- server.js test/helpers/server.mjs test/groups-config-api.test.mjs test/group-mappings-api.test.mjs` → **exit 0** (byte-identical).
- **Non-planning paths that differ** (full list, `git diff --name-only … -- . ':!.planning'`):

| File | Attribution | Relevance to failing stage / comparable load |
|---|---|---|
| `package.json` | release metadata (`04e00e9b`) | none at runtime — version string only; but it IS the assertion surface of release-identity.test.mjs |
| `test/release-identity.test.mjs` | release metadata/assertion VALUES (`f00a317b`) | assertion values moved 3.22.1→3.22.2 (REL literals); assertion SEMANTICS unchanged (same five checks, same surfaces) |
| `CHANGELOG.md` | release record (`f00a317b`) | none at runtime |
| `eslint.config.js` | 161 lint tooling (`f00a317b`) | none at test runtime; affects lint hygiene only |
| `db-adapter.mjs` | Phase 161 WAL adapter changes | inherited delta; touched suites run under the same load — disclosed for contrast comparability, reviewed at the clean checkout |
| `test/wal-visibility-trace.test.mjs` | Phase 161 WAL harness/test | default-off gated suite (named skip, part of the frozen 33-name skip multiset); no boot-path interaction |

- Phase 161 adapter/test deltas were gate-attested at `eec55ca2…` (161-05: 3389/3356/0/33, skip-multiset digest exact match) — inherited, not re-litigated here; their relevance to the FLK-03 failing stage is nil (no boot/listen path changes), recorded for completeness.

## 4. Owner gate (BLOCKING — silence is not assent)

The sealed candidate `7a6eb2a4…` cannot serve as the executable baseline directly: its own release surfaces (pkg 3.22.1-era) do not match the then-current upstream either, and the current HEAD's four-way split fails the ordinary gate. Route (a) requires the owner to resolve **upstream**, outside this lane:

1. **Supply or confirm a clean upstream SHA** at which the four release surfaces agree (package.json == test pin == CHANGELOG heading == committed lock, root and packages[""]) — i.e., a healing commit ON MAIN (owner-authored; e.g. sync pin+heading+lock forward to the shipped version, or otherwise reconcile — owner's choice, owner's commit), made outside FLK-03 scope. The v3.24.3 tag/version gap may be healed in the same owner commit if desired.
2. **Explicit anchor-equivalence approval** tied to that exact SHA: on a clean owner-approved checkout, this executor re-runs the full non-planning diff vs `7a6eb2a4…`, re-verifies seam byte correspondence, and confirms no material mismatch; any material mismatch stops the plan (never seam-only promotion, never a silent baseline switch).
3. Preferred shape (per plan): **one approved unfixed executable parent used for BOTH hunt and subsequent correction**, so the contrast has no intervening upstream drift.

**Owner options:**

| Option | Meaning |
|---|---|
| Provide SHA + approve equivalence | Plan continues: decision row appended, clean checkout byte-audited, Task 3 calibration proceeds |
| `hold` | Plan stops here; no decision row; Wave 2 never launches |

## 5. Raw-log retention / access (recorded now, per addendum §9)

Durable restricted raw logs (per-run stdout/stderr/trace JSONL) will live outside the run checkout in `/tmp/opencode/phase162-raw-<runid>/` (private, non-durable scratch, owner-machine only), with sha256 + byte counts recorded in manifest rows; only reviewed, allowlisted rows and hashes enter `evidence/`. Published views carry no env dumps, credentials, response bodies or raw fixture paths.

## 6. Decision record — RESOLVED (2026-12-07, owner answer in conversation)

**Owner selected the create-heal route and supplied the clean upstream SHA.** Healing commit `878c85cdcb0b7e81ea4e4638b55ba46afbae9f88` (tag `v3.24.4`, on main, parent `3c635ec1`). Decision row appended to the evidence manifest with `approved: true` AFTER the executor byte-audit below. (Provenance note: the gate was presented interactively twice; owner approval intent preceded the concrete SHA; the row was written only after the SHA was supplied and independently verified.)

## 7. Heal-commit byte audit (executor, read-only, at the heal checkout)

**Four surfaces agree at `878c85cd` (all 3.24.2):**

| Surface | Value at heal |
|---|---|
| package.json `version` | 3.24.2 |
| test pin literal | `'3.24.2'` |
| CHANGELOG first heading | `## [3.24.2] — 2026-12-07 — Phase 161 WAL-02 commit & fresh-reader contract shipped (v3.24.2, v3.24.3)` |
| package-lock root + `packages[""]` | 3.24.2 / 3.24.2 |

**Heal diff vs parent `3c635ec1`:** exactly 3 files, metadata only —
- `package-lock.json`: exactly 2 changed lines (root + `packages[""]` version 3.22.1→3.24.2); no other lines; this settles the pre-existing dirty-lock delta (working tree now clean, nothing dirty).
- `test/release-identity.test.mjs`: pin literal `'3.22.2'`→`'3.24.2'` + message text update only; **assertion semantics unchanged** (same five checks/surfaces; diff filter for non-version-literal changed lines = the 2 replaced literal/message lines, nothing structural).
- `CHANGELOG.md`: new `## [3.24.2]` first section (Phase 161 ship + v3.24.3 post-fix + heal record); prior sections untouched.

**Correspondence vs sealed candidate `7a6eb2a4…` at the heal checkout:**
- Seam (`server.js`, `test/helpers/server.mjs`, `test/groups-config-api.test.mjs`, `test/group-mappings-api.test.mjs`): `git diff --exit-code` → **exit 0** (re-verified at the heal).
- `test/e2e-server-guard.test.mjs`: unchanged (freePort consumer intact).
- Non-planning delta (full list, 7 files): `CHANGELOG.md`, `db-adapter.mjs`, `eslint.config.js`, `package-lock.json`, `package.json`, `test/release-identity.test.mjs`, `test/wal-visibility-trace.test.mjs` — the six previously attributed files plus `package-lock.json` (now 3.24.2 vs the candidate-era 3.22.1: release metadata only, no dependency graph change — dependency stanzas byte-identical except the two version lines).
- Inherited Phase 161 deltas (`db-adapter.mjs`, `test/wal-visibility-trace.test.mjs`, `eslint.config.js`): gate-attested at `eec55ca2…` (161-05, skip-multiset digest exact match); no boot/listen-path changes — no relevance to the FLK-03 failing stage; disclosed for contrast comparability.

**Measured green:** `node --test test/release-identity.test.mjs` at the heal bytes → 2 pass / 0 fail, exit 0. CI run `47924476301` on the tag: **in_progress** at decision time (non-blocking; status to be noted, never awaited as a gate).

## 8. Baseline binding (consequence of the decision)

The **actual unfixed executable SHA** for every hunt/calibration/proof launch is bound to `878c85cdcb0b7e81ea4e4638b55ba46afbae9f88`. Later drivers validate this pin before every launch (T-162-01). Machine/conditions for runs: local workstation, Linux 7.0.0-44-generic, Node v24.21.0, npm 11.19.0, iproute2 ss 6.19.0, no service opt-ins, no sensitive env vars present. Raw-log retention per §5. The corrected (fix) SHA remains a future fourth coordinate. No intervening upstream drift between hunt and correction is permitted on this binding; any drift reopens the gate.
