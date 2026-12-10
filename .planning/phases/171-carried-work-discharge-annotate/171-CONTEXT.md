# Phase 171: Carried-Work Discharge & Annotate - Context

**Gathered:** 2026-12-10
**Status:** Ready for planning

<domain>
## Phase Boundary

Four carried workstreams leave the code path on measured evidence rather than new code — the release-tagging rule is scoped honestly (PROC-01), the v3.18 ESLint "accepted errors" are recorded as already repaired (PROC-02), every v3.17 wiki-debt item is adjudicated against the tree (PROC-03), and the v3.0 admission implementation is verified and the seed discharged (ADM-01). Plus the carried MAIL_REPLY_TO cleanup (todo 134). Zero product bytes move: no diff in `server.js`, `src/`, `export/`, or `mcp.js`; legacy pin counts unchanged. This phase cannot drag the product wave (Phase 172) into a second seal.

</domain>

<decisions>
## Implementation Decisions

### Todo 134 / MAIL_REPLY_TO
- **D-01:** Discharge is **record-only** — the implementation already exists (`mailer.js:278-279` validation, 7 `Reply-To:` emission sites at mailer.js:621/762/858/999/1149/1244/1330) and Phase 166 tests pin all three behaviors (`test/email-outbox.test.mjs:615-687`, comment "MAIL_REPLY_TO is verified-implemented"). No code changes.
- **D-02:** The zero-byte zone list (`server.js`, `src/`, `export/`, `mcp.js`) is **exhaustive as written** — mailer.js is not in it; a hypothetical mailer.js edit would be judged by the pin-count rule, not the zone list.
- **D-03:** Doc trace: `docs/DEPLOY.md:1014-1022` already documents MAIL_REPLY_TO fully. The actual gap is the translated wiki pages — add the MAIL_REPLY_TO paragraph to `docs/wiki/en/deploy-first-run-accounts.md` and `docs/wiki/fr/deploy-first-run-accounts.md` (fr translated, mirroring DEPLOY.md:1014). Wiki ships only en/fr; the ×5-locale rule applies to UI strings, not wiki pages. No wiki test pins that page.

### Terminal records (PROC-02, PROC-03, todo 134, ADM-01)
- **D-04:** One shared closure record: `.planning/milestones/v3.27-CLOSURE-RECORD.md` with four sections (todo 134, PROC-02 ESLint, PROC-03 wiki debt, ADM-01), each item with pointers and verdicts.
- **D-05:** Every verifiable claim carries a **dual pointer: file:line + commit SHA** measured at (survives line drift, greppable today).
- **D-06 (PROC-02):** A **live measured `npx eslint .` run** is performed during Phase 171 — exit code + HEAD SHA recorded, plus v3.24 repair commit citations.
- **D-07 (PROC-02 run ordering):** The eslint run happens **first, on the untouched carried-baseline HEAD**, and cites that SHA. The record states the phase moves no product bytes, so the result holds at the final push SHA.
- **D-08 (PROC-02 record shape):** Each of the four v3.18 accepted errors gets three pointers: the v3.18 accepted-error identity (`oidc.js:175`/`:177`, `test/oidc-docs.test.mjs:219`/`:225` as recorded then) + the v3.24 repair commit SHA + the current repaired-state file:line. Trace: accepted → repaired → current. Plus "zero edits".
- **D-09 (PROC-03 depth):** All four v3.17 wiki-debt items get **fresh file:line checks against the current tree** (not verbatim copies of old audit rows): `switcherTarget` live at `src/core/wiki-site.js:76` + test pins (`test/wiki-i18n.test.mjs`, `test/wiki-phase-gate.test.mjs` — deleting it breaks `test/wiki-i18n.test.mjs`); WUX-01 search empty state; WUX-02 404 breadcrumb; the Playwright/wiki fence (80/80). The v3.22 audit rows (`v3.22-MILESTONE-AUDIT.md:71-72`) are cited as supporting history, not as the sole evidence.
- **D-10 (MCP parity claim):** The ADM-01 MCP-parity line asserts **same-funnel parity**: the MCP invite door composes the same canonicalizing domain pipeline — `mcp.js:66-69` import of `INVITE_DOMAINS`/`emailDomainRefusal`, `mcp.js:1309-1315` enforcement with identical refusal keys, "NOT a trusted bypass" per the source comment.

### AGENTS.md tag rule (PROC-01)
- **D-11:** The single Phase-171 push (AGENTS.md edit + wiki edits + closure record + everything) is tagged **`v3.26.2`** (patch bump; `v3.27` stays reserved for the Phase 175 seal+tag release). `package.json` version bumped to `3.26.2` in the same push.
- **D-12:** The amended rule is **effective at its own landing push** — that push carries the v3.26.2 tag, so the rule's first test is its own landing. Clean self-consistency; no stated effective date needed.
- **D-13:** Wording is the **roadmap wording verbatim**: "code-bearing pushes to `main` require a release tag; `.planning`-only pushes are exempt — any change outside `.planning/` (docs/, AGENTS.md itself, config) is code-bearing for tagging purposes."
- **D-14:** The v3.26.2 tag triggers a docker-publish of an effectively unchanged image — **accepted without special wording**; the tagging rule exists to keep Docker-publish deterministic.

