---
gsd_state_version: "1.0"
milestone: v3.17
milestone_name: Documentation Wiki
current_phase: 134
current_phase_name: Docs Refresh, Triage & Wiki Content Structure
status: executing
stopped_at: Phase 133 executed + verified (human_needed); review hardening applied
last_updated: "2026-12-01T11:26:40.832Z"
last_activity: 2026-12-01
last_activity_desc: Phase 134 execution started
state_head: 86f8d3afbcfd35cf051dfadf79a2cd6aa7e8c7cb
progress:
  total_phases: 4
  completed_phases: 0
  total_plans: 12
  completed_plans: 0
  percent: 0
---

# Project State: Projects Studio — v3.16 SHIPPED (2026-12-01) — next milestone not yet started

## Project Reference

See: `.planning/PROJECT.md` (updated 2026-11-30 at v3.16 milestone start)

- **Core value:** Self-hosted, zero-dependency, multi-tenant project-management workspace.
- **Current focus:** v3.16 OIDC Multi-Mode Token Auth — PKCE-only default (secret-less), client secret preserved byte-identically, client certificate (private_key_jwt PS256 + x5t#S256).
- **Roadmap:** `.planning/ROADMAP.md` — 4 phases (130–133), 13/13 requirements mapped.
- **Requirements:** `.planning/REQUIREMENTS.md` — OIDC-01..OIDC-13.
- **Research:** `.planning/research/SUMMARY.md` (HIGH) + STACK/FEATURES/ARCHITECTURE/PITFALLS streams.
- **Seed:** SEED-261130-oidc-token-auth-modes (owner-confirmed).

## Current Position

Phase: 134 (Docs Refresh, Triage & Wiki Content Structure) — EXECUTING
Plan: 1 of 12
Status: Executing Phase 134
Last activity: 2026-12-01 — Phase 134 execution started

## Performance Metrics

| Phase | Plans | Tasks | Duration | Started | Completed |
|-------|-------|-------|----------|---------|-----------|

**Per-Plan Metrics:**

| Plan | Duration | Tasks | Files |
|------|----------|-------|-------|

## Accumulated Context

### Decisions (milestone-invariant)

- **Ordering is load-bearing: 130 resolver+byte-pin → 131 assertion builder → 132 e2e mode matrix → 133 docs/review.** The resolver is the single fan-out point; the v3.15 secret-mode byte-pin test exists BEFORE any dispatch refactor; the builder is proven standalone by golden vectors before touching `exchangeCode`; e2e runs only when all three modes exist (one test per mode); docs land last but same-milestone.
- **Owner rulings recorded 2026-11-30 (see REQUIREMENTS.md):** `OIDC_CLIENT_SECRET_FILE` yes (symmetry); boot log affirms resolved mode (success-only, never credential contents); flow state stays in-memory (single-process limitation documented, no DDL); legacy configs never boot-refuse; inline PEM accepts both raw and `\n`-escaped forms.
- **Assertion spec pinned (owner-confirmed):** PS256, `x5t#S256` = base64url(SHA-256(DER)), `aud` = exact tenant token endpoint URL (from discovery, never a second constant), fresh `jti` per exchange, `exp` ≤ 10 min, `nbf` = now − 60s. RS256 + SHA-1 `x5t` documented fallback only.
- **PKCE always sent in all three modes** — fresh verifier per login attempt, never reused, exchanged once (RFC 9700 / OAuth 2.1).
- **Standing gates (milestone-invariant):** zero new npm dependencies (node:crypto only); no DDL; never boot-refuse legacy configs; D-02 no-oracle refusals (silent), success-only mode log; pins data-a 634 / data-v 95 / data-r 64 / verbs 86; ×5 locales same-commit for any UI/log key; dual-engine; prettier byte-identical; baseline 2887/2855/0/32 at `--test-concurrency=2`.

### Open questions (decide at phase discuss)

- **Phase 130:** exact refusal-vs-warn boundary for empty-string legacy env vars (P12 nuance — refuse must never break a previously-booting config).
- **Phase 132:** mock-IdP aud derivation must ride the same config path as the real POST URL (`OIDC_ISSUER_OVERRIDE` variant pinned in e2e design).
- **Phase 133:** DEPLOY.md ownership of the AADSTS9002327 public-client-flows semantics ambiguity (doc-read MEDIUM).

### Todos

- Phase 130 is ready to plan. 131 → 132 → 133 follow strictly in order.

### Blockers

(none)

## Session Continuity

**Last session:** 2026-11-30T22:57:23.628Z
**Stopped at:** Phase 133 executed + verified (human_needed); review hardening applied
**Resume file:** .planning/phases/133-docs-settings-surface-security-review/VERIFICATION.md

- **Last action:** ROADMAP.md + STATE.md written; REQUIREMENTS.md traceability filled.
- **Next:** `/gsd-plan-phase 130` — the resolver-first phase with the byte-pin pre-condition.
- **Carried debt (documented, not v3.16 scope):** 126 WR-02/WR-03 regression-cell promotion; singleton-contention parks (WINDOWS :207-209); settings read-only "resolved mode" display is IN scope this milestone (Phase 133, research P2 follow-up promoted).

## Decisions

(none yet — phases not executed)
