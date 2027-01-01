import { lazy, type ComponentType } from 'react';
import BasicExample from './BasicExample';
const FilteringExample = lazy(() => import('./FilteringExample'));
const SelectionExample = lazy(() => import('./SelectionExample'));
const EditingExample = lazy(() => import('./EditingExample'));
const GroupingExample = lazy(() => import('./GroupingExample'));
const ColumnsExample = lazy(() => import('./ColumnsExample'));
const CustomCellsExample = lazy(() => import('./CustomCellsExample'));
const VirtualizationExample = lazy(() => import('./VirtualizationExample'));
const RemoteExample = lazy(() => import('./RemoteExample'));
const ControlsExample = lazy(() => import('./ControlsExample'));
const ColorsExample = lazy(() => import('./ColorsExample'));
const HistoryExample = lazy(() => import('./HistoryExample'));
const DetailsExample = lazy(() => import('./DetailsExample'));
const StateExample = lazy(() => import('./StateExample'));
const ModelsExample = lazy(() => import('./ModelsExample'));
const ChartsExample = lazy(() => import('./ChartsExample'));
const WorkerExample = lazy(() => import('./WorkerExample'));
const ExtensionExample = lazy(() => import('./ExtensionExample'));
const LayoutExample = lazy(() => import('./LayoutExample'));
const CustomEditorExample = lazy(() => import('./CustomEditorExample'));
const AsyncValidationExample = lazy(() => import('./AsyncValidationExample'));
const MillionRowsExample = lazy(() => import('./MillionRowsExample'));
const ExcelPrintExample = lazy(() => import('./ExcelPrintExample'));
const FilterBuilderExample = lazy(() => import('./FilterBuilderExample'));
const BatchEditingExample = lazy(() => import('./BatchEditingExample'));
const FormattingExample = lazy(() => import('./FormattingExample'));
const FillReorderExample = lazy(() => import('./FillReorderExample'));
const HeadlessExample = lazy(() => import('./HeadlessExample'));
const PluginsExample = lazy(() => import('./PluginsExample'));
const CustomRenderingExample = lazy(() => import('./CustomRenderingExample'));
const RemoteTreeExample = lazy(() => import('./RemoteTreeExample'));
const RemoteGroupsExample = lazy(() => import('./RemoteGroupsExample'));
const RemotePivotExample = lazy(() => import('./RemotePivotExample'));
const LiveUpdatesExample = lazy(() => import('./LiveUpdatesExample'));
const OptimisticEditingExample = lazy(() => import('./OptimisticEditingExample'));
const LocalizationExample = lazy(() => import('./LocalizationExample'));
const KeyboardExample = lazy(() => import('./KeyboardExample'));
const RemoteDetailsExample = lazy(() => import('./RemoteDetailsExample'));
const InventoryExample = lazy(() => import('./InventoryExample'));
import inventorySource from './InventoryExample.tsx?raw';
import localizationSource from './LocalizationExample.tsx?raw';
import keyboardSource from './KeyboardExample.tsx?raw';
import headlessSource from './HeadlessExample.tsx?raw';
import pluginsSource from './PluginsExample.tsx?raw';
import customRenderingSource from './CustomRenderingExample.tsx?raw';
import excelPrintSource from './ExcelPrintExample.tsx?raw';
import filterBuilderSource from './FilterBuilderExample.tsx?raw';
import batchEditingSource from './BatchEditingExample.tsx?raw';
import formattingSource from './FormattingExample.tsx?raw';
import fillReorderSource from './FillReorderExample.tsx?raw';
import controlsSource from './ControlsExample.tsx?raw';
import colorsSource from './ColorsExample.tsx?raw';
import historySource from './HistoryExample.tsx?raw';
import detailsSource from './DetailsExample.tsx?raw';
import stateSource from './StateExample.tsx?raw';
import modelsSource from './ModelsExample.tsx?raw';
import chartsSource from './ChartsExample.tsx?raw';
import workerSource from './WorkerExample.tsx?raw';
import extensionSource from './ExtensionExample.tsx?raw';
import layoutSource from './LayoutExample.tsx?raw';
import customEditorSource from './CustomEditorExample.tsx?raw';
import asyncValidationSource from './AsyncValidationExample.tsx?raw';
import basicSource from './BasicExample.tsx?raw';
import filteringSource from './FilteringExample.tsx?raw';
import selectionSource from './SelectionExample.tsx?raw';
import editingSource from './EditingExample.tsx?raw';
import groupingSource from './GroupingExample.tsx?raw';
import columnsSource from './ColumnsExample.tsx?raw';
import customSource from './CustomCellsExample.tsx?raw';
import virtualizationSource from './VirtualizationExample.tsx?raw';
import millionRowsSource from './MillionRowsExample.tsx?raw';
import remoteSource from './RemoteExample.tsx?raw';
import remoteTreeSource from './RemoteTreeExample.tsx?raw';
import remoteGroupsSource from './RemoteGroupsExample.tsx?raw';
import remotePivotSource from './RemotePivotExample.tsx?raw';
import liveUpdatesSource from './LiveUpdatesExample.tsx?raw';
import optimisticEditingSource from './OptimisticEditingExample.tsx?raw';
import remoteDetailsSource from './RemoteDetailsExample.tsx?raw';
import dataSource from './data.ts?raw';
import sharedColumnsSource from './columns.tsx?raw';

export type PropRow = { name: string; type: string; description: string };
export type Example = {
  id: string; title: string; shortTitle: string; description: string;
  category: string; tags: string[]; component: ComponentType; source: string;
  file: string; instructions: string[]; props: PropRow[];
};
export const sharedSources = [
  { name: 'columns.tsx', code: sharedColumnsSource }, { name: 'data.ts', code: dataSource },
];

/** The same files without types, loaded only when a reader asks for JavaScript. */
const javascript = import.meta.glob<string>(['./*Example.tsx', './columns.tsx', './data.ts'], { query: '?javascript', import: 'default' });
export const loadJavaScript = (file: string) => javascript[`./${file}`]();
export const javascriptName = (file: string) => file.replace(/\.ts(x?)$/, '.js$1');

