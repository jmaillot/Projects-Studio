# Phase 171: Carried-Work Discharge & Annotate - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md — this log preserves the alternatives considered.

**Date:** 2026-12-10
**Phase:** 171-Carried-Work Discharge & Annotate
**Areas discussed:** Todo 134 / MAIL_REPLY_TO, Where terminal records live, AGENTS.md tag-rule edit timing, ADM-01 evidence walk depth, PROC-03 verification depth, MCP parity claim shape, Plan granularity, ESLint run ordering, ESLint record shape, Docker rebuild acceptance

---

## Todo 134 / MAIL_REPLY_TO

| Option | Description | Selected |
|--------|-------------|----------|
| Record-only discharge | Terminal record citing mailer.js:278-279, 7 emission sites, email-outbox.test.mjs:615-687; no code changes | ✓ |
| Verify-run + record | Run the three pinned tests live, capture output as evidence | |
| Close on existing pins only | The test comment block already IS the record; close todo pointing at it | |

**User's choice:** Record-only discharge
**Notes:** Scout finding: implementation exists and Phase 166 pins all three behaviors.

| Option | Description | Selected |
|--------|-------------|----------|
| Zone list is exhaustive | mailer.js judged by pin-count rule, not zone list | ✓ |
| Broad reading, stated in record | "product bytes" = all shipped code, stated explicitly | |

**User's choice:** Zone list is exhaustive

| Option | Description | Selected |
|--------|-------------|----------|
| One milestone closure record | Shared record in .planning/milestones/ for todo 134 + PROC-02 + PROC-03 + ADM-01 | ✓ |
| Phase-local record | Recorded in phase dir, separate | |

**User's choice:** One milestone closure record

| Option | Description | Selected |
|--------|-------------|----------|
| Planning-only | Record cites existing code/tests; no other trace | |
| Wiki sentence too | Add MAIL_REPLY_TO to wiki docs | ✓ (premise corrected) |
| Test pin on doc comments | test-only pin | |

**User's choice:** Wiki sentence too — then corrected: DEPLOY.md:1014-1022 already documents it; the real gap is the per-locale wiki pages.

| Option | Description | Selected |
|--------|-------------|----------|
| ×5-locale wiki addition | Add to all locale wiki pages | ✓ (scope corrected) |
| No edit, record the gap | Locale pages intentionally trail DEPLOY.md | |
| EN-only now | Risk wiki-i18n parity pin | |

**User's choice:** ×5-locale wiki addition — then corrected: wiki ships only en/fr; edit is 2 pages.

---

## Where terminal records live

| Option | Description | Selected |
|--------|-------------|----------|
| v3.27-CLOSURE-RECORD.md | One file, four sections | ✓ |
| Four separate files | Match past milestone artifact separation | |
| Phase-dir verification file | Contradicts earlier one-record choice | |

**User's choice:** v3.27-CLOSURE-RECORD.md

| Option | Description | Selected |
|--------|-------------|----------|
| file:line + SHA | Dual pointer, survives drift, greppable | ✓ |
| SHA-only | Immune to drift, slower to verify | |
| file:line only | Simplest, drift risk accepted | |

**User's choice:** file:line + SHA

| Option | Description | Selected |
|--------|-------------|----------|
| Live measured run | Run npx eslint . live at milestone HEAD + cite v3.24 repair commits | ✓ |
| Historical citations only | No fresh run; risks criterion 2 wording | |

**User's choice:** Live measured run

| Option | Description | Selected |
|--------|-------------|----------|
| No tag, record reasoning | .planning-only push exempt | ✓ (premise corrected) |
| Tag anyway | Contradicts exemption | |

**User's choice:** No tag — then corrected: wiki edits are outside .planning/ and therefore code-bearing under the amended rule.

| Option | Description | Selected |
|--------|-------------|----------|
| Docs exempt, stated in record | Softens rule wording | |
| Tag both pushes | Literal rule honored, two tags | |
| Single tagged push | AGENTS.md + wiki + records in one tagged push | ✓ |

**User's choice:** Single tagged push

---

## AGENTS.md tag-rule edit timing

