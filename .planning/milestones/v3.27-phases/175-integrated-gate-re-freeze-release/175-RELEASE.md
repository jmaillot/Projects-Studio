# 175 — Release Record: v3.27.0

Recorded 2026-12-12 by plan 175-03. All outputs verbatim from the commands shown.

## Pre-tag checks

Latest-tag probe (AC-2 version derivation, AGENTS.md rule 2):

```
$ git tag --list 'v*' --sort=-v:refname | head -1
v3.26.3
```

`v3.26.3` → this feature milestone is a minor bump → `v3.27.0`.

**Tag-shape decision (D-10 reading):** the milestone decisions name `v3.27` as the release identity; the plan reads that as a **minor-level bump with no patch-level increment**, NOT as omitting the patch component — the tag is therefore `v3.27.0`, not `v3.27`. Rejected alternative, and why: `v3.27` is not a valid semver tag, so `docker/metadata-action`'s `type=semver,pattern={{version}}` would SKIP it (a warning, not a failure), publishing `latest` only; the image could not be "in sync" with `package.json` 3.27.0 (SC5), and it would contradict the only release shape this repo documents (`v3.26.0` — a minor bump carrying the patch component).

`v3.27.0` did not exist before this plan (`git tag --list 'v3.27*'` → empty).

Tagged commit (TAGGED = `git rev-parse HEAD` at tagging time; the seal commit `f67c8f62` — nothing is committed between seal and tag):

```
$ git rev-parse HEAD
f67c8f626159af20c1fe6311756c55bc32e8b3b7
```

Gate row measured candidate (from `evidence/175-EVIDENCE-MANIFEST.jsonl`, last `kind:"gate"` row): `da66fe9e7a4c1985524d3421f2e633cc03c1f6d5`. The tagged commit descends from it with an empty non-`.planning` diff (check 2), so the tagged tree IS the measured tree.

1. Non-planning working tree clean:
```
$ git status --porcelain -- . ':!.planning'
(empty)
```

2. Tagged tree equals the measured tree (candidate → TAGGED):
```
$ git diff --stat da66fe9e7a4c1985524d3421f2e633cc03c1f6d5 f67c8f626159af20c1fe6311756c55bc32e8b3b7 -- . ':!.planning'
(empty)
```

3. Gate-row candidate is an ancestor of the tagged commit:
```
$ git merge-base --is-ancestor da66fe9e7a4c1985524d3421f2e633cc03c1f6d5 f67c8f626159af20c1fe6311756c55bc32e8b3b7
(exit 0 — ancestor OK)
```

4. package.json at the tagged commit:
```
$ git show f67c8f62:package.json  →  "version": "3.27.0"
```

No-reuse probe:
```
$ git tag --list 'v3.27*'
(empty before tagging)
```

## Push outputs

Branch pushed BEFORE the tag (local `main` was 149 commits ahead of `origin/main` `92dbbda3`; the push is a fast-forward and triggers its own CI run beside the tag run):

```
$ git push origin main
To github.com:jmaillot/Projects-Studio.git
   92dbbda3..f67c8f62  main -> main
```

```
$ git push origin v3.27.0
To github.com:jmaillot/Projects-Studio.git
 * [new tag]           v3.27.0 -> v3.27.0
```

## Tag object

```
$ git rev-parse v3.27.0
644416fb6611f948578df373841af2b1e034d9e4
$ git rev-parse v3.27.0^{commit}
f67c8f626159af20c1fe6311756c55bc32e8b3b7
$ git cat-file -t v3.27.0
tag
```

Exact tag message:

> v3.27 Everything Carried — phases 171-175; candidate da66fe9e (tagged tree f67c8f62, non-.planning diff empty): 3648 tests / 3614 pass / 0 fail / 34 skipped, exit 0; gate receipt in 175-GATE.md

Note on the two SHAs: the tag message's short SHA after "candidate" is the **measured** gate-row candidate `da66fe9e` (from the evidence manifest row, never a re-derived value), and `f67c8f62` is the **tagged** commit. The non-`.planning` diff between them is empty (check 2 above), so the observed quadruple the tag cites (3648 / 3614 / 0 / 34, exit 0) is the row's own footer. Both SHAs are recorded here for traceability (T-175-09).

Gate row source: `.planning/phases/175-integrated-gate-re-freeze-release/evidence/175-EVIDENCE-MANIFEST.jsonl`, kind `gate` (last row), candidate `da66fe9e7a4c1985524d3421f2e633cc03c1f6d5`, observed tests 3648 / pass 3614 / fail 0 / skip 34, exitCode 0, allGreen true, skipMultisetDigest `7b68e6aa…`, d06Attestation EMPTY.

## Publish confirmation

Checked at 2026-12-12T13:00:19Z (UTC). All figures copied verbatim from `gh`.

Commands used:

```
$ gh run list --repo jmaillot/Projects-Studio --limit 10 --json databaseId,event,headBranch,status,conclusion,displayTitle,createdAt
$ gh run view 48976027039 --repo jmaillot/Projects-Studio --json status,conclusion
$ gh run view 48976027039 --repo jmaillot/Projects-Studio --json jobs
```

- Run id: **48976027039** (event `push`, headBranch `v3.27.0`, created 2026-12-12T12:47:32Z)
- URL: https://github.com/jmaillot/Projects-Studio/actions/runs/48976027039
- Run status/conclusion: `completed` / `success`
- `docker-publish` job (id 150637783261, https://github.com/jmaillot/Projects-Studio/actions/runs/48976027039/job/150637783261): conclusion **`success`** (12:48:19Z → 12:49:31Z)
- Image reference: `ghcr.io/jmaillot/projects-studio` (per `.github/workflows/ci.yml` `docker-publish` job; only `gh`-printed figures recorded)
- Other jobs in the run: e2e `success`, docker-build `success`, build `success`, wiki-fence `success`; flk06-diagnosis and d89-diagnosis `skipped` (dispatch-only, not triggered)
- The main-branch runs for the same-time branch push (48976025355 / 48976025354, headBranch `main`) are separate and do not publish

Verdict: **docker-publish run 48976027039 concluded `success`.** Tag untouched — `git rev-parse v3.27.0^{commit}` remains `f67c8f626159af20c1fe6311756c55bc32e8b3b7`.

