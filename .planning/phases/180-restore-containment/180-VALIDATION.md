---
phase: "180"
slug: "restore-containment"
# status lifecycle: draft (seeded by plan-phase) → validated (set by validate-phase §6)
# audit-milestone §5.5 distinguishes NOT-VALIDATED (draft) from PARTIAL (validated + nyquist_compliant: false) (#2117)
status: draft
nyquist_compliant: false
wave_0_complete: false
created: "2026-12-14"
---

# Phase 180 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | `node:test` (built-in), flags inline: `--test-concurrency=2 --test-timeout=120000` |
| **Config file** | none — flags inline in `package.json` |
| **Quick run command** | `node --test test/restore-containment.test.mjs test/restore-overwrite.test.mjs` |
| **Full suite command** | `npm test` (= `node --test --test-concurrency=2 --test-timeout=120000 test/*.test.mjs`) |
| **Estimated runtime** | ~10 s (new suite) / ~2 min (full suite, baseline 3654 tests / 3620 pass / 0 fail / 34 skipped) |

---

## Sampling Rate

- **After every task commit:** Run `node --test test/restore-containment.test.mjs` (or `node --test test/restore-overwrite.test.mjs` when call-site changes land)
- **After every plan wave:** Run `npm test` — compare quadruple against 3654/3620/0/34 baseline; expect small positive delta, no new skips
- **Before `/gsd-verify-work`:** Full suite must be green (exit 0) + `npm run lint` + `npm run format:check`
- **Max feedback latency:** seconds per task

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Threat Ref | Secure Behavior | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|------------|-----------------|-----------|-------------------|-------------|--------|
| 180-01-01 | 01 | 1 | SEC-02 (SC1 id channel) | T-180-01 | traversal `files[].id` refused keyed before any copy | unit (engine) | `node --test test/restore-containment.test.mjs` | ❌ W0 | ⬜ pending |
| 180-01-02 | 01 | 1 | SEC-02 (SC1 path channel) | T-180-02 | non-flat `path` refused keyed, zero blob mutations | unit (engine) | same | ❌ W0 | ⬜ pending |
| 180-01-03 | 01 | 1 | SEC-02 (SC1 prefix⇄flag) | T-180-03 | `path: logos/x` + `logo:false` refuses `restoreBlobFlagMismatch` | unit (engine) | same | ❌ W0 | ⬜ pending |
| 180-01-04 | 01 | 1 | SEC-02 (SC1 flagged row) | T-180-04 | `missingBlob:true` hostile row still refused (pre-flag-filter, D-01) | unit (engine) | same | ❌ W0 | ⬜ pending |
| 180-01-05 | 01 | 1 | SEC-02 (SC2) | T-180-01 | sentinel outside `DATA_DIR` byte-identical after hostile attempt | unit (engine) | same | ❌ W0 | ⬜ pending |
| 180-01-06 | 01 | 1 | SEC-02 (SC3 scoped) | — | legit workspace archive restores unchanged (extend existing coverage) | unit (engine) | `node --test test/restore-overwrite.test.mjs` | ✅ (extend) | ⬜ pending |
| 180-01-07 | 01 | 1 | SEC-02 (SC3 instance) | — | DR restore unchanged; static slice: `restoreInstanceUnit` never calls the validator | unit + static slice | `node --test test/restore-instance.test.mjs test/restore-containment.test.mjs` | ✅ / ❌ W0 (slice) | ⬜ pending |
| 180-02-01 | 02 | 2 | SEC-02 (SC4) | — | named red pin: escape succeeds pre-fix (`ok===true` + escape file), refused post-fix | manual replay (recorded, 179 T-179-10/11 precedent) | one-time: checkout fix parent, run case, record, restore byte-identically | ❌ procedure | ⬜ pending |
| 180-02-02 | 02 | 2 | SEC-02 (D-03 docs) | — | DEPLOY §9 + EN/FR wikis carry the asymmetry sentence | prose gate | `node --test test/wiki-*.test.mjs` + `npx prettier --check docs` | ✅ | ⬜ pending |
| 180-02-03 | 02 | 2 | SEC-02 (parity) | — | no new `err.*` catalogue key ⇒ allowlist untouched | static | `node --test test/error-codes.test.mjs` | ✅ | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [ ] `test/restore-containment.test.mjs` — SC1/SC2/SC3 cases with base-dir fixture (`base/data` + sentinel) and `mintHostile()` helper on the `python3 tarfile … USTAR_FORMAT` idiom (`test/restore-overwrite.test.mjs:441-452`)
- [ ] Re-mint helper recomputes per-entry sha256 of rewritten `.ndjson` and updates `manifest.tables[].sha256`/`rows` (else `restoreShaMismatch` refusal makes the test assert nothing)
- [ ] Static-slice assertion that the validator name never appears in `restoreInstanceUnit`'s body
- [ ] No framework install needed — `node:test` is built in

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| SC4 red-then-green replay | SEC-02 | Requires a pre-fix tree checkout (destructive to working tree, run once and record) | Check out the fix commit's parent, run the id-channel case, record output, restore `export/restore.js` byte-identically, verify full suite green again |

---

## Validation Sign-Off

- [ ] All tasks have `<automated>` verify or Wave 0 dependencies
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency < 10 s (per task)
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
