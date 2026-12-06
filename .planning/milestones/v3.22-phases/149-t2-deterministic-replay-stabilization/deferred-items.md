# Deferred Items — Phase 149

> **v3.22 close-out resolution record (2026-12-06).** The item below is
> resolved-by-decision: ROUTED to the next milestone's suite-stabilization chase
> (v3.12/147 root-cause-not-mask protocol), alongside the three sibling transients
> (restore-overwrite :882, restore-overwrite :1003, uploadTooLarge 413). Retained here
> as the chase's starting evidence.

## Out-of-scope discoveries — ROUTED to next milestone 2026-12-06

1. **Pre-existing suite-contention port flake (groups-config-api.test.mjs:195)** — during the
   full-suite run (`test/*.test.mjs` at concurrency 2), the "dead-mapping survival" case failed
   once with `EADDRINUSE 127.0.0.1:35055`. The file passes in isolation (8/8, exit 0); it is
   untouched by this phase (scope fence: only test/tfa-multi-factor.test.mjs). Not fixed here;
   candidate for a future CI-stabilization phase.
  status: acknowledged
