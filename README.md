<p align="center">
  <img src="https://raw.githubusercontent.com/Pukal-Technologies-Madurai/react-tablio/main/.github/assets/banner.svg" alt="React Tablio — a virtualized React data grid with editing, grouping, pivot tables, workers and charts" width="100%">
</p>

<h1 align="center">React Tablio</h1>

<p align="center">
  A virtualized React data grid with built-in editing, grouping, pivot tables, remote loading, background processing and optional charts.<br>
  Built for React 18 and 19 with TypeScript support and an MIT license.
</p>

<p align="center">
  <a href="https://www.npmjs.com/package/@tablio/react"><img src="https://img.shields.io/npm/v/@tablio/react?label=npm&color=087f6b" alt="npm version"></a>
  <a href="https://www.npmjs.com/package/@tablio/react"><img src="https://img.shields.io/npm/dm/@tablio/react?color=087f6b" alt="npm downloads"></a>
  <a href="https://github.com/Pukal-Technologies-Madurai/react-tablio/actions/workflows/validate.yml"><img src="https://img.shields.io/github/actions/workflow/status/Pukal-Technologies-Madurai/react-tablio/validate.yml?branch=main&label=CI" alt="CI status"></a>
  <a href="https://bundlephobia.com/package/@tablio/react"><img src="https://img.shields.io/bundlephobia/minzip/@tablio/react?label=minzipped" alt="Bundle size"></a>
  <a href="LICENSE"><img src="https://img.shields.io/npm/l/@tablio/react?color=087f6b" alt="MIT license"></a>
  <img src="https://img.shields.io/badge/TypeScript-included-3178c6?logo=typescript&logoColor=white" alt="TypeScript types included">
  <img src="https://img.shields.io/badge/React-18%20%7C%2019-61dafb?logo=react&logoColor=black" alt="React 18 and 19">
  <a href="https://github.com/Pukal-Technologies-Madurai/react-tablio/stargazers"><img src="https://img.shields.io/github/stars/Pukal-Technologies-Madurai/react-tablio?style=social" alt="GitHub stars"></a>
</p>

<p align="center">
  <a href="https://pukal-technologies-madurai.github.io/react-tablio/"><b>Live Demo</b></a> ·
  <a href="https://pukal-technologies-madurai.github.io/react-tablio/docs/"><b>Documentation</b></a> ·
  <a href="https://pukal-technologies-madurai.github.io/react-tablio/showcase/"><b>Themed tables</b></a> ·
  <a href="https://pukal-technologies-madurai.github.io/react-tablio/playground/"><b>Playground</b></a> ·
  <a href="#interactive-examples"><b>Examples</b></a> ·
  <a href="BENCHMARKS.md"><b>Performance Benchmarks</b></a> ·
  <a href="https://www.npmjs.com/package/@tablio/react"><b>npm</b></a> ·
  <a href="CHANGELOG.md"><b>Changelog</b></a>
</p>

<!-- TODO(v0.3.0): add an animated demo GIF here (sorting, editing, grouping, 100K-row scroll). -->

---

## Quick start

```sh
npm install @tablio/react
```

```tsx
import {DataGrid, type GridColumn} from '@tablio/react';
import '@tablio/react/style.css';

type Employee = {id: number; name: string; role: string; salary: number};

const rows: Employee[] = [
  {id: 1, name: 'Arun', role: 'Engineer', salary: 50000},
  {id: 2, name: 'Priya', role: 'Designer', salary: 70000},
  {id: 3, name: 'Kumar', role: 'Analyst', salary: 35000},
];

const columns: GridColumn<Employee>[] = [
  {id: 'name', header: 'Name'},
  {id: 'role', header: 'Role'},
  {id: 'salary', header: 'Salary'},
];

const getRowId = (row: Employee) => row.id;

export function Employees() {
  return <DataGrid rows={rows} columns={columns} getRowId={getRowId} height={400} />;
}
```

Thank you for choosing Tablio. For the documentation links in your terminal, run `npx @tablio/react`.

That's a sortable, virtualized grid. Add `showToolbar`, `pagination`, `editable` columns, `groupBy` and more as you need them. React 18 or 19 is required; TypeScript types are included and React is not bundled.

## Key features

