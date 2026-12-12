---
phase: 171-carried-work-discharge-annotate
verified: 2026-12-10T22:29:33Z
re_verified: 2026-12-10T22:46:31Z
status: passed
score: 11/11 must-haves verified
covered_files:
  - ".planning/phases/171-carried-work-discharge-annotate/171-01-PLAN.md"
  - ".planning/phases/171-carried-work-discharge-annotate/171-01-SUMMARY.md"
  - "AGENTS.md"
  - "CHANGELOG.md"
  - "docs/wiki/en/deploy-first-run-accounts.md"
  - "docs/wiki/fr/deploy-first-run-accounts.md"
  - "package-lock.json"
  - "package.json"
  - "test/release-identity.test.mjs"
covered_digest: "v2:sha256:db74c9642015999200be1f02fe2eedb49ae5782b09e6bde1516afe6105cb8c3e"
behavior_unverified: 0
overrides_applied: 0
prohibitions_judgment_unverified: 12 # all 12 must_haves.prohibitions are judgment-tier; assessed LLM-judge, non-authoritative — see "Prohibitions (judgment-tier)" below
decision_coverage:
  honored: 20
  total: 20
  not_honored: []
warnings: 4
human_verification: []
---

# Phase 171: Carried-Work Discharge & Annotate Verification Report

**Phase Goal:** Four carried workstreams leave the code path on measured evidence rather than new code — the release-tagging rule is scoped honestly, the v3.18 ESLint "accepted errors" are recorded as already repaired, every v3.17 wiki-debt item is adjudicated against the tree, and the v3.0 admission implementation is verified and the seed discharged — with zero product bytes moved.
**Verified:** 2026-12-10T22:29:33Z (tree HEAD `ad80f54c`, tag land `407a9ced`)
**Status:** passed
**Re-verification:** No — initial verification (no prior `*-VERIFICATION.md` existed in the phase directory)

## Goal Achievement

