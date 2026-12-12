# 167-GATE — ordinary-gate attempt receipt

Candidate: `da66fe9e7a4c1985524d3421f2e633cc03c1f6d5` — uninstrumented ordinary gate (preflight clean, every opt-in unset).

## Attempt receipt

| command | exit | duration | raw stdout (sha256 prefix) |
| --- | --- | --- | --- |
| `npm run lint` | 0 | 10657ms | `lint-stdout.txt` `6000b8013c8c…` |
| `npm run format:check` | 0 | 12440ms | `formatCheck-stdout.txt` `2e152a3f2990…` |
| `npm run build` | 0 | 4984ms | `build-stdout.txt` `9ce40d782186…` |
| `npm test` | 0 | 575860ms | `test-stdout.txt` `4b6fb96321b1…` |

Suite footer (native spec): tests 3648 / pass 3614 / fail 0 / skipped 34 / cancelled 0 (observed).

## Skip reconciliation

- Sealed reference: 33 names (`.planning/phases/160-evidence-intake-baseline-freeze/evidence/skip-reference/skip-multiset-33.txt`).
- Observed multiset digest: `7b68e6aaba297a218d50f7e9e25c7c5eec3c3b728d6a085eb53027b36e5be00e`.
- Allowance: `.planning/phases/175-integrated-gate-re-freeze-release/evidence/skip-allowance.txt`.

- ADDED (named in the allowance): pg matrix (163-05 CR-01): a crashed restore — the claim joined to its OWN running row, heartbeat stale — heals in ONE boot on pg
- ADDED (named in the allowance): pg matrix (163-05 WR-03/CR-01): a LIVE claim survives boot untouched on pg and the same process reaps it once stale
- REMOVED (named in the allowance): pg matrix: restore_runs + restore_lock exist on pg; stale sweep interrupts running rows and releases the lock (89-02)

## Hygiene

| command | result |
| --- | --- |
| lint | exit 0 |
| formatCheck | exit 0 |
| build | exit 0 |
| test | exit 0 |

## D-06 flake attestation

**EMPTY** — claimed separately from the skip multiset: the gate's own observed run shows zero failure marks and zero cancellations, so no new flake signature is attested by this gate.

Re-frozen baseline (167-10 judges this row): tests 3648 / pass 3614 / skip 34.
