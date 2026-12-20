
## Discovered during 191-01 (2026-12-18)

- **Pre-existing test failure (out of scope, not fixed):** `test/release-identity.test.mjs:77` — "every relative link in every CHANGELOG section resolves from the repo root" fails: 3 CHANGELOG.md links reference `.planning/v3.30-MILESTONE-AUDIT.md`, which archive commit `b6cfeef4` ("docs: archive v3.30 milestone phases (185-190) to milestones/v3.30-phases") moved to `.planning/milestones/v3.30-MILESTONE-AUDIT.md`. Verified pre-existing: file already absent at plan base `ddfea806`; existed at `b6cfeef4^`. Fix when addressed: update the 3 CHANGELOG.md links to `.planning/milestones/v3.30-MILESTONE-AUDIT.md` (or re-point per the archive convention used by earlier milestones' sections). Suite context: 3843 tests / 3805 pass / 1 fail / 37 skipped.
  status: acknowledged
