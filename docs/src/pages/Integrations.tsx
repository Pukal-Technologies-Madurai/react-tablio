import { Link } from 'react-router-dom';
import CodeBlock from '../components/CodeBlock';
import { packageName } from '../version';
import nextGrid from '../../../examples/nextjs/components/employee-grid.tsx?raw';
import nextLayout from '../../../examples/nextjs/app/layout.tsx?raw';
import nextPage from '../../../examples/nextjs/app/page.tsx?raw';
import shadcnTable from '../../../examples/nextjs/components/shadcn-table.tsx?raw';
import tailwindTable from '../../../examples/nextjs/components/tailwind-table.tsx?raw';

const source = 'https://github.com/Pukal-Technologies-Madurai/react-tablio/tree/main/examples/nextjs';
const tailwindGrid = `<DataGrid className="rounded-lg shadow-sm"
  colors={{ primary: 'var(--color-emerald-700)', header: 'var(--color-slate-50)', border: 'var(--color-slate-200)' }}
  {...props} />`;
const shadcnGrid = `<DataGrid theme={isDark ? 'dark' : 'light'}
  colors={{
    primary: 'var(--primary)', background: 'var(--background)', text: 'var(--foreground)',
    header: 'var(--muted)', border: 'var(--border)', danger: 'var(--destructive)',
  }}
  {...props} />`;

export default function Integrations() {
  return <article>
    <div className="breadcrumb"><Link to="/docs">Documentation</Link><span>/</span><strong>Next.js, Tailwind &amp; shadcn/ui</strong></div>
    <header className="page-heading"><div className="eyebrow">Integrations</div><h1>Next.js, Tailwind and shadcn/ui.</h1><p>The code on this page comes from <a href={source}>one small app</a> that you can copy and run.</p></header>
    <section className="doc-section" id="choose"><h2>Grid or hooks?</h2><ul className="prose-list">
      <li><strong><code>DataGrid</code></strong> is a finished grid. Match its colors to your site and use it as it is.</li>
      <li><strong><code>useTablio</code></strong> has no markup or CSS. Choose it when the table should be built from your own components. See the <Link to="/examples/headless">live example</Link>. Pass child components the row or cell they show, not the whole <code>table</code>: React&apos;s development build compares every prop, which is slow when one holds all rows.</li>
    </ul></section>
    <section className="doc-section" id="nextjs"><h2>Next.js App Router</h2><p>Import the stylesheet once in the root layout.</p>
      <CodeBlock code={nextLayout} title="app/layout.tsx" />
      <p>A server component can load the rows. It can also use the pure functions of the package, such as <code>aggregate</code> or <code>toCsv</code>.</p>
      <CodeBlock code={nextPage} title="app/page.tsx" />
      <p>Columns contain functions, and those cannot pass from a server component to a client component. Define them in the client file.</p>
      <CodeBlock code={nextGrid} title="components/employee-grid.tsx" /></section>
    <section className="doc-section" id="tailwind"><h2>Tailwind CSS</h2><p>With the hook, every element is yours, so classes work as usual.</p>
      <CodeBlock code={tailwindTable} title="components/tailwind-table.tsx" />
      <p>To use the finished grid instead, pass your theme's colors:</p>
      <CodeBlock compact code={tailwindGrid} title="DataGrid with Tailwind colors" /></section>
    <section className="doc-section" id="shadcn"><h2>shadcn/ui</h2><p>Add the components with <code>npx shadcn add button input table</code>, then connect them to the hook. This table sorts, searches, pages, selects and edits.</p>
      <CodeBlock code={shadcnTable} title="components/shadcn-table.tsx" />
      <p>The finished grid can read the same color variables, so it follows your theme:</p>
      <CodeBlock compact code={shadcnGrid} title="DataGrid with shadcn/ui colors" /></section>
    <div className="next-page"><span>Import hooks from <code>{packageName}/headless</code>.</span><Link to="/examples/headless">Try the hooks</Link></div>
  </article>;
}
