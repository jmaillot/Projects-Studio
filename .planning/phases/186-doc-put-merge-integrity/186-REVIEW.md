---
phase: 186-doc-put-merge-integrity
reviewed: 2026-12-15T16:22:59Z
depth: standard
files_reviewed: 15
files_reviewed_list:
  - docs/wiki/en/members-roles.md
  - docs/wiki/en/notifications-inbox.md
  - docs/wiki/fr/members-roles.md
  - docs/wiki/fr/notifications-inbox.md
  - server.js
  - src/locales/de.json
  - src/locales/en.json
  - src/locales/es.json
  - src/locales/fr.json
  - src/locales/nl.json
  - test/digest.test.mjs
  - test/doc-put-merge-integrity.test.mjs
  - test/email-outbox.test.mjs
  - test/notif-i18n.test.mjs
  - test/push-server.test.mjs
findings:
  critical: 2
  warning: 6
  info: 0
  total: 8
gap_closure_186_05:
  reviewed: 2026-12-15T18:30:00Z
  depth: standard
  files_reviewed: 2
  files_reviewed_list:
    - server.js
    - test/doc-put-merge-integrity.test.mjs
  findings:
    critical: 0
    warning: 1
    info: 1
    total: 2
  status: issues_found
status: issues_found
---

# Phase 186: Code Review Report

**Reviewed:** 2026-12-15T16:22:59Z
**Depth:** standard
**Files Reviewed:** 15
**Status:** issues_found

## Summary

The phase's four fixes land in the right places and are well covered by red-first cells: MED-04 coerces new notification `by` and pins existing rows before the fan-out diff; LOW-01 adds an admin-rank pin/delete for `allowInviteGuests`; LOW-02 adds a transition-scoped guest-scope pass; LOW-03 tags new uploads with a workspace tag and enforces it at merge/serve/unlink. The five locale files and the EN/FR wiki edits are internally consistent.

Two data-loss / authorization-invariant defects remain in the LOW-02 restore path (it resurrects the project row but not its subtree, and reusing a precomputed scope map plus the full stored row can re-enroll another guest into a second project). MED-04's blanket pin also discards the client's legitimate in-place unread refresh and accepts `read` toggles from non-recipients; the operator synthetic membership (`member_id: null`) produces `by: null` rows. The LOW-03 legacy allowance is a documented but still live cross-workspace exposure for pre-upgrade uploads, and the new `refused[]` codes (`fileNotOwned`, guest-scope) have no client consumer while `err.fileNotOwned` was added. Details and fixes below.

## Critical Issues

### CR-01: LOW-02 project restore silently deletes the restored project's tasks, comments, files and activity (data loss)

**Severity:** BLOCKER
**File:** `server.js:2453-2467` (also `server.js:2491-2495`, `server.js:2757-2763`)
**Issue:** When a PUT removes a guest-only project, `restoreGuest02` re-inserts the stored project row (`storedRow`) and `projOrder`, and returns a scoped `inviteGuestProjectRequired` refusal. It does not restore the project's contents. A real client deleting a project also deletes its tasks and files in the same PUT (`src/actions/actions.js:1939-1947`), and a crafted PUT can omit them directly. After the LOW-02 pass:

- The 143 time seam (`server.js` ~2723-2747) sees the stored tasks as absent from `nextData.tasks`. For a below-admin actor it holds only time-bearing tasks; for an admin it records `removedTimeOn` audit entries and lets the entries be erased.
- `mergeList` for tasks/comments/files/activity (`server.js:2758-2784`) drops every stored row absent from incoming unless it is reserved (hidden/perm-denied). The restored project id is not reserved, so all its time-less tasks, their comments, files and project activity are permanently dropped.

The response still reports `inviteGuestProjectRequired` for that project ("guest keeps its project" in `Red-LOW-02d`), so the actor believes the deletion was refused while the entire subtree was destroyed — and an admin's deletion even produces time-removal audit rows for a project that remains in the doc. `Red-LOW-02d` (`test/doc-put-merge-integrity.test.mjs:485`) only checks the project row and guest membership, so the test suite does not catch this.

