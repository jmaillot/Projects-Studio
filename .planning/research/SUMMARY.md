# Project Research Summary

**Project:** Projects Studio — Milestone v3.22 “Wiki UX Gaps & Flake Chase”
**Domain:** Bilingual public wiki UX and targeted reliability work in an existing self-hosted Node 24 app with SQLite and PostgreSQL backends
**Researched:** 2026-12-05
**Confidence:** MEDIUM overall; HIGH for existing contracts and normal WAL behavior; the D-89 cause and adapter remedy are unconfirmed.

## Executive Summary

Ship the two wiki fixes through the existing shell and browser module: accessible EN/FR feedback for an actual zero-hit search and a meaningful same-language Home/Accueil breadcrumb on genuine 404s. Keep indexing, ranking and SPA localization unchanged. Stabilize T2 at the test seam: replay the exact code that was accepted, prove it is still within the verifier window, and retain the existing replay rejection. Wiki and T2 can proceed independently of storage investigation.

**Diagnose D-89 on the unmodified storage baseline and capture its failure evidence before choosing any WAL adapter remedy.** The exact-phrase Boot B failure was a 60 s poll for the returned run’s pre-restore snapshot, with an already-persistent reader and swallowed read errors. It does not establish whether restore failed to publish, the observer failed, or committed data was invisible. Separately, Phase 147’s held-upload trace showed a writer-visible row missing externally until a writer checkpoint. A local two-process control confirmed normal SQLite semantics: a fresh read transaction sees committed WAL data without a checkpoint, while a held snapshot remains old. The checkpoint recovery does not establish a cause or a safe default. Keep the investigations separate unless controlled traces and an A/B comparison connect them.

Ship only the smallest demonstrated correction for each storage finding. If evidence remains inconclusive, retain the named red and escalate rather than declare a fix from green reruns. Hold or improve the 3371 tests / 3339 passes / 0 failures / 32 skips baseline under normal concurrency, with the independent wiki fence intact. No new runtime or dev dependencies, DDL, or pin moves.

## Key Findings

### Recommended Stack

Everything fits the existing stack; see [STACK.md](STACK.md). Node 24.21.0 / SQLite 3.53.4 is the verified local control, not an assumption about CI or the shipped container. Capture actual versions in red/green evidence.

**Core technologies:**

- **Node 24 node:sqlite / DatabaseSync** — existing adapter and SQL diagnostics suffice. Inspect effective modes and checkpoint result rows; no alternative binding or journal-mode switch.
- **Node test runner, child-server harness, built-in clocks** — support a controlled T2 fixture, bounded D-89 observation and an independent process for WAL verification. For HTTP tests, clock control must reach the owned verifier process, not just the runner.
- **Wiki shell, browser DOM/CSS and existing Playwright 1.65.1 pin** — extend existing unit, route and browser coverage; no second harness or client framework.

### Expected Features

See [FEATURES.md](FEATURES.md) for acceptance details.

**Must have (table stakes):**

- **Wiki zero-hit state:** Show an actionable EN/FR message only for the current nonblank query after successful index load and zero ranked hits. Use a stable, polite, non-focusable status region and render the query as text; keep focus in the searchbox. Idle, pending and failure are not misses. Clear/dismiss must invalidate pending updates.
- **Wiki 404 breadcrumb:** Named Home/Accueil link to the canonical same-language wiki home, followed by a non-link current page. Preserve HTTP 404, existing recovery links, switcher behavior and route/security contracts.
- **T2 replay:** Independently selectable successful first use followed by identical-code replay through a fresh normal challenge in a known-valid window; retain 400 / invalidTfaCode, genuinely fresh-code coverage and the production replay policy.
- **D-89 snapshot readiness:** Verify the returned instance run’s pre_restore tag and snapshot-run link; HTTP 200 only acknowledges the trigger. Keep refusal, throttle, lock cleanup and session revocation checks.
- **WAL visibility:** An independent process sees committed data in a fresh transaction while the writer remains live, without a test-forced checkpoint. Uncommitted and rolled-back writes stay invisible; an intentionally held snapshot stays old.

