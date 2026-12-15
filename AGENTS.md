# AGENTS.md — Projects-Studio

## Release tagging (mandatory for code-bearing pushes)

Rule: code-bearing pushes to `main` require a release tag; `.planning`-only
pushes are exempt — any change outside `.planning/` (docs/, AGENTS.md itself,
config) is code-bearing for tagging purposes. This is what triggers the Docker
publish job (`docker-publish` in `.github/workflows/ci.yml`) — without a `v*`
tag push, no image is published to `ghcr.io/jmaillot/projects-studio`.

### Rules

1. **One or more code-bearing commits pushed to `main` → one new tag before the session ends.**
2. Determine the next version from the latest existing tag:

   ```
   git tag --list 'v*' --sort=-v:refname | head -1
   ```

   - Fix / patch (bugfix, docs, CI, small tweaks): bump the patch level.
     Tags on this repo have no patch component (e.g. `v3.18`), so a patch
     bump produces `v3.18.1`, `v3.18.2`, …
   - New feature / update (new phases, new functionality, breaking change):
     bump the minor level → `v3.19`.
   - Never reuse or move an existing tag. If the intended tag already exists,
     go to the next free number.

3. Tag the commit that was pushed (not an older one). **Always tag by explicit SHA, never by `HEAD~1`/relative refs** — a relative ref silently tags the wrong commit if any docs/state commit landed after the release commit, producing a ghost CI run (v3.29.4 precedent, 2026-12-15):

   ```
   git tag -a vX.Y.Z -m "<one-line summary of what shipped>" <commit-sha>
   git push origin vX.Y.Z
   ```

4. Keep `package.json` `version` in sync with the new tag (patch or minor
   bump, matching the tag) — include it in the same change or a follow-up
   commit before tagging.
5. Confirm the publish ran: `gh run list --repo jmaillot/Projects-Studio --limit 1`
   — the `docker-publish` job must succeed. If it fails, report it; do not
   delete/retag unless the user asks.
