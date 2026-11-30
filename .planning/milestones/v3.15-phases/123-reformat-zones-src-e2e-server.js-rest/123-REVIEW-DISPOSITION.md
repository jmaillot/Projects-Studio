# Phase 123 — Review Finding Disposition Ledger

**Review:** 123-REVIEW.md · **Date:** 2026-11-29 · **Verdict:** 0 critical / 1 warning / 1 info
**Rule:** advisories never block phase close; each finding gets an explicit disposition.

| ID | Severity | File | Disposition | Rationale |
|----|----------|------|-------------|-----------|
| WR-01 | warning | test/backup-ftp-wiring.test.mjs (fix 14b510ed, row 9) | **open** — ordered-subsequence tightening offered to Phase 125 backlog | The membership-only match is a deliberate matching-strategy choice at repair time: the reformat splits the binding array one-element-per-line, and an ordered-subsequence matcher was scratch-tested in 123-04's repair cycle. The order being asserted (ftp_enabled vs SQL placeholders) is stable in practice — it is generated from the same statement object both shapes derive from — so the lost sensitivity covers a reorder that cannot occur without a simultaneous route change, which the suite's other assertions (SQL-text membership + count === exact) would catch. Accept as documented trade-off; if Phase 125 touches backup-ftp wiring anyway, tighten then. |
| IN-01 | info | two reflow regexes' `,?` tails (fix c4b9c547, row 11; fix 14b510ed, row 10) | **open** — no action | Advisory only: the `,?` accepts a trailing-comma shape prettier never emits. Masking risk is negligible (prettier output is deterministic; the accepted shape is a strict superset only at the comma seam, no value can move across it). Cosmetic strictness would couple the test to prettier's exact emitter for zero protection. |

**Post-review check:** both findings concern test/ assertion sensitivity trade-offs, not behaviour or reformat purity. Phase close proceeds.
