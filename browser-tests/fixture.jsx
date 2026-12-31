import React, {useMemo, useRef, useState} from 'react';
import {createRoot} from 'react-dom/client';
import {createPortal} from 'react-dom';
import {DataGrid, useGridHistory} from '../src/index.js';
import {FilterBuilder} from '../src/filters.js';
import {createConditionalFormat} from '../src/formatting.js';
import {toXlsx, readXlsx} from '../src/excel.js';
import {printRows} from '../src/print.js';
import {palettes} from '../src/themes.js';
import {persistState, statusBar} from '../src/plugins.js';
import {useTablio, useVirtualization} from '../src/headless.js';
import {ar} from '../src/locales.js';
import '../src/style.css';

const rows = Array.from({length: 120}, (_, id) => ({id: id + 1, name: `Person ${String(id + 1).padStart(3, '0')}`, team: id % 2 ? 'Engineering' : 'Design', amount: (id + 1) * 10}));
const getRowId = row => row.id;
const columns = [
  {id: 'name', header: 'Name', width: 220, pinned: 'left'},
  {id: 'team', header: 'Team', width: 200, filterType: 'select', filterOptions: ['Design', 'Engineering'], editable: true, editor: 'select', editorOptions: ['Design', 'Engineering']},
  {id: 'amount', header: 'Amount', width: 180, filterType: 'number', editable: true, editor: 'number', validate: value => value == null || value < 0 ? 'Must be nonnegative' : null},
];
const detail = ({row}) => <div><h2>Profile {row.id}</h2><p>{row.name}, {row.team}</p><button onClick={event => {event.currentTarget.textContent = 'Action completed';}}>Detail action</button></div>;

const layoutRows = Array.from({length: 200}, (_, index) => ({id: index + 1, name: `Account ${index + 1}`, region: index % 2 ? 'North' : 'South', q1: index, q2: index * 2, q3: index * 3, total: index * 6}));
const layoutColumns = [
  {id: 'name', header: 'Account', width: 200, pinned: 'left', editable: true, validate: value => value ? null : 'Required',
    validateAsync: value => new Promise(resolve => setTimeout(() => resolve(value === 'taken' ? 'Already taken' : null), 250))},
  {id: 'region', header: 'Region', width: 260},
  ...['q1', 'q2', 'q3'].map(id => ({id, header: id.toUpperCase(), width: 200, groupShow: 'open'})),
  {id: 'total', header: 'Year', width: 260},
];
const layoutGroups = [{id: 'identity', header: 'Identity', children: ['name', 'region']}, {id: 'sales', header: 'Sales', children: ['q1', 'q2', 'q3', 'total']}];
const layoutTop = [{id: 'target', name: 'Target', region: '', q1: 1, q2: 2, q3: 3, total: 6}];
const layoutBottom = [{id: 'sum', name: 'Sum', region: '', q1: 10, q2: 20, q3: 30, total: 60}];

function LayoutGrid({theme}) {
  const history = useGridHistory(layoutRows, {getRowId, columns: layoutColumns});
  return <DataGrid rows={history.rows} columns={layoutColumns} getRowId={getRowId} height={480} ariaLabel="Layout grid" theme={theme}
    columnGroups={layoutGroups} pinnedTopRows={layoutTop} pinnedBottomRows={layoutBottom} onCellEdit={history.onCellEdit} showColumnFilters />;
}

