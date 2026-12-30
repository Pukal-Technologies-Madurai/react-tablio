import { Link } from 'react-router-dom';
import PropsTable from '../components/PropsTable';
import { examples, type PropRow } from '../examples/registry';
import { packageVersion } from '../version';

const coreProps: PropRow[] = [
  { name: 'height / rowHeight', type: 'number', description: 'Defaults: 480 / 36. Minimums: 100 / 20 CSS pixels.' },
  { name: 'sort / onSortChange', type: 'Sort[] / callback', description: 'Controlled multi-sort. Omit sort to use internal sorting state.' },
  { name: 'loading / error / onRetry', type: 'boolean / unknown / callback', description: 'Loading, empty, and error overlays with an optional retry action.' },
  { name: 'ariaLabel', type: 'string', description: 'Accessible grid name. Defaults to "Data grid".' },
  { name: 'isRowSelectable', type: '(row: T) => boolean', description: 'Restricts which rows can be selected.' },
  { name: 'cellSelection', type: 'boolean', description: 'Enables rectangular cell selection and clipboard interactions.' },
  { name: 'treeParentId', type: '(row: T) => ID | null | undefined', description: 'Forms a hierarchy from row parent identities.' },
];

export default function ApiReference() {
  const rows = examples.flatMap(example => example.props).filter((row, index, all) => all.findIndex(item => item.name === row.name) === index);
  return <article>
    <div className="breadcrumb"><Link to="/docs">Documentation</Link><span>/</span><strong>API reference</strong></div>
    <header className="page-heading"><div className="eyebrow">v{packageVersion}</div><h1>The building blocks.</h1><p>A practical reference for the props and exports used in these demos. The package’s TypeScript declarations are the complete source of truth.</p></header>
    <section className="doc-section" id="components"><h2>Components & entry points</h2><PropsTable rows={[
      { name: 'DataGrid', type: '@tablio/react', description: 'Client-side virtualized grid with sorting, filtering, selection, editing, and grouping.' },
      { name: 'RemoteDataGrid', type: '@tablio/react', description: 'Virtualized grid connected to a datasource: a flat list, a tree or groups.' },
      { name: 'PivotGrid', type: '@tablio/react', description: 'Pivot with rowGroupBy, pivotBy, and aggregated values.' },
      { name: 'RemotePivotGrid / RemoteDetail', type: '@tablio/react', description: 'A pivot calculated by the server, and a detail panel that loads its own data.' },
      { name: 'useRemoteEditing / useOptimisticEditing', type: '@tablio/react', description: 'Show edits at once and roll them back when saving fails.' },
      { name: 'Sparkline / Chart', type: '@tablio/react/charts', description: 'Opt-in SVG sparklines and single-series chart primitives.' },
      { name: 'createBlockDatasource', type: '@tablio/react/datasource', description: 'Bounded block cache with cancellation, concurrency limits, retry, refresh, live row changes, maxAge and prefetchBlocks.' },
      { name: 'createTreeDatasource / createGroupDatasource', type: '@tablio/react/datasource', description: 'Levels that load when they open: tree rows, or groups made by the server.' },
      { name: 'createPivotDatasource / createDetailLoader', type: '@tablio/react/datasource', description: 'Server pivots, and one cached record per opened row.' },
      { name: 'connectLiveUpdates', type: '@tablio/react/live', description: 'WebSocket updates with batching and automatic reconnection.' },
      { name: 'applyTransaction / mergeTransactions', type: '@tablio/react/core', description: 'Add, update, patch, upsert and remove rows, and join several such changes into one.' },
      { name: 'createGridWorker', type: '@tablio/react/worker', description: 'Optional worker processing for structured-cloneable data.' },
      { name: 'toXlsx / readXlsx', type: '@tablio/react/excel', description: 'Excel export and import without a spreadsheet library.' },
      { name: 'printRows', type: '@tablio/react/print', description: 'Print layout with every row; the print dialog can save a PDF.' },
      { name: 'FilterBuilder', type: '@tablio/react/filters', description: 'Visual editor for filter expressions.' },
      { name: 'createConditionalFormat', type: '@tablio/react/formatting', description: 'Rules and color scales for getCellFormat.' },
      { name: 'useTablio', type: '@tablio/react/headless', description: 'The engine as a hook, for a table with your own markup. Also useSorting, useSelection, usePagination, useEditing and useVirtualization.' },
      { name: 'definePlugin / persistState / statusBar', type: '@tablio/react/plugins', description: 'Write plugins, or use the ready-made ones for saved layouts and range totals.' },
      { name: 'columnHelper', type: '@tablio/react', description: 'Typed columns: callbacks know the type of their value.' },
      { name: 'createThemeCss / themeVariables', type: '@tablio/react/themes', description: 'Custom themes as a stylesheet or a style prop.' },
      { name: 'palettes', type: '@tablio/react/themes', description: 'Ready-made light and dark sets for the colors prop.' },
      { name: 'createFormulaEvaluator', type: '@tablio/react/formulas', description: 'Validated numeric formulas with references and arithmetic.' },
    ]} /></section>
    <section className="doc-section" id="props"><h2>Props & options used in the examples</h2><PropsTable rows={rows} /></section>
    <section className="doc-section"><h2>Additional grid props</h2><PropsTable rows={coreProps} /></section>
    <section className="doc-section" id="keyboard"><h2>Keyboard interaction</h2><PropsTable rows={[
      { name: 'Move between cells', type: 'Arrow keys', description: 'Navigate the grid from a focused cell.' },
      { name: 'Jump within the grid', type: 'Home / End / Page Up / Page Down', description: 'Navigate to column edges or move a viewport at a time.' },
      { name: 'Select a row', type: 'Space', description: 'Toggle the focused row when selection is enabled.' },
      { name: 'Edit a cell', type: 'Enter / F2', description: 'Begin editing an editable cell. Enter commits; Escape cancels.' },
      { name: 'Copy / paste', type: 'Ctrl or Cmd + C / V', description: 'Uses cell selection and the clipboard. Paste requires an application callback.' },
      { name: 'Fill down / right', type: 'Ctrl or Cmd + D / R', description: 'Copies the first row or column of the range when the fill handle is enabled.' },
      { name: 'Move a row', type: 'Alt + Up / Down', description: 'When onRowReorder is set and the grid is not sorted, grouped or a tree.' },
      { name: 'Open or close a tree or group row', type: 'Right / Left', description: 'In the first column. Left on a closed row moves to its parent.' },
      { name: 'Move between headers', type: 'Left / Right / Home / End', description: 'The header is one Tab stop. Down moves into the rows.' },
      { name: 'Resize a column', type: 'Shift + Left / Right', description: 'Changes the width of the focused header’s column by 10 pixels.' },
      { name: 'Open the column menu', type: 'Alt + Down', description: 'From a header. The menu key and Shift + F10 work too.' },
    ]} /></section>
    <section className="doc-section" id="boundaries"><h2>Current boundaries</h2><ul className="prose-list"><li>Remote sorting and filtering belong to your backend. Remote grids do not support client pagination or client grouping. Detail panels are not available inside remote trees and groups.</li><li>Rows have a fixed height. Avoid pinning more columns than the viewport can display.</li><li>Excel files hold values, column widths and number formats, not grid colors, groups or formulas. PDFs come from the browser's print dialog.</li><li>Charts are single-series primitives. Formula support is numeric, not Excel formula compatibility.</li><li>The package is a beta. It has not been tested with screen readers or on physical touch devices.</li></ul></section>
  </article>;
}
