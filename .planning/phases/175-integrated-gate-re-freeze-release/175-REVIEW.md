---
phase: 175-integrated-gate-re-freeze-release
reviewed: 2026-12-12T13:12:50Z
depth: deep
files_reviewed: 11
files_reviewed_list:
  - .gitignore
  - CHANGELOG.md
  - package.json
  - package-lock.json
  - eslint.config.js
  - test/release-identity.test.mjs
  - test/notif-hydration.test.mjs
  - test/time-timer-client.test.mjs
  - test/time-timer.test.mjs
  - test/helpers/real-timer-bar-loader.mjs
  - test/helpers/timer-go-loader.mjs
findings:
  critical: 0
  warning: 4
  info: 7
  total: 11
status: issues_found
---

# Phase 175: Code Review Report

**Reviewed:** 2026-12-12T13:12:50Z
**Depth:** deep
**Files Reviewed:** 11
**Status:** issues_found

## Summary

Scope was derived from the phase's own commits, not from the v3.26.3→HEAD range: the release-authoring commits for phases 172/173 (`server.js`, `src/**`, the 172/173 test files) appear in that range but are prior-phase product scope. Phase 175 itself touched exactly **three** non-`.planning` commits and 11 files:

- `cc7784d5` — four-surface release-identity bump to 3.27.0 (`package.json`, `package-lock.json`, `CHANGELOG.md`, `test/release-identity.test.mjs`)
- `d6d572cb` — `.gitignore` gains `.claude/`
- `da66fe9e` — the D-14 pre-gate fix batch (`eslint.config.js`, two module loaders, three test files; formatting + 3 assertion-neutral edits)

**No product byte was moved by this phase** — verified, not assumed: `git diff --stat da66fe9e HEAD -- . ':!.planning'` is empty, and `git diff --stat 86c7b57d da66fe9e -- . ':!.planning'` is the six-file fix batch.

**No Critical findings.** Every executable edit in the batch is assertion-neutral and I proved it rather than trusting the claim: the two `no-regex-spaces` fixes are regex-equivalent on the real source (`/async stopTimer\(decision\) \{[\s\S]*?\n  \},/` and `…\n {2}\},/` produce byte-identical match slices on `src/core/api.js` — 561 and 225 chars, and are identical to each other); `memberMid` has zero remaining references in `test/time-timer.test.mjs`; the loader diffs are pure Prettier output with no token change. Lint (`npx eslint .` → 0) and `format:check` (`prettier --check .` → "All matched files use Prettier code style!") reproduce at HEAD, the four touched suites run 58/58 pass, and an independently invoked full `npm test` reproduces the gate's quadruple exactly (**3648 / 3614 / 0 / 34, exit 0**).

The findings that remain are **record-accuracy and exemption-durability defects**, which in this repository are load-bearing: the release record states a byte-identity that `cmp` disproves, the shipped CHANGELOG omits the red first gate invocation, and the new lint exclusion rests on an unpinned premise whose stated justification is factually wrong for one of the two files it covers.

### Verification performed (evidence, not assertion)

| Claim in the phase record | Check | Result |
| --- | --- | --- |
| Gate row green at `da66fe9e`, 3648/3614/0/34 | footer of `evidence/gate-raw/da66fe9e…/test-stdout.txt`; `grep -c '^✖'`; **plus an independent full-suite re-run at HEAD** | `tests 3648 / pass 3614 / fail 0 / skipped 34 / cancelled 0`, zero `✖` marks, 34 skip marks; the re-run (`npm test`) reproduced **3648 / 3614 / 0 / 34, exit 0** exactly |
| Raw captures match their recorded digests | `sha256sum` of the four stdout files vs `rawDigests` | all four prefixes match (`6000b8013c8c`, `2e152a3f2990`, `9ce40d782186`, `4b6fb96321b1`) |
| Sealed listing pair frozen at 1,273 files | `wc -l`, `cmp`, `sha256sum` | 1273 / 1273, `cmp` silent, both aggregate `1bfb3fbc854bbfeb157cf36323fd4949f50ec0d9b2f35fa1e985da7f5b156c18` |
| Skip reference digest `d5dc5eee…` | `sha256sum skip-multiset-33.txt` | matches |
| Tagged tree == measured tree | `git diff --stat da66fe9e f67c8f62 -- . ':!.planning'` | empty |
| `v3.27.0` published (`docker-publish`) | `gh run view 48976027039` | `completed` / `success` |
| Fix batch assertion-neutral | per-file re-runs; `git show -w` | 58/58 pass across the four touched suites; loader diffs whitespace-only |
| **Allowance "copied verbatim byte-for-byte"** | `cmp` vs the archived 170 allowance | **FAILS — see WR-01** |