**Fix:** Restore the project subtree together with the project row, before the time seam and the task/comment/file/activity `mergeList` calls. In `restoreGuest02`, when re-inserting `storedRow`, also re-append the stored rows belonging to `pid` (tasks with `project === pid`, their comments, files with `project === pid`, activity with `project === pid`) to the corresponding `nextData.*` arrays (cloned, deduped by `mergeList`), and make sure the 143 time seam does not emit removal audit rows for rows restored this way. Example shape:

```js
const restoreGuest02 = (mid, pid) => {
  const row = (nextData.projects || []).find(p => p?.id === pid);
  if (row) { /* re-add mid to row.members */ return true; }
  const storedRow = (storedData.projects || []).find(p => p?.id === pid);
  if (!storedRow) return false;
  nextData.projects = [...(nextData.projects || []), structuredClone(storedRow)];
  const taskIds = new Set((storedData.tasks || []).filter(t => t?.project === pid).map(t => t.id));
  nextData.tasks = [...(nextData.tasks || []), ...(storedData.tasks || []).filter(t => taskIds.has(t?.id)).map(t => structuredClone(t))];
  nextData.comments = [...(nextData.comments || []), ...(storedData.comments || []).filter(c => taskIds.has(c?.task)).map(c => structuredClone(c))];
  nextData.files = [...(nextData.files || []), ...(storedData.files || []).filter(f => f?.project === pid).map(f => structuredClone(f))];
  nextData.activity = [...(nextData.activity || []), ...(storedData.activity || []).filter(a => a?.project === pid).map(a => structuredClone(a))];
  nextData.projOrder = mergeIds(storedData.projOrder, [...(nextData.projOrder || []), pid], hiddenProjects);
  return true;
};
```

Extend `Red-LOW-02d` with a project carrying a task, a comment, a file and a time entry, and assert the full subtree survives both a member and an owner deletion PUT (and that the owner time audit is not emitted for the restored row).

### CR-02: LOW-02 uses a precomputed scope map and restores the full stored row, letting a guest end up in two projects

**Severity:** BLOCKER
**File:** `server.js:2440-2441`, `server.js:2453-2466`, `server.js:2468-2472`
**Issue:** `nextScopes02` is computed once before the viewer loop, and `restoreGuest02` re-inserts `storedRow` with its entire `members` array. Consider a project `pX` shared by two guests `G1` and `G2` (stored members `[..., G1, G2]`) and another project `q`. A PUT deletes `pX` and adds `G2` to `q`:

- For `G2`: stored scope `{pX}` → `nextScopes02` `{q}` (size 1) → `validateGuestInviteShape('viewer', ['q'])` returns `null` → accepted.
- For `G1`: stored scope `{pX}` → `nextScopes02` `{}` → `inviteGuestProjectRequired` → `restoreGuest02(G1, pX)` re-inserts the stored `pX` row including `G2` in `members`.

Result: `G2` ends the accepted PUT scoped to both `pX` and `q` — the exact "widen a guest to a second project" invariant LOW-02 is meant to enforce. The opposite iteration order also produces it because the loop reads the stale `nextScopes02` even after `restoreGuest02` mutated `nextData.projects`. `Red-LOW-02e`/`02f` only exercise one guest per workspace and miss the interaction.

A secondary defect in the same code: `restoreGuest02` inserts `storedRow` by reference (`server.js:2462`), and `mergeList` also inserts stored hidden rows by reference; mutating `row.members` at `server.js:2456-2457` can therefore mutate `storedData`/`storedDoc` in place.

**Fix:** (a) Recompute the current scope from `nextData.projects` inside the loop (or run the whole viewer pass to a fixed point after restores), so restoring `pX` for `G1` is observed when `G2` is validated; (b) clone rows before mutating or re-inserting (`structuredClone(storedRow)`, clone `row.members`); (c) if a restored row re-adds a guest whose scope differs from the pre-PUT scope, re-run `validateGuestInviteShape` on their effective post-restore scope and strip the non-original project via the existing single-refusal branch. Add a regression cell with two guests sharing one project, deleting that project and adding one guest to another project in the same PUT, asserting neither guest finishes with two projects.

## Warnings

### WR-01: MED-04 pin discards the client's legitimate in-place unread notification refresh

