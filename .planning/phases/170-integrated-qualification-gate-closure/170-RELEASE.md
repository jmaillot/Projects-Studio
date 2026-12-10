# 170 — Release Record: v3.26.0

Recorded 2026-12-10 by plan 170-06. All outputs verbatim from the commands shown.

## Pre-tag checks

Latest-tag probe (AC-2 version derivation):

```
$ git tag --list 'v*' --sort=-v:refname | head -1
v3.25.10
```

`v3.26.0` did not exist before this plan (`git tag --list 'v3.26*'` → empty).

Tagged commit (CAND = HEAD at tagging time):

```
$ git rev-parse HEAD
45c398a89a632b750eb9ccf93603e2528c55a66f
```

1. Non-planning working tree clean:
```
$ git status --porcelain -- . ':!.planning'
(empty)
```

2. Tagged tree equals the measured tree (gate row candidateSha `d7421c6733882569bd1b23b94895f5e13d1dfead` → CAND):
```
$ git diff --stat d7421c6733882569bd1b23b94895f5e13d1dfead 45c398a89a632b750eb9ccf93603e2528c55a66f -- . ':!.planning'
(empty)
```

3. Gate-row candidate is an ancestor of the tagged commit:
```
$ git merge-base --is-ancestor d7421c6733882569bd1b23b94895f5e13d1dfead 45c398a89a632b750eb9ccf93603e2528c55a66f
(exit 0 — ancestor OK)
```

4. package.json at the tagged commit:
```
$ git show 45c398a8:package.json  →  "version": "3.26.0"
```

## Push outputs

```
$ git push origin main
To github.com:jmaillot/Projects-Studio.git
   855598c1..45c398a8  main -> main
```

```
$ git push origin v3.26.0
To github.com:jmaillot/Projects-Studio.git
 * [new tag]           v3.26.0 -> v3.26.0
```

## Tag object

```
$ git rev-parse v3.26.0
505da03a8559d181a2a9eaff79988e7cd0af2935
$ git rev-parse v3.26.0^{commit}
45c398a89a632b750eb9ccf93603e2528c55a66f
$ git cat-file -t v3.26.0
tag
```

Exact tag message:

> v3.26 Fix the Candidates — phases 168-170; integrated gate at 45c398a8: 3576 tests / 3542 pass / 0 fail / 34 skipped, exit 0; re-freeze and skip allowance recorded in 170-DECISION-Q1.md

Note on the "candidate short SHA": the plan's template substitutes `${CAND:0:8}` where CAND is the commit being tagged — 45c398a8. The gate row's measured candidate is `d7421c67…`; the tagged commit descends from it with an identical non-planning tree (check 2 above, empty diff), so the figures the tag message cites are the row's observed quadruple (3576 / 3542 / 0 / 34, exit 0). Both SHAs are recorded here for traceability.

Gate row source: `.planning/phases/170-integrated-qualification-gate-closure/evidence/170-EVIDENCE-MANIFEST.jsonl`, kind `gate`, observed tests 3576 / pass 3542 / fail 0 / skip 34, exitCode 0, allGreen true, skipMultisetDigest `7b68e6aa…`.

## Publish confirmation

Checked at 2026-12-10T19:20:00Z (UTC). All figures copied verbatim from `gh`.

Commands used:

```
$ gh run list --repo jmaillot/Projects-Studio --limit 10 --json databaseId,event,headBranch,status,conclusion,displayTitle,createdAt
$ gh run view 48624323322 --repo jmaillot/Projects-Studio --json status,conclusion
$ gh run view 48624323322 --repo jmaillot/Projects-Studio --json jobs
```

- Run id: **48624323322** (event `push`, headBranch `v3.26.0`, created 2026-12-10T19:07:15Z)
- URL: https://github.com/jmaillot/Projects-Studio/actions/runs/48624323322
- Run status/conclusion: `completed` / `success`
- `docker-publish` job (id 149431348636, https://github.com/jmaillot/Projects-Studio/actions/runs/48624323322/job/149431348636): conclusion **`success`** — steps all success including "Log in to GHCR" and "Build and push" (19:08:14Z → 19:09:19Z)
- Image reference: `ghcr.io/jmaillot/projects-studio` (per `.github/workflows/ci.yml` docker-publish job; the job log digest was not extracted — only `gh`-printed figures recorded)
- Other jobs in the run: docker-build `success`, e2e `success`, wiki-fence `success`, build `success` (lint / format:check / build / test all `success`); flk06-diagnosis and d89-diagnosis `skipped` (not triggered)
- The main-branch run for the same push (48624323440) is separate and does not publish

Verdict: **docker-publish run 48624323322 concluded `success`.** Tag untouched — `git rev-parse v3.26.0^{commit}` remains `45c398a89a632b750eb9ccf93603e2528c55a66f`.