const statusOptions = [{value: 0, label: 'Disabled'}, {value: 1, label: 'ERP'}, {value: 2, label: 'TaskApp'}];
const menuRows = Array.from({length: 24}, (_, index) => {
  const id = index + 1, depth = index % 4;
  return {id, parent: depth ? id - 1 : null, name: `Menu ${id}`, status: index % 3, due: '2026-01-01'};
});
// A custom editor whose popup lives outside the grid, like most date pickers.
function PopupEditor({value, onChange, onCommit}) {
  const [open, setOpen] = useState(false);
  return <><input aria-label="Due date" autoFocus value={value} onChange={event => onChange(event.target.value)} onFocus={() => setOpen(true)} />
    {open && createPortal(<div className="fixture-popup"><button onClick={() => {onChange('2026-02-02'); onCommit();}}>Pick 2 February</button></div>, document.body)}</>;
}
const menuColumns = [
  {id: 'name', header: 'Menu', width: 260, editable: true, validate: value => String(value).length < 3 ? 'Use at least 3 characters' : null},
  {id: 'status', header: 'Status', width: 160, editable: true, editor: 'select', editorOptions: statusOptions, filterType: 'select', filterOptions: statusOptions,
    format: value => statusOptions[value].label},
  {id: 'due', header: 'Due', width: 160, editable: true, renderEditor: props => <PopupEditor {...props} />},
];
const menuParent = row => row.parent;
function MenuGrid() {
  const history = useGridHistory(menuRows, {getRowId, columns: menuColumns});
  return <DataGrid rows={history.rows} columns={menuColumns} getRowId={getRowId} treeParentId={menuParent} height={320} ariaLabel="Menu grid"
    showToolbar showQuickFilter showColumnFilters onCellEdit={history.onCellEdit} />;
}

const orderRows = Array.from({length: 200}, (_, index) => ({id: index + 1, name: `Order ${index + 1}`, qty: (index + 1) * 10, state: index % 2 ? 'Paid' : 'Open'}));
const orderColumns = [
  {id: 'name', header: 'Order', width: 200, editable: true, pinned: 'left'},
  {id: 'qty', header: 'Quantity', width: 160, editable: true, editor: 'number', filterType: 'number'},
  {id: 'state', header: 'State', width: 160, filterType: 'select', filterOptions: ['Open', 'Paid']},
];
const orderFormat = createConditionalFormat([{type: 'scale', columnId: 'qty', colors: ['#ffffff', '#1f7a4d']}], orderColumns, orderRows);
function BusinessGrid() {
  const history = useGridHistory(orderRows, {getRowId, columns: orderColumns});
  const [theme, setTheme] = useState('light'), [filter, setFilter] = useState(null), [result, setResult] = useState('');
  const checkExcel = async () => {
    const sheet = await readXlsx(new Blob([await toXlsx(history.rows, orderColumns)]));
    setResult(`Excel ${sheet.rows.length} rows, last ${sheet.rows.at(-1).join(' ')}`);
  };
  return <>
    <label>Grid theme <select value={theme} onChange={event => setTheme(event.target.value)}>{['light', 'dark', 'minimal', 'enterprise', 'spreadsheet'].map(name => <option key={name}>{name}</option>)}</select></label>
    <button onClick={checkExcel}>Check Excel</button>
    <button onClick={() => printRows(history.rows, orderColumns, {title: 'Orders'}).then(() => setResult('Printed'))}>Print</button>
    <FilterBuilder columns={orderColumns} value={filter} onChange={setFilter} theme={theme === 'dark' ? 'dark' : 'light'} />
    <DataGrid rows={history.rows} columns={orderColumns} getRowId={getRowId} height={400} ariaLabel="Orders grid" theme={theme} filterExpression={filter} showToolbar
      enableRowSelection cellSelection enableFillHandle onCellEdit={history.onCellEdit} onPasteCells={history.onPasteCells} onRowReorder={history.onRowReorder} getCellFormat={orderFormat} />
    <output>{result}</output>
  </>;
}

const staffRows = Array.from({length: 60}, (_, index) => ({id: index + 1, name: `Person ${index + 1}`, team: ['Design', 'Engineering', 'People'][index % 3], city: ['Madurai', 'Chennai'][index % 2], salary: 50000 + index * 1000}));
const staffColumns = [{id: 'name', header: 'Name', width: 180}, {id: 'team', header: 'Team', width: 140}, {id: 'city', header: 'City', width: 140}, {id: 'salary', header: 'Salary', width: 130, format: value => value === undefined ? '' : `$${Math.round(value).toLocaleString('en-US')}`}];
function ColumnsGrid({theme}) {
  // The clipped, transformed card is what popups must escape from.
  return <div style={{overflow: 'hidden', transform: 'translateZ(0)', borderRadius: 8}}>
    <DataGrid rows={staffRows} columns={staffColumns} getRowId={getRowId} height={320} ariaLabel="Staff grid" theme={theme} showToolbar enableGrouping initialState={{aggregations: {salary: 'avg'}}} />
  </div>;
}

