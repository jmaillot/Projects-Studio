# Phase 174 — Preflight: env inventory, RAW-ROOT crate probe, archive snapshot

```
Status: PREFLIGHT-CLEAN — read-only inventory, zero launches
capturedAt: 2026-12-12T07:56:27Z
anchor pin check: git rev-parse HEAD = 4668091a94b116bc5e6db0d8f7cd07a66f5ae427
                  (EQUALS the predeclaration's candidate pin — 174-PREDECLARATION.md)
```

## 1. Machine / tools / conditions (measured)

| Field | Value | Command / result |
|---|---|---|
| Machine / kernel | Linux 7.0.0-44-generic | `uname -sr` → `Linux 7.0.0-44-generic` |
| Node | v24.21.0 | `node --version` |
| npm | 11.19.0 | `npm --version` |
| Observer tools | ss (iproute2-6.19.0); /proc readable; netns stat readable | `ss --version` → `ss utility, iproute2-6.19.0`; `test -r /proc` → ok |
| Repo state at preflight | `4668091a94b116bc5e6db0d8f7cd07a66f5ae427` (equals the predeclaration pin) | `git rev-parse HEAD` |

## 2. Env conditions (standing rules)

- `GSD_QUALIFY_EVIDENCE_ROOT` is set to
  `.planning/phases/174-reopen-evidence-at-the-sealed-candidate` on **every**
  evidence invocation (`.planning/phases/` defaults would resolve into the
  archived tree otherwise).
- `--allow-archive-write` is **NEVER** passed. This is the standing rule for
  the whole phase; the contract is "no task PASSES the flag" — absence is
  checked in the recorded invocations, not in prose.

## 3. RAW-ROOT crate probe

Raw hunt artifacts (stdout/stderr/identity JSONL) are written outside the repo
tree so the byte-neutrality proof (174-03) is never contaminated.

| Check | Result |
|---|---|
| `/tmp/opencode` exists | yes (`test -d` ok) |
| `/tmp/opencode` writable | yes (`test -w` ok) |
| Outside the git work tree | yes — worktree root `/home/jmaillot/Projects/Projects-Studio`; `/tmp/opencode` is not under it (`OUTSIDE_REPO`) |

No creation was needed (the crate already existed, writable, outside git —
AGENTS.md standing preference for `/tmp/opencode` respected). Had it been
absent, `mkdir -p /tmp/opencode` would have been recorded here; had it been
inside the repo tree, this preflight would have STOPPED.

## 4. Archive state (pre-run) — SC-5 baseline

Command (verbatim) and output (empty):

```
$ git status --porcelain .planning/milestones/
(no output — 0 lines)
```

The sealed `.planning/milestones/` tree is clean before any launch. The post-run
snapshot is below (174-04).

## 4b. Archive state (post-run) — SC-5 closure (appended by 174-04)

Command (verbatim) and output (empty), captured at phase close after all 13
hunt cells, both dispositions, and the 174-01/02/03 artifacts:

```
$ git status --porcelain .planning/milestones/
(no output — 0 lines; exit 0)
```

SC-5 is the BEFORE/AFTER pair: §4 (pre) and §4b (post) are both empty. The
sealed evidence tree was not touched by the phase.

## 5. Service opt-in env vars probe

Ambient shell probe: `env | grep -E '_TEST_TOKEN='` → **no match**. No
`*_TEST_TOKEN` variable is exported in the ambient shell. Hunt cells must
inject any service opt-in tokens per-cell (harness-injected, never inherited)
— recorded as the standing mitigation regardless of the ambient result.

## 6. Launch discipline

This preflight is a **read-only inventory**: `git`/`sha256sum`/`node
--version`-class probes only. No `server.js` boot, no hunt cell launched here.
Peak boot cost so far: **0 system launches**.