### Observable Truths

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| 1 | `AGENTS.md` states the scoped tagging rule verbatim (code-bearing pushes need a tag; `.planning`-only exempt; any change outside `.planning/` code-bearing), heading + rule 1 in the same scope, no retained contradiction | ✓ VERIFIED | `AGENTS.md:3` = `## Release tagging (mandatory for code-bearing pushes)`; `tr '\n' ' '` grep finds the D-13 sentence byte-for-byte; `AGENTS.md:13` rule 1 carries `code-bearing`; `git diff a5c3b0aa..HEAD -- AGENTS.md` shows exactly 3 changed regions (heading, paragraph, rule 1) and rules 2-5 untouched |
| 2 | D-04: one shared terminal record holds all four adjudications with a measurement log naming the `npx eslint .` exit code and the HEAD SHA, plus four sections, each item with pointers + verdict | ✓ VERIFIED | `.planning/milestones/v3.27-CLOSURE-RECORD.md` — frontmatter `verdicts:` ×4; `## Measurement log` (line 21) records `exit 0` at `a5c3b0aab7d77cbb4e6d35435b2c538069075dea`; sections `## 1. Todo 134` (:31), `## 2. PROC-02` (:48), `## 3. PROC-03` (:63), `## 4. ADM-01` (:76) |
| 3 | Four v3.18 accepted errors traced accepted → repaired → current (`36afd1a6`; `oidc.js:175`/`:177` + `test/oidc-docs.test.mjs:219`/`:225` → `oidc.js:178`/`:181` + `:233`/`:239`) | ✓ VERIFIED | Record :54-57 table; live `oidc.js:178`/`:181` carry `{ cause: err }`; live `test/oidc-docs.test.mjs:233`/`:239` carry the `{2}` quantifiers; `git show v3.18:oidc.js` line 175/177 and `v3.18:test/oidc-docs.test.mjs` 219/225 confirm the accepted identity; `36afd1a6` = "fix: resolve 15 eslint errors blocking CI lint gate" (2026-12-03), `git tag --contains` → `v3.18.2` |
| 4 | Record corrects the roadmap's `v3.24` attribution explicitly, with a dual pointer for the sweep (`.planning/milestones/v3.24-phases/167-integrated-qualification-ledger-closure/167-01-SUMMARY.md:104` 118→0, `edd4721f`/`22f51578`) | ✓ VERIFIED | Record :59 states the conflation in one sentence; `167-01-SUMMARY.md:104` reads `npm run lint` → exit 0 (118 → 0); `167-DECISION-Q1.md:13` = 118/0/10 files; both commits exist (`edd4721f`, `22f51578`) |
| 5 | `switcherTarget` recorded live — do not delete — with `src/core/wiki-site.js:76` + test pins; each of the other three v3.17 items has its own verdict row | ✓ VERIFIED | Record :69 `live — do not delete` at `src/core/wiki-site.js:76` (export confirmed live), pins `test/wiki-i18n.test.mjs:14`/`:36-52` and `test/wiki-phase-gate.test.mjs:35` (both import the symbol); rows b (:70 `src/wiki/search.js:176-192`), c (:71 `src/core/wiki-site.js:336-344`), d (:72 `e2e/wiki.spec.mjs`, 8 `test(` cases, `e2e:wiki` script) each resolve live |
| 6 | ADM-01 walk reports five boot-log doors (`server.js:15781`) + MCP door as sixth enforcement point; cites deployment coverage on every documented surface (DEPLOY.md + quickstart + proxy-dns in en/fr, own file:line); deny-list out of scope | ✓ VERIFIED | `server.js:15781` prints the 5-door matrix; `mcp.js:66-69` import + `mcp.js:1309-1315` enforcement (`inviteDomainNotAllowed`) resolve; `docs/DEPLOY.md:202-203`/`:237-265`; `docs/wiki/en/deploy-quickstart.md:77-78`, `fr:81-82`, `en/deploy-proxy-dns.md:210-247` (boot line :243), `fr:218-257` (boot line :254) all resolve; deny-list `out of scope` at record :108 |
| 7 | D-18: seed line 3 reads `status: implemented (verified v3.27)`, edited in place, every other field byte-identical | ✓ VERIFIED | `sed -n '3p'` → `status: implemented (verified v3.27)`; `git diff a5c3b0aa..HEAD -- <seed>` = 1 insertion / 1 deletion |
| 8 | Both wiki locales carry a `MAIL_REPLY_TO` bullet mirroring `docs/DEPLOY.md:1016-1025`, front matter and page count untouched | ✓ VERIFIED | `docs/wiki/en/deploy-first-run-accounts.md:174-181`, `fr:189-196`; both diffs add only the bullet block; front matter :1-7 untouched; `node --test test/wiki-phase-gate.test.mjs test/wiki-structure.test.mjs` → 30 pass / 0 fail (31-page corpus pins green) |
| 9 | Four release surfaces agree at 3.26.2 and `release-identity` is green on that commit | ✓ VERIFIED | `package.json:3`, `package-lock.json:3` (root) + `:9` (`packages[""]`), `CHANGELOG.md:8` first heading all `3.26.2`; `test/release-identity.test.mjs:36` forced literal `'3.26.2'`; suite run → 2 tests / 2 pass / 0 fail; at tag land `407a9ced` all four also read 3.26.2 |
| 10 | Tag `v3.26.2` is annotated, on the landing commit, pushed, ancestor of `origin/main`, and the `docker-publish` conclusion is recorded verbatim from `gh` | ✓ VERIFIED | `git cat-file -t v3.26.2` = `tag`; points at `407a9ced432f…`; `git merge-base --is-ancestor v3.26.2 origin/main` exit 0; `git tag --list 'v3.27'` empty; `gh run view 48659835433` (`headBranch: v3.26.2`, sha `407a9ced…`) → `docker-publish: success` (record :117-118 matches) |
| 11 | Zero product bytes: `git diff --stat v3.26.1..HEAD -- server.js src export mcp.js` empty, legacy pins 634/96/64 + verb triple unchanged | ✓ VERIFIED | Diff prints nothing, exit 0; `git status --porcelain server.js src export mcp.js` empty; `node --test test/i18n-shell.test.mjs test/i18n-toast.test.mjs` → 30 pass / 0 fail with pins 634/96/64 asserted in-file |

