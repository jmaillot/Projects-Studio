---
phase: "183"
slug: "restore-read-path-containment"
status: verified
threats_open: 0
asvs_level: 1
created: 2026-12-15
---

# Phase 183 — Security

> Per-phase security contract: threat register, accepted risks, and audit trail.

---

## Trust Boundaries

| Boundary | Description | Data Crossing |
|----------|-------------|---------------|
| hostile archive manifest → restore read paths | A manifest row's declared `path`/`id` fields must never steer a filesystem read/copy outside `DATA_DIR` — same flat-shape contract as the overwrite path (phase 180), now covering import-as-new and repair | Archive manifest rows → fs read/copy targets |
| snapshot manifests → repairFromSnapshot | Self-produced today, but the invariant must be structural (validation), not circumstantial (trust in the producer) | Snapshot entry ids/paths → repair copy targets |
| docs ↔ actual refusal codes | Operator docs must name the refusal code that actually fires per channel (F4 was filed over exactly this misnaming class) | Docs claims vs code behavior |

---

## Threat Register

| Threat ID | Category | Component | Severity | Disposition | Mitigation | Status |
|-----------|----------|-----------|----------|-------------|------------|--------|
| T-183-01 | EoP/Info Disclosure | `restoreImportAsNew` blob-plan src from raw `row.path` (F1, export/restore.js:1107 pre-fix) — hostile manifest traversal row reads outside DATA_DIR, copies into FILES_DIR as a downloadable attachment | high | mitigate | `blobRowShape(row)` first statement in the blob-plan loop (:1110), pre-flag-filter; src/dest from validated prefix+id; refusal → staging sweep → `failWith` | closed |
| T-183-02 | Tampering | `repairFromSnapshot` raw `String(f.id)` find + raw `path.join(repairDir, snapEntry.path)` copy (MED-01, :1636/:1639 pre-fix) | medium | mitigate | Joins through the repair-local validator alias (:1654); WR-01 fix (93960b7a) validates pre-flag-filter — fail-closed for flagged hostile rows too | closed |
| T-183-03 | Tampering | flagged hostile-shape rows silently skipping in repair (WR-01, inverted D-01 ordering) | medium | mitigate | map-then-filter reorder: validator consult precedes flag check; structural + index-order test assertions | closed |
| T-183-04 | Info Disclosure | docs naming the wrong refusal code per channel (F4/WR-02) | low | mitigate | DEPLOY §9 rewritten with precise stage→code attribution (5884d48a); docs grep confirmed no other stale claims | closed |
| T-183-05 | Tampering | DR `blobFor` raw join (:3241) as residual unvalidated path | low | accept | Reviewer traced the full exploit chain: unreachable from archive input — dies at extraction completeness (:2835); DR-only scope per D-10; exemption documented honestly (correcting the 180-review's stated mechanism) | closed (accepted) |
| T-183-SC | Tampering | npm/pip/cargo installs | high | mitigate | Zero new dependencies; no installs | closed |

*Status: all closed · threats_open: 0*

---

## Accepted Risks Log

| Risk ID | Threat Ref | Rationale | Accepted By | Date |
|---------|------------|-----------|-------------|------|
| AR-1 | T-183-05 | DR `blobFor` raw join is unreachable from archive input (extraction completeness refuses traversal entry names before any read); DR-only surface, statically pinned | orchestrator (IN-02 disposition) | 2026-12-15 |
| AR-2 | IN-01 | NCALL static count pin is gameable via the validator alias by future consumers — accepted convention matching phase 180's pin discipline; cheap hardening suggested for a future phase | orchestrator | 2026-12-15 |

---

## Audit Trail

### Security Audit 2026-12-15

| Metric | Count |
|--------|-------|
| Threats found | 6 |
| Closed | 6 |
| Open | 0 |

**Verification evidence (L1 grep-depth, ASVS 1):**
- Live grep: exactly 4 `blobRowShape(` call sites; NCALL pin asserts 4; DR (`restoreInstanceUnit`) and verifier (`streamVerifyArchive`) negative slices green
- Behavioral proof: hostile-archive e2e test passes live (sentinel byte-identical, no blob copy, keyed refusal, staging swept)
- Repair alias confirmed a pure rebinding of the same validator (no second implementation)
- SC4 replay content-verified: pre-fix `13b3030a` gate-signature count 0, child `da0c95c2` count 1; sha256 byte-identity restore
- Deep code review: 0 critical; WR-01/WR-02 fixed (93960b7a, 5884d48a); suite 12/12 after fixes, NCALL pin intact
- Verification: 183-VERIFICATION.md status passed, 4/4 must-haves; SEC-02 extension satisfied
