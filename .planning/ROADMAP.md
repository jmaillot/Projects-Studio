# Roadmap: Projects Studio

## Milestones

- ✅ **v3.17 Documentation Wiki** (shipped 2026-12-02, phases 134–137) — [archive](milestones/v3.17-ROADMAP.md) · [requirements](milestones/v3.17-REQUIREMENTS.md) · [audit](v3.17-MILESTONE-AUDIT.md)
- ✅ **v3.16 OIDC Multi-Mode Token Auth — Secret-less by Default** (shipped 2026-12-01, phases 130–133) — [archive](milestones/v3.16-ROADMAP.md) · [requirements](milestones/v3.16-REQUIREMENTS.md) · [audit](v3.16-MILESTONE-AUDIT.md)
- ✅ **v3.15 MCP v2 — the Complete Agent Surface** (shipped 2026-11-30, phases 126–129)

*(full shipped-milestone history lives in PROJECT.md + CHANGELOG.md)*

---

**v3.17 Documentation Wiki** (shipped 2026-12-02): the product documents itself. A bilingual (EN/FR) wiki at `/wiki/*` — 31 pages per language, written from the running app, rendered by a zero-dependency markdown engine the server owns, illustrated with 19 screenshots annotated from DOM geometry, searchable client-side, readable without an account, and reachable from the sign-in screen, the sidebar and the README. Public by structural argument rather than policy (`renderPage()` takes no user parameter, so the document cannot vary by viewer); unknown slugs answer a real 404. Zero new runtime npm dependencies, zero DDL, zero pin moves; milestone audit PASSED — 16/16 requirements, 12/12 cross-phase connections wired, 4/4 E2E flows, Nyquist compliant 4/4. Full detail: [milestones/v3.17-ROADMAP.md](milestones/v3.17-ROADMAP.md).

---

## Next Milestone

Not yet defined. Run `/gsd-new-milestone` to set requirements and a roadmap.

**Candidates on the table:** the SSO generic-IdP extension (owner's `docs/draft-sso-generic-idp.md` design draft — decisions locked, not yet planned), the inert `api.oidcMode` getter carried from v3.16, and the v3.17 wiki debt (dead `switcherTarget`, no search empty state, empty 404 breadcrumb anchor, no Playwright fence for the wiki).
