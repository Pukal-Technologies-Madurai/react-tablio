import { useState } from 'react';
import { Link } from 'react-router-dom';
import { DataGrid, type GridColumn } from '@tablio/react';
import { palettes, type PaletteName } from '@tablio/react/themes';
import CodeBlock from '../components/CodeBlock';
import PropsTable from '../components/PropsTable';
import { employees, getRowId, money, type Employee } from '../examples/data';
import { packageName } from '../version';

const dark = `import '${packageName}/style.css';

<DataGrid theme="dark" {...props} />   {/* always dark */}
<DataGrid theme="auto" {...props} />   {/* follows the user's system */}`;
const simple = `<DataGrid theme="dark" colors={{ primary: '#4fd6a4', secondary: '#b4d95f' }} {...props} />`;
const pair = `import type { GridColorSchemes } from '${packageName}';

const colors: GridColorSchemes = {
  light: { primary: '#047857', secondary: '#4d7c0f' },
  dark: { primary: '#4fd6a4', secondary: '#b4d95f', background: '#0d1b16', text: '#e2f2ea' },
};

<DataGrid theme="auto" colors={colors} {...props} />`;
const toggle = `// isDark comes from your own switch, for example next-themes or React context.
<DataGrid theme={isDark ? 'dark' : 'light'} colors={colors} {...props} />`;
const cssVariables = `// The grid changes together with your site, because it reads the same variables.
<DataGrid
  theme={isDark ? 'dark' : 'light'}
  colors={{
    primary: 'var(--brand)',
    secondary: 'var(--brand-2)',
    background: 'var(--page)',
    text: 'var(--text)',
  }}
  {...props} />`;
const mui = `import { useTheme } from '@mui/material/styles';

const { palette } = useTheme();

<DataGrid
  theme={palette.mode}
  colors={{
    primary: palette.primary.main,
    secondary: palette.secondary.main,
    background: palette.background.paper,
    text: palette.text.primary,
    danger: palette.error.main,
  }}
  {...props} />`;
const header = `<DataGrid colors={{ primary: '#1d4ed8', header: '#1e3a8a', headerText: '#ffffff' }} {...props} />`;
const readyMade = `import { palettes } from '${packageName}/themes';

<DataGrid theme="auto" colors={palettes.emerald} {...props} />`;
const filterBuilder = `<FilterBuilder theme="dark" colors={colors} columns={columns} onChange={setFilter} />
<DataGrid theme="dark" colors={colors} filterExpression={filter} {...props} />`;

const columns: GridColumn<Employee>[] = [
  { id: 'name', header: 'Employee', width: 150 },
  { id: 'department', header: 'Department', width: 120 },
  { id: 'salary', header: 'Salary', width: 100, format: money },
];
const rows = employees.slice(0, 6);
const groupBy = ['department'];
const initialState = { selectedIds: [1] };
const names = Object.keys(palettes) as PaletteName[];

function Sample({ name, mode }: { name: PaletteName; mode: 'light' | 'dark' }) {
  const [expanded, setExpanded] = useState<ReadonlySet<string | number> | 'all'>('all');
  return <DataGrid rows={rows} columns={columns} getRowId={getRowId} height={262} theme={mode} colors={palettes[name]}
    enableRowSelection groupBy={groupBy} initialState={initialState} expandedGroupIds={expanded} onExpandedGroupIdsChange={setExpanded} ariaLabel={`${name} ${mode}`} />;
}

function Palette({ name }: { name: PaletteName }) {
  const code = `const colors = ${JSON.stringify(palettes[name], null, 2).replace(/"(\w+)":/g, '$1:').replaceAll('"', "'")};`;
  return <section className="palette-card" aria-label={`${name} colors`}>
    <h3>{name}</h3>
    <div className="palette-pair">{(['light', 'dark'] as const).map(mode => <div key={mode}>
      <Sample name={name} mode={mode} />
      <ul className="color-list">{Object.entries(palettes[name][mode]).map(([key, value]) => <li key={key}><i style={{ background: value }} aria-hidden="true" />{key} <code>{value}</code></li>)}</ul>
    </div>)}</div>
    <details><summary>Copy these colors</summary><CodeBlock code={code} title="colors.ts" /></details>
  </section>;
}

