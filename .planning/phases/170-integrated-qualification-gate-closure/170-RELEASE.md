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
6aef8f4ab65b407989b1bd00e97a19b0a3757d47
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

(pending — appended by task 2 after `gh` reports the run)
