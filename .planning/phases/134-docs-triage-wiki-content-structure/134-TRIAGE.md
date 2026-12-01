# Phase 134 — Docs Triage Record (WIKI-01)

**Produced by:** plan 134-05, Task 1 · **Date:** 2026-12-01
**Input corpus:** post-refresh state (plans 134-02 README rewrite, 134-03 DEPLOY refresh, 134-04 MCP/POSTGRES/templates refresh) — line counts re-checked against live `ls docs/`, not copied from research.
**Dispositions:** `wiki-content` (lands in the wiki outline) · `internal` (repo-internal working doc, excluded from wiki) · `gap` (no end-user documentation exists — new writing required).

## Classification table

| File | Lines (post-refresh) | Disposition | Wiki page(s) (section · slug) | Notes |
|------|----|-------------|-------------------------------|-------|
| `docs/DEPLOY.md` | 2114 | wiki-content (Developer/Admin) | dev guide: `deploy-quickstart`, `deploy-proxy-dns`, `deploy-sso-oidc`, `deploy-first-run-accounts`, `deploy-backups-restore`, `deploy-backup-destinations`, `deploy-updates-rollback`, `deploy-troubleshooting-limits`, `deploy-key-custody-totp`, `deploy-vapid-push`, `deploy-webhooks`, `deploy-pwa` | **D-09: derived copies.** Original stays canonical + test-pinned (`test/oidc-docs.test.mjs`, `test/totp-rewrap.test.mjs`, `test/restore-created-by.test.mjs:117`, `src/pages/auth.js:78`, `.env.example`) — never moved or rephrased. §13 commands/queries must survive verbatim in the wiki copy. Sections 0–22 are the split seams (§21 numbering referenced by backup e2e tests — never renumbered). Refreshed in plan 134-03 (4 stale spots fixed; OIDC operator surface verified current: per-mode checklists, env matrix, AADSTS table, rotation runbook — documentation only, never UI, D-08). |
| `docs/MCP.md` | 2515 | wiki-content (Developer/Admin) | dev guide: `mcp-connect-agent`, `mcp-concepts`, `mcp-command-manual` | **D-09: derived copies.** Original stays canonical. Refreshed in plan 134-04 to the 61-tool v3.15 MCP v2 surface (26 tools were undocumented). FR 1–1265, EN 1266–2515 — **seam moved from 828 to 1266**; halves stay section-for-section mirrored, so the EN/FR wiki pairs derive from the matching half. 3 pages per language: connect-agent, concepts, command manual (errors + implementation notes folded in). |
| `docs/POSTGRES.md` | 102 | wiki-content (Developer/Admin) | dev guide: `postgres-backend` (single page) | Verified current in plan 134-04 (TLS 3-mode table, `db:init`/`--db-init`, pg_dump, fail-closed boot). Overlaps DEPLOY §14 — folded into ONE wiki page (no duplicate; research Pitfall 4). Derived copy; original canonical. |
| `docs/DEVELOPMENT.md` | 61 | wiki-content (Developer/Admin) | dev guide: `development` | Thin — one page. Already seeded by plan 134-01 as `docs/wiki/{en,fr}/development.md` (front-matter present, body placeholder); outline adopts the existing `development` slug. Derived copy; original canonical. |
| `docs/project-templates.md` | 183 | wiki-content — **User Guide** (explicit reconciliation) | user guide: `templates` | **RECONCILIATION (checker INFO):** research's inventory table grouped this file under Developer/Admin, but it is a user-facing feature guide written in French. Its content lands as the **User Guide `templates` wiki page** (its §import block feeds the "import a Markdown template" part of that page), so WIKI-01's "classification reflected in the wiki outline" holds. `src/core/template-md.js:8` cites its §import as the format spec — file stays in place; wiki page restates identically / links to it. Verified current in plan 134-04 (zero edits). |
| `docs/MCP-IDEAS.md` | 101 | internal | — | Working ideas doc (owner-confirmed exclusion). Plan 134-04 corrected counts (35→61) and marked §4/§6 "implémenté depuis" — now **partially consumed by history**; kept as historical review trace. Not wiki content. |
| `docs/MCP-TEMPLATE-PROMPT.md` | 161 | internal | — | Agent-facing prompt template (owner-confirmed exclusion). Plan 134-04 corrected two stale facts (icon default, label-catalog wording); matches current tool params. Not wiki content. |
| `docs/notification-audit.md` | 136 | internal | — | Frozen Phase-61 audit; self-disclaims citation drift. Treat `proposed` statuses as historical, not open work (plan 134-04 note). Owner-confirmed exclusion. |
| `docs/i18n-fr-glossary.md` | 245 | internal (tooling) | — | FR translation reference, not a wiki page (owner-confirmed). All FR wiki pages must follow its terminology. Verified current in plan 134-04. |
| `docs/preview.png` | 541 KB | internal (asset) | — | README hero image; not wiki content. Unchanged. |
| `docs/wiki/` | dir | internal (target dir) | — | The wiki corpus target created by plan 134-01 (`en/`, `fr/`, `assets/`). Not a triage source — listed only so the completeness check against `ls docs/` passes. |
| `README.md` | 207 | wiki-content, **per-section only** (D-10) | user guide: intro framing of `getting-started` / wiki Home context; dev guide: intro framing of `deploy-quickstart` | **D-10 ruling:** the wiki **Home page (index.md) is fresh writing — NOT derived from README**. README's per-section wiki contribution: "What you can do with it" feature list → User Guide intro; Deploy/Quickstart section → Developer Guide intro; fork-comparison/structure/CI sections → internal (repo-only). README was fully rewritten in plan 134-02 against the verified app surface (WIKI-16, ruling 11) and stays repo-internal, unchanged. |

## Gap record (explicit)

**Gap: no end-user documentation exists.** Confirmed against the full post-refresh `docs/` listing: every user-facing doc candidate (project-templates.md) is feature-specific, nothing walks an end user through views, members, teams, notifications, settings, or the command palette. The entire User Guide (except the `templates` page's §import source) is **new writing from the running app** (WIKI-02) — not copied.

## Constraints carried into the outline

- **D-09:** DEPLOY/MCP wiki treatments are derived copies; originals canonical and test-pinned. Drift risk accepted, checked at phase 137.
- **D-10:** wiki Home page (index.md) is fresh writing, not README-derived; README is per-section (see row above).
- **D-08:** SSO/OIDC operator content (per-mode checklists, env matrix, AADSTS table, rotation runbook) appears ONLY in Developer/Admin Guide pages — never in the User Guide, never invented as UI.
- **Ruling 11 (WIKI-16):** triage ran on the refreshed corpus, so wiki derivation starts from accurate sources.