**Should have (optional):** A same-language browse fallback only if it leads somewhere useful without changing route contracts; otherwise the retry hint is sufficient. A manual screen-reader check can complement DOM semantics tests.

**Defer:** Curated suggestions, cross-language fallback, full results routes, wiki indexing/ranking or task FTS5 changes, and auth or restore UI expansion.

### Architecture Approach

Make each change where the relevant state is owned. [ARCHITECTURE.md](ARCHITECTURE.md) maps the integration points and the backup/restore blast radius.

1. **Wiki:** src/wiki/search.js owns localized status and invalidates async work on newer input, clear, dismiss and teardown. Use an explicit not-found signal in the server renderer, not missing section alone: the index is sectionless too. Compare the original 66-route corpus: 64 byte-identical 200 bodies and two audited breadcrumb-only 404 changes. Keep unaffected document, escape, CSP, cache and inventory contracts intact. Extend the existing wiki fence for both locales, real 404/recovery navigation and settled/stale search behavior; arm the index-response wait before input.
2. **T2:** Keep the replay proof in test/tfa-multi-factor.test.mjs and the existing challenge harness. A controlled adjacent-step contrast must distinguish recomputation from replay of a consumed, still-valid code. Log steps/statuses only, never codes or secrets. Do not expose a production clock override.
3. **D-89:** Trace the accepted ID, owned child lifecycle, snapshot stages, link commit, terminal state and lock release. Compare writer-owned evidence with the independent reader’s last row and sanitized SQLite error. Keep the existing deadline as a monotonic total budget, and reject unexpected errors or terminal states that cannot satisfy the predicate. History can corroborate, not replace, storage evidence; a late 401 may reflect intentional session revocation.
4. **WAL:** Replay the held-upload interleaving alongside a minimal synchronized two-process adapter control. Record DB/WAL/SHM paths and file identities, journal/locking modes, versions, commit and statement/transaction state, and handle close ordering. Compare fresh vs. held transactions separately from fresh vs. persistent handles. Probe checkpoints only in separate controls because they can alter the observation. If proven, fix the connection or lifecycle fault at its source in the SQLite branch of db-adapter.mjs; preserve the adapter API, sqliteOnly gate, PostgreSQL path and existing snapshot fences.

### Critical Pitfalls

See [PITFALLS.md](PITFALLS.md) for the full checklist.

1. **False wiki miss or shared shell drift:** Keep status client-side and scope the breadcrumb to explicit 404s. Audit the two authorized deltas, not a wholesale rebaseline.
2. **T2 green on expiry:** Prove successful first use and known-valid time on the verifier. Parent-only time mocking and widened acceptance do not prove replay rejection.
3. **D-89 masked by longer waits or an observer switch:** Separate missing/failed/delayed publication, wrong run or DB, observer errors and committed-but-invisible data before fixing the wait. Do not use HTTP 200 or mere row presence as completion.
4. **Checkpoint mistaken for a commit visibility barrier:** No blanket FULL/TRUNCATE, lower autocheckpoint threshold, timeout bump, live sidecar manipulation or writer-only proof. Any checkpoint mitigation requires separate evidence, bounded contention/latency measurements and SQLite-only scoping. It must not turn an already-committed write into a retriable failure.
5. **Filtered or retried green mistaken for baseline parity:** Retain first reds, exact commands and selectors, SHAs, versions/backend, concurrency and named skips. Run real PostgreSQL parity; report unavailable coverage as such.

## Implications for Roadmap

Suggested phases are work packages, not assigned phase numbers.

### Phase 1: Baseline Diagnosis — D-89 and WAL, Separate Tracks

**Rationale:** Capture the original D-89 failure mechanism before a change can obscure it. Collect both traces in parallel if useful, but gate selection of the WAL remedy on D-89 baseline diagnosis.

