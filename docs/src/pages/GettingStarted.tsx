import { Link } from 'react-router-dom';
import { Info } from 'lucide-react';
import Glass from '../glass/Glass';
import CodeBlock from '../components/CodeBlock';
import { repo } from '../components/SiteHeader';
import { distTag, packageName, packageVersion, releaseLabel } from '../version';

const target = distTag ? `${packageName}@${distTag}` : packageName;
const minimal = `import { DataGrid, type GridColumn } from '${packageName}';
import '${packageName}/style.css';

type Person = { id: number; name: string; role: string };

const rows: Person[] = [
  { id: 1, name: 'Olivia Rhye', role: 'Designer' },
  { id: 2, name: 'Phoenix Baker', role: 'Engineer' },
];
const columns: GridColumn<Person>[] = [
  { id: 'name', header: 'Name', width: 220 },
  { id: 'role', header: 'Role', width: 180 },
];
const getRowId = (row: Person) => row.id;

export default function People() {
  return <DataGrid rows={rows} columns={columns}
    getRowId={getRowId} height={400} ariaLabel="People" />;
}`;
const options = `<DataGrid rows={rows} columns={columns} getRowId={getRowId}
  height={400} ariaLabel="People"
  showToolbar showQuickFilter showColumnFilters
  pagination pageSize={25} />`;
const nextPage = `'use client';
// app/people/PeopleGrid.tsx: the grid uses state and effects, so it is a client component.
import { DataGrid, type GridColumn } from '${packageName}';

export default function PeopleGrid({ rows }: { rows: Person[] }) {
  return <DataGrid rows={rows} columns={columns}
    getRowId={getRowId} height={480} ariaLabel="People" />;
}`;
const nextLayout = `// app/layout.tsx: import the stylesheet once.
import '${packageName}/style.css';`;
const nextServer = `// app/people/page.tsx: a server component can load the data.
import PeopleGrid from './PeopleGrid';

export default async function Page() {
  const rows = await fetchPeople();
  return <PeopleGrid rows={rows} />;
}`;
const typed = `import { columnHelper, type GridApi, type GridState } from '${packageName}';

// Field names are checked, and each callback knows the type of its value.
const column = columnHelper<Person>();
const columns = [
  column.field('name', { header: 'Name', editable: true,
    validate: value => value.length ? null : 'Required' }),
  column.field('salary', { header: 'Salary', editor: 'number',
    format: value => \`$\${value.toLocaleString()}\` }),
];
const apiRef = useRef<GridApi | null>(null);
const saved: GridState | undefined = apiRef.current?.getState();`;
const editing = `import { DataGrid, useGridHistory, type GridColumn } from '${packageName}';

const columns: GridColumn<Person>[] = [
  { id: 'name', header: 'Name', width: 220, editable: true },
  { id: 'role', header: 'Role', width: 180 },
];

export default function EditablePeople() {
  const history = useGridHistory(rows, { columns, getRowId });
  return <DataGrid rows={history.rows} columns={columns}
    getRowId={getRowId} height={400} ariaLabel="People"
    onCellEdit={history.onCellEdit} />;
}`;

