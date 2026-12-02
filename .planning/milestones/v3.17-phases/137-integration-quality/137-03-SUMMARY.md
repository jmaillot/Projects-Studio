---
phase: 137-integration-quality
plan: 03
subsystem: milestone-record
tags: [audit, sso, fence, negative-control, changelog, release-identity, docs]

# Dependency graph
requires:
  - phase: 137-integration-quality
    provides: the discovery links (137-01) and the route suite + 404 fix (137-02)
  - phase: 133
    provides: the v3.16 owner ruling — mode disclosure in the boot log and DEPLOY.md only
provides:
  - 137-SSO-AUDIT.md — evidence, per-page verdict, probe families, residual risk
  - Two SSO fences in test/wiki-phase-gate.test.mjs (disclosure stated; no UI mode claim) with a negative control
  - CHANGELOG [3.17.0] + the 3.17.0 version bump across all four surfaces
  - docs/DEVELOPMENT.md §Documentation wiki
affects: [milestone close]

actuals:
  tokens: 5200
  tasks: 3
  commits: 1
  plan_head_before: 34c6ee2e
  plan_head_after: 79c81681

tech-stack:
  added: []
  patterns:
    - "A lexical fence carries a negative control: the probes must match synthetic violations before a zero-hit corpus scan means anything"
    - "Containment asserts on whitespace-normalised text so a re-wrap never breaks a fence and a deletion always does"

key-files:
  created:
    - .planning/phases/137-integration-quality/137-SSO-AUDIT.md
  modified:
    - test/wiki-phase-gate.test.mjs
    - CHANGELOG.md
    - docs/DEVELOPMENT.md
    - package.json
    - package-lock.json
    - test/release-identity.test.mjs

key-decisions:
  - "The audit records that docs/DEPLOY.md does NOT carry the disclosure sentence, contradicting the phase context — the ruling's real carriers are the 3.16 CHANGELOG bullet, the auth.js removal comment and the wiki twin (D-08)"
  - "A bare `grep -i sso` is unusable here: it matches French \"ci-dessous\" and \"sslmode\". The audit uses a word-bounded pattern and records the noise as a measurement artifact."
  - "[3.17.0] is coupled to test/release-identity.test.mjs, so the version bump and the REL pin land in the same commit (D-09)"
  - "The Unreleased entries fold into [3.17.0] and [Unreleased] stays, empty, so the next change has somewhere to go"

patterns-established:
  - "Residual risk is written down with the fence: the probes are lexical, so a paraphrase can still slip through — the source invariant (no render path reads api.oidcMode) is the stronger guard and is asserted separately"

requirements-completed: [WIKI-15, WIKI-14]

coverage:
  - id: D1
    description: "The SSO pages state the disclosure rule in both languages, and no wiki page advertises the mode in the UI"
    requirement: WIKI-15
    verification:
      - kind: unit
        ref: "test/wiki-phase-gate.test.mjs#FENCE: the SSO pages state the disclosure rule (EN + FR)"
        status: pass
      - kind: unit
        ref: "test/wiki-phase-gate.test.mjs#FENCE: no wiki page advertises the SSO mode in the UI"
        status: pass
      - kind: mutation
        ref: "deleting the EN sentence → 1 failure; appending a violation to settings.md → 1 failure naming the probe (both verified)"
        status: pass
    human_judgment: false
  - id: D2
    description: "The milestone record is complete: CHANGELOG [3.17.0], four manifest surfaces at 3.17.0, DEVELOPMENT wiki section"
    requirement: WIKI-15
    verification:
      - kind: unit
        ref: "test/release-identity.test.mjs — 1/1"
        status: pass
      - kind: script
        ref: "four-surface check (package.json, lock root, lock packages[''], CHANGELOG first heading) → agree at 3.17.0"
        status: pass
    human_judgment: false
  - id: D3
    description: "The whole suite stays at 0 failures"
    requirement: WIKI-14
    verification:
      - kind: integration
        ref: "npm test — 3117 tests, 3085 pass, 0 fail, 32 skipped (baseline 3105/3073/0/32)"
        status: pass
    human_judgment: false

duration: 60min
completed: 2026-12-02
status: complete
---

# Phase 137 Plan 03: SSO Audit and Milestone Record Summary

**The v3.16 disclosure ruling stops being a convention: it is audited with pasted evidence, fenced by two tests whose probes are proven alive, and the milestone record is written.**

## Accomplishments

- `137-SSO-AUDIT.md` records the four commands with their real output, a per-page verdict for all 10 SSO/OIDC-mentioning pages (5 per language), the three probe families with the sentence each is designed to catch, and an honest residual-risk section.
- Two fences: the SSO pages must state the rule (whitespace-normalised — the corpus is hard-wrapped), and no page may advertise the mode. The second runs a negative control over six synthetic violations and two legitimate sentences before scanning the 62 files.
- `CHANGELOG.md` gains `[3.17.0] — 2026-12-02 — Documentation Wiki` with the four phase bullets, the milestone-close defect fix, the WIKI-15 ruling statement and a Full-detail line pointing at paths that exist. `[Unreleased]` stays, empty.
- All four version surfaces bumped to 3.17.0 with the REL pin in the same commit.
- `docs/DEVELOPMENT.md` gains a §Documentation wiki: where pages live, the front-matter contract, how to add a page, the screenshot script, where the code lives, and the tests.

## Deviations

- **The plan-checker caught a blocker before execution:** the EN containment assertion could not match, because the sentence is line-wrapped in the source. The fence normalises whitespace instead of reformatting the shipped page. It also caught a false premise — `docs/DEPLOY.md` carries no such statement — which the audit now records explicitly, and a threshold that would have passed a truncated verdict table.
- No production content changed: the corpus is untouched by this plan.

## Verification

- `node --test test/wiki-phase-gate.test.mjs` — 23/23.
- `node --test test/release-identity.test.mjs` — 1/1.
- `npm test` — **3117 tests, 3085 pass, 0 fail, 32 skipped** (baseline 3105/3073/0/32; the +12 is 10 route tests and 2 SSO fences, net of the 2 fences replaced in 137-01).
- Both SSO fences mutation-tested.
- prettier clean on DEVELOPMENT.md, CHANGELOG.md and release-identity.test.mjs.
