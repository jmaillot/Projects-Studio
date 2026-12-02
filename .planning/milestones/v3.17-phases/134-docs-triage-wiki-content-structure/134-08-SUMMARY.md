---
phase: 134-docs-triage-wiki-content-structure
plan: 08
subsystem: docs-wiki
tags: [docs, wiki, deploy, derive, fidelity, bilingual]
requires: ["134-03 (refreshed DEPLOY.md — canonical source)", "134-05 (outline — slugs/orders authoritative)", "134-01 (front-matter schema + structure test)"]
provides:
  - 6 Developer/Admin Guide slug pairs (EN+FR): deploy-quickstart, deploy-proxy-dns, deploy-sso-oidc, deploy-first-run-accounts, deploy-backups-restore, deploy-backup-destinations
  - the v3.16 three-mode OIDC operator surface reproduced as documentation (D-08 — developer-guide only)
affects: ["134-07/134-09/134-10 (remaining dev-guide pages, orders 7–16)", "134-11 (coverage gate)", "135 (serving)"]
tech-stack:
  added: []
  patterns: [derived-copy discipline with drift-note comments, row-exact table fidelity, FR technical-identifier invariance]
key-files:
  created:
    - docs/wiki/en/deploy-quickstart.md
    - docs/wiki/en/deploy-proxy-dns.md
    - docs/wiki/en/deploy-sso-oidc.md
    - docs/wiki/en/deploy-first-run-accounts.md
    - docs/wiki/en/deploy-backups-restore.md
    - docs/wiki/en/deploy-backup-destinations.md
    - docs/wiki/fr/deploy-quickstart.md
    - docs/wiki/fr/deploy-proxy-dns.md
    - docs/wiki/fr/deploy-sso-oidc.md
    - docs/wiki/fr/deploy-first-run-accounts.md
    - docs/wiki/fr/deploy-backups-restore.md
    - docs/wiki/fr/deploy-backup-destinations.md
  modified: []
decisions:
  - "DEPLOY §5 split: the non-SSO configure prose (doors, WORKSPACE_CREATION, SUPER_ACCESS, TRUST_PROXY, caps, APP_URL) lands on deploy-proxy-dns (outline maps §1–§5 there); the SSO block is the whole deploy-sso-oidc page incl. the Entra group-mapping subsection"
  - "SSH-config heredoc in DEPLOY §4 summarized in prose on deploy-proxy-dns instead of copied verbatim — the literal `HostName github.com` line would trip the wiki GitHub-URL ban (D-01); all other §4 commands copied exactly"
  - "DEPLOY §8's historical upgrade subsections (1.2.0 / 1.1.1 / 1.1.0) and §8 'Known limits' left to their outline owners (deploy-updates-rollback, deploy-troubleshooting-limits) — no duplication"
  - "FR tables keep DEPLOY's technical rows verbatim where cells are pure identifiers (env matrix, S3/FTP/SMB variable tables); prose-only cells translated (e.g. AADSTS rows below the UAT note)"
metrics:
  duration: ~50 min
  completed: 2026-12-01
status: complete
actuals:
  tokens: 39500
  tasks: 3
  commits: 3
commits: 3
plan_head_before: 910f4f35
plan_head_after: 41b26ec8
---

# Phase 134 Plan 08: Developer Guide Core Pages EN+FR (WIKI-03/04) Summary

**One-liner:** six deploy-derived Developer Guide pages written in EN and FR with row-exact fidelity to the canonical DEPLOY.md — including the full v3.16 three-mode OIDC operator surface (per-mode checklists, env matrix, AADSTS table, rotation runbook), documentation-only per D-08.

## What Was Built

### Task 1 — 6 EN developer-guide pages (commit 55291d36)

Derived per the 134-OUTLINE split from the refreshed `docs/DEPLOY.md` (D-09: originals canonical, wiki pages derived; drift-note HTML comment in each page pointing at the source sections and the phase-137 drift check):

