---
phase: 193-client-oidc-surfaces
reviewed: 2026-12-18T19:00:00Z
depth: standard
files_reviewed: 4
files_reviewed_list:
  - server.js
  - src/core/store.js
  - src/ui/helpers.js
  - test/nv3-member-color.test.mjs
findings:
  critical: 1
  warning: 2
  info: 2
  total: 5
status: issues_found
---

# Phase 193: Code Review Report (gap-closure re-review, plan 193-04)

**Reviewed:** 2026-12-18T19:00:00Z
**Depth:** standard
**Files Reviewed:** 4
**Status:** issues_found

## Summary

Incremental re-review of the delta since `ac68b230` (plan 193-04: guarded `mem()`/`av()`, hardened `docFromClient` write roster, new NV3 malformed-roster tests). The prior review's WR-03 (`av()` throwing on missing/non-string `name`) is **confirmed fixed** — `av()` coerces the name to a string, filters empty initials, and escapes the coerced name in both `data-tip` and `aria-label`; `mem()` now survives non-array rosters and null/primitive entries. The prior WR-02 is **only partially fixed**: an *array* stored roster containing `null`/primitives no longer 500s the next admin PUT and junk entries are dropped on write, **but a non-array `members` value (stored or incoming) still 500s the admin PUT** in `mergeClientDoc` before `docFromClient`'s new guard ever runs — directly contradicting plan truth #3, which claims a non-array stored roster returns 200 and is not covered by the new tests. Two additional edge/robustness defects remain in the client helpers touched by this plan, and the read pass-through test now locks in serving malformed rosters to clients where `me()`/`fmtComment()`/`notifyMembers()` still throw on them (the plan declares `me()`/`pageMembers()` out of scope, but the crash is real and in two of the four reviewed files). Prior WR-01 (OIDC docs wording) remains deferred per `193-REVIEW-DISPOSITION.md` and was not re-examined here.

Test run performed: `node --test test/nv3-member-color.test.mjs test/i18n-ui-helpers.test.mjs test/i18n-shell.test.mjs` → 49 tests / 49 pass / 0 fail. Live probe of the admin PUT with stored `"not-an-array"` members and with incoming `"not-an-array"` members both returned HTTP 500 (`TypeError: (storedData.members || []).map is not a function`).

## Narrative Findings (AI reviewer)

## Critical Issues

### CR-01: Non-array `members` (stored or incoming) still 500s the admin doc PUT in `mergeClientDoc`, before the new `docFromClient` guard

**Severity:** BLOCKER (critical)
**File:** `server.js:2941` (and `server.js:2508`); guard at `server.js:6057` is too late; test gap at `test/nv3-member-color.test.mjs:367-412`

**Issue:** Plan 193-04 truth #3 states: "a directly stored roster containing `null`/primitive entries **or a non-array `members` value** no longer 500s the next admin doc PUT (returns 200)". That claim is false for the non-array case. `docFromClient` calls `mergeClientDoc(...)` at `server.js:6032` *before* its new `storedMembers` guard at `:6057`. Inside `mergeClientDoc`, two sites dereference the roster before any array guard:

- `server.js:2941`:
  ```js
  [...(storedData.members || []).map(m => m?.id), ...dbMemberIds, ...((isWorkspaceManager ? nextData.members : []) || []).map(m => m?.id)].filter(Boolean),
  ```
  When the stored doc has `data.members = 'not-an-array'` (the exact shape seeded by the new read test at `test/nv3-member-color.test.mjs:428-436`) **or** when an admin PUT sends `doc.data.members = 'not-an-array'` (or any non-array object/number), `(storedData.members || []).map` / `nextData.members.map` throws `TypeError: ... .map is not a function` → generic HTTP 500. Confirmed live: both PUTs return `500 {"error":"Internal server error"}` with `ERROR TypeError: (storedData.members || []).map is not a function`. The new guards in `docFromClient` (`:6057`, `:6070-6074`) never execute because the throw happens earlier in the same request.
