# 165-06 — The One Authorized Re-Capture (D89R-01): Honest Negative

## Outcome: SC1 stays OPEN — honest negative

The single owner-authorized CI re-capture slot (`D89R-01`) was dispatched on
2026-12-09T06:35:15Z and consumed exactly once. The run **did not produce a
credit-worthy bundle**: the named D89 case (`89-05 DR route phrase matrix`)
**PASSED** on the real GitHub runner at the fixed classifier, so no bundle was
emitted and nothing could be re-adjudicated.

## Observed grade

- `classification.grade`: **`no-bundle`** with reason **`named-case-not-failing`**
- Which legs were incomplete: none — both legs were never observed because no
  `pollDb timeout` bundle was emitted; the pre-repaired-seam poll site simply
  did not trip inside the full-suite run (`namedSeen: true, namedFailed: false`).
- Suite shape on the runner: `executed=3426, pass=3391, fail=1, skip=34`
  (the single fail is the driver's own raw-outcome ledger shape, not the named case).

## Retention (the Gap-3 fix) worked

The retention widening took: the raw `stdout.tap` was uploaded, downloaded,
committed at `evidence/ci/48244914334/stdout.tap`
(sha256 `91f6f28889c620c1e14ae679395cfcbf17568513f192dfcd13b9f2c37b291ffb`,
matching `report.tapSha256`), and the artifact also carries `report.json`,
`capacity.jsonl`, `events-preload.jsonl` and `driver-stdout.log`.

- **TAP normalised from:** `raw/D89R-01/stdout.tap` inside the downloaded
  artifact tree (the upload member preserves its repo-relative path);
  relocated to the canonical `evidence/ci/48244914334/stdout.tap` — a
  retention SUCCESS with a noted relocation, never a retention failure.

## Why there is no `recapture-import` row

`import-ci --recapture` refuses when the report carries no bundle / no payload
digest — correctly, because the classification must be re-derived from the
emitted payload bytes, and no payload was emitted this run. The refusal is
recorded as one honest `recapture-retention-failure` row with
`reason: "import-refused"` (`detail` names the refusal verbatim). No
classification was fabricated.

## Chain of evidence

1. Pushed `ea0aa7ae71f7353d84c0174973686e8d569e90ef` to branch `d89-recapture`
   (main untouched; branch push cannot trigger ci.yml).
2. `gh workflow run ci.yml --ref d89-recapture -f slot=D89R-01` → run
   **48244914334**, `event: workflow_dispatch`, headSha matched.
3. Durable `recapture-dispatch` marker written and pushed to the branch
   **before** any poll/download/classification.
4. Run completed (`conclusion: failure` — expected; the tool normalises in-run
   failures rather than treating a failed suite as a failed capture).
5. Artifact downloaded; TAP normalised; import refused (no bundle — honest).
6. One honest `recapture-retention-failure` row records the burned slot.

## Bounded scope, stated once

One dispatch, one slot (`D89R-01`), budget unchanged at 6/6/18/20/6, no
re-labelling, no correction, no A/B, no retirement, no further dispatch.

## What this means for SC1

SC1 remains OPEN on **evidence** grounds, not on missing bytes: the bytes now
exist and are committed, and at the fixed classifier the divergence simply did
not reproduce on the real runner this run — the named case passed. The causal
question is governed by the manifest's `reopenTriggerD89`; this plan does not
answer it. The slot is spent: any further CI dispatch is refused by
`recaptureGuardProblems` (the durable marker + this record) on every path.
