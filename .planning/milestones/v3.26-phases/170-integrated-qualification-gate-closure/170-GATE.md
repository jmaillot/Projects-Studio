# 167-GATE — ordinary-gate attempt receipt

Candidate: `d7421c6733882569bd1b23b94895f5e13d1dfead` — uninstrumented ordinary gate (preflight clean, every opt-in unset).

## Attempt receipt

| command | exit | duration | raw stdout (sha256 prefix) |
| --- | --- | --- | --- |
| `npm run lint` | 0 | 10442ms | `lint-stdout.txt` `bf22859fff75…` |
| `npm run format:check` | 0 | 12158ms | `formatCheck-stdout.txt` `7bcad22291a2…` |
| `npm run build` | 0 | 4949ms | `build-stdout.txt` `caf32144814a…` |
| `npm test` | 0 | 561402ms | `test-stdout.txt` `2d4d40c41ec1…` |

Suite footer (native spec): tests 3576 / pass 3542 / fail 0 / skipped 34 / cancelled 0 (observed).

## Skip reconciliation

- Sealed reference: 33 names (`.planning/phases/160-evidence-intake-baseline-freeze/evidence/skip-reference/skip-multiset-33.txt`).
- Observed multiset digest: `7b68e6aaba297a218d50f7e9e25c7c5eec3c3b728d6a085eb53027b36e5be00e`.
- Allowance: `.planning/phases/170-integrated-qualification-gate-closure/evidence/skip-allowance.txt`.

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

Re-frozen baseline (167-10 judges this row): tests 3576 / pass 3542 / skip 34.
