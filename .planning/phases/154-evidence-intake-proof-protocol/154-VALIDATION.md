---
phase: "154"
slug: "evidence-intake-proof-protocol"
# status lifecycle: draft (seeded by plan-phase) → validated (set by validate-phase §6)
# audit-milestone §5.5 distinguishes NOT-VALIDATED (draft) from PARTIAL (validated + nyquist_compliant: false) (#2117)
status: draft
nyquist_compliant: false
wave_0_complete: false
created: "2026-12-06"
---

# Phase 154 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

Derived from [154-RESEARCH.md](./154-RESEARCH.md) §Validation Architecture. Docs-only phase: artifact checks instead of runtime sampling under D-08. No Wave 0 tests/fixtures; no test, lint or build execution — the ordinary-gate command is cited only, never run in this phase.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | none — Markdown artifact checks (`test -f` / `grep -F` in `<automated>` blocks) |
| **Config file** | none — Wave 0 installs nothing |
| **Quick run command** | task-local `<automated>` shell block |
| **Full suite command** | cited ordinary gate only (3384/3351/0/33, exit 0 — inherited from Phase 153 @ `feefd23b`, not run here) |
| **Estimated runtime** | ~1 second per artifact check |

---

## Sampling Rate

- **After every task commit:** Run the task's `<automated>` artifact checks
- **After every plan wave:** Re-run all `<automated>` blocks + `git diff --check` + evidence-path allowlist check
- **Before `/gsd-verify-work`:** All artifact checks green; no non-planning drift
- **Max feedback latency:** ~1 second

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Threat Ref | Secure Behavior | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|------------|-----------------|-----------|-------------------|-------------|--------|
| 154-01-01 | 01 | 1 | FLK-07 | T-154-* | Evidence integrity: provenance from archives, unknowns labeled, no raw CI dumps | artifact | FLK-03 record + PROTOCOL.md assertions in plan `<automated>` | ✅ | ⬜ pending |
| 154-01-02 | 01 | 1 | FLK-07 | T-154-* | Evidence integrity: link-not-copy provenance for all five records | artifact | Record inventory/shape + archive-link assertions in plan `<automated>` | ✅ | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

**Gate rows (from RESEARCH.md Validation Architecture):**

| FLK-07 gate | Method and pass condition | Sampling |
|---|---|---|
| Record inventory and shape | Enumerate exactly the six named Markdown files; each record has all six headings in order, `open`, the single full anchor and a real archive link; no claimed new attempt or terminal classification. `test -f`/`grep -F` + link target checks. | After writing records; repeat at phase gate. |
| Provenance and imported gate | Read each against linked source; FLK-05 both reds, FLK-06 attributed run pair, UPL-01 still unknown, gate measurement SHA (`feefd23b`) distinct from anchor (`91f0fc8f`), named skip and totals intact. Unknown metadata labeled, not guessed. | Manual review at phase gate. |
| Proof/handoff contract | Protocol: exact four class labels, matched proof, no masking, 20/20 fresh, first-attempt retention, earlier-of diagnosis cap, immediate owner checkpoint, conditional negative-result closure; downstream citation obligation without authoring future plans. | Manual review at phase gate. |
| Scope | `git diff --check` + Git diff/status against phase entry; evidence-path allowlist, unrelated files untouched, no non-planning drift. | Before commit and at phase gate. |

---

## Wave 0 Requirements

Existing infrastructure covers all phase requirements — no Wave 0 tests or fixtures (docs-only phase, D-08).

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Provenance matches archived source | FLK-07 | Judgment-based comparison against 149/150/151 routing records, 152-RESEARCH/DISPOSITION | Read each record against its linked archive; confirm signatures not paraphrased-away |
| Protocol rules faithful to D-09..D-15 | FLK-07 | Prose fidelity, no executable contract | Read PROTOCOL.md against locked decisions; confirm no renegotiation wording |

---

## Validation Sign-Off

- [ ] All tasks have `<automated>` verify or Wave 0 dependencies
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 0 covers all MISSING references — N/A (no Wave 0)
- [ ] No watch-mode flags
- [ ] Feedback latency < 1s
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
