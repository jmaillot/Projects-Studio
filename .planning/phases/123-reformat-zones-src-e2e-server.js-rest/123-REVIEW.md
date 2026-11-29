---
phase: 123-reformat-zones-src-e2e-server.js-rest
reviewed: 2026-11-29T22:20:00Z
depth: deep
files_reviewed: 89
files_reviewed_list:
  - src/core/api.js
  - src/main.js
  - src/ui/helpers.js
  - src/core/subtree.js
  - src/views/timeline.js
  - e2e/tfa-disable-cycle.spec.mjs
  - e2e/webhooks.spec.mjs
  - server.js
  - export/backup.js
  - export/restore.js
  - export/smb.js
  - export/s3.js
  - export/ftp.js
  - export/xlsx.js
  - export/mspdi.js
  - integrations/deepseek-harness/package.json
  - integrations/opencode/opencode.jsonc
  - db-adapter.mjs
  - mailer.js
  - webhook-ssrf.js
  - vite.config.js
  - eslint.config.js
  - scripts/i18n-scan.mjs
  - scripts/copy-sqlite-to-pg.mjs
  - scripts/gen-timezones.mjs
  - mcp.js
  - test/i18n-core-features.test.mjs
  - test/backup-history-client.test.mjs
  - test/export-client.test.mjs
  - test/governance-console.test.mjs
  - test/mappings-client.test.mjs
  - test/pwa-banner.test.mjs
  - test/restore-client.test.mjs
  - test/xws-gate.test.mjs
  - test/backup-ftp-wiring.test.mjs
  - test/restore-created-by.test.mjs
  - test/backup-smb-restore-gates.test.mjs
  - .planning/phases/123-reformat-zones-src-e2e-server.js-rest/notes/e2e-run-vs-baseline.txt
  - .planning/phases/123-reformat-zones-src-e2e-server.js-rest/notes/zone1-repairs-scratch-proof.txt
  - .planning/phases/123-reformat-zones-src-e2e-server.js-rest/notes/verbs-regex-scratch-proof.txt
  - .planning/phases/123-reformat-zones-src-e2e-server.js-rest/notes/criterion-1-check.txt
  - .planning/phases/123-reformat-zones-src-e2e-server.js-rest/notes/criterion-5-diffw-audit.txt
  - .planning/phases/123-reformat-zones-src-e2e-server.js-rest/notes/serverjs-reformat-repairs.txt
  - .planning/phases/122-reformat-pre-flight-carve-outs-scanner-e2e-gate-repair/122-E2E-BASELINE.md
findings:
  critical: 0
  warning: 1
  info: 1
  total: 2
status: issues_found
---

# Phase 123: Code Review Report

**Reviewed:** 2026-11-29T22:20:00Z
**Depth:** deep
**Files Reviewed:** 89 (85 reformatted + 11 repaired test files + 6 evidence/notes docs; representative list above)
**Status:** issues_found (1 warning, 1 info — no critical defects)

## Summary

The four style commits (52c800ee src ×42, 916cf7f6 e2e ×20, e1ebecfa server.js ×1, 2aea8f6e rest ×22) were verified for whitespace purity **exhaustively, not by sample**: for every one of the 85 files, the child blob was compared byte-for-byte against a fresh Prettier 3.10.1 run (project `.prettierrc.json`) of the parent blob. **85/85 round-trip clean** — any identifier, string literal, or value change would have survived only by also surviving a Prettier re-emission, which is impossible for semantic edits. Zone commits carry zone files only (verified via `git show --name-only`); no npm deps touched (`git diff 167c8f4e^..HEAD` on root package.json/package-lock.json/.prettierrc.json is empty); `.prettierrc.json` sha256 matches b4774cb1 (ac7d1ee5…, independently re-hashed).

All 4 repair commits touch only `test/` files, never expected values, never skip/`.*` loosening, never count changes. Empirically confirmed:

- **Verbs pin (167c8f4e):** old regex counts 86 on the pre-reformat tree and 85 on the formatted tree; the `\s*` repair restores 86 — the delta is exactly the reflowed dashboard GET call at src/core/api.js:718 (`call(\n  'GET',`), a genuine call site, not a comment/nested-context false match. Mutation proof (call→callRemoved drops to 85) in verbs-regex-scratch-proof.txt confirms the pin still fails on real drift.
- **Row 9/10 repairs (14b510ed):** old regexes measure 0 matches on the formatted server.js — both re-anchors were genuinely required; site count 3 preserved.
- **SMB dispatch (c4b9c547):** old literal measures 0 on formatted export/restore.js; exactly-once semantics preserved.
- **Pins untouched:** `git diff` on the three pin-bearing test files shows a 1-line change (the verbs regex); data-a 634 / data-v 95 / data-r 64 assertions verbatim (i18n-shell.test.mjs:349-351, i18n-toast.test.mjs:301-303).
- **Full suite:** `node --test --test-concurrency=2 test/*.test.mjs` → 2832 tests, 2801 pass, 0 fail, 31 skipped (pre-existing skips).
- **e2e baseline contract (D-123-6):** e2e-run-vs-baseline.txt shows 159 executed / 154 passed / 5 failed with identical spec + test-name + first-failure signatures vs 122-E2E-BASELINE.md — contract met exactly; single permitted e2e run spent at the e2e zone, none after (verified: no later e2e runs in notes).

### WR-01: Binding-array order check weakened to membership-only (14b510ed)

**File:** `test/backup-ftp-wiring.test.mjs:205-226`
**Issue:** The pre-reformat assertion matched the full binding array as an ordered literal — `[task.id… task.s3_enabled, task.ftp_enabled, task.smb_enabled, task.last_notified_state` — implicitly verifying member ORDER (and, for the UPDATE array, that ftp_enabled sits between s3_enabled and smb_enabled). The repair splits on `\s*,\s*` and asserts membership only (`insertMembers.includes(member)` per member). A future refactor that reorders or swaps adjacent bindings (e.g., ftp_enabled moved after last_notified_state, or s3/ftp accidentally transposed against the SQL column list) will no longer be caught, since the SQL SET-clause assertion still pins order but the binding order — the actual positional coupling with the placeholders — is no longer checked. Values, members, and both-write-paths coverage are preserved, so this is a documented-strategy trade-off, not a break; but it is the only repair in the phase that reduces assertion strength rather than only whitespace tolerance.
**Fix:** Cheap restoration of the positional guarantee without line-shape assumptions — after splitting, assert the ORDERED subsequence rather than membership:
```js
const names = insertMembers.map(m => m.replace(/^task\./, ''));
const ftpIdx = names.indexOf('ftp_enabled');
assert.ok(ftpIdx > names.indexOf('s3_enabled') && names.indexOf('smb_enabled') > ftpIdx, 'INSERT binding keeps s3 → ftp → smb order');
```
Or document the accepted weakening in 123-04-SUMMARY so the trade-off is auditable.

### IN-01: Trailing-comma tolerance in reflow regexes accepts shapes prettier never emits (c4b9c547, 4f3becc6)

**File:** `test/backup-smb-restore-gates.test.mjs:150`, `test/restore-client.test.mjs:596-602`
**Issue:** The re-anchored regexes include `,?\s*\)` / `,?\s*\}` tails, i.e. they accept both the untrailing-comma single-line form and the trailing-comma wrapped form. That is the intended dual-shape tolerance, but the `,?` seam would also silently match a hypothetical future edit that appends one more comma-separated token only if it is immediately followed by the closer — in practice here it cannot mask an added argument (a 5th arg would break the `\)\s*;` anchor and fail), so residual risk is negligible. Advisory only: the same tolerance could be scoped to `\s*,?\s*` with a comment noting the two measured shapes, matching the per-row documentation style used elsewhere in these repairs.
**Fix:** Optional; no action required. If tightening is desired, pin the two measured shapes explicitly with alternation instead of `,?`.

## Verified-clean checks (no findings)

- **Zone purity:** 85/85 files child == fresh-prettier(parent), byte-equal (Prettier 3.10.1, project config).
- **Repair scope:** all 4 fix commits carry test/ files only; style commits carry zone files only.
- **Pins:** verbs 86 (test/i18n-core-features.test.mjs:171), data-a 634 / data-v 95 / data-r 64 (i18n-shell 349-351, i18n-toast 301-303) — none edited this phase.
- **Constraints:** zero root package.json/package-lock.json/.prettierrc.json changes in the phase range; nested `integrations/deepseek-harness/package.json` reflow in 2aea8f6e is semantically identical JSON; `opencode.jsonc` trailing commas are JSONC-legal.
- **Suite:** 2832 tests / 0 failures at HEAD (a2746058).
- **e2e contract:** 159/154/5, all 5 signatures identical to 122-E2E-BASELINE.md.

---

_Reviewed: 2026-11-29T22:20:00Z_
_Reviewer: the agent (gsd-code-reviewer)_
_Depth: deep_

**Findings: 0 critical / 1 warning / 1 info (2 total)**