const pluginRows = Array.from({length: 200}, (_, index) => ({id: index + 1, name: `Item ${index + 1}`, score: index % 100}));
const pluginColumns = [{id: 'name', header: 'Name', width: 200}, {id: 'score', header: 'Score', width: 160, editable: true, editor: 'range'}];
const plugins = [persistState({key: 'fixture-view'}), statusBar()];
const editors = {range: ({value, onChange, onCommit, label}) => <input type="range" autoFocus min={0} max={100} aria-label={label} value={value}
  onChange={event => onChange(Number(event.target.value))} onKeyDown={event => {if (event.key === 'Enter') onCommit();}} />};
function PluginsGrid({theme}) {
  const [rows, setRows] = useState(pluginRows);
  return <DataGrid rows={rows} columns={pluginColumns} getRowId={getRowId} theme={theme} plugins={plugins} editors={editors} cellSelection pagination pageSize={50} height={400} ariaLabel="Plugin grid"
    onCellEdit={({id, columnId, value}) => setRows(all => all.map(row => row.id === id ? {...row, [columnId]: value} : row))} />;
}
const listRows = Array.from({length: 1_000_000}, (_, index) => ({id: index}));
const listColumns = [{id: 'id', header: 'ID', sortable: true}];
function HeadlessList() {
  const table = useTablio({rows: listRows, columns: listColumns, sorting: true}), list = useVirtualization({count: table.rows.length, rowHeight: 30});
  return <><button onClick={() => list.scrollToIndex(999_999)}>Last row</button><button onClick={() => list.scrollToIndex(0)}>First row</button>
    <button {...table.headers[0].getSortProps()}>Sort {table.headers[0].direction}</button>
    <div {...list.containerProps} data-testid="list" tabIndex={0} style={{...list.containerProps.style, height: 300}}><div style={{height: list.totalHeight}}>
      {list.items.map(({index, top, height}) => <div key={index} className="list-item" style={{position: 'absolute', top, height}}>Row {table.rows[index].id}</div>)}</div></div></>;
}
function ColorsGrid() {
  const [theme, setTheme] = useState('light'), [name, setName] = useState('emerald');
  return <>
    <label>Grid theme <select value={theme} onChange={event => setTheme(event.target.value)}>{['light', 'dark', 'auto'].map(value => <option key={value}>{value}</option>)}</select></label>
    <label>Palette <select value={name} onChange={event => setName(event.target.value)}>{Object.keys(palettes).map(value => <option key={value}>{value}</option>)}</select></label>
    <FilterBuilder columns={staffColumns} theme={theme} colors={palettes[name]} />
    <DataGrid rows={staffRows} columns={staffColumns} getRowId={getRowId} height={420} ariaLabel="Colors grid" theme={theme} colors={palettes[name]} showToolbar showQuickFilter showColumnFilters
      enableRowSelection enableGrouping expandedGroupIds="all" initialState={{groupBy: ['team'], aggregations: {salary: 'avg'}, selectedIds: [1]}} pinnedTopRows={staffRows.slice(0, 1).map(row => ({...row, id: 'top'}))} />
  </>;
}

const rtlColumns = [{id: 'name', header: 'الاسم', width: 180, pinned: 'left', editable: true}, {id: 'team', header: 'الفريق', width: 260, filterType: 'select', filterOptions: ['Design', 'Engineering', 'People']},
  {id: 'city', header: 'المدينة', width: 260, editable: true}, {id: 'salary', header: 'الراتب', width: 260, filterType: 'number', editable: true, editor: 'number'}, {id: 'id', header: 'الرقم', width: 160, pinned: 'right'}];
