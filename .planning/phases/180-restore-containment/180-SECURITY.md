---
phase: "180"
slug: "restore-containment"
status: verified
threats_open: 0
asvs_level: 1
created: 2026-12-14
---

# Phase 180 — Security

> Per-phase security contract: threat register, accepted risks, and audit trail.

---

## Trust Boundaries

| Boundary | Description | Data Crossing |
|----------|-------------|---------------|
| archive `manifest.json` → filesystem paths | Archive is attacker-influenced (any `restore_operator` can upload one; archives can be re-minted offline). `manifest.files[].id`/`.path`/`.logo` flow into `path.join` for copy source, staging path, `DATA_DIR` destination | Untrusted strings → filesystem write paths |
| upload route → overwrite route | Upload/preview deliberately accept any parseable manifest (D-03); the overwrite run is the trust boundary — a refusal is a failed run row, not an upload rejection | Manifest → restore engine |
| scoped overwrite → instance DR | Two manifest shapes share one engine; the scoped gate must NOT reach the instance DR unit (legitimate `DATA_DIR`-relative ids) | Scoped gate isolation |
| canonical doc → EN/FR mirrors | Three files state one claim; a dropped clause in a translation misinforms one language's operators | Operator-facing contract prose |
| recorded replay → committed tree | Replay mutates a tracked production file mid-run; must end byte-identical to commit | Working-tree integrity |

---

## Threat Register

| Threat ID | Category | Component | Severity | Disposition | Mitigation | Status |
|-----------|----------|-----------|----------|-------------|------------|--------|
| T-180-01 | Tampering / EoP | workspace-branch blob plan (`export/restore.js`) | high | mitigate | `blobRowShape` gate before flag filter; `src`/`stage`/`dest` from validated `{prefix,id}` only; SC1 id-channel red pin + SC2 outside sentinel byte-identical | closed |
| T-180-02 | Tampering | project fragment blob plan (`export/restore.js`) | high | mitigate | Same gate at second builder; project-branch hostile-id case asserts keyed refusal + unchanged target doc | closed |
| T-180-03 | Tampering | prefix/flag disagreement | medium | mitigate | `restoreBlobFlagMismatch` refusal when prefix disagrees with `logo === true`; `dest` from validated prefix | closed |
| T-180-04 | Tampering | flag laundering (hostile flagged row) | medium | mitigate | Validation over all rows before `isFlaggedRow`; flagged-row case pins it | closed |
| T-180-05 | Information disclosure | hostile copy source (`src`) | medium | mitigate | `src` rebuilt as `path.join(stagingDir, shape.prefix, shape.id)`; SC3 mid-tx staging pin | closed |
| T-180-06 | Tampering | gate drift into DR unit / verifier / third call site | medium | mitigate | NCALL=3 source-count pin; static slices over `restoreInstanceUnit` and `streamVerifyArchive` assert no gate reference; instance suite green unmodified | closed |
| T-180-07 | Repudiation | upload vs overwrite asymmetry operator truth | low | accept | Deferred to 180-02 D-03 docs sentence (DEPLOY §9 + EN/FR mirrors) | closed (accepted→mitigated by docs) |
| T-180-08 | Repudiation | DEPLOY §9 asymmetry sentence accuracy | high | mitigate | Every claim traced to source lines; claim table in SUMMARY; hard-negative grep for upload-time-rejection phrasing | closed |
| T-180-09 | Repudiation | EN/FR wiki mirror parity | medium | mitigate | Canonical-first writing, four-claim enumeration, three-row claim table per mirror | closed |
| T-180-10 | Tampering | SC4 replay working-tree integrity | medium | mitigate | `git checkout HEAD --` restore, before/after sha256 equal (`76ea3b00…`), `git status --porcelain` empty asserted with exit-0 capture | closed |
| T-180-12 | Tampering | orphan `restore-swap-<runId>/` from refused manifest | low | mitigate | Workspace mkdirs hoisted below validation loop; project branch wraps plan build in try/catch calling `sweepSwap()`; both statically pinned | closed |
| T-180-SC | Tampering | npm/pip/cargo supply-chain installs | high | accept | Zero new dependencies this phase; no `package.json` change; validator uses module-local constants only | closed (accepted — surface unchanged) |

*Status: all closed · threats_open: 0*
*Severity: critical > high > medium > low — only open threats at or above `workflow.security_block_on` (high) count toward `threats_open`*
*Disposition: mitigate (implementation required) · accept (documented risk) · transfer (third-party)*

---

## Accepted Risks Log

| Risk ID | Threat Ref | Rationale | Accepted By | Date |
|---------|------------|-----------|-------------|------|
| AR-1 | T-180-07 | Nothing in 180-01 touches an upload path; the docs sentence is the operator-facing resolution | plan author (D-03) | 2026-12-14 |
| AR-2 | T-180-SC | No package-manager install occurs; supply-chain surface unchanged, so a blocking legitimacy checkpoint does not apply | plan author | 2026-12-14 |

---

## Audit Trail

### Security Audit 2026-12-14

| Metric | Count |
|--------|-------|
| Threats found | 12 |
| Closed | 12 |
| Open | 0 |

**Verification evidence (L1 grep-depth, ASVS 1):**
- `blobRowShape(` count in `export/restore.js` = 3 (definition :103 + workspace :2417 + project :1831) — matches T-180-06 pin
- uid-literal declaration count = 7 — unchanged (no second shape declaration)
- `restoreBlobFlagMismatch` = 1 keyed code present
- Docs sentence present in `docs/DEPLOY.md:1186-1187` with both keyed codes + instance-DR exemption; EN mirror carries the claim (5 hits); FR mirror parity verified by 180-02's claim table
- Independent corroboration: deep code review (no bypass, 0 critical) and scoped security-audit pass (fix holds; F1 residual is in `restoreImportAsNew` — a sibling builder OUTSIDE this phase's register, tracked as follow-up)
- Verification: `180-VERIFICATION.md` status passed, 10/10 must-haves

**Known residual — CLOSED by Phase 183 (2026-12-15):** F1 (`restoreImportAsNew` traversal read) and MED-01 (`repairFromSnapshot` raw-id trust) are both fixed — import-as-new gates every manifest row through `blobRowShape` (4th call site, count pin updated to 4) and repair validates pre-flag-filter; see `183-SECURITY.md` (threats_open: 0). F4's doc amend also landed in Phase 183 (§9 refusal-channel attribution corrected).
