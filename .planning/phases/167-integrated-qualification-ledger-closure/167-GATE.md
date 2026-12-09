# 167-GATE — ordinary-gate attempt receipt

Candidate: `c41da9907b2050ca326ab3185ecbe36376e22472` — uninstrumented ordinary gate (preflight clean, every opt-in unset).

## Attempt receipt

| command | exit | duration | raw stdout (sha256 prefix) |
| --- | --- | --- | --- |
| `npm run lint` | 0 | 10017ms | `lint-stdout.txt` `c4c0ab1ecb82…` |
| `npm run format:check` | 0 | 12428ms | `formatCheck-stdout.txt` `c736ce1ed09a…` |
| `npm run build` | 0 | 4944ms | `build-stdout.txt` `50c3fe0a6bde…` |
| `npm test` | 0 | 536308ms | `test-stdout.txt` `5e84b896ee5a…` |

Suite footer (native spec): tests 3528 / pass 3494 / fail 0 / skipped 34 / cancelled 0 (observed).

## Skip reconciliation

- Sealed reference: 33 names (`.planning/phases/160-evidence-intake-baseline-freeze/evidence/skip-reference/skip-multiset-33.txt`).
- Observed multiset digest: `7b68e6aaba297a218d50f7e9e25c7c5eec3c3b728d6a085eb53027b36e5be00e`.
- Allowance: `.planning/phases/167-integrated-qualification-ledger-closure/evidence/skip-allowance.txt`.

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

Re-frozen baseline (167-10 judges this row): tests 3528 / pass 3494 / skip 34.
