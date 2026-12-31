# Product and release roadmap

React Tablio is an independent React data grid. Its strongest current position is a composable, typed React API with virtual rows and columns, a separate headless data engine, bounded remote loading, optional worker processing, and opt-in charts. It is not an AG Grid API replacement. AG Grid's public site describes a wider feature set, multiple framework integrations, theme tooling, and integrated charts; this repository should make narrower claims that can be demonstrated and measured.

The tracked [feature inventory](feature-coverage.json) currently records 56 implemented, five partial, and three missing contracts. The [documentation site](docs/) now publishes that status and links implemented features to live examples or the API reference. That inventory is a planning tool, not a market parity score.

## Next implementation priorities

1. **After the first beta:** test with NVDA and on a real phone (steps in [ACCESSIBILITY.md](ACCESSIBILITY.md)), and fix what that finds. Frame-time and edit budgets are set (see `benchmarks/budgets.json`); add memory and live-update budgets once reference hardware is chosen.
2. ~~Excel and print/PDF~~ shipped in 0.5.0 as the optional `/excel` and `/print` entry points. Styled and multi-sheet Excel export are still open.
3. ~~Variable row heights~~ shipped in 0.4.0 as `getRowHeight`. Automatic measurement of row content is still open.
4. **Only when an application needs them:** spans, disjoint ranges, full-row editing and chart authoring. Server grouping, trees, pivots, live updates and remote master-detail shipped in 0.7.0, and right-to-left layout in 0.8.0. Define stable protocols and cancellation behavior before UI work.

## Release acceptance

Publish a prerelease only after the code, docs site, packed consumer, and hosted CI checks pass for the exact version being shipped. Keep unsupported features explicit in the docs and release notes. A stable release additionally requires completed manual accessibility acceptance, measured performance budgets, migration guidance, maintainer acceptance of the supported scope, and an npm account with publishing rights. Keep `release-readiness.json` and `prepublishOnly` blocking publication until those conditions are evidenced.

Documentation and comparisons: [AG Grid product overview](https://www.ag-grid.com/), [AG Grid React docs](https://www.ag-grid.com/react-data-grid/), [React Tablio research log](RESEARCH.md).
