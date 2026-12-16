---
phase: "188"
slug: "push-email-hygiene"
# status lifecycle: draft (seeded by plan-phase) → validated (set by validate-phase §6)
# audit-milestone §5.5 distinguishes NOT-VALIDATED (draft) from PARTIAL (validated + nyquist_compliant: false) (#2117)
status: draft
nyquist_compliant: false
wave_0_complete: false
created: "2026-12-16"
---

# Phase 188 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | `node:test` + `node:assert/strict` (Node >= 24) |
| **Config file** | none — per-suite `test/*.test.mjs`; shared harness `test/helpers/server.mjs` |
| **Quick run command** | `node --test test/push-email-hygiene.test.mjs test/push-server.test.mjs test/email-outbox.test.mjs test/db-adapter.test.mjs` |
| **Full suite command** | `npm test` |
| **Estimated runtime** | ~120 seconds |

---

## Sampling Rate

- **After every task commit:** Run `node --test test/push-email-hygiene.test.mjs test/push-server.test.mjs test/email-outbox.test.mjs test/db-adapter.test.mjs`
- **After every plan wave:** Run `npm test`
- **Before `/gsd-verify-work`:** Full suite must be green
- **Max feedback latency:** 120 seconds

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Threat Ref | Secure Behavior | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|------------|-----------------|-----------|-------------------|-------------|--------|
| 188-01-01 | 01 | 1 | MED-07 | T-188-01 | `/test` 11th call within 15 min → 429 tooManyAttempts; first 10 allowed (D-01) | integration | `node --test test/push-email-hygiene.test.mjs` | ❌ W0 | ⬜ pending |
| 188-01-02 | 01 | 1 | MED-07 | T-188-02 | 9th distinct endpoint POST for same (ws,user) → explicit refusal, no row; re-POST existing at cap → 200 (D-03) | integration | `node --test test/push-email-hygiene.test.mjs` | ❌ W0 | ⬜ pending |
| 188-01-03 | 01 | 1 | LOW-06 | T-188-05 | Doc PUT with slow sink (`#delay4000`) returns in < ~1 s; send still recorded afterwards (D-04) | integration | `node --test test/push-email-hygiene.test.mjs` | ❌ W0 | ⬜ pending |
| 188-01-04 | 01 | 1 | LOW-06 | T-188-02 | `/test` to `#hang` sink returns 200 within the 10s deadline (D-02/D-13) | integration | `node --test test/push-email-hygiene.test.mjs` | ❌ W0 | ⬜ pending |
| 188-01-05 | 01 | 1 | MED-08 | T-188-03 | Forged `by` doc PUT → push title + email `ctx.by` name the authenticated actor (D-05/D-06) | integration | `node --test test/push-email-hygiene.test.mjs` | ❌ W0 | ⬜ pending |
| 188-01-06 | 01 | 1 | LOW-05 | T-188-04 | `/test` unknown/other-member endpoint → `200 {ok:true}`, zero sends; GET projection drops `last_seen_at`; non-member still 404 (D-07) | integration | `node --test test/push-email-hygiene.test.mjs test/push-server.test.mjs` | ⚠️ partial | ⬜ pending |
| 188-01-07 | 01 | 1 | LOW-07 | T-188-06 | Registration POST + `/test` resolve and deny loopback/RFC1918/link-local/ULA/unspecified; public allowed; DELETE still accepts current endpoint (D-08) | integration | `node --test test/push-email-hygiene.test.mjs` | ❌ W0 | ⬜ pending |
| 188-02-01 | 02 | 2 | LOW-08 | T-188-09 | Live `claimed_until` lease row skipped by pass; expired lease delivers (D-10) | integration | `node --test test/push-email-hygiene.test.mjs` | ❌ W0 | ⬜ pending |
| 188-02-02 | 02 | 2 | LOW-08 | T-188-11 | Failed and dead outcomes clear `claimed_until` so the backoff retry fires without waiting out the lease (D-10) | integration | `node --test test/push-email-hygiene.test.mjs test/email-outbox.test.mjs` | ❌ W0 | ⬜ pending |
| 188-02-03 | 02 | 2 | LOW-08 | T-188-10 | `email_outbox` mirror parity + pg `claimed_until` bigint widening + boot ensureColumn (D-11/D-12, OQ-4) | unit | `node --test test/db-adapter.test.mjs` | ✅ exists | ⬜ pending |
| 188-02-04 | 02 | 2 | SEC-09 | T-188-SC | Phase gate: full `npm test` green (`ℹ fail 0`), `npm run format:check` exits 0, no new packages | gate | `npm test && npm run format:check` | ✅ exists | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [ ] `test/push-email-hygiene.test.mjs` — new suite covering D-01, D-03, D-07, D-08, D-10 lease, D-13 deadline, MED-08 pins
- [ ] Fake DNS lookup seam in `server.js` — env-gated map, default public IP (`93.184.216.34`), unreachable in production
- [ ] Sink-module extension in `test/push-server.test.mjs` (`#delay<ms>`, `#hang`, third `options` arg capture/emulation)
- [ ] Update existing `test/push-server.test.mjs` (`f6-peer`/`f6-none` 404 → 200) and GET projection test if `last_seen_at` removed
- [ ] Locale entries ×5 if a new error key (`pushDeviceLimit` or similar) is introduced

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| *None* | — | All phase behaviors have automated verification. | — |

---

## Validation Sign-Off

- [ ] All tasks have `<automated>` verify or Wave 0 dependencies
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency < 120s
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
