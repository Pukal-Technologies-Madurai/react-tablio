# Publishing React Tablio

`prepublishOnly` runs `npm run release:check`, which intentionally fails while `release-readiness.json` records blockers or lacks maintainer approval. Keep this guard in place until the exact release candidate has passed acceptance.

## Prepare a release candidate

1. Complete the acceptance work in [ROADMAP.md](ROADMAP.md) and update the feature inventory, docs examples, and changelog to match the shipped code. Record evidence in [RESEARCH.md](RESEARCH.md).
2. Run `npm ci` in the package and `npm ci` in `docs/` from a clean checkout. Run `npm run release:check`, `GRID_BROWSER_MATRIX=1 npm run test:browser`, `npm run test:compatibility`, `npm run test:regression` (tests and examples of older releases), `npm run test:install` (six separate projects), and `npm run test:e2e` from `docs/`. On PowerShell set `$env:GRID_BROWSER_MATRIX = '1'` before the browser command.
3. Inspect `npm pack --dry-run --json` and install the tarball in a fresh React consumer. Confirm imports from `@tablio/react`, its subpaths, and `@tablio/react/style.css`.
4. After maintainer acceptance, update `release-readiness.json`, choose the intended semver version with `npm version`, and rerun all checks against that exact version. Tag and push only after review.

## Changes to the public API

`npm run api:check` compares every entry point with `api-surface.json` and fails when a name is added, changed or removed. If the change is intended, run `npm run api:check -- --write`, commit the file and describe the change in `CHANGELOG.md`. If an older release's test now fails on purpose, add it to the `announced` list in `scripts/regression.mjs` and to the upgrade guide in the docs.

## Version notes and documentation

Do this for every version. `npm run release:check` fails if any of it is missing.

1. Add the notes to `CHANGELOG.md` under `## <version>: <title>`. The docs show them on the Release notes page.
2. Add the new version at the top of `docs/versions.json` with its date, title and the ids of the examples it adds or changes. Those examples get a "New" label and run live on its release page.
3. Archive the version that was latest until now: `npm run docs:archive -- <previous version> <its git tag or commit>`. This stores its docs in `docs/public/v/` for the version page, about 1 MB each. Commit the result.

## Publish

Sign in to the npm account or organization that owns the chosen package name (`npm login`, then `npm whoami`). Verify the name and permissions before publishing. Run `npm publish --access public --tag beta` for a prerelease, or without `--tag beta` for a stable version, from the package root with scripts enabled so `prepublishOnly` can enforce the gate. Check the registry page and install the published version in a fresh project. Publish the `docs/dist/` static site separately after its built version matches the package release.

No npm credentials are stored in this repository. Do not bypass the release check merely to make a publish command succeed.