export const examples: Example[] = [
  {
    id: 'inventory', title: 'Inventory list', shortTitle: 'Inventory app', category: 'Essentials',
    description: 'Several features working together, as in a real application: editing with checks, warnings, totals per warehouse, undo and an Excel file.',
    tags: ['Complete example', 'Validation', 'Totals'], component: InventoryExample, source: inventorySource, file: 'InventoryExample.tsx',
    instructions: ['Double-click a number under In stock and lower it. Below the reorder level the cell turns red, and the total of the warehouse changes.', 'Type -5 or some text to see why it is refused. Undo takes back any change.', 'Move a product to another warehouse, then export. The file has the rows you see.'],
    props: [
      { name: 'useGridHistory', type: '(rows, { getRowId, columns })', description: 'Keeps the rows and connects edits and pastes to undo and redo.' },
      { name: 'createConditionalFormat', type: '(rules) => getCellFormat', description: 'Marks products that run low.' },
      { name: 'initialState', type: '{ groupBy, aggregations }', description: 'Starts grouped by warehouse, with sums. People can change both, because of enableGrouping.' },
      { name: 'expandedGroupIds', type: "Set | 'all'", description: 'all keeps every group open.' },
    ],
  },
  {
    id: 'headless', title: 'Headless table', shortTitle: 'Headless hooks', category: 'Advanced',
    description: 'Keep the engine and bring your own table. useTablio sorts, searches, pages, selects and edits; the markup and styles are yours.',
    tags: ['Hooks', 'Your own markup', 'Typed columns'], component: HeadlessExample, source: headlessSource, file: 'HeadlessExample.tsx',
    instructions: ['Click a header to sort. Hold Shift to sort by several columns.', 'Click a name or a salary to edit it. Enter saves, Escape cancels, and an empty name is rejected.', 'Search, then select all: only the matching rows are selected.'],
    props: [
      {name: 'useTablio', type: '@tablio/react/headless', description: 'Returns headers, rows and the state of each feature. sorting, filtering, grouping, pagination and selection are off until you pass true or options.'},
      {name: 'useSorting / useSelection / usePagination / useEditing', type: '@tablio/react/headless', description: 'The same parts on their own, for a list or a table with its own data flow.'},
      {name: 'useVirtualization', type: '@tablio/react/headless', description: 'Mounts only the visible rows of a scrolling element, with fixed or varying heights.'},
      {name: 'columnHelper<T>()', type: '@tablio/react', description: 'Builds columns whose callbacks know the type of their value. field checks the field name; computed adds a calculated column.'},
    ],
  },
  {
    id: 'plugins', title: 'Plugins', shortTitle: 'Plugins', category: 'Advanced',
    description: 'Package extra behavior once and add it to any grid. This one remembers its layout, summarizes the selected cells and deletes rows from the keyboard.',
    tags: ['Plugins', 'Saved layout', 'Status bar'], component: PluginsExample, source: pluginsSource, file: 'PluginsExample.tsx',
    instructions: ['Sort or resize a column, then reload the page. The layout is still there.', 'Click a salary, then Shift-click another one. The bar below shows their count, sum and average.', 'Focus a cell and press Delete to remove its row. Right-click a header to find Export view as CSV.'],
    props: [
      {name: 'plugins', type: 'GridPlugin<T>[]', description: 'Extensions, applied in order. Create them outside the component or memoize them.'},
      {name: 'persistState / statusBar', type: '@tablio/react/plugins', description: 'Ready-made plugins: remember the view in localStorage, and show row counts and range totals.'},
      {name: 'definePlugin', type: '@tablio/react/plugins', description: 'Checks and types your own plugin. It can change columns, add editors, formatting, menu entries, toolbar and footer content, handle keys, and react to state changes.'},
    ],
  },
  {
    id: 'custom-rendering', title: 'Custom rendering & reusable editors', shortTitle: 'Custom rendering', category: 'Advanced',
    description: 'Replace headers, paging and the empty state, and register an editor once to use it in any column by name.',
    tags: ['Editors', 'Custom header', 'Custom paging'], component: CustomRenderingExample, source: customRenderingSource, file: 'CustomRenderingExample.tsx',
    instructions: ['Double-click a target and move the slider. Press Enter to save.', 'Sort by Target. Its header shows the direction in words.', 'Search for a name that does not exist to see the custom empty state.'],
    props: [
      {name: 'editors', type: 'Record<string, ComponentType<GridEditorProps>>', description: 'Editors by name, for column.editor. What an editor passes to onChange is saved as it is.'},
      {name: 'renderHeader', type: '({ column, label, direction }) => ReactNode', description: 'Column option. Replaces the header text; sorting, resizing and the menu stay.'},
      {name: 'renderPagination', type: '({ page, pageCount, setPage, … }) => ReactNode', description: 'Replaces the contents of the 40-pixel paging bar.'},
      {name: 'renderNoRows / renderLoading / renderError', type: 'callbacks', description: 'Replace the messages shown over an empty body.'},
    ],
  },
  {
    id: 'layout', title: 'Column groups & pinned rows', shortTitle: 'Groups & pinned rows', category: 'Interaction',
    description: 'Group related headers, reveal detail columns on demand, and keep target and total rows in view.',
    tags: ['Column groups', 'Pinned rows', 'Totals'], component: LayoutExample, source: layoutSource, file: 'LayoutExample.tsx',
    instructions: ['Select Revenue to show or hide the quarterly columns.', 'Scroll the grid. The target and total rows stay in place.', 'Search for a region. Pinned rows are not filtered, sorted, or selected.'],
    props: [
      {name: 'columnGroups', type: 'GridColumnGroup[]', description: 'Header groups that refer to column IDs. Groups can be nested. Pinning or moving a column can split its group.'},
      {name: 'groupShow', type: "'open' | 'closed'", description: 'Column or nested group option. Shows it only while its parent group is open or closed.'},
      {name: 'openColumnGroupIds / onOpenColumnGroupIdsChange', type: 'ReadonlySet<string> / callback', description: 'Control which groups are open. Use openByDefault on a group for uncontrolled state.'},
      {name: 'pinnedTopRows / pinnedBottomRows', type: 'T[]', description: 'Read-only rows fixed above or below the body. Your application supplies the values, including totals.'},
    ],
  },
  {
    id: 'async-validation', title: 'Asynchronous validation', shortTitle: 'Async validation', category: 'Interaction',
    description: 'Check an edit against a server before it is saved, with progress, cancellation, and undo.',
    tags: ['Editing', 'Validation', 'Cancellation'], component: AsyncValidationExample, source: asyncValidationSource, file: 'AsyncValidationExample.tsx',
    instructions: ['Double-click a project code, enter ADMIN, and press Enter to see a rejected value.', 'Enter another code. It is saved after the check succeeds.', 'Change the value or press Escape during a check to cancel it.'],
    props: [
      {name: 'validateAsync', type: '(value, row, { signal }) => Promise<string | null | undefined>', description: 'Runs after validate passes. Resolve to a message to reject the value. The signal aborts superseded checks.'},
    ],
  },
  {
    id: 'custom-editors', title: 'Custom editors & labelled options', shortTitle: 'Custom editors', category: 'Interaction',
    description: 'Use a third-party date picker as a cell editor, and show labels for values stored as numbers.',
    tags: ['Editing', 'Date picker', 'Select options'], component: CustomEditorExample, source: customEditorSource, file: 'CustomEditorExample.tsx',
    instructions: ['Double-click a due date and choose a day. The calendar opens outside the grid and the choice is saved at once.', 'Choose a Sunday to see a rejected value. Press Escape twice to close the calendar and cancel.', 'Change a status. The list shows labels, and the saved value is a number.'],
    props: [
      {name: 'renderEditor', type: '({ row, value, onChange, onCommit, onCancel, error, validating }) => ReactNode', description: 'Supply any editor. Leaving the editor and its popups saves the value; Escape cancels it. Your editor decides what Enter does.'},
      {name: 'editorOptions / filterOptions', type: '(string | number | { value, label })[]', description: 'Choices for select editors and filters. Values keep their type. Quick search matches labels.'},
      {name: 'searchText', type: '(row: T) => string', description: 'Text that quick search matches for a column, when it differs from the value.'},
    ],
  },
  {
    id: 'extension', title: 'Accessors, events & overlays', shortTitle: 'Extending the grid', category: 'Advanced',
    description: 'Read nested data and derived values, customize interface text, respond to cell events, and handle loading and error states.',
    tags: ['Value getters', 'Overlays', 'Localization'], component: ExtensionExample, source: extensionSource, file: 'ExtensionExample.tsx',
    instructions: ['Search for a customer using the localized search field.', 'Choose Show loading or Show error, then use Try again to recover.', 'Click a cell or drag a range to see the callback output. The custom toolbar also receives the row count.'],
    props: [
      {name: 'field / valueGetter', type: 'GridColumn options', description: 'Read nested fields or calculate display values without mutating source rows.'},
      {name: 'loading / error / onRetry', type: 'boolean / Error / callback', description: 'Show status overlays and provide a recovery action.'},
      {name: 'localeText / renderToolbar', type: 'Partial<GridLocaleText> / callback', description: 'Customize interface strings and compose toolbar controls.'},
    ],
  },
  {
    id: 'charts', title: 'Charts connected to a grid', shortTitle: 'Charts', category: 'Advanced',
    description: 'Aggregate real grid records into an optional SVG chart, then select a chart mark to filter the data grid.',
    tags: ['Chart', 'Aggregation', 'Keyboard interaction'], component: ChartsExample, source: chartsSource, file: 'ChartsExample.tsx',
    instructions: ['Switch between bar, line, and pie charts.', 'Click a chart mark or focus it and press Enter to filter the grid by department.', 'Clear the selection to restore all rows. The chart is an opt-in entry point, so applications without charts need not import it.'],
    props: [
      {name: 'aggregateChartData', type: '@tablio/react/charts', description: 'Group numeric values by category before rendering a chart.'},
      {name: 'Chart', type: 'bar | line | scatter | pie', description: 'Accessible single-series SVG chart with optional datum callbacks.'},
      {name: 'onDatumClick', type: '(datum, index) => void', description: 'Connect chart interactions to application state.'},
    ],
  },
  {
    id: 'worker', title: 'Worker sorting and filtering', shortTitle: 'Worker processing', category: 'Advanced',
    description: 'Process 20,000 cloneable records in a module worker while keeping the interface responsive and rendering only visible results.',
    tags: ['Web Worker', 'Cancellation', 'Virtualization'], component: WorkerExample, source: workerSource, file: 'WorkerExample.tsx',
    instructions: ['Search for a record ID or name while the worker sorts by score.', 'Change sort direction; the previous operation is aborted when a new one starts.', 'The worker copies input and output rows, so benchmark that transfer cost for your data before enabling it in production.'],
    props: [
      {name: 'createGridWorker', type: '@tablio/react/worker', description: 'Creates a lazy module worker with bounded jobs and cancellation.'},
      {name: 'worker.run', type: 'Promise<T[]>', description: 'Sort and filter cloneable rows; pass an AbortSignal to cancel stale requests.'},
      {name: 'worker.dispose', type: '() => void', description: 'Terminate the worker and release pending jobs on unmount.'},
    ],
  },
  {
    id: 'models', title: 'Tree, pivot & formulas', shortTitle: 'Tree, pivot & formulas', category: 'Advanced',
    description: 'Combine validated tree data, client pivot results, and the safe numeric formula evaluator in one working example.',
    tags: ['Tree data', 'Pivoting', 'Formulas'], component: ModelsExample, source: modelsSource, file: 'ModelsExample.tsx',
    instructions: ['Expand and collapse the team hierarchy. Parent IDs are validated and the grid preserves the tree structure.', 'The pivot groups by team, pivots by person, and sums hours.', 'Formula columns compile once and calculate cost from hours and rate without evaluating JavaScript.'],
    props: [
      {name: 'treeParentId / expandedGroupIds', type: 'callbacks / Set | "all"', description: 'Build and control a client tree hierarchy.'},
      {name: 'PivotGrid', type: 'rowGroupBy / pivotBy / values', description: 'Render a client pivot result with aggregations.'},
      {name: 'createFormulaEvaluator', type: '@tablio/react/formulas', description: 'Compile safe numeric formulas with references and bounded functions.'},
    ],
  },
  {
    id: 'colors', title: 'Dark mode & your colors', shortTitle: 'Dark mode & colors', category: 'Essentials',
    description: 'Give the grid your primary, secondary and other brand colors, in light and dark. Pick a ready-made set or choose your own.',
    tags: ['Dark mode', 'Brand colors', 'Ready-made sets'], component: ColorsExample, source: colorsSource, file: 'ColorsExample.tsx',
    instructions: ['Pick a color set, then switch Mode between Light and Dark. Follow system uses your device setting.', 'Change Primary: selection, focus and switches follow. Change Secondary: grouped rows and chips follow.', 'Select a row, right-click a header and open Columns to see the colors in the menus.'],
    props: [
      {name: 'theme', type: "'light' | 'dark' | 'auto' | string", description: 'auto follows the system setting. Other built-in themes: minimal, enterprise and spreadsheet.'},
      {name: 'colors', type: 'GridColors | { light, dark }', description: 'primary, secondary, background, surface, header, text, headerText, border, selection, hover and danger. All optional; missing shades are derived.'},
      {name: 'palettes', type: '@tablio/react/themes', description: 'Ready-made light and dark sets: blue, emerald, violet, rose, amber and slate.'},
    ],
  },
  {
    id: 'controls', title: 'Built-in controls', shortTitle: 'Built-in controls', category: 'Essentials',
    description: 'Use the package toolbar and filters directly: global search, column inputs, select-all, page size, density, theme, and full-viewport display.',
    tags: ['Package controls', 'Filters', 'Themes'], component: ControlsExample, source: controlsSource, file: 'ControlsExample.tsx',
    instructions: ['Search and combine column filters. Select-all applies to eligible filtered rows.', 'Change the density and page size. Column filters stay aligned while scrolling horizontally.', 'Toggle the theme or enter full screen. Press Escape to return. All these controls are implemented in @tablio/react.'],
    props: [
      {name: 'showQuickFilter / showColumnFilters', type: 'boolean', description: 'Enable global and column filter inputs.'},
      {name: 'enableRowSelection / selectAllMode', type: 'boolean / all | filtered | page', description: 'Built-in selection with explicit select-all scope.'},
      {name: 'showDensitySelector / theme', type: 'boolean / light | dark', description: 'Built-in density presets and CSS-variable themes.'},
    ],
  },
  {
    id: 'history', title: 'Editing with undo & redo', shortTitle: 'Undo & redo', category: 'Interaction',
    description: 'Use typed number and select editors with a bounded edit history. Keep updates immutable, validate a pasted batch before committing, and undo the whole operation.',
    tags: ['Native editors', 'Undo / redo', 'Atomic edits'], component: HistoryExample, source: historySource, file: 'HistoryExample.tsx',
    instructions: ['Double-click Salary for a number editor or Status for a select editor.', 'Commit with Enter, then Undo and Redo. A new edit clears redo history.', 'Add sample row to try an immutable transaction; Undo removes it. Reset history restores the original data.'],
    props: [
      {name: 'useGridHistory', type: 'hook', description: 'Returns rows, edit/paste callbacks, transactions, undo, redo, and reset.'},
      {name: 'editor / editorOptions', type: 'GridColumn options', description: 'Choose text, number, date, select, or checkbox editors.'},
      {name: 'valueSetter', type: '({row, value}) => T', description: 'Return an immutable row for nested or custom field updates.'},
    ],
  },
  {
    id: 'details', title: 'Detail panels & row actions', shortTitle: 'Details & actions', category: 'Interaction',
    description: 'Expand a record into a custom detail panel and add action buttons. Detail rows participate in virtual scrolling while pagination continues to count source records.',
    tags: ['Detail panels', 'Row actions', 'Virtualization'], component: DetailsExample, source: detailsSource, file: 'DetailsExample.tsx',
    instructions: ['Expand an employee with the + button. The panel has its own fixed height.', 'Scroll horizontally to reach Review; its button does not trigger grid editing or cell keyboard navigation.', 'Detail panels currently work with client data. Use expandedDetailIds to control expansion from your app.'],
    props: [
      {name: 'renderDetailPanel / detailRowHeight', type: 'render callback / number', description: 'Supply detail content and a fixed panel height.'},
      {name: 'renderRowActions', type: '({row, rowId}) => ReactNode', description: 'Adds an actions column with application-owned controls.'},
      {name: 'expandedDetailIds', type: 'ReadonlySet<string | number>', description: 'Optional controlled expansion state.'},
    ],
  },
  {
    id: 'state', title: 'Save & restore grid state', shortTitle: 'Saved grid state', category: 'Advanced',
    description: 'Capture a versioned JSON snapshot of column layout, sorting, search, column filters, paging, density, and row selection. Restore it through a validated grid API.',
    tags: ['State snapshots', 'Auto size', 'Grid API'], component: StateExample, source: stateSource, file: 'StateExample.tsx',
    instructions: ['Change sorting, selection, or search and save a snapshot.', 'Make more changes and restore the saved state. Inspect the JSON to see what was captured.', 'Auto size samples up to 100 records using text measurements. Custom renderer geometry is not measured. Snapshots here stay in memory.'],
    props: [
      {name: 'apiRef.getState / restoreState', type: 'GridState', description: 'Capture a view and restore it. Older saved views are upgraded. Controlled props receive callbacks.'},
      {name: 'initialState', type: 'Partial<GridState>', description: 'Initial values for uncontrolled view state.'},
      {name: 'autoSizeColumns', type: '(ids?, sampleSize?) => void', description: 'Bounded text-based autosizing; sample range is 1–1000 rows.'},
    ],
  },
  {
    id: 'basic', title: 'Basic example', shortTitle: 'Basic table', category: 'Essentials',
    description: 'Your first React Tablio. A complete employee directory with sorting, pagination, and a built-in column menu, in just a few lines of React.',
    tags: ['Sorting', 'Pagination', 'Column menu'], component: BasicExample, source: basicSource, file: 'BasicExample.tsx',
    instructions: ['Click a column heading to cycle through ascending, descending, and unsorted. Hold Shift to sort multiple columns.', 'Use Previous and Next to browse the 24 fictional employees, six at a time.', 'Open Columns to toggle visibility or pin a column. Drag a header edge to resize it.'],
    props: [
      { name: 'rows', type: 'readonly T[]', description: 'Stable array of records to display.' },
      { name: 'columns', type: 'GridColumn<T>[]', description: 'Column definitions, including headers and cell renderers.' },
      { name: 'getRowId', type: '(row: T) => string | number', description: 'Returns a stable, unique identity for each row.' },
      { name: 'pagination / pageSize', type: 'boolean / number', description: 'Enable pagination and choose the number of rows per page.' },
    ],
  },
  {
    id: 'filtering', title: 'Filtering & search', shortTitle: 'Filtering & search', category: 'Essentials',
    description: 'Find the right records with a global text search and composable, typed filters. Combine department and status filters without changing your source data.',
    tags: ['Global search', 'Typed filters', 'Controlled state'], component: FilteringExample, source: filteringSource, file: 'FilteringExample.tsx',
    instructions: ['Search a name, role, department, or any other displayed field.', 'Choose a department and enable Active only to combine conditions with AND.', 'Try a search with no matches to see the empty state, then use Clear filters to reset.'],
    props: [
      { name: 'query', type: 'string', description: 'Case-insensitive quick search across column values.' },
      { name: 'filterExpression', type: 'FilterExpression', description: 'Typed text, number, date, or set filters; supports AND, OR, and NOT.' },
      { name: 'page / onPageChange', type: 'number / callback', description: 'Controlled, zero-based page. This example resets it when a filter changes.' },
    ],
  },
  {
    id: 'selection', title: 'Row selection & export', shortTitle: 'Selection & export', category: 'Essentials',
    description: 'Keep row selection in React state and take your data with you. Export selected employees or the full directory as a CSV file.',
    tags: ['Checkbox selection', 'CSV export', 'Grid API'], component: SelectionExample, source: selectionSource, file: 'SelectionExample.tsx',
    instructions: ['Select rows with the checkboxes. Selection persists as you move between pages.', 'Select all includes the full dataset, including rows on other pages.', 'Export selected to CSV downloads selected records. With nothing selected, the button exports all records.'],
    props: [
      { name: 'selectedIds', type: 'ReadonlySet<string | number>', description: 'Application-owned selected row IDs.' },
      { name: 'onSelectionChange', type: '(ids: Set) => void', description: 'Receives the proposed selection and enables checkboxes.' },
      { name: 'apiRef', type: 'MutableRefObject<GridApi | null>', description: 'Access CSV export, scrolling, column state, and copy methods.' },
    ],
  },
  {
    id: 'editing', title: 'Inline editing', shortTitle: 'Inline editing', category: 'Interaction',
    description: 'Turn cells into editors with parsing and validation. Commit changes immutably in your application, including batches pasted from a spreadsheet.',
    tags: ['Validation', 'Cell editing', 'Paste'], component: EditingExample, source: editingSource, file: 'EditingExample.tsx',
    instructions: ['Double-click Role or Salary. Press Enter to save or Escape to cancel.', 'Try a negative salary or a blank role to see validation. These values will not be committed.', 'Select an editable cell and paste tab-separated values. Changes are local to this example; Reset data restores the original records.'],
    props: [
      { name: 'editable / parse / validate', type: 'GridColumn options', description: 'Enable editing, convert input text, and reject invalid values.' },
      { name: 'onCellEdit', type: '(change: CellEdit<T>) => void', description: 'Proposes an edit. The app must update rows to commit it.' },
      { name: 'onPasteCells', type: '(changes: CellEdit<T>[]) => void', description: 'Receives a complete parsed and validated paste batch.' },
    ],
  },
  {
    id: 'excel-print', title: 'Excel, print & PDF', shortTitle: 'Excel, print & PDF', category: 'Interaction',
    description: 'Export what the grid shows to a real .xlsx file, import a workbook with validation, or open a print layout with every row.',
    tags: ['Excel export', 'Excel import', 'Print'], component: ExcelPrintExample, source: excelPrintSource, file: 'ExcelPrintExample.tsx',
    instructions: ['Filter or sort the invoices, then export. Numbers and dates stay numbers and dates in Excel.', 'Import the exported file to add its rows. An invalid value stops the import and names the Excel row.', 'Choose Save as PDF in the print dialog to create a PDF.'],
    props: [
      { name: 'apiRef.getExportData', type: '({ selectedOnly? }) => { rows, columns }', description: 'Filtered, sorted rows and visible columns in display order.' },
      { name: 'downloadXlsx / toXlsx', type: '@tablio/react/excel', description: 'Create a workbook and download it, or get its bytes.' },
      { name: 'readXlsx / rowsFromSheet', type: '@tablio/react/excel', description: 'Read typed values, then match headers to columns and validate them.' },
      { name: 'column.excelFormat', type: 'string', description: 'Excel number format, such as #,##0.00.' },
      { name: 'printRows / toPrintHtml', type: '@tablio/react/print', description: 'Print every row through the browser, or get the HTML.' },
    ],
  },
  {
    id: 'filter-builder', title: 'Filter builder', shortTitle: 'Filter builder', category: 'Interaction',
    description: 'Let people combine conditions and nested groups without writing a filter expression.',
    tags: ['Nested groups', 'Typed operators', 'Saved filters'], component: FilterBuilderExample, source: filterBuilderSource, file: 'FilterBuilderExample.tsx',
    instructions: ['Change the salary condition, or add a condition for another column.', 'Set Match to “any of these” or “none of these”, or add a nested group.', 'Open Filter expression to see the value your app can save and load.'],
    props: [
      { name: 'FilterBuilder', type: '@tablio/react/filters', description: 'Edits a filter expression with value and onChange. Unfinished conditions are not applied.' },
      { name: 'filterExpression', type: 'FilterExpression | null', description: 'Typed filter applied by the grid.' },
    ],
  },
  {
    id: 'batch-editing', title: 'Batch editing', shortTitle: 'Batch editing', category: 'Interaction',
    description: 'Collect edits as drafts, see which cells changed, and save them in one request.',
    tags: ['Drafts', 'Save & discard', 'Error recovery'], component: BatchEditingExample, source: batchEditingSource, file: 'BatchEditingExample.tsx',
    instructions: ['Edit a few cells. Each unsaved cell gets a corner mark and a tooltip with the old value.', 'Turn on Make saving fail and save. The drafts stay, so nothing has to be typed again.', 'Save or discard. Typing the original value back also clears a draft.'],
    props: [
      { name: 'useBatchEditing', type: '(rows, { getRowId, columns, onSave })', description: 'Returns rows with drafts, changes, save, discard, saving and error.' },
      { name: 'onSave', type: '(changes) => void | Promise', description: 'Send the changes and update your rows. Reject to keep the drafts.' },
    ],
  },
  {
    id: 'conditional-formatting', title: 'Conditional formatting', shortTitle: 'Conditional formatting', category: 'Interaction',
    description: 'Highlight cells and rows from rules, and color a column by value.',
    tags: ['Rules', 'Color scales', 'Row styles'], component: FormattingExample, source: formattingSource, file: 'FormattingExample.tsx',
    instructions: ['Targets below 60% are highlighted, and hovering one explains why.', 'Employees on leave are styled across the whole row.', 'Salary uses a color scale from the lowest to the highest value.'],
    props: [
      { name: 'getCellFormat', type: '({ row, columnId, value }) => { style, className, title }', description: 'Formats a cell. Runs for every rendered cell, so keep it fast.' },
      { name: 'createConditionalFormat', type: '@tablio/react/formatting', description: 'Builds getCellFormat from rules and color scales.' },
      { name: 'combineFormats', type: '@tablio/react/formatting', description: 'Combines several getCellFormat functions.' },
    ],
  },
  {
    id: 'fill-reorder', title: 'Fill handle & row dragging', shortTitle: 'Fill & row dragging', category: 'Interaction',
    description: 'Continue values across cells and drag rows into order, with undo for both.',
    tags: ['Fill handle', 'Row dragging', 'Keyboard'], component: FillReorderExample, source: fillReorderSource, file: 'FillReorderExample.tsx',
    instructions: ['Select the first two Start or Hours cells, then drag the corner square down to continue the series.', 'Or select a range and press Ctrl+D to fill down, or Ctrl+R to fill right.', 'Drag a row by its handle, or press Alt+Up or Alt+Down in a row.'],
    props: [
      { name: 'enableFillHandle', type: 'boolean', description: 'Adds the fill handle and shortcuts. Needs cellSelection and onPasteCells.' },
      { name: 'onRowReorder', type: '({ id, targetId, position }) => void', description: 'Adds drag handles. Apply the move with moveRow or useGridHistory. Unavailable while sorted, grouped or in a tree.' },
      { name: 'moveRow', type: '(rows, getRowId, move) => rows', description: 'Returns a new array with one row moved.' },
    ],
  },
  {
    id: 'columns', title: 'Column controls', shortTitle: 'Column controls', category: 'Interaction',
    description: 'Let users arrange their workspace. Resize, reorder, hide, and pin columns while keeping the resulting column state in React.',
    tags: ['Pinning', 'Resizing', 'Visibility'], component: ColumnsExample, source: columnsSource, file: 'ColumnsExample.tsx',
    instructions: ['The employee column starts pinned to the left. Resize the browser to try horizontal scrolling.', 'Right-click a header, or use its menu button, to sort, pin, move, auto size or hide the column. From the keyboard, press Alt+Down on a header.', 'Drag a header to a new place; the other columns make room as you go. Open Columns to reorder, hide and pin from one list.', 'Resize with the edge of a header, or press Shift+Left or Shift+Right. Inspect column state to see each change.'],
    props: [
      { name: 'columnState', type: 'GridColumnState[]', description: 'Controlled column widths, order, visibility, and pinning.' },
      { name: 'onColumnStateChange', type: '(state: GridColumnState[]) => void', description: 'Receives column changes. Store them in application state.' },
      { name: 'showToolbar', type: 'boolean', description: 'Shows the row count and built-in column controls.' },
      { name: 'enableColumnMenu', type: 'boolean', description: 'Header menu, also opened by right-click. On by default.' },
      { name: 'fillWidth', type: 'boolean', description: 'Stretches columns without a saved width to fill the grid. On by default.' },
    ],
  },
  {
    id: 'grouping', title: 'Grouping & aggregation', shortTitle: 'Grouping & aggregation', category: 'Advanced',
    description: 'See the bigger picture. Organize employees by department, expand groups on demand, and calculate salary totals for each team.',
    tags: ['Row groups', 'Aggregation', 'Expansion'], component: GroupingExample, source: groupingSource, file: 'GroupingExample.tsx',
    instructions: ['Drag a header, such as Status, onto the bar above the grid to group by it. Remove a group with its × button.', 'Right-click Salary and open Summary to switch between sum, average, minimum, maximum and count.', 'Click a group to expand it, or use Expand all and Collapse all to control expansion. Grouping works on the client dataset.'],
    props: [
      { name: 'enableGrouping', type: 'boolean', description: 'Lets users group and summarize from the grid. Needs client rows; not for trees.' },
      { name: 'groupBy / onGroupByChange', type: 'string[] / callback', description: 'Ordered column IDs used to form groups. Omit groupBy to let the grid keep it.' },
      { name: 'aggregations / onAggregationsChange', type: 'Record<string, Aggregation> / callback', description: 'Per-column sum, count, avg, min, max, first, or last aggregation.' },
      { name: 'expandedGroupIds', type: 'ReadonlySet | "all"', description: 'Controls which groups are expanded.' },
    ],
  },
  {
    id: 'custom-cells', title: 'Custom cells & sparklines', shortTitle: 'Custom cells', category: 'Interaction',
    description: 'Make the data easier to read with your own React cell renderers. Combine employee avatars, status badges, progress indicators, and SVG sparklines.',
    tags: ['Cell renderers', 'Sparklines', 'Formatting'], component: CustomCellsExample, source: customSource, file: 'CustomCellsExample.tsx',
    instructions: ['Sort Quarterly target to compare numeric progress while keeping the custom renderer.', 'Each activity sparkline uses the optional @tablio/react/charts entry point and has an accessible label.', 'Open the columns.tsx source tab for the shared employee and status renderers. Their visual styling lives in src/styles.css.'],
    props: [
      { name: 'column.render', type: '({ row, value, rowId }) => ReactNode', description: 'Render custom React content for a data cell.' },
      { name: 'column.format', type: '(value, row?) => ReactNode', description: 'Format a value, for example as a currency.' },
      { name: 'Sparkline', type: '@tablio/react/charts', description: 'Optional bounded SVG sparkline with values, color, dimensions, and label.' },
    ],
  },
  {
    id: 'million-rows', title: 'One million rows', shortTitle: 'Million rows', category: 'Advanced',
    description: 'Sort, search and scroll a million client-side rows, with taller rows where a note needs more space.',
    tags: ['1,000,000 rows', 'Variable row heights', 'getRowHeight'], component: MillionRowsExample, source: millionRowsSource, file: 'MillionRowsExample.tsx',
    instructions: ['Scroll quickly or use Last row. Only the visible rows are in the page.', 'Click Quantity to sort a million rows, or search for INITECH.', 'Turn off Taller rows for notes to switch back to fixed-height rows.'],
    props: [
      { name: 'getRowHeight', type: '({ row, rowId, index }) => number | undefined', description: 'Height for one row in pixels. Return undefined to use rowHeight. Keep the function stable.' },
      { name: 'rowHeight', type: 'number', description: 'Default row height. Density sets it when omitted.' },
      { name: 'apiRef.scrollToRow', type: '(index: number) => void', description: 'Scroll to a zero-based displayed row index.' },
    ],
  },
  {
    id: 'virtualization', title: 'Row virtualization', shortTitle: 'Virtualization', category: 'Advanced',
    description: 'Explore a larger dataset without mounting every row. The grid renders a moving window of records with a small overscan buffer.',
    tags: ['100,000 rows', 'Virtual scrolling', 'Imperative API'], component: VirtualizationExample, source: virtualizationSource, file: 'VirtualizationExample.tsx',
    instructions: ['Choose 1,000, 10,000, or 100,000 generated records.', 'Use Last row to jump to the end and First row to return. The pinned Row ID helps track your position.', 'Sorting still processes the client dataset. Virtualization bounds rendered rows; it does not move sorting or filtering to a worker.'],
    props: [
      { name: 'rowHeight', type: 'number', description: 'Fixed row height in CSS pixels; must be at least 20.' },
      { name: 'overscan', type: 'number', description: 'Extra rows rendered outside the visible viewport.' },
      { name: 'apiRef.scrollToRow', type: '(index: number) => void', description: 'Scroll to a zero-based displayed row index.' },
    ],
  },
  {
    id: 'remote', title: 'Remote data loading', shortTitle: 'Remote data', category: 'Advanced',
    description: 'Load only the blocks you need. This self-contained demo simulates an API with a short delay, cached blocks, cancellation, and server-style sorting.',
    tags: ['Block loading', 'Caching', 'Async data'], component: RemoteExample, source: remoteSource, file: 'RemoteExample.tsx',
    instructions: ['Scroll to request new blocks. The counter shows completed block loads.', 'Sort a column to reset the datasource and request the newly ordered records.', 'Reload data clears the cache. This demo runs in your browser; replace its load function with fetch to connect your API.'],
    props: [
      { name: 'datasource', type: 'BlockDatasource<T, Query>', description: 'Stable datasource created with createBlockDatasource.' },
      { name: 'load', type: 'async ({ startRow, endRow, query, signal })', description: 'Returns { rows, rowCount }. Respect the AbortSignal in your transport.' },
      { name: 'sort / onSortChange', type: 'Sort[] / callback', description: 'Remote sorting is application-owned. Reset the datasource with the new query.' },
    ],
  },
  {
    id: 'remote-tree', title: 'Tree data from the server', shortTitle: 'Remote tree', category: 'Advanced',
    description: 'Open a branch and the grid asks for the rows below it, one block at a time. A branch may hold thousands of rows, and closed branches stay cached.',
    tags: ['Server-side tree', 'Lazy loading', 'Refresh'], component: RemoteTreeExample, source: remoteTreeSource, file: 'RemoteTreeExample.tsx',
    instructions: ['Open a region, then a warehouse with 5,000 shelves. Watch the request counter.', 'Close a branch and open it again: it comes from the cache.', 'Refresh loads everything again while the old rows stay visible. Pass parentId to refresh one branch.'],
    props: [
      { name: 'createTreeDatasource', type: '({ load, getRowId, hasChildren })', description: 'A datasource whose branches load when they open. Give it to RemoteDataGrid.' },
      { name: 'load (tree)', type: 'async ({ parentId, parent, path, startRow, endRow, query, signal })', description: 'Returns { rows, rowCount }: the direct children of the parent. parentId is null for the outermost rows.' },
      { name: 'refresh', type: '({ parentId? }) => void', description: 'Loads again without removing the present rows.' },
    ],
  },
  {
    id: 'remote-groups', title: 'Grouping on the server', shortTitle: 'Remote groups', category: 'Advanced',
    description: 'The server groups the rows and calculates the totals. The grid only receives the groups you see and the rows of the groups you open.',
    tags: ['Server-side grouping', 'Aggregates', 'Lazy loading'], component: RemoteGroupsExample, source: remoteGroupsSource, file: 'RemoteGroupsExample.tsx',
    instructions: ['Open a department, then a status. The last request shows what the server was asked for.', 'Choose another grouping to start over with new groups.', 'Average salaries come from the server, next to each group.'],
    props: [
      { name: 'createGroupDatasource', type: '({ load, getRowId, groupBy })', description: 'A datasource for groups made by the server.' },
      { name: 'load (groups)', type: 'async ({ groupBy, groupKeys, startRow, endRow, query, signal })', description: 'Returns { groups, rowCount } while columns are left to group by, and { rows, rowCount } inside the last group.' },
      { name: 'setGroupBy', type: '(columnIds: string[]) => void', description: 'Groups by other columns.' },
    ],
  },
  {
    id: 'remote-pivot', title: 'Pivot on the server', shortTitle: 'Remote pivot', category: 'Advanced',
    description: 'Send the pivot dimensions to the server and show its result. Generated columns arrive with the first rows.',
    tags: ['Server-side pivot', 'Generated columns'], component: RemotePivotExample, source: remotePivotSource, file: 'RemotePivotExample.tsx',
    instructions: ['Change what goes across the top. The columns follow the answer of the server.', 'Switch between average, highest and count.', 'getColumn gives each generated column its header and format.'],
    props: [
      { name: 'createPivotDatasource', type: '({ load, rowGroupBy, pivotBy, values })', description: 'A datasource for RemotePivotGrid. setPivot changes the dimensions.' },
      { name: 'load (pivot)', type: 'async ({ pivot, startRow, endRow, query, signal })', description: 'Returns { rows, columns, rowCount }, in the same shape as pivotRows.' },
      { name: 'getColumn', type: '(column: PivotColumn) => Partial<GridColumn>', description: 'Adjusts a generated column.' },
    ],
  },
  {
    id: 'live-updates', title: 'Live updates', shortTitle: 'Live updates', category: 'Advanced',
    description: 'Changes from a WebSocket appear in the rows as they happen. Messages are applied in batches, and a lost connection comes back by itself.',
    tags: ['WebSocket', 'Real time', 'Reconnect'], component: LiveUpdatesExample, source: liveUpdatesSource, file: 'LiveUpdatesExample.tsx',
    instructions: ['Watch the first rows change. Click a cell: the selection stays while its row changes.', 'Drop the connection. It opens again after a pause, and the rows are refreshed because messages were missed.', 'The demo plays the server. Pass url instead of createSocket to use a real WebSocket.'],
    props: [
      { name: 'connectLiveUpdates', type: '({ url, target, getRowId, parse })', description: 'Connects a WebSocket to a datasource, or to any object with applyTransaction.' },
      { name: 'applyTransaction', type: '({ add, update, patch, upsert, remove })', description: 'Changes cached rows. Added and removed rows cause a refresh.' },
      { name: 'getRowVersion', type: '(row: T) => number', description: 'Keeps the newer row when messages arrive in the wrong order.' },
    ],
  },
  {
    id: 'optimistic-editing', title: 'Optimistic editing', shortTitle: 'Optimistic editing', category: 'Editing',
    description: 'An edit shows at once and is saved in the background. If the server refuses it, only that edit is taken back.',
    tags: ['Rollback', 'Retry', 'Remote editing'], component: OptimisticEditingExample, source: optimisticEditingSource, file: 'OptimisticEditingExample.tsx',
    instructions: ['Double-click a cell, change it and press Enter. It is dimmed until it is saved.', 'Let saving fail, then edit again: the old value returns with a red outline.', 'Turn failing off and choose Try again.'],
    props: [
      { name: 'useRemoteEditing', type: '(datasource, { columns, save, onError })', description: 'Optimistic editing for remote rows. save may return the saved rows.' },
      { name: 'useOptimisticEditing', type: '(rows, { getRowId, columns, save, onError })', description: 'The same for rows you own. save must update your rows before it resolves.' },
      { name: 'failures / retry / dismiss', type: 'array / function / function', description: 'What could not be saved, and what to do about it.' },
    ],
  },
  {
    id: 'remote-details', title: 'Details from the server', shortTitle: 'Remote details', category: 'Advanced',
    description: 'Open one of 100,000 orders and load its lines at that moment. Loaded details stay cached when the panel scrolls away.',
    tags: ['Master-detail', 'Nested grid', 'Caching'], component: RemoteDetailsExample, source: remoteDetailsSource, file: 'RemoteDetailsExample.tsx',
    instructions: ['Use + to open an order. Its lines are a grid of their own.', 'Close it and open it again: there is no second request.', 'Let details fail to see the message and the Retry button.'],
    props: [
      { name: 'createDetailLoader', type: '({ load, maxEntries, maxAge })', description: 'Loads and caches one record per opened row. invalidate(id) loads it again.' },
      { name: 'RemoteDetail', type: 'loader, id, row, children', description: 'Shows loading, failure with retry, or the loaded data.' },
    ],
  },
  {
    id: 'keyboard', title: 'Keyboard only', shortTitle: 'Keyboard', category: 'Essentials',
    description: 'Move, select, edit and open rows without touching the mouse. Choose whether Tab goes through the cells or leaves the grid.',
    tags: ['Accessibility', 'Shortcuts', 'Focus'], component: KeyboardExample, source: keyboardSource, file: 'KeyboardExample.tsx',
    instructions: ['Press Tab until a name is outlined. Press Enter, type a new name, then press Tab: it is saved and the next cell is ready.', 'Press Space to select a row, Ctrl + A for all rows, and Alt + Enter to open details.', 'Tick “Tab leaves the grid” and press Tab in a cell. You land on the button below.'],
    props: [
      { name: 'tabNavigation', type: "'cells' | 'exit'", description: 'cells (default) moves through all cells. exit leaves the grid; arrow keys move between cells.' },
    ],
  },
  {
    id: 'localization', title: 'Languages & right to left', shortTitle: 'Languages & RTL', category: 'Appearance',
    description: 'Show the grid in another language. Arabic and Hebrew also turn it around: columns, menus, paging and arrow keys.',
    tags: ['Translations', 'RTL', 'Number formats'], component: LocalizationExample, source: localizationSource, file: 'LocalizationExample.tsx',
    instructions: ['Choose a language. Texts, numbers and country names change with it.', 'In Arabic, move with the arrow keys and drag a header: both follow what you see.', 'Right-click a header to see the translated menu.'],
    props: [
      { name: 'locale', type: 'GridLocale', description: 'Text, number format and direction. Ready-made: ar, de, es, fr, he, hi and ta from @tablio/react/locales.' },
      { name: 'direction', type: "'ltr' | 'rtl'", description: 'Overrides the direction of the locale or the page.' },
    ],
  },
];
