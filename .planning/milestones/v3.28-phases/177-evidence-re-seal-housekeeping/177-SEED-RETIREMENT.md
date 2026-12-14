# 177-SEED-RETIREMENT.md — retirement record for every file in `.planning/seeds/`

```
authoredAt: 2026-12-12T22:31:10Z
Scope: all 7 files that populated .planning/seeds/ — 6 tracked (removed with git rm), 1 untracked (removed with plain rm).
Order: this record is committed BEFORE any deletion, so no knowledge is ever carried only by a deleted file.
```

## Disposition table

| File | Frontmatter id | Status at retirement (verbatim) | Landed in | Disposition | Date |
|---|---|---|---|---|---|
| `SEED-261203-09i-time-tracking-mcp-tools.md` | SEED-261203-09i | `status: shipped (milestone v3.20, Phase 144 — release v3.21.0, 2026-12-04)` | v3.20, Phase 144, release v3.21.0 (2026-12-04) — cited: `.planning/PROJECT.md` v3.20 shipped record ("v3.20 Time-Tracking MCP Tools shipped 2026-12-04 … release v3.21.0"); frontmatter status matches | shipped → retired | 2026-12-12 |
| `SEED-261130-oidc-token-auth-modes.md` | SEED-261130-oid | `status: shipped (milestone v3.16, Phases 130–133 — release 2026-12-01; proof: milestones/v3.16-ROADMAP.md, v3.16-phases/130..133, 146-VERIFICATION.md)` | v3.16, Phases 130–133, release 2026-12-01 — cited: `.planning/milestones/v3.16-ROADMAP.md` + `v3.16-phases/130..133` + `146-VERIFICATION.md` (the seed's own proof pointers, confirmed live at HEAD) | shipped → retired | 2026-12-12 |
| `SEED-261203-7kp-start-stop-timer.md` | SEED-261203-7kp | `status: dormant` — **stale**: this status line was never updated after the timer shipped. Measured at HEAD: `time_timers` DDL present in `server.js` (17 matches) and the timer routes live (`POST/GET /api/workspaces/:slug/timer`, `server.js:14169`/`:14236`) — the timer shipped as v3.27 Phase 172 (cited: `.planning/milestones/v3.27-ROADMAP.md:36` "Phase 172: Start/Stop Timer & Admission Policy Read … completed 2026-12-11" and `:76` "172-01-PLAN.md — Timer server core: `time_timers` dual-engine DDL …") | v3.27, Phase 172, release v3.27.0 (2026-12-12) — cited: `.planning/PROJECT.md` v3.27 shipped record ("Phase 172 shipped the milestone's only product code: the server-authoritative workspace timer") | shipped → retired (frontmatter status contradiction disclosed, not inherited) | 2026-12-12 |
| `SEED-261119-f3w-domain-admission-rules.md` | SEED-261119-f3w | `status: implemented (verified v3.27)` | v3.27 — the admission-policy read shipped in Phase 172 (ADM-02) and the seed's discharge annotation was recorded in Phase 171 — cited: `.planning/milestones/v3.27-phases/171-carried-work-discharge-annotate/171-01-SUMMARY.md:72` ("seed `SEED-261119-f3w` line 3 → `status: implemented (verified v3.27)`") and `171-VERIFICATION.md:70` (row verified) | implemented → retired | 2026-12-12 |
| `backup-restore-operators.md` | (no `id:` key — title-titled seed) | `status: implemented (v3.3 phases 92/93 — backup/restore operator roles, delegated governance surface)` — **milestone label error**: the frontmatter says v3.3, but Phases 92/93 live in `.planning/milestones/v3.4-phases/` (`92-server-payload-contracts`, `93-governance-ux-instance-roles`) — the correct milestone is **v3.4, Phases 92/93**; the label error is recorded here, not silently corrected in a deleted file | v3.4, Phases 92/93 — cited: `.planning/milestones/v3.4-phases/92-server-payload-contracts/` and `93-governance-ux-instance-roles/` | implemented → retired (frontmatter milestone label wrong: v3.3 → actual v3.4) | 2026-12-12 |
| `super-admin-console-role-first-listing.md` | (no `id:` key — title-titled seed) | `status: implemented (v3.3 phase 90-01, D-90-1..6)` | v3.3, Phase 90 (90-01, decisions D-90-1..6) — cited: `.planning/milestones/v3.3-phases/90-polish-verification-sweep/` | implemented → retired | 2026-12-12 |
| `wiki-eslint-verdict-reseals.md` | (no `id:` key — frontmatter has only `area`/`status`/`created`) | `status: open (Phase 177 candidate)` — created 2026-12-12 | this phase: wiki v3.17 / eslint v3.18 verdict re-seals are carried by Phase 177's own evidence records (`177-evidence/177-EVIDENCE-MANIFEST.jsonl`, the FLK-03 disposition of 177-01, and this phase's closure records) | implemented by this phase (177) → retired. This file is UNTRACKED, so it is removed with plain `rm`, not `git rm` — D-07 enumerates six tracked files and D-08 requires the directory to end genuinely empty; retiring the seed that this phase implements satisfies the strictest reading (177-RESEARCH Q1 recommendation) | 2026-12-12 |

## Completeness statement

This record is the **sole carrier** of the seed knowledge once the files are
gone: every row above names the file, quotes its status-at-retirement
verbatim (staleness included), states the landing with a citation, and gives
the disposition. The durable archive is git history itself for the SIX
TRACKED files deleted in `49e9d450`: `git log --diff-filter=D -- .planning/seeds/`
reads record-then-removal, and each of those six deleted files' full content
remains reachable at its parent commit. The seventh seed
(`wiki-eslint-verdict-reseals.md`) was UNTRACKED — it never entered a
`refs/heads` commit (its body is reachable only inside a `refs/t3/…`
checkpoint commit `5b7bab8e`, not part of the branch history this ledger
spans) — so branch git history preserves nothing of its content, and its row
in the disposition table above is the only surviving record.

## Attestations (measured at record time, 2026-12-12)

- `git status --porcelain .planning/milestones/` → **empty** (the sealed
  archive is untouched by this retirement).
- Directory assertion after removal: `test ! -d .planning/seeds ||
  test -z "$(ls -A .planning/seeds)"` → exit 0 (the directory ends absent or
  genuinely empty).
- No product/test byte is involved: `grep -rln "planning/seeds"` over the
  repo **outside `.planning/`** (excluding `node_modules`, `.git`) returns
  **zero matches** — no test, gate, or build script references `seeds/`.
  `package.json` and the lockfile are untouched.

## Note — stale PROJECT.md lines disclosed, not edited (Pitfall C5)

Two PROJECT.md lines about the timer seed are stale and are disclosed here
rather than silently fixed (editing `PROJECT.md` is a Phase 178 bookkeeping
call):

1. `PROJECT.md:60` — "Seeds dormant: SEED-261203-7kp (start/stop timer —
   trigger NOT met: needs logged-usage evidence; do not surface early);
   SEED-261119-f3w …" — written in the v3.2 era; both seeds have since
   shipped/implemented (timer = Phase 172; f3w = discharged 171/172).
2. `PROJECT.md:62` — "**Not a candidate yet:** start/stop timer
   (SEED-261203-7kp) — its trigger … is NOT met; do not surface early" —
   superseded by the v3.27 Phase 172 ship (the same document's line 34
   already records: "Seeds: both consumed by v3.27 — SEED-261203-7kp (timer)
   shipped as Phase 172").

The current-era line (`PROJECT.md:34`) is accurate and needs no correction.
