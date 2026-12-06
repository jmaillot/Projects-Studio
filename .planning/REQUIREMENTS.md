# Requirements — Milestone v3.22: Wiki UX Gaps & Flake Chase

*Milestone goal: Close the two deferred wiki UX gaps (search empty state, 404 breadcrumb), stabilize the two remaining known flake families (tfa-multi-factor T2, D-89 restore-instance pollDb), and resolve the WAL-visibility adapter finding on evidence — on top of the green 3371/0/32 baseline v3.21 established.*

**Constraints (milestone-wide):** zero new runtime dependencies, zero DDL, zero pin moves; suite baseline 3371 tests / 3339 pass / 0 fail / 32 skipped must hold or improve; wiki corpus byte-parity fence stays green (only the two localized 404 breadcrumbs may change HTTP bodies); flake work follows the v3.12/v3.13 root-cause-not-mask protocol (no retry masking, no assertion weakening, no timeout extension as a "fix"); the D-89 diagnosis and the WAL adapter remedy stay separate unless controlled tracing connects them.

## v3.22 Requirements

### Wiki UX

- [x] **WUX-01**: A wiki search that matches zero pages renders a localized (EN/FR) empty state in the search client: a polite live-region announcement that does not steal focus, a "no results for {query}" message naming the query, and an actionable recovery path (browse all pages); indexing, ranking and SPA localization are unchanged
- [x] **WUX-02**: A wiki 404 page (real HTTP 404, status unchanged) renders a breadcrumb whose home link is a named, same-language anchor (Home / Accueil) — never an empty anchor; all 64 successful page bodies stay byte-identical (only the two localized 404 breadcrumbs may change)

### Flake Stabilization

- [x] **FLK-01**: The tfa-multi-factor T2 case is stabilized test-only by deterministically replaying the exact TOTP code that T1 accepted while it is still within the verifier window (server-side clock control reaching the verifier process), proving the existing replay rejection fires — no code generation variance, no retry masking
- [x] **FLK-02**: The D-89 restore-instance pollDb timeout red is diagnosed with captured failure evidence on the unchanged storage baseline: the poll waits on the specific run's persisted snapshot milestone with a bounded deadline and actionable diagnostics (restore-stage failure vs observer failure vs stale read distinguished) — the fix is the smallest demonstrated correction, never an extended timeout; if evidence stays inconclusive, the red is retained as a named item and escalated, not declared fixed from green reruns

### Storage Adapter

- [x] **STO-01**: The Phase 147 WAL-visibility divergence is reproduced at the application level (or refuted) with a two-process controlled trace capturing effective journal modes, checkpoint result rows, and reader-snapshot state; the finding is documented with file:line evidence either way
- [x] **STO-02**: If (and only if) STO-01 reproduces a visibility defect attributable to the adapter, the smallest demonstrated adapter-level correction ships — writer-side post-commit checkpoint hook or equivalent proven SQLite connection policy, keeping the existing handle topology — with an independent fresh-reader test from a separate process (no test-triggered checkpoint, no writer-shutdown ordering), PostgreSQL behavior verified without porting SQLite checkpoint mechanics; if STO-01 refutes the defect, STO-02 resolves to "no adapter change required" with the evidence recorded

## Future Requirements (deferred)

- SEED-261203-7kp start/stop timer — dormant, trigger (logged-usage evidence) unmet; do not surface early
- SEED-261119-f3w domain admission rules — trigger (access-control/invite/SSO milestone) unmet
- TMPDIR=/dev/shm CI wiring for the backup-scheduler family — superseded by the 147 test-level fix; revisit only if STO-01 implicates environment capacity
- tfa-multi-factor T2 adapter-level finding — revisit only if FLK-01's diagnosis surfaces one beyond the test seam

## Out of Scope

- **Any change to wiki indexing, ranking, or SPA localization** — WUX-01 is feedback-on-empty only
- **Changing HTTP 404 status codes or the 64 successful wiki page bodies** — byte-parity fence holds
- **Blanket journal-mode switches (e.g. switching out of WAL) or per-write FULL checkpoints** — not a demonstrated-correct policy; checkpoint storms and pg-parity traps documented in PITFALLS.md
- **Extending the D-89 pollDb timeout or adding retries** — masking, per the milestone protocol
- **New runtime dependencies** — node:sqlite diagnostics are SQL-level; no alternative SQLite binding
- **DDL or pin moves** — baseline constraints carry over from v3.21

## Traceability

| Requirement | Phase | Status |
|-------------|-------|--------|
| WUX-01 | 148 | Complete |
| WUX-02 | 148 | Complete |
| FLK-01 | 149 | Complete |
| FLK-02 | 150 (diagnostic) + 152 (fix) | Complete — **diagnosed-and-retained** (diagnostics complete; no mechanism proven, red retained + escalated, never masked; see `.planning/phases/152-evidence-backed-remediation-conditional/152-DISPOSITION.md` §3) |
| STO-01 | 151 | Complete |
| STO-02 | 152 (conditional — collapsed to evidence-recording: STO-01 refuted) | Complete — **no adapter change required** (see `.planning/phases/152-evidence-backed-remediation-conditional/152-DISPOSITION.md` §2) |

Coverage: 6/6 v1 requirements mapped ✓ (no orphans, no duplicates)
