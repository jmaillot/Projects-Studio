# Deferred Items — Phase 149

## Out-of-scope discoveries

1. **Pre-existing suite-contention port flake (groups-config-api.test.mjs:195)** — during the
   full-suite run (`test/*.test.mjs` at concurrency 2), the "dead-mapping survival" case failed
   once with `EADDRINUSE 127.0.0.1:35055`. The file passes in isolation (8/8, exit 0); it is
   untouched by this phase (scope fence: only test/tfa-multi-factor.test.mjs). Not fixed here;
   candidate for a future CI-stabilization phase.