export default function Theming() {
  return <article>
    <div className="breadcrumb"><Link to="/docs">Documentation</Link><span>/</span><strong>Dark mode & colors</strong></div>
    <header className="page-heading"><div className="eyebrow">Make it yours</div><h1>Dark mode & colors</h1>
      <p>Switch the grid to dark, give it your brand colors, or start from a ready-made set. <Link to="/examples/colors">Try it live</Link>.</p></header>
    <section className="doc-section" id="dark-mode"><h2>Dark mode</h2>
      <p>Set <code>theme</code>. The grid, its menus, its inputs and its scrollbars all follow it.</p><CodeBlock code={dark} /></section>
    <section className="doc-section" id="colors"><h2>Your brand colors</h2>
      <p>Pass <code>colors</code> with as few or as many as you like. The grid works out what you leave out: a primary color also tints selected rows, and a background also sets the header and borders.</p>
      <CodeBlock code={simple} /></section>
    <section className="doc-section" id="both"><h2>Different colors for light and dark</h2>
      <p>With <code>theme="auto"</code> the browser picks the set, so server-rendered pages do not flash the wrong colors.</p><CodeBlock code={pair} />
      <p>If your site has its own light and dark switch, pass its value instead:</p><CodeBlock code={toggle} /></section>
    <section className="doc-section" id="design-system"><h2>Match your design system</h2>
      <p>Any CSS color works, including variables from Tailwind, shadcn/ui or your own stylesheet:</p><CodeBlock code={cssVariables} />
      <p>With Material UI, read the colors from its theme:</p><CodeBlock code={mui} /></section>
    <section className="doc-section" id="header"><h2>A strong header</h2><p>Set <code>headerText</code> whenever you set a strong <code>header</code>.</p><CodeBlock code={header} /></section>
    <section className="doc-section" id="palettes"><h2>Ready-made color sets</h2>
      <p>Import a set, or copy one and change it. Text in every set has a contrast of at least 7:1, in light and dark.</p>
      <CodeBlock code={readyMade} />
      <div style={{ height: 24 }} />
      {names.map(name => <Palette key={name} name={name} />)}</section>
    <section className="doc-section" id="reference"><h2>All colors</h2><PropsTable rows={[
      { name: 'primary', type: 'string', description: 'Focus rings, selection, switches, menus and drag markers. Tints selected rows and the row under the pointer.' },
      { name: 'secondary', type: 'string', description: 'Grouped rows, group chips and the marker on unsaved cells.' },
      { name: 'background / text', type: 'string', description: 'The grid and its popups. Always set both together.' },
      { name: 'surface', type: 'string', description: 'Group, detail, pinned and filter rows, and the header unless you set header.' },
      { name: 'header / headerText', type: 'string', description: 'The header row.' },
      { name: 'border', type: 'string', description: 'Lines between rows and around the grid, inputs and popups.' },
      { name: 'selection / hover', type: 'string', description: 'Selected rows and cells, and the row under the pointer. Use a translucent hover color.' },
      { name: 'danger', type: 'string', description: 'Validation messages.' },
    ]} /></section>
    <section className="doc-section" id="more"><h2>Good to know</h2><ul className="prose-list">
      <li><strong>Check contrast.</strong> Use lighter primary and secondary colors in dark mode. The grid does not adjust the colors you pass.</li>
      <li><strong>Custom cells keep their own colors.</strong> In <code>render</code>, use <code>color: inherit</code> or <code>var(--pg-foreground)</code> so they work in dark mode too.</li>
      <li><strong>The filter builder is separate.</strong> Give it the same <code>theme</code> and <code>colors</code>.</li>
    </ul><CodeBlock code={filterBuilder} /></section>
    <div className="next-page"><span>Try colors on a real grid.</span><Link to="/examples/colors">Open the live example</Link></div>
  </article>;
}
