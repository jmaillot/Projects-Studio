---
phase: 184
verdict: SECURED
threats_open: 0
block_on: high
asvs_level: 2
audited_commit: 0f427186
base_commit: 88d2bb24
---

# SECURITY.md — Phase 184: Campaign Residue Hardening

**Verdict: SECURED** — 5/5 threats closed, verified in code at `0f427186`.

## Threat Verification

| Threat ID | Category | Severity | Disposition | Status | Evidence |
|-----------|----------|----------|-------------|--------|----------|
| T-184-01 | Info Disclosure | low | mitigate | CLOSED | `containedReadableLogoPath` (server.js:15649): lstat symlink refusal + realpath containment vs realpath(LOGOS_DIR); GET route answers identical 404 `logoNotFound` on refusal (no oracle); `refusedLogoReadShape` logs shape class only, never the raw value; all four unlink sites (:10300 governance, :13788 owner delete, :15724 replace, :15799 logo delete) still resolve through pure-string `containedLogoPath` — a refused GET does not change unlink behavior |
| T-184-02 | EoP | medium | mitigate | CLOSED | `requireProjectPermInDoc` (mcp.js:3383) re-gates inside the `writeDoc` edit callback against the tx-fresh doc via the SAME `requireProjectPerm` (single `PROJECT_PERMS` literal, count = 1; fail-closed `!p` → `projectParentUnresolvable`). 10 sites gained the in-tx re-check; 6 sites verified genuinely already-in-tx (gate `projectsOf(d)` inside writeDoc — spot-checked :2114, :2180, :2388). 16/16 call sites walked; matches the SUMMARY per-site table exactly |
| T-184-03 | Tampering | low | mitigate | CLOSED | Both deletion paths (server.js:10244 governance, :13774 owner DELETE) capture `deletedLogo` from a fresh `db.get` of the committed row INSIDE the tx and return it from the tx; unlink still resolves through `containedLogoPath` post-commit |
| T-184-04 | DoS | info | mitigate | CLOSED | `create_tasks` batch (mcp.js:2805): per-item tier loop removed → one evaluation per distinct project pre-tx + one in-tx re-check; refusal semantics unchanged (Red-C4 green) |
| T-184-SC | Tampering | high | mitigate | CLOSED | `git diff 88d2bb24..0f427186 -- package.json package-lock.json` is empty — zero new dependencies |

## Unregistered Threat Flags

None — the executor SUMMARY declares no `## Threat Flags`.

## New-Surface Assessment (introduced by this diff)

1. **TOCTOU on the logo read path** (accepted residual, low): between `lstatSync`/`realpathSync` and `createReadStream`, a symlink race-swapped into `logos/` could still be followed. Exploitation requires local filesystem write access — outside the client-writable trust boundary (accepted posture since Phase 182). Severity **low**, below the `high` block threshold. Recorded as accepted residual; the structural containment (refuse the checked shape, no oracle) holds.
2. **No double-unlink**: each deletion path unlinks exactly one resolved value captured from the committed row.
3. **No log hygiene regressions**: refusal lines log shape classes only (`symlink` / `outside-root` / `non-contained-name` / `unreadable`) + workspace slug — never raw path values.
4. **Fail-closed on vanished project**: `requireProjectPermInDoc` with an unresolvable row throws `projectParentUnresolvable` via the existing `!p` guard.

## Accepted Risks

| ID | Threat | Severity | Rationale |
|----|--------|----------|-----------|
| AR-184-1 | Read-path TOCTOU (race-swapped symlink between lstat/realpath and open) | low | **RESOLVED (2026-12-15, post-review MD-01 fix):** `handleLogoGet` now opens with `O_RDONLY \| O_NOFOLLOW` and streams from the fstat'ed fd — the kernel refuses a race-swapped final-component symlink at open time; the window is structurally closed, not monitored. |
