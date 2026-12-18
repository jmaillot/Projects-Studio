---
phase: "194"
slug: "delivery-tooling-integrity"
status: verified
# threats_open = count of OPEN threats at or above workflow.security_block_on severity (the blocking gate)
threats_open: 0
asvs_level: 1
created: "2026-12-18"
---

# Phase 194 — Security

> Per-phase security contract: threat register, accepted risks, and audit trail.

---

## Trust Boundaries

| Boundary | Description | Data Crossing |
|----------|-------------|---------------|
| Working tree / git state → `gate.mjs` `treeIdentityProblems` → gate verdict row | The executed tree is untrusted relative to the sealed candidate identity; the binding check is the choke point before any child process runs | git tree/commit state, pinned file digests, working-tree diff/status |
| CLI `--candidate` / `--seal` / seal record (`167-SEAL.json`) → `git` subprocess arguments and refusal logic | Untrusted strings from CLI flags or the seal record reach git and the refusal logic; argv arrays, 40-hex validation, and read-only seal path resolution are the boundary | CLI flag values, seal JSON (`candidateSha`, `treeSha`, `files` digests) |
| Gate evidence write targets → archived milestone tree | `WRITE_ROOT`/CR-03 guard protects the read-only archived evidence; the identity refusal must not weaken or reorder these guards | gate manifest / verdict row write target paths |
| Server delivery triggers → `runWebhookDeliveryPass` → `deliverWebhook` claim + outbound POST | Distant trigger sources (post-commit kick, 30 s tick, internal test route) are untrusted relative to each other's in-flight state; the promise chain and guarded attempt claim are the choke points | webhook delivery rows (`status`, `attempt`, `next_attempt_at`), outbound POST bodies |
| Test-only `/api/internal/webhook-pass` body `fetch` spec → `webhookTestFetch` | The `delayMs` knob rides the existing token-gated JSON body; only `WEBHOOK_TEST_TOKEN` + `passTokenOk` callers may reach it, and it must never become a production surface | test-only JSON body (`statusCode`, `retryAfter`, `throw`, `delayMs`), `x-webhook-token` header |
| Delivery outcome rows → receiver-visible side effect | A duplicate POST or an overwritten outcome row is an integrity/repudiation defect; serialization plus the attempt-guarded writes preserve exactly-once semantics | delivery outcome (`delivered`/`failed`), `next_attempt_at`, receiver acknowledgements |
| npm dependency surface | Both plans introduce no packages — fixes use existing deps | `package.json` / `package-lock.json` |

---

## Threat Register

| Threat ID | Category | Component | Severity | Disposition | Mitigation | Status |
|-----------|----------|-----------|----------|-------------|------------|--------|
| T-194-01 | Tampering / Repudiation | `scripts/qualify/gate.mjs` `treeIdentityProblems` + `main()` wiring | high | mitigate | Refuses (`gate: IDENTITY REFUSED — ...`, exit 1, no child, no row) when the candidate does not resolve, when `seal.candidateSha`/`treeSha`/pinned `files` digests disagree, or when non-planning `git diff` / `git status --porcelain` is non-empty; identity gate sits after the CR-03 archive guard and before `runGateCommands` (`scripts/qualify/gate.mjs:631-671, 723-760`); 7 red-first/expansion cells in `test/nv4-gate-tree-binding.test.mjs` green | closed |
| T-194-03 | Tampering | `scripts/qualify/gate.mjs` `gitOut`, `--seal` path resolution, and `treeIdentityProblems` seal parsing | medium | mitigate | `execFileSync('git', [...])` argv arrays only (`gitOut` at `scripts/qualify/gate.mjs:623`); candidate validated against `/^[0-9a-f]{40}$/` before git (`:633`, `:728`); `--seal` is a read-only `VALUE_FLAGS` value (`:227`) defaulting to archived `SEAL_PATH`, never written/renamed/deleted; malformed/unreadable seal JSON returns a refusal problem rather than throwing; existing CR-03 and usage exit-code pins stay green (`test/qualify-gate-tools.test.mjs`) | closed |
| T-194-02 | Tampering / Repudiation | `server.js` `runWebhookDeliveryPass` / `webhookDeliveryChain` + `deliverWebhook` outcome writes | high | mitigate | Passes serialized through the module-level `webhookDeliveryChain` promise chain mirroring `emailDeliveryChain` (`server.js:4334-4348`), body renamed `runWebhookDeliveryPassNow`; delayed-stub red-first tests assert pass B records 0 calls, row `attempt` stays 1, and 200/500 outcomes (`delivered`/`failed`, `next_attempt_at`) are written once (`test/nv7-webhook-overlap.test.mjs`, 6/6 green; existing `test/webhook-delivery.test.mjs` concurrent cell green) | closed |
| T-194-05 | Denial of Service / Elevation | `server.js` test-only `webhookTestFetch` `delayMs` + `/api/internal/webhook-pass` route | medium | mitigate | `delayMs` exists only on the injected test fetch (`server.js:4557-4577`), guarded to finite non-negative values and clamped to 10 000 ms; route remains gated by `WEBHOOK_TEST_TOKEN` + `passTokenOk` (`server.js:8195`); production `pinnedFetch` keeps `AbortSignal.timeout(10_000)` (`server.js:4296`) | closed |
| T-194-SC | Tampering | npm/pip/cargo package installs | high | mitigate | No package install or dependency change occurs in this phase — `package.json` / `package-lock.json` unchanged across both plans; runtime dependencies stay `@office-kit/xlsx`, `pg`, `web-push` | closed |

*Status: open · closed · open — below high threshold (non-blocking)*
*Severity: critical > high > medium > low — only open threats at or above workflow.security_block_on count toward threats_open*
*Disposition: mitigate (implementation required) · accept (documented risk) · transfer (third-party)*

---

## Accepted Risks Log

| Risk ID | Threat Ref | Rationale | Accepted By | Date |
|---------|------------|-----------|-------------|------|

No accepted risks.

---

## Security Audit Trail

| Audit Date | Threats Total | Closed | Open | Run By |
|------------|---------------|--------|------|--------|
| 2026-12-18 | 5 | 5 | 0 | gsd-execute-phase orchestrator (L1 grep-depth verification; register authored at plan time, ASVS L1) |

---

## Sign-Off

- [x] All threats have a disposition (mitigate / accept / transfer)
- [x] Accepted risks documented in Accepted Risks Log
- [x] `threats_open: 0` confirmed
- [x] `status: verified` set in frontmatter

**Approval:** verified 2026-12-18

**Notes:** Register authored at plan time in both `194-01-PLAN.md` and `194-02-PLAN.md` `<threat_model>` blocks. With `threats_open: 0`, `register_authored_at_plan_time: true`, and `asvs_level: 1`, the secure-phase workflow short-circuits to L1 grep-depth verification without spawning the auditor. Flagged assumption carried from `194-01-SUMMARY.md`: the NV4 identity check is a pre-execution snapshot — it does not lock the tree against mutation during the ~9-minute gate run; concurrent gate invocations against the same write root remain the operator's responsibility (non-blocking residual, no open threat at or above threshold).