**Delivers:** Bounded exact-phrase Boot B trace on unchanged storage, comparing producer progress and commit with raw read state/errors; separate held-upload WAL replay and two-process control on the supported runtime. Distinguish which hypotheses the evidence rules out and which remain open. Label a non-reproduction honestly and escalate before choosing a speculative remedy.

**Addresses:** Snapshot readiness and independent visibility. **Avoids:** Longer waits, assuming a shared cause or mistaking checkpoint recovery for diagnosis.

### Phase 2: Wiki UX and Existing Browser Fence

**Rationale:** Both fixes share EN/FR wiki contracts and the established browser fence, independently of storage.

**Delivers:** Localized search feedback and valid 404 breadcrumbs, with unit/route checks, a scoped 66-route byte comparison and the existing Playwright wiki job repeated 10× at retries=0. Cover both languages, hit → miss → hit/clear, pending/error/whitespace and late completion, keyboard focus, and real 404 plus recovery navigation.

**Addresses:** Search and 404 recovery. **Avoids:** Index churn, sectionless index changes and stale search updates.

### Phase 3: Deterministic T2 Replay

**Rationale:** The test fixture does not depend on storage findings; proceed in parallel where files are disjoint.

**Delivers:** Controlled adjacent-step evidence and a test-local accepted/consumed/still-valid replay pair. Run the named case 20 times without retries and verify it under representative suite concurrency.

**Addresses:** Replay coverage. **Avoids:** Expiry-only greens, hidden dependence on T1 and production auth changes.

### Phase 4: Evidence-Backed Remediation and Regression Proof

**Rationale:** Phase 1 determines whether each correction belongs in the test observer, restore producer or SQLite adapter. Land WAL and D-89 separately unless tracing proves the same mechanism and the adapter change resolves it.

**Delivers:** Smallest supported correction and fail-first proof per reproduced mechanism. If linked, A/B the adapter change under the same pressure with unchanged D-89 assertions before considering changes to the wait. If unrelated, fix D-89 at the proven seam independently. Verify D-89 by name 20 times without retries. Verify adapter commit/rollback and independent visibility, scheduled/manual overlap and exactly one refusal row, schedule advance and failed-row recording, export/CLI snapshot integrity, restore locks/revocation and actual PostgreSQL parity. Measure busy/incomplete checkpoints, WAL growth and tail latency if locking/checkpoint policy changes.

**Addresses:** Restore readiness and committed WAL visibility. **Avoids:** Same-handle storage proof, checkpoint hot-path regressions, false post-commit failures and SQLite mechanics leaking into PostgreSQL.

### Closing Gate: Integrated Release Evidence

**Rationale:** Isolated replays do not prove passing behavior under normal suite load.

**Delivers:** Standard full suite under existing concurrency: at least 3371 tests and 3339 passes, zero failures/cancellations, at most 32 skips with no silent changes in skip identity, exit 0. Retain wiki and both-engine gates, lint/format/i18n/doc-contract checks and a zero dependencies/DDL/pin audit. Document exact execution context and any unresolved findings without relabeling them as fixed.

### Phase Ordering Rationale

- **Hard dependency:** D-89 pre-adapter diagnosis and the independent WAL replay/control precede selecting the WAL remedy. Preserve separate red/green evidence streams until a trace connects them.
- **Parallel-safe:** Wiki and T2 can proceed during diagnosis; isolate temporary server-side traces from those patches. Extend existing fences alongside the fixes they verify.
- **Last:** Recheck D-89 and storage regressions on the combined candidate, then record comparable integrated release evidence.

### Research Flags

Phases likely needing deeper research during planning:

- **Phase 1:** Reconstruct the exact CI failure context and Phase 147 interleaving; separate reader/commit state from file/sidecar lifetime and runtime/mount effects.
- **Phase 4:** Plan against Phase 1 evidence. If only checkpointing repairs the reproduced symptom, or the effect is patch/VFS-specific, investigate contention and seek approval rather than shipping a blanket workaround.

