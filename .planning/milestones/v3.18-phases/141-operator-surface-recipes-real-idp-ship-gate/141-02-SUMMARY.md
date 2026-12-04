# Plan 141-02 Summary — Live Smoke (VERIFY-02) Executed, Both Providers PASS

**Date:** 2026-12-03 · **Status:** complete · **Commits:** `815a7abe` (Task 1), `b254aae0` (owner evidence), `cefc8ac2` (verdict + handoff)

## What was done

1. **Task 1 — checklist** (`815a7abe`): wrote the self-contained, redaction-safe `141-SMOKE.md` (43 `[[FILL:` cells, front-matter `awaiting-owner-run`, no pre-filled observed value, no `idp=generic` literal).
2. **Task 2 — owner-run smoke (blocking human checkpoint):** the owner performed both live sign-ins in a real browser; the agent never touched credentials.
3. **Task 3 — audit:** 0 `[[FILL:` markers survive; both `VERIFY-02:` verdicts PASS; gate B (plan §verify.automated) passes verbatim; leak scan clean.

## Environment used (throwaway, since torn down)

- **Authentik 2025.10.4** at `http://127.0.0.1:9000`, app `gr8r-smoke`, custom scope mapping `gr8r email (verified)` (`email_verified: True`) applied **before** any run, `sub_mode: hashed_user_id`.
- **Google OAuth web client** (owner's Cloud project), issuer `https://accounts.google.com`.
- gr8r run twice from the repo worktree with throwaway `DATA_DIR`, `APP_URL=http://127.0.0.1:3000` (generic mode, `secret` mode both providers).
- **Execution-time deviation (documented):** the id_token is exchanged server-to-server and never reaches the browser, so a local token sink (`/tmp/gr8r-smoke/sink.mjs`, outside the repo, no product code touched) was registered as a second redirect URI on each client to print the redacted claim fields. The owner ran both sink sign-ins personally.
- Teardown after evidence: containers + volumes removed, `/tmp/gr8r-smoke` deleted, ports freed.

## Results (detail lives in `141-SMOKE.md` — link, don't duplicate)

| Provider | Happy path | Issuer triple | `email_verified` | Outcome |
|---|---|---|---|---|
| Google | signed in | byte-identical (`https://accounts.google.com`) | boolean `true` | JIT-provisioned bare account → workspace gate (designed post-JIT state) |
| Authentik | signed in | byte-identical (path issuer, trailing slash) | boolean `true` | linked existing account, no JIT duplicate |

Boot lines: `oidc: mode=secret idp=generic` observed for both configurations. Both identity-resolution branches (link + JIT) exercised — no `(c)` product defect; **the phase does not stop**.

## Operator-setup obstacles (class (a), recorded, not product)

- Authentik first boot left `akadmin` with an unusable password hash (`AUTHENTIK_BOOTSTRAP_PASSWORD` not applied) — "invalid credential" before any gr8r involvement; fixed at IdP level.
- Google unverified-app consent + test-user invite — expected Testing-audience friction.

## Redaction note

One redaction pass was needed **before** commit: the owner's initial paste contained full email values; per the artifact's own rules they were replaced with `…(len)` forms prior to `b254aae0`. Post-commit scan (gate B + email regex) is clean.

## Untouched by design

`oidc.js` / `server.js` beyond the already-shipped D-141-14 fix · `docs/` byte-identical · `REQUIREMENTS.md` / `ROADMAP.md` not edited by this plan · `docs/draft-sso-generic-idp.md` still untracked-accepted. [Phase 142 W1: the draft moved to `.planning/research/draft-sso-generic-idp.md`; WIKI-01 green by absence.]

## Next

Run the phase verifier (goal-backward) → `141-VERIFICATION.md` must add `## Live smoke (VERIFY-02)` linking `141-SMOKE.md` (link, never duplicate), record date + JM, repeat the two one-liners. Only then tick `141-02-PLAN.md` in ROADMAP and close Phase 141.