| Option | Description | Selected |
|--------|-------------|----------|
| v3.26.2 | Patch bump; v3.27 reserved for Phase 175 | ✓ |
| v3.27.0 now | Breaks roadmap release naming | |
| Defer tag to 175 | Contradicts rule and prior choice | |

**User's choice:** v3.26.2

| Option | Description | Selected |
|--------|-------------|----------|
| Effective at own push | Rule's first test is its own landing push, which carries the tag | ✓ |
| Stated effective point | Explicit date/commit in rule text | |

**User's choice:** Effective at own push

| Option | Description | Selected |
|--------|-------------|----------|
| Roadmap wording | Verbatim minimal wording | ✓ |
| Wording + example | Add worked examples | |
| Decision-table rewrite | Bigger diff | |

**User's choice:** Roadmap wording

| Option | Description | Selected |
|--------|-------------|----------|
| Sync in same push | package.json → 3.26.2 | ✓ |
| Dev version | Mismatches tag, breaks rule 4 | |

**User's choice:** Sync in same push

---

## ADM-01 evidence walk depth

| Option | Description | Selected |
|--------|-------------|----------|
| Static pointer audit | file:line + SHA per claim; no behavior execution | ✓ |
| Audit + run admission suites | Stronger, spans many suites | |
| Audit + boot-log capture | Middle ground | |

**User's choice:** Static pointer audit

| Option | Description | Selected |
|--------|-------------|----------|
| Report what code shows | 5 domain doors per boot log; note seed's "3 doors" vocabulary evolution | ✓ |
| Resolve 6th from seed first | Identify the 6th door from seed text | |

**User's choice:** Report what code shows

| Option | Description | Selected |
|--------|-------------|----------|
| Code + test pointer | Two pointers per claim | ✓ |
| Code only, blanket test cite | Trust carried baseline as blanket proof | |

**User's choice:** Code + test pointer

| Option | Description | Selected |
|--------|-------------|----------|
| Edit seed status line | status: implemented (verified v3.27) in place | ✓ |
| Seed untouched, record-only | Append-only discipline | |

**User's choice:** Edit seed status line

---

## PROC-03 verification depth

| Option | Description | Selected |
|--------|-------------|----------|
| Fresh check ×4 | All four items re-verified against current tree | ✓ |
| Fresh check for live item only | Only switcherTarget fresh; others cite v3.22 audit verbatim | |

**User's choice:** Fresh check ×4

---

## MCP parity claim shape

| Option | Description | Selected |
|--------|-------------|----------|
| Same-funnel parity | mcp.js:66-69 import + :1309-1315 enforcement, identical refusal keys | ✓ |
| Absence claim | MCP exposes no separate admission tools | |

**User's choice:** Same-funnel parity

---

## Plan granularity

| Option | Description | Selected |
|--------|-------------|----------|
| One plan | Assemble → edit → wiki → seed → single tagged push | ✓ |
| Two plans | Evidence assembly + shipping split | |

**User's choice:** One plan

---

## ESLint run ordering

| Option | Description | Selected |
|--------|-------------|----------|
| Run first, cite that SHA | Untouched baseline HEAD; no-product-bytes statement covers final SHA | ✓ |
| Run last at final SHA | Cite actual shipped SHA | |
| Run twice, both cited | Belt and braces | |

**User's choice:** Run first, cite that SHA

---

## ESLint record shape

| Option | Description | Selected |
|--------|-------------|----------|
| Old + repair + current | Three pointers per error: accepted → repaired → current | ✓ |
| Roadmap minimum | Four identities + repair commits + "zero edits" | |

**User's choice:** Old + repair + current

---

## Docker rebuild acceptance

| Option | Description | Selected |
|--------|-------------|----------|
| Accept, no wording | One wasted build per milestone-start is cheap | ✓ |
| Accept + provenance note | One sentence in closure record | |

**User's choice:** Accept, no wording

---

## Agent's Discretion

- Exact section ordering inside v3.27-CLOSURE-RECORD.md.
- Exact translated phrasing of the fr wiki paragraph (mirror DEPLOY.md content, natural French).
- Whether fresh-tree checks for WUX-01/WUX-02/fence cite current code lines, current test lines, or both.

## Deferred Ideas

None — discussion stayed within phase scope. Two premise corrections occurred during discussion (wiki gap location; wiki-locale count) and were resolved inline rather than deferred.
