---
phase: "188"
slug: "push-email-hygiene"
# status lifecycle: draft (seeded by plan-phase) → validated (set by validate-phase §6)
# audit-milestone §5.5 distinguishes NOT-VALIDATED (draft) from PARTIAL (validated + nyquist_compliant: false) (#2117)
status: validated
nyquist_compliant: true
wave_0_complete: true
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
| **Estimated runtime** | ~620 s full suite (measured at post-merge gate, 2026-12-16 — plan-time estimate of ~120 s was low); targeted quick run stays < 120 s |

---

## Sampling Rate

- **After every task commit:** Run `node --test test/push-email-hygiene.test.mjs test/push-server.test.mjs test/email-outbox.test.mjs test/db-adapter.test.mjs`
- **After every plan wave:** Run `npm test` (budget ≥ 700 s — see `workflow.test_gate_timeout: 900`)
- **Before `/gsd-verify-work`:** Full suite must be green
- **Max feedback latency:** 120 s for the targeted quick run (full suite exceeds this; sample, don't run it per-task)

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Threat Ref | Secure Behavior | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|------------|-----------------|-----------|-------------------|-------------|--------|
| 188-01-01 | 01 | 1 | MED-07 | T-188-01 | `/test` 11th call within 15 min → 429 tooManyAttempts; first 10 allowed (D-01) | integration | `node --test test/push-email-hygiene.test.mjs` | ✅ exists | ✅ green |
| 188-01-02 | 01 | 1 | MED-07 | T-188-02 | 9th distinct endpoint POST for same (ws,user) → explicit refusal, no row; re-POST existing at cap → 200 (D-03) | integration | `node --test test/push-email-hygiene.test.mjs` | ✅ exists | ✅ green |
| 188-01-03 | 01 | 1 | LOW-06 | T-188-05 | Doc PUT with slow sink (`#delay4000`) returns in < ~1 s; send still recorded afterwards (D-04) | integration | `node --test test/push-email-hygiene.test.mjs` | ✅ exists | ✅ green |
| 188-01-04 | 01 | 1 | LOW-06 | T-188-02 | `/test` to `#hang` sink returns 200 within the 10s deadline (D-02/D-13) | integration | `node --test test/push-email-hygiene.test.mjs` | ✅ exists | ✅ green |
| 188-01-05 | 01 | 1 | MED-08 | T-188-03 | Forged `by` doc PUT → push title + email `ctx.by` name the authenticated actor (D-05/D-06) | integration | `node --test test/push-email-hygiene.test.mjs` | ✅ exists | ✅ green |
| 188-01-06 | 01 | 1 | LOW-05 | T-188-04 | `/test` unknown/other-member endpoint → `200 {ok:true}`, zero sends; GET projection drops `last_seen_at`; non-member still 404 (D-07) | integration | `node --test test/push-email-hygiene.test.mjs test/push-server.test.mjs` | ✅ exists | ✅ green |
| 188-01-07 | 01 | 1 | LOW-07 | T-188-06 | Registration POST + `/test` resolve and deny loopback/RFC1918/link-local/ULA/unspecified; public allowed; DELETE still accepts current endpoint (D-08) | integration | `node --test test/push-email-hygiene.test.mjs` | ✅ exists | ✅ green |
| 188-02-01 | 02 | 2 | LOW-08 | T-188-09 | Live `claimed_until` lease row skipped by pass; expired lease delivers (D-10) | integration | `node --test test/push-email-hygiene.test.mjs` | ✅ exists | ✅ green |
| 188-02-02 | 02 | 2 | LOW-08 | T-188-11 | Failed and dead outcomes clear `claimed_until` so the backoff retry fires without waiting out the lease (D-10) | integration | `node --test test/push-email-hygiene.test.mjs test/email-outbox.test.mjs` | ✅ exists | ✅ green |
| 188-02-03 | 02 | 2 | LOW-08 | T-188-10 | `email_outbox` mirror parity + pg `claimed_until` bigint widening + boot ensureColumn (D-11/D-12, OQ-4) | unit | `node --test test/db-adapter.test.mjs` | ✅ exists | ✅ green |
| 188-02-04 | 02 | 2 | SEC-09 | T-188-SC | Phase gate: full `npm test` green (`ℹ fail 0`), `npm run format:check` exits 0, no new packages | gate | `npm test && npm run format:check` | ✅ exists | ✅ green (3792 tests, fail 0, re-confirmed at post-merge gate) |
| 188-03-01 | 03 | 3 | LOW-05 | — | CR-01: non-member POST + `/test` on a private-resolving endpoint answers the uniform 404 `workspaceNotFound` (no DNS oracle) | integration | `node --test test/push-email-hygiene.test.mjs` | ✅ exists | ✅ green |
| 188-03-02 | 03 | 3 | LOW-07 | — | WR-07 deny-list: IPv4-mapped (`::ffff:`), CGNAT 100.64/10, 6to4 2002::/16, site-local fec0::/10 denied; WR-02 fail-closed fake-DNS seam (`PUSH_TEST_DNS_MODE=1` boot gate, trailing-dot normalize, no public fallback) | unit + integration | `node --test test/webhook-ssrf.test.mjs test/push-email-hygiene.test.mjs` | ✅ exists | ✅ green |
| 188-03-03 | 03 | 3 | — | — | WR-01 POST budget + 3 s lookup-timeout race; WR-03 claim-time lease clock; WR-04 attempt-guarded dead write; WR-05 tx-scoped device cap; WR-06 client unsubscribe on refusal; IN-01 keyed toast / IN-02 formal de copy | integration | `node --test test/push-email-hygiene.test.mjs test/browser-push.test.mjs` | ✅ exists | ✅ green |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [x] `test/push-email-hygiene.test.mjs` — new suite covering D-01, D-03, D-07, D-08, D-10 lease, D-13 deadline, MED-08 pins
- [x] Fake DNS lookup seam in `server.js` — env-gated map, now fail-closed under `PUSH_TEST_DNS_MODE=1` (gap-closure WR-02 hardened the original public-fallback design)
- [x] Sink-module extension in `test/push-server.test.mjs` (`#delay<ms>`, `#hang`, third `options` arg capture/emulation)
- [x] Update existing `test/push-server.test.mjs` (`f6-peer`/`f6-none` 404 → 200) and GET projection test (`last_seen_at` removed)
- [x] Locale entries ×5 (`pushDeviceLimit` refusal key; IN-02 formal German copy in gap closure)

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| *None* | — | All phase behaviors have automated verification. | — |

---

## Validation Sign-Off

- [x] All tasks have `<automated>` verify or Wave 0 dependencies
- [x] Sampling continuity: no 3 consecutive tasks without automated verify
- [x] Wave 0 covers all MISSING references
- [x] No watch-mode flags
- [x] Feedback latency < 120s (targeted quick run; full suite is a wave-level sample)
- [x] `nyquist_compliant: true` set in frontmatter

**Approval:** validated 2026-12-16 (execute-phase nyquist step hook, gap-closure wave audit)

---

## Validation Audit 2026-12-16

| Metric | Count |
|--------|-------|
| Gaps found | 0 |
| Resolved | 0 |
| Escalated | 0 |

Audit context: state A — VALIDATION.md was seeded at plan time with every row `⬜ pending` / `❌ W0`. After execution of plans 188-01, 188-02 and the 188-03 gap-closure wave, all Wave-0 files exist, all rows run green, and the full suite passes (3792 tests, fail 0) at the post-merge gate. Per-task statuses flipped to `✅ green`; three 188-03 rows added (CR-01 route ordering, WR-07/WR-02 screening hardening, warning sweep). Runtime estimate corrected from ~120 s to ~620 s with `workflow.test_gate_timeout` raised to 900 s accordingly.
