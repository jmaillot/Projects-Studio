---
phase: 193-client-oidc-surfaces
plan: 01
subsystem: server-doc-funnels + client-ui-helpers
tags: [nv3, security, stored-xss, member-color, tdd, red-first]
requires: ["workspaces.doc member roster (server.js docFromClient/normalizeDoc)", "src/ui/helpers.js av()/esc()"]
provides: ["normalizeMemberColors server normaliser at both doc funnels", "av() hex-invariant colour validation + escaped initials"]
affects: ["test/nv3-member-color.test.mjs (9 named tests)", "i18n pins (unchanged counts)", "settings-tz fixture observation"]
tech-stack:
  added: []
  patterns: ["D-30 read/write dual-funnel strip discipline (mirrored for member colours)", "red-first TDD with persisted RED_EVIDENCE_OK record"]
key-files:
  created:
    - test/nv3-member-color.test.mjs
  modified:
    - server.js
    - src/ui/helpers.js
key-decisions:
  - "NV3 fixed at BOTH doc funnels: normalizeMemberColors rewrites a present invalid member c to #6B7280 in normalizeDoc (read heal) and docFromClient (write persist, after the role gates + self-tz carve-out) plus an updateDoc belt-and-braces call; absence never injected, no fail() error code"
  - "av() validates m.c against /^#[0-9a-f]{6}$/i with the #6B7280 fallback and wraps the initials in esc(ini); avStack() untouched, no new data-a/data-v sites or English literals"
  - "[Rule 1 deviation] docFromClient member map passes null/primitive roster entries through unchanged — a crafted roster crashed the PUT with a 500 via resolveTz(m.tz) on a null entry (commit 3c6bf070)"
  - "NV3 write surface pinned via the doc-only member branch: account-backed profiles absent from the stored roster are dropped by the write funnel and re-added on read, so the poisoned-write cell uses a doc-only member (server.js docFromClient pass-through)"
requirements-completed: [NV3]
duration: 19 min
completed: 2026-12-18
status: complete
commits: 4
plan_head_before: c0ba82902ba0546baecb4c43b843dd29902403f5
plan_head_after: f35424a60b3dc16ad825f1aed7867e8e38460349
actuals:
  tokens: 4400
  tasks: 2
  commits: 4
coverage:
  - deliverable: "NV3 server write: admin doc PUT with a malicious member c stores/serves a safe 6-hex colour, payload absent"
    verification: [{ kind: tests, ref: "test/nv3-member-color.test.mjs#NV3 server write: admin doc PUT with malicious member c stores a safe hex colour", status: pass }]
    human_judgment: false
  - deliverable: "NV3 server read-heal: a DB-seeded pre-poisoned stored doc is healed on GET"
    verification: [{ kind: tests, ref: "test/nv3-member-color.test.mjs#NV3 server read-heal: a pre-poisoned stored doc is healed on GET", status: pass }]
    human_judgment: false
  - deliverable: "NV3 client: av() never breaks out of the style attribute, falls back to #6B7280, escapes initials"
    verification: [{ kind: tests, ref: "test/nv3-member-color.test.mjs#NV3 client: av() never breaks out of style or injects markup", status: pass }]
    human_judgment: false
  - deliverable: "Boundaries: valid hex passes through, invalid present values normalise to #6B7280"
    verification: [{ kind: tests, ref: "test/nv3-member-color.test.mjs#NV3 boundaries: present valid hex passes through and present invalid values normalise to #6B7280", status: pass }]
    human_judgment: false
  - deliverable: "Absent-c preservation: no c key injected on read or write; member fields byte-stable"
    verification: [{ kind: tests, ref: "test/nv3-member-color.test.mjs#NV3 absent-c preservation: a member without c keeps no c key on read and write", status: pass }]
    human_judgment: false
  - deliverable: "Non-admin heal: a pre-poisoned stored member is healed and re-persisted by a non-admin doc PUT"
    verification: [{ kind: tests, ref: "test/nv3-member-color.test.mjs#NV3 non-admin write: a pre-poisoned stored member is healed after a non-admin doc PUT", status: pass }]
    human_judgment: false
  - deliverable: "Malformed shapes: junk rosters complete read and write without a 500"
    verification: [{ kind: tests, ref: "test/nv3-member-color.test.mjs#NV3 malformed shapes: non-array members and null/primitive entries do not throw", status: pass }]
    human_judgment: false
  - deliverable: "Source/i18n invariants: both funnel calls, present-invalid-only guard, no fail(), i18n pins green"
    verification: [{ kind: tests, ref: "test/nv3-member-color.test.mjs#NV3 source pin: both funnels normalise only present invalid c and add no error code", status: pass }, { kind: tests, ref: "test/i18n-ui-helpers.test.mjs + test/i18n-shell.test.mjs (40 tests with the NV3 suite, pass)", status: pass }]
    human_judgment: false
  - deliverable: "Quality gate: targeted suites + lint + format:check + build exit 0"
    verification: [{ kind: command, ref: "node --test test/nv3-member-color.test.mjs test/i18n-ui-helpers.test.mjs test/i18n-shell.test.mjs test/client-surfaces.test.mjs test/self-visibility.test.mjs → 72/72 pass; npm run lint → 0; npm run format:check → 0; npm run build → 0", status: pass }]
    human_judgment: false