Phases with standard patterns (skip separate research phase):

- **Phase 2:** Existing wiki renderer, DOM and browser seams are mapped; verify the explicitly 404-only change against the raw corpus.
- **Phase 3:** Existing challenge harness and replay path are mapped. The test-only verifier fixture and causal contrast need execution evidence, not a package evaluation.
- **Closing gate:** Established scripts and release floor; no new tooling required.

## Confidence Assessment

| Area | Confidence | Notes |
| --- | --- | --- |
| Stack | HIGH | Official Node/SQLite docs and local control support the tooling and normal WAL behavior; the control does not reproduce the app anomaly. |
| Features | HIGH for wiki, MEDIUM for reliability | Wiki outcomes are observable; T2 mechanism requires controlled proof, and D-89/WAL causes are open. |
| Architecture | HIGH for seams, MEDIUM for remedies | Repo ownership and Phase 147 divergence are known; a fix has not been selected or validated. |
| Pitfalls | HIGH for known contracts, MEDIUM for causal leads | Corpus, red and release floor are recorded; sidecar lifecycle and a shared cause remain hypotheses. |

**Overall confidence:** MEDIUM. Ready for roadmap planning, not for selecting a production storage change.

### Gaps to Address

- **D-89 cause:** Capture the original predicate failure with writer and reader evidence before changing storage. Distinguish producer failure or delay, observer errors, wrong identity and true visibility failure.
- **WAL trigger:** Verify matching DB/sidecar identities and transaction boundaries under the Phase 147 interleaving on shipped and CI runtimes. The induced disk-full case was superseded; the same assertion signature alone is not evidence of disk exhaustion.
- **T2 causal proof:** Verify the step-boundary contrast at the verifier and prove rejection is not from expiration.
- **Wiki and engine verification:** Audit the exact 404 deltas and unchanged success bytes, and exercise real PostgreSQL rather than counting environmental skips as parity.

## Sources

### Primary (HIGH confidence)

- [STACK.md](STACK.md), [FEATURES.md](FEATURES.md), [ARCHITECTURE.md](ARCHITECTURE.md), [PITFALLS.md](PITFALLS.md) — repository inspection, local control and underlying source links.
- [Phase 147 backup trace](../milestones/v3.21-phases/147-ci-stabilization-green-baseline-close-out/147-BACKUP-EVIDENCE.md), [retained D-89 red and baseline](../milestones/v3.21-phases/147-ci-stabilization-green-baseline-close-out/147-EVIDENCE.md), [Phase 145 wiki corpus](../milestones/v3.21-phases/145-wiki-render-debt-switchertarget-dedupe/145-VERIFICATION.md).
- [Node v24 SQLite](https://nodejs.org/docs/latest-v24.x/api/sqlite.html), [test runner](https://nodejs.org/docs/latest-v24.x/api/test.html), [SQLite WAL](https://sqlite.org/wal.html), [isolation](https://sqlite.org/isolation.html), [checkpoint modes](https://sqlite.org/c3ref/wal_checkpoint_v2.html) and [PostgreSQL isolation](https://www.postgresql.org/docs/current/transaction-iso.html).
- [WCAG status messages](https://www.w3.org/WAI/WCAG22/Understanding/status-messages.html), [APG breadcrumbs](https://www.w3.org/WAI/ARIA/apg/patterns/breadcrumb/) and [RFC 6238](https://www.rfc-editor.org/rfc/rfc6238.html).

### Secondary (MEDIUM confidence)

- [Algolia DocSearch localized states](https://docsearch.algolia.com/docs/api-reference#translations) and [IBM Carbon user-action empty states](https://carbondesignsystem.com/building-blocks/core/patterns/empty-states#user-action-empty-states) — recovery copy precedents, not dependencies.

---

*Research completed: 2026-12-05*
*Ready for roadmap: yes*