**Score:** 11/11 truths verified (0 present-but-behavior-unverified). Roadmap success criteria 1-5 map onto these truths: SC1→T1, SC2→T2/T3/T4, SC3→T5, SC4→T6/T7, SC5→T11 (+T9/T10 for the single tagged push).

### Deferred Items

None — all five roadmap success criteria are in scope for this phase and verified.

### Required Artifacts

| Artifact | Expected | Status | Details |
|----------|----------|--------|---------|
| `.planning/milestones/v3.27-CLOSURE-RECORD.md` | Terminal record, 4 sections + measurement log | ✓ VERIFIED | Frontmatter verdicts, measurement log with 40-hex SHA, 4 sections, publish record; no debt markers |
| `AGENTS.md` | Scoped tagging rule | ✓ VERIFIED | Heading/rule 1/paragraph consistent; rules 2-5 byte-identical |
| `docs/wiki/en/deploy-first-run-accounts.md`, `fr/…` | `MAIL_REPLY_TO` bullet | ✓ VERIFIED | One bullet each, positioned after `MAIL_FROM`, mirrors DEPLOY.md behaviours |
| `CHANGELOG.md` | `## [3.26.2]` first section | ✓ VERIFIED | Line 8, precedes `[3.26.1]`, no debt markers |
| `package.json`, `package-lock.json` | Version 3.26.2 on 3 fields | ✓ VERIFIED | `npm version` shape (root + `packages[""]`) |
| `test/release-identity.test.mjs` | Forced literal 3.26.2 | ✓ VERIFIED (see W1) | Literal + "must be 3.26.2" reason prefix updated; suite green |
| `.planning/seeds/SEED-261119-f3w-domain-admission-rules.md` | Line 3 discharge status | ✓ VERIFIED | Single-line diff |
| `.planning/todos/completed/2026-12-10-deferred-mail-reply-to.md` | Moved todo, completed, no dangling pointer | ✓ VERIFIED | Exists with `status: completed`, `resolves_phase: ""`; old path gone |

### Key Link Verification

| From | To | Via | Status | Details |
|------|----|-----|--------|---------|
| `CHANGELOG.md` first heading | `package.json` / `package-lock.json` (root + `packages[""]`) / `test/release-identity.test.mjs:36` | Four-surface gate | ✓ WIRED | All four read 3.26.2 at HEAD and at the tagged tree; test green |
| Tag `v3.26.2` | Landing commit tree | `git merge-base --is-ancestor` | ✓ WIRED | Points at `407a9ced` whose tree already carries 3.26.2 + the CHANGELOG heading |
| Closed-record measurement SHA | Tree ESLint ran on | D-07 ordering | ✓ WIRED | SHA `a5c3b0aa` is the pre-edit baseline; the only lint-relevant diff `a5c3b0aa..HEAD` is the release-identity reason string, and `npx eslint .` on HEAD exits 0 — the attestation is corroborated, not contradicted |
| Wiki `MAIL_REPLY_TO` bullet | `docs/DEPLOY.md:1016-1025` | Content mirror | ✓ WIRED | Same three behaviours + rationale + `test/email-outbox.test.mjs` pointer in both locales |
| Closure record | Seed line 3 status | Verification pointer | ✓ WIRED | Record §4 verdict names the seed status line; the status line names v3.27 |

### Data-Flow Trace (Level 4)

