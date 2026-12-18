---
phase: 193-client-oidc-surfaces
reviewed: 2026-12-18T16:29:00Z
depth: standard
files_reviewed: 12
files_reviewed_list:
  - server.js
  - src/ui/helpers.js
  - .env.example
  - docs/DEPLOY.md
  - docs/wiki/en/deploy-sso-oidc.md
  - docs/wiki/fr/deploy-sso-oidc.md
  - test/nv3-member-color.test.mjs
  - test/nv8-oidc-redirect.test.mjs
  - test/oidc-docs.test.mjs
  - test/oidc-sso.test.mjs
  - test/domain-admission-sso.test.mjs
  - test/groups-sso.test.mjs
findings:
  critical: 0
  warning: 3
  info: 0
  total: 3
status: issues_found
---

# Phase 193: Code Review Report

**Reviewed:** 2026-12-18T16:29:00Z
**Depth:** standard
**Files Reviewed:** 12
**Status:** issues_found

## Summary

The NV8 OIDC boot gate and member-colour normalisation at the read/write document funnels are structurally sound: the gate is keyed on the resolved `OIDC.enabled` and sits before `server.listen`, `normalizeMemberColors` runs at both funnels (and `updateDoc`), absent `c` is preserved, and `av()` now constrains the colour to a 6-hex value before interpolation. Three issues remain: the operator documentation (and its new pin tests) overstates the boot-gate trigger relative to the actual `OIDC.enabled` condition; the new malformed-roster guard leaves a server-side 500 path and persists primitive roster entries; and `av()` still throws on a missing/non-string member `name`, which the malformed roster tolerance exposes during client rendering.

## Narrative Findings (AI reviewer)

### WR-01: Docs and pins claim APP_URL is mandatory "whenever OIDC_ENABLED=true", but the boot gate is keyed on resolved OIDC enablement

**Severity:** WARNING
**File:** `.env.example:16-20`, `.env.example:198-200`; `docs/DEPLOY.md:343-348`, `docs/DEPLOY.md:674-676`; `docs/wiki/en/deploy-sso-oidc.md:80-83`; `docs/wiki/fr/deploy-sso-oidc.md:83-87`; pinned by `test/oidc-docs.test.mjs:395-451`

**Issue:** Every documentation surface added in 193-03 states that `APP_URL` is mandatory and the server refuses to start "whenever/as soon as `OIDC_ENABLED=true`" (or "`OIDC_ENABLED=true` with an empty `APP_URL` → a named `oidc:` refusal"). The actual gate is `if (OIDC.enabled && !APP_URL)` (`server.js:17542`), and `OIDC.enabled` is only true for a *complete* OIDC configuration. `createOidc` returns `enabled: false` for a partial config (`oidc.js:500-518`), and `test/nv8-oidc-redirect.test.mjs:101-117` explicitly asserts that `OIDC_ENABLED=true` + `OIDC_TENANT_ID=t-1` with no `OIDC_CLIENT_ID` and no `APP_URL` **boots normally** with `oidcEnabled: false` (also `test/oidc-sso.test.mjs:853-856`). The new doc-pin tests (`test/oidc-docs.test.mjs:406-451`) cement that overstated wording, so a future fix to the docs will also trip the pins. Operationally, an operator who follows the docs to configure `OIDC_ENABLED=true` with an incomplete selector may believe the process will fail closed, while it actually boots with SSO disabled.

**Fix:** Reword all four surfaces to the real trigger — "when OIDC is enabled (`OIDC_ENABLED=true` with a complete configuration: an IdP selector plus `OIDC_CLIENT_ID`; an incomplete config leaves SSO off and still boots)" — and update the matching assertions in `test/oidc-docs.test.mjs:406-451` (notably the regexes at `:410`, `:425`, `:433`). Consider mentioning the incomplete-config boot outcome explicitly so it matches `test/nv8-oidc-redirect.test.mjs:101-117`.

### WR-02: Malformed-roster guard still 500s on a stored `null` member and persists primitive entries

**Severity:** WARNING
**File:** `server.js:6065-6073`

**Issue:** The new NV3 guard at `:6073` returns `null`/primitive roster entries unchanged, and the subsequent `.filter(Boolean)` only removes falsy values — non-empty strings and non-zero numbers from an admin PUT are persisted into `doc.data.members` as primitives. Meanwhile the pre-existing `storedMembers.filter(m => m.userId)` at `:6065` dereferences `m.userId` without optional chaining, so a stored roster containing `null`/`undefined` (a shape the NV3 suite itself writes directly into SQLite at `test/nv3-member-color.test.mjs:267-276`, and any restore/migration can carry) throws `TypeError` (`Cannot read properties of null (reading 'userId')`) on the next admin doc PUT, yielding HTTP 500 before the new guard is reached. The guard's rationale comment is also inaccurate: object spread `{ ...m }` tolerates `null`/primitives and `m?.tz` is optional-chained, so the pre-193 code did not 500 there; the new branch actually *worsens* stored-roster shape by keeping primitives instead of coercing or dropping them. The primitives then reach the client and crash `av()` (WR-03).

**Fix:** Drop non-object entries from the persisted roster and harden the lookup:
```js
const storedMembers = Array.isArray(stored?.data?.members) ? stored.data.members : [];
...
const official = new Map(storedMembers.filter(m => m && typeof m === 'object' && m.userId).map(m => [m.userId, m]));
...
next.data.members = incomingMembers
  .filter(m => m && typeof m === 'object')
  .map(m => { /* existing userId/doc-only branches */ });
```
Keep `normalizeMemberColors(next.data.members)` at `:6142`. The existing `NV3 malformed shapes` test only asserts HTTP 200 and the rest of the doc round-trips, so dropping primitive entries remains compatible.

### WR-03: `av()` throws on missing or non-string member `name`

**Severity:** WARNING
**File:** `src/ui/helpers.js:17-23`

**Issue:** `av()` still calls `m.name.split(' ')` without a type check. The NV3 hardening added only the colour regex and `esc(ini)`; it did not cover a doc-only member created without a `name` (an admin doc PUT may legitimately add doc-only members per `server.js:2928`, and `docFromClient` does not validate `name`), nor the primitive entries that WR-02 leaves in the roster. `mem(id)` matches by `m.id === id`, and primitives/id-less entries have `id === undefined`, so `pageMembers` (`src/pages/members.js:47,105`) iterating `D().members` and calling `av(m.id)` resolves such an entry in `mem(undefined)` and throws `TypeError: Cannot read properties of undefined (reading 'split')`, taking down the members view render. (The dereference pre-dates Phase 193, but it sits in the modified `av()` helper and is reachable through the malformed-roster shapes this phase now deliberately accepts.)

**Fix:** Coerce/guard the name before splitting and reuse it for the escaped tooltip/label:
```js
const name = typeof m?.name === 'string' ? m.name : '';
const ini = name
  .split(' ')
  .map(x => x[0])
  .filter(Boolean)
  .join('')
  .slice(0, 2);
const c = HEX_COLOR.test(String(m?.c ?? '')) ? m.c : '#6B7280';
return `<span class="av ${cls}" style="--c:${c}" ${tip ? `data-tip="${esc(name)}"` : ''} aria-label="${esc(name)}">${esc(ini)}</span>`;
```

---

_Reviewed: 2026-12-18T16:29:00Z_
_Reviewer: the agent (gsd-code-reviewer)_
_Depth: standard_
