import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { DataGrid, useGridHistory, type GridColumn, type GridDensity } from '@tablio/react';
import { palettes, type PaletteName } from '@tablio/react/themes';
import CodeBlock from '../components/CodeBlock';
import { makeEmployees, getRowId, type Employee } from '../examples/data';
import { packageName } from '../version';

type Theme = 'light' | 'dark' | 'auto' | 'minimal' | 'enterprise' | 'spreadsheet';
type Settings = {
  sorting: boolean; filtering: boolean; quickFilter: boolean; pagination: boolean; editing: boolean;
  selection: boolean; rowNumbers: boolean; grouping: boolean; theme: Theme; palette: PaletteName | ''; density: GridDensity; rowCount: number;
};
const initial: Settings = {
  sorting: true, filtering: true, quickFilter: true, pagination: false, editing: true,
  selection: false, rowNumbers: false, grouping: true, theme: 'light', palette: '', density: 'comfortable', rowCount: 1000,
};
const rowCounts = [100, 1000, 10000, 100000];

function buildColumns({ sorting, editing }: Settings): GridColumn<Employee>[] {
  const sortable = sorting ? {} : { sortable: false };
  return [
    { id: 'name', header: 'Employee', width: 200, editable: editing, ...sortable },
    { id: 'role', header: 'Role', width: 190, editable: editing, ...sortable },
    { id: 'department', header: 'Department', width: 150, filterType: 'select',
      filterOptions: ['Design', 'Engineering', 'Marketing', 'People', 'Product'], ...sortable },
    { id: 'status', header: 'Status', width: 130, editable: editing, editor: 'select',
      editorOptions: ['Active', 'On leave', 'Contract'], filterType: 'select', filterOptions: ['Active', 'On leave', 'Contract'], ...sortable },
    { id: 'salary', header: 'Salary', width: 130, filterType: 'number', editable: editing, editor: 'number',
      format: value => `$${Number(value).toLocaleString()}`, ...sortable },
  ];
}

/** Turns the settings into the smallest component that reproduces the preview. */
export function generateCode(s: Settings): string {
  const sortable = s.sorting ? '' : ', sortable: false';
  const edit = s.editing ? ', editable: true' : '';
  const props = [
    'rows={' + (s.editing ? 'history.rows' : 'rows') + '}', 'columns={columns}', 'getRowId={getRowId}', 'height={520}', 'ariaLabel="Employees"',
    s.theme !== 'light' && `theme="${s.theme}"`,
    s.palette && `colors={palettes.${s.palette}}`,
    s.density !== 'comfortable' && `density="${s.density}"`,
    s.quickFilter && 'showToolbar showQuickFilter',
    s.filtering && 'showColumnFilters',
    s.pagination && 'pagination pageSize={25}',
    s.selection && 'enableRowSelection',
    s.rowNumbers && 'showRowNumbers',
    s.grouping && 'enableGrouping',
    s.editing && 'onCellEdit={history.onCellEdit}',
  ].filter(Boolean) as string[];
  const lines: string[] = [];
  for (const prop of props) {
    const last = lines.at(-1);
    if (last && last.length + prop.length < 64) lines[lines.length - 1] = `${last} ${prop}`; else lines.push(prop);
  }
  const imports = s.editing ? 'DataGrid, useGridHistory, type GridColumn' : 'DataGrid, type GridColumn';
  return `import { ${imports} } from '${packageName}';
${s.palette ? `import { palettes } from '${packageName}/themes';\n` : ''}import '${packageName}/style.css';

type Employee = { id: number; name: string; role: string; department: string; status: string; salary: number };

const columns: GridColumn<Employee>[] = [
  { id: 'name', header: 'Employee', width: 200${edit}${sortable} },
  { id: 'role', header: 'Role', width: 190${edit}${sortable} },
  { id: 'department', header: 'Department', width: 150, filterType: 'select'${sortable} },
  { id: 'status', header: 'Status', width: 130${s.editing ? ", editable: true, editor: 'select'" : ''}${sortable} },
  { id: 'salary', header: 'Salary', width: 130, filterType: 'number'${s.editing ? ", editable: true, editor: 'number'" : ''}${sortable} },
];
const getRowId = (row: Employee) => row.id;

export default function Employees({ rows }: { rows: Employee[] }) {${s.editing ? '\n  const history = useGridHistory(rows, { columns, getRowId });' : ''}
  return <DataGrid
    ${lines.join('\n    ')} />;
}`;
}

