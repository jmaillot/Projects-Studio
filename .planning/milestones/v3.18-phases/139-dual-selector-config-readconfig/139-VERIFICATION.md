# Phase 139 — Verification Report

**Verified:** 2026-12-02
**Method:** Goal-backward verification against the working tree; re-ran the phase suites directly.
**Verdict:** VERIFIED — 5/5 success criteria met. One environmental red documented (backup-scheduler overlap test, `/tmp` quota — see below).

## Criterion checks

### 1. Generic-only boot (OIDC_ISSUER_URL + OIDC_CLIENT_ID + OIDC_ENABLED) — PASS
- `readConfig` selector block: `OIDC_ISSUER_URL` → generic mode, SSO active without any Entra variables.
- Generic config assembly: `idp: 'generic'`, `trustTenantEmail` force-false, `tenantId: null` echo.

### 2. Issuer rule table fail-closed with named reasons — PASS
- Pure `validateIssuerUrl(raw)` helper: https required, path-bearing accepted, query/fragment refused, exact-one trailing slash accepted on ANY form (D-139-9), ≥2 refused; loopback carve-out `http://127.0.0.1[:port]` / `[::1]`; `localhost` refused.
- Raw-string adjudication (node:URL normalization trap handled: empty path → `/`), URL object only for scheme/query/fragment/loopback inspection.
- Throws are value-free (D-139-10), prefix family `oidc: issuer config — `.
- 15 rule-table vectors (8 refusals, 5 acceptances, prefix pin, value-free pin) — config suite 68/68 green.

### 3. Ambiguity + no-oracle — PASS
- Both selectors → ambiguity throw; neither → SSO off (null config, no boot log).
- Selector order pinned: `!clientId` null gate → clientId → ambiguity → issuer shape (draft §3).

### 4. Enum-only boot log — PASS
- `oidc: mode=<mode> idp=<idp>` emitted once at config resolve; nothing when SSO off; no credential/URL content.
- Two pinned `deepEqual` assertions in test/oidc-config.test.mjs updated in the same commit as the template change (`idp=entra`); gate (a) regex pin in test/oidc-gates.test.mjs updated in `5c70e487` (sanctioned extension, same survival contract).

### 5. Rule-table coverage + entra unchanged — PASS
- test/oidc-config.test.mjs: 68/68 (47 existing + 21 new/lockstep).
- Entra regression: test/oidc-sso.test.mjs + test/oidc-byte-pin.test.mjs + test/oidc-gates.test.mjs = 67/67, zero golden edits.
- Cert-branch generic guard: first statement of the cert branch, pinned on `config.idp === 'generic'`, named-reason throw (D-139-4).
- Blast radius: `git diff 8215f81f..5c70e487` = oidc.js (+122), test/oidc-config.test.mjs (+150), test/oidc-gates.test.mjs (+9) only. server.js diff empty (D-139-8).

## Deviations (auto-fixed during execution, reviewed)

1. **Public config whitelist** — `createOidc` exposes an explicit field whitelist; `idp`/`assertionAud` were dropped from the public echo, so the config-echo vector (T11) failed. Whitelist extended (no entra deepEqual depends on the public config). Both fields are enum/derived, no credential content.
2. **Gate (a) pin** — test/oidc-gates.test.mjs:122 regex-pinned the mode-only boot-log template; updated to `mode=${config.mode} idp=${config.idp}` as a separate commit `5c70e487` (declared `files: []` in Task 3 — the pin update is part of the sanctioned template change, not a scope expansion).
3. Duplicate `issuer` declaration removed when the selector block landed (same Task 2 commit).

## Full-suite status — 1 accepted red (final gate run)

Final gate re-run at `0f0d3dd4`, after clearing ~5,400 stale `/tmp/projects-*` dirs: **3182 tests / 3149 pass / 1 red / 32 skipped**. The only red is the accepted WIKI-01.

| Red | Class | Evidence |
|---|---|---|
| WIKI-01 (test/wiki-validation-134.test.mjs:64) | Accepted red (owner disposition) | Untriaged draft `docs/draft-sso-generic-idp.md` — do not fix |

Earlier full-suite runs also showed the backup-scheduler overlap test red; that was environmental (`/tmp` per-user quota, see below) and clears once stale fixture dirs are removed. It now passes 13/13 both isolated and in-suite.

### backup-scheduler root cause (new finding, not a code regression)

- The test writes a 48 MB `blob.bin` into the server data dir (`os.tmpdir()`) and the export copies it — a 96 MB live footprint.
- `/tmp` (tmpfs, remounted with `usrquota`) admits only ~88 MiB of **new** allocations for uid 1000: a standalone `copyFileSync` of a 48 MB file fails `EDQUOT` ("Unknown system error -122"), reproducible outside the test with plain `cp`/Python.
- Mechanism inside the test: the copy throws → the scheduled fire records an honest `failed` row (the D-06 throw path, working as designed) → the assertion `current.stage === 'done'` fails with `'failed' !== 'done'`.
- Proof it is environmental, not code: the same test passes isolated with `TMPDIR=/dev/shm` (`/dev/shm` quota ~1.27 GB): **1/1 pass**. The test also fails at base commit `8215f81f` and at every historical commit where it exists.
- Recommended owner action (outside phase scope): raise the `/tmp` usrquota for uid 1000, or run the suite with `TMPDIR=/dev/shm`. Also noted: ~5,474 stale `/tmp/projects-*` test dirs (~5 GB) accumulated — cleanup candidates.

## Commits

- `b3a3cad5` — validateIssuerUrl + issuer rule-table vectors (TDD)
- `363a5d51` — dual selector + generic assembly + cert guard + idp boot log + whitelist extension
- `5c70e487` — gate (a) boot-log pin update

## Must-haves (139-01-PLAN.md) — all verified