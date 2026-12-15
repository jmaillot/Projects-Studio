# Roadmap: Projects-Studio

## Milestones

- 🚧 **v3.30 SEC-06+ Medium/Low Campaign** (started 2026-12-15) — close the remaining 20 confirmed findings of security audit `projects-studio-run-1` (source `bbcac375`): 9 medium + 11 low across 5 surfaces, each with a regression test that fails without the fix. 6 phases (185–190).

- ✅ **v3.29 Security High Fixes** (shipped 2026-12-15) — fix every confirmed finding of security audit `projects-studio-run-1` (source `bbcac375`): the 5 high findings plus all audit/review residuals, each with a regression test that fails without the fix. 6 phases (179–184), 9 plans, releases `v3.29.3` + `v3.29.4`. **Details:** [milestones/v3.29-ROADMAP.md](milestones/v3.29-ROADMAP.md)

- ✅ **v3.28 Zero Open** (shipped 2026-12-13) — close without exception every remaining open or poorly-sealed point; `audit-open` structurally empty at close. 3 phases, 14 plans, release `v3.28.0`. **Details:** [milestones/v3.28-ROADMAP.md](milestones/v3.28-ROADMAP.md)

- ✅ **v3.27 Everything Carried** (shipped 2026-12-12) — carried workstreams discharged, timer shipped, FLK-03/D89-01 dispositions, gate re-freeze. Release `v3.27.0`. **Details:** [milestones/v3.27-ROADMAP.md](milestones/v3.27-ROADMAP.md)

## Phases

- [ ] **Phase 185: MCP Residual Gates** — archived-workspace gate parity, raw-doc projection redaction, session-registry document retention + caps (MED-01..03)
- [ ] **Phase 186: Doc-PUT + Merge Integrity** — notif attribution forgery, allowInviteGuests/guest-scope bypasses, foreign file-id merge (MED-04 + LOW-01..03)
- [ ] **Phase 187: Auth Surfaces** — login throttle keying + scrypt DoS amplification, armed-boot operator verification gate, recovery-code salting (MED-05..06 + LOW-04)
- [ ] **Phase 188: Push + Email Hygiene** — test-route held-send cap, sender-spoof, status oracle, unbounded await, endpoint IP screening, stale email claim (MED-07..08 + LOW-05..08)
- [ ] **Phase 189: Upload Retention + Timer Gate** — bounded file retention, timer route project-perm tier (MED-09 + LOW-09)
- [ ] **Phase 190: Campaign Close** — integrated gate, disposition reconciliation, zero confirmed findings left, release

**Plans**: TBD

## Backlog

- **Needs-validation leads**: the 8 deployment-sensitive leads (XFF throttle key, oidcStart redirect_uri, pgTx semantics, revision-guard atomicity, buildGateRow, trust-proxy compose, member-color style, webhook claim overlap) — parked pending owner deployment observations.