Not applicable — this phase ships no rendered data path; every artifact is a static record or doc. The one dynamic claim (ESLint exit 0) was re-executed live (`npx eslint .` → no output, exit 0).

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
|----------|---------|--------|--------|
| Lint gate green | `npx eslint .` | no output, `eslint_exit=0` | ✓ PASS |
| Release identity four surfaces + link sweep | `node --test test/release-identity.test.mjs` | 2 tests, 2 pass, 0 fail | ✓ PASS |
| Legacy pins (634/96/64 + verb triple) | `node --test test/i18n-shell.test.mjs test/i18n-toast.test.mjs` | 30 tests, 30 pass, 0 fail | ✓ PASS |
| Wiki corpus/index pins (31 pages, bullets added) | `node --test test/wiki-phase-gate.test.mjs test/wiki-structure.test.mjs` | 30 tests, 30 pass, 0 fail | ✓ PASS |
| Zero-byte zone | `git diff --stat v3.26.1..HEAD -- server.js src export mcp.js` | empty | ✓ PASS |
| Tag shape/ancestry | `git cat-file -t v3.26.2`; `git merge-base --is-ancestor v3.26.2 origin/main` | `tag`; exit 0 | ✓ PASS |
| Publish conclusion | `gh run view 48659835433 --json jobs` | `docker-publish: success`, others success, 2 diagnosis jobs skipped | ✓ PASS |

