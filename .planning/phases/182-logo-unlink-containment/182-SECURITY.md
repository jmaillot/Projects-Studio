---
phase: "182"
slug: "logo-unlink-containment"
status: verified
threats_open: 0
asvs_level: 1
created: 2026-12-15
---

# Phase 182 — Security

> Per-phase security contract: threat register, accepted risks, and audit trail.

---

## Trust Boundaries

| Boundary | Description | Data Crossing |
|----------|-------------|---------------|
| client doc-PUT → stored `data.logo` | A workspace member could plant `logo.file: '../victim'` via the whole-doc PUT (mergeClientDoc wholesale clone) — the stored logo must be server-owned on the write path | Client JSON → persisted doc |
| stored `logo.file` → filesystem unlink | Four unlink sites (delete route, upload replace, owner workspace DELETE, governance delete) resolve `logo.file` into `LOGOS_DIR` paths — a hostile stored value must not unlink outside `LOGOS_DIR` | Stored string → fs.unlink target |
| logo GET → filesystem read | The read route must stay contained for the same stored value (unified onto the same resolver) | Stored string → fs.read target |

---

## Threat Register

| Threat ID | Category | Component | Severity | Disposition | Mitigation | Status |
|-----------|----------|-----------|----------|-------------|------------|--------|
| T-182-01 | Tampering | delete-route unlink `server.js:15683` (pre-fix) | high | mitigate | `containedLogoPath` gate; sentinel survives; keyed `logoNotFound` preserved | closed |
| T-182-02 | Tampering | upload-replace unlink `:15626` (pre-fix) | high | mitigate | Same resolver; replace lifecycle unchanged | closed |
| T-182-03 | Tampering | owner workspace DELETE unlink `:13765` (pre-fix) | high | mitigate | Same resolver; workspace logo cleanup unchanged | closed |
| T-182-04 | Tampering | governance delete unlink `:10287` (pre-fix) | high | mitigate | Same resolver, operator-gated, identical semantics | closed |
| T-182-05 | Tampering | client introduces/re-points `data.logo` via doc PUT | high | mitigate | SC3 pin `next.data.logo = stored?.data?.logo` in docFromClient (`:5544`), pin-variant (0 strips); logo routes write via updateDoc directly, unaffected | closed |
| T-182-06 | Tampering | hostile `logo.file` planted via archive restore | medium | mitigate | Restore flows are server-side mutations of stored docs; the resolver gates the unlink regardless of origin (IN-01 doc gap noted) | closed |
| T-182-07 | Info Disclosure | refused unlink invisible to operators | low | mitigate | WR-01 fix (`16fa63e5`): logWarn with length+shape-class descriptor (no raw value, no log-injection surface) at all four sites | closed |
| T-182-08 | Tampering | symlink inside logos/ followed by read path | low | mitigate | Phase 184 (184-01 task 2, e6624dd8): `containedReadableLogoPath` — lstat symlink refusal + realpath containment inside realpath(LOGOS_DIR) on the GET read only; `containedLogoPath` stays pure-string so unlink semantics are untouched; red-first cell (sentinel served → identical 404) | closed |
| T-182-09 | Tampering | logo GET route uncontained | medium | mitigate | GET unified onto the same resolver (`:15671`) — one contained resolver shared by every consumer | closed |
| T-182-10 | DoS | over-refusal breaking legitimate lifecycle | medium | mitigate | SC2 live: upload serves, delete/replace/deletion cleanup unchanged (37/37 → 38/38 post-WR-01) | closed |
| T-182-SC | Tampering | npm/pip/cargo installs | high | mitigate | Zero new dependencies; no installs | closed |

*Status: all closed · threats_open: 0*

---

## Accepted Risks Log

| Risk ID | Threat Ref | Rationale | Accepted By | Date |
|---------|------------|-----------|-------------|------|
| AR-1 | T-182-08 | RESOLVED in phase 184 (184-01 task 2, e6624dd8) — read path now symlink-refusing + realpath-contained; no longer accepted. | orchestrator (WR-02 disposition) | 2026-12-15 |
| AR-2 | IN-02 | RESOLVED in phase 184 (184-01 task 4) — logo capture moved inside the deletion tx on both workspace-delete paths; no longer accepted. | orchestrator | 2026-12-15 |

---

## Audit Trail

### Security Audit 2026-12-15

| Metric | Count |
|--------|-------|
| Threats found | 11 |
| Closed | 11 |
| Open | 0 |

**Verification evidence (L1 grep-depth, ASVS 1):**
- `containedLogoPath` defined exactly once (`server.js:15613`), wired at all four unlink sites + GET; zero direct `path.join(LOGOS_DIR, logo.file)` remnants (verifier, live tree)
- SC3 pin-variant confirmed (0 strips); mergeClientDoc/docForClient untouched; logo routes unaffected
- SC4 content-resolution re-verified live: pre-fix `24276d53` count 0, child `de95db7d` count 1; red transcripts recorded verbatim; sha256 byte-identity restore
- Live suites: logo-containment 8/8; combined logo+workspace+governance 38/38; full suite 3714/3680/0 post-WR-01
- Deep code review: 0 critical; WR-01 fixed, WR-02/IN-01/IN-02 dispositioned (see 182-REVIEW-DISPOSITION.md)
- Verification: 182-VERIFICATION.md status passed, 7/7 must-haves; SEC-05 satisfied