---

# Phase 193 Plan 01: NV3 Member Colour Normalisation & av() Hardening Summary

Member colours normalised to `#6B7280` at both doc funnels (read-heal + write persist) and `av()` validates the colour against `/^#[0-9a-f]{6}$/i` with escaped initials — closing the NV3 stored-XSS avatar style-injection verdict red-first.

## Accomplishments

- **RED-first suite** `test/nv3-member-color.test.mjs`: 3 named regression tests committed RED (`test(193-01)`, verified `RED_EVIDENCE_OK` — 3 fail / 0 pass, each target test failing on its planned assertion), then 6 expansion pins (boundaries, absent-c preservation, non-admin heal, malformed shapes, client passthrough/escaping, source pin).
- **Server normaliser** (`server.js`): `MEMBER_COLOR_FALLBACK = '#6B7280'`, `isHexColor`, `normalizeMemberColors(members)` — rewrites ONLY a present invalid `c` (`'c' in m && !isHexColor(m.c)`), never injects `c` when absent, no `fail()` error code. Called in `normalizeDoc` (read heal, before `normalizeAssigneesData`), in `docFromClient` (write persist, AFTER the role gates + self-tz carve-out, before `normalizeProjects`), and belt-and-braces in `updateDoc` before serialization.
- **Client sink** (`src/ui/helpers.js`): `HEX_COLOR = /^#[0-9a-f]{6}$/i`; `av()` renders `style="--c:${c}"` with the validated-or-fallback colour and `${esc(ini)}`; `avStack()` byte-unchanged; no new i18n sites or literals (regex + hex literals are scanner-exempt).
- **Rule 1 fix**: null/primitive roster entries now pass through the `docFromClient` member map unchanged — previously `resolveTz(m.tz)` crashed the PUT with a 500 on a crafted `members: [null, ...]` roster.

## RED Evidence (recorded before the fix commit)

Command: `node --test --test-reporter=tap test/nv3-member-color.test.mjs` → **exit 1, 3 tests / 0 pass / 3 fail**, gate verdict **`RED_EVIDENCE_OK`** (target test failed on its planned assertion):

- `not ok 1 - NV3 server write: admin doc PUT with malicious member c stores a safe hex colour` — `AssertionError: stored member colour is normalised to 6-hex` (payload persisted raw)
- `not ok 2 - NV3 server read-heal: a pre-poisoned stored doc is healed on GET` — `AssertionError: read funnel heals the stored payload`
- `not ok 3 - NV3 client: av() never breaks out of style or injects markup` — actual output contained the raw breakout: `<span class="av " style="--c:red"><img src=x onerror=window.__xss=1>" ...`

## TDD Gate Compliance

| Plan | RED | GREEN | REFACTOR | Status |
|------|-----|-------|----------|--------|
| 193-01 | ✓ `test(193-01)` 6982081c (`RED_EVIDENCE_OK`) | ✓ `fix(193-01)` 0a5ccdc2 (plan-mandated `fix` scope, 191-01 precedent) | — none needed | Pass |

## Verification Results

