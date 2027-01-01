import { Link } from 'react-router-dom';
import CodeBlock from '../components/CodeBlock';

type Part = { name: string; from: string; use: string; code: string; links: [string, string][] };
const components: Part[] = [
  { name: 'DataGrid', from: '@tablio/react', use: 'Rows that are already in the browser. It sorts, filters, groups, edits, pages and exports them.',
    code: '<DataGrid rows={rows} columns={columns} getRowId={row => row.id} height={480} />', links: [['/examples/basic', 'Basic table'], ['/examples/controls', 'Built-in controls']] },
  { name: 'RemoteDataGrid', from: '@tablio/react', use: 'Rows that stay on a server and load as people scroll: a flat list, a tree, or groups.',
    code: '<RemoteDataGrid datasource={datasource} columns={columns} getRowId={row => row.id} />', links: [['/examples/remote', 'Remote data'], ['/examples/remote-tree', 'Remote tree'], ['/examples/remote-groups', 'Remote groups']] },
  { name: 'PivotGrid', from: '@tablio/react', use: 'Turns values of one column into columns and sums up the rest, in the browser.',
    code: "<PivotGrid rows={rows} columns={columns} rowGroupBy={['region']}\n  pivotBy={['year']} values={[{ columnId: 'sales', aggregation: 'sum' }]} />", links: [['/examples/models', 'Tree, pivot & formulas']] },
  { name: 'RemotePivotGrid', from: '@tablio/react', use: 'Shows a pivot that your database calculated.',
    code: '<RemotePivotGrid datasource={pivot} />', links: [['/examples/remote-pivot', 'Remote pivot']] },
  { name: 'RemoteDetail', from: '@tablio/react', use: 'The contents of an opened row that loads its own data, with loading and error states.',
    code: '<RemoteDetail loader={lines} id={rowId} row={row}>\n  {({ data }) => <OrderLines rows={data} />}\n</RemoteDetail>', links: [['/examples/remote-details', 'Remote details']] },
  { name: 'FilterBuilder', from: '@tablio/react/filters', use: 'Lets people build nested and/or filters. Give its value to a grid as filterExpression.',
    code: '<FilterBuilder columns={columns} value={filter} onChange={setFilter} />', links: [['/examples/filter-builder', 'Filter builder']] },
  { name: 'Chart and Sparkline', from: '@tablio/react/charts', use: 'Small SVG charts: bar, line, scatter and pie, and a line that fits in a cell.',
    code: '<Sparkline values={row.history} label={`${row.name}, last 30 days`} />', links: [['/examples/charts', 'Charts'], ['/examples/custom-cells', 'Custom cells']] },
];

export default function Components() {
  return <article>
    <div className="breadcrumb"><Link to="/docs">Documentation</Link><span>/</span><strong>Components</strong></div>
    <header className="page-heading"><h1>Components</h1><p>Most tables need only <code>DataGrid</code>. The others are for data on a server, pivots, filters and charts. All grids share the same columns, themes and keyboard.</p></header>
    {components.map(part => <section className="doc-section" key={part.name}><h2>{part.name}</h2><p>{part.use}</p>
      <CodeBlock compact code={part.code} title={part.from} />
      <p>Live: {part.links.map(([to, title], index) => <span key={to}>{index > 0 && ', '}<Link to={to}>{title}</Link></span>)}</p></section>)}
    <section className="doc-section"><h2>Your own markup</h2><p>If you want the sorting, filtering and editing without a finished grid, use <Link to="/examples/headless">the hooks</Link>.</p></section>
  </article>;
}
