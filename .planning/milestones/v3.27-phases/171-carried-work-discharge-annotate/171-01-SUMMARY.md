---
phase: 171
plan: 01
subsystem: repo-governance / evidence-records / release-identity
tags: [documentation, adjudication, release, tagging]
requires: []
provides:
  - ".planning/milestones/v3.27-CLOSURE-RECORD.md (terminal record for todo 134, PROC-02, PROC-03, ADM-01)"
  - "AGENTS.md release-tagging rule scoped to code-bearing pushes"
  - "MAIL_REPLY_TO bullet on both wiki locales"
  - "release identity 3.26.2 + annotated tag v3.26.2 (pushed, docker-publish success)"
affects:
  - "Phase 172 runs on a provably byte-free product zone"
key-files:
  created:
    - ".planning/milestones/v3.27-CLOSURE-RECORD.md"
    - ".planning/todos/completed/2026-12-10-deferred-mail-reply-to.md"
  modified:
    - "AGENTS.md"
    - "docs/wiki/en/deploy-first-run-accounts.md"
    - "docs/wiki/fr/deploy-first-run-accounts.md"
    - "CHANGELOG.md"
    - "package.json"
    - "package-lock.json"
    - "test/release-identity.test.mjs"
    - ".planning/seeds/SEED-261119-f3w-domain-admission-rules.md"
    - ".planning/ROADMAP.md"
    - ".planning/REQUIREMENTS.md"
    - ".planning/STATE.md"
key-decisions:
  - "PROC-01: rule sentence landed verbatim with a 'Rule:' lead-in so the D-13 verbatim text appears un-capitalized; heading, rule 1 and paragraph all state the code-bearing scope"
  - "AGENTS.md paragraph freely wrapped (prettier proseWrap: preserve accepts both shapes)"
  - "Todo 134 moved to completed/ with status: completed and resolves_phase cleared (no dangling 171 pointer)"
requirements-completed: [PROC-01, PROC-02, PROC-03, ADM-01]
duration: ~40 min
completed: 2026-12-10
coverage:
  - deliverable: "AGENTS.md tagging rule scoped to code-bearing pushes (heading, rule 1, paragraph)"
    verification: [{ kind: command, ref: "grep verbatim rule sentence + prettier --check AGENTS.md", status: pass }]
    human_judgment: false
  - deliverable: "Closure record with measurement log + four adjudication sections"
    verification: [{ kind: command, ref: "grep section headings + pointer-resolvability greps (oidc.js:178, server.js:15781, mcp.js:1309, wiki pages)", status: pass }]
    human_judgment: false
  - deliverable: "ESLint attestation exit 0 at baseline SHA"
    verification: [{ kind: command, ref: "npx eslint . (exit 0, no output) at a5c3b0aab7d77cbb4e6d35435b2c538069075dea, pre-edit", status: pass }]
    human_judgment: false
  - deliverable: "MAIL_REPLY_TO wiki bullets (en+fr) without moving page-count pins"
    verification: [{ kind: command, ref: "node --test test/wiki-phase-gate.test.mjs test/wiki-structure.test.mjs (30 pass, fail 0)", status: pass }]
    human_judgment: false
  - deliverable: "Release identity 3.26.2 on four surfaces + full suite green"
    verification: [{ kind: command, ref: "node --test test/release-identity.test.mjs + npm test (3576 tests, 3542 pass, 0 fail, 34 skipped)", status: pass }]
    human_judgment: false
  - deliverable: "Tag v3.26.2 pushed on the landing commit; docker-publish success"
    verification: [{ kind: command, ref: "gh run view 48659835433 (headBranch v3.26.2) — docker-publish: success; git merge-base --is-ancestor v3.26.2 origin/main exit 0", status: pass }]
    human_judgment: false
  - deliverable: "Zero product bytes moved"
    verification: [{ kind: command, ref: "git diff --stat v3.26.1..HEAD -- server.js src export mcp.js (empty) + i18n pin suites 30/30", status: pass }]
    human_judgment: false
---

# Phase 171 Plan 01: Carried-Work Discharge & Annotate Summary

Four carried workstreams discharged on measured evidence in one closure record, the release-tagging rule scoped to code-bearing pushes, release identity bumped to 3.26.2 and tagged — with zero product bytes moved.

**Duration:** ~40 min · **Tasks:** 5 · **Commits:** 9 (see below)

## Accomplishments

