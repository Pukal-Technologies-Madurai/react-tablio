# Contributing to Tablio

Thanks for helping. Bug reports, docs fixes, examples and code are all welcome.

## Before you start

- **Bugs**: open an issue with a reproduction first, unless the fix is a one-liner.
- **Features**: open a feature request and agree the API before writing code. Larger features are planned on the [roadmap](../ROADMAP.md) and in milestones.
- **Questions**: use [GitHub Discussions](https://github.com/Pukal-Technologies-Madurai/react-tablio/discussions).

Issues labelled `good first issue` are small and self-contained. `help wanted` issues are larger, and the maintainers will help.

## Setup

Node.js 20 or later.

```bash
git clone https://github.com/Pukal-Technologies-Madurai/react-tablio.git
cd react-tablio
npm install
npm test               # unit and React integration tests
npm run typecheck      # checks the .d.ts files and TypeScript examples
npm run test:browser   # Playwright scenarios (needs: npx playwright install)
npm run size           # bundle size per entry point, checked against budgets
npm run benchmark:browser -- --quick   # performance budgets
```

Docs site:

```bash
cd docs
npm install
npm run dev
```

## Project layout

| Path | What lives there |
|---|---|
| `src/*.js` named in `package.json` | Public entry points. Most only re-export; keep their exports stable. |
| `src/core/` | Pure data engine, without React: sorting, filtering, grouping, pivot, aggregation, edit sessions |
| `src/hooks/` | State hooks shared by the grid and `/headless` |
| `src/grid/` | Behavior of `DataGrid`: `useGrid.js` holds the state and layout; keyboard, clipboard, dragging and saved views have their own files |
| `src/components/` | What `DataGrid` renders: header, body, rows, cells, toolbar, paging, editor |
| `src/plugins/` | Ready-made plugins |
| `src/*.d.ts` | Public TypeScript types. Update them with any API change. |
| `test/` | Node test runner + jsdom tests |
| `browser-tests/` | Playwright tests in Chromium, Firefox and WebKit |
| `benchmarks/` | Browser performance benchmarks and budgets |
| `docs/` | Documentation site (Vite + React) |

## Pull requests

1. Branch from `main`.
2. Add tests for the behaviour you change. Bug fixes need a test that fails without the fix.
3. Keep the public API backward compatible unless the change was agreed in an issue.
4. Update `src/*.d.ts`, the docs and the `Unreleased` section of `CHANGELOG.md`.
5. Check keyboard use for any UI change: every action must work without a mouse.

CI runs the tests on Node 20, 22 and 24 with React 18 and 19, plus browser tests, the bundle-size check and the performance budgets.

## Code style

- Plain modern JavaScript in `src/`, with types in the matching `.d.ts` file.
- No new runtime dependencies without discussion. The grid has none apart from React.
- Prefer small pure functions in the engine; keep React-specific code in the components.

By contributing you agree that your contributions are licensed under the MIT license, and that you will follow the [Code of Conduct](CODE_OF_CONDUCT.md).