**Severity:** WARNING
**File:** `server.js:2808`
**Issue:** Existing rows are collapsed to `{ ...prev, read }`, so every field except `read` is reverted to the stored row. The client's post-61 UAT refresh behavior (`src/core/store.js:546-555`, owner ruling 2026-11-14) deliberately updates `existing.snippet` and `existing.at` in place on the same unread row id; the server now silently discards those edits and returns the old snippet/timestamp on the next sync. In the UI, an inbox row shows the first event's snippet and sort timestamp forever instead of the latest activity — a functional regression of an explicit feature.

**Fix:** Adopt a server-validated refresh from the row's own author rather than pinning everything: when `prev.by === memberId` and `n.to === prev.to && n.type === prev.type && n.task === prev.task`, allow `snippet` (string) and `at` (finite number) to be adopted while keeping `from` attribution, recipient, type and task pinned; keep all other rows fully pinned. If the product decision is instead "never refresh", the client refresh path (`store.js:553-554`) and the wiki paragraph (`docs/wiki/en/notifications-inbox.md:52-54`) must be changed together and the stale-snippet behavior accepted. Add a cell asserting the chosen contract.

### WR-02: MED-04 lets any doc writer toggle the `read` flag on another member's notification

**Severity:** WARNING
**File:** `server.js:2808`
**Issue:** The pin branch accepts `read` from the incoming row for every actor, with no check that the row is addressed to the authenticated member (`prev.to === memberId`). Any member who can write the document can mark every other member's notifications as read (or unread), suppressing their unread badges and burst grouping. `MCP mark_notification_read` already restricts this to self-scope (`mcp.js:2588`); the doc-PUT channel does not.

**Fix:** Only accept the toggle for the recipient:

```js
if (prev) {
  const read = prev.to === memberId && typeof n.read === 'boolean' ? n.read : prev.read === true;
  return { ...prev, read };
}
```

Add a cell where `bob` PUTs a `read: true` edit on a row addressed to the owner and asserts the stored `read` stays unchanged.

### WR-03: MED-04 publishes `by: null` notifications for the operator's synthetic membership

**Severity:** WARNING
**File:** `server.js:2810` (context `server.js:7568-7585`, `server.js:3156`, `server.js:3285`)
**Issue:** `requireWorkspace` synthesizes an instance-admin super-access membership with `member_id: null` (`server.js:7580-7585`). `mergeClientDoc` coerces new rows' `by` to `memberId` (`null`), so operator-authored notifications are stored with `by: null`. The email and push fan-out then render the anonymous fallback `'Un membre'` (`server.js:3156`, `server.js:3285` — also a hardcoded French literal in the English path), and the `n.by === n.to` self-skip can never match. `mcp.js:2630` explicitly refuses to send notifications when the API key has no member identity, so the two write paths behave inconsistently.

**Fix:** Treat an identity-less actor like MCP does: drop new notification rows (or refuse them via the scoped `refused[]` channel) when `!memberId`, e.g. `if (!memberId) return null;` immediately before the `memberId` coercion, or pass the actor's display name through `membership`/the actor row and resolve `by` from it in both fan-out consumers. Also fix the stale comment at `server.js:2781` that claims MCP doc writes flow through `docFromClient`/`mergeClientDoc` — `mcp.js writeDoc` writes the doc directly with its own validation.

### WR-04: LOW-03 legacy allowance leaves pre-upgrade uploads cross-workspace readable and unlinkable

**Severity:** WARNING
**File:** `server.js:1317-1322` (applied at `server.js:2335`, `server.js:13919`, `server.js:16086`)
**Issue:** `uploadOwnedBy` returns `true` for every id that does not match `UPLOAD_ID_RE`, so bare-UUID (pre-phase) uploads carry no workspace binding. Workspace B's owner can still put a known/leaked legacy id from workspace A into B's `data.files`, read A's bytes through `/w/own-b/file/:id`, and unlink A's binary by removing the record. The 186-03 summary acknowledges this as residual T-186-12, but it is still a live cross-workspace confidentiality and integrity exposure for every pre-existing attachment, and the wiki docs do not mention the exception.

**Fix:** Track and close the residual: run a one-shot migration that remaps legacy `data.files[].id` entries to the tagged format (rename the on-disk file in `FILES_DIR` to match), then change `if (!m) return true;` to `return false;` so unrecognized ids fail closed. Until the migration runs, log/flag legacy ids encountered in a workspace that is not the uploader, and document the legacy exception in the members-roles/wiki file-access notes.

