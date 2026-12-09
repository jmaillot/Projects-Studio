---
phase: 167
plan: 03
subsystem: testing / test-helpers-dedupe
tags: [fake-smtp, mn-04, dedupe, flake-source, qual-01, smtp-peer, test-helper]
requires:
  - Canonical fakeSmtp semantics in test/notif-email-link.test.mjs:170-211 (the kept-in-place copy)
  - 166 review carry-list MN-04 (unhandled socket 'error' flake source)
  - npm run lint exit 0 (167-01) and repo-wide format:check exit 0 (167-02) as standing post-batch states
provides:
  - test/helpers/fake-smtp.mjs — one dependency-free SMTP peer (node:net only) with the canonical `{payloads, listen, port, close}` shape and a socket 'error' handler (MN-04 closed)
  - Nine email suites repointed: five import directly, four adapt at the call site via a live LF-normalised `messages` getter — zero local `function fakeSmtp` copies remain
  - All nine suites green unchanged (145/145, 0 skipped) before the 167-10 seal
affects:
  - 167-10 (the nine suites are part of the ordinary gate total the seal measures)
  - 167-14 (MN-04 ledger row cites this plan)
tech-stack:
  added: []
  patterns:
    - "Shared-helper dedupe: canonical semantics live in one helper; shape-different consumers adapt AT THE CALL SITE (live-view getter), never by forking the helper or adding compatibility branches inside it"
    - "MN-04 fix shape: `socket.on('error', () => {})` on the test SMTP peer so a client reset mid-teardown can never surface as an unhandled 'error' event"
key-files:
  created:
    - test/helpers/fake-smtp.mjs
  modified:
    - test/notif-prefs.test.mjs
    - test/email-outbox.test.mjs
    - test/tfa-security-email.test.mjs
    - test/digest.test.mjs
    - test/subject-encode.test.mjs
    - test/scope.test.mjs
    - test/due-reminders.test.mjs
    - test/notif-email-link.test.mjs
    - test/notif-i18n.test.mjs
key-decisions:
  - "Family B shape ({srv, port, messages}) kept via a call-site async adapter with a `get messages()` live view over the shared sink — LF-normalised payloads keep the existing textPart split('\\n') decoding byte-compatible with zero assertion edits"
  - "The helper exports exactly one symbol (fakeSmtp) and imports only node:net — no compatibility branches inside the shared copy"
patterns-established:
  - "Test peer dedupe: grep-first census (`grep -rn 'function fakeSmtp' test/`), canonical copy chosen from the file the plan names, then per-family repoint with suites green unchanged as the only acceptance signal"
requirements-completed: [QUAL-01]
commits: 2
plan_head_before: 835aa091136601f1db1ee0d603d4068a2acaf0d8
plan_head_after: 455c4261199effd621aeef1fbc9ee3d81d947775
estimate:
  tokens: 26400
  tasks: 2
actuals:
  tokens: 5200
  tasks: 2
  commits: 2
coverage:
  - deliverable: "One shared fakeSmtp helper (test/helpers/fake-smtp.mjs) with canonical semantics plus the MN-04 socket error handler"
    verification:
      - kind: command
        ref: "node --check test/helpers/fake-smtp.mjs && grep -q \"on('error'\" … && node -e import-check → FAKE_SMTP_HELPER_OK"
        status: pass
    human_judgment: false
  - deliverable: "All nine email suites import the shared helper; zero local function fakeSmtp copies remain"
    verification:
      - kind: command
        ref: "! grep -rn 'function fakeSmtp' test/ (outside helper) + test $(grep -l 'helpers/fake-smtp.mjs' test/*.test.mjs | wc -l) -eq 9 → CHECK1_OK/CHECK3_OK/NINE_IMPORTERS"
        status: pass
    human_judgment: false
  - deliverable: "Nine suites pass unchanged with the shared peer (SMTP peer semantics identical to the canonical copy)"
    verification:
      - kind: unit
        ref: "node --test <the nine suites> → 145 tests / 145 pass / 0 fail / 0 skipped, exit 0"
        status: pass
    human_judgment: false
  - deliverable: "Repoint is assertion-neutral and scope-exact (no assertion edited; 167-02-owned files untouched)"
    human_judgment: true
    rationale: "Verified by line-by-line diff review of 455c4261 (only fakeSmtp block removals, imports and adapters) and git status scope (exactly the nine planned files) — a human-readable judgment on diff content, not a mechanical gate"
---

# Phase 167 Plan 03: Integrated Qualification — fakeSmtp Dedupe & MN-04 Flake Fix Summary

**One shared dependency-free SMTP peer (`test/helpers/fake-smtp.mjs`) with a socket error handler closing the MN-04 flake source, with all nine email suites repointed and green unchanged (145/145) before the seal.**

## Performance

- **Duration:** 5 min
- **Started:** 2026-12-09T09:53:15Z
- **Completed:** 2026-12-09T09:58:28Z
- **Tasks:** 2
- **Files modified:** 10 (1 created + 9 repointed)

## Accomplishments