- `server.js:2508`:
  ```js
  for (const m of stored?.data?.members || []) {
  ```
  For a non-iterable non-array stored value (e.g. `data.members = {}` or `7` — both valid stored JSON), `for..of` throws `TypeError: ... is not iterable` → 500. (A string happens to be iterable, hence line 2941 is what fails for the string shape.)

Additionally, the new `NV3 malformed write` test (`test/nv3-member-color.test.mjs:367-412`) only seeds an *array* roster `[null, 'x', 7, {...}]` and an array incoming payload; it never exercises the stored non-array or incoming non-array cell that truth #3 explicitly requires, so the gap shipped green. This is an availability/DoS defect as well: a backup/restore or migration carrying a malformed roster permanently blocks every admin doc save (and every below-admin PUT too, since line 2941 runs for all roles), with no self-heal path.

**Fix:**
1. Guard both `mergeClientDoc` sites (in `server.js`):
   ```js
   // :2508
   for (const m of Array.isArray(stored?.data?.members) ? stored.data.members : []) {
   ```
   ```js
   // :2941
   const memberIds = new Set(
     [
       ...(Array.isArray(storedData.members) ? storedData.members : []).map(m => m?.id),
       ...dbMemberIds,
       ...(isWorkspaceManager && Array.isArray(nextData.members) ? nextData.members : []).map(m => m?.id),
     ].filter(Boolean),
   );
   ```
   Audit the remaining `stored?.data?.members || []` uses in `mergeClientDoc` (`:2219`, `:2220`, `:2705` are already `Array.isArray`-guarded; `:2508` and `:2941` are not).
2. Extend `test/nv3-member-color.test.mjs:367-412` with the missing truth #3 cells: (a) seed stored `d.data.members = 'not-an-array'`, GET, PUT an object-array roster back → assert `200` and persisted roster is an array of objects; (b) clean stored doc, PUT with `doc.data.members = 'not-an-array'` → assert `200` and persisted roster is an array of objects. Also add a stored `d.data.members = {}` seed cell for the `:2508` iterable path.

## Warnings

### WR-01: `me()`, `fmtComment()` and `notifyMembers()` still throw on the malformed rosters the read funnel now explicitly serves unchanged

**Severity:** WARNING
**File:** `src/core/store.js:495` (`me()`), `src/core/store.js:549` (`notifyMembers()`), `src/ui/helpers.js:105-106` (`fmtComment()`); locked in by `test/nv3-member-color.test.mjs:414-451`

**Issue:** Plan 193-04 deliberately makes the read funnel pass malformed rosters through unchanged and adds a test asserting that `GET` returns `[null, 'x', 7]` and `'not-an-array'` verbatim (`test/nv3-member-color.test.mjs:414-451`). The plan declares `me()`/`pageMembers()` out of scope, but the consequence is that *any* malformed stored roster is now guaranteed to reach the client and still crash the rest of the client surface — including two functions in the reviewed files:
- `src/core/store.js:495`: `export const me = () => D().members.find(m => m.id === D().me);` — throws `TypeError: ...find is not a function` for a non-array roster and `Cannot read properties of null (reading 'id')` for a `null` entry. `me()` is called by `isMemberAdmin()`, `canManageProject()`, `canSee()`, `validateTimeFields()`, so a malformed roster breaks rendering across the app even though `av()` now tolerates it.
- `src/core/store.js:549`: `if (!d.members.some(m => m.id === to)) continue;` — same two crashes.
- `src/ui/helpers.js:105-106`: `D().members.forEach(m => { h = h.split('@' + esc(m.name))... })` — throws on a non-array (`forEach is not a function`) and on a `null`/primitive entry (`m.name` on null / `esc` on a primitive).

The version of `mem()` fixed in this plan is a sibling of `me()` in the same file with the same unguarded pattern; leaving `me()` broken means the NV3 malformed-roster tolerance claim holds only for the avatar helper, not for the read surfaces the phase's own test locks into place. (The plan's prohibition on touching `src/pages/members.js` does not apply to `src/core/store.js` or `src/ui/helpers.js`.)