| | |
|---|---|
| **Virtualization** | Row virtualization with overscan, horizontal column culling, and compressed scrolling for very large logical datasets. 100,000 rows are tested in Chromium, Firefox and WebKit. |
| **Sorting & filtering** | Multi-column sort, quick search, built-in text/number/date/select filters, and typed AND/OR/NOT filter expressions with an optional visual builder. |
| **Editing** | Text, number, date, select and checkbox editors with `parse`, `validate` and `validateAsync`. Rectangular cell selection, copy, atomic paste and undo/redo. |
| **Grouping, trees & pivots** | Multi-level row grouping with aggregations, which users can change by dragging a header (`enableGrouping`), tree data, and a `PivotGrid` component. |
| **Columns** | A right-click header menu, animated drag reorder, columns that fill the grid, resizing (mouse, touch and keyboard), pinning, hiding, nested header groups and pinned top/bottom rows. |
| **Remote data** | `RemoteDataGrid` with block loading, a bounded cache, retries and cancellation. Trees, groups, pivots and row details from the server, live WebSocket updates, and optimistic editing with rollback. |
| **Web Workers** | Run sorting, filtering and aggregation off the main thread. |
| **Charts** | Opt-in SVG sparklines and line, bar, scatter and pie charts. |
| **Formulas** | Experimental numeric calculated columns (`[price] * [quantity]`). |
| **Theming & i18n** | Light, dark, minimal, enterprise and spreadsheet themes, custom themes, density presets and full-viewport mode. Seven ready-made languages, your own through `locale`, and right-to-left layout. |
| **Excel, print & PDF** | Typed .xlsx export and validated import without a spreadsheet library, and a print layout that browsers can save as PDF. |
| **Batch editing & fill** | Draft edits saved together, a fill handle that continues series, and row dragging with keyboard support. |
| **Conditional formatting** | Rules, whole-row styles and color scales. |
| **Export & state** | CSV export with formula-injection protection, and saved/restored view state. |
| **Headless & plugins** | `useTablio` and smaller hooks for a table with your own markup, plus a plugin API with saved layouts and a status bar ready to use. |
| **Accessibility** | ARIA grid roles, announcements and full keyboard navigation, scanned with axe in CI. [Guide](https://pukal-technologies-madurai.github.io/react-tablio/accessibility/). |

Everything ships as native ESM with TypeScript declarations. The headless data engine is available separately:

| Entry point | Contents |
|---|---|
| `@tablio/react` | `DataGrid`, `RemoteDataGrid`, `PivotGrid`, `RemotePivotGrid`, `RemoteDetail`, `useGridHistory`, `useBatchEditing`, `useRemoteEditing`, `useOptimisticEditing`, `columnHelper` |
| `@tablio/react/style.css` | Grid styles and themes |
| `@tablio/react/models` | Headless filtering, grouping, pivoting, trees, pagination and history |
| `@tablio/react/core` | Core helpers including CSV export |
| `@tablio/react/datasource` | `createBlockDatasource`, `createTreeDatasource`, `createGroupDatasource`, `createPivotDatasource`, `createDetailLoader` |
| `@tablio/react/live` | `connectLiveUpdates` for WebSocket updates |
| `@tablio/react/worker` | `createGridWorker` |
| `@tablio/react/charts` | `Sparkline`, `Chart`, `aggregateChartData` |
| `@tablio/react/formulas` | `createFormulaEvaluator` |
| `@tablio/react/excel` | `downloadXlsx`, `toXlsx`, `readXlsx`, `rowsFromSheet` |
| `@tablio/react/print` | `printRows`, `toPrintHtml` |
| `@tablio/react/filters` | `FilterBuilder` |
| `@tablio/react/formatting` | `createConditionalFormat`, `combineFormats` |
| `@tablio/react/headless` | `useTablio`, `useSorting`, `useSelection`, `usePagination`, `useEditing`, `useVirtualization` |
| `@tablio/react/plugins` | `definePlugin`, `persistState`, `statusBar` |
| `@tablio/react/locales` | `ar`, `de`, `es`, `fr`, `he`, `hi`, `ta` |
| `@tablio/react/themes` | `palettes`, `createThemeCss`, `themeVariables` |

## Interactive examples

The [documentation site](docs/) has live examples, each with its source code: the basic grid, filtering, selection, editing, async validation, custom cells and editors, grouping, columns, layout, details, state, history, remote loading, virtualization, models, workers, charts, Excel and print, the filter builder, batch editing, conditional formatting, fill and row dragging, and extensions. It also has a theme builder.

To run it locally:

```sh
cd docs
npm ci
npm run dev
```

There are also typed examples in [examples/](examples/): [basic.tsx](examples/basic.tsx), [business.tsx](examples/business.tsx), [advanced.tsx](examples/advanced.tsx), [remote.tsx](examples/remote.tsx), [headless.tsx](examples/headless.tsx), [plugins.tsx](examples/plugins.tsx) and [locales.tsx](examples/locales.tsx). [examples/nextjs](examples/nextjs/) is a complete Next.js app with Tailwind CSS and shadcn/ui.

## Guides

<details>
<summary><b>A fuller example: editing, validation and charts</b></summary>

```tsx
import {useState} from 'react';
import {DataGrid, type GridColumn} from '@tablio/react';
import {Sparkline} from '@tablio/react/charts';
import '@tablio/react/style.css';

type Trade = {id: number; symbol: string; price: number; history: number[]};
const columns: GridColumn<Trade>[] = [
  {id: 'symbol', header: 'Symbol', width: 180, pinned: 'left'},
  {id: 'price', header: 'Price', editable: true,
    parse: text => {
      const value = Number(text);
      if (!Number.isFinite(value)) throw new Error('Enter a finite price');
      return value;
    },
    validate: value => Number(value) >= 0 ? null : 'Price must be nonnegative'},
  {id: 'history', sortable: false, render: ({row}) =>
    <Sparkline values={row.history} label={`${row.symbol} price history`} />},
];
const getRowId = (row: Trade) => row.id;

export function Trades({initialRows}: {initialRows: Trade[]}) {
  const [rows, setRows] = useState(initialRows);
  return <DataGrid rows={rows} columns={columns} getRowId={getRowId}
    height={560} showToolbar pagination pageSize={100} cellSelection
    onCellEdit={({id, columnId, value}) => setRows(previous =>
      previous.map(row => row.id === id ? {...row, [columnId]: value} : row))}
    onEditError={error => console.error(error)}
  />;
}
```

Keep `rows`, columns, filter/sort objects, callbacks and grouping arrays stable between actual changes. Row IDs and column IDs must be unique and stable. Update rows immutably. Callbacks propose changes; application code validates, authorizes and commits its business data. No source rows are mutated by the grid. `onPasteCells(changes)` receives a complete parsed/validated paste batch once, so the application can commit atomically. Copy uses the Clipboard API where available; paste accepts tab/newline-separated text, not the complete Excel clipboard format.

</details>

<details>
<summary><b>Everything <code>DataGrid</code> supports</b></summary>

- Row virtualization with overscan, horizontal column culling, fixed row height and compressed physical scrolling for large logical datasets.
- Controlled/uncontrolled multi-sort. Click cycles ascending/descending/none; Shift adds columns.
- Predicate `filters`, quick text `query`, typed `filterExpression`, and built-in text/number/date/select filter inputs.
- Text/number/date/select/checkbox editors with `parse`, `validate`, Enter commit, Escape cancel and error callbacks; `useGridHistory` connects edits/pastes/transactions to undo and redo.
- Controlled/uncontrolled single or multiple row selection, `isRowSelectable`, all/filtered/page select-all, rectangular cell selection, copy and atomic paste proposals.
- Arrow, Home/End and Page Up/Down navigation; Space toggles an eligible row selection and Ctrl/Cmd+A selects all. Tab in an editor saves and moves on. `tabNavigation="exit"` lets Tab leave the grid. The header is one Tab stop: arrow keys move between headers and Shift+Left/Right resizes a column. In trees and groups, Left and Right close and open rows.
- Widths, mouse/touch/keyboard resizing, header drag reorder, hidden columns, pinning and a column toolbar. Columns narrower than the grid stretch to fill it unless they have a saved width; `fillWidth={false}` keeps exact widths.
- A header menu to sort, pin, move, auto size, hide and (with `enableGrouping`) group and summarize. Right-click a header, use its menu button, or press Alt+Down. `enableColumnMenu={false}` removes it.
- Controlled `columnState`/`onColumnStateChange`; state items can include `{id,width,hidden,pinned,order}`. The Columns panel reorders by dragging or with the arrow keys.
- Pagination (`pagination`, `pageSize`, `page`, `onPageChange`, `pageSizeOptions`, `onPageSizeChange`). Pages are zero based.
- Fixed-height detail panels, row actions, row numbers and row/cell event hooks.
- Light/dark themes, density presets, full-viewport mode, interface string overrides and toolbar renderers.
- Loading, empty and error overlays; optional retry callback.
- `apiRef` with scroll, effective column state, bounded text autosizing, view-state save/restore, displayed count, CSV and copy methods.

Grid height includes its toolbar/header/pagination. Fixed row height must be at least 20 CSS pixels. Pinning more columns than fit in the viewport can obscure unpinned columns; size your layout accordingly. Accessibility roles and keyboard behavior are tested, but comprehensive screen-reader/browser conformance remains a release gate.

See [FEATURES.md](FEATURES.md) for API examples, exact feature boundaries and the release checklist.

</details>

<details>
<summary><b>Typed filters</b></summary>

```tsx
<DataGrid {...props} filterExpression={{type: 'and', conditions: [
  {type: 'text', columnId: 'symbol', operator: 'startsWith', value: 'A'},
  {type: 'number', columnId: 'price', operator: 'between', value: 10, valueTo: 200},
]}} />
```

The headless `/models` module provides `compileFilter` and `filterRows`; text, number, date, set, AND, OR and NOT expressions are supported. Invalid expressions fail during compilation. Numeric strings are not silently coerced to numbers. Check the declarations for exact operators.

</details>

<details>
<summary><b>Grouping, tree data and pivoting</b></summary>

```tsx
<DataGrid {...props} groupBy={['sector', 'country']}
  aggregations={{price: 'avg', quantity: 'sum'}} />

<DataGrid {...props} treeParentId={row => row.parentId}
  expandedGroupIds="all" />

<PivotGrid rows={rows} columns={columns} rowGroupBy={['region']}
  pivotBy={['year']} values={[{columnId: 'sales', aggregation: 'sum'}]} />
```

Add `enableGrouping` to let users group by dropping a header on the group bar and choose summaries from the header menu. Leave out `groupBy` and `aggregations` to let the grid keep them (`initialState` sets the start), or control them with `onGroupByChange` and `onAggregationsChange`. Groups expand on demand; use `expandedGroupIds` and `onExpandedGroupIdsChange` for controlled expansion. Group aggregation supports `sum`, `count`, `avg`, `min`, `max`, `first` and `last`. Grouping and aggregation are memoized independently of expansion. Tree data validates missing parents, duplicate IDs and cycles and preserves ancestors of matching filtered descendants. A quick search or column filter opens the branches that contain matches; rows you opened yourself are restored when it is cleared. `buildTree` rejects rows whose parent is missing, so list those separately. Group and pivot keys support scalar values and Dates, not arbitrary object identity.

The `/models` entry also exports `groupRows`, `flattenGroups`, `pivotRows`, `buildTree`, `flattenTree`, `paginateRows`, column-state helpers and a bounded immutable-snapshot `createHistory`. The React `useGridHistory` hook provides rows and handlers that connect editing, paste and transactions to application-owned undo/redo.

</details>

<details>
<summary><b>Your own markup: headless hooks</b></summary>

```tsx
import {columnHelper, useTablio} from '@tablio/react/headless';

const column = columnHelper<Employee>();
const columns = [
  column.field('name', {header: 'Name'}),
  column.field('salary', {header: 'Salary', format: value => value.toFixed(2)}), // value is a number
];

function Employees({rows}: {rows: Employee[]}) {
  const table = useTablio({rows, columns, sorting: true, filtering: true, pagination: true});
  return <table>
    <thead><tr>{table.headers.map(header => <th key={header.id} {...header.getHeaderProps()}>
      <button {...header.getSortProps()}>{header.content}</button></th>)}</tr></thead>
    <tbody>{table.rows.map(row => <tr key={row.id}>
      {row.getCells().map(cell => <td key={cell.id}>{cell.content}</td>)}</tr>)}</tbody>
  </table>;
}
```

Each feature is off until you pass `true` or options. Options can hand its state to your app, for example `sorting: {sort, onSortChange}`. For server data, pass `manual` and `rowCount`. Rows need an `id`, or pass `getRowId`. You supply the table's keyboard behavior and accessible names.

Pass child components the row or cell they show, not the whole `table`: React's development build compares every prop, which is slow when one holds all rows.

</details>

<details>
<summary><b>Plugins and reusable editors</b></summary>

```tsx
import {definePlugin, persistState, statusBar} from '@tablio/react/plugins';

const rowTools = definePlugin<Employee>({
  name: 'row-tools',
  getMenuItems: ({api}) => [{key: 'csv', label: 'Export', onSelect: () => save(api.exportCsv())}],
  onCellKeyDown(event, {rowId}) {if (event.key === 'Delete') {event.preventDefault(); remove(rowId);}},
});
const plugins = [persistState({key: 'employees'}), statusBar(), rowTools];
const editors = {stars: StarsEditor}; // used by {id: 'rating', editable: true, editor: 'stars'}

<DataGrid {...props} plugins={plugins} editors={editors} cellSelection />
```

Create plugins outside the component or memoize them, as with `columns`. A plugin's `setup` runs once per `name`. `persistState` does not store the selection, the page or open rows.

</details>

<details>
<summary><b>Remote data</b></summary>

```tsx
import {useMemo} from 'react';
import {RemoteDataGrid} from '@tablio/react';
import {createBlockDatasource} from '@tablio/react/datasource';

const datasource = createBlockDatasource({
  blockSize: 200, maxBlocks: 30, maxConcurrent: 4, maxPending: 64,
  query: {sort: [], filters: {}},
  load: async ({startRow, endRow, query, signal}) => {
    const response = await fetch('/api/trades', {
      method: 'POST', signal,
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({startRow, endRow, ...query}),
    });
    if (!response.ok) throw new Error(`Load failed: ${response.status}`);
    return response.json(); // {rows: Trade[], rowCount?: number}
  },
});
// Keep the datasource stable; examples/remote.tsx creates and disposes it in an effect, including Strict Mode setup/cleanup.
<RemoteDataGrid datasource={datasource} columns={columns} getRowId={getRowId}
  totalRowCount={1_000_000} />;
```

The remote grid requests visible windows and retains the current window even when the LRU is smaller than that window. Unknown totals grow an estimated extent until the loader declares/inferably reaches the end. Return a consistent `rowCount` where available. A declared block must provide all expected rows within the count; partial blocks fail rather than shifting row identities.

Loading has bounded cache, concurrency and pending requests, deduplication, retry and stale-generation rejection. A caller signal cancels that caller's wait; `reset`/`dispose` abort shared transport. Transports must settle after abort before their concurrency slots are reused. `getRows` is for bounded windows, not fetching an entire remote dataset at once.

Remote sorting/filtering must be implemented by your server. Use controlled sort/filter state and call `datasource.reset({sort,filters})` when it changes; the grid cannot infer your backend query contract. Selecting every row on the server is not implemented. Client pagination/grouping props cannot be combined with remote virtual rows.

**Trees, groups and pivots.** Each has its own datasource, and the server answers one level at a time:

```tsx
const tree = createTreeDatasource({getRowId, hasChildren: row => row.childCount > 0,
  load: ({parentId, startRow, endRow, query, signal}) => api.children(parentId, startRow, endRow, signal)}); // {rows, rowCount}
const groups = createGroupDatasource({getRowId, groupBy: ['region', 'city'],
  // {groups: [{key, rowCount, aggregates}], rowCount}, or {rows, rowCount} when groupKeys is as long as groupBy
  load: ({groupBy, groupKeys, startRow, endRow, signal}) => api.level(groupBy, groupKeys, startRow, endRow, signal)});
const pivot = createPivotDatasource({rowGroupBy: ['region'], pivotBy: ['year'], values: [{columnId: 'amount'}],
  load: ({pivot, startRow, endRow, signal}) => api.pivot(pivot, startRow, endRow, signal)}); // {rows, columns, rowCount}

<RemoteDataGrid datasource={tree} columns={columns} getRowId={getRowId} />
<RemotePivotGrid datasource={pivot} />
```

Row IDs must be unique across all levels, and every level must declare its `rowCount`. `refresh({parentId})` loads one branch again.

**Live updates, edits and details.**

```tsx
const orders = createBlockDatasource({load, getRowId, getRowVersion: row => row.version, prefetchBlocks: 1, maxAge: 60_000});
const live = connectLiveUpdates({url: 'wss://example.com/orders', target: orders, getRowId}); // live.close() when done
const lines = createDetailLoader({load: ({id, signal}) => api.lines(id, signal)});

const editing = useRemoteEditing(orders, {columns, save: changes => api.save(changes)}); // reject to roll back
<RemoteDataGrid datasource={orders} columns={columns} getRowId={getRowId}
  onCellEdit={editing.onCellEdit} onPasteCells={editing.onPasteCells} getCellFormat={editing.getCellFormat}
  renderDetailPanel={({row, rowId}) => <RemoteDetail loader={lines} id={rowId} row={row}>{({data}) => <Lines rows={data} />}</RemoteDetail>} />
```

A message holds `{add, update, patch, upsert, remove}`; use `parse` for another format. Changed rows are replaced in the cache and keep their place. Added and removed rows shift the others, so they cause a refresh. Detail panels are not available inside remote trees and groups. Full example: [examples/live.tsx](examples/live.tsx).

</details>

<details>
<summary><b>Web Workers</b></summary>

```js
import {createGridWorker} from '@tablio/react/worker';
const processor = createGridWorker({maxPending: 8});
const controller = new AbortController();
const result = await processor.run({
  rows, columns: [{id: 'price'}], sort: [{id: 'price', direction: 'asc'}],
  filterModel: {type: 'number', columnId: 'price', operator: 'greaterThan', value: 10},
}, {signal: controller.signal, timeoutMs: 10000});
processor.dispose();
```

Workers are created lazily using a module-worker URL. A running cancellation terminates the worker, then restarts queued work in another instance. A bounded queue protects against unbounded submitted operations. Use only structured-cloneable rows and field-access columns; renderers, getters, comparators and predicate functions do not cross this boundary. Supply custom `createWorker` if your bundler needs a different worker loader.

Workers currently copy full inputs/results and may take longer overall than direct processing. They isolate CPU work from the UI thread; this is not a speedup guarantee. Persistent worker datasets and index-only transfers remain future optimization work.

</details>

<details>
<summary><b>Calculated columns (experimental)</b></summary>

```js
import {createFormulaEvaluator} from '@tablio/react/formulas';
const evaluator = createFormulaEvaluator(columns, {formulas: {
  subtotal: '[price] * [quantity]',
  total: 'ROUND([subtotal] * 1.18, 2)',
}});
const totals = evaluator.evaluate(row);
// Add {id:'total', valueGetter: row => evaluator.evaluateCell(row, 'total')} to grid columns.
```

The numeric language supports literals/scientific notation, references, arithmetic, parentheses and SUM/AVG/MIN/MAX/ABS/ROUND. Compilation validates unknown references and dependency cycles. It never evaluates JavaScript. Null, nonnumeric and nonfinite references, division by zero and overflow fail explicitly. This is not Excel formula compatibility or an integrated formula editor.

</details>

<details>
<summary><b>Excel, print and PDF</b></summary>

```tsx
import {downloadXlsx, readXlsx, rowsFromSheet} from '@tablio/react/excel';
import {printRows} from '@tablio/react/print';

// Filtered, sorted rows and the visible columns, in display order.
const {rows, columns} = apiRef.current.getExportData();
await downloadXlsx('orders', rows, columns, {sheetName: 'Orders'});
await printRows(rows, columns, {title: 'Orders', orientation: 'landscape'});

const sheet = await readXlsx(file);
const {rows: imported, errors, missingColumns} = rowsFromSheet(sheet.rows, columns, {
  createRow: record => ({...record, id: crypto.randomUUID()}),
});
```

Export writes raw values with types, column widths and `excelFormat`, not grid colors, groups or formulas. Import uses each column's `parse` and `validate`; rows with problems are listed in `errors` instead of `rows`. Files are limited by unpacked size and cell count. Old .xls files and password-protected files are not supported.

PDFs are made by the browser: choose "Save as PDF" in the print dialog. This keeps every script and font working without a PDF library, but it cannot create a PDF without the dialog.

</details>

<details>
<summary><b>Batch editing, fill handle and row dragging</b></summary>

```tsx
const batch = useBatchEditing(rows, {getRowId, columns, onSave: async changes => {
  await api.save(changes);  // Reject to keep the drafts.
  setRows(applyToRows(changes));
}});

<DataGrid rows={batch.rows} columns={columns} getRowId={getRowId}
  cellSelection enableFillHandle
  onCellEdit={batch.onCellEdit} onPasteCells={batch.onPasteCells} getCellFormat={batch.getCellFormat}
  onRowReorder={move => setRows(rows => moveRow(rows, getRowId, move))} />
<button disabled={!batch.hasChanges} onClick={batch.save}>Save {batch.changes.length}</button>
```

A fill goes through the same validation as a paste and commits all cells or none. Row dragging is unavailable while the grid is sorted, grouped, a tree or remote, because there the visible order is not your row order.

</details>

<details>
<summary><b>Languages and right to left</b></summary>

```tsx
import {ar} from '@tablio/react/locales';

<DataGrid {...props} locale={ar} />                      // Arabic text, right to left
<DataGrid {...props} direction="rtl" />                  // direction only; by default it follows the page
<DataGrid {...props} localeText={{noRows: 'Nothing yet'}} /> // change single strings
```

Column headers and values are yours to translate. In a right-to-left grid `pinned: 'left'` means the start edge, which is on the right. With server rendering, pass `direction` or a `locale`, because the direction of the page is only known in the browser. Typed example: [examples/locales.tsx](examples/locales.tsx).

</details>

### Dark mode and colors

`theme="dark"` is always dark and `theme="auto"` follows the system. `colors` matches the grid to your project; every color is optional, and any CSS color or variable works.

```tsx
import {palettes} from '@tablio/react/themes';

<DataGrid {...props} theme="dark" colors={{primary: '#4fd6a4', secondary: '#b4d95f'}} />
<DataGrid {...props} theme="auto" colors={{light: {primary: '#047857'}, dark: {primary: '#4fd6a4'}}} />
<DataGrid {...props} theme="auto" colors={palettes.emerald} />
```

Colors: `primary`, `secondary`, `background`, `surface`, `header`, `text`, `headerText`, `border`, `selection`, `hover`, `danger`. Ready-made sets: `blue`, `emerald`, `violet`, `rose`, `amber`, `slate`.

<details>
<summary><b>Filter builder, conditional formatting and themes</b></summary>

```tsx
import {FilterBuilder} from '@tablio/react/filters';
import {createConditionalFormat} from '@tablio/react/formatting';

const getCellFormat = createConditionalFormat([
  {columnId: 'status', when: value => value === 'Late', style: {color: '#8c1d18'}},
  {type: 'scale', columnId: 'amount', colors: ['#ffffff', '#8fd3b0'], min: 0, max: 1000},
], columns);

<FilterBuilder columns={columns} value={filter} onChange={setFilter} />
<DataGrid {...props} filterExpression={filter} getCellFormat={getCellFormat} theme="enterprise" />
```

Use `backgroundColor` rather than `background` in cell styles. For your own colors, pass `colors` (see [Dark mode and colors](#dark-mode-and-colors)). For a complete theme with fonts and spacing, use the theme builder on the docs site or `createThemeCss('brand', {accent: '#7a3ff2'})` with `theme="brand"`.

</details>

<details>
<summary><b>Charts and CSV export</b></summary>

`@tablio/react/charts` exports bounded sparklines, single-series line/bar/scatter/pie `Chart` primitives and `aggregateChartData`. Charts support native SVG titles, labels and optional keyboard-accessible datum callbacks. Sampling preserves gaps/extrema, but it still scans and allocates from its input. Pie charts reject negative values and category counts above their bound rather than silently altering proportions.

The `/core` module includes CSV export with formula protection on by default. Integrated chart authoring, zoom, legends, multiple series and rich clipboard formats are not included.

</details>

## Performance

Version 0.6.0, measured in headless Chromium on an AMD Ryzen 7 7435HS laptop, median of 5 runs. Full method and environment: [BENCHMARKS.md](BENCHMARKS.md).

| Benchmark | 10K rows | 100K rows | 1M rows |
|---|---|---|---|
| Initial render | 85 ms | 98 ms | — |
| Sort | 42 ms | 99 ms | 871 ms |
| Quick search | 32 ms | 123 ms | 957 ms |
| Scrolling | — | 60 FPS | 60 FPS |
| Cell edit commit | — | 33 ms | — |

- 1,000 columns mount in 90 ms and scroll horizontally at 60 FPS (column virtualization).
- 10,000 live row updates per second keep 60 FPS.
- The main entry point is **38.1 KB gzip** in 0.9.0 (`npm run size`).
- CI fails a pull request that misses a budget: 10K-row render < 200 ms, scrolling ≥ 55 FPS, edit commit < 50 ms.

Numbers on your hardware will differ. Run `npm run benchmark:browser` to measure them. No comparisons with other grids are published yet.

## How Tablio compares

| | React Tablio | TanStack Table | AG Grid | React Data Grid |
|---|---|---|---|---|
| Approach | Ready-made grid component, or headless hooks | Headless (you build the UI) | Ready-made grid component | Ready-made grid component |
| License | MIT | MIT | MIT Community + commercial Enterprise | MIT |
| Grouping, trees and pivots | Included | Grouping included; you render it | In Enterprise | Grouping included |
| Remote block loading | Included | You build it | Server-side row model in Enterprise | You build it |
| Web Worker processing | Included | — | — | — |
| Built-in charts | Opt-in SVG charts | — | Integrated charts in Enterprise | — |
| Maturity | Release candidate (0.9) | Mature | Mature | Mature |

This compares approach and packaging, not speed. Tablio is younger and smaller than these projects; pick it if you want an MIT grid with grouping, pivots, remote loading and workers in one package. See [RESEARCH.md](RESEARCH.md) for exactly what is and isn't supported.

## Browser and framework support

| | Supported and tested |
|---|---|
| React | 18.3.1 and 19.3.1, including server rendering and subpath imports, tested against the packed tarball |
| Browsers | Chromium, Firefox and WebKit (Playwright scenarios with automated accessibility scans) |
| TypeScript | Declarations included for every entry point |
| Module format | Native ESM; library source needs no build step |
| Node.js (tooling) | 20 or later |

Touch interactions are tested with emulated touch in Chromium only.

## Known limitations

Tablio 0.9 is the release candidate for 1.0. The API is complete and only changes if testing finds a serious problem.

- **Screen readers:** roles, names and keyboard use are tested automatically, but nobody has yet tested the grid with NVDA, VoiceOver or TalkBack. [ACCESSIBILITY.md](ACCESSIBILITY.md) lists the checks to do.
- **Translations:** the seven languages have not been reviewed by native speakers.
- **Touch:** opening rows, column moving and column resizing are tested with emulated touch in Chromium only, not on a real phone or tablet.
- **Performance:** budgets for render time, scrolling and edit latency are checked in CI, but only in Chromium. Results are from one machine; see [BENCHMARKS.md](BENCHMARKS.md).
- **Formulas:** experimental. They are numeric only and are not Excel formulas.
- **Excel and PDF:** exports hold values and number formats, not grid colors, groups or formulas. PDFs are made through the browser's print dialog.
- **Not included yet:** rich clipboard formats, selection of every row on a server, and detail panels inside remote trees and groups.

Saved views from 0.2.0-alpha.1 are upgraded when restored. React Tablio is original code. It is not an AG Grid fork or a drop-in API replacement.

## Roadmap

Tablio is heading for a stable 1.0. Upcoming releases focus on:

- **0.3.0 — Developer experience:** this README, a deployed documentation site, a live playground, `theme="auto"` and community guidelines.
- **0.4.0 — Performance:** published, reproducible browser and memory benchmarks, bundle-size tracking, faster sorting and variable row heights.
- **0.5.0 — Business features:** Excel import/export, printing and PDF, a filter builder, batch editing, conditional formatting, a fill handle, row dragging and a theme builder. 0.5.1 adds the column menu, animated column dragging and user grouping.
- **0.6.0 — Architecture:** headless hooks, plugins, custom rendering, reusable editors, and examples for Next.js, Tailwind CSS and shadcn/ui.
- **0.7.0 — Advanced data:** trees, groups, pivots and details from the server, live WebSocket updates, optimistic editing with rollback, and a better cache.
- **0.8.0 — Accessibility and languages:** right-to-left layout, seven languages, keyboard improvements and an accessibility guide.
- **0.9.0 — Release candidate:** the public API written down and checked, tests of every release since 0.2 run against the new code, installation tests in six projects, an upgrade guide and complete example pages.
- **1.0.0:** testing by hand with screen readers and phones, then the stable release.

[ROADMAP.md](ROADMAP.md) has the detailed priorities and release acceptance criteria. [feature-coverage.json](feature-coverage.json) tracks 64 provisional feature contracts, 56 of them (87.5%) implemented. Partial contracts get zero credit, and this is not a percentage of the AG Grid catalog.

## Contributing

Bug reports, feature requests and pull requests are welcome. Please [open an issue](https://github.com/Pukal-Technologies-Madurai/react-tablio/issues) first for anything large.

```sh
npm install
npm test
npm run typecheck
npm run size
npm run benchmark:browser -- --quick
```

See [CONTRIBUTING.md](.github/CONTRIBUTING.md) for the full guide.

<details>
<summary><b>Full validation and release checks</b></summary>

```sh
npm test
npm run typecheck
npx playwright install chromium firefox webkit
npm run test:browser
npm run test:compatibility
npm pack --dry-run
npm run release:check
```

For the three-browser suite in PowerShell, set `$env:GRID_BROWSER_MATRIX='1'` before `npm.cmd run test:browser`. On POSIX shells use `GRID_BROWSER_MATRIX=1 npm run test:browser`. The default uses installed Edge on Windows; set `PLAYWRIGHT_BROWSER=chromium` to use bundled Chromium.

To check the documentation site, run `npm ci`, `npm test` and `npm run build` in [docs/](docs/).

`prepublishOnly` runs the release gate, which blocks publishing while release blockers are recorded or maintainer approval is missing. [release-readiness.json](release-readiness.json) records the approval and the known limitations. For the release procedure and npm account requirements, see [PUBLISHING.md](PUBLISHING.md).

</details>

## License

[MIT](LICENSE) © React Tablio contributors
