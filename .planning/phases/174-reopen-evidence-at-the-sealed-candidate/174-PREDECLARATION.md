# Phase 174 — Predeclaration: FLK-03 bounded hunt at the sealed candidate

```
Status: PREDECLARED — before first launch (SC-1)
authoredAt: 2026-12-12T07:56:27Z
ownerAuth: 174-OWNER-AUTH.md — decision authorize-fresh-hunt, decidedAt 2026-12-12
anchor: 4668091a94b116bc5e6db0d8f7cd07a66f5ae427 (post-173 final candidate HEAD)
budget: loadedCap 2 + isolatesCap 11 = 13 cells
```

## 1. Budget (arithmetic, not prose)

| Counter | Value |
|---|---|
| loadedCap | 2 |
| isolatesCap | 11 |
| total cells | 13 |

**Loaded cells (2):**

| Cell | Recipe | Watchdog |
|---|---|---|
| L1 | `node --test --test-concurrency=2 --test-timeout=120000 test/*.test.mjs` | 900 s |
| L2 | `node --test --test-concurrency=2 --test-timeout=120000 test/groups-config-api.test.mjs test/group-mappings-api.test.mjs` | 180 s |

**Isolated cells (11), 120 s each:**

| Cell | File | Named case | Recipe |
|---|---|---|---|
| I01–I06 | `test/groups-config-api.test.mjs` | the D-82-6 case | `^dead-mapping survival: … \(D-82-6\)$` |
| I07–I11 | `test/group-mappings-api.test.mjs` | the T-147-01 adjacent named case | `^startServer boot ownership: … \(T-147-01\)$` |

**Why 13 < 162's 17:** Phase 162 already covered the D-82-6 case 15× with
identical isolates; repeating that identical recipe 15× again buys nothing new.
This fresh hunt trades identical-recipe repetition for a second
boot-neighbourhood case (the T-147-01 `startServer boot ownership` recipe in
`group-mappings-api`), giving a broader seam with a smaller cell count —
recorded honestly, not trimmed silently.

**Stop bars** (copied from `160-CONTRACTS.md`): budget exhaustion (13 cells
spent, no verdict input); a qualifying red (the same-signature EADDRINUSE
capture below); an invalid/control-failed red requiring owner review. Any bar
hit stops the hunt immediately.

## 2. Admissibility — VERBATIM

From `162-DISPOSITION.md:79-85` (= `160-CONTRACTS.md` FLK-03, sealed), copied
byte-for-byte:

> Any **same-signature red** — `EADDRINUSE` refusing a `server.js` bind in a
> `groups-config-api`/`group-mappings-api` boot under suite load — captured
> with an active identity trace (pid + /proc starttime + socket inode + fd
> join + netns), at the then-current anchor-equivalent bytes; **or**
> provision of the original Phase 149 raw logs with independently verifiable
> provenance (checkpoint option `provide-historical-trace`). Either reopens
> the chase without waiving the protocol.

**What counts as a red:** the `EADDRINUSE`-refusing-a-`server.js`-bind
signature with the five identity fields (pid + /proc starttime + socket inode
+ fd join + netns). The T-147-01 occupied-port control is **BARRED** as a
substitute diagnosis (`155-ROUTE.md:83`, via `160-CONTRACTS.md`) — it may not
stand in for an identity-traced red.

## 3. Anchor-equivalence

- **Current anchor** = the post-173 final candidate HEAD, recorded at
  authoring: `git rev-parse HEAD` = `4668091a94b116bc5e6db0d8f7cd07a66f5ae427`.
- **Seam files (4):** `server.js`, `test/helpers/server.mjs`,
  `test/groups-config-api.test.mjs`, `test/group-mappings-api.test.mjs`.
- **Rule:** every hunt-intent row re-pins `sourcePin` to this HEAD's tree and
  re-verifies the seam is clean vs the pin (`seamCleanVsPin: true` required
  before spawn). A dirty seam blocks the launch.
- **Cumulative sampling stays separate:** the fresh run's boots are NEVER
  blended with the prior sampling — Phase 155's 722 boots + Phase 162's 741
  boots + Phase 167's requalification 3 boots = ~1,466 pre-existing boots,
  reported as separate prior campaigns (mirrors `162-DISPOSITION.md` §4).

## 4. Raw-log verifiability

Raw artifacts (stdout/stderr/identity JSONL) are written to
`/tmp/opencode/phase174-raw-<runId>/` — outside the git work tree, so they
cannot appear in `git status` and the byte-neutrality proof (174-03) is never
contaminated. Each artifact is hashed (sha256) per row; only hashed rawRefs
enter `evidence/`. Access and retention follow `162-PREFLIGHT.md` §5. The
verifiable-provenance bar is the hashed `rawRefs` in the outcome rows.

## 5. Verdict enum

Two — and only two — honest verdicts exist:

1. **`fix landed`** — a fix plus a named regression case plus qualifying
   evidence.
2. **`terminal bounded negative`** — the trigger preserved verbatim, fresh
   evidence cited.

No third verdict. Any other wording is invalid.