export default function GettingStarted() {
  return <article>
    <div className="breadcrumb"><Link to="/docs">Documentation</Link><span>/</span><strong>Getting started</strong></div>
    <header className="page-heading"><div className="eyebrow">The essentials</div><h1>Start with a few rows.</h1><p>Install the package, import one stylesheet, and render your first grid.</p></header>
    {releaseLabel !== 'stable' && <aside className="info-callout"><Info size={21} /><div><strong>Version {packageVersion} is a {releaseLabel} release.</strong><p>The API can still change before 1.0. It has not been tested by hand with screen readers or on physical touch devices. <Link to="/accessibility">See what is tested</Link>.</p></div></aside>}
    <section className="doc-section" id="install"><h2>Install</h2><p>You need a React 18 or 19 app. TypeScript types are included.</p>
      <CodeBlock compact language="bash" title="npm" code={`npm install ${target}`} />
      <CodeBlock compact language="bash" title="pnpm" code={`pnpm add ${target}`} />
      <CodeBlock compact language="bash" title="yarn" code={`yarn add ${target}`} />
    </section>
    <Glass as="aside" className="thanks" aria-label="After installing"><h2>Thank you for choosing Tablio</h2><p>You are ready to go. These are the pages people open next:</p>
      <ul><li><Link to="/examples/basic">See a basic table</Link></li><li><Link to="/showcase">Copy a themed table</Link></li><li><Link to="/docs">Browse all topics</Link></li>
        <li><a href={`${repo}/issues`} target="_blank" rel="noreferrer">Ask or report a problem</a></li><li><a href={repo} target="_blank" rel="noreferrer">Star it on GitHub</a></li></ul></Glass>
    <section className="doc-section" id="first-grid"><h2>Render your first grid</h2><p>Give the grid your rows, column definitions, and a function that returns a unique ID for each row. Import the stylesheet once in your app.</p><CodeBlock code={minimal} title="People.tsx" /></section>
    <section className="doc-section" id="features"><h2>Turn on built-in features</h2><p>Click a header to sort; that works by default. Search, filters, and paging are props.</p><CodeBlock code={options} title="People.tsx" /></section>
    <section className="doc-section" id="dark-mode"><h2>Dark mode and your colors</h2><p>Use <code>theme="auto"</code> to follow the system, and <code>colors</code> to match your site.</p><CodeBlock code={`<DataGrid theme="auto" colors={{ primary: '#0f766e', secondary: '#b45309' }} {...props} />`} title="People.tsx" />
      <p>See <Link to="/theming">Dark mode &amp; colors</Link> for light and dark sets and ready-made colors.</p></section>
    <section className="doc-section" id="editing"><h2>Make cells editable</h2><p>The grid proposes each change and your app saves it. <code>useGridHistory</code> handles the rows for you and adds undo and redo. Double-click a cell, or press Enter, to edit.</p><CodeBlock code={editing} title="EditablePeople.tsx" />
      <p>See <Link to="/examples/history">Editing with undo &amp; redo</Link> for a working version.</p></section>
    <section className="doc-section" id="nextjs"><h2>Next.js</h2><p>The grid works in the App Router and the Pages Router. In the App Router, render it from a client component and pass it data from a server component.</p>
      <CodeBlock code={nextLayout} title="app/layout.tsx" />
      <CodeBlock code={nextPage} title="app/people/PeopleGrid.tsx" />
      <CodeBlock code={nextServer} title="app/people/page.tsx" />
      <p>See <Link to="/integrations">Next.js, Tailwind &amp; shadcn/ui</Link> for a complete app.</p>
      <p>The grid renders on the server too. Rows appear in the first HTML response and become interactive after hydration.</p></section>
    <section className="doc-section" id="typescript"><h2>TypeScript</h2><p>Types ship with the package, so there is nothing extra to install. Build columns with <code>columnHelper</code>, or type a plain array as <code>GridColumn&lt;Person&gt;[]</code>.</p>
      <CodeBlock code={typed} title="types.ts" />
      <p>TypeScript 5 or later with <code>"moduleResolution": "bundler"</code> or <code>"nodenext"</code> resolves the subpath entry points such as <code>{packageName}/charts</code>.</p></section>
    <section className="doc-section" id="stable-inputs"><h2>Good to know</h2><ul className="prose-list">
      <li><strong>Keep props stable.</strong> Define columns and callbacks outside the component, or use <code>useMemo</code> and <code>useCallback</code>.</li>
      <li><strong>Update rows immutably.</strong> Pass a new array when data changes.</li>
      <li><strong>Set a height.</strong> Only visible rows are rendered, so the grid needs a fixed <code>height</code>. It includes the header, toolbar, and paging.</li>
      <li><strong>Using Next.js App Router?</strong> Add <code>'use client'</code> at the top of the file that renders the grid.</li>
      <li><strong>Looks unstyled?</strong> Check that <code>{packageName}/style.css</code> is imported.</li>
    </ul></section>
    <div className="next-page"><span>Your first grid is ready.</span><Link to="/examples/basic">Explore the examples</Link></div>
  </article>;
}
