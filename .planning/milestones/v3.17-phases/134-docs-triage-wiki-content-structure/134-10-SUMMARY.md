---
phase: 134-docs-triage-wiki-content-structure
plan: 10
subsystem: docs-wiki
tags: [docs, wiki, mcp, bilingual, derived-copies]
requires: ["134-04 (MCP.md refresh — 61-tool surface, seam 1266)", "134-05 (outline — slugs/orders)", "134-01 (front-matter schema + structure test)"]
provides:
  - 6 MCP wiki pages (3 slugs × EN/FR) derived at the MCP.md language seam: mcp-connect-agent, mcp-concepts, mcp-command-manual (errors + implementation notes folded in)
  - developer-guide orders 14/15/16 now occupied in both languages
affects: [134-11 (coverage gate — mcp-* slugs now present), 135 (serving), 137 (drift re-check)]
tech-stack:
  added: []
  patterns: [seam-split derivation (FR half → FR pages, EN half → EN pages), single reference page per language with TOC]
key-files:
  created:
    - docs/wiki/en/mcp-connect-agent.md
    - docs/wiki/en/mcp-concepts.md
    - docs/wiki/en/mcp-command-manual.md
    - docs/wiki/fr/mcp-connect-agent.md
    - docs/wiki/fr/mcp-concepts.md
    - docs/wiki/fr/mcp-command-manual.md
  modified: []
decisions:
  - "Command manual kept as ONE reference page per language (with TOC) — errors §6 and implementation notes §7 folded in, per the research recommendation that reference docs read better unsplit"
  - "FR command manual uses bilingual section headings for the folded sections ('Erreurs (Errors)', 'Notes d'implémentation (Implementation notes)') — makes the parity check regex-verifiable in both languages without retranslating canonical French"
  - "DSH README reference rendered as plain inline code path (repo-relative links would break once served under /wiki/*)"
metrics:
  duration: ~45 min
  completed: 2026-12-01
  status: complete
status: complete
actuals:
  tokens: 58000
  tasks: 3
  commits: 2
commits: 2
plan_head_before: d41f37ff
plan_head_after: 29fb37ff
---

# Phase 134 Plan 10: MCP Wiki Pages (Connect/Concepts/Command Manual, EN+FR) Summary

**One-liner:** six MCP wiki pages derived at the MCP.md language seam — connect-an-agent (API keys + per-IDE client configs), concepts (data model + folder linking), and a single 61-tool command manual per language with errors and implementation notes folded in — parity-verified EN↔FR with the canonical doc untouched.

## What Was Built

### Task 1 — EN pages (commit fe643d50)

- `docs/wiki/en/mcp-connect-agent.md` (order 14): API-key creation (label / one-workspace binding / read vs read+write scope / mandatory 30-90-365-day expiry, `psk_live_` + 43 chars, revoke + `mcpSessionStale` behavior) and per-client configs (OpenCode `opencode.json`, Claude Desktop / Cursor `mcpServers`, DeepSeek harness env vars) — derived from MCP.md §1–§2 EN half.
- `docs/wiki/en/mcp-concepts.md` (order 15): folder→project mapping via AGENTS.md, the 5 task statuses / 4 priorities / 5 project statuses, visibility rules (owner-parity, "not found" for invisible projects, viewer cannot write), reference resolution (key prefix / email / exact name), concurrency semantics — from §3–§4.
- `docs/wiki/en/mcp-command-manual.md` (order 16): the full command reference as ONE page with a TOC — all 61 tools (22 read / 39 write) across 16 command groups, plus §6 Errors (HTTP error table + business-error semantics) and §7 Implementation notes folded in. Every command name, flag, limit and error code transcribed exactly from the refreshed canonical.

### Task 2 — FR pages (commit 29fb37ff)

The three FR mirrors derived from MCP.md's **French half** (lines 1–1265) — adaptation, not re-translation. Identical slugs, section order, orders (14/15/16), and heading structure; technical identifiers unchanged. Slug 1:1 pairing restored; `test/wiki-structure.test.mjs` back to 6 pass / 1 skip (coverage gate not armed).

### Task 3 — Parity sweep (no file changes)

- Tool-set diff EN vs FR: **identical** (51 command headings in each manual, paired commands share headings as in the canonical).
- Both manuals carry the Errors + Implementation-notes sections (plan's `mcp-parity-ok` check green in both languages).
- `git diff` clean on `docs/MCP.md` — unchanged since plan 04's commit 679051fd (T-134-12 mitigation held).
- Naming constraint held: zero occurrences of the banned project-name string in any of the six pages (pages say "Projects Studio").

## Tasks Completed

| Task | Name | Commit |
|------|------|--------|
| 1 | Write the 3 EN MCP pages | fe643d50 |
| 2 | Write the 3 FR pages from MCP.md's French half | 29fb37ff |
| 3 | Verify command-surface parity EN↔FR | (no file changes — verification only) |

## Verification

- `node --test test/wiki-structure.test.mjs` — **6 pass / 0 fail / 1 skipped** (coverage pending; the skip disappears at plan 134-11's sentinel, by which time all mcp-* slugs exist).
- `node --test test/oidc-docs.test.mjs` — green (canonical DEPLOY pins intact; MCP.md untouched).
- Plan's parity node check: `mcp-parity-ok` (errors + implementation sections present in both manuals).
- Tool-set diff between EN and FR manuals: empty.
- `grep -rn "gr8r" docs/wiki/{en,fr}/mcp-*.md` — no matches (naming constraint).
- `npm test` full suite: **one failure in `test/backup-scheduler.test.mjs` ("sweep fire during an active run…") that passes deterministically on isolated re-run (13/13)** — a pre-existing flaky timing test, unrelated to this docs-only plan (see Deviations).

## Deviations from Plan

**1. [Rule 3 - Blocking] Task 1 commit left the structure test temporarily red (EN-only slugs)**
- **Found during:** Task 1 verify
- **Issue:** the EN↔FR 1:1 pairing test fails while only the EN trio exists; committing all six files in one commit would have violated the per-task atomicity contract.
- **Fix:** Task 2 (committed immediately after) restored the pairing; the red window existed only between the two commits, mirroring how plan 134-09 sequenced EN-then-FR.
- **Files modified:** none beyond the planned six pages
- **Commits:** fe643d50 → 29fb37ff

**2. [Observation, out of scope] Flaky `test/backup-scheduler.test.mjs` timing test**
- **Found during:** full `npm test` baseline check (Task 3)
- **Issue:** the overlap test asserts "exactly one row for the refused fire" and intermittently fails under full-suite concurrency; it passes 13/13 in isolation. Docs-only changes cannot affect it.
- **Fix:** none applied (out of scope per the plan's scope boundary — pre-existing, unrelated). Re-run confirmed green. Flagged for the verifier / a future test-stability pass.

## Notes for Later Plans in This Phase

- All four `mcp-*` slugs required by the coverage gate now exist in both languages — plan 134-11 can arm the sentinel.
- Drift re-check against the derived copies is scheduled at phase 137 (per ruling 9); the drift-note comment at the top of each page names `docs/MCP.md` as canonical.

## Known Stubs

None — all six pages are full content, no placeholders or TODOs. (Other-language stubs left by plan 134-09 in unrelated pages are that plan's tracked item for 134-12.)

## Threat Flags

None — no new security-relevant surface (docs-only change; canonical MCP.md untouched, verified by git diff).