- **Task 1:** Created `test/helpers/fake-smtp.mjs` — the canonical semantics copied verbatim from `test/notif-email-link.test.mjs:170-211` (220 greet, EHLO 8BITMIME advertisement, DATA capture, 250/221 responses, `{payloads, listen, port, close}` shape), plus the 166 review's missing `socket.on('error', …)` handler so a client reset can no longer surface as an unhandled `'error'` and flake the suite (MN-04). Module is dependency-free (`node:net` only) and exports exactly `fakeSmtp`. Verify chain → `FAKE_SMTP_HELPER_OK`.
- **Task 2:** Repointed all nine suites. Two shape families were found in the census: five canonical-shape copies (`{payloads, listen, port, close}` — notif-email-link, email-outbox, digest, subject-encode, notif-i18n) now import the helper directly; four promise-returning `{srv, port, messages}` copies (notif-prefs, tfa-security-email, scope, due-reminders) adapt at the call site with an async adapter exposing a **live** LF-normalised `messages` getter over the shared sink (keeps `smtp.messages.length`-style polling and the existing `textPart split('\n')` decoding working unchanged). All local `function fakeSmtp` copies deleted; unused `node:net` imports removed (kept in due-reminders, which still probes a dead server). No assertion touched anywhere; `test/upload.test.mjs`, `test/restore-overwrite.test.mjs`, `test/dependencies.test.mjs` untouched (167-02 owns those bytes).

## Verification Results

- Task 1 verify chain: `node --check` + `grep "on('error'"` + ESM import/export check → **FAKE_SMTP_HELPER_OK**.
- Task 2 verify chain: no `function fakeSmtp` outside the helper (**NO_LOCAL_COPIES**); exactly nine test files import the helper (**NINE_IMPORTERS**, count = 9); `node --test` over the nine suites → **145 tests / 145 pass / 0 fail / 0 skipped**, exit 0, ~13.6s.
- Gates held: `npx prettier --check` green on all 10 touched files; scoped `npx eslint` green (protects 167-01's repo-wide lint exit 0).
- Scope: `git status` shows exactly the nine planned test files + the new helper; 167-02's three test files untouched.

## Task Commits

1. **Task 1: Create the shared `fakeSmtp` helper with a socket error handler** - `b1f45e15` (test)
2. **Task 2: Repoint all nine suites to the shared helper** - `455c4261` (test)

## Files Created/Modified

- `test/helpers/fake-smtp.mjs` — NEW: the one SMTP peer (canonical semantics + MN-04 error handler)
- `test/notif-email-link.test.mjs` — canonical copy removed, helper imported (canonical file keeps semantics by reference)
- `test/email-outbox.test.mjs`, `test/digest.test.mjs`, `test/subject-encode.test.mjs`, `test/notif-i18n.test.mjs` — identical-shape copies removed, helper imported
- `test/notif-prefs.test.mjs`, `test/tfa-security-email.test.mjs`, `test/scope.test.mjs`, `test/due-reminders.test.mjs` — `{srv, port, messages}` copies replaced by the call-site adapter over the shared sink

## Decisions Made

- The four `{srv, port, messages}` suites keep their shape via a **call-site adapter with a live getter**, not a snapshot: `payloads` must be mapped on every access or `smtp.messages.length` polling (tfa's `waitFor`, due-reminders' count assertions) would freeze at the pre-listen empty array.
- Payload normalisation (CRLF→LF) lives in the adapter because Family B's `textPart` helpers split on `'\n'` and match header lines exactly — raw CRLF payloads would break `lines.indexOf('Content-Type: text/plain…')` and corrupt base64 joins. Dot-unstuffing (present only in the old Family B copies) is intentionally not re-implemented: base64 alphabet contains no `.` and no assertion reads dot-leading lines, so it is a no-op for these suites.
- The helper stays byte-faithful to the canonical Family A semantics (including the 8BITMIME EHLO advertisement) — the mailer's compatibility with that exact peer is already proven by the five canonical suites.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Family B adapter initially chained `.then` on the non-promise sink and snapshotted payloads**
- **Found during:** Task 2 (first `node --test` run — `sharedFakeSmtp(...).then is not a function` in all four adapted suites)
- **Issue:** The helper returns the sink synchronously (`{payloads, listen, port, close}`), but the first adapter treated it as a promise and mapped `payloads` once at setup — which would have frozen `messages` at an empty array and broken every polling assertion even if the promise bug were fixed.
- **Fix:** Adapter rewritten as `async` — awaits `sink.listen()` (so `port()` reads a bound address), returns `srv: { close: sink.close }`, and exposes `messages` as a live getter over `sink.payloads`.
- **Files modified:** test/notif-prefs.test.mjs, test/tfa-security-email.test.mjs, test/scope.test.mjs, test/due-reminders.test.mjs
- **Verification:** all four parse (`node --check`), prettier + scoped eslint green, nine-suite run 145/145
- **Committed in:** 455c4261 (fix landed within the Task 2 commit — nothing was committed broken)

**Total deviations:** 1 auto-fixed (1 bug). **Impact on plan:** none on plan semantics — the adapter shape was left to the executor by the plan's "map the shared return value locally AT THE CALL SITE" instruction; no scope creep.

## Issues Encountered

None beyond the deviation above.

## Known Stubs

None.

## Authentication Gates

None.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

- MN-04 is closed with evidence (error handler in the shared helper, nine suites green) entirely before the 167-10 seal — the suite total the gate measures is stable from here on.
- The nine suites are ready to be counted in the ordinary gate at 167-10; 167-04 (DEPLOY.md MN-06/MN-07) and the rest of Wave 1 are unaffected by this plan's bytes.
- QUAL-01 itself remains open (declared by sibling plans) — the ready-ids gate keeps it unmarked until the last sibling summary lands.

## Self-Check: PASSED

- `test/helpers/fake-smtp.mjs` exists and passes FAKE_SMTP_HELPER_OK (re-runnable one-liner).
- Commits found via `git log`: b1f45e15, 455c4261 (both `grep 167-03` match).
- Task acceptance re-run: NO_LOCAL_COPIES, NINE_IMPORTERS (=9), `node --test` nine suites 145/145/0/0 exit 0.
- Plan-level verification: all three bullets verified above (no local copies, helper carries error handler + ESM-clean, nine suites green).