### WR-05: Wiki docs overstate the guest-scope invariant relative to the transition-scoped implementation

**Severity:** WARNING
**File:** `docs/wiki/en/members-roles.md:41-43` (FR mirror `docs/wiki/fr/members-roles.md:43-45`)
**Issue:** The new text says a guest "is always scoped to exactly one project, enforced on every write path including document sync" and that a document sync "can neither widen a guest's scope to a second project nor leave it without one — the server refuses the change and keeps the stored scope." The implementation is transition-scoped (`server.js:2468-2472`): stored legacy multi-project or zero-project guests are deliberately skipped when their scope set is unchanged, so the absolute "always" claim is false for existing data; and per CR-01 the server currently keeps the project row but drops its tasks/comments/files/activity, so "keeps the stored scope" understates the side effects.

**Fix:** Reword to match the contract: "When a document sync changes a guest's project membership, the server enforces exactly one project and refuses the change; legacy multi-project guest states already stored are not retroactively rewritten." Once CR-01 is fixed, re-check the "keeps the stored scope" sentence and mirror the updated wording in the FR page.

### WR-06: New doc-PUT refusal codes have no client consumer and `err.fileNotOwned` is unreferenced

**Severity:** WARNING
**File:** `server.js:2338` (also `src/locales/en.json:1864`, `server.js:2447`)
**Issue:** `fileNotOwned` and the guest-scope codes are emitted only as 200 `refused[]` entries, but the client sync path ignores `refused` for ordinary document pushes (`src/core/store.js:193-214`; only `commitTimeEntry` and the project-create action at `src/actions/actions.js:1864-1870` read it). A workspace PUT carrying a foreign file record or a guest-scope violation succeeds with 200, the client keeps the rejected local change, and no error toast is shown; the five locale files add `err.fileNotOwned`, but no code path resolves it (`tErr` is only fed 4xx `res.data.code`). Also `docFromClient`'s refusal log (`server.js:5691`) prints `project "${r.project || '-'}"`, so `fileNotOwned` logs show `project "-"` and lose the file id.

**Fix:** Consume `res.data.refused` in the client sync/push path (revert or re-hydrate on `fileNotOwned`/`inviteGuestProject*` and toast `tErr(r.code)`, which makes the new locale key live), or return a non-200 for these cases if the sync channel cannot surface them. Include `r.file || r.project || '-'` in the `docFromClient` refusal log.

---

_Reviewed: 2026-12-15T16:22:59Z_
_Reviewer: the agent (gsd-code-reviewer)_
_Depth: standard_

---

## Gap Closure Review (186-05)

**Reviewed:** 2026-12-15T18:30:00Z
**Depth:** standard
**Files Reviewed:** 2 (`server.js` LOW-02 block ~2408–2563; `test/doc-put-merge-integrity.test.mjs` `Red-LOW-02d` extension + `Red-LOW-02g`)
**Commits:** `a2c6656e` (red-first cells), `48d741fc` (fix)
**Status:** issues_found
**Verdict:** The two fixes are correct and close CR-01 / CR-02; two test-coverage gaps remain (one warning, one info).

### Summary

- **Prior findings resolved:** CR-01 (refused guest-only project deletion dropped the project subtree) and CR-02 (two-guest shared-project scope bypass) are fixed as specified. Verified against the live tree and by re-running `node --test test/doc-put-merge-integrity.test.mjs` (20/20 pass) and `test/invite-hierarchy.test.mjs test/perm.test.mjs test/visibility-team.test.mjs` (37/37 pass).
- **Fixed-point loop (server.js:2517–2562):** no precomputed `nextScopes02` survives; each viewer's `after` is recomputed from live `nextData.projects` per visit, the transition-scoped skip and `validateGuestInviteShape('viewer', …)` are preserved, refusals stay deduped per `code:project`, and the outer bound (`pass <= viewerIds02.size + 1`) is sufficient: every mutation either strips a non-`before` membership or restores a `before`/stored membership (restored stored rows only re-add memberships that are in every affected viewer's stored scope), so the pass converges monotonically and cannot oscillate. Order-independence for the two-guest scenario holds in both iteration orders.
- **Clone/no storedData mutation:** strip and existing-row restore clone the row + `members` and index-replace (`nextData.projects[idx] = clone`); deleted-row restore `structuredClone`s the stored project row and every subtree row via `appendMissingSubtree02` (new array, id-deduped against the current incoming rows); `nextData.projects` is itself a fresh array from `JSON.parse(JSON.stringify(...))` + `mergeList`, so no `storedData`/`storedDoc` reference is mutated in place.
- **Subtree restore completeness (server.js:2476–2507):** tasks `project === pid`, comments of those stored task ids, files `project === pid`, activity `project === pid` — matching the client's `A.delProject` shape (`tasks`/`comments`/`files`, `project`/`projOrder`) and the plan's CR-01 contract; no resurrection outside the restored project's subtree, and rows the client moved out in the same PUT are skipped by id (`appendMissingSubtree02` `have` set). Restore runs before the Phase 143 project hold and time seam, so restored tasks are seen as present (no `removedTimeOn`, no `timeEntryProjectArchived` hold) with the seam untouched.
- **Red-first evidence:** `/tmp/opencode/p186-05-t1-red.log` shows `Red-LOW-02g` failing on the missing `inviteGuestProjectSingle q` refusal and `Red-LOW-02d` failing on the dropped `aR` activity row — genuine pre-fix failures for the two gap mechanisms; all other cells stay ok.