Full `npm test` was not re-run (the orchestrator's 3576/3542/0/34 baseline is carried; the two named suites above were re-executed as instructed and are green).

### Probe Execution

No probes declared by the plan/SUMMARY and no `scripts/*/tests/probe-*.sh` exist in this repo — SKIPPED (not a migration/tooling phase).

### Requirements Coverage

| Requirement | Source Plan | Description | Status | Evidence |
|-------------|-------------|-------------|--------|----------|
| PROC-01 | 171-01 | AGENTS.md tagging rule scoped to code-bearing pushes with stated boundary | ✓ SATISFIED | T1; `[x]` at `.planning/REQUIREMENTS.md:23` |
| PROC-02 | 171-01 | ESLint closure record, accepted errors traced, zero edits | ✓ SATISFIED | T2/T3/T4; `[x]` at `REQUIREMENTS.md:24` (see W3 on its stale wording) |
| PROC-03 | 171-01 | Four v3.17 wiki-debt items adjudicated, `switcherTarget` marked live | ✓ SATISFIED | T5; `[x]` at `REQUIREMENTS.md:25` |
| ADM-01 | 171-01 | Admission evidence walk, seed discharged, deny-list out of scope | ✓ SATISFIED | T6/T7; `[x]` at `REQUIREMENTS.md:16` |

No orphaned requirement: no other REQUIREMENTS.md row maps to Phase 171.

### Anti-Patterns Found

| File | Line | Pattern | Severity | Impact |
|------|------|---------|----------|--------|
| — | — | No `TBD`/`FIXME`/`XXX`/`TODO`/`PLACEHOLDER` in any phase-modified file | — | Debt-marker gate clean |
| — | — | No stub/empty-return patterns introduced (zero source diffs) | — | n/a |

### Warnings / Deviations Observed (non-blocking)

W1 is healed and W2-W4 are corrected in the v3.26.3 heal — see "Post-heal re-verification (v3.26.3)" at the end of this report; the rows are kept as the record of what the initial pass found.

| # | Item | Detail |
|---|------|--------|
| W1 | Plan Task-4 acceptance clause not applied | `test/release-identity.test.mjs` received the `3.26.2` literal and the "must be 3.26.2" reason prefix, but **not** the planned appended clause `; v3.26.2 carries the Phase 171 carried-work discharge (…)`. `171-01-SUMMARY.md` states "Deviations from Plan: None", which is inaccurate on this point. No must-have truth depends on the clause; the release-identity gate is green and the four surfaces agree. |
| W2 | Post-plan ROADMAP sync flipped bookkeeping | Commit `ad80f54c` (after the tagged landing) rewrote Phase 171 to `**Plans**: 1/1 plans executed (171-01)`, ticked the plan bullet, and set the progress row back to `1/1 \| In Progress`. At the tagged landing commit `407a9ced` the plan's Task-3 criteria were met (`1 plan (171-01)`, `1/1 \| Complete \| 2026-12-10`). This is workflow bookkeeping, not a phase deliverable. |
| W3 | REQUIREMENTS.md PROC-02 wording still carries the v3.24 attribution | `REQUIREMENTS.md:24` still reads "repaired by the v3.24 sweep (measured exit 0 at `ba53609a`)" — the pre-existing requirement text, which the closure record explicitly corrects. Future readers should treat the record as authoritative; the requirement statement was not rewritten (not required by any must-have). |
| W4 | Two minor pointer-wording imprecisions in the record | §4 cites "source comment \"NOT a trusted bypass\"" at `mcp.js:1309-1315`; the literal phrase lives at `mcp.js:67-68` (cited in the same row) while :1309-1315 carries the equivalent "the MCP gate can never admit a domain the UI invite-create door would refuse". §3 calls `test/wiki-phase-gate.test.mjs:35` a "re-export"; it is an import of `switcherTarget` (still a valid pin — deleting the export breaks it). Both pointers resolve to the claimed substance. |

### Prohibitions (judgment-tier, ADR-550 D3/D4)

All 12 `must_haves.prohibitions` are `verification: judgment` with `status: unresolved`. Assessed here as **non-authoritative LLM-judge verdicts** — none shows a violation — and flagged for human sign-off if this workflow runs interactively:

| # | Prohibition (abridged) | Observed | Verdict |
|---|------------------------|----------|---------|
| P1 | Exemption must not widen into a general skip | Boundary sentence names `docs/`, `AGENTS.md itself`, `config` | no violation observed |
| P2 | Rules 2-5 byte-identical; only heading, rule-1 qualifier, paragraph change | `git diff` shows exactly those 3 regions | no violation observed |
| P3 | Must not assert CI skips `.planning`-only pushes | AGENTS.md says only that no image is published without a `v*` tag; no "skip" claim | no violation observed |
| P4 | Must not attribute the 4 repairs to v3.24 | Record :59 corrects it explicitly | no violation observed |
| P5 | ESLint attestation SHA must be the untouched baseline | `a5c3b0aa` is the commit immediately before phase work; only lint-relevant later diff is a test string | no violation observed |
| P6 | Must not claim more than measured | Record scopes the attestation to `npx eslint .` exit 0 | no violation observed |
| P7 | Must not delete/refactor live wiki code | Zero `src/` bytes moved | no violation observed |
| P8 | No v3.17 item silently dropped | Four rows, four verdicts | no violation observed |
| P9 | Must not claim deny-list/allow-x-deny support | Recorded `out of scope` (record :108) | no violation observed |
| P10 | Must not overstate the door count | 5 boot-log doors + MCP sixth, both evidenced (record :96/:101) | no violation observed |
| P11 | MCP door must not be called a trusted bypass | Record says "same funnel, not a bypass" | no violation observed |
| P12 | No real operator domain, no allow-list reveal | `grep -Ei '\.(com\|org\|net\|io\|fr\|local)'` on the record returns nothing | no violation observed |

### Decision Coverage

`check.decision-coverage-verify` → `{total: 20, honored: 20, not_honored: []}` — "All trackable CONTEXT.md decisions are honored by shipped artifacts." (D-01…D-20; non-blocking gate, no status impact.)

### Human Verification Required

None. Every truth is statically checkable and was re-checked against the live tree plus live test runs; no visual, real-time, or external-service claim is unproven.

### Gaps Summary

No gaps. All 11 must-have truths, all required artifacts, and all 5 key links verify against the live tree; the two named regression suites plus wiki and i18n pins run green; the zero-byte zone is provably empty; `v3.26.2` is an annotated tag on `407a9ced`, an ancestor of `origin/main`, with its `docker-publish` job recorded as `success` from `gh`. The four warnings above are documentation-form deviations (none falsifies a must-have truth): W1 is the only real divergence from the plan's own acceptance text and the only inaccuracy in the SUMMARY's "no deviations" claim.

---

_Verified: 2026-12-10T22:29:33Z_
_Verifier: gsd-verifier (subagent)_

## Post-heal re-verification (v3.26.3)

**Re-verified:** 2026-12-10T22:46:31Z · **Tree HEAD:** `a89e4634` · **Tag land:** `2acd79c2` · **Scope:** the delta only (W1 heal + W2-W4 corrections + the release-identity bump they forced). Verdict: **PASS**.

| # | Delta claim | Status | Evidence |
|---|-------------|--------|----------|
| D1 | `test/release-identity.test.mjs` reason string carries the appended clause `; v3.26.2 carries the Phase 171 carried-work discharge (…) — zero product bytes`, append-only, one single-line literal | ✓ VERIFIED | `test/release-identity.test.mjs:37` — clause appended inside the existing single-line reason string after the `v3.26.1` clause; no wrapping/concatenation introduced |
| D2 | Version healed to 3.26.3 across all four surfaces, `release-identity` green | ✓ VERIFIED | `package.json:3` = 3.26.3; `package-lock.json:3` (root) + `:9` (`packages[""]`) = 3.26.3; `CHANGELOG.md:8` first heading `## [3.26.3] …`; forced literal `test/release-identity.test.mjs:36` = `'3.26.3'`; `node --test test/release-identity.test.mjs` → 2 tests, 2 pass, 0 fail |
| D3 | W2 fixed (ROADMAP progress row `1/1 \| Complete \| 2026-12-10`); W3 annotated at `REQUIREMENTS.md:24`; W4 wordings corrected in the closure record | ✓ VERIFIED | `.planning/ROADMAP.md:124` = `\| 171. Carried-Work Discharge & Annotate \| v3.27 \| 1/1 \| Complete \| 2026-12-10 \|` (plan line :55 still `1/1 plans executed (171-01)`, siblings 172/173 `**Plans**: TBD` untouched); `REQUIREMENTS.md:24` now carries "… — the closure record corrects the attribution: the measured repair commit is `36afd1a6` (v3.18.2 era), not the v3.24 diagnostics sweep"; record `:69` now reads "`test/wiki-phase-gate.test.mjs:35` (import into the gate's export-surface assertion)" and `:88` names the literal phrase at `mcp.js:67-68` — both W4 wordings fixed |
| D4 | Annotated tag `v3.26.3` on `2acd79c2`, pushed, ancestor of `origin/main`, `docker-publish` success (run 48663315580) | ✓ VERIFIED | `git cat-file -t v3.26.3` = `tag`, tag object `9be660ff…`; peeled `v3.26.3^{}` = `2acd79c2…`; `git ls-remote origin refs/tags/v3.26.3` = `9be660ff…` (pushed); `git merge-base --is-ancestor v3.26.3 origin/main` exit 0; `gh run view 48663315580` (`headBranch v3.26.3`, sha `2acd79c2…`) → conclusion success, `docker-publish: success` (record heal section :125 matches) |
| D5 | Zero-byte gate still empty | ✓ VERIFIED | `git diff --stat v3.26.1..HEAD -- server.js src export mcp.js` prints nothing; `git status --porcelain` on the same paths empty |
| D6 | `v3.27` still untagged | ✓ VERIFIED | `git tag --list 'v3.27'` empty; `git ls-remote --tags origin 'v3.27'` returns nothing |

**W1-W4 disposition:** W1 healed (D1/D2). W2 fixed (D3). W3 annotated in place (D3) — the requirement text keeps its original sentence with the correction appended, so the record stays authoritative. W4 both wordings corrected (D3). No new warnings; no regression in the must-have truths (11/11 still hold — the heal moved only the version surfaces, the reason string, the closure record, and the ROADMAP/REQUIREMENTS annotations; the product zone is still byte-identical to `v3.26.1`).

**Coverage:** `covered_files` unchanged; `covered_digest` refreshed to `v2:sha256:db74c964…` at re-verify time (the heal changed `package.json`, `package-lock.json`, `CHANGELOG.md`, `test/release-identity.test.mjs`).

_Re-verified: 2026-12-10T22:46:31Z_
