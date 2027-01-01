# Changelog

## 0.9.0: Release candidate

The API is complete for 1.0. If nothing serious is found, 1.0 will be the same code. Please try it in your project and [report what you find](https://github.com/Pukal-Technologies-Madurai/react-tablio/issues).

- Fixed: the name of the total in a header ("Sum") had too little contrast in the light theme. Nothing else in the grid changed since 0.8.0.
- The public API is now written down in `api-surface.json`, and a check fails when a name is added, changed or removed by accident. `@tablio/react/formulas` stays experimental.
- The tests and examples of every release since 0.2 now run against the new version. Nothing was removed. The differences you may notice are in the new [upgrade guide](https://pukal-technologies-madurai.github.io/react-tablio/migration/).
- The package is installed and used in six separate projects before a release: Vite with React 18 and 19, pnpm, webpack, Next.js, and Node.js with `require`.
- Documentation: every example has a JavaScript version, common mistakes, related pages and an "Edit online" button. New pages: components, comparison, upgrade guide, roadmap and community. New example: an inventory list.
- The documentation site has a glass effect that you can turn up from 1 to 100, with ten backgrounds.

Still open before 1.0: tests by hand with screen readers and on real phones.

## 0.8.0: Accessibility and languages

- Right to left: the whole grid turns around with `direction="rtl"`, with an Arabic or Hebrew `locale`, or when the page is right to left. Arrow keys, dragging, resizing, menus and pinned columns follow what people see. `pinned: 'left'` means the start edge there.
- Languages: the new `@tablio/react/locales` has Arabic, German, Spanish, French, Hebrew, Hindi and Tamil for the new `locale` prop of `DataGrid` and `FilterBuilder`. A locale can hold whole sentences with plural forms, and sets the number format of the toolbar and paging bar. The translations still need a review by native speakers.
- Keyboard: Tab in an editor saves and moves to the next cell. Ctrl/Cmd+A selects all rows, Alt+Enter opens details, and Up from the first row goes to the header.
- `tabNavigation="exit"` lets Tab leave the grid instead of going through every cell.
- Screen readers: changed sorting and opened or closed details are now announced. More texts can be translated, such as the default name of the grid.
- Fixed: dragging a column, row or fill handle now ends where the pointer is released, also when a busy browser skips the last moves.
- Fixed in Safari: header text could be selected while dragging.
- New documentation: an accessibility and languages guide, two examples, and a checklist for testing by hand in `ACCESSIBILITY.md`.
- The documentation site has real page addresses, a sitemap and a description for every page, so search engines can find it. Old links with `#` still work.

Not done: nobody has tested the grid with NVDA, VoiceOver or TalkBack, or on a physical phone.

**Changed behavior:** before, Tab in an editor was left to the browser, and Up in the first row did nothing. On a page that is right to left, grids now turn around too; pass `direction="ltr"` to keep the old layout. The first-row and Tab changes need no code.

## 0.7.0: Advanced data

For applications whose data stays on a server. Existing code keeps working.

- Trees from the server: `createTreeDatasource` loads the rows below a row when it opens. Each level is loaded in blocks, so one branch may hold thousands of rows.
- Groups from the server: `createGroupDatasource` shows groups and totals that the server calculated, and loads the rows of a group when it opens. `setGroupBy` changes the grouping.
- Pivots from the server: `createPivotDatasource` with the new `RemotePivotGrid`. `getColumn` sets the header, width and format of generated columns.
- Live updates: `connectLiveUpdates` in the new `@tablio/react/live` applies WebSocket messages in batches, reconnects with growing pauses, and refreshes after a lost connection.
- Optimistic editing: `useRemoteEditing` for remote rows and `useOptimisticEditing` for your own. Edits show at once; a refused edit is taken back alone, marked, and can be tried again. Saves of one row run in order.
- Remote master-detail: detail panels now work in `RemoteDataGrid`. `createDetailLoader` and `RemoteDetail` load, cache and retry the data of an opened row.
- Cache: datasources have `refresh()`, which keeps the old rows on the screen until the new ones arrive. Block datasources also have `maxAge`, `prefetchBlocks`, `findRow` and `getCacheStats`.
- Transactions: `applyTransaction` also accepts `patch`, `upsert` and `addIndex`, and `mergeTransactions` joins several into one. Datasources have `applyTransaction` and `optimisticUpdate`; with `getRowVersion`, late messages never replace newer rows.
- An open editor and the selected cells now stay when rows change, as long as their cells are still in the same place. Before, every change of `rows` closed them.
- `npx @tablio/react` prints a short welcome with links to the documentation.
- New documentation site: a landing page, topics as cards, 16 themed tables, dark mode, and a page for all versions.
- The main entry point grew by about 3 KB gzip.

## 0.6.0: Headless hooks and plugins

Nothing you use today changes: every import and prop works as before.

- Added `@tablio/react/headless`: `useTablio` gives you sorting, search, filters, grouping, paging, selection and editing for a table with your own markup. `useSorting`, `useSelection`, `usePagination`, `useEditing` and `useVirtualization` also work alone.
- Added `plugins` to `DataGrid`. A plugin can change columns, add editors, formatting, menu entries, toolbar and footer content, handle keys, and react to state changes.
- Added `@tablio/react/plugins`: `persistState` remembers the view in localStorage, `statusBar` shows the count, sum and average of the selected cells, and `definePlugin` types your own.
- Added `columnHelper<T>()`: field names are checked, and `render`, `format` and `validate` know the type of their value.
- Added `editors`: register an editor once and use it by name in any column. What it passes to `onChange` is saved as it is.
- Added `renderHeader` for columns, and `renderPagination`, `renderNoRows`, `renderLoading` and `renderError` for the grid.
- Next.js: components and hooks are marked with `'use client'`, so server components can import the package and use its pure functions.
- Added a Next.js example app with Tailwind CSS and shadcn/ui, in `examples/nextjs`.
- Inside the package, the grid is now split into small modules: `core`, `hooks`, `grid` and `components`. Only the documented entry points are public.
- The main entry point grew by about 4 KB gzip.

## 0.5.1: Column controls and colors

Easier column handling, with animation throughout. Animations are off when the system asks for reduced motion.

- Added a column menu: right-click a header, use its menu button, or press Alt+Down. It sorts, pins, moves, auto sizes and hides the column. `enableColumnMenu={false}` turns it off and restores the browser's own menu.
- Dragging a header now shows the result while you drag: the other columns slide out of the way, and the grid scrolls near its edges. Escape cancels. A drag stays within its pinned section; use the menu to pin.
- Columns now stretch to fill the grid when they are narrower than it, and row lines always reach the edge. Columns with a saved width keep it. `fillWidth={false}` restores the old layout.
- Added `enableGrouping`: users group by dropping a header on the bar above the grid or from the menu, and choose a sum, average, minimum, maximum or count. New `onGroupByChange` and `onAggregationsChange`; `getState` includes both when it is enabled.
- The Columns panel is new: drag to reorder, switches to show and hide, and pin buttons. It closes on Escape or a click outside, and is no longer cut off by a parent with hidden overflow.
- Added a `colors` prop to `DataGrid` and `FilterBuilder`: `primary`, `secondary`, `background`, `surface`, `header`, `text`, `headerText`, `border`, `selection`, `hover` and `danger`. Shades you leave out are derived. Pass `{light, dark}` to give each mode its own set; it works with `theme="dark"` and `theme="auto"`.
- Added `palettes` to `@tablio/react/themes`: six ready-made color sets, each in light and dark. Custom themes also accept `secondary`, `surface` and `danger`.
- Fixed: in the enterprise theme, group chips had dark text on a dark background.
- Fixed: the row count included group headings. Reordering ignored `order` set on a column definition.
- Changed markup: `.pg-column-menu` holds a button instead of `<details>`, sort arrows are icons instead of text, and each header has a second button. Check custom CSS and tests that rely on these.
- The main entry point grew by about 7 KB gzip.

## 0.5.0: Business features

New optional entry points. Grids that do not import them do not pay for them.

- `@tablio/react/excel`: `toXlsx` and `downloadXlsx` export real .xlsx files with typed numbers, dates and booleans, and per-column `excelFormat`. `readXlsx` and `rowsFromSheet` import a sheet, match its headers to columns, and report invalid rows with their Excel row number. No spreadsheet library is needed.
- `@tablio/react/print`: `printRows` opens the print dialog with every row, repeated headers and page numbers. Choose "Save as PDF" there to create a PDF. `toPrintHtml` returns the document.
- `@tablio/react/filters`: `FilterBuilder`, a visual editor for `filterExpression` with nested groups and typed operators.
- `@tablio/react/formatting`: `createConditionalFormat` with rules, whole-row rules and color scales, plus `combineFormats`.
- `@tablio/react/themes`: `createThemeCss` and `themeVariables` for custom themes. The docs have a theme builder that downloads the CSS.

In the main entry point:

- Added `useBatchEditing`: edits stay drafts, marked in the grid, until one `save()`. A failed save keeps them.
- Added `enableFillHandle`: drag the corner of a range to copy values or continue a series of numbers or dates. Ctrl+D fills down and Ctrl+R fills right.
- Added `onRowReorder`, `moveRow` and `useGridHistory().onRowReorder`: drag rows by a handle, or use Alt+Up and Alt+Down.
- Added `getCellFormat` for per-cell styles, and `apiRef.getExportData()`.
- Added the `minimal`, `enterprise` and `spreadsheet` themes, and CSS variables for fonts, corner radius, cell padding, header text and hover color.

## 0.4.0: Performance

0.4.0 includes the 0.3.0 changes below; 0.3.0 was not published on its own.

- Added `getRowHeight({row, rowId, index})` for variable row heights. Return `undefined` to use `rowHeight`. It works with detail panels, pagination, keyboard paging and `scrollToRow`. Grids without it keep the fixed-height path.
- Sorting is much faster: each value is read once instead of in every comparison, and numeric columns sort on a typed array. 1M rows sort in 0.4 s instead of 3.7 s in Chromium, and 100K rows in 44 ms instead of 162 ms. The order is unchanged (a property test compares it with the old comparator).
- Added browser benchmarks (`npm run benchmark:browser`): initial render, sorting, filtering, scrolling, cell editing, live updates, wide grids, memory, and main thread vs Web Worker. Results include the hardware and browser they ran on; see [BENCHMARKS.md](BENCHMARKS.md).
- Added performance budgets (10K-row render < 200 ms, scrolling at about 60 FPS, edit commit < 50 ms) that CI checks on every pull request.
- Added bundle-size tracking per entry point (`npm run size`) with budgets checked in CI.
- Added a one-million-row example with variable row heights to the docs, and a Performance page.

## 0.3.0: Developer experience (included in 0.4.0)

- Added `theme="auto"`, which follows the operating system's light or dark setting. `theme` also accepts `light` (Tablio Light, the default) and `dark` (Tablio Dark).
- Docs: added a playground that builds a grid from toggles and generates the code, plus Next.js and TypeScript installation guides.
- The npm package now contains only `src`, the README, the changelog and the license: 24 files and 59 KB packed, down from 56 files and 107 KB. Tests, benchmarks and release scripts are no longer published.
- Better npm metadata: description, keywords and the docs site as the homepage.
- Added issue and pull request templates, contributing guidelines, a code of conduct, a security policy and a support page.
- Docs deploy to GitHub Pages from `main`.

## 0.2.0-beta.2

Documentation only. No changes to the library code or API.

- Redesigned the README: banner, badges, a quick start, a feature overview, entry points, a comparison with other React grids, browser and React support, and a roadmap. The detailed guides are still there, in collapsible sections. Known limitations are still listed.

## 0.2.0-beta.1

First public release. The package was called `pukal-grid` during development and is now `@tablio/react`.

Found by rebuilding a real menu-management screen with the grid:

- Trees now indent every level, keep the open/close button beside editors and custom content, and open and close with the Left and Right keys.
- Search and column filters now open the branches that contain matches, and keep siblings in their sorted order.
- `editorOptions` and `filterOptions` accept `{value, label}` and keep the value's type. Quick search matches labels; `searchText` sets the searched text for any column.
- Validation messages appear beside the editor. They used to cover the text being typed.
- Fixed keys pressed while the grid was still scrolling leaving focus on the old cell.
- Rows no longer report "not selected" to screen readers in grids without row selection.

Also:

- Custom editors save when focus leaves them, including editors with popups outside the grid, and cancel with Escape.
- Saved views are now version 2 and include open rows and detail panels. Version 1 views are upgraded by `restoreState`. TypeScript code that builds a `GridState` by hand needs `version: 2`.
- The header is one Tab stop. Arrow keys move between headers and Shift+Left/Right resizes. Column moving uses pointer events, so it also works by touch, and dropping a column to the right now places it after the target.
- One body cell can always be reached with Tab, even when the focused row has scrolled away.
- Node.js 20 or later is required. Earlier versions were never tested.
- Added `columnGroups` with nested, expandable header groups, and `pinnedTopRows` / `pinnedBottomRows` for read-only rows fixed above and below the body.
- Added `validateAsync` for cell edits and paste, with progress, cancellation and all-or-nothing paste commits.
- Fixed column headers announcing their pixel width, blur commits pulling focus back into the grid, and column changes moving focus away from header and toolbar controls.
- Added built-in quick/column filter inputs, eligibility-aware single/multiple selection and scoped select-all, configurable pagination, density, dark theme, localization and full-viewport controls.
- Added native editor types, immutable edit/paste/transaction undo-redo, client detail panels, row actions, row numbers, events, sampled text autosizing and validated view-state snapshots.
- Fixed nested field and Date sorting, effective column-state defaults, left/center/right pin ordering, nested-control keyboard handling, mobile toolbar sizing and grid accessibility hierarchy.
- Added regression tests, three-browser scenarios, automated accessibility scans, fresh React 18/19 tarball consumers and a CI matrix. Added a provisional feature inventory and a publication gate that remains blocked pending acceptance work.
- Moved the documentation app into `docs/`, added live chart, worker, and extension examples (17 total), and added a feature coverage page linked to the tracked inventory. Documentation now builds and tests in CI.

## 0.2.0-alpha.1

Added typed filters, grouped and tree grid adapters, pivot results, inline editing/validation, rectangular copy/paste proposals, column hide/pin/resize/reorder, pagination, remote block loading, worker processing, numeric formulas and basic SVG charts. Expanded correctness and React integration tests. Moved the repository to Documents/code/pukal-grid.

This experimental release does not provide full AG Grid feature or API parity.

## 0.1.0-alpha.1

Initial virtualized React grid, pure sort/filter/transaction engine, CSV and sparklines.
