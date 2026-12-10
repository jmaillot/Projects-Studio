# Phase 168: Qualify-Instrument Review Fixes - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md — this log preserves the alternatives considered.

**Date:** 2026-12-10
**Phase:** 168-Qualify-Instrument Review Fixes
**Areas discussed:** IN-02 flag disposition, IN-03 guard shape, IN-05 timeout policy, Test case conventions, IN-04 fd closure mechanics, IN-06 witness rendering, Timeout values, Adjacent-findings scope

---

## IN-02 flag disposition (REVIEW-01)

| Option | Description | Selected |
|--------|-------------|----------|
| Remove the flag | Delete from usage, BOOL_FLAGS, bars; regression case pins rejection | ✓ |
| Keep as documented no-op | Keep parsing, document as accepted no-op | |

**User's choice:** Remove the flag
**Notes:** Verified no scripts/docs outside proof-gate.mjs and the test suite pass the flag; two existing test cases (lines 284, 301) will need updating.

## IN-03 guard shape (REVIEW-02)

| Option | Description | Selected |
|--------|-------------|----------|
| Hoisted helper | One appendRedacted-style helper at all 6 sites, refactoring the load row to match | ✓ |
| Per-site try/catch | Copy the load-row pattern at 5 more sites | |

**User's choice:** Hoisted helper

## IN-05 timeout policy (REVIEW-04)

| Option | Description | Selected |
|--------|-------------|----------|
| Fixed constants | Named module-level constants; SIGTERM → honest red row | ✓ |
| Configurable via flag/env | CLI/env knobs with constants as defaults | |

**User's choice:** Fixed constants

## Test case conventions

| Option | Description | Selected |
|--------|-------------|----------|
| Per-fix grouping | One section per REVIEW-0x with fix IDs in test names | ✓ |
| Fold into existing sections | Extend per-instrument sections, IDs in comments | |

**User's choice:** Per-fix grouping

## IN-04 fd closure mechanics (REVIEW-03)

| Option | Description | Selected |
|--------|-------------|----------|
| exit handler | child.once('exit') closes both fds, runs even on kill | ✓ |
| Close on resolve | Close in executeSlot's resolve path | |

**User's choice:** exit handler

## IN-06 witness rendering (REVIEW-05)

| Option | Description | Selected |
|--------|-------------|----------|
| Witness-first | Report shows witness; cause only as fallback | ✓ |
| Show both lines | Witness AND cause rendered | |

**User's choice:** Witness-first

## Timeout values (REVIEW-04)

| Option | Description | Selected |
|--------|-------------|----------|
| 900s / 240s | 900_000 ms gate commands; 240_000 ms harness (SLOT_TIMEOUT_MS value) | ✓ |
| 600s / 120s | Tighter, fails faster | |

**User's choice:** 900s / 240s

## Adjacent-findings scope

| Option | Description | Selected |
|--------|-------------|----------|
| Strict REVIEW-01..06 only | IN-01 and verify-ledger note deferred | ✓ |
| Include IN-01 free rider | Also delete the duplicated comment | |

**User's choice:** Strict REVIEW-01..06 only

---

## the agent's Discretion

- Helper naming/structure for the redaction guard (D-02)
- Exact timeout constant names (D-04)
- Wording of the timeout reason in rendered rows, provided it distinguishes SIGTERM/timeout from ordinary red

## Deferred Ideas

- IN-01 duplicate comment cleanup (audit-sc1.mjs:947-950)
- verify-ledger UTF-16 prefix comparison defect (owner-gated)
- Configurable timeout surface (flag/env) for instruments