Not independently verifiable from this environment: the GHCR image tags (`gh` token lacks `read:packages`). The workflow's `type=semver,pattern={{version}}` + the successful tag-run are consistent with a `3.27.0` image, but that is inference, not proof.

## Warnings

### WR-01: The release record claims a byte-identical skip-allowance copy-forward that `cmp` disproves

**File:** `CHANGELOG.md:14` (shipped), also `.planning/phases/175-integrated-gate-re-freeze-release/evidence/skip-allowance.txt:3` and `175-01-SUMMARY.md:116`
**Issue:** The CHANGELOG states "skip allowance copied forward byte-identically from the archived 170 file". It was not. Comparing the two files:

```text
$ cmp evidence/skip-allowance.txt \
      .planning/milestones/v3.26-phases/170-…/evidence/skip-allowance.txt
… differ: byte 28, line 1
```

Three header lines differ (1, 5, 7): the run label (`170 gate run` → `175 gate run`), the referenced archive path, and the phase range (`phases 168 and 169` → `phases 171–174`). The **three `±` delta lines are byte-identical** (`grep -E '^[+-][0-9]'` on both, then `cmp` → identical), which is exactly what `175-01-PLAN.md:147` instructed ("rewrite only the `#` header's provenance"). So the plan was followed and the plan's own verify (`== byte-identical to the archived 170 allowance's` [delta lines]) is accurate — only the *wording* of the shipped record is wrong. This matters more than a normal typo here: byte-identity is the repo's proof primitive (SC3 rests on it), and the artifact itself warns that "a reworded one is an unnamed delta wearing the old name" two lines above the reworded header. A future reader auditing v3.27 cannot distinguish "verbatim copy" from "reconciled and re-pointed" without redoing this `cmp`.
**Fix:** State the bounded claim everywhere:
```markdown
- Phase 175 — integrated gate re-freeze & release: the ordinary qualification gate re-sealed at the
  measured candidate (skip allowance's three ± delta lines copied forward byte-identically from the
  archived 170 allowance; the `#` provenance header re-pointed to 175, per 175-01-PLAN.md:147;
  sealed-evidence listing pair frozen at 1,273 files), then tagged and published.
```
and in `skip-allowance.txt:3`, replace "copied VERBATIM (byte-for-byte) from …" with "the three ± delta lines copied verbatim (byte-identical); the `#` header re-pointed to 175".

### WR-02: The shipped CHANGELOG says the gate "re-sealed once" and omits the red first invocation

