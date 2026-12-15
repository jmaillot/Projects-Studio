---
phase: 186-doc-put-merge-integrity
plan: 04
subsystem: docs
tags: [wiki, i18n, security-docs, phase-186]
requires:
  - 186-01 (MED-04 server-derived notification attribution + existing-row read-only pinning)
  - 186-02 (LOW-01 admin-only allowInviteGuests clamp; LOW-02 transition-scoped one-project guest scope)
  - 186-03 (LOW-03 upload ownership — shipped, out of wiki scope)
provides:
  - EN/FR members-roles wiki documenting guest one-project scope on every write path incl. document sync + admin/owner-only OFF-by-default allowInviteGuests
  - EN/FR notifications-inbox wiki documenting server-derived sender attribution (email + web push) and read-only update of existing notifications
affects: []
tech-stack:
  added: []
  patterns: [prose-in-place wiki edits, EN/FR lockstep pairs]
key-files:
  created: []
  modified:
    - docs/wiki/en/members-roles.md
    - docs/wiki/fr/members-roles.md
    - docs/wiki/en/notifications-inbox.md
    - docs/wiki/fr/notifications-inbox.md
decisions:
  - Kept all edits inside existing sections (Roles table row + one paragraph after the table; one paragraph inside Email notifications) — no heading added/renamed so wiki-i18n/structure/validation suites stay green.
  - Wrapped prose so the plan's grep targets ("read state", "état de lecture") sit on a single line.
metrics:
  duration: ~22 min
  completed: 2026-12-15
  tasks: 3
  files: 4
status: complete
actuals:
  tokens: 1137
  tasks: 3
  commits: 2
commits: 2
plan_head_before: c2092cb7a62419d7bb8699cdf67ca44050124199
plan_head_after: 11c7e8ade3d710ce08913911e5e14f261fd7fac5
---

# Phase 186 Plan 04: Wiki docs lockstep — guest scope, allowInviteGuests, server-derived notification attribution Summary

**One-liner:** Documented the shipped Phase 186 invariants in EN/FR lockstep — guest = exactly one project on every write path including document sync, `allowInviteGuests` admin/owner-only and OFF by default, and notification sender attribution derived server-side (existing notifications only expose the read toggle) — with the wiki suites, full `npm test` and `npm run format:check` all green.

## Tasks Completed

| Task | Name | Commit | Files |
| ---- | ---- | ------ | ----- |
| 1 (tracer) | members-roles EN/FR lockstep — guest one-project scope + admin-only `allowInviteGuests` | c4cc27c2 | docs/wiki/en/members-roles.md, docs/wiki/fr/members-roles.md |
| 2 | notifications-inbox EN/FR lockstep — server-derived sender attribution | 11c7e8ad | docs/wiki/en/notifications-inbox.md, docs/wiki/fr/notifications-inbox.md |
| 3 | Phase gate — full suite + format check | (no commit — no formatting touch needed) | — |

## What Was Changed (docs diff summary)

**`docs/wiki/en/members-roles.md` + `docs/wiki/fr/members-roles.md`** (2 insertions, 2 deletions each):
- Guest / Invité table row now states the one-project scope explicitly: a guest is always scoped to exactly one project, enforced on every write path **including document sync** (FR : « sur tous les chemins d'écriture, y compris la synchronisation du document »).
- One new paragraph immediately after the roles table: the per-project « members may invite guests » toggle (`allowInviteGuests`) is admin/owner-only and **off by default**; a plain member — even a project lead — or a member creating a project cannot turn it on through a document write, and a document sync can neither widen a guest's scope to a second project nor leave it without one (server refuses and keeps the stored scope).

**`docs/wiki/en/notifications-inbox.md` + `docs/wiki/fr/notifications-inbox.md`** (6 / 7 insertions):
- One new paragraph inside `## Email notifications` (EN) / `## Notifications par e-mail` (FR), before the unsubscribe sentence: the sender shown on a notification — the author name in notification emails and web push — is derived by the server from the authenticated author; a client document write cannot forge it, and modifying an existing notification through the document channel can only toggle its read state (content and sender stay pinned server-side).

**Not touched:** `docs/DEPLOY.md` (0–22 numbering intact), all other wiki pages, MCP tool lists, front-matter of any page, any heading, any code/test/locale file.

## Verification Results (Phase Gate Evidence)

### Wiki suites (after each docs task; command: `node --test test/wiki-i18n.test.mjs test/wiki-structure.test.mjs test/wiki-validation-134.test.mjs`)
- Task 1 log `/tmp/opencode/p186-04-t1.log`: `ℹ tests 34 / pass 34 / fail 0`, exit 0.
- Task 2 log `/tmp/opencode/p186-04-t2.log`: `ℹ tests 34 / pass 34 / fail 0`, exit 0.
- Task 3 log `/tmp/opencode/p186-04-t3.log` (within gate): `ℹ tests 34 / pass 34 / fail 0`, exit 0.
- Positive greps green in both languages: `allowInviteGuests` (EN+FR), `document sync`/`synchronisation`, `admin`, `exactly one project`/`exactement un projet`, `server`/`serveur`, `forge`/`falsifier`, `read state`/`état de lecture`.

### Full suite (`npm test` — `node --test --test-concurrency=2 --test-timeout=120000 test/*.test.mjs`)
- Log `/tmp/opencode/p186-full-suite.log`, exit **0**: `ℹ tests 3756`, `ℹ pass 3722`, `ℹ fail 0`, `ℹ cancelled 0`, `ℹ skipped 34` (pre-existing skips, unchanged).

### Format gate (`npm run format:check`)
- Log `/tmp/opencode/p186-format.log`, exit **0**: "All matched files use Prettier code style!" — no formatting fix required (the four wiki files live under the `docs` entry of `.prettierignore`, an intentional pre-existing exemption), so no Task-3 commit was created.

### Docs-only invariants
- `git diff --name-only c2092cb7..HEAD` lists exactly the four wiki files; `docs/DEPLOY.md` untouched; no MCP tool-count changes.

## Decisions Made

- **Edits confined to existing sections.** Guest row text + one paragraph after the roles table (before the "Change a role…" paragraph); attribution paragraph inside the Email notifications section before the unsubscribe sentence. No heading added, removed, or renamed; front-matter byte-identical.
- **Line-wrap chosen to keep grep targets intact.** The plan's verify greps for single-line `read state` / `état de lecture`; prose was reflowed so those phrases sit on one line while staying within the pages' ~76-column style.

## Deviations from Plan

None — plan executed as written. (One intra-task wording adjustment in Task 2: the first FR draft used « falsifié », which failed the plan's `falsifier` grep; reworded to « …ne peut pas falsifier l'expéditeur… » before commit. Treated as task-internal verification loop, not a plan deviation.)

## Auth Gates

None.

## Known Stubs

None — docs-only plan; every statement documents behavior shipped by plans 186-01/186-02/186-03 and exercised by the full suite (3722 passing tests including the phase's regression cells).

## Self-Check: PASSED

- FOUND: docs/wiki/en/members-roles.md, docs/wiki/fr/members-roles.md, docs/wiki/en/notifications-inbox.md, docs/wiki/fr/notifications-inbox.md (all modified, committed)
- FOUND: c4cc27c2 (docs(186-4): members-roles pair), 11c7e8ad (docs(186-4): notifications-inbox pair)
- Commits measured `git rev-list --count c2092cb7..HEAD` = 2 (matches frontmatter `commits: 2`)
- STATE.md / ROADMAP.md not touched (orchestrator-owned)