function Preview({ settings }: { settings: Settings }) {
  const rows = useMemo(() => makeEmployees(settings.rowCount), [settings.rowCount]);
  const columns = useMemo(() => buildColumns(settings), [settings.sorting, settings.editing]);
  const history = useGridHistory(rows, { columns, getRowId });
  return <DataGrid rows={settings.editing ? history.rows : rows} columns={columns} getRowId={getRowId} height={520}
    ariaLabel="Playground grid" theme={settings.theme} colors={settings.palette ? palettes[settings.palette] : undefined} density={settings.density}
    showToolbar={settings.quickFilter} showQuickFilter={settings.quickFilter} showColumnFilters={settings.filtering}
    pagination={settings.pagination} pageSizeOptions={settings.pagination ? [10, 25, 100] : undefined}
    initialState={{ pageSize: 25 }} enableRowSelection={settings.selection} showRowNumbers={settings.rowNumbers} enableGrouping={settings.grouping}
    onCellEdit={settings.editing ? history.onCellEdit : undefined} />;
}

const toggles: [keyof Settings, string][] = [
  ['sorting', 'Sorting'], ['filtering', 'Column filters'], ['quickFilter', 'Search toolbar'], ['pagination', 'Pagination'],
  ['editing', 'Editing'], ['selection', 'Row selection'], ['rowNumbers', 'Row numbers'], ['grouping', 'Group bar'],
];

export default function Playground() {
  const [settings, setSettings] = useState(initial);
  const set = <K extends keyof Settings>(key: K, value: Settings[K]) => setSettings(current => ({ ...current, [key]: value }));
  return <article>
    <div className="breadcrumb"><Link to="/docs">Documentation</Link><span>/</span><strong>Playground</strong></div>
    <header className="page-heading"><div className="eyebrow">Try it</div><h1>Playground</h1>
      <p>Turn features on and off, then copy the code for the grid you built.</p></header>
    <fieldset className="demo-controls playground-controls">
      <legend className="visually-hidden">Grid features</legend>
      {toggles.map(([key, label]) => <label key={key}>
        <input type="checkbox" checked={settings[key] as boolean} onChange={event => set(key, event.target.checked as never)} />{label}
      </label>)}
      <label>Theme<select value={settings.theme} onChange={event => set('theme', event.target.value as Theme)}>
        <option value="light">Tablio Light</option><option value="dark">Tablio Dark</option><option value="auto">Follow system</option>
        <option value="minimal">Tablio Minimal</option><option value="enterprise">Tablio Enterprise</option><option value="spreadsheet">Tablio Spreadsheet</option>
      </select></label>
      <label>Colors<select value={settings.palette} onChange={event => set('palette', event.target.value as Settings['palette'])}>
        <option value="">Theme default</option>{Object.keys(palettes).map(name => <option key={name} value={name}>{name[0].toUpperCase() + name.slice(1)}</option>)}
      </select></label>
      <label>Density<select value={settings.density} onChange={event => set('density', event.target.value as GridDensity)}>
        <option value="compact">Compact</option><option value="comfortable">Comfortable</option><option value="spacious">Spacious</option>
      </select></label>
      <label>Rows<select value={settings.rowCount} onChange={event => set('rowCount', Number(event.target.value))}>
        {rowCounts.map(count => <option key={count} value={count}>{count.toLocaleString()}</option>)}
      </select></label>
      <button type="button" className="button subtle push-right" onClick={() => setSettings(initial)}>Reset</button>
    </fieldset>
    {/* Remounting on structural changes resets internal grid state such as page and filters. */}
    <Preview key={`${settings.rowCount}-${settings.editing}`} settings={settings} />
    <section className="doc-section" id="code"><h2>Code</h2>
      <p>This component reproduces the preview. Pass it your own rows.</p>
      <CodeBlock code={generateCode(settings)} title="Employees.tsx" />
    </section>
  </article>;
}