- **PROC-01** — `AGENTS.md` §Release tagging scoped to code-bearing pushes: heading `## Release tagging (mandatory for code-bearing pushes)`, the D-13 verbatim rule sentence in the paragraph, rule 1 carrying `code-bearing`, rules 2-5 byte-identical (verified greps + prettier).
- **PROC-02** — `.planning/milestones/v3.27-CLOSURE-RECORD.md` records `npx eslint .` → exit 0, no output, at the pre-edit baseline `a5c3b0aab7d77cbb4e6d35435b2c538069075dea` (D-07 ordering); the four v3.18 accepted errors traced accepted (`oidc.js:175`/`:177`, `test/oidc-docs.test.mjs:219`/`:225`) → repaired (`36afd1a6`, v3.18.2) → current (`oidc.js:178`/`:181`, `test/oidc-docs.test.mjs:233`/`:239`), with the roadmap's "v3.24" label corrected explicitly (sweep pointers `167-01-SUMMARY.md:104`, `edd4721f`/`22f51578`) — zero edits.
- **PROC-03** — all four v3.17 wiki-debt items adjudicated with live `file:line` pointers: `switcherTarget` **live — do not delete** (`src/core/wiki-site.js:76` + test pins), search empty state and 404 breadcrumb discharged, Playwright fence cited (80/80, not re-run). No item dropped, zero source edits.
- **ADM-01** — evidence walk with code + covering-test pointer per seed requirement; honest door count (five boot-log doors at `server.js:15781` + the MCP door at `mcp.js:1309-1315` as the sixth enforcement point); deny-list recorded **out of scope**; seed `SEED-261119-f3w` line 3 → `status: implemented (verified v3.27)`.
- **Todo 134** — record-only discharge; moved to `.planning/todos/completed/2026-12-10-deferred-mail-reply-to.md` (`status: completed`, `resolves_phase: ""`).
- **Wiki** — one `MAIL_REPLY_TO` bullet each on `docs/wiki/{en,fr}/deploy-first-run-accounts.md` mirroring `docs/DEPLOY.md:1016-1025`; corpus pins still 31 (30/30 wiki suites green).
- **Release identity** — `npm version 3.26.2 --no-git-tag-version` (three fields), forced test literal + appended reason clause, `## [3.26.2]` CHANGELOG section first; `release-identity` green; full suite **3576 tests / 3542 pass / 0 fail / 34 skipped**.
- **Push + tag** — one code-bearing push to `main` (`407a9ced`), annotated tag `v3.26.2` pushed on it; tag-run `48659835433` selected explicitly by `headBranch == "v3.26.2"`; **`docker-publish` conclusion: success**; publish record appended to the closure record.
- **Bookkeeping** — REQUIREMENTS.md checkboxes `[x]` + traceability `Complete` for ADM-01/PROC-01/PROC-02/PROC-03; ROADMAP Phase 171 entry checked, `**Plans**: 1 plan (171-01)`, progress row `1/1 Complete` (siblings 172-175 `TBD` untouched, verified per-block); STATE.md counters updated.

## Measurement log (verbatim values)

- `npx eslint .` → no output, **exit 0**, at `a5c3b0aab7d77cbb4e6d35435b2c538069075dea` (pre-edit).
- Full suite at final commit: **3576 tests, 3542 pass, 0 fail, 34 skipped, exit 0**.
- `node --test test/i18n-shell.test.mjs test/i18n-toast.test.mjs` → 30 pass / 0 fail (pins 634/96/64 + verb triple unchanged).
- Tag `v3.26.2` → landing commit `407a9ced` (annotated, pushed); `docker-publish` (run `48659835433`): **success**.
- Heal tag `v3.26.3` → commit `2acd79c2` (annotated, pushed, owner-approved); `docker-publish` (run `48663315580`): **success**.
- Zero-byte gate `git diff --stat v3.26.1..HEAD -- server.js src export mcp.js` → empty at every checkpoint and at the landing commit.

## Commits

| Hash | Content |
|---|---|
| `cb372d2f` | AGENTS.md scope + closure record skeleton |
| `4e2ce55a` | four adjudication sections |
| `aaa07415` | todo move (git mv) |
| `dcf72147` | todo frontmatter (completed + resolves_phase cleared) |
| `407a9ced`* | wiki bullets, seed discharge, bookkeeping (also the tagged landing commit) |
| `3f180c5f` | STATE.md counters |
| `8c26135f` | release identity 3.26.2 (four surfaces) |
| `cf88b55c` | publish record appended to closure record (pushed after tag) |

*Note: the Task-3 wiki/seed/bookkeeping commit landed as `407a9ced` (the original `aaa07415` commit captured only the `git mv`; the staged follow-up `407a9ced` completed it and became the tag's landing commit — the tag therefore points at a tree carrying all Task 1-4 work, verified by `git merge-base --is-ancestor v3.26.2 origin/main` and the pre-flight version/CHANGELOG checks).

## Deviations from Plan

**[Rule 1 - Missing critical] Reason-string clause missed** — Found during: verification (W1) | Issue: the planned `; v3.26.2 carries the Phase 171 …` clause was never appended to `test/release-identity.test.mjs`'s reason string (the edit pattern missed; the gate stayed green since it asserts version equality only) | Fix: owner-approved heal — clause appended, `npm version 3.26.3`, CHANGELOG heal entry, annotated tag `v3.26.3` pushed, `docker-publish` success (run `48663315580`) | Files modified: `test/release-identity.test.mjs`, `package.json`, `package-lock.json`, `CHANGELOG.md` | Verification: `release-identity` 2/2 green, prettier green, zero-byte diff empty | Commit `2d3415d4`, tag `v3.26.3`.

**Total deviations:** 1 auto-fixed (missing append-only clause). **Impact:** none on behavior; cost one heal tag (v3.26.3) and one image republish, both recorded in the closure record's heal section.

## Issues Encountered

None.

## Self-Check: PASSED

- All 5 tasks executed, each verified against its `<acceptance_criteria>` before proceeding.
- Plan-level `<verification>` block: all commands run and green (eslint 0, release-identity green, wiki suites green, i18n pins green, full suite 3542 pass / 0 fail, prettier green on the four checked files, zero-byte diff empty, tag pushed + ancestor check 0, gh run conclusion `success`).
- SUMMARY committed after all production commits (atomic close-out order respected).

## Next Phase Readiness

Phase 172 (product wave) can run on the proven byte-free zone: `git diff --stat v3.26.1..HEAD -- server.js src export mcp.js` is empty and the pin suites are unchanged. Phase 172 is ready for `/gsd-plan-phase 172`.
