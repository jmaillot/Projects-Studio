---
phase: "121"
slug: "release-identity-archive-hygiene-park-classification"
status: draft
nyquist_compliant: false
wave_0_complete: false
created: "2026-11-29"
---

# Phase 121 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | node:test (built-in), node:assert/strict |
| **Config file** | none — suite runs via direct `node --test` invocations |
| **Quick run command** | `node --test test/release-identity.test.mjs` |
| **Full suite command** | `set -o pipefail && npm test` |
| **Estimated runtime** | ~10 s (new test) · ~7 min (full suite, `--test-concurrency=2`) |

---

## Sampling Rate

- **After every task commit:** Run the task's own automated verify command(s) from the plan
- **After every plan wave:** `npm test` full suite (baseline 2829 / 0 documented failures)
- **Before `/gsd-verify-work`:** Full suite must be green
- **Max feedback latency:** ~7 minutes (full suite) — quick gates are per-command, seconds

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Threat Ref | Secure Behavior | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|------------|-----------------|-----------|-------------------|-------------|--------|
| 121-xx-01 | 01 | 1 | REL-01/02 | — | version triple agrees | source+CLI | `node -p "require('./package.json').version"` + `grep` lockfile fields | ✅ | ⬜ pending |
| 121-xx-02 | 01 | 1 | REL-03 | — | identity gate disprovable | unit + mutation | `node --test test/release-identity.test.mjs` then mutated red run (recorded, reverted) | ❌ W0 | ⬜ pending |
| 121-xx-03 | 01 | 1 | REL-04 | — | tag not re-pointed | CLI | `git rev-parse v3.13` unchanged + annotation line grep | ✅ | ⬜ pending |
| 121-xx-04 | 02 | 2 | ARC-01/02 | — | R100 renames, byte-identity proof | git+CLI | `git log --diff-filter=R --name-status` + silent `diff -rq` (recorded) | ✅ | ⬜ pending |
| 121-xx-05 | 02 | 2 | ARC-03/04 | — | phases dir empty of stale dirs | CLI | dry probe + `ls .planning/phases/` (see A2 interpretation) | ✅ | ⬜ pending |
| 121-xx-06 | 02 | 3 | ARC-05 | — | dispositions recorded, none deleted | grep | `grep -c` dead entries in PROJECT.md == 0, disposition lines present | ✅ | ⬜ pending |
| 121-xx-07 | 03 | 3 | PARK-01 | — | classification read-only | grep+git | `git diff --exit-code src server.js` exits 0; verdicts present in phase dir + 3 headers | ✅ | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

Wave 0 creates `test/release-identity.test.mjs` (the only new file). Until it exists, REL-03
verification is ❌ W0. All other verification commands resolve against existing paths.

**Known interpretation (research open question A2):** the literal `{"cleared": 0}` output of
`phases clear --confirm` holds only once phase 121's own directory is itself archived. The
in-phase proof is the dry probe reporting only this phase's dir as "would delete", plus
`ls .planning/phases/` showing no 106–118 dirs. Plans must encode the dry-probe form, not the
literal form, and note the literal form as post-milestone-archival truth.

---

## Standing Gates (per project baseline)

- `npm test` → 2829 tests / 0 documented failures
- Pins `data-a 634 / data-v 95 / data-r 64` unmoved
- `--test-concurrency=2` unchanged; zero new npm dependencies
- `git diff --exit-code src server.js` exits 0 at phase end (classification was read-only)