const rtlPlugins = [statusBar({labels: ar.statusBar})];
/** Arabic, in every theme, or an English grid that only inherits the direction of the page. */
function RtlGrid({inherited}) {
  const history = useGridHistory(staffRows, {getRowId, columns: rtlColumns});
  const [theme, setTheme] = useState('light');
  if (inherited) return <div dir="rtl"><DataGrid rows={staffRows} columns={staffColumns} getRowId={getRowId} height={320} ariaLabel="Inherited grid" showToolbar /></div>;
  return <>
    <label>Grid theme <select value={theme} onChange={event => setTheme(event.target.value)}>{['light', 'dark', 'minimal', 'enterprise', 'spreadsheet'].map(name => <option key={name}>{name}</option>)}</select></label>
    <div style={{maxWidth: 760}}>
      <FilterBuilder columns={rtlColumns} locale={ar} theme={theme === 'dark' ? 'dark' : 'light'} />
      <DataGrid rows={history.rows} columns={rtlColumns} getRowId={getRowId} height={420} ariaLabel="Arabic grid" theme={theme} locale={ar} plugins={rtlPlugins} showToolbar showQuickFilter showColumnFilters
        enableRowSelection enableGrouping cellSelection enableFillHandle pagination pageSize={20} pageSizeOptions={[10, 20]} onCellEdit={history.onCellEdit} onPasteCells={history.onPasteCells} onRowReorder={history.onRowReorder} renderDetailPanel={detail} detailRowHeight={140} />
    </div>
  </>;
}

function App() {
  const history = useGridHistory(rows, {getRowId, columns});
  const api = useRef(null);
  const [snapshot, setSnapshot] = useState(null);
  const [theme, setTheme] = useState('light');
  const [mode, setMode] = useState('controls');
  const [message, setMessage] = useState('');
  const [query, setQuery] = useState('');
  const largeRows = useMemo(() => mode === 'scale' ? Array.from({length: 100000}, (_, id) => ({id: id + 1, name: `Record ${id + 1}`, team: 'Engineering', amount: 100000 - id})) : [], [mode]);
  return <main><h1>React Tablio release validation</h1>
    <nav aria-label="Fixture controls">
      <label>Example <select value={mode} onChange={event => {setMode(event.target.value); setQuery('');}}><option value="controls">Controls</option><option value="details">Details</option><option value="scale">100k rows</option><option value="layout">Layout</option><option value="menu">Menu</option><option value="business">Business</option><option value="colors">Colors</option><option value="columns">Columns</option><option value="plugins">Plugins</option><option value="headless">Headless</option><option value="rtl">RTL</option><option value="rtl-inherited">Inherited RTL</option></select></label>
      <button onClick={history.undo} disabled={!history.canUndo}>Undo</button><button onClick={history.redo} disabled={!history.canRedo}>Redo</button>
      <button onClick={() => setSnapshot(JSON.parse(JSON.stringify(api.current.getState())))}>Save view</button>
      <button disabled={!snapshot} onClick={() => api.current.restoreState(snapshot)}>Restore view</button>
      <button onClick={() => setTheme(value => value === 'light' ? 'dark' : 'light')}>Toggle theme</button>
      <button onClick={() => api.current.autoSizeColumns()}>Auto size</button>
      <button onClick={() => api.current.scrollToRow(99999)}>Last record</button>
    </nav>
    {mode === 'layout' ? <LayoutGrid theme={theme} /> : mode === 'menu' ? <MenuGrid /> : mode === 'business' ? <BusinessGrid /> : mode === 'columns' ? <ColumnsGrid theme={theme} /> : mode === 'plugins' ? <PluginsGrid theme={theme} /> : mode.startsWith('rtl') ? <RtlGrid key={mode} inherited={mode !== 'rtl'} /> : mode === 'headless' ? <HeadlessList /> : mode === 'colors' ? <ColorsGrid /> : <DataGrid key={mode} rows={mode === 'scale' ? largeRows : history.rows} columns={columns} getRowId={getRowId}
      apiRef={api} height={580} ariaLabel="Release grid" showToolbar showQuickFilter query={query} onQueryChange={setQuery}
      showColumnFilters={mode !== 'scale'} enableRowSelection showDensitySelector enableFullscreen theme={theme}
      pagination={mode !== 'scale'} pageSizeOptions={mode !== 'scale' ? [5, 10, 25] : undefined} initialState={{pageSize: 5}}
      onCellEdit={history.onCellEdit} onPasteCells={history.onPasteCells} cellSelection
      renderDetailPanel={mode === 'details' ? detail : undefined} detailRowHeight={160}
      renderRowActions={mode === 'details' ? ({row}) => <button onClick={() => setMessage(`Reviewed ${row.id}`)}>Review {row.id}</button> : undefined} />}
    <p role="status">{message}</p>
  </main>;
}
createRoot(document.getElementById('root')).render(<React.StrictMode><App /></React.StrictMode>);