### Warnings

#### WR-07: Extended `Red-LOW-02d` plain-member PUT is vacuous for task/comment/file survival and the no-`timeEntryProjectArchived` assertion

**Severity:** WARNING
**File:** `test/doc-put-merge-integrity.test.mjs:564-604` (fixture `pR` at `:514-526`; relevant gate `server.js:2269-2277`, `server.js:2795`)
**Issue:** The plain-member deletion PUT uses `bob` (`m_bobR`), who is neither `lead` nor on `pR.members` and has no `perms` entry, so `projectPermFor` returns `Can view` (< `Can edit`). The below-manager gate therefore puts `tR`, `cR` and `fR` into `permDeniedTasks` / `permDeniedComments` / `permDeniedFiles` before the LOW-02 restore, and the 143 deletion scan skips `tR` at `server.js:2795` (`permDeniedTasks.has`). As the pre-fix transcript confirms (`error: 'member PUT: restored activity row survives'`), every plain-member assertion except the `aR` activity check passes on the pre-fix tree: `tR`/`eR`/`cR`/`fR` survive via the perm-denied reserved sets and no `timeEntryProjectArchived` is emitted even without the fix. The plan truth "a plain-member refusal emits no `timeEntryProjectArchived` refusal for the restored task" is thus not pinned by any cell: a below-manager actor who can actually edit the guest-only project (where pre-fix the seam WOULD hold `tR` with `timeEntryProjectArchived` and drop `cR`/`fR`/`aR`) is untested. The owner PUT only covers the admin (`removedTimeOn`) path.

**Fix:** Grant the plain member edit rights on `pR` without adding him to `members` (keeps `pR` guest-only) — e.g. `perms: { m_bobR: 'Can edit' }` in the `pR` seed row at `:523` — and re-capture the red transcript so the member PUT fails pre-fix on `timeEntryProjectArchived` / missing `cR`/`fR`/`aR`, then confirm green post-fix:
```js
{ id: 'pR', key: 'pR', name: 'PR', private: false, members: [restore.memberId, 'm_guestR'], lead: restore.memberId, teams: [], status: 'active', perms: { m_bobR: 'Can edit' } }
```

### Info

#### IN-01: `Red-LOW-02g` pins only one viewer iteration order

**Severity:** INFO
**File:** `test/doc-put-merge-integrity.test.mjs:749-801`
**Issue:** Viewers are added in the order `m_g1` then `m_g2`, so the fixed-point loop always visits `m_g1` first (the restoring guest before the re-enrolled one). The plan's ordering claim ("regardless of viewer iteration order") is reasoned, not exercised: the reverse order (`m_g2` inserted first, or a fixture where the over-scoped guest is visited before the restoring guest) is untested, and a future refactor could regress order-independence without turning this cell red.
**Fix:** Add a second workspace/fixture with memberships inserted in the reverse order (`m_g2` before `m_g1`), or parametrize the cell over both insertion orders, asserting the same refusal set and single-project scopes.

---

_Gap closure reviewed: 2026-12-15T18:30:00Z_
_Reviewer: the agent (gsd-code-reviewer)_
_Depth: standard_
