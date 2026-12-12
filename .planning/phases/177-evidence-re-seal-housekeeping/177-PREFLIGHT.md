# Phase 177 — Preflight: env inventory, RAW-ROOT crate probe, archive snapshot

```
Status: PREFLIGHT-CLEAN — read-only inventory, zero launches
capturedAt: 2026-12-12T22:13:15Z
anchor pin check: git rev-parse HEAD = 0f057322e34292a1cbc030bd30f5592b7cd6ba13
                  (EQUALS the predeclaration's candidate pin — 177-PREDECLARATION.md)
```

## 1. Machine / tools / conditions (measured)

| Field | Value | Command / result |
|---|---|---|
| Machine / kernel | Linux 7.0.0-44-generic | `uname -sr` → `Linux 7.0.0-44-generic` |
| Node | v24.21.0 | `node --version` |
| npm | 11.19.0 | `npm --version` |
| eslint | v10.15.0 | `npx eslint --version` |
| Playwright | Version 1.65.1 | `npx playwright --version` |
| sha256sum | present | `/usr/bin/sha256sum` → `sha256sum (uutils coreutils) 0.10.0` |
| Observer tools | ss (iproute2-6.19.0); /proc readable; netns stat readable | `ss --version` → `ss utility, iproute2-6.19.0`; `test -r /proc` → ok |
| Repo state at preflight | `0f057322e34292a1cbc030bd30f5592b7cd6ba13` (equals the predeclaration pin) | `git rev-parse HEAD` |

## 2. Env conditions (standing rules)

- `GSD_QUALIFY_EVIDENCE_ROOT` is set to
  `.planning/phases/177-evidence-re-seal-housekeeping` on **every**
  evidence invocation (`.planning/phases/` defaults would resolve into the
  archived tree otherwise).
- `--allow-archive-write` is **NEVER** passed. This is the standing rule for
  the whole phase; the contract is "no task PASSES the flag" — absence is
  checked in the recorded invocations, not in prose.

## 3. RAW-ROOT crate probe

Raw hunt artifacts (stdout/stderr) are written outside the repo tree so the
zero-byte proof (177-04) is never contaminated.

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
(no output — 0 lines; exit 0)
```

The sealed `.planning/milestones/` tree is clean before any launch. The state
is re-asserted at every 177-01 task commit (T-177-02).

## 5. Service opt-in env vars probe

Ambient shell probe: `env | grep -E '_TEST_TOKEN='` → **no match** (grep exit
1). No `*_TEST_TOKEN` variable is exported in the ambient shell. Hunt cells
must inject any service opt-in tokens per-cell (harness-injected, never
inherited) — recorded as the standing mitigation regardless of the ambient
result. Additionally, `GSD_QUALIFY_EVIDENCE_ROOT` is scoped OUT of every
spawned suite child by the driver (174's owner SC-5 ruling F-3, applied by
construction — the env-scope instrument failures of 174's first run cannot
recur).

## 6. Launch discipline

This preflight is a **read-only inventory**: `git`/`sha256sum`/`node
--version`-class probes only. No `server.js` boot, no hunt cell launched here.
Peak boot cost so far: **0 system launches**.