### ADM-01 evidence walk
- **D-15:** **Static pointer audit** — every claim gets file:line + SHA showing the shipped code satisfies the seed's requirement. No behavior execution; the carried baseline (3576 tests / 3542 pass / 0 fail / 34 skipped, exit 0) plus per-claim test pointers prove behavior.
- **D-16:** Each seed-requirement claim is backed by **code + covering-test pointer** (two pointers per claim, e.g. the door-matrix suite from Phase 75).
- **D-17:** Doors count: **report what the code shows** — the boot door-matrix log (`server.js:15781`) names 5 domain-gated doors (signup, invite-create, invite-accept, sso-jit, sso-reconcile). The record notes the seed's own vocabulary said "three doors" (SEED-261119) and evolved through Phases 75–76 (SSO doors added). Honest over matching the roadmap's "6".
- **D-18:** The seed file's status line is **edited in place**: `.planning/seeds/SEED-261119-f3w-domain-admission-rules.md` line 3 becomes `status: implemented (verified v3.27)` with the closure record as verification pointer.
- **D-19:** Deny-list semantics recorded as deliberately out of scope (carried decision: owner decision 2026-12-10).

### Plan granularity
- **D-20:** **One plan** for the whole phase: assemble closure record → AGENTS.md edit → wiki ×2 → seed status line → single tagged push. The phase's success is the coherent single push.

### Agent's Discretion
- Exact section ordering inside v3.27-CLOSURE-RECORD.md.
- Exact translated phrasing of the fr wiki paragraph (must mirror DEPLOY.md content, natural French).
- Whether fresh-tree checks for WUX-01/WUX-02/fence cite current code lines, current test lines, or both.

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Requirements & scope
- `.planning/ROADMAP.md` — Phase 171 details (§Phase Details) and success criteria 1–5
- `.planning/REQUIREMENTS.md` — PROC-01/02/03, ADM-01 definitions
- `.planning/STATE.md` — carried decisions (deny-list OUT, D89-01 NOT authorized, byte-stability ladder)

### Seeds & evidence sources
- `.planning/seeds/SEED-261119-f3w-domain-admission-rules.md` — the ADM-01 seed being discharged (status line edited in place, D-18)
- `.planning/milestones/v3.18-REQUIREMENTS.md` — v3.18 accepted-errors provenance for PROC-02
- `.planning/milestones/v3.17-REQUIREMENTS.md` and `.planning/milestones/v3.22-MILESTONE-AUDIT.md:71-72` — v3.17 wiki-debt history and prior adjudication rows (WUX-01, WUX-02) for PROC-03
- `.planning/milestones/v3.0-phases/75-domain-admission-core/` — Phase 75 implementation artifacts (75-CONTEXT.md, 75-VERIFICATION.md, COVERAGE.md) for the case-matrix pointers

### Code & tests (evidence targets)
- `AGENTS.md` — the file PROC-01 amends (§Release tagging)
- `mailer.js` — MAIL_REPLY_TO implementation (`:278-279`, emission sites `:621+`)
- `test/email-outbox.test.mjs:615-687` — Phase 166 MAIL_REPLY_TO behavior pins
- `src/core/wiki-site.js:76` — live `switcherTarget` (PROC-03)
- `test/wiki-i18n.test.mjs`, `test/wiki-phase-gate.test.mjs` — switcherTarget test pins
- `server.js:15781` — boot door-matrix log (ADM-01 doors claim)
- `mcp.js:66-69`, `mcp.js:1309-1315` — MCP same-funnel parity claim
- `domains.js` — canonicalizing funnel + tri-state INVITE_DOMAINS
- `docs/DEPLOY.md:1014-1022` — existing MAIL_REPLY_TO documentation
- `docs/wiki/en/deploy-first-run-accounts.md`, `docs/wiki/fr/deploy-first-run-accounts.md` — wiki pages to edit

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- Phase 166 test block (`test/email-outbox.test.mjs:615-687`) — its comment already states the verified-implemented disposition; the closure record cites it directly.
- v3.22 milestone audit rows (`:71-72`) — prior satisfied adjudications for WUX-01/WUX-02; reused as supporting pointers in PROC-03.
- Boot door-matrix log (`server.js:15781`) — grep-able one-line evidence for the doors claim.

### Established Patterns
- Dual pointer convention (file:line + SHA) matches how the carried baseline digest (`7b68e6aa…`) and gate rows record evidence.
- Milestone artifacts live under `.planning/milestones/vX.Y-*`; the closure record follows that layout.
- Seed files carry a `status:` header line — editing it in place is the established discharge shape.

### Integration Points
- The single tagged push triggers `docker-publish` (CI) — accepted per D-14.
- `package.json` version must match the tag (AGENTS.md rule 4).
- Phase 172 depends on this phase being byte-free in the product zone; verification checks `git diff` against `server.js`, `src/`, `export/`, `mcp.js`.

</code_context>

<specifics>
## Specific Ideas

- The user explicitly chose record-only discharge for todo 134 after seeing the Phase 166 pins — the record must make "already implemented, already pinned" the headline, not re-verify from scratch.
- The eslint run ordering (run first, cite that SHA) was chosen deliberately over running at final SHA or running twice.

</specifics>

<deferred>
## Deferred Ideas

None — discussion stayed within phase scope.

</deferred>

---

*Phase: 171-Carried-Work Discharge & Annotate*
*Context gathered: 2026-12-10*