- `node --test test/nv3-member-color.test.mjs test/i18n-ui-helpers.test.mjs test/i18n-shell.test.mjs test/client-surfaces.test.mjs test/self-visibility.test.mjs` → **72 tests / 72 pass / 0 fail**, exit 0 (deepEqual member fixtures and the doc-PUT role matrix unaffected).
- `npm run lint` → exit 0. `npm run format:check` → exit 0. `npm run build` (i18n scan + vite build, ROADMAP SC4 leg) → exit 0.
- Tracer feedback gate: re-ran the Task 1 `<verify>` chain end-to-end post-fix → exit 0 (`⚡ Tracer verified end-to-end — expanding`).

## Deviations from Plan

**1. [Rule 1 - Bug] docFromClient member map crashed on null/primitive roster entries**
- **Found during:** Task 2 (malformed-shapes pin — PUT with `members: [null, 'x', 7]` returned 500, server log `TypeError: Cannot read properties of null (reading 'tz')`).
- **Issue:** the doc-only member branch evaluated `resolveTz(m.tz)` unguarded, so a null entry crashed the write funnel (`m.tz` on null). Pre-existing crash surfaced by the plan-mandated test; the plan's done criteria require the request to complete without a 500.
- **Fix:** `if (!m || typeof m !== 'object') return m;` at the top of the map — malformed entries pass through unchanged (matching the NV3 malformed-shape truth); the existing `.filter(Boolean)` still drops falsy.
- **Files modified:** server.js (5 lines)
- **Verification:** malformed-shapes test passes; 72/72 suite run green.
- **Commit:** 3c6bf070 (`fix(193-01)`, separate from the plan-mandated `test(193-01)` commit to keep commit typing honest)

**Total deviations:** 1 auto-fixed (Rule 1). **Impact:** none on plan scope — the fix is 5 guard lines inside the funnel this plan already modifies; all other production changes match the plan verbatim. (Two test-fixture iteration bugs — duplicate `m_bound` roster entries, PUT response carrying no `id`, junk-member probe — were corrected before their commits and are not deviations.)

## Observations (recorded, not fixed — per plan output contract)

- **`test/settings-tz.test.mjs` 5-hex fixture:** the suite passes (13/13, exit 0), but its member fixture palette at `test/settings-tz.test.mjs:86` carries a 5-hex value `'#8B5F6'` among the palette hexes. Any future doc round-trip of that fixture through either funnel now rewrites that member `c` to `#6B7280`. Left untouched per plan instruction; flagging for the verifier.
- **Known pre-existing failure (out of scope):** `node --test test/release-identity.test.mjs` fails 1/2 (the CHANGELOG-link test broken by archive commit b6cfeef4 moving `.planning/v3.30-MILESTONE-AUDIT.md`; blocker already logged in STATE.md since 191-01). Not a Phase 193 regression.

## Out-of-scope discovery (follow-up observation, untouched)

Adjacent raw team-colour sinks in `src/pages/members.js` (`tm.c` interpolated raw) and the non-admin avatar-colour picker write semantics remain as flagged by the research — explicitly out of NV3's fingerprint and untouched.

## Commits

| Commit | Type | Message |
|--------|------|---------|
| 6982081c | test | add red-first NV3 member colour tests (RED, RED_EVIDENCE_OK) |
| 0a5ccdc2 | fix | normalise member colours at both doc funnels and harden av() (NV3) — GREEN |
| 3c6bf070 | fix | pass null/primitive roster entries through the docFromClient member map (Rule 1) |
| f35424a6 | test | pin NV3 boundaries, absent-c preservation, and non-admin heal |

Measured: `git rev-list --count c0ba8290..HEAD` = 4 · plan head before `c0ba82902ba0546baecb4c43b843dd29902403f5` → after `f35424a60b3dc16ad825f1aed7867e8e38460349`.

## Known Stubs

None — no placeholder, mock, or unwired data path was introduced.

## Authentication Gates

None.

## Self-Check: PASSED

- Files exist: `test/nv3-member-color.test.mjs`, `src/ui/helpers.js` (modified), SUMMARY on disk.
- Commits verified in history: 6982081c, 0a5ccdc2, 3c6bf070, f35424a6, f4e0c378.
- All 9 acceptance criteria re-run green (72/72 targeted tests, lint 0, format:check 0, build 0).
- Broken-windows ledger: 1 deviation row appended (`.planning/WINDOWS.md`).