| Order | Slug | Source sections |
|-------|------|-----------------|
| 1 | `deploy-quickstart` | §0 (prerequisites), minimal `.env` block, §6 (start/health/boot log) |
| 2 | `deploy-proxy-dns` | §1–§4 + §5 configure prose (doors, `*` wildcard, door-matrix log, TRUST_PROXY, caps, APP_URL, SEED_DATA) + Appendix Traefik (v3.6 pin) |
| 3 | `deploy-sso-oidc` | §5 SSO block: three modes with pkce caveat, activation rule, boot-time validation, Azure registration, per-mode checklists, full `OIDC_*` env matrix, Why-PKCE-always, in-memory flow state, SSO-only mode, linking policy + guest carve-out, AADSTS table + UAT note, rotation runbooks, smoke-test checklist, Entra group mapping / dead mappings / slug-rename runbooks |
| 4 | `deploy-first-run-accounts` | §7 first-run checks + `--set-password`; §8 `--add-user`, workspaces, break-glass SQL, roles table, members/leaving, invite links, SMTP config, revoke-invites SQL |
| 5 | `deploy-backups-restore` | §9 (backup.sh, cron, rsync, restore, two engines, NTP/DST posture) + §19 (BACKUPS_DIR separate volume, v3.4 archive naming layout) |
| 6 | `deploy-backup-destinations` | §20 (S3: 3-var gate, optional S3_ENDPOINT, lifecycle rules, upload_failed semantics), §21 (FTP/FTPS env table, vsftpd recipe, SIZE-verify posture, probe hard-refuse, SMB destination + prune contract), §22 (FTPS hardening) |

All commands, SQL queries, env-var names, table rows and AADSTS codes copied exactly from DEPLOY.md — an operator following the wiki page succeeds identically.

### Task 2 — 6 FR mirrors (commit 41b26ec8)

Identical slugs/sections/orders; 1:1 pairing restored. Env var names, file paths, commands, SQL, AADSTS codes, mode names and code blocks never translated; prose per `docs/i18n-fr-glossary.md` (vouvoiement, `’`, espaces insécables, sentence case).

### Task 3 — operator-surface fidelity sweep (verify-only, no commit needed)

- Plan's matrix check: `matrix-fidelity-ok` — **19** env-matrix/AADSTS rows in the wiki SSO page trace verbatim to DEPLOY.md.
- Checklist/rotation phrases (public-client toggle, redirect-URI boundary, value-not-secret-ID, public-part upload, x5t#S256, RSA ≥2048) trace byte-exact (initial "misses" were check-string artifacts, re-verified with grep/line comparison: wiki line 93 = DEPLOY line 364).
- Four key behaviors present and consistent with the v3.16 rulings: `OIDC_*_FILE` symmetry + 0600 + inline/_FILE boot refusal; boot log as validation surface (`oidc:` error naming); in-memory single-process flow state (sticky sessions); fail-closed no-oracle activation.
- SSO fence: no user-guide page carries operator markers; `deploy-sso-oidc` is `section: developer-guide` in both languages. Disclosure stays doc-only, no invented UI hints.

## Verification

- `node --test test/wiki-structure.test.mjs` — 6 pass / 0 fail / 1 skip (coverage pending, sentinel absent).
- `node --test test/oidc-docs.test.mjs` — 14 pass / 0 fail (DEPLOY.md pins untouched; canonical file not modified — `git diff docs/DEPLOY.md` empty).
- Matrix fidelity check — `matrix-fidelity-ok` (19 rows).
- Full `npm test`: **2979 tests, 2946 pass, 0 fail, 33 skipped** — documented baseline holds.

## Deviations from Plan

**1. [Rule 3 - Blocking] SSH-config heredoc summarized instead of copied (GitHub-URL ban)**
- **Found during:** Task 1
- **Issue:** DEPLOY §4's ssh-config block contains the literal `HostName github.com`; the wiki structure test (D-01) bans any `github.com` string in wiki pages.
- **Fix:** the alias block is described in prose ("exactly as documented in the canonical guide, §4") with every other §4 command copied exactly.
- **Files modified:** docs/wiki/en/deploy-proxy-dns.md, docs/wiki/fr/deploy-proxy-dns.md
- **Commit:** 55291d36 / 41b26ec8

**2. [Rule 1 - Bug] Task 1's `<verify>` cannot pass before Task 2 (expected interim state)**
- **Issue:** the pairing test is 1:1 across languages, so it fails after Task 1 alone; both tests were run after Task 2 and are green.
- **Note:** recorded as a plan-structure observation, not a defect.

Otherwise the plan executed as written.

## Known Stubs

None — no placeholders, TODOs or unwired content in the produced pages.

## Self-Check: PASSED

- [x] 12 files created (6 slugs × EN/FR) with valid front-matter; structure test green (pairing, orders 1–6 unique in developer-guide, no GitHub URL, SSO fence)
- [x] Commits 55291d36 (EN), 41b26ec8 (FR) present in `git log`
- [x] docs/DEPLOY.md byte-unchanged (pin tests green)
- [x] Matrix fidelity check green; npm test baseline 0 failures
- [x] STATE.md / ROADMAP.md untouched (orchestrator-owned)
- [x] SUMMARY.md committed
