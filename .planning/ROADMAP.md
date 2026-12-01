# Roadmap: Projects Studio

## Milestones

- ✅ **v3.16 OIDC Multi-Mode Token Auth — Secret-less by Default** (shipped 2026-12-01, phases 130–133) — [archive](milestones/v3.16-ROADMAP.md) · [requirements](milestones/v3.16-REQUIREMENTS.md) · [audit](v3.16-MILESTONE-AUDIT.md)
- ✅ **v3.15 MCP v2 — the Complete Agent Surface** (shipped 2026-11-30, phases 126–129)

*(full shipped-milestone history lives in PROJECT.md + CHANGELOG.md)*

---

**v3.16 OIDC Multi-Mode Token Auth — Secret-less by Default** (shipped 2026-12-01): self-hosters get a boot-derived, fail-closed auth mode — secret-less PKCE by default, secret mode byte-identical (pinned before refactor), cert mode via PS256 private_key_jwt (golden-proven, live-Entra validated) — with PKCE-always across all modes, consume-once flow state proven e2e against a mock IdP, and the operator surface completed (DEPLOY.md per-mode checklists + env matrix + live-validated AADSTS table + rotation runbooks, permanent credential grep-gates, sanitized AADSTS log surfacing). Zero deps / zero DDL / zero pin moves; milestone-end human UAT: 3 PASS + 1 owner disposition. Full detail: [milestones/v3.16-ROADMAP.md](milestones/v3.16-ROADMAP.md).