**File:** `CHANGELOG.md:14`
**Issue:** The 3.27.0 entry reads "the ordinary qualification gate re-sealed once at the measured candidate", with no mention anywhere in the section of the D-14 halt. In fact the gate was invoked twice: run 1 at `86c7b57d` exited 1 (`lint=1`, `formatCheck=1`, both rows in `evidence/175-EVIDENCE-MANIFEST.jsonl`), the seal halted, and only the owner-authorized re-run at `da66fe9e` was green. A reader of the public release record — the artifact this repo treats as "the account of what shipped must be true" (the stated reason `test/release-identity.test.mjs`'s link sweep exists) — would conclude the milestone passed the gate first try at a single candidate. Every internal record (SUMMARY, PREDICTION addendum, manifest) is honest; only the shipped summary is not. Note the neighbouring 3.26.0 entry makes the weaker, true statement ("the gate runs against the final candidate"), so this is a new wording regression, not an inherited convention.
**Fix:** One clause, no new evidence burden:
```markdown
- Phase 175 — integrated gate re-freeze & release: the first gate invocation at 86c7b57d went red on
  lint/format (D-14 halt, row preserved); after the assertion-neutral fix batch the ordinary gate
  re-sealed green at da66fe9e (…), then the release was tagged and published.
```

### WR-03: The new `ignores` exemption contradicts the repo's documented lint convention and its premise is unpinned

**File:** `eslint.config.js:6-16`
**Issue:** `ignores` now drops `test/fixtures/pass-token-gate-weakened.mjs` and `…-wrapped.mjs` from **every** rule, permanently, and nothing keeps that decision honest. This config's own comments record the owner's D-09 position twice — "declaration + rule configuration, **never an ignores entry**, never a rule off" for `.planning` diagnostics (lines 61-63), "Exempted BY SYMBOL NAME" for the sealed 162 modules (lines 79-88). The new comment answers that objection correctly for the immediate case (a file that cannot parse cannot be rule-configured), but the premise is unpinned: if either fixture later becomes parseable — wrapped in an exported function, exactly as `pass-token-gate-call-rewritten.mjs` already is — the ignore survives and lint silently skips a file that is now fully lintable and encodes an auth-bypass shape. No test references `eslint.config.js` (`grep -rn "eslint.config" test/*.test.mjs` → no matches), so this is the only D-09-class exemption in the config with no pin behind it.
**Fix:** Keep the ignore (it is the only option for an unparseable file) and pin the premise in the existing token-gate suite:
```js
/* the two eslint-ignored fixtures must stay unparseable — if one becomes a module,
   the ignore is stale and the file must be linted again (D-09: never an unpinned exemption) */
for (const f of ['pass-token-gate-weakened.mjs', 'pass-token-gate-wrapped.mjs']) {
  await assert.rejects(
    import(new URL(`./fixtures/${f}`, import.meta.url)),
    err => err instanceof SyntaxError,
    `${f} now parses — remove its eslint ignores entry and lint it`,
  );
}
```

### WR-04: The exemption's stated justification ("prettier-ignored in-file") is false for one of the two files

**File:** `eslint.config.js:10-11` (and the `da66fe9e` commit message, and `175-PREDICTION.md` addendum)
**Issue:** The comment says the two fixtures "cannot be parsed as such; eslint never lints them, **exactly as prettier never formats them (in-file prettier-ignore)**", and the commit message says "the two Phase 173 pass-token fixtures (preserved bug fragments, **prettier-ignored in-file**)". Only the *wrapped* fixture carries `/* prettier-ignore */`; the weakened one does not:

```text
$ grep -c "prettier-ignore" test/fixtures/pass-token-gate-*.mjs
weakened.mjs:0   wrapped.mjs:1   call-rewritten.mjs:0
$ npx prettier --check test/fixtures/pass-token-gate-weakened.mjs
All matched files use Prettier code style!   # i.e. prettier DOES format it
```

So the mirror-image argument used to justify the lint exclusion ("the exemption mirrors their formatting status") does not hold for one of its two subjects. Consequence: `weakened.mjs` is inside `prettier --check` but outside `eslint`, so an edit that Prettier would reflow reds the format leg while lint stays silent about whatever the reflow breaks — the two tools' coverage of a security-gate fixture now diverges, and the config comment asserts they agree.
**Fix:** Either add `/* prettier-ignore */` to `pass-token-gate-weakened.mjs` (making the claim true and protecting the verbatim bug shape from reflow, consistent with its twin), or correct the comment to "excluded from lint because a fragment cannot parse; the wrapped fixture is additionally prettier-ignored". The first is the better fit for a preserved-bug artifact.

## Info

### IN-01: Indentation-exact source-scrape pins stay brittle after the `{2}` fix

**File:** `test/time-timer-client.test.mjs:185,458`
**Issue:** `\n {2}\},` is exactly equivalent to the old `\n  \},` (verified against `src/core/api.js`: identical 561-char and 225-char match slices), so the fix is safe — but the pin still terminates on a literal two-space-indented `},`, i.e. on the *formatting* of a product file. This phase is the demonstration of the cost: a `format:check` red forced edits to pins that were previously green. Pins fail closed (`assert.ok(stopBlock)`), so no silent pass is possible.
**Fix:** Anchor the slice on a body marker instead of the closing indentation, e.g. `/async stopTimer\(decision\) \{[\s\S]*?adoptRevision\(r\.data\)[\s\S]*?\n {2}\},/`, or assert on the parsed method's text so a reindent cannot move the boundary.

### IN-02: `175-GATE.md` carries a stale instrument title and a dangling evidence path

**File:** `175-GATE.md:1,18`
**Issue:** The receipt is titled `# 167-GATE — ordinary-gate attempt receipt` and cites `.planning/phases/160-evidence-intake-baseline-freeze/evidence/skip-reference/skip-multiset-33.txt`, which does not exist — the file lives at `.planning/milestones/v3.24-phases/160-…/…`. `175-02-SUMMARY.md` records both as deliberate (editing the instrument post-gate would move a non-`.planning` byte), so this is disclosed, not hidden. Flagged only because `test/release-identity.test.mjs` exists precisely to stop records from pointing at paths that open nothing; the same doctrine applied to `.planning` receipts would catch this class earlier.
**Fix:** None now (don't touch the instrument mid-gate). When the next gate run renders a receipt, have the instrument title itself from the phase id and resolve the reference path at render time.

### IN-03: The identity gate still has an unasserted fifth surface — the git tag

**File:** `test/release-identity.test.mjs:33-57`
**Issue:** The test pins `package.json`, both lockfile fields and the CHANGELOG heading. It cannot see the tag, which is exactly the surface named in its own failure message ("v3.14 left the tag/version gap, healed at v3.15 close"). For v3.27.0 that binding was verified by four manual commands in `175-RELEASE.md` (`rev-parse`, ancestry, `git show`, `diff --stat`). One human slip in a future close re-opens a class this file was written to close.
**Fix:** Add a tag-aware case that skips cleanly when the tag is absent or the clone is shallow:
```js
const tag = execFileSync('git', ['tag', '--points-at', 'HEAD'], { cwd: REPO_ROOT, encoding: 'utf8' }).trim();
if (tag.startsWith('v')) assert.equal(tag, `v${pkg.version}`, 'a tag on HEAD must name the manifest version (REL-01 tag surface)');
```

### IN-04: The red gate row carries `exitCode: 0`, distinguishable only via `allGreen`

**File:** `.planning/phases/175-integrated-gate-re-freeze-release/evidence/175-EVIDENCE-MANIFEST.jsonl:1`
**Issue:** The run-1 row reads `"exitCode": 0, "allGreen": false` because `exitCode` is documented as the **test leg's** code (`scripts/qualify/gate.mjs:506-519`); the actual failing legs live in `commandExitCodes` (`lint: 1, formatCheck: 1`). Anyone scanning for `exitCode` alone reads a red run as green. Append-only discipline means the row cannot be fixed — this is a note for the next instrument revision, not a request to edit evidence.
**Fix:** In a future `buildGateRow` revision, rename to `testExitCode` (or emit `verdict: 'RED'|'GREEN'`), keeping the schema additive for old rows.

### IN-05: The release-identity expectation is written twice, in the assert and in its own message

**File:** `test/release-identity.test.mjs:36-37`
**Issue:** `'3.27.0'` appears as the expected value and again inside the failure message. A future bump via `npm version` that edits one and not the other yields a red whose message asserts the *previous* version — the same "the edit pattern missed" failure that produced the 3.26.3 heal (recorded two entries below in CHANGELOG).
**Fix:** `const EXPECTED = '3.27.0';` then `assert.equal(pkg.version, EXPECTED, \`package.json version must be ${EXPECTED} (REL-01 …)\`)`.

### IN-06: `.claude/` ignores the whole directory, wider than the stated rationale

**File:** `.gitignore:20-21`
**Issue:** The comment and `175-01-PLAN.md:114` justify the entry as "agent worker artifacts (machine-local)" / "the worker logs also must not enter a release commit". The pattern covers everything — including config a project would normally want versioned (`.claude/settings.json`, `commands/`, `agents/`, `skills/`). Today the directory holds only `worktrees/` (`git ls-files .claude` → 0 files), so nothing is lost yet; the risk is that a future project skill is created, never committed, and never noticed because `git status` stays clean.
**Fix:** Narrow to what the rationale actually targets, e.g. `.claude/worktrees/` plus `.claude/settings.local.json`; or keep `.claude/` and add a one-line comment that project-shareable agent config must live outside it.

### IN-07: Module loaders match by substring, not by path identity

**File:** `test/helpers/real-timer-bar-loader.mjs:28`; `test/helpers/timer-go-loader.mjs:87`
**Issue:** `parent.includes('time-timer-client.test.mjs')` and `resolved.url.endsWith('/core/theme.js')` are tolerant matches (pre-existing, formatting-only in this phase). A future test file whose name contains `time-timer-client.test.mjs`, or a module at `…/some-core/theme.js`, is silently served the real/stubbed module — a wrong-graph load that would read as a product failure rather than a loader bug.
**Fix:** Compare normalised URLs (`parent === REQUIRED_PARENT_URL`, `resolved.url === new URL('/src/core/theme.js', ROOT).href`) and let the suffix match be the documented last resort.

---

_Reviewed: 2026-12-12T13:12:50Z_
_Reviewer: the agent (gsd-code-reviewer)_
_Depth: deep_