**Fix:** Apply the same guard as `mem()` to `me()` and reuse `mem(D().me)`:
```js
export const me = () => mem(D()?.me);
```
Guard `notifyMembers` with `Array.isArray(d.members)` and an object check (`if (!Array.isArray(d.members) || !d.members.some(m => m && typeof m === 'object' && m.id === to)) continue;`), and guard `fmtComment` with `(Array.isArray(D()?.members) ? D().members : []).forEach(m => { if (!m || typeof m !== 'object') return; ... })` (or reuse `mem`/a filtered roster helper). If `me()` is intentionally left out of this gap-closure plan, record it as an explicit follow-up defect rather than only as a `pageMembers` observation — it is reachable outside that page.

### WR-02: `mem(undefined)` matches id-less roster entries (`undefined === undefined`), so `av(undefined)` renders a bogus member instead of the empty avatar

**Severity:** WARNING
**File:** `src/core/store.js:498-499`; exercise path `src/ui/helpers.js:15`

**Issue:** The new guard is `members.find(m => m && typeof m === 'object' && m.id === id)`. When `id` is `undefined` — the exact argument produced by `m?.id` for a malformed roster entry (`test/nv3-member-color.test.mjs:328` and plan truth #1) — any object entry without an `id` property (e.g. a doc-only member `{ name: 'Doc', c: '#ABCDEF' }` persisted by `docFromClient` at `server.js:6080`, which does not require an `id`) satisfies `m.id === undefined`. So `mem(undefined)` returns that entry rather than `undefined`, and `av(undefined)` renders that member's avatar (with its name/colour) instead of the existing `class="av empty"` markup. The new test only exercises `mem(undefined)` against `[null, 'x', 7]` (no objects), so it misses this. The same `undefined === undefined` match occurs for array entries (`typeof [] === 'object'`, `[].id === undefined`).

**Fix:** Require a defined id and reject arrays in the matcher:
```js
export const mem = id => {
  if (id === undefined || id === null) return undefined;
  const members = D()?.members;
  if (!Array.isArray(members)) return undefined;
  return members.find(m => m && typeof m === 'object' && !Array.isArray(m) && m.id === id);
};
```
Add a test cell: `store.S.data = { members: [{ name: 'No Id', c: '#ABCDEF' }] }; assert.equal(mem(undefined), undefined); assert.ok(av(undefined).includes('class="av empty'));`

## Info

### IN-01: Object filters in `mem()` and `docFromClient` admit arrays as roster entries

**Severity:** INFO
**File:** `src/core/store.js:499`; `server.js:6057`, `server.js:6074`

**Issue:** `typeof [] === 'object'` passes every new `m && typeof m === 'object'` filter. An incoming roster entry `[1, 2]` is kept and spread by `docFromClient` (`{ ...m, tz: ... }` at `server.js:6080`) into a persisted object `{ "0": 1, "1": 2, tz: ... }`, and an array entry is considered a member by `mem()`. This pre-dates the change (the removed early return had the same `typeof m !== 'object'` test), but the new comments claim "non-object roster entries are dropped on write" / "persisted roster never carries null/primitive entries"; arrays are neither dropped nor valid members.
**Fix:** Use `m && typeof m === 'object' && !Array.isArray(m)` in `mem()` and at both `docFromClient` filter sites (`:6057`, `:6074`).

### IN-02: `mem()` source pin slices up to the first `};`, which can silently truncate

**Severity:** INFO
**File:** `test/nv3-member-color.test.mjs:476-478`

**Issue:** `const memSlice = storeSrc.slice(memStart, storeSrc.indexOf('};', memStart) + 2);` assumes no `};` appears inside the `mem` declaration. If `mem` grows an inner block statement ending in `};` (or if `indexOf` returns `-1`, giving an end offset of `1`), the slice silently shrinks and the pin either fails cryptically or passes while covering only a prefix. This weakens the regression guard for the exact guard the plan is locking.
**Fix:** Slice to the end of the statement based on the closing brace at column 0 (`storeSrc.indexOf('\n};', memStart) + 3`) or extract the arrow function by matching the `export const mem = id => { ... };` block; assert the slice end is greater than `memStart` before asserting on its contents.

---

_Reviewed: 2026-12-18T19:00:00Z_
_Reviewer: the agent (gsd-code-reviewer)_
_Depth: standard_
